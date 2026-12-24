// DIYAN's own screens (Ram, Dec 24): job cards and replies, screenshots and the editor, gallery videos, locks.
// Runs inside the DIYAN app (DiyanApp is the phone side). Everything stays on the phone.
"use strict";
const A = window.DiyanApp;
const $ = s => document.querySelector(s);
const view = $("#view");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const J = (s, d) => { try { return JSON.parse(s); } catch (e) { return d; } };
const media = (u, kind, video) => (window.PREVIEW_MEDIA && window.PREVIEW_MEDIA(u, kind)) || "/" + kind + "?u=" + encodeURIComponent(u) + (video ? "&v=1" : "");   // preview pictures only off the phone
const when = ms => { const d = new Date(ms), now = new Date(), t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return d.toDateString() === now.toDateString() ? t : d.toLocaleDateString([], { day: "numeric", month: "short" }) + ", " + t; };
const dur = ms => { const s = Math.round((ms || 0) / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.k); toast.k = setTimeout(() => e.classList.remove("on"), 2600); }
const settings = () => J(A.settings(), {});
// Only the phone's photo and video library, never anything a link puts in the address (the phone side checks again).
const okU = u => /^content:\/\/media\/external[^/]*\/(images|video)\/media\/\d+$/.test(u || "");
// Buttons carry their values as data-* attributes (never inside script text), handled here.
document.addEventListener("click", e => {
  const t = e.target.closest("[data-a]"); if (!t) return;
  const a = t.dataset.a, u = t.dataset.u || "", id = t.dataset.id || "";
  if (u && !okU(u)) return;
  if (a === "open") go("#shot?u=" + encodeURIComponent(u));
  else if (a === "edit") go("#edit?u=" + encodeURIComponent(u));
  else if (a === "share") A.share(u);
  else if (a === "gallery") A.openInGallery(u);
  else if (a === "play") go("#play?u=" + encodeURIComponent(u) + "&n=" + encodeURIComponent(t.dataset.n || ""));
  else if (a === "listen") listenFor(id);
  else if (a === "send") sendReply(id);
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset && e.target.dataset.reply) sendReply(e.target.dataset.reply); });

// ── routes: #jobs  #shot?u=  #edit?u=  #videos?q=&from=&to=  #play?u=  #locks ──
let route = "", params = new URLSearchParams();
function go(h) { if (h && h !== location.hash) { history.pushState(null, "", h); } render(); }
window.go = go;
window.addEventListener("popstate", render);
$("#back").onclick = () => (history.length > 1 && location.hash && location.hash !== "#jobs") ? history.back() : A.close();
document.querySelectorAll("nav button").forEach(b => b.onclick = () => go(b.dataset.go));
window.refresh = () => { if (route === "jobs") render(); };

function render() {
  document.querySelectorAll(".ed").forEach(e => e.remove());   // leaving the editor (Back): it closes without saving
  const h = (location.hash || "#jobs").slice(1), i = h.indexOf("?");
  route = i < 0 ? h : h.slice(0, i); params = new URLSearchParams(i < 0 ? "" : h.slice(i + 1));
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.go.slice(1) === ({ play: "videos", edit: "shot" }[route] || route)));
  ({ jobs, shot, edit, videos, play, locks }[route] || jobs)();
  view.scrollTop = 0;
}
const sub = t => $("#sub").textContent = t;

// ── 1. job cards ──
const BADGE = { whatsapp: "W", sms: "✉", call: "☎", screenshot: "▣", lock: "🔒", alarm: "⏰", timer: "⏱" };
const STATE = { done: "Done", unsure: "Couldn't confirm", failed: "Didn't work", asked: "Handed over", working: "Working on it", stopped: "Stopped" };
function jobs() {
  sub("Jobs and replies");
  const s = settings(), list = J(A.jobs(), []);
  let html = "";
  if (!s.notif) html += `<div class="hint"><span>Replies show here when <b>Notification access</b> is on for DIYAN. It reads only WhatsApp and text messages from people DIYAN just messaged for you.</span><div class="btns"><button class="pill" onclick="A.openNotifAccess()">Turn it on</button></div></div>`;
  if (!list.length) html += `<div class="empty">No jobs yet. Ask DIYAN in the chat, like "send hi to my wife on WhatsApp", and the card shows here.</div>`;
  const focus = params.get("id");
  for (const j of list) html += jobCard(j, j.id === focus);
  if (list.length) html += `<div class="switch card"><span class="sm">Read replies aloud</span><button class="tg ${s.readAloud ? "on" : ""}" onclick="this.classList.toggle('on');A.setReadAloud(this.classList.contains('on'))"></button></div>`;
  view.innerHTML = html;
  const f = focus && document.getElementById("j-" + focus); if (f) f.scrollIntoView({ block: "center" });
}
function jobCard(j, focus) {
  const st = j.state || "working", cls = st === "done" ? "ok" : st === "failed" ? "bad" : st === "unsure" ? "unsure" : "";
  let h = `<div class="card ${cls}" id="j-${esc(j.id)}" ${focus ? 'style="box-shadow:0 0 0 2px #22d3ee,0 0 26px #22d3ee55"' : ""}>`;
  h += `<div class="row"><div class="badge ${esc(j.app)}">${BADGE[j.app] || "✓"}</div><div><div class="t">${esc(j.title)}</div>`;
  h += `<div class="sm">${j.text ? "“" + esc(j.text.length > 70 ? j.text.slice(0, 70) + "…" : j.text) + "” · " : ""}${when(j.at)}</div></div></div>`;
  if (okU(j.uri)) { const U = esc(j.uri); h += `<div class="shotrow"><img src="${esc(media(j.uri, "thumb"))}" data-a="open" data-u="${U}"><div class="btns" style="flex-direction:column;align-items:flex-start">
    <button class="pill" data-a="open" data-u="${U}">Open</button><button class="pill" data-a="edit" data-u="${U}">Edit</button>
    <button class="pill" data-a="share" data-u="${U}">Send to…</button></div></div>`; }
  if (j.steps && j.steps.length) h += `<ul class="steps">${j.steps.map(s => `<li>${esc(s.t)}</li>`).join("")}</ul>`;
  h += `<div class="state ${esc(st)}">${STATE[st] || esc(st)}${j.note ? ". " + esc(j.note) : ""}</div>`;
  for (const r of (j.replies || [])) h += `<div class="reply"><span class="from">${esc(j.who)} replied · ${when(r.at)}</span><span class="txt">“${esc(r.t)}”</span></div>`;
  if ((j.app === "whatsapp" || j.app === "sms") && j.who) {
    const I = esc(j.id);
    h += `<div class="say"><input id="r-${I}" data-reply="${I}" placeholder="Reply to ${esc(j.who)}…" enterkeyhint="send">
      <button class="round" data-a="listen" data-id="${I}" aria-label="Speak">🎤</button><button class="round" data-a="send" data-id="${I}" aria-label="Send">➤</button></div>`;
    if (st === "unsure" || st === "failed") h += `<small class="sm">The reply goes through the same countdown, so you can still stop it.</small>`;
  }
  return h + "</div>";
}
let heardFor = "";
window.listenFor = id => { heardFor = id; A.listen(); };
window.onHeard = t => { const i = document.getElementById("r-" + heardFor); if (i) { i.value = t; i.focus(); } };
window.sendReply = id => { const i = document.getElementById("r-" + id); const t = (i && i.value || "").trim(); if (!t) return; A.reply(id, t); i.value = ""; toast("Sending after the countdown"); };

// ── 2. screenshots ──
function needMedia(what) {
  view.innerHTML = `<div class="hint"><span>To show your ${what} here, DIYAN needs <b>Photos and videos</b>. They're read on the phone and never uploaded.</span>
    <div class="btns"><button class="pill solid" onclick="A.askMedia()">Allow</button></div></div>`;
}
window.onMedia = ok => ok ? render() : toast("Allow Photos and videos in DIYAN's app settings to see them here");
function shot() {
  sub("Screenshot and editor");
  if (!settings().media) return needMedia("screenshots");
  const u = params.get("u");
  if (okU(u)) {
    const U = esc(u);
    view.innerHTML = `<img class="big" src="${esc(media(u, "media"))}" alt="Screenshot"><div class="btns">
      <button class="pill solid" data-a="edit" data-u="${U}">Edit</button><button class="pill" data-a="share" data-u="${U}">Send to…</button>
      <button class="pill" data-a="gallery" data-u="${U}">Open in Gallery</button></div>`;
    return;
  }
  const list = J(A.shots(30), []).filter(x => /screenshot/i.test(x.folder) || /screenshot/i.test(x.name));
  let h = `<button class="pill solid" style="align-self:flex-end" onclick="A.takeShot()">Take a screenshot</button>`;
  h += list.length ? `<div class="grid">${list.filter(x => okU(x.uri)).map(x => `<div class="cell" data-a="open" data-u="${esc(x.uri)}"><img loading="lazy" src="${esc(media(x.uri, "thumb"))}"></div>`).join("")}</div>`
    : `<div class="empty">No screenshots yet.</div>`;
  view.innerHTML = h;
}

// The editor: crop, rotate, light, draw, text, blur. Saves a new copy; the original stays as it was.
function edit() {
  sub("Editor");
  const u = params.get("u"); if (!okU(u)) return go("#shot");
  view.innerHTML = "";
  const ed = document.createElement("div"); ed.className = "ed";
  ed.innerHTML = `<div class="top"><button class="pill" id="x">Cancel</button><span class="sm">Edits go on a copy</span><button class="pill" id="undo">Undo</button></div>
    <div class="stage"><canvas id="cv"></canvas><div class="sel" id="sel"></div></div><div class="opts" id="opts"></div>
    <div class="tools">${["Crop:⌗", "Rotate:⟳", "Light:☀", "Draw:✎", "Text:T", "Blur:◌"].map(x => { const [n, i] = x.split(":"); return `<button data-t="${n}"><span>${i}</span>${n}</button>`; }).join("")}</div>
    <div class="bottom"><button class="pill okc" id="save">Save as a copy</button><button class="pill" id="share">Share</button></div>`;
  document.body.appendChild(ed);
  const cv = ed.querySelector("#cv"), ctx = cv.getContext("2d"), sel = ed.querySelector("#sel"), opts = ed.querySelector("#opts");
  const hist = []; let tool = "", color = "#22d3ee", light = 0, drawing = false, start = null, rect = null, savedUri = "";
  const close = () => { ed.remove(); history.back(); };
  ed.querySelector("#x").onclick = close;
  const img = new Image();
  img.onload = () => { cv.width = img.naturalWidth; cv.height = img.naturalHeight; ctx.drawImage(img, 0, 0); };
  img.onerror = () => { toast("Couldn't open that picture"); close(); };
  img.src = media(u, "media");
  const push = () => { hist.push(ctx.getImageData(0, 0, cv.width, cv.height)); if (hist.length > 4) hist.shift(); };
  ed.querySelector("#undo").onclick = () => { const s = hist.pop(); if (!s) return toast("Nothing to undo");
    cv.width = s.width; cv.height = s.height; ctx.putImageData(s, 0, 0); };
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height, cx: e.clientX, cy: e.clientY }; };
  const showSel = (a, b) => { const st = ed.querySelector(".stage").getBoundingClientRect();
    Object.assign(sel.style, { display: "block", left: Math.min(a.cx, b.cx) - st.left + "px", top: Math.min(a.cy, b.cy) - st.top + "px", width: Math.abs(a.cx - b.cx) + "px", height: Math.abs(a.cy - b.cy) + "px" }); };
  const area = (a, b) => ({ x: Math.max(0, Math.min(a.x, b.x)), y: Math.max(0, Math.min(a.y, b.y)), w: Math.min(cv.width, Math.abs(a.x - b.x)), h: Math.min(cv.height, Math.abs(a.y - b.y)) });
  function pick(t) {
    tool = tool === t ? "" : t; sel.style.display = "none"; rect = null;
    ed.querySelectorAll(".tools button").forEach(b => b.classList.toggle("on", b.dataset.t === tool));
    opts.innerHTML = "";
    if (tool === "Rotate") { push(); const t2 = document.createElement("canvas"); t2.width = cv.height; t2.height = cv.width; const c2 = t2.getContext("2d");
      c2.translate(t2.width / 2, t2.height / 2); c2.rotate(Math.PI / 2); c2.drawImage(cv, -cv.width / 2, -cv.height / 2);
      cv.width = t2.width; cv.height = t2.height; ctx.drawImage(t2, 0, 0); tool = ""; ed.querySelectorAll(".tools button").forEach(b => b.classList.remove("on")); }
    else if (tool === "Light") { opts.innerHTML = `<span class="sm">Darker</span><input type="range" min="-60" max="60" value="0" id="lt"><span class="sm">Brighter</span><button class="pill solid" id="ok">Apply</button>`;
      const base = ctx.getImageData(0, 0, cv.width, cv.height), tmp = document.createElement("canvas"); tmp.width = cv.width; tmp.height = cv.height; tmp.getContext("2d").putImageData(base, 0, 0);
      const lt = opts.querySelector("#lt"); lt.oninput = () => { light = +lt.value; ctx.filter = `brightness(${100 + light}%) contrast(${100 + light / 3}%)`; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(tmp, 0, 0); ctx.filter = "none"; };
      opts.querySelector("#ok").onclick = () => { hist.push(base); if (hist.length > 4) hist.shift(); pick("Light"); }; }
    else if (tool === "Draw" || tool === "Text") { opts.innerHTML = ["#22d3ee", "#ffffff", "#f87171", "#fbbf24", "#34d399", "#111827"].map(c => `<button class="dot ${c === color ? "on" : ""}" style="background:${c}" data-c="${c}"></button>`).join("") + (tool === "Text" ? `<span class="sm">Tap where the text goes</span>` : "");
      opts.querySelectorAll(".dot").forEach(d => d.onclick = () => { color = d.dataset.c; opts.querySelectorAll(".dot").forEach(x => x.classList.toggle("on", x === d)); }); }
    else if (tool === "Crop" || tool === "Blur") opts.innerHTML = `<span class="sm">Drag over the part to ${tool === "Crop" ? "keep" : "blur"}</span><button class="pill solid" id="ok">Apply</button>`;
    const ok = opts.querySelector("#ok");
    if (ok && (tool === "Crop" || tool === "Blur")) ok.onclick = () => {
      if (!rect || rect.w < 8 || rect.h < 8) return toast("Drag over the part first");
      push();
      if (tool === "Crop") { const d = ctx.getImageData(rect.x, rect.y, rect.w, rect.h); cv.width = rect.w; cv.height = rect.h; ctx.putImageData(d, 0, 0); }
      else { const t2 = document.createElement("canvas"); t2.width = cv.width; t2.height = cv.height; t2.getContext("2d").drawImage(cv, 0, 0);
        ctx.save(); ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip(); ctx.filter = `blur(${Math.max(8, Math.round(cv.width / 60))}px)`;
        ctx.drawImage(t2, 0, 0); ctx.restore(); ctx.filter = "none"; }
      pick(tool);
    };
  }
  ed.querySelectorAll(".tools button").forEach(b => b.onclick = () => pick(b.dataset.t));
  cv.onpointerdown = e => {
    const p = pt(e); start = p; cv.setPointerCapture(e.pointerId);
    if (tool === "Draw") { push(); drawing = true; ctx.strokeStyle = color; ctx.lineWidth = Math.max(4, cv.width / 140); ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(p.x, p.y); }
    if (tool === "Text") { const t = prompt("Text to add"); if (!t) return; push(); const fs = Math.max(28, Math.round(cv.width / 16));
      ctx.font = `700 ${fs}px system-ui,sans-serif`; ctx.fillStyle = color; ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = fs / 6; ctx.fillText(t, p.x, p.y); ctx.shadowBlur = 0; }
  };
  cv.onpointermove = e => { if (!start) return; const p = pt(e);
    if (tool === "Draw" && drawing) { ctx.lineTo(p.x, p.y); ctx.stroke(); }
    if (tool === "Crop" || tool === "Blur") { showSel(start, p); rect = area(start, p); } };
  cv.onpointerup = () => { drawing = false; start = null; };
  async function save() {
    const r = A.saveCopy(cv.toDataURL("image/png"), "DIYAN_edit");
    if (String(r).startsWith("error:")) { toast(r.slice(6)); return ""; }
    toast("Saved as a new copy in Pictures/DIYAN"); return r;
  }
  ed.querySelector("#save").onclick = async () => { savedUri = await save(); };
  ed.querySelector("#share").onclick = async () => { if (!savedUri) savedUri = await save(); if (savedUri) A.share(savedUri); };
}

// ── 3. gallery videos ──
function videos() {
  sub("Gallery video in DIYAN");
  if (!settings().media) return needMedia("videos");
  const ymd = x => /^\d{4}-\d{2}-\d{2}$/.test(x || "") ? x : "";
  const q = (params.get("q") || "").slice(0, 60), to0 = ymd(params.get("to")), from = ymd(params.get("from")) || to0, to = to0 || from;
  const list = J(A.videos(q, from, to), []);
  const dated = !!from, hit = list.filter(v => !dated || (v.at >= new Date(from + "T00:00").getTime() && v.at <= new Date(to + "T23:59:59").getTime()));
  let head = dated ? "Videos from " + new Date(from + "T12:00").toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) + (to !== from ? " to " + new Date(to + "T12:00").toLocaleDateString([], { day: "numeric", month: "short" }) : "")
    : q ? `Videos matching “${esc(q)}”` : "Your newest videos";
  let h = `<div class="card"><div class="t" style="font-size:15px">${head}</div>`;
  if (dated && !hit.length && list.length) h += `<div class="sm">None from then, so here are your newest.</div>`;
  if (!list.length) h += `<div class="sm">No videos found on this phone${q ? " for that" : ""}.</div>`;
  h += `<div class="grid">${list.filter(v => okU(v.uri)).map(v => `<div class="cell" data-a="play" data-u="${esc(v.uri)}" data-n="${esc(v.name)}"><img loading="lazy" src="${esc(media(v.uri, "thumb", true))}"><div class="dur">${dur(v.ms)}</div></div>`).join("")}</div></div>`;
  const one = hit.length === 1 && dated ? hit[0] : list.length === 1 ? list[0] : null;   // just one: it plays right here, above the list
  view.innerHTML = (one ? player(one.uri, one.name) : "") + h;
}
function player(u, name) {
  return `<div class="card"><video id="vd" src="${esc(media(u, "media"))}" controls autoplay playsinline></video>
    <div class="row" style="justify-content:space-between"><span class="sm">${esc(name || "")}</span><button class="pill" onclick="document.getElementById('vd').requestFullscreen()">Full screen</button></div>
    <span class="sm">Plays from your phone. Nothing is uploaded.</span></div>`;
}
function play() {
  sub("Gallery video in DIYAN");
  const u = params.get("u"); if (!okU(u)) return go("#videos");
  view.innerHTML = player(u, params.get("n"));
}

// ── 4. locks ──
function locks() {
  sub("Locks");
  const s = settings(), apps = J(A.lockableApps(), []), on = new Set(s.lockApps || []);
  let h = `<div class="card"><h3>Lock the phone</h3><div class="sm">Locks the screen like the power button. Unlock as usual, with your fingerprint or your phone's PIN.</div>
    <div class="btns"><button class="pill solid" onclick="A.lockNow()">Lock my phone now</button></div>${s.helper ? "" : `<div class="sm" style="color:var(--warn)">Needs DIYAN's helper switched on (Accessibility).</div>`}</div>`;
  h += `<div class="card"><div class="switch"><h3>App lock</h3><button class="tg ${s.lockOn ? "on" : ""}" id="lk"></button></div>
    <div class="status"><span class="${s.helper ? "y" : "n"}">DIYAN's helper ${s.helper ? "is on" : "is off"}${s.helper ? "" : ` <button class="pill" style="padding:2px 10px" onclick="A.openHelper()">Turn on</button>`}</span>
    <span class="${s.hasPin ? "y" : "n"}">DIYAN PIN ${s.hasPin ? "is set" : "not set yet"}</span><span class="${s.phoneLock ? "y" : "n"}">Phone's own lock ${s.phoneLock ? "works as a way back in" : "is off"}</span></div>
    <div class="pin">${s.hasPin ? `<input id="old" type="password" inputmode="numeric" maxlength="8" placeholder="Current PIN">` : ""}<input id="pin" type="password" inputmode="numeric" maxlength="8" placeholder="${s.hasPin ? "New PIN" : "New DIYAN PIN"}">
    <button class="pill" id="setpin">${s.hasPin ? "Change" : "Set"}</button></div>
    <div class="sm">Pick the apps to cover:</div><div class="apps">${apps.map(a => `<label><img loading="lazy" src="${esc((window.PREVIEW_ICON && window.PREVIEW_ICON(a.p)) || "/icon?p=" + encodeURIComponent(a.p))}">${esc(a.n)}<input type="checkbox" value="${esc(a.p)}" ${on.has(a.p) ? "checked" : ""}></label>`).join("")}</div>
    ${s.lockOn && s.hasPin ? `<div class="pin"><input id="lpin" type="password" inputmode="numeric" maxlength="8" placeholder="DIYAN PIN, to turn off or remove apps"></div>` : ""}
    <button class="pill solid" id="savelk">Save</button>
    <div class="limits">Calls, emergency calls, the phone app, Settings, the keyboard, the Home screen and DIYAN are never covered. If you forget the DIYAN PIN, your phone's own lock still opens a locked app. App lock is a cover, not encryption: someone who reaches Settings can switch DIYAN's helper off. For private apps, Samsung's Secure Folder is stronger.</div></div>`;
  h += `<div class="card"><h3>Hide an app</h3><div class="sm">Android lets no app hide other apps. Samsung's Home screen can: Home screen settings, then Hide apps.</div>
    <div class="btns"><button class="pill" onclick="A.hideApps()">Open Samsung's Hide apps</button></div></div>`;
  h += `<div class="card"><h3>DIYAN as your phone's lock</h3><div class="sm">Android allows only the phone's own lock screen (PIN, pattern, fingerprint) to guard the phone, so DIYAN can't replace it. DIYAN can lock the screen when you ask and cover the apps you pick.</div></div>`;
  view.innerHTML = h;
  const lk = $("#lk"); lk.onclick = () => lk.classList.toggle("on");
  $("#setpin").onclick = () => { const r = A.setPin(($("#old") || {}).value || "", $("#pin").value); toast(r === "ok" ? "DIYAN PIN saved" : r.slice(6)); if (r === "ok") locks(); };
  const save = () => { const pick = [...view.querySelectorAll(".apps input:checked")].map(i => i.value), want = lk.classList.contains("on");
    const r = A.setLock(want, JSON.stringify(pick), ($("#lpin") || {}).value || "");
    if (r === "confirm") { window.onConfirmed = ok => ok ? save() : toast("App lock not changed"); A.confirmPhone(); return; }   // no DIYAN PIN: the phone's own lock
    toast(r === "ok" ? (want ? "App lock on for " + pick.length + " app" + (pick.length === 1 ? "" : "s") : "App lock off") : r.slice(6)); if (r === "ok") locks(); };
  $("#savelk").onclick = save;
}

render();
