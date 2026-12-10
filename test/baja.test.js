// The Baja course (src/modules/baja_run.js): the shape of the lap, its slopes and what stands near it. Run: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../src/modules/baja_run.js';

const deg = (a) => (a * 180) / Math.PI, o = {}, p = {};
const lap = (fn, ds = 0.5, ts = [-3, -2, -1, 0, 1, 2, 3]) => { for (let s = 0; s < K.LEN; s += ds) for (const t of ts) { K.at(s, t, o); fn(s, t, o); } };
const gap = (a, b) => Math.abs(a - b - K.LEN * Math.round((a - b) / K.LEN));

test('the lap closes and at() and near() agree', () => {
  assert.ok(K.LEN > 405 && K.LEN < 430, `lap ${K.LEN}`);
  K.at(0, 0, o); K.at(K.LEN, 0, p);
  assert.ok(Math.hypot(o.x - p.x, o.z - p.z) < 1e-6);
  lap((s, t, { x, z }) => { const q = K.near(x, z); assert.ok(gap(q.s, s) < 0.01 && Math.abs(q.t - t) < 0.01, `s ${s} t ${t} -> ${q.s} ${q.t}`); });
});
test('every height is finite, the track is inside the dirt and the same each time', () => {
  lap((s, t, { x, z }) => { const h = K.relief(x, z) + K.bumps(K.near(x, z)); assert.ok(Number.isFinite(h) && h > 0 && h < 2.7, `s ${s} t ${t}: ${h}`); assert.equal(h, K.relief(x, z) + K.bumps(K.near(x, z))); assert.ok(K.inside(x, z) > 1.6); });
});
test('no slope over 30 degrees along the line, obstacles are as high as planned', () => {
  for (const t of [-2, 0, 2]) for (let s = 0; s < K.LEN; s += 0.25) {
    K.at(s, t, o); K.at(s + 0.5, t, p);
    const a = deg(Math.atan(Math.abs(K.relief(p.x, p.z) - K.relief(o.x, o.z)) / 0.5));
    assert.ok(a < 30, `s ${s} t ${t}: ${a.toFixed(0)} degrees`);
  }
  const top = ([a, b], t = 0) => { let m = 0; for (let s = a; s < b; s += 0.1) { K.at(s, t, o); m = Math.max(m, K.relief(o.x, o.z)); } return m - K.T0; };
  for (const [f, h] of [[K.F.rollers, 0.45], [K.F.table, 1.1], [K.F.hill, 2]]) assert.ok(Math.abs(top(f) - h) < 0.03, `${f}: ${top(f)}`);
  K.at(240, 0.5, o); assert.ok(Math.abs(K.depth(o.x, o.z) - 0.3) < 0.02);   // the mud
  K.at(168, 0, o); assert.ok(Math.abs(K.depth(o.x, o.z) - 0.15) < 0.02);    // the water
});
test('walls, sheds and light poles keep clear of the track', () => {
  const pts = [[-739, -1305, 4.5], [-739, -1345, 4.5], [-739, -1385, 3.4], [-772, -1397, 4.5], [-822, -1397, 4.5],   // poles
    [-744.1, -1377.4, 3.4], [-836, -1401, 3.4], [-705.5, -1328.8, 3.4], [-729, -1425.7, 3.4], [-727.7, -1291.3, 8]];   // building corner, shed, east shed, flats, bus shelter
  for (const [x, z, d] of pts) assert.ok(K.near(x, z).d >= d, `${x},${z}: ${K.near(x, z).d.toFixed(1)}`);
});
test('gates are in order, none on an obstacle, and the surfaces are where they belong', () => {
  K.GATES.forEach((g, i) => { if (i) assert.ok(g - K.GATES[i - 1] > 15 && g - K.GATES[i - 1] < 45);
    for (const k of ['rollers', 'table', 'hill', 'mud', 'water', 'logs', 'rocks']) assert.ok(g < K.F[k][0] || g > K.F[k][1], `gate ${g} in ${k}`); });
  assert.equal(K.GATES.at(-1), K.LEN);
  const on = (s, t) => { K.at(s, t, o); return K.surface(o.x, o.z); }, { SURF } = K;
  assert.equal(on(240, 0), SURF.mud); assert.equal(on(240, -2.2), SURF.firm); assert.equal(on(168, 0), SURF.water); assert.equal(on(262, 0), SURF.logs);
  assert.equal(on(281, 0), SURF.rocks); assert.equal(on(281, 2), SURF.dirt); assert.equal(on(200, 2), SURF.bank); assert.equal(on(120, 0), SURF.dirt); assert.equal(on(120, 4), SURF.loose);
  assert.equal(K.surface(-760, -1300), null);   // the start pin stands on asphalt
});
