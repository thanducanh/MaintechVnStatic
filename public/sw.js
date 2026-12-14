// Lightweight PWA Service Worker for Maintech ERP (v3 — Web Push enabled)
// Caches static PWA icons for instant install; handles real-time Web Push notifications.
const CACHE_NAME = "maintech-erp-static-v4";
const STATIC_ASSETS = ["/icons/icon-192.png", "/icons/icon-512.png", "/icons/badge-96.png", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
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
  const url = new URL(event.request.url);
  if (event.request.method === "GET" && STATIC_ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
  }
});

// Real-time Web Push notification handler (works even when app/browser is closed!)
self.addEventListener("push", (event) => {
  let data = {
    title: "Maintech Vietnam ERP",
    body: "Bạn có thông báo mới từ hệ thống quản trị.",
    url: "/admin",
    tag: "maintech-notification",
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    }
  } catch {
    if (event.data) {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon || "/icons/icon-192.png",
      badge: data.badge || "/icons/badge-96.png",
      tag: data.tag || "maintech-notification",
      vibrate: [200, 100, 200],
      renotify: true,
      data: { url: data.url || "/admin" },
    })
  );
});

// Focus existing Admin ERP window or open the target URL when user taps notification
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/admin";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
