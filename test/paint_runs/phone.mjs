// A phone round in lean mode, Squads, to the end card: the autopilot (keys) plays the first two minutes, then every other squad is
// tagged out and the card must show. Pictures of the HUD on the phone (squadmates panel, readout, toasts).
import { install, stop } from './autopilot.mjs';
export default async ({ open, sleep, shot, log }) => {
  const page = await open('play&hour=14', { mobile: true });
  log('lean', await page.ev(`return { lean: c.lean, touch: c.isTouch, quality: c.quality?.preset || c.quality?.level || null }`));
  await page.ev(`c.paint.start({ opt: 6, seed: 9191 }); return 1`);
  for (let k = 0; k < 60 && !(await page.ev(`return !!c.paint.game?.on`)); k++) await sleep(300);
  await install(page, { jumpAt: 10 });
  const t0 = Date.now();
  let pics = 0;
  while (Date.now() - t0 < 120000) {
    await sleep(10000);
    const s = await page.ev(`const s = c.paint.debug.state(); return { t: Math.round(s.t), mode: s.mode, life: s.life, alive: s.alive, slots: s.slots.map((x) => x && x.code), shots: s.stats.shots, hits: s.stats.hits, pilot: window.__pilot.log, err: window.__pilot.err || null }`);
    log('play', s);
    if (s.mode !== 'hive' && pics < 3) await shot(page, `phone_play${pics++}`);
    if (s.life === 2 || !(await page.ev(`return !!c.paint.game?.on`))) break;
  }
  await stop(page);
  log('bench', await page.ev(`return rb.bench ? rb.bench(10) : null`));
  await page.ev(`const d = c.paint.debug, W = d.W(), me = W.jackets[d.state().me]; W.jackets.forEach((J, i) => { if (J.team !== me.team) { d.knock(i); d.knock(i); } }); return 1`);
  for (let k = 0; k < 40 && (await page.ev(`return !!c.paint.game?.on`)); k++) await sleep(300);
  await sleep(1500);
  log('card', (await page.ev(`return document.querySelector('.rb-res-box')?.innerText || ''`)).replace(/\s+/g, ' ').slice(0, 240));
  await shot(page, 'phone_card');
  log('memory', await page.ev(`return { heapMB: Math.round(performance.memory?.usedJSHeapSize / 1048576), geometries: c.renderer.info.memory.geometries }`));
  log('errors', page.errors.filter((e) => !e.includes('CONNECTION_REFUSED')).slice(0, 15));
};
