"use client";

import * as React from "react";
import { signOut } from "next-auth/react";
import { Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-field";

export function PrivacyControls() {
  const [confirmText, setConfirmText] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  async function handleDeleteAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (confirmText !== "HAPUS AKUN SAYA") {
      setError('Ketik persis "HAPUS AKUN SAYA" untuk mengonfirmasi.');
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch("/api/pdp/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmationText: confirmText }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal menghapus akun.");
        setDeleting(false);
        return;
      }

      await signOut({ callbackUrl: "/" });
    } catch {
      setError("Koneksi terputus. Coba lagi.");
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="editorial-card p-6">
        <h2 className="text-lg font-bold text-navy">
          Ekspor Data Pribadi (UU PDP)
        </h2>
        <p className="mt-1.5 text-sm text-slate leading-relaxed">
          Unduh salinan lengkap data profil, riwayat skor tryout, hasil tes minat
          bakat, streak harian, dan catatan transaksimu dalam format JSON.
        </p>
        <div className="mt-4">
          <a
            href="/api/pdp/export"
            className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-stone bg-paper px-4 text-sm font-semibold text-navy hover:bg-stone/40"
          >
            <Download className="h-4 w-4 text-emerald" aria-hidden="true" />
            Unduh Data Pribadi (JSON)
          </a>
        </div>
      </section>

      <section className="editorial-card border-brick/30 p-6">
        <h2 className="text-lg font-bold text-brick">Hapus Akun Permanen</h2>
        <p className="mt-1.5 text-sm text-slate leading-relaxed">
          Menghapus akun akan menghapus permanen profil, nomor WhatsApp, sesi
          login, dan hasil tes minat bakat sesuai hak penghapusan data UU PDP.
          Tindakan ini tidak dapat dibatalkan.
        </p>
        <div className="mt-4">
          <Button
            variant="danger"
            onClick={() => dialogRef.current?.showModal()}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Hapus Akun Saya
          </Button>
        </div>

        {/* Native <dialog> sesuai Modern Web Guidance (top-layer + inert otomatis) */}
        <dialog
          ref={dialogRef}
          aria-labelledby="delete-dialog-title"
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-stone bg-surface p-6 text-ink backdrop:bg-navy/50"
        >
          <h3 id="delete-dialog-title" className="text-lg font-bold text-brick">
            Konfirmasi Penghapusan Akun
          </h3>
          <p className="mt-2 text-sm text-slate leading-relaxed">
            Untuk memastikan ini keputusanmu, ketik{" "}
            <strong className="font-mono text-ink">HAPUS AKUN SAYA</strong> di
            bawah ini.
          </p>

          <form onSubmit={handleDeleteAccount} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="confirm-delete-input"
                className="sr-only"
              >
                Ketik HAPUS AKUN SAYA
              </label>
              <Input
                id="confirm-delete-input"
                type="text"
                value={confirmText}
                onChange={(e) => {
                  setConfirmText(e.target.value);
                  setError(null);
                }}
                placeholder="HAPUS AKUN SAYA"
                autoComplete="off"
                required
              />
              {error ? (
                <p role="alert" className="mt-1.5 text-xs font-medium text-brick">
                  ! {error}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  dialogRef.current?.close();
                  setConfirmText("");
                  setError(null);
                }}
                disabled={deleting}
              >
                Batal
              </Button>
              <Button type="submit" variant="danger" disabled={deleting}>
                {deleting ? "Menghapus..." : "Hapus Permanen"}
              </Button>
            </div>
          </form>
        </dialog>
      </section>
    </div>
  );
}
