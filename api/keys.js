// POST /api/keys — only Ram's GitHub workflow (proved by a GitHub OIDC token) can store the AI keys. Prints no key.
"use strict";
const { send, saveKeys, verifyGithub } = require("./_brain");
module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  try { await verifyGithub((req.headers.authorization || "").replace(/^bearer /i, "")); }
  catch (e) { return send(res, 403, { error: "not the DIYAN keys workflow" }); }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  try { return send(res, 200, { ok: true, stored: await saveKeys(body && body.keys) }); }
  catch (e) { return send(res, 500, { error: "store failed", why: String(e && e.name || "error") }); }
};
