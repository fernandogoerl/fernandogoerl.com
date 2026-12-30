// The old version of this site kept its files in the browser. This clears them and retires itself.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => !k.startsWith('last-car-out-')).map(k => caches.delete(k))))
  .then(() => self.registration.unregister())
  .then(() => self.clients.matchAll({ type: 'window' }))
  .then(pages => pages.forEach(p => p.navigate(p.url)))));
