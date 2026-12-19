// /api/laptop — DIYAN sends laptop jobs straight to the laptop, no button, no Telegram tap
// (Ram, 2026-12-20: "let them go to telegram without my intervention. After typed message or hear my message let the do
// the job directly. For all no need to bring buttons to click").
// Transport: ntfy.sh, a free push service. The laptop helper (finaixram-ops tools/telegram_bridge.py) listens with one
// outgoing connection, so nothing on the laptop is opened to the internet. Every job and every result is encrypted and
// signed with keys made from the Telegram bot token that DIYAN and the laptop already share, so ntfy only ever sees
// scrambled bytes on a topic name nobody can guess, and the laptop runs only jobs signed by DIYAN (less than 2 min old).
//   POST {cmd}          (signed-in owner)  -> { ok, id }           cmd is a bridge command, e.g. "/tidy", "/ff open notepad"
//   GET  ?result=<id>   (signed-in owner)  -> { lines: [...], done }   what the laptop said about that job
"use strict";
const crypto = require("crypto");
const { cors, send, getKeys, ownerOnly } = require("./_brain");
const NTFY = "https://ntfy.sh/";

function keys(botToken) {
  const K = crypto.createHmac("sha256", botToken).update("diyan-laptop-v2").digest();
  const h = s => crypto.createHmac("sha256", K).update(s).digest();
  return { jobs: "dy" + h("jobs").toString("hex").slice(0, 30), results: "dr" + h("results").toString("hex").slice(0, 30),
    enc: h("enc"), mac: h("mac") };
}
function stream(key, nonce, n) {                     // HMAC-SHA256 in counter mode (same as the laptop side)
  const out = Buffer.alloc(n);
  for (let i = 0, c = 0; i < n; c++) {
    const b = crypto.createHmac("sha256", key).update(Buffer.concat([nonce, Buffer.from([c >> 24 & 255, c >> 16 & 255, c >> 8 & 255, c & 255])])).digest();
    b.copy(out, i, 0, Math.min(32, n - i)); i += 32;
  }
  return out;
}
function seal(k, obj) {
  const pt = Buffer.from(JSON.stringify(obj)), nonce = crypto.randomBytes(16), ks = stream(k.enc, nonce, pt.length);
  const ct = Buffer.alloc(pt.length); for (let i = 0; i < pt.length; i++) ct[i] = pt[i] ^ ks[i];
  const tag = crypto.createHmac("sha256", k.mac).update(Buffer.concat([nonce, ct])).digest().subarray(0, 16);
  return Buffer.concat([nonce, ct, tag]).toString("base64url");
}
function open(k, s) {
  try {
    const b = Buffer.from(String(s), "base64url"); if (b.length < 33) return null;
    const nonce = b.subarray(0, 16), ct = b.subarray(16, b.length - 16), tag = b.subarray(b.length - 16);
    const want = crypto.createHmac("sha256", k.mac).update(Buffer.concat([nonce, ct])).digest().subarray(0, 16);
    if (!crypto.timingSafeEqual(want, tag)) return null;
    const ks = stream(k.enc, nonce, ct.length), pt = Buffer.alloc(ct.length);
    for (let i = 0; i < ct.length; i++) pt[i] = ct[i] ^ ks[i];
    return JSON.parse(pt.toString("utf8"));
  } catch (e) { return null; }
}
const SAFE = /^\/(tidy|ff|ffstop|open|shot|status|lock|ultron|jarvis|taskmgr)\b/;

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  try {
    const no = await ownerOnly(req);
    if (no) return send(res, no[0], { error: no[1] });
    const kk = await getKeys(true);
    if (!kk.TELEGRAM_BOT_TOKEN) return send(res, 503, { error: "laptop link not set up (no bot token saved)" });
    const k = keys(kk.TELEGRAM_BOT_TOKEN);
    const url = new URL(req.url, "https://diyan-ai.vercel.app");
    const rid = url.searchParams.get("result");
    if (req.method === "GET" && rid) {
      if (!/^[A-Za-z0-9]{6,24}$/.test(rid)) return send(res, 400, { error: "bad id" });
      const r = await fetch(NTFY + k.results + "/json?poll=1&since=10m", { headers: { "User-Agent": "diyan" } });
      const lines = [];
      for (const row of (await r.text()).split("\n")) {
        let e; try { e = JSON.parse(row); } catch (x) { continue; }
        if (e.event !== "message") continue;
        const o = open(k, e.message);
        if (o && o.id === rid) lines.push({ text: String(o.text || "").slice(0, 600), done: !!o.done });
      }
      return send(res, 200, { lines: lines.map(l => l.text), done: lines.some(l => l.done) });
    }
    if (req.method !== "POST") return send(res, 405, { error: "POST a job" });
    let b = req.body;
    if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    const cmd = String((b && b.cmd) || "").replace(/\s+/g, " ").trim().slice(0, 500);
    if (!SAFE.test(cmd)) return send(res, 400, { error: "not a laptop job" });
    const id = crypto.randomBytes(9).toString("base64").replace(/[^A-Za-z0-9]/g, "").slice(0, 10).padEnd(8, "x");
    const r = await fetch(NTFY + k.jobs, { method: "POST", body: seal(k, { id, cmd, at: Date.now() }), headers: { "User-Agent": "diyan" } });
    if (!r.ok) return send(res, 502, { error: "couldn't reach the laptop link (" + r.status + ")" });
    send(res, 200, { ok: true, id });
  } catch (e) { send(res, 500, { error: String(e.message || e).slice(0, 200) }); }
};
module.exports._test = { keys, seal, open };
