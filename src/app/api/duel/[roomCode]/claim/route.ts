import { NextResponse } from "next/server";
import { getCurrentActor } from "@/server/auth/guards";
import { claimDuelRoom, DuelServiceError } from "@/server/services/duel.service";

export async function POST(
  _request: Request,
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
    const result = await claimDuelRoom(actor.id, roomCode);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof DuelServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/duel/[roomCode]/claim]", error);
    return NextResponse.json(
      { error: "Gagal menerima tantangan duel." },
      { status: 500 }
    );
  }
}
