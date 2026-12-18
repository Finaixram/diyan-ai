// /api/drive-connect — connect DIYAN to Ram's Google Drive from the phone or any browser, no laptop needed
// (Ram, Dec 18: "Why depend on laptop" / "Find a way around it"). Owner only.
//   GET  (signed in)        -> { ok, ready, connected, kind, url, state }  the Google "Allow" page to open
//   POST {link, state}      -> exchanges the code from the page Google returns to, keeps the refresh token in the
//                              private key store (same place the laptop script put it), makes the DIYAN folder.
//   GET  ?code&state        -> same, for a Google "web" app that returns straight here.
// The Google app is the pipeline's own client_secret.json (sent by GitHub, never typed). Scope drive.file only:
// DIYAN sees just the files it makes. The laptop's diyan_drive_connect.bat still works as a backup.
"use strict";
const crypto = require("crypto");
const { cors, send, getKeys, saveKeys, ownerOnly, sign, unsign } = require("./_brain");
const SCOPE = "https://www.googleapis.com/auth/drive.file";
const LOOPBACK = "http://127.0.0.1:53682/";
const SELF = "https://diyan-ai.vercel.app/api/drive-connect";

// PKCE verifier from a server-only secret + a random nonce, so the state that travels through Google holds no secret.
const verifier = n => crypto.createHmac("sha256", "diyan-drive-pkce|" + (process.env.BLOB_READ_WRITE_TOKEN || "")).update(n).digest("base64url");
const challenge = v => crypto.createHash("sha256").update(v).digest("base64url");
const redirectFor = kind => (kind === "web" ? SELF : LOOPBACK);

function codeFrom(link) {
  const s = String(link || "").trim();
  const m = /[?&#]code=([^&#\s]+)/.exec(s);
  if (m) return decodeURIComponent(m[1]);
  return /^4\/[A-Za-z0-9_-]{20,300}$/.test(s) ? s : "";       // a bare code also works
}
const errFrom = link => { const m = /[?&]error=([^&#\s]+)/.exec(String(link || "")); return m ? decodeURIComponent(m[1]) : ""; };

async function finish(code, state) {
  const st = unsign(state);
  if (!st || st.k !== "g" || !st.n) return [400, { error: "This Allow link is old. Press Connect Google Drive again." }];
  const k = await getKeys(true);
  if (!k.DIYAN_DRIVE_CLIENT_ID || !k.DIYAN_DRIVE_CLIENT_SECRET) return [503, { error: "DIYAN's Google app isn't set up yet." }];
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: k.DIYAN_DRIVE_CLIENT_ID, client_secret: k.DIYAN_DRIVE_CLIENT_SECRET,
      redirect_uri: st.r, grant_type: "authorization_code", code_verifier: verifier(st.n) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) return [400, { error: "Google didn't accept that link (" + (j.error || r.status) + "). Press Connect Google Drive and try once more." }];
  if (!j.refresh_token) return [400, { error: "Google didn't give a lasting sign-in. Press Connect Google Drive again." }];
  await saveKeys({ DIYAN_DRIVE_REFRESH_TOKEN: j.refresh_token });
  // Make (or find) the DIYAN folder now, so a switched-off Drive API shows up here and not later.
  const q = encodeURIComponent("name='DIYAN' and mimeType='application/vnd.google-apps.folder' and trashed=false");
  const auth = { Authorization: "Bearer " + j.access_token };
  let f = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`, { headers: auth });
  if (f.status === 403) {
    const project = String(k.DIYAN_DRIVE_CLIENT_ID).split("-")[0];
    return [200, { ok: true, connected: true, driveApiOff: true,
      enable: "https://console.developers.google.com/apis/api/drive.googleapis.com/overview?project=" + project }];
  }
  const files = f.ok ? (await f.json()).files || [] : [];
  if (!files.length) await fetch("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST",
    headers: Object.assign({ "Content-Type": "application/json" }, auth),
    body: JSON.stringify({ name: "DIYAN", mimeType: "application/vnd.google-apps.folder" }) });
  return [200, { ok: true, connected: true }];
}

const page = (title, text) => `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>DIYAN</title>
<body style="background:#050a16;color:#e8f4ff;font:17px system-ui;padding:32px;text-align:center"><h2>${title}</h2><p>${text}</p>
<p><a style="color:#5ee1ff" href="/app/">Back to DIYAN</a></p></body>`;

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  try {
    const url = new URL(req.url, SELF);
    if (req.method === "GET" && url.searchParams.get("state")) {     // a Google "web" app returning here
      const code = url.searchParams.get("code") || "";
      const [c, o] = code ? await finish(code, url.searchParams.get("state")) : [400, { error: "You didn't press Allow." }];
      res.statusCode = c; res.setHeader("Content-Type", "text/html; charset=utf-8"); res.setHeader("Cache-Control", "no-store");
      return res.end(o.ok ? page("Google Drive connected", o.driveApiOff ? "One more step: open DIYAN and press Turn on Drive." : "DIYAN now saves your chats and memory in the DIYAN folder of your Drive.")
                          : page("Not connected", String(o.error).replace(/[<>&]/g, "")));
    }
    const no = await ownerOnly(req);
    if (no) return send(res, no[0], { error: no[1] });
    if (req.method === "GET") {
      const k = await getKeys(true);
      if (!k.DIYAN_DRIVE_CLIENT_ID) return send(res, 200, { ok: true, ready: false, connected: !!k.DIYAN_DRIVE_REFRESH_TOKEN });
      const kind = k.DIYAN_DRIVE_CLIENT_TYPE === "web" ? "web" : "installed", r = redirectFor(kind), n = crypto.randomBytes(18).toString("base64url");
      const state = sign({ k: "g", n, r, exp: Date.now() + 20 * 60e3 });
      const auth = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: k.DIYAN_DRIVE_CLIENT_ID,
        redirect_uri: r, response_type: "code", scope: SCOPE, access_type: "offline", prompt: "consent",
        include_granted_scopes: "true", state, code_challenge: challenge(verifier(n)), code_challenge_method: "S256" });
      return send(res, 200, { ok: true, ready: true, connected: !!k.DIYAN_DRIVE_REFRESH_TOKEN, kind, url: auth, state });
    }
    if (req.method === "POST") {
      let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      const link = String((b && b.link) || "").slice(0, 4000), why = errFrom(link);
      if (why) return send(res, 400, { error: why === "access_denied" ? "You pressed Cancel on Google's page. Press Connect Google Drive and choose Allow." : "Google said: " + why });
      const code = codeFrom(link);
      if (!code) return send(res, 400, { error: "That isn't the address Google opened. Copy the whole address after you press Allow." });
      const [c, o] = await finish(code, b && b.state);
      return send(res, c, o);
    }
    return send(res, 405, { error: "GET or POST" });
  } catch (e) { return send(res, 500, { error: String(e.message || e) }); }
};
