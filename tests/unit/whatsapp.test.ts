import { describe, expect, it } from "vitest";
import {
  isValidIndonesianWhatsApp,
  normalizeIndonesianWhatsApp,
} from "@/lib/validators/whatsapp";

describe("normalizeIndonesianWhatsApp", () => {
  it("menormalisasi format 08xx dengan spasi dan tanda hubung menjadi +628xx", () => {
    expect(normalizeIndonesianWhatsApp("0812-3456-7890")).toBe("+6281234567890");
    expect(normalizeIndonesianWhatsApp("0812 3456 7890")).toBe("+6281234567890");
  });

  it("menormalisasi format 628xx, +628xx, dan typo +6208xx", () => {
    expect(normalizeIndonesianWhatsApp("6285712345678")).toBe("+6285712345678");
    expect(normalizeIndonesianWhatsApp("+62 857-1234-5678")).toBe("+6285712345678");
    expect(normalizeIndonesianWhatsApp("+6208123456789")).toBe("+628123456789");
  });

  it("menolak nomor tidak valid atau terlalu pendek/panjang", () => {
    expect(normalizeIndonesianWhatsApp("08123")).toBeNull();
    expect(normalizeIndonesianWhatsApp("0215551234")).toBeNull();
    expect(normalizeIndonesianWhatsApp("abc08123456789")).toBeNull();
    expect(isValidIndonesianWhatsApp("+628123456789012345")).toBe(false);
  });
});
