const CACHE_NAME = 'memo-plus-shell-v6';
const APP_SHELL = ['/', '/index.html', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Security: NEVER intercept Firebase APIs, external origins, or non-GET requests
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/__/')
  ) {
    return;
  }

  // Network-first for HTML navigation / SPA routes
  const acceptsHtml = (request.headers.get('accept') || '').includes('text/html');
  if (request.mode === 'navigate' || acceptsHtml) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          }
          return res;
        })
        .catch(async () => (await caches.match('/index.html')) || Response.error())
    );
    return;
  }

  // Cache-first for static assets, never caching HTML fallback under JS/CSS URLs
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        const cachedType = cached.headers.get('content-type') || '';
        if (!url.pathname.startsWith('/assets/') || !cachedType.includes('text/html')) {
          return cached;
        }
      }
      return fetch(request)
        .then((res) => {
          const contentType = res.headers.get('content-type') || '';
          if (
            res.ok &&
            !contentType.includes('text/html') &&
            (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/'))
          ) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return res;
        })
        .catch(() => Response.error());
    })
  );
});
