import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import {
  parseQuestionOptions,
  scoreSingleQuestion,
} from "@/lib/scoring/bkn";

export class DuelServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "DuelServiceError";
  }
}

function generateRoomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Tanpa 0/O/1/I agar mudah dibaca di WA
  const bytes = crypto.randomBytes(5);
  let code = "";
  for (let i = 0; i < 5; i += 1) {
    code += alphabet[bytes[i]! % alphabet.length];
  }
  return `RKN-${code}`;
}

/**
 * Pengacakan deterministik berbasis seed (userId + roomCode) sehingga urutan soal
 * bisa berbeda antara Penantang & Lawan, namun tetap konsisten bila user refresh!
 */
export function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = crypto.createHash("sha256").update(seedStr).digest().readUInt32BE(0);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export async function createDuelRoom(
  challengerId: string,
  questionCount: 10 | 20
): Promise<{ roomCode: string; duelId: string }> {
  const pool = await prisma.question.findMany({
    where: { isActive: true, isFreePool: true },
    select: { id: true },
    take: 200,
  });

  if (pool.length < questionCount) {
    throw new DuelServiceError(
      `Bank soal gratis belum mencukupi (${pool.length}/${questionCount} soal).`,
      400
    );
  }

  const pickedIds = deterministicShuffle(
    pool.map((q) => q.id),
    `${challengerId}:${Date.now()}:${crypto.randomBytes(4).toString("hex")}`
  ).slice(0, questionCount);

  const durationSeconds = questionCount * 60; // 10 menit untuk 10 soal, 20 menit untuk 20 soal
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 jam

  let roomCode = generateRoomCode();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const exists = await prisma.duelRoom.findUnique({
      where: { roomCode },
      select: { id: true },
    });
    if (!exists) break;
    roomCode = generateRoomCode();
  }

  const room = await prisma.duelRoom.create({
    data: {
      roomCode,
      status: "WAITING_OPPONENT",
      questionCount,
      durationSeconds,
      questionIdsJson: pickedIds,
      challengerId,
      challengerStartedAt: new Date(),
      expiresAt,
    },
    select: { id: true, roomCode: true },
  });

  return { roomCode: room.roomCode, duelId: room.id };
}

/**
 * Mengklaim room duel sebagai Lawan secara atomik.
 * Menjamin 1 room hanya bisa diklaim oleh 1 lawan dalam batas 24 jam.
 */
export async function claimDuelRoom(
  opponentId: string,
  rawRoomCode: string
): Promise<{ roomCode: string }> {
  const roomCode = rawRoomCode.trim().toUpperCase();
  const room = await prisma.duelRoom.findUnique({
    where: { roomCode },
    select: {
      id: true,
      roomCode: true,
      status: true,
      challengerId: true,
      challengerDoneAt: true,
      opponentId: true,
      expiresAt: true,
    },
  });

  if (!room) {
    throw new DuelServiceError("Room Code duel tidak ditemukan.", 404);
  }

  if (room.challengerId === opponentId) {
    return { roomCode: room.roomCode };
  }

  const now = new Date();
  if (now > room.expiresAt && room.status !== "COMPLETED") {
    await prisma.duelRoom.update({
      where: { id: room.id },
      data: { status: "EXPIRED" },
    });
    throw new DuelServiceError(
      "Undangan duel ini sudah kedaluwarsa (melewati batas 24 jam).",
      410
    );
  }

  if (!room.challengerDoneAt) {
    throw new DuelServiceError(
      "Penantang masih menyelesaikan soalnya. Tunggu sebentar ya, Rekan!",
      409
    );
  }

  if (room.opponentId === opponentId) {
    return { roomCode: room.roomCode };
  }

  if (room.opponentId && room.opponentId !== opponentId) {
    throw new DuelServiceError(
      "Room duel ini sudah diklaim oleh lawan lain.",
      409
    );
  }

  // Atomic conditional update mencegah 2 lawan mengklaim bersamaan
  const claimed = await prisma.duelRoom.updateMany({
    where: {
      id: room.id,
      opponentId: null,
      status: "WAITING_OPPONENT",
    },
    data: {
      opponentId,
      opponentStartedAt: now,
      status: "IN_PROGRESS",
    },
  });

  if (claimed.count === 0) {
    throw new DuelServiceError(
      "Room duel ini baru saja diklaim oleh lawan lain.",
      409
    );
  }

  return { roomCode: room.roomCode };
}

export async function submitDuelAnswers(params: {
  userId: string;
  rawRoomCode: string;
  answers: Record<string, string | null>;
}) {
  const roomCode = params.rawRoomCode.trim().toUpperCase();
  const room = await prisma.duelRoom.findUnique({
    where: { roomCode },
  });

  if (!room) {
    throw new DuelServiceError("Room duel tidak ditemukan.", 404);
  }

  const isChallenger = room.challengerId === params.userId;
  const isOpponent = room.opponentId === params.userId;
  if (!isChallenger && !isOpponent) {
    throw new DuelServiceError("Kamu bukan peserta pada room duel ini.", 403);
  }

  if (isChallenger && room.challengerDoneAt) {
    return { status: room.status, score: room.challengerScore ?? 0 };
  }
  if (isOpponent && room.opponentDoneAt) {
    return { status: room.status, score: room.opponentScore ?? 0 };
  }

  const questionIds = (room.questionIdsJson as string[]) ?? [];
  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: {
      id: true,
      category: true,
      optionsJson: true,
      correctOption: true,
    },
  });

  let totalScore = 0;
  let fullPointCount = 0;
  const scoredDetails: Array<{
    questionId: string;
    selectedOption: string | null;
    earnedPoints: number;
  }> = [];

  for (const q of questions) {
    const picked = params.answers[q.id] ?? null;
    const { earnedPoints } = scoreSingleQuestion(
      {
        id: q.id,
        category: q.category,
        options: parseQuestionOptions(q.optionsJson),
        correctOption: q.correctOption,
      },
      picked
    );
    totalScore += earnedPoints;
    if (earnedPoints === 5) fullPointCount += 1;
    scoredDetails.push({
      questionId: q.id,
      selectedOption: picked,
      earnedPoints,
    });
  }

  const maxPoints = questions.length * 5;
  const accuracy =
    maxPoints > 0 ? Math.round((totalScore / maxPoints) * 100) : 0;
  const now = new Date();

  if (isChallenger) {
    const elapsed = Math.min(
      room.durationSeconds,
      Math.max(
        1,
        Math.floor((now.getTime() - room.challengerStartedAt.getTime()) / 1000)
      )
    );
    // Reset batas 24 jam dihitung sejak penantang selesai mengerjakan
    const newExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    await prisma.duelRoom.update({
      where: { id: room.id },
      data: {
        challengerScore: totalScore,
        challengerAccuracy: accuracy,
        challengerDuration: elapsed,
        challengerAnswers: scoredDetails as Prisma.InputJsonValue,
        challengerDoneAt: now,
        expiresAt: newExpiresAt,
      },
    });

    return {
      status: "WAITING_OPPONENT" as const,
      score: totalScore,
      accuracy,
      fullPointCount,
    };
  }

  // Lawan selesai -> tentukan pemenang dan buka hasil secara atomik
  const startedAt = room.opponentStartedAt ?? now;
  const opponentElapsed = Math.min(
    room.durationSeconds,
    Math.max(1, Math.floor((now.getTime() - startedAt.getTime()) / 1000))
  );

  const cScore = room.challengerScore ?? 0;
  const cDur = room.challengerDuration ?? room.durationSeconds;

  let winnerId: string | null = null;
  let isDraw = false;
  if (totalScore > cScore) {
    winnerId = room.opponentId;
  } else if (cScore > totalScore) {
    winnerId = room.challengerId;
  } else if (opponentElapsed < cDur) {
    winnerId = room.opponentId;
  } else if (cDur < opponentElapsed) {
    winnerId = room.challengerId;
  } else {
    isDraw = true;
  }

  await prisma.duelRoom.update({
    where: { id: room.id },
    data: {
      opponentScore: totalScore,
      opponentAccuracy: accuracy,
      opponentDuration: opponentElapsed,
      opponentAnswers: scoredDetails as Prisma.InputJsonValue,
      opponentDoneAt: now,
      status: "COMPLETED",
      winnerId,
      isDraw,
    },
  });

  return {
    status: "COMPLETED" as const,
    score: totalScore,
    accuracy,
    fullPointCount,
  };
}

/**
 * Mengambil state room duel dengan aturan Blind Reveal:
 * Jawaban dan skor lawan TIDAK dikirim sebelum kedua pemain selesai (`COMPLETED`).
 */
export async function getDuelRoomView(userId: string, rawRoomCode: string) {
  const roomCode = rawRoomCode.trim().toUpperCase();
  const room = await prisma.duelRoom.findUnique({
    where: { roomCode },
    include: {
      challenger: {
        select: {
          id: true,
          name: true,
          profile: { select: { displayName: true } },
        },
      },
      opponent: {
        select: {
          id: true,
          name: true,
          profile: { select: { displayName: true } },
        },
      },
    },
  });

  if (!room) return null;

  const now = new Date();
  let effectiveStatus = room.status;
  if (now > room.expiresAt && room.status !== "COMPLETED" && room.status !== "EXPIRED") {
    await prisma.duelRoom.update({
      where: { id: room.id },
      data: { status: "EXPIRED" },
    });
    effectiveStatus = "EXPIRED";
  }

  const isChallenger = room.challengerId === userId;
  const isOpponent = room.opponentId === userId;
  const challengerName =
    room.challenger.profile?.displayName ?? room.challenger.name ?? "Penantang";
  const opponentName =
    room.opponent?.profile?.displayName ?? room.opponent?.name ?? "Menunggu Lawan";

  const needsPlay =
    effectiveStatus !== "EXPIRED" &&
    ((isChallenger && !room.challengerDoneAt) ||
      (isOpponent && !room.opponentDoneAt));

  let questionsForPlayer: Array<{
    id: string;
    category: "TWK" | "TIU" | "TKP";
    stem: string;
    options: Array<{ key: "A" | "B" | "C" | "D" | "E"; text: string }>;
  }> = [];

  if (needsPlay) {
    const ids = (room.questionIdsJson as string[]) ?? [];
    const dbQuestions = await prisma.question.findMany({
      where: { id: { in: ids } },
      select: { id: true, category: true, stem: true, optionsJson: true },
    });
    const shuffled = deterministicShuffle(dbQuestions, `${roomCode}:${userId}`);
    questionsForPlayer = shuffled.map((q) => ({
      id: q.id,
      category: q.category,
      stem: q.stem,
      options: parseQuestionOptions(q.optionsJson).map(({ key, text }) => ({
        key,
        text,
      })),
    }));
  }

  const isCompleted = effectiveStatus === "COMPLETED";

  return {
    id: room.id,
    roomCode: room.roomCode,
    status: effectiveStatus,
    questionCount: room.questionCount,
    durationSeconds: room.durationSeconds,
    expiresAt: room.expiresAt.toISOString(),
    role: isChallenger ? ("CHALLENGER" as const) : isOpponent ? ("OPPONENT" as const) : ("VISITOR" as const),
    canClaim:
      !isChallenger &&
      !isOpponent &&
      effectiveStatus === "WAITING_OPPONENT" &&
      Boolean(room.challengerDoneAt),
    needsPlay,
    questionsForPlayer,
    challenger: {
      id: room.challengerId,
      name: challengerName,
      done: Boolean(room.challengerDoneAt),
      // Blind reveal: hanya tampil ke diri sendiri atau setelah COMPLETED
      score: isCompleted || isChallenger ? room.challengerScore : null,
      accuracy: isCompleted || isChallenger ? room.challengerAccuracy : null,
      duration: isCompleted || isChallenger ? room.challengerDuration : null,
    },
    opponent: {
      id: room.opponentId,
      name: opponentName,
      done: Boolean(room.opponentDoneAt),
      score: isCompleted || isOpponent ? room.opponentScore : null,
      accuracy: isCompleted || isOpponent ? room.opponentAccuracy : null,
      duration: isCompleted || isOpponent ? room.opponentDuration : null,
    },
    winnerId: isCompleted ? room.winnerId : null,
    isDraw: isCompleted ? room.isDraw : false,
  };
}
