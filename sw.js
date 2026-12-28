/* Keeps a full copy on the device, so Kundl opens offline.
   Each file is checked against its own hash before any of them is stored, so a half-finished upload or a cut connection can never mix two versions.
   FILES is written by `node tools/stamp.mjs`. Run it after any change; the tests fail if it is stale. */
const FILES = { 'index.html': '451917eb6014cf50', 'manifest.webmanifest': '754e79801fa4fd79', 'css/app.css': '766de5b6d13b57e5', 'js/app.js': 'b620e6a3f59467b6', 'js/check.js': 'facbb0f1ca2727aa', 'js/colour.js': 'd14e33c423fd8a6a', 'js/core.js': 'aedcaf63ecd826d6', 'js/guard.js': 'cb91b6cac4ba6dbe', 'js/map.js': '1c90de3b4bc2087d', 'js/sky.js': '8603f5a7e5cf6574', 'js/store.js': '99d0a34124ecc2c6', 'js/time.js': '78771cd55bfd113c', 'data/cities.json': '716337d19c3ea54a', 'data/mars.json': 'e88bc95f2aa59834', 'data/moon.json': '81b140cd2577e146', 'assets/anek.woff2': '48a80c031f78de91', 'assets/apple-touch-icon.png': 'daaefe00e5c936c0', 'assets/icon-192.png': 'cfb5006c80f4c90f', 'assets/icon-512.png': '8f3eee2cf45290d0', 'assets/icon-maskable.png': '8b42739425cda945', 'assets/icon.svg': 'aeb26b05a25ff5f1' };
const VERSION = 'a391935ad8ef73d2', CACHE = `kundl-${VERSION}`;
const hash = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
addEventListener('install', e => e.waitUntil((async () => {
  const got = await Promise.all(Object.entries(FILES).map(async ([f, h]) => { const r = await fetch(new Request(f, { cache: 'reload' })), b = await r.arrayBuffer(); if (!r.ok || await hash(b) !== h) throw Error(`${f} is not the expected version`); return [f, new Response(b, { headers: { 'content-type': r.headers.get('content-type') ?? '', 'cache-control': 'no-cache' } })]; }));
  const c = await caches.open(CACHE); for (const [f, r] of got) await c.put(f, r);
})()));
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('kundl-') && k !== CACHE) await caches.delete(k); await clients.claim(); })()));
addEventListener('message', e => { if (e.data === 'go') skipWaiting(); });
addEventListener('fetch', e => {
  const { request: r } = e; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(CACHE); return await c.match(r, { ignoreSearch: true }) ?? (r.mode === 'navigate' ? await c.match('index.html') : null) ?? fetch(r); })());
});
