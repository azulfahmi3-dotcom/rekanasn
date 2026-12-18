"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-field";

interface PassingGradeItem {
  id: string;
  year: number;
  formationType: string;
  twkMin: number;
  tiuMin: number;
  tkpMin: number;
  totalMin: number;
}

interface PackageItem {
  id: string;
  slug: string;
  title: string;
  type: string;
  isPremium: boolean;
  questionCount: number;
  isPublished: boolean;
}

export function ConfigManagerClient({
  isSuperAdmin,
  passingGrades,
  packages,
}: {
  isSuperAdmin: boolean;
  passingGrades: PassingGradeItem[];
  packages: PackageItem[];
}) {
  const router = useRouter();
  const [pgDrafts, setPgDrafts] = React.useState(passingGrades);
  const [triviaTitle, setTriviaTitle] = React.useState("");
  const [triviaContent, setTriviaContent] = React.useState("");
  const [triviaCategory, setTriviaCategory] = React.useState<"TWK" | "TIU" | "TKP">("TWK");
  const [triviaDate, setTriviaDate] = React.useState("");
  const [triviaSource, setTriviaSource] = React.useState("");
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function postConfig(payload: Record<string, unknown>) {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal menyimpan perubahan.");
      } else {
        setFeedback(data.message ?? "Berhasil disimpan.");
        router.refresh();
      }
    } catch {
      setError("Koneksi bermasalah.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddTrivia(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await postConfig({
      entity: "daily_trivia",
      category: triviaCategory,
      title: triviaTitle,
      content: triviaContent,
      scheduledDate: triviaDate,
      sourceReference: triviaSource,
    });
    setTriviaTitle("");
    setTriviaContent("");
    setTriviaDate("");
    setTriviaSource("");
  }

  return (
    <div className="space-y-6">
      {feedback ? (
        <p
          role="status"
          className="rounded-lg border border-emerald/30 bg-emerald-soft p-3 text-xs font-semibold text-emerald"
        >
          {feedback}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-brick/30 bg-brick-soft p-3 text-xs font-semibold text-brick"
        >
          {error}
        </p>
      ) : null}

      {/* PassingGradeConfig */}
      <section className="editorial-card p-6">
        <h2 className="text-base font-extrabold text-navy">
          Konfigurasi Passing Grade BKN (Dinamis di DB)
        </h2>
        <p className="mt-1 text-xs text-slate">
          Perubahan hanya diizinkan untuk role ADMIN dan dicatat di AuditLog.
        </p>

        <div className="mt-4 space-y-3">
          {pgDrafts.map((pg, idx) => (
            <div
              key={pg.id}
              className="grid gap-3 rounded-xl border border-stone bg-paper p-4 sm:grid-cols-6 sm:items-end"
            >
              <div className="sm:col-span-1">
                <p className="text-xs font-bold text-navy">{pg.formationType}</p>
                <p className="text-[11px] text-slate">Tahun {pg.year}</p>
              </div>
              {(["twkMin", "tiuMin", "tkpMin", "totalMin"] as const).map((field) => (
                <div key={field}>
                  <label className="block text-[11px] font-semibold text-slate mb-1">
                    {field.replace("Min", "").toUpperCase()}
                  </label>
                  <Input
                    type="number"
                    value={pg[field]}
                    disabled={!isSuperAdmin || saving}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPgDrafts((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, [field]: val } : row
                        )
                      );
                    }}
                    className="min-h-10 py-1.5 text-sm tabular-score"
                  />
                </div>
              ))}
              <div>
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  disabled={!isSuperAdmin || saving}
                  onClick={() =>
                    void postConfig({
                      entity: "passing_grade",
                      id: pg.id,
                      twkMin: pg.twkMin,
                      tiuMin: pg.tiuMin,
                      tkpMin: pg.tkpMin,
                      totalMin: pg.totalMin,
                    })
                  }
                >
                  Simpan
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Paket Tryout */}
      <section className="editorial-card p-6">
        <h2 className="text-base font-extrabold text-navy">Paket Tryout</h2>
        <ul className="mt-4 divide-y divide-stone text-sm">
          {packages.map((pkg) => (
            <li
              key={pkg.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <p className="font-bold text-navy">{pkg.title}</p>
                <p className="text-xs text-slate">
                  {pkg.type} · {pkg.questionCount} soal ·{" "}
                  {pkg.isPremium ? "Premium" : "Gratis"}
                </p>
              </div>
              <Button
                variant={pkg.isPublished ? "outline" : "accent"}
                size="sm"
                disabled={saving}
                onClick={() =>
                  void postConfig({
                    entity: "tryout_package_toggle",
                    id: pkg.id,
                    isPublished: !pkg.isPublished,
                  })
                }
              >
                {pkg.isPublished ? "Published (Nonaktifkan)" : "Draft (Publikasikan)"}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      {/* Tambah Daily Trivia */}
      <section className="editorial-card p-6">
        <h2 className="text-base font-extrabold text-navy">
          Tambah Trivia Harian Baru
        </h2>
        <form onSubmit={handleAddTrivia} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="tr-cat" className="block text-xs font-semibold text-slate mb-1">
              Kategori
            </label>
            <Select
              id="tr-cat"
              value={triviaCategory}
              onChange={(e) =>
                setTriviaCategory(e.target.value as "TWK" | "TIU" | "TKP")
              }
            >
              <option value="TWK">TWK</option>
              <option value="TIU">TIU</option>
              <option value="TKP">TKP</option>
            </Select>
          </div>
          <div>
            <label htmlFor="tr-date" className="block text-xs font-semibold text-slate mb-1">
              Jadwal Tanggal WIB (opsional, YYYY-MM-DD)
            </label>
            <Input
              id="tr-date"
              type="text"
              placeholder="2027-01-15"
              value={triviaDate}
              onChange={(e) => setTriviaDate(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="tr-title" className="block text-xs font-semibold text-slate mb-1">
              Judul Trivia
            </label>
            <Input
              id="tr-title"
              type="text"
              required
              value={triviaTitle}
              onChange={(e) => setTriviaTitle(e.target.value)}
              placeholder="Contoh: Hierarki Peraturan Perundang-undangan"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="tr-content" className="block text-xs font-semibold text-slate mb-1">
              Konten Ringkas
            </label>
            <textarea
              id="tr-content"
              rows={3}
              required
              value={triviaContent}
              onChange={(e) => setTriviaContent(e.target.value)}
              className="w-full rounded-lg border border-stone bg-surface p-3 text-sm text-ink focus:border-emerald focus:outline-none"
              placeholder="Tulis penjelasan padat, akurat, dan mudah diingat..."
            />
          </div>
          <div>
            <label htmlFor="tr-src" className="block text-xs font-semibold text-slate mb-1">
              Sumber / Referensi (opsional)
            </label>
            <Input
              id="tr-src"
              type="text"
              value={triviaSource}
              onChange={(e) => setTriviaSource(e.target.value)}
              placeholder="UU No. 12 Tahun 2011"
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="accent" disabled={saving}>
              Simpan Trivia Harian
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
