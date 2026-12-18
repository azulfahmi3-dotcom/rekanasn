import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { EditorialHeader } from "@/components/layout/editorial-header";

export const metadata: Metadata = {
  title: "Kebijakan Privasi (UU PDP)",
  description:
    "Komitmen pelindungan data pribadi pengguna RekanASN sesuai UU No. 27 Tahun 2022 (UU PDP).",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <EditorialHeader />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Beranda
        </Link>

        <article className="editorial-card mt-5 p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Kepatuhan UU No. 27 Tahun 2022 (UU PDP)
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
            Kebijakan Privasi RekanASN
          </h1>
          <p className="mt-2 text-xs text-slate">
            Terakhir diperbarui: 18 Desember 2026
          </p>

          <div className="mt-6 space-y-6 text-sm leading-relaxed text-ink">
            <section>
              <h2 className="text-base font-bold text-navy">
                1. Data Pribadi yang Kami Kumpulkan
              </h2>
              <p className="mt-2 text-slate">
                Untuk menyelenggarakan simulasi CAT SKD, rapor progres, dan
                peringkat wilayah, RekanASN mengumpulkan data secara eksplisit
                berdasarkan persetujuanmu: Nama Lengkap, Alamat Email, Nomor
                WhatsApp (dinormalisasi ke format +62), Pendidikan Terakhir dan
                Jurusan, Provinsi Domisili, serta Target Instansi/Kementerian.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-navy">
                2. Tujuan Penggunaan Data & Persetujuan Pemasaran Terpisah
              </h2>
              <p className="mt-2 text-slate">
                Data utama digunakan untuk autentikasi akun, sinkronisasi sesi
                ujian, filter peringkat nasional/provinsi/instansi, dan
                rekomendasi formasi. Pengiriman pengingat tryout atau informasi
                edukasi melalui WhatsApp/Email hanya dilakukan jika kamu
                mencentang persetujuan opsional komunikasi pemasaran.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-navy">
                3. Kebijakan Zero-PII untuk Layanan AI
              </h2>
              <p className="mt-2 text-slate">
                Saat menggunakan fitur narasi opsional berbasis AI pada Tes Minat
                Bakat, RekanASN <strong>tidak pernah mengirimkan</strong> nama,
                email, nomor WhatsApp, maupun identitas pribadi lainnya ke API AI
                eksternal. Hanya ringkasan preferensi anonim dan tag kompetensi
                yang diproses.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-navy">
                4. Hak Subjek Data (Ekspor & Hapus Akun Mandiri)
              </h2>
              <p className="mt-2 text-slate">
                Sesuai UU PDP, kamu dapat mengakses, memperbarui, mengunduh
                salinan lengkap data pribadimu dalam format JSON, serta menghapus
                akun dan seluruh data pribadimu secara permanen kapan saja
                melalui menu{" "}
                <Link href="/pengaturan" className="font-semibold text-emerald underline">
                  Pengaturan Akun & Privasi
                </Link>
                .
              </p>
            </section>
          </div>
        </article>
      </main>
    </div>
  );
}
