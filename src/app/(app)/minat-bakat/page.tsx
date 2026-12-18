import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { TalentTestWizard } from "@/components/talent/talent-test-wizard";
import { requireOnboardedUser } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";
import type { RecommendedMinistry } from "@/lib/scoring/talent";

export const metadata: Metadata = {
  title: "Tes Minat Bakat & Rekomendasi Instansi",
};

export const dynamic = "force-dynamic";

export default async function TalentTestPage() {
  const actor = await requireOnboardedUser();

  const [profile, latestResult] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId: actor.id },
      select: { major: true },
    }),
    prisma.talentTestResult.findFirst({
      where: { userId: actor.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const initialResult = latestResult
    ? {
        resultId: latestResult.id,
        noVerticalUnitsOnly: latestResult.noVerticalUnitsOnly,
        recommendations:
          (latestResult.recommendedMinistriesJson as unknown as RecommendedMinistry[]) ??
          [],
        narrative: latestResult.aiNarrative ?? "",
        narrativeSource: latestResult.narrativeSource,
      }
    : null;

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-4xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Dashboard
        </Link>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
          Tes Minat Bakat & Rekomendasi Instansi
        </h1>
        <p className="mt-1.5 text-sm text-slate">
          Pemetaan objektif berdasarkan latar jurusan, gaya kerja, prioritas
          karier, serta opsi filter khusus instansi pusat tanpa mutasi daerah.
        </p>

        <div className="mt-6">
          <TalentTestWizard
            defaultMajor={profile?.major ?? ""}
            initialResult={initialResult}
          />
        </div>
      </main>
    </div>
  );
}
