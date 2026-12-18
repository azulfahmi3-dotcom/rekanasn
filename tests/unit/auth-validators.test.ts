import { describe, expect, it } from "vitest";
import {
  completeOnboardingSchema,
  registerSchema,
} from "@/lib/validators/auth";

describe("Auth & Onboarding Validators (UU PDP)", () => {
  it("menolak onboarding jika checkbox persetujuan UU PDP belum dicentang", () => {
    const res = completeOnboardingSchema.safeParse({
      fullName: "Bima Santoso",
      displayName: "Bima",
      whatsappRaw: "081234567890",
      isAnonymousOnBoard: false,
      educationLevel: "D4_S1",
      major: "Ilmu Hukum",
      province: "Jawa Tengah",
      targetMinistryId: "",
      targetMinistryName: "",
      pdpConsentGiven: false,
      marketingOptIn: false,
    });

    expect(res.success).toBe(false);
  });

  it("menerima onboarding valid dan otomatis menormalisasi WhatsApp ke +62", () => {
    const res = completeOnboardingSchema.safeParse({
      fullName: "Nadia Pratama",
      displayName: "Nadia",
      whatsappRaw: "0813-9876-5432",
      isAnonymousOnBoard: true,
      educationLevel: "D4_S1",
      major: "Akuntansi",
      province: "Jawa Barat",
      targetMinistryId: "",
      targetMinistryName: "Kementerian Keuangan",
      pdpConsentGiven: true,
      marketingOptIn: true,
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.whatsappRaw).toBe("+6281398765432");
      expect(res.data.pdpConsentGiven).toBe(true);
    }
  });

  it("memvalidasi kekuatan kata sandi registrasi", () => {
    const weak = registerSchema.safeParse({
      name: "Bima",
      email: "bima@example.com",
      password: "password",
    });
    expect(weak.success).toBe(false);

    const strong = registerSchema.safeParse({
      name: "Bima",
      email: "BIMA@Example.com",
      password: "Password123",
    });
    expect(strong.success).toBe(true);
    if (strong.success) {
      expect(strong.data.email).toBe("bima@example.com");
    }
  });
});
