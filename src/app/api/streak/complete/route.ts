import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/server/auth/guards";
import { completeTodayDailyStreak } from "@/server/services/streak.service";

const completeSchema = z.object({
  answers: z.record(z.string(), z.enum(["A", "B", "C", "D", "E"]).nullable()),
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
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Format jawaban streak harian tidak valid." },
        { status: 400 }
      );
    }

    const result = await completeTodayDailyStreak({
      userId: actor.id,
      answers: parsed.data.answers,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/streak/complete]", error);
    return NextResponse.json(
      { error: "Gagal mencatat Daily Streak." },
      { status: 500 }
    );
  }
}
