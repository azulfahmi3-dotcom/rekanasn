import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { DuelArena } from "@/components/duel/duel-arena";
import { requireOnboardedUser } from "@/server/auth/guards";
import { getDuelRoomView } from "@/server/services/duel.service";

export const metadata: Metadata = {
  title: "Arena Duel 1v1",
};

export const dynamic = "force-dynamic";

export default async function DuelRoomPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const actor = await requireOnboardedUser();
  const { roomCode } = await params;

  const view = await getDuelRoomView(actor.id, roomCode);
  if (!view) {
    notFound();
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-4xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <Link
          href="/duel"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Lobi Duel
        </Link>

        <div className="mt-5">
          <DuelArena
            duelId={view.id}
            roomCode={view.roomCode}
            status={view.status}
            questionCount={view.questionCount}
            durationSeconds={view.durationSeconds}
            expiresAtIso={view.expiresAt}
            role={view.role}
            canClaim={view.canClaim}
            needsPlay={view.needsPlay}
            questions={view.questionsForPlayer}
            challenger={view.challenger}
            opponent={view.opponent}
            winnerId={view.winnerId}
            isDraw={view.isDraw}
            appUrl={process.env.NEXT_PUBLIC_APP_URL ?? "https://rekanasn.id"}
          />
        </div>
      </main>
    </div>
  );
}
