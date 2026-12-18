"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Send, Swords, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShareResultButton } from "@/components/share/share-result-button";

interface DuelQuestion {
  id: string;
  category: "TWK" | "TIU" | "TKP";
  stem: string;
  options: Array<{ key: "A" | "B" | "C" | "D" | "E"; text: string }>;
}

interface DuelArenaProps {
  duelId: string;
  roomCode: string;
  status: "WAITING_OPPONENT" | "IN_PROGRESS" | "COMPLETED" | "EXPIRED";
  questionCount: number;
  durationSeconds: number;
  expiresAtIso: string;
  role: "CHALLENGER" | "OPPONENT" | "VISITOR";
  canClaim: boolean;
  needsPlay: boolean;
  questions: DuelQuestion[];
  challenger: {
    id: string;
    name: string;
    done: boolean;
    score: number | null;
    accuracy: number | null;
    duration: number | null;
  };
  opponent: {
    id: string | null;
    name: string;
    done: boolean;
    score: number | null;
    accuracy: number | null;
    duration: number | null;
  };
  winnerId: string | null;
  isDraw: boolean;
  appUrl: string;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function DuelArena({
  duelId,
  roomCode,
  status,
  questionCount,
  durationSeconds,
  role,
  canClaim,
  needsPlay,
  questions,
  challenger,
  opponent,
  winnerId,
  isDraw,
  appUrl,
}: DuelArenaProps) {
  const router = useRouter();
  const [answers, setAnswers] = React.useState<Record<string, string | null>>({});
  const [currentIdx, setCurrentIdx] = React.useState(0);
  const [remaining, setRemaining] = React.useState(durationSeconds);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = React.useState(false);
  const autoSubmittedRef = React.useRef(false);

  const inviteUrl = `${appUrl}/duel/${roomCode}`;
  const inviteWaText = `Ayo adu skor SKD CPNS (${questionCount} soal) lawan aku di RekanASN! Room Code: ${roomCode}\nKerjakan dalam 24 jam lewat link ini:\n${inviteUrl}`;

  const submitDuel = React.useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/duel/${roomCode}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal mengirim jawaban duel.");
        setBusy(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Koneksi terganggu. Coba kirim ulang.");
      setBusy(false);
    }
  }, [answers, busy, roomCode, router]);

  React.useEffect(() => {
    if (!needsPlay) return;
    const t = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1 && !autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          void submitDuel();
          return 0;
        }
        return Math.max(0, prev - 1);
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [needsPlay, submitDuel]);

  async function handleClaim() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/duel/${roomCode}/claim`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Tidak dapat menerima tantangan duel.");
        setBusy(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
      setBusy(false);
    }
  }

  async function handleCopyInvite() {
    try {
      await navigator.clipboard.writeText(inviteWaText);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2500);
    } catch {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(inviteWaText)}`,
        "_blank",
        "noopener,noreferrer"
      );
    }
  }

  // 1. Mode Pengerjaan Soal Duel
  if (needsPlay && questions.length > 0) {
    const activeQ = questions[currentIdx]!;
    const answeredCount = Object.values(answers).filter(Boolean).length;

    return (
      <div className="space-y-4">
        <div className="editorial-card flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate">
              Duel 1v1 · Room {roomCode}
            </p>
            <p className="text-sm font-bold text-navy tabular-score">
              Soal {currentIdx + 1} / {questions.length} · Terjawab {answeredCount}
            </p>
          </div>
          <div
            role="timer"
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-base font-extrabold tabular-score ${
              remaining < 120
                ? "border-brick bg-brick-soft text-brick"
                : "border-stone bg-paper text-navy"
            }`}
          >
            <Timer className="h-4 w-4" aria-hidden="true" />
            {formatTimer(remaining)}
          </div>
        </div>

        <article className="editorial-card p-5 sm:p-7">
          <span className="rounded border border-stone bg-paper px-2.5 py-1 text-xs font-bold text-navy">
            {activeQ.category}
          </span>
          <p className="cat-question-text mt-4 whitespace-pre-line">
            {activeQ.stem}
          </p>

          <fieldset className="mt-5 space-y-2.5">
            <legend className="sr-only">Pilihan jawaban soal duel</legend>
            {activeQ.options.map((opt) => {
              const selected = answers[activeQ.id] === opt.key;
              return (
                <label
                  key={opt.key}
                  className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    selected
                      ? "border-emerald bg-emerald-soft/60"
                      : "border-stone bg-surface hover:bg-paper"
                  }`}
                >
                  <input
                    type="radio"
                    name={`duel-q-${activeQ.id}`}
                    value={opt.key}
                    checked={selected}
                    onChange={() =>
                      setAnswers((prev) => ({ ...prev, [activeQ.id]: opt.key }))
                    }
                    className="sr-only"
                  />
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-extrabold ${
                      selected
                        ? "border-emerald bg-emerald text-white"
                        : "border-stone bg-paper text-navy"
                    }`}
                  >
                    {opt.key}
                  </span>
                  <span className="cat-question-text flex-1">{opt.text}</span>
                </label>
              );
            })}
          </fieldset>

          {error ? (
            <p role="alert" className="mt-4 text-xs font-semibold text-brick">
              {error}
            </p>
          ) : null}

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-stone pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={currentIdx === 0}
            >
              Sebelumnya
            </Button>

            {currentIdx < questions.length - 1 ? (
              <Button
                variant="accent"
                size="sm"
                onClick={() =>
                  setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                }
              >
                Berikutnya
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => void submitDuel()}
                disabled={busy}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {busy ? "Mengirim..." : "Kumpulkan Jawaban Duel"}
              </Button>
            )}
          </div>
        </article>
      </div>
    );
  }

  // 2. Mode Pengunjung menerima tantangan
  if (canClaim) {
    return (
      <section className="editorial-card p-6 sm:p-8 text-center">
        <Swords className="mx-auto h-8 w-8 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-2xl font-extrabold text-navy">
          {challenger.name} menantangmu Duel SKD!
        </h1>
        <p className="mt-2 text-sm text-slate">
          {questionCount} soal identik · Durasi {Math.round(durationSeconds / 60)}{" "}
          menit · Skor penantang baru terbuka setelah kamu selesai.
        </p>
        {error ? (
          <p role="alert" className="mt-4 text-xs font-semibold text-brick">
            {error}
          </p>
        ) : null}
        <div className="mt-6">
          <Button
            variant="accent"
            size="lg"
            onClick={() => void handleClaim()}
            disabled={busy}
          >
            {busy ? "Menyiapkan arena..." : "Terima Tantangan & Mulai Sekarang"}
          </Button>
        </div>
      </section>
    );
  }

  // 3. Mode Kedaluwarsa
  if (status === "EXPIRED") {
    return (
      <section className="editorial-card p-6 text-center">
        <h1 className="text-xl font-extrabold text-brick">
          Room Duel {roomCode} Kedaluwarsa
        </h1>
        <p className="mt-2 text-sm text-slate">
          Batas waktu 24 jam untuk menerima tantangan ini telah berakhir.
        </p>
      </section>
    );
  }

  // 4. Mode Menunggu Lawan (Penantang sudah selesai)
  if (status !== "COMPLETED") {
    return (
      <section className="editorial-card p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-amber">
          Menunggu Lawan · Berlaku 24 Jam
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-navy">
          Room Code: <span className="font-mono">{roomCode}</span>
        </h1>
        <p className="mt-2 text-sm text-slate">
          Skormu sudah terkunci ({challenger.score ?? 0} poin). Bagikan tautan ini
          ke satu teman seperjuangan lewat WhatsApp atau Instagram—hasil akhir
          langsung terbuka begitu ia selesai!
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="primary" size="sm" onClick={() => void handleCopyInvite()}>
            {copiedInvite ? (
              <>
                <Check className="h-4 w-4 text-emerald-soft" aria-hidden="true" />
                Undangan Disalin
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Salin Undangan & Link
              </>
            )}
          </Button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(inviteWaText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-lg bg-emerald px-4 text-sm font-semibold text-white hover:bg-emerald-hover"
          >
            Kirim Tantangan via WhatsApp
          </a>
        </div>
      </section>
    );
  }

  // 5. Mode COMPLETED (Blind Reveal Terbuka + Kartu Shareable 1080x1920)
  const winnerName = isDraw
    ? "Seri!"
    : winnerId === challenger.id
      ? challenger.name
      : opponent.name;

  const duelShareText = [
    `Hasil Duel 1v1 SKD RekanASN (${roomCode}):`,
    `${challenger.name}: ${challenger.score} poin (${challenger.accuracy}%)`,
    `${opponent.name}: ${opponent.score} poin (${opponent.accuracy}%)`,
    isDraw ? `Hasil: SERI!` : `Pemenang: ${winnerName}`,
    ``,
    `Siapa berani duel berikutnya? rekanasn.id`,
  ].join("\n");

  return (
    <section className="editorial-card p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-wider text-emerald">
        Duel 1v1 Selesai · Room {roomCode}
      </p>
      <h1 className="mt-1 text-2xl font-extrabold text-navy">
        {isDraw ? "Hasil Seri — Sama-Sama Tangguh!" : `Pemenang: ${winnerName}`}
      </h1>
      <p className="mt-1 text-xs text-slate">
        {role === "VISITOR"
          ? "Ringkasan hasil pertandingan."
          : "Kedua pemain telah menyelesaikan set soal identik."}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          { label: "Penantang", data: challenger },
          { label: "Lawan", data: opponent },
        ].map((side) => {
          const isWin = !isDraw && winnerId === side.data.id;
          return (
            <div
              key={side.label}
              className={`rounded-xl border p-5 ${
                isWin ? "border-emerald bg-emerald-soft/45" : "border-stone bg-paper"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate">
                  {side.label}
                </span>
                {isWin ? (
                  <span className="rounded bg-emerald px-2 py-0.5 text-[11px] font-bold text-white">
                    Pemenang
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-lg font-extrabold text-navy">
                {side.data.name}
              </p>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-stone bg-surface p-2.5">
                  <dt className="text-[11px] text-slate">Skor</dt>
                  <dd className="text-lg font-extrabold text-navy tabular-score">
                    {side.data.score ?? 0}
                  </dd>
                </div>
                <div className="rounded-lg border border-stone bg-surface p-2.5">
                  <dt className="text-[11px] text-slate">Akurasi</dt>
                  <dd className="text-lg font-extrabold text-navy tabular-score">
                    {side.data.accuracy ?? 0}%
                  </dd>
                </div>
                <div className="rounded-lg border border-stone bg-surface p-2.5">
                  <dt className="text-[11px] text-slate">Waktu</dt>
                  <dd className="text-sm font-extrabold text-navy tabular-score">
                    {formatTimer(side.data.duration ?? 0)}
                  </dd>
                </div>
              </dl>
            </div>
          );
        })}
      </div>

      <div className="mt-6 border-t border-stone pt-5">
        <ShareResultButton
          cardImageUrl={`/api/share-card/duel/${duelId}`}
          downloadFilename={`rekanasn-duel-${roomCode}.png`}
          whatsappText={duelShareText}
        />
      </div>
    </section>
  );
}
