// A round over by any way puts the player back by the start beam on Tech Green: Quit mid-round, and tagged out far away.
export default async ({ open, sleep, shot, log }) => {
  const page = await open('play&paintfast&hour=14');
  const where = () => page.ev(`const p = c.avatar.pos; return { x: Math.round(p.x), z: Math.round(p.z), mode: c.avatar.mode, act: c.activity?.name || null, inside: !!c.inside }`);
  const round = async (seed) => {
    await page.ev(`c.paint.start({ opt: 4, seed: ${seed} }); return 1`);
    for (let i = 0; i < 40 && !(await page.ev(`return !!c.paint.game?.on`)); i++) await sleep(300);
    await sleep(1500);
    await page.ev(`c.paint.debug.freeze({ x: 1016, z: -713, loose: true }); return 1`);   // Midtown, about 1.2 km from Tech Green
    await sleep(800);
    log('in the round', await where());
  };
  await round(11);
  await page.ev(`c.activity.stop(); return 1`);   // what Quit in the pause menu does
  await sleep(2500);
  const quit = await where(); log('after quit', quit); await shot(page, 'home_quit');
  await round(12);
  await page.ev(`c.paint.debug.freeze(null); c.paint.debug.hurt(10000); c.paint.debug.fast(3000); return 1`);
  for (let i = 0; i < 90 && (await page.ev(`return !!c.paint.game?.on`)); i++) await sleep(500);
  await sleep(2500);
  const out = await where(); log('after the end', out); await shot(page, 'home_end');
  const ok = (p) => Math.hypot(p.x + 32, p.z + 30) < 6 && p.mode === 'walk';
  log('RESULT', ok(quit) && ok(out) ? 'PASS' : 'FAIL');
  log('errors', page.errors.filter((e) => !e.includes('CONNECTION_REFUSED')).slice(0, 10));
};
