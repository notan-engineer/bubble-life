// Bubble Life web app: keeps the game's files on the phone so the app opens fast and works offline.
// It only answers for this site's own files (its folder), and only stores what the game page itself loads.
// Off switch: publish the sw.js that package_webapp.py --retire writes.
const VERSION = "9e3fa733277b";
const CACHE = "bubble-life-" + VERSION;
const SCOPE = self.registration.scope;

// The page and its small starter files load before the helper is in charge on the first visit, so it fetches
// them itself; the big game files are kept as the game loads them.
const SHELL = ["./", "Build/WebGL.loader.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE)
    .then(store => store.addAll(SHELL.map(u => new Request(u, { cache: "no-cache" }))))
    .then(() => { if (!self.registration.active) return self.skipWaiting(); })));   // first install only
self.addEventListener("message", e => { if (e.data === "take-over") self.skipWaiting(); });       // the page asks before the game starts

self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("bubble-life-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(SCOPE)) return;
  const path = new URL(req.url).pathname;
  if (path.includes("/Build/") || /\.(png|webmanifest)$/.test(path)) {
    // game files and icons: the version is in the store's name, so a stored copy always belongs to this version
    e.respondWith(caches.open(CACHE).then(store => store.match(req).then(hit => hit ||
      fetch(req, { cache: "no-cache" }).then(r => { if (r.ok) store.put(req, r.clone()); return r; }))));
  } else if (req.mode === "navigate") {
    // the page itself: fresh when online, the stored copy when offline
    e.respondWith(fetch(req, { cache: "no-cache" })
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(store => store.put(SCOPE, copy)); } return r; })
      .catch(() => caches.open(CACHE).then(store => store.match(SCOPE)).then(hit => hit || Response.error())));
  }
});
