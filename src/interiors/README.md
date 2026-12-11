# Interiors: the contract for interior authors

One file per building, `src/interiors/<key>.js`, built with the kit (`src/interiors/kit.js`). The framework
(`src/landmarks/interiors.js`) owns doors, loading, entering and leaving, the indoor light and the camera.
Nothing of yours loads before a player walks in.

## How it works (what you can rely on)
- **Placement.** Your room is built 2 km above its own building, at the same x/z, so the minimap keeps showing the
  player at the building. Each interior has its own altitude (150 m apart). You never deal with that: you build in
  **room-local metres** and the kit places everything.
- **Room-local frame.** Origin = door 0 (the main entrance) at floor level. **-z points into the building** (the way
  you face when you walk in), +x is to your right, y up. A `yaw` is a heading in this frame (0 = facing -z, pi/2 =
  facing +x). Model at real scale from the real entrance and the map position stays right.
- **Nothing outside is drawn** while inside (only the room, the students and remote players in the same room), so the
  room must be closed: floor, walls and ceiling. Outside your walls the player sees a dark navy void.
- **Light.** Indoors, the shared light uniforms are an indoor rig (a warm light from above, neutral shade, no fog, no
  sun shadows): plain `litMaterial` surfaces, the kit's mesh and the students are lit by it. Windows show today's
  sky (day blue, dusk, night navy) through `uHorizon` / `uSkyTop` / `uNight`. Override per interior with
  `meta.light = { dir: [x, y, z] (room-local, toward the light), tint: [r, g, b], shade: [r, g, b], bounce: [r, g, b] }`.
- **Camera.** The rig pulls in against your wall colliders; the framework keeps it under your ceiling (per area,
  see `kit.ceiling`), on desktop and touch. `meta.camDist` caps the follow distance (default 4.2 m).
- **Walking.** Floors and steps are walkable collider tops; steps up to 0.5 m are climbed, so stairs are just steps.
  Falling out of the room puts the player back outside at the door.
- **Leaving.** Q at an exit, or anything that moves the player away (R, the map, a mission that ends the visit,
  becoming Buzz) brings them out at the door they came in by (or `exit.door`). Reloading the page starts outside.
- **While inside:** `ctx.inside = { key, name }`, `ctx.activity = { name: 'exploring <name>', stop }` (missions and
  vehicles wait), events `'interiors:enter'` / `'interiors:exit'` `{ key, name }`.

## Module contract
```js
export const meta = {
  key: 'culc', name: 'Clough Commons', landmark: 'culc',          // landmark: the exterior's landmark key (or null)
  doors: [{ x: 120.5, z: -38.2, yaw: 3.14, label: 'Enter Clough Commons' }],   // WORLD metres, yaw = heading facing OUT
  spawn: { x: 0, y: 0, z: -2.5, yaw: 0 },                          // local; default { x: 0, z: -2, yaw: 0 }
  exits: [{ x: 0, z: -0.9, r: 1.6, door: 0, label: 'Leave Clough' }],   // local; r default 1.8; door default: the one used
  bounds: { y0: -6, y1: 20 },                                      // optional local y range (default: your geometry's)
  camDist: 4.2, light: { ... },                                    // optional
};
export function build(ctx, kit) {         // may be async; runs once, on first entry, under a fade
  kit.room({ x0: -10, z0: -30, x1: 10, z1: 0, h: 4 });
  // ...
  return { update(dt, ctx) {} };          // optional: { update, group (extra Object3D), colliders (extra ids) }
}
```
`build` gets a third argument, `{ setDoor(i), leave() }` (which door you come out of; end the visit), and may also return
`ceilingAt(x, z, feet)` (instead of the kit's camera ceilings), `onEnter(door)` (awaited while the screen is black; the visit can
still be refused after it, so it must only build), `onLeave()` (every way out), `sees(object)` (is this remote player drawn?) and
`lightRot` (turns the indoor light). One room over many buildings, as `marta.js`: give its `INTERIORS` row `frame: { x: 0, z: 0, rot: 0 }`
and room-local x/z are world x/z. A room too big for the kit's boxes, as `stadium.js`, writes its own merged meshes into `group` (kit for
the frame only) and gives the frame of its own middle. **Add new rows at the end of the list:** the place in it is the height of the room.

Rooms with stands share `stands.js` (writers, rails, signs, rows of seats, people) and the surfaces of `stadium_look.js`. The two
basketball halls `mccamish` and `arena` are one builder, `bowl.js` (court, hoops, boards, tiers, stairs, lobby), fed by the tables of
`bowl_plan.js`; `mccamish.js` and `arena.js` hold the colours, the roof and what only one of them has; `court.js` paints the floor and the
boards. `extra.show(state)`, `net(side, push)`, `field`, `rows` and `bench` of both are for the game (`src/modules/basketball*.js`).

- Keep `meta` at the top and build only inside `build()`. The doors are **copied into the `INTERIORS` list** in
  `src/landmarks/interiors.js` (that copy registers the prompt without importing you): send your door line to the
  lead, e.g. `{ key: 'culc', name: 'Clough Commons', doors: [...], load: () => import('../interiors/culc.js') }`.
- A door is the point on the real entrance threshold, outside. The prompt shows within 2.4 m; leaving puts the
  player 2.7 m out from it, facing `yaw`. `y` is optional (default: terrain height there; give it for raised steps).
- Budget: about 40k triangles, at most 5 draw calls (the kit gives you 1, or 2 with glass), build under 150 ms.
  No three.js lights, no photo textures, no logos or seals: generic signage and plain names only.

## Kit API (all room-local; colours are sRGB hex; `kind` paints detail in the shader)
Kinds: `plain`, `tile` (0.6 m tiles), `wood` (planks), `carpet`, `brick`, `stone` (terrazzo), `books` (spines),
`light` (emissive panel), `window` (today's sky with mullions), `sign`, `glowsign`. Boxes get a soft vertical AO
(`ao: [bottom, top]` multipliers). Everything opaque merges into one mesh, glass into a second.

| Call | What |
|---|---|
| `kit.room({ x0, z0, x1, z1, y=0, h=3.6, wall, floor, ceil, wallKind, floorKind='tile', ceilKind='tile', open, windows, shared, noFloor, noCeiling, t=0.6, ao })` | A closed box room seen from inside, with floor collider, perimeter colliders and a camera ceiling. Sides: `'back'` (z0), `'front'` (z1, the entrance side), `'left'` (x0), `'right'` (x1). `open: [{ side, at, w, h=2.4, y=0 }]` doorways (`at` = centre, metres from x0 / z0); `windows: [{ side, at, w, h=1.8, y=0.9, pane=1.2, rows }]`. Rooms that touch: the same opening on both, and `shared: [side]` on both so the colliders sit on the line. |
| `kit.wall(ax, az, bx, bz, { y, h=3, t=0.2, color, kind, open: [{ at, w, h, y }] })` | Free-standing wall (both faces) with openings, collider included. |
| `kit.slab(x0, z0, x1, z1, { y=4 (top), t=0.35, color, kind, under, underKind })` | Mezzanine / upper floor: walkable on top, camera ceiling below. |
| `kit.stairs(x, z, { y=0, w=1.6, n=12, rise=0.18, run=0.3, yaw=0, color, kind })` | Straight steps from the first step's front edge centre, climbing toward `yaw`. Returns the top `{ x, z, y }`. |
| `kit.railing(ax, az, bx, bz, { y, h=1.05, color, glass, post=1.5 })` | Posts and rails or a glass panel; blocks walking. |
| `kit.column(x, z, { y, h=3.6, r=0.3, sides=16 (4 = square), color, kind })` | Column with collider. |
| `kit.box(x, y, z, w, h, d, color, { yaw, kind, ao, top, bottom, solid, walk })` | Any box: centre x/z, **bottom** y. `solid: true` adds a collider (walkable top unless `walk: false`). |
| `kit.cyl(x, y, z, r, h, color, { sides=12, r2, kind, ao, solid })` | Cylinder / prism. |
| `kit.add(geometry, color, { x, y, z, yaw, kind, ao })` | Any three.js geometry (merged; it is disposed). |
| `kit.quad(a, b, c, d, n, color, kind, ao4, uv8)` | Raw quad, corners counter-clockwise from the front. |
| `kit.table(x, z, { y, w=1.6, d=0.8, h=0.75, yaw, top, legs, solid })`, `kit.chair(x, z, { y, yaw, color, legs })`, `kit.shelf(x, z, { y, w=1.8, d=0.4, h=2.1, yaw (books face it), color, rows=5, books })` | Furniture. Tables and shelves collide; chairs do not. |
| `kit.light(x, z, { y (height), w=1.2, d=0.6, color })` | Ceiling light panel facing down (put it 1-2 cm under the ceiling). |
| `kit.window(ax, az, bx, bz, { y=0.9, h=1.8, pane=1.2, rows=1, face: [nx, nz] })` | A window showing the sky; both faces unless `face`. Put it 2 cm off the wall. |
| `kit.sign(text, x, y, z, { yaw (heading it faces), w=2, h=0.5, bg, fg, glow, font })` | Canvas-text sign, centred at x, y, z (one 1024 px atlas per room: about 25 signs). |
| `kit.glass(ax, az, bx, bz, { y, h=2.6, tint, solid=true })` | Glass panel (second mesh), collider unless `solid: false`. |
| `kit.ceiling(x0, z0, x1, z1, y)` | Extra camera ceiling (rooms and slabs add theirs). Applies while the player's feet are over 1 m below it. |
| `kit.collider.box(x, z, w, d, { y, h, yaw, walk })`, `.ring([x, z, ...], o)`, `.circle(x, z, r, o)`, `.floor(x0, z0, x1, z1, y)` | Colliders only (returns the id). |
| `kit.toWorld(x, y, z)`, `kit.toLocal(X, Y, Z)`, `kit.origin`, `kit.rand()` (seeded), `kit.KINDS` | Helpers. |

## Example
```js
export const meta = { key: 'demo', name: 'Demo Hall', landmark: null, doors: [{ x: 9, z: 0, yaw: -Math.PI / 2 }],
  spawn: { x: 0, z: -2.5 }, exits: [{ x: 0, z: -0.9 }] };
export function build(ctx, kit) {
  kit.room({ x0: -8, z0: -20, x1: 8, z1: 0, h: 4.2, floorKind: 'stone', windows: [{ side: 'left', at: 10, w: 8 }] });
  kit.box(0, 0, -0.06, 2.2, 2.7, 0.1, '#2C3B46');                       // the door you came in by
  kit.sign('EXIT', 0, 3, -0.13, { w: 0.9, h: 0.3, bg: '#1E6B3A', glow: true });
  for (let z = -6; z >= -16; z -= 4) { kit.table(0, z); kit.chair(0, z + 0.7); kit.chair(0, z - 0.7, { yaw: Math.PI }); }
  for (let z = -3; z >= -18; z -= 5) kit.light(0, z, { y: 4.18 });
}
```

## Testing
- `?play&inside=<key>` boots inside (add `&only=ui,ground,buildings,player&lm=interiors` for a fast boot).
- `rb.enter(key)`, `rb.exit()`, `rb.interiors()` (built, build ms, import ms, triangles). `?idebug` shows debug doors.
- `src/interiors/sample.js` is a test room using every helper (`?play&inside=sample`; its door is on Tech Green,
  shown with `?idebug`).
- Snapshot through doorways, up stairs, under slabs, at night (`hour=21`), and with `--mobile`. Use `rb.cam(...)`
  with world coordinates from `kit.toWorld` for fixed views.
