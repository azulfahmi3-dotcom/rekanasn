import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/server/auth/guards";
import { runHybridTalentTest } from "@/server/services/talent.service";

const talentSubmitSchema = z.object({
  major: z.string().trim().min(2, "Jurusan wajib diisi.").max(100),
  noVerticalUnitsOnly: z.boolean().default(false),
  answers: z.record(z.string(), z.string()),
  requestAiNarrative: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = talentSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Lengkapi jurusan dan seluruh pertanyaan kuesioner terlebih dahulu." },
        { status: 400 }
      );
    }

    const result = await runHybridTalentTest({
      userId: actor.id,
      input: {
        major: parsed.data.major,
        noVerticalUnitsOnly: parsed.data.noVerticalUnitsOnly,
        answers: parsed.data.answers,
      },
      requestAiNarrative: parsed.data.requestAiNarrative,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("[POST /api/talent-test]", error);
    return NextResponse.json(
      { error: "Gagal memproses hasil Tes Minat Bakat." },
      { status: 500 }
    );
  }
}
