import {
  getStream,
  waitForStreamUpdate,
} from "@/lib/stream-buffer";

export async function GET(req, { params }) {
  const { id } = await params;
  const offset = Math.max(
    0,
    parseInt(new URL(req.url).searchParams.get("offset") || "0", 10) || 0,
  );

  const entry = getStream(id);
  if (!entry) {
    return Response.json(
      { error: "Stream not found or expired" },
      { status: 404 },
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let sent = offset;

      const pump = () => {
        const current = getStream(id);
        if (!current) {
          controller.close();
          return true;
        }
        if (sent < current.text.length) {
          controller.enqueue(encoder.encode(current.text.slice(sent)));
          sent = current.text.length;
        }
        if (current.done) {
          if (current.error) {
            controller.error(new Error(current.error));
          } else {
            controller.close();
          }
          return true;
        }
        return false;
      };

      while (!pump()) {
        await waitForStreamUpdate(id);
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
