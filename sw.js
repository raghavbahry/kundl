/* Keeps a full copy on the device, so Kundl opens offline. Every file arrives together or not at all, so versions never mix.
   VERSION is a hash of the files below. Run `node tools/stamp.mjs` after any change; the tests fail if it is stale. */
const VERSION = '76dca028d28e';
const FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/check.js', 'js/colour.js', 'js/core.js', 'js/guard.js', 'js/map.js', 'js/sky.js', 'js/store.js', 'js/time.js', 'data/moon.json', 'data/mars.json', 'data/cities.json', 'assets/anek.woff2', 'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable.png', 'assets/apple-touch-icon.png', 'manifest.webmanifest'];
const CACHE = `kundl-${VERSION}`;
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('kundl-') && k !== CACHE) await caches.delete(k); await clients.claim(); })()));
addEventListener('message', e => { if (e.data === 'go') skipWaiting(); });
addEventListener('fetch', e => {
  const { request: r } = e; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(CACHE); return await c.match(r, { ignoreSearch: true }) ?? (r.mode === 'navigate' ? await c.match('index.html') : null) ?? fetch(r); })());
});
