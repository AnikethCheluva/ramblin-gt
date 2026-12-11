// MARTA in the open (src/marta/open.js): the bed lies over the ground, the viaduct over the streets and beside their
// lanes, nothing stands in a train's way, and nobody sees a train appear.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TRACK, HEADWAY, at, outdoor } from '../src/marta/time.js';
import { OPEN, PIERS, rail, height, gapAt, ebOf, wbOf, build } from '../src/marta/open.js';
import { CUTS, brim } from '../src/marta/cuts.js';

globalThis.document ??= { getElementById: () => null };
globalThis.fetch = async (u) => new Response(fs.readFileSync(new URL('../' + String(u).replace('./', ''), import.meta.url)));
const { loadData } = await import('../src/core/data.js');
const w = await loadData('./data/', () => {}), T = w.terrain, shapes = [];
const { parts } = await build({ world: w, terrain: T, collide: { addPolygon: (ring, o) => shapes.push({ ring, ...o }) } }, async () => {});
const mapped = (p) => p.x > T.x0 && p.x < T.xMax && p.z > T.z0 && p.z < T.zMax;
const side = (s, b) => { const p = at(TRACK.wb, s), q = at(TRACK.wb, s + 0.5), l = Math.hypot(q.x - p.x, q.z - p.z); return { x: p.x - (q.z - p.z) / l * b, z: p.z + (q.x - p.x) / l * b }; };
function* along(step, b) { for (const [a, c] of OPEN) for (let s = a + 3; s < c - 2; s += step) { const p = side(s, b(s)); if (mapped(p)) yield [s, p]; } }
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };

test('the two tracks have one chainage', () => {
  for (const [a, b] of OPEN) for (let s = a; s < b; s += 7) {
    const e = ebOf(s), p = at(TRACK.eb, e), q = side(s, -gapAt(s));
    assert.ok(Math.abs(wbOf(e) - s) < 0.1); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 1, `eastbound track at ${s}`);
    assert.ok(Math.abs(rail(s + 7) - rail(s)) < 0.045 * 7, `grade at ${s}`);
  }
});
test('the meshes are whole', () => { for (const M of parts) { assert.ok(M.pos.every(Number.isFinite)); assert.ok(M.idx.every((i) => i < M.pos.length / 3)); } });
test('no ground over the beds, in their whole width', () => {
  for (const [s, p] of along(2, () => 0)) for (let b = -gapAt(s) - 2.4; b < 2.5; b += 1) { const q = side(s, b), y = T.heightAt(q.x, q.z); assert.ok(y < rail(s) - (s < 2900 || s > 5200 ? 0.35 : 0.5), `${s}, ${b}: ground ${y} rail ${rail(s)}`); }
});
test('the strips behind the walls meet level ground: no pit, no hump, no edge in the air', () => {
  for (const c of [CUTS.pryor, CUTS.gulch]) for (const k of [0, 1]) for (let s = c.s[0] + 8; s < c.s[1] - 7; s += 2) {   // (behind the mouths higher ground stays; along the outer half a hill may run out over the strip)
    const [, wide] = brim(c, 0), f = (s - c.s[0]) / (c.s[1] - c.s[0]), y = c.rim[0][k] + (c.rim[1][k] - c.rim[0][k]) * f, d = k ? 1 : -1;
    for (let o = 0.5; o < wide; o += 1) { const p = side(s, c.b[k] + d * o); assert.ok(T.heightAt(p.x, p.z) < y + (o < wide / 2 ? 0.1 : 0.7), `${s} ${k} ${o}: under the strip`); }
    const p = side(s, c.b[k] + d * (wide + 0.5)); assert.ok(T.heightAt(p.x, p.z) > y - 0.5, `${s} ${k}: ${T.heightAt(p.x, p.z)} beside ${y}`);
  }
});
test('a train lies on its rails, uphill and downhill', () => {
  for (const [k, span] of [['wb', OPEN], ['eb', OPEN.map(([a, b]) => [ebOf(b), ebOf(a)])]]) for (const [a, b] of span) for (let s = a; s < b; s += 5) for (const d of [47.1, -47.1]) for (let u = 0; u <= 1; u += 0.1) {
    const q = s + d * u; if (q < a || q > b) continue;   // in the tunnel nobody sees it
    assert.ok(Math.abs(height(k, s) + (height(k, s + d) - height(k, s)) * u - height(k, q)) < 0.2, `${k} ${s} ${d * u}`);
  }
});
test('tunnel mouths are solid: their roofs carry, nobody walks in', () => {
  let n = 0;
  for (const [a, b] of OPEN) for (const [s, out] of [[a, 1], [b, -1]]) for (const x of [() => 0, (q) => -gapAt(q) / 2, (q) => -gapAt(q)]) {
    const p = side(s - out * 2, x(s)); if (!mapped(p)) continue;
    const at0 = shapes.filter((c) => inside(c.ring, p.x, p.z)), y = rail(s); n++;
    for (const h of [0.3, 2, 4, 4.7]) assert.ok(at0.some((c) => c.bottom <= y + h && c.top > y + h), `open ${h} m over the rail at ${s}`);
    assert.ok(at0.some((c) => c.walkable && c.top > y + 4.5), `no roof at ${s}`);
  }
  assert.ok(n >= 24);
});
test('no building stands on the tracks', () => {
  const D = JSON.parse(fs.readFileSync(new URL('../data/downtown.json', import.meta.url))), gone = fs.readFileSync(new URL('../src/landmarks/marta.js', import.meta.url), 'utf8');
  const all = [...D.buildings.filter((b) => !gone.includes(`'${b.id}'`)).map((b) => ({ id: b.id, ring: b.r.map((v) => v / 10) })), ...w.buildings.filter((b) => b.cx < -1000 || b.cx > 1400)];
  for (const x of [() => 0, (s) => -gapAt(s)]) for (const [s, p] of along(3, x)) for (const b of all) if (Math.abs(b.ring[0] - p.x) < 200) for (const o of [-1.5, 1.5]) { const q = side(s, x(s) + o); assert.ok(!inside(b.ring, q.x, q.z), `${b.id} at ${s}`); }
});
test('streets pass under the viaduct, clear of its piers', () => {
  const streets = w.roads.filter((r) => r.kind !== 'rail' && !r.bridge);
  let n = 0;
  for (const r of streets) for (let i = 0; i + 3 < r.pts.length; i += 2) for (let u = 0; u < 1; u += 0.1) {
    const x = r.pts[i] + (r.pts[i + 2] - r.pts[i]) * u, z = r.pts[i + 1] + (r.pts[i + 3] - r.pts[i + 1]) * u;
    if (z > T.zMax || z < 1950 || x > T.xMax) continue;
    for (const s of PIERS) { const c = side(s, -gapAt(s) / 2), d = Math.hypot(c.x - x, c.z - z); if (d < 12) assert.ok(d > r.width / 2 + 1, `pier at ${s} in ${r.name}: ${d.toFixed(1)} of ${r.width / 2}`); }
  }
  for (const [s, p] of along(2, (q) => -gapAt(q) / 2)) if ((s > 200 && s < 1900) || (s > 5500 && s < 5580)) {
    for (const r of streets) for (let i = 0; i + 3 < r.pts.length; i += 2) if (Math.hypot(r.pts[i] - p.x, r.pts[i + 1] - p.z) < 6) { n++; assert.ok(rail(s) - 3.15 - T.heightAt(p.x, p.z) > 4, `${r.name} at ${s}`); }
  }
  assert.ok(n > 5, 'streets under the line');
});
test('no collider stands in a train', () => {
  for (const b of [() => 0, (s) => -gapAt(s)]) for (const [s, p] of along(3, b)) for (const c of shapes) {
    if (c.top < rail(s) + 0.3 || c.bottom > rail(s) + 3.5) continue;
    for (const o of [-1.5, 0, 1.5]) { const q = side(s, b(s) + o); assert.ok(!inside(c.ring, q.x, q.z), `${s} ${o}: ${c.bottom}..${c.top}`); }
  }
});
test('trains appear and vanish only in tunnels and in Inman Park', () => {
  const span = { wb: OPEN, eb: OPEN.map(([a, b]) => [ebOf(b), ebOf(a)]) }, hall = { wb: [-420, -230], eb: [ebOf(-230), ebOf(-420)] };
  const open = (k, s) => span[k].some(([a, b]) => s + 47 > a && s - 47 < b) && !(s > hall[k][0] && s < hall[k][1]);
  let last = new Map(), seen = 0;
  for (let t = 0; t < HEADWAY * 4; t += 0.25) {
    const now = new Map();
    outdoor(t, (k, s, v, line, j) => now.set(k + j, [k, s]));
    for (const [a, b] of [[now, last], [last, now]]) if (t) for (const [id, [k, s]] of a) if (!b.has(id)) assert.ok(!open(k, s), `${id} at ${s}`);
    for (const [k, s] of now.values()) seen += open(k, s);
    last = now;
  }
  assert.ok(seen / (HEADWAY * 16) > 3, 'several trains in the open at any time');
});
