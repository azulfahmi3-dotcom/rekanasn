import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/server/auth/guards";
import {
  DuelServiceError,
  submitDuelAnswers,
} from "@/server/services/duel.service";

const submitDuelSchema = z.object({
  answers: z.record(z.string(), z.enum(["A", "B", "C", "D", "E"]).nullable()),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ roomCode: string }> }
) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const { roomCode } = await context.params;
    const body: unknown = await request.json();
    const parsed = submitDuelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Format jawaban duel tidak valid." },
        { status: 400 }
      );
    }

    const result = await submitDuelAnswers({
      userId: actor.id,
      rawRoomCode: roomCode,
      answers: parsed.data.answers,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof DuelServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/duel/[roomCode]/submit]", error);
    return NextResponse.json(
      { error: "Gagal mengirim jawaban duel." },
      { status: 500 }
    );
  }
}
