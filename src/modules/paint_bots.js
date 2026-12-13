// Last Jacket Standing: the round's jackets and its bots, as plain numbers (no three.js, no page), so test/paint_bots.test.js runs
// whole rounds in node. The game (paint_game.js) owns bodies, walls and sight and passes in what a decision needs.
//
// Bots far from every player are abstract: the host walks them from loot spot to loot spot and lets two that meet roll dice
// (abstractStep). Near a player they are kept: that player's browser (the keeper, chosen by keepers()) gives them bodies,
// eyes (decide) and aim (aimError). Everything abstract is seeded by the round and the step, so a new host goes on with it.
import * as R from './paint_rules.js';
import * as M from './paint_marta.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const WALK = 4.2;   // m/s, a bot on its way
export const SKILL_MIX = [[60, 30, 10], [30, 50, 20], [10, 40, 50]];   // easy / medium / hard bots by the option's skill
// Freshman, Sophomore, Senior: seconds before the first shot at a new target, aim error (degrees, one sigma), share of the lead a
// moving target needs (tuned with test/paint_runs/duel.mjs: a person beats most Freshmen, about half the Sophomores, few Seniors)
export const REACT = [0.9, 0.45, 0.25], AIM_BASE = [1.6, 0.7, 0.3], LEAD = [0.3, 0.65, 1];
export const TAP = [1.4, 1.25, 1.1];   // a semi-auto marker's time between shots, times its fastest
export const LOOT_WAIT = [2, 4], LOOT_GAP = 1;   // s: a bot looks round after landing before it takes anything, and between takes
// dice: metres apart to meet, chance to fight when they do, paint a roll, Clean a second when left alone (tuned by the whole-round test)
export const MEET = 40, ENGAGE = 0.4, HIT = [16, 26], HEAL = 1.5, HUNT = 0.03;
export const KEEP = [200, 150], LET_GO = [300, 220], HYST = 60;   // m; [computer, phone]

/** A new round: W (see paint_rules.js pack) plus what never travels: rings, line, air paths, drops. humans: how many people (0-8). */
export function makeRound(seed, round, opt, humans) {
  const squad = R.squadOf(opt), Rg = R.rings(seed), L = R.hiveLine(seed, Rg), r = R.rng(seed ^ 0x51ed), mix = SKILL_MIX[opt % 3];
  const W = { seed, round, t: 0, phase: 0, opt, squad, entrants: R.ENTRANTS, alive: R.ENTRANTS, winner: -1, mark: 0, roster: [], jackets: [], taken: new Uint8Array(R.IDS),
    vehicles: [], R: Rg, L, air: [], drops: R.drops(seed, Rg), step: 0, out: [] };
  for (let j = 0; j < R.JACK; j++) {
    const u = r() * 100, skill = u < mix[0] ? 0 : u < mix[0] + mix[1] ? 1 : 2, P = R.botAir(seed, j, L);
    W.air.push(P);
    W.jackets.push({ team: Math.floor(j / squad), bot: j >= humans, life: 0, act: R.ACT.HIVE, x: L.ax, z: L.az, y: R.HIVE_Y, yaw: 0, clean: 100, coat: 0, held: 0, gear: 0,
      skill, keeper: -1, place: 0, tx: P.tx, tz: P.tz, goal: -1, grit: R.GRIT, landed: false, by: -1, item: 0 });
  }
  return W;
}
/** In Duos and Squads a bot's squad leader: the first person of its squad (a roster entry), or null. The bot flies with them. */
export const leadOf = (W, i) => (W.squad > 1 && !W.roster.some((r) => r.j === i) ? W.roster.find((r) => W.jackets[r.j]?.team === W.jackets[i].team) || null : null);
// m from the leader, by jacket: right, ahead, up. 7.5 m or more apart, so 6.1 m canopies never meet; 5-6 m lower, so the glider
// camera (9 m out, 2.6 m up, any way it looks) passes over their canopies, not through them
export const SIDE = [[7.5, 1, -5], [-7.5, 1, -5], [4, 8, -6], [-4, 8, -6]];
export const beside = (x, z, yaw, i) => { const [r, f] = SIDE[i % 4], c = Math.cos(yaw), s = Math.sin(yaw); return [x + c * r + s * f, z + s * r - c * f]; };
export const teamUp = (W, team) => W.jackets.some((j) => j.team === team && j.life === 0);
export function teamsUp(W) { const s = new Set(); for (const j of W.jackets) if (j.life === 0) s.add(j.team); return s; }
export const countUp = (W) => W.jackets.reduce((n, j) => n + (j.life < 2 ? 1 : 0), 0);

/** Clean at 0 for jacket i. -> the events [{ i, life }]: splatted, or tagged out (and squadmates who were splatted go out with
 *  the last one up). The host's bookkeeping: places and the winner. */
export function knock(W, i, by = -1, item = 0) {
  const J = W.jackets[i], ev = [];
  if (J.life === 2) return ev;
  const mateUp = W.jackets.some((m, k) => k !== i && m.team === J.team && m.life === 0);
  J.life = J.life === 1 ? 2 : R.knockOut(W.squad, mateUp);
  J.clean = 0; J.by = by; J.item = item; J.grit = R.GRIT;
  ev.push({ i, life: J.life });
  if (!teamUp(W, J.team)) for (const [k, m] of W.jackets.entries()) if (m.team === J.team && m.life === 1) { m.life = 2; m.clean = 0; ev.push({ i: k, life: 2 }); }
  settle(W);
  return ev;
}
/** Places for squads that went out, the count of those still in, and the winner when one squad is left. */
export function settle(W) {
  const up = teamsUp(W);
  const out = new Set();
  for (const j of W.jackets) if (!up.has(j.team)) out.add(j.team);
  for (const t of out) if (!W.out.includes(t)) {
    W.out.push(t);
    for (const j of W.jackets) if (j.team === t) { j.place = up.size + 1; j.life = 2; }
  }
  W.alive = countUp(W);
  if (up.size <= 1 && W.winner < 0 && W.phase >= 1) {
    W.winner = up.size ? [...up][0] : W.jackets.reduce((b, j) => (j.place < b.place ? j : b), { place: 99, team: 0 }).team;
    for (const j of W.jackets) if (j.team === W.winner) j.place = 1;
    W.phase = 3;
  }
}

// ---------------------------------------------------------------- abstract bots (the host)
/** Half a second of the bots nobody keeps, at round time W.t (the caller moves W.t on first). Seeded by the round and the step.
 *  W.now: the trains' clock (s, the game sets it): with it bots take MARTA now and then (paint_marta.js). */
export function abstractStep(W, dt = 0.5) {
  const r = R.rng(W.seed ^ Math.imul(++W.step, 0x2545F491)), Z = R.zoneAt(W.R, W.t), P = {};
  for (const [i, J] of W.jackets.entries()) {
    if (!J.bot || J.life !== 0 || J.keeper >= 0) continue;
    if (!J.landed) {
      const lead = leadOf(W, i);
      if (lead) {   // a person's bot squadmate jumps with them and lands beside them
        const H = W.jackets[lead.j];
        [J.x, J.z] = beside(H.x, H.z, H.yaw || 0, i); J.act = H.landed ? R.ACT.IDLE : H.act || R.ACT.HIVE;
        if (!H.landed) continue;
      } else {
        R.botAirAt(W.air[i], W.L, W.t, P);
        J.x = P.x; J.z = P.z; J.act = P.act; J.y = P.y;
        if (P.act !== 0) continue;
      }
      J.landed = true; J.goal = -1; J.busy = W.t + LOOT_WAIT[0] + r() * LOOT_WAIT[1];
    }
    J.act = R.ACT.IDLE;
    if (W.now != null) {   // a trip below goes on (no loot, no dice there), or one starts at a door on the way
      if (M.sync(J, W.now)) { const T = M.trueXZ(J.pc, J.x, J.z, W.now, P), e = M.tripStep(J.u, W.now, dt, r, R.sprayAt(Z, T.x, T.z) > 0); if (e) surface(J, e, W.now); else M.place(J.u, W.now, J); continue; }
      const d = M.doorFor(W.seed, i, J.x, J.z, J.tx, J.tz, W.now, J.mtT, 90);
      if (d && !M.wet(Z, d.key)) { J.u = M.enter(d.key, J.tx, J.tz, W.now, r); M.place(J.u, W.now, J); J.goal = -1; continue; }
    }
    // where to: dry ground first, then loot inside it, then the middle of what will be dry
    const nx = Z.shown ? Z.nx : Z.x, nz = Z.shown ? Z.nz : Z.z, nr = Z.shown ? Z.nr : Z.r;
    const outside = (J.x - nx) ** 2 + (J.z - nz) ** 2 > (nr * 0.9) ** 2;
    if (J.goal >= 0 && W.taken[J.goal]) J.goal = -1;
    if (outside && (J.goal < 0 || (R.LOOT[J.goal * 3] - nx) ** 2 + (R.LOOT[J.goal * 3 + 1] - nz) ** 2 > nr * nr)) {
      J.goal = -1;
      const k = nr > 1 ? (nr * 0.5) / Math.sqrt((J.x - nx) ** 2 + (J.z - nz) ** 2 + 1) : 0;
      J.tx = nx + (J.x - nx) * Math.min(1, k); J.tz = nz + (J.z - nz) * Math.min(1, k);
    } else if (J.goal < 0 && J.gear < 4) {
      let best = -1, bd = 160 * 160;
      for (let s = 0; s < R.L_LOOT; s++) {
        if (W.taken[s]) continue;
        const x = R.LOOT[s * 3], z = R.LOOT[s * 3 + 1], d = (x - J.x) ** 2 + (z - J.z) ** 2;
        if (d < bd && (x - nx) ** 2 + (z - nz) ** 2 < nr * nr) { bd = d; best = s; }
      }
      if (best >= 0) { J.goal = best; J.tx = R.LOOT[best * 3]; J.tz = R.LOOT[best * 3 + 1]; }
      else if ((J.x - J.tx) ** 2 + (J.z - J.tz) ** 2 < 25) { const a = r() * 2 - 1, b = r() * 2 - 1; J.tx = nx + a * nr * 0.6; J.tz = nz + b * nr * 0.6; }
    } else if (J.goal < 0 && (J.x - J.tx) ** 2 + (J.z - J.tz) ** 2 < 25) { const a = r() * 2 - 1, b = r() * 2 - 1; J.tx = nx + a * nr * 0.6; J.tz = nz + b * nr * 0.6; }
    if (!outside && J.gear >= 1 && r() < HUNT) {   // armed: now and then it goes after the nearest enemy it could hear
      let bd = 250 * 250;
      for (const E of W.jackets) if (E.team !== J.team && E.life === 0 && E.landed !== false && !E.pc && (E.x - J.x) ** 2 + (E.z - J.z) ** 2 < bd) { bd = (E.x - J.x) ** 2 + (E.z - J.z) ** 2; J.tx = E.x; J.tz = E.z; J.goal = -1; }
    }
    const dx = J.tx - J.x, dz = J.tz - J.z, d = Math.sqrt(dx * dx + dz * dz), step = WALK * dt;
    if (d > 0.01) { const k = Math.min(1, step / d); J.x += dx * k; J.z += dz * k; J.yaw = Math.atan2(dx, -dz); }
    if (J.goal >= 0 && d <= step + 0.5 && W.t >= (J.busy || 0)) {   // take what lies there
      J.busy = W.t + LOOT_GAP;
      W.taken[J.goal] = 1;
      const c = R.roll(W.seed, J.goal), k = R.kindOf(c);
      if (R.isMarker(k)) { J.gear = Math.max(J.gear, R.tierOf(c) + 1); J.held = k; }
      else if (k >= R.K.WIPES && k <= R.K.LABCOAT) R.usePouchOn(J, k);
      J.goal = -1;
    }
  }
  // the Overspray; a bot left alone for 10 s cleans up (its pouch); then dice between enemies that meet, every 3 s
  for (const [i, J] of W.jackets.entries()) {
    if (J.bot && J.life === 1 && J.keeper < 0 && (J.grit = R.gritStep(J.grit, dt, false)) <= 0) { knock(W, i, J.by, J.item); continue; }   // nobody came to rinse
    if (!J.bot || J.life !== 0 || J.keeper >= 0 || !J.landed) continue;
    const T = M.trueXZ(J.pc, J.x, J.z, W.now ?? 0, P), h = R.sprayAt(Z, T.x, T.z) * dt;   // below too: where its train is
    if (h > 0) { R.hurt(J, h, true); if (J.clean <= 0) knock(W, i, -1, 0); }
    else if (W.t - (J.fought || 0) > 10 && J.clean < 100) J.clean = Math.min(100, J.clean + HEAL * dt);
  }
  if (W.step % 6 === 0) {
    for (const [i, A] of W.jackets.entries()) {
      if (!A.bot || A.life !== 0 || A.keeper >= 0 || !A.landed || A.pc) continue;
      for (let k = i + 1; k < W.jackets.length; k++) {
        const B = W.jackets[k];
        if (!B.bot || B.life !== 0 || B.keeper >= 0 || !B.landed || B.pc || B.team === A.team || (A.x - B.x) ** 2 + (A.z - B.z) ** 2 > MEET * MEET || r() > ENGAGE) continue;
        const wa = (1 + A.gear) * (0.5 + (A.clean + A.coat) / 100) * (1 + 0.3 * A.skill), wb = (1 + B.gear) * (0.5 + (B.clean + B.coat) / 100) * (1 + 0.3 * B.skill);
        const [win, lose, li] = r() * (wa + wb) < wa ? [A, B, k] : [B, A, i];
        R.hurt(lose, HIT[0] + r() * (HIT[1] - HIT[0]));
        A.fought = B.fought = W.t;
        if (lose.clean <= 0) knock(W, li, W.jackets.indexOf(win), win.held * 8 + Math.max(0, win.gear - 1));
        break;
      }
    }
  }
}
/** A bot comes up out of a station door e */
export function surface(J, e, now) { J.u = null; J.pc = 0; J.x = e.x; J.z = e.z; J.mtT = now; }
// ---------------------------------------------------------------- keepers
/** Who keeps which bot. focus: [{ r (roster index), x, z }] of the people in the round (an out one: where they watch). lean: phone.
 *  Sets J.keeper (roster index, -1 abstract) with a 60 m hysteresis. -> the bots whose keeper changed. */
export function keepers(W, focus, lean = 0) {
  const changed = [], take = KEEP[lean ? 1 : 0], drop = LET_GO[lean ? 1 : 0];
  for (const [i, J] of W.jackets.entries()) {
    if (!J.bot || J.life === 2 || !J.landed) continue;
    let best = -1, bd = 1e18, cur = 1e18;
    for (const f of focus) {
      const d = Math.sqrt((f.x - J.x) ** 2 + (f.z - J.z) ** 2);
      if (f.r === J.keeper) cur = d;
      if (d < bd) { bd = d; best = f.r; }
    }
    let k = J.keeper;
    if (k >= 0 && cur > drop && bd > take) k = -1;
    else if (k < 0 && bd <= take) k = best;
    else if (k >= 0 && best !== k && bd + HYST < cur) k = best;
    else if (k >= 0 && cur === 1e18) k = bd <= take ? best : -1;   // its keeper left the round
    if (k !== J.keeper) { J.keeper = k; changed.push(i); }
  }
  return changed;
}

// ---------------------------------------------------------------- a kept bot's mind
/** What a kept bot does now, by priority. env: { Z (zoneAt), enemies [{ i, x, z, d, seen }], mates [{ i, x, z, d, life }],
 *  items [{ id, x, z, d, better }], soon (s to the next shrink), heals (bool), balloon (bool), armed (bool, default true) }. -> { mode, tx, tz, target } */
export function decide(J, env) {
  const Z = env.Z, nx = Z.shown ? Z.nx : Z.x, nz = Z.shown ? Z.nz : Z.z, nr = Z.shown ? Z.nr : Z.r;
  const dDry = Math.sqrt((J.x - nx) ** 2 + (J.z - nz) ** 2) - nr * 0.85;
  const toDry = () => { const d = Math.sqrt((J.x - nx) ** 2 + (J.z - nz) ** 2) || 1, k = Math.max(0, (nr * 0.6) / d); return { tx: nx + (J.x - nx) * Math.min(1, k), tz: nz + (J.z - nz) * Math.min(1, k) }; };
  // a squadmate splatted close by, nobody in sight and the Overspray not here yet: the rinse comes before the run to dry ground
  const down = env.mates.filter((m) => m.life === 1 && m.d < 60).sort((a, b) => a.d - b.d)[0];
  if (down && down.d < 40 && !R.sprayAt(Z, J.x, J.z) && !env.enemies.some((e) => e.seen)) return { mode: 'rinse', tx: down.x, tz: down.z, target: down.i };
  if (dDry > 0 && (R.sprayAt(Z, J.x, J.z) > 0 || !Z.shrinking || dDry > 300 || env.soon < 20)) {
    if (R.sprayAt(Z, J.x, J.z) > 0 || dDry > 120 || env.soon < 20) return { mode: 'dry', ...toDry(), target: -1 };
  }
  const foe = env.enemies.filter((e) => e.seen && e.d < (env.armed === false ? 8 : 90)).sort((a, b) => a.d - b.d)[0];   // unarmed: only who is at arm's length
  if (foe) return { mode: 'fight', tx: foe.x, tz: foe.z, target: foe.i };
  if (J.clean + J.coat < 60 && env.heals && !env.enemies.some((e) => e.d < 25)) return { mode: 'recover', tx: J.x, tz: J.z, target: -1 };
  if (down && !env.enemies.some((e) => e.seen)) return { mode: 'rinse', tx: down.x, tz: down.z, target: down.i };
  const it = env.items.filter((t) => t.better && t.d < 80).sort((a, b) => a.d - b.d)[0];
  if (it) return { mode: 'loot', tx: it.x, tz: it.z, target: it.id };
  const lead = env.mates.find((m) => m.human && m.life === 0);
  if (lead && lead.d > 30) return { mode: 'follow', tx: lead.x, tz: lead.z, target: -1 };
  if (dDry > 0) return { mode: 'dry', ...toDry(), target: -1 };
  return { mode: 'roam', tx: J.tx, tz: J.tz, target: -1 };
}
/** Aim error (radians, one normal draw per axis) of a bot shot. warm: shots since the last pause (the first two are warnings). */
export function aimError(skill, speed, dist, warm, rand) {
  const sigma = (AIM_BASE[skill] * Math.PI / 180) * (1 + speed / 8) * (1 + dist / 60) * (warm < 2 ? 1.8 : 1);
  const g = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  return [g() * sigma, g() * sigma * 0.5];
}
/** The best marker of a bot's two for a range: { slot } or -1. slots: [code, code] (0 empty). */
export function pickMarker(slots, dist) {
  let best = -1, bs = -1;
  for (const [s, c] of slots.entries()) {
    if (!c) continue;
    const k = R.kindOf(c), sc = (k === R.K.BUCKET ? (dist < 12 ? 3 : dist < 22 ? 1 : 0) : k === R.K.THEO ? (dist > 40 ? 3 : 1) : k === R.K.SWARM ? (dist < 50 ? 2.5 : 1.5) : 1.2) + R.tierOf(c) * 0.2;
    if (sc > bs) { bs = sc; best = s; }
  }
  return best;
}
export const clampTo = clamp;
