import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "./auth";

export async function currentUser() {
  const s = await auth();
  return s?.user ?? null;
}

export async function requireUser(callbackUrl = "/") {
  const u = await currentUser();
  if (!u) redirect(`/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return u;
}

export async function requireRole(role: Role) {
  const u = await requireUser();
  if (u.role !== role && u.role !== "ADMIN") redirect("/");
  return u;
}

/** For API routes: returns the user or null (caller sends 401). */
export async function apiUser() {
  return currentUser();
}
