// The MARTA timetable: the same trains for everyone, no jumps, doors only at platforms, frames that round-trip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HEADWAY, VMAX, ACC, FRAMES, LINES, TRAINS, TRACK, where, next, dist, run, out, into, mapPos, outdoor, at } from '../src/marta/time.js';
import { STOPS, DOORS } from '../src/marta/doors.js';
import { makeParts } from '../src/marta/parts.js';
import { createKit } from '../src/interiors/kit.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`);

test('laps are whole headways, colours stay with their train', () => {
  for (const n of Object.values(LINES)) { near(n.lap, n.loop, 1e-9, 'lap'); assert.equal(n.loop % (2 * HEADWAY), 0); assert.equal(86400 % n.loop, 0); assert.ok(n.wait > 5 && n.wait < 25, `wait ${n.wait}`); }
  assert.deepEqual(TRAINS, ['ns0', 'ns1', 'ns2', 'ns3', 'ns4', 'ns5', 'ns6', 'ns7', 'ns8', 'ns9', 'ew0', 'ew1', 'ew2', 'ew3']);
  for (const id of TRAINS) assert.match('veh:marta_' + id, /^veh:[a-z0-9_]{1,24}$/);
});
test('a train moves without jumps; doors open only standing at a platform', () => {
  const a = {}, b = {};
  for (const id of TRAINS) for (let t = 0; t < LINES[id.slice(0, 2)].loop; t += 0.1) {
    where(id, t, a); where(id, t + 0.1, b);
    if (a.stop === b.stop && a.dir === b.dir) near(b.z - a.z, 0, VMAX * 0.1 + 0.05, `${id} z at ${t}`);
    else if (a.stop !== b.stop) near(Math.abs(a.z) + Math.abs(b.z), a.L, 3, `${id} shift at ${t}`);
    else assert.equal(a.kind, 'wait');
    if (a.door > 0) { assert.equal(a.kind, 'dwell'); assert.equal(a.z, 0); }
    assert.ok(Math.abs(b.v - a.v) <= ACC * 0.1 + 1e-6, `${id} speed at ${t}`);
    assert.ok(a.kind !== 'run' || (b.z - a.z) * a.dir <= 1e-9 || a.stop !== b.stop, 'dir 1 runs to -z');
  }
});
test('one train at a time on a platform track, and never closer than a train and a half', () => {
  const w = TRAINS.map(() => ({}));
  for (let t = 0; t < LINES.ns.loop; t += 0.5) {
    TRAINS.forEach((id, i) => where(id, t, w[i]));
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) if (w[i].net === w[j].net && w[i].stop === w[j].stop && w[i].dir === w[j].dir) assert.ok(Math.abs(w[i].z - w[j].z) > 140, `${w[i].id} ${w[j].id} at ${t}`);
  }
});
test('the platform sign agrees with the trains, and nobody waits over two minutes', () => {
  for (const [net, n] of Object.entries(LINES)) for (const stop of n.stops) for (const dir of [1, -1]) for (let t = 3; t < n.loop; t += 7) {
    const a = next(net, stop, dir, t), w = where(a.id, t + a.in + 0.01);
    assert.ok(a.in <= HEADWAY, `${stop} ${dir} ${a.in}`);
    assert.equal(w.stop, stop); assert.equal(w.kind, 'dwell'); assert.equal(w.dir, dir); assert.equal(w.line, a.line);
    const c = next(net, stop, dir, t, 1), v = where(c.id, t + c.in + 0.01);
    assert.equal(v.stop, stop); assert.equal(v.kind, 'dwell'); assert.equal(v.dir, dir); assert.notEqual(c.id, a.id); assert.ok(c.in > a.in && c.in <= a.in + HEADWAY + 1e-6);
  }
});
test('the hidden shift keeps the place in the car and returns', () => {
  for (const [net, n] of Object.entries(LINES)) for (let i = 1; i < n.stops.length; i++) {
    const A = FRAMES[net][n.stops[i - 1]], B = FRAMES[net][n.stops[i]], p = out(A, A.h + 0.8, 0, 31.4), l = into(A, p.x, p.y, p.z);
    near(l.x, A.h + 0.8, 1e-9, 'x'); near(l.z, 31.4, 1e-9, 'z');
    const q = out(B, l.x - A.h + B.h, l.y, l.z), r = into(B, q.x, q.y, q.z); near(r.x - B.h, 0.8, 1e-9, 'car x'); near(r.z, 31.4, 1e-9, 'car z');
    assert.ok(n.legs[i - 1] / 2 - 47 > 230, 'the station is out of sight at the shift');
  }
});
test('run profile', () => { for (const L of [150, 600, 942]) { near(dist(L, run(L)), L, 1e-9, 'end'); near(dist(L, run(L) / 2), L / 2, 1e-9, 'middle'); } });
test('map position and street trains follow the real track', () => {
  for (const id of TRAINS) { let p = mapPos(where(id, 0)); for (let t = 0.5; t < LINES[id.slice(0, 2)].loop; t += 0.5) { const q = mapPos(where(id, t)); near(Math.hypot(q.x - p.x, q.z - p.z), 0, VMAX * 0.5 + 0.6, `${id} map at ${t}`); p = q; } }
  let most = 0;
  for (let t = 0; t < 480; t += 0.5) {
    const a = new Map(), b = new Map(); let n = 0;
    outdoor(t, (k, s, v, line, j) => { n++; a.set(k + j, s); assert.ok(s >= TRACK[k].s[0] - 1 && s <= TRACK[k].L + 1); });
    outdoor(t + 0.5, (k, s, v, line, j) => b.set(k + j, s));
    for (const [k, s] of a) if (b.has(k)) assert.ok(b.get(k) - s >= -1e-6 && b.get(k) - s < VMAX * 0.5 + 0.2, `${k} at ${t}`);
    most = Math.max(most, n);
  }
  assert.ok(most <= 12, `${most} trains outdoors`);
});
test('the Airport: the last Red and Gold stop, a long leg in the open, the map leaves at the south edge', () => {
  const n = LINES.ns, w = {};
  assert.equal(n.trains, 10); assert.equal(n.legs.at(-1), 1500);
  near(run(1500), 88.2, 0.1, 'the ride from Five Points');
  for (let t = 0; t < n.loop; t += 0.5) {
    const id = TRAINS[Math.floor(t) % 10]; where(id, t, w);
    if (w.stop === 'airport') { const p = mapPos(w); assert.ok(p.z > 2640, `${id} off the map at ${t}: ${p.z}`); }
  }
  const p = mapPos({ net: 'ns', kind: 'run', stop: 'five_points', next: 'airport', dir: 1, gone: 1400, L: 1500, z: -1400 });
  near(p.x, 275.7, 0.01, 'edge x'); near(p.z, 2670.6, 0.01, 'edge z');
});
test('a street train stands at Vine City with the train you can ride', () => {
  for (let t = 0; t < 480; t += 1) for (const id of ['ew0', 'ew1', 'ew2', 'ew3']) {
    const w = where(id, t); if (w.kind !== 'dwell' || w.stop !== 'vine_city' || w.end && w.dir === -1) continue;
    let hit = false; outdoor(t, (k, s, v, line) => { if (k === (w.dir === 1 ? 'wb' : 'eb') && v === 0 && line === w.line) hit = true; }); assert.ok(hit, `${id} at ${t}`);
  }
});
test('names, doors and frames agree', () => {
  assert.deepEqual(STOPS.filter((s) => s.net === 'ns').map((s) => s.key), LINES.ns.stops);
  assert.deepEqual(['five_points', ...STOPS.filter((s) => s.net === 'ew').map((s) => s.key)], LINES.ew.stops);
  assert.equal(DOORS.length, 21);
  assert.deepEqual([DOORS.at(-1).stop, LINES.ns.stops.at(-1), STOPS.at(-1).key], ['airport', 'airport', 'airport'], 'the Airport is last everywhere: no door number moved');
  for (const s of STOPS) { const f = FRAMES[s.net][s.key]; for (const d of s.doors) assert.ok(Math.hypot(d.x - f.x, d.z - f.z) < 220, `${s.key} ${d.to}`); }
});
test('signs: every text is looked up where the kit painted it', () => {
  const painted = [], old = globalThis.document, ctx = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 50 }) : k === 'fillRect' ? (x, y, w, h) => painted.push([x, y, w, h]) : k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const kit = createKit({ look: {}, collide: { addPolygon() {} } }, { key: 'signs', origin: { x: 0, y: 0, z: 0 }, rot: 0 }), p = makeParts(kit);
    for (const n of [1, 2]) {                        // the second time nothing is painted
      p.hang('Northbound', 0, 3, 0, 0, 1.9, 0.36, 5, ['Red', 'Gold'], { sub: 'To North Springs or Doraville', serif: true });
      p.hang('EXIT   10th St', 0, 3, 9, 0, 2.4, 0.45, 5); p.sign('Midtown', 0, 2, 0, 0, 2.4, 0.45, { deep: 0.1 }); p.tickets(0, 5, 0, 0); p.door({ x: 0, y: 0, z: 20, yaw: 0 }, '10th St');
      assert.equal(painted.length, 8, `round ${n}`);
    }
    const cells = [...p.atlas.cells.values()];
    painted.forEach(([x, y, w, h], i) => { const [u0, v0, u1, v1] = cells[i]; near(u0 * 1024, x, 1e-6, 'left'); near(u1 * 1024, x + w, 1e-6, 'right'); assert.ok((1 - v1) * 1024 >= y && (1 - v0) * 1024 <= y + h, 'inside its row'); });
  } finally { globalThis.document = old; }
});
