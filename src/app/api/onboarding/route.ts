import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { getCurrentActor } from "@/server/auth/guards";
import { completeOnboardingSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json(
        { error: "Sesi berakhir. Silakan masuk kembali." },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = completeOnboardingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Periksa kembali data profil yang kamu isi, Rekan.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const targetMinistryId = data.targetMinistryId || null;

    if (targetMinistryId) {
      const exists = await prisma.ministryProfile.findUnique({
        where: { id: targetMinistryId },
        select: { id: true },
      });
      if (!exists) {
        return NextResponse.json(
          { error: "Instansi target yang dipilih tidak ditemukan." },
          { status: 400 }
        );
      }
    }

    const now = new Date();
    const displayName =
      data.displayName?.trim() || data.fullName.split(/\s+/)[0] || data.fullName;

    const profile = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: actor.id },
        data: { name: data.fullName },
      });

      return tx.profile.upsert({
        where: { userId: actor.id },
        update: {
          fullName: data.fullName,
          displayName,
          isAnonymousOnBoard: data.isAnonymousOnBoard,
          whatsappNormalized: data.whatsappRaw,
          educationLevel: data.educationLevel,
          major: data.major,
          province: data.province,
          targetMinistryId,
          targetMinistryName: data.targetMinistryName || null,
          pdpConsentGiven: true,
          pdpConsentAt: now,
          marketingOptIn: data.marketingOptIn,
          onboardingCompleted: true,
        },
        create: {
          userId: actor.id,
          fullName: data.fullName,
          displayName,
          isAnonymousOnBoard: data.isAnonymousOnBoard,
          whatsappNormalized: data.whatsappRaw,
          educationLevel: data.educationLevel,
          major: data.major,
          province: data.province,
          targetMinistryId,
          targetMinistryName: data.targetMinistryName || null,
          pdpConsentGiven: true,
          pdpConsentAt: now,
          marketingOptIn: data.marketingOptIn,
          onboardingCompleted: true,
        },
      });
    });

    return NextResponse.json({
      message: "Profil siap. Selamat berjuang, Rekan!",
      profile: {
        id: profile.id,
        fullName: profile.fullName,
        whatsappNormalized: profile.whatsappNormalized,
        onboardingCompleted: profile.onboardingCompleted,
      },
    });
  } catch (error) {
    console.error("[POST /api/onboarding]", error);
    return NextResponse.json(
      { error: "Gagal menyimpan profil. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
