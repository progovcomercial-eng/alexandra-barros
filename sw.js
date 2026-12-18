/* ALE CLUBE — cache isolado e seguro para recursos estáticos. */
const CACHE_NAME = 'aleclube-v2';
const APP_SHELL = ['./', './index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('aleclube-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  // O cache do aplicativo nunca deve interceptar envios ou outras operações.
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Só armazenamos recursos da própria origem. Firebase e serviços externos
  // continuam sendo acessados diretamente pela rede.
  if (url.origin !== self.location.origin) return;

  // Não armazenar endpoints de API, autenticação ou dados dinâmicos.
  if (/\/((api|__/auth|firestore|storage)\/)/i.test(url.pathname)) return;

  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (!response.ok || response.type !== 'basic') return response;
          const copy = response.clone();
          return caches.open(CACHE_NAME)
            .then((cache) => cache.put('./index.html', copy))
            .then(() => response);
        })
        .catch(async () => {
          return (await caches.match(request)) || (await caches.match('./index.html')) || Response.error();
        })
    );
    return;
  }

  // Cache-first apenas para arquivos estáticos locais; só grava respostas válidas.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((response) => {
        if (!response.ok || response.type !== 'basic') return response;
        const copy = response.clone();
        return caches.open(CACHE_NAME)
          .then((cache) => cache.put(request, copy))
          .then(() => response);
      });
    })
  );
});
