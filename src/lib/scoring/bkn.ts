import type { QuestionCategory, TryoutPackageType } from "@prisma/client";

export interface QuestionOptionItem {
  key: "A" | "B" | "C" | "D" | "E";
  text: string;
  imageUrl?: string;
  tkpScore?: number;
}

export interface ScorableQuestion {
  id: string;
  category: QuestionCategory;
  options: QuestionOptionItem[];
  correctOption: string | null;
}

export interface PassingGradeRule {
  twkMin: number;
  tiuMin: number;
  tkpMin: number;
  totalMin: number;
}

export interface AnswerScoreDetail {
  questionId: string;
  category: QuestionCategory;
  selectedOption: string | null;
  earnedPoints: number;
  maxPoints: number;
  isCorrect: boolean;
}

export interface AttemptScoreSummary {
  twkScore: number;
  tiuScore: number;
  tkpScore: number;
  totalScore: number;
  twkMax: number;
  tiuMax: number;
  tkpMax: number;
  totalMax: number;
  effectivePassingGrade: PassingGradeRule;
  isTwkPassed: boolean;
  isTiuPassed: boolean;
  isTkpPassed: boolean;
  isTotalPassed: boolean;
  isPassed: boolean;
  details: AnswerScoreDetail[];
}

// Standar resmi BKN Full Tryout SKD: 30 TWK (maks 150), 35 TIU (maks 175), 45 TKP (maks 225)
const FULL_TWK_MAX = 30 * 5;
const FULL_TIU_MAX = 35 * 5;
const FULL_TKP_MAX = 45 * 5;

export function parseQuestionOptions(raw: unknown): QuestionOptionItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      key: String(item.key ?? "A").toUpperCase() as QuestionOptionItem["key"],
      text: String(item.text ?? ""),
      imageUrl: typeof item.imageUrl === "string" ? item.imageUrl : undefined,
      tkpScore: typeof item.tkpScore === "number" ? item.tkpScore : undefined,
    }));
}

/**
 * Menghitung poin satu soal sesuai standar BKN:
 * - TWK & TIU: benar = 5, salah/kosong = 0
 * - TKP: bobot 1-5 sesuai opsi yang dipilih, kosong = 0
 */
export function scoreSingleQuestion(
  question: ScorableQuestion,
  selectedOption: string | null
): { earnedPoints: number; maxPoints: number; isCorrect: boolean } {
  const maxPoints = 5;
  if (!selectedOption) {
    return { earnedPoints: 0, maxPoints, isCorrect: false };
  }

  const normalized = selectedOption.trim().toUpperCase();

  if (question.category === "TKP") {
    const matched = question.options.find((opt) => opt.key === normalized);
    const pts = matched?.tkpScore ?? 0;
    const clamped = Math.max(0, Math.min(5, Math.round(pts)));
    return {
      earnedPoints: clamped,
      maxPoints,
      isCorrect: clamped === 5,
    };
  }

  const isCorrect =
    question.correctOption !== null &&
    normalized === question.correctOption.trim().toUpperCase();
  return {
    earnedPoints: isCorrect ? 5 : 0,
    maxPoints,
    isCorrect,
  };
}

/**
 * Menyesuaikan Passing Grade secara proporsional untuk Mini Simulasi / Drill,
 * dan memakai angka BKN absolut penuh untuk Full Tryout (110 soal).
 */
export function resolveEffectivePassingGrade(
  baseRule: PassingGradeRule,
  packageType: TryoutPackageType,
  counts: { twk: number; tiu: number; tkp: number }
): PassingGradeRule {
  if (
    packageType === "FULL_TRYOUT" &&
    counts.twk === 30 &&
    counts.tiu === 35 &&
    counts.tkp === 45
  ) {
    return baseRule;
  }

  const twkMin =
    counts.twk > 0
      ? Math.ceil((baseRule.twkMin / FULL_TWK_MAX) * (counts.twk * 5))
      : 0;
  const tiuMin =
    counts.tiu > 0
      ? Math.ceil((baseRule.tiuMin / FULL_TIU_MAX) * (counts.tiu * 5))
      : 0;
  const tkpMin =
    counts.tkp > 0
      ? Math.ceil((baseRule.tkpMin / FULL_TKP_MAX) * (counts.tkp * 5))
      : 0;

  return {
    twkMin,
    tiuMin,
    tkpMin,
    totalMin: twkMin + tiuMin + tkpMin,
  };
}

/**
 * Menghitung total skor & status kelulusan satu sesi CAT secara deterministik di server.
 */
export function evaluateAttemptScore(params: {
  questions: ScorableQuestion[];
  answersByQuestionId: Map<string, string | null>;
  passingGrade: PassingGradeRule;
  packageType: TryoutPackageType;
}): AttemptScoreSummary {
  let twkScore = 0;
  let tiuScore = 0;
  let tkpScore = 0;
  let twkCount = 0;
  let tiuCount = 0;
  let tkpCount = 0;

  const details: AnswerScoreDetail[] = [];

  for (const question of params.questions) {
    const selectedOption = params.answersByQuestionId.get(question.id) ?? null;
    const { earnedPoints, maxPoints, isCorrect } = scoreSingleQuestion(
      question,
      selectedOption
    );

    if (question.category === "TWK") {
      twkCount += 1;
      twkScore += earnedPoints;
    } else if (question.category === "TIU") {
      tiuCount += 1;
      tiuScore += earnedPoints;
    } else {
      tkpCount += 1;
      tkpScore += earnedPoints;
    }

    details.push({
      questionId: question.id,
      category: question.category,
      selectedOption,
      earnedPoints,
      maxPoints,
      isCorrect,
    });
  }

  const totalScore = twkScore + tiuScore + tkpScore;
  const effectivePassingGrade = resolveEffectivePassingGrade(
    params.passingGrade,
    params.packageType,
    { twk: twkCount, tiu: tiuCount, tkp: tkpCount }
  );

  const isTwkPassed = twkCount === 0 || twkScore >= effectivePassingGrade.twkMin;
  const isTiuPassed = tiuCount === 0 || tiuScore >= effectivePassingGrade.tiuMin;
  const isTkpPassed = tkpCount === 0 || tkpScore >= effectivePassingGrade.tkpMin;
  const isTotalPassed = totalScore >= effectivePassingGrade.totalMin;

  return {
    twkScore,
    tiuScore,
    tkpScore,
    totalScore,
    twkMax: twkCount * 5,
    tiuMax: tiuCount * 5,
    tkpMax: tkpCount * 5,
    totalMax: (twkCount + tiuCount + tkpCount) * 5,
    effectivePassingGrade,
    isTwkPassed,
    isTiuPassed,
    isTkpPassed,
    isTotalPassed,
    isPassed: isTwkPassed && isTiuPassed && isTkpPassed && isTotalPassed,
    details,
  };
}

/**
 * Comparator tie-break resmi Leaderboard Peringkat Nasional sesuai PRD:
 * 1. Skor Total (DESC)
 * 2. Skor TKP (DESC)
 * 3. Durasi Tercepat (ASC)
 * 4. Waktu Selesai Lebih Awal (ASC)
 */
export interface LeaderboardSortable {
  totalScore: number;
  tkpScore: number;
  durationSeconds: number | null;
  submittedAt: Date | null;
}

export function compareLeaderboardRank(
  a: LeaderboardSortable,
  b: LeaderboardSortable
): number {
  if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
  if (b.tkpScore !== a.tkpScore) return b.tkpScore - a.tkpScore;

  const durA = a.durationSeconds ?? Number.MAX_SAFE_INTEGER;
  const durB = b.durationSeconds ?? Number.MAX_SAFE_INTEGER;
  if (durA !== durB) return durA - durB;

  const timeA = a.submittedAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
  const timeB = b.submittedAt?.getTime() ?? Number.MAX_SAFE_INTEGER;
  return timeA - timeB;
}

/**
 * Menghitung persentil posisi peserta (0..100).
 * Rank 1 dari 100 peserta => persentil 99 (Top 1%).
 */
export function calculatePercentile(rank: number, totalParticipants: number): number {
  if (totalParticipants <= 0) return 0;
  if (totalParticipants === 1) return 100;
  const pct = ((totalParticipants - rank) / (totalParticipants - 1)) * 100;
  return Math.max(1, Math.min(100, Math.round(pct)));
}
