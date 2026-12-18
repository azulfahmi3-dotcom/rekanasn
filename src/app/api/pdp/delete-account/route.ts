import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { getCurrentActor } from "@/server/auth/guards";
import { sha256Hex } from "@/server/auth/password";

const deleteConfirmSchema = z.object({
  confirmationText: z.literal("HAPUS AKUN SAYA", {
    errorMap: () => ({
      message: 'Ketik "HAPUS AKUN SAYA" persis untuk mengonfirmasi penghapusan.',
    }),
  }),
});

/**
 * Penghapusan akun mandiri sesuai UU PDP:
 * - Menghapus PII secara permanen (Profile, OAuth Accounts, Sessions, TalentTestResult)
 * - Meng-anonimisasi record User (deletedAt + anonymized email) agar integritas audit transaksi
 *   (UU Perpajakan/Keuangan) tetap terjaga tanpa menyimpan data pribadi pengguna.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = deleteConfirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Ketik "HAPUS AKUN SAYA" untuk mengonfirmasi.',
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const anonymizedEmail = `deleted_${sha256Hex(`${actor.id}:${Date.now()}`).slice(0, 24)}@deleted.rekanasn.id`;

    await prisma.$transaction([
      prisma.profile.deleteMany({ where: { userId: actor.id } }),
      prisma.account.deleteMany({ where: { userId: actor.id } }),
      prisma.session.deleteMany({ where: { userId: actor.id } }),
      prisma.talentTestResult.deleteMany({ where: { userId: actor.id } }),
      prisma.dailyStreak.deleteMany({ where: { userId: actor.id } }),
      prisma.user.update({
        where: { id: actor.id },
        data: {
          email: anonymizedEmail,
          name: "Pengguna Terhapus",
          image: null,
          passwordHash: null,
          deletedAt: new Date(),
        },
      }),
      prisma.auditLog.create({
        data: {
          actorId: actor.id,
          action: "PDP_SELF_DELETE_ACCOUNT",
          targetType: "User",
          targetId: actor.id,
          ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
        },
      }),
    ]);

    return NextResponse.json({
      message: "Akun dan seluruh data pribadimu telah dihapus secara permanen.",
    });
  } catch (error) {
    console.error("[POST /api/pdp/delete-account]", error);
    return NextResponse.json(
      { error: "Gagal menghapus akun. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
