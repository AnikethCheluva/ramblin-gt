// The downtown region: its pack, and the heights of its decks (src/regions/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { unpackTerrain, unpackWorld } from '../src/core/data.js';
import { makeTerrain } from '../src/core/terrain.js';
import { FILE, BYTES, RECT } from '../src/regions/downtown.data.js';
import { makeDecks } from '../src/regions/decks.js';

const file = (n) => readFileSync(new URL('../' + n, import.meta.url));

test('the downtown pack is the one its name file says, and holds every record of downtown.json', () => {
  const b = file(FILE), plain = (o) => JSON.stringify(o, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));
  assert.equal(b.length, BYTES);
  const w = unpackWorld(gunzipSync(b)), want = JSON.parse(file('data/downtown.json'));
  assert.deepEqual(w.core, RECT);
  assert.ok(plain(w) === plain(want));
});

test('the decks meet the streets without a step and stand at the surveyed heights', () => {
  const t = JSON.parse(file('data/world.json')).terrain, T = makeTerrain(t, unpackTerrain(gunzipSync(file('data/terrain.v2.bin.gz')), t.nx));
  const w = unpackWorld(gunzipSync(file(FILE))), m = (a) => Float32Array.from(a, (v) => v / 10), D = makeDecks({ ...w.decks, rings: w.decks.rings.map(m) }, T), H = D.upper.heightAt;
  // Andrew Young International Plaza, Centennial Yards, Centennial Olympic Park Drive at State Farm Arena, Ted Turner Drive, Mitchell Street (m; lidar of 2018/19)
  for (const [x, z, y, name] of [[-120, 1900, 38, 'International Plaza'], [60, 2150, 42, 'Centennial Yards'], [-3, 2066, 41.8, 'COP Drive'], [340, 2100, 41.7, 'Ted Turner'], [60, 2390, 39, 'Mitchell']]) {
    assert.ok(D.on(x, z) && Math.abs(H(x, z) - y) < 1, `${name}: ${H(x, z)}`);
    assert.ok(H(x, z) - D.low(x, z) > 3, `${name} has nothing under it`);
  }
  // the lid at Courtland St ends in a straight edge: its notch is closed at the deck's height, the corner outside is gone
  assert.ok(D.on(1186, 1103) && Math.abs(H(1186, 1103) - H(1190, 1110)) < 1.5 && !D.on(1174, 1104));
  // along every street that runs on to a deck: no step over 0.6 m (the ribbon lays 3 m of slope over it); West Peachtree goes on over a
  // bridge of its own, and at RECT's edge the campus' bridge or the end of the world takes over
  const steps = [];
  for (const r of w.roads) {
    if (r.lo || r.tn || !/primary|secondary|tertiary|residential|unclassified/.test(r.k) || /_link/.test(r.k)) continue;
    const p = m(r.p);
    for (let i = 0; i + 3 < p.length; i += 2) {
      const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), n = Math.ceil(L);
      for (let k = 0; k < n; k++) {
        const at = (f) => [p[i] + (p[i + 2] - p[i]) * f, p[i + 1] + (p[i + 3] - p[i + 1]) * f], a = at(k / n), b = at((k + 1) / n);
        if (D.on(...a) !== D.on(...b) && Math.abs(H(...a) - H(...b)) > 0.6 && a[0] < 1395 && a[1] < 2635 && r.n !== 'West Peachtree Street Northwest') steps.push(`${r.id} ${r.n || ''} at ${a.map(Math.round)}: ${(H(...b) - H(...a)).toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(steps, []);
});
