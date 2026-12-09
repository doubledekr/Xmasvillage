// A fresh starting village for every new game: lanes laid over the hills, a town square,
// shops near the middle, homes further out, lamps, lights, a stream now and then, and woods around the edge.
import { TRADES } from './models.js';
import { DEF, LIM, halfW, hitOf, corners, quadGap, ptBox, samples, newId, pickSeed } from './world.js';
import { rng, PI } from './kit.js';

export function genTown(seed = (Math.random() * 1e9) | 0) {
  const r = rng(seed); r(); r();
  const roads = [], items = [], strokes = [], within = (x, z, m = 1.5) => Math.abs(x) < LIM - m && Math.abs(z) < LIM - m;
  const pick = (w) => { let t = r() * w.reduce((a, b) => a + b[1], 0); for (const [k, v] of w) if ((t -= v) <= 0) return k; return w[0][0]; };
  const lane = (kind, pts) => { const rd = { kind, pts: pts.filter(([x, z]) => Math.abs(x) < LIM + 0.5 && Math.abs(z) < LIM + 0.5).map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]) }; if (rd.pts.length < 2) return null; rd.s = samples(rd.pts, 0.5); roads.push(rd); return rd; };
  const tang = (rd, i) => { const n = rd.s.length, a = rd.s[Math.max(0, i - 1)], b = rd.s[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; };
  const wander = (x, z, ux, uz, len, step, amp) => { const pts = [[x, z]], ph = r() * 6, fr = 0.15 + r() * 0.2; let px = x, pz = z; for (let t = step; t <= len; t += step) { const w = Math.sin(t * fr + ph) * amp; px = x + ux * t - uz * w; pz = z + uz * t + ux * w; pts.push([px, pz]); } return pts; };

  // ---- hills ----
  for (let i = 0, n = 9 + ((r() * 6) | 0); i < n; i++) { const a = r() * PI * 2, d = 12 + r() * 15, x = Math.cos(a) * d, z = Math.sin(a) * d, dir = r() < 0.82 ? 1 : -1; strokes.push([+x.toFixed(2), +z.toFixed(2), dir]); if (r() < 0.5) strokes.push([+(x + r() * 2).toFixed(2), +(z + r() * 2).toFixed(2), dir]); }

  // ---- lanes ----
  const A = r() * PI, ux = Math.cos(A), uz = Math.sin(A), amp = 1.5 + r() * 3, fr = 0.07 + r() * 0.07, ph = r() * 6, main = [];
  for (let t = -30; t <= 30; t += 5) { const w = Math.sin(t * fr + ph) * amp; main.push([ux * t - uz * w, uz * t + ux * w]); }
  const M = lane('road', main);
  const ci = ((M.s.length / 2) + (r() - 0.5) * M.s.length * 0.25) | 0, C = M.s[ci], [tx, tz] = tang(M, ci), side = r() < 0.5 ? 1 : -1, px = -tz * side, pz = tx * side;
  const SQ = [C.x + px * 5.4, C.z + pz * 5.4];
  const branches = [lane('road', wander(C.x, C.z, -px, -pz, 14 + r() * 9, 4, 1.5))];
  if (r() < 0.7) { const i2 = Math.max(2, Math.min(M.s.length - 3, ci + (r() < 0.5 ? -1 : 1) * ((M.s.length * (0.22 + r() * 0.12)) | 0))), Q = M.s[i2], [ax, az] = tang(M, i2), sd = r() < 0.5 ? 1 : -1; branches.push(lane('road', wander(Q.x, Q.z, -az * sd, ax * sd, 10 + r() * 9, 4, 1.2))); }
  // a footpath ring around the square, joined to the road
  const a0 = Math.atan2(C.z - SQ[1], C.x - SQ[0]), ring = [[C.x + px * 1.2, C.z + pz * 1.2]];
  for (let k = 0; k <= 7; k++) { const a = a0 + 0.35 + k * (PI * 2 - 0.7) / 7; ring.push([SQ[0] + Math.cos(a) * 4.4, SQ[1] + Math.sin(a) * 4.4]); }
  ring.push([C.x + px * 1.2 + tx * 2.5, C.z + pz * 1.2 + tz * 2.5]); const RING = lane('path', ring);
  // footpaths wandering out to the edge
  for (let k = 0, n = 1 + ((r() * 2) | 0); k < n; k++) { const src = branches[(r() * branches.length) | 0] || M; if (!src) continue; const i = (src.s.length * (0.4 + r() * 0.5)) | 0, P = src.s[Math.min(i, src.s.length - 1)], [bx, bz] = tang(src, Math.min(i, src.s.length - 1)), sd = r() < 0.5 ? 1 : -1; lane('path', wander(P.x, P.z, -bz * sd, bx * sd, 8 + r() * 8, 3, 1)); }
  // a stream across one side of the valley, now and then
  if (r() < 0.55) { const b = r() * PI * 2, e = b + 1.1 + r() * 0.8, pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10, a = b + (e - b) * t, d = 30 - Math.sin(t * PI) * (9 + r() * 2); pts.push([Math.cos(a) * d, Math.sin(a) * d]); } lane('stream', pts); }
  const L = roads.filter((rd) => rd.kind !== 'fence' && rd.kind !== 'wall');

  // ---- collision against what's laid out so far ----
  const placed = [];
  const fits = (t, x, z, rot) => {
    const d = DEF[t], h = hitOf(t); if (!within(x, z, d.nat ? -5 : 1)) return false;
    const mine = h && corners(t, x, z, rot);
    for (const o of placed) {
      if (Math.abs(o.x - x) > 9 || Math.abs(o.z - z) > 9) continue; const oh = hitOf(o.t), od = DEF[o.t];
      if (mine && oh) { if (quadGap(mine, corners(o.t, o.x, o.z, o.rot)) < 0.12) return false; }
      else if (mine) { if (ptBox(h, x, z, rot, o.x, o.z) < od.r * 0.8) return false; }
      else if (oh) { if (ptBox(oh, o.x, o.z, o.rot, x, z) < d.r * 0.8) return false; }
      else if (Math.hypot(o.x - x, o.z - z) < (d.r + od.r) * (d.nat && od.nat ? 0.6 : 0.85)) return false;
    }
    for (const rd of L) { const lim = halfW(rd.kind) + (h ? 0.25 : d.street ? d.r * 0.45 : d.r * 0.8); for (const p of rd.s) { if (Math.abs(p.x - x) > 5 || Math.abs(p.z - z) > 5) continue; if ((h ? ptBox(h, x, z, rot, p.x, p.z) : Math.hypot(p.x - x, p.z - z)) < lim) return false; } }
    return true;
  };
  const put = (t, x, z, rot) => { if (!fits(t, x, z, rot)) return false; const it = { t, x, z, rot, sd: 0 }; it.sd = pickSeed(t, placed.map((o) => ({ type: o.t, sd: o.sd }))); placed.push(it); return true; };
  const face = (x, z, tx2, tz2) => Math.atan2(tx2 - x, tz2 - z);

  // ---- the square ----
  put('bigtree', SQ[0], SQ[1], r() * PI);
  const civic = [['townhall', 7.6], ['chapel', 8]];
  for (const [t, d] of civic) for (let k = 0; k < 12; k++) { const a = Math.atan2(pz, px) + (r() - 0.5) * 1.6 + (t === 'chapel' ? (r() < 0.5 ? 1.4 : -1.4) : 0), x = SQ[0] + Math.cos(a) * d, z = SQ[1] + Math.sin(a) * d; if (put(t, x, z, face(x, z, SQ[0], SQ[1]))) break; }
  const sq = ['gazebo', 'cocoa', 'chestnut', 'stall', 'stall', 'carolers', 'park', 'bench', 'bench', 'snowman'].filter((t, i) => i < 4 || r() < 0.75);
  sq.forEach((t) => { for (let k = 0; k < 14; k++) { const a = r() * PI * 2, d = (t === 'gazebo' ? 2.9 : 2.1) + r() * 1.3, x = SQ[0] + Math.cos(a) * d, z = SQ[1] + Math.sin(a) * d; if (put(t, x, z, t === 'gazebo' ? r() * PI * 2 : face(x, z, SQ[0], SQ[1]))) break; } });

  // ---- buildings along the lanes ----
  const homes = (dist) => (dist < 10 ? [['shop', 5], ['tea', 1], ['wine', 1], ['inn', 1], ['townhouses', 1.2], ['terrace', 1], ['merchant', 1.4], ['post', 0.6], ['georgian', 0.8], ['victorian', 0.6], ['bakehouse', 0.5], ['library', 0.35], ['theatre', 0.3], ['clocktower', 0.3]] : dist < 17 ? [['cottage', 2.5], ['stone', 1.6], ['thatch', 1.4], ['victorian', 1], ['georgian', 0.8], ['nordic', 1], ['terrace', 0.8], ['townhouses', 0.6], ['shop', 1], ['vicarage', 0.4], ['alms', 0.35], ['smithy', 0.4], ['school', 0.3], ['brewery', 0.3], ['firehouse', 0.25], ['stables', 0.3]] : [['cottage', 2], ['stone', 1.6], ['thatch', 1.6], ['cabin', 2], ['nordic', 1.4], ['farm', 0.5], ['windmill', 0.25], ['watermill', 0.2], ['manor', 0.2]]);
  let inns = 0; const ONCE = { post: 1, smithy: 1, school: 1, windmill: 1 };
  for (const rd of [M, ...branches, RING].filter(Boolean)) {
    for (const sd of [1, -1]) {
      let acc = 0, i = 1 + ((r() * 3) | 0);
      while (i < rd.s.length - 1) {
        const P = rd.s[i], [ax, az] = tang(rd, i), nx = -az * sd, nz = ax * sd, dist = Math.hypot(P.x - SQ[0], P.z - SQ[1]);
        if (rd === RING && sd > 0) break;
        let t = pick(homes(dist)); if ((t === 'inn' && inns > 1) || (ONCE[t] && placed.some((o) => o.t === t))) t = 'cottage';
        const h = hitOf(t), back = halfW(rd.kind) + 0.45 + r() * 1.1 + h[3], x = P.x + nx * back, z = P.z + nz * back, rot = Math.atan2(-nx, -nz);
        if (r() < 0.82 && put(t, x, z, rot)) { if (t === 'inn') inns++; acc = (h[1] - h[0]) + 0.1 + r() * 0.9; } else acc = 1;
        let moved = 0; while (moved < acc && i < rd.s.length - 1) { moved += Math.hypot(rd.s[i + 1].x - rd.s[i].x, rd.s[i + 1].z - rd.s[i].z); i++; }
      }
    }
  }
  // a rink and a tree lot somewhere near the middle
  [['rink', 0.6], ['treelot', 0.6]].forEach(([t, p]) => { if (r() > p) return; for (let k = 0; k < 30; k++) { const a = r() * PI * 2, d = 7 + r() * 9, x = SQ[0] + Math.cos(a) * d, z = SQ[1] + Math.sin(a) * d; if (put(t, x, z, r() * PI)) break; } });

  // ---- street furniture ----
  for (const rd of [M, ...branches].filter(Boolean)) {
    let s2 = 0, sd = 1; for (let i = 2; i < rd.s.length - 1; i++) { s2 += 0.5; if (s2 < 6.5) continue; const P = rd.s[i], [ax, az] = tang(rd, i), off = halfW(rd.kind) + 0.45; if (put('lamp', P.x - az * sd * off, P.z + ax * sd * off, 0)) { s2 = 0; sd = -sd; } }
  }
  RING.s.forEach((P, i) => { if (i % 9 === 4) put('lamp', P.x + (SQ[0] - P.x) * 0.12, P.z + (SQ[1] - P.z) * 0.12, 0); });
  const across = (rd, i, t) => { const P = rd.s[i], [ax, az] = tang(rd, i), it = { t, x: P.x, z: P.z, rot: Math.atan2(ax, az), sd: (r() * 1e9) | 0 }; if (!placed.some((o) => Math.hypot(o.x - it.x, o.z - it.z) < 2.2)) placed.push(it); };
  for (let k = -2; k <= 2; k++) if (k) { const i = ci + k * 5; if (i > 1 && i < M.s.length - 2) across(M, i, Math.abs(k) === 2 && r() < 0.6 ? 'bunting' : 'lights'); }
  branches.forEach((b) => b && b.s.length > 8 && across(b, 4 + ((r() * 4) | 0), r() < 0.5 ? 'lights' : 'bunting'));

  // ---- fences and walls round the back gardens ----
  for (let k = 0, n = 3 + ((r() * 3) | 0); k < n; k++) {
    const a = r() * PI * 2, d = 13 + r() * 11, x = Math.cos(a) * d, z = Math.sin(a) * d, b = a + PI / 2 + (r() - 0.5), len = 3 + r() * 4, pts = [[x, z], [x + Math.cos(b) * len * 0.5 + (r() - 0.5), z + Math.sin(b) * len * 0.5 + (r() - 0.5)], [x + Math.cos(b) * len, z + Math.sin(b) * len]];
    const ok = pts.every(([fx, fz]) => within(fx, fz) && placed.every((o) => { const oh = hitOf(o.t); return oh ? ptBox(oh, o.x, o.z, o.rot, fx, fz) > 0.6 : Math.hypot(o.x - fx, o.z - fz) > DEF[o.t].r + 0.3; }) && L.every((rd) => rd.s.every((p) => Math.hypot(p.x - fx, p.z - fz) > halfW(rd.kind) + 0.6)));
    if (ok) lane(r() < 0.55 ? 'fence' : 'wall', pts);
  }

  // ---- woods: stands of evergreens round the edge, a few trees in town ----
  for (let k = 0, n = 9 + ((r() * 5) | 0); k < n; k++) {
    const a = r() * PI * 2, d = 18 + r() * 14, cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    for (let j = 0, m = 8 + ((r() * 9) | 0); j < m * 3 && m > 0; j++) { const aa = r() * PI * 2, dd = Math.sqrt(r()) * 3.8, q = r(), t = q < 0.93 ? 'pine' : q < 0.98 ? 'bare' : 'birch'; if (put(t, cx + Math.cos(aa) * dd, cz + Math.sin(aa) * dd, r() * PI * 2)) m--; }
  }
  for (let k = 0; k < 40; k++) { const a = r() * PI * 2, d = 4 + r() * 15, q = r(); put(q < 0.75 ? 'pine' : q < 0.92 ? 'bare' : 'birch', SQ[0] * 0.4 + Math.cos(a) * d, SQ[1] * 0.4 + Math.sin(a) * d, r() * PI * 2); }

  const out = { items: {}, roads: {}, strokes: {} };
  let shopN = 0; const shop0 = (Math.random() * 97) | 0, NTRADE = TRADES.length;
  placed.forEach((o) => { const v = [o.t, +o.x.toFixed(2), +o.z.toFixed(2), +o.rot.toFixed(3), o.sd]; if (o.t === 'shop') v.push({ trade: (shopN++ * 7 + shop0) % NTRADE }); out.items[newId()] = v; });
  void 0;
  roads.forEach((rd) => { out.roads[newId()] = [rd.kind, rd.pts]; });
  strokes.forEach((st) => { out.strokes[newId()] = st; });
  return out;
}
