// what the knock and the run to the glass need to stay in step: every sound exists, every hit has its shake, and the shaking dies out
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const dir = new URL("../app/pet/", import.meta.url), src = fs.readFileSync(new URL("../app/pet.js", import.meta.url), "utf8"), pets = JSON.parse(fs.readFileSync(new URL("pets.json", dir)));
for (const [id, p] of Object.entries(pets)) for (const n of p.glass || []) test(`${id} ${n}`, () => {
  const t = JSON.parse(fs.readFileSync(new URL(`${id}/glass.json`, dir)))[n];
  assert.ok(fs.existsSync(new URL(`${id}/${n}.webm`, dir))); assert.equal(t.hit.length, t.px.length); assert.equal(t.hit.length, t.at.length); assert.equal(t.w.length + (t.home ? t.home.go.length : 0), t.d.length);
  if (t.home) { assert.equal(t.home.from, t.w.length); assert.ok(t.same.length < t.home.from); assert.equal(t.home.go.at(-1), 1); assert.equal(t.home.r.go.length, t.home.go.length); assert.equal(t.home.r.go.at(-1), 1); for (const s of 'lr') assert.ok(fs.existsSync(new URL(`${id}/home_${s}.webm`, dir))); }   // his way home: one film for each side, ending exactly at his place
  for (const [s, f] of t.snd) { assert.ok(fs.existsSync(new URL(`snd/${s}.mp3`, dir)), s); assert.ok(f < t.d.length); }
  const hits = t.snd.filter(q => /^(knock|thump)/.test(q[0])).map(q => q[1]); assert.deepEqual(hits, t.hit);   // each knock is heard on the picture where he touches
});
test("on the way home the picture comes from the film that is playing", () => assert.ok(src.includes("G.draw(g, clip, i, at)")));
test("the window goes in, springs out past its place, and comes to rest", () => {
  const quake = new Function(src.match(/const quake = [^\n]+/)[0] + "return quake;")(), at = ms => quake([[0, 12]], ms, .19, 5.2), z = Array.from({ length: 40 }, (_, i) => at(i * 16).z);
  assert.ok(Math.min(...z) < -.012 && Math.min(...z) > -.031); assert.ok(Math.max(...z) > .006); assert.ok(z.indexOf(Math.min(...z)) < z.indexOf(Math.max(...z))); assert.ok(at(1200).still); assert.equal(at(1200).z, 0);
});
test("prints: five steps of drying in three rows, every print names one of them", () => {
  for (const n of ["knock", "bump"]) { const t = JSON.parse(fs.readFileSync(new URL("orange/glass.json", dir)))[n]; assert.ok(t.after >= 6); for (const [from, i, u, m, row, span] of t.prints) { assert.ok(from < t.d.length && i < t.d.length && Math.abs(m) === 1 && row >= 0 && row < 3 && span > .1); assert.equal(u.length, 2); } }
  assert.ok(fs.existsSync(new URL("orange/touch.webp", dir)));
});
