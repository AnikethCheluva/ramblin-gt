// The GT Police traffic stop: limits, when it starts, when it ends, and the way to the kerb on the real streets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { drag, pull } from '../src/core/motion.js';
import { createNotice, inBox, limitOf, mayGoOn, mayStop, onWay, place, project, pullOver, roadIndex, wayAhead } from '../src/core/patrol.js';

const raw = JSON.parse(readFileSync(new URL('../data/world.json', import.meta.url)));
// Ferst Drive has its cycle track on the right, as in the game.
const roads = raw.roads.map((r) => ({ id: r.id, kind: r.k, name: r.n || '', width: r.w * 0.1, mph: r.ms || 0, oneway: !!r.ow, bridge: !!r.br, tunnel: !!r.tn, closed: !!r.cl, ...(r.n === 'Ferst Drive Northwest' ? { cycle: 2, inL: 0, inR: 3.6 } : { cycle: 0, inL: 0, inR: 0 }), pts: r.p.map((v) => v * 0.1) }));
const ix = roadIndex(roads), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

test('street limits: mapped, capped, shared along a street, 25 where nothing is known', () => {
  const road = (o) => ({ kind: 'tertiary', name: 'A Street', mph: 0, ...o }), same = new Map([['tertiary|A Street', 30]]);
  assert.equal(limitOf(road({ mph: 25 }), same), 25);
  assert.equal(limitOf(road({ kind: 'secondary', mph: 55 }), same), 35);
  assert.equal(limitOf(road({}), same), 30);
  assert.equal(limitOf(road({ name: '' }), same), 25);
  for (const kind of ['motorway', 'motorway_link', 'trunk_link', 'service', 'footway']) assert.equal(limitOf(road({ kind, mph: 55 }), same), 0);
  assert.equal(limitOf(road({ tunnel: true }), same), 0);
  for (const [name, mph] of [['Ferst Drive Northwest', 25], ['Hemphill Avenue Northwest', 25], ['10th Street Northwest', 35]]) assert.ok(ix.segs.some((s) => s.r.name === name && s.mph === mph), name);
  assert.ok(ix.segs.every((s) => s.mph >= 15 && s.mph <= 35));
});

test('a car is noticed after 1.5 s at 25 over, then not for a while', () => {
  const n = createNotice(), run = (s, mph) => { let hit = false; for (let t = 0; t < s - 1e-6; t += 0.1) hit = n.tick(0.1, mph, 25) || hit; return hit; };
  assert.equal(run(1.4, 60), false);
  assert.equal(run(0.7, 20), false);
  assert.equal(run(1.4, 60), false);
  assert.equal(run(0.1, 60), true);
  n.rest(240);
  assert.equal(run(239, 90), false);
  assert.equal(run(3, 90), true);
  n.rest(0);
  assert.equal(run(30, 49), false);
  assert.equal(n.tick(9, 90, 0), false);   // no limit here
});

test('a stop needs a player who only drives, and 20 s of peace', () => {
  const fine = { play: true, inside: false, car: true, police: false, activity: false, party: false, riders: 0, air: false, on: true, since: 60 };
  assert.ok(mayStop(fine) && mayGoOn(fine));
  for (const bad of [{ play: false }, { inside: true }, { car: null }, { police: true }, { activity: true }, { party: true }, { riders: 1 }, { air: true }, { on: false }]) assert.ok(!mayStop({ ...fine, ...bad }) && !mayGoOn({ ...fine, ...bad }), JSON.stringify(bad));
  assert.ok(!mayStop({ ...fine, since: 19 }) && mayGoOn({ ...fine, since: 19 }));
});

// A copy of the driving in team_vehicles.js / wreck.js (it lives in their init), on a plane with a slope.
const CARS = {
  wreck: { wb: 2.63, vc: 14, vo: 26, acc: 2.6, pw: 21, cd: 0.0009, eb: 0.9, brake: 6, grip: 7, kLat: 14, lock: 0.62, slope: 0.7, hw: 0.86 },
  conquest: { wb: 2.44, vc: 20, vo: 67, acc: 8, pw: 120, cd: 0.00035, eb: 1.1, brake: 10, grip: 10.5, kLat: 9, lock: 0.6, slope: 0.7, hw: 0.88 },
  solar: { wb: 3, vc: 13, vo: 29, acc: 1.7, pw: 20, cd: 0.00023, eb: 0.15, brake: 6, grip: 7, kLat: 16, lock: 0.5, slope: 0.7, hw: 0.92 },
  hytech: { wb: 1.535, vc: 22, vo: 34.4, acc: 11.3, pw: 285, cd: 0.0033, eb: 1.5, brake: 16, grip: 17.7, kLat: 22, lock: 0.7, slope: 0.6, hw: 0.74 },
  lyriq: { wb: 3.09, vc: 16, vo: 52.7, acc: 6.5, pw: 110, cd: 0.00019, eb: 0.1, brake: 9, grip: 8.2, kLat: 15, lock: 0.55, slope: 0.6, regen: 3, hw: 1 },
};
function sim(C, car, { x, y, hold }, grade, dt) {
  const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }   // input.js, then the squaring in sim()
  const m = Math.max(Math.abs(x), Math.abs(y)), q = m > 1e-6 ? Math.hypot(x, y) / m : 0, thr = y * q, si = x * q;
  let fx = Math.sin(car.yaw), fz = -Math.cos(car.yaw), vf = car.vx * fx + car.vz * fz;
  const v = Math.abs(vf);
  car.steer += (si * (C.lock / (1 + v / 7.5)) - car.steer) * (1 - Math.exp(-(si ? 8 : 5) * dt));
  const wm = (C.grip * 1.25) / Math.max(v, 3), w = Math.max(-wm, Math.min(wm, (vf * Math.tan(car.steer)) / C.wb)), over = (v * Math.abs(w)) / C.grip;
  car.yaw = wrap(car.yaw + w * dt);
  let a = 0, brk = false;
  if (thr > 0.05 && vf > -0.3 && vf < C.vc * thr) a = pull(C, v, C.vc * thr);
  else if (thr < -0.05 && vf < 0.3 && vf > 5 * thr) a = -3.4 * (1 - vf / (5 * thr)) ** 0.7;
  else { if (thr * vf < 0 && Math.abs(thr) > 0.05) { a = -Math.sign(vf) * C.brake * Math.abs(thr); brk = true; } a -= Math.sign(vf) * C.eb; if (C.regen && Math.abs(thr) <= 0.05 && v > 0.2) { a -= Math.sign(vf) * C.regen; brk = true; } }
  if (hold) { a -= Math.sign(vf) * 5; brk ||= v > 0.5; }
  a -= Math.sign(vf) * drag(C, vf) + 9.8 * grade * C.slope;
  if (vf > C.vc) a -= Math.min(2, (vf - C.vc) * 1.2);
  if (v > 4 && over > 0.8) a -= Math.sign(vf) * 2.5 * (over - 0.8);
  fx = Math.sin(car.yaw); fz = -Math.cos(car.yaw); vf = car.vx * fx + car.vz * fz;
  const was = vf, vr = (car.vz * fx - car.vx * fz) * Math.exp(-(over > 1 ? C.kLat / over ** 2 : C.kLat) * dt), idle = Math.abs(thr) <= 0.05;
  vf += a * dt;
  if ((idle || brk) && (was * vf < 0 || (idle && Math.abs(vf) < 0.04))) vf = 0;
  car.vx = fx * vf - fz * vr; car.vz = fz * vf + fx * vr; car.x += car.vx * dt; car.z += car.vz * dt; car.v = vf;
}
function start(C, way, v, off) {   // car C at the start of way w, off m right of its middle
  const q = onWay(way, 0, off, {}), fx = Math.sin(q.yaw), fz = -Math.cos(q.yaw);
  return { ...C, x: q.x, y: 0, z: q.z, yaw: q.yaw, v, vx: fx * v, vz: fz * v, steer: 0 };
}
function drive(C, way, spot, v0, off0, grade, stone, dt = 1 / 60) {
  const car = start(C, way, v0, off0), out = { x: 0, y: 0, hold: false };
  let t = 0, still = 0, back = 0, wide = -99, close = 99;
  for (; t < 40 && still < 0.5; t += dt) {
    pullOver(car, way, spot, out); sim(C, car, out, grade, dt);
    back = Math.max(back, -car.v); still = Math.abs(car.v) < 0.4 ? still + dt : 0; wide = Math.max(wide, project(way, car.x, car.z)[1]);
    if (stone) close = Math.min(close, Math.hypot(car.x - stone.x, car.z - stone.z));
  }
  const [s, o] = project(way, car.x, car.z);
  return { t, off: o - spot.off, past: s - spot.s, back, wide: wide - spot.off, close };
}

test('every car comes to rest at the kerb of the real streets, up and down hill', () => {
  let runs = 0, track = 0;
  for (const name of ['Hemphill Avenue Northwest', 'Ferst Drive Northwest', '10th Street Northwest', 'Tech Parkway Northwest', 'State Street Northwest', 'North Avenue Northwest']) {
    const segs = ix.segs.filter((s) => s.r.name === name && s.L > 8 && inBox(s.ax, s.az) && !s.r.bridge);
    assert.ok(segs.length, name);
    for (const s of segs.filter((_, i) => i % Math.ceil(segs.length / 6) === 0)) for (const [key, C] of Object.entries(CARS)) for (const v0 of [12, 22.4, 30]) for (const grade of [0, -0.06, 0.06]) {
      if (v0 > C.vo * 1.2) continue;
      const way = wayAhead({ s, dir: 1, t: 1, off: 0 }), spot = place({ ...C, v: v0, off: 1.6 }, way);
      if (!spot) continue;
      const r = drive(C, way, spot, v0, 1.6, grade), tell = `${name} ${key} ${v0} m/s ${grade}: ${JSON.stringify(r)} ${JSON.stringify(spot)}`;
      runs++; if (onWay(way, spot.s, 0, {}).kerb < 2) track++;
      assert.ok(r.t < 20, tell); assert.ok(r.off < 0.5 && r.off > -2, tell); assert.ok(Math.abs(r.past) < 4, tell); assert.ok(r.back < 0.1, tell); assert.ok(r.wide < Math.max(1, 1.61 - spot.off), tell);
    }
  }
  assert.ok(runs > 600 && track > 20, `${runs} runs, ${track} beside a cycle track`);
});

test('a car parked at the kerb before the place is driven round, and one in the lane means: not now', () => {
  let runs = 0;
  for (const s of ix.segs.filter((e) => e.L > 60 && !e.r.bridge)) {
    const way = wayAhead({ s, dir: 1, t: 1, off: 0 }), C = { ...CARS.lyriq, v: 24, off: 1 }, bare = place(C, way);
    if (!bare || bare.off < 3) continue;
    const at = (d, off) => { const p = onWay(way, d, off, {}); return { free: (x, z) => Math.hypot(x - p.x, z - p.z) > 2.2, p }; };
    const parked = at(bare.s - 25, bare.off), spot = place(C, way, parked.free), tell = `${s.r.name} ${JSON.stringify(bare)} ${JSON.stringify(spot)}`;
    assert.equal(place(C, way, at(12, spot?.off0 ?? 1).free), null, tell);
    if (!spot) continue;
    const r = drive(CARS.lyriq, way, spot, 24, 1, 0, parked.p);
    runs++;
    assert.ok(r.close > 1.95, `${r.close.toFixed(2)} m ${tell}`);
  }
  assert.ok(runs > 20, `${runs} runs`);
});

test('a stop that begins in the traffic ends at the kerb with the patrol car behind, wherever that car came from', async () => {
  const pen = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} };
  const made = [], element = () => { const e = { getContext: () => pen, style: {}, setAttribute() {}, prepend() {}, appendChild: (c) => c }; made.push(e); return e; };
  globalThis.document = { createElement: element, getElementById: element };
  const glow = () => made.find((e) => e.style.cssText?.includes('transition')).style.opacity || 0;   // the blue light on the edges of the picture
  const { create } = await import('../src/modules/gtpd_patrol.js');
  const seg = ix.segs.filter((s) => s.r.name === 'Hemphill Avenue Northwest' && !s.r.bridge), dt = 1 / 30;
  const way = seg.flatMap((s) => [1, -1].map((dir) => wayAhead({ s, dir, t: 1, off: 0 }, 600))).sort((a, b) => b.L - a.L)[0];
  // where the patrol car is when the player comes: m along the way, m to the right, heading to the player's, speed
  for (const [name, ds, off, turn, v] of [['behind', -60, 2, 0, 11], ['side street', 25, 70, -1.57, 9], ['oncoming', 80, -2, Math.PI, 11], ['overtaken', 12, 2, 0, 11], ['standing on the far side', -20, -60, 1.57, 0]]) {
    const C = CARS.lyriq, car = start(C, way, 30, 1.8), said = [], panels = new Map(), cop = { on: false, cop: 1, own: false, half: 2.37, x: 0, y: 0, z: 0, yaw: 0, v, pitch: 0, roll: 0, brake: 0 };
    const avatar = { mode: 'veh:ecocar', pos: new THREE.Vector3(), camYaw: 0 }, on = {}, auto = { auto: null };
    const ctx = {
      THREE, avatar, scene: new THREE.Group(), state: 'play', world: { roads }, markers: new Map(), quality: { traffic: true, detail: 1 }, audio: {}, castShadow() {}, heightAt: () => 0,
      U: { uTime: { value: 0 }, uNight: { value: 0 } }, camera: { position: new THREE.Vector3(), aspect: 1.6 }, save: { get: () => null, set() {} }, report: (_, e) => { throw e; },
      collide: { resolve: () => 0, groundAt: () => 0, segmentHit: () => 1 }, on: (e, f) => { on[e] = f; }, input: { state: auto, held: () => false },
      ui: { toast: (s) => said.push(s), panel: (id, html) => panels.set(id, html) },
      teamVehicles: { list: [{ key: 'ecocar', h: C, hw: C.hw }], state: () => car, makeVisual: () => { const m = new THREE.Mesh(new THREE.BoxGeometry()); m.userData.animate = () => {}; return m; } },
      npcs: { traffic: { list: [cop], take: (e) => { e.own = true; }, rejoin: (e) => { e.own = false; }, seen: (x, y, z) => (x - car.x) * Math.sin(car.yaw) - (z - car.z) * Math.cos(car.yaw) > -8 } },
    };
    const m = create(ctx), seen = [], far = {};
    let t = 0, spoke = null;
    for (; t < 90 && !(seen.length > 2 && ctx.gtpd.state === 'roam'); t += dt) {
      const st = ctx.gtpd.state, [s] = project(way, car.x, car.z), q = onWay(way, s + 6 + 0.5 * car.v, 1.8, {}), a = auto.auto;
      car.vf = car.v;
      if (st !== seen[seen.length - 1]) { seen.push(st); far[st] = +t.toFixed(1); }
      if (ctx.gtpd.here && !spoke) spoke = { t, gap: Math.hypot(cop.x - car.x, cop.z - car.z), ahead: (cop.x - car.x) * Math.sin(car.yaw) - (cop.z - car.z) * Math.cos(car.yaw), v: car.v, text: panels.get('gtpd') };
      auto.auto = null;
      const steer = Math.max(-1, Math.min(1, 1.8 * wrap(Math.atan2(q.x - car.x, car.z - q.z) - car.yaw)));
      if (t > 21) sim(C, car, a ? { ...a, x: a.x ?? steer } : { x: steer, y: car.v < 30 ? 1 : 0, hold: false }, 0, dt);   // 20 s of peace after the start
      else if (t + dt > 21) { onWay(way, ds, off, cop); cop.yaw = wrap(cop.yaw + turn); cop.on = true; }
      if (a === null && st === 'roam') { car.v = Math.max(car.v, 29); car.vx = Math.sin(car.yaw) * car.v; car.vz = -Math.cos(car.yaw) * car.v; }
      if (cop.on && !cop.own) { cop.x += Math.sin(cop.yaw) * cop.v * dt; cop.z -= Math.cos(cop.yaw) * cop.v * dt; }
      m.update(dt);
      assert.equal(glow(), { roam: 0, follow: 1, pull: 1, hold: 0.5, leave: 0.5 }[ctx.gtpd.state]);
    }
    made.length = 0;
    const tell = `${name}: ${seen} ${JSON.stringify(far)} ${JSON.stringify(spoke)} ${t.toFixed(1)} s`;
    assert.deepEqual(seen, ['roam', 'follow', 'pull', 'hold', 'leave'], tell);
    assert.ok(spoke.t - far.hold < 3, tell);   // it is there when the player stands
    assert.ok(spoke.gap < 16 && spoke.ahead < -11 && Math.abs(spoke.v) < 0.1, tell);
    assert.ok(said.includes('Drive safe!') && !panels.get('gtpd') && auto.auto === null && !cop.own, tell);
  }
});

test('no stop on a junction, on a bridge or past the end of a street', () => {
  for (const s of ix.segs) for (const dir of [1, -1]) {
    const way = wayAhead({ s, dir, t: 0, off: 0 }), spot = place({ ...CARS.lyriq, v: 22, off: 0 }, way);
    if (spot) assert.ok(spot.s < way.L - 5 && !way.no.some(([a, b]) => spot.s > a && spot.s < b), s.r.name);
  }
});

test('a patrol car is not one of the SCC team cars, and both ends agree on the seats', () => {
  const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), seats = (f) => src(f).match(/SEATS = (\{[^}]*\})/)[1];
  assert.equal(seats('src/modules/multiplayer.js'), seats('server/room.js'));
  const bot = src('src/modules/autocross.js').match(/const BOT = (\{[^}]*\})/)[1], defs = src('src/modules/team_vehicles.js');
  for (const [, key, rest] of defs.matchAll(/^  \{ key: '(\w+)',(.*)/gm)) assert.equal(new RegExp(`\\b${key}:`).test(bot), !rest.includes('fleet: true'), key);   // autocross.js has a time for every SCC car
});
