// Can a vehicle (and its camera) get into a drawn building? (ICE): PORT=5297 [KIND=car|truck] node test/paint_drive.mjs test/paint_runs/ramprobe.mjs
// The buildings of the map data that a landmark model stands in for (main.js gives them no collider of their own; the landmark
// has to). For the biggest ones: a frozen round, me on a scooter (or in a truck) 25 m out, facing the middle, throttle down 5 s.
// How far in did I get, and was the camera in the footprint? Pictures of the first few that let me in.
export default async ({ open, sleep, shot, log }) => {
  const KIND = process.env.KIND || 'car', N = +(process.env.N || 40);
  const page = await open('play&q=high&hour=14&paintfast');
  log('regions', await page.ev('for (let i = 0; i < 300 && !(c.downtown && c.eastside); i++) await new Promise((r) => setTimeout(r, 100)); await c.downtown.load(); await c.eastside.load(); return [c.downtown.state, c.eastside.state]'));
  await page.ev('await c.paint.debug.load(); return 1');
  const list = await page.ev(`window.__in = (r, x, z) => { let k = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) k = !k; return k; };
    const out = [];
    for (const b of c.world.buildings) {
      if (!b.ring || b.h < 4 || !c.suppress.has(b.id) || (b.part && b.of)) continue;
      let x = 0, z = 0; const n = b.ring.length / 2; for (let i = 0; i < b.ring.length; i += 2) { x += b.ring[i] / n; z += b.ring[i + 1] / n; }
      if (!window.__in(b.ring, x, z)) continue;
      let r = 0; for (let i = 0; i < b.ring.length; i += 2) r = Math.max(r, Math.hypot(b.ring[i] - x, b.ring[i + 1] - z));
      out.push({ id: b.id, name: b.name || '', x: Math.round(x), z: Math.round(z), r: Math.round(r), h: Math.round(b.h), area: Math.round(b.area || r * r) });
    }
    out.sort((p, q) => q.area - p.area); return out.slice(0, ${N})`);
  log('landmark-held footprints tried', list.length);
  const bad = [];
  let pics = 0;
  for (const b of list) {
    // the start: 25 m out from the edge on the side with open road, facing the middle
    const st = await page.ev(`const b = ${JSON.stringify(b)}, R = c.world.buildings.find((q) => q.id === b.id).ring;
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; let d = b.r + 25; const x = b.x + Math.sin(a) * d, z = b.z - Math.cos(a) * d;
        if (!c.collide.shapesAt(x, z).some((s) => s.top > c.heightAt(x, z) + 0.6) && c.collide.segmentHit(x, c.heightAt(x, z) + 1, z, b.x, c.heightAt(x, z) + 1, b.z) > 0.05) return { x, z, yaw: Math.atan2(b.x - x, -(b.z - z)) }; }
      return null`);
    if (!st) continue;
    await page.ev(`rb.tp(${st.x}, ${st.z}); c.paint.debug.freeze({ x: ${st.x}, z: ${st.z}, mode: 'car', truck: ${KIND === 'truck'}, loose: true }); c.avatar.yaw = c.avatar.camYaw = ${st.yaw}; rb.frames(10); return 1`);
    await sleep(500);
    await page.keyboard.down('KeyW');
    let deep = 0, camIn = 0;
    for (let f = 0; f < 50; f++) {
      await sleep(100);
      const r = await page.ev(`const R = c.world.buildings.find((q) => q.id === ${JSON.stringify(b.id)}).ring, A = c.avatar.pos, p = c.camera.position, top = ${b.h} + c.heightAt(${b.x}, ${b.z});
        let d = 1e9; for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) { const ax = R[j], az = R[j + 1], bx = R[i], bz = R[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((A.x - ax) * vx + (A.z - az) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(A.x - ax - vx * t, A.z - az - vz * t)); }
        return [window.__in(R, A.x, A.z) ? d : 0, window.__in(R, p.x, p.z) && p.y < top ? 1 : 0]`);
      deep = Math.max(deep, r[0]); camIn += r[1];
      if ((r[0] > 2 || r[1]) && pics < 4 && f > 20) { await shot(page, `ramprobe_${KIND}_${pics++}`); break; }
    }
    await page.keyboard.up('KeyW');
    if (deep > 1 || camIn) bad.push({ ...b, deep: +deep.toFixed(1), camIn });
  }
  log(KIND, `into ${bad.length} of ${list.length}:`, JSON.stringify(bad));
  log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED/.test(e)).slice(0, 8));
};
