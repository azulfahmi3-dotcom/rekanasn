import type { ImportFormat, ImportMode, Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import type { AuthenticatedActor } from "@/server/auth/guards";
import {
  parseCsvToRecords,
  validateBulkQuestionRows,
  type ImportRowError,
  type ValidatedImportQuestion,
} from "@/lib/validators/bulk-import";

const BATCH_INSERT_SIZE = 200; // Nyaman untuk 1.000+ hingga ribuan soal tanpa timeout

export interface BulkImportSummary {
  importJobId: string;
  mode: ImportMode;
  format: ImportFormat;
  totalRows: number;
  validRows: number;
  insertedRows: number;
  duplicateRows: number;
  errorRows: number;
  errors: ImportRowError[];
  preview: Array<{
    row: number;
    category: string;
    subTopicSlug: string;
    stem: string;
    correctOption: string | null;
  }>;
}

export async function executeQuestionBulkImport(params: {
  actor: AuthenticatedActor;
  fileName: string;
  fileFormat: ImportFormat;
  rawContent: string;
  mode: ImportMode;
  ipAddress?: string;
}): Promise<BulkImportSummary> {
  const startedAt = new Date();

  let rawRows: Array<Record<string, unknown>> = [];
  if (params.fileFormat === "CSV") {
    rawRows = parseCsvToRecords(params.rawContent);
  } else {
    const parsedJson: unknown = JSON.parse(params.rawContent);
    if (!Array.isArray(parsedJson)) {
      throw new Error("Format JSON bulk import harus berupa array objek soal.");
    }
    rawRows = parsedJson.filter(
      (x): x is Record<string, unknown> => Boolean(x && typeof x === "object")
    );
  }

  const subTopics = await prisma.subTopic.findMany({
    where: { isActive: true },
    select: { id: true, slug: true },
  });
  const subTopicIdBySlug = new Map(subTopics.map((s) => [s.slug, s.id]));
  const validSlugs = new Set(subTopicIdBySlug.keys());

  const { validItems, duplicateRows: intraDupes, errors } =
    validateBulkQuestionRows(rawRows, validSlugs);

  // Deteksi duplikat terhadap database berdasarkan contentHash
  const hashes = validItems.map((item) => item.contentHash);
  const existingDbHashes = new Set<string>();

  for (let i = 0; i < hashes.length; i += 500) {
    const slice = hashes.slice(i, i + 500);
    const found = await prisma.question.findMany({
      where: { contentHash: { in: slice } },
      select: { contentHash: true },
    });
    for (const f of found) existingDbHashes.add(f.contentHash);
  }

  const newUniqueItems: ValidatedImportQuestion[] = [];
  let dbDuplicateCount = 0;

  for (const item of validItems) {
    if (existingDbHashes.has(item.contentHash)) {
      dbDuplicateCount += 1;
    } else {
      newUniqueItems.push(item);
    }
  }

  const totalDuplicateRows = intraDupes.length + dbDuplicateCount;
  let insertedRows = 0;

  if (params.mode === "COMMIT" && newUniqueItems.length > 0) {
    for (let i = 0; i < newUniqueItems.length; i += BATCH_INSERT_SIZE) {
      const batch = newUniqueItems.slice(i, i + BATCH_INSERT_SIZE);
      const res = await prisma.question.createMany({
        data: batch.map((item) => ({
          category: item.category,
          subTopicId: subTopicIdBySlug.get(item.subTopicSlug)!,
          difficulty: item.difficulty,
          stem: item.stem,
          optionsJson: item.options as Prisma.InputJsonValue,
          correctOption: item.correctOption,
          explanation: item.explanation,
          isFreePool: item.isFreePool,
          contentHash: item.contentHash,
          sourceTag: item.sourceTag,
        })),
        skipDuplicates: true,
      });
      insertedRows += res.count;
    }
  }

  const completedAt = new Date();
  const job = await prisma.importJob.create({
    data: {
      uploadedById: params.actor.id,
      fileName: params.fileName.slice(0, 180),
      fileFormat: params.fileFormat,
      mode: params.mode,
      status: "COMPLETED",
      totalRows: rawRows.length,
      validRows: newUniqueItems.length,
      insertedRows,
      duplicateRows: totalDuplicateRows,
      errorRows: errors.length,
      errorReportJson: errors.slice(0, 200) as unknown as Prisma.InputJsonValue,
      startedAt,
      completedAt,
    },
    select: { id: true },
  });

  if (params.mode === "COMMIT") {
    await prisma.auditLog.create({
      data: {
        actorId: params.actor.id,
        action: "BULK_IMPORT_QUESTIONS",
        targetType: "ImportJob",
        targetId: job.id,
        metadata: {
          fileName: params.fileName,
          totalRows: rawRows.length,
          insertedRows,
          duplicateRows: totalDuplicateRows,
          errorRows: errors.length,
        },
        ipAddress: params.ipAddress,
      },
    });
  }

  return {
    importJobId: job.id,
    mode: params.mode,
    format: params.fileFormat,
    totalRows: rawRows.length,
    validRows: newUniqueItems.length,
    insertedRows,
    duplicateRows: totalDuplicateRows,
    errorRows: errors.length,
    errors: errors.slice(0, 100),
    preview: newUniqueItems.slice(0, 5).map((item) => ({
      row: item.row,
      category: item.category,
      subTopicSlug: item.subTopicSlug,
      stem: item.stem,
      correctOption: item.correctOption,
    })),
  };
}
