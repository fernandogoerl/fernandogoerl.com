// Stuck Car is now Last Car Out, in games/last-car-out/. This clears the old saved copy and retires itself.
// Stars are kept: they are in localStorage, which both addresses share.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('stuck-car-')).map(k => caches.delete(k))))
  .then(() => self.registration.unregister())
  .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
  .then(pages => pages.filter(p => p.url.includes('/games/stuck-car')).forEach(p => p.navigate('/games/last-car-out/')))));
