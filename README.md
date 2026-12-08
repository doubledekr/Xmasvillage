# Christmas Village

A meditative 3D Christmas village builder for phone and desktop, made with [Babylon.js](https://www.babylonjs.com/).

Lay out a snowy village on rolling hills: draw cobbled roads, footpaths, fences and stone walls, then place cottages, shops, an inn, a town hall, a bandstand, vendor stalls, a skating rink and trees. Bundled-up townsfolk wander the lanes, sleighs drive the roads, chimneys smoke and the windows glow under the moon.

## Playing

- **Every new village is different:** the first launch (and **Villages → A new town**) lays out a fresh town: lanes over the hills, a square with the town tree, shops near the middle, homes further out, lamps, lights and bunting, sometimes a stream, and woods around the edge. **Empty land** starts from bare snow.
- **Villages:** keep as many villages as you like. **Villages** lists the ones on this phone and, when you build together, the ones you share. Open any of them, rename the one you're in, start a new one on this phone or shared, share a copy of a private village with your partner (or keep a private copy of a shared one), and delete the ones you're done with.
- **The tray** is sorted into tabs: Homes, Shops, Town square, Street life, Lanes & water, Nature & land. The actions sit in a column at the right within thumb reach: **Place it** (after you tap a spot), **Done** / **Cancel** while drawing, **Rotate**, **Undo** and **Remove**. Keys: `R` rotate, `Enter` finish a line, `Esc` cancel, `Ctrl+Z` undo, `Delete` remove.
- **Place a piece:** pick it, then tap the ground to preview and tap again to place (one click on desktop). Trees plant with a single tap, right up to the edge of the woods. Buildings, street pieces and lanes clear any trees in their way (Undo puts them back). Buildings turn to face the nearest road; **Rotate** (or `R`) turns them further. If a spot won't work, the hint says why.
- **No two buildings alike:** each new building gets its own walls, roof form (gable, hip, gambrel), pitch, trim, windows and extras (dormers, bay windows, porches, jettied upper floors, chimney pots, hanging signs, names), chosen to look least like the ones already in town.
- **Homes:** cottage, stone cottage, log cabin, Nordic house, Georgian house, Victorian house with a turret, townhouses. **Shops:** every shop takes a trade (sweet shop, bakery, toymaker, bookshop, clockmaker, apothecary, florist, tailor, music, cobbler, candle maker, grocer, barber) with its own shopfront, window display and things outside; plus the tea shoppe, wine merchant, inn, post office, blacksmith and market stalls. **Town square:** town tree, bandstand, town hall, chapel, schoolhouse, windmill, rink, park, tree lot.
- **Things tie together:** lamp posts near each other are swagged with lit garlands, market stalls are strung with bunting, the town tree sits on a cobbled square that reaches out under its stalls and benches, homes get picket fences with a gate at the walkway, and lanes meet in smooth rounded junctions.
- **Building close:** buildings can stand shoulder to shoulder. Neighbours share one level like a terrace, get a garden wall, picket fence or hedge between them with snow drifted into the gap, and houses facing each other across a lane sometimes string lights or bunting between them.
- **Draw a lane, fence, wall or stream:** tap points along the way, then **Done** (double-click or `Enter` on desktop). Ends snap onto lanes that are already there. Where a road or path crosses a stream it gets a stone bridge.
- **Shape the land:** Raise land / Lower land.
- **Photo mode:** tap **Photo** and the controls step aside. Drag to frame the shot (the camera can come right down to street level), tap something to focus on it, set **Blur** and **Zoom**, then **Take photo** to save or share a picture.
- **Look around:** drag to orbit, pinch or scroll to zoom, two fingers (or right-drag) to pan. **Drift** slowly circles the camera. **Tour** glides between favourite spots like a postcard slideshow; tap anywhere to stop.
- Buildings get a stone walkway from the front door to the nearest road or path, plus details that suit them: bushes, woodpiles, sleds, mailboxes, snowmen (each one different), shovelled heaps, wheelbarrows, bird feeders and wooden reindeer at homes; planters, potted trees, barrels, crates and sandwich boards at shops; benches and lamps at the town hall and bandstand. These rearrange themselves as neighbours are built or removed.
- **String lights** snap to the middle of a road or path and turn to span it.
- The ground levels itself under buildings and eases lanes into gentle grades, so everything is walkable.
- Life around town: dogs out walking with their people, birds lifting off the rooftops, sparks from the chestnut brazier, flickering lanterns and mist settling in the low ground.
- **Undo** steps back; the village saves automatically in your browser.

## Building together

Tap **Together** to share one village with your partner.

- **Start our village:** enter your name; you get an 8-character couple code and an invite link. Your first shared village starts as a copy of the one on your screen. After that, **Villages** can start more shared villages, and each of you can still keep villages of your own on your phone.
- **Join:** your partner opens the invite link (or taps Together → Join and types the code) and adds their name. A couple is two people; a third person can't join.
- You see each other's pieces appear as they're placed, a ring with their name where they're working, and a note like "Kelsey placed a tea shoppe".
- Every step is saved online as it happens, so the village is there whenever either of you comes back. On a new phone, join with the same code and the same name to sign back in.
- **Sign out on this phone** returns to your own villages; the shared ones stay saved.

The shared villages live in Supabase (tables `xv_couples`, `xv_members`, `xv_villages`), reached only through the `xv_couple_create`, `xv_couple_join`, `xv_me`, `xv_op`, `xv_village_new`, `xv_village_rename` and `xv_village_delete` functions. Villages kept on a phone live in its local storage (`xv-lib` lists them). Each member's phone holds a private token; live updates use a Supabase Realtime channel per village.

## Installing as an app

- **iPhone / iPad (Safari):** Share → **Add to Home Screen**.
- **Android (Chrome):** tap **Install** in the top bar, or ⋮ → **Install app**.
- **Desktop Chrome / Edge:** the **Install** button, or the install icon in the address bar.

It runs full screen and works offline after the first visit.

## Look

Physically based materials throughout, with normal maps worked out from the painted textures, light from the night sky itself, moonlight shadows, warm lamps, ambient occlusion on desktop, exponential fog and filmic tone mapping. Conifers are layered, drooping and snow-laden. See `CLAUDE.md` for the rendering and procedural rules.

## Developing

```bash
npm install
npm run dev      # local server with hot reload
npm run build    # production build into dist/
```

Pushing to `main` builds and deploys to GitHub Pages through `.github/workflows/deploy.yml`.
In the repository settings, **Pages → Build and deployment → Source** must be set to **GitHub Actions** once.

## Code map

| File | What it holds |
| --- | --- |
| `src/main.js` | Engine, camera, moonlight and shadows, glow and post-processing, sky, snowfall, tray and input |
| `src/world.js` | Terrain heights, lanes, streams and walk graph, footprints, placing pieces, neighbour details, townsfolk and sleighs, chimney smoke, saving |
| `src/town.js` | Lays out a new starting village from a random seed |
| `src/models.js` | Procedural models: every building (with its per-seed style), square piece, tree, snowman, person and the sleigh |
| `src/kit.js` | Noise, painted canvas textures, materials, mesh helpers and `bake()` (merges each piece's meshes by material) |
| `src/bjs.js` | Babylon.js imports in one place (deep paths keep the download small) |
