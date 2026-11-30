import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { TutorStats } from "@/components/TutorStats";

export const dynamic = "force-dynamic";

export default async function TutorStatsPage() {
  const user = await requireUser("/tutor/stats");
  const p = await db.tutorProfile.findUnique({ where: { userId: user.id } });
  if (!p) return <p>You don&apos;t have a tutor profile yet. <Link href="/tutor">Apply to tutor</Link>.</p>;
  return (
    <>
      <div className="small"><Link href="/tutor">← Tutor dashboard</Link></div>
      <h1>My stats</h1>
      <TutorStats tutorId={p.id} />
    </>
  );
}
