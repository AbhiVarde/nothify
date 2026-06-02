import Redis from "ioredis";

const TTL_SEC = 15 * 60;
const TTL_MS = TTL_SEC * 1000;

let backend = null;

function getRedis() {
  if (!globalThis.__nothifyRedis) {
    globalThis.__nothifyRedis = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
    });
    globalThis.__nothifyRedis.on('error', () => { });
  }
  return globalThis.__nothifyRedis;
}

function memMap() {
  if (!globalThis.__nothifyMemStreams) {
    globalThis.__nothifyMemStreams = new Map();
  }
  return globalThis.__nothifyMemStreams;
}

function memGet(id) {
  const e = memMap().get(id);
  if (!e) return null;
  if (Date.now() > e.expires) {
    memMap().delete(id);
    return null;
  }
  return e;
}

function memWake(e) {
  const waiters = e.waiters.splice(0);
  for (const fn of waiters) fn();
}

async function ensureBackend() {
  if (backend) return backend;
  if (!process.env.REDIS_URL) {
    backend = "memory";
    return backend;
  }
  try {
    await getRedis().ping();
    backend = "redis";
  } catch {
    backend = "memory";
    console.warn(
      "[nothify] Redis not reachable — using in-memory stream buffer (reload works until server restarts).",
    );
  }
  return backend;
}

const textKey = (id) => `nothify:text:${id}`;
const metaKey = (id) => `nothify:meta:${id}`;
const channel = (id) => `nothify:update:${id}`;

export async function initStream(id) {
  if ((await ensureBackend()) === "memory") {
    memMap().set(id, {
      text: "",
      done: false,
      error: null,
      waiters: [],
      expires: Date.now() + TTL_MS,
    });
    return;
  }
  const r = getRedis();
  await Promise.all([
    r.del(textKey(id)),
    r.set(
      metaKey(id),
      JSON.stringify({ done: false, error: null }),
      "EX",
      TTL_SEC,
    ),
  ]);
}

export async function appendToStream(id, chunk) {
  if ((await ensureBackend()) === "memory") {
    const e = memGet(id);
    if (!e || e.done) return;
    e.text += chunk;
    memWake(e);
    return;
  }
  const r = getRedis();
  await r.append(textKey(id), chunk);
  await r.expire(textKey(id), TTL_SEC);
  await r.publish(channel(id), "chunk");
}

export async function completeStream(id) {
  if ((await ensureBackend()) === "memory") {
    const e = memGet(id);
    if (e) {
      e.done = true;
      memWake(e);
    }
    return;
  }
  const r = getRedis();
  await r.set(
    metaKey(id),
    JSON.stringify({ done: true, error: null }),
    "EX",
    TTL_SEC,
  );
  await r.publish(channel(id), "done");
}

export async function failStream(id, message) {
  if ((await ensureBackend()) === "memory") {
    const e = memGet(id);
    if (e) {
      e.done = true;
      e.error = message;
      memWake(e);
    }
    return;
  }
  const r = getRedis();
  await r.set(
    metaKey(id),
    JSON.stringify({ done: true, error: message }),
    "EX",
    TTL_SEC,
  );
  await r.publish(channel(id), "done");
}

export async function getStreamSnapshot(id) {
  if ((await ensureBackend()) === "memory") {
    const e = memGet(id);
    if (!e) {
      return { text: "", done: false, error: null, exists: false };
    }
    return { text: e.text, done: e.done, error: e.error, exists: true };
  }
  const r = getRedis();
  const [full, metaRaw] = await Promise.all([
    r.get(textKey(id)),
    r.get(metaKey(id)),
  ]);
  const meta = metaRaw ? JSON.parse(metaRaw) : null;
  return {
    text: full ?? "",
    done: meta?.done ?? false,
    error: meta?.error ?? null,
    exists: meta !== null,
  };
}

export async function getStreamState(id, offset = 0) {
  if ((await ensureBackend()) === "memory") {
    const e = memGet(id);
    if (!e) {
      return { text: "", done: false, error: null, exists: false };
    }
    return {
      text: e.text.slice(offset),
      done: e.done,
      error: e.error,
      exists: true,
    };
  }
  const r = getRedis();
  const [text, metaRaw] = await Promise.all([
    r.getrange(textKey(id), offset, -1),
    r.get(metaKey(id)),
  ]);
  const meta = metaRaw ? JSON.parse(metaRaw) : null;
  return {
    text: text ?? "",
    done: meta?.done ?? false,
    error: meta?.error ?? null,
    exists: meta !== null,
  };
}

export async function waitForUpdate(id, timeoutMs = 25000) {
  if ((await ensureBackend()) === "memory") {
    const e = memGet(id);
    if (!e) return "timeout";
    if (e.done) return "done";
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve("timeout"), timeoutMs);
      e.waiters.push(() => {
        clearTimeout(timer);
        resolve("done");
      });
    });
  }

  return new Promise((resolve) => {
    const sub = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
    });
    sub.on('error', () => { });
    const timer = setTimeout(() => {
      sub.quit();
      resolve("timeout");
    }, timeoutMs);
    sub.subscribe(channel(id), () => { });
    sub.on("message", () => {
      clearTimeout(timer);
      sub.quit();
      resolve("chunk");
    });
  });
}