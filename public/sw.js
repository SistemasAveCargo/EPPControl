self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Permite que la app funcione siempre con datos frescos desde Apps Script
  event.respondWith(fetch(event.request));
});