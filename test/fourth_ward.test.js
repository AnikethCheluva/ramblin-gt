// The fine ground of the Historic Fourth Ward Park and its skatepark: what the packed data unpacks to.
import test from 'node:test';
import assert from 'node:assert/strict';
import { unpack } from '../src/eastside/fourth_ward_tin.js';
import * as D from '../src/eastside/fourth_ward_data.js';
import { PTS, EAST, grade } from '../src/eastside/beltline.js';

const NX = 1217, area = (P, [a, b, c]) => ((P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2])) / 2;
for (const [name, box, low, high] of [['PARK', [2915, 400, 3110, 1060], -14.5, 14], ['SKATE', [3365, 1050, 3492, 1145], 5, 12]]) test(`${name}: triangles face up, levels and grid nodes lie in the park`, () => {
  const u = unpack(D[name]);
  let n = 0;
  for (const [, I] of u.T) for (let t = 0; t < I.length; t += 3, n++) assert.ok(area(u.P, I.slice(t, t + 3)) > 0, 'a triangle faces down');
  assert.ok(n > 4000 && n < 13000, `${n} triangles`);
  for (let i = 0; i < u.P.length; i += 3) {
    assert.ok(u.P[i] >= box[0] && u.P[i] <= box[2] && u.P[i + 2] >= box[1] && u.P[i + 2] <= box[3], `point ${u.P.slice(i, i + 3)}`);
    assert.ok(u.P[i + 1] >= low && u.P[i + 1] <= high, `level ${u.P[i + 1]}`);
  }
  for (const [k] of u.grid) { const x = -2400 + (k % NX) * 5, z = -2720 + ((k / NX) | 0) * 5; assert.ok(x >= box[0] && x <= box[2] && z >= box[1] && z <= box[3], `node ${x} ${z}`); }
});
test('the pond is level, the clover bowl is three metres deep', () => {
  const p = unpack(D.PARK), w = p.T.find(([k]) => k === 'water')[1], s = unpack(D.SKATE);
  assert.ok(w.every((i) => Math.abs(p.P[i * 3 + 1] + 13.35) < 0.55));
  const y = s.T.filter(([k]) => k === 'skate3').flatMap(([, I]) => I).map((i) => s.P[i * 3 + 1]);
  assert.ok(Math.min(...y) < 5.4 && Math.max(...y) < 8.7);
});
test('the trail climbs without a jump, and its grade() takes a bank off it', () => {
  for (const L of [PTS, EAST]) for (let i = 1; i < L.length; i++) assert.ok(Math.abs(L[i].y - L[i - 1].y) < 0.45, `at ${L[i].s}`);
  const T = { H: new Float32Array(1337 * 1073).fill(60), nx: 1337, x0: -2400, z0: -2720, dx: 5 }, near = (p) => T.H[Math.round((p.z - T.z0) / 5) * T.nx + Math.round((p.x - T.x0) / 5)];
  grade(T);
  for (const p of PTS) assert.ok(near(p) < p.y + 0.3, `bank over the trail at ${p.s}`);
  assert.equal(T.H[500 * T.nx + 100], 60);
});
