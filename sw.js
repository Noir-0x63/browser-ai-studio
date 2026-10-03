const CACHE_NAME = "studio-pwa-v24-stickers";
const ASSETS = [
  "/",
  "/index.html",
  "/app.js",
  "/storage-manager.js",
  "/memory-core.js",
  "/memory-store.js",
  "/memory-pipeline.js",
  "/context-compaction.js",
  "/agent-runtime.js",
  "/token-telemetry.js",
  "/web-tools.js",
  "/sticker-system.js",
  "/app-config.js",
  "/styles/base.css",
  "/styles/sidebar.css",
  "/styles/conversation.css",
  "/styles/panels.css",
  "/styles/mobile.css",
  "/manifest.json",
  "/marked.min.js",
  "/node_modules/dompurify/dist/purify.es.mjs",
  "/katex.min.js",
  "/katex.min.css",
  "/prism.min.js",
  "/prism.min.css",
  "/icon-192.png",
  "/icon-512.png",
  "/fonts/inter-400.woff2",
  "/fonts/inter-500.woff2",
  "/fonts/inter-600.woff2"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(console.warn)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.url.includes("generativelanguage.googleapis.com")) {
    return;
  }

  // Network-first with cache fallback for navigation / HTML documents
  if (event.request.mode === "navigate" || event.request.destination === "document") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-first with network fallback for static assets
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && event.request.method === "GET") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
