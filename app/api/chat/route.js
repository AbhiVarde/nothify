import { createGroq } from "@ai-sdk/groq";
import { streamText } from "ai";
import {
  initStream,
  appendToStream,
  completeStream,
  failStream,
} from "@/lib/stream-buffer";
import { enrichMessagesWithUrls } from "@/lib/fetch-url-context";

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST(req) {
  let streamId;
  try {
    const body = await req.json();
    const { messages, streamId: clientStreamId } = body;
    streamId = clientStreamId || crypto.randomUUID();

    initStream(streamId);

    const modelMessages = await enrichMessagesWithUrls(messages);

    const result = streamText({
      model: groq("llama-3.3-70b-versatile"),
      messages: modelMessages,
      temperature: 0.7,
      maxOutputTokens: 1024,
    });

    const encoded = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of result.textStream) {
            appendToStream(streamId, chunk);
            try {
              controller.enqueue(encoder.encode(chunk));
            } catch {
              /* client disconnected (e.g. page reload) — keep buffering */
            }
          }
          completeStream(streamId);
          try {
            controller.close();
          } catch {
            /* client already gone */
          }
        } catch (error) {
          failStream(streamId, error.message || "Stream failed");
          try {
            controller.error(error);
          } catch {
            /* client already gone */
          }
        }
      },
    });

    return new Response(encoded, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Stream-Id": streamId,
      },
    });
  } catch (error) {
    if (streamId) failStream(streamId, error.message || "Internal server error");
    console.error("API Error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
