import { describe, expect, it } from "vitest";
import {
  calculatePercentile,
  compareLeaderboardRank,
  evaluateAttemptScore,
  scoreSingleQuestion,
  type ScorableQuestion,
} from "@/lib/scoring/bkn";

describe("BKN SKD Scoring Engine", () => {
  const twkQ: ScorableQuestion = {
    id: "q-twk-1",
    category: "TWK",
    options: [
      { key: "A", text: "Opsi A" },
      { key: "B", text: "Opsi B" },
    ],
    correctOption: "B",
  };

  const tkpQ: ScorableQuestion = {
    id: "q-tkp-1",
    category: "TKP",
    options: [
      { key: "A", text: "Skor 3", tkpScore: 3 },
      { key: "B", text: "Skor 5", tkpScore: 5 },
      { key: "C", text: "Skor 1", tkpScore: 1 },
    ],
    correctOption: null,
  };

  it("menghitung TWK/TIU benar = 5, salah/kosong = 0", () => {
    expect(scoreSingleQuestion(twkQ, "B").earnedPoints).toBe(5);
    expect(scoreSingleQuestion(twkQ, "A").earnedPoints).toBe(0);
    expect(scoreSingleQuestion(twkQ, null).earnedPoints).toBe(0);
  });

  it("menghitung TKP sesuai bobot 1-5 dan kosong = 0", () => {
    expect(scoreSingleQuestion(tkpQ, "B").earnedPoints).toBe(5);
    expect(scoreSingleQuestion(tkpQ, "A").earnedPoints).toBe(3);
    expect(scoreSingleQuestion(tkpQ, "C").earnedPoints).toBe(1);
    expect(scoreSingleQuestion(tkpQ, null).earnedPoints).toBe(0);
  });

  it("mengevaluasi kelulusan Passing Grade dinamis pada Mini Simulasi", () => {
    const questions: ScorableQuestion[] = [
      { ...twkQ, id: "twk-1" },
      { ...twkQ, id: "twk-2" },
      { ...twkQ, id: "tiu-1", category: "TIU" },
      { ...twkQ, id: "tiu-2", category: "TIU" },
      { ...tkpQ, id: "tkp-1" },
      { ...tkpQ, id: "tkp-2" },
    ];

    const passedAnswers = new Map<string, string | null>([
      ["twk-1", "B"],
      ["twk-2", "B"],
      ["tiu-1", "B"],
      ["tiu-2", "B"],
      ["tkp-1", "B"],
      ["tkp-2", "B"],
    ]);

    const resPass = evaluateAttemptScore({
      questions,
      answersByQuestionId: passedAnswers,
      passingGrade: { twkMin: 65, tiuMin: 80, tkpMin: 166, totalMin: 311 },
      packageType: "MINI_SIMULATION",
    });

    expect(resPass.totalScore).toBe(30);
    expect(resPass.isPassed).toBe(true);

    // Gagal jika TIU = 0 meski total tinggi
    const failedTiu = new Map(passedAnswers);
    failedTiu.set("tiu-1", "A");
    failedTiu.set("tiu-2", "A");
    const resFail = evaluateAttemptScore({
      questions,
      answersByQuestionId: failedTiu,
      passingGrade: { twkMin: 65, tiuMin: 80, tkpMin: 166, totalMin: 311 },
      packageType: "MINI_SIMULATION",
    });
    expect(resFail.isTiuPassed).toBe(false);
    expect(resFail.isPassed).toBe(false);
  });

  it("menerapkan tie-break resmi Leaderboard: Total -> TKP -> Durasi -> Waktu Selesai", () => {
    const participants = [
      {
        name: "Lambat",
        totalScore: 400,
        tkpScore: 190,
        durationSeconds: 3200,
        submittedAt: new Date("2026-12-18T08:00:00Z"),
      },
      {
        name: "TKP Lebih Tinggi",
        totalScore: 400,
        tkpScore: 195,
        durationSeconds: 3500,
        submittedAt: new Date("2026-12-18T09:00:00Z"),
      },
      {
        name: "Selesai Lebih Awal",
        totalScore: 400,
        tkpScore: 190,
        durationSeconds: 3000,
        submittedAt: new Date("2026-12-18T07:00:00Z"),
      },
      {
        name: "Durasi Sama Tapi Telat",
        totalScore: 400,
        tkpScore: 190,
        durationSeconds: 3000,
        submittedAt: new Date("2026-12-18T07:30:00Z"),
      },
    ];

    const sorted = [...participants].sort(compareLeaderboardRank);
    expect(sorted.map((p) => p.name)).toEqual([
      "TKP Lebih Tinggi",
      "Selesai Lebih Awal",
      "Durasi Sama Tapi Telat",
      "Lambat",
    ]);

    expect(calculatePercentile(1, 100)).toBe(100);
    expect(calculatePercentile(50, 100)).toBe(51);
  });
});
