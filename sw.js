// Service Worker — AleClube / Progov
// IMPORTANTE: a cada nova versão publicada, suba a versão do cache
// (aleclube-v9 -> v10 -> v11...) para o index novo não ficar preso no antigo.
const CACHE_NAME = 'aleclube-v15';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './favicon.ico',
  './logo.png',
  './logo-192.png',
  './logo-512.png',
  './logo-progov.png',
  './logo-progov-192.png',
  'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Playfair+Display:wght@700&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(
        // Item a item: um asset ausente (favicon/logo) não derruba o resto.
        ASSETS_TO_CACHE.map((url) =>
          cache.add(url).catch((err) => console.warn('[SW] Não cacheou:', url, err && err.message))
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : undefined))))
      .then(() => self.clients.claim())
  );
});

function ignorar(url) {
  return url.hostname.includes('firebaseio.com')
    || url.hostname.includes('firestore.googleapis.com')
    || url.hostname.includes('wa.me')
    || url.hostname.includes('google.com')
    || url.hostname.includes('gstatic.com');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Só GET pode ir para o cache (caches.put em POST gera erro).
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (ignorar(url)) return;

  // Navegação/HTML: network-first, com fallback offline para o index em cache.
  const ehNavegacao = request.mode === 'navigate'
    || (request.headers.get('accept') || '').includes('text/html');
  if (ehNavegacao) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
          return response;
        })
        .catch(async () => (await caches.match(request))
          || (await caches.match('./index.html'))
          || (await caches.match('./')))
    );
    return;
  }

  // Assets (CSS/fontes/imagens/JS): stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const rede = fetch(request)
        .then((response) => {
          if (response && (response.status === 200 || response.type === 'opaque')) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);
      return cached || rede;
    })
  );
});
