import { createGroq } from "@ai-sdk/groq";
import { streamText } from "ai";
import {
  initStream,
  appendToStream,
  completeStream,
  failStream,
  getStreamState,
  waitForUpdate,
} from "@/lib/stream-buffer";
import { enrichMessagesWithUrls } from "@/lib/fetch-url-context";

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

async function runLLMStream(streamId, messages, model) {
  try {
    const modelMessages = await enrichMessagesWithUrls(messages);

    const MAX_TOTAL_CHARS = 80000;
    let trimmed = [...modelMessages];
    let total = trimmed.reduce((sum, m) => sum + (m.content?.length ?? 0), 0);
    while (total > MAX_TOTAL_CHARS && trimmed.length > 2) {
      const system = trimmed[0]?.role === "system" ? 1 : 0;
      if (trimmed.length - 1 > system) {
        const removed = trimmed.splice(system, 1)[0];
        total -= removed.content?.length ?? 0;
      } else {
        break;
      }
    }

    trimmed.unshift({
      role: "system",
      content: "Be concise. Give short, clear, actionable answers. Avoid preambles, bullet lists, and markdown unless necessary.",
    });

    const result = streamText({
      model: groq(model),
      messages: trimmed,
      temperature: 0.7,
      maxOutputTokens: 2048,
      maxRetries: 0,
    });
    for await (const chunk of result.textStream) {
      await appendToStream(streamId, chunk);
    }
    await completeStream(streamId);
  } catch (err) {
    const raw = err?.message || "Stream failed";
    const status = err?.statusCode || err?.response?.status;
    if (status === 429) {
      await failStream(streamId, `RATE_LIMIT:${model}`);
    } else if (status === 413 || raw.includes("Entity Too Large")) {
      await failStream(streamId, "Conversation too long – please start a new chat.");
    } else if (status === 401 || status === 403) {
      await failStream(streamId, "Authentication error – check your API key.");
    } else if (status === 500 || status === 502 || status === 503) {
      await failStream(streamId, "AI service temporarily unavailable.");
    } else {
      await failStream(streamId, "An unexpected error occurred. Please try again.");
    }
  }
}

export async function POST(req) {
  let streamId;
  try {
    const body = await req.json();
    const { messages, streamId: clientStreamId, model } = body;
    streamId = clientStreamId || crypto.randomUUID();
    const selectedModel = model || "groq/compound-mini";

    await initStream(streamId);
    void runLLMStream(streamId, messages, selectedModel);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let sent = 0;
        try {
          while (true) {
            const { text, done, error } = await getStreamState(streamId, sent);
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
            await waitForUpdate(streamId);
          }
        } catch {
          try { controller.close(); } catch { }
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Stream-Id": streamId,
      },
    });
  } catch (error) {
    if (streamId) await failStream(streamId, error.message || "Internal server error");
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}