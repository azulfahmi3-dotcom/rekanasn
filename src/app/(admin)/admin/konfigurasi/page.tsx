import type { Metadata } from "next";
import { verifyRoleAccess } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";
import { ConfigManagerClient } from "@/components/admin/config-manager-client";

export const metadata: Metadata = {
  title: "Admin · Paket & Konfigurasi",
};

export const dynamic = "force-dynamic";

export default async function AdminConfigPage() {
  const access = await verifyRoleAccess(["ADMIN", "CONTENT_EDITOR"]);
  const isSuperAdmin = access.ok && access.actor.role === "ADMIN";

  const [passingGrades, packages, ministriesCount, triviaCount] =
    await Promise.all([
      prisma.passingGradeConfig.findMany({
        orderBy: [{ year: "desc" }, { formationType: "asc" }],
      }),
      prisma.tryoutPackage.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.ministryProfile.count({ where: { isActive: true } }),
      prisma.dailyTrivia.count({ where: { isActive: true } }),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">
          Konfigurasi Sistem & Konten
        </h1>
        <p className="mt-1 text-sm text-slate">
          Aktif saat ini: {ministriesCount} Profil Instansi · {triviaCount} Trivia
          Harian · {passingGrades.length} Konfigurasi Passing Grade.
        </p>
      </div>

      <ConfigManagerClient
        isSuperAdmin={isSuperAdmin}
        passingGrades={passingGrades}
        packages={packages}
      />
    </div>
  );
}
