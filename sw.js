/* =========================================================
   CRNE RUPE — rad bez interneta
   Nakon prvog posjeta sve datoteke ostaju u pregledniku, pa
   putovanje radi i kad je školska mreža nestabilna.
   Stranica: prvo mreža (uvijek najnovije izdanje), datoteke s
   oznakom izdanja (?v=): prvo spremljena kopija.
   Pri svakom izdanju povećaj VERSION (i ?v= u index.html).
   ========================================================= */
const VERSION = 'cr-v2';
const V = '?v=2';
const PRECACHE = [
  './', 'index.html', 'manifest.webmanifest', 'img/icon.svg', 'img/icon-192.png',
  'css/style.css' + V, 'vendor/fonts/fonts.css' + V,
  'vendor/fonts/Fraunces-normal-latin-3.woff2', 'vendor/fonts/Fraunces-normal-latin-ext-2.woff2',
  'vendor/fonts/Fraunces-italic-latin-1.woff2', 'vendor/fonts/Fraunces-italic-latin-ext-0.woff2',
  'vendor/fonts/Manrope-normal-latin-7.woff2', 'vendor/fonts/Manrope-normal-latin-ext-6.woff2',
  'vendor/fonts/JetBrainsMono-normal-latin-5.woff2', 'vendor/fonts/JetBrainsMono-normal-latin-ext-4.woff2',
  ...['data', 'bh', 'audio', 'widgets', 'app'].map((f) => 'js/' + f + '.js' + V)
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone(); caches.open(VERSION).then((c) => c.put('index.html', copy));
      return res;
    }).catch(() => caches.match('index.html').then((r) => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  })));
});
