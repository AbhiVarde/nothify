const URL_RE = /https?:\/\/[^\s<>"']+/gi;
const MAX_URLS = 2;
const MAX_TEXT = 14_000;
const FETCH_TIMEOUT_MS = 10_000;

function trimUrl(url) {
  return url.replace(/[.,;:!?)]+$/, "");
}

export function extractUrls(text) {
  if (typeof text !== "string") return [];
  const found = text.match(URL_RE) ?? [];
  return [...new Set(found.map(trimUrl).filter(isSafeUrl))];
}

function isSafeUrl(urlString) {
  try {
    const u = new URL(urlString);
    if (!["http:", "https:"].includes(u.protocol)) return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      host === "0.0.0.0" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? htmlToText(m[1]) : "";
}

export async function fetchUrlSnapshot(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "User-Agent":
          "Mozilla/5.0 (compatible; Nothify/1.0; +https://nothify.abhivarde.in)",
      },
    });

    if (!res.ok) {
      return { url, error: `HTTP ${res.status}` };
    }

    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("text/html") && !type.includes("text/plain")) {
      return { url, error: "Not an HTML page" };
    }

    const html = await res.text();
    const text = htmlToText(html).slice(0, MAX_TEXT);
    const title = extractTitle(html);

    if (!text || text.length < 40) {
      return {
        url,
        title,
        text: "",
        error:
          "Page has little readable text (may be a JavaScript app). Summarize from title and URL only.",
      };
    }

    return { url, title, text };
  } catch (err) {
    const msg =
      err.name === "AbortError" ? "Request timed out" : err.message || "Fetch failed";
    return { url, error: msg };
  } finally {
    clearTimeout(timer);
  }
}

function formatSnapshot(s) {
  if (s.error && !s.text) {
    return `### ${s.url}\nCould not read page: ${s.error}`;
  }
  const title = s.title ? `Title: ${s.title}\n` : "";
  const note = s.error ? `\nNote: ${s.error}\n` : "";
  return `### ${s.url}\n${title}${note}Page text:\n${s.text || "(empty)"}`;
}

/** Adds a system message with fetched page content when the latest user message has URLs. */
export async function enrichMessagesWithUrls(messages) {
  const list = Array.isArray(messages) ? messages : [];
  const lastUser = [...list].reverse().find((m) => m.role === "user");
  if (!lastUser?.content) {
    return list.map(({ role, content }) => ({ role, content }));
  }

  const urls = extractUrls(lastUser.content).slice(0, MAX_URLS);
  if (!urls.length) {
    return list.map(({ role, content }) => ({ role, content }));
  }

  const snapshots = await Promise.all(urls.map(fetchUrlSnapshot));
  const block = snapshots.map(formatSnapshot).join("\n\n");

  const system = {
    role: "system",
    content: `The user's latest message includes link(s). Below is text fetched from those URLs (server-side, not live browsing). Use it to answer questions about the link. If fetch failed or content is thin, say that clearly and do not invent page details.

${block}`,
  };

  return [
    system,
    ...list.map(({ role, content }) => ({ role, content })),
  ];
}
