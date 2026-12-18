import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/server/auth/guards";
import {
  CatServiceError,
  syncAttemptAnswers,
} from "@/server/services/cat.service";

const syncPayloadSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        selectedOption: z.enum(["A", "B", "C", "D", "E"]).nullable(),
        isDoubtful: z.boolean(),
        timeSpentSeconds: z.number().int().min(0).max(7200),
        clientUpdatedAt: z.string().datetime(),
      })
    )
    .max(120),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json(
        { error: "Sesi login berakhir." },
        { status: 401 }
      );
    }

    const { attemptId } = await context.params;
    const body: unknown = await request.json();
    const parsed = syncPayloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Format payload sinkronisasi tidak valid." },
        { status: 400 }
      );
    }

    const result = await syncAttemptAnswers(
      actor.id,
      attemptId,
      parsed.data.answers
    );
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof CatServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/cat/attempts/[attemptId]/sync]", error);
    return NextResponse.json(
      { error: "Gagal menyinkronkan jawaban." },
      { status: 500 }
    );
  }
}
