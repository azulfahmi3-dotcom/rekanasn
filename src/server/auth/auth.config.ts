import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/tryout",
  "/rapor",
  "/bank-soal",
  "/duel",
  "/minat-bakat",
  "/streak",
  "/komunitas",
  "/upgrade",
  "/pengaturan",
  "/ujian",
  "/onboarding",
  "/admin",
] as const;

const ADMIN_PREFIX = "/admin";

/**
 * Konfigurasi Auth.js Edge-safe (tanpa Prisma) untuk dipakai oleh middleware.ts.
 * Otorisasi tier & role final tetap diverifikasi ulang di Server Component / Route Handler.
 */
export const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/masuk",
    error: "/masuk",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 hari
  },
  providers: [
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
      ? [
          Google({
            clientId: process.env.AUTH_GOOGLE_ID,
            clientSecret: process.env.AUTH_GOOGLE_SECRET,
            allowDangerousEmailAccountLinking: false,
          }),
        ]
      : []),
  ],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const pathname = nextUrl.pathname;
      const isLoggedIn = Boolean(auth?.user);
      const isProtected = PROTECTED_PREFIXES.some((prefix) =>
        pathname.startsWith(prefix)
      );

      if (!isProtected) {
        return true;
      }

      if (!isLoggedIn) {
        return false; // Redirect otomatis ke /masuk?callbackUrl=...
      }

      // Proteksi awal RBAC admin di edge
      if (pathname.startsWith(ADMIN_PREFIX)) {
        const role = auth?.user?.role;
        if (role !== "ADMIN" && role !== "CONTENT_EDITOR") {
          return Response.redirect(new URL("/dashboard", nextUrl));
        }
      }

      // Arahkan user yang belum melengkapi profil 2-langkah ke /onboarding
      const onboardingCompleted = auth?.user?.onboardingCompleted ?? false;
      if (
        !onboardingCompleted &&
        !pathname.startsWith("/onboarding") &&
        !pathname.startsWith("/pengaturan") &&
        !pathname.startsWith("/admin")
      ) {
        return Response.redirect(new URL("/onboarding", nextUrl));
      }

      return true;
    },
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.uid = user.id;
        token.role = user.role ?? "USER";
        token.tier = user.tier ?? "FREE";
        token.onboardingCompleted = user.onboardingCompleted ?? false;
      }

      if (trigger === "update" && session) {
        if (typeof session.onboardingCompleted === "boolean") {
          token.onboardingCompleted = session.onboardingCompleted;
        }
        if (session.tier === "FREE" || session.tier === "PREMIUM_LIFETIME") {
          token.tier = session.tier;
        }
      }

      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.uid ?? token.sub ?? "") as string;
        session.user.role =
          token.role === "ADMIN" || token.role === "CONTENT_EDITOR"
            ? token.role
            : "USER";
        session.user.tier =
          token.tier === "PREMIUM_LIFETIME" ? "PREMIUM_LIFETIME" : "FREE";
        session.user.onboardingCompleted = Boolean(token.onboardingCompleted);
      }
      return session;
    },
  },
};
