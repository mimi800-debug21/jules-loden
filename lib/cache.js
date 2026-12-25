// Small in-memory caches that cut repeated database reads from polling screens.
// Stored on globalThis so dev hot reloads and route modules share the same state.

export const MENU_CACHE_TTL_MS = 5000;
export const ORDERS_CACHE_TTL_MS = 3000;

export function getMenuCache() {
  return (
    globalThis.__teichMenuCache ||
    (globalThis.__teichMenuCache = { body: null, etag: '', expires: 0 })
  );
}

export function invalidateMenuCache() {
  const cache = globalThis.__teichMenuCache;
  if (cache) {
    cache.body = null;
    cache.etag = '';
    cache.expires = 0;
  }
}

export function getOrdersCache() {
  return (
    globalThis.__teichOrdersCache ||
    (globalThis.__teichOrdersCache = { body: null, expires: 0 })
  );
}

export function invalidateOrdersCache() {
  const cache = globalThis.__teichOrdersCache;
  if (cache) {
    cache.body = null;
    cache.expires = 0;
  }
}
