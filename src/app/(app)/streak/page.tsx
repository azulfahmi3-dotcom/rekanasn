import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { DailyStreakClient } from "@/components/streak/daily-streak-client";
import { requireOnboardedUser } from "@/server/auth/guards";
import { getDailyStreakDashboardData } from "@/server/services/streak.service";

export const metadata: Metadata = {
  title: "Daily Streak & Trivia Harian",
};

export const dynamic = "force-dynamic";

export default async function StreakPage() {
  const actor = await requireOnboardedUser();
  const data = await getDailyStreakDashboardData(actor.id);

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Dashboard
        </Link>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
          Daily Streak & Trivia Harian
        </h1>
        <p className="mt-1.5 text-sm text-slate">
          Konsistensi kecil setiap hari mengalahkan sistem kebut semalam. Reset
          harian setiap 00:00 WIB.
        </p>

        <div className="mt-6">
          <DailyStreakClient
            userId={actor.id}
            todayWib={data.todayWib}
            completedToday={data.completedToday}
            todayResult={data.todayResult}
            streak={data.streak}
            questions={data.questions}
            top10Weekly={data.top10Weekly}
            trivia={data.trivia}
          />
        </div>
      </main>
    </div>
  );
}
