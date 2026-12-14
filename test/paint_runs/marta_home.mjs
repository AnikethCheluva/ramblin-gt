// MARTA and the round's end on Tech Green (Duos, seed 900): 1) on a platform: a splatted squadmate beside me can be rinsed, one on
// the street right over me cannot; splatted myself I do not slide (no roof below); the round ends with me splatted below. 2) aboard
// a train, armed and strafing (the legs turn under the held marker), then Quit. 0) E at a street door and the round ends in the
// fade (first, while the station was never built). After each: Tech Green, not inside, no activity, the camera's layers back, no fade left, no train.
export default async ({ open, sleep, shot, log }) => {
  const page = await open('play&hour=13&q=high');
  const ev = (s) => page.ev(`const M = await import('/src/modules/paint_marta.js'), T = await import('/src/marta/time.js'), d = c.paint.debug, A = c.avatar; ${s}`);
  const mask0 = await ev(`return c.camera.layers.mask`);
  const useText = () => ev(`const u = document.querySelector('.pb-use'); return u && u.offsetParent ? u.innerText : ''`);
  const st = () => ev(`const s = d.state(); return { mode: s.mode, life: s.life, pc: s.pc, inside: c.inside?.key || null, train: c.marta?.train || null, x: +A.pos.x.toFixed(1), y: Math.round(A.pos.y), z: +A.pos.z.toFixed(1) }`);
  const after = () => ev(`const p = A.pos, fades = [...document.querySelectorAll('div')].filter((e) => e.classList.contains('rb-fade') || (e.style.zIndex === '40' && e.style.position === 'fixed' && +e.style.opacity > 0)).length;
    return { x: Math.round(p.x), z: Math.round(p.z), y: Math.round(p.y), mode: A.mode, inside: c.inside, act: c.activity?.name || null, mask: c.camera.layers.mask, fades, train: c.marta?.train || null, keys: !!c.input.state.keys, on: !!c.paint.game?.on, splats: c.paintStage.splats.count, hud: !!document.querySelector('.pb-hud')?.offsetParent }`);
  const home = (p) => Math.hypot(p.x + 32, p.z + 30) < 6 && p.mode === 'walk' && !p.inside && !p.act && p.mask === mask0 && !p.fades && !p.train && !p.on;
  const results = [];
  const round = async () => {
    await ev(`c.paint.start({ opt: 4, seed: 900 }); return 1`);
    for (let i = 0; i < 80 && (await ev(`return d.state?.()?.t ?? -1`)) < 1; i++) await sleep(300);
  };
  const toDoor = async () => {
    const q = await ev(`const q = c.anchors.martaDoors.find((q) => q.stop === 'north_avenue'); const x = q.x + Math.sin(q.yaw) * 1.3, z = q.z - Math.cos(q.yaw) * 1.3;
      d.land(x, z); A.pos.set(x, q.pos.y + 0.05, z); A.vel.set(0, 0, 0); A.yaw = A.camYaw = q.yaw + Math.PI; return { x, z, y: q.pos.y }`);
    await sleep(500);
    await ev(`A.pos.set(${q.x}, ${q.y} + 0.05, ${q.z}); A.vel.set(0, 0, 0); return 1`);
    await sleep(900);
  };
  const down = async () => {
    await toDoor();
    log('door prompt', await useText());
    await page.keyboard.press('KeyE');
    for (let i = 0; i < 40 && !(await ev(`return c.inside?.key || null`)); i++) await sleep(250);
    await sleep(1000);
  };

  // 0) E at a street door, and the round ends while the door fades (the station not built yet: the slow first time)
  await round();
  await toDoor();
  await page.keyboard.press('KeyE');
  for (let i = 0; i < 20 && !(await ev(`return c.interiors.busy`)); i++) await sleep(20);
  const busy = await ev(`return c.interiors.busy`);
  await ev(`d.end(); return 1`);
  for (let i = 0; i < 40 && (await ev(`return !!c.paint.game?.on`)); i++) await sleep(250);
  await sleep(3500);
  const a3 = await after();
  log('after the end in the door fade', a3);
  await shot(page, 'home_3_end_in_door_fade');
  results.push(['end in door fade -> home', busy && home(a3)]);
  log('door was fading at the end', busy);

  await ev(`document.querySelector('.rb-res-act button:last-child')?.click(); return 1`);   // close the card
  await sleep(800);

  // 1) the platform: rinse here, not across floors; splatted below I stay below; the round ends below
  await round();
  await down();
  const me = await ev(`const f = M.dock('ns', 'north_avenue', 1), s = f.sides[0], p = T.out(f, s * 2.5, 0, 8); A.pos.set(p.x, M.Y0 + p.y, p.z); A.vel.set(0, 0, 0); A.yaw = A.camYaw = f.yaw + Math.PI;
    const W = d.W(), m = W.jackets.findIndex((J, i) => i !== d.state().me && J.team === W.jackets[d.state().me].team); return { s, mate: m }`);
  log('mate', me);
  await ev(`d.under(${me.mate}, 'north_avenue', { ph: 'off', net: 'ns', dir: 1, s: ${me.s}, lx: ${me.s} * 2.4, lz: 7, stay: 1e4 }); const J = d.jacket(${me.mate}); J.life = 1; J.grit = 999; return 1`);
  await sleep(1200);
  const rinseHere = await useText();
  log('mate splatted beside me', rinseHere, await ev(`const p = d.pos(${me.mate}); return p && { d: +Math.hypot(p.x - A.pos.x, p.z - A.pos.z).toFixed(1), dy: Math.round(p.y - A.pos.y) }`));
  await shot(page, 'home_1_rinse_below');
  await ev(`d.under(${me.mate}, 'north_avenue', { ph: 'off', net: 'ns', dir: 1, s: ${me.s}, lx: 0, lz: 0, stay: 1e4 }); const J = d.jacket(${me.mate}); J.u = null; J.pc = 0; J.x = A.pos.x + 0.5; J.z = A.pos.z; J.life = 1; J.grit = 999; return 1`);
  await sleep(1200);
  const rinseUp = await useText();
  log('mate splatted on the street over me', rinseUp, await ev(`const p = d.pos(${me.mate}); return p && { d: +Math.hypot(p.x - A.pos.x, p.z - A.pos.z).toFixed(1), dy: Math.round(p.y - A.pos.y), pc: d.jacket(${me.mate}).pc }`));
  const s0 = await st();
  await ev(`d.reset(${me.mate}); d.knock(d.state().me); return 1`);   // (the mate up again, or my splat is a tag-out)
  await sleep(2500);
  const s1 = await st();
  log('splatted below', s0, s1);
  await shot(page, 'home_1b_splatted_below');
  await ev(`d.end(); return 1`);
  for (let i = 0; i < 40 && (await ev(`return !!c.paint.game?.on`)); i++) await sleep(250);
  await sleep(3000);
  const a1 = await after();
  log('after the end below', a1);
  await shot(page, 'home_1c_after_end_below');
  results.push(['rinse beside', /Rinse/.test(rinseHere)], ['no rinse across', !/Rinse/.test(rinseUp)], ['no slide below', s1.life === 1 && s1.y > 2500 && Math.hypot(s1.x - s0.x, s1.z - s0.z) < 1.5 && s1.inside === 'marta'], ['end below -> home', home(a1)]);
  await ev(`document.querySelector('.rb-res-act button:last-child')?.click(); return 1`);   // close the card
  await sleep(800);

  // 2) aboard, armed, strafing; then Quit
  await round();
  await down();
  await ev(`d.give(18); d.give(40); d.give(40); return 1`);
  await page.keyboard.press('Digit1');
  for (let i = 0; i < 400; i++) { const w = await ev(`const n = T.next('ns', 'north_avenue', 1, c.marta.clock ?? Date.now() / 1000); if (n.in > 0) return null; const w = T.where(n.id, Date.now() / 1000); return w.open && w.left > 8 ? n.id : null`); if (w) break; await sleep(500); }
  await ev(`const f = M.dock('ns', 'north_avenue', 1), p = T.out(f, 0, 0, 10); A.pos.set(p.x, M.Y0 + p.y, p.z); A.vel.set(0, 0, 0); A.yaw = A.camYaw = f.yaw; return 1`);
  await sleep(1000);
  log('aboard', await st(), await useText());
  await page.keyboard.down('KeyD');
  const legs = [];
  for (let i = 0; i < 8; i++) { await sleep(120); legs.push(await ev(`const b = A.body; return { legs: !!b?.legs, over: b?.over ? (b.over === b.legs ? 'legs' : 'hold') : null }`)); }
  await shot(page, 'home_2_aboard_strafing');
  await page.keyboard.up('KeyD');
  log('legs aboard', legs);
  const hud2 = await ev(`const v = (q) => { const e = document.querySelector(q); return e && e.offsetParent ? e.innerText.replace(/\\s+/g, ' ').slice(0, 60) : null; }; return { bars: v('.pb-bars'), cards: v('.pb-cards'), spray: v('.pb-spray') }`);
  log('hud aboard', hud2, await st());
  await ev(`c.activity.stop(); return 1`);   // what Quit in the pause menu does
  await sleep(3000);
  const a2 = await after();
  log('after quit aboard', a2);
  await shot(page, 'home_2b_after_quit_aboard');
  results.push(['legs aboard', legs.some((l) => l.legs)], ['quit aboard -> home', home(a2)]);

  log('RESULTS', results);
  log('RESULT', results.every((r) => r[1]) ? 'PASS' : 'FAIL');
  log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e)).slice(0, 12));
};
