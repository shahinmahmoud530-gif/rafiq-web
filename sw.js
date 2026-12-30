/* RAFIQ web — offline shell. Versioned cache: bump V when the build changes. */
const V = 'rafiq-v213-1';
const SHELL = ['./','index.html','app.css','app.js?v=213','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png','img/icons/rafiq-logo.svg','data/quran.json','data/extra.json'];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    for (const u of SHELL) { try { await c.add(new Request(u, {cache:'reload'})); } catch (_) {} }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
const isMedia = u => /\.(mp3|m4a|ogg|wav)$/i.test(u) || /\/audio\//.test(u);
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // CDNs (Quran audio, streams) go straight to the network
  if (isMedia(url.pathname)) return;                      // never buffer audio through the cache
  e.respondWith((async () => {
    const cache = await caches.open(V);
    const hit = await cache.match(req, {ignoreSearch: url.pathname.endsWith('app.js')});
    const net = fetch(req).then(r => {
      if (r && r.ok && (r.type === 'basic')) cache.put(req, r.clone()).catch(()=>{});
      return r;
    }).catch(() => hit);
    return hit || net;                                    // cache-first, refresh in the background
  })());
});
