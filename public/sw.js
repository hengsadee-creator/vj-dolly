const CACHE_NAME = "vj-dolly-pwa-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      const scopeUrl = self.registration.scope;
      return cache
        .addAll([
          scopeUrl,
          `${scopeUrl}icons/icon-192.png`,
          `${scopeUrl}icons/icon-512.png`,
        ])
        .catch(() => {});
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Network-first strategy for fresh content with offline fallback for installed PWA
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/")) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

// Handle Web Push payloads when a push server is connected
self.addEventListener("push", (event) => {
  let payload = {
    title: "VJ Dolly LIVE Now! 💕",
    body: "Dolly (@naomimouymumu) or @TOP-1919 is live on TikTok — tap to join!",
    url: "https://www.tiktok.com/@naomimouymumu/live",
  };
  try {
    if (event.data) {
      payload = { ...payload, ...event.data.json() };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text();
    }
  }

  const scopeUrl = self.registration.scope;
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: `${scopeUrl}icons/icon-192.png`,
      badge: `${scopeUrl}icons/icon-badge-96.png`,
      vibrate: [180, 90, 180],
      tag: "vj-dolly-live-alert",
      renotify: true,
      data: { url: payload.url },
    })
  );
});

// Clicking any notification opens TikTok LIVE room directly (or focuses app)
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    event.notification?.data?.url ||
    "https://www.tiktok.com/@naomimouymumu/live";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url === targetUrl && "focus" in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
