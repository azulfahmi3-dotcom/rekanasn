import type { Metadata } from "next";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi",
};

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-dvh bg-paper">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-md px-4 py-10 sm:py-14 focus:outline-none"
      >
        <ForgotPasswordForm />
      </main>
    </div>
  );
}
