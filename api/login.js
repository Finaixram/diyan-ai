// POST /api/login — DIYAN sign-in with a Telegram code (Ram, Dec 18: "Now try telegram method").
//   {step:"send"}                     -> a 6-digit code goes to Ram's Telegram chat (his pipeline bot); returns a signed challenge
//   {step:"verify", challenge, code}  -> the right code (5 tries, 5 minutes, once) returns a signed DIYAN session token
// Only Ram's Telegram chat ever gets a code, so only Ram can sign in. The code itself is never stored: the challenge
// carries an HMAC of it. Each challenge's tries are counted in the private Blob store.
"use strict";
const crypto = require("crypto");
const { cors, send, getKeys, sign, unsign } = require("./_brain");

const CODE_MIN = 5, TRIES = 5, GAP_S = 40, SESSION_DAYS = 180;
const hashCode = (code, n) => crypto.createHmac("sha256", "diyan-code|" + n).update(String(code)).digest("hex");

async function readJSON(path) {
  try { const { get } = require("@vercel/blob");
    const r = await get(path, { access: "private", useCache: false });
    return r && r.stream ? JSON.parse(await new Response(r.stream).text()) : null; } catch { return null; }
}
async function writeJSON(path, obj) {
  const { put } = require("@vercel/blob");
  await put(path, JSON.stringify(obj), { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json", cacheControlMaxAge: 60 });
}
async function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = ""; for await (const ch of req) { raw += ch; if (raw.length > 4000) break; }
  try { return JSON.parse(raw || "{}"); } catch { return {}; }
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  const b = await body(req), now = Date.now();
  try {
    if (b.step === "send") {
      const keys = await getKeys();
      if (!keys.TELEGRAM_BOT_TOKEN || !keys.TELEGRAM_CHAT_ID) return send(res, 503, { error: "Telegram sign-in isn't set up yet" });
      const last = await readJSON("login/last-send.json");
      if (last && now - last.at < GAP_S * 1000) return send(res, 429, { error: "A code was just sent. Wait " + Math.ceil(GAP_S - (now - last.at) / 1000) + " s." });
      await writeJSON("login/last-send.json", { at: now });
      const code = String(crypto.randomInt(0, 1e6)).padStart(6, "0"), n = crypto.randomBytes(12).toString("hex");
      const text = "DIYAN sign-in code: " + code + "\nIt works for " + CODE_MIN + " minutes, once. If you didn't ask for it, ignore this message.";
      const r = await fetch("https://api.telegram.org/bot" + keys.TELEGRAM_BOT_TOKEN + "/sendMessage", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: keys.TELEGRAM_CHAT_ID, text, protect_content: true }) });
      if (!r.ok) return send(res, 502, { error: "Telegram didn't take the message (HTTP " + r.status + ")" });
      return send(res, 200, { ok: true, challenge: sign({ k: "ch", n, h: hashCode(code, n), exp: now + CODE_MIN * 60e3 }) });
    }
    if (b.step === "verify") {
      const ch = unsign(b.challenge), code = String(b.code || "").replace(/\D/g, "");
      if (!ch || ch.k !== "ch") return send(res, 400, { error: "That code has expired. Send a new one." });
      const path = "login/n/" + ch.n + ".json", st = (await readJSON(path)) || { fails: 0, used: false };
      if (st.used) return send(res, 400, { error: "That code was already used. Send a new one." });
      if (st.fails >= TRIES) return send(res, 429, { error: "Too many wrong tries. Send a new code." });
      const ok = code.length === 6 && crypto.timingSafeEqual(Buffer.from(hashCode(code, ch.n)), Buffer.from(ch.h));
      if (!ok) { st.fails++; await writeJSON(path, st); return send(res, 401, { error: "Wrong code. " + (TRIES - st.fails) + " tries left." }); }
      st.used = true; await writeJSON(path, st);
      return send(res, 200, { ok: true, token: sign({ k: "s", sub: "owner", exp: now + SESSION_DAYS * 864e5 }) });
    }
    return send(res, 400, { error: "unknown step" });
  } catch (e) { return send(res, 500, { error: "sign-in error: " + String(e.message || e).slice(0, 120) }); }
};
