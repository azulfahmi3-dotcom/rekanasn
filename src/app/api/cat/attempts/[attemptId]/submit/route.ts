import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/server/auth/guards";
import {
  CatServiceError,
  finalizeAttemptInServer,
} from "@/server/services/cat.service";

const submitPayloadSchema = z.object({
  isAutoSubmit: z.boolean().optional().default(false),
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
    .max(120)
    .optional()
    .default([]),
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
    const rawBody: unknown = await request.json().catch(() => ({}));
    const parsed = submitPayloadSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload pengiriman ujian tidak valid." },
        { status: 400 }
      );
    }

    const result = await finalizeAttemptInServer(
      actor.id,
      attemptId,
      parsed.data.answers,
      parsed.data.isAutoSubmit
    );

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof CatServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/cat/attempts/[attemptId]/submit]", error);
    return NextResponse.json(
      { error: "Gagal menyelesaikan ujian." },
      { status: 500 }
    );
  }
}
