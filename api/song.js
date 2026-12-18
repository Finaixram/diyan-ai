// /api/song?q=... — find a song to play inside DIYAN (Ram, Dec 18: "When I ask diyan to play some Tamil song it is again given
// open link option to YouTube", "Implement both drive and free library and fm"). Owner only.
//   youtube: video ids for YouTube's own embedded player (no download). With a YouTube Data API key (DIYAN_YT_API_KEY) it uses
//            YouTube search; otherwise Gemini with Google Search finds the video and each id is checked with YouTube's oEmbed,
//            which also drops videos whose owners block embedding.
//   archive: free, legal recordings from the Internet Archive (direct audio files), for the free library.
// GET -> { ok, youtube: [{id, title, by}], archive: [{title, by, url}] }
"use strict";
const { cors, send, getKeys, ownerOnly } = require("./_brain");
const GEM = "https://generativelanguage.googleapis.com/v1beta";
const ID = /^[A-Za-z0-9_-]{11}$/;
const cache = new Map();

async function oembed(id) {
  try {
    const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id), { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null; const j = await r.json(); return { id, title: j.title || "", by: j.author_name || "" };
  } catch (e) { return null; }
}
async function ytApi(key, q) {
  const r = await fetch("https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=6&q=" + encodeURIComponent(q) + "&key=" + key);
  if (!r.ok) throw new Error("yt " + r.status);
  return ((await r.json()).items || []).map(i => ({ id: i.id.videoId, title: i.snippet.title, by: i.snippet.channelTitle }));
}
async function ytGemini(key, q) {
  const prompt = `Use Google Search to find YouTube videos for this music request: "${q}". Prefer the official song video or official audio ` +
    `(label or artist channel), then popular full-song uploads. Answer ONLY with a JSON array of up to 6 objects {"id": "<11-character YouTube video id>", "title": "..."} ` +
    `taken from real youtube.com/watch links you found. No other text.`;
  for (const model of ["gemini-flash-latest", "gemini-flash-lite-latest"]) {
    const r = await fetch(`${GEM}/models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], tools: [{ google_search: {} }], generationConfig: { temperature: 0 } }), signal: AbortSignal.timeout(20000) });
    if (!r.ok) continue;
    const d = await r.json();
    const text = (((d.candidates || [])[0] || {}).content || {}).parts?.map(p => p.text || "").join("") || "";
    const ids = [...new Set((text.match(/[A-Za-z0-9_-]{11}/g) || []).filter(s => ID.test(s) && /[0-9_-]|[A-Z].*[a-z]|[a-z].*[A-Z]/.test(s)))].slice(0, 8);
    const ok = (await Promise.all(ids.map(oembed))).filter(Boolean);
    if (ok.length) return ok;
  }
  return [];
}
async function ytGroq(key, q) {        // Groq's web-search model, when Gemini is out of free quota
  const prompt = `Search the web for YouTube videos of this song request: "${q}". Prefer the official video or official audio. ` +
    `Reply ONLY with a JSON array of up to 6 objects {"id": "<11-character YouTube video id from a real youtube.com/watch?v= link>", "title": "..."}.`;
  for (const model of ["openai/gpt-oss-20b"]) {          // has Groq's free browser search; slow (about 30 s), so only the last resort
    try {
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({ model, tools: [{ type: "browser_search" }], tool_choice: "required", messages: [{ role: "user", content: prompt }] }), signal: AbortSignal.timeout(50000) });
      if (!r.ok) continue;
      const d = await r.json(); const m = (d.choices || [])[0] || {};
      const text = JSON.stringify({ c: (m.message || {}).content || "" });   // the answer only (its notes mention other videos)
      const ids = [...new Set([...text.matchAll(/(?:v=|youtu\.be\\?\/|id\\?"\s*:\s*\\?")([A-Za-z0-9_-]{11})/g)].map(x => x[1]))].slice(0, 8);
      const ok = (await Promise.all(ids.map(oembed))).filter(Boolean);
      if (ok.length) return ok;
    } catch (e) {}
  }
  return [];
}
async function archive(q) {
  const s = `(${q}) AND mediatype:audio AND -collection:podcasts`;
  const r = await fetch("https://archive.org/advancedsearch.php?rows=6&output=json&fl[]=identifier&fl[]=title&fl[]=creator&sort[]=downloads+desc&q=" + encodeURIComponent(s), { signal: AbortSignal.timeout(6000) });
  if (!r.ok) return [];
  const docs = ((await r.json()).response || {}).docs || [];
  const out = await Promise.all(docs.slice(0, 5).map(async d => {
    try {
      const m = await (await fetch("https://archive.org/metadata/" + d.identifier + "/files", { signal: AbortSignal.timeout(5000) })).json();
      const f = (m.result || []).find(x => /\.mp3$/i.test(x.name) && /mp3/i.test(x.format || "")) || (m.result || []).find(x => /\.(mp3|ogg)$/i.test(x.name));
      return f ? { title: [].concat(d.title || f.name)[0], by: [].concat(d.creator || "")[0], url: `https://archive.org/download/${d.identifier}/${encodeURIComponent(f.name)}` } : null;
    } catch (e) { return null; }
  }));
  return out.filter(Boolean);
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  const no = await ownerOnly(req);
  if (no) return send(res, no[0], { error: no[1] });
  const q = String((req.query && req.query.q) || "").trim().slice(0, 120);
  const want = String((req.query && req.query.src) || "youtube,archive");
  if (!q) return send(res, 400, { error: "say what to play" });
  const ck = want + "|" + q.toLowerCase();
  if (cache.has(ck)) return send(res, 200, cache.get(ck));
  const keys = await getKeys().catch(() => ({}));
  const yt = !want.includes("youtube") ? Promise.resolve([]) :
    (keys.DIYAN_YT_API_KEY ? ytApi(keys.DIYAN_YT_API_KEY, q).catch(() => []) : Promise.resolve([]))
      .then(l => l.length || !keys.GEMINI_API_KEY ? l : ytGemini(keys.GEMINI_API_KEY, q).catch(() => []))
      .then(l => l.length || !keys.GROQ_API_KEY ? l : ytGroq(keys.GROQ_API_KEY, q).catch(() => []));
  const ar = want.includes("archive") ? archive(q).catch(() => []) : Promise.resolve([]);
  const out = { ok: true, youtube: await yt, archive: await ar };
  if (out.youtube.length || out.archive.length) { cache.set(ck, out); if (cache.size > 200) cache.delete(cache.keys().next().value); }
  send(res, 200, out);
};
