// node --test tests/   (both pets and all their effects stay in front of DIYAN's round face, Ram Dec 25)
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, "../app", f), "utf8"), pet = read("pet.js"), page = read("index.html");
const rules = css => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim().split("\n").pop().trim(), m[2]]);
const z = body => { const m = [...body.matchAll(/z-index:(-?\d+)/g)].pop(); return m && +m[1]; };
const layer = name => z(rules(pet).find(([s]) => s === name)[1]);

test("only menus, dialogs and the intro may lie over the pet layers", () => {
  const top = ["#intro", ".sheet", "body.langs-open .main > .langs"], low = Math.min(...[".petwin", ".petlight", ".petsky", ".petroom"].map(layer));
  const css = [...page.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1].replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");
  const over = rules(css).filter(([s, b]) => z(b) >= low && !top.includes(s)).map(([s]) => s);
  assert.deepStrictEqual(over, []); assert.ok(low > 2, "the pet layers lie above the face (2)");
  assert.ok(!/style="[^"]*z-index/.test(page), "no inline layer in the page");
});

test("the layers hang on the page itself, so nothing can trap them below the face", () => {
  assert.match(pet, /document\.body\.append\(night, skyF, beam, sheet\)/);
  assert.match(pet, /document\.body\.append\(room\)/);
});

test("no hole and no dimming is cut for the face", () => {
  assert.ok(!/keep\(\)\[1\]/.test(pet)); assert.ok(!/passes? behind DIYAN/i.test(pet));
  for (const s of [".moon", ".cloud", ".shoot"]) assert.ok(!pet.includes(".petnight " + s), s + " is in front");
});

test("taps go through the effects", () => {
  for (const s of [".petwin", ".petlight", ".petsky", ".petroom"]) assert.match(rules(pet).find(([n]) => n === s)[1], /pointer-events:none/);
});
