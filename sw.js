// Offline-first app shell. Bump VERSION on every deploy.
const VERSION = 'gymlog-v2.0.0';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'privacypolicy.html',
  'css/app.css', 'css/responsive.css',
  'js/logic.js', 'js/seed.js', 'js/program.js',
  'js/catalog-pro.js', 'js/body-map.js', 'js/programs-library.js', 'js/tools-pro.js',
  'js/i18n.js', 'js/install-guide.js',
  'js/store.js', 'js/coach.js', 'js/health.js', 'js/micloud.js', 'js/misync.js', 'js/charts.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    // Atomic precache: fetch every SHELL asset fresh (cache: 'reload') before committing to CacheStorage.
    const entries = await Promise.all(SHELL.map(async u => {
      const res = await fetch(new Request(u, { cache: 'reload' }));
      if (!res.ok) throw new Error(`Precache failed for ${u}: HTTP ${res.status}`);
      return [u, res];
    }));
    const c = await caches.open(VERSION);
    await Promise.all(entries.map(([u, res]) => c.put(u, res)));
    // exercise images: best effort with cache: 'reload'
    try {
      const seedRes = await c.match('js/seed.js');
      const seed = seedRes ? await seedRes.text() : await (await fetch(new Request('js/seed.js', { cache: 'reload' }))).text();
      const imgs = [...new Set([...seed.matchAll(/"(img\/[^"]+)"/g)].map(m => m[1]))];
      await Promise.all(imgs.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => r.ok ? c.put(u, r) : null).catch(() => {})));
    } catch (err) { /* ignore */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // AI API calls etc. go straight to network
  // Stale-while-revalidate: instant + offline from cache, refreshed in the background for the next launch.
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const key = req.mode === 'navigate' ? 'index.html' : req;
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) c.put(key, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    try { return await net; } catch (err) { return Response.error(); }
  })());
});
