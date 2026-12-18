import { NextResponse } from "next/server";
import { verifyRoleAccess } from "@/server/auth/guards";
import {
  buildSampleImportCsv,
  SAMPLE_IMPORT_JSON,
} from "@/lib/validators/bulk-import";

export async function GET(request: Request) {
  const access = await verifyRoleAccess(["ADMIN", "CONTENT_EDITOR"]);
  if (!access.ok) {
    return NextResponse.json(
      { error: access.message },
      { status: access.status }
    );
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format")?.toLowerCase() ?? "csv";

  if (format === "json") {
    return new NextResponse(JSON.stringify(SAMPLE_IMPORT_JSON, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="rekanasn-template-soal.json"',
      },
    });
  }

  return new NextResponse(buildSampleImportCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rekanasn-template-soal.csv"',
    },
  });
}
