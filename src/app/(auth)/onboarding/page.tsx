import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { OnboardingWizard } from "@/components/auth/onboarding-wizard";
import { requireAuth } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = {
  title: "Lengkapi Profil",
};

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const actor = await requireAuth();
  if (actor.onboardingCompleted) {
    redirect("/dashboard");
  }

  const ministries = await prisma.ministryProfile.findMany({
    where: { isActive: true },
    orderBy: [{ hasVerticalUnits: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      shortName: true,
      hasVerticalUnits: true,
    },
  });

  return (
    <div className="min-h-dvh bg-paper">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-lg px-4 py-8 sm:py-12 focus:outline-none"
      >
        <OnboardingWizard
          defaultFullName={actor.name ?? ""}
          userEmail={actor.email}
          ministries={ministries}
        />
      </main>
    </div>
  );
}
