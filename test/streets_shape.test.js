// The shape of the streets (src/modules/streets.js) on small made-up junctions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { joinEnds, outline, halfAt, offAt, gradeStreets } from '../src/modules/streets.js';

const way = (id, hw, p, o = {}) => ({ r: { id, kind: 'residential', name: id, oneway: 0, ...o }, p, hw, rank: 2, link: false, kerb: true, two: !o.oneway, uc: 0, nl: 1, nr: 1, stiff: false, y: () => 0, ...(o.y !== undefined && { y: () => o.y }) });
const key = (x, z) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
const shape = (ways, R = 6) => { joinEnds(ways, key); return outline(ways, () => R); };

test('a T junction: two corners of the radius asked for, touching both kerbs, and no kerb across the mouth', () => {
  const main = way('main', 5, [-60, 0, 0, 0, 60, 0]), side = way('side', 4, [0, 0, 0, 60]), s = shape([main, side]);
  assert.equal(s.corners.length, 2);
  for (const c of s.corners) {
    assert.ok(Math.abs(c.R - 6) < 0.01);
    assert.ok(Math.abs(c.O[1] - 11) < 0.05 && Math.abs(Math.abs(c.O[0]) - 10) < 0.05, `centre ${c.O}`);   // 6 m inside both kerbs
  }
  assert.ok(s.at(0, 8) && s.at(5, 6) && !s.at(10, 11));   // the side street, the rounded corner, the block
  for (const r of s.runs) if (r.w === main && r.side > 0) assert.ok(r.b <= 50.1 || r.a >= 69.9, 'kerb in the mouth of the side street');
});

test('ways 5 m over each other do not join', () => {
  const s = shape([way('low', 4, [-50, 0, 50, 0]), way('high', 4, [0, -50, 0, 50], { y: 5 })]);
  assert.equal(s.corners.length, 0);
  assert.equal(s.runs.filter((r) => r.side).length, 4);
});

test('a narrower way widens towards the wider one it runs on into', () => {
  const a = way('a', 5, [-80, 0, 0, 0]), b = way('b', 3.5, [0, 0, 80, 0]), c = way('c', 3.5, [0, 0, 0, 60]);
  joinEnds([a, b, c], key);
  assert.ok(Math.abs(halfAt(a, a.L) - halfAt(b, 0)) < 1e-9);
  assert.equal(halfAt(b, 60), 3.5);
});

test('a street that divides: its halves start side by side, with one nose between them', () => {
  const two = way('two', 7, [-80, 0, 0, 0]), out = way('out', 3.5, [0, 0, 20, 6, 80, 7], { oneway: 1 }), into = way('in', 3.5, [80, -7, 20, -6, 0, 0], { oneway: 1 });
  const s = shape([two, out, into]);
  assert.ok(offAt(out, 0) > 3 && offAt(into, into.L) > 3);
  assert.equal(s.corners.filter((c) => c.turn > 2.4).length, 1);
});

test('a street on a slope is cut and filled to 5 per cent of cross fall at most', () => {
  const nx = 41, t = { H: new Float32Array(nx * nx), x0: -100, z0: -100, dx: 5, nx, nz: nx };
  const at = (x, z) => t.H[Math.round((z - t.z0) / 5) * nx + Math.round((x - t.x0) / 5)];
  for (let j = 0; j < nx; j++) for (let i = 0; i < nx; i++) t.H[j * nx + i] = Math.max(-1.2, Math.min(1.2, (t.z0 + j * 5) * 0.2));
  assert.ok(gradeStreets(t, at, [{ p: [-90, 0, 90, 0], hw: 5 }], [-100, -100, 100, 100], () => true) > 0);
  for (let x = -60; x <= 60; x += 5) assert.ok(Math.abs(at(x, 5) - at(x, -5)) / 10 < 0.051);
  assert.equal(at(0, 20), Math.fround(1.2));
});

test('the two halves of a divided street leave a median between them, and it is not paved over', () => {
  const one = { oneway: 1, name: 'Divided' }, out = way('out', 3.5, [-80, 3, 80, 3], one), into = way('in', 3.5, [80, -3, -80, -3], one), s = shape([out, into]);
  for (const x of [20, 80, 140]) {
    assert.ok(6 + offAt(out, x) + offAt(into, 160 - x) - halfAt(out, x) - halfAt(into, 160 - x) > 0.59, 'no room for the kerbs');
    assert.ok(Math.abs(halfAt(out, x) + offAt(out, x) - 3.5) < 1e-9);   // the kerb on the right stays
  }
  assert.ok(out.opp.has(into) && into.opp.has(out));
  assert.ok(!s.at(0, 0) && s.at(0, 1) && s.at(0, -1));
  assert.equal(s.holes.length, 0);
});

test('a median of paint is paved, with no kerb, and the lines along it stay', () => {
  const halves = (flat) => shape([way('w', 6, [-120, 0, -40, 0]), way('e', 6, [40, 0, 120, 0]), ...[1, -1].map((k) => Object.assign(way(`h${k}`, 3, [-40, 0, -25, 5, 25, 5, 40, 0].map((v) => v * k), { oneway: 1 }), { flat }))]);
  const left = (l) => l.filter((r) => r.w.r.oneway && r.side < 0);
  const kerbed = halves(false), paint = halves(true);
  assert.ok(!kerbed.at(0, 0) && kerbed.holes.length === 0 && left(kerbed.runs).length === 2);
  assert.ok(paint.at(0, 0) && paint.holes.length === 1 && paint.holes[0].paint);
  assert.ok(left(paint.runs).length === 0 && left(paint.gone).length === 2 && left(paint.gone).every((r) => r.flush));
  assert.equal(paint.holes[0].paint.length, paint.holes[0].length);
});

test('centre lines meet half way, but not where the lanes have to stay beside a kerbed cycle track', () => {
  const ends = (fixed) => { const a = way('a', 6.7, [-80, 0, 0, 0], { name: 'S' }), b = Object.assign(way('b', 6.7, [0, 0, 80, 0], { name: 'S' }), { uc: -3, nr: 2, fixed }); joinEnds([a, b], key); return [a.end[1].c, b.end[0].c]; };
  assert.ok(ends(false).every((c) => Math.abs(c) > 1));
  assert.deepEqual(ends(true), [0, 0]);
});

test('a narrow median ends before the crosswalk', () => {
  const one = { oneway: 1, name: 'Divided' }, out = way('out', 3.5, [-80, 3, 80, 3], one), into = way('in', 3.5, [80, -3, -80, -3], one);
  joinEnds([out, into], key, [[0, 8, 0, 0], [0, 0, 0, -8]]);
  const gap = (x) => 6 + offAt(out, x) + offAt(into, 160 - x) - halfAt(out, x) - halfAt(into, 160 - x);
  assert.ok(Math.abs(gap(80) + 0.1) < 1e-6 && gap(60) > 0.59);
});

test('a dead end has a kerb across it, however long its last piece', () => {
  assert.equal(shape([way('a', 4, [0, 0, 300, 0])]).runs.filter((r) => !r.side).length, 2);
});
