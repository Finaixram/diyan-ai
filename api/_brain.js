// DIYAN brain helpers (Vercel Functions). Ram, 2026-12-18: "Move it to Vercel".
// - Keys are NOT in this repo and NOT typed by anyone: GitHub's own workflow (finaixram-youtube-pipeline,
//   .github/workflows/diyan_keys.yml) proves who it is with a GitHub OIDC token and sends the saved GitHub
//   secrets to /api/keys, which keeps them in a PRIVATE Vercel Blob store connected only to this project.
// - Only Ram's signed-in DIYAN account gets answers (Supabase token -> e-mail SHA-256 must match OWNER).
"use strict";
const crypto = require("crypto");

const OWNER = "c3560a80cac8f3dcc972519ce05a9c87e6ca0fed7bc887f334ecdd379c86e81a"; // sha256 of the owner's e-mail, not the address
const SB_URL = "https://ukxkjxucbpmcecomtmme.supabase.co";
const SB_KEY = "sb_publishable_Km5-GTukDS2DvP-Rc4T1tw_FioaoIoH";                   // public by design (same as the app)
const ORIGIN = "https://diyan-ai.vercel.app";
const KEYS_PATH = "brain/keys.json";
const PROVIDERS = { GROQ_API_KEY: 1, GEMINI_API_KEY: 1, NVIDIA_NIM_API_KEY: 1, CEREBRAS_API_KEY: 1 };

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
async function getKeys() {
  if (keyCache.until > Date.now()) return keyCache.keys;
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
  const keys = Object.assign({}, await getKeys().catch(() => ({})));
  for (const [k, v] of Object.entries(incoming || {})) {
    if (PROVIDERS[k] && typeof v === "string" && v.trim().length >= 10 && v.trim().length <= 400) keys[k] = v.trim();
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

// ── owner (Ram's DIYAN sign-in) ──────────────────────────────────────────────
const seen = new Map(), calls = [];
async function ownerOnly(req) {
  const auth = req.headers.authorization || "";
  if (!/^bearer /i.test(auth)) return [401, "sign in to DIYAN first"];
  const tok = auth.slice(7).trim(), th = crypto.createHash("sha256").update(tok).digest("hex"), now = Date.now();
  if (!(seen.get(th) > now)) {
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

module.exports = { cors, send, getKeys, saveKeys, verifyGithub, ownerOnly, PROVIDERS };
