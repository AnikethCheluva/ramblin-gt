// A solo round on a shared server is a world of one: A and B stand together, A plays solo, neither sees the other
// (body, name tag, map) until the round ends; then a party of two sees only its own members. Local server (MP=...).
export default async ({ open, sleep, shot, log }) => {
  const q = 'play&paintfast&hour=15&q=medium';
  const up = (p) => p.waitForFunction(() => window.rb.ctx.multiplayer?.net?.up && window.rb.ctx.party, null, { timeout: 60000 });
  const A = await open(q), B = await open(q), C = await open(q);
  await up(A); await up(B); await up(C);
  // all three on Tech Green, a few metres apart
  for (const [p, dx] of [[A, 0], [B, 4], [C, -4]]) await p.ev(`c.avatar.pos.set(${dx} + 20, c.avatar.pos.y, -200); return 1`);
  await sleep(3000);
  // who this page draws: the other players' bodies (visible all the way up), and the players on its map
  const sees = (p) => p.ev(`const out = []; c.scene.traverse((o) => { if (o.name !== 'remote-player') return; let v = true; for (let a = o; a; a = a.parent) v &&= a.visible; out.push(v); });
    return { bodies: out.filter(Boolean).length, map: c.multiplayer.shown.length, mode: c.avatar.mode }`);
  const all = async (what) => log(what, 'A', await sees(A), 'B', await sees(B), 'C', await sees(C));
  await all('free play');
  // A plays solo
  await A.ev(`c.paint.start({ opt: 0, seed: 77 }); return 1`);
  for (let i = 0; i < 40 && !(await A.ev(`return !!c.paint.game?.on`)); i++) await sleep(300);
  await sleep(4000);
  await all('A solo, aboard');
  await A.ev(`const n = c.paint.debug.near(); c.paint.debug.land(n ? n.x : 20, n ? n.z : -200); return 1`);
  await sleep(1500);
  await A.ev(`c.avatar.pos.set(20, c.avatar.pos.y, -200); return 1`);
  await sleep(3000);
  await all('A solo, on foot beside B and C');
  await shot(B, 'alone_B_sees');
  await shot(A, 'alone_A_sees');
  // B plays solo too: two worlds of one
  await B.ev(`c.paint.start({ opt: 0, seed: 78 }); return 1`);
  for (let i = 0; i < 40 && !(await B.ev(`return !!c.paint.game?.on`)); i++) await sleep(300);
  await sleep(3000);
  await all('A and B each solo');
  // the rounds end: everyone is back
  await A.ev(`c.paint.game.stop(); return 1`); await B.ev(`c.paint.game.stop(); return 1`);
  await sleep(3000);
  for (const [p, dx] of [[A, 0], [B, 4]]) await p.ev(`c.avatar.pos.set(${dx} + 20, c.avatar.pos.y, -200); return 1`);
  await sleep(3000);
  await all('after the rounds');
  // a party of A and B: they see each other, not C; C does not see them
  await A.ev(`c.party.create('paint', 4, 0); return 1`);
  let pid = null;
  for (let i = 0; i < 50 && !pid; i++) { await sleep(200); pid = await B.ev(`return c.party.list.find((p) => p.game === 'paint')?.id ?? null`); }
  await B.ev(`c.party.join(${pid}); return 1`);
  for (let i = 0; i < 50; i++) { await sleep(200); if ((await A.ev(`return c.party.mine?.members.length`)) === 2) break; }
  await A.ev(`c.party.start(); return 1`);
  for (let i = 0; i < 60; i++) { await sleep(300); if ((await A.ev(`return !!c.paint.game?.on`)) && (await B.ev(`return !!c.paint.game?.on`))) break; }
  await sleep(4000);
  await all('party A+B aboard');
  for (const p of [A, B]) await p.ev(`c.paint.debug.land(20, -200); return 1`);
  await sleep(4000);
  await all('party A+B on foot');
  await shot(C, 'alone_C_sees');
  for (const [n, p] of [['A', A], ['B', B], ['C', C]]) log('errors', n, p.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e)).slice(0, 6));
};
