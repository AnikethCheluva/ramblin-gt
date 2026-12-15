// Hartsfield-Jackson, an area of its own 13 km south of downtown that only MARTA reaches (Red and Gold end at Airport station).
// Loaded on the way there, freed on the way back. Nothing here is in the boot. The rest of the world is not unloaded: the campus'
// still meshes go on the shelf while here (their buffers leave the card; textures stay), as the regions do theirs this far away
// (regions.js). Only where the browser cannot deflate (no shelf) does all of it stay.
// - load(ctx): idempotent. Starts on 'marta:toward' { stop: 'airport' } (src/landmarks/interiors.js) and is awaited behind the black
//   fade when you walk out at the Airport door. Builds in 5 ms slices (build.js), then A2's traffic (./traffic.js) inside the load.
// - arrive(ctx, campusMask): ctx.area = { key: 'airport', rect, heightAt, mask, campus }, the ground hook (terrain.away), the camera
//   on layer 6 (rooms keep theirs; interiors.js gives the area's mask back at their exit), the campus' still meshes on the shelf,
//   the activity 'exploring the airport' (its refusals say WHY, its Quit row says quit; every vehicle of the hotbar and the garage; MARTA and the flying club hangar let in), the
//   marker to the hangar, the minimap's airport. Emits 'airport:in'. ctx.area's x0, z0, xMax, zMax are the box the vehicles keep
//   inside, as they keep inside the campus map (20 m in for cars: the fence itself, 30 m for aircraft, Buzz and rockets: 10 m in).
// - While here the vehicles' meshes in the rectangle are drawn on its layer, each frame (movers below): a car summoned, an aircraft
//   picked, the effects they add later. One parked on the campus stays off it.
// - leave(ctx): on 'marta:toward' to another stop, a 'marta:shift' or a 'teleport' that ends outside the rectangle: everything back,
//   'airport:out', then geometry, materials, textures, colliders and the traffic are freed. The picture holds (ctx.holding) until
//   the campus is on the graphics card again.
// Debug: rb.airport() (interiors.js) loads and puts you outside the station door; rb.air() says where it stands.
import { DOORS } from '../marta/doors.js';
import { buildAirport, LAYER, RECT } from './build.js';
import { FLEET } from '../planes/fleet.js';
import { noHome } from '../ui/controls.js';

const inRect = (x, z) => x >= RECT[0] && x <= RECT[2] && z >= RECT[1] && z <= RECT[3];
let S = null, wired = false, campusPack = null;
// The vehicles' own groups (ctx.layers; the trike by name): their meshes in the rectangle go on its layer, the others off it. A mesh
// that three does not cull (placed in its shader, as the garage's cars) is always on: it hides itself away from the camera.
const MOVERS = ['wreck', 'buzz', 'rockets', 'planes', 'planes:chute', 'team_vehicles', 'patrol_cars'];
const follow = (o) => { if (o.isMesh) { const m = o.matrixWorld.elements; if (!o.frustumCulled || inRect(m[12], m[14])) o.layers.enable(LAYER); else o.layers.disable(LAYER); } };

export function load(ctx, { away = false } = {}) {
  wire(ctx);
  if (!S) {
    const s = S = { state: 'loading', dead: false, t0: performance.now(), packed: false, ids: [] };
    if ((ctx.inside || away) && pack(ctx)) { ctx.shelf.want(campusPack, false); s.packed = true; }   // riding: the campus is not drawn
    s.ready = run(ctx, s).catch((e) => {
      if (S === s) S = null;
      free(ctx, s);
      throw e;
    });
    s.ready.catch(() => {});
  }
  return S.ready;
}

async function run(ctx, s) {
  let t0 = performance.now();
  const due = () => performance.now() - t0 > 5;
  const rest = () => new Promise((r) => { const go = () => { t0 = performance.now(); r(); }, id = setTimeout(go, 200); requestAnimationFrame(() => { clearTimeout(id); go(); }); });
  const alive = () => { if (s.dead) throw Object.assign(new Error('airport: left before it was ready'), { abort: true }); };   // (not a fault: the train turned back)
  const res = await fetch('./assets/airport/airport.bin.gz');
  if (!res.ok) throw new Error(`airport data: ${res.status}`);
  const D = JSON.parse(await new Response((await res.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  s.gates = D.gates;   // [ref, x, z, jet bridge] for the concourse rooms (src/interiors/atl.js); buildAirport drops them from D
  alive(); await rest();
  const B = await buildAirport(ctx, D, due, rest);
  Object.assign(s, B);
  alive();
  const C = ctx.collide;
  B.colliders.forEach((c, i) => {
    const id = 'air:' + i, o = { ...c[c.length - 1], id };
    if (c[0] === 'poly') C.addPolygon(Float32Array.from(c[1]), o);
    else if (c[0] === 'circle') C.addCircle(c[1], c[2], c[3], o);
    else C.addBox(c[1], c[2], c[3], c[4], 0, o);
    s.ids.push(id);
  });
  B.root.visible = false;
  ctx.scene.add(B.root);
  ctx.castShadow(B.root.getObjectByName('airport:buildings'));
  await ctx.renderer.compileAsync(B.root, ctx.camera, ctx.scene).catch(() => {});
  alive();
  const air = {
    root: B.root, layer: LAYER, rect: RECT, heightAt: B.heightAt, rest,
    add(o) { B.root.add(o); o.traverse((c) => { c.layers.enable(LAYER); c.layers.disable(0); }); return o; },
  };
  try { s.traffic = await (await import('./traffic.js')).start(ctx, air); } catch (e) { ctx.report('airport traffic', e); }
  alive();
  s.ms = Math.round(performance.now() - s.t0);
  s.state = 'ready';
}

// The campus' still meshes (main.js ctx.host.still) as one shelf pack. Meshes that another pack moves (street blocks, the regions'
// far pictures) stay out, and so do the shadow pass' own (casters and those whose buffers a shadow part shares): it draws whatever
// reaches its map, the camera's layers or not.
function pack(ctx) {
  if (campusPack || !ctx.shelf || !ctx.host?.still) return campusPack;
  const skip = new Set([...(ctx.ground?.blocks || []).map((b) => b.m), ...(ctx.buildings?.far || []).flat()]), far = new Set(), cast = ctx.host.shadow.casts;
  for (const L of ctx.landmarks.values()) if (L.meta?.far && L.group) L.group.traverse((o) => far.add(o));
  const meshes = [];
  for (const r of ctx.host.still) r.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !skip.has(o) && !far.has(o) && !cast(o) && !o.children.some(cast)) meshes.push(o); });
  campusPack = ctx.shelf.pack(meshes);
  return campusPack;
}

export function arrive(ctx, campus = ctx.camera.layers.mask) {
  const s = S;
  if (s?.state !== 'ready') throw new Error('airport: not ready');
  s.state = 'in';
  s.campus = campus;
  ctx.area = { key: 'airport', rect: RECT, heightAt: s.heightAt, mask: 1 << LAYER, campus, x0: RECT[0] - 20, z0: RECT[1] - 20, xMax: RECT[2] + 20, zMax: RECT[3] + 20,
    home: { x: -4547, z: 14811, yaw: 3 * Math.PI / 2 }, root: s.root, gates: s.gates };   // root: lifted to a concourse room's height while you look out of it (atl.js)   // home: before the station door (visit()), where a vehicle with broken numbers goes
  ctx.terrain.away = s.heightAt;
  if (!ctx.inside) ctx.camera.layers.mask = 1 << LAYER;
  for (const o of [...['sky', 'beams', 'rocket-bike'].map((n) => ctx.scene.getObjectByName(n)), ctx.layers.get('characters')]) o?.traverse((c) => c.layers.enable(LAYER));
  ctx.avatar.object?.traverse((o) => o.layers.enable(LAYER));
  s.root.visible = true;
  if (pack(ctx) && !s.packed) { ctx.shelf.want(campusPack, false); s.packed = true; }
  const name = 'exploring the airport', trike = ctx.scene.getObjectByName('traditions:trike')?.parent;
  const all = [...ctx.avatar.modes.keys(), ...FLEET.map((p) => `plane:${p.id}`)];
  s.act = { name, why: WHY, quit: "Leave the airport (MARTA to Five Points)", get allow() { return ctx.inside ? ['walk'] : all; } /* in its rooms on foot, as in a campus room */, enters: (k) => k === 'marta' || k === 'flying_club', stop: () => toFivePoints(ctx),
    reset: () => ctx.ui.toast(WHY), controls: noHome };   // (R in a car: not back to its garage on the campus)
  ctx.activity = s.act;
  club(ctx);
  s.overlay0 = ctx.mapOverlay;
  ctx.mapOverlay = s.overlay;
  s.upd = { name: 'airport', fn: (dt) => {
    if (ctx.inside && !s.root?.position.y) return;   // in a room the traffic waits, unless the ramp is lifted into a concourse's windows
    s.traffic?.update(dt);
    for (const n of MOVERS) ctx.layers.get(n)?.traverse(follow);   // (the aircraft's: a later chunk, there once one is picked)
    trike?.traverse(follow);
  } };
  ctx.host?.updaters.push(s.upd);
  ctx.emit('airport:in');
}

// What a refused key or pick says here (the activity's name is not shown at the airport): MARTA is the only way out.
const WHY = "You're at the airport. Take MARTA from Airport station to go anywhere else.";

// The marker to the hangar while some of the club's five aircraft are still to be had there (save `planes`, src/interiors/flying_club.js).
function club(ctx) {
  const got = ctx.save.get('planes', null)?.got?.length || 0;
  if (S?.state === 'in' && got < 5) ctx.markers.set('air:club', { x: -2979, z: 13470, label: 'Hangar · new item', color: '#B3A369', kind: 'pin' });
  else ctx.markers.delete('air:club');
}

export function leave(ctx) {
  const s = S;
  if (!s) return;
  S = null;
  s.dead = true;
  if (s.state === 'in') {
    if (!ctx.inside) ctx.camera.layers.mask = s.campus;
    ctx.terrain.away = null;
    if (ctx.activity === s.act) ctx.activity = ctx.interiors?.visit || null;   // on a train: the visit of the station is the activity again
    ctx.area = null;
    ctx.markers.delete('air:club');
    if (ctx.mapOverlay === s.overlay) ctx.mapOverlay = s.overlay0 || null;
    const u = ctx.host?.updaters, i = u ? u.indexOf(s.upd) : -1;
    if (i >= 0) u.splice(i, 1);
    ctx.emit('airport:out');
  }
  if (s.packed) { ctx.shelf.want(campusPack, true); s.packed = false; }
  if (s.state !== 'loading') free(ctx, s);   // (a load in progress frees itself at its next step)
}

function free(ctx, s) {
  if (s.freed) return;
  s.freed = true;
  if (s.packed && S !== s) { ctx.shelf.want(campusPack, true); s.packed = false; }
  try { s.traffic?.dispose(); } catch (e) { ctx.report('airport traffic', e); }
  for (const id of s.ids) ctx.collide.remove(id);
  if (!s.root) return;
  ctx.uncastShadow(s.root);
  ctx.scene.remove(s.root);
  const mats = new Set();
  s.root.traverse((o) => { o.geometry?.dispose(); if (o.material) mats.add(o.material); });
  for (const m of mats) m.dispose();
  for (const t of s.textures) t.dispose();
  s.root = null;
}

// Quitting the visit: out at Five Points (the way you came), which leaves the airport by the teleport.
function toFivePoints(ctx) {
  if (ctx.avatar.mode !== 'walk') ctx.avatar.setMode('walk');   // out of the vehicle first, as at a room's door
  const d = (ctx.anchors.martaDoors || DOORS).find((e) => e.stop === 'five_points'), A = ctx.avatar;
  const x = d.x + Math.sin(d.yaw) * 2.7, z = d.z - Math.cos(d.yaw) * 2.7;
  A.pos.set(x, ctx.collide.groundAt(x, z, (d.pos?.y ?? ctx.heightAt(x, z)) + 0.6), z); A.vel.set(0, 0, 0);
  A.yaw = A.camYaw = d.yaw;
  ctx.emit('teleport', { x, z });
}

function wire(ctx) {
  if (wired) return;
  wired = true;
  // Feet and wheels at the airport: its ground and colliders only (the campus' wrappers of groundAt would put the coarse edge of
  // the campus map under them). Wrapped once, for good: later wrappers keep it under theirs.
  const C = ctx.collide, chain = C.groundAt, bare = C.bare || chain;
  C.groundAt = (x, z, y = Infinity, up = 0.5) => (ctx.terrain.away && inRect(x, z) ? bare(x, z, y, up) : chain(x, z, y, up));
  ctx.on('marta:toward', (d) => { if (S && d?.stop !== 'airport') leave(ctx); });
  ctx.on('marta:shift', (d) => { if (S?.state === 'in' && d?.to && !inRect(d.to.x, d.to.z)) leave(ctx); });
  ctx.on('teleport', (d) => { if (S?.state === 'in' && !ctx.inside && d && !inRect(d.x, d.z)) leave(ctx); });   // (into a room: the airport waits)
  ctx.on('interiors:exit', () => { if (S && S.state !== 'in') leave(ctx); });   // got off before the train reached the airport
  ctx.on('planes:collect', () => club(ctx));
  // Back from the airport the picture holds until the campus is all on the graphics card again: a mesh still away has no arrays.
  const hold = ctx.holding;
  ctx.holding = () => hold() || !!(campusPack?.on && !campusPack.up);
  Object.assign(window.rb || {}, { air: () => S && { state: S.state, ms: S.ms, tris: S.tris, colliders: S.ids.length } });
}

// rb.airport(): load, then stand outside the station door as the exit at Airport would put you.
export async function visit(ctx) {
  if (ctx.inside) ctx.interiors.leave({ instant: true });
  if (S?.state === 'in') return S.ms;
  const campus = ctx.camera.layers.mask;
  ctx.camera.layers.mask = 1 << LAYER;   // (the campus may go to the shelf meanwhile: nothing of it is drawn)
  ctx.scene.getObjectByName('sky')?.layers.enable(LAYER);
  try { await load(ctx, { away: true }); } catch (e) { ctx.camera.layers.mask = campus; throw e; }
  arrive(ctx, campus);
  const [x0, z0, y0] = [-4535.2, 14811, 26.2], A = ctx.avatar, x = x0 - 2.7;
  A.pos.set(x, ctx.collide.groundAt(x, z0, y0 + 0.6), z0); A.vel.set(0, 0, 0);
  A.yaw = A.camYaw = 3 * Math.PI / 2; A.camPitch = -0.12;
  ctx.emit('teleport', { x, z: z0 });
  return S.ms;
}
