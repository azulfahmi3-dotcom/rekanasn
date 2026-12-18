"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Flag,
  Grid2x2,
  Send,
  Timer,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ExamQuestionItem {
  orderIndex: number;
  id: string;
  category: "TWK" | "TIU" | "TKP";
  subTopicName: string;
  stem: string;
  imageUrl: string | null;
  options: Array<{
    key: "A" | "B" | "C" | "D" | "E";
    text: string;
    imageUrl?: string;
  }>;
}

export interface LocalAnswerState {
  selectedOption: "A" | "B" | "C" | "D" | "E" | null;
  isDoubtful: boolean;
  timeSpentSeconds: number;
  clientUpdatedAt: string;
}

interface CatExamShellProps {
  attemptId: string;
  packageTitle: string;
  expiresAtIso: string;
  serverNowIso: string;
  questions: ExamQuestionItem[];
  initialServerAnswers: Array<{
    questionId: string;
    selectedOption: string | null;
    isDoubtful: boolean;
    timeSpentSeconds: number;
    clientUpdatedAt: string;
  }>;
}

const STORAGE_VERSION = "v1";

function getStorageKey(attemptId: string): string {
  return `rekanasn:cat:${STORAGE_VERSION}:${attemptId}`;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function CatExamShell({
  attemptId,
  packageTitle,
  expiresAtIso,
  serverNowIso,
  questions,
  initialServerAnswers,
}: CatExamShellProps) {
  const router = useRouter();

  // Sinkronisasi offset jam klien vs server (server-authoritative timer)
  const serverOffsetMsRef = React.useRef<number>(
    new Date(serverNowIso).getTime() - Date.now()
  );
  const expiresAtMs = React.useMemo(
    () => new Date(expiresAtIso).getTime(),
    [expiresAtIso]
  );

  // Gabungkan jawaban dari server dan localStorage dengan aturan timestamp terbaru menang
  const [answers, setAnswers] = React.useState<Record<string, LocalAnswerState>>(
    () => {
      const merged: Record<string, LocalAnswerState> = {};
      for (const a of initialServerAnswers) {
        merged[a.questionId] = {
          selectedOption: (a.selectedOption as LocalAnswerState["selectedOption"]) ?? null,
          isDoubtful: a.isDoubtful,
          timeSpentSeconds: a.timeSpentSeconds,
          clientUpdatedAt: a.clientUpdatedAt,
        };
      }
      return merged;
    }
  );

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [remainingSeconds, setRemainingSeconds] = React.useState<number>(() =>
    Math.max(
      0,
      Math.floor((expiresAtMs - (Date.now() + serverOffsetMsRef.current)) / 1000)
    )
  );
  const [syncStatus, setSyncStatus] = React.useState<
    "synced" | "saving" | "offline" | "dirty"
  >("synced");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const dirtyIdsRef = React.useRef<Set<string>>(new Set());
  const answersRef = React.useRef(answers);
  answersRef.current = answers;
  const hasAutoSubmittedRef = React.useRef(false);

  const mobileSheetRef = React.useRef<HTMLDialogElement>(null);
  const confirmSubmitRef = React.useRef<HTMLDialogElement>(null);

  // Pemulihan otomatis dari localStorage setelah mount (mencegah hydration mismatch)
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(getStorageKey(attemptId));
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        currentIndex?: number;
        answers?: Record<string, LocalAnswerState>;
      };

      if (typeof parsed.currentIndex === "number") {
        setCurrentIndex(
          Math.max(0, Math.min(questions.length - 1, parsed.currentIndex))
        );
      }

      if (parsed.answers && typeof parsed.answers === "object") {
        setAnswers((prev) => {
          const next = { ...prev };
          for (const [qId, localVal] of Object.entries(parsed.answers!)) {
            const serverVal = prev[qId];
            const localTime = new Date(localVal.clientUpdatedAt).getTime();
            const serverTime = serverVal
              ? new Date(serverVal.clientUpdatedAt).getTime()
              : 0;
            if (localTime > serverTime) {
              next[qId] = localVal;
              dirtyIdsRef.current.add(qId);
            }
          }
          return next;
        });
      }
    } catch {
      // Abaikan jika localStorage korup/tidak tersedia
    }
  }, [attemptId, questions.length]);

  // Simpan ke localStorage setiap kali jawaban atau indeks soal berubah
  React.useEffect(() => {
    try {
      window.localStorage.setItem(
        getStorageKey(attemptId),
        JSON.stringify({
          currentIndex,
          answers,
          savedAt: new Date().toISOString(),
        })
      );
    } catch {
      // Abaikan quota error
    }
  }, [attemptId, answers, currentIndex]);

  // Fungsi sinkronisasi batch ke server
  const syncNow = React.useCallback(
    async (forceAll = false) => {
      const idsToSync = forceAll
        ? Object.keys(answersRef.current)
        : Array.from(dirtyIdsRef.current);

      if (idsToSync.length === 0) return;

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        return;
      }

      setSyncStatus("saving");
      const payload = idsToSync
        .map((qId) => {
          const entry = answersRef.current[qId];
          if (!entry) return null;
          return {
            questionId: qId,
            selectedOption: entry.selectedOption,
            isDoubtful: entry.isDoubtful,
            timeSpentSeconds: entry.timeSpentSeconds,
            clientUpdatedAt: entry.clientUpdatedAt,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      try {
        const res = await fetch(`/api/cat/attempts/${attemptId}/sync`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: payload }),
        });

        if (!res.ok) {
          setSyncStatus("offline");
          return;
        }

        const data = (await res.json()) as {
          serverNow?: string;
          expired?: boolean;
        };

        if (data.serverNow) {
          serverOffsetMsRef.current =
            new Date(data.serverNow).getTime() - Date.now();
        }

        for (const id of idsToSync) {
          dirtyIdsRef.current.delete(id);
        }
        setSyncStatus("synced");

        if (data.expired) {
          window.localStorage.removeItem(getStorageKey(attemptId));
          router.replace(`/ujian/${attemptId}/pembahasan`);
        }
      } catch {
        setSyncStatus("offline");
      }
    },
    [attemptId, router]
  );

  // Submit final ujian (manual atau auto-submit)
  const handleFinalizeExam = React.useCallback(
    async (isAutoSubmit: boolean) => {
      if (submitting) return;
      setSubmitting(true);
      setSubmitError(null);

      const allAnswers = Object.entries(answersRef.current).map(
        ([questionId, val]) => ({
          questionId,
          selectedOption: val.selectedOption,
          isDoubtful: val.isDoubtful,
          timeSpentSeconds: val.timeSpentSeconds,
          clientUpdatedAt: val.clientUpdatedAt,
        })
      );

      try {
        const res = await fetch(`/api/cat/attempts/${attemptId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isAutoSubmit, answers: allAnswers }),
        });

        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          setSubmitError(
            err.error ?? "Gagal mengirim jawaban. Periksa koneksi lalu coba lagi."
          );
          setSubmitting(false);
          return;
        }

        try {
          window.localStorage.removeItem(getStorageKey(attemptId));
        } catch {
          // ignore
        }
        confirmSubmitRef.current?.close();
        router.replace(`/ujian/${attemptId}/pembahasan`);
        router.refresh();
      } catch {
        setSubmitError("Koneksi terputus saat mengirim ujian. Jawabanmu aman di perangkat, silakan coba kirim ulang.");
        setSubmitting(false);
      }
    },
    [attemptId, router, submitting]
  );

  // Timer countdown & tracking waktu per soal tiap 1 detik
  React.useEffect(() => {
    const interval = window.setInterval(() => {
      const serverNowEst = Date.now() + serverOffsetMsRef.current;
      const nextRemaining = Math.max(
        0,
        Math.floor((expiresAtMs - serverNowEst) / 1000)
      );
      setRemainingSeconds(nextRemaining);

      // Tambah 1 detik waktu baca pada soal aktif
      const activeQ = questions[currentIndex];
      if (activeQ && nextRemaining > 0) {
        setAnswers((prev) => {
          const existing = prev[activeQ.id];
          const updated: LocalAnswerState = {
            selectedOption: existing?.selectedOption ?? null,
            isDoubtful: existing?.isDoubtful ?? false,
            timeSpentSeconds: (existing?.timeSpentSeconds ?? 0) + 1,
            clientUpdatedAt: existing?.clientUpdatedAt ?? new Date().toISOString(),
          };
          return { ...prev, [activeQ.id]: updated };
        });
      }

      if (nextRemaining === 0 && !hasAutoSubmittedRef.current) {
        hasAutoSubmittedRef.current = true;
        void handleFinalizeExam(true);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [currentIndex, expiresAtMs, handleFinalizeExam, questions]);

  // Sinkronisasi periodik setiap 15 detik + auto-sync saat online kembali
  React.useEffect(() => {
    const syncInterval = window.setInterval(() => {
      void syncNow(false);
    }, 15_000);

    const onOnline = () => {
      void syncNow(true);
    };
    const onOffline = () => {
      setSyncStatus("offline");
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.clearInterval(syncInterval);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [syncNow]);

  // Debounced sync 1.8 detik setelah perubahan jawaban/ragu-ragu
  const debounceTimerRef = React.useRef<number | null>(null);
  const scheduleDebouncedSync = React.useCallback(() => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      void syncNow(false);
    }, 1800);
  }, [syncNow]);

  const activeQuestion = questions[currentIndex];
  const activeAnswer = activeQuestion ? answers[activeQuestion.id] : undefined;

  const selectOption = React.useCallback(
    (optionKey: "A" | "B" | "C" | "D" | "E") => {
      if (!activeQuestion) return;
      const nowIso = new Date().toISOString();
      setAnswers((prev) => {
        const existing = prev[activeQuestion.id];
        return {
          ...prev,
          [activeQuestion.id]: {
            selectedOption: optionKey,
            isDoubtful: existing?.isDoubtful ?? false,
            timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
            clientUpdatedAt: nowIso,
          },
        };
      });
      dirtyIdsRef.current.add(activeQuestion.id);
      setSyncStatus("dirty");
      scheduleDebouncedSync();
    },
    [activeQuestion, scheduleDebouncedSync]
  );

  const toggleDoubtful = React.useCallback(() => {
    if (!activeQuestion) return;
    const nowIso = new Date().toISOString();
    setAnswers((prev) => {
      const existing = prev[activeQuestion.id];
      return {
        ...prev,
        [activeQuestion.id]: {
          selectedOption: existing?.selectedOption ?? null,
          isDoubtful: !(existing?.isDoubtful ?? false),
          timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
          clientUpdatedAt: nowIso,
        },
      };
    });
    dirtyIdsRef.current.add(activeQuestion.id);
    setSyncStatus("dirty");
    scheduleDebouncedSync();
  }, [activeQuestion, scheduleDebouncedSync]);

  // Navigasi Keyboard Aksesibel (A-E / 1-5, Panah Kiri/Kanan, R = Ragu-ragu)
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (confirmSubmitRef.current?.open || mobileSheetRef.current?.open) {
        return;
      }

      const key = e.key.toUpperCase();
      if (key === "ARROWRIGHT") {
        e.preventDefault();
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (key === "ARROWLEFT") {
        e.preventDefault();
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (key === "R") {
        e.preventDefault();
        toggleDoubtful();
      } else if (["A", "B", "C", "D", "E"].includes(key)) {
        selectOption(key as "A" | "B" | "C" | "D" | "E");
      } else if (["1", "2", "3", "4", "5"].includes(key)) {
        const mapped = (["A", "B", "C", "D", "E"] as const)[Number(key) - 1];
        if (mapped) selectOption(mapped);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [questions.length, selectOption, toggleDoubtful]);

  // Statistik progres ringkas
  const stats = React.useMemo(() => {
    let answered = 0;
    let doubtful = 0;
    for (const q of questions) {
      const a = answers[q.id];
      if (a?.selectedOption) answered += 1;
      if (a?.isDoubtful) doubtful += 1;
    }
    return {
      answered,
      doubtful,
      unanswered: questions.length - answered,
    };
  }, [answers, questions]);

  const isCriticalTime = remainingSeconds < 300; // < 5 menit => Brick Red (#B91C1C)

  if (!activeQuestion) {
    return null;
  }

  const renderNumberGrid = (closeAfterPick: boolean) => (
    <div className="grid grid-cols-5 gap-2">
      {questions.map((q, idx) => {
        const ans = answers[q.id];
        const isCurrent = idx === currentIndex;
        const isDoubt = Boolean(ans?.isDoubtful);
        const isAnswered = Boolean(ans?.selectedOption);

        let statusClass = "border-stone bg-surface text-ink hover:bg-paper";
        let statusLabel = "Belum dijawab";
        if (isDoubt) {
          statusClass = "border-amber bg-amber text-white";
          statusLabel = "Ragu-ragu";
        } else if (isAnswered) {
          statusClass = "border-emerald bg-emerald text-white";
          statusLabel = "Terjawab";
        }

        return (
          <button
            key={q.id}
            type="button"
            onClick={() => {
              setCurrentIndex(idx);
              if (closeAfterPick) mobileSheetRef.current?.close();
            }}
            aria-label={`Soal nomor ${q.orderIndex}, ${statusLabel}${isCurrent ? ", sedang aktif" : ""}`}
            aria-current={isCurrent ? "step" : undefined}
            className={`relative flex min-h-11 items-center justify-center rounded-lg border text-sm font-bold tabular-score transition-colors cursor-pointer ${statusClass} ${
              isCurrent ? "ring-2 ring-navy ring-offset-2 ring-offset-surface" : ""
            }`}
          >
            {q.orderIndex}
            {isDoubt ? (
              <span
                aria-hidden="true"
                className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-white"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-dvh bg-paper text-ink flex flex-col">
      {/* Sticky Compact Distraction-Free Header */}
      <header className="sticky top-0 z-30 border-b border-stone bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold uppercase tracking-wider text-slate">
              {packageTitle}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate">
              <span className="font-semibold text-navy tabular-score">
                Terjawab {stats.answered}/{questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span
                aria-live="polite"
                className="inline-flex items-center gap-1 font-medium"
              >
                {syncStatus === "offline" ? (
                  <>
                    <CloudOff className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                    <span className="text-amber">Offline (aman lokal)</span>
                  </>
                ) : syncStatus === "saving" || syncStatus === "dirty" ? (
                  <span>Menyimpan...</span>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald" aria-hidden="true" />
                    <span className="text-emerald">Tersinkron</span>
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Timer Server Tabular-Nums */}
            <div
              role="timer"
              aria-live={isCriticalTime ? "assertive" : "off"}
              aria-label={`Sisa waktu ${formatCountdown(remainingSeconds)}`}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-base font-extrabold tabular-score ${
                isCriticalTime
                  ? "border-brick bg-brick-soft text-brick"
                  : "border-stone bg-paper text-navy"
              }`}
            >
              <Timer className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formatCountdown(remainingSeconds)}</span>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => confirmSubmitRef.current?.showModal()}
              disabled={submitting}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Selesai</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main CAT Workspace */}
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 focus:outline-none"
      >
        {/* Area Soal & Opsi A-E */}
        <section
          aria-label={`Soal nomor ${activeQuestion.orderIndex}`}
          className="flex flex-col lg:col-span-8"
        >
          <div className="editorial-card flex-1 p-5 sm:p-7">
            {/* Meta Soal */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-4">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-navy px-2.5 py-1 text-xs font-extrabold text-white tabular-score">
                  Soal {activeQuestion.orderIndex} / {questions.length}
                </span>
                <span className="rounded-md border border-stone bg-paper px-2.5 py-1 text-xs font-bold text-navy">
                  {activeQuestion.category}
                </span>
                <span className="hidden text-xs text-slate sm:inline">
                  {activeQuestion.subTopicName}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleDoubtful}
                aria-pressed={Boolean(activeAnswer?.isDoubtful)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors cursor-pointer ${
                  activeAnswer?.isDoubtful
                    ? "border-amber bg-amber text-white"
                    : "border-stone bg-paper text-ink hover:bg-stone/40"
                }`}
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                {activeAnswer?.isDoubtful ? "Ditandai Ragu-ragu" : "Tandai Ragu-ragu"}
              </button>
            </div>

            {/* Teks Soal (15px-16px nyaman dibaca lama) */}
            <div className="mt-5">
              <p className="cat-question-text whitespace-pre-line font-normal">
                {activeQuestion.stem}
              </p>
            </div>

            {/* Opsi Jawaban A-E (Radio Semantics + Tap Target >= 48px) */}
            <fieldset className="mt-6 space-y-3">
              <legend className="sr-only">
                Pilih jawaban untuk soal nomor {activeQuestion.orderIndex}
              </legend>

              {activeQuestion.options.map((opt) => {
                const isSelected = activeAnswer?.selectedOption === opt.key;
                return (
                  <label
                    key={opt.key}
                    className={`flex min-h-13 cursor-pointer items-start gap-3.5 rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? "border-emerald bg-emerald-soft/60"
                        : "border-stone bg-surface hover:bg-paper"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${activeQuestion.id}`}
                      value={opt.key}
                      checked={isSelected}
                      onChange={() => selectOption(opt.key)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-extrabold ${
                        isSelected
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

            <p className="mt-6 hidden text-xs text-slate lg:block">
              Pintasan keyboard: <kbd className="rounded border border-stone bg-paper px-1.5 py-0.5 font-mono">A–E</kbd> pilih opsi ·{" "}
              <kbd className="rounded border border-stone bg-paper px-1.5 py-0.5 font-mono">← / →</kbd> pindah soal ·{" "}
              <kbd className="rounded border border-stone bg-paper px-1.5 py-0.5 font-mono">R</kbd> ragu-ragu
            </p>
          </div>

          {/* Bottom Bar Navigasi Soal */}
          <div className="mt-4 flex items-center justify-between gap-2 pb-4">
            <Button
              variant="outline"
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Sebelumnya
            </Button>

            {/* Tombol Bottom Sheet Navigasi Nomor (Mobile Only) */}
            <Button
              variant="outline"
              className="lg:hidden"
              onClick={() => mobileSheetRef.current?.showModal()}
              aria-label="Buka daftar nomor soal"
            >
              <Grid2x2 className="h-4 w-4" aria-hidden="true" />
              Nomor ({activeQuestion.orderIndex}/{questions.length})
            </Button>

            {currentIndex < questions.length - 1 ? (
              <Button
                variant="accent"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                }
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => confirmSubmitRef.current?.showModal()}
              >
                Selesai & Nilai
                <Send className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </section>

        {/* Desktop Sidebar Navigasi Nomor */}
        <aside
          aria-label="Navigasi nomor soal"
          className="hidden lg:col-span-4 lg:block"
        >
          <div className="editorial-card sticky top-22 p-5">
            <h2 className="text-sm font-bold text-navy">Navigasi Nomor Soal</h2>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-emerald" aria-hidden="true" />
                Terjawab ({stats.answered})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-amber" aria-hidden="true" />
                Ragu-ragu ({stats.doubtful})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm border border-stone bg-surface" aria-hidden="true" />
                Kosong ({stats.unanswered})
              </span>
            </div>

            <div className="mt-4 max-h-[55vh] overflow-y-auto pr-1">
              {renderNumberGrid(false)}
            </div>

            <div className="mt-5 border-t border-stone pt-4">
              <Button
                variant="primary"
                className="w-full"
                onClick={() => confirmSubmitRef.current?.showModal()}
              >
                Kumpulkan Jawaban
              </Button>
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Bottom Sheet Navigasi Nomor (Native <dialog>) */}
      <dialog
        ref={mobileSheetRef}
        aria-labelledby="mobile-nav-title"
        className="m-0 mt-auto w-full max-w-none rounded-t-2xl border-t border-stone bg-surface p-5 text-ink backdrop:bg-navy/45"
      >
        <div className="flex items-center justify-between border-b border-stone pb-3">
          <h2 id="mobile-nav-title" className="text-base font-bold text-navy">
            Pilih Nomor Soal
          </h2>
          <button
            type="button"
            onClick={() => mobileSheetRef.current?.close()}
            aria-label="Tutup panel nomor soal"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate hover:bg-paper"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-emerald" aria-hidden="true" />
            Terjawab ({stats.answered})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-amber" aria-hidden="true" />
            Ragu-ragu ({stats.doubtful})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-stone bg-surface" aria-hidden="true" />
            Kosong ({stats.unanswered})
          </span>
        </div>

        <div className="mt-4 max-h-[50dvh] overflow-y-auto pb-2">
          {renderNumberGrid(true)}
        </div>
      </dialog>

      {/* Dialog Konfirmasi Kumpulkan Ujian (Native <dialog>) */}
      <dialog
        ref={confirmSubmitRef}
        aria-labelledby="confirm-submit-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-stone bg-surface p-6 text-ink backdrop:bg-navy/50"
      >
        <h2 id="confirm-submit-title" className="text-lg font-extrabold text-navy">
          Selesaikan & Nilai Ujian Sekarang?
        </h2>
        <p className="mt-1.5 text-sm text-slate">
          Pastikan tidak ada soal penting yang masih terlewat, Rekan.
        </p>

        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-stone bg-paper p-3">
            <dt className="text-[11px] text-slate">Terjawab</dt>
            <dd className="mt-0.5 text-lg font-extrabold text-emerald tabular-score">
              {stats.answered}
            </dd>
          </div>
          <div className="rounded-lg border border-stone bg-paper p-3">
            <dt className="text-[11px] text-slate">Ragu-ragu</dt>
            <dd className="mt-0.5 text-lg font-extrabold text-amber tabular-score">
              {stats.doubtful}
            </dd>
          </div>
          <div className="rounded-lg border border-stone bg-paper p-3">
            <dt className="text-[11px] text-slate">Kosong</dt>
            <dd className="mt-0.5 text-lg font-extrabold text-brick tabular-score">
              {stats.unanswered}
            </dd>
          </div>
        </dl>

        {submitError ? (
          <p role="alert" className="mt-4 rounded-lg bg-brick-soft p-3 text-xs font-medium text-brick">
            {submitError}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={() => confirmSubmitRef.current?.close()}
            disabled={submitting}
          >
            Lanjut Periksa
          </Button>
          <Button
            variant="accent"
            onClick={() => void handleFinalizeExam(false)}
            disabled={submitting}
          >
            {submitting ? "Menghitung skor..." : "Ya, Kumpulkan Sekarang"}
          </Button>
        </div>
      </dialog>
    </div>
  );
}
