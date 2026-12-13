import { pilot } from './pilot.mjs';
export default async ({ open, sleep, shot, log }) => {
  const mobile = process.env.MOBILE === '1', tag = mobile ? 'phone' : 'desk';
  const page = await open('play&paintfast&hour=14', mobile ? { mobile: true } : {});
  await page.ev(`c.paint.start({ opt: ${mobile ? 1 : 4}, seed: ${mobile ? 777 : 4242} }); return 1`);
  for (let i = 0; i < 40 && !(await page.ev(`return !!c.paint.game?.on`)); i++) await sleep(300);
  await sleep(9500);
  await shot(page, `${tag}_hive`);
  log('bench hive', await page.ev(`return rb.bench(20)`));
  // give the player a start, as a quick landing would (the pilot then plays)
  let pics = 0;
  const t0 = Date.now();
  let land = false;
  while (Date.now() - t0 < 330000) {
    const st = await page.ev(`return c.paint.debug.state()`);
    if (!st || !(await page.ev(`return c.paint.game.on`))) break;
    if (st.mode === 'foot' && !land) {
      land = true;
      // a person walks to the nearest marker or Hive Cell and takes it: here a short hop beside it, then Q as a person would
      for (let k = 0; k < 4; k++) {
        const n = await page.ev(`return c.paint.debug.near()`);
        if (!n) break;
        await page.ev(`c.paint.debug.land(${n.x} + 0.9, ${n.z}); return 1`);
        await sleep(400);
        await page.keyboard.down('KeyQ'); await sleep(n.cell ? 1400 : 150); await page.keyboard.up('KeyQ');
        await sleep(400);
        const s2 = await page.ev(`return c.paint.debug.state()`);
        log('pickup', n, s2.slots, s2.ammo, s2.pouch);
        if (s2.slots.some(Boolean)) break;
      }
      await sleep(500); await shot(page, `${tag}_landed`); log('bench landed', await page.ev(`return rb.bench(20)`)); }
    await pilot(page, 20000, { log, name: tag });
    log('memory', await page.ev(`return { heapMB: Math.round(performance.memory?.usedJSHeapSize / 1048576), geometries: c.renderer.info.memory.geometries, textures: c.renderer.info.memory.textures }`));
    log('stats', await page.ev(`const s = c.paint.debug.state(); return { slots: s.slots, ammo: s.ammo, pouch: s.pouch, balls: s.balls }`));
    if (pics < 6 && st.mode !== 'hive') { await shot(page, `${tag}_play${pics++}`); log('bench', st.mode, await page.ev(`return rb.bench(10)`)); }
  }
  await sleep(3000);
  await shot(page, `${tag}_result`);
  log('result', await page.ev(`return { activity: c.activity?.name || null, cards: document.querySelector('.rb-results, .rb-res')?.innerText?.slice(0, 300) || document.body.innerText.match(/(LAST JACKET STANDING!|#\\d+ of \\d+)[^]{0,200}/)?.[0] }`));
  log('errors', page.errors.filter((e) => !e.includes('CONNECTION_REFUSED')).slice(0, 15));
};
