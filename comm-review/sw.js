const STATIC_CACHE = 'comm-static-v1';
const DATA_CACHE = 'comm-data-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './js/core.js',
  './js/diagrams.js',
  './js/views-study.js',
  './js/views-recite.js',
  './js/views-hub.js',
  './js/main.js',
  './manifest.webmanifest',
  './data/chapters.json',
  './data/topics.json',
  './data/quizzes.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './assets/fonts/inter-latin-wght-normal.woff2',
  './assets/fonts/inter-latin-ext-wght-normal.woff2',
  './assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2',
  './assets/fonts/jetbrains-mono-latin-400-normal.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const keep = new Set([STATIC_CACHE, DATA_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !keep.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isDataRequest(pathname) {
  return /\/data\/[^/]+\.json$/i.test(pathname);
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation: network-first with cached ./index.html fallback
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  // Data JSON (./data/*.json): network-first, dynamically cached in comm-data-v1
  if (isDataRequest(url.pathname)) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(DATA_CACHE).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request, { ignoreSearch: true }))
    );
    return;
  }

  // Static assets: cache-first with network fallback
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      });
    })
  );
});
