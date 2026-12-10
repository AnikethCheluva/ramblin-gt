// The packed data files unpack to exactly the baked world.json and terrain.bin.gz (python3 tools/bake.py pack).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { unpackTerrain, unpackWorld } from '../src/core/data.js';

const file = (n) => readFileSync(new URL('../data/' + n, import.meta.url));
const world = JSON.parse(file('world.json'));

test('world.v2.bin.gz holds every record of world.json', () => {
  // Views to plain arrays; comparing the text also compares the order of the keys.
  const plain = (o) => JSON.stringify(o, (k, v) => (ArrayBuffer.isView(v) ? [...v] : v));
  const w = unpackWorld(gunzipSync(file('world.v2.bin.gz')));
  for (const k in world) if (Array.isArray(world[k])) world[k].forEach((r, i) => assert.equal(plain(w[k][i]), plain(r), `${k}[${i}]`));
  assert.ok(plain(w) === plain(world));
});

test('terrain.v2.bin.gz holds every height of terrain.bin.gz', () => {
  const { nx, nz } = world.terrain, H = unpackTerrain(gunzipSync(file('terrain.v2.bin.gz')), nx);
  const old = gunzipSync(file('terrain.bin.gz')), want = new Float32Array(nx * nz);   // Int16 decimetres, each less its left neighbour
  for (let k = 0, v = 0; k < want.length; k++) { v = (k % nx ? v : 0) + old.readInt16LE(k * 2); want[k] = v * 0.1; }
  assert.equal(H.length, want.length);
  assert.equal(H.findIndex((h, k) => !Object.is(h, want[k])), -1);
});

test('the manifest lists the packed files and their sizes', () => {
  const { files } = JSON.parse(file('manifest.v2.json'));
  assert.deepEqual(files, ['world.v2.bin.gz', 'terrain.v2.bin.gz'].map((name) => ({ name, bytes: file(name).length })));
});
