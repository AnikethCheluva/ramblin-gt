// The shops round 14th and Hemphill and the Student Competition Center: as low as they are, built within their budget,
// and nothing of them, of their lots or of the poles stands or lies on a street or a sidewalk.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const pen = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 1 }) : () => {}), set: () => true });
globalThis.document ??= { getElementById: () => null, createElement: () => ({ getContext: () => pen }) };
globalThis.fetch = async (u) => new Response(fs.readFileSync(new URL('../' + String(u).replace('./', ''), import.meta.url)));
const { loadData } = await import('../src/core/data.js');
const { createCollide } = await import('../src/core/collide.js');
const hem = await import('../src/landmarks/hemphill_14th.js');
const scc = await import('../src/landmarks/scc.js');
const world = await loadData('./data/', () => {}), T = world.terrain;

const collide = createCollide({ x0: T.x0, z0: T.z0, x1: T.xMax, z1: T.zMax }, T.heightAt);
const ctx = { THREE, terrain: T, heightAt: T.heightAt, collide, anchors: {}, treeless: [], markers: new Map(), castShadow() {}, look: { lin: (h) => new THREE.Color(h), linV: () => new THREE.Vector3(), litMaterial: () => new THREE.MeshBasicMaterial() } };
const [raised, ground] = (await scc.build(ctx)).children, poles = (await hem.build(ctx)).children;   // (the SCC's two meshes hold the shops too)

// points on the streets and sidewalks of the area, w metres to each side of their line; not on what the landmarks pave themselves
function* along(width) {
  for (const r of world.roads) {
    const walk = r.footway === 'sidewalk' || r.footway === 'crossing';
    if (r.tunnel || hem.meta.osmIds.includes(r.id) || !(walk || /^(primary|secondary|tertiary|trunk|residential|service)$/.test(r.kind))) continue;
    for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const [ax, az, bx, bz] = r.pts.slice(i, i + 4), l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l, w = width(r, walk);
      if (w === null || Math.max(ax, bx) < -1030 || Math.min(ax, bx) > -600 || Math.max(az, bz) < -1500 || Math.min(az, bz) > -1030) continue;
      for (let s = 0; s <= l; s += 0.5) for (const d of [-w, 0, w]) {
        const x = ax + (bx - ax) * s / l + nx * d, z = az + (bz - az) * s / l + nz * d;
        if (!(x > -910 && x < -700 && z < -1380)) yield [r, x, z];   // not the SCC's yard: its own asphalt, and trailers on it
      }
    }
  }
}

test('the shops keep their one storey', () => {
  const h = (id) => world.buildings.find((b) => b.id === id)?.h;
  assert.ok(Math.abs(h('w230598227') - 4.1) < 0.01);   // Antico
  for (const id of hem.meta.osmIds) if (h(id)) assert.ok(h(id) <= 7.01, id);
});

test('built within budget, and no collider on a street or a sidewalk', () => {
  const n = [raised, ground, ...poles], tris = n.map((o) => o.geometry.index.count / 3);
  for (const o of n) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite) && o.geometry.attributes.normal.array.every(Number.isFinite));
  assert.ok(tris.reduce((a, b) => a + b) < 30000, tris.join(' '));
  const hit = [];
  for (const [r, x, z] of along((r, walk) => (walk ? 0.4 : r.kind === 'service' ? 0 : r.width / 2 - 0.5)))
    if (collide.resolve({ x, y: T.heightAt(x, z) + 0.1, z }, r.kind === 'service' ? 0.3 : 0.35, 1.8, 0.5)) hit.push(`${r.id} ${r.kind} ${x.toFixed(1)},${z.toFixed(1)}`);
  assert.deepEqual(hit, []);
});

test('no lawn, lot or paint lies on a street or a sidewalk', () => {
  const P = ground.geometry.attributes.position, N = ground.geometry.attributes.normal, I = ground.geometry.index, cells = new Map(), hit = new Set();
  for (let i = 0; i < I.count; i += 3) {
    const q = [0, 1, 2].map((j) => I.getX(i + j));
    if (N.getY(q[0]) < 0.7) continue;   // the fence
    const t = q.map((v) => [P.getX(v), P.getZ(v)]), lo = [0, 1].map((a) => Math.floor(Math.min(...t.map((p) => p[a])) / 5)), hi = [0, 1].map((a) => Math.floor(Math.max(...t.map((p) => p[a])) / 5));
    for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) cells.set(`${a},${b}`, [...(cells.get(`${a},${b}`) || []), t]);
  }
  const side = (a, b, x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
  for (const [r, x, z] of along((r, walk) => (r.footway === 'sidewalk' ? 1 : walk || r.kind === 'service' ? null : r.width / 2 - 0.3)))
    if ((cells.get(`${Math.floor(x / 5)},${Math.floor(z / 5)}`) || []).some(([a, b, c]) => { const s = [side(a, b, x, z), side(b, c, x, z), side(c, a, x, z)]; return s.every((v) => v > 0) || s.every((v) => v < 0); })) hit.add(`${r.id} ${r.name || r.footway} ${x.toFixed(0)},${z.toFixed(0)}`);
  assert.deepEqual([...hit], []);
});

test('no window and no shop name is let into its wall', () => {
  const g = raised.geometry, P = g.attributes.position, N = g.attributes.normal, A = g.attributes.aA, I = g.index, ray = new THREE.Raycaster(), V = THREE.Vector3, bad = [];
  raised.material.side = THREE.FrontSide;
  for (let i = 0; i < I.count; i += 3) {
    const kind = A.getX(I.getX(i));
    if (kind !== 6 && kind !== 14) continue;
    const p = [0, 1, 2].map((j) => new V().fromBufferAttribute(P, I.getX(i + j))), n = new V().fromBufferAttribute(N, I.getX(i)).normalize();
    for (const t of [[0.9, 0.05, 0.05], [0.05, 0.9, 0.05], [0.05, 0.05, 0.9]]) {
      const q = new V().addScaledVector(p[0], t[0]).addScaledVector(p[1], t[1]).addScaledVector(p[2], t[2]), hit = (o, far) => { ray.set(o, n.clone().negate()); ray.far = far; return ray.intersectObject(raised)[0]; };
      const before = hit(q.clone().addScaledVector(n, 0.3), 0.298), behind = hit(q.clone().addScaledVector(n, -0.001), 0.018);   // a wall before it; a wall under 2 cm behind it
      if ((before && A.getX(before.face.a) === 1) || behind) bad.push(`${kind} at ${q.x.toFixed(1)},${q.z.toFixed(1)}`);
    }
  }
  assert.deepEqual(bad, []);
});
