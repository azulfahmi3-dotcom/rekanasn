"use client";

import * as React from "react";
import { Building2, Compass, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/form-field";
import { ShareResultButton } from "@/components/share/share-result-button";
import {
  TALENT_QUESTIONS,
  type RecommendedMinistry,
} from "@/lib/scoring/talent";

interface TalentTestResultView {
  resultId: string;
  noVerticalUnitsOnly: boolean;
  recommendations: RecommendedMinistry[];
  narrative: string;
  narrativeSource: "RULE_TEMPLATE" | "GEMINI_AI";
}

export function TalentTestWizard({
  defaultMajor,
  initialResult,
}: {
  defaultMajor: string;
  initialResult: TalentTestResultView | null;
}) {
  const [major, setMajor] = React.useState(defaultMajor);
  const [noVerticalUnitsOnly, setNoVerticalUnitsOnly] = React.useState(false);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<TalentTestResultView | null>(
    initialResult
  );
  const [showForm, setShowForm] = React.useState(!initialResult);

  const answeredCount = Object.keys(answers).length;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (major.trim().length < 2) {
      setError("Isi jurusan/latar pendidikan kamu terlebih dahulu, Rekan.");
      return;
    }
    if (answeredCount < TALENT_QUESTIONS.length) {
      setError(
        `Masih ada ${TALENT_QUESTIONS.length - answeredCount} pertanyaan yang belum dipilih.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/talent-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          major: major.trim(),
          noVerticalUnitsOnly,
          answers,
          requestAiNarrative: true,
        }),
      });

      const data = (await res.json()) as TalentTestResultView & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal menghitung rekomendasi instansi.");
        setSubmitting(false);
        return;
      }

      setResult(data);
      setShowForm(false);
    } catch {
      setError("Koneksi tidak stabil. Coba kirim ulang.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result && !showForm) {
    const top = result.recommendations[0];
    const waText = [
      `Rekomendasi Instansi CPNS untukku di RekanASN:`,
      ...result.recommendations
        .slice(0, 3)
        .map(
          (m, i) =>
            `${i + 1}. ${m.name} (${m.matchScore}% cocok${m.hasVerticalUnits ? "" : " · Pusat/Tanpa Mutasi Daerah"})`
        ),
      ``,
      `Cek kecocokan instansimu juga di rekanasn.id`,
    ].join("\n");

    return (
      <div className="space-y-6">
        <section className="editorial-card p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald">
                Hasil Tes Minat Bakat & Instansi
                {result.noVerticalUnitsOnly
                  ? " · Filter Tanpa Mutasi Daerah"
                  : ""}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-navy">
                {top
                  ? `Paling Selaras: ${top.name}`
                  : "Rekomendasi Instansi CPNS"}
              </h2>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowForm(true)}
            >
              Ulangi Kuesioner
            </Button>
          </div>

          <div className="mt-5 rounded-xl border border-amber/35 bg-amber-soft/35 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy">
              <Sparkles className="h-4 w-4 text-amber" aria-hidden="true" />
              Analisis Mentor{" "}
              <span className="font-normal text-slate">
                (
                {result.narrativeSource === "GEMINI_AI"
                  ? "Narasi Personal AI · Zero-PII"
                  : "Analisis Terstruktur"}
                )
              </span>
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink">
              {result.narrative}
            </p>
          </div>

          <div className="mt-6 space-y-3">
            {result.recommendations.map((m, idx) => (
              <article
                key={m.id}
                className="rounded-xl border border-stone bg-paper p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-navy px-2 py-0.5 text-xs font-bold text-white tabular-score">
                        #{idx + 1}
                      </span>
                      <h3 className="text-base font-extrabold text-navy">
                        {m.name}
                      </h3>
                      {!m.hasVerticalUnits ? (
                        <span className="rounded bg-emerald-soft px-2 py-0.5 text-[11px] font-bold text-emerald">
                          Pusat · Tanpa Mutasi Daerah
                        </span>
                      ) : (
                        <span className="rounded border border-stone bg-surface px-2 py-0.5 text-[11px] font-semibold text-slate">
                          Memiliki Unit Vertikal Daerah
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-slate leading-relaxed">
                      {m.description}
                    </p>
                  </div>

                  <div className="rounded-lg border border-stone bg-surface px-3.5 py-2 text-center">
                    <p className="text-[11px] text-slate">Kecocokan</p>
                    <p className="text-xl font-extrabold text-emerald tabular-score">
                      {m.matchScore}%
                    </p>
                  </div>
                </div>

                <ul className="mt-3 flex flex-wrap gap-2 text-xs text-ink">
                  {m.reasons.map((reason) => (
                    <li
                      key={reason}
                      className="rounded-md border border-stone bg-surface px-2.5 py-1"
                    >
                      • {reason}
                    </li>
                  ))}
                </ul>

                <p className="mt-3 text-xs text-slate">
                  <strong className="text-navy">Contoh formasi:</strong>{" "}
                  {m.typicalFormations.join(", ")}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-6 border-t border-stone pt-5">
            <ShareResultButton
              cardImageUrl={`/api/share-card/instansi/${result.resultId}`}
              downloadFilename="rekanasn-rekomendasi-instansi.png"
              whatsappText={waText}
            />
          </div>
        </section>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Latar Pendidikan & Filter Eksplisit Tanpa Unit Vertikal */}
      <section className="editorial-card p-6 space-y-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald">
          <Building2 className="h-4 w-4" aria-hidden="true" />
          Preferensi Dasar & Filter Mutasi
        </div>

        <FormField
          id="talent-major"
          label="Jurusan / Bidang Pendidikan"
          hint="Contoh: Akuntansi, Hukum, Teknik Informatika, Statistika, Pendidikan, SMA/SMK."
          required
        >
          <Input
            id="talent-major"
            type="text"
            value={major}
            onChange={(e) => setMajor(e.target.value)}
            required
          />
        </FormField>

        <div className="flex items-start gap-3 rounded-xl border border-emerald/40 bg-emerald-soft/45 p-4">
          <input
            id="talent-no-vertical"
            type="checkbox"
            checked={noVerticalUnitsOnly}
            onChange={(e) => setNoVerticalUnitsOnly(e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 rounded accent-emerald cursor-pointer"
          />
          <label
            htmlFor="talent-no-vertical"
            className="text-sm font-semibold text-navy cursor-pointer leading-relaxed"
          >
            Hanya kementerian/lembaga tanpa unit vertikal (tanpa mutasi daerah)
            <span className="block text-xs font-normal text-slate">
              Jika dicentang, instansi dengan kantor wilayah/UPT daerah (seperti
              Kemenkeu, Kemenkumham, BPS, ATR/BPN, Kemenag) otomatis disaring
              keluar.
            </span>
          </label>
        </div>
      </section>

      {/* 10 Pertanyaan Terstruktur */}
      {TALENT_QUESTIONS.map((q, idx) => (
        <fieldset key={q.id} className="editorial-card p-5 sm:p-6">
          <legend className="text-xs font-bold uppercase tracking-wider text-slate">
            Pertanyaan {idx + 1} / {TALENT_QUESTIONS.length} · {q.section}
          </legend>
          <p className="mt-2 text-base font-bold text-navy">{q.prompt}</p>

          <div className="mt-4 space-y-2.5">
            {q.options.map((opt) => {
              const checked = answers[q.id] === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-sm transition-colors ${
                    checked
                      ? "border-emerald bg-emerald-soft/60 font-semibold text-navy"
                      : "border-stone bg-paper/60 text-ink hover:bg-paper"
                  }`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    value={opt.value}
                    checked={checked}
                    onChange={() =>
                      setAnswers((prev) => ({ ...prev, [q.id]: opt.value }))
                    }
                    className="h-4 w-4 shrink-0 accent-emerald"
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-brick/30 bg-brick-soft p-4 text-sm font-semibold text-brick"
        >
          {error}
        </div>
      ) : null}

      <div className="flex flex-col items-center justify-between gap-3 editorial-card p-5 sm:flex-row">
        <p className="text-xs text-slate tabular-score">
          Terjawab {answeredCount} dari {TALENT_QUESTIONS.length} pertanyaan ·
          Data pribadimu tidak pernah dikirim ke AI.
        </p>
        <Button type="submit" variant="accent" size="lg" disabled={submitting}>
          <Compass className="h-4 w-4" aria-hidden="true" />
          {submitting
            ? "Menganalisis kecocokan instansi..."
            : "Lihat Rekomendasi Instansi"}
        </Button>
      </div>
    </form>
  );
}
