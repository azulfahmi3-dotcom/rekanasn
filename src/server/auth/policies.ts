import type { SubscriptionTier, UserRole } from "@prisma/client";

export function isPremiumTier(tier: SubscriptionTier): boolean {
  return tier === "PREMIUM_LIFETIME";
}

export function hasAllowedRole(
  role: UserRole,
  allowedRoles: readonly UserRole[]
): boolean {
  return allowedRoles.includes(role);
}
