// Offline cache. tools/build.mjs stamps VERSION and the file list; a new version = a new cache.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = 'neutrochess-' + VERSION;

self.addEventListener('install', (e) => {
  // cache: 'reload' bypasses the HTTP cache, so a new version is never stitched from stale files.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('neutrochess-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// A waiting worker controls no pages yet. Count the old release's windows too,
// including hidden ones. An old page can send the original unqualified request.
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'SKIP_WAITING' || e.source?.type !== 'window') return;
  e.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const app = windows.filter((w) => w.url.startsWith(self.registration.scope));
    if (app.length === 1 && app[0].id === e.source.id) await self.skipWaiting();
    else e.source.postMessage({ type: 'UPDATE_BLOCKED', manual: !!e.data.manual });
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      // App shell: always the cached index (query strings like ?debugsafe are ignored).
      return (await cache.match('./index.html')) || fetch(req);
    }
    return (await cache.match(req, { ignoreSearch: true })) || fetch(req);
  })());
});
