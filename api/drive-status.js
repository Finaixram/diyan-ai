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
    if (f.ok) { const d = await f.json(); out.folders = (d.files || []).length; out.folderMade = (d.files || []).map(x => x.createdTime);
      if (new URL(req.url, "https://x").searchParams.get("test") === "1") {   // one save test: make the DIYAN folder, write, read back, remove the test file
        const H = { Authorization: "Bearer " + j.access_token };
        let id = d.files && d.files[0] && d.files[0].id;
        if (!id) id = (await (await fetch("https://www.googleapis.com/drive/v3/files?fields=id", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, H), body: JSON.stringify({ name: "DIYAN", mimeType: "application/vnd.google-apps.folder" }) })).json()).id;
        out.folderId = !!id;
        const b = "t" + Date.now(), meta = JSON.stringify({ name: "DIYAN save test.txt", parents: [id] });
        const w = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", { method: "POST", headers: Object.assign({ "Content-Type": `multipart/related; boundary=${b}` }, H),
          body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: text/plain\r\n\r\nDIYAN save test OK\r\n--${b}--` });
        out.write = w.status; const fid = w.ok ? (await w.json()).id : "";
        if (fid) { const rb = await fetch(`https://www.googleapis.com/drive/v3/files/${fid}?alt=media`, { headers: H }); out.readBack = (await rb.text()).trim();
          out.removed = (await fetch(`https://www.googleapis.com/drive/v3/files/${fid}`, { method: "DELETE", headers: H })).status; }
      } }
    else { const t = await f.text(); out.driveError = t.slice(0, 300); }
    send(res, 200, out);
  } catch (e) { out.error = String(e.message || e).slice(0, 200); send(res, 200, out); }
};
