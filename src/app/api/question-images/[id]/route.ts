import { db } from "@/lib/db";

/**
 * Serves a question image. Image ids change whenever an image is replaced, so
 * responses can be cached forever. Question images aren't secret (the questions
 * themselves are public exam material), so no sign-in is required.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const img = await db.questionImage.findUnique({
    where: { id: (await params).id },
    select: { data: true, mimeType: true },
  });
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
