// Two players in a party round (local server): A sees B's marker in B's hands (multiplayer.js net.body), barrel up, then shouldered
// for half a second after B fires; the hooks go when the round ends. For test/paint_drive.mjs:
//   OUT=out/guns PORT=5391 MP=28691 node test/paint_drive.mjs test/paint_runs/guns_peers.mjs
export default async ({ open, sleep, shot, log }) => {
  const q = 'play&paintfast&hour=15&q=medium';
  const up = (p) => p.waitForFunction(() => window.rb.ctx.multiplayer?.net?.up && window.rb.ctx.party, null, { timeout: 60000 });
  const A = await open(q), B = await open(q);
  await up(A); await up(B);
  await A.ev(`c.party.create('paint', 4, 0); return 1`);
  let pid = null;
  for (let i = 0; i < 50 && !pid; i++) { await sleep(200); pid = await B.ev(`return c.party.list.find((p) => p.game === 'paint')?.id ?? null`); }
  await B.ev(`c.party.join(${pid}); return 1`);
  for (let i = 0; i < 50; i++) { await sleep(200); if ((await A.ev(`return c.party.mine?.members.length`)) === 2) break; }
  await A.ev(`c.party.start(); return 1`);
  for (let i = 0; i < 60; i++) { await sleep(300); if ((await A.ev(`return !!c.paint.game?.on`)) && (await B.ev(`return !!c.paint.game?.on`))) break; }
  await sleep(3000);
  await A.ev(`c.paint.debug.land(-12, 20); return 1`); await B.ev(`c.paint.debug.land(-11, 15); return 1`);
  await sleep(5000);
  // on Tech Green, facing each other 5 m apart; the game's own camera behind A (rb.cam would pose the students after the props upload)
  await A.ev(`c.avatar.pos.x = -12; c.avatar.pos.z = 20; c.avatar.yaw = c.avatar.camYaw = Math.atan2(1, 5); c.avatar.camPitch = -0.08; c.paint.debug.give(4 * 8 + 4); return 1`);
  await B.ev(`c.avatar.pos.x = -11; c.avatar.pos.z = 15; c.avatar.yaw = c.avatar.camYaw = Math.atan2(-1, -5); c.paint.debug.give(2 * 8 + 3); return 1`);
  await sleep(2500);
  const seen = () => A.ev(`const p = c.multiplayer.players[0], s = p && c.multiplayer.net.body(p.id), h = s?.paintHold;
    return { mode: p?.mode, held: h?.f === c.frame ? h.k : 0, aim: +(s?.aimW ?? 0).toFixed(2) }`);
  log('A sees B', await seen());
  await shot(A, 'peer_ready');
  await B.keyboard.down('KeyF'); await sleep(80); await B.keyboard.up('KeyF');
  await sleep(350);
  log('B fired', await seen());
  await shot(A, 'peer_fired');
  await sleep(1500);
  log('later', await seen());
  await A.ev(`c.paint.game.stop(); return 1`); await sleep(500);
  log('after the round', await A.ev(`const s = c.multiplayer.net.body(c.multiplayer.players[0]?.id); return { peerHook: !!s?.over, myHook: !!c.avatar.body.over }`));
  for (const [n, p] of [['A', A], ['B', B]]) log('errors', n, p.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e)).slice(0, 6));
};
