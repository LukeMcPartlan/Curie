import { requireUser } from "@/lib/session";
import { AssessmentRunner } from "./AssessmentRunner";

export default async function AssessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(`/assess/${id}`);
  return <AssessmentRunner assessmentId={id} />;
}
