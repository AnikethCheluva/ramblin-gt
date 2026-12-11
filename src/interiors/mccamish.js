// McCamish Pavilion from inside: the bowl of bowl.js under the old steel dome: 32 ribs that meet in a dark oval ring, lamps and banners
// in a row over both long sides, the lobby at 10th and Fowler. True to photographs of 2012 to 2025; letters instead of marks.
import { K } from './stadium_look.js';
import { MCCAMISH as P } from './bowl_plan.js';
import { bowl, metaOf } from './bowl.js';

const NAVY = '#003057', GOLD = '#B3A369', SPRING = 15.2, RADIUS = 41.15, BALL = 63.2, DEEP = 32.8;   // the dome is a piece of a ball, its middle DEEP under the floor
const dome = (r) => Math.sqrt(BALL * BALL - r * r) - DEEP;
export const meta = metaOf(P, { dir: [0.22, 1, 0.3], tint: [1.04, 1, 0.94], shade: [0.46, 0.47, 0.52], bounce: [0.06, 0.05, 0.035] });

const look = {
  seat: '#2E3034', dim: 0.92, pad: '#0A1F3C', trim: '#2B2E34', bench: '#23262B', step: '#B6B1A6', soffit: '#33363C', floor: '#B9B4AA', apron: '#5E5F62', signs: NAVY, warm: '#FFD9A0', wood: '#8A5A34',
  conWalls: 28, conWall: [K.BLOCK, '#A9A8A4'], high: [K.CONC, '#34373E'], conTop: 15.3, gapTop: 15.3, boardName: 'McCAMISH PAVILION', out: P.con.d + 0.3,
  section: (i) => (i === 7 ? { benches: 12, hex: '#1C3D66' } : null),                             // the students' end: boards without backs
  number: (n) => (n > 216 ? n - 17 : n),
  people: 420, shirts: ['#F2F0E8', '#F2F0E8', '#E4DFCF', '#B3A369', '#C9B978', '#003057', '#1B2A41', '#8C9096', '#D8D3C6', '#5A6B84'], away: [-19, -32, -6, -9],
  court: { wood: '#D9AE74', arc: [0.86, 0.74, 0.60], lane: '#0B2C52', border: '#0B2C52', letters: '#F2F2EE', fill: GOLD, edge: NAVY, mid: 'TECH', midW: 17, end: ['GEORGIA TECH', 'YELLOW JACKETS'], side: 'McCAMISH PAVILION', glow: '#1F5FB0', hall: [41, 34, 10.7, 20], lamps: [1.1, 0] },
  boards: { back: ['#02203F', '#001226'], hot: '#E0BF5A', honey: true, mid: 'TECH', rest: ['GEORGIA TECH', 'YELLOW JACKETS'], words: ['GEORGIA TECH', 'YELLOW JACKETS', 'McCAMISH PAVILION', 'GO JACKETS'], ribbon: '#0E4C92', led: '#0A3A72' },
  lobby: { low: 2.65, floor: '#C7B79C', ceil: '#DAD8D2', wall: [K.BLOCK, '#8E4634'], name: 'McCAMISH PAVILION' },
  ceiling(x, z, d, feet, s) { const r = Math.hypot(x, z), u = Math.abs(s - P.towers[0].c); return u > 5.6 && u < 8 && d > 0.9 && feet < 9.6 ? 10.3 : r < RADIUS ? Math.max(SPRING - 0.4, dome(r) - 1) : SPRING; },
};

export async function build(ctx, kit) {
  const H = await bowl(ctx, kit, P, look), { B, at, rect, rest } = H, N = 32, dir = (i) => [Math.cos(i * 2 * Math.PI / N), Math.sin(i * 2 * Math.PI / N)];
  // ------------------------------------------------------------------ the dome
  const rings = [2.6, 8, 13.5, 19, 24.5, 30, 35.6, RADIUS], pt = (i, r, drop = 0) => { const [c, s] = dir(i); return [c * r, dome(r) - drop, s * r]; };
  for (let i = 0; i < N; i++) {
    for (let j = 0; j + 1 < rings.length; j++) {
      const a = rings[j], b = rings[j + 1], q = [pt(i, a), pt(i + 1, a), pt(i + 1, b), pt(i, b)];
      B.style(K.CONC, (i + j) % 2 ? '#34363F' : '#30323B').quad(...q, [0, -1, 0]);
      B.style(K.PLAIN, '#5B5E68').bar(pt(i, b, 0.35), pt(i + 1, b, 0.35), 0.2, 0.45);                       // rings between the ribs
      // the rib: a pale flange, a dark web over it
      const [c, s] = dir(i), w = [-s * 0.26, c * 0.26], e = (r, k, drop) => { const p = pt(i, r, drop); return [p[0] + w[0] * k, p[1], p[2] + w[1] * k]; };
      B.style(K.PLAIN, '#9A9DA6').quad(e(a, -1, 0.8), e(a, 1, 0.8), e(b, 1, 0.8), e(b, -1, 0.8), [0, -1, 0]);
      B.style(K.PLAIN, '#4A4D57'); for (const k of [-0.5, 0.5]) B.quad(e(a, k, 0), e(b, k, 0), e(b, k, 0.8), e(a, k, 0.8), [w[0] * k, 0, w[1] * k]);
    }
    const [u, v] = [dir(i), dir(i + 1)], f = (q, r) => [q[0] * r, q[1] * r];
    B.style(K.CONC, '#26282E').flat(f(u, RADIUS - 0.1), f(v, RADIUS - 0.1), f(v, 62), f(u, 62), SPRING, -1);       // the low dark ceiling round it
    B.style(K.PLAIN, '#8C8F97').bar(pt(i, RADIUS, 0.5), pt(i + 1, RADIUS, 0.5), 0.7, 1);
  }
  const oval = (t, k) => [2.75 * k * Math.cos(t), 2 * k * Math.sin(t)], top = P.top - 0.95;                       // the ring at the top
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, b = a + Math.PI / 12; B.style(K.PLAIN, '#08090B').flat([0, 0], oval(a, 1), oval(b, 1), oval(b, 1), top, -1); B.style(K.PLAIN, '#9A9DA6').flat(oval(a, 1), oval(b, 1), oval(b, 1.22), oval(a, 1.22), top - 0.05, -1); B.wall(oval(a, 1), oval(b, 1), top - 0.05, top + 0.5, [0, 0]); B.wall(oval(a, 1.22), oval(b, 1.22), top - 0.05, top + 0.9, [oval(a, 9)[0], oval(a, 9)[1]], { dir: 1 }); }
  await rest();

  // ------------------------------------------------------------------ the long sides: a truss with lamps, banners under it; loudspeakers round the board
  const y = 15.6, lamp = (x, z, h, tx, tz) => { const l = Math.hypot(tx, tz); B.quad([x - 0.2, h, z - 0.2 * Math.sign(z)], [x + 0.2, h, z - 0.2 * Math.sign(z)], [x + 0.2, h + 0.34, z], [x - 0.2, h + 0.34, z], [tx / l, -1, tz / l]); };
  for (const s of [-1, 1]) {
    const z = s * 33.2; B.style(K.PLAIN, '#3C4048'); for (const [dy, dz] of [[0, 0], [1.1, 0], [0.55, s * 0.8]]) B.bar([-24, y + dy, z + dz], [24, y + dy, z + dz], 0.12);
    for (let x = -24; x < 24; x += 2) { B.bar([x, y, z], [x + 2, y + 1.1, z], 0.06); B.bar([x + 2, y + 1.1, z], [x + 2, y, z], 0.06); }
    for (const x of [-22, -11, 0, 11, 22]) B.bar([x, y + 1, z], [x, dome(Math.hypot(x, z)) - 0.2, z], 0.06);
    for (let i = 0; i < 8; i++) {
      const x = -21 + i * 6; B.style(K.PLAIN, '#16181C').block(rect(x, z - s * 0.35, 2.5, 0.5), y - 0.15, y + 0.55, { under: true });
      B.style(K.LAMP, '#FFF6E2', 1.7); for (const r of [0, 1]) for (let j = 0; j < 5; j++) lamp(x - 1 + j * 0.5, z - s * (0.62 + r * 0.04), y - 0.1 + r * 0.36, 0, -s);
    }
    for (let i = 0; i < 12; i++) {                                                             // plain banners, white in gold
      const x = -21.5 + i * 3.9, b = (w, lo, hi, d) => B.wall([x - w, z + d], [x + w, z + d], lo, hi, [0, d], { dir: 1 });
      for (const d of [-0.03, 0.03]) { B.style(K.PLAIN, GOLD); b(1.15, y - 3.1, y - 0.3, d); B.style(K.PLAIN, '#ECEAE2'); b(1.02, y - 2.97, y - 0.43, d * 1.6); B.style(K.PLAIN, NAVY); b(0.6, y - 1, y - 0.84, d * 2.2); b(0.6, y - 2.6, y - 2.44, d * 2.2); }
    }
  }
  const hex = (i, r) => [r * Math.cos(i * Math.PI / 4 + 0.39), r * Math.sin(i * Math.PI / 4 + 0.39)];
  for (let i = 0; i < 8; i++) {
    const a = hex(i, 8), b = hex(i + 1, 8), h = 21.5; B.style(K.PLAIN, '#3C4048'); for (const d of [0, 0.7]) B.bar([a[0], h + d, a[1]], [b[0], h + d, b[1]], 0.09); B.bar([a[0], h, a[1]], [b[0], h + 0.7, b[1]], 0.05); B.bar([a[0], h, a[1]], [a[0], dome(8) - 0.3, a[1]], 0.05);
    B.style(K.PLAIN, '#17181B'); const n = [a[0] / 8, a[1] / 8]; B.block(rect(a[0], a[1], 1.1, 1.3, -n[1], n[0]), h - 1.9, h - 0.1, { under: true }); B.style(K.PLAIN, '#2C2E33').wall(...[-0.45, 0.45].map((k) => [a[0] - n[1] * k + n[0] * 0.66, a[1] + n[0] * k + n[1] * 0.66]), h - 1.8, h - 0.2, n, { dir: 1 });
  }
  // struts under the balcony: they lean out of the concourse. With the seats, because those give way to the camera
  for (let i = 0; i < 22; i++) { const s = P.ring.len * (i + 0.5) / 22; if (H.inGap(s) || H.inLobby(s)) continue; const p = (d, h) => { const q = at(s, d); return [q[0], h, q[1]]; }; H.seats.style(0, '#24272D', 2).bar(p(3.6, P.con.y), p(1.1, 10.3), 0.34, 0.5); H.seats.bar(p(3.6, P.con.y), p(6, 10.3), 0.3, 0.45); H.solid(H.round(...at(s, 3.6), 0.35, 6), P.con.y, P.con.y + 1.6, false); }
  return H.done();
}
