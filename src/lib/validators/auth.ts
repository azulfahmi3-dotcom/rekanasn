import { z } from "zod";
import { normalizeIndonesianWhatsApp } from "./whatsapp";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Masukkan alamat email yang valid (contoh: nama@email.com)."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter.")
    .regex(/[a-z]/, "Kata sandi harus mengandung huruf kecil.")
    .regex(/[A-Z]/, "Kata sandi harus mengandung huruf besar.")
    .regex(/\d/, "Kata sandi harus mengandung minimal satu angka."),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Masukkan alamat email yang valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Masukkan alamat email yang valid."),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, "Token reset tidak valid."),
  password: registerSchema.shape.password,
});

export const onboardingStep1Schema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
  displayName: z
    .string()
    .trim()
    .max(40, "Nama panggilan maksimal 40 karakter.")
    .optional()
    .or(z.literal("")),
  whatsappRaw: z
    .string()
    .trim()
    .transform((val, ctx) => {
      const normalized = normalizeIndonesianWhatsApp(val);
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Nomor WhatsApp tidak valid. Gunakan nomor aktif Indonesia (contoh: 081234567890 atau +6281234567890).",
        });
        return z.NEVER;
      }
      return normalized;
    }),
  isAnonymousOnBoard: z.boolean().default(false),
});

export const onboardingStep2Schema = z.object({
  educationLevel: z.enum(["SMA_SMK", "D3", "D4_S1", "S2", "S3"], {
    errorMap: () => ({ message: "Pilih pendidikan terakhir kamu, Rekan." }),
  }),
  major: z
    .string()
    .trim()
    .min(2, "Jurusan wajib diisi (contoh: Teknik Informatika, Akuntansi, IPA).")
    .max(120, "Jurusan maksimal 120 karakter."),
  province: z.string().trim().min(2, "Pilih provinsi domisili kamu."),
  targetMinistryId: z.string().uuid().optional().or(z.literal("")),
  targetMinistryName: z.string().trim().max(120).optional().or(z.literal("")),
  pdpConsentGiven: z.literal(true, {
    errorMap: () => ({
      message:
        "Persetujuan pengolahan data sesuai UU PDP wajib dicentang untuk melanjutkan.",
    }),
  }),
  marketingOptIn: z.boolean().default(false),
});

export const completeOnboardingSchema = onboardingStep1Schema.merge(
  onboardingStep2Schema
);

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;
