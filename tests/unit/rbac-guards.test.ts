import { describe, expect, it } from "vitest";
import { hasAllowedRole, isPremiumTier } from "@/server/auth/policies";

describe("Server-Side Tier & RBAC Guards", () => {
  it("hanya mengizinkan PREMIUM_LIFETIME sebagai tier premium", () => {
    expect(isPremiumTier("PREMIUM_LIFETIME")).toBe(true);
    expect(isPremiumTier("FREE")).toBe(false);
  });

  it("memverifikasi role ADMIN dan CONTENT_EDITOR secara ketat", () => {
    expect(hasAllowedRole("ADMIN", ["ADMIN"])).toBe(true);
    expect(hasAllowedRole("CONTENT_EDITOR", ["ADMIN"])).toBe(false);
    expect(hasAllowedRole("CONTENT_EDITOR", ["ADMIN", "CONTENT_EDITOR"])).toBe(
      true
    );
    expect(hasAllowedRole("USER", ["ADMIN", "CONTENT_EDITOR"])).toBe(false);
  });
});
