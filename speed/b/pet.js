// DIYAN's pet: a small full-body character that runs and plays beside DIYAN's face and reacts when tapped.
// Every move is a see-through WebM (VP9 with alpha) that starts and ends in the same standing pose, so moves join
// without a jump. Two <video> layers swap, so nothing flashes while the next move loads.
// Add a character: put its clips and a square picture.webp in pet/<id>/ and add one entry to pet/pets.json. A move it has no clip
// for falls back to its idle, and the light, dust and sparkles below follow the move's name, so they come for free.
(function () {
  "use strict";
  let PETS = {};   // from pet/pets.json
  const RUN = { near: .6, far: 99, start: .17, first: 390, step: .2, last: 600, stop: .26, stride: .84, cycle: 600, quick: 414, slow: 800, speed: 1.4, rate: 1 };   // the side run, in pet sizes and ms, matched to his steps so the feet don't slide; a pet can bring its own "gait"
  const NAP_AFTER = 90000;               // no touch for this long: he falls asleep (this also rests the phone)
  const STAY = 180000;                   // put down by hand: he stays there this long before he walks off on his own
  const pick = () => { const p = localStorage.getItem("diyan_pet"); return p === "off" || PETS[p] ? p : Object.keys(PETS)[0]; };
  const slowPhone = () => typeof pace === "object" && pace.drop > 1;   // the page measures how this phone keeps up
  const hero = document.getElementById("hero"), wide = matchMedia("(min-width:900px)");
  let on = null, turn = 0;

  // the pet chooser: one card per pet, one tap to switch, remembered on this device
  const petName = () => PETS[pick()] ? PETS[pick()].name : "No pet";
  window.diyanPetHTML = () => `<div class="opt"><span>Pet on the DIYAN screen</span><button class="acct" id="pet-open" onclick="diyanPetChoose()">${petName()}</button></div>`;
  window.diyanPetSet = v => { localStorage.setItem("diyan_pet", v); const b = document.getElementById("pet-open"); if (b) b.textContent = petName();
    const my = ++turn, swap = () => { if (my !== turn) return; if (on) on.stop(); on = null; start(); };   // 4.44: the old pet plays on until the first films of the new one are here
    if (on && PETS[v]) Promise.race([Promise.all(["idle", PETS[v].hello].map(n => fetch(`pet/${v}/${n}.webm`).then(r => r.blob()))), new Promise(r => setTimeout(r, 2500))]).then(swap, swap); else swap(); };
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
.app{overflow:clip}   /* the pet's light reaches past the edge: a tap on him must never slide the page sideways */
.petroom{position:fixed;inset:0;z-index:7;pointer-events:none;overflow:clip;--ps:168px}
.pet{position:absolute;left:0;top:0;width:var(--ps);height:var(--ps);transform-origin:50% 94.2%;will-change:transform}
.pet.calm .flip{animation:petbreath 3.6s ease-in-out infinite;transform-origin:50% 94%}
@keyframes petbreath{50%{transform:scale(1.004,1.012)}}
.petglass{position:fixed;inset:0;width:100%;height:100%;z-index:35;pointer-events:none;transition:opacity .22s}.pet.still,.pet.still .flip,.pet.still .shade{transition:none!important}
.pet.held .flip{transform-origin:50% 14%;transition:none}.pet.held .hit{cursor:grabbing}
.pet.held .shade{opacity:.35;transform:translate(-50%,130%) scale(.8)}.pet.fly .shade{transition:none;opacity:calc(1 - .65*var(--air,0));transform:translate(-50%,calc(130%*var(--air,0))) scale(calc(1 - .2*var(--air,0)))}
.pet .flip{position:absolute;inset:0}
.pet video{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}
.pet video.on{opacity:1}
.pet.gone .flip{opacity:0;transform:scale(.86)}.pet.gone .shade{opacity:0}.pet .flip{transition:opacity .2s}.pet.gone .hit{pointer-events:none}
.pet .fx{position:absolute;left:-30%;top:-22%;width:160%;height:140%;pointer-events:none}
.pet .glow{position:absolute;inset:-14% -22% -4%;border-radius:50%;opacity:0;transition:opacity .6s;pointer-events:none}
.pet .glow.warm{opacity:1;background:radial-gradient(closest-side,rgba(255,190,90,.42),rgba(255,150,50,.14) 60%,transparent)}
.pet .glow.gold{opacity:1;background:radial-gradient(closest-side,rgba(255,226,130,.62),rgba(255,180,40,.22) 55%,transparent);animation:petglow 1.1s ease-in-out infinite alternate}
.pet .glow.night{opacity:1;background:radial-gradient(closest-side,rgba(70,110,220,.42),rgba(30,50,140,.18) 60%,transparent)}
.pet.night video{filter:brightness(var(--nb,.60)) saturate(var(--ns,.62)) contrast(1.05) drop-shadow(1px -1px 1px rgba(170,200,255,.6));transition:filter .8s}
.pet.shake .flip{animation:petshake .28s linear}
@keyframes petglow{to{transform:scale(1.07)}}
@keyframes petshake{25%{transform:translate(3px,-1px)}50%{transform:translate(-3px,1px)}75%{transform:translate(2px,0)}}
.petwin{position:fixed;inset:0;width:100%;height:100%;z-index:6;pointer-events:none;display:none}
.petnear{position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none;display:none}   /* what is nearer to you than he is: over him, under his buttons */
.petlight{position:fixed;inset:0;width:100%;height:100%;z-index:6;pointer-events:none;display:none;mix-blend-mode:hard-light}
.petnight{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:0;transition:opacity 1.6s;background:linear-gradient(rgba(4,8,34,.90),rgba(12,20,70,.74))}
.petnight.on{opacity:1}
.petnight .st{position:absolute;inset:0;width:100%;height:100%}
.petnight.on .st{animation:pettw 3.4s ease-in-out infinite alternate}.petnight.on .b{animation-duration:2.1s;animation-delay:-1s}
.petsky{position:fixed;inset:0;z-index:6;pointer-events:none;overflow:clip;opacity:0;transition:opacity 1.6s}.petsky.on{opacity:1}
.petsky .moon{position:absolute;right:6px;top:46px;width:clamp(76px,8vw,130px);aspect-ratio:1;border-radius:50%;box-shadow:0 0 26px 6px rgba(190,210,255,.42),0 0 90px 36px rgba(120,150,235,.30);transform:translateY(90px);transition:transform 2.6s cubic-bezier(.2,.7,.3,1)}.petsky.on .moon{transform:none}.petsky.on .moon{background:url(pet/fx/moon.webp) center/100%;filter:brightness(1.12)}
.petsky .cloud{position:absolute;left:-60%;top:70px;width:220%;height:150px;opacity:.6}.petsky.on .cloud{background:url(pet/fx/cloud.webp) 0 0/50% 100%;animation:petdrift 60s linear infinite}@keyframes petdrift{to{transform:translateX(25%)}}
.petsky .shoot{position:absolute;left:44%;top:14%;width:130px;height:2px;border-radius:2px;background:linear-gradient(90deg,#fff,rgba(255,255,255,0));opacity:0;transform:rotate(-24deg)}
.petsky.on .shoot{animation:petshoot 7s 1.8s ease-in infinite}
@keyframes pettw{from{opacity:.35}to{opacity:1}}
@keyframes petshoot{0%{opacity:0;transform:rotate(-24deg) translateX(0)}2%{opacity:1}9%{opacity:0;transform:rotate(-24deg) translateX(-330px)}100%{opacity:0}}
.hero .face,.hero #aura{transition:filter 1.4s}.hero.petdim .face{filter:brightness(.6)}.hero.petdim #aura{filter:brightness(.42)}
.petpick{position:fixed;inset:0;z-index:40;background:#000b;display:grid;place-items:center;padding:16px}
.petpick .pp{width:100%;max-width:400px;max-height:92vh;overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:20px;color:var(--text)}
.petpick h2{font-size:19px;margin-bottom:14px}
.petpick .pps{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.petpick [data-p]{display:grid;justify-items:center;gap:6px;padding:8px 6px 10px;border-radius:16px;border:2px solid var(--line);background:var(--bg);color:inherit;font-size:13px}
.petpick [aria-pressed=true]{border-color:var(--accent);box-shadow:0 0 16px rgba(34,211,238,.35)}
.petpick img,.petpick i{width:100%;aspect-ratio:1;object-fit:contain;border-radius:12px;background:radial-gradient(circle at 50% 70%,#1c3a5e,#0a1526)}
.petpick i{position:relative;opacity:.6}.petpick i::after{content:"";position:absolute;left:50%;top:22%;height:56%;border-left:3px solid currentColor;transform:rotate(45deg)}
.petpick .ppx{width:100%;margin-top:14px;padding:12px;border-radius:12px;border:1px solid var(--line);background:none;color:inherit}
.pet .shade{transition:opacity .3s,transform .3s;position:absolute;left:50%;bottom:1.5%;width:44%;height:8%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.72),rgba(0,0,0,.34) 45%,transparent)}
.pet.sit .shade{bottom:3.5%;width:50%}
.pet .hit{position:absolute;left:28%;top:12%;width:44%;height:84%;pointer-events:auto;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;background:none;border:0;padding:0}
.pet.running .hit{pointer-events:none}   /* he passes in front of DIYAN's face: taps go through him to what is behind */
.pet .hit:focus-visible{outline:2px solid #22d3ee;border-radius:14px}
.pet .zz{position:absolute;left:78%;top:52%;font-weight:800;color:#a5f3fc;text-shadow:0 0 8px #22d3ee;opacity:0;pointer-events:none}
.pet.asleep .zz{animation:petz 3.6s ease-in-out infinite}
.pet.asleep .zz:nth-of-type(2){animation-delay:1.2s}.pet.asleep .zz:nth-of-type(3){animation-delay:2.4s}
@keyframes petz{0%{opacity:0;transform:translate(0,0) scale(.5)}25%{opacity:1}100%{opacity:0;transform:translate(16px,-46px) scale(1.25)}}
.pet-tray{position:absolute;left:0;top:0;width:82px;display:grid;grid-template-columns:repeat(2,38px);gap:6px;z-index:5;opacity:0;transform:scale(.7);pointer-events:none;transition:opacity .18s,transform .18s}
.pet-tray.open{opacity:1;transform:none;pointer-events:auto}
.pet-tray button.pick{grid-column:1/-1;width:100%;border-radius:19px;font-size:12px;font-weight:700;color:#cffafe}
.pet-tray button{width:38px;height:38px;border-radius:50%;font-size:20px;line-height:1;display:grid;place-items:center;background:rgba(6,14,30,.72);border:1px solid rgba(34,211,238,.5);box-shadow:0 0 12px rgba(34,211,238,.3)}
/* laptop: he plays on the floor of the left panel, under the buttons; on a short window the panel closes up to make room */
@media (min-width:900px){.petroom{--ps:clamp(150px,calc(100vh - 600px),260px)}}
@media (min-width:900px) and (max-height:749px){.side.haspet{padding-top:12px;gap:8px}.side.haspet .hero{height:296px}.side.haspet .note{display:none}.petroom{--ps:clamp(120px,calc(100vh - 480px),180px)}}
@media (max-width:999px) and (orientation:landscape) and (max-height:560px){.petroom{--ps:128px}}
@media (max-width:899px) and (max-height:620px) and (orientation:portrait){.petroom{--ps:132px}}`;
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
      ring(x, y, n) { for (let i = 0; i < n; i++) { const q = i / n * 6.283 + rnd(-.1, .1), v = rnd(.30, .52); add({ k: "spark", x: x + Math.cos(q) * .21, y: y + Math.sin(q) * .30, vx: Math.cos(q) * v, vy: Math.sin(q) * v, drag: 2.6, r: rnd(.016, .036), life: rnd(.45, .85), tw: rnd(8, 16), rot: rnd(0, 1.5), c: i % 3 ? "gold" : "white" }); } },
      dust(x, y, n) { for (let i = 0; i < n; i++) add({ k: "dust", x: x + rnd(-.08, .08), y: y + rnd(-.01, .01), vx: rnd(-.22, .22), vy: rnd(-.10, -.02), drag: 2.4, r: rnd(.03, .055), grow: .11, a: rnd(.22, .38), life: rnd(.5, .9) }); },
      mist(x, y, n) { for (let i = 0; i < n; i++) add({ k: "mist", x, y, vx: rnd(-.34, .34), vy: rnd(.02, .34), drag: 3, r: rnd(.018, .05), grow: .12, a: rnd(.25, .5), life: rnd(.4, .8) }); },
      cloud(x, y, n) { for (let i = 0; i < n; i++) add({ k: "mist", x: x + rnd(-.14, .14), y: y + rnd(-.26, .30), vx: rnd(-.16, .16), vy: rnd(-.14, .02), drag: 2, r: rnd(.11, .19), grow: .10, a: rnd(.55, .85), life: rnd(.45, .75) }); },   // big enough to hide him while he sits down or gets up
      crumb(x, y, n) { for (let i = 0; i < n; i++) add({ k: "crumb", x: x + rnd(-.05, .05), y, vx: rnd(-.14, .14), vy: rnd(-.16, .02), g: 1.5, r: rnd(.006, .012), life: 1.3, floor: .935 }); },
      tear(x, y, w) { for (const s of [-1, 1]) add({ k: "tear", x: x + s * w, y, vx: s * rnd(.012, .03), vy: .04, g: .75, r: rnd(.0045, .007), life: 1.7, floor: .94 }); },
      mote(x, y, n) { for (let i = 0; i < n; i++) add({ k: "spark", x: x + rnd(-.3, .3), y: y + rnd(-.3, .3), vx: rnd(-.03, .03), vy: rnd(-.16, -.05), r: rnd(.010, .024), life: rnd(.9, 1.7), tw: rnd(4, 9), rot: 0, c: "gold" }); }
    };
    function tick(now) {
      const dt = Math.max(.004, Math.min(.05, (now - last) / 1000 || .016)); if (now - last > 45) { if (++slow > 25) off = true; } else slow = Math.max(0, slow - 1); last = now;   // a struggling phone gets the pet without the extras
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

  // ── thread: a light line of points that bends, sways in the air and trails behind what it hangs on; pulled at both ends it runs tight ──
  const breeze = (x, y, t) => 24 * Math.sin(t * .8 + y * .012) + 16 * Math.sin(t * 2.3 + x * .010 + y * .03);
  function Thread(len, x, y, n = 11) {
    const X = [], Y = [], A = [], B = []; for (let i = 0; i <= n; i++) { X[i] = A[i] = x + Math.sin(i * 1.7) * len * .02; Y[i] = B[i] = y + len / n * i * .96; }
    let hx = x, hy = y, ex = null, ey = 0, T = Math.random() * 9;
    const me = { X, Y, len,
      pull(nx, ny, dt, tx, ty) {   // head at nx, ny; tail at tx, ty when somebody holds it
        const k = Math.min(6, Math.ceil(dt * 120)), h = dt / k, l = me.len / n, held = tx !== undefined, across = 1 - Math.exp(-7 * h), along = 1 - Math.exp(-1.4 * h); if (ex === null && held) { ex = tx; ey = ty; } const px = hx, py = hy, qx = ex, qy = ey;
        for (let s = 1; s <= k; s++) {
          T += h; hx = px + (nx - px) * s / k; hy = py + (ny - py) * s / k; const m = held ? n - 1 : n; if (held) { ex = qx + (tx - qx) * s / k; ey = qy + (ty - qy) * s / k; }
          for (let i = 1; i <= m; i++) {
            const j = Math.min(n, i + 1); let ax = X[j] - X[i - 1], ay = Y[j] - Y[i - 1]; const q = Math.hypot(ax, ay) || 1; ax /= q; ay /= q;
            let vx = (X[i] - A[i]) / h - breeze(X[i], Y[i], T), vy = (Y[i] - B[i]) / h; const a = vx * ax + vy * ay, cx = vx - a * ax, cy = vy - a * ay;   // air slows a thread much more sideways than along itself
            vx += breeze(X[i], Y[i], T) - cx * across - a * ax * along; vy += -cy * across - a * ay * along + (held ? 270 : 480) * h; A[i] = X[i]; B[i] = Y[i]; X[i] += Math.max(-900, Math.min(900, vx)) * h; Y[i] += Math.max(-900, Math.min(900, vy)) * h;
          }
          for (let r = held ? 14 : 7; r--;) { X[0] = hx; Y[0] = hy; if (held) { X[n] = ex; Y[n] = ey; } for (let i = 0; i < n; i++) { const dx = X[i + 1] - X[i], dy = Y[i + 1] - Y[i], q = Math.hypot(dx, dy) || 1, e = (q - l) / q; const wa = i === 0 ? 0 : 1, wb = held && i === n - 1 ? 0 : 1, w = wa + wb || 1; X[i] += dx * e * wa / w; Y[i] += dy * e * wa / w; X[i + 1] -= dx * e * wb / w; Y[i + 1] -= dy * e * wb / w; }
            for (let i = 0; i < n - 1; i++) { const dx = X[i + 2] - X[i], dy = Y[i + 2] - Y[i], q = Math.hypot(dx, dy) || 1, e = q < l * 1.8 ? (q - l * 1.8) / q * .22 : 0; if (e) { if (i) { X[i] += dx * e; Y[i] += dy * e; } if (!held || i < n - 2) { X[i + 2] -= dx * e; Y[i + 2] -= dy * e; } } } }   // a thread bends softly, it never folds
        }
        if (!held) ex = null;
      },
      slip() { let q = 0; for (let i = 0; i < n; i++) q += Math.hypot(X[i + 1] - X[i], Y[i + 1] - Y[i]); me.len = q; for (let i = 0; i <= n; i++) { A[i] = X[i]; B[i] = Y[i]; } ex = null; },   // let go: it starts from exactly where it is, as long as it is
      draw(g, wide, col) { g.strokeStyle = col; g.lineWidth = wide; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(X[0], Y[0]); for (let i = 1; i < n; i++) g.quadraticCurveTo(X[i], Y[i], (X[i] + X[i + 1]) / 2, (Y[i] + Y[i + 1]) / 2); g.lineTo(X[n], Y[n]); g.stroke(); } };
    return me;
  }
  // three balloons carry him from here to there. They pull ahead, the threads run tight to his closed fist, and his body hangs and swings below it.
  function Flight(x, y, near, grip, tx, ty, pre = 0) {   // near(y) = his size at that height on the screen, pre = how long his fist still needs to get up
    const S = near(y), f = { x, y, a: 0, t: 0, done: false, left: false, air: 0, dip: 0 }, u = S / 170, R = S * .184, at = f.fist = () => [f.x + grip[0] * near(f.y), f.y - near(f.y) * (.482 - grip[1] - f.dip)], [fx, fy] = at(), far = Math.hypot(tx - x, ty - y), T1 = .90 + pre * .3, T2 = T1 + Math.max(1.7, far / (S * .60)), T3 = T2 + .55, up = Math.max(26 * u, Math.min(92 * u, far * .36, Math.min(y, ty) - S * 1.74));   // as high as the balloons still fit under the top of the screen
    const ez = q => (q = Math.max(0, Math.min(1, q)), q * q * q * (q * (6 * q - 15) + 10)); let va = 0, ox = fx, ovx = 0;
    f.b = [[1, .46, -.22], [2, .42, .24], [0, .68, .02]].map(([c, l, o], i) => ({ c, o: o + grip[0] * .7, L: l * S, x: fx + o * 20, y: fy - R * .5, vx: 0, vy: 0, d: .16 + pre + i * .06, s: .1, full: l * S, r: R, tilt: 0, yaw: i * 2.1, thread: Thread(l * S * .2, fx, fy - R * .4, 11) }));
    f.step = dt => {
      f.t += dt; const t = f.t, px = f.x, w = ez((t - T1) / (T2 - T1)), rise = ez((t - T1) / .62) * (t < T2 ? 1 : 1 - Math.min(1, (t - T2) / (T3 - T2)) ** 1.25);
      const tug = q => (q > 0 && q < 1 ? Math.sin(q * Math.PI) : 0) * 5 * u; f.x = x + (tx - x) * w; f.y = y + (ty - y) * w - up * rise - (t < T1 ? tug((t - .62) / .18) + 1.4 * tug((t - .80) / .2) : 0) + (t > T1 ? 2.4 * u * Math.sin((t - T1) * 5.2) * Math.min(1, t - T1) * rise : 0);
      f.left = t > T1; f.dip = t > T3 ? .04 * Math.exp(-(((t - T3 - .15) / .085) ** 2)) : 0; f.air = Math.min(1, rise); const [hx, hy] = at(), vx = (hx - ox) / Math.max(dt, .004), ax = (vx - ovx) / Math.max(dt, .004); ox = hx; ovx = vx;
      if (t > T1 && t < T3) { const L = S * .62; va += (-900 * u / L * Math.sin(f.a) - .85 * va - Math.max(-500, Math.min(500, ax)) / L * Math.cos(f.a)) * dt; f.a = Math.max(-.33, Math.min(.33, f.a + va * dt)); if (t > T2) f.a *= Math.exp(-dt * 16 * (t - T2) / (T3 - T2)); } else { f.a *= Math.exp(-dt * 12); va = 0; }
      const k = Math.min(6, Math.ceil(dt * 120)), h = dt / k;
      for (const b of f.b) { b.s += (1 - b.s) * (t > b.d ? 1 - Math.exp(-dt * 9) : 0); b.r = R * b.s; b.yaw += dt * .7; b.L = b.full * (.14 + .86 * ez((t - b.d) / .5)); const load = Math.min(1, Math.max(0, (t - T1 + .16) / .22)) * Math.min(1, Math.max(0, (T3 - t) / .2)), far = Math.hypot(b.x - Math.sin(b.tilt) * b.r * .92 - hx, b.y + Math.cos(b.tilt) * b.r * .92 - hy) * 1.012; b.thread.len = b.L + (Math.min(b.L, far) - b.L) * load * .92; }   // they fill one after the other and draw the threads out of his fist; just before he leaves the floor the threads pull tight
      for (let s = 0; s < k; s++) for (const b of f.b) {
        const wind = vx * 1.25 + breeze(b.x, b.y, t) * .8, drag = Math.exp(-3 * h); b.vx = wind + (b.vx - wind) * drag + b.o * 130 * u * h * Math.min(1, Math.max(0, t - b.d - .35)); b.vy = (b.vy - (t < T1 + .7 ? 1050 : 430) * u * b.s * h) * drag;
        for (const c of f.b) if (c !== b) { const dx = b.x - c.x, dy = b.y - c.y, q = Math.hypot(dx, dy) || 1, m = (b.r + c.r) * .93; if (q < m) { const e = (m - q) * 26 * h / q; b.vx += dx * e * 9; if (dy < 0) b.vy += dy * e * 9; } }
        b.vx += (Math.max(0, b.r + 6 - b.x) - Math.max(0, b.x + b.r + 6 - innerWidth)) * 260 * h; b.x += b.vx * h; b.y += b.vy * h; const low = hy - b.r * 1.15; if (b.y > low) { b.y += (low - b.y) * Math.min(1, 14 * h); if (b.vy > 0) b.vy = 0; }   // a full balloon stands over the fist, never beside it
        const dx = b.x - hx, dy = b.y - hy, q = Math.hypot(dx, dy) || 1, m = b.L * .995 + b.r * .92; if (q > m) { const nx = dx / q, ny = dy / q, vn = b.vx * nx + b.vy * ny; b.x = hx + nx * m; b.y = hy + ny * m; if (vn > 0) { b.vx -= vn * nx * 1.15; b.vy -= vn * ny * 1.15; } }
      }
      for (const b of f.b) { const q = Math.atan2(b.x - hx, hy - b.y) * .8 * Math.min(1, t); b.tilt += (q - b.tilt) * (1 - Math.exp(-dt * 7)); b.thread.pull(b.x - Math.sin(b.tilt) * b.r * .92, b.y + Math.cos(b.tilt) * b.r * .92, dt, hx, hy); }
      if (t >= T3) f.done = true; return f;
    };
    return f;
  }
  // ── the glass of the screen: he comes up to it. A track goes with the clip: how far away he is in every picture, so he grows as in real life ──
  let BREATH = null;
  function Glass(tr, W, H, x, y, s, touch, holes = []) {   // x, y = where his feet are now, s = his size there, touch = his own prints: rows = palm, knuckles, nose and cheeks; columns = five steps of drying, holes = the message box and its buttons [x, y, w, h, r]: they shine through him, so they are always found
    const F = tr.fps || 30, U0 = .342857, D0 = tr.d[0], N = tr.d.length, dm = Math.min(...tr.d), k0 = s / U0, kn = Math.max(1, Math.min(tr.fit[0] * W / tr.fit[1], tr.fit[2] * H / tr.fit[3]) / k0), X0 = x, Y0 = y - s * .442, Cx = W / 2, Cy = i => tr.look[1] * H + (tr.top ? tr.top[i] : tr.look[0]) * k0 * kn, rnd = (a, b) => a + Math.random() * (b - a);
    const P = tr.p && (() => {   // filmed running up from far away. First he is small and covers the floor at a steady pace: his size goes with 1 / distance, feet come down the window. From picture J the film simply stands in the window as it was shot; in a window wider than the film he comes nearer still (tr.wide), so its sides stay out of sight
      const J = tr.p.length, K = H * 1.012 / tr.film[1], S0 = s * .804, mix = (a, b, q) => a + (b - a) * q, film = i => { const j = i - J + 1, k = K * tr.c[j], z = tr.wide && W > K * tr.film[0] ? tr.wide[j] : 1, T = H * .03; return [W / 2 + (tr.ax[j] - tr.film[0] / 2) * k * z, T + (H * 1.006 - (tr.film[1] - tr.ay[j]) * k - T) * z, tr.h[j] * k * z]; }, A = [x, y - S0 * tr.eye, S0], B = film(J), M = tr.home ? tr.home.from : N, R = M - (tr.same || []).length, S1 = film(R - 1)[2], near = S => Math.max(0, Math.min(1, (S - S0) / (S1 - S0)));
      const up = i => { let [X, Y, S] = i < J ? [] : film(i); if (i < J) { const p = tr.p[i], e = p * p * (3 - 2 * p); S = 1 / mix(1 / S0, 1 / B[2], p); X = mix(A[0], B[0], e); Y = mix(A[1], B[1], (S - S0) / (B[2] - S0)); } return [X, Y, S]; };
      // he steps back just as he came, picture for picture (tr.same), till he is in the window. There (tr.home) he turns round and walks home, his back to us: u = how much of the floor between he has covered
      const [X1, Y1, SN] = tr.same ? up(tr.same[M - 1 - R]) : [], F1 = tr.same && Y1 - tr.g[M - 1] * SN / .27566;
      return i => {   // y = his face, on the way home his feet
        if (i < R) { const [X, Y, S] = up(i); return { k: S / .27566, x: X, y: Y, q: near(S) }; }
        if (i < M) { const f = tr.same[Math.min(i, M - 1) - R], a = up(f | 0), b = up(Math.ceil(f)), [X, Y, S] = a.map((v, j) => mix(v, b[j], f % 1)); return { k: S / .27566, x: X, y: Y, q: near(S) }; }
        const S = 1 / mix(1 / SN, 1 / S0, tr.home.go[i - M]), u = (S - S0) / (SN - S0); return { k: S / .27566, x: mix(x, X1, u), y: mix(y, F1, u), q: near(S), S };
      };
    })();
    const Z = P ? .16 : 1;   // rings, prints and breath are measured by his face, not by his whole height
    const near = i => P ? P(Math.max(0, Math.min(N - 1, i))).q * (tr.show ? tr.show[i] : 1) : Math.max(0, (1 / tr.d[i] - 1 / D0) / (1 / dm - 1 / D0)) * (tr.show ? tr.show[i] : 1), at = i => { i = Math.max(0, Math.min(N - 1, i)); if (P) return P(i); const q = (D0 - tr.d[i]) / (D0 - dm), k = k0 * kn ** q, g = D0 / tr.d[i] * (1 - q); return { k, x: Cx + (X0 - Cx) * g, y: Cy(i) + (Y0 - Cy(i)) * g }; }, on = (i, u) => { const a = at(i); return [a.x + u[0] * a.k, a.y - u[1] * a.k, a.k]; };
    let fogC = null, blob = null, wiped = 0; const soft = (g, x, y, a, b, r, c) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(a, b); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${c},1)`); q.addColorStop(.62, `rgba(${c},.75)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    const breath = () => BREATH || (BREATH = canvas(384, 384, g => { g.scale(1.5, 1.5); const dot = c => canvas(48, 48, x => soft(x, 24, 24, 24, 24, 0, c)), haze = dot("232,241,250"), bead = dot("255,255,255"), spot = (im, x, y, z) => g.drawImage(im, x - z, y - z, z * 2, z * 2);   // made once, 4.44: it used to be painted anew in the middle of every run
        // thin haze with a ragged edge and tiny beads of water, brightest at the rim, clearest in the middle
      for (let i = 0; i < 210; i++) { const q = rnd(0, 6.283), r = Math.sqrt(Math.random()) * 86, z = rnd(14, 40) * (1 - r / 190); g.globalAlpha = .055 + .03 * r / 86; spot(haze, 128 + Math.cos(q) * r, 128 + Math.sin(q) * r * .92, z); }
      for (let i = 0; i < 620; i++) { const q = rnd(0, 6.283), r = 30 + Math.sqrt(Math.random()) * 74, z = rnd(.35, 1.0); g.globalAlpha = rnd(.15, .5); spot(bead, 128 + Math.cos(q) * r, 128 + Math.sin(q) * r * .95, z); } }));
    const LIFE = [8.5, 5, 6], print = (g, [x, y, k], q, row, span, m, v) => {   // a greasy print on the pane: there from the first touch, then it dries unevenly, finger tips last
      const L = LIFE[row] * (P ? .4 : 1), c = touch.width / 5, r = touch.height / 3, u = Math.max(0, (q - 1.4) / (L - 1)) * 4, n = Math.min(4, u | 0), z = span * k * Z, a = row === 1 ? Math.min(1, Math.max(0, q - .1) * 7) : Math.min(1, .25 + q * .9); g.save(); g.translate(x, y); g.scale(m, 1);
      for (const [i, w] of [[n, 1 - (u - n)], [n + 1, u - n]]) if (i < 5 && w > .01) { g.globalAlpha = a * w * v; g.drawImage(touch, i * c, row * r, c, r, -z / 2, -z / 2, z, z); } g.restore(); };
    return { on, at, near, N, F,
      draw(g, im, i, t) {   // t = seconds since the clip began; after the last picture only what is left on the glass
        g.clearRect(0, 0, W, H); const T = q => t - q / F, live = im && i < N, thin = live && tr.haze ? 1 - (1 - tr.haze) * near(i) : 1;   // haze: his face stays clear while he is right behind his own breath
        if (live) {
          const n = near(i), { k, x, y, S } = at(i), w = (tr.w[i] || 0) * k, h = w * tr.r; g.globalAlpha = tr.dim * Math.min(1, n * 1.6); g.fillStyle = "#020614"; g.fillRect(0, 0, W, H);
          const [fx, fy] = on(i, [0, tr.g[i] || 0]), z = k * .21 / tr.d[i]; if (fy < H + z) { g.globalAlpha = .62 * (1 - .4 * n); soft(g, fx, fy, z, z * .20, 0, "0,0,0"); }
          g.globalAlpha = 1; g.imageSmoothingQuality = "high"; const q = tr.big ? T(tr.hit[0]) : -1, e = q >= 0 && q < .6 ? Math.exp(-q * 9) * Math.cos(q * 21) : 0;   // his face hits the glass: wide and flat for a moment, then it springs back
          const sx = 1 + .13 * e, sy = 1 - .06 * e, [hx, hy] = tr.big ? on(tr.hit[0], tr.at[0]) : [x, y]; if (S) { const z = S / tr.home.body; g.drawImage(im, x - z / 2, y - z * tr.home.floor, z, z); } else g.drawImage(im, hx + (x - w / 2 + (tr.side ? tr.side[i] * k : 0) - hx) * sx, hy + (y - tr.v[i] * k - h / 2 - hy) * sy, w * sx, h * sy);
        }
        tr.hit.forEach((h, n) => { const [x, y, k] = on(h, tr.at[n]); for (let j = 0; j < 3; j++) { const q = (T(h) - j * .075) / .75; if (q <= 0 || q >= 1) continue; const r = k * Z * (.03 + (tr.big ? .62 : .30) * (1 - (1 - q) ** 2)), m = (1 - q) ** 1.7 * (1 - j * .28) * Math.min(1, tr.px[n] / 9); for (const [d, c, a, w] of [[0, "255,255,255", .55, 2.6], [3, "8,20,60", .38, 3], [-4, "190,220,255", .22, 5]]) { g.globalAlpha = Math.min(1, a * m); g.strokeStyle = `rgb(${c})`; g.lineWidth = w; g.beginPath(); g.arc(x, y, Math.max(1, r + d), 0, 6.283); g.stroke(); } } });   // rings run out through the pane from the very spot
        if (touch) for (const [from, i, u, m, row, span] of tr.prints || []) { const q = T(from); if (q > 0 && q < LIFE[row] * (P ? .4 : 1)) print(g, on(i, u), q, row, span, m, ((row === 1 ? .7 : .92) - .40 * (live ? Math.min(1, near(i)) : 0)) * (row === 2 ? thin : 1)); }
        if (tr.fog && T(tr.fog[0]) > 0) {   // his warm breath on the glass, wider than his face and a little to one side so it never looks like a beard; his palm wipes it off and the rest dries
          const [a, b, wa, wb] = tr.fog, q = T(a), end = (wb - a) / F, life = end + .45, D = .5; if (q < life) {
            if (!fogC) { fogC = canvas(Math.ceil(W * D), Math.ceil(H * D), () => {}); blob = breath(); } const f = fogC.getContext("2d"), [x, y, k] = on(b, tr.mouth), r = k * Z * (tr.puff || .33) * (1 - (1 - Math.min(1, q / .7)) ** 3) * (1 - .22 * Math.max(0, (q - 1.2) / (end - 1.2))); f.setTransform(D, 0, 0, D, 0, 0); f.globalCompositeOperation = "source-over"; f.clearRect(0, 0, W, H); f.drawImage(blob, x + k * Z * .05 - r * 1.35, y + k * Z * .035 - r * 1.2, r * 2.7, r * 2.4);
            const m = Math.min(wb, Math.floor(t * F)); if (m > wa) { f.globalCompositeOperation = "destination-out"; f.lineCap = f.lineJoin = "round"; for (const [z, a, o] of [[.40, .22, -.02], [.33, .28, -.02], [.27, .36, -.01], [.20, .5, 0], [.14, .6, 0]]) { f.strokeStyle = `rgba(0,0,0,${a})`; f.lineWidth = k * z; f.beginPath(); for (let j = wa; j <= m; j++) { const [x, y] = on(j, tr.palm[j - wa]); f[j > wa ? "lineTo" : "moveTo"](x, y + k * o); } f.stroke(); } }
            g.globalAlpha = .52 * Math.min(1, (life - q) / .45) * thin; g.drawImage(fogC, 0, 0, W, H); } }
        if (live) { g.globalCompositeOperation = "destination-out"; g.globalAlpha = .62 * Math.min(1, near(i) * 1.4); g.fillStyle = "#000"; const z = 1 + .032 * near(i); for (const [x, y, w, h, r] of holes) { g.beginPath(); g.roundRect(W / 2 + (x - W / 2) * z, H / 2 + (y - H / 2) * z, w * z, h * z, r * z); g.fill(); } g.globalCompositeOperation = "source-over"; }
        g.globalAlpha = 1; return live || t < N / F + (tr.after || 0);
      } };
  }
  // 4.45 (Ram, Jan 2: "action stuck especially working towards screen"): the big films are plain ones now, colour on the left and his shape in grey on the right. A see-through film can only be unpacked by the
  // processor, twice for every picture, while the phone's video chip plays a plain one by itself; the graphics chip then cuts him out. Gives a canvas with the film's present picture, or null
  const Cutout = () => {
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl", { antialias: false, depth: false, stencil: false });
    if (!gl) {   // no graphics chip: the grey half becomes his shape with a filter, slower but the same picture
      const hold = document.createElement("div"); hold.innerHTML = '<svg width="0" height="0" style="position:absolute"><filter id="petcut" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0"/></filter></svg>'; document.body.append(hold.firstChild); const g = document.createElement("canvas"), x = g.getContext("2d"); if (!("filter" in x)) return null;
      return v => { const w = v.videoWidth / 2, h = v.videoHeight; if (!w) return null; if (g.width !== w || g.height !== h) { g.width = w; g.height = h; } x.globalCompositeOperation = "copy"; x.filter = "url(#petcut)"; x.drawImage(v, w, 0, w, h, 0, 0, w, h); x.filter = "none"; x.globalCompositeOperation = "source-in"; x.drawImage(v, 0, 0, w, h, 0, 0, w, h); return g; };
    }
    const pr = gl.createProgram(); [[gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, "precision highp float;varying vec2 u;uniform sampler2D f;uniform float e;void main(){float x=clamp(u.x*.5,e,.5-e),a=texture2D(f,vec2(x+.5,u.y)).g;gl_FragColor=vec4(texture2D(f,vec2(x,u.y)).rgb*a,a);}"]].forEach(([k, c]) => { const h = gl.createShader(k); gl.shaderSource(h, c); gl.compileShader(h); gl.attachShader(pr, h); });
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const edge = gl.getUniformLocation(pr, "e");
    return v => { const w = v.videoWidth / 2, h = v.videoHeight; if (!w || gl.isContextLost()) return null; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); gl.uniform1f(edge, .25 / w); } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv; };
  };
  let cutout = null;   // one for all pets: a phone allows only a few of these
  // the whole window answers a knock like a pane in its frame: pushed in, springs back out, settles. L = [[when (ms), how hard 0..15], ...]; z = in (-) and out (+), as a share of its size
  const quake = (L, now, tau, hz) => { let x = 0, y = 0, z = 0; for (const [at, a] of L) { const q = (now - at) / 1000; if (q < 0 || q > tau * 6) continue; const e = a * Math.exp(-q / tau) * Math.min(1, .35 + q / .022), c = Math.cos(6.283 * hz * q); x += e * .28 * Math.sin(6.283 * hz * .83 * q); y += e * .35 * Math.sin(6.283 * hz * q); z -= e * c * .0021; } return { x, y, z, still: L.every(([at]) => now - at > tau * 6000) }; };

  // a picture, unpacked beside the page: the first balloon no longer stops everything while its sheet is opened
  const picture = src => window.createImageBitmap ? fetch(src).then(r => { if (!r.ok) throw new Error(src); return r.blob(); }).then(b => createImageBitmap(b)) : new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  // ── effects over the whole DIYAN window: only when he is tapped, a few seconds long, and never in the way of typing or taps ──
  const canvas = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; };
  const ART = {   // small things drawn once
    streak: () => canvas(6, 96, x => { const g = x.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, "rgba(200,224,255,0)"); g.addColorStop(.72, "rgba(222,236,255,.95)"); g.addColorStop(1, "rgba(222,236,255,0)"); x.fillStyle = g; x.beginPath(); x.ellipse(3, 48, 2.6, 48, 0, 0, 7); x.fill(); }),
    blot: ([h]) => canvas(48, 48, x => { x.filter = "blur(4px)"; x.translate(24, 24); x.rotate(.5); x.fillStyle = `hsl(${h},85%,62%)`; x.fillRect(-12, -7, 24, 14); })
  };
  // the sky while he sleeps: 220 stars on two layers that twinkle in turn, and a moon with seas and craters
  const starry = (w, h, n) => canvas(w, h, x => { for (let i = 0; i < n; i++) { const a = Math.random() * w, b = Math.random() * h, r = .35 + Math.random() ** 4 * 1.5, big = i < 12; if (big) { const g = x.createRadialGradient(a, b, 0, a, b, 9); g.addColorStop(0, "rgba(200,220,255,.75)"); g.addColorStop(1, "rgba(150,185,255,0)"); x.fillStyle = g; x.fillRect(a - 9, b - 9, 18, 18); } x.fillStyle = ["#fff", "#dbe9ff", "#fff1d2"][i % 3]; x.globalAlpha = .55 + Math.random() * .45; x.beginPath(); x.arc(a, b, big ? 1.7 : r, 0, 7); x.fill(); x.globalAlpha = 1; } });
  // pictures rendered in 3D: name -> [columns, rows]. Made by creative/diyan-pet/src_fx in the shared folder.
  const SHEET = { balloon: [16, 4], tear: [4, 4], print: [5, 1], lips: [2, 2], laddu: [12, 1], butterfly: [10, 3], rays: [1, 1] };
  // far things fly behind him (cv), near ones in front of him (nv): `fore` on a piece says which, by its size
  function Win(cv, still, hear, lv, nv) {
    const FAR = cv.getContext("2d"), NEAR = nv.getContext("2d"); let g = FAR, fore = false; const L = lv.getContext("2d"), P = [], rnd = (a, b) => a + Math.random() * (b - a), A = {}, glowC = puff(255, 214, 130), whiteC = puff(255, 250, 235), dropC = puff(214, 232, 255), S = {};
    const art = k => (A[k] || (A[k] = (k === "blot" ? [[190], [42], [335], [265], [145]] : [[]]).map(t => ART[k](t)))); let raf = 0, last = 0, slow = 0, off = false, W = 0, H = 0, D = 1;
    // a sheet is ready with two extra copies: out of focus (for things close to you) and black (for soft shadows)
    const ready = k => S[k] || (S[k] = picture(`pet/fx/${k}.webp`).then(im => { const [c, r] = SHEET[k], w = im.width / c, h = im.height / r, copy = (z, b, dark) => canvas(Math.round(im.width * z), Math.round(im.height * z), (x, a, d) => { x.filter = `blur(${b}px)`; x.drawImage(im, 0, 0, a, d); if (dark) { x.filter = "none"; x.globalCompositeOperation = "source-in"; x.fillStyle = "#03071a"; x.fillRect(0, 0, a, d); } });
      return S[k] = { im, w, h, near: k === "balloon" || k === "butterfly" ? copy(.6, 1.1) : null, dark: k === "rays" || k === "print" || k === "tear" ? null : copy(.25, 1.6, 1) }; }));
    const pic = (k, c, r, x, y, w, v) => { const s = S[k], im = v ? s[v] : s.im, z = im.width / s.im.width, h = w * s.h / s.w; g.drawImage(im, (c * s.w + .5) * z, (r * s.h + .5) * z, (s.w - 1) * z, (s.h - 1) * z, x - w / 2, y - h / 2, w, h); };
    const NEED = { hearts: ["balloon", "tear"], kisses: ["lips", "print"], flock: ["butterfly"], laddus: ["laddu"], burst: ["rays"], sun: ["rays"] };
    const size = () => { D = Math.min(devicePixelRatio || 1, slowPhone() ? 1.2 : 1.5); const w = Math.round(cv.clientWidth * D), h = Math.round(cv.clientHeight * D); for (const c of [cv, nv]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } W = w / D; H = h / D; if (lv.width !== Math.ceil(W / 2) || lv.height !== Math.ceil(H / 2)) { lv.width = Math.ceil(W / 2); lv.height = Math.ceil(H / 2); L.setTransform(.5, 0, 0, .5, 0, 0); } };
    const add = (n, f) => { for (let i = 0; i < n && P.length < 720; i++) P.push(Object.assign({ t: 0, d: 0, vx: 0, vy: 0, g: 0, rot: 0, vr: 0, a: 1 }, f(i, n))); };
    const burst = (x, y, n, s, fore) => add(n, () => { const q = rnd(0, 6.283), v = rnd(40, 190) * s; return { k: "star", fore, x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, g: 160, r: rnd(3, 9) * s, life: rnd(.5, 1), tw: rnd(8, 16), rot: rnd(0, 1.5) }; });
    const clearOf = (x, y, r) => [still.keep()[0]].every(b => x + r < b.left - 14 || x - r > b.right + 14 || y + r < b.top - 14 || y - r > b.bottom + 14);   // never over the pet
    const head = () => { const b = still.keep()[0], h = b.bottom - b.top; return { x: (b.left + b.right) / 2, y: b.top + h * .17, r: h * .19, low: b.top + h * .36 }; };
    const past = (p, one) => { const q = head(), d = p.x - q.x, far = one ? p.r * .6 : p.r * .95 + q.r * .6 + p.sw * .5; if (one || Math.abs(d) < far) { const z = one ? (q.x < W / 2 ? 1 : -1) : Math.sign(d) || 1, a = q.x + z * far; p.x = a > 0 && a < W ? a : q.x - z * far; } return p; };   // sideways, and never out of the window
    const balloon = (o, near) => Object.assign({ k: "balloon", c: Math.random() * 4 | 0, r: 40, vy: -120, sw: rnd(8, 20), f: rnd(.8, 1.3), ph: rnd(0, 6), y1: rnd(0, 6), m: Math.random() < .5, f2: rnd(.5, .9), life: 9, near, len: rnd(2.3, 3.3) }, o);
    const show = {
      hearts() { const n = W < 600 ? 22 : 34; add(n, i => { const near = i === 5 || (W > 600 && i === 19), far = i % 3 === 0; const one = i === 7, p = balloon({ c: (i * 3 + (i >> 2)) % 4, x: near ? (still.x() < W / 2 ? rnd(.82, .96) : rnd(.04, .18)) * W : ((i * 9 % n) + rnd(.1, .9)) / n * W, y: H + rnd(60, 220) + (near ? 60 : 0), vy: -(near ? rnd(.34, .40) : far ? rnd(.15, .19) : rnd(.21, .28)) * H, r: near ? rnd(70, 82) : far ? rnd(17, 24) : i % 3 === 1 ? rnd(40, 48) : rnd(30, 38), d: near ? 1.1 : rnd(0, 2.2), a: far ? .92 : 1 }, near); if (one) p.r = 42, p.vy = -.31 * H, p.d = .3; p.fore = near || p.r >= 40; return p.fore && !near ? past(p, one) : p; }); P.sort((a, b) => a.r - b.r); },
      free(f) { for (let i = P.length; i--;) if (P[i].f === f) P.splice(i, 1); for (const b of f.b) b.thread.slip(), P.push(Object.assign({ t: 0, d: 0, g: -250, drag: .55, rot: 0, vr: 0, a: 1 }, balloon({ c: b.c, x: b.x, y: b.y, vx: b.vx * .4, vy: Math.min(-40, b.vy), r: b.r, life: 7, ph: 0, m: false, soft: true, lean: b.tilt, thread: b.thread, front: true, y1: b.yaw }))); },   // he lets go: they drift up with their threads
      carry(f, move) { P.push({ k: "bunch", f, move, front: true, t: 0, d: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, rot: 0, vr: 0, a: 1, life: 60 }); },
      kisses() { const n = Math.round(Math.min(26, 10 + W / 80)), cols = W < 600 ? 3 : 6, rows = Math.ceil(n / cols), at = [...Array(n).keys()].sort(() => Math.random() - .5);   // one per part of the screen, so they cover it without piling up
        add(n, i => { const q = at[i], r = [38, 50, 64][i % 3] * rnd(.92, 1.06) * (W < 600 ? .9 : 1.25); let x, y, k = 0; do { x = Math.max(r, Math.min(W - r, (q % cols + rnd(.1, .9)) / cols * W)); y = 60 + ((q / cols | 0) + rnd(.2, .8)) / rows * ((still.floor() || H) - 90); } while ((!clearOf(x, y, r * .8) || P.some(o => o.k === "kiss" && Math.hypot(o.x - x, (o.y - y) * 1.3) < (o.r + r) * .95)) && k++ < 40); if (k > 40) { return { life: 0 }; } return { k: "kiss", fore: true, c: i % 5, l: i % 2, x, y, r, rot: rnd(-.75, .75), d: i * .12 + rnd(0, .05), life: 4.2 }; }); },
      flock() { const q = head(); add(W < 600 ? 20 : 30, i => { const s = Math.random() < .5 ? 1 : -1, near = i % 10 === 4, p = { k: "fly", c: i % 3, x: s > 0 ? -50 : W + 50, y: (.10 + .78 * ((i * 7 % 20) + rnd(.1, .9)) / 20) * H, h: rnd(-.45, .35), vx: s * rnd(.15, .27) * W * (near ? 1.4 : 1), r: near ? rnd(52, 64) : rnd(15, 32), near, d: i * .06, f: near ? 3 : rnd(3.6, 5), w: rnd(0, 1), ph: rnd(0, 6), sw: rnd(20, 55), life: 11 }; p.fore = p.r >= 26; if (p.fore && Math.abs(p.y - q.y) < p.r * .6 + q.r) p.y = q.y + p.r * .6 + q.r; return p; }); P.sort((a, b) => a.r - b.r); },
      burst() { const x = still.x(), y = still.y(); add(1, () => ({ k: "halo", life: .9, x, y })); add(1, () => ({ k: "rays", life: 2.6, x, y, rot: rnd(0, 6), vr: .16 }));
        add(W < 600 ? 90 : 130, i => { const q = rnd(0, 6.283), v = rnd(.2, 2.4) * Math.max(W, H) * .8, big = i % 12 === 0; return { k: "ember", fore: big || i % 3 === 0, x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v * .85, g: 210, drag: 2.1, r: big ? rnd(9, 15) : rnd(1.1, 2.6), big, life: rnd(1, 2.3), a: big ? .35 : 1 }; }); add(26, i => { const q = rnd(0, 6.283), v = rnd(.3, 1.6) * Math.max(W, H) * .7; return { k: "star", fore: i % 2 === 0, x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v * .8, g: 60, drag: 2.3, r: rnd(4, 11), life: rnd(1.2, 2.5), tw: rnd(5, 11), rot: rnd(0, 1.5) }; }); },
      rain() { const bar = still.floor() || H; add(1, () => ({ k: "cool", life: 3.4, x: 0, y: bar })); add(W < 600 ? 640 : 700, i => { const z = i % 7 === 0 ? 2 : i % 7 < 3 ? 1 : 0; return { k: "rain", z, fore: z === 2, x: rnd(-.05, 1.12) * W, y: rnd(-140, -30), vx: -(70 + z * 45) * rnd(.8, 1.2), vy: 620 + z * 300 + rnd(0, 90), r: [26, 56, 116][z] * rnd(.8, 1.2), d: rnd(0, 1.9), life: 4, a: [.30, .42, .62][z] * rnd(.8, 1), end: bar - [9, 5, 1][z] - rnd(0, 3) }; }); },
      sun() { add(1, () => ({ k: "warm", life: 3, x: W * .08, y: -H * .04, rot: 1, vr: .06 })); add(46, i => ({ k: "ember", big: true, fore: i % 6 === 0, x: rnd(0, W), y: rnd(.05, .95) * H, vx: rnd(4, 16), vy: rnd(-12, 8), r: i % 6 ? rnd(2, 4.5) : rnd(8, 14), a: i % 6 ? .8 : .28, d: rnd(0, .8), life: rnd(1.4, 2.2) })); },
      laddus() { const bar = still.floor() || H, q = head(); [[W < 600 ? 22 : 38, 1], [W < 600 ? 26 : 42, 0]].forEach(([n, back]) => { const rest = []; add(n, (i, n) => { const r = back ? rnd(15, 22) : rnd(20, 28); let x = 0, y = -1; for (let k = 0; k < 420; k++) { const a = r + Math.random() * (W - 2 * r); let b = bar - r - back * 9; for (const o of rest) { const dx = Math.abs(o.x - a), t = r + o.r; if (dx < t) b = Math.min(b, o.y - Math.sqrt(t * t - dx * dx)); } if (b > y) { y = b; x = a; } } rest.push({ x, y, r }); return { k: "laddu", back, fore: !back && !(Math.abs(x - q.x) < r + q.r && y - r < q.low && y + r > q.y - q.r), x, y: -40, g: 1050, r, d: i / n * 1.7, late: rnd(.95, 1.5), ang: rnd(0, 12), tip: rnd(-.6, .6), roll: rnd(-13, 13), life: 5.2 - i / n * 1.7, b: 0, end: y }; }); }); },
      confetti() { const far = art("blot"), q = head(); add(150, i => { const near = i % 13 === 5, h = i % 5; const r = near ? rnd(16, 24) : 5.5 * rnd(.5, 1.6); const x = rnd(0, W), face = Math.abs(x - q.x) < q.r + r + 12; return { k: "paper", fore: r > 6 && !(face && (near || i % 2)), img: near && far[h], x, y: rnd(-90, -10), vx: rnd(-34, 34), vy: near ? rnd(260, 380) : rnd(150, 290), r, curl: i % 5 === 2, d: rnd(0, 1.6), life: 9, f: rnd(4, 9), ph: rnd(0, 6), rot: rnd(0, 6), vr: rnd(-3, 3), h: [190, 42, 335, 265, 145][(i * 3 + (i / 5 | 0)) % 5], n: 5 + Math.random() * 10 | 0, cu: rnd(.35, .95), ...(near || i % 3 ? {} : (s => ({ x: s < 0 ? -8 : W + 8, y: H * rnd(.62, .72), vx: -s * rnd(160, 1150), vy: -rnd(260, 1150), g: 460, drag: 2.2, d: rnd(0, .45) }))(i % 2 ? 1 : -1)) }; }); },
      mist() { add(12, i => { const q = rnd(-1.2, 1.2) + (still.x() > W / 2 ? Math.PI : 0), v = rnd(.3, 1.1) * W; return { k: "mist", fore: i % 2 === 0, x: still.x(), y: still.y() - 20, vx: Math.cos(q) * v, vy: Math.sin(q) * v * .7, drag: 2.6, r: rnd(20, 50), grow: 120, life: rnd(.8, 1.5), a: rnd(.05, .11) }; }); }
    };
    const lerp = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u)), ease = u => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
    function star(x, y, r, rot, a) { g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.drawImage(glowC, x - r, y - r, r * 2, r * 2); g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(whiteC, -r * 1.4, -r * .09, r * 2.8, r * .18); g.drawImage(whiteC, -r * .09, -r * 1.4, r * .18, r * 2.8); g.restore(); g.globalCompositeOperation = "source-over"; }
    let lit = false;
    function light(p, R, e, heart) {   // sun rays: two layers of the same picture turning against each other, behind him, in front of DIYAN's face
      lit = true; L.globalCompositeOperation = "lighter"; for (const [s, a, z] of [[1, 1, 1], [-1.6, .8, .8]]) { L.save(); L.translate(p.x, p.y); L.rotate(p.rot * s); L.globalAlpha = Math.min(1, e * a); L.drawImage(S.rays.im, -R * z, -R * z, R * z * 2, R * z * 2); L.restore(); } L.globalAlpha = Math.min(1, e * heart); L.drawImage(glowC, p.x - R * .34, p.y - R * .34, R * .68, R * .68); }
    const b8 = f => 8 * Math.min(1, f.t * 3);
    const draw = {
      balloon(p, u, dt) {
        const own = p.soft ? Math.min(1, p.t / 1.6) : 1, s = Math.sin(p.t * p.f + p.ph) * own, x = p.px = p.x + s * p.sw, w = p.r * 2.5, tilt = Math.cos(p.t * p.f + p.ph) * .09 * own + (p.lean || 0) * (1 - own), yaw = p.soft ? 7.5 + 6 * Math.sin(p.y1 + p.t * .7) : 7.5 + 7.4 * Math.sin(p.t * p.f2 + p.y1), i = yaw | 0;
        const kx = x - Math.sin(tilt) * p.r * .94, ky = p.y + p.r * .92;
        if (!p.near) { g.globalAlpha *= .30 * own; pic("balloon", 7, p.c, x + p.r * .22, p.y + p.r * .30, w * 1.04, "dark"); g.globalAlpha = p.a * Math.min(1, (1 - u) * 4); }
        if (!p.thread) p.thread = Thread(p.r * p.len, kx, ky, p.near || p.r < 27 ? 8 : 11); p.thread.pull(kx, ky, dt); p.thread.draw(g, p.near ? 3 : p.soft ? 1.25 : Math.max(.7, p.r * .022), p.near ? "rgba(255,240,245,.28)" : p.soft ? "rgba(255,240,245,.80)" : "rgba(255,240,245,.66)");
        g.save(); g.translate(x, p.y); g.rotate(tilt); if (p.m) g.scale(-1, 1); if (p.near) { g.globalAlpha *= .9; pic("balloon", i, p.c, 0, 0, w, "near"); } else { pic("balloon", i, p.c, 0, 0, w); g.globalAlpha *= yaw - i; pic("balloon", i + 1, p.c, 0, 0, w); } g.restore(); },
      bunch(p, u, dt) {   // the three that carry him; the one behind first
        const f = p.f; if (!f.done || f.tied) { f.step(dt); if (!f.done) p.move(f); } else if (p.over = (p.over || 0) + dt, p.over > .4) p.life = 0;   // he lets go: `free` takes the very same balloons over
        const out = f.b.filter(b => f.t > b.d); if (!out.length) return; for (const b of out) b.thread.draw(g, 1.25, "rgba(255,240,245,.80)"); const [hx, hy] = f.fist(); g.strokeStyle = "rgba(255,240,245,.80)"; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + 2 - f.a * 20, hy + b8(f), hx + 3 - f.a * 34, hy + b8(f) * 1.9); g.stroke();   // the ends hang out below his fist
        for (const b of out) { const i = 7.5 + 6 * Math.sin(b.yaw) | 0; g.save(); g.translate(b.x, b.y); g.rotate(b.tilt); pic("balloon", i, b.c, 0, 0, b.r * 2.5); g.restore(); } },
      tear(p) { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.t * p.f)); pic("tear", p.i, p.c, 0, 0, p.r * 2); g.restore(); },
      flash(p, u) { g.globalCompositeOperation = "lighter"; g.globalAlpha = (1 - u) ** 2 * .8; const r = p.r * (.6 + u); g.drawImage(whiteC, p.x - r, p.y - r, r * 2, r * 2); g.globalCompositeOperation = "source-over"; },
      kiss(p) {   // glossy lips come up to the glass, press, and leave their print
        const t = p.t, w = p.r * 2.5; g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
        if (t > .30) { const k = Math.min(1, (t - .30) / .05); g.globalAlpha = k * Math.min(1, (p.life - t) / 1.2) * .96; pic("print", p.c, 0, 0, 0, w * 1.06); if (t < 1) { g.globalCompositeOperation = "lighter"; g.globalAlpha = k * .45 * (1 - (t - .30) / .70); pic("print", p.c, 0, 0, 0, w * 1.06); g.globalCompositeOperation = "source-over"; } }
        if (t < .46 && !p.bye) { const z = t < .20 ? lerp(1.9, 1, ease(t / .20)) : t < .33 ? 1 - .03 * Math.sin((t - .20) / .13 * 3.14) : lerp(1, 1.5, (t - .33) / .13), a = t < .33 ? Math.min(1, t / .09) : (1 - (t - .33) / .13) ** 1.6; g.globalAlpha = a * .4; pic("lips", t > .16 ? 1 : 0, p.l, p.r * .10 * z, p.r * .16 * z, w * .94 * z, "dark"); g.globalAlpha = a; pic("lips", t > .16 && t < .36 ? 1 : 0, p.l, 0, 0, w * .94 * z); }
        g.restore(); if (!p.hit && t > .22) { p.hit = 1; if (hear) hear("kiss"); burst(p.x, p.y, 3, .5, p.fore); } },
      fly(p, u, dt) {
        p.w += dt * p.f * (Math.sin(p.t * 1.7 + p.ph) > -.55 ? 1 : .12);   // a few beats, then a short glide
        const b = p.w % 1, i = b * 10 | 0, y = p.y + Math.sin(p.t * 1.9 + p.ph) * p.sw - Math.cos(b * 6.283) * p.r * .10, dir = Math.sign(p.vx), q = dir * (.95 + p.h + .30 * Math.cos(p.t * 1.9 + p.ph));
        if (!p.near) { g.globalAlpha *= .28; g.save(); g.translate(p.x + p.r * .5, y + p.r * .9); g.rotate(q); pic("butterfly", i, p.c, 0, 0, p.r * 2, "dark"); g.restore(); g.globalAlpha = p.a * Math.min(1, (1 - u) * 4); }
        g.save(); g.translate(p.x, y); g.rotate(q); pic("butterfly", i, p.c, 0, 0, p.r * 2, p.near && "near"); g.restore(); },
      star(p, u) { star(p.x, p.y, p.r, p.rot, p.a * Math.min(1, (1 - u) * 4) * (.55 + .45 * Math.sin(p.t * p.tw * 2))); },
      ember(p, u) { g.globalCompositeOperation = "lighter"; if (p.big) { g.globalAlpha = p.a * (1 - u); g.drawImage(glowC, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); } else { const v = Math.hypot(p.vx, p.vy), l = Math.max(p.r * 2, Math.min(70, v * .05)); g.globalAlpha = Math.min(1, (1 - u) * 2.5); g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); g.drawImage(glowC, -l, -p.r * 1.6, l * 1.25, p.r * 3.2); g.drawImage(whiteC, -p.r * 1.4, -p.r * .9, p.r * 2.8, p.r * 1.8); g.restore(); } g.globalCompositeOperation = "source-over"; },
      rays(p, u) { light(p, Math.hypot(W, H) * 1.05, Math.sin(Math.min(1, u * 5) * 1.571) * (1 - u) ** 1.1, .55); },
      warm(p, u) { const e = Math.sin(Math.PI * u) ** 1.2, q = L.createLinearGradient(0, 0, W * .7, H); q.addColorStop(0, "rgba(255,184,80,.34)"); q.addColorStop(1, "rgba(255,190,110,0)"); L.globalCompositeOperation = "lighter"; L.globalAlpha = e; L.fillStyle = q; L.fillRect(0, 0, W, H); light(p, Math.hypot(W, H) * 1.35, e, .35); },
      halo(p, u) { lit = true; const R = (.05 + ease(u) * .85) * Math.hypot(W, H), q = L.createRadialGradient(p.x, p.y, Math.max(0, R - 70), p.x, p.y, R + 16), e = Math.min(1, u * 9) * (1 - u) ** 2; q.addColorStop(0, "rgba(255,190,70,0)"); q.addColorStop(.7, `rgba(255,196,84,${e * .5})`); q.addColorStop(.86, `rgba(255,244,214,${e * .95})`); q.addColorStop(1, "rgba(255,200,90,0)"); L.globalCompositeOperation = "lighter"; L.globalAlpha = 1; L.fillStyle = q; L.fillRect(0, 0, W, H); },
      rain(p) { g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(-p.vx, p.vy)); g.drawImage(art("streak")[0], -[.5, .8, 1.3][p.z], -p.r, [1, 1.6, 2.6][p.z], p.r); g.restore(); },
      drop(p) { g.drawImage(dropC, p.x - p.r * 2, p.y - p.r * 2, p.r * 4, p.r * 4); },
      ripple(p, u) { const w = p.r * (1.2 + 2.2 * u); g.drawImage(dropC, p.x - w, p.y - w * .22, w * 2, w * .44); },
      cool(p, u) { const e = Math.sin(Math.PI * Math.min(1, u * 1.05)); g.globalAlpha = .30 * e; g.fillStyle = "#0a1c3c"; g.fillRect(0, 0, W, H); const q = g.createLinearGradient(0, p.y - 150, 0, p.y); q.addColorStop(0, "rgba(190,214,245,0)"); q.addColorStop(.86, "rgba(190,214,245,.24)"); q.addColorStop(1, "rgba(190,214,245,.05)"); g.globalAlpha = e; g.fillStyle = q; g.fillRect(0, p.y - 150, W, 150); },
      laddu(p, u, dt) {
        if (p.y > p.end && p.vy > 0 && !p.out) { if (!p.b && hear) hear("tap", p.r); p.y = p.end; p.vy = p.b > 1 ? 0 : -p.vy * [.22, .3][p.b]; p.roll *= .35; if (++p.b > 2) p.vy = p.g = p.roll = 0; }
        if (!p.out && p.life - p.t < p.late) { p.out = 1; if (hear) hear("off"); p.g = 1500; p.vy = -rnd(40, 260); p.vx = (p.x - W / 2) * rnd(.6, 1.8); p.roll = p.vx * .06; } p.ang += p.roll * dt;
        g.globalAlpha *= .5; pic("laddu", 0, 0, p.x + p.r * .16, p.y + p.r * .28, p.r * 2.45, "dark"); g.globalAlpha = 1; g.save(); g.translate(p.x, p.y); g.rotate(p.tip); pic("laddu", (Math.floor(p.ang) % 12 + 12) % 12, 0, 0, 0, p.r * 2.32); if (p.back) { g.globalAlpha = .5 * Math.max(0, Math.min(1, (p.y - p.end) / 120 + 1)); pic("laddu", 0, 0, 0, 0, p.r * 2.32, "dark"); } g.restore(); },
      paper(p) { const c = Math.cos(p.t * p.f + p.ph), l = 46 + 34 * Math.max(0, c) ** 3 + 12 * Math.abs(c); g.save(); g.translate(p.x + Math.sin(p.t * 2 + p.ph) * 14, p.y); g.rotate(p.rot); if (p.img) { g.globalAlpha *= .6; g.drawImage(p.img, -p.r, -p.r, p.r * 2, p.r * 2); } else if (p.curl) { for (let q = 0; q < p.n; q++) { const a = p.t * p.f * .8 + p.ph + q * p.cu, k = Math.cos(a), X = (q - p.n / 2) * p.r * .5, X2 = X + p.r * .54, Y = Math.sin(a) * p.r * .55, Y2 = Math.sin(a + p.cu) * p.r * .55, w = p.r * .42; g.fillStyle = `hsl(${p.h},85%,${k > 0 ? 52 + 34 * k ** 3 : 34 - 10 * k}%)`; g.beginPath(); g.moveTo(X, Y - w); g.lineTo(X2, Y2 - w); g.lineTo(X2, Y2 + w); g.lineTo(X, Y + w); g.fill(); } } else { g.scale(1, c); const q = g.createLinearGradient(-p.r, 0, p.r, 0); q.addColorStop(0, `hsl(${p.h},85%,${Math.min(94, l + 10)}%)`); q.addColorStop(1, `hsl(${p.h},85%,${l - 14}%)`); g.fillStyle = q; g.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); } g.restore(); },
      mist(p) { g.drawImage(whiteC, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
    };
    // a slow phone loses the extras for good, but never the balloons that carry him: he would hang in the air
    function tick(now) {
      const dt = Math.max(.004, Math.min(.05, (now - last) / 1000 || .016)); if (now - last > 90) { if (++slow > 25) { off = true; for (let i = P.length; i--;) if (P[i].k !== "bunch") P.splice(i, 1); } } else slow = Math.max(0, slow - 1); last = now;
      size(); for (const c of fore ? [FAR, NEAR] : [FAR]) c.setTransform(D, 0, 0, D, 0, 0), c.clearRect(0, 0, W, H); NEAR.setTransform(D, 0, 0, D, 0, 0); fore = false; L.setTransform(.5, 0, 0, .5, 0, 0); if (lit) { L.globalCompositeOperation = "source-over"; L.clearRect(0, 0, W, H); lit = false; }
      // both layers pass in front of DIYAN's face
      for (let pass = 0, i = 0; pass < 2; pass++, i = 0) for (; i < P.length; i++) {
        const p = P[i]; if (!!p.front !== !!pass) continue; if (p.d > 0) { p.d -= dt; continue; } p.t += dt; const u = p.t / p.life;
        if (u >= 1 || (p.k === "balloon" && p.y < -p.r * 4) || (p.k === "fly" && (p.x < -70 || p.x > W + 70)) || ((p.k === "paper" || p.k === "laddu") && p.y > H + 40)) { P.splice(i--, 1); continue; }
        p.vy += p.g * dt; if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; } p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.grow) p.r += p.grow * dt;
        if (p.k === "rain" && p.y > p.end) { P.splice(i--, 1); if (p.z && P.length < 820) { P.push({ k: "ripple", fore: p.fore, x: p.x, y: p.end, t: 0, d: 0, vx: 0, vy: 0, g: 0, rot: 0, vr: 0, a: .22, r: 4 + 4 * p.z, life: .4 }); for (let q = 0; q < 2 * p.z; q++) P.push({ k: "drop", fore: p.fore, x: p.x, y: p.end, t: 0, d: 0, vx: rnd(-60, 60), vy: -rnd(50, 130) * p.z * .7, g: 620, rot: 0, vr: 0, a: .75, r: rnd(.6, 1.3), life: .3 }); } continue; }
        g = p.fore ? NEAR : FAR; if (p.fore) fore = true; g.globalAlpha = p.a * Math.min(1, (1 - u) * 4); draw[p.k](p, u, dt);
      }
      lv.style.display = lit ? "block" : "none"; nv.style.display = fore ? "block" : "none"; raf = P.length ? requestAnimationFrame(tick) : 0; if (!raf) for (const c of [cv, lv, nv]) c.style.display = "none";
    }
    const run = () => { if (!raf) { cv.style.display = "block"; last = performance.now(); raf = requestAnimationFrame(tick); } };
    return { async ready(rest) { for (const k of Object.keys(SHEET)) { await ready(k)?.catch?.(e => { delete S[k]; console.warn("Pet effects:", e); }); await rest(); } },
      calm() { for (const p of P) if (!p.bye && p.k !== "bunch") { p.bye = 1; if (p.d > 0) p.life = 0; else if (p.k === "balloon" || p.k === "fly") { p.vx *= 2.2; p.vy *= 2.2; } else if (p.k === "paper") p.vy *= 1.7; else if (p.k === "laddu") p.life = Math.min(p.life, p.t + .94); else if (p.k === "kiss") p.life = Math.min(p.life, p.t + .9); else p.life = Math.min(p.life, p.t + .35); } },
      go(k, ...a) { if ((off && k !== "free") || document.hidden || (NEED[k] || []).concat(k === "free" || k === "carry" ? ["balloon"] : []).some(s => !S[s] || !S[s].im)) return false; cv.style.display = "block"; size(); show[k](...a); run(); if (hear) hear(k); return true; },
      pop(x, y) { for (let i = P.length; i--;) { const p = P[i]; if (p.k === "balloon" && !(p.d > 0) && Math.hypot((p.px || p.x) - x, p.y - y) < p.r * 1.15) { P.splice(i, 1); const X = p.px || p.x; add(1, () => ({ k: "flash", fore: p.fore, x: X, y: p.y, r: p.r * 1.3, life: .16 })); add(9, i => { const q = rnd(0, 6.283), v = rnd(150, 480); return { k: "tear", fore: p.fore, i: i % 4, c: p.c, x: X + Math.cos(q) * p.r * .5, y: p.y + Math.sin(q) * p.r * .5, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 90, g: 900, drag: 1.6, r: p.r * rnd(.22, .5), rot: rnd(0, 6), vr: rnd(-12, 12), f: rnd(5, 14), life: rnd(.7, 1.2) }; }); burst(X, p.y, 8, .8, p.fore); if (hear) hear("pop"); return true; } } return false; },
      clear() { P.length = 0; }, info: () => ({ n: P.length, off }) };
  }
  // ── sounds: nothing before the first tap, what he does on his own is softer, off with one button, and never over DIYAN's voice or the open mic ──
  const Sounds = (() => {
    const mic = document.getElementById("mic"), face = document.getElementById("face"), buf = {}, on = new Set(), lastAt = {}; let ac = null, out = null, voice = 1, tapAt = 0, woken = false;
    const muted = () => localStorage.getItem("diyan_pet_sound") === "off";
    const busy = () => (mic && mic.classList.contains("live")) || (face && face.classList.contains("talking")) || !!(window.speechSynthesis && speechSynthesis.speaking);
    const load = n => buf[n] || (buf[n] = fetch(`pet/snd/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => { delete buf[n]; }));
    // open the app with #petsounds to check them: names each sound as it starts, and how loud the sound card really got (0 to 100) since the one before
    const check = location.hash === "#petsounds" && document.body.appendChild(Object.assign(document.createElement("div"), { id: "petsounds", style: "position:fixed;left:4px;top:4px;z-index:99999;max-width:96vw;font:12px monospace;color:#9f9;background:#000c;pointer-events:none" })); let meter = null, top = 0; const said = [];
    const tell = n => { if (!check) return; if (!meter) { meter = ac.createAnalyser(); out.connect(meter); const d = new Float32Array(meter.fftSize); setInterval(() => { meter.getFloatTimeDomainData(d); for (const v of d) top = Math.max(top, Math.abs(v)); check.textContent = said.slice(-60).join(" ") + " " + Math.round(top * 100); }, 30); } if (said.length) said[said.length - 1] += ":" + Math.round(top * 100); top = 0; said.push(n); };
    const hush = () => { on.forEach(s => { try { s.stop(ac.currentTime + .06); } catch (e) {} }); on.clear(); };
    const watch = new MutationObserver(() => { if (busy()) hush(); }); [mic, face].forEach(e => e && watch.observe(e, { attributes: true, attributeFilter: ["class"] }));
    const MINE = ["giggle", "laugh", "cry", "achoo", "yum", "peek", "yawn", "ooh", "snore"];   // his voice: each pet has its own pitch
    async function play(n, vol = .5, rate = 1, dur = 0) {
      if (!ac || muted() || busy() || document.hidden) return; if (performance.now() - (lastAt[n] || -999) < 60) return; lastAt[n] = performance.now();
      const b = await load(n); if (!b || muted() || busy()) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (MINE.includes(n) ? voice : 1); v.gain.value = vol; if (dur) { v.gain.setValueAtTime(vol, ac.currentTime + dur); v.gain.linearRampToValueAtTime(0, ac.currentTime + dur + .35); } s.connect(v).connect(out); on.add(s); s.onended = () => on.delete(s); s.start(); tell(n); if (dur) s.stop(ac.currentTime + dur + .4);
    }
    const MOVE = {   // move -> [sound, seconds after the move starts, loudness, pitch, seconds it may last]; q = the cues of this pet's own clip
      clap: q => [...q.map((s, i) => ["clap", s, .8, i % 2 ? 1.06 : 1]), ["giggle", q[0] + .5, .42]],
      peekaboo: q => [["swish", q[0] - .25, .35], ["peek", q[0], .5]],
      sneeze: q => [["achoo", q[0] - .1, .55], ["mist", q[0] + .12, .5]],
      cry: q => [["cry", q[0] - .2, .38], ["giggle", q[1] + .5, .45]],
      sweet: q => [["munch", q[0], .9], ...(q[1] - q[0] > 1.1 ? [["munch", q[0] + 1.05, .8, 1.08]] : []), ["yum", q[1] - .05, .45]],
      hero: q => [["swish", q[0] - .3, .5], ["hero", q[0] - .1, .42]],
      dance: q => [["tune", q[0] + .1, .8, 1, q[1] - q[0] + .2], ["laugh", q[0] + .5, .30], ...Array.from({ length: Math.ceil((q[1] - q[0] - .1) / .33) }, (_, i) => [i % 2 ? "step2" : "step", q[0] + .1 + i * .33, .55])],
      butterfly: q => [["flutter", q[0], .42], ["giggle", q[0] + 1.5, .32]],
      wave: q => [["giggle", .4, .4], ...(q[0] > 1 ? [["kiss", q[0] - .05, .6]] : [])],   // a wave that starts later begins with a blown kiss
      think: q => [["ooh", Math.max(.2, q[0] - .9), .30, .9], ["chime", q[0], .34], ["giggle", q[0] + .25, .36]],
      yawn: q => [["yawn", q[0], .4]],
      sleep_in: () => [["night", .6, .40]], sleep: () => [["snore", 5.4, .6], ["snore", 9.2, .5]], sleep_out: () => [["yawn", .4, .28, 1.12], ["ooh", 1.6, .30, .82]] };
    const WINDOW = { hearts: ["hearts", .55], flock: ["wings", 1], burst: ["glitter", .8], rain: ["rain", .85], sun: ["sun", .38], confetti: ["confetti", 1.1], free: ["whiff", .5], off: ["swish", .16], pop: ["pop", .7], kiss: ["kiss", .42] };   // what fills the window -> its own sound
    function effect(k, r) {   // a sweet that lands is one small tap, the bigger the lower
      if (k === "tap") { const now = performance.now(); if (now - tapAt < 38) return; tapAt = now; return play("tap" + (1 + Math.random() * 3 | 0), .20 + r / 90, (.8 + Math.random() * .2) * Math.sqrt(24 / r)); }
      if (k === "off") { const now = performance.now(); if (now - tapAt < 170) return; tapAt = now; }
      if (WINDOW[k]) play(...WINDOW[k], k === "kiss" || k === "pop" ? .92 + Math.random() * .16 : 1);
    }
    // exact: starts after `ahead` seconds by the sound card's own clock, a little earlier by what the speaker lags behind
    function at(n, ahead, vol = .5, rate = 1) { if (!ac || muted() || busy() || document.hidden) return; load(n).then(b => { if (!b || muted()) return; const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (MINE.includes(n) ? voice : 1); v.gain.value = vol; s.connect(v).connect(out); on.add(s); s.onended = () => on.delete(s); tell(n); s.start(Math.max(ac.currentTime, asked + ahead - (ac.outputLatency || ac.baseLatency || 0))); }); const asked = ac.currentTime; }
    return { muted, busy, play, at, effect, who(v) { voice = v || 1; },
      wake() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (!out) { out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination); } if (ac.state !== "running") ac.resume(); if (woken) return; woken = true; "knock knock2 knock3 thump step step2 pop kiss lift land giggle clap pat rush swish breath squeak peel laugh puff air whiff tap1 tap2 tap3 hearts rain sun wings glitter confetti mist tune munch yum cry achoo peek hero chime ooh flutter yawn night snore".split(" ").reduce((q, n) => q.then(() => load(n)).then(() => new Promise(r => setTimeout(r, 15))), Promise.resolve()); } catch (e) { ac = null; } },
      move(n, q, at, k = 1) { if (!MOVE[n] || !(q.length || n.startsWith("sleep"))) return; if (n !== "sleep") hush(); if (k) MOVE[n](q).forEach(([s, t, v, r, d]) => at(Math.max(0, t), () => play(s, v * k, r, d))); },   // his night tune plays on while he falls asleep
      awake() { if (ac && ac.state !== "running") ac.resume().catch(() => {}); },   // back from another app
      toggle() { localStorage.setItem("diyan_pet_sound", muted() ? "on" : "off"); if (muted()) hush(); return muted(); }, hush };
  })();
  window.diyanPetSounds = Sounds;
  const BIG = { clap: "hearts", heart: "hearts", wave: "hearts", peekaboo: "kisses", kiss: "kisses", butterfly: "flock", hero: "burst", sweet: "laddus", dance: "confetti", sneeze: "mist", cry: "rain" };   // move -> what fills the window

  function Pet(id) {
    const room = document.createElement("div"); room.className = "petroom"; const el = document.createElement("div"); el.className = "pet";
    const me = PETS[id], HAS = me.clips.split(" "), ACTIONS = me.acts, sits = n => me.sit.includes(n), grip = me.grip ? [me.grip[0] - .5, me.grip[1] - .46] : [0, 0];   // grip = the fist that holds the balloon strings
    if (me.night) { el.style.setProperty("--nb", me.night[0]); el.style.setProperty("--ns", me.night[1]); }   // how dark and how colourful he is by moonlight
    el.innerHTML = `<div class="glow"></div><div class="shade"></div><div class="flip"><video muted playsinline></video><video muted playsinline></video></div><canvas class="fx"></canvas><i class="zz">z</i><i class="zz">z</i><i class="zz">Z</i><button class="hit" aria-label="${me.name}: tap to play, drag to move"></button>`;
    const tray = document.createElement("div"); tray.className = "pet-tray"; room.append(el, tray); document.body.append(room); hero.parentElement.classList.toggle("haspet", wide.matches);
    const flip = el.querySelector(".flip"), hit = el.querySelector(".hit"), vids = [...el.querySelectorAll("video")], blobs = {}, t = { alive: true };
    vids.forEach(v => { v.muted = true; });
    const fx = Fx(el.querySelector(".fx")), glow = el.querySelector(".glow"); let cues = [], big = false;
    const sheet = document.createElement("canvas"); sheet.className = "petwin"; const night = document.createElement("div"); night.className = "petnight"; const skyF = document.createElement("div"); skyF.className = "petsky"; skyF.innerHTML = "<i class=moon></i><i class=cloud></i><i class=shoot></i>"; let sky = false; const beam = document.createElement("canvas"); beam.className = "petlight"; document.body.append(night, skyF, beam, sheet); const near = document.createElement("canvas"); near.className = "petnear"; room.append(near);
    const dface = hero.querySelector(".face") || hero, bar = document.querySelector(".bar"), chat = document.getElementById("chat"), barTop = () => bar ? bar.getBoundingClientRect().top : innerHeight;
    const box = (px, py) => { const s = size() * deep(py); return { left: px - s * .19, right: px + s * .19, top: py - s * .82, bottom: py + 4 }; };
    const win = Win(sheet, { x: () => x, y: () => y - size() * deep(y) * .46, floor: barTop, keep: () => [box(x, y), dface.getBoundingClientRect()] }, Sounds.effect, beam, near); Sounds.who(me.voice);
    const tap = e => win.pop(e.clientX, e.clientY);
    let pose = "", front = 0, x = 0, y = 0, state = "", lastTouch = performance.now(), queue = null, seq = 0, bag = [], trayTimer = 0, lastBaby = "", moving = false, held = null, putAt = -1e9, rested = false, films = false, afoot = false, trip = 0, touch1; const touched = new Promise(ok => { touch1 = ok; });
    const clip = n => HAS.includes(n) ? n : "idle", rest = () => pose === "sit" && HAS.includes("sit") ? "sit" : "idle";
    const load = n => blobs[n] || (blobs[n] = fetch(`pet/${id}/${n}.${n === "home" || (me.glass || []).includes(n) ? "mp4" : "webm"}`).then(r => { if (!r.ok) throw new Error(n); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { delete blobs[n]; throw e; }));
    // where he stands: x, y = the point between his feet on the screen. Lower on the screen is nearer to you, so he is a little bigger there.
    const size = () => el.offsetWidth, deep = py => .84 + .30 * Math.max(0, Math.min(1, py / innerHeight));
    const place = (px, py, ms, ease) => { x = px; y = py; const s = size(); el.style.transition = ms ? `transform ${ms}ms ${ease || "linear"}` : "none"; el.style.transform = `translate(${(px - s / 2).toFixed(1)}px,${(py - s * .942).toFixed(1)}px) scale(${deep(py).toFixed(3)})`; };
    const floorAt = right => { const b = bar && bar.getBoundingClientRect(); return b && right > b.left ? b.top : innerHeight - 6; };   // the message box, or the bottom of the window beside it
    const inside = (px, py) => { const s = size() * deep(py); return [Math.max(s * .2, Math.min(innerWidth - s * .2, px)), Math.max(s * .84, Math.min(floorAt(px + s * .2) - 4, py))]; };
    const homeSpot = side => { const r = (wide.matches ? hero.parentElement : hero).getBoundingClientRect(), s = size(); return inside(side < 0 ? r.left + s * .36 : r.right - s * .36, r.bottom - (wide.matches ? 2 : 2 + s * .058)); };   // beside DIYAN's face; on a laptop the floor of the left panel
    const saved = () => { try { const p = JSON.parse(localStorage.getItem("diyan_pet_at")); return p && inside(p[0] * innerWidth, p[1] * innerHeight); } catch (e) { return null; } };
    // what he keeps clear of on his own walks: words, the message box, the buttons, and for standing also DIYAN's face
    const blocks = () => { const R = []; document.querySelectorAll(".who,.side .acct,.langbtn,.bar,#status,.side .note").forEach(e => R.push(e.getBoundingClientRect())); if (chat) for (const m of chat.children) { if (m.classList.contains("empty")) { const r = document.createRange(); r.selectNodeContents(m); R.push(...r.getClientRects()); } else { const r = m.getBoundingClientRect(), c = chat.getBoundingClientRect(), top = Math.max(r.top, c.top), bottom = Math.min(r.bottom, c.bottom); if (bottom > top) R.push({ left: r.left, right: r.right, top, bottom, width: r.width, height: bottom - top }); } } return R.filter(r => r.width && r.height); };
    const free = (px, py, R) => { const b = box(px, py); return R.every(r => b.right + 6 < r.left || b.left - 6 > r.right || b.bottom + 4 < r.top || b.top - 4 > r.bottom); };
    // a free place, and a way there that crosses no words or buttons (floating, his balloons need room too). far = he may also just puff over
    const gait = { ...RUN, ...me.gait }, runs = (dx, dy) => HAS.includes("run") && Math.abs(dx) > size() * gait.near && Math.abs(dx) < size() * gait.far && Math.abs(dy) < Math.abs(dx) * .3;   // far enough to the side: he runs
    function wander(far) {
      const W = blocks(), f = dface.getBoundingClientRect(), s = size(), open = (a, b, up) => { const q = box(a, b); q.top -= up; if (up) { q.left += Math.min(0, grip[0]) * s; q.right += Math.max(0, grip[0]) * s; } return W.every(r => q.right + 6 < r.left || q.left - 6 > r.right || q.bottom + 4 < r.top || q.top - 4 > r.bottom); }; let spare = null;
      for (let k = 0; k < 140; k++) { const [a, b] = inside(Math.random() * innerWidth, s + Math.random() * (innerHeight - s)); if (Math.hypot(a - x, b - y) < s * .55 || !free(a, b, W.concat(f))) continue; spare = spare || [a, b]; const up = runs(a - x, b - y) || b - y > s * .3 && Math.abs(a - x) < (b - y) * .6 ? 0 : s * (.80 - grip[1]); const n = Math.ceil(Math.hypot(a - x, b - y) / 12); let ok = true; for (let i = 0; i <= n && ok; i++) ok = open(x + (a - x) * i / n, y + (b - y) * i / n - (up && 24), up); if (ok) return [a, b]; }
      return far && spare ? [...spare, "puff"] : null; }
    const home = () => { const W = blocks(), h = [homeSpot(-1), homeSpot(1)]; return h.find(p => free(...p, W)) || (wander(true) || h[0]).slice(0, 2); };   // too full everywhere: the edge beside DIYAN's face
    async function puffTo(px, py) { moving = true; Sounds.play("puff", .45 * alone()); fx.go("ring", .5, .46, 20); fx.go("spark", .5, .5, 14); el.classList.add("gone"); await wait(260); if (!t.alive || held) { el.classList.remove("gone"); return false; } place(px, py, 0); await wait(60); el.classList.remove("gone"); fx.go("ring", .5, .46, 20); moving = false; return true; }

    const alone = () => typed() ? 0 : .5;   // what he does on his own is softer, and silent while you write
    // his feet, seconds in the clip at which one touches the floor; a loop goes round and round
    function tread(n, loop, rate, v) { const F = (me.feet || {})[n]; if (!F) return; const L = v.duration || 1; for (let k = 0; k < (loop ? 14 : 1); k++) F.forEach((s, i) => cues.push(setTimeout(() => { if (t.alive && moving) Sounds.play((k * F.length + i) % 2 ? "step2" : "step", .75 * alone(), .97 + Math.random() * .08); }, (s + k * L) / rate * 1000))); }
    // light and particles for a move, timed to the clip (cues = seconds in this pet's own clip)
    function light(n) {
      cues.forEach(clearTimeout); cues = []; glow.className = "glow" + (n === "sleep" ? " night" : ""); el.classList.toggle("night", n === "sleep"); if (n === "sleep_in" && !sky) { sky = true; [["st", starry(innerWidth, innerHeight, 260)], ["st b", starry(innerWidth, innerHeight, 260)]].forEach(([c, v]) => { v.className = c; night.prepend(v); }); } [night, skyF].forEach(e => e.classList.toggle("on", n === "sleep" && big)); hero.classList.toggle("petdim", n === "sleep" && big);
      const loud = window.diyanPetSounds, wide = big && BIG[n]; if (loud) loud.move(n, me.cues[n] || [], (s, f) => cues.push(setTimeout(() => { if (t.alive) f(); }, s * 1000)), big ? 1 : alone()); if (big && n !== "sleep_out") win.calm(); if (n !== "sleep_in" && n !== "sleep" && n !== "sleep_out") big = false;
      const q = me.cues[n], at = (s, f) => cues.push(setTimeout(() => { if (t.alive) f(); }, s * 1000)), every = (a, b, step, f) => { for (let s = a; s < b; s += step) at(s, f); }, hue = (c, a, b) => { at(a, () => glow.className = "glow " + c); at(b, () => glow.className = "glow"); }; if (wide) { at(q ? q[0] : .4, () => win.go(wide)); if (n === "cry") at(q[1] + .3, () => win.go("sun")); } if (!q) return;
      const low = sits(n) ? .13 : 0;   // sitting, his hands and face are lower
      if (n === "clap") q.forEach(s => at(s, () => fx.go("spark", .5, .47 + low, 7)));
      if (n === "peekaboo") { at(q[0], () => fx.go("ring", .5, .40 + low, 26)); hue("warm", q[0], q[0] + 1.4); }
      if (n === "sneeze") at(q[0], () => { if (me.nose !== 0) fx.go("mist", .5, me.nose || .36 + low, 18); el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 320); });
      if (n === "dance") every(q[0], q[1], .3, () => fx.go("dust", .5, .935, 4));
      if (n === "sweet") { hue("warm", q[0] - .4, q[1] + 1.2); every(q[0], q[1], .22, () => fx.go("crumb", .5, me.mouth || .33, 3)); }
      if (n === "cry") { every(q[0], q[1], .24, () => fx.go("tear", .5, (me.eyes || [.042, .262])[1], (me.eyes || [.042, .262])[0])); hue("warm", q[1] + .4, q[1] + 2.4); at(q[1] + .5, () => fx.go("mote", .5, .4, 12)); }
      if (n === "think") { hue("warm", q[0], q[0] + 1.3); at(q[0], () => { fx.go("spark", .35, .38, 14); fx.go("ring", .5, .3, 14); }); }   // the idea comes
      if (n === "hero") { hue("gold", q[0], q[1]); every(q[0], q[1], .22, () => fx.go("mote", .5, .55, 5)); }
      if (n === "butterfly") every(q[0], q[1], .3, () => fx.go("mote", .56, .2, 2));
    }
    // 4.44: while one move plays, the film that most likely comes next waits in the other player with its first picture ready, so there is no stop in between
    const AFTER = { run_in: "run", run: "run_out", walk_in: "walk", walk: "walk_out", reach: "carry", carry: "let_go", sleep_in: "sleep", sleep: "sleep_out" }; let armTimer = 0, ahead = "";
    const arm = n => { const my = seq, v = vids[1 - front]; n = clip(n); load(n).then(url => { if (my === seq && t.alive && v === vids[1 - front] && v.was !== url) { v.was = url; v.src = url; v.preload = "auto"; } }).catch(() => 0); };
    // show a move; resolves when it ends (loops never end by themselves)
    async function show(n, loop, rate = 1) {
      n = clip(n); const my = ++seq, url = await load(n); if (my !== seq || !t.alive) return false;
      const v = vids[1 - front], old = vids[front]; v.loop = !!loop; if (v.was !== url) { v.was = url; v.src = url; } else if (v.currentTime) v.currentTime = 0; v.playbackRate = rate; clearTimeout(armTimer);
      if (v.readyState < 2) await new Promise(r => { v.onloadeddata = v.onseeked = v.onerror = r; setTimeout(r, 4000); }); if (my !== seq || !t.alive) return false;
      await v.play().catch(() => {});
      if (v.requestVideoFrameCallback) await new Promise(r => { v.requestVideoFrameCallback(r); setTimeout(r, 500); });
      if (my !== seq || !t.alive) return false;
      const now = sits(n) ? "sit" : "stand"; const hop = pose && pose !== now; if (hop) { Sounds.play("puff", .45 * alone()); fx.go("cloud", .5, .56, 18); fx.go("ring", .5, .46, 20); await wait(90); el.classList.add("gone"); await wait(150); if (my !== seq || !t.alive) { el.classList.remove("gone"); return false; } v.currentTime = 0; } pose = now; el.classList.toggle("sit", now === "sit"); el.classList.toggle("calm", n === "idle" || n === "sit" || n === "sleep"); light(n); tread(n, loop, rate, v);
      v.classList.add("on"); old.classList.remove("on"); if (hop) el.classList.remove("gone"); front = 1 - front; setTimeout(() => { if (vids[front] !== old) old.pause(); }, 60);
      const then = ahead || AFTER[n] || rest(); ahead = ""; armTimer = setTimeout(() => arm(then), 350);
      if (loop) return true;
      return new Promise(r => { v.onended = () => r(my === seq); if (v.ended) v.onended(); });   // a very short clip can be over before we listen, on a slow phone
    }
    const wait = ms => new Promise(r => setTimeout(r, ms));
    async function go(px, py) {   // his way there: side run if he has one, steps towards you if it is mostly downwards, else three balloons carry him
      const dx = px - x, dy = py - y, s = size(), walks = HAS.includes("walk") && dy > s * .3 && Math.abs(dx) < dy * .6, my = ++trip; moving = true; afoot = runs(dx, dy) || walks; let ok;
      if (runs(dx, dy)) ok = await runTo(px, py); else if (walks) ok = await walkTo(px, py); else ok = await flyTo(px, py);
      if (my !== trip || !moving) return false; moving = afoot = false; el.classList.remove("running", "fly"); return ok;
    }
    async function runTo(px, py) {   // turn and first step, whole cycles, last steps and turn back
      const d = px - x, y0 = y, x0 = x, s = size() * deep(y), dir = Math.sign(d), at = q => y0 + (py - y0) * Math.abs((q - x0) / d);
      if (!await Promise.race([Promise.all(["run_in", "run", "run_out"].map(load)).then(() => true, () => false), wait(1500).then(() => false)])) return true;
      const q = gait, mid = Math.abs(d) - s * (q.step + q.stop), n = Math.max(1, Math.round(mid / s / q.stride)), ms = Math.min(n * q.slow, Math.max(n * q.quick, mid / s / q.speed * 1000)), to = (q, m, e) => place(q, at(q), m, e);
      flip.style.transform = d > 0 ? "scaleX(-1)" : ""; el.classList.add("running");
      const p = show("run_in", false, q.rate), my = seq; setTimeout(() => { if (moving && my === seq) to(x + dir * s * q.step, q.first, "ease-in"); }, q.start * 1000); let ok = await p;
      if (ok) { ok = await show("run", true, n * q.cycle / ms); to(x + dir * mid, ms); await wait(ms - 80); }
      if (ok && moving) { const r = show("run_out", false, q.rate); await wait(80); to(px, q.last, "ease-out"); ok = await r; }
      flip.style.transform = ""; return ok;
    }
    async function walkTo(px, py) {   // small steps towards you
      const ms = (py - y) / (size() * .27) * 1000; if (!await show("walk_in")) return false; if (!await show("walk", true)) return false; const my = seq; place(px, py, ms); await wait(ms); return my === seq && await show("walk_out");
    }
    async function flyTo(px, py) {   // balloons fill at his fist and rise, their threads run tight, he is lifted, swings along and lands with his weight
      const s0 = seq; await Promise.all(["reach", "carry", "let_go"].map(n => HAS.includes(n) && load(n).catch(() => null))); if (s0 !== seq || !t.alive) return false;   // all his clips are here before the balloons start to fill, or he would hang there and wait for the last one
      const pre = HAS.includes("reach") ? .42 : 0, f = Flight(x, y, q => size() * deep(q), grip, px, py, pre); let my = -1, over, wind = 1.1; const landed = new Promise(r => { over = r; });
      flip.style.transition = "none"; flip.style.transformOrigin = `${50 + grip[0] * 100}% ${46 + grip[1] * 100}%`; el.classList.add("fly");
      const ok = win.go("carry", f, () => { if (my !== seq || !t.alive || held) { f.done = true; return over(false); } if (f.t > wind && !f.done) { wind = f.t + 2.5; Sounds.play("air", .8); } place(f.x, f.y, 0); el.style.setProperty("--air", f.air.toFixed(2)); flip.style.transform = `rotate(${(-f.a * 57.3).toFixed(2)}deg)`; if (f.done) over(true); });
      if (!ok) { el.classList.remove("fly"); tidy(); return puffTo(px, py); }
      const up = pre ? show("reach", false, .6) : show("carry", true); my = seq;
      const lost = () => { f.done = true; el.classList.remove("fly"); tidy(); win.go("free", f); return false; };   // somebody else took over before he hung on the threads
      if (!await up) return lost(); if (pre) { const hang = show("carry", true); my = seq; if (!await hang) return lost(); }
      [["squeak", .56, .13, 1.45], ["squeak", .63, .13, 1.6], ["squeak", .70, .13, 1.8], ["lift", 1.02, .34, 1], ["giggle", 1.65, .32, 1]].forEach(([s, d, v, r]) => Sounds.at(s, Math.max(0, d - f.t), v, r));
      const good = await Promise.race([landed, wait(14000).then(() => my === seq && !held)]); f.done = true; tidy(); el.classList.remove("fly"); if (!good || !HAS.includes("let_go")) win.go("free", f); if (good) { place(px, py, 0); if (HAS.includes("let_go")) fx.go("dust", .5, .935, 7); else land(.8); Sounds.play("land", .5); if (HAS.includes("let_go")) { f.tied = true; const r = show("let_go"); setTimeout(() => { f.tied = false; win.go("free", f); }, 190); return r; } } return good;
    }
    const tidy = () => { flip.style.transition = flip.style.transform = flip.style.transformOrigin = ""; };
    // up to the glass: the clip is drawn picture by picture on a canvas over the window; its own clock also times the sound and the shaking of the window
    const isGlass = n => (me.glass || []).includes(n), tracks = me.glass ? fetch(`pet/${id}/glass.json`).then(r => r.json()).catch(() => ({})) : null; const touch = tracks && new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = `pet/${id}/touch.webp`; }); let leave = null, quakes = [], shaking = 0, lift = 0;
    // while he is near, the window stands 3% larger, so that it can be pushed in without its edges showing
    function sway() {
      if (shaking) return; document.body.style.willChange = "transform"; const go = now => { const q = quake(quakes, now, .19, 5.2), c = document.querySelector(".petglass:last-of-type"); if (!leave) lift *= .9; if (!t.alive || (q.still && !leave && lift < .01)) { quakes = []; shaking = lift = 0; document.body.style.transform = document.body.style.willChange = ""; if (c) c.style.transform = ""; return; }
        document.body.style.transform = `translate(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px) scale(${(1 + .032 * lift + q.z).toFixed(4)})`; if (c) c.style.transform = `scale(${(1 + q.z * .4).toFixed(4)})`; shaking = requestAnimationFrame(go); }; shaking = requestAnimationFrame(go);
    }
    async function toGlass(n) {
      const tr = (await tracks)[n], im = await touch, url = await load(n).catch(() => null); cutout = cutout || Cutout(); if (!tr || !url || !cutout || !t.alive || held) return true;
      const my = ++seq, cv = document.createElement("canvas"), g = cv.getContext("2d"), v = document.createElement("video"), D = Math.min(devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight, G = Glass(tr, W, H, x, y, size() * deep(y), im, ["text", "send", "mic"].map(k => document.getElementById(k)).filter(Boolean).map(e => { const q = e.getBoundingClientRect(); return [q.x, q.y, q.width, q.height, Math.min(q.width, q.height) / 2]; })), told = new Set(); cv.className = "petglass"; cv.width = Math.round(W * D); cv.height = Math.round(H * D); g.setTransform(D, 0, 0, D, 0, 0);
      const ready = (v, url) => { v.muted = true; v.playsInline = true; v.src = url; return new Promise(r => { v.oncanplay = v.onerror = r; setTimeout(r, 1500); }); }; await ready(v, url); if (my !== seq || !t.alive) return false;
      light(n); moving = true; tray.classList.remove("open"); document.documentElement.appendChild(cv); let left = "", begun = 0, last = -1, clip = v, base = 0, way = null; if (tr.home) load("home").then(u => { const h = document.createElement("video"); return ready(h, u).then(() => { way = h; }); }).catch(() => 0);   // the way home is its own film
        // beside the page, not in it: when the page shakes he stands still behind the glass
      leave = () => { left = left || "early"; }; sway();
      const done = await new Promise(end => {
        const picture = (now, m) => {
          if (left || my !== seq || !t.alive || Sounds.busy() || typed()) return end(false);
          const at = base / G.F + (m ? m.mediaTime : clip.currentTime), i = Math.min(G.N - 1, Math.round(at * G.F)), due = m && m.expectedDisplayTime || performance.now(); if (!begun) { begun = 1; el.classList.add("gone", "still"); vids[front].pause(); }   // the small film behind him rests meanwhile
          if (i !== last) { const im = cutout(clip); if (!im) { cutout = null; return end(false); } last = i; lift = G.near(i); G.draw(g, im, i, at); }
          tr.snd.forEach(([s, f, vol, rate], j) => { const ahead = f / G.F - at; if (!told.has(j) && ahead < .16 && ahead > -.2) { told.add(j); Sounds.at(s, (due - performance.now()) / 1000 + ahead, vol, rate); } });
          tr.hit.forEach((f, j) => { const ahead = f / G.F - at; if (!told.has("h" + j) && ahead < .16 && ahead > -.2) { told.add("h" + j); quakes.push([due + ahead * 1000, tr.px[j]]); } });
          const stop = base || !tr.home ? G.N : tr.home.from; if (clip.ended || at > stop / G.F - .02) { if (base || !way) return end(true); home(); } next();
        }, next = () => { const c = clip, go = (t, m) => c === clip && picture(t, m); c.requestVideoFrameCallback ? c.requestVideoFrameCallback(go) : requestAnimationFrame(t => go(t)); }, home = () => { base = tr.home.from; clip = way; clip.onended = () => end(true); vids[front].pause(); vids[front].currentTime = 0; clip.play().catch(() => end(false)); };
        v.onended = () => { if (!base) { if (!way) return end(true); home(); next(); } }; setTimeout(() => end(false), G.N / G.F * 1000 + 4000);
        next(); v.play().catch(() => end(false));
      });
      leave = null; moving = false; if (!done) Sounds.hush(); el.classList.remove("gone"); if (!done) { cv.style.opacity = 0; fx.go("ring", .5, .46, 20); setTimeout(() => cv.remove(), 260); }
      else { if (base) vids[front].play().catch(() => 0); else if (tr.show || tr.p) { fx.go("ring", .5, .46, 20); fx.go("spark", .5, .5, 14); } const t0 = performance.now(), fade = () => { if (!t.alive || !G.draw(g, null, 0, G.N / G.F + (performance.now() - t0) / 1000)) return cv.remove(); requestAnimationFrame(fade); }; fade(); }
      setTimeout(() => el.classList.remove("still"), 60); for (const q of [v, way]) if (q) { q.pause(); q.removeAttribute("src"); } return my === seq && !held;
    }
    // coming to the glass on his own: only while nobody types, talks, listens or taps, with long gaps, a few times a visit
    const box1 = document.getElementById("text"), typed = () => !!(box1 && box1.value.trim()); let lastInput = performance.now(), knockAt = -1e9, knocks = 0, bumpAt = performance.now() - 90000, bumps = 0;
    const input = e => { lastInput = performance.now(); if (leave && e.type !== "pointermove") leave(); if (e.type !== "pointermove") Sounds.wake(); }, LIFTS = ["pointerup", "touchend", "click"], INPUTS = ["pointerdown", "keydown", "wheel", "input"], first = () => Sounds.wake();
    const quiet = ms => performance.now() - lastInput > ms && !document.hidden && !Sounds.busy() && !typed() && !document.querySelector(".sheet.open,.petpick,.typing,#dlock,body.langs-open");
    const visit = () => { const now = performance.now(); if (!films) return null; if (isGlass("knock") && knocks < 3 && now - knockAt > 240000 && quiet(45000)) { knocks++; knockAt = now; return "knock"; } if (isGlass("bump") && bumps < 3 && now - bumpAt > 150000 && now - knockAt > 25000 && quiet(20000)) { bumps++; bumpAt = now; return "bump"; } return null; };
    function land(soft) { fx.go("dust", .5, .935, 7); flip.animate([{ transform: "none" }, { transform: `scale(${1 + .07 * soft},${1 - .08 * soft})`, offset: .3 }, { transform: `scale(${1 - .02 * soft},${1 + .03 * soft})`, offset: .62 }, { transform: "none" }], { duration: 380, easing: "ease-out" }); flip.style.transformOrigin = "50% 94%"; setTimeout(() => { flip.style.transformOrigin = ""; }, 390); }

    // picked up with a finger or the mouse: he swings from the shoulders, laughs, and stays where he is put
    function grab(e) {
      const r = el.getBoundingClientRect(), k = r.width / size(); place(r.left + r.width / 2, r.top + r.height * .942, 0); Object.assign(held, { on: true, ox: x - held.x0, oy: y - held.y0, a: 0, va: 0 }); moving = false; queue = null; big = false; cues.forEach(clearTimeout); el.classList.remove("running", "fly", "asleep", "calm"); el.classList.add("held"); tray.classList.remove("open"); state = "held"; flip.style.transform = "";
      Sounds.play("lift", .4); Sounds.play("giggle", .42); show("carry", true); let last = performance.now(), whoosh = last + 500;
      const step = now => { if (!held || !held.on || !t.alive) return; const dt = Math.max(0, Math.min(.04, (now - last) / 1000)); last = now; const [tx, ty] = inside(held.x + held.ox, held.y + held.oy), q = 1 - Math.exp(-dt * 22), nx = x + (tx - x) * q, v = (nx - x) / Math.max(dt, .004); held.va += (-held.a * 70 - held.va * 6 + Math.max(-1400, Math.min(1400, v)) * .9) * dt; held.a = Math.max(-26, Math.min(26, held.a + held.va * dt)); if (Math.abs(v) > 650 && now > whoosh) { whoosh = now + 420; Sounds.play("swish", Math.min(.6, Math.abs(v) / 2200), .9 + Math.random() * .3); } place(nx, y + (ty - y) * q, 0); flip.style.transform = `translateY(-10px) rotate(${held.a.toFixed(2)}deg)`; requestAnimationFrame(step); }; requestAnimationFrame(step);
    }
    async function drop() {
      const a = held.a, [px, py] = inside(held.x + held.ox, held.y + held.oy); held = null; place(px, py, 0); el.classList.remove("held"); flip.style.transform = ""; putAt = lastTouch = performance.now(); localStorage.setItem("diyan_pet_at", JSON.stringify([px / innerWidth, py / innerHeight]));
      flip.animate([{ transform: `translateY(-10px) rotate(${a}deg)` }, { transform: `rotate(${a * .3}deg)`, easing: "ease-out" }], { duration: 130, easing: "ease-in" }).onfinish = () => { land(1); Sounds.play("land", .8); };
      await wait(420); if (held || !t.alive) return; state = "put"; if (await show(Math.random() < .5 ? "clap" : rest())) { rested = false; next(); }
    }
    hit.onpointerdown = e => { if (e.button) return; e.preventDefault(); hit.setPointerCapture(e.pointerId); held = { on: false, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; };
    hit.onpointermove = e => { if (!held) return; held.x = e.clientX; held.y = e.clientY; if (!held.on && Math.hypot(held.x - held.x0, held.y - held.y0) > 8) { Sounds.wake(); grab(e); } };
    hit.onpointerup = () => { if (!held) return; Sounds.wake(); if (held.on) drop(); else { held = null; tapped(); } };
    hit.onpointercancel = () => { if (held && held.on) drop(); else held = null; };
    hit.onclick = e => { if (e.detail === 0) { Sounds.wake(); tapped(); } }; hit.oncontextmenu = e => e.preventDefault();   // keyboard

    async function wake() { el.classList.remove("asleep"); state = "waking"; return show("sleep_out"); }
    async function sleep() { state = "sleep"; if (!await show("sleep_in")) return false; el.classList.add("asleep"); return show("sleep", true); }
    async function act(n) {   // one of the tap actions
      ahead = plan = "";
      if (state === "sleep") { if (!await wake()) return; if (n === "sleep") return next(); }
      if (isGlass(n)) { state = n; big = false; if (n === "bump") bumpAt = performance.now(); if (await toGlass(n)) { rested = false; await show(rest()).catch(() => 0); next(); } return; }
      if (n === "sleep") { if (await sleep()) setTimeout(() => { if (state === "sleep" && performance.now() - lastTouch < NAP_AFTER) act("sleep"); }, 12000); return; }
      state = n; if (await show(n)) { rested = false; next(); }
    }
    const choose = () => { let b, k = 0; do b = me.play[Math.random() * me.play.length | 0]; while (b === lastBaby || (k++ < 2 && sits(b) !== (pose === "sit"))); return b; }; let plan = "";
    async function next() {   // on his own: a calm while after everything he does, then a little play or a walk
      if (!t.alive || held) return;
      if (queue) { const q = queue; queue = null; return act(q); }
      const now = performance.now(), come = visit(); if (come) return act(come); if (now - Math.max(lastTouch, knockAt) > NAP_AFTER) return sleep();
      if (!rested) { rested = true; state = "idle"; for (let i = pose === "sit" ? 4 : 1 + (Math.random() * 1.6 | 0); i--;) { if (!i) ahead = plan = choose(); if (!await show(rest())) return; } return next(); }
      rested = false; const stay = now - putAt < STAY || tray.classList.contains("open"), to = !stay && Math.random() < .55 && wander(true);
      if (to) { state = "walk"; if (await (to[2] ? puffTo(...to) : go(...to))) next(); return; }
      const b = plan && plan !== lastBaby ? plan : choose(); plan = ""; lastBaby = b; state = b; if (await show(b).catch(() => show(rest()))) next();
    }
    function tapped(n) {
      touch1();
      if (state === "sleep" && !n) n = ACTIONS[0][0]; lastTouch = performance.now(); big = true;
      if (!n) { if (!bag.length) bag = ACTIONS.map(a => a[0]).sort(() => Math.random() - 0.5); n = bag.pop(); if (n === state) n = bag.pop() || ACTIONS[0][0]; }
      const b = box(x, y), h = tray.offsetHeight, left = b.right + 100 > innerWidth; tray.style.left = (left ? Math.max(4, b.left - 92) : b.right + 10) + "px"; tray.style.top = Math.max(50, Math.min(barTop() - h - 8, (b.top + b.bottom - h) / 2)) + "px"; tray.style.transformOrigin = left ? "right" : "left";
      tray.classList.add("open"); clearTimeout(trayTimer); trayTimer = setTimeout(() => tray.classList.remove("open"), 8000);
      if (moving && afoot && !el.classList.contains("gone")) {   // 4.44: on foot he stops where he is and does it at once (it felt like a hang when he first walked on); in the air he first lands
        const r = el.getBoundingClientRect(); place(r.left + r.width / 2, r.top + r.height * .942, 0); moving = afoot = false; queue = null; el.classList.remove("running"); flip.style.transform = ""; }
      if (moving) queue = n; else act(n);
    }
    const key = (txt, label, cls, f) => { const b = document.createElement("button"); b.textContent = txt; b.title = label; b.setAttribute("aria-label", label); if (cls) b.className = cls; b.onclick = e => { e.stopPropagation(); Sounds.wake(); f(b); }; tray.appendChild(b); return b; };
    for (const [n, icon, label] of ACTIONS) key(icon, label, "", () => tapped(n));
    const face = b => { b.textContent = Sounds.muted() ? "🔇 Sound off" : "🔊 Sound on"; b.setAttribute("aria-label", Sounds.muted() ? "Turn the pet's sounds on" : "Turn the pet's sounds off"); }; face(key("", "Sound", "pick", b => { Sounds.toggle(); face(b); })); key("Change pet", "Change pet", "pick", () => window.diyanPetChoose());
    const vis = () => { const v = vids[front]; if (document.hidden) { v.pause(); Sounds.hush(); } else { Sounds.awake(); if (!v.ended) v.play().catch(() => {}); } };
    const fit = () => { hero.parentElement.classList.toggle("haspet", wide.matches); if (!moving && !held) place(...inside(...(state === "" ? saved() || home() : [x, y])), 0); };
    let wordTimer = 0; const words = new MutationObserver(() => { clearTimeout(wordTimer); wordTimer = setTimeout(() => { if (!t.alive || moving || held || performance.now() - putAt < STAY || state === "sleep" || free(x, y, blocks())) return; const to = wander(true) || [...home(), "puff"]; state = "walk"; (to[2] ? show(rest()).then(() => 1, () => 1) && puffTo(to[0], to[1]) : go(...to)).then(ok => { if (ok) { rested = false; next(); } }); }, 500); }); if (chat) words.observe(chat, { childList: true, subtree: true, characterData: true });   // new words where he stands: he makes room
    document.addEventListener("visibilitychange", vis); addEventListener("resize", fit); addEventListener("pointerdown", tap, { capture: true, passive: true }); INPUTS.forEach(k => addEventListener(k, input, { capture: true, passive: true })); LIFTS.forEach(k => addEventListener(k, first, { capture: true, passive: true }));   // phones let sound start only when a finger is lifted
    t.stop = () => { t.alive = false; seq++; cues.forEach(clearTimeout); fx.stop(); win.clear(); Sounds.hush(); words.disconnect(); INPUTS.forEach(k => removeEventListener(k, input, { capture: true })); LIFTS.forEach(k => removeEventListener(k, first, { capture: true })); document.querySelectorAll(".petglass").forEach(c => c.remove()); document.body.style.transform = document.body.style.willChange = ""; removeEventListener("pointerdown", tap, { capture: true }); sheet.remove(); beam.remove(); night.remove(); skyF.remove(); hero.classList.remove("petdim"); document.removeEventListener("visibilitychange", vis); removeEventListener("resize", fit); hero.parentElement.classList.remove("haspet"); room.remove(); Object.values(blobs).forEach(p => p.then(u => URL.revokeObjectURL(u), () => {})); };
    t.play = tapped; t.go = go; t.debug = () => ({ state, x, y, size: size(), clip: vids[front].currentTime, pose, moving, fx: fx.info(), win: win.info() });
    place(...(saved() || home()), 0); el.classList.add("gone");
    load("idle").then(async () => { state = me.hello; const p = show(me.hello).catch(() => show("idle")); setTimeout(() => { el.classList.remove("gone"); fx.go("spark", .5, .5, 18); }, 350); if (await p) next();
      await wait(600); win.ready(() => wait(80));
      for (const n of HAS) await load(n).catch(() => {}).then(() => wait(40));
      await Promise.race([touched, wait(25000)]); if (!t.alive || !me.glass) return; const tr = await tracks;   // the three big films (up to 13 MB) come after his first tap, or when the opening rush is over
      for (const n of me.glass.concat(me.glass.some(g => tr[g] && tr[g].home) ? "home" : [])) { if (!t.alive) return; await load(n).catch(() => {}); } films = true; }).catch(e => { console.warn("Pet off:", e.message); t.stop(); });
    return t;
  }
  function start() {
    const id = pick(); if (!PETS[id] || !hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!document.createElement("video").canPlayType('video/webm; codecs="vp9"')) return;
    if (/^((?!chrome|android|firefox).)*safari/i.test(navigator.userAgent)) return;   // Safari plays VP9 without the see-through part
    on = new Pet(id); window.diyanPet = on;
  }
  const listed = fetch("pet/pets.json").then(r => r.json()).then(l => { PETS = l; }).catch(e => console.warn("Pets off:", e.message));
  (window.diyanOpened || (f => f()))(() => setTimeout(() => listed.then(start), 1100));   // once DIYAN himself is there
})();
