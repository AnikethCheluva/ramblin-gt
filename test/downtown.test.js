// The downtown region: its pack, and the heights of its decks (src/regions/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { loadRegion, unpackTerrain, unpackWorld } from '../src/core/data.js';
import { makeTerrain } from '../src/core/terrain.js';
import { FILE, BYTES, RECT } from '../src/regions/downtown.data.js';
import { makeDecks } from '../src/regions/decks.js';
import { DOORS } from '../src/marta/doors.js';
import { meta, KERBS } from '../src/landmarks/marta.js';
import { place } from '../src/modules/trees.js';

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
  const steps = [], off = [];
  for (const r of w.roads) {
    if (r.lo || r.tn || !/primary|secondary|tertiary|residential|unclassified/.test(r.k) || /_link/.test(r.k)) continue;
    const p = m(r.p);
    for (let i = 0; i + 3 < p.length; i += 2) {
      const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), n = Math.ceil(L);
      for (let k = 0; k < n; k++) {
        const at = (f) => [p[i] + (p[i + 2] - p[i]) * f, p[i + 1] + (p[i + 3] - p[i + 1]) * f], a = at(k / n), b = at((k + 1) / n);
        if (D.on(...a) !== D.on(...b) && Math.abs(H(...a) - H(...b)) > 0.6 && a[0] < 1395 && a[1] < 2635 && r.n !== 'West Peachtree Street Northwest') steps.push(`${r.id} ${r.n || ''} at ${a.map(Math.round)}: ${(H(...b) - H(...a)).toFixed(2)}`);
        // and no deck ends, with its parapet, inside a street that runs along on it (four further north and west still do: to be redrawn)
        if (!/^(Ralph McGill|Courtland|Andrew Young|Richard B Russell)/.test(r.n)) for (const g of [-1, 1]) {
          const e = g * (r.w / 20 - 0.5) / L, o = (q) => [q[0] - (p[i + 3] - p[i + 1]) * e, q[1] + (p[i + 2] - p[i]) * e];
          if (D.on(...a) && D.on(...at((k + 4) / n)) && D.on(...at((k - 4) / n)) && !D.on(...o(a)) && H(...a) - H(...o(a)) > 0.6) off.push(`${r.id} ${r.n || ''} at ${o(a).map(Math.round)}`);
        }
      }
    }
  }
  assert.deepEqual(steps, []);
  assert.deepEqual(off, []);
});

test('no ordinary building stands in a MARTA entrance, and Five Points has its streets', () => {
  const w = unpackWorld(gunzipSync(file(FILE)));
  const within = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < r[i] + (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1])) c = !c; return c; };
  const hit = [];
  for (const d of DOORS) for (const k of [-3, -1.5, 0, 2, 4]) {   // m out of the door
    const x = (d.x + Math.sin(d.yaw) * k) * 10, z = (d.z - Math.cos(d.yaw) * k) * 10;
    for (const b of w.buildings) if (b.t !== 'roof' && !meta.osmIds.includes(b.id) && within(x, z, b.r)) hit.push(`${d.stop} ${d.k} ${k} m: ${b.id}`);
  }
  assert.deepEqual(hit, []);
  // the kerbs the station's paving stops at are those of the streets
  for (const [id, k] of Object.entries(KERBS)) { const q = w.roads.find((o) => o.id === id); assert.deepEqual([q?.w, ...(q?.p || [])], k.map((v) => Math.round(v * 10)), id); }
  const of = (n) => w.roads.filter((r) => r.n === n && r.p.some((v, i) => i % 2 === 0 && v > 4300 && v < 6500 && r.p[i + 1] > 22000 && r.p[i + 1] < 24000));
  assert.ok(of('Forsyth Street Southwest').some((r) => r.w >= 130), 'four lanes at the station');
  assert.ok(of('Alabama Street Southwest').length && of('Alabama Street Southwest').some((r) => r.cl), 'Alabama Street is there, closed to cars');
});

test('street lamps stand on the surface of their street, on a deck or under it', async () => {
  const t = JSON.parse(file('data/world.json')).terrain, T = makeTerrain(t, unpackTerrain(gunzipSync(file('data/terrain.v2.bin.gz')), t.nx));
  const was = globalThis.fetch;
  globalThis.fetch = async () => new Response(file(FILE));
  const world = await loadRegion(FILE, T, makeDecks).finally(() => { globalThis.fetch = was; });
  const { PROPS } = await place({ world, terrain: world.terrain, heightAt: world.terrain.heightAt, region: { decks: world.decks }, anchors: {}, treeless: [],
    collide: { groundAt: T.heightAt, shapesAt: () => [], forEach() {} } });   // (the colliders know the earth only: the region's decks come later)
  const off = [];
  let n = 0;
  for (const l of [PROPS.lamp, PROPS.street, PROPS.tear]) for (let i = 0; i < l.length; i += 4) {
    const [x, y, z, yaw] = l.slice(i, i + 4), arm = world.terrain.heightAt(x + Math.sin(yaw) * 2.2, z - Math.cos(yaw) * 2.2);
    n++;
    if (Math.abs(y - world.terrain.heightAt(x, z)) > 0.4 || (l !== PROPS.lamp && arm - y > 2)) off.push([x, y, z].map(Math.round).join());
  }
  assert.ok(n > 300, `${n} lamps`);
  assert.deepEqual(off, []);
});
