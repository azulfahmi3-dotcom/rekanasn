import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { registerSchema } from "@/lib/validators/auth";
import { generateSecureToken, hashPassword } from "@/server/auth/password";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data pendaftaran belum lengkap atau tidak sesuai format.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, deletedAt: true },
    });

    if (existing && existing.deletedAt === null) {
      return NextResponse.json(
        {
          error: "Email ini sudah terdaftar. Silakan masuk atau gunakan fitur lupa kata sandi.",
          fieldErrors: { email: ["Email sudah digunakan."] },
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const verificationToken = generateSecureToken(24);
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 jam

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: "USER",
          tier: "FREE",
        },
        select: { id: true, email: true, name: true },
      });

      await tx.verificationToken.create({
        data: {
          identifier: `verify:${email}`,
          token: verificationToken,
          expires,
        },
      });

      return created;
    });

    // Di produksi: kirim email verifikasi lewat Resend jika RESEND_API_KEY aktif
    return NextResponse.json(
      {
        message: "Akun berhasil dibuat. Mari lengkapi profil singkatmu, Rekan.",
        user,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/auth/register]", error);
    return NextResponse.json(
      { error: "Terjadi gangguan pada server. Coba beberapa saat lagi." },
      { status: 500 }
    );
  }
}
