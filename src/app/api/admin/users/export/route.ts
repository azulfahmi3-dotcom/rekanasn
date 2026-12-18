import { NextResponse } from "next/server";
import type { EducationLevel, SubscriptionTier } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { verifyRoleAccess } from "@/server/auth/guards";
import { sanitizeCsvCell } from "@/lib/validators/bulk-import";

/**
 * Export Data User CSV terfilter — KHUSUS ROLE ADMIN (UU PDP & AuditLog).
 */
export async function GET(request: Request) {
  const access = await verifyRoleAccess(["ADMIN"]);
  if (!access.ok) {
    return NextResponse.json(
      { error: access.message },
      { status: access.status }
    );
  }

  const url = new URL(request.url);
  const tierParam = url.searchParams.get("tier");
  const provinceParam = url.searchParams.get("province")?.trim() || undefined;
  const eduParam = url.searchParams.get("educationLevel");
  const marketingOnly = url.searchParams.get("marketingOptIn") === "true";

  const tier: SubscriptionTier | undefined =
    tierParam === "FREE" || tierParam === "PREMIUM_LIFETIME"
      ? tierParam
      : undefined;

  const educationLevel: EducationLevel | undefined =
    eduParam === "SMA_SMK" ||
    eduParam === "D3" ||
    eduParam === "D4_S1" ||
    eduParam === "S2" ||
    eduParam === "S3"
      ? eduParam
      : undefined;

  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      ...(tier ? { tier } : {}),
      profile: {
        ...(provinceParam ? { province: provinceParam } : {}),
        ...(educationLevel ? { educationLevel } : {}),
        ...(marketingOnly ? { marketingOptIn: true } : {}),
      },
    },
    orderBy: { createdAt: "desc" },
    take: 10_000,
    select: {
      id: true,
      email: true,
      tier: true,
      createdAt: true,
      profile: {
        select: {
          fullName: true,
          whatsappNormalized: true,
          educationLevel: true,
          major: true,
          province: true,
          targetMinistryName: true,
          targetMinistry: { select: { name: true } },
          marketingOptIn: true,
          pdpConsentAt: true,
        },
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: access.actor.id,
      action: "ADMIN_USER_EXPORT_CSV",
      targetType: "User",
      metadata: {
        rowCount: users.length,
        filters: { tier, provinceParam, educationLevel, marketingOnly },
      },
      ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
    },
  });

  const headers = [
    "user_id",
    "full_name",
    "email",
    "whatsapp_e164",
    "tier",
    "education_level",
    "major",
    "province",
    "target_ministry",
    "marketing_opt_in",
    "pdp_consent_at",
    "registered_at",
  ];

  const rows = users.map((u) =>
    [
      u.id,
      u.profile?.fullName ?? "",
      u.email,
      u.profile?.whatsappNormalized ?? "",
      u.tier,
      u.profile?.educationLevel ?? "",
      u.profile?.major ?? "",
      u.profile?.province ?? "",
      u.profile?.targetMinistry?.name ?? u.profile?.targetMinistryName ?? "",
      u.profile?.marketingOptIn ? "YES" : "NO",
      u.profile?.pdpConsentAt?.toISOString() ?? "",
      u.createdAt.toISOString(),
    ]
      .map(sanitizeCsvCell)
      .join(",")
  );

  const csvBody = [headers.join(","), ...rows].join("\n");

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rekanasn-users-export-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
