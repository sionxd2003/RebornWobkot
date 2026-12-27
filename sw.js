/* Change this version whenever a deployed file changes. */
const VERSION = 'vista-glass-2';
const BASE = new URL('./', self.location.href);
const PREFIX = 'wobkot-' + BASE.pathname + '-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './vista.jpeg',
  './icons/start.png', './icons/goldhen.png', './icons/ps4hen.png', './icons/nexhen.png',
  './', './index.html', './offline.js', './sw.js',
  './src/main.js', './src/misc.js', './src/kernel.js', './src/lapse.js',
  './src/thread.js', './src/userland.js', './src/worker.js',
  './src/ps4/afterglow.js', './src/ps4/impl.js', './src/ps4/goldhen.bin',
  './src/ps4/hen.bin', './src/ps4/nexHEN-PS4.bin', './src/ps4/rebornhen.bin',
  './src/ps5/impl.js', './src/ps5/relapse.js'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    FILES.map(path => new Request(new URL(path, BASE).href, {cache: 'reload'}))
  )));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(PREFIX) && key !== CACHE)
    .map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.open(CACHE).then(cache => cache.match('./index.html'))));
    return;
  }
  event.respondWith(caches.open(CACHE).then(cache => cache.match(request))
    .then(cached => cached || fetch(request)));
});
