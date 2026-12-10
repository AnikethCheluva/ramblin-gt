// Downtown's signal table and the streetcar's timetable (src/downtown/traffic.js, streetcar.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { unpackWorld } from '../src/core/data.js';
import { FILE, RECT } from '../src/regions/downtown.data.js';
import { SITES } from '../src/modules/signals.js';
import { signalTable } from '../src/downtown/traffic.js';
import { timetable, STOPS } from '../src/downtown/streetcar.js';

const w = unpackWorld(gunzipSync(readFileSync(new URL('../' + FILE, import.meta.url))));
const roads = w.roads.map((r) => ({ id: r.id, kind: r.k, name: r.n || '', width: r.w / 10, pts: Array.from(r.p, (v) => v / 10), tunnel: !!r.tn, lanes: r.ln || 0, oneway: !!r.ow, footway: r.fw || '', lanesBack: r.lb || 0 }));
const props = w.props.map((p) => ({ k: p.k, x: p.x / 10, z: p.z / 10 }));

test('downtown has its signals: one site per junction, with streets that lead in', async () => {
  const { rows, names } = await signalTable({ roads, props }, RECT);
  assert.ok(rows.length > 110 && rows.length < 135, `${rows.length} sites`);
  for (const [id, name, x, z, kind, , legs] of rows) {
    assert.ok(legs.some((l) => l[1] > 0), `${id} ${name}: nobody can drive in`);
    assert.ok(legs.flat().every(Number.isFinite) && legs.every((l) => l[12] < names.length), id);
    assert.ok(kind !== 's' || legs.length > 1, `${id} ${name}: ${legs.length} leg`);
    for (const o of [...SITES, ...rows]) assert.ok(o[0] === id || Math.hypot(o[2] - x, o[3] - z) > 12, `${id} on ${o[0]}`);
  }
  // Baker St runs one way to the west, Ted Turner Dr to the north: in from the east and the south alone
  const baker = rows.find((r) => /Baker St NW & Ted Turner/.test(r[1]) || /Ted Turner.*Baker/.test(r[1]));
  assert.deepEqual(baker[6].filter((l) => l[1]).map((l) => Math.round(l[0] / 90) * 90 % 360).sort((a, b) => a - b), [90, 180]);
});

test('the streetcar runs its loop on time and calls at its twelve stops', () => {
  const R = timetable();
  assert.ok(Math.abs(R.L - 4205) < 5 && R.stops.length === 12);
  for (const s of R.stops) {
    const q = STOPS.find((o) => o[0] === s.name);
    assert.ok(Math.hypot(R.X[s.i] - q[1], R.Z[s.i] - q[2]) < 1.5 && R.V[s.i] === 0, s.name);
  }
  for (let i = 0; i < R.N; i++) assert.ok(R.T[i + 1] > R.T[i] && R.V[i] <= 9.01 && (R.halt[i] || R.V[i] > 0), `sample ${i}`);
  assert.ok(R.lap > 800 && R.lap < 1100, `lap ${R.lap} s`);
});
