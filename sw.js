// Offline cache. Bump VERSION on every deploy so phones and PCs pick up the new files.
const VERSION = 'zs-v1';
const FILES = ['./', 'index.html', 'src/styles.css', 'src/app.js', 'src/engine.js', 'data/kjv.json',
  'vendor/pptxgen.bundle.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
});
