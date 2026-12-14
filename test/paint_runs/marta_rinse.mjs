// One E press does one thing (Duos, seed 900): 1) at a station's street door with a splatted squadmate beside me (a kept bot, drawn
// on the canopy over the door) the [E] line offers the rinse and holding E rinses without going in; 2) on a platform beside a splatted
// squadmate in a car standing there, holding E rinses without boarding. Then the same door with nobody to rinse still goes in.
export default async ({ open, sleep, shot, log }) => {
  const page = await open('play&hour=13&q=high');
  const ev = (s) => page.ev(`const M = await import('/src/modules/paint_marta.js'), T = await import('/src/marta/time.js'), d = c.paint.debug, A = c.avatar; const now = () => Date.now() / 1000; ${s}`);
  const useText = () => ev(`const u = document.querySelector('.pb-use'); return u && u.offsetParent ? u.innerText : ''`);
  const results = [];
  const hold = async (mate, n) => {
    await page.keyboard.down('KeyE');
    const s = [];
    for (let i = 0; i < n; i++) { await sleep(300); s.push(await ev(`return { inside: c.inside?.key || null, train: c.marta?.train || null, pc: d.state().pc, use: document.querySelector('.pb-use')?.innerText || '', mate: d.jacket(${mate}).life }`)); }
    await page.keyboard.up('KeyE');
    return s;
  };
  await ev(`c.paint.start({ opt: 4, seed: 900 }); return 1`);
  for (let i = 0; i < 80 && (await ev(`return d.state?.()?.t ?? -1`)) < 1; i++) await sleep(300);
  const mate = await ev(`const W = d.W(), me = d.state().me; return W.jackets.findIndex((J, i) => i !== me && J.team === W.jackets[me].team)`);

  // 1) the street door
  const q = await ev(`const q = c.anchors.martaDoors.find((q) => q.stop === 'north_avenue'); const x = q.x + Math.sin(q.yaw) * 1.3, z = q.z - Math.cos(q.yaw) * 1.3;
    d.land(x, z); A.pos.set(x, q.pos.y + 0.05, z); A.vel.set(0, 0, 0); A.yaw = A.camYaw = q.yaw + Math.PI; return { x: q.x, z: q.z, y: q.pos.y }`);
  await sleep(500);
  await ev(`A.pos.set(${q.x}, ${q.y} + 0.05, ${q.z}); A.vel.set(0, 0, 0); d.under(${mate}, 'north_avenue', { ph: 'off', net: 'ns', dir: 1, s: 1, lx: 0, lz: 0, stay: 1e4 });
    const J = d.jacket(${mate}); J.u = null; J.pc = 0; J.landed = true; J.x = A.pos.x + 0.8; J.z = A.pos.z; J.life = 1; J.grit = 999; return 1`);   // landed beside me: a kept bot
  await sleep(1200);
  const door = { use: await useText(), cur: await ev(`return c.interact.current?.label || null`), dy: await ev(`const p = d.pos(${mate}); return p && +(p.y - A.pos.y).toFixed(2)`) };
  log('door', door);
  await shot(page, 'rinse_1_door');
  const s1 = await hold(mate, 24);
  await sleep(800);
  const a1 = await ev(`return { inside: c.inside?.key || null, mate: d.jacket(${mate}).life }`);
  log('holding E at the door', s1, 'after', a1);
  await shot(page, 'rinse_2_door_after');
  results.push(['door: [E] Rinse offered', /Rinse/.test(door.use)], ['door: E rinsed, did not go in', a1.mate === 0 && !a1.inside && s1.every((x) => !x.inside)]);

  // 3) nobody to rinse: the same door still goes in on E
  await sleep(1500);
  log('door, nobody to rinse', await useText());
  await page.keyboard.press('KeyE');
  for (let i = 0; i < 40 && !(await ev(`return c.inside?.key || null`)); i++) await sleep(250);
  results.push(['door: E goes in when nobody needs a rinse', (await ev(`return c.inside?.key || null`)) === 'marta']);
  await sleep(1000);

  // 2) a squadmate in a car standing at the platform, me beside them on the platform
  for (let i = 0; i < 400; i++) { const ok = await ev(`const n = T.next('ns', 'north_avenue', 1, now()); if (n.in > 0) return null; const w = T.where(n.id, now()); return w.open && w.left > 18`); if (ok) break; await sleep(500); }
  await ev(`const f = M.dock('ns', 'north_avenue', 1), p = T.out(f, 0, 0, T.DOORS_Z[6]); A.pos.set(p.x, M.Y0 + p.y, p.z); A.vel.set(0, 0, 0); return 1`);
  await sleep(1000);
  const tr = await ev(`return c.marta.train`);
  await ev(`d.under(${mate}, 'north_avenue', { ph: 'car', tr: '${tr}', lx: M.dock('ns', 'north_avenue', 1).sides[0] * 0.4, lz: T.DOORS_Z[6], n: 9, at: 'north_avenue' }); const J = d.jacket(${mate}); J.life = 1; J.grit = 999; return 1`);
  await sleep(800);
  await ev(`const p = d.pos(${mate}); const f = M.dock('ns', 'north_avenue', 1), s = f.sides[0], door = T.out(f, s * 1.0, 0, T.DOORS_Z[6]);
    const dx = door.x - p.x, dz = door.z - p.z, L = Math.hypot(dx, dz) || 1; A.pos.set(p.x + dx / L * 1.2, p.y, p.z + dz / L * 1.2); A.vel.set(0, 0, 0); return 1`);
  await sleep(1000);
  const car = { use: await useText(), cur: await ev(`return c.interact.current?.label || null`), pc: await ev(`return d.state().pc`) };
  log('platform', car);
  await shot(page, 'rinse_3_mate_in_car');
  const s2 = await hold(mate, 24);
  await sleep(800);
  const a2 = await ev(`return { train: c.marta?.train || null, pc: d.state().pc, mate: d.jacket(${mate}).life }`);
  log('holding E on the platform', s2, 'after', a2);
  await shot(page, 'rinse_4_car_after');
  results.push(['platform: [E] Rinse offered', /Rinse/.test(car.use)], ['platform: E rinsed, did not board', a2.mate === 0 && !a2.train && s2.every((x) => !x.train)]);

  const errors = page.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e));
  results.push(['no page errors', !errors.length]);
  for (const [n, ok] of results) log(ok ? 'ok  ' : 'FAIL', n);
  log(results.every((r) => r[1]) ? 'PASS' : 'FAIL', errors.slice(0, 8));
  await ev(`c.paint.game?.stop(); return 1`);
};
