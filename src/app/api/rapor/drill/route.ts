import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyPremiumAccess } from "@/server/auth/guards";
import { startSubTopicDrill } from "@/server/services/diagnostic.service";
import { startOrResumeAttempt } from "@/server/services/cat.service";

const drillSchema = z.object({
  subTopicSlug: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const access = await verifyPremiumAccess();
    if (!access.ok) {
      return NextResponse.json(
        { error: access.message },
        { status: access.status }
      );
    }

    const body: unknown = await request.json();
    const parsed = drillSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Sub-topik tidak valid." },
        { status: 400 }
      );
    }

    const { packageSlug } = await startSubTopicDrill(
      access.actor,
      parsed.data.subTopicSlug
    );
    const attempt = await startOrResumeAttempt(access.actor, packageSlug);

    return NextResponse.json({
      attemptId: attempt.attemptId,
      packageSlug,
    });
  } catch (error) {
    console.error("[POST /api/rapor/drill]", error);
    return NextResponse.json(
      { error: "Gagal menyiapkan paket drill sub-topik." },
      { status: 500 }
    );
  }
}
