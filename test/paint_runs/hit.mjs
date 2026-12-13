// Can a person paint a bot? Land on Tech Green, take a Swarm, put a bot 14 m ahead, aim and hold fire.
export default async ({ open, sleep, shot, log }) => {
  const page = await open('play&paintfast&hour=13');
  await page.ev(`c.paint.start({ opt: 0, seed: 5 }); return 1`);
  for (let i = 0; i < 60 && (await page.ev(`return c.paint.debug.state?.()?.t ?? -1`)) < 1; i++) await sleep(300);
  await page.ev(`c.paint.debug.land(-36, -30); return 1`);
  await sleep(800);
  await page.ev(`c.paint.debug.give(18); c.paint.debug.give(40); c.paint.debug.give(40); return 1`);
  await page.keyboard.press('Digit1');
  const j = await page.ev(`const s = c.paint.debug.state(); return s.me === 0 ? 5 : 0`);
  // the bot is kept by this browser and moves: turn the camera to where it is drawn, as a person would
  const aim = `const d = c.paint.debug, J = d.jacket(${j}), A = c.avatar, p = d.pos(${j});
    if (p) { A.camYaw = Math.atan2(p.x - A.pos.x, -(p.z - A.pos.z)); A.camPitch = Math.atan2(p.y + 1.1 - A.pos.y - 1.6, Math.hypot(p.x - A.pos.x, p.z - A.pos.z)); }
    return { life: J.life, clean: J.clean, coat: J.coat, d: p && Math.round(Math.hypot(p.x - A.pos.x, p.z - A.pos.z)) }`;
  await page.ev(`const J = c.paint.debug.jacket(${j}), A = c.avatar; Object.assign(J, { x: A.pos.x, z: A.pos.z - 14, landed: true }); return 1`);
  log('bot before', await page.ev(aim));
  await page.keyboard.down('KeyF');
  for (let i = 0; i < 30; i++) { await page.ev(aim); await sleep(100); }
  await shot(page, 'hit_firing');
  for (let i = 0; i < 20; i++) { await page.ev(aim); await sleep(100); }
  await page.keyboard.up('KeyF');
  await sleep(600);
  log('bot after', await page.ev(aim));
  log('me', await page.ev(`const s = c.paint.debug.state(); return { slots: s.slots, ammo: s.ammo, dealt: c.paint.debug.dealt?.() }`));
  log('memory', await page.ev(`await c.downtown?.load?.(); await c.eastside?.load?.(); await new Promise((r) => setTimeout(r, 4000)); return { heapMB: Math.round(performance.memory?.usedJSHeapSize / 1048576), geometries: c.renderer.info.memory.geometries, textures: c.renderer.info.memory.textures }`));
  log('errors', page.errors.slice(0, 8));
};
