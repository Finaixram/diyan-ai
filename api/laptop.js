// /api/laptop — "Send to laptop" without copy-paste (Ram, 2026-12-18 22:35: Freefall job, "nothing happened on my laptop").
// A Freefall job can be longer than a Telegram start link allows (64 characters), so DIYAN keeps it here for 15 minutes
// and the link carries only a short id: t.me/<bot>?start=fj_<id>. The laptop helper (finaixram-ops tools/telegram_bridge.py)
// fetches it once and it is deleted. Owner only to store; the laptop proves itself with a key made from the bot token
// both sides already hold (HMAC, nothing new to set up, nothing typed).
//   POST {task}             (signed-in owner)  -> { ok, start: "fj_<id>" }
//   GET  ?job=<id>          (X-Laptop-Key)     -> { task }   then the job is deleted
"use strict";
const crypto = require("crypto");
const { cors, send, getKeys, ownerOnly } = require("./_brain");
const TTL = 15 * 60e3;
const path = id => "laptop/jobs/" + id + ".json";

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  try {
    const url = new URL(req.url, "https://diyan-ai.vercel.app");
    const job = url.searchParams.get("job");
    if (req.method === "GET" && job) {
      if (!/^[A-Za-z0-9]{6,24}$/.test(job)) return send(res, 400, { error: "bad job id" });
      const k = await getKeys(true);
      if (!k.TELEGRAM_BOT_TOKEN) return send(res, 503, { error: "no bot set up" });
      const want = Buffer.from(crypto.createHmac("sha256", k.TELEGRAM_BOT_TOKEN).update("diyan-laptop-v1").digest("hex"));
      const got = Buffer.from(String(req.headers["x-laptop-key"] || ""));
      if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return send(res, 403, { error: "not your laptop" });
      const { get, del } = require("@vercel/blob");
      let o = null;
      try { const r = await get(path(job), { access: "private", useCache: false }); if (r && r.stream) o = JSON.parse(await new Response(r.stream).text()); } catch (e) { o = null; }
      if (!o) return send(res, 404, { error: "job not found" });
      await del(path(job)).catch(() => {});
      if (Date.now() - o.at > TTL) return send(res, 410, { error: "job expired" });
      return send(res, 200, { task: o.task });
    }
    const no = await ownerOnly(req);
    if (no) return send(res, no[0], { error: no[1] });
    if (req.method !== "POST") return send(res, 405, { error: "POST a task" });
    let b = req.body;
    if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
    const task = String((b && b.task) || "").replace(/\s+/g, " ").trim().slice(0, 500);
    if (!task) return send(res, 400, { error: "empty task" });
    const id = crypto.randomBytes(9).toString("base64").replace(/[^A-Za-z0-9]/g, "").slice(0, 10).padEnd(8, "x");
    const { put } = require("@vercel/blob");
    await put(path(id), JSON.stringify({ task, at: Date.now() }), { access: "private", allowOverwrite: true, addRandomSuffix: false,
      contentType: "application/json", cacheControlMaxAge: 60 });
    send(res, 200, { ok: true, start: "fj_" + id });
  } catch (e) { send(res, 500, { error: String(e.message || e).slice(0, 200) }); }
};
