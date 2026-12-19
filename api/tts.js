// POST /api/tts {text, voice} -> { data: base64 PCM, mime }   (DIYAN 4.23; Ram: "selected voice not updated" - a lady voice
// played on devices without their own Gemini key). DIYAN's own voice (Puck, a happy little boy who says "Dhi-yaan") made on
// the server with the saved Gemini key, for the owner only, so every device sounds the same. No key is ever sent back.
"use strict";
const { cors, send, getKeys, ownerOnly } = require("./_brain");
const VOICES = ["Puck", "Fenrir", "Orus", "Charon", "Kore", "Aoede", "Leda", "Zephyr"];
const STYLE = "Speak as a happy, confident little boy about five years old: a natural boy's voice, bright and playful, " +
  "not squeaky, not a girl. The name Diyan is the Tamil name \u0BA4\u0BBF\u0BAF\u0BBE\u0BA9\u0BCD: say it 'Dhi-yaan', a soft 'dh' with a SHORT 'i' as in 'did', " +
  "then 'yaan'. Never 'Dee-yan', never 'Day-an'. Read: ";
let model = null;
async function ttsModel(key) {
  if (model) return model;
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } });
  if (!r.ok) throw Object.assign(new Error("models " + r.status), { code: 502 });
  const names = ((await r.json()).models || []).map(x => x.name.replace("models/", "")).filter(n => /tts/i.test(n));
  model = names.find(n => /flash/i.test(n)) || names[0]; if (!model) throw Object.assign(new Error("no voice model"), { code: 502 });
  return model;
}
module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  const no = await ownerOnly(req); if (no) return send(res, no[0], { error: no[1] });
  let body = req.body; if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const text = String((body && body.text) || "").slice(0, 1500).trim(); if (!text) return send(res, 400, { error: "no text" });
  const voice = VOICES.includes(body && body.voice) ? body.voice : "Puck";
  try {
    const key = String((await getKeys()).GEMINI_API_KEY || "").trim(); if (!key) return send(res, 503, { error: "no voice key" });
    let m = await ttsModel(key);
    const call = () => fetch("https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: STYLE + text }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
    let r = await call();
    if (r.status === 404) { model = null; m = await ttsModel(key); r = await call(); }
    if (!r.ok) return send(res, r.status === 429 ? 429 : 502, { error: "voice " + r.status });
    const d = await r.json(), parts = (((d.candidates || [])[0] || {}).content || {}).parts || [];
    const a = parts.find(p => p.inlineData && /audio/.test(p.inlineData.mimeType || ""));
    if (!a) return send(res, 502, { error: "no audio" });
    return send(res, 200, { data: a.inlineData.data, mime: a.inlineData.mimeType });
  } catch (e) { return send(res, e.code || 500, { error: String(e.message || e) }); }
};
