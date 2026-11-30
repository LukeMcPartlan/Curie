import { randomInt } from "node:crypto";
import { db } from "./db";

export const LINK_CODE_DAYS = 7;
// No 0/O, 1/I/L, to avoid misreading
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function formatCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Student creates a one-time code to give to their parent. Older unused codes are retired. */
export async function createLinkCode(studentId: string) {
  const code = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  await db.parentLinkCode.updateMany({ where: { studentId, usedAt: null }, data: { expiresAt: new Date() } });
  return db.parentLinkCode.create({
    data: { code, studentId, expiresAt: new Date(Date.now() + LINK_CODE_DAYS * 86_400_000) },
  });
}

export class LinkError extends Error {}

/** Parent enters the code. Single use; expires after 7 days. */
export async function redeemLinkCode(parentId: string, rawCode: string, label?: string) {
  const code = formatCode(rawCode);
  const row = await db.parentLinkCode.findUnique({ where: { code }, include: { student: true } });
  if (!row || row.usedAt || row.expiresAt < new Date()) throw new LinkError("That code isn't valid or has expired. Ask your student for a new one.");
  if (row.studentId === parentId) throw new LinkError("You can't link your own account.");
  if (row.student.role !== "STUDENT" || row.student.deletedAt) throw new LinkError("That code isn't valid.");
  const claimed = await db.parentLinkCode.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (claimed.count === 0) throw new LinkError("That code was already used.");
  return db.parentLink.upsert({
    where: { parentId_studentId: { parentId, studentId: row.studentId } },
    create: { parentId, studentId: row.studentId, label: label?.trim() || null },
    update: { label: label?.trim() || undefined },
  });
}

/** The link if this parent may see this student, else null. */
export function parentLinkFor(parentId: string, studentId: string) {
  return db.parentLink.findUnique({ where: { parentId_studentId: { parentId, studentId } } });
}
