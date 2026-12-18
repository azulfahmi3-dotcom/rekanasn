"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/form-field";

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Masukkan alamat email dengan format nama@email.com.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal mengirim tautan reset.");
      } else {
        setMessage(
          data.message ??
            "Jika email terdaftar, tautan reset kata sandi telah kami kirimkan."
        );
      }
    } catch {
      setError("Koneksi terputus. Coba kirim ulang.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="editorial-card p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-navy">
        Reset Kata Sandi
      </h1>
      <p className="mt-1.5 text-sm text-slate">
        Masukkan email akun RekanASN milikmu untuk menerima tautan pemulihan.
      </p>

      {message ? (
        <div
          role="status"
          className="mt-5 rounded-lg border border-emerald/30 bg-emerald-soft px-4 py-3 text-sm font-medium text-emerald"
        >
          {message}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <FormField
          id="forgot-email"
          label="Alamat Email"
          required
          error={error ?? undefined}
        >
          <Input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={Boolean(error)}
            placeholder="nama@email.com"
          />
        </FormField>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={submitting}
        >
          {submitting ? "Mengirim tautan..." : "Kirim Tautan Reset"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate">
        Ingat kata sandimu?{" "}
        <Link href="/masuk" className="font-semibold text-navy hover:underline">
          Kembali masuk
        </Link>
      </p>
    </div>
  );
}
