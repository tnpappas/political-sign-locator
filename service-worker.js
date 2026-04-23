/* Political Sign Locator Pro — service worker.
   Strategy:
   - Cache-first for the app shell (static files in our origin).
   - Network-first (fall back to cache) for HTML navigations so updates are picked up.
   - Network-only for Firebase endpoints and cross-origin API calls.
   - Versioned cache name so old caches are cleaned up on activate.
*/

const CACHE_VERSION = 'v4';
const CACHE_NAME = `political-sign-locator-${CACHE_VERSION}`;
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function isFirebaseRequest(url) {
  return /firebaseio\.com|googleapis\.com|gstatic\.com|identitytoolkit|firestore\.googleapis|cloudfunctions\.net/.test(url);
}

function isTileRequest(url) {
  return /tile\.openstreetmap\.org|unpkg\.com\/leaflet/.test(url);
}

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = req.url;

  // Never intercept non-GET.
  if (req.method !== 'GET') return;

  // Firebase: always go to network (Firestore SDK handles its own offline cache).
  if (isFirebaseRequest(url)) return;

  // HTML navigations: network-first with cache fallback.
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // Leaflet tiles and CDN: cache opportunistically.
  if (isTileRequest(url)) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => hit))
    );
    return;
  }

  // Same-origin static files: cache-first.
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok && new URL(url).origin === self.location.origin) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => hit))
  );
});
