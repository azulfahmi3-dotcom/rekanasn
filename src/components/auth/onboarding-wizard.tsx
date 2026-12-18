"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select } from "@/components/ui/form-field";
import {
  EDUCATION_LEVEL_OPTIONS,
  INDONESIAN_PROVINCES,
} from "@/lib/constants/indonesia";
import { normalizeIndonesianWhatsApp } from "@/lib/validators/whatsapp";

export interface MinistryOption {
  id: string;
  name: string;
  shortName: string;
  hasVerticalUnits: boolean;
}

interface OnboardingWizardProps {
  defaultFullName: string;
  userEmail: string;
  ministries: MinistryOption[];
}

export function OnboardingWizard({
  defaultFullName,
  userEmail,
  ministries,
}: OnboardingWizardProps) {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const [step, setStep] = React.useState<1 | 2>(1);
  const stepHeadingRef = React.useRef<HTMLHeadingElement>(null);

  // Step 1 state
  const [fullName, setFullName] = React.useState(defaultFullName);
  const [displayName, setDisplayName] = React.useState(
    defaultFullName.split(/\s+/)[0] ?? ""
  );
  const [whatsappRaw, setWhatsappRaw] = React.useState("");
  const [isAnonymousOnBoard, setIsAnonymousOnBoard] = React.useState(false);

  // Step 2 state
  const [educationLevel, setEducationLevel] = React.useState("D4_S1");
  const [major, setMajor] = React.useState("");
  const [province, setProvince] = React.useState("");
  const [targetMinistryId, setTargetMinistryId] = React.useState("");
  const [targetMinistryName, setTargetMinistryName] = React.useState("");
  const [pdpConsentGiven, setPdpConsentGiven] = React.useState(false);
  const [marketingOptIn, setMarketingOptIn] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string | undefined>>({});

  // Pindahkan fokus ke heading langkah baru saat berpindah step (Modern Web Guidance)
  React.useEffect(() => {
    stepHeadingRef.current?.focus();
  }, [step]);

  function handleNextStep() {
    setFormError(null);
    const nextErrors: Record<string, string | undefined> = {};

    if (fullName.trim().length < 2) {
      nextErrors.fullName = "Nama lengkap minimal 2 karakter.";
    }
    const normalizedWa = normalizeIndonesianWhatsApp(whatsappRaw);
    if (!normalizedWa) {
      nextErrors.whatsappRaw =
        "Masukkan nomor WhatsApp aktif Indonesia (contoh: 081234567890 atau +6281234567890).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setWhatsappRaw(normalizedWa!);
    setStep(2);
  }

  async function handleFinalSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string | undefined> = {};
    if (!major.trim() || major.trim().length < 2) {
      nextErrors.major = "Jurusan wajib diisi (contoh: Akuntansi, Hukum, IPA).";
    }
    if (!province) {
      nextErrors.province = "Pilih provinsi domisili untuk pemetaan peringkat wilayah.";
    }
    if (!pdpConsentGiven) {
      nextErrors.pdpConsentGiven =
        "Centang persetujuan pengolahan data sesuai UU PDP untuk melanjutkan.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          displayName: displayName.trim(),
          whatsappRaw,
          isAnonymousOnBoard,
          educationLevel,
          major: major.trim(),
          province,
          targetMinistryId,
          targetMinistryName: targetMinistryName.trim(),
          pdpConsentGiven,
          marketingOptIn,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        fieldErrors?: Record<string, string[]>;
      };

      if (!response.ok) {
        setFormError(payload.error ?? "Gagal menyimpan profil.");
        if (payload.fieldErrors) {
          const flat: Record<string, string | undefined> = {};
          for (const [k, v] of Object.entries(payload.fieldErrors)) {
            flat[k] = v[0];
          }
          setErrors(flat);
        }
        setSubmitting(false);
        return;
      }

      await updateSession({ onboardingCompleted: true });
      router.push("/dashboard");
      router.refresh();
    } catch {
      setFormError("Koneksi sedang tidak stabil. Coba simpan sekali lagi.");
      setSubmitting(false);
    }
  }

  return (
    <div className="editorial-card p-6 sm:p-8">
      {/* Progress Indicator Aksesibel (aria-current="step") */}
      <nav aria-label="Progres melengkapi profil" className="mb-6">
        <ol className="grid grid-cols-2 gap-3 text-xs font-semibold">
          <li
            aria-current={step === 1 ? "step" : undefined}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 ${
              step === 1
                ? "border-navy bg-navy text-white"
                : "border-emerald/40 bg-emerald-soft text-emerald"
            }`}
          >
            {step > 1 ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <span className="tabular-score">1/2</span>
            )}
            <span>Identitas & WhatsApp</span>
          </li>
          <li
            aria-current={step === 2 ? "step" : undefined}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 ${
              step === 2
                ? "border-navy bg-navy text-white"
                : "border-stone bg-paper text-slate"
            }`}
          >
            <span className="tabular-score">2/2</span>
            <span>Target CPNS & UU PDP</span>
          </li>
        </ol>
      </nav>

      {formError ? (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-brick/30 bg-brick-soft px-4 py-3 text-sm font-medium text-brick"
        >
          {formError}
        </div>
      ) : null}

      <form onSubmit={handleFinalSubmit} noValidate>
        {step === 1 ? (
          <div className="space-y-5">
            <div>
              <h1
                ref={stepHeadingRef}
                tabIndex={-1}
                className="text-2xl font-extrabold tracking-tight text-navy focus:outline-none"
              >
                Kenalan singkat dulu, Rekan
              </h1>
              <p className="mt-1.5 text-sm text-slate">
                Langkah 1 dari 2. Data ini membantu kami menyiapkan simulasi dan
                peringkat yang relevan dengan targetmu.
              </p>
            </div>

            <div className="rounded-lg border border-stone bg-paper px-3.5 py-2.5 text-xs text-slate">
              Email terdaftar: <strong className="text-ink">{userEmail}</strong>
            </div>

            <FormField
              id="ob-fullname"
              label="Nama Lengkap"
              required
              error={errors.fullName}
            >
              <Input
                id="ob-fullname"
                name="fullName"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                required
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                }}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? "ob-fullname-error" : undefined}
              />
            </FormField>

            <FormField
              id="ob-displayname"
              label="Nama Panggilan / Inisial di Leaderboard"
              hint="Ditampilkan pada Peringkat Nasional. Kamu juga bisa memilih tampil anonim."
            >
              <Input
                id="ob-displayname"
                name="displayName"
                type="text"
                enterKeyHint="next"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: Nadia P."
              />
            </FormField>

            <FormField
              id="ob-whatsapp"
              label="Nomor WhatsApp Aktif"
              hint="Otomatis dinormalisasi ke format +62 (contoh: 081234567890)."
              required
              error={errors.whatsappRaw}
            >
              <Input
                id="ob-whatsapp"
                name="whatsappRaw"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                enterKeyHint="next"
                required
                value={whatsappRaw}
                onChange={(e) => {
                  setWhatsappRaw(e.target.value);
                  if (errors.whatsappRaw) {
                    setErrors((p) => ({ ...p, whatsappRaw: undefined }));
                  }
                }}
                onBlur={() => {
                  if (whatsappRaw.trim()) {
                    const norm = normalizeIndonesianWhatsApp(whatsappRaw);
                    if (norm) setWhatsappRaw(norm);
                    else {
                      setErrors((p) => ({
                        ...p,
                        whatsappRaw:
                          "Nomor WhatsApp tidak valid. Gunakan nomor aktif Indonesia (08... / +628...).",
                      }));
                    }
                  }
                }}
                aria-invalid={Boolean(errors.whatsappRaw)}
                aria-describedby={
                  errors.whatsappRaw
                    ? "ob-whatsapp-hint ob-whatsapp-error"
                    : "ob-whatsapp-hint"
                }
                placeholder="081234567890"
              />
            </FormField>

            <div className="flex items-start gap-3 rounded-lg border border-stone bg-paper p-3.5">
              <input
                id="ob-anon"
                type="checkbox"
                checked={isAnonymousOnBoard}
                onChange={(e) => setIsAnonymousOnBoard(e.target.checked)}
                className="mt-1 h-5 w-5 rounded border-stone accent-emerald cursor-pointer"
              />
              <label htmlFor="ob-anon" className="text-sm text-ink cursor-pointer">
                Sembunyikan namaku di Peringkat Nasional (tampilkan sebagai inisial anonim).
              </label>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleNextStep}
            >
              Lanjut ke Langkah 2
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <h1
                ref={stepHeadingRef}
                tabIndex={-1}
                className="text-2xl font-extrabold tracking-tight text-navy focus:outline-none"
              >
                Target Formasi & Persetujuan Data
              </h1>
              <p className="mt-1.5 text-sm text-slate">
                Langkah 2 dari 2. Supaya filter Peringkat Provinsi & Instansi
                langsung aktif untukmu.
              </p>
            </div>

            <FormField
              id="ob-edu"
              label="Pendidikan Terakhir"
              required
            >
              <Select
                id="ob-edu"
                name="educationLevel"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                required
              >
                {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              id="ob-major"
              label="Jurusan / Program Studi"
              hint="Dipakai juga untuk memetakan kecocokan formasi di Tes Minat Bakat."
              required
              error={errors.major}
            >
              <Input
                id="ob-major"
                name="major"
                type="text"
                enterKeyHint="next"
                required
                value={major}
                onChange={(e) => {
                  setMajor(e.target.value);
                  if (errors.major) setErrors((p) => ({ ...p, major: undefined }));
                }}
                aria-invalid={Boolean(errors.major)}
                aria-describedby={
                  errors.major ? "ob-major-hint ob-major-error" : "ob-major-hint"
                }
                placeholder="Contoh: Akuntansi, Hukum, Teknik Informatika"
              />
            </FormField>

            <FormField
              id="ob-province"
              label="Provinsi Domisili"
              required
              error={errors.province}
            >
              <Select
                id="ob-province"
                name="province"
                value={province}
                onChange={(e) => {
                  setProvince(e.target.value);
                  if (errors.province) setErrors((p) => ({ ...p, province: undefined }));
                }}
                aria-invalid={Boolean(errors.province)}
                aria-describedby={errors.province ? "ob-province-error" : undefined}
                required
              >
                <option value="">-- Pilih Provinsi --</option>
                {INDONESIAN_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              id="ob-ministry"
              label="Target Instansi / Kementerian (Opsional)"
              hint="Belum yakin? Bisa dikosongkan dulu lalu ikuti Tes Minat Bakat gratis."
            >
              <Select
                id="ob-ministry"
                name="targetMinistryId"
                value={targetMinistryId}
                onChange={(e) => {
                  const id = e.target.value;
                  setTargetMinistryId(id);
                  const found = ministries.find((m) => m.id === id);
                  setTargetMinistryName(found ? found.name : "");
                }}
              >
                <option value="">-- Belum menentukan / Lihat nanti --</option>
                {ministries.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.hasVerticalUnits ? "" : "(Pusat · Tanpa Mutasi Daerah)"}
                  </option>
                ))}
              </Select>
            </FormField>

            {/* Kepatuhan UU PDP (Persetujuan Eksplisit) */}
            <fieldset className="space-y-3 rounded-lg border border-stone bg-paper p-4">
              <legend className="flex items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-wider text-navy">
                <ShieldCheck className="h-4 w-4 text-emerald" aria-hidden="true" />
                Persetujuan Privasi (UU PDP No. 27/2022)
              </legend>

              <div className="flex items-start gap-3">
                <input
                  id="ob-pdp-consent"
                  type="checkbox"
                  checked={pdpConsentGiven}
                  onChange={(e) => {
                    setPdpConsentGiven(e.target.checked);
                    if (errors.pdpConsentGiven) {
                      setErrors((p) => ({ ...p, pdpConsentGiven: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.pdpConsentGiven)}
                  aria-describedby={
                    errors.pdpConsentGiven ? "ob-pdp-error" : undefined
                  }
                  className="mt-1 h-5 w-5 shrink-0 rounded border-stone accent-emerald cursor-pointer"
                  required
                />
                <label
                  htmlFor="ob-pdp-consent"
                  className="text-xs leading-relaxed text-ink cursor-pointer"
                >
                  Saya menyetujui pengolahan data profil (Nama, Email, WhatsApp,
                  Pendidikan, Domisili) oleh RekanASN untuk penyelenggaraan
                  simulasi SKD, rapor progres, dan keamanan akun sesuai{" "}
                  <Link
                    href="/kebijakan-privasi"
                    target="_blank"
                    className="font-semibold text-emerald underline"
                  >
                    Kebijakan Privasi
                  </Link>
                  . Data pribadi tidak pernah dikirim ke layanan AI eksternal dan
                  dapat saya ekspor atau hapus kapan saja.{" "}
                  <span className="text-brick" aria-hidden="true">
                    *
                  </span>
                </label>
              </div>
              {errors.pdpConsentGiven ? (
                <p id="ob-pdp-error" role="alert" className="text-xs font-medium text-brick">
                  ! {errors.pdpConsentGiven}
                </p>
              ) : null}

              <div className="flex items-start gap-3 border-t border-stone pt-3">
                <input
                  id="ob-marketing-optin"
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 rounded border-stone accent-emerald cursor-pointer"
                />
                <label
                  htmlFor="ob-marketing-optin"
                  className="text-xs leading-relaxed text-slate cursor-pointer"
                >
                  (Opsional) Saya bersedia menerima pengingat jadwal tryout, info
                  pembukaan formasi CPNS, dan penawaran edukasi RekanASN melalui
                  WhatsApp/Email.
                </label>
              </div>
            </fieldset>

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="sm:w-40"
                onClick={() => setStep(1)}
                disabled={submitting}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Kembali
              </Button>
              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="flex-1"
                disabled={submitting}
              >
                {submitting ? "Menyimpan profil..." : "Selesai & Masuk Dashboard"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
