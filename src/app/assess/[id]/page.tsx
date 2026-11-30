import { requireOnboarded } from "@/lib/consent";
import { AssessmentRunner } from "./AssessmentRunner";

export default async function AssessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireOnboarded(`/assess/${id}`);
  return <AssessmentRunner assessmentId={id} />;
}
