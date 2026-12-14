// Last Jacket Standing underground: MARTA in a round, as plain numbers (no three.js, no page: test/paint_marta.test.js).
// Where a jacket is, as one number `pc`: 0 on the street, STATION in a station (which one: the stop nearest its x/z), 1..14
// aboard train TRAINS[pc - 1]. A rider's x/z is in the frame of the platform its car stands at (src/interiors/marta.js: the car
// stays, the station slides by), so its true place on the map comes from the train: the Overspray counts that (trueXZ).
// Who can paint whom: meets(). A bot's trip (tripStep): a platform, the next train its way for a few stops, the platform there,
// out of the street door nearest where it was going. Every wait has an end, so no bot stays below for good.
import { where, next, out, into, mapPos, FRAMES, TRAINS, DOORS_Z, PLATFORM, CLOSE } from '../marta/time.js';
import { STOPS, DOORS } from '../marta/doors.js';
import { sprayAt } from './paint_rules.js';

export const Y0 = 3050, UNDER = 2500, STATION = TRAINS.length + 1, HALF = 47.1;   // the room's floor (interiors.js slot 7); below it the street
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const W0 = {}, W1 = {}, L0 = {}, N0 = {};
const NETS = ['ns', 'ew'];

export function stopAt(x, z) {
  let k = 0, d = Infinity;
  for (let i = 0; i < STOPS.length; i++) { const e = (STOPS[i].x - x) ** 2 + (STOPS[i].z - z) ** 2; if (e < d) { d = e; k = i; } }
  return STOPS[k].key;
}
const stop = (key) => STOPS.find((s) => s.key === key);
export const nameOf = (key) => stop(key)?.name || '';
/** pc of another player from their pose: a round's rider sends veh:pb_m<train> (multiplayer.js), the room is high above */
export function pcOf(mode, y) {
  if (/^veh:pb_m/.test(mode || '')) { const k = TRAINS.indexOf(mode.slice(8)); return k < 0 ? STATION : k + 1; }
  return y > UNDER ? STATION : 0;
}
export const trainOf = (pc) => (pc > 0 && pc < STATION ? TRAINS[pc - 1] : null);
/** Can a ball from a (pc, x, z) reach b? Street and street; one station; one train; a station and a train standing in it with
 *  its doors open. Never the street and below. t: the trains' clock (s). */
export function meets(pa, xa, za, pb, xb, zb, t) {
  pa ||= 0; pb ||= 0;
  if (pa === pb) return pa !== STATION || stopAt(xa, za) === stopAt(xb, zb);
  if (!pa || !pb || (pa !== STATION && pb !== STATION)) return false;
  const w = where(trainOf(pa === STATION ? pb : pa), t, W0);
  return w.kind === 'dwell' && w.open && w.stop === (pa === STATION ? stopAt(xa, za) : stopAt(xb, zb));
}
/** Where the Overspray finds a jacket: a rider where its train is on the line, anyone else where they stand */
export function trueXZ(pc, x, z, t, o = {}) {
  const id = trainOf(pc);
  if (id) return mapPos(where(id, t, W1), o);
  o.x = x; o.z = z; return o;
}
/** The stop a train stands at, or runs to next */
export const ahead = (id, t) => { const w = where(id, t, W0); return w.kind === 'run' ? w.next : w.stop; };
/** The station is in the Overspray (its exits lead into it) */
export const wet = (Z, key) => { const s = stop(key); return !!s && sprayAt(Z, s.x, s.z) > 0; };

// ---------------------------------------------------------------- frames
// A track's platform frame (src/interiors/marta.js docksOf): x 0 the track, -z the way a dir 1 train runs, y the floor over the room.
const DK = new Map();
export function dock(net, key, dir) {
  const id = net + key + dir;
  let f = DK.get(id);
  if (!f) {
    const g = FRAMES[net][key];
    f = { ...out(g, dir * g.h, 0, 0), yaw: g.yaw, net, key, dir, sides: [g.sides !== 'out' && -dir, g.sides !== 'in' && dir].filter(Boolean) };
    DK.set(id, f);
  }
  return f;
}
const carDock = (w) => dock(w.net, w.stop, w.dir);
/** The floor height of the platform nearest (x, z) */
export function platY(x, z) {
  const key = stopAt(x, z);
  let y = 0, best = Infinity;
  for (const net of NETS) {
    const g = FRAMES[net][key];
    if (!g) continue;
    const L = into(g, x, 0, z, L0), d = Math.max(0, Math.abs(L.z) - PLATFORM) + Math.max(0, Math.abs(L.x) - g.h - 3);
    if (d < best) { best = d; y = g.y; }
  }
  return Y0 + y;
}
/** Where a page draws a jacket below (pc, x, z as sent): in a station as it is; aboard, in its car as this page shows that train
 *  (mine: the train I ride, which stands still for me; off: how far my station has slid, src/interiors/marta.js) */
export function view(pc, x, z, t, mine, off, o = {}) {
  const id = trainOf(pc);
  if (!id) { o.x = x + (off?.x || 0); o.z = z + (off?.z || 0); o.y = platY(x, z); return o; }   // (a station slid by my car, as marta.js draws people)
  const w = where(id, t, W1), L = into(carDock(w), x, 0, z, L0), lx = clamp(L.x, -1.3, 1.3), lz = clamp(L.z, -HALF + 1, HALF - 1);
  if (mine === id) out(carDock(w), lx, 0, lz, o);
  else { const g = FRAMES[w.net][w.stop]; out(g, w.dir * g.h + lx, 0, w.z + lz, o); if (off) { o.x += off.x; o.z += off.z; } }
  o.y += Y0;
  return o;
}

// ---------------------------------------------------------------- a bot's trip
// u: { ph: 'plat' (waiting) | 'car' | 'off' (got off), key, net, dir (its track), s (the platform's side), lx, lz (in the platform's
// frame, aboard the car's), tr (train), at (the last stop it stood at), n (stops to go), T (when the phase began), path [[x, z]...],
// then, gx, gz (where it was going on the street) }
const strip = (s) => [Math.min(s * 2.15, s * 2.6), Math.max(s * 2.15, s * 2.6)];
const doorZ = (z) => DOORS_Z.reduce((b, d) => (Math.abs(d - z) < Math.abs(b - z) ? d : b), DOORS_Z[0]);
const pcOfU = (u) => (u.ph === 'car' ? TRAINS.indexOf(u.tr) + 1 : STATION);
/** Down into station `key`, bound for (gx, gz): which line, which way and how many stops (the stop nearest the goal; here: one or two) */
export function enter(key, gx, gz, now, r) {
  let best = null;
  for (const net of NETS) {
    if (!FRAMES[net][key]) continue;
    const stops = Object.keys(FRAMES[net]).filter((s) => s !== 'airport'), i = stops.indexOf(key), south = net === 'ns' ? stops.length - 1 - i : 9;   // a round stays on the map: never south of Five Points
    let j = i, d = Infinity;
    stops.forEach((s, k) => { const S = stop(s), e = (S.x - gx) ** 2 + (S.z - gz) ** 2; if (e < d) { d = e; j = k; } });
    const dir = j === i ? (r() < 0.5 && south ? 1 : -1) : Math.sign(j - i), n = j === i ? 1 + Math.floor(r() * 2) : Math.abs(j - i);
    if (!best || d < best.d) best = { net, d, dir, n: dir === 1 ? Math.min(n, south) : n };
  }
  const D = dock(best.net, key, best.dir), s = D.sides[Math.floor(r() * D.sides.length)], [a, b] = strip(s);
  return { ph: 'plat', key, net: best.net, dir: best.dir, s, lx: a + r() * (b - a), lz: (r() * 2 - 1) * 60, tr: null, at: key, n: best.n, T: now, path: null, then: null, gx, gz };
}
/** A jacket's trip as its x/z and pc say (a state from the host, a bot handed to a new keeper): kept if it still fits */
export function sync(J, now) {
  const pc = J.pc || 0;
  if ((J.u ? pcOfU(J.u) : 0) === pc && (pc !== STATION || J.u.key === stopAt(J.x, J.z))) return !!J.u;   // (not an old trip of this page's in another station)
  if (!pc) { J.u = null; return false; }
  const id = trainOf(pc);
  if (id) {
    const w = where(id, now, W1), L = into(carDock(w), J.x, 0, J.z, L0);
    J.u = { ph: 'car', key: w.stop, net: w.net, dir: w.dir, s: 1, lx: clamp(L.x, -1.2, 1.2), lz: clamp(L.z, -HALF + 1.5, HALF - 1.5), tr: id, at: w.stop, n: 1, T: now, path: null, then: null, gx: J.x, gz: J.z };
    return true;
  }
  const key = stopAt(J.x, J.z);
  let D = null, bd = Infinity;
  for (const net of NETS) if (FRAMES[net][key]) for (const dir of [1, -1]) { const f = dock(net, key, dir), L = into(f, J.x, 0, J.z, L0), d = Math.abs(Math.abs(L.x) - 2.4) + Math.max(0, Math.abs(L.z) - PLATFORM); if (d < bd && f.sides.includes(Math.sign(L.x) || 1)) { bd = d; D = f; } }
  D ||= dock(FRAMES.ns[key] ? 'ns' : 'ew', key, 1);
  const L = into(D, J.x, 0, J.z, L0), s = D.sides.includes(Math.sign(L.x)) ? Math.sign(L.x) : D.sides[0], [a, b] = strip(s);
  J.u = { ph: 'plat', key, net: D.net, dir: D.dir, s, lx: clamp(L.x, a, b), lz: clamp(L.z, -PLATFORM + 6, PLATFORM - 6), tr: null, at: key, n: 1, T: now, path: null, then: null, gx: J.x, gz: J.z };
  return true;
}
/** u's place in the world (in its car's frame aboard) into o: x, y, z, pc */
export function place(u, now, o) {
  const f = u.ph === 'car' ? carDock(where(u.tr, now, W1)) : dock(u.net, u.key, u.dir);
  out(f, u.lx, 0, u.lz, o); o.y += Y0; o.pc = pcOfU(u);
  return o;
}
/** A step of (dx, dz) world metres (a fight), kept on the platform's strip or in the car */
export function nudge(u, dx, dz, now) {
  if (u.path) return;
  const f = u.ph === 'car' ? carDock(where(u.tr, now, W1)) : dock(u.net, u.key, u.dir), c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  u.lx += dx * c + dz * s; u.lz += dz * c - dx * s;
  if (u.ph === 'car') { u.lx = clamp(u.lx, -1.2, 1.2); u.lz = clamp(u.lz, -HALF + 1.5, HALF - 1.5); }
  else { const [a, b] = strip(u.s); u.lx = clamp(u.lx, a, b); u.lz = clamp(u.lz, -PLATFORM + 6, PLATFORM - 6); }
}
/** The train standing open at u's track, with time to walk in, or null */
function standing(u, now) {
  const id = next(u.net, u.key, u.dir, now, 0, N0).in === 0 ? N0.id : null, w = id && where(id, now, W0);
  return w && w.kind === 'dwell' && w.open && w.stop === u.key && w.dir === u.dir && w.left > CLOSE + 3 ? w : null;
}
const PLAT_MAX = 200, CAR_MAX = 480, OFF = [4, 8];   // s: the longest wait for a train, the longest ride; a moment on the platform after
/** One step of a trip (not while fighting, but a walk through a door is finished first). wet: where it is lies in the Overspray (it
 *  goes up, or off at the next stop). -> null, or the street door to come out of: { key, x, z, y (the door's floor, or undefined: the ground) } */
export function tripStep(u, now, dt, r, wet) {
  if (u.path) {   // through a door: straight there, then what it was for
    const p = u.path[0], dx = p[0] - u.lx, dz = p[1] - u.lz, d = Math.hypot(dx, dz), sp = 2.6 * dt;
    if (u.ph === 'car' && u.then === 'off' && !where(u.tr, now, W0).open) { u.path = null; u.lx = clamp(u.lx, -1.2, 1.2); return null; }   // shut on it: on to the next stop
    if (d > sp) { u.lx += (dx / d) * sp; u.lz += (dz / d) * sp; return null; }
    u.lx = p[0]; u.lz = p[1]; u.path.shift();
    if (u.path.length) return null;
    u.path = null;
    if (u.then === 'car') {
      const w = where(u.tr, now, W0);
      if (w.open && w.stop === u.key) Object.assign(u, { ph: 'car', at: u.key, T: now });
      else { u.lx = u.s * 2.3; u.tr = null; }   // it left: back on the platform
    } else if (u.then === 'off') {
      const w = where(u.tr, now, W0), D = carDock(w);
      Object.assign(u, { ph: 'off', key: w.stop, net: w.net, dir: w.dir, T: now, stay: OFF[0] + r() * OFF[1] });
      u.s = D.sides.includes(Math.sign(u.lx)) ? Math.sign(u.lx) : D.sides[0];
    }
    u.then = null;
    return null;
  }
  if (u.ph === 'plat') {
    if (wet || now - u.T > PLAT_MAX) return exit(u);
    const w = standing(u, now);
    if (w) { const z = doorZ(u.lz); u.tr = w.id; u.path = [[u.s * 2.15, z], [u.s * 0.5, z]]; u.then = 'car'; }
    return null;
  }
  if (u.ph === 'car') {
    const w = where(u.tr, now, W0);
    if (w.kind === 'dwell' && w.open && w.stop !== u.at) { u.at = w.stop; u.n -= 1; }
    if (wet || now - u.T > CAR_MAX) u.n = Math.min(u.n, 0);
    if (u.n <= 0 && w.kind === 'dwell' && w.open && w.stop === u.at && w.left > CLOSE + 2.5) {
      const D = carDock(w), s = D.sides.includes(Math.sign(u.lx)) ? Math.sign(u.lx) : D.sides[0], z = doorZ(u.lz);
      u.path = [[s * 0.5, z], [s * 2.3, z]]; u.then = 'off';
    }
    return null;
  }
  return wet || now - u.T > (u.stay ?? OFF[0]) ? exit(u) : null;
}
/** Out of station u.key by the street door nearest where it was going: 2.7 m outside it, as interiors.js puts a person */
export function exit(u) {
  let best = null, bd = Infinity;
  for (const d of DOORS) if (d.stop === u.key) { const e = (d.x - u.gx) ** 2 + (d.z - u.gz) ** 2; if (e < bd) { bd = e; best = d; } }
  return { key: u.key, x: best.x + Math.sin(best.yaw) * 2.7, z: best.z - Math.cos(best.yaw) * 2.7, y: best.y };
}
/** A bot on the street near a door, on its way to (tx, tz): does it go down now? Seeded by the round, the bot, the door and the
 *  minute and a half; not for two minutes after a trip (last: when it came up). -> { key, x, z } (in front of the door) or null */
export function doorFor(seed, i, x, z, tx, tz, now, last, R = 45) {
  if (now - (last ?? -1e9) < 120) return null;
  let d = -1, bd = R * R;
  DOORS.forEach((q, k) => { const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < bd) { bd = e; d = k; } });
  if (d < 0) return null;
  const far = (tx - x) ** 2 + (tz - z) ** 2 > 450 * 450, h = hash(seed, i, d, Math.floor(now / 90));
  if (h >= (far ? 0.6 : 0.3)) return null;
  const q = DOORS[d];
  return { key: q.stop, x: q.x + Math.sin(q.yaw) * 1.2, z: q.z - Math.cos(q.yaw) * 1.2 };
}
function hash(a, b, c, d) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35) ^ Math.imul(c + 7, 0x27d4eb2f) ^ Math.imul(d, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
