import { redirect } from "next/navigation";

// Practice now lives on the topic page.
export default async function PracticeRedirect({ params }: { params: Promise<{ topicId: string }> }) {
  redirect(`/topics/${(await params).topicId}`);
}
