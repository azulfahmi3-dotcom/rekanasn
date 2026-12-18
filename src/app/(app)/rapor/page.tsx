import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Lock, Sparkles } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import {
  ScoreTrendChart,
  SubTopicAccuracyChart,
} from "@/components/charts/diagnostic-charts";
import { StartTryoutButton } from "@/components/cat/start-tryout-button";
import { requireOnboardedUser } from "@/server/auth/guards";
import { getUserDiagnosticReport } from "@/server/services/diagnostic.service";

export const metadata: Metadata = {
  title: "Rapor Evaluasi Progres",
};

export const dynamic = "force-dynamic";

export default async function DiagnosticReportPage() {
  const actor = await requireOnboardedUser();
  const report = await getUserDiagnosticReport(actor);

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

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald">
              {report.isPremiumUnlocked
                ? "Rapor Diagnostik Penuh (Premium)"
                : "Mode Pratinjau (Akun Gratis)"}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
              Rapor Evaluasi Progres SKD
            </h1>
            <p className="mt-1 text-xs text-slate tabular-score">
              Menganalisis {report.totalQuestionsAnalyzed} soal dari{" "}
              {report.totalCompletedAttempts} simulasi selesai (bobot lebih besar
              pada tryout terbaru).
            </p>
          </div>

          <Link
            href="/tryout"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-navy px-4 text-xs font-bold text-white hover:bg-navy-hover"
          >
            Tambah Data Tryout
          </Link>
        </div>

        {/* Catatan Mentor Utama */}
        <section className="editorial-card mt-6 border-amber/40 bg-amber-soft/35 p-5">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden="true" />
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-navy">
                Insight Mentor RekanASN
              </h2>
              <p className="mt-1 text-sm font-medium leading-relaxed text-ink">
                &ldquo;{report.headlineMentorInsight}&rdquo;
              </p>
            </div>
          </div>
        </section>

        {/* Akurasi per Kategori */}
        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          {report.categoryAverages.map((cat) => (
            <div key={cat.category} className="editorial-card p-5">
              <p className="text-xs font-bold text-slate">{cat.category}</p>
              <p className="mt-1 text-3xl font-extrabold text-navy tabular-score">
                {cat.accuracyPct}%
              </p>
              <p className="mt-1 text-xs text-slate tabular-score">
                {cat.questionCount} soal dianalisis
                {cat.category === "TKP" ? " (% dari skor maks)" : ""}
              </p>
            </div>
          ))}
        </section>

        {/* 3 Kelemahan Terbesar + Rekomendasi Drill Otomatis */}
        <section className="editorial-card mt-6 p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-navy">
                3 Sub-Topik Kelemahan Terbesar
              </h2>
              <p className="mt-0.5 text-xs text-slate">
                Hanya mengevaluasi sub-topik dengan minimal 3 soal agar diagnosis
                tidak bias sampel kecil.
              </p>
            </div>
            <AlertTriangle className="h-5 w-5 text-amber" aria-hidden="true" />
          </div>

          {report.topWeaknesses.length === 0 ? (
            <p className="mt-5 rounded-lg border border-stone bg-paper p-4 text-sm text-slate">
              Belum ada sub-topik yang mencapai minimal 3 soal. Kerjakan Mini
              Simulasi atau Full Tryout agar diagnosis kelemahan aktif.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {report.topWeaknesses.map((weak, idx) => (
                <div
                  key={weak.subTopicId}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-stone bg-paper p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-brick-soft px-2 py-0.5 text-xs font-bold text-brick tabular-score">
                        Prioritas #{idx + 1}
                      </span>
                      <span className="text-sm font-extrabold text-navy">
                        {weak.category} · {weak.subTopicName}
                      </span>
                      <span className="text-xs font-bold text-brick tabular-score">
                        {weak.weightedAccuracyPct}% akurasi · {weak.avgTimeSeconds} dtk/soal ({weak.questionCount} soal)
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate">
                      {weak.mentorAdvice}
                    </p>
                  </div>

                  {report.isPremiumUnlocked ? (
                    <StartTryoutButton
                      drillSubTopicSlug={weak.subTopicSlug}
                      label={`Mulai Drill (${weak.recommendedDrillCount} Soal)`}
                      variant="primary"
                    />
                  ) : (
                    <span className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-stone bg-surface px-3.5 text-xs font-bold text-slate">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Drill Khusus Premium
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {!report.isPremiumUnlocked && report.lockedSubTopicsCount > 0 ? (
            <div className="mt-5 rounded-xl border border-navy/25 bg-navy p-5 text-white">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-soft">
                    Pratinjau Rapor Terbatas
                  </p>
                  <p className="mt-1 text-base font-extrabold">
                    Buka detail {report.lockedSubTopicsCount} sub-topik & paket
                    drill otomatis selama 1 tahun
                  </p>
                  <p className="mt-1 text-xs text-slate-200">
                    Cukup Rp20.000 untuk 1 tahun — termasuk Full Tryout 110 soal,
                    Bank Soal 1.000+, dan Grup Komunitas.
                  </p>
                </div>
                <span className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-emerald px-4 text-sm font-bold text-white">
                  Upgrade Rp20.000
                </span>
              </div>
            </div>
          ) : null}
        </section>

        {/* Grafik Tren Skor */}
        <section className="editorial-card mt-6 p-6">
          <h2 className="text-lg font-extrabold text-navy">
            Tren Skor Antar Tryout
          </h2>
          <p className="mt-1 text-xs text-slate">
            Pantau kestabilan kenaikan skormu dari simulasi pertama hingga terbaru.
          </p>
          <div className="mt-4">
            <ScoreTrendChart data={report.scoreTrend} />
          </div>
        </section>

        {/* Grafik & Tabel Detail Sub-Topik (Khusus Premium) */}
        {report.isPremiumUnlocked && report.subTopics.length > 0 ? (
          <section className="editorial-card mt-6 p-6">
            <h2 className="text-lg font-extrabold text-navy">
              Peta Akurasi Seluruh Sub-Topik
            </h2>
            <p className="mt-1 text-xs text-slate">
              Merah &lt;50% (perlu drill dasar), Kuning 50–69% (perlu pemantapan),
              Hijau ≥70% (zona kuat).
            </p>
            <div className="mt-4">
              <SubTopicAccuracyChart subTopics={report.subTopics} />
            </div>

            {/* Tabel Data Semantik Alternatif (Aksesibilitas WCAG) */}
            <div className="mt-6 overflow-x-auto border-t border-stone pt-4">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                <caption className="sr-only">
                  Tabel detail akurasi dan rata-rata waktu per sub-topik SKD
                </caption>
                <thead>
                  <tr className="border-b border-stone text-slate">
                    <th scope="col" className="py-2 pr-3 font-bold">Sub-Topik</th>
                    <th scope="col" className="px-3 py-2 text-right font-bold">Soal</th>
                    <th scope="col" className="px-3 py-2 text-right font-bold">Akurasi</th>
                    <th scope="col" className="py-2 pl-3 text-right font-bold">Rata-rata Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone">
                  {report.subTopics.map((st) => (
                    <tr key={st.subTopicId}>
                      <th scope="row" className="py-2.5 pr-3 font-semibold text-ink">
                        {st.category} · {st.subTopicName}
                      </th>
                      <td className="px-3 py-2.5 text-right tabular-score">
                        {st.questionCount}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-navy tabular-score">
                        {st.weightedAccuracyPct}%
                      </td>
                      <td className="py-2.5 pl-3 text-right text-slate tabular-score">
                        {st.avgTimeSeconds} dtk
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
