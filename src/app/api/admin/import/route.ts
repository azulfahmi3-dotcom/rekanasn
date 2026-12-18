import { NextResponse } from "next/server";
import { verifyRoleAccess } from "@/server/auth/guards";
import { executeQuestionBulkImport } from "@/server/services/import.service";

export async function POST(request: Request) {
  try {
    const access = await verifyRoleAccess(["ADMIN", "CONTENT_EDITOR"]);
    if (!access.ok) {
      return NextResponse.json(
        { error: access.message },
        { status: access.status }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const modeRaw = String(formData.get("mode") ?? "DRY_RUN").toUpperCase();
    const mode = modeRaw === "COMMIT" ? "COMMIT" : "DRY_RUN";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Pilih berkas CSV atau JSON terlebih dahulu." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Ukuran berkas maksimal 10 MB." },
        { status: 400 }
      );
    }

    const lowerName = file.name.toLowerCase();
    const fileFormat = lowerName.endsWith(".json")
      ? "JSON"
      : lowerName.endsWith(".csv")
        ? "CSV"
        : null;

    if (!fileFormat) {
      return NextResponse.json(
        { error: "Hanya mendukung berkas berformat .csv atau .json." },
        { status: 400 }
      );
    }

    const rawContent = await file.text();
    const result = await executeQuestionBulkImport({
      actor: access.actor,
      fileName: file.name,
      fileFormat,
      rawContent,
      mode,
      ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/admin/import]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Gagal memproses bulk import soal.",
      },
      { status: 400 }
    );
  }
}
