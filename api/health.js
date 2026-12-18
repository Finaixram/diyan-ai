// GET /api/health — which providers have a key (names only) and whether the owner check is set. No keys shown.
"use strict";
const { cors, send, getKeys, PROVIDERS } = require("./_brain");
module.exports = async (req, res) => {
  if (cors(req, res)) return;
  const keys = await getKeys().catch(() => ({}));
  send(res, 200, { ok: true, brain: "vercel", telegram_signin: !!(keys.TELEGRAM_BOT_TOKEN && keys.TELEGRAM_CHAT_ID), drive: !!keys.DIYAN_DRIVE_REFRESH_TOKEN, providers: Object.keys(keys).filter(k => PROVIDERS[k]).map(k => k.replace("_API_KEY", "").toLowerCase()) });
};
