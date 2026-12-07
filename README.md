# Christmas Village

A meditative 3D Christmas village builder for phone and desktop, made with [Babylon.js](https://www.babylonjs.com/).

Lay out a snowy village on rolling hills: draw cobbled roads, footpaths, fences and stone walls, then place cottages, shops, an inn, a town hall, a bandstand, vendor stalls, a skating rink and trees. Bundled-up townsfolk wander the lanes, sleighs drive the roads, chimneys smoke and the windows glow under the moon.

## Playing

- **Place a piece:** pick it from the tray, then tap the ground to preview and tap again to place (one click on desktop). Buildings turn to face the nearest road; **Rotate** (or `R`) turns them further.
- **Draw a lane, fence or wall:** tap points along the way, then **Done** (double-click or `Enter` on desktop). Ends snap onto lanes that are already there.
- **Shape the land:** Raise land / Lower land.
- **Look around:** drag to orbit, pinch or scroll to zoom, two fingers (or right-drag) to pan. **Drift** slowly circles the camera. **Tour** glides between favourite spots like a postcard slideshow; tap anywhere to stop.
- Buildings get a stone walkway from the front door to the nearest road or path, plus details that suit them: bushes, woodpiles, sleds and mailboxes at homes; planters, barrels, crates and sandwich boards at shops; benches and lamps at the town hall and bandstand.
- **String lights** snap to the middle of a road or path and turn to span it.
- The ground levels itself under buildings and eases lanes into gentle grades, so everything is walkable.
- Life around town: dogs out walking with their people, birds lifting off the rooftops, sparks from the chestnut brazier, flickering lanterns and mist settling in the low ground.
- **Undo** steps back; the village saves automatically in your browser.

## Building together

Tap **Together** to share one village with your partner.

- **Start our village:** enter your name; you get an 8-character couple code and an invite link. The shared village starts as a copy of the one on your screen.
- **Join:** your partner opens the invite link (or taps Together → Join and types the code) and adds their name. A couple is two people; a third person can't join.
- You see each other's pieces appear as they're placed, a ring with their name where they're working, and a note like "Kelsey placed a tea shoppe".
- Every step is saved online as it happens, so the village is there whenever either of you comes back. On a new phone, join with the same code and the same name to sign back in.
- **Sign out on this phone** returns to your own village; the shared one stays saved.

The shared villages live in Supabase (tables `xv_couples`, `xv_members`, `xv_villages`), reached only through the `xv_couple_create`, `xv_couple_join`, `xv_me` and `xv_op` functions. Each member's phone holds a private token; live updates use a Supabase Realtime channel per village.

## Installing as an app

- **iPhone / iPad (Safari):** Share → **Add to Home Screen**.
- **Android (Chrome):** tap **Install** in the top bar, or ⋮ → **Install app**.
- **Desktop Chrome / Edge:** the **Install** button, or the install icon in the address bar.

It runs full screen and works offline after the first visit.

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
| `src/world.js` | Terrain heights, lanes and walk graph, placing pieces, townsfolk and sleighs, chimney smoke, saving, the starting village |
| `src/models.js` | Procedural models: every building, square piece, tree, person and the sleigh |
| `src/kit.js` | Noise, painted canvas textures, materials, mesh helpers and `bake()` (merges each piece's meshes by material) |
| `src/bjs.js` | Babylon.js imports in one place (deep paths keep the download small) |
