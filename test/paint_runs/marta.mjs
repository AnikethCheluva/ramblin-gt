// MARTA in a round: land at North Avenue, go down by the street door (E), fight a bot on the platform, board the next train south,
// fight a bot in the car, ride two stops to Peachtree Center, get off, fight a bot on that platform, come up a street door into the
// round; then down again and the round ends below (nothing left behind, back on Tech Green). MOBILE=1: the same on a phone (USE taps).
// Seed 900 keeps the three stations dry for the first 5 minutes.
export default async ({ open, sleep, shot, log }) => {
  const mobile = !!process.env.MOBILE, tag = mobile ? 'phone_' : '';
  const page = await open(`play&hour=13${mobile ? '' : '&q=high'}`, mobile ? { mobile: true } : {});
  const bench = async (name) => log('bench', name, await page.ev(`rb.frames(3); const b = rb.bench(30); return { calls: b.calls, tris: +(b.tris / 1e6).toFixed(2) }`));
  const ev = (s) => page.ev(`const M = await import('/src/modules/paint_marta.js'), T = await import('/src/marta/time.js'), D = await import('/src/marta/doors.js'), d = c.paint.debug, A = c.avatar; ${s}`);
  const st = () => ev(`const s = d.state(); return { t: Math.round(s.t), mode: s.mode, life: s.life, clean: Math.round(s.clean), pc: s.pc, inside: c.inside?.key || null, train: c.marta?.train || null, below: s.below, x: Math.round(A.pos.x), y: Math.round(A.pos.y), z: Math.round(A.pos.z), dealt: d.dealt(), splats: c.paintStage.splats.count, act: c.activity?.name || null }`);
  // a phone: its buttons by touch (CDP), USE and FIRE as a thumb does
  const cdp = mobile ? await page.context().newCDPSession(page) : null;
  const at = (a) => page.ev(`const b = [...document.querySelectorAll('.rb-tbtn[data-action="${a}"]')].find((e) => e.offsetParent); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }`);
  const touch = async (a, on) => { const p = on && (await at(a)); if (on && !p) return false; await cdp.send('Input.dispatchTouchEvent', on ? { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y, id: 1 }] } : { type: 'touchEnd', touchPoints: [] }); return true; };
  const use = async () => { if (!mobile) return page.keyboard.press('KeyE'); log('USE', await touch('interact', true)); await sleep(90); await touch('interact', false); };
  await ev(`c.paint.start({ opt: 0, seed: 900 }); return 1`);
  for (let i = 0; i < 80 && (await ev(`return d.state?.()?.t ?? -1`)) < 1; i++) await sleep(300);
  // on foot in front of North Avenue's North Ave door, armed
  const door = await ev(`const q = c.anchors.martaDoors.find((q) => q.stop === 'north_avenue'); const x = q.x + Math.sin(q.yaw) * 1.3, z = q.z - Math.cos(q.yaw) * 1.3;
    d.land(x, z); A.pos.set(x, q.pos.y + 0.05, z); A.vel.set(0, 0, 0); A.yaw = A.camYaw = q.yaw + Math.PI; A.camPitch = -0.05; return { x, z, y: q.pos.y, yaw: q.yaw }`);
  await sleep(600);
  await ev(`d.give(18); d.give(40); d.give(40); d.give(40); d.give(88); d.give(88); return 1`);   // a Swarm, balls, a Lab Coat
  if (!mobile) await page.keyboard.press('Digit1');
  await ev(`A.pos.set(${door.x}, ${door.y} + 0.05, ${door.z}); A.vel.set(0, 0, 0); return 1`);
  await sleep(1200);
  log('at the door', await st(), await ev(`return c.interact.current?.label || null`));
  await shot(page, `${tag}marta_1_enter`);
  await use();
  for (let i = 0; i < 40 && !(await ev(`return c.inside?.key || null`)); i++) await sleep(250);
  if (!(await ev(`return c.inside?.key || null`))) throw new Error('did not go down');
  await sleep(1500);
  log('inside', await st());
  await shot(page, `${tag}marta_1b_concourse`);

  // the platform of the southbound track; a bot there
  const plat = await ev(`const f = M.dock('ns', 'north_avenue', 1), s = f.sides[0], p = T.out(f, s * 2.5, 0, 8); A.pos.set(p.x, M.Y0 + p.y, p.z); A.vel.set(0, 0, 0);
    A.yaw = A.camYaw = f.yaw + Math.PI; return { s }`);
  const aim = (j) => `const p = d.pos(${j}), J = d.jacket(${j}); if (p) { A.camYaw = Math.atan2(p.x - A.pos.x, -(p.z - A.pos.z)); A.camPitch = Math.atan2(p.y + 1.0 - A.pos.y - 1.6, Math.hypot(p.x - A.pos.x, p.z - A.pos.z)); }
    return { life: J.life, clean: Math.round(J.clean), pc: J.pc, d: p && Math.round(Math.hypot(p.x - A.pos.x, p.z - A.pos.z)), py: p && Math.round(p.y) }`;
  const fight = async (j, ms, pic) => {
    if (!mobile) await page.keyboard.down('KeyF'); else log('FIRE', await touch('fire', true));
    const t0 = Date.now();
    let picked = false;
    while (Date.now() - t0 < ms) {
      const r = await ev(aim(j) + `;`);
      if (!picked && Date.now() - t0 > ms / 2) { picked = true; await shot(page, pic); }
      await sleep(120);
    }
    if (!mobile) await page.keyboard.up('KeyF'); else await touch('fire', false);
    return ev(aim(j));
  };
  const bot1 = 3, bot2 = 5, bot3 = 7;
  log('bot on the platform', await ev(`return d.under(${bot1}, 'north_avenue', { ph: 'off', net: 'ns', dir: 1, s: ${plat.s}, lx: ${plat.s} * 2.4, lz: 0, stay: 1e4 })`));
  await sleep(1500);
  log('platform fight', await fight(bot1, 5000, `${tag}marta_4_platform_fight_na`), await st());
  await bench('north_avenue platform, paint, a bot');

  // the next train south: board it
  for (let i = 0; i < 400; i++) { const w = await ev(`const n = T.next('ns', 'north_avenue', 1, c.marta.clock ?? Date.now() / 1000); if (n.in > 0) return null; const w = T.where(n.id, Date.now() / 1000); return w.open && w.left > 6 ? n.id : null`); if (w) break; await sleep(500); }
  await ev(`const f = M.dock('ns', 'north_avenue', 1), p = T.out(f, 0, 0, 10); A.pos.set(p.x, M.Y0 + p.y, p.z); A.yaw = A.camYaw = f.yaw; return 1`);
  await sleep(800);
  const train = await ev(`return c.marta.train`);
  log('aboard', train, await st());
  // a bot in my car, 25 m down it
  log('bot in the car', await ev(`return d.under(${bot2}, 'north_avenue', { ph: 'car', tr: '${train}', lx: 0.3, lz: 2, n: 9, at: 'north_avenue' })`));
  await sleep(1200);
  log('car fight', await fight(bot2, 7000, `${tag}marta_3_car_fight`), await st());
  await shot(page, `${tag}marta_3b_car_paint`);
  await bench('car at the platform, paint, a bot');
  // ride: two stops; the HUD and the map on the way
  let seen = ['north_avenue'], pics = 0;
  for (let i = 0; i < 600; i++) {
    const w = await ev(`const w = T.where('${train}', Date.now() / 1000); return { stop: w.stop, kind: w.kind, open: w.open, left: Math.round(w.left), next: w.next }`);
    if (w.kind === 'dwell' && w.open && !seen.includes(w.stop)) { seen.push(w.stop); log('at', w.stop, await st()); }
    if (w.kind === 'run' && pics === 0 && seen.length === 2) { pics++; await shot(page, `${tag}marta_2_aboard_hud`); await bench('aboard, running'); log('panel', await ev(`return document.querySelector('[data-panel="marta"], .rb-panel')?.innerText?.slice(0, 200) || null`)); }
    if (w.kind === 'run' && pics === 1 && seen.length === 2 && w.left < 30) {
      pics++;
      if (!mobile) { await page.keyboard.press('KeyM'); await sleep(1200); await shot(page, `${tag}marta_5_map_on_the_line`); log('map me', await ev(`return { mapPos: c.mapPos && { x: Math.round(c.mapPos.x), z: Math.round(c.mapPos.z) } }`)); await page.keyboard.press('KeyM'); await sleep(500); }
    }
    if (seen.length === 3 && w.kind === 'dwell' && w.open && w.left > 8) break;
    await sleep(500);
  }
  // off at Peachtree Center (the platform the doors open on), a bot there
  const off = await ev(`const w = T.where('${train}', Date.now() / 1000), f = M.dock(w.net, w.stop, w.dir), s = f.sides[0], p = T.out(f, s * 2.6, 0, 6); A.pos.set(p.x, M.Y0 + p.y, p.z); A.yaw = A.camYaw = f.yaw; return { key: w.stop, s, net: w.net, dir: w.dir }`);
  await sleep(1000);
  log('off', off, await st());
  log('bot on that platform', await ev(`return d.under(${bot3}, '${off.key}', { ph: 'off', net: '${off.net}', dir: ${off.dir}, s: ${off.s}, lx: ${off.s} * 2.4, lz: -2, stay: 1e4 })`));
  await sleep(1500);
  log('platform fight', await fight(bot3, 7000, `${tag}marta_4_platform_fight`), await st());
  await shot(page, `${tag}marta_4b_platform_paint`);
  await bench('peachtree_center platform, paint, a bot');
  // up a street door of this station
  const ex = await ev(`const it = [...c.interact.items()].filter((q) => /^interiors:marta:exit/.test(q.id) && D.DOORS[+q.id.slice(20)]?.stop === '${off.key}')[0]; if (!it) return null; A.pos.set(it.pos.x, it.pos.y, it.pos.z); A.vel.set(0, 0, 0); return { id: it.id, label: it.label }`);
  await sleep(900);
  log('exit', ex, await ev(`return c.interact.current?.label || null`));
  await use();
  for (let i = 0; i < 40 && (await ev(`return c.inside?.key || null`)); i++) await sleep(250);
  await sleep(1500);
  log('came up', await st());
  await shot(page, `${tag}marta_6_came_up`);

  // down again by the nearest door, and the round ends below
  await ev(`const q = c.anchors.martaDoors.filter((q) => q.stop === '${off.key}').sort((a, b) => Math.hypot(a.x - A.pos.x, a.z - A.pos.z) - Math.hypot(b.x - A.pos.x, b.z - A.pos.z))[0];
    A.pos.set(q.x + Math.sin(q.yaw) * 1.3, q.pos.y + 0.05, q.z - Math.cos(q.yaw) * 1.3); A.vel.set(0, 0, 0); return 1`);
  await sleep(1000);
  await use();
  for (let i = 0; i < 40 && !(await ev(`return c.inside?.key || null`)); i++) await sleep(250);
  log('down again', await st());
  await ev(`d.end(); return 1`);
  for (let i = 0; i < 40 && (await ev(`return !!c.paint.game?.on`)); i++) await sleep(250);
  await sleep(3500);
  log('after the end', await ev(`return { inside: c.inside, activity: c.activity?.name || null, mask: c.camera.layers.mask, mode: A.mode, x: Math.round(A.pos.x), y: Math.round(A.pos.y), z: Math.round(A.pos.z), home: Math.hypot(A.pos.x + 32, A.pos.z + 30) < 6, train: c.marta?.train || null, mapPos: c.mapPos || null,
    panel: [...document.querySelectorAll('.rb-panel')].map((e) => e.innerText.slice(0, 40)), buttons: [...document.querySelectorAll('.rb-tbtn')].filter((b) => b.offsetParent).map((b) => b.innerText), keys: !!c.input.state.keys, splats: c.paintStage.splats.count, card: (document.querySelector('.rb-res-box')?.innerText || '').replace(/\\s+/g, ' ').slice(0, 120) }`));
  await shot(page, `${tag}marta_7_after_end`);
  log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e)).slice(0, 12));
};
