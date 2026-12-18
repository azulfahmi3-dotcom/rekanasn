import NextAuth from "next-auth";
import { authConfig } from "@/server/auth/auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  matcher: [
    /*
     * Jalankan middleware di semua rute kecuali file statis Next.js & aset publik.
     */
    "/((?!api/auth|api/health|api/payments/webhook|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
