// The streets of the far map (src/modules/outer_roads.js), laid from the real roads and terrain: their asphalt is as wide
// as the road, whole, and nowhere under the ground as it is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.document ??= { getElementById: () => null };
globalThis.fetch = async (u) => new Response(fs.readFileSync(new URL('../' + String(u).replace('./', ''), import.meta.url)));
const { loadData } = await import('../src/core/data.js');
const { layRoads } = await import('../src/modules/outer_roads.js');
const { roadStyle } = await import('../src/modules/ground.js');
const w = await loadData('./data/', () => {}), T = w.terrain, H = T.heightAt;

const h20 = (x, z) => {
  const i = Math.floor((x - T.x0) / 20), j = Math.floor((z - T.z0) / 20), u = (x - T.x0) / 20 - i, v = (z - T.z0) / 20 - j;
  const at = (a, b) => T.H[(j + b) * 4 * T.nx + (i + a) * 4], b = at(1, 0), c = at(0, 1), o = u + v <= 1 ? at(0, 0) : at(1, 1);
  return u + v <= 1 ? o + (b - o) * u + (c - o) * v : o + (c - o) * (1 - u) + (b - o) * (1 - v);
};
// lays what lies in box; 5 m ground west of seam, the 20 m mesh east of it. up(x, z): heights of the asphalt there
async function lay(box, seam, roads = w.roads, extra = {}) {
  const ground = (x, z) => (x < seam ? H(x, z) : h20(x, z)), mine = (x, z) => x > box[0] && z > box[1] && x < box[2] && z < box[3];
  const r = await layRoads({ roads, style: (q) => roadStyle(q, H, () => false), ground, grid: (x) => (x < seam ? 5 : 20), mine, lin: () => ({ r: 1, g: 1, b: 1 }), ...extra });
  const tris = [], cells = new Map();
  for (const b of [...r.batches.values()].flat()) for (let i = 0; i < b.idx.length; i += 3) {
    const v = [0, 1, 2].map((k) => b.idx[i + k]), p = v.map((k) => b.pos.slice(k * 3, k * 3 + 3)), road = b.road[v[0] * 4 + 2], layer = b.misc[v[0] * 2 + 1];
    const det = (p[1][2] - p[2][2]) * (p[0][0] - p[2][0]) + (p[2][0] - p[1][0]) * (p[0][2] - p[2][2]);
    if (layer < 2 || layer > 3 || Math.abs(det) < 1e-3 || v.every((k) => b.road[k * 4] === b.road[v[0] * 4] && road && b.road[k * 4])) continue;   // walks, paint, slivers, kerb faces
    const t = { p, det };
    tris.push(t);
    for (let a = Math.floor(Math.min(p[0][0], p[1][0], p[2][0]) / 10); a <= Math.max(p[0][0], p[1][0], p[2][0]) / 10; a++) for (let c = Math.floor(Math.min(p[0][2], p[1][2], p[2][2]) / 10); c <= Math.max(p[0][2], p[1][2], p[2][2]) / 10; c++) { const k = a + ',' + c; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
  }
  const up = (x, z) => (cells.get(Math.floor(x / 10) + ',' + Math.floor(z / 10)) || []).flatMap(({ p: [a, b, c], det }) => {
    const l = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det, m = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    return l > 1e-6 && m > 1e-6 && l + m < 1 - 1e-6 ? [l * a[1] + m * b[1] + (1 - l - m) * c[1]] : [];
  });
  return { ...r, up, ground, mine };
}

test('real streets: whole, over the drawn ground on both grids, no asphalt on asphalt', async () => {
  for (const [box, seam] of [[[2900, 300, 3600, 900], 3560], [[1700, -2100, 2300, -1500], 2000]]) {
    const r = await lay(box, seam);
    let n = 0, hole = 0, under = 0, twice = 0;
    for (const c of r.chains) for (let s = 0.4; s < c.L; s += 1.7) for (const k of [-0.95, -0.4, 0.03, 0.4, 0.95]) {
      const [x, z] = r.pt(c, s, k * r.hwAt(c, s));
      if (!r.mine(x, z) || !r.mine(...r.pt(c, s, 0))) continue;
      const h = r.up(x, z);
      n++;
      if (!h.length) hole++; else if (Math.max(...h) - r.ground(x, z) < -0.01) under++;
      if (h.length > 1) twice++;
    }
    assert.ok(n > 2000, n + ' samples');
    assert.ok(hole < n * 0.001 && under < n * 0.002 && twice < n * 0.004, JSON.stringify({ n, hole, under, twice }));
    assert.ok(r.stats.corners > 10);
  }
});

const way = (id, pts, o = {}) => ({ id, pts, name: id, kind: 'residential', width: 8, lanes: 2, surface: 'asphalt', oneway: false, bike: 0, park: 0, lanesBack: 1, cycle: 0, ...o });
const box = [2900, 300, 3500, 900], X = 3100, Z = 600;

test('a strip is as wide as its road, and a side street ends at the edge of the main one', async () => {
  const r = await lay(box, 9999, [way('main', [X - 100, Z, X, Z, X + 100, Z], { kind: 'secondary', width: 12, lanes: 4 }), way('side', [X, Z, X, Z + 100])], { clear: () => false });
  assert.equal(r.chains.length, 2);
  assert.equal(r.stats.corners, 0);   // something stands in both corners
  assert.equal(r.up(X + 50.07, Z + 5.9).length, 1);
  assert.equal(r.up(X + 50.07, Z + 6.1).length, 0);
  assert.equal(r.up(X + 3.9, Z + 50.07).length, 1);
  assert.equal(r.up(X + 4.1, Z + 50.07).length, 0);
  for (const z of [1, 4, 5.9, 6.1, 7, 12]) assert.equal(r.up(X + 1.03, Z + z).length, 1, 'z ' + z);
  const a = r.up(X + 1.03, Z + 5.99)[0], b = r.up(X + 1.03, Z + 6.01)[0];
  assert.ok(Math.abs(a - b) < 0.02, 'no step where they meet');
  assert.equal((await lay(box, 9999, [way('main', [X - 100, Z, X, Z, X + 100, Z]), way('side', [X, Z, X, Z + 100])])).stats.corners, 2);
});

test('no step along a street where the 5 m tiles meet the 20 m mesh, nor where it goes on as another way', async () => {
  for (let z = Z - 200; z <= Z + 200; z += 50) {
    const r = await lay(box, X, [way('a', [X - 100, z, X + 33, z]), way('b', [X + 33, z, X + 100, z], { width: 11 })]);
    assert.equal(r.chains.length, 1);   // (the ground itself rises by up to 0.30 in half a metre here)
    for (let x = X - 80, was = r.up(x + 0.013, z + 0.017)[0]; x < X + 80; x += 0.5) { const y = r.up(x + 0.013, z + 0.017)[0]; assert.ok(Math.abs(y - was) < 0.35, `${x},${z}: ${y - was}`); was = y; }
  }
});

test('on a bridge it rides the deck', async () => {
  const y = H(X, Z) + 6, deck = { id: 'b', kind: 'bridge', ring: [X - 30, Z - 8, X + 30, Z - 8, X + 30, Z + 8, X - 30, Z + 8], heightAt: () => y };
  const r = await lay(box, 9999, [way('a', [X - 100, Z, X - 30, Z]), way('b', [X - 30, Z, X + 30, Z], { bridge: true }), way('c', [X + 30, Z, X + 100, Z])], { decks: [deck] });
  assert.ok(Math.abs(r.up(X + 0.1, Z + 1)[0] - y - 0.05) < 0.03);
});

test('a street that goes on from a deck, or ends on it, climbs to it without a step', async () => {
  const y = H(X, Z) + 2, deck = { id: 'b', kind: 'bridge', ring: [X - 30, Z - 8, X + 30, Z - 8, X + 30, Z + 8, X - 30, Z + 8], heightAt: () => y };
  const r = await lay(box, 9999, [way('b', [X - 24, Z, X, Z, X + 24, Z], { bridge: true, kind: 'secondary' }), way('c', [X + 24, Z, X + 100, Z], { kind: 'secondary' }), way('side', [X, Z, X, Z + 90])], { decks: [deck], clear: () => false });
  for (const [dx, dz] of [[1, 0], [0, 1]]) for (let s = 6, was = y + 0.05; s < 75; s += 0.5) {
    const h = r.up(X + dx * s + 0.013, Z + dz * s + 0.017)[0];
    assert.ok(Math.abs(h - was) < 0.3, `${dx ? 'on' : 'side'} ${s}: ${h - was}`);
    was = h;
  }
});

test('no triangle under one of the ground', async () => {
  const r = await lay([3400, 300, 3700, 900], 3560), g = r.ground;   // the seam of the two grids runs through it
  let n = 0;
  for (const b of [...r.batches.values()].flat()) for (let i = 0; i < b.idx.length; i += 3) {
    const [p, q, s] = [0, 1, 2].map((k) => b.pos.slice(b.idx[i + k] * 3, b.idx[i + k] * 3 + 3)), long = Math.max(Math.hypot(p[0] - q[0], p[2] - q[2]), Math.hypot(q[0] - s[0], q[2] - s[2]), Math.hypot(s[0] - p[0], s[2] - p[2]));
    if (Math.abs((q[2] - s[2]) * (p[0] - s[0]) + (s[0] - q[0]) * (p[2] - s[2])) < 0.08 * long) continue;   // a kerb's face
    for (let a = 0, N = Math.ceil(long); a <= N; a++) for (let c = 0; c <= N - a; c++) {
      const [x, y, z] = [0, 1, 2].map((k) => (p[k] * a + q[k] * c + s[k] * (N - a - c)) / N);
      if (r.mine(x, z)) { n++; assert.ok(y > g(x, z), `${x.toFixed(1)},${z.toFixed(1)}: ${(y - g(x, z)).toFixed(3)}`); }
    }
  }
  assert.ok(n > 10000, n + ' samples');
});

test('what runs into ground that comes late waits for it', async () => {
  let up = 0;
  const roads = [way('main', [X - 100, Z, X, Z, X + 100, Z], { kind: 'secondary', width: 12 }), way('side', [X, Z, X, Z + 100])];
  const r = await lay(box, 9999, roads, { ground: (x, z) => H(x, z) + (x > X + 60 ? up : 0), late: (x, z) => x > X + 60 && z < Z + 50, known: async () => { up = 1.5; } });
  const y = (x, z) => r.up(x + 0.013, z + 0.017)[0] - H(x, z);
  assert.ok(y(X + 80, Z) > 1.5 && y(X - 80, Z) < 0.3);
});
