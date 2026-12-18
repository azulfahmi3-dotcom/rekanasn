import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentActor } from "@/server/auth/guards";
import { CatServiceError, startOrResumeAttempt } from "@/server/services/cat.service";

const startSchema = z.object({
  packageSlug: z.string().min(1, "Slug paket wajib diisi."),
});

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
    const parsed = startSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Permintaan tidak valid." },
        { status: 400 }
      );
    }

    const result = await startOrResumeAttempt(actor, parsed.data.packageSlug);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof CatServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/cat/start]", error);
    return NextResponse.json(
      { error: "Gagal memulai sesi CAT. Coba lagi beberapa saat." },
      { status: 500 }
    );
  }
}
