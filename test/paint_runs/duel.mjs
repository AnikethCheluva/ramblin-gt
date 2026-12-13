// Can a person tag out a bot? One duel after another on Tech Green: the autopilot (autopilot.mjs: reaction, lead, bursts, the aim
// key) with one marker against one armed bot of a level, at the marker's range. Time to a tag-out either way, both sides' hit rates.
// REPS=2 by default. For test/paint_drive.mjs.
import { install, stop } from './autopilot.mjs';
const KINDS = [[1, 0, 25, 'Pop'], [2, 0, 25, 'Swarm'], [3, 0, 9, 'Bucket'], [4, 2, 45, 'Theodolite']], LEVELS = ['Freshman', 'Sophomore', 'Senior'];
export default async ({ open, sleep, log, shot }) => {
  const reps = +(process.env.REPS || 2), page = await open('play&hour=14');
  const rows = [];
  let bot = 0;
  for (let rep = 0; rep < reps; rep++) for (const [kind, tier, dist, name] of KINDS) for (const [skill, level] of LEVELS.entries()) {
    if (bot % 12 === 0) {   // a fresh round for every 12 duels (a round of 30 knocked out ends, and its card stops a new start); seed 777 has Tech Green
      // inside the first circle, so no bot leaves a fight for dry ground
      await page.ev(`if (c.paint.game?.on) c.paint.game.stop(); return 1`); await sleep(1500);
      await page.ev(`c.paint.start({ opt: 0, seed: 777 }); return 1`);
      for (let k = 0; k < 40 && !(await page.ev(`return !!c.paint.game?.on && c.paint.debug.state().t < 0`)); k++) await sleep(300);   // the new round
      for (let k = 0; k < 80 && (await page.ev(`return c.paint.debug.state().t`)) < 1; k++) await sleep(300);
    }
    const i = 1 + 2 * (bot++ % 12);
    const before = await page.ev(`
      const d = c.paint.debug, W = d.W(), me = d.state().me, A = c.avatar;
      d.fast(20 - d.state().t);
      W.jackets.forEach((J, k) => { if (k !== me && k !== ${i} && J.landed) Object.assign(J, { x: -1900 + k * 70, z: 2450, tx: -1900 + k * 70, tz: 2450, goal: -1, keeper: -1 }); });
      d.reset(me); d.land(-50, 5);
      const R = await import('./src/modules/paint_rules.js'), M = R.MARKERS[${kind}];
      d.give(${kind * 8 + tier}); for (let n = 0; n < 4; n++) d.give(M.ammo * 8);
      d.reset(${i});
      Object.assign(W.jackets[${i}], { x: -50 + ${dist}, z: 5, tx: -50 + ${dist}, tz: 5, landed: true, held: ${kind}, gear: ${tier + 1}, skill: ${skill}, goal: -1, keeper: -1, coat: 0 });
      const s = d.state(); return { stats: JSON.parse(JSON.stringify(s.stats)), dealt: d.dealt(), slot: s.slots[s.sel] };`);
    await sleep(700);   // the host's step makes this browser its keeper
    await install(page, { only: i, loot: false, hunt: false, react: 300 });
    const t0 = Date.now();
    let end = null;
    while (Date.now() - t0 < 30000 && !end) {
      await sleep(200);
      const s = await page.ev(`const d = c.paint.debug, s = d.state(); return { me: s.life, bot: d.jacket(${i}).life, kept: s.kept }`);
      if (s.me > 0) end = 'bot'; else if (s.bot > 0) end = 'me';
    }
    const secs = (Date.now() - t0) / 1000;
    await stop(page);
    const after = await page.ev(`const d = c.paint.debug, s = d.state(); return { stats: s.stats, dealt: d.dealt(), clean: s.clean, botClean: d.jacket(${i}).clean }`);
    if (!end) log('stuck', JSON.stringify(await page.ev(`const d = c.paint.debug, s = d.state(), J = d.jacket(${i}), p = d.pos(${i}); return { t: s.t, phase: s.phase, mode: s.mode, life: s.life, slots: s.slots, sel: s.sel, me: [s.x, s.z], bot: p && [p.x, p.z], landed: J.landed, held: J.held, kept: s.kept, pilot: window.__pilot && { tgt: window.__pilot.tgt, err: window.__pilot.err, keys: [...window.__pilot.keys] }, winner: s.winner, alive: s.alive }`)));
    const st = (k, l) => after.stats[k][l] - before.stats[k][l];
    const row = { marker: name, bot: level, won: end || 'nobody', secs: +secs.toFixed(1), myShots: after.stats.shots - before.stats.shots, myHits: after.stats.hits - before.stats.hits,
      dealt: after.dealt - before.dealt, botShots: st('botShots', skill), botHits: st('botHits', skill), myClean: Math.round(after.clean), botClean: Math.round(after.botClean) };
    rows.push(row);
    log('duel', JSON.stringify(row));
    if (rep === 0 && skill === 1) await shot(page, `duel_${name}`);
    await page.ev(`const d = c.paint.debug; if (d.jacket(${i}).life < 2) { d.knock(${i}); d.knock(${i}); } return 1`);
    await sleep(300);
  }
  // per marker and level: wins, mean time to the tag-out, hit rates
  const sum = {};
  for (const r of rows) {
    const k = `${r.marker} vs ${r.bot}`, s = sum[k] ||= { n: 0, me: 0, bot: 0, tMe: [], tBot: [], myShots: 0, myHits: 0, botShots: 0, botHits: 0 };
    s.n++; if (r.won === 'me') { s.me++; s.tMe.push(r.secs); } if (r.won === 'bot') { s.bot++; s.tBot.push(r.secs); }
    s.myShots += r.myShots; s.myHits += r.myHits; s.botShots += r.botShots; s.botHits += r.botHits;
  }
  const avg = (a) => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : null);
  for (const [k, s] of Object.entries(sum)) log('summary', k.padEnd(26), `I win ${s.me}/${s.n} in ${avg(s.tMe)} s, bot wins ${s.bot}/${s.n} in ${avg(s.tBot)} s, my hits ${s.myHits}/${s.myShots} (${Math.round(100 * s.myHits / Math.max(1, s.myShots))}%), bot hits ${s.botHits}/${s.botShots} (${Math.round(100 * s.botHits / Math.max(1, s.botShots))}%)`);
  log('errors', page.errors.filter((e) => !e.includes('CONNECTION_REFUSED')).slice(0, 10));
};
