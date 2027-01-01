// DIYAN 4.21 boot (Ram, Dec 20: "Booting animation look old class make futuristic diyan avatar need to come what inside
// same video"). One pure drawing function, so the same code runs in the app and in the offline sample render:
//   DiyanBoot.draw(ctx, W, H, t, face, k)  t = ms since start, face = the live avatar video (or a frame of it), k = pixel scale
// Beats (T = 3600 ms): ignition point + anamorphic flare -> energy particles spiral in, HUD rings draw on -> a scan beam
// builds DIYAN's live video as a cyan hologram -> it turns solid with an RGB-split settle, shockwave and bloom -> the
// plasma ring locks, the name decodes -> fade into the app, where the very same video carries on.
(function (root) {
  const T = 3600;
  const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, seg = (t, a, b) => cl((t - a) / (b - a));
  const eo = x => 1 - Math.pow(1 - cl(x), 3), ei = x => cl(x) * cl(x);
  function rng(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  const R0 = rng(7), PARTS = Array.from({ length: 520 }, () => ({ a: R0() * 6.283, d: 0.9 + R0() * 1.4, sp: 0.7 + R0() * 0.9, s: 0.5 + R0() * 1.8,
    h: R0() < 0.72 ? 190 : R0() < 0.6 ? 268 : 42, delay: R0() * 600, tw: R0() * 6.28 }));
  const R1 = rng(42), SHARDS = Array.from({ length: 46 }, () => ({ a: R1() * 6.283, r: 1.05 + R1() * 0.9, w: 0.02 + R1() * 0.08, l: 0.04 + R1() * 0.16, sp: (R1() - 0.5) * 0.9 }));
  const GL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@%&", NAME = "DIYAN";
  const LINES = ["NEURAL CORE", "VOICE MATRIX", "LANG HI EN TA ML AR", "AVATAR STREAM"];
  let off = null, tint = null, mk = null;
  function canv(w, h) { if (mk) return mk(w, h); const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  // 4.44 (Ram: "need more free from hang", "And opening also"): soft light is drawn as wide faint lines, not as a blur, and the particles go out in a few
  // bundles. lite = the page itself shows the night sky and the dark edge
  const SOFT = [[2, .14], [1.5, .18], [1, .29], [.5, .27]];   // a blur of r, in four steps: how wide each line is and what it adds
  function glow(c, col, w, r, path) { const a = c.globalAlpha, p = Math.min(1, w / r / 1.25); c.strokeStyle = col; for (const [z, q] of SOFT) { c.globalAlpha = a * q * p; c.lineWidth = w + r * z; path(); } c.globalAlpha = a; c.lineWidth = w; path(); }
  function draw(c, W, H, t, face, k, lite) {
    k = k || 1; const cx = W / 2, cy = H * 0.44, R = Math.min(W, H) * 0.24, now = t;
    // background: deep space with a faint perspective grid
    c.save(); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    const bg = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75);
    bg.addColorStop(0, "#071a33"); bg.addColorStop(0.45, "#030b1a"); bg.addColorStop(1, "#010207");
    if (lite) c.clearRect(0, 0, W, H); else { c.fillStyle = bg; c.fillRect(0, 0, W, H); }
    const gA = seg(t, 250, 1100) * (1 - seg(t, 3300, 3600)) * 0.55;
    if (gA > 0) { c.strokeStyle = `rgba(34,211,238,${0.22 * gA})`; c.lineWidth = 1 * k; const hz = cy + R * 1.25, sc = (t * 0.00006) % 1;
      for (let i = 0; i < 14; i++) { const z = (i + sc) / 14, y = hz + (H - hz) * z * z; c.globalAlpha = z; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      c.globalAlpha = 1; for (let i = -12; i <= 12; i++) { c.beginPath(); c.moveTo(cx + i * 8 * k, hz); c.lineTo(cx + i * W * 0.12, H); c.stroke(); } }

    // 1. ignition: a white-cyan point and an anamorphic flare
    const ig = seg(t, 0, 380) * (1 - seg(t, 1500, 2100));
    if (ig > 0) { c.globalCompositeOperation = "lighter";
      const fw = W * 0.5 * eo(seg(t, 60, 700)), g = c.createLinearGradient(cx - fw, 0, cx + fw, 0);
      g.addColorStop(0, "rgba(34,211,238,0)"); g.addColorStop(0.5, `rgba(200,250,255,${0.9 * ig})`); g.addColorStop(1, "rgba(34,211,238,0)");
      c.fillStyle = g; c.fillRect(cx - fw, cy - 1.6 * k, fw * 2, 3.2 * k);
      const rg = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.5); rg.addColorStop(0, `rgba(255,255,255,${ig})`); rg.addColorStop(0.15, `rgba(120,230,255,${0.6 * ig})`); rg.addColorStop(1, "rgba(34,211,238,0)");
      c.fillStyle = rg; c.beginPath(); c.arc(cx, cy, R * 0.5, 0, 7); c.fill(); }

    // 2. energy particles spiral in from the edges onto the ring
    c.globalCompositeOperation = "lighter";
    const pA = 1 - seg(t, 2300, 3000);
    if (pA > 0 && t > 150) { const B = {};   // one bundle for each colour and step of brightness
      for (const p of PARTS) {
        const q = eo(seg(t, 150 + p.delay, 1500 + p.delay));
        const rr = R * (p.d * 2.2 * (1 - q) + 1.02 * q), a = p.a + (1 - q) * 2.4 * p.sp + t * 0.0004 * p.sp;
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.98, al = pA * (0.35 + 0.65 * Math.abs(Math.sin(p.tw + t * 0.006))) * cl(q * 4);
        if (al < 0.02 || x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; const n = Math.ceil(al * 6), b = B[p.h * 10 + n] || (B[p.h * 10 + n] = { h: p.h, a: n / 6, dots: [], tails: [] });
        b.dots.push(x, y, p.s * k * (1 + (1 - q) * 0.8));
        if (q < 0.97) b.tails.push(x, y, cx + Math.cos(a - 0.12 * p.sp) * (rr + R * 0.12), cy + Math.sin(a - 0.12 * p.sp) * (rr + R * 0.12));
      }
      for (const b of Object.values(B)) { const col = `hsla(${b.h},100%,${b.h === 42 ? 62 : 70}%,`;
        c.fillStyle = col + b.a + ")"; c.beginPath(); for (let i = 0; i < b.dots.length; i += 3) { c.moveTo(b.dots[i] + b.dots[i + 2], b.dots[i + 1]); c.arc(b.dots[i], b.dots[i + 1], b.dots[i + 2], 0, 7); } c.fill();
        if (b.tails.length) { c.strokeStyle = col + b.a * 0.35 + ")"; c.lineWidth = 1.1 * k; c.beginPath(); for (let i = 0; i < b.tails.length; i += 4) { c.moveTo(b.tails[i], b.tails[i + 1]); c.lineTo(b.tails[i + 2], b.tails[i + 3]); } c.stroke(); } }
    }

    // 3. HUD: segmented rings draw on and rotate, ticks, orbiting shards
    const hu = eo(seg(t, 450, 1500)) * (1 - seg(t, 3350, 3600));
    if (hu > 0) {
      c.lineCap = "round";
      const rings = [[1.12, 1.6, 0.00035, 42, 0.8], [1.28, 1.0, -0.00022, 190, 0.55], [1.46, 0.6, 0.00014, 190, 0.4], [1.62, 0.35, -0.0001, 268, 0.35]];
      for (const [rr, lw, sp, h, al] of rings) { const n = 6, a0 = t * sp; glow(c, `hsla(${h},100%,68%,${al * hu})`, lw * 2 * k, 10 * k, () => { c.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + i * 6.283 / n; c.moveTo(cx + Math.cos(a) * R * rr, cy + Math.sin(a) * R * rr); c.arc(cx, cy, R * rr, a, a + (6.283 / n) * 0.72 * hu); } c.stroke(); }); }
      c.strokeStyle = `rgba(103,232,249,${0.5 * hu})`; c.lineWidth = 1 * k;
      c.beginPath(); for (let i = 0; i < 72; i++) { if (i / 72 > hu) break; const a = i * 6.283 / 72 - t * 0.00005, r1 = R * 1.36, r2 = r1 + (i % 6 ? 4 : 10) * k;
        c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); } c.stroke();
      c.strokeStyle = `rgba(150,240,255,${0.45 * hu})`; c.lineWidth = 1.2 * k; c.beginPath(); for (const s of SHARDS) { const a = s.a + t * 0.0003 * s.sp, rr = R * (s.r + 0.05 * Math.sin(t * 0.002 + s.a));
        c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); c.arc(cx, cy, rr, a, a + s.l); } c.stroke();
      // brackets
      const bA = hu, bs = R * 1.85, bl = R * 0.22; c.strokeStyle = `rgba(245,185,66,${0.75 * bA})`; c.lineWidth = 2 * k;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = cx + sx * bs, y = cy + sy * bs * 0.82; c.beginPath(); c.moveTo(x, y - sy * bl); c.lineTo(x, y); c.lineTo(x - sx * bl, y); c.stroke(); }
      // side data readouts
      c.globalCompositeOperation = "source-over"; c.font = `600 ${Math.max(9, 10.5 * k)}px ui-monospace,Menlo,monospace`; c.textAlign = "left";
      LINES.forEach((L, i) => { const a = seg(t, 700 + i * 260, 1100 + i * 260) * (1 - seg(t, 3350, 3600)); if (a <= 0) return;
        const done = t > 1500 + i * 330, txt = "> " + L + " " + ".".repeat(Math.max(2, 14 - L.length)) + (done ? " OK" : " " + GL[(t / 40 + i * 5 | 0) % GL.length]);
        c.fillStyle = done ? `rgba(110,255,190,${a})` : `rgba(103,232,249,${a})`; const tx = W < H ? 14 * k : Math.max(14 * k, cx - R * 3.6), ty = W < H ? H * 0.07 : cy - R * 0.9; c.fillText(txt, tx, ty + i * 16 * k); });
      c.globalCompositeOperation = "lighter";
    }

    // 4. the avatar: hologram built by a scan beam, then solid with an RGB-split settle
    const fA = seg(t, 900, 1150);
    if (face && fA > 0) {
      const S = Math.round(R * 2), x0 = cx - R, y0 = cy - R;
      if (!off || off.width !== S) { off = canv(S, S); tint = canv(S, S); }
      const o = off.getContext("2d"), q = tint.getContext("2d");
      // plate behind the face
      c.globalCompositeOperation = "source-over";
      const pl = c.createRadialGradient(cx, cy - R * 0.1, 0, cx, cy, R); pl.addColorStop(0, `rgba(18,58,102,${fA})`); pl.addColorStop(1, `rgba(4,14,32,${fA})`);
      c.fillStyle = pl; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
      o.clearRect(0, 0, S, S); o.save(); o.beginPath(); o.arc(S / 2, S / 2, S / 2, 0, 7); o.clip(); o.drawImage(face, 0, 0, S, S); o.restore();
      const beam = eo(seg(t, 1000, 2150)), by = S * (beam * 1.08 - 0.04);       // scan beam position
      const solid = seg(t, 2050, 2550);                                      // hologram -> real
      // hologram layer (cyan, scanlines, flicker) everywhere the beam has passed
      q.clearRect(0, 0, S, S); q.globalCompositeOperation = "source-over"; q.drawImage(off, 0, 0);
      q.globalCompositeOperation = "color"; q.fillStyle = "#2ad8ff"; q.fillRect(0, 0, S, S); q.globalCompositeOperation = "screen"; q.fillStyle = "rgba(20,90,140,0.55)"; q.fillRect(0, 0, S, S); q.globalCompositeOperation = "destination-in"; q.drawImage(off, 0, 0);
      q.globalCompositeOperation = "destination-out"; q.fillStyle = "rgba(0,0,0,0.55)"; for (let y = (t / 30 | 0) % 3; y < S; y += 3 * Math.max(1, k)) q.fillRect(0, y, S, Math.max(1, k));
      q.fillStyle = "#000"; q.fillRect(0, Math.min(S, by), S, S);           // nothing below the beam yet
      const hAl = (1 - solid) * (0.75 + 0.25 * Math.sin(t * 0.05)) * fA;
      c.globalCompositeOperation = "lighter"; c.globalAlpha = hAl;
      // glitch: a few slices slip sideways while it forms
      const gl = (1 - solid) * seg(t, 1000, 1300);
      if (gl > 0.05) { const G = rng((t / 70 | 0) + 3); for (let i = 0; i < 7; i++) { const sy = G() * S, sh = (4 + G() * 16) * k, dx = (G() - 0.5) * 22 * k * gl; c.drawImage(tint, 0, sy, S, sh, x0 + dx, y0 + sy, S, sh); } }
      c.drawImage(tint, x0, y0); c.globalAlpha = 1;
      // the real face fades in over the hologram, with red/blue copies that slide into place
      if (solid > 0) {
        const sp = (1 - eo(solid)) * 9 * k;
        if (sp > 0.3) { c.globalCompositeOperation = "lighter";
          for (const [col, dx] of [["#ff2a4a", -sp], ["#2a7bff", sp]]) { q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, S, S); q.drawImage(off, 0, 0);
            q.globalCompositeOperation = "multiply"; q.fillStyle = col; q.fillRect(0, 0, S, S); q.globalCompositeOperation = "destination-in"; q.drawImage(off, 0, 0);
            c.globalAlpha = 0.55 * (1 - solid); c.drawImage(tint, x0 + dx, y0); } c.globalAlpha = 1; }
        c.globalCompositeOperation = "source-over"; c.globalAlpha = eo(solid); c.drawImage(off, x0, y0); c.globalAlpha = 1;
      }
      // the beam itself
      if (beam > 0 && beam < 1) { c.globalCompositeOperation = "lighter"; const yy = y0 + by, hw = Math.sqrt(Math.max(0, R * R - (yy - cy) * (yy - cy))) + 14 * k;
        const g = c.createLinearGradient(0, yy - 18 * k, 0, yy + 3 * k); g.addColorStop(0, "rgba(34,211,238,0)"); g.addColorStop(0.85, "rgba(120,240,255,.55)"); g.addColorStop(1, "rgba(255,255,255,.95)");
        c.fillStyle = g; c.fillRect(cx - hw, yy - 18 * k, hw * 2, 21 * k);
        c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(cx - hw - 30 * k, yy, hw * 2 + 60 * k, 1.5 * k); }
      // rim light around the circle
      c.globalCompositeOperation = "lighter"; glow(c, `rgba(34,211,238,${0.85 * fA})`, 2.5 * k, 24 * k, () => { c.beginPath(); c.arc(cx, cy, R + 2 * k, 0, 7); c.stroke(); });
    }

    // 5. lock-in: shockwave ring + bloom flash
    const sh = seg(t, 2420, 3150);
    if (sh > 0 && sh < 1) { c.globalCompositeOperation = "lighter"; const rr = R * (1 + eo(sh) * 2.6);
      c.strokeStyle = `rgba(160,240,255,${0.8 * (1 - sh)})`; c.lineWidth = (10 * (1 - sh) + 1) * k; c.beginPath(); c.arc(cx, cy, rr, 0, 7); c.stroke();
      c.strokeStyle = `rgba(124,58,237,${0.5 * (1 - sh)})`; c.lineWidth = 3 * k; c.beginPath(); c.arc(cx, cy, rr * 0.9, 0, 7); c.stroke(); }
    const fl = seg(t, 2380, 2480) * (1 - seg(t, 2480, 2900));
    if (fl > 0) { c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 2.4); g.addColorStop(0, `rgba(220,250,255,${0.55 * fl})`); g.addColorStop(1, "rgba(34,211,238,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H); const fw = W * 0.45; const lg = c.createLinearGradient(cx - fw, 0, cx + fw, 0);
      lg.addColorStop(0, "rgba(34,211,238,0)"); lg.addColorStop(0.5, `rgba(255,255,255,${fl})`); lg.addColorStop(1, "rgba(34,211,238,0)"); c.fillStyle = lg; c.fillRect(cx - fw, cy - 1.5 * k, fw * 2, 3 * k); }

    // 6. plasma halo breathing around the locked face
    const ha = seg(t, 2450, 2900) * (1 - seg(t, 3400, 3600));
    if (ha > 0) { c.globalCompositeOperation = "lighter"; for (let i = 0; i < 3; i++) { const rr = R * (1.06 + i * 0.05 + 0.012 * Math.sin(t * 0.004 + i));
      glow(c, `hsla(${[190, 268, 190][i]},100%,65%,${(0.5 - i * 0.12) * ha})`, (3 - i) * k, 18 * k, () => { c.beginPath(); c.arc(cx, cy, rr, 0, 7); c.stroke(); }); } }

    // 7. name decodes, then the status line
    const dn = seg(t, 2500, 3200) * (1 - seg(t, 3400, 3600));
    if (dn > 0) { c.globalCompositeOperation = "source-over"; const ny = cy + R * 1.95, fs = Math.round(Math.min(34 * k, W / 11));
      c.font = `800 ${fs}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`; c.textAlign = "center"; c.lineJoin = "round";
      const txt = NAME.split("").map((ch, i) => dn * 7 > i + 2 ? ch : GL[((t / 45) | 0) % GL.length + i * 7 >= GL.length ? ((t / 45 | 0) + i * 7) % GL.length : (t / 45 | 0) % GL.length]).join(" ");
      for (const [w, a] of [[30, .03], [22, .05], [14, .08], [7, .08]]) { c.strokeStyle = `rgba(34,211,238,${a * cl(dn * 3)})`; c.lineWidth = w * k; c.strokeText(txt, cx, ny); } c.fillStyle = `rgba(224,247,255,${cl(dn * 3)})`; c.fillText(txt, cx, ny);
      c.font = `600 ${Math.round(11 * k)}px ui-monospace,Menlo,monospace`; c.fillStyle = `rgba(103,232,249,${cl((dn - 0.5) * 3)})`;
      c.fillText("YOUR PERSONAL AI  ·  ONLINE", cx, ny + 22 * k); c.textAlign = "left"; }

    // vignette + final fade to the app
    c.globalCompositeOperation = "source-over";
    const vg = c.createRadialGradient(cx, cy, Math.min(W, H) * 0.35, cx, cy, Math.max(W, H) * 0.75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)");
    if (!lite) { c.fillStyle = vg; c.fillRect(0, 0, W, H); }
    c.restore();
  }
  // ── v2: nano-particle assembly + liquid-glass ripple (gold / violet) ──
  let smp = null, NP = null;
  const R2 = rng(99);
  function drawV2(c, W, H, t, face, k) {
    k = k || 1; const cx = W / 2, cy = H * 0.44, R = Math.min(W, H) * 0.24;
    c.save(); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    const bg = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.8); bg.addColorStop(0, "#1a0f2e"); bg.addColorStop(0.5, "#0a0716"); bg.addColorStop(1, "#020106");
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    // slow liquid caustics in the background
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) { const a = t / 2200 + i * 1.05, x = cx + Math.cos(a * 0.8 + i) * W * 0.32, y = cy + Math.sin(a + i * 2) * H * 0.22, rr = Math.max(W, H) * 0.28;
      const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, `hsla(${[275, 42, 300, 190, 260, 35][i]},90%,55%,${0.07 * seg(t, 0, 800)})`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    // nano particles: sampled from the live face, swirling in from a cloud and settling into the picture
    const N = 64;
    if (!NP) NP = Array.from({ length: N * N }, () => ({ a: R2() * 6.283, d: 1.4 + R2() * 2.6, s: R2(), z: 0.4 + R2() * 0.8 }));
    const asm = seg(t, 250, 2100), solid = seg(t, 1850, 2600);
    if (face) {
      if (!smp) smp = canv(N, N); const sc = smp.getContext("2d"); sc.clearRect(0, 0, N, N); sc.save(); sc.beginPath(); sc.arc(N / 2, N / 2, N / 2, 0, 7); sc.clip(); sc.drawImage(face, 0, 0, N, N); sc.restore();
      const px = sc.getImageData(0, 0, N, N).data, cell = (2 * R) / N;
      const pA = 1 - solid * 0.92;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const o = (j * N + i) * 4; if (px[o + 3] < 60) continue; const p = NP[j * N + i];
        const q = eo(cl((asm - p.s * 0.35) / 0.65)), sw = (1 - q);
        const hx = cx - R + (i + 0.5) * cell, hy = cy - R + (j + 0.5) * cell;
        const a = p.a + sw * 3.2 + t * 0.0006, sx = cx + Math.cos(a) * R * p.d, sy = cy + Math.sin(a) * R * p.d * 0.8;
        const x = sx + (hx - sx) * q, y = sy + (hy - sy) * q, sz = cell * (0.35 + 0.65 * q) * (q < 1 ? p.z : 1);
        const gold = sw * 0.8;
        c.fillStyle = `rgba(${Math.min(255, px[o] + 140 * gold)},${Math.min(255, px[o + 1] + 90 * gold)},${Math.min(255, px[o + 2] + 40 * gold)},${pA * (0.25 + 0.75 * cl(q * 3))})`;
        c.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      }
    }
    // liquid-glass ripple: the real face pours in, wobbling like water, while a glass lens ring passes over it
    if (face && solid > 0) {
      const S = Math.round(R * 2), x0 = cx - R, y0 = cy - R;
      if (!off || off.width !== S) { off = canv(S, S); tint = canv(S, S); }
      const o = off.getContext("2d"); o.clearRect(0, 0, S, S); o.save(); o.beginPath(); o.arc(S / 2, S / 2, S / 2, 0, 7); o.clip(); o.drawImage(face, 0, 0, S, S); o.restore();
      c.globalCompositeOperation = "source-over"; c.globalAlpha = eo(solid);
      const amp = (1 - eo(solid)) * 10 * k, st = Math.max(2, Math.round(3 * k));
      for (let y = 0; y < S; y += st) { const dx = Math.sin(y / (14 * k) + t / 90) * amp; c.drawImage(off, 0, y, S, st, x0 + dx, y0 + y, S, st); }
      c.globalAlpha = 1;
    }
    // glass lens sweep + gold rings
    const lens = seg(t, 1900, 2700);
    if (lens > 0 && lens < 1) { c.globalCompositeOperation = "lighter"; const lx = cx - R * 1.4 + lens * R * 2.8;
      const g = c.createLinearGradient(lx - R * 0.3, 0, lx + R * 0.3, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,240,210,.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip(); c.fillStyle = g; c.fillRect(lx - R * 0.3, cy - R, R * 0.6, R * 2); c.restore(); }
    const rg = eo(seg(t, 900, 2300)) * (1 - seg(t, 3400, 3600));
    if (rg > 0) { c.globalCompositeOperation = "lighter";
      for (const [rr, w, h, sp, n] of [[1.08, 3, 42, 0.0004, 1], [1.2, 1.4, 285, -0.0003, 5], [1.34, 1, 42, 0.0002, 8], [1.5, 0.8, 300, -0.00012, 3]]) {
        c.strokeStyle = `hsla(${h},95%,${h === 42 ? 62 : 68}%,${0.75 * rg})`; c.lineWidth = w * k * 1.5; c.shadowColor = `hsl(${h},100%,60%)`; c.shadowBlur = 16 * k;
        for (let i = 0; i < n; i++) { const a = t * sp + i * 6.283 / n; c.beginPath(); c.arc(cx, cy, R * rr, a, a + (n === 1 ? 6.283 * rg : (6.283 / n) * 0.6 * rg)); c.stroke(); } }
      c.shadowBlur = 0;
      // liquid droplets orbiting
      for (let i = 0; i < 18; i++) { const a = i * 0.349 + t * 0.0009 * (i % 2 ? 1 : -1), rr = R * (1.25 + 0.12 * Math.sin(t / 500 + i));
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, d = (2 + (i % 3)) * k;
        const g = c.createRadialGradient(x - d * 0.3, y - d * 0.3, 0, x, y, d * 2.2); g.addColorStop(0, `rgba(255,235,190,${0.9 * rg})`); g.addColorStop(1, "rgba(245,185,66,0)");
        c.fillStyle = g; c.beginPath(); c.arc(x, y, d * 2.2, 0, 7); c.fill(); } }
    // lock pulse
    const sh = seg(t, 2550, 3250);
    if (sh > 0 && sh < 1) { c.globalCompositeOperation = "lighter"; c.strokeStyle = `rgba(255,220,150,${0.8 * (1 - sh)})`; c.lineWidth = (8 * (1 - sh) + 1) * k; c.beginPath(); c.arc(cx, cy, R * (1 + eo(sh) * 2.4), 0, 7); c.stroke(); }
    if (face && solid > 0) { c.globalCompositeOperation = "lighter"; c.strokeStyle = `rgba(245,185,66,${0.9 * solid})`; c.lineWidth = 2.5 * k; c.shadowColor = "#f5b942"; c.shadowBlur = 22 * k; c.beginPath(); c.arc(cx, cy, R + 2 * k, 0, 7); c.stroke(); c.shadowBlur = 0; }
    nameV(c, W, H, t, k, cx, cy, R, "#f5b942", "rgba(255,240,215,", "rgba(245,200,120,");
    vign(c, W, H, cx, cy); c.restore();
  }

  // ── v3: portal / warp tunnel reveal (violet / cyan) ──
  const R3 = rng(5), ARCS = Array.from({ length: 9 }, () => ({ a: R3() * 6.283, l: 0.25 + R3() * 0.5 }));
  function drawV3(c, W, H, t, face, k) {
    k = k || 1; const cx = W / 2, cy = H * 0.44, R = Math.min(W, H) * 0.24;
    c.save(); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.fillStyle = "#020108"; c.fillRect(0, 0, W, H);
    // the portal: a vertical rift that tears open
    const op = eo(seg(t, 120, 900)), rw = W * 0.5 * op, rift = 1 - seg(t, 900, 1300);
    c.save(); c.beginPath(); c.rect(cx - rw, 0, rw * 2, H); c.clip();
    const bg = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7); bg.addColorStop(0, "#1b0b3a"); bg.addColorStop(0.5, "#0a0620"); bg.addColorStop(1, "#02010a");
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    // warp tunnel: rings rushing toward us, slowing as DIYAN arrives
    c.globalCompositeOperation = "lighter"; const warp = 1 - eo(seg(t, 1500, 2700)) * 0.85, ph = (t / 1000) * (2.6 * warp + 0.3);
    for (let i = 0; i < 26; i++) { const z = ((i / 26 - ph) % 1 + 1) % 1, zz = 0.06 + z * 0.94, rr = R * 0.35 / zz, al = (1 - z) * 0.75 * seg(t, 200, 700) * (1 - 0.85 * seg(t, 2450, 3300));
      if (rr > Math.max(W, H) * 1.2) continue; c.strokeStyle = `hsla(${265 - 80 * z},100%,${60 + 20 * (1 - z)}%,${al * (1 - zz * 0.3)})`; c.lineWidth = (0.6 + 2.6 * (1 - zz)) * k * (i % 3 ? 1 : 1.7);
      c.beginPath(); c.arc(cx, cy, rr, 0, 7); c.stroke(); }
    // speed streaks
    for (let i = 0; i < 70; i++) { const a = i * 2.39996, d = ((i * 0.137 + t / 1000 * (1.5 * warp + 0.2)) % 1), r1 = R * 0.3 + d * d * Math.max(W, H), r2 = r1 + (20 + 120 * d) * k * warp;
      c.strokeStyle = `rgba(${i % 4 ? "140,220,255" : "200,120,255"},${0.5 * d * seg(t, 300, 800) * (1 - seg(t, 2800, 3400))})`; c.lineWidth = 1.2 * k;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke(); }
    // holographic wire sphere around the face
    const sp = eo(seg(t, 1200, 2200)) * (1 - seg(t, 3300, 3600));
    if (sp > 0) { c.strokeStyle = `rgba(103,232,249,${0.45 * sp})`; c.lineWidth = 1.2 * k; const SR = R * 1.32, rot = t / 2600;
      for (let m = 0; m < 8; m++) { const a = rot + m * 0.3927, ex = Math.abs(Math.cos(a)) * SR; c.beginPath(); c.ellipse(cx, cy, Math.max(0.5, ex), SR, 0, 0, 7); c.stroke(); }
      for (let l = -3; l <= 3; l++) { const y = cy + l * SR / 4, ex = Math.sqrt(Math.max(0, SR * SR - (l * SR / 4) ** 2)); c.beginPath(); c.ellipse(cx, y, ex, ex * 0.18, 0, 0, 7); c.stroke(); } }
    // DIYAN flies out of the tunnel, with light trails behind him
    const fly = eo(seg(t, 1100, 2500));
    if (face && fly > 0) {
      const S = Math.round(R * 2); if (!off || off.width !== S) { off = canv(S, S); tint = canv(S, S); }
      const o = off.getContext("2d"); o.clearRect(0, 0, S, S); o.save(); o.beginPath(); o.arc(S / 2, S / 2, S / 2, 0, 7); o.clip(); o.drawImage(face, 0, 0, S, S); o.restore();
      const scl = 0.12 + 0.88 * fly;
      c.globalCompositeOperation = "lighter";
      for (let i = 4; i >= 1; i--) { const s2 = Math.max(0.05, scl - i * 0.07 * (1 - fly)); c.globalAlpha = 0.18 * (1 - fly) ; const d = S * s2; c.drawImage(off, cx - d / 2, cy - d / 2, d, d); }
      c.globalCompositeOperation = "source-over"; c.globalAlpha = cl(fly * 2.5); const d = S * scl;
      const pl = c.createRadialGradient(cx, cy, 0, cx, cy, d / 2); pl.addColorStop(0, "rgba(30,20,70,.9)"); pl.addColorStop(1, "rgba(6,4,20,.9)"); c.fillStyle = pl; c.beginPath(); c.arc(cx, cy, d / 2, 0, 7); c.fill();
      c.drawImage(off, cx - d / 2, cy - d / 2, d, d); c.globalAlpha = 1;
      c.globalCompositeOperation = "lighter"; c.strokeStyle = `rgba(190,130,255,${0.9 * fly})`; c.lineWidth = 2.5 * k; c.shadowColor = "#a855f7"; c.shadowBlur = 24 * k; c.beginPath(); c.arc(cx, cy, d / 2 + 2 * k, 0, 7); c.stroke(); c.shadowBlur = 0;
    }
    // electric arcs crackle round the ring as he locks in
    const el = seg(t, 2300, 2500) * (1 - seg(t, 3000, 3400));
    if (el > 0) { c.globalCompositeOperation = "lighter"; const G = rng((t / 50 | 0) + 11);
      for (const ar of ARCS) { if (G() < 0.35) continue; c.strokeStyle = `rgba(200,230,255,${0.85 * el})`; c.lineWidth = 1.5 * k; c.shadowColor = "#67e8f9"; c.shadowBlur = 12 * k; c.beginPath();
        for (let s3 = 0; s3 <= 10; s3++) { const a = ar.a + t * 0.001 + ar.l * s3 / 10, rr = R * (1.06 + (G() - 0.5) * 0.12); const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; s3 ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      c.shadowBlur = 0; }
    const fl = seg(t, 2380, 2480) * (1 - seg(t, 2480, 2950));
    if (fl > 0) { c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(cx, cy, 0, cx, cy, R * 2.6); g.addColorStop(0, `rgba(235,220,255,${0.6 * fl})`); g.addColorStop(1, "rgba(168,85,247,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    c.restore();
    // the rift edges
    if (rift > 0 && op > 0) { c.globalCompositeOperation = "lighter"; for (const sx of [-1, 1]) { const x = cx + sx * rw;
      const g = c.createLinearGradient(x - 30 * k, 0, x + 30 * k, 0); g.addColorStop(0, "rgba(168,85,247,0)"); g.addColorStop(0.5, `rgba(235,225,255,${rift})`); g.addColorStop(1, "rgba(34,211,238,0)");
      c.fillStyle = g; c.fillRect(x - 30 * k, 0, 60 * k, H); } }
    const ig = seg(t, 0, 150) * (1 - seg(t, 150, 600));
    if (ig > 0) { c.globalCompositeOperation = "lighter"; c.fillStyle = `rgba(240,230,255,${ig})`; c.fillRect(cx - 1.5 * k, 0, 3 * k, H); }
    nameV(c, W, H, t, k, cx, cy, R, "#a855f7", "rgba(240,230,255,", "rgba(190,150,255,");
    vign(c, W, H, cx, cy); c.restore();
  }
  function nameV(c, W, H, t, k, cx, cy, R, glow, col, col2) {
    const dn = seg(t, 2500, 3200) * (1 - seg(t, 3400, 3600)); if (dn <= 0) return;
    c.globalCompositeOperation = "source-over"; const ny = cy + R * 1.95, fs = Math.round(Math.min(34 * k, W / 11));
    c.font = `800 ${fs}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`; c.textAlign = "center"; c.shadowColor = glow; c.shadowBlur = 20 * k;
    const txt = NAME.split("").map((ch, i) => dn * 7 > i + 2 ? ch : GL[((t / 45 | 0) + i * 7) % GL.length]).join(" ");
    c.fillStyle = col + cl(dn * 3) + ")"; c.fillText(txt, cx, ny); c.shadowBlur = 0;
    c.font = `600 ${Math.round(11 * k)}px ui-monospace,Menlo,monospace`; c.fillStyle = col2 + cl((dn - 0.5) * 3) + ")"; c.fillText("YOUR PERSONAL AI  ·  ONLINE", cx, ny + 22 * k); c.textAlign = "left";
  }
  function vign(c, W, H, cx, cy) { c.globalCompositeOperation = "source-over"; const vg = c.createRadialGradient(cx, cy, Math.min(W, H) * 0.35, cx, cy, Math.max(W, H) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); c.fillStyle = vg; c.fillRect(0, 0, W, H); }
  const STY = { 1: draw, 2: drawV2, 3: drawV3 };
  let style = 1;
  root.DiyanBoot = { T, draw: (...a) => STY[style](...a), setStyle: n => { style = STY[n] ? n : 1; }, setCanvasMaker: f => { mk = f; off = null; smp = null; } };
})(typeof window !== "undefined" ? window : globalThis);
