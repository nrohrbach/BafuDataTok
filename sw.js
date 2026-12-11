// Minimaler Service Worker: App-Shell offline verfügbar, Daten (GraphQL, Kacheln) immer live.
const CACHE = 'datatok-v30';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-v7-192.png', 'icons/icon-v7-512.png',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css', 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  const own = u.origin === location.origin, lib = u.hostname === 'unpkg.com';
  if (r.method !== 'GET' || !(own || lib)) return;            // API und Kartenkacheln gehen direkt ans Netz
  // eigene Dateien immer beim Server prüfen, sonst liefert der HTTP-Cache (GitHub Pages: 10 Min.) alte Stände
  e.respondWith(fetch(r, own ? { cache: 'no-cache' } : {}).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
});
