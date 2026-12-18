import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { getCurrentActor } from "@/server/auth/guards";

/**
 * Ekspor data pribadi sesuai hak subjek data pada UU No. 27 Tahun 2022 (UU PDP).
 */
export async function GET(request: Request) {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  const [userData, attempts, talentResults, streak, transactions] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: actor.id },
        select: {
          id: true,
          email: true,
          name: true,
          tier: true,
          premiumActivatedAt: true,
          createdAt: true,
          profile: {
            select: {
              fullName: true,
              displayName: true,
              isAnonymousOnBoard: true,
              whatsappNormalized: true,
              educationLevel: true,
              major: true,
              province: true,
              targetMinistryName: true,
              pdpConsentGiven: true,
              pdpConsentAt: true,
              marketingOptIn: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      }),
      prisma.attempt.findMany({
        where: { userId: actor.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          startedAt: true,
          submittedAt: true,
          twkScore: true,
          tiuScore: true,
          tkpScore: true,
          totalScore: true,
          isPassed: true,
          package: { select: { title: true, type: true } },
        },
      }),
      prisma.talentTestResult.findMany({
        where: { userId: actor.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          noVerticalUnitsOnly: true,
          recommendedMinistriesJson: true,
          narrativeSource: true,
          createdAt: true,
        },
      }),
      prisma.dailyStreak.findUnique({
        where: { userId: actor.id },
        select: {
          currentStreak: true,
          longestStreak: true,
          lastCompletedDate: true,
        },
      }),
      prisma.transaction.findMany({
        where: { userId: actor.id },
        orderBy: { createdAt: "desc" },
        select: {
          providerOrderId: true,
          amountIdr: true,
          status: true,
          paymentMethod: true,
          paidAt: true,
          createdAt: true,
        },
      }),
    ]);

  await prisma.auditLog.create({
    data: {
      actorId: actor.id,
      action: "PDP_DATA_EXPORT",
      targetType: "User",
      targetId: actor.id,
      ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
    },
  });

  const payload = {
    exportedAt: new Date().toISOString(),
    legalBasis: "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)",
    account: userData,
    tryoutAttempts: attempts,
    talentTestResults: talentResults,
    dailyStreak: streak,
    transactions,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="rekanasn-data-pribadi-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
