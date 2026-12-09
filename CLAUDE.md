# CLAUDE.md — Christmas Village

A meditative 3D Christmas village builder in Babylon.js (plain JavaScript, Vite, deep `@babylonjs/core` imports via `src/bjs.js`). Everything is procedural: no `.glb` or image assets, so the app stays small and works offline as a PWA. Deployed to GitHub Pages from `main`.

## Rendering rules
- **PBR throughout.** Lit surfaces use `PBRMaterial` via `P()` / `M()` / `texMat()` in `src/kit.js`. `StandardMaterial` is only for unlit things (sky, moon, halo, mist, glow pools, ghosts, name tags).
- **Normal maps come from the painted canvas textures** (`normalOf()`), so stone, brick, shingle, cobble and snow catch the light. Tiling textures get a random UV offset per baked building (`bake()`), so neighbours never line up.
- **Image-based light is the night sky itself**: a `ReflectionProbe` renders the sky dome, moon and halo once into `scene.environmentTexture`. There's no `.env` download.
- **Lighting:** one moon `DirectionalLight` with 2048 PCF shadows (rendered once, refreshed via `W.shadowDirty`), a hemispheric fill, and a small rig of warm `PointLight`s (standard falloff) that follow the camera to the nearest lamps and windows.
- **Post:** `DefaultRenderingPipeline` with ACES, MSAA (desktop), bloom 0.82/0.3, vignette; `SSAO2` on desktop WebGL2 only; `FOGMODE_EXP2`; `GlowLayer` for emissives.
- **Windows:** warm emissive panes in several temperatures (`WIN`, `WINWARM`, `LEAD`, curtains, tree silhouettes); about a quarter of upper windows are dim (`WINDIM`). The flicker loop in `main.js` drives `K.mats.WINS` using each material's `metadata.tint`.

## Procedural rules
- **One scale for everything.** A townsperson is 0.44 tall and a door about 0.6. Props and street pieces are sized against that through `DSCALE` (yard props) and `PSCALE` (lamps, stalls, carts) in `models.js`; give any new prop an entry rather than eyeballing it.
- **Never scale whole buildings.** Variety comes from `styleOf(type, sd)` in `models.js` (walls, roof, trim, pitch, roof form, bays, dormers, porches, chimney pots, jetties…). Add new style fields only at the end of `styleOf`, so saved villages keep their look. `pickSeed()` picks the seed least like existing buildings of the same type.
- **Restyle** (`styleUI` in `main.js`): an item may carry `cu`, a small object of style overrides (any `styleOf` field, plus `wall` and `trade`), saved as the sixth entry of its data. `buildPiece(type, sd, cu)` merges it over the seed's style and records which fields the builder read (`metadata.used`), so the bar only offers choices that do something. Changes are ordinary `item+` ops on the same id.
- **Everything is seeded** (`rng()` in `kit.js`); an item's `sd` is saved and synced, so both partners see the same building.
- **Footprints:** buildings declare `foot` (graded pad and plinth) and `hit` (local x0, x1, z0, z1, covering eaves, chimneys and porches) in `DEF` (`world.js`). Placement checks use the hit boxes.
- **Props:** `decorate()` fills sockets (`front`, `side`, `back`, `door`) from `TYPE_REC` / `TRADE_REC` / `RECIPES`: hero props with optional filler clusters, avoiding walls, lanes and neighbours. `ties()` and `neighbourLinks()` join things up: garlands between lamps, bunting between stalls, the cobbled square, picket fences, walls and hedges between close houses, and lights strung across lanes.
- **Shops** pick a trade from `tradeOf(sd)`, which sets the sign, awning, painted shopfront, window display and the props outside.
- **Moving parts:** a piece may set `root.metadata.tick = (time, dt) => …` (clock hands, carousel, ferris wheel, sledders, skaters, lighthouse beam). Put the moving meshes under a node passed through `fuse()` in `more.js` so each costs one draw call.
- **New shops get their trade from `pickTrade()`** (the least common one in the village), stored as `cu.trade`; `tradeOf(sd)` only ever returns the first thirteen so older villages keep their shops.
- **Trees:** conifers are layered drooping tiers with snow on each (`evergreenTpl`); the forest ring uses thin instances.

## Code map
| File | What it holds |
| --- | --- |
| `src/main.js` | Engine, camera, lights, IBL, post, sky, snowfall, warm light rig, tray/tabs, input, Villages and Together sheets |
| `src/world.js` | Terrain and grading, lanes/streams/bridges/junction aprons, footprints, placement, decorating and ties, townsfolk, sleighs, ops and saving |
| `src/models.js` | Every building, trade, prop, tree, person and the sleigh; `styleOf`, `bayWin`, roof forms |
| `src/kit.js` | Painted canvas textures, PBR materials, mesh helpers, `bake()` |
| `src/more.js` | The bigger library: extra shop trades (`trade()`), homes (`house()`), town buildings (`civic()`), parks and rides (`park()`), festive pieces (`fest()`), small props and animals (`small()`), townsfolk roles. Each helper registers the builder, its `DEF` entry, recipe, back wall and menu group in one call |
| `src/town.js` | A new random starting village |
| `src/together.js` | Couples sharing villages through Supabase (RPCs `xv_*`, realtime channel per village) |

## Working on it
- `npm run build`, then `npx vite preview --port 4173`. Check with Playwright screenshots (swiftshader); `window.__village` exposes `{ scene, W, camera, T, genTown, commit }`.
- Every change to a village is an op (`item+`, `item-`, `road+`, `road-`, `stroke+`, `stroke-`, `clear`, `load`) applied locally, pushed onto undo and sent to the partner. New features should go through ops so they sync.
- **Draw calls are the budget.** `bake()` folds every plain-coloured part (flat `M()` materials) into one vertex-coloured mesh per building; planted trees are thin instances (`treeRoot` / `flushTrees` in `world.js`, one host mesh per tree shape, each with its own geometry); yard details and chimney smoke switch off with distance (`perfTick` in `main.js`); and a governor steps quality down when the frame rate sags (`applyQuality`). Add `?quality=full` to the URL to hold full quality when testing.
- **Photo mode** (`startPhoto` in `main.js`) uses the pipeline's depth of field; focus follows a picked point.
- Keep phones in mind: SSAO, MSAA and bloom are desktop-only, and heavy rebuilds are local (`rebuildLines(x, z)`, `decorateSoon`).
