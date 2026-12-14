// Last Jacket Standing underground: the round's MARTA rules (src/modules/paint_marta.js) and bots that ride.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/modules/paint_marta.js';
import * as R from '../src/modules/paint_rules.js';
import * as B from '../src/modules/paint_bots.js';
import { where, mapPos, TRAINS, FRAMES } from '../src/marta/time.js';
import { STOPS, DOORS } from '../src/marta/doors.js';

const T0 = 1.8e9;   // a wall clock (s)
const when = (id, ok, from = T0) => { for (let t = from; t < from + 4000; t += 0.5) if (ok(where(id, t))) return t; throw new Error('never'); };

test('pc: the street, a station, a train, from a pose', () => {
  assert.equal(M.pcOf('veh:pb_foot', 12), 0);
  assert.equal(M.pcOf('veh:pb_foot', M.Y0 + 4), M.STATION);
  assert.equal(M.pcOf('veh:pb_mns3', M.Y0), TRAINS.indexOf('ns3') + 1);
  assert.equal(M.pcOf('veh:pb_mzz9', M.Y0), M.STATION, 'an unknown train: still below');
  assert.equal(M.trainOf(TRAINS.indexOf('ew2') + 1), 'ew2');
  assert.equal(M.trainOf(M.STATION), null);
});

test('meets: paint reaches only within one place, and between a platform and a car standing open at it', () => {
  const S = M.STATION, na = STOPS.find((s) => s.key === 'north_avenue'), mt = STOPS.find((s) => s.key === 'midtown');
  assert.ok(M.meets(0, 0, 0, 0, 5, 5, T0), 'street and street');
  assert.ok(!M.meets(0, na.x, na.z, S, na.x, na.z, T0), 'the street over a station cannot paint into it');
  assert.ok(!M.meets(S, na.x, na.z, 0, na.x, na.z, T0), 'and nobody below paints up');
  assert.ok(M.meets(S, na.x, na.z, S, na.x + 30, na.z - 80, T0), 'one station');
  assert.ok(!M.meets(S, na.x, na.z, S, mt.x, mt.z, T0), 'two stations');
  const a = TRAINS.indexOf('ns0') + 1, b = TRAINS.indexOf('ns1') + 1;
  assert.ok(M.meets(a, 0, 0, a, 9, 9, T0), 'one car');
  assert.ok(!M.meets(a, 0, 0, b, 0, 0, T0), 'two trains');
  const open = when('ns0', (w) => w.kind === 'dwell' && w.open && w.stop === 'north_avenue');
  assert.ok(M.meets(S, na.x, na.z, a, na.x, na.z, open), 'platform and the car standing open there');
  assert.ok(M.meets(a, na.x, na.z, S, na.x, na.z, open), 'both ways');
  assert.ok(!M.meets(S, mt.x, mt.z, a, na.x, na.z, open), 'not from another station');
  const shut = when('ns0', (w) => w.kind === 'dwell' && !w.open && w.stop === 'north_avenue');
  assert.ok(!M.meets(S, na.x, na.z, a, na.x, na.z, shut), 'doors shut');
  const away = when('ns0', (w) => w.kind === 'run' && w.stop === 'north_avenue' && Math.abs(w.z) > 60);
  assert.ok(!M.meets(S, na.x, na.z, a, na.x, na.z, away), 'running past the platform');
});

test('the Overspray finds a rider where its train is on the line, not where its car stands in the room', () => {
  const id = 'ns2', pc = TRAINS.indexOf(id) + 1;
  const t = when(id, (w) => w.kind === 'run' && w.gone > w.L * 0.3 && w.gone < w.L * 0.45);   // still in the first stop's frame
  const w = where(id, t), f = M.dock(w.net, w.stop, w.dir), real = mapPos(w);
  assert.ok(Math.hypot(real.x - f.x, real.z - f.z) > 150, 'the car stands at the platform it left; the train is far down the line');
  const Z = { x: f.x, z: f.z, r: 60, dps: 5 };   // a circle round the platform only
  const T = M.trueXZ(pc, f.x, f.z, t);
  assert.ok(R.sprayAt(Z, f.x, f.z) === 0 && R.sprayAt(Z, T.x, T.z) > 0, 'the room is dry, the train is in the Overspray: it counts');
  assert.deepEqual(M.trueXZ(M.STATION, 10, 20, t), { x: 10, z: 20 }, 'in a station: where it stands (stations are at their true x/z)');
  const last = { x: 0, z: 0, r: 0, dps: 14 };   // the last close: everywhere, below too
  for (const p of [0, M.STATION, pc]) { const q = M.trueXZ(p, 500, 500, t); assert.ok(R.sprayAt(last, q.x, q.z) > 0, `nobody waits it out below (pc ${p})`); }
});

test('exits: wet stations are told, and every street door puts you outside its own prompt', () => {
  const na = STOPS.find((s) => s.key === 'north_avenue');
  assert.ok(M.wet({ x: na.x + 500, z: na.z, r: 300, dps: 2 }, 'north_avenue'));
  assert.ok(!M.wet({ x: na.x + 100, z: na.z, r: 300, dps: 2 }, 'north_avenue'));
  for (const s of STOPS) for (const d of s.doors) {
    const e = M.exit({ key: s.key, gx: d.x, gz: d.z });
    assert.equal(e.key, s.key);
    const ax = Math.sin(d.yaw), az = -Math.cos(d.yaw), dx = e.x - d.x, dz = e.z - d.z;
    assert.ok(Math.hypot(dx, dz) > 2.4, `${s.key}: outside the door's 2.4 m prompt`);
    assert.ok(dx * ax + dz * az > 2.6, `${s.key}: on the street side`);
  }
});

test('a bot trip: platform, train, platform, street door, from every station both ways, within the limits', () => {
  let n = 0, rides = 0;
  const ON = STOPS.filter((s) => s.key !== 'airport');   // a round is on the map: no jacket goes down at the Airport
  for (const s of ON) for (let k = 0; k < 12; k++) {
    let seed = k * 7919 + 13;
    const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const goal = STOPS[(STOPS.indexOf(s) + 1 + k) % STOPS.length], t0 = T0 + k * 61.3;
    const u = M.enter(s.key, goal.x, goal.z, t0, r), seen = new Set(), o = {};
    let t = t0, e = null;
    for (; t < t0 + 900 && !e; t += 0.25) {
      e = M.tripStep(u, t, 0.25, r);
      seen.add(u.ph);
      if (!e) {
        M.place(u, t, o);
        assert.ok(Number.isFinite(o.x) && Math.abs(o.y - M.Y0) < 10, 'a place below');
        if (u.ph === 'car' && !u.path) assert.ok(Math.abs(u.lx) <= 1.21 && Math.abs(u.lz) < M.HALF, 'in the car');
        if (u.ph === 'car') assert.notEqual(M.ahead(u.tr, t), 'airport', `${s.key} #${k}: never toward the Airport`);
      }
    }
    assert.ok(e, `${s.key} #${k}: came up (${[...seen]}) after ${t - t0} s`);
    assert.ok(t - t0 < 200 + 480 + 60, 'within the limits');
    assert.ok(STOPS.find((q) => q.key === e.key).doors.length, 'at a station with doors');
    if (seen.has('car')) { rides++; assert.ok(seen.has('off'), 'got off on a platform'); }
    if (e.key !== s.key) n++;
  }
  assert.ok(rides >= ON.length * 12 * 0.9, `most trips ride (${rides})`);
  assert.ok(n >= ON.length * 12 * 0.8, `most come up somewhere else (${n})`);
});

test('a trip handed over (a state, a new keeper) goes on from its pc and x/z', () => {
  const r = () => 0.4, u = M.enter('civic_center', 900, 1700, T0, r), J = {};
  M.place(u, T0, J);
  J.u = null;
  assert.ok(M.sync(J, T0) && J.u.ph === 'plat' && J.u.key === 'civic_center');
  const o = M.place(J.u, T0, {});
  assert.ok(Math.hypot(o.x - J.x, o.z - J.z) < 0.6, 'the same place on the platform');
  const id = 'ns4', pc = TRAINS.indexOf(id) + 1, t = when(id, (w) => w.kind === 'run');
  const K = { pc, x: 0, z: 0 }, f = M.dock(where(id, t).net, where(id, t).stop, where(id, t).dir);
  K.x = f.x; K.z = f.z;
  assert.ok(M.sync(K, t) && K.u.ph === 'car' && K.u.tr === id);
  K.pc = 0;
  assert.equal(M.sync(K, t), false, 'back on the street: no trip');
});

test('an old trip of this page in another station is not taken for the one the state tells', () => {
  const r = () => 0.4, J = {};
  J.u = M.enter('civic_center', 900, 1700, T0, r);
  M.place(M.enter('midtown', 900, 1700, T0, r), T0, J);   // the state: it is in Midtown now
  assert.ok(M.sync(J, T0) && J.u.key === 'midtown');
});

test('in the Overspray a bot below goes up, or gets off at the next stop', () => {
  const r = () => 0.4, u = M.enter('north_avenue', 0, 0, T0, r);
  assert.equal(M.tripStep(u, T0 + 1, 0.5, r, true)?.key, 'north_avenue', 'from the platform: up at once');
  const id = 'ns3', t = when(id, (w) => w.kind === 'run'), w = where(id, t);
  const c = { ph: 'car', key: w.stop, net: w.net, dir: w.dir, s: 1, lx: 0, lz: 0, tr: id, at: w.stop, n: 5, T: t, path: null, then: null, gx: 0, gz: 0 };
  let e = null, k = t;
  for (; k < t + 200 && !e; k += 0.5) e = M.tripStep(c, k, 0.5, r, true);
  assert.ok(e && k - t < 150, `off at the next stop and up (${k - t} s)`);
});

test('a platform bot slides with the station while my car pulls out, as marta.js draws people', () => {
  const p = M.view(M.STATION, 100, 200, T0, 'ns0', { x: 3, z: -40 });
  assert.equal(p.x, 103); assert.equal(p.z, 160);
});

test('pc travels in the state', () => {
  const W = B.makeRound(5, 1, 0, 1);
  W.vehicles = Array.from({ length: R.VEHICLES }, () => ({ x: 0, z: 0, yaw: 0, driver: 0 }));
  W.jackets[3].pc = M.STATION; W.jackets[4].pc = 12; W.jackets[4].held = 3;
  const n = R.pack(W, 0);
  assert.ok(R.check(n));
  const C = B.makeRound(5, 1, 0, 1);
  R.unpack(n, C);
  assert.equal(C.jackets[3].pc, M.STATION); assert.equal(C.jackets[4].pc, 12); assert.equal(C.jackets[4].held, 3); assert.equal(C.jackets[5].pc, 0);
});

test('abstract bots take MARTA now and then, ride, and are all back up or out when the round ends', () => {
  let trips = 0, below = 0, maxBelow = 0;
  for (let s = 1; s <= 12; s++) {
    const W = B.makeRound(s * 977, 1, s % 9, 0), since = new Map();
    W.phase = 2;
    W.now = T0 + s * 1000;
    while (W.phase !== 3 && W.t < 900) {
      W.t += 0.5; W.now += 0.5;
      B.abstractStep(W, 0.5);
      W.jackets.forEach((J, i) => {
        if (J.pc && J.life === 0) { if (!since.has(i)) { since.set(i, W.t); trips++; } maxBelow = Math.max(maxBelow, W.t - since.get(i)); } else since.delete(i);
        if (J.pc && J.life === 0) assert.ok(Number.isFinite(J.x) && Number.isFinite(J.z));
      });
    }
    assert.equal(W.phase, 3, `seed ${s} ends`);
    below += W.jackets.filter((J) => J.pc && J.life === 0).length;
  }
  assert.ok(trips >= 6, `bots ride (${trips} trips in 12 rounds)`);
  assert.ok(maxBelow < 200 + 480 + 60, `none stays below for good (longest ${maxBelow} s)`);
  assert.ok(below <= 2, `few are below when a round ends (${below})`);
});

test('the docks match the interior (src/interiors/marta.js docksOf): a platform on each side it has', () => {
  for (const net of ['ns', 'ew']) for (const key of Object.keys(FRAMES[net])) for (const dir of [1, -1]) {
    const f = M.dock(net, key, dir), g = FRAMES[net][key];
    assert.ok(f.sides.length >= 1 && f.sides.length <= 2);
    assert.ok(Math.abs(Math.hypot(f.x - g.x, f.z - g.z) - g.h) < 1e-6);
    assert.equal(f.y, g.y);
  }
  assert.ok(DOORS.length > 15);
});
