// Test only. Plain Push API, no Firebase SDK: every push must show a visible
// notification inside waitUntil, otherwise iOS revokes the subscription.
const LOG_CACHE = "push-test-log";

let logQueue = Promise.resolve();
function addToLog(title) {
  logQueue = logQueue.then(() => writeLog(title)).catch(() => {});
  return logQueue;
}

async function writeLog(title) {
  const cache = await caches.open(LOG_CACHE);
  const old = await cache.match("log");
  const list = old ? await old.json() : [];
  list.unshift({ title, at: Date.now() });
  await cache.put("log", new Response(JSON.stringify(list.slice(0, 20))));
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let n = {};
  try { n = event.data.json().notification || {}; } catch (e) { /* show the default text */ }
  const title = n.title || "Δοκιμή QR AIQ";
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, { body: n.body || "", icon: "../icons/icon-192.png" }),
    addToLog(title),
  ]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("./index.html"));
});
