/* shotcast service worker: keeps the app usable offline.
   The forecast itself is saved by the page (with its age); map tiles and the weather API are not cached here. */
const CACHE = 'shotcast-2026-12-16.3';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png',
  './fonts/Inter-400.woff', './fonts/Inter-600.woff', './fonts/Inter-700.woff',
  './fonts/JetBrainsMono-500.woff', './fonts/JetBrainsMono-600.woff', './fonts/Montserrat-700.woff'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('shotcast-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // weather API and map tiles go straight to the network
  if (req.mode === 'navigate') {
    // network first so updates arrive; cached page when offline
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
