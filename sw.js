// Service worker of QR AIQ: ONLY shows the ⏰ push notifications.
// No fetch handler and no cache on purpose: nothing of the app is stored on the device.
// iOS revokes the permission if a push arrives and no notification is shown inside waitUntil.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let n = {};
  try { n = event.data.json().notification || {}; } catch (e) { /* show the default text */ }
  event.waitUntil(self.registration.showNotification(n.title || "QR AIQ", {
    body: n.body || "Έχεις μια ειδοποίηση.",
    icon: "icons/icon-192.png",
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window" });
    if (open.length) return open[0].focus();
    return self.clients.openWindow("./");
  })());
});
