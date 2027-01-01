// node --test tests/   (Ram, Jan 2: "I felt some slow in the apps while trying for diyan pets action")
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("node:vm");
const read = f => fs.readFileSync(path.join(__dirname, "../app", f), "utf8"), page = read("index.html"), pet = read("pet.js"), sw = read("sw.js");

function phone(ms, kept) {   // runs the page's own pace code with a screen picture every `ms`
  const src = page.slice(page.indexOf("const pace = {"), page.indexOf("const aura = { level")), box = { store: { diyan_pace: kept }, sizes: 0, face: { width: 960, height: 960 } };
  const api = vm.runInNewContext(`let auraKey = "x"; ${src}; ({ pace, paceTick, due, artScale, faceFit })`, { Math, window: { devicePixelRatio: 2.625 }, bgSize: () => box.sizes++, $: id => id === "facecv" ? box.face : null, localStorage: { getItem: k => box.store[k], setItem: (k, v) => { box.store[k] = v; } } });
  let drawn = 0; for (let t = 1000; t < 21000; t += ms) { api.paceTick(t); if (api.due("aura", t)) drawn++; } return { ...api, box, drawn: drawn / 20 };
}

test("a quick phone keeps full sharpness, and draws the rings 30 times a second", () => {
  const p = phone(1000 / 60); assert.strictEqual(p.pace.drop, 0); assert.strictEqual(p.artScale(412, 740), 2); assert.strictEqual(p.box.face.width, 960); assert.ok(p.drawn > 28 && p.drawn < 31, p.drawn);
});

test("a slow phone gets the lighter background, step by step, and remembers it", () => {
  const p = phone(70); assert.strictEqual(p.pace.drop, 3); assert.ok(p.artScale(412, 740) < 1.4); assert.strictEqual(p.box.face.width, 640); assert.strictEqual(+p.box.store.diyan_pace, 3);
  assert.strictEqual(phone(1000 / 60, "3").pace.drop, 2, "next time it starts one step above"); assert.strictEqual(+phone(1000 / 60, "2").box.store.diyan_pace, 1, "and climbs back when it copes");
});

test("the rings keep their speed however often they are drawn", () => {
  for (const s of ["p.v * 0.016 * f", "e.v * 0.007 * pace.f", "0.0025 * pace.f", "0.0025 * f"]) assert.ok(page.includes(s), s);
  assert.ok(!/shadowBlur = W/.test(page.slice(page.indexOf("function drawCGI("))), "no blur in every picture");
});

test("big films wait for a tap or a quiet moment, and nothing is stored twice", () => {
  assert.match(pet, /for \(const n of HAS\) await load\(n\)/); assert.match(pet, /Promise\.race\(\[touched, wait\(25000\)\]\)/); assert.match(sw, /get\("etag"\) === tag/);
});
