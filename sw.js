/* DualDeck PWA - service worker */
const VER = 'dualdeck-v5';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
/* bibliotecas externas que o app usa: ficam guardadas após o primeiro carregamento com internet */
const CDN = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const save = (req, res) => {
  if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VER).then(c => c.put(req, copy)); }
  return res;
};
const staleWhileRevalidate = req =>
  caches.match(req).then(hit => {
    const net = fetch(req).then(res => save(req, res)).catch(() => hit);
    return hit || net;
  });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') {
      /* abre sempre a versão mais nova quando há internet; sem internet usa a guardada */
      e.respondWith(fetch(req).then(res => save('./index.html', res)).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
    } else {
      e.respondWith(staleWhileRevalidate(req));
    }
  } else if (CDN.includes(url.hostname)) {
    e.respondWith(staleWhileRevalidate(req));
  }
  /* PeerJS (conexão entre os celulares) não passa pelo cache */
});
