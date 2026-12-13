const CACHE_NAME = "vj-dolly-pwa-v3";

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

// Background Web Push -> wakes phone with 1-tap action straight to LIVE / Chat / Custom Announcement URL
self.addEventListener("push", (event) => {
  let payload = {
    title: "🔴 VJ Dolly LIVE Now! 💕",
    body: "Dolly (@naomimouymumu) is LIVE on TikTok — tap to jump straight in!",
    url: "https://www.tiktok.com/@naomimouymumu/live",
    tag: "vj-dolly-live-alert",
    actionTitle: "🔴 Join LIVE Now",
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
      vibrate: [220, 100, 220, 100, 260],
      tag: payload.tag || "vj-dolly-live-alert",
      renotify: true,
      requireInteraction: true,
      actions: [
        {
          action: "open_target",
          title: payload.actionTitle || "✨ เปิดดูเลย",
        },
      ],
      data: { url: payload.url },
    })
  );
});

// 1-Tap Notification Click -> opens TikTok LIVE room directly without intermediate hops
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
