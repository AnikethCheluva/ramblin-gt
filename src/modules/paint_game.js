// Last Jacket Standing: one round, loaded at the first start (paint.js). 32 jackets drop from the Hive over the whole map, loot
// markers and gear, and paint each other until one squad is left; the Overspray closes in on a seeded point.
// Who decides what (DESIGN.md §9.1): the seed decides rings, the Hive's line, bot air paths, drops and loot; the host keeps the clock,
// the roster, who got which item and the bots nobody is near (paint_bots.js abstractStep); a member near bots keeps them (brain,
// body, shots); the shooter decides its balls' hits on people and sends 'hit'; balls of bots and Balloons are decided by the target.
// Solo is the same code: this browser is host and keeper, and nothing is sent.
// MARTA (paint_marta.js): a jacket up and on foot may go down into any station (interiors.js asks ctx.activity.enters), ride and
// come up at another. Paint meets only in one place (the street, one station, one car, or a car standing open at its platform);
// the Overspray counts where a rider's train is on the line.
// ctx.paint.debug: { state(), freeze(o), land(x, z), give(code), end() } for the tests.
import * as R from './paint_rules.js';
import * as B from './paint_bots.js';
import { BENCH, SCOOT, TRUCK } from './paint_spots.js';
import { stage, PART, GLOW, WING_UP } from './paint_stage.js';
import { createHud, esc } from './paint_hud.js';
import { createKept } from './paint_kept.js';
import * as M from './paint_marta.js';

const TITLE = 'Last Jacket Standing';
const NAMES = ['Riley', 'Sam', 'Jordan', 'Casey', 'Avery', 'Quinn', 'Rowan', 'Emerson', 'Harper', 'Dakota', 'Reese', 'Skyler', 'Morgan', 'Parker', 'Hayden', 'Jesse',
  'Kai', 'Logan', 'Micah', 'Nico', 'Oakley', 'Peyton', 'Remy', 'Sage', 'Tatum', 'Wren', 'Ash', 'Blair', 'Cody', 'Drew', 'Ellis', 'Finley'];
const CAM = { foot: { dist: 3.4, height: 1.6, fov: 62, shoulder: 0.7, follow: false }, aim: { dist: 2.2, height: 1.55, fov: 48, shoulder: 0.75, follow: false },
  scope: { dist: 0.4, height: 1.62, fov: 14, shoulder: 0.2, follow: false }, air: { dist: 7, height: 2, fov: 62, shoulder: 0, follow: false },
  wing: { dist: 9, height: 2.6, fov: 64, shoulder: 0, follow: true },
  hive: { dist: 120, height: 28, fov: 62, shoulder: 0, follow: false }, car: { dist: 7.5, height: 2.4, fov: 62, shoulder: 0, follow: true }, out: { dist: 5, height: 2, fov: 62, shoulder: 0.4, follow: false } };
const SEATS = { scoot: [[0, 0.25, 0.05]], truck: [[0.45, 0, -0.2], [-0.45, 0, -0.2], [0.45, 0.9, 1.3], [-0.45, 0.9, 1.3]] };   // [x, y over the floor, z] from the middle
const NEAR = 180;   // m: messages go to members this near
const REACH = 320;   // m: the furthest a ball flies (the Theodolite's, 4 s), with room for a late drawn place: hits from further are forged
// loot that is not a marker: [its shape, its colour, scale] by kind (markers: the marker shape in their tier's colour)
const LOOK = { 5: [PART.AMMO, '#9B6BFF', 1.2], 6: [PART.AMMO, '#FF9A4A', 1.2], 7: [PART.AMMO, '#4CD3E0', 1.2], 8: [PART.HEAL, '#4CC46A', 1.1], 9: [PART.HEAL, '#4CC46A', 1.45],
  10: [PART.COAT, '#EAAA00', 1.2], 11: [PART.COAT, '#F2F2EE', 1.3], 12: [PART.BALLOON, '#FF5DA2', 1.1], 13: [PART.FLAG, '#2EC4B6', 1.3] };
const CHEST_HEX = '#EAAA00', LAND_HEX = '#5BE7FF';   // chests; where I land from the air
const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;

export function create(ctx, { last, home }) {
  const { THREE, ui, games: G, avatar: A, input, collide: col } = ctx;
  const S = stage(ctx), hud = createHud(ctx), lean = ctx.lean || 0;
  const FAST = ctx.params?.has?.('paintfast') && /^(localhost|127\.|\[::1\])/.test(location.hostname) ? 4 : 1;
  const party = () => (ctx.party?.playing ? ctx.party : null);
  const myId = () => ctx.multiplayer?.net?.id ?? 'me';
  const nameOfId = (id) => ctx.multiplayer?.net?.nameOf?.(id) || 'Player';
  const ground = (x, z, y = 9999) => col.groundAt(x, z, y > M.UNDER && y < 5000 ? y : Math.min(y, ctx.heightAt(x, z) + 60), 0.5);   // (below: the station's floors)
  // where I am: 0 the street, a station, a train (paint_marta.js); ME for targetsNear
  const myPc = () => (ctx.inside?.key === 'marta' ? M.pcOf(ctx.marta?.train ? `veh:pb_m${ctx.marta.train}` : '', M.Y0) : 0);
  const ME = { x: 0, z: 0, pc: 0 }, me = () => Object.assign(ME, { x: A.pos.x, z: A.pos.z, pc: myPc() });
  const enters = (key) => key === 'marta' && !!O?.on && O.mode === 'foot' && O.life < 2 && O.t > 0;   // (interiors.js: a station's door, its exits; splatted: crawling)
  const wetNote = (key) => (O?.on && M.wet(R.zoneAt(O.W.R, Math.max(0, O.t)), key) ? ' · into the Overspray' : '');   // (src/interiors/marta.js: Get off at ...)
  let O = null;   // the round
  ctx.paint.stageTick = () => S.flush();
  addEventListener('keydown', (e) => { if (O?.on && e.code === 'Tab' && ctx.state === 'play') e.preventDefault(); }, true);   // Tab is the pouch: the page's focus stays
  ctx.on('marta:shift', (e) => { if (O?.on && e?.from) S.carry(e.from, e.to, M.Y0); });   // the paint in my car rides on with it to the next platform's frame

  // ---------------------------------------------------------------- the round
  function newRound({ seed, opt, late, party: inParty }) {
    const members = inParty && ctx.party?.mine ? ctx.party.mine.members.filter((m) => !m.wait) : [{ id: myId() }];
    const humans = Math.min(R.ROSTER, members.length);
    const W = B.makeRound(seed, 1, opt, humans);
    W.roster = members.slice(0, humans).map((m, j) => ({ code: R.code(m.id, seed), j, place: 0 }));
    W.vehicles = [];
    for (let i = 0; i < 24; i++) W.vehicles.push({ x: SCOOT[i * 2], z: SCOOT[i * 2 + 1], yaw: (i * 2.39) % 6.28, driver: 0, kind: 'scoot' });
    for (let i = 0; i < 8; i++) W.vehicles.push({ x: TRUCK[i * 2], z: TRUCK[i * 2 + 1], yaw: (i * 1.7) % 6.28, driver: 0, kind: 'truck' });
    const code = R.code(myId(), seed);
    const o = {
      on: true, seed, opt, squad: W.squad, W, code, late: !!late, party: !!inParty, t: -8, go: false, over: false, host: true,
      me: W.roster.findIndex((r) => r.code === code), mode: 'wait', life: 0, clean: 100, coat: 0, grit: R.GRIT,
      slots: [null, null], sel: 0, ammo: { 5: 0, 6: 0, 7: 0 }, pouch: [], pi: 0, use: null, reload: null, fireCD: 0, aim: false, aimTouch: false,
      tags: 0, dealt: 0, outBy: '', outAt: 0, watch: -1, leaveT: 0, drawn: [], items: new Map(), owner: new Map(), freeId: R.ID_FREE, opened: new Set(), benches: new Set(),
      balls: [], banners: [], booms: [], feedT: 0, vitT: 0, vitLast: '', stateK: 0, stateT: 0, stepT: 0, botsT: 0, keepT: 0, hudT: 0, pend: new Map(),
      seat: null, veh: null, air: { vx: 0, vy: 0, vz: 0, wing: false }, lastHurt: 0, frozen: null, splatT: 0, landX: 0, landZ: 0, stash: 0,
      idOf: new Map(), gov: R.governor(), had: new Map(), fit: {}, stats: { shots: 0, hits: 0, botShots: [0, 0, 0], botHits: [0, 0, 0], hurtAt: -1 }, wasHost: !inParty || ctx.party?.isHost,
    };
    o.mine = (i) => i === o.me;
    return o;
  }
  const isHost = () => !O?.party || !!ctx.party?.isHost;
  const myRoster = () => O.W.roster.findIndex((r) => r.code === O.code);
  const isHuman = (i) => O.W.roster.some((r) => r.j === i);
  const rosterOf = (i) => O.W.roster.find((r) => r.j === i);
  const idOfJ = (i) => { const r = rosterOf(i); return r ? O.idOf.get(r.code) : null; };
  const jOfId = (id) => { const c = R.code(id, O.seed), r = O.W.roster.find((q) => q.code === c); return r ? r.j : -1; };
  const nameOf = (i) => { if (i < 0) return 'the Overspray'; if (i === O.me) return 'You'; const id = idOfJ(i); return id ? nameOfId(id) : NAMES[i % NAMES.length]; };
  const teamOf = (i) => O.W.jackets[i]?.team ?? -1;
  function refreshIds() {
    for (const m of ctx.party?.mine?.members || []) O.idOf.set(R.code(m.id, O.seed), m.id);
    O.idOf.set(O.code, myId());
  }

  // ---------------------------------------------------------------- sending (a governor under the server's 45 a second)
  function send(type, n, to = 'all', pri = 1) {
    const P = party();
    if (!P) return;
    const k = to === 'all' ? Math.max(1, P.others().length) : 1;
    if (!O.gov.take(R.msgCost(k, n.length), pri, performance.now() / 1000)) return false;   // ko and hits first; shots, then the rest wait
    P.send(type, n.map((v) => (Number.isFinite(v) ? Math.round(v) : 0)), to);
    return true;
  }
  // to the members within NEAR m of a place (one by id, several: all)
  function sendNear(type, n, x, z, pri) {
    const P = party();
    if (!P) return;
    const near = P.others().filter((m) => { const p = drawnOf(m.id); return p && (p.x - x) ** 2 + (p.z - z) ** 2 < NEAR * NEAR; });
    if (near.length === 1) send(type, n, near[0].id, pri); else if (near.length) send(type, n, 'all', pri);
  }
  const drawn = new Map();
  const drawnOf = (id) => drawn.get(id) || null;

  // ---------------------------------------------------------------- items on the ground
  // id -> { code, x, z } for everything that can be taken now near a place; LOOT spots and Cells come from the seed.
  function itemAt(id) {
    const W = O.W;
    if (W.taken[id]) return null;
    if (id < R.L_LOOT) { const c = R.roll(O.seed, id); return c ? { id, code: c, x: R.LOOT[id * 3], z: R.LOOT[id * 3 + 1] } : null; }
    if (id < R.L_LOOT + R.L_CELLS) { const c = id - R.L_LOOT; return { id, cell: c, x: R.CELLS[c * 2], z: R.CELLS[c * 2 + 1] }; }
    if (id >= R.ID_DROPS && id < R.ID_DROPS + 3) { const d = W.drops[id - R.ID_DROPS]; return d && O.t >= d.t + 1 ? { id, drop: id - R.ID_DROPS, x: d.x, z: d.z } : null; }
    if (id >= R.ID_CONTENT && id < R.ID_FREE) {
      const k = id - R.ID_CONTENT, box = Math.floor(k / 3), slot = k % 3, src = box < R.L_CELLS ? R.L_LOOT + box : R.ID_DROPS + box - R.L_CELLS;
      if (!W.taken[src]) return null;   // not open yet
      const c = box < R.L_CELLS ? R.cellItems(O.seed, box)[slot] : R.dropItems(O.seed, box - R.L_CELLS)[slot];
      const p = box < R.L_CELLS ? { x: R.CELLS[box * 2], z: R.CELLS[box * 2 + 1] } : W.drops[box - R.L_CELLS];
      return { id, code: c, x: p.x + Math.cos(slot * 2.1) * 1.4, z: p.z + Math.sin(slot * 2.1) * 1.4 };
    }
    const it = O.items.get(id);
    return it ? { id, ...it } : null;
  }
  // every item within r of (x, z): [{ id, code | cell | drop, x, z, d2 }]. Loot spots by 64 m square (some 4,800 of them).
  const LG = 64, lootGrid = new Map();
  for (let s = 0; s < R.L_LOOT; s++) { const k = Math.floor(R.LOOT[s * 3] / LG) * 4096 + Math.floor(R.LOOT[s * 3 + 1] / LG); if (!lootGrid.has(k)) lootGrid.set(k, []); lootGrid.get(k).push(s); }
  function itemsNear(x, z, r) {
    const out = [], r2 = r * r;
    for (let i = Math.floor((x - r) / LG); i <= Math.floor((x + r) / LG); i++) for (let j = Math.floor((z - r) / LG); j <= Math.floor((z + r) / LG); j++) {
      for (const s of lootGrid.get(i * 4096 + j) || []) { const dx = R.LOOT[s * 3] - x, dz = R.LOOT[s * 3 + 1] - z; if (dx * dx + dz * dz < r2) { const it = itemAt(s); if (it) out.push(Object.assign(it, { d2: dx * dx + dz * dz })); } }
    }
    for (let c = 0; c < R.L_CELLS; c++) {
      const dx = R.CELLS[c * 2] - x, dz = R.CELLS[c * 2 + 1] - z;
      if (dx * dx + dz * dz >= r2) continue;
      for (const id of [R.L_LOOT + c, R.ID_CONTENT + c * 3, R.ID_CONTENT + c * 3 + 1, R.ID_CONTENT + c * 3 + 2]) { const it = itemAt(id); if (it) out.push(Object.assign(it, { d2: (it.x - x) ** 2 + (it.z - z) ** 2 })); }
    }
    for (let d = 0; d < 3; d++) {
      const D = O.W.drops[d];
      if (!D || O.t < D.t || (D.x - x) ** 2 + (D.z - z) ** 2 >= r2) continue;
      for (const id of [R.ID_DROPS + d, R.ID_CONTENT + (R.L_CELLS + d) * 3, R.ID_CONTENT + (R.L_CELLS + d) * 3 + 1, R.ID_CONTENT + (R.L_CELLS + d) * 3 + 2]) { const it = itemAt(id); if (it) out.push(Object.assign(it, { d2: (it.x - x) ** 2 + (it.z - z) ** 2 })); }
    }
    for (const [id, it] of O.items) if (!O.W.taken[id] && (it.x - x) ** 2 + (it.z - z) ** 2 < r2) out.push({ id, ...it, d2: (it.x - x) ** 2 + (it.z - z) ** 2 });
    return out;
  }
  // a take: the host says who got it ('got'); solo and the host at once
  function grab(id, forCode) {
    if (O.W.taken[id] || O.pend.has(id)) return;
    if (isHost()) { got(id, forCode); send('got', [id, forCode], 'all', 1); return; }
    O.pend.set(id, { forCode, t: 0, n: 0 });
    send('grab', [id, forCode], 'host', 1);
  }
  function got(id, forCode) {
    O.pend.delete(id);
    if (O.W.taken[id]) return;
    O.W.taken[id] = 1;
    O.owner.set(id, forCode);
    const it = id < R.L_LOOT ? { code: R.roll(O.seed, id) } : id >= R.ID_FREE ? O.items.get(id) : id >= R.ID_CONTENT ? itemAtTaken(id) : null;
    O.items.delete(id);
    if (it?.code) { const k = `${forCode}:${R.kindOf(it.code)}`; O.had.set(k, (O.had.get(k) || 0) + (R.POUCH[R.kindOf(it.code)]?.n || 1)); }
    if (forCode === O.code && it?.code) give(it.code);
    else if (forCode >= 1 && forCode <= R.JACK && it?.code) kept.give(forCode - 1, it.code);
    if (forCode === O.code && !it?.code) { G.sfx.gate(); }   // a Cell or a Drop opened
  }
  function itemAtTaken(id) {
    const k = id - R.ID_CONTENT, box = Math.floor(k / 3), slot = k % 3;
    return { code: box < R.L_CELLS ? R.cellItems(O.seed, box)[slot] : R.dropItems(O.seed, box - R.L_CELLS)[slot] };
  }
  // a member's 'drop' takes what it was given ('got' to it or to a bot it keeps; a kept bot's marker of its own; a late drop's Pop).
  // Kinds are counted, not tiers: a bench tunes a marker up.
  function spend(from, c) {
    const k = R.kindOf(c), t = R.tierOf(c), M = R.MARKERS[k];
    if (k < 1 || k > 13 || (M ? t < M.tiers[0] || t > M.tiers[1] : t)) return false;
    const mine = R.code(from, O.seed), codes = [mine, ...O.W.jackets.map((J, i) => (keeps(from, i) ? i + 1 : 0)).filter(Boolean)];
    for (const f of codes) { const key = `${f}:${k}`; if (O.had.get(key) > 0) { O.had.set(key, O.had.get(key) - 1); return true; } }
    return O.W.jackets.some((J, i) => keeps(from, i) && J.held === k) || (k === R.K.POP && !O.had.has(`${mine}:late`) && O.had.set(`${mine}:late`, 1));
  }
  // things that leave a hand: a swap, a pouch swap, a spill. The host numbers them.
  function drop(x, z, codes) {
    codes = codes.filter(Boolean).slice(0, 8);
    for (let i = 0; i < codes.length; i += 4) {
      const part = codes.slice(i, i + 4);
      while (part.length < 4) part.push(0);
      if (isHost()) { const first = O.freeId; dropped(first, x, z, part); send('dropped', [first, x * 5, z * 5, ...part], 'all', 1); }
      else send('drop', [x * 5, z * 5, ...part], 'host', 1);
    }
  }
  function dropped(first, x, z, codes) {
    codes.forEach((c, k) => {
      const j = R.kindOf(c);
      if (!(R.isMarker(j) || R.isAmmo(j) || R.isPouch(j))) return;   // 0 or a kind that does not exist (a forged code): nothing
      const id = R.ID_FREE + ((first - R.ID_FREE + k) % (R.IDS - R.ID_FREE));
      O.W.taken[id] = 0;
      O.items.set(id, { code: c, x: x + Math.cos(k * 1.9) * 0.9, z: z + Math.sin(k * 1.9) * 0.9 });
    });
    O.freeId = R.ID_FREE + ((first - R.ID_FREE + 4) % (R.IDS - R.ID_FREE));
  }

  // ---------------------------------------------------------------- my gear
  function give(code) {
    const k = R.kindOf(code), here = { x: A.pos.x, z: A.pos.z };
    G.sfx.beep(880, 0.06);
    if (R.isMarker(k)) {
      const M = R.MARKERS[k];
      O.ammo[M.ammo] = Math.min(R.AMMO_MAX[M.ammo], O.ammo[M.ammo] + R.AMMO_PACK[M.ammo]);
      let s = O.slots[0] ? (O.slots[1] ? (O.sel < 2 ? O.sel : 0) : 1) : 0;
      if (O.slots[s]) drop(here.x, here.z, [O.slots[s].code]);
      O.slots[s] = { code, hop: R.hopperOf(code) };
      O.sel = s; O.reload = null;
      ui.toast(`${R.itemName(code)}`, 1400);
    } else if (R.isAmmo(k)) O.ammo[k] = Math.min(R.AMMO_MAX[k], O.ammo[k] + R.AMMO_PACK[k]);
    else if (R.isPouch(k)) {
      const P = R.POUCH[k], n = P.n || 1, have = O.pouch.find((p) => R.kindOf(p.code) === k);
      if (have) have.n = Math.min(P.stack, have.n + n);
      else if (O.pouch.length < 3) O.pouch.push({ code, n });
      else { const old = O.pouch[O.pi]; drop(here.x, here.z, Array(Math.min(4, old.n)).fill(old.code)); O.pouch[O.pi] = { code, n }; }
      if (O.sel !== 2 && !O.slots[0] && !O.slots[1]) O.sel = 2;
    }
  }
  // what I walk over and have room for goes in by itself
  const fits = (code) => { const k = R.kindOf(code); if (R.isAmmo(k)) return O.ammo[k] < R.AMMO_MAX[k]; if (!R.isPouch(k)) return false; const h = O.pouch.find((p) => R.kindOf(p.code) === k); return h ? h.n < R.POUCH[k].stack : O.pouch.length < 3; };
  const held = () => (O.sel < 2 ? O.slots[O.sel] : null);

  // ---------------------------------------------------------------- damage to me
  function hurtMe(dmg, by, item, head, from) {
    if (O.life === 2 || dmg <= 0 || O.mode === 'hive' || O.frozen) return;
    if (O.life === 1) { O.grit -= dmg / 10; return; }
    const r = R.hurt(O, dmg * (O.mode === 'car' && O.seat?.k === 'truck' && O.seat.s < 2 ? 0.6 : 1));
    O.lastHurt = O.t;
    if (by >= 0 && !isHuman(by)) O.stats.botHits[O.W.jackets[by].skill ?? 1]++;
    if (O.stats.hurtAt < 0) O.stats.hurtAt = O.t;
    if (r.broke) ui.toast('Coat torn!', 1200);
    if (from) hud.edge(Math.atan2(from.x - A.pos.x, -(from.z - A.pos.z)) - A.camYaw);
    if (O.clean <= 0) ko(O.me, by, item);
  }
  // Clean at 0 for jacket i: everybody's bookkeeping (B.knock) runs on its own copy of the round; the host's state settles any doubt.
  function ko(i, by, item, kind) {
    const W = O.W, J = W.jackets[i];
    if (!J || J.life === 2) return;
    const ev = B.knock(W, i, by, item);
    if (kind === 2 && J.life === 1) { const more = B.knock(W, i, by, item); ev.push(...more); }
    if (!kind) send('ko', [i, by, item, J.life], 'all', 3);
    for (const e of ev) feed(e.i, by, item, e.life);
    if (i === O.me) mineKnocked(by, item);
    else if (ev.some((e) => e.i === O.me)) mineKnocked(by, item);
    kept.knocked(i);
    if (by >= 0 && by === O.me && ev.some((e) => e.life === 2) && i !== O.me) { O.tags += 1; G.sfx.beep(1320, 0.12); }
  }
  function mineKnocked(by, item) {
    const J = O.W.jackets[O.me];
    O.life = J.life; O.reload = null; O.use = null;
    if (O.life === 1) { O.grit = R.GRIT; O.clean = 0; if (O.mode === 'car') leaveVehicle(); O.slide = slideTo(); ui.banner('SPLATTED', 'Crawl to cover. A squadmate can rinse you.', 2600); return; }
    O.outBy = by >= 0 ? `${nameOf(by)}${isHuman(by) ? '' : ' (bot)'}${item ? ` · ${R.itemName(item)}` : ''}` : 'the Overspray';
    O.outAt = O.t;
    if (O.mode === 'car') leaveVehicle();
    if (O.slots.some(Boolean) || O.pouch.length) drop(A.pos.x, A.pos.z, [...O.slots.map((s) => s?.code), ...O.pouch.map((p) => p.code)]);
    O.slots = [null, null]; O.pouch = [];
    toMode('out');
    G.sfx.beep(220, 0.5);
  }
  // splatted on a roof or a high floor, where squadmates on foot (bots cannot climb) never come: I slide down to the nearest open
  // ground, a spot with room round it that no building covers, and the rinse is the same for everyone
  const open = (x, z) => R.inBounds(x, z) && [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([dx, dz]) => !col.shapesAt(x + dx, z + dz).some((q) => q.top > ctx.heightAt(x + dx, z + dz) + 0.6));
  function slideTo() {
    const x0 = A.pos.x, z0 = A.pos.z;
    if (O.mode !== 'foot' || myPc() || A.pos.y - ctx.heightAt(x0, z0) < 2.5) return null;   // (below: the station's floor is no roof)
    for (let r = 2; r <= 120; r += 2) for (let k = 0, n = Math.ceil(r * 1.5); k < n; k++) {
      const a = (k / n) * Math.PI * 2, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r;
      if (open(x, z)) return { x, z };
    }
    return null;
  }
  function feed(i, by, item, life) {
    const sq = (j) => R.squadHex(teamOf(j)), bot = (j) => (j >= 0 && !isHuman(j) ? ' <i>bot</i>' : '');
    const what = life === 1 ? 'splatted' : 'tagged';
    hud.feed(`${by >= 0 ? `<span style="color:${sq(by)}">${esc(nameOf(by))}</span>${bot(by)} ✦ ` : ''}<span style="color:${sq(i)}">${esc(nameOf(i))}</span>${bot(i)} · ${by < 0 ? 'Overspray' : item ? R.KIND_NAME[R.kindOf(item)] : what}`);
    if (life === 2) { const left = O.W.alive; if (left === 10 && !O.ten) { O.ten = true; ui.banner('10 LEFT', '', 1800); } }
  }

  // ---------------------------------------------------------------- avatar modes (air, vehicles, watching)
  let airChar = null;
  const airVis = () => (airChar ||= ctx.characters.make(A.look));
  const hideAir = () => { airChar?.object.removeFromParent(); };
  function toMode(m) {
    O.mode = m;
    legsOff();
    const name = { hive: 'veh:pb_hive', fall: 'veh:pb_fall', wing: 'veh:pb_wing', car: O.seat ? (O.seat.s === 0 ? `veh:pb_${O.seat.k}` : 'veh:pb_ride') : 'veh:pb_ride', out: 'veh:pb_out' }[m] || 'walk';
    if (A.mode !== name) A.setMode(name);
    if (m === 'foot') Object.assign(A.cam, CAM.foot);
  }
  const modeDef = (label, enter, update) => ({ label, enter() { enter?.(); }, exit() { hideAir(); ctx.emit('ui:buttons', { owner: 'paint', buttons: [] }); }, update(dt) { if (O?.on) update(dt); } });
  A.modes.set('veh:pb_hive', modeDef('Aboard the Hive', () => { Object.assign(A.cam, CAM.hive); ctx.emit('ui:buttons', { owner: 'paint', buttons: [{ action: 'jump', label: 'JUMP' }] }); }, hiveUpdate));
  A.modes.set('veh:pb_fall', modeDef('Falling', () => { Object.assign(A.cam, CAM.air); ctx.emit('ui:buttons', { owner: 'paint', buttons: [{ action: 'jump', label: 'WING' }] }); }, (dt) => airUpdate(dt, false)));
  A.modes.set('veh:pb_wing', modeDef('Gliding', () => { Object.assign(A.cam, CAM.wing); ctx.emit('ui:buttons', { owner: 'paint', buttons: [] }); }, (dt) => airUpdate(dt, true)));
  for (const k of ['scoot', 'truck', 'ride']) A.modes.set(`veh:pb_${k}`, modeDef(k === 'scoot' ? 'Scooter' : k === 'truck' ? 'Tailgate Truck' : 'Riding', () => { Object.assign(A.cam, CAM.car); vehButtons(); }, carUpdate));
  A.modes.set('veh:pb_out', modeDef('Watching', () => { Object.assign(A.cam, CAM.out); ctx.emit('ui:buttons', { owner: 'paint', buttons: [{ action: 'ability', label: '<' }, { action: 'fire', label: '>' }, { action: 'interact', label: 'LEAVE' }] }); }, outUpdate));   // (thumb places: ui.js THUMB)
  const vehButtons = () => ctx.emit('ui:buttons', { owner: 'paint', buttons: O?.seat?.s === 0 ? [{ action: 'forward', label: 'GAS' }, { action: 'back', label: 'BRAKE' }, { action: 'interact', label: 'OUT' }] : [{ action: 'fire', label: 'FIRE' }, { action: 'interact', label: 'OUT' }] });
  // phones: FIRE is the big button under the right thumb, AIM, RELOAD and JUMP round it (late: after the others); a second FIRE on the
  // left (paint_hud.js) fires while the right thumb aims; the slot cards are tapped
  const footButtons = () => ctx.emit('ui:buttons', { owner: 'paint', buttons: [{ action: 'fire', label: 'FIRE' }, { action: 'ability', label: 'AIM' }, { action: 'reset', label: 'RELOAD' }, { action: 'jump', label: 'JUMP', late: true }] });
  // fire: the key, the mouse, the FIRE buttons (the left one is the HUD's own)
  const firePressed = () => input.pressed('fire') || hud.fire.tap, fireHeld = () => input.held('fire') || hud.fire.held;

  function hiveUpdate() {
    const L = O.W.L, h = R.hiveAt(L, Math.max(0, O.t));
    A.pos.set(h.x, h.y - 22, h.z); A.vel.set(L.dx * R.HIVE_V, 0, L.dz * R.HIVE_V);
    A.yaw = Math.atan2(L.dx, -L.dz);
    if (O.go && (input.pressed('jump') || O.t >= L.dur - 0.5)) jumpOut();
  }
  function jumpOut() {
    const L = O.W.L;
    O.air = { vx: L.dx * 20, vy: -5, vz: L.dz * 20, wing: false };
    toMode('fall');
    G.sfx.beep(520, 0.15);
    send('vit', vit(), 'all', 0);
  }
  function airUpdate(dt, wing) {
    const a = O.air, m = input.move, yaw = A.camYaw;
    const agl = A.pos.y - ground(A.pos.x, A.pos.z, A.pos.y);
    if (!wing) {
      if ((input.pressed('jump') && agl < 250) || agl < 70) { toMode('wing'); O.wingT = 0; G.sfx.beep(330, 0.2); return; }
      if (input.pressed('jump')) ui.toast('Too high: the wing would tear', 1200);
    } else A.yaw += m.x * 1.3 * dt;
    const [tx, ty, tz] = airPull(m, wing, A.yaw, yaw);
    const k = 1 - Math.exp(-2.5 * dt);
    a.vx += (tx - a.vx) * k; a.vz += (tz - a.vz) * k; a.vy += (ty - a.vy) * k;
    A.pos.x += a.vx * dt; A.pos.y += a.vy * dt; A.pos.z += a.vz * dt;
    A.pos.x = B.clampTo(A.pos.x, R.BOUNDS[0], R.BOUNDS[2]); A.pos.z = B.clampTo(A.pos.z, R.BOUNDS[1], R.BOUNDS[3]);
    if (col.resolve(A.pos, 0.4, 1.8)) { a.vx *= 0.3; a.vz *= 0.3; }   // walls stop a glide: out of a building's footprint, never into one
    if (!wing) A.yaw = Math.atan2(a.vx, -a.vz) || A.yaw;
    A.vel.set(a.vx, a.vy, a.vz);
    const g = ground(A.pos.x, A.pos.z, A.pos.y + 1);
    if (A.pos.y <= g + 0.05) { A.pos.y = g; land(); return; }
    const c = airVis();
    if (c.object.parent !== ctx.scene) ctx.scene.add(c.object);
    if (!wing) { c.object.position.copy(A.pos); c.object.rotation.set(0, -A.yaw, 0); c.update(dt, 0, true, a.vy); return; }
    // the glider banks into a turn and noses down in a dive; I hang in the harness under it, swinging with it about the harness
    const ek = Math.min(1, 4 * dt);
    O.bank = (O.bank || 0) + (-m.x * 0.38 - (O.bank || 0)) * ek;
    O.pitch = (O.pitch || 0) + ((m.y > 0.3 ? -0.2 : m.y < -0.3 ? 0.12 : 0) - (O.pitch || 0)) * ek;
    O.wingT = (O.wingT || 0) + dt;
    c.update(dt, 0, false); c.landT = 0; c.landK = 1.45;
    hang.set(0, 0.2 - c.pelvisY - WING_UP, 0).applyEuler(hangE.set(O.pitch, -A.yaw, O.bank, 'YXZ'));
    c.object.position.set(A.pos.x + hang.x, A.pos.y + WING_UP + hang.y, A.pos.z + hang.z); c.object.rotation.copy(hangE);
    S.wing('me', A.pos.x, A.pos.y, A.pos.z, A.yaw, R.squadHex(teamOf(O.me)), O.wingT / 0.6, O.pitch, O.bank);
  }
  const hang = new THREE.Vector3(), hangE = new THREE.Euler();
  // where the air pulls me for the stick m: falling, the way I look (camera yaw cy) and across; on the wing, its heading yaw
  function airPull(m, wing, yaw, cy) {
    if (wing) { const sp = m.y > 0.3 ? 22 : m.y < -0.3 ? 10 : 17; return [Math.sin(yaw) * sp, m.y > 0.3 ? -13 : m.y < -0.3 ? -5 : -8, -Math.cos(yaw) * sp]; }
    const across = m.y > 0.3 ? 10 : m.y < -0.3 ? 14 : 28;
    return [Math.sin(cy) * across + Math.cos(cy) * m.x * 16, m.y > 0.3 ? -70 : -40, -Math.cos(cy) * across + Math.sin(cy) * m.x * 16];
  }
  // where I come down if the stick stays as it is and the wing keeps its heading: the same air run ahead, the wing opening at 70 m
  function landingAt() {
    const m = input.move, a = O.air, dt = 0.25, k = 1 - Math.exp(-2.5 * dt);
    let x = A.pos.x, y = A.pos.y, z = A.pos.z, vx = a.vx, vy = a.vy, vz = a.vz, wing = O.mode === 'wing', yaw = A.yaw;
    for (let i = 0; i < 480; i++) {
      const h = ctx.heightAt(x, z);
      if (!wing && y - h < 70) { wing = true; yaw = Math.atan2(vx, -vz); }
      const [tx, ty, tz] = airPull(m, wing, yaw, A.camYaw);
      vx += (tx - vx) * k; vy += (ty - vy) * k; vz += (tz - vz) * k;
      x = B.clampTo(x + vx * dt, R.BOUNDS[0], R.BOUNDS[2]); y += vy * dt; z = B.clampTo(z + vz * dt, R.BOUNDS[1], R.BOUNDS[3]);
      const g = y - h < 400 ? ground(x, z, y + 1) : h;
      if (y <= g) return { x, y: g, z };
    }
    return null;
  }
  function land() {
    if (O.mode === 'wing') S.fold(A.pos.x, A.pos.y, A.pos.z, A.yaw, R.squadHex(teamOf(O.me)));
    airVis().object.rotation.set(0, 0, 0);
    O.landX = A.pos.x; O.landZ = A.pos.z;
    toMode('foot');
    A.vel.set(0, 0, 0); A.grounded = true;
    footButtons();
    G.sfx.beep(260, 0.1);
  }
  function outUpdate(dt) {
    const alive = O.W.jackets.map((j, i) => i).filter((i) => O.W.jackets[i].life < 2);
    if (!alive.length) return;
    if (O.watch < 0 || O.W.jackets[O.watch]?.life === 2) O.watch = alive.find((i) => teamOf(i) === teamOf(O.me)) ?? alive[0];
    const prev = input.pressed('left') || input.pressed('ability'), next = input.pressed('right') || input.pressed('fire');
    if (prev || next) { const k = alive.indexOf(O.watch), d = prev ? -1 : 1; O.watch = alive[(k + d + alive.length) % alive.length]; }
    const p = posOf(O.watch);
    if (p && p.y > M.UNDER) { const T = M.trueXZ(pcOfJ(O.watch), p.x, p.z, O.now); A.pos.set(T.x, ground(T.x, T.z), T.z); A.vel.set(0, 0, 0); }   // below: watched from the street over them
    else if (p) { A.pos.set(p.x, p.y, p.z); A.vel.set(0, 0, 0); }
    O.leaveT = input.held('interact') ? O.leaveT + dt : 0;   // a hold: Q is the key pressed most, a tap meant for a take must not end the watch
    if (O.leaveT >= 0.8) leave();
  }

  // ---------------------------------------------------------------- vehicles
  function nearVehicle() {   // the nearest with a free seat: 3 m from a scooter, 4 m from a truck
    let best = -1, bd = 1e9;
    O.W.vehicles.forEach((v, i) => { const d = (v.x - A.pos.x) ** 2 + (v.z - A.pos.z) ** 2; if (d < (v.kind === 'truck' ? 16 : 9) && d < bd && seatsFree(i).length) { best = i; bd = d; } });
    return best;
  }
  function seatsFree(i) {
    const v = O.W.vehicles[i], used = new Set((v.riders || []).map((r) => r.s));
    if (v.driver) used.add(0);
    return SEATS[v.kind].map((_, s) => s).filter((s) => !used.has(s));
  }
  function enterVehicle(i) {
    const v = O.W.vehicles[i], free = seatsFree(i);
    if (!free.length) return;
    const s = free[0];
    O.seat = { v: i, s, k: v.kind };
    if (s === 0) { v.driver = O.me + 1; O.veh = { v: 0, vy: 0 }; A.pos.set(v.x, ground(v.x, v.z), v.z); A.yaw = v.yaw; }
    else (v.riders ||= []).push({ j: O.me, s });
    seated(i, s, O.me + 1);
    if (isHost()) send('seated', [i, s, O.me + 1], 'all', 1); else send('seat', [i, s], 'host', 1);
    toMode('car');
  }
  function seated(i, s, who) {
    const v = O.W.vehicles[i];
    if (!v) return;
    if (s === 0) v.driver = who;
    else { v.riders = (v.riders || []).filter((r) => r.s !== s && r.j !== who - 1); if (who) v.riders.push({ j: who - 1, s }); }
    if (O.seat?.v === i && O.seat.s === s && who && who !== O.me + 1) { O.seat = null; ui.toast('Taken', 1200); toMode('foot'); footButtons(); }
  }
  function leaveVehicle() {
    const st = O.seat;
    if (!st) return;
    const v = O.W.vehicles[st.v];
    O.seat = null;
    if (st.s === 0) { v.driver = 0; v.x = A.pos.x; v.z = A.pos.z; v.yaw = A.yaw; send('park', [st.v, v.x * 5, v.z * 5, Math.round(v.yaw * 1000)], 'all', 1); }
    else v.riders = (v.riders || []).filter((r) => r.j !== O.me);
    send('seated', [st.v, st.s, 0], 'all', 1);
    const sx = Math.cos(A.yaw) * (st.k === 'truck' ? 1.9 : 0.8), sz = Math.sin(A.yaw) * (st.k === 'truck' ? 1.9 : 0.8);
    A.pos.set(A.pos.x + sx, 0, A.pos.z + sz); col.resolve(A.pos, 0.35, 1.8, 0.45); A.pos.y = ground(A.pos.x, A.pos.z);
    O.noUse = true;   // (footUpdate runs later in this frame and sees the same press)
    if (O.life < 2) { toMode('foot'); footButtons(); }
  }
  function carUpdate(dt) {
    const st = O.seat;
    if (!st) { toMode('foot'); return; }
    const v = O.W.vehicles[st.v];
    if (input.pressed('interact')) { leaveVehicle(); return; }
    if (st.s === 0) {
      const truck = st.k === 'truck', top = truck ? 22 : 13, acc = truck ? 6 : 5, m = input.move, V = O.veh;
      const want = m.y * top * (m.y < 0 ? 0.4 : 1) * (input.held('sprint') ? 1.1 : 1);
      V.v += B.clampTo(want - V.v, -acc * dt * (input.held('jump') ? 3 : 1), acc * dt);
      if (input.held('jump')) V.v *= 1 - Math.min(1, 3 * dt);
      A.yaw += m.x * dt * Math.min(1, Math.abs(V.v) / 3) * (truck ? 0.9 : 1.6) * Math.sign(V.v || 1);
      const fx = Math.sin(A.yaw), fz = -Math.cos(A.yaw);
      A.pos.x += fx * V.v * dt; A.pos.z += fz * V.v * dt;
      if (!R.inBounds(A.pos.x, A.pos.z)) { A.pos.x = B.clampTo(A.pos.x, R.BOUNDS[0], R.BOUNDS[2]); A.pos.z = B.clampTo(A.pos.z, R.BOUNDS[1], R.BOUNDS[3]); V.v = 0; }
      if (col.resolve(A.pos, truck ? 1.2 : 0.4, 1.6, 0.5)) V.v *= 0.5;
      const g = ground(A.pos.x, A.pos.z, A.pos.y + 0.6);
      V.vy -= 14 * dt; A.pos.y += V.vy * dt;
      if (A.pos.y <= g || A.pos.y - g < 0.25) { A.pos.y = g; V.vy = 0; }
      A.vel.set(fx * V.v, V.vy, fz * V.v);
      v.x = A.pos.x; v.z = A.pos.z; v.yaw = A.yaw;
      if (input.pressed('horn')) G.sfx.beep(truck ? 300 : 700, 0.25);
    } else {
      // a passenger rides where the driver is drawn
      const d = v.driver ? posOf(v.driver - 1) : v;
      if (!v.driver && !d) return;
      const seat = SEATS[st.k][st.s], yaw = d.yaw ?? v.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
      A.pos.set(d.x + c * seat[0] - s * seat[2], (d.y ?? ground(d.x, d.z)) + 0.6 + seat[1], d.z + s * seat[0] + c * seat[2]);
      A.vel.set(0, 0, 0);
      const ch = airVis();
      if (ch.object.parent !== ctx.scene) ctx.scene.add(ch.object);
      ch.object.position.copy(A.pos); ch.object.rotation.y = -A.camYaw; ch.update(dt, 0, false);
      if (O.life === 0 && O.sel < 2) fire(dt);   // a passenger paints out of the window
    }
    if (st.k === 'scoot' && st.s === 0) {
      const ch = airVis();
      if (ch.object.parent !== ctx.scene) ctx.scene.add(ch.object);
      ch.object.position.set(A.pos.x, A.pos.y + 0.2, A.pos.z); ch.object.rotation.y = -A.yaw; ch.update(dt, 0, false);
    }
  }

  // ---------------------------------------------------------------- firing
  const ballsOut = [];
  function aimPoint(out) {
    const cam = ctx.camera, dir = new THREE.Vector3();
    cam.getWorldDirection(dir);
    const o = cam.position, far = 400;
    let t = col.segmentHit(o.x, o.y, o.z, o.x + dir.x * far, o.y + dir.y * far, o.z + dir.z * far) * far;
    // the range of a jacket at the crosshair or close beside it (a body and a bit, 3.5 % of the range): the arc is lifted for that range,
    // so a ball aimed a hair off flies past the jacket rather than over its head toward the ground far behind
    for (const i of targetsNear(me(), 120)) {
      if (i === O.me) continue;
      const p = posOf(i);
      if (!p) continue;
      const rx = p.x - o.x, rz = p.z - o.z, along = rx * dir.x + (p.y + 1.1 - o.y) * dir.y + rz * dir.z;
      if (along <= 0 || along >= t) continue;
      const cx = o.x + dir.x * along - p.x, cz = o.z + dir.z * along - p.z, cy = o.y + dir.y * along - p.y - 1.1, near = Math.max(1, along * 0.035);
      if (cx * cx + cz * cz + cy * cy < near * near) t = along;
    }
    return out.set(o.x + dir.x * t, o.y + dir.y * t, o.z + dir.z * t);
  }
  const aimV = new THREE.Vector3();
  function fire(dt) {
    const h = held();
    O.fireCD -= dt;
    if (O.reload) { O.reload.t -= dt; if (O.reload.t <= 0) finishReload(); return; }
    if (O.sel === 2) { usePouch(); return; }
    if (!h) { if (firePressed() && O.fireCD <= 0) { O.fireCD = R.ROLLER.swing; roller(); } return; }
    const M = R.MARKERS[R.kindOf(h.code)];
    const want = M.auto ? fireHeld() : firePressed();
    if (!want || O.fireCD > 0) return;
    if (h.hop <= 0) { startReload(); return; }
    O.fireCD = 1 / M.rate;
    h.hop -= 1;
    const muzzle = { x: A.pos.x + Math.cos(A.camYaw) * 0.3, y: A.pos.y + 1.45, z: A.pos.z + Math.sin(A.camYaw) * 0.3 };
    const P = aimPoint(aimV), dx = P.x - muzzle.x, dy = P.y - muzzle.y, dz = P.z - muzzle.z, d = Math.hypot(dx, dz) || 1;
    const fly = d / M.speed, lift = 0.5 * 9.8 * fly * fly;   // aim up so the arc meets the point
    const yaw = Math.atan2(dx, -dz), pitch = Math.atan2(dy + lift, d);
    const m = [O.me, h.code, muzzle.x * 10, muzzle.y * 10, muzzle.z * 10, yaw * 1000, pitch * 1000, 1, 0, 0, 0, (Math.random() * 1e6) | 0];
    spawnShot(m, true, O.aim ? R.MARKERS[R.kindOf(h.code)].spread[1] / R.MARKERS[R.kindOf(h.code)].spread[0] : 1);
    sendNear('shot', m, A.pos.x, A.pos.z, 1);
    sound(R.kindOf(h.code));
    O.stats.shots += R.MARKERS[R.kindOf(h.code)].pellets || 1;   // (balls, so hits / shots is a hit rate)
    if (h.hop <= 0 && hasAmmo(h)) startReload();
  }
  const hasAmmo = (h) => O.ammo[R.MARKERS[R.kindOf(h.code)].ammo] > 0;
  function startReload() {
    const h = held();
    if (!h || O.reload || h.hop >= R.hopperOf(h.code)) return;
    if (!hasAmmo(h)) { ui.toast(`No ${R.KIND_NAME[R.MARKERS[R.kindOf(h.code)].ammo]}`, 1200); return; }
    const M = R.MARKERS[R.kindOf(h.code)];
    O.reload = { t: (M.perShell ? M.reload * (R.hopperOf(h.code) - h.hop) : M.reload) * R.TIER_RELOAD[R.tierOf(h.code)] };
  }
  function finishReload() {
    const h = held();
    O.reload = null;
    if (!h) return;
    const M = R.MARKERS[R.kindOf(h.code)], n = Math.min(R.hopperOf(h.code) - h.hop, O.ammo[M.ammo]);
    h.hop += n; O.ammo[M.ammo] -= n;
  }
  function roller() {
    const fx = Math.sin(A.camYaw), fz = -Math.cos(A.camYaw);
    for (const i of targetsNear(me(), 3)) {
      const p = posOf(i);
      const dx = p.x - A.pos.x, dz = p.z - A.pos.z, d = Math.hypot(dx, dz);
      if (d < R.ROLLER.reach && (dx * fx + dz * fz) / (d || 1) > 0.5) { dealHit(i, R.ROLLER.dmg, 0, false, p); break; }
    }
    S.splat(A.pos.x + fx * 1.5, ground(A.pos.x + fx * 1.5, A.pos.z + fz * 1.5, A.pos.y + 1), A.pos.z + fz * 1.5, 0, 1, 0, R.squadHex(teamOf(O.me)), 0.6);
  }
  // balls of a shot into the air. mine: this browser decides what they hit (my own shots and my kept bots').
  function spawnShot(m, mine, aim = 1) {
    const list = R.shotBalls(m, [], aim), by = m[0];
    const pc = pcOfJ(by);
    for (const b of list) O.balls.push({ ...b, px: b.x, py: b.y, pz: b.z, by, item: m[1], mine, age: -b.at, col: R.squadHex(teamOf(by)), sx: b.x, sz: b.z, pc });
  }
  function stepBalls(dt) {
    for (let k = O.balls.length - 1; k >= 0; k--) {
      const b = O.balls[k];
      b.age += dt;
      if (b.age < 0) continue;
      const ox = b.x, oy = b.y, oz = b.z;
      b.vy -= 9.8 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      let t = col.segmentHit(ox, oy, oz, b.x, b.y, b.z), hitJ = -1, head = false;
      const g = ground(b.x, b.z, oy + 0.5);
      if (b.y < g && t >= 1) t = Math.max(0, Math.min(1, (oy - g) / Math.max(1e-3, oy - b.y)));
      // bodies: mine test everybody; a bot's ball from elsewhere tests me only (the target decides)
      const cands = b.mine ? targetsNear({ x: b.x, z: b.z, pc: b.pc }, 6 + Math.hypot(b.vx, b.vz) * dt) : (b.by >= 0 && !isHuman(b.by) && O.life < 2 && O.me >= 0 && M.meets(b.pc, b.x, b.z, myPc(), A.pos.x, A.pos.z, O.now) ? [O.me] : []);
      for (const i of cands) {
        if (i === b.by || teamOf(i) === teamOf(b.by) || (b.mine && b.by !== O.me && isHuman(i) && i !== O.me)) continue;   // a bot's ball: people decide for themselves
        const p = posOf(i);
        if (!p) continue;
        const s = segCapsule(ox, oy, oz, b.x, b.y, b.z, p, O.W.jackets[i]?.life === 1);
        if (s >= 0 && s < t) { t = s; hitJ = i; head = oy + (b.y - oy) * s > p.y + 1.5; }
      }
      if (t < 1 || b.age > 4) {
        const hx = ox + (b.x - ox) * t, hy = oy + (b.y - oy) * t, hz = oz + (b.z - oz) * t;
        if (hitJ >= 0) {
          const d = Math.hypot(hx - b.sx, hz - b.sz), dmg = R.ballDamage(b.item, d, head);
          if (b.mine) dealHit(hitJ, dmg, b.item, head, { x: hx, y: hy, z: hz }, b.by);
          else if (hitJ === O.me) hurtMe(dmg, b.by, b.item, head, { x: b.sx, z: b.sz });
        } else if (t < 1 && dist2({ x: hx, z: hz }, A.pos) < 140 * 140) {
          const onGround = Math.abs(hy - ground(hx, hz, hy + 0.3)) < 0.25, l = Math.hypot(b.vx, b.vz) || 1;
          S.splat(hx, hy, hz, onGround ? 0 : -b.vx / l, onGround ? 1 : 0, onGround ? 0 : -b.vz / l, b.col, 0.35 + Math.random() * 0.25);
        }
        O.balls.splice(k, 1);
        continue;
      }
      S.ball(b.x, b.y, b.z, b.col);
    }
  }
  // where a segment first meets a body (a capsule 0.35 m wide, 1.8 m tall, lying when splatted): 0..1, or -1
  function segCapsule(ax, ay, az, bx, by, bz, p, lying) {
    const top = lying ? 0.5 : 1.8, r = 0.38, dx = bx - ax, dz = bz - az, fx = ax - p.x, fz = az - p.z;
    const a = dx * dx + dz * dz, bq = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - r * r;
    let s;
    if (a < 1e-9) s = c <= 0 ? 0 : -1;
    else { const disc = bq * bq - 4 * a * c; if (disc < 0) return -1; s = (-bq - Math.sqrt(disc)) / (2 * a); if (s < 0) s = c <= 0 ? 0 : -1; }
    if (s < 0 || s > 1) return -1;
    const y = ay + (by - ay) * s;
    return y >= p.y && y <= p.y + top ? s : -1;
  }
  // what my ball (or my kept bot's) did to jacket i
  function dealHit(i, dmg, item, head, at, by = O.me) {
    if (dmg <= 0) return;
    const J = O.W.jackets[i];
    if (by === O.me) { hud.tick(J.coat > 0); hud.num(at.x, at.y + 0.3, at.z, dmg, J.coat > 0); O.dealt += dmg; O.stats.hits++; }
    if (i === O.me) { hurtMe(dmg, by, item, head, at); return; }
    if (isHuman(i)) { send('hit', [i, dmg * 10, item, head ? 1 : 0, by], idOfJ(i) || 'all', 2); return; }
    if (kept.has(i)) { kept.hurt(i, dmg, by, item); return; }
    if (isHost() && J.keeper < 0) { hurtBot(i, dmg, by, item); return; }
    send('hitb', [i, dmg * 10, item, head ? 1 : 0, by], J.keeper >= 0 ? O.idOf.get(O.W.roster[J.keeper]?.code) || 'host' : 'host', 2);
  }
  // paint on a bot nobody keeps (the host)
  function hurtBot(i, dmg, by, item) {
    const J = O.W.jackets[i];
    if (J.life === 2) return;
    if (J.life === 1) { J.grit -= dmg / 10; if (J.grit <= 0) ko(i, by, item); return; }
    R.hurt(J, dmg);
    J.fought = O.t;
    if (J.clean <= 0) ko(i, by, item);
  }
  function sound(k) {
    const au = ctx.audio;
    if (!au?.ac) return;
    const f = [0, 520, 380, 160, 900][k] || 400;
    au.noise({ dur: k === 3 ? 0.16 : 0.06, gain: 0.05, filter: 'bandpass', f, q: 1.2, attack: 0.002 });
    au.tone({ type: 'triangle', f: f * 0.5, f1: f * 0.3, dur: 0.07, gain: 0.03 });
  }

  // ---------------------------------------------------------------- the pouch, Balloons and Banners
  function usePouch() {
    const p = O.pouch[O.pi];
    if (!p || O.use) return;
    const k = R.kindOf(p.code);
    if (!firePressed()) return;
    if (k === R.K.BALLOON) { take(p); throwBalloon(); return; }
    if (k === R.K.BANNER) { if (placeBanner()) take(p); return; }
    const P = R.POUCH[k];
    if ((P.clean && O.clean >= P.upTo) || (P.coat && O.coat >= P.upTo)) { ui.toast(P.clean ? 'Health is full' : 'Coat is full', 1000); return; }
    O.use = { t: 0, dur: P.use, label: R.KIND_NAME[k], done: () => { take(p); R.usePouchOn(O, k); } };
  }
  function take(p) { p.n -= 1; if (p.n <= 0) { O.pouch.splice(O.pouch.indexOf(p), 1); O.pi = 0; if (!O.pouch.length) O.sel = O.slots[0] ? 0 : O.slots[1] ? 1 : 0; } }
  function throwBalloon() {
    const yaw = A.camYaw, pitch = Math.max(0.25, A.camPitch + 0.45), v = R.BALLOON.speed;
    const m = [A.pos.x * 10, (A.pos.y + 1.6) * 10, A.pos.z * 10, Math.sin(yaw) * Math.cos(pitch) * v * 10, Math.sin(pitch) * v * 10, -Math.cos(yaw) * Math.cos(pitch) * v * 10, O.me];
    balloon(m, true);
    sendNear('throw', m, A.pos.x, A.pos.z, 1);
  }
  function balloon(m, mine) { O.booms.push({ x: m[0] / 10, y: m[1] / 10, z: m[2] / 10, vx: m[3] / 10, vy: m[4] / 10, vz: m[5] / 10, by: m[6], mine, age: 0 }); }
  function stepBooms(dt) {
    for (let k = O.booms.length - 1; k >= 0; k--) {
      const b = O.booms[k], ox = b.x, oy = b.y, oz = b.z;
      b.age += dt; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const t = col.segmentHit(ox, oy, oz, b.x, b.y, b.z), g = ground(b.x, b.z, oy + 0.5);
      if (t < 1 || b.y <= g || b.age > 5) {
        const x = ox + (b.x - ox) * Math.min(1, t), z = oz + (b.z - oz) * Math.min(1, t), y = Math.max(g, oy + (b.y - oy) * Math.min(1, t));
        const hex = R.squadHex(teamOf(b.by));
        for (let s = 0; s < 6; s++) S.splat(x + (Math.random() - 0.5) * 5, ground(x, z, y + 1), z + (Math.random() - 0.5) * 5, 0, 1, 0, hex, 0.7 + Math.random() * 0.6);
        // the target decides: me, and the bots I keep
        const hits = [O.me, ...kept.ids()].filter((i) => i >= 0 && O.W.jackets[i]?.life < 2 && teamOf(i) !== teamOf(b.by));
        for (const i of hits) { const p = posOf(i), d = Math.hypot(p.x - x, p.z - z, (p.y + 0.9 - y) * 0.5); const dmg = R.balloonDamage(d); if (dmg > 0) { if (i === O.me) hurtMe(dmg, b.by, R.K.BALLOON * 8, false, { x, z }); else kept.hurt(i, dmg, b.by, R.K.BALLOON * 8); } }
        if (isHost()) for (const [i, J] of O.W.jackets.entries()) if (!isHuman(i) && J.keeper < 0 && J.life < 2 && J.landed && !J.pc && y < M.UNDER && teamOf(i) !== teamOf(b.by) && (J.x - x) ** 2 + (J.z - z) ** 2 < 20) hurtBot(i, R.balloonDamage(Math.hypot(J.x - x, J.z - z)), b.by, R.K.BALLOON * 8);
        O.booms.splice(k, 1);
        continue;
      }
      S.prop(PART.BALLOON, b.x, b.y - 0.6, b.z, b.age * 6, 1, R.squadHex(teamOf(b.by)));
    }
  }
  function placeBanner() {
    const yaw = A.camYaw, x = A.pos.x + Math.sin(yaw) * R.BANNER.ahead, z = A.pos.z - Math.cos(yaw) * R.BANNER.ahead;
    const ys = [-1.4, 0, 1.4].map((s) => ground(x + Math.cos(yaw) * s, z + Math.sin(yaw) * s, A.pos.y + 1));
    if (myPc() || Math.max(...ys) - Math.min(...ys) > R.BANNER.level || col.segmentHit(A.pos.x, A.pos.y + 1, A.pos.z, x, A.pos.y + 1, z) < 1) { ui.toast('No room for a Banner here', 1200); return false; }   // (none below: a Banner goes out as x, z on the street)
    const m = [x * 5, z * 5, yaw * 1000];
    banner(m);
    send('wall', m, 'all', 1);
    return true;
  }
  let bannerN = 0;
  function banner(m) {
    const x = m[0] / 5, z = m[1] / 5, yaw = m[2] / 1000, id = `paint:bn:${bannerN++}`;
    col.addBox(x, z, R.BANNER.w / 2, 0.08, -yaw, { id, bottom: ground(x, z) - 0.2, top: ground(x, z) + R.BANNER.h, walkable: false });
    O.banners.push({ x, z, yaw, y: ground(x, z), id, until: O.t + R.BANNER.life });
  }

  // ---------------------------------------------------------------- jackets: where they are drawn
  const P0 = {};
  function posOf(i) {
    const W = O.W, J = W.jackets[i];
    if (!J) return null;
    if (i === O.me) return { x: A.pos.x, y: A.pos.y, z: A.pos.z, yaw: A.yaw };
    if (kept.has(i)) return kept.pos(i);
    if (isHuman(i)) { const p = drawnOf(idOfJ(i)); return p ? { x: p.x, y: p.y, z: p.z, yaw: p.yaw } : null; }
    const lead = !J.landed && B.leadOf(W, i);
    if (lead) {   // flying with its person (paint_bots.js abstractStep): beside them, doing what they do
      const p = posOf(lead.j);
      if (!p) return null;
      const [x, z] = B.beside(p.x, p.z, p.yaw, i), dy = B.SIDE[i % 4][2] * B.clampTo((p.y - ground(p.x, p.z, p.y)) / 15, 0, 1);   // level with them near the ground
      return { x, y: p.y + dy, z, yaw: p.yaw, act: airAct(lead.j) };
    }
    if (!J.landed && W.air[i] && O.t < W.air[i].jt + W.air[i].dur) {
      const P = R.botAirAt(W.air[i], W.L, O.t, P0), gy = ground(P.x, P.z);
      return { x: P.x, y: P.act === 5 ? R.HIVE_Y - 16 : gy + P.y, z: P.z, yaw: Math.atan2(P.x - W.air[i].jx, -(P.z - W.air[i].jz)), act: P.act };
    }
    if (J.pc) { const p = M.view(J.pc, J.x, J.z, O.now, ctx.marta?.train, ctx.marta?.off); p.yaw = J.yaw; return p; }   // below the street
    const d = O.drawn[i];
    if (!d) return { x: J.x, y: ground(J.x, J.z), z: J.z, yaw: J.yaw };
    const now = performance.now() - 200, k = d.t1 > d.t0 ? B.clampTo((now - d.t0) / (d.t1 - d.t0), 0, 1.5) : 1;
    const x = d.x0 + (d.x1 - d.x0) * k, z = d.z0 + (d.z1 - d.z0) * k;
    if (!d.y || Math.abs(d.gx - x) + Math.abs(d.gz - z) > 0.5) { d.y = ground(x, z); d.gx = x; d.gz = z; }
    return { x, y: d.y, z, yaw: J.yaw };
  }
  // what a person does in the air (R.ACT), as their mode says: 0 once landed
  function airAct(j) {
    const m = j === O.me ? `veh:pb_${O.mode}` : drawnOf(idOfJ(j))?.mode || '';
    return m === 'veh:pb_hive' || m === 'veh:pb_wait' ? R.ACT.HIVE : m === 'veh:pb_fall' ? R.ACT.FALL : m === 'veh:pb_wing' ? R.ACT.WING : 0;
  }
  function noteDrawn() {   // a new state or step: interpolation from here
    const now = performance.now();
    O.W.jackets.forEach((J, i) => {
      const d = O.drawn[i] || (O.drawn[i] = { x0: J.x, z0: J.z, x1: J.x, z1: J.z, t0: now - 200, t1: now, y: 0, gx: 0, gz: 0 });
      if (Math.abs(J.x - d.x1) + Math.abs(J.z - d.z1) > 30) { d.x0 = J.x; d.z0 = J.z; } else { const k = d.t1 > d.t0 ? B.clampTo((now - 200 - d.t0) / (d.t1 - d.t0), 0, 1) : 1; d.x0 = d.x0 + (d.x1 - d.x0) * k; d.z0 = d.z0 + (d.z1 - d.z0) * k; }
      d.x1 = J.x; d.z1 = J.z; d.t0 = now - 200; d.t1 = now + (isHost() ? 300 : 0);
    });
  }
  // jackets near a place that can be hit (up or splatted, landed, not me unless asked) and where paint from it can reach (p.pc)
  function targetsNear(p, r) {
    const out = [];
    O.W.jackets.forEach((J, i) => {
      if (J.life === 2 || (!J.landed && !isHuman(i) && i !== O.me)) return;
      const q = i === O.me ? A.pos : kept.has(i) ? kept.pos(i) : isHuman(i) ? drawnOf(idOfJ(i)) : J, pc = q && pcOfJ(i);
      if (q && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < r * r && (!(p.pc || pc) || M.meets(p.pc, p.x, p.z, pc, q.x, q.z, O.now))) out.push(i);
    });
    return out;
  }
  // where jacket i is (paint_marta.js pc): mine, a kept bot's, a person's by their pose, else as the host has it
  function pcOfJ(i) {
    if (i === O.me) return myPc();
    if (kept.has(i)) return kept.pc(i);
    if (isHuman(i)) { const p = drawnOf(idOfJ(i)); return p ? M.pcOf(p.mode, p.y) : 0; }
    return O.W.jackets[i]?.pc || 0;
  }
  const meetsJ = (p, i) => { const q = posOf(i); return !!q && M.meets(p.pc, p.x, p.z, pcOfJ(i), q.x, q.z, O.now); };

  // ---------------------------------------------------------------- kept bots (paint_kept.js)
  const kept = createKept(ctx, {
    get O() { return O; }, S, posOf, airAct, targetsNear, meets: meetsJ, itemsNear, grab, drop, ko, dealHit, spawnShot, sendNear, send, isHuman, teamOf, ground, segCapsule, sound,
  });

  // ---------------------------------------------------------------- the host: clock, abstract bots, keepers, state
  function hostTick(dt) {
    const W = O.W;
    W.t = O.t;
    if (O.t >= 0 && W.phase < 2) W.phase = O.t < W.L.dur ? 1 : 2;
    if (O.party && O.t < 0 && (O.beatT = (O.beatT || 0) + dt) > 1) { O.beatT = 0; send('vit', vit(), 'all', 0); }   // the server hands a quiet host's round over after 4 s
    if ((O.stepT += dt) >= 0.5 && O.t > 0 && W.phase < 3) {
      O.stepT = 0;
      if (O.party) gone(0.5);
      W.jackets.forEach((J, i) => { J.bot = !isHuman(i); });   // (the roster says who is a person, on every host)
      const before = W.jackets.map((j) => j.life);
      B.abstractStep(W, 0.5 * FAST);
      W.jackets.forEach((J, i) => { if (J.life !== before[i]) { send('ko', [i, J.by, J.item, J.life], 'all', 3); feed(i, J.by, J.item, J.life); } });
      noteDrawn();
      // keepers: every member's focus (an out one: where it watches)
      const focus = W.roster.map((r, k) => {
        if (r.code === O.code) return { r: k, x: A.pos.x, z: A.pos.z };
        const p = drawnOf(O.idOf.get(r.code));
        return p && party()?.others().some((m) => m.id === O.idOf.get(r.code)) ? { r: k, x: p.x, z: p.z } : null;
      }).filter(Boolean);
      B.keepers(W, focus, lean);
      if (W.alive <= 0 || (O.t > R.LENGTH + R.BLEED && W.phase < 3)) { rank(W); W.phase = 3; }
    }
    // late joiners take a bot's jacket, before 3:00
    if (O.party && (O.lateT = (O.lateT || 0) + dt) > 1) {
      O.lateT = 0;
      refreshIds();
      for (const m of party()?.others() || []) {
        const c = R.code(m.id, O.seed);
        if (W.roster.some((r) => r.code === c) || W.roster.length >= R.ROSTER || O.t > 180) continue;
        const j = W.jackets.findIndex((J, i) => !isHuman(i) && J.life === 0 && !kept.has(i) && (O.t < W.L.dur ? !J.landed : true));
        if (j >= 0) { W.roster.push({ code: c, j, place: 0 }); Object.assign(W.jackets[j], { keeper: -1, bot: false }); }
      }
    }
    for (const r of W.roster) { if (r.code === O.code) continue; const p = drawnOf(O.idOf.get(r.code)), J = W.jackets[r.j]; if (p && J) { J.x = p.x; J.z = p.z; J.yaw = p.yaw; J.pc = M.pcOf(p.mode, p.y); J.landed = J.landed || !/^veh:pb_(hive|fall|wing)$/.test(p.mode || ''); if (!J.landed) J.act = airAct(r.j); } }
    if (O.party && O.t >= 0 && (O.stateT += dt) >= 0.2) sendState();
  }
  function sendState() {
    const W = O.W;
    O.stateT = 0;
    W.roster.forEach((r) => { r.place = W.jackets[r.j]?.place || 0; });
    W.mark = O.code;
    const me = W.jackets[O.me];
    if (me) { me.x = A.pos.x; me.z = A.pos.z; me.yaw = A.yaw; me.clean = O.clean; me.coat = O.coat; }
    party()?.send('state', R.pack(W, O.stateK++), 'all');
  }
  // a member who left the round up (quit, closed the page) leaves its jacket to a bot after 3 s, so it can still be painted
  function gone(dt) {
    const W = O.W, here = new Set((party()?.others() || []).map((m) => R.code(m.id, O.seed)));
    for (let k = W.roster.length - 1; k >= 0; k--) {
      const r = W.roster[k], J = W.jackets[r.j];
      if (r.code === O.code || here.has(r.code) || !J || J.life === 2) { r.away = 0; continue; }
      if ((r.away = (r.away || 0) + dt) < 3) continue;
      W.roster.splice(k, 1);
      for (const Q of W.jackets) if (Q.keeper >= k) Q.keeper = Q.keeper === k ? -1 : Q.keeper - 1;
      Object.assign(J, { bot: true, keeper: -1, landed: true, goal: -1, tx: J.x, tz: J.z, gear: Math.max(J.gear || 0, J.held ? 2 : 0) });
      O.drawn[r.j] = null;
      for (const v of W.vehicles) { if (v.driver === r.j + 1) v.driver = 0; if (v.riders) v.riders = v.riders.filter((q) => q.j !== r.j); }
    }
  }
  // time is up: the squads still up are placed by most jackets up, then the most Clean; the first wins
  function rank(W) {
    const score = (t) => W.jackets.reduce((s, J) => s + (J.team === t && J.life === 0 ? 1000 + J.clean + (J.coat || 0) : 0), 0);
    const up = [...B.teamsUp(W)].sort((a, b) => score(b) - score(a));
    up.forEach((t, k) => { for (const J of W.jackets) if (J.team === t) J.place = k + 1; });
    if (up.length) W.winner = up[0];
    else if (W.winner < 0) W.winner = 0;
  }
  // a state from the host: the round as the host has it (not me, nor the bots I keep)
  function hearState(n) {
    if (!O?.on || !R.check(n)) return;
    const W = O.W, mine = { life: O.life }, keepIdx = myRoster(), keep = new Map();
    for (const i of kept.ids()) keep.set(i, { ...W.jackets[i] });
    const meJ = O.me >= 0 ? { ...W.jackets[O.me] } : null;
    const landed = W.jackets.map((j) => j.landed);
    R.unpack(n, W);
    for (const r of W.roster) if (r.place && W.jackets[r.j]) W.jackets[r.j].place = r.place;   // places (a time-out's too) are the host's
    W.jackets.forEach((J, i) => { J.landed = landed[i] || J.act === R.ACT.IDLE || J.act === R.ACT.FIRE || J.act === R.ACT.HEAL || J.act === R.ACT.DRIVE || J.act === R.ACT.RIDE; });
    for (const [i, J] of keep) if (W.jackets[i].keeper === keepIdx && W.jackets[i].life !== 2) Object.assign(W.jackets[i], { x: J.x, z: J.z, yaw: J.yaw, clean: J.clean, coat: J.coat, held: J.held });
    if (meJ) Object.assign(W.jackets[O.me], { x: meJ.x, z: meJ.z, clean: O.clean, coat: O.coat, life: Math.max(mine.life, W.jackets[O.me].life === 2 ? 2 : mine.life) });
    if (O.t < 0 || Math.abs(W.t - O.t) > 1.2) O.t = W.t;
    O.go = O.go || W.t > 0;
    { const r = myRoster(); if (r >= 0 && (O.me !== W.roster[r].j || O.mode === 'wait')) joinAs(W.roster[r].j); }
    if (O.me >= 0 && W.jackets[O.me].life === 2 && O.life < 2) { O.life = 2; mineKnocked(W.jackets[O.me].by ?? -1, 0); }
    O.lastState = performance.now();
    refreshIds();
    noteDrawn();
  }
  // this member's jacket (a late joiner gets a bot's): in the Hive, or a late drop from 300 m, or watching
  function joinAs(j) {
    O.me = j;
    const W = O.W, J = W.jackets[j];
    J.bot = false;
    O.life = J.life === 2 ? 2 : 0; O.clean = 100; O.coat = 0;
    if (O.t < W.L.dur - 2) { toMode('hive'); return; }
    if (O.t < 180 && J.life === 0) {
      const p = J.landed ? { x: J.x, z: J.z } : posOf(j);
      A.pos.set(p.x, ground(p.x, p.z) + 300, p.z);
      O.air = { vx: 0, vy: -20, vz: 0 };
      O.slots = [{ code: R.K.POP * 8, hop: 12 }, null]; O.ammo[5] = 30;
      toMode('fall');
      ui.banner('LATE DROP', 'You take a jacket in the round. Glide in!', 2600);
      return;
    }
    O.life = 2; toMode('out');
  }

  // ---------------------------------------------------------------- party messages
  const P = (fn) => (from, n) => { if (O?.on && O.party) try { fn(from, n); } catch (e) { ctx.report('paint', e); } };
  const upOf = (from) => { const j = jOfId(from); return j >= 0 && O.W.jackets[j].life < 2 ? j : -1; };
  const bots = (i) => i >= 0 && i < R.JACK && !isHuman(i);
  const fromHost = (from) => from === ctx.party?.mine?.host;
  const keeps = (from, i) => bots(i) && O.W.jackets[i].keeper >= 0 && O.W.roster[O.W.jackets[i].keeper]?.code === R.code(from, O.seed);
  const speaksFor = (from, i) => fromHost(from) || jOfId(from) === i || keeps(from, i);   // the host, the jacket's player, or its bot's keeper
  // (x, z) near the sender, or near a bot it keeps (where the host has them): takes and drops from far away are forged (25 m: far
  // players are drawn up to 2 s late, server/wire.js)
  const nearFrom = (from, x, z, r) => { const p = drawnOf(from); if (p && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true; return O.W.jackets.some((J, i) => keeps(from, i) && (J.x - x) ** 2 + (J.z - z) ** 2 < r * r); };
  ctx.party?.on('vit', P((from, n) => { const j = jOfId(from); if (j < 0 || !R.fits(n, [[0, 100], [0, 100], [0, 2], [0, 255]])) return; const J = O.W.jackets[j]; J.clean = n[0]; J.coat = n[1]; if (n[2] > J.life) J.life = n[2]; J.held = n[3] >> 3; J.hc = n[3]; J.landed = true; }));
  ctx.party?.on('shot', P((from, n) => {
    if (!R.fits(n, [[0, 31], [8, 40], [-30000, 50000], [-1000, 50000], [-30000, 30000], [-7000, 7000], [-1600, 1600], [1, 12], [0, 500], [-800, 800], [-800, 800], [0, 2 ** 31]])) return;   // (y up to 5 km: MARTA's room)
    const j = jOfId(from), by = n[0];
    if (!(by === j || (bots(by) && O.W.jackets[by].keeper >= 0 && O.W.roster[O.W.jackets[by].keeper]?.code === R.code(from, O.seed)))) return;
    const p = by === j ? drawnOf(from) : O.W.jackets[by];
    if (p && (p.x - n[2] / 10) ** 2 + (p.z - n[4] / 10) ** 2 > 12 * 12) return;   // far from where it was drawn
    O.W.jackets[by].shotF = ctx.frame;
    spawnShot(n, false);
  }));
  // a hit is taken from the shooter only: the sender's own jacket while up, or a live bot it keeps, within a ball's reach of the target
  const shooter = (from, by, x, z) => {
    const J = O.W.jackets[by], p = by === jOfId(from) ? drawnOf(from) : keeps(from, by) ? J : null;
    return !!p && J.life < 2 && (by !== jOfId(from) || J.life === 0) && (p.x - x) ** 2 + (p.z - z) ** 2 < REACH * REACH;
  };
  ctx.party?.on('hit', P((from, n) => {
    if (!R.fits(n, [[0, 31], [0, 2000], [0, 255], [0, 1], [0, 31]]) || n[0] !== O.me || !shooter(from, n[4], A.pos.x, A.pos.z)) return;
    hurtMe(Math.min(n[1] / 10, R.maxHit(n[2])), n[4], n[2], !!n[3], drawnOf(from));
  }));
  ctx.party?.on('hitb', P((from, n) => {
    if (!R.fits(n, [[0, 31], [0, 2000], [0, 255], [0, 1], [0, 31]]) || !bots(n[0])) return;
    const q = posOf(n[0]);
    if (!q || !shooter(from, n[4], q.x, q.z)) return;
    const dmg = Math.min(n[1] / 10, R.maxHit(n[2]));
    if (kept.has(n[0])) kept.hurt(n[0], dmg, n[4], n[2]); else if (isHost()) hurtBot(n[0], dmg, n[4], n[2]);
  }));
  ctx.party?.on('ko', P((from, n) => {
    if (!R.fits(n, [[0, 31], [-1, 31], [0, 255], [1, 2]]) || !speaksFor(from, n[0])) return;
    const J = O.W.jackets[n[0]];
    if (!J || J.life >= n[3] || n[0] === O.me) return;
    if (n[3] === 2 && J.life === 1) { J.life = 2; B.settle(O.W); feed(n[0], n[1], n[2], 2); if (ofMySquadDone()) mineKnocked(n[1], n[2]); return; }
    ko(n[0], n[1], n[2], n[3]);
  }));
  const ofMySquadDone = () => O.me >= 0 && O.life === 1 && !B.teamUp(O.W, teamOf(O.me));
  ctx.party?.on('rinse', P((from, n) => { if (R.fits(n, [[0, 31], [0, 1]]) && n[0] === O.me && n[1]) ui.toast(`${nameOfId(from)} is rinsing you`, 1500); }));
  ctx.party?.on('up', P((from, n) => {
    if (!R.fits(n, [[0, 31]])) return;
    const J = O.W.jackets[n[0]];
    if (!J || J.life !== 1 || !(fromHost(from) || O.W.jackets.some((M, k) => k !== n[0] && M.team === J.team && M.life === 0 && speaksFor(from, k)))) return;
    J.life = 0; J.clean = R.RINSE_UP;
    if (n[0] === O.me) { O.life = 0; O.clean = R.RINSE_UP; ui.banner('RINSED', 'Back in it', 1400); toMode('foot'); footButtons(); }
    kept.rinsed(n[0]);
  }));
  ctx.party?.on('grab', P((from, n) => {
    if (!isHost() || !R.fits(n, [[0, R.IDS - 1], [1, 32767]])) return;
    if (!(n[1] === R.code(from, O.seed) || (n[1] <= R.JACK && keeps(from, n[1] - 1)))) return;   // for itself or a bot it keeps
    const it = itemAt(n[0]);
    if (!O.W.taken[n[0]] && !(it && nearFrom(from, it.x, it.z, 25))) return;
    if (!O.W.taken[n[0]]) got(n[0], n[1]);
    send('got', [n[0], O.owner.get(n[0]) ?? 32767], 'all', 1);   // taken before: its owner (32767: nobody here knows), so it is not had twice
  }));
  ctx.party?.on('got', P((from, n) => { if (fromHost(from) && R.fits(n, [[0, R.IDS - 1], [1, 32767]])) got(n[0], n[1]); }));
  ctx.party?.on('drop', P((from, n) => {
    if (!isHost() || !R.fits(n, [[-15000, 25000], [-15000, 15000], [0, 120], [0, 120], [0, 120], [0, 120]]) || !nearFrom(from, n[0] / 5, n[1] / 5, 25)) return;
    const codes = n.slice(2).map((c) => (c && spend(from, c) ? c : 0));   // gear nobody gave the sender is made of nothing: left out
    if (!codes.some(Boolean)) return;
    const first = O.freeId;
    dropped(first, n[0] / 5, n[1] / 5, codes);
    send('dropped', [first, n[0], n[1], ...codes], 'all', 1);
  }));
  ctx.party?.on('dropped', P((from, n) => { if (!isHost() && fromHost(from) && R.fits(n, [[R.ID_FREE, R.IDS - 1], [-15000, 25000], [-15000, 15000], [0, 120], [0, 120], [0, 120], [0, 120]])) dropped(n[0], n[1] / 5, n[2] / 5, n.slice(3)); }));
  ctx.party?.on('seat', P((from, n) => {
    if (!isHost() || !R.fits(n, [[0, 31], [0, 3]])) return;
    const j = upOf(from), v = O.W.vehicles[n[0]], p = drawnOf(from), at = v && v.driver ? posOf(v.driver - 1) || v : v;
    if (j < 0 || !v || !p || (p.x - at.x) ** 2 + (p.z - at.z) ** 2 > 12 * 12) return;   // beside it, or its driver (drawn up to 2 s late)
    if (O.W.vehicles.some((w, k) => k !== n[0] && (w.driver === j + 1 || (w.riders || []).some((r) => r.j === j)))) return;   // one seat at a time
    const busy = n[1] === 0 ? v.driver && v.driver !== j + 1 : (v.riders || []).some((r) => r.s === n[1] && r.j !== j);
    if (!busy) seated(n[0], n[1], j + 1);
    send('seated', [n[0], n[1], busy ? (n[1] === 0 ? v.driver : (v.riders.find((r) => r.s === n[1]).j + 1)) : j + 1], 'all', 1);
  }));
  // the host says who sits where; a member only gets out of its own seat
  const sits = (from, v, s) => { const j = jOfId(from); return j >= 0 && (s === 0 ? v.driver === j + 1 : (v.riders || []).some((r) => r.s === s && r.j === j)); };
  ctx.party?.on('seated', P((from, n) => { const v = O.W.vehicles[n[0]]; if (v && R.fits(n, [[0, 31], [0, 3], [0, 32]]) && (fromHost(from) || (n[2] === 0 && sits(from, v, n[1])))) seated(n[0], n[1], n[2]); }));
  ctx.party?.on('park', P((from, n) => { const v = O.W.vehicles[n[0]]; if (v && R.fits(n, [[0, 31], [-15000, 25000], [-15000, 15000], [-7000, 7000]]) && (fromHost(from) || sits(from, v, 0))) { v.x = n[1] / 5; v.z = n[2] / 5; v.yaw = n[3] / 1000; v.driver = 0; } }));
  ctx.party?.on('throw', P((from, n) => { if (upOf(from) >= 0 && R.fits(n, [[-30000, 50000], [-1000, 50000], [-30000, 30000], [-400, 400], [-400, 400], [-400, 400], [0, 31]]) && n[6] === upOf(from) && nearFrom(from, n[0] / 10, n[2] / 10, 25)) balloon(n, false); }));
  ctx.party?.on('wall', P((from, n) => { if (upOf(from) >= 0 && R.fits(n, [[-15000, 25000], [-15000, 15000], [-7000, 7000]]) && nearFrom(from, n[0] / 5, n[1] / 5, 25) && O.banners.length < 24) banner(n); }));
  ctx.party?.on('bots', P((from, n) => {
    if (!isHost() || !Array.isArray(n) || n.length % 4 || n.length > 12) return;   // look: yaw, Clean, marker, pc (paint_rules.js PC)
    const r = O.W.roster.findIndex((q) => q.code === R.code(from, O.seed));
    for (let k = 0; k < n.length; k += 4) {
      const [i, x, z, look] = n.slice(k, k + 4), J = O.W.jackets[i];
      if (!bots(i) || !J || J.keeper !== r || !R.fits([x, z, look], [[-12000, 20000], [-12000, 12000], [0, R.PC * 14 - 1]])) continue;
      J.x = x / 4; J.z = z / 4; J.yaw = (look & 255) / 256 * 2 * Math.PI; J.clean = ((look >> 8) & 15) / 15 * 100; J.held = (look >> 12) & 7; J.pc = Math.floor(look / R.PC); J.landed = true;
    }
  }));
  const vit = () => [O.clean, O.coat, O.life, held()?.code || 0];

  // ---------------------------------------------------------------- the map: rings, the Hive's line, drops
  // ui.js draws it on both maps: g, metres to pixels k, (x0, z0) the minimap's middle (hdg: its heading) or the full map's corner
  ctx.paint.overlay = (g, k, x0, z0, hdg) => {
    if (!O?.on) return;
    const mini = hdg != null, m = g.canvas.width / 2, co = Math.cos(-hdg), si = Math.sin(-hdg);
    const proj = mini ? (x, z) => { const dx = (x - x0) * k, dz = (z - z0) * k; return [m + co * dx - si * dz, m + si * dx + co * dz]; } : (x, z) => [(x - x0) * k, (z - z0) * k];
    const Z = R.zoneAt(O.W.R, Math.max(0, O.t)), c = proj(Z.x, Z.z), r = Z.r * k;
    g.save();
    g.fillStyle = 'rgba(255,122,26,0.22)';
    g.beginPath(); g.rect(-5000, -5000, 10000, 10000); g.arc(c[0], c[1], Math.max(0.5, r), 0, Math.PI * 2, true); g.fill();
    g.lineWidth = mini ? 2 : 2.5; g.strokeStyle = '#FFFFFF';
    g.beginPath(); g.arc(c[0], c[1], Math.max(0.5, r), 0, Math.PI * 2); g.stroke();
    if (Z.shown) { const n = proj(Z.nx, Z.nz); g.setLineDash([6, 5]); g.beginPath(); g.arc(n[0], n[1], Math.max(0.5, Z.nr * k), 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }
    if (O.t < O.W.L.dur + 1 || flying()) {   // the Hive's line and the landing sites (gold: rich), named where the map names nothing there
      const L = O.W.L, a = proj(L.ax, L.az), b = proj(L.ax + L.dx * L.dur * R.HIVE_V, L.az + L.dz * L.dur * R.HIVE_V), h = R.hiveAt(L, Math.max(0, O.t)), hp = proj(h.x, h.z);
      g.strokeStyle = '#EAAA00'; g.lineWidth = mini ? 2 : 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      if (O.t < L.dur) { g.fillStyle = '#EAAA00'; g.beginPath(); g.arc(hp[0], hp[1], mini ? 3.5 : 5, 0, Math.PI * 2); g.fill(); }
      named ||= R.SITES.map((s) => R.MAP_NAMES.includes(s[0]) || [...ctx.landmarks.values()].some((l) => { const an = l.meta?.anchor; return an && (an[0] - s[1]) ** 2 + (an[1] - s[2]) ** 2 < s[3] * s[3]; }));
      const boxes = [];
      g.font = '600 11px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      R.SITES.forEach((s, i) => {
        const p = proj(s[1], s[2]), col = s[4] > 1 ? '#EAAA00' : '#F2F2EE';
        g.strokeStyle = col; g.lineWidth = mini ? 1.2 : 2; g.beginPath(); g.arc(p[0], p[1], mini ? 2 : 4.5, 0, Math.PI * 2); g.stroke();   // a ring: the map's own pins are filled
        if (mini || named[i]) return;
        g.lineWidth = 3; g.strokeStyle = 'rgba(2,22,42,.9)';
        const w = g.measureText(s[0]).width / 2 + 3, y = p[1] - 11;
        if (boxes.some((q) => Math.abs(q[0] - p[0]) < q[1] + w && Math.abs(q[2] - y) < 13)) return;
        boxes.push([p[0], w, y]);
        g.strokeText(s[0], p[0], y); g.fillStyle = col; g.fillText(s[0], p[0], y);
      });
    }
    for (const d of O.W.drops) if (O.t >= d.t && !O.W.taken[R.ID_DROPS + O.W.drops.indexOf(d)]) { const p = proj(d.x, d.z); hex(g, p[0], p[1], 6, '#EAAA00'); }
    for (const v of O.W.vehicles) if ((v.x - A.pos.x) ** 2 + (v.z - A.pos.z) ** 2 < 200 * 200 && !v.driver) { const p = proj(v.x, v.z); hex(g, p[0], p[1], 3, '#9EA3A8'); }
    for (const [i, J] of O.W.jackets.entries()) if (i !== O.me && J.life < 2 && teamOf(i) === teamOf(O.me) && !isHuman(i)) { const p = posOf(i); if (p) { const q = proj(p.x, p.z); hex(g, q[0], q[1], 4, R.squadHex(J.team)); } }
    if (O.landAt) {   // where I land: a cyan dot in a cross, outlined (the sites are white rings, the Hive's line gold)
      const p = proj(O.landAt.x, O.landAt.z), s = mini ? 5 : 7;
      g.beginPath();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(p[0] + dx * s, p[1] + dy * s); g.lineTo(p[0] + dx * s * 2, p[1] + dy * s * 2); }
      g.lineCap = 'round'; g.strokeStyle = 'rgba(2,22,42,.9)'; g.lineWidth = 5; g.stroke(); g.strokeStyle = LAND_HEX; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.arc(p[0], p[1], s, 0, Math.PI * 2); g.fillStyle = LAND_HEX; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(2,22,42,.9)'; g.stroke();
    }
    g.restore();
  };
  let named = null;   // sites the map names already (a district, a landmark): the game shows them without a name
  const flying = () => O.mode === 'hive' || O.mode === 'fall' || O.mode === 'wing' || (O.mode === 'wait' && O.t < O.W.L.dur);
  function hex(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(x + Math.cos(a * 1.047) * r, y + Math.sin(a * 1.047) * r); g.closePath(); g.fill(); }

  // ---------------------------------------------------------------- start, update, end
  // room for the round's draw calls; no crowd to mistake for jackets. None of them collides: the patrol cars drive in the traffic
  // (gtpd_patrol.js draws them outside its layer: 2 calls), Dining Wars' zones and food are always drawn (not culled: 2-3 calls)
  const hidden = ['traffic', 'highway', 'stingers', 'streetcar', 'npcs', 'gtpd', 'gtpd_suv', 'dining', 'dining-food', 'dining-table'];
  // hidden for the round (visible: what cells.js and the owners read) and out of the scene (streetcar.js sets its visible every frame);
  // after it back in, as Settings has Traffic now, the rest as they were
  const putAway = new Map();
  function hideLayers() {
    for (const l of hidden) {
      const o = ctx.layers.get(l) || ctx.scene.children.find((q) => q.name === l);
      if (!o) continue;
      if (!putAway.has(o)) putAway.set(o, { l, parent: o.parent, visible: o.visible });
      o.visible = false; o.removeFromParent();
    }
  }
  // Where the city alone fills the budget (the whole campus in view from north of the east side reads 280-296 calls), small far
  // things leave the main pass sooner: main.js skipSmall drops a mesh whose size is under ctx.least of its distance (regions.js sets
  // it each frame). In a round ctx.least is that times K: K grows fast while the last frame drew more than 250 calls (or 3.1 M
  // triangles; room for what a quick turn brings in before the next frame) and shrinks slowly once it is well under (half in some
  // 4 s, so a look back over the shoulder finds it still up; the 240-250 gap keeps things from coming and going in turn, and is
  // narrow, so a K that overshot after a spike comes back down to what the view needs). Near things are
  // never that small; shadows stay.
  let least = ctx.least, leastK = 1;
  function govern() {
    const { calls: n, triangles: t } = ctx.renderer.info.render;
    leastK = n > 250 || t > 3.1e6 ? Math.min(16, leastK * Math.min(3, 1.2 + Math.max(0, n - 250) / 10)) : n < 240 && t < 3e6 ? Math.max(1, leastK * 0.997) : leastK;
  }
  const leastOn = (on) => {
    leastK = 1;
    if (on && !Object.getOwnPropertyDescriptor(ctx, 'least')?.get) { least = ctx.least; Object.defineProperty(ctx, 'least', { get: () => least * leastK, set: (v) => { least = v; }, configurable: true }); }
    else if (Object.getOwnPropertyDescriptor(ctx, 'least')?.get) { delete ctx.least; ctx.least = least; }
  };
  // On a scooter or in a truck the camera keeps its whole near plane out of walls: player.js keeps the middle of it 0.3 m off them
  // (camera pull-in), but the corners reach 0.47 m out, so backing up to a wall or looking sideways along one showed the inside.
  // Where a corner would be past a wall, the camera comes in along its line to the first place all four are clear.
  const NEAR = [[-1, -1], [1, -1], [1, 1], [-1, 1]], cTo = new THREE.Vector3(), cAt = new THREE.Vector3(), cK = new THREE.Vector3();
  let rigPlay = null;
  function camClear(dt, c) {
    rigPlay(dt, c);
    if (!O?.on || O.mode !== 'car' || ctx.camOverride) return;
    const cam = ctx.camera, h = Math.tan((cam.fov * Math.PI) / 360) * cam.near, w = h * cam.aspect;
    cTo.set(A.pos.x, A.pos.y + A.cam.height, A.pos.z);
    cam.updateMatrixWorld();
    for (let s = 1; s > 0.05; s -= 0.1) {
      cAt.copy(cam.position).sub(cTo).multiplyScalar(s).add(cTo);
      const ok = NEAR.every(([a, b]) => { cK.set(a * w, b * h, -cam.near).applyQuaternion(cam.quaternion).add(cAt); return col.segmentHit(cTo.x, cTo.y, cTo.z, cK.x, cK.y, cK.z) >= 1; });
      if (ok) { if (s < 1) cam.position.copy(cAt); return; }
    }   // (no clear place on the line: the rig's own stays)
  }
  const camOn = (on) => {
    if (on && !rigPlay) { rigPlay = ctx.cameraDrivers.play; ctx.cameraDrivers.play = camClear; }
    else if (!on && rigPlay) { if (ctx.cameraDrivers.play === camClear) ctx.cameraDrivers.play = rigPlay; rigPlay = null; }
  };
  function showLayers() {
    for (const [o, w] of putAway) { if (w.parent && !o.parent) w.parent.add(o); o.visible = (w.l === 'traffic' || w.l === 'highway') && ctx.quality?.traffic != null ? ctx.quality.traffic : w.visible; }
    putAway.clear();
  }
  // phones: the touch USE button shows only while ctx.interact has something here (ui.js), so the round keeps one item on the player
  const useItem = (id, label, when) => ({ id, label, pos: A.pos, r: 2, when: () => !!O?.on && (ctx.isTouch || input.state.touch) && when(), use() {} });
  const useItems = [useItem('paint:use', 'USE', () => O.mode === 'foot' && O.life === 0 && !!O.useHint), useItem('paint:out', 'OUT', () => O.mode === 'car'), useItem('paint:leave', 'LEAVE', () => O.mode === 'out')];
  async function start(o) {
    if (O?.on) cleanup();
    O = newRound(o);
    refreshIds();
    const ln = last?.();
    if (o.late) {   // the round was on: the host's last state, then a jacket of our own if there is one (the host hands it out)
      O.me = -1; O.mode = 'wait';
      for (let k = 0; k < 15 && !ln && !last?.(); k++) await new Promise((r) => { setTimeout(r, 100); });
      if (last?.()) hearState(last());
      O.go = true;
    }
    // the keys players of the kind expect: E takes and uses (Q too), R reloads, Tab the pouch; the right hand's keys stay (K L J U I O, ; ,)
    input.state.keys = { ...input.HANDS, KeyE: 'interact', KeyR: 'reload', Tab: 'pouch', Semicolon: 'ability', Comma: 'reload' };
    ctx.mapOverlay = ctx.paint.overlay;
    hideLayers(); leastOn(true); camOn(true);
    for (const it of useItems) ctx.interact.add(it);
    S.clearSplats();
    hud.show(true);
    A.buffs.set('paint', { speedMul: 1 });
    S.hive.visible = true;
    S.warm();
    // regions that the first ring touches start to load on a computer
    const Z1 = O.W.R[1];
    if (!lean) for (const [k, rect] of [['downtown', R.RECTS[0]], ['eastside', R.RECTS[1]]]) if (Z1.x + Z1.r > rect[0] && Z1.x - Z1.r < rect[2] && Z1.z + Z1.r > rect[1] && Z1.z - Z1.r < rect[3]) ctx[k]?.load?.();
    if (!o.late) {
      if (O.me >= 0) toMode('hive');
      ui.banner('BOARDING THE HIVE', ctx.isTouch ? 'JUMP leaves the Hive. Land with nothing, find markers, stay out of the orange.' : 'Space jumps, Space again opens the glider. Land with nothing, find markers, stay out of the orange.', 4200);
      G.countdown(8, () => { O.go = true; O.t = 0; }, 'Last Jacket Standing');
    } else if (O.me < 0) { O.life = 2; toMode('out'); ui.banner('WATCHING', 'You join the next round', 2200); }
  }
  function update(dt) {
    if (!O?.on) return;
    if (O.party && !G.live && !party()) return;
    if (G.live) O.t += O.go ? dt * FAST : 0;
    const host = isHost();
    if (host && !O.wasHost && O.party) { O.wasHost = true; ui.toast('You run the round now', 1600); noteDrawn(); }
    O.wasHost = host;
    if (O.frozen && !O.frozen.loose) { A.pos.set(O.frozen.x, O.frozen.y, O.frozen.z); A.vel.set(0, 0, 0); }
    if (ctx.activity) { ctx.activity.pose = A.mode === 'walk' ? 'veh:pb_foot' : null; ctx.activity.enters = enters; }   // (multiplayer.js) on foot in a round: not there for the world outside (aboard: veh:pb_m<train>)
    O.now = O.W.now = ctx.marta?.clock ?? Date.now() / 1000;   // the trains' clock (src/marta/time.js)
    if (ctx.marta) ctx.marta.note = wetNote;
    // others as drawn by multiplayer.js
    drawn.clear();
    for (const p of ctx.multiplayer?.players || []) drawn.set(p.id, /^veh:pb_m/.test(p.mode) ? { ...p, x: p.bx, z: p.bz } : p);   // a rider: its body, not its train on the map
    if (host) hostTick(dt);
    else if (performance.now() - (O.lastState || 0) > 1000) for (let s = 0; s < 1; s++) { /* the host is quiet: hold */ }
    const W = O.W, Z = R.zoneAt(W.R, Math.max(0, O.t));
    if (W.phase === 3 && !O.over && !O.frozen) { if (host && O.party) sendState(); end(); return; }   // (members see the end and its places)
    // me
    if (O.mode === 'foot' && O.life < 2) footUpdate(dt, Z);
    if (O.mode !== 'hive' && O.mode !== 'out' && O.mode !== 'wait' && O.mode !== 'fall' && O.mode !== 'wing' && O.life < 2 && O.t > 0 && !O.frozen) {   // the mist lies on the ground: fliers are safe
      const T = ctx.mapPos || A.pos, h = R.sprayAt(Z, T.x, T.z) * dt;   // aboard: where my train is on the line
      if (h > 0) { if (O.life === 1) O.grit -= h / 5; else { R.hurt(O, h, true); if (O.clean <= 0) ko(O.me, -1, 0); } }
    }
    if (O.life === 1) {
      O.grit = R.gritStep(O.grit, dt, O.t - O.lastHurt < 1);
      if (O.grit <= 0) { const J = W.jackets[O.me]; J.life = 1; ko(O.me, J.by ?? -1, J.item ?? 0); }
    }
    if (O.me >= 0) { const J = W.jackets[O.me]; Object.assign(J, { x: A.pos.x, z: A.pos.z, yaw: A.yaw, clean: O.clean, coat: O.coat, held: held() ? R.kindOf(held().code) : 0, pc: myPc(), landed: O.mode !== 'hive' && O.mode !== 'fall' && O.mode !== 'wing', act: O.mode === 'hive' ? R.ACT.HIVE : O.mode === 'fall' ? R.ACT.FALL : O.mode === 'wing' ? R.ACT.WING : O.mode === 'car' ? R.ACT.DRIVE : R.ACT.IDLE }); if (O.life < J.life) O.life = J.life; else J.life = O.life; }
    // the world
    kept.update(dt, Z);
    stepBalls(dt);
    stepBooms(dt);
    O.banners = O.banners.filter((b) => { if (O.t < b.until) { S.prop(PART.BANNER, b.x, b.y, b.z, b.yaw, 1, R.squadHex(0)); return true; } col.remove(b.id); return false; });
    drawWorld(Z);
    hud.labels(O.mode === 'foot' && O.life === 0 ? O.close : null);
    // pending takes go again
    for (const [id, p] of O.pend) if ((p.t += dt) > 1) { p.t = 0; if (++p.n > 3) O.pend.delete(id); else send('grab', [id, p.forCode], 'host', 1); }
    if (O.me >= 0 && (O.vitT += dt) > 0.5) { O.vitT = 0; const v = vit().map(Math.round), s = v.join(); if (s !== O.vitLast) { O.vitLast = s; send('vit', v, 'all', 0); } }
    if ((O.hudT += dt) > 0.1) { O.hudT = 0; drawHud(Z); }
    hud.fire.tap = false;
    // in the Hive and the air the maps fit the first circle, the line and the sites (ui.js: minimap radius, the full map's view)
    if (flying()) { const R0 = W.R[0], f = O.fit, r = R0.r + 150; const F = (f.fm ||= {}); F.vx = R0.x; F.vz = R0.z; F.s = Math.min(innerWidth, innerHeight) / r / 2; f.mini = Math.hypot(A.pos.x - R0.x, A.pos.z - R0.z) + r; ctx.mapFit = f; }
    else if (ctx.mapFit === O.fit) ctx.mapFit = null;
    if ((O.layT = (O.layT || 0) + dt) > 1) { O.layT = 0; hideLayers(); }
    govern();
    W.drops.forEach((D, d) => { if (O.t >= D.t && !(O.dropsSaid ||= new Set()).has(d)) { O.dropsSaid.add(d); if (O.t < D.t + 5) ui.banner('HIVE DROP', 'Top gear is falling: the gold smoke on the map', 2600); } });
    party()?.progress(R.ENTRANTS - W.alive);
  }
  // on foot: speed, aim, fire, take, use, rinse, vehicles
  function footUpdate(dt, Z) {
    const touch = input.state.touch, sprint = input.held('sprint'), noUse = O.noUse;
    O.noUse = false;
    if (input.pressed('ability') && touch) O.aimTouch = !O.aimTouch;
    O.aim = O.life === 0 && !!held() && (touch ? O.aimTouch : input.held('ability'));
    const h = held(), scope = O.aim && h && R.MARKERS[R.kindOf(h.code)]?.scope;
    let mul = sprint ? 6.2 / 6 : touch ? 4.2 / 3.6 : 4.2 / 1.6;
    if (O.aim) mul *= 0.6;
    if (O.use) mul *= 0.5;
    if (O.life === 1) mul = (touch ? R.CRAWL / 3.6 : R.CRAWL / 1.6) / (sprint ? 6 / 1.6 : 1);
    A.buffs.set('paint', { speedMul: mul });
    Object.assign(A.cam, scope ? CAM.scope : O.aim ? CAM.aim : CAM.foot);
    if (ctx.marta?.train && !scope) A.cam.dist = Math.min(A.cam.dist, 2.4);   // in a car
    A.object.visible = !scope;
    A.object.rotation.order = 'YXZ';
    A.object.rotation.x = O.life === 1 ? -1.4 : 0;   // splatted: on the ground
    // armed and not sprinting, I face where I aim and strafe (walk mode turns me to where I go); aiming slows the view with the zoom
    const face = O.aim || fireHeld() || (h && O.life === 0 && !sprint);
    if (face) A.yaw = A.camYaw;
    legs(face && O.life === 0);
    if (O.aim) { const k = (scope ? CAM.scope.fov : CAM.aim.fov) / CAM.foot.fov; input.look.dx *= k; input.look.dy *= k; }
    if (O.life === 1) {   // (walk mode lets me fall once I am off the edge)
      const L = O.slide, dx = L ? L.x - A.pos.x : 0, dz = L ? L.z - A.pos.z : 0, d = Math.hypot(dx, dz), st = Math.min(d, 6 * dt);
      if (d > 0.2) { A.pos.x += (dx / d) * st; A.pos.z += (dz / d) * st; } else O.slide = null;
      return;
    }
    // slots
    for (const [k, a] of [[0, 'slot1'], [1, 'slot2'], [2, 'slot3']]) if (input.pressed(a)) {
      O.use = null;
      if (k === 2) { if (O.sel === 2 && O.pouch.length) O.pi = (O.pi + 1) % O.pouch.length; else if (O.pouch.length) O.sel = 2; }
      else if (O.sel === k) startReload(); else if (O.slots[k]) { O.sel = k; O.reload = null; }
    }
    if (input.pressed('reload') || input.pressed('reset')) startReload();   // (R on a keyboard, RELOAD on a phone)
    if (input.pressed('pouch')) { O.use = null; if (O.sel === 2 && O.pouch.length) O.pi = (O.pi + 1) % O.pouch.length; else if (O.pouch.length) O.sel = 2; }
    if (O.use) { O.use.t += dt; if (O.use.t >= O.use.dur) { const u = O.use; O.use = null; u.done(); } else if (O.use.hold && !input.held('interact')) O.use = null; }
    else if (O.mode === 'foot') fire(dt);
    // walk over: ammo and pouch items with room
    if ((O.pickT = (O.pickT || 0) + dt) > 0.15) {
      O.pickT = 0;
      const below = !!myPc(), near = itemsNear(A.pos.x, A.pos.z, below ? 0 : 3);   // below: nothing of the street's to take
      for (const it of near) if (it.code && it.d2 < 1.5 && fits(it.code)) grab(it.id, O.code);
      nearest = near.filter((it) => !(it.code && fits(it.code)) || it.cell != null || it.drop != null).sort((a, b) => a.d2 - b.d2)[0] || null;
      nearVeh = below ? -1 : nearVehicle();
      nearBench = -1;
      for (let b = 0; b < BENCH.length / 2; b++) if (!below && (BENCH[b * 2] - A.pos.x) ** 2 + (BENCH[b * 2 + 1] - A.pos.z) ** 2 < 6 && !O.benches.has(b) && held()) nearBench = b;
      // the nearest of them is what Q (one USE button on a phone) does: a scooter beside a bench or a Cell is still a scooter
      const d2 = (x, z) => (x - A.pos.x) ** 2 + (z - A.pos.z) ** 2, V = O.W.vehicles[nearVeh];
      const dI = nearest ? nearest.d2 : 1e9, dB = nearBench >= 0 ? d2(BENCH[nearBench * 2], BENCH[nearBench * 2 + 1]) : 1e9, dV = V ? d2(V.x, V.z) : 1e9;
      if (dI > Math.min(dB, dV)) nearest = null;
      if (dB > Math.min(dI, dV)) nearBench = -1;
      if (dV > Math.min(dI, dB)) nearVeh = -1;
      // names over what lies near (the nearest three within 9 m): which marker, what a pouch item does, how a chest opens
      O.close = itemsNear(A.pos.x, A.pos.z, below ? 0 : 9).sort((a, b) => a.d2 - b.d2).slice(0, 3).map((it) => {
        const k = it.code ? R.kindOf(it.code) : 0, P = R.POUCH[k], mk = R.isMarker(k), gy = ground(it.x, it.z, A.pos.y + 2);
        const text = it.cell != null ? `Hive Cell · hold ${useKey()}` : it.drop != null ? `Hive Drop · hold ${useKey()}` : mk ? R.itemName(it.code)
          : R.isAmmo(k) ? `${R.KIND_NAME[k]} ×${R.AMMO_PACK[k]}` : P?.clean ? `${R.KIND_NAME[k]} · +${P.clean} health` : P?.coat ? `${R.KIND_NAME[k]} · +${P.coat} coat` : `${R.KIND_NAME[k]}${P?.n > 1 ? ` ×${P.n}` : ''}`;
        return { x: it.x, y: gy + (it.cell != null ? 1.5 : it.drop != null ? 2.2 : mk ? 1.25 : 1), z: it.z, text, hex: it.code ? (mk ? R.TIER_HEX[R.tierOf(it.code)] : LOOK[k][1]) : CHEST_HEX };
      });
    }
    if (input.pressed('interact') && !O.use && !noUse && (rinseStart() || nearest || nearBench >= 0 || nearVeh >= 0)) {   // a splatted squadmate first, then things
      ctx.interact.skip();   // one press does what the [E] line says, not also a station's door or a train (ctx.interact)
      if (O.rinse) O.use = null;
      else if (nearest?.cell != null || nearest?.drop != null) O.use = { t: 0, dur: nearest.cell != null ? 1 : 3, hold: true, label: nearest.cell != null ? 'Opening the Hive Cell' : 'Opening the Hive Drop', done: ((id) => () => grab(id, O.code))(nearest.id) };
      else if (nearest) grab(nearest.id, O.code);
      else if (nearBench >= 0) O.use = { t: 0, dur: 3, hold: true, label: 'Tuning up', done: ((b) => () => { const h = held(); if (h && R.tierOf(h.code) < 4) { h.code += 1; O.benches.add(b); ui.toast(`${R.itemName(h.code)}`, 1500); } })(nearBench) };
      else if (nearVeh >= 0) enterVehicle(nearVeh);
    }
    if (O.rinse) rinseTick(dt);
  }
  // facing the aim while going another way: the legs turn to where I go (up to 75 degrees) and step backwards when I back up
  // (player.js has already moved the stride this frame: backing up, it is moved back as far instead)
  function legs(on) {
    const c = A.body, sp = Math.hypot(A.vel.x, A.vel.z);
    if (!c) return;
    let rel = Math.atan2(A.vel.x, -A.vel.z) - A.yaw;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const back = on && sp > 0.3 && Math.abs(rel) > 1.9;
    if (back) { c.phase = (((2 * (O.legPh ?? c.phase) - c.phase) % 1) + 1) % 1; rel = Math.atan2(Math.sin(rel + Math.PI), Math.cos(rel + Math.PI)); }
    O.legPh = c.phase;
    O.legYaw = (O.legYaw || 0) + ((on && sp > 0.3 ? B.clampTo(rel, -1.3, 1.3) : 0) - (O.legYaw || 0)) * Math.min(1, 10 * ctx.dt);
    c.legs = Math.abs(O.legYaw) > 0.01 ? legPose : null;   // while a marker is held, paint_stage.js holdPose runs it
    if (c.over == null || c.over === legPose) c.over = c.legs;
  }
  const legsOff = () => { const c = A.body; if (c) { if (c.over === legPose) c.over = null; c.legs = null; } O.legYaw = 0; };
  const legPose = (c) => { c.rot[1] -= O.legYaw; c.rot[4] += O.legYaw; };   // pelvis and spine yaw (player.js joints P 0, S 1)
  let nearest = null, nearVeh = -1, nearBench = -1;
  const close = (p, r) => !!p && dist2(p, A.pos) < r * r && (!myPc() || Math.abs(p.y - A.pos.y) < 3);   // below: on my floor (the street: x/z, a bot under a canopy is drawn on it)
  const reach = (i, r) => close(posOf(i), r) && meetsJ(me(), i);   // a squadmate to rinse: near, on my floor and in my place (paint_marta.js)
  const useKey = () => (ctx.isTouch ? 'USE' : 'E');
  function rinseStart() {
    const mate = O.W.jackets.findIndex((J, i) => i !== O.me && J.life === 1 && teamOf(i) === teamOf(O.me) && reach(i, R.RINSE_R));
    if (mate < 0) return false;
    O.rinse = { mate, t: 0 };
    send('rinse', [mate, 1], 'all', 1);
    return true;
  }
  function rinseTick(dt) {
    const r = O.rinse;
    if (!input.held('interact') || !reach(r.mate, R.RINSE_R + 0.5) || O.W.jackets[r.mate].life !== 1) { O.rinse = null; send('rinse', [r.mate, 0], 'all', 1); return; }
    O.use = null;
    if ((r.t += dt) >= R.RINSE_S) {
      O.rinse = null;
      const J = O.W.jackets[r.mate];
      J.life = 0; J.clean = R.RINSE_UP;
      send('up', [r.mate], 'all', 2);
      kept.rinsed(r.mate);
      G.sfx.gate();
    }
  }

  // ---------------------------------------------------------------- drawing
  function drawWorld(Z) {
    const W = O.W, cam = ctx.camera.position, r2 = (lean ? 70 : 110) ** 2, top = cam.y > M.UNDER ? 9999 : cam.y + 50;   // (below: the street's things stay on the street)
    // Hive Cells: chests that glow gold, under a column of light that shows them from 400 m and more (the chest itself from 220 m)
    const T = ctx.time, pulse = 0.85 + 0.15 * Math.sin(T * 2.4);
    if (O.mode !== 'hive') for (let c = 0; c < R.L_CELLS; c++) {
      const x = R.CELLS[c * 2], z = R.CELLS[c * 2 + 1], d2 = (x - cam.x) ** 2 + (z - cam.z) ** 2;
      if (d2 > (lean ? 300 : 450) ** 2 || W.taken[R.L_LOOT + c]) continue;
      const gy = ground(x, z, top), d = Math.sqrt(d2);
      S.glow(GLOW.BEAM, x, gy, z, Math.max(1.1, d * 0.012), Math.max(30, d * 0.1), CHEST_HEX, 0.65 * pulse);   // wider far off: some 6 px at any distance
      if (d2 > 220 * 220) continue;
      S.prop(PART.CELL, x, gy, z, (c * 2.39) % 6.28, 1.15, CHEST_HEX, 0, 0, 0.45);
      S.glow(GLOW.HALO, x, gy, z, 2.4, 0, CHEST_HEX, 0.6 * pulse);
    }
    // loot near the camera, the nearest first (the props hold 360, and vehicles, bots and benches come after): each kind its shape,
    // turning slowly over a halo and a short column in its tier's (markers) or kind's colour
    if (O.mode !== 'hive') for (const it of itemsNear(cam.x, cam.z, lean ? 70 : 110).sort((a, b) => a.d2 - b.d2).slice(0, lean ? 60 : 110)) {
      if (it.cell != null) continue;
      const gy = ground(it.x, it.z, top);
      if (it.drop != null) {   // a Hive Drop: a big chest under a chute, then on the ground under its own column
        const D = W.drops[it.drop], y = Math.max(gy, R.DROP_Y - (O.t - D.t) * R.DROP_V);
        S.prop(PART.CELL, it.x, y, it.z, 0.6, 1.6, CHEST_HEX, 0, 0, 0.6);
        if (y > gy + 1) S.prop(PART.CHUTE, it.x, y + 1.3, it.z, 0, 1); else S.glow(GLOW.HALO, it.x, gy, it.z, 3.2, 0, CHEST_HEX, 0.7 * pulse);
        continue;
      }
      const k = R.kindOf(it.code), mk = R.isMarker(k), [part, kh, sc] = mk ? [0, R.TIER_HEX[R.tierOf(it.code)]] : LOOK[k], bob = Math.sin(T * 2 + it.id) * 0.06;
      if (mk) S.loot(k, it.x, gy + 0.7 + bob, it.z, T * 0.9 + it.id, kh, 0.5); else S.prop(part, it.x, gy + 0.12 + bob, it.z, T * 0.9 + it.id, sc, kh, 0, 0, 0.5);
      S.glow(GLOW.HALO, it.x, gy, it.z, mk ? 0.95 : 0.7, 0, kh, 0.55);
      S.glow(GLOW.BEAM, it.x, gy, it.z, 0.22, mk ? 2.6 : 1.5, kh, mk ? 0.55 : 0.32);
    }
    // the drops' smoke, from anywhere
    W.drops.forEach((D, d) => { if (O.t >= D.t && !W.taken[R.ID_DROPS + d]) { const gy = ground(D.x, D.z); S.prop(PART.SMOKE, D.x, gy, D.z, 0, 1, '#F2C14E'); S.glow(GLOW.BEAM, D.x, gy, D.z, 2.6, 70, CHEST_HEX, 0.6 * pulse); } });
    // benches near
    for (let b = 0; b < BENCH.length / 2; b++) if ((BENCH[b * 2] - cam.x) ** 2 + (BENCH[b * 2 + 1] - cam.z) ** 2 < r2) S.prop(PART.BENCH, BENCH[b * 2], ground(BENCH[b * 2], BENCH[b * 2 + 1]), BENCH[b * 2 + 1], b, 1, O.benches.has(b) ? '#555' : '#EAAA00');
    // vehicles
    W.vehicles.forEach((v, i) => {
      if (O.seat?.v === i && O.seat.s === 0) { if (v.kind === 'truck') S.truck(A.pos.x, A.pos.y, A.pos.z, A.yaw); else S.prop(PART.SCOOT, A.pos.x, A.pos.y, A.pos.z, A.yaw, 1, '#EAAA00'); return; }
      if (v.driver) return;   // drawn by its driver's form (multiplayer.js) or above
      if ((v.x - cam.x) ** 2 + (v.z - cam.z) ** 2 > r2 * 2) return;
      const y = ground(v.x, v.z, top);
      if (v.kind === 'truck') S.truck(v.x, y, v.z, v.yaw); else S.prop(PART.SCOOT, v.x, y, v.z, v.yaw, 1, '#EAAA00');
    });
    // the Hive and the Overspray
    S.hive.visible = O.t < W.L.dur + 6;
    if (S.hive.visible) { const h = R.hiveAt(W.L, Math.max(0, O.t)); S.hive.position.set(h.x, h.y, h.z); S.hive.rotation.y = Math.atan2(-W.L.dx, -W.L.dz); }   // (= -yaw: the model's nose is -z, as every model's)
    S.setWall(Z.x, Z.z, Z.r, O.t > 0);
    // where I land at this heading and speed: a light on the ground (and a mark on the maps), worked out 5 times a second
    if (O.mode === 'fall' || O.mode === 'wing') {
      if ((O.landT = (O.landT || 0) - ctx.dt) <= 0) { O.landT = 0.2; O.landAt = landingAt(); }
      const L = O.landAt;
      if (L) { const r = Math.max(3, (A.pos.y - L.y) * 0.035); S.glow(GLOW.HALO, L.x, L.y, L.z, r, 0, LAND_HEX, 1); S.glow(GLOW.HALO, L.x, L.y, L.z, r * 0.35, 0, '#FFFFFF', 1); S.glow(GLOW.BEAM, L.x, L.y, L.z, Math.min(2, r * 0.25), 40, LAND_HEX, 0.9); }
    } else O.landAt = null;
    // bots: bodies from the pool; my marker in my hands (shouldered while I aim or fire, and half a second after a shot)
    kept.draw(Z, cam);
    const h = held();
    if (O.mode === 'foot' && O.life === 0 && h && A.body) S.hold(A.body, R.kindOf(h.code), R.TIER_HEX[R.tierOf(h.code)], O.aim || fireHeld() || O.fireCD > -0.5 ? 1 : 0, A.camPitch);
    // the other players' markers (multiplayer.js lends their students), shouldered for half a second after a shot
    for (const { j } of O.W.roster) {
      const J = O.W.jackets[j], id = j !== O.me && J.life === 0 && R.isMarker(J.held) ? idOfJ(j) : null, c = id && /^veh:pb_(foot|m)/.test(drawnOf(id)?.mode) && ctx.multiplayer?.net.body?.(id);
      if (c) S.hold(c, J.held, R.TIER_HEX[R.tierOf(J.hc || J.held * 8 + 1)], ctx.frame - (J.shotF ?? -99) < 30 ? 1 : 0);
    }
  }
  // where my squad stands while the round goes on (my jacket has no place yet): among the squads up, or after them
  const standing = () => B.teamsUp(O.W).size + (B.teamUp(O.W, teamOf(O.me)) ? 0 : 1);
  const ofAll = () => (O.squad > 1 ? `${Math.ceil(O.W.entrants / O.squad)} squads` : O.W.entrants);   // places count squads in Duos and Squads
  function drawHud(Z) {
    const W = O.W, h = held(), T = ctx.mapPos || A.pos, out = R.sprayAt(Z, T.x, T.z) > 0;
    const dDry = Math.max(0, Math.hypot(T.x - Z.x, T.z - Z.z) - Z.r);
    const spray = O.t < 0 ? { text: 'The Hive boards' } : O.t < W.L.dur && O.mode === 'hive' ? { text: `Jump before ${fmtT(W.L.dur - O.t)}` } : out ? { text: `IN THE OVERSPRAY · ${Math.round(dDry)} m to dry ground`, out: true } : Z.phase >= R.PHASES.length ? { text: 'Last close' } : { text: Z.shrinking ? `Overspray closing · ${fmtT(Z.left)}` : `Overspray closes in ${fmtT(Z.left)}` };
    const ahead = ctx.marta?.train && O.t > 0 && M.ahead(ctx.marta.train, O.now);   // aboard: the stop it stands at or runs to
    if (ahead && M.wet(Z, ahead)) spray.text += ` · ${M.nameOf(ahead)} is in the Overspray`;
    const card = (s, i) => (s ? { name: R.KIND_NAME[R.kindOf(s.code)], tier: R.tierOf(s.code), ammo: `${s.hop} / ${O.ammo[R.MARKERS[R.kindOf(s.code)].ammo]}`, sel: O.sel === i } : null);
    const p = O.pouch[O.pi];
    const mates = W.jackets.map((J, i) => ({ J, i })).filter(({ J, i }) => i !== O.me && J.team === teamOf(O.me)).map(({ J, i }) => ({ name: nameOf(i), clean: Math.round(J.clean), coat: Math.round(J.coat || 0), down: J.life === 1, out: J.life === 2 }));
    let mid = '';
    if (O.mode === 'out') mid = O.over ? '' : `${O.outAt ? `Tagged out · ${O.squad > 1 && B.teamUp(W, teamOf(O.me)) ? 'your squad is still in' : `#${W.jackets[O.me]?.place || standing()} of ${ofAll()}`} · ` : ''}Watching ${esc(nameOf(O.watch))}${pcOfJ(O.watch) ? ' (below the street)' : ''} · ${W.alive} left<br><small>${ctx.isTouch ? '< > to switch · hold LEAVE for the results' : 'A / D or click to switch · hold E for the results'}${O.leaveT ? ` ${Math.round(O.leaveT / 0.8 * 100)}%` : ''}</small>`;
    else if (O.life === 1) mid = `SPLATTED · ${Math.ceil(O.grit)} s of grit`;
    else if (O.t < 0 && O.go === false) mid = '';
    const down = W.jackets.findIndex((J, i) => i !== O.me && J.life === 1 && teamOf(i) === teamOf(O.me) && reach(i, R.RINSE_R));
    O.useHint = !!(nearest || nearBench >= 0 || nearVeh >= 0 || down >= 0);
    const it = ctx.interact.current, use = O.use ? `${O.use.label} ${Math.round((O.use.t / O.use.dur) * 100)}%` : O.reload ? 'Reloading' : O.rinse ? `Rinsing ${Math.round((O.rinse.t / R.RINSE_S) * 100)}%` : down >= 0 && O.mode === 'foot' && O.life === 0 ? `[${useKey()}] Rinse ${esc(nameOf(down))} (hold)` : nearest && O.mode === 'foot' ? `[${useKey()}] ${nearest.cell != null ? 'Open the Hive Cell (hold)' : nearest.drop != null ? 'Open the Hive Drop (hold)' : R.itemName(nearest.code)}` : nearBench >= 0 && O.mode === 'foot' ? `[${useKey()}] Tune up (hold)` : nearVeh >= 0 && O.mode === 'foot' ? `[${useKey()}] ${W.vehicles[nearVeh].kind === 'truck' ? 'Tailgate Truck' : 'Scooter'}` : it && !it.id.startsWith('paint:') ? `[${useKey()}] ${it.label}` : '';   // it: a station's door, a train (ctx.interact)
    hud.set({
      left: W.alive, tags: O.tags, spray, clean: Math.round(O.clean), coat: Math.round(O.coat), spectate: O.mode === 'out' || flying(),   // (no gear in the air: the ground ahead stays clear)
      cards: [card(O.slots[0], 0), card(O.slots[1], 1), p ? { name: R.KIND_NAME[R.kindOf(p.code)], ammo: `×${p.n}${O.pouch.length > 1 ? ` · ${O.pi + 1}/${O.pouch.length}` : ''}`, sel: O.sel === 2 } : { name: 'Pouch', ammo: 'empty', sel: O.sel === 2 }],
      use, mates, mid, cross: O.mode === 'foot' && O.life === 0, lfire: (O.mode === 'foot' && O.life === 0) || (O.mode === 'car' && O.seat?.s > 0), scope: O.aim && h && R.MARKERS[R.kindOf(h.code)]?.scope, spread: O.aim ? 0 : Math.hypot(A.vel.x, A.vel.z) / 4,
    });
  }

  function end() {
    O.over = true;
    const W = O.W, J = W.jackets[O.me] || { place: 0 }, place = O.me >= 0 ? (W.winner === teamOf(O.me) ? 1 : J.place || standing()) : 0, n = Math.ceil(W.entrants / O.squad);
    const won = place === 1, survived = O.outAt || O.t;
    if (won) { ui.banner(won && O.outAt > 0 ? 'SQUAD WINS!' : 'LAST JACKET STANDING!', `${O.tags} tags`, 4200); ctx.traditions?.confetti?.(A.pos.x, A.pos.y + 2.5, A.pos.z); G.sfx.fanfare(); }
    const mates = won && O.outAt > 0;   // the squad won after I was tagged out: a squad win, not my tag-out
    const res = {
      id: 'paint', value: place ? R.ENTRANTS - place : null, show: place ? `#${place}` : 'watched', medal: !place ? 0 : won ? 3 : place <= Math.max(2, Math.round(n / 10)) ? 2 : place <= Math.round(n * 0.31) ? 1 : 0,   // 32: 3 and 10; 16: 2 and 5; 8 squads: 2
      title: mates ? 'SQUAD WINS!' : won ? 'LAST JACKET STANDING!' : place ? `#${place} of ${ofAll()}` : 'Round over',
      lines: [{ k: 'Tags', v: String(O.tags) }, { k: 'Paint dealt', v: String(Math.round(O.dealt)) }, { k: mates ? 'You lasted' : 'Survived', v: fmtT(Math.max(0, survived)) },
        ...(O.outBy && !mates ? [{ k: 'Tagged out by', v: O.outBy }] : [])],   // (the card holds 4 lines; the title says the squad's place)
      retry: O.party ? undefined : () => ctx.paint.start({ opt: O.opt }),
    };
    const was = O, fin = () => { if (O !== was) return; cleanup(); goHome(); G.finish(res); };   // (a new round in the 2.5 s keeps going)
    if (won) setTimeout(fin, 2500); else fin();
  }
  function leave() { if (!O?.on) return; O.over = true; end(); }
  // another player online (paint.js ctx.seen): in this round and in it now (a veh:pb_ mode, not watching), else not there at all;
  // a name tag and a map arrow over squadmates only
  function seenId(id, mode) {
    if (!O?.on) return 2;
    const j = /^veh:pb_/.test(mode || '') && mode !== 'veh:pb_out' ? jOfId(id) : -1;
    return j < 0 ? 0 : O.me >= 0 && teamOf(j) === teamOf(O.me) ? 2 : 1;
  }
  function cleanup() {
    if (!O) return;
    O.on = false;
    if (ctx.inside?.key === 'marta') ctx.interiors.leave({ instant: true });   // up the nearest door, before the round's activity goes
    if (ctx.marta) ctx.marta.note = null;
    for (const b of O.banners) col.remove(b.id);
    kept.clear();
    hud.show(false);
    S.hide();
    showLayers(); leastOn(false); camOn(false);
    for (const it of useItems) ctx.interact.remove(it.id);
    ctx.emit('ui:buttons', { owner: 'paint', buttons: [] });   // (a round that ends on foot leaves no mode whose exit would)
    if (ctx.mapOverlay === ctx.paint.overlay) ctx.mapOverlay = null;
    if (ctx.mapFit === O.fit) ctx.mapFit = null;
    S.clearSplats();   // no paint of this round left on the streets
    A.buffs.delete('paint');
    legsOff();
    hideAir();
    A.object.visible = true;
    A.object.rotation.x = 0;
    if (A.mode.startsWith('veh:pb_')) A.setMode('walk');
    Object.assign(A.cam, { dist: 4.6, height: 1.55, fov: 55, shoulder: 0.45, follow: false });
    for (let d = 0; d < 3; d++) ctx.markers.delete(`paint:drop${d}`);
  }
  function stop() { if (!O?.on) return; cleanup(); goHome(); G.release(); }
  // a round over by any way (the end, Quit, a party ended) puts the player back by the start beam on Tech Green, facing it
  const goHome = () => ctx.ui.travel?.(home.x + 4, home.z, -Math.PI / 2, () => {});

  return {
    get on() { return !!O?.on; },
    start, stop, update,
    seen: seenId,
    hear(type, from, n) { if (type === 'state' && O?.on && !isHost()) hearState(n); },
    debug: {
      state: () => O && { t: O.t, phase: O.W.phase, mode: O.mode, life: O.life, clean: O.clean, coat: O.coat, me: O.me, alive: O.W.alive, winner: O.W.winner, kept: kept.ids().length, host: isHost(), slots: O.slots, sel: O.sel, ammo: O.ammo, pouch: O.pouch, tags: O.tags, place: O.W.jackets[O.me]?.place, roster: O.W.roster.length, x: A.pos.x, z: A.pos.z, balls: O.balls.length, stats: O.stats, landX: O.landX, landZ: O.landZ, landAt: O.landAt, pc: myPc(), below: O.W.jackets.filter((J) => J.pc && J.life < 2).length },
      // a busy frozen round beside a place, for benches: every bot near, paint in the air, the Overspray in view. Nothing hurts me.
      // mode: foot (default), out, car (on a scooter, truck: true a truck), fall or wing (h m up, 250 by default; air: true is wing),
      // hive (the Hive's line through the place, heading yaw); loose: true lets me move (still unhurt). While frozen it does not end.
      freeze: (f) => {
        if (!O) return;
        if (!f) { O.frozen = null; return; }
        const mode = f.mode || (f.air ? 'wing' : 'foot'), air = mode === 'fall' || mode === 'wing';
        if (O.seat) leaveVehicle();
        if (ctx.inside) ctx.interiors.leave({ instant: true });
        O.go = true; O.t = air ? 30 : 200; O.life = 0;
        if (mode === 'hive') { O.t = 1; O.frozen = { loose: true }; Object.assign(O.W.L, { ax: f.x, az: f.z, dx: Math.sin(f.yaw || 0), dz: -Math.cos(f.yaw || 0) }); toMode('hive'); return; }
        const y = ground(f.x, f.z) + (air ? f.h ?? 250 : 0);
        O.frozen = { x: f.x, y, z: f.z, loose: !!f.loose };
        A.pos.set(f.x, y, f.z);
        if (air) { O.air = { vx: 0, vy: 0, vz: 0 }; O.wingT = 0; toMode(mode); }
        else if (mode === 'car') { const i = f.truck ? 24 : 0; Object.assign(O.W.vehicles[i], { x: f.x, z: f.z, driver: 0, riders: [] }); enterVehicle(i); }
        else if (mode === 'out') toMode('out');
        else { toMode('foot'); footButtons(); }
        O.W.jackets.forEach((J, i) => { if (i === O.me) return; const a = i * 2.4, r = 8 + (i % 8) * 6; Object.assign(J, { landed: !f.air, life: 0, x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r, held: 1 + (i % 4), gear: 3 }); });
        noteDrawn();
      },
      land: (x, z) => { if (!O) return; O.frozen = null; A.pos.set(x, ground(x, z) + 1, z); land(); },
      give: (code) => give(code),
      hurt: (n) => { R.hurt(O, n); },
      load: async () => { if (!O?.on) await ctx.paint.start({ opt: 4, seed: 99 }); for (let i = 0; i < 100 && !O?.on; i++) await new Promise((r) => { setTimeout(r, 100); }); },
      fast: (k) => { if (O) O.t += k; },
      jacket: (i) => O?.W.jackets[i],
      near: (skip = [], r = 70) => { const it = itemsNear(A.pos.x, A.pos.z, r).filter((q) => !skip.includes(q.id) && (q.cell != null || (q.code && R.isMarker(R.kindOf(q.code))))).sort((a, b) => a.d2 - b.d2)[0]; return it ? { id: it.id, x: it.x, z: it.z, d: Math.sqrt(it.d2), cell: it.cell != null } : null; },
      W: () => O?.W,
      items: (r = 60) => O && itemsNear(A.pos.x, A.pos.z, r).map((q) => ({ d: Math.round(Math.sqrt(q.d2)), what: q.cell != null ? 'cell' : q.drop != null ? 'drop' : R.itemName(q.code), marker: q.cell != null || (!!q.code && R.isMarker(R.kindOf(q.code))) })),
      props: () => S.props.count,
      leastK: () => leastK,
      knock: (i) => ko(i, O.me, 0),
      // a jacket back up and clean (tests: one duel after another); mine stands where it is
      reset: (i) => {
        const W = O.W, J = W.jackets[i];
        Object.assign(J, { life: 0, clean: 100, coat: 0, place: 0, grit: R.GRIT });
        W.out = W.out.filter((t) => t !== J.team); W.alive = B.countUp(W); W.winner = -1; if (W.phase === 3) W.phase = 2; O.over = false;
        if (i === O.me) { Object.assign(O, { life: 0, clean: 100, coat: 0, outBy: '', outAt: 0 }); land(); }
      },
      dealt: () => O && Math.round(O.dealt),
      // bot i below: on a trip from station key (paint_marta.js enter), its fields set by o (ph, tr, lx, lz, n, stay...)
      under: (i, key, o = {}) => { const J = O.W.jackets[i]; Object.assign(J, { life: 0, clean: 100, landed: true }); J.u = Object.assign(M.enter(key, J.x, J.z, O.now, Math.random), { T: O.now }, o); M.place(J.u, O.now, J); kept.forget(i); return J.pc; },
      pos: (i) => O && posOf(i),
      kept: (i) => kept.mode(i),
      end: () => { if (O) { O.W.phase = 3; } },
    },
  };
}
