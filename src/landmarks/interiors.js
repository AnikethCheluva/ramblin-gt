// Walk-in interiors. Press Q at a building's real door: a fade, the room (built on first entry from
// src/interiors/<key>.js with the kit) and you stand inside; Q at the exit door brings you back out.
//
// How it fits in (see src/interiors/README.md for the author contract):
// - Rooms live 2 km above their own building (same x/z, so the minimap still shows you there), each interior at its
//   own altitude. Nothing outdoors reaches that high, the walk mode's "under the terrain" rescue never fires, the sun
//   shadow box never contains the world below, and collision is plain 2D-with-heights as everywhere else.
// - While inside, the main camera renders only the INTERIOR layer (the room, the students mesh, remote players in the
//   same room): the world is skipped, not hidden, so nothing has to be restored but the camera's layer mask.
// - Indoor light: the shared light uniforms are swapped for an indoor rig around the main render only
//   (scene.onBeforeRender / onAfterRender) and restored after it, so the outdoor look and the shadow pass never see
//   it. Windows still show today's sky (uSkyTop / uHorizon / uNight are left alone). No sun shadows inside.
// - The camera stays under the room's ceiling (pulled in along its view ray in the same hook); walls pull it in
//   through the rig's usual segmentHit against the room colliders.
// - Being inside is a ctx.activity ("exploring <name>"): missions, the bike and vehicle summons wait, and a mission
//   that asks to quit it brings you out (a game may let you in while it is on: ctx.activity.enters(key), Last Jacket Standing's
//   MARTA). Becoming Buzz (or any other mode), R (respawn), the map or rb.tp also bring
//   you out cleanly. ctx.inside = { key, name } | null; events 'interiors:enter' / 'interiors:exit' { key, name }.
// - Debug: ?inside=<key> boots inside (with ?play), rb.enter(key) / rb.exit(), ?idebug shows debug-only doors.
import * as THREE from 'three';
import { freeArrays } from '../core/share.js';
import { DOORS as MARTA_DOORS } from '../marta/doors.js';
import { BEAM } from '../modules/beams.js';

// The registry. Door coordinates live here so nothing is imported before you walk in: doors: [{ x, z, y?, yaw, label? }]
// in world metres, yaw = compass heading facing OUT of the building at that door. Copy them from the module's meta.doors.
// Door 0 is the room's origin (see the README). debug: true doors only appear with ?idebug.
const INTERIORS = [
  { key: 'sample', name: 'Test Room', debug: true, doors: [{ x: 9, z: 0, yaw: -Math.PI / 2 }], load: () => import('../interiors/sample.js') },
  // The lead enables these once each file exists:
  { key: 'tech_tower', name: 'Tech Tower', doors: [{ x: 242.2, z: 258.05, y: 18.7, yaw: Math.PI, label: 'Enter Tech Tower' }, { x: 244.9, z: 258.05, y: 18.7, yaw: Math.PI, label: 'Enter Tech Tower' }], load: () => import('../interiors/tech_tower.js') },
  { key: 'culc', name: 'Clough Commons', doors: [{ x: 71.2, z: 49.6, yaw: Math.PI, label: 'Enter Clough Commons' }, { x: 71.0, z: -43.6, yaw: 0, label: 'Enter Clough Commons' }], load: () => import('../interiors/culc.js') },
  { key: 'student_center', name: 'Student Center', doors: [{ x: -119.7, z: 72.0, yaw: Math.PI / 2, label: 'Enter the John Lewis Student Center' }], load: () => import('../interiors/student_center.js') },
  { key: 'library', name: 'Price Gilbert Library', doors: [{ x: 166.92, z: 19.26, yaw: 0.0117, label: 'Enter Price Gilbert Library' }], load: () => import('../interiors/library.js') },
  { key: 'klaus', name: 'Klaus Building', doors: [{ x: 75.7, z: -258.7, yaw: Math.PI, label: 'Enter Klaus (Research Wing)' }], load: () => import('../interiors/klaus.js') },
  { key: 'crc', name: 'Campus Recreation Center', doors: [{ x: -534.29, z: -88.7, yaw: 1.6371, label: 'Enter the CRC' }], load: () => import('../interiors/crc.js') },
  // New rooms go at the end: the place in this list is the height, and everyone in one room must agree on it. `frame`:
  // room x/z = world x/z turned by rot, for a room that spans many buildings (default: the frame of door 0).
  { key: 'marta', name: 'MARTA', frame: { x: 0, z: 0, rot: 0 }, doors: MARTA_DOORS, load: () => import('../interiors/marta.js') },
  // The doors are the true gates on the wall under the sill (stadium_plan.js GATES): Gate 1 at the street, 2 to 4 on the plaza.
  { key: 'stadium', name: 'Mercedes-Benz Stadium', frame: { x: -325.7, z: 2128.1, rot: 0.164 }, load: () => import('../interiors/stadium.js'),
    doors: [[-425.3, 2048.47, 26.1, -0.4978], [-230.31, 2026.87, 39.2, 0.9931], [-187.51, 2092.51, 39.2, 0.9931], [-195.83, 2158.82, 39.2, 1.8429]].map(([x, z, y, yaw], i) => ({ x, z, y, yaw, label: `Enter the stadium (Gate ${i + 1})` })) },
  { key: 'mccamish', name: 'McCamish Pavilion', frame: { x: 421, z: -667, rot: 0 }, load: () => import('../interiors/mccamish.js'),
    doors: [{ x: 381.06, z: -721.05, y: -7.68, yaw: -0.891, label: 'Enter McCamish Pavilion' }] },   // y: the terrace of landmarks/mccamish.js
  { key: 'arena', name: 'State Farm Arena', frame: { x: 78.2, z: 1928, rot: -0.8433 }, load: () => import('../interiors/arena.js'),
    doors: [[131.7, 1984, 41], [155.7, 1972.6, 40.6]].map(([x, z, y]) => ({ x, z, y, yaw: 2.752, label: 'Enter State Farm Arena' })) },
  { key: 'flying_club', name: 'Yellow Jacket Flying Club hangar', load: () => import('../interiors/flying_club.js'), doors: [{ x: -2979, z: 13454.4, y: 18.9, yaw: Math.PI, label: 'Enter the Yellow Jacket Flying Club hangar' }] },
];

export const meta = { key: 'interiors', name: 'Interiors', osmIds: [], minor: true };

export const LAYER = 5;                       // the camera layer rooms (and who is in them) draw on
const ALT = 2000, ALT_STEP = 150;             // room floor = ALT + slot * ALT_STEP (multiplayer accepts |y| <= 5000)
const FADE_MS = 220;
const AIR = [-5000, 12950, -500, 17450];       // the airport's rectangle (src/airport/area.js), drawn on its own layer
const AIR_LAYER = 6, inAir = (x, z) => x >= AIR[0] && x <= AIR[2] && z >= AIR[1] && z <= AIR[3];
const INDOOR = { dir: [0.28, 1, 0.42], tint: [1.04, 0.98, 0.9], shade: [0.6, 0.6, 0.63], bounce: [0.07, 0.055, 0.04] };

let S = null;   // the one state object (module-level so update() can reach it)

export async function build(ctx) {
  const A = ctx.avatar, U = ctx.U, cam = ctx.camera, params = ctx.params;
  const debug = params.has('idebug') || params.has('inside');
  const rooms = new Map();                    // key -> built room
  const act = { name: '', stop: () => leave({ instant: true }) };
  S = { cur: null, busy: false, update, rooms };
  ctx.inside = null;

  // ------------------------------------------------ doors (outside)
  INTERIORS.forEach((E, slot) => {
    E.slot = slot;
    E.doors.forEach((d, i) => {
      d.pos = new THREE.Vector3(d.x, d.y ?? ctx.heightAt(d.x, d.z), d.z);
      if (E.debug && !debug) return;
      const out = new THREE.Vector3(), ahead = new THREE.Vector3(Math.sin(d.yaw), 0, -Math.cos(d.yaw)).multiplyScalar(E.key === 'marta' ? 2 : 0.9);   // clear of the wall, which at Civic Center stands 1.5 m before the door; pos can move
      ctx.interact.add({
        id: `interiors:${E.key}:${i}`, pos: d.pos, r: 2.4, beam: E.key === 'marta' ? BEAM.station : BEAM.door, get beamAt() { return out.copy(d.pos).add(ahead); }, label: d.label || `Enter ${E.name}`,
        when: () => !S.cur && !S.busy && ctx.state === 'play' && A.mode === 'walk' && (!ctx.activity || ctx.activity.enters?.(E.key)),
        use: () => enter(E.key, { door: i }),
      });
    });
  });
  ctx.anchors.martaDoors = INTERIORS.find((E) => E.key === 'marta').doors;   // downtown lifts some of them to its streets (src/regions/downtown.js)
  const byKey = (k) => INTERIORS.find((E) => E.key === k);

  // ------------------------------------------------ building a room (first entry only)
  async function getRoom(E) {
    if (rooms.has(E.key)) return rooms.get(E.key);
    const t0 = performance.now();
    const [mod, { createKit }] = await Promise.all([E.load(), import('../interiors/kit.js')]);
    const t1 = performance.now();
    const m = mod.meta || {}, d0 = E.doors[0] || { x: 0, z: 0, yaw: Math.PI };
    const F = E.frame || { x: d0.x, z: d0.z, rot: -(d0.yaw + Math.PI) };   // local -z = the heading you walk in with
    const origin = { x: F.x, y: ALT + E.slot * ALT_STEP, z: F.z }, rot = F.rot;
    const kit = createKit(ctx, { key: E.key, origin, rot });
    const extra = (await mod.build(ctx, kit, { setDoor: (i) => { S.door = i; }, leave })) || {};
    const k = kit.finish();
    if (extra.group) k.group.add(extra.group);
    const b = k.bounds, mb = m.bounds || {};
    const room = {
      E, meta: m, kit, group: k.group, ceilingAt: extra.ceilingAt || k.ceilingAt, origin, rot, tris: k.tris, extra,
      colliders: [...k.colliders, ...(extra.colliders || [])], update: extra.update || null,
      y0: mb.y0 ?? b.min.y, y1: mb.y1 ?? b.max.y,
      spawns: E.doors.map((_, i) => ({ x: 0, y: 0, z: -2, yaw: 0, ...(m.spawns?.[i] || m.spawn || {}) })),   // per door
      exits: (m.exits || [{ x: 0, z: -1 }]).map((x) => ({ r: 1.8, ...x })),
    };
    k.group.traverse((o) => o.layers.set(LAYER));
    k.group.visible = false;
    ctx.scene.add(k.group);
    k.group.updateMatrixWorld(true);
    freeArrays([k.group], ctx.shelf);
    const meshes = [];
    k.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) meshes.push(o); });
    room.pack = ctx.shelf?.pack(meshes);   // phones: off the graphics card while nobody is inside (core/shelf.js)
    room.exits.forEach((x, i) => {
      ctx.interact.add({
        id: `interiors:${E.key}:exit${i}`, pos: kit.toWorld(x.x, x.y ?? 0, x.z), r: x.r, label: x.label || `Leave ${E.name}`,
        when: () => S.cur === room && (ctx.activity === act || ctx.activity?.enters?.(E.key)) && !S.busy && ctx.state === 'play' && A.mode === 'walk',
        use: () => leave({ door: x.door }),
      });
    });
    room.ms = +(performance.now() - t1).toFixed(1); room.loadMs = +(t1 - t0).toFixed(1);   // build / import
    rooms.set(E.key, room);
    return room;
  }

  // ------------------------------------------------ fade
  let fadeEl = null;
  function fade(on) {
    if (!fadeEl) {
      fadeEl = document.createElement('div');
      fadeEl.style.cssText = `position:fixed;inset:0;background:#05080f;opacity:0;pointer-events:none;transition:opacity ${FADE_MS}ms;z-index:40`;
      document.body.appendChild(fadeEl);
    }
    fadeEl.style.opacity = on ? '1' : '0';
    return new Promise((r) => setTimeout(r, on ? FADE_MS + 20 : 0));
  }

  // ------------------------------------------------ entering and leaving
  let selfTp = false, saved = null;
  function teleport(x, y, z, yaw) {
    A.pos.set(x, y, z); A.vel.set(0, 0, 0);
    A.yaw = A.camYaw = yaw; A.camPitch = -0.12;
    selfTp = true; ctx.emit('teleport', { x, z }); selfTp = false;
  }

  async function enter(key, { door = 0, instant = false } = {}) {
    const E = byKey(key);
    if (!E) { console.warn(`interiors: no interior "${key}"`); return false; }
    if (S.busy) return false;
    if (S.cur) leave({ instant: true });
    const was = ctx.activity;
    S.busy = true;
    S.door = Math.min(door, Math.max(0, E.doors.length - 1));
    if (!instant) await fade(true);
    let room;
    try {
      room = await getRoom(E); if (room.pack && !ctx.shelf.want(room.pack, true)) await ctx.shelf.settle(room.pack); await room.extra.onEnter?.(S.door);
      await ctx.renderer?.compileAsync(room.group, cam, ctx.scene);   // its programs link behind the fade, not in the first frame
    } catch (e) {
      ctx.report(`interior ${key}`, e);
      ctx.ui.toast(`${E.name} is closed for now`, 2500);
      S.busy = false; fade(false); return false;
    }
    if (ctx.state === 'title' || ctx.activity !== was || (ctx.activity?.enters ? !ctx.activity.enters(key) : ctx.party?.playing && !instant)) { S.busy = false; fade(false); return false; }   // quit, a game began or ended (a round over at the door) or its let-in ended (tagged out) while the room was being built
    if (A.mode !== 'walk') A.setMode('walk');
    saved = { mask: ctx.area?.campus ?? cam.layers.mask, dist: A.cam.dist, before: ctx.scene.onBeforeRender, after: ctx.scene.onAfterRender };
    cam.layers.set(LAYER);
    A.cam.dist = Math.min(A.cam.dist, room.meta.camDist ?? 4.2);
    ctx.layers.get('characters')?.layers.enable(LAYER);
    A.object?.traverse((o) => o.layers.enable(LAYER));
    room.group.visible = true;
    ctx.scene.onBeforeRender = before; ctx.scene.onAfterRender = after;
    S.cur = room;
    ctx.inside = { key, name: E.name };
    act.name = `exploring ${E.name}`;
    ctx.activity ||= act;   // a game played in the room has begun already (football)
    const sp = room.spawns[S.door] || room.spawns[0], w = room.kit.toWorld(sp.x, sp.y, sp.z);
    teleport(w.x, w.y, w.z, sp.yaw - room.rot);
    ctx.emit('interiors:enter', { key, name: E.name });
    S.busy = false;
    if (!instant) fade(false);
    return true;
  }

  // Restore everything; if `move`, put the student outside door `door` facing out.
  function finish(move, door) {
    const room = S.cur;
    if (!room) return;
    S.cur = null;
    cam.layers.mask = ctx.area?.mask ?? saved.mask;   // back to the airport, or to the campus
    ctx.scene.onBeforeRender = saved.before; ctx.scene.onAfterRender = saved.after;
    A.cam.dist = saved.dist;
    room.group.visible = false;
    if (room.pack) ctx.shelf.want(room.pack, false);
    room.extra.onLeave?.();
    // the room's signs give their GPU memory back; they upload again, behind the fade, on the next visit
    room.group.traverse((o) => { for (const u of Object.values(o.material?.uniforms || {})) if (u.value?.isCanvasTexture && !Object.values(ctx.U).includes(u)) u.value.dispose(); });
    ctx.inside = null;
    if (ctx.activity === act) ctx.activity = null;
    if (move) {
      const d = room.E.doors[door ?? S.door] || room.E.doors[0];
      if (d) {
        const fx = Math.sin(d.yaw), fz = -Math.cos(d.yaw), x = d.x + fx * 2.7, z = d.z + fz * 2.7;   // outside the door's 2.4 m prompt radius
        const p = new THREE.Vector3(x, ctx.collide.groundAt(x, z, d.pos.y + 0.6), z);
        ctx.collide.resolve(p, 0.35, 1.75, 0.5);
        teleport(p.x, ctx.collide.groundAt(p.x, p.z, p.y + 0.5), p.z, d.yaw);
      }
    }
    ctx.emit('interiors:exit', { key: room.E.key, name: room.E.name });
  }

  async function leave({ instant = false, door } = {}) {
    if (!S.cur || (S.busy && !instant)) return false;
    const air = S.cur.E.key === 'marta' && MARTA_DOORS[door ?? S.door]?.stop === 'airport' && !ctx.area;
    if (instant && !air) { finish(true, door); return true; }
    S.busy = true;
    await fade(true);
    if (air) {   // out at Airport: the airport is held behind the black until it stands (loading began when the train set off)
      try { const m = await import('../airport/area.js'); await m.load(ctx); m.arrive(ctx, saved.mask); } catch (e) {
        if (!e.abort) ctx.report('airport', e);
        ctx.ui.toast('The airport is closed for now', 2500);
        S.busy = false; fade(false); return false;
      }
    }
    finish(true, door);
    S.busy = false;
    fade(false);
    return true;
  }

  // Anything else that moves you away (R, the map, rb.tp, a mission teleport) or changes your mode ends the visit.
  ctx.on('teleport', () => { if (S.cur && !selfTp && Math.abs(A.pos.y - S.cur.origin.y) > 300) finish(false); });
  ctx.on('modeChange', ({ to }) => { if (S.cur && to !== 'walk') finish(true); });
  // The train sets off for Airport: the airport starts loading (src/airport/area.js), so that it is there, or nearly, on arrival.
  ctx.on('marta:toward', (d) => { if (d?.stop === 'airport') import('../airport/area.js').then((m) => m.load(ctx)).catch((e) => e.abort || ctx.report('airport', e)); });

  // ------------------------------------------------ indoor light and the ceiling, around the main render only
  const keep = { dir: new THREE.Vector3(), tint: new THREE.Vector3(), shade: new THREE.Vector3(), bounce: new THREE.Vector3(), fog: new THREE.Vector4(), exp: 1, sh: 0, on: false };
  const v = new THREE.Vector3();
  let r, p, feet, hy;                         // the camera-ceiling walk below (no per-frame closures)
  function above(s) {                         // is the point at s (0 head .. 1 camera) above the ceiling there?
    const y = hy + (p.y - hy) * s, l = r.kit.toLocal(A.pos.x + (p.x - A.pos.x) * s, y, A.pos.z + (p.z - A.pos.z) * s, v);
    return y > r.origin.y + Math.min(r.ceilingAt(l.x, l.z, feet), r.y1) - 0.3;
  }
  function before(renderer, scene, camera) {
    if (camera !== cam || !S.cur) return;
    const L = S.cur.meta.light || {};
    keep.dir.copy(U.uSunDir.value); keep.tint.copy(U.uSunTint.value); keep.shade.copy(U.uShadeMul.value);
    keep.bounce.copy(U.uBounce.value); keep.fog.copy(U.uFog.value); keep.exp = U.uExposure.value; keep.sh = U.uShadowParams.value.z; keep.on = true;
    U.uSunDir.value.fromArray(L.dir || INDOOR.dir).normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, S.cur.extra.lightRot ?? S.cur.rot);
    U.uSunTint.value.fromArray(L.tint || INDOOR.tint); U.uShadeMul.value.fromArray(L.shade || INDOOR.shade);
    U.uBounce.value.fromArray(L.bounce || INDOOR.bounce);
    U.uFog.value.x = 0; U.uFog.value.y = 0; U.uExposure.value = 1; U.uShadowParams.value.z = 0;
    // keep the camera under every ceiling between the head and the camera: walk the segment, stop before the first
    // step that is above the ceiling there (a stair soffit or a slab edge between them, not only over the camera)
    r = S.cur; p = camera.position; feet = A.pos.y - r.origin.y; hy = A.pos.y + 1.55;
    let t = ctx.camOverride ? 2 : 1;                                   // a fixed debug camera (rb.cam) stays put
    // stay over the room's footprint (rooms + slabs): the rig's wall push can shove the camera through a wall under a slab
    let moved = false;
    for (let i = 0; t === 1 && i < 8 && r.ceilingAt(r.kit.toLocal(p.x, 0, p.z, v).x, v.z, -1e9) === Infinity; i++) {
      p.set(p.x + (A.pos.x - p.x) * 0.25, p.y + (hy - p.y) * 0.25, p.z + (A.pos.z - p.z) * 0.25); moved = true;
    }
    for (let i = 1; i <= 16 && t === 1; i++) {
      if (!above(i / 16)) continue;
      let lo = (i - 1) / 16, hi = i / 16;                              // refine, so the camera glides instead of stepping
      for (let k = 0; k < 4; k++) { const m = (lo + hi) / 2; if (above(m)) hi = m; else lo = m; }
      t = lo;
    }
    if (t < 1) { p.set(A.pos.x + (p.x - A.pos.x) * t, hy + (p.y - hy) * t, A.pos.z + (p.z - A.pos.z) * t); moved = true; }
    // a camera the clamps moved must not end up behind a wall: the rig's ray can pass over a low collider (library glass)
    // that the ceiling walk then drops the camera behind. Unmoved cameras keep the rig's own shoulder-ray result.
    const h = !moved ? 1 : ctx.collide.segmentHit(A.pos.x, hy, A.pos.z, p.x, p.y, p.z);
    if (h < 1) {
      const k = Math.max(0, h - 0.3 / Math.max(0.3, Math.hypot(p.x - A.pos.x, p.z - A.pos.z)));
      p.set(A.pos.x + (p.x - A.pos.x) * k, hy + (p.y - hy) * k, A.pos.z + (p.z - A.pos.z) * k); moved = true;
    }
    if (moved) camera.updateMatrixWorld();
  }
  function after(renderer, scene, camera) {
    if (camera !== cam || !keep.on) return;
    U.uSunDir.value.copy(keep.dir); U.uSunTint.value.copy(keep.tint); U.uShadeMul.value.copy(keep.shade);
    U.uBounce.value.copy(keep.bounce); U.uFog.value.copy(keep.fog); U.uExposure.value = keep.exp; U.uShadowParams.value.z = keep.sh;
    keep.on = false;
  }

  // ------------------------------------------------ per frame
  // Remote players: drawn with you when they are in your room, hidden while they are in a room you are not in. The cars they
  // left standing (multiplayer.js) too: on the airport's layer there.
  function peers() {
    const ch = ctx.scene.children, cur = S.cur;
    for (let i = 0; i < ch.length; i++) {
      const o = ch[i];
      if (o.name !== 'remote-player' && o.name !== 'left-behind') continue;
      const y = o.position.y, mine = cur && y > cur.origin.y + cur.y0 - 5 && y < cur.origin.y + cur.y1 + 5 && (!cur.extra.sees || cur.extra.sees(o));
      const mask = mine ? 1 << LAYER : y > ALT - 500 ? 0 : inAir(o.position.x, o.position.z) ? 1 << AIR_LAYER : 1;
      if (o.layers.mask !== mask) o.traverse((c) => { c.layers.mask = mask; });
    }
  }
  function update(dt) {
    peers();
    const r = S.cur;
    if (!r) return;
    if (r.update) r.update(dt, ctx);
    if (A.pos.y < r.origin.y + r.y0 - 8) leave({ instant: true });   // fell through a gap: back outside
  }

  // For games in a room: visit is the activity of being inside (games.js gives it back when the game ends), room what build()
  // of the room returned, door(key) its first door.
  ctx.interiors = { enter, leave, get busy() { return S.busy; }, get visit() { return S.cur && act; }, get room() { return S.cur; }, door: (key) => byKey(key)?.doors[0] };

  // ------------------------------------------------ debug
  Object.assign(window.rb || (window.rb = {}), {
    enter: (key, door = 0) => enter(key, { door, instant: true }),
    exit: () => leave({ instant: true }),
    room: () => S.cur,
    airport: () => import('../airport/area.js').then((m) => m.visit(ctx)),   // load the airport and stand outside its station
    interiors: () => INTERIORS.map((E) => ({ key: E.key, name: E.name, built: rooms.has(E.key), ms: rooms.get(E.key)?.ms, loadMs: rooms.get(E.key)?.loadMs, tris: rooms.get(E.key)?.tris })),
  });
  const want = params.get('inside');
  if (want && byKey(want)) {
    try { await getRoom(byKey(want)); } catch (e) { ctx.report(`interior ${want}`, e); }
    const go = () => { if (ctx.state === 'play') { off(); enter(want, { instant: true }); } };
    const off = ctx.on('state', go);
    ctx.on('ready', go);
  }
  return null;
}

export function update(dt) { if (S) S.update(dt); }
