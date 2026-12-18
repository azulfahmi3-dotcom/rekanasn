import { describe, expect, it } from "vitest";
import {
  analyzeProgressDiagnostics,
  type DiagnosticAnswerRecord,
} from "@/lib/scoring/diagnostics";

describe("Progress Diagnostic Analyzer", () => {
  it("mengabaikan sub-topik dengan jumlah soal < 3 pada daftar 3 kelemahan terbesar", () => {
    const records: DiagnosticAnswerRecord[] = [
      // Sub-topik A: hanya 2 soal, 0% akurasi -> harus diabaikan dari topWeaknesses
      {
        attemptOrderFromNewest: 0,
        category: "TIU",
        subTopicId: "st-a",
        subTopicSlug: "tiu-figural",
        subTopicName: "Figural",
        earnedPoints: 0,
        maxPoints: 5,
        timeSpentSeconds: 60,
      },
      {
        attemptOrderFromNewest: 0,
        category: "TIU",
        subTopicId: "st-a",
        subTopicSlug: "tiu-figural",
        subTopicName: "Figural",
        earnedPoints: 0,
        maxPoints: 5,
        timeSpentSeconds: 50,
      },
      // Sub-topik B: 3 soal, 33% akurasi -> harus masuk kelemahan #1
      ...[5, 0, 0].map((pts) => ({
        attemptOrderFromNewest: 0,
        category: "TIU" as const,
        subTopicId: "st-b",
        subTopicSlug: "tiu-silogisme",
        subTopicName: "Silogisme",
        earnedPoints: pts,
        maxPoints: 5,
        timeSpentSeconds: 70,
      })),
      // Sub-topik C: 3 soal TKP, skor 4, 4, 5 (13/15 = 87%)
      ...[4, 4, 5].map((pts) => ({
        attemptOrderFromNewest: 0,
        category: "TKP" as const,
        subTopicId: "st-c",
        subTopicSlug: "tkp-pelayanan-publik",
        subTopicName: "Pelayanan Publik",
        earnedPoints: pts,
        maxPoints: 5,
        timeSpentSeconds: 40,
      })),
    ];

    const summary = analyzeProgressDiagnostics(records, 3);
    expect(summary.topWeaknesses).toHaveLength(2);
    expect(summary.topWeaknesses[0]?.subTopicName).toBe("Silogisme");
    expect(summary.topWeaknesses[0]?.weightedAccuracyPct).toBe(33);
    expect(summary.topWeaknesses[0]?.mentorAdvice).toContain("Rekan");
    expect(summary.topWeaknesses[1]?.weightedAccuracyPct).toBe(87);
  });

  it("memberikan bobot lebih tinggi pada attempt terbaru dibanding attempt lama", () => {
    const records: DiagnosticAnswerRecord[] = [
      // Attempt lama (order 2): 3 soal salah semua (0%)
      ...[0, 0, 0].map((pts) => ({
        attemptOrderFromNewest: 2,
        category: "TWK" as const,
        subTopicId: "st-pilar",
        subTopicSlug: "twk-pilar-negara",
        subTopicName: "Pilar Negara",
        earnedPoints: pts,
        maxPoints: 5,
        timeSpentSeconds: 45,
      })),
      // Attempt terbaru (order 0): 3 soal benar semua (100%)
      ...[5, 5, 5].map((pts) => ({
        attemptOrderFromNewest: 0,
        category: "TWK" as const,
        subTopicId: "st-pilar",
        subTopicSlug: "twk-pilar-negara",
        subTopicName: "Pilar Negara",
        earnedPoints: pts,
        maxPoints: 5,
        timeSpentSeconds: 45,
      })),
    ];

    const summary = analyzeProgressDiagnostics(records, 3);
    const pilar = summary.subTopics[0]!;
    // Raw accuracy = 50%, tetapi weighted accuracy harus > 50% karena attempt terbaru 100%
    expect(pilar.rawAccuracyPct).toBe(50);
    expect(pilar.weightedAccuracyPct).toBeGreaterThan(60);
  });
});
