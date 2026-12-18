// DIYAN brain helpers (Vercel Functions). Ram, 2026-12-18: "Move it to Vercel".
// - Keys are NOT in this repo and NOT typed by anyone: GitHub's own workflow (finaixram-youtube-pipeline,
//   .github/workflows/diyan_keys.yml) proves who it is with a GitHub OIDC token and sends the saved GitHub
//   secrets to /api/keys, which keeps them in a PRIVATE Vercel Blob store connected only to this project.
// - Only Ram gets answers. Sign-in (Dec 18, Ram picked "Telegram method"): /api/login sends a 6-digit code to Ram's
//   Telegram chat with his pipeline bot; the right code earns a signed DIYAN session token (dy1.…). The old Supabase
//   sign-in is kept as a fallback but its project no longer resolves.
"use strict";
const crypto = require("crypto");

const OWNER = "c3560a80cac8f3dcc972519ce05a9c87e6ca0fed7bc887f334ecdd379c86e81a"; // sha256 of the owner's e-mail, not the address
const SB_URL = "https://ukxkjxucbpmcecomtmme.supabase.co";
const SB_KEY = "sb_publishable_Km5-GTukDS2DvP-Rc4T1tw_FioaoIoH";                   // public by design (same as the app)
const ORIGIN = "https://diyan-ai.vercel.app";
const KEYS_PATH = "brain/keys.json";
const PROVIDERS = { GROQ_API_KEY: 1, GEMINI_API_KEY: 1, NVIDIA_NIM_API_KEY: 1, CEREBRAS_API_KEY: 1 };
// Other secrets the brain may hold, each with the shape it must have.
const EXTRA = { TELEGRAM_BOT_TOKEN: /^\d{5,15}:[A-Za-z0-9_-]{30,60}$/, TELEGRAM_CHAT_ID: /^-?\d{3,20}$/,
  // DIYAN's Google Drive sign-in (Ram, Dec 18: Drive "so I can acess it from anywhere"), made from DIYAN's Connect Google Drive button (or the laptop .bat).
  DIYAN_DRIVE_CLIENT_ID: /^[0-9]{6,20}-[a-z0-9]{10,64}\.apps\.googleusercontent\.com$/,
  DIYAN_DRIVE_CLIENT_SECRET: /^[A-Za-z0-9_-]{16,80}$/, DIYAN_DRIVE_REFRESH_TOKEN: /^1\/\/[A-Za-z0-9_-]{20,400}$/,
  // Dec 18 ("Why depend on laptop"): the app id may come from the pipeline's client_secret.json; its type sets the return page.
  DIYAN_DRIVE_CLIENT_TYPE: /^(installed|web)$/,
  // optional: a YouTube Data API key makes "play <song>" search YouTube directly (else Gemini + Google Search finds it)
  DIYAN_YT_API_KEY: /^AIza[0-9A-Za-z_-]{30,45}$/,
  // Dec 18 (Ram stuck at the copy-the-address step twice): DIYAN's own Google "web" app, added once from the Account sheet,
  // so Allow returns straight to DIYAN. Kept apart from the pipeline's app (the daily keys job would overwrite it otherwise),
  // and the refresh token remembers which app made it.
  DIYAN_WEB_CLIENT_ID: /^[0-9]{6,20}-[a-z0-9]{10,64}\.apps\.googleusercontent\.com$/, DIYAN_WEB_CLIENT_SECRET: /^[A-Za-z0-9_-]{16,80}$/,
  DIYAN_DRIVE_TOKEN_KIND: /^(installed|web)$/ };

function cors(req, res) {
  const o = req.headers.origin;
  if (o === ORIGIN || (o && /^https:\/\/diyan-ai-[a-z0-9-]+\.vercel\.app$/.test(o))) {
    res.setHeader("Access-Control-Allow-Origin", o);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
  if (req.method === "OPTIONS") { res.statusCode = 204; res.end(); return true; }
  return false;
}

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}

// ── keys (private Blob) ──────────────────────────────────────────────────────
let keyCache = { until: 0, keys: {} };
async function getKeys(fresh) {
  if (!fresh && keyCache.until > Date.now()) return keyCache.keys;
  let keys = {};
  try {
    const { get } = require("@vercel/blob");
    const r = await get(KEYS_PATH, { access: "private", useCache: false });
    if (r && r.stream) keys = JSON.parse(await new Response(r.stream).text());
  } catch (e) { keys = {}; }
  keyCache = { until: Date.now() + 5 * 60 * 1000, keys };
  return keys;
}
async function saveKeys(incoming) {
  const { put } = require("@vercel/blob");
  const keys = Object.assign({}, await getKeys(true).catch(() => ({})));   // fresh read, so nothing saved meanwhile is lost
  for (const [k, v] of Object.entries(incoming || {})) {
    if (typeof v !== "string") continue;
    if (PROVIDERS[k] && v.trim().length >= 10 && v.trim().length <= 400) keys[k] = v.trim();
    else if (EXTRA[k] && EXTRA[k].test(v.trim())) keys[k] = v.trim();
  }
  await put(KEYS_PATH, JSON.stringify(keys), { access: "private", allowOverwrite: true, addRandomSuffix: false,
                                              contentType: "application/json", cacheControlMaxAge: 60 });
  keyCache = { until: Date.now() + 5 * 60 * 1000, keys };
  return Object.keys(keys);
}

// ── GitHub Actions OIDC (proves the caller is Ram's own workflow) ────────────
const GH_ISS = "https://token.actions.githubusercontent.com";
const GH_AUD = "diyan-ai-keys";
const GH_REPO = "Finaixram/finaixram-youtube-pipeline";
const GH_WF = GH_REPO + "/.github/workflows/diyan_keys.yml@refs/heads/main";
let jwks = { until: 0, keys: [] };
const b64u = s => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
async function verifyGithub(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw new Error("bad token");
  const head = JSON.parse(b64u(parts[0]).toString()), claims = JSON.parse(b64u(parts[1]).toString());
  if (head.alg !== "RS256") throw new Error("alg");
  if (jwks.until < Date.now()) {
    const r = await fetch(GH_ISS + "/.well-known/jwks");
    jwks = { until: Date.now() + 3600e3, keys: (await r.json()).keys || [] };
  }
  const jwk = jwks.keys.find(k => k.kid === head.kid);
  if (!jwk) throw new Error("kid");
  const ok = crypto.verify("RSA-SHA256", Buffer.from(parts[0] + "." + parts[1]), crypto.createPublicKey({ key: jwk, format: "jwk" }), b64u(parts[2]));
  const now = Math.floor(Date.now() / 1000);
  if (!ok || claims.iss !== GH_ISS || claims.aud !== GH_AUD || claims.repository !== GH_REPO || claims.ref !== "refs/heads/main" ||
      claims.job_workflow_ref !== GH_WF || !(claims.exp > now) || !(claims.nbf === undefined || claims.nbf <= now + 60)) throw new Error("claims");
  return claims;
}

// ── signed DIYAN tokens (HMAC; the secret is derived from this project's private Blob token, never in git) ──
function secret() {
  const base = process.env.BLOB_READ_WRITE_TOKEN;
  if (!base) throw new Error("no server secret");
  return crypto.createHash("sha256").update("diyan-session-v1|" + base).digest();
}
const b64e = b => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const mac = data => b64e(crypto.createHmac("sha256", secret()).update(data).digest());
function sign(obj) { const body = b64e(JSON.stringify(obj)); return "dy1." + body + "." + mac(body); }
function unsign(tok) {
  const m = /^dy1\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(tok || ""));
  if (!m) return null;
  const want = Buffer.from(mac(m[1])), got = Buffer.from(m[2]);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  try { const o = JSON.parse(b64u(m[1]).toString()); return o.exp > Date.now() ? o : null; } catch { return null; }
}

// ── owner (Ram's DIYAN sign-in) ──────────────────────────────────────────────
const seen = new Map(), calls = [];
async function ownerOnly(req) {
  const auth = req.headers.authorization || "";
  if (!/^bearer /i.test(auth)) return [401, "sign in to DIYAN first"];
  const tok = auth.slice(7).trim(), th = crypto.createHash("sha256").update(tok).digest("hex"), now = Date.now();
  if (tok.startsWith("dy1.")) {
    const o = unsign(tok);
    if (!o || o.k !== "s" || o.sub !== "owner") return [401, "sign in to DIYAN again"];
  } else if (!(seen.get(th) > now)) {
    const r = await fetch(SB_URL + "/auth/v1/user", { headers: { apikey: SB_KEY, Authorization: "Bearer " + tok } });
    const email = r.ok ? String((await r.json()).email || "").trim().toLowerCase() : "";
    if (crypto.createHash("sha256").update(email).digest("hex") !== OWNER) return [403, "this DIYAN brain answers its owner only"];
    seen.set(th, now + 600e3);
  }
  while (calls.length && calls[0] < now - 60e3) calls.shift();
  if (calls.length >= 40) return [429, "slow down"];
  calls.push(now);
  return null;
}

module.exports = { cors, send, getKeys, saveKeys, verifyGithub, ownerOnly, sign, unsign, PROVIDERS };
