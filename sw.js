// MathLab service worker — caches only the app shell (this HTML page + icons)
// so the interface still loads on a flaky/offline connection. It deliberately
// does NOT cache Firebase/Firestore calls or any other cross-origin requests —
// those always go straight to the network so student data stays live and
// accurate. Bump CACHE_NAME whenever the app shell changes to force a refresh.
const CACHE_NAME = 'mathlab-shell-v2';
const LIB_CACHE = 'mathlab-libs-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './output.css',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== LIB_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Libraries and fonts used by the app and by interactive lessons.
const LIB_HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isLib = LIB_HOSTS.includes(url.hostname);
  if (!isLib && url.origin !== self.location.origin) return; // Firebase, videos etc. go straight to network

  const cached = caches.match(req);
  const network = fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      caches.open(isLib ? LIB_CACHE : CACHE_NAME).then((c) => c.put(req, copy));
    }
    return res;
  });
  event.waitUntil(network.catch(() => {}));

  if (isLib) { // saved copy first: instant on repeat visits
    event.respondWith(cached.then((c) => c || network));
    return;
  }
  // App files: fresh from network, but fall back to the saved copy after 3 s
  const slow = new Promise((resolve) => setTimeout(resolve, 3000)).then(() => cached);
  event.respondWith(
    Promise.race([network, slow.then((c) => c || network)])
      .catch(() => cached.then((c) => c || caches.match('./index.html')))
  );
});
