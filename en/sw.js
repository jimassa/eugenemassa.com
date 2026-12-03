// Keeps the reader working offline. The version changes whenever the texts or the page change,
// so phones fetch the new texts on their next visit.
const CACHE = "apgr-en-e6c1bc8b4b";
const FILES = ["./", "index.html", "entries.json", "manifest.webmanifest", "fonts/Cinzel-500.ttf", "fonts/Cinzel-600.ttf", "fonts/EBGaramond-400-italic.ttf", "fonts/EBGaramond-400.ttf", "fonts/EBGaramond-500-italic.ttf", "fonts/EBGaramond-500.ttf", "fonts/EBGaramond-600.ttf", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const url = new URL(e.request.url);
  const fresh = e.request.mode === "navigate" || url.pathname.endsWith("/entries.json") || url.pathname.endsWith("/index.html");
  if (fresh) {
    // the page and the texts: always the latest when online, the saved copy when offline
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html"))));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
