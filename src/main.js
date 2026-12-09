import {
  ArcRotateCamera, Color3, Color4, DefaultRenderingPipeline, DirectionalLight, Engine, GlowLayer, HemisphericLight, ImageProcessingConfiguration, PointLight, Light, ReflectionProbe, SSAO2RenderingPipeline,
  Mesh, MeshBuilder, ParticleSystem, RenderTargetTexture, Scene, ShadowGenerator, StandardMaterial, Vector3,
} from './bjs.js';
import { K, PI, V, initKit, tex, glowTex, rng } from './kit.js';
import { templates, bird } from './models.js';
import * as lab from './models.js';
import {
  W, DEF, GROUPS, LANE, LIM, halfW, makeTerrain, hAt, terrainChanged, ribbon, addRoad, dropRoad, nearestRoad, linesChanged,
  flushTrees, autoRot, seatY, valid, why, pickSeed, natureUnder, natureOnLine, lightSnap, syncDogs, walkDogs, makeModel, pickTrade, place, removeItem, itemData, plantGrove, spawn, popTarget, walk, serialize, save, load,
  applyOp, inverseOf, newId, useStore, readStore, localKey, sharedKey,
} from './world.js';
import { genTown } from './town.js';
import { T, initTogether, createCouple, joinCouple, resume, leave, send, cursor, pending, savedSession, errorText, openShared, newShared, renameShared, deleteShared, closeShared, refreshList } from './together.js';

const $ = (s) => document.querySelector(s);
const canvas = $('#c');
const engine = new Engine(canvas, true, { stencil: true, preserveDrawingBuffer: false }, true);
const mobile = matchMedia('(pointer: coarse)').matches;
const scene = new Scene(engine);
scene.clearColor = new Color4(0.043, 0.082, 0.16, 1);
// exponential fog: the far hills and woods fade into the blue night air
scene.fogMode = Scene.FOGMODE_EXP2; scene.fogDensity = 0.0105; scene.fogColor = new Color3(0.05, 0.094, 0.19);
scene.skipPointerMovePicking = true;
initKit(scene);

// ---------- camera ----------
const camera = new ArcRotateCamera('cam', PI / 2 - 0.6, 0.95, innerWidth < innerHeight ? 52 : 36, Vector3.Zero(), scene);
camera.lowerRadiusLimit = 4; camera.upperRadiusLimit = 70; camera.lowerBetaLimit = 0.2; camera.upperBetaLimit = 1.32;
camera.wheelDeltaPercentage = 0.006; camera.useNaturalPinchZoom = true; camera.panningDistanceLimit = 32; camera.inertia = 0.7; camera.panningInertia = 0.6;
camera.angularSensibilityX = camera.angularSensibilityY = mobile ? 1300 : 1500;
// a two-finger gesture is either a pinch or a pan, never both at once, so the view doesn't twitch
{ const pi = camera.inputs.attached.pointers; if (pi) { pi.multiTouchPanAndZoom = false; pi.pinchToPanMaxDistance = 28; } }
// the ground follows the finger at any zoom: pan speed is tied to how far away the camera is
scene.onBeforeRenderObservable.add(() => { camera.panningSensibility = Math.max(8, canvas.clientHeight / (2 * camera.radius * Math.tan(camera.fov / 2)) / (1 - camera.panningInertia)); });
camera.mapPanning = true; camera.minZ = 0.1; camera.maxZ = 400;
camera.attachControl(canvas, true);

// ---------- light ----------
const hemi = new HemisphericLight('hemi', V(0, 1, 0), scene); hemi.diffuse = Color3.FromHexString('#7f97cc'); hemi.groundColor = Color3.FromHexString('#4b5d86'); hemi.specular = Color3.Black(); hemi.intensity = 0.55;
const moon = new DirectionalLight('moon', V(18, -30, -14).normalize(), scene); moon.position = V(-36, 60, 28); moon.diffuse = Color3.FromHexString('#c9d8ff'); moon.specular = Color3.FromHexString('#8090b0'); moon.intensity = 0.7;
moon.autoUpdateExtends = false; moon.orthoLeft = -36; moon.orthoRight = 36; moon.orthoTop = 36; moon.orthoBottom = -36; moon.shadowMinZ = 1; moon.shadowMaxZ = 140;
const shadow = new ShadowGenerator(2048, moon); shadow.usePercentageCloserFiltering = true; shadow.filteringQuality = ShadowGenerator.QUALITY_MEDIUM; shadow.bias = 0.0008; shadow.normalBias = 0.02; shadow.darkness = 0.35;
shadow.getShadowMap().refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
K.shadow = shadow;
const glow = new GlowLayer('glow', scene, { mainTextureFixedSize: mobile ? 192 : 256, blurKernelSize: 24 }); const GLOW = 0.38; glow.intensity = GLOW; K.glow = glow;

// ---------- sky ----------
{
  const sky = MeshBuilder.CreateSphere('sky', { diameter: 360, segments: 16, sideOrientation: Mesh.BACKSIDE }, scene);
  const m = new StandardMaterial('skym', scene); m.disableLighting = true; m.backFaceCulling = false; m.fogEnabled = false;
  m.emissiveTexture = tex(1024, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#050b18'); g.addColorStop(0.42, '#0b1630'); g.addColorStop(0.5, '#1b2a4c'); g.addColorStop(1, '#0d1830'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = rng(3); for (let i = 0; i < 1400; i++) { const y = Math.pow(r(), 1.4) * h * 0.47, a = 0.3 + r() * 0.7; x.fillStyle = `rgba(225,232,255,${a})`; const s = r() < 0.05 ? 2 : 1; x.fillRect(r() * w, y, s, s); }
  }, { wrap: false });
  sky.material = m; sky.isPickable = false; sky.infiniteDistance = true; glow.addExcludedMesh(sky); var skyMeshes = [sky];
  const md = V(-18, 30, 14).normalize().scale(150);
  const moonDisc = MeshBuilder.CreateDisc('moond', { radius: 4, tessellation: 32 }, scene); moonDisc.position = md; moonDisc.billboardMode = Mesh.BILLBOARDMODE_ALL;
  const mm = new StandardMaterial('moonm', scene); mm.disableLighting = true; mm.emissiveColor = Color3.FromHexString('#fff4dc'); mm.fogEnabled = false; moonDisc.material = mm; moonDisc.infiniteDistance = true; moonDisc.isPickable = false;
  const halo = MeshBuilder.CreatePlane('halo', { size: 34 }, scene); halo.position = md.scale(1.01); halo.billboardMode = Mesh.BILLBOARDMODE_ALL; halo.infiniteDistance = true; halo.isPickable = false;
  const hm = new StandardMaterial('halom', scene); hm.disableLighting = true; hm.emissiveColor = Color3.FromHexString('#7f94c8'); hm.opacityTexture = glowTex(); hm.fogEnabled = false; hm.alphaMode = Engine.ALPHA_ADD; halo.material = hm; glow.addExcludedMesh(halo);
  skyMeshes.push(moonDisc, halo);
}
// image-based light: the night sky itself (stars, moon and its halo) rendered once into a cube map, so every PBR surface
// picks up soft blue sky light from above and the glass, ice and baubles reflect the real sky
{
  const probe = new ReflectionProbe('nightsky', mobile ? 64 : 128, scene, true, true); probe.position = V(0, 3, 0);
  skyMeshes.forEach((m) => probe.renderList.push(m)); probe.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
  scene.environmentTexture = probe.cubeTexture; scene.environmentIntensity = 1.1;
}

// ---------- post processing ----------
// screen-space ambient occlusion grounds things where they meet: eaves, doorways, stalls on the cobbles (desktop only; it's heavy for phones)
if (!mobile && engine.webGLVersion > 1) {
  const ssao = new SSAO2RenderingPipeline('ssao', scene, { ssaoRatio: 0.5, blurRatio: 0.5 }, [camera], true);
  ssao.radius = 0.9; ssao.totalStrength = 0.8; ssao.base = 0.15; ssao.samples = 16; ssao.maxZ = 90; ssao.minZAspect = 0.4; ssao.expensiveBlur = true;
}
const pipe = new DefaultRenderingPipeline('pipe', true, scene, [camera]);
pipe.fxaaEnabled = true; pipe.samples = mobile ? 1 : 4;
pipe.imageProcessingEnabled = true; pipe.imageProcessing.toneMappingEnabled = true; pipe.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
pipe.imageProcessing.exposure = 1.12; pipe.imageProcessing.contrast = 1.12;
pipe.imageProcessing.vignetteEnabled = true; pipe.imageProcessing.vignetteWeight = 1.6; pipe.imageProcessing.vignetteColor = new Color4(0.02, 0.04, 0.1, 0);
pipe.bloomEnabled = !mobile; pipe.bloomThreshold = 0.82; pipe.bloomWeight = 0.3; pipe.bloomKernel = 48; pipe.bloomScale = 0.5;

// ---------- snow ----------
const snow = new ParticleSystem('snow', mobile ? 2500 : 5000, scene);
snow.particleTexture = glowTex(); snow.emitter = V(0, 0, 0); snow.minEmitBox = V(-40, 14, -40); snow.maxEmitBox = V(40, 24, 40);
snow.direction1 = V(-0.15, -1, -0.1); snow.direction2 = V(0.2, -1, 0.15); snow.minEmitPower = 0.7; snow.maxEmitPower = 1.1; snow.updateSpeed = 0.02;
snow.minLifeTime = 16; snow.maxLifeTime = 22; snow.emitRate = mobile ? 130 : 260; snow.minSize = 0.07; snow.maxSize = 0.16;
snow.color1 = new Color4(1, 1, 1, 0.9); snow.color2 = new Color4(0.9, 0.94, 1, 0.75); snow.colorDead = new Color4(1, 1, 1, 0);
snow.blendMode = ParticleSystem.BLENDMODE_STANDARD; snow.preWarmCycles = 220; snow.preWarmStepOffset = 8; snow.start();

// ---------- warm light rig: a handful of real lights follow you to the nearest glowing spots ----------
const NL = mobile ? 4 : 6, warm = [];
for (let i = 0; i < NL; i++) { const l = new PointLight('warm' + i, V(0, -50, 0), scene); l.diffuse = Color3.FromHexString('#ff9a45'); l.specular = Color3.FromHexString('#ffb070'); l.falloffType = Light.FALLOFF_STANDARD; l.range = 7; l.intensity = 0; warm.push(l); }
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
  const mm = new StandardMaterial('mistm' + i, scene); mm.disableLighting = true; mm.emissiveColor = Color3.FromHexString(['#d9b994', '#c9b8b0', '#b8c6e4', '#aebedf'][i]); mm.opacityTexture = K.mats.MIST.clone(); mm.opacityTexture.uScale = mm.opacityTexture.vScale = 5 + i; mm.alpha = 0.32 - i * 0.05; mm.backFaceCulling = false;
  m.material = mm; m.alphaIndex = 5; glow.addExcludedMesh(m); mist.push(m);
}
function placeMist() { let lo = 1e9; for (let x = -24; x <= 24; x += 4) for (let z = -24; z <= 24; z += 4) lo = Math.min(lo, hAt(x, z)); mist.forEach((m, i) => (m.position.y = lo + 0.15 + i * 0.35)); }

// ---------- world ----------
templates();
const terrain = makeTerrain();
const shadowMap = shadow.getShadowMap();

// ---------- UI ----------
let picked = null, design = null;
let tool = 'cottage', rotOff = 0, hover = null, armed = false, ghost = null, ghostType = null, draft = null, draftMeshes = [], touchMode = mobile, lastTap = 0;
const chips = $('#chips'), tabs = $('#tabs');
let tab = 0;
tabs.innerHTML = GROUPS.map(([g], i) => `<button class="tab" role="tab" data-i="${i}" aria-selected="${i === 0}">${g}</button>`).join('');
function showTab(i) {
  tab = i; tabs.querySelectorAll('.tab').forEach((b, k) => b.setAttribute('aria-selected', k === i));
  chips.innerHTML = GROUPS[i][1].map((k) => `<button class="chip" data-t="${k}" aria-pressed="${k === tool}"><span class="sw" style="background:${DEF[k].sw}"></span>${DEF[k].label}</button>`).join('');
  chips.scrollLeft = 0;
}
tabs.onclick = (e) => { const b = e.target.closest('.tab'); if (!b) return; showTab(+b.dataset.i); const first = GROUPS[+b.dataset.i][1][0]; if (!GROUPS[+b.dataset.i][1].includes(tool)) setTool(first); };
const isItem = (t) => !DEF[t].tool, isLine = (t) => !!DEF[t].line;
const ring = MeshBuilder.CreateTorus('ring', { diameter: 2, thickness: 0.08, tessellation: 48 }, scene);
const ringMat = new StandardMaterial('ringm', scene); ringMat.disableLighting = true; ringMat.emissiveColor = Color3.FromHexString('#ffcf7a'); ringMat.alpha = 0.85; ringMat.depthFunction = Engine.ALWAYS; ring.material = ringMat; ring.isPickable = false; ring.renderingGroupId = 1; ring.setEnabled(false); glow.addExcludedMesh(ring);

function setTool(t) {
  if (draft && t !== tool) finishDraft();
  tool = t; armed = false; rotOff = 0; if (design && design.type !== t) design = null; if (t !== 'style') closeStyle();
  const gi = GROUPS.findIndex(([, ks]) => ks.includes(t)); if (gi >= 0 && gi !== tab) showTab(gi);
  chips.querySelectorAll('.chip').forEach((c) => { const on = c.dataset.t === t; c.setAttribute('aria-pressed', on); if (on && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }); $('#erase').setAttribute('aria-pressed', t === 'erase'); $('#restyle').setAttribute('aria-pressed', t === 'style');
  if (ghost) ghost.dispose(); ghost = null; ghostType = null;
  if (isItem(t)) { ghost = makeModel(t, design ? design.sd : 5, true, design && design.cu); ghostType = t; ghost.getChildMeshes(false).forEach((m) => glow.addExcludedMesh(m)); ghost.setEnabled(false); }
  refresh(); hint();
}
const sameFamily = (k) => (LANE(tool) ? LANE(k) : !LANE(k));
function snapPt(p) { const n = nearestRoad(p.x, p.z, (k, rd) => !rd.auto && sameFamily(k)); return n && n.d < (LANE(tool) ? 1.8 : 0.9) ? { x: n.p.x, z: n.p.z, snap: 1 } : { x: p.x, z: p.z }; }
function refresh() {
  draftMeshes.forEach((m) => m.dispose()); draftMeshes = [];
  if (tool === 'style') { const it = W.items.find((i) => i.id === picked); if (ghost) ghost.setEnabled(false); ring.setEnabled(!!it); if (it) { const r = DEF[it.type].r; ring.position.set(it.x, hAt(it.x, it.z) + 0.15, it.z); ring.scaling.set(r, 1, r); ringMat.emissiveColor = Color3.FromHexString('#ffcf7a'); } return; }
  if (!hover) { ring.setEnabled(false); if (ghost) ghost.setEnabled(false); return; }
  let { x, z } = hover, rad = 0.8, col = '#ffcf7a';
  if (isItem(tool) && ghost) {
    let rot = autoRot(tool, x, z, 7) + rotOff; const sn = tool === 'lights' && lightSnap(x, z); if (sn) { x = sn.x; z = sn.z; rot = sn.rot + rotOff; }
    const ok = valid(tool, x, z, rot);
    ghost.setEnabled(true); ghost.rotation.y = rot; ghost.position.set(x, seatY(tool, x, z, rot), z);
    K.mats.GHOST.emissiveColor = Color3.FromHexString(ok ? '#ffffff' : '#ff6b6b'); rad = DEF[tool].r; col = ok ? '#ffcf7a' : '#ff6b6b';
  } else if (isLine(tool)) {
    const s = snapPt(hover); x = s.x; z = s.z; rad = s.snap ? 0.7 : 0.45; col = s.snap ? '#ffcf7a' : '#ffffff';
    const pts = draft ? (touchMode ? draft.pts : [...draft.pts, [x, z]]) : [];
    if (pts.length > 1 && Math.hypot(pts.at(-1)[0] - pts.at(-2)[0], pts.at(-1)[1] - pts.at(-2)[1]) > 0.3) draftMeshes.push(ribbon(LANE(tool) ? tool : 'path', pts, K.mats.GHOSTLINE));
  } else if (tool === 'grove') rad = 3.8; else if (tool === 'raise' || tool === 'lower') rad = 3.2; else if (tool === 'erase') col = '#ff6b6b';
  ring.setEnabled(true); ring.position.set(x, hAt(x, z) + 0.15, z); ring.scaling.set(rad, 1, rad); ringMat.emissiveColor = Color3.FromHexString(col);
}
// which action buttons make sense right now
function syncActions() {
  $('#place').hidden = !(armed && isItem(tool) && touchMode);
  $('#rot').hidden = !isItem(tool) || !!DEF[tool].nat;
  $('#undo').disabled = !draft && !W.undo.length;
}
function hint(msg) {
  const h = $('#hint'), tap = touchMode ? 'Tap' : 'Click', d = DEF[tool];
  h.textContent = msg || (design && design.type === tool ? `${tap} to place copies of your design · pick another piece to stop` : isItem(tool) && d.nat ? `${tap} to plant it · right up to the woods` : isItem(tool) ? (touchMode ? (armed ? 'Place it, or tap elsewhere to move it · Rotate turns it' : 'Tap where it should go') : 'Click to place · R turns it · it faces the nearest road')
    : isLine(tool) ? (draft ? `${draft.pts.length} point${draft.pts.length === 1 ? '' : 's'} · keep going, then Done` : tool === 'stream' ? `${tap} along the way to run a stream · lanes that cross it get a stone bridge` : `${tap} along the way to draw a ${d.label.toLowerCase()} · ends snap to what's there`)
    : tool === 'grove' ? `${tap} to plant a stand of evergreens` : tool === 'raise' ? `${tap} to lift a gentle hill` : tool === 'lower' ? `${tap} to soften the ground` : `${tap} a piece or a line to remove it`);
  h.style.opacity = 1; clearTimeout(hint.t); const keep = armed || draft; hint.t = setTimeout(() => (h.style.opacity = keep ? 1 : 0), keep ? 8000 : 4500);
  syncActions();
}
function stat() { const b = W.items.filter((i) => DEF[i.type].pop).length; $('#stat').textContent = `${villageName()} · ${b} buildings · ${W.roads.filter((r) => LANE(r.kind) && !r.auto).length} lanes · ${W.folk.length} townsfolk`; }
function draftUI() { $('#done').hidden = $('#cancel').hidden = !draft; }
function addDraftPoint(p) {
  const s = snapPt(p); if (!draft) draft = { kind: tool, pts: [] }; const last = draft.pts.at(-1);
  if (last && Math.hypot(last[0] - s.x, last[1] - s.z) < 0.7) { if (draft.pts.length >= 2) finishDraft(); return; }
  draft.pts.push([s.x, s.z]); draftUI(); refresh(); hint();
}
// every change is a step: apply it here, remember how to undo it, and share it with a partner
const touchesLand = (ops) => ops.some((o) => /^stroke|^clear|^load/.test(o.t));
function record(ops, inverse, keepUndo = true) { if (keepUndo && inverse.length) { W.undo.push(inverse); if (W.undo.length > 60) W.undo.shift(); } if (touchesLand(ops)) placeMist(); save(); touchLocal(); stat(); refresh(); send(ops); }
function commit(ops, keepUndo = true) { const inverse = ops.map(inverseOf).filter(Boolean).reverse(); ops.forEach((o) => applyOp(o, true)); record(ops, inverse, keepUndo); }
const r2 = (v) => +v.toFixed(2);
function finishDraft() { if (draft && draft.pts.length >= 2) { const pts = draft.pts.map((p) => [r2(p[0]), r2(p[1])]); commit([...natureOnLine(draft.kind, pts).map((it) => ({ t: 'item-', id: it.id })), { t: 'road+', id: newId(), v: [draft.kind, pts] }]); } draft = null; draftUI(); refresh(); stat(); hint(); }
function cancelDraft() { draft = null; draftUI(); refresh(); hint(); }
function act(p) {
  const { x, z } = p;
  if (isLine(tool)) return addDraftPoint(p);
  if (tool === 'raise' || tool === 'lower') { if (Math.abs(x) > LIM + 3 || Math.abs(z) > LIM + 3) return; commit([{ t: 'stroke+', id: newId(), v: [r2(x), r2(z), tool === 'raise' ? 1 : -1] }]); return; }
  if (tool === 'grove') { const ids = plantGrove(x, z, (Math.random() * 1e9) | 0, true, () => newId()); if (!ids.length) return hint(why('pine', x, z) || 'No room for trees there'); const ops = ids.map((id) => ({ t: 'item+', id, v: itemData(W.items.find((i) => i.id === id)) })); record(ops, ids.map((id) => ({ t: 'item-', id }))); return; }
  if (tool === 'style') { let best = null, bd = 1e9; W.items.forEach((it) => { if (!it.root.metadata.used) return; const d = Math.hypot(it.x - x, it.z - z) / (DEF[it.type].r + 0.3); if (d < 1 && d < bd) { bd = d; best = it; } }); picked = best ? best.id : null; styleUI(); return; }
  if (tool === 'erase') {
    let best = null, bd = 1e9; W.items.forEach((it) => { const d = Math.hypot(it.x - x, it.z - z) / (DEF[it.type].r + 0.3); if (d < 1 && d < bd) { bd = d; best = it; } });
    if (best) commit([{ t: 'item-', id: best.id }]);
    else { const n = nearestRoad(x, z, (k, rd) => !rd.auto); if (n && n.d < halfW(n.rd.kind) + 0.35) commit([{ t: 'road-', id: n.rd.id }]); }
    return;
  }
  let rot = autoRot(tool, x, z, 7) + rotOff, px = x, pz = z; const sn = tool === 'lights' && lightSnap(x, z); if (sn) { px = sn.x; pz = sn.z; rot = sn.rot + rotOff; }
  const no = why(tool, px, pz, rot); if (no) return hint(no);
  commit([...natureUnder(tool, px, pz, rot).map((it) => ({ t: 'item-', id: it.id })), { t: 'item+', id: newId(), v: design ? [tool, r2(px), r2(pz), +rot.toFixed(3), design.sd, design.cu] : tool === 'shop' ? [tool, r2(px), r2(pz), +rot.toFixed(3), pickSeed(tool), { trade: pickTrade() }] : [tool, r2(px), r2(pz), +rot.toFixed(3), pickSeed(tool)] }]); armed = false; hint();
}
$('#undo').onclick = () => {
  if (draft) { draft.pts.pop(); if (!draft.pts.length) draft = null; draftUI(); refresh(); hint(); return; }
  const u = W.undo.pop(); if (!u) return;
  commit(u, false);
};
const rotate = () => { rotOff += PI / 8; refresh(); };
$('#rot').onclick = rotate; $('#done').onclick = finishDraft; $('#cancel').onclick = cancelDraft;
$('#place').onclick = () => { if (armed && hover) act(hover); };
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (e.key === 'r' || e.key === 'R') rotate(); if (e.key === 'Enter' && draft) finishDraft(); if (e.key === 'Escape') { if (photo) stopPhoto(); else if (draft) cancelDraft(); else if (armed) { armed = false; refresh(); hint(); } else if (tool === 'erase') setTool(GROUPS[tab][1][0]); } if (e.target.tagName !== 'INPUT' && (e.key === 'Delete' || e.key === 'Backspace')) setTool('erase'); if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); $('#undo').click(); } });
$('#drift').onclick = (e) => { camera.useAutoRotationBehavior = !camera.useAutoRotationBehavior; if (camera.autoRotationBehavior) { camera.autoRotationBehavior.idleRotationSpeed = 0.08; camera.autoRotationBehavior.idleRotationWaitTime = 1500; camera.autoRotationBehavior.idleRotationSpinupTime = 2000; } e.currentTarget.setAttribute('aria-pressed', camera.useAutoRotationBehavior); };
// ---------- villages: several kept on this phone, and shared ones when building together ----------
const NAMES = ['Holly Hollow', 'Snowberry', 'Pinecrest', 'Frostfield', 'Candlewick', 'Evergreen Vale', 'Wintergate', 'Mistletoe Lane', 'Starfall', 'Juniper Glen', 'Hearthstone', 'Sleighbell Hill', 'Little Bramble', 'Fernwick', 'Lanternbrook', 'Cocoa Corner', 'Wrenfield', 'Hollyhock Green'];
const niceName = () => NAMES[(Math.random() * NAMES.length) | 0];
const EMPTY = () => ({ items: {}, roads: {}, strokes: {} });
let lib = (() => {
  let l = null; try { l = JSON.parse(localStorage.getItem('xv-lib')); } catch (e) { /* private mode */ }
  if (l && Array.isArray(l.local)) return l;
  l = { local: [], cur: null }; const s = savedSession();
  if (readStore(localKey('v1'))) l.local.push({ id: 'v1', name: 'My village', updated: Date.now() });
  if (s && s.token && s.room) l.cur = { shared: s.room }; else if (l.local.length) l.cur = { local: 'v1' };
  return l;
})();
const writeLib = () => { try { localStorage.setItem('xv-lib', JSON.stringify(lib)); } catch (e) { /* private mode */ } };
const curLocal = () => lib.cur && lib.cur.local && lib.local.find((v) => v.id === lib.cur.local);
const inShared = () => !!(lib.cur && lib.cur.shared);
function villageName() { if (inShared()) return (T.session && T.session.room === lib.cur.shared && T.session.title) || (T.session && (T.session.villages || []).find((v) => v.room === lib.cur.shared) || {}).name || 'Shared village'; const v = curLocal(); return v ? v.name : 'My village'; }
function touchLocal() { const v = curLocal(); if (v) { v.updated = Date.now(); writeLib(); } }
function showVillage(data, keep) { load(data, false); if (!keep) save(); W.undo = []; placeMist(); stat(); refresh(); renderVillages(); }
async function openLocal(id, data) {
  if (T.session && T.session.room) await closeShared();
  lib.cur = { local: id }; writeLib(); useStore(localKey(id));
  const d = data || readStore(localKey(id)); showVillage(d && d.items ? d : genTown(), !data && d && d.items);
}
function newLocal(name, data) { const id = newId(); lib.local.unshift({ id, name, updated: Date.now() }); return openLocal(id, data); }
async function openSharedVillage(room) { lib.cur = { shared: room }; writeLib(); await openShared(room); }

const vSheet = $('#villages'), vmsg = (t) => ($('#vl-msg').textContent = t || '');
let newKind = 'town', newWhere = 'phone', delArm = 0;
const when = (t) => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? 'Today' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function renderVillages() {
  stat();
  if (vSheet.hidden) return;
  const s = T.session, partner = s && (s.partner || 'your partner'), row = (kind, id, name, t, here) => `<button class="vrow${here ? ' here' : ''}" data-kind="${kind}" data-id="${esc(id)}"><span class="vn">${esc(name)}</span><span class="vm">${here ? 'Open now' : when(t)}</span></button>`;
  let html = '';
  if (s) html += `<h3>Shared with ${esc(partner)}</h3>` + ((s.villages || []).map((v) => row('shared', v.room, v.name, v.updated, inShared() && lib.cur.shared === v.room)).join('') || '<p class="small">None yet.</p>');
  html += '<h3>On this phone</h3>' + (lib.local.slice().sort((a, b) => b.updated - a.updated).map((v) => row('local', v.id, v.name, v.updated, lib.cur && lib.cur.local === v.id)).join('') || '<p class="small">None yet.</p>');
  $('#vl-list').innerHTML = html;
  if (document.activeElement !== $('#vl-name')) $('#vl-name').value = villageName();
  $('#vl-where').hidden = !s; if (!s) newWhere = 'phone';
  $('#vl-where-shared').textContent = s ? 'Shared with ' + partner : 'Shared';
  vSheet.querySelectorAll('[data-kind-new]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kindNew === newKind));
  vSheet.querySelectorAll('[data-where]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.where === newWhere));
  const copy = $('#vl-copy'); copy.hidden = !s; copy.textContent = inShared() ? 'Keep a copy on this phone' : `Share a copy with ${partner}`;
  $('#vl-delete').textContent = 'Delete this village';
}
const vBusy = async (b, fn) => { const label = b.textContent; b.disabled = true; try { await fn(); } catch (e) { vmsg(errorText(e)); } finally { b.disabled = false; b.textContent = label; renderVillages(); } };
$('#villages-open').onclick = () => { vmsg(''); vSheet.hidden = false; renderVillages(); refreshList(); };
$('#vl-close').onclick = () => { vSheet.hidden = true; };
vSheet.onclick = (e) => { if (e.target === vSheet) vSheet.hidden = true; };
$('#vl-list').onclick = (e) => {
  const b = e.target.closest('.vrow'); if (!b || b.classList.contains('here')) return;
  vBusy(b, async () => { if (b.dataset.kind === 'local') await openLocal(b.dataset.id); else await openSharedVillage(b.dataset.id); vSheet.hidden = true; note('Opened ' + villageName()); });
};
vSheet.querySelectorAll('[data-kind-new]').forEach((b) => (b.onclick = () => { newKind = b.dataset.kindNew; renderVillages(); }));
vSheet.querySelectorAll('[data-where]').forEach((b) => (b.onclick = () => { newWhere = b.dataset.where; renderVillages(); }));
$('#vl-new').onclick = (e) => vBusy(e.currentTarget, async () => {
  const data = newKind === 'town' ? genTown() : EMPTY(), name = niceName();
  if (newWhere === 'shared' && T.session) await newShared(name, data); else await newLocal(name, data);
  vSheet.hidden = true; note('Welcome to ' + villageName());
});
$('#vl-copy').onclick = (e) => vBusy(e.currentTarget, async () => {
  const name = villageName(), data = serialize();
  if (inShared()) await newLocal(name + ' (copy)', data); else await newShared(name, data);
  vSheet.hidden = true; note(inShared() ? `Shared ${name} with ${T.session.partner || 'your partner'}` : 'A copy is on this phone now');
});
const rename = () => {
  const name = $('#vl-name').value.trim().slice(0, 40); if (!name || name === villageName()) return;
  if (inShared()) vBusy($('#vl-name'), () => renameShared(lib.cur.shared, name)); else { const v = curLocal(); if (v) { v.name = name; writeLib(); renderVillages(); } }
};
$('#vl-name').onchange = rename; $('#vl-name').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#vl-name').blur(); } };
$('#vl-delete').onclick = (e) => {
  const b = e.currentTarget;
  if (!delArm) { delArm = setTimeout(() => { delArm = 0; b.textContent = 'Delete this village'; b.classList.remove('warn'); }, 3000); b.textContent = `Delete ${villageName()}?`; b.classList.add('warn'); return; }
  clearTimeout(delArm); delArm = 0; b.classList.remove('warn');
  vBusy(b, async () => {
    const name = villageName();
    if (inShared()) { const s = await deleteShared(lib.cur.shared); await openSharedVillage(s.room); }
    else { const id = lib.cur.local; lib.local = lib.local.filter((v) => v.id !== id); try { localStorage.removeItem(localKey(id)); } catch (er) { /* ignore */ } writeLib(); if (lib.local.length) await openLocal(lib.local.sort((a, c) => c.updated - a.updated)[0].id); else await newLocal(niceName(), genTown()); }
    note(`${name} was deleted`);
  });
};
chips.onclick = (e) => { const c = e.target.closest('.chip'); if (c) setTool(c.dataset.t); };
$('#erase').onclick = () => setTool(tool === 'erase' ? GROUPS[tab][1][0] : 'erase');
// ---------- restyle: change one building's look in place, or place more like it ----------
const CYCLE = [['roof', 'Roof', 8], ['trim', 'Trim', 7], ['form', 'Roof shape', 4], ['extra', 'Feature', 4], ['trade', 'Trade', lab.TRADES.length], ['name', 'Sign', 6], ['pots', 'Chimney pots', 3, 1]];
const FLIPS = [['up', 'Upper floor'], ['base', 'Stone base'], ['jetty', 'Overhang'], ['wing', 'Wing'], ['lead', 'Leaded windows'], ['flip', 'Mirror']];
const PITCH = [0.85, 1, 1.2];
function styleUI() {
  const it = W.items.find((i) => i.id === picked), on = tool === 'style'; document.body.classList.toggle('styling', on); $('#stylebar').hidden = !on; if (!on) return;
  $('#st-copy').disabled = !it; $('#st-tip').textContent = it ? `${DEF[it.type].label} · tap a choice to step through it` : `${touchMode ? 'Tap' : 'Click'} a building to change how it looks`;
  const u = it ? it.root.metadata.used : [], has = (k) => k === 'roof' || k === 'trim' || k === 'lead' || (k === 'trade' ? it.type === 'shop' : u.includes(k));
  $('#st-opts').innerHTML = !it ? '' : [['shuffle', 'Surprise me'], ['walls', 'Walls'], ...CYCLE.filter(([k]) => has(k)), ...(u.includes('pitch') ? [['pitch', 'Roof pitch']] : []), ...FLIPS.filter(([k]) => has(k))].map(([k, l]) => `<button class="btn${k === 'shuffle' ? ' go' : ''}" data-k="${k}">${l}</button>`).join('');
  refresh();
}
function closeStyle() { picked = null; document.body.classList.remove('styling'); $('#stylebar').hidden = true; }
$('#st-opts').onclick = (e) => {
  const b = e.target.closest('[data-k]'), it = W.items.find((i) => i.id === picked); if (!b || !it) return;
  const k = b.dataset.k, cur = { ...lab.styleOf(it.type, it.sd), ...(it.cu || {}) }; let cu = { ...(it.cu || {}) }, sd = it.sd;
  if (k === 'shuffle') { sd = pickSeed(it.type); cu = cu.trade != null ? { trade: cu.trade } : {}; }
  else if (k === 'walls') { cu.wall = ((cur.wall == null ? -1 : cur.wall) + 1) % 15; cu.st = (cur.st + 1) % 10; cu.br = (cur.br + 1) % 5; cu.sn = (cur.sn + 1) % 4; }
  else if (k === 'pitch') cu.pitch = PITCH[(PITCH.findIndex((p) => p >= cur.pitch - 0.01) + 1) % 3];
  else if (k === 'trade') cu.trade = ((cur.trade == null ? lab.TRADES.indexOf(lab.tradeOf(sd)) : cur.trade) + 1) % lab.TRADES.length;
  else { const c = CYCLE.find((x) => x[0] === k); if (c) cu[k] = ((cur[k] - (c[3] || 0) + 1) % c[2]) + (c[3] || 0); else cu[k] = !cur[k]; }
  const v = itemData(it).slice(0, 4); v.push(sd); if (Object.keys(cu).length) v.push(cu);
  commit([{ t: 'item+', id: it.id, v }]); styleUI();
};
$('#restyle').onclick = () => { if (tool === 'style') return setTool(GROUPS[tab][1][0]); setTool('style'); styleUI(); };
$('#st-done').onclick = () => setTool(GROUPS[tab][1][0]);
$('#st-copy').onclick = () => { const it = W.items.find((i) => i.id === picked); if (!it) return; design = { type: it.type, sd: it.sd, cu: it.cu }; setTool(it.type); };

// pointer input: taps place things, drags move the camera
function groundAt(e) { const r = canvas.getBoundingClientRect(); const pk = scene.pick(e.clientX - r.left, e.clientY - r.top, (m) => m === terrain); return pk && pk.hit ? pk.pickedPoint.clone() : null; }
let down = null, pointers = 0;
canvas.addEventListener('pointerdown', (e) => { pointers++; down = { x: e.clientX, y: e.clientY, t: performance.now(), multi: pointers > 1 }; });
canvas.addEventListener('pointermove', (e) => { if (down && pointers > 1) down.multi = true; if (e.pointerType !== 'mouse' || photo) return; if (touchMode) { touchMode = false; hint(); } hover = groundAt(e); refresh(); if (hover) cursor(hover.x, hover.z); });
canvas.addEventListener('pointerup', (e) => {
  pointers = Math.max(0, pointers - 1); if (!down) return; const d = down; down = null;
  if (d.multi || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 500) return;
  if (photo) { const hit = scene.pick(scene.pointerX, scene.pointerY, (m) => m.isEnabled() && m.isVisible && m.material && m.material.getClassName() === 'PBRMaterial'); const g = hit && hit.pickedPoint ? hit.pickedPoint : groundAt(e); if (g) focusOn(g); return; }
  if (tool === 'style') { // pick the building under the pointer, roof and all
    const r = canvas.getBoundingClientRect(), ray = scene.createPickingRay(e.clientX - r.left, e.clientY - r.top, null, camera); let best = null, bd = 1e9;
    W.items.forEach((it) => { if (!it.root.metadata.used) return; const c = new Vector3(it.x, it.root.position.y + 0.7, it.z).subtract(ray.origin), t = Vector3.Dot(c, ray.direction), d = c.subtract(ray.direction.scale(t)).length() / (DEF[it.type].r + 0.2); if (t > 0 && d < 1 && d < bd) { bd = d; best = it; } });
    picked = best ? best.id : null; styleUI(); return;
  }
  const p = groundAt(e); if (!p) return; cursor(p.x, p.z);
  if (e.pointerType === 'mouse') { if (isLine(tool) && draft && performance.now() - lastTap < 350) { lastTap = 0; finishDraft(); return; } lastTap = performance.now(); hover = p; act(p); return; }
  touchMode = true;
  if (isItem(tool) && !DEF[tool].nat) { if (armed && hover && Math.hypot(p.x - hover.x, p.z - hover.z) < 1.6) act(hover); else { hover = p; armed = true; refresh(); hint(); } } else { hover = p; act(p); refresh(); }
});
canvas.addEventListener('pointercancel', () => { pointers = Math.max(0, pointers - 1); down = null; });
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hover = null; refresh(); } });


// ---------- keeping big villages smooth ----------
// Details near the camera matter; far ones don't. Yard details and chimney smoke switch off with distance, and if the
// frame rate still sags the picture steps down a notch at a time (glow, then resolution, then crowd and detail range).
const fixedQ = /quality=full/.test(location.search), DPR = Math.min(devicePixelRatio, mobile ? 1.5 : 2);
const Q = { level: 0, slow: 0, decor: 45, smoke: 28, since: 0 };
let perfT = 0, photo = null;
// level 1 drops the glow (it fades out, never pops), 2 shortens detail range and thins the crowd, 3 and 4 lower the resolution: sharpness goes last
let glowT = 0;
function fadeGlow(on) {
  cancelAnimationFrame(glowT); if (on) glow.isEnabled = true;
  const step = () => { const to = on ? GLOW : 0; glow.intensity += Math.sign(to - glow.intensity) * Math.min(Math.abs(to - glow.intensity), 0.02); if (glow.intensity !== to) glowT = requestAnimationFrame(step); else if (!on) glow.isEnabled = false; };
  step();
}
function applyQuality(level) {
  if ((level < 1) !== glow.isEnabled || glow.intensity !== (level < 1 ? GLOW : 0)) fadeGlow(level < 1);
  engine.setHardwareScalingLevel(level < 3 ? 1 / DPR : level < 4 ? 1 / Math.min(DPR, 1) : 1.35);
  Q.decor = level < 2 ? (mobile ? 26 : 45) : 14; Q.smoke = level < 2 ? (mobile ? 10 : 28) : 5; W.maxFolk = level < 2 ? (mobile ? 36 : 60) : 20;
  snow.emitRate = (mobile ? 130 : 260) * (level < 2 ? 1 : 0.5); pipe.fxaaEnabled = level < 4;
}
applyQuality(0);
function perfTick(dt) {
  const cp = camera.position, far2 = Q.decor * Q.decor, smokers = [];
  for (const it of W.items) { const d2 = (it.x - cp.x) ** 2 + (it.z - cp.z) ** 2 + cp.y * cp.y; if (it.decor && it.decor.isEnabled() !== d2 < far2) it.decor.setEnabled(d2 < far2); if (it.smoke) smokers.push([d2, it]); }
  smokers.sort((a, b) => a[0] - b[0]).forEach(([, it], i) => it.smoke.forEach((ps) => { if (i < Q.smoke) { if (!ps.isStarted()) ps.start(); } else if (ps.isStarted()) ps.stop(); }));
  if (fixedQ || photo || document.hidden || Q.level >= 4 || (Q.since += dt) < 8) return;
  Q.slow = engine.getFps() < 24 ? Q.slow + dt : Math.max(0, Q.slow - dt);
  if (Q.slow > 4) { Q.level++; Q.slow = 0; Q.since = 0; if (Q.level === 3 && DPR <= 1) Q.level = 4; applyQuality(Q.level); }
}

// ---------- photo mode ----------
// The controls step aside, the camera can come down low and close, and a lens blur keeps one thing sharp:
// tap to choose what's in focus, set how soft the rest goes, zoom, and take the picture.
const pbar = $('#photobar');
function lens() {
  const b = +$('#ph-blur').value / 100, z = +$('#ph-zoom').value / 100;
  camera.fov = 0.95 - z * 0.7;
  pipe.depthOfFieldEnabled = b > 0.02; pipe.depthOfFieldBlurLevel = mobile ? 0 : 1;
  pipe.depthOfField.focalLength = 180 + z * 220; pipe.depthOfField.fStop = 1.2 + (1 - b) * (1 - b) * 14; pipe.depthOfField.lensSize = 60;
}
function focusOn(p) { photo.focus = V(p.x, p.y == null ? hAt(p.x, p.z) + 0.5 : p.y, p.z); ring.position.set(p.x, hAt(p.x, p.z) + 0.1, p.z); ring.scaling.setAll(0.5); ring.setEnabled(true); clearTimeout(photo.ringT); photo.ringT = setTimeout(() => ring.setEnabled(false), 700); }
function startPhoto() {
  if (tour) stopTour(); if (draft) finishDraft(); armed = false; hover = null; refresh();
  photo = { focus: camera.target.clone(), fov: camera.fov, beta: camera.upperBetaLimit, rad: camera.lowerRadiusLimit, ringT: 0 };
  camera.upperBetaLimit = 1.53; camera.lowerRadiusLimit = 1.6;
  document.body.classList.add('photo'); pbar.hidden = false; $('#photo').setAttribute('aria-pressed', 'true');
  applyQuality(0); lens();
}
function stopPhoto() {
  if (!photo) return; clearTimeout(photo.ringT); ring.scaling.setAll(1); ring.setEnabled(false);
  camera.fov = photo.fov; camera.upperBetaLimit = photo.beta; camera.lowerRadiusLimit = photo.rad; if (camera.beta > photo.beta) camera.beta = photo.beta; if (camera.radius < photo.rad) camera.radius = photo.rad;
  pipe.depthOfFieldEnabled = false; photo = null; document.body.classList.remove('photo'); pbar.hidden = true; $('#photo').setAttribute('aria-pressed', 'false');
  applyQuality(Q.level); Q.since = 0; refresh(); hint();
}
$('#photo').onclick = () => (photo ? stopPhoto() : startPhoto());
$('#ph-done').onclick = stopPhoto; $('#ph-blur').oninput = lens; $('#ph-zoom').oninput = lens;
$('#ph-snap').onclick = () => {
  ring.setEnabled(false); engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, 2)); engine.resize(); scene.render(); scene.render();
  canvas.toBlob(async (blob) => {
    engine.setHardwareScalingLevel(1 / DPR); engine.resize(); if (!blob) return;
    const name = villageName().replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'village', file = new File([blob], name + '.png', { type: 'image/png' });
    try { if (mobile && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: villageName() }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    $('#ptip').textContent = 'Saved ' + file.name; setTimeout(() => ($('#ptip').textContent = 'Drag to frame the shot · tap something to focus on it'), 2500);
  }, 'image/png');
};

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
function startTour() { if (photo) stopPhoto(); tour = { shot: null }; document.body.classList.add('touring'); $('#tour').setAttribute('aria-pressed', 'true'); }
function stopTour() { tour = null; document.body.classList.remove('touring'); $('#tour').setAttribute('aria-pressed', 'false'); }
$('#tour').onclick = (e) => { e.stopPropagation(); tour ? stopTour() : startTour(); };
canvas.addEventListener('pointerdown', () => { if (tour) stopTour(); }, true);

// ---------- building together ----------
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
const article = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
function describe(ops) {
  const adds = ops.filter((o) => o.t === 'item+');
  if (adds.length > 2 && adds.every((o) => DEF[o.v[0]] && DEF[o.v[0]].nat)) return 'planted a grove';
  const o = ops.find((x) => x.t === 'item+' || x.t === 'road+') || ops[0]; if (!o) return '';
  if (o.t === 'item+') return 'placed ' + article(DEF[o.v[0]] ? DEF[o.v[0]].label.toLowerCase() : 'piece');
  if (o.t === 'item-') return 'removed a piece';
  if (o.t === 'road+') return 'drew ' + article(DEF[o.v[0]] ? DEF[o.v[0]].label.toLowerCase() : 'lane');
  if (o.t === 'road-') return 'took up a lane';
  if (o.t.startsWith('stroke')) return 'shaped the land';
  if (o.t === 'clear') return 'cleared the village';
  if (o.t === 'load') return 'laid out a new village';
  return 'changed the village';
}
let noteT = 0;
function note(text) { const n = $('#note'); n.textContent = text; n.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('on'), 3200); }

// a soft ring and name tag where your partner is working
const markers = new Map();
function nameTag(name, color) {
  const t = tex(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(9,17,33,.78)'; x.beginPath(); x.roundRect(4, 8, w - 8, h - 16, 24); x.fill(); x.fillStyle = color; x.beginPath(); x.arc(30, h / 2, 9, 0, PI * 2); x.fill(); x.fillStyle = '#f4f7fb'; x.font = 'bold 28px Nunito, sans-serif'; x.textBaseline = 'middle'; x.fillText(name.slice(0, 12), 50, h / 2 + 1); }, { wrap: false, alpha: true });
  const m = new StandardMaterial('tag', scene); m.disableLighting = true; m.emissiveTexture = t; m.opacityTexture = t; m.backFaceCulling = false; m.fogEnabled = false; return m;
}
function markerFor(p) {
  let mk = markers.get(p.id); if (mk && mk.name === p.name) return mk; if (mk) { mk.ring.dispose(); mk.tag.dispose(); }
  const ring = MeshBuilder.CreateTorus('pring', { diameter: 1.6, thickness: 0.07, tessellation: 40 }, scene); const rm = new StandardMaterial('pringm', scene); rm.disableLighting = true; rm.emissiveColor = Color3.FromHexString(p.color); rm.alpha = 0.9; ring.material = rm; ring.isPickable = false;
  const tag = MeshBuilder.CreatePlane('ptag', { width: 1.6, height: 0.4 }, scene); tag.material = nameTag(p.name, p.color); tag.billboardMode = Mesh.BILLBOARDMODE_ALL; tag.isPickable = false; tag.renderingGroupId = 1; glow.addExcludedMesh(tag);
  mk = { ring, tag, name: p.name, x: p.x, z: p.z, tx: p.x, tz: p.z, seen: time }; markers.set(p.id, mk); return mk;
}
function updateMarkers(dt) {
  for (const [id, mk] of markers) {
    mk.x += (mk.tx - mk.x) * Math.min(1, dt * 6); mk.z += (mk.tz - mk.z) * Math.min(1, dt * 6); const y = hAt(mk.x, mk.z);
    const fade = Math.max(0, Math.min(1, 1 - (time - mk.seen - 10) / 3)); if (fade <= 0 || !T.session) { mk.ring.dispose(); mk.tag.dispose(); markers.delete(id); continue; }
    mk.ring.position.set(mk.x, y + 0.14, mk.z); mk.ring.scaling.setAll(1 + 0.06 * Math.sin(time * 3)); mk.ring.material.alpha = 0.9 * fade;
    mk.tag.position.set(mk.x, y + 1.6, mk.z); mk.tag.visibility = fade;
  }
}

function setupTogether() {
  const panel = $('#together'), btn = $('#tg-open');
  const show = (id) => { ['tg-solo', 'tg-shared'].forEach((k) => ($('#' + k).hidden = k !== id)); };
  const msg = (t) => ($('#tg-msg').textContent = t || '');
  const myName = () => $('#tg-name').value.trim() || (T.session && T.session.name) || '';
  try { $('#tg-name').value = localStorage.getItem('xv-name') || ''; } catch (e) { /* private mode */ }
  const inviteLink = () => { const s = T.session; const u = new URL(location.href); u.hash = 'join=' + s.code + '&from=' + encodeURIComponent(s.name); return u.toString(); };
  const fmt = (c) => c.slice(0, 4) + ' ' + c.slice(4);
  function render() {
    const s = T.session; btn.setAttribute('aria-pressed', !!s);
    if (!s) { show('tg-solo'); return; }
    show('tg-shared');
    $('#tg-title').textContent = s.partner ? `${s.name} & ${s.partner}'s village` : `${s.name}'s shared village`;
    $('#tg-who').textContent = s.partner ? (T.partnerOnline ? `${s.partner} is here with you now.` : `${s.partner} isn't in the village right now. Everything you build is saved for them.`) : 'Waiting for your partner to join. Send them the invite, or have them tap Together → Join and type the code.';
    $('#tg-code-show').textContent = fmt(s.code); $('#tg-link').textContent = inviteLink();
  }
  const open = () => { msg(''); render(); panel.hidden = false; };
  const close = () => { panel.hidden = true; };
  btn.onclick = open; $('#tg-close').onclick = close; panel.onclick = (e) => { if (e.target === panel) close(); };
  const busy = async (b, fn) => { const label = b.textContent; b.disabled = true; b.textContent = 'One moment…'; try { await fn(); } catch (e) { msg(errorText(e)); } finally { b.disabled = false; b.textContent = label; } };
  const remember = () => { try { localStorage.setItem('xv-name', myName()); } catch (e) { /* ignore */ } };
  $('#tg-start').onclick = (e) => busy(e.currentTarget, async () => { if (!myName()) { $('#tg-name').focus(); return msg('Add your name first.'); } remember(); await createCouple(myName(), serialize(), villageName()); render(); });
  $('#tg-join').onclick = (e) => busy(e.currentTarget, async () => { const c = $('#tg-code').value.replace(/[^a-z0-9]/gi, ''); if (!myName()) { $('#tg-name').focus(); return msg('Add your name first.'); } if (c.length !== 8) return msg('The couple code is 8 letters and numbers.'); remember(); await joinCouple(c, myName()); history.replaceState(null, '', location.pathname); render(); close(); note('Welcome to your shared village'); });
  $('#tg-share').onclick = async () => { const s = T.session; const text = `Come build our Christmas village with me. Open the link, or tap Together → Join and use code ${fmt(s.code)}.`; try { if (navigator.share) await navigator.share({ title: 'Christmas Village', text, url: inviteLink() }); else { await navigator.clipboard.writeText(text + ' ' + inviteLink()); msg('Invite copied.'); } } catch (e) { /* share sheet closed */ } };
  $('#tg-copy').onclick = async () => { try { await navigator.clipboard.writeText(T.session.code); msg('Code copied.'); } catch (e) { msg('Copy the code above by hand.'); } };
  $('#tg-leave').onclick = async () => { await leave(); render(); close(); note('Back in your own village'); };

  initTogether({
    onSession(sess, village, fresh) {
      if (!sess.room) return;
      lib.cur = { shared: sess.room }; writeLib(); useStore(sharedKey(sess.room));
      if (village && (fresh || canon(village) !== canon(serialize()))) showVillage(village);
      render(); renderVillages();
    },
    onCatchUp(village) { if (canon(village) !== canon(serialize())) { load(village, false); placeMist(); save(); stat(); refresh(); } },
    onRemote(ops, name) { ops.forEach((o) => applyOp(o, true)); if (touchesLand(ops)) placeMist(); save(); stat(); refresh(); const d = describe(ops); if (d) note(`${name} ${d}`); },
    onCursor(p) { const mk = markerFor(p); mk.tx = p.x; mk.tz = p.z; mk.seen = time; },
    onLeave() { if (!inShared()) return renderVillages(); if (lib.local.length) openLocal(lib.local.slice().sort((a, b) => b.updated - a.updated)[0].id); else newLocal(niceName(), genTown()); },
    onStatus() { render(); renderVillages(); const s = T.session, el = $('#tg-status'); if (!s) { el.textContent = ''; el.hidden = true; return; } el.hidden = false; if (!s.room) { el.hidden = true; return; } el.textContent = pending() ? 'Saving…' : s.partner ? (T.partnerOnline ? `● Building with ${s.partner}` : `Shared with ${s.partner}`) : 'Shared village · waiting for your partner'; el.classList.toggle('live', !!(s.partner && T.partnerOnline)); },
    onMessage(t) { note(t); },
  });

  // invite links look like #join=CODE&from=Name
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get('join')) {
    const c = h.get('join'), from = h.get('from');
    if (T.session && T.session.code === c.toUpperCase()) history.replaceState(null, '', location.pathname);
    else { $('#tg-code').value = c; open(); msg(from ? `${from} invited you to build together. Add your name and tap Join.` : 'Add your name and tap Join.'); }
  }
  resume(inShared() ? lib.cur.shared : null);
}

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
  const wf = 1.5 + 0.08 * Math.sin(time * 6.1) * Math.sin(time * 2.3); K.mats.WINS.forEach((m) => { const t = (m.metadata && m.metadata.tint) || [1, 0.8, 0.52]; m.emissiveColor.set(wf * t[0], wf * t[1], wf * t[2]); });
  for (const it of W.items) {
    if (it.born > 0) { anim = true; const k = (time - it.born) / 0.45; if (k > 0) it.root.scaling.setAll(k >= 1 ? 1 : Math.max(0.01, ease(k))); if (k >= 1) it.born = -9; }
    const md = it.root.metadata;
    if (md.star) md.star.rotation.y = time * 0.6;
    if (md.spin) md.spin.rotation.z = time * 0.45;
    if (md.tick) md.tick(time, dt);
    if (md.sway) md.sway.forEach((p, i) => { p.metadata.inner.rotation.z = Math.sin(time * 1.6 + i * 0.8) * 0.06; });
    if (md.skaters) md.skaters.forEach((s) => { s.a += dt * s.sp; s.g.position.set(Math.cos(s.a) * s.r * 1.75, 0.1, Math.sin(s.a) * s.r * 1.4); s.g.rotation.y = Math.atan2(-Math.sin(s.a) * 1.75, Math.cos(s.a) * 1.4); s.g.rotation.z = 0.1; s.g.metadata.legs.forEach((l, j) => (l.rotation.x = Math.sin(time * 3 + j * PI) * 0.4)); });
  }
  for (let i = W.dying.length - 1; i >= 0; i--) { anim = true; const it = W.dying[i], k = (time - it.dying) / 0.3; if (k >= 1) { it.root.dispose(); W.dying.splice(i, 1); } else it.root.scaling.setAll(1 - k); }
  if (time - lastSpawn > 0.6) { lastSpawn = time; const want = popTarget(); if (W.folk.length < want) { spawn(); stat(); } else if (W.folk.length > want) { W.folk.pop().g.dispose(); stat(); } }
  W.folk.forEach((f) => { if (f.g.scaling.x < 1) f.g.scaling.setAll(Math.max(0.01, Math.min(1, (time - f.t) / 0.5))); walk(f, dt, time); });
  W.sleighs.forEach((s) => { if (s.g.isEnabled()) walk(s, dt, time); });
  syncDogs(); walkDogs(dt, time); updateBirds(dt); updateTour(dt); updateMarkers(dt);
  flushTrees(); if (time - perfT > 0.5) { perfTick(time - perfT); perfT = time; } if (photo) pipe.depthOfField.focusDistance = Vector3.Distance(camera.position, photo.focus) * 1000;
  if (W.shadowDirty || anim) { shadowMap.resetRefreshCounter(); W.shadowDirty = false; }
});

// ---------- start ----------
const sess = savedSession();
if (inShared() && !(sess && sess.token)) lib.cur = null;
if (inShared()) { useStore(sharedKey(lib.cur.shared)); const d = readStore(sharedKey(lib.cur.shared)); load(d && d.items ? d : EMPTY(), false); }
else {
  if (!curLocal()) { if (!lib.local.length) lib.local.push({ id: newId(), name: niceName(), updated: Date.now() }); lib.cur = { local: lib.local[0].id }; }
  useStore(localKey(lib.cur.local)); const d = readStore(localKey(lib.cur.local));
  load(d && d.items ? d : genTown(), false); if (!(d && d.items)) save();
}
writeLib();
for (let i = 0; i < Math.min(popTarget(), 30); i++) spawn(true);
showTab(0); setTool('cottage'); stat(); placeMist();
$('#load').remove();
engine.runRenderLoop(() => scene.render());
addEventListener('resize', () => engine.resize());
window.__village = { scene, W, camera, T, genTown, commit, kit: { makeModel, DEF, lab } };
setupTogether();

// ---------- installable web app ----------
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
let installEvt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('#install').hidden = false; });
$('#install').onclick = async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; $('#install').hidden = true; };
addEventListener('appinstalled', () => { $('#install').hidden = true; });
