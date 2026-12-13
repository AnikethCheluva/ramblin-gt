// Bench of the standard views (AGENTS.md) at High with both regions in: as they are, with the layers a round hides, and (GAME=1)
// with a frozen round of Last Jacket Standing beside the camera (ctx.paint.debug.freeze). For test/paint_drive.mjs.
const VIEWS = [
  ['spawn', 'tp', 0, 0, 0], ['tech_tower', 'tp', 150, -60, 60], ['street_725_755', 'tp', 725, 755, 0], ['street_210_268', 'tp', 210, 268, 0],
  ['fox', 'cam', 1180, 50, 300, 1105, 36, 225], ['cam_1150_600', 'cam', 1150, 55, 600, 1050, 40, 500],
  ['downtown_air', 'cam', 1300, 110, 2000, 1100, 20, 1200], ['far_west', 'cam', -2112, 7, -1205, -2000, 10, -1205],
  ['connector', 'cam', 612, 25, -80, 612, 5, -600], ['five_points', 'tp', 950, 2100, 0], ['ponce', 'tp', 2950, 100, 90], ['krog', 'tp', 3052, 1900, 0],
  ['hive_campus', 'cam', 0, 400, 300, 100, 0, -300], ['hive_downtown', 'cam', 400, 400, 1300, 500, 0, 2000], ['hive_east', 'cam', 2600, 400, 300, 3200, 0, 900],
];
const HIDE = ['traffic', 'highway', 'stingers', 'streetcar'];
export default async ({ open, sleep, log, shot }) => {
  const q = process.env.Q || 'high', mobile = !!process.env.MOBILE;
  const page = await open(`play&q=${q}&hour=14${process.env.GAME ? '&paintfast' : ''}`, { mobile });
  log('layers', await page.ev('return rb.layers ? rb.layers() : null'));
  log('regions', await page.ev(`for (let i = 0; i < 300 && !(c.downtown && c.eastside); i++) await new Promise((r) => setTimeout(r, 100));
    ${mobile ? '' : 'await c.downtown.load(); await c.eastside.load();'} return 1`));
  if (process.env.GAME) {
    log('game', await page.ev(`for (let i = 0; i < 200 && !c.paint; i++) await new Promise((r) => setTimeout(r, 100));
      await c.paint.debug.load(); return 1`));
  }
  const worst = { calls: 0, tris: 0, hidCalls: 0, hidTris: 0 };
  for (const v of VIEWS) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(v[0])) continue;
    const [name, kind] = v;
    if (kind === 'tp') await page.ev(`rb.cam(null); rb.tp(${v[2]}, ${v[3]}, ${v[4]}); return 1`);
    else await page.ev(`rb.tp(${v[2]}, ${v[4]}, 0); rb.cam(${v.slice(2).join(',')}); return 1`);
    if (process.env.GAME) await page.ev(`c.paint.debug.freeze({ x: ${kind === 'tp' ? v[2] : v[5]}, z: ${kind === 'tp' ? v[3] : v[7]}, air: ${name.startsWith('hive')} }); return 1`);
    await sleep(4500);
    await page.ev(`for (let i = 0; i < 60 && c.holding?.(); i++) await new Promise((r) => setTimeout(r, 100)); return 1`);
    const a = await page.ev(`${HIDE.map((k) => `rb.layer('${k}', true);`).join('')} rb.frames(3); return rb.bench(30)`);
    const b = await page.ev(`${HIDE.map((k) => `rb.layer('${k}', false);`).join('')} rb.frames(3); return rb.bench(30)`);
    await page.ev(`${HIDE.map((k) => `rb.layer('${k}', true);`).join('')} return 1`);
    log(name.padEnd(16), `calls ${a.calls} -> ${b.calls}`, `tris ${(a.tris / 1e6).toFixed(2)}M -> ${(b.tris / 1e6).toFixed(2)}M`, `shadow ${b.shadowCalls}/${(b.shadowTris / 1e6).toFixed(2)}M`, `programs ${b.programs}`);
    worst.calls = Math.max(worst.calls, a.calls); worst.tris = Math.max(worst.tris, a.tris); worst.hidCalls = Math.max(worst.hidCalls, b.calls); worst.hidTris = Math.max(worst.hidTris, b.tris);
    if (process.env.SHOTS) await shot(page, `view_${name}${process.env.GAME ? '_game' : ''}`);
  }
  log('worst', worst);
  log('errors', page.errors.slice(0, 10));
};
