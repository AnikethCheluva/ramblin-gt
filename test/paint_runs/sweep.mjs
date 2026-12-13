// Draw calls of a round over the whole map (ICE, through icerun.sh), at High with both regions in, 1280x720:
//   KIND=ground|air|sites [STEP=250] [HEAD=12] PORT=5297 node test/paint_drive.mjs test/paint_runs/sweep.mjs
// A frozen busy round (ctx.paint.debug.freeze: every bot near, paint flying, the Overspray up) at every point of a grid and every
// heading, with the round's own camera (the rig as the mode sets it). ground: on foot (on the roof where the point is a roof), then
// watching and driving (scooter, truck) at the 40 worst points; air: the Hive's line through the point at 400 m, falling at 250 m,
// gliding at 100 m (500 m grid); sites: landing at every named site. Prints the worst views, with what they draw for the top 3.
import { BREAKDOWN } from './calls.mjs';
import { SITES } from '../../src/modules/paint_rules.js';
import { BOUNDS } from '../../src/modules/paint_spots.js';

export default async ({ open, sleep, log }) => {
  const KIND = process.env.KIND || 'ground', HEAD = +(process.env.HEAD || 12), STEP = +(process.env.STEP || (KIND === 'air' ? 500 : 250));
  const page = await open('play&q=high&hour=14&paintfast');
  log('regions', await page.ev('for (let i = 0; i < 300 && !(c.downtown && c.eastside); i++) await new Promise((r) => setTimeout(r, 100)); await c.downtown.load(); await c.eastside.load(); return [c.downtown.state, c.eastside.state]'));
  await page.ev('await c.paint.debug.load(); return 1');
  const all = [];
  const one = async (x, z, f) => {
    await page.ev(`if (!c.paint.game?.on) await c.paint.debug.load(); rb.tp(${x}, ${z}); c.paint.debug.freeze(${JSON.stringify({ x, z, ...f })}); rb.frames(4); return 1`);
    await sleep(900);
    const r = await page.ev(`const out = [];
      for (let k = 0; k < ${HEAD}; k++) { c.avatar.camYaw = k * ${(2 * Math.PI) / HEAD}; c.avatar.camPitch = ${f.mode === 'hive' || f.mode === 'fall' || f.mode === 'wing' ? -0.35 : -0.1}; rb.frames(1); const first = c.renderer.info.render.calls; rb.frames(11); const i = c.renderer.info.render; out.push([i.calls, i.triangles, first, c.paint.debug.leastK()]); }
      return { out, mode: c.avatar.mode, y: Math.round(c.avatar.pos.y), fov: Math.round(c.camera.fov), on: !!c.paint.game?.on }`);
    if (!r.on) log('round not on at', x, z, f.mode);
    r.out.forEach(([calls, tris, first, K], k) => all.push({ x, z, ...f, h: Math.round((k * 360) / HEAD), calls, tris, first, K: +K.toFixed(2), mode: r.mode, y: r.y, fov: r.fov }));
    return Math.max(...r.out.map((q) => q[0]));
  };
  const grid = [];
  for (let x = BOUNDS[0]; x <= BOUNDS[2]; x += STEP) for (let z = BOUNDS[1]; z <= BOUNDS[3]; z += STEP) grid.push([x, z]);
  const t0 = Date.now();
  if (KIND === 'ground') {
    const per = [];
    for (const [x, z] of grid) per.push([x, z, await one(x, z, { mode: 'foot' })]);
    per.sort((a, b) => b[2] - a[2]);
    for (const [x, z] of per.slice(0, 40)) for (const f of [{ mode: 'out' }, { mode: 'car' }, { mode: 'car', truck: true }]) await one(x, z, f);
  } else if (KIND === 'air') {
    for (const [x, z] of grid) for (const f of [{ mode: 'hive', yaw: Math.atan2(1200 - x, -(300 - z)) }, { mode: 'fall', h: 250 }, { mode: 'wing', h: 100 }]) await one(x, z, f);
  } else for (const s of SITES) for (let k = 0; k < 5; k++) { const a = k * 1.26, r = k ? s[3] * 0.6 : 0; await one(Math.round(s[1] + Math.cos(a) * r), Math.round(s[2] + Math.sin(a) * r), { mode: 'foot' }); }
  all.sort((a, b) => b.calls - a.calls || b.tris - a.tris);
  const over = all.filter((v) => v.calls > 264 || v.tris > 3.2e6);
  const firsts = [...all].sort((a, b) => b.first - a.first), Ks = all.filter((v) => v.K > 1);
  log(`${KIND}: ${all.length} views in ${Math.round((Date.now() - t0) / 1000)} s; over budget: ${over.length}; worst calls ${all[0].calls}, worst tris ${(Math.max(...all.map((v) => v.tris)) / 1e6).toFixed(2)}M`);
  log(`   the first frame after a turn of 30 deg: worst ${firsts[0].first}, over 264 in ${all.filter((v) => v.first > 264).length}; the small-thing limit raised (K > 1) in ${Ks.length} views, K at most ${Math.max(1, ...Ks.map((v) => v.K))}`);
  for (const v of all.slice(0, 15)) log('  ', v.calls, `${(v.tris / 1e6).toFixed(2)}M`, JSON.stringify({ x: v.x, z: v.z, h: v.h, mode: v.mode, y: v.y, fov: v.fov, truck: v.truck, first: v.first, K: v.K }));
  const byTris = [...all].sort((a, b) => b.tris - a.tris).slice(0, 5);
  for (const v of byTris) log('  tris', v.calls, `${(v.tris / 1e6).toFixed(2)}M`, JSON.stringify({ x: v.x, z: v.z, h: v.h, mode: v.mode, y: v.y }));
  // played turns: at the 10 views whose first frame after a 30 deg jump was worst, a whole turn at 4 deg a frame (a quick mouse),
  // every frame counted
  const seenAt = new Set(), turns = [];
  for (const v of firsts) {
    if (turns.length >= 10 || seenAt.has(`${v.x},${v.z},${v.mode}`)) continue;
    seenAt.add(`${v.x},${v.z},${v.mode}`);
    await page.ev(`if (!c.paint.game?.on) await c.paint.debug.load(); rb.tp(${v.x}, ${v.z}); c.paint.debug.freeze(${JSON.stringify({ x: v.x, z: v.z, mode: v.mode.replace('veh:pb_', '').replace('walk', 'foot').replace(/^(scoot|truck)$/, 'car'), truck: v.truck, h: v.mode === 'veh:pb_wing' ? 100 : 250, yaw: v.yaw })}); rb.frames(4); return 1`);
    await sleep(900);
    const m = await page.ev(`let m = 0, over = 0; c.avatar.camYaw = ${((v.h + 180) * Math.PI) / 180}; rb.frames(60);
      for (let k = 0; k < 90; k++) { c.avatar.camYaw += 4 * Math.PI / 180; rb.frames(1); const n = c.renderer.info.render.calls; m = Math.max(m, n); if (n > 264) over++; } return [m, over]`);
    turns.push([v.x, v.z, v.mode, ...m]);
  }
  log('   played turns (x, z, mode, most calls in a frame, frames over 264 of 90):', JSON.stringify(turns));
  for (const v of all.slice(0, 3)) {   // what the worst ones draw
    await page.ev(`rb.tp(${v.x}, ${v.z}); c.paint.debug.freeze(${JSON.stringify({ x: v.x, z: v.z, mode: v.mode.replace('veh:pb_', '').replace('walk', 'foot').replace(/^(scoot|truck)$/, 'car'), truck: v.truck, h: v.mode === 'veh:pb_wing' ? 100 : 250, yaw: v.yaw })}); rb.frames(4); return 1`);
    await sleep(700);
    const rows = await page.ev(`c.avatar.camYaw = ${(v.h * Math.PI) / 180}; rb.frames(3); ${BREAKDOWN}`);
    const top = new Map();
    for (const [k, n] of rows) { const g = k.split('/')[0].replace(/^landmark:.*/, 'landmarks'); top.set(g, (top.get(g) || 0) + n[0]); }
    log('   draws', v.calls, [...top].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
    log('   paint', rows.filter(([k]) => k.startsWith('paint')).map(([k, n]) => `${k} ${n[0]}`).join(', '));
  }
  log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED/.test(e)).slice(0, 8));
};
