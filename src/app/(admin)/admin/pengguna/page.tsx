import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { verifyRoleAccess } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";
import {
  EDUCATION_LEVEL_OPTIONS,
  INDONESIAN_PROVINCES,
} from "@/lib/constants/indonesia";

export const metadata: Metadata = {
  title: "Admin · Data Pengguna & Export CSV",
};

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    tier?: string;
    province?: string;
    educationLevel?: string;
    marketingOptIn?: string;
  }>;
}) {
  const access = await verifyRoleAccess(["ADMIN"]);
  if (!access.ok) {
    redirect("/admin");
  }

  const params = await searchParams;
  const exportQuery = new URLSearchParams();
  if (params.tier) exportQuery.set("tier", params.tier);
  if (params.province) exportQuery.set("province", params.province);
  if (params.educationLevel)
    exportQuery.set("educationLevel", params.educationLevel);
  if (params.marketingOptIn === "true")
    exportQuery.set("marketingOptIn", "true");

  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      ...(params.tier === "FREE" || params.tier === "PREMIUM_LIFETIME"
        ? { tier: params.tier }
        : {}),
      profile: {
        ...(params.province ? { province: params.province } : {}),
        ...(params.educationLevel
          ? {
              educationLevel: params.educationLevel as
                | "SMA_SMK"
                | "D3"
                | "D4_S1"
                | "S2"
                | "S3",
            }
          : {}),
        ...(params.marketingOptIn === "true" ? { marketingOptIn: true } : {}),
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      email: true,
      tier: true,
      createdAt: true,
      profile: {
        select: {
          fullName: true,
          whatsappNormalized: true,
          province: true,
          educationLevel: true,
          major: true,
          marketingOptIn: true,
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">
            Segmentasi Pengguna & Export CSV
          </h1>
          <p className="mt-1 text-sm text-slate">
            Khusus ADMIN. Setiap aktivitas ekspor CSV tercatat pada AuditLog dan
            menghormati flag persetujuan pemasaran UU PDP.
          </p>
        </div>

        <a
          href={`/api/admin/users/export?${exportQuery.toString()}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-navy px-4 text-xs font-bold text-white hover:bg-navy-hover"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV Terfilter
        </a>
      </div>

      <search className="editorial-card p-4">
        <form
          method="GET"
          action="/admin/pengguna"
          className="grid gap-3 sm:grid-cols-5"
        >
          <div>
            <label htmlFor="u-tier" className="block text-xs font-semibold text-slate mb-1">
              Tier
            </label>
            <select
              id="u-tier"
              name="tier"
              defaultValue={params.tier ?? ""}
              className="w-full min-h-11 rounded-lg border border-stone bg-surface px-3 text-xs"
            >
              <option value="">Semua Tier</option>
              <option value="FREE">Gratis</option>
              <option value="PREMIUM_LIFETIME">Premium 1 Tahun</option>
            </select>
          </div>

          <div>
            <label htmlFor="u-prov" className="block text-xs font-semibold text-slate mb-1">
              Provinsi
            </label>
            <select
              id="u-prov"
              name="province"
              defaultValue={params.province ?? ""}
              className="w-full min-h-11 rounded-lg border border-stone bg-surface px-3 text-xs"
            >
              <option value="">Semua Provinsi</option>
              {INDONESIAN_PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="u-edu" className="block text-xs font-semibold text-slate mb-1">
              Pendidikan
            </label>
            <select
              id="u-edu"
              name="educationLevel"
              defaultValue={params.educationLevel ?? ""}
              className="w-full min-h-11 rounded-lg border border-stone bg-surface px-3 text-xs"
            >
              <option value="">Semua Jenjang</option>
              {EDUCATION_LEVEL_OPTIONS.map((e) => (
                <option key={e.value} value={e.value}>
                  {e.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="u-mkt" className="block text-xs font-semibold text-slate mb-1">
              Opt-in Pemasaran
            </label>
            <select
              id="u-mkt"
              name="marketingOptIn"
              defaultValue={params.marketingOptIn ?? ""}
              className="w-full min-h-11 rounded-lg border border-stone bg-surface px-3 text-xs"
            >
              <option value="">Semua</option>
              <option value="true">Hanya yang Setuju Opt-In</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="min-h-11 w-full rounded-lg bg-emerald px-4 text-xs font-bold text-white hover:bg-emerald-hover cursor-pointer"
            >
              Terapkan Filter
            </button>
          </div>
        </form>
      </search>

      <section className="editorial-card overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-left text-xs">
          <caption className="sr-only">Daftar pengguna RekanASN terfilter</caption>
          <thead>
            <tr className="border-b border-stone bg-paper text-slate uppercase">
              <th scope="col" className="px-4 py-3 font-bold">Nama & Email</th>
              <th scope="col" className="px-4 py-3 font-bold">WhatsApp</th>
              <th scope="col" className="px-4 py-3 font-bold">Provinsi & Jurusan</th>
              <th scope="col" className="px-4 py-3 text-center font-bold">Tier</th>
              <th scope="col" className="px-4 py-3 text-center font-bold">Opt-in WA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone">
            {users.map((u) => (
              <tr key={u.id} className="bg-surface">
                <td className="px-4 py-3">
                  <p className="font-bold text-navy">
                    {u.profile?.fullName ?? "-"}
                  </p>
                  <p className="text-slate">{u.email}</p>
                </td>
                <td className="px-4 py-3 font-mono tabular-score">
                  {u.profile?.whatsappNormalized ?? "-"}
                </td>
                <td className="px-4 py-3">
                  <p className="text-ink">{u.profile?.province ?? "-"}</p>
                  <p className="text-slate">
                    {u.profile?.educationLevel ?? "-"} · {u.profile?.major ?? "-"}
                  </p>
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`rounded px-2 py-0.5 font-bold ${
                      u.tier === "PREMIUM_LIFETIME"
                        ? "bg-emerald-soft text-emerald"
                        : "bg-paper text-slate"
                    }`}
                  >
                    {u.tier === "PREMIUM_LIFETIME" ? "PREMIUM" : "FREE"}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  {u.profile?.marketingOptIn ? "Ya" : "Tidak"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
