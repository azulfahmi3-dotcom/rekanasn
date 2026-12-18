"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Swords, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-field";

export function DuelLobbyClient() {
  const router = useRouter();
  const [creatingCount, setCreatingCount] = React.useState<10 | 20 | null>(null);
  const [joinCode, setJoinCode] = React.useState("");
  const [joining, setJoining] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleCreate(count: 10 | 20) {
    setError(null);
    setCreatingCount(count);
    try {
      const res = await fetch("/api/duel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionCount: count }),
      });
      const data = (await res.json()) as { roomCode?: string; error?: string };
      if (!res.ok || !data.roomCode) {
        setError(data.error ?? "Gagal membuat room duel.");
        setCreatingCount(null);
        return;
      }
      router.push(`/duel/${data.roomCode}`);
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
      setCreatingCount(null);
    }
  }

  async function handleJoin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) {
      setError("Masukkan Room Code duel dari temanmu (contoh: RKN-7X9KP).");
      return;
    }

    setJoining(true);
    router.push(`/duel/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="editorial-card p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald">
          <Swords className="h-4 w-4" aria-hidden="true" />
          Buat Tantangan Baru
        </div>
        <h2 className="mt-2 text-lg font-extrabold text-navy">
          Kerjakan Duluan, Lalu Kirim ke WhatsApp
        </h2>
        <p className="mt-1.5 text-sm text-slate">
          Kamu mengerjakan 10 atau 20 soal acak lebih dulu, lalu kirim Room Code
          ke temanmu. Lawan punya 24 jam mengerjakan set soal yang persis sama.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button
            variant="accent"
            onClick={() => void handleCreate(10)}
            disabled={creatingCount !== null}
          >
            {creatingCount === 10 ? "Menyiapkan..." : "Duel 10 Soal (10m)"}
          </Button>
          <Button
            variant="primary"
            onClick={() => void handleCreate(20)}
            disabled={creatingCount !== null}
          >
            {creatingCount === 20 ? "Menyiapkan..." : "Duel 20 Soal (20m)"}
          </Button>
        </div>
      </section>

      <section className="editorial-card p-6">
        <h2 className="text-lg font-extrabold text-navy">
          Punya Room Code dari Teman?
        </h2>
        <p className="mt-1.5 text-sm text-slate">
          Masukkan kode ruangan (contoh: <code className="font-mono font-bold">RKN-7X9KP</code>)
          untuk menerima tantangan duel 1v1.
        </p>

        <form onSubmit={handleJoin} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label htmlFor="duel-room-code" className="sr-only">
            Masukkan Room Code
          </label>
          <Input
            id="duel-room-code"
            type="text"
            value={joinCode}
            onChange={(e) => {
              setJoinCode(e.target.value.toUpperCase());
              if (error) setError(null);
            }}
            placeholder="RKN-XXXXX"
            spellCheck={false}
            autoCapitalize="characters"
            className="font-mono uppercase"
          />
          <Button type="submit" variant="outline" disabled={joining}>
            Buka Room
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      </section>

      {error ? (
        <div
          role="alert"
          className="md:col-span-2 rounded-lg border border-brick/30 bg-brick-soft px-4 py-3 text-sm font-medium text-brick"
        >
          {error}
        </div>
      ) : null}
    </div>
  );
}
