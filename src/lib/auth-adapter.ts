import { PrismaAdapter } from "@auth/prisma-adapter";
import type { Adapter, AdapterAccount, AdapterUser } from "next-auth/adapters";
import type { PrismaClient } from "@prisma/client";

/**
 * Wraps the Prisma adapter so that, whatever a sign-in provider sends us,
 * we persist only:
 *   - the user's email
 *   - the provider name + opaque provider account id (needed to recognise
 *     the same login next time)
 * Names, profile photos, and OAuth access/refresh/id tokens are discarded.
 */
export function minimalDataAdapter(db: PrismaClient): Adapter {
  const base = PrismaAdapter(db);
  return {
    ...base,
    async createUser(user: AdapterUser) {
      const created = await db.user.create({
        data: { email: user.email.toLowerCase(), emailVerified: user.emailVerified ?? null },
      });
      return { ...created, name: null, image: null } as AdapterUser;
    },
    async updateUser(user) {
      const updated = await db.user.update({
        where: { id: user.id },
        data: {
          ...(user.email ? { email: user.email.toLowerCase() } : {}),
          ...(user.emailVerified !== undefined ? { emailVerified: user.emailVerified } : {}),
        },
      });
      return { ...updated, name: null, image: null } as AdapterUser;
    },
    async linkAccount(account: AdapterAccount) {
      await db.account.create({
        data: {
          userId: account.userId,
          type: account.type,
          provider: account.provider,
          providerAccountId: account.providerAccountId,
        },
      });
    },
  };
}
