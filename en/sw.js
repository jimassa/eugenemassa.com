// Keeps the reader working offline. The version changes whenever the texts or the page change,
// so phones fetch the new texts on their next visit.
const CACHE = "apgr-en-da0b77fcdd";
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

const LANG = "en";
const MONTHS = LANG === "en"
  ? ["January","February","March","April","May","June","July","August","September","October","November","December"]
  : ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
async function todayEntries() {
  try { const r = await fetch("entries.json", { cache: "no-cache" }); if (r.ok) return await r.json(); } catch (e) {}
  const hit = await caches.match("entries.json", { ignoreSearch: true });
  return hit ? hit.json() : [];
}
self.addEventListener("push", (e) => {
  e.waitUntil(todayEntries().catch(() => []).then((list) => {
    const d = new Date(), k = String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const x = list.find((y) => y.k === k) || list.find((y) => y.k > k) || null;
    const day = LANG === "en" ? MONTHS[d.getMonth()] + " " + d.getDate() : (d.getDate() === 1 ? "1er" : d.getDate()) + " " + MONTHS[d.getMonth()];
    const title = x ? x.titre : (LANG === "en" ? "Today's meditation" : "La méditation du jour");
    const body = (LANG === "en" ? "Today, " : "Aujourd'hui, ") + day + (x && x.texte ? " · " + x.texte : "");
    return self.registration.showNotification(title, {
      body, icon: "icons/icon-192.png", badge: "icons/favicon-32.png", tag: "jour", renotify: true,
      data: { url: "./" + (x ? "#jour-" + x.k : "") },
    });
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  // prefer an open window of the installed app (its address carries ?app=1); never a browser tab,
  // so on a phone with the app installed the meditation opens in the app
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
    const app = wins.find((w) => w.url.startsWith(self.registration.scope) && new URL(w.url).searchParams.has("app"));
    if (app) return app.navigate(new URL(url).pathname + "?app=1" + new URL(url).hash).then((c) => (c || app).focus());
    return self.clients.openWindow(url);
  }));
});
