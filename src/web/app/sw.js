// Lets the installed game open without internet.
// The network comes first, so a new version shows up the next time the game is opened. The saved copy is used when there
// is no network, or when it is too slow. The whole game is one file, so a saved copy never mixes two versions
const CACHE = 'chess-fun-tutorial';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const PATIENCE = 2500;

// 'no-cache' asks the server whether the file changed, instead of trusting the browser's own cache
const fresh = url => fetch(url, { cache: 'no-cache' });

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE)
    .then(cache => cache.addAll(FILES.map(url => new Request(url, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? self.registration.scope : url.origin + url.pathname;

  const network = fresh(key).then(async res => {
    if (!res.ok) throw new Error(`${res.status} ${key}`);
    const copy = res.clone();
    await caches.open(CACHE).then(cache => cache.put(key, copy)).catch(() => {});   // A full disk must not block the game
    return res;
  });
  e.waitUntil(network.catch(() => {}));      // A slow download still finishes, and is ready for the next time

  e.respondWith((async () => {
    const saved = await caches.match(key, { cacheName: CACHE });
    if (!saved) return network;
    const slow = new Promise(done => setTimeout(done, PATIENCE, saved));
    return Promise.race([network.catch(() => saved), slow]);
  })());
});
