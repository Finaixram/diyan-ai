// what the knock and the run to the glass need to stay in step: every sound exists, every hit has its shake, and the shaking dies out
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const dir = new URL("../app/pet/", import.meta.url), src = fs.readFileSync(new URL("../app/pet.js", import.meta.url), "utf8"), pets = JSON.parse(fs.readFileSync(new URL("pets.json", dir)));
for (const [id, p] of Object.entries(pets)) for (const n of p.glass || []) test(`${id} ${n}`, () => {
  const t = JSON.parse(fs.readFileSync(new URL(`${id}/glass.json`, dir)))[n];
  assert.ok(fs.existsSync(new URL(`${id}/${n}.webm`, dir))); assert.equal(t.hit.length, t.px.length); assert.equal(t.hit.length, t.at.length); assert.equal(t.w.length, t.d.length);
  for (const [s, f] of t.snd) { assert.ok(fs.existsSync(new URL(`snd/${s}.mp3`, dir)), s); assert.ok(f < t.d.length); }
  const hits = t.snd.filter(q => q[0] === "knock" || q[0] === "thump").map(q => q[1]); assert.deepEqual(hits, t.hit);   // each knock is heard on the picture where he touches
});
test("the shake swings both ways and ends", () => {
  const quake = new Function(src.match(/const quake = [^\n]+/)[0] + "return quake;")(), at = ms => quake([[0, 8]], ms, .14, 8);
  const y = Array.from({ length: 30 }, (_, i) => at(i * 16).y); assert.equal(at(0).y, 8); assert.ok(Math.min(...y) < -4); assert.ok(y.slice(1).some((v, i) => i > 4 && v > 2)); assert.ok(at(1000).still);
});
