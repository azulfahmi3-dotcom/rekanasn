import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/server/db/prisma";
import { loginSchema } from "@/lib/validators/auth";
import { verifyPassword } from "./password";
import { authConfig } from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    ...authConfig.providers,
    Credentials({
      id: "credentials",
      name: "Email dan Kata Sandi",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Kata Sandi", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = loginSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({
          where: { email },
          include: { profile: { select: { onboardingCompleted: true } } },
        });

        if (!user || !user.passwordHash || user.deletedAt !== null) {
          return null;
        }

        const isValid = await verifyPassword(password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
          tier: user.tier,
          onboardingCompleted: user.profile?.onboardingCompleted ?? false,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      const baseToken = await authConfig.callbacks!.jwt!({
        token,
        user,
        trigger,
        session,
        account: null,
      });

      if (!baseToken) return null;

      // Selalu sinkronisasi role, tier, & status onboarding terbaru dari DB saat login/update
      const userId = (baseToken.uid ?? baseToken.sub) as string | undefined;
      if (userId && (user || trigger === "update")) {
        const dbUser = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            role: true,
            tier: true,
            deletedAt: true,
            profile: { select: { onboardingCompleted: true } },
          },
        });

        if (dbUser && dbUser.deletedAt === null) {
          baseToken.role = dbUser.role;
          baseToken.tier = dbUser.tier;
          baseToken.onboardingCompleted =
            dbUser.profile?.onboardingCompleted ?? false;
        }
      }

      return baseToken;
    },
  },
});
