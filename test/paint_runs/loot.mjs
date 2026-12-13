// Loot where people land: at named sites and built-up points, how many things and markers lie within 60 m, and what is drawn.
// MOBILE=1 for the phone (lean). For test/paint_drive.mjs.
const AT = [['Atlantic Station', -222, -1821], ['Five Points', 527, 2300], ['Ponce Market', 2915, 150], ['King Plow', -1850, -900], ['Tech Green', 0, 0],
  ['Krog Street', 3076, 1990], ['Centennial Park', 411, 1673], ['Old Fourth Ward', 2000, 1000], ['Midtown street', 1200, -400], ['West Midtown street', -1000, -700]];
export default async ({ open, sleep, shot, log }) => {
  const mobile = process.env.MOBILE === '1', tag = mobile ? 'phone' : 'desk';
  const page = await open('play&paintfast&hour=14', mobile ? { mobile: true } : {});
  log('lean', await page.ev(`return c.lean`));
  await page.ev(`c.paint.start({ opt: 7, seed: 31 }); return 1`);
  for (let i = 0; i < 80 && (await page.ev(`return c.paint.debug.state?.()?.t ?? -9`)) < 1; i++) await sleep(300);
  for (const [name, x, z] of AT) {
    await page.ev(`c.paint.debug.land(${x}, ${z}); return 1`);
    await sleep(2500);
    await page.ev(`for (let i = 0; i < 60 && c.holding?.(); i++) await new Promise((r) => setTimeout(r, 100)); return 1`);
    const it = await page.ev(`return c.paint.debug.items(60)`);
    const b = await page.ev(`rb.frames(2); return rb.bench(10)`);
    log(name.padEnd(20), `${it.length} things within 60 m, ${it.filter((q) => q.marker).length} markers or cells, nearest ${Math.min(...it.map((q) => q.d))} m`, `props ${await page.ev('return c.paint.debug.props()')}`, `calls ${b.calls} tris ${(b.tris / 1e6).toFixed(2)}M`);
    if (name === 'Atlantic Station' || name === 'Five Points') await shot(page, `loot_${tag}_${name.replace(/ /g, '_')}`);
  }
  log('memory', await page.ev(`return { heapMB: Math.round(performance.memory?.usedJSHeapSize / 1048576), geometries: c.renderer.info.memory.geometries, textures: c.renderer.info.memory.textures }`));
  log('errors', page.errors.filter((e) => !e.includes('CONNECTION_REFUSED')).slice(0, 10));
};
