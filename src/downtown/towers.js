// Downtown towers from close by: doors, canopies, signs at eye level, the footbridges between the buildings, and the low
// landmarks among them (library, Olympia Building with the round red sign, Tuttle courthouse, Sacred Heart, Capital City
// Club, First Congregational, freight depot, College of Law). The towers themselves stand in skyline_towers.js, from far
// and near the same.
// Outlines: OpenStreetMap; heights: USGS 3DEP lidar of 2018/19; looks: photographs. Estimated: exact spots and widths of
// doors and canopies, heights of the Georgia-Pacific garage bridge, of the statue and of the Underground light tower.
import { K, kit, rect, circle, ccw } from '../landmarks/skyline.js';
import { mason, grow } from '../landmarks/skyline_towers.js';
import { plan } from '../landmarks/skyline_plans.js';

const BRIDGES = ['w1391634264', 'w1391634265', 'w1391634266', 'w1391634267', 'w1391634268', 'w41389692', 'w886353806', 'w886353807', 'w886353808',
  'w1391653987', 'w1034672651', 'w1513247898', 'w1513247899', 'w1513247900', 'w1513247901', 'w886346708', 'w1454492392', 'w1454492393', 'w1391649937',
  'w270880890', 'w1040543347'];
const LOW = ['w192941643', 'w385744387', 'w262879649', 'w28911945', 'w871428782', 'w871428783', 'w270880831', 'w270880834', 'w354881427'];

export const meta = {
  key: 'dt_towers',
  name: 'Peachtree Street',
  osmIds: [...BRIDGES, ...LOW, 'w1454492385', 'w1454492386', 'w1454492387', 'w1454492388', 'w871428773', 'w301958707'],   // and the four canopies round Truist Plaza, the escalator house of Peachtree Center
  keepNames: true,
};

export async function build(ctx) {
  const { THREE } = ctx, group = new THREE.Group();
  const pause = async () => { if (ctx.due()) await ctx.rest(); };
  let k, B, F;
  const open = (name) => { k = kit(ctx); B = mason(ctx, k, `dt_towers:${name}`); F = B.F; };
  const close = async (name) => { const m = k.mesh(`dt_towers:${name}`); ctx.castShadow?.(m); group.add(m); await pause(); };
  const G = (x, z) => ctx.heightAt(x, z);
  const C = (x, z, r, n = 16) => circle(x, z, r, n);
  const rib = (w, s) => ({ w, k: K.RIB, s }), flat = (w) => ({ w });
  const slab = (r, y0, y1, hex, kind = K.PLAIN, s = 0.5) => { k.style(kind, hex, s); k.walls(r, y0, y1); k.cap(r, y1); k.cap(r, y0, false); };
  const stop = (r, top, bottom) => B.solid(r, top, bottom, { walkable: false });

  // rectangle that stands on edge e: from a to b along it, from -i to o metres out of the wall
  const on = (e, a, b, i, o) => { const p = (s, d) => [e.x + e.tx * s + e.tz * d, e.z + e.tz * s - e.tx * d]; return ccw([...p(a, -i), ...p(a, o), ...p(b, o), ...p(b, -i)]); };
  // An entrance on edge i of ring r, its middle `at` (0..1) along it: frame, glass doors with handles, light over them,
  // and as asked a canopy { out, hex, h } and letters.
  function door(r, i, at, w, h, { fr = '#4A4238', frame = '#CFC9BE', canopy, sign, sh = 0.5, sc = '#F2EFE6', glass = '#39444B', glow = 1 } = {}) {
    const e = k.edge(r, i), c = e.L * at, m = [e.x + e.tx * c, e.z + e.tz * c], g = G(m[0] + e.tz * 1.2, m[1] - e.tx * 1.2), top = g + h;
    for (const s of [-1, 1]) slab(on(e, c + s * (w / 2 + 0.25) - 0.25, c + s * (w / 2 + 0.25) + 0.25, 0.1, 0.4), g - 0.6, top, frame);
    slab(on(e, c - w / 2 - 0.5, c + w / 2 + 0.5, 0.1, 0.45), top, top + 0.55, frame);
    const leaf = F(fr, { bw: 1.05, fh: 2.45, ww: 0.93, wh: 2.3, sill: 0.1, glass, fr, mull: 0.04, mir: 0.2, lit: 1 }), over = F(fr, { bw: 2.1, fh: 1.5, ww: 1.98, wh: 1.38, sill: 0.06, glass, fr, mir: 0.25, lit: 1 });
    const p = (s, o) => [e.x + e.tx * s + e.tz * o, e.z + e.tz * s - e.tx * o], a = p(c - w / 2, 0.14), b = p(c + w / 2, 0.14);
    B.face(...a, ...b, g - 0.02, g + 2.45, leaf); if (h > 3) B.face(...a, ...b, g + 2.45, top, over);
    const n = Math.max(1, Math.round(w / 1.05));
    k.style(K.LIT, '#C9A868', 0.3);
    for (let j = 0; j < n; j++) { const q = p(c - w / 2 + (j + (j % 2 ? 0.16 : 0.84)) * w / n, 0.24); k.beam([q[0], g + 0.85, q[1]], [q[0], g + 1.35, q[1]], 0.05); }
    if (canopy) {
      const { out = 3, hex = '#3A3E41', h: hc = h + 0.1, t = 0.35, side = 1.2, legs } = canopy, q = on(e, c - w / 2 - side, c + w / 2 + side, 0, out), y = g + hc;
      slab(q, y, y + t, hex);
      k.style(K.LIT, '#FFE2B0', 0.9); k.cap(on(e, c - w / 2, c + w / 2, -0.5, out - 0.5), y - 0.02, false);
      if (legs) for (const s of [-1, 1]) { const f = p(c + s * (w / 2 + side - 0.4), out - 0.4); B.post(f[0], f[1], 0.25, G(...f) - 0.3, y, hex); stop(C(f[0], f[1], 0.2, 6), y, g - 1); }
      if (sign) { const f = p(c, out + 0.04); k.style(K.SIGN, sc, glow); k.text(sign, f[0], y + t / 2 + (sh > t ? sh / 2 + t / 2 : 0), f[1], [-e.tx, -e.tz], sh); }
    } else if (sign) { const f = p(c, 0.5); k.style(K.SIGN, sc, glow); k.text(sign, f[0], top + 0.55 + sh * 0.75, f[1], [-e.tx, -e.tz], sh); }
    return { e, c, g, top };
  }
  // cloth awnings on edge i: one per bay of `s` metres, w wide
  function awnings(r, i, s, w, y, hex, { out = 1.3, drop = 0.9, skip = [], o = 0 } = {}) {
    const e = k.edge(r, i), n = Math.max(1, Math.round(e.L / s));
    k.style(K.PLAIN, hex);
    for (let j = 0; j < n; j++) {
      if (skip.includes(j)) continue;
      const c = e.L * (j + 0.5) / n, p = (u, d, v) => [e.x + e.tx * u + e.tz * (d + o), v, e.z + e.tz * u - e.tx * (d + o)], q = Math.hypot(drop, out);
      const g = y ?? G(...[0, 2].map((t) => p(c, 1, 0)[t])) + 3.4, a = c - w / 2, b = c + w / 2;
      k.quad([p(a, out, g - drop), p(b, out, g - drop), p(b, 0, g), p(a, 0, g)], [e.tz * drop / q, out / q, -e.tx * drop / q], [[0, 0], [w, 0], [w, q], [0, q]]);
      k.quad([p(a, out, g - drop - 0.25), p(b, out, g - drop - 0.25), p(b, out, g - drop), p(a, out, g - drop)], [e.tz, 0, -e.tx], [[0, 0], [w, 0], [w, 0.25], [0, 0.25]]);
      k.quad([p(a, 0, g - 0.05), p(b, 0, g - 0.05), p(b, out, g - drop - 0.04), p(a, out, g - drop - 0.04)], [-e.tz * drop / q, -out / q, e.tx * drop / q], [[0, 0], [w, 0], [w, q], [0, q]]);
    }
  }
  // upright sign that stands out from edge i at `at`: letters one under the other on both sides
  function blade(r, i, at, str, y0, y1, d, hex, letter, glow = 1, o = 0.5) {
    const e = k.edge(r, i), c = e.L * at, q = on(e, c - 0.17, c + 0.17, -o, o + d), h = (y1 - y0) / (str.length + 0.3);
    slab(q, y0, y1, hex);
    const m = [e.x + e.tx * c + e.tz * (o + d / 2), e.z + e.tz * c - e.tx * (o + d / 2)];
    k.style(K.SIGN, letter, glow);
    for (const s of [-1, 1]) [...str].forEach((ch, j) => k.text(ch, m[0] + e.tx * s * 0.2, y1 - h * (j + 0.65), m[1] + e.tz * s * 0.2, [e.tz * s, -e.tx * s], Math.min(h * 0.72, d * 0.8)));
  }
  // gable or hip roof over rectangle ring (first edge = long side): eaves at y0, ridge at y1, hip: metres the ridge is short
  function roof(r, y0, y1, hex, hip = 0, kind = K.ROOF) {
    const p = (i) => [r[i * 2], r[i * 2 + 1]], L = Math.hypot(r[2] - r[0], r[3] - r[1]), m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const a = m(p(0), p(3), 0.5), b = m(p(1), p(2), 0.5), t = hip / L, e0 = m(a, b, t), e1 = m(b, a, t);
    k.style(kind, hex, 0.4);
    k.loft(r, y0, [...e0, ...e1, ...e1, ...e0], y1);
  }
  // A covered footbridge from a to b: kind 'tube' = half round glass with dark ribs on a white trough, 'box' = glass box.
  function bridge(ax, az, bx, bz, w, top, { kind = 'box', deck = '#E9E7E1', glass = '#3D4A50', h = 4, fr = '#E9E7E1', from = 0 } = {}) {
    const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, p = (s, o) => [ax + tx * s + tz * o, az + tz * s - tx * o];
    const strip = (o0, o1, s0 = 0, s1 = L) => ccw([...p(s0, o0), ...p(s1, o0), ...p(s1, o1), ...p(s0, o1)]), y = top - h;
    if (kind === 'tube') {
      const R = w / 2, N = 8, foot = y + 1.5;
      slab(strip(-R - 0.1, R + 0.1), y, y + 0.4, deck);
      for (const s of [-1, 1]) slab(strip(s * R - 0.12, s * R + 0.12), y + 0.4, foot, deck);
      const q = (i, r) => { const a = Math.PI * i / N; return [Math.cos(a) * r, foot + Math.sin(a) * (top - foot) * r / R]; };
      const n = Math.round(L / 1.5);
      k.style(K.GLASS, glass, 0.3);
      for (let i = 0; i < N; i++) { const [a0, h0] = q(i, R), [a1, h1] = q(i + 1, R), m = Math.PI * (i + 0.5) / N, nn = [tz * Math.cos(m), Math.sin(m), -tx * Math.cos(m)], [A, Z, D, E] = [p(0, a0), p(L, a0), p(L, a1), p(0, a1)]; k.quad([[A[0], h0, A[1]], [Z[0], h0, Z[1]], [D[0], h1, D[1]], [E[0], h1, E[1]]], nn, [[0, i], [L, i], [L, i + 1], [0, i + 1]]); }
      k.style(K.PLAIN, '#2A2D30');
      for (let j = 0; j <= n; j++) for (let i = 0; i < N; i++) { const [a0, h0] = q(i, R + 0.06), [a1, h1] = q(i + 1, R + 0.06), A = p(L * j / n, a0), D = p(L * j / n, a1); k.beam([A[0], h0, A[1]], [D[0], h1, D[1]], 0.16); }
    } else {
      const r = strip(-w / 2, w / 2), win = F(fr, { bw: 1.5, fh: 3, wh: 3, sill: 0, glass, fr, mull: 0.08, mir: 0.3, lit: 0.9 }), m = h > 3.2 ? 0.5 : 0.25;
      slab(r, y, y + m * 1.6, deck); B.wall(grow(r, -0.08), y + m * 1.6, top - m, win); slab(r, top - m, top, deck);
    }
    B.solid(strip(-w / 2, w / 2, from), top, y, { walkable: false });
  }

  // ============================================================ Peachtree Street from Truist Plaza to Andrew Young Boulevard
  open('north');
  {   // Truist Plaza: three granite gate houses, a ring of glass between them, the plain name board, the bronze with her disc
    const gran = '#AEB5BC', t = [997, 1322.6];
    for (const [x, z, nx, nz] of [[961, 1324, -1, 0], [997, 1286.8, 0, -1], [1033, 1324, 1, 0]]) {
      const q = rect(x - 5, x + 5, z - 5, z + 5), g = Math.min(G(x + nx * 6, z + nz * 6), G(x, z));
      B.body(q, g - 2, 42.2, flat(gran), '#8A9097', { own: { [k.side(q, nx, nz)]: F(gran, { bw: 10, fh: 42.2 - g + 2, ww: 6, wh: 9, sill: 2, panes: 6, rows: -9, glass: '#36424C', fr: '#C6CDD2', mir: 0.2, lit: 1 }) } });
      slab(grow(q, 0.3), 42.2, 43.2, '#9AA1A8');
      door(q, k.side(q, nx, nz), 0.5, 4, 2.9, { frame: '#8F969D', fr: '#6A5638' });
    }
    for (let i = 0; i < 40; i++) {   // the ring canopy, open to the south and at the gate houses
      const a = i / 40 * Math.PI * 2, b = (i + 1) / 40 * Math.PI * 2, m = (a + b) / 2, deg = (m * 180 / Math.PI + 360) % 90;
      if (deg < 9 || deg > 81) continue;
      const P = (u, r, y) => [t[0] + Math.cos(u) * r, y, 1323 + Math.sin(u) * r], g = G(t[0] + Math.cos(m) * 36, 1323 + Math.sin(m) * 36);
      if (g > 36) continue;
      k.style(K.GLASS, '#A9C0C6', 0.3); for (const up of [1, -1]) k.quad([P(a, 33.4, 39.4), P(b, 33.4, 39.4), P(b, 37, 38 + (up < 0 ? -0.05 : 0)), P(a, 37, 38 + (up < 0 ? -0.05 : 0))], [Math.cos(m) * 0.36 * up, 0.93 * up, Math.sin(m) * 0.36 * up], [[0, 0], [5, 0], [5, 4], [0, 4]]);
      k.style(K.PLAIN, '#E4E7E8'); k.beam(P(a, 37, 38), P(b, 37, 38), 0.16); k.beam(P(a, 33.4, 39.4), P(a, 37, 38), 0.12);
      if (i % 2) { const q = P(a, 36.6, 0); k.beam([q[0], g - 0.5, q[2]], [q[0], 38, q[2]], 0.18); stop(C(q[0], q[2], 0.16, 6), 38, g - 1); }
    }
    let g = G(950.5, 1352); slab(rect(950.2, 950.8, 1349, 1355), g + 1.5, g + 4, '#10102E'); for (const z of [1350, 1354]) { B.post(950.5, z, 0.9, g - 0.5, g + 1.5, '#8F949A', 0.9); } stop(rect(950, 951, 1349, 1355), g + 4, g - 1);
    for (const s of [-1, 1]) { k.style(K.SIGN, '#F4F6F8', 1.2); k.text('TRUIST', 950.5 + s * 0.34, g + 2.75, 1352, [0, -s], 1); }
    g = G(955, 1344); slab(C(955, 1344, 0.9, 8), g - 0.4, g + 0.9, '#8A8F94'); stop(C(955, 1344, 0.9, 8), g + 3.8, g - 1);   // Ballet Olympia, much simplified
    const D = (a, r) => [955, g + 2.7 + Math.sin(a) * r, 1344 + Math.cos(a) * r]; k.style(K.COPPER, '#3F4A44', 900);
    for (let i = 0; i < 12; i++) k.beam(D(i / 12 * 6.283, 1.15), D((i + 1) / 12 * 6.283, 1.15), 0.22);
    for (const [a, b, w] of [[[955, g + 0.9, 1344.2], [955, g + 1.9, 1343.7], 0.22], [[955, g + 1.9, 1343.7], [955, g + 2.9, 1344.1], 0.36], [[955, g + 2.9, 1344.1], [955, g + 3.9, 1344.8], 0.15], [[955, g + 1.9, 1343.7], [955, g + 1.7, 1342.6], 0.2], [[955, g + 2.95, 1344.1], [955, g + 3.3, 1344], 0.3]]) k.beam(a, b, w);
  }
  await pause();
  {   // 270 Peachtree, Coastal States, Capital City Club
    const a = plan('o74'), in270 = grow(rect(860, 883.8, 1391, 1432.4), -3), c = plan('o76');
    door(in270, 1, 0.5, 6, 3.2, { frame: '#D9D8D3' }); door(c, 3, 0.5, 5, 3.4, { frame: '#D9D0BE', canopy: { out: 2.6, hex: '#5A5F62' }, sign: '260', sh: 0.7 }); door(a, 3, 0.5, 4, 3, { frame: '#D6D4CE' });
    const brick = '#8A6B57', st = '#E4E2DC', m = [848, 1471, 886, 1471, 886, 1492, 848, 1492];
    B.body(m, 33, 43.2, F(st, { bw: 3.8, fh: 5.6, ww: 1.9, wh: 3.6, sill: 0.9, panes: 2, rows: -3, glass: '#3C4248', fr: '#EFEDE6', lit: 0.8 }), null, { v0: 37.6 }); B.belt(m, 0.3, 43, 43.6, st);
    B.body(m, 43.2, 60.6, F(brick, { bw: 3.8, fh: 4.3, ww: 1.5, wh: 2.5, sill: 0.8, panes: 2, rows: 3, glass: '#3C4248', fr: '#EDEBE4', lit: 0.6 }), '#E4E2DC'); B.belt(m, 1.1, 59.7, 60.8, '#EFEDE6'); B.belt(m, 0.3, 56.2, 56.6, st);
    B.body(rect(850, 885, 1473, 1483), 60.6, 64.8, flat('#B9A892'), '#E4E2DC'); B.body(rect(867, 873, 1474, 1484), 64.8, 68.7, flat('#B9A892'), '#E4E2DC');
    B.body([826, 1471, 848, 1471, 848, 1492, 826, 1492], 30, 43.8, F(brick, { bw: 3.7, fh: 4, ww: 1.5, wh: 2.2, sill: 0.9, panes: 2, rows: 2, glass: '#3C4248', fr: '#EDEBE4', lit: 0.4 }), '#CFCCC4'); B.body([849, 1492, 884, 1492, 884, 1496.5, 849, 1496.5], 33, 50, F(st, { bw: 3.5, fh: 6, ww: 1.8, wh: 4, sill: 0.8, panes: 2, rows: -3, glass: '#3C4248', fr: '#EFEDE6', lit: 0.7 }), '#E4E2DC', { v0: 38 });
    awnings(m, 1, 3.8, 2.2, null, '#2F5A44', { out: 1, skip: [2] }); door(m, 1, 0.5, 1.9, 3.2, { frame: '#F2F0EA', canopy: { out: 3, hex: '#2F5A44', side: 0.5, legs: true } });
  }
  await pause();
  {   // Hyatt, AmericasMart, 230 Peachtree
    const h = plan('o80'), a = plan('o94'); door(h, 3, 0.5, 7, 3.6, { frame: '#A58F79', canopy: { out: 5, hex: '#6E5F50', t: 0.8, side: 3 }, sign: 'HYATT REGENCY', sh: 0.62 }); door(h, 8, 0.4, 4, 3, { frame: '#A58F79' });
    awnings(a, 11, 8.6, 6.6, null, '#27408A', { out: 1.6, skip: [3], o: 0.1 });
    const e = k.edge(a, 11), c = e.L / 2, q = (s, o) => [e.x + e.tx * s + e.tz * o, e.z + e.tz * s - e.tx * o], g = G(...q(c, 2));   // the white half dome over the door
    const V = (i, j) => { const u = Math.PI * i / 10, v = Math.PI / 2 * j / 4, p = q(c - Math.cos(u) * 3.6 * Math.cos(v), Math.sin(u) * 3.6 * Math.cos(v)); return [p[0], g + 3.9 + Math.sin(v) * 3.1, p[1]]; };
    k.style(K.LIT, '#F1EEE8', 0.5); for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const u = Math.PI * (i + 0.5) / 10, v = Math.PI / 2 * (j + 0.5) / 4, o = Math.sin(u) * Math.cos(v), s = -Math.cos(u) * Math.cos(v); k.quad([V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)], [e.tx * s + e.tz * o, Math.sin(v), e.tz * s - e.tx * o], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    k.style(K.PLAIN, '#7E1F2E'); for (let i = 0; i < 10; i++) { const A = V(i, 0), D = V(i + 1, 0), u = Math.PI * (i + 0.5) / 10; k.quad([[A[0], g + 3.1, A[2]], [D[0], g + 3.1, D[2]], [D[0], g + 3.9, D[2]], [A[0], g + 3.9, A[2]]], [-e.tx * Math.cos(u) + e.tz * Math.sin(u), 0, -e.tz * Math.cos(u) - e.tx * Math.sin(u)], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    k.style(K.SIGN, '#F2EFE6', 1.2); const f = q(c, 3.75); k.text('BUILDING 1', f[0], g + 3.5, f[1], [-e.tx, -e.tz], 0.42); const f2 = q(c, 0.72); k.text('AMERICASMART', f2[0], g + 7.7, f2[1], [-e.tx, -e.tz], 0.8); door(a, 11, 0.5, 4.4, 3, { frame: '#E9E5DC' });
    const b2 = plan('m2w'), b3 = plan('o72'), low3 = grow(b3, -3); door(b2, 1, 0.55, 6, 3.4, { frame: '#CFC8BC', canopy: { out: 2.4, hex: '#3A3E41' }, sign: 'AMERICASMART BUILDING 2', sh: 0.5, sc: '#F2EFE6' }); door(low3, 13, 0.5, 6, 3.4, { frame: '#A68F78', sign: 'AMERICASMART BUILDING 3', sh: 0.5 });
    k.style(K.PLAIN, '#C3202C'); k.walls(C(634.6, 1521.4, 1.3, 14), 24, 78); stop(C(634.6, 1521.4, 1.3, 8), 78, 20);   // the red column
    const t = grow(plan('o96'), -2.6); door(t, 10, 0.5, 5, 3.4, { frame: '#E4E0D8', canopy: { out: 6, hex: '#F0EFEB', t: 0.3 }, sign: '230 PEACHTREE', sh: 0.3, sc: '#3A3E41' });
  }
  {   // the university library's glass link over Decatur Street, 6.5 m clear
    const r = ccw([974.8, 2437.9, 986.3, 2448.1, 972.3, 2463.7, 967.8, 2460.3, 954.6, 2460.8]), y = G(975, 2447) + 6.5; B.body(r, y, y + 18.5, F('#B9B2A6', { bw: 3, fh: 4.6, ww: 2.8, wh: 3.9, sill: 0.3, panes: 2, glass: '#4F6A74', fr: '#C9CCCB', mir: 0.35, lit: 0.4 }), '#A5A097'); B.lid(r, y, '#8F8B84', false); B.belt(r, 0.15, y, y + 0.5, '#C9C2B4');
    for (const [x, z] of [[973.4, 2440.4], [983.4, 2449], [969.4, 2459.6], [959.6, 2459.4]]) { const g = G(x, z); B.post(x, z, 0.7, g - 1, y, '#B9B2A6'); stop(C(x, z, 0.45, 6), y, g - 1); }
  }
  await pause();
  {   // Peachtree Center: red awnings between the white legs, the glass canopy over the sunken court
    for (const [o, list] of [['o103', [11, 5]], ['o102', [4, 10]]]) { const r = grow(plan(o), -2.6); for (const i of list) awnings(r, i, 7.5, 5.8, null, '#9E2430', { out: 1.5 }); }
    for (const [o, i] of [['o103', 11], ['o102', 4], ['o81', 12], ['o106', 12]]) door(grow(plan(o), -2.6), i, 0.35, 4, 3, { frame: '#CFC4B4', fr: '#3A3632' });
    const g = G(919, 1582.5), y = g + 4.6; for (const x of [917, 923]) for (const z of [1574.5, 1590.5]) { B.post(x, z, 0.3, g - 1, y, '#8FA0A8'); stop(C(x, z, 0.25, 6), y, g - 1); }
    slab(rect(915.5, 924.5, 1573.6, 1591.4), y, y + 0.22, '#9DB4BC', K.GLASS); B.solid(rect(915.5, 924.5, 1573.6, 1591.4), y + 0.22, y); k.style(K.PLAIN, '#7F929A'); for (const x of [916, 924]) k.beam([x, y + 0.2, 1573.6], [x, y + 0.2, 1591.4], 0.3);
    slab(rect(917, 917.25, 1576, 1589), g, g + 1.15, '#1E2427'); stop(rect(917, 917.25, 1576, 1589), g + 1.15, g - 1); k.style(K.SIGN, '#F2EFE6', 1); k.text('PEACHTREE CENTER', 916.95, g + 0.6, 1582.5, [0, 1], 0.6, { n: [-1, 0, 0] });
    const gh = rect(924, 935, 1582, 1586.2), h0 = G(929.5, 1584);   // the glass house over the escalators (height estimated)
    B.body(gh, h0 - 1, h0 + 3.6, F('#E4E0D8', { bw: 1.4, fh: 4.6, glass: '#6E8790', fr: '#D9DEE0', mull: 0.08, mir: 0.25, lit: 1 }), null); slab(grow(gh, 0.5), h0 + 3.6, h0 + 4, '#E4E7E8'); B.solid(grow(gh, 0.5), h0 + 4, h0 + 3.6);
    for (const [o, i, s] of [['o82', 4, 'MARQUIS ONE'], ['o82', 10], ['o63', 4], ['o63', 10, 'MARQUIS TWO']]) door(grow(plan(o), -3), i, 0.5, 5, 3.2, { frame: '#C9BEAC', sign: s, sh: 0.6, sc: '#5A5148', glow: 0.4 });
  }
  {   // Marriott: white pergola on the terrace, the drive-in; Hilton's canopy
    const m = plan('o83'); k.style(K.PLAIN, '#EFEDE8'); for (let x = 1119; x < 1206; x += 2.9) k.beam([x, 51.3, 1383.2], [x, 51.3 - (x - 1118) * 0, 1426], 0.55); for (const z of [1385.6, 1400, 1412, 1424]) k.beam([1118, 50.7, z], [1206, 50.7, z], 0.6);
    for (let x = 1120; x < 1205; x += 14) for (const z of [1385.6]) k.beam([x, 50, z], [x, 50.7, z], 0.6);
    door(m, 4, 0.5, 9, 3.8, { frame: '#DDD8CD', canopy: { out: 7, hex: '#EFEDE8', t: 0.9, side: 5, legs: true }, sign: 'MARRIOTT MARQUIS', sh: 0.6, sc: '#9C1B2E' }); door(m, 0, 0.35, 5, 3.2, { frame: '#DDD8CD', canopy: { out: 3, hex: '#EFEDE8' } });
    door(plan('o85'), 5, 0.4, 8, 3.8, { frame: '#CFC6B6', canopy: { out: 7, hex: '#E6E0D4', t: 0.9, side: 4, legs: true }, sign: 'HILTON', sh: 0.7, sc: '#1F3F7A' });
  }
  await pause();

  // ============================================================ footbridges
  {
    const gold = { deck: '#D3C2AC', glass: '#6E5A35', fr: '#4A4036', h: 4.4 };
    bridge(755, 1632, 775, 1632, 4, 90.7, { deck: '#4A4640', glass: '#5B4C33', fr: '#3A3632', h: 8 }); bridge(756, 1592.5, 775, 1592.5, 3.5, 94.8, { deck: '#4A4640', glass: '#5B4C33', fr: '#3A3632' });
    for (const y of [100.9, 94.6, 88.3]) bridge(756, 1568, 775, 1568, 4, y, gold); bridge(756, 1561, 775, 1561, 4, 87, gold);
    bridge(756, 1592.5, 775, 1592.5, 4, 49.5, { deck: '#EDEBE5', glass: '#3A3A38', fr: '#3A3632' });   // the white one over the pavement, named on both sides
    for (const [x, y] of [[654, 74.2], [685, 67.1], [719.5, 84.4]]) bridge(x, 1498, x, 1521, 5, y, { deck: '#C9B096', glass: '#26292C', fr: '#3A3632', h: 4.6 });
    bridge(891, 1569.5, 914, 1569.5, 3, 118.2, { deck: '#E6E6E2', glass: '#9DB4BC', fr: '#F0F0EC', h: 3 });
    bridge(993, 1503, 993, 1524, 4, 41.5, { kind: 'tube' }); bridge(1057, 1503, 1031, 1526, 4, 39, { kind: 'tube' });
    bridge(1036, 1416.5, 1058, 1416.5, 4, 41.6, { kind: 'tube' });
    bridge(1032, 1551, 1060, 1549.8, 4, 40.2, { kind: 'tube' }); bridge(1060, 1549.8, 1227, 1543, 4, 40.2, { deck: '#EDEBE5', glass: '#4A565C' });
    for (const x of [1085, 1112, 1139, 1166, 1193]) { const z = 1549.8 - (x - 1060) * 6.8 / 167, g = G(x, z); if (g < 34) { slab(C(x, z, 0.55, 10), g - 1, 36.3, '#DAD6CC'); stop(C(x, z, 0.55, 8), 36.3, g - 2); } }
    bridge(1037, 1323.5, 1058, 1323.5, 5, 38.5, { deck: '#A4ABB4', glass: '#2A333C', fr: '#8A9097' }); bridge(1087, 1362, 1087, 1384.5, 3.5, 37.6, { kind: 'tube' });
    bridge(1204, 1450.5, 1250, 1450.5, 4, 32, { h: 4.2 }); bridge(799, 1767, 783, 1781, 4, 63.1, { deck: '#CDBFA9', glass: '#5A5248', fr: '#8C8279' });
    bridge(896.5, 2172.5, 906, 2183, 3, 47.7, { deck: '#D6D7D6', glass: '#4A5A66', fr: '#9AA3A8' }); bridge(774, 1660, 800, 1650, 4, 50.1, { deck: '#4B5054', glass: '#252B30', fr: '#3A4046' });
    const y = G(1040, 1893) + 6; k.style(K.PLAIN, '#23282B');   // steel truss from the Georgia-Pacific garage
    for (const z of [1891.2, 1894.8]) { for (const h of [0, 3]) k.beam([1028, y + h, z], [1052, y + h, z], 0.3); for (let i = 0; i < 8; i++) { const x = 1028 + i * 3; k.beam([x, y, z], [x + 3, y + 3, z], 0.16); k.beam([x, y, z], [x, y + 3, z], 0.16); } }
    slab(rect(1028, 1052, 1891, 1895), y - 0.15, y + 0.15, '#5A5F62'); B.solid(rect(1028, 1052, 1891, 1895), y + 3.1, y - 0.2, { walkable: false });
  }
  await pause();

  // ============================================================ north edge and the east side
  {
    door(plan('o13'), 1, 0.5, 5, 3.2, { frame: '#BFB39E', sign: 'PEACHTREE SUMMIT', sh: 0.5, sc: '#4A443B', glow: 0.5 }); door(plan('o11'), 10, 0.5, 4, 3.4, { frame: '#C9CCCE', canopy: { out: 2.6, hex: '#3A3E41' }, sign: 'TWELVE', sh: 0.6 }); door(plan('o11'), 2, 0.5, 5, 3.4, { frame: '#C9CCCE' });
    door(plan('o8'), 29, 0.5, 6, 3.8, { frame: '#E4E2DC', canopy: { out: 4, hex: '#3A3E41' }, sign: 'JW MARRIOTT', sh: 0.5 }); door(plan('o7'), 12, 0.5, 6, 3.6, { frame: '#9DA1A4' }); door(plan('o7'), 6, 0.5, 6, 3.6, { frame: '#9DA1A4', canopy: { out: 2.4, hex: '#6A6F72' } }); door(plan('o32'), 9, 0.5, 6, 3.6, { frame: '#A9ADB0', canopy: { out: 2.6, hex: '#6A6F72' } });
    for (const at of [0.25, 0.6]) door(plan('o446'), 43, at, 5, 3.2, { frame: '#C9B39B', canopy: { out: 4, hex: '#B3262E', t: 0.6, legs: true }, sign: at < 0.5 ? 'GRADY' : undefined, sh: 0.5 });
    // Sacred Heart: brick, two octagonal towers with green copper caps, front to the west
    const br = '#A5503C', W = { bw: 4.6, fh: 9, ww: 1.8, wh: 5.4, sill: 2, panes: 2, rows: -4, glass: '#4F4A44', fr: '#8A4636', lit: 0.5 }, nave = rect(1062, 1105, 1195.5, 1213.2);
    B.body(nave, 22, 34.7, F(br, W), null, { v0: 25 }); roof([1061.5, 1194.9, 1105, 1194.9, 1105, 1213.8, 1061.5, 1213.8], 34.7, 41.3, '#5E4A44'); B.solid(rect(1062, 1105, 1199, 1210), 38, 34); k.style(K.PLAIN, br); for (const x of [1062, 1105]) k.quad([[x, 34.7, 1195.5], [x, 34.7, 1213.2], [x, 41.1, 1204.35], [x, 41.1, 1204.35]], [x < 1080 ? -1 : 1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    B.body([1063, 1182.4, 1106, 1187, 1106, 1195.5, 1063, 1195.5], 22, 32, F(br, { bw: 4, fh: 4.4, ww: 1.4, wh: 2.6, sill: 1, panes: 2, rows: -3, glass: '#4F4A44', fr: '#8A4636', lit: 0.4 }), '#6E5A50', { v0: 25 });
    const oct = (x, z, r) => circle(x, z, r, 8);
    for (const [z, top] of [[1198, 60.4], [1211.4, 57.6]]) { const t = oct(1064, z, 3.6), y = top - 11; B.body(t, 22, y, F(br, { bw: 2.75, fh: 6.2, ww: 1.1, wh: 3.8, sill: 1.4, rows: -3, glass: '#3A3632', fr: '#8A4636', lit: 0.3 }), null, { v0: 25 }); for (const h of [34.7, y - 6, y]) B.belt(t, 0.25, h - 0.3, h + 0.25, '#B5624C'); k.style(K.COPPER, '#A8C4B8', 900); k.pyramid(oct(1064, z, 4.2), y + 0.2, top - 1.4); k.style(K.PLAIN, '#D9D6CF'); k.beam([1064, top - 1.6, z], [1064, top, z], 0.12); k.beam([1064, top - 0.6, z - 0.4], [1064, top - 0.6, z + 0.4], 0.1); }
    const f = rect(1061.2, 1062, 1201.4, 1208), i = k.side(f, -1, 0); B.wall(f, 22, 38, flat('#B5624C')); B.solid(f, 38, 22); for (const at of [0.2, 0.5, 0.8]) { const a = rect(1061.05, 1061.2, 1201.4 + at * 6.6 - 0.95, 1201.4 + at * 6.6 + 0.95), g = G(1059.5, 1204.7); B.wall(a, g, g + 3.6, F('#B5624C', { bw: 1.9, fh: 3.6, ww: 1.5, wh: 3.3, sill: 0, panes: 2, rows: -2, glass: '#5A3A2A', fr: '#3A2A20', lit: 0.2, mir: 0.02 })); }
    k.style(K.LIT, '#C9B48A', 0.5); const R = (a, r) => [1061.0, 33 + Math.sin(a) * r, 1204.7 + Math.cos(a) * r]; for (let j = 0; j < 16; j++) { const a = j / 8 * Math.PI, b = (j + 1) / 8 * Math.PI; k.style(K.PLAIN, '#4F4A5A'); k.quad([R(0, 0), R(a, 2.5), R(b, 2.5), R(0, 0)], [-1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); k.style(K.PLAIN, '#D9A890'); k.beam(R(a, 2.5), R(b, 2.5), 0.25); if (j % 2) k.beam(R(a, 0.6), R(a, 2.5), 0.12); } void i;
  }
  await pause();
  {   // First Congregational Church, freight depot of 1869, College of Law
    const yb = '#B98A45', tile = '#C0552F', g = 26.4, w = F(yb, { bw: 4.6, fh: 8.4, ww: 1.9, wh: 5.4, sill: 2, panes: 2, rows: -4, glass: '#4F4A44', fr: '#E4DCC8', lit: 0.5 });
    B.body(rect(1222, 1244.4, 1904.2, 1914.3), 23, 34.8, w, '#A9A59B', { v0: g }); B.body(rect(1224.9, 1257, 1914.2, 1930), 23, 34.8, w, '#A9A59B', { v0: g }); B.belt(rect(1224.9, 1257, 1914.2, 1930), 0.3, 34.4, 34.9, '#E4DCC8');
    roof([1229.5, 1903.6, 1241.5, 1903.6, 1241.5, 1930.6, 1229.5, 1930.6].map((v, i, a) => a[(i + 2) % 8]), 34.8, 40.7, tile, 3); roof([1224.4, 1915, 1257.4, 1915, 1257.4, 1925, 1224.4, 1925], 34.8, 39.6, tile, 4);
    const t = rect(1222, 1229, 1923.6, 1930.2); B.body(t, 23, 38.4, F(yb, { bw: 3.3, fh: 5, ww: 1, wh: 2.6, sill: 1, rows: -2, glass: '#4F4A44', fr: '#E4DCC8', lit: 0.4 }), '#B5794A', { v0: g }); B.belt(t, 0.35, 38, 38.6, '#E4DCC8'); for (const x of [1222.5, 1225.5, 1228.5]) for (const z of [1924.1, 1929.7]) B.post(x, z, 0.8, 38.4, 42.6, yb); slab(grow(t, 0.2), 42.6, 43.2, '#E4DCC8'); k.style(K.ROOF, tile, 0.3); k.pyramid(grow(t, 0.8), 43.2, 45.9); B.solid(t, 44, 38); door(rect(1222, 1257, 1914.2, 1930), 2, 0.5, 2.2, 3.4, { frame: '#E4DCC8', fr: '#5A3A2A' });
    const d = plan('o431'), q = ccw([d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7]]); B.body(q, 28, 35.8, F('#7A4038', { bw: 5, fh: 5.2, ww: 1.9, wh: 3.4, sill: 0.6, panes: 2, rows: -4, glass: '#4A5056', fr: '#EDEAE2', mull: 0.1, lit: 0.8 }), null, { v0: 30.5 }); B.belt(q, 0.6, 35.3, 35.9, '#E4E0D6'); B.solid(grow(q, -4), 38.5, 35); const o = grow(q, 0.8); roof(Math.hypot(o[2] - o[0], o[3] - o[1]) > 60 ? o : [...o.slice(2), ...o.slice(0, 2)], 35.9, 40.2, '#8A8F96', 9); for (const s of [0.3, 0.7]) { const x = 836 + (s - 0.5) * 60, z = 2563 + (s - 0.5) * 39; B.post(x, z, 1.1, 38, 42.2, '#7A4038'); } door(q, 0, 0.5, 2.2, 3.4, { frame: '#E4E0D6', fr: '#3A2A24' });
    const l = plan('o191'), cw = F('#5B86A5', { bw: 1.6, fh: 4.4, glass: '#4F7896', sp: '#5B86A5', fr: '#C9D3DA', mull: 0.06, mir: 0.45, lit: 0.7 }), lime = F('#D9D6CE', { bw: 4, fh: 4.4, ww: 3.4, wh: 1.7, sill: 1.2, panes: 3, glass: '#4A5A66', fr: '#AEB4B8', mir: 0.25, lit: 0.4 });
    B.body(l, 33, 74.8, lime, '#A9ABA9', { v0: 39, own: { 4: cw, 5: cw, 6: cw, 7: cw } }); const roofR = grow(l, 0.2); slab(ccw([903.5, 2011.5, 914, 1966, 921, 1969, 918, 2011.5]), 74.8, 75.6, '#E9EBEC'); B.belt(roofR, 0.1, 73.9, 75.1, '#E4E2DC'); B.body(rect(931, 960, 1965, 1980), 74.8, 78.7, rib('#C9CCCC', 1), '#A9ABA9'); B.body(rect(935, 960, 1985, 2004), 74.8, 78.7, rib('#C9CCCC', 1), '#A9ABA9');
    door(l, 5, 0.6, 5, 3.6, { frame: '#C9D3DA', canopy: { out: 3, hex: '#E9EBEC', t: 0.25 }, sign: 'COLLEGE OF LAW', sh: 0.55, sc: '#2A3A4A', glow: 0.5 });
  }
  await close('north');

  // ============================================================ from the Westin to Woodruff Park
  open('south');
  {
    const w = plan('o95'), p = plan('o143'), gp = plan('o193'), r = plan('o142'), m = rect(832, 888.4, 1704.6, 1783.8), l = plan('o139');
    door(w, 0, 0.5, 8, 4, { frame: '#A79F92', canopy: { out: 5, hex: '#22282D', t: 0.7, side: 3 }, sign: 'WESTIN', sh: 0.6 }); door(w, 2, 0.4, 6, 3.4, { frame: '#A79F92' });
    // 191: a porch of four pairs of piers, bronze lamps, on both streets
    for (const [i, at] of [[4, 0.5], [10, 0.5]]) {
      const e = k.edge(p, i), c = e.L * at, q = (s, o) => [e.x + e.tx * s + e.tz * o, e.z + e.tz * s - e.tx * o], g = Math.min(G(...q(c - 8, 1.5)), G(...q(c + 8, 1.5))), y = g + 9.5;
      for (const s of [-10.4, -8.8, -4.6, -3.2, 3.2, 4.6, 8.8, 10.4]) { const x = on(e, c + s - 0.55, c + s + 0.55, 0, 1.5); slab(x, g - 1.5, y, '#DDD3C8'); slab(grow(x, 0.12), g - 1.5, g + 1.2, '#CFC4B7'); stop(x, y, g - 2); }
      slab(on(e, c - 11.4, c + 11.4, 0, 1.8), y, y + 1.6, '#E4DACF'); k.style(K.SIGN, '#8A7A66', 0.5); const f = q(c, 1.84); k.text('191 PEACHTREE', f[0], y + 0.8, f[1], [-e.tx, -e.tz], 0.75);
      for (const s of [-2.2, 2.2, -5.8, 5.8]) { const a = q(c + s, 0.75); k.style(K.LIT, '#E9B765', 1.3); k.box(C(a[0], a[1], 0.28, 8), g + 3.6, g + 5.4); k.style(K.PLAIN, '#6A5638'); k.pyramid(C(a[0], a[1], 0.34, 8), g + 5.4, g + 6); k.box(C(a[0], a[1], 0.2, 8), g + 3.2, g + 3.6); }
      door(p, i, at, 4.2, 5, { frame: '#E4DACF', fr: '#B08A45' });
    }
    await pause();
    door(gp, 6, 0.5, 8, 4.5, { frame: '#B5958C', sign: '133 PEACHTREE', sh: 0.8, sc: '#5A4A45', glow: 0.4 }); door(gp, 5, 0.8, 4, 3.2, { frame: '#B5958C' });
    for (const [x, z] of [[869, 1899], [863, 1904]]) { const g = G(x, z); slab(C(x, z, 2.6, 20), g - 0.6, g + 0.5, '#BFA19A'); k.style(K.GLASS, '#7FA9B4', 0.2); k.cap(C(x, z, 2.2, 20), g + 0.52); k.style(K.PLAIN, '#E8F2F5'); k.pyramid(C(x, z, 0.3, 6), g + 0.5, g + 2); stop(C(x, z, 2.6, 12), g + 0.5, g - 1); }
    door(r, 10, 0.5, 4, 3.6, { frame: '#CDBBAC', fr: '#A8854A', canopy: { out: 4, hex: '#7C2A2E', t: 0.5, side: 1 }, sign: 'THE RITZ-CARLTON', sh: 0.42, sc: '#E9D8A6' }); for (const i of [9, 11, 6]) awnings(r, i, 6.6, 4.4, null, '#7C2A2E', { out: 1, o: 0.05 });
    door(m, 1, 0.5, 5.4, 3.6, { frame: '#CFC2AE', canopy: { out: 2.4, hex: '#2E3437', side: 0.6 }, sign: '200 PEACHTREE', sh: 0.5 }); blade(m, 1, 0.06, '200', 57, 74, 2.6, '#5A2A35', '#EDE7DC', 0.9);
    for (const at of [0.13, 0.9]) door(m, 2, at, 4, 3.2, { frame: '#CFC2AE' });
    door(l, 0, 0.5, 2.1, 3, { frame: '#E4DDD5', fr: '#23262A' }); const e = k.edge(l, 0), g = G(890, 1812);
    slab(on(e, 2, e.L - 2, 0, 1.8), g + 4.6, g + 4.8, '#2C2F32'); slab(on(e, 1.4, e.L - 1.4, 0, 2.4), g + 7.4, g + 7.6, '#3A3D40'); k.style(K.PLAIN, '#23262A'); const q = (s, o) => [e.x + e.tx * s + e.tz * o, e.z + e.tz * s - e.tx * o]; for (let s = 2; s <= e.L - 2; s += 0.5) { const a = q(s, 1.75); k.beam([a[0], g + 4.8, a[1]], [a[0], g + 5.8, a[1]], 0.04); } for (const h of [5.8, 7.4]) { const a = q(2, 1.75), b = q(e.L - 2, 1.75); if (h < 6) k.beam([a[0], g + h, a[1]], [b[0], g + h, b[1]], 0.07); } for (const s of [2.2, 7, 12, e.L - 2.2]) { const a = q(s, 2.2); k.beam([a[0], g + 4.8, a[1]], [a[0], g + 7.4, a[1]], 0.1); }
    blade(l, 0, 0.04, 'ELLIS', 55, 66, 1.5, '#F2F0EC', '#4A4B50', 0.4, 0.5);
  }
  await pause();
  {
    const a = grow(plan('o184'), -4.5), c = plan('o190'), f = plan('o231'), h = plan('o186'), j = plan('o221'), u = plan('o288');
    for (const i of [0, 2]) door(a, i, 0.5, 8, 3.6, { frame: '#453E39' });
    const d = door(c, 5, 0.35, 3.4, 5.4, { frame: '#E6E1DB', fr: '#A8854A', sign: 'CANDLER', sh: 0.6, sc: '#8A8378', glow: 0.5 });
    { const { e, c: s0, g } = d, q = (s, o) => [e.x + e.tx * s + e.tz * o, e.z + e.tz * s - e.tx * o]; for (const s of [-2.9, 2.9]) { const p = q(s0 + s, 0.5); slab(C(p[0], p[1], 0.42, 10), g - 0.5, g + 5.6, '#EFEBE5'); } slab(on(e, s0 - 3.6, s0 + 3.6, 0, 1.1), g + 6.6, g + 7.1, '#E6E1DB'); for (const s of [-4.6, 4.6]) { const p = q(s0 + s, 0.4), t = q(s0 + s, 2.6); k.style(K.PLAIN, '#D9D6CF'); k.beam([p[0], g + 7, p[1]], [t[0], g + 10, t[1]], 0.09); } }
    door(h, 3, 0.5, 4, 3.4, { frame: '#DEDAD0', canopy: { out: 3, hex: '#9DB4BC', t: 0.18 } }); door(f, 0, 0.5, 2.2, 3.4, { frame: '#EDEAED', sign: 'FLATIRON', sh: 0.42, sc: '#4A4B50', glow: 0.5 });
    for (const i of [0, 6]) B.piers(f, 3.6, 0.6, 0.45, 35, 45, '#EDEAED'); door(j, 6, 0.5, 4, 5.2, { frame: '#EBE9E4', fr: '#A8854A', sign: 'HEALEY BUILDING', sh: 0.5, sc: '#4A4238', glow: 0.5 }); door(j, 0, 0.5, 4, 4.2, { frame: '#EBE9E4', fr: '#A8854A' });
    const g = G(881, 2244.6), n = [888.6 - 6.05, 2244.6]; k.style(K.LIT, '#C9CAC7', 0.1); const z = rect(n[0] - 0.5, n[0] + 1, 2242.6, 2246.6); slab(z, g - 0.5, g + 4.4, '#D3D3CF'); door(z, k.side(z, -1, 0), 0.5, 2.2, 3.4, { frame: '#C9CAC7', sign: 'THE HURT BUILDING', sh: 0.26, sc: '#3A3E42', glow: 0.5 }); stop(z, g + 4.4, g - 1);
    door(plan('o233'), 5, 0.5, 5, 3.2, { frame: '#CFCEC8' }); door(grow(plan('o233'), -2.8), 11, 0.5, 5, 3.2, { frame: '#CFCEC8' });
    const k25 = grow(plan('park'), -3.4); door(k25, 3, 0.5, 5, 3.2, { frame: '#D6D7D6', fr: '#8A9097', sign: 'GEORGIA STATE UNIVERSITY', sh: 0.5, sc: '#1F3F7A', glow: 0.5 }); door(k25, 1, 0.4, 4, 3.2, { frame: '#D6D7D6', fr: '#8A9097' });
  }
  await pause();

  // ============================================================ Five Points, Fairlie-Poplar, the library
  {
    const r = plan('o185'), hi = plan('p185b'), con = F('#A59F98', { bw: 4.6, fh: 3.4, glass: '#A59F98', fr: '#7F7970', mull: 0.07, mir: 0, lit: 0 }), big = F('#A59F98', { bw: 7.5, fh: 7, ww: 4, wh: 3, sill: 2, panes: 2, glass: '#3C4248', fr: '#55595C', mir: 0.25, lit: 0.6 });
    const base = grow(r, -4), long = {}; for (const i of [3, 9]) long[i] = big;
    B.body(base, 32, 46, F('#8F8980', { bw: 6, fh: 4.6, ww: 4.6, wh: 3.4, sill: 0.4, panes: 3, glass: '#3C4248', lit: 0.8 }), null, { v0: 36 }); B.lid(r, 46, '#8F8980', false); B.body(r, 46, 68, con, '#8F8B84', { own: long });
    const t = grow(hi, 0.35); k.style(K.PLAIN, '#8F8980'); k.cap(t, 60.5, false); B.wall(t, 60.5, 75.8, con, { own: { 0: big } }); B.lid(t, 75.8, '#8F8B84'); B.solid(t, 75.8, 60.5);
    k.style(K.WIN, '#A59F98', F('#A59F98', { bw: 2.6, fh: 4.4, glass: '#2E3438', fr: '#1E2224', mull: 0.1, lit: 0.8 }).row + 0.3); k.panel(r, 8, 6, 33, 52, 56.4, 0.15); door(base, 9, 0.7, 6, 3.2, { frame: '#A59F98', sign: 'CENTRAL LIBRARY', sh: 0.7, sc: '#F2EFE6' });
    for (const i of [8, 9, 10]) { const e = k.edge(r, i); for (const a of [0.12, 0.5, 0.88]) { const q = on(e, e.L * a - 1, e.L * a + 1, 2.4, -0.8); slab(q, 32, 46, '#A59F98'); stop(q, 46, 30); } }
  }
  await pause();
  {   // Olympia Building: the round sign is a plain red disc here
    const r = plan('o282'), cream = '#D8D4CB'; B.body(r, 31, 38.6, F('#CFCAC0', { bw: 4.4, fh: 4.6, ww: 3.8, wh: 3.3, sill: 0.4, panes: 2, glass: '#2E3438', lit: 1 }), null, { v0: 34 }); B.body(r, 38.6, 44.2, F(cream, { bw: 4.4, fh: 5.6, ww: 2.9, wh: 2.6, sill: 1.5, panes: 3, glass: '#3A3E42', fr: '#EFEDE6', lit: 0.5 }), '#B5B2AB'); B.belt(r, 0.35, 38.1, 38.7, cream); B.belt(r, 0.45, 44, 44.9, '#E4E0D6');
    awnings(r, 1, 8.8, 6, null, '#5A5F63', { out: 1.2 }); door(r, 0, 0.5, 2.1, 3, { frame: cream });
    const x = 717.5, z = 2246.5, n = [-0.86, 0.5], t = [0.5, 0.86], p = (u, o, y) => [x + t[0] * u + n[0] * o, y, z + t[1] * u + n[1] * o], N = 32;
    for (const s of [-1, 1]) {
      const nn = [n[0] * s, 0, n[1] * s], o = 0.55 * s;
      k.style(K.LIT, '#C8203A', 0.85); for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, c = p(0, o, 56.6); k.quad([c, p(Math.cos(a) * 4.5, o, 56.6 + Math.sin(a) * 4.5), p(Math.cos(b) * 4.5, o, 56.6 + Math.sin(b) * 4.5), c], nn, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
      k.style(K.LIT, '#F25A5E', 2); for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; k.beam(p(Math.cos(a) * 4.5, o, 56.6 + Math.sin(a) * 4.5), p(Math.cos(b) * 4.5, o, 56.6 + Math.sin(b) * 4.5), 0.16); if (i % 2) k.beam(p(Math.cos(a) * 1.6, o * 1.1, 56.6 + Math.sin(a) * 1.6), p(Math.cos(a) * 4, o * 1.1, 56.6 + Math.sin(a) * 4), 0.06); }
      const board = (u, y0, y1, d) => k.quad([p(-u * s, d * s, y0), p(u * s, d * s, y0), p(u * s, d * s, y1), p(-u * s, d * s, y1)], nn, [[0, 0], [2 * u, 0], [2 * u, y1 - y0], [0, y1 - y0]]);
      k.style(K.PLAIN, '#17191B'); board(1.1, 50.9, 52.1, 0.63); board(2.7, 46.6, 49.8, 0.63); k.style(K.SIGN, '#FFB84A', 1.6); k.text('FIVE POINTS', x + n[0] * 0.68 * s, 48.2, z + n[1] * 0.68 * s, [t[0] * s, t[1] * s], 0.6);
    }
    const box = (u, y0, y1, hex, g = 0.3) => { const q = [p(-u, -0.5, 0), p(u, -0.5, 0), p(u, 0.5, 0), p(-u, 0.5, 0)].flatMap((v) => [v[0], v[2]]); slab(ccw(q), y0, y1, hex, K.LIT, g); }; box(1.4, 50.6, 52.4, '#C8203A', 0.8); box(3.1, 46.2, 50.2, '#C8203A', 0.8);
    k.style(K.PLAIN, '#B9BCBE'); for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, A = [Math.cos(a) * 4.5, Math.sin(a) * 4.5], D = [Math.cos(b) * 4.5, Math.sin(b) * 4.5], m = (a + b) / 2; k.quad([p(A[0], -0.55, 56.6 + A[1]), p(D[0], -0.55, 56.6 + D[1]), p(D[0], 0.55, 56.6 + D[1]), p(A[0], 0.55, 56.6 + A[1])], [t[0] * Math.cos(m), Math.sin(m), t[1] * Math.cos(m)], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    k.style(K.PLAIN, '#6E7376'); for (const u of [-2.2, 2.2]) for (const o of [-0.4, 0.4]) { const q = p(u, o, 44.5); k.beam(q, [q[0], 47, q[2]], 0.2); }
  }
  await pause();
  {   // Tuttle courthouse: an Italian palace round a court
    const r = plan('o218'), gr = '#D9CFC5'; B.body(r, 34, 44, F('#CFC4B8', { bw: 3.6, fh: 7, ww: 1.9, wh: 4.6, sill: 1, panes: 2, rows: -4, glass: '#4A4E50', fr: '#5A5F60', lit: 0.7 }), null, { v0: 37.6 }); B.belt(r, 0.35, 43.6, 44.4, gr);
    B.lid(r, 50, '#A9A79F'); B.solid(r, 50, 44); const [a, b, c, d] = [0, 1, 2, 3].map((i) => [r[i * 2], r[i * 2 + 1]]), W = 17, U = [(b[0] - a[0]) / 56.3, (b[1] - a[1]) / 56.3], V = [(d[0] - a[0]) / 59.3, (d[1] - a[1]) / 59.3], q = (u, v) => [a[0] + U[0] * u + V[0] * v, a[1] + U[1] * u + V[1] * v];
    B.wall(r, 44, 50, F(gr, { bw: 3.6, fh: 6, ww: 1.5, wh: 3.4, sill: 1, panes: 2, rows: 3, glass: '#4A4E50', fr: '#EDE8DF', lit: 0.4 }));
    const pal = F(gr, { bw: 3.6, fh: 4.5, ww: 1.4, wh: 2.5, sill: 0.9, panes: 2, rows: 3, glass: '#4A4E50', fr: '#EDE8DF', lit: 0.4 });
    for (const [u0, u1, v0, v1, long] of [[0, 56.3, 0, W], [56.3 - W, 56.3, 0, 59.3, 1], [0, 56.3, 59.3 - W, 59.3]]) {
      const z = (g) => long ? [...q(u1 + g, v0 - g), ...q(u1 + g, v1 + g), ...q(u0 - g, v1 + g), ...q(u0 - g, v0 - g)] : [...q(u0 - g, v0 - g), ...q(u1 + g, v0 - g), ...q(u1 + g, v1 + g), ...q(u0 - g, v1 + g)];
      const w = ccw(z(0)); B.wall(w, 50, 59, pal); B.solid(w, 62, 50); B.belt(w, 1.5, 58.9, 59.5, '#CBBFB2'); roof(ccw(z(1.6)), 59.5, 65.4, '#5F7A4E', W / 2);
    }
    for (const [x, z] of [[668, 2002], [641, 2026]]) { k.style(K.COPPER, '#A8C4B8', 900); k.box(rect(x - 1.6, x + 1.6, z - 1.6, z + 1.6), 62, 67); k.pyramid(rect(x - 2, x + 2, z - 2, z + 2), 67, 69); }
    door(r, 1, 0.5, 2.4, 4.4, { frame: gr, fr: '#6A5638' }); for (const at of [0.44, 0.56]) { const e = k.edge(r, 1), c = e.L * at, x = e.x + e.tx * c + e.tz * 0.6, z = e.z + e.tz * c - e.tx * 0.6, g = G(x, z); k.style(K.LIT, '#FFE0A8', 1.4); k.box(C(x, z, 0.22, 6), g + 3, g + 3.8); k.style(K.PLAIN, '#23262A'); k.pyramid(C(x, z, 0.28, 6), g + 3.8, g + 4.2); k.box(C(x, z, 0.16, 6), g + 2.8, g + 3); }
    // doors of the towers round Five Points
    door(plan('o281'), 2, 0.5, 5, 3.4, { frame: '#BFC2C2', canopy: { out: 2, hex: '#6A6F72' }, sign: '34 PEACHTREE', sh: 0.5 }); const w = plan('o280'); door(w, 3, 0.5, 3.2, 3.6, { frame: '#B98F74', fr: '#8A6A3A', canopy: { out: 1.8, hex: '#8A6A3A', t: 0.6 }, sign: 'WILLIAM-OLIVER', sh: 0.42, sc: '#F0DCA8' }); awnings(w, 3, 5.6, 4.4, null, '#1F2A4A', { skip: [2], out: 1.1 });
    door(plan('o276'), 4, 0.5, 6, 3.6, { frame: '#DCDAD4' }); door(plan('o212'), 2, 0.4, 5, 3.6, { frame: '#C4B7A5' }); door(plan('o210'), 2, 0.5, 4, 3.2, { frame: '#E6E3DD' }); door(plan('o161'), 2, 0.5, 6, 4, { frame: '#B9A9A2', canopy: { out: 2.4, hex: '#3A3E41' } });
    const e = k.edge(plan('att'), k.side(plan('att'), 0, 1)); B.sign(plan('att'), 0, 1, 'AT&T', 92, 3, '#4A5A66', 0.8); void e;
    const lt = [632, 2379], g = G(...lt); k.style(K.LIT, '#C9CCCE', 0.25);   // light tower of Underground Atlanta
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.beam([lt[0] + sx * 2.2, g - 0.5, lt[1] + sz * 2.2], [lt[0] + sx * 1.1, g + 37, lt[1] + sz * 1.1], 0.3);
    for (let i = 0; i < 9; i++) { const h = g + 1 + i * 4, d = 2.2 - 1.1 * i / 9.2, f = 2.2 - 1.1 * (i + 1) / 9.2; for (const [p, o] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { k.beam([lt[0] + p[0] * d, h, lt[1] + p[1] * d], [lt[0] + o[0] * d, h, lt[1] + o[1] * d], 0.14); k.beam([lt[0] + p[0] * d, h, lt[1] + p[1] * d], [lt[0] + o[0] * f, h + 4, lt[1] + o[1] * f], 0.1); } }
    k.style(K.LIT, '#FFD27A', 1.6); k.box(rect(lt[0] - 1.3, lt[0] + 1.3, lt[1] - 1.3, lt[1] + 1.3), g + 37, g + 38); k.pyramid(rect(lt[0] - 1, lt[0] + 1, lt[1] - 1, lt[1] + 1), g + 38, g + 42); stop(rect(lt[0] - 2.4, lt[0] + 2.4, lt[1] - 2.4, lt[1] + 2.4), g + 38, g - 1);
  }
  await close('south');

  return group;
}
