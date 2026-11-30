import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { recordingViewUrl } from "@/lib/recording";

/** Logs the access, then redirects to a 15-minute signed link. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return new Response("Forbidden", { status: 403 });
  const url = await recordingViewUrl((await params).id, user.id);
  redirect(url);
}
