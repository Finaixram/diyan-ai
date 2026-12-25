// DIYAN's pet: a small full-body character that runs and plays beside DIYAN's face and reacts when tapped.
// Every move is a see-through WebM (VP9 with alpha) that starts and ends in the same standing pose, so moves join
// without a jump. Two <video> layers swap, so nothing flashes while the next move loads.
// Add a character: put its clips and a square picture.webp in pet/<id>/ and add one entry to PETS. A move it has no clip
// for falls back to its idle, and the light, dust and sparkles below follow the move's name, so they come for free.
(function () {
  "use strict";
  const PETS = {
    baby: { name: "Baby", clips: "idle sit clap peekaboo sneeze dance butterfly sweet cry hero sleep_in sleep sleep_out",
      acts: [["clap", "👏", "Clap"], ["cry", "😢", "Cry, then giggle"], ["sweet", "🍪", "Give a laddu"], ["sleep", "😴", "Sleep"], ["dance", "🏃", "Run"], ["peekaboo", "🙈", "Peekaboo"]],
      play: ["peekaboo", "sneeze", "butterfly", "hero", "clap", "dance"], hello: "clap", sit: ["sit", "clap", "peekaboo", "sneeze"],   // sit = moves he does sitting down
      cues: { clap: [.5, 1, 1.35, 1.7, 2.15, 2.55, 3.1], peekaboo: [2.25], sneeze: [.75], sweet: [1.2, 1.9], cry: [.55, 1.9], dance: [.35, 2.5], hero: [.6, 2.1], butterfly: [.8, 3.9] } },
    orange: { name: "Orange Diyan", clips: "idle run_in run run_out wave dance butterfly sweet cry hero sneeze sleep_in sleep sleep_out",
      acts: [["dance", "💃", "Dance"], ["cry", "😢", "Cry, then giggle"], ["sweet", "🍪", "Give a laddu"], ["sleep", "😴", "Sleep"], ["hero", "🦸", "Superhero"], ["sneeze", "🤧", "Sneeze"]],
      play: ["wave", "butterfly", "hero", "sneeze", "dance"], hello: "wave", sit: [],
      cues: { dance: [.6, 5], sneeze: [1.7], sweet: [2.1, 3.3], cry: [1.1, 2.7], hero: [.5, 2.1], butterfly: [.6, 4.5] } }
  };
  const RUN_SPEED = 1.4;                 // pet heights-of-frame per second, matched to his steps so the feet don't slide
  const NAP_AFTER = 90000;               // no touch for this long: he falls asleep (this also rests the phone)
  const pick = () => { const p = localStorage.getItem("diyan_pet"); return p === "off" || PETS[p] ? p : "baby"; };
  const hero = document.getElementById("hero"), wide = matchMedia("(min-width:900px)");
  const home = () => wide.matches ? hero.parentElement : hero;   // phone: beside DIYAN's face; laptop: the left panel
  let on = null;

  // the pet chooser: one card per pet, one tap to switch, remembered on this device
  const petName = () => PETS[pick()] ? PETS[pick()].name : "No pet";
  window.diyanPetHTML = () => `<div class="opt"><span>Pet on the DIYAN screen</span><button class="acct" id="pet-open" onclick="diyanPetChoose()">${petName()}</button></div>`;
  window.diyanPetSet = v => { localStorage.setItem("diyan_pet", v); if (on) on.stop(); on = null; start(); const b = document.getElementById("pet-open"); if (b) b.textContent = petName(); };
  window.diyanPetChoose = () => {
    document.querySelector(".petpick")?.remove();
    const box = document.createElement("div"); box.className = "petpick"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Choose your pet");
    box.innerHTML = `<div class="pp"><h2>Choose your pet</h2><div class="pps">` + [...Object.entries(PETS).map(([k, v]) => [k, v.name, `<img src="pet/${k}/picture.webp" alt="" loading="lazy">`]), ["off", "No pet", "<i></i>"]]
      .map(([k, n, img]) => `<button data-p="${k}" aria-pressed="${k === pick()}">${img}<b>${n}</b></button>`).join("") + `</div><button class="ppx">Close</button></div>`;
    const close = () => { box.remove(); removeEventListener("keydown", esc); }, esc = e => { if (e.key === "Escape") close(); };
    box.onclick = e => { const b = e.target.closest("[data-p]"); if (b) { if (b.dataset.p !== pick()) window.diyanPetSet(b.dataset.p); close(); } else if (e.target === box || e.target.closest(".ppx")) close(); };
    addEventListener("keydown", esc); document.body.appendChild(box); box.querySelector('[aria-pressed="true"]')?.focus();
  };

  const css = document.createElement("style");
  css.textContent = `
.pet{position:absolute;left:0;bottom:2px;width:var(--ps);height:var(--ps);z-index:3;pointer-events:none;will-change:transform;--ps:168px}
.pet .flip{position:absolute;inset:0}
.pet video{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}
.pet video.on{opacity:1}
.pet.swap video{transition:opacity .2s}.pet.gone .flip,.pet.gone .shade{opacity:0;transform:scale(.86)}.pet .flip{transition:opacity .2s}
.pet .fx{position:absolute;left:-30%;top:-22%;width:160%;height:140%;pointer-events:none}
.pet .glow{position:absolute;inset:-14% -22% -4%;border-radius:50%;opacity:0;transition:opacity .6s;pointer-events:none}
.pet .glow.warm{opacity:1;background:radial-gradient(closest-side,rgba(255,190,90,.42),rgba(255,150,50,.14) 60%,transparent)}
.pet .glow.gold{opacity:1;background:radial-gradient(closest-side,rgba(255,226,130,.62),rgba(255,180,40,.22) 55%,transparent);animation:petglow 1.1s ease-in-out infinite alternate}
.pet .glow.night{opacity:1;background:radial-gradient(closest-side,rgba(70,110,220,.42),rgba(30,50,140,.18) 60%,transparent)}
.pet.night video{filter:brightness(.72) saturate(.85) hue-rotate(8deg);transition:filter .8s}
.pet.shake .flip{animation:petshake .28s linear}
@keyframes petglow{to{transform:scale(1.07)}}
@keyframes petshake{25%{transform:translate(3px,-1px)}50%{transform:translate(-3px,1px)}75%{transform:translate(2px,0)}}
.petpick{position:fixed;inset:0;z-index:40;background:#000b;display:grid;place-items:center;padding:16px}
.petpick .pp{width:100%;max-width:400px;max-height:92vh;overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:20px;color:var(--text)}
.petpick h2{font-size:19px;margin-bottom:14px}
.petpick .pps{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.petpick [data-p]{display:grid;justify-items:center;gap:6px;padding:8px 6px 10px;border-radius:16px;border:2px solid var(--line);background:var(--bg);color:inherit;font-size:13px}
.petpick [aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 16px rgba(34,211,238,.35)}
.petpick img,.petpick i{width:100%;aspect-ratio:1;object-fit:contain;border-radius:12px;background:radial-gradient(circle at 50% 70%,#1c3a5e,#0a1526)}
.petpick i{position:relative;opacity:.6}.petpick i::after{content:"";position:absolute;left:50%;top:22%;height:56%;border-left:3px solid currentColor;transform:rotate(45deg)}
.petpick .ppx{width:100%;margin-top:14px;padding:12px;border-radius:12px;border:1px solid var(--line);background:none;color:inherit}
.pet .shade{position:absolute;left:50%;bottom:1.5%;width:44%;height:8%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.5),transparent);transition:width .5s}
.pet.lying .shade{width:92%}
.pet .hit{position:absolute;left:28%;top:12%;width:44%;height:84%;pointer-events:auto;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;background:none;border:0;padding:0}
.pet.lying .hit{left:4%;top:58%;width:92%;height:40%}
.pet.running .hit{pointer-events:none}   /* he passes in front of DIYAN's face: taps go through him to what is behind */
.pet .hit:focus-visible{outline:2px solid #22d3ee;border-radius:14px}
.pet .zz{position:absolute;left:78%;top:52%;font-weight:800;color:#a5f3fc;text-shadow:0 0 8px #22d3ee;opacity:0;pointer-events:none}
.pet.asleep .zz{animation:petz 3.6s ease-in-out infinite}
.pet.asleep .zz:nth-of-type(2){animation-delay:1.2s}.pet.asleep .zz:nth-of-type(3){animation-delay:2.4s}
@keyframes petz{0%{opacity:0;transform:translate(0,0) scale(.5)}25%{opacity:1}100%{opacity:0;transform:translate(16px,-46px) scale(1.25)}}
.pet-tray{position:absolute;bottom:10px;display:grid;grid-template-columns:repeat(2,38px);gap:6px;z-index:5;opacity:0;transform:scale(.7);pointer-events:none;transition:opacity .18s,transform .18s}
.pet-tray.open{opacity:1;transform:none;pointer-events:auto}
.pet-tray button.pick{grid-column:1/-1;width:100%;border-radius:19px;font-size:12px;font-weight:700;color:#cffafe}
.pet-tray.r{right:6px;transform-origin:right bottom}.pet-tray.l{left:6px;transform-origin:left bottom}
.pet-tray button{width:38px;height:38px;border-radius:50%;font-size:20px;line-height:1;display:grid;place-items:center;background:rgba(6,14,30,.72);border:1px solid rgba(34,211,238,.5);box-shadow:0 0 12px rgba(34,211,238,.3)}
/* laptop: he plays on the floor of the left panel, under the buttons; on a short window the panel closes up to make room */
@media (min-width:900px){.side.haspet{position:relative}.side.haspet > :not(.hero):not(.pet){z-index:4}.side > .pet{bottom:8px;--ps:clamp(150px,calc(100vh - 600px),260px)}.side > .pet-tray{bottom:14px}}
@media (min-width:900px) and (max-height:749px){.side.haspet{padding-top:12px;gap:8px}.side.haspet .hero{height:296px}.side.haspet .note{display:none}.side > .pet{--ps:clamp(110px,calc(100vh - 480px),180px)}.pet-tray{grid-template-columns:repeat(3,34px)}.pet-tray button{width:34px;height:34px;font-size:18px}}
@media (max-width:999px) and (orientation:landscape) and (max-height:560px){.pet{--ps:128px}}
@media (max-width:899px) and (max-height:620px) and (orientation:portrait){.pet{--ps:132px}}`;
  document.head.appendChild(css);

  // ── light, dust and sparkles: soft film-like particles on one small canvas, drawn only while something is in the air ──
  const puff = (r, g, b) => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), a = x.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, `rgba(${r},${g},${b},1)`); a.addColorStop(.35, `rgba(${r},${g},${b},.45)`); a.addColorStop(1, `rgba(${r},${g},${b},0)`); x.fillStyle = a; x.fillRect(0, 0, 64, 64); return c; };
  function Fx(cv) {
    const g = cv.getContext("2d"), P = [], rnd = (a, b) => a + Math.random() * (b - a), S = {}, spr = (k, ...c) => S[k] || (S[k] = puff(...c));
    let raf = 0, last = 0, slow = 0, off = false, W = 0, H = 0;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } W = w; H = h; };
    const X = x => (x + .3) / 1.6 * W, Y = y => (y + .22) / 1.4 * H, U = () => W / 1.6;   // the pet's own frame is 0..1
    const add = o => { if (!off && P.length < 70) P.push(Object.assign({ x: .5, y: .5, vx: 0, vy: 0, g: 0, drag: 1, r: .03, grow: 0, a: 1, life: 1, t: 0 }, o)); };
    const make = {
      spark(x, y, n) { for (let i = 0; i < n; i++) { const q = rnd(0, 6.283), v = rnd(.18, .62); add({ k: "spark", x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v - .12, g: .35, drag: 2.2, r: rnd(.018, .05), life: rnd(.55, 1.1), tw: rnd(8, 18), rot: rnd(0, 1.5), c: Math.random() < .3 ? "white" : "gold" }); } },
      dust(x, y, n) { for (let i = 0; i < n; i++) add({ k: "dust", x: x + rnd(-.08, .08), y: y + rnd(-.01, .01), vx: rnd(-.22, .22), vy: rnd(-.10, -.02), drag: 2.4, r: rnd(.03, .055), grow: .11, a: rnd(.22, .38), life: rnd(.5, .9) }); },
      mist(x, y, n) { for (let i = 0; i < n; i++) add({ k: "mist", x, y, vx: rnd(-.34, .34), vy: rnd(.02, .34), drag: 3, r: rnd(.018, .05), grow: .12, a: rnd(.25, .5), life: rnd(.4, .8) }); },
      crumb(x, y, n) { for (let i = 0; i < n; i++) add({ k: "crumb", x: x + rnd(-.05, .05), y, vx: rnd(-.14, .14), vy: rnd(-.16, .02), g: 1.5, r: rnd(.006, .012), life: 1.3, floor: .935 }); },
      tear(x, y) { for (const s of [-1, 1]) add({ k: "tear", x: x + s * rnd(.05, .075), y, vx: s * rnd(.01, .07), vy: 0, g: 1.3, r: rnd(.010, .015), life: 1.5, floor: .94 }); },
      mote(x, y, n) { for (let i = 0; i < n; i++) add({ k: "spark", x: x + rnd(-.3, .3), y: y + rnd(-.3, .3), vx: rnd(-.03, .03), vy: rnd(-.16, -.05), r: rnd(.010, .024), life: rnd(.9, 1.7), tw: rnd(4, 9), rot: 0, c: "gold" }); }
    };
    function tick(now) {
      const dt = Math.min(.05, (now - last) / 1000 || .016); if (now - last > 45) { if (++slow > 25) off = true; } else slow = Math.max(0, slow - 1); last = now;   // a struggling phone gets the pet without the extras
      size(); g.clearRect(0, 0, W, H); const u = U();
      for (let i = P.length; i--;) {
        const p = P[i]; p.t += dt; if (p.t >= p.life) { P.splice(i, 1); continue; }
        p.vy += p.g * dt; const d = Math.exp(-p.drag * dt * (p.g > 1 ? 0 : 1)); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt;
        if (p.floor && p.y > p.floor) { if (p.k === "tear") { P.splice(i, 1); for (let q = 0; q < 4; q++) add({ k: "drop", x: p.x, y: p.floor, vx: rnd(-.16, .16), vy: rnd(-.28, -.12), g: 1.6, r: .005, life: .35 }); add({ k: "ring", x: p.x, y: p.floor, r: .008, grow: .12, life: .4 }); continue; } p.y = p.floor; p.vy *= -.35; p.vx *= .6; }
        const f = 1 - p.t / p.life, x = X(p.x), y = Y(p.y), r = p.r * u; g.globalAlpha = p.a * Math.min(1, f * 1.6); g.globalCompositeOperation = "source-over";
        if (p.k === "spark") {
          const tw = .55 + .45 * Math.sin(p.t * p.tw * 2 + p.rot * 9), s = spr(p.c, ...(p.c === "gold" ? [255, 206, 110] : [255, 250, 232])); g.globalCompositeOperation = "lighter"; g.globalAlpha *= tw; g.drawImage(s, x - r, y - r, r * 2, r * 2);
          g.save(); g.translate(x, y); g.rotate(p.rot); for (const [w, h] of [[2.6, .16], [.16, 2.6]]) g.drawImage(spr("white", 255, 250, 232), -r * w / 2, -r * h / 2, r * w, r * h); g.restore();
        } else if (p.k === "dust" || p.k === "mist") g.drawImage(p.k === "dust" ? spr("dust", 176, 160, 140) : spr("mist", 226, 240, 250), x - r, y - r, r * 2, r * 2);
        else if (p.k === "ring") { g.globalAlpha *= .5; g.strokeStyle = "#cfeaff"; g.lineWidth = Math.max(1, u * .005); g.beginPath(); g.ellipse(x, y, r, r * .3, 0, 0, 6.283); g.stroke(); }
        else if (p.k === "crumb") { g.fillStyle = "#d9932f"; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
        else { const s = Math.min(2.2, 1 + Math.abs(p.vy) * 1.6), q = g.createLinearGradient(x - r, y - r, x + r, y + r); q.addColorStop(0, "rgba(255,255,255,.95)"); q.addColorStop(.5, "rgba(170,215,255,.55)"); q.addColorStop(1, "rgba(235,248,255,.85)"); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, r * .8, r * s, 0, 0, 6.283); g.fill(); }
      }
      g.globalAlpha = 1; raf = P.length ? requestAnimationFrame(tick) : 0; if (!raf) g.clearRect(0, 0, W, H);
    }
    return { go(k, ...a) { if (off || document.hidden) return; make[k](...a); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, stop() { cancelAnimationFrame(raf); raf = 0; P.length = 0; }, info: () => ({ n: P.length, off }) };
  }

  function Pet(id) {
    const el = document.createElement("div"); el.className = "pet";
    const me = PETS[id], HAS = me.clips.split(" "), ACTIONS = me.acts, sits = n => me.sit.includes(n);
    el.innerHTML = `<div class="glow"></div><div class="shade"></div><div class="flip"><video muted playsinline></video><video muted playsinline></video></div><canvas class="fx"></canvas><i class="zz">z</i><i class="zz">z</i><i class="zz">Z</i><button class="hit" aria-label="${me.name}: tap to play"></button>`;
    const tray = document.createElement("div"); tray.className = "pet-tray r";
    const settle = () => { home().append(el, tray); hero.parentElement.classList.toggle("haspet", wide.matches); }; settle();
    const flip = el.querySelector(".flip"), vids = [...el.querySelectorAll("video")], blobs = {}, t = { alive: true };
    vids.forEach(v => { v.muted = true; });
    const fx = Fx(el.querySelector(".fx")), glow = el.querySelector(".glow"); let cues = [];
    let pose = "", front = 0, side = -1, x = 0, state = "", lastTouch = performance.now(), queue = null, seq = 0, bag = [], trayTimer = 0, lastBaby = "", moving = false;
    const clip = n => HAS.includes(n) ? n : "idle", rest = () => pose === "sit" && HAS.includes("sit") ? "sit" : "idle";
    const load = n => blobs[n] || (blobs[n] = fetch(`pet/${id}/${n}.webm`).then(r => { if (!r.ok) throw new Error(n); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { delete blobs[n]; throw e; }));
    const size = () => el.offsetWidth, span = () => home().clientWidth;
    const spot = s => s < 0 ? size() * 0.36 : span() - size() * 0.36;           // standing places: left and right of the face
    const place = (px, ms, ease) => { x = px; el.style.transition = ms ? `transform ${ms}ms ${ease || "linear"}` : "none"; el.style.transform = `translateX(${Math.round(px - size() / 2)}px)`; };

    // light and particles for a move, timed to the clip (cues = seconds in this pet's own clip)
    function light(n) {
      cues.forEach(clearTimeout); cues = []; glow.className = "glow" + (n === "sleep" ? " night" : ""); el.classList.toggle("night", n === "sleep");
      const q = me.cues[n], at = (s, f) => cues.push(setTimeout(() => { if (t.alive) f(); }, s * 1000)), every = (a, b, step, f) => { for (let s = a; s < b; s += step) at(s, f); }, hue = (c, a, b) => { at(a, () => glow.className = "glow " + c); at(b, () => glow.className = "glow"); }; if (!q) return;
      const low = sits(n) ? .13 : 0;   // sitting, his hands and face are lower
      if (n === "clap") q.forEach(s => at(s, () => fx.go("spark", .5, .47 + low, 7)));
      if (n === "peekaboo") { at(q[0], () => fx.go("spark", .5, .32 + low, 26)); hue("warm", q[0], q[0] + 1.4); }
      if (n === "sneeze") at(q[0], () => { fx.go("mist", .5, .36 + low, 18); el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 320); });
      if (n === "dance") every(q[0], q[1], .3, () => fx.go("dust", .5, .935, 4));
      if (n === "sweet") { hue("warm", q[0] - .4, q[1] + 1.2); every(q[0], q[1], .22, () => fx.go("crumb", .5, .33, 3)); }
      if (n === "cry") { every(q[0], q[1], .24, () => fx.go("tear", .5, .27)); hue("warm", q[1] + .4, q[1] + 2.4); at(q[1] + .5, () => fx.go("mote", .5, .4, 12)); }
      if (n === "hero") { hue("gold", q[0], q[1]); every(q[0], q[1], .22, () => fx.go("mote", .5, .55, 5)); }
      if (n === "butterfly") every(q[0], q[1], .3, () => fx.go("mote", .56, .2, 2));
    }
    async function swapTo(px) {   // a pet with no side-on run fades out in sparkles on one side and in on the other
      el.classList.add("gone"); fx.go("spark", .5, .5, 14); await wait(240); if (!t.alive) return false; place(px, 0); await wait(120); fx.go("spark", .5, .5, 20); el.classList.remove("gone"); await wait(200); return t.alive;
    }
    // show a move; resolves when it ends (loops never end by themselves)
    async function show(n, loop) {
      n = clip(n); const my = ++seq, url = await load(n); if (my !== seq || !t.alive) return false;
      const v = vids[1 - front], old = vids[front]; v.loop = !!loop; v.src = url; v.playbackRate = 1;
      await new Promise(r => { v.onloadeddata = r; v.onerror = r; }); if (my !== seq || !t.alive) return false;
      await v.play().catch(() => {});
      if (v.requestVideoFrameCallback) await new Promise(r => { v.requestVideoFrameCallback(r); setTimeout(r, 120); });
      if (my !== seq || !t.alive) return false;
      const now = sits(n) ? "sit" : "stand"; if (pose && pose !== now) { el.classList.add("swap"); fx.go("spark", .5, .62, 22); setTimeout(() => el.classList.remove("swap"), 260); } pose = now; light(n);
      v.classList.add("on"); old.classList.remove("on"); front = 1 - front; setTimeout(() => { if (vids[front] !== old) old.pause(); }, 60);
      if (loop) return true;
      return new Promise(r => { v.onended = () => r(my === seq); });
    }
    const wait = ms => new Promise(r => setTimeout(r, ms));
    async function runTo(px) {
      if (!HAS.includes("run")) return Math.abs(px - x) < 2 ? true : swapTo(px);   // crouch and first step (0.57 s), whole run cycles, last steps and a sway (0.87 s)
      const d = px - x, s = size(), dir = Math.sign(d); if (Math.abs(d) < s * 0.55) { place(px, 0); return true; }
      if (!await Promise.race([Promise.all(["run_in", "run", "run_out"].map(load)).then(() => true, () => false), wait(1500).then(() => false)])) return true;
      const mid = Math.abs(d) - s * 0.46, n = Math.max(1, Math.round(mid / s / 0.84)), ms = Math.min(n * 800, Math.max(n * 414, mid / s / RUN_SPEED * 1000));
      flip.style.transform = d > 0 ? "scaleX(-1)" : ""; moving = true; el.classList.add("running");
      const p = show("run_in"), my = seq; setTimeout(() => { if (moving && my === seq) place(x + dir * s * 0.2, 390, "ease-in"); }, 170); let ok = await p;
      if (ok) { ok = await show("run", true); vids[front].playbackRate = n * 600 / ms; place(x + dir * mid, ms); await wait(ms - 80); }
      if (ok) { const q = show("run_out"); await wait(80); place(px, 600, "ease-out"); ok = await q; }
      moving = false; el.classList.remove("running"); return ok;
    }
    const face = () => { flip.style.transform = ""; };
    async function wake() { el.classList.remove("asleep"); state = "waking"; const ok = await show("sleep_out"); el.classList.remove("lying"); return ok; }
    async function sleep() {
      side = x < span() / 2 ? -1 : 1; const near = side < 0 ? size() * 0.5 : span() - size() * 0.5; face(); if (me.lies) place(near, 260);
      state = "sleep"; const p = show("sleep_in"); setTimeout(() => { if (state === "sleep" && me.lies) el.classList.add("lying"); }, 1500);
      if (!await p) return false; el.classList.add("asleep"); return show("sleep", true);
    }
    async function act(n) {   // one of the tap actions
      if (state === "sleep") { if (!await wake()) return; if (n === "sleep") return next(); }
      if (n === "sleep") { if (await sleep()) setTimeout(() => { if (state === "sleep" && performance.now() - lastTouch < NAP_AFTER) act("sleep"); }, 12000); return; }
      face(); state = n; if (await show(n)) next();
    }
    async function next() {
      if (!t.alive) return;
      if (queue) { const q = queue; queue = null; return act(q); }
      if (performance.now() - lastTouch > NAP_AFTER) return sleep();
      const r = Math.random(); face();
      if (r < 0.34 && !tray.classList.contains("open")) {   // never runs under the open buttons
         state = "run"; side = -side; if (await runTo(spot(side))) { face(); return next(); } return; }
      if (r < 0.68) { let b; let k = 0; do b = me.play[Math.random() * me.play.length | 0]; while (b === lastBaby || (k++ < 2 && sits(b) !== (pose === "sit")));  lastBaby = b; state = b; if (await show(b).catch(() => show(rest()))) next(); return; }
      state = "idle"; if (await show(rest())) next();
    }
    function tapped(n) {
      lastTouch = performance.now();
      if (!n) { if (!bag.length) bag = ACTIONS.map(a => a[0]).sort(() => Math.random() - 0.5); n = bag.pop(); if (n === state) n = bag.pop() || ACTIONS[0][0]; }
      tray.className = "pet-tray open " + (x < span() / 2 ? "r" : "l"); clearTimeout(trayTimer); trayTimer = setTimeout(() => tray.classList.remove("open"), 8000);
      if (moving) queue = n; else act(n);   // mid-run he finishes the run first, so a move never stops in front of DIYAN's face
    }
    for (const [n, icon, label] of ACTIONS) { const b = document.createElement("button"); b.textContent = icon; b.title = label; b.setAttribute("aria-label", label); b.onclick = e => { e.stopPropagation(); tapped(n); }; tray.appendChild(b); }
    { const b = document.createElement("button"); b.className = "pick"; b.textContent = "Change pet"; b.onclick = e => { e.stopPropagation(); window.diyanPetChoose(); }; tray.appendChild(b); }
    el.querySelector(".hit").onclick = e => { e.stopPropagation(); if (state === "sleep") { lastTouch = performance.now(); act(ACTIONS[0][0]); } else tapped(); };
    const vis = () => { const v = vids[front]; if (document.hidden) v.pause(); else if (!v.ended) v.play().catch(() => {}); };
    const fit = () => { if (el.parentElement !== home()) settle(); if (!moving) place(state === "sleep" && me.lies ? (side < 0 ? size() * 0.5 : span() - size() * 0.5) : spot(side), 0); };
    document.addEventListener("visibilitychange", vis); addEventListener("resize", fit);
    t.stop = () => { t.alive = false; seq++; cues.forEach(clearTimeout); fx.stop(); document.removeEventListener("visibilitychange", vis); removeEventListener("resize", fit); hero.parentElement.classList.remove("haspet"); el.remove(); tray.remove(); Object.values(blobs).forEach(p => p.then(u => URL.revokeObjectURL(u), () => {})); };
    t.play = tapped; t.debug = () => ({ state, x, side, size: size(), clip: vids[front].currentTime, pose, fx: fx.info() });
    if (HAS.includes("run")) place(spot(-1) - size(), 0); else { place(spot(-1), 0); el.classList.add("gone"); }
    load("idle").then(async () => { if (HAS.includes("run")) await runTo(spot(-1)); face(); state = me.hello; const p = show(me.hello).catch(() => show("idle")); setTimeout(() => { el.classList.remove("gone"); fx.go("spark", .5, .5, 18); }, HAS.includes("run") ? 0 : 350); if (await p) next();
      for (const n of HAS) await load(n).catch(() => {}); }).catch(e => { console.warn("Pet off:", e.message); t.stop(); });
    return t;
  }
  function start() {
    const id = pick(); if (id === "off" || !hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!document.createElement("video").canPlayType('video/webm; codecs="vp9"')) return;
    if (/^((?!chrome|android|firefox).)*safari/i.test(navigator.userAgent)) return;   // Safari plays VP9 without the see-through part
    on = new Pet(id); window.diyanPet = on;
  }
  const intro = document.getElementById("intro"); setTimeout(start, intro ? 4200 : 300);   // after the opening animation
})();
