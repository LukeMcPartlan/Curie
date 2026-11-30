import { db } from "./db";

/** Parent contact for minors, keyed by student id (admin pages only; never shown to tutors). */
export async function minorInfoFor(studentIds: string[]) {
  const consents = await db.consentRecord.findMany({
    where: { userId: { in: studentIds }, isTutorAgreement: false },
    orderBy: { createdAt: "desc" },
  });
  const info = new Map<string, string>();
  for (const c of consents) {
    if (!info.has(c.userId) && c.ageBracket !== "ADULT")
      info.set(c.userId, `Minor (${c.ageBracket === "TEEN" ? "13–17" : "under 13"}) · parent: ${c.parentName}, ${c.parentPhone}`);
  }
  return info;
}

export const money = (c: number | null) => `$${((c ?? 0) / 100).toFixed(2)}`;
