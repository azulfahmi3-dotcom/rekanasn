import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  Clock,
  Compass,
  Flame,
  Lock,
  ShieldCheck,
  Swords,
} from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";

const ACCESS_MATRIX = [
  {
    feature: "Mini Simulasi SKD (10–20 soal dari pool 200 soal) + Peringkat Nasional",
    free: true,
    premium: true,
  },
  {
    feature: "Duel Soal 1v1 Asinkron (10/20 soal + kartu hasil IG Story)",
    free: true,
    premium: true,
  },
  {
    feature: "Tes Minat Bakat + Rekomendasi Instansi (termasuk filter tanpa mutasi daerah)",
    free: true,
    premium: true,
  },
  {
    feature: "Daily Streak (3–4 soal harian WIB) + Trivia Harian",
    free: true,
    premium: true,
  },
  {
    feature: "Rapor Evaluasi Progres Diagnostik per Sub-Topik",
    free: "Pratinjau",
    premium: "Penuh + Drill",
  },
  {
    feature: "Bank Soal 1.000+ dengan Pembahasan Terstruktur per Sub-Materi",
    free: false,
    premium: true,
  },
  {
    feature: "Full Tryout SKD Standar BKN (110 soal: 30 TWK, 35 TIU, 45 TKP, 100 menit)",
    free: false,
    premium: true,
  },
  {
    feature: "Grup Komunitas Eksklusif Pejuang CPNS (Telegram & WhatsApp)",
    free: false,
    premium: true,
  },
] as const;

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        {/* HERO SECTION — Editorial, high-trust, data-forward, tanpa ilustrasi AI */}
        <section className="border-b border-stone">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-20">
            <div className="min-w-0 lg:col-span-7">
              <p className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-stone bg-surface px-3 py-1 text-xs font-semibold text-navy">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald" aria-hidden="true" />
                <span>Persiapan SKD CPNS 2026/2027 · Standar BKN</span>
              </p>

              <h1 className="mt-5 text-3xl font-extrabold leading-[1.15] tracking-tight text-navy sm:text-4xl lg:text-5xl">
                Teman seperjuangan yang jujur soal progresmu.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate sm:text-lg">
                Latihan CAT SKD yang ringan di koneksi seluler, memetakan 3
                sub-topik terlemahmu secara objektif, dan tetap terjaga meski
                sinyal terputus. Mulai gratis, upgrade akses 1 tahun cukup{" "}
                <strong className="font-bold text-navy tabular-score">
                  Rp20.000
                </strong>
                .
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/daftar"
                  className="inline-flex min-h-13 items-center justify-center gap-2 rounded-lg bg-emerald px-6 text-base font-semibold text-white transition-colors hover:bg-emerald-hover"
                >
                  Coba Mini Simulasi Gratis
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="#perbandingan-akses"
                  className="inline-flex min-h-13 items-center justify-center rounded-lg border border-stone bg-surface px-5 text-base font-semibold text-navy transition-colors hover:bg-paper"
                >
                  Lihat Akses Gratis vs Rp20.000
                </Link>
              </div>

              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-stone pt-6">
                <div>
                  <dt className="text-xs font-medium text-slate">Format Penuh</dt>
                  <dd className="mt-1 text-lg font-extrabold text-navy tabular-score">
                    110 Soal
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate">Autosave CAT</dt>
                  <dd className="mt-1 text-lg font-extrabold text-navy tabular-score">
                    ±15 Detik
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate">Premium 1 Tahun</dt>
                  <dd className="mt-1 text-lg font-extrabold text-emerald tabular-score">
                    Rp20.000
                  </dd>
                </div>
              </dl>
            </div>

            {/* Panel Preview Editorial Diagnostik (HTML/CSS Murni — High-Trust, Bukan Kartun) */}
            <div className="min-w-0 lg:col-span-5">
              <div className="editorial-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate">
                      Cuplikan Rapor Diagnostik
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-navy">
                      Evaluasi SKD · 3 Sub-Topik Prioritas
                    </p>
                  </div>
                  <span className="rounded-md bg-emerald-soft px-2.5 py-1 text-xs font-bold text-emerald tabular-score">
                    LULUS PG · 398
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-lg border border-stone bg-paper p-3">
                    <p className="text-xs font-medium text-slate">TWK</p>
                    <p className="mt-1 text-xl font-extrabold text-navy tabular-score">
                      95
                    </p>
                    <p className="text-[11px] font-semibold text-emerald">Min. 65</p>
                  </div>
                  <div className="rounded-lg border border-stone bg-paper p-3">
                    <p className="text-xs font-medium text-slate">TIU</p>
                    <p className="mt-1 text-xl font-extrabold text-navy tabular-score">
                      115
                    </p>
                    <p className="text-[11px] font-semibold text-emerald">Min. 80</p>
                  </div>
                  <div className="rounded-lg border border-stone bg-paper p-3">
                    <p className="text-xs font-medium text-slate">TKP</p>
                    <p className="mt-1 text-xl font-extrabold text-navy tabular-score">
                      188
                    </p>
                    <p className="text-[11px] font-semibold text-emerald">Min. 166</p>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">
                        TIU · Silogisme
                      </span>
                      <span className="font-bold text-brick tabular-score">
                        35% akurasi · 78 dtk/soal
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-paper border border-stone">
                      <div className="h-full w-[35%] rounded-full bg-brick" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">
                        TWK · Pilar Negara
                      </span>
                      <span className="font-bold text-amber tabular-score">
                        58% akurasi · 52 dtk/soal
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-paper border border-stone">
                      <div className="h-full w-[58%] rounded-full bg-amber" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">
                        TKP · Pelayanan Publik
                      </span>
                      <span className="font-bold text-emerald tabular-score">
                        86% skor maks · 41 dtk/soal
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-paper border border-stone">
                      <div className="h-full w-[86%] rounded-full bg-emerald" />
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-lg border border-amber/30 bg-amber-soft/50 p-3.5 text-xs leading-relaxed text-ink">
                  <strong className="font-bold text-navy">Catatan Mentor:</strong>{" "}
                  &ldquo;Akurasi Silogisme kamu masih 35%, Rekan. Mulai dari
                  paket drill 10 soal dasar dulu supaya waktu bacamu turun di
                  bawah 60 detik.&rdquo;
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FITUR UTAMA */}
        <section className="border-b border-stone py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald">
                Dirancang untuk Kondisi Nyata Pejuang CPNS
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
                Bukan sekadar angka skor—tapi tahu persis bagian mana yang perlu
                dikejar.
              </h2>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <article className="editorial-card p-5">
                <Clock className="h-5 w-5 text-navy" aria-hidden="true" />
                <h3 className="mt-4 text-base font-bold text-navy">
                  CAT Tahan Koneksi Tidak Stabil
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">
                  Timer dihitung di server, jawaban tersimpan otomatis lokal dan
                  tersinkron tiap ±15 detik. Refresh atau ganti jaringan, sesi
                  langsung pulih.
                </p>
              </article>

              <article className="editorial-card p-5">
                <BarChart3 className="h-5 w-5 text-emerald" aria-hidden="true" />
                <h3 className="mt-4 text-base font-bold text-navy">
                  Rapor Diagnostik 2 Tingkat
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">
                  Deteksi 3 sub-topik terlemah dari gabungan tryout terbarumu,
                  lengkap dengan rata-rata waktu per soal dan paket drill otomatis.
                </p>
              </article>

              <article className="editorial-card p-5">
                <Swords className="h-5 w-5 text-navy" aria-hidden="true" />
                <h3 className="mt-4 text-base font-bold text-navy">
                  Duel Soal 1v1 Asinkron
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">
                  Kerjakan 10 atau 20 soal lebih dulu, kirim Room Code ke teman
                  lewat WhatsApp. Lawan punya 24 jam mengerjakan set soal yang
                  sama.
                </p>
              </article>

              <article className="editorial-card p-5">
                <Compass className="h-5 w-5 text-amber" aria-hidden="true" />
                <h3 className="mt-4 text-base font-bold text-navy">
                  Tes Minat & Filter Tanpa Mutasi
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">
                  Rekomendasi kementerian yang cocok dengan jurusan dan gaya
                  kerjamu—tersedia filter khusus instansi pusat tanpa unit
                  vertikal daerah.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* PERBANDINGAN AKSES GRATIS VS PREMIUM RP20.000 */}
        <section id="perbandingan-akses" className="border-b border-stone py-14 sm:py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald">
                Transparan Tanpa Biaya Langganan Bulanan
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
                Mulai gratis hari ini. Upgrade Rp20.000 untuk akses penuh 1 tahun.
              </h2>
              <p className="mt-2 text-sm text-slate">
                Pembayaran aman melalui QRIS, Virtual Account, atau E-Wallet.
                Akses langsung aktif otomatis.
              </p>
            </div>

            {/* Mobile Stacked Comparison Cards (Zero horizontal scroll di 360px) */}
            <div className="mt-8 space-y-3 sm:hidden">
              {ACCESS_MATRIX.map((row) => (
                <article key={row.feature} className="editorial-card p-4">
                  <h3 className="text-sm font-semibold text-ink leading-snug">
                    {row.feature}
                  </h3>
                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-stone pt-3 text-xs">
                    <div className="rounded-md bg-paper px-2.5 py-2">
                      <dt className="text-slate">Gratis</dt>
                      <dd className="mt-0.5 font-bold text-navy">
                        {row.free === true
                          ? "Tersedia"
                          : row.free === false
                            ? "Terkunci"
                            : row.free}
                      </dd>
                    </div>
                    <div className="rounded-md bg-emerald-soft/60 px-2.5 py-2">
                      <dt className="text-emerald">Premium Rp20.000</dt>
                      <dd className="mt-0.5 font-bold text-emerald">
                        {row.premium === true ? "Penuh" : row.premium}
                      </dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>

            {/* Desktop & Tablet Comparison Table */}
            <div className="mt-8 hidden overflow-x-auto editorial-card sm:block">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                  Perbandingan fitur akun Gratis dan Premium 1 Tahun Rp20.000 RekanASN
                </caption>
                <thead>
                  <tr className="border-b border-stone bg-paper">
                    <th scope="col" className="px-4 py-3.5 font-bold text-navy">
                      Fitur
                    </th>
                    <th scope="col" className="w-32 px-4 py-3.5 text-center font-bold text-navy">
                      Gratis
                    </th>
                    <th
                      scope="col"
                      className="w-44 bg-navy px-4 py-3.5 text-center font-bold text-white"
                    >
                      Premium 1 Tahun
                      <span className="block text-xs font-semibold text-emerald-soft tabular-score">
                        Rp20.000 / 1 tahun
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone">
                  {ACCESS_MATRIX.map((row) => (
                    <tr key={row.feature} className="bg-surface">
                      <th scope="row" className="px-4 py-3.5 font-medium text-ink">
                        {row.feature}
                      </th>
                      <td className="px-4 py-3.5 text-center">
                        {row.free === true ? (
                          <span className="inline-flex items-center justify-center text-emerald">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Tersedia</span>
                          </span>
                        ) : row.free === false ? (
                          <span className="inline-flex items-center justify-center text-slate/60">
                            <Lock className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Terkunci</span>
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-amber">
                            {row.free}
                          </span>
                        )}
                      </td>
                      <td className="bg-emerald-soft/35 px-4 py-3.5 text-center font-semibold text-emerald">
                        {row.premium === true ? (
                          <span className="inline-flex items-center justify-center">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Tersedia Penuh</span>
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-emerald">
                            {row.premium}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-xl border border-stone bg-surface p-5 sm:flex-row">
              <div className="flex items-start gap-3">
                <Flame className="mt-0.5 h-5 w-5 shrink-0 text-amber" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-navy">
                    Mulai dari 15 menit pertama hari ini, Rekan.
                  </p>
                  <p className="text-xs text-slate">
                    Selesaikan Mini Simulasi gratis dan lihat langsung posisimu di
                    Peringkat Nasional & Provinsi.
                  </p>
                </div>
              </div>
              <Link
                href="/daftar"
                className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white hover:bg-navy-hover sm:w-auto"
              >
                Daftar & Mulai Sekarang
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-surface py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-xs text-slate sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-bold text-navy">RekanASN</p>
            <p className="mt-1">
              Teman seperjuangan yang jujur soal progresmu. Bukan instansi resmi
              BKN/pemerintah.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <Link
              href="/kebijakan-privasi"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-navy hover:underline"
            >
              <ShieldCheck className="h-4 w-4 text-emerald" aria-hidden="true" />
              Kebijakan Privasi (UU PDP)
            </Link>
            <Link
              href="/masuk"
              className="inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-navy hover:underline"
            >
              Masuk
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
