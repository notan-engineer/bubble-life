const VERSION = "e91b122a5be5";
const CACHE = "bubble-life-" + VERSION;
const SCOPE = self.registration.scope;
const SHELL = ["./", "Build/WebGL.loader.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "favicon-32.png", "favicon-48.png", "icon-maskable-512.png", "loading_bubble.webp", "download_night.png", "fonts/Nunito-SemiBold.ttf", "fonts/Nunito-ExtraBold.ttf"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE)
    .then(store => store.addAll(SHELL.map(u => new Request(u, { cache: "no-cache" }))))
    .then(() => { if (!self.registration.active) return self.skipWaiting(); })));
self.addEventListener("message", e => { if (e.data === "take-over") self.skipWaiting(); });

self.addEventListener("activate", e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("bubble-life-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(SCOPE)) return;
  const path = new URL(req.url).pathname;
  if (path.includes("/Build/") || /\.(png|webp|webmanifest|ttf)$/.test(path)) {
    e.respondWith(caches.open(CACHE).then(store => store.match(req).then(hit => hit ||
      fetch(req, { cache: "no-cache" }).then(r => { if (r.ok) store.put(req, r.clone()); return r; }))));
  } else if (req.mode === "navigate") {
    e.respondWith(fetch(req, { cache: "no-cache" })
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(store => store.put(SCOPE, copy)); } return r; })
      .catch(() => caches.open(CACHE).then(store => store.match(SCOPE)).then(hit => hit || Response.error())));
  }
});
