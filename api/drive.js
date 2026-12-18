// /api/drive — DIYAN's chats and memory in Ram's own Google Drive (Ram, 2026-12-18: "Go for good gel drive setup for
// diyan I have Google plan so I can acess it from anywhere"). Owner only (same sign-in as the brain).
// Uses the drive.file permission, so DIYAN sees only files it made itself: the folder "DIYAN" with
//   diyan-memory.json           what the app reads back on any phone or laptop
//   DIYAN chats and memory.txt  the same, easy to read in the Drive app
// GET  -> { ok, data: {facts, history, at} | null }      POST {facts, history, at} -> { ok, at }
"use strict";
const { cors, send, getKeys, ownerOnly } = require("./_brain");
const API = "https://www.googleapis.com/drive/v3", UP = "https://www.googleapis.com/upload/drive/v3";
const JSON_NAME = "diyan-memory.json", TXT_NAME = "DIYAN chats and memory.txt";
let tok = { until: 0, v: "" }, folderId = "";

async function access() {
  if (tok.until > Date.now()) return tok.v;
  let k = await getKeys();
  if (!k.DIYAN_DRIVE_REFRESH_TOKEN) k = await getKeys(true);       // just connected on another server copy
  if (!k.DIYAN_DRIVE_REFRESH_TOKEN) { const e = new Error("drive not connected"); e.code = 503; throw e; }
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(Object.assign(k.DIYAN_DRIVE_TOKEN_KIND === "web" && k.DIYAN_WEB_CLIENT_ID
        ? { client_id: k.DIYAN_WEB_CLIENT_ID, client_secret: k.DIYAN_WEB_CLIENT_SECRET }       // the app that made the token
        : { client_id: k.DIYAN_DRIVE_CLIENT_ID, client_secret: k.DIYAN_DRIVE_CLIENT_SECRET },
      { refresh_token: k.DIYAN_DRIVE_REFRESH_TOKEN, grant_type: "refresh_token" })) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) { const e = new Error("Drive sign-in expired: press Connect Google Drive in DIYAN again"); e.code = 503; throw e; }
  tok = { until: Date.now() + (Math.min(j.expires_in || 3600, 3600) - 300) * 1000, v: j.access_token };
  return tok.v;
}
async function g(path, opt = {}) {
  const r = await fetch(path, Object.assign({}, opt, { headers: Object.assign({ Authorization: "Bearer " + await access() }, opt.headers || {}) }));
  if (!r.ok) { const e = new Error("drive " + r.status); e.code = 502; throw e; }
  return r;
}
const q = s => encodeURIComponent(s);
async function folder() {
  if (folderId) return folderId;
  const f = await (await g(`${API}/files?q=${q("name='DIYAN' and mimeType='application/vnd.google-apps.folder' and trashed=false")}&fields=files(id)&orderBy=createdTime`)).json();
  if (f.files && f.files.length) return (folderId = f.files[0].id);
  const made = await (await g(`${API}/files?fields=id`, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "DIYAN", mimeType: "application/vnd.google-apps.folder" }) })).json();
  return (folderId = made.id);
}
async function find(name) {
  const f = await (await g(`${API}/files?q=${q(`name='${name}' and '${await folder()}' in parents and trashed=false`)}&fields=files(id)`)).json();
  return f.files && f.files[0] ? f.files[0].id : "";
}
async function write(name, body, type) {
  const id = await find(name);
  if (id) return g(`${UP}/files/${id}?uploadType=media`, { method: "PATCH", headers: { "Content-Type": type }, body });
  const b = "diyan" + Date.now(), meta = JSON.stringify({ name, parents: [await folder()], mimeType: type });
  return g(`${UP}/files?uploadType=multipart&fields=id`, { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${b}` },
    body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: ${type}\r\n\r\n${body}\r\n--${b}--` });
}
function readable(d) {
  const lines = ["DIYAN - chats and memory (saved " + d.at + ")", "", "What DIYAN remembers about you:"];
  for (const f of d.facts) lines.push("- " + f);
  lines.push("", "Chats (newest last):");
  for (const h of d.history) lines.push(`[${String(h.at || "").replace("T", " ").slice(0, 16)}] ${h.role === "user" ? "You" : "DIYAN"}: ${h.content}`);
  return lines.join("\n");
}
const clean = b => {
  const facts = (Array.isArray(b && b.facts) ? b.facts : []).filter(x => typeof x === "string").map(x => x.slice(0, 300)).slice(0, 300);
  const history = (Array.isArray(b && b.history) ? b.history : []).filter(h => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string")
    .map(h => ({ role: h.role, content: h.content.slice(0, 8000), at: String(h.at || "").slice(0, 40) })).slice(-1000);
  return { facts, history, at: new Date().toISOString() };
};

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  const no = await ownerOnly(req);
  if (no) return send(res, no[0], { error: no[1] });
  try {
    if (req.method === "GET" && req.query && req.query.music) {
      // DIYAN Music (Ram, Dec 18: "Implement both drive and free library and fm"): the phone lists, plays and adds songs in the
      // "DIYAN Music" folder itself, straight with Google (songs are too big to pass through here), using a 1-hour Drive key
      // that can only reach the files DIYAN made.
      const parent = await folder();
      const f = await (await g(`${API}/files?q=${q(`name='DIYAN Music' and mimeType='application/vnd.google-apps.folder' and '${parent}' in parents and trashed=false`)}&fields=files(id)`)).json();
      const music = f.files && f.files[0] ? f.files[0].id : (await (await g(`${API}/files?fields=id`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "DIYAN Music", mimeType: "application/vnd.google-apps.folder", parents: [parent] }) })).json()).id;
      return send(res, 200, { ok: true, token: await access(), until: tok.until, folder: music });
    }
    if (req.method === "GET") {
      const id = await find(JSON_NAME);
      if (!id) return send(res, 200, { ok: true, data: null });
      return send(res, 200, { ok: true, data: await (await g(`${API}/files/${id}?alt=media`)).json() });
    }
    if (req.method === "POST") {
      let body = req.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
      const d = clean(body), text = JSON.stringify(d);
      if (text.length > 4e6) return send(res, 413, { error: "too big" });
      await write(JSON_NAME, text, "application/json");
      await write(TXT_NAME, readable(d), "text/plain");
      return send(res, 200, { ok: true, at: d.at });
    }
    return send(res, 405, { error: "GET or POST" });
  } catch (e) { return send(res, e.code || 500, { error: String(e.message || e) }); }
};
