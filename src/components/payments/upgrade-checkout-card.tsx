"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CreditCard, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export function UpgradeCheckoutCard({
  isPremium,
  snapScriptUrl,
  midtransClientKey,
}: {
  isPremium: boolean;
  snapScriptUrl: string;
  midtransClientKey: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Muat script Midtrans Snap secara lazy hanya saat halaman upgrade dibuka
  React.useEffect(() => {
    if (isPremium || !midtransClientKey) return;
    if (document.getElementById("midtrans-snap-script")) return;

    const script = document.createElement("script");
    script.id = "midtrans-snap-script";
    script.src = snapScriptUrl;
    script.setAttribute("data-client-key", midtransClientKey);
    script.async = true;
    document.body.appendChild(script);
  }, [isPremium, midtransClientKey, snapScriptUrl]);

  async function handleCheckout() {
    setLoading(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/payments/checkout", { method: "POST" });
      const data = (await res.json()) as {
        snapToken?: string;
        redirectUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.snapToken) {
        setError(data.error ?? "Gagal memulai pembayaran.");
        setLoading(false);
        return;
      }

      if (window.snap?.pay) {
        window.snap.pay(data.snapToken, {
          onSuccess: () => {
            setStatusMessage(
              "Pembayaran diterima! Sedang memverifikasi status Premium..."
            );
            router.refresh();
          },
          onPending: () => {
            setStatusMessage(
              "Menunggu penyelesaian pembayaranmu. Begitu terkonfirmasi, akses Premium aktif otomatis."
            );
          },
          onError: () => {
            setError("Pembayaran tidak berhasil. Kamu bisa mencoba metode lain.");
          },
          onClose: () => {
            setLoading(false);
          },
        });
      } else if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      }
    } catch {
      setError("Koneksi bermasalah saat menghubungi gerbang pembayaran.");
      setLoading(false);
    }
  }

  if (isPremium) {
    return (
      <div className="editorial-card border-emerald/40 bg-emerald-soft/40 p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald">
          Status Aktif
        </p>
        <h2 className="mt-1 text-xl font-extrabold text-navy">
          Akun Premium 1 Tahun kamu sudah aktif, Rekan!
        </h2>
        <p className="mt-2 text-sm text-slate">
          Seluruh Full Tryout 110 soal, Bank Soal 1.000+, Rapor Diagnostik Penuh,
          dan Tautan Grup Komunitas sudah terbuka selama masa aktif 1 tahun.
        </p>
      </div>
    );
  }

  return (
    <div className="editorial-card p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-stone pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-emerald">
            Akses Penuh 1 Tahun · Tanpa Perpanjangan Otomatis
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-navy">
            Premium 1 Tahun
          </h2>
        </div>
        <div className="text-right">
          <p className="text-3xl font-extrabold text-navy tabular-score">
            Rp20.000
          </p>
          <p className="text-xs text-slate">Sekali bayar untuk 1 tahun</p>
        </div>
      </div>

      <ul className="mt-5 space-y-2.5 text-sm text-ink">
        <li>• Full Tryout SKD standar BKN (110 soal, 100 menit) tanpa batas</li>
        <li>• Bank Soal 1.000+ beserta pembahasan terstruktur per sub-materi</li>
        <li>• Rapor Evaluasi Progres penuh + paket drill otomatis 3 kelemahan terbesar</li>
        <li>• Akses Grup Komunitas Eksklusif Pejuang CPNS (Telegram & WhatsApp)</li>
      </ul>

      {statusMessage ? (
        <p
          role="status"
          className="mt-5 rounded-lg border border-emerald/30 bg-emerald-soft p-3.5 text-xs font-semibold text-emerald"
        >
          {statusMessage}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-brick/30 bg-brick-soft p-3.5 text-xs font-semibold text-brick"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-6">
        <Button
          variant="accent"
          size="lg"
          className="w-full"
          onClick={() => void handleCheckout()}
          disabled={loading}
        >
          <CreditCard className="h-4 w-4" aria-hidden="true" />
          {loading
            ? "Menyiapkan pembayaran..."
            : "Bayar Rp20.000 (QRIS / VA / E-Wallet)"}
        </Button>
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate">
        <ShieldCheck className="h-4 w-4 text-emerald" aria-hidden="true" />
        Diproses aman oleh Midtrans · Aktivasi otomatis via webhook terverifikasi
      </p>
    </div>
  );
}
