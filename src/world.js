// The village world: terrain, lanes, placed pieces, townsfolk, sleighs, smoke and saving.
import { Color4, Matrix, Mesh, MeshBuilder, ParticleSystem, TransformNode, Quaternion, StandardMaterial, Color3, Vector3, VertexBuffer, VertexData, Curve3 } from './bjs.js';
import { K, PI, V, rng, vnoise, ss, colorize, bake, glowTex, jit, P, normalOf, tex } from './kit.js';
import { XDEF, XREC, XTRADE_REC, XGROUPS, YARD_EXTRAS, role } from './more.js';
import { TRADES } from './models.js';
import { buildPiece, templates, person, sleigh, buildDecor, DECOR, dog, styleDistance, tradeFor } from './models.js';

export const LIM = 28;
export const DEF = {
  // hit: the box (local x0, x1, z0, z1) that another building may not overlap: walls, eaves, chimneys and porches
  stone: { label: 'Stone cottage', sw: '#9b9a94', r: 1.6, foot: [1.7, 1.3], hit: [-1.45, 0.97, -0.8, 0.76], plinth: 1, pop: 2, door: 0.15, deco: 'house' },
  wine: { label: 'Wine merchant', sw: '#566f4c', r: 1.2, foot: [1.5, 1.3], hit: [-0.94, 1.05, -0.84, 0.84], plinth: 1, pop: 2, door: 0.32, deco: 'shop' },
  tea: { label: 'Tea shoppe', sw: '#d8c3a0', r: 1.25, foot: [1.4, 1.2], hit: [-0.97, 1.0, -0.66, 0.9], plinth: 1, pop: 2, door: 0.34, deco: 'shop' },
  cottage: { label: 'Cottage', sw: '#b5473a', r: 1.05, foot: [1.35, 1.15], hit: [-0.78, 0.78, -0.7, 0.95], plinth: 1, pop: 2, door: 0, deco: 'house' },
  townhouses: { label: 'Townhouses', sw: '#7a4a3a', r: 1.75, foot: [3, 1.15], hit: [-1.55, 1.55, -0.62, 0.66], plinth: 1, pop: 3, door: -0.22, deco: 'house' },
  inn: { label: 'Inn', sw: '#5e4637', r: 1.6, foot: [2.5, 1.3], hit: [-1.4, 1.4, -0.8, 0.95], plinth: 1, pop: 3, door: 0, deco: 'inn' },
  shop: { label: 'Shop', sw: '#8e3b2b', r: 1.2, foot: [1.75, 1.35], hit: [-0.93, 0.93, -0.72, 1.1], plinth: 1, pop: 1, door: 0.55, deco: 'shop' },
  chapel: { label: 'Chapel', sw: '#b9a98c', r: 1.45, foot: [1.3, 2.3], hit: [-0.76, 0.76, -0.98, 1.15], plinth: 1, pop: 2, door: 0, deco: 'civic' },
  townhall: { label: 'Town hall', sw: '#e8e2d6', r: 1.75, foot: [2.5, 2.4], hit: [-1.26, 1.26, -0.86, 1.4], plinth: 1, pop: 2, door: 0, deco: 'civic' },
  gazebo: { label: 'Bandstand', sw: '#3f5a4c', r: 1.45, door: 0, dz: 1.55, deco: 'square' },
  bigtree: { label: 'Town tree', sw: '#2a7a4b', r: 1.55, deco: 'tree' },
  cocoa: { label: 'Cocoa stand', sw: '#6b1f26', r: 0.58, street: 1, deco: 'vendor' },
  chestnut: { label: 'Chestnut cart', sw: '#2c4a36', r: 0.52, street: 1, deco: 'vendor' },
  treelot: { label: 'Tree lot', sw: '#1f553b', r: 1.75 },
  carolers: { label: 'Carolers', sw: '#c8323c', r: 0.9, street: 1 },
  cabin: { label: 'Log cabin', sw: '#6b4a2e', r: 1.2, foot: [1.6, 1.3], hit: [-1.0, 1.0, -0.85, 1.45], plinth: 1, pop: 2, door: 0.25, deco: 'house' },
  nordic: { label: 'Nordic house', sw: '#8a2f2a', r: 1.1, foot: [1.4, 1.2], hit: [-1.15, 0.8, -0.75, 0.75], plinth: 1, pop: 2, door: 0, deco: 'house' },
  georgian: { label: 'Georgian house', sw: '#8e3b2b', r: 1.4, foot: [1.9, 1.3], hit: [-1.0, 1.0, -0.72, 1.0], plinth: 1, pop: 3, door: 0, deco: 'house' },
  victorian: { label: 'Victorian house', sw: '#8a5a8c', r: 1.3, foot: [1.6, 1.35], hit: [-1.05, 1.05, -0.78, 1.15], plinth: 1, pop: 3, door: 0.25, deco: 'house' },
  school: { label: 'Schoolhouse', sw: '#a0523a', r: 1.35, foot: [1.4, 2.0], hit: [-0.8, 0.8, -1.1, 1.35], plinth: 1, pop: 2, door: 0, deco: 'civic' },
  post: { label: 'Post office', sw: '#c8323c', r: 1.4, foot: [1.8, 1.4], hit: [-1.12, 1.35, -0.8, 1.05], plinth: 1, pop: 2, door: -0.4, deco: 'shop' },
  smithy: { label: 'Blacksmith', sw: '#5a3d26', r: 1.3, foot: [1.8, 1.3], hit: [-1.05, 1.05, -0.85, 1.25], plinth: 1, pop: 1, door: 0.3, deco: 'shop' },
  windmill: { label: 'Windmill', sw: '#e8e2d6', r: 1.1, foot: [1.5, 1.5], hit: [-0.85, 0.85, -0.85, 1.0], plinth: 1, pop: 1, door: 0, deco: 'house' },
  rink: { label: 'Ice rink', sw: '#bfe3f2', r: 2.3, foot: [3.6, 3], hit: [-1.98, 1.98, -1.65, 1.65], plinth: 'snow', flat: 1, deco: 'rink' },
  stall: { label: 'Market stall', sw: '#c8323c', r: 0.62, street: 1, deco: 'vendor' },
  park: { label: 'Park', sw: '#e8eef7', r: 1.3, deco: 'park' },
  road: { label: 'Road', sw: '#7b736b', tool: 1, line: 1 }, path: { label: 'Footpath', sw: '#d8d0c2', tool: 1, line: 1 },
  fence: { label: 'Rail fence', sw: '#8b6b4a', tool: 1, line: 1 }, wall: { label: 'Stone wall', sw: '#9b9a94', tool: 1, line: 1 },
  stream: { label: 'Stream', sw: '#3d6a8a', tool: 1, line: 1 },
  lamp: { label: 'Lamp post', sw: '#ffd58a', r: 0.3, street: 1 },
  lights: { label: 'String lights', sw: '#ff5a5a', r: 0.5, over: 1 },
  bunting: { label: 'Bunting', sw: '#d9b25a', r: 0.5, over: 1 },
  snowman: { label: 'Snowman', sw: '#f4f7fb', r: 0.25, street: 1 },
  bench: { label: 'Bench', sw: '#6b4a2e', r: 0.3, street: 1 },
  pine: { label: 'Pine', sw: '#1f553b', r: 0.5, nat: 1 },
  bare: { label: 'Winter oak', sw: '#5a4a3e', r: 0.6, nat: 1 },
  birch: { label: 'Birches', sw: '#e8e4da', r: 0.55, nat: 1 },
  grove: { label: 'Grove', sw: '#2a6b46', tool: 1 },
  raise: { label: 'Raise land', sw: '#dfe7f3', tool: 1 }, lower: { label: 'Lower land', sw: '#7f8fa8', tool: 1 },
  erase: { label: 'Remove', tool: 1 },
  style: { label: 'Restyle', tool: 1 },
};
export const GROUPS = [['Homes', ['cottage', 'stone', 'cabin', 'nordic', 'georgian', 'victorian', 'townhouses']], ['Shops', ['shop', 'tea', 'wine', 'inn', 'post', 'smithy', 'stall']], ['Town square', ['bigtree', 'gazebo', 'townhall', 'chapel', 'school', 'windmill', 'rink', 'park', 'treelot']],
  ['Street life', ['lamp', 'lights', 'bunting', 'cocoa', 'chestnut', 'carolers', 'bench', 'snowman']], ['Lanes & water', ['road', 'path', 'fence', 'wall', 'stream']], ['Nature & land', ['pine', 'bare', 'birch', 'grove', 'raise', 'lower']]];
Object.assign(DEF, XDEF);
for (const [name, keys] of Object.entries(XGROUPS)) { const g = GROUPS.find((x) => x[0] === name); if (g) g[1].push(...keys); else GROUPS.splice(GROUPS.findIndex((x) => x[0] === 'Lanes & water'), 0, [name, keys]); }
// a new shop takes whichever trade the village has least of
export function pickTrade(near = W.items) { const n = TRADES.map(() => 0); near.forEach((o) => { if (o.type === 'shop') n[TRADES.indexOf(tradeFor(o.sd, o.cu))]++; }); const lo = Math.min(...n), c = n.map((v, i) => (v === lo ? i : -1)).filter((i) => i >= 0); return c[(Math.random() * c.length) | 0]; }
export const LANE = (k) => k === 'road' || k === 'path' || k === 'walk';
export const halfW = (k) => ({ road: 1.15, path: 0.55, walk: 0.32, fence: 0.12, wall: 0.2, stream: 0.55 })[k];
const userLane = (k, rd) => (k === 'road' || k === 'path') && !rd.auto;
const KIND_NAME = { road: 'road', path: 'footpath', walk: 'walkway', fence: 'fence', wall: 'wall', stream: 'stream' };

// ---------- footprints ----------
export const hitOf = (t) => { const d = DEF[t]; if (d.hit) return d.hit; if (d.foot) return [-d.foot[0] / 2, d.foot[0] / 2, -d.foot[1] / 2, d.foot[1] / 2]; return null; };
export function corners(t, x, z, rot) { const h = hitOf(t), c = Math.cos(rot), s = Math.sin(rot); return [[h[0], h[2]], [h[1], h[2]], [h[1], h[3]], [h[0], h[3]]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]); }
// gap between two boxes (negative when they overlap)
export function quadGap(A, B) {
  let g = -1e9;
  for (const P of [A, B]) for (let i = 0; i < 4; i++) {
    const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % 4], l = Math.hypot(z2 - z1, x1 - x2) || 1, nx = (z2 - z1) / l, nz = (x1 - x2) / l;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, z] of A) { const v = x * nx + z * nz; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const [x, z] of B) { const v = x * nx + z * nz; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    g = Math.max(g, b0 - a1, a0 - b1);
  }
  return g;
}
// distance from a point to a box placed at (x, z, rot)
export function ptBox(h, x, z, rot, px, pz) { const dx = px - x, dz = pz - z, c = Math.cos(rot), s = Math.sin(rot), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.hypot(Math.max(h[0] - lx, 0, lx - h[1]), Math.max(h[2] - lz, 0, lz - h[3])); }
// how much room there is between a point and a placed piece
export function clearOf(it, x, z) { const h = hitOf(it.type); return h ? ptBox(h, it.x, it.z, it.rot, x, z) : Math.hypot(it.x - x, it.z - z) - DEF[it.type].r * 0.85; }

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join('');
const numSeed = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) || 7; };
export const W = { items: [], roads: [], strokes: [], nodes: [], adj: [], folk: [], sleighs: [], undo: [], uid: 0, rid: 0, shadowDirty: true, now: 0 };
const caster = (m) => { if (K.shadow) K.shadow.addShadowCaster(m, false); m.receiveShadows = true; };

// ---------- terrain ----------
const baseH = (x, z) => { const r = Math.hypot(x, z); return (vnoise(x * 0.07 + 3, z * 0.07 - 2) * 1.6 + vnoise(x * 0.18, z * 0.18) * 0.45) * (0.3 + 0.7 * ss(8, 24, r)) + ss(27, 46, r) * 5 * (0.7 + 0.3 * vnoise(x * 0.05, z * 0.05)); };
const GN = 121, GH = 60, hg = new Float32Array(GN * GN);
const raw = new Float32Array(GN * GN);
const base = new Float32Array(GN * GN); let baseReady = false;
function computeRaw() {
  if (!baseReady) { for (let iz = 0; iz < GN; iz++) for (let ix = 0; ix < GN; ix++) base[iz * GN + ix] = baseH(ix - GH, iz - GH); baseReady = true; }
  raw.set(base);
  for (const s of W.strokes) cells(s[0], s[1], 11, (i, x, z) => { const d2 = (x - s[0]) ** 2 + (z - s[1]) ** 2; if (d2 < 120) raw[i] += s[2] * 0.85 * Math.exp(-d2 / 18); });
}
function computeHeights() { computeRaw(); applyGrading(); }
const sample = (a, x, z) => { const gx = Math.min(GN - 1.001, Math.max(0, x + GH)), gz = Math.min(GN - 1.001, Math.max(0, z + GH)), ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, i = iz * GN + ix; return a[i] * (1 - fx) * (1 - fz) + a[i + 1] * fx * (1 - fz) + a[i + GN] * (1 - fx) * fz + a[i + GN + 1] * fx * fz; };
const cells = (cx, cz, R, fn) => { const x0 = Math.max(0, Math.floor(cx - R + GH)), x1 = Math.min(GN - 1, Math.ceil(cx + R + GH)), z0 = Math.max(0, Math.floor(cz - R + GH)), z1 = Math.min(GN - 1, Math.ceil(cz + R + GH)); for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) fn(iz * GN + ix, ix - GH, iz - GH); };
const graded = (t) => { const d = DEF[t]; return !d.nat && t !== 'lamp' && t !== 'lights'; };
// Level a pad under each building and ease lanes into gentle grades, so the land is walkable.
function applyGrading() {
  hg.set(raw);
  const pads = W.items.filter((it) => graded(it.type)).map((it) => {
    const d = DEF[it.type], [w, dd] = d.foot || [d.r * 1.2, d.r * 1.2], c = Math.cos(it.rot), s = Math.sin(it.rot);
    const hs = [[0, 0], [w / 2, dd / 2], [-w / 2, dd / 2], [w / 2, -dd / 2], [-w / 2, -dd / 2]].map(([a, b]) => sample(raw, it.x + a * c + b * s, it.z - a * s + b * c));
    return { it, w, dd, c, s, t: d.flat ? Math.max(...hs) : hs.reduce((p, q) => p + q) / 5, box: hitOf(it.type) && corners(it.type, it.x, it.z, it.rot) };
  });
  // buildings that stand shoulder to shoulder share one level, like a terrace
  const up = pads.map((_, i) => i), root = (i) => (up[i] === i ? i : (up[i] = root(up[i])));
  for (let i = 0; i < pads.length; i++) for (let j = i + 1; j < pads.length; j++) { const a = pads[i], b = pads[j]; if (a.box && b.box && Math.abs(a.it.x - b.it.x) < 8 && Math.abs(a.it.z - b.it.z) < 8 && Math.abs(a.t - b.t) < 0.7 && quadGap(a.box, b.box) < 1.2) up[root(i)] = root(j); }
  const sum = new Map(); pads.forEach((p, i) => { const k = root(i), v = sum.get(k) || [0, 0]; v[0] += p.t; v[1]++; sum.set(k, v); });
  pads.forEach((p, i) => { const v = sum.get(root(i)); p.t = v[0] / v[1]; });
  for (const { it, w, dd, c, s, t } of pads) {
    it.padY = t;
    cells(it.x, it.z, Math.hypot(w, dd) / 2 + 2, (i, x, z) => { const dx = x - it.x, dz = z - it.z, lx = dx * c - dz * s, lz = dx * s + dz * c, q = Math.hypot(Math.max(Math.abs(lx) - w / 2, 0), Math.max(Math.abs(lz) - dd / 2, 0)), k = 1 - ss(0.45, 1.9, q); if (k > 0) hg[i] += (t - hg[i]) * k; });
  }
  const bd = new Float32Array(GN * GN).fill(1e9), bh = new Float32Array(GN * GN), bw = new Float32Array(GN * GN), prot = new Uint8Array(GN * GN);
  for (const rd of W.roads) {
    if (!LANE(rd.kind)) continue;
    const ps = rd.s, n = ps.length, win = rd.kind === 'road' ? 5 : 3, hw = halfW(rd.kind), R = hw + 1.5;
    let prof = ps.map((p) => sample(hg, p.x, p.z));
    for (let pass = 0; pass < 2; pass++) prof = prof.map((_, i) => { let t = 0, c = 0; for (let k = -win; k <= win; k++) { const j = i + k; if (j >= 0 && j < n) { t += prof[j]; c++; } } return t / c; });
    ps.forEach((p, k) => cells(p.x, p.z, R, (i, x, z) => { const d = Math.hypot(x - p.x, z - p.z); if (d < hw + 0.6 && rd.kind !== 'walk') prot[i] = 1; if (d < R && d < bd[i]) { bd[i] = d; bh[i] = prof[k]; bw[i] = 1 - ss(hw + 0.25, R, d); } }));
  }
  for (let i = 0; i < hg.length; i++) if (bw[i] > 0 && bd[i] < 1e9) hg[i] += (bh[i] - hg[i]) * bw[i];
  // streams cut a shallow channel; where a lane crosses, the lane keeps its level and a bridge carries it
  const sd = new Float32Array(GN * GN).fill(1e9), sh = new Float32Array(GN * GN), sw = new Float32Array(GN * GN);
  for (const rd of W.roads) {
    if (rd.kind !== 'stream') continue;
    const ps = rd.s, n = ps.length; let prof = ps.map((p) => sample(hg, p.x, p.z));
    for (let pass = 0; pass < 3; pass++) prof = prof.map((_, i) => { let t = 0, c = 0; for (let k = -4; k <= 4; k++) { const j = i + k; if (j >= 0 && j < n) { t += prof[j]; c++; } } return t / c; });
    rd.bed = prof.map((v) => v - 0.45);
    ps.forEach((p, k) => cells(p.x, p.z, 1.7, (i, x, z) => { if (prot[i]) return; const d = Math.hypot(x - p.x, z - p.z); if (d < 1.7 && d < sd[i]) { sd[i] = d; sh[i] = rd.bed[k]; sw[i] = 1 - ss(0.7, 1.7, d); } }));
  }
  for (let i = 0; i < hg.length; i++) if (sw[i] > 0 && sh[i] < hg[i]) hg[i] += (sh[i] - hg[i]) * sw[i];
}
export function regrade() { TREES.dirty = true; applyGrading(); updateTerrain(); W.items.forEach((it) => { it.root.position.y = seatY(it.type, it.x, it.z, it.rot); moveSmoke(it); }); W.shadowDirty = true; }
export function lightSnap(x, z) {
  const n = nearestRoad(x, z, (k, rd) => (k === 'road' || k === 'path') && !rd.auto); if (!n || n.d > 3) return null;
  const sp = n.rd.s, i = sp.indexOf(n.p), a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)];
  return { x: n.p.x, z: n.p.z, rot: Math.atan2(b.x - a.x, b.z - a.z) };
}
export function hAt(x, z) { const gx = Math.min(GN - 1.001, Math.max(0, x + GH)), gz = Math.min(GN - 1.001, Math.max(0, z + GH)), ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, i = iz * GN + ix; return hg[i] * (1 - fx) * (1 - fz) + hg[i + 1] * fx * (1 - fz) + hg[i + GN] * (1 - fx) * fz + hg[i + GN + 1] * fx * fz; }
let ground, forest = [];
const fdata = [];
export function makeTerrain() {
  ground = MeshBuilder.CreateGround('ground', { width: 120, height: 120, subdivisions: 120, updatable: true }, K.scene);
  const sn = tex(256, 256, (x, w, h) => { const r = rng(91); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { const v = 240 + ((r() * 15) | 0); x.fillStyle = `rgb(${v},${v},${Math.min(255, v + 6)})`; x.beginPath(); x.arc(r() * w, r() * h, 1 + r() * 5, 0, 7); x.fill(); } }); sn.uScale = sn.vScale = 30; const m = P('snowground', { color: '#ffffff', tex: sn, rough: 0.58, bump: normalOf(sn, 1.2), bumpLevel: 0.3 }); ground.material = m;
  ground.receiveShadows = true; K.ground = ground;
  const r = rng(9); for (let i = 0; i < 360; i++) { const a = r() * PI * 2, d = 31 + Math.pow(r(), 0.7) * 26; fdata.push([Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 1.8, r() * PI, 1 + r() * 0.4]); }
  const T = templates(); forest = [T.pine[1].clone('forestA'), T.spruce[0].clone('forestB')]; forest.forEach((f) => { f.setEnabled(true); f.isPickable = false; caster(f); });
  return ground;
}
function updateTerrain() {
  const pos = ground.getVerticesData(VertexBuffer.PositionKind), n = pos.length / 3;
  for (let i = 0; i < n; i++) { const ix = Math.round(pos[i * 3] + GH), iz = Math.round(pos[i * 3 + 2] + GH); pos[i * 3 + 1] = hg[iz * GN + ix]; }
  ground.updateVerticesData(VertexBuffer.PositionKind, pos);
  const nrm = []; VertexData.ComputeNormals(pos, ground.getIndices(), nrm); ground.updateVerticesData(VertexBuffer.NormalKind, nrm);
  const col = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const sl = Math.min(1, (1 - nrm[i * 3 + 1]) * 7), k = 0.025 * vnoise(pos[i * 3] * 0.4, pos[i * 3 + 2] * 0.4); col[i * 4] = 0.94 - sl * 0.22 + k; col[i * 4 + 1] = 0.96 - sl * 0.16 + k; col[i * 4 + 2] = 0.99 - sl * 0.06 + k; col[i * 4 + 3] = 1; }
  if (ground.isVerticesDataPresent(VertexBuffer.ColorKind)) ground.updateVerticesData(VertexBuffer.ColorKind, col); else ground.setVerticesData(VertexBuffer.ColorKind, col, true);
  ground.refreshBoundingInfo();
  if (!ground.metadata) { ground.subdivide(36); ground.metadata = 1; } else ground.subMeshes.forEach((s) => s.refreshBoundingInfo());
  // background forest as thin instances
  const bufs = [[], []];
  fdata.forEach(([x, z, s, ro, st], i) => { const m = Matrix.Compose(new Vector3(s, s * st, s), Quaternion.RotationAxis(Vector3.Up(), ro), new Vector3(x, hAt(x, z) - 0.1, z)); bufs[i % 3 === 0 ? 1 : 0].push(...m.toArray()); });
  forest.forEach((f, k) => f.thinInstanceSetBuffer('matrix', new Float32Array(bufs[k]), 16));
  W.shadowDirty = true;
}
// after the land is raised or lowered at (x, z): only what's nearby needs rebuilding
export function terrainChanged(x, z) { computeRaw(); regrade(); rebuildLines(x, z); decorateSoon(x == null ? W.items : W.items.filter((it) => Math.abs(it.x - x) < 10 && Math.abs(it.z - z) < 10)); refreshScatter(); }

// ---------- lanes, fences, walls ----------
export function samples(pts, step) {
  if (pts.length < 2) return pts.map((p) => V(p[0], 0, p[1]));
  const c = Curve3.CreateCatmullRomSpline(pts.map((p) => V(p[0], 0, p[1])), 12, false).getPoints();
  // resample evenly by length
  const out = [c[0]]; let acc = 0;
  for (let i = 1; i < c.length; i++) { let a = c[i - 1], b = c[i], d = Vector3.Distance(a, b); while (acc + d >= step) { const t = (step - acc) / d; const p = Vector3.Lerp(a, b, t); out.push(p); a = p; d = Vector3.Distance(a, b); acc = 0; } acc += d; }
  const last = c[c.length - 1]; if (Vector3.Distance(out[out.length - 1], last) > step * 0.3) out.push(last); else out[out.length - 1] = last;
  return out;
}
function strip(ps, cols, fn, mat) {
  const pos = [], uv = [], idx = [], n = ps.length, C = cols.length; let len = 0;
  for (let i = 0; i < n; i++) {
    const p = ps[i], a = ps[Math.max(0, i - 1)], b = ps[Math.min(n - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l; if (i) len += Vector3.Distance(p, ps[i - 1]);
    cols.forEach((s, k) => { const x = p.x + nx * s, z = p.z + nz * s; pos.push(x, fn(x, z, k, i), z); uv.push(k / (C - 1), len); });
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < C - 1; k++) { const a = i * C + k, b = a + 1, c = a + C, d = c + 1; idx.push(a, b, c, b, d, c); }
  let nrm = []; VertexData.ComputeNormals(pos, idx, nrm);
  let up = 0; for (let i = 1; i < nrm.length; i += 3) up += nrm[i];
  if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } nrm = []; VertexData.ComputeNormals(pos, idx, nrm); }
  const vd = new VertexData(); vd.positions = pos; vd.indices = idx; vd.normals = nrm; vd.uvs = uv;
  const m = new Mesh('strip', K.scene); vd.applyToMesh(m); m.material = mat; m.isPickable = false; return m;
}
export const laneY = (kind) => (kind === 'road' ? 0.08 : kind === 'path' ? 0.07 : 0.065);
export function ribbon(kind, pts, mat, lift = 0) {
  const w = halfW(kind), m = strip(samples(pts, 0.4), [-w, -w / 2, 0, w / 2, w], (x, z) => hAt(x, z) + laneY(kind) + lift, mat || (kind === 'road' ? K.mats.ROAD : kind === 'path' ? K.mats.PATH : K.mats.WALK));
  const uv = m.getVerticesData(VertexBuffer.UVKind); for (let i = 1; i < uv.length; i += 2) uv[i] /= w * 2; m.setVerticesData(VertexBuffer.UVKind, uv);
  m.alphaIndex = kind === 'road' ? 2 : kind === 'path' ? 1 : 0; m.receiveShadows = true; return m;
}
// a rounded apron where a lane meets another, so junctions flare smoothly instead of ending square
function apron(cx, cz, rad, y0, mat, tile) {
  const pos = [], uv = [], idx = [], RN = 4, SN = 28;
  pos.push(cx, hAt(cx, cz) + y0, cz); uv.push(cx / tile, cz / tile);
  for (let i = 1; i <= RN; i++) for (let j = 0; j < SN; j++) { const a = (j / SN) * PI * 2, rr = (rad * i) / RN, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr; pos.push(x, hAt(x, z) + y0, z); uv.push(x / tile, z / tile); }
  for (let j = 0; j < SN; j++) idx.push(0, 1 + ((j + 1) % SN), 1 + j);
  for (let i = 1; i < RN; i++) for (let j = 0; j < SN; j++) { const a = 1 + (i - 1) * SN + j, b = 1 + (i - 1) * SN + ((j + 1) % SN), c = a + SN, d = b + SN; idx.push(a, b, c, b, d, c); }
  let nrm = []; VertexData.ComputeNormals(pos, idx, nrm); if (nrm[1] < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } nrm = []; VertexData.ComputeNormals(pos, idx, nrm); }
  const vd = new VertexData(); vd.positions = pos; vd.indices = idx; vd.normals = nrm; vd.uvs = uv;
  const m = new Mesh('apron', K.scene); vd.applyToMesh(m); m.material = mat; m.isPickable = false; m.receiveShadows = true; return m;
}
function junctions(rd) {
  const out = [], ps = rd.s, w = halfW(rd.kind), mat = rd.kind === 'road' ? K.mats.ROAD : rd.kind === 'path' ? K.mats.PATH : K.mats.WALK;
  for (const end of [0, ps.length - 1]) {
    const e = ps[end]; let best = null;
    for (const o of W.roads) { if (o === rd || !LANE(o.kind)) continue; for (const q of o.s) { const d = Math.hypot(q.x - e.x, q.z - e.z); if (d < halfW(o.kind) + 0.35 && (!best || d < best.d)) best = { d, o }; } }
    if (!best) continue;
    // centre the apron where this lane reaches the edge of the one it joins
    const reach = Math.max(0, halfW(best.o.kind) - best.d), step = end ? -1 : 1; let i = end, acc = 0;
    while (acc < reach && i + step >= 0 && i + step < ps.length) { acc += Math.hypot(ps[i + step].x - ps[i].x, ps[i + step].z - ps[i].z); i += step; }
    out.push(apron(ps[i].x, ps[i].z, w + 0.5, laneY(rd.kind) - 0.004, mat, w * 2));
  }
  return out;
}
function laneMesh(rd) {
  const meshes = [ribbon(rd.kind, rd.pts, null, (numSeed(rd.id) % 7) * 0.0012), ...(rd.kind === 'walk' ? [] : junctions(rd))], w = halfW(rd.kind), ps = samples(rd.pts, 0.4), k = rd.kind === 'road' ? 1 : rd.kind === 'path' ? 0.7 : 0.4;
  const blocked = (x, z) => { const gx = Math.floor(x / 2), gz = Math.floor(z / 2); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = laneGrid.get((gx + i) * 1000 + gz + j); if (l) for (const q of l) if (q.rd !== rd && Math.abs(q.x - x) < q.lim && Math.abs(q.z - z) < q.lim && Math.hypot(q.x - x, q.z - z) < q.lim) return true; } return false; };
  [-1, 1].forEach((sd) => {
    const H = [0, 0.17, 0.13, 0].map((v) => v * k), cols = [0, 0.18, 0.4, 0.62].map((o) => sd * (w - 0.05 + o)), cache = new Map();
    const m = strip(ps, cols, (x, z, i) => { const key = Math.round(x * 2) + ',' + Math.round(z * 2); let b = cache.get(key); if (b == null) { b = blocked(x, z); cache.set(key, b); } return hAt(x, z) + 0.03 + (b ? 0 : H[i] * (0.75 + 0.5 * (vnoise(x * 0.9, z * 0.9) * 0.5 + 0.5))); }, K.mats.BANK);
    m.receiveShadows = true; meshes.push(m);
  });
  return meshes;
}
function fenceMesh(rd) {
  // post-and-rail fence with snow heaped on every rail and post
  const ps = samples(rd.pts, 0.55), parts = [], r = rng(numSeed(rd.id) * 7 + 1), sc = K.scene, wd = ['#7a5a3e', '#6b4a33', '#8b6b4a'][numSeed(rd.id) % 3];
  const bx = (w, h, d, col, x, y, z, ry = 0, rz = 0) => { const b = MeshBuilder.CreateBox('f', { width: w, height: h, depth: d }, sc); b.position.set(x, y, z); b.rotation.y = ry; b.rotation.z = rz; parts.push(colorize(b, col)); return b; };
  const cap = (x, y, z, k) => { const m = MeshBuilder.CreateSphere('c', { diameter: 0.13 * k, segments: 4 }, sc); m.position.set(x, y, z); m.scaling.y = 0.55; parts.push(colorize(m, '#f4f7fb')); };
  ps.forEach((p, i) => {
    const y = hAt(p.x, p.z), ph = 0.34 + r() * 0.05; bx(0.06, ph, 0.06, wd, p.x, y + ph / 2, p.z, r() * 0.3, (r() - 0.5) * 0.06); cap(p.x, y + ph + 0.01, p.z, 1);
    if (i) { const q = ps[i - 1], dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx), y2 = (y + hAt(q.x, q.z)) / 2, cx = (p.x + q.x) / 2, cz = (p.z + q.z) / 2, tilt = Math.atan2(y - hAt(q.x, q.z), l);
      [0.12, 0.27].forEach((h, k) => { const sag = (r() - 0.5) * 0.03; bx(l * 1.04, 0.04, 0.035, wd, cx, y2 + h + sag, cz, ang, tilt); bx(l * 0.98, 0.03 + r() * 0.02, 0.06, '#f4f7fb', cx, y2 + h + 0.03 + sag, cz, ang, tilt); });
      if (r() < 0.6) bx(l * 0.9, 0.1 + r() * 0.06, 0.32, '#eef3fa', cx, y2 + 0.03, cz, ang); }
  });
  const m = Mesh.MergeMeshes(parts, true, true); m.material = K.mats.VC; m.isPickable = false; caster(m); return [m];
}
function wallMesh(rd) {
  const ps = samples(rd.pts, 0.5), parts = [], r = rng(numSeed(rd.id) * 13 + 5), sc = K.scene;
  const bx = (w, h, d, col, x, y, z, ry) => { const b = MeshBuilder.CreateBox('w', { width: w, height: h, depth: d }, sc); b.position.set(x, y, z); b.rotation.y = ry; parts.push(colorize(b, col)); };
  for (let i = 1; i < ps.length; i++) {
    const p = ps[i], q = ps[i - 1], dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx), cx = (p.x + q.x) / 2, cz = (p.z + q.z) / 2, y = hAt(cx, cz);
    [0, 1].forEach((c) => { const n = c ? 2 : 1; for (let k = 0; k < n; k++) { const len = (l / n) * (0.92 + r() * 0.06), off = (k - (n - 1) / 2) * (l / n); const rgb = jit('#8f8c84', 0.35, r).match(/\d+/g).map((v) => (+v).toString(16).padStart(2, '0')).join(''); bx(len, 0.14, 0.26 + r() * 0.04, '#' + rgb, cx + Math.cos(ang) * off, y + 0.07 + c * 0.145, cz - Math.sin(ang) * off, ang + (r() - 0.5) * 0.06); } });
    bx(l * 1.02, 0.06, 0.31, '#f4f7fb', cx, y + 0.31, cz, ang);
  }
  const m = Mesh.MergeMeshes(parts, true, true); m.material = K.mats.VC; m.isPickable = false; caster(m); return [m];
}
let WATER = null;
function streamMesh(rd) {
  if (!WATER) { WATER = P('water', { color: '#0e1c28', rough: 0.04, emissive: '#050c14' }); WATER.zOffset = -2; }
  const ps = samples(rd.pts, 0.4), w = halfW('stream'), bed = rd.bed || ps.map((p) => hAt(p.x, p.z) - 0.45), out = [], r = rng(numSeed(rd.id) * 3 + 2), sc = K.scene;
  const water = strip(ps, [-w - 0.25, -w * 0.5, 0, w * 0.5, w + 0.25], (x, z, k, i) => bed[Math.min(i, bed.length - 1)] + 0.24, WATER); water.receiveShadows = true; out.push(water);
  // icy rims, snowy banks and stones
  const lanes = W.roads.filter((o) => LANE(o.kind) && o.kind !== 'walk'), cache = new Map();
  const under = (x, z) => { const key = Math.round(x * 2) + ',' + Math.round(z * 2); let b = cache.get(key); if (b == null) { b = lanes.some((o) => o.s.some((p) => Math.abs(p.x - x) < 2 && Math.abs(p.z - z) < 2 && Math.hypot(p.x - x, p.z - z) < halfW(o.kind) + 0.35)); cache.set(key, b); } return b; };
  [-1, 1].forEach((sd) => { const m = strip(ps, [0, 0.12, 0.3, 0.6].map((o) => sd * (w + 0.05 + o)), (x, z, k, i) => (under(x, z) ? hAt(x, z) - 0.3 : Math.max(hAt(x, z) + [0.02, 0.06, 0.08, 0.02][k], bed[Math.min(i, bed.length - 1)] + 0.27)), K.mats.BANK); m.receiveShadows = true; out.push(m); });
  const parts = [];
  ps.forEach((p, i) => { if (i % 2 || r() > 0.45) return; const a = ps[Math.max(0, i - 1)], b = ps[Math.min(ps.length - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, sd = r() < 0.5 ? -1 : 1, off = w + 0.1 + r() * 0.35, x = p.x - (tz / l) * off * sd, z = p.z + (tx / l) * off * sd, k = 0.1 + r() * 0.12, y = Math.max(hAt(x, z), bed[i] + 0.25);
    const st = MeshBuilder.CreateSphere('st', { diameter: k * 2, segments: 5 }, sc); st.position.set(x, y, z); st.scaling.y = 0.6; parts.push(colorize(st, ['#7d7a74', '#8a867e', '#6f6c66', '#94908a'][(r() * 4) | 0]));
    const cp = MeshBuilder.CreateSphere('sc', { diameter: k * 1.7, segments: 5 }, sc); cp.position.set(x, y + k * 0.35, z); cp.scaling.y = 0.4; parts.push(colorize(cp, '#f4f7fb')); });
  // stone bridges wherever a road or footpath crosses
  const seen = [];
  for (const o of W.roads) {
    if (!LANE(o.kind) || o.kind === 'walk') continue;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i]; let best = null, bd2 = 0.45;
      o.s.forEach((q, j) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd2) { bd2 = d; best = j; } });
      if (best == null || seen.some((v) => Math.hypot(v[0] - p.x, v[1] - p.z) < 3)) continue;
      const q = o.s[best]; seen.push([q.x, q.z]);
      const a = o.s[Math.max(0, best - 2)], b = o.s[Math.min(o.s.length - 1, best + 2)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, ux = tx / l, uz = tz / l, ang = Math.atan2(-uz, ux);
      const deck = hAt(q.x, q.z), lw = halfW(o.kind), L = 2 * w + 1.6, base = bed[i] + 0.1, H = deck + 0.26 - base;
      [-1, 1].forEach((sd) => {
        const ox = q.x - uz * sd * (lw + 0.1), oz = q.z + ux * sd * (lw + 0.1);
        for (let k = 0; k < 4; k++) { const t = (k - 1.5) / 4 * L, len = L / 4 * 0.97; const bk = MeshBuilder.CreateBox('br', { width: len, height: H, depth: 0.22 }, sc); bk.position.set(ox + ux * t, base + H / 2 + (r() - 0.5) * 0.02, oz + uz * t); bk.rotation.y = ang; parts.push(colorize(bk, ['#8f8c84', '#9b978e', '#85827a', '#a19c92'][(k + (sd > 0 ? 1 : 0)) % 4])); }
        const capB = MeshBuilder.CreateBox('bc', { width: L * 1.02, height: 0.08, depth: 0.28 }, sc); capB.position.set(ox, deck + 0.3, oz); capB.rotation.y = ang; parts.push(colorize(capB, '#f4f7fb'));
        const ar = MeshBuilder.CreateCylinder('ar', { diameter: (w + 0.12) * 2, height: 0.03, tessellation: 16 }, sc); ar.position.set(ox - uz * sd * 0.12, bed[i] + 0.26, oz + ux * sd * 0.12); ar.rotation.y = ang; ar.rotation.x = PI / 2; parts.push(colorize(ar, '#1a1814'));
        [-1, 1].forEach((e) => { const pl = MeshBuilder.CreateBox('bp', { width: 0.26, height: 0.4, depth: 0.26 }, sc); pl.position.set(ox + ux * e * L / 2, deck + 0.15, oz + uz * e * L / 2); pl.rotation.y = ang; parts.push(colorize(pl, '#8a867e')); const pc = MeshBuilder.CreateSphere('pc', { diameter: 0.3, segments: 4 }, sc); pc.position.set(pl.position.x, deck + 0.37, pl.position.z); pc.scaling.y = 0.5; parts.push(colorize(pc, '#f4f7fb')); });
      });
    }
  }
  if (parts.length) { const m = Mesh.MergeMeshes(parts, true, true); m.material = K.mats.VC; m.isPickable = false; caster(m); out.push(m); }
  return out;
}
const lineMeshes = (rd) => (LANE(rd.kind) ? laneMesh(rd) : rd.kind === 'fence' ? fenceMesh(rd) : rd.kind === 'stream' ? streamMesh(rd) : wallMesh(rd));
export function addRoad(kind, pts, id) { const rd = { id: id || newId(), kind, pts, meshes: [] }; rd.s = samples(pts, 0.4); W.roads.push(rd); return rd; }
export function dropRoad(rd) { rd.meshes.forEach((m) => m.dispose()); W.roads = W.roads.filter((r) => r !== rd); }
// lane points bucketed into 2 m cells, so "is another lane here?" stays quick in a big village
let laneGrid = new Map();
function buildLaneGrid() { laneGrid = new Map(); for (const o of W.roads) { if (!LANE(o.kind)) continue; const lim = halfW(o.kind) + 0.7; for (const p of o.s) { const k = Math.floor(p.x / 2) * 1000 + Math.floor(p.z / 2); let l = laneGrid.get(k); if (!l) laneGrid.set(k, (l = [])); l.push({ x: p.x, z: p.z, lim, rd: o }); } } }
// rebuild every line, or only those passing within reach of (x, z)
export function rebuildLines(x, z, reach = 14) { buildLaneGrid(); W.roads.forEach((rd) => { if (x != null && !rd.s.some((p) => Math.abs(p.x - x) < reach && Math.abs(p.z - z) < reach)) return; rd.meshes.forEach((m) => m.dispose()); rd.meshes = lineMeshes(rd); }); W.shadowDirty = true; }
export function nearestRoad(x, z, ok) { let best = null; for (const rd of W.roads) { if (ok && !ok(rd.kind, rd)) continue; for (const p of rd.s) { const d = Math.hypot(p.x - x, p.z - z); if (!best || d < best.d) best = { d, p, rd }; } } return best; }
// after a line is drawn or removed: refresh walkways and details only near it
export function linesChanged(rd) {
  const near = rd ? (it) => rd.s.some((p) => Math.abs(p.x - it.x) < 12 && Math.abs(p.z - it.z) < 12) : () => true, list = W.items.filter(near);
  if (!W.loading) { list.forEach(makeWalk); regrade(); }
  if (rd && !W.loading) { buildLaneGrid(); const touched = new Set([rd, ...list.map((it) => it.walk).filter(Boolean)]); W.roads.forEach((o) => { if (touched.has(o) || o.s.some((p) => rd.s.some((q) => Math.abs(p.x - q.x) < 6 && Math.abs(p.z - q.z) < 6))) { o.meshes.forEach((m) => m.dispose()); o.meshes = lineMeshes(o); } }); W.shadowDirty = true; } else rebuildLines();
  buildGraph(); syncSleighs(); if (!W.loading) { decorateSoon(list); refreshScatter(); }
}

// ---------- walkways & lived-in details ----------
const toWorld = (it, lx, lz) => { const c = Math.cos(it.rot), s = Math.sin(it.rot); return [it.x + lx * c + lz * s, it.z - lx * s + lz * c]; };
const toLocal = (it, x, z) => { const dx = x - it.x, dz = z - it.z, c = Math.cos(it.rot), s = Math.sin(it.rot); return [dx * c - dz * s, dx * s + dz * c]; };
const footOf = (d) => d.foot || [d.r * 1.3, d.r * 1.3];
function dropWalk(it) { if (it.walk) { dropRoad(it.walk); it.walk = null; } }
export function makeWalk(it) {
  dropWalk(it); const d = DEF[it.type]; if (d.door == null) return;
  const [, fd] = footOf(d), dz = d.dz || fd / 2 + 0.08, [sx, sz] = toWorld(it, d.door, dz), [fx, fz] = toWorld(it, d.door, dz + 0.9);
  const n = nearestRoad(fx, fz, userLane); if (!n || n.d > 10 || n.d < 0.4) return;
  if (toLocal(it, n.p.x, n.p.z)[1] < dz - 0.1) return;
  const r = rng(it.sd + 3), mx = (fx + n.p.x) / 2 + (r() - 0.5) * 0.8, mz = (fz + n.p.z) / 2 + (r() - 0.5) * 0.8;
  const pts = Math.hypot(n.p.x - fx, n.p.z - fz) > 2 ? [[sx, sz], [fx, fz], [mx, mz], [n.p.x, n.p.z]] : [[sx, sz], [fx, fz], [n.p.x, n.p.z]];
  for (const p of samples(pts, 0.5)) { const [lx, lz] = toLocal(it, p.x, p.z); if (Math.abs(lx) < footOf(d)[0] / 2 && lz < dz - 0.15) return; for (const o of W.items) if (o !== it && clearOf(o, p.x, p.z) < 0.08) return; }
  const rd = addRoad('walk', pts, 'w' + it.id); rd.auto = it.id; it.walk = rd;
}
const RECIPES = {
  house: [['bush', 0.95, 1, 3, 'front side'], ['smallPine', 0.7, 1, 2, 'side back'], ['mailbox', 0.5, 1, 1, 'front'], ['woodpile', 0.6, 1, 1, 'side back'], ['sled', 0.35, 1, 1, 'front side'], ['snowman', 0.55, 1, 1, 'front side'], ['snowfamily', 0.15, 1, 1, 'front side'], ['shovel', 0.35, 1, 1, 'front side'], ['snowballs', 0.25, 1, 1, 'front side'], ['wheelbarrow', 0.2, 1, 1, 'side back'], ['reindeer', 0.18, 1, 1, 'front side'], ['feeder', 0.3, 1, 1, 'side back'], ['birdhouse', 0.2, 1, 1, 'side back'], ['potTree', 0.3, 1, 1, 'door'], ['lanternPost', 0.4, 1, 1, 'door'], ['presents', 0.2, 1, 1, 'door'], ['rocks', 0.4, 1, 2, 'side back']],
  shop: [['planter', 0.7, 1, 2, 'door'], ['potTree', 0.35, 1, 1, 'door'], ['barrel', 0.5, 1, 2, 'side front'], ['crates', 0.6, 1, 2, 'side front'], ['sign', 0.7, 1, 1, 'front'], ['bench', 0.45, 1, 1, 'front side'], ['presents', 0.35, 1, 1, 'front'], ['snowman', 0.3, 1, 1, 'side front'], ['shovel', 0.25, 1, 1, 'side'], ['lanternPost', 0.4, 1, 1, 'front'], ['bush', 0.5, 1, 2, 'side'], ['sack', 0.3, 1, 2, 'side'], ['milkcans', 0.2, 1, 1, 'side back']],
  inn: [['planter', 0.85, 2, 2, 'door'], ['barrel', 0.7, 1, 3, 'side'], ['bench', 0.6, 1, 1, 'front'], ['sign', 0.6, 1, 1, 'front'], ['woodpile', 0.6, 1, 1, 'side back'], ['snowman', 0.35, 1, 1, 'front side'], ['lanternPost', 0.6, 1, 2, 'front'], ['wheelbarrow', 0.25, 1, 1, 'side back'], ['bush', 0.6, 1, 2, 'side']],
  civic: [['planter', 0.8, 2, 2, 'door'], ['potTree', 0.5, 1, 2, 'door'], ['bench', 0.7, 1, 2, 'front side'], ['lanternPost', 0.8, 2, 2, 'front'], ['bush', 0.85, 2, 4, 'front side'], ['notice', 0.5, 1, 1, 'front'], ['snowman', 0.35, 1, 1, 'front side'], ['reindeer', 0.3, 1, 2, 'front side'], ['smallPine', 0.5, 1, 2, 'side back']],
  vendor: [['crates', 0.7, 1, 2, 'side back'], ['sack', 0.4, 1, 2, 'side'], ['barrel', 0.4, 1, 1, 'side'], ['customer', 0.7, 1, 2, 'front'], ['stool', 0.35, 1, 1, 'front']],
  square: [['bench', 0.9, 2, 3, 'front side'], ['bush', 0.8, 2, 4, 'side back'], ['snowman', 0.5, 1, 2, 'side front'], ['snowfamily', 0.25, 1, 1, 'side'], ['reindeer', 0.3, 1, 2, 'side'], ['lanternPost', 0.6, 1, 2, 'front side']],
  tree: [['presents', 0.8, 1, 2, 'front side'], ['reindeer', 0.4, 1, 2, 'side'], ['bench', 0.5, 1, 2, 'side']],
  rink: [['bench', 0.6, 1, 2, 'side'], ['snowman', 0.4, 1, 1, 'side'], ['lanternPost', 0.4, 1, 1, 'front']],
  park: [['bush', 0.7, 1, 3, 'side back'], ['snowballs', 0.5, 1, 1, 'front side'], ['snowfamily', 0.3, 1, 1, 'side'], ['birdhouse', 0.3, 1, 1, 'side']],
};
// what stands outside particular trades and kinds of house: [prop, chance, min, max, where, fillers placed round it]
const H = RECIPES.house, SH = RECIPES.shop;
const TRADE_REC = {
  sweets: [['bollard', 0.8, 2, 2, 'door'], ['sign', 0.7, 1, 1, 'front'], ['crates', 0.5, 1, 1, 'side front', ['presents']], ['snowman', 0.3, 1, 1, 'side']],
  bakery: [['bistro', 0.85, 1, 2, 'front side', ['sign']], ['flour', 0.6, 1, 1, 'side', ['crates']], ['planter', 0.5, 1, 2, 'door']],
  toys: [['nutcracker', 0.9, 2, 2, 'door'], ['wagon', 0.7, 1, 1, 'front side', ['presents']], ['snowman', 0.3, 1, 1, 'side']],
  books: [['bookcart', 0.8, 1, 1, 'front side', ['crates']], ['bench', 0.4, 1, 1, 'front'], ['planter', 0.4, 1, 2, 'door']],
  clocks: [['streetclock', 0.9, 1, 1, 'front'], ['sign', 0.5, 1, 1, 'front'], ['planter', 0.5, 1, 2, 'door']],
  apothecary: [['herbs', 0.8, 1, 2, 'front side', ['barrel']], ['potTree', 0.5, 1, 2, 'door']],
  florist: [['wreathrack', 0.9, 1, 1, 'front side', ['potTree']], ['potTree', 0.7, 1, 2, 'door'], ['bush', 0.5, 1, 2, 'side']],
  tailor: [['planter', 0.7, 2, 2, 'door'], ['bench', 0.4, 1, 1, 'front'], ['lanternPost', 0.4, 1, 1, 'front']],
  music: [['sign', 0.6, 1, 1, 'front'], ['planter', 0.6, 1, 2, 'door'], ['bench', 0.4, 1, 1, 'front']],
  cobbler: [['barrel', 0.7, 1, 2, 'side', ['woodpile']], ['woodpile', 0.6, 1, 1, 'side back'], ['sign', 0.5, 1, 1, 'front']],
  candles: [['lanternPost', 0.8, 2, 2, 'door'], ['crates', 0.6, 1, 1, 'side', ['sack']]],
  grocer: [['barrel', 0.8, 1, 2, 'front side', ['sack', 'milkcans']], ['crates', 0.8, 1, 2, 'front side', ['sack']], ['wagon', 0.3, 1, 1, 'side']],
  barber: [['planter', 0.6, 2, 2, 'door'], ['bench', 0.5, 1, 1, 'front'], ['sign', 0.4, 1, 1, 'front']],
};
const TYPE_REC = {
  cabin: [['chopblock', 0.8, 1, 1, 'side front', ['woodpile']], ['toboggan', 0.6, 1, 1, 'front side'], ['firepit', 0.4, 1, 1, 'front side'], ['snowman', 0.4, 1, 1, 'front side'], ['smallPine', 0.6, 1, 2, 'side back']],
  nordic: [['kicksled', 0.8, 1, 1, 'door'], ['feeder', 0.6, 1, 1, 'side front'], ['skis', 0.5, 1, 1, 'side'], ['woodpile', 0.6, 1, 1, 'side back'], ['snowman', 0.4, 1, 1, 'front side'], ['bush', 0.6, 1, 2, 'side']],
  georgian: [['urn', 0.9, 2, 2, 'door'], ['bush', 0.9, 2, 3, 'front side'], ['lanternPost', 0.5, 1, 1, 'front'], ['snowman', 0.3, 1, 1, 'side']],
  victorian: [['urn', 0.6, 1, 2, 'door'], ['bush', 0.8, 2, 3, 'side front'], ['sled', 0.4, 1, 1, 'front side'], ['snowman', 0.5, 1, 1, 'front side'], ['rainbarrel', 0.4, 1, 1, 'side back']],
  school: [['sled', 0.8, 2, 3, 'front side'], ['snowman', 0.7, 1, 2, 'front side'], ['snowballs', 0.6, 1, 2, 'front side'], ['woodpile', 0.5, 1, 1, 'side back']],
  post: [['crates', 0.6, 1, 2, 'side', ['presents', 'sack']], ['bench', 0.4, 1, 1, 'front'], ['lanternPost', 0.5, 1, 1, 'front']],
  smithy: [['wheel', 0.8, 1, 2, 'side front', ['barrel']], ['woodpile', 0.6, 1, 1, 'side back'], ['haybale', 0.5, 1, 1, 'side']],
  windmill: [['flour', 0.8, 1, 2, 'door', ['sack']], ['millstone', 0.7, 1, 1, 'side front'], ['haybale', 0.5, 1, 2, 'side back'], ['wheelbarrow', 0.4, 1, 1, 'side']],
  inn: [['luggage', 0.6, 1, 1, 'door'], ...RECIPES.inn],
};
Object.assign(TYPE_REC, XREC); Object.assign(TRADE_REC, XTRADE_REC); RECIPES.house.push(...YARD_EXTRAS);
TYPE_REC.stone = [['wheelbarrow', 0.4, 1, 1, 'side back', ['woodpile']], ...H]; TYPE_REC.cottage = H; void SH;
function spot(zone, w, fd, door, r, i) {
  if (zone === 'door') return [door + (i % 2 ? 0.45 : -0.45) + (r() - 0.5) * 0.06, fd / 2 + 0.22];
  if (zone === 'front') { let x; do x = (r() - 0.5) * (w + 0.6); while (Math.abs(x - door) < 0.55); return [x, fd / 2 + 0.3 + r() * 0.6]; }
  if (zone === 'side') return [(r() < 0.5 ? -1 : 1) * (w / 2 + 0.35 + r() * 0.45), (r() - 0.5) * fd];
  return [(r() - 0.5) * w, -(fd / 2 + 0.35 + r() * 0.4)];
}
export function decorate(it) {
  if (it.decor) { it.decor.dispose(); it.decor = null; }
  const d = DEF[it.type], rec = TYPE_REC[it.type] || (it.type === 'shop' ? TRADE_REC[tradeFor(it.sd, it.cu).key] : null) || RECIPES[d.deco]; if (!rec && !TIED[it.type]) return;
  const r = rng(it.sd * 7 + 11), [w, fd] = footOf(d), door = d.door || 0, placed = [], root = new (it.root.constructor)('decor', K.scene);
  root.metadata = {};
  const rootY = it.root.position.y, links = neighbourLinks(it, root, r, rootY); ties(it, root, rootY, links, r);
  const fits = (lx, lz, rad) => { const [x, z] = toWorld(it, lx, lz);
    if (Math.abs(x) > LIM || Math.abs(z) > LIM) return null;
    if (placed.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + rad)) return null;
    if (W.items.some((o) => o !== it && Math.abs(o.x - x) < 5 && Math.abs(o.z - z) < 5 && clearOf(o, x, z) < rad)) return null;
    if (links.some(([ax, az, bx, bz]) => segDist(x, z, ax, az, bx, bz) < rad + 0.15)) return null;
    if (W.roads.some((rd) => rd.s.some((p) => Math.abs(p.x - x) < 2 && Math.abs(p.z - z) < 2 && Math.hypot(p.x - x, p.z - z) < halfW(rd.kind) + rad + 0.05))) return null;
    return [x, z]; };
  const put = (kind, lx, lz, x, z, ry) => { const g = buildDecor(kind, r); g.parent = root; g.position.set(lx, hAt(x, z) - rootY - 0.02, lz); g.rotation.y = ry; placed.push([x, z, DECOR[kind].rad, kind]); };
  for (const [kind, prob, lo, hi, zones, fillers] of rec || []) {
    if (r() > prob) continue; const n = lo + ((r() * (hi - lo + 1)) | 0), zl = zones.split(' '), rad = DECOR[kind].rad;
    for (let i = 0; i < n; i++) for (let tries = 0; tries < 6; tries++) {
      const [lx, lz] = spot(zl[(r() * zl.length) | 0], w, fd, door, r, i), at = fits(lx, lz, rad); if (!at) continue;
      put(kind, lx, lz, at[0], at[1], kind === 'customer' || kind === 'nutcracker' || kind === 'bollard' ? 0 : (r() - 0.5) * 1.2 + (zl.includes('door') ? 0 : r() * PI * 2));
      // a hero prop gathers one or two smaller things round it, the way clutter collects
      if (fillers) for (let f = 0, nf = 1 + ((r() * 2) | 0); f < nf; f++) { const fk = fillers[(r() * fillers.length) | 0], fr = DECOR[fk].rad, a = r() * PI * 2, dd = rad + fr + 0.05 + r() * 0.15, flx = lx + Math.cos(a) * dd, flz = lz + Math.sin(a) * dd, fat = fits(flx, flz, fr); if (fat) put(fk, flx, flz, fat[0], fat[1], r() * PI * 2); }
      break;
    }
  }
  const meshes = bake(root); root.parent = it.root;
  meshes.forEach((m) => { if (m.material === K.mats.POOL) { K.glow && K.glow.addExcludedMesh(m); return; } caster(m); });
  it.decor = root; it.decorPts = placed; W.shadowDirty = true;
}
// redo the details around many pieces a few per frame, so taps stay responsive
const redo = new Set(); let redoing = false;
export function decorateSoon(list) {
  list.forEach((it) => redo.add(it)); if (redoing) return; redoing = true;
  const step = () => { let n = 0; for (const it of redo) { redo.delete(it); if (W.items.includes(it)) decorate(it); if (++n >= 3) break; } if (redo.size) requestAnimationFrame(step); else redoing = false; };
  requestAnimationFrame(step);
}
const neighbours = (x, z, rad) => W.items.filter((o) => Math.hypot(o.x - x, o.z - z) < rad);
// pieces that reach out to their neighbours: lamp posts swagged together with garlands, market stalls
// joined by bunting, a cobbled square under the town tree, picket fences with a gate in front of homes
// tall things that nearby lamp posts string their lights up to, and how high the string is tied
const ANCHOR = { bigtree: 2.5, clocktower: 1.95, carousel: 1.15, ferris: 1.5, markethall: 1.1, gazebo: 2, lighthouse: 2.2, lightarch: 1.2 };
const TIED = { lamp: 1, stall: 1, cocoa: 1, chestnut: 1, bigtree: 1, newsstand: 1, ...ANCHOR };
const VENDORS = { stall: 1, cocoa: 1, chestnut: 1, gazebo: 1, newsstand: 1 };
const SQUARE = { gazebo: 1, cocoa: 1, chestnut: 1, stall: 1, carolers: 1, bench: 1, snowman: 1, park: 1, lamp: 1, treelot: 1, clocktower: 1, markethall: 1, statue: 1, well: 1, fountain: 1, pump: 1, bonfire: 1, icegarden: 1, nativity: 1, giftpile: 1, northpole: 1, snowglobe: 1, guardbox: 1, postbox: 1, phonebox: 1, newsstand: 1, signpost: 1, giantwreath: 1, photosleigh: 1, carousel: 1 };
W.plazas = [];
function ties(it, root, rootY, links, r) {
  const sc = K.scene, parts = [], t = it.type, loc = (x, z) => toLocal(it, x, z);
  const line = (ax, ay, az, bx, by, bz, sag, fn) => { const [la, lza] = loc(ax, az), [lb, lzb] = loc(bx, bz), pts = []; for (let k = 0; k <= 18; k++) { const u = k / 18; pts.push(V(la + (lb - la) * u, ay - rootY + (by - ay) * u - sag * 4 * u * (1 - u), lza + (lzb - lza) * u)); } fn(pts, Math.atan2(-(lzb - lza), lb - la)); };
  const bulb = (p, mat, k = 0.07) => { const b = MeshBuilder.CreateSphere('bl', { diameter: k, segments: 4 }, sc); b.position.copyFrom(p); b.material = mat; b.parent = root; };
  for (const o of W.items) {
    if (o === it || it.id > o.id || Math.abs(o.x - it.x) > 9 || Math.abs(o.z - it.z) > 9) continue;
    const dd = Math.hypot(o.x - it.x, o.z - it.z);
    if (t === 'lamp' && o.type === 'lamp' && dd > 2.5 && dd < 8.5) {
      // an evergreen garland swagged between two lamp posts, with lights and red bows
      line(it.x, it.root.position.y + 0.98, it.z, o.x, o.root.position.y + 0.98, o.z, Math.min(0.3, dd * 0.04), (pts) => {
        const g = MeshBuilder.CreateTube('gl', { path: pts, radius: 0.035, tessellation: 5 }, sc); parts.push(colorize(g, '#2f6b3f'));
        for (let k = 1; k < pts.length - 1; k += 2) bulb(pts[k].add(V(0, -0.035, 0)), K.mats.BULB[k % 4], 0.06);
        [pts[0], pts[pts.length - 1]].forEach((p) => { const b = MeshBuilder.CreateBox('bw', { width: 0.1, height: 0.07, depth: 0.03 }, sc); b.position.copyFrom(p); parts.push(colorize(b, '#c8323c')); });
      });
    } else if (((t === 'lamp' && ANCHOR[o.type]) || (o.type === 'lamp' && ANCHOR[t])) && dd > 1.6 && dd < 8) {
      // a string of coloured lights from a lamp post up to the tree, the clock tower, the carousel...
      const lamp = t === 'lamp' ? it : o, tall = t === 'lamp' ? o : it;
      if (dd > 6.5 || W.items.some((q) => q !== tall && ANCHOR[q.type] && Math.hypot(q.x - lamp.x, q.z - lamp.z) < dd)) continue; // each lamp ties to its nearest tall neighbour only
      line(lamp.x, lamp.root.position.y + 0.98, lamp.z, tall.x, tall.root.position.y + ANCHOR[tall.type], tall.z, Math.min(0.35, dd * 0.05), (pts) => {
        const g = MeshBuilder.CreateTube('sl', { path: pts, radius: 0.008, tessellation: 3 }, sc); parts.push(colorize(g, '#2a2a2a'));
        for (let k = 1; k < pts.length - 1; k++) bulb(pts[k].add(V(0, -0.03, 0)), K.mats.BULB[k % 4], 0.06);
      });
    } else if (VENDORS[t] && VENDORS[o.type] && dd > 1.8 && dd < 6.5) {
      // bunting between market stalls
      line(it.x, it.root.position.y + (it.type === 'gazebo' ? 2 : 0.98), it.z, o.x, o.root.position.y + (o.type === 'gazebo' ? 2 : 0.98), o.z, 0.2, (pts, ang) => {
        const g = MeshBuilder.CreateTube('bt', { path: pts, radius: 0.008, tessellation: 3 }, sc); parts.push(colorize(g, '#d9d2c2'));
        const cols = ['#c8323c', '#f1e8d6', '#2d6b4a', '#d9b25a']; for (let k = 1; k < pts.length - 1; k++) { const f = MeshBuilder.CreateCylinder('fl', { diameterTop: 0, diameterBottom: 0.14, height: 0.17, tessellation: 3 }, sc); f.position.copyFrom(pts[k]); f.position.y -= 0.09; f.rotation.set(0, ang + PI / 6, PI); f.scaling.z = 0.15; parts.push(colorize(f, cols[k % cols.length])); }
      });
    }
  }
  if (t === 'bigtree') {
    // the town square: a cobbled circle reaching out under the stalls, bandstand and benches round the tree
    let rad = 2.6; for (const o of W.items) if (SQUARE[o.type] && Math.abs(o.x - it.x) < 7 && Math.abs(o.z - it.z) < 7) { const d2 = Math.hypot(o.x - it.x, o.z - it.z) + DEF[o.type].r * 0.8 + 0.4; if (d2 < 7.2) rad = Math.max(rad, d2); }
    const pos = [], uv = [], idx = [], RN = 7, SN = 48, tile = 2.3;
    const P = (x, z) => { const [lx, lz] = loc(x, z), edge = Math.hypot(x - it.x, z - it.z) / rad; pos.push(lx, hAt(x, z) - rootY + 0.045 - (edge > 0.97 ? 0.02 : 0), lz); uv.push(x / tile, z / tile); };
    P(it.x, it.z);
    for (let i = 1; i <= RN; i++) for (let j = 0; j < SN; j++) { const a = (j / SN) * PI * 2, rr = (rad * i) / RN * (1 + (i === RN ? Math.sin(a * 5 + it.sd) * 0.04 : 0)); P(it.x + Math.cos(a) * rr, it.z + Math.sin(a) * rr); }
    for (let j = 0; j < SN; j++) idx.push(0, 1 + ((j + 1) % SN), 1 + j);
    for (let i = 1; i < RN; i++) for (let j = 0; j < SN; j++) { const a = 1 + (i - 1) * SN + j, b = 1 + (i - 1) * SN + ((j + 1) % SN), c = a + SN, d = b + SN; idx.push(a, b, c, b, d, c); }
    let nrm = []; VertexData.ComputeNormals(pos, idx, nrm); if (nrm[1] < 0) { for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; } nrm = []; VertexData.ComputeNormals(pos, idx, nrm); }
    const vd = new VertexData(); vd.positions = pos; vd.indices = idx; vd.normals = nrm; vd.uvs = uv; const m = new Mesh('plaza', sc); vd.applyToMesh(m); m.material = K.mats.PATH; m.parent = root; m.receiveShadows = true; m.isPickable = false;
    W.plazas = W.plazas.filter((p) => p.id !== it.id).concat([{ id: it.id, x: it.x, z: it.z, r: rad }]);
  }
  if (DEF[t].deco === 'house' && t !== 'townhouses' && r() < 0.45) {
    // a picket fence along the front garden, with a gate where the walkway runs through
    const h = hitOf(t), lz = h[3] + 0.75, x0 = h[0] - 0.15, x1 = h[1] + 0.15, door = DEF[t].door || 0, gap = 0.3, segs = [[x0, door - gap], [door + gap, x1]], ok = (lx) => { const [x, z] = toWorld(it, lx, lz); return Math.abs(x) < LIM && W.roads.every((rd) => rd === it.walk || rd.s.every((p) => Math.abs(p.x - x) > 1.6 || Math.abs(p.z - z) > 1.6 || Math.hypot(p.x - x, p.z - z) > halfW(rd.kind) + 0.2)) && W.items.every((o) => o === it || clearOf(o, x, z) > 0.12); };
    let good = true; for (let lx = x0; lx <= x1 + 0.01; lx += 0.2) if (Math.abs(lx - door) > gap && !ok(lx)) { good = false; break; }
    if (good) {
      const col = ['#efe8da', '#e6dccb', '#4a5a4a'][(r() * 3) | 0];
      segs.forEach(([a, b]) => { if (b - a < 0.15) return; const n = Math.max(1, Math.round((b - a) / 0.085));
        for (let k = 0; k <= n; k++) { const lx = a + ((b - a) * k) / n, [x, z] = toWorld(it, lx, lz), y = hAt(x, z) - rootY; const pk = MeshBuilder.CreateBox('pk', { width: 0.035, height: 0.26, depth: 0.02 }, sc); pk.position.set(lx, y + 0.13, lz); parts.push(colorize(pk, col)); const tp = MeshBuilder.CreateSphere('ps', { diameter: 0.065, segments: 4 }, sc); tp.position.set(lx, y + 0.275, lz); tp.scaling.y = 0.55; parts.push(colorize(tp, '#f4f7fb')); }
        const [ax, az] = toWorld(it, a, lz), [bx2, bz2] = toWorld(it, b, lz), ya = (hAt(ax, az) + hAt(bx2, bz2)) / 2 - rootY;
        [0.08, 0.2].forEach((hh) => { const rl = MeshBuilder.CreateBox('rl', { width: b - a, height: 0.03, depth: 0.02 }, sc); rl.position.set((a + b) / 2, ya + hh, lz - 0.02); parts.push(colorize(rl, col)); });
        links.push([ax, az, bx2, bz2]); });
      [door - gap, door + gap].forEach((lx) => { const [x, z] = toWorld(it, lx, lz), y = hAt(x, z) - rootY; const gp = MeshBuilder.CreateBox('gp', { width: 0.06, height: 0.34, depth: 0.06 }, sc); gp.position.set(lx, y + 0.17, lz); parts.push(colorize(gp, col)); const c = MeshBuilder.CreateSphere('gc', { diameter: 0.12, segments: 4 }, sc); c.position.set(lx, y + 0.36, lz); c.scaling.y = 0.6; parts.push(colorize(c, '#f4f7fb')); });
    }
  }
  if (parts.length) { const m = Mesh.MergeMeshes(parts, true, true); m.material = K.mats.VC; m.parent = root; }
}

function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
// where two buildings stand close, join them with a garden wall, fence or hedge and let snow drift into the gap;
// where two fronts face each other across a lane, string lights or bunting between them
function neighbourLinks(it, root, r, rootY) {
  const h = hitOf(it.type), out = []; if (!h || !DEF[it.type].pop) return out;
  const sc = K.scene, parts = [], mine = corners(it.type, it.x, it.z, it.rot), loc = (x, z) => toLocal(it, x, z);
  const bx = (w, hh, d, col, x, y, z, ry) => { const b = MeshBuilder.CreateBox('lk', { width: w, height: hh, depth: d }, sc); b.position.set(x, y, z); b.rotation.y = ry; parts.push(colorize(b, col)); return b; };
  const ball = (k, col, x, y, z, sy) => { const b = MeshBuilder.CreateSphere('lb', { diameter: k, segments: 5 }, sc); b.position.set(x, y, z); b.scaling.y = sy; parts.push(colorize(b, col)); };
  for (const o of W.items) {
    if (o === it || !hitOf(o.type) || !DEF[o.type].pop || Math.abs(o.x - it.x) > 12 || Math.abs(o.z - it.z) > 12) continue;
    const gap = quadGap(mine, corners(o.type, o.x, o.z, o.rot)), mineFirst = it.id < o.id, q = rng(numSeed(mineFirst ? it.id + o.id : o.id + it.id));
    if (gap < 2.2 && gap > -0.05) {
      // the point on my front-side wall nearest the neighbour, then the nearest point on theirs
      const [olx] = loc(o.x, o.z), lx = Math.max(h[0], Math.min(h[1], olx)), lz = h[3] - 0.3 - q() * 0.2, [ax, az] = toWorld(it, lx, lz);
      const oh = hitOf(o.type), [blx, blz] = toLocal(o, ax, az), [bwx, bwz] = toWorld(o, Math.max(oh[0], Math.min(oh[1], blx)), Math.max(oh[2], Math.min(oh[3], blz)));
      const L = Math.hypot(bwx - ax, bwz - az); if (L > 2.6) continue;
      const [la, lza] = loc(ax, az), [lb, lzb] = loc(bwx, bwz), cx = (la + lb) / 2, cz = (lza + lzb) / 2, ang = Math.atan2(-(lzb - lza), lb - la), y = hAt((ax + bwx) / 2, (az + bwz) / 2) - rootY;
      out.push([ax, az, bwx, bwz]);
      if (!mineFirst) continue;
      if (L > 0.35) {
        const kind = q();
        if (kind < 0.4) { bx(L + 0.05, 0.26, 0.2, '#8f8c84', cx, y + 0.13, cz, ang); bx(L + 0.08, 0.06, 0.25, '#f4f7fb', cx, y + 0.29, cz, ang); }
        else if (kind < 0.7) { const n = Math.max(2, Math.round(L / 0.12)); for (let k = 0; k <= n; k++) { const t = k / n, px = la + (lb - la) * t, pz = lza + (lzb - lza) * t; bx(0.04, 0.28, 0.02, '#efe8da', px, y + 0.14, pz, ang); ball(0.055, '#f4f7fb', px, y + 0.295, pz, 0.5); } [0.09, 0.21].forEach((hh) => bx(L, 0.035, 0.02, '#efe8da', cx, y + hh, cz - 0.02, ang)); }
        else { const n = Math.max(2, Math.round(L / 0.22)); for (let k = 0; k <= n; k++) { const t = k / n, px = la + (lb - la) * t, pz = lza + (lzb - lza) * t; ball(0.3, '#2f5e43', px, y + 0.15, pz, 0.85); ball(0.26, '#f4f7fb', px, y + 0.26, pz, 0.42); } }
      }
      // snow heaped in the gap behind
      for (let k = 0; k < 3; k++) { const t = 0.3 + k * 0.25, gx = (la + lb) / 2 + (q() - 0.5) * 0.2, gz = cz - 0.35 - t; ball(Math.max(0.3, L * 0.9), '#f4f7fb', gx, y + 0.02, gz, 0.35); }
    } else if (mineFirst && gap > 2.5 && gap < 9) {
      const f1 = [Math.sin(it.rot), Math.cos(it.rot)], f2 = [Math.sin(o.rot), Math.cos(o.rot)], dx = o.x - it.x, dz = o.z - it.z, dl = Math.hypot(dx, dz);
      if (f1[0] * dx / dl + f1[1] * dz / dl < 0.75 || -(f2[0] * dx / dl + f2[1] * dz / dl) < 0.75 || q() > 0.55) continue;
      const mid = nearestRoad((it.x + o.x) / 2, (it.z + o.z) / 2, (k, rd) => LANE(k) && !rd.auto); if (!mid || mid.d > 2) continue;
      const [ax, az] = toWorld(it, (q() - 0.5) * 0.6, h[3] - 0.05), ohit = hitOf(o.type), [bwx, bwz] = toWorld(o, (q() - 0.5) * 0.6, ohit[3] - 0.05);
      const [la, lza] = loc(ax, az), [lb, lzb] = loc(bwx, bwz), ya = (it.padY ?? hAt(ax, az)) + 1.15 - rootY, yb = (o.padY ?? hAt(bwx, bwz)) + 1.15 - rootY, flags = q() < 0.45, cols = ['#c8323c', '#f1e8d6', '#2d6b4a', '#d9b25a'];
      const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(V(la + (lb - la) * t, ya + (yb - ya) * t - 0.45 * 4 * t * (1 - t), lza + (lzb - lza) * t)); }
      const tb = MeshBuilder.CreateTube('st', { path: pts, radius: 0.008, tessellation: 3 }, sc); parts.push(colorize(tb, '#2a2620'));
      const ang = Math.atan2(-(lzb - lza), lb - la);
      for (let k = 1; k < 16; k++) { const p = pts[k];
        if (flags) { const fl = MeshBuilder.CreateCylinder('fl', { diameterTop: 0, diameterBottom: 0.16, height: 0.2, tessellation: 3 }, sc); fl.position.set(p.x, p.y - 0.1, p.z); fl.rotation.set(0, ang + PI / 6, PI); fl.scaling.z = 0.15; parts.push(colorize(fl, cols[k % cols.length])); }
        else { const b = MeshBuilder.CreateSphere('bl', { diameter: 0.07, segments: 4 }, sc); b.position.set(p.x, p.y - 0.04, p.z); b.material = K.mats.BULB[k % 4]; b.parent = root; } }
      [[la, lza, ya], [lb, lzb, yb]].forEach(([x, z, yy]) => bx(0.04, 0.04, 0.14, '#1d2430', x, yy, z, ang + PI / 2));
    }
  }
  if (parts.length) { const m = Mesh.MergeMeshes(parts, true, true); m.material = K.mats.VC; m.parent = root; }
  return out;
}


// ---------- walk graph ----------
export function buildGraph() {
  const nodes = [], adj = [], hm = new Map();
  W.roads.filter((rd) => LANE(rd.kind)).forEach((rd) => { let prev = -1; samples(rd.pts, 1).forEach((p) => { const id = nodes.length; nodes.push({ x: p.x, z: p.z, r: rd.id, k: rd.kind, lane: rd.kind === 'road' ? 0.55 : rd.kind === 'path' ? 0.18 : 0.06 }); adj.push([]); if (prev >= 0) { adj[id].push(prev); adj[prev].push(id); } prev = id; const k = Math.round(p.x) + ',' + Math.round(p.z); if (!hm.has(k)) hm.set(k, []); hm.get(k).push(id); }); });
  nodes.forEach((n, i) => { const cx = Math.round(n.x), cz = Math.round(n.z); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const l = hm.get(cx + dx + ',' + (cz + dz)); if (l) for (const j of l) if (j > i && nodes[j].r !== n.r && Math.hypot(nodes[j].x - n.x, nodes[j].z - n.z) < 0.95) { adj[i].push(j); adj[j].push(i); } } });
  W.nodes = nodes; W.adj = adj;
  const near = (f, road) => { let b = -1, bd = 1e9; nodes.forEach((n, i) => { if (road && n.k !== 'road') return; const d = (n.x - f.g.position.x) ** 2 + (n.z - f.g.position.z) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
  W.folk.forEach((f) => { f.path = []; f.tgt = null; if (!nodes.length) { f.free = 1; return; } if (!f.free) f.node = near(f); });
  W.sleighs.forEach((s) => { s.path = []; s.tgt = null; s.node = near(s, 1); s.g.setEnabled(s.node >= 0); });
}

// ---------- pieces ----------
export function autoRot(t, x, z, sd) { const d = DEF[t]; if (d.nat) return rng(sd)() * PI * 2; const n = nearestRoad(x, z, (k, rd) => LANE(k) && !rd.auto); let a = n && n.d < 7 ? Math.atan2(n.p.x - x, n.p.z - z) : 0; if (t === 'lights' && n) a += PI / 2; return a; }
export function seatY(t, x, z, rot) {
  const d = DEF[t]; if (!d.foot) return hAt(x, z) - 0.03;
  const [w, dd] = d.foot, c = Math.cos(rot), s = Math.sin(rot);
  const hs = [[0, 0], [w / 2, dd / 2], [-w / 2, dd / 2], [w / 2, -dd / 2], [-w / 2, -dd / 2]].map(([a, b]) => hAt(x + a * c + b * s, z - a * s + b * c));
  return d.flat ? Math.max(...hs) : hs.reduce((p, q) => p + q) / 5;
}
function bumps(t, x, z, rot, it) {
  if (Math.abs(it.x - x) > 9 || Math.abs(it.z - z) > 9) return false;
  const d = DEF[t], o = DEF[it.type], h = hitOf(t), oh = hitOf(it.type);
  if (h && oh) return quadGap(corners(t, x, z, rot), corners(it.type, it.x, it.z, it.rot)) < 0.02;
  if (h) return ptBox(h, x, z, rot, it.x, it.z) < o.r * (o.nat ? 0.55 : 0.75);
  if (oh) return ptBox(oh, it.x, it.z, it.rot, x, z) < d.r * (d.nat ? 0.55 : 0.75);
  return Math.hypot(it.x - x, it.z - z) < (d.r + o.r) * (d.nat && o.nat ? 0.55 : 0.82);
}
// trees standing where a new piece goes (they make way for it)
export function natureUnder(t, x, z, rot = 0) { return DEF[t].nat ? [] : W.items.filter((it) => DEF[it.type].nat && bumps(t, x, z, rot, it)); }
// trees standing on a newly drawn line
export function natureOnLine(kind, pts) { const ps = samples(pts, 0.5), w = halfW(kind) + 0.25; return W.items.filter((it) => DEF[it.type].nat && ps.some((p) => Math.abs(p.x - it.x) < 3 && Math.abs(p.z - it.z) < 3 && Math.hypot(p.x - it.x, p.z - it.z) < w + DEF[it.type].r * 0.6)); }
// why a piece can't go here (or '' when it can)
export function why(t, x, z, rot = 0) {
  const d = DEF[t], lim = d.nat ? LIM + 7 : LIM;
  if (Math.abs(x) > lim || Math.abs(z) > lim) return d.nat ? 'That\u2019s deep in the woods already' : 'That\u2019s past the edge of the village';
  const h = hitOf(t), name = (o) => 'the ' + DEF[o.type].label.toLowerCase();
  for (const it of W.items) {
    if (!d.nat && DEF[it.type].nat) continue; // buildings and street pieces clear trees out of the way
    if (bumps(t, x, z, rot, it)) return d.nat && DEF[it.type].nat ? 'Too close to ' + name(it) : 'That would bump into ' + name(it);
  }
  for (const rd of W.roads) {
    if (rd.auto) continue; if (d.over && LANE(rd.kind)) continue;
    const lim2 = halfW(rd.kind) + (h ? 0.05 : d.street ? d.r * 0.4 : d.r * 0.75);
    for (const p of rd.s) { if (Math.abs(p.x - x) > 4 || Math.abs(p.z - z) > 4) continue; if ((h ? ptBox(h, x, z, rot, p.x, p.z) : Math.hypot(p.x - x, p.z - z)) < lim2) return (d.nat ? 'Trees can\u2019t grow on the ' : 'That\u2019s on the ') + KIND_NAME[rd.kind]; }
  }
  return '';
}
export const valid = (t, x, z, rot) => !why(t, x, z, rot);
// of a few possible seeds, the one that looks least like the same kind of building already in town
export function pickSeed(t, near = W.items) {
  const same = near.filter((o) => o.type === t).map((o) => o.sd);
  let best = (Math.random() * 1e9) | 0; if (!same.length || !hitOf(t)) return best;
  let bs = -1; for (let k = 0; k < 10; k++) { const c = k ? (Math.random() * 1e9) | 0 : best; let m = 1e9; for (const o of same) m = Math.min(m, styleDistance(t, c, o)); if (m > bs) { bs = m; best = c; } }
  return best;
}
export function makeModel(t, sd, ghost, cu) {
  const d = DEF[t], root = buildPiece(t, sd, cu);
  if (d.plinth) { const [w, dd] = d.foot; const b = MeshBuilder.CreateBox('plinth', { width: w + 0.06, height: 1.6, depth: dd + 0.06 }, K.scene); b.parent = root; b.position.y = -0.79; b.material = d.plinth === 'snow' ? K.mats.SNOW : K.mats.stone2; }
  const meshes = bake(root, d.plinth ? sd || 1 : 0);
  if (ghost) { root.getChildMeshes(false).forEach((m) => { m.material = K.mats.GHOST; m.isPickable = false; }); return root; }
  meshes.forEach((m) => { if (m.material === K.mats.POOL) { K.glow && K.glow.addExcludedMesh(m); return; } if (m.material.alpha < 1 || m.material === K.mats.CAP) { m.receiveShadows = true; return; } caster(m); });
  root.getChildMeshes(false).forEach((m) => { m.isPickable = false; m.cullingStrategy = 1; if (!m.receiveShadows) m.receiveShadows = true; });
  return root;
}
function smokeAt(pos) {
  const ps = new ParticleSystem('smoke', 40, K.scene); ps.particleTexture = glowTex(); ps.emitter = pos.clone(); ps.minEmitBox = Vector3.Zero(); ps.maxEmitBox = Vector3.Zero();
  ps.direction1 = V(-0.05, 1, -0.05); ps.direction2 = V(0.15, 1, 0.1); ps.minEmitPower = 0.25; ps.maxEmitPower = 0.4; ps.minLifeTime = 3.5; ps.maxLifeTime = 5; ps.emitRate = 1.6;
  ps.minSize = 0.25; ps.maxSize = 0.4; ps.addSizeGradient(0, 0.25); ps.addSizeGradient(1, 1.6);
  ps.addColorGradient(0, new Color4(0.75, 0.78, 0.85, 0)); ps.addColorGradient(0.15, new Color4(0.75, 0.78, 0.85, 0.3)); ps.addColorGradient(1, new Color4(0.7, 0.74, 0.8, 0));
  ps.blendMode = ParticleSystem.BLENDMODE_STANDARD; ps.gravity = V(0.08, 0, 0); ps.updateSpeed = 0.02; ps.preWarmCycles = 80; ps.start(); return ps;
}
function sparksAt(pos) {
  const ps = new ParticleSystem('sparks', 30, K.scene); ps.particleTexture = glowTex(); ps.emitter = pos.clone(); ps.minEmitBox = V(-0.06, 0, -0.06); ps.maxEmitBox = V(0.06, 0, 0.06);
  ps.direction1 = V(-0.2, 1, -0.2); ps.direction2 = V(0.2, 1.4, 0.2); ps.minEmitPower = 0.4; ps.maxEmitPower = 0.9; ps.minLifeTime = 0.6; ps.maxLifeTime = 1.4; ps.emitRate = 9;
  ps.minSize = 0.03; ps.maxSize = 0.06; ps.color1 = new Color4(1, 0.7, 0.25, 1); ps.color2 = new Color4(1, 0.45, 0.1, 1); ps.colorDead = new Color4(0.6, 0.1, 0, 0);
  ps.blendMode = ParticleSystem.BLENDMODE_ADD; ps.gravity = V(0, -0.3, 0); ps.updateSpeed = 0.02; ps.start(); return ps;
}
// ---------- planted trees ----------
// Every planted tree of one shape is drawn in a single call (thin instances), so a village can hold
// a thousand trees for the cost of a dozen meshes.
const TREES = { dirty: false, hosts: new Map() };
export const treesChanged = () => { TREES.dirty = true; };
function treeRoot(t, sd, rot) {
  const tmp = buildPiece(t, sd); tmp.rotation.y = rot; tmp.computeWorldMatrix(true);
  const parts = tmp.getChildMeshes(false).filter((m) => m.metadata && m.metadata.tpl).map((m) => ({ tpl: m.metadata.tpl, m: m.computeWorldMatrix(true).clone() }));
  tmp.dispose();
  const root = new TransformNode('tree', K.scene); root.metadata = { smoke: [], lights: [], parts }; TREES.dirty = true; return root;
}
const TS = new Matrix(), TT = new Matrix(), TA = new Matrix(), TB = new Matrix();
export function flushTrees() {
  if (!TREES.dirty) return; TREES.dirty = false;
  const by = new Map(); let moving = false;
  const add = (it) => { const parts = it.root.metadata && it.root.metadata.parts; if (!parts) return; const p = it.root.position, k = it.root.scaling.x; if (k !== 1) moving = true; Matrix.ScalingToRef(k, k, k, TS); Matrix.TranslationToRef(p.x, p.y, p.z, TT);
    for (const part of parts) { let a = by.get(part.tpl); if (!a) by.set(part.tpl, (a = [])); part.m.multiplyToRef(TS, TA); TA.multiplyToRef(TT, TB); for (let i = 0; i < 16; i++) a.push(TB.m[i]); } };
  W.items.forEach(add); W.dying.forEach((it) => { if (it.root.metadata && it.root.metadata.parts) { moving = true; add(it); } });
  for (const tpl of by.keys()) if (!TREES.hosts.has(tpl)) { const h = tpl.clone('trees'); h.makeGeometryUnique(); h.metadata = null; h.setEnabled(true); h.isPickable = false; h.alwaysSelectAsActiveMesh = true; caster(h); TREES.hosts.set(tpl, h); }
  TREES.hosts.forEach((h, tpl) => { const a = by.get(tpl); h.setEnabled(!!a); if (a) h.thinInstanceSetBuffer('matrix', new Float32Array(a), 16, false); });
  if (moving) TREES.dirty = true; W.shadowDirty = true;
}
function moveSmoke(it) { it.root.computeWorldMatrix(true); const wm = it.root.getWorldMatrix(); (it.smoke || []).forEach((ps, i) => { ps.emitter = Vector3.TransformCoordinates(it.root.metadata.smoke[i], wm); }); (it.sparks || []).forEach((ps, i) => { ps.emitter = Vector3.TransformCoordinates(it.root.metadata.sparks[i], wm); }); }
export function place(t, x, z, rot, sd, anim, id, cu) {
  const d = DEF[t]; if (!d || d.tool) return null; if (sd == null) sd = (Math.random() * 1e9) | 0; if (rot == null) rot = autoRot(t, x, z, sd);
  const root = d.nat ? treeRoot(t, sd, rot) : makeModel(t, sd, false, cu);
  root.rotation.y = rot; root.position.set(x, seatY(t, x, z, rot), z);
  const it = { id: id || newId(), type: t, x, z, rot, sd, root, born: anim ? W.now : -9 }; if (cu && Object.keys(cu).length) it.cu = cu;
  if (anim) root.scaling.setAll(0.01);
  if (root.metadata.smoke.length) it.smoke = root.metadata.smoke.map(() => smokeAt(V()));
  if (root.metadata.sparks) it.sparks = root.metadata.sparks.map(() => sparksAt(V()));
  moveSmoke(it);
  W.items.push(it); W.shadowDirty = true;
  if (!W.loading) { const nb = neighbours(x, z, d.r + 10); if (graded(t)) { regrade(); nb.forEach((o) => DEF[o.type].door != null && makeWalk(o)); } else makeWalk(it); if (it.walk || graded(t)) { rebuildLines(x, z); buildGraph(); syncSleighs(); } decorate(it); decorateSoon(nb.filter((o) => o !== it)); if (!d.nat) refreshScatter(); }
  W.folk.forEach((f) => { if (f.free && Math.hypot(f.g.position.x - x, f.g.position.z - z) < d.r) { const p = freePoint(); if (p) { f.g.position.copyFrom(p); f.tgt = null; } } });
  return it;
}
export function removeItem(it, anim) { TREES.dirty = true; W.items = W.items.filter((i) => i !== it); W.plazas = W.plazas.filter((p) => p.id !== it.id); W.shadowDirty = true; const hadWalk = !!it.walk; dropWalk(it); const nb = W.loading ? [] : neighbours(it.x, it.z, DEF[it.type].r + 10); if (!W.loading && (hadWalk || graded(it.type))) { if (graded(it.type)) { regrade(); nb.forEach((o) => DEF[o.type].door != null && makeWalk(o)); } rebuildLines(it.x, it.z); buildGraph(); } if (!W.loading) { decorateSoon(nb); refreshScatter(); } [...(it.smoke || []), ...(it.sparks || [])].forEach((ps) => { ps.stop(); setTimeout(() => ps.dispose(), 5000); }); if (anim) { it.dying = W.now; W.dying.push(it); } else it.root.dispose(); }
W.dying = [];
export const itemData = (i) => { const v = [i.type, +i.x.toFixed(2), +i.z.toFixed(2), +i.rot.toFixed(3), i.sd]; if (i.cu) v.push(i.cu); return v; };
export function plantGrove(cx, cz, seed, anim, idFor) {
  const r = rng(seed), n = 14 + ((r() * 8) | 0), ids = [];
  for (let k = 0; k < n * 6 && ids.length < n; k++) { const a = r() * PI * 2, d = Math.sqrt(r()) * 4.6, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, q = r(), t = q < 0.95 ? 'pine' : q < 0.985 ? 'bare' : 'birch'; if (valid(t, x, z)) { const it = place(t, x, z, null, (r() * 1e9) | 0, anim, idFor ? idFor(ids.length) : undefined); if (anim) it.born = W.now + Math.random() * 0.4; ids.push(it.id); } }
  return ids;
}

// ---------- townsfolk & sleighs ----------
function freePoint(nx, nz) { for (let k = 0; k < 40; k++) { const x = nx != null ? nx + (Math.random() - 0.5) * 12 : (Math.random() - 0.5) * LIM * 1.8, z = nz != null ? nz + (Math.random() - 0.5) * 12 : (Math.random() - 0.5) * LIM * 1.8; if (Math.abs(x) > LIM || Math.abs(z) > LIM) continue; if (W.items.every((it) => clearOf(it, x, z) > 0.35)) return V(x, 0, z); } return null; }
export function spawn(instant) {
  const r = rng((Math.random() * 1e9) | 0), f = { g: role(person(r), r), side: r() < 0.5 ? -1 : 1, sp: 0.42 + r() * 0.3, ph: r() * 9, t: instant ? -9 : W.now, wait: r() * 2, path: [] };
  if (W.nodes.length && r() < 0.8) { f.node = (W.nodes.length * r()) | 0; f.g.position.set(W.nodes[f.node].x, 0, W.nodes[f.node].z); } else { const b = W.items[(r() * W.items.length) | 0], p = freePoint(b && b.x, b && b.z); if (!p) { f.g.dispose(); return; } f.free = 1; f.g.position.copyFrom(p); }
  f.g.scaling.setAll(instant ? 1 : 0.01); W.folk.push(f);
}
function planGraph(f, road) {
  const N = W.nodes, ok = (n) => !road || N[n].k === 'road', prev = new Map([[f.node, -1]]), q = [f.node]; let h = 0;
  while (h < q.length && q.length < 600) { const c = q[h++]; for (const n of W.adj[c]) if (ok(n) && !prev.has(n)) { prev.set(n, c); q.push(n); } }
  const cand = q.slice(Math.min(q.length - 1, road ? 15 : 6)), goal = cand[(Math.random() * cand.length) | 0], path = []; let k = goal;
  while (k !== f.node && k != null && k !== -1) { path.unshift(k); k = prev.get(k); } f.path = path;
}
export const popTarget = () => Math.min(W.maxFolk || 60, 4 + W.items.reduce((s, i) => s + (DEF[i.type].pop || 0), 0));
export function syncSleighs() {
  const roadNodes = W.nodes.map((n, i) => (n.k === 'road' ? i : -1)).filter((i) => i >= 0), want = roadNodes.length ? Math.min(2, 1 + (roadNodes.length > 90)) : 0;
  while (W.sleighs.length < want) { const s = { g: sleigh(), side: 1, sp: 1.05, ph: 0, path: [], wait: 0, sl: 1 }; s.node = roadNodes[(Math.random() * roadNodes.length) | 0]; s.g.position.set(W.nodes[s.node].x, 0, W.nodes[s.node].z); W.sleighs.push(s); }
  while (W.sleighs.length > want) W.sleighs.pop().g.dispose();
}
export function walk(f, dt, t) {
  const g = f.g, lift = f.free ? 0 : 0.08, legs = g.metadata.legs;
  const still = () => { legs.forEach((l) => (l.rotation.x *= 0.9)); g.position.y = hAt(g.position.x, g.position.z) + lift; };
  if (f.wait > 0) { f.wait -= dt; still(); return; }
  if (!f.tgt) {
    if (f.free || !W.nodes.length) { if (f.sl) return; f.free = 1; const p = freePoint(g.position.x, g.position.z); if (!p) { f.wait = 2; return; } f.tgt = p; }
    else {
      if (f.node == null || f.node < 0 || f.node >= W.nodes.length) f.node = 0;
      if (!f.path.length) { planGraph(f, f.sl); if (!f.path.length) { f.wait = 2; return; } }
      const nx = f.path.shift(), a = W.nodes[f.node], b = W.nodes[nx], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, ln = (f.sl ? 0.42 : Math.min(a.lane, b.lane)) * f.side;
      f.tgt = V(b.x - (dz / l) * ln, 0, b.z + (dx / l) * ln); f.next = nx;
    }
  }
  const dx = f.tgt.x - g.position.x, dz = f.tgt.z - g.position.z, Ld = Math.hypot(dx, dz);
  if (Ld < 0.06) { f.tgt = null; if (f.free) f.wait = 1 + Math.random() * 4; else { f.node = f.next; if (!f.path.length) f.wait = f.sl ? 1 : 1.5 + Math.random() * 4; } still(); return; }
  const st = Math.min(Ld, f.sp * dt); g.position.x += (dx / Ld) * st; g.position.z += (dz / Ld) * st;
  let dr = Math.atan2(dx, dz) - g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); g.rotation.y += dr * Math.min(1, dt * (f.sl ? 3 : 8));
  const sp = f.sl ? 7 : 9; g.position.y = hAt(g.position.x, g.position.z) + lift + (f.sl ? 0 : Math.abs(Math.sin(t * sp + f.ph)) * 0.025);
  legs.forEach((l, j) => (l.rotation.x = Math.sin(t * sp + f.ph + (j % 2 ? PI : 0) + (j > 1 ? PI / 2 : 0)) * 0.5));
}

// ---------- save & load ----------
// A village is { items: {id: [type,x,z,rot,seed]}, roads: {id: [kind, points]}, strokes: {id: [x,z,dir]} }.
// Older saves (and the starting village) use plain lists, which load() still accepts.
// where the open village is kept on this phone: a village of your own, or the cached copy of a shared one
let KEY = 'xmasvillage-v1';
export const localKey = (id) => (id === 'v1' ? 'xmasvillage-v1' : 'xmasvillage-v-' + id);
export const sharedKey = (room) => 'xmasvillage-shared-' + room;
export const useStore = (key) => { KEY = key; };
export const readStore = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
const r2 = (p) => [+p[0].toFixed(2), +p[1].toFixed(2)];
export const roadData = (r) => [r.kind, r.pts.map(r2)];
export const serialize = () => ({
  items: Object.fromEntries(W.items.map((i) => [i.id, itemData(i)])),
  roads: Object.fromEntries(W.roads.filter((r) => !r.auto).map((r) => [r.id, roadData(r)])),
  strokes: Object.fromEntries(W.strokes.map((s) => [s[3], s.slice(0, 3)])),
});
export function save() { try { localStorage.setItem(KEY, JSON.stringify(serialize())); } catch (e) { /* storage unavailable */ } }
export function loadSaved() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
const entries = (v) => (Array.isArray(v) ? v.map((x) => [null, x]) : Object.entries(v || {}));
export function load(data, anim) { W.plazas = [];
  W.loading = true;
  W.items.slice().forEach((i) => removeItem(i, anim)); W.roads.slice().forEach(dropRoad);
  W.strokes = entries(data.strokes).map(([id, s]) => [s[0], s[1], s[2], id || newId()]); computeHeights(); updateTerrain();
  entries(data.roads).forEach(([id, [k, p]]) => addRoad(k, p, id));
  entries(data.items).forEach(([id, d]) => { if (DEF[d[0]]) place(d[0], d[1], d[2], d[3], d[4], anim, id || undefined, d[5]); });
  (data.groves || []).forEach(([x, z, sd]) => plantGrove(x, z, sd));
  W.items.forEach(makeWalk); regrade(); rebuildLines(); buildGraph(); syncSleighs();
  W.loading = false; W.items.forEach(decorate); refreshScatter(); W.shadowDirty = true;
}

// ---------- shared building steps ----------
// Every change is one small step that can be applied here, sent to a partner, and undone.
export function applyOp(op, anim = true) {
  const v = op.v;
  switch (op.t) {
    case 'item+': { const old = W.items.find((i) => i.id === op.id); if (old) removeItem(old, false); if (DEF[v[0]]) place(v[0], v[1], v[2], v[3], v[4], old && old.type === v[0] ? false : anim, op.id, v[5]); break; }
    case 'item-': { const it = W.items.find((i) => i.id === op.id); if (it) removeItem(it, anim); break; }
    case 'road+': { const old = W.roads.find((r) => r.id === op.id); if (old) dropRoad(old); linesChanged(addRoad(v[0], v[1], op.id)); break; }
    case 'road-': { const rd = W.roads.find((r) => r.id === op.id); if (rd) { dropRoad(rd); linesChanged(rd); } break; }
    case 'stroke+': W.strokes = W.strokes.filter((x) => x[3] !== op.id); W.strokes.push([v[0], v[1], v[2], op.id]); terrainChanged(v[0], v[1]); break;
    case 'stroke-': { const st = W.strokes.find((x) => x[3] === op.id); W.strokes = W.strokes.filter((x) => x[3] !== op.id); terrainChanged(st && st[0], st && st[1]); break; }
    case 'clear': load({}, anim); break;
    case 'load': load(v || {}, anim); break;
    default: return false;
  }
  return true;
}
// the step that undoes op, worked out before op is applied
export function inverseOf(op) {
  switch (op.t) {
    case 'item+': { const it = W.items.find((i) => i.id === op.id); return it ? { t: 'item+', id: it.id, v: itemData(it) } : { t: 'item-', id: op.id }; }
    case 'item-': { const it = W.items.find((i) => i.id === op.id); return it ? { t: 'item+', id: it.id, v: itemData(it) } : null; }
    case 'road+': { const rd = W.roads.find((r) => r.id === op.id); return rd ? { t: 'road+', id: rd.id, v: roadData(rd) } : { t: 'road-', id: op.id }; }
    case 'road-': { const rd = W.roads.find((r) => r.id === op.id); return rd ? { t: 'road+', id: rd.id, v: roadData(rd) } : null; }
    case 'stroke+': return { t: 'stroke-', id: op.id };
    case 'stroke-': { const s = W.strokes.find((x) => x[3] === op.id); return s ? { t: 'stroke+', id: s[3], v: s.slice(0, 3) } : null; }
    default: return { t: 'load', v: serialize() };
  }
}
export const DEFAULT = {
  strokes: [[-20, -14, 1], [-20, -14, 1], [-23, -17, 1], [18, 14, 1], [18, 14, 1], [22, -17, 1], [24, -20, 1], [-9, 20, 1], [9, -22, 1], [9, -22, 1], [-25, 12, 1], [25, 10, 1]],
  roads: [['road', [[-27, 5], [-18, 3], [-8, 0], [2, -1], [12, 1], [20, 4], [27, 2]]], ['road', [[2, -1], [3, -8], [1, -15], [4, -24]]], ['path', [[12, 1], [13, 7], [9, 11], [2, 10], [-3, 6], [-8, 0]]], ['path', [[20, 4], [22, -4], [25, -9]]], ['path', [[-18, 3], [-20, 11], [-15, 17]]],
    ['fence', [[-18, 5.2], [-16.6, 4.7], [-14.4, 4.6]]], ['wall', [[-27, -8.5], [-21.5, -7.6], [-16, -9.2]]], ['wall', [[14, 16.5], [19, 17.5], [24, 15.5]]]],
  items: [['stone', -21, -0.8], ['wine', -13, -2.4], ['tea', -9, -3.3], ['townhouses', -4.5, -3.9], ['inn', 6.6, -3.2], ['wine', 10.5, -2.4], ['tea', 16, -1], ['cottage', -16, 6.6], ['stone', -11, 4.8], ['shop', 16.5, 8], ['tea', 22.5, 8], ['chapel', -2.2, -11], ['stone', 7, -13], ['cottage', -1.6, -17.5], ['townhall', -9, -8.3],
    ['rink', 12, -10], ['bigtree', 3.5, 4.5], ['gazebo', 7, 7.2], ['park', 1, 6.6], ['cocoa', 0, 2], ['chestnut', -2.5, 1.4], ['carolers', 2.5, 2], ['treelot', -8, 5.6],
    ['lamp', -14, -0.2], ['lamp', -6, -2], ['lamp', 4, 1.3], ['lamp', 13.5, -0.8], ['lamp', -20, 5], ['lamp', 9, -1.6], ['lamp', 4.8, -6], ['lamp', -0.6, -14],
    ['lights', -11, 1.05], ['lights', 7, -0.1], ['lights', 2.6, -5], ['pine', -19, -4.5], ['pine', -6, -6.5], ['pine', 9, -6.5], ['pine', 18.5, -4.5], ['pine', -14, 9], ['pine', -6.5, 9.8], ['pine', 19, 12], ['pine', 14, 13],
    ['bare', -13.5, 8.4], ['bare', 15, -5], ['bare', -17, -5.6], ['birch', -10.5, 10.5], ['birch', 20.5, 11], ['bare', 10, 12.5], ['birch', -4, -13]].map(([t, x, z]) => [t, x, z, null, (x * 997 + z * 131) | 0]),
  groves: [[-20, -14, 11], [18, 14, 12], [-24, 15, 13], [22, -17, 14], [-9, 20, 15], [9, -22, 16], [-26, -3, 17], [25, -1, 18], [0, 24, 19], [-15, -20, 20]],
};

// ---------- winter ground cover: dry grass, holly, frosted shrubs ----------
let scatter = null;
function scatterTemplates() {
  const sc = K.scene, mk = (parts) => { const m = Mesh.MergeMeshes(parts, true, true); m.material = K.mats.VC; m.isPickable = false; m.receiveShadows = true; return m; };
  const r = rng(5), tuft = [], holly = [], shrub = [];
  for (let i = 0; i < 7; i++) { const b = MeshBuilder.CreateCylinder('b', { diameterTop: 0, diameterBottom: 0.025, height: 0.16 + r() * 0.16, tessellation: 3 }, sc); b.position.set((r() - 0.5) * 0.12, 0.09, (r() - 0.5) * 0.12); b.rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6); tuft.push(colorize(b, ['#b59a6a', '#8a7a4e', '#a3925e', '#6f7a4a'][i % 4])); }
  for (let i = 0; i < 4; i++) { const b = MeshBuilder.CreateSphere('h', { diameter: 0.14 + r() * 0.05, segments: 5 }, sc); b.position.set((r() - 0.5) * 0.14, 0.07, (r() - 0.5) * 0.14); b.scaling.y = 0.8; holly.push(colorize(b, '#1f4a2e')); }
  for (let i = 0; i < 5; i++) { const b = MeshBuilder.CreateSphere('br', { diameter: 0.035, segments: 3 }, sc); b.position.set((r() - 0.5) * 0.16, 0.1 + r() * 0.05, (r() - 0.5) * 0.16); holly.push(colorize(b, '#c8323c')); }
  const cap = MeshBuilder.CreateSphere('hc', { diameter: 0.2, segments: 5 }, sc); cap.position.y = 0.12; cap.scaling.y = 0.4; holly.push(colorize(cap, '#f4f7fb'));
  for (let i = 0; i < 3; i++) { const b = MeshBuilder.CreateSphere('s', { diameter: 0.22 + r() * 0.08, segments: 5 }, sc); b.position.set((r() - 0.5) * 0.18, 0.1, (r() - 0.5) * 0.18); b.scaling.y = 0.75; shrub.push(colorize(b, '#55745d')); const c = MeshBuilder.CreateSphere('c', { diameter: 0.29, segments: 6 }, sc); c.position.set(b.position.x, 0.15, b.position.z); c.scaling.y = 0.55; shrub.push(colorize(c, '#f4f7fb')); }
  const pts = [], q = rng(77);
  for (let i = 0; i < 1500; i++) { const x = (q() - 0.5) * 2 * (LIM + 2), z = (q() - 0.5) * 2 * (LIM + 2), n = vnoise(x * 0.16 + 4, z * 0.16), k = q(); if ((n < 0 && k < 0.8) || k >= 0.89) continue; const t = k < 0.8 ? 0 : k < 0.86 ? 1 : 2; pts.push([x, z, t, q() * PI * 2, 0.7 + q() * 0.8]); }
  return { meshes: [mk(tuft), mk(holly), mk(shrub)], pts };
}
export function refreshScatter() {
  if (!scatter) scatter = scatterTemplates();
  const blocked = new Set(), key = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
  for (const rd of W.roads) { const R = halfW(rd.kind) + 0.25; for (const p of rd.s) for (let dx = -R; dx <= R; dx += 0.5) for (let dz = -R; dz <= R; dz += 0.5) if (dx * dx + dz * dz <= R * R) blocked.add(key(p.x + dx, p.z + dz)); }
  const bufs = [[], [], []], m = new Matrix();
  for (const [x, z, t, ro, sc] of scatter.pts) {
    if (blocked.has(key(x, z))) continue;
    if (W.items.some((it) => Math.abs(it.x - x) < 4 && Math.abs(it.z - z) < 4 && clearOf(it, x, z) < 0.25)) continue;
      if (W.plazas.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 0.2)) continue;
    Matrix.ComposeToRef(new Vector3(sc, sc, sc), Quaternion.RotationAxis(Vector3.Up(), ro), new Vector3(x, hAt(x, z) - 0.02, z), m); bufs[t].push(...m.toArray());
  }
  scatter.meshes.forEach((mesh, i) => mesh.thinInstanceSetBuffer('matrix', new Float32Array(bufs[i]), 16));
}

// ---------- dogs out for a walk with their people ----------
W.dogs = [];
export function syncDogs() {
  const want = Math.min(5, Math.floor(W.folk.length / 7));
  while (W.dogs.length < want) { const r = rng((Math.random() * 1e9) | 0); W.dogs.push({ g: dog(r), owner: null, ph: r() * 9, side: r() < 0.5 ? -1 : 1 }); }
  while (W.dogs.length > want) W.dogs.pop().g.dispose();
}
export function walkDogs(dt, t) {
  for (const d of W.dogs) {
    if (!d.owner || !W.folk.includes(d.owner)) { d.owner = W.folk[(Math.random() * W.folk.length) | 0]; if (!d.owner) continue; d.g.position.copyFrom(d.owner.g.position); }
    const o = d.owner.g, a = o.rotation.y, tx = o.position.x - Math.sin(a) * 0.1 + Math.cos(a) * 0.32 * d.side, tz = o.position.z - Math.cos(a) * 0.1 - Math.sin(a) * 0.32 * d.side;
    const dx = tx - d.g.position.x, dz = tz - d.g.position.z, L = Math.hypot(dx, dz), md = d.g.metadata;
    if (L > 0.08) { const st = Math.min(L, Math.max(0.5, L * 2.2) * dt); d.g.position.x += (dx / L) * st; d.g.position.z += (dz / L) * st; let dr = Math.atan2(dx, dz) - d.g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); d.g.rotation.y += dr * Math.min(1, dt * 8); md.legs.forEach((l, j) => (l.rotation.x = Math.sin(t * 16 + d.ph + (j % 2 ? PI : 0) + (j > 1 ? PI : 0)) * 0.6)); }
    else md.legs.forEach((l) => (l.rotation.x *= 0.85));
    md.tail.rotation.y = Math.sin(t * 12 + d.ph) * 0.5;
    d.g.position.y = hAt(d.g.position.x, d.g.position.z) + (d.owner.free ? 0 : 0.08);
  }
}
