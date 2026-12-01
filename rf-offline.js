/* The production build generates the exact runtime manifest. */
importScripts('./offline-manifest.js');

const scope = new URL(self.registration.scope);
const cacheName = 'rhythm-forge-' + self.RF_OFFLINE_REVISION + '-' + scope.pathname;
const resource = path => new URL(path, scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(self.RF_OFFLINE_FILES.map(resource));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('rhythm-forge-') && name.endsWith('-' + scope.pathname) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function responseWithRange(request, response) {
  const range = request.headers.get('range');
  if (!range) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416 });
  const body = await response.blob(), size = body.size;
  const first = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const last = match[2] && match[1] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (first >= size || first > last) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(body.slice(first, last + 1), {
    status: 206,
    headers: { 'Content-Type': body.type, 'Content-Range': `bytes ${first}-${last}/${size}`,
      'Accept-Ranges': 'bytes', 'Content-Length': String(last - first + 1) },
  });
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname) || event.request.method !== 'GET') return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    if (event.request.mode === 'navigate') {
      return await cache.match(resource('index.html')) || fetch(event.request);
    }
    const stored = await cache.match(event.request, { ignoreSearch: true });
    return stored ? responseWithRange(event.request, stored) : fetch(event.request);
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'ACTIVATE_BUILD') event.waitUntil(self.skipWaiting());
});
