"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Flame, Lightbulb, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareResultButton } from "@/components/share/share-result-button";

interface StreakQuestion {
  id: string;
  category: "TWK" | "TIU" | "TKP";
  subTopicName: string;
  stem: string;
  options: Array<{ key: "A" | "B" | "C" | "D" | "E"; text: string; tkpScore?: number }>;
  correctOption?: string | null;
  explanation?: string;
}

interface Top10Item {
  rank: number;
  userId: string;
  displayName: string;
  province: string;
  currentStreak: number;
  weeklyActiveDays: number;
  isCurrentUser: boolean;
}

interface DailyStreakClientProps {
  userId: string;
  todayWib: string;
  completedToday: boolean;
  todayResult: { correctCount: number; totalCount: number } | null;
  streak: {
    currentStreak: number;
    longestStreak: number;
    weeklyActiveDays: number;
  };
  questions: StreakQuestion[];
  top10Weekly: Top10Item[];
  trivia: {
    category: string;
    title: string;
    content: string;
    sourceReference: string | null;
  } | null;
}

export function DailyStreakClient({
  userId,
  todayWib,
  completedToday,
  todayResult,
  streak,
  questions,
  top10Weekly,
  trivia,
}: DailyStreakClientProps) {
  const router = useRouter();
  const [answers, setAnswers] = React.useState<Record<string, string | null>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copiedBoard, setCopiedBoard] = React.useState(false);

  const answeredCount = Object.values(answers).filter(Boolean).length;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (answeredCount < questions.length) {
      setError("Jawab seluruh soal harian terlebih dahulu agar streak tercatat.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/streak/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan streak harian.");
        setSubmitting(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Coba kirim ulang.");
      setSubmitting(false);
    }
  }

  const formattedTop10Text = React.useMemo(() => {
    const lines = [
      `*TOP 10 DAILY STREAK MINGGUAN — RekanASN*`,
      `Tanggal: ${todayWib} (WIB)`,
      ``,
      ...top10Weekly.map(
        (u) =>
          `${u.rank}. ${u.displayName} (${u.province}) — ${u.currentStreak} hari berturut-turut`
      ),
      ``,
      `Jaga konsistensi 4 soal/hari di rekanasn.id`,
    ];
    return lines.join("\n");
  }, [todayWib, top10Weekly]);

  async function handleCopyTop10() {
    try {
      await navigator.clipboard.writeText(formattedTop10Text);
      setCopiedBoard(true);
      setTimeout(() => setCopiedBoard(false), 2500);
    } catch {
      // ignore
    }
  }

  const streakShareWa = `Api belajarku di RekanASN sudah ${streak.currentStreak} hari berturut-turut (rekor: ${streak.longestStreak} hari)! Konsisten 4 soal SKD/hari di rekanasn.id`;

  return (
    <div className="space-y-6">
      {/* Status Streak + Trivia Harian */}
      <div className="grid gap-4 md:grid-cols-12">
        <section className="editorial-card p-6 md:col-span-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber">
            <Flame className="h-4 w-4" aria-hidden="true" />
            Daily Streak · Reset 00:00 WIB
          </div>
          <p className="mt-3 text-4xl font-extrabold text-navy tabular-score">
            {streak.currentStreak}{" "}
            <span className="text-base font-bold text-slate">hari aktif</span>
          </p>
          <p className="mt-1 text-xs text-slate tabular-score">
            Rekor terpanjang: <strong className="text-ink">{streak.longestStreak} hari</strong>{" "}
            · Tanggal WIB: {todayWib}
          </p>

          {streak.currentStreak > 0 ? (
            <div className="mt-4 border-t border-stone pt-4">
              <ShareResultButton
                cardImageUrl={`/api/share-card/streak/${userId}`}
                downloadFilename={`rekanasn-streak-${streak.currentStreak}hari.png`}
                whatsappText={streakShareWa}
              />
            </div>
          ) : null}
        </section>

        {trivia ? (
          <section className="editorial-card p-6 md:col-span-7">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald">
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              Trivia Harian · {trivia.category}
            </div>
            <h2 className="mt-2 text-lg font-extrabold text-navy">
              {trivia.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              {trivia.content}
            </p>
            {trivia.sourceReference ? (
              <p className="mt-3 text-xs text-slate">
                Referensi: {trivia.sourceReference}
              </p>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* Set 4 Soal Harian Deterministik */}
      <section className="editorial-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-navy">
              Misi Harian ({questions.length} Soal · Sama untuk Semua Peserta)
            </h2>
            <p className="text-xs text-slate">
              Kerjakan set hari ini sebelum 23:59 WIB untuk menyalakan api streakmu.
            </p>
          </div>
          {completedToday && todayResult ? (
            <span className="rounded-lg bg-emerald-soft px-3 py-1.5 text-xs font-extrabold text-emerald tabular-score">
              Selesai Hari Ini · Tepat {todayResult.correctCount}/{todayResult.totalCount}
            </span>
          ) : null}
        </div>

        {completedToday ? (
          <div className="mt-5 space-y-4">
            {questions.map((q, idx) => (
              <article key={q.id} className="rounded-xl border border-stone bg-paper p-4">
                <p className="text-xs font-bold text-navy">
                  Soal #{idx + 1} · {q.category} ({q.subTopicName})
                </p>
                <p className="cat-question-text mt-2">{q.stem}</p>
                {q.correctOption ? (
                  <p className="mt-2 text-xs font-bold text-emerald">
                    Kunci Jawaban: Opsi {q.correctOption}
                  </p>
                ) : null}
                {q.explanation ? (
                  <p className="mt-2 text-xs leading-relaxed text-slate">
                    <strong className="text-ink">Pembahasan:</strong> {q.explanation}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {questions.map((q, idx) => (
              <fieldset key={q.id} className="rounded-xl border border-stone bg-paper p-4 sm:p-5">
                <legend className="text-xs font-bold uppercase text-navy">
                  Soal {idx + 1} / {questions.length} · {q.category} · {q.subTopicName}
                </legend>
                <p className="cat-question-text mt-2">{q.stem}</p>

                <div className="mt-3 space-y-2">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt.key;
                    return (
                      <label
                        key={opt.key}
                        className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors ${
                          selected
                            ? "border-emerald bg-emerald-soft/60"
                            : "border-stone bg-surface hover:bg-paper"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`streak-q-${q.id}`}
                          value={opt.key}
                          checked={selected}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt.key }))
                          }
                          className="sr-only"
                        />
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-bold ${
                            selected
                              ? "border-emerald bg-emerald text-white"
                              : "border-stone bg-paper text-navy"
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="flex-1 text-ink">{opt.text}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            {error ? (
              <p role="alert" className="text-xs font-semibold text-brick">
                {error}
              </p>
            ) : null}

            <Button type="submit" variant="accent" size="lg" disabled={submitting}>
              <Flame className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Menyimpan streak..." : "Selesaikan Misi & Nyalakan Streak"}
            </Button>
          </form>
        )}
      </section>

      {/* Top 10 Streak Mingguan + Tombol Salin Teks WA/Telegram */}
      <section className="editorial-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              Top 10 Streak Mingguan
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-navy">
              Pejuang Paling Konsisten Minggu Ini
            </h2>
          </div>

          <Button variant="outline" size="sm" onClick={() => void handleCopyTop10()}>
            {copiedBoard ? (
              <>
                <Check className="h-4 w-4 text-emerald" aria-hidden="true" />
                Teks Top 10 Disalin
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Salin Teks WA / Telegram
              </>
            )}
          </Button>
        </div>

        {top10Weekly.length === 0 ? (
          <p className="mt-4 text-sm text-slate">
            Belum ada yang menyalakan streak minggu ini. Selesaikan 4 soal hari
            ini untuk menempati posisi #1!
          </p>
        ) : (
          <ol className="mt-4 divide-y divide-stone text-sm">
            {top10Weekly.map((u) => (
              <li
                key={u.userId}
                className={`flex items-center justify-between py-3 ${
                  u.isCurrentUser ? "font-bold text-navy" : "text-ink"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 font-extrabold text-navy tabular-score">
                    #{u.rank}
                  </span>
                  <div>
                    <span>{u.displayName}</span>
                    {u.isCurrentUser ? (
                      <span className="ml-2 rounded bg-navy px-1.5 py-0.5 text-[10px] font-bold text-white">
                        Kamu
                      </span>
                    ) : null}
                    <span className="block text-xs font-normal text-slate">
                      {u.province}
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-extrabold text-amber tabular-score">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  {u.currentStreak} hari
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
