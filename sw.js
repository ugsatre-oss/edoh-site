/* Service worker ORACLE-90 : coque PWA hors-ligne, API toujours en direct.
   Les URL sont résolues relativement au dossier du service worker : l'application
   fonctionne à la racine (http://127.0.0.1:8790/, https://edoh.tech/) comme dans
   un sous-dossier (https://ugsatre.github.io/edoh-site/). */
const CACHE_VERSION = "oracle90-v1.2.0-2";
const SCOPE_URL = new URL("./", self.location.href).href;

function scopeUrl(rel) {
  return new URL(rel, SCOPE_URL).href;
}

const CORE_ASSETS = [
  "",
  "offline.html",
  "static/style.css",
  "static/app.js",
  "manifest.webmanifest",
  "favicon.svg",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png"
].map(scopeUrl);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    // Chaque ressource est mise en cache indépendamment pour ne pas bloquer l'installation.
    await Promise.all(CORE_ASSETS.map((url) =>
      cache.add(new Request(url, { cache: "reload" })).catch(() => null)
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith("oracle90-") && key !== CACHE_VERSION)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function offlineJson() {
  return new Response(
    JSON.stringify({ ok: false, hors_ligne: true, erreur: "Serveur local injoignable (hors ligne)." }),
    { status: 503, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // API : jamais de cache, le serveur local reste la seule source de vérité.
  if (url.pathname.includes("/api/")) {
    event.respondWith(fetch(request).catch(() => offlineJson()));
    return;
  }

  // Navigation : réseau d'abord, puis coque en cache, puis page hors-ligne.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_VERSION);
          cache.put(SCOPE_URL, response.clone()).catch(() => null);
        }
        return response;
      } catch (e) {
        const cache = await caches.open(CACHE_VERSION);
        return (await cache.match(SCOPE_URL)) ||
          (await cache.match(scopeUrl("offline.html"))) ||
          new Response("ORACLE-90 — hors ligne", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
    return;
  }

  // Ressources statiques : cache d'abord, réseau en secours, puis mise en cache.
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_VERSION);
        cache.put(request, response.clone()).catch(() => null);
      }
      return response;
    } catch (e) {
      if (request.destination === "document") {
        const cache = await caches.open(CACHE_VERSION);
        return (await cache.match(scopeUrl("offline.html"))) ||
          new Response("ORACLE-90 — hors ligne", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
      return new Response("", { status: 504, statusText: "Hors ligne" });
    }
  })());
});
