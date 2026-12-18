import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { resetPasswordSchema } from "@/lib/validators/auth";
import { hashPassword } from "@/server/auth/password";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Token atau kata sandi baru tidak memenuhi ketentuan.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { token, password } = parsed.data;
    const record = await prisma.verificationToken.findUnique({
      where: { token },
    });

    if (
      !record ||
      !record.identifier.startsWith("reset:") ||
      record.expires < new Date()
    ) {
      return NextResponse.json(
        { error: "Tautan reset kata sandi sudah kedaluwarsa atau tidak valid." },
        { status: 400 }
      );
    }

    const email = record.identifier.replace(/^reset:/, "");
    const passwordHash = await hashPassword(password);

    await prisma.$transaction([
      prisma.user.update({
        where: { email },
        data: { passwordHash },
      }),
      prisma.verificationToken.delete({
        where: { token },
      }),
    ]);

    return NextResponse.json({
      message: "Kata sandi berhasil diperbarui. Silakan masuk kembali, Rekan.",
    });
  } catch (error) {
    console.error("[POST /api/auth/reset-password]", error);
    return NextResponse.json(
      { error: "Gagal memperbarui kata sandi." },
      { status: 500 }
    );
  }
}
