// Scene registry: each function draws one cover onto (canvas, ctx).
const SCENES = {};

// ------------------------------------------------------------ Navier–Stokes
SCENES['an-ai-says-the-equations-of-water-can-break'] = (c, x) => {
  const sx = 790, sy = 345;
  backdrop(x, { top: '#03121c', mid: '#02080e', bottom: '#010306', spotX: sx, spotY: sy, spotColor: C.cyan, spotA: 0.2, spotR: 640 });
  bokeh(x, 46, 3, [C.cyan, C.teal, C.blue], [0, 0, W, H], [6, 42]);

  // Streamlines spiralling into the singularity, drawn on a layer so we can bloom it.
  const [L, l] = makeCanvas();
  const r = rng(7);
  l.globalCompositeOperation = 'lighter';
  l.lineCap = 'round';
  for (let i = 0; i < 340; i++) {
    const ang = r() * Math.PI * 2, rad = 620 + r() * 420;
    let px = sx + Math.cos(ang) * rad * 1.25, py = sy + Math.sin(ang) * rad * 0.72;
    const pts = [[px, py]];
    const swirlDir = 1;
    for (let k = 0; k < 520; k++) {
      const dx = sx - px, dy = sy - py, d = Math.hypot(dx, dy);
      if (d < 18) break;
      const inward = 0.55, swirl = 0.9 + 140 / (d + 25);
      let vx = (dx / d) * inward + (-dy / d) * swirl * swirlDir;
      let vy = (dy / d) * inward + (dx / d) * swirl * swirlDir * 0.62;
      const m = Math.hypot(vx, vy);
      const step = Math.max(1.1, d * 0.018);
      px += (vx / m) * step; py += (vy / m) * step;
      pts.push([px, py]);
    }
    const w = 0.5 + r() * 0.9;
    for (let j = 1; j < pts.length; j += 6) {
      const seg = pts.slice(j - 1, j + 6);
      const d = Math.hypot(seg[0][0] - sx, seg[0][1] - sy);
      const t = Math.max(0, Math.min(1, 1 - d / 520));
      const col = t < 0.55 ? mix(C.blue, C.cyan, t / 0.55) : mix(C.cyan, C.orange, (t - 0.55) / 0.45);
      const near = Math.min(1, Math.max(0, (d - 30) / 170));
      l.strokeStyle = rgba(col, (0.05 + 0.26 * t * t) * near);
      l.lineWidth = w * (1 + t * 0.9);
      l.beginPath(); seg.forEach((p, q) => (q ? l.lineTo(p[0], p[1]) : l.moveTo(p[0], p[1]))); l.stroke();
    }
  }
  x.save(); x.globalCompositeOperation = 'lighter';
  x.filter = 'blur(10px)'; x.globalAlpha = 0.6; x.drawImage(L, 0, 0, W, H);
  x.filter = 'blur(3px)'; x.globalAlpha = 0.55; x.drawImage(L, 0, 0, W, H);
  x.filter = 'none'; x.globalAlpha = 1; x.drawImage(L, 0, 0, W, H);
  x.restore();

  // Singularity: white-hot core, orange corona, ejected droplets.
  haze(x, sx, sy, 260, C.orange, 0.16);
  orb(x, sx, sy, 95, C.orange, 0.75);
  orb(x, sx, sy, 30, C.gold, 1);
  orb(x, sx, sy, 9, '#ffffff', 1);
  const rr = rng(11);
  for (let i = 0; i < 90; i++) {
    const a = rr() * Math.PI * 2, d0 = 30 + rr() * 40, len = 30 + rr() * 170;
    const px = sx + Math.cos(a) * (d0 + len), py = sy + Math.sin(a) * (d0 + len) * 0.8;
    spark(x, px, py, Math.cos(a) * len * 0.6, Math.sin(a) * len * 0.5, rr() > 0.6 ? C.gold : C.orange, 0.8 + rr() * 1.4, 0.5 + rr() * 0.5);
  }
  dust(x, 260, 5, C.cyan);
  finish(c, x);
};

// ------------------------------------------------------------ Binance heist
function coin(x, cx, cy, r, tilt, rot) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  const ry = r * tilt, th = Math.max(2, r * 0.18);
  // edge (thickness)
  x.fillStyle = '#7c3d0a';
  x.beginPath(); x.ellipse(0, th, r, ry, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#b45309'; x.fillRect(-r, 0, r * 2, th);
  // face
  const g = x.createRadialGradient(-r * 0.35, -ry * 0.5, r * 0.05, 0, 0, r);
  g.addColorStop(0, '#fff7cc'); g.addColorStop(0.35, '#fcd34d'); g.addColorStop(0.75, '#d97706'); g.addColorStop(1, '#92400e');
  x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(255,240,200,0.55)'; x.lineWidth = Math.max(0.6, r * 0.05);
  x.beginPath(); x.ellipse(0, 0, r * 0.78, ry * 0.78, 0, 0, Math.PI * 2); x.stroke();
  // specular
  x.globalCompositeOperation = 'lighter';
  x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = Math.max(0.8, r * 0.07);
  x.beginPath(); x.ellipse(0, 0, r * 0.9, ry * 0.9, 0, Math.PI * 1.05, Math.PI * 1.45); x.stroke();
  x.restore();
}

SCENES['6-3-billion-gone-in-20-minutes'] = (c, x) => {
  const vx = 400, vy = 335, R = 205, floorY = 585;
  backdrop(x, { top: '#081418', mid: '#050b0e', bottom: '#020405', spotX: 420, spotY: 160, spotColor: C.cyan, spotA: 0.13, spotR: 700 });
  bokeh(x, 30, 21, [C.orange, C.gold, C.cyan], [600, 40, 680, 420], [6, 34]);
  lightCone(x, vx, -60, floorY, 140, 760, C.cyan, 0.09);
  floor(x, floorY, C.cyan, 0.05);

  const [L, l] = makeCanvas();
  // light leaking from behind the ajar door
  haze(l, vx + R * 0.95, vy, 260, C.orange, 0.55);
  haze(l, vx + R * 1.1, vy, 120, C.gold, 0.5);
  // frame
  metalDisk(l, vx + 26, vy, R + 34, '#4b5866', { dark: '#0d1318' });
  l.fillStyle = '#020405'; l.beginPath(); l.arc(vx + 26, vy, R + 8, 0, Math.PI * 2); l.fill();
  haze(l, vx + R + 10, vy, 90, C.orange, 0.7);
  // door
  metalDisk(l, vx, vy, R, '#8b98a6', { dark: '#1a222b' });
  for (const [rr, a] of [[R * 0.86, 0.35], [R * 0.62, 0.25]]) {
    l.strokeStyle = `rgba(0,0,0,${a})`; l.lineWidth = 6; l.beginPath(); l.arc(vx + 2, vy + 3, rr, 0, Math.PI * 2); l.stroke();
    l.strokeStyle = 'rgba(255,255,255,0.22)'; l.lineWidth = 1.5; l.beginPath(); l.arc(vx, vy, rr, 0, Math.PI * 2); l.stroke();
  }
  // bolts
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, bx = vx + Math.cos(a) * R * 0.93, by = vy + Math.sin(a) * R * 0.93;
    metalDisk(l, bx, by, 7, '#c3ccd5', { dark: '#2a333c' });
  }
  // wheel
  l.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const ex = vx + Math.cos(a) * R * 0.5, ey = vy + Math.sin(a) * R * 0.5;
    l.strokeStyle = '#2a333d'; l.lineWidth = 16; l.beginPath(); l.moveTo(vx + 2, vy + 3); l.lineTo(ex + 2, ey + 3); l.stroke();
    const g = l.createLinearGradient(vx, vy, ex, ey); g.addColorStop(0, '#cfd8e0'); g.addColorStop(1, '#6b7885');
    l.strokeStyle = g; l.lineWidth = 12; l.beginPath(); l.moveTo(vx, vy); l.lineTo(ex, ey); l.stroke();
    metalDisk(l, ex, ey, 13, '#d8e0e7', { dark: '#3b4550' });
  }
  metalDisk(l, vx, vy, 40, '#b7c2cc', { dark: '#2b343d' });
  glow(l, (cc) => cc.arc(vx, vy, R + 2, -0.5, 0.5), C.orange, 2.2, { alpha: 0.9 });
  glow(l, (cc) => cc.arc(vx + 26, vy, R + 34, 2.3, 4.0), C.cyan, 1.6, { alpha: 0.55, core: false });
  haze(l, vx + R + 20, floorY - 6, 160, C.orange, 0.35);
  x.drawImage(L, 0, 0, W, H);
  reflect(x, L, floorY, 0.28, 4);

  // Coin river flying out toward the viewer, with motion streaks.
  const r = rng(5);
  const coins = [];
  for (let i = 0; i < 46; i++) {
    const t = Math.pow(i / 45, 0.9);
    const cx = vx + R + 40 + t * 760 + (r() - 0.5) * 40;
    const cy = vy - 20 - Math.sin(t * Math.PI) * 70 + (r() - 0.5) * (40 + t * 160);
    const rad = 8 + t * 40 + (r() - 0.5) * 6;
    coins.push({ cx, cy, rad, tilt: 0.25 + r() * 0.6, rot: (r() - 0.5) * 1.6, t });
  }
  for (const k of coins) {
    spark(x, k.cx - k.rad * 0.6, k.cy, 60 + k.t * 160, (r() - 0.5) * 8, C.orange, Math.max(1, k.rad * 0.25), 0.5);
  }
  for (const k of coins.sort((a, b) => a.rad - b.rad)) {
    haze(x, k.cx, k.cy, k.rad * 2.2, C.gold, 0.12);
    coin(x, k.cx, k.cy, k.rad, k.tilt, k.rot);
  }
  // holographic stopwatch, top-right
  const hx = 760, hy = 118, hr = 50;
  glow(x, (cc) => cc.arc(hx, hy, hr, 0, Math.PI * 2), C.cyan, 2, { alpha: 0.8 });
  glow(x, (cc) => cc.arc(hx, hy, hr + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (20 / 60)), C.orange, 3);
  glow(x, (cc) => { cc.moveTo(hx, hy); cc.lineTo(hx, hy - hr * 0.75); cc.moveTo(hx, hy); cc.lineTo(hx + hr * 0.5, hy + hr * 0.2); }, C.cyan, 2);
  glow(x, (cc) => { cc.moveTo(hx - 10, hy - hr - 12); cc.lineTo(hx + 10, hy - hr - 12); }, C.cyan, 3);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    glow(x, (cc) => { cc.moveTo(hx + Math.cos(a) * hr * 0.82, hy + Math.sin(a) * hr * 0.82); cc.lineTo(hx + Math.cos(a) * hr * 0.92, hy + Math.sin(a) * hr * 0.92); }, C.cyan, 1.2, { alpha: 0.7, core: false });
  }
  dust(x, 160, 8, C.gold, [560, 60, 720, 520]);
  finish(c, x);
};

// ------------------------------------------------------------ Hugging Face breach
SCENES['an-ai-was-told-to-pass-a-test-it-broke-into-hugging-face'] = (c, x) => {
  const floorY = 565;
  backdrop(x, { top: '#06161c', mid: '#040b10', bottom: '#020406', spotX: 330, spotY: 200, spotColor: C.cyan, spotA: 0.17 });
  bokeh(x, 36, 4, [C.cyan, C.orange, C.teal], [0, 0, W, H * 0.7], [6, 36]);
  lightCone(x, 320, -60, floorY, 120, 620, C.cyan, 0.09);
  lightCone(x, 1030, -60, floorY, 120, 520, C.orange, 0.06);
  floor(x, floorY, C.cyan, 0.05);

  const [L, l] = makeCanvas();
  // --- server tower (right), drawn first so the swarm sits in front of it
  const pt = camera({ cx: 1035, cy: 330, yaw: 0.55, pitch: 0.18, dist: 1150, fov: 980 });
  const tw = 170, th = 470;
  const tf = solidBox(l, pt, [-tw / 2, -th / 2, -tw / 2], [tw, th, tw], {
    front: '#121a22', back: '#0a0f14', left: '#0e151c', right: '#0b1117', top: '#24303c', bottom: '#05080b',
  });
  const vis = Object.entries(tf).filter(([k]) => ['front', 'back', 'left', 'right'].includes(k)).sort((a, b) => a[1].depth - b[1].depth).slice(0, 2);
  let breachPt = null;
  vis.forEach(([k, f], fi) => {
    const q = [f.pts[0], f.pts[3], f.pts[2], f.pts[1]];
    for (let i = 0; i < 16; i++) {
      const v = 0.07 + i * 0.056;
      const a = onQuad(q, 0.12, v), b = onQuad(q, 0.88, v);
      glow(l, (cc) => { cc.moveTo(...a); cc.lineTo(...b); }, fi === 0 ? C.cyan : C.teal, 0.9, { alpha: 0.35, bloom: 0.4, core: false });
      const led = onQuad(q, 0.82, v + 0.018);
      orb(l, led[0], led[1], 5, i % 5 === 2 ? C.orange : C.green, 0.9);
    }
    if (fi === 0) breachPt = onQuad(q, 0.45, 0.42);
  });
  // breach on the near face
  haze(l, breachPt[0], breachPt[1], 170, C.orange, 0.45);
  haze(l, breachPt[0], breachPt[1], 70, C.red, 0.5);
  glow(l, (cc) => {
    const [bx, by] = breachPt;
    cc.moveTo(bx - 36, by - 40); cc.lineTo(bx - 10, by - 18); cc.lineTo(bx - 24, by + 4); cc.lineTo(bx + 4, by + 22); cc.lineTo(bx - 8, by + 46);
    cc.moveTo(bx - 10, by - 18); cc.lineTo(bx + 22, by - 30);
  }, C.orange, 2.4);
  // --- glass sandbox cube (left)
  const pc = camera({ cx: 320, cy: 500, yaw: -0.62, pitch: 0.3, dist: 1050, fov: 980 });
  const s = 260;
  const faces = boxFaces(pc, [-s / 2, -s, -s / 2], [s, s, s]);
  const sides = ['front', 'back', 'left', 'right'];
  const near = sides.map(k => [k, faces[k]]).sort((a, b) => a[1].depth - b[1].depth).slice(0, 2);
  const centroid = (f) => [f.pts.reduce((t, p) => t + p[0], 0) / 4, f.pts.reduce((t, p) => t + p[1], 0) / 4];
  const broken = near.sort((a, b) => centroid(b[1])[0] - centroid(a[1])[0])[0][0];
  const cc0 = pc([0, -s / 2, 0]);
  haze(l, cc0[0], cc0[1], 230, C.cyan, 0.32);
  Object.entries(faces).sort((a, b) => b[1].depth - a[1].depth).forEach(([k, f]) => {
    if (k === broken) {
      // face with a jagged hole
      const [hx, hy] = centroid(f);
      l.save();
      l.beginPath(); f.pts.forEach((p, i) => (i ? l.lineTo(p[0], p[1]) : l.moveTo(p[0], p[1]))); l.closePath();
      const hr = rng(17);
      const hole = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; const rad = 34 + hr() * 38 + (i % 2 ? 0 : 14); return [Math.cos(a) * rad * 0.85, Math.sin(a) * rad * 1.05]; });
      hole.forEach((p, i) => (i ? l.lineTo(hx + p[0], hy + p[1]) : l.moveTo(hx + p[0], hy + p[1]))); l.closePath();
      l.clip('evenodd');
      glassFace(l, f.pts, C.cyan, { fillA: 0.13 });
      l.restore();
      glow(l, (cc) => hole.forEach((p, i) => (i ? cc.lineTo(hx + p[0], hy + p[1]) : cc.moveTo(hx + p[0], hy + p[1]))) || cc.closePath(), '#e0f2fe', 1.2, { alpha: 0.9, bloom: 0.7 });
      faces._hole = [hx, hy];
      // cracks spreading from the hole across the glass
      const cr = rng(19);
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2 + cr() * 0.4;
        let cx1 = hx + Math.cos(a) * 60, cy1 = hy + Math.sin(a) * 70;
        const pts = [[cx1, cy1]];
        for (let j = 0; j < 4; j++) { cx1 += Math.cos(a + (cr() - 0.5) * 0.9) * (18 + cr() * 22); cy1 += Math.sin(a + (cr() - 0.5) * 0.9) * (18 + cr() * 22); pts.push([cx1, cy1]); }
        l.save(); l.beginPath(); f.pts.forEach((p, i) => (i ? l.lineTo(p[0], p[1]) : l.moveTo(p[0], p[1]))); l.closePath(); l.clip();
        glow(l, (g2) => pts.forEach((p, i) => (i ? g2.lineTo(...p) : g2.moveTo(...p))), '#e0f2fe', 0.8, { alpha: 0.75, bloom: 0.4 });
        l.restore();
      }
    } else {
      glassFace(l, f.pts, C.cyan, { fillA: k === 'top' ? 0.07 : 0.11, rimA: 0.8 });
    }
  });
  const [hx, hy] = faces._hole;
  orb(l, hx, hy, 90, C.cyan, 0.6);
  // shards blasting out of the hole
  const r = rng(13);
  for (let i = 0; i < 46; i++) {
    const a = -0.9 + r() * 1.8, d = 40 + r() * 230;
    shard(l, hx + Math.cos(a) * d, hy + Math.sin(a) * d * 0.8, 4 + r() * 12, r() * 6, C.cyan, 0.5 + r() * 0.5);
  }
  // --- small proxy package mid-way
  const p0 = [hx + 20, hy], p3 = breachPt;
  const p1 = [p0[0] + 170, p0[1] - 230], p2 = [p3[0] - 230, p3[1] - 200];
  const mid = bezierPt(p0, p1, p2, p3, 0.52);
  const pp = camera({ cx: mid[0], cy: mid[1], yaw: 0.7, pitch: 0.45, dist: 700, fov: 700 });
  haze(l, mid[0], mid[1], 110, C.orange, 0.4);
  glassCube(l, pp, [-30, -30, -30], [60, 60, 60], C.orange, { fillA: 0.2, rimA: 1 });
  // --- the swarm
  const [P, pctx] = makeCanvas();
  pctx.globalCompositeOperation = 'lighter';
  const rr = rng(21);
  for (let i = 0; i < 2200; i++) {
    const t = rr();
    const [bx, by] = bezierPt(p0, p1, p2, p3, t);
    const spread = 4 + 34 * Math.sin(Math.PI * t) * (t > 0.45 && t < 0.6 ? 0.25 : 1);
    const ox = gauss(rr) * spread, oy = gauss(rr) * spread;
    const col = t < 0.5 ? mix(C.cyan, '#e0f2fe', rr() * 0.4) : mix(C.orange, C.gold, rr() * 0.6);
    const rad = 0.6 + rr() * 1.8;
    pctx.fillStyle = rgba(col, 0.35 + rr() * 0.6);
    pctx.beginPath(); pctx.arc(bx + ox, by + oy, rad, 0, Math.PI * 2); pctx.fill();
  }
  l.save(); l.globalCompositeOperation = 'lighter';
  l.filter = 'blur(8px)'; l.globalAlpha = 0.9; l.drawImage(P, 0, 0, W, H);
  l.filter = 'none'; l.globalAlpha = 1; l.drawImage(P, 0, 0, W, H);
  l.restore();
  x.drawImage(L, 0, 0, W, H);
  reflect(x, L, floorY, 0.3, 4);
  dust(x, 200, 6, C.cyan);
  finish(c, x);
};

// ------------------------------------------------------------ Meta settlement
SCENES['a-court-just-designed-instagrams-screen-time-limits'] = (c, x) => {
  const floorY = 600;
  backdrop(x, { top: '#0c1026', mid: '#070a17', bottom: '#020308', spotX: 590, spotY: 120, spotColor: C.violet, spotA: 0.2 });
  bokeh(x, 44, 9, [C.violet, C.cyan, C.pink], [0, 0, W, H * 0.72], [6, 40]);
  dust(x, 140, 3, '#e9d5ff', [0, 0, W, 380]);
  // crescent moon
  const mx = 175, my = 140;
  haze(x, mx, my, 200, C.violet, 0.22);
  const [M, m] = makeCanvas();
  const mg = m.createRadialGradient(mx - 20, my - 20, 5, mx, my, 62);
  mg.addColorStop(0, '#faf5ff'); mg.addColorStop(1, '#c4b5fd');
  m.fillStyle = mg; m.beginPath(); m.arc(mx, my, 60, 0, Math.PI * 2); m.fill();
  m.globalCompositeOperation = 'destination-out';
  m.beginPath(); m.arc(mx + 28, my - 14, 54, 0, Math.PI * 2); m.fill();
  x.save(); x.filter = 'blur(10px)'; x.globalAlpha = 0.8; x.drawImage(M, 0, 0, W, H); x.restore();
  x.drawImage(M, 0, 0, W, H);
  lightCone(x, 590, -80, floorY, 140, 700, C.violet, 0.1);
  floor(x, floorY, C.violet, 0.05);

  const [L, l] = makeCanvas();
  // --- phone
  const px = 470, py = 110, pw = 255, ph = 480, pr = 40;
  haze(l, px + pw / 2, py + ph / 2, 330, C.violet, 0.18);
  l.save(); l.fillStyle = '#05070c'; l.beginPath(); roundRect(l, px + 14, py + 8, pw, ph, pr); l.fill(); l.restore();
  l.save();
  const bg = l.createLinearGradient(px, 0, px + pw, 0);
  bg.addColorStop(0, '#d8deea'); bg.addColorStop(0.05, '#5b6274'); bg.addColorStop(0.5, '#1b202b'); bg.addColorStop(0.95, '#2b3140'); bg.addColorStop(1, '#a9b2c4');
  l.fillStyle = bg; l.beginPath(); roundRect(l, px, py, pw, ph, pr); l.fill();
  l.restore();
  const sx0 = px + 11, sy0 = py + 11, sw = pw - 22, sh = ph - 22;
  l.save();
  l.beginPath(); roundRect(l, sx0, sy0, sw, sh, pr - 9); l.clip();
  const sg = l.createLinearGradient(0, sy0, 0, sy0 + sh);
  sg.addColorStop(0, '#0d1230'); sg.addColorStop(1, '#05060f');
  l.fillStyle = sg; l.fillRect(sx0, sy0, sw, sh);
  // faint feed cards
  for (let i = 0; i < 3; i++) {
    l.fillStyle = 'rgba(167,139,250,0.07)'; l.beginPath(); roundRect(l, sx0 + 18, sy0 + 300 + i * 46, sw - 36, 34, 8); l.fill();
  }
  // timer ring
  const rcx = sx0 + sw / 2, rcy = sy0 + 170, rr0 = 82;
  l.strokeStyle = 'rgba(167,139,250,0.18)'; l.lineWidth = 10; l.beginPath(); l.arc(rcx, rcy, rr0, 0, Math.PI * 2); l.stroke();
  glow(l, (cc) => cc.arc(rcx, rcy, rr0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.68), C.orange, 7, { bloom: 0.8 });
  for (const f of [15 / 120, 60 / 120, 90 / 120]) {
    const a = -Math.PI / 2 + Math.PI * 2 * 0.68 * (f / 0.68 * 0.68);
    orb(l, rcx + Math.cos(-Math.PI / 2 + Math.PI * 2 * f) * rr0, rcy + Math.sin(-Math.PI / 2 + Math.PI * 2 * f) * rr0, 13, C.green, 1);
  }
  glow(l, (cc) => { roundRect(cc, rcx - 26, rcy - 30, 16, 60, 5); roundRect(cc, rcx + 10, rcy - 30, 16, 60, 5); }, C.cyan, 2.4);
  // glare
  l.globalCompositeOperation = 'lighter';
  const gl = l.createLinearGradient(sx0, sy0, sx0 + sw, sy0 + sh * 0.6);
  gl.addColorStop(0.15, 'rgba(255,255,255,0)'); gl.addColorStop(0.3, 'rgba(255,255,255,0.10)'); gl.addColorStop(0.42, 'rgba(255,255,255,0)');
  l.fillStyle = gl; l.fillRect(sx0, sy0, sw, sh);
  l.restore();
  l.fillStyle = '#000'; l.beginPath(); roundRect(l, px + pw / 2 - 34, sy0 + 12, 68, 18, 9); l.fill();
  glow(l, (cc) => roundRect(cc, px, py, pw, ph, pr), C.violet, 1.2, { alpha: 0.5, bloom: 0.8, core: false });

  // --- gavel lying on the floor, head on the right
  const walnut = [[0, '#2a170c'], [0.3, '#8a5a36'], [0.45, '#c08a5c'], [0.6, '#7a4c2c'], [1, '#1c0f07']];
  l.save(); l.translate(905, 548); l.rotate(-0.16);
  cylBar(l, -330, -15, 300, 30, 15, walnut);               // handle
  cylBar(l, -60, -21, 30, 42, 8, [[0, '#6b4a12'], [0.4, '#f6d27a'], [1, '#5a3c0c']]); // gold collar
  // head: vertical cylinder seen from the side (horizontal shading)
  const hgx = l.createLinearGradient(-34, 0, 150, 0);
  hgx.addColorStop(0, '#1c0f07'); hgx.addColorStop(0.3, '#8a5a36'); hgx.addColorStop(0.48, '#d39a69'); hgx.addColorStop(0.65, '#7a4c2c'); hgx.addColorStop(1, '#160b05');
  l.fillStyle = hgx; l.beginPath(); roundRect(l, -34, -78, 184, 156, 26); l.fill();
  for (const bx of [-6, 110]) {
    const gb = l.createLinearGradient(0, -78, 0, 78);
    gb.addColorStop(0, '#5a3c0c'); gb.addColorStop(0.35, '#ffe39a'); gb.addColorStop(0.55, '#d9a744'); gb.addColorStop(1, '#4a300a');
    l.fillStyle = gb; l.fillRect(bx, -78, 14, 156);
  }
  l.globalCompositeOperation = 'lighter';
  l.strokeStyle = 'rgba(255,240,220,0.35)'; l.lineWidth = 2;
  l.beginPath(); l.moveTo(-20, -60); l.lineTo(136, -60); l.stroke();
  l.restore();
  // sound block
  const bx0 = 1120, by0 = 578;
  l.fillStyle = '#1c0f07'; l.beginPath(); l.ellipse(bx0, by0 + 16, 108, 24, 0, 0, Math.PI * 2); l.fill();
  const sb = l.createLinearGradient(bx0 - 108, 0, bx0 + 108, 0);
  sb.addColorStop(0, '#2a170c'); sb.addColorStop(0.4, '#9a6640'); sb.addColorStop(1, '#2a170c');
  l.fillStyle = sb; l.fillRect(bx0 - 108, by0, 216, 16);
  const st = l.createRadialGradient(bx0 - 30, by0 - 8, 5, bx0, by0, 110);
  st.addColorStop(0, '#c9935f'); st.addColorStop(1, '#5a361d');
  l.fillStyle = st; l.beginPath(); l.ellipse(bx0, by0, 108, 24, 0, 0, Math.PI * 2); l.fill();
  l.strokeStyle = 'rgba(255,214,140,0.6)'; l.lineWidth = 1.5; l.beginPath(); l.ellipse(bx0, by0, 96, 20, 0, 0, Math.PI * 2); l.stroke();
  x.drawImage(L, 0, 0, W, H);
  reflect(x, L, floorY, 0.3, 4);
  finish(c, x);
};

// ------------------------------------------------------------ Riemann
SCENES['the-riemann-hypothesis-might-be-solved-nobody-understands-the-proof'] = (c, x) => {
  backdrop(x, { top: '#021410', mid: '#020b09', bottom: '#010403', spotX: 640, spotY: 300, spotColor: C.green, spotA: 0.16, spotR: 800 });
  const pj = camera({ cx: 640, cy: 300, yaw: 0, pitch: 0.04, dist: 0, fov: 760 });
  const r = rng(31);
  // canyon walls of "code" lines receding into fog
  const [Wl, w] = makeCanvas();
  w.globalCompositeOperation = 'lighter'; w.lineCap = 'round';
  for (const side of [-1, 1]) {
    const wx = side * 360;
    for (let y = -900; y <= 380; y += 13) {
      let z = 180 + r() * 120;
      while (z < 6000) {
        const len = 40 + r() * 320;
        const a = pj([wx, y, z]), b = pj([wx, y, z + len]);
        const fog = Math.exp(-z / 1800);
        const col = r() > 0.82 ? C.green : (r() > 0.5 ? C.cyan : C.teal);
        w.strokeStyle = rgba(col, (0.12 + r() * 0.5) * fog);
        w.lineWidth = Math.max(0.4, 900 / z);
        w.beginPath(); w.moveTo(a[0], a[1]); w.lineTo(b[0], b[1]); w.stroke();
        z += len + 30 + r() * 140;
      }
    }
  }
  x.save(); x.globalCompositeOperation = 'lighter';
  x.filter = 'blur(6px)'; x.globalAlpha = 0.7; x.drawImage(Wl, 0, 0, W, H);
  x.filter = 'none'; x.globalAlpha = 1; x.drawImage(Wl, 0, 0, W, H);
  x.restore();
  // floor of the canyon
  x.save(); x.strokeStyle = 'rgba(52,211,153,0.10)'; x.lineWidth = 1;
  for (let fx = -360; fx <= 360; fx += 60) { const a = pj([fx, 380, 200]), b = pj([fx, 380, 6000]); x.beginPath(); x.moveTo(...a.slice(0, 2)); x.lineTo(...b.slice(0, 2)); x.stroke(); }
  for (let z = 200; z < 6000; z *= 1.25) { const a = pj([-360, 380, z]), b = pj([360, 380, z]); x.globalAlpha = Math.exp(-z / 2500); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
  x.restore();
  // the critical line: a beam of light down the canyon
  const bz = 1500;
  const top = pj([0, -2000, bz]), base = pj([0, 380, bz]);
  haze(x, base[0], base[1], 260, C.green, 0.2);
  glow(x, (cc) => { cc.moveTo(top[0], 0); cc.lineTo(base[0], base[1]); }, C.green, 2.6, { bloom: 1.2 });
  glow(x, (cc) => { cc.moveTo(base[0], base[1]); cc.lineTo(base[0], base[1] + 220); }, C.green, 1.6, { alpha: 0.25, core: false });
  // zeros strung along the line, plus a few receding down the canyon
  for (const yy of [-1500, -1180, -980, -720, -560, -330, -170, 30, 190, 300]) {
    const p = pj([0, yy, bz]);
    orb(x, p[0], p[1], 26, C.green, 1);
    haze(x, p[0], p[1], 60, C.green, 0.18);
  }
  // gold glass checkmark floating in front
  const ck = [[828, 352], [916, 446], [1112, 222]];
  haze(x, 960, 360, 240, C.gold, 0.18);
  const depth = (cc, dx, dy) => { cc.moveTo(ck[0][0] + dx, ck[0][1] + dy); cc.lineTo(ck[1][0] + dx, ck[1][1] + dy); cc.lineTo(ck[2][0] + dx, ck[2][1] + dy); };
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeStyle = '#5a3a06'; x.lineWidth = 34; x.beginPath(); depth(x, 10, 12); x.stroke();
  const cg = x.createLinearGradient(828, 222, 1112, 446);
  cg.addColorStop(0, '#fff1b8'); cg.addColorStop(0.4, '#fbbf24'); cg.addColorStop(1, '#b45309');
  x.strokeStyle = cg; x.lineWidth = 34; x.beginPath(); depth(x, 0, 0); x.stroke();
  x.restore();
  glow(x, (cc) => depth(cc, 0, 0), C.gold, 3, { alpha: 0.9 });
  x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 3; x.lineCap = 'round';
  x.beginPath(); depth(x, -6, -12); x.stroke(); x.restore();
  dust(x, 300, 12, C.green);
  finish(c, x);
};

// ------------------------------------------------------------ Electricity
SCENES['ai-has-an-electricity-problem'] = (c, x) => {
  const floorY = 600;
  backdrop(x, { top: '#05181c', mid: '#040d10', bottom: '#020506', spotX: 260, spotY: 100, spotColor: C.cyan, spotA: 0.2 });
  bokeh(x, 30, 17, [C.cyan, C.orange], [0, 0, W, H * 0.7], [6, 36]);
  floor(x, floorY, C.cyan, 0.05);
  const [L, l] = makeCanvas();
  // --- pylon
  const px = 240, base = floorY, topY = 70;
  const leg = (t, side) => [px + side * (96 - 82 * t), base - (base - topY - 60) * t];
  const lines = [];
  const levels = [0, 0.18, 0.36, 0.54, 0.72, 0.88, 1];
  for (const side of [-1, 1]) lines.push([leg(0, side), leg(1, side)]);
  for (let i = 0; i < levels.length - 1; i++) {
    const a = levels[i], b = levels[i + 1];
    lines.push([leg(a, -1), leg(a, 1)]);
    lines.push([leg(a, -1), leg(b, 1)]); lines.push([leg(a, 1), leg(b, -1)]);
  }
  lines.push([leg(1, -1), [px, topY]]); lines.push([leg(1, 1), [px, topY]]);
  const arms = [[topY + 60, 170], [topY + 140, 140]];
  for (const [ay, half] of arms) { lines.push([[px - half, ay], [px + half, ay]]); lines.push([[px - half, ay], [px - 20, ay - 34]]); lines.push([[px + half, ay], [px + 20, ay - 34]]); }
  l.save(); l.lineCap = 'round';
  l.strokeStyle = '#0b1419'; l.lineWidth = 6; lines.forEach(([a, b]) => { l.beginPath(); l.moveTo(...a); l.lineTo(...b); l.stroke(); });
  l.restore();
  glow(l, (cc) => lines.forEach(([a, b]) => { cc.moveTo(a[0] - 1.5, a[1]); cc.lineTo(b[0] - 1.5, b[1]); }), C.cyan, 1.3, { alpha: 0.75, bloom: 0.5 });
  const tips = [];
  for (const [ay, half] of arms) for (const sdx of [-1, 1]) tips.push([px + sdx * half, ay + 16]);
  tips.forEach(([tx, ty]) => { glow(l, (cc) => { cc.moveTo(tx, ty - 16); cc.lineTo(tx, ty); }, C.cyan, 1.2, { alpha: 0.6 }); glassSphere(l, tx, ty + 6, 7, C.cyan); });
  // --- chip
  const pc = camera({ cx: 985, cy: 470, yaw: -0.55, pitch: 0.95, dist: 1150, fov: 900 });
  const cs = 330;
  haze(l, 985, 440, 300, C.orange, 0.18);
  const cf = solidBox(l, pc, [-cs / 2, -28, -cs / 2], [cs, 28, cs], { top: '#121a20', front: '#0a1014', right: '#080c10', left: '#0b1116', back: '#06090c', bottom: '#030507' });
  const q = cf.top.pts; // top face corners
  // pins along the four edges of the top face
  const edge = (p, q2, n, out) => { for (let i = 1; i < n; i++) { const t = i / n; const a = [p[0] + (q2[0] - p[0]) * t, p[1] + (q2[1] - p[1]) * t]; glow(l, (cc) => { cc.moveTo(...a); cc.lineTo(a[0] + out[0], a[1] + out[1]); }, C.gold, 1.6, { alpha: 0.85, bloom: 0.4 }); } };
  const ctr = [q.reduce((t, p) => t + p[0], 0) / 4, q.reduce((t, p) => t + p[1], 0) / 4];
  for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; const m2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const out = [(m2[0] - ctr[0]) * 0.12, (m2[1] - ctr[1]) * 0.12]; edge(a, b, 12, out); }
  // traces on the top face
  const tq = [q[0], q[3], q[2], q[1]];
  const tr = rng(4);
  for (let i = 0; i < 26; i++) {
    const u = 0.08 + tr() * 0.84, v = 0.08 + tr() * 0.84;
    const a = onQuad(tq, u, v), b = onQuad(tq, u + (tr() - 0.5) * 0.3, v), d2 = onQuad(tq, 0.5, 0.5);
    glow(l, (cc) => { cc.moveTo(...a); cc.lineTo(...b); cc.lineTo(b[0] + (d2[0] - b[0]) * 0.35, b[1] + (d2[1] - b[1]) * 0.35); }, C.cyan, 0.9, { alpha: 0.5, bloom: 0.4, core: false });
  }
  // hot die
  const dq = [onQuad(tq, 0.32, 0.32), onQuad(tq, 0.68, 0.32), onQuad(tq, 0.68, 0.68), onQuad(tq, 0.32, 0.68)];
  l.save(); l.beginPath(); dq.forEach((p, i) => (i ? l.lineTo(...p) : l.moveTo(...p))); l.closePath();
  const dg = l.createRadialGradient(ctr[0], ctr[1], 4, ctr[0], ctr[1], 90);
  dg.addColorStop(0, '#fff7ed'); dg.addColorStop(0.35, C.orange); dg.addColorStop(1, '#7c2d12');
  l.fillStyle = dg; l.fill(); l.restore();
  orb(l, ctr[0], ctr[1], 120, C.orange, 0.7);
  // --- power lines converging into a bottleneck
  const B = [700, 330];
  const [P, pc2] = makeCanvas();
  tips.forEach(([tx, ty], i) => {
    const c1 = [tx + 160, ty + 140 + i * 10], c2 = [B[0] - 150, B[1] - 40 + i * 8];
    glow(l, (cc) => { cc.moveTo(tx, ty + 12); cc.bezierCurveTo(...c1, ...c2, ...B); }, C.cyan, 1.4, { alpha: 0.85 });
    for (let k = 1; k < 9; k++) { const t = k / 9; const p = bezierPt([tx, ty + 12], c1, c2, B, t); orb(l, p[0], p[1], 10 + t * 8, t > 0.7 ? C.gold : C.cyan, 0.9); }
  });
  glow(l, (cc) => { cc.moveTo(...B); cc.bezierCurveTo(B[0] + 90, B[1] + 10, ctr[0] - 120, ctr[1] - 60, ctr[0], ctr[1]); }, C.orange, 2.6);
  haze(l, B[0], B[1], 150, C.orange, 0.4);
  orb(l, B[0], B[1], 60, C.gold, 1);
  const sr = rng(8);
  for (let i = 0; i < 40; i++) { const a = sr() * Math.PI * 2, d = 20 + sr() * 90; spark(l, B[0] + Math.cos(a) * d, B[1] + Math.sin(a) * d, Math.cos(a) * (20 + sr() * 40), Math.sin(a) * (20 + sr() * 40), sr() > 0.5 ? C.gold : C.orange, 1 + sr()); }
  x.drawImage(L, 0, 0, W, H);
  reflect(x, L, floorY, 0.28, 4);
  dust(x, 180, 7, C.cyan);
  finish(c, x);
};

// ------------------------------------------------------------ MCP
SCENES['is-mcp-actually-dead'] = (c, x) => {
  const cy = 360;
  backdrop(x, { top: '#04161a', mid: '#030b0f', bottom: '#010405', spotX: 860, spotY: cy, spotColor: C.green, spotA: 0.17, spotR: 650 });
  bokeh(x, 40, 23, [C.green, C.cyan, C.orange], [0, 0, W, H], [6, 40]);
  // heartbeat: flat and grey on the left, then a surge
  glow(x, (cc) => { cc.moveTo(30, cy); cc.lineTo(330, cy); }, '#64748b', 1.4, { alpha: 0.6, core: false });
  const beat = [[330, cy], [372, cy], [392, cy - 30], [414, cy + 40], [444, cy - 190], [478, cy + 120], [506, cy - 40], [526, cy], [570, cy]];
  glow(x, (cc) => beat.forEach((p, i) => (i ? cc.lineTo(...p) : cc.moveTo(...p))), C.green, 3, { bloom: 1.1 });
  orb(x, 444, cy - 190, 34, C.green, 1);
  // plug: cable -> grip -> metal tip
  cylBar(x, 560, cy - 44, 150, 88, 24, [[0, '#1f2a33'], [0.25, '#5f7080'], [0.45, '#c7d2dc'], [0.6, '#5a6977'], [1, '#121a20']]);
  x.save(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 2; for (let gx = 590; gx < 690; gx += 12) { x.beginPath(); x.moveTo(gx, cy - 38); x.lineTo(gx, cy + 38); x.stroke(); } x.restore();
  cylBar(x, 706, cy - 26, 74, 52, 10, [[0, '#4b5563'], [0.3, '#e5e7eb'], [0.5, '#f9fafb'], [0.7, '#9ca3af'], [1, '#374151']]);
  glow(x, (cc) => roundRect(cc, 560, cy - 44, 150, 88, 24), C.cyan, 1, { alpha: 0.4, core: false });
  // hub socket
  const hx = 870, hy = cy;
  haze(x, hx, hy, 220, C.cyan, 0.25);
  orb(x, 784, cy, 50, C.cyan, 0.9);
  x.fillStyle = '#03070a'; x.beginPath(); x.arc(hx, hy, 70, 0, Math.PI * 2); x.fill();
  glow(x, (cc) => cc.arc(hx, hy, 70, 0, Math.PI * 2), C.cyan, 3);
  glow(x, (cc) => cc.arc(hx, hy, 46, 0, Math.PI * 2), C.green, 2, { alpha: 0.8 });
  orb(x, hx, hy, 30, C.green, 1);
  // tool constellation
  const tools = [
    { p: [1010, 150], s: 54, k: 'cube', t: C.orange }, { p: [1150, 290], s: 34, k: 'sphere', t: C.cyan },
    { p: [1120, 470], s: 62, k: 'cube', t: C.green }, { p: [980, 590], s: 30, k: 'sphere', t: C.orange },
    { p: [1220, 120], s: 22, k: 'sphere', t: C.green }, { p: [800, 130], s: 26, k: 'cube', t: C.cyan },
    { p: [1235, 560], s: 26, k: 'cube', t: C.orange },
  ];
  tools.forEach(({ p }, i) => {
    glow(x, (cc) => { cc.moveTo(hx, hy); cc.quadraticCurveTo((hx + p[0]) / 2 + (i % 2 ? 40 : -40), (hy + p[1]) / 2, p[0], p[1]); }, i % 2 ? C.green : C.cyan, 1, { alpha: 0.55, core: false, bloom: 0.6 });
    const mid = [(hx + p[0]) / 2 + (i % 2 ? 20 : -20), (hy + p[1]) / 2];
    orb(x, mid[0], mid[1], 9, C.green, 0.9);
  });
  tools.forEach(({ p, s, k, t }) => {
    haze(x, p[0], p[1], s * 2.2, t, 0.18);
    if (k === 'sphere') glassSphere(x, p[0], p[1], s, t);
    else glassCube(x, camera({ cx: p[0], cy: p[1], yaw: 0.6, pitch: 0.5, dist: 600, fov: 600 }), [-s / 2, -s / 2, -s / 2], [s, s, s], t, { fillA: 0.16, rimA: 0.95 });
  });
  dust(x, 220, 9, C.green);
  finish(c, x);
};
