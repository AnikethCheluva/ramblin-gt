// The downtown region: its pack, and the heights of its viaducts (src/regions/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { unpackTerrain, unpackWorld } from '../src/core/data.js';
import { makeTerrain } from '../src/core/terrain.js';
import { FILE, BYTES, RECT } from '../src/regions/downtown.data.js';
import { viaducts } from '../src/regions/viaducts.js';

const file = (n) => readFileSync(new URL('../' + n, import.meta.url));

test('the downtown pack is the one its name file says, and holds every record of downtown.json', () => {
  const b = file(FILE), plain = (o) => JSON.stringify(o, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));
  assert.equal(b.length, BYTES);
  const w = unpackWorld(gunzipSync(b)), want = JSON.parse(file('data/downtown.json'));
  assert.deepEqual(w.core, RECT);
  assert.ok(plain(w) === plain(want));
});

test('viaducts meet at one height, stand over the gulch and are no steeper than streets', async () => {
  const t = JSON.parse(file('data/world.json')).terrain, T = makeTerrain(t, unpackTerrain(gunzipSync(file('data/terrain.v2.bin.gz')), t.nx));
  const roads = JSON.parse(file('data/downtown.json')).roads.map((r) => ({ id: r.id, kind: r.k, name: r.n || '', bridge: !!r.br, tunnel: !!r.tn, width: r.w / 10, pts: r.p.map((v) => v / 10) }));
  const out = await viaducts(roads, T.heightAt), at = new Map();
  for (const { road, line, hs } of out) for (let i = 0; i < hs.length; i++) {
    assert.ok(hs[i] > T.heightAt(line[i * 2], line[i * 2 + 1]) - 0.01, `${road.id} under the ground`);
    const k = `${line[i * 2].toFixed(1)},${line[i * 2 + 1].toFixed(1)}`;
    if (at.has(k)) assert.ok(Math.abs(at.get(k) - hs[i]) < 0.02, `${road.id} steps at ${k}`);
    at.set(k, hs[i]);
    if (i && /ary$/.test(road.kind)) assert.ok(Math.abs(hs[i] - hs[i - 1]) / Math.hypot(line[i * 2] - line[i * 2 - 2], line[i * 2 + 1] - line[i * 2 - 1]) < 0.105, `${road.id} too steep`);
  }
  const top = (name) => Math.max(...out.filter((v) => v.road.name.startsWith(name)).flatMap((v) => v.hs.map((h, i) => h - T.heightAt(v.line[i * 2], v.line[i * 2 + 1]))));
  for (const name of ['Martin Luther King', 'Ted Turner', 'Mitchell', 'Centennial Olympic Park']) assert.ok(top(name) > 3, `${name}: ${top(name)}`);
});
