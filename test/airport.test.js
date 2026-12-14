// The airport area: the bake (tools/airport.py -> assets/airport/airport.bin.gz) and the ground hook it is visited by.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { makeTerrain } from '../src/core/terrain.js';

const D = JSON.parse(gunzipSync(readFileSync(new URL('../assets/airport/airport.bin.gz', import.meta.url))));
const RECT = [-5000, 12950, -500, 17450], inside = (x, z) => x >= RECT[0] && x <= RECT[2] && z >= RECT[1] && z <= RECT[3];
const ground = () => { const G = D.ground; return makeTerrain({ x0: G.x0, z0: G.z0, dx: G.dx, nx: G.nx, nz: G.nz }, Float32Array.from(G.h)); };

test('the five runways stand where the layout puts them (FAA ends, within 2 m)', () => {
  // ref, centre line z, west and east pavement ends (layout.md)
  const want = [['8L/26R', 13835, -3858, -1122], ['8R/26L', 14139, -3797, -757], ['9L/27R', 15475, -4686, -919], ['9R/27L', 15795, -4686, -1950], ['10/28', 17070, -4677, -1942]];
  assert.equal(D.runways.length, 5);
  for (const [ref, z, x0, x1] of want) {
    const r = D.runways.find((q) => q.ref === ref);
    assert.ok(r, ref);
    assert.ok(Math.abs(r.z - z) < 2 && Math.abs(r.x0 - x0) < 2 && Math.abs(r.x1 - x1) < 2, `${ref}: ${r.z} ${r.x0} ${r.x1}`);
    assert.ok(Math.abs(r.w - 45.72) < 0.01, `${ref} is 150 ft wide`);
  }
  assert.ok(Math.abs(D.runways.find((q) => q.ref === '9L/27R').t1 - -1073) < 2, '27R threshold displaced 152 m');
});

test('every ring is flat, open and counter-clockwise in the game frame; every gate is inside the airport', () => {
  const area = (r) => { let a = 0; for (let i = 0, n = r.length / 2; i < n; i++) { const j = (i + 1) % n; a += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; } return a / 2; };
  const rings = [...D.buildings.map((b) => b.r), ...D.aprons, ...D.lots];
  assert.ok(rings.length > 500);
  for (const r of rings) {
    assert.ok(r.length >= 6 && r.length % 2 === 0);
    assert.ok(!(r[0] === r[r.length - 2] && r[1] === r[r.length - 1]), 'not closed');
    assert.ok(area(r) > 0, `positive area: ${r.slice(0, 4)}`);
  }
  assert.ok(D.gates.length > 150);
  for (const [ref, x, z] of D.gates) assert.ok(inside(x, z), `gate ${ref}`);
  for (const b of D.buildings) assert.ok(b.y1 > b.y0, 'every building has a height');
});

test('terrain.away answers off the grid only, and leaves the grid as it is', () => {
  const H = Float32Array.from({ length: 16 }, (_, i) => i * 0.5), T = makeTerrain({ x0: 0, z0: 0, dx: 10, nx: 4, nz: 4 }, H);
  const pts = [[0, 0], [5, 5], [12.5, 27], [30, 30], [29.9, 0.1]], before = pts.map(([x, z]) => T.heightAt(x, z));
  assert.equal(T.away, null);
  assert.equal(T.heightAt(-500, 900), T.heightAt(0, 30), 'without it: the edge, as before');
  T.away = (x, z) => 1000 + x + z;
  assert.deepEqual(pts.map(([x, z]) => T.heightAt(x, z)), before);
  assert.equal(T.heightAt(-500, 900), 1400);
  assert.equal(T.heightAt(31, 10), 1041);
  T.away = null;
  assert.equal(T.heightAt(-500, 900), T.heightAt(0, 30));
});

test('the pads: 26.2 m at the station door, 18.9 m at the club hangar door, and the ground meets the far ring', () => {
  const T = ground();
  const [dx, dz, dy] = D.door, [hx, hz, hy] = D.club.door;
  assert.ok(Math.abs(T.heightAt(dx, dz) - 26.2) < 0.05, `station door ${T.heightAt(dx, dz)}`);
  assert.ok(Math.abs(T.heightAt(dx - 3, dz) - 26.2) < 0.05, 'and where the exit puts you');
  assert.equal(dy, 26.2);
  assert.ok(Math.abs(T.heightAt(hx, hz) - 18.9) < 0.05, `hangar door ${T.heightAt(hx, hz)}`);
  assert.ok(Math.abs(T.heightAt(hx, hz + 10) - 18.9) < 0.05, 'and the apron before it');
  assert.equal(hy, 18.9);
  for (const [x, z] of [[T.x0, T.z0], [T.xMax, T.zMax], [T.x0, T.zMax]]) assert.ok(Math.abs(T.heightAt(x, z) - D.ground.far) < 0.01, 'grid edge at the far ring');
  for (const r of D.runways) {   // runways level across, on the bake's end heights
    const x = (r.x0 + r.x1) / 2, y = r.y0 + (r.y1 - r.y0) * ((x - r.x0) / (r.x1 - r.x0));
    assert.ok(Math.abs(T.heightAt(x, r.z) - y) < 0.3 && Math.abs(T.heightAt(x, r.z + 20) - T.heightAt(x, r.z - 20)) < 0.3, r.ref);
  }
});
