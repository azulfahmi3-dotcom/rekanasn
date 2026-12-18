import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = {
  title: "Admin Panel",
};

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalUsers,
    premiumUsers,
    totalQuestions,
    completedAttempts,
    recentImports,
    recentAudits,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.user.count({
      where: { deletedAt: null, tier: "PREMIUM_LIFETIME" },
    }),
    prisma.question.count({ where: { isActive: true } }),
    prisma.attempt.count({
      where: { status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] } },
    }),
    prisma.importJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { uploadedBy: { select: { email: true } } },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { actor: { select: { email: true } } },
    }),
  ]);

  const conversionRate =
    totalUsers > 0 ? ((premiumUsers / totalUsers) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">
          Ringkasan Operasional RekanASN
        </h1>
        <p className="mt-1 text-sm text-slate">
          Pantau metrik pertumbuhan, target bank soal 1.000+, riwayat import, dan
          jejak audit sistem.
        </p>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="editorial-card p-5">
          <dt className="text-xs font-semibold text-slate">Total Pengguna Aktif</dt>
          <dd className="mt-1 text-3xl font-extrabold text-navy tabular-score">
            {totalUsers}
          </dd>
        </div>
        <div className="editorial-card p-5">
          <dt className="text-xs font-semibold text-slate">
            Premium 1 Tahun ({conversionRate}%)
          </dt>
          <dd className="mt-1 text-3xl font-extrabold text-emerald tabular-score">
            {premiumUsers}
          </dd>
        </div>
        <div className="editorial-card p-5">
          <dt className="text-xs font-semibold text-slate">
            Bank Soal Aktif (Target 1.000+)
          </dt>
          <dd className="mt-1 text-3xl font-extrabold text-navy tabular-score">
            {totalQuestions}
          </dd>
        </div>
        <div className="editorial-card p-5">
          <dt className="text-xs font-semibold text-slate">Simulasi CAT Selesai</dt>
          <dd className="mt-1 text-3xl font-extrabold text-navy tabular-score">
            {completedAttempts}
          </dd>
        </div>
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="editorial-card p-5">
          <h2 className="text-base font-bold text-navy">Riwayat Bulk Import</h2>
          {recentImports.length === 0 ? (
            <p className="mt-3 text-sm text-slate">Belum ada riwayat import.</p>
          ) : (
            <ul className="mt-3 divide-y divide-stone text-xs">
              {recentImports.map((job) => (
                <li key={job.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-ink">
                      {job.fileName}{" "}
                      <span className="rounded bg-paper px-1.5 py-0.5 font-mono text-[10px] text-navy">
                        {job.mode}
                      </span>
                    </p>
                    <p className="text-slate">
                      {job.uploadedBy.email} · {job.totalRows} baris · masuk{" "}
                      {job.insertedRows} · duplikat {job.duplicateRows} · error{" "}
                      {job.errorRows}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="editorial-card p-5">
          <h2 className="text-base font-bold text-navy">Audit Log Terbaru</h2>
          {recentAudits.length === 0 ? (
            <p className="mt-3 text-sm text-slate">Belum ada catatan audit.</p>
          ) : (
            <ul className="mt-3 divide-y divide-stone text-xs">
              {recentAudits.map((log) => (
                <li key={log.id} className="py-2.5">
                  <p className="font-mono font-bold text-navy">{log.action}</p>
                  <p className="text-slate">
                    {log.actor?.email ?? "System"} → {log.targetType}{" "}
                    {log.targetId ? `(${log.targetId.slice(0, 8)}...)` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
