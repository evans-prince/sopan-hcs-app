// Service worker: caches the app's own files so it opens offline. Map tiles and outside tools still need the internet.
const VERSION = 'sopan-v26';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'js/app.js', 'js/db.js', 'js/state.js', 'js/ui.js', 'js/timer.js', 'js/srs.js', 'js/gemini.js', 'js/notify.js', 'js/pdfview.js', 'js/reader.js', 'js/known.js', 'js/preview.js', 'js/youtube.js', 'js/data/mapsets.js', 'js/data/mapinfo.js', 'js/mapteach.js', 'js/csatgen.js', 'js/views/drill.js', 'js/views/examples.js', 'js/data/examples.js', 'js/data/human.js', 'js/cardtree.js', 'js/levels.js', 'js/mistakes.js', 'js/views/mistakes.js', 'js/data/webquiz.js', 'js/data/library.js', 'js/earthmods.js', 'js/views/explore.js',
  'js/data/syllabus.js', 'js/data/tools.js', 'js/data/content.js', 'js/data/materials.js', 'js/data/mains.js',
  ...['today', 'syllabus', 'graph', 'topic', 'timer', 'revision', 'quiz', 'exam', 'notes', 'books', 'progress', 'timeline', 'earth', 'maps', 'news', 'tools', 'settings'].map(v => `js/views/${v}.js`),
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // network first for the app's files (so updates show), cache as fallback offline
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data?.url || './';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => { const c = cs[0]; if (c) { c.focus(); c.navigate?.(url); } else self.clients.openWindow(url); }));
});
