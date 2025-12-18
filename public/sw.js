/* MAX APP Service Worker (v3): offline shell + safe updates */
const VERSION = "v3";
const CACHE = `maxapp-cache-${VERSION}`;
const CORE = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/offline.html",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

// Install: pre-cache core, then wait
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE).catch(() => {});
    self.skipWaiting();
  })());
});

// Activate: clean old caches and take control
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => (k === CACHE ? Promise.resolve() : caches.delete(k))));
    await self.clients.claim();
  })());
});

// Allow the page to ask SW to activate immediately
self.addEventListener("message", (event) => {
  if (event?.data?.type === "SKIP_WAITING") self.skipWaiting();
});

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  // only cache same-origin GET
  if (req.method === "GET" && new URL(req.url).origin === self.location.origin && res.ok) {
    cache.put(req, res.clone()).catch(() => {});
  }
  return res;
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (e) {
    const cached = await cache.match(req);
    if (cached) return cached;
    // If navigation, show offline page
    if (req.mode === "navigate") return cache.match("/offline.html");
    throw e;
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // Navigation: network-first (prevents stale HTML pointing to missing chunks)
  if (req.mode === "navigate") {
    event.respondWith(networkFirst(req));
    return;
  }

  // Static assets: cache-first
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(req));
    return;
  }

  // Default: cache-first
  event.respondWith(cacheFirst(req));
});
