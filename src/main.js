import {
  ArcRotateCamera, Color3, Color4, DefaultRenderingPipeline, DirectionalLight, Engine, GlowLayer, HemisphericLight, ImageProcessingConfiguration, PointLight,
  Mesh, MeshBuilder, ParticleSystem, RenderTargetTexture, Scene, ShadowGenerator, StandardMaterial, Vector3,
} from './bjs.js';
import { K, PI, V, initKit, tex, glowTex, rng } from './kit.js';
import { templates, bird } from './models.js';
import {
  W, DEF, GROUPS, LANE, LIM, halfW, makeTerrain, hAt, terrainChanged, ribbon, addRoad, dropRoad, nearestRoad, linesChanged,
  autoRot, seatY, valid, lightSnap, syncDogs, walkDogs, makeModel, place, removeItem, itemData, plantGrove, spawn, popTarget, walk, serialize, save, loadSaved, load, DEFAULT,
} from './world.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#c');
const engine = new Engine(canvas, true, { stencil: true, preserveDrawingBuffer: false }, true);
const mobile = matchMedia('(pointer: coarse)').matches;
engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, mobile ? 1.5 : 2));
const scene = new Scene(engine);
scene.clearColor = new Color4(0.043, 0.082, 0.16, 1);
scene.fogMode = Scene.FOGMODE_LINEAR; scene.fogStart = 40; scene.fogEnd = 100; scene.fogColor = new Color3(0.05, 0.094, 0.19);
scene.skipPointerMovePicking = true;
initKit(scene);

// ---------- camera ----------
const camera = new ArcRotateCamera('cam', PI / 2 - 0.6, 0.95, innerWidth < innerHeight ? 52 : 36, Vector3.Zero(), scene);
camera.lowerRadiusLimit = 4; camera.upperRadiusLimit = 70; camera.lowerBetaLimit = 0.2; camera.upperBetaLimit = 1.32;
camera.wheelDeltaPercentage = 0.01; camera.pinchDeltaPercentage = 0.004; camera.panningSensibility = 60; camera.panningDistanceLimit = 32; camera.inertia = 0.85;
camera.mapPanning = true; camera.minZ = 0.1; camera.maxZ = 400;
camera.attachControl(canvas, true);

// ---------- light ----------
const hemi = new HemisphericLight('hemi', V(0, 1, 0), scene); hemi.diffuse = Color3.FromHexString('#7f97cc'); hemi.groundColor = Color3.FromHexString('#4b5d86'); hemi.specular = Color3.Black(); hemi.intensity = 0.55;
const moon = new DirectionalLight('moon', V(18, -30, -14).normalize(), scene); moon.position = V(-36, 60, 28); moon.diffuse = Color3.FromHexString('#c9d8ff'); moon.specular = Color3.FromHexString('#8090b0'); moon.intensity = 0.7;
moon.autoUpdateExtends = false; moon.orthoLeft = -36; moon.orthoRight = 36; moon.orthoTop = 36; moon.orthoBottom = -36; moon.shadowMinZ = 1; moon.shadowMaxZ = 140;
const shadow = new ShadowGenerator(2048, moon); shadow.usePercentageCloserFiltering = true; shadow.filteringQuality = ShadowGenerator.QUALITY_MEDIUM; shadow.bias = 0.0008; shadow.normalBias = 0.02; shadow.darkness = 0.35;
shadow.getShadowMap().refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
K.shadow = shadow;
const glow = new GlowLayer('glow', scene, { mainTextureFixedSize: mobile ? 256 : 512, blurKernelSize: 48 }); glow.intensity = 1.05; K.glow = glow;

// ---------- sky ----------
{
  const sky = MeshBuilder.CreateSphere('sky', { diameter: 360, segments: 16, sideOrientation: Mesh.BACKSIDE }, scene);
  const m = new StandardMaterial('skym', scene); m.disableLighting = true; m.backFaceCulling = false; m.fogEnabled = false;
  m.emissiveTexture = tex(1024, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#050b18'); g.addColorStop(0.42, '#0b1630'); g.addColorStop(0.5, '#1b2a4c'); g.addColorStop(1, '#0d1830'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = rng(3); for (let i = 0; i < 1400; i++) { const y = Math.pow(r(), 1.4) * h * 0.47, a = 0.3 + r() * 0.7; x.fillStyle = `rgba(225,232,255,${a})`; const s = r() < 0.05 ? 2 : 1; x.fillRect(r() * w, y, s, s); }
  }, { wrap: false });
  sky.material = m; sky.isPickable = false; sky.infiniteDistance = true; glow.addExcludedMesh(sky);
  const md = V(-18, 30, 14).normalize().scale(150);
  const moonDisc = MeshBuilder.CreateDisc('moond', { radius: 4, tessellation: 32 }, scene); moonDisc.position = md; moonDisc.billboardMode = Mesh.BILLBOARDMODE_ALL;
  const mm = new StandardMaterial('moonm', scene); mm.disableLighting = true; mm.emissiveColor = Color3.FromHexString('#fff4dc'); mm.fogEnabled = false; moonDisc.material = mm; moonDisc.infiniteDistance = true; moonDisc.isPickable = false;
  const halo = MeshBuilder.CreatePlane('halo', { size: 34 }, scene); halo.position = md.scale(1.01); halo.billboardMode = Mesh.BILLBOARDMODE_ALL; halo.infiniteDistance = true; halo.isPickable = false;
  const hm = new StandardMaterial('halom', scene); hm.disableLighting = true; hm.emissiveColor = Color3.FromHexString('#7f94c8'); hm.opacityTexture = glowTex(); hm.fogEnabled = false; hm.alphaMode = Engine.ALPHA_ADD; halo.material = hm; glow.addExcludedMesh(halo);
}

// ---------- post processing ----------
const pipe = new DefaultRenderingPipeline('pipe', true, scene, [camera]);
pipe.fxaaEnabled = true; pipe.samples = mobile ? 1 : 4;
pipe.imageProcessingEnabled = true; pipe.imageProcessing.toneMappingEnabled = true; pipe.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
pipe.imageProcessing.exposure = 1.0; pipe.imageProcessing.contrast = 1.12;
pipe.imageProcessing.vignetteEnabled = true; pipe.imageProcessing.vignetteWeight = 1.6; pipe.imageProcessing.vignetteColor = new Color4(0.02, 0.04, 0.1, 0);
pipe.bloomEnabled = !mobile; pipe.bloomThreshold = 0.8; pipe.bloomWeight = 0.45; pipe.bloomKernel = 48; pipe.bloomScale = 0.5;

// ---------- snow ----------
const snow = new ParticleSystem('snow', mobile ? 2500 : 5000, scene);
snow.particleTexture = glowTex(); snow.emitter = V(0, 0, 0); snow.minEmitBox = V(-40, 14, -40); snow.maxEmitBox = V(40, 24, 40);
snow.direction1 = V(-0.15, -1, -0.1); snow.direction2 = V(0.2, -1, 0.15); snow.minEmitPower = 0.7; snow.maxEmitPower = 1.1; snow.updateSpeed = 0.02;
snow.minLifeTime = 16; snow.maxLifeTime = 22; snow.emitRate = mobile ? 130 : 260; snow.minSize = 0.07; snow.maxSize = 0.16;
snow.color1 = new Color4(1, 1, 1, 0.9); snow.color2 = new Color4(0.9, 0.94, 1, 0.75); snow.colorDead = new Color4(1, 1, 1, 0);
snow.blendMode = ParticleSystem.BLENDMODE_STANDARD; snow.preWarmCycles = 220; snow.preWarmStepOffset = 8; snow.start();

// ---------- warm light rig: a handful of real lights follow you to the nearest glowing spots ----------
const NL = mobile ? 4 : 6, warm = [];
for (let i = 0; i < NL; i++) { const l = new PointLight('warm' + i, V(0, -50, 0), scene); l.diffuse = Color3.FromHexString('#ff9a45'); l.specular = Color3.Black(); l.range = 7; l.intensity = 0; warm.push(l); }
const lightCap = (m) => { if ('maxSimultaneousLights' in m) m.maxSimultaneousLights = NL + 2; };
scene.materials.forEach(lightCap); scene.onNewMaterialAddedObservable.add(lightCap);
let lightTick = 0;
function assignLights() {
  const c = camera.target, spots = [];
  for (const it of W.items) { const L = it.root.metadata.lights; if (!L || !L.length || it.born > 0) continue; it.root.computeWorldMatrix(true); for (const p of L) { const w = Vector3.TransformCoordinates(p, it.root.getWorldMatrix()); spots.push([Vector3.DistanceSquared(w, c) * (it.type === 'lamp' ? 1.6 : 1), w, it.type]); } }
  spots.sort((a, b) => a[0] - b[0]);
  warm.forEach((l, i) => { const sp = spots[i]; if (!sp) { l.intensity = 0; return; } l.position.copyFrom(sp[1]); l.intensity = sp[2] === 'lamp' ? 0.4 : sp[2] === 'bigtree' || sp[2] === 'gazebo' ? 0.55 : 0.5; l.range = sp[2] === 'lamp' ? 4.5 : 6; });
}

// ---------- valley mist: soft layers that pool in the low ground ----------
const mist = [];
for (let i = 0; i < 4; i++) {
  const m = MeshBuilder.CreateGround('mist' + i, { width: 150, height: 150 }, scene); m.isPickable = false;
  const mm = new StandardMaterial('mistm' + i, scene); mm.disableLighting = true; mm.emissiveColor = Color3.FromHexString('#b8c6e4'); mm.opacityTexture = K.mats.MIST.clone(); mm.opacityTexture.uScale = mm.opacityTexture.vScale = 5 + i; mm.alpha = 0.32 - i * 0.05; mm.backFaceCulling = false;
  m.material = mm; m.alphaIndex = 5; glow.addExcludedMesh(m); mist.push(m);
}
function placeMist() { let lo = 1e9; for (let x = -24; x <= 24; x += 4) for (let z = -24; z <= 24; z += 4) lo = Math.min(lo, hAt(x, z)); mist.forEach((m, i) => (m.position.y = lo + 0.15 + i * 0.35)); }

// ---------- world ----------
templates();
const terrain = makeTerrain();
const shadowMap = shadow.getShadowMap();

// ---------- UI ----------
let tool = 'stone', rotOff = 0, hover = null, armed = false, ghost = null, ghostType = null, draft = null, draftMeshes = [], touchMode = mobile, lastTap = 0;
const chips = $('#chips');
chips.innerHTML = GROUPS.map(([g, ks]) => (g ? `<span class="grp">${g}</span>` : '') + ks.map((k) => { const d = DEF[k], sw = k === 'erase' ? 'background:transparent;border:2px dashed #ff8a8a' : `background:${d.sw}`; return `<button class="chip" data-t="${k}"><span class="sw" style="${sw}"></span>${d.label}</button>`; }).join('')).join('');
const isItem = (t) => !DEF[t].tool, isLine = (t) => !!DEF[t].line;
const ring = MeshBuilder.CreateTorus('ring', { diameter: 2, thickness: 0.08, tessellation: 48 }, scene);
const ringMat = new StandardMaterial('ringm', scene); ringMat.disableLighting = true; ringMat.emissiveColor = Color3.FromHexString('#ffcf7a'); ringMat.alpha = 0.85; ringMat.depthFunction = Engine.ALWAYS; ring.material = ringMat; ring.isPickable = false; ring.renderingGroupId = 1; ring.setEnabled(false); glow.addExcludedMesh(ring);

function setTool(t) {
  if (draft && t !== tool) finishDraft();
  tool = t; armed = false; rotOff = 0;
  chips.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c.dataset.t === t));
  $('#rot').hidden = !isItem(t);
  if (ghost) ghost.dispose(); ghost = null; ghostType = null;
  if (isItem(t)) { ghost = makeModel(t, 5, true); ghostType = t; ghost.getChildMeshes(false).forEach((m) => glow.addExcludedMesh(m)); ghost.setEnabled(false); }
  refresh(); hint();
}
const sameFamily = (k) => (LANE(tool) ? LANE(k) : !LANE(k));
function snapPt(p) { const n = nearestRoad(p.x, p.z, (k, rd) => !rd.auto && sameFamily(k)); return n && n.d < (LANE(tool) ? 1.8 : 0.9) ? { x: n.p.x, z: n.p.z, snap: 1 } : { x: p.x, z: p.z }; }
function refresh() {
  draftMeshes.forEach((m) => m.dispose()); draftMeshes = [];
  if (!hover) { ring.setEnabled(false); if (ghost) ghost.setEnabled(false); return; }
  let { x, z } = hover, rad = 0.8, col = '#ffcf7a';
  if (isItem(tool) && ghost) {
    let rot = autoRot(tool, x, z, 7) + rotOff; const sn = tool === 'lights' && lightSnap(x, z); if (sn) { x = sn.x; z = sn.z; rot = sn.rot + rotOff; }
    const ok = valid(tool, x, z);
    ghost.setEnabled(true); ghost.rotation.y = rot; ghost.position.set(x, seatY(tool, x, z, rot), z);
    K.mats.GHOST.emissiveColor = Color3.FromHexString(ok ? '#ffffff' : '#ff6b6b'); rad = DEF[tool].r; col = ok ? '#ffcf7a' : '#ff6b6b';
  } else if (isLine(tool)) {
    const s = snapPt(hover); x = s.x; z = s.z; rad = s.snap ? 0.7 : 0.45; col = s.snap ? '#ffcf7a' : '#ffffff';
    const pts = draft ? (touchMode ? draft.pts : [...draft.pts, [x, z]]) : [];
    if (pts.length > 1 && Math.hypot(pts.at(-1)[0] - pts.at(-2)[0], pts.at(-1)[1] - pts.at(-2)[1]) > 0.3) draftMeshes.push(ribbon(LANE(tool) ? tool : 'path', pts, K.mats.GHOSTLINE));
  } else if (tool === 'grove') rad = 3.6; else if (tool === 'raise' || tool === 'lower') rad = 3.2; else if (tool === 'erase') col = '#ff6b6b';
  ring.setEnabled(true); ring.position.set(x, hAt(x, z) + 0.15, z); ring.scaling.set(rad, 1, rad); ringMat.emissiveColor = Color3.FromHexString(col);
}
function hint(msg) {
  const h = $('#hint'), tap = touchMode ? 'Tap' : 'Click', d = DEF[tool];
  h.textContent = msg || (isItem(tool) ? (touchMode ? (armed ? 'Tap again to place · Rotate to turn it' : 'Tap where it should go, then tap again') : 'Click to place · R turns it · it faces the nearest road')
    : isLine(tool) ? (draft ? `${draft.pts.length} point${draft.pts.length === 1 ? '' : 's'} · keep going, then Done` : `${tap} along the way to draw a ${d.label.toLowerCase()} · ends snap to what's there`)
    : tool === 'grove' ? `${tap} to plant a mixed stand of trees` : tool === 'raise' ? `${tap} to lift a gentle hill` : tool === 'lower' ? `${tap} to soften the ground` : `${tap} a piece or a line to remove it`);
  h.style.opacity = 1; clearTimeout(hint.t); const keep = armed || draft; hint.t = setTimeout(() => (h.style.opacity = keep ? 1 : 0), keep ? 8000 : 4500);
}
function stat() { const b = W.items.filter((i) => DEF[i.type].pop).length; $('#stat').textContent = `${b} buildings · ${W.roads.filter((r) => LANE(r.kind) && !r.auto).length} lanes · ${W.folk.length} townsfolk`; }
function draftUI() { $('#done').hidden = $('#cancel').hidden = !draft; }
function addDraftPoint(p) {
  const s = snapPt(p); if (!draft) draft = { kind: tool, pts: [] }; const last = draft.pts.at(-1);
  if (last && Math.hypot(last[0] - s.x, last[1] - s.z) < 0.7) { if (draft.pts.length >= 2) finishDraft(); return; }
  draft.pts.push([s.x, s.z]); draftUI(); refresh(); hint();
}
function finishDraft() { if (draft && draft.pts.length >= 2) { const rd = addRoad(draft.kind, draft.pts); W.undo.push({ op: 'road', id: rd.id }); linesChanged(); save(); } draft = null; draftUI(); refresh(); stat(); hint(); }
function cancelDraft() { draft = null; draftUI(); refresh(); hint(); }
function act(p) {
  const { x, z } = p;
  if (isLine(tool)) return addDraftPoint(p);
  if (tool === 'raise' || tool === 'lower') { if (Math.abs(x) > LIM + 3 || Math.abs(z) > LIM + 3) return; W.strokes.push([+x.toFixed(2), +z.toFixed(2), tool === 'raise' ? 1 : -1]); W.undo.push({ op: 'stroke' }); terrainChanged(); placeMist(); save(); refresh(); return; }
  if (tool === 'grove') { const ids = plantGrove(x, z, (Math.random() * 1e9) | 0, true); if (ids.length) W.undo.push({ op: 'add', ids }); else hint('No room for trees there'); save(); stat(); refresh(); return; }
  if (tool === 'erase') {
    let best = null, bd = 1e9; W.items.forEach((it) => { const d = Math.hypot(it.x - x, it.z - z) / (DEF[it.type].r + 0.3); if (d < 1 && d < bd) { bd = d; best = it; } });
    if (best) { W.undo.push({ op: 'rm', items: [itemData(best)] }); removeItem(best, true); }
    else { const n = nearestRoad(x, z, (k, rd) => !rd.auto); if (n && n.d < halfW(n.rd.kind) + 0.35) { W.undo.push({ op: 'unroad', k: n.rd.kind, pts: n.rd.pts }); dropRoad(n.rd); linesChanged(); } }
    save(); stat(); refresh(); return;
  }
  let rot = autoRot(tool, x, z, 7) + rotOff, px = x, pz = z; const sn = tool === 'lights' && lightSnap(x, z); if (sn) { px = sn.x; pz = sn.z; rot = sn.rot + rotOff; }
  if (!valid(tool, px, pz)) return hint('Not enough room there');
  const it = place(tool, px, pz, rot, null, true); W.undo.push({ op: 'add', ids: [it.id] }); armed = false; save(); stat(); refresh(); hint();
}
$('#undo').onclick = () => {
  if (draft) { draft.pts.pop(); if (!draft.pts.length) draft = null; draftUI(); refresh(); hint(); return; }
  const u = W.undo.pop(); if (!u) return;
  if (u.op === 'add') W.items.filter((i) => u.ids.includes(i.id)).forEach((i) => removeItem(i, true));
  else if (u.op === 'rm') u.items.forEach((d) => place(...d, true));
  else if (u.op === 'road') { const rd = W.roads.find((r) => r.id === u.id); if (rd) dropRoad(rd); linesChanged(); }
  else if (u.op === 'unroad') { addRoad(u.k, u.pts); linesChanged(); }
  else if (u.op === 'stroke') { W.strokes.pop(); terrainChanged(); }
  else if (u.op === 'clear') load(u.data, true);
  save(); stat(); refresh();
};
const rotate = () => { rotOff += PI / 8; refresh(); };
$('#rot').onclick = rotate; $('#done').onclick = finishDraft; $('#cancel').onclick = cancelDraft;
addEventListener('keydown', (e) => { if (e.key === 'r' || e.key === 'R') rotate(); if (e.key === 'Enter' && draft) finishDraft(); if (e.key === 'Escape' && draft) cancelDraft(); if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); $('#undo').click(); } });
$('#drift').onclick = (e) => { camera.useAutoRotationBehavior = !camera.useAutoRotationBehavior; if (camera.autoRotationBehavior) { camera.autoRotationBehavior.idleRotationSpeed = 0.08; camera.autoRotationBehavior.idleRotationWaitTime = 1500; camera.autoRotationBehavior.idleRotationSpinupTime = 2000; } e.currentTarget.setAttribute('aria-pressed', camera.useAutoRotationBehavior); };
let clearArm = 0;
$('#clear').onclick = (e) => {
  const b = e.currentTarget;
  if (!clearArm) { clearArm = setTimeout(() => { clearArm = 0; b.textContent = 'Clear'; b.classList.remove('warn'); }, 3000); b.textContent = 'Clear all?'; b.classList.add('warn'); return; }
  clearTimeout(clearArm); clearArm = 0; b.textContent = 'Clear'; b.classList.remove('warn'); W.undo.push({ op: 'clear', data: serialize() }); load({ items: [], roads: [], strokes: [] }, true); save(); stat();
};
chips.onclick = (e) => { const c = e.target.closest('.chip'); if (c) setTool(c.dataset.t); };

// pointer input: taps place things, drags move the camera
function groundAt(e) { const r = canvas.getBoundingClientRect(); const pk = scene.pick(e.clientX - r.left, e.clientY - r.top, (m) => m === terrain); return pk && pk.hit ? pk.pickedPoint.clone() : null; }
let down = null, pointers = 0;
canvas.addEventListener('pointerdown', (e) => { pointers++; down = { x: e.clientX, y: e.clientY, t: performance.now(), multi: pointers > 1 }; });
canvas.addEventListener('pointermove', (e) => { if (down && pointers > 1) down.multi = true; if (e.pointerType !== 'mouse') return; if (touchMode) { touchMode = false; hint(); } hover = groundAt(e); refresh(); });
canvas.addEventListener('pointerup', (e) => {
  pointers = Math.max(0, pointers - 1); if (!down) return; const d = down; down = null;
  if (d.multi || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 500) return;
  const p = groundAt(e); if (!p) return;
  if (e.pointerType === 'mouse') { if (isLine(tool) && draft && performance.now() - lastTap < 350) { lastTap = 0; finishDraft(); return; } lastTap = performance.now(); hover = p; act(p); return; }
  touchMode = true;
  if (isItem(tool)) { if (armed && hover && Math.hypot(p.x - hover.x, p.z - hover.z) < 1.6) act(hover); else { hover = p; armed = true; refresh(); hint(); } } else { hover = p; act(p); }
});
canvas.addEventListener('pointercancel', () => { pointers = Math.max(0, pointers - 1); down = null; });
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hover = null; refresh(); } });

// ---------- birds lifting off the rooftops ----------
const birds = []; let nextFlock = 8;
function updateBirds(dt) {
  nextFlock -= dt;
  if (nextFlock < 0) {
    nextFlock = 18 + Math.random() * 25; const homes = W.items.filter((i) => DEF[i.type].pop);
    const h = homes[(Math.random() * homes.length) | 0];
    if (h) { const dir = Math.random() * PI * 2; for (let i = 0; i < 4 + ((Math.random() * 4) | 0); i++) { const b = bird(); b.position.set(h.x + (Math.random() - 0.5) * 1.2, h.root.position.y + 1.8 + Math.random() * 0.5, h.z + (Math.random() - 0.5) * 1.2); const a = dir + (Math.random() - 0.5) * 0.6, sp = 2.2 + Math.random(); birds.push({ g: b, v: V(Math.sin(a) * sp, 0.9 + Math.random() * 0.6, Math.cos(a) * sp), life: 0, ph: Math.random() * 6, delay: Math.random() * 0.8 }); } }
  }
  for (let i = birds.length - 1; i >= 0; i--) {
    const b = birds[i]; if (b.delay > 0) { b.delay -= dt; continue; } b.life += dt;
    b.g.position.addInPlace(b.v.scale(dt)); b.v.y *= 1 - dt * 0.3; b.g.rotation.y = Math.atan2(b.v.x, b.v.z);
    const f = Math.sin(b.life * 18 + b.ph) * 0.9; b.g.metadata.wings.forEach((w, j) => (w.rotation.z = j ? -f : f));
    if (b.life > 12) { b.g.dispose(); birds.splice(i, 1); }
  }
}

// ---------- postcard tour: the camera glides between favourite spots ----------
let tour = null;
const lerpAng = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
function nextShot() {
  const pool = W.items.filter((i) => DEF[i.type].pop || ['bigtree', 'gazebo', 'rink', 'cocoa', 'treelot', 'carolers', 'chestnut'].includes(i.type));
  const it = pool[(Math.random() * pool.length) | 0]; if (!it) return null;
  return { from: { t: camera.target.clone(), r: camera.radius, a: camera.alpha, b: camera.beta }, to: { t: V(it.x, it.root.position.y + 0.8, it.z), r: 5 + Math.random() * 6, a: it.rot + PI / 2 + (Math.random() - 0.5) * 1.4, b: 1.05 + Math.random() * 0.2 }, k: 0, hold: 0 };
}
function updateTour(dt) {
  if (!tour) return;
  if (!tour.shot) { tour.shot = nextShot(); if (!tour.shot) return stopTour(); }
  const sh = tour.shot;
  if (sh.k < 1) { sh.k = Math.min(1, sh.k + dt / 3.5); const e = sh.k * sh.k * (3 - 2 * sh.k); camera.target = Vector3.Lerp(sh.from.t, sh.to.t, e); camera.radius = sh.from.r + (sh.to.r - sh.from.r) * e; camera.alpha = lerpAng(sh.from.a, sh.to.a, e); camera.beta = sh.from.b + (sh.to.b - sh.from.b) * e; }
  else { sh.hold += dt; camera.alpha += dt * 0.05; camera.radius -= dt * 0.08; if (sh.hold > 8) tour.shot = null; }
}
function startTour() { tour = { shot: null }; document.body.classList.add('touring'); $('#tour').setAttribute('aria-pressed', 'true'); }
function stopTour() { tour = null; document.body.classList.remove('touring'); $('#tour').setAttribute('aria-pressed', 'false'); }
$('#tour').onclick = (e) => { e.stopPropagation(); tour ? stopTour() : startTour(); };
canvas.addEventListener('pointerdown', () => { if (tour) stopTour(); }, true);

// ---------- loop ----------
const ease = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
let lastSpawn = 0, time = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05); time += dt; W.now = time; let anim = false;
  snow.emitter = camera.target.clone();
  K.mats.BULB.forEach((m, i) => { const v = 0.55 + 0.45 * Math.sin(time * 1.8 + i * 1.7); m.emissiveColor = m.metadata.base.scale(0.4 + v); });
  const lf = 1.05 + 0.12 * Math.sin(time * 9.3) * Math.sin(time * 4.1 + 1) + 0.05 * Math.sin(time * 23); K.mats.LANTERN.emissiveColor.set(lf, lf * 0.77, lf * 0.38);
  if (time - lightTick > 0.5) { lightTick = time; assignLights(); }
  mist.forEach((m, i) => { m.material.opacityTexture.uOffset = time * (0.004 + i * 0.002); m.material.opacityTexture.vOffset = time * (0.0025 - i * 0.001); });
  const wf = 1.5 + 0.08 * Math.sin(time * 6.1) * Math.sin(time * 2.3); K.mats.WINS.forEach((m) => m.emissiveColor.set(wf, wf * 0.8, wf * 0.52));
  for (const it of W.items) {
    if (it.born > 0) { anim = true; const k = (time - it.born) / 0.45; if (k > 0) it.root.scaling.setAll(k >= 1 ? 1 : Math.max(0.01, ease(k))); if (k >= 1) it.born = -9; }
    const md = it.root.metadata;
    if (md.star) md.star.rotation.y = time * 0.6;
    if (md.sway) md.sway.forEach((p, i) => { p.metadata.inner.rotation.z = Math.sin(time * 1.6 + i * 0.8) * 0.06; });
    if (md.skaters) md.skaters.forEach((s) => { s.a += dt * s.sp; s.g.position.set(Math.cos(s.a) * s.r * 1.75, 0.1, Math.sin(s.a) * s.r * 1.4); s.g.rotation.y = Math.atan2(-Math.sin(s.a) * 1.75, Math.cos(s.a) * 1.4); s.g.rotation.z = 0.1; s.g.metadata.legs.forEach((l, j) => (l.rotation.x = Math.sin(time * 3 + j * PI) * 0.4)); });
  }
  for (let i = W.dying.length - 1; i >= 0; i--) { anim = true; const it = W.dying[i], k = (time - it.dying) / 0.3; if (k >= 1) { it.root.dispose(); W.dying.splice(i, 1); } else it.root.scaling.setAll(1 - k); }
  if (time - lastSpawn > 0.6) { lastSpawn = time; const want = popTarget(); if (W.folk.length < want) { spawn(); stat(); } else if (W.folk.length > want) { W.folk.pop().g.dispose(); stat(); } }
  W.folk.forEach((f) => { if (f.g.scaling.x < 1) f.g.scaling.setAll(Math.max(0.01, Math.min(1, (time - f.t) / 0.5))); walk(f, dt, time); });
  W.sleighs.forEach((s) => { if (s.g.isEnabled()) walk(s, dt, time); });
  syncDogs(); walkDogs(dt, time); updateBirds(dt); updateTour(dt);
  if (W.shadowDirty || anim) { shadowMap.resetRefreshCounter(); W.shadowDirty = false; }
});

// ---------- start ----------
const saved = loadSaved();
load(saved && saved.items ? saved : DEFAULT, false);
if (!(saved && saved.items)) save();
for (let i = 0; i < Math.min(popTarget(), 30); i++) spawn(true);
setTool('stone'); stat(); placeMist();
$('#load').remove();
engine.runRenderLoop(() => scene.render());
addEventListener('resize', () => engine.resize());
window.__village = { scene, W, camera };

// ---------- installable web app ----------
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
let installEvt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('#install').hidden = false; });
$('#install').onclick = async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; $('#install').hidden = true; };
addEventListener('appinstalled', () => { $('#install').hidden = true; });
