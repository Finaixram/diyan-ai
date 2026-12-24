// PREVIEW ONLY (not in the app): stands in for the phone so DIYAN's screens can be looked at in a browser, with sample data.
(function () {
  if (window.DiyanApp) return;
  document.addEventListener("DOMContentLoaded", () => { document.body.classList.add("preview"); const f = document.querySelector(".face img"); if (f) f.src = "../avatar-hd.jpg"; });
  const now = Date.now() + 19800000, m = 60000;   // the preview browser runs on UTC: show India time
  const S = n => "content://media/external/images/media/" + n, V = n => "content://media/external/video/media/" + n;
  const jobs = [
    { id: "a1", app: "whatsapp", title: "WhatsApp to Usha", who: "Usha", text: "hi", at: now - 6 * m, state: "done", note: "Confirmed on WhatsApp's own screen: Delivered",
      steps: [{ t: "Opened the chat with Usha" }, { t: "Typed the message" }, { t: "Pressed Send" }, { t: "WhatsApp shows \"Delivered\"" }],
      replies: [{ t: "Hi! Coming home by 7", at: now - 5 * m }] },
    { id: "a2", app: "screenshot", title: "Screenshot", who: "", text: "", at: now - 4 * m, state: "done", uri: S(101), note: "Saved in Screenshots. Open it here to view, edit or share.",
      steps: [{ t: "Pressed Android's screenshot" }] },
    { id: "a3", app: "whatsapp", title: "WhatsApp to Ravi", who: "Ravi", text: "On my way", at: now - 3 * m, state: "unsure", note: "DIYAN pressed Send but couldn't see WhatsApp's tick. Check the chat.",
      steps: [{ t: "Opened the chat with Ravi" }, { t: "Typed the message" }, { t: "Pressed Send" }] },
    { id: "a4", app: "alarm", title: "Alarm 5:00 AM", who: "", text: "", at: now - 2 * m, state: "asked", note: "Handed to the Clock app", steps: [] },
    { id: "a5", app: "lock", title: "Lock the phone", who: "", text: "", at: now - 1 * m, state: "done", note: "Phone locked. Unlock it as usual, with your fingerprint or your phone's PIN.", steps: [] },
  ].reverse();
  const shots = [101, 102, 103].map((n, i) => ({ uri: S(n), name: "Screenshot_2026122" + i + ".png", folder: "Screenshots", at: now - i * 3600000 }));
  const vids = [1, 2, 3].map(n => ({ uri: V(200 + n), name: "VID_20261108_19" + n + "0.mp4", folder: "Camera", at: new Date("2026-11-08T19:0" + n + ":00").getTime(), ms: [42000, 75000, 8000][n - 1] }));
  const apps = [["com.sec.android.gallery3d", "Gallery"], ["com.whatsapp", "WhatsApp"], ["com.instagram.android", "Instagram"], ["com.google.android.gm", "Gmail"],
    ["com.google.android.youtube", "YouTube"], ["com.phonepe.app", "PhonePe"], ["com.android.chrome", "Chrome"], ["com.google.android.apps.photos", "Photos"]];
  const COL = { Gallery: "#f472b6", WhatsApp: "#25d366", Instagram: "#e1306c", Gmail: "#ea4335", YouTube: "#ff0000", PhonePe: "#5f259f", Chrome: "#4285f4", Photos: "#fbbc05" };
  window.PREVIEW_ICON = p => { const n = (apps.find(a => a[0] === p) || [p, "?"])[1];
    return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect rx="24" width="96" height="96" fill="${COL[n] || "#64748b"}"/><text x="48" y="64" font-size="48" font-family="sans-serif" font-weight="700" fill="#fff" text-anchor="middle">${n[0]}</text></svg>`); };
  window.PREVIEW_MEDIA = (u, kind) => { const n = +u.split("/").pop();
    if (u.includes("/images/")) return "s/shot" + (n - 100) + ".png";
    return kind === "thumb" ? "s/v" + (n - 200) + ".jpg" : "../loop.webm"; };
  let lockOn = true, lockApps = ["com.sec.android.gallery3d", "com.whatsapp"];
  window.DiyanApp = {
    jobs: () => JSON.stringify(jobs), settings: () => JSON.stringify({ notif: true, media: true, helper: true, android: 28, readAloud: false, lockOn, lockApps, hasPin: true, phoneLock: true }),
    shots: () => JSON.stringify(shots), videos: (q, f, t) => JSON.stringify(vids), lockableApps: () => JSON.stringify(apps.map(a => ({ p: a[0], n: a[1] }))),
    reply() {}, listen() {}, setReadAloud() {}, openNotifAccess() {}, openHelper() {}, askMedia() {}, takeShot() {}, saveCopy: () => "content://media/external/images/media/999",
    share() {}, openInGallery() {}, lockNow() {}, setLock: (on, a) => { lockOn = on; lockApps = JSON.parse(a); return "ok"; }, setPin: () => "ok", confirmPhone() {}, hideApps() {}, close() {}
  };
})();
