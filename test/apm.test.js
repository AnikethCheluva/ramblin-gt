// The train to the gates: whole headways, real run times, no jumps, doors only at platforms, even spacing, a sign that agrees.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HEADWAY, LOOP, LAP, WAIT, VMAX, ACC, DWELL, TRAINS, STOPS, where, next, run } from '../src/airport/apm.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`);

test('the lap is a whole number of headways and of a day', () => {
  near(LAP, LOOP, 1e-9, 'lap');
  assert.equal(LOOP % (2 * HEADWAY), 0); assert.equal(86400 % LOOP, 0);
  assert.ok(WAIT > 5, `wait ${WAIT}`);
  assert.equal(TRAINS.length, 12);
});

test('hops take the times of the plan', () => {
  for (const [L, s] of [[138, 23.5], [298, 34.8], [306, 35.3], [304, 35.2], [307, 35.4], [265, 32.6], [522, 49.5]]) near(run(L), s, 0.5, `${L} m`);
  // doors shut at Domestic (outbound) -> doors open at A, and at F
  const w = {}, t0 = (() => { for (let t = 0; t < LOOP; t += 0.05) { where('apm0', t, w); if (w.stop === 'domestic' && w.dir === 1 && w.kind === 'dwell' && w.left < 0.05) return t + w.left; } })();
  const opens = (stop) => { for (let t = t0; t < t0 + LOOP; t += 0.05) { where('apm0', t, w); if (w.stop === stop && w.kind === 'dwell' && w.dir === 1) return t - t0 - 0.05; } };
  near(opens('a'), 86.3, 0.5, 'Domestic to A');
  near(opens('f'), 414.3, 1, 'Domestic to F');
});

test('a train moves without jumps; doors open only standing at a platform', () => {
  const a = {}, b = {};
  for (const id of TRAINS.slice(0, 2)) for (let t = 0; t < LOOP; t += 0.1) {
    where(id, t, a); where(id, t + 0.1, b);
    if (a.stop === b.stop && a.dir === b.dir) near(b.z - a.z, 0, VMAX * 0.1 + 0.05, `${id} z at ${t}`);
    else if (a.stop !== b.stop) near(Math.abs(a.z) + Math.abs(b.z), a.L, 3, `${id} shift at ${t}`);
    else assert.equal(a.kind, 'wait');
    if (a.door > 0) { assert.equal(a.kind, 'dwell'); assert.equal(a.z, 0); }
    assert.ok(Math.abs(b.v - a.v) <= ACC * 0.1 + 1e-6, `${id} speed at ${t}`);
  }
});

test('trains on a track keep a headway apart (2 hours, 1 s steps)', () => {
  const seen = new Map(), w = {};
  for (let t = 0; t < 7200; t++) for (const id of TRAINS) {
    where(id, t, w);
    if (w.kind !== 'dwell' || w.left <= DWELL - 1) continue;          // the second a train stops
    const k = w.stop + w.dir, l = seen.get(k);
    if (l !== undefined && l !== t) assert.ok(t - l >= HEADWAY - 1, `${k} ${t - l}`);
    seen.set(k, t);
  }
});

test('the sign agrees with the trains, never over a headway, the same everywhere', () => {
  for (const { key } of STOPS) for (const dir of [1, -1]) for (let t = 3; t < LOOP; t += 7) {
    const a = next(key, dir, t), w = where(a.id, t + a.in + 0.01);
    assert.ok(a.in >= 0 && a.in <= HEADWAY, `${key} ${dir} ${a.in}`);
    assert.equal(w.stop, key); assert.equal(w.kind, 'dwell'); assert.equal(w.dir, dir);
    assert.deepEqual(next(key, dir, t), a);
  }
});
