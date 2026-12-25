// DIYAN's pet: a small full-body character that runs and plays beside DIYAN's face and reacts when tapped.
// Every move is a see-through WebM (VP9 with alpha) that starts and ends in the same standing pose, so moves join
// without a jump. Two <video> layers swap, so nothing flashes while the next move loads.
// Add a character: put its clips and a square picture.webp in pet/<id>/ and add one entry to pet/pets.json. A move it has no clip
// for falls back to its idle, and the light, dust and sparkles below follow the move's name, so they come for free.
(function () {
  "use strict";
  let PETS = {};   // from pet/pets.json
  const RUN_SPEED = 1.4;                 // pet heights-of-frame per second, matched to his steps so the feet don't slide
  const NAP_AFTER = 90000;               // no touch for this long: he falls asleep (this also rests the phone)
  const pick = () => { const p = localStorage.getItem("diyan_pet"); return p === "off" || PETS[p] ? p : Object.keys(PETS)[0]; };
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
.app{overflow:clip}   /* the pet's light reaches past the edge: a tap on him must never slide the page sideways */
.pet{position:absolute;left:0;bottom:2px;width:var(--ps);height:var(--ps);z-index:3;pointer-events:none;will-change:transform;--ps:168px}
.pet .flip{position:absolute;inset:0}
.pet video{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}
.pet video.on{opacity:1}
.pet.swap video{transition:opacity .2s}.pet.gone .flip{opacity:0;transform:scale(.86)}.pet.gone .shade{opacity:0}.pet .flip{transition:opacity .2s}.pet.gone .hit{pointer-events:none}
.pet .fx{position:absolute;left:-30%;top:-22%;width:160%;height:140%;pointer-events:none}
.pet .glow{position:absolute;inset:-14% -22% -4%;border-radius:50%;opacity:0;transition:opacity .6s;pointer-events:none}
.pet .glow.warm{opacity:1;background:radial-gradient(closest-side,rgba(255,190,90,.42),rgba(255,150,50,.14) 60%,transparent)}
.pet .glow.gold{opacity:1;background:radial-gradient(closest-side,rgba(255,226,130,.62),rgba(255,180,40,.22) 55%,transparent);animation:petglow 1.1s ease-in-out infinite alternate}
.pet .glow.night{opacity:1;background:radial-gradient(closest-side,rgba(70,110,220,.42),rgba(30,50,140,.18) 60%,transparent)}
.pet.night video{filter:brightness(.62) saturate(.62) hue-rotate(12deg) drop-shadow(1px -1px 1px rgba(170,200,255,.5));transition:filter .8s}
.pet.shake .flip{animation:petshake .28s linear}
@keyframes petglow{to{transform:scale(1.07)}}
@keyframes petshake{25%{transform:translate(3px,-1px)}50%{transform:translate(-3px,1px)}75%{transform:translate(2px,0)}}
.petwin{position:fixed;inset:0;width:100%;height:100%;z-index:8;pointer-events:none;display:none}
.petnight{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:0;transition:opacity 1.6s;background:linear-gradient(rgba(4,8,34,.90),rgba(12,20,70,.74))}
.petnight.on{opacity:1}
.petnight .st{position:absolute;inset:0;background:radial-gradient(2.4px 2.4px at 1.3% 67.4%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 7.5% 35.8%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 48.1% 31.9%,#dbe9ff,transparent),radial-gradient(2.4px 2.4px at 47.3% 18.3%,#dbe9ff,transparent),radial-gradient(1px 1px at 96.6% 3.2%,#fff3d6,transparent),radial-gradient(1.7px 1.7px at 36.0% 40.6%,#fff3d6,transparent),radial-gradient(1px 1px at 78.2% 36.9%,#fff3d6,transparent),radial-gradient(1px 1px at 83.4% 45.4%,#fff3d6,transparent),radial-gradient(1px 1px at 18.7% 94.6%,#fff,transparent),radial-gradient(1px 1px at 12.7% 25.1%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 34.7% 35.8%,#fff3d6,transparent),radial-gradient(1.7px 1.7px at 25.6% 46.4%,#fff3d6,transparent),radial-gradient(1px 1px at 74.3% 79.1%,#dbe9ff,transparent),radial-gradient(1.7px 1.7px at 4.6% 93.7%,#fff,transparent),radial-gradient(2.4px 2.4px at 21.4% 51.3%,#dbe9ff,transparent),radial-gradient(1px 1px at 91.0% 34.3%,#fff3d6,transparent),radial-gradient(2.4px 2.4px at 54.4% 31.6%,#dbe9ff,transparent),radial-gradient(1px 1px at 31.0% 79.3%,#fff3d6,transparent),radial-gradient(1px 1px at 15.6% 68.5%,#dbe9ff,transparent),radial-gradient(1px 1px at 16.8% 5.8%,#fff3d6,transparent),radial-gradient(1.7px 1.7px at 53.3% 40.8%,#fff,transparent),radial-gradient(1.3px 1.3px at 73.6% 34.7%,#dbe9ff,transparent),radial-gradient(1px 1px at 45.7% 42.3%,#fff,transparent),radial-gradient(1.7px 1.7px at 96.9% 63.6%,#dbe9ff,transparent),radial-gradient(1px 1px at 33.8% 21.3%,#fff3d6,transparent),radial-gradient(1px 1px at 56.3% 14.0%,#dbe9ff,transparent),radial-gradient(1px 1px at 11.4% 43.6%,#fff,transparent),radial-gradient(2.4px 2.4px at 6.8% 42.2%,#fff,transparent),radial-gradient(2.4px 2.4px at 45.4% 98.9%,#fff,transparent),radial-gradient(1.7px 1.7px at 96.6% 45.4%,#dbe9ff,transparent),radial-gradient(1px 1px at 68.5% 32.1%,#dbe9ff,transparent),radial-gradient(1px 1px at 29.5% 40.6%,#fff,transparent),radial-gradient(1px 1px at 12.0% 81.6%,#fff3d6,transparent),radial-gradient(1px 1px at 95.1% 62.4%,#dbe9ff,transparent),radial-gradient(1px 1px at 86.0% 18.7%,#dbe9ff,transparent),radial-gradient(1px 1px at 27.7% 77.6%,#fff3d6,transparent),radial-gradient(1px 1px at 36.4% 78.0%,#dbe9ff,transparent),radial-gradient(1px 1px at 69.1% 66.1%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 36.6% 70.0%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 82.9% 27.0%,#fff3d6,transparent),radial-gradient(1px 1px at 71.2% 94.8%,#dbe9ff,transparent),radial-gradient(2.4px 2.4px at 64.7% 57.9%,#fff,transparent),radial-gradient(1px 1px at 47.5% 76.8%,#dbe9ff,transparent),radial-gradient(1px 1px at 66.8% 46.4%,#fff3d6,transparent),radial-gradient(1px 1px at 64.4% 79.2%,#dbe9ff,transparent),radial-gradient(1.7px 1.7px at 27.8% 34.9%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 35.3% 83.6%,#fff3d6,transparent),radial-gradient(1px 1px at 45.1% 36.7%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 51.8% 52.9%,#fff,transparent),radial-gradient(1.7px 1.7px at 20.5% 36.5%,#dbe9ff,transparent),radial-gradient(1px 1px at 28.7% 8.7%,#fff3d6,transparent),radial-gradient(1px 1px at 72.6% 17.8%,#fff3d6,transparent),radial-gradient(1.3px 1.3px at 51.6% 92.8%,#dbe9ff,transparent),radial-gradient(1px 1px at 62.1% 76.9%,#fff3d6,transparent),radial-gradient(1.3px 1.3px at 27.5% 98.6%,#fff,transparent),radial-gradient(1.3px 1.3px at 16.7% 44.2%,#fff3d6,transparent),radial-gradient(2.4px 2.4px at 18.7% 75.4%,#fff,transparent),radial-gradient(2.4px 2.4px at 62.8% 5.1%,#dbe9ff,transparent)}
.petnight .b{background:radial-gradient(1.6px 1.6px at 32% 50%,#fff,transparent),radial-gradient(7px 7px at 32% 50%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 51% 19%,#fff,transparent),radial-gradient(7px 7px at 51% 19%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 27% 8%,#fff,transparent),radial-gradient(7px 7px at 27% 8%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 13% 20%,#fff,transparent),radial-gradient(7px 7px at 13% 20%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 34% 67%,#fff,transparent),radial-gradient(7px 7px at 34% 67%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 29% 54%,#fff,transparent),radial-gradient(7px 7px at 29% 54%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 85% 6%,#fff,transparent),radial-gradient(7px 7px at 85% 6%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 61% 65%,#fff,transparent),radial-gradient(7px 7px at 61% 65%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 61% 52%,#fff,transparent),radial-gradient(7px 7px at 61% 52%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 66% 76%,#fff,transparent),radial-gradient(7px 7px at 66% 76%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 27% 54%,#fff,transparent),radial-gradient(7px 7px at 27% 54%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 14% 65%,#fff,transparent),radial-gradient(7px 7px at 14% 65%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 32% 5%,#fff,transparent),radial-gradient(7px 7px at 32% 5%,rgba(190,214,255,.55),transparent),radial-gradient(1.6px 1.6px at 92% 37%,#fff,transparent),radial-gradient(7px 7px at 92% 37%,rgba(190,214,255,.55),transparent),radial-gradient(1px 1px at 94.9% 81.2%,#dbe9ff,transparent),radial-gradient(1px 1px at 41.1% 56.3%,#fff3d6,transparent),radial-gradient(1px 1px at 37.2% 14.9%,#fff3d6,transparent),radial-gradient(1px 1px at 38.5% 47.7%,#fff,transparent),radial-gradient(1px 1px at 95.9% 60.6%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 81.5% 65.8%,#dbe9ff,transparent),radial-gradient(1px 1px at 11.6% 56.4%,#fff3d6,transparent),radial-gradient(1.7px 1.7px at 53.9% 32.9%,#fff3d6,transparent),radial-gradient(1px 1px at 37.8% 43.3%,#fff,transparent),radial-gradient(2.4px 2.4px at 49.4% 48.0%,#fff3d6,transparent),radial-gradient(1px 1px at 38.2% 95.2%,#fff,transparent),radial-gradient(1.7px 1.7px at 59.4% 26.5%,#dbe9ff,transparent),radial-gradient(1.7px 1.7px at 49.6% 41.7%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 93.6% 31.1%,#dbe9ff,transparent),radial-gradient(1.7px 1.7px at 15.0% 3.3%,#fff3d6,transparent),radial-gradient(2.4px 2.4px at 61.9% 44.5%,#dbe9ff,transparent),radial-gradient(1px 1px at 4.9% 14.4%,#dbe9ff,transparent),radial-gradient(2.4px 2.4px at 2.3% 53.2%,#dbe9ff,transparent),radial-gradient(1px 1px at 24.9% 47.5%,#fff,transparent),radial-gradient(1px 1px at 25.1% 27.2%,#fff,transparent),radial-gradient(1.3px 1.3px at 71.7% 29.0%,#dbe9ff,transparent),radial-gradient(1px 1px at 60.6% 47.5%,#fff3d6,transparent),radial-gradient(1.3px 1.3px at 85.6% 87.3%,#fff,transparent),radial-gradient(1.7px 1.7px at 2.6% 13.4%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 53.3% 33.9%,#dbe9ff,transparent),radial-gradient(1.7px 1.7px at 72.7% 3.6%,#dbe9ff,transparent),radial-gradient(1px 1px at 36.4% 74.0%,#fff3d6,transparent),radial-gradient(2.4px 2.4px at 14.0% 1.3%,#fff3d6,transparent),radial-gradient(1.3px 1.3px at 45.7% 90.8%,#fff3d6,transparent),radial-gradient(1px 1px at 54.5% 2.4%,#dbe9ff,transparent),radial-gradient(2.4px 2.4px at 59.3% 68.5%,#fff3d6,transparent),radial-gradient(2.4px 2.4px at 64.6% 85.2%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 47.6% 67.9%,#fff3d6,transparent),radial-gradient(1px 1px at 20.3% 30.1%,#fff,transparent),radial-gradient(1.3px 1.3px at 30.8% 1.3%,#dbe9ff,transparent),radial-gradient(2.4px 2.4px at 58.0% 64.5%,#dbe9ff,transparent),radial-gradient(2.4px 2.4px at 90.2% 15.0%,#dbe9ff,transparent),radial-gradient(1.3px 1.3px at 69.1% 88.1%,#dbe9ff,transparent),radial-gradient(2.4px 2.4px at 53.7% 42.7%,#fff3d6,transparent),radial-gradient(1.3px 1.3px at 80.6% 7.7%,#fff,transparent)}
.petnight.on .st{animation:pettw 3.4s ease-in-out infinite alternate}.petnight.on .b{animation-duration:2.1s;animation-delay:-1s}
.petnight .moon{position:absolute;right:7%;top:9%;width:58px;height:58px;border-radius:50%;background:radial-gradient(9px 8px at 34% 38%,rgba(150,140,120,.55),transparent),radial-gradient(6px 6px at 62% 30%,rgba(150,140,120,.45),transparent),radial-gradient(11px 9px at 60% 64%,rgba(150,140,120,.45),transparent),radial-gradient(5px 5px at 30% 68%,rgba(150,140,120,.4),transparent),radial-gradient(circle at 36% 34%,#fffbea,#efe4c4 62%,#a99f86);box-shadow:0 0 26px 8px rgba(214,228,255,.42),0 0 90px 34px rgba(150,185,255,.22)}
.petnight .shoot{position:absolute;left:70%;top:14%;width:130px;height:2px;border-radius:2px;background:linear-gradient(90deg,#fff,rgba(255,255,255,0));opacity:0;transform:rotate(-24deg)}
.petnight.on .shoot{animation:petshoot 7s 1.8s ease-in infinite}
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
.pet .shade{position:absolute;left:50%;bottom:1.5%;width:44%;height:8%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.72),rgba(0,0,0,.34) 45%,transparent);transition:width .5s}
.pet.sit .shade{bottom:3.5%;width:50%}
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
      ring(x, y, n) { for (let i = 0; i < n; i++) { const q = i / n * 6.283 + rnd(-.1, .1), v = rnd(.30, .52); add({ k: "spark", x: x + Math.cos(q) * .21, y: y + Math.sin(q) * .30, vx: Math.cos(q) * v, vy: Math.sin(q) * v, drag: 2.6, r: rnd(.016, .036), life: rnd(.45, .85), tw: rnd(8, 16), rot: rnd(0, 1.5), c: i % 3 ? "gold" : "white" }); } },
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

  // ── effects over the whole DIYAN window: only when he is tapped, a few seconds long, and never in the way of typing or taps ──
  const canvas = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c; };
  const heartPath = (x, r) => { x.beginPath(); x.moveTo(0, r * .92); x.bezierCurveTo(-r * .55, r * .5, -r * 1.02, r * .12, -r * .98, -r * .36); x.bezierCurveTo(-r * .94, -r * .92, -r * .22, -r * 1.02, 0, -r * .46); x.bezierCurveTo(r * .22, -r * 1.02, r * .94, -r * .92, r * .98, -r * .36); x.bezierCurveTo(r * 1.02, r * .12, r * .55, r * .5, 0, r * .92); x.closePath(); };
  const ART = {   // drawn once, then only moved around
    balloon: ([a, b, c]) => canvas(150, 150, x => {   // glossy foil heart: soft window light top left, darker rim, a little light coming through below
      x.translate(75, 74); heartPath(x, 62); let g = x.createRadialGradient(-22, -28, 4, 0, 0, 88); g.addColorStop(0, a); g.addColorStop(.45, b); g.addColorStop(1, c); x.fillStyle = g; x.fill(); x.save(); x.clip();
      g = x.createRadialGradient(16, 34, 2, 10, 26, 46); g.addColorStop(0, "rgba(255,255,255,.28)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(-75, -75, 150, 150);
      x.filter = "blur(5px)"; x.strokeStyle = "rgba(60,0,20,.45)"; x.lineWidth = 9; heartPath(x, 64); x.stroke(); x.fillStyle = "rgba(255,255,255,.85)"; x.beginPath(); x.ellipse(-31, -31, 14, 7.5, -.75, 0, 7); x.fill(); x.filter = "blur(2px)"; x.beginPath(); x.ellipse(20, -40, 9, 3.6, .35, 0, 7); x.fill(); x.restore();
      x.fillStyle = c; x.beginPath(); x.moveTo(-5, 66); x.lineTo(5, 66); x.lineTo(0, 57); x.fill(); }),
    lips: ([r, g, b]) => canvas(170, 120, (x, w, h) => {   // a lipstick print: full lips, fine creases, uneven pressure
      x.translate(w / 2, h / 2); const c = a => `rgba(${r},${g},${b},${a})`, up = () => { x.beginPath(); x.moveTo(-74, -2); x.bezierCurveTo(-54, -24, -30, -46, -15, -43); x.bezierCurveTo(-7, -41, -3, -36, 0, -34); x.bezierCurveTo(3, -36, 7, -41, 15, -43); x.bezierCurveTo(30, -46, 54, -24, 74, -2); x.bezierCurveTo(46, -9, 20, -13, 0, -8); x.bezierCurveTo(-20, -13, -46, -9, -74, -2); }, lo = () => { x.beginPath(); x.moveTo(-70, 3); x.bezierCurveTo(-46, 1, -20, -3, 0, 1); x.bezierCurveTo(20, -3, 46, 1, 70, 3); x.bezierCurveTo(52, 36, 24, 48, 0, 48); x.bezierCurveTo(-24, 48, -52, 36, -70, 3); };
      for (const [f, cy, k] of [[up, -24, -1], [lo, 22, 1]]) {
        f(); const q = x.createRadialGradient(0, cy, 6, 0, cy, 78); q.addColorStop(0, c(.72)); q.addColorStop(.55, c(.92)); q.addColorStop(1, c(.75)); x.fillStyle = q; x.fill(); x.save(); f(); x.clip(); x.globalCompositeOperation = "destination-out"; x.lineCap = "round";
        for (let i = 0; i < 46; i++) { const u = (Math.random() * 2 - 1) * 70, l = 12 + Math.random() * 26; x.strokeStyle = `rgba(0,0,0,${.14 + Math.random() * .42})`; x.lineWidth = .5 + Math.random() * 1.7; x.beginPath(); x.moveTo(u, k * 1); x.quadraticCurveTo(u * 1.04, k * l * .5, u * 1.1 + (Math.random() * 4 - 2), k * l); x.stroke(); }
        for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .3})`; x.beginPath(); x.arc((Math.random() * 2 - 1) * 72, k * Math.random() * 48, Math.random() * 2.4, 0, 7); x.fill(); } x.restore(); } }),
    wing: ([a, b]) => canvas(60, 80, x => { const s = (f) => { x.beginPath(); x.moveTo(2, 40); if (f) { x.bezierCurveTo(14, 4, 46, -4, 56, 10); x.bezierCurveTo(60, 26, 40, 42, 2, 42); } else { x.bezierCurveTo(24, 40, 46, 46, 44, 62); x.bezierCurveTo(38, 80, 14, 70, 2, 44); } };
      for (const f of [0, 1]) { s(f); const g = x.createRadialGradient(4, 40, 3, 20, 36, 46); g.addColorStop(0, a); g.addColorStop(.7, b); g.addColorStop(1, "#3a1c0c"); x.fillStyle = g; x.fill(); x.save(); s(f); x.clip(); x.filter = "blur(2px)"; x.strokeStyle = "rgba(26,12,6,.75)"; x.lineWidth = 7; s(f); x.stroke(); x.filter = "none"; x.strokeStyle = "rgba(40,18,8,.42)"; x.lineWidth = .8; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(2, 41); x.lineTo(60, f ? i * 9 - 6 : 44 + i * 9); x.stroke(); } x.fillStyle = "rgba(255,255,255,.85)"; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(f ? 50 + (i % 2) * 4 : 40 - i * 4, f ? 8 + i * 4 : 68 + (i % 2) * 3, 1.2, 0, 7); x.fill(); } x.restore(); } }),
    laddu: () => canvas(64, 64, x => { let g = x.createRadialGradient(24, 20, 3, 32, 32, 30); g.addColorStop(0, "#ffd98a"); g.addColorStop(.55, "#e79a2f"); g.addColorStop(1, "#8a4a0c"); x.fillStyle = g; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.save(); x.clip(); for (let i = 0; i < 150; i++) { const q = Math.random() * 7, d = Math.sqrt(Math.random()) * 28, lx = 32 + Math.cos(q) * d, ly = 32 + Math.sin(q) * d; x.fillStyle = Math.random() < .5 ? "rgba(120,60,10,.35)" : "rgba(255,226,150,.5)"; x.beginPath(); x.arc(lx, ly, .8 + Math.random() * 1.9, 0, 7); x.fill(); } x.restore(); })
  };
  const TINT = { balloon: [["#ffb3c4", "#f0355f", "#8f0d33"], ["#ffd0dd", "#ff6f9b", "#b3295c"], ["#ffc0b0", "#e8322b", "#7d0d12"], ["#ffe3ef", "#f49ac1", "#a8457a"]], lips: [[214, 22, 62], [232, 60, 104], [176, 14, 44]], wing: [["#ffd08a", "#f0861d"], ["#a9e4ff", "#2b8fe0"], ["#ffc2e6", "#d9509f"]], laddu: [[]] };
  function Win(cv, still) {
    const g = cv.getContext("2d"), P = [], rnd = (a, b) => a + Math.random() * (b - a), A = {}, one = a => a[Math.random() * a.length | 0], glowC = puff(255, 214, 130), whiteC = puff(255, 250, 235);
    const art = k => (A[k] || (A[k] = TINT[k].map(t => ART[k](t)))); let raf = 0, last = 0, slow = 0, off = false, W = 0, H = 0, D = 1, box = null;
    const size = () => { D = Math.min(devicePixelRatio || 1, 1.5); const w = Math.round(cv.clientWidth * D), h = Math.round(cv.clientHeight * D); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } W = w / D; H = h / D; };
    const add = (n, f) => { for (let i = 0; i < n && P.length < 190; i++) P.push(Object.assign({ t: 0, d: 0, vx: 0, vy: 0, g: 0, rot: 0, vr: 0, a: 1 }, f(i, n))); };
    const burst = (x, y, n, s) => add(n, () => { const q = rnd(0, 6.283), v = rnd(40, 190) * s; return { k: "star", x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, g: 160, r: rnd(3, 9) * s, life: rnd(.5, 1), tw: rnd(8, 16), rot: rnd(0, 1.5) }; });
    const clearOf = (x, y, r) => still.keep().every(b => x + r < b.left - 14 || x - r > b.right + 14 || y + r < b.top - 14 || y - r > b.bottom + 14);   // never over the pet or DIYAN's face
    const show = {
      hearts() { const n = Math.round(Math.min(26, 11 + W / 60)); add(n, i => ({ k: "balloon", img: one(art("balloon")), x: (i + rnd(.2, .8)) / n * W, y: H + rnd(50, 240), vy: -rnd(.18, .30) * H, r: rnd(20, 46) * (W < 600 ? .9 : 1.25), d: rnd(0, 2.2), sw: rnd(8, 22), f: rnd(.9, 1.7), ph: rnd(0, 6), life: 7 })); P.sort((a, b) => a.r - b.r); },
      kisses() { const n = Math.round(Math.min(18, 9 + W / 110)), cols = W < 600 ? 3 : 6, rows = Math.ceil(n / cols); const at = [...Array(n).keys()].sort(() => Math.random() - .5);   // one per part of the screen, so they cover it without piling up
        add(n, i => { const q = at[i], r = rnd(30, 54) * (W < 600 ? .82 : 1.2); let x, y, k = 0; do { x = (q % cols + rnd(.22, .78)) / cols * W; y = ((q / cols | 0) + rnd(.2, .8)) / rows * H; } while (!clearOf(x, y, r * .8) && k++ < 14); if (k > 14) { x = rnd(.1, .9) * W; y = rnd(.5, .86) * H; } return { k: "kiss", img: one(art("lips")), x, y, r, rot: rnd(-.55, .55), d: i * .13 + rnd(0, .06), life: 3.6 }; }); },
      flock() { const f = still.keep()[1]; box = f && { x: (f.left + f.right) / 2, y: (f.top + f.bottom) / 2, r: (f.right - f.left) * .62 }; add(W < 600 ? 20 : 30, i => { const s = Math.random() < .5 ? 1 : -1; return { k: "fly", img: one(art("wing")), x: s > 0 ? -40 : W + 40, y: rnd(.12, .85) * H, vx: s * rnd(.16, .30) * W, r: i % 9 === 4 ? rnd(17, 20) : rnd(9, 16), d: i * .11, f: rnd(24, 31), ph: rnd(0, 6), sw: rnd(20, 55), life: 8 }; }); },
      burst() { add(1, () => ({ k: "halo", life: 1.1, x: still.x(), y: still.y(), a: 1 })); add(1, () => ({ k: "rays", life: 2.4, x: still.x(), y: still.y(), rot: rnd(0, 1), vr: .25, a: 1 })); add(W < 600 ? 110 : 150, () => { const q = rnd(0, 6.283), v = rnd(.25, 2.6) * Math.max(W, H) * .8; return { k: "star", x: still.x(), y: still.y(), vx: Math.cos(q) * v, vy: Math.sin(q) * v * .8, g: 30, drag: 2.3, r: rnd(3, 11), life: rnd(1, 2.4), tw: rnd(5, 11), rot: rnd(0, 1.5) }; }); },
      rain() { const bar = still.floor() || H; add(1, () => ({ k: "cool", life: 3.4, x: 0, y: 0 })); add(170, i => { const z = i % 3; return { k: "rain", z, x: rnd(-.05, 1.12) * W, y: rnd(-140, -30), vx: -(70 + z * 45), vy: 620 + z * 300 + rnd(0, 90), r: [22, 46, 80][z], d: rnd(0, 1.9), life: 4, a: [.26, .42, .62][z] * rnd(.8, 1), end: bar - [26, 14, 3][z] - rnd(0, 9) }; }); },
      sun() { add(1, () => ({ k: "warm", life: 2.8, x: W * .08, y: -H * .04, a: 1 })); add(16, () => ({ k: "star", x: rnd(0, W), y: rnd(.1, .9) * H, vx: 0, vy: -14, r: rnd(3, 8), d: rnd(0, 1), life: rnd(1.2, 2), tw: rnd(3, 7), rot: 0 })); },
      laddus() { const bar = still.floor() || H; add(W < 600 ? 14 : 24, () => ({ k: "laddu", img: art("laddu")[0], x: rnd(.04, .96) * W, y: -40, vx: rnd(-20, 20), vy: 0, g: 900, r: rnd(12, 22), d: rnd(0, 1.5), vr: rnd(-4, 4), life: 5, b: 0, end: bar - rnd(0, 6) })); },
      confetti() { add(150, () => ({ k: "paper", x: rnd(0, W), y: rnd(-90, -10), vx: rnd(-34, 34), vy: rnd(150, 290), r: 5.5 * rnd(.5, 1.6), d: rnd(0, 1.6), life: 9, f: rnd(4, 9), ph: rnd(0, 6), rot: rnd(0, 6), vr: rnd(-3, 3), c: `hsl(${one([190, 42, 335, 265, 145])},85%,${rnd(55, 70)}%)` })); },
      mist() { add(12, () => { const q = rnd(-1.2, 1.2) + (still.x() > W / 2 ? Math.PI : 0), v = rnd(.3, 1.1) * W; return { k: "mist", x: still.x(), y: still.y() - 20, vx: Math.cos(q) * v, vy: Math.sin(q) * v * .7, drag: 2.6, r: rnd(20, 50), grow: 120, life: rnd(.8, 1.5), a: rnd(.05, .11) }; }); }
    };
    function star(x, y, r, rot, a) { g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.drawImage(glowC, x - r, y - r, r * 2, r * 2); g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(whiteC, -r * 1.4, -r * .09, r * 2.8, r * .18); g.drawImage(whiteC, -r * .09, -r * 1.4, r * .18, r * 2.8); g.restore(); g.globalCompositeOperation = "source-over"; }
    function tick(now) {
      const dt = Math.min(.05, (now - last) / 1000 || .016); if (now - last > 90) { if (++slow > 25) { off = true; P.length = 0; } } else slow = Math.max(0, slow - 1); last = now;
      size(); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
      for (let i = 0; i < P.length; i++) {
        const p = P[i]; if (p.d > 0) { p.d -= dt; continue; } p.t += dt; const u = p.t / p.life; if (u >= 1 || (p.k === "balloon" && p.y < -90) || (p.k === "fly" && (p.x < -60 || p.x > W + 60)) || (p.k === "paper" && p.y > H + 30)) { P.splice(i--, 1); continue; }
        p.vy += p.g * dt; if (p.drag) { const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; } p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.grow) p.r += p.grow * dt; const fade = Math.min(1, (1 - u) * 4); g.globalAlpha = p.a * fade;
        if (p.k === "balloon") { const s = Math.sin(p.t * p.f + p.ph), x = p.x + s * p.sw, tilt = Math.cos(p.t * p.f + p.ph) * .13, r = p.r * 1.21; p.px = x; g.strokeStyle = "rgba(255,235,240,.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x - tilt * p.r, p.y + p.r * .95); g.bezierCurveTo(x - s * 7, p.y + p.r * 1.6, x + s * 9, p.y + p.r * 2.1, x - s * 4, p.y + p.r * 2.8); g.stroke(); g.save(); g.translate(x, p.y); g.rotate(tilt); g.drawImage(p.img, -r, -r, r * 2, r * 2); g.restore(); }
        else if (p.k === "kiss") { const z = p.t < .16 ? 1.7 - .8 * (p.t / .16) : p.t < .3 ? .9 + .1 * ((p.t - .16) / .14) : 1; g.globalAlpha = Math.min(1, p.t / .1) * Math.min(1, (p.life - p.t) / 1.1) * .94; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(z, z); g.drawImage(p.img, -p.r, -p.r * .706, p.r * 2, p.r * 1.412); g.restore(); if (!p.hit && p.t > .14) { p.hit = 1; burst(p.x, p.y, 3, .5); } }
        else if (p.k === "fly") { if (box) { const dx = p.x - box.x, dy = p.y - box.y; if (Math.hypot(dx, dy) < box.r + 34) p.y += (dy < 0 ? -1 : 1) * dt * 190; } const y = p.y + Math.sin(p.t * 1.9 + p.ph) * p.sw + Math.sin(p.t * p.f) * 1.6, f = .18 + .82 * Math.abs(Math.sin(p.t * p.f + p.ph)), dir = Math.sign(p.vx); g.save(); g.translate(p.x, y); g.rotate(dir * (.45 + .15 * Math.cos(p.t * 1.9 + p.ph))); for (const s of [-1, 1]) { g.save(); g.scale(s * f, 1); g.drawImage(p.img, 0, -p.r, p.r * 1.5, p.r * 2); g.restore(); } g.fillStyle = "#1a0d06"; g.beginPath(); g.ellipse(0, 0, p.r * .09, p.r * .55, 0, 0, 7); g.fill(); g.restore(); if (Math.random() < dt * 1.6 && P.length < 120) P.push({ k: "star", x: p.x, y, t: 0, d: 0, vx: 0, vy: 12, g: 20, r: rnd(2, 5), life: .8, tw: 8, rot: 0, vr: 0, a: .8 }); }
        else if (p.k === "star") star(p.x, p.y, p.r, p.rot, p.a * fade * (.55 + .45 * Math.sin(p.t * p.tw * 2)));
        else if (p.k === "rays") { const e = Math.min(1, u * 5) * (1 - u) ** 1.1, R = Math.hypot(W, H); g.globalCompositeOperation = "lighter"; g.save(); g.translate(p.x, p.y); let q = g.createRadialGradient(0, 0, 0, 0, 0, R * Math.min(1, .25 + u * 2)); q.addColorStop(0, `rgba(255,226,150,${.50 * e})`); q.addColorStop(.22, `rgba(255,180,66,${.36 * e})`); q.addColorStop(.7, "rgba(255,140,30,0)"); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(-R, -R, 2 * R, 2 * R); g.rotate(p.rot); for (let k = 0; k < 14; k++) { g.rotate(6.283 / 14); const w = .035 + .03 * ((k * 7) % 5) / 5; g.fillStyle = q; g.globalAlpha = .35; g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R * w); g.lineTo(R, R * w); g.fill(); } g.restore(); g.globalCompositeOperation = "source-over"; }
        else if (p.k === "warm") { const e = Math.sin(Math.PI * u), q = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, Math.hypot(W, H) * .95); q.addColorStop(0, `rgba(255,222,150,${.80 * e})`); q.addColorStop(.22, `rgba(255,176,70,${.42 * e})`); q.addColorStop(.62, "rgba(255,140,40,0)"); g.globalCompositeOperation = "screen"; g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; }
        else if (p.k === "rain") { if (p.y > p.end) { P.splice(i--, 1); if (p.z && P.length < 260) P.push({ k: "ripple", x: p.x, y: p.end, t: 0, d: 0, vx: 0, vy: 0, g: 0, rot: 0, vr: 0, a: .3 + .2 * p.z, r: 3 + 4 * p.z, life: .42 }); continue; } const s = p.r / p.vy, x2 = p.x - p.vx * s, y2 = p.y - p.vy * s, q = g.createLinearGradient(p.x, p.y, x2, y2); q.addColorStop(0, "rgba(222,238,255,1)"); q.addColorStop(1, "rgba(190,220,255,0)"); g.strokeStyle = q; g.lineWidth = [.8, 1.2, 1.9][p.z]; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(x2, y2); g.stroke(); }
        else if (p.k === "ripple") { g.strokeStyle = "#dcecff"; g.lineWidth = 1.1; g.beginPath(); g.ellipse(p.x, p.y, p.r * (.3 + .7 * u), p.r * (.3 + .7 * u) * .26, 0, 0, 7); g.stroke(); }
        else if (p.k === "cool") { g.globalAlpha = .30 * Math.sin(Math.PI * Math.min(1, u * 1.05)); g.fillStyle = "#0a1c3c"; g.fillRect(0, 0, W, H); }
        else if (p.k === "halo") { const e = (1 - u) ** 2, R = u ** .6 * Math.hypot(W, H) * .8; g.globalCompositeOperation = "lighter"; g.globalAlpha = 1; for (const [w, a] of [[26, .10], [10, .22], [3, .6]]) { g.strokeStyle = `rgba(255,220,140,${a * e})`; g.lineWidth = w; g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.stroke(); } g.globalCompositeOperation = "source-over"; }
        else if (p.k === "laddu") { const near = Math.max(0, 1 - (p.end - p.y) / 160); g.save(); g.globalAlpha *= .4 * near; g.fillStyle = "#02060f"; g.beginPath(); g.ellipse(p.x, p.end + 1, p.r * (.7 + .3 * near), p.r * .2, 0, 0, 7); g.fill(); g.restore(); if (p.y > p.end - p.r && p.vy > 0) { p.y = p.end - p.r; p.vy = p.b > 1 ? 0 : -p.vy * [.27, .4][p.b]; p.vx *= .8; p.vr *= .5; if (++p.b > 2) { p.vy = p.g = p.vx = p.vr = 0; p.life = Math.min(p.life, p.t + .7); } } g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.drawImage(p.img, -p.r, -p.r, p.r * 2, p.r * 2); g.restore(); }
        else if (p.k === "paper") { g.save(); g.translate(p.x + Math.sin(p.t * 2 + p.ph) * 14, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.t * p.f + p.ph)); g.fillStyle = p.c; g.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); g.restore(); }
        else if (p.k === "mist") g.drawImage(whiteC, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      g.globalAlpha = 1; raf = P.length ? requestAnimationFrame(tick) : 0; if (!raf) { g.clearRect(0, 0, W, H); cv.style.display = "none"; }
    }
    const run = () => { if (!raf) { cv.style.display = "block"; last = performance.now(); raf = requestAnimationFrame(tick); } };
    return { calm() { for (const p of P) if (!p.bye) { p.bye = 1; if (p.d > 0) p.life = 0; else if (p.k === "balloon" || p.k === "fly") { p.vx *= 2.2; p.vy *= 2.2; } else if (p.k === "paper") p.vy *= 1.7; else p.life = Math.min(p.life, p.t + .35); } }, go(k) { if (off || document.hidden) return; cv.style.display = "block"; size(); show[k](); run(); },
      pop(x, y) { for (let i = P.length; i--;) { const p = P[i]; if (p.k === "balloon" && !(p.d > 0) && Math.hypot((p.px || p.x) - x, p.y - y) < p.r * 1.15) { P.splice(i, 1); burst(p.px || p.x, p.y, 14, 1); return true; } } return false; },
      clear() { P.length = 0; }, info: () => ({ n: P.length, off }) };
  }
  const BIG = { clap: "hearts", heart: "hearts", wave: "hearts", peekaboo: "kisses", kiss: "kisses", butterfly: "flock", hero: "burst", sweet: "laddus", dance: "confetti", sneeze: "mist", cry: "rain" };   // move -> what fills the window

  function Pet(id) {
    const el = document.createElement("div"); el.className = "pet";
    const me = PETS[id], HAS = me.clips.split(" "), ACTIONS = me.acts, sits = n => me.sit.includes(n);
    el.innerHTML = `<div class="glow"></div><div class="shade"></div><div class="flip"><video muted playsinline></video><video muted playsinline></video></div><canvas class="fx"></canvas><i class="zz">z</i><i class="zz">z</i><i class="zz">Z</i><button class="hit" aria-label="${me.name}: tap to play"></button>`;
    const tray = document.createElement("div"); tray.className = "pet-tray r";
    const settle = () => { home().append(el, tray); hero.parentElement.classList.toggle("haspet", wide.matches); }; settle();
    const flip = el.querySelector(".flip"), vids = [...el.querySelectorAll("video")], blobs = {}, t = { alive: true };
    vids.forEach(v => { v.muted = true; });
    const fx = Fx(el.querySelector(".fx")), glow = el.querySelector(".glow"); let cues = [], big = false;
    const sheet = document.createElement("canvas"); sheet.className = "petwin"; const night = document.createElement("div"); night.className = "petnight"; night.innerHTML = "<i class=st></i><i class=\"st b\"></i><i class=moon></i><i class=shoot></i>"; document.body.append(night, sheet);
    const mid = k => { const r = el.getBoundingClientRect(); return k ? r.top + r.height * .55 : r.left + r.width / 2; }, dface = hero.querySelector(".face") || hero, bar = document.querySelector(".bar"), win = Win(sheet, { x: () => mid(0), y: () => mid(1) - el.offsetHeight * .12, floor: () => bar ? bar.getBoundingClientRect().top : 0, keep: () => { const r = el.getBoundingClientRect(), w = r.width; return [{ left: r.left + w * .26, right: r.right - w * .26, top: r.top + w * .1, bottom: r.bottom }, dface.getBoundingClientRect()]; } });
    const tap = e => win.pop(e.clientX, e.clientY);
    let pose = "", front = 0, side = -1, x = 0, state = "", lastTouch = performance.now(), queue = null, seq = 0, bag = [], trayTimer = 0, lastBaby = "", moving = false;
    const clip = n => HAS.includes(n) ? n : "idle", rest = () => pose === "sit" && HAS.includes("sit") ? "sit" : "idle";
    const load = n => blobs[n] || (blobs[n] = fetch(`pet/${id}/${n}.webm`).then(r => { if (!r.ok) throw new Error(n); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { delete blobs[n]; throw e; }));
    const size = () => el.offsetWidth, span = () => home().clientWidth;
    const spot = s => s < 0 ? size() * 0.36 : span() - size() * 0.36;           // standing places: left and right of the face
    const place = (px, ms, ease) => { x = px; el.style.transition = ms ? `transform ${ms}ms ${ease || "linear"}` : "none"; el.style.transform = `translateX(${Math.round(px - size() / 2)}px)`; };

    // light and particles for a move, timed to the clip (cues = seconds in this pet's own clip)
    function light(n) {
      cues.forEach(clearTimeout); cues = []; glow.className = "glow" + (n === "sleep" ? " night" : ""); el.classList.toggle("night", n === "sleep"); night.classList.toggle("on", n === "sleep" && big); hero.classList.toggle("petdim", n === "sleep" && big);
      const wide = big && BIG[n]; if (big && n !== "sleep_out") win.calm(); if (n !== "sleep_in" && n !== "sleep") big = false;
      const q = me.cues[n], at = (s, f) => cues.push(setTimeout(() => { if (t.alive) f(); }, s * 1000)), every = (a, b, step, f) => { for (let s = a; s < b; s += step) at(s, f); }, hue = (c, a, b) => { at(a, () => glow.className = "glow " + c); at(b, () => glow.className = "glow"); }; if (wide) { at(q ? q[0] : .4, () => win.go(wide)); if (n === "cry") at(q[1] + .3, () => win.go("sun")); } if (!q) return;
      const low = sits(n) ? .13 : 0;   // sitting, his hands and face are lower
      if (n === "clap") q.forEach(s => at(s, () => fx.go("spark", .5, .47 + low, 7)));
      if (n === "peekaboo") { at(q[0], () => fx.go("ring", .5, .40 + low, 26)); hue("warm", q[0], q[0] + 1.4); }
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
      if (v.requestVideoFrameCallback) await new Promise(r => { v.requestVideoFrameCallback(r); setTimeout(r, 500); });
      if (my !== seq || !t.alive) return false;
      const now = sits(n) ? "sit" : "stand"; if (pose && pose !== now) { el.classList.add("swap"); fx.go("ring", .5, .46, 20); setTimeout(() => el.classList.remove("swap"), 260); } pose = now; el.classList.toggle("sit", now === "sit"); light(n);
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
      lastTouch = performance.now(); big = true;
      if (!n) { if (!bag.length) bag = ACTIONS.map(a => a[0]).sort(() => Math.random() - 0.5); n = bag.pop(); if (n === state) n = bag.pop() || ACTIONS[0][0]; }
      tray.className = "pet-tray open " + (x < span() / 2 ? "r" : "l"); clearTimeout(trayTimer); trayTimer = setTimeout(() => tray.classList.remove("open"), 8000);
      if (moving) queue = n; else act(n);   // mid-run he finishes the run first, so a move never stops in front of DIYAN's face
    }
    for (const [n, icon, label] of ACTIONS) { const b = document.createElement("button"); b.textContent = icon; b.title = label; b.setAttribute("aria-label", label); b.onclick = e => { e.stopPropagation(); tapped(n); }; tray.appendChild(b); }
    { const b = document.createElement("button"); b.className = "pick"; b.textContent = "Change pet"; b.onclick = e => { e.stopPropagation(); window.diyanPetChoose(); }; tray.appendChild(b); }
    el.querySelector(".hit").onclick = e => { e.stopPropagation(); if (state === "sleep") { lastTouch = performance.now(); big = true; act(ACTIONS[0][0]); } else tapped(); };
    const vis = () => { const v = vids[front]; if (document.hidden) v.pause(); else if (!v.ended) v.play().catch(() => {}); };
    const fit = () => { if (el.parentElement !== home()) settle(); if (!moving) place(state === "sleep" && me.lies ? (side < 0 ? size() * 0.5 : span() - size() * 0.5) : spot(side), 0); };
    document.addEventListener("visibilitychange", vis); addEventListener("resize", fit); addEventListener("pointerdown", tap, { capture: true, passive: true });
    t.stop = () => { t.alive = false; seq++; cues.forEach(clearTimeout); fx.stop(); win.clear(); removeEventListener("pointerdown", tap, { capture: true }); sheet.remove(); night.remove(); hero.classList.remove("petdim"); document.removeEventListener("visibilitychange", vis); removeEventListener("resize", fit); hero.parentElement.classList.remove("haspet"); el.remove(); tray.remove(); Object.values(blobs).forEach(p => p.then(u => URL.revokeObjectURL(u), () => {})); };
    t.play = tapped; t.debug = () => ({ state, x, side, size: size(), clip: vids[front].currentTime, pose, fx: fx.info(), win: win.info() });
    if (HAS.includes("run")) place(spot(-1) - size(), 0); else { place(spot(-1), 0); el.classList.add("gone"); }
    load("idle").then(async () => { if (HAS.includes("run")) await runTo(spot(-1)); face(); state = me.hello; const p = show(me.hello).catch(() => show("idle")); setTimeout(() => { el.classList.remove("gone"); fx.go("spark", .5, .5, 18); }, HAS.includes("run") ? 0 : 350); if (await p) next();
      for (const n of HAS) await load(n).catch(() => {}); }).catch(e => { console.warn("Pet off:", e.message); t.stop(); });
    return t;
  }
  function start() {
    const id = pick(); if (!PETS[id] || !hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!document.createElement("video").canPlayType('video/webm; codecs="vp9"')) return;
    if (/^((?!chrome|android|firefox).)*safari/i.test(navigator.userAgent)) return;   // Safari plays VP9 without the see-through part
    on = new Pet(id); window.diyanPet = on;
  }
  const intro = document.getElementById("intro"), listed = fetch("pet/pets.json").then(r => r.json()).then(l => { PETS = l; }).catch(e => console.warn("Pets off:", e.message)); setTimeout(() => listed.then(start), intro ? 4200 : 300);   // after the opening animation
})();
