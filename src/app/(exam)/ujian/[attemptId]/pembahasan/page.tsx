import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  Flag,
  Trophy,
  XCircle,
} from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { ShareResultButton } from "@/components/share/share-result-button";
import { requireOnboardedUser } from "@/server/auth/guards";
import {
  CatServiceError,
  getAttemptReviewPayload,
} from "@/server/services/cat.service";

export const metadata: Metadata = {
  title: "Pembahasan & Hasil CAT SKD",
};

export const dynamic = "force-dynamic";

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m} menit ${s} detik`;
}

export default async function AttemptReviewPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const actor = await requireOnboardedUser();
  const { attemptId } = await params;

  let review;
  try {
    review = await getAttemptReviewPayload(actor.id, attemptId);
  } catch (error) {
    if (error instanceof CatServiceError) {
      if (error.statusCode === 404) notFound();
      if (error.statusCode === 400) redirect(`/ujian/${attemptId}`);
    }
    throw error;
  }

  const whatsappText = [
    `Hasil ${review.packageTitle} di RekanASN:`,
    `Total Skor: ${review.totalScore}/${review.totalMax} (${review.isPassed ? "LULUS PG" : "Belum Lulus PG"})`,
    `TWK: ${review.twkScore} | TIU: ${review.tiuScore} | TKP: ${review.tkpScore}`,
    `Durasi: ${formatDuration(review.durationSeconds)}`,
    ``,
    `Coba ukur progres SKD kamu juga di rekanasn.id`,
  ].join("\n");

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/tryout"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Daftar Tryout
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href={`/tryout/${review.packageSlug}/leaderboard`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
            >
              <Trophy className="h-4 w-4 text-amber" aria-hidden="true" />
              Peringkat Nasional
            </Link>
            <Link
              href="/rapor"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:underline"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Lihat Rapor Progres
            </Link>
          </div>
        </div>

        {/* Kartu Ringkasan Skor */}
        <section className="editorial-card mt-5 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate">
                Hasil & Pembahasan CAT SKD
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
                {review.packageTitle}
              </h1>
              <p className="mt-1.5 flex items-center gap-2 text-xs text-slate">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Durasi: {formatDuration(review.durationSeconds)}</span>
                {review.status === "AUTO_SUBMITTED" ? (
                  <span className="rounded bg-amber-soft px-2 py-0.5 font-semibold text-amber">
                    Auto-submit saat waktu habis
                  </span>
                ) : null}
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 self-start rounded-lg px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider ${
                review.isPassed
                  ? "bg-emerald-soft text-emerald"
                  : "bg-brick-soft text-brick"
              }`}
            >
              {review.isPassed ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <XCircle className="h-4 w-4" aria-hidden="true" />
              )}
              {review.isPassed ? "Lulus Passing Grade" : "Belum Lulus Passing Grade"}
            </span>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-stone bg-paper p-4">
              <dt className="text-xs font-semibold text-slate">Total Skor</dt>
              <dd className="mt-1 text-2xl font-extrabold text-navy tabular-score">
                {review.totalScore}
                <span className="text-xs font-medium text-slate">
                  /{review.totalMax}
                </span>
              </dd>
              <p className="mt-0.5 text-[11px] text-slate tabular-score">
                Ambang batas: {review.effectivePassingGrade.totalMin}
              </p>
            </div>

            <div className="rounded-lg border border-stone bg-paper p-4">
              <dt className="text-xs font-semibold text-slate">TWK</dt>
              <dd
                className={`mt-1 text-2xl font-extrabold tabular-score ${
                  review.twkScore >= review.effectivePassingGrade.twkMin
                    ? "text-emerald"
                    : "text-brick"
                }`}
              >
                {review.twkScore}
              </dd>
              <p className="mt-0.5 text-[11px] text-slate tabular-score">
                Min. {review.effectivePassingGrade.twkMin}
              </p>
            </div>

            <div className="rounded-lg border border-stone bg-paper p-4">
              <dt className="text-xs font-semibold text-slate">TIU</dt>
              <dd
                className={`mt-1 text-2xl font-extrabold tabular-score ${
                  review.tiuScore >= review.effectivePassingGrade.tiuMin
                    ? "text-emerald"
                    : "text-brick"
                }`}
              >
                {review.tiuScore}
              </dd>
              <p className="mt-0.5 text-[11px] text-slate tabular-score">
                Min. {review.effectivePassingGrade.tiuMin}
              </p>
            </div>

            <div className="rounded-lg border border-stone bg-paper p-4">
              <dt className="text-xs font-semibold text-slate">TKP</dt>
              <dd
                className={`mt-1 text-2xl font-extrabold tabular-score ${
                  review.tkpScore >= review.effectivePassingGrade.tkpMin
                    ? "text-emerald"
                    : "text-brick"
                }`}
              >
                {review.tkpScore}
              </dd>
              <p className="mt-0.5 text-[11px] text-slate tabular-score">
                Min. {review.effectivePassingGrade.tkpMin}
              </p>
            </div>
          </dl>

          {/* Tombol Bagikan IG Story 1080x1920 & WhatsApp */}
          <div className="mt-6 border-t border-stone pt-5">
            <p className="mb-3 text-xs font-semibold text-slate">
              Bagikan progresmu ke Instagram Story atau grup belajar WhatsApp:
            </p>
            <ShareResultButton
              cardImageUrl={`/api/share-card/tryout/${review.attemptId}`}
              downloadFilename={`rekanasn-hasil-${review.packageSlug}.png`}
              whatsappText={whatsappText}
            />
          </div>
        </section>

        {/* Daftar Pembahasan Per Soal */}
        <section className="mt-8 space-y-4">
          <h2 className="text-lg font-extrabold text-navy">
            Pembahasan Terstruktur ({review.items.length} Soal)
          </h2>

          {review.items.map((item) => {
            const isFullScore = item.earnedPoints === 5;
            const isZero = item.earnedPoints === 0;

            return (
              <article key={item.questionId} className="editorial-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-navy px-2.5 py-0.5 text-xs font-bold text-white tabular-score">
                      #{item.orderIndex}
                    </span>
                    <span className="rounded border border-stone bg-paper px-2 py-0.5 text-xs font-bold text-navy">
                      {item.category} · {item.subTopicName}
                    </span>
                    {item.isDoubtful ? (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-soft px-2 py-0.5 text-xs font-semibold text-amber">
                        <Flag className="h-3 w-3" aria-hidden="true" />
                        Ragu-ragu
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-slate tabular-score">
                      Waktu: {item.timeSpentSeconds} dtk
                    </span>
                    <span
                      className={`rounded-md px-2.5 py-1 font-bold tabular-score ${
                        isFullScore
                          ? "bg-emerald-soft text-emerald"
                          : isZero
                            ? "bg-brick-soft text-brick"
                            : "bg-amber-soft text-amber"
                      }`}
                    >
                      +{item.earnedPoints} poin
                    </span>
                  </div>
                </div>

                <p className="cat-question-text mt-4 whitespace-pre-line">
                  {item.stem}
                </p>

                <ul className="mt-4 space-y-2">
                  {item.options.map((opt) => {
                    const isUserPick = item.selectedOption === opt.key;
                    const isKey =
                      item.category === "TKP"
                        ? opt.tkpScore === 5
                        : item.correctOption === opt.key;

                    let rowStyle = "border-stone bg-paper/60";
                    if (isKey) {
                      rowStyle = "border-emerald bg-emerald-soft/60";
                    } else if (isUserPick && !isKey) {
                      rowStyle = "border-brick/50 bg-brick-soft/60";
                    }

                    return (
                      <li
                        key={opt.key}
                        className={`flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm ${rowStyle}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="font-bold text-navy">{opt.key}.</span>
                          <span className="text-ink">{opt.text}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold">
                          {isUserPick ? (
                            <span className="rounded bg-navy px-2 py-0.5 text-[11px] text-white">
                              Jawabanmu
                            </span>
                          ) : null}
                          {item.category === "TKP" ? (
                            <span className="rounded border border-stone bg-surface px-2 py-0.5 text-navy tabular-score">
                              Bobot {opt.tkpScore ?? 0}
                            </span>
                          ) : isKey ? (
                            <span className="rounded bg-emerald px-2 py-0.5 text-[11px] text-white">
                              Kunci
                            </span>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 rounded-lg border border-stone bg-paper p-4 text-sm leading-relaxed">
                  <p className="text-xs font-bold uppercase tracking-wider text-navy">
                    Pembahasan
                  </p>
                  <p className="mt-1 text-slate">{item.explanation}</p>
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
