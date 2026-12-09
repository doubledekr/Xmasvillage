// More of everything: extra shop trades, homes, town and park structures, festive pieces, animals and street furniture.
// Everything here is sized against the townsfolk (0.44 tall, doors about 0.6) and registers itself with models.js.
import { Color3, Matrix, Mesh, VertexBuffer } from './bjs.js';
import { K, PI, V, rng, M, box, cyl, sph, torus, tube, plane, pool, node } from './kit.js';
import { B, DECOR, BACKS, VARIED, LIGHTS, TRADES, TRADE_FX, style, sign, gable, hip, win, door, wreath, lantern, drift, bench, garland, roofProfile, snowman, pots, tree, templates, person, bayWin, dormer, starMesh } from './models.js';

const S = () => K.mats, pick = (a, r) => a[(r() * a.length) | 0];
export const XDEF = {}, XREC = {}, XTRADE_REC = {}, XGROUPS = {};
const group = (name, ...keys) => (XGROUPS[name] = (XGROUPS[name] || []).concat(keys));

// a moving part: fold its plain-coloured meshes into one so it costs a single draw call
function fuse(n) {
  n.metadata = { ...(n.metadata || {}), keep: true }; n.computeWorldMatrix(true);
  const list = n.getChildMeshes(false).filter((m) => m.material && m.material.metadata && m.material.metadata.flat && m.material.alpha === 1 && !m.material.emissiveColor.r && m.getTotalVertices());
  list.forEach((m) => { m.computeWorldMatrix(true); const c = m.material.albedoColor, k = m.getTotalVertices(), a = new Float32Array(k * 4); for (let i = 0; i < k; i++) { a[i * 4] = c.r; a[i * 4 + 1] = c.g; a[i * 4 + 2] = c.b; a[i * 4 + 3] = 1; } m.setVerticesData(VertexBuffer.ColorKind, a); });
  if (list.length > 1) { const m = Mesh.MergeMeshes(list, true, true); if (m) { m.bakeTransformIntoVertices(Matrix.Invert(n.getWorldMatrix())); m.material = S().VC; m.parent = n; m.isPickable = false; } } else if (list.length) list[0].material = S().VC;
  return n;
}
// someone standing in a piece (kept out of the bake so they keep their own mesh)
function folk(g, r, x, z, ry = 0, y = 0) { const p = person(rng((r() * 1e9) | 0)); p.parent = g; p.metadata.keep = true; p.position.set(x, y, z); p.rotation.y = ry; return p; }
const glowM = (c, k = 1.2) => M(c, c, k, 0.3);
const snowTop = (p, w, d, x, y, z, h = 0.05) => box(p, w, h, d, S().SNOW, x, y + h / 2, z);

// ---------- small things: yard props, street furniture, animals ----------
// each is built at true size; `place` also puts it in the build menu
function small(k, rad, b, place) {
  DECOR[k] = { rad, b };
  if (place) { B[k] = (g, r) => { b(g, r); return []; }; XDEF[k] = { label: place[0], sw: place[1], r: Math.max(0.25, rad), street: 1 }; }
}
small('postbox', 0.14, (p) => { const c = M('#c8323c', null, 1, 0.4); cyl(p, 0.07, 0.075, 0.3, c, 0, 0.15, 0, 12); cyl(p, 0.03, 0.08, 0.04, c, 0, 0.32, 0, 12); cyl(p, 0.065, 0.08, 0.03, S().SNOW, 0, 0.345, 0, 12); box(p, 0.07, 0.012, 0.02, S().DARK, 0, 0.24, 0.07); box(p, 0.05, 0.05, 0.01, M('#f4efe2'), 0, 0.17, 0.073); cyl(p, 0.085, 0.085, 0.03, S().DARK, 0, 0.015, 0, 12); }, ['Postbox', '#c8323c']);
small('trough', 0.3, (p) => { const s = S(); box(p, 0.5, 0.14, 0.2, s.stone2, 0, 0.11, 0, 0.6); box(p, 0.44, 0.02, 0.14, s.ICE, 0, 0.185, 0); [-0.19, 0.19].forEach((x) => box(p, 0.08, 0.05, 0.22, s.stone2, x, 0.025, 0)); box(p, 0.04, 0.3, 0.04, s.DARK, 0.27, 0.15, 0); const sp = cyl(p, 0.012, 0.012, 0.1, s.DARK, 0.23, 0.28, 0, 5); sp.rotation.z = PI / 2; cyl(p, 0, 0.012, 0.07, s.ICE, 0.19, 0.24, 0, 5).rotation.x = PI; }, ['Horse trough', '#9b9a94']);
small('handcart', 0.32, (p, r) => { const s = S(), w = M('#7a5636'); box(p, 0.44, 0.04, 0.26, w, 0, 0.17, 0); [-1, 1].forEach((sd) => { box(p, 0.44, 0.08, 0.02, w, 0, 0.22, sd * 0.13); const wh = torus(p, 0.1, 0.014, s.DARK, 0.04, 0.1, sd * 0.16, 12); wh.rotation.x = PI / 2; const h = box(p, 0.3, 0.02, 0.02, w, -0.34, 0.22, sd * 0.11); h.rotation.z = -0.25; }); box(p, 0.03, 0.14, 0.03, w, -0.18, 0.08, 0); for (let i = 0; i < 4; i++) box(p, 0.11, 0.07 + r() * 0.05, 0.09, M(pick(['#c8323c', '#2d6b4a', '#b89a6a', '#d9b25a', '#3f6e8c'], r)), -0.13 + (i % 2) * 0.2, 0.23, -0.06 + ((i / 2) | 0) * 0.11).rotation.y = r() - 0.5; }, ['Hand cart', '#7a5636']);
small('newsstand', 0.3, (p, r) => { const s = S(), g = M('#2c4a36', null, 1, 0.6); box(p, 0.5, 0.2, 0.3, g, 0, 0.1, 0); box(p, 0.5, 0.36, 0.04, g, 0, 0.38, -0.13); [-0.23, 0.23].forEach((x) => box(p, 0.03, 0.36, 0.3, g, x, 0.38, 0)); const rf = node(p, 0, 0.58, 0.02); rf.rotation.x = 0.2; box(rf, 0.6, 0.03, 0.42, M('#c8323c'), 0, 0, 0); box(rf, 0.58, 0.04, 0.4, s.SNOW, 0, 0.035, 0); for (let i = 0; i < 5; i++) box(p, 0.07, 0.1, 0.01, M(pick(['#f4efe2', '#e8d8a8', '#d9e4f0', '#f1c9a5'], r)), -0.16 + i * 0.08, 0.36, -0.1); box(p, 0.4, 0.03, 0.16, M('#f4efe2'), 0, 0.215, 0.05); lantern(p, 0.2, 0.5, 0.12); }, ['News stand', '#2c4a36']);
small('phonebox', 0.2, (p) => { const s = S(), c = M('#b5202a', null, 1, 0.4); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(p, 0.03, 0.56, 0.03, c, a * 0.11, 0.28, b * 0.11)); box(p, 0.25, 0.1, 0.25, c, 0, 0.05, 0); box(p, 0.27, 0.06, 0.27, c, 0, 0.59, 0); box(p, 0.2, 0.44, 0.2, glowM('#ffd98a', 0.7), 0, 0.33, 0); [0.2, 0.33, 0.46].forEach((y) => { box(p, 0.25, 0.012, 0.012, c, 0, y, 0.115); box(p, 0.25, 0.012, 0.012, c, 0, y, -0.115); box(p, 0.012, 0.012, 0.25, c, 0.115, y, 0); box(p, 0.012, 0.012, 0.25, c, -0.115, y, 0); }); sph(p, 0.14, s.SNOW, 0, 0.61, 0, 8).scaling.set(1.1, 0.4, 1.1); }, ['Telephone box', '#b5202a']);
small('signpost', 0.16, (p, r) => { const s = S(); cyl(p, 0.018, 0.022, 0.62, M('#f1ede4'), 0, 0.31, 0, 6); sph(p, 0.03, s.DARK, 0, 0.63, 0, 6); ['Mill Lane', 'Market', 'Station', 'Chapel', 'The Green', 'North Pole'].sort(() => r() - 0.5).slice(0, 3).forEach((t, i) => { const a = sign(p, t, 0.26, 0.055, '#f1ede4', '#2b2420', 0, 0.56 - i * 0.075, 0); a.rotation.y = i * 1.9 + r(); a.position.x = Math.cos(a.rotation.y) * 0.13; a.position.z = -Math.sin(a.rotation.y) * 0.13; }); sph(p, 0.05, s.SNOW, 0, 0.655, 0, 6).scaling.y = 0.5; }, ['Signpost', '#f1ede4']);
small('barrelfire', 0.18, (p) => { const s = S(); cyl(p, 0.1, 0.085, 0.24, M('#3a3530', null, 1, 0.5), 0, 0.12, 0, 10, { cap: Mesh.CAP_START }); cyl(p, 0.09, 0.09, 0.02, glowM('#ff7a20', 2.4), 0, 0.22, 0, 10); for (let i = 0; i < 4; i++) cyl(p, 0, 0.03, 0.1, glowM('#ffb040', 2.2), Math.cos(i * 1.7) * 0.04, 0.28, Math.sin(i * 1.7) * 0.04, 4); [0.06, 0.18].forEach((y) => torus(p, 0.097, 0.008, s.DARK, 0, y, 0, 12)); pool(p, 0, 0, 1.6); }, ['Barrel fire', '#ff7a20']);
small('hitch', 0.25, (p) => { const s = S(); [-0.2, 0.2].forEach((x) => { box(p, 0.045, 0.3, 0.045, s.WOOD, x, 0.15, 0); box(p, 0.06, 0.03, 0.06, s.SNOW, x, 0.31, 0); }); const b = cyl(p, 0.022, 0.022, 0.5, s.WOOD, 0, 0.25, 0, 6); b.rotation.z = PI / 2; torus(p, 0.03, 0.006, s.DARK, 0.08, 0.22, 0.02, 8).rotation.x = PI / 2; }, ['Hitching post', '#6b4a2e']);
small('bicycle', 0.25, (p, r) => { const s = S(), c = M(pick(['#2c4a36', '#6b1f26', '#23324d', '#1a1814'], r), null, 1, 0.4), n = node(p); n.rotation.z = 0.12; [-0.15, 0.15].forEach((x) => torus(n, 0.09, 0.008, s.DARK, x, 0.1, 0, 14).rotation.x = PI / 2); const bar = (a, b2) => tube(n, [V(...a), V(...b2)], 0.008, c, 4); bar([-0.15, 0.1, 0], [-0.04, 0.24, 0]); bar([-0.04, 0.24, 0], [0.11, 0.24, 0]); bar([0.11, 0.24, 0], [0.15, 0.1, 0]); bar([-0.04, 0.24, 0], [0, 0.1, 0]); bar([0, 0.1, 0], [0.11, 0.24, 0]); bar([0.11, 0.24, 0], [0.12, 0.3, 0]); box(n, 0.02, 0.012, 0.12, s.DARK, 0.12, 0.3, 0); box(n, 0.07, 0.015, 0.035, s.DARK, -0.05, 0.265, 0); box(n, 0.1, 0.07, 0.09, M('#a88b62'), 0.19, 0.23, 0); sph(n, 0.04, M('#c8893a'), 0.19, 0.275, 0, 5).scaling.y = 0.6; }, ['Bicycle', '#2c4a36']);
small('hams', 0.25, (p, r) => { const s = S(); [-0.2, 0.2].forEach((x) => box(p, 0.035, 0.5, 0.035, s.WOOD, x, 0.25, 0)); box(p, 0.46, 0.03, 0.035, s.WOOD, 0, 0.5, 0); snowTop(p, 0.48, 0.05, 0, 0.515, 0, 0.02); for (let i = 0; i < 4; i++) { const x = -0.14 + i * 0.095, goose = i % 2; cyl(p, 0.004, 0.004, 0.08, s.DARK, x, 0.46, 0, 3); const b = sph(p, 0.045, M(goose ? '#f1ede4' : pick(['#a0523a', '#8a3a2e', '#b86a4a'], r)), x, 0.36, 0, 6); b.scaling.set(0.8, 1.5, 0.7); if (goose) cyl(p, 0.008, 0.012, 0.07, M('#f1ede4'), x, 0.27, 0, 4); } });
small('cat', 0.1, (p, r) => { const c = M(pick(['#2a2622', '#c7843b', '#f1ede4', '#8a8a8a', '#5a4030'], r)), n = node(p); n.rotation.y = (r() - 0.5) * 1.4; sph(n, 0.045, c, 0, 0.045, 0, 7).scaling.set(0.85, 1.05, 1.1); sph(n, 0.032, c, 0, 0.11, 0.025, 7); [-1, 1].forEach((sd) => cyl(n, 0, 0.012, 0.025, c, sd * 0.018, 0.145, 0.025, 4)); const t = tube(n, [V(0, 0.02, -0.04), V(0.04, 0.02, -0.07), V(0.07, 0.02, -0.04), V(0.06, 0.03, 0)], 0.009, c, 4); void t; });
small('icecrate', 0.22, (p, r) => { const s = S(); for (let i = 0; i < 2; i++) { const n = node(p, i * 0.16 - 0.08, i * 0.0, i * 0.04); n.rotation.y = (r() - 0.5) * 0.5; box(n, 0.2, 0.09, 0.14, M('#8a6a46'), 0, 0.045, 0); box(n, 0.18, 0.02, 0.12, s.ICE, 0, 0.09, 0); for (let k = 0; k < 3; k++) { const f = sph(n, 0.03, M(pick(['#9aa8b4', '#b8c4cc', '#7f8fa0'], r), null, 1, 0.3), -0.05 + k * 0.05, 0.105, (r() - 0.5) * 0.04, 5); f.scaling.set(0.5, 0.35, 1.5); } } cyl(p, 0.07, 0.06, 0.16, M('#6b4a2e'), 0.2, 0.08, -0.08, 10); });
small('hatstand', 0.16, (p, r) => { const s = S(); cyl(p, 0.012, 0.012, 0.5, s.DARK, 0, 0.25, 0, 5); cyl(p, 0.07, 0.08, 0.02, s.DARK, 0, 0.01, 0, 8); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4, y = 0.3 + (i % 2) * 0.14, x = Math.cos(a) * 0.07, z = Math.sin(a) * 0.07, c = M(pick(['#6b1f26', '#23324d', '#2c4a36', '#1a1814', '#8a5a2a'], r)); cyl(p, 0.035, 0.04, 0.05, c, x, y + 0.03, z, 8); cyl(p, 0.06, 0.06, 0.008, c, x, y, z, 10); } const sc = box(p, 0.05, 0.22, 0.02, M(pick(['#c8323c', '#d9b25a', '#3f6e8c'], r)), 0.03, 0.2, 0.03); sc.rotation.z = 0.15; });
small('potbench', 0.3, (p, r) => { const s = S(); box(p, 0.5, 0.03, 0.2, M('#7a5636'), 0, 0.2, 0); [-0.22, 0.22].forEach((x) => box(p, 0.03, 0.2, 0.18, M('#6b4a2e'), x, 0.1, 0)); for (let i = 0; i < 5; i++) { const c = M(pick(['#a0522d', '#3f6e8c', '#e8dcc0', '#5c8a5a', '#8a4a32'], r), null, 1, 0.35), x = -0.2 + i * 0.1, h = 0.06 + r() * 0.07; cyl(p, 0.022 + r() * 0.01, 0.035, h, c, x, 0.215 + h / 2, (r() - 0.5) * 0.06, 8); } cyl(p, 0.05, 0.035, 0.07, M('#a0522d'), -0.1, 0.035, 0.02, 8); cyl(p, 0.06, 0.045, 0.09, M('#8a4a32'), 0.08, 0.045, 0.03, 8); });
small('rockinghorse', 0.2, (p, r) => { const c = M(pick(['#f1ede4', '#8a5a36', '#d9b25a'], r)), red = M('#c8323c'), n = node(p); n.rotation.y = (r() - 0.5); [-1, 1].forEach((sd) => { const rk = torus(n, 0.2, 0.008, red, 0, 0.2, sd * 0.045, 20); rk.rotation.x = PI / 2; rk.scaling.y = 1; }); box(n, 0.45, 0.4, 0.2, S().SNOW, 0, 0.42, 0).isVisible = false; box(n, 0.16, 0.07, 0.06, c, 0, 0.17, 0); [-0.06, 0.06].forEach((x) => box(n, 0.02, 0.12, 0.02, c, x, 0.08, 0)); const nk = box(n, 0.04, 0.1, 0.05, c, 0.09, 0.23, 0); nk.rotation.z = -0.5; box(n, 0.08, 0.04, 0.045, c, 0.14, 0.27, 0); box(n, 0.06, 0.015, 0.065, red, 0, 0.21, 0); });
small('tripod', 0.18, (p) => { const s = S(), w = M('#7a5636'); for (let i = 0; i < 3; i++) { const a = i * 2.09; tube(p, [V(0, 0.3, 0), V(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1)], 0.008, w, 4); } box(p, 0.09, 0.08, 0.1, M('#5a3a26', null, 1, 0.5), 0, 0.34, 0); box(p, 0.07, 0.07, 0.07, s.DARK, 0, 0.34, 0.07); cyl(p, 0.02, 0.025, 0.03, M('#d9b25a', null, 1, 0.3), 0, 0.34, 0.12, 8).rotation.x = PI / 2; const cl = box(p, 0.12, 0.1, 0.01, s.DARK, 0, 0.3, -0.06); cl.rotation.x = 0.3; });
small('skirack', 0.25, (p, r) => { const s = S(); [-0.18, 0.18].forEach((x) => box(p, 0.03, 0.34, 0.03, s.WOOD, x, 0.17, 0)); box(p, 0.4, 0.025, 0.03, s.WOOD, 0, 0.3, 0); for (let i = 0; i < 5; i++) { const sk = box(p, 0.025, 0.5, 0.008, M(pick(['#c8323c', '#3f6e8c', '#d9b25a', '#2d6b4a', '#f1ede4'], r)), -0.14 + i * 0.07, 0.25, 0.03); sk.rotation.x = -0.14; } const sl = node(p, 0.3, 0, 0.02); sl.rotation.z = -0.3; box(sl, 0.2, 0.02, 0.1, M('#b5473a'), 0, 0.2, 0); [-1, 1].forEach((sd) => box(sl, 0.26, 0.012, 0.012, s.DARK, 0, 0.14, sd * 0.045)); });
small('giftboxes', 0.2, (p, r) => { for (let i = 0; i < 4; i++) { const w = 0.09 - i * 0.012, c = M(pick(['#5a2a1e', '#d9b25a', '#8a2a4a', '#f1ede4'], r), null, 1, 0.4); box(p, w * 1.4, 0.035, w, c, (r() - 0.5) * 0.02, 0.02 + i * 0.037, 0).rotation.y = (r() - 0.5) * 0.4; } box(p, 0.02, 0.16, 0.02, glowM('#d9b25a', 0.3), 0, 0.08, 0.001); });

// ---------- ten more trades for the shop ----------
// each: awning and shopfront colours, a window display, and (in XTRADE_REC) what stands outside
const W0 = 0.63; // the shop's display window sits at about x -0.7..-0.1, y 0.28..0.6, z 0.63
const hang = (g, r, make) => { const y = 1.45; box(g, 0.03, 0.03, 0.42, S().DARK, 0.78, y, 0.86); make(node(g, 0.78, y - 0.2, 1.0)); };
function trade(key, names, awn, front, fx, rec) { TRADES.push({ key, names, awn, front }); TRADE_FX[key] = fx; XTRADE_REC[key] = rec; }
trade('butcher', ['Butcher', 'Poulterer', 'Game & Poultry'], ['#8a2a2e', '#f6efe6'], '#6b1f26', (g, tr, r) => {
  box(g, 0.62, 0.012, 0.012, S().DARK, -0.4, 0.62, W0); for (let i = 0; i < 6; i++) { const x = -0.66 + i * 0.105, goose = i % 3 === 1; cyl(g, 0.003, 0.003, 0.06, S().DARK, x, 0.59, W0, 3); sph(g, 0.035, M(goose ? '#f1ede4' : pick(['#a0523a', '#8a3a2e', '#b86a4a'], r)), x, 0.5, W0, 6).scaling.set(0.8, 1.6, 0.7); }
  for (let i = 0; i < 5; i++) sph(g, 0.03, M('#b85a4a'), -0.62 + i * 0.11, 0.3, W0, 5).scaling.set(1.6, 0.6, 1);
  hang(g, r, (sb) => { const pg = sph(sb, 0.07, M('#e8a8a0'), 0, 0, 0, 7); pg.scaling.set(0.5, 0.8, 1.5); sph(sb, 0.04, M('#e8a8a0'), 0, 0.01, 0.11, 6).scaling.x = 0.5; });
}, [['hams', 0.85, 1, 1, 'front side', ['barrel']], ['bicycle', 0.7, 1, 1, 'front side'], ['sign', 0.5, 1, 1, 'front'], ['crates', 0.4, 1, 1, 'side']]);
trade('cheese', ['Cheesemonger', 'Dairy', 'Cheese & Butter'], ['#d9b25a', '#f6efe6'], '#3f5a4c', (g, tr, r) => {
  for (let i = 0; i < 7; i++) { const x = -0.64 + (i % 4) * 0.15 + ((i / 4) | 0) * 0.07, y = 0.3 + ((i / 4) | 0) * 0.07; cyl(g, 0.065, 0.065, 0.06, M(pick(['#e8c860', '#d9a83a', '#f1e3a8', '#c8893a'], r), null, 1, 0.5), x, y, W0, 12); }
  const wd = cyl(g, 0.07, 0.07, 0.06, M('#f1d878', null, 1, 0.5), -0.25, 0.48, W0, 3); wd.rotation.y = 0.5;
  hang(g, r, (sb) => { const c = cyl(sb, 0.1, 0.1, 0.04, M('#e8c860'), 0, 0, 0, 14); c.rotation.z = PI / 2; });
}, [['milkcans', 0.9, 1, 2, 'front side', ['crates']], ['cat', 0.7, 1, 1, 'door'], ['handcart', 0.4, 1, 1, 'side front'], ['sign', 0.5, 1, 1, 'front']]);
trade('fish', ['Fishmonger', 'Fresh Fish', 'Oysters'], ['#3f6e8c', '#f6efe6'], '#2f5a6e', (g, tr, r) => {
  const tray = box(g, 0.66, 0.04, 0.12, S().ICE, -0.4, 0.3, W0 + 0.03); tray.rotation.x = 0.35;
  for (let i = 0; i < 7; i++) { const f = sph(g, 0.035, M(pick(['#9aa8b4', '#b8c4cc', '#7f8fa0', '#c8a0a0'], r), null, 1, 0.3), -0.66 + i * 0.09, 0.335, W0 + 0.03, 5); f.scaling.set(0.5, 0.4, 1.6); f.rotation.x = 0.35; }
  hang(g, r, (sb) => { const f = sph(sb, 0.07, M('#8fa8b8', null, 1, 0.3), 0, 0, 0, 7); f.scaling.set(0.35, 0.7, 1.7); const t = cyl(sb, 0.05, 0, 0.07, M('#8fa8b8'), 0, 0, -0.14, 3); t.rotation.x = PI / 2; t.scaling.x = 0.3; });
  const gl = node(g, 0.3, 1.23, 0.68); sph(gl, 0.035, M('#f4f7fb'), 0, 0.035, 0, 6).scaling.set(0.8, 0.9, 1.3); sph(gl, 0.02, M('#f4f7fb'), 0, 0.075, 0.035, 5); cyl(gl, 0, 0.008, 0.025, M('#e3b23c'), 0, 0.072, 0.06, 4).rotation.x = PI / 2;
}, [['icecrate', 0.9, 1, 2, 'front side', ['barrel']], ['barrel', 0.7, 1, 2, 'side'], ['cat', 0.5, 1, 1, 'front'], ['handcart', 0.3, 1, 1, 'side']]);
trade('chocolate', ['Chocolatier', 'Cocoa & Truffles', 'Bonbons'], ['#5a2a1e', '#d9b25a'], '#4a2418', (g, tr, r) => {
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3 - (i > 2 ? 1 : 0); k++) { const w = 0.1 - k * 0.02; box(g, w, 0.04, w * 0.7, M(pick(['#d9b25a', '#5a2a1e', '#8a2a4a', '#f1ede4'], r), null, 1, 0.35), -0.64 + i * 0.16, 0.29 + k * 0.045, W0); }
  for (let i = 0; i < 6; i++) sph(g, 0.018, M('#3a1c12', null, 1, 0.3), -0.66 + i * 0.1, 0.52, W0, 5);
  box(g, 0.64, 0.012, 0.06, M('#d9b25a', null, 1, 0.3), -0.4, 0.5, W0);
  hang(g, r, (sb) => { const c = sph(sb, 0.07, M('#8a4a22', null, 1, 0.5), 0, 0, 0, 7); c.scaling.set(0.6, 1.4, 0.6); box(sb, 0.02, 0.05, 0.02, M('#2d6b4a'), 0, 0.11, 0); });
}, [['giftboxes', 0.9, 2, 2, 'door'], ['potTree', 0.6, 1, 2, 'door'], ['presents', 0.6, 1, 1, 'front side'], ['bench', 0.4, 1, 1, 'front']]);
trade('hats', ['Hatter', 'Hats & Gloves', 'Mittens & Mufflers'], ['#23324d', '#d9c9a0'], '#2a3a5a', (g, tr, r) => {
  for (let i = 0; i < 4; i++) { const x = -0.64 + i * 0.16, c = M(pick(['#6b1f26', '#1a1814', '#2c4a36', '#8a5a2a', '#c8323c'], r)); cyl(g, 0.008, 0.008, 0.14 + (i % 2) * 0.08, S().DARK, x, 0.33 + (i % 2) * 0.04, W0, 4); const y = 0.42 + (i % 2) * 0.08; cyl(g, 0.035, 0.04, 0.05, c, x, y + 0.025, W0, 8); cyl(g, 0.06, 0.06, 0.008, c, x, y, W0, 10); }
  hang(g, r, (sb) => { const c = M('#c8323c'); box(sb, 0.03, 0.14, 0.11, c, 0, 0, 0); box(sb, 0.03, 0.06, 0.04, c, 0, -0.01, 0.075); box(sb, 0.035, 0.04, 0.12, M('#f4f7fb'), 0, -0.08, 0); });
}, [['hatstand', 0.9, 1, 1, 'front'], ['planter', 0.6, 2, 2, 'door'], ['bench', 0.4, 1, 1, 'front side'], ['snowman', 0.4, 1, 1, 'side front']]);
trade('xmas', ['Christmas Shop', 'Yuletide', 'Baubles & Bells'], ['#c8323c', '#2d6b4a'], '#1f553b', (g, tr, r) => {
  for (let i = 0; i < 10; i++) { const x = -0.68 + (i % 5) * 0.14, y = 0.5 - ((i / 5) | 0) * 0.1 - (i % 2) * 0.03; cyl(g, 0.002, 0.002, 0.62 - y, S().DARK, x, (0.62 + y) / 2, W0, 3); sph(g, 0.03, S().BULB[i % 4], x, y, W0, 6); }
  const T = templates(); tree(g, T.spruce, -0.25, 0.26, 0.16).position.z = W0;
  garland(g, [V(-0.85, 1.22, 0.72), V(-0.4, 1.12, 0.74), V(0, 1.2, 0.74), V(0.4, 1.12, 0.74), V(0.85, 1.22, 0.72)], 9);
  hang(g, r, (sb) => { starMesh(sb, 0.1, 0.045, 0.03, glowM('#ffd98a', 1.4)); });
}, [['nutcracker', 0.9, 2, 2, 'door'], ['wreathrack', 0.8, 1, 1, 'front side', ['potTree']], ['potTree', 0.8, 1, 2, 'front'], ['reindeer', 0.5, 1, 1, 'side front'], ['presents', 0.5, 1, 1, 'front']]);
trade('pottery', ['Pottery', 'Potter', 'Jugs & Bowls'], ['#a0522d', '#e8dcc0'], '#5a6e6a', (g, tr, r) => {
  box(g, 0.64, 0.012, 0.07, M('#7a5636'), -0.4, 0.44, W0);
  for (let i = 0; i < 9; i++) { const up = i > 4, x = -0.66 + (i % 5) * 0.13, y = up ? 0.45 : 0.28, h = 0.05 + r() * 0.06; cyl(g, 0.02 + r() * 0.012, 0.032, h, M(pick(['#a0522d', '#3f6e8c', '#e8dcc0', '#5c8a5a', '#8a4a32', '#d9b25a'], r), null, 1, 0.35), x, y + h / 2, W0, 8); }
  hang(g, r, (sb) => { cyl(sb, 0.04, 0.07, 0.13, M('#a0522d', null, 1, 0.4), 0, 0, 0, 10); torus(sb, 0.04, 0.01, M('#a0522d'), 0, 0.01, 0.075, 8).rotation.z = PI / 2; });
}, [['potbench', 0.95, 1, 1, 'front side'], ['barrel', 0.5, 1, 1, 'side', ['sack']], ['planter', 0.5, 1, 2, 'door'], ['woodpile', 0.5, 1, 1, 'side back']]);
trade('antiques', ['Antiques', 'Curiosities', 'Old Curiosity Shop'], ['#4a3a5a', '#d9c9a0'], '#3a2e44', (g, tr, r) => {
  box(g, 0.1, 0.3, 0.06, M('#5a3a26', null, 1, 0.5), -0.64, 0.43, W0); cyl(g, 0.035, 0.035, 0.01, S().CLOCK || M('#f1ede4'), -0.64, 0.52, W0 + 0.035, 10).rotation.x = PI / 2;
  cyl(g, 0.05, 0.03, 0.1, glowM('#d9b25a', 0.4), -0.45, 0.33, W0, 8); lantern(g, -0.3, 0.36, W0); box(g, 0.14, 0.1, 0.01, M('#d9b25a', null, 1, 0.3), -0.18, 0.45, W0); box(g, 0.1, 0.07, 0.012, M('#3f6e8c'), -0.18, 0.45, W0 + 0.004);
  sph(g, 0.045, M('#3f6e8c', null, 1, 0.3), -0.18, 0.32, W0, 7);
  hang(g, r, (sb) => { torus(sb, 0.06, 0.012, M('#d9b25a', null, 1, 0.3), 0, 0.03, 0, 10).rotation.z = PI / 2; box(sb, 0.02, 0.1, 0.02, M('#d9b25a', null, 1, 0.3), 0, -0.07, 0); });
}, [['rockinghorse', 0.9, 1, 1, 'front'], ['luggage', 0.6, 1, 1, 'front side', ['crates']], ['lanternPost', 0.6, 1, 1, 'front'], ['urn', 0.4, 1, 1, 'door']]);
trade('photo', ['Photographer', 'Portraits', 'Daguerreotypes'], ['#2a2a30', '#d9c9a0'], '#2a2a30', (g, tr, r) => {
  for (let i = 0; i < 6; i++) { const x = -0.64 + (i % 3) * 0.21, y = 0.36 + ((i / 3) | 0) * 0.17, w = 0.11 + (i % 2) * 0.03; box(g, w, 0.13, 0.012, M('#d9b25a', null, 1, 0.3), x, y, W0); box(g, w - 0.03, 0.1, 0.014, M(pick(['#c9b8a0', '#a89888', '#d9cdb8'], r)), x, y, W0 + 0.002); sph(g, 0.02, M('#5a4a3e'), x, y + 0.005, W0 + 0.008, 5).scaling.z = 0.3; }
  hang(g, r, (sb) => { box(sb, 0.05, 0.1, 0.13, S().DARK, 0, 0, 0); cyl(sb, 0.03, 0.03, 0.02, M('#d9b25a', null, 1, 0.3), 0.03, 0, 0, 8).rotation.z = PI / 2; });
}, [['tripod', 0.95, 1, 1, 'front'], ['bench', 0.6, 1, 1, 'front side'], ['planter', 0.6, 2, 2, 'door'], ['customer', 0.5, 1, 1, 'front']]);
trade('skis', ['Sleds & Skis', 'Ski Maker', 'Sleighs & Skates'], ['#3f6e8c', '#e3d6b8'], '#7a5636', (g, tr, r) => {
  for (let i = 0; i < 6; i++) { const sk = box(g, 0.025, 0.36, 0.008, M(pick(['#c8323c', '#3f6e8c', '#d9b25a', '#2d6b4a', '#f1ede4'], r)), -0.66 + i * 0.07, 0.44, W0); sk.rotation.z = (r() - 0.5) * 0.08; }
  const sl = node(g, -0.2, 0.3, W0); box(sl, 0.2, 0.015, 0.09, M('#b5473a'), 0, 0.05, 0); [-1, 1].forEach((sd) => box(sl, 0.24, 0.01, 0.01, S().DARK, 0, 0, sd * 0.04));
  hang(g, r, (sb) => { [-1, 1].forEach((sd) => { const k = box(sb, 0.012, 0.26, 0.025, M('#c8323c'), 0, 0, 0); k.rotation.x = sd * 0.5; }); });
}, [['skirack', 0.95, 1, 1, 'front side'], ['toboggan', 0.7, 1, 1, 'front side'], ['kicksled', 0.5, 1, 1, 'door'], ['woodpile', 0.5, 1, 1, 'side back']]);


// ---------- shared building bits ----------
const chim = (g, x, z, top, mat, n = 2) => { const s = S(); box(g, 0.2, 0.9, 0.2, mat || s.brick, x, top - 0.45, z, 0.5); box(g, 0.24, 0.05, 0.24, s.SNOW, x, top + 0.025, z); pots(g, x, top + 0.03, z, n); return V(x, top + 0.2, z); };
// a pitched roof with its ridge running left to right (eaves to the street)
const roofX = (g, w, d, h, y, roof, gm, r, x = 0, z = 0) => { const n = node(g, x, 0, z); n.rotation.y = PI / 2; gable(n, { w: d, d: w, h, y, roof, gm, gs: 0.9, r }); return n; };
const wins = (g, xs, y, z, w, h, mat, ry = 0) => xs.forEach((x) => (ry ? win(g, w, h, z, y, x, mat, ry) : win(g, w, h, x, y, z, mat)));
const house = (k, label, sw, def, rec, back, light) => { XDEF[k] = { label, sw, plinth: 1, deco: 'house', ...def }; if (rec) XREC[k] = rec; if (back) BACKS[k] = back; VARIED[k] = 1; if (light) LIGHTS[k] = light; };
const DOORS = ['#2c4a36', '#6b1f26', '#23324d', '#5a3a26', '#3f5a4c', '#8a2a4a', '#c9a04a', '#1a1814'];

// a few yard things the new homes bring with them
small('well', 0.3, (p) => { const s = S(); cyl(p, 0.16, 0.17, 0.2, s.stone2, 0, 0.1, 0, 10, { cap: Mesh.NO_CAP }); cyl(p, 0.14, 0.14, 0.02, s.ICE, 0, 0.12, 0, 10); torus(p, 0.165, 0.02, s.SNOW, 0, 0.21, 0, 12); [-0.15, 0.15].forEach((x) => box(p, 0.035, 0.5, 0.035, s.WOOD, x, 0.25, 0)); const ax = cyl(p, 0.02, 0.02, 0.34, s.WOOD, 0, 0.4, 0, 6); ax.rotation.z = PI / 2; const rf = node(p, 0, 0.52, 0); [-1, 1].forEach((sd) => { const q = box(rf, 0.42, 0.025, 0.22, s.roof.brown, 0, 0, sd * 0.08); q.rotation.x = sd * 0.6; const sn = box(rf, 0.4, 0.03, 0.2, s.SNOW, 0, 0.025, sd * 0.08); sn.rotation.x = sd * 0.6; }); cyl(p, 0.004, 0.004, 0.14, s.DARK, 0.03, 0.32, 0, 3); cyl(p, 0.035, 0.03, 0.06, M('#6b4a2e'), 0.03, 0.24, 0, 8); }, ['Village well', '#9b9a94']);
small('beehive', 0.14, (p) => { const c = M('#d9b25a', null, 1, 0.8); box(p, 0.16, 0.1, 0.16, M('#6b4a2e'), 0, 0.05, 0); [0.1, 0.07, 0.04].forEach((k, i) => sph(p, 0.1 - i * 0.02, c, 0, 0.15 + i * 0.06, 0, 7).scaling.y = 0.55); sph(p, 0.06, S().SNOW, 0, 0.31, 0, 6).scaling.y = 0.5; box(p, 0.03, 0.02, 0.01, S().DARK, 0, 0.12, 0.1); });
small('coop', 0.25, (p, r) => { const s = S(), w = M('#8a5a36', null, 1, 0.9); box(p, 0.34, 0.2, 0.26, w, 0, 0.22, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(p, 0.025, 0.12, 0.025, s.WOOD, a * 0.14, 0.06, b * 0.1)); const rf = node(p, 0, 0.36, 0); rf.rotation.x = 0.25; box(rf, 0.4, 0.025, 0.34, s.roof.red, 0, 0, 0); box(rf, 0.38, 0.03, 0.32, s.SNOW, 0, 0.03, 0); box(p, 0.08, 0.1, 0.01, s.DARK, 0, 0.19, 0.131); const rp = box(p, 0.07, 0.01, 0.2, w, 0, 0.07, 0.22); rp.rotation.x = 0.6; for (let i = 0; i < 2; i++) { const n = node(p, 0.22 + i * 0.1, 0, 0.12 - i * 0.16); n.rotation.y = r() * 6; sph(n, 0.035, M(i ? '#f1ede4' : '#a0522d'), 0, 0.04, 0, 6).scaling.set(0.8, 0.9, 1.2); sph(n, 0.018, M(i ? '#f1ede4' : '#a0522d'), 0, 0.08, 0.03, 5); box(n, 0.008, 0.015, 0.012, M('#c8323c'), 0, 0.1, 0.03); } });
small('haycart', 0.35, (p) => { const s = S(), w = M('#7a5636'); box(p, 0.5, 0.03, 0.26, w, 0, 0.16, 0); [-1, 1].forEach((sd) => { [-0.15, 0.15].forEach((x) => { const wh = torus(p, 0.085, 0.014, s.DARK, x, 0.085, sd * 0.15, 12); wh.rotation.x = PI / 2; }); for (let i = 0; i < 4; i++) box(p, 0.015, 0.14, 0.015, w, -0.22 + i * 0.15, 0.24, sd * 0.125); box(p, 0.5, 0.015, 0.015, w, 0, 0.31, sd * 0.125); }); sph(p, 0.2, M('#c9a85a', null, 1, 0.95), 0, 0.26, 0, 7).scaling.set(1.15, 0.6, 0.6); sph(p, 0.16, s.SNOW, 0, 0.36, 0, 6).scaling.set(1.1, 0.3, 0.6); const sh = box(p, 0.3, 0.02, 0.02, w, 0.38, 0.13, 0); sh.rotation.z = -0.2; }, ['Hay cart', '#c9a85a']);
small('fountain', 0.4, (p) => { const s = S(); cyl(p, 0.36, 0.38, 0.12, s.stone2, 0, 0.06, 0, 16, { cap: Mesh.NO_CAP }); cyl(p, 0.33, 0.33, 0.02, s.ICE, 0, 0.09, 0, 16); torus(p, 0.36, 0.025, s.SNOW, 0, 0.13, 0, 18); cyl(p, 0.04, 0.06, 0.34, s.stone2, 0, 0.26, 0, 8); cyl(p, 0.17, 0.05, 0.06, s.stone2, 0, 0.44, 0, 12); cyl(p, 0.15, 0.15, 0.015, s.ICE, 0, 0.47, 0, 12); for (let i = 0; i < 7; i++) { const a = i * 0.9; cyl(p, 0, 0.012, 0.1 + (i % 3) * 0.04, s.ICE, Math.cos(a) * 0.16, 0.38, Math.sin(a) * 0.16, 4).rotation.x = PI; } sph(p, 0.05, s.SNOW, 0, 0.5, 0, 6).scaling.y = 0.6; }, ['Frozen fountain', '#bfe3f2']);
small('carriage', 0.4, (p, r) => { const s = S(), c = M(pick(['#1a1814', '#23324d', '#6b1f26', '#2c4a36'], r), null, 1, 0.35); box(p, 0.38, 0.26, 0.26, c, 0, 0.32, 0); box(p, 0.42, 0.03, 0.3, c, 0, 0.46, 0); snowTop(p, 0.4, 0.28, 0, 0.475, 0, 0.03); [-1, 1].forEach((sd) => { box(p, 0.14, 0.1, 0.01, glowM('#ffd98a', 0.6), 0, 0.36, sd * 0.131); const a = torus(p, 0.1, 0.012, s.DARK, -0.14, 0.1, sd * 0.16, 12); a.rotation.x = PI / 2; const b = torus(p, 0.075, 0.012, s.DARK, 0.17, 0.075, sd * 0.16, 12); b.rotation.x = PI / 2; lantern(p, 0.2, 0.38, sd * 0.15); }); box(p, 0.14, 0.03, 0.22, c, 0.24, 0.3, 0); box(p, 0.3, 0.015, 0.015, M('#7a5636'), 0.42, 0.16, 0); }, ['Carriage', '#1a1814']);
small('pump', 0.14, (p) => { const s = S(), c = M('#2c4a36', null, 1, 0.4); cyl(p, 0.035, 0.045, 0.32, c, 0, 0.16, 0, 8); sph(p, 0.04, c, 0, 0.33, 0, 6); const sp = cyl(p, 0.014, 0.014, 0.09, c, 0.06, 0.25, 0, 5); sp.rotation.z = PI / 2; const h = box(p, 0.16, 0.014, 0.014, c, -0.08, 0.34, 0); h.rotation.z = 0.5; cyl(p, 0, 0.01, 0.06, s.ICE, 0.1, 0.21, 0, 4).rotation.x = PI; box(p, 0.16, 0.03, 0.14, s.stone2, 0.06, 0.015, 0); }, ['Water pump', '#2c4a36']);
function sheepAt(p, x, z, ry, k = 1) { const n = node(p, x, 0, z); n.rotation.y = ry; n.scaling.setAll(k); const w = M('#ece6da', null, 1, 0.95), d = M('#2a2622'); sph(n, 0.085, w, 0, 0.13, 0, 7).scaling.set(0.85, 0.8, 1.25); sph(n, 0.04, d, 0, 0.17, 0.12, 6).scaling.set(0.8, 0.9, 1.2); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(n, 0.018, 0.08, 0.018, d, a * 0.04, 0.04, b * 0.06)); return n; }
small('sheep', 0.3, (p, r) => { for (let i = 0; i < 2 + ((r() * 2) | 0); i++) sheepAt(p, (r() - 0.5) * 0.45, (r() - 0.5) * 0.45, r() * 6, 0.9 + r() * 0.2); }, ['Sheep', '#ece6da']);

// ---------- eight more homes ----------
// terraced row: four narrow houses under one roof, each with its own door, and washing lines out the back
B.terrace = (g, r) => {
  const s = S(), st = style(), n = 4, w = 0.82, W = n * w, D = 1.1, H = 1.45, walls = [s.brick, s.stucco, s.brick, s.stone, s.stucco2], smoke = [];
  for (let i = 0; i < n; i++) { const x = -W / 2 + w * (i + 0.5), wm = walls[(i + st.st) % walls.length], fl = (i + (st.flip ? 1 : 0)) % 2 ? 1 : -1;
    box(g, w - 0.005, H, D, wm, x, H / 2, 0, 0.9); door(g, 0.22, 0.48, x + fl * 0.2, D / 2 + 0.001, DOORS[(i * 3 + st.shut) % DOORS.length]); box(g, 0.3, 0.05, 0.14, s.stone2, x + fl * 0.2, 0.025, D / 2 + 0.08);
    if (i % 2 === (st.up ? 0 : 1)) bayWin(g, x - fl * 0.17, 0.26, D / 2, 0.36, 0.34, wm); else win(g, 0.22, 0.3, x - fl * 0.17, 0.5, D / 2 + 0.001);
    wins(g, [x - 0.19, x + 0.19], 1.08, D / 2 + 0.001, 0.2, 0.28); if (r() < 0.6) wreath(g, x + fl * 0.2, 0.36, D / 2 + 0.03);
    if (i < n - 1) box(g, 0.03, H, 0.03, s.CREAM, x + w / 2, H / 2, D / 2); }
  box(g, W + 0.04, 0.1, D + 0.04, s.stone2, 0, 0.05, 0, 0.6); roofX(g, W, D, 0.62 * st.pitch, H, s.roof.slate, s.brick, r);
  [-W / 2 + w, 0, W / 2 - w].forEach((x) => smoke.push(chim(g, x, -0.15, H + 0.62 * st.pitch + 0.28, s.brick, st.pots)));
  [-1, 1].forEach((sd) => { box(g, 0.03, 0.5, 0.03, s.WOOD, sd * (W / 2 - 0.3), 0.25, -1.25); }); const ln = tube(g, [V(-W / 2 + 0.3, 0.48, -1.25), V(0, 0.42, -1.25), V(W / 2 - 0.3, 0.48, -1.25)], 0.004, s.DARK, 3); void ln;
  for (let i = 0; i < 7; i++) { const x = -W / 2 + 0.5 + i * 0.36; box(g, 0.14 + r() * 0.1, 0.12 + r() * 0.08, 0.006, M(pick(['#f1ede4', '#c8323c', '#3f6e8c', '#e8d8a8', '#d6a89a'], r)), x, 0.36, -1.25).rotation.y = (r() - 0.5) * 0.3; }
  pool(g, 0, 1, 3.4); return smoke;
};
house('terrace', 'Terraced row', '#8e3b2b', { r: 1.9, foot: [3.4, 1.3], hit: [-1.75, 1.75, -1.4, 0.85], pop: 6, door: 0.2 }, [['bush', 0.8, 2, 3, 'front'], ['bicycle', 0.6, 1, 1, 'front'], ['cat', 0.6, 1, 1, 'door'], ['snowman', 0.5, 1, 1, 'front side'], ['sled', 0.5, 1, 1, 'front'], ['postbox', 0.4, 1, 1, 'side front'], ['rainbarrel', 0.5, 1, 1, 'side']], { rows: [[0.5, -0.55, 3.28, 0.22, 0.3], [1.08, -0.55, 3.28, 0.2, 0.28]], n: 8 }, [V(0, 0.6, 0.9)]);
// thatched cottage: low white walls, a deep straw roof with eyebrow dormers
B.thatch = (g, r) => {
  const s = S(), st = style(), W = 1.5, D = 1.1, H = 0.8, th = M('#b39457', null, 1, 0.98), h = 0.85 * st.pitch, fl = st.flip ? -1 : 1;
  box(g, W, H, D, s.stucco, 0, H / 2, 0, 0.9); box(g, W + 0.04, 0.14, D + 0.04, s.stone2, 0, 0.07, 0, 0.6);
  [-W / 2, W / 2, -0.25, 0.25].forEach((x) => box(g, 0.05, H, 0.02, s.timber || s.WOOD, x * 0.985, H / 2, D / 2 + 0.005));
  const rf = node(g); rf.rotation.y = PI / 2; gable(rf, { w: D + 0.1, d: W + 0.06, h, y: H - 0.02, roof: th, gm: s.stucco, gs: 0.9, ov: 0.2, r, trim: th }); gable(rf, { w: D + 0.02, d: W + 0.1, h: h - 0.06, y: H - 0.1, roof: th, gm: s.stucco, gs: 0.9, ov: 0.2, r, trim: th });
  door(g, 0.26, 0.5, fl * 0.05, D / 2 + 0.001, pick(DOORS, r)); wins(g, [-0.5, 0.5], 0.45, D / 2 + 0.001, 0.24, 0.26, s.LEAD);
  [-0.42, 0.42].forEach((x) => { const e = sph(g, 0.2, th, x, H + h * 0.36, D / 2 - 0.12, 8); e.scaling.set(1.05, 0.8, 1.1); win(g, 0.17, 0.16, x, H + h * 0.3, D / 2 + 0.085, s.LEAD); sph(g, 0.16, s.SNOW, x, H + h * 0.36 + 0.1, D / 2 - 0.14, 6).scaling.set(1.1, 0.4, 1); });
  wins(g, [0], 0.45, W / 2 + 0.001, 0.22, 0.24, s.LEAD, PI / 2); wins(g, [0], 0.45, -W / 2 - 0.001, 0.22, 0.24, s.LEAD, -PI / 2);
  const sm = chim(g, -fl * (W / 2 - 0.05), 0, H + h + 0.15, s.stone2, st.pots); pool(g, 0, 0.9, 2.4); return [sm];
};
house('thatch', 'Thatched cottage', '#b39457', { r: 1.2, foot: [1.7, 1.3], hit: [-1.05, 1.05, -0.8, 0.85], pop: 2, door: 0.05 }, [['well', 0.75, 1, 1, 'front side'], ['beehive', 0.7, 1, 2, 'side back'], ['bush', 0.9, 2, 3, 'front side'], ['woodpile', 0.6, 1, 1, 'side back'], ['cat', 0.5, 1, 1, 'door'], ['snowman', 0.4, 1, 1, 'front side'], ['birdhouse', 0.4, 1, 1, 'side']], { rows: [[0.45, -0.55, 1.5, 0.24, 0.26]] }, [V(0, 0.6, 0.9)]);
// farmhouse: a plain house with a porch, a red barn beside it and a paddock with sheep
B.farm = (g, r) => {
  const s = S(), st = style(), hx = -1.45, bx = 0.25, red = M(pick(['#8a2f2a', '#7a2a26', '#6e3424'], r), null, 1, 0.9), wh = M('#f1ede4', null, 1, 0.7), fw = M('#7a5a3e', null, 1, 0.9);
  box(g, 1.5, 1.3, 1.15, s.stucco, hx, 0.65, 0, 0.9); box(g, 1.54, 0.12, 1.19, s.stone2, hx, 0.06, 0, 0.6); roofX(g, 1.5, 1.15, 0.6 * st.pitch, 1.3, s.roof.slate, s.stucco, r, hx);
  door(g, 0.26, 0.5, hx, 0.576, pick(DOORS, r)); wins(g, [hx - 0.45, hx + 0.45], 0.5, 0.576, 0.22, 0.28); wins(g, [hx - 0.45, hx, hx + 0.45], 1.0, 0.576, 0.2, 0.26); wins(g, [0], 0.55, hx - 0.751, 0.22, 0.28, undefined, -PI / 2);
  [-0.55, 0.55].forEach((x) => box(g, 0.05, 0.6, 0.05, wh, hx + x, 0.3, 0.9)); const pr = node(g, hx, 0.68, 0.76); pr.rotation.x = 0.25; box(pr, 1.3, 0.04, 0.42, s.roof.slate, 0, 0, 0, 0.7); box(pr, 1.26, 0.05, 0.38, s.SNOW, 0, 0.045, 0); box(g, 1.25, 0.05, 0.36, M('#6b4a2e'), hx, 0.025, 0.76);
  const sm = chim(g, hx - 0.5, -0.1, 1.3 + 0.6 * st.pitch + 0.25, s.brick, st.pots);
  box(g, 1.3, 1.0, 1.5, red, bx, 0.5, 0, 0.9); const bn = node(g, bx, 0, 0); roofProfile(bn, [[-0.79, 0.94], [-0.43, 1.42], [0, 1.62], [0.43, 1.42], [0.79, 0.94]], 1.6, s.roof.brown, [[-0.65, 1], [-0.43, 1.42], [0, 1.62], [0.43, 1.42], [0.65, 1]], red);
  box(g, 0.56, 0.66, 0.02, M('#5a2420', null, 1, 0.9), bx, 0.33, 0.755); [[-1, 1], [1, 1]].forEach(([a]) => { const x1 = box(g, 0.03, 0.72, 0.012, wh, bx + a * 0.14, 0.33, 0.77); x1.rotation.z = a * 0.38; }); [[0.7, 0], [0, 0]].forEach(([y]) => box(g, 0.6, 0.03, 0.012, wh, bx, y || 0.015, 0.77)); [-0.29, 0.29].forEach((x) => box(g, 0.03, 0.7, 0.012, wh, bx + x, 0.35, 0.77));
  box(g, 0.2, 0.2, 0.012, s.DARK, bx, 1.2, 0.757); box(g, 0.26, 0.03, 0.02, wh, bx, 1.32, 0.76); wreath(g, bx, 0.86, 0.78);
  const px0 = 1.05, px1 = 2.45, pz0 = -0.7, pz1 = 0.75, post = (x, z) => { box(g, 0.04, 0.26, 0.04, fw, x, 0.13, z); box(g, 0.055, 0.02, 0.055, s.SNOW, x, 0.27, z); };
  for (let x = px0; x <= px1 + 0.01; x += 0.35) { post(x, pz0); post(x, pz1); } for (let z = pz0 + 0.29; z < pz1; z += 0.29) post(px1, z);
  [0.1, 0.2].forEach((y) => { box(g, px1 - px0, 0.022, 0.018, fw, (px0 + px1) / 2, y, pz0); box(g, px1 - px0 - 0.4, 0.022, 0.018, fw, (px0 + px1) / 2 + 0.2, y, pz1); box(g, 0.018, 0.022, pz1 - pz0, fw, px1, y, (pz0 + pz1) / 2); });
  for (let i = 0; i < 3; i++) sheepAt(g, 1.4 + r() * 0.75, -0.4 + r() * 0.8, r() * 6, 0.9 + r() * 0.2); sph(g, 0.14, M('#c9a85a', null, 1, 0.95), 1.3, 0.1, -0.5, 7).scaling.set(1.3, 0.8, 0.9); box(g, 0.34, 0.1, 0.12, s.WOOD, 2.2, 0.08, 0.5); box(g, 0.3, 0.02, 0.08, M('#c9a85a'), 2.2, 0.13, 0.5);
  pool(g, hx, 1.0, 2.4); return [sm];
};
house('farm', 'Farmhouse', '#8a2f2a', { r: 2.5, foot: [5.0, 1.7], hit: [-2.35, 2.6, -0.95, 1.15], pop: 3, door: -1.45 }, [['haycart', 0.85, 1, 1, 'front side'], ['coop', 0.85, 1, 1, 'back side'], ['milkcans', 0.6, 1, 1, 'front'], ['haybale', 0.7, 1, 2, 'side back'], ['wheelbarrow', 0.5, 1, 1, 'side back'], ['woodpile', 0.6, 1, 1, 'back'], ['snowman', 0.4, 1, 1, 'front']], { rows: [[0.5, -0.575, 1.5, 0.22, 0.28], [1.0, -0.575, 1.5, 0.2, 0.26]] }, [V(-1.45, 0.6, 1)]);
// manor house: a wide two-storey front, a gabled centre, twin chimneys, gate piers and clipped hedges
B.manor = (g, r) => {
  const s = S(), st = style(), W = 2.6, D = 1.4, H = 1.55, wm = st.up ? s.brick : s.stone, z = D / 2 + 0.001;
  box(g, W, H, D, wm, 0, H / 2, 0, 0.9); box(g, W + 0.06, 0.14, D + 0.06, s.stone2, 0, 0.07, 0, 0.6); box(g, W + 0.1, 0.07, D + 0.1, s.CREAM, 0, H + 0.03, 0); box(g, W + 0.02, 0.04, D + 0.02, s.CREAM, 0, 0.8, 0);
  hip(g, W + 0.2, D + 0.2, 0.7 * st.pitch, H + 0.06, s.hip);
  box(g, 0.8, H + 0.02, 0.16, wm, 0, H / 2, D / 2 + 0.06, 0.9); const pg = node(g, 0, 0, D / 2 - 0.25); gable(pg, { w: 0.8, d: 0.7, h: 0.4, y: H, roof: s.roof.slate, gm: wm, gs: 0.9, ov: 0.08, r });
  door(g, 0.3, 0.6, 0, D / 2 + 0.141, pick(DOORS, r)); [-0.26, 0.26].forEach((x) => cyl(g, 0.035, 0.04, 0.66, s.CREAM, x, 0.33, D / 2 + 0.2, 8)); box(g, 0.7, 0.06, 0.2, s.CREAM, 0, 0.69, D / 2 + 0.2); snowTop(g, 0.72, 0.22, 0, 0.72, D / 2 + 0.2, 0.04); wreath(g, 0, 0.44, D / 2 + 0.17);
  win(g, 0.26, 0.4, 0, 1.15, D / 2 + 0.141, s.LEAD); wins(g, [-1.02, -0.62, 0.62, 1.02], 0.48, z, 0.22, 0.38); wins(g, [-1.02, -0.62, 0.62, 1.02], 1.15, z, 0.22, 0.34);
  wins(g, [-0.3, 0.3], 0.48, W / 2 + 0.001, 0.22, 0.38, undefined, PI / 2); wins(g, [-0.3, 0.3], 1.15, W / 2 + 0.001, 0.22, 0.34, undefined, PI / 2); wins(g, [-0.3, 0.3], 0.48, -W / 2 - 0.001, 0.22, 0.38, undefined, -PI / 2); wins(g, [-0.3, 0.3], 1.15, -W / 2 - 0.001, 0.22, 0.34, undefined, -PI / 2);
  const sm = [-1, 1].map((sd) => chim(g, sd * 0.85, 0, H + 0.7 * st.pitch + 0.3, wm, st.pots + 1));
  const gz = 1.85; [-1, 1].forEach((sd) => { box(g, 0.14, 0.5, 0.14, s.stone2, sd * 0.38, 0.25, gz, 0.6); box(g, 0.18, 0.04, 0.18, s.CREAM, sd * 0.38, 0.52, gz); sph(g, 0.06, s.stone2, sd * 0.38, 0.6, gz, 7); sph(g, 0.065, s.SNOW, sd * 0.38, 0.64, gz, 6).scaling.y = 0.5; lantern(g, sd * 0.38, 0.44, gz + 0.1);
    for (let k = 0; k < 4; k++) { const x = sd * (0.6 + k * 0.24); box(g, 0.24, 0.24, 0.18, M('#2a5a3f', null, 1, 0.95), x, 0.12, gz); box(g, 0.25, 0.05, 0.19, s.SNOW, x, 0.26, gz); } });
  pool(g, 0, 1.3, 3); return sm;
};
house('manor', 'Manor house', '#b9a98c', { r: 2.0, foot: [2.8, 1.6], hit: [-1.5, 1.5, -0.9, 2.0], pop: 4, door: 0 }, [['fountain', 0.8, 1, 1, 'side front'], ['carriage', 0.7, 1, 1, 'side front'], ['urn', 0.9, 2, 2, 'door'], ['bush', 0.8, 2, 4, 'side back'], ['reindeer', 0.4, 1, 2, 'side'], ['lanternPost', 0.6, 1, 2, 'side']], { rows: [[0.48, -0.7, 2.6, 0.22, 0.38], [1.15, -0.7, 2.6, 0.22, 0.34]], n: 5, lead: 1 }, [V(0, 0.7, 1.1), V(0, 0.6, 1.9)]);
// gatehouse: a little stone lodge with an archway beside it, to stand where a lane leaves the village
B.gatehouse = (g, r) => {
  const s = S(), st = style(), lx = -0.75, W = 1.0, D = 1.0, H = 0.95;
  const lg = node(g, lx, 0, 0); box(lg, W, H, D, s.stone, 0, H / 2, 0, 0.9); hip(lg, W + 0.16, D + 0.16, 0.55 * st.pitch, H, s.hip); door(lg, 0.24, 0.48, 0.2, D / 2 + 0.001, pick(DOORS, r)); win(lg, 0.2, 0.26, -0.22, 0.52, D / 2 + 0.001, s.LEAD); win(lg, 0.2, 0.26, -W / 2 - 0.001, 0.52, 0, s.LEAD, -PI / 2);
  const sm = chim(g, lx - 0.2, -0.2, H + 0.75, s.stone2, st.pots);
  [-0.02, 1.05].forEach((x) => { box(g, 0.24, 1.2, 0.4, s.stone, x, 0.6, 0, 0.9); snowTop(g, 0.26, 0.42, x, 1.52, 0, 0.04); }); box(g, 1.31, 0.34, 0.4, s.stone, 0.515, 1.35, 0, 0.9); snowTop(g, 1.34, 0.44, 0.515, 1.52, 0, 0.06);
  for (let i = 0; i < 5; i++) { const x = -0.02 + i * 0.27; box(g, 0.13, 0.12, 0.42, s.stone, x, 1.6, 0, 0.9); snowTop(g, 0.14, 0.43, x, 1.66, 0, 0.03); }
  for (let k = 0; k <= 8; k++) { const a = (k / 8) * PI, b = box(g, 0.14, 0.09, 0.42, s.stone2, 0.515 - Math.cos(a) * 0.42, 0.95 + Math.sin(a) * 0.24, 0, 0.6); b.rotation.z = a - PI / 2; } [-1, 1].forEach((sd) => lantern(g, 0.515 + sd * 0.42, 0.75, 0.24)); garland(g, [V(0.12, 1.18, 0.23), V(0.515, 1.05, 0.25), V(0.91, 1.18, 0.23)], 5);
  pool(g, 0.5, 0.6, 2.2); return [sm];
};
house('gatehouse', 'Gatehouse', '#a8a49a', { r: 1.3, foot: [2.6, 1.2], hit: [-1.35, 1.25, -0.65, 0.7], pop: 1, door: -0.55 }, [['lanternPost', 0.7, 1, 1, 'front'], ['bush', 0.7, 1, 2, 'side back'], ['signpost', 0.7, 1, 1, 'front side'], ['woodpile', 0.5, 1, 1, 'back']], null, [V(0.5, 0.7, 0.6)]);
// almshouses: low gabled wings round a small court with a pump
B.alms = (g, r) => {
  const s = S(), st = style(), wm = st.up ? s.brick : s.stone, H = 0.78, smoke = [];
  box(g, 2.7, H, 0.85, wm, 0, H / 2, -0.55, 0.9); roofX(g, 2.7, 0.85, 0.5 * st.pitch, H, s.roof.slate, wm, r, 0, -0.55);
  [-1, 1].forEach((sd) => { const x = sd * 0.95; box(g, 0.8, H, 1.1, wm, x, H / 2, 0.42, 0.9); const n = node(g, x, 0, 0.42); gable(n, { w: 0.8, d: 1.1, h: 0.5 * st.pitch, y: H, roof: s.roof.slate, gm: wm, gs: 0.9, r });
    door(g, 0.2, 0.46, x, 0.971, DOORS[(st.shut + sd + 2) % DOORS.length]); win(g, 0.16, 0.18, x, H + 0.14, 0.972, s.LEAD); const ry = -sd * PI / 2, wx = x - sd * 0.401; win(g, 0.2, 0.26, wx, 0.46, 0.6, s.LEAD, ry); const dn = node(g, wx, 0, 0.2); dn.rotation.y = ry; door(dn, 0.2, 0.46, 0, 0, DOORS[(st.shut + sd + 5) % DOORS.length]);
    smoke.push(chim(g, x, -0.5, H + 0.5 * st.pitch + 0.42, s.brick, 2)); });
  [-0.3, 0.3].forEach((x, i) => { door(g, 0.2, 0.46, x, -0.124, DOORS[(st.shut + i * 2 + 1) % DOORS.length]); }); win(g, 0.2, 0.26, 0, 0.46, -0.124, s.LEAD);
  smoke.push(chim(g, 0, -0.6, H + 0.5 * st.pitch + 0.42, s.brick, 3));
  const c = M('#2c4a36', null, 1, 0.4); cyl(g, 0.035, 0.045, 0.32, c, 0, 0.16, 0.55, 8); sph(g, 0.04, c, 0, 0.33, 0.55, 6); box(g, 0.2, 0.03, 0.16, s.stone2, 0.05, 0.015, 0.55);
  sign(g, 'Almshouses 1802', 0.5, 0.08, '#e8dcc0', '#2b2420', 0, 0.68, -0.122); pool(g, 0, 0.5, 2.6); return smoke;
};
house('alms', 'Almshouses', '#9a9286', { r: 1.8, foot: [2.9, 2.2], hit: [-1.5, 1.5, -1.1, 1.1], pop: 4, door: 0 }, [['bench', 0.8, 1, 2, 'front'], ['planter', 0.7, 2, 2, 'front'], ['cat', 0.6, 1, 1, 'front'], ['bush', 0.7, 2, 3, 'side'], ['woodpile', 0.6, 1, 1, 'back side'], ['lanternPost', 0.5, 1, 1, 'front']], { rows: [[0.46, -0.975, 2.7, 0.2, 0.26]], n: 4, lead: 1 }, [V(0, 0.6, 0.6)]);
// merchant's house: tall and narrow with a stepped gable and a hoist beam for hauling goods to the loft
B.merchant = (g, r) => {
  const s = S(), st = style(), W = 1.15, D = 1.25, H = 2.1, wm = st.up ? s.brick : s.stucco, z = D / 2 + 0.001;
  box(g, W, H, D, wm, 0, H / 2, 0, 0.9); box(g, W + 0.04, 0.14, D + 0.04, s.stone2, 0, 0.07, 0, 0.6);
  const rf = node(g); gable(rf, { w: W - 0.1, d: D - 0.1, h: 0.75, y: H, roof: s.roof.red, gm: wm, gs: 0.9, ov: 0.02, r });
  [1, -1].forEach((f) => { for (let i = 0; i < 5; i++) { const w = W + 0.06 - i * 0.24, y = H + i * 0.17; box(g, w, 0.18, 0.1, wm, 0, y + 0.09, f * (D / 2 - 0.05), 0.9); [-1, 1].forEach((sd) => snowTop(g, 0.13, 0.12, sd * (w / 2 - 0.06), y + 0.18, f * (D / 2 - 0.05), 0.03)); } });
  door(g, 0.26, 0.54, -0.28, z, pick(DOORS, r)); win(g, 0.34, 0.36, 0.22, 0.5, z, s.LEAD); wins(g, [-0.3, 0.3], 1.05, z, 0.22, 0.32, s.LEAD); wins(g, [-0.3, 0.3], 1.62, z, 0.22, 0.3, s.LEAD);
  box(g, 0.22, 0.3, 0.02, M('#4a3324'), 0, 2.28, D / 2 + 0.005); box(g, 0.05, 0.05, 0.5, s.WOOD, 0, 2.52, D / 2 + 0.2); cyl(g, 0.004, 0.004, 0.8, s.DARK, 0, 2.1, D / 2 + 0.4, 3); box(g, 0.16, 0.14, 0.14, M('#a88b62'), 0, 1.66, D / 2 + 0.4).rotation.y = 0.4;
  wins(g, [0], 1.05, W / 2 + 0.001, 0.2, 0.3, undefined, PI / 2); wins(g, [0], 1.05, -W / 2 - 0.001, 0.2, 0.3, undefined, -PI / 2);
  box(g, W + 0.02, 0.04, 0.03, s.CREAM, 0, 0.8, D / 2); box(g, W + 0.02, 0.04, 0.03, s.CREAM, 0, 1.38, D / 2);
  pool(g, 0, 1, 2.2); return [chim(g, 0.3, -0.25, H + 0.95, s.brick, st.pots)];
};
house('merchant', "Merchant's house", '#a0523a', { r: 1.1, foot: [1.3, 1.4], hit: [-0.7, 0.7, -0.75, 1.05], pop: 3, door: -0.28 }, [['crates', 0.8, 1, 2, 'front side', ['sack']], ['barrel', 0.7, 1, 2, 'side', ['crates']], ['handcart', 0.6, 1, 1, 'front side'], ['planter', 0.5, 1, 2, 'door'], ['lanternPost', 0.5, 1, 1, 'front']], { rows: [[0.5, -0.625, 1.15, 0.22, 0.3], [1.05, -0.625, 1.15, 0.22, 0.3], [1.62, -0.625, 1.15, 0.22, 0.3]], lead: 1 }, [V(0, 0.6, 1)]);
// vicarage: a steep-roofed stone house with a front gable, a pointed porch and a lych gate at the path
B.vicarage = (g, r) => {
  const s = S(), st = style(), W = 1.7, D = 1.2, H = 1.35, h = 0.8 * st.pitch, fl = st.flip ? -1 : 1, z = D / 2 + 0.001;
  box(g, W, H, D, s.stone, 0, H / 2, 0, 0.9); roofX(g, W, D, h, H, s.roof.slate, s.stone, r);
  box(g, 0.7, H, 0.2, s.stone, fl * 0.4, H / 2, D / 2 + 0.1, 0.9); const fg = node(g, fl * 0.4, 0, D / 2 - 0.2); gable(fg, { w: 0.7, d: 0.8, h: h * 0.85, y: H, roof: s.roof.slate, gm: s.stone, gs: 0.9, ov: 0.08, r });
  win(g, 0.3, 0.36, fl * 0.4, 0.5, D / 2 + 0.201, s.LEAD); win(g, 0.24, 0.34, fl * 0.4, 1.08, D / 2 + 0.201, s.LEAD); win(g, 0.14, 0.2, fl * 0.4, H + h * 0.3, D / 2 + 0.202, s.LEAD);
  const dx = -fl * 0.35; door(g, 0.26, 0.52, dx, z, pick(DOORS, r)); [-1, 1].forEach((sd) => { box(g, 0.04, 0.6, 0.04, s.WOOD, dx + sd * 0.2, 0.3, D / 2 + 0.28); const q = box(g, 0.3, 0.03, 0.34, s.roof.slate, dx + sd * 0.11, 0.7, D / 2 + 0.16, 0.7); q.rotation.z = -sd * 0.75; const sn = box(g, 0.3, 0.03, 0.32, s.SNOW, dx + sd * 0.115, 0.73, D / 2 + 0.16); sn.rotation.z = -sd * 0.75; }); win(g, 0.22, 0.32, dx, 1.08, z, s.LEAD); wreath(g, dx, 0.4, D / 2 + 0.03);
  wins(g, [-0.25, 0.25], 0.5, W / 2 + 0.001, 0.2, 0.3, s.LEAD, PI / 2); wins(g, [-0.25, 0.25], 0.5, -W / 2 - 0.001, 0.2, 0.3, s.LEAD, -PI / 2);
  const lz = 1.75; [-1, 1].forEach((sd) => { box(g, 0.05, 0.56, 0.05, s.WOOD, dx + sd * 0.24, 0.28, lz); const q = box(g, 0.4, 0.03, 0.4, s.roof.brown, dx + sd * 0.14, 0.66, lz, 0.7); q.rotation.z = -sd * 0.7; const sn = box(g, 0.4, 0.035, 0.38, s.SNOW, dx + sd * 0.145, 0.69, lz); sn.rotation.z = -sd * 0.7; box(g, 0.2, 0.2, 0.02, s.WOOD, dx + sd * 0.12, 0.14, lz).rotation.y = sd * 0.5; });
  pool(g, 0, 1, 2.6); return [chim(g, -fl * 0.6, -0.1, H + h + 0.3, s.stone2, st.pots), chim(g, fl * 0.7, -0.3, H + h * 0.6 + 0.4, s.stone2, 2)];
};
house('vicarage', 'Vicarage', '#a8a49a', { r: 1.5, foot: [1.9, 1.5], hit: [-1.0, 1.0, -0.75, 1.95], pop: 2, door: -0.35 }, [['bush', 0.9, 2, 3, 'front side'], ['smallPine', 0.8, 1, 2, 'side back'], ['bench', 0.5, 1, 1, 'front side'], ['beehive', 0.5, 1, 1, 'back side'], ['birdhouse', 0.5, 1, 1, 'side'], ['bicycle', 0.5, 1, 1, 'front'], ['cat', 0.4, 1, 1, 'door']], { rows: [[0.5, -0.6, 1.7, 0.22, 0.3], [1.08, -0.6, 1.7, 0.22, 0.3]], lead: 1 }, [V(0, 0.6, 1)]);
group('Homes', 'thatch', 'terrace', 'merchant', 'vicarage', 'alms', 'farm', 'manor', 'gatehouse');
group('Street life', 'well', 'pump', 'fountain', 'carriage', 'haycart', 'sheep');


// ---------- special town structures ----------
const civic = (k, label, sw, def, rec, back, light, varied = 1) => { XDEF[k] = { label, sw, plinth: 1, deco: 'civic', ...def }; if (rec) XREC[k] = rec; if (back) BACKS[k] = back; if (varied) VARIED[k] = 1; if (light) LIGHTS[k] = light; };
function horse(p, x, z, ry, col = '#6b4a2e', k = 1) {
  const n = node(p, x, 0, z); n.rotation.y = ry; n.scaling.setAll(k); const c = M(col, null, 1, 0.7), d = M('#2a2622');
  sph(n, 0.12, c, 0, 0.3, 0, 8).scaling.set(0.75, 0.8, 1.7); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { box(n, 0.035, 0.24, 0.035, c, a * 0.06, 0.12, b * 0.15); box(n, 0.04, 0.03, 0.045, d, a * 0.06, 0.015, b * 0.15); });
  const nk = box(n, 0.07, 0.22, 0.09, c, 0, 0.43, 0.2); nk.rotation.x = 0.6; const hd = box(n, 0.065, 0.08, 0.17, c, 0, 0.52, 0.3); hd.rotation.x = 0.35; [-1, 1].forEach((sd) => cyl(n, 0, 0.015, 0.04, c, sd * 0.025, 0.58, 0.25, 4));
  const mn = box(n, 0.02, 0.2, 0.05, d, 0, 0.47, 0.16); mn.rotation.x = 0.6; const tl = box(n, 0.03, 0.18, 0.03, d, 0, 0.25, -0.21); tl.rotation.x = -0.25; return n;
}
small('horse', 0.3, (p, r) => { horse(p, 0, 0, (r() - 0.5) * 0.6, pick(['#6b4a2e', '#3a2a20', '#8a6a4a', '#d9d2c2', '#2a2622'], r)); const b = box(p, 0.16, 0.012, 0.2, M(pick(['#c8323c', '#2d6b4a', '#23324d'], r)), 0, 0.395, 0); void b; }, ['Horse', '#6b4a2e']);
small('statue', 0.3, (p, r) => { const s = S(), br = M('#4a6a5a', null, 1, 0.45); box(p, 0.4, 0.08, 0.4, s.stone2, 0, 0.04, 0, 0.6); box(p, 0.28, 0.34, 0.28, s.stone2, 0, 0.25, 0, 0.6); box(p, 0.32, 0.04, 0.32, s.CREAM, 0, 0.44, 0); cyl(p, 0.06, 0.09, 0.26, br, 0, 0.59, 0, 8); sph(p, 0.05, br, 0, 0.77, 0, 7); const arm = box(p, 0.03, 0.18, 0.03, br, 0.09, 0.72, 0.02); arm.rotation.z = -0.7; cyl(p, 0.035, 0.05, 0.03, br, 0, 0.82, 0, 8); sph(p, 0.055, s.SNOW, 0, 0.84, 0, 6).scaling.y = 0.45; [0, 1, 2].forEach((i) => { const a = i * 2.1 + r(); const t = torus(p, 0.055, 0.02, M('#2a6b3f'), Math.cos(a) * 0.21, 0.1, Math.sin(a) * 0.21, 10); t.rotation.x = 1.1; t.rotation.y = -a + PI / 2; sph(p, 0.015, M('#c8323c'), Math.cos(a) * 0.23, 0.12, Math.sin(a) * 0.23, 4); }); snowTop(p, 0.42, 0.42, 0, 0.08, 0, 0.02); }, ['Statue', '#4a6a5a']);

// clock tower: tells the real time
B.clocktower = (g, r) => {
  const s = S(), st = style(), W = 0.95, H = 3.0, wm = st.up ? s.brick : s.stone, gold = M('#d9b25a', null, 1, 0.3);
  box(g, W + 0.2, 0.5, W + 0.2, s.stone2, 0, 0.25, 0, 0.6); box(g, W, H, W, wm, 0, H / 2, 0, 0.9); box(g, W + 0.12, 0.08, W + 0.12, s.CREAM, 0, 2.0, 0); box(g, W + 0.16, 0.1, W + 0.16, s.CREAM, 0, H, 0);
  const cap = cyl(g, 0, 0.78, 0.9, s.roof.slate, 0, H + 0.5, 0, 4); cap.rotation.y = PI / 4; const cs = cyl(g, 0, 0.6, 0.7, s.SNOW, 0, H + 0.62, 0, 4); cs.rotation.y = PI / 4; cyl(g, 0.01, 0.01, 0.3, gold, 0, H + 1.05, 0, 4); sph(g, 0.04, gold, 0, H + 1.2, 0, 6);
  door(g, 0.28, 0.56, 0, W / 2 + 0.101, pick(DOORS, r)); win(g, 0.18, 0.36, 0, 1.3, W / 2 + 0.001, s.LEAD);
  const hands = []; [0, 1, 2, 3].forEach((k) => { const f = node(g); f.rotation.y = (k * PI) / 2; const fc = cyl(f, 0.33, 0.33, 0.03, M('#f6efe0', '#ffe9b8', 0.55, 0.4), 0, 2.5, W / 2 + 0.015, 24); fc.rotation.x = PI / 2; torus(f, 0.33, 0.025, gold, 0, 2.5, W / 2 + 0.03, 24).rotation.x = PI / 2;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; box(f, 0.018, i % 3 ? 0.035 : 0.06, 0.01, s.DARK, Math.sin(a) * 0.27, 2.5 + Math.cos(a) * 0.27, W / 2 + 0.035).rotation.z = -a; }
    box(f, 0.2, 0.3, 0.02, s.DARK, 0, 1.92, W / 2 + 0.005).isVisible = false;
    if (k === 0) { const hh = node(g, 0, 2.5, W / 2 + 0.045), mh = node(g, 0, 2.5, W / 2 + 0.055); hh.metadata = { keep: true }; mh.metadata = { keep: true }; box(hh, 0.03, 0.16, 0.008, s.DARK, 0, 0.07, 0); box(mh, 0.02, 0.25, 0.008, s.DARK, 0, 0.11, 0); hands.push(hh, mh); }
    else { const a = k * 1.3; box(f, 0.03, 0.16, 0.008, s.DARK, Math.sin(a) * 0.07, 2.5 + Math.cos(a) * 0.07, W / 2 + 0.045).rotation.z = -a; box(f, 0.02, 0.25, 0.008, s.DARK, 0, 2.61, W / 2 + 0.05); }
    box(f, 0.2, 0.26, 0.02, s.DARK, 0, 1.72, W / 2 - 0.005); [-0.25, 0.25].forEach((x) => lantern(f, x, 0.62, W / 2 + 0.16)); });
  g.metadata.tick = () => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60; hands[0].rotation.z = -(h / 12) * PI * 2; hands[1].rotation.z = -(m / 60) * PI * 2; };
  garland(g, [V(-W / 2, 0.75, W / 2 + 0.12), V(0, 0.66, W / 2 + 0.14), V(W / 2, 0.75, W / 2 + 0.12)], 5); pool(g, 0, 0.8, 2.6); return [];
};
civic('clocktower', 'Clock tower', '#d9b25a', { r: 1.0, foot: [1.25, 1.25], hit: [-0.7, 0.7, -0.7, 0.8], pop: 1, door: 0 }, [['bench', 0.9, 2, 2, 'front side'], ['planter', 0.8, 2, 2, 'door'], ['lanternPost', 0.6, 1, 2, 'side'], ['bush', 0.6, 1, 2, 'back side'], ['postbox', 0.5, 1, 1, 'front']], null, [V(0, 0.7, 0.8), V(0, 2.5, 0.7)]);
// village halt: a station house with a canopy, a platform behind it and a little steam engine waiting on the track
B.station = (g, r) => {
  const s = S(), st = style(), W = 2.4, D = 1.0, H = 1.0, bz = 0.85, wm = st.up ? s.brick : s.stucco, gr = M('#2c4a36', null, 1, 0.5), blk = M('#1e2226', null, 1, 0.4), red = M('#9e2a2a', null, 1, 0.4);
  const bd = node(g, 0, 0, bz); box(bd, W, H, D, wm, 0, H / 2, 0, 0.9); box(bd, W + 0.04, 0.12, D + 0.04, s.stone2, 0, 0.06, 0, 0.6); hip(bd, W + 0.5, D + 0.5, 0.5 * st.pitch, H, s.hip);
  door(bd, 0.3, 0.56, 0, D / 2 + 0.001, '#2c4a36'); wins(bd, [-0.85, -0.45, 0.45, 0.85], 0.52, D / 2 + 0.001, 0.22, 0.34); sign(bd, 'Village Halt', 0.9, 0.13, '#2c4a36', '#f1e3c2', 0, 0.9, D / 2 + 0.02);
  const sm = chim(bd, 0.7, 0, H + 0.75, s.brick, 2); sm.z += bz; const ck = cyl(bd, 0.12, 0.12, 0.05, s.CLOCK || M('#f6efe0'), -0.9, 1.0, D / 2 + 0.2, 14); ck.rotation.x = PI / 2; box(bd, 0.03, 0.03, 0.2, s.DARK, -0.9, 1.13, D / 2 + 0.1);
  // platform and canopy on the track side
  box(g, 4.4, 0.14, 0.75, s.stone2, 0, 0.07, -0.1, 0.6); box(g, 4.4, 0.02, 0.08, M('#f1ede4'), 0, 0.145, -0.42);
  [-1.6, -0.55, 0.55, 1.6].forEach((x) => { box(g, 0.05, 0.9, 0.05, gr, x, 0.58, -0.2); [-1, 1].forEach((sd) => { const b = box(g, 0.2, 0.025, 0.025, gr, x + sd * 0.07, 0.95, -0.2); b.rotation.z = sd * 0.7; }); });
  const cn = node(g, 0, 1.05, -0.05); cn.rotation.x = -0.12; box(cn, 3.7, 0.04, 0.85, s.roof.slate, 0, 0, 0, 0.7); box(cn, 3.66, 0.05, 0.8, s.SNOW, 0, 0.045, 0); for (let x = -1.8; x <= 1.81; x += 0.15) box(g, 0.05, 0.08, 0.01, M('#f1ede4'), x, 1.05, -0.47);
  bench(g, -1.2, 0.1); const tr = node(g, 1.3, 0.14, 0); box(tr, 0.3, 0.03, 0.18, M('#7a5636'), 0, 0.08, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cyl(tr, 0.03, 0.03, 0.02, s.DARK, a * 0.11, 0.03, b * 0.09, 8).rotation.x = PI / 2); box(tr, 0.2, 0.1, 0.14, M('#6b3a26'), -0.02, 0.15, 0); box(tr, 0.14, 0.08, 0.12, M('#2f4a5a'), 0.02, 0.24, 0); box(tr, 0.02, 0.22, 0.02, s.DARK, 0.15, 0.2, 0);
  folk(g, r, 0.9, -0.05, PI, 0.14); folk(g, r, -0.3, -0.1, PI + 0.4, 0.14); [-1.9, 1.9].forEach((x) => { cyl(g, 0.015, 0.015, 0.7, s.DARK, x, 0.49, -0.35, 5); sph(g, 0.05, s.LANTERN, x, 0.86, -0.35, 6); });
  // the track and the train
  const tz = -1.15; for (let x = -2.4; x <= 2.41; x += 0.2) box(g, 0.06, 0.025, 0.42, M('#4a3324'), x, 0.012, tz); [-0.13, 0.13].forEach((z) => box(g, 5.0, 0.03, 0.025, M('#8a8f96', null, 1, 0.3), 0, 0.04, tz + z));
  const en = node(g, -0.7, 0.055, tz); const bl = cyl(en, 0.13, 0.13, 0.5, blk, -0.05, 0.25, 0, 12); bl.rotation.z = PI / 2; box(en, 0.26, 0.34, 0.3, gr, 0.33, 0.3, 0); box(en, 0.32, 0.03, 0.34, blk, 0.33, 0.485, 0); snowTop(en, 0.3, 0.32, 0.33, 0.5, 0, 0.03); box(en, 0.14, 0.12, 0.31, glowM('#ffb060', 0.5), 0.36, 0.36, 0);
  cyl(en, 0.05, 0.035, 0.16, blk, -0.2, 0.45, 0, 8); cyl(en, 0.04, 0.04, 0.07, M('#d9b25a', null, 1, 0.3), 0, 0.41, 0, 8); box(en, 0.78, 0.06, 0.26, red, 0.08, 0.1, 0); const cw = cyl(en, 0, 0.12, 0.14, red, -0.36, 0.07, 0, 3); cw.rotation.z = PI / 2; cw.scaling.z = 1.4; sph(en, 0.035, glowM('#ffe2a0', 1.6), -0.31, 0.3, 0, 6);
  [-0.18, 0.02, 0.3].forEach((x, i) => [-1, 1].forEach((sd) => { const w = cyl(en, i < 2 ? 0.07 : 0.055, i < 2 ? 0.07 : 0.055, 0.025, red, x, i < 2 ? 0.07 : 0.055, sd * 0.14, 10); w.rotation.x = PI / 2; }));
  const cg = node(g, 0.75, 0.055, tz); box(cg, 0.9, 0.3, 0.3, red, 0, 0.27, 0); box(cg, 0.96, 0.03, 0.34, blk, 0, 0.435, 0); snowTop(cg, 0.94, 0.32, 0, 0.45, 0, 0.035); [-0.3, -0.1, 0.1, 0.3].forEach((x) => [-1, 1].forEach((sd) => box(cg, 0.12, 0.11, 0.01, glowM('#ffd98a', 0.9), x, 0.32, sd * 0.151))); [-0.3, 0.3].forEach((x) => [-1, 1].forEach((sd) => { const w = cyl(cg, 0.055, 0.055, 0.025, blk, x, 0.055, sd * 0.14, 10); w.rotation.x = PI / 2; })); box(g, 0.14, 0.03, 0.03, blk, 0.2, 0.16, tz);
  const sg = node(g, 2.2, 0, -0.75); cyl(sg, 0.02, 0.025, 1.1, M('#f1ede4'), 0, 0.55, 0, 6); const ar = box(sg, 0.34, 0.06, 0.015, red, 0.14, 1.0, 0.02); ar.rotation.z = -0.5; sph(sg, 0.03, glowM('#3ddc84', 1.6), 0, 0.86, 0.03, 5);
  pool(g, 0, 1.5, 3); pool(g, 0, -0.2, 3.4); return [sm, V(-0.9, 0.6, tz)];
};
civic('station', 'Train station', '#2c4a36', { r: 2.7, foot: [5.0, 3.2], hit: [-2.55, 2.55, -1.5, 1.7], flat: 1, pop: 4, door: 0 }, [['luggage', 0.9, 1, 2, 'front side'], ['bench', 0.7, 1, 1, 'front'], ['postbox', 0.7, 1, 1, 'front'], ['newsstand', 0.6, 1, 1, 'front side'], ['lanternPost', 0.7, 1, 2, 'front'], ['handcart', 0.5, 1, 1, 'side'], ['signpost', 0.5, 1, 1, 'front']], null, [V(0, 0.7, 1.7), V(0, 0.9, -0.2)]);
// market hall: an open timber hall on stone pillars with stalls and lanterns underneath
B.markethall = (g, r) => {
  const s = S(), st = style(), W = 2.6, D = 1.7, H = 1.05;
  box(g, W + 0.3, 0.08, D + 0.3, s.stone2, 0, 0.04, 0, 0.6);
  for (let i = 0; i < 4; i++) [-1, 1].forEach((sd) => { const x = -W / 2 + 0.1 + (i * (W - 0.2)) / 3, z = sd * (D / 2 - 0.1); box(g, 0.16, 0.5, 0.16, s.stone, x, 0.33, z, 0.9); box(g, 0.1, H - 0.55, 0.1, s.WOOD, x, 0.58 + (H - 0.55) / 2, z); if (i < 3) [-1, 1].forEach((e) => { const b = box(g, 0.28, 0.04, 0.05, s.WOOD, x + (e > 0 ? 0.12 : (W - 0.2) / 3 - 0.12), H - 0.12, z); b.rotation.z = e * 0.75; }); });
  box(g, W, 0.08, D, s.WOOD, 0, H + 0.02, 0); roofX(g, W, D, 0.75 * st.pitch, H + 0.05, s.roof.brown, s.gable || s.stucco, r);
  const cu = node(g, 0, H + 0.75 * st.pitch + 0.05, 0); box(cu, 0.3, 0.22, 0.3, s.WOOD, 0, 0.11, 0); const cp = cyl(cu, 0, 0.28, 0.25, s.roof.brown, 0, 0.34, 0, 4); cp.rotation.y = PI / 4; const cs = cyl(cu, 0, 0.22, 0.2, s.SNOW, 0, 0.39, 0, 4); cs.rotation.y = PI / 4;
  [-0.85, 0, 0.85].forEach((x, i) => { cyl(g, 0.004, 0.004, 0.25, s.DARK, x, H - 0.12, 0, 3); lantern(g, x, H - 0.3, 0); const t = node(g, x, 0.08, -0.2 + (i % 2) * 0.4); box(t, 0.55, 0.03, 0.3, M('#7a5636'), 0, 0.22, 0); [-0.24, 0.24].forEach((a) => box(t, 0.03, 0.22, 0.26, M('#6b4a2e'), a, 0.11, 0)); box(t, 0.57, 0.1, 0.01, M(pick(['#c8323c', '#2d6b4a', '#d9b25a', '#3f6e8c'], r)), 0, 0.18, 0.155);
    for (let k = 0; k < 6; k++) { const c = M(pick(['#c8323c', '#7cb342', '#ff9a45', '#c8893a', '#e8c860', '#f1ede4'], r)); if (i === 1) cyl(t, 0.035, 0.035, 0.04, c, -0.2 + k * 0.08, 0.255, (k % 2) * 0.1 - 0.05, 8); else sph(t, 0.03, c, -0.2 + k * 0.08, 0.26, (k % 2) * 0.1 - 0.05, 5); } });
  folk(g, r, -0.85, -0.5, 0, 0.08); folk(g, r, 0.85, -0.5, 0, 0.08); folk(g, r, 0.1, 0.5, PI, 0.08); folk(g, r, -0.5, 0.45, PI - 0.4, 0.08);
  garland(g, [V(-W / 2, H - 0.05, D / 2 + 0.06), V(-W / 6, H - 0.2, D / 2 + 0.08), V(W / 6, H - 0.2, D / 2 + 0.08), V(W / 2, H - 0.05, D / 2 + 0.06)], 11); pool(g, 0, 0, 3.6); return [];
};
civic('markethall', 'Market hall', '#7a5636', { r: 1.9, foot: [3.0, 2.1], hit: [-1.55, 1.55, -1.1, 1.1], flat: 1, pop: 4, door: 0 }, [['barrel', 0.8, 1, 2, 'side', ['sack', 'crates']], ['crates', 0.8, 1, 2, 'side back', ['sack']], ['handcart', 0.7, 1, 1, 'side front'], ['customer', 0.8, 1, 2, 'front'], ['bench', 0.5, 1, 1, 'front side'], ['barrelfire', 0.5, 1, 1, 'front side']], null, [V(0, 0.8, 0), V(0, 0.6, 1.1)], 1);
// bakehouse: a big bread oven with its own chimney, racks of loaves and a queue at the hatch
B.bakehouse = (g, r) => {
  const s = S(), st = style(), W = 1.5, D = 1.2, H = 1.0, wm = st.up ? s.brick : s.stucco, bx = -0.25;
  const bd = node(g, bx, 0, 0); box(bd, W, H, D, wm, 0, H / 2, 0, 0.9); box(bd, W + 0.04, 0.12, D + 0.04, s.stone2, 0, 0.06, 0, 0.6); gable(bd, { w: W, d: D, h: 0.65 * st.pitch, y: H, roof: s.roof.brown, gm: wm, gs: 0.9, r });
  door(bd, 0.26, 0.5, -0.4, D / 2 + 0.001, '#6b4a2e'); box(bd, 0.6, 0.32, 0.02, s.WIN, 0.25, 0.55, D / 2 + 0.005); box(bd, 0.7, 0.04, 0.16, M('#7a5636'), 0.25, 0.37, D / 2 + 0.08); for (let i = 0; i < 4; i++) sph(bd, 0.04, M('#c8893a', null, 1, 0.7), 0.04 + i * 0.14, 0.41, D / 2 + 0.08, 6).scaling.set(1.4, 0.7, 0.9);
  const aw = node(bd, 0.25, 0.8, D / 2 + 0.16); aw.rotation.x = 0.4; box(aw, 0.8, 0.02, 0.36, M('#7a4a2a'), 0, 0, 0); box(aw, 0.78, 0.03, 0.34, s.SNOW, 0, 0.025, 0); sign(bd, 'Bakehouse', 0.6, 0.11, '#6b4a2e', '#f1e3c2', 0, 1.0 + 0.2, D / 2 + 0.01); win(bd, 0.16, 0.2, 0, H + 0.36, D / 2 + 0.003);
  const ox = 0.95; sph(g, 0.42, s.brick, ox, 0.3, -0.1, 10, { slice: 0.5 }).scaling.set(1, 1.5, 1.1); box(g, 0.8, 0.3, 0.9, s.stone2, ox, 0.15, -0.1, 0.6); box(g, 0.24, 0.16, 0.03, glowM('#ff7a20', 2), ox, 0.42, 0.37); box(g, 0.3, 0.03, 0.05, s.stone2, ox, 0.52, 0.37); sph(g, 0.36, s.SNOW, ox, 0.72, -0.14, 8).scaling.set(1, 0.3, 1);
  box(g, 0.26, 2.0, 0.26, s.brick, ox, 1.0, -0.45, 0.5); box(g, 0.3, 0.05, 0.3, s.SNOW, ox, 2.02, -0.45);
  const rk = node(g, ox - 0.05, 0, 0.75); [-0.2, 0.2].forEach((x) => box(rk, 0.025, 0.5, 0.2, M('#6b4a2e'), x, 0.25, 0)); [0.14, 0.28, 0.42].forEach((y) => { box(rk, 0.42, 0.015, 0.2, M('#7a5636'), 0, y, 0); for (let i = 0; i < 4; i++) sph(rk, 0.035, M(pick(['#c8893a', '#b87a30', '#d9a050'], r), null, 1, 0.7), -0.15 + i * 0.1, y + 0.03, 0, 6).scaling.set(1.2, 0.7, 1.6); });
  [0, 1, 2].forEach((i) => folk(g, r, bx + 0.25 + (i ? 0.12 : 0), 0.95 + i * 0.26, PI + (r() - 0.5) * 0.4));
  pool(g, 0.2, 0.9, 2.6); return [V(ox, 2.15, -0.45)];
};
civic('bakehouse', 'Bakehouse', '#c8893a', { r: 1.5, foot: [2.4, 1.4], hit: [-1.1, 1.45, -0.75, 1.1], pop: 3, door: -0.65, deco: 'shop' }, [['flour', 0.9, 1, 2, 'side back', ['sack']], ['bistro', 0.7, 1, 1, 'front side', ['sign']], ['handcart', 0.6, 1, 1, 'front side'], ['woodpile', 0.8, 1, 1, 'back side'], ['bicycle', 0.5, 1, 1, 'side front'], ['cat', 0.5, 1, 1, 'front']], null, [V(0, 0.6, 1), V(0.95, 0.5, 0.6)]);
// brewery: tall brick brewhouse with a copper chimney, a hoist door and a dray loaded with barrels
B.brewery = (g, r) => {
  const s = S(), st = style(), W = 2.0, D = 1.4, H = 1.7, cop = M('#b86a3e', null, 1, 0.3), z = D / 2 + 0.001;
  box(g, W, H, D, s.brick, 0, H / 2, 0, 0.9); box(g, W + 0.04, 0.14, D + 0.04, s.stone2, 0, 0.07, 0, 0.6); roofX(g, W, D, 0.6 * st.pitch, H, s.roof.slate, s.brick, r);
  box(g, 0.7, 0.72, 0.03, M('#4a3324', null, 1, 0.9), -0.4, 0.36, z + 0.01); box(g, 0.02, 0.72, 0.035, s.DARK, -0.4, 0.36, z + 0.012); box(g, 0.8, 0.06, 0.06, s.stone2, -0.4, 0.76, z + 0.02); wins(g, [0.35, 0.75], 0.5, z, 0.22, 0.32, s.LEAD); wins(g, [-0.7, 0.7], 1.25, z, 0.22, 0.3, s.LEAD);
  box(g, 0.3, 0.4, 0.02, M('#4a3324'), 0, 1.24, z + 0.005); box(g, 0.05, 0.05, 0.5, s.WOOD, 0, 1.58, D / 2 + 0.22); cyl(g, 0.004, 0.004, 0.5, s.DARK, 0, 1.32, D / 2 + 0.42, 3); const hb = cyl(g, 0.08, 0.08, 0.16, M('#7a5636'), 0, 1.02, D / 2 + 0.42, 10); hb.rotation.z = PI / 2;
  sign(g, pick(['Old Bell Brewery', 'Cider House', 'Holly Brewery', 'Winter Ales'], r), 1.1, 0.13, '#2b3d2f', '#e3c98a', 0, 0.98, z + 0.02);
  cyl(g, 0.11, 0.15, 2.5, cop, 0.75, 1.9, -0.45, 12); cyl(g, 0.13, 0.13, 0.05, s.DARK, 0.75, 3.12, -0.45, 12); torus(g, 0.14, 0.015, s.DARK, 0.75, 2.4, -0.45, 12); cyl(g, 0.3, 0.3, 0.5, cop, -0.7, H + 0.35, -0.2, 12); sph(g, 0.3, cop, -0.7, H + 0.6, -0.2, 10).scaling.y = 0.6; sph(g, 0.24, s.SNOW, -0.7, H + 0.74, -0.2, 8).scaling.y = 0.35;
  const dz = D / 2 + 0.75, dr = node(g, 0.35, 0, dz); box(dr, 0.6, 0.03, 0.28, M('#7a5636'), 0, 0.17, 0); [-0.2, 0.2].forEach((x) => [-1, 1].forEach((sd) => { const wh = torus(dr, 0.09, 0.014, s.DARK, x, 0.09, sd * 0.16, 12); wh.rotation.x = PI / 2; })); for (let i = 0; i < 5; i++) { const b = cyl(dr, 0.07, 0.07, 0.17, M(i % 2 ? '#7a5636' : '#6b4a2e'), -0.19 + (i % 3) * 0.19 + (i > 2 ? 0.095 : 0), i > 2 ? 0.37 : 0.255, 0, 10); b.rotation.x = PI / 2; } box(dr, 0.3, 0.015, 0.015, M('#7a5636'), 0.45, 0.17, 0.08); box(dr, 0.3, 0.015, 0.015, M('#7a5636'), 0.45, 0.17, -0.08);
  horse(g, 0.35 + 0.62, dz, PI / 2, pick(['#3a2a20', '#6b4a2e', '#d9d2c2'], r), 1.05);
  pool(g, 0, 1.1, 3); return [V(0.75, 3.25, -0.45)];
};
civic('brewery', 'Brewery', '#b86a3e', { r: 1.8, foot: [2.2, 1.6], hit: [-1.1, 1.5, -0.8, 1.75], pop: 3, door: -0.4, deco: 'shop' }, [['barrel', 0.95, 2, 3, 'side front', ['barrel', 'crates']], ['sack', 0.7, 1, 2, 'side'], ['trough', 0.6, 1, 1, 'front side'], ['woodpile', 0.6, 1, 1, 'back'], ['sign', 0.5, 1, 1, 'front'], ['bench', 0.4, 1, 1, 'front']], { rows: [[0.5, -0.7, 2.0, 0.22, 0.32], [1.25, -0.7, 2.0, 0.22, 0.3]], lead: 1 }, [V(-0.4, 0.6, 1.1)]);
// fire station: two red doors, a bell tower with a ladder, and the hand-pumped engine out front
B.firehouse = (g, r) => {
  const s = S(), st = style(), W = 1.9, D = 1.3, H = 1.25, red = M('#b5202a', null, 1, 0.45), brass = M('#d9b25a', null, 1, 0.3), z = D / 2 + 0.001;
  box(g, W, H, D, s.brick, 0, H / 2, 0, 0.9); box(g, W + 0.04, 0.12, D + 0.04, s.stone2, 0, 0.06, 0, 0.6); box(g, W + 0.1, 0.08, D + 0.1, s.CREAM, 0, H + 0.03, 0); hip(g, W + 0.14, D + 0.14, 0.45 * st.pitch, H + 0.06, s.hip2);
  [-0.42, 0.42].forEach((x) => { box(g, 0.62, 0.72, 0.03, red, x, 0.36, z + 0.01); const ar = cyl(g, 0.31, 0.31, 0.03, red, x, 0.72, z + 0.01, 16, { arc: 0.5 }); ar.rotation.x = PI / 2; ar.rotation.y = -PI / 2; box(g, 0.015, 0.72, 0.035, s.DARK, x, 0.36, z + 0.012); [-0.15, 0.15].forEach((a) => box(g, 0.14, 0.14, 0.035, glowM('#ffd98a', 0.8), x + a, 0.56, z + 0.012)); });
  sign(g, 'Fire Brigade', 0.9, 0.12, '#f1ede4', '#8a1a20', 0, 1.14, z + 0.02);
  const tw = node(g, 0.6, 0, -0.3); box(tw, 0.5, 2.3, 0.5, s.brick, 0, 1.15, 0, 0.9); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(tw, 0.06, 0.4, 0.06, s.CREAM, a * 0.2, 2.5, b * 0.2)); const tc = cyl(tw, 0, 0.42, 0.4, s.roof.red, 0, 2.9, 0, 4); tc.rotation.y = PI / 4; const ts = cyl(tw, 0, 0.32, 0.3, s.SNOW, 0, 2.96, 0, 4); ts.rotation.y = PI / 4; cyl(tw, 0.06, 0.12, 0.16, brass, 0, 2.5, 0, 10); win(tw, 0.16, 0.24, 0, 1.6, 0.251, s.LEAD);
  const ld = node(g, -W / 2 - 0.04, 0.5, 0); [-0.08, 0.08].forEach((y) => box(ld, 0.02, 0.025, 1.0, M('#c9a26a'), 0, y, 0)); for (let i = 0; i < 9; i++) box(ld, 0.02, 0.16, 0.02, M('#c9a26a'), 0, 0, -0.44 + i * 0.11);
  const en = node(g, 0.1, 0, D / 2 + 0.7); en.rotation.y = 0.3; box(en, 0.5, 0.14, 0.24, red, 0, 0.2, 0); cyl(en, 0.08, 0.09, 0.2, brass, -0.05, 0.36, 0, 10); sph(en, 0.08, brass, -0.05, 0.46, 0, 8).scaling.y = 0.6; const lv = box(en, 0.6, 0.02, 0.02, s.DARK, 0, 0.42, 0); lv.rotation.z = 0.15; [-0.17, 0.17].forEach((x) => [-1, 1].forEach((sd) => { const wh = torus(en, 0.1, 0.014, red, x, 0.1, sd * 0.15, 12); wh.rotation.x = PI / 2; })); torus(en, 0.07, 0.025, M('#a88b62'), 0.2, 0.3, 0, 10); cyl(en, 0.04, 0.035, 0.07, M('#8a8f96', null, 1, 0.3), 0.3, 0.05, 0.25, 8);
  [-1, 1].forEach((sd) => lantern(g, sd * 0.9, 0.9, z + 0.08)); pool(g, 0, 1, 2.8); return [];
};
civic('firehouse', 'Fire station', '#b5202a', { r: 1.6, foot: [2.1, 1.5], hit: [-1.15, 1.1, -0.8, 1.6], pop: 2, door: 0 }, [['barrel', 0.8, 1, 2, 'side', ['sack']], ['bench', 0.6, 1, 1, 'front side'], ['snowman', 0.5, 1, 1, 'front side'], ['pump', 0.7, 1, 1, 'side front'], ['lanternPost', 0.5, 1, 1, 'front']], { rows: [[0.5, -0.65, 1.9, 0.24, 0.34]], nodoor: 0 }, [V(0, 0.6, 1.1)]);
// library: steps, four columns and a pediment, a lamp on each side
B.library = (g, r) => {
  const s = S(), st = style(), W = 2.2, D = 1.4, H = 1.45, wm = st.up ? s.stone : s.stucco, z = D / 2;
  box(g, W, H, D, wm, 0, H / 2 + 0.15, 0, 0.9); box(g, W + 0.1, 0.16, D + 0.1, s.stone2, 0, 0.08, 0, 0.6); box(g, W + 0.12, 0.1, D + 0.12, s.CREAM, 0, H + 0.2, 0); hip(g, W + 0.16, D + 0.16, 0.4 * st.pitch, H + 0.24, s.hip);
  [0.36, 0.27, 0.18].forEach((d, i) => box(g, 1.5 - i * 0.12, 0.055, d, s.stone2, 0, 0.03 + i * 0.055, z + d / 2, 0.6));
  [-0.62, -0.22, 0.22, 0.62].forEach((x) => { cyl(g, 0.055, 0.065, 1.2, s.CREAM, x, 0.77, z + 0.22, 10); box(g, 0.16, 0.05, 0.16, s.CREAM, x, 1.39, z + 0.22); box(g, 0.16, 0.05, 0.16, s.CREAM, x, 0.19, z + 0.22); });
  const pd = node(g, 0, 0, z - 0.2); gable(pd, { w: 1.56, d: 0.95, h: 0.38, y: 1.42, roof: s.roof.slate, gm: s.CREAM, gs: 0.9, ov: 0.04, r, trim: s.CREAM });
  const dn = node(g, 0, 0.16, 0); door(dn, 0.34, 0.66, 0, z + 0.001, '#3a2618'); wins(dn, [-0.85, 0.85], 0.55, z + 0.001, 0.26, 0.5, s.LEAD); wins(dn, [-0.5, 0.5], 0.55, z + 0.001, 0.16, 0.44, s.LEAD);
  sign(g, 'Library', 0.6, 0.1, '#e8dcc0', '#2b2420', 0, 1.33, z + 0.24); [-1, 1].forEach((sd) => { box(g, 0.14, 0.3, 0.14, s.stone2, sd * 0.9, 0.15, z + 0.3, 0.6); cyl(g, 0.012, 0.012, 0.3, s.DARK, sd * 0.9, 0.45, z + 0.3, 5); sph(g, 0.06, s.LANTERN, sd * 0.9, 0.64, z + 0.3, 7); });
  wins(g, [-0.35, 0.35], 0.7, W / 2 + 0.001, 0.24, 0.5, s.LEAD, PI / 2); wins(g, [-0.35, 0.35], 0.7, -W / 2 - 0.001, 0.24, 0.5, s.LEAD, -PI / 2); wreath(g, 0, 0.62, z + 0.03);
  pool(g, 0, 1.2, 3); return [chim(g, -0.8, -0.3, H + 0.85, wm === s.stone ? s.stone2 : s.brick, 2)];
};
civic('library', 'Library', '#e8dcc0', { r: 1.7, foot: [2.4, 1.6], hit: [-1.2, 1.2, -0.8, 1.2], pop: 3, door: 0 }, [['bookcart', 0.9, 1, 1, 'front side'], ['bench', 0.8, 1, 2, 'front side'], ['bicycle', 0.6, 1, 1, 'side front'], ['planter', 0.6, 2, 2, 'front'], ['bush', 0.8, 2, 3, 'side back'], ['cat', 0.4, 1, 1, 'front']], { rows: [[0.7, -0.7, 2.2, 0.24, 0.5]], n: 4, lead: 1, nodoor: 1 }, [V(0, 0.7, 1.2)]);
// theatre: a showy front with a lit marquee, posters and a ticket booth
B.theatre = (g, r) => {
  const s = S(), st = style(), W = 2.0, D = 1.6, H = 1.6, wm = st.up ? s.stucco : s.brick, z = D / 2 + 0.001, red = M('#8a1a2a', null, 1, 0.5), gold = M('#d9b25a', null, 1, 0.3);
  box(g, W, H, D, wm, 0, H / 2, 0, 0.9); box(g, W + 0.04, 0.12, D + 0.04, s.stone2, 0, 0.06, 0, 0.6); box(g, W + 0.08, 0.3, 0.14, s.CREAM, 0, H + 0.1, D / 2 - 0.03); box(g, 0.9, 0.24, 0.14, s.CREAM, 0, H + 0.36, D / 2 - 0.03); snowTop(g, 0.92, 0.16, 0, H + 0.48, D / 2 - 0.03, 0.05); [-1, 1].forEach((sd) => snowTop(g, 0.56, 0.16, sd * 0.73, H + 0.25, D / 2 - 0.03, 0.05)); snowTop(g, W, D - 0.2, 0, H, -0.1, 0.08);
  const mq = node(g, 0, 0.92, D / 2 + 0.22); box(mq, 1.4, 0.2, 0.44, red, 0, 0, 0); sign(mq, pick(['A Christmas Carol', 'The Nutcracker', 'Pantomime Tonight', 'Winter Revue'], r), 1.3, 0.15, '#f6efe0', '#8a1a2a', 0, 0, 0.225); snowTop(mq, 1.42, 0.46, 0, 0.1, 0, 0.05);
  for (let i = 0; i < 12; i++) sph(mq, 0.022, S().BULB[i % 2 ? 1 : 3] || gold, -0.66 + i * 0.12, -0.11, 0.21, 4); for (let i = 0; i < 4; i++) [-1, 1].forEach((sd) => sph(mq, 0.022, S().BULB[1], sd * 0.71, -0.11, 0.18 - i * 0.11, 4));
  [-0.28, 0.28].forEach((x) => { box(g, 0.3, 0.6, 0.03, red, x, 0.3, z + 0.01); box(g, 0.2, 0.2, 0.035, glowM('#ffd98a', 0.7), x, 0.42, z + 0.012); sph(g, 0.02, gold, x - Math.sign(x) * 0.1, 0.3, z + 0.04, 4); });
  [-0.78, 0.78].forEach((x, i) => { box(g, 0.3, 0.44, 0.02, gold, x, 0.6, z + 0.005); box(g, 0.25, 0.39, 0.022, M(['#23324d', '#2d6b4a'][i]), x, 0.6, z + 0.008); box(g, 0.16, 0.1, 0.024, M('#f6efe0'), x, 0.7, z + 0.009); sph(g, 0.05, M(['#c8323c', '#d9b25a'][i]), x, 0.53, z + 0.01, 6).scaling.z = 0.2; });
  wins(g, [-0.6, 0, 0.6], 1.3, z, 0.24, 0.3, s.LEAD); sign(g, 'Theatre Royal', 0.8, 0.12, '#e8dcc0', '#8a1a2a', 0, H + 0.36, D / 2 + 0.045);
  const bk = node(g, -1.0, 0, D / 2 + 0.55); box(bk, 0.3, 0.5, 0.3, red, 0, 0.25, 0); box(bk, 0.2, 0.16, 0.01, glowM('#ffd98a', 0.9), 0, 0.36, 0.151); const br = cyl(bk, 0, 0.26, 0.16, gold, 0, 0.58, 0, 4); br.rotation.y = PI / 4; sph(bk, 0.12, s.SNOW, 0, 0.6, 0, 6).scaling.y = 0.4; sign(bk, 'Tickets', 0.24, 0.05, '#f6efe0', '#8a1a2a', 0, 0.47, 0.152);
  [0, 1, 2].forEach((i) => folk(g, r, -1.0 + 0.05 * i, D / 2 + 0.85 + i * 0.25, PI + (r() - 0.5) * 0.5)); pool(g, 0, 1.2, 3.2); return [];
};
civic('theatre', 'Theatre', '#8a1a2a', { r: 1.7, foot: [2.2, 1.8], hit: [-1.25, 1.1, -0.9, 1.6], pop: 4, door: 0 }, [['planter', 0.8, 2, 2, 'door'], ['lanternPost', 0.8, 1, 2, 'front'], ['carriage', 0.6, 1, 1, 'front side'], ['notice', 0.7, 1, 1, 'front side'], ['bench', 0.5, 1, 1, 'side front'], ['customer', 0.7, 1, 2, 'front']], { rows: [[0.5, -0.8, 2.0, 0.22, 0.3], [1.2, -0.8, 2.0, 0.22, 0.3]] }, [V(0, 0.7, 1.3), V(-1, 0.5, 1.5)]);
// toy workshop: a bright striped workshop where parcels roll out to a waiting sleigh
B.toyworks = (g, r) => {
  const s = S(), st = style(), W = 2.0, D = 1.4, H = 1.1, wm = M(pick(['#b5302c', '#2d6b4a', '#3f6e8c'], r), null, 1, 0.85), wh = M('#f6efe6', null, 1, 0.6), z = D / 2 + 0.001;
  box(g, W, H, D, wm, 0, H / 2, 0, 0.9); box(g, W + 0.04, 0.12, D + 0.04, s.stone2, 0, 0.06, 0, 0.6); for (let i = 0; i < 9; i++) if (i % 2) box(g, W / 9, H - 0.12, 0.01, wh, -W / 2 + (W / 9) * (i + 0.5), H / 2 + 0.06, D / 2 + 0.003);
  gable(g, { w: W, d: D, h: 0.8 * st.pitch, y: H, roof: s.roof.red, gm: wm, gs: 0.9, r, trim: wh });
  box(g, 1.0, 0.5, 0.02, s.WIN, 0.35, 0.58, z + 0.005); box(g, 1.08, 0.04, 0.05, wh, 0.35, 0.85, z + 0.01); box(g, 1.08, 0.04, 0.08, wh, 0.35, 0.31, z + 0.02); [0.02, 0.35, 0.68].forEach((x) => box(g, 0.025, 0.5, 0.03, wh, x, 0.58, z + 0.01));
  for (let i = 0; i < 5; i++) { const x = -0.05 + i * 0.2; if (i % 2) { cyl(g, 0.03, 0.035, 0.14, M('#c8323c'), x, 0.42, z + 0.03, 6); sph(g, 0.03, M('#f1c9a5'), x, 0.52, z + 0.03, 5); } else sph(g, 0.045, M(pick(['#d9b25a', '#3f6e8c', '#7cb342'], r)), x, 0.4, z + 0.03, 6); }
  door(g, 0.28, 0.54, -0.6, z, '#2c4a36'); wreath(g, -0.6, 0.42, z + 0.03); starMesh(node(g, 0, H + 0.42, D / 2 + 0.03), 0.13, 0.055, 0.02, glowM('#ffd98a', 1.4)); sign(g, "Toymaker's Workshop", 1.2, 0.12, '#f6efe6', '#8a1a20', 0, H - 0.07, z + 0.02);
  garland(g, [V(-W / 2, H - 0.2, z + 0.06), V(-0.35, H - 0.34, z + 0.08), V(0.35, H - 0.34, z + 0.08), V(W / 2, H - 0.2, z + 0.06)], 11);
  const cx = W / 2; box(g, 0.3, 0.3, 0.02, s.DARK, cx + 0.001, 0.42, 0.1).rotation.y = PI / 2; const cv = node(g, cx + 0.5, 0.2, 0.1); cv.rotation.z = -0.2; box(cv, 1.0, 0.03, 0.24, M('#5a5f66', null, 1, 0.4), 0, 0, 0); for (let i = 0; i < 6; i++) cyl(cv, 0.02, 0.02, 0.26, s.DARK, -0.45 + i * 0.18, -0.02, 0, 6).rotation.x = PI / 2; for (let i = 0; i < 4; i++) { const w = 0.1 + r() * 0.05; box(cv, w, w * 0.8, w, M(pick(['#c8323c', '#2d6b4a', '#d9b25a', '#3f6e8c', '#f1ede4'], r)), -0.36 + i * 0.25, 0.015 + w * 0.4, (r() - 0.5) * 0.06).rotation.y = r(); } [-0.3, 0.35].forEach((x) => box(g, 0.03, 0.2, 0.2, s.DARK, cx + 0.5 + x, 0.1, 0.1));
  const sl = node(g, cx + 1.3, 0, 0.15); sl.rotation.y = -0.3; box(sl, 0.5, 0.12, 0.26, M('#8a1a20', null, 1, 0.4), 0, 0.14, 0); box(sl, 0.06, 0.22, 0.26, M('#8a1a20', null, 1, 0.4), -0.25, 0.22, 0); [-1, 1].forEach((sd) => { box(sl, 0.66, 0.015, 0.02, M('#d9b25a', null, 1, 0.3), 0.02, 0.02, sd * 0.12); }); sph(sl, 0.14, M('#a88b62'), -0.05, 0.3, 0, 7).scaling.y = 0.9; for (let i = 0; i < 3; i++) box(sl, 0.09, 0.08, 0.09, M(pick(['#c8323c', '#2d6b4a', '#d9b25a'], r)), 0.12, 0.24 + i * 0.01, -0.07 + i * 0.07);
  folk(g, r, cx + 0.95, 0.45, -2.2); pool(g, 0.3, 1, 3); return [chim(g, -0.6, -0.2, H + 0.8 * st.pitch + 0.2, s.brick, 2)];
};
civic('toyworks', 'Toy workshop', '#b5302c', { r: 2.0, foot: [2.2, 1.6], hit: [-1.15, 2.7, -0.85, 1.0], pop: 3, door: -0.6, deco: 'shop' }, [['nutcracker', 0.9, 2, 2, 'door'], ['presents', 0.9, 1, 2, 'front', ['presents']], ['rockinghorse', 0.7, 1, 1, 'front'], ['wagon', 0.6, 1, 1, 'front'], ['reindeer', 0.7, 1, 2, 'front'], ['potTree', 0.6, 1, 2, 'front']], { rows: [[0.55, -0.7, 2.0, 0.26, 0.34]], gable: [1.2, 0.2] }, [V(0.3, 0.6, 1.1)], 0);
// lighthouse: for a hilltop or a rise by the water, with a lamp that sweeps round
B.lighthouse = (g, r) => {
  const s = S(), H = 3.2, wh = M('#f1ede4', null, 1, 0.7), red = M('#b5302c', null, 1, 0.6);
  cyl(g, 0.75, 0.8, 0.3, s.stone2, 0, 0.15, 0, 12); for (let i = 0; i < 4; i++) { const y0 = 0.3 + (i * (H - 0.3)) / 4, r0 = 0.62 - i * 0.065; cyl(g, r0 - 0.065, r0, (H - 0.3) / 4, i % 2 ? red : wh, 0, y0 + (H - 0.3) / 8, 0, 14); }
  cyl(g, 0.5, 0.5, 0.06, s.DARK, 0, H + 0.03, 0, 14); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; box(g, 0.02, 0.2, 0.02, s.DARK, Math.cos(a) * 0.48, H + 0.16, Math.sin(a) * 0.48); } torus(g, 0.48, 0.012, s.DARK, 0, H + 0.26, 0, 20);
  cyl(g, 0.27, 0.27, 0.4, M('#ffe9b0', '#ffd98a', 0.9, 0.3), 0, H + 0.26, 0, 10); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; box(g, 0.025, 0.4, 0.025, s.DARK, Math.cos(a) * 0.275, H + 0.26, Math.sin(a) * 0.275); }
  cyl(g, 0, 0.36, 0.3, red, 0, H + 0.61, 0, 10); cyl(g, 0, 0.26, 0.22, s.SNOW, 0, H + 0.66, 0, 10); sph(g, 0.04, s.DARK, 0, H + 0.78, 0, 6);
  const bm = node(g, 0, H + 0.26, 0); bm.metadata = { keep: true }; const bmat = M('#fff2c8', '#ffe2a0', 1.6, 0.3); bmat.alpha = 0.07; bmat.backFaceCulling = false; [1, -1].forEach((sd) => { const c = cyl(bm, sd > 0 ? 0.04 : 0.24, sd > 0 ? 0.24 : 0.04, 1.7, bmat, sd * 1.1, 0, 0, 8, { cap: Mesh.NO_CAP }); c.rotation.z = PI / 2; c.isPickable = false; K.glow && K.glow.addExcludedMesh(c); });
  g.metadata.tick = (t) => { bm.rotation.y = t * 0.5; };
  door(g, 0.26, 0.52, 0, 0.615, '#b5302c'); win(g, 0.14, 0.2, 0, 1.4, 0.5); win(g, 0.12, 0.18, 0, 2.3, 0.4);
  const ct = node(g, -0.95, 0, 0.1); box(ct, 0.8, 0.6, 0.8, wh, 0, 0.3, 0, 0.9); gable(ct, { w: 0.8, d: 0.8, h: 0.35, y: 0.6, roof: s.roof.red, gm: wh, gs: 0.9, ov: 0.08, r }); door(ct, 0.2, 0.42, -0.15, 0.401, '#23324d'); win(ct, 0.18, 0.2, 0.18, 0.36, 0.401);
  pool(g, 0, 0.8, 2.4); return [];
};
civic('lighthouse', 'Lighthouse', '#f1ede4', { r: 1.5, foot: [2.6, 1.7], hit: [-1.45, 0.85, -0.85, 0.9], pop: 1, door: 0 }, [['rocks', 0.9, 2, 4, 'side back front'], ['barrel', 0.6, 1, 2, 'side', ['crates']], ['woodpile', 0.6, 1, 1, 'back'], ['lanternPost', 0.5, 1, 1, 'front'], ['bench', 0.5, 1, 1, 'front side']], null, [V(0, 0.6, 0.9)], 0);
// watermill: a stone mill with a turning wheel and a frozen millpond
B.watermill = (g, r) => {
  const s = S(), st = style(), W = 1.4, D = 1.3, H = 1.3, wd = M('#5a3d26', null, 1, 0.9);
  box(g, W, H, D, s.stone, 0, H / 2, 0, 0.9); gable(g, { w: W, d: D, h: 0.75 * st.pitch, y: H, roof: s.roof.brown, gm: s.gable || s.stone, r });
  door(g, 0.28, 0.52, -0.25, D / 2 + 0.001, '#5a3a26'); win(g, 0.22, 0.26, 0.3, 0.55, D / 2 + 0.001); win(g, 0.2, 0.22, 0, H + 0.26, D / 2 + 0.003); win(g, 0.22, 0.26, -W / 2 - 0.001, 0.6, 0, undefined, -PI / 2);
  const wx = W / 2 + 0.22, ax = node(g, wx, 0.62, 0.05); ax.metadata = { keep: true }; const wn = node(ax); [-1, 1].forEach((sd) => { torus(wn, 0.6, 0.03, wd, sd * 0.11, 0, 0, 20).rotation.z = PI / 2; for (let i = 0; i < 4; i++) { const sp = box(wn, 0.03, 1.2, 0.04, wd, sd * 0.11, 0, 0); sp.rotation.x = (i * PI) / 4; } });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, pd = box(wn, 0.26, 0.16, 0.025, wd, 0, Math.cos(a) * 0.56, Math.sin(a) * 0.56); pd.rotation.x = a; if (Math.cos(a) > 0.5) box(wn, 0.26, 0.03, 0.12, s.SNOW, 0, Math.cos(a) * 0.62, Math.sin(a) * 0.62).rotation.x = a; }
  fuse(wn); cyl(g, 0.04, 0.04, 0.4, s.DARK, wx - 0.08, 0.62, 0.05, 8).rotation.z = PI / 2; g.metadata.tick = (t) => { wn.rotation.x = t * 0.35; };
  box(g, 0.5, 0.5, 0.2, s.stone, wx + 0.02, 0.25, -0.62, 0.9); const fl = box(g, 0.24, 0.05, 0.9, wd, wx, 1.26, -0.5); fl.rotation.x = -0.06; [-1, 1].forEach((sd) => box(g, 0.02, 0.1, 0.9, wd, wx + sd * 0.12, 1.3, -0.5)); [-0.2, -0.8].forEach((z) => box(g, 0.05, 1.25, 0.05, wd, wx, 0.62, z)); for (let i = 0; i < 5; i++) cyl(g, 0, 0.02, 0.2 + (i % 2) * 0.12, s.ICE, wx - 0.08 + i * 0.04, 1.14 - (i % 2) * 0.06, -0.05, 4).rotation.x = PI;
  const pd = cyl(g, 1, 1, 0.03, s.ICE, wx + 0.35, 0.02, 0.35, 18); pd.scaling.set(0.75, 1, 1.05); const bk = torus(g, 1, 0.07, s.SNOW, wx + 0.35, 0.03, 0.35, 20); bk.scaling.set(0.78, 0.6, 1.08);
  for (let i = 0; i < 3; i++) sph(g, 0.1, M('#a88b62'), -0.5 + i * 0.16, 0.1 + (i === 1 ? 0.14 : 0), D / 2 + 0.2, 7).scaling.set(1, 1.2, 0.9);
  pool(g, -0.2, 0.9, 2.4); return [chim(g, -0.45, -0.3, H + 0.75 * st.pitch + 0.25, s.stone2, 1)];
};
civic('watermill', 'Watermill', '#5a3d26', { r: 1.7, foot: [3.0, 1.8], hit: [-0.85, 2.15, -0.95, 1.5], pop: 2, door: -0.25, deco: 'house' }, [['flour', 0.9, 1, 2, 'door', ['sack']], ['millstone', 0.8, 1, 1, 'front side'], ['haycart', 0.6, 1, 1, 'front'], ['barrel', 0.6, 1, 2, 'back', ['sack']], ['woodpile', 0.6, 1, 1, 'back'], ['bush', 0.6, 1, 2, 'back']], { rows: [[0.55, -0.65, 1.4, 0.22, 0.26]], gable: [1.3, 0.2] }, [V(-0.25, 0.6, 1)]);
// stables and coaching yard: horses looking out over half-doors, a hayloft, a trough and a parked coach
B.stables = (g, r) => {
  const s = S(), st = style(), W = 2.4, D = 1.0, H = 0.95, wd = M(pick(['#6b4a2e', '#5a3d26', '#7a5636'], r), null, 1, 0.9), dk = M('#3a2a20', null, 1, 0.9), z = D / 2 + 0.001;
  box(g, W, H, D, wd, 0, H / 2, 0, 0.9); box(g, W + 0.04, 0.12, D + 0.04, s.stone2, 0, 0.06, 0, 0.6); roofX(g, W, D, 0.6 * st.pitch, H, s.roof.brown, wd, r);
  [-0.85, -0.28, 0.28, 0.85].forEach((x, i) => { box(g, 0.44, 0.34, 0.03, dk, x, 0.3, z + 0.01); box(g, 0.46, 0.03, 0.05, s.WOOD, x, 0.48, z + 0.02); const x1 = box(g, 0.03, 0.44, 0.012, s.CREAM, x, 0.3, z + 0.03); x1.rotation.z = 0.9; const x2 = box(g, 0.03, 0.44, 0.012, s.CREAM, x, 0.3, z + 0.03); x2.rotation.z = -0.9; box(g, 0.44, 0.3, 0.02, M('#1a1410'), x, 0.65, z);
    if (i !== 2) { const c = M(pick(['#6b4a2e', '#3a2a20', '#8a6a4a', '#d9d2c2'], r), null, 1, 0.7), hn = node(g, x + (r() - 0.5) * 0.1, 0.62, z + 0.04); hn.rotation.y = (r() - 0.5) * 0.8; const nk = box(hn, 0.07, 0.2, 0.09, c, 0, 0.0, 0); nk.rotation.x = 0.7; const hd = box(hn, 0.065, 0.08, 0.17, c, 0, 0.1, 0.12); hd.rotation.x = 0.4; [-1, 1].forEach((sd) => cyl(hn, 0, 0.015, 0.04, c, sd * 0.025, 0.16, 0.06, 4)); } });
  box(g, 0.3, 0.3, 0.02, dk, 0, H + 0.22, D / 2 - 0.25).isVisible = false; const dm = node(g, 0, 0, D / 2 - 0.3); box(dm, 0.5, 0.36, 0.4, wd, 0, H + 0.14, 0, 0.9); gable(dm, { w: 0.56, d: 0.5, h: 0.26, y: H + 0.3, roof: s.roof.brown, gm: wd, gs: 0.9, ov: 0.06, r }); box(dm, 0.24, 0.24, 0.02, dk, 0, H + 0.16, 0.205); sph(dm, 0.1, M('#c9a85a', null, 1, 0.95), 0, H + 0.1, 0.22, 6).scaling.set(1.2, 0.6, 0.6); box(dm, 0.04, 0.04, 0.3, s.WOOD, 0, H + 0.4, 0.3);
  [-1.15, 1.15].forEach((x) => lantern(g, x, 0.75, z + 0.06)); const wv = node(g, 0.9, H + 0.6 * st.pitch, 0); cyl(wv, 0.008, 0.008, 0.3, s.DARK, 0, 0.2, 0, 4); box(wv, 0.2, 0.01, 0.01, s.DARK, 0, 0.3, 0); box(wv, 0.08, 0.06, 0.008, s.DARK, 0.06, 0.34, 0);
  for (let i = 0; i < 3; i++) box(g, 0.24, 0.16, 0.16, M('#c9a85a', null, 1, 0.95), -W / 2 - 0.2, 0.08 + (i > 1 ? 0.16 : 0), -0.2 + (i % 2) * 0.26 - (i > 1 ? 0.13 : 0));
  pool(g, 0, 0.9, 3); return [];
};
civic('stables', 'Stables', '#6b4a2e', { r: 1.7, foot: [2.6, 1.2], hit: [-1.5, 1.3, -0.7, 0.85], pop: 2, door: 0.28, deco: 'shop' }, [['carriage', 0.9, 1, 1, 'front side'], ['trough', 0.9, 1, 1, 'front side'], ['horse', 0.8, 1, 1, 'front side'], ['haybale', 0.8, 1, 2, 'side back'], ['hitch', 0.7, 1, 1, 'front'], ['wheelbarrow', 0.6, 1, 1, 'side back'], ['wheel', 0.5, 1, 1, 'side', ['barrel']]], { rows: [[0.55, -0.5, 2.4, 0.22, 0.24]], n: 4 }, [V(0, 0.6, 0.9)], 0);
group('Town square', 'clocktower', 'markethall', 'library', 'theatre', 'firehouse', 'station', 'statue');
group('Shops', 'bakehouse', 'brewery', 'toyworks', 'stables', 'watermill', 'lighthouse');
group('Street life', 'horse');


// ---------- parks and recreation ----------
const park = (k, label, sw, def, rec, light) => { XDEF[k] = { label, sw, deco: 'park', ...def }; if (def.foot) { XDEF[k].plinth = 'snow'; XDEF[k].flat = 1; } if (rec) XREC[k] = rec; if (light) LIGHTS[k] = light; };
const lampAt = (g, x, z, h = 0.75) => { const s = S(); cyl(g, 0.015, 0.02, h, s.DARK, x, h / 2, z, 5); sph(g, 0.055, s.LANTERN, x, h + 0.04, z, 6); pool(g, x, z, 1.8); };
const fire = (g, x, y, z, k = 1) => { for (let i = 0; i < 5; i++) { const a = i * 1.26; cyl(g, 0, 0.05 * k, (0.16 + (i % 2) * 0.08) * k, glowM(i % 2 ? '#ffb040' : '#ff7a20', 2.3), x + Math.cos(a) * 0.04 * k, y + 0.1 * k, z + Math.sin(a) * 0.04 * k, 4); } sph(g, 0.07 * k, glowM('#ff5a10', 2), x, y + 0.02, z, 5).scaling.y = 0.5; };
function deer(p, x, z, ry, k = 0.8, stag = true) { const n = horse(p, x, z, ry, '#9a6a42', k); if (stag) [-1, 1].forEach((sd) => { tube(n, [V(sd * 0.025, 0.58, 0.24), V(sd * 0.07, 0.68, 0.2), V(sd * 0.06, 0.76, 0.24)], 0.008, M('#d9c9a0'), 4); tube(n, [V(sd * 0.07, 0.68, 0.2), V(sd * 0.11, 0.72, 0.16)], 0.007, M('#d9c9a0'), 4); }); return n; }
// sledding hill: a snowy run with children riding down and trudging back up
B.sledhill = (g, r) => {
  const s = S(), top = V(-1.0, 0.95, 0), end = V(1.7, 0.06, 0), run = end.subtract(top), ang = Math.atan2(-run.y, run.x);
  sph(g, 1, s.SNOW, -1.05, 0, 0, 12).scaling.set(1.0, 0.98, 1.05); sph(g, 1, s.SNOW, -0.2, -0.1, 0.1, 10).scaling.set(1.3, 0.7, 0.95); sph(g, 1, s.SNOW, 0.7, -0.15, -0.05, 10).scaling.set(1.2, 0.4, 0.85);
  const rp = box(g, run.length() + 0.3, 0.06, 0.6, s.ICE, (top.x + end.x) / 2, (top.y + end.y) / 2 - 0.02, 0); rp.rotation.z = -ang; [-1, 1].forEach((sd) => { const bk = box(g, run.length() + 0.2, 0.1, 0.12, s.SNOW, (top.x + end.x) / 2, (top.y + end.y) / 2 + 0.01, sd * 0.36); bk.rotation.z = -ang; });
  [[-1.3, 0.5], [-1.3, -0.5]].forEach(([x, z], i) => { cyl(g, 0.012, 0.012, 0.5, s.DARK, x, 1.15, z, 4); const f = box(g, 0.16, 0.1, 0.01, M(i ? '#c8323c' : '#d9b25a'), x + 0.09, 1.34, z); void f; }); lampAt(g, 1.9, 0.7); lampAt(g, -1.5, -0.9, 0.5);
  const kids = [0, 1, 2].map((i) => { const k = node(g); k.metadata = { keep: true }; const sl = node(k); box(sl, 0.26, 0.025, 0.12, M(['#b5473a', '#3f6e8c', '#2d6b4a'][i]), 0, 0.045, 0); [-1, 1].forEach((sd) => box(sl, 0.3, 0.015, 0.015, s.DARK, 0, 0.015, sd * 0.05)); fuse(sl); const p = person(rng(i * 53 + 11)); p.parent = k; p.scaling.setAll(0.8); return { k, p, sl, ph: i / 3 + r() * 0.1, sp: 0.07 + r() * 0.02 }; });
  g.metadata.tick = (t, dt) => kids.forEach((c) => { c.ph = (c.ph + dt * c.sp) % 1; const down = c.ph < 0.3, u = down ? Math.pow(c.ph / 0.3, 1.7) : 1 - (c.ph - 0.3) / 0.7, q = top.add(run.scale(u)); c.k.position.set(q.x, q.y + (down ? 0.02 : -0.03), down ? 0 : 0.62); c.k.rotation.z = down ? -ang : -ang * 0.8; c.p.rotation.y = down ? PI / 2 : -PI / 2; c.p.position.set(down ? -0.02 : 0, down ? 0.02 : 0, 0); c.p.scaling.y = down ? 0.62 : 0.8; c.sl.position.set(down ? 0 : 0.22, 0, 0); c.p.metadata.legs.forEach((l, j) => (l.rotation.x = down ? -1.3 : Math.sin(t * 6 + j * PI) * 0.5)); });
  return [];
};
park('sledhill', 'Sledding hill', '#dfe7f3', { r: 2.3, foot: [4.4, 2.4], hit: [-2.2, 2.2, -1.2, 1.2] }, [['sled', 0.9, 1, 2, 'front side'], ['snowman', 0.7, 1, 1, 'front side'], ['snowballs', 0.6, 1, 1, 'front'], ['bench', 0.6, 1, 1, 'front'], ['barrelfire', 0.5, 1, 1, 'front side']], [V(1.9, 0.8, 0.7)]);
// frozen pond: skaters, a warming hut, a brazier and reeds poking through the snow
B.pond = (g, r) => {
  const s = S(), A = 1.7, C = 1.25;
  const ice = cyl(g, 1, 1, 0.05, s.RINK || s.ICE, 0, 0.03, 0, 28); ice.scaling.set(A, 1, C); const bk = torus(g, 1.02, 0.09, s.SNOW, 0, 0.03, 0, 28); bk.scaling.set(A, 0.7, C);
  for (let i = 0; i < 9; i++) { const a = r() * PI * 2; sph(g, 0.16 + r() * 0.14, s.SNOW, Math.cos(a) * (A + 0.05), 0.02, Math.sin(a) * (C + 0.05), 6).scaling.y = 0.5; }
  for (let i = 0; i < 14; i++) { const a = 2.2 + r() * 1.6, x = Math.cos(a) * (A - 0.08), z = Math.sin(a) * (C - 0.08), h = 0.2 + r() * 0.18; cyl(g, 0.004, 0.006, h, M('#a89866'), x, h / 2, z, 3).rotation.z = (r() - 0.5) * 0.3; if (i % 3 === 0) cyl(g, 0.012, 0.012, 0.06, M('#5a3d26'), x, h, z, 4); }
  const hut = node(g, -1.55, 0, -1.35); hut.rotation.y = 0.6; box(hut, 0.7, 0.55, 0.5, M('#7a2f2a', null, 1, 0.9), 0, 0.275, 0, 0.9); gable(hut, { w: 0.7, d: 0.5, h: 0.3, y: 0.55, roof: s.roof.brown, gm: M('#7a2f2a', null, 1, 0.9), gs: 0.9, ov: 0.08, r }); door(hut, 0.2, 0.4, -0.15, 0.251, '#3a2a20'); win(hut, 0.16, 0.18, 0.18, 0.34, 0.251); sign(hut, 'Skates', 0.3, 0.07, '#f1ede4', '#2b2420', 0, 0.62, 0.26);
  const bx = 1.75, bz = -1.0; cyl(g, 0.09, 0.06, 0.16, s.DARK, bx, 0.2, bz, 8, { cap: Mesh.CAP_START }); [0, 1, 2].forEach((i) => { const a = i * 2.09; tube(g, [V(bx, 0.14, bz), V(bx + Math.cos(a) * 0.1, 0, bz + Math.sin(a) * 0.1)], 0.008, s.DARK, 4); }); fire(g, bx, 0.24, bz, 0.8); pool(g, bx, bz, 1.8); bench(g, 1.5, 1.45); lampAt(g, -1.9, 0.9); lampAt(g, 0.3, -1.6);
  folk(g, r, bx - 0.3, bz + 0.15, 1.2); const sk = [0, 1, 2, 3].map((i) => { const p = person(rng(i * 71 + 9)); p.parent = g; p.metadata.keep = true; return { p, a: i * 1.6 + r(), rr: 0.4 + (i % 3) * 0.2, sp: (0.28 + r() * 0.2) * (i % 2 ? 1 : -1) }; });
  g.metadata.tick = (t, dt) => sk.forEach((k) => { k.a += dt * k.sp; const x = Math.cos(k.a) * k.rr * A, z = Math.sin(k.a) * k.rr * C; k.p.position.set(x, 0.05, z); k.p.rotation.y = Math.atan2(-Math.sin(k.a) * A * k.sp, Math.cos(k.a) * C * k.sp); k.p.rotation.z = 0.08; k.p.metadata.legs.forEach((l, j) => (l.rotation.x = Math.sin(t * 3 + j * PI) * 0.4)); });
  return [];
};
park('pond', 'Frozen pond', '#bfe3f2', { r: 2.4, foot: [4.2, 3.4], hit: [-2.1, 2.1, -1.7, 1.7] }, [['bench', 0.8, 1, 2, 'side front'], ['snowman', 0.6, 1, 1, 'side front'], ['sled', 0.5, 1, 1, 'front'], ['bush', 0.7, 1, 3, 'back side'], ['smallPine', 0.6, 1, 2, 'back']], [V(1.75, 0.5, -1), V(-1.9, 0.8, 0.9)]);
// snow fort: two walls, stacks of snowballs, and children popping up to throw
B.snowfort = (g, r) => {
  const s = S(), kids = [];
  [-1, 1].forEach((sd) => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3, x = sd * (0.95 - Math.cos(a) * 0.25), z = Math.sin(a) * 0.9, b = box(g, 0.2, 0.2 + (i % 2) * 0.07, 0.3, s.SNOW, x, 0.12, z); b.rotation.y = -sd * a; if (i % 3 === 0) sph(g, 0.1, s.SNOW, x, 0.3, z, 6).scaling.y = 0.6; }
    cyl(g, 0.01, 0.01, 0.5, s.DARK, sd * 0.75, 0.45, 0.85, 4); box(g, 0.16, 0.1, 0.01, M(sd > 0 ? '#c8323c' : '#3f6e8c'), sd * 0.75 + 0.09, 0.64, 0.85);
    for (let i = 0; i < 6; i++) sph(g, 0.035, s.SNOW, sd * 1.15 + (i % 3) * 0.06, 0.03 + ((i / 3) | 0) * 0.05, -0.3 + (i % 2) * 0.06, 5);
    [-0.4, 0.3].forEach((z, i) => { const p = person(rng((r() * 1e9) | 0)); p.parent = g; p.metadata.keep = true; p.scaling.setAll(0.8); p.position.set(sd * 1.2, 0, z); p.rotation.y = -sd * PI / 2; kids.push({ p, ph: r() * 6 + i }); }); });
  const balls = [0, 1].map((i) => { const b = sph(g, 0.035, s.SNOW, 0, 0, 0, 5); const n = node(g); n.metadata = { keep: true }; b.parent = n; return { n, ph: i * 0.5 }; });
  g.metadata.tick = (t) => { kids.forEach((k) => { const u = Math.sin(t * 1.3 + k.ph); k.p.position.y = u > 0.2 ? 0 : -0.14; k.p.metadata.inner.rotation.z = u > 0.7 ? 0.2 : 0; }); balls.forEach((b, i) => { const u = (t * 0.45 + b.ph) % 1, d = i ? -1 : 1; b.n.position.set(d * (1.05 - u * 2.1), 0.36 + Math.sin(u * PI) * 0.4, (i ? 0.3 : -0.4) * (1 - u) + (i ? -0.4 : 0.3) * u); }); };
  return [];
};
park('snowfort', 'Snow fort', '#f4f7fb', { r: 1.6 }, [['snowballs', 0.9, 1, 2, 'front side'], ['snowman', 0.8, 1, 2, 'side back'], ['sled', 0.6, 1, 1, 'front side']]);
// carousel: painted horses under a striped canopy, turning slowly
B.carousel = (g, r) => {
  const s = S(), gold = M('#d9b25a', null, 1, 0.3), red = M('#c8323c', null, 1, 0.5), cr = M('#f6efe6', null, 1, 0.6);
  cyl(g, 0.95, 1.0, 0.1, M('#6b1f26', null, 1, 0.5), 0, 0.05, 0, 20); cyl(g, 0.1, 0.1, 1.3, gold, 0, 0.7, 0, 10); cyl(g, 0.24, 0.24, 0.5, cr, 0, 0.55, 0, 10); for (let i = 0; i < 5; i++) box(g, 0.1, 0.3, 0.01, glowM('#ffd98a', 0.5), Math.cos(i * 1.26) * 0.245, 0.55, Math.sin(i * 1.26) * 0.245).rotation.y = -i * 1.26 + PI / 2;
  const tp = node(g, 0, 1.2, 0); for (let i = 0; i < 12; i++) { const c = cyl(tp, 0, 1.05, 0.45, i % 2 ? red : cr, 0, 0.22, 0, 12, { arc: 1 / 12 }); c.rotation.y = (i / 12) * PI * 2; } cyl(tp, 1.05, 1.05, 0.1, red, 0, -0.03, 0, 24, { cap: Mesh.NO_CAP }); sph(tp, 0.07, gold, 0, 0.5, 0, 8); sph(tp, 0.7, s.SNOW, 0, 0.2, 0, 10).scaling.y = 0.3;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; sph(g, 0.03, S().BULB[i % 4], Math.cos(a) * 1.05, 1.13, Math.sin(a) * 1.05, 4); }
  const tn = node(g, 0, 0.1, 0); tn.metadata = { keep: true }; const inner = node(tn); cyl(inner, 0.88, 0.88, 0.03, M('#8a5a36'), 0, 0.015, 0, 20);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, x = Math.cos(a) * 0.66, z = Math.sin(a) * 0.66, up = (i % 2) * 0.12; cyl(inner, 0.012, 0.012, 1.1, gold, x, 0.55, z, 5); const h = horse(inner, x, z, -a, pick(['#f6efe6', '#d9b25a', '#3a2a20', '#c8a0a0', '#8fb0c8'], r), 0.62); h.position.y = 0.1 + up; box(h, 0.14, 0.02, 0.2, red, 0, 0.4, 0); }
  fuse(inner); g.metadata.tick = (t) => { tn.rotation.y = t * 0.35; };
  const kx = 1.35, kz = 0.9; box(g, 0.3, 0.5, 0.3, red, kx, 0.25, kz); box(g, 0.2, 0.16, 0.01, glowM('#ffd98a', 0.9), kx, 0.36, kz + 0.151); const kr = cyl(g, 0, 0.26, 0.16, cr, kx, 0.58, kz, 4); kr.rotation.y = PI / 4; sign(g, 'Rides', 0.22, 0.05, '#f6efe0', '#8a1a2a', kx, 0.47, kz + 0.152); folk(g, r, kx - 0.1, kz + 0.4, PI); folk(g, r, kx + 0.15, kz + 0.65, PI + 0.3);
  pool(g, 0, 0, 3.4); return [];
};
park('carousel', 'Carousel', '#c8323c', { r: 1.7, foot: [3.2, 2.6], hit: [-1.15, 1.7, -1.15, 1.6] }, [['bench', 0.8, 1, 2, 'front side'], ['lanternPost', 0.7, 1, 2, 'front side'], ['customer', 0.8, 1, 2, 'front'], ['barrelfire', 0.4, 1, 1, 'side']], [V(0, 0.9, 0), V(1.35, 0.5, 1.2)]);
// ferris wheel: a small one, strung with bulbs, with gondolas that stay level as it turns
B.ferris = (g, r) => {
  const s = S(), R0 = 1.25, hy = 1.6, st = M('#f1ede4', null, 1, 0.5), red = M('#c8323c', null, 1, 0.5);
  box(g, 2.2, 0.1, 1.2, M('#6b4a2e'), 0, 0.05, 0); [-1, 1].forEach((sd) => { [-1, 1].forEach((e) => tube(g, [V(e * 0.75, 0.1, sd * 0.32), V(0, hy, sd * 0.2)], 0.035, st, 6)); });
  const ax = cyl(g, 0.06, 0.06, 0.6, s.DARK, 0, hy, 0, 8); ax.rotation.x = PI / 2;
  const wh = node(g, 0, hy, 0); wh.metadata = { keep: true }; const wi = node(wh); [-1, 1].forEach((sd) => { torus(wi, R0, 0.02, st, 0, 0, sd * 0.13, 32).rotation.x = PI / 2; torus(wi, R0 * 0.5, 0.012, st, 0, 0, sd * 0.13, 20).rotation.x = PI / 2; for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.39; const sp = box(wi, R0 * 2, 0.02, 0.02, st, 0, 0, sd * 0.13); sp.rotation.z = a; if (i > 3) sp.dispose(); } });
  fuse(wi); const bulbs = node(wh); for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; sph(bulbs, 0.03, S().BULB[i % 4], Math.cos(a) * R0, Math.sin(a) * R0, 0.16, 4); }
  const cars = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, c = node(wh, Math.cos(a) * R0, Math.sin(a) * R0, 0); const ci = node(c); box(ci, 0.22, 0.12, 0.2, M(['#c8323c', '#2d6b4a', '#d9b25a', '#3f6e8c'][i % 4], null, 1, 0.5), 0, -0.2, 0); box(ci, 0.26, 0.02, 0.24, st, 0, -0.02, 0); [-1, 1].forEach((e) => box(ci, 0.015, 0.14, 0.015, st, e * 0.1, -0.09, 0)); sph(ci, 0.04, M('#f1c9a5'), 0.03, -0.1, 0, 5); fuse(ci); cars.push(c); }
  g.metadata.tick = (t) => { const a = t * 0.18; wh.rotation.z = a; cars.forEach((c) => (c.rotation.z = -a)); };
  const kx = -1.25, kz = 0.8; box(g, 0.3, 0.5, 0.3, red, kx, 0.25, kz); box(g, 0.2, 0.16, 0.01, glowM('#ffd98a', 0.9), kx, 0.36, kz + 0.151); const kr = cyl(g, 0, 0.26, 0.16, st, kx, 0.58, kz, 4); kr.rotation.y = PI / 4; folk(g, r, kx + 0.4, kz + 0.2, PI); folk(g, r, 0.3, 0.75, PI);
  pool(g, 0, 0.3, 3.4); return [];
};
park('ferris', 'Ferris wheel', '#f1ede4', { r: 1.8, foot: [3.2, 2.0], hit: [-1.6, 1.6, -0.8, 1.2] }, [['bench', 0.8, 1, 2, 'front side'], ['lanternPost', 0.7, 1, 2, 'front'], ['customer', 0.8, 1, 2, 'front'], ['snowman', 0.4, 1, 1, 'side']], [V(0, 1.6, 0.4), V(-1.25, 0.5, 1.1)]);
// Christmas market: a ring of chalet stalls round a fire, with a mulled wine barrel and standing tables
B.xmasmarket = (g, r) => {
  const s = S(), goods = [['#c8323c', '#d9b25a', '#2d6b4a'], ['#c8893a', '#e8c860', '#b87a30'], ['#f1ede4', '#3f6e8c', '#c8323c'], ['#8a4a22', '#d9b25a', '#5a2a1e'], ['#2d6b4a', '#c8323c', '#f1ede4']], names = ['Glühwein', 'Lebkuchen', 'Ornaments', 'Chestnuts', 'Wreaths'];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + PI / 2 + PI / 5, c = node(g, Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75); c.rotation.y = -a - PI / 2; const wd = M(['#7a5636', '#6b4a2e', '#8a5a36'][i % 3], null, 1, 0.9);
    box(c, 0.9, 0.28, 0.5, wd, 0, 0.14, 0, 0.9); box(c, 0.9, 0.5, 0.05, wd, 0, 0.53, -0.225); [-0.42, 0.42].forEach((x) => { box(c, 0.05, 0.5, 0.5, wd, x, 0.53, 0); }); box(c, 0.96, 0.03, 0.2, wd, 0, 0.3, 0.3); gable(c, { w: 1.0, d: 0.62, h: 0.34, y: 0.78, roof: s.roof[['red', 'green', 'brown'][i % 3]], gm: wd, gs: 0.9, ov: 0.1, r });
    box(c, 0.84, 0.44, 0.01, glowM('#ffd98a', 0.55), 0, 0.53, -0.19); for (let k = 0; k < 7; k++) { const m = M(pick(goods[i], r)); if (i % 2) sph(c, 0.035, m, -0.33 + k * 0.11, 0.345, 0.3, 5); else cyl(c, 0.03, 0.03, 0.07, m, -0.33 + k * 0.11, 0.35, 0.3, 6); }
    sign(c, names[i], 0.5, 0.09, '#2b2420', '#f1e3c2', 0, 0.86, 0.33); for (let k = 0; k < 8; k++) sph(c, 0.022, S().BULB[k % 4], -0.42 + k * 0.12, 0.76, 0.33, 4); const v = folk(c, r, (r() - 0.5) * 0.3, -0.02, 0); v.scaling.setAll(0.95); folk(g, r, Math.cos(a) * 1.15 + (r() - 0.5) * 0.3, Math.sin(a) * 1.15 + (r() - 0.5) * 0.3, -a + PI / 2); }
  cyl(g, 0.26, 0.28, 0.08, s.stone2, 0, 0.04, 0, 10); for (let i = 0; i < 4; i++) { const l = cyl(g, 0.03, 0.03, 0.3, M('#4a3324'), 0, 0.1, 0, 5); l.rotation.z = PI / 2; l.rotation.y = i * 0.8; } fire(g, 0, 0.1, 0, 1.3); g.metadata.sparks = [V(0, 0.3, 0)];
  [[0.75, 0.2], [-0.7, 0.35], [0.1, -0.8]].forEach(([x, z], i) => { if (i === 2) { const b = cyl(g, 0.16, 0.16, 0.34, M('#6b4a2e'), x, 0.3, z, 12); b.rotation.z = PI / 2; [-0.1, 0.1].forEach((e) => box(g, 0.04, 0.12, 0.3, M('#4a3324'), x + e, 0.06, z)); cyl(g, 0.01, 0.01, 0.06, M('#d9b25a'), x, 0.24, z + 0.17, 4).rotation.x = PI / 2; } else { cyl(g, 0.16, 0.16, 0.02, M('#7a5636'), x, 0.36, z, 10); cyl(g, 0.02, 0.03, 0.36, s.DARK, x, 0.18, z, 6); [0, 1].forEach((k) => cyl(g, 0.02, 0.016, 0.04, M('#f1ede4'), x + (k ? 0.06 : -0.05), 0.39, z + (k ? 0.03 : -0.02), 6)); sph(g, 0.14, s.SNOW, x, 0.01, z, 5).scaling.y = 0.2; } });
  folk(g, r, 0.75, 0.45, PI); folk(g, r, 0.5, 0.05, PI / 2); folk(g, r, -0.95, 0.3, -PI / 2 + 3); pool(g, 0, 0, 5); return [];
};
park('xmasmarket', 'Christmas market', '#c8323c', { r: 2.7, foot: [5.2, 5.2], hit: [-2.5, 2.5, -2.5, 2.5] }, [['potTree', 0.9, 2, 3, 'front side'], ['lanternPost', 0.8, 2, 2, 'front'], ['barrel', 0.7, 1, 2, 'side back', ['crates']], ['reindeer', 0.6, 1, 2, 'side'], ['bench', 0.6, 1, 2, 'front side']], [V(0, 0.6, 0), V(1.5, 0.7, 1), V(-1.5, 0.7, 1)]);
// nativity: a stable under a star with figures, sheep and straw
B.nativity = (g, r) => {
  const s = S(), wd = M('#6b4a2e', null, 1, 0.9), robe = (x, z, c, k = 1, ry = 0) => { const n = node(g, x, 0, z); n.rotation.y = ry; n.scaling.setAll(k); cyl(n, 0.05, 0.1, 0.3, M(c), 0, 0.15, 0, 8); sph(n, 0.055, M('#e8b896'), 0, 0.34, 0, 6); sph(n, 0.065, M(c), 0, 0.36, -0.015, 6, { slice: 0.55 }); return n; };
  [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]].forEach(([x, z]) => box(g, 0.06, 0.7, 0.06, wd, x, 0.35, z)); box(g, 1.2, 0.6, 0.04, wd, 0, 0.36, -0.3, 0.9); const rf = node(g, 0, 0.74, 0); rf.rotation.x = 0.22; box(rf, 1.45, 0.04, 0.85, s.roof.brown, 0, 0, 0, 0.7); box(rf, 1.4, 0.06, 0.8, s.SNOW, 0, 0.05, 0);
  starMesh(node(g, 0, 1.08, 0.2), 0.14, 0.06, 0.02, glowM('#ffe9a0', 1.8)); cyl(g, 0.008, 0.008, 0.26, s.DARK, 0, 0.92, 0.2, 4);
  box(g, 0.22, 0.03, 0.12, wd, 0, 0.14, 0); [-1, 1].forEach((sd) => { const l = box(g, 0.02, 0.2, 0.02, wd, sd * 0.08, 0.08, 0); l.rotation.z = sd * 0.4; }); sph(g, 0.06, M('#c9a85a'), 0, 0.17, 0, 6).scaling.set(1.5, 0.5, 0.9); sph(g, 0.035, M('#f1ede4'), 0, 0.2, 0, 5);
  robe(-0.2, -0.05, '#3f6e8c', 1, 0.6); robe(0.22, -0.05, '#7a5636', 1.05, -0.6); robe(0.85, 0.45, '#8a2a4a', 1, -1.2); robe(1.05, 0.2, '#2d6b4a', 1, -1.3); robe(-0.9, 0.4, '#c9a04a', 0.95, 1.2);
  sheepAt(g, -0.45, 0.35, 0.8, 0.8); sheepAt(g, 0.5, 0.42, -0.9, 0.75); for (let i = 0; i < 3; i++) box(g, 0.24, 0.14, 0.16, M('#c9a85a', null, 1, 0.95), -0.42 + i * 0.03, 0.07 + (i === 2 ? 0.14 : 0), -0.18 + (i % 2) * 0.02).rotation.y = i * 0.2;
  lantern(g, 0.5, 0.62, 0.32); pool(g, 0, 0.2, 2.4); return [];
};
park('nativity', 'Nativity', '#c9a04a', { r: 1.2 }, [['smallPine', 0.8, 1, 2, 'back side'], ['lanternPost', 0.7, 1, 1, 'front side'], ['haybale', 0.6, 1, 1, 'side']], [V(0, 0.6, 0.3)]);
// Santa's grotto: a little red hut with a queue, a postbox for letters and a reindeer pen
B.grotto = (g, r) => {
  const s = S(), red = M('#b5202a', null, 1, 0.8), wh = M('#f6efe6', null, 1, 0.6), hx = -0.5;
  const h = node(g, hx, 0, -0.2); box(h, 1.0, 0.75, 0.9, red, 0, 0.375, 0, 0.9); gable(h, { w: 1.0, d: 0.9, h: 0.6, y: 0.75, roof: s.roof.green, gm: red, gs: 0.9, r, trim: wh, heavy: true }); door(h, 0.26, 0.5, 0, 0.451, '#2c4a36'); wreath(h, 0, 0.4, 0.48); win(h, 0.18, 0.2, -0.32, 0.42, 0.451); win(h, 0.18, 0.2, 0.32, 0.42, 0.451); sign(h, "Santa's Grotto", 0.6, 0.09, '#f6efe6', '#8a1a20', 0, 0.86, 0.47);
  [-0.6, 0.6].forEach((x) => { const cn = node(h, x, 0, 0.55); for (let i = 0; i < 6; i++) cyl(cn, 0.03, 0.03, 0.08, i % 2 ? red : wh, 0, 0.04 + i * 0.08, 0, 8); const hk = torus(cn, 0.06, 0.03, wh, -Math.sign(x) * 0.06, 0.48, 0, 10); hk.rotation.x = PI / 2; });
  const sm = chim(h, 0.25, -0.2, 1.45, s.brick, 1); sm.x += hx; sm.z -= 0.2;
  [0, 1, 2, 3].forEach((i) => { const x = hx + 0.3 + i * 0.3, z = 0.75 + (i % 2) * 0.02; cyl(g, 0.02, 0.025, 0.3, M('#d9b25a', null, 1, 0.3), x, 0.15, z, 6); sph(g, 0.03, M('#d9b25a', null, 1, 0.3), x, 0.32, z, 5); if (i < 3) tube(g, [V(x, 0.28, z), V(x + 0.15, 0.22, z), V(x + 0.3, 0.28, z)], 0.012, red, 4); });
  folk(g, r, hx + 0.1, 0.55, PI); folk(g, r, hx + 0.5, 0.52, PI + 0.3).scaling.setAll(0.75); folk(g, r, hx + 0.85, 0.5, PI - 0.2); const elf = folk(g, r, hx - 0.35, 0.5, 0.5); elf.scaling.setAll(0.7);
  const pb = node(g, hx - 0.75, 0, 0.45); cyl(pb, 0.07, 0.075, 0.3, M('#2d6b4a', null, 1, 0.4), 0, 0.15, 0, 12); cyl(pb, 0.03, 0.08, 0.04, M('#2d6b4a'), 0, 0.32, 0, 12); cyl(pb, 0.065, 0.08, 0.03, s.SNOW, 0, 0.345, 0, 12); sign(pb, 'North Pole', 0.13, 0.04, '#f6efe6', '#8a1a20', 0, 0.2, 0.076);
  const px0 = 0.45, px1 = 1.6, pz0 = -0.75, pz1 = 0.2, fw = wh; for (let x = px0; x <= px1 + 0.01; x += 0.23) { box(g, 0.035, 0.26, 0.035, x * 10 % 2 < 1 ? red : fw, x, 0.13, pz0); box(g, 0.035, 0.26, 0.035, fw, x, 0.13, pz1); } [0.1, 0.2].forEach((y) => { box(g, px1 - px0, 0.02, 0.015, fw, (px0 + px1) / 2, y, pz0); box(g, px1 - px0, 0.02, 0.015, fw, (px0 + px1) / 2, y, pz1); box(g, 0.015, 0.02, pz1 - pz0, fw, px1, y, (pz0 + pz1) / 2); box(g, 0.015, 0.02, pz1 - pz0, fw, px0, y, (pz0 + pz1) / 2); });
  const d1 = deer(g, 0.85, -0.3, 0.9, 0.8); sph(d1, 0.02, glowM('#ff3030', 1.5), 0, 0.5, 0.39, 5); deer(g, 1.3, -0.15, -2.2, 0.72, true); sph(g, 0.12, M('#c9a85a', null, 1, 0.95), 1.4, 0.07, -0.6, 6).scaling.y = 0.6;
  pool(g, hx, 0.6, 2.6); return [sm];
};
park('grotto', "Santa's grotto", '#b5202a', { r: 1.8, foot: [3.4, 2.2], hit: [-1.5, 1.75, -0.95, 1.1] }, [['presents', 0.9, 1, 2, 'front', ['presents']], ['nutcracker', 0.8, 1, 2, 'front'], ['potTree', 0.8, 1, 2, 'front side'], ['reindeer', 0.5, 1, 1, 'side'], ['toboggan', 0.5, 1, 1, 'side']], [V(-0.5, 0.6, 0.6)]);
// ice sculpture garden
B.icegarden = (g, r) => {
  const s = S(), ice = M('#cfeaf6', '#8fd0f0', 0.35, 0.08), spots = [[-0.75, -0.3], [0, 0.35], [0.75, -0.3], [0, -0.85]];
  spots.forEach(([x, z], i) => { const n = node(g, x, 0, z); n.rotation.y = (r() - 0.5) * 0.6; box(n, 0.3, 0.14, 0.3, s.SNOW, 0, 0.07, 0); sph(n, 0.03, glowM(['#8fd0ff', '#ffd98a', '#c8a0ff', '#9fe3b0'][i], 1.8), 0, 0.15, 0.2, 5); pool(n, 0, 0, 1.3);
    if (i === 0) { sph(n, 0.11, ice, 0, 0.27, 0, 8).scaling.set(0.8, 0.8, 1.3); tube(n, [V(0, 0.3, 0.1), V(0, 0.46, 0.14), V(0, 0.52, 0.2), V(0, 0.46, 0.25)], 0.028, ice, 6); [-1, 1].forEach((sd) => { const w = box(n, 0.02, 0.14, 0.2, ice, sd * 0.09, 0.34, -0.04); w.rotation.z = -sd * 0.4; }); }
    else if (i === 1) { cyl(n, 0, 0.16, 0.26, ice, 0, 0.28, 0, 8); cyl(n, 0, 0.12, 0.22, ice, 0, 0.44, 0, 8); cyl(n, 0, 0.08, 0.18, ice, 0, 0.58, 0, 8); starMesh(node(n, 0, 0.7, 0), 0.06, 0.025, 0.012, ice); }
    else if (i === 2) { sph(n, 0.12, ice, 0, 0.28, 0, 8).scaling.y = 1.15; sph(n, 0.08, ice, 0, 0.47, 0, 8); [-1, 1].forEach((sd) => { sph(n, 0.03, ice, sd * 0.06, 0.54, 0, 5); sph(n, 0.04, ice, sd * 0.12, 0.3, 0.05, 5); }); sph(n, 0.03, ice, 0, 0.45, 0.07, 5); }
    else { starMesh(node(n, 0, 0.42, 0), 0.2, 0.09, 0.04, ice); cyl(n, 0.02, 0.03, 0.12, ice, 0, 0.2, 0, 6); } });
  for (let i = 0; i < 5; i++) drift(g, (r() - 0.5) * 2.2, (r() - 0.5) * 2, 0.4 + r() * 0.3); return [];
};
park('icegarden', 'Ice sculptures', '#cfeaf6', { r: 1.3 }, [['bench', 0.8, 1, 2, 'front side'], ['lanternPost', 0.6, 1, 1, 'side'], ['bush', 0.6, 1, 2, 'back']]);
// bonfire: logs to sit on and people gathered round
B.bonfire = (g, r) => {
  const s = S(), lg = M('#5a3d26', null, 1, 0.9); cyl(g, 0.4, 0.44, 0.06, s.stone2, 0, 0.03, 0, 12); for (let i = 0; i < 7; i++) { const a = i * 0.9, l = cyl(g, 0.035, 0.045, 0.5, lg, Math.cos(a) * 0.1, 0.24, Math.sin(a) * 0.1, 5); l.rotation.z = Math.cos(a) * 0.5; l.rotation.x = -Math.sin(a) * 0.5; }
  fire(g, 0, 0.18, 0, 2.2); g.metadata.sparks = [V(0, 0.6, 0)];
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3, x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.95; const l = cyl(g, 0.08, 0.08, 0.5, lg, x, 0.08, z, 8); l.rotation.x = PI / 2; l.rotation.y = -a; box(g, 0.12, 0.02, 0.4, s.SNOW, x, 0.17, z).rotation.y = -a; if (i !== 2) folk(g, r, Math.cos(a) * 0.72, Math.sin(a) * 0.72, -a - PI / 2); }
  pool(g, 0, 0, 4); return [];
};
park('bonfire', 'Bonfire', '#ff7a20', { r: 1.3 }, [['woodpile', 0.9, 1, 2, 'side back'], ['stool', 0.6, 1, 2, 'front side'], ['sled', 0.4, 1, 1, 'side']], [V(0, 0.5, 0)]);
// walled garden: clipped hedges in a pattern round a frozen birdbath
B.garden = (g, r) => {
  const s = S(), hd = M('#2a5a3f', null, 1, 0.95), A = 1.4, hedge = (x, z, w, d, h = 0.3) => { box(g, w, h, d, hd, x, h / 2, z); box(g, w + 0.02, 0.05, d + 0.02, s.SNOW, x, h + 0.02, z); };
  hedge(0, -A, A * 2, 0.18); hedge(-A, 0, 0.18, A * 2); hedge(A, 0, 0.18, A * 2); hedge(-0.85, A, 1.1, 0.18); hedge(0.85, A, 1.1, 0.18);
  [-1, 1].forEach((sd) => { hedge(sd * 0.7, 0.55, 0.14, 0.9, 0.22); hedge(sd * 0.7, -0.6, 0.9, 0.14, 0.22); sph(g, 0.16, hd, sd * 0.28, 0.32, A, 7); sph(g, 0.13, s.SNOW, sd * 0.28, 0.42, A, 6).scaling.y = 0.5; cyl(g, 0.03, 0.03, 0.2, M('#5a3d26'), sd * 0.28, 0.1, A, 5); });
  cyl(g, 0.05, 0.08, 0.3, s.stone2, 0, 0.15, 0, 8); cyl(g, 0.2, 0.08, 0.06, s.stone2, 0, 0.33, 0, 12); cyl(g, 0.17, 0.17, 0.015, s.ICE, 0, 0.36, 0, 12); const bd = node(g, 0.1, 0.37, 0.05); sph(bd, 0.025, M('#8a5a3a'), 0, 0.02, 0, 5); sph(bd, 0.016, M('#c8503a'), 0, 0.022, 0.014, 4);
  bench(g, 0, -1.05); [[-1.05, -1.05], [1.05, -1.05]].forEach(([x, z]) => { const T = templates(); tree(g, T.spruce, x, z, 0.4); }); [[-1.05, 0.2], [1.05, 0.2]].forEach(([x, z]) => { cyl(g, 0.09, 0.07, 0.16, s.stone2, x, 0.08, z, 8); sph(g, 0.1, hd, x, 0.24, z, 6); sph(g, 0.08, s.SNOW, x, 0.3, z, 5).scaling.y = 0.5; });
  lampAt(g, 0.45, 0.9, 0.6); return [];
};
park('garden', 'Walled garden', '#2a5a3f', { r: 1.8, foot: [3.0, 3.0], hit: [-1.5, 1.5, -1.5, 1.5] }, [['bench', 0.6, 1, 1, 'front'], ['birdhouse', 0.6, 1, 1, 'side'], ['lanternPost', 0.5, 1, 1, 'front']], [V(0.45, 0.7, 0.9)]);
// allotments: sheds, raised beds under snow, cold frames and a scarecrow in a scarf
B.allotment = (g, r) => {
  const s = S(), wd = M('#7a5636', null, 1, 0.9);
  [[-1.0, -0.85, '#4a6a5a'], [1.05, -0.9, '#7a3a2e']].forEach(([x, z, c], i) => { const h = node(g, x, 0, z); h.rotation.y = i ? -0.15 : 0.1; const m = M(c, null, 1, 0.9); box(h, 0.6, 0.55, 0.5, m, 0, 0.275, 0, 0.9); const rf = node(h, 0, 0.6, 0); rf.rotation.x = 0.25; box(rf, 0.7, 0.03, 0.62, s.roof.brown, 0, 0, 0, 0.7); box(rf, 0.68, 0.05, 0.6, s.SNOW, 0, 0.04, 0); door(h, 0.2, 0.42, -0.1, 0.251, '#3a2a20'); win(h, 0.12, 0.14, 0.17, 0.36, 0.251); });
  for (let i = 0; i < 4; i++) { const x = -0.9 + (i % 2) * 1.2, z = -0.05 + ((i / 2) | 0) * 0.7; box(g, 0.9, 0.1, 0.4, wd, x, 0.05, z); box(g, 0.84, 0.04, 0.34, s.SNOW, x, 0.11, z); for (let k = 0; k < 4; k++) { if (i % 2) { sph(g, 0.05, M('#5c8a5a'), x - 0.3 + k * 0.2, 0.14, z, 5).scaling.y = 0.7; } else cyl(g, 0.005, 0.005, 0.2, M('#8a7a4a'), x - 0.3 + k * 0.2, 0.2, z, 3); } }
  const cf = node(g, 0.95, 0, 0.75); void cf; const sc = node(g, -0.1, 0, 0.3); cyl(sc, 0.012, 0.012, 0.6, wd, 0, 0.3, 0, 4); const ar = cyl(sc, 0.01, 0.01, 0.4, wd, 0, 0.42, 0, 4); ar.rotation.z = PI / 2; cyl(sc, 0.06, 0.09, 0.22, M('#6b5a8a'), 0, 0.36, 0, 6); sph(sc, 0.06, M('#d9c9a0'), 0, 0.52, 0, 6); cyl(sc, 0.03, 0.07, 0.08, M('#5a3d26'), 0, 0.6, 0, 6); cyl(sc, 0.09, 0.09, 0.01, M('#5a3d26'), 0, 0.565, 0, 8); box(sc, 0.14, 0.03, 0.08, M('#c8323c'), 0, 0.47, 0.01); box(sc, 0.03, 0.14, 0.02, M('#c8323c'), 0.05, 0.4, 0.05);
  const A = 1.6, C = 1.3; for (let x = -A; x <= A + 0.01; x += 0.2) { if (Math.abs(x) > 0.25) box(g, 0.03, 0.22, 0.02, wd, x, 0.11, C); box(g, 0.03, 0.22, 0.02, wd, x, 0.11, -C); } for (let z = -C + 0.2; z < C; z += 0.2) [-1, 1].forEach((sd) => box(g, 0.02, 0.22, 0.03, wd, sd * A, 0.11, z)); [0.07, 0.17].forEach((y) => { box(g, A * 2, 0.02, 0.015, wd, 0, y, -C); [-1, 1].forEach((sd) => { box(g, 0.015, 0.02, C * 2, wd, sd * A, y, 0); box(g, A - 0.25, 0.02, 0.015, wd, sd * (A + 0.25) / 2, y, C); }); });
  cyl(g, 0.1, 0.1, 0.24, M('#3f5a4c'), 0.3, 0.12, -0.95, 10); box(g, 0.02, 0.4, 0.02, wd, -0.45, 0.2, -0.75).rotation.z = 0.2; return [];
};
park('allotment', 'Allotments', '#5c8a5a', { r: 2.0, foot: [3.4, 2.8], hit: [-1.7, 1.7, -1.4, 1.4] }, [['wheelbarrow', 0.9, 1, 1, 'front side'], ['beehive', 0.7, 1, 2, 'side back'], ['rainbarrel', 0.6, 1, 1, 'side'], ['coop', 0.5, 1, 1, 'side back'], ['cat', 0.4, 1, 1, 'front']]);
// churchyard: leaning stones, an old yew and a lych gate inside a low wall
B.churchyard = (g, r) => {
  const s = S(), A = 1.45, C = 1.2, wall = (x, z, w, d) => { box(g, w, 0.22, d, s.stone, x, 0.11, z, 0.9); box(g, w + 0.03, 0.04, d + 0.03, s.SNOW, x, 0.24, z); };
  wall(0, -C, A * 2, 0.14); wall(-A, 0, 0.14, C * 2); wall(A, 0, 0.14, C * 2); wall(-0.88, C, 1.14, 0.14); wall(0.88, C, 1.14, 0.14);
  [-1, 1].forEach((sd) => { box(g, 0.06, 0.6, 0.06, s.WOOD, sd * 0.26, 0.3, C); const q = box(g, 0.42, 0.03, 0.46, s.roof.brown, sd * 0.15, 0.7, C, 0.7); q.rotation.z = -sd * 0.7; const sn = box(g, 0.42, 0.04, 0.44, s.SNOW, sd * 0.155, 0.73, C); sn.rotation.z = -sd * 0.7; }); lantern(g, 0, 0.5, C);
  for (let i = 0; i < 11; i++) { const x = -1.1 + (i % 4) * 0.72 + (r() - 0.5) * 0.2, z = -0.75 + ((i / 4) | 0) * 0.6 + (r() - 0.5) * 0.15; if (Math.abs(x) < 0.3 && z > -0.2) continue; const n = node(g, x, 0, z); n.rotation.set((r() - 0.5) * 0.2, (r() - 0.5) * 0.4, (r() - 0.5) * 0.2); const k = r();
    if (k < 0.5) { box(n, 0.16, 0.22, 0.04, s.stone2, 0, 0.11, 0, 0.6); cyl(n, 0.08, 0.08, 0.04, s.stone2, 0, 0.22, 0, 10, { arc: 0.5 }).rotation.x = PI / 2; } else if (k < 0.8) { box(n, 0.05, 0.36, 0.04, s.stone2, 0, 0.18, 0); box(n, 0.2, 0.05, 0.04, s.stone2, 0, 0.26, 0); } else { box(n, 0.2, 0.12, 0.3, s.stone2, 0, 0.06, 0, 0.6); }
    sph(n, 0.08, s.SNOW, 0, 0.02, 0.07, 5).scaling.set(1.3, 0.4, 1); if (r() < 0.3) { const t = torus(n, 0.04, 0.014, M('#2a6b3f'), 0, 0.06, 0.05, 8); t.rotation.x = 1.1; } }
  const T = templates(); tree(g, T.spruce, 0.95, -0.7, 0.75).scaling.x *= 1.25; tree(g, T.bare, -1.0, 0.75, 0.5); return [];
};
park('churchyard', 'Churchyard', '#9b9a94', { pop: 1, r: 1.8, foot: [3.1, 2.6], hit: [-1.55, 1.55, -1.3, 1.45] }, [['bench', 0.7, 1, 1, 'front side'], ['lanternPost', 0.6, 1, 1, 'front'], ['smallPine', 0.6, 1, 2, 'side back']], [V(0, 0.6, 1.2)]);

// ---------- festive pieces ----------
const fest = (k, rad, label, sw, b, extra) => { small(k, rad, b, [label, sw]); if (extra) Object.assign(XDEF[k], extra); };
fest('lightarch', 0.9, 'Arch of lights', '#ffd58a', (p) => { const s = S(), pts = []; for (let k = 0; k <= 14; k++) { const a = (k / 14) * PI; pts.push(V(-Math.cos(a) * 0.95, Math.sin(a) * 0.55 + 0.75, 0)); } [-0.95, 0.95].forEach((x) => { cyl(p, 0.025, 0.03, 0.75, s.DARK, x, 0.375, 0, 6); sph(p, 0.1, s.SNOW, x, 0.02, 0, 5).scaling.y = 0.4; }); tube(p, pts, 0.03, M('#2f6b3f'), 5); pts.forEach((q, i) => sph(p, 0.03, s.BULB[i % 4], q.x, q.y - 0.04, q.z + 0.02, 4)); starMesh(node(p, 0, 1.4, 0), 0.1, 0.045, 0.02, glowM('#ffe9a0', 1.6)); box(p, 0.1, 0.07, 0.03, M('#c8323c'), 0, 1.28, 0.04); }, { over: 1, r: 0.5 });
fest('giantwreath', 0.35, 'Giant wreath', '#2a6b3f', (p) => { const s = S(); [-1, 1].forEach((sd) => { const l = box(p, 0.04, 0.9, 0.04, s.WOOD, sd * 0.25, 0.43, -0.05); l.rotation.z = sd * 0.18; l.rotation.x = -0.12; }); const t = torus(p, 0.3, 0.075, M('#2a6b3f', null, 1, 0.95), 0, 0.62, 0, 18); t.rotation.x = PI / 2 - 0.12; for (let i = 0; i < 10; i++) { const a = i * 0.63; sph(p, 0.03, i % 2 ? M('#c8323c', '#ff3030', 0.5) : s.BULB[i % 4], Math.cos(a) * 0.3, 0.62 + Math.sin(a) * 0.3, 0.07, 5); } box(p, 0.2, 0.12, 0.03, M('#c8323c'), 0, 0.34, 0.08); [-1, 1].forEach((sd) => { const rb = box(p, 0.05, 0.18, 0.02, M('#c8323c'), sd * 0.05, 0.22, 0.08); rb.rotation.z = sd * 0.25; }); sph(p, 0.14, s.SNOW, 0, 0.94, 0, 6).scaling.set(1.4, 0.35, 0.6); });
fest('candygate', 0.5, 'Candy cane gate', '#f6efe6', (p) => { const red = M('#c8323c', null, 1, 0.4), wh = M('#f6efe6', null, 1, 0.4); [-1, 1].forEach((sd) => { for (let i = 0; i < 9; i++) cyl(p, 0.035, 0.035, 0.08, i % 2 ? red : wh, sd * 0.42, 0.04 + i * 0.08, 0, 8); for (let i = 0; i < 6; i++) { const a = (i / 5) * PI * 0.9, s2 = sph(p, 0.037, i % 2 ? wh : red, sd * (0.42 - 0.16 + Math.cos(a) * 0.16), 0.72 + Math.sin(a) * 0.16, 0, 6); void s2; } sph(p, 0.1, S().SNOW, sd * 0.42, 0.02, 0, 5).scaling.y = 0.4; }); const bw = box(p, 0.16, 0.1, 0.03, M('#2d6b4a'), 0, 0.82, 0.02); void bw; });
fest('lightdeer', 0.35, 'Lit reindeer', '#ffe9a0', (p, r) => { const m = glowM('#fff0c0', 1.1); for (let i = 0; i < 1 + ((r() * 2) | 0); i++) { const n = node(p, i * 0.4 - 0.1, 0, i * 0.2); n.rotation.y = (r() - 0.5) * 1.2; n.scaling.setAll(0.8 - i * 0.2); const ln = (a, b) => tube(n, [V(...a), V(...b)], 0.012, m, 4); ln([0, 0.3, -0.16], [0, 0.3, 0.16]); [[-0.14], [0.14]].forEach(([z]) => { ln([0.04, 0.3, z], [0.05, 0, z]); ln([-0.04, 0.3, z], [-0.05, 0, z]); }); ln([0, 0.3, 0.16], [0, 0.48, 0.24]); ln([0, 0.48, 0.24], [0, 0.46, 0.36]); [-1, 1].forEach((sd) => { ln([0, 0.48, 0.24], [sd * 0.08, 0.62, 0.2]); ln([sd * 0.05, 0.56, 0.22], [sd * 0.1, 0.56, 0.28]); }); } pool(p, 0, 0, 1.4); });
fest('photosleigh', 0.4, 'Sleigh for photos', '#9e2a2a', (p, r) => { const red = M('#9e2a2a', null, 1, 0.4), gold = M('#d9b25a', null, 1, 0.3); box(p, 0.6, 0.16, 0.3, red, 0, 0.18, 0); box(p, 0.06, 0.3, 0.3, red, -0.3, 0.28, 0); box(p, 0.05, 0.16, 0.3, red, 0.3, 0.22, 0); box(p, 0.24, 0.03, 0.26, M('#2c4a36'), -0.12, 0.27, 0); [-1, 1].forEach((sd) => tube(p, [V(-0.36, 0.16, sd * 0.14), V(-0.3, 0.03, sd * 0.14), V(0.34, 0.03, sd * 0.14), V(0.46, 0.14, sd * 0.14), V(0.42, 0.24, sd * 0.14)], 0.012, gold, 4)); sph(p, 0.11, M('#a88b62'), 0.14, 0.32, 0, 7); for (let i = 0; i < 3; i++) box(p, 0.09, 0.08, 0.09, M(pick(['#c8323c', '#2d6b4a', '#d9b25a', '#3f6e8c'], r)), 0.02 + i * 0.07, 0.3, -0.08 + i * 0.07).rotation.y = r(); lantern(p, 0.34, 0.36, 0.12); });
fest('guardbox', 0.25, 'Toy soldier', '#23324d', (p) => { const s = S(), bl = M('#23324d', null, 1, 0.5), red = M('#c8323c', null, 1, 0.5); box(p, 0.3, 0.62, 0.04, bl, 0, 0.31, -0.13); [-1, 1].forEach((sd) => box(p, 0.04, 0.62, 0.3, bl, sd * 0.13, 0.31, 0)); const tp = cyl(p, 0, 0.26, 0.2, red, 0, 0.72, 0, 4); tp.rotation.y = PI / 4; sph(p, 0.14, s.SNOW, 0, 0.74, 0, 6).scaling.y = 0.4; for (let i = 0; i < 4; i++) { const st = box(p, 0.03, 0.62, 0.005, M('#f6efe6'), -0.09 + i * 0.06, 0.31, -0.105); st.rotation.z = 0.0; } cyl(p, 0.05, 0.055, 0.2, red, 0, 0.2, 0.02, 8); cyl(p, 0.045, 0.045, 0.1, bl, 0, 0.05, 0.02, 8); sph(p, 0.045, M('#f1c9a5'), 0, 0.34, 0.02, 6); cyl(p, 0.045, 0.05, 0.12, M('#1a1814'), 0, 0.43, 0.02, 8); box(p, 0.1, 0.02, 0.02, M('#d9b25a'), 0, 0.26, 0.07); cyl(p, 0.006, 0.006, 0.4, M('#5a3d26'), 0.08, 0.26, 0.04, 4); });
fest('luminaries', 0.4, 'Luminaries', '#ffd58a', (p, r) => { for (let i = 0; i < 5; i++) { const x = -0.5 + i * 0.25, z = Math.sin(i * 1.3) * 0.06; box(p, 0.08, 0.11, 0.08, M('#fff0c8', '#ffc560', 1.3, 0.6), x, 0.055, z).rotation.y = r(); } pool(p, 0, 0, 1.6); }, { over: 1 });
fest('giftpile', 0.4, 'Giant presents', '#c8323c', (p, r) => { [[0, 0, 0.36], [0.3, 0.12, 0.24], [-0.26, 0.16, 0.22], [0.02, 0, 0.2]].forEach(([x, z, w], i) => { const c = pick(['#c8323c', '#2d6b4a', '#3f6e8c', '#8a2a4a', '#d9b25a'], r), rb = M(pick(['#f6efe6', '#d9b25a'], r), null, 1, 0.4), y = i === 3 ? 0.36 : 0, n = node(p, x, y, z); n.rotation.y = r(); box(n, w, w * 0.8, w, M(c, null, 1, 0.5), 0, w * 0.4, 0); box(n, w + 0.01, w * 0.8 + 0.005, w * 0.14, rb, 0, w * 0.4, 0); box(n, w * 0.14, w * 0.8 + 0.005, w + 0.01, rb, 0, w * 0.4, 0); [-1, 1].forEach((sd) => { const t = torus(n, w * 0.12, w * 0.04, rb, sd * w * 0.1, w * 0.86, 0, 8); t.rotation.z = PI / 2; t.rotation.y = sd * 0.5; }); }); });
fest('northpole', 0.2, 'North Pole', '#c8323c', (p) => { const red = M('#c8323c', null, 1, 0.4), wh = M('#f6efe6', null, 1, 0.4); for (let i = 0; i < 8; i++) cyl(p, 0.03, 0.03, 0.09, i % 2 ? red : wh, 0, 0.045 + i * 0.09, 0, 8); sph(p, 0.06, glowM('#ffd98a', 0.8), 0, 0.78, 0, 8); sign(p, 'North Pole', 0.34, 0.08, '#f6efe6', '#8a1a20', 0.08, 0.56, 0.035); sph(p, 0.12, S().SNOW, 0, 0.02, 0, 5).scaling.y = 0.4; });
fest('snowglobe', 0.3, 'Snow globe', '#bfe3f2', (p) => { const s = S(), gl = M('#dff2fb', '#9fd0f0', 0.25, 0.05); gl.alpha = 0.3; cyl(p, 0.2, 0.24, 0.14, M('#6b1f26', null, 1, 0.4), 0, 0.07, 0, 14); torus(p, 0.2, 0.015, M('#d9b25a', null, 1, 0.3), 0, 0.14, 0, 16); sph(p, 0.13, s.SNOW, 0, 0.15, 0, 8).scaling.y = 0.4; const T = templates(); tree(p, T.spruce, 0, 0.16, 0.14); box(p, 0.07, 0.06, 0.06, M('#b5473a'), 0.07, 0.2, 0.03); const gb = sph(p, 0.22, gl, 0, 0.33, 0, 12); gb.isPickable = false; K.glow && K.glow.addExcludedMesh(gb); pool(p, 0, 0, 1.4); });

// ---------- nature and animals ----------
small('holly', 0.25, (p, r) => { const s = S(); for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 0.22, z = (r() - 0.5) * 0.2, k = 0.11 + r() * 0.06; sph(p, k, M('#1f4a30', null, 1, 0.6), x, k * 0.9, z, 6); sph(p, k * 0.8, s.SNOW, x, k * 1.5, z, 5).scaling.y = 0.4; } for (let i = 0; i < 9; i++) { const a = r() * 6.3; sph(p, 0.018, M('#c8323c', '#ff2020', 0.4), Math.cos(a) * 0.13, 0.08 + r() * 0.14, Math.sin(a) * 0.13, 4); } }, ['Holly bush', '#1f4a30']);
small('hedge', 0.45, (p) => { const s = S(); box(p, 0.9, 0.26, 0.18, M('#2a5a3f', null, 1, 0.95), 0, 0.13, 0); box(p, 0.92, 0.05, 0.2, s.SNOW, 0, 0.28, 0); [-0.3, 0.1, 0.36].forEach((x, i) => sph(p, 0.02, s.BULB[i], x, 0.2, 0.095, 4)); }, ['Snowy hedge', '#2a5a3f']);
small('log', 0.35, (p, r) => { const s = S(), n = node(p); n.rotation.y = r() * 3; const l = cyl(n, 0.09, 0.1, 0.7, M('#5a4030', null, 1, 0.95), 0, 0.09, 0, 8); l.rotation.z = PI / 2; cyl(n, 0.07, 0.07, 0.005, M('#c9a26a'), 0.352, 0.09, 0, 8).rotation.z = PI / 2; const br = cyl(n, 0.02, 0.03, 0.2, M('#5a4030'), -0.1, 0.2, 0.03, 5); br.rotation.x = 0.5; box(n, 0.6, 0.04, 0.12, s.SNOW, 0, 0.19, 0); for (let i = 0; i < 3; i++) { cyl(n, 0.012, 0.012, 0.03, M('#e8dcc0'), 0.1 + i * 0.07, 0.03, 0.1, 5); cyl(n, 0.03, 0.02, 0.015, M('#b5473a'), 0.1 + i * 0.07, 0.05, 0.1, 6); } }, ['Fallen log', '#5a4030']);
small('boulder', 0.4, (p, r) => { const s = S(); for (let i = 0; i < 3; i++) { const k = 0.3 - i * 0.07, x = i ? (r() - 0.5) * 0.5 : 0, z = i ? (r() - 0.5) * 0.4 : 0, m = sph(p, k, M(pick(['#7d7a74', '#6e6c68', '#8a867e'], r), null, 1, 0.95), x, k * 0.5, z, 5); m.scaling.set(1 + r() * 0.3, 0.8, 1); m.rotation.y = r() * 3; sph(p, k * 0.85, s.SNOW, x, k * 0.95, z, 5).scaling.set(1.1, 0.3, 1); } }, ['Rock outcrop', '#7d7a74']);
small('waterfall', 0.6, (p, r) => { const s = S(), rk = (x, y, z, k) => { const m = sph(p, k, M(pick(['#6e6c68', '#7d7a74', '#5e5c5a'], r), null, 1, 0.95), x, y, z, 5); m.scaling.set(1.2, 0.9, 1); m.rotation.y = r() * 3; }; rk(-0.3, 0.2, -0.1, 0.34); rk(0.3, 0.22, -0.12, 0.36); rk(0, 0.3, -0.3, 0.42); rk(-0.1, 0.62, -0.3, 0.26); rk(0.2, 0.6, -0.28, 0.24);
  for (let i = 0; i < 9; i++) { const x = -0.14 + i * 0.035, h = 0.4 + (i % 3) * 0.1 + r() * 0.08; cyl(p, 0.012, 0.03, h, s.ICE, x, 0.68 - h / 2, -0.02 + Math.abs(i - 4) * 0.01, 5); } box(p, 0.34, 0.04, 0.2, s.ICE, 0.02, 0.69, -0.12); const pd = cyl(p, 0.36, 0.36, 0.02, s.ICE, 0.02, 0.02, 0.28, 12); pd.scaling.z = 0.7; sph(p, 0.3, s.SNOW, 0.05, 0.78, -0.32, 6).scaling.y = 0.35; }, ['Frozen waterfall', '#bfe3f2']);
small('deer', 0.5, (p, r) => { deer(p, -0.1, 0, 0.4 + r(), 0.85, true); deer(p, 0.3, 0.2, -0.6 - r(), 0.7, false); if (r() < 0.5) deer(p, 0.2, -0.3, 2 + r(), 0.5, false); }, ['Deer', '#9a6a42']);
small('fox', 0.2, (p, r) => { const c = M('#c8642a', null, 1, 0.8), w = M('#f4f1ea'), n = node(p); n.rotation.y = r() * 6; sph(n, 0.05, c, 0, 0.09, 0, 6).scaling.set(0.8, 0.8, 1.7); sph(n, 0.04, c, 0, 0.14, 0.1, 6); cyl(n, 0, 0.022, 0.05, w, 0, 0.13, 0.15, 5).rotation.x = PI / 2; [-1, 1].forEach((sd) => { cyl(n, 0, 0.014, 0.035, c, sd * 0.022, 0.185, 0.09, 4); box(n, 0.014, 0.07, 0.014, M('#3a2a20'), sd * 0.025, 0.035, 0.06); box(n, 0.014, 0.07, 0.014, M('#3a2a20'), sd * 0.025, 0.035, -0.06); }); const t = sph(n, 0.035, c, 0, 0.1, -0.13, 6); t.scaling.set(0.8, 0.8, 2); sph(n, 0.025, w, 0, 0.1, -0.19, 5); }, ['Fox', '#c8642a']);
small('rabbits', 0.2, (p, r) => { for (let i = 0; i < 2 + ((r() * 2) | 0); i++) { const n = node(p, (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3); n.rotation.y = r() * 6; const c = M(pick(['#f4f1ea', '#b8a890', '#8a7a6a'], r), null, 1, 0.9); sph(n, 0.035, c, 0, 0.035, 0, 6).scaling.z = 1.3; sph(n, 0.024, c, 0, 0.065, 0.035, 5); [-1, 1].forEach((sd) => box(n, 0.008, 0.04, 0.012, c, sd * 0.01, 0.1, 0.03)); sph(n, 0.012, M('#f4f1ea'), 0, 0.035, -0.045, 4); } }, ['Rabbits', '#b8a890']);
small('robinpost', 0.12, (p, r) => { const s = S(); box(p, 0.04, 0.3, 0.04, s.WOOD, 0, 0.15, 0); box(p, 0.06, 0.02, 0.06, s.SNOW, 0, 0.31, 0); const n = node(p, 0, 0.32, 0); n.rotation.y = r() * 6; sph(n, 0.028, M('#8a5a3a'), 0, 0.028, 0, 6).scaling.z = 1.2; sph(n, 0.02, M('#d8503a', '#ff4020', 0.2), 0, 0.03, 0.018, 5); cyl(n, 0, 0.006, 0.014, M('#3a2a20'), 0, 0.04, 0.036, 4).rotation.x = PI / 2; box(n, 0.008, 0.004, 0.03, M('#6b4a2e'), 0, 0.03, -0.04); }, ['Robin', '#d8503a']);
small('owl', 0.18, (p, r) => { const s = S(), c = M('#8a6a4a', null, 1, 0.9); cyl(p, 0.07, 0.09, 0.3, M('#5a4030', null, 1, 0.95), 0, 0.15, 0, 7); sph(p, 0.08, s.SNOW, 0.02, 0.3, -0.02, 5).scaling.y = 0.3; const n = node(p, 0, 0.31, 0.01); n.rotation.y = (r() - 0.5); sph(n, 0.045, c, 0, 0.05, 0, 6).scaling.y = 1.25; sph(n, 0.04, c, 0, 0.115, 0, 6); [-1, 1].forEach((sd) => { cyl(n, 0, 0.012, 0.025, c, sd * 0.025, 0.155, 0, 4); sph(n, 0.014, glowM('#ffd23f', 0.8), sd * 0.016, 0.12, 0.034, 5); }); cyl(n, 0, 0.007, 0.015, M('#d9b25a'), 0, 0.105, 0.04, 4).rotation.x = PI / 2; sph(n, 0.035, M('#e8dcc0'), 0, 0.05, 0.02, 5).scaling.y = 1.2; }, ['Owl', '#8a6a4a']);
small('ducks', 0.25, (p, r) => { for (let i = 0; i < 3; i++) { const n = node(p, (i - 1) * 0.16 + (r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.2); n.rotation.y = r() * 6; const m = i === 0; sph(n, 0.04, M(m ? '#8a8a84' : '#8a6a4a'), 0, 0.04, 0, 6).scaling.z = 1.4; sph(n, 0.024, M(m ? '#1f553b' : '#8a6a4a', null, 1, 0.4), 0, 0.085, 0.04, 5); box(n, 0.012, 0.008, 0.025, M('#e3b23c'), 0, 0.08, 0.07); } }, ['Ducks', '#1f553b']);

group('Parks & fun', 'pond', 'sledhill', 'snowfort', 'bonfire', 'carousel', 'ferris', 'xmasmarket', 'grotto', 'nativity', 'icegarden', 'garden', 'allotment', 'churchyard');
group('Festive', 'lightarch', 'giantwreath', 'candygate', 'lightdeer', 'photosleigh', 'guardbox', 'luminaries', 'giftpile', 'northpole', 'snowglobe');
group('Nature & land', 'holly', 'hedge', 'log', 'boulder', 'waterfall', 'deer', 'fox', 'rabbits', 'robinpost', 'owl', 'ducks');
// a few of the new small things turn up in ordinary yards too
export const YARD_EXTRAS = [['robinpost', 0.25, 1, 1, 'front side'], ['cat', 0.18, 1, 1, 'door'], ['holly', 0.3, 1, 1, 'side back'], ['rabbits', 0.12, 1, 1, 'side back'], ['log', 0.12, 1, 1, 'back']];

// ---------- townsfolk with a job to do ----------
// about one walker in five carries the tools of a trade: a lamplighter's ladder, a postman's bag, a sweep's brushes, a baker's tray, or a sled on a rope
export function role(p, r) {
  if (r() > 0.2) return p; const g = p.metadata.inner, n = node(g), k = (r() * 5) | 0, wd = M('#c9a26a');
  if (k === 0) { const l = node(n, 0.12, 0.36, -0.02); l.rotation.x = 0.5; [-1, 1].forEach((sd) => box(l, 0.012, 0.6, 0.012, wd, sd * 0.045, 0, 0)); for (let i = 0; i < 6; i++) box(l, 0.09, 0.01, 0.01, wd, 0, -0.25 + i * 0.1, 0); cyl(n, 0.006, 0.006, 0.45, M('#2a2a2a'), -0.13, 0.42, 0.04, 4); sph(n, 0.025, glowM('#ffd98a', 1.4), -0.13, 0.66, 0.04, 5); }
  else if (k === 1) { box(n, 0.13, 0.11, 0.07, M('#8a5a36'), 0.1, 0.27, 0.06); const st = box(n, 0.02, 0.26, 0.012, M('#5a3a26'), 0.02, 0.4, 0.06); st.rotation.z = 0.7; box(n, 0.07, 0.05, 0.005, M('#f4efe2'), 0.1, 0.33, 0.1); cyl(n, 0.09, 0.09, 0.03, M('#23324d'), 0, 0.6, 0, 8); box(n, 0.1, 0.012, 0.06, M('#1a1814'), 0, 0.59, 0.08); }
  else if (k === 2) { cyl(n, 0.1, 0.145, 0.31, M('#1a1814'), 0, 0.29, 0, 8); cyl(n, 0.07, 0.07, 0.07, M('#1a1814'), 0, 0.62, 0, 8); const b = node(n, 0.13, 0.42, -0.02); b.rotation.z = -0.25; cyl(b, 0.006, 0.006, 0.6, M('#2a2a2a'), 0, 0, 0, 4); cyl(b, 0.05, 0.05, 0.012, M('#2a2a2a'), 0, 0.3, 0, 10); for (let i = 0; i < 6; i++) box(b, 0.1, 0.008, 0.008, M('#2a2a2a'), 0, 0.3, 0).rotation.y = i * 0.52; }
  else if (k === 3) { cyl(n, 0.1, 0.145, 0.24, M('#f4f1ea'), 0, 0.26, 0.004, 8); cyl(n, 0.07, 0.085, 0.09, M('#f4f1ea'), 0, 0.63, 0, 8); box(n, 0.24, 0.015, 0.15, M('#7a5636'), 0, 0.36, 0.17); for (let i = 0; i < 4; i++) sph(n, 0.03, M('#c8893a'), -0.075 + i * 0.05, 0.385, 0.17, 5).scaling.set(1, 0.7, 1.6); }
  else { const sl = node(n, 0, 0, -0.34); box(sl, 0.12, 0.02, 0.24, M('#b5473a'), 0, 0.05, 0); [-1, 1].forEach((sd) => box(sl, 0.012, 0.012, 0.28, M('#2a2a2a'), sd * 0.05, 0.015, 0)); box(sl, 0.09, 0.07, 0.09, M(pick(['#2d6b4a', '#d9b25a', '#3f6e8c'], r)), 0, 0.1, -0.02); tube(n, [V(0.06, 0.26, 0), V(0.03, 0.12, -0.16), V(0, 0.06, -0.24)], 0.004, M('#d9c9a0'), 3); p.scaling.setAll(0.82); }
  fuse(n); return p;
}
group('Street life', 'postbox', 'phonebox', 'signpost', 'newsstand', 'handcart', 'trough', 'hitch', 'barrelfire', 'bicycle');
void [Color3, plane, gable, hip, win, door, wreath, drift, bench, roofProfile, snowman, pots, bayWin, dormer, BACKS, VARIED, LIGHTS, style, fuse, folk, snowTop];
