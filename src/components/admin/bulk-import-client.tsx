"use client";

import * as React from "react";
import { Download, FileUp, Play, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BulkImportSummary } from "@/server/services/import.service";

export function BulkImportClient() {
  const [file, setFile] = React.useState<File | null>(null);
  const [busyMode, setBusyMode] = React.useState<"DRY_RUN" | "COMMIT" | null>(null);
  const [result, setResult] = React.useState<BulkImportSummary | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function runImport(mode: "DRY_RUN" | "COMMIT") {
    if (!file) {
      setError("Pilih berkas .csv atau .json terlebih dahulu.");
      return;
    }

    setError(null);
    setBusyMode(mode);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mode", mode);

      const res = await fetch("/api/admin/import", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as BulkImportSummary & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal memproses berkas import.");
        setBusyMode(null);
        return;
      }

      setResult(data);
    } catch {
      setError("Koneksi terputus saat mengunggah berkas.");
    } finally {
      setBusyMode(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="editorial-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-navy">
              Unggah Bank Soal (CSV / JSON — 1.000+ Soal)
            </h2>
            <p className="mt-1 text-xs text-slate">
              Validasi Zod per baris, deteksi duplikat otomatis via SHA-256
              contentHash, dan batch insert 200 soal/chunk.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="/api/admin/import/template?format=csv"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-stone bg-paper px-3 text-xs font-bold text-navy hover:bg-stone/40"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Template CSV
            </a>
            <a
              href="/api/admin/import/template?format=json"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-stone bg-paper px-3 text-xs font-bold text-navy hover:bg-stone/40"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Template JSON
            </a>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="bulk-import-file"
              className="block text-sm font-semibold text-ink mb-2"
            >
              Pilih Berkas Soal (.csv atau .json, maks 10 MB)
            </label>
            <input
              id="bulk-import-file"
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setResult(null);
                setError(null);
              }}
              className="block w-full rounded-lg border border-stone bg-paper p-3 text-sm text-ink file:mr-4 file:rounded-md file:border-0 file:bg-navy file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white"
            />
          </div>

          {error ? (
            <p role="alert" className="rounded-lg bg-brick-soft p-3 text-xs font-semibold text-brick">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => void runImport("DRY_RUN")}
              disabled={!file || busyMode !== null}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {busyMode === "DRY_RUN"
                ? "Menjalankan Dry-Run..."
                : "1. Dry-Run Preview (Tanpa Simpan)"}
            </Button>

            <Button
              variant="accent"
              onClick={() => void runImport("COMMIT")}
              disabled={!file || busyMode !== null}
            >
              <FileUp className="h-4 w-4" aria-hidden="true" />
              {busyMode === "COMMIT"
                ? "Menyimpan Batch..."
                : "2. Commit & Masukkan ke Database"}
            </Button>
          </div>
        </div>
      </section>

      {result ? (
        <section className="editorial-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-navy">
              Hasil {result.mode === "DRY_RUN" ? "Dry-Run Preview" : "Commit Import"} ({result.format})
            </h3>
            <span className="rounded bg-paper px-2.5 py-1 font-mono text-xs text-slate">
              Job: {result.importJobId.slice(0, 8)}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5 text-center">
            <div className="rounded-lg border border-stone bg-paper p-3">
              <dt className="text-[11px] text-slate">Total Baris</dt>
              <dd className="text-xl font-extrabold text-navy tabular-score">
                {result.totalRows}
              </dd>
            </div>
            <div className="rounded-lg border border-stone bg-paper p-3">
              <dt className="text-[11px] text-slate">Valid & Unik</dt>
              <dd className="text-xl font-extrabold text-emerald tabular-score">
                {result.validRows}
              </dd>
            </div>
            <div className="rounded-lg border border-stone bg-paper p-3">
              <dt className="text-[11px] text-slate">Tersimpan</dt>
              <dd className="text-xl font-extrabold text-emerald tabular-score">
                {result.insertedRows}
              </dd>
            </div>
            <div className="rounded-lg border border-stone bg-paper p-3">
              <dt className="text-[11px] text-slate">Duplikat</dt>
              <dd className="text-xl font-extrabold text-amber tabular-score">
                {result.duplicateRows}
              </dd>
            </div>
            <div className="rounded-lg border border-stone bg-paper p-3">
              <dt className="text-[11px] text-slate">Error</dt>
              <dd className="text-xl font-extrabold text-brick tabular-score">
                {result.errorRows}
              </dd>
            </div>
          </dl>

          {result.errors.length > 0 ? (
            <div className="rounded-xl border border-brick/30 bg-brick-soft/50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-brick">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Laporan Error per Baris (Maks 100 pertama)
              </p>
              <ul className="mt-2 max-h-60 overflow-y-auto space-y-1 text-xs text-ink">
                {result.errors.map((err, i) => (
                  <li key={`${err.row}-${err.field}-${i}`}>
                    <strong className="font-mono text-brick">Baris {err.row}</strong>{" "}
                    [{err.field}]: {err.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {result.preview.length > 0 ? (
            <div>
              <p className="text-xs font-bold uppercase text-slate">
                Pratinjau 5 Soal Valid Pertama
              </p>
              <ul className="mt-2 space-y-2 text-xs">
                {result.preview.map((item) => (
                  <li
                    key={item.row}
                    className="rounded-lg border border-stone bg-paper p-3"
                  >
                    <p className="font-bold text-navy">
                      Baris {item.row} · {item.category} ({item.subTopicSlug})
                      {item.correctOption ? ` · Kunci: ${item.correctOption}` : " · Bobot TKP 1–5"}
                    </p>
                    <p className="mt-1 text-slate line-clamp-2">{item.stem}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
