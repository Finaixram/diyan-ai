// DIYAN app service worker: caches the app shell so it opens fast and installs as an app.
// Chats and AI answers are never cached here.
const CACHE = "diyan-app-v4-16";
const SHELL = ["./", "index.html", "manifest.json", "avatar.jpg", "avatar-hd.jpg", "blink.jpg", "blink-mask.png", "face_idle.mp4", "face_brow.mp4", "face_wink.mp4", "face_tilt.mp4", "face_grin.mp4", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.headers.has("range")) return;   // video byte ranges: straight from the network
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/sb/")) return;   // AI, sign-in, database, brain: always live
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request)));
});
