// DIYAN 4.20 app lock (Ram, Dec 20: "We can add some security system afte booting like pin or pattern to reach chat button
// we can put timer after some time it will lock ask the pin or pattern again").
// - After the opening, DIYAN asks for a PIN or a pattern before the chat can be used.
// - The PIN or pattern is set by Ram on this device. Only a salted PBKDF2-SHA256 hash is kept (localStorage), never the PIN.
// - Auto-lock after N idle minutes (default 5, changeable in Settings), and again whenever the app is reopened.
// - 5 wrong tries add a 30 s wait, doubling with each further wrong try (up to 15 min); the wait survives a reload.
// - Forgot: sign in again (Telegram code or Gmail link). A fresh sign-in clears the lock so a new one can be set.
// - While locked, typed or spoken commands and laptop jobs do nothing.
// This keeps casual eyes out on a shared phone or laptop. The real protection of his data stays the sign-in.
(function () {
  const KEY = "diyan_lock", FAIL = "diyan_lock_fail", SKIP = "diyan_lock_skip", RESET = "diyan_lock_reset";
  const ITER = 150000;
  const enc = new TextEncoder();
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  // 4.22 (Ram: "Save it to my account"): the same record (salted hash only, never the PIN) is kept in his DIYAN account too,
  // so one PIN or pattern works on the phone and the laptop and survives a reinstall. "at" says which copy is newer;
  // turning the lock off, or a "Forgot" reset, leaves {off:true, at} so the account copy is replaced, not brought back.
  const raw = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const cfg = () => { const r = raw(); return r && !r.off && r.hash ? r : null; };
  function put(rec, quiet) { rec.at = rec.at || new Date().toISOString(); localStorage.setItem(KEY, JSON.stringify(rec)); if (!quiet && window.diyanLockChanged) try { diyanLockChanged(); } catch (e) {} }
  const mins = () => (cfg() || {}).mins || 5;
  async function derive(type, secret, salt, iter) {
    const k = await crypto.subtle.importKey("raw", enc.encode(type + ":" + secret), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, k, 256));
  }
  async function save(type, secret, keepMins) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    put({ type, salt: hex(salt), iter: ITER, hash: await derive(type, secret, salt, ITER), mins: keepMins || mins(), at: new Date().toISOString() }, true);
    localStorage.removeItem(FAIL); localStorage.removeItem(SKIP);
  }
  async function check(secret) {
    const c = cfg(); if (!c) return true;
    const h = await derive(c.type, secret, unhex(c.salt), c.iter || ITER);
    let d = 0; for (let i = 0; i < Math.max(h.length, c.hash.length); i++) d |= (h.charCodeAt(i) || 0) ^ (c.hash.charCodeAt(i) || 0);
    return d === 0;
  }
  const fails = () => { try { return JSON.parse(localStorage.getItem(FAIL) || '{"n":0,"until":0}'); } catch (e) { return { n: 0, until: 0 }; } };
  function addFail() { const f = fails(); f.n++; if (f.n >= 5) f.until = Date.now() + Math.min(15 * 60e3, 30e3 * Math.pow(2, f.n - 5)); localStorage.setItem(FAIL, JSON.stringify(f)); return f; }

  // ── Sound (Ram: "Add sounds on the security system also. And button clicks sound, pattern drag sound like pulling the
  // arrow rubber sound"). All made live with Web Audio, no files: glass tap, dot snap, a bow-string stretch that rises in
  // pitch and tension as the line is pulled, release twang, unlock chime, wrong-try buzz and a soft shield hum on open.
  let AC = null;
  function ac() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume().catch(() => {}); } catch (e) { AC = null; } return AC; }
  function tone(type, f0, f1, dur, peak, at, dest) { const a = ac(); if (!a) return; const t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || a.destination); o.start(t); o.stop(t + dur + 0.02); }
  function noise(dur, peak, type, f0, f1, at) { const a = ac(); if (!a) return; const t = a.currentTime + (at || 0), b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = 3;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dur); }
  const sfx = {
    tap() { tone("sine", 2400, 1800, 0.07, 0.12); tone("triangle", 5200, 4200, 0.04, 0.05); noise(0.03, 0.06, "highpass", 4000, 6000); },   // glass tick
    snap() { tone("sine", 1300, 1700, 0.09, 0.12); tone("sine", 2600, 3400, 0.06, 0.04); },
    twang() { tone("triangle", 220, 110, 0.35, 0.22); tone("sine", 440, 300, 0.25, 0.08); noise(0.08, 0.08, "bandpass", 900, 300); },
    ok() { [784, 988, 1319, 1568].forEach((f, i) => tone("sine", f, f * 1.01, 0.5, 0.11, i * 0.07)); noise(0.5, 0.05, "highpass", 3000, 9000, 0.05); },
    bad() { tone("square", 140, 90, 0.28, 0.07); tone("sawtooth", 147, 92, 0.28, 0.05); },
    open() { tone("sine", 70, 140, 0.9, 0.12); noise(0.7, 0.05, "bandpass", 300, 1800); [1046, 1568].forEach((f, i) => tone("sine", f, f, 0.6, 0.04, 0.35 + i * 0.08)); }
  };
  // the bow string: a held tone whose pitch and buzz rise with how far the line is pulled from the last dot
  let bow = null;
  function bowStart() { const a = ac(); if (!a || bow) return; const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
    o.type = "sawtooth"; o2.type = "triangle"; f.type = "lowpass"; f.Q.value = 6; o.frequency.value = 90; o2.frequency.value = 181; f.frequency.value = 400;
    lfo.frequency.value = 22; lg.gain.value = 6; lfo.connect(lg); lg.connect(o.frequency); g.gain.value = 0.0001;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(a.destination); [o, o2, lfo].forEach(x => x.start()); bow = { o, o2, f, g, lfo }; }
  function bowPull(x) { if (!bow) return; const a = ac(), t = a.currentTime, q = Math.min(1, x);
    bow.o.frequency.setTargetAtTime(90 + 260 * q, t, 0.03); bow.o2.frequency.setTargetAtTime(181 + 520 * q, t, 0.03); bow.f.frequency.setTargetAtTime(400 + 2600 * q, t, 0.04);
    bow.lfo.frequency.setTargetAtTime(18 + 30 * q, t, 0.05); bow.g.gain.setTargetAtTime(0.012 + 0.07 * q, t, 0.03); }
  function bowStop() { if (!bow) return; const a = ac(), t = a.currentTime, b = bow; bow = null; b.g.gain.setTargetAtTime(0.0001, t, 0.03); setTimeout(() => [b.o, b.o2, b.lfo].forEach(x => { try { x.stop(); } catch (e) {} }), 200); }

  // ── UI ──
  const css = document.createElement("style");
  css.textContent = `
#dlock{position:fixed;inset:0;z-index:9000;display:none;align-items:center;justify-content:center;padding:20px;
  background:radial-gradient(80% 60% at 50% 40%,rgba(10,30,60,.86),rgba(2,6,16,.94));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
#dlock.on{display:flex}
#dlock .lk{width:100%;max-width:340px;text-align:center;color:var(--text,#e8f1ff)}
#dlock .lkhalo{position:relative;width:236px;height:236px;margin:0 auto -36px;display:grid;place-items:center}
#dlock #dl-aura{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#dlock .lr{position:absolute;border-radius:50%;pointer-events:none}
#dlock .lr.r1{width:166px;height:166px;border:1px solid rgba(0,212,255,.35);box-shadow:0 0 10px rgba(0,212,255,.2),inset 0 0 10px rgba(0,212,255,.1);animation:dlspin 14s linear infinite}
#dlock .lr.r2{width:148px;height:148px;border:1px solid rgba(245,166,35,.25);border-top-color:#f5a623;animation:dlspin 8s linear infinite reverse}
#dlock .lr.sw{width:166px;height:166px;background:conic-gradient(from 0deg,transparent 0deg,rgba(0,212,255,.16) 30deg,rgba(0,212,255,.04) 60deg,transparent 90deg);animation:dlspin 6s linear infinite}
@keyframes dlspin{to{transform:rotate(360deg)}}
#dlock .lkface video{width:100%;height:100%;object-fit:cover;display:block}
#dlock .lkface{position:relative;z-index:2;width:120px;height:120px;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 40%,#123a66,#061226 70%);
  box-shadow:0 0 0 2px #22d3ee,0 0 28px #22d3ee88,0 0 60px #7c3aed55}
#dlock #dl-bg{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1}
#dlock .lk{position:relative;z-index:1}
#dlock h2{margin:4px 0 4px;font-size:20px;letter-spacing:.5px;text-shadow:0 0 14px rgba(34,211,238,.45)}
#dlock p{margin:0 0 14px;color:#9fb6d6;font-size:13px;min-height:18px}
#dlock .err{color:#f87171}
#dlock .dots{display:flex;gap:12px;justify-content:center;margin:6px 0 16px}
#dlock .dots i{width:13px;height:13px;border-radius:50%;display:block;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.35);
  box-shadow:inset 0 1px 2px rgba(255,255,255,.35);transition:all .18s}
#dlock .dots i.f{background:radial-gradient(circle at 35% 30%,#fff,#7cf1ff 40%,#22d3ee);border-color:#a5f3fc;box-shadow:0 0 12px #22d3ee,0 0 24px #22d3ee66;transform:scale(1.15)}
#dlock .pad{display:grid;grid-template-columns:repeat(3,72px);gap:14px;justify-content:center}
#dlock .pad button,#dlock .row2 button{position:relative;overflow:hidden;color:#eef8ff;
  background:linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.03) 55%,rgba(34,211,238,.06));
  border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(14px) saturate(140%);-webkit-backdrop-filter:blur(14px) saturate(140%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -8px 18px rgba(34,211,238,.08),0 8px 24px rgba(0,0,0,.35);transition:transform .12s,box-shadow .2s}
#dlock .pad button{height:72px;border-radius:50%;font-size:26px;font-weight:500}
#dlock .pad button::after,#dlock .row2 button::after{content:"";position:absolute;inset:0;border-radius:inherit;
  background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.22) 46%,transparent 60%);transform:translateX(-120%);animation:dlshine 5.5s ease-in-out infinite}
#dlock .pad button:nth-child(3n+2)::after{animation-delay:.6s}#dlock .pad button:nth-child(3n)::after{animation-delay:1.2s}
@keyframes dlshine{0%,70%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
#dlock .pad button:active,#dlock .pad button.hit{transform:scale(.93);box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 0 22px rgba(34,211,238,.55),0 0 0 1px #67e8f9}
#dlock .pad .gh{background:none;border:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;font-size:15px;color:#9fb6d6}
#dlock .pad .gh::after{display:none}
#dlock canvas#dl-pat{touch-action:none;display:block;margin:0 auto;border-radius:24px;
  background:linear-gradient(145deg,rgba(255,255,255,.08),rgba(255,255,255,.015));border:1px solid rgba(255,255,255,.14);
  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 rgba(255,255,255,.2)}
#dlock .row2{display:flex;gap:10px;margin-top:14px}
#dlock .row2 button{flex:1;padding:12px;border-radius:14px;font-weight:600}
#dlock .row2 button.pri{background:linear-gradient(145deg,rgba(34,211,238,.55),rgba(34,211,238,.18));border-color:rgba(165,243,252,.6);color:#fff}
#dlock .lk.shake{animation:dlshake .42s}
@keyframes dlshake{20%,60%{transform:translateX(-10px)}40%,80%{transform:translateX(10px)}}
#dlock.ok .lkface{animation:dlok .5s ease-out}
@keyframes dlok{50%{box-shadow:0 0 0 6px #34d399,0 0 60px #34d399}}
#dlock .lnk{background:none;border:none;color:#67e8f9;font-size:13px;margin-top:16px;text-decoration:underline}
body.dlock-reset .sheet{z-index:9500}
#dlock{overflow-y:auto}
@media (max-height:640px){#dlock{align-items:flex-start}#dlock .lkhalo{transform:scale(.62);margin:-46px auto -78px}#dlock h2{font-size:17px}
  #dlock .pad{grid-template-columns:repeat(3,56px);gap:10px}#dlock .pad button{height:56px;font-size:21px}#dlock .dots{margin:2px 0 10px}#dlock p{margin-bottom:8px}}`;
  document.head.appendChild(css);
  const box = document.createElement("div"); box.id = "dlock"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
  box.innerHTML = `<canvas id="dl-bg"></canvas><div class="lk"><div class="lkhalo"><canvas id="dl-aura" width="472" height="472"></canvas><div class="lr sw"></div><div class="lr r1"></div><div class="lr r2"></div><div class="lkface"><video src="loop.webm" muted autoplay loop playsinline preload="auto"></video></div></div><h2 id="dl-h">DIYAN is locked</h2><p id="dl-p"></p><div id="dl-body"></div></div>`;
  document.body.appendChild(box);
  box.addEventListener("click", e => { if (e.target.closest(".row2 button, .lnk")) sfx.tap(); });
  const $ = id => document.getElementById(id);
  let locked = false, mode = null, entry = "", first = null, onDone = null, setupType = null, waitT = null;
  const appEl = () => document.querySelector(".app");
  function show(on) { box.classList.toggle("on", on); const a = appEl(); if (a) a.inert = on; if (on && document.activeElement) document.activeElement.blur(); }
  function msg(t, bad) { const p = $("dl-p"); p.textContent = t || ""; p.className = bad ? "err" : ""; }

  function pinUI(len) {
    $("dl-body").innerHTML = `<div class="dots" id="dl-dots"></div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join("")}
      <button class="gh" data-k="del">Delete</button><button data-k="0">0</button><button class="gh" data-k="ok">${mode === "unlock" ? "Enter" : "Next"}</button></div>`;
    const draw = () => { $("dl-dots").innerHTML = Array.from({ length: Math.max(4, entry.length) }, (_, i) => `<i class="${i < entry.length ? "f" : ""}"></i>`).join(""); };
    draw();
    $("dl-body").querySelectorAll(".pad button").forEach(b => b.onclick = () => {
      const k = b.dataset.k; sfx.tap(); b.classList.add("hit"); setTimeout(() => b.classList.remove("hit"), 160); ripple();
      if (k === "del") entry = entry.slice(0, -1);
      else if (k === "ok") { submit(entry); return; }
      else if (entry.length < 8) entry += k;
      draw();
      if (mode === "unlock" && len && entry.length === len) submit(entry);
    });
  }
  function patternUI() {
    const S = 270, cv = document.createElement("canvas"), k = Math.min(2, devicePixelRatio || 1); cv.id = "dl-pat";
    cv.width = cv.height = S * k; cv.style.width = cv.style.height = S + "px"; $("dl-body").innerHTML = ""; $("dl-body").appendChild(cv);
    const c = cv.getContext("2d"), P = [], seq = []; let cur = null, down = false;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) P.push({ x: (45 + q * 90) * k, y: (45 + r * 90) * k });
    function draw() {
      c.clearRect(0, 0, cv.width, cv.height); c.lineWidth = 5 * k; c.strokeStyle = "#22d3ee"; c.shadowColor = "#22d3ee"; c.shadowBlur = 14 * k;
      c.beginPath(); seq.forEach((i, j) => j ? c.lineTo(P[i].x, P[i].y) : c.moveTo(P[i].x, P[i].y)); if (down && cur && seq.length) c.lineTo(cur.x, cur.y); c.stroke();
      c.shadowBlur = 0;
      P.forEach((p, i) => { const on = seq.includes(i), r = (on ? 17 : 14) * k;     // glass beads (Ram: "Buttons and pattern all transparent glass style")
        const g = c.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
        if (on) { g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(0.35, "rgba(124,241,255,.75)"); g.addColorStop(1, "rgba(34,211,238,.35)"); }
        else { g.addColorStop(0, "rgba(255,255,255,.45)"); g.addColorStop(0.45, "rgba(255,255,255,.08)"); g.addColorStop(1, "rgba(255,255,255,.03)"); }
        c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fillStyle = g; if (on) { c.shadowColor = "#22d3ee"; c.shadowBlur = 18 * k; } c.fill(); c.shadowBlur = 0;
        c.lineWidth = 1.2 * k; c.strokeStyle = on ? "rgba(165,243,252,.9)" : "rgba(255,255,255,.32)"; c.stroke();
        c.beginPath(); c.arc(p.x, p.y, r * 0.28, 0, 7); c.fillStyle = on ? "#fff" : "rgba(255,255,255,.35)"; c.fill(); });
    }
    const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; };
    const hit = p => { const i = P.findIndex(d => Math.hypot(d.x - p.x, d.y - p.y) < 32 * k); if (i >= 0 && !seq.includes(i)) { seq.push(i); sfx.snap(); } };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); down = true; seq.length = 0; cur = at(e); hit(cur); bowStart(); draw(); };
    cv.onpointermove = e => { if (!down) return; cur = at(e); hit(cur); if (seq.length) { const l = P[seq[seq.length - 1]]; bowPull(Math.hypot(cur.x - l.x, cur.y - l.y) / (180 * k)); } draw(); };
    cv.onpointerup = () => { down = false; bowStop(); sfx.twang(); draw(); const s = seq.map(i => i + 1).join(""); seq.length = 0; setTimeout(draw, 250); if (s) submit(s); };
    draw();
  }
  function bodyFor(type) { entry = ""; if (type === "pattern") patternUI(); else pinUI(mode === "unlock" ? (cfg() || {}).len : 0); }
  function links() {
    const b = document.createElement("div");
    b.innerHTML = `<button class="lnk" id="dl-forgot">Forgot ${cfg().type === "pattern" ? "pattern" : "PIN"}?</button>`;
    $("dl-body").appendChild(b); $("dl-forgot").onclick = forgot;
  }

  async function submit(s) {
    if (mode === "unlock") {
      const f = fails(); if (f.until > Date.now()) return waitMsg();
      if (await check(s)) { localStorage.removeItem(FAIL); entry = ""; box.classList.add("ok"); sfx.ok(); await new Promise(r => setTimeout(r, 380)); box.classList.remove("ok"); unlockNow(); return; }
      const g = addFail(); entry = ""; bodyFor(cfg().type); links(); const lk = box.querySelector(".lk"); lk.classList.remove("shake"); void lk.offsetWidth; lk.classList.add("shake"); sfx.bad();
      if (g.until > Date.now()) waitMsg(); else msg(`That wasn't right. ${Math.max(0, 5 - g.n)} ${5 - g.n === 1 ? "try" : "tries"} left before a short wait.`, true);
      return;
    }
    // setting a new lock
    if (setupType === "pin" && !/^\d{4,8}$/.test(s)) { entry = ""; bodyFor("pin"); return msg("Use 4 to 8 digits.", true); }
    if (setupType === "pattern" && s.length < 4) { bodyFor("pattern"); return msg("Join at least 4 dots.", true); }
    if (first === null) { first = s; bodyFor(setupType); $("dl-h").textContent = "Confirm it"; return msg(setupType === "pin" ? "Type the same PIN again." : "Draw the same pattern again."); }
    if (s !== first) { first = null; bodyFor(setupType); $("dl-h").textContent = setupType === "pin" ? "Choose a PIN" : "Draw a pattern"; sfx.bad(); return msg("They didn't match. Start again.", true); }
    await save(setupType, s); { const c = cfg(); if (setupType === "pin") c.len = s.length; put(c); }
    first = null; sfx.ok(); const cb = onDone; onDone = null; unlockNow(); if (window.setStatus) setStatus("Lock is on. DIYAN locks after " + mins() + " min idle and when reopened.");
    if (cb) cb();
  }
  function waitMsg() {
    clearInterval(waitT);
    const tick = () => { const left = Math.ceil((fails().until - Date.now()) / 1000); if (left <= 0) { clearInterval(waitT); msg("Try again."); return; } msg(`Too many tries. Wait ${left} s.`, true); };
    tick(); waitT = setInterval(tick, 1000);
  }
  function lockNow() {
    const c = cfg(); if (!c || locked) return;
    locked = true; mode = "unlock"; $("dl-h").textContent = "DIYAN is locked"; msg(c.type === "pattern" ? "Draw your pattern" : "Enter your PIN");
    bodyFor(c.type); links(); show(true); sfx.open(); if (fails().until > Date.now()) waitMsg();
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  }
  function unlockNow() { locked = false; mode = null; clearInterval(waitT); show(false); lastAct = Date.now(); }
  function setup(type, cb) {
    mode = "set"; setupType = type; first = null; onDone = cb || null;
    $("dl-h").textContent = type === "pin" ? "Choose a PIN" : "Draw a pattern";
    msg(type === "pin" ? "4 to 8 digits. Only you will know it." : "Join at least 4 dots.");
    bodyFor(type);
    const b = document.createElement("div"); b.className = "row2"; b.innerHTML = `<button id="dl-cancel">Cancel</button>`; $("dl-body").appendChild(b);
    $("dl-cancel").onclick = () => { if (cfg()) { mode = null; show(false); } else chooser(); };
    show(true);
  }
  function chooser() {
    mode = "choose"; $("dl-h").textContent = "Keep DIYAN private"; msg("Set a PIN or a pattern. DIYAN asks for it after opening and after a few idle minutes.");
    $("dl-body").innerHTML = `<div class="row2"><button class="pri" id="dl-pin">PIN</button><button class="pri" id="dl-pat">Pattern</button></div>
      <button class="lnk" id="dl-later">Not now</button>`;
    $("dl-pin").onclick = () => setup("pin"); $("dl-pat").onclick = () => setup("pattern");
    $("dl-later").onclick = () => { localStorage.setItem(SKIP, "1"); mode = null; show(false); if (window.setStatus) setStatus("You can turn on the lock any time in Sign in or Account."); };
    show(true);
  }
  function forgot() {
    $("dl-h").textContent = "Reset the lock";
    msg("Sign in again with your Telegram code or Gmail link. A fresh sign-in clears the lock so you can set a new one.");
    $("dl-body").innerHTML = `<div class="row2"><button class="pri" id="dl-go">Sign in to reset</button><button id="dl-back">Back</button></div>`;
    $("dl-back").onclick = () => { locked = false; lockNow(); };
    $("dl-go").onclick = async () => {
      localStorage.setItem(RESET, String(Date.now())); document.body.classList.add("dlock-reset");
      try { if (window.signOut) await signOut(); } catch (e) {}
      if (window.openAccount) openAccount();
    };
  }
  // Called from onAuth: a fresh sign-in while a reset is pending clears the old lock.
  window.diyanLockOnAuth = function (u) {
    const r = +localStorage.getItem(RESET) || 0;
    if (!u || !r) return;
    localStorage.removeItem(RESET); document.body.classList.remove("dlock-reset");
    if (Date.now() - r > 30 * 60e3) return;
    put({ off: true, at: new Date().toISOString() }); localStorage.removeItem(FAIL); locked = false;
    if (window.closeSheet) closeSheet();
    chooser(); msg("Signed in. Set a new PIN or pattern.");
  };

  // Settings section (shown in the Account / Sign in sheet)
  window.diyanLockHTML = function () {
    const c = cfg();
    return `<div class="opt"><span>App lock</span><span class="small">${c ? (c.type === "pattern" ? "Pattern" : "PIN") + " on" : "Off"}</span></div>
      <div class="row">${c ? `<button class="btn ghost" onclick="diyanLockChange()">Change</button><button class="btn ghost" onclick="diyanLockOff()">Turn off</button>`
        : `<button class="btn ghost" onclick="diyanLockSet('pin')">Set a PIN</button><button class="btn ghost" onclick="diyanLockSet('pattern')">Set a pattern</button>`}</div>
      ${c ? `<div class="opt"><span>Lock after idle</span><select onchange="diyanLockMins(this.value)">${[1, 2, 5, 10, 15, 30].map(n => `<option value="${n}"${n === mins() ? " selected" : ""}>${n} min</option>`).join("")}</select></div>` : ""}
      <p class="small">The lock keeps others off DIYAN on this device. Your sign-in still protects your chats and Drive.</p>`;
  };
  function confirmThen(fn) { // ask for the current lock first
    if (window.closeSheet) closeSheet();
    const c = cfg(); if (!c) return fn();
    locked = true; mode = "unlock"; $("dl-h").textContent = "Confirm it's you"; msg(c.type === "pattern" ? "Draw your current pattern" : "Enter your current PIN");
    bodyFor(c.type); show(true);
    const prev = unlockNow; unlockNow = function () { unlockNow = prev; prev(); fn(); };
    const b = document.createElement("div"); b.className = "row2"; b.innerHTML = `<button id="dl-cancel">Cancel</button>`; $("dl-body").appendChild(b);
    $("dl-cancel").onclick = () => { unlockNow = prev; prev(); };
  }
  window.diyanLockSet = t => { if (window.closeSheet) closeSheet(); setup(t); };
  window.diyanLockChange = () => confirmThen(() => setup(cfg().type === "pattern" ? "pattern" : "pin"));
  window.diyanLockOff = () => confirmThen(() => { put({ off: true, at: new Date().toISOString() }); localStorage.setItem(SKIP, "1"); if (window.setStatus) setStatus("App lock is off."); });
  window.diyanLockMins = v => { const c = cfg(); if (!c) return; c.mins = +v || 5; c.at = new Date().toISOString(); put(c); if (window.setStatus) setStatus("DIYAN locks after " + c.mins + " min idle."); };
  window.diyanLocked = () => locked || box.classList.contains("on");
  const okRec = r => r && typeof r === "object" && typeof r.at === "string" && (r.off === true || (/^(pin|pattern)$/.test(r.type) && /^[0-9a-f]{32}$/.test(r.salt) && /^[0-9a-f]{64}$/.test(r.hash)));
  window.diyanLockExport = () => { const r = raw(); return okRec(r) ? r : null; };
  // An account copy that is newer than this device's wins; returns true when this device's copy is the newer one (push it).
  window.diyanLockImport = function (rec) {
    const mine = raw(), mineOk = okRec(mine);
    if (!okRec(rec)) return mineOk;
    if (mineOk && mine.at >= rec.at) return mine.at > rec.at;
    const keep = { ...rec }; if (!keep.off) { keep.iter = Math.max(1000, +keep.iter || ITER); keep.mins = [1, 2, 5, 10, 15, 30].includes(+keep.mins) ? +keep.mins : 5; }
    localStorage.setItem(KEY, JSON.stringify(keep));
    if (!keep.off) { localStorage.removeItem(SKIP); if (mode === "choose" || !box.classList.contains("on")) { locked = false; lockNow(); } }
    else if (locked && mode === "unlock") { unlockNow(); }
    return false;
  };

  // Animations: the same ring of breathing light bars, sparks and arcs as round DIYAN inside the app, and a security-only
  // background (Ram: "some animation on security pages also different kind"): a hex shield lattice, a radar sweep, rising code.
  let rip = [], hexes = null; const SP = Array.from({ length: 22 }, (_, i) => ({ a: Math.random() * 6.283, r: 0.8 + Math.random() * 0.17, v: (0.18 + Math.random() * 0.35) * (i % 2 ? 1 : -1), s: 0.6 + Math.random() * 1.6, h: [190, 265, 175, 40][i % 4] }));
  const CODE = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.05, ch: Math.random() }));
  function ripple() { rip.push(performance.now()); if (rip.length > 6) rip.shift(); }
  function auraFrame(t) {
    const cv = $("dl-aura"); if (!cv) return; const c = cv.getContext("2d"), N = cv.width, C = N / 2, R = N * 0.33, breath = 0.5 + 0.5 * Math.sin(t / 670);
    c.clearRect(0, 0, N, N); c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(C, C, R * 0.8, C, C, C); g.addColorStop(0, `rgba(34,211,238,${0.18 + 0.1 * breath})`); g.addColorStop(1, "rgba(34,211,238,0)"); c.fillStyle = g; c.fillRect(0, 0, N, N);
    for (let i = 0; i < 96; i++) { const a = i * 6.283 / 96 + t / 9000, w = 0.5 + 0.5 * Math.sin(i * 0.7 + t / 420), len = R * (0.06 + 0.1 * w * (0.6 + 0.4 * breath));
      c.strokeStyle = `hsla(${190 + 70 * Math.sin(a * 2 + t / 2000)},100%,${62 + 12 * w}%,${0.35 + 0.45 * w})`; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(C + Math.cos(a) * (R + 4), C + Math.sin(a) * (R + 4)); c.lineTo(C + Math.cos(a) * (R + 4 + len), C + Math.sin(a) * (R + 4 + len)); c.stroke(); }
    for (const [rr, sp, h, al, n] of [[1.42, 0.00032, 190, 0.5, 3], [1.55, -0.00021, 40, 0.45, 2], [1.66, 0.00012, 265, 0.35, 4]]) { c.strokeStyle = `hsla(${h},100%,65%,${al})`; c.lineWidth = 2;
      for (let i = 0; i < n; i++) { const a = t * sp + i * 6.283 / n; c.beginPath(); c.arc(C, C, R * rr * 0.62 + R * 0.4, a, a + 0.9); c.stroke(); } }
    for (const p of SP) { const a = p.a + t / 1000 * p.v, rr = C * p.r; c.fillStyle = `hsla(${p.h},100%,70%,.9)`; c.shadowColor = `hsl(${p.h},100%,60%)`; c.shadowBlur = 8;
      c.beginPath(); c.arc(C + Math.cos(a) * rr, C + Math.sin(a) * rr, p.s * 1.6, 0, 7); c.fill(); } c.shadowBlur = 0;
    for (const r0 of rip) { const q = (t - r0) / 700; if (q > 1) continue; c.strokeStyle = `rgba(165,243,252,${0.8 * (1 - q)})`; c.lineWidth = 3 * (1 - q) + 0.5;
      c.beginPath(); c.arc(C, C, R * (1 + q * 0.5), 0, 7); c.stroke(); }
  }
  function bgFrame(t) {
    const cv = $("dl-bg"); if (!cv) return; const k = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * k), H = Math.round(innerHeight * k);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; hexes = null; }
    const c = cv.getContext("2d"); c.clearRect(0, 0, W, H);
    const f = box.querySelector(".lkface"), b = f && f.getBoundingClientRect(), cx = b ? (b.left + b.width / 2) * k : W / 2, cy = b ? (b.top + b.height / 2) * k : H * 0.3;
    // hex shield lattice, brightening in a wave that travels out from DIYAN
    const hs = 34 * k; c.lineWidth = 1 * k;
    for (let y = -hs; y < H + hs; y += hs * 0.866) for (let x = ((Math.round(y / (hs * 0.866)) & 1) * hs / 2) - hs; x < W + hs; x += hs) {
      const d = Math.hypot(x - cx, y - cy), wave = 0.5 + 0.5 * Math.sin(d / (90 * k) - t / 600), al = 0.035 + 0.11 * Math.pow(wave, 6) * Math.max(0, 1 - d / (Math.max(W, H) * 0.8));
      c.strokeStyle = `rgba(56,189,248,${al})`; c.beginPath(); for (let q = 0; q < 6; q++) { const a = q * 1.047 + 0.52; c.lineTo(x + Math.cos(a) * hs * 0.5, y + Math.sin(a) * hs * 0.5); } c.closePath(); c.stroke(); }
    // radar sweep from DIYAN
    const a = t / 1400, rr = Math.max(W, H);
    const g = c.createConicGradient ? c.createConicGradient(a, cx, cy) : null;
    if (g) { g.addColorStop(0, "rgba(34,211,238,.16)"); g.addColorStop(0.08, "rgba(34,211,238,0)"); g.addColorStop(1, "rgba(34,211,238,0)"); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, rr, 0, 7); c.fill(); }
    // rising code glyphs
    c.font = `${11 * k}px ui-monospace,Menlo,monospace`; const GLY = "01ABCDEF#%$&@";
    for (const p of CODE) { p.y -= p.v * 0.016; if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      c.fillStyle = `rgba(103,232,249,${0.08 + 0.18 * Math.abs(Math.sin(t / 900 + p.ch * 9))})`; c.fillText(GLY[(t / 120 + p.ch * 40 | 0) % GLY.length], p.x * W, p.y * H); }
  }
  (function loop(t) { if (box.classList.contains("on") && !document.hidden) { auraFrame(t); bgFrame(t); } requestAnimationFrame(loop); })(performance.now());

  // Idle timer
  let lastAct = Date.now();
  ["pointerdown", "keydown", "touchstart", "wheel"].forEach(ev => addEventListener(ev, () => { if (!locked) lastAct = Date.now(); }, { capture: true, passive: true }));
  setInterval(() => { if (cfg() && !locked && !box.classList.contains("on") && Date.now() - lastAct > mins() * 60e3) lockNow(); }, 10e3);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && cfg() && !locked && Date.now() - lastAct > mins() * 60e3) lockNow(); });

  // After the opening: lock if set, or offer to set one the first time.
  function start() {
    if (/[?&]nolock\b/.test(location.search) && /vercel\.app$/.test(location.hostname) && !/^diyan-ai\./.test(location.hostname)) return;   // previews only
    if (localStorage.getItem(RESET)) document.body.classList.add("dlock-reset");
    if (cfg()) lockNow(); else if (!localStorage.getItem(SKIP)) chooser();
  }
  const intro = document.getElementById("intro");
  if (intro) setTimeout(start, 3000); else start();   // comes up under the opening's last moments, so the chat never shows first
  if (cfg()) { const a = appEl(); if (a) a.inert = true; }   // nothing in the app works before the lock screen is up
})();
