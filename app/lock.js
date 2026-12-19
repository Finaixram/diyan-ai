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
  const cfg = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const mins = () => (cfg() || {}).mins || 5;
  async function derive(type, secret, salt, iter) {
    const k = await crypto.subtle.importKey("raw", enc.encode(type + ":" + secret), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, k, 256));
  }
  async function save(type, secret, keepMins) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    localStorage.setItem(KEY, JSON.stringify({ type, salt: hex(salt), iter: ITER, hash: await derive(type, secret, salt, ITER), mins: keepMins || mins() }));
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

  // ── UI ──
  const css = document.createElement("style");
  css.textContent = `
#dlock{position:fixed;inset:0;z-index:9000;display:none;align-items:center;justify-content:center;padding:20px;
  background:radial-gradient(80% 60% at 50% 40%,rgba(10,30,60,.86),rgba(2,6,16,.94));backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
#dlock.on{display:flex}
#dlock .lk{width:100%;max-width:340px;text-align:center;color:var(--text,#e8f1ff)}
#dlock .lkface video{width:100%;height:100%;object-fit:cover;display:block}
#dlock .lkface{width:120px;height:120px;border-radius:50%;margin:0 auto 12px;overflow:hidden;background:radial-gradient(circle at 50% 40%,#123a66,#061226 70%);
  box-shadow:0 0 0 2px #22d3ee,0 0 28px #22d3ee88,0 0 60px #7c3aed55}
#dlock h2{margin:4px 0 4px;font-size:20px;letter-spacing:.5px}
#dlock p{margin:0 0 14px;color:#8aa0bf;font-size:13px;min-height:18px}
#dlock .err{color:#f87171}
#dlock .dots{display:flex;gap:12px;justify-content:center;margin:6px 0 16px}
#dlock .dots i{width:13px;height:13px;border-radius:50%;border:2px solid #22d3ee;display:block}
#dlock .dots i.f{background:#22d3ee;box-shadow:0 0 10px #22d3ee}
#dlock .pad{display:grid;grid-template-columns:repeat(3,72px);gap:14px;justify-content:center}
#dlock .pad button{height:72px;border-radius:50%;font-size:26px;font-weight:600;color:#e8f1ff;background:rgba(34,211,238,.07);
  border:1px solid rgba(34,211,238,.35);box-shadow:inset 0 0 18px rgba(34,211,238,.08)}
#dlock .pad button:active{background:rgba(34,211,238,.3)}
#dlock .pad .gh{border:none;background:none;box-shadow:none;font-size:15px;color:#8aa0bf}
#dlock canvas{touch-action:none;display:block;margin:0 auto}
#dlock .row2{display:flex;gap:10px;margin-top:14px}
#dlock .row2 button{flex:1;padding:12px;border-radius:12px;border:1px solid #1d3352;color:#e8f1ff;background:rgba(16,32,58,.7);font-weight:600}
#dlock .row2 button.pri{background:#22d3ee;color:#04202a;border:none}
#dlock .lnk{background:none;border:none;color:#67e8f9;font-size:13px;margin-top:16px;text-decoration:underline}
body.dlock-reset .sheet{z-index:9500}
#dlock{overflow-y:auto}
@media (max-height:640px){#dlock{align-items:flex-start}#dlock .lkface{width:72px;height:72px;margin-bottom:6px}#dlock h2{font-size:17px}
  #dlock .pad{grid-template-columns:repeat(3,56px);gap:10px}#dlock .pad button{height:56px;font-size:21px}#dlock .dots{margin:2px 0 10px}#dlock p{margin-bottom:8px}}`;
  document.head.appendChild(css);
  const box = document.createElement("div"); box.id = "dlock"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
  box.innerHTML = `<div class="lk"><div class="lkface"><video src="loop.webm" muted autoplay loop playsinline preload="auto"></video></div><h2 id="dl-h">DIYAN is locked</h2><p id="dl-p"></p><div id="dl-body"></div></div>`;
  document.body.appendChild(box);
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
      const k = b.dataset.k;
      if (k === "del") entry = entry.slice(0, -1);
      else if (k === "ok") { submit(entry); return; }
      else if (entry.length < 8) entry += k;
      draw();
      if (mode === "unlock" && len && entry.length === len) submit(entry);
    });
  }
  function patternUI() {
    const S = 270, cv = document.createElement("canvas"), k = Math.min(2, devicePixelRatio || 1);
    cv.width = cv.height = S * k; cv.style.width = cv.style.height = S + "px"; $("dl-body").innerHTML = ""; $("dl-body").appendChild(cv);
    const c = cv.getContext("2d"), P = [], seq = []; let cur = null, down = false;
    for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) P.push({ x: (45 + q * 90) * k, y: (45 + r * 90) * k });
    function draw() {
      c.clearRect(0, 0, cv.width, cv.height); c.lineWidth = 5 * k; c.strokeStyle = "#22d3ee"; c.shadowColor = "#22d3ee"; c.shadowBlur = 14 * k;
      c.beginPath(); seq.forEach((i, j) => j ? c.lineTo(P[i].x, P[i].y) : c.moveTo(P[i].x, P[i].y)); if (down && cur && seq.length) c.lineTo(cur.x, cur.y); c.stroke();
      P.forEach((p, i) => { const on = seq.includes(i); c.beginPath(); c.arc(p.x, p.y, (on ? 13 : 9) * k, 0, 7);
        c.fillStyle = on ? "#22d3ee" : "rgba(34,211,238,.25)"; c.fill(); c.lineWidth = 2 * k; c.stroke(); });
      c.shadowBlur = 0;
    }
    const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; };
    const hit = p => { const i = P.findIndex(d => Math.hypot(d.x - p.x, d.y - p.y) < 32 * k); if (i >= 0 && !seq.includes(i)) seq.push(i); };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); down = true; seq.length = 0; cur = at(e); hit(cur); draw(); };
    cv.onpointermove = e => { if (!down) return; cur = at(e); hit(cur); draw(); };
    cv.onpointerup = () => { down = false; draw(); const s = seq.map(i => i + 1).join(""); seq.length = 0; setTimeout(draw, 250); if (s) submit(s); };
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
      if (await check(s)) { localStorage.removeItem(FAIL); entry = ""; unlockNow(); return; }
      const g = addFail(); entry = ""; bodyFor(cfg().type); links();
      if (g.until > Date.now()) waitMsg(); else msg(`That wasn't right. ${Math.max(0, 5 - g.n)} ${5 - g.n === 1 ? "try" : "tries"} left before a short wait.`, true);
      return;
    }
    // setting a new lock
    if (setupType === "pin" && !/^\d{4,8}$/.test(s)) { entry = ""; bodyFor("pin"); return msg("Use 4 to 8 digits.", true); }
    if (setupType === "pattern" && s.length < 4) { bodyFor("pattern"); return msg("Join at least 4 dots.", true); }
    if (first === null) { first = s; bodyFor(setupType); $("dl-h").textContent = "Confirm it"; return msg(setupType === "pin" ? "Type the same PIN again." : "Draw the same pattern again."); }
    if (s !== first) { first = null; bodyFor(setupType); $("dl-h").textContent = setupType === "pin" ? "Choose a PIN" : "Draw a pattern"; return msg("They didn't match. Start again.", true); }
    await save(setupType, s); if (setupType === "pin") { const c = cfg(); c.len = s.length; localStorage.setItem(KEY, JSON.stringify(c)); }
    first = null; const cb = onDone; onDone = null; unlockNow(); if (window.setStatus) setStatus("Lock is on. DIYAN locks after " + mins() + " min idle and when reopened.");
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
    bodyFor(c.type); links(); show(true); if (fails().until > Date.now()) waitMsg();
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
    localStorage.removeItem(KEY); localStorage.removeItem(FAIL); locked = false;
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
  window.diyanLockOff = () => confirmThen(() => { localStorage.removeItem(KEY); localStorage.setItem(SKIP, "1"); if (window.setStatus) setStatus("App lock is off."); });
  window.diyanLockMins = v => { const c = cfg(); if (!c) return; c.mins = +v || 5; localStorage.setItem(KEY, JSON.stringify(c)); if (window.setStatus) setStatus("DIYAN locks after " + c.mins + " min idle."); };
  window.diyanLocked = () => locked || box.classList.contains("on");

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
  if (intro) setTimeout(start, 2200); else start();   // comes up under the opening's last moments, so the chat never shows first
  if (cfg()) { const a = appEl(); if (a) a.inert = true; }   // nothing in the app works before the lock screen is up
})();
