import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { RegisterForm } from "@/components/auth/register-form";
import { getCurrentActor } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Daftar Akun Gratis",
};

export default async function RegisterPage() {
  const actor = await getCurrentActor();
  if (actor) {
    redirect(actor.onboardingCompleted ? "/dashboard" : "/onboarding");
  }

  const hasGoogleOAuth = Boolean(
    process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
  );

  return (
    <div className="min-h-dvh bg-paper">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-md px-4 py-10 sm:py-14 focus:outline-none"
      >
        <RegisterForm hasGoogleOAuth={hasGoogleOAuth} />
      </main>
    </div>
  );
}
