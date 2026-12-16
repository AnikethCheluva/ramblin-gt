# GT Simulator — contracts for everyone who writes code here

Read `DESIGN.md` first (the user's words, palette, mechanics). This file is how the code fits together.
Plain ES modules + three.js r187 (import map: `three`, `three/addons/`). No build step in development.

## Rules
1. **Own your files only.** Each agent owns the files listed for it below. Never edit, revert or reformat anyone
   else's file, and never edit `src/core/*`, `src/main.js`, `index.html`, `src/landmarks/index.js`, `tools/*`,
   `DESIGN.md` or this file. If you need a change there, describe it (exact code) in your final report.
2. **No commits, no git, no package installs, no accounts or logins, nothing downloaded gets executed, no
   third-party models, textures, photos or fonts copied into the project** (the UI agent may add one OFL font).
3. **Test what you build** with the headless snapshot tool (below), from where a person would stand. Look at your
   own snapshots with the Read tool. A change you did not snapshot is not done.
4. **Budgets**: see "Frame and memory budgets". Your part is listed in the ownership table. Bench before and after
   (`--bench`). One shared material per kind of thing; merge static geometry; instance repeats. Never allocate per
   frame in hot loops (reuse vectors).
5. **Every world material is made with `ctx.look.litMaterial` / `unlitMaterial`** so light, shadow, fog and the
   tone curve match. No MeshStandardMaterial / Lambert / Phong, no three.js lights, no `scene.fog`, no PBR, no
   normal maps, no photo textures. Small procedural or canvas textures are fine.
6. **Shade keeps hue**, everything fogs, night is deep navy with warm lights. Colours as sRGB hex in code,
   converted with `ctx.look.lin(hex)` / `linV(hex)` (they return linear values).
7. **No `sin()` hashes in fragment shaders.** Use `hash2(cell)` / `vnoise(p)` / `fbm3(p)` (texture based).
8. The machine is small (8 cores, 16 GB, nearly full disk). Run one snapshot at a time, 960x540 unless you need
   more, and delete scratch files you make. Put scratch files under your scratchpad, never in the project.
9. Clearly unofficial: no Georgia Tech seal or official logos. GT colours and names are fine.
10. Files in `assets/` load with page-relative URLs (`'./assets/fonts/x.woff2'`), never via `import.meta.url`:
    the production build (`npm run build`, esbuild into `dist/`) moves every module.

## Running and testing
- A static server runs at `http://localhost:5173/` (no-cache). If it is down, start your own on another port:
  `node tools/serve.mjs 5190` (pick 5180-5199) and stop it when done.
- Snapshot / bench / boot check (its own headless Chrome each call, safe in parallel):
  ```
  node tools/snap.mjs "http://localhost:5173/?snap&play&only=ground,buildings&cam=X,Y,Z,LX,LY,LZ&hour=16.5" out.png --w 960 --h 540 [--bench] [--check] [--eval "<async js body>"] [--mobile]
  ```
  It waits for `rb.ready`, runs `--eval`, renders a few frames, prints `info` (draw calls, triangles, errors) and
  console errors, writes the PNG. `--check` exits 1 on any console error.
- URL parameters: `play` (skip the title), `snap` (preserve drawing buffer, report shader errors), `only=a,b` (load only these modules;
  `landmarks` loads all landmarks), `lm=key1,key2` (only these landmarks), `spawn=x,z[,yawDeg]`,
  `cam=x,y,z,lookX,lookY,lookZ` (fixed camera), `hour=0..24`, `martat=<seconds>` (stops the MARTA clock there), `q=low|medium|high`, `mode=walk|wreck|buzz`,
  `dbg` (on-screen input and errors for phones, and shader errors), `noshare` (every landmark keeps its own GL program:
  if a landmark looks wrong only without it, the fault is in `src/core/share.js`).
  Without `snap` or `dbg` a shader that does not compile fails silently, so always check with `snap`.
- Debug handles on `window.rb`: `ctx`, `tp(x,z,yawDeg)`, `tpLatLon(lat,lon,yawDeg)`, `cam(x,y,z,lx,ly,lz)` /
  `cam(null)`, `hour(h)`, `mode(name)`, `play()`, `frames(n)` (renders n frames synchronously),
  `bench(n)` -> `{ms, calls, tris, shadowCalls, shadowTris, programs}`, `info()` (the same counts and more),
  `layer(name, visible)`, `layers()`. `calls` and `tris` are the main pass alone; the shadow pass is counted beside
  them; `programs` is the number of different GL programs in one frame, both passes (counting it runs a frame or two).
- Module errors are isolated: a throwing module is logged to `ctx.errors` and skipped, the rest still runs.

## Frame and memory budgets (High, whole game)
| What | Limit | December 2026, worst of the standard views |
|---|---|---|
| Main pass at spawn | 170 calls, 2.2M triangles | 161 calls, 1.54M (night, day) |
| Main pass anywhere | 264 calls, 3.2M triangles | 264 calls, 2.85M (far west); downtown up to 263 and 2.72M |
| Shadow pass | 90 calls, 0.60M triangles | 61 calls, 0.52M; with a low sun (18:36) up to 90 and 0.61M. Other players come on top, about 2,500 triangles each and no calls: 0.79M with 38 in view |
| Different GL programs in a frame | 85 (the M1's frame time jumps at about 95) | 51 |
| Frame at 2433x1520 on an M1 Pro | 5 ms on a street, 8 ms anywhere | 3.7 to 5.0 ms; the Fox 6.0 ms |
| GPU buffers / textures (phones: "Memory on phones") | 220 MB / 340 MB | 201 / 324 MB; 229 / 327 MB after a tour of the whole map. A room's sign textures leave the GPU when you leave it; 353 / 390 MiB with both regions in |
| JS heap after a collection (MiB: CDP HeapProfiler.collectGarbage four times, then Runtime.getHeapUsage usedSize / 1048576) / live canvases | 140 MiB, 165 MiB with downtown / 75 MB | 114 MiB, 146 MiB with downtown / 57 MB |
| Download, gzipped | JavaScript up to the first frame 1.40 MB (rooms, MARTA, downtown and the outer roads load later and do not count: `AFTER` in tools/build.mjs), data 0.95 MB | 1.344 MB in 15 files (gzip -9) / 0.957 MB; downtown 0.22 MB of data on top |

Standard views: spawn by day and night, Tech Tower, street level at (725,755) and (210,268), the Fox
`cam=1180,50,300,1105,36,225`, `cam=1150,55,600,1050,40,500`, `cam=1300,110,2000,1100,20,1200`, the far west
`cam=-2112,7,-1205,-2000,10,-1205`, the Connector `cam=612,25,-80,612,5,-600`. Trust the counts more than the ms.

How the frame stays inside them (main.js, `src/core/share.js`, `src/core/shadow.js`):
- **Shared programs.** After the landmarks are built, `shareMaterials` writes the shaders of several landmark materials
  into one program, as `if (uBody == 0) {...} else if (uBody == 1) {...}`. You write a landmark's shader as before. It
  is left alone when its `vertexPars` or `fragmentPars` contain `#if`. After boot do not replace a landmark material's
  `uniforms` object or its shader text, and keep a uniform's value in the object you passed in (`u.value = ...`):
  a uniform can have another name in the shared program, so never look one up with `material.uniforms.uMine`.
- **Draw order.** Opaque objects go front to back within a `renderOrder`, the ground layer last. Characters have
  `renderOrder` 4 and contact discs 3: an opaque thing that must draw over a disc needs a higher one.
- **Small things.** A single mesh smaller than 0.25% of its distance (radius; about 8 pixels across at full size) leaves
  layer 0 and comes back at 0.3%. Small things spread wide in one mesh: give `userData.size`, the radius of one of them. Do not use `layers` for your own hiding; use `visible`.
- **Shadows of what stands still.** At the end of boot `shadow.bake` gathers every landmark, building and signal mesh
  over 20 m in radius that uses the default depth material into shadow-only meshes by square (190 to 760 m). From then
  on its own mesh casts nothing, so a mesh that moves, hides or changes must be under 20 m in radius, be added to the
  scene outside `build`, or bring its own depth material; `uncastShadow` on a baked mesh does nothing.
- **Squares.** `src/core/cells.js` cuts every still mesh that reaches across the map into squares of 128 m and draws only
  those in view, in one call. The shadow map and the squares share `src/core/view.js`.
- **First frame.** Behind the loading screen `src/core/warm.js` draws everything once into one pixel, a few programs at a
  time, so nothing uploads while the player looks round and the page stays alive with cold shaders. Just before it,
  normals and colours of landmarks and signals become 16-bit numbers, and after it their sign canvases shrink to 1x1.
  A landmark texture is painted once, in `build`; it cannot be repainted later. main.js calls
  `await breathe()` (`src/core/breathe.js`) between two modules, so one `build` is one pause: keep it short.
- **Bundles.** `npm run build` packs ten modules or landmarks into a file, in the order of the lists in main.js and
  `src/landmarks/index.js`: add new ones at the end, so that a release changes few files. What loads later (rooms, MARTA,
  the multiplayer kit) comes by `import('./x.js')`, with a literal path in single quotes or the build does not find it.
- **Textures.** A mask of which the shader reads one channel gets `tex.format = THREE.RedFormat` (a quarter of the memory).

### Memory on phones
An iPhone closes a page that holds too much. Counted together in MiB: JS heap, array buffers, GL buffers and GL textures (canvases come
on top). Emulated phone 390x844, December 2026, after a collection (the perf scripts' `mem.mjs`):

| | Start | Ponce (east side in) | Five Points (both regions in) | Campus again |
|---|---|---|---|---|
| High (before: 697, 937, 1140, 1117) | 436 | 560 | 630 | 580 |
| Low (before: 686, 927, 1132, 1106) | 370 | 492 | 552 | 501 |

`test/memory.test.js` holds the sizes of one vertex, one sign sheet and one shelved buffer. The rest is for you to measure.
- **`ctx.lean`**, fixed for the life of the page: 0 computer, 1 phone, 2 phone that starts on Low (chosen, or the page died before). At 2
  there is no antialiasing, so `alphaToCoverage` materials drop whole pixels (`uGrain`, look.js).
- **Arrays.** After the first frame a still mesh has no arrays left in the page (`freeArrays`, share.js; its bounding box and sphere
  stay), so nothing may read or change `attribute.array` later. A mesh of which somebody does gets `userData.keep = true`.
- **Shelf** (`ctx.shelf`, core/shelf.js; computers too, null only where the browser cannot deflate). `pack(meshes)` makes a pack,
  `want(pack, on)` fetches it or puts it away, `pack.up` says whether it can be drawn, `await settle([pack])` waits (for everything,
  or for that pack). Away means compressed in the page and off the graphics card. Street blocks, signals, both regions (and the campus' far picture of each while it is shown), shadow squares and rooms
  use it. `ctx.ground.blocks` lists `{ m, pack, box }` by place. Draw a pack only while it is `up`. Never pack a mesh whose attributes
  another mesh draws with (`ground:outer`). Colliders and heights never ask the shelf.
- **After a jump** (any `'teleport'`) a phone keeps the last picture, at most 2.5 s, while something wanted is still on its way
  (`ctx.holding()`, main.js): never the far picture or a street missing near the player. Draw nothing on the canvas meanwhile (it
  would show black): the shelf's `put` draws into a pixel of its own. Map travel stays dark until then. `rb.bench` right after
  `rb.tp` on a phone counts nothing: wait for `ctx.holding()` to be false.
- **Regions** on a phone load only near (`walkIn`), and go off the graphics card 8 s after the player is 100 m past that; their far
  picture stays until they are back on it.
- **Sign textures** are halved on a phone and smaller still on Low (`sheetSize`). `tex.userData.fine = true` is for one that is
  read from close by (only a sheet four times as big shrinks); `tex.userData.open = true` for one that several landmarks write on.
  Shaders ask `textureSize`, never a fixed number.
- **Buildings** keep their colours in one texture of looks (`ctx.buildings.looks`); a vertex holds only the number of its look (28
  bytes). Streets take 32 bytes a vertex (`roadGeometry`, ground.js).
- `collide.trim()` after many colliders were added gives back the room the lists had to grow.

## Graphics settings (`src/core/quality.js`, tested by `test/quality.test.js`)
- One table of presets (`presets`), one list of what Auto takes away (`STEPS`), and `resolve()`, which makes `ctx.quality` of
  them and of the rows set by hand. A row set by hand always wins. Auto never steps under `?snap`; `?q=low` sets a preset for that page only.
- Auto starts with High on every computer (phones: `startPreset`). It goes down only under 25 frames a second for 4 s. It
  comes up a step after 20 s at 45 frames a second or more, or 40 s at 29 or more (a screen held at 30). Where that step was
  too much within a minute, the next try waits 60 s, then 180 s; a step that lasted a minute sets this back to 20 s, so a slow
  spell never leaves the game stuck low. It saves nothing but how many visits in a row failed at once.
- Lost graphics (main.js) write the save key `quality`: the next visit starts at Low and says so in a toast, also where a
  Quality was chosen by hand. That choice stays saved and counts again in the visit after, or at once when Quality is set.
- Sharpness by hand: 100 % is the full picture on every preset, 75 % and 50 % are a share of what the preset shows.
  `ctx.quality.seen` is what is shown now as a share of the full sharpness.
- People off: no crowd (npcs.js); students that a game takes (`ctx.npcs.take`) are still there. Traffic off: no street cars and
  no highway vehicles. Both stay loaded, so they come back at once. New crowds and vehicles must read `ctx.quality.people` / `.traffic`.
- Trees `simple`: lower tree tiers nearer, small tufts, short tree shadows, and street ribbons and signals further off than 350 m
  are not drawn (meshes with `userData.thin`, cells.js), except in squares with a bridge, whose deck has no paint of its own.

## Coordinates and conventions
- Metres. Origin = centre of Tech Green (33.77466, -84.39733), ground there y ≈ 0.3 (datum: y = NAVD88 elevation − 284.1 m). +x east, +z south, y up.
  `ctx.proj(lat, lon) -> [x, z]`, `ctx.unproj(x, z) -> [lat, lon]`.
- `yaw` is a compass heading in radians: 0 = facing north (-z), pi/2 = east (+x). Facing vector =
  `(sin(yaw), 0, -cos(yaw))`. Models are built facing -z (north) at rest; place them with `object.rotation.y = -yaw`.
- Ground height: `ctx.heightAt(x, z)` (terrain only) or `ctx.collide.groundAt(x, z, y)` (terrain, roofs, decks).
- The detailed regions (`RECTS` in `src/regions/rects.js`: 0 downtown, 1 the east side with Krog Street, Ponce, the Fourth Ward
  Park and the BeltLine) load while you play. The engine is `src/regions/regions.js`, what is special about one is in
  `downtown.js` and `eastside.js`; `ctx.downtown` and `ctx.eastside` hold their state. ground.js and buildings.js run again for
  each with `ctx.region` set: a new street rule there holds in every region. Only downtown has `region.decks`.
  A street that crosses the east side's edge is drawn on both sides of it: `src/regions/seam.js` gives the region the campus' line and
  width there. outer_roads.js must not read the region's ground (`ground.ownAt`), or the strips depend on what loaded first.
- The terrain grid is 5 m and spans x −2400..4280, z −2720..2640 (the data ends at x 3680, data.js widens it for the east side); read
  `ctx.terrain.x0 / z0 / xMax / zMax`, never hard-code ±2400. OSM outer data still stops at ±2.4 km.
- `ctx.terrain.gridGeometry(i0, j0, i1, j1, step)` builds meshes that match
  `heightAt` exactly (vertex (i, j) is at x = x0 + i*dx, z = z0 + j*dx). `ctx.terrain.ringStats(ring)` gives
  min / median / max ground under a footprint.

## World data (`ctx.world`; (c) OpenStreetMap contributors, ODbL)
The game loads `data/world.v2.bin.gz` and `data/terrain.v2.bin.gz`, packed from `data/world.json` and
`data/terrain.bin.gz` by `python3 tools/bake.py pack`: run that after every edit of world.json by hand.
`python3 tools/bake.py world` rebakes only the world from `data/raw` (`osm_street.json` and `osm_parts.json`, each with
its query in a `.q` file, hold the street details and the building parts). `python3 tools/bake.py streets` (needs shapely)
adds the streets round downtown that `data/downtown.json` and `data/eastside.json` have and the world lacks, and the
streetcar's streets east of it (`TRACK_STREETS`); it ends a full bake by itself, and running it twice changes nothing. A change of the packed layout needs a new
number in `V` (bake.py), in the `manifest.v2.json` name (data.js) and in `MANIFEST` (tools/build.mjs), so that no old
cached file meets the new decoder.

All rings are flat `Float32Array [x0, z0, x1, z1, ...]` in metres, not closed, outer rings with positive signed
area `0.5 * sum(x_i z_{i+1} - x_{i+1} z_i)`, holes negative. Outward normal of an outer edge (dx, dz) is
`normalize(dz, -dx)`.
- `buildings[]`: `{ id ('w123' / 'r456', OSM way/relation), ring, holes, h (height above pad, m), mh (min height,
  for parts), roofH, levels, type (OSM building tag), name, roof (roof:shape), roofColor, color, material, amenity,
  part (is a building:part), campus (inside the GT campus polygon), outer (far skyline building), cx, cz, area,
  y0 (lowest ground under the outline), pad (median ground), top (= pad + h), bottom (= pad + mh) }`.
  Outlines that contain parts have `hasParts`; parts have `of` (their outline id). Draw the parts and skip such
  outlines; collision uses the outline.
- `roads[]`: `{ id, kind (OSM highway value), name, width, pts (polyline), surface, bridge, tunnel, layer, lanes,
  oneway, footway }`. Tunnels are not drawn. Bridges span the I-75/85 Downtown Connector trench: the terrain under
  them is the trench floor, so bridge decks must be built level between their ends (see ground).
  Street details, where the source has them: `turnLane, turnF, turnB` (turn lanes), `mph`, `cycle` (0 none, 1 / 2 a
  two-way cycle track along the left / right kerb, 3 a protected one-way lane at the right kerb), `inL` / `inR` (metres
  of the carriageway that bike, parking and cycle lanes take left / right of the travel lanes), `track`, `buffer`,
  `sharrow`, `diagonal`, `busLanes`, `signal`, `island`, `calming`.
- `stops[]` (stop and yield signs): `{ x, z, heading, all, yield, way }`. `busStops[]`: `{ x, z, name, shelter, bench }`.
- `areas[]`: `{ id, kind, name, ring, holes, tag }`, kind one of: water, wood, pitch, track, stadium, grass,
  playground, parking, bridge, plaza, sand, dirt, campus, sports, lu_residential, lu_commercial, lu_retail,
  lu_industrial, lu_railway, lu_religious, lu_education, lu_institutional, lu_garages.
- `trees` (Float32Array x, z pairs: mapped trees), `props[]` `{k: bench|lamp|fountain|bin|bikes|water|signal|
  postbox|vending|bikeshare|flagpole, x, z}`, `pois[]` `{n (name), k ('amenity:fast_food' ...), x, z, src}`,
  `barriers[]` `{kind: wall|fence|retaining_wall|hedge, pts}`, `campus` (rings of the GT campus outline),
  `core` / `outer` bounds `[xmin, zmin, xmax, zmax]`.

## The context object `ctx` (passed to every `init(ctx)` / `build(ctx)`)
| Field | What |
|---|---|
| `THREE`, `scene`, `camera`, `renderer`, `canvas`, `params` | the basics (camera far = 15 km) |
| `look` | `litMaterial`, `unlitMaterial`, `depthMaterial`, `lin`, `linV`, `GT` (brand hexes), `sunPosition`, `GLSL_LOOK`, `GLSL_COMMON` |
| `U` | shared uniforms (`uTime`, `uSunDir`, `uNight` 0..1, `uWind`, `uCamPos`, ...) — read them, never replace them |
| `utils.mergeGeometries` | BufferGeometryUtils.mergeGeometries |
| `world`, `terrain`, `heightAt`, `proj`, `unproj` | data, above |
| `collide` | collision, below |
| `castShadow(obj, depthMat?)`, `uncastShadow(obj)` | register shadow casters (every mesh under obj) |
| `addLayer(name, obj)` | add to scene under a toggleable name (`rb.layer(name, false)`) |
| `input`, `audio`, `ui`, `interact` | below |
| `avatar` | the player, below |
| `cameraDrivers` | `{ title, play, pause, editor }`: functions `(dt, ctx)` that place `ctx.camera` for that state |
| `state` / `setState(s)` | `'title' | 'play' | 'pause' | 'editor'`; emits `'state'` `{from, to}` |
| `clock` | `{ hour (0..24), speed (game hours per real second, default 1/180), paused, prevHour }` |
| `quality` | what is drawn now: `{ name, auto, dpr, maxPixels, sharp, seen, shadowSize, shadowHalf, shadowEvery, detail (0.45 / 0.7 / 1), trees ('full' / 'simple'), people, traffic }`; a change emits `'quality'` (not one of the resolution alone). Read it when you need it, do not copy it |
| `graphics` / `setQuality(row, value)` | the rows of Settings > Graphics set by hand (`quality, sharp, shadows, trees, traffic, people`), see "Graphics settings" |
| `isTouch` | touch-first device |
| `save.get(key, default)`, `save.set(key, value)` | localStorage (JSON), namespaced |
| `on(name, fn)` -> off fn, `emit(name, data)` | events: `ready`, `state`, `modeChange` `{from,to}`, `quality`, `resize`, `teleport`, plus your own (prefix them with your module name) |
| `landmarks` | Map key -> `{ meta, group }` (built before trees, player and gameplay modules) |
| `anchors` | named shared things, see "Anchors" |
| `markers` | Map id -> `{ x, z, label, color, kind, range? }`: mission / zone markers the UI draws on the minimap and as waypoints. Add and delete your own. `range` (m, optional): beyond it the marker gets no screen waypoint (minimap and map only). |
| `suppress` | Set of OSM ids replaced by landmarks; the procedural building pass and collision skip them |
| `named` | Suppressed ids that keep their OSM name as a place: a landmark of many named buildings (frat row, apartments) sets `meta.keepNames: true` |
| `treeless` | Array of flat rings (`Float32Array [x0, z0, ...]`, metres) where trees, grass tufts, lamps and generated street furniture must not grow (mapped benches, bins and bike racks stay): landmarks push their plazas and any structure outside the OSM footprints (trees load after landmarks) |
| `report(where, err)` | log an error into `ctx.errors` |
| `frame`, `time`, `dt` | counters |

### Ground (`ctx.ground`, header of src/modules/ground.js)
- Heights: `heightAt` is bare terrain, `surfaceAt` terrain or deck, `visibleAt` the mesh you see, `drawnAt` the same
  with the street or walk lying on it. `collide.groundAt` counts drawn streets, walks and kerbs too, and once the landmarks are
  built both count the floors these lay up to 35 cm over the ground, and what joins them up to 2 m (`ctx.ground.pave`: pieces
  on average over 0.6 m wide, or kerbs under 25 cm, and not blue like water), so a plaza needs no collider. People step up
  0.5 m: a seat wall or planter they should stop at is `walkable: false`. `coverAt` gives the class.
- `approaches[]`, one per arm of a junction (a service drive can have one): `{ id, node, nx, nz, x, z, tx, tz, hw, l, r,
  lanes, lw, signal, stop (0 none, 1 stop sign, 2 all-way), rx, rz, sk (bar direction and stretch), bikes (gap in the
  bar), fork }`. The module also exports `oneLine`.
- In the road vertices the surface code is negative for concrete (the shader reads `abs(vRoad.w)`).
- The terrain picks its detail levels in `scene.onBeforeRender`. If you need that hook, keep the old function and call it.

### Look (`src/core/look.js`)
```js
const mat = ctx.look.litMaterial({
  vertexColors: true,                        // albedo = vColor (linear) by default
  fragmentPars: 'uniform vec3 uTrim;',
  fragmentMain: 'albedo = mix(vColor, uTrim, step(0.9, fract(vWorld.y / 3.6)));',   // set albedo, emissive, alpha, n, shadeK
  uniforms: { uTrim: { value: ctx.look.linV('#D8CCAE') } },
  vertexMain: '',      // edit `transformed`, `objectNormal`, `vColor` before the model/instance matrix
  vertexWorld: '',     // edit `wp` (world-space vec4) after it, e.g. wind
  side, transparent, depthWrite, polygonOffset: [factor, units],
});
```
In `fragmentMain` you have `vWorld`, `n`, `vColor` (if vertex/instance colours), `albedo`, `emissive` (added after
fog: windows, lamps, signs), `alpha`, `shadeK` (ambient occlusion multiplier), the noise helpers, `uNight`,
`uTime`. Lighting is two-tone: lit = albedo x sun tint, shade = albedo x sky multiplier, so pick albedos as the
real material colour in sunlight. Instanced meshes work as-is (instanceMatrix, instanceColor).
Lamps light what stands near them through `uLampMap` (trees.js fills it, `lampLight` in look.js reads it); there are no
light pools on the ground to place. `src/core/cars.js` has the car bodies (`carGeometries`, `carColor`, `CAR_TYPES`).
For casters with custom vertex code or cut-outs, pass a `ctx.look.depthMaterial({...same vertex options,
depthMain: 'if (...) discard;'})` as the second argument of `castShadow`.
- **Depth.** Where the browser can, depth is reversed (near 1, far 0): a point behind the camera has `z < 0` after `project`, not
  `z > 1`. Other browsers get 24 bits and flicker sooner: look at a new thing with `?olddepth` too. A `polygonOffset` unit of -1
  moves a face by about 0.01 % of its distance. Two faces never share a plane: give one 2 cm and more, or run `apart(mesh)`
  (`src/landmarks/_apart.js`; a landmark's `build` gets it anyway).
- Read every texture before the first `discard`, or its mip level is undefined there. The texels of the shadow map stand still on the ground.

### Collision (`ctx.collide`)
- `addPolygon(ring, {holes, top, bottom, id, walkable=true})`, `addBox(cx, cz, halfW, halfD, yaw, opts)`,
  `addCircle(x, z, r, opts)`, `remove(id)`. Every non-suppressed OSM building is already added (id = OSM id).
- `resolve(pos, radius, height)` pushes a body out of walls whose span overlaps `[pos.y, pos.y + height]`.
- `groundAt(x, z, y, stepUp=0.5)`: highest walkable top at most `stepUp` above `y` (roofs and decks are walkable).
- `segmentHit(ax, ay, az, bx, by, bz)` -> t in [0, 1] (1 = clear): camera pull-in and line of sight.
- `shapesAt(x, z)`; `forEach(fn)` calls fn with every live shape (at boot, not in a frame).
- `surface(x, z, y)` is null, or a function that a game sets while its own ground lies there (the Baja course). It returns
  `{ pull, grip, side, slope, roll, drag }` or null. The team cars read it, and the Baja car then also jumps axle by axle.

### Avatar and modes (`ctx.avatar`)
```
pos (Vector3, feet), vel, yaw, camYaw, camPitch, mode ('walk' | 'wreck' | 'buzz'), grounded, object,
cam: { dist, height, fov, shoulder, follow },   // what the current mode wants from the camera rig
modes: Map name -> { enter(ctx, from), exit(ctx, to), update(dt, ctx), label },
setMode(name), look (saved character look), buffs: Map name -> { speedMul, until } (player.js creates it)
```
- The frame loop calls `modes.get(avatar.mode).update(dt, ctx)` in `play`, before module updates. A mode moves
  `pos`/`yaw`/`vel`, handles its own collision and sets `cam` targets; the rig in player.js eases toward them.
- player.js owns `walk`, the camera rig (`cameraDrivers.play`), the character, `avatar.applyLook(look)`,
  `avatar.wear(over | null)` (a temporary outfit over the saved look, not saved), `avatar.LOOK_OPTIONS`,
  `avatar.buffs`, `ctx.characters.make(look)`, `ctx.characters.near` (people near enough to be heard), and
  `ctx.contact.add(x, y, z, yaw, halfW, halfL, pitch)`: a soft contact shadow for this frame, called every frame.
- wreck.js owns `wreck`; buzz.js owns `buzz`. Entering a mode hides the walking character (`avatar.object`) and
  shows the mode's own model; leaving restores it.

### Input (`ctx.input`)
Actions: forward back left right sprint jump down (X) interact (Q) inventory (E, owned by ui.js) transform (B) fire (F / left click) ability (G /
right click) map (M) scan (Tab / T) menu (Esc) horn (H) reset (R) chat (C / Enter) party (P) logbook (J) slot1-3. `KEYMAP` is the only list of
keys; `src/ui/controls.js` says what they do in each mode and minigame, for the line at the bottom of the screen and the Controls sheet: a new
mode, game or key gets its row there.
`held(a)`, `pressed(a)` (one frame), `press(a)` (as if its key had been tapped), `move {x: right, y: forward}` (keys or stick, length <= 1), `look {dx, dy}`
(pixels this frame), `zoom`, `state.touch`, `state.arrowLook` (the arrows turn the view: on foot and as Buzz), `setButtons([{action, label, hidden}])`, `showButton(action, on)`.
Gameplay modules tell the UI which touch buttons they need through `ctx.emit('ui:buttons', {owner, buttons})`;
the UI merges them.

### UI (`ctx.ui`; core stub in src/core/ui.js, styled by src/modules/ui.js with the same signatures)
`banner(title, sub, ms)`, `toast(text, ms)`, `prompt(text | null)`, `panel(id, html | null)` (small HUD panels:
timers, scores), `choose(title, [{label, value}]) -> Promise(value | null)`, `hasMenus` (true once the UI module
owns pause / settings), `results({kicker, title, value, lines, medal, best, next, again, map})` (the card after a game),
`reducedMotion`. `map: {x, z, name}` on a results card opens the map at that place. The CSS variable `--ui` (1 to 1.5)
is the HUD size chosen in Settings: style.js zooms the boxes by it, so divide vw / vh lengths inside them by it. Keep text short; one font, white text, hierarchy by opacity.

### Interact (`ctx.interact`)
`add({ id, pos: Vector3 (live), r, label, when?(ctx), use(ctx) })`, `remove(id)`. One prompt at a time; the
nearest wins; `Q` (or the touch USE button) calls `use`. Show the key as Q in prompts; E opens the inventory.

### Audio (`ctx.audio`)
`amb` is the ambience bus (`setAmbience(0..1)` its level; the `ambience` module plays places and hours on it).
Synthesised only: `tone({type, f, f1, dur, gain, attack, at, dest})`, `noise({dur, gain, filter, f, f1, q,
attack, at, dest})`, or `ac` / `out` for anything more elaborate. Unlocks on the first gesture; null before that.

### Anchors (`ctx.anchors`)
Shared named things. The owner sets them; readers must cope with them missing.
- `techTowerT`: `{ object (the T letter Object3D, separate mesh), pos (world Vector3) }` — set by the tech_tower
  landmark; the traditions module steals it.
- `wreckHome`: `{ pos (Vector3), yaw }` — where the Wreck parks; set by the wreck_home landmark.
- `nav`, `brittain`, `willage`: `{ pos (door, Vector3), name }` — set by the dining hall landmarks.
- `tacoBell`: `{ pos }` — set by the taco_bell landmark.
- `sidewaysGrave`: `{ pos }` — set by the tech_tower landmark.
- `landmarkTrees`: flat `[x, z, species, scale]` groups a landmark wants planted exactly there.
- `techTowerT` also carries `face` (compass heading in radians the letter faces).

### Gameplay hand-offs
- `ctx.games` (games.js, described in its header): register, claim, countdown and finish a game with it. With `?only=`
  a game module also needs `games`.
- `ctx.activity`: `null` or `{ name, stop(), timed?, allow?, maxSpeed? }`. Only one mission, round or race runs at a time. Before starting one,
  check it; if another is running, offer `ctx.ui.choose('Quit <name>?', ...)` and call its `stop()` on yes. Set it
  when yours starts and set it back to `null` when yours ends or is stopped.
- `ctx.camOverride = { pos, look }` (Vector3s) is a fixed or game camera; `null` gives the view back. `camera.fov` may change
  with it.
- `ctx.multiplayer` (only where there is a server): `{ name, setName(text), players, net, mode }`. `players` lists the others online as
  `{ id, x, y, z, yaw, mode, name }`; `net` sends and receives messages (`send`, `on`), for party.js.
  There is one shared world, and two ways to play. `mode` is `{ state, online, full, solo, choose(solo), ask() }` with the states
  of session.js (title, solo, joining, online, lost, alone, old); it emits `mp:mode` when any of it changes, `mp:leave` before the
  player leaves by choice, and `mp:open` when the pause menu should show the two modes. The save key `solo` is what was played last.
- Other players are drawn by the module that owns their vehicle. `makeVisual()` returns the object, and its
  `userData.animate(dt, motion, character)` turns wheels, flaps wings and lights flames from the motion multiplayer.js estimates. A new
  vehicle needs both, a mode `veh:<key>`, and its passenger seats in `SEATS` (room.js) and `SEAT_AT` (multiplayer.js).
- A passenger's mode is `ride:<driver id>:<seat>`. Their browser follows the driver's car; the server only checks the seat.
- `ctx.party` (party.js, described in its header; missing without a server): several players in one minigame. A game joins in
  with `ctx.games.party({...})`, reports with `ctx.games.progress(v)`, and draws random numbers from `ctx.games.rand()` so that
  everyone gets the same round. Numbers that arrive with `on()` come from another browser: check them.
- Team sports are built alike: a small boot file (`football.js`, `basketball.js`, `baseball.js`: pins, prompts, the party entry), and behind the first
  start `_sim` (the whole match in plain numbers, 60 steps a second, no clock and no `Math.random`, so it runs in node and in every
  browser of a party), `_game` (input, words, messages) and `_stage` (bodies, camera, crowd, sound). The host sends `state`: at most 8
  a second pass `server/party.js`. `match_parts.js` holds what the stages share, `ball_parts.js` what basketball and Rooftop hoops share.
- MARTA: the stations are one room (`src/interiors/marta.js`, key `marta`), every street entrance is a door of it. Trains are a
  pure function of `Date.now()` (`src/marta/time.js`, tested by `test/marta.test.js`), so nothing is sent about them. The car you
  ride in stands still: the station slides past and half way you are moved, unseen, to the next station's track (event
  `marta:shift`, not `teleport`). Only `src/marta/doors.js` (names, doors, map lines) loads at boot. `ctx.marta` (missing before the
  first visit) = `{ train: id | null, clock: pinned seconds | null, place(object, pose), onMap(pose, out) }`; a rider's pose has the mode
  `veh:marta_<train>`, the avatar stays in `walk`. `ctx.mapPos` `{ x, z } | null`: where the maps show you while you ride.
- Mercedes-Benz Stadium inside is the room `stadium` (`src/interiors/stadium.js`, its numbers in `stadium_plan.js`, its shaders,
  boards and signs in `stadium_look.js`). Field at room y 0 = world 26. Its four doors in `INTERIORS` must equal `GATES` of the
  plan; `test/stadium.test.js` checks that, walks every floor, and fails if a slit or an edge to fall from appears. `rb.room().extra.field`
  is the middle of the field, `extra.rows` the rows of seats. At night the room dims in its own shaders, not in `meta.light`, so players stay bright. Our own boards and generic signs only, no club, league or sponsor marks.
- MARTA in the open: `src/marta/open.js` (loaded by `src/landmarks/marta.js` within 1.5 km) builds viaduct, cuts and portals along
  `TRACK` and draws the trains of `outdoor()`, the same ones you can ride. Positions are s (metres along `TRACK.wb`) and b (metres to
  its right). New track above ground: add its levels to `RAIL` and its span to `OPEN`; the cuts and
  the strips that cover their bent-down edges follow from `CUTS` in `src/marta/cuts.js` (a boot module: `core/data.js` grades by it).
- The airport (Hartsfield-Jackson, `src/airport/`, none of it in the boot): an area of its own at x -5000..-500, z 12950..17450,
  13 km south, reached only by MARTA (Red and Gold end at the stop `airport`, the last of `STOPS`). The MARTA room emits
  `marta:toward { stop, from }` when the train you ride sets off on a run; toward `airport` the area starts to load
  (`area.js`: `assets/airport/airport.bin.gz` by `tools/airport.py`, built in 5 ms slices), and the Airport exit waits behind the
  fade until it stands. There `ctx.area` = `{ key: 'airport', rect, heightAt, mask, campus, x0, z0, xMax, zMax, home }` (else `null`; the box fields
  are the fence, read by every vehicle's clamp as `ctx.area || ctx.terrain`; `home` {x, z, yaw}, before the station door, is where a
  car or the trike with broken numbers goes instead of its campus home), the camera draws
  layer 6 (rooms stay on 5), `ctx.terrain.away` answers the ground off the campus grid, the campus' still meshes go on the shelf,
  and the activity is "exploring the airport": every hotbar and garage vehicle and the aircraft added in the hangar work outdoors (its rooms: on foot, as on campus; moving meshes get
  layer 6 inside the rect, `area.js` MOVERS), R and map travel refuse, MARTA and the hangar let in, and quitting from a vehicle
  gets out first. Events `airport:in` and
  `airport:out`. Riding away from the Airport, or a teleport out of the rectangle, gives the campus back and frees it all.
  Airliners (`traffic.js`, `sim.js`, `airliners.js`, taxi graph `assets/airport/paths.json.gz` by `tools/airport_paths.py`): live
  from our server's `GET /flights` while it has them, else a simulated day. Airport yaws are compass yaws as everywhere.
  The traffic keeps real Atlanta time (the hour of `Date.now()`), not the game's sky clock, so every player sees the same
  airport; at night it never drops below 12 movements an hour, so a night sky over a busy field is expected. Started by
  `traffic.js` with them: `gse.js` (ground crews at the parked airliners, push tugs, vans on the service lanes), `jets.js` (jet
  sound on `ctx.audio.amb`, its own updater in `ctx.host.updaters` so it falls silent in rooms) and the aircraft lights
  (`createLights` in `airliners.js`, drawn only while `uNight` > 0).
  `rb.airport()` loads it and stands you at the station door; `rb.air()` says how far it is.
- The terminal (`src/interiors/atl.js`, lazy, none of it in the boot) is part of the `marta` room: marta.js starts it while the
  Airport stop is on show and frees it when the train you ride leaves or on `airport:out`. East of the Airport hall, through gates
  (`PASSAGE` in `stations/airport.js`; marta.js keeps a bar across it until `atl.open`): the Domestic Terminal atrium, the
  checkpoint, escalators down to the train to the gates, Concourse A up top. The train is `src/airport/apm.js`, a pure function of the clock like `src/marta/time.js` (test/apm.test.js); riding works as
  on MARTA (the car stands still, the stops slide, the tunnel scrolls) and the move half way reuses `marta:shift`, so other pages
  snap you there and area.js keeps the airport. Stepping into the passage calls `arrive(ctx, 1)` while you are inside (the mask is
  left to the room). In Concourse A the airport root is lifted by the room's 3050 (`ctx.area.root`, traffic.js measures with it)
  and the camera draws layer 6, so the live ramp shows through the glass; then the room's light (`meta.light`, `lightRot` 0) follows
  the outdoor sun, with a floor at night. Only Domestic and A open their doors (T and B to F are closed for now). In the terminal
  `ctx.mapPos` is the avatar's own position, so the place panel does not call it MARTA.
  `rb.atl()` = `{ ms, tris, clock, here, ride, lifted }`; set `clock` to pin the train clock.
- `GET /flights` (`server/flights.js`): the aircraft at the airport from adsb.lol, polled upstream only when asked and the
  cached answer is older than 20 s, at most 400 polls a UTC day (the count is kept in the file `FLIGHTS_STATE`, default in the temp folder), 429 waits `Retry-After`;
  any failure answers `{"src":"sim"}`. Rows are `[hex, x dm, z dm, y, gs, hdg, class, tail]` with no callsign, type or owner.
  `FLIGHTS_UPSTREAM` overrides the upstream for tests. Never point tests at the real upstream.
- The flying club (`src/planes/`): `fleet.js` (boot, data) lists the four aircraft, one of each kind: Skyhawk N885GT, J-3 Cub
  N365GT (tailwheel, no flaps), SR22 N922GT (castering nose wheel, the parachute on bail-out), Baron G58 N558GT (two engines, gear
  up and down by itself: `flight.js` `gearAuto`). Numbers: club.md and `research/planes4.md`; `flight.js` `TYPES`, `models.js` `DIMS`.
  The hangar room `flying_club` (`src/interiors/flying_club.js`, door on Ramp 20 at the airport): Q at an aircraft adds it to
  your garage (banner 'Added to your garage'; all of them in one visit if you like): save `planes` = `{ got: [ids] }`, event
  `planes:collect { id }`. The map pin 'Flying club hangar' shows while some are not yet added. Read it only through `fleet.js` `owned(save)`: it moves the ids of
  the four aircraft the club had before (n161gt, n314gt, n98714, n2247t) onto the new ones in order, hotbar slots too.
  `plane.js` (later chunk) sets `ctx.planes = { list, got, pick, getOut, makeVisual, state }`; modes `plane:<id>`, sent as `veh:gtfc_<id>`; a player who bailed
  out is sent as `veh:gtfc_chute` (a page from before draws a walker). Only at the airport (`fleet.js` `usable(ctx)`: owned and
  `ctx.area` is the airport): added aircraft are on the hotbar (group "Flying club", each type its own icon, `FLEET` `icon`) and
  in the garage; on `airport:in` those not on the saved bar take its first free slots, on `airport:out` they drop off it and
  whoever flies one is put on foot. Everywhere else `pick` refuses and no number key reaches them. They stay inside the airport rect.
- Parachutes (`src/planes/chute.js`, not in the boot: `plane.js` imports it, `rockets.js` fetches it on boarding): the bail-out and
  the rocket's canopy glide and steer (A / D turn, W faster, S brakes and flares; the stick on a phone) and sink about 12.5 m/s,
  easing to 4.5 m/s in the last 25 m below or 1.5 s ahead. The SR22's CAPS is a round canopy: 9.5 m/s, W A S D drift it. Controls
  rows `chute` and `caps`; the toasts' text is `chute.js` `hint`.
- Chat and names pass `server/moderation.js`. Keep it mild: strong swearing becomes stars, slurs are refused.
- Save keys in use: look, hour, graphics, graphicsFails, quality (the preset for the next run only, after the graphics were lost), settings, hotbar, pin, log, pos, guide, hints, games, dining, traditions, rockets,
  teamVehicles, welcome, news, planes.
- `ctx.welcome` (welcome.js): the five pages for a new player. `open()` shows them, `due` says that Play will. They read their
  keys from `input.KEYMAP` and from the Controls sheet (`ctx.ui.controls`): change a key there and the pages follow.
  The same box shows the update card "What is new" (src/modules/news.js, pictures in assets/news): once per browser, after Play,
  until save 'news' equals welcome.js `NEWS`. For the next update: new pages and pictures, and a new `NEWS`.
  For now `ALWAYS` (welcome.js) shows it after every Play: whoever has shut this `NEWS` before sees only its first page.
- `ctx.wreck` (wreck.js): `{ object, pos, yaw, speed, occupied, park(pos, yaw) }`.
- `ctx.buzz` (buzz.js): `{ active, carry(object3d), drop() -> object3d | null, carrying }`. `carry` reparents the
  object under Buzz (it dangles below); `drop` hands it back, detached.
  Also `state` ('off' | 'transform' | 'fly' | 'perch'), `swarm` (bool), `object` (the Buzz rig). Events:
  'buzz:transform' {to}, 'buzz:sting' {pos, dir}, 'buzz:land' {pos}, 'buzz:swarm' {on}, 'buzz:carry' {object},
  'buzz:drop' {object, auto} (`auto`: changing back or a forced mode exit put the load down and added it to the scene).
- Any module may add its own avatar mode (for example traditions' `trike`) through `ctx.avatar.modes`.

## Landmarks (`src/landmarks/<key>.js`, one agent per file)
```js
export const meta = { key, name, osmIds: ['w28951319'], anchor: [x, z], facts: ['Built 1888', ...] };
export async function build(ctx) { /* return a THREE.Group (added to the scene for you) or null */ }
export function update(dt, ctx) {}   // optional, keep it tiny
```
- `osmIds` are removed from the procedural building pass and from collision (parts whose outline is listed go
  too). A road id (a footbridge the landmark builds itself) is also left out of the ground pass. Add your own colliders with `ctx.collide` (ids prefixed with your key).
- `meta.minor`: modelled, but drawn and named as an ordinary building. `meta.keepNames`: its OSM names stay as places.
- Set `ring.grassOk = true` on a `ctx.treeless` ring where grass tufts may still grow (a lawn).
- Budget: about 20k triangles and at most 3 draw calls per landmark (merge into 1-3 meshes, share materials;
  Bobby Dodd Stadium and frat row may use up to 60k and 6 calls), and one sign atlas of at most 1024x1024. Model what reads at 20-60 m; paint smaller
  detail in the shader. Offset coplanar faces a few centimetres instead of polygon-offset hacks.
- `meta.facts` (2-4 short lines) feed the Tech Scan overlay; `meta.anchor` is where the title flyover circles.
- Research notes and real photos: `research/<topic>.md` (photos listed there were viewed; re-view them).

## Ownership and budgets
| File(s) | Owner | Frame budget |
|---|---|---|
| `src/modules/ground.js` | ground | 1.5 ms, <= 30 calls |
| `src/modules/outer_roads.js` | the streets of the far map, beyond ground.js's ribbons; built after `ready` in 5 ms slices (`ctx.outerRoads.settle()` for tests; `?noor` without). What runs into downtown waits for its ground | no work per frame, <= 3 calls |
| `src/modules/buildings.js` | buildings | 2.5 ms, <= 45 calls |
| `src/modules/trees.js` | trees, grass, street props | 2.5 ms, <= 20 calls |
| `src/modules/player.js` | player, camera rig, characters | 0.4 ms |
| `src/modules/wreck.js` | the Ramblin' Wreck | 0.3 ms, <= 3 calls |
| `src/modules/buzz.js` | Buzz | 0.5 ms, <= 6 calls |
| `src/modules/ui.js`, `src/ui/*`, `assets/fonts/*` | UI | DOM only; minimap blit <= 0.3 ms |
| `src/modules/dining_wars.js`, `src/modules/npcs.js` | dining wars | 0.8 ms, <= 6 calls |
| `src/modules/traditions.js` | traditions | 0.4 ms, <= 6 calls |
| `src/landmarks/<key>.js` | that landmark's agent | about 20k tris, <= 3 calls |
| everything else | lead | |
