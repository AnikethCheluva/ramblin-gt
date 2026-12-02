# Interiors plan (deployment 2: "the insides of the major buildings")

The lead's build plan. It merges the two designs in this folder: `interiors_design_portal.md` (PORTAL) and
`interiors_design_walkin.md` (WALK-IN). Both stay as references: this plan points into them for code that was
already run, and lists the exact changes. Checked against the code on 2026-12-02: `main.js`, `core/interact.js`,
`core/collide.js`, `core/look.js`, `core/shadow.js`, `modules/player.js`, `buzz.js`, `npcs.js`, `wreck.js`,
`traditions.js`, `ui.js`, `tools/build.mjs`, `AGENTS.md`.

## 1. Decision

**Ship PORTAL for all buildings, built with WALK-IN's builder kit and three of its fixes.** No building uses
walk-in in deployment 2.

Scores out of 5, after checking each claim in the code:

| | Portal | Walk-in | Why (checked in code) |
|---|---|---|---|
| Fun and recognisability | 4 | 5 | Walk-in is seamless: you see the lobby from the plaza. In the portal, rooms can be bigger and richer, because there is no shell to fit, and the windows still show the real campus (cube map). The fade is 0.25 s. |
| Phone performance | 5 | 2 | Portal: inside, the outdoor frame is not drawn: 0.4-0.6 ms instead of 1.8-2.1 ms, 3 calls instead of 60. Walk-in: the full outdoor frame plus the interior, plus a loop of up to 32 boxes added to the fragment shader of every material in the game. |
| Risk | 4 | 2 | Portal touches `main.js` only (3 small edits) and is self-contained. A safety net tears it down if anything teleports you. Walk-in edits `look.js` (every shader), `collide.js` (`base`, `shapes`), `player.js` and `buzz.js` (other owners). It mutates other owners' shell colliders in place (`p.bottom`, `p.alive`). It depends on landmark collider ids and floor constants that other agents are editing right now. |
| Build effort per building | 4 | 2 | Portal: no shell, floor-height or terrain matching. Klaus's "L1 datum 2.0 vs walkway -0.2" and the Student Center's terrain 3.8 m above Level 1 simply stop being problems. Walk-in: every interior must fit its landmark's shell, colliders, roof slab and the DEM, with at most 12 cut boxes, and chord approximations on curves (Klaus, McCamish, the Hive). |
| Parallel-build friendliness | 5 | 3 | Both use one file per builder. Walk-in builders also read and depend on landmark files that are still changing. Ferst and McCamish are stub landmarks (`osmIds: []`), which is no problem for the portal. |

**Merge or not:** a walk-in glass atrium (CULC or Klaus) on top of the portal would still need the whole
cut-box shader in `look.js`, the most expensive and riskiest part of walk-in, for one building. Deferred: it is
a possible 2.1 if the user wants seamless entry somewhere after playing the portal version.

**Taken from WALK-IN:**
1. The builder kit (`kit.js`, its Appendix B, as run in its prototype): one shared solid material with painted
   kinds (tile, carpet, wood, ceiling lamp panels, emissive signs), `wall` with openings, `perimeter`, `floor`
   with its underside as the ceiling below, `stairs` with cheek walls (0.17 m risers, measured climbable),
   `box`, `npc`, `use`, `lift`, `stats`, `ceilAt`. Each interior is then 1 solid mesh, 1 window mesh and at
   most 1 special mesh. That replaces PORTAL's `shell()` and `paint`/`merge`.
2. **The frame-time clamp in `main.js`**, a real bug. Before the edit, the first `requestAnimationFrame` stamp
   can come before `last`, so `dt < 0`. In `walkUpdate` that makes `acc < 0` with zero velocity, so 0/0 gives
   NaN and "never lost" sends you to spawn. With `?in=`, this would also trip the safety net.
3. **The camera ceiling clamp by wrapping `cameraDrivers.play/pause`**, using `ceilAt` from the kit's slabs.
   PORTAL's pitch limit runs before the rig reads the mouse and uses one `meta.ceil` for the whole building. The
   wrap runs after the rig and follows the real slab overhead, so atria stay free.
4. Budgets: **NPCs cost about 35k triangles each** (walk-in measured +139k for 4). The cap is 6 per interior,
   or 3 on touch, not PORTAL's 12. Also the walkable-floor and headroom grid check.

**Kept from PORTAL:** E at a real door; the 0.25 s navy veil; the interior at the same x and z, 1000 m up, on
camera layer 3; the outdoor world keeps simulating; a global indoor relight with no sun shadow pass; doors
locked during an activity; Buzz walks you out; the safety net; the cube-map windows (phase 2) and the painted
sky; `rb.enter/leave/inside/itp/icam/icheck`; `?in=`; one chunk per interior.

## 2. Player flow

1. **Find it.** Within 150 m of a building, its door shows on the minimap and the map (`ctx.markers` pin
   `in:<key>`, "Klaus · enter", Tech Gold). It gets a screen waypoint only within 40 m. Within 60 m, the
   interior chunk and the kit chunk are prefetched.
2. **Enter.** At the real door (r 2.4 m, walking only), the prompt reads "[E] Enter Klaus Advanced Computing
   Building" (USE on touch). A navy veil fades in over 0.25 s. While it is up: the window capture (phase 2,
   Medium and High), `build()`, the avatar placed at the inside spawn (same x and z, facing in), the camera on
   layer 3, the relight, and the indoor camera (dist 2.8, fov 60, shoulder 0.3). The veil fades out, then the
   banner shows the name and `meta.sub` ("Atrium · Level 1").
3. **Inside.** Stock walking: sprint, jump, buffs and footsteps all work. Real stairs for 2-3 floors; an
   elevator (`ui.choose`) for taller buildings and as the phone shortcut. The camera stays under the slab
   overhead. `ctx.inside.floor` drives the HUD level line. A few E prompts per building (section 5).
4. **Leave.** Every registry door has an "[E] Leave" inside. You come out 1.2 m outside that door, facing out.
   Anything that moves you more than 50 m below the interior floor (R, a map jump, `rb.tp`, a tradition
   start, a fall) tears the interior down silently. A reload always starts outdoors.
5. **Modes.** Doors prompt only in `walk`. Any `ctx.activity` locks them, with a "Finish <name> first" toast.
   Pressing B inside walks you out, then Buzz transforms at the door. The Wreck stays parked where you left it
   (it re-parks only when `occupied`).

## 3. Shared code the lead lands first (before any builder starts)

Order: A, B, C, D, E, then a boot check (`snap --check` at spawn, plus `--bench` before and after: it must be
unchanged, because nothing runs outdoors except the marker and prefetch tick at 2 Hz).

### A. `src/main.js` (four edits; it is being edited by others, so land them as small Edits)

```js
// MODULES, last entry (interiors wraps the camera drivers player.js set, so it must load after player)
  ['traditions', () => import('./modules/traditions.js')],
  ['interiors', () => import('./modules/interiors.js')],
];
```
```js
// ctx, after `activity: null,`
    inside: null,            // interiors.js: null | { key, name, yOff, door, floor, leave(door?), relight() }
```
```js
// frame(): replace the three lines from `if (ctx.state === 'play' || ...` to `shadow.update(focus);`
    if (ctx.inside) { ctx.inside.relight(); wasInside = true; }      // indoor key light, no sun shadow pass
    else {
      if (ctx.state === 'play' || ctx.state === 'pause') focus.copy(ctx.avatar.pos);
      else { camera.getWorldDirection(fwd); focus.copy(camera.position).addScaledVector(fwd, 120); focus.y = t.heightAt(focus.x, focus.z); }
      shadow.update(focus, wasInside);                                 // forced on the first frame back: relight left z = 0
      wasInside = false;
    }
// and next to `const dead = new Set();`
  let wasInside = false;
```
```js
// loop(): the first rAF stamp can precede `last` (negative dt -> NaN walk -> sent to spawn)
    frame(Math.min(0.1, Math.max(0, ms / 1000)));
```

### B. `src/modules/interiors.js`: PORTAL section 5.1 with these changes

Start from the PORTAL listing (from `// Portal interiors` to the end of `init`). Delete its `kit()`, `shell()` and
`place()` usage in `kit`. Then:

```js
// top of init(), after `let cur = null, busy = false;`
  let KIT = null;
  const kit = () => (KIT ||= import('../interiors/kit.js'));         // its own chunk, shared by every interior
```
```js
// enter(): replace from `const mod = await load(I);` to `cur.buildMs = ...;` and `g.position.y ...` through `scene.add(g); cur.g = g;`
      const [mod, K] = await Promise.all([load(I), kit()]);
      const base = I.base ?? doorY(I, Object.values(I.doors)[0]);
      const view = capture(I, base);                                   // phase 2; until then: `const view = null;`
      const yOff = Y_OFF + base;
      const ix = K.createInterior(ctx, mod.meta, { yo: yOff, base, windowMaterial: (o) => windowMaterial(view, o), leave, busy: () => busy });
      cur = { I, mod, K, ix, view, g: null, door, cam: { ...A.cam }, yOff, buildMs: 0 };
      const t0 = performance.now();
      await mod.build(ix);
      const g = ix.finish();
      cur.buildMs = performance.now() - t0;
      g.position.y = yOff;
      g.traverse((o) => o.layers.set(LAYER));
      scene.add(g); cur.g = g;
```
```js
// teardown(): replace `c.ix._dispose();` and the `if (c.g) { ... }` block with
    c.ix?.dispose();                                                    // geometry, own materials, colliders, prompts, NPCs, textures, group
```
```js
// windowMaterial(): add `side: THREE.DoubleSide,` to the unlitMaterial options (kit window panes are single quads)
```
```js
// update(): delete the two pitch-limit lines (`const rise = ...` and `A.camPitch = ...`); replace `cur.ix._update(dt);` with
        cur.ix.update(dt);
// near(): next to `load(I).catch(() => {});` add
        kit().catch(() => {});
```
```js
// after near(): the ceiling clamp (WALK-IN appendix C, afterCamera), in interior-local y
  for (const k of ['play', 'pause']) {
    const drive = ctx.cameraDrivers[k];
    if (drive) ctx.cameraDrivers[k] = (dt, c) => {
      drive(dt, c);
      if (!cur || busy) return;
      const p = camera.position, top = cur.yOff + cur.ix.ceilAt(p.x, p.z, A.pos.y - cur.yOff + 1.8);
      if (p.y > top - 0.25) { p.y = top - 0.25; camera.lookAt(A.pos.x, A.pos.y + 1.45, A.pos.z); }
    };
  }
```
```js
// check(): replace the whole function (PORTAL's door checks + WALK-IN's floor grid and budgets)
  function check() {
    if (!cur) return { ok: false, problems: ['not inside'] };
    const out = [], need = (ok, msg) => ok || out.push(msg), m = cur.mod.meta, ix = cur.ix, st = ix.stats(), p = new THREE.Vector3();
    for (const [door, [x, z, yaw]] of Object.entries(cur.I.doors)) {
      const s = m.spawn?.[door];
      if (!s) out.push(`${door}: no meta.spawn`);
      else {
        p.set(s[0], cur.yOff + s[1], s[2]);
        need(Math.abs(C.groundAt(p.x, p.z, p.y + 0.3) - p.y) < 0.05, `${door}: no floor under the spawn`);
        need(!C.resolve(p.clone(), 0.35, 1.75), `${door}: spawn inside a wall`);
      }
      need(ix.exits.has(door), `${door}: no ix.exit`);
      const ox = x - Math.sin(yaw * D) * 1.2, oz = z + Math.cos(yaw * D) * 1.2;
      need(!C.resolve(p.set(ox, gy(ox, oz), oz), 0.35, 1.75), `${door}: outdoor exit point is blocked (door inside the footprint?)`);
    }
    const floors = (m.floors || []).map((f) => {
      let n = 0, on = 0, low = 0;
      for (const s of ix.slabs) {
        if (Math.abs(s.top - f.y) > 0.1) continue;
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let i = 0; i < s.ring.length; i += 2) { x0 = Math.min(x0, s.ring[i]); x1 = Math.max(x1, s.ring[i]); z0 = Math.min(z0, s.ring[i + 1]); z1 = Math.max(z1, s.ring[i + 1]); }
        for (let x = x0 + 1; x < x1; x += 2) for (let z = z0 + 1; z < z1; z += 2) {
          if (!cur.K.inRing(x, z, s.ring) || s.holes.some((h) => cur.K.inRing(x, z, h))) continue;
          n++;
          if (Math.abs(C.groundAt(x, z, cur.yOff + f.y + 0.3) - (cur.yOff + f.y)) < 0.06) on++;
          if (ix.ceilAt(x, z, f.y + 0.1) - f.y < 2.4) low++;
        }
      }
      need(n > 0 && on / n > 0.8, `floor ${f.name}: ${n ? Math.round((100 * on) / n) : 0}% walkable (min 80%)`);
      need(!low, `floor ${f.name}: ${low} points under 2.4 m headroom`);
      return { name: f.name, walkable: n ? +(on / n).toFixed(2) : 0, low };
    });
    need(st.calls <= 3, `${st.calls} draw calls (max 3, characters not counted)`);
    need(st.tris <= (ctx.quality.detail < 0.6 ? 30000 : 60000), `${st.tris} triangles`);
    need(st.colliders <= 600, `${st.colliders} colliders (max 600)`);
    need(cur.buildMs < 60, `build ${cur.buildMs.toFixed(0)} ms (max 60 desktop)`);
    return { ok: !out.length, problems: out, floors, ...st, buildMs: +cur.buildMs.toFixed(1), captureMs: cur.view ? +cur.view.ms.toFixed(1) : null };
  }
```
Everything else stays as in PORTAL: `Y_OFF = 1000`, `LAYER = 3`, `IN_CAM`, `LIGHT`, `setLight`/`relight`,
`place`, `capture`, `leave`, the `modeChange` listener, `near` (markers within 150 m), the `rb` handles and the
`?in=` hook.

### C. `src/interiors/kit.js`: WALK-IN appendix B with these changes

Builders write **world x and z and interior-local y** (0 = entry floor). The kit adds the offset only where it
talks to collision, prompts and the avatar; geometry stays local, because the manager lifts the group.

```js
// replace the signature and the first line of createInterior
export function createInterior(ctx, meta, o) {
  const T = ctx.THREE, C = ctx.collide, yo = o.yo, A = ctx.avatar;
  const up = (q) => ({ ...q, top: q.top + yo, bottom: q.bottom + yo });
  const col = {                                                     // local y in, world y out
    addBox: (cx, cz, hw, hd, yaw, q) => C.addBox(cx, cz, hw, hd, yaw, up(q)),
    addPolygon: (r, q) => C.addPolygon(r, up(q)),
    groundAt: (x, z, y) => C.groundAt(x, z, y + yo) - yo,
    remove: (id) => C.remove(id),
  };
  const ID = `in:${meta.key}`;
  const G = builder(), GL = builder(), GW = builder();               // solid, inner glass, outside windows
  const win = o.windowMaterial();                                    // per interior (it samples this visit's capture)
  const exits = new Set(), texs = [];
```
- **Delete** `shellRing`, `cut`, `volume`, `base` and the `cuts` array: they are walk-in only.
- **`materials()`**: make `solid` with `L.litMaterial` instead of `L.unlitMaterial`, and delete the line
  `albedo *= indoorLight(n);`. The global relight lights it, and the characters with it.
- **`wall()`**: replace `if (glass) I.glassPane(...)` with
  `if (glass) (o.view ? I.window : I.glassPane)(...at(u0), ...at(u1), y0 + v0, y0 + v1);`.
  In `perimeter()`, add `view: true` to the options passed to `I.wall`: outer-wall openings look out to the
  campus, and inner partitions stay plain glass.
- **New members:**
```js
    window(ax, az, bx, bz, y0, y1) {                                 // a pane onto the outside: campus capture or painted sky
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, hy = (y1 - y0) / 2;
      GW.face([mx, y0 + hy, mz], [(bx - ax) / 2, 0, (bz - az) / 2], [0, hy, 0], '#ffffff', 0);
    },
    exits, base: o.base, Y: (y) => yo + y, ctx, THREE: T,
    footprint: (id) => ctx.world.buildings.find((b) => b.id === id)?.ring,
    exit(door, x, y, z, label = 'Leave') {
      exits.add(door);
      I.use({ x, y, z, r: 2, label, when: () => A.mode === 'walk' && !o.busy(), use: () => o.leave(door) });
    },
    tp(x, y, z, heading = (A.yaw * 180) / Math.PI) {
      A.pos.set(x, yo + y, z); A.vel.set(0, 0, 0); A.yaw = A.camYaw = (heading * Math.PI) / 180;
      ctx.emit('teleport', { x, z });
    },
    texture(canvas) { const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; texs.push(t); return t; },
    state: ctx.save.get(`${ID}:state`, {}),
    save() { ctx.save.set(`${ID}:state`, I.state); },
```
- **`use()`**: `pos: new T.Vector3(x, y + yo, z)`.
- **`lift()`**: in its `use`, write `I.tp(x, to.y + 0.05, z)` in place of the `pos.set` and `emit` pair.
- **`finish()`**: loop over `[[G, M.solid, 0], [GW, win, 0], [GL, M.glass, 1]]`, delete `ctx.scene.add(group)`,
  and end with `return group;`.
- **`dispose()`**: add `for (const t of texs) t.dispose(); win.dispose();` before `group.removeFromParent()`.
- `npc` (cap 6, or 3 on touch), `box`, `floor`, `stairs`, `perimeter`, `contains`, `ceilAt`, `stats`, `update`
  and `yield` are unchanged. `ceilAt`, `slabs` and `rooms` are in local y.
- Units: `box` yaw is in radians, as in `collide.addBox`. `stairs` heading and the `npc`/`tp` heading are
  compass degrees.

### D. `src/interiors/index.js` (registry; lead only)

`doors: { name: [x, z, headingInDeg, y?] }`. The heading is the direction you walk **in**: the door's outward
facing + 180. Door positions come from the research notes. The lead confirms every one with `rb.icheck()`
("outdoor exit point is blocked" means the point is inside a footprint) and with one outside snapshot before
builders start.

```js
// Interior registry (lead). Interiors live in src/interiors/<key>.js (one builder each) and are imported only
// near or at a door. Contract: AGENTS.md "Interiors". Never import an interior statically here.
const T = new URLSearchParams(location.search).has('in');
export const INTERIORS = [
  { key: 'student_center', name: 'John Lewis Student Center', landmark: 'student_center', doors: { east: [-117.6, 72.2, 270] }, load: () => import('./student_center.js') },
  { key: 'culc', name: 'Clough Commons', landmark: 'culc', doors: { south: [70.5, 51.4, 0], north: [71, -43, 180] }, load: () => import('./culc.js') },
  { key: 'klaus', name: 'Klaus Advanced Computing Building', landmark: 'klaus', doors: { south: [75.6, -258.7, 0] }, load: () => import('./klaus.js') },
  { key: 'tech_tower', name: 'Tech Tower', landmark: 'tech_tower', doors: { south: [243.6, 254.5, 0] }, load: () => import('./tech_tower.js') },
  { key: 'crc', name: 'Campus Recreation Center', landmark: 'crc', doors: { east: [-535.3, -88.8, 274] }, load: () => import('./crc.js') },
  { key: 'library', name: 'Price Gilbert Library', landmark: 'crosland_pg', doors: { grove: [165, 17, 180] }, load: () => import('./library.js') },
  { key: 'brittain', name: 'Brittain Dining Hall', landmark: 'brittain', doors: { west: [541.1, 244.8, 90] }, load: () => import('./brittain.js') },
  { key: 'nav', name: 'North Avenue Dining Hall', landmark: 'nav', doors: { west: [525.5, 409.1, 90] }, load: () => import('./nav.js') },
  { key: 'west_village', name: 'West Village', landmark: 'west_village', doors: { north: [-681, -541, 180] }, load: () => import('./west_village.js') },
  { key: 'ece', name: 'Van Leer (The Hive)', landmark: 'ece', doors: { west: [-9.3, -111.7, 90] }, load: () => import('./ece.js') },
  { key: 'ferst_center', name: 'Ferst Center for the Arts', landmark: 'ferst_center', doors: { south: [-173.8, -14.4, 0] }, load: () => import('./ferst_center.js') },
  { key: 'mccamish', name: 'McCamish Pavilion', landmark: 'mccamish', doors: { grand: [383, -719, 140] }, load: () => import('./mccamish.js') },
  ...(T ? [{ key: 'test_room', name: 'Test room', landmark: null, doors: { west: [-12, 0, 90] }, load: () => import('./test_room.js') }] : []),
];
```
A key whose file does not exist yet fails its import, which is cached: "<name> is closed today". The lead
therefore lands only the registry, not 12 stub files.

### E. `src/interiors/test_room.js` (lead; the template every builder copies)

A 24 x 16 m double-height room on Tech Green, with a mezzanine, stairs, an elevator, windows, a desk and an
NPC. It exercises every kit call that matters.
```js
// Test room (lead). The template: copy it to start an interior. Registered only with ?in=..., door on Tech Green.
export const meta = {
  key: 'test_room', name: 'Test room', sub: 'Template',
  floors: [{ y: 0, name: 'Level 1' }, { y: 4.5, name: 'Mezzanine' }],
  spawn: { west: [-10.8, 0, 0, 90] },                 // per registry door: x, local y, z, heading (facing in)
};
export async function build(ix) {
  const { K } = ix, ring = [-12, -8, 12, -8, 12, 8, -12, 8];
  ix.floor(ring, 0, { hex: '#CFC8BA', k: K.TILE });
  ix.perimeter(ring, 0, 9, { doors: [{ x: -12, z: 0, w: 2.4, h: 2.7 }], windows: (i, L) => (i % 2 === 0 ? [[2, L - 2, 0.9, 3.4, true]] : []) });
  ix.stairs({ x: -4, z: 6, heading: 90, w: 2, y0: 0, y1: 4.5 });              // tops out at x 3.8
  ix.floor([4, -8, 12, -8, 12, 8, 4, 8], 4.5, { hex: '#7C8A96', k: K.CARPET });
  ix.wall(4, -8, 4, 4.9, 4.5, 5.6, { t: 0.08 });                                  // rail, open at the stair top
  ix.floor(ring, 9, { hex: '#8F8E88', under: '#EDEBE6', kUnder: K.CEIL });       // ceiling (the camera clamp reads it)
  ix.box(-6, -5, 2, 0.5, 0, 0, 1.05, '#2E4A66');                                 // desk
  ix.use({ x: -6, y: 0, z: -3.8, label: 'Read the sign', use: () => ix.ctx.ui.toast('Test room · deployment 2', 2500) });
  ix.lift(10, -6, meta.floors);
  ix.npc({ x: -6, z: -6.2, y: 0, heading: 180 });
  ix.exit('west', -11.2, 0, 0, 'Leave · Tech Green');
}
```

### F. `AGENTS.md`: a new "Interiors" section (lead)

The section holds:
- the contract (section 4);
- the kit list, taken from the header comment of `kit.js` plus the new members;
- the budgets (section 6) and the test commands (section 7);
- ownership rows: `src/modules/interiors.js`, `src/interiors/index.js`, `src/interiors/kit.js` and
  `src/interiors/test_room.js` belong to the lead; `src/interiors/<key>.js` belongs to that interior's agent,
  with the budget "inside: 3 ms, 3 calls + characters".

### G. Requests to other owners (exact code; only the UI ones block release)

- **UI (`src/modules/ui.js`)**, needed before release. The prototype showed "ELEV 1284 m" and an outdoor
  waypoint drawn from 1000 m up.
  - Line 671: `ELEV ${ctx.inside ? '-' : Math.round(ELEV0 + A.pos.y)} m`. Optionally append
    `` `  L${ctx.inside.floor + 1}` `` while inside.
  - At the top of the waypoint pass (line 1012) and the Tech Scan pass: `if (ctx.inside) { /* hide all */ return; }`.
  - The minimap and full map stay as they are: x and z are real.
- **buzz.js** (optional): at the top of the transform handler,
  `if (ctx.inside) { ctx.ui.toast('No flying indoors'); return; }`. Without it, the manager walks you out first.
- **npcs.js** (optional, CPU and vertex cost: the crowd shares the characters mesh, which also draws on layer 3):
  `if (ctx.inside) return;` at the top of `update`. Hidden students are skipped in the next `sync`.

## 4. The interior-module contract (builders)

```js
// src/interiors/<key>.js. World x/z (AGENTS.md coordinates); y is local, 0 = the floor you enter on.
export const meta = {
  key: 'klaus', name: 'Klaus Advanced Computing Building',
  sub: 'Atrium · Level 1',                                  // optional banner subtitle
  floors: [{ y: 0, name: 'Level 1' }, { y: 4.5, name: 'Level 2' }],   // low to high; HUD level, elevator, icheck
  spawn: { south: [75.6, 0, -260.4, 0] },                   // one per registry door: x, y, z, heading facing in
  light: { tint: [1.05, 1, 0.92], shade: [0.62, 0.62, 0.68] },        // optional, overrides the indoor key light
  cam: { dist: 3.2 },                                       // optional, overrides IN_CAM (arenas, atria)
};
export async function build(ix) {}   // fill ix (await ix.yield() between floors); return nothing: the kit owns the meshes
export function update(dt, ix) {}   // optional, tiny (screens, pool shimmer through uTime)
export function dispose(ix) {}      // optional: only for things you made without ix
```
Kit `ix` (WALK-IN appendix B header plus the members in 3C): `floor(ring, y, {holes, hex, k, under, kUnder})`,
`perimeter(ring, y0, y1, {doors, windows(i, L), hex, k, t})`, `wall(ax, az, bx, bz, y0, y1, {open, hex, k, t})`,
`stairs({x, z, heading, w, y0, y1}) -> top`, `box(cx, cz, hw, hd, yawRad, y0, y1, hex, k, solid)`,
`window(...)`, `glassPane(...)`, `npc({look, x, z, y, heading, path, speed})`, `use({x, y, z, r, label, use,
when})`, `lift(x, z, floors)`, `exit(door, x, y, z, label)`, `tp(x, y, z, heading)`, `add(mesh)` (one special
mesh), `texture(canvas)`, `footprint(osmId)`, `state`/`save()`, `yield()`, `K` (paint kinds), `detail`, `ctx`,
`THREE`.

Rules:
- Use only `ix`. Do not call `ctx.collide.*`, `ctx.interact.add`, `scene.add`, `ctx.markers`, `castShadow` or
  three.js lights. Each registry door needs a `meta.spawn` entry and an `ix.exit`.
- Colours are sRGB hex. Detail is painted by kind (`K.TILE/CARPET/WOOD/CEIL/LIGHT`). Text and signs go on
  `ix.texture(canvas)` cards on the one `add()` mesh, or as K.LIGHT boxes. No logos, no seal, no photos.
- Every room that has a ceiling gets a slab (`floor` at the ceiling height), because the camera clamp reads
  slabs. Open edges get a rail: `wall` 1.1 m tall, `t` 0.08.
- Interiors may be larger than the real footprint, but keep the main room under the building on the map.
- On a bad door position or heading, report the corrected registry line. Never edit the registry.

## 5. Per-building scope, ranked

Rank = value to a GT student x research confidence / build effort. All research confidence is "medium". Sizes and
hexes are in `research/interiors/<key>.md`. Builders build items **in** scope first and add the stretch only
under budget. Door x and z are the registry values.

**Ship first if time is short (6): Student Center, CULC, Klaus, Tech Tower, CRC, Library.** This is the user's
most-named set and the most-photographed rooms. Next come the three Dining Wars halls (Brittain, Nav, West
Village), then Van Leer, then Ferst and McCamish. Those two have placeholder exteriors (stub landmarks), so their
interiors would sit behind a plain box.

| # | Key | Door (x, z), facing | In scope (sizes) | Signature details to nail | Hooks in v2 (E prompts only) | Stretch |
|---|---|---|---|---|---|---|
| 1 | student_center | (-117.6, 72.2), east, onto the Campanile plaza | East vestibule; Dixon Entrance Hall and grand stair L1 to L2 (hall 12 x 42 m, stair void 7 x 12 m, 4.8 m floor to floor); Tech Rec bowling and billiards (L1 north, 42 x 25 m) | John Lewis mural ("STAND UP for what you TRULY BELIEVE") with royal-blue booths; 6 lanes under black ceilings and yellow ducts, with the Wreck/Buzz/RAT-cap pin mural and script lane numbers; navy-steel stair with oak handrail; 1970s joist ceiling | Info desk; "Bowl a frame" toast with prices; mural facts | Dining Hub L2 (42 x 50 m) with plain-text venue signs |
| 2 | culc | (70.5, 51.4), south, onto Skiles Walkway; north (71, -43) | L2 entry with Kaldi's (10 x 10 m); central atrium and monumental stair (void 17 x 21 m, 17 m to the lantern), L2-L5 by stairs plus an elevator; west gallery and oak bleachers (15 x 50 m, 8.5 m tall, bleachers 13 m wide rising 4.5 m over 18 m) | Honey-oak bleachers with louvre sun stripes; concrete scissor stair, maple-slat parapets, bridges with blue edge; folded white lantern skylight; 1 m round columns with floor numbers; tall west glass framing Tech Green | Kaldi's coffee: `avatar.buffs.set('coffee', { speedMul: 1.15, until: ctx.time + 90 })`; Core Desk; sit on the bleachers | Roof garden (L5, 20 x 90 m) through the elevator |
| 3 | klaus | (75.6, -258.7), south, open-air walkway above the rainbow stairs | Vestibule (9 x 5 m); Atrium 1101 (25 x 26 m, 12.5 m tall); Cinderella stair (2.5-3 m wide, about 24 risers, NW wall); L2 lounge and gallery (3 m deep) | Green-glass stair (K.LIGHT edge glow); pixel-mosaic east wall checker; brushed serif "CHRISTOPHER W. KLAUS / ADVANCED COMPUTING BUILDING" on the soffit; cream terrazzo with grey bands; 3 round white columns; blue café chairs | Career-fair easel; lecture-room plaque | Auditorium 1443 (20 x 18 m, raked) |
| 4 | tech_tower | (243.6, 254.5), south portico | Tower-base vestibule (5.8 x 7.5 m); 1888 honey doors; main lobby (14 x 9 m); Registrar counter zone (14 x 4 m); west cross corridor | The through-line: from the door, through the 1888 doors, to the REGISTRAR doors and the orange woven wall; oak strip floor, tan walls, white beadboard wainscot; tray coffers with alabaster bowls | Registrar queue ("get your form stamped"); portrait plaque | Tower-top room (chalk walls, yellow letter returns) as an elevator stop, no quest: the T-steal quest belongs to traditions, in 2.1 |
| 5 | crc | (-535.3, -88.8), east, Ferst Dr | L2 entry lobby (30 x 15 m) with BuzzCard gates and a balcony over the fitness floor and climbing wall; stair down to the natatorium (pool 50 x 25 m in a hall of 100 x 62 x 18 m), deck and stands | Light-blue "GT" on the dive-well floor; gold "SITE OF THE 1996 SUMMER OLYMPIC GAMES" wall; white 10 m dive tower; 12 m grey climbing wall | Read the Olympic wall; climb the tower (stairs) and "dive" (E: fade into the water, then a splash toast) | Courts and the L5 track (95 x 58 m) through the elevator |
| 6 | library | (165, 17), north, onto the Grove | PG Grove entry hall (23 x 18 x 4.5 m): INFODesk, IMZ curved screen (12.2 x 1.2 m), Sideways Café (18 x 18 m) | Sepia Sideways mural behind a walnut-and-quartz curved counter; IMZ glowing blue-white; honey wood batten ceiling; north glass onto the Grove | Sideways coffee buff; the mural points to Sideways' grave (traditions anchor `sidewaysGrave`); INFODesk | Crosland Grove chandelier room (34 x 14 m, 8.4 m) and the 7th-floor skyline room through the elevator |
| 7 | brittain | (541.1, 244.8), west, Tudor arch | Vaulted vestibule with the floor seal (game: plain GT, no seal) and 3 steps up; screens passage; south great hall (10 x 19 m, 9.5 m walls, 14 m ridge); gallery over the screen (+4.3 m) | The 7-lancet stained-glass window (K.LIGHT panes with a lead grid, glows at night from `uNight`); oak screen and parapet; Gothic iron lanterns | Dining Wars: last score board from `ctx.dining`; servery station signs | North wing (clear window); servery (10 x 25 m, inferred) |
| 8 | nav | (525.5, 409.1), west | Entry hall and terrazzo stair (10 x 14 m) with bamboo wall and bench; ramp beside the backlit glass wall (2 x 40 m, +1.5 m); servery (40 x 9 m) | Backlit blue-to-teal glass wall (K.LIGHT gradient); purple mosaic band over the curved counter; blue Pizza/Pasta drum; tech-pun station names (Firewall Grill, HTML Eats, ...) | Navy-team board from `ctx.dining`; late-night menu toast | Long glass dining room (56 x 9 m, 3 tall bays) |
| 9 | west_village | (-681, -541), north | L1 entry; painted feature stair ("FOOD / YUMMY / DELICIOUS ... THIS WAY", upper flight "COFFEE / CAPPUCCINO"); L2 servery (30 x 8 m) and dining along the X-braced east glass (39 x 14 m) | Risers that read as you climb (canvas texture on the riser faces); OSB booth porches; yellow, plum and lime chairs; white X-braced glass wall | Gold-team board from `ctx.dining`; station hop toast | L3 skyline terrace and the "shhh..." reading room |
| 10 | ece | (-9.3, -111.7), west, Atlantic Dr side | Connector lobby (9.6 x 13.4 m, TI MAKERSPACE storefront, yellow chairs); Hive L2 bench floor under the dome (25 m diameter, 8 m to the rim); yellow stair | White dome with cove light and 3 oculi; the yellow curved stair and wall; maple-top benches with scopes | Bench: "solder three joints" toast (the minigame is 2.1) | L1 shops; L3 mezzanine ring |
| 11 | ferst_center | (-173.8, -14.4), south | Lobby with curved box office (38 x 10-18 m); house (889 seats, 29 x 25 m; seat rows instanced); stage (proscenium 15.7 x 5.9 m) | Dim amber house (`meta.light`); lit stage (K.LIGHT) | Stand on the stage: "take a bow" toast | Side gallery murals |
| 12 | mccamish | (383, -719), NW, top of the outdoor stair | Grand lobby and stair; concourse ring; bowl and court under the 32-rib charcoal dome (`cam.dist` 4; tiers as `box` steps) | Gold GT at centre court; centre-hung board (K.LIGHT); "WELCOME TO McCAMISH PAVILION" wall | Free-throw toast | Courtyard |

Notes from the research that change the build:
- Every "door level vs floor level" question in the notes (Klaus datum, Student Center terrain, Nav's plaza
  stairs, the library's Grove level) no longer matters: local y 0 is the entry floor.
- The Student Center's lane direction and the CRC's leisure-pool wing are uncertain. Pins go at the west end;
  the leisure pool is not modelled in v2.
- Brittain's servery and CULC's Kaldi's have no interior photos. Build them plain, with signage only.
- CULC to library link (L3) is out of scope: they are separate interiors.

## 6. Budgets (per interior; `rb.icheck()` enforces the first five)

| Item | Budget |
|---|---|
| Draw calls | at most 3 (solid, windows, inner glass or one special), plus the shared characters call |
| Triangles (geometry) | at most 60k; at most 30k when `ix.detail < 0.6` (Low: skip furniture) |
| NPCs | at most 6, or 3 on touch (about 35k triangles each; the kit returns null past the cap) |
| Colliders | at most 600 |
| `build()` | under 60 ms on desktop; `await ix.yield()` between floors |
| Frame inside | at most 3 ms on desktop High (it replaces a frame of about 2 ms outdoors at 960x540) |
| Chunk | at most 40 KB minified (`node tools/build.mjs`, chunk list) |
| GPU memory | at most 6 MB including canvas textures (at most one 1024² canvas); the window cube adds 0.4 MB (touch, 128²) or 1.5 MB (256²) |
| Leaks | `rb.info().geometries` and `textures` back to their pre-entry values after `rb.leave()` |

## 7. Test procedure (each builder; one snapshot at a time; scratch files in the scratchpad)

URL params and handles: `?in=<key>[:door]` enters with no fade after `ready`, so evals start with
`await rb.entering`. `rb.enter(key, door)`, `rb.leave(door)`, `rb.inside()`, `rb.itp(x, y, z, heading)`
(local y), `rb.icam(x, y, z, lx, ly, lz)` (local y) and `rb.icheck()` are also available. Fast boot:
`&only=ui,ground,buildings,landmarks,player,interiors&lm=<landmark>`.

```
B="http://localhost:5173/?snap&play"
# 1. checks + bench, day
node tools/snap.mjs "$B&in=KEY&hour=16.5" $S/entry.jpg --w 960 --h 540 --check --bench --eval "await rb.entering; rb.frames(20); return rb.icheck()"
# 2. main room from a fixed camera, day and night
node tools/snap.mjs "$B&in=KEY&hour=16.5" $S/room.jpg --w 960 --h 540 --eval "await rb.entering; rb.icam(X,Y,Z,LX,LY,LZ); rb.frames(10)"
node tools/snap.mjs "$B&in=KEY&hour=22" $S/night.jpg --w 960 --h 540 --eval "await rb.entering; rb.icam(X,Y,Z,LX,LY,LZ); rb.frames(10)"
# 3. phone portrait
node tools/snap.mjs "$B&in=KEY&hour=16.5" $S/phone.jpg --mobile --w 390 --h 844 --check --bench --eval "await rb.entering; rb.frames(20); return rb.inside()"
# 4. leak check (from outdoors near the door)
node tools/snap.mjs "$B&spawn=DX,DZ" $S/x.jpg --eval "const g0 = rb.info().geometries; await rb.enter('KEY'); rb.frames(5); await rb.leave(); rb.frames(5); return [g0, rb.info().geometries, rb.info().pos]"
# 5. walk test: real walk code, from the spawn over every stair to each floor
node tools/snap.mjs "$B&in=KEY" $S/walk.jpg --eval "await rb.entering; const A = rb.ctx.avatar, k = (t) => window.dispatchEvent(new KeyboardEvent(t, { code: 'KeyW' })); k('keydown'); rb.frames(420); k('keyup'); rb.frames(1); return [A.pos.y - rb.ctx.inside.yOff, rb.ctx.inside.floor]"
```
Pass means all of these hold:
- `icheck().ok`;
- the leak check returns equal geometry counts, with the player outside the door;
- each floor is reached and `A.pos.y` never drops below `yOff - 1`;
- the snapshots, looked at with Read, show the signature details;
- `--check` finds no console errors;
- the bench numbers are within budget (report them, and say so when the machine is noisy).

The lead, after all builders: an E-key round trip at each door from outdoors (one snapshot each), a phone bench
inside the two largest interiors (CRC, CULC), and `node tools/build.mjs` for the chunk sizes.

## 8. Risks and cuts

| Risk | Handling |
|---|---|
| Something teleports you while inside | Safety net: `A.pos.y < yOff - 50` tears down silently; no module needs to know |
| Wrong door position or heading in the registry | `icheck` tests the outdoor exit point and each spawn; the lead verifies before builders start |
| UI leaks (ELEV, waypoints, Tech Scan) | The requests in 3G; cosmetic until they land |
| `main.js` is being edited by other agents | Four small Edits, landed right after the current agents finish |
| Cube-map orientation or cost | Phase 2 and lead only; if the Campanile shows in the west glass, flip `d.x`; skipped on Low |
| Falling off an atrium edge | Rails, the walk test, the safety net |
| Frozen window view | Darkened by the `uNight` difference; visits are short |
| Multiplayer (deployment 3) | Positions keep real x and z; `y > 500` means inside; no re-plumbing |

**Phases.** Phase 1 (lead, about half a day): A to F, with painted-sky windows. Phase 2 (12 builders in
parallel): one interior each, while the lead lands the cube-map capture and verifies doors. Phase 3 (lead):
registry corrections in one pass, the round trips, then the build.

**Cut order:** cube-map windows (painted sky everywhere) -> walking NPCs (keep standing ones) -> stretch rooms ->
real stairs above L2 (elevator only) -> second doors -> buildings, in this order: McCamish, Ferst, Van Leer, West
Village, Nav. That still keeps the first six plus Brittain.
**Never cut:** the safety net, `icheck`, disposal, the activity lock, the dt clamp.

## 9. Questions only the user can answer

1. **Door feel.** Is press E and a quarter-second fade at the real door OK, instead of walking straight in? That
   is the whole trade: walking straight in costs a lot of phone performance and risk. The default is the fade.
2. **Which buildings first.** The default list: Student Center, CULC, Klaus, Tech Tower, CRC, Library, then
   Brittain, Nav, West Village, Van Leer, Ferst, McCamish. Ferst and McCamish have placeholder outsides; keep
   them last, or drop them?
3. **Secret rooms.** The Tech Tower top room (the T-steal tradition) and the CRC dive are fun but extra. Are they
   in for deployment 2, or saved for later? The default: the room is built, the quest is later.
