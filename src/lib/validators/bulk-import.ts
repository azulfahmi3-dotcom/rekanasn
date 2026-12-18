import crypto from "crypto";
import { z } from "zod";
import type { QuestionCategory, QuestionDifficulty } from "@prisma/client";

export interface ImportRowError {
  row: number;
  field: string;
  message: string;
}

export interface ValidatedImportQuestion {
  row: number;
  category: QuestionCategory;
  subTopicSlug: string;
  difficulty: QuestionDifficulty;
  stem: string;
  options: Array<{
    key: "A" | "B" | "C" | "D" | "E";
    text: string;
    tkpScore?: number;
  }>;
  correctOption: "A" | "B" | "C" | "D" | "E" | null;
  explanation: string;
  isFreePool: boolean;
  sourceTag: string | null;
  contentHash: string;
}

const rawQuestionRowSchema = z.object({
  category: z.enum(["TWK", "TIU", "TKP"]),
  subTopicSlug: z.string().trim().min(2, "subTopicSlug wajib diisi."),
  difficulty: z
    .enum(["EASY", "MEDIUM", "HARD"])
    .optional()
    .default("MEDIUM"),
  stem: z.string().trim().min(10, "Teks soal (stem) minimal 10 karakter."),
  optionA: z.string().trim().min(1, "Opsi A wajib diisi."),
  optionB: z.string().trim().min(1, "Opsi B wajib diisi."),
  optionC: z.string().trim().min(1, "Opsi C wajib diisi."),
  optionD: z.string().trim().min(1, "Opsi D wajib diisi."),
  optionE: z.string().trim().min(1, "Opsi E wajib diisi."),
  correctOption: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
  tkpScoreA: z.coerce.number().int().min(1).max(5).optional(),
  tkpScoreB: z.coerce.number().int().min(1).max(5).optional(),
  tkpScoreC: z.coerce.number().int().min(1).max(5).optional(),
  tkpScoreD: z.coerce.number().int().min(1).max(5).optional(),
  tkpScoreE: z.coerce.number().int().min(1).max(5).optional(),
  explanation: z
    .string()
    .trim()
    .min(10, "Pembahasan (explanation) minimal 10 karakter."),
  isFreePool: z
    .union([z.boolean(), z.string()])
    .optional()
    .default(false)
    .transform((v) =>
      typeof v === "boolean"
        ? v
        : ["true", "1", "yes", "ya"].includes(v.trim().toLowerCase())
    ),
  sourceTag: z.string().trim().max(80).optional().nullable(),
});

export function computeQuestionContentHash(
  stem: string,
  options: Array<{ key: string; text: string; tkpScore?: number }>
): string {
  const normalized = `${stem.trim().toLowerCase()}|${JSON.stringify(options)}`;
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

/**
 * Parser CSV RFC-4180 yang mendukung tanda kutip ganda (""), koma dalam sel,
 * dan newline di dalam teks soal.
 */
export function parseCsvToRecords(csvText: string): Record<string, string>[] {
  const clean = csvText.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]!;
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentCell);
      currentCell = "";
    } else if (ch === "\r" && next === "\n") {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
      i += 1;
    } else if (ch === "\n") {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  if (rows.length < 2) return [];

  const headers = rows[0]!.map((h) => h.trim());
  const records: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r += 1) {
    const cells = rows[r]!;
    if (cells.every((c) => c.trim() === "")) continue;
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = (cells[idx] ?? "").trim();
    });
    records.push(obj);
  }

  return records;
}

/**
 * Validasi sekumpulan baris soal (dari CSV atau JSON) dengan Zod + deteksi duplikat intra-file.
 */
export function validateBulkQuestionRows(
  rawRows: Array<Record<string, unknown>>,
  validSubTopicSlugs?: Set<string>
): {
  validItems: ValidatedImportQuestion[];
  duplicateRows: number[];
  errors: ImportRowError[];
} {
  const validItems: ValidatedImportQuestion[] = [];
  const duplicateRows: number[] = [];
  const errors: ImportRowError[] = [];
  const seenHashes = new Set<string>();

  rawRows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2; // Baris 1 adalah header CSV

    // Normalisasi string kosong pada kolom numerik TKP agar Zod optional tidak memaksa 0
    const normalizedRow: Record<string, unknown> = { ...rawRow };
    for (const k of ["tkpScoreA", "tkpScoreB", "tkpScoreC", "tkpScoreD", "tkpScoreE"]) {
      if (normalizedRow[k] === "" || normalizedRow[k] === null) {
        normalizedRow[k] = undefined;
      }
    }
    if (typeof normalizedRow.category === "string") {
      normalizedRow.category = normalizedRow.category.trim().toUpperCase();
    }
    if (typeof normalizedRow.difficulty === "string" && normalizedRow.difficulty.trim()) {
      normalizedRow.difficulty = normalizedRow.difficulty.trim().toUpperCase();
    } else if (normalizedRow.difficulty === "") {
      normalizedRow.difficulty = undefined;
    }

    const parsed = rawQuestionRowSchema.safeParse(normalizedRow);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push({
          row: rowNumber,
          field: issue.path.join(".") || "row",
          message: issue.message,
        });
      }
      return;
    }

    const data = parsed.data;

    if (validSubTopicSlugs && !validSubTopicSlugs.has(data.subTopicSlug)) {
      errors.push({
        row: rowNumber,
        field: "subTopicSlug",
        message: `Sub-topik "${data.subTopicSlug}" tidak terdaftar di master SubTopic.`,
      });
      return;
    }

    if (data.category === "TKP") {
      const scores = [
        data.tkpScoreA,
        data.tkpScoreB,
        data.tkpScoreC,
        data.tkpScoreD,
        data.tkpScoreE,
      ];
      if (scores.some((s) => s === undefined)) {
        errors.push({
          row: rowNumber,
          field: "tkpScoreA..E",
          message: "Soal TKP wajib mengisi bobot tkpScoreA sampai tkpScoreE (nilai 1–5).",
        });
        return;
      }
    } else {
      if (
        !data.correctOption ||
        !["A", "B", "C", "D", "E"].includes(data.correctOption)
      ) {
        errors.push({
          row: rowNumber,
          field: "correctOption",
          message: "Soal TWK/TIU wajib memiliki correctOption (A, B, C, D, atau E).",
        });
        return;
      }
    }

    const options =
      data.category === "TKP"
        ? [
            { key: "A" as const, text: data.optionA, tkpScore: data.tkpScoreA },
            { key: "B" as const, text: data.optionB, tkpScore: data.tkpScoreB },
            { key: "C" as const, text: data.optionC, tkpScore: data.tkpScoreC },
            { key: "D" as const, text: data.optionD, tkpScore: data.tkpScoreD },
            { key: "E" as const, text: data.optionE, tkpScore: data.tkpScoreE },
          ]
        : [
            { key: "A" as const, text: data.optionA },
            { key: "B" as const, text: data.optionB },
            { key: "C" as const, text: data.optionC },
            { key: "D" as const, text: data.optionD },
            { key: "E" as const, text: data.optionE },
          ];

    const contentHash = computeQuestionContentHash(data.stem, options);
    if (seenHashes.has(contentHash)) {
      duplicateRows.push(rowNumber);
      return;
    }
    seenHashes.add(contentHash);

    validItems.push({
      row: rowNumber,
      category: data.category,
      subTopicSlug: data.subTopicSlug,
      difficulty: data.difficulty,
      stem: data.stem,
      options,
      correctOption:
        data.category === "TKP"
          ? null
          : (data.correctOption as "A" | "B" | "C" | "D" | "E"),
      explanation: data.explanation,
      isFreePool: data.isFreePool,
      sourceTag: data.sourceTag || null,
      contentHash,
    });
  });

  return { validItems, duplicateRows, errors };
}

/**
 * Mengamankan sel CSV saat ekspor data user agar terhindar dari CSV Formula Injection
 * (=, +, -, @ di awal sel Excel/Sheets).
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(str);
  const safe = needsFormulaGuard ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export const SAMPLE_IMPORT_JSON = [
  {
    category: "TWK",
    subTopicSlug: "twk-integritas",
    difficulty: "MEDIUM",
    stem: "Contoh soal TWK: Ketika melihat rekan kerja memanipulasi nota perjalanan dinas, tindakan paling berintegritas yang harus dilakukan ASN adalah...",
    optionA: "Membiarkannya karena bukan atasan langsung",
    optionB: "Mengingatkan secara santun dan melaporkan sesuai mekanisme whistleblowing bila tetap dilakukan",
    optionC: "Ikut melakukan hal serupa agar adil",
    optionD: "Membicarakannya di media sosial tanpa verifikasi",
    optionE: "Meminta bagian dari selisih dana tersebut",
    correctOption: "B",
    explanation: "Integritas ASN menuntut penolakan kecurangan, keberanian mengingatkan, dan pelaporan melalui saluran resmi.",
    isFreePool: false,
    sourceTag: "TEMPLATE-1000",
  },
  {
    category: "TKP",
    subTopicSlug: "tkp-pelayanan-publik",
    difficulty: "MEDIUM",
    stem: "Contoh soal TKP: Seorang warga datang dengan keluhan berkasnya tertunda dua hari karena kesalahan input petugas sebelumnya. Sikap Anda...",
    optionA: "Segera meminta maaf, memverifikasi berkas secara prioritas, dan mengabari kepastian selesainya",
    optionB: "Meminta maaf dan menyuruhnya kembali minggu depan",
    optionC: "Menjelaskan bahwa itu kesalahan petugas shift sebelumnya",
    optionD: "Memintanya mengulang seluruh pendaftaran dari awal",
    optionE: "Mengabaikan keluhan selama antrean masih panjang",
    tkpScoreA: 5,
    tkpScoreB: 3,
    tkpScoreC: 2,
    tkpScoreD: 4,
    tkpScoreE: 1,
    explanation: "Pelayanan publik prima bertanggung jawab atas kesalahan instansi dan segera memberikan solusi terukur.",
    isFreePool: false,
    sourceTag: "TEMPLATE-1000",
  },
];

export function buildSampleImportCsv(): string {
  const headers = [
    "category",
    "subTopicSlug",
    "difficulty",
    "stem",
    "optionA",
    "optionB",
    "optionC",
    "optionD",
    "optionE",
    "correctOption",
    "tkpScoreA",
    "tkpScoreB",
    "tkpScoreC",
    "tkpScoreD",
    "tkpScoreE",
    "explanation",
    "isFreePool",
    "sourceTag",
  ];

  const rows = SAMPLE_IMPORT_JSON.map((item) =>
    headers
      .map((h) =>
        sanitizeCsvCell((item as Record<string, unknown>)[h] ?? "")
      )
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}
