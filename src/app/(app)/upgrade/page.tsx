import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { UpgradeCheckoutCard } from "@/components/payments/upgrade-checkout-card";
import { isPremiumTier, requireOnboardedUser } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = {
  title: "Upgrade Premium 1 Tahun Rp20.000",
};

export const dynamic = "force-dynamic";

export default async function UpgradePage() {
  const actor = await requireOnboardedUser();
  const isPremium = isPremiumTier(actor.tier);

  const transactions = await prisma.transaction.findMany({
    where: { userId: actor.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      providerOrderId: true,
      amountIdr: true,
      status: true,
      paymentMethod: true,
      createdAt: true,
    },
  });

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-2xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Dashboard
        </Link>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-navy">
          Upgrade ke Premium 1 Tahun
        </h1>
        <p className="mt-1 text-sm text-slate">
          Investasi Rp20.000 untuk akses penuh 1 tahun persiapan SKD CPNS yang
          terarah hingga hari ujian.
        </p>

        <div className="mt-6">
          <UpgradeCheckoutCard
            isPremium={isPremium}
            snapScriptUrl={
              process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL ??
              "https://app.sandbox.midtrans.com/snap/snap.js"
            }
            midtransClientKey={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? ""}
          />
        </div>

        {transactions.length > 0 ? (
          <section className="editorial-card mt-6 p-5">
            <h2 className="text-sm font-bold text-navy">Riwayat Transaksi</h2>
            <ul className="mt-3 divide-y divide-stone text-xs">
              {transactions.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <p className="font-mono font-semibold text-ink">
                      {tx.providerOrderId}
                    </p>
                    <p className="text-slate">
                      {tx.paymentMethod ?? "Midtrans Snap"} · Rp
                      {tx.amountIdr.toLocaleString("id-ID")}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 font-bold ${
                      tx.status === "SETTLEMENT"
                        ? "bg-emerald-soft text-emerald"
                        : tx.status === "PENDING"
                          ? "bg-amber-soft text-amber"
                          : "bg-brick-soft text-brick"
                    }`}
                  >
                    {tx.status}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}
