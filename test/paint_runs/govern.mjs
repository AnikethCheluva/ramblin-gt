// What the round's draw-call governor takes away (ICE): PORT=5297 node test/paint_drive.mjs test/paint_runs/govern.mjs
// At the worst views of the sweep, a frozen busy round (on foot): the main pass's calls once the governor settled, its K, and
// every mesh it keeps out of the main pass (main.js skipSmall would draw it at K 1): how many, how many within the round's reach
// (REACH, paint_game.js), the nearest, and whether a collider stands where it is.
const REACH = 320;   // paint_game.js: the furthest a ball flies
const VIEWS = [[3000, -1400, 240], [2500, -1650, 240], [3500, -900, 240], [4000, -900, 240], [3750, -1150, 240], [2500, -1900, 240], [-1750, 2100, 30], [-2000, -1900, 120], [527, 2300, 0], [1859, 1770, 320]];
export default async ({ open, sleep, log }) => {
  const page = await open('play&q=high&hour=14&paintfast');
  log('regions', await page.ev('for (let i = 0; i < 300 && !(c.downtown && c.eastside); i++) await new Promise((r) => setTimeout(r, 100)); await c.downtown.load(); await c.eastside.load(); return [c.downtown.state, c.eastside.state]'));
  await page.ev('await c.paint.debug.load(); return 1');
  let worstNear = 0;
  for (const [x, z, h] of VIEWS) {
    await page.ev(`if (!c.paint.game?.on) await c.paint.debug.load(); rb.tp(${x}, ${z}); c.paint.debug.freeze({ x: ${x}, z: ${z}, mode: 'foot' }); c.avatar.camYaw = ${h} * Math.PI / 180; c.avatar.camPitch = -0.1; return 1`);
    await sleep(3000);
    const r = await page.ev(`const K = c.paint.debug.leastK(), base = c.least / K, cam = c.camera.position, S = new rb.THREE.Sphere();
      const calls = c.renderer.info.render.calls, out = [];
      c.scene.traverseVisible((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.frustumCulled || (o.layers.mask & 1) || !o.geometry.boundingSphere) return;
        S.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
        const d = S.center.distanceTo(cam), rad = o.userData.size || S.radius;
        if (rad / d < base * 1.2) return;   // small enough at K 1 too
        let p = o, path = []; while (p && p !== c.scene) { if (p.name) path.unshift(p.name); p = p.parent; }
        out.push({ name: path.slice(0, 3).join('/') || o.type, d: Math.round(d), r: +rad.toFixed(1), solid: c.collide.shapesAt(S.center.x, S.center.z).some((s) => s.top > S.center.y - rad && s.bottom < S.center.y + rad) });
      });
      out.sort((a, b) => a.d - b.d);
      return { calls, K: +K.toFixed(2), hidden: out.length, near: out.filter((q) => q.d < ${REACH}).length, nearSolid: out.filter((q) => q.d < ${REACH} && q.solid).length, nearest: out.slice(0, 6) }`);
    worstNear = Math.max(worstNear, r.nearSolid);
    log(`${x},${z} h ${h}: calls ${r.calls}, K ${r.K}, kept out ${r.hidden}, within ${REACH} m ${r.near} (on a collider ${r.nearSolid}); nearest`, JSON.stringify(r.nearest));
  }
  log('most kept out within reach on a collider at one view:', worstNear);
  log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED/.test(e)).slice(0, 8));
};
