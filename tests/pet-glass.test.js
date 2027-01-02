// what the knock and the run to the glass need to stay in step: every sound exists, every hit has its shake, and the shaking dies out
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const dir = new URL("../app/pet/", import.meta.url), src = fs.readFileSync(new URL("../app/pet.js", import.meta.url), "utf8"), pets = JSON.parse(fs.readFileSync(new URL("pets.json", dir)));
for (const [id, p] of Object.entries(pets)) for (const n of p.glass || []) test(`${id} ${n}`, () => {
  const t = JSON.parse(fs.readFileSync(new URL(`${id}/near/glass.json`, dir)))[n];
  for (const e of ["webm", "mp4"]) assert.ok(fs.existsSync(new URL(`${id}/near/${n}.${e}`, dir))); assert.equal(t.hit.length, t.px.length); assert.equal(t.hit.length, t.at.length); assert.equal(t.w.length + (t.home ? t.home.go.length : 0), t.d.length);
  if (t.home) { assert.equal(t.home.from, t.w.length); assert.ok(t.same.length < t.home.from); assert.equal(t.home.go.at(-1), 1); }   // his way home, his back to us: the same film, ending exactly at his place
  for (const [s, f] of t.snd) { assert.ok(fs.existsSync(new URL(`snd/${s}.mp3`, dir)), s); assert.ok(f < t.d.length); }
  const hits = t.snd.filter(q => /^(knock|thump)/.test(q[0])).map(q => q[1]); assert.deepEqual(hits, t.hit);   // each knock is heard on the picture where he touches
});
test("on the way home the picture comes from the film that is playing", () => assert.ok(src.includes("plain ? cutout(v) : v") && src.includes("G.draw(g, im, i, at)")));
test("the window goes in, springs out past its place, and comes to rest", () => {
  const quake = new Function(src.match(/const quake = [^\n]+/)[0] + "return quake;")(), at = ms => quake([[0, 12]], ms, .19, 5.2), z = Array.from({ length: 40 }, (_, i) => at(i * 16).z);
  assert.ok(Math.min(...z) < -.012 && Math.min(...z) > -.031); assert.ok(Math.max(...z) > .006); assert.ok(z.indexOf(Math.min(...z)) < z.indexOf(Math.max(...z))); assert.ok(at(1200).still); assert.equal(at(1200).z, 0);
});
test("prints: five steps of drying in three rows, every print names one of them", () => {
  for (const n of ["knock", "bump"]) { const t = JSON.parse(fs.readFileSync(new URL("orange/near/glass.json", dir)))[n]; assert.ok(t.after >= 6); for (const [from, i, u, m, row, span] of t.prints) { assert.ok(from < t.d.length && i < t.d.length && Math.abs(m) === 1 && row >= 0 && row < 3 && span > .1); assert.equal(u.length, 2); } }
  assert.ok(fs.existsSync(new URL("orange/touch.webp", dir)));
});
// 4.45: the plain film and its see-through spare run on one track, so both must hold as many pictures as it has
const count = f => { const b = fs.readFileSync(f), i = b.indexOf("stsz"); return b.readUInt32BE(i + 12); };
for (const [id, p] of Object.entries(pets)) for (const n of p.glass || []) test(`${id} ${n}: the plain film fits its track`, () => {
  const t = JSON.parse(fs.readFileSync(new URL(`${id}/near/glass.json`, dir)))[n]; assert.equal(count(new URL(`${id}/near/${n}.mp4`, dir)), t.d.length);
  const w = fs.readFileSync(new URL(`${id}/near/${n}.webm`, dir)).toString("latin1"), m = /(\d\d):(\d\d):(\d\d\.\d+)/.exec(w); assert.ok(Math.abs((+m[2] * 60 + +m[3]) * (t.fps || 30) - t.d.length) < 1.5, "the spare film is cut short");   // the length written at the end of making it
});
test("pet.js and sw.js read as code", () => { for (const f of ["pet.js", "sw.js"]) new Function(fs.readFileSync(new URL(`../app/${f}`, import.meta.url), "utf8")); });
