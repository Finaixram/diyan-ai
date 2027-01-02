// DIYAN app service worker: keeps the app and the pet films on the phone, so it opens fast and works without the network.
// Chats and AI answers are never kept here.
// 4.44 (Ram, Jan 2: "need more free from hang", "And opening also"): before, every opening asked the network for each of about 50 files first.
//   the page    the network may answer for 0.9 s, then the kept copy opens and the new one is stored for next time
//   everything  from the phone at once. index.html names its scripts with the version (pet.js?v=...), so a page always gets its own scripts
//   films, pictures, sounds: kept from version to version, and looked up again once after each new version, in the background
const V = "4.45", CACHE = "diyan-app-v4-45", MEDIA = "diyan-media-1", MEDIA_FILE = /\.(webm|mp4|webp|jpg|png|mp3)$|\/pet\/.*\.json$/;
const SHELL = ["./", "manifest.json", ...["boot.js", "memory-guard.js", "lock.js", "pet.js"].map(f => f + "?v=" + V)];
const FIRST = ["avatar2.webp", "avatar2-hd.webp", "avatar2w-hd.webp", "blink6.jpg", "blink6-mask.png", "still_live.webm", "loop.webm", "loop_rev.webm", "icon-192.png"];
self.addEventListener("install", e => e.waitUntil((async () => {
  await (await caches.open(CACHE)).addAll(SHELL.map(u => new Request(u, { cache: "no-cache" })));
  const m = await caches.open(MEDIA), had = await Promise.all(FIRST.map(f => m.match(f))); await Promise.all(FIRST.filter((f, i) => !had[i]).map(f => m.add(f).catch(() => {})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil(
  caches.open(MEDIA).then(m => m.keys().then(k => Promise.all(k.filter(q => /\/pet\/\w+\/(bump|knock|home|glass)\.\w+$/.test(q.url)).map(q => m.delete(q))))).catch(() => {}).then(() => caches.keys()).then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.registration.navigationPreload && self.registration.navigationPreload.enable()).then(() => self.clients.claim())));

const late = ms => new Promise(r => setTimeout(r, ms));
function page(e) {
  const net = Promise.resolve(e.preloadResponse).then(r => r || fetch(e.request)).then(r => [r, r.ok && !r.redirected ? r.clone() : null]);
  e.waitUntil(net.then(([, copy]) => copy && caches.open(CACHE).then(c => c.put("./", copy))).catch(() => {}));
  return caches.open(CACHE).then(c => c.match("./")).then(old => old ? Promise.race([net.then(([r]) => r, () => old), late(900).then(() => old)]) : net.then(([r]) => r));
}
async function script(e) { const c = await caches.open(CACHE), had = await c.match(e.request); if (had) return had; const r = await fetch(e.request).catch(() => null); if (!r) return (await c.match(e.request, { ignoreSearch: true })) || Response.error(); if (r.ok) e.waitUntil(c.put(e.request, r.clone())); return r; }
// a film player asks for a part of the file ("bytes=100-"): cut it from the kept copy
async function part(r, range) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(range || ""); if (!m || !(m[1] || m[2])) return r; const b = await r.blob(), n = b.size, from = m[1] ? +m[1] : Math.max(0, n - m[2]), to = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (from >= n || from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${n}` } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { "Content-Type": r.headers.get("content-type") || "application/octet-stream", "Content-Range": `bytes ${from}-${to}/${n}`, "Content-Length": to + 1 - from, "Accept-Ranges": "bytes" } });
}
const asked = new Set();
async function media(e) {
  const url = e.request.url.split("?")[0], range = e.request.headers.get("range"), m = await caches.open(MEDIA), had = await m.match(url);
  if (had) { e.waitUntil(again(m, url, had)); return part(had, range); }
  if (!range) { const r = await fetch(e.request); if (r.ok) e.waitUntil(m.put(url, r.clone()).catch(() => {})); return r; }   // a full phone simply does not keep it
  if (!asked.has(url)) { asked.add(url); e.waitUntil(late(6000).then(() => fetch(url)).then(r => r.ok && m.put(url, r)).catch(() => {}).then(() => asked.delete(url))); }   // the player gets its part now, the whole file is fetched once for next time
  return fetch(e.request);
}
async function again(m, url, had) {   // once for each version: only a file with a new etag is written
  const c = await caches.open(CACHE), mark = url + "?seen"; if (asked.has(mark) || await c.match(mark)) return; asked.add(mark); await late(8000);
  const r = await fetch(url, { cache: "no-cache" }).catch(() => null); asked.delete(mark); if (!r || !r.ok) return;
  if (r.headers.get("etag") !== had.headers.get("etag")) await m.put(url, r); else if (r.body) await r.body.cancel(); await c.put(mark, new Response(""));
}
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/sb/") || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;   // AI, sign-in, database, brain: always live
  if (e.request.mode === "navigate") { if (/[?&](code|error|error_description|token)=/.test(url.search)) return; return e.respondWith(page(e)); }   // a sign-in link always goes to the network
  e.respondWith(MEDIA_FILE.test(url.pathname) ? media(e) : script(e));
});
