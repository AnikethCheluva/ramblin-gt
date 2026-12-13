// A 3-browser party round on a local server (Duos): A hosts, B lags 150 ms; C joins late with 250 ms; one scooter and one marker
// for two hands at once; forgeries from 2 km (hit, wall, seat, throw, gear out of nothing) that must be refused; the host leaves
// while driving; the round runs out of time with two squads up (both get a place); what is left after the round.
//   PORT=5291 MP=28691 OUT=out/final node test/paint_drive.mjs test/paint_runs/final_party.mjs
import { pilot } from './pilot.mjs';
export default async ({ open, sleep, shot, log }) => {
  const q = 'play&hour=15&q=low';
  const up = async (p) => { await p.waitForFunction(() => window.rb.ctx.multiplayer?.net?.up && window.rb.ctx.party, null, { timeout: 90000 }); if (p.lag) await p.evaluate((L) => { window.__lag = L; }, p.lag); };
  const P = { A: await open(q), B: await open(q, { lag: 150 }) };
  for (const p of Object.values(P)) await up(p);
  const ev = (p, b) => p.ev(b).catch((e) => 'ERR ' + String(e).slice(0, 200));
  const st = (p) => ev(p, `const s = c.paint.debug.state?.(); return s && { t: +s.t.toFixed(1), mode: s.mode, am: c.avatar.mode, life: s.life, clean: Math.round(s.clean), me: s.me, alive: s.alive, host: !!c.party.isHost, slots: s.slots.map((x) => x?.code ?? 0), roster: s.roster, x: Math.round(s.x), z: Math.round(s.z), winner: s.winner, phase: s.phase }`);
  const all = async (tag) => { const o = {}; for (const [k, p] of Object.entries(P)) o[k] = await st(p); log(tag, o); return o; };
  const host = async () => { for (const [k, p] of Object.entries(P)) if (await ev(p, `return !!c.party.isHost && !!c.party.playing`) === true) return k; return null; };
  const press = (p, key, ms = 120) => (async () => { await p.keyboard.down(key); await sleep(ms); await p.keyboard.up(key); })();
  const errs = () => Object.fromEntries(Object.entries(P).map(([k, p]) => [k, p.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e)).slice(0, 8)]));

  await ev(P.A, `c.party.create('paint', 4, 0); return 1`);
  let pid = null;
  for (let i = 0; i < 50 && pid == null; i++) { await sleep(200); pid = await ev(P.B, `return c.party.list.find((p) => p.game === 'paint')?.id ?? null`); }
  await ev(P.B, `c.party.join(${pid}); return 1`);
  for (let i = 0; i < 50; i++) { await sleep(200); if ((await ev(P.A, `return c.party.mine?.members.length`)) === 2) break; }
  await ev(P.A, `c.party.start(); return 1`);
  const hosts = new Set();
  for (let i = 0; i < 40; i++) {
    hosts.add(await ev(P.A, `return c.party.mine?.host`));
    const a = await st(P.A), b = await st(P.B);
    if (a?.t > 1 && b?.t > 1) break;
    await sleep(400);
  }
  log('S0 hosts through the countdown', [...hosts], 'A id', await ev(P.A, 'return c.multiplayer.net.id'));
  await all('S0');

  // S1: A (host) and B (lagged) reach for one scooter at once
  const v0 = await ev(P.A, `const v = c.paint.debug.W().vehicles[0]; return { x: v.x, z: v.z }`);
  await ev(P.A, `c.paint.debug.land(${v0.x + 1.6}, ${v0.z}); return 1`);
  await ev(P.B, `c.paint.debug.land(${v0.x - 1.6}, ${v0.z}); return 1`);
  await sleep(2500);
  await Promise.all([press(P.A, 'KeyQ'), press(P.B, 'KeyQ')]);
  await sleep(600);
  for (const k of ['A', 'B']) log('S1 +0.6s', k, await ev(P[k], `const W = c.paint.debug.W(); return { am: c.avatar.mode, d0: W.vehicles[0].driver, me: c.paint.debug.state().me }`));
  await sleep(2500);
  for (const k of ['A', 'B']) log('S1 +3s', k, await ev(P[k], `const W = c.paint.debug.W(); return { am: c.avatar.mode, d0: W.vehicles[0].driver }`));
  for (const k of ['A', 'B']) if (/pb_/.test(await ev(P[k], 'return c.avatar.mode'))) await press(P[k], 'KeyQ');
  await sleep(1500);
  for (const k of ['A', 'B']) log('S1 out', k, await ev(P[k], `const W = c.paint.debug.W(); return { am: c.avatar.mode, d0: W.vehicles[0].driver }`));

  // S2: C joins late, lagged
  P.C = await open(q, { lag: 250 });
  await up(P.C);
  log('S2 t at C join', (await st(P.A))?.t);
  await ev(P.C, `c.party.join(${pid}); return 1`);
  for (let i = 0; i < 60; i++) { await sleep(300); if (await ev(P.C, `return !!c.paint.game?.on`) === true) break; }
  await sleep(5000);
  await all('S2 C late');
  await shot(P.C, 'party_C_late');
  if (/hive/.test((await st(P.C))?.mode || '')) { await press(P.C, 'Space'); await sleep(500); }
  await ev(P.C, `c.paint.debug.land(${v0.x}, ${v0.z + 40}); return 1`);
  await sleep(2500);

  // S3: B and C (both members, both lagged) reach for scooter 2 at once
  const v2 = await ev(P.A, `const v = c.paint.debug.W().vehicles[2]; return { x: v.x, z: v.z }`);
  await ev(P.B, `c.paint.debug.land(${v2.x + 1.6}, ${v2.z}); return 1`);
  await ev(P.C, `c.paint.debug.land(${v2.x - 1.6}, ${v2.z}); return 1`);
  await sleep(3000);
  await Promise.all([press(P.B, 'KeyQ'), press(P.C, 'KeyQ')]);
  await sleep(500);
  for (const k of ['A', 'B', 'C']) log('S3 +0.5s', k, await ev(P[k], `const W = c.paint.debug.W(); return { am: c.avatar.mode, d2: W.vehicles[2].driver, me: c.paint.debug.state().me }`));
  await sleep(3000);
  for (const k of ['A', 'B', 'C']) log('S3 +3.5s', k, await ev(P[k], `const W = c.paint.debug.W(); return { am: c.avatar.mode, d2: W.vehicles[2].driver }`));
  for (const k of ['B', 'C']) if (/pb_/.test(await ev(P[k], 'return c.avatar.mode'))) await press(P[k], 'KeyQ');
  await sleep(1500);

  // S4: one marker, two hands: B and C (members), then A (host) and B
  const spotQ = (skip) => `const R = await import('./src/modules/paint_rules.js'), W = c.paint.debug.W(), seed = W.seed; for (let s = 0; s < R.L_LOOT; s++) { const code = R.roll(seed, s); if (code && R.isMarker(R.kindOf(code)) && !W.taken[s] && ![${skip}].includes(s) && Math.hypot(R.LOOT[s*3], R.LOOT[s*3+1]) < 600) return { s, x: R.LOOT[s*3], z: R.LOOT[s*3+1], code }; } return null`;
  for (const [X, Y, skip] of [['B', 'C', ''], ['A', 'B', 'S']]) {
    const spot = await ev(P.A, spotQ(skip === 'S' ? (globalThis.__s ?? -1) : -1));
    globalThis.__s = spot.s;
    await ev(P[X], `c.paint.debug.land(${spot.x + 0.6}, ${spot.z}); return 1`);
    await ev(P[Y], `c.paint.debug.land(${spot.x - 0.6}, ${spot.z}); return 1`);
    await sleep(2000);
    const before = {}; for (const k of [X, Y]) before[k] = await ev(P[k], `return c.paint.debug.state().slots.map((s) => s?.code ?? 0)`);
    await Promise.all([press(P[X], 'KeyQ'), press(P[Y], 'KeyQ')]);
    await sleep(3500);
    for (const k of ['A', 'B', 'C']) log('S4', X + Y, spot.s, spot.code, k, 'before', before[k] || null, await ev(P[k], `return { slots: c.paint.debug.state().slots.map((s) => s?.code ?? 0), taken: c.paint.debug.W().taken[${spot.s}] }`));
  }

  // S5: forgeries from far away: B goes 2 km off, then paints C, puts a Banner on C, takes a far scooter's seat
  await ev(P.B, `c.paint.debug.land(2600, 1500); return 1`);
  await sleep(2500);
  const cj = await ev(P.C, 'return c.paint.debug.state().me'), bj = await ev(P.B, 'return c.paint.debug.state().me');
  const cp = await ev(P.C, 'return { x: c.avatar.pos.x, z: c.avatar.pos.z, clean: c.paint.debug.state().clean }');
  log('S5 C before', cp, 'B at', await ev(P.B, 'return [Math.round(c.avatar.pos.x), Math.round(c.avatar.pos.z)]'));
  await ev(P.B, `c.party.send('hit', [${cj}, 150, 9, 0, ${bj}], 'all'); return 1`);
  await ev(P.B, `c.party.send('wall', [${Math.round(cp.x * 5)}, ${Math.round(cp.z * 5)}, 0], 'all'); return 1`);
  await ev(P.B, `c.party.send('seat', [10, 0], 'host'); return 1`);
  await ev(P.B, `c.party.send('throw', [${Math.round(cp.x * 10)}, 30, ${Math.round(cp.z * 10)}, 0, 10, 0, ${bj}], 'all'); return 1`);
  await ev(P.B, `c.party.send('drop', [13000, 7500, 36, 36, 36, 0], 'host'); return 1`);   // three Grad Theodolites at B's feet, never given
  await sleep(2500);
  log('S5 C after', await ev(P.C, 'return { clean: Math.round(c.paint.debug.state().clean), banner: c.collide.shapesAt(c.avatar.pos.x, c.avatar.pos.z).map((s) => s.id).filter((i) => /paint/.test(String(i))) }'));
  log('S5 items at B (none made of nothing)', await ev(P.B, 'return c.paint.debug.items(6)'));
  log('S5 scooter 10 on host', await ev(P.A, `const v = c.paint.debug.W().vehicles[10]; return { driver: v.driver, x: Math.round(v.x), z: Math.round(v.z) }`), 'B jacket+1', bj + 1);

  // S6: A (host) drives scooter 0, then leaves the party and closes
  const v0n = await ev(P.A, `const v = c.paint.debug.W().vehicles[0]; return { x: v.x, z: v.z, d: v.driver }`);
  await ev(P.A, `c.paint.debug.land(${v0n.x + 1.2}, ${v0n.z}); return 1`);
  await sleep(1500); await press(P.A, 'KeyQ'); await sleep(1500);
  await P.A.keyboard.down('KeyW'); await sleep(2000); await P.A.keyboard.up('KeyW');
  const aj = await ev(P.A, 'return c.paint.debug.state().me');
  log('S6 A before leaving', await st(P.A), 'v0 on B', await ev(P.B, `const v = c.paint.debug.W().vehicles[0]; return { d: v.driver }`));
  log('errors before A leaves', errs());
  await ev(P.A, `c.party.leave(); return 1`);
  await P.A.close(); delete P.A;
  let H = null; for (let i = 0; i < 30 && !H; i++) { await sleep(500); H = await host(); }
  log('S6 new host', H);
  await sleep(5000);
  for (const k of Object.keys(P)) log('S6 after', k, await st(P[k]), await ev(P[k], `const W = c.paint.debug.W(), J = W.jackets[${aj}]; return { aj: ${aj}, roster: W.roster.map((r) => r.j), life: J.life, bot: J.bot, keeper: J.keeper, pos: c.paint.debug.pos(${aj}), v0: W.vehicles[0].driver }`));

  // S7: play a little, then on to the end
  await Promise.all(Object.entries(P).map(([k, p]) => pilot(p, 15000, { log, name: k })));
  await all('S7');
  // to the time-out with two squads up: everybody still up of the members stands in the last circle's middle, out of harm
  const W0 = await ev(P[H], `const W = c.paint.debug.W(), L = W.R[W.R.length - 1]; return { x: L.x, z: L.z }`);
  for (const [k, p] of Object.entries(P)) await ev(p, `if (c.paint.debug.state().life === 0) { c.paint.debug.land(${W0.x} + ${k === 'B' ? 3 : -3}, ${W0.z}); } return 1`);
  await ev(P[H], `c.paint.debug.fast(700); return 1`);
  for (let i = 0; i < 60; i++) {
    await sleep(3000);
    const on = await Promise.all(Object.values(P).map((p) => ev(p, 'return !!c.paint.game?.on')));
    if (!on.some((x) => x === true)) break;
    if (i % 5 === 0) await all('S7 wait');
  }
  await sleep(3500);
  for (const [k, p] of Object.entries(P)) { await shot(p, `party_end_${k}`); log('end', k, await ev(p, `return { on: !!c.paint.game?.on, card: document.body.innerText.match(/(LAST JACKET STANDING!|SQUAD WINS!|#\\d+ of \\d+|Round over)[^]{0,200}/)?.[0] || null }`)); }

  // S8: what the round left behind
  for (const [k, p] of Object.entries(P)) log('S8 left', k, await ev(p, `
    const lay = ['traffic', 'highway', 'stingers', 'streetcar', 'npcs'].map((l) => { const o = c.layers.get(l); return o ? l + ':' + o.visible + ':' + !!o.parent : l + ':none'; });
    return { act: c.activity?.name ?? null, keys: !!c.input.state.keys, overlay: !!c.mapOverlay, fit: !!c.mapFit, mode: c.avatar.mode, buff: c.avatar.buffs.has('paint'),
      inter: [...c.interact.items()].filter((i) => /^paint:/.test(i.id)).map((i) => i.id), hud: document.querySelector('.pb-hud')?.hidden, pbOn: document.body.classList.contains('pb-on'),
      props: c.paintStage?.props.count, splats: c.paintStage?.splats.count, hive: c.paintStage?.hive.visible, wall: c.paintStage?.wall.visible,
      paintCol: (() => { let n = 0; c.collide.forEach?.((s) => { if (/^paint/.test(String(s.id))) n++; }); return n; })(), quality: c.quality.traffic, lay, objVisible: c.avatar.object.visible, playing: c.party.playing };`));
  // S9: walk after the round
  for (const [k, p] of Object.entries(P)) { await ev(p, `document.querySelector('.rb-res-act button:last-child')?.click(); return 1`); }
  await sleep(1000);
  for (const [k, p] of Object.entries(P)) { const a = await ev(p, 'return [c.avatar.pos.x, c.avatar.pos.z]'); await p.keyboard.down('KeyW'); await sleep(1500); await p.keyboard.up('KeyW'); const b = await ev(p, 'return [c.avatar.pos.x, c.avatar.pos.z, c.avatar.mode, c.state]'); log('S9 walk', k, a, b); }
  log('errors', errs());
};
