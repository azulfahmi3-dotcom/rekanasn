import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Trophy, XCircle } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { requireOnboardedUser } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";
import {
  getPackageLeaderboard,
  type LeaderboardScope,
} from "@/server/services/leaderboard.service";

export const metadata: Metadata = {
  title: "Peringkat Nasional",
};

export const dynamic = "force-dynamic";

function formatDur(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, "0")}d`;
}

export default async function PackageLeaderboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ scope?: string }>;
}) {
  const actor = await requireOnboardedUser();
  const { slug } = await params;
  const query = await searchParams;

  const scope: LeaderboardScope =
    query.scope === "province" || query.scope === "ministry"
      ? query.scope
      : "national";

  const profile = await prisma.profile.findUnique({
    where: { userId: actor.id },
    select: {
      province: true,
      targetMinistryId: true,
      targetMinistry: { select: { shortName: true } },
    },
  });

  const board = await getPackageLeaderboard({
    packageSlug: slug,
    scope,
    provinceFilter: scope === "province" ? profile?.province ?? null : null,
    ministryIdFilter:
      scope === "ministry" ? profile?.targetMinistryId ?? null : null,
    currentUserId: actor.id,
    limit: 50,
  });

  if (!board) {
    notFound();
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <Link
          href="/tryout"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Daftar Tryout
        </Link>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              Peringkat {board.scopeLabel} · Attempt Pertama
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
              {board.packageTitle}
            </h1>
            <p className="mt-1 text-xs text-slate">
              Urutan tie-break: Total Skor → Skor TKP → Durasi Tercepat → Waktu
              Selesai.
            </p>
          </div>

          {/* Filter Tab Nasional / Provinsi / Target Instansi */}
          <nav aria-label="Filter wilayah peringkat" className="flex gap-1.5">
            {[
              { id: "national", label: "Nasional" },
              {
                id: "province",
                label: profile?.province ? `Provinsi (${profile.province})` : "Provinsi",
              },
              {
                id: "ministry",
                label: profile?.targetMinistry?.shortName
                  ? `Instansi (${profile.targetMinistry.shortName})`
                  : "Target Instansi",
              },
            ].map((tab) => {
              const active = scope === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={`/tryout/${slug}/leaderboard?scope=${tab.id}`}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-lg border px-3 text-xs font-bold transition-colors ${
                    active
                      ? "border-navy bg-navy text-white"
                      : "border-stone bg-surface text-navy hover:bg-paper"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Ringkasan Statistik & Posisi User */}
        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="editorial-card p-4">
            <p className="text-xs font-semibold text-slate">Total Peserta</p>
            <p className="mt-1 text-2xl font-extrabold text-navy tabular-score">
              {board.totalParticipants}
            </p>
          </div>
          <div className="editorial-card p-4">
            <p className="text-xs font-semibold text-slate">Lulus Passing Grade</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald tabular-score">
              {board.passedCount}
              <span className="ml-1.5 text-xs font-semibold text-slate">
                (
                {board.totalParticipants > 0
                  ? Math.round((board.passedCount / board.totalParticipants) * 100)
                  : 0}
                %)
              </span>
            </p>
          </div>
          <div className="editorial-card border-navy/30 p-4">
            <p className="text-xs font-semibold text-slate">Posisimu</p>
            {board.currentUserEntry ? (
              <p className="mt-1 text-2xl font-extrabold text-navy tabular-score">
                #{board.currentUserEntry.rank}
                <span className="ml-2 rounded bg-emerald-soft px-2 py-0.5 text-xs font-bold text-emerald">
                  Persentil {board.currentUserEntry.percentile}%
                </span>
              </p>
            ) : (
              <p className="mt-1 text-sm font-semibold text-slate">
                Belum menyelesaikan paket ini
              </p>
            )}
          </div>
        </section>

        {/* Tabel Peringkat */}
        <section className="editorial-card mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Peringkat peserta {board.packageTitle} kategori {board.scopeLabel}
            </caption>
            <thead>
              <tr className="border-b border-stone bg-paper text-xs font-bold uppercase tracking-wider text-slate">
                <th scope="col" className="px-4 py-3">Peringkat</th>
                <th scope="col" className="px-4 py-3">Peserta</th>
                <th scope="col" className="px-4 py-3 text-right">TWK</th>
                <th scope="col" className="px-4 py-3 text-right">TIU</th>
                <th scope="col" className="px-4 py-3 text-right">TKP</th>
                <th scope="col" className="px-4 py-3 text-right">Total</th>
                <th scope="col" className="px-4 py-3 text-right">Durasi</th>
                <th scope="col" className="px-4 py-3 text-center">Status PG</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone">
              {board.entries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate">
                    Belum ada peserta pada filter ini. Jadilah yang pertama
                    mencetak skor di papan peringkat, Rekan!
                  </td>
                </tr>
              ) : (
                board.entries.map((entry) => (
                  <tr
                    key={`${entry.userId}-${entry.rank}`}
                    className={
                      entry.isCurrentUser ? "bg-emerald-soft/45 font-semibold" : "bg-surface"
                    }
                  >
                    <td className="px-4 py-3 font-extrabold text-navy tabular-score">
                      #{entry.rank}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-ink">{entry.displayName}</span>
                      {entry.isCurrentUser ? (
                        <span className="ml-2 rounded bg-navy px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Kamu
                        </span>
                      ) : null}
                      <span className="block text-xs text-slate">
                        {entry.province ?? "Indonesia"}
                        {entry.ministryShortName ? ` · ${entry.ministryShortName}` : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-score">{entry.twkScore}</td>
                    <td className="px-4 py-3 text-right tabular-score">{entry.tiuScore}</td>
                    <td className="px-4 py-3 text-right tabular-score">{entry.tkpScore}</td>
                    <td className="px-4 py-3 text-right font-extrabold text-navy tabular-score">
                      {entry.totalScore}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate tabular-score">
                      {formatDur(entry.durationSeconds)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {entry.isPassed ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-soft px-2 py-0.5 text-xs font-bold text-emerald">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Lulus
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-brick-soft px-2 py-0.5 text-xs font-bold text-brick">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Belum
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
