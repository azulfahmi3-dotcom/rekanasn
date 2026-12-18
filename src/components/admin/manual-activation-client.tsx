"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-field";

interface FreeUserItem {
  id: string;
  email: string;
  name: string | null;
}

export function ManualActivationClient({
  freeUsers,
}: {
  freeUsers: FreeUserItem[];
}) {
  const router = useRouter();
  const [userId, setUserId] = React.useState(freeUsers[0]?.id ?? "");
  const [adminNote, setAdminNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleActivate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/transactions/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, adminNote }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Aktivasi manual gagal.");
      } else {
        setMessage(data.message ?? "Aktivasi manual berhasil.");
        setAdminNote("");
        router.refresh();
      }
    } catch {
      setError("Koneksi terputus.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="editorial-card p-6">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald">
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        Aktivasi Manual Premium 1 Tahun (Tercatat di AuditLog)
      </div>

      {freeUsers.length === 0 ? (
        <p className="mt-3 text-sm text-slate">
          Tidak ada akun tier FREE yang menunggu aktivasi manual.
        </p>
      ) : (
        <form onSubmit={handleActivate} className="mt-4 grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label htmlFor="act-user" className="block text-xs font-semibold text-slate mb-1">
              Pilih Pengguna (Tier FREE)
            </label>
            <Select
              id="act-user"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              required
            >
              {freeUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email} ({u.name ?? "Tanpa nama"})
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:col-span-5">
            <label htmlFor="act-note" className="block text-xs font-semibold text-slate mb-1">
              Catatan Bukti Transfer / Alasan Audit (Wajib)
            </label>
            <Input
              id="act-note"
              type="text"
              required
              minLength={5}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Mis. Transfer QRIS manual diverifikasi via WA"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <Button
              type="submit"
              variant="accent"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? "Proses..." : "Aktifkan"}
            </Button>
          </div>
        </form>
      )}

      {message ? (
        <p role="status" className="mt-4 text-xs font-semibold text-emerald">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-4 text-xs font-semibold text-brick">
          {error}
        </p>
      ) : null}
    </section>
  );
}
