// Procedural models: buildings, square pieces, trees, people and the sleigh.
import { Color3, Mesh, MeshBuilder, StandardMaterial, TransformNode, VertexData } from './bjs.js';
import { K, PI, V, rng, M, box, cyl, sph, torus, tube, plane, pool, tri, colorize, segment, node, signTex, UP } from './kit.js';

// ---------- variety: every building gets its own look from its seed ----------
export function styleOf(type, sd) {
  const r = rng((sd | 0) * 7919 + 13); r();
  return { st: (r() * 10) | 0, br: (r() * 5) | 0, sn: (r() * 4) | 0, roof: (r() * 8) | 0, trim: (r() * 7) | 0, hs: 0.92 + r() * 0.22, lead: r() < 0.28, shut: (r() * 5) | 0, flip: r() < 0.5, extra: (r() * 4) | 0, name: (r() * 6) | 0, lintel: r() < 0.5, pitch: 0.85 + r() * 0.35, up: r() < 0.55 };
}
const KEYS = ['st', 'br', 'sn', 'roof', 'trim', 'extra', 'name', 'up', 'flip'];
// how unlike two buildings of the same kind look (0 = identical choices)
export function styleDistance(t, a, b) { const x = styleOf(t, a), y = styleOf(t, b); let d = Math.abs(x.hs - y.hs) * 6 + Math.abs(x.pitch - y.pitch) * 3; for (const k of KEYS) if (x[k] !== y[k]) d += k === 'roof' || k === 'st' || k === 'extra' ? 2 : 1; return d; }
let ST = styleOf('', 1);

const S = () => K.mats;
let R = Math.random;
const sign = (p, text, w, h, bg, fg, x, y, z, ry = 0, font) => {
  const m = new StandardMaterial('sign', K.scene);
  m.diffuseTexture = signTex(text, bg, fg, font); m.emissiveTexture = m.diffuseTexture; m.emissiveColor.set(0.35, 0.32, 0.28); m.specularColor.set(0, 0, 0); m.backFaceCulling = false;
  return plane(p, w, h, m, x, y, z, ry, true);
};

// ---------- architectural parts ----------
export function gable(p, { w, d, h, y, roof, gm, gs = 0, ov = 0.14, heavy = false, r = Math.random, trim }) {
  const s = S(), cov = heavy ? 0.96 : 0.82; trim = trim || s.WOOD;
  [1, -1].forEach((sd) => tri(p, w, h, gm, gs, 0, y, sd * (d / 2 + 0.002)));
  const a = Math.atan2(h, w / 2), Ln = Math.hypot(w / 2, h) + ov, D = d + ov * 2;
  [-1, 1].forEach((sd) => {
    const cx = sd * w / 4 + sd * Math.sin(a) * 0.045, cy = y + h / 2 + Math.cos(a) * 0.045;
    const pv = node(p, cx, cy, 0); pv.rotation.z = -sd * a;
    box(pv, Ln, 0.08, D, roof, 0, 0, 0, 0.7);
    box(pv, Ln * cov, 0.08, D * 0.985, s.SNOW, (sd < 0 ? 1 : -1) * Ln * (1 - cov) / 2, 0.08, 0);
    const lip = cyl(pv, 0.065, 0.065, D * 0.985, s.SNOW, sd < 0 ? Ln * (0.5 - cov) : Ln * (cov - 0.5), 0.07, 0, 9); lip.rotation.x = PI / 2; lip.scaling.set(1, 1, 0.8);
    [-1, 1].forEach((e) => box(pv, Ln * 1.0, 0.1, 0.045, trim, 0, -0.01, e * (D / 2 - 0.03)));
    const ex = cx + sd * Ln / 2 * Math.cos(a), ey = cy - Ln / 2 * Math.sin(a);
    for (let z = -D / 2 + 0.05; z < D / 2; z += 0.085) if (r() < 0.55) {
      const len = 0.05 + r() * 0.17, ic = cyl(p, 0, 0.016, len, s.ICE, ex, ey - len / 2 - 0.02, z, 5); ic.rotation.x = PI;
    }
  });
  const rc = cyl(p, 0.06, 0.06, D * 1.01, roof, 0, y + h + 0.03, 0, 8); rc.rotation.x = PI / 2;
  const rs = cyl(p, 0.075, 0.075, D * (heavy ? 1 : 0.75), s.SNOW, 0, y + h + 0.07, (r() - 0.5) * D * 0.15, 8); rs.rotation.x = PI / 2; rs.scaling.set(1.2, 1, 0.7);
}
export function hip(p, w, d, h, y, mat) {
  const k = cyl(p, 0, 1, h, mat || S().hip, 0, y + h / 2, 0, 4); k.rotation.y = PI / 4; k.scaling.set(w / 1.414, 1, d / 1.414);
  const c = cyl(p, 0, 1, h, S().CAP, 0, y + h / 2 + 0.012, 0, 4); c.rotation.y = PI / 4; c.scaling.set(w / 1.414 * 1.02, 1.02, d / 1.414 * 1.02);
}
export function win(p, w, h, x, y, z, mat, ry = 0) {
  const n = node(p, x, y, z); n.rotation.y = ry;
  plane(n, w + 0.07, h + 0.07, S().FRAME, 0, 0, 0.004);
  const s = S(); let m = mat || s.WIN; if (m === s.WIN) { const q = R(); m = q < 0.22 ? s.WINC : q < 0.3 ? s.WINT : s.WIN; }
  plane(n, w, h, m, 0, 0, 0.008);
  box(n, w + 0.12, 0.035, 0.08, s.SNOW, 0, -h / 2 - 0.045, 0.04);
  if (ST.lintel && ry === 0) { box(n, w + 0.14, 0.05, 0.05, s.stone2, 0, h / 2 + 0.055, 0.02); box(n, w + 0.14, 0.02, 0.06, s.SNOW, 0, h / 2 + 0.09, 0.02); }
  if (ry === 0 && w < 0.6 && h < 0.5) {
    const q = R();
    if (q < 0.35) { box(n, w + 0.06, 0.08, 0.1, M('#5a3a26'), 0, -h / 2 - 0.1, 0.07); for (let i = 0; i < 4; i++) sph(n, 0.045, M('#2a5a3a'), -w / 2 + 0.04 + i * (w - 0.08) / 3, -h / 2 - 0.05, 0.08, 5).scaling.y = 0.7; for (let i = 0; i < 3; i++) sph(n, 0.018, M('#c8323c'), (R() - 0.5) * w, -h / 2 - 0.03, 0.12, 4); box(n, w + 0.07, 0.025, 0.11, s.SNOW, 0, -h / 2 - 0.035, 0.07); }
    else if (q < 0.62) { const c = M(['#2f4a3a', '#6b1f26', '#23324d', '#5a3a26', '#3f5a4c'][ST.shut]); [-1, 1].forEach((sd) => box(n, w * 0.42, h + 0.04, 0.02, c, sd * (w / 2 + w * 0.24), 0, 0.012)); }
  }
  return n;
}
export const door = (p, w, h, x, z, c) => {
  const s = S(); box(p, w, h, 0.04, M(c), x, h / 2, z); sph(p, 0.018, M('#d9b25a'), x + w * 0.3, h * 0.45, z + 0.03, 4);
  box(p, w + 0.08, h + 0.05, 0.03, R() < 0.5 ? s.CREAM : s.stone2, x, (h + 0.05) / 2, z - 0.004);
  box(p, w * 0.8, 0.07, 0.05, M('#5a3a26'), x, 0.02, z + 0.05);
  if (R() < 0.5) { const hv = node(p, x, h + 0.08, z + 0.1); [-1, 1].forEach((sd) => { const q = box(hv, w * 0.42 + 0.06, 0.03, 0.22, M('#5e4637'), sd * w * 0.2, 0, 0); q.rotation.z = -sd * 0.5; const sn = box(hv, w * 0.42 + 0.06, 0.03, 0.22, s.SNOW, sd * w * 0.2, 0.025, 0); sn.rotation.z = -sd * 0.5; }); }
};
export const lantern = (p, x, y, z) => { box(p, 0.1, 0.14, 0.1, S().LANTERN, x, y, z); const c = cyl(p, 0, 0.08, 0.07, S().DARK, x, y + 0.1, z, 4); c.rotation.y = PI / 4; };
export const wreath = (p, x, y, z) => { const t = torus(p, 0.075, 0.028, M('#2a6b3f'), x, y, z); t.rotation.x = PI / 2; box(p, 0.06, 0.04, 0.02, M('#c8323c'), x, y - 0.07, z + 0.02); };
export const drift = (p, x, z, s) => { const m = sph(p, 0.5, S().SNOW, x, 0, z, 6); m.scaling.set(s, s * 0.32, s * 0.7); };
export const bench = (p, x, z) => { const w = M('#6b4a2e'); box(p, 0.7, 0.05, 0.22, w, x, 0.24, z); box(p, 0.7, 0.18, 0.04, w, x, 0.38, z - 0.11); [-0.3, 0.3].forEach((d) => box(p, 0.05, 0.24, 0.2, S().DARK, x + d, 0.12, z)); box(p, 0.6, 0.03, 0.18, S().SNOW, x, 0.28, z); };
// snowmen are all a little different: size, hat, scarf, arms, buttons
function snowman(p, x, z, r = Math.random) {
  const s = S().SNOW, k = 0.8 + r() * 0.45, three = r() < 0.8, n = node(p, x, 0, z); n.scaling.setAll(k); n.rotation.y = (r() - 0.5) * 0.8;
  const lean = node(n); lean.rotation.z = (r() - 0.5) * 0.12;
  sph(lean, 0.22, s, 0, 0.19, 0, 10).scaling.y = 0.92; const midY = three ? 0.5 : 0.48, headY = three ? 0.72 : 0.66;
  if (three) sph(lean, 0.16, s, 0, midY, 0, 10); sph(lean, 0.11, s, 0, headY, 0, 10);
  const hat = r(), hc = M(pick(['#1d2430', '#c8323c', '#2d6b4a', '#3f6e8c', '#d9b25a'], r));
  if (hat < 0.4) { cyl(lean, 0.075, 0.075, 0.14, S().DARK, 0, headY + 0.15, 0); cyl(lean, 0.12, 0.12, 0.02, S().DARK, 0, headY + 0.08, 0); box(lean, 0.152, 0.03, 0.152, M('#c8323c'), 0, headY + 0.11, 0).scaling.set(1, 1, 1); }
  else if (hat < 0.75) { sph(lean, 0.1, hc, 0, headY + 0.06, 0, 8, { slice: 0.5 }); sph(lean, 0.035, s, 0, headY + 0.17, 0, 6); }
  else { const b = cyl(lean, 0.07, 0.09, 0.1, M('#7d8794'), 0, headY + 0.12, 0); b.rotation.z = 0.25; }
  const nose = cyl(lean, 0, 0.022, 0.1 + r() * 0.06, M('#f07a1a'), 0, headY, 0.14, 6); nose.rotation.x = PI / 2;
  [-0.04, 0.04].forEach((ex) => sph(lean, 0.014, S().DARK, ex, headY + 0.04, 0.1, 4));
  const sc = M(pick(['#c8323c', '#2d6b4a', '#3f6e8c', '#d9b25a', '#9a2f55'], r)); torus(lean, 0.105, 0.028, sc, 0, headY - 0.1, 0); box(lean, 0.05, 0.14, 0.02, sc, 0.06, headY - 0.18, 0.1).rotation.z = 0.2;
  if (three) [0, 1, 2].forEach((i) => sph(lean, 0.016, S().DARK, 0, midY + 0.08 - i * 0.07, 0.155 - Math.abs(i - 1) * 0.01, 4));
  if (r() < 0.75) [-1, 1].forEach((sd) => { const a = segment(lean, V(sd * 0.13, midY, 0), V(sd * 0.32, midY + 0.12 + r() * 0.1, 0.03), 0.01, 0.007, M('#4b3527'), 4); if (a) segment(lean, V(sd * 0.27, midY + 0.12, 0.02), V(sd * 0.33, midY + 0.2, 0.02), 0.006, 0.004, M('#4b3527'), 4); });
  if (r() < 0.25) { const b = segment(lean, V(0.2, 0, 0.12), V(0.22, 0.6, 0.1), 0.012, 0.012, M('#7a5a3e'), 4); if (b) cyl(lean, 0.05, 0.02, 0.14, M('#c9a26a'), 0.2, 0.06, 0.12, 6); }
  return n;
}
function garland(p, pts, bulbs = 9) {
  tube(p, pts, 0.035, M('#2f6b3f'));
  const curve = pts; for (let i = 1; i < bulbs + 1; i++) { const t = i / (bulbs + 1), f = t * (curve.length - 1), k = Math.floor(f), q = curve[k].add(curve[Math.min(k + 1, curve.length - 1)].subtract(curve[k]).scale(f - k)); sph(p, 0.03, S().BULB[i % 4], q.x, q.y - 0.03, q.z + 0.02, 4); }
}

// ---------- trees ----------
let TPL = null;
function evergreenTpl(tiers, c1, c2) {
  const p = new TransformNode('tpl', K.scene), parts = [];
  parts.push(colorize(cyl(p, 0.07, 0.09, 0.35, null, 0, 0.17, 0, 6), '#5a3b26'));
  tiers.forEach(([r, h, y], i) => { parts.push(colorize(cyl(p, 0, r, h, null, 0, y, 0, 9), i % 2 ? c2 : c1)); parts.push(colorize(cyl(p, 0, r * 0.62, h * 0.46, null, 0, y + h * 0.28, 0, 9), '#f4f7fb')); });
  const m = Mesh.MergeMeshes(parts, true, true); m.material = S().VC; p.dispose(); m.setEnabled(false); return m;
}
function bareTpl(seed, birch) {
  const r = rng(seed), p = new TransformNode('tpl', K.scene), parts = [];
  const grow = (a, dir, len, rad, depth) => {
    const b = a.add(dir.scale(len));
    const s = segment(p, a, b, rad, rad * 0.72, null); if (s) parts.push(colorize(s, birch ? (depth < 2 ? '#e8e4da' : '#8a7d72') : depth < 1 ? '#4b3c32' : '#5a4a3e'));
    if (birch && depth < 2) for (let k = 0; k < 3; k++) { const m = a.add(b.subtract(a).scale(0.2 + r() * 0.6)); const q = segment(p, m, m.add(dir.scale(0.04)), rad * 1.03, rad * 1.03, null); if (q) parts.push(colorize(q, '#2b2622')); }
    if (depth > 0 && dir.y < 0.85 && rad > 0.012) { const q = segment(p, a.add(V(0, rad * 0.85, 0)), b.add(V(0, rad * 0.65, 0)), rad * 0.62, rad * 0.45, null, 5); if (q) parts.push(colorize(q, '#f4f7fb')); }
    if (depth >= 4) return;
    const n = depth === 0 ? (birch ? 3 : 4) : 3, spread = birch ? 0.8 : 1.5;
    for (let i = 0; i < n; i++) grow(b, dir.add(V((r() - 0.5) * spread, r() * 0.5 + (depth ? 0 : 0.25), (r() - 0.5) * spread)).normalize(), len * (0.64 + r() * 0.14), rad * 0.62, depth + 1);
  };
  grow(V(), UP.clone(), birch ? 1.05 : 0.8, birch ? 0.065 : 0.11, 0);
  const m = Mesh.MergeMeshes(parts, true, true); m.material = S().VC; p.dispose(); m.setEnabled(false); return m;
}
export function templates() {
  if (TPL) return TPL;
  TPL = {
    pine: evergreenTpl([[0.62, 0.75, 0.6], [0.48, 0.65, 0.98], [0.33, 0.55, 1.34]], '#1f553b', '#2a6b46'),
    spruce: evergreenTpl([[0.52, 0.6, 0.55], [0.45, 0.55, 0.85], [0.38, 0.5, 1.12], [0.3, 0.45, 1.38], [0.21, 0.4, 1.62], [0.12, 0.3, 1.84]], '#183f2f', '#1f4f39'),
    bare: [1, 2, 3].map((i) => bareTpl(i * 331)),
    birch: [4, 5].map((i) => bareTpl(i * 517, true)),
  };
  return TPL;
}
const tree = (p, tpl, x, z, s, ry = 0, sy = 1) => { const m = tpl.clone('tree'); m.setEnabled(true); m.parent = p; m.position.set(x, 0, z); m.scaling.set(s, s * sy, s); m.rotation.y = ry; return m; };

// ---------- people ----------
const COATS = ['#b83a3a', '#2f5d8c', '#2d6b4a', '#7a4a8c', '#d08a2a', '#3a3f4a', '#9a2f55', '#406b8a', '#6b4a2e', '#2a2f3a'], HATS = ['#c8323c', '#f4f7fb', '#2d6b4a', '#e3b23c', '#4da6ff', '#d9567a', '#3a3f4a'], SKIN = ['#f1c9a5', '#d9a27a', '#a86b45', '#6e4429', '#e8b896'];
const pick = (a, r) => a[(r() * a.length) | 0];
export function person(r, extra) {
  const o = new TransformNode('person', K.scene), g = node(o); g.scaling.setAll(0.8);
  const parts = [colorize(cyl(g, 0.095, 0.14, 0.3, null, 0, 0.29, 0, 8), pick(COATS, r)), colorize(cyl(g, 0.085, 0.09, 0.06, null, 0, 0.45, 0, 8), pick(HATS, r)), colorize(sph(g, 0.085, null, 0, 0.53, 0, 8), pick(SKIN, r)),
    colorize(sph(g, 0.09, null, 0, 0.55, 0, 8, { slice: 0.5 }), pick(HATS, r)), colorize(sph(g, 0.035, null, 0, 0.65, 0, 6), '#f4f7fb')];
  const k = r(), wrap = ['#c8323c', '#2d6b4a', '#d9b25a', '#3f6e8c', '#f4f7fb'];
  if (k < 0.28) { // an armful of wrapped presents
    let y = 0.24; for (let i = 0; i < 2 + ((r() * 2) | 0); i++) { const w = 0.15 - i * 0.025, h = 0.08 + r() * 0.03; const b = box(g, w, h, w * 0.8, null, (r() - 0.5) * 0.02, y + h / 2, 0.15); b.rotation.y = (r() - 0.5) * 0.3; parts.push(colorize(b, pick(wrap, r))); const rb = box(g, w + 0.006, h + 0.004, 0.02, null, b.position.x, b.position.y, 0.15); rb.rotation.y = b.rotation.y; parts.push(colorize(rb, pick(['#f4efe2', '#d9b25a', '#c8323c'], r))); y += h; }
  } else if (k < 0.36) { // a little Christmas tree over the shoulder
    const t = cyl(g, 0, 0.09, 0.5, null, 0.1, 0.5, -0.04, 7); t.rotation.z = 1.25; parts.push(colorize(t, '#1f553b')); const tr = cyl(g, 0.015, 0.015, 0.12, null, -0.16, 0.42, -0.04, 5); tr.rotation.z = 1.25; parts.push(colorize(tr, '#5a3b26'));
  } else if (k < 0.46) { // shopping bags
    [-1, 1].forEach((sd) => { if (sd < 0 && r() < 0.5) return; parts.push(colorize(box(g, 0.1, 0.12, 0.05, null, sd * 0.15, 0.2, 0.02), pick(['#c8323c', '#a88b62', '#2d6b4a', '#f4efe2'], r))); });
  } else if (k < 0.52) parts.push(colorize(cyl(g, 0.05, 0.05, 0.08, null, 0.12, 0.25, 0.05, 8), '#7a4e2a'));
  if (extra) parts.push(colorize(box(g, 0.13, 0.1, 0.02, null, 0, 0.38, 0.13), '#6b1f26'));
  const body = Mesh.MergeMeshes(parts, true, true); body.material = S().VC; body.parent = g; body.isPickable = false;
  const legs = [-0.045, 0.045].map((x) => { const pv = node(g, x, 0.15, 0); const l = colorize(box(pv, 0.06, 0.15, 0.06, null, 0, -0.075, 0), '#232833'); l.isPickable = false; return pv; });
  o.metadata = { legs, inner: g }; return o;
}
export function sleigh() {
  const o = new TransformNode('sleigh', K.scene), parts = [], hb = '#5a3a26';
  const h = node(o, 0, 0, 0.8), c = (m, col) => { parts.push(colorize(m, col)); return m; };
  c(box(h, 0.2, 0.22, 0.6, null, 0, 0.5, 0), hb); c(box(h, 0.1, 0.3, 0.12, null, 0, 0.68, 0.3), hb).rotation.x = -0.5; c(box(h, 0.1, 0.1, 0.24, null, 0, 0.82, 0.42), hb); c(box(h, 0.03, 0.2, 0.28, null, 0, 0.7, 0.25), '#2a1c14'); c(box(h, 0.04, 0.2, 0.04, null, 0, 0.45, -0.32), '#2a1c14').rotation.x = 0.5;
  [-0.13, 0.13].forEach((x) => c(box(o, 0.03, 0.03, 0.7, null, x, 0.42, 0.45), '#c9a04a'));
  c(box(o, 0.52, 0.24, 0.6, null, 0, 0.36, 0), '#9e2a2a'); c(box(o, 0.52, 0.38, 0.1, null, 0, 0.52, -0.28), '#9e2a2a'); c(box(o, 0.44, 0.04, 0.5, null, 0, 0.49, 0.02), '#2c4a36');
  [-0.24, 0.24].forEach((x) => c(tube(o, [V(x, 0.25, -0.4), V(x, 0.12, -0.3), V(x, 0.12, 0.3), V(x, 0.25, 0.45), V(x, 0.35, 0.4)], 0.018, null, 4), '#c9a04a'));
  const body = Mesh.MergeMeshes(parts, true, true); body.material = S().VC; body.parent = o; body.isPickable = false;
  const legs = [[-0.07, 0.22], [0.07, 0.22], [-0.07, -0.22], [0.07, -0.22]].map(([x, z]) => { const pv = node(h, x, 0.4, z); colorize(box(pv, 0.05, 0.4, 0.05, null, 0, -0.2, 0), hb); return pv; });
  const d = person(rng(42)); d.parent = o; d.position.set(0, 0.22, -0.08);
  box(o, 0.06, 0.1, 0.06, S().LANTERN, 0.26, 0.62, 0.3);
  o.metadata = { legs }; return o;
}

// ---------- buildings ----------
const B = {};
B.wine = (g, r) => {
  const s = S();
  box(g, 1.3, 0.85, 1.1, s.stone, 0, 0.425, 0, 0.9); box(g, 1.5, 0.75, 1.3, s.timber, 0, 1.225, 0);
  gable(g, { w: 1.6, d: 1.4, h: 1.1, y: 1.6, roof: s.roof.green, gm: s.gable, r });
  box(g, 0.34, 3, 0.34, s.brick, 0.86, 1.5, -0.25, 0.6); cyl(g, 0.08, 0.11, 0.22, M('#1b1b1b'), 0.86, 3.1, -0.25);
  win(g, 0.46, 0.36, -0.3, 0.48, 0.551); door(g, 0.3, 0.56, 0.32, 0.551, '#6b1f26');
  win(g, 0.36, 0.32, -0.38, 1.25, 0.651); win(g, 0.36, 0.32, 0.38, 1.25, 0.651); win(g, 0.3, 0.3, 0.751, 1.25, 0, s.WIN, PI / 2); win(g, 0.3, 0.3, -0.751, 1.25, 0, s.WIN, -PI / 2); win(g, 0.3, 0.3, 0.651, 0.48, 0.1, s.WIN, PI / 2);
  box(g, 0.62, 0.04, 0.32, M('#2c3e66'), -0.3, 0.8, 0.68).rotation.x = 0.45; box(g, 0.5, 0.03, 0.2, s.SNOW, -0.3, 0.83, 0.66).rotation.x = 0.45;
  box(g, 0.03, 0.03, 0.34, s.DARK, -0.66, 1.0, 0.72); sign(g, ['Wine & Spirits', 'Vintner', 'The Cellar', 'Fine Wines', 'Cider House', 'Mulled Wine'][ST.name], 0.36, 0.22, '#f1e3c2', '#4a1f24', -0.66, 0.86, 0.78, PI / 2, 'bold 54px Georgia,serif');
  [[0.62, 0.1], [0.8, 0.16]].forEach(([x]) => { cyl(g, 0.1, 0.1, 0.22, M('#7a4e2a'), x, 0.11, 0.68); cyl(g, 0.105, 0.105, 0.03, s.DARK, x, 0.14, 0.68); });
  [-0.72, -0.66, 0.1].forEach((x) => cyl(g, 0.025, 0.03, 0.13, M('#2f5a3a'), x, 0.065, 0.66, 6));
  lantern(g, -0.02, 0.72, 0.6); pool(g, 0, 1.1, 2.4); drift(g, -0.75, -0.5, 1.1);
  return [V(0.86, 3.25, -0.25)];
};
B.tea = (g, r) => {
  const s = S();
  box(g, 1.3, 1.8, 1.1, s.stucco, 0, 0.9, 0, 1.2); box(g, 1.36, 0.17, 1.16, M('#5a3a26'), 0, 0.95, 0); box(g, 1.34, 0.1, 1.14, M('#4a3324'), 0, 0.05, 0); box(g, 0.24, 0.9, 0.24, s.stone, -0.56, 0.45, 0.47, 0.5);
  sign(g, ['Tea Shoppe', 'Tea Room', 'The Teapot', 'Tea & Cake', 'Tea House', 'Teas & Tins'][ST.name], 0.9, 0.13, '#3a2618', '#f1e3c2', 0.1, 0.95, 0.585, 0, 'bold 66px Georgia,serif');
  const bay = node(g, -0.22, 0, 0.55); bay.rotation.y = PI / 2;
  cyl(bay, 0.34, 0.34, 0.54, s.WIN, 0, 0.45, 0, 6, { arc: 0.5, cap: Mesh.NO_CAP, sideOrientation: Mesh.DOUBLESIDE });
  [[0.37, 0.1, 0.77, '#5a3a26'], [0.38, 0.05, 0.845, '#f4f7fb'], [0.36, 0.18, 0.09, '#4a3324']].forEach(([rad, h, y, c]) => cyl(bay, rad, rad, h, M(c), 0, y, 0, 6, { arc: 0.5, enclose: true }));
  door(g, 0.26, 0.6, 0.34, 0.551, '#3e7a3a'); box(g, 0.4, 0.06, 0.2, M('#8a8478'), 0.34, 0.03, 0.65); box(g, 0.3, 0.06, 0.12, M('#8a8478'), 0.34, 0.09, 0.6);
  box(g, 0.62, 0.46, 0.16, s.stucco, -0.15, 1.4, 0.62, 1.2); win(g, 0.52, 0.36, -0.15, 1.4, 0.701); win(g, 0.24, 0.34, 0.42, 1.4, 0.551); win(g, 0.3, 0.34, 0.651, 1.4, 0, s.WIN, PI / 2); win(g, 0.3, 0.34, 0.651, 0.5, -0.15, s.WIN, PI / 2);
  box(g, 1.44, 0.08, 1.24, M('#9a5f35'), 0, 1.84, 0); hip(g, 1.5, 1.3, 1.05, 1.86);
  box(g, 0.34, 3.5, 0.34, s.stucco, -0.78, 1.75, -0.12, 1.2); [1.2, 2.3].forEach((y) => box(g, 0.42, 0.08, 0.42, M('#9a5f35'), -0.78, y, -0.12)); cyl(g, 0.13, 0.15, 0.18, M('#9a5f35'), -0.78, 3.58, -0.12); cyl(g, 0.08, 0.08, 0.12, M('#4a4a4a'), -0.78, 3.73, -0.12);
  const gold = M('#c9a04a', '#4a3410'); box(g, 0.32, 0.03, 0.03, s.DARK, 0.8, 1.3, 0.35); sph(g, 0.085, gold, 0.9, 1.13, 0.35); cyl(g, 0, 0.025, 0.12, gold, 0.99, 1.15, 0.35, 6).rotation.z = -1; sph(g, 0.03, gold, 0.9, 1.23, 0.35, 6);
  wreath(g, 0.34, 0.46, 0.58); pool(g, 0, 1.1, 2.6); drift(g, 0.7, -0.5, 1);
  return [V(-0.78, 3.85, -0.12)];
};
B.stone = (g, r) => {
  const s = S();
  box(g, 1.6, 0.95, 1.2, s.stone2, 0, 0.475, 0, 0.8); [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]].forEach(([x, z]) => box(g, 0.08, 0.95, 0.08, s.WOOD, x, 0.475, z)); box(g, 1.66, 0.08, 0.08, s.WOOD, 0, 0.93, 0.62);
  const rg = node(g); rg.rotation.y = PI / 2; gable(rg, { w: 1.3, d: 1.66, h: 0.95, y: 0.95, roof: s.roof.slate, gm: s.stone2, gs: 0.8, heavy: true, r });
  const dg = node(g, 0.25, 0, 0.22); box(dg, 0.44, 0.42, 0.42, s.stone2, 0, 1.36, 0, 0.8); gable(dg, { w: 0.5, d: 0.44, h: 0.28, y: 1.57, roof: s.roof.slate, gm: s.stone2, gs: 0.8, ov: 0.06, r }); win(dg, 0.22, 0.24, 0, 1.36, 0.211, s.LEAD);
  box(g, 0.6, 0.08, 1.2, s.WOOD, -1.1, 0.04, 0); [-0.52, 0.52].forEach((z) => box(g, 0.06, 0.86, 0.06, s.WOOD, -1.34, 0.47, z)); box(g, 0.04, 0.04, 1.1, s.WOOD, -1.34, 0.38, 0);
  const pr = node(g, -1.12, 0.96, 0); pr.rotation.z = 0.35; box(pr, 0.72, 0.06, 1.4, s.roof.slate, 0, 0, 0, 0.7); box(pr, 0.68, 0.05, 1.36, s.SNOW, 0, 0.05, 0);
  door(g, 0.3, 0.56, 0.15, 0.601, '#5a3b26'); wreath(g, 0.15, 0.42, 0.64); lantern(g, -0.08, 0.5, 0.64); lantern(g, 0.38, 0.5, 0.64);
  win(g, 0.34, 0.38, -0.45, 0.52, 0.601, s.LEAD); win(g, 0.3, 0.38, 0.6, 0.52, 0.601, s.LEAD); win(g, 0.34, 0.36, 0.801, 0.52, 0, s.LEAD, PI / 2); win(g, 0.34, 0.36, -0.801, 0.52, 0, s.LEAD, -PI / 2);
  garland(g, [[-0.82, 0.94], [-0.41, 0.8], [0, 0.93], [0.41, 0.8], [0.82, 0.94]].map(([x, y]) => V(x, y, 0.66)));
  box(g, 0.3, 1.25, 0.3, s.stone2, 0.55, 1.55, -0.35, 0.8); box(g, 0.34, 0.06, 0.34, s.SNOW, 0.55, 2.2, -0.35);
  const T = templates(); tree(g, T.pine, 1.08, 0.72, 0.38); tree(g, T.spruce, -1.5, 0.74, 0.42);
  box(g, 0.4, 0.06, 0.2, s.stone2, 0.15, 0.03, 0.72, 0.5); pool(g, 0.15, 1.2, 2.6); drift(g, 0.6, -0.75, 1.2);
  return [V(0.55, 2.3, -0.35)];
};
B.cottage = (g, r) => {
  const s = S(), q = r(), wm = q < 0.55 ? M(pick(['#b5473a', '#3f6e8c', '#5c8a5a', '#8a5a8c', '#c7843b', '#e2d3ad', '#a8b8c0', '#d6a89a', '#7a8a5a', '#e8d8b8', '#9a3a3a', '#5a6e8a'], r)) : q < 0.75 ? s.stucco : q < 0.9 ? s.brick : s.stone;
  const h = 0.72 * ST.pitch, cx = ST.flip ? -0.38 : 0.38, half = ST.up && q < 0.75;
  box(g, 1.3, 1, 1.1, wm, 0, 0.5, 0, 0.9); box(g, 1.34, 0.12, 1.14, s.stone2, 0, 0.06, 0, 0.6);
  gable(g, { w: 1.3, d: 1.1, h, y: 1, roof: pick(Object.values(s.roof), r), gm: half ? s.gable : wm, gs: half ? 0 : 0.9, r });
  box(g, 0.2, 0.75 + h, 0.2, r() < 0.5 ? s.brick : s.stone2, cx, 1.0 + (0.75 + h) / 2 - 0.3, -0.22, 0.5); box(g, 0.24, 0.05, 0.24, s.SNOW, cx, 1.0 + 0.75 + h - 0.27, -0.22); cyl(g, 0.05, 0.05, 0.1, M('#4a4a4a'), cx, 1.0 + 0.75 + h - 0.2, -0.22, 6);
  door(g, 0.26, 0.46, 0, 0.551, pick(['#2c4a36', '#6b1f26', '#23324d', '#5a3a26', '#3f5a4c'], r)); wreath(g, 0, 0.36, 0.58);
  const bay = ST.extra === 2 ? (ST.flip ? 1 : -1) : 0;
  [-0.4, 0.4].forEach((x) => { if (Math.sign(x) === bay) return; win(g, 0.24, 0.26, x, 0.56, 0.551); });
  if (bay) { const bx = bay * 0.4; box(g, 0.42, 0.42, 0.16, wm, bx, 0.52, 0.62, 0.9); win(g, 0.34, 0.26, bx, 0.56, 0.701); box(g, 0.48, 0.05, 0.22, M('#5a3a26'), bx, 0.76, 0.63); box(g, 0.46, 0.05, 0.2, s.SNOW, bx, 0.8, 0.63); box(g, 0.46, 0.08, 0.2, s.stone2, bx, 0.3, 0.63); }
  if (!half) win(g, 0.2, 0.22, 0, 1.0 + h * 0.34, 0.553);
  win(g, 0.24, 0.26, 0.651, 0.56, 0, s.WIN, PI / 2); win(g, 0.24, 0.26, -0.651, 0.56, 0, s.WIN, -PI / 2);
  if (ST.extra === 1) { // a dormer on the side slope away from the chimney
    const sd = cx > 0 ? -1 : 1, dn = node(g, sd * 0.3, 1 + h * 0.42, 0.05); dn.rotation.y = sd * PI / 2;
    box(dn, 0.34, 0.3, 0.3, wm, 0, 0.05, 0, 0.9); gable(dn, { w: 0.4, d: 0.34, h: 0.2, y: 0.2, roof: pick(Object.values(s.roof), r), gm: wm, gs: 0.9, ov: 0.05, r }); win(dn, 0.18, 0.18, 0, 0.06, 0.151);
  }
  if (ST.extra === 3) { // a little covered porch
    [-0.32, 0.32].forEach((x) => { box(g, 0.06, 0.66, 0.06, s.WOOD, x, 0.33, 0.88); box(g, 0.09, 0.05, 0.09, s.SNOW, x, 0.68, 0.88); });
    const pr = node(g, 0, 0.74, 0.74); pr.rotation.x = 0.28; box(pr, 0.86, 0.05, 0.42, pick(Object.values(s.roof), r), 0, 0, 0, 0.7); box(pr, 0.82, 0.06, 0.38, s.SNOW, 0, 0.05, 0);
    box(g, 0.8, 0.05, 0.38, M('#6b4a2e'), 0, 0.025, 0.75); garland(g, [V(-0.34, 0.66, 0.92), V(0, 0.58, 0.95), V(0.34, 0.66, 0.92)], 5);
  }
  if (r() < 0.6) [-1, 1].forEach((sd) => { const m = sph(g, 0.25, s.SNOW, sd * 0.42, 0.02, 0.6, 7); m.scaling.set(1.2, 0.4, 0.45); });
  pool(g, 0, 1, 2); drift(g, -cx * 1.5, -0.6, 0.9);
  return [V(cx, 1.0 + 0.75 + h - 0.12, -0.22)];
};
const SHOPS = ['Bakery', 'Toys', 'Cocoa', 'Books', 'Gifts', 'Candles', 'Sweets', 'Cheese', 'Butcher', 'Clocks', 'Hats', 'Cobbler', 'Florist', 'Tailor', 'Grocer'];
const AWN = ['#c8323c', '#2d6b4a', '#23324d', '#8a2a4a', '#c9a04a', '#3f6e8c', '#6b1f26'];
B.shop = (g, r) => {
  const s = S(), wm = pick([s.brick, s.stone, s.stucco], r), up = ST.up, ac = M(AWN[ST.trim % AWN.length]), smoke = [];
  box(g, 1.7, 1.25, 1.3, wm, 0, 0.625, 0, 0.9); box(g, 1.8, 0.1, 1.4, M('#3a2a20'), 0, 1.27, 0); box(g, 1.84, 0.12, 1.44, s.SNOW, 0, 1.36, 0);
  sign(g, pick(SHOPS, r), 1.1, 0.26, pick(['#2b3d2f', '#4a1f24', '#23324d', '#3a2618'], r), '#f3e6c8', 0, 1.06, 0.656);
  win(g, 0.95, 0.55, -0.3, 0.5, 0.651); door(g, 0.3, 0.62, 0.55, 0.651, pick(['#2a1c14', '#23324d', '#2c4a36'], r)); lantern(g, 0.82, 0.75, 0.7);
  const goods = ['#c8323c', '#d9b25a', '#2d6b4a', '#f4efe2', '#3f6e8c', '#a0602a']; for (let i = 0; i < 6; i++) { const w = 0.08 + r() * 0.06; box(g, w, 0.05 + r() * 0.1, 0.06, M(pick(goods, r)), -0.7 + i * 0.16 + r() * 0.03, 0.28, 0.63); }
  for (let i = 0; i < 8; i++) { const st = cyl(g, 0.055, 0.055, 0.4, i % 2 ? s.SNOW : ac, -0.735 + i * 0.21, 0.88, 0.82, 8); st.rotation.x = PI / 2 + 0.45; st.scaling.set(1.9, 1, 0.55); }
  for (let i = 0; i < 9; i++) { const d = cyl(g, 0.1, 0.1, 0.02, i % 2 ? s.SNOW : ac, -0.84 + i * 0.21, 0.77, 1.0, 10, { arc: 0.5 }); d.rotation.set(PI / 2, 0, 0); }
  if (up) {
    box(g, 1.7, 0.85, 1.3, wm, 0, 1.25 + 0.425, 0, 0.9); [-0.5, 0, 0.5].forEach((x) => win(g, 0.26, 0.34, x, 1.7, 0.651));
    const rg = node(g); rg.rotation.y = PI / 2; gable(rg, { w: 1.3, d: 1.75, h: 0.6 * ST.pitch, y: 2.1, roof: pick(Object.values(s.roof), r), gm: wm, gs: 0.9, r });
    const cx = ST.flip ? -0.55 : 0.55; box(g, 0.24, 1.1, 0.24, s.brick, cx, 2.45, -0.3, 0.5); box(g, 0.28, 0.05, 0.28, s.SNOW, cx, 3.02, -0.3); smoke.push(V(cx, 3.1, -0.3));
  }
  if (!ST.flip) { const y = up ? 1.95 : 1.1; box(g, 0.03, 0.03, 0.42, s.DARK, 0.78, y, 0.86); const sb = node(g, 0.78, y - 0.2, 0.98); box(sb, 0.02, 0.3, 0.26, M('#3a2618'), 0, 0, 0); [-1, 1].forEach((sd) => plane(sb, 0.22, 0.24, boardMat(pick(['Open', 'Gifts', 'Warm Welcome', 'Hot Pies'], r)), sd * 0.012, 0, 0, sd * PI / 2)); box(sb, 0.04, 0.03, 0.28, s.SNOW, 0, 0.165, 0); }
  const T = templates(); [-0.55, -0.05].forEach((x) => tree(g, T.pine, x, 0.8, 0.22)); pool(g, 0, 1.2, 2.8);
  return smoke;
};
B.townhouses = (g, r) => {
  const s = S(), smoke = [];
  [-1, 0, 1].forEach((x) => {
    const H = 1.4 + r() * 0.9, W = 0.98, D = 1.1, wm = pick([s.brick, s.stucco, s.stucco2, M(pick(['#7a4a3a', '#3f5a6e', '#6e6a4a'], r))], r);
    box(g, W, H, D, wm, x, H / 2, 0, 0.9); box(g, W + 0.05, 0.08, D + 0.05, s.CREAM, x, H, 0);
    if (r() < 0.55) gable(node(g, x), { w: W, d: D, h: 0.5, y: H + 0.04, roof: pick([s.roof.slate, s.roof.brown, s.roof.red], r), gm: wm, gs: 0.9, ov: 0.08, r }); else box(g, W, 0.07, D, s.SNOW, x, H + 0.08, 0);
    box(g, 0.18, 0.55, 0.3, s.brick, x + 0.28, H + 0.3, -0.3, 0.5);
    door(g, 0.24, 0.5, x - 0.22, 0.551, pick(['#2c4a36', '#6b1f26', '#23324d', '#1d2430'], r)); wreath(g, x - 0.22, 0.4, 0.58); box(g, 0.34, 0.06, 0.14, s.stone2, x - 0.22, 0.03, 0.62, 0.5);
    win(g, 0.28, 0.32, x + 0.2, 0.45, 0.551); for (let y = 1.05; y < H - 0.2; y += 0.55) { win(g, 0.22, 0.3, x - 0.22, y, 0.551); win(g, 0.22, 0.3, x + 0.2, y, 0.551); }
    if (r() < 0.6) smoke.push(V(x + 0.28, H + 0.62, -0.3));
  });
  pool(g, 0, 1.1, 3.4); return smoke;
};
B.inn = (g, r) => {
  const s = S();
  box(g, 2.4, 0.9, 1.2, s.stone, 0, 0.45, 0, 0.9); box(g, 2.5, 0.75, 1.3, s.timber, 0, 1.27, 0);
  const rg = node(g); rg.rotation.y = PI / 2; gable(rg, { w: 1.3, d: 2.5, h: 0.9, y: 1.645, roof: s.roof.brown, gm: s.gable, heavy: true, r });
  [-0.6, 0.6].forEach((x) => { const dg = node(g, x, 0, 0.25); box(dg, 0.4, 0.36, 0.4, s.timber, 0, 2.0, 0); gable(dg, { w: 0.46, d: 0.4, h: 0.25, y: 2.18, roof: s.roof.brown, gm: s.gable, ov: 0.05, r }); win(dg, 0.2, 0.2, 0, 2.0, 0.201, s.LEAD); });
  [-0.95, -0.5, 0.5, 0.95].forEach((x) => win(g, 0.3, 0.34, x, 0.47, 0.601, s.LEAD)); door(g, 0.32, 0.6, 0, 0.601, '#6b1f26'); wreath(g, 0, 0.47, 0.64);
  [-0.9, -0.3, 0.3, 0.9].forEach((x) => win(g, 0.26, 0.28, x, 1.27, 0.651)); win(g, 0.3, 0.3, 1.251, 1.27, 0, s.WIN, PI / 2); win(g, 0.3, 0.3, -1.251, 1.27, 0, s.WIN, -PI / 2);
  sign(g, ['The Holly Inn', 'The Red Lion', 'The Snowy Owl', 'The Lamplighter', 'The Fox & Hound', 'The Old Bell'][ST.name], 0.9, 0.16, '#2b3d2f', '#f1e3c2', 0, 0.8, 0.606, 0, 'bold 60px Georgia,serif');
  lantern(g, -0.28, 0.55, 0.66); lantern(g, 0.28, 0.55, 0.66); bench(g, 0.85, 0.9); [[-0.8, 0.85], [-0.6, 0.92]].forEach(([x, z]) => cyl(g, 0.1, 0.1, 0.22, M('#7a4e2a'), x, 0.11, z));
  [-1.05, 1.05].forEach((x) => box(g, 0.3, 1.7, 0.3, s.brick, x, 2.25, -0.1, 0.6)); pool(g, 0, 1.3, 3.4); drift(g, -1.1, -0.7, 1.2);
  return [V(-1.05, 3.2, -0.1), V(1.05, 3.2, -0.1)];
};
B.townhall = (g, r) => {
  const s = S();
  box(g, 2.4, 1.7, 1.6, s.stone, 0, 0.85, 0, 0.9); box(g, 2.5, 0.12, 1.7, s.CREAM, 0, 1.72, 0); box(g, 2.46, 0.1, 1.66, s.CREAM, 0, 0.92, 0); hip(g, 2.5, 1.7, 0.7, 1.78, s.hip2);
  box(g, 0.7, 1.3, 0.7, s.stone, 0, 2.6, 0, 0.9); box(g, 0.78, 0.08, 0.78, s.CREAM, 0, 3.26, 0);
  [[0, 0.351, 0], [0.351, 0, PI / 2], [0, -0.351, PI], [-0.351, 0, -PI / 2]].forEach(([x, z, ry]) => plane(g, 0.46, 0.46, s.CLOCK, x, 2.8, z, ry));
  box(g, 0.6, 0.5, 0.6, s.CREAM, 0, 3.55, 0); [[0, 0.301, 0], [0.301, 0, PI / 2], [0, -0.301, PI], [-0.301, 0, -PI / 2]].forEach(([x, z, ry]) => plane(g, 0.22, 0.34, M('#2a2620', '#ffc560', 0.25), x, 3.55, z, ry));
  cyl(g, 0, 0.48, 1.1, M('#3f5a4c'), 0, 4.35, 0, 4).rotation.y = PI / 4; sph(g, 0.06, M('#d9b25a', '#5a4010'), 0, 4.95, 0);
  [-0.45, -0.15, 0.15, 0.45].forEach((x) => cyl(g, 0.06, 0.07, 1.1, s.CREAM, x, 0.6, 1.02));
  tri(g, 1.3, 0.35, s.CREAM, 0, 0, 1.2, 1.06); box(g, 1.3, 0.1, 0.5, s.CREAM, 0, 1.18, 0.96); box(g, 1.3, 0.06, 0.48, s.SNOW, 0, 1.25, 0.96);
  box(g, 1.5, 0.08, 0.6, s.stone2, 0, 0.04, 1.1, 0.6); box(g, 1.3, 0.08, 0.45, s.stone2, 0, 0.12, 1.0, 0.6);
  door(g, 0.42, 0.75, 0, 0.801, '#23324d'); wreath(g, 0, 0.95, 0.84);
  [-0.95, -0.65, 0.65, 0.95].forEach((x) => win(g, 0.2, 0.42, x, 0.5, 0.801)); [-0.95, -0.65, -0.3, 0.3, 0.65, 0.95].forEach((x) => win(g, 0.2, 0.36, x, 1.3, 0.801));
  [-0.4, 0, 0.4].forEach((z) => { win(g, 0.2, 0.4, 1.201, 0.5, z, s.WIN, PI / 2); win(g, 0.2, 0.4, -1.201, 0.5, z, s.WIN, -PI / 2); });
  const T = templates(); [[-0.75, 1.3], [0.75, 1.3]].forEach(([x, z]) => tree(g, T.pine, x, z, 0.45)); pool(g, 0, 1.6, 3.6);
  return [];
};
B.chapel = (g, r) => {
  const s = S();
  box(g, 1.2, 1.3, 1.6, s.stone, 0, 0.65, 0, 0.9); gable(g, { w: 1.2, d: 1.6, h: 0.85, y: 1.3, roof: s.roof.slate, gm: s.stone, gs: 0.9, r });
  box(g, 0.55, 2.6, 0.55, s.stone, 0, 1.3, 0.85, 0.9); cyl(g, 0, 0.42, 1.3, M('#4a5566'), 0, 3.25, 0.85, 4).rotation.y = PI / 4;
  box(g, 0.04, 0.3, 0.04, M('#d9b25a'), 0, 4.05, 0.85); box(g, 0.16, 0.04, 0.04, M('#d9b25a'), 0, 4.1, 0.85);
  win(g, 0.2, 0.34, 0, 2.1, 1.126); door(g, 0.3, 0.56, 0, 1.126, '#6b1f26'); wreath(g, 0, 0.44, 1.16);
  [-0.4, 0.3].forEach((z) => { win(g, 0.16, 0.5, 0.601, 0.8, z, s.LEAD, PI / 2); win(g, 0.16, 0.5, -0.601, 0.8, z, s.LEAD, -PI / 2); });
  pool(g, 0, 1.6, 2.4); return [];
};

// ---------- square & street pieces ----------
function starMesh(p, R, ri, depth, mat) {
  const pos = [0, 0, depth, 0, 0, -depth];
  for (let i = 0; i < 10; i++) { const a = PI / 2 + (i * PI) / 5, rad = i % 2 ? ri : R; pos.push(Math.cos(a) * rad, Math.sin(a) * rad, 0); }
  const idx = []; for (let i = 0; i < 10; i++) { const a = 2 + i, b = 2 + ((i + 1) % 10); idx.push(0, b, a, 1, a, b); }
  const vd = new VertexData(); vd.positions = pos; vd.indices = idx; const n = []; VertexData.ComputeNormals(pos, idx, n); vd.normals = n; vd.uvs = new Array((pos.length / 3) * 2).fill(0);
  const m = new Mesh('star', K.scene); vd.applyToMesh(m); m.parent = p; m.material = mat; return m;
}
const BAUBLE = {};
const bauble = (hex) => { if (BAUBLE[hex]) return BAUBLE[hex]; const m = new StandardMaterial('bauble' + hex, K.scene); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = new Color3(0.9, 0.85, 0.7); m.specularPower = 64; m.emissiveColor = Color3.FromHexString(hex).scale(0.18); return (BAUBLE[hex] = m); };
B.bigtree = (g, r) => {
  const s = S(), H = 3.6, base = 0.45, R0 = 1.2, radAt = (y) => Math.max(0.05, R0 * (1 - (y - base) / (H - 0.1)));
  cyl(g, 0.12, 0.16, 0.6, M('#4b3527'), 0, 0.3, 0, 8);
  // layered, drooping branch skirts with snow on each shelf
  const tiers = 8;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, y = base + t * (H - 0.6), rad = R0 * (1 - t * 0.88), h = 0.75 - t * 0.25;
    const c = cyl(g, 0, rad, h, M(i % 2 ? '#1f5a3c' : '#174a31'), 0, y + h / 2, 0, 18); c.rotation.y = r() * PI;
    const sn = cyl(g, 0, rad * 0.62, h * 0.34, s.SNOW, 0, y + h * 0.78, 0, 18); sn.rotation.y = r() * PI;
  }
  // gold garland and a separate spiral of small lights
  const helix = (turns, off, inset) => { const pts = []; for (let k = 0; k <= 140; k++) { const t = k / 140, y = 0.6 + t * (H - 0.75), a = off + t * PI * 2 * turns; const rd = radAt(y) * inset + 0.04; pts.push(V(Math.cos(a) * rd, y, Math.sin(a) * rd)); } return pts; };
  const gold = new StandardMaterial('tinsel', K.scene); gold.diffuseColor = Color3.FromHexString('#e0b54a'); gold.specularColor = new Color3(1, 0.9, 0.6); gold.specularPower = 32; gold.emissiveColor = Color3.FromHexString('#5a4010');
  tube(g, helix(4.5, 0, 0.86), 0.028, gold, 6);
  const warmBulb = M('#fff1c8', '#ffd98a', 1);
  const lp = helix(5.5, PI, 0.9); for (let k = 2; k < lp.length; k += 2) sph(g, 0.032, k % 10 === 0 ? s.BULB[(k / 10) % 4] : warmBulb, lp[k].x, lp[k].y - 0.03, lp[k].z, 5);
  // shiny baubles
  const cols = ['#b8262e', '#d9a93a', '#2f5d8c', '#b8262e', '#e8e2d6'];
  for (let i = 0; i < 38; i++) { const y = 0.7 + r() * (H - 1.1), a = r() * PI * 2, rd = radAt(y) * 0.88 + 0.02; sph(g, 0.06 + r() * 0.035, bauble(pick(cols, r)), Math.cos(a) * rd, y - 0.05, Math.sin(a) * rd, 8); }
  // five-point star
  const st = node(g, 0, H + 0.3, 0); st.metadata = { keep: true };
  starMesh(st, 0.26, 0.11, 0.06, M('#ffd23f', '#ffb000', 1.2));
  // tree skirt and presents
  const skirt = cyl(g, 1.35, 1.35, 0.03, M('#8e2a2e'), 0, 0.03, 0, 24); skirt.scaling.z = 0.95;
  torus(g, 1.33, 0.03, M('#f4f7fb'), 0, 0.05, 0, 40);
  const wrap = ['#c8323c', '#2d6b4a', '#d9b25a', '#3f6e8c', '#f4f7fb'];
  for (let i = 0; i < 9; i++) { const a = r() * PI * 2, d = 1.0 + r() * 0.35, w = 0.18 + r() * 0.14, b = box(g, w, w * 0.75, w * 0.9, M(pick(wrap, r)), Math.cos(a) * d, w * 0.375 + 0.03, Math.sin(a) * d); b.rotation.y = r(); const rb = box(g, w + 0.008, w * 0.77, 0.03, M(pick(['#f4efe2', '#d9b25a', '#c8323c'], r)), b.position.x, b.position.y, b.position.z); rb.rotation.y = b.rotation.y; }
  pool(g, 0, 0, 4); g.metadata.star = st; return [];
};
B.park = (g, r) => {
  const s = S(), T = templates(); snowman(g, 0.45, 0.35, r); bench(g, -0.35, -0.45); tree(g, T.pine, -0.6, 0.55, 0.55);
  for (let i = 0; i < 4; i++) drift(g, (r() - 0.5) * 2, (r() - 0.5) * 2, 0.5 + r() * 0.4);
  lantern(g, 0.9, 0.9, -0.4); box(g, 0.05, 0.85, 0.05, s.DARK, 0.9, 0.42, -0.4); pool(g, 0.9, -0.4, 2); return [];
};
B.lamp = (g, r) => {
  const s = S(), v = r(), glass = M('#ffe2a0', '#ffc560', 1.3), lamp = (p, x, y, z) => { box(p, 0.15, 0.22, 0.15, glass, x, y, z); cyl(p, 0, 0.13, 0.12, s.DARK, x, y + 0.17, z, 4).rotation.y = PI / 4; cyl(p, 0, 0.11, 0.07, s.SNOW, x, y + 0.22, z, 4).rotation.y = PI / 4; box(p, 0.17, 0.02, 0.17, s.DARK, x, y - 0.12, z); };
  cyl(g, 0.045, 0.055, 1.8, s.DARK, 0, 0.9, 0, 8); cyl(g, 0.1, 0.13, 0.15, s.DARK, 0, 0.075, 0, 8); cyl(g, 0.07, 0.07, 0.06, s.DARK, 0, 0.6, 0, 8);
  if (v < 0.4) { box(g, 0.3, 0.03, 0.03, s.DARK, 0, 1.7, 0); lamp(g, 0, 1.92, 0); }
  else if (v < 0.8) { // double arm, a lantern hanging from each, wreath and bow on the post
    [-1, 1].forEach((sd) => { tube(g, [V(0, 1.7, 0), V(sd * 0.18, 1.82, 0), V(sd * 0.34, 1.8, 0), V(sd * 0.38, 1.74, 0)], 0.018, s.DARK, 5); box(g, 0.01, 0.06, 0.01, s.DARK, sd * 0.38, 1.71, 0); lamp(g, sd * 0.38, 1.56, 0); });
    sph(g, 0.05, s.DARK, 0, 1.86, 0, 6); cyl(g, 0, 0.05, 0.12, s.DARK, 0, 1.95, 0, 6);
  } else { tube(g, [V(0, 1.75, 0), V(0.05, 1.95, 0), V(0.22, 2.02, 0), V(0.36, 1.95, 0), V(0.38, 1.86, 0)], 0.02, s.DARK, 5); lamp(g, 0.38, 1.7, 0); }
  const wz = 0.06; wreath(g, 0, 1.3, wz); const bow = M('#c8323c'); [-1, 1].forEach((sd) => { box(g, 0.07, 0.05, 0.02, bow, sd * 0.04, 1.21, wz + 0.03).rotation.z = sd * 0.4; box(g, 0.025, 0.12, 0.015, bow, sd * 0.025, 1.14, wz + 0.03).rotation.z = sd * 0.25; });
  if (r() < 0.5) { const pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24, a = t * PI * 6; pts.push(V(Math.cos(a) * 0.065, 0.3 + t * 1.3, Math.sin(a) * 0.065)); } tube(g, pts, 0.022, M('#2f6b3f'), 5); }
  pool(g, 0, 0, 4.2); return [];
};
// a chunky market stall: striped pillowy awning, banded barrels, cheese, jars and hanging sausages
B.stall = (g, r) => {
  const s = S(), wd = M('#8a5a36'), dk = M('#5a3a22'), ac = M(pick(AWN, r)), band = M('#3a3a40');
  [[-0.62, -0.32], [0.62, -0.32], [-0.62, 0.34], [0.62, 0.34]].forEach(([x, z]) => box(g, 0.09, 1.35, 0.09, wd, x, 0.675, z));
  box(g, 1.36, 0.55, 0.12, wd, 0, 0.3, 0.38, 0.5); for (let i = 0; i < 6; i++) box(g, 0.2, 0.5, 0.02, i % 2 ? wd : dk, -0.55 + i * 0.22, 0.3, 0.445);
  box(g, 1.4, 0.07, 0.62, dk, 0, 0.6, 0.18); box(g, 1.36, 0.03, 0.58, M('#c9a26a'), 0, 0.645, 0.18);
  for (let i = 0; i < 7; i++) { const st = cyl(g, 0.11, 0.11, 0.98, i % 2 ? M('#f1e8d6') : ac, -0.6 + i * 0.2, 1.42, 0.05, 10); st.rotation.x = PI / 2 + 0.38; st.scaling.set(1, 1, 0.62); }
  for (let i = 0; i < 7; i++) { const d = cyl(g, 0.1, 0.1, 0.025, i % 2 ? M('#f1e8d6') : ac, -0.6 + i * 0.2, 1.26, 0.53, 10, { arc: 0.5 }); d.rotation.set(PI / 2, 0, 0); }
  box(g, 1.3, 0.06, 0.8, s.SNOW, 0, 1.6, -0.02).rotation.x = 0.38; sph(g, 0.4, s.SNOW, 0, 1.62, 0, 8).scaling.set(1.7, 0.22, 0.9);
  tube(g, [V(-0.68, 1.3, 0.52), V(-0.3, 1.18, 0.55), V(0.3, 1.18, 0.55), V(0.68, 1.3, 0.52)], 0.012, M('#c9a26a'), 4);
  for (let i = 0; i < 5; i++) { const x = -0.45 + i * 0.22, l = 0.16 + r() * 0.1; cyl(g, 0.004, 0.004, 0.12, M('#c9a26a'), x, 1.12, 0.5, 3); const sg = sph(g, 0.04, M(pick(['#8a2a22', '#a0402a', '#6b2a1e'], r)), x, 1.06 - l / 2, 0.5, 6); sg.scaling.y = l / 0.08; }
  [[-0.45, 0.12], [-0.25, 0.15]].forEach(([x, z]) => { cyl(g, 0.11, 0.11, 0.08, M('#e8b84a'), x, 0.7, z, 14); cyl(g, 0.112, 0.112, 0.012, M('#b88a2a'), x, 0.7, z, 14); });
  const wedge = cyl(g, 0.1, 0.1, 0.08, M('#f0c860'), -0.05, 0.7, 0.2, 14, { arc: 0.3, enclose: true });
  for (let i = 0; i < 5; i++) { const x = 0.1 + (i % 3) * 0.1, z = 0.08 + ((i / 3) | 0) * 0.12; cyl(g, 0.035, 0.035, 0.09, M(pick(['#c86a2a', '#8a2a3a', '#d9a03a', '#6a8a3a'], r), pick(['#5a2a10', '#401018'], r), 0.4), x, 0.71, z, 8); cyl(g, 0.038, 0.038, 0.02, M('#d9d2c2'), x, 0.765, z, 8); }
  [[0.5, 0.12]].forEach(([x, z]) => { for (let k = 0; k < 7; k++) sph(g, 0.04, M(k % 2 ? '#b8322c' : '#d9a23a'), x + (k % 3 - 1) * 0.07, 0.7 + (k > 4 ? 0.06 : 0), z + ((k / 3) | 0) * 0.06 - 0.06, 6); });
  const barrel = (x, z, h) => { cyl(g, 0.17, 0.17, h, M('#8a5a2e'), x, h / 2, z, 12).scaling.set(1, 1, 1); cyl(g, 0.155, 0.155, 0.005, dk, x, h, z, 12); [0.18, 0.82].forEach((t) => torus(g, 0.175, 0.018, band, x, h * t, z, 14)); cyl(g, 0.16, 0.16, 0.03, s.SNOW, x, h + 0.02, z, 12); };
  barrel(0.95, 0.35, 0.46); barrel(1.0, -0.05, 0.4); barrel(-0.95, 0.3, 0.44);
  for (let i = 0; i < 3; i++) { const c = torus(g, 0.12 - i * 0.03, 0.022, M('#c9a26a'), -0.95, 0.47 + i * 0.03, 0.3, 12); }
  box(g, 0.34, 0.26, 0.3, M('#9a7044'), -0.95, 0.13, -0.15); box(g, 0.36, 0.04, 0.32, s.SNOW, -0.95, 0.28, -0.15);
  sign(g, pick(['Market', 'Cheese & Jars', 'Fresh Today', 'Sausages', 'Winter Market'], r), 0.7, 0.16, pick(['#2b3d2f', '#4a1f24', '#23324d'], r), '#f1e3c2', 0, 1.0, 0.39, 0, 'bold 54px Georgia,serif');
  const v = person(r); v.parent = g; v.position.set(0.1, 0, -0.2); lantern(g, 0.55, 1.05, 0.4); pool(g, 0, 0.6, 2.6);
  return [];
};
B.bunting = (g, r) => {
  const s = S(), cols = pick([['#c8323c', '#f1e8d6', '#2d6b4a'], ['#c8323c', '#d9b25a'], ['#23324d', '#f1e8d6', '#c8323c'], ['#2d6b4a', '#d9b25a', '#c8323c', '#3f6e8c']], r), pts = [];
  [-1.45, 1.45].forEach((x) => { cyl(g, 0.035, 0.04, 2.2, s.DARK, x, 1.1, 0, 6); sph(g, 0.05, s.SNOW, x, 2.22, 0, 5); });
  for (let i = 0; i <= 18; i++) { const t = i / 18, x = -1.45 + 2.9 * t, y = 2.1 - 0.5 * 4 * t * (1 - t); pts.push(V(x, y, 0)); if (i && i < 18) { const f = tri(g, 0.13, 0.2, M(cols[i % cols.length]), 0, x, y, 0); f.rotation.z = PI; f.rotation.y = (r() - 0.5) * 0.4; } }
  tube(g, pts, 0.008, M('#d9d2c2'), 3); return [];
};
B.snowman = (g, r) => { snowman(g, 0, 0, r); drift(g, 0.1, -0.05, 0.9); return []; };
B.bench = (g, r) => { bench(g, 0, 0); if (r() < 0.5) box(g, 0.2, 0.06, 0.16, M(pick(['#c8323c', '#2d6b4a', '#3f6e8c'], r)), -0.18, 0.3, 0.02); return []; };
B.lights = (g) => {
  const s = S(), pts = []; [-1.45, 1.45].forEach((x) => cyl(g, 0.035, 0.04, 2.2, s.DARK, x, 1.1, 0, 6));
  for (let i = 0; i <= 22; i++) { const t = i / 22, x = -1.45 + 2.9 * t, y = 2.12 - 0.55 * 4 * t * (1 - t); pts.push(V(x, y, 0)); if (i && i < 22) sph(g, 0.045, s.BULB[i % 4], x, y - 0.06, 0, 6); }
  tube(g, pts, 0.008, s.DARK, 3); return [];
};
B.rink = (g) => {
  const s = S();
  cyl(g, 1, 1, 0.1, s.RINK, 0, 0.05, 0, 40).scaling.set(1.75, 1, 1.4);
  cyl(g, 1.03, 1.03, 0.24, s.BOARDS, 0, 0.12, 0, 48, { cap: Mesh.NO_CAP }).scaling.set(1.75, 1, 1.4);
  torus(g, 1.03, 0.03, M('#c8323c'), 0, 0.25, 0, 56).scaling.set(1.75, 1, 1.4);
  [0, PI / 2, PI, PI * 1.5].forEach((a) => { const x = Math.cos(a) * 1.95, z = Math.sin(a) * 1.6; cyl(g, 0.04, 0.04, 1.1, s.DARK, x, 0.55, z, 6); sph(g, 0.09, s.LANTERN, x, 1.12, z); pool(g, x, z, 2); });
  bench(g, -1.3, -1.9);
  const sk = []; for (let i = 0; i < 5; i++) { const p = person(rng(i * 97 + 5)); p.parent = g; p.metadata.keep = true; sk.push({ g: p, a: i * PI * 0.4 + Math.random(), r: 0.45 + (i % 2) * 0.28, sp: 0.3 + Math.random() * 0.2 }); }
  g.metadata.skaters = sk; return [];
};
B.gazebo = (g, r) => {
  const s = S(), wh = M('#f2efe8');
  cyl(g, 1.25, 1.3, 0.25, s.stone2, 0, 0.125, 0, 8); cyl(g, 1.16, 1.16, 0.04, s.SNOW, 0, 0.27, 0, 8); box(g, 0.6, 0.12, 0.4, s.stone2, 0, 0.06, 1.35, 0.6);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, x = Math.cos(a) * 1.05, z = Math.sin(a) * 1.05; cyl(g, 0.045, 0.045, 1.2, wh, x, 0.87, z, 6); }
  torus(g, 1.05, 0.025, wh, 0, 0.6, 0, 8).rotation.y = PI / 8;
  cyl(g, 1.4, 1.4, 0.08, M('#3f5a4c'), 0, 1.5, 0, 8).rotation.y = PI / 8; cyl(g, 0, 1.45, 0.8, M('#3f5a4c'), 0, 1.94, 0, 8).rotation.y = PI / 8;
  cyl(g, 0, 1.25, 0.62, s.SNOW, 0, 2.06, 0, 8).rotation.y = PI / 8; sph(g, 0.07, M('#d9b25a', '#5a4010'), 0, 2.42, 0);
  for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; sph(g, 0.04, s.BULB[i % 4], Math.cos(a) * 1.42, 1.42, Math.sin(a) * 1.42, 4); }
  [[-0.3, 0], [0.35, -0.2]].forEach(([x, z], i) => { const p = person(rng(i * 7 + 3)); p.parent = g; p.position.set(x, 0.29, z); });
  box(g, 0.04, 0.4, 0.04, s.DARK, 0, 0.49, 0.3); box(g, 0.2, 0.02, 0.15, M('#f4efe2'), 0, 0.7, 0.3).rotation.x = -0.5;
  pool(g, 0, 0, 4, 0.29); return [];
};
B.cocoa = (g, r) => {
  const s = S(), wd = M('#7a5236');
  box(g, 1.1, 0.55, 0.5, wd, 0, 0.275, 0); box(g, 1.2, 0.05, 0.6, M('#5a3a26'), 0, 0.57, 0.05); [[-0.52, -0.22], [0.52, -0.22], [-0.52, 0.22], [0.52, 0.22]].forEach(([x, z]) => box(g, 0.05, 0.85, 0.05, wd, x, 0.98, z));
  for (let i = 0; i < 6; i++) box(g, 0.2, 0.03, 0.78, i % 2 ? s.SNOW : M('#c8323c'), -0.5 + i * 0.2, 1.43, 0).rotation.x = -0.12; box(g, 1.2, 0.05, 0.7, s.SNOW, 0, 1.48, -0.02);
  sign(g, 'Hot Cocoa', 0.8, 0.2, '#6b1f26', '#f1e3c2', 0, 1.24, 0.3);
  [-0.3, 0.05].forEach((x) => cyl(g, 0.08, 0.07, 0.13, M('#3a3a3a'), x, 0.66, 0)); [0.3, 0.38, 0.46].forEach((x, i) => cyl(g, 0.025, 0.022, 0.05, M(['#c8323c', '#f4f7fb', '#3f6e8c'][i]), x, 0.62, 0.15, 6));
  const v = person(r); v.parent = g; v.position.set(0, 0, -0.5); lantern(g, 0.45, 1.15, 0.26); pool(g, 0, 0.7, 2.4);
  return [V(-0.3, 0.8, 0)];
};
B.chestnut = (g, r) => {
  const s = S();
  box(g, 0.7, 0.35, 0.45, M('#2c4a36'), 0, 0.45, 0); [-0.25, 0.25].forEach((z) => torus(g, 0.2, 0.03, s.WOOD, -0.1, 0.2, z).rotation.x = PI / 2); [-0.15, 0.15].forEach((z) => box(g, 0.5, 0.03, 0.03, s.WOOD, 0.55, 0.48, z));
  cyl(g, 0.14, 0.1, 0.12, s.DARK, -0.1, 0.7, 0); cyl(g, 0.12, 0.12, 0.02, M('#ff6a1a', '#ff4a00', 1.4), -0.1, 0.77, 0);
  cyl(g, 0.012, 0.012, 1, s.DARK, 0.2, 1, 0, 4); cyl(g, 0, 0.55, 0.26, M('#c8323c'), 0.2, 1.5, 0, 8); cyl(g, 0, 0.45, 0.2, s.SNOW, 0.2, 1.56, 0, 8);
  sign(g, 'Roast Chestnuts', 0.5, 0.12, '#f1e3c2', '#4a1f24', 0, 0.45, 0.231, 0, 'bold 54px Georgia,serif');
  const v = person(r); v.parent = g; v.position.set(0.25, 0, -0.45); pool(g, -0.1, 0, 1.8);
  g.metadata.sparks = [V(-0.1, 0.82, 0)];
  return [V(-0.1, 0.9, 0)];
};
B.treelot = (g, r) => {
  const s = S(), wd = M('#7a5a3e'), T = templates();
  const posts = [[-1.5, -1.1], [1.5, -1.1], [1.5, 1.1], [0.45, 1.1], [-0.45, 1.1], [-1.5, 1.1]], edges = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 0]];
  posts.forEach(([x, z]) => { box(g, 0.06, 1.25, 0.06, wd, x, 0.62, z); sph(g, 0.05, s.SNOW, x, 1.27, z, 4); });
  edges.forEach(([a, b]) => {
    const [x1, z1] = posts[a], [x2, z2] = posts[b], len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(-(z2 - z1), x2 - x1);
    [0.2, 0.4].forEach((y) => { box(g, len, 0.05, 0.04, wd, (x1 + x2) / 2, y, (z1 + z2) / 2).rotation.y = ang; });
    for (let i = 1; i < 10; i++) { const t = i / 10, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = 1.18 - 0.3 * 4 * t * (1 - t); sph(g, 0.04, s.BULB[i % 4], x, y, z, 4); }
  });
  for (let i = 0; i < 9; i++) { const m = tree(g, r() < 0.5 ? T.pine : T.spruce, -0.9 + (i % 3) * 0.8 + (r() - 0.5) * 0.2, -0.6 + ((i / 3) | 0) * 0.55, 0.42 + r() * 0.18, r() * PI); m.rotation.x = (r() - 0.5) * 0.3; m.rotation.z = (r() - 0.5) * 0.3; }
  box(g, 0.7, 0.6, 0.5, M('#8a3a2e'), -1.0, 0.3, 0.7); box(g, 0.8, 0.06, 0.6, s.SNOW, -1.0, 0.63, 0.7);
  sign(g, 'Christmas Trees', 0.6, 0.14, '#2b3d2f', '#f1e3c2', -1.0, 0.48, 0.951, 0, 'bold 50px Georgia,serif');
  const v = person(r); v.parent = g; v.position.set(0.1, 0, 0.85); pool(g, 0, 0.4, 4); return [];
};
B.carolers = (g, r) => {
  const s = S(), sway = [];
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42, p = person(rng((r() * 1e9) | 0), true); p.parent = g; p.metadata.keep = true; p.position.set(Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65 + 0.4); p.rotation.y = -a * 0.6; sway.push(p); }
  cyl(g, 0.015, 0.015, 1.05, s.DARK, 0.85, 0.52, 0.1, 4); box(g, 0.1, 0.13, 0.1, M('#ffe2a0', '#ffc560', 1.3), 0.85, 1.08, 0.1); pool(g, 0, 0, 2.4);
  g.metadata.sway = sway; return [];
};
B.pine = (g, r) => { const T = templates(), s = 0.7 + r() * 0.9; tree(g, r() < 0.45 ? T.spruce : T.pine, 0, 0, s, r() * PI, 1 + r() * 0.35); return []; };
B.bare = (g, r) => { const T = templates(); tree(g, pick(T.bare, r), 0, 0, 1 + r() * 0.5, r() * PI * 2); return []; };
B.birch = (g, r) => { const T = templates(); for (let i = 0; i < 1 + ((r() * 3) | 0); i++) { const m = tree(g, pick(T.birch, r), (r() - 0.5) * 0.6, (r() - 0.5) * 0.6, 0.9 + r() * 0.5, r() * PI * 2); m.rotation.x = (r() - 0.5) * 0.15; m.rotation.z = (r() - 0.5) * 0.15; } return []; };

const VARIED = { stone: 1, wine: 1, tea: 1, cottage: 1, townhouses: 1, inn: 1, shop: 1, chapel: 1, townhall: 1 };
// give each building its own walls, roof, trim and height from its style
function restyle(root, type, smoke) {
  const s = S(), v = s.VAR, map = new Map([[s.stucco, v.stucco[ST.st]], [s.stucco2, v.stucco[(ST.st + 4) % v.stucco.length]], [s.brick, v.brick[ST.br]], [s.stone, v.stone[ST.sn]], [s.WOOD, v.trim[ST.trim]], [s.hip, v.hip[ST.roof]], [s.hip2, v.hip[(ST.roof + 2) % v.hip.length]]]);
  Object.values(s.roof).forEach((m) => map.set(m, v.roof[ST.roof]));
  if (type === 'stone') map.set(s.stone2, v.stone[ST.sn]);
  if (ST.lead) map.set(s.WIN, s.LEAD);
  root.getChildMeshes(false).forEach((m) => { const n = map.get(m.material); if (n) m.material = n; });
  const hs = type === 'townhouses' ? 1 : type === 'chapel' || type === 'townhall' ? 1 + (ST.hs - 1) * 0.5 : ST.hs;
  root.getChildren().forEach((c) => { if (c.metadata && c.metadata.keep) return; c.position.y *= hs; c.scaling.y *= hs; });
  smoke.forEach((p) => (p.y *= hs));
}
// build a piece: returns root node with metadata (smoke points, animated parts)
export function buildPiece(type, sd) {
  const r = rng(sd), root = new TransformNode(type, K.scene); root.metadata = {};
  R = rng(Math.floor(r() * 1e9)); ST = styleOf(type, sd);
  const smoke = B[type](root, r) || [];
  if (VARIED[type]) restyle(root, type, smoke);
  root.metadata.lights = LIGHTS[type] || [];
  root.metadata.smoke = smoke;
  return root;
}
export const hasModel = (t) => !!B[t];

// ---------- lived-in details placed around pieces ----------
const signCache = {};
const boardMat = (text) => {
  if (signCache[text]) return signCache[text];
  const m = new StandardMaterial('board', K.scene); m.diffuseTexture = signTex(text, '#2b2420', '#f4efe2', 'bold 60px Georgia,serif'); m.specularColor.set(0, 0, 0); m.backFaceCulling = false; m.emissiveColor.set(0.15, 0.13, 0.1);
  return (signCache[text] = m);
};
const BOARDS = ['Open', 'Fresh Bread', 'Mulled Wine', 'Hot Pies', 'Toys & Gifts', 'Warm Welcome', 'Sale', 'Rooms'];
export const DECOR = {
  bush: { rad: 0.35, b: (p, r) => { const s = S(), n = 2 + ((r() * 2) | 0); for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 0.35, z = (r() - 0.5) * 0.3, k = 0.16 + r() * 0.1; sph(p, k, M('#2f6b47'), x, k * 0.8, z, 7).scaling.y = 0.85; const c = sph(p, k * 0.9, s.SNOW, x, k * 1.3, z, 6); c.scaling.y = 0.5; } if (r() < 0.35) for (let i = 0; i < 6; i++) { const a = r() * PI * 2; sph(p, 0.025, s.BULB[i % 4], Math.cos(a) * 0.22, 0.12 + r() * 0.15, Math.sin(a) * 0.2, 4); } } },
  smallPine: { rad: 0.35, b: (p, r) => { const T = templates(); tree(p, r() < 0.5 ? T.pine : T.spruce, 0, 0, 0.3 + r() * 0.2, r() * PI); } },
  planter: { rad: 0.25, b: (p, r) => { const s = S(); cyl(p, 0.14, 0.11, 0.2, r() < 0.5 ? s.stone2 : M('#5a3a26'), 0, 0.1, 0); cyl(p, 0.13, 0.13, 0.02, s.SNOW, 0, 0.2, 0); const T = templates(); tree(p, T.spruce, 0, 0.18, 0.28 + r() * 0.08); for (let i = 0; i < 6; i++) { const a = i * 1.1, y = 0.3 + i * 0.06; sph(p, 0.022, s.BULB[i % 4], Math.cos(a) * (0.13 - i * 0.015), y, Math.sin(a) * (0.13 - i * 0.015), 4); } } },
  mailbox: { rad: 0.2, b: (p, r) => { const s = S(); box(p, 0.05, 0.5, 0.05, s.WOOD, 0, 0.25, 0); box(p, 0.14, 0.12, 0.22, M(r() < 0.5 ? '#2c3e66' : '#9e2a2a'), 0, 0.55, 0); box(p, 0.15, 0.03, 0.23, s.SNOW, 0, 0.62, 0); box(p, 0.015, 0.1, 0.03, M('#c8323c'), 0.08, 0.6, 0.05); } },
  woodpile: { rad: 0.4, b: (p, r) => { const s = S(); let k = 0; for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) { const l = cyl(p, 0.055, 0.055, 0.5, M(r() < 0.5 ? '#6b4a2e' : '#7a5636'), (i - (3 - row) / 2) * 0.115, 0.055 + row * 0.1, 0, 7); l.rotation.x = PI / 2; k++; } box(p, 0.45, 0.04, 0.5, s.SNOW, 0, 0.33, 0); } },
  sled: { rad: 0.3, b: (p) => { const s = S(); for (let i = 0; i < 3; i++) box(p, 0.05, 0.02, 0.42, M('#9e2a2a'), -0.08 + i * 0.08, 0.1, 0); [-0.1, 0.1].forEach((x) => tube(p, [V(x, 0.02, -0.22), V(x, 0.02, 0.18), V(x, 0.08, 0.25), V(x, 0.11, 0.2)], 0.012, s.DARK, 4)); box(p, 0.24, 0.02, 0.3, s.SNOW, 0, 0.115, -0.02); } },
  snowman: { rad: 0.3, b: (p, r) => { const n = node(p); n.scaling.setAll(0.75); snowman(n, 0, 0, r); } },
  snowfamily: { rad: 0.45, b: (p, r) => { const n = node(p); n.scaling.setAll(0.7); snowman(n, -0.22, 0, r); const k = snowman(n, 0.2, 0.05, r); k.scaling.scaleInPlace(0.62); if (r() < 0.5) { const c = snowman(n, 0.45, -0.05, r); c.scaling.scaleInPlace(0.45); } } },
  shovel: { rad: 0.35, b: (p, r) => { const s = S(); sph(p, 0.3, s.SNOW, 0, 0, 0, 8).scaling.set(1, 0.55, 0.8); const sv = node(p, 0.08, 0.12, 0); sv.rotation.z = -0.35 + (r() - 0.5) * 0.3; box(sv, 0.025, 0.7, 0.025, M('#7a5a3e'), 0, 0.35, 0); box(sv, 0.16, 0.2, 0.02, M(pick(['#c8323c', '#3f6e8c', '#7d8794'], r)), 0, 0.02, 0.01); box(sv, 0.1, 0.025, 0.04, s.DARK, 0, 0.71, 0); } },
  snowballs: { rad: 0.25, b: (p, r) => { const s = S(); [[0, 0], [0.12, 0], [0.06, 0.1], [0.06, 0.04]].forEach(([x, z], i) => sph(p, 0.065, s.SNOW, x - 0.06, i === 3 ? 0.15 : 0.06, z - 0.04, 7)); } },
  wheelbarrow: { rad: 0.35, b: (p, r) => { const s = S(), wd = M('#6b4a2e'); const n = node(p); n.rotation.x = -0.12; box(n, 0.3, 0.14, 0.4, wd, 0, 0.24, 0); box(n, 0.27, 0.06, 0.37, s.SNOW, 0, 0.32, 0); [-0.1, 0.1].forEach((x) => box(n, 0.03, 0.03, 0.4, s.WOOD, x, 0.18, -0.3)); const w = torus(n, 0.08, 0.02, s.DARK, 0, 0.1, 0.24, 10); w.rotation.z = PI / 2; [-0.1, 0.1].forEach((x) => box(n, 0.03, 0.18, 0.03, s.WOOD, x, 0.09, -0.12)); if (r() < 0.6) for (let i = 0; i < 3; i++) { const l = cyl(n, 0.035, 0.035, 0.3, M('#7a5636'), (i - 1) * 0.08, 0.36, 0, 6); l.rotation.x = PI / 2; } } },
  reindeer: { rad: 0.35, b: (p, r) => { const wd = M('#a07a52'), n = node(p); n.scaling.setAll(0.8 + r() * 0.3); box(n, 0.12, 0.12, 0.36, wd, 0, 0.42, 0); [[-0.04, 0.13], [0.04, 0.13], [-0.04, -0.13], [0.04, -0.13]].forEach(([x, z]) => box(n, 0.03, 0.36, 0.03, wd, x, 0.18, z)); const nk = box(n, 0.06, 0.2, 0.06, wd, 0, 0.55, 0.17); nk.rotation.x = 0.4; box(n, 0.08, 0.08, 0.14, wd, 0, 0.66, 0.24); sph(n, 0.022, M('#c8323c', '#ff3030', 0.6), 0, 0.66, 0.32, 5); [-1, 1].forEach((sd) => { segment(n, V(sd * 0.03, 0.7, 0.2), V(sd * 0.1, 0.85, 0.17), 0.008, 0.006, M('#5a3b26'), 4); segment(n, V(sd * 0.08, 0.8, 0.18), V(sd * 0.14, 0.86, 0.22), 0.006, 0.005, M('#5a3b26'), 4); }); box(n, 0.13, 0.025, 0.3, S().SNOW, 0, 0.49, 0); for (let i = 0; i < 5; i++) sph(n, 0.018, S().BULB[i % 4], (r() - 0.5) * 0.12, 0.47, -0.15 + i * 0.07, 4); } },
  feeder: { rad: 0.2, b: (p, r) => { const s = S(); box(p, 0.04, 1.0, 0.04, s.WOOD, 0, 0.5, 0); box(p, 0.26, 0.03, 0.2, M('#6b4a2e'), 0, 1.0, 0); const pv = node(p, 0, 1.12, 0); [-1, 1].forEach((sd) => { const q = box(pv, 0.18, 0.02, 0.26, s.SNOW, sd * 0.07, 0, 0); q.rotation.z = -sd * 0.5; }); for (let i = 0; i < 2; i++) { const b = sph(p, 0.03, M(r() < 0.5 ? '#c8323c' : '#5a6b7a'), (r() - 0.5) * 0.16, 1.05, (r() - 0.5) * 0.1, 5); b.scaling.z = 1.4; } } },
  potTree: { rad: 0.25, b: (p, r) => { const s = S(); cyl(p, 0.16, 0.12, 0.22, M(pick(['#8a3a2e', '#5a3a26', '#7d8794'], r)), 0, 0.11, 0); const T = templates(); tree(p, T.spruce, 0, 0.2, 0.36 + r() * 0.1); for (let i = 0; i < 8; i++) { const a = i * 1.3, y = 0.35 + i * 0.07, rd = 0.18 - i * 0.018; sph(p, 0.02, i % 2 ? M('#fff1c8', '#ffd98a', 1) : s.BULB[i % 4], Math.cos(a) * rd, y, Math.sin(a) * rd, 4); } } },
  birdhouse: { rad: 0.2, b: (p, r) => { const s = S(); box(p, 0.04, 0.8, 0.04, s.WOOD, 0, 0.4, 0); box(p, 0.16, 0.16, 0.14, M(r() < 0.5 ? '#c7843b' : '#3f6e8c'), 0, 0.88, 0); const pv = node(p, 0, 0.99, 0); [-1, 1].forEach((sd) => { const q = box(pv, 0.12, 0.02, 0.18, s.SNOW, sd * 0.05, 0, 0); q.rotation.z = -sd * 0.6; }); } },
  lanternPost: { rad: 0.2, b: (p) => { const s = S(); box(p, 0.05, 1.0, 0.05, s.DARK, 0, 0.5, 0); lantern(p, 0, 1.08, 0); cyl(p, 0, 0.08, 0.05, s.SNOW, 0, 1.2, 0, 4); pool(p, 0, 0, 1.8); } },
  presents: { rad: 0.3, b: (p, r) => { const cols = ['#c8323c', '#2d6b4a', '#d9b25a', '#3f6e8c', '#f4f7fb']; const n = 2 + ((r() * 2) | 0); for (let i = 0; i < n; i++) { const w = 0.12 + r() * 0.1, x = (r() - 0.5) * 0.3, z = (r() - 0.5) * 0.25; box(p, w, w * 0.8, w, M(pick(cols, r)), x, w * 0.4, z).rotation.y = r(); box(p, w + 0.005, w * 0.82, 0.02, M('#f4efe2'), x, w * 0.4, z); } } },
  barrel: { rad: 0.15, b: (p) => { const s = S(); cyl(p, 0.1, 0.1, 0.22, M('#7a4e2a'), 0, 0.11, 0); cyl(p, 0.105, 0.105, 0.03, s.DARK, 0, 0.16, 0); cyl(p, 0.1, 0.1, 0.02, s.SNOW, 0, 0.225, 0); } },
  crates: { rad: 0.3, b: (p, r) => { const s = S(), wd = M('#8a6a44'); const n = 1 + ((r() * 3) | 0); for (let i = 0; i < n; i++) { const top = i === 2, x = top ? 0 : (i - 0.5) * 0.26, y = top ? 0.32 : 0.1; box(p, 0.24, 0.2, 0.22, wd, x, y, 0).rotation.y = (r() - 0.5) * 0.3; if (!top && r() < 0.6) for (let k = 0; k < 4; k++) sph(p, 0.035, M(r() < 0.5 ? '#b8322c' : '#d9a23a'), x + (r() - 0.5) * 0.14, 0.21, (r() - 0.5) * 0.12, 5); } box(p, 0.26, 0.03, 0.24, s.SNOW, n > 2 ? 0 : -0.13, n > 2 ? 0.43 : 0.215, 0); } },
  sign: { rad: 0.25, b: (p, r) => { const s = S(), m = boardMat(pick(BOARDS, r)); [-1, 1].forEach((sd) => { const pv = node(p, 0, 0, sd * 0.06); pv.rotation.x = sd * 0.22; plane(pv, 0.32, 0.42, m, 0, 0.22, sd * 0.012, sd > 0 ? 0 : PI); box(pv, 0.34, 0.44, 0.015, M('#3a2a20'), 0, 0.22, 0); }); box(p, 0.3, 0.02, 0.1, s.SNOW, 0, 0.46, 0); } },
  bench: { rad: 0.4, b: (p) => bench(p, 0, 0) },
  notice: { rad: 0.3, b: (p, r) => { const s = S(); [-0.25, 0.25].forEach((x) => box(p, 0.05, 1.0, 0.05, s.WOOD, x, 0.5, 0)); box(p, 0.55, 0.4, 0.04, M('#6b4a2e'), 0, 0.72, 0); for (let i = 0; i < 4; i++) box(p, 0.1, 0.13, 0.01, M(pick(['#f4efe2', '#e8d8a8', '#d9e4f0'], r)), -0.18 + i * 0.12, 0.72 + (r() - 0.5) * 0.12, 0.025); box(p, 0.6, 0.04, 0.12, s.SNOW, 0, 0.94, 0); } },
  rocks: { rad: 0.3, b: (p, r) => { const s = S(); for (let i = 0; i < 2 + ((r() * 2) | 0); i++) { const k = 0.1 + r() * 0.12, x = (r() - 0.5) * 0.3, z = (r() - 0.5) * 0.3; sph(p, k, M('#7d7a74'), x, k * 0.3, z, 6).scaling.y = 0.6; const c = sph(p, k * 0.85, s.SNOW, x, k * 0.55, z, 6); c.scaling.y = 0.35; } } },
  sack: { rad: 0.15, b: (p) => { sph(p, 0.12, M('#a88b62'), 0, 0.11, 0, 7).scaling.set(1, 1.2, 0.9); cyl(p, 0.03, 0.05, 0.06, M('#8a6f4a'), 0, 0.25, 0, 6); } },
  stool: { rad: 0.15, b: (p) => { const s = S(); cyl(p, 0.12, 0.12, 0.04, M('#7a5236'), 0, 0.3, 0); [0, 1, 2].forEach((i) => { const a = i * 2.1; box(p, 0.03, 0.3, 0.03, s.WOOD, Math.cos(a) * 0.08, 0.15, Math.sin(a) * 0.08); }); } },
  customer: { rad: 0.2, b: (p, r) => { const v = person(r); v.parent = p; v.rotation.y = PI; } },
  milkcans: { rad: 0.2, b: (p) => { [[-0.07, 0], [0.08, 0.04]].forEach(([x, z]) => { cyl(p, 0.07, 0.08, 0.26, M('#9aa3ad'), x, 0.13, z); cyl(p, 0.04, 0.05, 0.05, M('#9aa3ad'), x, 0.29, z); }); } },
};
export function buildDecor(kind, r) { const root = new TransformNode('decor', K.scene); DECOR[kind].b(root, r); return root; }

// warm points of light the lighting rig can borrow (local to each piece)
const LIGHTS = { stall: [V(0.4, 1.1, 0.6)], bigtree: [V(0, 1.8, 0)], gazebo: [V(0, 1.3, 0)], inn: [V(0, 0.8, 1.2)], townhall: [V(0, 1, 1.7)], cocoa: [V(0, 1.1, 0.5)], chestnut: [V(-0.1, 1, 0.2)], shop: [V(0, 0.8, 1.2)], tea: [V(0, 0.9, 1)], wine: [V(0, 0.8, 1)], stone: [V(0.15, 0.6, 1.1)], cottage: [V(0, 0.6, 1)], lamp: [V(0, 1.85, 0)], rink: [V(0, 1.2, 0)], carolers: [V(0.85, 1.05, 0.3)], chapel: [V(0, 0.8, 1.6)], townhouses: [V(0, 0.8, 1)] };

export function dog(r) {
  const o = new TransformNode('dog', K.scene), parts = [], col = pick(['#8a5a2e', '#2b2622', '#c9a36a', '#f0ead8', '#6b4a2e'], r);
  const c = (m, cc = col) => { parts.push(colorize(m, cc)); return m; };
  c(box(o, 0.12, 0.11, 0.3, null, 0, 0.17, 0)); c(box(o, 0.1, 0.1, 0.12, null, 0, 0.25, 0.17)); c(box(o, 0.06, 0.05, 0.06, null, 0, 0.23, 0.25)); c(box(o, 0.03, 0.05, 0.03, null, -0.04, 0.31, 0.15), '#3a2a20'); c(box(o, 0.03, 0.05, 0.03, null, 0.04, 0.31, 0.15), '#3a2a20');
  if (r() < 0.5) c(box(o, 0.125, 0.03, 0.04, null, 0, 0.22, 0.12), '#c8323c');
  const body = Mesh.MergeMeshes(parts, true, true); body.material = K.mats.VC; body.parent = o; body.isPickable = false;
  const legs = [[-0.04, 0.1], [0.04, 0.1], [-0.04, -0.1], [0.04, -0.1]].map(([x, z]) => { const pv = node(o, x, 0.12, z); colorize(box(pv, 0.03, 0.12, 0.03, null, 0, -0.06, 0), col); return pv; });
  const tail = node(o, 0, 0.2, -0.15); colorize(box(tail, 0.025, 0.025, 0.1, null, 0, 0.03, -0.04), col).rotation.x = -0.6;
  o.metadata = { legs, tail }; return o;
}
export function bird() {
  const o = new TransformNode('bird', K.scene); colorize(sph(o, 0.04, null, 0, 0, 0, 5), '#2b2f3a').scaling.z = 1.6;
  const wings = [-1, 1].map((sd) => { const pv = node(o, sd * 0.02, 0, 0); const w = MeshBuilder.CreatePlane('w', { width: 0.12, height: 0.06, sideOrientation: Mesh.DOUBLESIDE }, K.scene); w.parent = pv; w.position.x = sd * 0.06; w.rotation.x = PI / 2; colorize(w, '#2b2f3a'); return pv; });
  o.metadata = { wings }; return o;
}
