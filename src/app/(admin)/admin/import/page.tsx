import type { Metadata } from "next";
import { BulkImportClient } from "@/components/admin/bulk-import-client";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = {
  title: "Admin · Bulk Import Soal",
};

export const dynamic = "force-dynamic";

export default async function AdminImportPage() {
  const subTopics = await prisma.subTopic.findMany({
    where: { isActive: true },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
    select: { category: true, slug: true, name: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">
          Bulk Import Soal SKD
        </h1>
        <p className="mt-1 text-sm text-slate">
          Siap mengimpor ratusan hingga 1.000+ soal sekaligus dengan validasi
          dry-run dan deduplikasi otomatis.
        </p>
      </div>

      <BulkImportClient />

      <section className="editorial-card p-5">
        <h2 className="text-sm font-bold text-navy">
          Daftar Kode <code>subTopicSlug</code> Valid
        </h2>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {subTopics.map((st) => (
            <span
              key={st.slug}
              className="rounded-md border border-stone bg-paper px-2.5 py-1 font-mono text-ink"
            >
              {st.slug} <span className="font-sans text-slate">({st.name})</span>
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
