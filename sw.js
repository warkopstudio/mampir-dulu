// Service worker: simpan semua file game agar bisa dimainkan offline.
const CACHE = 'mampir-dulu-v1.6.1';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/main.js', './js/game.js', './js/data.js', './js/render.js', './js/art.js', './js/ui.js', './js/ekstra.js', './js/simpanan.js', './js/audio.js', './js/analytics.js', './js/kode-bersama.js', './js/traktir.js',
  './icons/icon-192.png', './icons/icon-512.png', './tools/bot.mjs',
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // jaringan dulu, lalu cadangan dari cache saat offline. 'no-cache' = selalu tanya server, supaya file lama dan baru tidak tercampur setelah rilis
  const segar = e.request.mode === 'navigate' || /\.(js|mjs|css|webmanifest)$/.test(url.pathname);
  e.respondWith((segar ? fetch(e.request, { cache: 'no-cache' }) : fetch(e.request)).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
