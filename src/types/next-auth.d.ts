import type { SubscriptionTier, UserRole } from "@prisma/client";
import type { DefaultSession } from "next-auth";
import type { JWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      tier: SubscriptionTier;
      onboardingCompleted: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role?: UserRole;
    tier?: SubscriptionTier;
    onboardingCompleted?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    role?: UserRole;
    tier?: SubscriptionTier;
    onboardingCompleted?: boolean;
  }
}

export type AppJWT = JWT;
