"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireOnboarded } from "@/lib/consent";
import { LinkError, redeemLinkCode } from "@/lib/parents";

export async function linkStudent(_: { error?: string; ok?: string }, fd: FormData) {
  const user = await requireOnboarded("/parent");
  if (user.role !== "PARENT") return { error: "Only parent accounts can link students." };
  try {
    await redeemLinkCode(user.id, String(fd.get("code") ?? ""), String(fd.get("label") ?? ""));
  } catch (e) {
    return { error: e instanceof LinkError ? e.message : "Something went wrong. Please try again." };
  }
  revalidatePath("/parent");
  return { ok: "Student linked." };
}

export async function renameStudent(fd: FormData) {
  const user = await requireOnboarded("/parent");
  await db.parentLink.updateMany({
    where: { id: String(fd.get("linkId")), parentId: user.id },
    data: { label: String(fd.get("label") ?? "").trim().slice(0, 40) || null },
  });
  revalidatePath("/parent");
}

export async function unlinkStudent(fd: FormData) {
  const user = await requireOnboarded("/parent");
  await db.parentLink.deleteMany({ where: { id: String(fd.get("linkId")), parentId: user.id } });
  revalidatePath("/parent");
}
