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
  flat(rows, S(5), prof, [], () => 12, 0.03, true);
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

test('a street moves no point more than 3 cm down or 4 cm up', () => {
  const rows = road(Array(5).fill([10, 10.02, 10.04, 10.06, 10.6]));
  flat(rows, S(5), prof, [], () => 12, 0.03);
  const y = rows[2].v.map((p) => p[1]);
  assert.ok(Math.abs(y[4] - 10.57) < 1e-6, `fold kept within the cap: ${y}`);
});

test('a deck row is left alone, and the ground goes under a row only as far as the row went down', () => {
  const rows = road(Array(3).fill([10, 10, 10, 10, 10.4]));   // folded up at one edge: laid flat, that edge 40 cm down
  const laid = flat(rows, S(3), prof, [false, true, false], () => 12, 0.03, true);
  assert.equal(laid[1], null);
  assert.ok(Math.abs(laid[0][4][3] - 0.4) < 1e-6 && laid[0][0][3] === 0, 'how far each point went down');
  const T = { H: new Float32Array(25).fill(10.5), nx: 5, x0: -5, z0: -10, dx: 5 };
  const box = under(T, [[laid.map((v) => v || laid[0]), 0.05]]);
  assert.ok(box);
  assert.ok(T.H.some((h) => h < 10.45) && T.H.every((h) => h <= 10.5 && h > 9.9), `lowered by at most 40 cm, never raised: ${T.H}`);
  const cut = road(Array(3).fill([10, 10, 10, 10, 10])), T2 = { H: new Float32Array(25).fill(12), nx: 5, x0: -5, z0: -10, dx: 5 };
  assert.equal(under(T2, [[flat(cut, S(3), prof, [], () => 12, 0.03, true), 0.05]]), null, 'a row in a cut, not moved, digs nothing');
});

test('a tile built again under a laid row may hold null where a phone dropped a finer level', () => {
  const rows = road(Array(3).fill([10, 10, 10, 10, 10.4]));
  const laid = flat(rows, S(3), prof, [], () => 12, 0.03, true);
  const geo = () => ({ computeBoundingSphere() {}, dispose() { this.gone = true; } }), old = geo();
  const T = { H: new Float32Array(25).fill(10.5), nx: 5, x0: -5, z0: -10, dx: 5, gridGeometry: geo };
  const t = { box: [-5, -10, 15, 10], level: 2, at: [0, 0, 4, 4], m: {}, geo: [null, null, old] };   // (ground.js setLevels on ctx.lean)
  assert.ok(under(T, [[laid, 0.05]], [t], [1, 2, 4], () => {}));
  assert.ok(old.gone && t.geo[2] && t.m.geometry === t.geo[2] && t.geo[2] !== old);
});
