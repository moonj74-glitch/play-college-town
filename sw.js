// College Town offline support. Network first, so a hosted copy is always the newest when online;
// the last copy of each file is kept so the town still opens with no connection. Saves live in
// IndexedDB and are never touched here.
const CACHE='college-town-0.17-01513fbe3c26';

async function cacheFirstVisit() {
  const index = await fetch('./index.html');
  if (!index.ok) throw new Error('College Town could not cache its entry page.');
  const html = await index.clone().text();
  // The generated page loads these files before the worker can see their requests.
  const bundled = [...new Set(Array.from(html.matchAll(/\b(?:src|href)="(\.\/assets\/[\w.-]+\.(?:js|css))"/g), match => match[1]))];
  const cache = await caches.open(CACHE);
  await cache.addAll(['./favicon.svg','./manifest.webmanifest','./icon-192.png','./icon-512.png', ...bundled]);
  await cache.put('./index.html', index);
  await self.skipWaiting();
}

self.addEventListener('install', event => event.waitUntil(cacheFirstVisit()));
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('college-town-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    // Until a replacement installs successfully, the cached page must match the installed assets.
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match('./index.html')) || Response.error();
    }));
    return;
  }
  event.respondWith(fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {}));
    }
    return response;
  }).catch(async () => (await caches.match(request)) || Response.error()));
});
