import { getStreamSnapshot } from "@/lib/stream-buffer";

export async function GET(_req, { params }) {
  const { id } = await params;
  const snap = await getStreamSnapshot(id);
  if (!snap.exists) {
    return Response.json(
      { error: "Stream not found or expired" },
      { status: 404 },
    );
  }
  return Response.json({
    text: snap.text,
    done: snap.done,
    error: snap.error,
    length: snap.text.length,
  });
}
