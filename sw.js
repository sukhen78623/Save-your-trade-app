/* Save Your Trade service worker.
   - Pages: network-first, so a new deploy shows up immediately.
   - No internet: shows the offline.html screen instead of a browser error.
   - 'check' message: the app asks for the current version fingerprint; the app compares it with the one it saw when it opened and shows "Refresh" only if it changed.
   Other sites (Supabase, Google, fonts) are never touched. */
const CACHE = 'syt-shell-v3';
const OFFLINE = '/offline.html';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE)).catch(() => {}));
  self.skipWaiting();
});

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
      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === 'basic' && url.pathname === '/') {
          const c = await caches.open(CACHE);
          c.put(url.origin + '/', res.clone());
        }
        return res;
      } catch (err) {
        const c = await caches.open(CACHE);
        return (await c.match(OFFLINE)) || Response.error();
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

self.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'check') return;
  const client = e.source;
  e.waitUntil((async () => {
    try {
      const res = await fetch('/', { cache: 'no-store' });
      if (!res.ok || res.type !== 'basic') return;
      const buf = await res.arrayBuffer();
      const dig = await crypto.subtle.digest('SHA-1', buf);
      const v = Array.from(new Uint8Array(dig)).map((b) => b.toString(16).padStart(2, '0')).join('');
      if (client) client.postMessage({ type: 'version', v });
    } catch (err) {}
  })());
});
