import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/server/auth/guards";
import { createDuelRoom, DuelServiceError } from "@/server/services/duel.service";

const createDuelSchema = z.object({
  questionCount: z.union([z.literal(10), z.literal(20)]),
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
    const parsed = createDuelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Pilih jumlah soal duel: 10 atau 20 soal." },
        { status: 400 }
      );
    }

    const result = await createDuelRoom(actor.id, parsed.data.questionCount);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof DuelServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/duel]", error);
    return NextResponse.json(
      { error: "Gagal membuat room duel." },
      { status: 500 }
    );
  }
}
