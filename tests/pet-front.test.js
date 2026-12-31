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

test("near things pass in front of him, far ones behind", () => {
  assert.ok(layer(".petnear") < z(rules(pet).find(([s]) => s === ".pet-tray")[1]), "his buttons stay on top"); assert.match(pet, /room\.append\(near\)/);
  assert.match(rules(pet).find(([n]) => n.endsWith(".petnear"))[1], /pointer-events:none/);
  const show = pet.slice(pet.indexOf("const show = {"), pet.indexOf("const lerp"));
  for (const k of ["hearts", "kisses", "flock", "burst", "rain", "sun", "laddus", "confetti", "mist"]) { const at = show.search(new RegExp(`\\n      ${k}\\(`)), next = show.slice(at + 8).search(/\n      \w+\(/); assert.ok(at > 0 && /fore/.test(show.slice(at, next < 0 ? undefined : at + 8 + next)), k + " has a near part"); }
});

test("a balloon in front hides his face for a moment at most", () => {
  const src = pet.slice(pet.indexOf("    const head = () =>"), pet.indexOf("    const show = {")), hearts = pet.slice(pet.indexOf("      hearts() {"), pet.indexOf("      free(f) {")).trim().replace(/,$/, "");
  for (const [W, H, sx] of [[390, 780, 60], [390, 780, 200], [390, 780, 340], [1440, 813, 300]]) for (let run = 0; run < 40; run++) {
    const b = { left: sx - 32, right: sx + 32, top: 390, bottom: 555 }, rnd = (a, b) => a + Math.random() * (b - a);
    const P = new Function("W", "H", "rnd", "still", `const P = [], add = (n, f) => { for (let i = 0; i < n; i++) P.push(Object.assign({ d: 0 }, f(i, n))); }; ${src} const show = { ${hearts} }; show.hearts(); return P;`)(W, H, rnd, { x: () => sx, y: () => 480, keep: () => [b] });
    const fore = P.filter(p => p.fore), hx = sx, hy = b.top + 165 * .17, hr = 165 * .19; assert.ok(fore.length > 3 && fore.length < P.length, "some in front, some behind");
    let worst = 0, now = 0; for (let t = 0; t < 9; t += 1 / 30) { const hid = fore.some(p => t > p.d && Math.hypot(p.x + Math.sin((t - p.d) * p.f + p.ph) * p.sw - hx, p.y + p.vy * (t - p.d) - hy) < p.r * .9); now = hid ? now + 1 / 30 : 0; worst = Math.max(worst, now); }
    assert.ok(worst < .6, `his face stays hidden ${worst.toFixed(2)} s`);
  }
});
