import type { QuestionCategory } from "@prisma/client";

export interface DiagnosticAnswerRecord {
  attemptOrderFromNewest: number; // 0 = attempt terbaru, 1 = sebelumnya, dst.
  category: QuestionCategory;
  subTopicId: string;
  subTopicSlug: string;
  subTopicName: string;
  earnedPoints: number; // 0..5
  maxPoints: number;    // 5
  timeSpentSeconds: number;
}

export interface SubTopicMetric {
  subTopicId: string;
  subTopicSlug: string;
  subTopicName: string;
  category: QuestionCategory;
  questionCount: number;
  weightedAccuracyPct: number; // 0..100 (TKP = % dari skor maksimum)
  rawAccuracyPct: number;
  avgTimeSeconds: number;
  mentorAdvice: string;
  recommendedDrillCount: number;
}

export interface DiagnosticSummary {
  totalQuestionsAnalyzed: number;
  minSampleThreshold: number;
  subTopics: SubTopicMetric[];
  topWeaknesses: SubTopicMetric[];
  categoryAverages: Array<{
    category: QuestionCategory;
    accuracyPct: number;
    questionCount: number;
  }>;
  headlineMentorInsight: string;
}

/**
 * Bobot eksponensial untuk attempt terbaru agar progres mutakhir lebih menentukan
 * dibandingkan kesalahan di attempt lama (attempt 0 => 1.0, attempt 1 => 0.75, dst.).
 */
function recencyWeight(attemptOrderFromNewest: number): number {
  return Math.max(0.35, Math.pow(0.75, Math.max(0, attemptOrderFromNewest)));
}

function buildMentorAdvice(
  subTopicName: string,
  category: QuestionCategory,
  accuracyPct: number,
  avgTimeSeconds: number
): { advice: string; drillCount: number } {
  const drillCount = accuracyPct < 50 ? 10 : accuracyPct < 70 ? 15 : 20;

  if (accuracyPct < 45) {
    return {
      advice: `Akurasi ${subTopicName} kamu ${accuracyPct}%, Rekan. Mulai dari ${drillCount} soal dasar dulu, ya, sebelum mengejar kecepatan.`,
      drillCount,
    };
  }
  if (accuracyPct < 70) {
    if (avgTimeSeconds > 65) {
      return {
        advice: `${subTopicName} masih di ${accuracyPct}% dengan rata-rata ${avgTimeSeconds} detik/soal. Latih pola cepat pada ${drillCount} soal drill supaya waktu bacamu lebih hemat.`,
        drillCount,
      };
    }
    return {
      advice: `${subTopicName} sudah di ${accuracyPct}%, tinggal satu langkah lagi menembus zona aman. Ambil ${drillCount} soal drill terfokus minggu ini.`,
      drillCount,
    };
  }

  if (category === "TKP") {
    return {
      advice: `Skor ${subTopicName} kamu kuat (${accuracyPct}% dari skor maksimum). Pertahankan konsistensi memilih opsi bernilai 5.`,
      drillCount,
    };
  }
  return {
    advice: `${subTopicName} sudah solid (${accuracyPct}%). Cukup jaga ketajaman lewat latihan rutin agar tidak turun.`,
    drillCount,
  };
}

/**
 * Menganalisis riwayat jawaban lintas attempt dengan pembobotan attempt terbaru
 * dan mendeteksi maksimal 3 kelemahan terbesar (hanya untuk sub-topik dengan
 * jumlah soal >= minQuestions, default 3 sesuai PRD).
 */
export function analyzeProgressDiagnostics(
  records: DiagnosticAnswerRecord[],
  minQuestions = 3
): DiagnosticSummary {
  const bySubTopic = new Map<
    string,
    {
      subTopicId: string;
      subTopicSlug: string;
      subTopicName: string;
      category: QuestionCategory;
      count: number;
      rawEarned: number;
      rawMax: number;
      weightedEarned: number;
      weightedMax: number;
      totalTimeSeconds: number;
    }
  >();

  for (const r of records) {
    const w = recencyWeight(r.attemptOrderFromNewest);
    const existing = bySubTopic.get(r.subTopicId);
    if (existing) {
      existing.count += 1;
      existing.rawEarned += r.earnedPoints;
      existing.rawMax += r.maxPoints;
      existing.weightedEarned += r.earnedPoints * w;
      existing.weightedMax += r.maxPoints * w;
      existing.totalTimeSeconds += Math.max(0, r.timeSpentSeconds);
    } else {
      bySubTopic.set(r.subTopicId, {
        subTopicId: r.subTopicId,
        subTopicSlug: r.subTopicSlug,
        subTopicName: r.subTopicName,
        category: r.category,
        count: 1,
        rawEarned: r.earnedPoints,
        rawMax: r.maxPoints,
        weightedEarned: r.earnedPoints * w,
        weightedMax: r.maxPoints * w,
        totalTimeSeconds: Math.max(0, r.timeSpentSeconds),
      });
    }
  }

  const subTopics: SubTopicMetric[] = Array.from(bySubTopic.values())
    .map((agg) => {
      const weightedAccuracyPct =
        agg.weightedMax > 0
          ? Math.round((agg.weightedEarned / agg.weightedMax) * 100)
          : 0;
      const rawAccuracyPct =
        agg.rawMax > 0 ? Math.round((agg.rawEarned / agg.rawMax) * 100) : 0;
      const avgTimeSeconds =
        agg.count > 0 ? Math.round(agg.totalTimeSeconds / agg.count) : 0;
      const { advice, drillCount } = buildMentorAdvice(
        agg.subTopicName,
        agg.category,
        weightedAccuracyPct,
        avgTimeSeconds
      );

      return {
        subTopicId: agg.subTopicId,
        subTopicSlug: agg.subTopicSlug,
        subTopicName: agg.subTopicName,
        category: agg.category,
        questionCount: agg.count,
        weightedAccuracyPct,
        rawAccuracyPct,
        avgTimeSeconds,
        mentorAdvice: advice,
        recommendedDrillCount: drillCount,
      };
    })
    .sort((a, b) => a.weightedAccuracyPct - b.weightedAccuracyPct);

  // Deteksi 3 kelemahan terbesar: hanya sub-topik dengan jumlah soal >= minQuestions
  const topWeaknesses = subTopics
    .filter((st) => st.questionCount >= minQuestions)
    .slice(0, 3);

  const categories: QuestionCategory[] = ["TWK", "TIU", "TKP"];
  const categoryAverages = categories.map((cat) => {
    const matching = subTopics.filter((s) => s.category === cat);
    const totalCount = matching.reduce((sum, s) => sum + s.questionCount, 0);
    const weightedSum = matching.reduce(
      (sum, s) => sum + s.weightedAccuracyPct * s.questionCount,
      0
    );
    return {
      category: cat,
      accuracyPct: totalCount > 0 ? Math.round(weightedSum / totalCount) : 0,
      questionCount: totalCount,
    };
  });

  const headlineMentorInsight =
    topWeaknesses.length > 0
      ? topWeaknesses[0]!.mentorAdvice
      : records.length > 0
        ? "Datamu mulai terkumpul, Rekan. Selesaikan 1–2 simulasi lagi agar setiap sub-topik punya minimal 3 soal untuk diagnosis kelemahan yang akurat."
        : "Belum ada data tryout selesai. Mulai dari Mini Simulasi SKD gratis (15 menit) untuk memetakan kekuatan dan kelemahan awalmu, Rekan.";

  return {
    totalQuestionsAnalyzed: records.length,
    minSampleThreshold: minQuestions,
    subTopics,
    topWeaknesses,
    categoryAverages,
    headlineMentorInsight,
  };
}
