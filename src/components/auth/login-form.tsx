"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/form-field";

interface LoginFormProps {
  hasGoogleOAuth: boolean;
  callbackUrl?: string;
}

export function LoginForm({
  hasGoogleOAuth,
  callbackUrl = "/dashboard",
}: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<{
    email?: string;
    password?: string;
  }>({});

  const emailRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  function validateEmailOnBlur() {
    if (!email.trim()) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrors((prev) => ({
        ...prev,
        email: "Masukkan alamat email dengan format nama@email.com.",
      }));
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Masukkan alamat email yang valid.";
    }
    if (!password) {
      nextErrors.password = "Kata sandi wajib diisi.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (!result || result.error) {
        setFormError(
          "Email atau kata sandi belum cocok, Rekan. Periksa kembali atau gunakan fitur lupa kata sandi."
        );
        setSubmitting(false);
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setFormError("Koneksi sedang terganggu. Coba beberapa saat lagi.");
      setSubmitting(false);
    }
  }

  return (
    <div className="editorial-card p-6 sm:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">
          Masuk ke RekanASN
        </h1>
        <p className="mt-1.5 text-sm text-slate">
          Lanjutkan progres belajarmu dari perangkat mana pun.
        </p>
      </div>

      {hasGoogleOAuth ? (
        <div className="mb-6">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => signIn("google", { callbackUrl })}
          >
            Lanjutkan dengan Google
          </Button>
          <div className="my-5 flex items-center gap-3 text-xs text-slate">
            <span className="h-px flex-1 bg-stone" />
            <span>atau masuk dengan email</span>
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
          id="login-email"
          label="Alamat Email"
          required
          error={fieldErrors.email}
        >
          <Input
            ref={emailRef}
            id="login-email"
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
            onBlur={validateEmailOnBlur}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            placeholder="nama@email.com"
          />
        </FormField>

        <FormField
          id="login-password"
          label="Kata Sandi"
          required
          error={fieldErrors.password}
        >
          <div className="relative">
            <Input
              ref={passwordRef}
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              enterKeyHint="done"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "login-password-error" : undefined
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

        <div className="flex justify-end">
          <Link
            href="/lupa-sandi"
            className="text-sm font-semibold text-emerald hover:underline"
          >
            Lupa kata sandi?
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={submitting}
        >
          {submitting ? "Memeriksa akun..." : "Masuk"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-semibold text-navy hover:underline">
          Daftar gratis sekarang
        </Link>
      </p>
    </div>
  );
}
