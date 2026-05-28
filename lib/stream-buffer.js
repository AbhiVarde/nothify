const TTL_MS = 15 * 60 * 1000;

function getStore() {
  if (!globalThis.__nothifyStreamStore) {
    globalThis.__nothifyStreamStore = new Map();
  }
  return globalThis.__nothifyStreamStore;
}

export function initStream(id) {
  const store = getStore();
  const entry = {
    text: "",
    done: false,
    error: null,
    waiters: [],
    expiresAt: Date.now() + TTL_MS,
  };
  store.set(id, entry);
  return entry;
}

export function getStream(id) {
  const entry = getStore().get(id);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    getStore().delete(id);
    return null;
  }
  return entry;
}

export function appendToStream(id, chunk) {
  const entry = getStream(id);
  if (!entry || entry.done) return;
  entry.text += chunk;
  const waiters = entry.waiters.splice(0);
  for (const fn of waiters) fn();
}

export function completeStream(id) {
  const entry = getStream(id);
  if (!entry) return;
  entry.done = true;
  const waiters = entry.waiters.splice(0);
  for (const fn of waiters) fn();
}

export function failStream(id, message) {
  const entry = getStream(id);
  if (!entry) return;
  entry.done = true;
  entry.error = message;
  const waiters = entry.waiters.splice(0);
  for (const fn of waiters) fn();
}

export function waitForStreamUpdate(id) {
  const entry = getStream(id);
  if (!entry) return Promise.resolve(false);
  if (entry.done) return Promise.resolve(true);
  return new Promise((resolve) => {
    entry.waiters.push(() => resolve(true));
  });
}
