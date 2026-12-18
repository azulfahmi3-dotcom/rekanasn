import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { PrivacyControls } from "@/components/pdp/privacy-controls";
import { requireAuth } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = {
  title: "Pengaturan Akun & Privasi (UU PDP)",
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const actor = await requireAuth();
  const profile = await prisma.profile.findUnique({
    where: { userId: actor.id },
    include: { targetMinistry: { select: { name: true } } },
  });

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-3xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Dashboard
          </Link>
          <SignOutButton />
        </div>

        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-navy">
          Pengaturan Akun & Privasi
        </h1>
        <p className="mt-1 text-sm text-slate">
          Ringkasan data profilmu dan kendali penuh atas hak data pribadi sesuai
          UU PDP.
        </p>

        <section className="editorial-card mt-6 p-6">
          <h2 className="text-base font-bold text-navy">Informasi Profil</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate">Nama Lengkap</dt>
              <dd className="font-semibold text-ink">
                {profile?.fullName ?? actor.name ?? "-"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate">Email</dt>
              <dd className="font-semibold text-ink">{actor.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate">WhatsApp (+62)</dt>
              <dd className="font-semibold text-ink tabular-score">
                {profile?.whatsappNormalized ?? "-"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate">Status Tier</dt>
              <dd className="font-semibold text-emerald">
                {actor.tier === "PREMIUM_LIFETIME"
                  ? "Premium 1 Tahun"
                  : "Gratis"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate">Provinsi Domisili</dt>
              <dd className="font-semibold text-ink">{profile?.province ?? "-"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate">Target Instansi</dt>
              <dd className="font-semibold text-ink">
                {profile?.targetMinistry?.name ??
                  profile?.targetMinistryName ??
                  "Belum ditentukan"}
              </dd>
            </div>
          </dl>
        </section>

        <div className="mt-6">
          <PrivacyControls />
        </div>
      </main>
    </div>
  );
}
