import { prisma } from "@/server/db/prisma";
import { getPreviousWibDateString, getWibDateString } from "@/lib/time/wib";
import {
  parseQuestionOptions,
  scoreSingleQuestion,
} from "@/lib/scoring/bkn";
import { deterministicShuffle } from "./duel.service";

const DAILY_QUESTION_COUNT = 4; // 3-4 soal deterministik per tanggal WIB

/**
 * Mengambil atau membuat set 4 soal deterministik untuk hari ini (Asia/Jakarta).
 * Sama untuk seluruh pengguna pada tanggal WIB tersebut agar bisa didiskusikan di komunitas.
 */
export async function getOrCreateTodayStreakSet(dateWib = getWibDateString()) {
  const existing = await prisma.dailyStreakSet.findUnique({
    where: { dateWib },
  });
  if (existing) return existing;

  const pool = await prisma.question.findMany({
    where: { isActive: true, isFreePool: true },
    orderBy: { id: "asc" },
    select: { id: true },
    take: 200,
  });

  const picked = deterministicShuffle(
    pool.map((q) => q.id),
    `rekanasn-daily-streak:${dateWib}`
  ).slice(0, Math.min(DAILY_QUESTION_COUNT, pool.length));

  return prisma.dailyStreakSet.upsert({
    where: { dateWib },
    update: {},
    create: {
      dateWib,
      questionIdsJson: picked,
    },
  });
}

export async function getTodayTrivia(dateWib = getWibDateString()) {
  // 1. Cek trivia terjadwal khusus tanggal WIB hari ini
  const scheduled = await prisma.dailyTrivia.findFirst({
    where: { scheduledDate: dateWib, isActive: true },
  });
  if (scheduled) return scheduled;

  // 2. Fallback: rotasi deterministik harian dari seluruh pool trivia aktif
  const pool = await prisma.dailyTrivia.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
  });
  if (pool.length === 0) return null;

  const dayHash = Array.from(dateWib).reduce(
    (acc, ch) => acc * 31 + ch.charCodeAt(0),
    7
  );
  return pool[Math.abs(dayHash) % pool.length] ?? null;
}

export async function getDailyStreakDashboardData(userId: string) {
  const todayWib = getWibDateString();
  const yesterdayWib = getPreviousWibDateString(todayWib);

  const [todaySet, userStreak, todayCompletion, top10Raw, trivia] =
    await Promise.all([
      getOrCreateTodayStreakSet(todayWib),
      prisma.dailyStreak.findUnique({ where: { userId } }),
      prisma.dailyStreakCompletion.findUnique({
        where: { userId_dateWib: { userId, dateWib: todayWib } },
      }),
      prisma.dailyStreak.findMany({
        where: { currentStreak: { gt: 0 } },
        orderBy: [
          { weeklyActiveDays: "desc" },
          { currentStreak: "desc" },
          { longestStreak: "desc" },
        ],
        take: 10,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              profile: {
                select: {
                  displayName: true,
                  province: true,
                  isAnonymousOnBoard: true,
                },
              },
            },
          },
        },
      }),
      getTodayTrivia(todayWib),
    ]);

  const questionIds = (todaySet.questionIdsJson as string[]) ?? [];
  const dbQuestions = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: {
      id: true,
      category: true,
      stem: true,
      optionsJson: true,
      correctOption: true,
      explanation: true,
      subTopic: { select: { name: true } },
    },
  });

  // Pertahankan urutan sesuai questionIds
  const qMap = new Map(dbQuestions.map((q) => [q.id, q]));
  const orderedQuestions = questionIds
    .map((id) => qMap.get(id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  // Jika user terakhir selesai sebelum kemarin, streak aktif dianggap 0 untuk tampilan
  const isStreakStillAlive =
    userStreak?.lastCompletedDate === todayWib ||
    userStreak?.lastCompletedDate === yesterdayWib;

  const top10Weekly = top10Raw.map((row, idx) => {
    const baseName =
      row.user.profile?.displayName ?? row.user.name ?? "Pejuang CPNS";
    const displayName = row.user.profile?.isAnonymousOnBoard
      ? `${baseName.charAt(0).toUpperCase()}. (Anonim)`
      : baseName;
    return {
      rank: idx + 1,
      userId: row.userId,
      displayName,
      province: row.user.profile?.province ?? "Indonesia",
      currentStreak: row.currentStreak,
      weeklyActiveDays: row.weeklyActiveDays,
      isCurrentUser: row.userId === userId,
    };
  });

  return {
    todayWib,
    streakSetId: todaySet.id,
    completedToday: Boolean(todayCompletion),
    todayResult: todayCompletion
      ? {
          correctCount: todayCompletion.correctCount,
          totalCount: todayCompletion.totalCount,
        }
      : null,
    streak: {
      currentStreak: isStreakStillAlive ? userStreak?.currentStreak ?? 0 : 0,
      longestStreak: userStreak?.longestStreak ?? 0,
      weeklyActiveDays: userStreak?.weeklyActiveDays ?? 0,
      lastCompletedDate: userStreak?.lastCompletedDate ?? null,
    },
    questions: orderedQuestions.map((q) => ({
      id: q.id,
      category: q.category,
      subTopicName: q.subTopic.name,
      stem: q.stem,
      options: parseQuestionOptions(q.optionsJson).map(({ key, text, tkpScore }) => ({
        key,
        text,
        // Kunci & bobot hanya dikirim setelah selesai hari ini
        ...(todayCompletion ? { tkpScore } : {}),
      })),
      ...(todayCompletion
        ? { correctOption: q.correctOption, explanation: q.explanation }
        : {}),
    })),
    top10Weekly,
    trivia: trivia
      ? {
          category: trivia.category,
          title: trivia.title,
          content: trivia.content,
          sourceReference: trivia.sourceReference,
        }
      : null,
  };
}

export async function completeTodayDailyStreak(params: {
  userId: string;
  answers: Record<string, string | null>;
}) {
  const todayWib = getWibDateString();
  const yesterdayWib = getPreviousWibDateString(todayWib);

  const already = await prisma.dailyStreakCompletion.findUnique({
    where: { userId_dateWib: { userId: params.userId, dateWib: todayWib } },
  });

  if (already) {
    const existingStreak = await prisma.dailyStreak.findUnique({
      where: { userId: params.userId },
    });
    return {
      alreadyCompleted: true,
      correctCount: already.correctCount,
      totalCount: already.totalCount,
      currentStreak: existingStreak?.currentStreak ?? 1,
      longestStreak: existingStreak?.longestStreak ?? 1,
    };
  }

  const todaySet = await getOrCreateTodayStreakSet(todayWib);
  const questionIds = (todaySet.questionIdsJson as string[]) ?? [];
  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    select: {
      id: true,
      category: true,
      optionsJson: true,
      correctOption: true,
    },
  });

  let correctCount = 0;
  for (const q of questions) {
    const picked = params.answers[q.id] ?? null;
    const scored = scoreSingleQuestion(
      {
        id: q.id,
        category: q.category,
        options: parseQuestionOptions(q.optionsJson),
        correctOption: q.correctOption,
      },
      picked
    );
    if (scored.earnedPoints >= 4) {
      // Benar untuk TWK/TIU (5) atau skor 4-5 untuk TKP
      correctCount += 1;
    }
  }

  const prevStreak = await prisma.dailyStreak.findUnique({
    where: { userId: params.userId },
  });

  const nextCurrent =
    prevStreak?.lastCompletedDate === yesterdayWib
      ? (prevStreak.currentStreak ?? 0) + 1
      : 1;
  const nextLongest = Math.max(prevStreak?.longestStreak ?? 0, nextCurrent);
  const nextWeekly = Math.min(
    7,
    prevStreak?.lastCompletedDate === yesterdayWib
      ? (prevStreak.weeklyActiveDays ?? 0) + 1
      : 1
  );

  await prisma.$transaction([
    prisma.dailyStreakCompletion.create({
      data: {
        userId: params.userId,
        streakSetId: todaySet.id,
        dateWib: todayWib,
        correctCount,
        totalCount: questions.length,
      },
    }),
    prisma.dailyStreak.upsert({
      where: { userId: params.userId },
      update: {
        currentStreak: nextCurrent,
        longestStreak: nextLongest,
        weeklyActiveDays: nextWeekly,
        lastCompletedDate: todayWib,
      },
      create: {
        userId: params.userId,
        currentStreak: nextCurrent,
        longestStreak: nextLongest,
        weeklyActiveDays: nextWeekly,
        lastCompletedDate: todayWib,
      },
    }),
  ]);

  return {
    alreadyCompleted: false,
    correctCount,
    totalCount: questions.length,
    currentStreak: nextCurrent,
    longestStreak: nextLongest,
  };
}
