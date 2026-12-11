// Downtown: the second detailed region (RECT in downtown.data.js), south of the campus. Loaded while you play, so nobody
// on campus waits for it or pays for it.
// - main.js starts this file after the first frame. The data (one .bin.gz) comes in the background on a laptop, and on
//   phones and Low only once you are within WALK_IN metres.
// - It then runs the campus' own ground, buildings and trees modules a second time on a context of its own (rctx: the
//   region's world, ctx.region set), a few milliseconds per frame. Nothing of it is seen or felt until all of it is
//   there: meshes wait in a hidden group and colliders in a queue.
// - swap(): from then on the region answers for RECT (heights, cover, colliders, trees), for good.
// - show(): which picture of RECT is drawn. Near: the region. Far: the one the campus run made (its `far` meshes).
// - LANDMARKS below are built with it. Their code and data load with the region, never at the start.
import { FILE, RECT } from './downtown.data.js';
import { makeDecks } from './decks.js';
import { loadRegion } from '../core/data.js';
import { shareMaterials, packGeometry, freeCanvases } from '../core/share.js';

// Same contract as src/landmarks/index.js: the module exports meta { osmIds, replaces } and build(ctx), update(dt, ctx)?.
// ctx is the region's: ctx.world holds downtown's data, ctx.ground its streets; everything else is shared.
// meta.replaces: keys of src/landmarks/ this one takes the place of. Those need meta.far = true.
export const LANDMARKS = [
  { key: 'dt_stadium', load: () => import('../downtown/stadium.js') },
  { key: 'dt_arena_district', load: () => import('../downtown/arena_district.js') },
  { key: 'dt_congress_center', load: () => import('../downtown/congress_center.js') },
  { key: 'dt_olympic_park', load: () => import('../downtown/olympic_park.js') },
  { key: 'dt_georgia_aquarium', load: () => import('../downtown/georgia_aquarium.js') },
  { key: 'dt_pemberton_place', load: () => import('../downtown/pemberton_place.js') },
  { key: 'dt_civil_rights_center', load: () => import('../downtown/civil_rights_center.js') },
  { key: 'dt_towers', load: () => import('../downtown/towers.js') },
  { key: 'dt_streetcar', load: () => import('../downtown/streetcar.js') },
];

const NEAR = 420, FAR = 520;   // metres from RECT: shown inside, put away outside
const STREETS = 500;           // from downtown, campus street blocks further off than this are not drawn
const LOW = ['sculptures', 'scc', 'wreck_home', 'stingers'];   // nor are these low things of the campus: 15 draw calls for a few pixels
const WALK_IN = 750;           // phones: the download starts here
const BUDGET = 5;              // ms of building per frame

const STATIONS = [   // [box x0 z0 x1 z1, the door x z, towards the street]
  [20, 1968, 80, 2030, 54.1, 1998, -1.5, -1.5], [-158, 2022, -122, 2060, -140, 2041.1, -2, 0],   // SEC District, by the arena and by the stadium
];

export const inRect = (x, z) => x > RECT[0] && x < RECT[2] && z > RECT[1] && z < RECT[3];
export const distance = (x, z) => Math.hypot(Math.max(RECT[0] - x, 0, x - RECT[2]), Math.max(RECT[1] - z, 0, z - RECT[3]));

// host: what main.js keeps to itself: { shadow, farSet, updaters, small }. Returns ctx.downtown:
// { state: 'idle' | 'loading' | 'ready' | 'failed', shown, load(), settle() }.
export function start(ctx, { shadow, farSet, updaters, small }) {
  const { THREE, scene, renderer, camera, collide } = ctx;
  const D = { state: 'idle', shown: false, load, settle, stats: {} };
  const group = new THREE.Group(), nearSet = { on: false }, replaced = [];
  group.name = 'downtown'; group.visible = false;

  // ---------------------------------------------------------------- small steps
  let t0 = performance.now(), hurry = false, share = BUDGET;   // share: ms now; a quarter of long frames, or a slow machine would never finish
  const due = () => performance.now() - t0 > (hurry ? 40 : share);
  const rest = () => new Promise((r) => {   // the next frame; a hidden tab has none
    const go = () => { const t = performance.now(); share = Math.max(BUDGET, (t - t0) / 4); t0 = t; r(); };
    const id = setTimeout(() => { cancelAnimationFrame(f); go(); }, hurry ? 0 : 200), f = requestAnimationFrame(() => { clearTimeout(id); go(); });
  });

  // ---------------------------------------------------------------- loading
  let going = null;
  function load() {
    return (going ??= build().then(() => { D.state = 'ready'; }, (e) => { D.state = 'failed'; ctx.report('downtown', e); }));
  }
  async function build() {
    D.state = 'loading';
    const s0 = performance.now(), mark = (k) => { D.stats[k] = Math.round(performance.now() - s0); };
    const mods = LANDMARKS.map((L) => L.load().then((mod) => ({ key: L.key, mod }), (e) => { ctx.report(`landmark ${L.key} import`, e); return null; }));
    // The same module objects main.js loaded: no second download.
    const [world, ground, buildings, trees, south, ...lms] = await Promise.all([
      loadRegion('./' + FILE, ctx.terrain, makeDecks, rest), import('../modules/ground.js'), import('../modules/buildings.js'), ctx.trees, import('./south.js'), ...mods]);
    mark('decoded');
    await rest();
    const W = ctx.world;
    // Points between the seam and the core's south edge are in the campus pack alone.
    for (const k of ['stops', 'busStops', 'props', 'pois']) world[k] = world[k].concat(W[k].filter((p) => inRect(p.x, p.z) && p.z <= W.core[3]));
    const t = Array.from(world.trees);
    for (let i = 0; i < W.trees.length; i += 2) if (inRect(W.trees[i], W.trees[i + 1]) && W.trees[i + 1] <= W.core[3]) t.push(W.trees[i], W.trees[i + 1]);
    world.trees = t;
    // A road across the seam keeps the campus pack's finer line between its ends, or its paint jumps sideways there.
    const ours = new Map(W.roads.map((r) => [r.id, r.pts]));
    for (const r of world.roads) {
      const a = ours.get(r.id), b = r.pts, n = b.length - 2, zs = b.filter((_, i) => i & 1);
      if (!a || a.length <= b.length || Math.min(...zs) >= RECT[1] || Math.max(...zs) <= RECT[1]) continue;
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1 && Math.hypot(a[a.length - 2] - b[n], a[a.length - 1] - b[n + 1]) < 1) r.pts = a.slice();
    }

    const landmarks = lms.filter(Boolean);
    for (const { mod } of landmarks) for (const id of mod.meta?.osmIds || []) { ctx.suppress.add(id); if (mod.meta.keepNames) ctx.named.add(id); if (mod.meta.minor) ctx.minorIds.add(id); }
    for (const b of world.buildings) if (b.of && ctx.suppress.has(b.of)) ctx.suppress.add(b.id);

    // Colliders wait for the swap, in order.
    const queue = [], later = (f) => (...a) => { queue.push([f, a]); };
    const rctx = Object.assign(Object.create(ctx), {
      world, due, rest, terrain: world.terrain, heightAt: world.terrain.heightAt,   // (the tops of the decks; ctx.region.decks.low: the earth)
      region: { ground: ctx.ground, buildings: ctx.buildings, decks: world.decks },
      collide: Object.assign(Object.create(collide), { addPolygon: later('addPolygon'), addCircle: later('addCircle'), addBox: later('addBox'), remove: later('remove') }),
      addLayer(name, o) { o.name ||= name; group.add(o); return o; },
    });
    scene.add(group);

    const inside = world.buildings.filter((b) => inRect(b.cx, b.cz));
    for (const b of inside) {   // as main.js does for the campus
      if (ctx.suppress.has(b.id) || (b.part && b.of)) continue;
      rctx.collide.addPolygon(b.ring, { holes: b.holes, top: b.top, bottom: b.type === 'roof' ? b.top - 0.8 : b.mh > 0.5 ? b.bottom : b.y0 - 3, id: b.id });
    }
    await ground.init(rctx); mark('ground');
    const bctx = Object.assign(Object.create(rctx), { world: { ...world, buildings: inside } });
    await buildings.init(bctx);
    rctx.buildings = bctx.buildings;
    mark('buildings');
    await south.build(rctx);
    for (const { key, mod } of landmarks) {
      if (due()) await rest();
      try {
        const g = await mod.build(rctx);
        if (g) { g.name ||= `landmark:${key}`; group.add(g); }
        ctx.landmarks.set(key, { meta: mod.meta, group: g || null, update: mod.update || null });
        if (mod.update) updaters.push({ name: `landmark:${key}`, fn: (dt, c) => { if (D.shown) mod.update(dt, c); } });
        replaced.push(...(mod.meta?.replaces || []));
      } catch (e) { ctx.report(`landmark ${key}`, e); }
    }
    const groups = landmarks.map((L) => ctx.landmarks.get(L.key)?.group).filter(Boolean), mats = [];
    for (const g of groups) g.traverse((o) => { if (o.isMesh) mats.push(o.material); });
    shareMaterials(mats);
    rctx.ground.pave(groups);
    const plant = await trees.extend(rctx); mark('trees');

    // ---------------------------------------------------------------- shadows and the graphics card, piece by piece
    await Promise.all(groups.map((g) => renderer.compileAsync(g, camera, scene)));
    groups.forEach(packGeometry);
    group.updateMatrixWorld(true);
    for (const _ of shadow.baking([group], nearSet)) if (due()) await rest();
    mark('shadows');
    const meshes = [];
    await rest();
    group.traverse((o) => { if (o.isMesh) meshes.push(o); });
    for (const o of meshes) { upload(o); if (due()) await rest(); }
    freeCanvases(renderer, groups);
    mark('uploaded');

    // ---------------------------------------------------------------- swap
    const gone = new Set(W.buildings.filter((b) => inRect(b.cx, b.cz)).map((b) => b.id));
    const decks = new Set(ctx.ground.farDecks), ids = new Set();
    collide.forEach((p) => { const m = /^ground:\w+:([^:]+)/.exec(p.id); if (gone.has(p.id) || (m && decks.has(m[1]))) ids.add(p.id); });
    for (const key of replaced) for (const id of ctx.landmarks.get(key)?.colliders || []) ids.add(id);
    for (const id of ids) collide.remove(id);
    const there = inRect(ctx.avatar.pos.x, ctx.avatar.pos.z);   // then in one go: nobody falls through a bridge
    for (const [f, a] of queue) { collide[f](...a); if (!there && due()) await rest(); }
    queue.length = 0;
    ctx.ground.join(rctx.ground);
    ctx.buildings.join(rctx.buildings);
    if (there && !ctx.inside) {   // whoever stands on the old ground stands on the new one now, not under it
      const p = ctx.avatar.pos, y = world.decks.on(p.x, p.z) ? world.decks.over(p.x, p.z) : rctx.ground.surfaceAt(p.x, p.z);
      if (y > p.y + 0.3 && y < p.y + 25) { p.y = y + 0.05; ctx.emit('teleport', { x: p.x, z: p.z }); }
    }
    liftStations(rctx.ground.surfaceAt);
    await plant();
    group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && o.layers.mask & 1) small.push(o); });
    rctx.ground.waterWall();
    mark('swapped');
    // The map: everything the campus pack has outside RECT, then the region's.
    const outside = (r) => !inRect(r[0], r[1]) || !inRect(r[r.length - 2], r[r.length - 1]);
    ctx.emit('region', { world: { ...W,
      roads: W.roads.filter((r) => outside(r.pts)).concat(world.roads.filter((r) => !outside(r.pts))),
      areas: W.areas.filter((a) => outside(a.ring)).concat(world.areas.filter((a) => !outside(a.ring))),
      buildings: W.buildings.filter((b) => !gone.has(b.id)).concat(inside),
      pois: W.pois.filter((p) => !inRect(p.x, p.z)).concat(world.pois.filter((p) => inRect(p.x, p.z))),
    } });
    mark('done');
  }

  // MARTA's street houses (src/landmarks/marta.js) were built on the first run's ground. Where the surveyed street lies
  // higher, the house, its colliders and its door go up with it. Each: what belongs to the house, and the point in front of
  // its door. (When marta.js asks for this surface itself, this finds nothing to lift.)
  function liftStations(surfaceAt) {
    const mesh = [];
    ctx.landmarks.get('marta')?.group?.traverse((o) => { if (o.isMesh && o.geometry.attributes.position.array.length) mesh.push(o); });
    for (const [x0, z0, x1, z1, x, z, fx, fz] of STATIONS) {
      const d = ctx.anchors.martaDoors?.find((q) => q.x === x && q.z === z), dy = d ? surfaceAt(x + fx, z + fz) - d.pos.y : 0;
      if (!(dy > 0.6)) continue;
      d.y = d.pos.y += dy;
      for (const { geometry: g } of mesh) {
        const a = g.attributes.position;
        for (let i = 0; i < a.count; i++) { const X = a.getX(i), Z = a.getZ(i); if (X > x0 && X < x1 && Z > z0 && Z < z1) a.setY(i, a.getY(i) + dy); }
        a.needsUpdate = true;
        g.computeBoundingSphere(); g.computeBoundingBox();
      }
      collide.forEach((p) => { const X = (p.minx + p.maxx) / 2, Z = (p.minz + p.maxz) / 2; if (p.id === 'marta' && X > x0 && X < x1 && Z > z0 && Z < z1) { p.top += dy; p.bottom += dy; } });
    }
  }

  // Draws one mesh outside the picture: its buffers go to the graphics card now, not all together in the first frame
  // that shows them.
  function upload(o) {
    const cull = o.frustumCulled, vis = o.visible;
    o.frustumCulled = false; o.visible = true;
    renderer.setScissor(-2, -2, 1, 1); renderer.setScissorTest(true);
    renderer.render(o, camera);
    renderer.setScissorTest(false);
    o.frustumCulled = cull; o.visible = vis;
  }

  // ---------------------------------------------------------------- near or far
  function show(on) {
    D.shown = on;
    group.visible = nearSet.on = on;
    farSet.on = !on;
    ctx.ground.showFar(!on);
    for (const m of ctx.buildings.far) m.visible = !on;
    for (const key of replaced) { const g = ctx.landmarks.get(key)?.group; if (g) g.visible = !on; }
  }
  const lazy = ctx.isTouch || ctx.quality.name === 'low' || navigator.connection?.saveData;
  updaters.push({ name: 'downtown', fn: tick });
  let wait = 2, lowOn = true;   // seconds of play before a laptop starts on it; the LOW things are drawn
  function tick(dt) {
    const p = camera.position, d = distance(p.x, p.z);
    if (D.state === 'idle') { wait -= dt; if (d < WALK_IN || (!lazy && wait < 0)) load(); }
    if (D.state !== 'ready') return;
    if (D.shown !== d < (D.shown ? FAR : NEAR)) show(!D.shown);
    const low = !D.shown || p.z < ctx.world.core[3] + 450;
    if (low !== lowOn) { lowOn = low; for (const k of LOW) { const g = ctx.landmarks.get(k)?.group || ctx.layers.get(k); if (g) g.visible = low; } }
    // From downtown the campus' far streets are the paint on the ground: their ribbons, a million triangles, rest.
    for (const { m, box: b } of ctx.ground.blocks) m.visible = !D.shown || Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[2]), Math.max(b[1] - p.z, 0, p.z - b[3])) < STREETS;
  }

  // For tests and pictures: all of it, now.
  async function settle() { hurry = true; await load(); hurry = false; tick(0); }
  return D;
}
