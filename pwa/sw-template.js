/* Service worker of the Quran app. Built by pwa/plugin.js, which fills in the constants. */
const SHELL_CACHE = 'quran-shell-__SHELL_VERSION__';
const MUSHAF_CACHE = '__MUSHAF_CACHE__';
const RUNTIME_CACHE = 'quran-runtime-v1';
const SHELL_FILES = __SHELL_FILES__;

const scopeUrl = (path) => new URL(path, self.registration.scope).href;
const INDEX = () => scopeUrl('index.html');

/** Hosts can answer a missing file with index.html (status 200). Never store that as data. */
const isGood = (res) => res && res.status === 200 && !(res.headers.get('content-type') || '').includes('text/html');

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      cache.addAll(SHELL_FILES.map((f) => new Request(scopeUrl(f), { cache: 'reload' })))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = [SHELL_CACHE, MUSHAF_CACHE, RUNTIME_CACHE];
      for (const name of await caches.keys()) {
        if (name.startsWith('quran-') && !keep.includes(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })()
  );
});

// The page asks for this only after the reader pressed "update"
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request.url);
  if (hit) return hit;
  const res = await fetch(request);
  if (isGood(res)) cache.put(request.url, res.clone()).catch(() => {});
  return res;
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(RUNTIME_CACHE);
  const hit = await cache.match(event.request.url);
  const fresh = fetch(event.request).then((res) => {
    if (isGood(res)) cache.put(event.request.url, res.clone()).catch(() => {});
    return res;
  });
  if (!hit) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  return hit;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') {
      event.respondWith(caches.match(INDEX(), { cacheName: SHELL_CACHE }).then((hit) => hit || fetch(request)));
      return;
    }
    if (/\/(data\/pages|fonts\/madinah)\//.test(url.pathname)) {
      event.respondWith(cacheFirst(request, MUSHAF_CACHE));
      return;
    }
    event.respondWith(caches.match(request.url, { cacheName: SHELL_CACHE }).then((hit) => hit || fetch(request)));
    return;
  }

  if (/^(api\.quran\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname)) {
    event.respondWith(staleWhileRevalidate(event));
  }
});
