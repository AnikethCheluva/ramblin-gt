// A party round where one rides MARTA (local server, MP=...): A and B land at North Avenue; A goes down while B stays up; A
// boards and rides a stop; B sees A's pc and A on the line, the street
// does not see A; A comes up at the next station; A goes down again and the round ends with A below. C (not in the party) never
// sees either.
export default async ({ open, sleep, shot, log }) => {
  const q = 'play&hour=13&q=medium';
  const up = (p) => p.waitForFunction(() => window.rb.ctx.multiplayer?.net?.up && window.rb.ctx.party, null, { timeout: 60000 });
  const A = await open(q), B = await open(q), C = await open(q);
  await up(A); await up(B); await up(C);
  const pre = `const M = await import('/src/modules/paint_marta.js'), T = await import('/src/marta/time.js'), d = c.paint.debug, A = c.avatar;`;
  const ev = (p, s) => p.ev(pre + s);
  const st = (p) => ev(p, `const s = d.state(); return s && { t: Math.round(s.t), mode: s.mode, life: s.life, me: s.me, pc: s.pc, host: s.host, inside: c.inside?.key || null, train: c.marta?.train || null, y: Math.round(A.pos.y), pose: c.activity?.pose || null }`);
  // who page p draws, and what its world knows of jacket j (pc) and of the player with id
  const view = (p, j, id) => ev(p, `const out = []; c.scene.traverse((o) => { if (o.name !== 'remote-player') return; let v = true; for (let a = o; a; a = a.parent) v &&= a.visible; out.push(v); });
    const pl = c.multiplayer.players.find((x) => x.id === '${id}'), W = d.W?.();
    return { bodies: out.filter(Boolean).length, mode: pl?.mode || null, at: pl && [Math.round(pl.x), Math.round(pl.z)], onMap: c.multiplayer.shown.some((x) => x.id === '${id}'), pc: W ? W.jackets[${j}]?.pc : null }`);
  await A.ev(`c.party.create('paint', 4, 0); return 1`);
  let pid = null;
  for (let i = 0; i < 50 && !pid; i++) { await sleep(200); pid = await B.ev(`return c.party.list.find((p) => p.game === 'paint')?.id ?? null`); }
  await B.ev(`c.party.join(${pid}); return 1`);
  for (let i = 0; i < 50; i++) { await sleep(200); if ((await A.ev(`return c.party.mine?.members.length`)) === 2) break; }
  await A.ev(`c.party.start(); return 1`);
  for (let i = 0; i < 80; i++) { await sleep(300); if ((await A.ev(`return (c.paint.debug.state?.()?.t ?? -1) > 1`)) && (await B.ev(`return !!c.paint.game?.on`))) break; }
  const aId = await A.ev(`return c.multiplayer.net.id`), aJ = (await st(A)).me;
  // both on foot at the North Ave door; C (free play) beside them
  const door = `const q = c.anchors.martaDoors.find((q) => q.stop === 'north_avenue'), x = q.x + Math.sin(q.yaw) * 1.3, z = q.z - Math.cos(q.yaw) * 1.3;`;
  await ev(A, `${door} d.land(x, z); A.pos.set(x, q.pos.y + 0.05, z); A.vel.set(0, 0, 0); return 1`);
  await ev(B, `${door} d.land(x + 3, z); A.pos.set(x + 3, q.pos.y + 0.05, z); A.vel.set(0, 0, 0); return 1`);
  await ev(C, `${door} A.pos.set(x - 3, q.pos.y + 0.05, z); return 1`);
  await sleep(3000);
  log('A', await st(A), 'B', await st(B));
  log('B sees A (both up)', await view(B, aJ, aId), 'C sees', await view(C, aJ, aId));
  await ev(A, `${door} A.pos.set(x, q.pos.y + 0.05, z); A.vel.set(0, 0, 0); return 1`);
  await sleep(600);
  await A.keyboard.press('KeyE');
  for (let i = 0; i < 40 && !(await A.ev(`return c.inside?.key || null`)); i++) await sleep(250);
  await ev(A, `const f = M.dock('ns', 'north_avenue', 1), p = T.out(f, f.sides[0] * 2.5, 0, 8); A.pos.set(p.x, M.Y0 + p.y, p.z); A.vel.set(0, 0, 0); return 1`);
  await sleep(3000);
  log('A down', await st(A), 'B sees', await view(B, aJ, aId), 'C sees', await view(C, aJ, aId));
  await shot(B, 'party_B_street_A_below');
  // the next train south: A boards; B stays up
  for (let i = 0; i < 400; i++) { const n = await ev(A, `const n = T.next('ns', 'north_avenue', 1, Date.now() / 1000); if (n.in > 0) return null; const w = T.where(n.id, Date.now() / 1000); return w.open && w.left > 6 ? n.id : null`); if (n) break; await sleep(500); }
  await ev(A, `const f = M.dock('ns', 'north_avenue', 1), p = T.out(f, 0, 0, 10); A.pos.set(p.x, M.Y0 + p.y, p.z); A.yaw = A.camYaw = f.yaw; return 1`);
  await sleep(1000);
  const train = await A.ev(`return c.marta?.train || null`);
  for (let i = 0; i < 200; i++) { if ((await ev(A, `return T.where('${train}', Date.now() / 1000).kind`)) === 'run') break; await sleep(500); }
  await sleep(6000);
  log('A aboard', train, await st(A), 'B sees', await view(B, aJ, aId), 'C sees', await view(C, aJ, aId));
  await B.keyboard.press('KeyM'); await sleep(1200); await shot(B, 'party_B_map_A_on_the_line'); await B.keyboard.press('KeyM');
  await shot(A, 'party_A_aboard');
  // off at the next stop and up its first street door
  for (let i = 0; i < 300; i++) { const w = await ev(A, `const w = T.where('${train}', Date.now() / 1000); return w.kind === 'dwell' && w.open && w.stop !== 'north_avenue' && w.left > 6 ? w.stop : null`); if (w) break; await sleep(500); }
  const off = await ev(A, `const w = T.where('${train}', Date.now() / 1000), f = M.dock(w.net, w.stop, w.dir), p = T.out(f, f.sides[0] * 2.6, 0, 6); A.pos.set(p.x, M.Y0 + p.y, p.z); return w.stop`);
  await sleep(1500);
  const ex = await ev(A, `const D = await import('/src/marta/doors.js'); const it = [...c.interact.items()].find((q) => /^interiors:marta:exit/.test(q.id) && D.DOORS[+q.id.slice(20)]?.stop === '${off}'); A.pos.set(it.pos.x, it.pos.y, it.pos.z); A.vel.set(0, 0, 0); return it.label`);
  await sleep(900);
  await A.keyboard.press('KeyE');
  for (let i = 0; i < 40 && (await A.ev(`return c.inside?.key || null`)); i++) await sleep(250);
  await sleep(3000);
  log('A came up', off, ex, await st(A), 'B sees', await view(B, aJ, aId));
  // A goes down there again; the host (A) ends the round while A is below
  await ev(A, `const q = c.anchors.martaDoors.filter((q) => q.stop === '${off}').sort((a, b) => Math.hypot(a.x - A.pos.x, a.z - A.pos.z) - Math.hypot(b.x - A.pos.x, b.z - A.pos.z))[0];
    A.pos.set(q.x + Math.sin(q.yaw) * 1.3, q.pos.y + 0.05, q.z - Math.cos(q.yaw) * 1.3); A.vel.set(0, 0, 0); return 1`);
  await sleep(800);
  await A.keyboard.press('KeyE');
  for (let i = 0; i < 40 && !(await A.ev(`return c.inside?.key || null`)); i++) await sleep(250);
  await sleep(2000);
  log('A down again', await st(A), 'B sees', await view(B, aJ, aId));
  await A.ev(`c.paint.debug.end(); return 1`);
  for (let i = 0; i < 60 && ((await A.ev(`return !!c.paint.game?.on`)) || (await B.ev(`return !!c.paint.game?.on`))); i++) await sleep(300);
  await sleep(3000);
  const after = (p) => p.ev(`const A = c.avatar; return { inside: c.inside, activity: c.activity?.name || null, mask: c.camera.layers.mask, mode: A.mode, y: Math.round(A.pos.y), train: c.marta?.train || null, card: (document.querySelector('.rb-res-box')?.innerText || '').replace(/\\s+/g, ' ').slice(0, 60) }`);
  log('after the end A', await after(A), 'B', await after(B));
  await shot(A, 'party_A_after_end');
  for (const [n, p] of [['A', A], ['B', B], ['C', C]]) log('errors', n, p.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e)).slice(0, 8));
};
