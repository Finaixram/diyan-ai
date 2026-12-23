// DIYAN's pet: a small full-body character that runs and plays beside DIYAN's face and reacts when tapped.
// Every move is a see-through WebM (VP9 with alpha) that starts and ends in the same standing pose, so moves join
// without a jump. Two <video> layers swap, so nothing flashes while the next move loads.
// Add a character: put its clips in pet/<id>/ (same file names) and add one line to PETS.
(function () {
  "use strict";
  const PETS = { orange: "Orange Diyan" };
  const ACTIONS = [["happy", "😄", "Happy"], ["cry", "😢", "Cry"], ["sweet", "🍭", "Give a sweet"], ["sleep", "😴", "Sleep"], ["dance", "💃", "Dance"], ["think", "🤔", "Think"]];
  const BABY = ["yawn", "peekaboo", "clap", "wave", "plop", "ball", "butterfly"];
  const CLIPS = ["idle", "run_in", "run", "run_out", ...ACTIONS.map(a => a[0]), "sleep_in", "sleep_out", ...BABY];
  const RUN_SPEED = 1.4;                 // pet heights-of-frame per second, matched to his steps so the feet don't slide
  const NAP_AFTER = 90000;               // no touch for this long: he falls asleep (this also rests the phone)
  const pick = () => { const p = localStorage.getItem("diyan_pet"); return p === "off" || PETS[p] ? p : "orange"; };
  const hero = document.getElementById("hero"), wide = matchMedia("(min-width:900px)");
  const home = () => wide.matches ? hero.parentElement : hero;   // phone: beside DIYAN's face; laptop: the left panel
  let on = null;

  window.diyanPetHTML = () => `<div class="opt"><span>Pet on the DIYAN screen</span><select id="pet-sel" onchange="diyanPetSet(this.value)">` +
    [...Object.entries(PETS), ["off", "Off"]].map(([k, v]) => `<option value="${k}"${k === pick() ? " selected" : ""}>${v}</option>`).join("") + "</select></div>";
  window.diyanPetSet = v => { localStorage.setItem("diyan_pet", v); if (on) on.stop(); on = null; start(); };

  const css = document.createElement("style");
  css.textContent = `
.pet{position:absolute;left:0;bottom:2px;width:var(--ps);height:var(--ps);z-index:1;pointer-events:none;will-change:transform;--ps:168px}
.pet .flip{position:absolute;inset:0}
.pet video{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}
.pet video.on{opacity:1}
.pet .shade{position:absolute;left:50%;bottom:1.5%;width:44%;height:8%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.5),transparent);transition:width .5s}
.pet.lying .shade{width:92%}
.pet .hit{position:absolute;left:28%;top:12%;width:44%;height:84%;pointer-events:auto;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;background:none;border:0;padding:0}
.pet.lying .hit{left:4%;top:58%;width:92%;height:40%}
.pet .hit:focus-visible{outline:2px solid #22d3ee;border-radius:14px}
.pet .zz{position:absolute;left:78%;top:52%;font-weight:800;color:#a5f3fc;text-shadow:0 0 8px #22d3ee;opacity:0;pointer-events:none}
.pet.asleep .zz{animation:petz 3.6s ease-in-out infinite}
.pet.asleep .zz:nth-of-type(2){animation-delay:1.2s}.pet.asleep .zz:nth-of-type(3){animation-delay:2.4s}
@keyframes petz{0%{opacity:0;transform:translate(0,0) scale(.5)}25%{opacity:1}100%{opacity:0;transform:translate(16px,-46px) scale(1.25)}}
.pet-glow{display:none;position:absolute;width:calc(var(--fs) + 12px);height:calc(var(--fs) + 12px);border-radius:50%;pointer-events:none;z-index:0;box-shadow:0 0 18px 2px #22d3ee88,0 0 46px 6px #22d3ee33;animation:breathe 4.2s ease-in-out infinite}
/* phone: the face's glow moves behind the pet, so it never tints him; the face itself stays in front */
@media (max-width:899px){.hero.petin .pet-glow{display:block}.hero.petin .face::before{box-shadow:none!important}.hero .face.talking ~ .pet-glow{animation-duration:1.1s;box-shadow:0 0 26px 4px #22d3eecc,0 0 70px 14px #22d3ee55,inset 0 0 18px #22d3ee88}}
.pet-tray{position:absolute;bottom:10px;display:grid;grid-template-columns:repeat(2,38px);gap:6px;z-index:3;opacity:0;transform:scale(.7);pointer-events:none;transition:opacity .18s,transform .18s}
.pet-tray.open{opacity:1;transform:none;pointer-events:auto}
.pet-tray.r{right:6px;transform-origin:right bottom}.pet-tray.l{left:6px;transform-origin:left bottom}
.pet-tray button{width:38px;height:38px;border-radius:50%;font-size:20px;line-height:1;display:grid;place-items:center;background:rgba(6,14,30,.72);border:1px solid rgba(34,211,238,.5);box-shadow:0 0 12px rgba(34,211,238,.3)}
/* laptop: he plays on the floor of the left panel, under the buttons; on a short window the panel closes up to make room */
@media (min-width:900px){.side.haspet{position:relative}.side.haspet > :not(.hero):not(.pet){z-index:2}.side > .pet{bottom:8px;--ps:clamp(150px,calc(100vh - 600px),260px)}.side > .pet-tray{bottom:14px}}
@media (min-width:900px) and (max-height:749px){.side.haspet{padding-top:12px;gap:8px}.side.haspet .hero{height:296px}.side.haspet .note{display:none}.side > .pet{--ps:clamp(110px,calc(100vh - 480px),180px)}.pet-tray{grid-template-columns:repeat(3,34px)}.pet-tray button{width:34px;height:34px;font-size:18px}}
@media (max-width:999px) and (orientation:landscape) and (max-height:560px){.pet{--ps:128px}}
@media (max-width:899px) and (max-height:620px) and (orientation:portrait){.pet{--ps:132px}}`;
  document.head.appendChild(css);

  function Pet(id) {
    const el = document.createElement("div"); el.className = "pet";
    el.innerHTML = `<div class="shade"></div><div class="flip"><video muted playsinline></video><video muted playsinline></video></div><i class="zz">z</i><i class="zz">z</i><i class="zz">Z</i><button class="hit" aria-label="${PETS[id]}: tap to play"></button>`;
    const tray = document.createElement("div"); tray.className = "pet-tray r";
    const glow = document.createElement("div"); glow.className = "pet-glow"; hero.append(glow); hero.classList.add("petin");
    const settle = () => { home().append(el, tray); hero.parentElement.classList.toggle("haspet", wide.matches); }; settle();
    const flip = el.querySelector(".flip"), vids = [...el.querySelectorAll("video")], blobs = {}, t = { alive: true };
    vids.forEach(v => { v.muted = true; });
    let front = 0, side = -1, x = 0, state = "", lastTouch = performance.now(), queue = null, seq = 0, bag = [], trayTimer = 0, lastBaby = "", moving = false;
    const load = n => blobs[n] || (blobs[n] = fetch(`pet/${id}/${n}.webm`).then(r => { if (!r.ok) throw new Error(n); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { delete blobs[n]; throw e; }));
    const size = () => el.offsetWidth, span = () => home().clientWidth;
    const spot = s => s < 0 ? size() * 0.36 : span() - size() * 0.36;           // standing places: left and right of the face
    const place = (px, ms, ease) => { x = px; el.style.transition = ms ? `transform ${ms}ms ${ease || "linear"}` : "none"; el.style.transform = `translateX(${Math.round(px - size() / 2)}px)`; };

    // show a move; resolves when it ends (loops never end by themselves)
    async function show(n, loop) {
      const my = ++seq, url = await load(n); if (my !== seq || !t.alive) return false;
      const v = vids[1 - front], old = vids[front]; v.loop = !!loop; v.src = url; v.playbackRate = 1;
      await new Promise(r => { v.onloadeddata = r; v.onerror = r; }); if (my !== seq || !t.alive) return false;
      await v.play().catch(() => {});
      if (v.requestVideoFrameCallback) await new Promise(r => { v.requestVideoFrameCallback(r); setTimeout(r, 120); });
      if (my !== seq || !t.alive) return false;
      v.classList.add("on"); old.classList.remove("on"); front = 1 - front; setTimeout(() => { if (vids[front] !== old) old.pause(); }, 60);
      if (loop) return true;
      return new Promise(r => { v.onended = () => r(my === seq); });
    }
    const wait = ms => new Promise(r => setTimeout(r, ms));
    async function runTo(px) {   // first step (0.4 s), whole run cycles, last steps (0.53 s)
      const d = px - x, s = size(), dir = Math.sign(d); if (Math.abs(d) < s * 0.55) { place(px, 0); return true; }
      if (!await Promise.race([Promise.all(["run_in", "run", "run_out"].map(load)).then(() => true, () => false), wait(1500).then(() => false)])) return true;
      const mid = Math.abs(d) - s * 0.46, n = Math.max(1, Math.round(mid / s / 0.84)), ms = Math.min(n * 800, Math.max(n * 414, mid / s / RUN_SPEED * 1000));
      flip.style.transform = d > 0 ? "scaleX(-1)" : ""; moving = true;
      const p = show("run_in"); place(x + dir * s * 0.2, 400, "ease-in"); let ok = await p;
      if (ok) { ok = await show("run", true); vids[front].playbackRate = n * 600 / ms; place(x + dir * mid, ms); await wait(ms - 80); }
      if (ok) { const q = show("run_out"); await wait(80); place(px, 480, "ease-out"); ok = await q; }
      moving = false; return ok;
    }
    const face = () => { flip.style.transform = ""; };
    async function wake() { el.classList.remove("asleep"); state = "waking"; const ok = await show("sleep_out"); el.classList.remove("lying"); return ok; }
    async function sleep() {
      side = x < span() / 2 ? -1 : 1; const near = side < 0 ? size() * 0.5 : span() - size() * 0.5; face(); place(near, 260);
      state = "sleep"; const p = show("sleep_in"); setTimeout(() => { if (state === "sleep") el.classList.add("lying"); }, 1500);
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
      if (r < 0.68) { let b; do b = BABY[Math.random() * BABY.length | 0]; while (b === lastBaby); lastBaby = b; state = b; if (await show(b).catch(() => show("idle"))) next(); return; }
      state = "idle"; if (await show("idle")) next();
    }
    function tapped(n) {
      lastTouch = performance.now();
      if (!n) { if (!bag.length) bag = ACTIONS.map(a => a[0]).sort(() => Math.random() - 0.5); n = bag.pop(); if (n === state) n = bag.pop() || "happy"; }
      tray.className = "pet-tray open " + (x < span() / 2 ? "r" : "l"); clearTimeout(trayTimer); trayTimer = setTimeout(() => tray.classList.remove("open"), 8000);
      if (moving) queue = n; else act(n);   // mid-run he finishes the run first, so the move never plays behind the face
    }
    for (const [n, icon, label] of ACTIONS) { const b = document.createElement("button"); b.textContent = icon; b.title = label; b.setAttribute("aria-label", label); b.onclick = e => { e.stopPropagation(); tapped(n); }; tray.appendChild(b); }
    el.querySelector(".hit").onclick = e => { e.stopPropagation(); if (state === "sleep") { lastTouch = performance.now(); act("happy"); } else tapped(); };
    const vis = () => { const v = vids[front]; if (document.hidden) v.pause(); else if (!v.ended) v.play().catch(() => {}); };
    const fit = () => { if (el.parentElement !== home()) settle(); if (!moving) place(state === "sleep" ? (side < 0 ? size() * 0.5 : span() - size() * 0.5) : spot(side), 0); };
    document.addEventListener("visibilitychange", vis); addEventListener("resize", fit);
    t.stop = () => { t.alive = false; seq++; document.removeEventListener("visibilitychange", vis); removeEventListener("resize", fit); hero.parentElement.classList.remove("haspet"); el.remove(); tray.remove(); glow.remove(); hero.classList.remove("petin"); Object.values(blobs).forEach(p => p.then(u => URL.revokeObjectURL(u), () => {})); };
    t.play = tapped; t.debug = () => ({ state, x, side, size: size(), clip: vids[front].currentTime });
    place(spot(-1) - size(), 0);
    load("idle").then(async () => { await runTo(spot(-1)); face(); state = "wave"; if (await show("wave").catch(() => show("idle"))) next();
      for (const n of CLIPS) await load(n).catch(() => {}); }).catch(e => { console.warn("Pet off:", e.message); t.stop(); });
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
