// Shared toolkit: random numbers, noise, procedural textures, materials and mesh helpers.
import {
  Color3, DynamicTexture, Mesh, MeshBuilder, PBRMaterial, Quaternion, StandardMaterial, Texture,
  TransformNode, Vector3, Vector4, VertexBuffer, VertexData,
} from './bjs.js';

export const PI = Math.PI;
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const UP = V(0, 1, 0);

// ---------- random & noise ----------
export const rng = (seed) => { let s = Math.abs(seed | 0) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = (t) => t * t * (3 - 2 * t);
export function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), u = sm(x - xi), v = sm(z - zi);
  const a = hsh(xi, zi), b = hsh(xi + 1, zi), c = hsh(xi, zi + 1), d = hsh(xi + 1, zi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- state shared across modules ----------
export const K = { scene: null, mats: {}, glow: null };

// ---------- textures ----------
let texId = 0;
export function tex(w, h, draw, { wrap = true, alpha = false, ang = 0 } = {}) {
  const t = new DynamicTexture('t' + texId++, { width: w, height: h }, K.scene, true);
  const x = t.getContext();
  draw(x, w, h);
  t.update(true);
  t.hasAlpha = alpha;
  t.wrapU = t.wrapV = wrap ? Texture.WRAP_ADDRESSMODE : Texture.CLAMP_ADDRESSMODE;
  if (ang) t.wAng = ang;
  t.anisotropicFilteringLevel = 4;
  return t;
}
const jit = (hex, a, r) => { const c = Color3.FromHexString(hex), k = 1 + (r() - 0.5) * a; return `rgb(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0})`; };
export { jit };
const rr = (x, X, Y, W, H, R) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.fill(); };
const speck = (x, w, h, n, c, r) => { x.fillStyle = c; for (let i = 0; i < n; i++) x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); };
const beam = (x, a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };

const draws = {
  shingle: (base) => (x, w, h) => {
    const r = rng(base.charCodeAt(2) * 91 + 7); x.fillStyle = '#1c1a18'; x.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) { const off = row % 2 ? 16 : 0; for (let i = -1; i < 9; i++) { const X = i * 32 + off, Y = row * 32; x.fillStyle = jit(base, 0.4, r); x.beginPath(); x.moveTo(X + 1, Y); x.lineTo(X + 31, Y); x.lineTo(X + 31, Y + 25); x.quadraticCurveTo(X + 16, Y + 33, X + 1, Y + 25); x.closePath(); x.fill(); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(X + 1, Y + 23, 30, 5); } }
  },
  stone: (base, mortar) => (x, w, h) => {
    const r = rng(base.charCodeAt(3) * 31 + 3); x.fillStyle = mortar; x.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) { let X = -r() * 30; while (X < w) { const sw = 26 + r() * 40; x.fillStyle = jit(base, 0.5, r); rr(x, X + 2, row * 32 + 2, sw - 4, 28, 7); X += sw; } }
    speck(x, w, h, 900, 'rgba(0,0,0,.12)', r);
  },
  brick: (base = '#8e3b2b', mortar = '#c9b8a6') => (x, w, h) => { const r = rng(11 + base.charCodeAt(3)); x.fillStyle = mortar; x.fillRect(0, 0, w, h); for (let row = 0; row < 16; row++) for (let i = -1; i < 7; i++) { x.fillStyle = jit(base, 0.35, r); x.fillRect(i * 42 + (row % 2 ? 21 : 0) + 2, row * 16 + 2, 38, 12); } },
  // vertical boards with battens, for barns and back extensions
  boards: (base) => (x, w, h) => { const r = rng(base.charCodeAt(2) * 5); for (let i = 0; i < 8; i++) { x.fillStyle = jit(base, 0.25, r); x.fillRect(i * 32, 0, 32, h); } x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 13, 0, 6, h); speck(x, w, h, 1500, 'rgba(40,25,15,.2)', r); },
  stucco: (base) => (x, w, h) => { const r = rng(base.charCodeAt(4) * 7); x.fillStyle = base; x.fillRect(0, 0, w, h); speck(x, w, h, 2500, 'rgba(90,60,30,.18)', r); speck(x, w, h, 900, 'rgba(255,255,255,.25)', r); },
  timber: () => (x, w, h) => {
    const r = rng(5); x.fillStyle = '#d9bf8f'; x.fillRect(0, 0, w, h); speck(x, w, h, 2500, 'rgba(110,70,30,.2)', r); x.strokeStyle = '#2b2420'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14);
    [85, 171].forEach((v) => beam(x, v, 0, v, h)); beam(x, 0, 128, w, 128); beam(x, 12, 244, 85, 140); beam(x, 244, 244, 171, 140); beam(x, 85, 118, 12, 12); beam(x, 171, 118, 244, 12);
  },
  gable: () => (x, w, h) => {
    const r = rng(6); x.fillStyle = '#d9bf8f'; x.fillRect(0, 0, w, h); speck(x, w, h, 2500, 'rgba(110,70,30,.2)', r); x.strokeStyle = '#2b2420'; x.lineWidth = 9;
    for (let i = -8; i < 10; i++) { beam(x, i * 40, h, i * 40 + h, 0); beam(x, i * 40, h, i * 40 - h, 0); }
    x.lineWidth = 16; beam(x, 0, h - 8, w, h - 8); beam(x, 128, 0, 128, h);
    x.fillStyle = '#ffcf7a'; x.fillRect(104, 150, 48, 60); x.strokeStyle = '#4a2a1a'; x.lineWidth = 5; x.strokeRect(104, 150, 48, 60); beam(x, 128, 150, 128, 210);
  },
  pane: (lead) => (x, w, h) => {
    const g = x.createRadialGradient(32, 32, 4, 32, 32, 44); g.addColorStop(0, '#ffe3a0'); g.addColorStop(1, '#ff9a3c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#3a2416';
    if (lead) { x.lineWidth = 2; for (let i = -4; i < 8; i++) { beam(x, i * 12, h, i * 12 + h, 0); beam(x, i * 12, h, i * 12 - h, 0); } } else { x.lineWidth = 4; [21, 43].forEach((v) => beam(x, 0, v, w, v)); beam(x, 32, 0, 32, h); }
    x.lineWidth = 6; x.strokeRect(0, 0, w, h);
  },
  paneCurtain: () => (x, w, h) => {
    const g = x.createRadialGradient(32, 30, 4, 32, 32, 44); g.addColorStop(0, '#ffe6a8'); g.addColorStop(1, '#ff9440'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(150,30,35,.85)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(20, 0); x.quadraticCurveTo(10, 30, 16, 64); x.lineTo(0, 64); x.fill(); x.beginPath(); x.moveTo(64, 0); x.lineTo(44, 0); x.quadraticCurveTo(54, 30, 48, 64); x.lineTo(64, 64); x.fill();
    x.fillStyle = 'rgba(120,20,25,.9)'; x.fillRect(0, 0, 64, 6); x.strokeStyle = '#3a2416'; x.lineWidth = 3; beam(x, 32, 0, 32, h); x.lineWidth = 6; x.strokeRect(0, 0, w, h);
  },
  paneTree: () => (x, w, h) => {
    const g = x.createRadialGradient(32, 32, 4, 32, 32, 44); g.addColorStop(0, '#ffdf98'); g.addColorStop(1, '#ff8f3a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2a4a2c'; x.beginPath(); x.moveTo(32, 12); x.lineTo(50, 58); x.lineTo(14, 58); x.fill();
    ['#ff4d4d', '#ffd23f', '#4da6ff', '#3ddc84', '#ff4d4d', '#ffd23f'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(22 + (i * 9) % 22, 28 + i * 5, 2.4, 0, PI * 2); x.fill(); });
    x.fillStyle = '#ffe680'; x.beginPath(); x.arc(32, 12, 3.5, 0, PI * 2); x.fill(); x.strokeStyle = '#3a2416'; x.lineWidth = 4; beam(x, 0, 32, w, 32); x.lineWidth = 6; x.strokeRect(0, 0, w, h);
  },
  noise: () => (x, w, h) => { const r = rng(91); x.clearRect(0, 0, w, h); for (let i = 0; i < 140; i++) { const cx = r() * w, cy = r() * h, rad = 20 + r() * 70, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(255,255,255,${0.25 + r() * 0.35})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { x.save(); x.translate(ox, oy); x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); x.restore(); } } },
  cap: () => (x, w, h) => { const r = rng(77); x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(0, 0, w, 150); for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse((i / 26) * w + r() * 10, 150 + r() * 22, 16 + r() * 14, 14 + r() * 26, 0, 0, PI * 2); x.fill(); } },
  clock: () => (x) => {
    x.fillStyle = '#2b2a26'; x.beginPath(); x.arc(64, 64, 63, 0, PI * 2); x.fill(); x.fillStyle = '#f6edd2'; x.beginPath(); x.arc(64, 64, 56, 0, PI * 2); x.fill(); x.strokeStyle = '#2b2a26';
    for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; x.lineWidth = i % 3 ? 3 : 6; beam(x, 64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, 64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); }
    x.lineWidth = 6; beam(x, 64, 64, 38, 48); x.lineWidth = 4; beam(x, 64, 64, 94, 40);
  },
  glow: () => (x, w, h) => { x.clearRect(0, 0, w, h); const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); },
};
function edge(x, w, h) {
  const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(244,247,251,1)'); g.addColorStop(0.2, 'rgba(244,247,251,0)'); g.addColorStop(0.8, 'rgba(244,247,251,0)'); g.addColorStop(1, 'rgba(244,247,251,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'destination-in'; const a = x.createLinearGradient(0, 0, w, 0); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(0.12, 'rgba(0,0,0,1)'); a.addColorStop(0.88, 'rgba(0,0,0,1)'); a.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = a; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
}
draws.cobble = () => (x, w, h) => { const r = rng(21); x.fillStyle = '#c9d0da'; x.fillRect(0, 0, w, h); for (let row = 0; row < 12; row++) { let X = -r() * 20; while (X < w) { const sw = 20 + r() * 16; x.fillStyle = jit(r() < 0.5 ? '#7b736b' : '#6a6763', 0.35, r); rr(x, X + 2, row * 21.33 + 2, sw - 4, 17, 6); X += sw; } } speck(x, w, h, 700, 'rgba(255,255,255,.7)', r); x.fillStyle = 'rgba(60,50,45,.25)'; for (let i = 0; i < 2; i++) x.fillRect(w * (0.3 + i * 0.34), 0, 10, h); edge(x, w, h); };
draws.path = () => (x, w, h) => { const r = rng(22); x.fillStyle = '#d8d0c2'; x.fillRect(0, 0, w, h); speck(x, w, h, 3000, 'rgba(120,100,80,.18)', r); for (let i = 0; i < 14; i++) { x.fillStyle = jit('#a89c8a', 0.3, r); rr(x, 50 + r() * 140, r() * h, 22 + r() * 20, 16 + r() * 12, 8); } speck(x, w, h, 900, 'rgba(255,255,255,.6)', r); edge(x, w, h); };
draws.flag = () => (x, w, h) => { const r = rng(23); x.fillStyle = '#dfe5ee'; x.fillRect(0, 0, w, h); for (let row = 0; row < 6; row++) { let X = 30 + (row % 2) * 18; while (X < w - 40) { const sw = 40 + r() * 34; x.fillStyle = jit(r() < 0.5 ? '#8c857c' : '#77726c', 0.3, r); rr(x, X, row * 42.6 + 4, Math.min(sw, w - 30 - X) - 6, 36, 9); X += sw; } } speck(x, w, h, 600, 'rgba(255,255,255,.8)', r); edge(x, w, h); };
export const signTex = (t, bg, fg, font) => tex(512, 128, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = fg; x.font = font || 'bold 64px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2 + 4); }, { wrap: false });
export const glowTex = () => K.mats._glowTex || (K.mats._glowTex = tex(64, 64, draws.glow(), { wrap: false, alpha: true }));

// ---------- materials ----------
// Physically based throughout: every surface is a PBR material lit by the moon, the night-sky environment
// and the warm lamps, with roughness set per surface (chalky snow, satin paint, glossy glass and ice).
const c3 = (hex) => Color3.FromHexString(hex);
const cache = {};
export function P(name, { color, tex: t, rough = 0.85, metal = 0, emissive, emissiveTex, bump, bumpLevel = 0.6 } = {}) {
  const m = new PBRMaterial(name, K.scene);
  m.metallic = metal; m.roughness = rough; m.albedoColor = color ? (typeof color === 'string' ? c3(color) : color) : Color3.White();
  if (t) m.albedoTexture = t;
  if (emissive) m.emissiveColor = typeof emissive === 'string' ? c3(emissive) : emissive;
  if (emissiveTex) m.emissiveTexture = emissiveTex;
  if (bump) { m.bumpTexture = bump; m.bumpTexture.level = bumpLevel; }
  m.environmentIntensity = 1; m.directIntensity = 1;
  return m;
}
// a normal map worked out from a painted texture's light and dark, so stones, bricks, shingles and cobbles catch the light
export function normalOf(t, strength = 2.5) {
  const src = t.getContext(), { width: w, height: h } = t.getSize(), img = src.getImageData(0, 0, w, h).data;
  const out = new DynamicTexture('nrm', { width: w, height: h }, K.scene, true), ctx = out.getContext(), od = ctx.createImageData(w, h), L = (x, y) => { const i = (((y + h) % h) * w + ((x + w) % w)) * 4; return (img[i] * 0.3 + img[i + 1] * 0.59 + img[i + 2] * 0.11) / 255; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (L(x + 1, y) - L(x - 1, y)) * strength, dy = (L(x, y + 1) - L(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    od.data[i] = (-dx / l * 0.5 + 0.5) * 255; od.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; od.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; od.data[i + 3] = 255;
  }
  ctx.putImageData(od, 0, 0); out.update(false);
  out.wrapU = t.wrapU; out.wrapV = t.wrapV; out.uScale = t.uScale; out.vScale = t.vScale; out.wAng = t.wAng; out.uAng = t.uAng; out.vAng = t.vAng;
  return out;
}
export function M(hex, em, ei = 1, rough = 0.82) {
  const k = hex + (em || '') + ei + rough;
  if (cache[k]) return cache[k];
  const m = (cache[k] = P('m' + k, { color: hex, rough, emissive: em ? c3(em).scale(ei) : null })); if (!em && rough >= 0.5) m.metadata = { flat: true }; return m;
}
function texMat(name, t, opts = {}) {
  const m = P(name, { tex: t, rough: opts.rough ?? 0.88, bump: opts.bump === false ? null : opts.bump || (opts.emissive ? null : normalOf(t, opts.relief || 2.5)), bumpLevel: opts.bumpLevel ?? 0.7 });
  if (opts.emissive) { m.emissiveTexture = t; m.emissiveColor = new Color3(opts.emissive, opts.emissive, opts.emissive); m.albedoColor = new Color3(0.08, 0.07, 0.06); m.roughness = 0.12; }
  return m;
}
export function initKit(scene) {
  K.scene = scene;
  const S = K.mats;
  S.SNOW = M('#f4f7fb', null, 1, 0.62);
  S.DARK = M('#1d2430', null, 1, 0.45); S.DARK.metallic = 0.5; S.WOOD = M('#4a3426', null, 1, 0.78); S.CREAM = M('#e8e2d6', null, 1, 0.7); S.FRAME = M('#3a2a20', null, 1, 0.6);
  S.stone = texMat('stone', tex(256, 256, draws.stone('#b9a98c', '#d9d2c2')));
  S.stone2 = texMat('stone2', tex(256, 256, draws.stone('#9b9a94', '#cfccc4')));
  S.brick = texMat('brick', tex(256, 256, draws.brick()));
  S.stucco = texMat('stucco', tex(256, 256, draws.stucco('#d8c3a0')));
  S.stucco2 = texMat('stucco2', tex(256, 256, draws.stucco('#c9cfc4')));
  S.timber = texMat('timber', tex(256, 256, draws.timber(), { wrap: false }), { relief: 1.5 });
  S.gable = texMat('gableT', tex(256, 256, draws.gable(), { wrap: false }), { relief: 1.5 });
  const roofs = { green: '#566f4c', brown: '#5e4637', slate: '#6c7480', red: '#7a3b33' };
  S.roof = {}; for (const [k, v] of Object.entries(roofs)) S.roof[k] = texMat('roof' + k, tex(256, 256, draws.shingle(v), { ang: PI / 2 }));
  // per-building variety: each new building draws its walls, roof and trim from these
  S.VAR = {
    stucco: ['#d8c3a0', '#e8dcc0', '#c9cfc4', '#e3c9a8', '#d9b48a', '#c7d3d9', '#e6d7c7', '#cdb8a8', '#b8c4a6', '#eae3d2'].map((c, i) => texMat('stv' + i, tex(256, 256, draws.stucco(c)))),
    brick: [['#8e3b2b', '#c9b8a6'], ['#6e3424', '#b8a898'], ['#a0523a', '#d2c4b2'], ['#5b3a33', '#a89c90'], ['#9a6a4a', '#d6cab8']].map(([b, m], i) => texMat('brv' + i, tex(256, 256, draws.brick(b, m)))),
    stone: [['#b9a98c', '#d9d2c2'], ['#a8a49a', '#d2cfc6'], ['#c4b49a', '#e2dace'], ['#9a9286', '#c8c2b6']].map(([b, m], i) => texMat('snv' + i, tex(256, 256, draws.stone(b, m)))),
    boards: ['#5a3f2c', '#6b4a33', '#7a3b33', '#3f4f45'].map((c, i) => texMat('bdv' + i, tex(256, 256, draws.boards(c)))),
    roof: ['#566f4c', '#5e4637', '#6c7480', '#7a3b33', '#4a4f5a', '#6e5a48', '#3f5a52', '#8a5a3a'].map((c, i) => texMat('rfv' + i, tex(256, 256, draws.shingle(c), { ang: PI / 2 }))),
    hip: ['#566f4c', '#5e4637', '#6c7480', '#7a3b33', '#4a4f5a', '#6e5a48', '#3f5a52', '#8a5a3a'].map((c, i) => { const t = tex(256, 256, draws.shingle(c)); t.uScale = 6; t.vScale = 3; return texMat('hpv' + i, t); }),
    trim: ['#4a3426', '#2f4a3a', '#5a2a2e', '#23324d', '#3a2a20', '#e8e2d6', '#6b5a3a'].map((c) => M(c)),
  };
  const hip1 = tex(256, 256, draws.shingle('#5e4637')); hip1.uScale = 6; hip1.vScale = 3; S.hip = texMat('hip', hip1);
  const hip2 = tex(256, 256, draws.shingle('#6c7480')); hip2.uScale = 8; hip2.vScale = 3; S.hip2 = texMat('hip2', hip2);
  S.WIN = texMat('win', tex(64, 64, draws.pane(0), { wrap: false }), { emissive: 0.95 });
  S.LEAD = texMat('lead', tex(64, 64, draws.pane(1), { wrap: false }), { emissive: 0.95 });
  S.WINC = texMat('winc', tex(64, 64, draws.paneCurtain(), { wrap: false }), { emissive: 0.95 });
  S.WINT = texMat('wint', tex(64, 64, draws.paneTree(), { wrap: false }), { emissive: 0.95 });
  S.WINWARM = texMat('winwarm', tex(64, 64, draws.pane(0), { wrap: false }), { emissive: 0.95 }); S.WINWARM.metadata = { tint: [1, 0.62, 0.3] };
  S.WINDIM = texMat('windim', tex(64, 64, draws.paneCurtain(), { wrap: false }), { emissive: 0.2 }); S.WINDIM.emissiveColor = new Color3(0.32, 0.2, 0.12);
  S.WINS = [S.WIN, S.LEAD, S.WINC, S.WINT, S.WINWARM];
  S.MIST = tex(512, 512, draws.noise(), { alpha: true });
  S.CLOCK = texMat('clock', tex(128, 128, draws.clock(), { wrap: false }), { emissive: 0.6 }); S.CLOCK.albedoColor = Color3.White(); S.CLOCK.roughness = 0.5;
  S.CAP = texMat('cap', tex(256, 256, draws.cap(), { alpha: true }), { bump: false, rough: 0.62 }); S.CAP.useAlphaFromAlbedoTexture = true; S.CAP.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST;
  S.LANTERN = M('#ffe2a0', '#ffc560', 1.1);
  S.VC = P('vc', { rough: 0.8 });
  S.ICE = P('ice', { color: '#cfe4f4', rough: 0.08, emissive: '#1a2a40' });
  S.BULB = ['#ff4d4d', '#3ddc84', '#ffd23f', '#4da6ff'].map((h, i) => { const m = P('bulb' + i, { color: h, rough: 0.25, emissive: h }); m.metadata = { base: c3(h) }; return m; });
  S.POOL = new StandardMaterial('pool', scene); S.POOL.disableLighting = true; S.POOL.emissiveColor = c3('#ffa24a').scale(0.75); S.POOL.opacityTexture = glowTex(); S.POOL.alphaMode = 1; S.POOL.zOffset = -4; S.POOL.backFaceCulling = false;
  { const t = tex(256, 256, draws.cobble(), { alpha: true }); t.wrapU = Texture.CLAMP_ADDRESSMODE; S.ROAD = texMat('road', t, { relief: 4, bumpLevel: 0.9, rough: 0.8 }); } S.ROAD.useAlphaFromAlbedoTexture = true; S.ROAD.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND; S.ROAD.zOffset = -3; S.ROAD.backFaceCulling = false;
  { const t = tex(256, 256, draws.path(), { alpha: true }); t.wrapU = Texture.CLAMP_ADDRESSMODE; S.PATH = texMat('path', t, { relief: 4, bumpLevel: 0.9, rough: 0.8 }); } S.PATH.useAlphaFromAlbedoTexture = true; S.PATH.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND; S.PATH.zOffset = -2; S.PATH.backFaceCulling = false;
  { const t = tex(256, 256, draws.flag(), { alpha: true }); t.wrapU = Texture.CLAMP_ADDRESSMODE; S.WALK = texMat('walk', t, { relief: 4, bumpLevel: 0.9, rough: 0.8 }); } S.WALK.useAlphaFromAlbedoTexture = true; S.WALK.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND; S.WALK.zOffset = -1; S.WALK.backFaceCulling = false;
  S.BANK = S.SNOW.clone('bank'); S.BANK.backFaceCulling = false;
  S.GHOST = new StandardMaterial('ghost', scene); S.GHOST.disableLighting = true; S.GHOST.emissiveColor = Color3.White(); S.GHOST.alpha = 0.45;
  S.GHOSTLINE = S.GHOST.clone('ghostline'); S.GHOSTLINE.alpha = 0.35; S.GHOSTLINE.backFaceCulling = false;
  S.RINK = P('rink', { color: '#cfe9f6', rough: 0.06, emissive: '#16283a' });
  S.BOARDS = S.SNOW.clone('boards'); S.BOARDS.backFaceCulling = false;
}

// ---------- mesh helpers ----------
const add = (p, m, mat, x = 0, y = 0, z = 0) => { m.parent = p; m.position.set(x, y, z); m.material = mat; return m; };
export const node = (p, x = 0, y = 0, z = 0) => { const n = new TransformNode('n', K.scene); n.parent = p || null; n.position.set(x, y, z); return n; };
export function box(p, w, h, d, mat, x, y, z, s) {
  const o = { width: w, height: h, depth: d };
  if (s) { const a = new Vector4(0, 0, w / s, h / s), b = new Vector4(0, 0, d / s, h / s), c = new Vector4(0, 0, w / s, d / s); o.faceUV = [a, a, b, b, c, c]; }
  return add(p, MeshBuilder.CreateBox('b', o, K.scene), mat, x, y, z);
}
export const cyl = (p, top, bot, h, mat, x, y, z, t = 10, o = {}) => add(p, MeshBuilder.CreateCylinder('c', { diameterTop: top * 2, diameterBottom: bot * 2, height: h, tessellation: t, ...o }, K.scene), mat, x, y, z);
export const sph = (p, r, mat, x, y, z, seg = 8, o = {}) => add(p, MeshBuilder.CreateSphere('s', { diameter: r * 2, segments: seg, ...o }, K.scene), mat, x, y, z);
export const torus = (p, rad, th, mat, x, y, z, t = 14) => add(p, MeshBuilder.CreateTorus('t', { diameter: rad * 2, thickness: th * 2, tessellation: t }, K.scene), mat, x, y, z);
export const tube = (p, pts, rad, mat, t = 5) => add(p, MeshBuilder.CreateTube('tb', { path: pts, radius: rad, tessellation: t }, K.scene), mat);
// a plane whose visible face points +z (then rotated by ry around y)
export function plane(p, w, h, mat, x, y, z, ry = 0, double = false) {
  const n = node(p, x, y, z); n.rotation.y = ry;
  const m = MeshBuilder.CreatePlane('p', { width: w, height: h, sideOrientation: double ? Mesh.DOUBLESIDE : Mesh.DEFAULTSIDE }, K.scene);
  m.parent = n; m.rotation.y = PI; m.material = mat; return m;
}
// flat disc of light on the ground
export function pool(p, x, z, s, y = 0) { const m = MeshBuilder.CreatePlane('pool', { size: s }, K.scene); add(p, m, K.mats.POOL, x, y + 0.05, z); m.rotation.x = PI / 2; return m; }
// double-faced triangle (gable end); s = texture tile size or 0 to stretch
export function tri(p, w, h, mat, s, x, y, z) {
  const pos = [-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], uv = [];
  for (let i = 0; i < 3; i++) { const px = pos[i * 3], py = pos[i * 3 + 1]; uv.push(s ? (px + w / 2) / s : (px + w / 2) / w, s ? py / s : py / h); }
  const vd = new VertexData(); vd.positions = [...pos, ...pos]; vd.uvs = [...uv, ...uv]; vd.indices = [0, 1, 2, 3, 5, 4];
  const nrm = []; VertexData.ComputeNormals(vd.positions, vd.indices, nrm); vd.normals = nrm;
  const m = new Mesh('tri', K.scene); vd.applyToMesh(m); return add(p, m, mat, x, y, z);
}
export function colorize(m, hex) {
  const c = c3(hex), n = m.getTotalVertices(), a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a[i * 4] = c.r; a[i * 4 + 1] = c.g; a[i * 4 + 2] = c.b; a[i * 4 + 3] = 1; }
  m.setVerticesData(VertexBuffer.ColorKind, a); m.material = K.mats.VC; return m;
}
// cylinder from point a to point b (local to parent)
export function segment(p, a, b, r0, r1, mat, t = 6) {
  const d = b.subtract(a), len = d.length(); if (len < 1e-3) return null;
  const m = MeshBuilder.CreateCylinder('seg', { diameterTop: r1 * 2, diameterBottom: r0 * 2, height: len, tessellation: t }, K.scene);
  m.parent = p; m.position = a.add(b).scale(0.5); m.rotationQuaternion = new Quaternion(); Quaternion.FromUnitVectorsToRef(UP, d.normalize(), m.rotationQuaternion); m.material = mat; return m;
}
// merge every mesh under root that shares a material into one mesh; nodes flagged metadata.keep stay animated
export function bake(root, wobble = 0) {
  const groups = new Map();
  const kept = (m) => { for (let n = m; n && n !== root; n = n.parent) if (n.metadata && n.metadata.keep) return true; return false; };
  root.computeWorldMatrix(true);
  for (const m of root.getChildMeshes(false)) {
    if (kept(m) || !m.material || !m.getTotalVertices()) continue;
    m.computeWorldMatrix(true);
    // plain painted surfaces (no texture, no glow) all fold into one vertex-coloured mesh: one draw call instead of a dozen
    const fm = m.material; if (fm.metadata && fm.metadata.flat && fm.metallic === 0 && fm !== K.mats.SNOW && fm.alpha === 1 && fm.backFaceCulling && !m.isVerticesDataPresent(VertexBuffer.ColorKind)) { const c = fm.albedoColor, n = m.getTotalVertices(), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = c.r; a[i * 4 + 1] = c.g; a[i * 4 + 2] = c.b; a[i * 4 + 3] = 1; } m.setVerticesData(VertexBuffer.ColorKind, a); m.material = K.mats.VC; }
    const k = m.material.uniqueId + (m.isVerticesDataPresent(VertexBuffer.ColorKind) ? 'c' : '');
    if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m);
  }
  const out = [];
  for (const list of groups.values()) {
    const mat = list[0].material;
    const merged = Mesh.MergeMeshes(list, true, true, undefined, false, false);
    if (!merged) continue;
    if (wobble) { crook(merged, wobble); if (K.mats.WINS && K.mats.WINS.includes(mat)) merged.removeVerticesData(VertexBuffer.ColorKind); }
    // shift tiling textures (brick, stone, shingle, stucco) by a random amount so neighbours never line up identically
    const at = mat.albedoTexture; if (at && at.wrapU === Texture.WRAP_ADDRESSMODE && at.wrapV === Texture.WRAP_ADDRESSMODE && !mat.emissiveTexture) { const uv = merged.getVerticesData(VertexBuffer.UVKind); if (uv) { const du = Math.random(), dv = Math.random(); for (let i = 0; i < uv.length; i += 2) { uv[i] += du; uv[i + 1] += dv; } merged.setVerticesData(VertexBuffer.UVKind, uv); } }
    merged.material = mat; merged.parent = root; merged.isPickable = false; out.push(merged);
  }
  // drop empty transform nodes
  root.getChildTransformNodes(false).forEach((n) => { if (n.getClassName() === 'TransformNode' && !n.isDisposed() && !kept(n) && !n.getChildMeshes(false).length && !(n.metadata && n.metadata.keep)) n.dispose(); });
  return out;
}

// Gentle lean and wobble so buildings read as hand-made rather than machine-perfect.
// The offset is a smooth field over space, so parts that touch stay touching.
export function crook(mesh, seed) {
  const r = rng(seed), lx = (r() - 0.5) * 0.045, lz = (r() - 0.5) * 0.045, W = 0.022, o = r() * 50;
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind); if (!pos) return;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2], yy = Math.max(0, y);
    pos[i] = x + yy * lx + W * vnoise(x * 1.7 + o, y * 1.7) * Math.min(1, yy);
    pos[i + 2] = z + yy * lz + W * vnoise(z * 1.7 - o, y * 1.7 + 9) * Math.min(1, yy);
    pos[i + 1] = y + W * 0.6 * vnoise(x * 1.3 + z * 1.3, o) * Math.min(1, yy);
  }
  mesh.setVerticesData(VertexBuffer.PositionKind, pos, false);
  const nrm = []; VertexData.ComputeNormals(pos, mesh.getIndices(), nrm); mesh.setVerticesData(VertexBuffer.NormalKind, nrm, false);
  mesh.refreshBoundingInfo();
  // baked-mask style weathering: walls darken softly toward the ground
  const n = pos.length / 3, col = new Float32Array(n * 4), old = mesh.getVerticesData(VertexBuffer.ColorKind);
  for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1], k = Math.min(1, 0.74 + 0.26 * ss(-0.1, 1.3, y) + 0.05 * vnoise(pos[i * 3] * 3 + o, pos[i * 3 + 2] * 3)); col[i * 4] = k * (old ? old[i * 4] : 1); col[i * 4 + 1] = k * 0.99 * (old ? old[i * 4 + 1] : 1); col[i * 4 + 2] = k * 0.97 * (old ? old[i * 4 + 2] : 1); col[i * 4 + 3] = 1; }
  mesh.setVerticesData(VertexBuffer.ColorKind, col, false);
}
