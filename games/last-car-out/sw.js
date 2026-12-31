// Keeps the whole game on the device so it opens without internet.
// Raise the number in CACHE with every change to the game, and list every file here.
// The new version is saved in the background and shows up the next time the game is opened.
// All files change together, so an old file never runs with a new one.
const CACHE = 'last-car-out-4';
const FILES = ['./', 'style.css', 'rules.js', 'levels.js', 'lang.js', 'art.js', 'looks.js', 'board.js', 'lessons.js', 'game.js', 'fonts/baloo-2.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('last-car-out-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(saved => saved || fetch(e.request)));
});
