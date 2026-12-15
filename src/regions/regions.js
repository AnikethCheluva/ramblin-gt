// The detailed regions (RECTS in rects.js): downtown and the east side. Loaded while you play, so nobody on campus waits for
// them or pays for them.
// - main.js starts this file after the first frame. A region's data (one .bin.gz) comes when somebody is within `walkIn`
//   metres of it; downtown's also in the background on a laptop.
// - It then runs the campus' own ground, buildings and trees modules once more on a context of its own (rctx: the
//   region's world, ctx.region set), a few milliseconds per frame. Nothing of it is seen or felt until all of it is
//   there: meshes wait in a hidden group and colliders in a queue.
// - swap(): from then on the region answers for RECT (heights, cover, colliders, trees), for good.
// - show(): which picture of RECT is drawn. Near: the region. Far: the one the campus run made (its `far` meshes).
// - The landmarks of a region (downtown.js, eastside.js) are built with it. Their code and data load with it, never at the start.
import downtown from './downtown.js';
import eastside from './eastside.js';
import { inside, regionOf } from './rects.js';
import { meetCampus } from './seam.js';
import { deckSteps } from './decks.js';
import { steps } from '../core/breathe.js';
import { loadRegion } from '../core/data.js';
import { shareMaterials, packSteps, freeCanvases, freeSteps } from '../core/share.js';

const REGIONS = [downtown, eastside];   // in the order of RECTS
const LOW = ['sculptures', 'scc', 'wreck_home', 'stingers'];   // nor are these low things of the campus: 15 draw calls for a few pixels
const DEEP = ['connector', 'student_apts'];   // nor are these, 2 km behind the houses, from a street of the east side (highway.js draws its lanes within 900 m),
const WIDE = ['dining', 'dining-food', 'gt_signs', 'signals', 'fifth_street_bridge', 'stamps_field', 'frat_row'];   // and these small things of the campus, 900 m and more away, from anywhere on the east side

// host: what main.js keeps to itself: { shadow, farSets, updaters, small }. Puts ctx[key] for every region:
// { state: 'idle' | 'loading' | 'ready' | 'failed', shown, load(), settle() }.
export function start(ctx, host) {
  ctx0 = ctx;
  const all = REGIONS.map((R, n) => (ctx[R.key] = region(ctx, host, R, n)));
  // One at a time: each takes BUDGET ms of every frame.
  let last = Promise.resolve(), merged = ctx.world;   // merged: the campus' world with the regions that are in
  for (const D of all) {
    let going = null;
    D.load = () => (going ??= last = last.then(D.build).then(() => { D.state = 'ready'; }, (e) => { D.state = 'failed'; ctx.report(D.key, e); }));
    D.merge = (f) => { merged = f(merged); ctx.emit('region', { world: merged, n: D.n, rect: D.rect }); };
  }
  host.updaters.push({ name: 'regions', fn: tick });
  let lowOn = true, eyeLow = false;   // lowOn: the LOW things are drawn
  let wide = true;   // the WIDE things are drawn
  const show = (keys, on) => { for (const k of keys) { const g = ctx.landmarks.get(k)?.group || ctx.layers.get(k); if (g) g.visible = on; } };
  const trailNE = ctx.landmarks.get('beltline_ne')?.group;
  ctx.lowEye = false;
  const tiles = ctx.ground.tiles.filter(({ box: b }) => !all.some((D) => inside(D.rect, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2)));   // the campus' own
  function tick(dt) {
    const p = ctx.camera.position;
    const low = p.y - ctx.heightAt(p.x, p.z) < (eyeLow ? 18 : 14);   // in a street, not on a roof or in the air
    eyeLow = low;
    for (const D of all) D.tick(dt, p, low);
    if (trailNE) trailNE.visible = Math.hypot(p.x - 2700, p.z + 700) < 2500;   // the Northeast Trail: 4 m wide
    // In a street of the east side the campus and the city behind the houses rest, but for the towers (main.js, cells.js).
    const D = all.find((q) => q.shown && q.low && inside(q.rect, p.x, p.z)), was = ctx.lowEye;
    ctx.lowEye = !!D && low; ctx.least = !D ? (ctx.downtown.shown ? 0.004 : 0.0025) :   // (downtown's streets have the most to draw)
       p.y > 200 ? 0.014 : 0.0095;
    if (ctx.lowEye !== was) show(DEEP, !ctx.lowEye);
    if (!!D === wide) show(WIDE, (wide = !D));
    const streets = Math.min(...all.map((D) => (D.shown ? D.streets : Infinity))), lows = streets === Infinity || (p.z < ctx.world.core[3] + 450 && p.x < ctx.world.core[2] + 450);
    if (lows !== lowOn) show(LOW, (lowOn = lows));
    // From a region the campus' far streets are the paint on the ground: their ribbons, a million triangles, rest. A phone
    // draws none that are further off anywhere, and has them on the graphics card only where they can soon be near.
    for (const b of ctx.ground.blocks) place(b, p, Math.min(streets, reach()));
    for (const t of tiles) place(t, p, ctx.lowEye ? 900 : Infinity);
  }
}

// Runs f in a task of its own after the frame is drawn (from a rAF callback): the build's share does not lengthen the frame.
// Phones only: on a computer it gave a region load one or two more frames over 50 ms.
const after = (f) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); f(); }; c.port2.postMessage(0); };
// Phones (core/shelf.js): how far street blocks are drawn.
const reach = () => (!ctx0.lean ? Infinity : ctx0.quality.trees === 'simple' ? 350 : 600);
let ctx0 = null;
// Shows a street block within d; on a phone it is on the graphics card from a little further. False while it is on its way.
function place({ m, pack, box: b }, p, d, on = true) {
  const l = Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[2]), Math.max(b[1] - p.z, 0, p.z - b[3]));
  const up = !pack || ctx0.shelf.want(pack, on && l < d + (pack.on ? 200 : 130));
  m.visible = up && l < d;
  return up || l >= d;
}

function region(ctx, { shadow, farSets, updaters, small }, R, n) {
  const { THREE, scene, renderer, camera, collide } = ctx, RECT = R.rect, inRect = (x, z) => inside(RECT, x, z);
  const D = { key: R.key, n, rect: RECT, low: R.low, streets: R.streets, state: 'idle', shown: false, build, tick, settle, stats: {} };
  const group = new THREE.Group(), nearSet = { on: false }, replaced = [];
  group.name = R.key; group.visible = false;

  // ---------------------------------------------------------------- small steps
  const BUDGET = ctx.lean ? 5 : 10;   // ms of building per frame
  let t0 = performance.now(), hurry = false, share = BUDGET;   // share: ms now; a quarter of long frames, or a slow machine would never finish
  const due = () => performance.now() - t0 > (hurry ? 40 : share);
  const rest = () => new Promise((r) => {   // the next frame; a hidden tab has none
    const go = () => { const t = performance.now(); share = Math.min(20, Math.max(BUDGET, (t - t0) / 4)); t0 = t; r(); };   // (never more: one long frame would make the next long too)
    const id = setTimeout(() => { cancelAnimationFrame(f); go(); }, hurry ? 0 : 200), f = requestAnimationFrame(() => { clearTimeout(id); if (ctx.lean) after(go); else go(); });
  });

  // ---------------------------------------------------------------- loading
  async function build() {
    D.state = 'loading';
    t0 = performance.now();
    const s0 = performance.now(), mark = (k) => { D.stats[k] = Math.round(performance.now() - s0); };
    const mods = R.landmarks.map((L) => L.load().then((mod) => ({ key: L.key, mod }), (e) => { ctx.report(`landmark ${L.key} import`, e); return null; }));
    // The same module objects main.js loaded: no second download.
    const [world, ground, buildings, trees, first, ...lms] = await Promise.all([
      loadRegion('./' + R.file, ctx.terrain, (d, T) => steps(deckSteps(d, T, ctx.ground.decks), due, rest), rest, due), import('../modules/ground.js'), import('../modules/buildings.js'), ctx.trees, R.first?.(), ...mods]);
    mark('decoded');
    await rest();
    const W = ctx.world;
    // Points between downtown's seam and the core's south edge are in the campus pack alone.
    const ours = (x, z) => inRect(x, z) && z <= W.core[3] && x <= W.core[2];
    for (const k of ['stops', 'busStops', 'props', 'pois']) world[k] = world[k].concat(W[k].filter((p) => ours(p.x, p.z)));
    const t = Array.from(world.trees);
    for (let i = 0; i < W.trees.length; i += 2) if (ours(W.trees[i], W.trees[i + 1])) t.push(W.trees[i], W.trees[i + 1]);
    world.trees = t;
    // A road across downtown's seam keeps the campus pack's finer line between its ends, or its paint jumps sideways there.
    const fine = new Map(W.roads.map((r) => [r.id, r.pts]));
    if (R.urban) for (const r of world.roads) {
      const a = fine.get(r.id), b = r.pts, n = b.length - 2, zs = b.filter((_, i) => i & 1);
      if (!a || a.length <= b.length || Math.min(...zs) >= RECT[1] || Math.max(...zs) <= RECT[1]) continue;
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1 && Math.hypot(a[a.length - 2] - b[n], a[a.length - 1] - b[n + 1]) < 1) r.pts = a.slice();
    }

    // The east side's outer neighbours are outer_roads.js' strips: seam.js.
    const { roads, over } = R.urban ? world : meetCampus(world.roads, W.roads, RECT);
    world.roads = roads;

    const landmarks = lms.filter(Boolean);
    for (const { mod } of landmarks) for (const id of mod.meta?.osmIds || []) { ctx.suppress.add(id); if (mod.meta.keepNames) ctx.named.add(id); if (mod.meta.minor) ctx.minorIds.add(id); }
    for (const b of world.buildings) if (b.of && ctx.suppress.has(b.of)) ctx.suppress.add(b.id);

    // Colliders wait for the swap, in order.
    const queue = [], later = (f) => (...a) => { queue.push([f, a]); };
    const rctx = Object.assign(Object.create(ctx), {
      world, due, rest, terrain: world.terrain, heightAt: world.terrain.heightAt,   // (the tops of the decks; ctx.region.decks.low: the earth)
      region: { n, key: R.key, rect: RECT, urban: R.urban, ground: ctx.ground, buildings: ctx.buildings, decks: world.decks,
        // ground.js calls it when the streets have shaped the 5 m grid (T.H): a landmark may then lower it under what it digs out, well inside RECT (the decks read the same grid)
        async grade() { for (const { mod } of landmarks) if (mod.gradeSteps || mod.grade) { if (mod.gradeSteps) await steps(mod.gradeSteps(ctx.terrain), due, rest); else mod.grade(ctx.terrain); await rest(); } } },   // gradeSteps: grade as a generator (breathe.js)
      collide: Object.assign(Object.create(collide), { addPolygon: later('addPolygon'), addCircle: later('addCircle'), addBox: later('addBox'), remove: later('remove') }),
      addLayer(name, o) { o.name ||= name; group.add(o); return o; },
    });
    scene.add(group);

    const own = world.buildings.filter((b) => inRect(b.cx, b.cz));
    for (const b of own) {   // as main.js does for the campus
      if (ctx.suppress.has(b.id) || (b.part && b.of)) continue;
      rctx.collide.addPolygon(b.ring, { holes: b.holes, top: b.top, bottom: b.type === 'roof' ? b.top - 0.8 : b.mh > 0.5 ? b.bottom : b.y0 - 3, id: b.id });
    }
    // Every module starts in a frame of its own (a bare rest()): its first step, often its longest (buildings 26 ms, the BeltLine
    // 40 ms on ICE), does not come on top of the end of the one before.
    await ground.init(rctx); mark('ground');
    await rest();
    const bctx = Object.assign(Object.create(rctx), { world: { ...world, buildings: own } });
    await buildings.init(bctx);
    rctx.buildings = bctx.buildings;
    mark('buildings');
    await first?.build(rctx);
    for (const { key, mod } of landmarks) {
      await rest();
      try {
        const g = await mod.build(rctx);
        if (g) { g.name ||= `landmark:${key}`; group.add(g); freeCanvases(renderer, [g], ctx.lean, false); }
        ctx.landmarks.set(key, { meta: mod.meta, group: g || null, update: mod.update || null });
        if (mod.update) updaters.push({ name: `landmark:${key}`, fn: (dt, c) => { if (D.shown) mod.update(dt, c); } });
        replaced.push(...(mod.meta?.replaces || []));
      } catch (e) { ctx.report(`landmark ${key}`, e); }
    }
    const groups = landmarks.map((L) => ctx.landmarks.get(L.key)?.group).filter(Boolean), mats = [];
    for (const g of groups) g.traverse((o) => { if (o.isMesh) mats.push(o.material); });
    shareMaterials(mats);
    await rest();
    await steps(rctx.ground.paving(groups), due, rest);
    await rest();
    const plant = await trees.extend(rctx); mark('trees');
    if (due()) await rest();

    // ---------------------------------------------------------------- shadows and the graphics card, piece by piece
    // The programs start a few meshes at a time and are ready together. (The game has no three.js lights or fog, so an empty
    // scene gives the same programs, and three does not look through the whole scene for lights each time.)
    // A mesh that made a new program waits for the next frame: the graphics card links it in the frame that asks, and the
    // east side's programs asked for together were a 67 ms frame (ICE).
    const compiling = [], none = new THREE.Scene(), made = () => renderer.info.programs.length;
    for (const g of groups) for (const o of g.children) { const had = made(); compiling.push(renderer.compileAsync(o, camera, none)); if (made() > had || due()) await rest(); }
    await Promise.all(compiling);
    await steps(packSteps(group, ctx.lean), due, rest);
    freeCanvases(renderer, [group], ctx.lean);
    group.updateMatrixWorld(true);
    for (const _ of shadow.baking([group], nearSet)) if (due()) await rest();
    mark('shadows');
    const meshes = [];
    await rest();
    group.traverse((o) => { if (o.isMesh) meshes.push(o); });
    await steps(freeSteps([group], ctx.shelf), due, rest);
    for (const o of meshes) { upload(o); if (due()) await rest(); }
    streets = rctx.ground.blocks;   // phones: what goes and comes with the region; its street blocks go each by itself
    const apart = new Set(streets.map((b) => b.m));
    pack = ctx.shelf?.pack(meshes.filter((o) => !/:tile:/.test(o.name) && !apart.has(o)));   // (a tile changes its geometry)
    mark('uploaded');

    // ---------------------------------------------------------------- swap
    const gone = new Set(W.buildings.filter((b) => inRect(b.cx, b.cz)).map((b) => b.id));
    const decks = new Set(ctx.ground.farIds(n)), ids = new Set();
    collide.forEach((p) => { const m = /^ground:\w+:([^:]+)/.exec(p.id); if (gone.has(p.id) || (m && decks.has(m[1]))) ids.add(p.id); });
    for (const key of replaced) for (const id of ctx.landmarks.get(key)?.colliders || []) ids.add(id);
    await rest();
    // For whoever stands in RECT, out and in in one go: nobody falls through a bridge. (A phone there: 0.36 s at CPU x4.)
    // Whoever comes into RECT between two slices gets the rest in one go.
    const here = () => inRect(ctx.avatar.pos.x, ctx.avatar.pos.z);
    let there = here();
    for (const id of ids) { collide.remove(id); if (!there && due()) { await rest(); there = here(); } }
    for (const [f, a] of queue) { collide[f](...a); if (!there && due()) { await rest(); there = here(); } }
    queue.length = 0;
    D.ground = rctx.ground;
    ctx.ground.join(n, rctx.ground);
    ctx.buildings.join(n, rctx.buildings);
    R.joined?.(ctx, rctx.ground);   // in the same frame as the joins: downtown's MARTA houses never stand at the old ground's height
    if (there && !ctx.inside) {   // whoever stands on the old ground stands on the new one now, not under it
      const p = ctx.avatar.pos, y = world.decks?.on(p.x, p.z) ? world.decks.over(p.x, p.z) : rctx.ground.surfaceAt(p.x, p.z);
      if (y > p.y + 0.3 && y < p.y + 25) { p.y = y + 0.05; ctx.emit('teleport', { x: p.x, z: p.z }); }
    }
    await rest();   // (the colliders are all in: their lists' trim and the trees may come a frame later, each in a frame of its own)
    collide.trim();
    await rest();
    await plant();
    if (due()) await rest();
    group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && o.layers.mask & 1) small.push(o); });
    rctx.ground.waterWall();
    mark('swapped');
    await rest();   // what listens to 'region' starts at the start of a frame
    // The map: everything there is outside RECT, then the region's.
    const outside = (r) => !inRect(r[0], r[1]) || !inRect(r[r.length - 2], r[r.length - 1]);
    D.merge((W) => ({ ...W,
      roads: W.roads.filter((r) => outside(r.pts)).map((r) => over?.get(r.id) || r).concat(world.roads.filter((r) => !outside(r.pts))),
      areas: W.areas.filter((a) => outside(a.ring)).concat(world.areas.filter((a) => !outside(a.ring))),
      buildings: W.buildings.filter((b) => !gone.has(b.id)).concat(own),
      pois: W.pois.filter((p) => !inRect(p.x, p.z)).concat(world.pois.filter((p) => inRect(p.x, p.z))),
    }));
    mark('done');
  }

  // Draws one mesh outside the picture: its buffers go to the graphics card now, not all together in the first frame
  // that shows them.
  function upload(o) {
    if (ctx.holding?.()) return;   // (main.js holds the picture: a draw on the canvas would show a black one; it comes with the first frame)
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
    farSets[n].on = !on;
    ctx.ground.showFar(n, !on);
    farOn = null;
    for (const key of replaced) { const g = ctx.landmarks.get(key)?.group; if (g) g.visible = !on; }
  }
  const lazy = ctx.isTouch || ctx.quality.name === 'low' || navigator.connection?.saveData;
  let wait = R.after ?? Infinity;
  // Its far picture also rests for somebody in a street of the campus, 1.4 km off or more: houses behind houses.
  let farOn = true;
  // (from the air 2.8 km, its trail 1.8 km)
  const decks = ctx.ground.far[n].filter((m) => R.low && m.name === 'ground:decks'), trail = R.low && ctx.landmarks.get('beltline')?.group;
  let was = 0;
  // Phones (core/shelf.js). pack: the region's meshes but for its street blocks, which go each by itself; away: seconds it has not been needed
  // (100 m past walkIn and more). old: the campus' far picture of it, which it hides while shown. Heights and colliders stay.
  let pack = null, streets = [], away = 0;
  const still = (o) => { const l = []; o?.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && !m.userData.keep && !/:tile:|^ground:outer$/.test(m.name)) l.push(m); }); return l; };   // (the outer ground's pieces share their vertices with the one always drawn)
  const old = ctx.shelf?.pack([...ctx.ground.far[n], ...ctx.buildings.far[n], ...[...ctx.landmarks.values()].filter((L) => L.meta?.far && Math.max(0, regionOf(...(L.meta.anchor || [0, 0]))) === n).map((L) => L.group)].flatMap(still));
  function tick(dt, p, low) {
    const d = Math.hypot(Math.max(RECT[0] - p.x, 0, p.x - RECT[2]), Math.max(RECT[1] - p.z, 0, p.z - RECT[3]));
    // A low one comes sooner for a fast flyer, by 8 s of his way, and for an eye up in the air, who would see it change.
    const v = dt > 0 ? (was - d) / dt : 0, air = R.low ? Math.max(0, Math.min(300, p.y - ctx.heightAt(p.x, p.z))) : 0;
    was = d;
    const come = R.walkIn + (R.low && v > 0 && v < 200 ? Math.min(900, v * 8) : 0) + air;
    if (D.state === 'idle') { wait -= dt; if (d < come || (!lazy && wait < 0)) D.load(); }
    if (D.state === 'ready') {
      if (d < come) away = 0; else if (d > come + 100) away += dt;
      let up = !pack || ctx.shelf.want(pack, away < 8 || D.shown);
      for (const b of streets) up = place(b, p, Math.min(reach(), R.low && ctx.lowEye ? 630 : Infinity), away < 8) && up;
      const near = d < (D.shown ? R.far : R.near) + air;
      if (D.shown ? !near && (!old || ctx.shelf.want(old, true)) : near && up) show(!D.shown);
      if (old) ctx.shelf.want(old, !D.shown || d > R.far - 200);
    }
    const far = !D.shown && !(R.low && d > (low ? 1400 : 2800));
    if (far !== farOn) { farOn = far; for (const m of ctx.buildings.far[n]) m.visible = far; }
    for (const m of decks) m.visible = !D.shown && d < 1400;
    if (trail) trail.visible = !D.shown && d < 1800;
  }

  // For tests and pictures: all of it, now.
  async function settle() { hurry = true; await D.load(); hurry = false; away = 0; tick(0, camera.position); await ctx.shelf?.settle(); tick(0, camera.position); }
  return D;
}
