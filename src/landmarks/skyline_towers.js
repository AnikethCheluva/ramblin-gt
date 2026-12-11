// The towers of downtown Atlanta, for far and near: every block stands at its measured height (USGS 3DEP lidar of winter
// 2018/19, y = NAVD88 - 284.1) on its mapped outline, with the window rhythm and colours read from photographs. The same
// walls are seen from the campus and from the pavement, so nothing changes when downtown's streets load; what only counts
// from close by (doors, columns, canopies, footbridges, low buildings) is in src/downtown/towers.js.
// Research: scratch notes "core" of December 2026. Estimated: bay widths, the Westin's mast (+-5 m), colours in shade.
import { K, rect, circle, ccw, facade } from './skyline.js';
import { plan } from './skyline_plans.js';

// Everything these replace. Parts go with their outline.
export const IDS = ['w42904130', 'w41390676', 'w261043963', 'w479134200', 'w39448231', 'w40808010', 'w262879645', 'w1389861153', 'w345615605',
  'w536690079', 'w536690082', 'w536691261', 'w536693776', 'w536697698', 'w39448219', 'w536692422', 'w536698625', 'w886353810', 'w40806849',
  'w252608921', 'w252608923', 'w39448232', 'w536726934', 'w536736942', 'w42779040', 'w317949454', 'w317949456', 'w270880894', 'w262879648',
  'w270497414', 'w536784081', 'w270880863', 'w884917712', 'w884920955', 'w270880941', 'w39449002', 'w270470096', 'w239353094', 'w479142878',
  'w270470134', 'w270880880', 'w262879644', 'w24232553', 'w270880829', 'w270497379', 'w192939493', 'w537432531', 'w537432532', 'w537432533',
  'w479134201', 'w479134202', 'w479134203', 'w479134204', 'w536787107', 'w39448958', 'w536754033', 'w40808009', 'w39448226', 'w886357427', 'w886357419'];

// ring moved out by d metres (in: negative), corners mitred
export function grow(r, d) {
  const n = r.length / 2, o = [];
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n, b = (i + 1) % n, x = r[i * 2], z = r[i * 2 + 1];
    let ux = x - r[a * 2], uz = z - r[a * 2 + 1], vx = r[b * 2] - x, vz = r[b * 2 + 1] - z;
    const l = Math.hypot(ux, uz) || 1, m = Math.hypot(vx, vz) || 1;
    ux /= l; uz /= l; vx /= m; vz /= m;
    const mx = uz + vz, mz = -ux - vx, k = d / Math.max(0.35, (mx * mx + mz * mz) / 2);
    o.push(x + mx * k, z + mz * k);
  }
  return o;
}
export const mid = (r) => { let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; } return [x * 2 / r.length, z * 2 / r.length]; };

// What both tower files build with, over a kit of skyline.js.
export function mason(ctx, k, key) {
  const F = (wall, o, more) => ({ w: wall, row: facade(ctx.look, o), bw: o.bw, fh: o.fh, ...more });
  let n = 0;
  const solid = (r, top, bottom, o = {}) => ctx.collide.addPolygon(new Float32Array(r), { top, bottom, id: `${key}:${n++}`, ...o });
  // one upright face between two plan points; v0: where its floors are counted from
  function face(ax, az, bx, bz, y0, y1, st, v0 = y0, sd = 0.5) {
    const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, N = [tz, 0, -tx];
    const part = (a, b, s) => {
      const p = (d, y) => [ax + tx * d, y, az + tz * d];
      let u = b - a, v = [y0 - v0, y1 - v0];
      if (s.row === undefined) k.style(s.k ?? K.PLAIN, s.w, s.s ?? 0.5);
      else {
        k.style(K.WIN, s.w, s.row + 0.05 + 0.9 * sd);
        u = Math.max(1, Math.round(u / s.bw)) * s.bw;
        const f = Math.max(1, Math.round((y1 - v0) / s.fh)) * s.fh / (y1 - v0); v = v.map((q) => q * f);
      }
      k.quad([p(a, y0), p(b, y0), p(b, y1), p(a, y1)], N, [[0, v[0]], [u, v[0]], [u, v[1]], [0, v[1]]]);
    };
    if (L < 0.05) return;
    if (st.alt && L < (st.min ?? 3.2)) return part(0, L, st.alt);
    const m = st.m && L > st.m * 3 ? st.m : 0, c = st.c || { w: st.w };
    if (m) { part(0, m, c); part(L - m, L, c); }
    const q = st.mid && L > st.over ? st.mw : 0;   // a centre bay of its own
    if (!q) return part(m, L - m, st);
    part(m, (L - q) / 2, st); part((L - q) / 2, (L + q) / 2, st.mid); part((L + q) / 2, L - m, st);
  }
  // walls round a ring; own: { edge number: style }
  function wall(r, y0, y1, st, o = {}) {
    for (let i = 0, m = r.length; i < m; i += 2) {
      const s = o.own && o.own[i / 2] !== undefined ? o.own[i / 2] : st;
      if (s) face(r[i], r[i + 1], r[(i + 2) % m], r[(i + 3) % m], y0, y1, s, o.v0, ((i * 0.137) + y1 * 0.071) % 1);
    }
  }
  const lid = (r, y, hex = '#9A958C', up = true) => { k.style(K.ROOF, hex, 0.3); k.cap(r, y, up); };
  function body(r, y0, y1, st, roof, o = {}) { wall(r, y0, y1, st, o); if (roof !== null) lid(r, y1, roof); solid(r, y1, o.bottom ?? y0); }
  // a cornice, belt or slab: plain band d metres proud of the ring
  function belt(r, d, y0, y1, hex, kind = K.PLAIN, s = 0.5) {
    const g = grow(r, d);
    k.style(kind, hex, s); k.walls(g, y0, y1); k.cap(g, y1); k.cap(g, y0, false);
  }
  const post = (x, z, w, y0, y1, hex, d = w, kind = K.PLAIN, s = 0.5) => { k.style(kind, hex, s); k.walls(rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2), y0, y1); };
  // square piers on the walls, centred on the bays' joints or (half) on the bays: w wide, d proud
  function piers(r, s, w, d, y0, y1, hex, { half = false, only = null, min = 5, stop = false } = {}) {
    k.style(K.PLAIN, hex, 0.5);
    for (let i = 0; i < r.length / 2; i++) {
      const e = k.edge(r, i);
      if (e.L < min || (only && !only.includes(i))) continue;
      const c = Math.max(1, Math.round(e.L / s));
      for (let j = half ? 0.5 : 0; j <= c; j++) {
        const a = Math.min(Math.max(e.L * j / c, w / 2), e.L - w / 2), p = (u, o) => [e.x + e.tx * u + e.tz * o, e.z + e.tz * u - e.tx * o];
        const back = stop ? -w : 0, q = [p(a - w / 2, back), p(a - w / 2, d), p(a + w / 2, d), p(a + w / 2, back)];
        if (stop) ctx.collide.addPolygon(new Float32Array(q.flat()), { top: y1, bottom: y0, id: `${key}:${n++}`, walkable: false });
        const f = (m, b, nn) => k.quad([[...m].flatMap((v, t) => (t ? [y0, v] : [v])), [b[0], y0, b[1]], [b[0], y1, b[1]], [m[0], y1, m[1]]], nn, [[0, 0], [w, 0], [w, y1 - y0], [0, y1 - y0]]);
        f(q[1], q[2], [e.tz, 0, -e.tx]); f(q[0], q[1], [-e.tx, 0, -e.tz]); f(q[2], q[3], [e.tx, 0, e.tz]); if (stop) f(q[3], q[0], [-e.tz, 0, e.tx]);
      }
    }
  }
  // letters on the side of a ring that faces (nx, nz)
  function sign(r, nx, nz, str, y, h, hex, glow = 1, { out = 0.3, at = 0.5, gap } = {}) {
    const e = k.edge(r, k.side(r, nx, nz));
    k.style(K.SIGN, hex, glow);
    return k.text(str, e.x + e.tx * e.L * at + e.tz * out, y, e.z + e.tz * e.L * at - e.tx * out, [-e.tx, -e.tz], h, { gap });
  }
  return { F, face, wall, lid, body, belt, post, piers, sign, solid };
}

const PLAIN = (w, s) => ({ w, s }), RIBS = (w, s) => ({ w, k: K.RIB, s });

export function towers(ctx, k) {
  const { style, loft, beam, box, pyramid, cap } = k, B = mason(ctx, k, 'skyline_downtown'), { F, wall, lid, body, belt, post, piers, sign, solid } = B;
  const C = (x, z, r, n = 24) => circle(x, z, r, n);
  const lobby = (wall0, glass = '#3A444A', fh = 6, bw = 4.5) => F(wall0, { bw, fh, ww: bw - 0.6, wh: fh - 1.2, sill: 0.3, panes: 3, rows: 2, glass, mir: 0.25, lit: 0.8 });

  // ============================================================ Westin Peachtree Plaza: glass cylinder, two lift shafts outside it
  {
    const pod = plan('o95'), glass = { bw: 1.5, fh: 3, wh: 2.75, sill: 0.12, glass: '#4F6579', sp: '#2B333B', fr: '#8C9AA6', mull: 0.05, mir: 0.62, lit: 0.14 };
    const st = F('#56677A', glass), dark = F('#333C46', { ...glass, glass: '#2C3742', sp: '#1E252C', mir: 0.4, lit: 0.3 }), conc = RIBS('#B9B1A4', 3);
    body(pod, 32, 63.3, conc, '#A5A097');
    for (const [r, y] of [[plan('wPod1'), 69.7], [rect(843, 852, 1663, 1703), 69.7], [plan('wPod2'), 78.9]]) body(r, 62, y, conc, '#A5A097', { bottom: 60 });
    const cyl = C(810, 1684, 19.5, 40);
    body(cyl, 75, 240, st, null);
    for (const [x, z] of [[826.2, 1669.6], [793.8, 1698.4]]) { const s = C(x, z, 3.9, 14); wall(s, 64, 245, st, { v0: 75 }); lid(s, 245, '#6E7479'); solid(s, 245, 60); }
    const drum = C(810, 1684, 19.9, 40);
    cap(drum, 240, false);
    wall(drum, 240, 244, F('#2A3038', { bw: 1.5, fh: 4, wh: 3.4, glass: '#39434D', fr: '#59646E', mir: 0.35, lit: 1 }));   // the restaurant turns here
    wall(drum, 244, 256, dark); lid(drum, 256, '#7C7B76'); solid(drum, 256, 239);
    style(K.PLAIN, '#8A8F93'); box(C(810, 1684, 6, 12), 256, 257.6);
    for (const [a, b, w] of [[257, 272, 1.5], [272, 288, 0.95], [288, 303, 0.45]]) { style(K.PLAIN, '#C9CCCE'); beam([810, a, 1684], [810, b, 1684], w); }
    style(K.LIT, '#FF4A3A', 2); box(C(810, 1684, 0.6, 6), 302.4, 303.4);
    for (const h of [0.9, 4.0]) { const c = Math.cos(h), s = Math.sin(h); style(K.SIGN, '#F4F6F8', 1.3); k.text('WESTIN', 810 + 20.6 * c, 250.4, 1684 + 20.6 * s, [s, -c], 3.6); }
  }

  // ============================================================ Truist Plaza: a bundle of granite shafts, stepped glass cubes, a spire
  {
    const dark = F('#59616B', { bw: 1.5, fh: 3.95, glass: '#1C232F', fr: '#4B535D', mir: 0.3, lit: 0.2 });
    const st = F('#A0A7B0', { bw: 3.4, fh: 3.95, ww: 2.7, wh: 2.35, sill: 0.9, panes: 2, glass: '#37404C', fr: '#98A0A9', mir: 0.4, lit: 0.22 }, { alt: dark, min: 3.1 });
    const cube = F('#7D858E', { bw: 1.5, fh: 1.98, glass: '#222B35', fr: '#89919A', mull: 0.07, mir: 0.42, lit: -0.6 });
    const y = [43.2, 77.2, 112.8, 140.5, 168.2, 199.9, 219.8, 235.5];
    let low = 25;
    y.forEach((h, i) => { body(plan('t' + i), low, h, i ? st : F('#A9B0B8', { bw: 4.6, fh: 8.5, ww: 2.6, wh: 6.6, sill: 0.8, panes: 3, rows: 4, glass: '#313A44', mir: 0.3, lit: 0.7 }, { alt: PLAIN('#A0A7B0') }), '#8A9097', i ? {} : { v0: 34.7 }); low = h; });
    for (const c of 'abde') { body(plan('t8' + c), 235.5, 240, st, '#8A9097'); belt(plan('t8' + c), 0.25, 239.3, 240.3, '#A9B0B8'); }
    low = 235.5;
    [['t9', 247.9], ['t10', 251.8], ['t11', 259.7], ['t12', 263.7], ['t13', 271.7], ['t14', 284]].forEach(([r, h]) => { body(plan(r), low, h, cube, '#6E737A'); belt(plan(r), 0.12, h - 0.35, h + 0.1, '#98A0A8'); low = h; });
    const t = plan('t11');
    for (const [nx, nz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
      const i = k.side(t, nx, nz), L = k.edge(t, i).L;
      style(K.PLAIN, '#10102E'); k.panel(t, i, L / 2 - 6.6, L / 2 + 6.6, 253, 258.2, 0.35);
      sign(t, nx, nz, 'TRUIST', 255.6, 2.5, '#F4F6F8', 1.5, { out: 0.45 });
    }
    style(K.LIT, '#E6E9EC', 0.8); box(C(997, 1322.6, 1.9, 12), 285.6, 286.1); beam([997, 284, 1322.6], [997, 289.3, 1322.6], 0.5);
    style(K.LIT, '#FFFFFF', 2.5); box(C(997, 1322.6, 0.6, 6), 288.4, 289.3);
  }

  // ============================================================ 191 Peachtree: two pale shafts, a dark joint, two open temples
  {
    const stone = '#DDD3C8', strip = F('#CFC6BC', { bw: 2.6, fh: 3.95, ww: 1.9, sill: 0, glass: '#1E2940', sp: '#1E2940', panes: 2, rows: 2, fr: '#4A566C', mir: 0.25, lit: 0.35 });
    const holes = { bw: 3.4, fh: 3.95, ww: 1.5, wh: 2.1, sill: 1, glass: '#1E2940', fr: '#E4DACF', panes: 2, mir: 0.15, lit: 0.3 };
    const st = F(stone, holes, { mid: strip, mw: 10.4, over: 20 }), joint = F('#2A3650', { bw: 1.6, fh: 3.95, glass: '#1E2940', fr: '#3A4660', mir: 0.35, lit: 0.3 });
    const o = plan('o143'), shaft = plan('p191'), arch = F('#D9CEC2', { bw: 6.6, fh: 12.5, ww: 3, wh: 10.2, sill: 1.2, panes: 4, rows: -8, glass: '#2A3A58', fr: '#59708F', mir: 0.25, lit: 0.6 });
    body(o, 32, 71.5, arch, '#B4A999', { v0: 45.5 });
    style(K.ROOF, '#B9AFA1', 0.2); for (let i = 0; i < 6; i++) { const a = Math.PI * i / 6, b = Math.PI * (i + 1) / 6, q = (t) => [Math.cos(t) * 13, 71.5 + Math.sin(t) * 7.6]; const [p, r] = [q(a), q(b)]; k.quad([[914.5, p[1], 1731 + p[0]], [945, p[1], 1731 + p[0]], [945, r[1], 1731 + r[0]], [914.5, r[1], 1731 + r[0]]], [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)], [[0, 0], [30, 0], [30, 5], [0, 5]]); }
    style(K.PLAIN, stone); for (const [x, s] of [[914.5, 1]]) for (let i = 1; i < 5; i++) { const a = Math.PI * i / 6, b = Math.PI * (i + 1) / 6; k.quad([[x, 71.5, 1731 + Math.cos(a) * 13], [x, 71.5, 1731 + Math.cos(b) * 13], [x, 71.5 + Math.sin(b) * 7.6, 1731 + Math.cos(b) * 13], [x, 71.5 + Math.sin(a) * 7.6, 1731 + Math.cos(a) * 13]], [-s, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    belt(o, 0.5, 70.3, 71.8, '#E4DACF');
    body(shaft, 71.5, 238.1, st, '#BDB3A5', { own: { 0: joint, 1: joint, 2: joint, 6: joint, 7: joint, 8: joint } });
    belt(grow(shaft, -0.1), 0.6, 75, 76.4, '#E4DACF');
    for (const key of ['p191e', 'p191w']) {
      const q = plan(key), [x, z] = mid(q), sq = (h) => rect(x - h, x + h, z - h, z + h), G = 10.9;
      body(q, 238.1, 247.7, st, '#BDB3A5'); belt(q, 0.5, 236.9, 238.5, '#E4DACF'); belt(q, 0.4, 247, 248, '#E4DACF');
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { style(K.LIT, stone, 10.25); const c = rect(x + sx * 11 - 1.6, x + sx * 11 + 1.6, z + sz * 11 - 1.6, z + sz * 11 + 1.6); k.walls(c, 247.7, 250.6); pyramid(c, 250.6, 252.6); }
      body(grow(q, -1.6), 247.7, 252.6, F(stone, { bw: 3.3, fh: 4.9, ww: 1.9, wh: 3.9, sill: 0.3, glass: '#1E2940', panes: 2, rows: 3, lit: 0.8 }), '#BDB3A5');
      style(K.LIT, '#E3D8C6', 10.32); box(sq(9.4), 252.6, 255.2); solid(sq(8.6), 268, 252.6);
      // the temple: paired columns at the corners, two more on each side, a ring beam, small pyramids
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        style(K.LIT, '#E3D8C6', 10.4); box(rect(x + a * 7.3 - 1.25, x + a * 7.3 + 1.25, z + b * 7.3 - 1.25, z + b * 7.3 + 1.25), 255.2, 266);
        pyramid(rect(x + a * 7.3 - 1.1, x + a * 7.3 + 1.1, z + b * 7.3 - 1.1, z + b * 7.3 + 1.1), 266, 268.2);
        for (const [u, v] of [[a * 2.4, b * 7.9], [b * 7.9, a * 2.4]]) post(x + u, z + v, 1, 255.2, 263.6, '#E3D8C6', 1, K.LIT, 10.4);
      }
      style(K.LIT, '#E3D8C6', 10.35);
      for (const e of [rect(x - 8.6, x + 8.6, z - 8.6, z - 6.8), rect(x - 8.6, x + 8.6, z + 6.8, z + 8.6), rect(x - 8.6, x - 6.8, z - 6.8, z + 6.8), rect(x + 6.8, x + 8.6, z - 6.8, z + 6.8)]) { k.walls(e, 263.6, 265.4); cap(e, 265.4); cap(e, 263.6, false); }
      style(K.LIT, '#CFC4B3', 10.9); box(sq(4.2), 255.2, 259.5);
    }
  }

  // ============================================================ Georgia-Pacific: pink granite, five steps down to the east
  {
    const st = F('#C4A69E', { bw: 3, fh: 3.95, ww: 1.6, wh: 1.65, sill: 1.15, glass: '#3B4048', mir: 0.22, lit: 0.12 });
    const r = ['o193', 'gp1', 'gp2', 'gp3', 'gp4'].map(plan), y = [101.5, 145.5, 189.5, 233.7, 245.5];
    r.forEach((q, i) => { body(q, i ? y[i - 1] : 34, y[i], i ? st : st, '#9C8178', i ? {} : { v0: 41 }); });
    style(K.PLAIN, '#8B7772'); box(rect(922, 938, 1893, 1906), 245.5, 247.6);
    for (const [nx, nz] of [[0, 1], [-1, 0]]) {   // the badge: a dark blue triangle with two letters
      const e = k.edge(r[4], k.side(r[4], nx, nz)), c = e.L * 0.5, p = (a, h) => [e.x + e.tx * a + e.tz * 0.3, h, e.z + e.tz * a - e.tx * 0.3];
      style(K.LIT, '#2B62A8', 0.9); k.quad([p(c - 4.6, 237.4), p(c + 4.6, 237.4), p(c, 244.6), p(c, 244.6)], [e.tz, 0, -e.tx], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      sign(r[4], nx, nz, 'GP', 239.2, 2, '#FFFFFF', 1.4, { out: 0.42 });
    }
  }

  // ============================================================ Hyatt Regency: the block, the blue dome on its saucer, two later towers
  {
    const rail = { bw: 2.45, fh: 3.02, wh: 1.8, sill: 1.12, glass: '#2E3A3D', fr: '#8E918C', mull: 0.09, lit: 0.25 };
    const st = F('#DAD5C6', rail), brown = RIBS('#A39684', 0.4), pale = PLAIN('#DED9CB');
    const o = plan('o80'), slab = plan('hySlab'), intl = plan('hyIntl'), hall = [939, 1382, 1037, 1383, 1036.6, 1417.6, 939, 1417.6];
    body(o, 26, 42.6, RIBS('#B5A996', 0.6), '#B7B0A2');
    for (let i = 0; i < 6; i++) { const q = (t) => [1382.5 + 35 * t, 42.6 + 4.9 * Math.sin(Math.PI * t)], a = q(i / 6), b = q((i + 1) / 6), n = [0, b[0] - a[0], a[1] - b[1]], l = Math.hypot(...n); style(K.ROOF, '#CDBFA2', 0.4); k.quad([[940, a[1], a[0]], [1035, a[1], a[0]], [1035, b[1], b[0]], [940, b[1], b[0]]], n.map((v) => v / l), [[0, 0], [95, 0], [95, 6], [0, 6]]); }
    solid(hall, 45.5, 42);
    body(slab, 42.6, 102.5, st, '#A9A69F', { v0: 36 });
    for (const [x, z] of [[946, 1421], [1002, 1421], [1002, 1469.6], [946, 1469.6]]) { wall(rect(x - 3.6, x + 3.6, z - 3.6, z + 3.6), 42.6, 103.6, brown); lid(rect(x - 3.6, x + 3.6, z - 3.6, z + 3.6), 103.6, '#9F978A'); }
    const top = rect(950, 998, 1427, 1466);
    body(top, 102.5, 109.8, pale, '#A9A69F');
    for (const [nx, nz] of [[0, -1], [-1, 0]]) sign(top, nx, nz, 'HYATT REGENCY', 107.4, 2.2, '#4A4F55', 0.9, { gap: 0.12 });
    for (const [x, z, r] of [[958, 1434, 5]]) { style(K.GLASS, '#3D6FA8', 0.4); loft(C(x, z, r, 12), 109.8, C(x, z, r * 0.75, 12), 111.6); pyramid(C(x, z, r * 0.75, 12), 111.6, 112.5); }
    const D = (r) => C(973.5, 1455.6, r, 36), ring = (a, ya, b, yb) => loft(D(a), ya, D(b), yb);
    style(K.RIB, '#A58F79', 0.5); ring(4.6, 109.8, 4.6, 117.4); ring(4.6, 117.4, 6.4, 119.4);
    style(K.PLAIN, '#EFEEEA'); ring(6.4, 119.4, 12.6, 120.2); ring(12.6, 120.2, 13.2, 121.3); cap(D(13.2), 121.3);
    wall(D(11.4), 121.3, 123.6, F('#EFEEEA', { bw: 1.9, fh: 2.3, wh: 1.9, sill: 0.2, glass: '#2A333C', lit: 1 }));
    style(K.PLAIN, '#EFEEEA'); ring(11.4, 123.6, 14, 123.9); ring(14, 123.9, 14, 125.1); ring(14, 125.1, 9.6, 125.8);
    solid(D(13), 125.4, 119.5);
    for (let i = 0, p = [9.4, 125.8]; i < 6; i++) { const t = (i + 1) / 6 * Math.PI / 2, q = [9.4 * Math.cos(t), 125.8 + 7.3 * Math.sin(t)]; style(K.WIN, '#2F62A4', facade(ctx.look, { bw: 1.64, fh: 1.1, glass: '#2E63A8', fr: '#1D3F70', mull: 0.07, mir: 0.4, lit: -0.9 })); loft(D(p[0]), p[1], D(Math.max(q[0], 0.01)), q[1]); p = q; }
    solid(D(6), 131.5, 125);
    body(intl, 42.6, 108.6, F('#D3CBBD', rail), '#A9A69F'); lid(rect(921, 940, 1478, 1497), 114, '#8F8E88'); wall(rect(921, 940, 1478, 1497), 108.6, 114, pale);
    body(C(984.5, 1492.8, 10.3, 24), 42.6, 109.7, F('#3A4550', { bw: 1.8, fh: 3, wh: 2.7, glass: '#2F3A45', sp: '#252E37', mir: 0.5, lit: 0.25 }), '#7C7B76');
  }

  // ============================================================ Marriott Marquis: both long faces swell towards the foot
  {
    const pod = plan('o83'), X0 = 1114, X1 = 1197, Z = [1431, 1462], foot = plan('maFoot'), N = 20;
    body(pod, 18, 41.7, RIBS('#DDD8CD', 3), '#A7A399'); body(ccw([1118, 1384.5, 1205.5, 1385, 1206, 1420, 1118, 1427]), 41.7, 50.2, RIBS('#E2DED4', 3), '#B0ACA2');
    // how far the foot's outline lies outside the top's, across the face
    const out = (x, s) => { let m = 0; for (let i = 0; i < foot.length; i += 2) { const j = (i + 2) % foot.length, a = foot[i], b = foot[j]; if ((a - x) * (b - x) <= 0 && a !== b) { const z = foot[i + 1] + (foot[j + 1] - foot[i + 1]) * (x - a) / (b - a); m = Math.max(m, s ? z - Z[1] : Z[0] - z); } } return Math.max(0, m) / (s ? 18 : 22); };
    const NS = [[[183, 0], [173, 1], [159, 3], [141, 5], [128, 7], [117, 9], [103, 11], [93, 13], [63, 15], [53, 19], [41.7, 22]], [[183, 0], [145, 2.5], [107, 7], [90, 10], [61, 13], [53, 17], [41.7, 18]]];
    const win = F('#E9E7E1', { bw: 4.15, fh: 3.05, ww: 3.6, wh: 2.6, sill: 0.1, panes: 2, rows: 1, glass: '#4C4F52', sp: '#DAD8D2', fr: '#777A7C', mir: 0.4, lit: 0.22 }), shell = '#C9BCA6';
    for (const s of [0, 1]) {
      const tab = NS[s], sg = s ? 1 : -1, pt = (i, j) => { const x = X0 + (X1 - X0) * i / N; return [x, tab[j][0], Z[s] + sg * tab[j][1] * out(x, s)]; };
      for (let i = 0; i < N; i++) for (let j = 0; j + 1 < tab.length; j++) {
        const a = pt(i, j + 1), b = pt(i + 1, j + 1), c = pt(i + 1, j), d = pt(i, j), v = (p) => p[1] - 41.7 + 0.4;
        const blank = tab[j][0] < 95 && (s ? i < 10 : i >= 10);
        if (blank) style(K.RIB, shell, 4.15); else style(K.WIN, win.w, win.row + 0.3);
        const ux = b[0] - a[0], uz = b[2] - a[2], wy = d[1] - a[1], wz = d[2] - a[2], nn = [-uz * wy, 0, ux * wy].map((q) => q * sg); nn[1] = -(ux * wz) * sg; const l = Math.hypot(...nn);
        k.quad([a, b, c, d], nn.map((q) => q / l), [[i * 4.15, v(a)], [i * 4.15 + 4.15, v(b)], [i * 4.15 + 4.15, v(c)], [i * 4.15, v(d)]]);
        // the white rib between two bays, half a metre out
        if (i) { style(K.PLAIN, '#F0EEE9'); const w = 0.28, o = 0.55 * sg; k.quad([[a[0] - w, a[1], a[2] + o], [a[0] + w, a[1], a[2] + o], [d[0] + w, d[1], d[2] + o], [d[0] - w, d[1], d[2] + o]], [0, 0, sg], [[0, 0], [1, 0], [1, 1], [0, 1]]); for (const q of [-1, 1]) k.quad([[a[0] + q * w, a[1], a[2]], [a[0] + q * w, a[1], a[2] + o], [d[0] + q * w, d[1], d[2] + o], [d[0] + q * w, d[1], d[2]]], [q, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
      }
    }
    // end walls: blank, following the swell
    for (const i of [0, N]) { const x = X0 + (X1 - X0) * i / N, p = (s, j) => Z[s] + (s ? 1 : -1) * NS[s][j][1] * out(x, s); style(K.RIB, '#E6E4DE', 9); k.quad([[x, 41.7, p(0, 10)], [x, 41.7, p(1, 6)], [x, 183, Z[1]], [x, 183, Z[0]]], [i ? 1 : -1, 0, 0], [[0, 0], [31, 0], [31, 141], [0, 141]]); }
    const t = rect(X0 - 0.4, X1 + 0.4, Z[0] - 0.6, Z[1] + 0.6);
    style(K.PLAIN, '#ECEAE4'); k.walls(t, 179.6, 185.6); cap(t, 179.6, false); lid(t, 185.6, '#8F8E88'); for (const x of [1136, 1166]) { style(K.PLAIN, '#B9B7B0'); box(rect(x, x + 9, 1438, 1455), 185.6, 188.5); }
    solid(foot, 60, 41); solid(grow(rect(X0, X1, Z[0], Z[1]), 5), 130, 60); solid(t, 185.6, 130);
    for (const nz of [-1, 1]) sign(t, 0, nz, 'MARRIOTT MARQUIS', 182.6, 3, '#9C1B2E', 1.2);
  }

  // ============================================================ the Five Points group
  {   // State of Georgia: pin stripes that run straight up
    const r = plan('o276'), st = F('#C9CCCC', { bw: 1.5, fh: 3.9, ww: 0.95, sill: 0, wh: 2.6, glass: '#2B2F31', sp: '#383B3C', fr: '#5A5E60', mir: 0.12, lit: 0.04 }), blank = F('#C9CCCC', { bw: 1.5, fh: 1, ww: 0.95, wh: 0.6, glass: '#4A4E50', sp: '#6E7273', lit: 0 });
    body(r, 28, 46, F('#DCDAD4', { bw: 4.6, fh: 9, ww: 3, wh: 7.4, sill: 0.3, panes: 2, rows: 3, glass: '#2E3438', lit: 0.1 }), null);
    for (const [a, b, s] of [[46, 93, st], [93, 98, blank], [98, 143, st], [143, 148, blank], [148, 192, st], [192, 199.8, blank]]) wall(r, a, b, s);
    lid(r, 199.8, '#9A9C9C'); solid(r, 199.8, 28); style(K.PLAIN, '#A9ACAC'); const p = grow(r, -7); box(p, 199.8, 203.2);
  }
  {   // 100 Peachtree: dark bronze frame, two LED walls under the roof
    const r = plan('o184'), st = F('#4E4641', { bw: 10.3, fh: 4.1, ww: 9.3, wh: 2.7, sill: 0.85, panes: 3, glass: '#2C3137', fr: '#3B3632', mull: 0.09, mir: 0.3, lit: 0.15 });
    body(grow(r, -4.5), 36, 47, lobby('#4E4641', '#39424A', 9, 10.3), null); lid(r, 47, '#2B2927', false);
    body(r, 47, 169.4, st, null); wall(r, 169.4, 175.8, PLAIN('#34302D')); lid(r, 175.8, '#4A4744'); solid(r, 175.8, 169);
    piers(r, 10.3, 0.9, 0.35, 36, 169.4, '#453E39', { stop: true });
    for (const i of [0, 2]) { style(K.SCREEN, '#1E66C8', 1.1); const L = k.edge(r, i).L; k.panel(r, i, -0.6, L + 0.6, 169.6, 175.7, 0.5); const e = k.edge(r, i); style(K.SIGN, '#FFFFFF', 1.6); k.text("GEORGIA'S OWN CREDIT UNION", e.x + e.tx * L / 2 + e.tz * 0.62, 172.6, e.z + e.tz * L / 2 - e.tx * 0.62, [-e.tx, -e.tz], 2.05); }
  }
  {   // 34 Peachtree: silver bands
    const r = plan('o281'), st = F('#C6CDD3', { bw: 1.5, fh: 3.75, wh: 2.15, sill: 1.1, glass: '#60707C', fr: '#E6E9EC', mir: 0.42, lit: 0.2 });
    body(r, 33, 42, lobby('#BFC2C2'), null); body(r, 42, 148.6, st, '#9A9C9C'); body(plan('p281a'), 148.6, 154.8, RIBS('#B9BEC2', 0.8), '#9A9C9C'); body(plan('p281'), 154.8, 158.9, PLAIN('#A9AEB2'), '#8F9294');
  }
  {   // 25 Park Place: fine white net over the park
    const t = plan('park'), l = plan('parkL'), st = F('#D6D7D6', { bw: 1.87, fh: 3.95, ww: 1.3, wh: 2.35, sill: 1.1, glass: '#4F6A7E', sp: '#B9C4CB', fr: '#D6D7D6', mir: 0.38, lit: 0.22 });
    body(l, 29, 47.8, F('#DDDCD7', { bw: 3.6, fh: 4.4, ww: 2.6, wh: 2.6, sill: 1, glass: '#3E4C57', lit: 0.4 }), '#B9B8B2'); body(rect(855, 893, 2192.5, 2216), 47.8, 52.7, PLAIN('#CFCECA'), '#B9B8B2');
    body(grow(t, -3.4), 30, 41, lobby('#C9CBCB', '#4A5A66', 8, 6), null); lid(t, 41, '#B9BBBB', false); body(t, 41, 142.7, st, null);
    wall(t, 142.7, 147.2, F('#D6D7D6', { bw: 0.62, fh: 4.5, ww: 0.36, glass: '#30363B', lit: 0 })); belt(t, 0.35, 147.2, 147.9, '#E2E3E2'); solid(t, 147.9, 142); piers(t, 7.2, 0.9, 0.1, 29, 41, '#E2E3E2', { stop: true });
  }
  {   // William-Oliver: buff stone, a green lace edge
    const r = plan('o280');
    body(r, 33, 47.5, F('#B98F74', { bw: 5.8, fh: 6, ww: 4.4, wh: 4.6, sill: 0.6, panes: 3, rows: 2, glass: '#39424A', lit: 0.7 }), null);
    body(r, 47.5, 92, F('#CDB996', { bw: 3.5, fh: 3.45, ww: 1.75, wh: 2, sill: 0.95, panes: 2, glass: '#4A4E50', fr: '#DAD2C2', lit: 0.2 }), null);
    wall(r, 92, 94.9, F('#CDB996', { bw: 1.75, fh: 2.9, ww: 1.2, wh: 1.4, sill: 0.8, glass: '#7E9488', lit: 0 })); belt(r, 0.35, 94.4, 95.2, '#BFB59C'); lid(r, 94.9, '#938D84'); solid(r, 94.9, 92); body(plan('p280b'), 94.9, 103.3, PLAIN('#BDB09A'), '#938D84'); belt(r, 0.25, 47, 47.9, '#C9B596');
  }
  {   // 55 Park Place: an egg box in white precast
    const r = plan('o233');
    body(grow(r, -2.8), 31, 42.5, lobby('#B9B8B2', '#3A4248', 8, 6), null); lid(r, 42.5, '#CFCEC8', false); body(r, 42.5, 115.5, F('#E3E2DD', { bw: 4.8, fh: 3.95, ww: 4.1, wh: 1.75, sill: 1.1, panes: 3, glass: '#3A4048', fr: '#8C9094', mull: 0.1, lit: 0.22 }), '#A7A59F'); body(plan('p233'), 115.5, 121.7, RIBS('#D3D2CC', 1.2), '#A7A59F'); piers(r, 9.6, 1.1, 0.12, 31, 42.5, '#E3E2DD', { stop: true });
  }
  {   // 55 Marietta, 56 Marietta, Centennial Tower
    const r = plan('o212'), st = F('#CFC3B2', { bw: 1.9, fh: 3.75, wh: 1.55, sill: 1.5, glass: '#5C7C98', fr: '#8C9298', mir: 0.5, lit: 0.2 });
    body(r, 34, 46.5, F('#C4B7A5', { bw: 6.4, fh: 8.6, ww: 4.8, wh: 6.6, sill: 0.4, panes: 2, rows: 2, glass: '#2F3538', lit: 0.5 }), null); body(r, 46.5, 113.6, st, '#A9A59B'); body(plan('p212a'), 113.6, 122.1, st, '#A9A59B'); body(plan('p212b'), 122.1, 127.5, RIBS('#C9BDAC', 1.2), '#A9A59B');
    const q = plan('o210'); body(q, 31, 43.5, F('#E6E3DD', { bw: 3, fh: 5.5, ww: 2, wh: 4.6, sill: 0.4, glass: '#3C5A78', lit: 0.05 }), null); body(q, 43.5, 79.9, F('#EDEBE6', { bw: 3, fh: 3.9, ww: 2.05, wh: 2.3, sill: 1, glass: '#3A443F', sp: '#2B3330', fr: '#2B3330', lit: 0.05 }), '#8F8E8A'); piers(q, 3, 0.9, 0.35, 43.5, 79.9, '#EDEBE6'); body(plan('p210'), 79.9, 83.5, RIBS('#8C8F90', 0.5), '#6E7173');
    const c = plan('o161'); body(c, 35, 47.5, F('#B9A9A2', { bw: 6.6, fh: 9, ww: 4.9, wh: 7, sill: 0.4, panes: 3, rows: 3, glass: '#44586A', mir: 0.3, lit: 0.6 }), null); body(c, 47.5, 169.6, F('#5C7C98', { bw: 1.5, fh: 1.95, glass: '#5B7B97', fr: '#1F262C', mull: 0.05, mir: 0.62, lit: 0.12 }), null); wall(c, 169.6, 173.7, F('#2C3238', { bw: 0.6, fh: 4, ww: 0.3, glass: '#15191C', lit: 0 })); lid(c, 173.7, '#9A9C9C'); solid(c, 173.7, 169);
  }

  // ============================================================ Peachtree Center: ribbed tan slabs on white legs
  {
    const st = (w) => F(w, { bw: 1.5, fh: 3.75, ww: 0.75, wh: 2.35, sill: 0.8, glass: '#2F2A25', fr: '#2F2A25', rib: 0.375, lit: 0.2 }, { m: 4.5, c: RIBS(w, 0.375), alt: RIBS(w, 0.375), min: 4 });
    for (const [o, p, leg, y, yp, w, gy] of [['o103', rect(918, 977, 1563.8, 1572.4), 46.4, 121.4, 132.8, '#B6A48E', 33], ['o102', 'p102', 46.6, 121.4, 132.6, '#B6A48E', 35], ['o106', rect(980, 1029, 1625, 1634.6), 44.5, 135.2, 146.2, '#A8978A', 31],
      ['o81', 'p81', 41, 135.2, 146.2, '#A8978A', 28], ['o96', 'p96', 47, 135.3, 146.3, '#BBA892', 35]]) {
      const r = plan(o), q = typeof p === 'string' ? plan(p) : p, s = st(w);
      body(grow(r, -2.6), gy, leg, F('#8E8172', { bw: 4, fh: 4.4, ww: 3.6, wh: 3.4, sill: 0.2, panes: 3, glass: '#3B3F42', lit: 0.8 }), null); lid(r, leg, '#8B7D6C', false);
      body(r, leg, y - 4, s, null); wall(r, y - 4, y, RIBS(w, 0.375)); lid(r, y); solid(r, y, y - 4); body(q, y, yp, RIBS(w, 0.375));
      piers(r, 7.5, 0.9, 0.05, gy, leg, '#E4E0D8', { min: 8, stop: true });
    }
    const m = F('#D6CBB9', { bw: 3, fh: 3.75, ww: 1.75, wh: 2.3, sill: 1, glass: '#2C2A28', sp: '#3C3833', fr: '#4A4540', mir: 0.2, lit: 0.2 }, { alt: PLAIN('#CFC4B2'), min: 2.4 });
    for (const [o, p] of [['o82', 'p82'], ['o63', 'p63']]) {   // Marquis One and Two
      const r = plan(o); body(grow(r, -3), 22, 36.5, lobby('#B9AE9D', '#3A3F42', 7, 6), null); lid(r, 36.5, '#BDB2A0', false);
      body(r, 36.5, 134.8, m, '#9B958B'); piers(r, 3, 1.2, 0.6, 36.5, 134.8, '#D6CBB9', { min: 4 }); piers(r, 6, 1.3, 0.1, 22, 36.5, '#D6CBB9', { min: 8, stop: true }); belt(r, 0.65, 133.6, 135.3, '#D6CBB9'); body(plan(p), 134.8, 142.9, RIBS('#BDB2A0', 0.6), '#9B958B');
    }
  }

  // ============================================================ AmericasMart
  {
    const r = plan('o94'), st = F('#C5AF9A', { bw: 9, fh: 7.5, ww: 3.4, sill: 0, glass: '#1E2022', fr: '#3C4044', panes: 3, rib: 0.55, lit: 0.25 });   // Building 1
    body(r, 31, 44.5, F('#B9A793', { bw: 9, fh: 6, ww: 7.6, wh: 4.6, sill: 0.3, panes: 4, glass: '#2A3036', lit: 0.9 }), null); body(r, 44.5, 115.2, st, '#A5A199', { v0: 44.5 }); piers(r, 9, 1.1, 0.55, 31, 115.6, '#E9E5DC', { half: true, min: 8 });
    body(plan('p94a'), 115.2, 119.6, RIBS('#C5AF9A', 0.55), '#A5A199'); body(plan('p94b'), 119.6, 124.8, RIBS('#B9A593', 0.55), '#A5A199'); body(plan('p94c'), 124.8, 129.2, RIBS('#B9A593', 0.55), '#A5A199');
    const w = plan('m2w'), e = plan('m2e'), smooth = RIBS('#E5DDD2', 4.5);   // Building 2
    body(w, 24, 76.9, smooth, '#CFCCC4'); body(e, 24, 78, smooth, null);
    wall(e, 78, 105.2, F('#EFECE6', { bw: 2.2, fh: 5.2, wh: 3.4, sill: 0.9, glass: '#2A5078', fr: '#23405E', mir: 0.5, lit: 0.12 })); lid(e, 105.2, '#CFCCC4'); solid(e, 105.2, 76);
    { const i = k.side(w, -1, 0), L = k.edge(w, i).L, g = facade(ctx.look, { bw: 2.2, fh: 1.4, glass: '#2E6E68', fr: '#9DB5AE', mull: 0.08, mir: 0.45, lit: 0.3 });
      for (let j = 0; j < 4; j++) { const a = 8 + j * (L - 16 - 18) / 3; style(K.WIN, '#2E6E68', g + 0.4); k.panel(w, i, a, a + 17.6, 43, 57, 0.15); k.panel(w, i, a, a + 17.6, 60.5, 64.7, 0.15); } }
    const t = plan('o72'), b = RIBS('#C9B096', 6);   // Building 3: the upper half stands out
    body(grow(t, -3), 24, 55, RIBS('#BFA68D', 6), null); lid(t, 55, '#A48F79', false); body(t, 55, 86.3, b, '#B7AE9E'); belt(t, 0.15, 68.6, 69.8, '#A68F78');
    for (const c of ['m39', 'm30', 'm31', 'm32']) body(plan(c), 86.3, 89.8, b, '#B7AE9E'); body(plan('p72a'), 86.3, 90.7, b, '#C9C2B4'); body(plan('p72b'), 90.7, 95.4, b, '#C9C2B4');
  }

  // ============================================================ Peachtree Street, north part
  {   // 270 Peachtree: white frame round black glass, a half round arcade on the roof
    const net = F('#1B232B', { bw: 2.05, fh: 1.72, glass: '#222B36', fr: '#DCDCD8', mull: 0.055, mir: 0.5, lit: 0.12 }), white = '#E9E8E4', t = rect(860, 883.8, 1391, 1432.4), c = rect(848.5, 862, 1399.5, 1426.5);
    body(plan('o74'), 29, 44.2, F('#D6D4CE', { bw: 4, fh: 5, ww: 3, wh: 3.4, sill: 0.9, panes: 2, glass: '#333B42', lit: 0.4 }), '#B9B7B0', { own: { 0: null, 10: null } });
    body(grow(t, -3), 31, 45, lobby('#CFCDC7', '#343D45', 8, 8), null); lid(t, 45, '#CFCDC7', false); body(t, 45, 120.1, net, '#C9C7C1'); body(c, 44, 128.3, RIBS('#DEDDD8', 3), '#C9C7C1');
    piers(t, 8.25, 1.3, 0.7, 31, 120.1, white, { stop: true }); for (let i = 0; i <= 6; i++) belt(t, 0.45, 43.6 + i * 12.5 - (i === 6 ? 0.6 : 0), 45.6 + i * 12.5 + (i === 6 ? 0.4 : 0), white);
    const A = (a, r) => [862 + Math.sin(a) * r, 1413 - Math.cos(a) * r]; style(K.PLAIN, white);
    for (let i = 0; i <= 12; i++) { const [x, z] = A(Math.PI * i / 12, 14); post(x, z, 0.8, 120.1, 127, white); if (i < 12) { const b0 = A(Math.PI * i / 12, 14), b1 = A(Math.PI * (i + 1) / 12, 14); beam([b0[0], 126.7, b0[1]], [b1[0], 126.7, b1[1]], 1.2); } }
  }
  {   // Coastal States: teal mirror, a white net
    const r = plan('o76'), t = rect(854.2, 892, 1444.4, 1470.8);
    body(r, 32, 46, F('#D9D0BE', { bw: 5.4, fh: 8, ww: 4, wh: 6.4, sill: 0.4, panes: 2, rows: 3, glass: '#2B3B42', lit: 0.5 }), null); body(r, 46, 60.6, RIBS('#4B5458', 3), '#55595C');
    body(t, 60.6, 139.4, F('#2E5F6E', { bw: 1.5, fh: 2, glass: '#2C6274', fr: '#BCC9C9', mull: 0.05, mir: 0.6, lit: 0.12 }), null); wall(t, 46, 60.6, F('#2E5F6E', { bw: 1.5, fh: 2, glass: '#2C6274', fr: '#BCC9C9', mull: 0.05, mir: 0.6, lit: 0.12 }), { own: { 0: null } });
    const u = grow(t, 0.12); wall(u, 139.4, 145.4, PLAIN('#4C5053')); lid(u, 145.4, '#55595C'); solid(t, 145.4, 139); body(plan('p76'), 145.4, 151.7, RIBS('#4C5053', 1), '#55595C');
    for (const nx of [-1, 1]) sign(u, nx, 0, 'COASTAL STATES', 142.4, 2.35, '#F4F6F8', 1.5);
  }
  {   // Ritz-Carlton, 200 Peachtree, Ellis, Courtyard's neighbour Rhodes-Haverty
    const z = plan('o142'), s = F('#B48A77', { bw: 3.3, fh: 3.1, ww: 2, wh: 2.1, sill: 0.8, panes: 3, glass: '#31313C', fr: '#57504C', mir: 0.2, lit: 0.35 });
    body(z, 38, 52.5, F('#CDBBAC', { bw: 6.6, fh: 5.2, ww: 4.6, wh: 3.9, sill: 0.5, panes: 3, glass: '#343A40', lit: 0.8 }), null); belt(z, 0.4, 52, 53, '#D9CBBE'); body(z, 52.5, 112.8, s, '#A08C80'); piers(z, 6.6, 1.1, 0.4, 53, 112.8, '#B98F7C', { min: 9 }); belt(z, 0.5, 111.6, 113.2, '#C09A88'); body(plan('p142'), 112.8, 119.3, PLAIN('#A98472'), '#A08C80');
    const E = rect(832, 888.4, 1704.6, 1783.8), W = ccw([795, 1704, 832, 1704.4, 832, 1783.8, 812, 1784, 795, 1765]), b = { bw: 4.7, fh: 4.3, ww: 2.5, wh: 2.5, sill: 1, panes: 2, rows: 2, glass: '#3C3A3A', fr: '#8C8279', lit: 0.25 };
    body(E, 34, 57, F('#CFC2AE', { bw: 7.8, fh: 13, ww: 5.6, wh: 10.6, sill: 0.2, panes: 4, rows: -5, glass: '#3A3E42', fr: '#5A5148', lit: 0.8 }), null); body(E, 57, 83.1, F('#7E5848', b), '#8F8A82'); belt(E, 0.4, 56.4, 57.6, '#D6CAB6'); belt(E, 0.3, 77.6, 78.3, '#D6CAB6'); belt(E, 0.9, 81.8, 83.6, '#CFC2AE');
    body(W, 34, 78.2, F('#7E5848', b), '#8F8A82'); belt(W, 0.3, 77.2, 78.4, '#CFC2AE'); body(rect(834, 846, 1719, 1737), 83.1, 88.7, PLAIN('#A59A8C'), '#8F8A82');
    const l = plan('o139'); body(l, 38, 53.4, F('#E0DAD0', { bw: 3.2, fh: 4.6, ww: 1.9, wh: 3, sill: 0.8, panes: 2, rows: 3, glass: '#3C4246', fr: '#E4DDD5', lit: 0.7 }), null); belt(l, 0.35, 52.9, 53.7, '#E4DDD5');
    body(l, 53.4, 87, F('#8A7159', { bw: 3.2, fh: 3.1, ww: 1.9, wh: 1.9, sill: 0.75, panes: 2, rows: 2, glass: '#4B5054', fr: '#E4DDD5', mull: 0.07, lit: 0.4 }), null); wall(l, 87, 94.6, F('#E4DDD5', { bw: 3.2, fh: 3.6, ww: 1.9, wh: 1.9, sill: 0.8, panes: 2, rows: 2, glass: '#4B5054', fr: '#F0ECE4', lit: 0.4 })); belt(l, 0.3, 86.6, 87.4, '#E4DDD5');
    belt(l, 1.7, 94.6, 95.8, '#4B4C50'); belt(l, 1, 93.7, 94.6, '#5A5C5F'); solid(l, 95.8, 87); body(rect(870, 879, 1808.5, 1816), 95.8, 101, PLAIN('#7C6A58'), '#7C7873');
    const h = plan('o186'), hs = { bw: 2.7, fh: 3.25, ww: 1.25, wh: 1.85, sill: 0.8, rows: 2, glass: '#4B4A46', fr: '#C9BFAC', lit: 0.35 }; body(h, 35, 50, F('#DEDAD0', { bw: 5.4, fh: 5.5, ww: 4, wh: 4.2, sill: 0.5, panes: 3, rows: 2, glass: '#343A3E', lit: 0.8 }), null); body(h, 50, 99.5, F('#B7AA90', hs), null);
    wall(h, 99.5, 108, F('#B7AA90', { bw: 5.4, fh: 8.5, ww: 2.6, wh: 6, sill: 1, panes: 2, rows: -3, glass: '#5A3A36', fr: '#8E4A3C', lit: 0.4 })); belt(h, 0.3, 99.2, 99.8, '#C9BDA6'); belt(h, 0.35, 107.4, 108.4, '#C9BDA6'); lid(h, 108, '#9C9588'); solid(h, 108, 99); body(plan('p186'), 108, 112.6, PLAIN('#AB9E86'), '#9C9588');
    for (const [nx, nz] of [[0.7, -0.7]]) { sign(h, nx, nz, 'RESIDENCE', 97, 1.7, '#B3202E', 1.5); sign(h, nx, nz, 'INN', 94.6, 1.7, '#B3202E', 1.5); }
  }

  // ============================================================ Candler, Flatiron, Healey, Hurt: the old white ones
  {
    const r = plan('o190'), st = { bw: 4.1, fh: 3.75, ww: 3.2, wh: 2.1, sill: 0.95, panes: 3, rows: 2, glass: '#4F5051', fr: '#D6D1CA', mull: 0.16, lit: 0.25 };
    body(r, 36, 51.6, F('#D3CEC8', { bw: 4.1, fh: 5.2, ww: 2.9, wh: 3.9, sill: 0.6, panes: 2, rows: 3, glass: '#3E4144', fr: '#B9B2A8', lit: 0.8 }), null); belt(r, 0.5, 50.9, 52.2, '#DAD5CF'); body(r, 51.6, 94.5, F('#CDC8C3', st), null); belt(r, 0.35, 94, 95, '#DAD5CF');
    wall(r, 94.5, 100.6, F('#CDC8C3', { ...st, bw: 2.05, ww: 1.3, panes: 1, fh: 6.1, wh: 4.2, sill: 0.9, rows: -3 })); belt(r, 0.7, 100.2, 101.3, '#D6D1CB'); belt(r, 2.2, 102.2, 103.4, '#DAD5CF'); belt(r, 1.3, 101.3, 102.2, '#B9B4AE'); solid(r, 103.4, 94); body(rect(877, 888, 1950, 1964), 103.4, 109, PLAIN('#B5B0AA'), '#8E8B86'); body(rect(870, 883, 1964, 1974), 103.4, 107, PLAIN('#B5B0AA'), '#8E8B86');
  }
  {
    const r = plan('o231'), st = F('#DDDADD', { bw: 3.6, fh: 3.75, ww: 2.7, wh: 2.2, sill: 0.8, panes: 3, rows: 2, glass: '#4B5058', fr: '#E4E1E4', mull: 0.14, lit: 0.25 });
    body(r, 34, 45.9, F('#D6D3D8', { bw: 3.6, fh: 8.6, ww: 2.7, wh: 7.2, sill: 0.8, panes: 2, rows: 3, glass: '#343A42', lit: 0.8 }), null); belt(r, 0.5, 45.2, 46.5, '#E9E6E9'); body(r, 45.9, 71.4, st, null);
    for (let i = 0; i < r.length / 2; i++) { const e = k.edge(r, i); if (e.L < 20) continue; const c = Math.round(e.L / 3.6), w = e.L / c; for (let j = 0; j < c; j++) { const p = (u, o) => [e.x + e.tx * u + e.tz * o, e.z + e.tz * u - e.tx * o], a = p(w * (j + 0.16), 0), b = p(w * (j + 0.3), 0.55), d = p(w * (j + 0.7), 0.55), f = p(w * (j + 0.84), 0); for (const [m, q] of [[a, b], [b, d], [d, f]]) B.face(...m, ...q, 47, 70.6, F('#E2DFE2', { bw: 1.4, fh: 3.75, ww: 1, wh: 2.2, sill: 0.8, rows: 2, glass: '#4B5058', fr: '#E4E1E4', lit: 0.25 }), 45.9); } }
    belt(r, 1.3, 71.4, 72.5, '#E9E6E9'); belt(r, 0.7, 70.6, 71.4, '#CFCCD0'); wall(r, 72.5, 79.6, F('#DDDADD', { bw: 3.6, fh: 3.55, ww: 2, wh: 2.2, sill: 0.8, panes: 2, rows: 2, glass: '#4B5058', fr: '#E4E1E4', lit: 0.25 })); belt(r, 1.2, 79.6, 80.8, '#E9E6E9'); solid(r, 80.8, 71); body(ccw([790, 2061, 793, 2064, 783, 2084, 778, 2080]), 80.8, 83.2, PLAIN('#D3D0D3'), '#A9A8A8');
  }
  {
    const t = plan('heT'), l = plan('heL'), st = F('#E6E4DF', { bw: 2.05, fh: 3.6, ww: 1.3, wh: 2.1, sill: 0.85, rows: 2, glass: '#4E5358', fr: '#CFCBC4', lit: 0.25 });
    body(l, 35, 48.5, F('#DDDAD3', { bw: 4.1, fh: 5, ww: 3, wh: 3.7, sill: 0.5, panes: 3, rows: 2, glass: '#3E3A36', lit: 0.7 }), '#A39F98'); body(t, 35, 46.5, F('#E0DDD6', { bw: 4.1, fh: 5.2, ww: 3.2, wh: 4.2, sill: 0.3, panes: 3, rows: 2, glass: '#413430', lit: 0.8 }), null);
    body(t, 46.5, 99, st, null); piers(t, 4.1, 0.75, 0.4, 46.5, 100.5, '#EBE9E4', { min: 9 }); wall(t, 99, 101, PLAIN('#E6E4DF')); belt(t, 0.9, 100.2, 101.6, '#EBE9E4'); belt(t, 0.35, 46, 47, '#EBE9E4'); solid(t, 101.6, 99);
    body(ccw([695, 2053, 699, 2060, 677, 2072, 673, 2065]), 101.6, 105.7, PLAIN('#D3CFC8'), '#A39F98'); for (const [x, z] of [[676, 2064], [693, 2055]]) post(x, z, 2, 101.6, 108.7, '#DEDBD5');
    for (const [x, z] of [[701, 2066], [713, 2056]]) { style(K.GLASS, '#8FA3A6', 0.3); loft(C(x, z, 4.6, 16), 48.5, C(x, z, 3.2, 16), 50.8); pyramid(C(x, z, 3.2, 16), 50.8, 51.6); }
  }
  {
    const o = plan('o288'), t = ccw([894, 2238, 982, 2238, 985.6, 2245, 975, 2258.6, 973.5, 2257, 944, 2257, 946, 2266, 966, 2274, 953.5, 2289.5, 890.4, 2252.8]), r = C(888.6, 2244.6, 5.9, 18);
    const st = F('#C4C2BE', { bw: 2.9, fh: 3.55, ww: 1.95, wh: 2, sill: 0.8, panes: 2, rows: 2, glass: '#3A3E42', sp: '#D3CBB8', fr: '#D6D4CE', mull: 0.12, lit: 0.22 });
    body(o, 24, 43.5, F('#B9BBB9', { bw: 5.8, fh: 13, ww: 4.2, wh: 10.6, sill: 0.5, panes: 2, rows: 3, glass: '#262B30', fr: '#33393E', mull: 0.16, lit: 0.6 }), '#8B8780'); belt(o, 0.45, 42.6, 44, '#C9CAC7'); body(t, 43.5, 94.2, st, null); belt(t, 0.5, 92.6, 93.4, '#B9AF98'); belt(t, 1.5, 94.2, 95.9, '#8A8468'); solid(t, 97.2, 94); style(K.PLAIN, '#C4C2BE'); box(grow(t, -0.6), 95.9, 97.2); body(plan('p288a'), 97.2, 102.6, PLAIN('#B5B3AE'), '#8B8780');
    style(K.COPPER, '#7E8C82', 900); loft(r, 43.5, C(888.6, 2244.6, 4, 18), 46.6); pyramid(C(888.6, 2244.6, 4, 18), 46.6, 47.8);
  }

  // ============================================================ federal centre, Hilton, the north edge, AT&T, Grady
  {
    const r = plan('o265'), o = plan('o322'), st = F('#D2CECD', { bw: 1.9, fh: 3.95, ww: 0.95, wh: 0.95, sill: 1.6, glass: '#2B3640', lit: 0.1 }), fins = F('#D9D5D3', { bw: 1.8, fh: 3.95, ww: 1.05, glass: '#2A3844', sp: '#34424E', lit: 0.1 });
    const ends = [0, 1, 2, 3].filter((i) => k.edge(r, i).L < 60), own = Object.fromEntries(ends.map((i) => [i, fins]));
    const teal = facade(ctx.look, { bw: 1.6, fh: 3.95, glass: '#1F3B47', fr: '#3C5560', mull: 0.07, mir: 0.4, lit: 0.1 });
    body(r, 28, 139.1, st, '#A9ABA9', { own, v0: 36 });
    for (let i = 0; i < 4; i++) if (!ends.includes(i)) for (const [a, b] of [[42, 68], [73, 99], [104, 130]]) { style(K.WIN, '#1F3B47', teal + 0.4); k.panel(r, i, 4, k.edge(r, i).L - 4, a, b, 0.2); }
    style(K.RIB, '#DAD6D4', 1.8); const g = grow(r, -2.5); k.walls(g, 139.1, 146.5); lid(g, 146.5, '#A9ABA9'); solid(g, 146.5, 139);
    const store = ccw([323, 2246, 363, 2272, 324, 2333, 308, 2343, 264, 2335]), link = ccw([264.4, 2335.2, 323.7, 2333.4, 376.3, 2367.7, 361, 2392.8, 358.2, 2397.5]), span = ccw([376.3, 2367.7, 376.3, 2370.6, 397.9, 2384.7, 388.7, 2399, 365.6, 2384.9]), under = Math.max(ctx.heightAt(385, 2377), ctx.heightAt(372, 2397)) + 7.5, glass = ccw([439, 2310, 483, 2336, 482, 2343, 417, 2441, 386, 2424, 391, 2413, 384, 2408, 410, 2367, 405, 2364]);
    const cream = F('#C9B99A', { bw: 5.2, fh: 4.4, ww: 3.6, wh: 2.6, sill: 1, panes: 2, rows: 2, glass: '#4A5560', fr: '#D9D0BC', lit: 0.15 });
    body(store, 29, 43.5, F('#CFC6B4', { bw: 7.8, fh: 9, ww: 6, wh: 7, sill: 0.5, panes: 3, rows: 2, glass: '#333A40', lit: 0.4 }), null); body(store, 43.5, 65, cream, '#A9A59B'); belt(store, 0.9, 64, 65.6, '#E4DDCC');
    const mid2 = F('#CFC8BC', { bw: 3.6, fh: 4.2, ww: 2.2, wh: 2, sill: 1.1, glass: '#3A4854', lit: 0.15 }); body(link, 29, 67.2, mid2, '#A9A59B'); body(span, under, 67.2, mid2, '#A9A59B', { v0: 29 }); lid(span, under, '#8F8B84', false);   // the middle part crosses Forsyth Street as a bridge
    body(glass, 29, 41, lobby('#A58E84', '#34424C', 9, 6), null); body(glass, 41, 80.7, F('#E4E4E1', { bw: 1.2, fh: 4, ww: 0.95, wh: 3.2, sill: 0.4, glass: '#4A6478', sp: '#5B6E7C', fr: '#E4E4E1', mir: 0.4, lit: 0.15 }), '#A9A59B'); belt(glass, 0.3, 79.8, 81, '#E9E9E6');
  }
  {
    const r = plan('o85'), end = PLAIN('#DCD3C4'), st = F('#E2DACB', { bw: 2.4, fh: 2.92, wh: 1.6, sill: 1.05, glass: '#4A5258', fr: '#B9B2A6', mull: 0.08, lit: 0.35 });
    body(r, 15, 29, lobby('#CFC6B6', '#3A4248', 6, 5), null); body(r, 29, 111.5, st, '#A09C94', { own: { 1: end, 6: end, 12: end } }); belt(r, 0.2, 110.2, 111.9, '#E2DACB'); const c = C(1280, 1452, 13, 6); body(c, 111.5, 125.8, F('#D9D1C2', { bw: 2, fh: 3.5, wh: 1.8, glass: '#3E464C', lit: 0.5 }), '#A09C94');
    for (const z of [-1, 1]) { const x = 0; style(K.SIGN, '#F4F6F8', 1.5); k.text('HILTON', 1280 + 11.7 * x, 122, 1452 + 11.7 * z, [z, -x], 2.6); }
    const s = plan('o13'), sm = F('#CFC3AE', { bw: 4.2, fh: 3.75, wh: 3.2, sill: 0.25, panes: 3, glass: '#23262A', fr: '#34383C', mir: 0.28, lit: 0.18 });   // Peachtree Summit
    body(s, 14, 28.4, F('#BFB39E', { bw: 6, fh: 4.6, ww: 4.8, wh: 2.6, sill: 1.2, glass: '#1E2124', lit: 0.3 }), null); body(s, 28.4, 130.5, sm, null); wall(s, 130.5, 133, PLAIN('#CFC3AE')); lid(s, 133, '#A7A096'); solid(s, 133, 130); body(plan('p13'), 133, 139.9, PLAIN('#BFB39E'), '#A7A096'); sign(s, 0.7, -0.7, 'PEACHTREE SUMMIT', 131.5, 1.6, '#4A443B', 0.6);
    const flat = { bw: 3.7, fh: 3.05, ww: 3.2, wh: 2.6, sill: 0.2, panes: 2, glass: '#3F5E7A', fr: '#AEB9C2', mir: 0.5, lit: 0.4 };
    const t = plan('o11'); body(t, 16, 30.5, lobby('#B9BCBE', '#33475A', 6, 5), null); body(t, 30.5, 143.6, F('#B9C4CC', flat), null); wall(t, 143.6, 145.1, PLAIN('#E2E5E6')); lid(t, 145.1, '#A9ABA9'); solid(t, 145.1, 143); body(plan('p11'), 145.1, 151.4, PLAIN('#C9CCCE'), '#A9ABA9'); piers(t, 7.4, 0.5, 0.35, 30.5, 145.4, '#DDE1E3', { min: 7 });
    const j = plan('o8'), p = plan('p8a'), blue = { bw: 1.6, fh: 3.35, wh: 3, sill: 0.15, glass: '#6E90AE', sp: '#8FA6B8', fr: '#C9D3DB', mir: 0.55, lit: 0.35 };   // JW Marriott, 55 Ivan Allen, 30 Allen Plaza
    body(j, 10, 35.2, F('#E4E2DC', { bw: 5, fh: 6.4, ww: 3.8, wh: 4.4, sill: 0.8, panes: 3, rows: 2, glass: '#5A7890', mir: 0.4, lit: 0.6 }), '#B5B8BA'); body(p, 35.2, 112.9, F('#8FA6B8', blue), '#B5B8BA'); piers(p, 22, 0.8, 0.5, 35.2, 123.3, '#E9EBEC', { min: 8 }); const q = plan('p8b'); body(q, 112.9, 123.3, F('#8FA6B8', blue), '#B5B8BA'); belt(p, 0.5, 112.4, 113.4, '#E9EBEC'); belt(q, 0.4, 122.6, 123.6, '#E9EBEC');
    for (const [nx, nz] of [[0, -1], [-1, 0], [1, 0]]) sign(q, nx, nz, 'JW MARRIOTT', 120.6, 1.7, '#FFFFFF', 1.6, { out: 0.45 });
    const v = plan('o7'); body(v, 5, 21, lobby('#9DA1A4', '#4A6074', 6, 5), null); body(v, 21, 72.7, F('#C9D3DA', { ...blue, fh: 3.95, wh: 3.1, sill: 0.4, sp: '#DDE3E7' }), '#B5B8BA'); style(K.RIB, '#E4E7E9', 1.2); k.walls(rect(678, 688, 1042, 1079), 72.7, 77.4); lid(rect(678, 688, 1042, 1079), 77.4, '#B5B8BA'); k.style(K.RIB, '#E9EBEC', 1.2); box(rect(675, 695, 1090.6, 1091.6), 72.7, 81.9);
    const w = plan('o32'), m = rect(783.2, 856.6, 1127, 1164.6); body(w, 18, 38.1, F('#A9ADB0', { bw: 4.4, fh: 4.8, ww: 3.6, wh: 3.4, sill: 0.8, panes: 3, glass: '#3E4F5E', mir: 0.35, lit: 0.5 }), '#B5B8BA'); body(m, 38.1, 73.3, F('#5D6B78', { bw: 1.5, fh: 3.9, wh: 3.2, sill: 0.3, glass: '#3A4C5C', sp: '#55636F', fr: '#8E99A2', mir: 0.5, lit: 0.25 }), '#B5B8BA'); body(rect(803, 834, 1142, 1152), 73.3, 78.3, RIBS('#C3C7C9', 0.8), '#B5B8BA');
    const a = plan('att'), al = plan('attL'), ao = plan('o236'), stone = F('#C9C1B2', { bw: 3.2, fh: 5, ww: 0.55, sill: 0, glass: '#4A4E52', lit: 0 });   // the telephone exchange
    body(ao, 20, 34.5, RIBS('#BDB5A6', 4), '#A09C94'); body(a, 34.5, 97.5, stone, '#A09C94'); body(plan('p236'), 97.5, 105, RIBS('#C1B9AA', 3), '#A09C94');
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { style(K.PLAIN, '#B9563E'); beam([1079 + x * 4, 105, 2078 + z * 4], [1079 + x * 0.6, 157.6, 2078 + z * 0.6], 0.5); } for (let i = 0; i < 8; i++) { const f = (h) => 4 - 3.4 * h / 8, h0 = 105 + i * 6.57, h1 = h0 + 6.57, e = f(i), g = f(i + 1); style(K.PLAIN, i % 2 ? '#E4E4E2' : '#B9563E'); for (const [p0, p1] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) beam([1079 + p0[0] * e, h0, 2078 + p0[1] * e], [1079 + p1[0] * g, h1, 2078 + p1[1] * g], 0.28); }
    style(K.LIT, '#FF4A3A', 2); box(C(1079, 2078, 0.6, 6), 157, 158);
    const gb = { bw: 3.4, fh: 3.6, wh: 1.5, sill: 1.3, panes: 2, glass: '#4C5C54', fr: '#B9B2A2', lit: 0.7 }, G = F('#D3BDA6', gb);   // Grady Memorial Hospital
    body(plan('o446'), 15, 38.5, G, '#B3A792', { v0: 20 }); body(plan('grL'), 38.5, 63, G, '#B3A792'); body(plan('grT'), 38.5, 88, G, '#B3A792');
    const gh = ccw([1392, 2496, 1404, 2506, 1391, 2522, 1379, 2512]), gs = grow(gh, -2); body(gh, 88, 99.8, PLAIN('#CDB79F'), '#B3A792'); body(gs, 99.8, 107.2, PLAIN('#C9B39B'), '#B3A792'); for (const [nx, nz] of [[0.7, -0.7], [-0.7, 0.7], [0.7, 0.7], [-0.7, -0.7]]) sign(gs, nx, nz, 'GRADY', 103.6, 2.4, '#F4F6F8', 1.6);
  }
}
