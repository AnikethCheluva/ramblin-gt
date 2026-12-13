// A party round on a local server: A hosts, B joins, the round starts; C joins late; A leaves mid-round and B runs it.
import { pilot } from './pilot.mjs';
export default async ({ open, sleep, shot, log }) => {
  const q = 'play&paintfast&hour=15&q=medium';
  const up = (p) => p.waitForFunction(() => window.rb.ctx.multiplayer?.net?.up && window.rb.ctx.party, null, { timeout: 60000 });
  const A = await open(q), B = await open(q);
  await up(A); await up(B);
  const st = (p) => p.ev(`return { s: c.paint.debug.state?.() || null, host: !!c.party?.isHost, playing: !!c.party?.playing, on: !!c.paint.game?.on, id: c.multiplayer.net.id }`);
  await A.ev(`c.party.create('paint', 4, 0); return 1`);
  let pid = null;
  for (let i = 0; i < 50 && !pid; i++) { await sleep(200); pid = await B.ev(`return c.party.list.find((p) => p.game === 'paint')?.id ?? null`); }
  log('party', pid);
  await B.ev(`c.party.join(${pid}); return 1`);
  for (let i = 0; i < 50; i++) { await sleep(200); if ((await A.ev(`return c.party.mine?.members.length`)) === 2) break; }
  await A.ev(`c.party.start(); return 1`);
  for (let i = 0; i < 60; i++) { await sleep(300); if ((await A.ev(`return !!c.paint.game?.on`)) && (await B.ev(`return !!c.paint.game?.on`))) break; }
  log('A', await st(A)); log('B', await st(B));
  // the countdown: the host must stay the host (it sends a beat while the round's clock is under 0)
  const hosts = new Set();
  for (let i = 0; i < 18; i++) { await sleep(500); hosts.add(await A.ev(`return c.party.mine?.host`)); }
  log('hosts during the countdown', [...hosts], 'A is', (await st(A)).id);
  await shot(A, 'party_A_hive');
  // both play the first stretch
  await Promise.all([pilot(A, 12000, { log, name: 'A' }), pilot(B, 12000, { log, name: 'B' })]);
  log('A', await st(A)); log('B', await st(B));
  // C comes late
  const C = await open(q);
  await up(C);
  await C.ev(`c.party.join(${pid}); return 1`);
  for (let i = 0; i < 60; i++) { await sleep(300); if (await C.ev(`return !!c.paint.game?.on`)) break; }
  await sleep(3000);
  log('C late', await st(C));
  await shot(C, 'party_C_late');
  await Promise.all([pilot(A, 15000, { log, name: 'A' }), pilot(B, 15000, { log, name: 'B' }), pilot(C, 15000, { log, name: 'C' })]);
  log('C', await st(C));
  await shot(B, 'party_B_play');
  // the host leaves
  const before = await st(B), aMe = (await st(A)).s?.me ?? -1;
  await A.ev(`c.party.leave(); return 1`);
  await A.close();
  for (let i = 0; i < 40; i++) { await sleep(500); if ((await B.ev(`return !!c.party.isHost`))) break; }
  await sleep(2000);
  const after = await st(B), cafter = await st(C);
  log('after host left B', after, 'C', cafter, 'before', before.s?.t);
  // A left up: its jacket goes to a bot after 3 s (it can be painted, and its squad does not win by default)
  await sleep(4000);
  log('A\'s jacket on B', await B.ev(`const W = c.paint.debug.W(), J = W.jackets[${aMe}]; return { aMe: ${aMe}, roster: W.roster.map((r) => r.j), life: J.life, bot: J.bot, pos: c.paint.debug.pos(${aMe}) }`));
  await Promise.all([pilot(B, 200000, { log, name: 'B' }), pilot(C, 200000, { log, name: 'C' })]);
  await sleep(4000);
  await shot(B, 'party_B_end'); await shot(C, 'party_C_end');
  for (const [n, p] of [['B', B], ['C', C]]) log('end', n, await p.ev(`return { on: !!c.paint.game?.on, card: document.body.innerText.match(/(LAST JACKET STANDING!|#\\d+ of \\d+|Round over)[^]{0,160}/)?.[0] || null }`), p.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e)).slice(0, 10));
};
