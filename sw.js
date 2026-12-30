// Service worker: caches the app's own files so it opens offline. Map tiles and outside tools still need the internet.
const VERSION = 'sopan-v43';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'js/app.js', 'js/config.js', 'js/sync.js', 'js/install.js', 'js/views/account.js', 'js/views/install.js', 'icons/maskable-512.png', 'privacy.html', 'js/about.js', 'js/views/about.js', 'vendor/qrcode.mjs', 'js/db.js', 'js/state.js', 'js/target.js', 'js/ui.js', 'js/timer.js', 'js/srs.js', 'js/gemini.js', 'js/notify.js', 'js/pdfview.js', 'js/reader.js', 'js/known.js', 'js/reset.js', 'js/calc.js', 'js/wikimedia.js', 'js/views/calc.js', 'js/views/wiki.js', 'js/views/dictionary.js', 'js/theme.js', 'js/data/upsc.js', 'js/data/pretopic.js', 'js/data/hssc.js', 'js/data/hcsmains.js', 'js/data/hcsmains26.js', 'js/data/csat24.js', ...[72, 82, 83, 84, 86, 92, 93, 94].map(n => `img/csat24/q${n}.png`), 'js/data/harnotes.js', 'js/data/current.js', 'js/views/curnews.js', 'js/data/official.js', 'js/mainsai.js', 'js/views/mainsmock.js', 'js/views/official.js', 'js/attendance.js', 'js/views/theme.js', 'js/views/attendance.js', 'fonts/lexend.woff2', 'fonts/literata.woff2', 'fonts/nunito.woff2', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2', 'fonts/opendyslexic-400.woff2', 'fonts/opendyslexic-700.woff2', 'js/aiexplain.js', 'js/preview.js', 'js/youtube.js', 'js/data/mapsets.js', 'js/data/indialine.js', 'js/data/mapinfo.js', 'js/mapteach.js', 'js/csatgen.js', 'js/views/drill.js', 'js/views/examples.js', 'js/data/examples.js', 'js/data/human.js', 'js/cardtree.js', 'js/levels.js', 'js/mistakes.js', 'js/views/mistakes.js', 'js/data/webquiz.js', 'js/data/papers.js', 'js/data/govt.js', 'js/data/sky.js', 'js/data/plates.js', 'js/lab/stage.js', 'js/lab/space.js', 'js/lab/earth3d.js', 'js/lab/land.js', 'js/lab/tech.js', 'js/data/world.js', 'js/pastpapers.js', 'js/data/library.js', 'js/earthmods.js', 'js/views/explore.js',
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
