import { prisma } from "@/server/db/prisma";
import type { AuthenticatedActor } from "@/server/auth/guards";
import { isPremiumTier } from "@/server/auth/policies";
import {
  analyzeProgressDiagnostics,
  type DiagnosticAnswerRecord,
  type SubTopicMetric,
} from "@/lib/scoring/diagnostics";

export interface ScoreTrendPoint {
  attemptId: string;
  label: string;
  dateLabel: string;
  packageTitle: string;
  twkScore: number;
  tiuScore: number;
  tkpScore: number;
  totalScore: number;
  isPassed: boolean;
}

export interface DiagnosticReportPayload {
  isPremiumUnlocked: boolean;
  totalCompletedAttempts: number;
  totalQuestionsAnalyzed: number;
  headlineMentorInsight: string;
  categoryAverages: Array<{
    category: "TWK" | "TIU" | "TKP";
    accuracyPct: number;
    questionCount: number;
  }>;
  scoreTrend: ScoreTrendPoint[];
  // Untuk FREE: topWeaknesses hanya menampilkan 1 pratinjau (tanpa detail penuh / drill)
  topWeaknessesPreviewCount: number;
  topWeaknesses: SubTopicMetric[];
  // Untuk FREE: subTopics dikosongkan di server agar tidak bocor di RSC/API payload
  subTopics: SubTopicMetric[];
  lockedSubTopicsCount: number;
}

/**
 * Mengambil Rapor Evaluasi Progres Diagnostik lintas attempt user.
 * Penegakan tier FREE (Pratinjau) vs PREMIUM_LIFETIME (Penuh) dilakukan di SERVER.
 */
export async function getUserDiagnosticReport(
  actor: AuthenticatedActor
): Promise<DiagnosticReportPayload> {
  const isPremium = isPremiumTier(actor.tier);

  const completedAttempts = await prisma.attempt.findMany({
    where: {
      userId: actor.id,
      status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
    },
    orderBy: { submittedAt: "desc" },
    take: 15, // Maksimal 15 attempt terakhir untuk pembobotan mutakhir
    include: {
      package: { select: { title: true } },
      answers: {
        select: {
          earnedPoints: true,
          timeSpentSeconds: true,
          question: {
            select: {
              category: true,
              subTopic: { select: { id: true, slug: true, name: true } },
            },
          },
        },
      },
    },
  });

  const records: DiagnosticAnswerRecord[] = [];
  completedAttempts.forEach((attempt, attemptIdx) => {
    for (const ans of attempt.answers) {
      records.push({
        attemptOrderFromNewest: attemptIdx,
        category: ans.question.category,
        subTopicId: ans.question.subTopic.id,
        subTopicSlug: ans.question.subTopic.slug,
        subTopicName: ans.question.subTopic.name,
        earnedPoints: ans.earnedPoints,
        maxPoints: 5,
        timeSpentSeconds: ans.timeSpentSeconds,
      });
    }
  });

  const summary = analyzeProgressDiagnostics(records, 3);

  const scoreTrend: ScoreTrendPoint[] = [...completedAttempts]
    .reverse()
    .map((a, idx) => ({
      attemptId: a.id,
      label: `TO #${idx + 1}`,
      dateLabel: a.submittedAt
        ? new Intl.DateTimeFormat("id-ID", {
            day: "2-digit",
            month: "short",
            timeZone: "Asia/Jakarta",
          }).format(a.submittedAt)
        : "-",
      packageTitle: a.package.title,
      twkScore: a.twkScore,
      tiuScore: a.tiuScore,
      tkpScore: a.tkpScore,
      totalScore: a.totalScore,
      isPassed: a.isPassed,
    }));

  // Server-side paywall filtering untuk akun FREE (Pratinjau)
  if (!isPremium) {
    return {
      isPremiumUnlocked: false,
      totalCompletedAttempts: completedAttempts.length,
      totalQuestionsAnalyzed: summary.totalQuestionsAnalyzed,
      headlineMentorInsight: summary.headlineMentorInsight,
      categoryAverages: summary.categoryAverages,
      scoreTrend: scoreTrend.slice(-3),
      topWeaknessesPreviewCount: summary.topWeaknesses.length,
      // Hanya 1 preview kelemahan utama untuk akun gratis; sisanya terkunci di server
      topWeaknesses: summary.topWeaknesses.slice(0, 1),
      subTopics: [],
      lockedSubTopicsCount: summary.subTopics.length,
    };
  }

  return {
    isPremiumUnlocked: true,
    totalCompletedAttempts: completedAttempts.length,
    totalQuestionsAnalyzed: summary.totalQuestionsAnalyzed,
    headlineMentorInsight: summary.headlineMentorInsight,
    categoryAverages: summary.categoryAverages,
    scoreTrend,
    topWeaknessesPreviewCount: summary.topWeaknesses.length,
    topWeaknesses: summary.topWeaknesses,
    subTopics: summary.subTopics,
    lockedSubTopicsCount: 0,
  };
}

/**
 * Membuat / memulihkan paket Drill otomatis (10 soal) berdasarkan sub-topik kelemahan
 * untuk pengguna Premium Lifetime.
 */
export async function startSubTopicDrill(
  actor: AuthenticatedActor,
  subTopicSlug: string
): Promise<{ packageSlug: string }> {
  if (!isPremiumTier(actor.tier)) {
    throw new Error("PREMIUM_REQUIRED");
  }

  const subTopic = await prisma.subTopic.findUnique({
    where: { slug: subTopicSlug },
    include: {
      questions: {
        where: { isActive: true },
        take: 10,
        select: { id: true },
      },
    },
  });

  if (!subTopic || subTopic.questions.length === 0) {
    throw new Error("SUBTOPIC_EMPTY");
  }

  const drillSlug = `drill-${subTopic.slug}`;
  const pkg = await prisma.tryoutPackage.upsert({
    where: { slug: drillSlug },
    update: {
      title: `Drill Fokus: ${subTopic.name}`,
      questionCount: subTopic.questions.length,
      durationMinutes: Math.max(8, subTopic.questions.length),
      isPublished: true,
    },
    create: {
      slug: drillSlug,
      title: `Drill Fokus: ${subTopic.name}`,
      description: `Paket latihan terfokus untuk memperbaiki akurasi pada sub-topik ${subTopic.name} (${subTopic.category}).`,
      type: "DRILL_SUBTOPIC",
      isPremium: true,
      subTopicId: subTopic.id,
      durationMinutes: Math.max(8, subTopic.questions.length),
      questionCount: subTopic.questions.length,
      isPublished: true,
      publishedAt: new Date(),
    },
  });

  const existingCount = await prisma.tryoutPackageQuestion.count({
    where: { packageId: pkg.id },
  });
  if (existingCount === 0) {
    await prisma.tryoutPackageQuestion.createMany({
      data: subTopic.questions.map((q, idx) => ({
        packageId: pkg.id,
        questionId: q.id,
        orderIndex: idx + 1,
      })),
    });
  }

  return { packageSlug: pkg.slug };
}
