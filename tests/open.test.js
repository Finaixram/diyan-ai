// node --test tests/   (Ram, Jan 2: "Diyan working slightly fine, need more free from hang" and "And opening also")
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("node:vm");
const read = f => fs.readFileSync(path.join(__dirname, "../app", f), "utf8"), page = read("index.html"), pet = read("pet.js"), sw = read("sw.js"), boot = read("boot.js");

// a small copy of the phone's own storage and network, to run the real service worker on
function phone({ net = {}, kept = {}, slow = 0 } = {}) {
  const stores = new Map(), on = {}, asked = [], base = "https://x.app/app/", abs = u => new URL(typeof u === "string" ? u : u.url, base).href;
  const open = async n => { if (!stores.has(n)) stores.set(n, new Map()); const m = stores.get(n), me = { match: async (u, o) => { const k = abs(u), hit = m.get(k) || (o && o.ignoreSearch && [...m].find(([x]) => x.split("?")[0] === k.split("?")[0])?.[1]); return hit && hit.clone(); }, put: async (u, r) => { m.set(abs(u), r); }, add: async u => me.put(u, await fetcher(u)), addAll: async l => { for (const u of l) await me.add(u); } }; return me; };
  const fetcher = async u => { const k = abs(u); asked.push(k); if (slow) await new Promise(r => setTimeout(r, slow)); const v = net[k.slice(base.length)]; if (v === undefined) throw new TypeError("offline"); return new Response(v, { headers: { etag: "e" + v, "content-type": "video/webm" } }); };
  const box = { URL, Response, Promise, Set, Request: function (u) { return { url: abs(u) }; }, location: { origin: "https://x.app" }, caches: { open, keys: async () => [...stores.keys()], delete: async k => stores.delete(k) }, fetch: fetcher, setTimeout: (f, ms) => setTimeout(f, ms / 10), self: { registration: { scope: base }, skipWaiting() {}, clients: { claim() {} }, addEventListener: (k, f) => { on[k] = f; } } };
  vm.runInNewContext(sw, box);
  const fire = async (k, e = {}) => { const all = []; let answer; on[k]({ ...e, waitUntil: p => all.push(p), respondWith: p => { answer = p; } }); const r = await answer; await new Promise(q => setTimeout(q, 5)); return { r, rest: () => Promise.all(all), none: answer === undefined }; };
  const get = (u, o = {}) => fire("fetch", { request: { url: abs(u), method: "GET", mode: o.mode || "no-cors", headers: new Headers(o.range ? { range: o.range } : {}) } });
  return { fire, get, asked, stores, open, ready: async () => { for (const [n, l] of Object.entries(kept)) for (const [u, v] of Object.entries(l)) await (await open(n)).put(u, new Response(v, { headers: { etag: "e" + v } })); } };
}
const APP = sw.match(/CACHE = "([^"]+)"/)[1];

test("the page opens from the phone when the network is slow or gone, and the new one is kept for next time", async () => {
  const p = phone({ net: { "": "new page" }, slow: 250, kept: { [APP]: { "./": "kept page" } } }); await p.ready(); const a = await p.get("./", { mode: "navigate" }); assert.strictEqual(await a.r.text(), "kept page"); await a.rest(); assert.strictEqual(await (await (await p.open(APP)).match("./")).text(), "new page");
  const q = phone({ net: { "": "new page" }, kept: { [APP]: { "./": "kept page" } } }); await q.ready(); assert.strictEqual(await (await q.get("./", { mode: "navigate" })).r.text(), "new page", "a quick network shows the new page at once");
  const o = phone({ kept: { [APP]: { "./": "kept page" } } }); await o.ready(); assert.strictEqual(await (await o.get("./", { mode: "navigate" })).r.text(), "kept page", "no network");
});
test("a sign-in link, chats and AI never come from the kept copies", async () => { const p = phone({ kept: { [APP]: { "./": "kept" } } }); await p.ready(); for (const u of ["./?code=1", "/api/chat", "/sb/auth"]) assert.ok((await p.get(u, { mode: u[0] === "." ? "navigate" : "cors" })).none, u); });
test("films play from the phone, also in parts, and only a changed film is written again", async () => {
  const p = phone({ net: { "pet/baby/idle.webm": "0123456789" }, kept: { "diyan-media-1": { "pet/baby/idle.webm": "0123456789" } } }); await p.ready();
  const a = await p.get("pet/baby/idle.webm"); assert.strictEqual(await a.r.text(), "0123456789"); await a.rest();
  const b = await p.get("pet/baby/idle.webm", { range: "bytes=4-" }); assert.strictEqual(b.r.status, 206); assert.strictEqual(b.r.headers.get("content-range"), "bytes 4-9/10"); assert.strictEqual(await b.r.text(), "456789"); await b.rest();
  assert.strictEqual(p.asked.length, 1, "looked up once for this version"); assert.strictEqual((await p.get("pet/baby/idle.webm", { range: "bytes=99-" })).r.status, 416);
  const c = phone({ net: { "loop.webm": "new" }, kept: { "diyan-media-1": { "loop.webm": "old" } } }); await c.ready(); const d = await c.get("loop.webm"); assert.strictEqual(await d.r.text(), "old"); await d.rest(); assert.strictEqual(await (await (await c.open("diyan-media-1")).match("loop.webm")).text(), "new");
});
test("a new version clears the old page and keeps the films", async () => { const p = phone({ kept: { "diyan-app-v4-43": { "./": "x" }, [APP]: { "./": "y" }, "diyan-media-1": { "loop.webm": "z" } } }); await p.ready(); await (await p.fire("activate")).rest(); assert.deepStrictEqual([...p.stores.keys()].sort(), [APP, "diyan-media-1"].sort()); });
test("page, scripts and service worker carry the same version", () => { const v = page.match(/const VERSION = "([\d.]+)"/)[1]; assert.strictEqual(sw.match(/V = "([\d.]+)"/)[1], v); assert.strictEqual(APP, "diyan-app-v" + v.replace(".", "-")); for (const f of ["boot.js", "memory-guard.js", "lock.js", "pet.js"]) assert.ok(page.includes(`src="${f}?v=${v}"`), f); });
test("nothing else draws, loads or waits while the opening plays", () => {
  assert.match(page, /if \(window\.__opening\) return void requestAnimationFrame\(faceLoop\)/); assert.ok(!/<script src="https:/.test(page), "no outside script holds the page up"); assert.match(pet, /window\.diyanOpened \|\|/); assert.match(read("lock.js"), /window\.diyanOpened\(start\)/);
  const draw = boot.slice(boot.indexOf("function draw(c"), boot.indexOf("// ── v2")); assert.ok(!draw.includes("shadowBlur"), "no blur in the opening's pictures");
});
test("the talking face is never read back from the graphics chip", () => { const f = page.slice(page.indexOf("function drawSpeakRig("), page.indexOf('if (AV2) { const box')); assert.ok(f.length > 500 && !f.includes("getImageData")); });
test("the next film waits ready, and a tap on his way is done at once", () => { assert.match(pet, /armTimer = setTimeout\(\(\) => arm\(then\), 350\)/); assert.match(pet, /if \(moving && afoot/); });
