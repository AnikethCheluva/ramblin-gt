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

test('the curbs: roads at both terminals, decks at their layer\'s height over the pad, footbridges over the lanes', () => {
  const T = ground(), hits = (box, p, k = 2) => {   // a polyline (k numbers a point) with a point or a piece in the box
    const [x0, z0, x1, z1] = box, inB = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
    for (let i = 0; i < p.length; i += k) {
      if (inB(p[i], p[i + 1])) return true;
      if (i + k < p.length) for (let t = 0.1; t < 1; t += 0.1) if (inB(p[i] + (p[i + k] - p[i]) * t, p[i + 1] + (p[i + k + 1] - p[i + 1]) * t)) return true;
    }
    return false;
  };
  const count = (box) => D.roads.filter((r) => hits(box, r[1])).length + D.decks.filter((d) => hits(box, d[2], 3)).length;
  assert.ok(count([-4510, 14680, -4220, 14745]) >= 3, `north curb: ${count([-4510, 14680, -4220, 14745])}`);
  assert.ok(count([-4510, 14879, -4220, 14915]) >= 3, 'south curb');
  assert.ok(count([-2100, 14700, -1800, 14830]) >= 4, `International Terminal curb: ${count([-2100, 14700, -1800, 14830])}`);
  const H = { 1: 6.5, 3: 13 }, tol = { 1: 1, 3: 1.5 }, top = { 1: 0, 3: 0 };
  for (const [w, layer, p] of D.decks) {
    assert.ok(w > 3 && p.length >= 6 && p.length % 3 === 0);
    for (let i = 0; i < p.length; i += 3) {
      const over = p[i + 2] - T.heightAt(p[i], p[i + 1]);
      assert.ok(over > 0.2 && over <= (H[layer] ?? 9.75) + (tol[layer] ?? 1), `deck at ${p[i]}, ${p[i + 1]}: ${over.toFixed(1)} m up`);
      if (layer in top) top[layer] = Math.max(top[layer], over);
    }
  }
  for (const l of [1, 3]) assert.ok(Math.abs(top[l] - H[l]) <= tol[l], `layer ${l} decks reach ${top[l].toFixed(1)} m`);
  assert.ok(D.foot.length >= 8);
  for (const [x, z0, z1, y] of D.foot) assert.ok(y - T.heightAt(x, (z0 + z1) / 2) > 6.5 && z1 - z0 > 30, 'a footbridge clears the lanes');
});

test('the surroundings: trees off the roads and the aerodrome, boxes outside the rectangle, a skyline of downtown and Midtown 10 to 17 km north', () => {
  const S = D.scenery, T = ground();
  assert.ok(S.trees.length / 3 >= 3000 && S.trees.length / 3 <= 8000, `${S.trees.length / 3} trees`);
  for (let i = 0; i < S.trees.length; i += 3) {
    const x = S.trees[i], z = S.trees[i + 1];
    assert.ok(x >= S.box[0] && x <= S.box[2] && z >= S.box[1] && z <= S.box[3], `tree at ${x} ${z}`);
    for (const r of D.runways) assert.ok(!(Math.abs(z - r.z) < 150 && x > r.s0 - 760 && x < r.s1 + 760), `tree by ${r.ref} at ${x} ${z}`);
  }
  let far = 0;
  for (let i = 0; i < S.trees.length; i += 3) far = Math.max(far, S.trees[i] - RECT[2], RECT[0] - S.trees[i], S.trees[i + 1] - RECT[3], RECT[1] - S.trees[i + 1]);
  assert.ok(far > 2000, `trees reach ${far} m past the fence`);
  assert.ok(S.boxes.length / 8 > 1000, 'the buildings outside');
  for (let i = 0; i < S.boxes.length; i += 8) assert.ok(!inside(S.boxes[i], S.boxes[i + 1]), 'boxes are outside the rectangle');
  assert.ok(S.sky.length / 7 >= 30 && S.sky.length / 7 <= 40);
  let mid = 0;
  for (let i = 0; i < S.sky.length; i += 7) {
    const d = Math.hypot(S.sky[i] + 2750, S.sky[i + 1] - 14000);
    assert.ok(d > 10000 && d < 17000 && S.sky[i + 6] > 90, `tower ${i / 7} at ${d.toFixed(0)} m, ${S.sky[i + 6]} m tall`);
    if (S.sky[i + 1] < -500) mid++;   // Midtown, north of Tech Green
  }
  assert.ok(mid >= 5, `${mid} Midtown towers`);
});

test('the field lights: one approach-light system per end of its AirNav length, one PAPI per runway end, the masts on the ramps', () => {
  const want = { '8L': 3, '26R': 3, '9R': 3, '27L': 3, '10': 3, '28': 3, '8R': 2, '26L': 2, '9L': 1, '27R': 1 }, len = { 1: 426.7, 2: 731.5, 3: 731.5 };
  assert.equal(D.als.length, 10);
  assert.equal(D.papi.length, 10);
  for (const r of D.runways) {
    const [a, b] = r.ref.split('/');
    for (const [ref, t, o] of [[a, r.t0, -1], [b, r.t1, 1]]) {
      const s = D.als.filter((q) => Math.abs(q[0] - t) < 1 && Math.abs(q[1] - r.z) < 1 && q[2] === o);
      assert.equal(s.length, 1, `${ref}: one chain`);
      assert.equal(s[0][3], want[ref], `${ref}: type`);
      assert.ok(Math.abs(s[0][4] - len[want[ref]]) < 1, `${ref}: ${s[0][4]} m`);
      const p = D.papi.filter((q) => Math.abs(q[0] - (t - o * 330)) < 1 && Math.abs(Math.abs(q[1] - r.z) - (r.w / 2 + 15)) < 1);
      assert.equal(p.length, 1, `${ref}: one PAPI`);
    }
    assert.equal(r.tdz, ['8L/26R', '9R/27L', '10/28'].includes(r.ref) ? 1 : 0, `${r.ref} touchdown-zone lights`);
  }
  assert.ok(D.masts.length >= 15, `${D.masts.length} masts`);
});

test('the ramp: a lead-in, stop bars and a nose box at every stand; holding signs at the runways\' holds, taxiway location signs', () => {
  const lead = D.paint.filter((p) => p[0] === 0), red = D.paint.filter((p) => p[0] === 2);
  assert.ok(lead.length >= 150 && red.length === lead.length, `${lead.length} lead-ins, ${red.length} nose boxes`);
  assert.ok(D.paint.filter((p) => p[0] === 1).length > lead.length, 'stop bars and service lanes');
  const hold = D.signs.filter((s) => s[3] === 0), loc = D.signs.filter((s) => s[3] === 1);
  assert.ok(hold.length >= 60 && loc.length >= 20, `${hold.length} holding, ${loc.length} location signs`);
  for (const s of hold) assert.match(s[4], /^\d+[LR]?-\d+[LR]?$/);
  for (const s of D.signs) assert.ok(/^[A-Z0-9-]+$/.test(s[4]) && inside(s[0], s[1]), `plain text inside the airport: ${s[4]}`);
  // every sign on the grass: clear of the runways and of the taxiways and their 7.5 m shoulders, where aircraft would run through it
  const segd = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + u * dx - x, az + u * dz - z); };
  for (const [x, z, , , text] of D.signs) {
    for (const r of D.runways) assert.ok(!(x > r.s0 - 30 && x < r.s1 + 30 && Math.abs(z - r.z) < r.w / 2 + 15), `sign ${text} at ${x} ${z} on ${r.ref}`);
    for (const [ref, w, p] of D.taxi) for (let i = 0; i + 3 < p.length; i += 2) assert.ok(segd(x, z, p[i], p[i + 1], p[i + 2], p[i + 3]) > w / 2 + 7.5, `sign ${text} at ${x} ${z} on taxiway ${ref}`);
  }
  for (const s of hold) { const r = D.runways.reduce((a, b) => (Math.abs(b.z - s[1]) < Math.abs(a.z - s[1]) ? b : a)); assert.ok(Math.abs(s[1] - r.z) < 200, `holding sign ${s[4]} ${Math.abs(s[1] - r.z).toFixed(0)} m off ${r.ref}`); }
});

test('the building forms: the Domestic Terminal precast, cambered roofs on Concourse F and the International Terminal', () => {
  const at = (x, z) => D.buildings.filter((b) => { let c = false; const r = b.r; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < r[i] + ((z - r[i + 1]) * (r[j] - r[i])) / (r[j + 1] - r[i + 1])) c = !c; return c; });
  assert.ok(at(-4380, 14800).some((b) => b.k === 18), 'the Domestic Terminal');
  const v = D.buildings.filter((b) => b.vault);
  assert.equal(v.length, 2);
  for (const b of v) assert.ok(b.vault.length === 9 && b.vault[8] >= 4 && b.vault[8] <= 7);
  assert.ok(at(-1950, 14855).some((b) => b.vault), 'the International Terminal');
});

test('the tanks stand 11-15 m over their berms; Victor runs in a trench at least 8.5 m under 8R/26L\'s west end', () => {
  const T = ground(), tanks = D.buildings.filter((b) => b.k === 19);
  assert.ok(tanks.length >= 15, `${tanks.length} tanks`);
  for (const b of tanks) {
    const h = b.y1 - (T.heightAt(b.tank[0], b.tank[1]) + 1.5);
    assert.ok(h >= 11 && h <= 15, `tank at ${b.tank}: ${h.toFixed(1)} m`);
  }
  const r = D.runways.find((q) => q.ref === '8R/26L'), floor = T.heightAt(-4259, 14139);
  assert.ok(r.y0 - floor >= 8.5, `Victor floor ${floor.toFixed(1)}, 8R west end ${r.y0}`);
});
