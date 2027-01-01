// DIYAN app service worker: caches the app shell so it opens fast and installs as an app.
// Chats and AI answers are never cached here.
const CACHE = "diyan-app-v4-43";
const SHELL = ["./", "index.html", "memory-guard.js", "lock.js", "boot.js", "pet.js", "manifest.json", "avatar.jpg", "avatar-hd.jpg", "avatar2.webp", "avatar2-hd.webp", "avatar2w-hd.webp", "blink.jpg", "blink-mask.png", "blink2.jpg", "blink2-mask.png", "still_live.webm", "loop.webm", "loop_rev.webm", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// write a file down only when it is new: writing all the pet films again (up to 27 MB) at every opening kept a slow phone busy for its first minute
const keep = (q, r) => caches.open(CACHE).then(async c => { const old = await c.match(q), tag = r.headers.get("etag"); if (old && tag && old.headers.get("etag") === tag) return r.body && r.body.cancel(); return r.status === 206 ? null : c.put(q, r); }).catch(() => {});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/sb/")) return;   // AI, sign-in, database, brain: always live
  e.respondWith(fetch(e.request).then(r => { keep(e.request, r.clone()); return r; })
    .catch(() => caches.match(e.request)));
});
