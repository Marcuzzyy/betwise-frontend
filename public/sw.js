const CACHE_NAME = 'betwise-shell-v1';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/betwise.svg',
  '/icons/betwise-180.png',
  '/icons/betwise-192.png',
  '/icons/betwise-512.png'
];

function cacheResponse(request, response) {
  if (!response.ok) return Promise.resolve(response);

  return caches.open(CACHE_NAME)
    .then(cache => cache.put(request, response.clone()))
    .then(() => response)
    .catch(error => {
      console.error('BetWise could not cache an app resource:', error);
      return response;
    });
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('betwise-shell-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname === '/api' ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => cacheResponse('/index.html', response))
        .catch(async () => {
          const cachedPage = await caches.match('/index.html');
          return cachedPage || new Response('BetWise is unavailable offline.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        })
    );
    return;
  }

  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(response => cacheResponse(request, response));
      })
    );
  }
});
