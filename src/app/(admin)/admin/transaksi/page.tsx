import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { verifyRoleAccess } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";
import { ManualActivationClient } from "@/components/admin/manual-activation-client";

export const metadata: Metadata = {
  title: "Admin · Transaksi & Aktivasi Manual",
};

export const dynamic = "force-dynamic";

export default async function AdminTransactionsPage() {
  const access = await verifyRoleAccess(["ADMIN"]);
  if (!access.ok) {
    redirect("/admin");
  }

  const [transactions, freeUsers] = await Promise.all([
    prisma.transaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        user: { select: { email: true, name: true } },
        activatedByAdmin: { select: { email: true } },
      },
    }),
    prisma.user.findMany({
      where: { deletedAt: null, tier: "FREE" },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, email: true, name: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">
          Manajemen Transaksi & Aktivasi Manual
        </h1>
        <p className="mt-1 text-sm text-slate">
          Khusus ADMIN. Setiap aktivasi manual bersifat atomik dan langsung
          tercatat pada AuditLog.
        </p>
      </div>

      <ManualActivationClient freeUsers={freeUsers} />

      <section className="editorial-card overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <caption className="sr-only">Daftar transaksi pembayaran RekanASN</caption>
          <thead>
            <tr className="border-b border-stone bg-paper text-slate uppercase">
              <th scope="col" className="px-4 py-3 font-bold">Order ID</th>
              <th scope="col" className="px-4 py-3 font-bold">Pengguna</th>
              <th scope="col" className="px-4 py-3 font-bold">Provider / Metode</th>
              <th scope="col" className="px-4 py-3 text-right font-bold">Nominal</th>
              <th scope="col" className="px-4 py-3 text-center font-bold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone">
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate">
                  Belum ada transaksi tercatat.
                </td>
              </tr>
            ) : (
              transactions.map((tx) => (
                <tr key={tx.id} className="bg-surface">
                  <td className="px-4 py-3 font-mono font-bold text-navy">
                    {tx.providerOrderId}
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-ink">{tx.user.email}</span>
                    {tx.adminNote ? (
                      <span className="block text-[11px] text-slate">
                        Manual oleh {tx.activatedByAdmin?.email}: {tx.adminNote}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-slate">
                    {tx.provider} · {tx.paymentMethod ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-ink tabular-score">
                    Rp{tx.amountIdr.toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3 text-center">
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
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
