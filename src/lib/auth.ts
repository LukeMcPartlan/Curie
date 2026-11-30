import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import Apple from "next-auth/providers/apple";
import Credentials from "next-auth/providers/credentials";
import type { Provider } from "next-auth/providers";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { minimalDataAdapter } from "./auth-adapter";
import { emailLoginEnabled, loginCodeMatches, TEST_MODE } from "./test-mode";

declare module "next-auth" {
  interface Session {
    user: { id: string; email: string; role: Role };
  }
}

const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

// Each provider's profile() returns only id + email, so names/photos never
// reach our database even transiently.
const emailOnly = (id: string, email: string) => ({ id, email, name: null, image: null });

const providers: Provider[] = [];
export const enabledProviders: { id: string; name: string }[] = [];
if (process.env.AUTH_GOOGLE_ID) enabledProviders.push({ id: "google", name: "Google" }) &&
  providers.push(
    Google({
      authorization: { params: { scope: "openid email" } },
      profile: (p) => emailOnly(p.sub, p.email),
    }),
  );
if (process.env.AUTH_MICROSOFT_ENTRA_ID_ID) enabledProviders.push({ id: "microsoft-entra-id", name: "Microsoft" }) &&
  providers.push(
    MicrosoftEntraID({
      issuer: process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
      authorization: { params: { scope: "openid email" } },
      profile: (p) => emailOnly(p.sub, p.email ?? p.preferred_username),
    }),
  );
if (process.env.AUTH_APPLE_ID) enabledProviders.push({ id: "apple", name: "Apple" }) &&
  providers.push(
    Apple({
      authorization: { params: { scope: "email", response_mode: "form_post" } },
      profile: (p) => emailOnly(p.sub, p.email),
    }),
  );
// Email-only login for local development (DEV_LOGIN) or a hosted test site (TEST_MODE + access code).
if (emailLoginEnabled) enabledProviders.push({ id: "dev", name: TEST_MODE ? "Test login" : "Dev login" }) &&
  providers.push(
    Credentials({
      id: "dev",
      name: "Dev login (email only)",
      credentials: { email: { label: "Email", type: "email" }, code: { label: "Access code", type: "password" } },
      async authorize(c) {
        if (!loginCodeMatches(String(c?.code ?? ""))) return null;
        const email = String(c?.email ?? "").trim().toLowerCase();
        if (!email.includes("@")) return null;
        const user = await db.user.upsert({ where: { email }, create: { email }, update: {} });
        return { id: user.id, email: user.email };
      },
    }),
  );

export const authConfig: NextAuthConfig = {
  adapter: minimalDataAdapter(db),
  session: { strategy: "jwt" },
  providers,
  pages: { signIn: "/signin" },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      if (token.sub) {
        const u = await db.user.findUnique({ where: { id: token.sub } });
        if (u) {
          if (adminEmails.includes(u.email) && u.role !== "ADMIN") {
            await db.user.update({ where: { id: u.id }, data: { role: "ADMIN" } });
            u.role = "ADMIN";
          }
          token.role = u.role;
          token.email = u.email;
        }
      }
      // Keep the token minimal too.
      delete token.name;
      delete token.picture;
      return token;
    },
    session({ session, token }) {
      session.user = {
        ...session.user,
        id: token.sub!,
        email: token.email as string,
        role: token.role as Role,
      };
      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
