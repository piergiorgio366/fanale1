// public/sw.js - Service Worker per Web Push notifications

self.addEventListener("install", (e) => {
  console.log("[SW] Installato");
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  console.log("[SW] Attivato");
  e.waitUntil(clients.claim());
});

// Ricezione notifica push
self.addEventListener("push", (e) => {
  console.log("[SW] Push ricevuto:", e.data?.text());

  let data = {
    title: "🎟️ Nuovo biglietto!",
    body: "Controlla subito Fansale.",
    url: "https://www.fansale.it/tickets/all/olly/785187",
    icon: "/icon.png",
    badge: "/badge.png",
  };

  try {
    data = { ...data, ...JSON.parse(e.data.text()) };
  } catch {}

  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon,
      badge: data.badge,
      tag: "fansale-ticket",
      renotify: true,
      requireInteraction: true,
      data: { url: data.url },
      actions: [
        { action: "open", title: "Vedi biglietto →" },
        { action: "close", title: "Chiudi" },
      ],
      vibrate: [200, 100, 200],
    })
  );
});

// Click sulla notifica
self.addEventListener("notificationclick", (e) => {
  e.notification.close();

  const url = e.notification.data?.url || "https://www.fansale.it/tickets/all/olly/785187";

  if (e.action === "close") return;

  e.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // Porta in primo piano una tab già aperta
        for (const client of clientList) {
          if (client.url === url && "focus" in client) {
            return client.focus();
          }
        }
        // Oppure apri una nuova tab
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
});
