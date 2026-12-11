import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.document ??= { getElementById: () => null };
globalThis.fetch = async (u) => new Response(fs.readFileSync(new URL('../' + String(u).replace('./', ''), import.meta.url)));
const { loadData } = await import('../src/core/data.js');
const { DECK_Y } = await import('../src/core/trench.js');
const w = await loadData('./data/', () => {});
const H = w.terrain.heightAt;
const ways = w.roads.filter((r) => /^motorway/.test(r.kind));
const inside = (x, z) => x > -2390 && x < 3670 && z > -2710 && z < 2630;

test('motorways and ramps lie level across and have no jumps along the way', () => {
  let n = 0, bad = 0;
  for (const r of ways) {
    if (DECK_Y.has(r.id) || r.bridge || r.tunnel) continue;
    const p = r.pts, hw = r.width / 2;
    for (let i = 0; i < p.length - 2; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
      for (let t = 0; t < L; t += 5) {
        const x = p[i] + ux * t, z = p[i + 1] + uz * t;
        if (!inside(x, z)) continue;
        n++;
        const tilt = Math.abs(H(x - uz * hw, z + ux * hw) - H(x + uz * hw, z - ux * hw)), step = Math.abs(H(x + ux * 5, z + uz * 5) - H(x, z));
        if (tilt > 1.2 || step > 1) bad++;
      }
    }
  }
  assert.ok(n > 5000, n + ' samples');
  assert.ok(bad < n * 0.04, `${bad} of ${n} samples tilt or jump`);
});

test('pieces of a motorway bridge meet at one height', () => {
  assert.ok(DECK_Y.size > 100);
  const at = new Map();
  for (const r of ways) {
    const y = DECK_Y.get(r.id), p = r.pts;
    if (y) for (const [x, z, h] of [[p[0], p[1], y[0]], [p[p.length - 2], p[p.length - 1], y[1]]]) {
      const k = x.toFixed(1) + ',' + z.toFixed(1);
      (at.get(k) || at.set(k, []).get(k)).push(h);
    }
  }
  for (const [k, l] of at) assert.ok(Math.max(...l) - Math.min(...l) < 1.5, `${k}: ${l}`);
});

test('of two rows of cars that come into one lane one ends before it', async () => {
  const { endApart } = await import('../src/modules/highway.js');
  const row = (zs) => ({ xs: zs.map((_, i) => i * 4), zs: [...zs], ys: zs.map(() => 0), off: 0 });
  const straight = Array(50).fill(0), ramp = straight.map((_, i) => Math.max(0, (30 - i) * 0.5)), far = straight.map(() => 4);
  const rows = [row(straight), row(ramp), row(far)], over = row(straight);
  over.ys.fill(6);   // a bridge over the lane
  endApart([...rows, over]);
  assert.deepEqual([rows[0].xs.length, rows[2].xs.length, over.xs.length], [50, 50, 50]);
  assert.ok(rows[1].xs.length > 15 && rows[1].xs.length < 27, String(rows[1].xs.length));
});
