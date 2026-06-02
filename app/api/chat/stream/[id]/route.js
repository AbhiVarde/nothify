import { getStreamState, waitForUpdate } from "@/lib/stream-buffer";

export async function GET(req, { params }) {
  const { id } = await params;
  const offset = Math.max(
    0,
    parseInt(new URL(req.url).searchParams.get("offset") || "0", 10) || 0,
  );

  const initial = await getStreamState(id, 0);
  if (!initial.exists) {
    return Response.json(
      { error: "Stream not found or expired" },
      { status: 404 },
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let sent = offset;
      while (true) {
        const { text, done, error } = await getStreamState(id, sent);
        if (text.length > 0) {
          controller.enqueue(encoder.encode(text));
          sent += text.length;
        }
        if (done) {
          if (error) {
            controller.enqueue(encoder.encode('\x02' + error));
          }
          controller.close();
          return;
        }
        await waitForUpdate(id);
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
