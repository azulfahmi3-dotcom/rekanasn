import type { Metadata } from "next";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Compass,
  Flame,
  Lock,
  MessageSquare,
  Swords,
  Timer,
} from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import {
  getServerOnlyCommunityLinks,
  isPremiumTier,
  requireOnboardedUser,
} from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const actor = await requireOnboardedUser();
  const isPremium = isPremiumTier(actor.tier);

  const [profile, streak, completedAttemptsCount, communityLinks] =
    await Promise.all([
      prisma.profile.findUnique({
        where: { userId: actor.id },
        include: { targetMinistry: { select: { shortName: true, name: true } } },
      }),
      prisma.dailyStreak.findUnique({
        where: { userId: actor.id },
        select: { currentStreak: true, longestStreak: true },
      }),
      prisma.attempt.count({
        where: {
          userId: actor.id,
          status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
        },
      }),
      // Server-only: mengembalikan null untuk user FREE
      getServerOnlyCommunityLinks(),
    ]);

  const greetingName = profile?.displayName ?? profile?.fullName ?? "Rekan";

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        {/* Header Sambutan Mentor */}
        <section className="editorial-card p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald">
                {isPremium ? "Premium 1 Tahun Aktif" : "Akun Gratis · Siap Latihan"}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
                Halo, {greetingName}. Siap lanjut progres hari ini?
              </h1>
              <p className="mt-1 text-sm text-slate">
                Domisili: <strong className="text-ink">{profile?.province}</strong>
                {profile?.targetMinistry ? (
                  <>
                    {" "}
                    · Target:{" "}
                    <strong className="text-ink">
                      {profile.targetMinistry.shortName}
                    </strong>
                  </>
                ) : null}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-lg border border-stone bg-paper px-4 py-2.5 text-center">
                <p className="text-[11px] font-semibold uppercase text-slate">
                  Streak
                </p>
                <p className="mt-0.5 flex items-center justify-center gap-1 text-lg font-extrabold text-amber tabular-score">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  {streak?.currentStreak ?? 0} hari
                </p>
              </div>
              <div className="rounded-lg border border-stone bg-paper px-4 py-2.5 text-center">
                <p className="text-[11px] font-semibold uppercase text-slate">
                  Tryout Selesai
                </p>
                <p className="mt-0.5 text-lg font-extrabold text-navy tabular-score">
                  {completedAttemptsCount}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Modul Utama */}
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/tryout"
            className="editorial-card flex flex-col justify-between p-5 transition-colors hover:border-emerald"
          >
            <div>
              <Timer className="h-5 w-5 text-emerald" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-navy">
                Simulasi CAT SKD
              </h2>
              <p className="mt-1.5 text-sm text-slate">
                Mini Simulasi gratis 15 soal atau Full Tryout 110 soal standar BKN
                dengan timer server dan autosave.
              </p>
            </div>
            <p className="mt-4 text-xs font-bold text-emerald">
              Buka Simulasi & Tryout →
            </p>
          </Link>

          <Link
            href="/rapor"
            className="editorial-card flex flex-col justify-between p-5 transition-colors hover:border-navy"
          >
            <div>
              <BarChart3 className="h-5 w-5 text-navy" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-navy">
                Rapor Evaluasi Progres
              </h2>
              <p className="mt-1.5 text-sm text-slate">
                Peta kekuatan & 3 sub-topik kelemahan terbesar lengkap dengan
                rekomendasi drill otomatis.
              </p>
            </div>
            <p className="mt-4 text-xs font-bold text-navy">
              {isPremium ? "Buka Rapor Penuh →" : "Lihat Pratinjau Rapor →"}
            </p>
          </Link>

          <Link
            href="/duel"
            className="editorial-card flex flex-col justify-between p-5 transition-colors hover:border-navy"
          >
            <div>
              <Swords className="h-5 w-5 text-navy" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-navy">
                Duel Soal 1v1 Asinkron
              </h2>
              <p className="mt-1.5 text-sm text-slate">
                Tantang teman seperjuangan lewat Room Code WhatsApp dengan 10 atau
                20 soal identik.
              </p>
            </div>
            <p className="mt-4 text-xs font-bold text-emerald">
              Buka Arena Duel 1v1 →
            </p>
          </Link>

          <Link
            href="/minat-bakat"
            className="editorial-card flex flex-col justify-between p-5 transition-colors hover:border-amber"
          >
            <div>
              <Compass className="h-5 w-5 text-amber" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-navy">
                Tes Minat Bakat & Instansi
              </h2>
              <p className="mt-1.5 text-sm text-slate">
                Temukan kementerian yang selaras dengan jurusanmu, termasuk filter
                khusus tanpa unit vertikal daerah.
              </p>
            </div>
            <p className="mt-4 text-xs font-bold text-emerald">
              Mulai Tes Instansi →
            </p>
          </Link>

          <Link
            href="/streak"
            className="editorial-card flex flex-col justify-between p-5 transition-colors hover:border-amber"
          >
            <div>
              <Flame className="h-5 w-5 text-amber" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-navy">
                Daily Streak & Trivia Harian
              </h2>
              <p className="mt-1.5 text-sm text-slate">
                4 soal deterministik setiap hari (WIB), Top 10 Streak Mingguan,
                dan trivia ringkas SKD.
              </p>
            </div>
            <p className="mt-4 text-xs font-bold text-amber">
              Nyalakan Streak Hari Ini →
            </p>
          </Link>

          <Link
            href={isPremium ? "/bank-soal" : "/upgrade"}
            className="editorial-card flex flex-col justify-between p-5 transition-colors hover:border-emerald"
          >
            <div>
              <BookOpen className="h-5 w-5 text-navy" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-navy">
                Bank Soal 1.000+ & Pembahasan
              </h2>
              <p className="mt-1.5 text-sm text-slate">
                Latihan terarah per sub-topik TWK, TIU, dan TKP dengan kunci bobot
                lengkap.
              </p>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-xs font-bold text-slate">
              {isPremium ? (
                <span className="text-emerald">Buka Bank Soal (Premium) →</span>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="text-navy">Upgrade Rp20.000 (1 Tahun) →</span>
                </>
              )}
            </p>
          </Link>

          {/* Contoh Nyata Proteksi Server-Side Tautan Grup Komunitas */}
          <div className="editorial-card flex flex-col justify-between p-5">
            <div>
              <MessageSquare className="h-5 w-5 text-emerald" aria-hidden="true" />
              <h2 className="mt-3 text-base font-bold text-navy">
                Grup Komunitas Pejuang CPNS
              </h2>
              <p className="mt-1.5 text-sm text-slate">
                Diskusi soal harian, bedah FR, dan info formasi resmi bersama
                rekan seperjuangan.
              </p>
            </div>
            {isPremium && communityLinks ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {communityLinks.telegramUrl ? (
                  <a
                    href={communityLinks.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-lg bg-navy px-3.5 text-xs font-semibold text-white hover:bg-navy-hover"
                  >
                    Gabung Telegram
                  </a>
                ) : null}
                {communityLinks.whatsappUrl ? (
                  <a
                    href={communityLinks.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-lg bg-emerald px-3.5 text-xs font-semibold text-white hover:bg-emerald-hover"
                  >
                    Gabung WhatsApp
                  </a>
                ) : null}
                {!communityLinks.telegramUrl && !communityLinks.whatsappUrl ? (
                  <p className="text-xs text-slate">
                    Tautan grup belum dikonfigurasi pada server env.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-slate">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Terkunci · Tautan hanya aktif untuk Premium
              </p>
            )}
          </div>
        </section>

        <div className="mt-8 flex justify-end">
          <Link
            href="/pengaturan"
            className="text-sm font-semibold text-navy hover:underline"
          >
            Kelola Profil, Ekspor Data & Privasi (UU PDP) →
          </Link>
        </div>
      </main>
    </div>
  );
}
