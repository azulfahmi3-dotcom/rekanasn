import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock, FileText, Lock, Trophy } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { StartTryoutButton } from "@/components/cat/start-tryout-button";
import { isPremiumTier, requireOnboardedUser } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = {
  title: "Simulasi & Tryout CAT SKD",
};

export const dynamic = "force-dynamic";

export default async function TryoutCatalogPage() {
  const actor = await requireOnboardedUser();
  const isPremium = isPremiumTier(actor.tier);

  const [packages, userAttempts] = await Promise.all([
    prisma.tryoutPackage.findMany({
      where: {
        isPublished: true,
        type: { in: ["MINI_SIMULATION", "FULL_TRYOUT"] },
      },
      orderBy: [{ isPremium: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        type: true,
        isPremium: true,
        durationMinutes: true,
        questionCount: true,
      },
    }),
    prisma.attempt.findMany({
      where: { userId: actor.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        packageId: true,
        status: true,
        totalScore: true,
        isPassed: true,
        submittedAt: true,
      },
    }),
  ]);

  const activeByPackage = new Map<string, string>();
  const latestDoneByPackage = new Map<
    string,
    { id: string; totalScore: number; isPassed: boolean }
  >();

  for (const a of userAttempts) {
    if (a.status === "IN_PROGRESS" && !activeByPackage.has(a.packageId)) {
      activeByPackage.set(a.packageId, a.id);
    } else if (
      (a.status === "SUBMITTED" || a.status === "AUTO_SUBMITTED") &&
      !latestDoneByPackage.has(a.packageId)
    ) {
      latestDoneByPackage.set(a.packageId, {
        id: a.id,
        totalScore: a.totalScore,
        isPassed: a.isPassed,
      });
    }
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
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Dashboard
        </Link>

        <div className="mt-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
            Simulasi & Tryout CAT SKD
          </h1>
          <p className="mt-1.5 text-sm text-slate">
            Timer dihitung oleh server dan jawaban tersimpan otomatis tiap ±15
            detik. Hanya percobaan pertama per paket yang masuk Peringkat Nasional.
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {packages.map((pkg) => {
            const locked = pkg.isPremium && !isPremium;
            const activeAttemptId = activeByPackage.get(pkg.id);
            const latestDone = latestDoneByPackage.get(pkg.id);

            return (
              <article
                key={pkg.id}
                className="editorial-card flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                        pkg.isPremium
                          ? "bg-navy text-white"
                          : "bg-emerald-soft text-emerald"
                      }`}
                    >
                      {pkg.isPremium ? "Premium 1 Tahun" : "Gratis"}
                    </span>
                    <span className="text-xs font-semibold text-slate">
                      {pkg.type === "MINI_SIMULATION"
                        ? "Mini Simulasi"
                        : "Full Tryout BKN"}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-extrabold text-navy">
                    {pkg.title}
                  </h2>
                  {pkg.description ? (
                    <p className="mt-1.5 text-sm leading-relaxed text-slate">
                      {pkg.description}
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-ink tabular-score">
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-slate" aria-hidden="true" />
                      {pkg.questionCount} Soal
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-slate" aria-hidden="true" />
                      {pkg.durationMinutes} Menit
                    </span>
                  </div>

                  {latestDone ? (
                    <div className="mt-4 rounded-lg border border-stone bg-paper px-3.5 py-2.5 text-xs">
                      Skor terakhirmu:{" "}
                      <strong className="font-extrabold text-navy tabular-score">
                        {latestDone.totalScore}
                      </strong>{" "}
                      ({latestDone.isPassed ? "Lulus PG" : "Belum Lulus PG"}) ·{" "}
                      <Link
                        href={`/ujian/${latestDone.id}/pembahasan`}
                        className="font-semibold text-emerald underline"
                      >
                        Buka Pembahasan
                      </Link>
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone pt-4">
                  <Link
                    href={`/tryout/${pkg.slug}/leaderboard`}
                    className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold text-navy hover:underline"
                  >
                    <Trophy className="h-4 w-4 text-amber" aria-hidden="true" />
                    Peringkat Nasional
                  </Link>

                  {locked ? (
                    <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-stone bg-paper px-3.5 text-xs font-bold text-slate">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Upgrade Rp20.000
                    </span>
                  ) : activeAttemptId ? (
                    <Link
                      href={`/ujian/${activeAttemptId}`}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg bg-amber px-4 text-sm font-semibold text-white hover:bg-amber/90"
                    >
                      Lanjutkan Sesi Aktif
                    </Link>
                  ) : (
                    <StartTryoutButton
                      packageSlug={pkg.slug}
                      label={latestDone ? "Latihan Ulang" : "Mulai CAT Sekarang"}
                    />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
