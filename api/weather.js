// GET /api/weather?lat=..&lon=..  or  ?q=City — live weather for DIYAN (Ram, Dec 18: DIYAN made up a forecast).
// Open-Meteo first (free, no key), wttr.in if Open-Meteo is busy. No keys, nothing stored; answers only DIYAN's own pages.
"use strict";
const { cors, send } = require("./_brain");
const WMO = { 0: "clear sky", 1: "mainly clear", 2: "partly cloudy", 3: "overcast", 45: "fog", 48: "fog", 51: "light drizzle", 53: "drizzle", 55: "heavy drizzle",
  61: "light rain", 63: "rain", 65: "heavy rain", 80: "light rain showers", 81: "rain showers", 82: "heavy rain showers", 95: "thunderstorm", 96: "thunderstorm with hail", 99: "thunderstorm with hail" };
const cache = new Map();
async function openMeteo(lat, lon, q) {
  let name = "";
  if (q) {
    const g = await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=" + encodeURIComponent(q))).json();
    if (!g.results || !g.results[0]) throw new Error("place not found");
    ({ latitude: lat, longitude: lon } = g.results[0]); name = g.results[0].name + (g.results[0].admin1 ? ", " + g.results[0].admin1 : "");
  }
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto&forecast_days=3` +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max");
  const w = await r.json(); if (!r.ok || w.error) throw new Error("open-meteo busy");
  const c = w.current, d = w.daily;
  return { source: "Open-Meteo", place: name, time: c.time.replace("T", " "), now: { t: c.temperature_2m, feels: c.apparent_temperature, desc: WMO[c.weather_code] || "mixed", hum: c.relative_humidity_2m, wind: c.wind_speed_10m },
    days: d.time.map((t, i) => ({ date: t, desc: WMO[d.weather_code[i]] || "mixed", max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], rain: d.precipitation_probability_max[i] })) };
}
async function wttr(lat, lon, q) {
  const r = await fetch("https://wttr.in/" + encodeURIComponent(q || `${lat},${lon}`) + "?format=j1", { headers: { "User-Agent": "diyan-weather" } });
  const w = await r.json(); if (!r.ok || !w.current_condition) throw new Error("wttr busy");
  const c = w.current_condition[0], a = (w.nearest_area || [])[0];
  return { source: "wttr.in", place: a ? a.areaName[0].value + ", " + a.region[0].value : (q || ""), time: c.observation_time + " UTC",
    now: { t: +c.temp_C, feels: +c.FeelsLikeC, desc: c.weatherDesc[0].value.trim().toLowerCase(), hum: +c.humidity, wind: +c.windspeedKmph },
    days: w.weather.map(d => ({ date: d.date, desc: (d.hourly[4] || d.hourly[0]).weatherDesc[0].value.trim().toLowerCase(), max: +d.maxtempC, min: +d.mintempC,
      rain: Math.max(...d.hourly.map(h => +h.chanceofrain)) })) };
}
module.exports = async (req, res) => {
  if (cors(req, res)) return;
  const u = new URL(req.url, "http://x"), lat = parseFloat(u.searchParams.get("lat")), lon = parseFloat(u.searchParams.get("lon"));
  const q = (u.searchParams.get("q") || "").replace(/[^\p{L}\p{N} ,.'-]/gu, "").slice(0, 60).trim();
  const ok = (isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) || q.length >= 2;
  if (!ok) return send(res, 400, { error: "give lat & lon, or q" });
  const key = q ? "q:" + q.toLowerCase() : `${lat.toFixed(2)},${lon.toFixed(2)}`, hit = cache.get(key);
  if (hit && hit.until > Date.now()) return send(res, 200, hit.data);
  let data = null, why = "";
  for (const fn of [openMeteo, wttr]) { try { data = await fn(lat, lon, q); break; } catch (e) { why = e.message; } }
  if (!data) return send(res, 502, { error: "weather unavailable", why });
  cache.set(key, { until: Date.now() + 10 * 60e3, data });
  return send(res, 200, data);
};
