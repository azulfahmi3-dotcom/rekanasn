import { cache } from "react";
import { redirect } from "next/navigation";
import type { SubscriptionTier, UserRole } from "@prisma/client";
import { auth } from "./auth";
import { prisma } from "@/server/db/prisma";
import { hasAllowedRole, isPremiumTier } from "./policies";

export { hasAllowedRole, isPremiumTier };

export interface AuthenticatedActor {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  tier: SubscriptionTier;
  onboardingCompleted: boolean;
}

/**
 * Mengambil state user paling akurat langsung dari DB (di-deduplikasi per request dengan React.cache).
 * Menjamin perubahan tier (mis. setelah webhook Midtrans) atau pencabutan role langsung efektif
 * tanpa menunggu JWT kedaluwarsa.
 */
export const getCurrentActor = cache(
  async (): Promise<AuthenticatedActor | null> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return null;

    const dbUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        tier: true,
        deletedAt: true,
        profile: {
          select: { onboardingCompleted: true },
        },
      },
    });

    if (!dbUser || dbUser.deletedAt !== null) {
      return null;
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
      tier: dbUser.tier,
      onboardingCompleted: dbUser.profile?.onboardingCompleted ?? false,
    };
  }
);

export async function requireAuth(): Promise<AuthenticatedActor> {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/masuk");
  }
  return actor;
}

export async function requireOnboardedUser(): Promise<AuthenticatedActor> {
  const actor = await requireAuth();
  if (!actor.onboardingCompleted) {
    redirect("/onboarding");
  }
  return actor;
}

/**
 * Otorisasi Premium di sisi server untuk Route Handler / Server Action.
 * Mengembalikan actor jika PREMIUM_LIFETIME, atau null jika ditolak.
 */
export async function verifyPremiumAccess(): Promise<
  | { ok: true; actor: AuthenticatedActor }
  | { ok: false; status: 401 | 403; message: string }
> {
  const actor = await getCurrentActor();
  if (!actor) {
    return { ok: false, status: 401, message: "Silakan masuk terlebih dahulu." };
  }
  if (!isPremiumTier(actor.tier)) {
    return {
      ok: false,
      status: 403,
      message:
        "Fitur ini khusus akun Premium 1 Tahun (Rp20.000 untuk 1 tahun).",
    };
  }
  return { ok: true, actor };
}

/**
 * Otorisasi RBAC di sisi server untuk Admin Panel & API Admin.
 */
export async function verifyRoleAccess(
  allowedRoles: readonly UserRole[]
): Promise<
  | { ok: true; actor: AuthenticatedActor }
  | { ok: false; status: 401 | 403; message: string }
> {
  const actor = await getCurrentActor();
  if (!actor) {
    return { ok: false, status: 401, message: "Silakan masuk terlebih dahulu." };
  }
  if (!hasAllowedRole(actor.role, allowedRoles)) {
    return {
      ok: false,
      status: 403,
      message: "Anda tidak memiliki izin untuk mengakses sumber daya ini.",
    };
  }
  return { ok: true, actor };
}

/**
 * Tautan Grup Komunitas Eksklusif (Telegram/WhatsApp).
 * WAJIB server-only: tidak pernah disimpan di NEXT_PUBLIC_* dan tidak pernah
 * dikembalikan kepada pengguna non-premium.
 */
export async function getServerOnlyCommunityLinks(): Promise<{
  telegramUrl: string | null;
  whatsappUrl: string | null;
} | null> {
  const check = await verifyPremiumAccess();
  if (!check.ok) {
    return null;
  }

  return {
    telegramUrl: process.env.COMMUNITY_TELEGRAM_URL ?? null,
    whatsappUrl: process.env.COMMUNITY_WHATSAPP_URL ?? null,
  };
}
