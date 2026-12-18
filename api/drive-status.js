// /api/drive-status — TEMPORARY check (preview branch only): is DIYAN's Drive link usable?
// Reads only: refreshes the saved sign-in and looks for the DIYAN folder. Creates nothing, returns no file data.
"use strict";
const { cors, send, getKeys } = require("./_brain");
module.exports = async (req, res) => {
  if (cors(req, res)) return;
  const out = { linked: false };
  try {
    const k = await getKeys(true);
    out.linked = !!k.DIYAN_DRIVE_REFRESH_TOKEN;
    if (!out.linked) return send(res, 200, out);
    const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: k.DIYAN_DRIVE_CLIENT_ID, client_secret: k.DIYAN_DRIVE_CLIENT_SECRET,
        refresh_token: k.DIYAN_DRIVE_REFRESH_TOKEN, grant_type: "refresh_token" }) });
    const j = await r.json().catch(() => ({}));
    out.signIn = r.ok && j.access_token ? "ok" : (j.error || r.status);
    out.scope = j.scope || "";
    if (!j.access_token) return send(res, 200, out);
    const q = encodeURIComponent("name='DIYAN' and mimeType='application/vnd.google-apps.folder' and trashed=false");
    const f = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,createdTime)`, { headers: { Authorization: "Bearer " + j.access_token } });
    out.driveApi = f.status;
    if (f.ok) { const d = await f.json(); out.folders = (d.files || []).length; out.folderMade = (d.files || []).map(x => x.createdTime); }
    else { const t = await f.text(); out.driveError = t.slice(0, 300); }
    send(res, 200, out);
  } catch (e) { out.error = String(e.message || e).slice(0, 200); send(res, 200, out); }
};
