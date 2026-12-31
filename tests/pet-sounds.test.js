import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const dir = new URL("../app/pet/", import.meta.url), src = fs.readFileSync(new URL("../app/pet.js", import.meta.url), "utf8"), pets = JSON.parse(fs.readFileSync(new URL("pets.json", dir)));
const have = new Set(fs.readdirSync(new URL("snd/", dir)).map(f => f.replace(".mp3", "")));
const MOVE = new Function("return " + src.slice(src.indexOf("{", src.indexOf("const MOVE = {")), src.indexOf("    const WINDOW = {")).trim().replace(/;$/, ""))();
const WINDOW = new Function("return " + src.slice(src.indexOf("{", src.indexOf("const WINDOW = {")), src.indexOf("};", src.indexOf("const WINDOW = {")) + 1))();
const BIG = new Function("return " + src.slice(src.indexOf("{", src.indexOf("const BIG = {")), src.indexOf("};", src.indexOf("const BIG = {")) + 1))();
test("every move of every pet has its own sound", () => {
  const still = ["idle", "sit", "reach", "carry", "let_go"];   // standing and sitting still are quiet; the balloon ride makes its sounds in flyTo
  for (const p of Object.values(pets)) for (const n of p.clips.split(" ")) {
    if (still.includes(n)) continue; if (/^(run|walk)/.test(n)) { assert.ok(p.feet[n].length, p.name + " " + n); continue; }
    const s = MOVE[n]((p.cues || {})[n] || []); assert.ok(s.length, n); for (const [f, t, v] of s) { assert.ok(have.has(f), f); assert.ok(Number.isFinite(t) && v > 0 && v <= 1, p.name + " " + n + " " + f); }
  }
});
test("every effect that fills the window has its own sound", () => {
  for (const k of new Set(Object.values(BIG))) assert.ok(k === "kisses" || k === "laddus" || k === "mist" || have.has(WINDOW[k][0]), k);   // one per lip print, one per sweet; the mist belongs to the sneeze
  for (const [f] of Object.values(WINDOW)) assert.ok(have.has(f), f); for (const f of ["tap1", "tap2", "tap3"]) assert.ok(have.has(f));
});
