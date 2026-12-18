const CACHE_NAME = "aleclube-v155";
const CACHE_PREFIX = "aleclube-";
const STATIC_CDN_HOSTS = new Set([
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "cdnjs.cloudflare.com"
]);

const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./logo.png",
  "./logo-192.png",
  "./logo-512.png",
  "./logo-maskable-512.png",
  "./logo-progov.png",
  "./logo-progov-192.png",
  "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Playfair+Display:wght@700&display=swap",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
];

function isCacheAllowed(url) {
  return url.origin === self.location.origin || STATIC_CDN_HOSTS.has(url.hostname.toLowerCase());
}

function shouldBypass(url, request) {
  if (!isCacheAllowed(url)) return true;

  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();

  if (
    host.includes("firebaseio.com") ||
    host.includes("firestore.googleapis.com") ||
    host.includes("identitytoolkit.googleapis.com") ||
    host.includes("securetoken.googleapis.com") ||
    host.includes("firebasestorage.googleapis.com") ||
    host.includes("cloudfunctions.net") ||
    host.includes("firebaseapp.com") ||
    host.includes("wa.me") ||
    host.includes("whatsapp.com")
  ) return true;

  if (
    path.startsWith("/api/") ||
    path.includes("/__/auth/") ||
    path.includes("/firestore/") ||
    path.includes("/.well-known/")
  ) return true;

  if (request.method !== "GET") return true;
  if (request.headers.has("authorization")) return true;

  return false;
}

async function putIfCacheable(cache, request, response) {
  if (!response || request.method !== "GET") return;
  if (!(response.ok || response.type === "opaque")) return;

  try {
    await cache.put(request, response.clone());
  } catch (error) {
    console.warn("[SW] Não foi possível atualizar o cache:", request.url, error);
  }
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await Promise.allSettled(ASSETS_TO_CACHE.map(async asset => {
      const url = new URL(asset, self.location.href);
      if (!isCacheAllowed(url)) return;

      const request = new Request(url.href, { method: "GET", cache: "reload" });
      const response = await fetch(request);

      if (response.ok || response.type === "opaque") {
        await cache.put(request, response.clone());
      }
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(keys.map(key => {
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) {
        return caches.delete(key);
      }
      return Promise.resolve(false);
    }));

    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (shouldBypass(url, request)) return;

  const isNavigation =
    request.mode === "navigate" ||
    (request.headers.get("accept") || "").includes("text/html");

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    if (isNavigation) {
      try {
        const response = await fetch(request, { cache: "no-store" });
        await putIfCacheable(cache, request, response);
        return response;
      } catch (error) {
        return (
          await cache.match(request) ||
          await cache.match("./index.html") ||
          await cache.match("./") ||
          Response.error()
        );
      }
    }

    const cached = await cache.match(request);
    const network = fetch(request, { cache: "no-store" })
      .then(response => putIfCacheable(cache, request, response).then(() => response))
      .catch(() => cached);

    return cached || await network;
  })());
});

self.addEventListener("message", event => {
  if (event.data && event.data.tipo === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
