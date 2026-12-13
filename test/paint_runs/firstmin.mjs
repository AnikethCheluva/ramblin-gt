// The first minute of a round, played by the autopilot (autopilot.mjs): when it lands, when it holds a marker, when it is first hit,
// whether it is still up a minute after landing, and how fast the bots that land near it arm themselves. ROUNDS per bot level (2).
import { install, stop } from './autopilot.mjs';
export default async ({ open, sleep, log, shot }) => {
  const page = await open('play&hour=14'), rounds = +(process.env.ROUNDS || 2), rows = [];
  for (const [skill, level] of ['Freshman', 'Sophomore', 'Senior'].entries()) for (let n = 0; n < rounds; n++) {
    await page.ev(`if (c.paint.game?.on) c.paint.game.stop(); return 1`); await sleep(1500);
    await page.ev(`c.paint.start({ opt: ${skill}, seed: ${4100 + skill * 10 + n} }); return 1`);
    for (let k = 0; k < 40 && !(await page.ev(`return !!c.paint.game?.on && c.paint.debug.state().t < 0`)); k++) await sleep(300);
    await install(page, { jumpAt: 8 + n * 9 });
    let landT = null, armed = null, row = null, nearAtLand = null;
    for (let k = 0; k < 600; k++) {
      await sleep(500);
      const s = await page.ev(`const d = c.paint.debug, s = d.state(), W = d.W(), A = c.avatar;
        const near = W.jackets.map((J, i) => ({ J, i, p: d.pos(i) })).filter((q) => q.i !== s.me && q.J.landed && q.J.life === 0 && q.p && Math.hypot(q.p.x - A.pos.x, q.p.z - A.pos.z) < 150);
        return { t: s.t, mode: s.mode, life: s.life, hurtAt: s.stats.hurtAt, shots: s.stats.shots, hits: s.stats.hits, tags: s.tags, armedMe: s.slots.some(Boolean), near: near.length, nearArmed: near.filter((q) => q.J.held > 0).length, alive: s.alive, pilot: window.__pilot.log }`);
      if (landT == null && s.pilot.landT != null) { landT = s.pilot.landT; nearAtLand = await page.ev(`const n = c.paint.debug.near([], 300); return n && Math.round(n.d)`); }
      if (landT != null && armed == null && s.t >= landT + 30) armed = `${s.nearArmed}/${s.near}`;
      if (landT != null && (s.t >= landT + 60 || s.life > 0)) {
        row = { level, seed: n, nearAtLand, jump: 8 + n * 9, landT: +landT.toFixed(1), markerAfter: s.pilot.markerT == null ? null : +(s.pilot.markerT - landT).toFixed(1), firstHitAfter: s.hurtAt < 0 ? null : +(s.hurtAt - landT).toFixed(1),
          firstShotAfter: s.pilot.firstShotT == null ? null : +(s.pilot.firstShotT - landT).toFixed(1), upAfter60: s.life === 0, outAfter: s.life > 0 ? +(s.t - landT).toFixed(1) : null,
          tags: s.tags, myShots: s.shots, myHits: s.hits, botsNearArmedAt30: armed, fights: s.pilot.fights };
        break;
      }
    }
    await stop(page);
    rows.push(row); log('round', JSON.stringify(row));
    if (n === 0) await shot(page, `firstmin_${level}`);
  }
  log('errors', page.errors.filter((e) => !e.includes('CONNECTION_REFUSED')).slice(0, 10));
};
