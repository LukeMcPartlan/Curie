import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOnboarded } from "@/lib/consent";
import { parentLinkFor } from "@/lib/parents";
import { RECORDING_RETENTION_DAYS } from "@/lib/legal";
import { StudentReport } from "@/components/StudentReport";

export const dynamic = "force-dynamic";

export default async function ParentStudentPage({ params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await params;
  const user = await requireOnboarded(`/parent/students/${studentId}`);
  const link = await parentLinkFor(user.id, studentId);
  if (!link) notFound();
  return (
    <>
      <div className="small"><Link href="/parent">← My students</Link></div>
      <h1>{link.label ?? "Student"}</h1>
      <p className="small muted">
        Session recordings are kept for {RECORDING_RETENTION_DAYS} days. Recordings show your student and their tutor,
        so please don&apos;t share them. Each time a recording is opened, it&apos;s logged.
      </p>
      <StudentReport studentId={studentId} recordingHref={(id) => `/parent/recordings/${id}/view`} />
    </>
  );
}
