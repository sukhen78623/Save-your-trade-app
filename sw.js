/* Save Your Trade service worker.
   Network-first for pages, so a new deploy shows up immediately (no stale app).
   Cached copy is used only when the phone is offline. Other sites (Supabase, Google, fonts) are never touched. */
const CACHE = 'syt-shell-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const key = url.origin + url.pathname;
      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === 'basic') {
          const c = await caches.open(CACHE);
          c.put(key, res.clone());
        }
        return res;
      } catch (err) {
        const c = await caches.open(CACHE);
        return (await c.match(key)) || (await c.match(url.origin + '/')) || (await c.match(url.origin + '/index.html')) || Response.error();
      }
    })());
    return;
  }

  if (/\.(png|svg|ico|json)$/.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req);
      const net = fetch(req).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })());
  }
});
