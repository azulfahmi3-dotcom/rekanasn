import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpen, Lock, Search } from "lucide-react";
import type { QuestionCategory } from "@prisma/client";
import { EditorialHeader } from "@/components/layout/editorial-header";
import { isPremiumTier, requireOnboardedUser } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";
import { parseQuestionOptions } from "@/lib/scoring/bkn";

export const metadata: Metadata = {
  title: "Bank Soal 1.000+ & Pembahasan",
};

export const dynamic = "force-dynamic";

const PAGE_SIZE = 15;

export default async function QuestionBankPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    subTopic?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const actor = await requireOnboardedUser();
  const isPremium = isPremiumTier(actor.tier);

  // Proteksi akses ketat di sisi server: pengguna FREE tidak pernah menerima isi soal/pembahasan
  if (!isPremium) {
    const counts = await prisma.question.groupBy({
      by: ["category"],
      where: { isActive: true },
      _count: { id: true },
    });
    const totalCount = counts.reduce((sum, c) => sum + c._count.id, 0);

    return (
      <div className="min-h-dvh bg-paper text-ink">
        <EditorialHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-3xl px-4 py-10 sm:px-6 focus:outline-none"
        >
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Dashboard
          </Link>

          <section className="editorial-card mt-5 p-6 sm:p-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-navy/10 px-3 py-1 text-xs font-bold text-navy">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Khusus Premium 1 Tahun · Rp20.000 / Tahun
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-navy">
              Bank Soal 1.000+ & Pembahasan Per Sub-Materi
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate">
              Pelajari soal TWK, TIU, dan TKP langsung per sub-topik lengkap
              dengan kunci jawaban, bobot poin 1–5 TKP, dan pembahasan
              terstruktur. Saat ini tersedia{" "}
              <strong className="text-navy tabular-score">{totalCount}</strong>{" "}
              soal aktif di server (terus bertambah hingga 1.000+ soal).
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/upgrade"
                className="inline-flex min-h-12 items-center rounded-lg bg-emerald px-5 text-sm font-semibold text-white hover:bg-emerald-hover"
              >
                Buka Akses Premium Rp20.000
              </Link>
              <Link
                href="/tryout"
                className="inline-flex min-h-12 items-center rounded-lg border border-stone bg-paper px-4 text-sm font-semibold text-navy hover:bg-stone/40"
              >
                Coba Mini Simulasi Gratis
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  const params = await searchParams;
  const category: QuestionCategory | undefined =
    params.category === "TWK" ||
    params.category === "TIU" ||
    params.category === "TKP"
      ? params.category
      : undefined;
  const subTopicSlug = params.subTopic?.trim() || undefined;
  const keyword = params.q?.trim() || undefined;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const where = {
    isActive: true,
    ...(category ? { category } : {}),
    ...(subTopicSlug ? { subTopic: { slug: subTopicSlug } } : {}),
    ...(keyword
      ? {
          OR: [
            { stem: { contains: keyword, mode: "insensitive" as const } },
            { explanation: { contains: keyword, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [subTopics, totalFiltered, questions] = await Promise.all([
    prisma.subTopic.findMany({
      where: { isActive: true, ...(category ? { category } : {}) },
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
      select: { slug: true, name: true, category: true },
    }),
    prisma.question.count({ where }),
    prisma.question.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        subTopic: { select: { name: true, slug: true } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Dashboard
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Premium 1 Tahun · Bank Soal 1.000+
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
              Bank Soal & Pembahasan Per Sub-Materi
            </h1>
          </div>
          <p className="text-xs font-semibold text-slate tabular-score">
            Menampilkan {questions.length} dari {totalFiltered} soal
          </p>
        </div>

        {/* Form Filter & Pencarian Semantik (<search>) */}
        <search className="editorial-card mt-5 p-4">
          <form
            method="GET"
            action="/bank-soal"
            className="grid gap-3 sm:grid-cols-12"
          >
            <div className="sm:col-span-3">
              <label htmlFor="bs-cat" className="block text-xs font-semibold text-slate mb-1">
                Kategori
              </label>
              <select
                id="bs-cat"
                name="category"
                defaultValue={category ?? ""}
                className="w-full min-h-11 rounded-lg border border-stone bg-surface px-3 text-sm text-ink"
              >
                <option value="">Semua (TWK/TIU/TKP)</option>
                <option value="TWK">TWK</option>
                <option value="TIU">TIU</option>
                <option value="TKP">TKP</option>
              </select>
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="bs-sub" className="block text-xs font-semibold text-slate mb-1">
                Sub-Topik
              </label>
              <select
                id="bs-sub"
                name="subTopic"
                defaultValue={subTopicSlug ?? ""}
                className="w-full min-h-11 rounded-lg border border-stone bg-surface px-3 text-sm text-ink"
              >
                <option value="">Semua Sub-Topik</option>
                {subTopics.map((st) => (
                  <option key={st.slug} value={st.slug}>
                    {st.category} · {st.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="bs-q" className="block text-xs font-semibold text-slate mb-1">
                Kata Kunci
              </label>
              <input
                id="bs-q"
                name="q"
                type="search"
                defaultValue={keyword ?? ""}
                placeholder="Mis. silogisme, gratifikasi"
                className="w-full min-h-11 rounded-lg border border-stone bg-surface px-3 text-sm text-ink"
              />
            </div>

            <div className="flex items-end sm:col-span-2">
              <button
                type="submit"
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-hover cursor-pointer"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Filter
              </button>
            </div>
          </form>
        </search>

        {/* Daftar Soal + Pembahasan Terstruktur */}
        <div className="mt-6 space-y-4">
          {questions.length === 0 ? (
            <div className="editorial-card p-8 text-center text-sm text-slate">
              Tidak ada soal yang cocok dengan filter tersebut.
            </div>
          ) : (
            questions.map((q, idx) => {
              const options = parseQuestionOptions(q.optionsJson);
              const number = (page - 1) * PAGE_SIZE + idx + 1;
              return (
                <article key={q.id} className="editorial-card p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-navy px-2 py-0.5 text-xs font-bold text-white tabular-score">
                        #{number}
                      </span>
                      <span className="rounded border border-stone bg-paper px-2.5 py-0.5 text-xs font-bold text-navy">
                        {q.category} · {q.subTopic.name}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate">
                      {q.difficulty}
                    </span>
                  </div>

                  <p className="cat-question-text mt-4 whitespace-pre-line">
                    {q.stem}
                  </p>

                  <details className="mt-4 rounded-lg border border-stone bg-paper p-3.5">
                    <summary className="cursor-pointer text-sm font-bold text-emerald select-none">
                      Buka Opsi, Kunci & Pembahasan
                    </summary>
                    <ul className="mt-3 space-y-2 text-sm">
                      {options.map((opt) => {
                        const isBest =
                          q.category === "TKP"
                            ? opt.tkpScore === 5
                            : q.correctOption === opt.key;
                        return (
                          <li
                            key={opt.key}
                            className={`flex items-start justify-between gap-2 rounded-lg border px-3 py-2 ${
                              isBest
                                ? "border-emerald bg-emerald-soft/60"
                                : "border-stone bg-surface"
                            }`}
                          >
                            <span>
                              <strong className="text-navy">{opt.key}.</strong>{" "}
                              {opt.text}
                            </span>
                            {q.category === "TKP" ? (
                              <span className="shrink-0 rounded bg-paper px-2 py-0.5 text-xs font-bold text-navy tabular-score">
                                Poin {opt.tkpScore ?? 0}
                              </span>
                            ) : isBest ? (
                              <span className="shrink-0 rounded bg-emerald px-2 py-0.5 text-xs font-bold text-white">
                                Kunci
                              </span>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                    <p className="mt-3 border-t border-stone pt-3 text-xs leading-relaxed text-slate">
                      <strong className="text-navy">Pembahasan:</strong>{" "}
                      {q.explanation}
                    </p>
                  </details>
                </article>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 ? (
          <nav
            aria-label="Navigasi halaman bank soal"
            className="mt-6 flex items-center justify-between"
          >
            <Link
              href={`/bank-soal?${new URLSearchParams({
                ...(category ? { category } : {}),
                ...(subTopicSlug ? { subTopic: subTopicSlug } : {}),
                ...(keyword ? { q: keyword } : {}),
                page: String(Math.max(1, page - 1)),
              }).toString()}`}
              aria-disabled={page <= 1}
              className={`inline-flex min-h-11 items-center rounded-lg border border-stone bg-surface px-4 text-sm font-semibold text-navy ${
                page <= 1 ? "pointer-events-none opacity-50" : "hover:bg-paper"
              }`}
            >
              ← Sebelumnya
            </Link>
            <span className="text-xs font-bold text-slate tabular-score">
              Halaman {page} dari {totalPages}
            </span>
            <Link
              href={`/bank-soal?${new URLSearchParams({
                ...(category ? { category } : {}),
                ...(subTopicSlug ? { subTopic: subTopicSlug } : {}),
                ...(keyword ? { q: keyword } : {}),
                page: String(Math.min(totalPages, page + 1)),
              }).toString()}`}
              aria-disabled={page >= totalPages}
              className={`inline-flex min-h-11 items-center rounded-lg border border-stone bg-surface px-4 text-sm font-semibold text-navy ${
                page >= totalPages
                  ? "pointer-events-none opacity-50"
                  : "hover:bg-paper"
              }`}
            >
              Berikutnya →
            </Link>
          </nav>
        ) : null}
      </main>
    </div>
  );
}
