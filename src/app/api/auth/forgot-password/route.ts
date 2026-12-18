import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { forgotPasswordSchema } from "@/lib/validators/auth";
import { generateSecureToken } from "@/server/auth/password";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Masukkan alamat email yang valid.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, deletedAt: true },
    });

    // Anti user-enumeration: selalu kembalikan respons sukses identik
    if (user && user.deletedAt === null) {
      const token = generateSecureToken(32);
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 jam

      await prisma.verificationToken.create({
        data: {
          identifier: `reset:${email}`,
          token,
          expires,
        },
      });
    }

    return NextResponse.json({
      message:
        "Jika email tersebut terdaftar di RekanASN, tautan reset kata sandi telah kami kirimkan.",
    });
  } catch (error) {
    console.error("[POST /api/auth/forgot-password]", error);
    return NextResponse.json(
      { error: "Gagal memproses permintaan reset kata sandi." },
      { status: 500 }
    );
  }
}
