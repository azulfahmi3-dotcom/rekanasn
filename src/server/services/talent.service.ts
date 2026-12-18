import { GoogleGenAI } from "@google/genai";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { sha256Hex } from "@/server/auth/password";
import {
  buildDeterministicNarrative,
  scoreMinistryRecommendations,
  type RecommendedMinistry,
  type TalentScoringInput,
} from "@/lib/scoring/talent";

const MAX_AI_CALLS_PER_ACCOUNT = Number(
  process.env.GEMINI_MAX_CALLS_PER_USER ?? 2
);
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS ?? 6000);
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

/**
 * Memanggil Gemini API (`@google/genai` Interactions API) HANYA dengan payload
 * non-PII (tanpa nama, email, WA, maupun ID pengguna).
 * Menggunakan timeout ketat dan mengembalikan null jika gagal agar langsung jatuh
 * ke fallback template teks deterministik.
 */
async function generateZeroPiiGeminiNarrative(params: {
  major: string;
  noVerticalUnitsOnly: boolean;
  workStyleTags: string[];
  careerPriorityTags: string[];
  top3: RecommendedMinistry[];
}): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.startsWith("AIzaSy-xxxx")) {
    return null;
  }

  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: GEMINI_TIMEOUT_MS },
  });

  // Payload 100% bebas PII
  const anonymousPrompt = JSON.stringify({
    bidang_pendidikan: params.major.trim().slice(0, 80),
    hanya_tanpa_mutasi_daerah: params.noVerticalUnitsOnly,
    karakter_kerja: params.workStyleTags,
    prioritas_karier: params.careerPriorityTags,
    top_rekomendasi_rule_based: params.top3.map((m) => ({
      instansi: m.name,
      skor_kecocokan: m.matchScore,
      punya_unit_vertikal: m.hasVerticalUnits,
      keketatan: m.competitivenessLevel,
      contoh_formasi: m.typicalFormations.slice(0, 3),
    })),
  });

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const interactionPromise = client.interactions.create({
      model: GEMINI_MODEL,
      store: false, // Tidak menyimpan interaksi di server eksternal
      system_instruction:
        "Kamu adalah mentor karier CPNS RekanASN yang jujur, hangat, dan realistis. Sapa pengguna dengan 'Rekan'. Berdasarkan data anonim hasil rule-based scoring berikut, tulis 1 paragraf singkat (maksimal 90 kata) dalam Bahasa Indonesia alami yang menjelaskan mengapa rekomendasi teratas cocok dan satu saran persiapan SKD yang konkret. Jangan mengarang data formasi di luar konteks dan jangan gunakan gaya bahasa berlebihan.",
      input: anonymousPrompt,
    });

    const interaction = await Promise.race([
      interactionPromise,
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener("abort", () =>
          reject(new Error("GEMINI_TIMEOUT"))
        );
      }),
    ]);

    const text = interaction.output_text?.trim();
    return text && text.length >= 20 ? text : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutHandle);
  }
}

export async function runHybridTalentTest(params: {
  userId: string;
  input: TalentScoringInput;
  requestAiNarrative: boolean;
}) {
  const ministries = await prisma.ministryProfile.findMany({
    where: { isActive: true },
  });

  // 1. Jalankan Rule-Based Scoring deterministik
  const {
    recommendations,
    extractedWorkStyleTags,
    extractedCareerPriorityTags,
  } = scoreMinistryRecommendations(params.input, ministries);

  const normalizedPayload = {
    major: params.input.major.trim().toLowerCase(),
    noVerticalUnitsOnly: params.input.noVerticalUnitsOnly,
    answers: Object.keys(params.input.answers)
      .sort()
      .reduce<Record<string, string>>((acc, k) => {
        acc[k] = params.input.answers[k] ?? "";
        return acc;
      }, {}),
  };
  const answersHash = sha256Hex(JSON.stringify(normalizedPayload));

  // 2. Narasi default (Rule Template) + Opsional Gemini AI dengan caching & rate limit 2x
  let narrative = buildDeterministicNarrative({
    major: params.input.major,
    noVerticalUnitsOnly: params.input.noVerticalUnitsOnly,
    topRecommendations: recommendations,
    workStyleTags: extractedWorkStyleTags,
  });
  let narrativeSource: "RULE_TEMPLATE" | "GEMINI_AI" = "RULE_TEMPLATE";

  if (params.requestAiNarrative && recommendations.length > 0) {
    // Cek response cache berdasarkan answersHash (hemat kuota & instan)
    const cachedAi = await prisma.talentTestResult.findFirst({
      where: {
        answersHash,
        narrativeSource: "GEMINI_AI",
        aiNarrative: { not: null },
      },
      orderBy: { createdAt: "desc" },
      select: { aiNarrative: true },
    });

    if (cachedAi?.aiNarrative) {
      narrative = cachedAi.aiNarrative;
      narrativeSource = "GEMINI_AI";
    } else {
      // Cek rate limit maksimal 2x per akun
      const user = await prisma.user.findUnique({
        where: { id: params.userId },
        select: { aiNarrativeUsageCount: true },
      });

      if ((user?.aiNarrativeUsageCount ?? 0) < MAX_AI_CALLS_PER_ACCOUNT) {
        const aiText = await generateZeroPiiGeminiNarrative({
          major: params.input.major,
          noVerticalUnitsOnly: params.input.noVerticalUnitsOnly,
          workStyleTags: extractedWorkStyleTags,
          careerPriorityTags: extractedCareerPriorityTags,
          top3: recommendations.slice(0, 3),
        });

        if (aiText) {
          narrative = aiText;
          narrativeSource = "GEMINI_AI";
          await prisma.user.update({
            where: { id: params.userId },
            data: { aiNarrativeUsageCount: { increment: 1 } },
          });
        }
      }
    }
  }

  const saved = await prisma.talentTestResult.create({
    data: {
      userId: params.userId,
      answersHash,
      answersJson: normalizedPayload as Prisma.InputJsonValue,
      noVerticalUnitsOnly: params.input.noVerticalUnitsOnly,
      recommendedMinistriesJson:
        recommendations as unknown as Prisma.InputJsonValue,
      aiNarrative: narrative,
      narrativeSource,
    },
    select: {
      id: true,
      noVerticalUnitsOnly: true,
      aiNarrative: true,
      narrativeSource: true,
      createdAt: true,
    },
  });

  return {
    resultId: saved.id,
    noVerticalUnitsOnly: saved.noVerticalUnitsOnly,
    recommendations,
    narrative: saved.aiNarrative ?? narrative,
    narrativeSource: saved.narrativeSource,
  };
}
