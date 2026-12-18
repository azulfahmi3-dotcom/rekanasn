import { prisma } from "@/server/db/prisma";
import type { AuthenticatedActor } from "@/server/auth/guards";
import { isPremiumTier } from "@/server/auth/policies";
import {
  evaluateAttemptScore,
  parseQuestionOptions,
  resolveEffectivePassingGrade,
  type QuestionOptionItem,
} from "@/lib/scoring/bkn";
import { cacheDeletePrefix } from "@/server/cache/ttl-cache";

// Toleransi jaringan kecil (15 detik) saat auto-submit melewati expiresAt
const SUBMIT_NETWORK_GRACE_MS = 15_000;

export interface SyncAnswerItemInput {
  questionId: string;
  selectedOption: string | null;
  isDoubtful: boolean;
  timeSpentSeconds: number;
  clientUpdatedAt: string; // ISO string
}

export class CatServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "CatServiceError";
  }
}

async function getActiveUmumPassingGrade() {
  const config = await prisma.passingGradeConfig.findFirst({
    where: { formationType: "UMUM", isActive: true },
    orderBy: { year: "desc" },
  });
  if (!config) {
    throw new CatServiceError(
      "Konfigurasi Passing Grade BKN belum tersedia di database.",
      500
    );
  }
  return config;
}

/**
 * Memulai sesi ujian CAT baru atau memulihkan attempt IN_PROGRESS yang masih aktif.
 * - Otorisasi Premium dilakukan di sisi server.
 * - Maksimal 1 attempt aktif per paket per user.
 * - Timer (startedAt, expiresAt) sepenuhnya dihitung oleh server.
 */
export async function startOrResumeAttempt(
  actor: AuthenticatedActor,
  packageSlug: string
): Promise<{ attemptId: string; resumed: boolean }> {
  const pkg = await prisma.tryoutPackage.findUnique({
    where: { slug: packageSlug },
    select: {
      id: true,
      title: true,
      isPremium: true,
      isPublished: true,
      durationMinutes: true,
      questionCount: true,
    },
  });

  if (!pkg || !pkg.isPublished) {
    throw new CatServiceError("Paket tryout tidak ditemukan atau belum dipublikasikan.", 404);
  }

  // Otorisasi tier sisi server (tidak boleh hanya di UI)
  if (pkg.isPremium && !isPremiumTier(actor.tier)) {
    throw new CatServiceError(
      "Paket ini khusus pengguna Premium 1 Tahun (Rp20.000 untuk 1 tahun).",
      403
    );
  }

  // Cek apakah ada attempt aktif untuk paket ini
  const activeAttempt = await prisma.attempt.findFirst({
    where: {
      userId: actor.id,
      packageId: pkg.id,
      status: "IN_PROGRESS",
    },
    orderBy: { startedAt: "desc" },
  });

  const now = new Date();
  if (activeAttempt) {
    // Jika sesi aktif sudah melewati batas waktu server, auto-submit dulu
    if (now.getTime() > activeAttempt.expiresAt.getTime() + SUBMIT_NETWORK_GRACE_MS) {
      await finalizeAttemptInServer(actor.id, activeAttempt.id, [], true);
    } else {
      return { attemptId: activeAttempt.id, resumed: true };
    }
  }

  const [passingGrade, profile, existingAttemptCount] = await Promise.all([
    getActiveUmumPassingGrade(),
    prisma.profile.findUnique({
      where: { userId: actor.id },
      select: { province: true, targetMinistryId: true },
    }),
    prisma.attempt.count({
      where: { userId: actor.id, packageId: pkg.id },
    }),
  ]);

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + pkg.durationMinutes * 60 * 1000);

  const created = await prisma.attempt.create({
    data: {
      userId: actor.id,
      packageId: pkg.id,
      passingGradeConfigId: passingGrade.id,
      status: "IN_PROGRESS",
      startedAt,
      expiresAt,
      isFirstAttempt: existingAttemptCount === 0,
      provinceSnapshot: profile?.province ?? null,
      ministryIdSnapshot: profile?.targetMinistryId ?? null,
    },
    select: { id: true },
  });

  return { attemptId: created.id, resumed: false };
}

/**
 * Payload soal ujian untuk halaman CAT aktif.
 * PENTING: Kunci jawaban (correctOption), bobot TKP (tkpScore), dan pembahasan
 * TIDAK PERNAH dikirim ke klien selama attempt masih IN_PROGRESS.
 */
export async function getActiveAttemptPayload(
  userId: string,
  attemptId: string
) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      package: {
        select: {
          id: true,
          slug: true,
          title: true,
          type: true,
          durationMinutes: true,
          packageQuestions: {
            orderBy: { orderIndex: "asc" },
            include: {
              question: {
                select: {
                  id: true,
                  category: true,
                  stem: true,
                  imageUrl: true,
                  optionsJson: true,
                  subTopic: { select: { name: true } },
                },
              },
            },
          },
        },
      },
      answers: {
        select: {
          questionId: true,
          selectedOption: true,
          isDoubtful: true,
          timeSpentSeconds: true,
          clientUpdatedAt: true,
        },
      },
    },
  });

  if (!attempt || attempt.userId !== userId) {
    throw new CatServiceError("Sesi ujian tidak ditemukan.", 404);
  }

  if (attempt.status !== "IN_PROGRESS") {
    return {
      status: attempt.status,
      attemptId: attempt.id,
      packageSlug: attempt.package.slug,
    } as const;
  }

  const now = new Date();
  if (now.getTime() > attempt.expiresAt.getTime() + SUBMIT_NETWORK_GRACE_MS) {
    await finalizeAttemptInServer(userId, attempt.id, [], true);
    return {
      status: "AUTO_SUBMITTED" as const,
      attemptId: attempt.id,
      packageSlug: attempt.package.slug,
    };
  }

  return {
    status: "IN_PROGRESS" as const,
    attemptId: attempt.id,
    packageTitle: attempt.package.title,
    packageSlug: attempt.package.slug,
    packageType: attempt.package.type,
    startedAt: attempt.startedAt.toISOString(),
    expiresAt: attempt.expiresAt.toISOString(),
    serverNow: now.toISOString(),
    questions: attempt.package.packageQuestions.map((pq) => {
      const safeOptions = parseQuestionOptions(pq.question.optionsJson).map(
        ({ key, text, imageUrl }) => ({ key, text, imageUrl })
      );
      return {
        orderIndex: pq.orderIndex,
        id: pq.question.id,
        category: pq.question.category,
        subTopicName: pq.question.subTopic.name,
        stem: pq.question.stem,
        imageUrl: pq.question.imageUrl,
        options: safeOptions,
      };
    }),
    savedAnswers: attempt.answers.map((a) => ({
      questionId: a.questionId,
      selectedOption: a.selectedOption,
      isDoubtful: a.isDoubtful,
      timeSpentSeconds: a.timeSpentSeconds,
      clientUpdatedAt: a.clientUpdatedAt.toISOString(),
    })),
  };
}

/**
 * Menyimpan jawaban autosave secara batch dengan resolusi konflik:
 * Timestamp terbaru (`clientUpdatedAt`) menang agar jaringan lambat/out-of-order
 * tidak menimpa perubahan jawaban terbaru user.
 */
export async function syncAttemptAnswers(
  userId: string,
  attemptId: string,
  items: SyncAnswerItemInput[]
): Promise<{
  syncedCount: number;
  serverNow: string;
  remainingSeconds: number;
  expired: boolean;
}> {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    select: {
      id: true,
      userId: true,
      status: true,
      expiresAt: true,
      package: {
        select: {
          packageQuestions: { select: { questionId: true } },
        },
      },
    },
  });

  if (!attempt || attempt.userId !== userId) {
    throw new CatServiceError("Sesi ujian tidak ditemukan.", 404);
  }

  if (attempt.status !== "IN_PROGRESS") {
    return {
      syncedCount: 0,
      serverNow: new Date().toISOString(),
      remainingSeconds: 0,
      expired: true,
    };
  }

  const now = new Date();
  const isExpired =
    now.getTime() > attempt.expiresAt.getTime() + SUBMIT_NETWORK_GRACE_MS;

  if (isExpired) {
    await finalizeAttemptInServer(userId, attempt.id, [], true);
    return {
      syncedCount: 0,
      serverNow: now.toISOString(),
      remainingSeconds: 0,
      expired: true,
    };
  }

  const validQuestionIds = new Set(
    attempt.package.packageQuestions.map((pq) => pq.questionId)
  );
  const filteredItems = items.filter((item) =>
    validQuestionIds.has(item.questionId)
  );

  if (filteredItems.length === 0) {
    return {
      syncedCount: 0,
      serverNow: now.toISOString(),
      remainingSeconds: Math.max(
        0,
        Math.floor((attempt.expiresAt.getTime() - now.getTime()) / 1000)
      ),
      expired: false,
    };
  }

  // Ambil state existing untuk resolusi konflik timestamp terbaru menang
  const existingAnswers = await prisma.attemptAnswer.findMany({
    where: {
      attemptId,
      questionId: { in: filteredItems.map((i) => i.questionId) },
    },
    select: {
      questionId: true,
      clientUpdatedAt: true,
      timeSpentSeconds: true,
    },
  });
  const existingMap = new Map(existingAnswers.map((a) => [a.questionId, a]));

  const upserts = [];
  for (const item of filteredItems) {
    const incomingDate = new Date(item.clientUpdatedAt);
    const safeClientDate = Number.isNaN(incomingDate.getTime())
      ? now
      : incomingDate;
    const prev = existingMap.get(item.questionId);

    // Aturan konflik: tolak overwrite jika timestamp masuk lebih lama dari yang sudah di server
    if (prev && safeClientDate.getTime() < prev.clientUpdatedAt.getTime()) {
      continue;
    }

    const safeOption =
      item.selectedOption && ["A", "B", "C", "D", "E"].includes(item.selectedOption.toUpperCase())
        ? item.selectedOption.toUpperCase()
        : null;
    const mergedTime = Math.max(
      prev?.timeSpentSeconds ?? 0,
      Math.max(0, Math.min(3600, Math.round(item.timeSpentSeconds)))
    );

    upserts.push(
      prisma.attemptAnswer.upsert({
        where: {
          attemptId_questionId: {
            attemptId,
            questionId: item.questionId,
          },
        },
        update: {
          selectedOption: safeOption,
          isDoubtful: Boolean(item.isDoubtful),
          timeSpentSeconds: mergedTime,
          clientUpdatedAt: safeClientDate,
        },
        create: {
          attemptId,
          questionId: item.questionId,
          selectedOption: safeOption,
          isDoubtful: Boolean(item.isDoubtful),
          timeSpentSeconds: mergedTime,
          clientUpdatedAt: safeClientDate,
        },
      })
    );
  }

  if (upserts.length > 0) {
    await prisma.$transaction(upserts);
  }

  return {
    syncedCount: upserts.length,
    serverNow: now.toISOString(),
    remainingSeconds: Math.max(
      0,
      Math.floor((attempt.expiresAt.getTime() - now.getTime()) / 1000)
    ),
    expired: false,
  };
}

/**
 * Menyelesaikan sesi ujian secara atomik dan menghitung skor BKN di server.
 */
export async function finalizeAttemptInServer(
  userId: string,
  attemptId: string,
  finalAnswers: SyncAnswerItemInput[] = [],
  requestedAutoSubmit = false
) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      passingGradeConfig: true,
      package: {
        include: {
          packageQuestions: {
            orderBy: { orderIndex: "asc" },
            include: {
              question: {
                select: {
                  id: true,
                  category: true,
                  optionsJson: true,
                  correctOption: true,
                },
              },
            },
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt || attempt.userId !== userId) {
    throw new CatServiceError("Sesi ujian tidak ditemukan.", 404);
  }

  // Idempoten: jika sudah pernah disubmit, langsung kembalikan skor tersimpan
  if (attempt.status !== "IN_PROGRESS") {
    return {
      attemptId: attempt.id,
      status: attempt.status,
      twkScore: attempt.twkScore,
      tiuScore: attempt.tiuScore,
      tkpScore: attempt.tkpScore,
      totalScore: attempt.totalScore,
      isPassed: attempt.isPassed,
      durationSeconds: attempt.durationSeconds ?? 0,
    };
  }

  const now = new Date();
  const isOverdue =
    now.getTime() > attempt.expiresAt.getTime() + SUBMIT_NETWORK_GRACE_MS;

  // Gabungkan finalAnswers hanya jika masih dalam batas waktu (+ grace period)
  if (!isOverdue && finalAnswers.length > 0) {
    await syncAttemptAnswers(userId, attemptId, finalAnswers);
  }

  // Muat ulang jawaban final dari DB
  const latestAnswers = await prisma.attemptAnswer.findMany({
    where: { attemptId },
  });
  const answersByQuestionId = new Map<string, string | null>(
    latestAnswers.map((a) => [a.questionId, a.selectedOption])
  );

  const scorableQuestions = attempt.package.packageQuestions.map((pq) => ({
    id: pq.question.id,
    category: pq.question.category,
    options: parseQuestionOptions(pq.question.optionsJson),
    correctOption: pq.question.correctOption,
  }));

  const evaluation = evaluateAttemptScore({
    questions: scorableQuestions,
    answersByQuestionId,
    passingGrade: {
      twkMin: attempt.passingGradeConfig.twkMin,
      tiuMin: attempt.passingGradeConfig.tiuMin,
      tkpMin: attempt.passingGradeConfig.tkpMin,
      totalMin: attempt.passingGradeConfig.totalMin,
    },
    packageType: attempt.package.type,
  });

  const maxAllowedDuration = Math.max(
    1,
    Math.floor((attempt.expiresAt.getTime() - attempt.startedAt.getTime()) / 1000)
  );
  const rawElapsed = Math.max(
    1,
    Math.floor((now.getTime() - attempt.startedAt.getTime()) / 1000)
  );
  const durationSeconds = Math.min(rawElapsed, maxAllowedDuration);
  const finalStatus =
    requestedAutoSubmit || isOverdue ? "AUTO_SUBMITTED" : "SUBMITTED";
  const submittedAt = isOverdue ? attempt.expiresAt : now;

  // Simpan skor tiap jawaban (termasuk soal kosong agar rapor diagnostik akurat!)
  await prisma.$transaction(async (tx) => {
    for (const detail of evaluation.details) {
      await tx.attemptAnswer.upsert({
        where: {
          attemptId_questionId: {
            attemptId,
            questionId: detail.questionId,
          },
        },
        update: {
          earnedPoints: detail.earnedPoints,
        },
        create: {
          attemptId,
          questionId: detail.questionId,
          selectedOption: detail.selectedOption,
          isDoubtful: false,
          timeSpentSeconds: 0,
          earnedPoints: detail.earnedPoints,
          clientUpdatedAt: submittedAt,
        },
      });
    }

    await tx.attempt.update({
      where: { id: attemptId },
      data: {
        status: finalStatus,
        submittedAt,
        durationSeconds,
        twkScore: evaluation.twkScore,
        tiuScore: evaluation.tiuScore,
        tkpScore: evaluation.tkpScore,
        totalScore: evaluation.totalScore,
        isPassed: evaluation.isPassed,
      },
    });
  });

  // Invalidasi cache leaderboard paket ini
  await cacheDeletePrefix(`leaderboard:${attempt.packageId}:`);

  return {
    attemptId: attempt.id,
    status: finalStatus,
    twkScore: evaluation.twkScore,
    tiuScore: evaluation.tiuScore,
    tkpScore: evaluation.tkpScore,
    totalScore: evaluation.totalScore,
    isPassed: evaluation.isPassed,
    durationSeconds,
  };
}

/**
 * Mengambil pembahasan lengkap beserta jawaban user, kunci, bobot TKP 1-5,
 * penjelasan terstruktur, dan waktu yang dihabiskan per soal.
 */
export async function getAttemptReviewPayload(
  userId: string,
  attemptId: string
) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      passingGradeConfig: true,
      package: {
        include: {
          packageQuestions: {
            orderBy: { orderIndex: "asc" },
            include: {
              question: {
                include: {
                  subTopic: { select: { id: true, name: true, slug: true } },
                },
              },
            },
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt || attempt.userId !== userId) {
    throw new CatServiceError("Hasil tryout tidak ditemukan.", 404);
  }

  if (attempt.status === "IN_PROGRESS") {
    throw new CatServiceError(
      "Selesaikan ujian terlebih dahulu untuk membuka pembahasan.",
      400
    );
  }

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  const counts = { twk: 0, tiu: 0, tkp: 0 };
  const items = attempt.package.packageQuestions.map((pq) => {
    const q = pq.question;
    if (q.category === "TWK") counts.twk += 1;
    else if (q.category === "TIU") counts.tiu += 1;
    else counts.tkp += 1;

    const ans = answerMap.get(q.id);
    const options: QuestionOptionItem[] = parseQuestionOptions(q.optionsJson);

    return {
      orderIndex: pq.orderIndex,
      questionId: q.id,
      category: q.category,
      subTopicName: q.subTopic.name,
      stem: q.stem,
      imageUrl: q.imageUrl,
      options,
      correctOption: q.correctOption,
      explanation: q.explanation,
      selectedOption: ans?.selectedOption ?? null,
      earnedPoints: ans?.earnedPoints ?? 0,
      timeSpentSeconds: ans?.timeSpentSeconds ?? 0,
      isDoubtful: ans?.isDoubtful ?? false,
    };
  });

  const effectivePassingGrade = resolveEffectivePassingGrade(
    {
      twkMin: attempt.passingGradeConfig.twkMin,
      tiuMin: attempt.passingGradeConfig.tiuMin,
      tkpMin: attempt.passingGradeConfig.tkpMin,
      totalMin: attempt.passingGradeConfig.totalMin,
    },
    attempt.package.type,
    counts
  );

  return {
    attemptId: attempt.id,
    packageId: attempt.package.id,
    packageSlug: attempt.package.slug,
    packageTitle: attempt.package.title,
    packageType: attempt.package.type,
    status: attempt.status,
    submittedAt: attempt.submittedAt?.toISOString() ?? null,
    durationSeconds: attempt.durationSeconds ?? 0,
    twkScore: attempt.twkScore,
    tiuScore: attempt.tiuScore,
    tkpScore: attempt.tkpScore,
    totalScore: attempt.totalScore,
    twkMax: counts.twk * 5,
    tiuMax: counts.tiu * 5,
    tkpMax: counts.tkp * 5,
    totalMax: (counts.twk + counts.tiu + counts.tkp) * 5,
    effectivePassingGrade,
    isPassed: attempt.isPassed,
    isFirstAttempt: attempt.isFirstAttempt,
    items,
  };
}
