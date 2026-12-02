# Interiors, design "walk-in": the rooms live inside the real shells

Deployment 2, "the insides of the major buildings". Angle: every interior is built at its real position inside its
real footprint, loads when the player comes near, and is entered by walking through the real front door. No
loading screen, no teleport, no second world. You can see into the lobby from the plaza and out to the campus from
the lobby.

This is not only a paper design. A working prototype (the Student Center Wenn block: lobby, grand stair, Levels 2
and 3, info desk, elevator, four students) ran against the live game in a scratch copy, with the shared-code
changes below applied. Every claim marked **[measured]** comes from it (headless Chrome, `tools/snap.mjs`, a loaded
laptop, so treat the milliseconds as rough).

| Prototype result | Value |
|---|---|
| Interior draw calls / triangles | 2 calls (solid + glass), 6,680 triangles [measured] |
| GPU attributes | 783 KB (non-indexed, 52 B per vertex) [measured] |
| Build / import | 7-10 ms build, 2-31 ms import [measured] |
| Bundle (esbuild, splitting on) | runtime + registry 4.2 KB (2.1 KB gz) at boot; kit 8.0 KB and the interior 1.7 KB load on approach [measured] |
| Colliders | 63 (after merging window runs; 626 before) [measured] |
| Walk-through | holding W from 12 m out on the plaza walks in through the door to the lobby floor [measured] |
| Stairs | holding W climbs 29 risers (4.7 m) to Level 2 in about 6 s with the existing walk code [measured] |
| Dispose | geometries 95 -> 97 -> 95, shell colliders back, roof height unchanged, `uCutN` back to 0 [measured] |
| Builder check | `rb.checkInterior('student_center')` -> ok, every floor 100% walkable, no low headroom [measured] |

Snapshots (scratchpad `agents/interiors/design_walkin/`): `sc_door.jpg` and `sc_inside.jpg` (today's game),
`p_out.jpg` (plaza, 16:30, the lobby seen through the glass), `p_night.jpg` (21:00, warm lobby through the glass),
`p_lobby.jpg`, `p_stair.jpg` (Level 2, looking back down the stair hole), `p_doorway.jpg` (inside, looking out
through the recess glass at the campus).

---

## Why walk-in

- **It is the campus.** A 1:1 campus is the product. A door that teleports to a box somewhere else breaks the
  promise the exterior made. Walking in keeps the map, the minimap, the clock, the light and the other students
  coherent: you see Tech Green through the Student Center glass, and the sun sets outside the window while you stand
  in the lobby.
- **See out comes free.** The shells are front-face-only meshes. From inside, a shell wall is invisible
  (`sc_inside.jpg`: a camera inside today's Student Center sees straight out). So the interior's own inner walls
  decide what you see: where they have a window opening, you look out at the real world. No render targets, no fake
  views.
- **See in costs one shader test.** A small list of cut boxes (oriented boxes, world space) discards shell and
  ground fragments inside them: the door opening, the lobby glass. Behind the cut is the real interior.
- **Night just works.** At 21:00 the lobby is warm, lit by the same `indoorLight` the interior uses, and reads
  through the glass exactly like the painted warm windows beside it (`p_night.jpg`).
- **Gameplay composes.** Buzz can fly into the CULC atrium. Dining Wars projectiles hit the real interior walls
  through `segmentHit`. NPCs are the same characters everywhere. Nothing needs a "which world am I in" flag.

The weak points are real; here is how each one is solved.

| Weak point | Solution |
|---|---|
| Shells are merged meshes with painted windows | Never edit them. Cut boxes discard shell fragments where we want to see in (door, entrance glass). From inside, front-face culling already hides the shell; the interior draws its own inner wall faces, with real openings where it wants views. |
| Doors are not openings | Collision: the shell colliders are shrunk to their roof slab while the interior is live (`collide.shapes(id)`, restore on dispose); the interior's perimeter walls re-close the outline, with gaps at the doors. Visual: a cut box at each door. |
| Terrain inside the footprint (Student Center: the DEM is up to 3.8 m above Level 1) | A `base` shape replaces the terrain under the footprint for `groundAt` (`collide.baseAt`), and a volume box discards the ground mesh inside. |
| Ceilings vs the third-person camera | The rig already pulls in from walls (`segmentHit` sees the interior walls). The runtime wraps `cameraDrivers.play/pause` and clamps the camera under the slab above (`I.ceilAt`), and sets a tighter walk camera indoors (dist 3.2, shoulder 0.3, fov 60). |
| Memory and draw calls | At most 2 interiors live (1 on phones and during an activity); 2-3 draw calls and 30k triangles each; full dispose on leaving 160 m. |
| Heights and floors must match the exterior | Floors are read from the landmark's own constants (Student Center: `FW`, `W2`, `WR`) and the shell colliders (`I.shellRing(id)`); the builder check verifies roof height, walkable floors and headroom. |

---

## 1. Player flow

**Finding a door.** When an interior is live (player within about 90 m of its footprint), each door in
`meta.doors` becomes a marker `{ kind: 'door', range: 30 }`: on the minimap and map always, as a screen waypoint only
within 30 m. The doors are also the real, lit entrances of the shell, now open (a cut box shows the lobby behind
the glass). There is no "Enter" prompt: you walk in. (UI owner: draw `kind: 'door'` as a small gold doorway glyph;
until then it falls back to a pin.)

**Entering.** Crossing the door line: the runtime notices the player is inside a room ring, sets the indoor
camera, and shows a HUD panel `Student Center · Level 1` (`ctx.ui.panel('interior', ...)`). The UI's existing
"Entering ..." place banner already fires near the building; nothing else interrupts.

**Moving inside.**
- Walking, sprinting and jumping are the normal walk mode. Interior floors are walkable collider slabs, walls are
  colliders, so all existing physics applies.
- Camera: dist 3.2 m, shoulder 0.3, fov 60 while inside and walking (eased by the rig), restored at the door. The
  rig's own wall pull-in works on interior walls; the runtime clamps the camera 0.25 m under the slab above. In a
  double-height atrium there is no slab, so the camera is free.
- Stairs between floors are real: 0.17 m risers, 0.30 m goings, cheek walls as rails. The walk code's step-up
  (look 0.4 m ahead, climb up to 0.5 m) climbs them with no changes (measured).
- Elevators: `I.lift(x, z, floors)` puts an `[E] Elevator` prompt on every floor at the lift door;
  `ctx.ui.choose` picks the floor and the player is moved to the same spot on that floor. This is the phone-friendly
  shortcut for 7-floor Crosland.
- Things to do: `I.use(...)` for E prompts (info desk, menus, the CRC pool edge, Ferst stage). Kept small in
  deployment 2.

**Leaving.** Walk out of any door. A map jump or `rb.tp` leaves too; the runtime disposes the interior once the
player is 160 m away.

**The Wreck.** It cannot enter. While the mode is anything other than `walk` or `buzz` (wreck, traditions' `trike`)
the runtime adds a bar collider across each door of every live interior (`in:<key>:bars`), removed when you get
out. Getting out of the car near a door works as now (`exitSpot` uses `segmentHit` / `resolve`).

**Buzz.** Buzz may walk or fly in through any door wide enough (R_FLY 0.55-0.9 m, so about 2 m doors and up).
Inside, ascent stops at the slab above (Buzz's own `resolve` on climb hits the slab; the camera clamp keeps the
view under it). Transforming inside is allowed. Roofs stay where they were (the shell's roof slab is kept), so
perching and the T heist are unchanged.

**Dining Wars.** The round is outdoors and stays outdoors: zones and the join/restock doors are not moved. While a
round runs (`ctx.activity` set) at most one interior is live, to hold the phone frame budget with the rival crowd.
Food throws already test `segmentHit`, so interior walls block them. Optional later (dining_wars owner): when an
interior sets `ctx.anchors.navCounter` / `willageCounter` (a `{ pos }` at the serving line), restock there too.

**Traditions.** Cake race and Mini 500 run outdoors; the trike is barred at doors like the Wreck. The steam whistle
is audio and plays inside. George P. Burdell signatures inside buildings are a good deployment-2.1 add (traditions
owner reads an anchor list), not in scope.

---

## 2. Architecture

### Files

| File | Owner | What |
|---|---|---|
| `src/core/look.js` | lead | + cut boxes (`uCutN/AABB/CamIn/A/B` in `U`, per-material `uCutOn`), `cutTest()`, `indoorLight()` |
| `src/core/collide.js` | lead | + `base` option, `baseAt(x, z)`, `shapes(id)` |
| `src/main.js` | lead | + `['interiors', ...]` in MODULES; clamp `dt >= 0` (a real bug, see Risks) |
| `src/modules/player.js` | player (lead asks) | 2 lines: `ctx.heightAt` -> `col.baseAt` in the step-up test and the "never lost" test |
| `src/modules/interiors.js` | lead | runtime: load / dispose, shell swap, cuts, camera clamp, bars, markers, HUD floor, test hooks |
| `src/interiors/index.js` | lead | registry: `{ key, at, r, load }` per interior (no import until near) |
| `src/interiors/kit.js` | lead | the builder handle `I` (geometry, colliders, cuts, NPCs, prompts), the shared interior materials |
| `src/interiors/<key>.js` | one agent each | one interior |
| `research/interiors/<key>.md` | that agent | research (11 already exist) |

No landmark file changes. No `buildings.js`, `ground.js` or UI changes are required (a door glyph is optional).

### The interior contract

```js
// src/interiors/<key>.js
export const meta = {
  key: 'student_center',
  name: 'Student Center',                        // HUD panel and door marker label
  landmark: 'student_center',                    // whose shell materials obey cut boxes; null for a procedural building
  shell: [                                       // collider ids of the shell (read them in the landmark file)
    { id: 'student_center:wenn1', keep: 'none' },  //   'none': switched off while live
    { id: 'student_center:wenn', keep: 'roof' },   //   'roof' (default): shrunk to its top 0.4 m, still a walkable roof
  ],
  floors: [                                      // world y of each finished floor, low to high
    { name: 'Level 1', y: 6.72 },
    { name: 'Level 2', y: 11.42, spawn: [-135, 11.42, 50, 180] },  // optional per-floor test spawn [x, y, z, headingDeg]
  ],
  doors: [{ x: -120.1, z: 72.0, y: 6.72, w: 3.6, h: 2.7, heading: 90, name: 'Student Center' }],  // heading: compass deg, facing out
  spawn: [-124, 6.72, 72, 270],                  // ?in=student_center
};
export async function build(ctx, I) {            // fill I; may `await I.yield()` between floors; may return { update(dt, ctx) }
  I.base(ring, y); I.volume(...); I.cut(...);
  I.floor(...); I.perimeter(...); I.stairs(...); I.box(...); I.npc(...); I.use(...); I.lift(...);
}
```

Rules for builders:
- Use only `I.*` (plus `ctx.look`, `ctx.heightAt`, `ctx.world`, reading the landmark's constants). Never call
  `ctx.collide.add*`, `ctx.interact.add`, `scene.add` or `ctx.markers` directly: the handle tracks everything so
  the runtime can dispose it. All colliders get the id `in:<key>`.
- One shared solid material and one shared glass material for every interior (made once in the kit). At most one
  extra mesh with its own `ctx.look` material per interior, through `I.add(mesh)` (CRC pool water, McCamish court
  lines).
- Colours as sRGB hex; painted detail by kind (`K.TILE`, `K.CARPET`, `K.WOOD`, `K.CEIL` with light panels,
  `K.LIGHT` for emissive screens and signs). No textures, no photos, no three.js lights.

### How it loads

`src/interiors/index.js` holds only positions and `import()` thunks, so esbuild puts every interior in its own chunk
and the kit in a shared chunk; the first download grows by the 4.2 KB runtime and registry only [measured]. Every
0.25 s the runtime computes `d = |player - at| - r` per interior, sorts, and:
- `d < 90 m` and among the nearest `max` (2 desktop, 1 phone or during an activity): import + build.
- `d > 160 m` or no longer among the nearest `max`: dispose.

On build: `kit.createInterior(ctx, meta)` -> `await build(ctx, I)` -> `I.finish()` (merges into two meshes and adds
them) -> shell swap (`collide.shapes(id)`: roof-only or off; previous values saved on the shape) -> cuts uploaded
-> door bars if driving -> door markers. On dispose: everything in reverse, and the roof height is checked equal to
before.

### The outdoor world is kept

Nothing outdoors is hidden. That is the point: through every opening you see the real campus at the real time of
day. The cost is that the outdoor frame is still drawn while you are inside (no occlusion culling). Measured on the
prototype, the interior adds 2 calls and about 1 ms (mostly the four NPCs, see the budget). If phones need it
later, the cheap lever is hiding the `grass` and `props` layers while the camera is inside (`rb.layer`), not
hiding the world.

### Cut boxes (the see-in mechanism)

`U.uCutA[i] = (cx, cz, cos yaw, sin yaw)`, `U.uCutB[i] = (half w, half d, y0, y1)`, yaw as `collide.addBox`. Up to
32 live boxes, at most 12 per interior. Signs carry flags:
- `half d < 0`: an **interior volume**. Cuts terrain and shell inside it, and lit materials that are not cut
  (characters, Buzz, vehicles, the T) are lit with `indoorLight` inside it, so the students in the lobby are lit
  like the lobby, not like the shadowed outdoors.
- `half w < 0`: **inside only**: active only while the camera is inside a live interior. For shells drawn
  double-sided (Brittain, Tech Tower), whose painted inner faces would otherwise show in the window openings.

Which materials are cut is a per-material uniform `uCutOn` (default 0, so characters and vehicles are never cut).
The runtime flips it to 1 for the `ground`, `buildings`, `grass`, `props` layers and, when an interior goes live,
for its landmark's group. Flipping a uniform does not recompile anything. Each fragment pays one compare against
the AABB of all boxes; only fragments inside it loop over the boxes.

Builder rules: a door cut straddles the shell wall (`I.cut(a, b, y0, y1, depth 1.0-1.2)`); a see-in glass cut stays
within one storey (so no slab edge shows); a volume stays at least 0.4 m inside the shell walls and below the roof
(`roof - 0.7`). Check them with the far-away comparison shot in section 4.

### Collision inside

- Floors: `I.floor(ring, y, { holes })`: a walkable polygon `[y - 0.3, y]`; holes for stairs and atria. It is also
  the ceiling of the room below (drawn as the slab underside, used by the camera clamp).
- Walls: `I.perimeter(ring, y0, y1, { doors, windows })` builds the inner face of the exterior wall 0.06 m inside
  the outline (corners overlap by the wall thickness), and colliders: one box per run between doorways plus a lintel
  over each doorway. Window openings stay solid in collision (the camera and Buzz never leave through the glass).
  Interior partitions: `I.wall(a, b, y0, y1, { open })`, same rules.
- Stairs: `I.stairs({ x, z, heading, w, y0, y1 })`: one box collider per step (top = its tread), cheek walls up to
  1 m above the landing. Returns the top point so the builder can cut the hole above.
- Below grade: `I.base(ring, y)` makes `groundAt` and `baseAt` treat y as the terrain under the footprint
  (needed at the Student Center, CULC L1, Van Leer L1, the library's Grove Level, West Village).

### Light and materials inside

`indoorLight(n)` (in `look.js`, so characters and interiors share it): by day a mix of the sky's shade colour and
the sun tint with a floor of warm fixture light, at night warm fixtures; two-tone by facing (up 1.0, walls 0.8,
ceilings 0.62), so shade keeps hue. No three.js lights. The interior material is an `unlitMaterial` that multiplies
its painted albedo by `indoorLight` and adds ceiling light panels and screens as emissive (after fog, like the
painted windows), stronger at night (`uNight`). Glass is one transparent double-sided `unlitMaterial` tinted by the
horizon colour. Interiors are not shadow casters (the shell roof already shades them).

### NPCs inside

`I.npc({ x, z, y, heading, path, speed })` uses `ctx.characters.make()`: the same instanced mesh as every student,
so **no extra draw calls**, but about 35k triangles each [measured: 4 NPCs = +139k triangles]. Cap: 6 per interior
on desktop, 3 on touch (the kit returns null beyond). Standing or ping-ponging along a short path.

---

## 3. Performance and memory budget

Per interior (enforced by `rb.checkInterior`):

| Item | Budget | Prototype |
|---|---|---|
| Draw calls | <= 3 (solid, glass, one special) | 2 |
| Triangles (geometry) | <= 30k; <= 15k when `I.detail < 0.6` (Low: skip furniture) | 6.7k |
| NPCs | <= 6 desktop / 3 touch | 4 |
| GPU attribute memory | <= 5 MB | 0.78 MB |
| Colliders | <= 600 | 63 |
| Cut boxes | <= 12 | 2 |
| Build time | <= 60 ms desktop, and `await I.yield()` between floors so no frame blocks > ~30 ms on a phone | 7-10 ms |
| Chunk | <= 30 KB minified | 1.7 KB |
| Live at once | 2 desktop, 1 touch, 1 during an activity | |

Worst case on a phone: one live interior, 3 calls, 30k + 3 x 35k triangles, about 5 MB. That is the size of one
landmark plus a few students, inside a frame already budgeted for the outdoors.

Disposal: geometries disposed (shared materials kept), `collide.remove('in:<key>')`, shell shapes restored, prompts
removed, NPC slots freed, markers deleted, cuts re-uploaded. Verified with `renderer.info.memory.geometries` back to
its baseline and `groundAt` at the roof unchanged.

How to measure:
- `rb.interiors()` -> per interior `{ st, importMs, buildMs, calls, tris, kb, colliders, cuts, npcs }`.
- Frame cost: `--bench` at the same outside spot with `&nointeriors` and without (the runtime honours
  `nointeriors`), and inside on `--mobile`. Report both numbers; the machine is shared, so say when they are noisy.
- Bundle: `npm run build` and read the chunk sizes it prints.

---

## 4. Testing

URL parameters (runtime):
- `in=<key>` spawns at `meta.spawn` after the interior is built (it builds during boot, before `rb.ready`);
  `in=<key>:<floorIndex>` uses that floor's `spawn`.
- `nointeriors` turns the runtime off (before / after comparisons).
- Debug: `rb.enter(key, floor)`, `rb.leave(key)`, `rb.interiors()`, `rb.checkInterior(key)`.

`rb.checkInterior(key)` returns `{ ok, bad[], floors[], ...stats }` and checks: the budgets above; the roof height
at the footprint centre is unchanged (Buzz perches, spawns); for every door, chest-height `segmentHit` from 1.5 m
outside to 1.5 m inside is clear, there is floor 1.5 m inside at the door's y, and that point is inside a room;
for every floor, on a 2 m grid inside its rooms, >= 80% is walkable floor at that y and no point has under 2.4 m of
headroom.

Each builder runs, one at a time (`$S` = their scratch folder):

```
B="http://localhost:5173/?snap&play"
node tools/snap.mjs "$B&in=KEY&hour=16.5" $S/lobby.jpg --w 960 --h 540 --check --bench --eval "return rb.checkInterior('KEY')"
node tools/snap.mjs "$B&in=KEY:1&hour=16.5" $S/floor2.jpg --w 960 --h 540 --check
node tools/snap.mjs "$B&spawn=X,Z,HEADING&hour=16.5" $S/door_day.jpg --w 960 --h 540 --check --eval "$WAIT"   # 12 m outside the main door, facing it
node tools/snap.mjs "$B&spawn=X,Z,HEADING&hour=21" $S/door_night.jpg --w 960 --h 540 --check --eval "$WAIT"
node tools/snap.mjs "$B&in=KEY&hour=16.5" $S/phone.jpg --mobile --check --bench
node tools/snap.mjs "$B&cam=FAR...&hour=16.5" $S/far_on.jpg --w 960 --h 540 --eval "$WAIT"   # 60 m away: must match
node tools/snap.mjs "$B&nointeriors&cam=FAR...&hour=16.5" $S/far_off.jpg --w 960 --h 540         # except the cut glass
```
with `WAIT='for (let i=0;i<60&&!rb.interiors().some(s=>s.st==="live");i++) await new Promise(r=>setTimeout(r,100)); await new Promise(r=>setTimeout(r,1500));'`.

The walk-through test (doors and stairs, real physics), from the prototype:

```js
// --eval: start 12 m outside a door facing it, hold W for 7 s, expect to end inside on the door's floor
for (let i = 0; i < 60 && !rb.interiors().some((s) => s.st === 'live'); i++) await new Promise((r) => setTimeout(r, 100));
const A = rb.ctx.avatar, k = (t) => window.dispatchEvent(new KeyboardEvent(t, { code: 'KeyW' }));
k('keydown'); rb.frames(420); k('keyup'); rb.frames(1);
return A.pos.toArray().map((v) => +v.toFixed(1));
```

---

## 5. Parallel build

The lead lands, in this order, before any interior agent starts (about half a day):
1. The `look.js`, `collide.js` and `main.js` changes (appendix A), and asks the player owner for the two
   `baseAt` lines (or makes them, by agreement).
2. `src/interiors/kit.js`, `src/modules/interiors.js` (appendix B and C).
3. `src/interiors/index.js` with all 12 entries (appendix D) and a stub per key:
   `export const meta = { key: 'KEY', name: 'NAME', landmark: null, shell: [], floors: [], doors: [], spawn: [0, 0, 0, 0] };
   export async function build() {}`
4. The Student Center as the reference interior (appendix E), and an "Interiors" section in AGENTS.md: the
   contract above, the budgets, the test commands, and the ownership rows.
5. A boot check: `node tools/snap.mjs "http://localhost:5173/?snap&play" x.jpg --check` and a bench at spawn, before
   and after (with no interior near spawn, the only change is the AABB test in every fragment).

Then each agent owns exactly `src/interiors/<key>.js` and `research/interiors/<key>.md`, and touches nothing else:
- The registry entry (`at`, `r`) is the lead's; an agent who finds it wrong reports the corrected numbers.
- Colliders, prompts, markers and cuts are namespaced by the kit (`in:<key>`), so agents cannot collide.
- Cut boxes: <= 12 per interior keeps two live interiors under the 32 cap.
- Landmark files are read, never edited: the shell collider ids, outlines and floor constants come from there.
- Two interiors can be tested side by side (`?in=` on each); adjacent pairs (CULC and the library, which connect at
  CULC L3/L4) are separate files, and the bridge between them is out of scope.

| Key | Building | Shell source | Notes |
|---|---|---|---|
| `student_center` | John Lewis Student Center | `student_center.js` (`wenn1`, `wenn`, `stamps1`, `stamps`, `stampsRoof`) | reference; add Stamps Commons |
| `ferst_center` | Ferst Center | procedural (`buildings.js`), shell ids = OSM ids | landmark is a stub: `landmark: null` |
| `culc` | Clough Commons | `culc.js` (`culc:bar`, `culc:box`, ...) | 5 levels, atrium; L1 below grade (`I.base`) |
| `library` | Price Gilbert + Crosland | `crosland_pg.js` | Grove Level main door; lift for Crosland 7 |
| `klaus` | Klaus | `klaus.js` (`klaus:atrium`, `klaus:wing`, ...) | atrium first; the arc's cut boxes are chords |
| `ece` | Van Leer | `ece.js` | L2 entrance, L1 buried on the west |
| `crc` | Campus Recreation Center | `crc.js` | natatorium + 1996 pool via `I.add` (water) |
| `mccamish` | McCamish Pavilion | procedural | court and bowl as one big room |
| `brittain` | Brittain Dining Hall | `brittain.js` (double-sided shell: inside-only cuts) | |
| `nav` | North Avenue Dining Hall | `nav.js` | serving line; optional `ctx.anchors.navCounter` |
| `west_village` | West Village | `west_village.js` | 3 levels on a slope, bridges at L2/L3 |
| `tech_tower` | Tech Tower | `tech_tower.js` (double-sided) | first floor hall and stair only |

---

## 6. Risks and what to cut first

Risks:
1. **A real pre-existing bug, found by the prototype.** The first `requestAnimationFrame` stamp can be earlier than
   `last`, so `dt` is negative; in `walkUpdate` a negative `acc` with zero velocity divides 0/0, the position
   becomes NaN and "never lost" sends the player to the spawn. With a normal spawn it is invisible (spawn to spawn);
   with `?in=` it put the player on Tech Green in about 1 of 3 runs. Fix in `main.js`:
   `frame(Math.min(0.1, Math.max(0, ms / 1000)))` (verified: 3 of 3 correct after).
2. **Cut boxes are boxes.** Curved or angled walls (Klaus arc, CULC pods, McCamish bowl) need several chords;
   the 12-per-interior cap may limit see-in to the main entrances. Acceptable: see-out is unlimited.
3. **Exterior/interior mismatch.** Painted windows are not openings; inner window openings are where the builder
   puts them. From outside you cannot tell (painted glass is opaque); from inside you see out where the openings
   are. Only see-in cuts must line up with the painted storey bands, hence the one-storey rule.
4. **Other code that reads `ctx.heightAt` as "the floor".** Only walking (player.js, Buzz walking) matters for
   below-grade floors; the player change is two lines, Buzz's is the same two lines in its walk code (ask its owner).
   NPCs and Dining Wars use `groundAt`, which already honours `base`.
5. **Characters cost triangles.** 35k each; the NPC cap is the lever.
6. **The outdoor world still renders inside.** Same cost as standing outside; if a phone struggles indoors, hide
   `grass` and `props` while the camera is inside.
7. **Wandering campus NPCs** (npcs.js) can follow the player in through an open door. Harmless; if it looks wrong,
   the npcs owner skips targets where `collide.shapesAt` contains an `in:` shape.
8. **Light calibration.** `indoorLight` was tuned by eye at 16:30 and 21:00 only; check morning and noon.

Cut first, in this order: NPC walkers (keep a few standing) -> elevators (stairs are enough) -> see-in cuts other
than the main entrance -> floors above the second -> furniture (keep counters and seating) -> Nav and Brittain
(Dining Wars already makes them places) -> below-grade floors (start at the main-door level). Never cut: walking
in through the real door, the ceiling clamp, disposal.

---
## Appendix A. Shared-code changes (exact)

All four were applied to a scratch copy and run (boot `--check` clean, `glError` 0).

### `src/core/look.js`

In `U`, after `uShadowParams`:
```js
  // Interiors (src/modules/interiors.js) write these. Box i: A = (cx, cz, cos yaw, sin yaw), B = (half w, half d, y0, y1),
  // yaw as collide.addBox. half w < 0: only while the camera is inside an interior. half d < 0: an interior volume.
  uCutN: { value: 0 },
  uCutAABB: { value: new THREE.Vector4() },        // xmin, zmin, xmax, zmax of all live boxes (early out)
  uCutCamIn: { value: 0 },
  uCutA: { value: Array.from({ length: 32 }, () => new THREE.Vector4()) },
  uCutB: { value: Array.from({ length: 32 }, () => new THREE.Vector4()) },
```
In `GLSL_LOOK`, after `uniform vec4 uShadowParams;`:
```glsl
uniform int uCutN;
uniform vec4 uCutAABB;
uniform float uCutCamIn;
uniform vec4 uCutA[32];
uniform vec4 uCutB[32];
uniform float uCutOn;   // per material: 1 = this material is cut (shells, ground), 0 = never (characters, vehicles)

// 0 = in no box, 1 = in a cut box (doors, glass), 2 = in an interior volume (cut, and lit as indoors).
float cutTest(vec3 p) {
  if (uCutN == 0 || p.x < uCutAABB.x || p.z < uCutAABB.y || p.x > uCutAABB.z || p.z > uCutAABB.w) return 0.0;
  float k = 0.0;
  for (int i = 0; i < 32; i++) {
    if (i >= uCutN) break;
    vec4 a = uCutA[i], b = uCutB[i];
    if (b.x < 0.0 && uCutCamIn < 0.5) continue;
    vec2 d = p.xz - a.xy;
    vec2 l = vec2(d.x * a.z - d.y * a.w, d.x * a.w + d.y * a.z);
    if (abs(l.x) < abs(b.x) && abs(l.y) < abs(b.y) && p.y > b.z && p.y < b.w) k = max(k, b.y < 0.0 ? 2.0 : 1.0);
  }
  return k;
}

// Indoor light, two-tone by facing: daylight through the glass by day, warm fixtures at night. Shade keeps hue.
vec3 indoorLight(vec3 n) {
  vec3 lamp = vec3(1.0, 0.86, 0.68);
  vec3 key = mix(max(mix(uShadeMul, uSunTint, 0.3), lamp * 0.6), lamp * 0.75, uNight) * 0.85;
  return key * (n.y > 0.5 ? 1.0 : n.y < -0.5 ? 0.62 : 0.8);
}
```
In `fragmentShader()`, first lines of `main()`:
```glsl
  float cutK = cutTest(vWorld);
  if (uCutOn > 0.5 && cutK > 0.5) discard;
```
and the lit line becomes:
```js
    ? 'vec3 col = (cutK > 1.5 ? albedo * indoorLight(n) : twoTone(albedo, n, sunShadow(vWorld, n))) * shadeK;'
```
In `make()`: `uniforms: { ...U, uCutOn: { value: 0 }, ...(o.uniforms || {}) },` (a fresh per-material uniform).

### `src/core/collide.js`

```js
// addPolygon: keep the option
    polys.push({ rings, top: o.top ?? 1e4, bottom: o.bottom ?? -1e4, id: o.id ?? '', walkable: o.walkable !== false, base: o.base, alive: true, minx, maxx, minz, maxz });

// new, before groundAt
  // Terrain height, or the `base` of a shape that overrides it (interiors with floors below grade).
  function baseAt(x, z) {
    const cell = polyCells.get(cj(z) * nx + ci(x));
    if (cell) for (const pi of cell) { const p = polys[pi]; if (p.alive && p.base !== undefined && inPoly(x, z, p)) return p.base; }
    return heightAt(x, z);
  }
  // The live shape objects of an id (interiors shrink a shell to its roof slab while they are loaded, then restore it).
  function shapes(id) { return (byId.get(id) || []).map((pi) => polys[pi]); }

// groundAt: first line
    let g = baseAt(x, z);

// export
  return { addPolygon, addCircle, addBox, remove, groundAt, baseAt, shapes, resolve, segmentHit, shapesAt, get count() { return polys.length; } };
```
A `base` shape is added with `top: -1e4, bottom: -1e4, walkable: false`, so `resolve` and `segmentHit` ignore it.

### `src/main.js`

```js
  ['traditions', () => import('./modules/traditions.js')],
  ['interiors', () => import('./modules/interiors.js')],      // last: wraps the camera drivers player.js set
];
...
    frame(Math.min(0.1, Math.max(0, ms / 1000)));   // the first rAF stamp can precede `last` (negative dt -> NaN walk)
```

### `src/modules/player.js` (ask the player owner)

```js
// walkUpdate, step-up test
      if (ga > p.y + 0.02 && ga > col.baseAt(ax, az) + 0.05) p.y = ga;   // was ctx.heightAt(ax, az)
// walkUpdate, "never lost" test
    if (cx !== p.x || cz !== p.z || p.y < col.baseAt(cx, cz) - 1) {     // was ctx.heightAt(cx, cz)
```

## Appendix B. `src/interiors/kit.js` (ran in the prototype)

```js
// Interiors kit: everything an interior builder makes goes through the handle `I` made here, so the runtime can
// count it and dispose all of it. Loaded lazily with the first interior (its own chunk). Owned by the lead.
//
//   I.wall(ax, az, bx, bz, y0, y1, { t, hex, k, open: [[u0, u1, v0, v1, glass?]] })   visual + collider pieces
//   I.perimeter(ring, y0, y1, { t, hex, k, doors, windows(edgeIndex, len) -> openings })  inner face of the shell
//   I.floor(ring, y, { holes, t, hex, under, k, kUnder })   walkable slab; its underside is the ceiling below
//   I.stairs({ x, z, heading (deg, uphill), w, y0, y1, hex })  -> { x, z } of the top
//   I.box(cx, cz, hw, hd, yawRad, y0, y1, hex, k, solid = true)   furniture, counters, columns
//   I.glassPane(ax, az, bx, bz, y0, y1)
//   I.cut(ax, az, bx, bz, y0, y1, depth, { inside })   a cut box straddling a wall segment (doors, see-in glass)
//   I.volume(ring-as-rect: x0, z0, x1, z1, y0, y1)       interior volume (cuts terrain and shell inside, relights characters)
//   I.base(ring, y)                                      terrain under the footprint reads as y (floors below grade)
//   I.npc({ look, x, z, y, heading, path, speed }), I.use({ x, y, z, r, label, use, when }), I.lift(x, z, floors)
//   I.add(mesh)   one special mesh with its own look material (pool water), disposed with the rest
//   I.shellRing(id) -> the first ring of a shell collider (flat [x, z, ...])
import * as THREE from 'three';

export const K = { PLAIN: 0, TILE: 1, CARPET: 2, WOOD: 3, CEIL: 4, LIGHT: 7 };

export function inRing(x, z, r) {
  let inside = false;
  for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) {
    const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
const area = (r) => { let a = 0; for (let i = 0, n = r.length / 2; i < n; i++) { const j = (i + 1) % n; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; } return a / 2; };
const F32 = (r) => (r instanceof Float32Array ? r : new Float32Array(r.flat ? r.flat() : r));

let MAT = null;
function materials(ctx) {
  if (MAT) return MAT;
  const L = ctx.look;
  const solid = L.unlitMaterial({
    vertexColors: true,
    vertexPars: 'attribute float aK; varying float vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: 'varying float vK;',
    fragmentMain: /* glsl */ `
      int k = int(vK + 0.5);
      vec3 P = vWorld;
      float lamp = 0.0;
      if (k == 1) {
        vec2 g = fract(P.xz / 0.6);
        albedo *= mix(1.0, 0.82, step(0.965, max(g.x, g.y))) * (0.95 + 0.1 * hash2(floor(P.xz / 0.6)));
      } else if (k == 2) {
        albedo *= 0.9 + 0.2 * fbm3(P.xz * 2.5);
      } else if (k == 3) {
        float row = floor(P.z / 0.15);
        albedo *= 0.86 + 0.18 * hash2(vec2(row, floor(P.x / 1.9 + hash2(vec2(row, 7.0)))));
      } else if (k == 4) {
        vec2 g = fract(P.xz / 0.6);
        albedo *= mix(1.0, 0.86, step(0.965, max(g.x, g.y)));
        vec2 c = fract(P.xz / 2.4);
        lamp = step(0.375, c.x) * step(c.x, 0.625) * step(0.25, c.y) * step(c.y, 0.75);
      } else if (k == 7) {
        lamp = 1.0;
      }
      albedo *= indoorLight(n);
      emissive = (k == 7 ? vColor : vec3(1.0, 0.9, 0.74)) * lamp * (0.3 + 0.5 * uNight);`,
  });
  const glass = L.unlitMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    fragmentMain: 'albedo = mix(uHorizon, uSkyMid, 0.5) * 0.85; alpha = 0.22;',
  });
  return (MAT = { solid, glass });
}

function builder() {
  const P = [], N = [], C = [], Kk = [];
  const col = new THREE.Color();
  const push = (v, n) => { P.push(v[0], v[1], v[2]); N.push(n[0], n[1], n[2]); C.push(col.r, col.g, col.b); Kk.push(cur); };
  let cur = 0;
  // quad o +- u +- v, counter-clockwise seen from u x v
  function face(o, u, v, hex, k) {
    col.set(hex); cur = k;
    const n = new THREE.Vector3(...u).cross(new THREE.Vector3(...v)).normalize().toArray();
    const c = (a, b) => [o[0] + a * u[0] + b * v[0], o[1] + a * u[1] + b * v[1], o[2] + a * u[2] + b * v[2]];
    const A = c(-1, -1), B = c(1, -1), Cc = c(1, 1), D = c(-1, 1);
    for (const p of [A, B, Cc, A, Cc, D]) push(p, n);
  }
  function tri(a, b, c, n, hex, k) { col.set(hex); cur = k; for (const p of [a, b, c]) push(p, n); }
  // oriented box, yaw as collide.addBox: local x = (cos, -sin), local z = (sin, cos)
  function box(cx, cz, hw, hd, yaw, y0, y1, hex, k = 0, bottom = false) {
    const c = Math.cos(yaw), s = Math.sin(yaw), hy = (y1 - y0) / 2, oy = (y0 + y1) / 2;
    const ex = [c * hw, 0, -s * hw], ez = [s * hd, 0, c * hd], ey = [0, hy, 0], neg = (a) => a.map((x) => -x);
    const at = (d) => [cx + d[0], oy + d[1], cz + d[2]];
    face(at(ex), ey, ez, hex, k); face(at(neg(ex)), ez, ey, hex, k);
    face(at(ez), ex, ey, hex, k); face(at(neg(ez)), ey, ex, hex, k);
    face(at(ey), ez, ex, hex, k); if (bottom) face(at(neg(ey)), ex, ez, hex, k);
  }
  function build() {
    if (!P.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(Kk, 1));
    g.computeBoundingSphere();
    return g;
  }
  return { face, tri, box, build };
}

export function createInterior(ctx, meta) {
  const { THREE: T, collide: col } = ctx;
  const ID = `in:${meta.key}`;
  const G = builder(), GL = builder();
  const group = new T.Group(); group.name = ID;
  const slabs = [], rooms = [], uses = [], npcs = [], cuts = [];
  let nCol = 0, nUse = 0;
  const addCol = (fn) => { fn(); nCol++; };

  const I = {
    key: meta.key, meta, group, slabs, rooms, cuts, K, detail: ctx.quality.detail,
    get colliders() { return nCol; },
    yield: () => new Promise((r) => setTimeout(r, 0)),
    shellRing(id) { const p = col.shapes(id)[0]; return p ? p.rings[0] : null; },

    box(cx, cz, hw, hd, yaw, y0, y1, hex, k = 0, solid = true) {
      G.box(cx, cz, hw, hd, yaw, y0, y1, hex, k);
      if (solid) addCol(() => col.addBox(cx, cz, hw, hd, yaw, { top: y1, bottom: y0, id: ID, walkable: y1 - y0 < 1.2 }));
    },

    glassPane(ax, az, bx, bz, y0, y1) {
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, hy = (y1 - y0) / 2;
      GL.face([mx, y0 + hy, mz], [(bx - ax) / 2, 0, (bz - az) / 2], [0, hy, 0], '#ffffff', 0);
    },

    // A straight wall of thickness t centred on a-b, with openings [u0, u1, v0, v1, glass] (metres along / above y0).
    wall(ax, az, bx, bz, y0, y1, o = {}) {
      const t = o.t ?? 0.2, hex = o.hex ?? '#E8E4DC', k = o.k ?? 0, H = y1 - y0;
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, yaw = Math.atan2(-dz, dx);
      const at = (u) => [ax + dx * u, az + dz * u];
      const vis = (u0, u1, v0, v1) => {
        if (u1 - u0 < 0.01 || v1 - v0 < 0.01) return;
        const [cx, cz] = at((u0 + u1) / 2);
        G.box(cx, cz, (u1 - u0) / 2, t / 2, yaw, y0 + v0, y0 + v1, hex, k);
      };
      const solid = (u0, u1, v0, v1) => {
        if (u1 - u0 < 0.01 || v1 - v0 < 0.01) return;
        const [cx, cz] = at((u0 + u1) / 2);
        addCol(() => col.addBox(cx, cz, (u1 - u0) / 2, t / 2, yaw, { top: y0 + v1, bottom: y0 + v0, id: ID, walkable: false }));
      };
      const ops = [...(o.open || [])].sort((p, q) => p[0] - q[0]);
      let c = 0;
      for (const [u0, u1, v0, v1, glass] of ops) {
        vis(c, u0, 0, H); vis(u0, u1, 0, v0); vis(u0, u1, v1, H); c = u1;
        if (glass) I.glassPane(...at(u0), ...at(u1), y0 + v0, y0 + v1);
      }
      vis(c, L, 0, H);
      // colliders: one box per run between doorways (openings that start at the floor) and a lintel over each;
      // windows stay solid, so the camera and Buzz never leave through the glass
      c = 0;
      for (const [u0, u1, v0, v1] of ops) { if (v0 > 0.05) continue; solid(c, u0, 0, H); solid(u0, u1, v1, H); c = Math.max(c, u1); }
      solid(c, L, 0, H);
    },

    // The inside face of the exterior wall: wall pieces inset from the ring, door gaps, window openings.
    perimeter(ring, y0, y1, o = {}) {
      const r = F32(ring), t = o.t ?? 0.3, inset = 0.06 + t / 2, n = r.length / 2, ccw = area(r) > 0 ? 1 : -1;
      rooms.push({ ring: r, y0, y1 });
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
        const L = Math.hypot(bx - ax, bz - az); if (L < 0.2) continue;
        const dx = (bx - ax) / L, dz = (bz - az) / L, ix = -dz * ccw, iz = dx * ccw;     // inward normal
        const open = (o.windows ? o.windows(i, L) : []).slice();
        for (const d of o.doors || []) {
          const u = (d.x - ax) * dx + (d.z - az) * dz, off = (d.x - ax) * ix + (d.z - az) * iz;
          if (u > 0 && u < L && Math.abs(off) < 1.2) open.push([u - d.w / 2, u + d.w / 2, 0, d.h, false]);
        }
        // extend by t at both ends so corners close; shift inward by `inset`
        I.wall(ax - dx * t + ix * inset, az - dz * t + iz * inset, bx + dx * t + ix * inset, bz + dz * t + iz * inset, y0, y1,
          { t, hex: o.hex, k: o.k, open: open.map(([u0, u1, v0, v1, g]) => [u0 + t, u1 + t, v0, v1, g]) });
      }
    },

    floor(ring, y, o = {}) {
      const r = F32(ring), holes = (o.holes || []).map(F32), t = o.t ?? 0.3;
      const v2 = (a) => { const out = []; for (let i = 0; i < a.length; i += 2) out.push(new T.Vector2(a[i], a[i + 1])); return out; };
      const pts = v2(r), hp = holes.map(v2), all = pts.concat(...hp);
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(pts, hp)) {
        const A = all[a], B = all[b], C = all[c];
        const up = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) < 0;   // (x,z) winding seen from above
        const p = (V, yy) => [V.x, yy, V.y];
        if (up) { G.tri(p(A, y), p(B, y), p(C, y), [0, 1, 0], o.hex ?? '#C9C2B4', o.k ?? K.TILE); G.tri(p(A, y - t), p(C, y - t), p(B, y - t), [0, -1, 0], o.under ?? '#EDEBE6', o.kUnder ?? K.CEIL); }
        else { G.tri(p(A, y), p(C, y), p(B, y), [0, 1, 0], o.hex ?? '#C9C2B4', o.k ?? K.TILE); G.tri(p(A, y - t), p(B, y - t), p(C, y - t), [0, -1, 0], o.under ?? '#EDEBE6', o.kUnder ?? K.CEIL); }
      }
      for (const h of holes) {                                   // slab edges around stair and atrium openings
        const n = h.length / 2;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, ax = h[i * 2], az = h[i * 2 + 1], bx = h[j * 2], bz = h[j * 2 + 1];
          G.box((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) / 2, 0.01, Math.atan2(-(bz - az), bx - ax), y - t, y, '#DAD6CE', 0);
        }
      }
      slabs.push({ ring: r, holes, bottom: y - t, top: y });
      addCol(() => col.addPolygon(r, { holes, top: y, bottom: y - t, id: ID }));
    },

    // A straight flight between cheek walls, uphill along the compass heading.
    stairs({ x, z, heading, w = 2, y0, y1, hex = '#BDB6A8', cheek = '#E8E4DC' }) {
      const h = (heading * Math.PI) / 180, fx = Math.sin(h), fz = -Math.cos(h), yaw = Math.PI - h;
      const n = Math.max(1, Math.round((y1 - y0) / 0.17)), rise = (y1 - y0) / n, go = 0.3;
      for (let i = 1; i <= n; i++) {
        const cx = x + fx * (i - 0.5) * go, cz = z + fz * (i - 0.5) * go, top = y0 + i * rise;
        G.box(cx, cz, w / 2, go / 2, yaw, y0, top, hex, 0);
        addCol(() => col.addBox(cx, cz, w / 2, go / 2, yaw, { top, bottom: y0 - 0.05, id: ID }));
      }
      const L = n * go, mx = x + (fx * L) / 2, mz = z + (fz * L) / 2;
      for (const s of [-1, 1]) {
        const ox = Math.cos(h) * s * (w / 2 + 0.05), oz = Math.sin(h) * s * (w / 2 + 0.05);
        G.box(mx + ox, mz + oz, 0.05, L / 2, yaw, y0, y1 + 1.0, cheek, 0);
        addCol(() => col.addBox(mx + ox, mz + oz, 0.05, L / 2, yaw, { top: y1 + 1.0, bottom: y0, id: ID, walkable: false }));
      }
      return { x: x + fx * L, z: z + fz * L };
    },

    cut(ax, az, bx, bz, y0, y1, depth = 1.2, o = {}) {
      const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az) / L, (bx - ax) / L);
      cuts.push({ a: [(ax + bx) / 2, (az + bz) / 2, Math.cos(yaw), Math.sin(yaw)], b: [(o.inside ? -1 : 1) * L / 2, depth / 2, y0, y1] });
    },
    volume(x0, z0, x1, z1, y0, y1) {
      cuts.push({ a: [(x0 + x1) / 2, (z0 + z1) / 2, 1, 0], b: [(x1 - x0) / 2, -(z1 - z0) / 2, y0, y1] });
    },
    base(ring, y) { addCol(() => col.addPolygon(F32(ring), { id: ID, base: y, top: -1e4, bottom: -1e4, walkable: false })); },

    npc({ look, x, z, y, heading = 0, path = null, speed = 1.1 }) {
      if (npcs.length >= (ctx.isTouch ? 3 : 6)) return null;     // ~35k triangles each (one shared instanced mesh)
      const c = ctx.characters?.make(look);
      if (!c) return null;
      c.object.position.set(x, y ?? col.groundAt(x, z, 1e4), z);
      c.object.rotation.y = -(heading * Math.PI) / 180;
      group.add(c.object);
      npcs.push({ c, path, speed, i: 1, dir: 1 });
      return c;
    },
    add(mesh) { group.add(mesh); return mesh; },             // a special mesh with its own material (pool water); counted, disposed
    use({ x, y, z, r = 2.5, label, use, when }) {
      const id = `${ID}:u${nUse++}`;
      uses.push(ctx.interact.add({ id, pos: new T.Vector3(x, y, z), r, label, use, when: when || (() => ctx.avatar.mode === 'walk') }).id);
    },
    lift(x, z, floors) {
      for (const f of floors) I.use({ x, y: f.y, z, r: 2.2, label: 'Elevator', use: async () => {
        const to = await ctx.ui.choose('Elevator', floors.map((g) => ({ label: g.name, value: g })));
        if (to) { ctx.avatar.pos.set(x, to.y + 0.05, z); ctx.emit('teleport', { x, z }); }
      } });
    },

    // ---------------- runtime side
    finish() {
      const M = materials(ctx);
      for (const [b, m, o] of [[G, M.solid, 0], [GL, M.glass, 1]]) {
        const g = b.build(); if (!g) continue;
        const mesh = new T.Mesh(g, m); mesh.renderOrder = o; mesh.matrixAutoUpdate = false;
        group.add(mesh);
      }
      ctx.scene.add(group);
    },
    stats() {
      let tris = 0, bytes = 0, calls = 0;
      group.traverse((m) => { if (!m.isMesh || m.name === 'character') return; calls++; const g = m.geometry; tris += g.attributes.position.count / 3; for (const a of Object.values(g.attributes)) bytes += a.array.byteLength; });
      return { calls, tris, kb: Math.round(bytes / 1024), colliders: nCol, cuts: cuts.length, npcs: npcs.length };
    },
    contains(x, y, z) { for (const r of rooms) if (y > r.y0 - 0.6 && y < r.y1 && inRing(x, z, r.ring)) return true; return false; },
    ceilAt(x, z, y) {
      let c = Infinity;
      for (const s of slabs) if (s.bottom > y && s.bottom < c && inRing(x, z, s.ring) && !s.holes.some((h) => inRing(x, z, h))) c = s.bottom;
      return c;
    },
    update(dt) {
      for (const N of npcs) {
        const o = N.c.object;
        if (!N.path) { N.c.update(dt, 0); continue; }
        const [tx, tz] = N.path[N.i], dx = tx - o.position.x, dz = tz - o.position.z, d = Math.hypot(dx, dz);
        if (d < 0.2) { if (N.i + N.dir < 0 || N.i + N.dir >= N.path.length) N.dir *= -1; N.i += N.dir; continue; }
        const s = Math.min(d, N.speed * dt);
        o.position.x += (dx / d) * s; o.position.z += (dz / d) * s;
        o.position.y = col.groundAt(o.position.x, o.position.z, o.position.y + 0.3);
        o.rotation.y = -Math.atan2(dx, -dz);
        N.c.update(dt, N.speed);
      }
    },
    dispose() {
      for (const N of npcs) N.c.dispose();
      for (const id of uses) ctx.interact.remove(id);
      col.remove(ID);
      const M = materials(ctx);
      group.traverse((m) => { if (!m.isMesh || m.name === 'character') return; m.geometry.dispose(); if (m.material !== M.solid && m.material !== M.glass) m.material.dispose(); });
      group.removeFromParent();
    },
  };
  return I;
}
```

## Appendix C. `src/modules/interiors.js` (ran in the prototype)

```js
// Interiors runtime: builds an interior inside its real shell when the player comes near and disposes it when they
// leave. Owned by the lead. Builders live in src/interiors/<key>.js (contract in AGENTS.md "Interiors").
import { INTERIORS } from '../interiors/index.js';

const LOAD = 90, DROP = 160, MAXCUT = 32;

export async function init(ctx) {
  if (ctx.params.has('nointeriors')) return {};             // before / after benches and look comparisons
  const { collide: col, avatar: A, camera, U } = ctx;
  const S = new Map(INTERIORS.map((e) => [e.key, { e, st: 'idle', d: Infinity }]));
  let kit = null, here = null, saved = null, floorName = '', tick = 0, barsOn = false;

  // Shell, ground and grass materials obey cut boxes (a per-material uniform flip, no recompiles). Characters,
  // vehicles, Buzz and the interiors' own materials never do.
  const cuttable = (o) => o && o.traverse((m) => { for (const mt of [].concat(m.material || [])) if (mt.uniforms?.uCutOn) mt.uniforms.uCutOn.value = 1; });
  for (const n of ['ground', 'buildings', 'grass', 'props']) cuttable(ctx.layers.get(n));

  function syncCuts() {
    let n = 0; const bb = U.uCutAABB.value.set(1e9, 1e9, -1e9, -1e9);
    for (const s of S.values()) if (s.st === 'live') for (const c of s.I.cuts) {
      if (n >= MAXCUT) { ctx.report('interiors', `more than ${MAXCUT} cut boxes`); break; }
      U.uCutA.value[n].fromArray(c.a); U.uCutB.value[n].fromArray(c.b);
      const r = Math.hypot(c.b[0], c.b[1]);
      bb.set(Math.min(bb.x, c.a[0] - r), Math.min(bb.y, c.a[1] - r), Math.max(bb.z, c.a[0] + r), Math.max(bb.w, c.a[1] + r));
      n++;
    }
    U.uCutN.value = n;
  }

  function shell(s, on) {
    for (const sh of s.mod.meta.shell || []) {
      const { id, keep = 'roof' } = typeof sh === 'string' ? { id: sh } : sh;
      for (const p of col.shapes(id)) {
        if (!on) { p.saved = [p.bottom, p.alive]; if (keep === 'roof') p.bottom = p.top - 0.4; else p.alive = false; }
        else if (p.saved) { [p.bottom, p.alive] = p.saved; p.saved = null; }
      }
    }
  }

  function bars(s, on) {
    col.remove(`in:${s.e.key}:bars`);
    if (on) for (const d of s.mod.meta.doors || []) col.addBox(d.x, d.z, d.w / 2 + 0.2, 0.2, -(d.heading * Math.PI) / 180, { top: d.y + d.h, bottom: d.y - 1, id: `in:${s.e.key}:bars`, walkable: false });
  }

  async function load(s) {
    s.st = 'loading';
    let I = null;
    try {
      const t0 = performance.now();
      const [k, mod] = await Promise.all([kit || import('../interiors/kit.js'), s.e.load()]);
      kit = k; s.mod = mod; s.importMs = performance.now() - t0;
      if (s.st !== 'loading') return;
      const t1 = performance.now();
      I = k.createInterior(ctx, mod.meta);
      const r = await mod.build(ctx, I);
      if (s.st !== 'loading') { I.dispose(); return; }
      I.finish();
      s.buildMs = performance.now() - t1; s.I = I; s.upd = r && r.update; s.st = 'live';
      if (mod.meta.landmark) cuttable(ctx.landmarks.get(mod.meta.landmark)?.group);
      s.roof0 = col.groundAt(s.e.at[0], s.e.at[1]);
      shell(s, false); syncCuts(); bars(s, barsOn);
      (mod.meta.doors || []).forEach((d, i) => ctx.markers.set(`in:${s.e.key}:${i}`, { x: d.x, z: d.z, y: d.y, label: d.name || mod.meta.name, color: '#B3A369', kind: 'door', range: 30 }));
    } catch (e) {
      ctx.report(`interior ${s.e.key}`, e); s.st = 'dead';
      try { I?.dispose(); } catch {}
    }
  }

  function drop(s) {
    if (s.st === 'loading') { s.st = 'idle'; return; }
    if (s.st !== 'live') return;
    if (here === s) leave();
    s.I.dispose(); shell(s, true); col.remove(`in:${s.e.key}:bars`);
    (s.mod.meta.doors || []).forEach((d, i) => ctx.markers.delete(`in:${s.e.key}:${i}`));
    s.I = null; s.st = 'idle'; syncCuts();
  }

  function leave() {
    if (saved && A.mode === 'walk') Object.assign(A.cam, saved);
    saved = null; here = null; floorName = ''; ctx.ui.panel('interior', null);
  }

  // Ceilings: the rig already keeps the camera out of walls; it does not know about slabs overhead.
  const wrap = (k) => { const base = ctx.cameraDrivers[k]; if (base) ctx.cameraDrivers[k] = (dt, c) => { base(dt, c); afterCamera(); }; };
  wrap('play'); wrap('pause');
  function afterCamera() {
    let inside = 0;
    const c = camera.position;
    for (const s of S.values()) if (s.st === 'live' && s.I.contains(c.x, c.y, c.z)) inside = 1;
    U.uCutCamIn.value = inside;
    if (!here) return;
    const top = here.I.ceilAt(c.x, c.z, A.pos.y + 1.8);
    if (c.y > top - 0.25) { c.y = top - 0.25; camera.lookAt(A.pos.x, A.pos.y + 1.45, A.pos.z); }
  }

  ctx.on('modeChange', ({ to }) => {
    saved = null;
    barsOn = to !== 'walk' && to !== 'buzz';
    for (const s of S.values()) if (s.st === 'live') bars(s, barsOn);
  });

  function update(dt) {
    if ((tick += dt) > 0.25) {
      tick = 0;
      const max = ctx.activity || ctx.isTouch ? 1 : 2;
      for (const s of S.values()) s.d = Math.hypot(A.pos.x - s.e.at[0], A.pos.z - s.e.at[1]) - s.e.r;
      const order = [...S.values()].sort((a, b) => a.d - b.d);
      order.forEach((s, i) => {
        if ((s.d > DROP || i >= max) && (s.st === 'live' || s.st === 'loading')) drop(s);
        else if (s.d < LOAD && i < max && s.st === 'idle') load(s);
      });
    }
    // where is the player
    let now = null;
    for (const s of S.values()) if (s.st === 'live' && s.I.contains(A.pos.x, A.pos.y + 0.5, A.pos.z)) now = s;
    if (now !== here) { if (here) leave(); here = now; }
    if (here) {
      if (A.mode === 'walk') { if (!saved) saved = { ...A.cam }; Object.assign(A.cam, { dist: 3.2, shoulder: 0.3, fov: 60 }); }
      const fl = here.mod.meta.floors || [];
      let f = fl[0];
      for (const g of fl) if (A.pos.y > g.y - 0.6) f = g;
      if (f && f.name !== floorName) { floorName = f.name; ctx.ui.panel('interior', `${here.mod.meta.name} · ${f.name}`); }
    }
    for (const s of S.values()) if (s.st === 'live') { s.I.update(dt); s.upd?.(dt, ctx); }
  }

  // ---------------- test hooks: ?in=key[:floorIndex], rb.enter(key, floor), rb.leave(key), rb.interiors()
  async function enter(key, fi = 0) {
    const s = S.get(key);
    if (!s) return `no interior ${key}`;
    if (s.st !== 'live') { s.st = 'idle'; await load(s); }
    if (s.st !== 'live') return ctx.errors.slice(-1)[0];
    const m = s.mod.meta, sp = (m.floors[fi] && m.floors[fi].spawn) || m.spawn;
    A.pos.set(sp[0], col.groundAt(sp[0], sp[2], sp[1] + 0.3), sp[2]);
    A.yaw = A.camYaw = (sp[3] * Math.PI) / 180;
    ctx.emit('teleport', { x: sp[0], z: sp[2] });
    return info();
  }
  function info() {
    return [...S.values()].filter((s) => s.st !== 'idle').map((s) => ({ key: s.e.key, st: s.st, importMs: +(s.importMs || 0).toFixed(1), buildMs: +(s.buildMs || 0).toFixed(1), ...(s.I ? s.I.stats() : {}) }));
  }
  // The checks every builder runs (rb.checkInterior(key)): budgets, doors, floors, headroom, the roof.
  function check(key) {
    const s = S.get(key);
    if (!s || s.st !== 'live') return 'not live';
    const m = s.mod.meta, I = s.I, st = I.stats(), bad = [];
    const need = (ok, msg) => { if (!ok) bad.push(msg); };
    need(st.calls <= 3, `${st.calls} draw calls (max 3)`);
    need(st.tris <= 30000, `${st.tris} triangles (max 30k)`);
    need(st.npcs <= 6, `${st.npcs} NPCs (max 6)`);
    need(st.cuts <= 12, `${st.cuts} cut boxes (max 12)`);
    need(s.buildMs < 60, `build ${s.buildMs.toFixed(0)} ms (max 60 on desktop)`);
    need(Math.abs(col.groundAt(s.e.at[0], s.e.at[1]) - s.roof0) < 0.05, 'the roof height changed (Buzz perches, spawns)');
    for (const d of m.doors || []) {
      const h = (d.heading * Math.PI) / 180, fx = Math.sin(h), fz = -Math.cos(h);
      const ox = d.x + fx * 1.5, oz = d.z + fz * 1.5, ix = d.x - fx * 1.5, iz = d.z - fz * 1.5;
      need(col.segmentHit(ox, d.y + 1, oz, ix, d.y + 1, iz) === 1, `door ${d.name}: blocked at chest height`);
      need(Math.abs(col.groundAt(ix, iz, d.y + 0.4) - d.y) < 0.3, `door ${d.name}: no floor 1.5 m inside`);
      need(I.contains(ix, d.y + 0.5, iz), `door ${d.name}: 1.5 m inside is not in a room`);
    }
    const floors = (m.floors || []).map((f) => {
      let n = 0, on = 0, low = 0;
      for (const r of I.rooms) {
        if (Math.abs(r.y0 - f.y) > 0.1) continue;
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (let i = 0; i < r.ring.length; i += 2) { x0 = Math.min(x0, r.ring[i]); x1 = Math.max(x1, r.ring[i]); z0 = Math.min(z0, r.ring[i + 1]); z1 = Math.max(z1, r.ring[i + 1]); }
        for (let x = x0 + 1; x < x1; x += 2) for (let z = z0 + 1; z < z1; z += 2) {
          if (!kit.inRing(x, z, r.ring)) continue;
          n++;
          if (Math.abs(col.groundAt(x, z, f.y + 0.3) - f.y) < 0.06) on++;
          if (I.ceilAt(x, z, f.y + 0.1) - f.y < 2.4) low++;
        }
      }
      need(n > 0, `floor ${f.name}: no room starts at y ${f.y}`);
      need(on / n > 0.8, `floor ${f.name}: only ${Math.round((100 * on) / n)}% of the room is walkable floor`);
      need(low === 0, `floor ${f.name}: ${low} points under 2.4 m headroom`);
      return { name: f.name, floor: +(on / n).toFixed(2), low };
    });
    return { ok: bad.length === 0, bad, floors, ...st, buildMs: +s.buildMs.toFixed(1) };
  }
  Object.assign(window.rb || {}, { enter, checkInterior: check, leave: (k) => { const s = S.get(k); if (s) drop(s); return info(); }, interiors: info });
  const q = ctx.params.get('in');
  if (q) {                                     // build during boot, place the player once boot has placed the spawn
    const [k, f] = q.split(':');
    await enter(k, Number(f) || 0);
    ctx.on('ready', () => enter(k, Number(f) || 0));
  }

  return { update };
}
```

## Appendix D. `src/interiors/index.js`

`at` / `r` are first estimates from the landmark anchors and research notes; each builder corrects their own.

```js
// Every interior. `at` (x, z) and `r` (metres) bound the footprint, so the runtime can decide when to load without
// importing anything. Owned by the lead; each builder reports corrected numbers for their own entry.
export const INTERIORS = [
  { key: 'student_center', at: [-112, 66], r: 62, load: () => import('./student_center.js') },
  { key: 'ferst_center', at: [-174, -49], r: 42, load: () => import('./ferst_center.js') },
  { key: 'culc', at: [88, 0], r: 60, load: () => import('./culc.js') },
  { key: 'library', at: [185, 48], r: 55, load: () => import('./library.js') },
  { key: 'klaus', at: [102, -275], r: 90, load: () => import('./klaus.js') },
  { key: 'ece', at: [12, -126], r: 45, load: () => import('./ece.js') },
  { key: 'crc', at: [-590, -105], r: 90, load: () => import('./crc.js') },
  { key: 'mccamish', at: [405, -690], r: 60, load: () => import('./mccamish.js') },
  { key: 'brittain', at: [556, 246], r: 30, load: () => import('./brittain.js') },
  { key: 'nav', at: [552, 394], r: 40, load: () => import('./nav.js') },
  { key: 'west_village', at: [-684, -520], r: 50, load: () => import('./west_village.js') },
  { key: 'tech_tower', at: [244, 258], r: 35, load: () => import('./tech_tower.js') },
];
```

## Appendix E. Reference interior: `src/interiors/student_center.js` (the prototype, Wenn block only)

Floor heights come from `student_center.js` (`FW` = 6.72 at the main door, `W2` = 11.12, `WR` = 21.02) and the shell colliders. The builder still has to add the Stamps Commons, the grand stair in its real place, the dining hub, rails on open hole edges, and tune colours from the photos.

```js
// John Lewis Student Center, Wenn block: prototype of the walk-in contract (lobby, grand stair, Level 2, Level 3).
export const meta = {
  key: 'student_center', name: 'Student Center', landmark: 'student_center',
  shell: [{ id: 'student_center:wenn1', keep: 'none' }, { id: 'student_center:wenn', keep: 'roof' }],
  floors: [{ name: 'Level 1', y: 6.72 }, { name: 'Level 2', y: 11.42, spawn: [-135, 11.42, 50, 180] }, { name: 'Level 3', y: 16.22, spawn: [-135, 16.22, 50, 90] }],
  doors: [{ x: -120.1, z: 72.0, y: 6.72, w: 3.6, h: 2.7, heading: 90, name: 'Student Center' }],
  spawn: [-124, 6.72, 72, 270],
};

export async function build(ctx, I) {
  const { K } = I;
  const [L1, L2, L3, ROOF] = [6.72, 11.42, 16.22, 21.02];
  const low = I.shellRing('student_center:wenn1'), up = I.shellRing('student_center:wenn');
  const D = meta.doors;
  // punched windows on brick, the full-height glass recess on the east front (edge 3 of the lower ring)
  const punched = (i, L) => { const o = []; for (let u = 2; u + 2.2 < L - 1; u += 3.6) o.push([u, u + 2.2, 1.0, 3.3, true]); return o; };
  const lowWin = (i, L) => (i === 3 ? [[0.4, L - 0.4, 0.15, 4.2, true]] : punched(i, L));

  I.base(low, L1 - 0.05);
  I.volume(-158.2, 20.6, -120.9, 100.8, L1 - 6, ROOF - 0.7);               // terrain inside, lit as indoors
  I.cut(-120.1, 64.3, -120.1, 79.7, L1 - 0.3, L1 + 4.3, 1.0);              // see in through the recess glass

  // Level 1
  I.floor(low, L1, { hex: '#CFC8BA', k: K.TILE });
  I.perimeter(low, L1, L2, { doors: D, windows: lowWin, hex: '#E9E5DD' });
  const top = I.stairs({ x: -128, z: 66, heading: 0, w: 2.4, y0: L1, y1: L2 });
  const hole = [-129.4, top.z, -126.6, top.z, -126.6, 66.2, -129.4, 66.2];
  I.box(-131, 76, 2.2, 0.5, 0, L1, L1 + 1.05, '#2E4A66', 0);              // info desk
  I.box(-131, 76, 2.25, 0.55, 0, L1 + 1.05, L1 + 1.1, '#B3A369', K.LIGHT, false);
  for (let i = 0; i < 6; i++) I.box(-150 + (i % 3) * 5, 40 + Math.floor(i / 3) * 6, 0.8, 0.8, 0, L1, L1 + 0.75, '#8A6A4A', K.WOOD);
  I.use({ x: -131, y: L1, z: 74.6, label: 'Info desk', use: () => ctx.ui.toast('John Lewis Student Center · since 1970', 3000) });
  I.lift(-145, 62, meta.floors);
  I.npc({ x: -131, z: 77.2, y: L1, heading: 0 });
  I.npc({ x: -128.5, z: 74.2, y: L1, heading: 200 });
  I.npc({ x: -140, z: 85, y: L1, path: [[-140, 85], [-140, 50], [-150, 50]] });
  await I.yield();

  // Level 2 and 3, under the upper ring; the roof stays the shell's (kept as a slab collider)
  I.floor(up, L2, { holes: [hole], hex: '#7C8A96', k: K.CARPET });
  I.perimeter(up, L2, L3, { windows: punched });
  I.floor(up, L3, { hex: '#7C8A96', k: K.CARPET });
  I.perimeter(up, L3, ROOF - 0.5, { windows: punched });
  I.floor(up, ROOF - 0.45, { hex: '#8F8E88', k: 0 });                      // L3 ceiling (inside the roof slab)
  I.npc({ x: -140, z: 45, y: L2, path: [[-140, 45], [-140, 90]] });
}
```
