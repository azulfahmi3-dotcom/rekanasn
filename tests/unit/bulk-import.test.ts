import { describe, expect, it } from "vitest";
import {
  buildSampleImportCsv,
  parseCsvToRecords,
  sanitizeCsvCell,
  validateBulkQuestionRows,
} from "@/lib/validators/bulk-import";

describe("Bulk Import CSV/JSON Engine & CSV Sanitizer", () => {
  it("mem-parse template CSV berkutip dengan benar dan meloloskan validasi Zod TWK + TKP", () => {
    const csv = buildSampleImportCsv();
    const records = parseCsvToRecords(csv);
    expect(records).toHaveLength(2);

    const slugs = new Set(["twk-integritas", "tkp-pelayanan-publik"]);
    const result = validateBulkQuestionRows(records, slugs);

    expect(result.errors).toHaveLength(0);
    expect(result.duplicateRows).toHaveLength(0);
    expect(result.validItems).toHaveLength(2);
    expect(result.validItems[0]?.correctOption).toBe("B");
    expect(result.validItems[1]?.correctOption).toBeNull();
    expect(result.validItems[1]?.options[0]?.tkpScore).toBe(5);
  });

  it("mendeteksi duplikat intra-file dan melaporkan error per baris dengan akurat", () => {
    const rows = [
      {
        category: "TWK",
        subTopicSlug: "twk-integritas",
        stem: "Soal duplikat tentang integritas ASN di kantor pelayanan publik.",
        optionA: "A",
        optionB: "B",
        optionC: "C",
        optionD: "D",
        optionE: "E",
        correctOption: "B",
        explanation: "Pembahasan lengkap minimal sepuluh karakter.",
      },
      // Duplikat identik dengan baris pertama
      {
        category: "TWK",
        subTopicSlug: "twk-integritas",
        stem: "Soal duplikat tentang integritas ASN di kantor pelayanan publik.",
        optionA: "A",
        optionB: "B",
        optionC: "C",
        optionD: "D",
        optionE: "E",
        correctOption: "B",
        explanation: "Pembahasan lengkap minimal sepuluh karakter.",
      },
      // Error: TKP tanpa bobot tkpScore
      {
        category: "TKP",
        subTopicSlug: "tkp-pelayanan-publik",
        stem: "Soal TKP tanpa bobot skor sama sekali di baris keempat.",
        optionA: "A",
        optionB: "B",
        optionC: "C",
        optionD: "D",
        optionE: "E",
        explanation: "Pembahasan lengkap minimal sepuluh karakter.",
      },
    ];

    const result = validateBulkQuestionRows(
      rows,
      new Set(["twk-integritas", "tkp-pelayanan-publik"])
    );

    expect(result.validItems).toHaveLength(1);
    expect(result.duplicateRows).toEqual([3]);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.row).toBe(4);
    expect(result.errors[0]?.field).toBe("tkpScoreA..E");
  });

  it("melindungi sel CSV dari formula injection (=, +, -, @)", () => {
    expect(sanitizeCsvCell("=SUM(A1:A5)")).toBe("'=SUM(A1:A5)");
    expect(sanitizeCsvCell("+6281234567890")).toBe("'+6281234567890");
    expect(sanitizeCsvCell('Teks dengan "kutip", dan koma')).toBe(
      '"Teks dengan ""kutip"", dan koma"'
    );
  });
});
