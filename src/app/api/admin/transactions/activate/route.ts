import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyRoleAccess } from "@/server/auth/guards";
import { activatePremiumManuallyByAdmin } from "@/server/payments/payment.service";

const manualActivateSchema = z.object({
  userId: z.string().uuid(),
  adminNote: z
    .string()
    .trim()
    .min(5, "Catatan alasan aktivasi manual minimal 5 karakter (wajib audit).")
    .max(300),
});

export async function POST(request: Request) {
  try {
    const access = await verifyRoleAccess(["ADMIN"]);
    if (!access.ok) {
      return NextResponse.json(
        { error: access.message },
        { status: access.status }
      );
    }

    const body: unknown = await request.json();
    const parsed = manualActivateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "userId dan catatan alasan aktivasi wajib diisi." },
        { status: 400 }
      );
    }

    const result = await activatePremiumManuallyByAdmin({
      adminActor: access.actor,
      targetUserId: parsed.data.userId,
      adminNote: parsed.data.adminNote,
      ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
    });

    return NextResponse.json({
      message: "Akun berhasil diaktifkan ke Premium 1 Tahun dan tercatat di AuditLog.",
      ...result,
    });
  } catch (error) {
    console.error("[POST /api/admin/transactions/activate]", error);
    return NextResponse.json(
      { error: "Gagal melakukan aktivasi manual." },
      { status: 500 }
    );
  }
}
