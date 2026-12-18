import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { DuelLobbyClient } from "@/components/duel/duel-lobby";
import { requireOnboardedUser } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = {
  title: "Duel Soal 1v1 Asinkron",
};

export const dynamic = "force-dynamic";

export default async function DuelIndexPage() {
  const actor = await requireOnboardedUser();

  const recentDuels = await prisma.duelRoom.findMany({
    where: {
      OR: [{ challengerId: actor.id }, { opponentId: actor.id }],
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      roomCode: true,
      status: true,
      questionCount: true,
      challengerScore: true,
      opponentScore: true,
      createdAt: true,
    },
  });

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Dashboard
        </Link>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
          Duel Soal 1v1 Asinkron
        </h1>
        <p className="mt-1.5 text-sm text-slate">
          Uji ketajaman SKD melawan rekan seperjuangan dengan set soal identik
          dan durasi sama. Terbuka penuh untuk semua akun.
        </p>

        <div className="mt-6">
          <DuelLobbyClient />
        </div>

        <section className="editorial-card mt-8 p-6">
          <h2 className="text-base font-bold text-navy">Riwayat Duel Terakhir</h2>
          {recentDuels.length === 0 ? (
            <p className="mt-3 text-sm text-slate">
              Belum ada riwayat duel. Buat room pertamamu lalu kirim ke grup WA
              pejuang CPNS!
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-stone text-sm">
              {recentDuels.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-mono font-bold text-navy">
                      {d.roomCode}{" "}
                      <span className="font-sans text-xs font-normal text-slate">
                        · {d.questionCount} soal
                      </span>
                    </p>
                    <p className="text-xs text-slate">Status: {d.status}</p>
                  </div>
                  <Link
                    href={`/duel/${d.roomCode}`}
                    className="inline-flex min-h-11 items-center rounded-lg border border-stone bg-paper px-3.5 text-xs font-bold text-navy hover:bg-stone/40"
                  >
                    Buka Room
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
