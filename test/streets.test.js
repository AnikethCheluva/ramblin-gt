// Street traffic rules (src/modules/npcs.js) and the baked turn codes they read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { laneFor, leftGives, mayGo } from '../src/modules/npcs.js';
import { oneLine, pavingQuads } from '../src/modules/ground.js';

test('a car takes the nearest lane its turn code allows', () => {
  const c = ['l', '-', 'rt'];   // from the left; k counts from the kerb
  assert.equal(laneFor(c, 'l', 0, 3), 2);
  assert.equal(laneFor(c, 't', 2, 3), 1);
  assert.equal(laneFor(c, 't', 0, 3), 0);
  assert.equal(laneFor(c, 'r', 2, 3), 0);
  assert.equal(laneFor([''], 'l', 0, 2), 1);   // no codes
  assert.equal(laneFor([''], 'r', 1, 2), 0);
  assert.equal(laneFor([''], 't', 5, 2), 1);   // a narrower street
});

test('cars at a stop line wait, then go in order or in a gap', () => {
  const all = { stop: 2, wait: 2, arr: 10 }, minor = { stop: 1, wait: 2, arr: 10 }, quiet = { wait: -1, arr: 0 };
  assert.equal(mayGo({ ...all, wait: 1 }, []), false);
  assert.equal(mayGo(all, [quiet]), true);
  assert.equal(mayGo(all, [{ wait: 3, arr: 9 }]), false);
  assert.equal(mayGo(all, [{ wait: 1, arr: 11 }]), true);
  assert.equal(mayGo(minor, [{ ...quiet, coming: true }]), false);
  assert.equal(mayGo(minor, [{ ...quiet, inBox: true }]), false);
  assert.equal(mayGo({ ...minor, wait: 10.1 }, [{ ...quiet, coming: true }]), true);
});

test('traffic meets no two stop lines within 15 m on one street', () => {
  const line = (z, o = {}) => ({ x: 0, z, tx: 0, tz: 1, l: 0, r: 4, nx: 0, nz: z + 8, signal: false, stop: 1, ...o });   // traffic runs towards +z
  const left = (list, same = () => false) => oneLine(list, same).map((a) => a.z);
  assert.deepEqual(left([line(14), line(0), line(40)]), [0, 40]);   // the one it meets first stays
  assert.deepEqual(left([line(0), line(10), line(20)]), [0, 20]);   // a dropped line drops no other
  assert.deepEqual(left([line(0), line(10, { signal: true, stop: 0 })]), [10]);   // a sign gives way to a signal
  assert.deepEqual(left([line(0, { signal: true }), line(30, { signal: true })], () => true), [0]);   // one divided junction
  assert.deepEqual(left([line(0, { signal: true, fork: true }), line(20, { signal: true })], () => true), [20]);   // not where a ramp only leaves
  assert.deepEqual(left([line(0), line(10, { tz: -1 }), line(10, { x: 8 })]), [0, 10, 10]);   // the other way, and the next street
  assert.deepEqual(left([line(0), line(0)]), [0]);
});

test('every way has as many turn codes as lanes that way', () => {
  for (const r of JSON.parse(readFileSync(new URL('../data/world.json', import.meta.url))).roads) {
    const n = r.ln || 0, back = r.ow ? 0 : r.tw ? (n - 1) >> 1 : r.lb || n >> 1, fwd = r.tw ? (n - 1) >> 1 : n - back;
    for (const [code, m] of [[r.tl, fwd], [r.tb, back]]) {
      if (!code || !m) continue;
      const k = code.split('|').length;
      assert.ok(k === m || (r.tw && k === m + 1), `${r.id} ${code} on ${m} lanes`);
    }
  }
});

test('people stand on landmark paving and kerbs, not on benches or water', () => {
  const flat = (x, y, z, w, d) => [x, y, z, x, y, z + d, x + w, y, z + d, x, y, z, x + w, y, z + d, x + w, y, z];   // up-facing rectangle
  const quads = (pos, blue) => pavingQuads([{ updateMatrixWorld() {}, traverseVisible(f) {
    f({ isMesh: true, material: {}, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
      geometry: { index: null, attributes: { position: { array: new Float32Array(pos), itemSize: 3 }, color: { getX: () => 0.1, getZ: () => (blue ? 0.6 : 0.1) } } } });
  } }], () => 0, [-50, -50, 50, 50]).length / 12;
  assert.equal(quads(flat(0, 0.15, 0, 4, 4)), 1);   // a slab: its two triangles make one quad
  assert.equal(quads([...flat(0, 0.15, 0, 0.4, 4), ...flat(0.4, 0.15, 0, 0.4, 4), ...flat(0.8, 0.15, 0, 0.4, 4)]), 3);   // laid in strips
  assert.equal(quads(flat(0, 0.15, 0, 0.3, 9)), 1);   // a kerb
  assert.equal(quads(flat(0, 0.3, 0, 0.3, 9)), 0);   // a low wall
  assert.equal(quads([...flat(0, 0.15, 0, 4, 4), 4, 0.15, 0, 4, 0.15, 4, 9, 1.4, 4, 4, 0.15, 0, 9, 1.4, 4, 9, 1.4, 0]), 2);   // a plaza that the ground falls away from
  assert.equal(quads(flat(0, 0.45, 0, 2, 2)), 0);   // a bench
  assert.equal(quads(flat(0, 0.15, 0, 4, -4)), 0);   // faces down
  assert.equal(quads(flat(0, 0.02, 0, 4, 4)), 0);   // paint
  assert.equal(quads(flat(0, 0.15, 0, 4, 4), true), 0);   // water
});

test('of two cars that turn left from opposite sides one waits short of the corner', () => {
  assert.ok(leftGives(20, 10, 15, 10, 5, false) && !leftGives(15, 10, 20, 10, 5, true));   // the farther one
  assert.ok(leftGives(15, 10, 15, 10, 5, false) && !leftGives(15, 10, 15, 10, 5, true));   // as near: one of them
  assert.ok(leftGives(20, 10, 8, 10, 0, false) && !leftGives(20, 10, 15, 10, 0, false));   // stands in the junction; stands at its light
  assert.ok(!leftGives(9, 10, 5, 10, 5, false));   // in it already
});
