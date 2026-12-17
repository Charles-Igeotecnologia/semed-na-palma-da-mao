// SEMED na Palma da Mão — service worker
// Atualize VERSAO (e o ?v= de css/js aqui e no index.html) a cada nova publicação.
const VERSAO = 'semed-v2-2026-12-17b';
const SHELL = [
  './', 'index.html', 'css/app.css?v=2026-12-17b', 'js/app.js?v=2026-12-17b', 'manifest.json',
  'vendor/leaflet/leaflet.css', 'vendor/leaflet/leaflet.js',
  'vendor/markercluster/MarkerCluster.css', 'vendor/markercluster/leaflet.markercluster.js', 'vendor/qrcode.min.js',
  'data/escolas.js', 'data/bairros.js', 'data/localidades.js', 'data/versao.json',
  'img/logo-pmm-escura.png', 'img/logo-pmm-branca.png', 'icons/icon-192.png'
];
const TILES = 'semed-tiles';
const MAX_TILES = 1500;

self.addEventListener('install', (e) => {
  // cache: 'reload' ignora o cache HTTP do navegador e garante os arquivos novos
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO && k !== TILES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
async function limitar(cache) {
  const ks = await cache.keys();
  for (let i = 0; i < ks.length - MAX_TILES; i++) await cache.delete(ks[i]);
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.includes('arcgisonline')) {
    e.respondWith(caches.open(TILES).then(async (c) => {
      const hit = await c.match(req);
      const rede = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { c.put(req, r.clone()); limitar(c); } return r; }).catch(() => hit);
      return hit || rede;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/data/')) {
    e.respondWith(fetch(req).then((r) => { const cp = r.clone(); caches.open(VERSAO).then((c) => c.put(req, cp)); return r; }).catch(() => caches.match(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: url.pathname.endsWith('/') || url.pathname.endsWith('index.html') }).then((h) => h || fetch(req)));
});
