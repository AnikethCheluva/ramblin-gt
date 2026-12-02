# Interiors, design option: the portal ("sky vault")

Deployment 2: "the insides of the major buildings". This note argues for one approach and specifies it so a lead and
8-12 builders can ship it in parallel. Written against the real code on 2026-12-02 (main.js, interact.js,
collide.js, look.js, shadow.js, player.js, the four gameplay modules, build.mjs, snap.mjs).

## 0. The idea in one paragraph

Press E at a real door. A 0.25 s navy fade covers a dynamic `import()` of that building's interior module (already
prefetched when you walked near the door) and its `build()`. The interior is built **at the building's real x and
z, 1000 m up** (`Y_OFF`), on its own camera layer. The camera switches to that layer, so the outdoor world (60
calls, 1.1 M triangles at Klaus) stops being drawn, but it keeps **simulating**: same scene, same loop, same clock,
same collision grid, same avatar. Leaving through any door puts you at that real door. Because x and z never
change, the minimap, the compass, the place readout, markers and (later) multiplayer positions stay true while
you are inside.

Why 1000 m: Buzz's flight ceiling is 420 m (`buzz.js` `CEIL`), so nothing outdoors ever reaches it. Height fog at
1000 m is zero and distance fog over 30 m is under 1 %, so the shared look needs no fog changes. Every collision
shape has a vertical span, so interior floors and walls up there never touch anything at street level, and
`interact.js` weights height (`dy * dy * 0.25`), so outdoor prompts are out of reach from inside and the other way round.

### Prototype (measured, not guessed)

`/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/agents/interiors/design_portal/proto.js`
builds a 24 x 16 m room over Klaus at y = 1000 through `rb.ctx`. It uses one merged lit mesh and one window card,
with colliders from `ctx.collide`, and switches `camera.layers` to 3. The player walks in it with the stock `walk`
mode and camera rig.

| Headless Chrome, 960x540, dpr 1, this laptop (noisy: other agents running) | ms/frame | calls | triangles |
|---|---|---|---|
| Outdoors at Klaus courtyard, 16:30 | 1.79-2.09 | 60-61 | 1.14 M |
| Inside the test room, same spot, 1000 m up | 0.39-0.56 | 3 | 2.5 k |

The wall held the player at x = 111.5, exactly the wall face (112 - 0.15) minus the radius (0.35). `rb.tp` landed on
the interior floor (`groundAt` = 1000). At 22:00, a global relight (section 2.6) kept the room and the
student lit like a lit building, not like the navy night outside. Snapshots `proto.jpg` and `night.jpg` are in the
same folder. A second test (`shell_test.js`, `shell.jpg`) ran the `shell()` helper from section 5.1, verbatim,
on CULC's real OSM footprint (4663 m²). It produced a walkable, windowed, collided shell in 2 meshes: 3 calls,
2.5 k triangles, 0.65 ms. The floor was at local y 0, and a scripted walk south was stopped by the perimeter
wall. The HUD kept showing "Klaus Advanced Computing Building" and the right minimap spot with no UI
change. Two leaks showed up: the ELEV readout said 1284 m, and a waypoint was still drawn. Both are covered in 5.4.

### Why the portal beats a walk-through interior here

- **Fast to build per building.** A builder writes one file and gets an empty, walkable, windowed shell of any OSM
  footprint from one `ix.shell()` call (2.3). Builders never touch the landmark's facade, its collider or its
  draw budget. The exterior and the interior do not have to line up to the centimetre: the fade hides the seam.
- **Cheap on phones.** Inside, the frame is the interior alone: under 10 calls and under 80 k triangles,
  with no sun shadow pass (2.6). The first download does not grow, because each interior is its own esbuild chunk.
  Only one interior is ever in memory, and it is disposed on exit.
- **Simple collision.** The existing `ctx.collide` already does everything: floors are walkable polygons, walls are
  thin boxes with a vertical span, and stairs are runs of 0.18 m walkable boxes that the stock walk mode climbs
  (`STEP` = 0.5). No new physics. The camera rig's `segmentHit` already pulls in at interior walls.
- **Nothing else has to change.** The outdoor modules keep running untouched. The lead makes two small edits to
  `main.js` (section 5.1). One owner gets a short list of requests (UI, 5.4).

## 1. Player flow

### 1.1 Finding a door
- **Prompt:** each listed door is a `ctx.interact` item, r = 2.4 m, "Enter <name>", shown only while walking and
  not inside. The prompt and the touch USE button come from the existing interact arbiter.
- **Map marker:** within 150 m of a building, its main door gets `ctx.markers` pin `in:<key>` ("Klaus · enter",
  Tech Gold, `range: 40`). The minimap and the full map show it. The screen waypoint appears only within 40 m, so
  10 buildings never clutter the view. Markers update at 2 Hz.
- **The door itself** is already modelled by each landmark (research notes give the real door positions). Interiors
  add nothing outdoors.
- **Prefetch:** within 60 m of a door, the manager calls that interior's `load()`. Fetching and parsing a 30-60 KB
  chunk happens while you walk up, so the fade only covers `build()`.

### 1.2 Entering
1. E, or USE on touch, at the door. The veil fades to Tech navy in 0.25 s. It is a DOM div with `pointer-events:
   none`, so pointer lock is kept.
2. While the screen is navy: if Medium or High, capture the window view (2.7). Then build the interior, move the
   avatar to the door's inside spawn (same x and z, facing in), switch the camera layer, relight, and set the
   indoor camera.
3. Fade back in. `ui.banner(name, sub)` shows the building name, plus an optional one-line `meta.sub`.
Target: 0.6 s door to door on a phone once the chunk is cached; 0.25 s of that is the fade itself.

### 1.3 Moving inside
- **Walking:** the stock `walk` mode, unchanged: sprint, jump, buffs and footsteps all still work.
- **Camera in tight rooms:** on entry the manager saves `A.cam` and sets `IN_CAM = { dist 2.8, height 1.6, fov 60,
  shoulder 0.3 }`. The rig's own `segmentHit` pull-in handles walls (proven in the prototype). Ceilings are not in
  `segmentHit`, so each frame the manager limits how far down the camera may look, so it cannot rise through the ceiling:
  `pitch >= -asin((ceil - height - 0.25) / dist)`. `meta.ceil` defaults to 3.4 m; atria and arenas set it higher.
  The scroll-wheel zoom still works inside (the rig scales `dist`).
- **Stairs between floors:** real stairs for 2-3 floors (`ix.stairs`: walkable 0.18 m risers; the upper slab gets a
  hole over the stair). From 4 floors up (Crosland Tower, Tech Tower's upper floors), use an elevator:
  `ix.elevator()` opens `ui.choose('Elevator', floors)` and moves you to that floor's landing during a short fade.
- **Readout:** `ctx.inside.floor` holds the current floor index (from `meta.floors`) for the UI ("L2").

### 1.4 Leaving
- Every outdoor door has a matching exit inside (`ix.exit(door, x, y, z)`): "[E] Leave · Ferst Drive". It fades,
  disposes the interior, and places you 1.2 m outside **that** door, facing out. The interior shares the real
  x and z, so a building with three doors lets you cut through it.
- **Safety net:** if anything moves the avatar more than 50 m below the interior floor (R reset, `rb.tp`, a
  tradition's start-line teleport, a fall), the manager tears the interior down silently on the next frame. You
  are outside where you were put. No other module needs to know interiors exist.

### 1.5 The Wreck
Doors only prompt in `walk` (`when: A.mode === 'walk'`), so you cannot drive in. The Wreck stays parked where you
left it (`wreck.js` only re-parks on `teleport` while `occupied`). Its minimap marker stays put. Leaving by
another door can leave it across the building, which is real life.

### 1.6 Buzz
`B` inside: `buzz.js` enters its mode before `modeChange` fires. The manager listens for `modeChange` and, if
it fires while you are inside with a `to` other than `walk`, leaves instantly through the door you came in by. It
moves the avatar there and emits `teleport`, which `buzz.js` already handles. The transform finishes outside the
door. This needs no change to buzz.js. The nicer version is one line in buzz.js, `if (ctx.inside) { toast('No
flying indoors'); return; }` (5.4).

### 1.7 Dining Wars and the traditions
- **Any `ctx.activity` locks the doors**: "Finish Dining Wars first", as a toast. Zones, rivals and food all live
  outdoors. A player 1000 m up already counts in no zone (`dining_wars.js` tests `|A.pos.y - Z.y| < 4`), but
  letting them hide inside would stall a round. The locked doors also cover the Cake Race and the Mini 500.
- **Starting an activity while inside** is only possible from things that teleport you (menus). The safety net in
  1.4 tears the interior down.
- **The halls still matter:** the Nav, Willage and Brittain interiors are where the Dining Wars lore lives (the line
  in Nav, Brittain's great hall). Out of a round, an interior can read `ctx.dining` and show the last score on a
  board. A possible later addition: let your own hall's door stay open during a round, with an inside "Restock"
  that calls `ctx.dining.restock()`. It is cut from v1 because it changes the round's balance.
- **Steam whistle:** it plays through `ctx.audio` and is heard inside, as it would be. **Steal the T** is outdoors as
  Buzz and is not affected. **Burdell:** traditions can later hide signatures indoors by listening to
  `interiors:enter {key}` and calling `ix`-style placement. This is not in v1.
- **The NPC crowd** (`npcs.js`) keeps living around your x and z at street level. It is invisible from inside and
  costs CPU only (an optional pause is in 5.4).

## 2. Architecture

### 2.1 Files and owners

| File | Owner | What |
|---|---|---|
| `src/modules/interiors.js` | lead | manager: doors, prefetch, enter/leave, relight, window capture, the kit `ix`, debug handles, `in=` URL param |
| `src/interiors/index.js` | lead | registry: key, name, landmark, doors, base, `load: () => import('./<key>.js')` |
| `src/interiors/test_room.js` | lead | the prototype room, used as the template and in CI-style snaps |
| `src/interiors/<key>.js` | one builder each | `meta` + `build(ix)` (+ optional `update`, `dispose`) |
| `research/interiors/<key>.md` | that builder | already exists for 12 buildings |
| `src/main.js`, `AGENTS.md` | lead | two small edits (5.1), one contract section (5.3) |

The registry is separate from the interior files on purpose. `index.js` must not statically import an interior,
or esbuild would put it in the main chunk. The door data the manager needs at boot (outdoor positions) is small and
outdoor knowledge, so it lives in the registry. Everything about the inside lives in the builder's file.

### 2.2 The interior-module contract

```js
// src/interiors/<key>.js. World x/z (the building's real footprint, AGENTS.md coordinates).
// y is metres above this building's ground-floor finish (registry `base`), so y = 0 is the floor you enter on.
export const meta = {
  key: 'klaus',
  name: 'Klaus Advanced Computing Building',
  sub: 'Atrium · Level 1',                                  // optional, banner subtitle
  floors: [{ y: 0, name: 'L1' }, { y: 4.5, name: 'L2' }],  // for the readout and elevators
  ceil: 3.4,                                                 // lowest ceiling above a walkable floor (camera limit)
  spawn: { courtyard: [75.6, 0, -260.6, 0] },                // per registry door: x, y, z, yawDeg (facing in)
  light: { tint: [1.05, 1.0, 0.92], shade: [0.62, 0.62, 0.68] },   // optional, overrides the indoor key light (2.6)
  cam: { dist: 3.2 },                                        // optional, overrides IN_CAM (arenas, atria)
};
export async function build(ix) { /* return a THREE.Group; the manager lifts it to Y_OFF + base */ }
export function update(dt, ix) {}   // optional, tiny: a fan, a screen, a pool shimmer through uTime
export function dispose(ix) {}      // optional: only for things the kit did not make
```

Rules (same spirit as the landmark contract):
- Geometry is built in **interior-local y** (0 = entry floor). The manager sets `group.position.y = Y_OFF + base`.
  Colliders and interact positions go through `ix`, which adds the offset. Builders never see 1000.
- Every material is `ix.mat()` (= `litMaterial`) or `ix.flat()` (= `unlitMaterial`), or `ix.windowMaterial()`.
  No lights, no photo textures, `ix.texture(canvas)` for small canvas art (signs, menu boards).
- Do **not** call `ctx.castShadow`. There is no sun inside.
- Do not touch `ctx.scene` directly. `ix.npc()` adds characters. Do not add outdoor markers.
- Every door in the registry needs a `meta.spawn[door]` and an `ix.exit(door, ...)`. `rb.icheck()` enforces this.

### 2.3 The kit `ix` passed to `build`

| Member | Does |
|---|---|
| `ctx`, `THREE`, `key`, `base`, `Y(y)` | context; `Y(y)` = world y (rarely needed) |
| `footprint(osmId)` | the OSM outer ring (`Float32Array`) from `ctx.world.buildings` |
| `shell({ ring, levels, storey, wall, floor, ceil, windows, sill, head })` | inner faces of the perimeter walls, floor and ceiling slabs, glass band, plus floor and perimeter colliders. Returns a Group of 2 meshes (1 lit, 1 window) |
| `paint(geo, hex)`, `merge(geos)` | vertex colours (linear via `look.lin`), `mergeGeometries` |
| `mat(o)`, `flat(o)`, `windowMaterial(o)`, `texture(canvas)` | materials (2.6, 2.7); textures are disposed on exit |
| `floor(ring, y, holes?)` | walkable slab, 0.3 m thick |
| `wall(ax, az, bx, bz, y0, y1, t = 0.2)` | thin non-walkable wall along a segment |
| `box(cx, cz, hw, hd, yawDeg, y0, y1, walkable = true)` | counters, platforms, seating tiers, the pool deck |
| `stairs(ax, az, bx, bz, width, y0, y1)` | walkable risers of at most 0.18 m from a to b, solid underneath |
| `exit(door, x, y, z, label?)` | "[E] Leave", leaves through that registry door |
| `interact({ x, y, z, r, label, when?, use })` | any inside E action (read a plaque, order food) |
| `elevator(x, y, z, stops)` | `ui.choose` floor picker; `stops: [{ name, x, y, z, yaw }]` |
| `npc(look?, x, y, z, yawDeg)` | an idle `ctx.characters` student (shared draw call); animated and disposed by the kit |
| `tp(x, y, z, yawDeg?)` | move the player inside (local y) |
| `state`, `save()` | a persistent object per interior (`ctx.save` key `in:<key>:state`) for things the player did |

All colliders share the single id `in:<key>`. `collide.remove(id)` removes every polygon under that id (the
`byId` map holds arrays), so teardown is one call.

### 2.4 Loading
- `index.js` holds `load: () => import('./klaus.js')`. esbuild (`splitting: true`) emits one chunk per interior.
  The first download grows by the manager plus the registry only (about 8 KB minified). The landmark chunks run
  38-86 KB minified today. An interior with a shell plus furniture should land at 20-60 KB, or 6-15 KB gzipped.
- `load()` promises are cached per key. A failed import is cached too and shows "<name> is closed today". The
  outdoor game never breaks, and an unfinished builder file does not block anyone.
- `build()` runs during the navy veil. Budget: 60 ms on desktop, 200 ms on a mid phone (section 3).

### 2.5 Hiding the outdoor world without losing it
- **Camera layers, not visibility toggles.** Interior meshes go on layer 3; `camera.layers.set(3)` on enter,
  `set(0)` on exit. The shared `characters` instanced mesh (`ctx.layers.get('characters')`) gets
  `layers.enable(3)` once at init, so the player and indoor NPCs draw in both worlds. Anything any module adds
  outdoors later (thrown food, a dropped T, `buzz.js`'s `scene.add`) lands on layer 0 and is hidden
  automatically. Toggling `.visible` on scene children would have to know every module.
- The sky dome is on layer 0, so it is hidden too. Windows provide the outside (2.7).
- Everything outdoors **keeps updating**: the clock, the Wreck, the NPC crowd, Dining Wars timers and the whistle.
  State never needs saving or restoring, because it never stopped. This is the main answer to the "state"
  weakness of portals.
- **What is saved:** only `ix.state` (per interior, in `ctx.save`) and the camera settings in force on entry
  (`A.cam`, restored on exit only if you are still walking, so Buzz's camera is not overwritten). A reload
  always starts outdoors: one less thing to break, and the game has no save-game concept anyway.

### 2.6 Lighting and materials inside (the look rules)
- Same `litMaterial` and two-tone model, no three.js lights. The light is an indoor **key light**: a fixed
  diagonal "sun" from above (`dir (0.35, 0.85, 0.4)`), warm-white tint, and a light, slightly cool shade (`0.62,
  0.62, 0.68`). Floors and two wall orientations read lit, the other two read in form shade. Faces still keep their
  hue, as the look rules require.
- **It is global while inside.** `main.js` calls `ctx.inside.relight()` right after `updateLook()` and **skips
  the sun shadow pass**. relight overwrites `uSunDir`, `uSunTint`, `uShadeMul`, `uBounce`, `uExposure` and sets
  `uShadowParams.z = 0`. Because it is global, the player and NPCs (one shared character material) are lit like
  the room. Per-material overrides would leave the student navy-lit at night, as the prototype showed.
  `uNight`, the sky colours and `uTime` are left alone, so windows and emissive signs still follow the clock.
- **Night inside:** the room stays lit (buildings are lit at night). The tint dims 12 % with `uNight`. Windows go
  navy with warm specks (2.7). Signs, screens and the Ferst stage use `emissive * (0.6 + 0.4 * uNight)`, the same
  trick the landmarks use. `meta.light` lets the Ferst house go dim and amber, or the CRC natatorium go cool and blue.
- Colours: research palettes per building, sRGB hex through `look.lin`. Detail (tile grids, carpet, wood slats,
  book spines) is painted in the fragment shader from `vWorld` with `hash2` and `vnoise`, never `sin()` hashes.

### 2.7 Windows (the continuity problem)
Two tiers, both handled by the manager. The builder only puts quads on `ix.windowMaterial()`.
1. **Medium and High: a real view.** Before hiding anything, the manager hides this building's own landmark
   group and the characters, places a `THREE.CubeCamera` (far 15000, so the 10 km sky dome is inside its range) at
   the landmark's `meta.anchor`, 6 m up, and renders the **outdoor campus, at this time of day, with its shadows**
   into a 256² cube map (128² on touch). The cost is 6 outdoor renders, about 10-80 ms, all under the veil. Memory
   is 1.5 MB (0.4 MB at 128²). The window shader samples it along `normalize(vWorld - viewOrigin)`, which gives
   roughly correct parallax: the Campanile is through the east glass of the Student Center, Tech Green through
   CULC's south glass. The capture is already tone-mapped, so the shader undoes the sRGB curve with
   `pow(c, 2.2)`.
   The capture is frozen while you stay inside. If night falls inside, `mix(view, view * navy, uNight -
   uNightAtCapture)` darkens it. It is never re-captured: that would need the outdoor uniforms and the shadow map back.
2. **Low, or capture failed: painted sky.** `mix(uHorizon, uSkyMid, d.y)` plus a sun glow from `uSunColor` and
   `uSunDirSky`. At night the same shared uniforms turn it navy and the shader adds warm specks from `hash2`. It
   costs nothing.
Both draw mullions from `vWorld` (`o.grid = [1.5, 1.2]` m).

### 2.8 Collision inside
- **Floors:** `ix.floor` adds walkable polygons with `top = Y(y)` and `bottom = top - 0.3`. Upper slabs need
  `holes` over stairwells and atria, or `resolve` pushes you out sideways when your head reaches them.
- **Walls:** `ix.wall` adds boxes spanning only their own storey, so a wall on L2 never blocks L1. The shell adds
  the whole perimeter for you.
- **Stairs:** `ix.stairs` adds `ceil((y1 - y0) / 0.18)` boxes, each `bottom = y0 - 0.2`, so they are solid
  underneath. The walk mode's look-ahead step-up (0.4 m ahead, `STEP` 0.5) climbs them, and its grounded
  snap-down descends them. These are exactly the mechanics outdoor decks use today.
- **Falling off an edge** (an atrium balcony with no rail collider) drops you 1000 m. The safety net (1.4)
  catches that, but `rb.icheck()` and the builder snapshots should make it never happen: rails are `ix.wall` at
  1.1 m.
- **Camera:** `segmentHit` sees interior walls (span test), and `groundAt` keeps it above floors. The pitch
  limit (1.3) keeps it under the ceiling.

### 2.9 NPCs inside
`ix.npc()` uses `ctx.characters.make()`: one shared draw call for all of them. At most 12 per interior: a server at
the Nav counter, a line at the Student Center food court, students at CULC tables, a lifeguard on the CRC deck,
two ushers in the Ferst lobby. They are idle (`update(dt, 0, false)`) and placed, not walking. Walking NPCs indoors
would need a nav graph, which is cut from v1.

## 3. Performance and memory per interior (phone, Medium)

| Item | Budget | How it is measured |
|---|---|---|
| Draw calls inside | <= 10 (shell 2, furniture 1-3, instanced repeats 1-2, characters 1) | `rb.bench()` inside (`calls`) |
| Triangles | <= 80 k | `rb.bench()` (`tris`) |
| Frame inside | <= 3 ms desktop High; it replaces a ~10 ms outdoor frame | `--bench` after `await rb.enter(key)` |
| Chunk | <= 60 KB minified | `node tools/build.mjs` output, chunk sizes |
| `build()` | <= 60 ms desktop (about 200 ms phone) | `rb.inside().buildMs` |
| Window capture | <= 80 ms desktop; skipped on Low | `rb.inside().captureMs` |
| GPU memory | <= 8 MB: one 1024² canvas at most, cube 0.4-1.5 MB | `rb.info().textures` |
| Leaks | 0: `geometries` and `textures` back to their pre-entry values after `rb.leave()` | the 4.2 check |

**Disposal on exit:** `mod.dispose?.()`, then the kit: `collide.remove('in:<key>')`, every interact id, every NPC
(`dispose()`), every canvas texture. The manager traverses the group and disposes geometries and materials
(shared uniforms such as `uNoise` are not owned by the material and survive). It also disposes the cube render
target, removes the group and sets `camera.layers.set(0)`. Re-entry re-imports from the module cache (free) and
rebuilds (cheap). Keeping only one interior in memory is what makes phones safe.

## 4. Testing

### 4.1 URL params and handles (snap.mjs)
- `?in=klaus` or `?in=klaus:courtyard` enters instantly (no fade) on `ready`. Because `rb.ready` comes first, test
  scripts should use the eval form below, or `await rb.entering`.
- `rb.enter(key, door?) -> Promise<bool>`, `rb.leave(door?)`, `rb.inside()` returns `{ key, buildMs, captureMs,
  floor }` or `null`, `rb.itp(x, y, z, yaw)` teleports in local y, `rb.icam(x, y, z, lx, ly, lz)` sets a fixed camera in
  local y, and `rb.icheck()` runs the checks in 4.2.
- Fast boot for builders: `only=ui,ground,buildings,landmarks,player,interiors&lm=<landmark>`. That keeps the
  window capture meaningful near the building while skipping trees and gameplay.

```
node tools/snap.mjs "http://localhost:5173/?snap&play&spawn=75,-262,0&hour=16.5" in.jpg --w 960 --h 540 \
  --eval "await rb.enter('klaus'); rb.frames(20); return rb.icheck()" --bench --check
node tools/snap.mjs "http://localhost:5173/?snap&play&hour=22&spawn=75,-262,0" night.jpg \
  --eval "await rb.enter('klaus'); rb.icam(80, 1.7, -262, 95, 1.2, -270); rb.frames(10)"
node tools/snap.mjs "http://localhost:5173/?snap&play&spawn=75,-262,0" m.jpg --mobile --w 390 --h 844 \
  --eval "await rb.enter('klaus'); rb.frames(20); return rb.inside()" --bench
```

### 4.2 What each builder must show before calling it done
1. `rb.icheck()` returns `ok: true`. For every registry door it checks four things: the inside spawn has floor
   under it (`groundAt` within 5 cm), the spawn is not in a wall (`resolve` returns 0), an exit exists, and the
   outdoor exit point (1.2 m out) is free of outdoor colliders. The last one catches doors placed inside the
   OSM footprint's solid collider. It also reports draw calls, triangles and buildMs against section 3.
2. **Leak check:** `const g0 = rb.info().geometries; await rb.enter(k); rb.frames(5); await rb.leave(); rb.frames(5);
   return [g0, rb.info().geometries]`. The two numbers must be equal.
3. **Walk test:** drive the avatar with the real walk code. Set `rb.ctx.input.move` each frame from
   `--eval` and call `rb.frames(1)` to cover every stair and the route from each door to the main room. Assert
   `A.pos.y` reached each floor and never dropped below `yOff - 1`.
4. **Snapshots** (looked at with Read): the entry view, the main room, a window wall at 16:30 and at 22:00, one
   phone portrait view. With `--check` there are no console errors.
5. `--bench` inside is within budget, and the before/after numbers go in the report.

## 5. Parallel build

### 5.1 Lead, first and in one go (before any builder starts)

**`src/main.js`, three small edits:**
```diff
   ['traditions', () => import('./modules/traditions.js')],
+  ['interiors', () => import('./modules/interiors.js')],
 ];
```
```diff
     activity: null,
+    inside: null,          // interiors.js: null | { key, name, yOff, door, floor, leave(door?), relight() }
     landmarks: new Map(),
```
```diff
     updateLook(c.hour, camera, ctx.time);
-    if (ctx.state === 'play' || ctx.state === 'pause') focus.copy(ctx.avatar.pos);
-    else { camera.getWorldDirection(fwd); focus.copy(camera.position).addScaledVector(fwd, 120); focus.y = t.heightAt(focus.x, focus.z); }
-    shadow.update(focus);
+    if (ctx.inside) ctx.inside.relight();      // interiors: indoor key light, no sun shadow pass
+    else {
+      if (ctx.state === 'play' || ctx.state === 'pause') focus.copy(ctx.avatar.pos);
+      else { camera.getWorldDirection(fwd); focus.copy(camera.position).addScaledVector(fwd, 120); focus.y = t.heightAt(focus.x, focus.z); }
+      shadow.update(focus);
+    }
```

**`src/interiors/index.js`.** Door positions come from `research/interiors/*.md`. `yaw` is the heading walking
**in** (the door's outward facing + 180). The lead confirms each one with `rb.icheck()` and a snapshot from the
outside before builders start. `base` is that building's entry-floor world y. When omitted, it is the ground at
the first door.
```js
// Interior registry (lead). doors: name -> [x, z, yawDegIn, y?]. Interiors live in src/interiors/<key>.js (one
// builder each) and are imported only when the player nears or enters a door. See AGENTS.md "Interiors".
export const INTERIORS = [
  { key: 'student_center', name: 'John Lewis Student Center', landmark: 'student_center', doors: { east: [-117.6, 72.2, 270] }, load: () => import('./student_center.js') },
  { key: 'culc', name: 'Clough Commons', landmark: 'culc', doors: { south: [70.5, 51.4, 0], north: [71, -43, 180] }, load: () => import('./culc.js') },
  { key: 'library', name: 'Price Gilbert and Crosland', landmark: 'crosland_pg', doors: { grove: [165, 17, 180], south: [160, 49, 0] }, load: () => import('./library.js') },
  { key: 'klaus', name: 'Klaus Advanced Computing Building', landmark: 'klaus', doors: { courtyard: [75.6, -258.7, 0] }, load: () => import('./klaus.js') },
  { key: 'ece', name: 'Van Leer', landmark: 'ece', doors: { west: [-9.3, -111.7, 90] }, load: () => import('./ece.js') },
  { key: 'crc', name: 'Campus Recreation Center', landmark: 'crc', doors: { east: [-535.3, -88.8, 274] }, load: () => import('./crc.js') },
  { key: 'mccamish', name: 'McCamish Pavilion', landmark: 'mccamish', doors: { grand: [383, -719, 140] }, load: () => import('./mccamish.js') },
  { key: 'ferst_center', name: 'Ferst Center for the Arts', landmark: 'ferst_center', doors: { south: [-173.8, -14.4, 0] }, load: () => import('./ferst_center.js') },
  { key: 'brittain', name: 'Brittain Dining Hall', landmark: 'brittain', doors: { west: [541.1, 244.8, 90] }, load: () => import('./brittain.js') },
  { key: 'nav', name: 'North Avenue Dining Hall', landmark: 'nav', doors: { west: [525.5, 409.1, 90] }, load: () => import('./nav.js') },
  { key: 'west_village', name: 'West Village', landmark: 'west_village', doors: { north: [-681, -541, 180] }, load: () => import('./west_village.js') },
  { key: 'tech_tower', name: 'Tech Tower', landmark: 'tech_tower', doors: { south: [243.6, 254.5, 0] }, load: () => import('./tech_tower.js') },
  // { key: 'test_room', ... } only when ctx.params.has('in')
];
```
The yaws above follow each research note's "faces ..." line. A door that "faces south" is walked into heading north,
which is 0. Verify them; they are exactly the kind of thing `icheck` exists to catch.

**`src/modules/interiors.js`** (the whole manager, about 230 lines):
```js
// Portal interiors (DESIGN.md deployment 2). [E] at a real door -> 0.25 s navy veil -> the interior module (cached,
// prefetched near the door) is built at the SAME x,z, Y_OFF metres up, on camera layer 3. The outdoor world keeps
// simulating; the camera just stops drawing it. Contract: AGENTS.md "Interiors". Debug: rb.enter/leave/inside/itp/icam/icheck.
import * as THREE from 'three';
import { INTERIORS } from '../interiors/index.js';

export const Y_OFF = 1000;     // Buzz's ceiling is 420 m; fog is zero up here
const LAYER = 3;               // 0 world, 1 sun shadow, 3 interiors (+ the characters mesh)
const IN_CAM = { dist: 2.8, height: 1.6, fov: 60, shoulder: 0.3, follow: false };
const LIGHT = { dir: [0.35, 0.85, 0.4], tint: [1.05, 1.0, 0.92], shade: [0.62, 0.62, 0.68], bounce: [0.06, 0.05, 0.04], nightDim: 0.12 };
const D = Math.PI / 180;

export async function init(ctx) {
  const { scene, camera, collide: C, avatar: A, U, ui } = ctx;
  const chars = ctx.layers.get('characters');
  chars?.layers.enable(LAYER);
  const byKey = new Map(INTERIORS.map((I) => [I.key, I]));
  const mods = new Map();
  const load = (I) => { if (!mods.has(I.key)) mods.set(I.key, I.load()); return mods.get(I.key); };
  const gy = (x, z) => C.groundAt(x, z, ctx.heightAt(x, z) + 1.5);       // street level, never a roof
  const doorY = (I, d) => d[3] ?? gy(d[0], d[1]);
  let cur = null, busy = false;

  const veil = document.createElement('div');
  veil.style.cssText = 'position:fixed;inset:0;background:#003057;opacity:0;pointer-events:none;transition:opacity .25s;z-index:30';
  document.body.appendChild(veil);
  const fade = (on) => new Promise((r) => { veil.style.opacity = on ? '1' : '0'; setTimeout(r, 260); });

  for (const I of INTERIORS) for (const [door, d] of Object.entries(I.doors)) {
    ctx.interact.add({ id: `in:${I.key}:${door}`, pos: new THREE.Vector3(d[0], doorY(I, d), d[1]), r: 2.4, label: `Enter ${I.name}`,
      when: () => !cur && !busy && A.mode === 'walk', use: () => enter(I.key, door) });
  }

  const light = { dir: new THREE.Vector3(), tint: new THREE.Vector3(), shade: new THREE.Vector3(), bounce: new THREE.Vector3(), dim: 0 };
  function setLight(o) {
    const l = { ...LIGHT, ...o };
    light.dir.fromArray(l.dir).normalize(); light.tint.fromArray(l.tint); light.shade.fromArray(l.shade); light.bounce.fromArray(l.bounce); light.dim = l.nightDim;
  }
  function relight() {                                            // main.js calls this after updateLook() while inside
    U.uSunDir.value.copy(light.dir);
    U.uSunTint.value.copy(light.tint).multiplyScalar(1 - light.dim * U.uNight.value);
    U.uShadeMul.value.copy(light.shade);
    U.uBounce.value.copy(light.bounce);
    U.uExposure.value = 1;
    U.uShadowParams.value.z = 0;
  }

  function place(x, y, z, yawDeg) {
    A.pos.set(x, y, z); A.vel.set(0, 0, 0);
    A.yaw = A.camYaw = yawDeg * D; A.camPitch = -0.15;
    ctx.emit('teleport', { x, z });
  }

  function capture(I, base) {                                     // the real campus for the windows, under the veil
    if (ctx.quality.name === 'low') return null;
    const t0 = performance.now(), lm = ctx.landmarks.get(I.landmark), [cx, cz] = I.view ?? lm?.meta.anchor ?? Object.values(I.doors)[0];
    const rt = new THREE.WebGLCubeRenderTarget(ctx.isTouch ? 128 : 256);
    const cc = new THREE.CubeCamera(1, 15000, rt);
    cc.position.set(cx, base + 6, cz); cc.updateMatrixWorld();
    const hide = [lm?.group, chars].filter(Boolean), was = hide.map((o) => o.visible);
    hide.forEach((o) => (o.visible = false));
    try { cc.update(ctx.renderer, scene); } finally { hide.forEach((o, i) => (o.visible = was[i])); }
    return { rt, tex: rt.texture, o: new THREE.Vector3(cx, Y_OFF + base + 6, cz), night: U.uNight.value, ms: performance.now() - t0 };
  }

  function windowMaterial(view, o = {}) {
    const [gx, gyy] = o.grid ?? [1.5, 1.2];
    return ctx.look.unlitMaterial({
      fog: false,
      defines: view ? { HAS_VIEW: 1 } : {},
      uniforms: { uView: { value: view?.tex ?? null }, uViewO: { value: view?.o ?? new THREE.Vector3() }, uViewN: { value: view?.night ?? 0 } },
      fragmentPars: 'uniform samplerCube uView; uniform vec3 uViewO; uniform float uViewN;',
      fragmentMain: /* glsl */ `
        vec3 d = normalize(vWorld - uViewO);
      #ifdef HAS_VIEW
        albedo = pow(textureLod(uView, d, 0.0).rgb, vec3(2.2));                     // capture is tone-mapped sRGB
        albedo = mix(albedo, albedo * vec3(0.10, 0.14, 0.28), clamp(uNight - uViewN, 0.0, 1.0));
      #else
        albedo = mix(uHorizon, uSkyMid, smoothstep(0.0, 0.5, d.y)) + uSunColor * 0.2 * pow(max(dot(d, uSunDirSky), 0.0), 8.0);
        albedo += vec3(1.0, 0.75, 0.4) * 0.25 * uNight * step(0.97, hash2(floor(vec2(atan(d.z, d.x) * 80.0, d.y * 60.0))));
      #endif
        vec2 g = vec2(fract((vWorld.x + vWorld.z) / ${gx.toFixed(2)}), fract(vWorld.y / ${gyy.toFixed(2)}));
        albedo = mix(albedo, vec3(0.08, 0.09, 0.1), step(0.94, max(g.x, g.y)));        // mullions`,
    });
  }

  function kit(I, base, view) {
    const yo = Y_OFF + base, cid = `in:${I.key}`, items = [], npcs = [], texs = [], exits = new Set();
    let n = 0;
    const ix = {
      ctx, THREE, key: I.key, base, Y: (y) => yo + y,
      state: ctx.save.get(`${cid}:state`, {}), save() { ctx.save.set(`${cid}:state`, ix.state); },
      footprint: (id) => ctx.world.buildings.find((b) => b.id === id)?.ring,
      paint(geo, hex) {
        const c = ctx.look.lin(hex), k = geo.attributes.position.count, a = new Float32Array(k * 3);
        for (let i = 0; i < k; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
        geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
      },
      merge: (geos) => ctx.utils.mergeGeometries(geos),
      mat: (o = {}) => ctx.look.litMaterial({ vertexColors: true, ...o }),
      flat: (o = {}) => ctx.look.unlitMaterial({ vertexColors: true, ...o }),
      windowMaterial: (o) => windowMaterial(view, o),
      texture(canvas) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; texs.push(t); return t; },
      floor(ring, y, holes) { C.addPolygon(ring, { holes, top: yo + y, bottom: yo + y - 0.3, id: cid }); },
      box(cx, cz, hw, hd, yawDeg, y0, y1, walkable = true) { C.addBox(cx, cz, hw, hd, yawDeg * D, { top: yo + y1, bottom: yo + y0, walkable, id: cid }); },
      wall(ax, az, bx, bz, y0, y1, t = 0.2) {
        C.addBox((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) / 2, t / 2, Math.atan2(-(bz - az), bx - ax), { top: yo + y1, bottom: yo + y0, walkable: false, id: cid });
      },
      stairs(ax, az, bx, bz, w, y0, y1) {
        const N = Math.ceil((y1 - y0) / 0.18), L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
        for (let i = 0; i < N; i++) {
          const t = (i + 0.5) / N;
          C.addBox(ax + (bx - ax) * t, az + (bz - az) * t, L / N / 2 + 0.01, w / 2, yaw, { top: yo + y0 + ((y1 - y0) * (i + 1)) / N, bottom: yo + y0 - 0.2, id: cid });
        }
      },
      interact(o) { items.push(ctx.interact.add({ ...o, id: `${cid}:i${n++}`, pos: new THREE.Vector3(o.x, yo + o.y, o.z) })); },
      exit(door, x, y, z, label = 'Leave') { exits.add(door); ix.interact({ x, y, z, r: 2, label, when: () => A.mode === 'walk' && !busy, use: () => leave(door) }); },
      elevator(x, y, z, stops) {
        ix.interact({ x, y, z, r: 1.8, label: 'Elevator', when: () => !busy, use: async () => {
          const s = await ui.choose('Elevator', stops.map((f) => ({ label: f.name, value: f })));
          if (s && cur) { await fade(true); ix.tp(s.x, s.y, s.z, s.yaw); await fade(false); }
        } });
      },
      tp(x, y, z, yawDeg = A.yaw / D) { place(x, yo + y, z, yawDeg); },
      npc(look, x, y, z, yawDeg = 0) {
        const c = ctx.characters.make(look);
        c.object.position.set(x, yo + y, z); c.object.rotation.y = -yawDeg * D; scene.add(c.object); npcs.push(c); return c;
      },
      shell: (o) => shell(ix, o),
      _exits: exits,
      _update(dt) { for (const c of npcs) c.update(dt, 0, false); },
      _dispose() {
        C.remove(cid);
        for (const it of items) ctx.interact.remove(it.id);
        for (const c of npcs) { scene.remove(c.object); c.dispose(); }
        for (const t of texs) t.dispose();
      },
    };
    return ix;
  }

  async function enter(key, door, instant = false) {
    const I = byKey.get(key);
    if (!I || cur || busy) return false;
    if (ctx.activity) { ui.toast(`Finish ${ctx.activity.name} first`); return false; }
    door = I.doors[door] ? door : Object.keys(I.doors)[0];
    const d = I.doors[door];
    busy = true;
    try {
      if (!instant) await fade(true);
      const mod = await load(I);
      const base = I.base ?? doorY(I, Object.values(I.doors)[0]);
      const view = capture(I, base);
      const ix = kit(I, base, view);
      cur = { I, mod, ix, view, g: null, door, cam: { ...A.cam }, yOff: Y_OFF + base, buildMs: 0 };
      const t0 = performance.now();
      const g = (await mod.build(ix)) || new THREE.Group();
      cur.buildMs = performance.now() - t0;
      g.position.y = Y_OFF + base;
      g.traverse((o) => o.layers.set(LAYER));
      scene.add(g); cur.g = g;
      setLight(mod.meta.light);
      ctx.inside = { key, name: I.name, yOff: cur.yOff, door, floor: 0, leave, relight };
      camera.layers.set(LAYER);
      const s = mod.meta.spawn?.[door] ?? [d[0] + Math.sin(d[2] * D) * 1.5, 0, d[1] - Math.cos(d[2] * D) * 1.5, d[2]];
      place(s[0], cur.yOff + s[1], s[2], s[3]);
      Object.assign(A.cam, IN_CAM, mod.meta.cam);
      for (const k of byKey.keys()) ctx.markers.delete(`in:${k}`);
      ctx.emit('interiors:enter', { key, door });
      if (!instant) { await fade(false); ui.banner(I.name, mod.meta.sub || '', 2200); }
    } catch (e) {
      ctx.report(`interior ${key}`, e);
      teardown();
      ui.toast(`${I.name} is closed today`);
      if (!instant) await fade(false);
    }
    busy = false;
    return !!cur;
  }

  function teardown() {
    camera.layers.set(0);
    ctx.inside = null;
    if (!cur) return;
    const c = cur; cur = null;
    try { c.mod.dispose?.(c.ix); } catch (e) { ctx.report(`interior ${c.I.key} dispose`, e); }
    c.ix._dispose();
    if (c.g) {
      scene.remove(c.g);
      c.g.traverse((o) => { o.geometry?.dispose(); if (o.material) for (const m of [].concat(o.material)) m.dispose(); });
    }
    c.view?.rt.dispose();
    if (A.mode === 'walk') Object.assign(A.cam, c.cam);          // Buzz may already own the camera
    ctx.emit('interiors:leave', { key: c.I.key });
  }

  async function leave(door, instant = false) {
    if (!cur || busy) return;
    busy = true;
    if (!instant) await fade(true);
    const I = cur.I, name = I.doors[door] ? door : cur.door, [x, z, yaw] = I.doors[name];
    teardown();
    const ox = x - Math.sin(yaw * D) * 1.2, oz = z + Math.cos(yaw * D) * 1.2;
    place(ox, gy(ox, oz), oz, yaw + 180);
    if (!instant) await fade(false);
    busy = false;
  }

  ctx.on('modeChange', ({ to }) => { if (cur && !busy && to !== 'walk') leave(cur.door, true); });

  function near() {                                              // markers within 150 m, prefetch within 60 m
    for (const I of INTERIORS) {
      const [x, z] = Object.values(I.doors)[0], dist = Math.hypot(A.pos.x - x, A.pos.z - z), id = `in:${I.key}`;
      if (!cur && dist < 60) load(I).catch(() => {});
      if (!cur && dist < 150) { if (!ctx.markers.has(id)) ctx.markers.set(id, { x, z, label: `${I.name} · enter`, color: '#B3A369', kind: 'pin', range: 40 }); }
      else ctx.markers.delete(id);
    }
  }

  function check() {
    if (!cur) return { ok: false, problems: ['not inside'] };
    const out = [], m = cur.mod.meta, p = new THREE.Vector3();
    for (const [door, [x, z, yaw]] of Object.entries(cur.I.doors)) {
      const s = m.spawn?.[door];
      if (!s) out.push(`${door}: no meta.spawn`);
      else {
        p.set(s[0], cur.yOff + s[1], s[2]);
        if (Math.abs(C.groundAt(p.x, p.z, p.y + 0.3) - p.y) > 0.05) out.push(`${door}: no floor under the spawn`);
        if (C.resolve(p.clone(), 0.35, 1.75)) out.push(`${door}: spawn inside a wall`);
      }
      if (!cur.ix._exits.has(door)) out.push(`${door}: no ix.exit`);
      const ox = x - Math.sin(yaw * D) * 1.2, oz = z + Math.cos(yaw * D) * 1.2;
      if (C.resolve(p.set(ox, gy(ox, oz), oz), 0.35, 1.75)) out.push(`${door}: outdoor exit point is blocked (door inside the footprint?)`);
    }
    return { ok: !out.length, problems: out, buildMs: +cur.buildMs.toFixed(1), captureMs: cur.view ? +cur.view.ms.toFixed(1) : null };
  }

  const floors = () => cur?.mod.meta.floors || [{ y: 0 }];
  Object.assign(window.rb, {
    enter, leave: (door) => leave(door ?? cur?.door, true),
    inside: () => (cur ? { key: cur.I.key, buildMs: cur.buildMs, captureMs: cur.view?.ms ?? null, floor: ctx.inside.floor } : null),
    itp: (x, y, z, yaw) => cur?.ix.tp(x, y, z, yaw),
    icam: (x, y, z, lx, ly, lz) => window.rb.cam(x, (cur?.yOff ?? 0) + y, z, lx, (cur?.yOff ?? 0) + ly, lz),
    icheck: check,
  });
  ctx.on('ready', () => { const p = ctx.params.get('in'); if (p) { const [k, dr] = p.split(':'); window.rb.entering = enter(k, dr, true); } });

  let tick = 0;
  return {
    update(dt) {
      if (cur && !busy) {
        if (A.pos.y < cur.yOff - 50) { teardown(); return; }      // teleported or fell out: we are outdoors now
        const rise = (cur.mod.meta.ceil ?? 3.4) - A.cam.height - 0.25;
        A.camPitch = Math.max(A.camPitch, -Math.asin(Math.min(1, Math.max(0.05, rise) / A.cam.dist)));
        const ly = A.pos.y - cur.yOff, f = floors();
        let fi = 0; for (let i = 0; i < f.length; i++) if (ly >= f[i].y - 0.5) fi = i;
        ctx.inside.floor = fi;
        try { cur.mod.update?.(dt, cur.ix); } catch (e) { ctx.report(`interior ${cur.I.key} update`, e); }
        cur.ix._update(dt);
      }
      if ((tick += dt) > 0.5) { tick = 0; near(); }
    },
  };
}

// Empty walkable shell of a ring: floor + ceiling slabs per level, inner wall faces with a glass band, colliders.
// levels: [0, 4.5] or [{ y: 4.5, holes: [stairRing] }]. Returns a Group (1 lit mesh + 1 window mesh).
function shell(ix, { ring, levels = [0], storey = 4, wall = '#E6E4DE', floor = '#B9B4A8', ceil = '#F2F0EA', windows = true, sill = 0.9, head = 2.9 }) {
  const { THREE } = ix, solid = [], glass = [], n = ring.length / 2;
  const shape = (flipZ, holes) => {
    const s = new THREE.Shape();
    for (let i = 0; i < n; i++) s[i ? 'lineTo' : 'moveTo'](ring[i * 2], flipZ ? -ring[i * 2 + 1] : ring[i * 2 + 1]);
    for (const h of holes || []) { const p = new THREE.Path(); for (let i = 0; i < h.length / 2; i++) p[i ? 'lineTo' : 'moveTo'](h[i * 2], flipZ ? -h[i * 2 + 1] : h[i * 2 + 1]); s.holes.push(p); }
    return s;
  };
  const quad = (out, ax, az, bx, bz, y0, y1) => {          // faces inward for an outer ring (positive signed area)
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az], 3));
    g.computeVertexNormals(); out.push(g);
  };
  const slab = (s, rot, y, hex) => {                       // same attributes as the quads, so merge works
    const g = new THREE.ShapeGeometry(s).toNonIndexed(); g.deleteAttribute('uv');
    return ix.paint(g.rotateX(rot).translate(0, y, 0), hex);
  };
  for (const L of levels) {
    const { y, holes } = typeof L === 'number' ? { y: L } : L;
    ix.floor(ring, y, holes);
    solid.push(slab(shape(true, holes), -Math.PI / 2, y, floor));                 // faces up
    solid.push(slab(shape(false, holes), Math.PI / 2, y + storey - 0.02, ceil));  // faces down
    for (let i = 0; i < n; i++) {
      const a = i * 2, b = ((i + 1) % n) * 2, ax = ring[a], az = ring[a + 1], bx = ring[b], bz = ring[b + 1];
      const nx = -(bz - az), nz = bx - ax, l = Math.hypot(nx, nz) || 1, o = 0.12 / l;   // inset 12 cm off the facade
      const px = ax + nx * o, pz = az + nz * o, qx = bx + nx * o, qz = bz + nz * o;
      ix.wall(px, pz, qx, qz, y, y + storey);
      const parts = [];
      if (windows && Math.hypot(bx - ax, bz - az) > 2) {
        quad(parts, px, pz, qx, qz, y, y + sill); quad(glass, px, pz, qx, qz, y + sill, y + head); quad(parts, px, pz, qx, qz, y + head, y + storey);
      } else quad(parts, px, pz, qx, qz, y, y + storey);
      for (const g of parts) solid.push(ix.paint(g, wall));
    }
  }
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(ix.merge(solid), ix.mat()));
  if (glass.length) grp.add(new THREE.Mesh(ix.merge(glass), ix.windowMaterial()));
  return grp;
}
```
Notes for the lead while landing it:
- Check the cube orientation once with a snapshot. three's render-target cubes sample without the x flip that
  `CubeTexture` needs. If the Campanile appears in the west glass, use `vec3(-d.x, d.y, d.z)`.
- `mergeGeometries` needs matching attributes and indexing. That is why `slab()` makes the ShapeGeometry
  non-indexed and drops its `uv`. Builders who merge their own parts must do the same, or merge returns null.
- `test_room.js` is `proto.js` rewritten as a contract module (about 40 lines). Register it only when
  `ctx.params.has('in')`, so it never ships as a real door.

### 5.2 Builders (one agent per interior)
- **Own:** `src/interiors/<key>.js` only, plus edits to `research/interiors/<key>.md`. Never edit the registry, the
  manager, the landmark or `main.js`. If a door position or yaw is wrong, report the exact registry line in the
  final report. The lead applies all registry corrections in one pass.
- **Start** by copying `test_room.js`. A good first hour: `ix.shell({ ring: ix.footprint('<osm id>'), levels:
  [0, 4.5] })` gives a walkable, windowed box of the real footprint. Then cut it down to the rooms that matter (a
  sub-ring), add the main room, stairs, exits, then furniture (merged, plus `InstancedMesh` for chairs, books and
  lockers), then 3-12 NPCs, then the shader detail.
- **Scope per building** (what reads as "inside X" in 2-3 rooms, from the research notes):

| Key | Rooms | Floors | Special |
|---|---|---|---|
| student_center | east lobby + grand stair, food court, the John Lewis mural hall | 3 (stairs) | 2 doors at different levels: `base` = L1, west door spawn on L2 |
| culc | atrium, the big stair, a classroom row, roof garden glimpse | 2-3 (stairs) + elevator | tall `ceil`, atrium light |
| library | Price Gilbert Grove level, Crosland's reading room | elevator for Crosland's floors | stacks as `InstancedMesh` |
| klaus | research-wing atrium, a lecture hall | 2 (stairs) | Binary Bridge landing on L3 is cut |
| ece (Van Leer) | connector lobby, a corridor, a lab | 1-2 | |
| crc | L2 lobby balcony over the fitness floor, the natatorium with the 1996 Olympic pool | 2 (stairs) | `meta.light` cool; water is an unlit `uTime` shimmer; 50 m pool is the biggest room (~60 k tris max) |
| mccamish | concourse, the bowl and the court | concourse + bowl tiers (`ix.box` tiers) | `cam.dist` 4, `ceil` 25 |
| ferst_center | lobby, the house and stage | 1 + raked floor (stairs) | dim, amber `meta.light` in the house; stage emissive |
| brittain | the great hall with the big window | 1 | window card covers the big window; stone faces in the shader |
| nav | entry hall, serving line, seating | 1-2 | Dining Wars board reads `ctx.dining` |
| west_village | feature stair, servery, seating | 2 (stairs) | Dining Wars board |
| tech_tower | portico vestibule, the 1888 doors, the cross corridor | 1 (+ elevator to an upper floor) | |

### 5.3 AGENTS.md section the lead adds
An "Interiors" section with the contract in 2.2, the kit table in 2.3, budgets from section 3, the test commands
from 4.1-4.2, and new ownership rows: `src/modules/interiors.js`, `src/interiors/index.js` and
`src/interiors/test_room.js` for the lead; `src/interiors/<key>.js` for that interior's agent, with the inside budget of
3 ms and 10 calls.

### 5.4 Requests to other owners (exact code; none of these blocks the build)
- **UI (`src/modules/ui.js`), needed before release:** while `ctx.inside` is set:
  - the readout's ELEV line shows `Level ${ctx.inside.floor + 1}`, not `pos.y` (the prototype showed 1284 m);
  - hide the screen waypoints and Tech Scan cards (`if (ctx.inside) return;` at the top of the waypoint and scan
    passes), because they project outdoor points from 1000 m up;
  - the minimap and full map stay as they are. They are correct because x and z are real.
- **buzz.js (optional, nicer):** at the top of the transform handler, `if (ctx.inside) { ctx.ui.toast('No flying
  indoors'); return; }`. Without it, the manager walks you out and Buzz transforms at the door.
- **npcs.js (optional, CPU):** `if (ctx.inside) return;` at the top of `update`. The crowd refills on the
  `teleport` that leaving emits.

## 6. Risks, and what to cut first

| Risk | Mitigation |
|---|---|
| Another module teleports you while inside (R, missions, `rb.tp`) | The safety net (`A.pos.y < yOff - 50` tears down silently); no module needs to know about interiors |
| UI leaks (elevation, waypoints, scan) | the three lines in 5.4; until then the leaks are only cosmetic |
| Door positions inside the solid OSM collider, or wrong yaw | `icheck` tests the outdoor exit point and every spawn; the lead verifies registry doors before builders start |
| Falling off an atrium edge | rails as `ix.wall`, the walk test in 4.2, the safety net as a last resort |
| Leaks over many entries | the kit owns every resource; the geometry and texture count check in 4.2 |
| Capture hitch on old phones | skipped on Low; Auto quality already moves weak phones to Low; worst case it costs a longer veil, not a dropped frame in play |
| Windows show a frozen moment | dimmed by the `uNight` difference; visits are minutes long; re-capture is deliberately not built |
| Seam: outdoor door art vs inside | spawn just inside the real door, facing in, same x and z, under a 0.25 s veil. It is a cut, and reads as one |
| Multiplayer later (deployment 3) | positions are real x and z; `y > 500` means "inside"; remote players inside a building can be shown on its interior layer or as a door badge. No re-plumbing |

**Cut order if time runs short:**
1. The cube-map window view (the painted sky ships everywhere instead: zero code in builders changes).
2. Indoor NPCs.
3. Real stairs (elevators only: one `ix.elevator` per building).
4. Secondary doors (one door per building).
5. Buildings, cut in this order: McCamish, Ferst, Van Leer, Tech Tower. That keeps the user's first-named places
   (Tech Tower, if time allows, CULC, the library, the Student Center, the CRC, Klaus) and the three halls Dining
   Wars needs.

Never cut: the safety net, `icheck`, disposal, the activity lock.
