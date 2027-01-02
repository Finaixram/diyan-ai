// node --test tests/   (Ram, Jan 2: "I felt some slow in the apps while trying for diyan pets action")
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("node:vm");
const read = f => fs.readFileSync(path.join(__dirname, "../app", f), "utf8"), page = read("index.html"), pet = read("pet.js"), sw = read("sw.js");

function phone(ms, kept, intro = 0, secs = 20) {   // runs the page's own pace code with a screen picture every `ms`
  const src = page.slice(page.indexOf("const pace = {"), page.indexOf("const aura = { level")), box = { store: { diyan_pace: kept }, sizes: 0, face: { width: 960, height: 960 } };
  const api = vm.runInNewContext(`let auraKey = "x"; ${src}; ({ pace, paceTick, due, artScale, faceFit })`, { Math, window: { devicePixelRatio: 2.625, diyanOpened: f => f(), __introGap: intro }, document: { body: { classList: { add: () => { box.light = true; }, toggle: (c, on) => { box.light = on; } } } }, bgSize: () => box.sizes++, $: id => id === "facecv" ? box.face : null, localStorage: { getItem: k => box.store[k], setItem: (k, v) => { box.store[k] = v; } } });
  let drawn = 0; for (let t = 1000; t < 1000 + secs * 1000; t += ms) { api.paceTick(t); if (api.due("aura", t)) drawn++; } return { ...api, box, drawn: drawn / secs };
}

test("a quick phone keeps full sharpness, and draws the rings 30 times a second", () => {
  const p = phone(1000 / 60); assert.strictEqual(p.pace.drop, 0); assert.strictEqual(p.artScale(412, 740), 2); assert.strictEqual(p.box.face.width, 960); assert.ok(p.drawn > 28 && p.drawn < 31, p.drawn);
});

test("a slow phone gets the lighter background, step by step, and remembers it", () => {
  const p = phone(70); assert.strictEqual(p.pace.drop, 3); assert.ok(p.artScale(412, 740) < 1.4); assert.strictEqual(p.box.face.width, 640); assert.strictEqual(+p.box.store.diyan_pace, 3);
  assert.strictEqual(p.box.light, true); const again = phone(1000 / 60, "3"); assert.strictEqual(again.pace.drop, 3, "next time it starts light at once, it does not hang first");
  assert.strictEqual(+phone(1000 / 60, "2", 0, 60).box.store.diyan_pace, 1, "after a good while of coping with ease it is one step up at the next opening"); assert.strictEqual(+phone(1000 / 45, "2", 0, 60).box.store.diyan_pace, 2);
  assert.strictEqual(phone(1000 / 60, "0", 55).pace.drop, 2, "the opening already shows that a phone is slow"); assert.strictEqual(phone(1000 / 60, "0", 17).pace.drop, 0);
});

test("the rings keep their speed however often they are drawn", () => {
  for (const s of ["p.v * 0.016 * f", "e.v * 0.007 * pace.f", "0.0025 * pace.f", "0.0025 * f"]) assert.ok(page.includes(s), s);
  assert.ok(!/shadowBlur = W/.test(page.slice(page.indexOf("function drawCGI("))), "no blur in every picture");
});

test("big films wait for a tap or a quiet moment, and nothing is stored twice", () => {
  assert.match(pet, /for \(const n of HAS\) await load\(n\)/); assert.match(pet, /Promise\.race\(\[touched, wait\(25000\)\]\)/); assert.match(sw, /get\("etag"\) !== had\.headers\.get\("etag"\)/);
});
