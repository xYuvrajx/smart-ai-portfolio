// Cover rendering kit: 1280x720 scenes drawn on a 2x canvas with bloom,
// glass, metal, 3D projection, reflections, particles, grain and vignette.
const W = 1280, H = 720, S = 2;
const C = {
  green: '#34d399', cyan: '#22d3ee', teal: '#2dd4bf', orange: '#fb923c', amber: '#f59e0b',
  gold: '#fbbf24', violet: '#a78bfa', pink: '#f472b6', white: '#f8fafc', red: '#f87171', blue: '#60a5fa',
};

function makeCanvas() {
  const c = document.createElement('canvas');
  c.width = W * S; c.height = H * S;
  const x = c.getContext('2d');
  x.scale(S, S);
  return [c, x];
}

function rng(seed) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function mix(h1, h2, t) {
  const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
}

// ---------------------------------------------------------------- backdrop

function backdrop(x, o = {}) {
  const { top = '#071820', mid = '#040c11', bottom = '#020507', spotX = 640, spotY = 80, spotColor = C.cyan, spotA = 0.16, spotR = 760 } = o;
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(0.62, mid); g.addColorStop(1, bottom);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = x.createRadialGradient(spotX, spotY, 0, spotX, spotY, spotR);
  r.addColorStop(0, rgba(spotColor, spotA)); r.addColorStop(1, rgba(spotColor, 0));
  x.fillStyle = r; x.fillRect(0, 0, W, H);
}

// Light cone from above (volumetric spotlight).
function lightCone(x, cx, topY, bottomY, topW, bottomW, color, a = 0.08) {
  x.save();
  x.globalCompositeOperation = 'lighter';
  x.filter = 'blur(30px)';
  const g = x.createLinearGradient(0, topY, 0, bottomY);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(cx - topW / 2, topY); x.lineTo(cx + topW / 2, topY);
  x.lineTo(cx + bottomW / 2, bottomY); x.lineTo(cx - bottomW / 2, bottomY);
  x.closePath(); x.fill();
  x.restore();
}

// Glossy floor: darker band, faint perspective grid, horizon glow.
function floor(x, y0, color = C.cyan, gridA = 0.07) {
  const g = x.createLinearGradient(0, y0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  x.fillStyle = g; x.fillRect(0, y0, W, H - y0);
  x.save();
  x.strokeStyle = rgba(color, gridA); x.lineWidth = 1;
  const vx = W / 2;
  for (let i = -18; i <= 18; i++) { x.beginPath(); x.moveTo(vx, y0); x.lineTo(vx + i * 120, H + 60); x.stroke(); }
  let y = y0, step = 5;
  while (y < H + 10) { x.globalAlpha = Math.min(1, (y - y0) / 120); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); step *= 1.33; y += step; }
  x.restore();
  haze(x, W / 2, y0, 700, color, 0.06, 0.18);
}

// Reflection of an offscreen layer below floorY.
function reflect(x, layer, floorY, strength = 0.32, blur = 3) {
  const [m, mx] = makeCanvas();
  mx.save();
  mx.translate(0, floorY * 2); mx.scale(1, -1);
  mx.drawImage(layer, 0, 0, W, H);
  mx.restore();
  mx.globalCompositeOperation = 'destination-in';
  const g = mx.createLinearGradient(0, floorY, 0, floorY + 200);
  g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  mx.fillStyle = g; mx.fillRect(0, floorY, W, H - floorY);
  mx.globalCompositeOperation = 'destination-out';
  mx.fillRect(0, 0, W, floorY);
  x.save(); x.filter = `blur(${blur}px)`; x.drawImage(m, 0, 0, W, H); x.restore();
}

// ---------------------------------------------------------------- light

// Neon stroke: blurred bloom passes + crisp line + white-hot core.
function glow(x, draw, color, width, o = {}) {
  const { alpha = 1, core = true, bloom = 1 } = o;
  x.save();
  x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.lineJoin = 'round';
  for (const [b, w, a] of [[26 * bloom, width * 8, 0.18], [10 * bloom, width * 3.2, 0.42], [3, width * 1.6, 0.7]]) {
    x.filter = `blur(${b}px)`; x.strokeStyle = color; x.globalAlpha = a * alpha; x.lineWidth = w;
    x.beginPath(); draw(x); x.stroke();
  }
  x.filter = 'none'; x.globalAlpha = alpha; x.lineWidth = width; x.strokeStyle = color;
  x.beginPath(); draw(x); x.stroke();
  if (core) { x.globalAlpha = 0.9 * alpha; x.lineWidth = Math.max(0.6, width * 0.33); x.strokeStyle = '#ffffff'; x.beginPath(); draw(x); x.stroke(); }
  x.restore();
}

function haze(x, px, py, r, color, a = 0.25, inner = 0) {
  x.save(); x.globalCompositeOperation = 'lighter';
  const g = x.createRadialGradient(px, py, r * inner, px, py, r);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
  x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
  x.restore();
}

function orb(x, px, py, r, color, a = 1) {
  x.save(); x.globalCompositeOperation = 'lighter';
  const g = x.createRadialGradient(px, py, 0, px, py, r);
  g.addColorStop(0, rgba('#ffffff', a)); g.addColorStop(0.12, rgba(mix(color, '#ffffff', 0.5), 0.95 * a));
  g.addColorStop(0.35, rgba(color, 0.45 * a)); g.addColorStop(1, rgba(color, 0));
  x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
  x.restore();
}

// Out-of-focus background lights.
function bokeh(x, n, seed, colors, area = [0, 0, W, H * 0.75], size = [4, 26]) {
  const r = rng(seed);
  x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const px = area[0] + r() * area[2], py = area[1] + r() * area[3];
    const rad = size[0] + r() * (size[1] - size[0]);
    x.filter = `blur(${2 + rad * 0.25}px)`;
    x.fillStyle = rgba(colors[i % colors.length], 0.05 + r() * 0.14);
    x.beginPath(); x.arc(px, py, rad, 0, Math.PI * 2); x.fill();
  }
  x.restore();
}

// Tiny sharp dust motes.
function dust(x, n, seed, color, area = [0, 0, W, H]) {
  const r = rng(seed);
  x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    x.fillStyle = rgba(color, 0.15 + r() * 0.5);
    x.beginPath(); x.arc(area[0] + r() * area[2], area[1] + r() * area[3], 0.5 + r() * 1.3, 0, Math.PI * 2); x.fill();
  }
  x.restore();
}

// Glowing spark with a motion streak (dx, dy = direction * length).
function spark(x, px, py, dx, dy, color, w = 1.6, a = 1) {
  x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  const g = x.createLinearGradient(px, py, px - dx, py - dy);
  g.addColorStop(0, rgba('#ffffff', a)); g.addColorStop(0.2, rgba(color, 0.9 * a)); g.addColorStop(1, rgba(color, 0));
  x.strokeStyle = g; x.lineWidth = w;
  x.beginPath(); x.moveTo(px, py); x.lineTo(px - dx, py - dy); x.stroke();
  x.filter = 'blur(4px)'; x.lineWidth = w * 4; x.globalAlpha = 0.4; x.stroke();
  x.restore();
}

// Glass shard: irregular triangle with a bright edge and soft fill.
function shard(x, px, py, size, rot, color, a = 1) {
  x.save(); x.translate(px, py); x.rotate(rot);
  const pts = [[0, -size], [size * 0.55, size * 0.6], [-size * 0.45, size * 0.35]];
  const g = x.createLinearGradient(-size, -size, size, size);
  g.addColorStop(0, rgba('#ffffff', 0.55 * a)); g.addColorStop(0.5, rgba(color, 0.18 * a)); g.addColorStop(1, rgba(color, 0.04 * a));
  x.fillStyle = g; x.strokeStyle = rgba('#ffffff', 0.75 * a); x.lineWidth = 0.8;
  x.beginPath(); x.moveTo(...pts[0]); x.lineTo(...pts[1]); x.lineTo(...pts[2]); x.closePath(); x.fill(); x.stroke();
  x.restore();
}

// ---------------------------------------------------------------- materials

// Glass face: translucent gradient fill, rim light, diagonal specular streak.
function glassFace(x, pts, tint, o = {}) {
  const { fillA = 0.16, rimA = 0.85, streak = true, rimColor = tint } = o;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  x.save();
  x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath();
  const g = x.createLinearGradient(minX, minY, maxX, maxY);
  g.addColorStop(0, rgba(mix(tint, '#ffffff', 0.4), fillA * 1.4)); g.addColorStop(0.55, rgba(tint, fillA * 0.5)); g.addColorStop(1, rgba(tint, fillA));
  x.fillStyle = g; x.fill();
  if (streak) {
    x.save(); x.clip();
    x.globalCompositeOperation = 'lighter';
    const sg = x.createLinearGradient(minX, minY, minX + (maxX - minX) * 0.6, maxY);
    sg.addColorStop(0.25, 'rgba(255,255,255,0)'); sg.addColorStop(0.33, 'rgba(255,255,255,0.16)'); sg.addColorStop(0.4, 'rgba(255,255,255,0)');
    x.fillStyle = sg; x.fillRect(minX, minY, maxX - minX, maxY - minY);
    x.restore();
  }
  x.restore();
  glow(x, (c) => { pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }, rimColor, 1.4, { alpha: rimA, bloom: 0.6 });
}

// Brushed metal disk with a specular sweep.
function metalDisk(x, cx, cy, r, base = '#9aa7b4', o = {}) {
  const { dark = '#1c2530' } = o;
  x.save();
  const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
  g.addColorStop(0, mix(base, '#ffffff', 0.55)); g.addColorStop(0.45, base); g.addColorStop(1, dark);
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  // brushed rings
  x.globalAlpha = 0.07; x.strokeStyle = '#ffffff'; x.lineWidth = 0.7;
  for (let k = 6; k < r; k += 3) { x.beginPath(); x.arc(cx, cy, k, 0, Math.PI * 2); x.stroke(); }
  x.restore();
}

// ---------------------------------------------------------------- 3D

function camera({ cx = 640, cy = 360, yaw = -0.6, pitch = 0.35, dist = 1100, fov = 950 } = {}) {
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return ([px, py, pz]) => {
    let x1 = px * cyw - pz * syw, z1 = px * syw + pz * cyw;
    let y2 = py * cp - z1 * sp, z2 = py * sp + z1 * cp;
    const z = z2 + dist;
    return [cx + (fov * x1) / z, cy + (fov * y2) / z, z];
  };
}

// Axis-aligned box faces (projected), back-to-front.
function boxFaces(proj, [x0, y0, z0], [sx, sy, sz]) {
  const v = [];
  for (const dx of [0, sx]) for (const dy of [0, sy]) for (const dz of [0, sz]) v.push(proj([x0 + dx, y0 + dy, z0 + dz]));
  // vertex index: dx*4 + dy*2 + dz
  const faces = {
    front: [0, 2, 6, 4], back: [1, 3, 7, 5], left: [0, 1, 3, 2], right: [4, 5, 7, 6], top: [0, 1, 5, 4], bottom: [2, 3, 7, 6],
  };
  const out = {};
  for (const [k, idx] of Object.entries(faces)) {
    const pts = idx.map(i => [v[i][0], v[i][1]]);
    const depth = idx.reduce((s, i) => s + v[i][2], 0) / 4;
    out[k] = { pts, depth };
  }
  return out;
}

// ---------------------------------------------------------------- finish

function grain(c, amount = 10) {
  const x = c.getContext('2d');
  const img = x.getImageData(0, 0, c.width, c.height);
  const d = img.data; const r = rng(99);
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amount;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  x.putImageData(img, 0, 0);
}

function vignette(x, a = 0.7) {
  const g = x.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, W * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
}

function finish(c, x) {
  vignette(x);
  grain(c, 9);
}

// ---------------------------------------------------------------- more materials

function roundRect(c, x0, y0, w, h, r) {
  c.moveTo(x0 + r, y0); c.lineTo(x0 + w - r, y0); c.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  c.lineTo(x0 + w, y0 + h - r); c.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  c.lineTo(x0 + r, y0 + h); c.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  c.lineTo(x0, y0 + r); c.quadraticCurveTo(x0, y0, x0 + r, y0); c.closePath();
}

// Rounded bar shaded like a cylinder across its thickness (vertical gradient).
function cylBar(x, x0, y0, w, h, r, stops) {
  x.save();
  const g = x.createLinearGradient(0, y0, 0, y0 + h);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.beginPath(); roundRect(x, x0, y0, w, h, r); x.fill();
  x.restore();
}

function glassSphere(x, cx, cy, r, tint, a = 1) {
  x.save();
  const g = x.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
  g.addColorStop(0, rgba(tint, 0.04 * a)); g.addColorStop(0.75, rgba(tint, 0.14 * a)); g.addColorStop(1, rgba(mix(tint, '#ffffff', 0.4), 0.45 * a));
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  x.globalCompositeOperation = 'lighter';
  const h = x.createRadialGradient(cx - r * 0.38, cy - r * 0.42, 0, cx - r * 0.38, cy - r * 0.42, r * 0.45);
  h.addColorStop(0, `rgba(255,255,255,${0.75 * a})`); h.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = h; x.beginPath(); x.arc(cx - r * 0.38, cy - r * 0.42, r * 0.45, 0, Math.PI * 2); x.fill();
  x.strokeStyle = rgba('#ffffff', 0.35 * a); x.lineWidth = Math.max(0.8, r * 0.04);
  x.beginPath(); x.arc(cx, cy, r * 0.82, 0.2, 1.2); x.stroke();
  x.restore();
  glow(x, (c) => c.arc(cx, cy, r, 0, Math.PI * 2), tint, 1.2, { alpha: 0.7 * a, bloom: 0.5, core: false });
}

// Glass cube via a camera: faces drawn far-to-near.
function glassCube(x, proj, origin, size, tint, o = {}) {
  const faces = boxFaces(proj, origin, size);
  const skip = o.skip || [];
  Object.entries(faces)
    .filter(([k]) => !skip.includes(k))
    .sort((a, b) => b[1].depth - a[1].depth)
    .forEach(([k, f]) => glassFace(x, f.pts, tint, { fillA: o.fillA ?? 0.12, rimA: o.rimA ?? 0.8, streak: k !== 'bottom' }));
  return faces;
}

// Solid shaded box (metal/dark) via a camera.
function solidBox(x, proj, origin, size, shades) {
  const faces = boxFaces(proj, origin, size);
  Object.entries(faces).sort((a, b) => b[1].depth - a[1].depth).forEach(([k, f]) => {
    const col = shades[k] || '#111820';
    x.fillStyle = col; x.beginPath(); f.pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.08)'; x.lineWidth = 1; x.stroke();
  });
  return faces;
}

// Point on a quad (bilinear) — for drawing details onto a projected face.
function onQuad(q, u, v) {
  const [a, b, c, d] = q; // a=0,0 b=1,0 c=1,1 d=0,1 (caller supplies order)
  const top = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const bot = [d[0] + (c[0] - d[0]) * u, d[1] + (c[1] - d[1]) * u];
  return [top[0] + (bot[0] - top[0]) * v, top[1] + (bot[1] - top[1]) * v];
}

function bezierPt(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
          u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
}

function gauss(r) { return (r() + r() + r() + r() - 2) / 2; }
