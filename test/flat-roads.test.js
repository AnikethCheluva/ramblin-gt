// A carriageway's rows are laid flat across (level.js flat) and the ground goes down under them (under).
import test from 'node:test';
import assert from 'node:assert/strict';
import { flat, under } from '../src/regions/level.js';

const prof = [-4, -2, 0, 2, 4].map((u) => [u, 0]);
// rows along x at z = 0, every 3 m; across: y(u) for the profile's offsets
const road = (ys) => ys.map((y, k) => ({ inside: true, v: prof.map(([u], q) => [k * 3, y[q], u]) }));
const S = (n) => Array.from({ length: n }, (_, k) => ({ s: k * 3 }));

test('a row folded over a bank lies on the line through the rest of it', () => {
  const rows = road(Array(5).fill([10, 10.02, 10.04, 10.06, 10.6]));
  flat(rows, S(5), prof, [], null, 0.03);
  for (const R of rows) {
    const y = R.v.map((p) => p[1]);
    for (let q = 1; q < 5; q++) assert.ok(Math.abs(y[q] - y[q - 1] - 0.02) < 1e-6, `one plane across: ${y}`);
  }
});

test('a street keeps its drape beside another carriageway, and is laid flat away from one', () => {
  const ys = Array(5).fill([10, 10.02, 10.04, 10.02, 10]);   // a 4 cm crown, not a fold
  const near = road(ys), far = road(ys);
  flat(near, S(5), prof, [], () => 0, 0.03);
  flat(far, S(5), prof, [], () => 12, 0.03);
  assert.deepEqual(near[2].v.map((p) => +p[1].toFixed(3)), [10, 10.02, 10.04, 10.02, 10]);
  const y = far[2].v.map((p) => p[1]);
  assert.ok(Math.max(...y) - Math.min(...y) < 0.13 && Math.abs(y[0] - 2 * y[2] + y[4]) < 1e-6, `straight across: ${y}`);
});

test('a deck row is left alone, and the ground goes under a laid row', () => {
  const rows = road(Array(3).fill([10, 10, 10, 10, 10]));
  const laid = flat(rows, S(3), prof, [false, true, false], null, 0.03);
  assert.equal(laid[1], null);
  const T = { H: new Float32Array(25).fill(10.5), nx: 5, x0: -5, z0: -10, dx: 5 };
  const box = under(T, [[laid.map((v) => v || rows[0].v), 0.05]]);
  assert.ok(box);
  assert.ok(T.H.some((h) => h < 9.97) && T.H.every((h) => h <= 10.5), 'lowered, never raised');
  assert.equal(under(T, [[laid.map((v) => v || rows[0].v), 0.05]]), null, 'nothing left to move');
});
