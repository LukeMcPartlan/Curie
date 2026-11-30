import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { AdminNav } from "./AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("ADMIN");
  // Small counts on tabs for things that need an admin's action
  const [pendingTutors, pendingParents, unsettled] = await Promise.all([
    db.tutorProfile.count({ where: { status: "PENDING" } }),
    db.consentRecord.findMany({
      where: { ageBracket: "UNDER_13", parentVerifiedAt: null, isTutorAgreement: false, user: { deletedAt: null } },
      distinct: ["userId"],
      select: { userId: true },
    }),
    db.booking.count({ where: { status: "CONFIRMED", endsAt: { lt: new Date(Date.now() - 60 * 60_000) } } }),
  ]);
  return (
    <>
      <AdminNav badges={{ "/admin": pendingParents.length, "/admin/tutors": pendingTutors, "/admin/sessions": unsettled }} />
      {children}
    </>
  );
}
