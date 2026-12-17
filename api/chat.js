// POST /api/chat — DIYAN brain: streams an answer from the first free provider that isn't resting.
// Body {messages:[{role,content}], live?:bool}. Reply: text/event-stream of {"t":...}, then {"done":true,"p":provider}
// or {"error":"BUSY"}. Same protocol the Hugging Face brain had, so the app code stays the same.
"use strict";
const { cors, send, getKeys, ownerOnly } = require("./_brain");

const OPENAI_LIKE = {
  groq: ["https://api.groq.com/openai/v1", "GROQ_API_KEY", [/llama-3\.3-70b/i, /gpt-oss-120b/i, /llama-4/i, /qwen/i, /70b/i]],
  cerebras: ["https://api.cerebras.ai/v1", "CEREBRAS_API_KEY", [/gpt-oss-120b/i, /llama-3\.3-70b/i, /qwen-3-235b/i, /llama/i]],
  nvidia: ["https://integrate.api.nvidia.com/v1", "NVIDIA_NIM_API_KEY", null],
};
const NVIDIA_MODELS = ["nvidia/nemotron-3.5-lightning-30b-a3b", "meta/llama-3.3-70b-instruct", "mistralai/mixtral-8x22b-instruct-v0.1"];
const GEM = "https://generativelanguage.googleapis.com/v1beta";
const restUntil = {}, modelCache = {};
const rest = (p, s) => { restUntil[p] = Date.now() + s * 1000; };
const resting = p => (restUntil[p] || 0) > Date.now();
function restFor(status, headers) {
  if (status === 401 || status === 403) return 6 * 3600;
  const ra = parseInt((headers && headers.get && headers.get("retry-after")) || "0", 10);
  if (ra > 0) return Math.max(20, Math.min(900, ra));
  return status === 429 ? 120 : 60;
}
class Down extends Error { constructor(status, headers) { super("down " + status); this.status = status; this.headers = headers; } }

async function models(p, key) {
  const c = modelCache[p];
  if (c && c[0] > Date.now()) return c[1];
  let out;
  if (p === "nvidia") out = NVIDIA_MODELS;
  else if (p === "gemini") {
    out = ["gemini-flash-latest", "gemini-flash-lite-latest"];
    try {
      const r = await fetch(GEM + "/models?pageSize=200", { headers: { "x-goog-api-key": key } });
      if (r.ok) {
        const names = ((await r.json()).models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent")).map(m => m.name.split("/").pop());
        out = [...new Set(out.concat(names.filter(n => /^gemini-[\d.]+-flash(-lite)?$/.test(n)).sort().reverse()))].slice(0, 5);
      }
    } catch (e) {}
  } else {
    const [base, , prefs] = OPENAI_LIKE[p];
    const r = await fetch(base + "/models", { headers: { Authorization: "Bearer " + key } });
    if (!r.ok) throw new Down(r.status, r.headers);
    const ids = ((await r.json()).data || []).map(m => m.id).filter(i => !/whisper|guard|tts|orpheus|playai|compound|embed|vision|audio/i.test(i));
    out = [];
    for (const w of prefs) for (const i of ids) if (w.test(i) && !out.includes(i)) out.push(i);
    out = out.slice(0, 3);
    if (!out.length) out = ids.slice(0, 1);
  }
  modelCache[p] = [Date.now() + 86400e3, out];
  return out;
}

async function openStream(p, key, messages, live) {
  let last = null;
  for (const m of await models(p, key)) {
    let r;
    if (p === "gemini") {
      const sys = messages[0] && messages[0].role === "system" ? messages[0].content : "";
      const contents = messages.filter(x => x.role !== "system").map(x => ({ role: x.role === "assistant" ? "model" : "user", parts: [{ text: x.content }] }));
      const body = { systemInstruction: { parts: [{ text: sys }] }, contents, generationConfig: { temperature: 0.7, maxOutputTokens: 700 } };
      if (live) body.tools = [{ google_search: {} }];
      r = await fetch(`${GEM}/models/${m}:streamGenerateContent?alt=sse`, { method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) { last = new Down(r.status, r.headers); if ([400, 404, 429, 500, 503].includes(r.status)) continue; throw last; }
      return [r, d => (((d.candidates || [{}])[0].content || {}).parts || []).map(x => x.text || "").join("")];
    }
    r = await fetch(OPENAI_LIKE[p][0] + "/chat/completions", { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ model: m, messages, stream: true, temperature: 0.7, max_tokens: 700 }) });
    if (!r.ok) { last = new Down(r.status, r.headers); if (r.status === 400 || r.status === 404) { delete modelCache[p]; continue; } throw last; }
    return [r, d => ((((d.choices || [{}])[0]) || {}).delta || {}).content || ""];
  }
  throw last || new Down(503, null);
}

module.exports = async (req, res) => {
  if (require("./_brain").cors(req, res)) return;
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  const no = await ownerOnly(req);
  if (no) return send(res, no[0], { error: no[1] });
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const messages = ((body && body.messages) || []).slice(-16).map(m => ({ role: ["system", "assistant"].includes(m.role) ? m.role : "user", content: String(m.content || "").slice(0, 6000) }));
  const live = !!(body && body.live);
  const keys = await getKeys();
  const keyOf = p => (keys[p === "gemini" ? "GEMINI_API_KEY" : OPENAI_LIKE[p][1]] || "").trim();
  let order = (live ? ["gemini", "groq", "cerebras", "nvidia"] : ["groq", "cerebras", "gemini", "nvidia"]).filter(keyOf);
  order = order.filter(p => !resting(p)).concat(order.filter(resting));

  res.statusCode = 200;
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  const out = o => res.write("data: " + JSON.stringify(o) + "\n\n");
  const tried = [];
  for (const p of order) {
    tried.push(p);
    let r, pick;
    try { [r, pick] = await openStream(p, keyOf(p), messages, live); }
    catch (e) { rest(p, e instanceof Down ? restFor(e.status, e.headers) : 60); continue; }
    let sent = false, buf = "";
    try {
      const reader = r.body.getReader(), dec = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          let t = ""; try { t = pick(JSON.parse(data)); } catch (e) {}
          if (t) { sent = true; out({ t }); }
        }
      }
    } catch (e) { rest(p, 60); }
    if (sent) { out({ done: true, p }); return res.end(); }
    rest(p, 60);
  }
  out({ error: "BUSY", tried });
  res.end();
};
