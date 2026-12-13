// The landing mark and the rinse on a roof (ICE, through icerun.sh): PORT=5297 [MOBILE=1] node test/paint_drive.mjs test/paint_runs/landing.mjs
// 1. Jump from the Hive and fall without touching anything, then again diving and gliding: where the mark said I would land, read
//    every 2 s, against where I landed. Pictures: the light on the ground from the fall and the glide, the minimap with the mark.
// 2. Squads: splatted on a roof, I slide down to open ground and a bot squadmate rinses me.
export default async ({ open, sleep, shot, log }) => {
  const mob = !!process.env.MOBILE, tag = mob ? 'phone' : 'desk';
  const page = await open('play&q=high&hour=14&paintfast', mob ? { mobile: true } : {});
  const st = () => page.ev('const s = c.paint.debug.state(); return { t: Math.round(s.t * 10) / 10, mode: s.mode, life: s.life, x: Math.round(s.x), z: Math.round(s.z), y: Math.round(c.avatar.pos.y), at: s.landAt && [Math.round(s.landAt.x), Math.round(s.landAt.z)], landX: Math.round(s.landX ?? NaN), landZ: Math.round(s.landZ ?? NaN) }');
  const press = async (k, ms = 80) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); };
  for (const [run, plan] of [['fall', { dive: false }], ['dive and glide', { dive: true }]]) {
    await page.ev('c.paint.start({ opt: 0, seed: 4242 }); return 1');
    for (let k = 0; k < 60 && !(await page.ev('return !!c.paint.game?.on')); k++) await sleep(300);
    for (let k = 0; k < 300 && !(await page.ev('return c.paint.debug.state().t > 6')); k++) await sleep(200);
    await page.mouse.click(640, 360).catch(() => {});
    if (mob) await page.ev('c.input.press("jump"); return 1'); else await press('Space');
    for (let k = 0; k < 20 && (await st()).mode === 'hive'; k++) await sleep(100);
    if (plan.dive) await page.keyboard.down('KeyW');
    const seen = [];
    let s = await st(), pics = 0;
    for (let k = 0; k < 400 && (s.mode === 'fall' || s.mode === 'wing'); k++) {
      if (k % 10 === 0) { seen.push(s); if (pics < 2 && (k === 10 || (s.mode === 'wing' && pics === 1) || (k === 30 && pics === 1))) await shot(page, `${tag}_landmark_${plan.dive ? 'glide' : 'fall'}${pics++}`); }
      if (plan.dive && s.mode === 'wing' && !seen.wing) { seen.wing = true; await page.keyboard.up('KeyW'); }
      await sleep(200);
      s = await st();
    }
    await page.keyboard.up('KeyW');
    const end = await st(), err = seen.filter((q) => q.at).map((q) => [q.t, q.mode, q.y, Math.round(Math.hypot(q.at[0] - end.landX, q.at[1] - end.landZ))]);
    log(run, 'landed', [end.landX, end.landZ], 'mark off by (t, mode, height, m):', JSON.stringify(err));
    await page.ev('c.paint.game.stop(); return 1');
    await sleep(500);
  }
  // the minimap with the mark: a fresh fall, frozen high
  await page.ev('c.paint.start({ opt: 0, seed: 4242 }); return 1');
  for (let k = 0; k < 60 && !(await page.ev('return !!c.paint.game?.on')); k++) await sleep(300);
  await page.ev('await c.paint.debug.load(); c.paint.debug.freeze({ x: 300, z: 100, mode: "wing", h: 120 }); c.paint.debug.freeze(null); return 1');
  await sleep(1500);
  log('glide mark', await st());
  await shot(page, `${tag}_landmark_map`);
  await page.ev('c.paint.game.stop(); return 1');

  // 2. a roof in Squads
  await page.ev('c.paint.start({ opt: 6, seed: 777 }); return 1');
  for (let k = 0; k < 60 && !(await page.ev('return !!c.paint.game?.on')); k++) await sleep(300);
  for (let k = 0; k < 300 && !(await page.ev('return c.paint.debug.state().t > 1')); k++) await sleep(200);
  const roof = await page.ev(`const B = c.world.buildings.filter((b) => !b.part && b.h > 12 && b.area > 900 && Math.hypot(b.cx, b.cz) < 400);
    const b = B[0]; return b && { x: b.cx, z: b.cz, h: b.h }`);
  log('roof', roof);
  await page.ev(`c.paint.debug.land(${roof.x}, ${roof.z}); return 1`);
  await sleep(1500);
  log('on the roof', await page.ev('return { y: Math.round(c.avatar.pos.y), ground: Math.round(c.heightAt(c.avatar.pos.x, c.avatar.pos.z)) }'));
  await page.ev('const d = c.paint.debug; d.knock(d.state().me); return 1');
  const t0 = Date.now();
  let up = null, down = null;
  while (Date.now() - t0 < 45000 && !up) {
    await sleep(500);
    const q = await page.ev(`const s = c.paint.debug.state(), W = c.paint.debug.W(), me = W.jackets[s.me], mates = W.jackets.map((J, i) => ({ J, i })).filter(({ J, i }) => i !== s.me && J.team === me.team && J.life === 0).map(({ i }) => { const p = c.paint.debug.pos(i); return p ? Math.round(Math.hypot(p.x - c.avatar.pos.x, p.z - c.avatar.pos.z)) : null; });
      return { life: s.life, y: Math.round(c.avatar.pos.y - c.heightAt(c.avatar.pos.x, c.avatar.pos.z)), x: Math.round(c.avatar.pos.x), z: Math.round(c.avatar.pos.z), mates }`);
    if (!down && q.y < 1) { down = (Date.now() - t0) / 1000; log('down on the ground after', down, 's', q); await shot(page, `${tag}_roof_slid`); }
    if (q.life === 0) up = (Date.now() - t0) / 1000;
    if ((Date.now() - t0) % 5000 < 500) log('splatted', q);
  }
  log('rinsed after', up, 's (null: not rinsed)');
  log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED/.test(e)).slice(0, 8));
};
