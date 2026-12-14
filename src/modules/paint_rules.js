// Last Jacket Standing, the rules as plain numbers: no three.js, no page, no Math.random, so test/paint_rules.test.js runs them in
// node and every browser of a party gets the same round from the same seed. What the seed decides is never sent: the
// Overspray's rings, the Hive's line, where bots jump and land, the loot on every spot, what a Hive Cell or Hive Drop holds.
// The maths that must come out the same everywhere (rings, line, rolls) uses whole numbers, + - * /, Math.sqrt and mulberry32 only.
import { LOOT, CELLS, FINAL, BOUNDS } from './paint_spots.js';
export { LOOT, CELLS, FINAL, BOUNDS };

// Named landing places [name, x, z, radius, rich 0-2]. The full map shows them during the flight, gold where rich.
export const SITES = [
  ['Tech Tower', 244, 254, 70, 2], ['Tech Green', 0, 0, 90, 1], ['Student Center', -116, 79, 60, 1], ['Bobby Dodd Stadium', 414, 239, 90, 2],
  ['Freshman Hill', 300, 82, 50, 0], ['Peters Deck roof', 340, -60, 40, 1], ['Brittain and Nav', 552, 320, 80, 1], ['Campus Apartments', 548, 510, 70, 0],
  ['Russ Chandler', 262, -345, 70, 1], ['McCamish', 421, -667, 60, 1], ['Computing Quad', 50, -270, 80, 1], ['Biotech Quad', 60, -455, 70, 1],
  ['Kendeda', -203, -450, 50, 0], ['Engineering West', -350, -270, 70, 0], ['Exhibition Hall', -330, -34, 50, 0], ['CRC', -615, -110, 70, 1],
  ['Stamps Field', -589, -238, 60, 0], ['West Village', -684, -520, 70, 1], ['Peterson Hall', -866, -597, 50, 0], ['GTPD lot', -552, -725, 50, 0],
  ['Hemphill and 14th', -768, -1105, 70, 0], ['SCC Team Row', -860, -1300, 60, 1], ['Wreck garage', -58, 134, 40, 1],
  ['Tech Square', 760, -215, 90, 2], ['Coda', 866, -92, 50, 1], ['Biltmore', 957, -251, 50, 0], ['Spring Street', 792, -652, 70, 0],
  ['Midtown station plaza', 1016, -713, 60, 1], ['North Avenue towers', 1035, 420, 70, 1], ['Fox Theatre', 1094, 235, 50, 1], ['Arts Center', 924, -1610, 70, 1],
  ['Skyline', 1010, -1300, 70, 1], ['New towers', 1419, -996, 70, 1], ['Piedmont Park', 2060, -1150, 160, 1], ['BeltLine north', 2481, -1128, 80, 0],
  ['Atlantic Station', -222, -1821, 120, 1], ['Star Metals', -1330, -950, 70, 0], ['Interlock', -1200, -1100, 70, 1], ['King Plow', -1850, -900, 70, 0], ['Provisions', -1395, -1300, 70, 0],
  ['Centennial Park', 411, 1673, 140, 2], ['Aquarium plaza', 300, 1360, 60, 1], ['Civic Center', 911, 901, 60, 0], ['Peachtree Center', 901, 1674, 80, 1],
  ['Five Points', 527, 2300, 90, 2], ['Vine City', -647, 2004, 60, 0], ['Arena District', 130, 1950, 70, 1],
  ['Ponce Market', 2915, 150, 100, 2], ['Fourth Ward Park', 2985, 670, 110, 1], ['Eastside Trail', 3090, 392, 60, 0], ['Krog Street', 3076, 1990, 70, 2],
  ['Krog Tunnel', 3119, 2400, 40, 1], ['Inman Park', 3700, 1400, 120, 0], ['Poncey-Highland', 3500, 300, 100, 0], ['Virginia-Highland', 3500, -900, 120, 0],
  ['Old Fourth Ward', 2000, 1000, 140, 0], ['Cabbagetown', 2800, 2520, 90, 0],
];
// Names the full map gives places at every zoom (src/ui/places.js districts, checked by the test): a site of one of these names has no
// label of the game's own.
export const MAP_NAMES = ['Atlantic Station', 'Cabbagetown', 'Home Park', 'Inman Park', 'Midtown', 'Old Fourth Ward', 'Poncey-Highland', 'Reynoldstown', 'Virginia-Highland', 'Tech Square', 'Downtown', 'Frat Row'];
// The detailed regions (src/regions/rects.js, checked by the test): a flight line keeps 1.4 km from one of them when it can,
// so a phone flies over one region's memory, not two.
export const RECTS = [[-1000, 900, 1400, 2640], [2400, -900, 4280, 2640]];
export const AREAS = ['campus', 'Midtown', 'Downtown', 'east side', 'west'];
export const areaOf = (x, z) => (x >= 2300 ? 3 : z >= 800 ? 2 : x < -700 || z < -1500 ? 4 : x >= 650 ? 1 : 0);
export const siteAt = (x, z) => { for (let i = 0; i < SITES.length; i++) { const s = SITES[i]; if ((x - s[1]) ** 2 + (z - s[2]) ** 2 < s[3] * s[3]) return i; } return -1; };

// ---------------------------------------------------------------- numbers of the round
export const HIVE_Y = 400, HIVE_V = 50, LINE_MAX = 4000, ENTRANTS = 32;
export const MODES = [['Solo', 1], ['Duos', 2], ['Squads', 4]], SKILLS = ['Freshman', 'Sophomore', 'Senior'];
export const OPTIONS = MODES.flatMap(([m], i) => SKILLS.map((s, j) => ({ label: `${m} · ${s} bots`, value: i * 3 + j })));
export const squadOf = (opt) => MODES[Math.floor(opt / 3) % 3][1];
// [wait s, shrink s, radius at the start m, Clean a second outside]; the last ring closes to 0
export const PHASES = [[120, 90, 2000, 1], [75, 60, 1000, 2], [60, 45, 480, 4], [50, 40, 250, 6], [40, 35, 120, 9], [30, 30, 50, 14]];
export const RADII = [...PHASES.map((p) => p[2]), 0];
export const LENGTH = PHASES.reduce((s, p) => s + p[0] + p[1], 0);   // 675 s
export const BLEED = 30;   // s after the last close at most, before the round is called

export const TIERS = ['Freshman', 'Sophomore', 'Junior', 'Senior', 'Grad'];
export const TIER_HEX = ['#C8CCD0', '#6DB33F', '#4C9BE8', '#A070E0', '#EAAA00'];
export const SQUAD_HEX = ['#EAAA00', '#4C9BE8', '#8BD13F', '#FF5DA2', '#2EC4B6', '#9B6BFF', '#F2F2EE', '#E0413A'];
export const squadHex = (team) => SQUAD_HEX[team % SQUAD_HEX.length];

// Items: code = kind * 8 + tier
export const K = { POP: 1, SWARM: 2, BUCKET: 3, THEO: 4, BALLS: 5, SHELLS: 6, SLUGS: 7, WIPES: 8, RINSE: 9, PONCHO: 10, LABCOAT: 11, BALLOON: 12, BANNER: 13 };
export const KIND_NAME = ['', 'Pop', 'Swarm', 'Bucket', 'Theodolite', 'Balls', 'Shells', 'Slugs', 'Wipes', 'Rinse Kit', 'Poncho', 'Lab Coat', 'Paint Balloon', 'Pop-up Banner'];
export const kindOf = (code) => code >> 3, tierOf = (code) => code & 7;
export const isMarker = (k) => k >= 1 && k <= 4, isAmmo = (k) => k >= 5 && k <= 7, isPouch = (k) => k >= 8 && k <= 13;
export const itemName = (code) => { const k = kindOf(code); return isMarker(k) ? `${KIND_NAME[k]} · ${TIERS[tierOf(code)]}` : KIND_NAME[k]; };
export const AMMO_PACK = { 5: 30, 6: 8, 7: 6 }, AMMO_MAX = { 5: 240, 6: 40, 7: 24 };
// Markers. rate: shots a second; spread [hip, aim] degrees; pellets: balls a shot; near/far: full damage up to near m, none at far
export const MARKERS = {
  1: { name: 'Pop', ammo: 5, rate: 4, auto: false, dmg: 17, hopper: 12, reload: 1.4, speed: 75, spread: [1.2, 0.6], tiers: [0, 2], head: 1.5 },
  2: { name: 'Swarm', ammo: 5, rate: 9, auto: true, dmg: 11, hopper: 30, perTier: 2, reload: 2.3, speed: 80, spread: [2.4, 1.2], tiers: [0, 4], head: 1.5 },
  3: { name: 'Bucket', ammo: 6, rate: 1 / 0.95, auto: false, dmg: 8.5, pellets: 8, hopper: 5, reload: 0.5, perShell: true, speed: 55, spread: [6.5, 5], near: 12, far: 25, tiers: [0, 4], head: 1.25 },
  4: { name: 'Theodolite', ammo: 7, rate: 1 / 1.3, auto: false, dmg: 75, hopper: 4, reload: 2.6, speed: 170, spread: [6, 0], tiers: [2, 4], head: 1.6, scope: 14 },
};
export const ROLLER = { dmg: 20, reach: 2.2, swing: 0.6 };
export const TIER_DMG = [1, 1.06, 1.12, 1.18, 1.25], TIER_SPREAD = [1, 0.92, 0.84, 0.76, 0.68], TIER_RELOAD = [1, 0.94, 0.88, 0.81, 0.75];
export const hopperOf = (code) => { const M = MARKERS[kindOf(code)]; return M.hopper + (M.perTier || 0) * tierOf(code); };
// Pouch: [seconds to use, what it does, stack]
export const POUCH = {
  8: { use: 2.5, clean: 20, upTo: 80, stack: 10 }, 9: { use: 7, clean: 70, upTo: 100, stack: 2 },
  10: { use: 3, coat: 30, upTo: 60, stack: 4 }, 11: { use: 5, coat: 40, upTo: 100, stack: 2 },
  12: { stack: 6, n: 2 }, 13: { stack: 3 },
};
/** A pouch item of kind k used by jacket j { clean, coat }: up to its limit, never down. */
export function usePouchOn(j, k) {
  const P = POUCH[k];
  if (P.clean) j.clean = Math.max(j.clean, Math.min(P.upTo, j.clean + P.clean));
  if (P.coat) j.coat = Math.max(j.coat, Math.min(P.upTo, j.coat + P.coat));
}
export const BALLOON = { speed: 18, r: 4.5, max: 50, min: 15 };
export const BANNER = { w: 3, h: 2, ahead: 2.5, life: 30, level: 0.4 };
export const GRIT = 30, RINSE_S = 5, RINSE_R = 2.5, RINSE_UP = 30, CRAWL = 1.2;

// ---------------------------------------------------------------- random numbers that come out the same everywhere
export function rng(seed) {   // mulberry32, as games.js rand()
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mix = (seed, k) => (seed ^ Math.imul(k + 1, 0x9E3779B1)) | 0;
function unit(r) {   // a direction from rejection sampling: no sin or cos
  for (;;) { const x = r() * 2 - 1, z = r() * 2 - 1, l = x * x + z * z; if (l > 0.01 && l <= 1) { const d = Math.sqrt(l); return [x / d, z / d]; } }
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------- the Overspray
/** The seven circles of a round: [{ x, z, r }], ring 0 (2000 m) to ring 6 (0 m, the final spot). Each holds the next. */
export function rings(seed) {
  const r = rng(mix(seed, 1)), nF = FINAL.length / 2, f = Math.floor(r() * nF), out = new Array(RADII.length);
  out[RADII.length - 1] = { x: FINAL[f * 2], z: FINAL[f * 2 + 1], r: 0 };
  const [bx0, bz0, bx1, bz1] = BOUNDS;
  for (let n = RADII.length - 2; n >= 0; n--) {
    const R = RADII[n], room = R - RADII[n + 1], C = out[n + 1], h = R / 2;
    const x0 = Math.min(bx0 + h, (bx0 + bx1) / 2), x1 = Math.max(bx1 - h, (bx0 + bx1) / 2), z0 = Math.min(bz0 + h, (bz0 + bz1) / 2), z1 = Math.max(bz1 - h, (bz0 + bz1) / 2);
    let c = null;
    for (let k = 0; k < 24 && !c; k++) {
      const [vx, vz] = unit(r), u = r(), x = C.x + vx * room * u, z = C.z + vz * room * u;
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1) c = { x, z, r: R };
    }
    if (!c) {   // toward the middle of the room this ring may have, no further than it may move
      const mx = clamp(C.x, x0, x1), mz = clamp(C.z, z0, z1), d = Math.sqrt((mx - C.x) ** 2 + (mz - C.z) ** 2), k = d > room ? room / d : 1;
      c = { x: C.x + (mx - C.x) * k, z: C.z + (mz - C.z) * k, r: R };
    }
    out[n] = c;
  }
  return out;
}
/** Where the Overspray is at round time t (s since the Hive set off): the dry circle now, the next one, and the clock. */
export function zoneAt(R, t, o = {}) {
  let at = 0;
  for (let i = 0; i < PHASES.length; i++) {
    const [w, s, , dps] = PHASES[i], a = R[i], b = R[i + 1];
    if (t < at + w) return Object.assign(o, { phase: i, shrinking: false, left: at + w - t, x: a.x, z: a.z, r: a.r, nx: b.x, nz: b.z, nr: b.r, dps, shown: i > 0 || t >= w * 0.5 });
    if (t < at + w + s) {
      const k = (t - at - w) / s;
      return Object.assign(o, { phase: i, shrinking: true, left: at + w + s - t, x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, r: a.r + (b.r - a.r) * k, nx: b.x, nz: b.z, nr: b.r, dps, shown: true });
    }
    at += w + s;
  }
  const L = R[R.length - 1];
  return Object.assign(o, { phase: PHASES.length, shrinking: false, left: 0, x: L.x, z: L.z, r: 0, nx: L.x, nz: L.z, nr: 0, dps: 14, shown: true });
}
export const inBounds = (x, z) => x >= BOUNDS[0] && x <= BOUNDS[2] && z >= BOUNDS[1] && z <= BOUNDS[3];
/** Clean a second taken at (x, z), 0 on dry ground. */
export const sprayAt = (Z, x, z) => (!inBounds(x, z) || Z.r <= 0 || (x - Z.x) ** 2 + (z - Z.z) ** 2 > Z.r * Z.r ? Z.dps : 0);

// ---------------------------------------------------------------- the Hive's line
function rectDist(rc, x, z) { const dx = Math.max(rc[0] - x, 0, x - rc[2]), dz = Math.max(rc[1] - z, 0, z - rc[3]); return Math.sqrt(dx * dx + dz * dz); }
function clip(px, pz, dx, dz) {   // the line p + s d inside BOUNDS: [s0, s1]
  let s0 = -1e9, s1 = 1e9;
  for (const [p, d, lo, hi] of [[px, dx, BOUNDS[0], BOUNDS[2]], [pz, dz, BOUNDS[1], BOUNDS[3]]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return null; continue; }
    let a = (lo - p) / d, b = (hi - p) / d;
    if (a > b) { const t = a; a = b; b = t; }
    s0 = Math.max(s0, a); s1 = Math.min(s1, b);
  }
  return s0 < s1 ? [s0, s1] : null;
}
/** The Hive's flight: from (ax, az) to (bx, bz) at HIVE_Y, `dur` seconds. A chord of ring 0 within 500 m of ring 1's centre. */
export function hiveLine(seed, R) {
  const r = rng(mix(seed, 2)), A = R[0], B = R[1];
  let best = null, bestScore = -1;
  for (let k = 0; k < 32; k++) {
    const [dx, dz] = unit(r), [ox, oz] = unit(r), u = r() * 500, px = B.x + ox * u, pz = B.z + oz * u;
    // the chord of ring 0 through p, cut to BOUNDS and to LINE_MAX round p
    const fx = px - A.x, fz = pz - A.z, b = fx * dx + fz * dz, c = fx * fx + fz * fz - A.r * A.r, disc = b * b - c;
    if (disc <= 0) continue;
    const q = Math.sqrt(disc), cl = clip(px, pz, dx, dz);
    if (!cl) continue;
    let s0 = Math.max(-b - q, cl[0]), s1 = Math.min(-b + q, cl[1]);
    if (s1 - s0 < 600) continue;
    if (s1 - s0 > LINE_MAX) { const m = clamp(0, s0 + LINE_MAX / 2, s1 - LINE_MAX / 2); s0 = m - LINE_MAX / 2; s1 = m + LINE_MAX / 2; }
    const line = { ax: px + dx * s0, az: pz + dz * s0, bx: px + dx * s1, bz: pz + dz * s1, dx, dz, len: s1 - s0 };
    let near = [1e9, 1e9];
    for (let s = 0; s <= line.len; s += 100) for (let n = 0; n < 2; n++) near[n] = Math.min(near[n], rectDist(RECTS[n], line.ax + dx * s, line.az + dz * s));
    const score = (Math.max(near[0], near[1]) > 1400 ? 2 : 0) + line.len / LINE_MAX;
    if (score > bestScore) { best = line; bestScore = score; }
    if (score >= 2) break;
  }
  if (!best) { const len = 2 * Math.min(A.r, 1500); best = { ax: A.x - len / 2, az: A.z, bx: A.x + len / 2, bz: A.z, dx: 1, dz: 0, len }; }
  best.dur = best.len / HIVE_V;
  return best;
}
export const hiveAt = (L, t, o = {}) => { const s = clamp(t, 0, L.dur) * HIVE_V; return Object.assign(o, { x: L.ax + L.dx * s, z: L.az + L.dz * s, y: HIVE_Y }); };

// ---------------------------------------------------------------- bots in the air
// Bot i (1..31 of the jackets that are bots) jumps at a seeded time toward a loot spot within 1 km of the line and lands
// `dur` later. Every browser works out the same path, so nothing about it is sent.
export const AIR_FALL = 0.3;   // the first part of the way is freefall, then the wing
export function botAir(seed, i, L) {
  const r = rng(mix(seed, 100 + i)), jt = L.dur * (0.06 + 0.88 * r()), J = hiveAt(L, jt);
  const n = LOOT.length / 3;
  let tx = J.x, tz = J.z;
  for (let k = 0; k < 12; k++) {   // rich spots win more often
    const s = Math.floor(r() * n), x = LOOT[s * 3], z = LOOT[s * 3 + 1], rich = LOOT[s * 3 + 2] & 3;
    const d2 = (x - J.x) ** 2 + (z - J.z) ** 2;
    if (d2 < 900 * 900 && (rich > 0 || r() < 0.4)) { tx = x; tz = z; break; }
  }
  const d = Math.sqrt((tx - J.x) ** 2 + (tz - J.z) ** 2);
  return { jt, jx: J.x, jz: J.z, tx, tz, dur: clamp(d / 17, 14, 50) };
}
/** Where a bot of botAir is at time t: { x, z, y (above its landing ground, 0 landed), act: 5 aboard, 3 falling, 4 wing, 0 landed }. */
export function botAirAt(P, L, t, o = {}) {
  if (t < P.jt) return Object.assign(hiveAt(L, t, o), { y: HIVE_Y, act: 5 });
  const k = clamp((t - P.jt) / P.dur, 0, 1), e = k < AIR_FALL ? k * 0.6 / AIR_FALL : 0.6 + (k - AIR_FALL) * 0.4 / (1 - AIR_FALL);   // across: slow first
  o.x = P.jx + (P.tx - P.jx) * e; o.z = P.jz + (P.tz - P.jz) * e;
  o.y = k < AIR_FALL ? HIVE_Y * (1 - 0.65 * k / AIR_FALL) : HIVE_Y * 0.35 * (1 - (k - AIR_FALL) / (1 - AIR_FALL));
  o.act = k >= 1 ? 0 : k < AIR_FALL ? 3 : 4;
  return o;
}

// ---------------------------------------------------------------- loot
// Ids of things to take, one after the other: loot spots, Hive Cells, the three Hive Drops, what Cells and Drops hold (3 each), then a
// ring of FREE ids for what leaves a hand. The state carries their taken bits, LOOT_CHUNK numbers of 15 a time (CHUNKS states for all).
export const L_LOOT = LOOT.length / 3, L_CELLS = CELLS.length / 2, ID_DROPS = L_LOOT + L_CELLS, ID_CONTENT = ID_DROPS + 3, ID_FREE = ID_CONTENT + (L_CELLS + 3) * 3;
export const FREE = 512, IDS = ID_FREE + FREE;
const FLOOR = [45, 30, 16, 7, 2], CELL = [10, 35, 32, 18, 5];
function tierFrom(r, odds) { let u = r() * 100; for (let t = 0; t < 4; t++) if ((u -= odds[t]) < 0) return t; return 4; }
const fitTier = (k, t) => (isMarker(k) ? clamp(t, MARKERS[k].tiers[0], MARKERS[k].tiers[1]) : 0);
function item(r, odds, rich, weapon) {   // -> code
  const u = weapon ? 0 : r();
  let k;
  if (u < 0.35) { const w = r(); k = w < 0.3 ? K.POP : w < 0.62 ? K.SWARM : w < 0.86 ? K.BUCKET : K.THEO; }
  else if (u < 0.57) { const w = r(); k = w < 0.6 ? K.BALLS : w < 0.82 ? K.SHELLS : K.SLUGS; }
  else if (u < 0.72) k = r() < 0.7 ? K.WIPES : K.RINSE;
  else if (u < 0.86) k = r() < 0.65 ? K.PONCHO : K.LABCOAT;
  else if (u < 0.94) k = K.BALLOON;
  else k = K.BANNER;
  let t = tierFrom(r, odds);
  if (rich && r() < rich / 3) t = Math.min(4, t + 1);
  return k * 8 + fitTier(k, t);
}
/** What lies on loot spot s: an item code, 0 for nothing. Kerbside spots (flag 4) hold the low end: ammo, Wipes, a Freshman marker. */
export function roll(seed, s) {
  const r = rng(mix(seed, 1000 + s)), flags = LOOT[s * 3 + 2], rich = flags & 3;
  if (r() < 0.2) return 0;
  if (flags & 4) { const u = r(); if (u < 0.5) return (u < 0.35 ? K.BALLS : u < 0.43 ? K.SHELLS : K.SLUGS) * 8; if (u < 0.75) return K.WIPES * 8; if (u < 0.85) return K.PONCHO * 8; const w = r(); return (w < 0.5 ? K.POP : w < 0.8 ? K.SWARM : K.BUCKET) * 8 + (r() < 0.3 ? 1 : 0); }
  return item(r, FLOOR, rich, false);
}
/** A Hive Cell's three items: one marker and two others. */
export function cellItems(seed, c) { const r = rng(mix(seed, 5000 + c)); return [item(r, CELL, 0, true), item(r, CELL, 0, false), item(r, CELL, 0, false)]; }
/** A Hive Drop's: a Grad Theodolite or Grad Swarm, a Lab Coat, a Rinse Kit and its ammo (as one pickup with the marker). */
export function dropItems(seed, d) { const r = rng(mix(seed, 6000 + d)); return [r() < 0.5 ? K.THEO * 8 + 4 : K.SWARM * 8 + 4, K.LABCOAT * 8, K.RINSE * 8]; }
/** The three Hive Drops: [{ t (round s), x, z, s (loot spot) }], 30 s into the waits of phases 1, 2 and 3, on a spot inside the next ring. */
export function drops(seed, R) {
  const r = rng(mix(seed, 3)), out = [];
  let at = 0;
  for (let i = 0; i < 4; i++) {
    if (i > 0) {
      const C = R[i + 1], n = L_LOOT;
      let best = -1, bd = 1e18;
      for (let k = 0; k < 400; k++) { const s = Math.floor(r() * n), d = (LOOT[s * 3] - C.x) ** 2 + (LOOT[s * 3 + 1] - C.z) ** 2; if (d < C.r * C.r * 0.6) { best = s; break; } if (d < bd) { bd = d; best = s; } }
      out.push({ t: at + 30, x: LOOT[best * 3], z: LOOT[best * 3 + 1], s: best });
    }
    at += PHASES[i][0] + PHASES[i][1];
  }
  return out;
}
export const DROP_Y = 250, DROP_V = 6;

// ---------------------------------------------------------------- damage
/** Paint on a jacket { clean, coat }: Coat first; the Overspray (spray true) only takes Clean. -> what was taken from each */
export function hurt(j, dmg, spray = false) {
  const fromCoat = spray ? 0 : Math.min(j.coat, dmg), fromClean = Math.min(j.clean, dmg - fromCoat);
  j.coat -= fromCoat; j.clean -= fromClean;
  return { coat: fromCoat, clean: fromClean, broke: fromCoat > 0 && j.coat <= 0 };
}
/** Damage of one ball of a marker at a distance; head: the top 0.3 m. */
export function ballDamage(code, dist, head = false) {
  const k = kindOf(code), M = MARKERS[k];
  if (!M) return ROLLER.dmg;
  let d = M.dmg * TIER_DMG[tierOf(code)];
  if (M.near) d *= dist <= M.near ? 1 : dist >= M.far ? 0 : 0.5 * (1 - (dist - M.near) / (M.far - M.near));   // the Bucket: half past 12 m, none at 25
  return head ? d * M.head : d;
}
/** The most one hit message may carry for this item (checks of numbers from other browsers). */
export const maxHit = (code) => { const k = kindOf(code); if (k === K.BALLOON) return BALLOON.max; const M = MARKERS[k]; return M ? M.dmg * 1.25 * M.head + 0.01 : ROLLER.dmg; };
export const balloonDamage = (d) => (d > BALLOON.r ? 0 : BALLOON.max - (BALLOON.max - BALLOON.min) * d / BALLOON.r);
/** Clean at 0: 2 tagged out (solo, or nobody of the squad still up), 1 splatted. */
export const knockOut = (squad, mateUp) => (squad > 1 && mateUp ? 1 : 2);
/** Grit while splatted: it runs out in 30 s, three times as fast under enemy paint. */
export const gritStep = (g, dt, underFire) => g - dt * (underFire ? 3 : 1);

// ---------------------------------------------------------------- jackets, codes and the host's state
// A person is a number, the same in every browser (steal_t_coop.js does the same). Bots are 1..31, people 100 and up.
export function code(id, round) {
  let h = 0x811c9dc5;
  for (const c of `${id}:${round}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return 100 + ((h >>> 0) % 32600);
}
export const MAGIC = 7311, HEAD = 12, ROSTER = 8, JACK = 32, LOOT_CHUNK = 24, VEH_CHUNK = 8, VEHICLES = 32, CHUNKS = Math.ceil(IDS / (LOOT_CHUNK * 15));
export const STATE_LEN = HEAD + ROSTER * 2 + JACK * 4 + LOOT_CHUNK + VEH_CHUNK * 3;   // 204, the server takes 240
// act: what a jacket does, for drawing it
// pc: where a jacket is (paint_marta.js: 0 the street, 13 a station, 1..12 a train), over the fourth number's 15 bits
export const PC = 32768;
export const ACT = { IDLE: 0, FIRE: 1, HEAL: 2, FALL: 3, WING: 4, HIVE: 5, DRIVE: 6, RIDE: 7 };
/** The round as numbers: W = { round, t, phase, opt, entrants, winner (team, -1), roster [{ code, j }], jackets [{ keeper (roster index, -1 the host), team, life, act, x, z, yaw, clean, held, pc }],
 *  taken (Uint8Array IDS: 1 taken), vehicles [{ x, z, yaw, driver (jacket + 1, 0 none) }] }. k: which chunk of loot and vehicles this time. */
export function pack(W, k) {
  const n = [MAGIC, W.round & 0x7fff, Math.round(W.t * 10), W.phase, W.opt, W.entrants, W.alive, W.winner + 1, W.roster.length, W.mark & 0x7fff, k % CHUNKS, (k * VEH_CHUNK) % VEHICLES];
  for (let i = 0; i < ROSTER; i++) { const r = W.roster[i]; n.push(r ? r.code : 0, r ? r.j * 64 + (r.place & 63) : 0); }
  for (const j of W.jackets) {
    const yaw8 = ((Math.round(j.yaw / (2 * Math.PI) * 256) % 256) + 256) % 256;
    n.push(((j.keeper ?? -1) + 1) * 2048 + j.team * 64 + j.life * 16 + j.act, Math.round(j.x * 4), Math.round(j.z * 4), yaw8 + 256 * clamp(Math.round(j.clean / 100 * 15), 0, 15) + 4096 * (j.held & 7) + PC * (j.pc || 0));
  }
  const c = k % CHUNKS;
  for (let i = 0; i < LOOT_CHUNK; i++) {
    let v = 0;
    const b0 = (c * LOOT_CHUNK + i) * 15;
    for (let b = 0; b < 15; b++) if (b0 + b < IDS && W.taken[b0 + b]) v |= 1 << b;
    n.push(v);
  }
  for (let i = 0; i < VEH_CHUNK; i++) { const v = W.vehicles[(k * VEH_CHUNK + i) % VEHICLES]; n.push(Math.round(v.x * 5), Math.round(v.z * 5), ((Math.round(v.yaw * 57.2958) % 360) + 360) % 360 + 360 * v.driver); }
  return n;
}
/** Numbers from another browser: a state of this game, whole and in range? */
export function check(n) {
  if (!Array.isArray(n) || n.length !== STATE_LEN || n[0] !== MAGIC || !n.every(Number.isInteger)) return false;
  if (n[2] < 0 || n[2] > (LENGTH + 600) * 10 || n[3] < 0 || n[3] > 3 || n[4] < 0 || n[4] >= 9 || n[5] < 1 || n[5] > 64 || n[6] < 0 || n[6] > JACK || n[7] < 0 || n[7] > JACK || n[8] < 0 || n[8] > ROSTER || n[10] < 0 || n[10] >= CHUNKS || n[11] < 0 || n[11] >= VEHICLES) return false;
  for (let i = 0; i < ROSTER; i++) { const c = n[HEAD + i * 2], f = n[HEAD + i * 2 + 1]; if (c < 0 || c > 32767 || f < 0 || f >= JACK * 64) return false; }
  for (let i = 0; i < JACK; i++) {
    const o = HEAD + ROSTER * 2 + i * 4, a = n[o];
    if (a < 0 || a >= (ROSTER + 1) * 2048 || ((a >> 4) & 3) > 2 || Math.abs(n[o + 1]) > 20000 || Math.abs(n[o + 2]) > 20000 || n[o + 3] < 0 || n[o + 3] >= PC * 14) return false;
  }
  const lo = HEAD + ROSTER * 2 + JACK * 4;
  for (let i = 0; i < LOOT_CHUNK; i++) if (n[lo + i] < 0 || n[lo + i] > 32767) return false;
  for (let i = 0; i < VEH_CHUNK; i++) { const o = lo + LOOT_CHUNK + i * 3; if (Math.abs(n[o]) > 30000 || Math.abs(n[o + 1]) > 30000 || n[o + 2] < 0 || n[o + 2] >= 360 * (JACK + 1)) return false; }
  return true;
}
/** Into W (made by the caller, as for pack): the head, roster and jackets, and this chunk of loot and vehicles. */
export function unpack(n, W) {
  Object.assign(W, { round: n[1], t: n[2] / 10, phase: n[3], opt: n[4], entrants: n[5], alive: n[6], winner: n[7] - 1, mark: n[9] });
  W.roster.length = 0;
  for (let i = 0; i < n[8]; i++) { const c = n[HEAD + i * 2], f = n[HEAD + i * 2 + 1]; W.roster.push({ code: c, j: f >> 6, place: f & 63 }); }
  for (let i = 0; i < JACK; i++) {
    const o = HEAD + ROSTER * 2 + i * 4, a = n[o], j = W.jackets[i] || (W.jackets[i] = {});
    j.keeper = (a >> 11) - 1; j.team = (a >> 6) & 31; j.life = (a >> 4) & 3; j.act = a & 15; j.x = n[o + 1] / 4; j.z = n[o + 2] / 4;
    j.yaw = (n[o + 3] & 255) / 256 * 2 * Math.PI; j.clean = ((n[o + 3] >> 8) & 15) / 15 * 100; j.held = (n[o + 3] >> 12) & 7; j.pc = Math.floor(n[o + 3] / PC);
  }
  const lo = HEAD + ROSTER * 2 + JACK * 4, c = n[10];
  for (let i = 0; i < LOOT_CHUNK; i++) { const v = n[lo + i], b0 = (c * LOOT_CHUNK + i) * 15; for (let b = 0; b < 15; b++) if (b0 + b < IDS) W.taken[b0 + b] = (v >> b) & 1; }
  for (let i = 0; i < VEH_CHUNK; i++) {
    const o = lo + LOOT_CHUNK + i * 3, v = W.vehicles[(n[11] + i) % VEHICLES] || (W.vehicles[(n[11] + i) % VEHICLES] = {});
    v.x = n[o] / 5; v.z = n[o + 1] / 5; v.yaw = (n[o + 2] % 360) / 57.2958; v.driver = Math.floor(n[o + 2] / 360);
  }
  return W;
}
/** A 'shot' [by, item, x*10, y*10, z*10, yawMrad, pitchMrad, n, gapMs, dyaw, dpitch, seed] as balls { x, y, z, vx, vy, vz, at (s after the first) }. */
export function shotBalls(m, out = [], aim = 1) {   // aim: the spread's share (aiming down the sights: the marker's aimed spread)
  const [, item, x, y, z, yaw, pitch, n, gap, dyaw, dpitch, seed] = m, M = MARKERS[kindOf(item)];
  out.length = 0;
  if (!M) return out;
  const r = rng(seed), pellets = M.pellets || 1, spread = (M.spread[0] * TIER_SPREAD[tierOf(item)]) * aim * Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const k = n > 1 ? i / (n - 1) : 0, yw = (yaw + dyaw * k) / 1000, pt = (pitch + dpitch * k) / 1000;
    for (let p = 0; p < pellets; p++) {
      const ey = (r() - 0.5) * 2 * spread * (pellets > 1 ? 1 : 0.5), ep = (r() - 0.5) * 2 * spread * (pellets > 1 ? 1 : 0.5);
      const a = yw + ey, b = pt + ep, cb = Math.cos(b);
      out.push({ x: x / 10, y: y / 10, z: z / 10, vx: Math.sin(a) * cb * M.speed, vy: Math.sin(b) * M.speed, vz: -Math.cos(a) * cb * M.speed, at: (i * gap) / 1000 });
    }
  }
  return out;
}
/** A message's numbers: all finite, as many as wanted, each within its [lo, hi]. */
export const fits = (n, ranges) => Array.isArray(n) && n.length === ranges.length && n.every((v, i) => Number.isFinite(v) && v >= ranges[i][0] && v <= ranges[i][1]);

// ---------------------------------------------------------------- sending
/** A browser's own purse under the server's (server/party.js: 45 a second, 90 saved up): 40 a second, 60 saved. A message costs
 *  1 + recipients * numbers / 25. Knock-outs and hits (pri 2+) go while there is enough for them; shots and takes (1) keep 3 times
 *  their cost in hand, and vit and bot reports (0) 6 times, so they wait a frame rather than crowd out what matters. */
export function governor(rate = 40, burst = 60) {
  let left = burst, t = null;
  return {
    take(cost, pri, now) {   // now: seconds
      if (t !== null) left = Math.min(burst, left + (now - t) * rate);
      t = now;
      if (left < cost * (pri >= 2 ? 1 : pri ? 3 : 6)) return false;
      left -= cost;
      return true;
    },
    get left() { return left; },
  };
}
export const msgCost = (recipients, numbers) => 1 + (recipients * numbers) / 25;
