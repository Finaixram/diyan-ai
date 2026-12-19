// /api/laptop-token — the laptop helper gets the current Telegram bot token without anyone typing it
// (Ram, 2026-12-19: "Come on do it for me" after replacing the leaked token).
// The laptop proves it is Ram's by sending the GitHub sign-in it already uses for the sync (Git Credential Manager);
// we ask GitHub who that is and answer only for the Finaixram account (id 121331593). Anyone holding that sign-in
// could already change the secrets, so this adds no new way in. Nothing is logged; only the bot token is returned.
//   POST  (header X-GitHub-Token)  -> { token }
"use strict";
const { cors, send, getKeys } = require("./_brain");
const OWNER_ID = 121331593;

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  try {
    if (req.method !== "POST") return send(res, 405, { error: "POST only" });
    const gh = String(req.headers["x-github-token"] || "").trim();
    if (!/^[A-Za-z0-9_]{20,255}$/.test(gh)) return send(res, 401, { error: "no GitHub sign-in sent" });
    const r = await fetch("https://api.github.com/user", {
      headers: { Authorization: "Bearer " + gh, "User-Agent": "diyan-laptop-token", Accept: "application/vnd.github+json" } });
    if (!r.ok) return send(res, 403, { error: "GitHub did not accept that sign-in" });
    const u = await r.json();
    if (u.id !== OWNER_ID) { console.log("laptop-token: refused a non-owner GitHub account"); return send(res, 403, { error: "not the owner's GitHub account" }); }
    const k = await getKeys(true);
    if (!k.TELEGRAM_BOT_TOKEN) return send(res, 503, { error: "no bot token saved yet" });
    console.log("laptop-token: served to the owner's laptop");   // no token or sign-in in the log; lets Claude confirm the laptop fetched it
    send(res, 200, { token: k.TELEGRAM_BOT_TOKEN });
  } catch (e) { send(res, 500, { error: "laptop token: " + String(e.message || e).slice(0, 120) }); }
};
