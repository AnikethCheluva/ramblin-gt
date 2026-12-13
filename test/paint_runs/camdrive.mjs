// Does the vehicle camera end up in a building while driving? (ICE, through icerun.sh)
//   PORT=5297 [KIND=car|truck|foot] [N=36] [REV=1] [SIDE=deg] node test/paint_drive.mjs test/paint_runs/camdrive.mjs
// From N street points over the map (both regions in), a frozen round with me on a scooter or in a truck (or on foot), driving
// 8 s with the throttle down (REV: backwards) and the steering swapped every 1.5 s, the view left behind (SIDE: held that many
// degrees off the heading, one way then the other). Ten times a second: is the camera, or a corner of its near plane, in a
// building's collider; is a wall between the vehicle and the camera; is the camera in a building of the map data (solid or not).
// Pictures of the first few.
export default async ({ open, sleep, shot, log }) => {
  const KIND = process.env.KIND || 'car', N = +(process.env.N || 36), GAS = process.env.REV ? 'KeyS' : 'KeyW', SIDE = +(process.env.SIDE || 0);   // REV: backwards; SIDE: deg the view is held off the heading
  const page = await open('play&q=high&hour=14&paintfast');
  log('regions', await page.ev('for (let i = 0; i < 300 && !(c.downtown && c.eastside); i++) await new Promise((r) => setTimeout(r, 100)); await c.downtown.load(); await c.eastside.load(); return [c.downtown.state, c.eastside.state]'));
  await page.ev('await c.paint.debug.load(); return 1');
  const spots = await page.ev(`const B = c.paint.debug.W() && ${JSON.stringify([-1900, -2300, 4200, 2600])}, out = [];
    const roads = c.world.roads.filter((r) => r.pts && r.pts.length >= 4);
    for (let k = 0; out.length < ${N} && k < 20000; k += 37) { const r = roads[k % roads.length], p = r.pts, i = 2 * ((k >> 3) % (p.length / 2 - 1)); const x = p[i], z = p[i + 1];
      if (x < B[0] || x > B[2] || z < B[1] || z > B[3] || c.collide.shapesAt(x, z).length) continue;
      if (out.some((q) => Math.hypot(q.x - x, q.z - z) < 150)) continue;
      out.push({ x: Math.round(x), z: Math.round(z), yaw: +Math.atan2(p[i + 2] - x, -(p[i + 3] - z)).toFixed(2) }); }
    return out`);
  log('spots', spots.length);
  // the buildings of the map data too (drawn, solid or not): a grid of 50 m cells of footprints
  await page.ev(`const G = new Map(); window.__inB = (x, z, y) => { for (const b of G.get(Math.floor(x / 50) + ',' + Math.floor(z / 50)) || []) { if (y > (b.y0 ?? c.heightAt(b.cx, b.cz)) + b.h) continue; const r = b.ring; let k = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) k = !k; if (k) return b.name || b.id || 1; } return 0; };
    for (const b of c.world.buildings) { if (!b.ring || b.h < 3) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < b.ring.length; i += 2) { x0 = Math.min(x0, b.ring[i]); x1 = Math.max(x1, b.ring[i]); z0 = Math.min(z0, b.ring[i + 1]); z1 = Math.max(z1, b.ring[i + 1]); }
      for (let i = Math.floor(x0 / 50); i <= Math.floor(x1 / 50); i++) for (let j = Math.floor(z0 / 50); j <= Math.floor(z1 / 50); j++) { const k = i + ',' + j; if (!G.has(k)) G.set(k, []); G.get(k).push(b); } } return G.size`);
  const probe = `const cam = c.camera, V = rb.THREE.Vector3, A = c.avatar, h = Math.tan((cam.fov * Math.PI) / 360) * cam.near, w = h * cam.aspect;
    const inC = (p) => c.collide.shapesAt(p.x, p.z).some((s) => p.y > s.bottom && p.y < s.top);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new V(a * w, b * h, -cam.near).applyMatrix4(cam.matrixWorld));
    const p = cam.position, py = A.pos.y + A.cam.height;
    return [inC(p) ? 1 : 0, corners.some(inC) ? 1 : 0, c.collide.segmentHit(A.pos.x, py, A.pos.z, p.x, p.y, p.z) < 0.97 ? 1 : 0, window.__inB(p.x, p.z, p.y), window.__inB(A.pos.x, A.pos.z, A.pos.y + 1)]`;
  const tot = [0, 0, 0, 0, 0], where = [], names = new Set();
  let n = 0, pics = 0;
  for (const s of spots) {
    await page.ev(`if (!c.paint.game?.on) await c.paint.debug.load(); rb.tp(${s.x}, ${s.z}); c.paint.debug.freeze({ x: ${s.x}, z: ${s.z}, mode: '${KIND === 'foot' ? 'foot' : 'car'}', truck: ${KIND === 'truck'}, loose: true });
      c.avatar.yaw = c.avatar.camYaw = ${s.yaw}; c.avatar.camPitch = -0.2; rb.frames(10); return 1`);
    await sleep(600);
    await page.keyboard.down(GAS);
    let steer = 'KeyA', bad = [0, 0, 0, 0, 0];
    await page.keyboard.down(steer);
    for (let f = 0; f < 80; f++) {
      if (f % 15 === 14) { await page.keyboard.up(steer); steer = steer === 'KeyA' ? 'KeyD' : 'KeyA'; await page.keyboard.down(steer); }
      await sleep(100);
      if (SIDE) await page.ev(`c.avatar.camYaw = c.avatar.yaw + ${(SIDE * Math.PI) / 180} * (${f} % 30 < 15 ? 1 : -1); return 1`);
      const r = await page.ev(probe);
      n++;
      for (let i = 0; i < 5; i++) if (r[i]) { tot[i]++; bad[i]++; if (i > 2) names.add(r[i]); }
      if ((r[0] || r[1] || r[2] || r[3]) && pics < 6 && bad[0] + bad[1] + bad[2] + bad[3] === 1) await shot(page, `camdrive_${KIND}${process.env.REV ? '_rev' : ''}${SIDE ? '_side' : ''}_${pics++}`);
    }
    await page.keyboard.up(steer); await page.keyboard.up(GAS);
    if (bad.some(Boolean)) where.push([s.x, s.z, ...bad]);
  }
  log(KIND, process.env.REV ? 'backwards' : '', SIDE ? `view held ${SIDE} deg off` : '', `${n} samples: camera in a building's collider ${tot[0]}, a corner of the near plane in one ${tot[1]}, a wall between me and the camera ${tot[2]}; camera in a building of the map data ${tot[3]}, me in one ${tot[4]}`);
  log('where (x, z, in, corner, wall, data camera, data me):', JSON.stringify(where), [...names].slice(0, 12));
  log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED/.test(e)).slice(0, 8));
};
