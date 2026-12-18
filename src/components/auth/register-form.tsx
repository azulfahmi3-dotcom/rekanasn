"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/form-field";

interface RegisterFormProps {
  hasGoogleOAuth: boolean;
}

export function RegisterForm({ hasGoogleOAuth }: RegisterFormProps) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});

  const nameRef = React.useRef<HTMLInputElement>(null);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  function validatePassword(value: string): string | undefined {
    if (value.length < 8) return "Kata sandi minimal 8 karakter.";
    if (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/\d/.test(value)) {
      return "Gunakan kombinasi huruf besar, huruf kecil, dan angka.";
    }
    return undefined;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors: { name?: string; email?: string; password?: string } = {};
    if (name.trim().length < 2) {
      nextErrors.name = "Nama lengkap minimal 2 karakter.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Masukkan alamat email dengan format nama@email.com.";
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) nextErrors.password = pwdErr;

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        fieldErrors?: Record<string, string[]>;
      };

      if (!response.ok) {
        setFormError(payload.error ?? "Pendaftaran belum berhasil.");
        if (payload.fieldErrors) {
          setFieldErrors({
            name: payload.fieldErrors.name?.[0],
            email: payload.fieldErrors.email?.[0],
            password: payload.fieldErrors.password?.[0],
          });
        }
        setSubmitting(false);
        return;
      }

      // Langsung masuk ke sesi baru lalu arahkan ke Onboarding 2-Langkah
      const signInRes = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        router.push("/masuk");
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } catch {
      setFormError("Koneksi tidak stabil. Coba kirim ulang pendaftaranmu.");
      setSubmitting(false);
    }
  }

  return (
    <div className="editorial-card p-6 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">
          Buat Akun RekanASN
        </h1>
        <p className="mt-1.5 text-sm text-slate">
          Gratis untuk Mini Simulasi SKD, Duel 1v1, Tes Minat Bakat, dan Daily Streak.
        </p>
      </div>

      {hasGoogleOAuth ? (
        <div className="mb-6">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => signIn("google", { callbackUrl: "/onboarding" })}
          >
            Daftar cepat dengan Google
          </Button>
          <div className="my-5 flex items-center gap-3 text-xs text-slate">
            <span className="h-px flex-1 bg-stone" />
            <span>atau daftar dengan email</span>
            <span className="h-px flex-1 bg-stone" />
          </div>
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-brick/30 bg-brick-soft px-4 py-3 text-sm font-medium text-brick"
        >
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <FormField
          id="reg-name"
          label="Nama Lengkap"
          required
          error={fieldErrors.name}
        >
          <Input
            ref={nameRef}
            id="reg-name"
            name="name"
            type="text"
            autoComplete="name"
            enterKeyHint="next"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) {
                setFieldErrors((prev) => ({ ...prev, name: undefined }));
              }
            }}
            onBlur={() => {
              if (name.trim() && name.trim().length < 2) {
                setFieldErrors((prev) => ({
                  ...prev,
                  name: "Nama lengkap minimal 2 karakter.",
                }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "reg-name-error" : undefined}
            placeholder="Contoh: Nadia Pratama"
          />
        </FormField>

        <FormField
          id="reg-email"
          label="Alamat Email"
          hint="Digunakan untuk masuk dan mengirim tautan verifikasi atau reset sandi."
          required
          error={fieldErrors.email}
        >
          <Input
            ref={emailRef}
            id="reg-email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            onBlur={() => {
              if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
                setFieldErrors((prev) => ({
                  ...prev,
                  email: "Masukkan alamat email dengan format nama@email.com.",
                }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "reg-email-hint reg-email-error" : "reg-email-hint"
            }
            placeholder="nama@email.com"
          />
        </FormField>

        <FormField
          id="reg-password"
          label="Kata Sandi Baru"
          hint="Minimal 8 karakter dengan kombinasi huruf besar, huruf kecil, dan angka."
          required
          error={fieldErrors.password}
        >
          <div className="relative">
            <Input
              ref={passwordRef}
              id="reg-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              enterKeyHint="done"
              minLength={8}
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              onBlur={() => {
                if (password) {
                  const err = validatePassword(password);
                  if (err) {
                    setFieldErrors((prev) => ({ ...prev, password: err }));
                  }
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password
                  ? "reg-password-hint reg-password-error"
                  : "reg-password-hint"
              }
              className="pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
              }
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-md text-slate hover:text-navy"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </FormField>

        <Button
          type="submit"
          variant="accent"
          size="lg"
          className="w-full"
          disabled={submitting}
        >
          {submitting ? "Menyiapkan akunmu..." : "Buat Akun Gratis"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-semibold text-navy hover:underline">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
