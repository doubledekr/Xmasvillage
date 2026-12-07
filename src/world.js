// The village world: terrain, lanes, placed pieces, townsfolk, sleighs, smoke and saving.
import { Color4, Matrix, Mesh, MeshBuilder, ParticleSystem, Quaternion, StandardMaterial, Color3, Vector3, VertexBuffer, VertexData, Curve3 } from './bjs.js';
import { K, PI, V, rng, vnoise, ss, colorize, bake, glowTex, jit } from './kit.js';
import { buildPiece, templates, person, sleigh, buildDecor, DECOR, dog } from './models.js';

export const LIM = 28;
export const DEF = {
  stone: { label: 'Stone cottage', sw: '#9b9a94', r: 1.6, foot: [1.7, 1.3], plinth: 1, pop: 2, door: 0.15, deco: 'house' },
  wine: { label: 'Wine merchant', sw: '#566f4c', r: 1.2, foot: [1.5, 1.3], plinth: 1, pop: 2, door: 0.32, deco: 'shop' },
  tea: { label: 'Tea shoppe', sw: '#d8c3a0', r: 1.25, foot: [1.4, 1.2], plinth: 1, pop: 2, door: 0.34, deco: 'shop' },
  cottage: { label: 'Cottage', sw: '#b5473a', r: 1.05, foot: [1.35, 1.15], plinth: 1, pop: 2, door: 0, deco: 'house' },
  townhouses: { label: 'Townhouses', sw: '#7a4a3a', r: 1.75, foot: [3, 1.15], plinth: 1, pop: 3, door: -0.22, deco: 'house' },
  inn: { label: 'Inn', sw: '#5e4637', r: 1.6, foot: [2.5, 1.3], plinth: 1, pop: 3, door: 0, deco: 'inn' },
  shop: { label: 'Shop', sw: '#8e3b2b', r: 1.2, foot: [1.75, 1.35], plinth: 1, pop: 1, door: 0.55, deco: 'shop' },
  chapel: { label: 'Chapel', sw: '#b9a98c', r: 1.45, foot: [1.3, 2.3], plinth: 1, pop: 2, door: 0, deco: 'civic' },
  townhall: { label: 'Town hall', sw: '#e8e2d6', r: 1.75, foot: [2.5, 2.4], plinth: 1, pop: 2, door: 0, deco: 'civic' },
  gazebo: { label: 'Bandstand', sw: '#3f5a4c', r: 1.45, door: 0, dz: 1.55, deco: 'square' },
  bigtree: { label: 'Town tree', sw: '#2a7a4b', r: 1.55, deco: 'tree' },
  cocoa: { label: 'Cocoa stand', sw: '#6b1f26', r: 0.85, street: 1, deco: 'vendor' },
  chestnut: { label: 'Chestnut cart', sw: '#2c4a36', r: 0.75, street: 1, deco: 'vendor' },
  treelot: { label: 'Tree lot', sw: '#1f553b', r: 1.75 },
  carolers: { label: 'Carolers', sw: '#c8323c', r: 0.9, street: 1 },
  rink: { label: 'Ice rink', sw: '#bfe3f2', r: 2.3, foot: [3.6, 3], plinth: 'snow', flat: 1, deco: 'rink' },
  park: { label: 'Park', sw: '#e8eef7', r: 1.3, deco: 'park' },
  road: { label: 'Road', sw: '#7b736b', tool: 1, line: 1 }, path: { label: 'Footpath', sw: '#d8d0c2', tool: 1, line: 1 },
  fence: { label: 'Fence', sw: '#8b6b4a', tool: 1, line: 1 }, wall: { label: 'Stone wall', sw: '#9b9a94', tool: 1, line: 1 },
  lamp: { label: 'Lamp post', sw: '#ffd58a', r: 0.3, street: 1 },
  lights: { label: 'String lights', sw: '#ff5a5a', r: 0.5, over: 1 },
  pine: { label: 'Pine', sw: '#1f553b', r: 0.5, nat: 1 },
  bare: { label: 'Winter oak', sw: '#5a4a3e', r: 0.6, nat: 1 },
  birch: { label: 'Birches', sw: '#e8e4da', r: 0.55, nat: 1 },
  grove: { label: 'Grove', sw: '#2a6b46', tool: 1 },
  raise: { label: 'Raise land', sw: '#dfe7f3', tool: 1 }, lower: { label: 'Lower land', sw: '#7f8fa8', tool: 1 },
  erase: { label: 'Remove', tool: 1 },
};
export const GROUPS = [['Homes & shops', ['stone', 'wine', 'tea', 'cottage', 'townhouses', 'inn', 'shop', 'chapel', 'townhall']], ['Town square', ['bigtree', 'gazebo', 'cocoa', 'chestnut', 'treelot', 'carolers', 'rink', 'park']],
  ['Streets', ['road', 'path', 'fence', 'wall', 'lamp', 'lights']], ['Nature', ['pine', 'bare', 'birch', 'grove', 'raise', 'lower']], ['', ['erase']]];
export const LANE = (k) => k === 'road' || k === 'path' || k === 'walk';
export const halfW = (k) => ({ road: 1.15, path: 0.55, walk: 0.32, fence: 0.12, wall: 0.2 })[k];
const userLane = (k, rd) => (k === 'road' || k === 'path') && !rd.auto;

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join('');
const numSeed = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) || 7; };
export const W = { items: [], roads: [], strokes: [], nodes: [], adj: [], folk: [], sleighs: [], undo: [], uid: 0, rid: 0, shadowDirty: true, now: 0 };
const caster = (m) => { if (K.shadow) K.shadow.addShadowCaster(m, false); m.receiveShadows = true; };

// ---------- terrain ----------
const baseH = (x, z) => { const r = Math.hypot(x, z); return (vnoise(x * 0.07 + 3, z * 0.07 - 2) * 1.6 + vnoise(x * 0.18, z * 0.18) * 0.45) * (0.3 + 0.7 * ss(8, 24, r)) + ss(27, 46, r) * 5 * (0.7 + 0.3 * vnoise(x * 0.05, z * 0.05)); };
const GN = 121, GH = 60, hg = new Float32Array(GN * GN);
const raw = new Float32Array(GN * GN);
function computeRaw() { for (let iz = 0; iz < GN; iz++) for (let ix = 0; ix < GN; ix++) { const x = ix - GH, z = iz - GH; let h = baseH(x, z); for (const s of W.strokes) { const d2 = (x - s[0]) ** 2 + (z - s[1]) ** 2; if (d2 < 120) h += s[2] * 0.85 * Math.exp(-d2 / 18); } raw[iz * GN + ix] = h; } }
function computeHeights() { computeRaw(); applyGrading(); }
const sample = (a, x, z) => { const gx = Math.min(GN - 1.001, Math.max(0, x + GH)), gz = Math.min(GN - 1.001, Math.max(0, z + GH)), ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, i = iz * GN + ix; return a[i] * (1 - fx) * (1 - fz) + a[i + 1] * fx * (1 - fz) + a[i + GN] * (1 - fx) * fz + a[i + GN + 1] * fx * fz; };
const cells = (cx, cz, R, fn) => { const x0 = Math.max(0, Math.floor(cx - R + GH)), x1 = Math.min(GN - 1, Math.ceil(cx + R + GH)), z0 = Math.max(0, Math.floor(cz - R + GH)), z1 = Math.min(GN - 1, Math.ceil(cz + R + GH)); for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) fn(iz * GN + ix, ix - GH, iz - GH); };
const graded = (t) => { const d = DEF[t]; return !d.nat && t !== 'lamp' && t !== 'lights'; };
// Level a pad under each building and ease lanes into gentle grades, so the land is walkable.
function applyGrading() {
  hg.set(raw);
  for (const it of W.items) {
    if (!graded(it.type)) continue;
    const d = DEF[it.type], [w, dd] = d.foot || [d.r * 1.2, d.r * 1.2], c = Math.cos(it.rot), s = Math.sin(it.rot);
    const hs = [[0, 0], [w / 2, dd / 2], [-w / 2, dd / 2], [w / 2, -dd / 2], [-w / 2, -dd / 2]].map(([a, b]) => sample(raw, it.x + a * c + b * s, it.z - a * s + b * c));
    const t = d.flat ? Math.max(...hs) : hs.reduce((p, q) => p + q) / 5;
    cells(it.x, it.z, Math.hypot(w, dd) / 2 + 2, (i, x, z) => { const dx = x - it.x, dz = z - it.z, lx = dx * c - dz * s, lz = dx * s + dz * c, q = Math.hypot(Math.max(Math.abs(lx) - w / 2, 0), Math.max(Math.abs(lz) - dd / 2, 0)), k = 1 - ss(0.45, 1.9, q); if (k > 0) hg[i] += (t - hg[i]) * k; });
  }
  const bd = new Float32Array(GN * GN).fill(1e9), bh = new Float32Array(GN * GN), bw = new Float32Array(GN * GN);
  for (const rd of W.roads) {
    if (!LANE(rd.kind)) continue;
    const ps = rd.s, n = ps.length, win = rd.kind === 'road' ? 5 : 3, hw = halfW(rd.kind), R = hw + 1.5;
    let prof = ps.map((p) => sample(hg, p.x, p.z));
    for (let pass = 0; pass < 2; pass++) prof = prof.map((_, i) => { let t = 0, c = 0; for (let k = -win; k <= win; k++) { const j = i + k; if (j >= 0 && j < n) { t += prof[j]; c++; } } return t / c; });
    ps.forEach((p, k) => cells(p.x, p.z, R, (i, x, z) => { const d = Math.hypot(x - p.x, z - p.z); if (d < R && d < bd[i]) { bd[i] = d; bh[i] = prof[k]; bw[i] = 1 - ss(hw + 0.25, R, d); } }));
  }
  for (let i = 0; i < hg.length; i++) if (bw[i] > 0 && bd[i] < 1e9) hg[i] += (bh[i] - hg[i]) * bw[i];
}
export function regrade() { applyGrading(); updateTerrain(); W.items.forEach((it) => { it.root.position.y = seatY(it.type, it.x, it.z, it.rot); moveSmoke(it); }); W.shadowDirty = true; }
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
  const m = new StandardMaterial('snowground', K.scene); m.diffuseColor = new Color3(1, 1, 1); m.specularColor = new Color3(0.1, 0.11, 0.14); m.specularPower = 40; ground.material = m;
  ground.receiveShadows = true; K.ground = ground;
  const r = rng(9); for (let i = 0; i < 360; i++) { const a = r() * PI * 2, d = 31 + Math.pow(r(), 0.7) * 26; fdata.push([Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 1.8, r() * PI, 1 + r() * 0.4]); }
  const T = templates(); forest = [T.pine.clone('forestA'), T.spruce.clone('forestB')]; forest.forEach((f) => { f.setEnabled(true); f.isPickable = false; caster(f); });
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
export function terrainChanged() { computeRaw(); regrade(); rebuildLines(); W.items.forEach(decorate); refreshScatter(); }

// ---------- lanes, fences, walls ----------
function samples(pts, step) {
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
    cols.forEach((s, k) => { const x = p.x + nx * s, z = p.z + nz * s; pos.push(x, fn(x, z, k), z); uv.push(k / (C - 1), len); });
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < C - 1; k++) { const a = i * C + k, b = a + 1, c = a + C, d = c + 1; idx.push(a, b, c, b, d, c); }
  let nrm = []; VertexData.ComputeNormals(pos, idx, nrm);
  let up = 0; for (let i = 1; i < nrm.length; i += 3) up += nrm[i];
  if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } nrm = []; VertexData.ComputeNormals(pos, idx, nrm); }
  const vd = new VertexData(); vd.positions = pos; vd.indices = idx; vd.normals = nrm; vd.uvs = uv;
  const m = new Mesh('strip', K.scene); vd.applyToMesh(m); m.material = mat; m.isPickable = false; return m;
}
export function ribbon(kind, pts, mat) {
  const w = halfW(kind), m = strip(samples(pts, 0.4), [-w, -w / 2, 0, w / 2, w], (x, z) => hAt(x, z) + (kind === 'road' ? 0.08 : kind === 'path' ? 0.07 : 0.065), mat || (kind === 'road' ? K.mats.ROAD : kind === 'path' ? K.mats.PATH : K.mats.WALK));
  const uv = m.getVerticesData(VertexBuffer.UVKind); for (let i = 1; i < uv.length; i += 2) uv[i] /= w * 2; m.setVerticesData(VertexBuffer.UVKind, uv);
  m.alphaIndex = kind === 'road' ? 2 : kind === 'path' ? 1 : 0; m.receiveShadows = true; return m;
}
function laneMesh(rd) {
  const meshes = [ribbon(rd.kind, rd.pts)], w = halfW(rd.kind), ps = samples(rd.pts, 0.4), k = rd.kind === 'road' ? 1 : rd.kind === 'path' ? 0.7 : 0.4;
  const blocked = (x, z) => W.roads.some((o) => o !== rd && LANE(o.kind) && o.s.some((p) => { const lim = halfW(o.kind) + 0.7; return Math.abs(p.x - x) < lim && Math.abs(p.z - z) < lim && Math.hypot(p.x - x, p.z - z) < lim; }));
  [-1, 1].forEach((sd) => {
    const H = [0, 0.17, 0.13, 0].map((v) => v * k), cols = [0, 0.18, 0.4, 0.62].map((o) => sd * (w - 0.05 + o)), cache = new Map();
    const m = strip(ps, cols, (x, z, i) => { const key = Math.round(x * 2) + ',' + Math.round(z * 2); let b = cache.get(key); if (b == null) { b = blocked(x, z); cache.set(key, b); } return hAt(x, z) + 0.03 + (b ? 0 : H[i] * (0.75 + 0.5 * (vnoise(x * 0.9, z * 0.9) * 0.5 + 0.5))); }, K.mats.BANK);
    m.receiveShadows = true; meshes.push(m);
  });
  return meshes;
}
function fenceMesh(rd) {
  const ps = samples(rd.pts, 0.45), parts = [], wd = '#8b6b4a', r = rng(numSeed(rd.id) * 7 + 1), sc = K.scene;
  const bx = (w, h, d, col, x, y, z, ry = 0) => { const b = MeshBuilder.CreateBox('f', { width: w, height: h, depth: d }, sc); b.position.set(x, y, z); b.rotation.y = ry; parts.push(colorize(b, col)); };
  ps.forEach((p, i) => {
    const y = hAt(p.x, p.z); bx(0.06, 0.5, 0.06, wd, p.x, y + 0.25, p.z); bx(0.08, 0.04, 0.08, '#f4f7fb', p.x, y + 0.52, p.z);
    if (i) { const q = ps[i - 1], dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx), y2 = (y + hAt(q.x, q.z)) / 2, cx = (p.x + q.x) / 2, cz = (p.z + q.z) / 2;
      [0.18, 0.4].forEach((h) => bx(l, 0.045, 0.025, wd, cx, y2 + h, cz, ang)); bx(l, 0.025, 0.05, '#f4f7fb', cx, y2 + 0.435, cz, ang); if (r() < 0.5) bx(l * 0.8, 0.12, 0.25, '#eef3fa', cx, y2 + 0.03, cz, ang); }
  });
  const m = Mesh.MergeMeshes(parts, true, true); m.material = K.mats.VC; m.isPickable = false; caster(m); return [m];
}
function wallMesh(rd) {
  const ps = samples(rd.pts, 0.5), parts = [], r = rng(numSeed(rd.id) * 13 + 5), sc = K.scene;
  const bx = (w, h, d, col, x, y, z, ry) => { const b = MeshBuilder.CreateBox('w', { width: w, height: h, depth: d }, sc); b.position.set(x, y, z); b.rotation.y = ry; parts.push(colorize(b, col)); };
  for (let i = 1; i < ps.length; i++) {
    const p = ps[i], q = ps[i - 1], dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx), cx = (p.x + q.x) / 2, cz = (p.z + q.z) / 2, y = hAt(cx, cz);
    [0, 1].forEach((c) => { const n = c ? 2 : 1; for (let k = 0; k < n; k++) { const len = (l / n) * (0.92 + r() * 0.06), off = (k - (n - 1) / 2) * (l / n); const rgb = jit('#8f8c84', 0.35, r).match(/\d+/g).map((v) => (+v).toString(16).padStart(2, '0')).join(''); bx(len, 0.19, 0.3 + r() * 0.04, '#' + rgb, cx + Math.cos(ang) * off, y + 0.1 + c * 0.2, cz - Math.sin(ang) * off, ang + (r() - 0.5) * 0.06); } });
    bx(l * 1.02, 0.07, 0.36, '#f4f7fb', cx, y + 0.43, cz, ang);
  }
  const m = Mesh.MergeMeshes(parts, true, true); m.material = K.mats.VC; m.isPickable = false; caster(m); return [m];
}
const lineMeshes = (rd) => (LANE(rd.kind) ? laneMesh(rd) : rd.kind === 'fence' ? fenceMesh(rd) : wallMesh(rd));
export function addRoad(kind, pts, id) { const rd = { id: id || newId(), kind, pts, meshes: [] }; rd.s = samples(pts, 0.4); W.roads.push(rd); return rd; }
export function dropRoad(rd) { rd.meshes.forEach((m) => m.dispose()); W.roads = W.roads.filter((r) => r !== rd); }
export function rebuildLines() { W.roads.forEach((rd) => { rd.meshes.forEach((m) => m.dispose()); rd.meshes = lineMeshes(rd); }); W.shadowDirty = true; }
export function nearestRoad(x, z, ok) { let best = null; for (const rd of W.roads) { if (ok && !ok(rd.kind, rd)) continue; for (const p of rd.s) { const d = Math.hypot(p.x - x, p.z - z); if (!best || d < best.d) best = { d, p, rd }; } } return best; }
export function linesChanged() { if (!W.loading) { W.items.forEach(makeWalk); regrade(); } rebuildLines(); buildGraph(); syncSleighs(); if (!W.loading) { W.items.forEach(decorate); refreshScatter(); } }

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
  for (const p of samples(pts, 0.5)) { const [lx, lz] = toLocal(it, p.x, p.z); if (Math.abs(lx) < footOf(d)[0] / 2 && lz < dz - 0.15) return; for (const o of W.items) if (o !== it && Math.hypot(o.x - p.x, o.z - p.z) < DEF[o.type].r * 0.8) return; }
  const rd = addRoad('walk', pts, 'w' + it.id); rd.auto = it.id; it.walk = rd;
}
const RECIPES = {
  house: [['bush', 0.95, 1, 3, 'front side'], ['smallPine', 0.7, 1, 2, 'side back'], ['mailbox', 0.5, 1, 1, 'front'], ['woodpile', 0.6, 1, 1, 'side back'], ['sled', 0.35, 1, 1, 'front side'], ['snowman', 0.25, 1, 1, 'front side'], ['birdhouse', 0.3, 1, 1, 'side back'], ['lanternPost', 0.45, 1, 1, 'door'], ['presents', 0.2, 1, 1, 'door'], ['rocks', 0.4, 1, 2, 'side back']],
  shop: [['planter', 0.8, 1, 2, 'door'], ['barrel', 0.5, 1, 2, 'side front'], ['crates', 0.6, 1, 2, 'side front'], ['sign', 0.7, 1, 1, 'front'], ['bench', 0.45, 1, 1, 'front side'], ['presents', 0.35, 1, 1, 'front'], ['lanternPost', 0.4, 1, 1, 'front'], ['bush', 0.5, 1, 2, 'side'], ['sack', 0.3, 1, 2, 'side'], ['milkcans', 0.2, 1, 1, 'side back']],
  inn: [['planter', 0.85, 2, 2, 'door'], ['barrel', 0.7, 1, 3, 'side'], ['bench', 0.6, 1, 1, 'front'], ['sign', 0.6, 1, 1, 'front'], ['woodpile', 0.6, 1, 1, 'side back'], ['lanternPost', 0.6, 1, 2, 'front'], ['bush', 0.6, 1, 2, 'side']],
  civic: [['planter', 0.8, 2, 2, 'door'], ['bench', 0.7, 1, 2, 'front side'], ['lanternPost', 0.8, 2, 2, 'front'], ['bush', 0.85, 2, 4, 'front side'], ['notice', 0.5, 1, 1, 'front'], ['smallPine', 0.5, 1, 2, 'side back']],
  vendor: [['crates', 0.7, 1, 2, 'side back'], ['sack', 0.4, 1, 2, 'side'], ['barrel', 0.4, 1, 1, 'side'], ['customer', 0.7, 1, 2, 'front'], ['stool', 0.35, 1, 1, 'front']],
  square: [['bench', 0.9, 2, 3, 'front side'], ['bush', 0.8, 2, 4, 'side back'], ['lanternPost', 0.6, 1, 2, 'front side']],
  tree: [['presents', 0.8, 1, 2, 'front side'], ['bench', 0.5, 1, 2, 'side']],
  rink: [['bench', 0.6, 1, 2, 'side'], ['lanternPost', 0.4, 1, 1, 'front']],
  park: [['bush', 0.7, 1, 3, 'side back'], ['birdhouse', 0.3, 1, 1, 'side']],
};
function spot(zone, w, fd, door, r, i) {
  if (zone === 'door') return [door + (i % 2 ? 0.45 : -0.45) + (r() - 0.5) * 0.06, fd / 2 + 0.22];
  if (zone === 'front') { let x; do x = (r() - 0.5) * (w + 0.6); while (Math.abs(x - door) < 0.55); return [x, fd / 2 + 0.3 + r() * 0.6]; }
  if (zone === 'side') return [(r() < 0.5 ? -1 : 1) * (w / 2 + 0.35 + r() * 0.45), (r() - 0.5) * fd];
  return [(r() - 0.5) * w, -(fd / 2 + 0.35 + r() * 0.4)];
}
export function decorate(it) {
  if (it.decor) { it.decor.dispose(); it.decor = null; }
  const d = DEF[it.type], rec = RECIPES[d.deco]; if (!rec) return;
  const r = rng(it.sd * 7 + 11), [w, fd] = footOf(d), door = d.door || 0, placed = [], root = new (it.root.constructor)('decor', K.scene);
  root.metadata = {};
  const rootY = it.root.position.y;
  for (const [kind, prob, lo, hi, zones] of rec) {
    if (r() > prob) continue; const n = lo + ((r() * (hi - lo + 1)) | 0), zl = zones.split(' '), rad = DECOR[kind].rad;
    for (let i = 0; i < n; i++) for (let tries = 0; tries < 6; tries++) {
      const [lx, lz] = spot(zl[(r() * zl.length) | 0], w, fd, door, r, i), [x, z] = toWorld(it, lx, lz);
      if (Math.abs(x) > LIM || Math.abs(z) > LIM) continue;
      if (placed.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + rad)) continue;
      if (W.items.some((o) => o !== it && Math.hypot(o.x - x, o.z - z) < DEF[o.type].r * 0.85 + rad)) continue;
      if (W.roads.some((rd) => rd.s.some((p) => Math.abs(p.x - x) < 2 && Math.abs(p.z - z) < 2 && Math.hypot(p.x - x, p.z - z) < halfW(rd.kind) + rad + 0.05))) continue;
      const g = buildDecor(kind, r); g.parent = root; g.position.set(lx, hAt(x, z) - rootY - 0.02, lz); g.rotation.y = kind === 'customer' ? 0 : (r() - 0.5) * 1.2 + (zl.includes('door') ? 0 : r() * PI * 2);
      placed.push([x, z, rad, kind]); break;
    }
  }
  const meshes = bake(root); root.parent = it.root;
  meshes.forEach((m) => { if (m.material === K.mats.POOL) { K.glow && K.glow.addExcludedMesh(m); return; } caster(m); });
  it.decor = root; it.decorPts = placed; W.shadowDirty = true;
}
const neighbours = (x, z, rad) => W.items.filter((o) => Math.hypot(o.x - x, o.z - z) < rad);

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
export function valid(t, x, z) {
  if (Math.abs(x) > LIM || Math.abs(z) > LIM) return false; const d = DEF[t];
  for (const it of W.items) { const o = DEF[it.type], f = d.nat && o.nat ? 0.6 : 0.82; if (Math.hypot(it.x - x, it.z - z) < (d.r + o.r) * f) return false; }
  for (const rd of W.roads) { if (d.over && LANE(rd.kind)) continue; const lim = halfW(rd.kind) + (d.street ? d.r * 0.4 : d.r * 0.75); for (const p of rd.s) if (Math.abs(p.x - x) < lim && Math.abs(p.z - z) < lim && Math.hypot(p.x - x, p.z - z) < lim) return false; }
  return true;
}
export function makeModel(t, sd, ghost) {
  const d = DEF[t], root = buildPiece(t, rng(sd));
  if (d.plinth) { const [w, dd] = d.foot; const b = MeshBuilder.CreateBox('plinth', { width: w + 0.06, height: 1.6, depth: dd + 0.06 }, K.scene); b.parent = root; b.position.y = -0.79; b.material = d.plinth === 'snow' ? K.mats.SNOW : K.mats.stone2; }
  const meshes = bake(root, d.plinth ? sd || 1 : 0);
  if (ghost) { root.getChildMeshes(false).forEach((m) => { m.material = K.mats.GHOST; m.isPickable = false; }); return root; }
  meshes.forEach((m) => { if (m.material === K.mats.POOL) { K.glow && K.glow.addExcludedMesh(m); return; } if (m.material.alpha < 1 || m.material === K.mats.CAP) { m.receiveShadows = true; return; } caster(m); });
  root.getChildMeshes(false).forEach((m) => { m.isPickable = false; if (!m.receiveShadows) m.receiveShadows = true; });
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
function moveSmoke(it) { it.root.computeWorldMatrix(true); const wm = it.root.getWorldMatrix(); (it.smoke || []).forEach((ps, i) => { ps.emitter = Vector3.TransformCoordinates(it.root.metadata.smoke[i], wm); }); (it.sparks || []).forEach((ps, i) => { ps.emitter = Vector3.TransformCoordinates(it.root.metadata.sparks[i], wm); }); }
export function place(t, x, z, rot, sd, anim, id) {
  const d = DEF[t]; if (!d || d.tool) return null; if (sd == null) sd = (Math.random() * 1e9) | 0; if (rot == null) rot = autoRot(t, x, z, sd);
  const root = makeModel(t, sd);
  root.rotation.y = rot; root.position.set(x, seatY(t, x, z, rot), z);
  const it = { id: id || newId(), type: t, x, z, rot, sd, root, born: anim ? W.now : -9 };
  if (anim) root.scaling.setAll(0.01);
  if (root.metadata.smoke.length) it.smoke = root.metadata.smoke.map(() => smokeAt(V()));
  if (root.metadata.sparks) it.sparks = root.metadata.sparks.map(() => sparksAt(V()));
  moveSmoke(it);
  W.items.push(it); W.shadowDirty = true;
  if (!W.loading) { makeWalk(it); if (graded(t)) regrade(); if (it.walk || graded(t)) { rebuildLines(); buildGraph(); syncSleighs(); } neighbours(x, z, d.r + 6).forEach(decorate); if (!d.nat) refreshScatter(); }
  W.folk.forEach((f) => { if (f.free && Math.hypot(f.g.position.x - x, f.g.position.z - z) < d.r) { const p = freePoint(); if (p) { f.g.position.copyFrom(p); f.tgt = null; } } });
  return it;
}
export function removeItem(it, anim) { W.items = W.items.filter((i) => i !== it); W.shadowDirty = true; const hadWalk = !!it.walk; dropWalk(it); if (!W.loading && (hadWalk || graded(it.type))) { if (graded(it.type)) regrade(); rebuildLines(); buildGraph(); } if (!W.loading) { neighbours(it.x, it.z, DEF[it.type].r + 6).forEach(decorate); refreshScatter(); } [...(it.smoke || []), ...(it.sparks || [])].forEach((ps) => { ps.stop(); setTimeout(() => ps.dispose(), 5000); }); if (anim) { it.dying = W.now; W.dying.push(it); } else it.root.dispose(); }
W.dying = [];
export const itemData = (i) => [i.type, +i.x.toFixed(2), +i.z.toFixed(2), +i.rot.toFixed(3), i.sd];
export function plantGrove(cx, cz, seed, anim, idFor) {
  const r = rng(seed), n = 5 + ((r() * 6) | 0), ids = [];
  for (let k = 0; k < n * 4 && ids.length < n; k++) { const a = r() * PI * 2, d = Math.sqrt(r()) * 3.6, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, q = r(), t = q < 0.62 ? 'pine' : q < 0.86 ? 'bare' : 'birch'; if (valid(t, x, z)) { const it = place(t, x, z, null, (r() * 1e9) | 0, anim, idFor ? idFor(ids.length) : undefined); if (anim) it.born = W.now + Math.random() * 0.4; ids.push(it.id); } }
  return ids;
}

// ---------- townsfolk & sleighs ----------
function freePoint(nx, nz) { for (let k = 0; k < 40; k++) { const x = nx != null ? nx + (Math.random() - 0.5) * 12 : (Math.random() - 0.5) * LIM * 1.8, z = nz != null ? nz + (Math.random() - 0.5) * 12 : (Math.random() - 0.5) * LIM * 1.8; if (Math.abs(x) > LIM || Math.abs(z) > LIM) continue; if (W.items.every((it) => Math.hypot(it.x - x, it.z - z) > DEF[it.type].r + 0.2)) return V(x, 0, z); } return null; }
export function spawn(instant) {
  const r = rng((Math.random() * 1e9) | 0), f = { g: person(r), side: r() < 0.5 ? -1 : 1, sp: 0.42 + r() * 0.3, ph: r() * 9, t: instant ? -9 : W.now, wait: r() * 2, path: [] };
  if (W.nodes.length && r() < 0.8) { f.node = (W.nodes.length * r()) | 0; f.g.position.set(W.nodes[f.node].x, 0, W.nodes[f.node].z); } else { const b = W.items[(r() * W.items.length) | 0], p = freePoint(b && b.x, b && b.z); if (!p) { f.g.dispose(); return; } f.free = 1; f.g.position.copyFrom(p); }
  f.g.scaling.setAll(instant ? 1 : 0.01); W.folk.push(f);
}
function planGraph(f, road) {
  const N = W.nodes, ok = (n) => !road || N[n].k === 'road', prev = new Map([[f.node, -1]]), q = [f.node]; let h = 0;
  while (h < q.length && q.length < 600) { const c = q[h++]; for (const n of W.adj[c]) if (ok(n) && !prev.has(n)) { prev.set(n, c); q.push(n); } }
  const cand = q.slice(Math.min(q.length - 1, road ? 15 : 6)), goal = cand[(Math.random() * cand.length) | 0], path = []; let k = goal;
  while (k !== f.node && k != null && k !== -1) { path.unshift(k); k = prev.get(k); } f.path = path;
}
export const popTarget = () => Math.min(60, 4 + W.items.reduce((s, i) => s + (DEF[i.type].pop || 0), 0));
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
const SOLO = 'xmasvillage-v1';
let KEY = SOLO;
export const useStore = (code) => { KEY = code ? 'xmasvillage-shared-' + code : SOLO; };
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
export function load(data, anim) {
  W.loading = true;
  W.items.slice().forEach((i) => removeItem(i, anim)); W.roads.slice().forEach(dropRoad);
  W.strokes = entries(data.strokes).map(([id, s]) => [s[0], s[1], s[2], id || newId()]); computeHeights(); updateTerrain();
  entries(data.roads).forEach(([id, [k, p]]) => addRoad(k, p, id));
  entries(data.items).forEach(([id, d]) => { if (DEF[d[0]]) place(d[0], d[1], d[2], d[3], d[4], anim, id || undefined); });
  (data.groves || []).forEach(([x, z, sd]) => plantGrove(x, z, sd));
  W.items.forEach(makeWalk); regrade(); rebuildLines(); buildGraph(); syncSleighs();
  W.loading = false; W.items.forEach(decorate); refreshScatter(); W.shadowDirty = true;
}

// ---------- shared building steps ----------
// Every change is one small step that can be applied here, sent to a partner, and undone.
export function applyOp(op, anim = true) {
  const v = op.v;
  switch (op.t) {
    case 'item+': { const old = W.items.find((i) => i.id === op.id); if (old) removeItem(old, false); if (DEF[v[0]]) place(v[0], v[1], v[2], v[3], v[4], anim, op.id); break; }
    case 'item-': { const it = W.items.find((i) => i.id === op.id); if (it) removeItem(it, anim); break; }
    case 'road+': { const old = W.roads.find((r) => r.id === op.id); if (old) dropRoad(old); addRoad(v[0], v[1], op.id); linesChanged(); break; }
    case 'road-': { const rd = W.roads.find((r) => r.id === op.id); if (rd) { dropRoad(rd); linesChanged(); } break; }
    case 'stroke+': W.strokes = W.strokes.filter((x) => x[3] !== op.id); W.strokes.push([v[0], v[1], v[2], op.id]); terrainChanged(); break;
    case 'stroke-': W.strokes = W.strokes.filter((x) => x[3] !== op.id); terrainChanged(); break;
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
  for (let i = 0; i < 3; i++) { const b = MeshBuilder.CreateSphere('s', { diameter: 0.22 + r() * 0.08, segments: 5 }, sc); b.position.set((r() - 0.5) * 0.18, 0.1, (r() - 0.5) * 0.18); b.scaling.y = 0.75; shrub.push(colorize(b, '#7f9a86')); const c = MeshBuilder.CreateSphere('c', { diameter: 0.26, segments: 5 }, sc); c.position.set(b.position.x, 0.17, b.position.z); c.scaling.y = 0.4; shrub.push(colorize(c, '#f4f7fb')); }
  const pts = [], q = rng(77);
  for (let i = 0; i < 1500; i++) { const x = (q() - 0.5) * 2 * (LIM + 2), z = (q() - 0.5) * 2 * (LIM + 2), n = vnoise(x * 0.16 + 4, z * 0.16), k = q(); if (n < 0 && k < 0.8) continue; const t = k < 0.76 ? 0 : k < 0.84 ? 1 : 2; pts.push([x, z, t, q() * PI * 2, 0.7 + q() * 0.8]); }
  return { meshes: [mk(tuft), mk(holly), mk(shrub)], pts };
}
export function refreshScatter() {
  if (!scatter) scatter = scatterTemplates();
  const blocked = new Set(), key = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
  for (const rd of W.roads) { const R = halfW(rd.kind) + 0.25; for (const p of rd.s) for (let dx = -R; dx <= R; dx += 0.5) for (let dz = -R; dz <= R; dz += 0.5) if (dx * dx + dz * dz <= R * R) blocked.add(key(p.x + dx, p.z + dz)); }
  const bufs = [[], [], []], m = new Matrix();
  for (const [x, z, t, ro, sc] of scatter.pts) {
    if (blocked.has(key(x, z))) continue;
    if (W.items.some((it) => Math.abs(it.x - x) < 4 && Math.abs(it.z - z) < 4 && Math.hypot(it.x - x, it.z - z) < DEF[it.type].r * 0.9 + 0.25)) continue;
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
