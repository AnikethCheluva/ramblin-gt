// Four lines cross. Red and Gold below: orange tile, dark ceiling with lines of light, an old shop front saved in the
// wall. Blue and Green above, a quarter turned: pale marble under long barrel coffers.
import { makeParts, quarterTurn, END } from '../parts.js';
import { TO, SW, DOTS, sides, overhead, arcPts, PI, min, max, abs, L, R, SH, BLUE } from './common.js';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 19.7, y: 10.3, z: 13.3, yaw: L }];
export default async function build({ p, kit, pause, ...S }) {
  S = { p, ...S };
  const W = 13.5, B = 5.8, C = 10.3, orange = '#CF5B33', marble = '#D6CFC4', floor = '#76726A', D = 7.5;
  const Z0 = -8.7, Z1 = 21.3, A0 = 31, A1 = 53;                      // the crossing, and the tall part with the old front
  const gold = { color: floor, kind: 'stone', warn: '#E5B833', pale: '#8E8A80' };
  for (const s of [-1, 1]) p.tracks(s < 0 ? -8.5 : 4.5, s < 0 ? -4.5 : 8.5, [s * 6.5]);
  p.platform(-4.84, 4.84, [-4.84, 4.84], gold);
  for (const s of [-1, 1]) p.platform(min(s * 8.16, s * W), max(s * 8.16, s * W), [s * 8.16], gold);
  // Red and Gold walls: orange tile to 2.7 m, pale stone above
  sides(p, W, -END, END, 0, 2.7, orange, 'tile'); for (const [a, b, y] of [[-END, Z0, 5.4], [Z0, Z1, 4.15], [Z1, A0, 5.4], [A1, END, 5.4]]) sides(p, W, a, b, 2.7, y, marble, 'tile');
  p.wall(W, A0, W, A1, 2.7, 11, marble, 'tile'); p.wall(-W, A1, -W, A0, 2.7, 11, marble, 'tile');
  for (const s of [-1, 1]) p.endWall(s, -W, W, [-6.5, 6.5], 5.4, marble, 'tile');
  await pause();
  const up = [[-1.6, 3.2, 1.6, 9.9], [-W, 3.2, -11, 9.9], [11, 3.2, W, 9.9]], dark = { pitch: 0.75, w: 0.5, color: '#3C3E42', back: '#101114', gap: 0.25 };
  p.slats(-W, -END, W, Z0, 5.1, dark); p.slats(-W, Z1, W, A0, 5.1, dark); p.slats(-W, A1, W, END, 5.1, dark); p.slats(-W, A0, W, A1, 10.7, dark);
  p.slats(-W, Z0, W, Z1, 4.0, { ...dark, gap: 0.12, holes: up });
  for (const [z, a, b, s] of [[Z0, 4, 5.4, -1], [Z1, 4, 5.4, 1], [A0, 5.1, 11, 1], [A1, 5.1, 11, -1]]) s > 0 ? p.wall(-W, z, W, z, a, b, marble, 'tile', { solid: false }) : p.wall(W, z, -W, z, a, b, marble, 'tile', { solid: false });
  await pause();
  for (const [a, b, y] of [[-END, Z0, 5], [Z1, A0, 5], [A0, A1, 10.6], [A1, END, 5], [Z0, Z1, 3.96]]) for (const s of [-1, 1]) {
    p.flat(s * 4.2 - 0.09, a, s * 4.2 + 0.09, b, y, false, '#F4F7FF', 'light'); p.flat(s * 9.2 - 0.09, a, s * 9.2 + 0.09, b, y, false, '#F4F7FF', 'light');
    if (y > 4.5) p.flat(s * 6.5 - 0.1, a, s * 6.5 + 0.1, b, y, false, '#2B7FD6', 'light');
  }
  // square marble columns on the island
  for (let z = -84; z <= 84; z += 12) if (z < -4 || z > 14) { const h = z > A0 && z < A1 ? 10.94 : 5.34; kit.box(0, 0, z, 1.3, h, 1.3, marble, { kind: 'tile', solid: true, walk: false, top: false, bottom: false }); p.sign(S.name, 0, 2.5, z - 0.67, 0, 1.24, 0.2325); p.sign(S.name, 0, 2.5, z + 0.67, PI, 1.24, 0.2325); if (z % 24) { p.bench(1.05, z, { color: '#5E5B55' }); p.bench(-1.05, z, { color: '#5E5B55' }); } else p.bin(0, z + 1.4); }
  facade(p, (u, t, d) => [W - 0.02 - d, t, 42 + u], 20);
  await pause();
  for (const s of [-1, 1]) for (let z = -80; z <= 80; z += 20) if (abs(z - 42) > 13 || s < 0) p.sign(S.name, s * (W - 0.04), 3.1, z, s < 0 ? R : L, 2.4, 0.45);
  overhead(S, 'ns', { 1: 3, '-1': -3 }, 3.2, 5.1, [-46, 26], [-28, 62]);
  for (const d of [1, -1]) p.hang(TO.ns[d], d * 10, 3.2, -30, 0, 1.9, 0.36, 5.1, DOTS.ns);
  for (const x of [-12.2, 0, 12.2]) p.hang('Blue, Green, EXIT', x, 3.2, -1, 0, 1.9, 0.36, 4, ['Blue', 'Green']);
  for (const x of [-12.2, 0, 12.2]) p.flight(x, 1.2, 0, B, PI, { len: 8.7, w: x ? 2.4 : 3, rise: 0.187, cheeks: x ? [Math.sign(x)] : [-1, 1], cheek: marble, cheekKind: 'tile', color: '#8C877C' });
  await pause();
  // ---------------- Blue and Green
  const k2 = quarterTurn(kit, -0.3, B, 6.3), q = makeParts(k2, S.p.atlas), inB = (a, b, c, d) => [min(b, d), -max(a, c), max(b, d), -min(a, c)];   // [x0, z0, x1, z1] here -> there
  const toB = ([x0, z0, x1, z1]) => [z0 - 6.3, -(x1 + 0.3), z1 - 6.3, -(x0 + 0.3)], put = (b) => ({ x: -b.z - 0.3, y: b.y + B, z: b.x + 6.3, yaw: b.yaw + R, net: b.net, dir: b.dir });
  const pave = { color: '#6A5F54', kind: 'tile', warn: '#E5B833', pale: '#A49E92', t: 0.5 };
  for (const s of [-1, 1]) q.tracks(s < 0 ? -9.5 : 5.5, s < 0 ? -5.5 : 9.5, [s * D]);
  q.platform(-5.84, 5.84, [-5.84, 5.84], { ...pave, holes: up.map(toB) });
  for (const s of [-1, 1]) q.platform(min(s * 9.16, s * 15), max(s * 9.16, s * 15), [s * 9.16], pave);
  for (const h of up.map(toB)) q.rimWalls(...h, -1.85, 0, marble, 'tile', { solid: false });
  for (const h of up) p.guard(h[0], h[1], h[2], h[3], B, h[0] < -2 ? ['z1', 'x0'] : h[0] > 2 ? ['z1', 'x1'] : 'z1', { solid: true, color: marble, kind: 'tile' });
  for (const s of [-1, 1]) p.parapet(s * W, 3.2, s * W, 9.9, B, 1.08, 0.18, marble, 'tile');
  sides(q, 15, -END, END, 0, 4.4, marble, 'tile');
  for (const s of [-1, 1]) q.endWall(s, -15, 15, [-D, D], 4.4, marble, 'tile');
  await pause();
  const down = [[15, 5, 21.7, 7.6], [15, 18.7, 21.7, Z1], [15, Z0, 21.7, -6.1], [-21.7, 5, -15, 7.6]];   // stairs to the concourse
  barrels(q, -15, -END, 15, END, 3.8, down.map(toB));
  for (const h of down) p.rimWalls(...h, B + 3.75, C - 0.4, marble, 'tile', { solid: false });
  await pause();
  for (let z = -84; z <= 84; z += 12) for (const s of [-1, 1]) if (abs(z + 0.3) > 24.5) k2.box(s * 2.9, 0, z, 1.1, 3.85, 1.1, marble, { kind: 'tile', solid: true, walk: false, top: false, bottom: false });
  for (const s of [-1, 1]) for (let z = -80; z <= 80; z += 20) if (z !== -20) q.sign(S.name, s * 14.96, 2.5, z, s < 0 ? R : L, 2.4, 0.45, { bg: BLUE });
  for (const s of [-1, 1]) for (const z of [-60, -34, 34, 60]) { q.bench(s * 14.5, z, { color: '#8C877C', walk: true }); q.bin(s * 13.95, z + 3); }
  overhead(S, 'ew', { 1: 4.4, '-1': -4.4 }, 2.75, 3.8, [-50, 50], [-30, 30], q, put);
  for (const s of [-1, 1]) q.hang('Red and Gold', 0, 2.75, s * 15, 0, 1.9, 0.36, 3.8, ['Red', 'Gold']);
  q.hang('EXIT   Forsyth St', 0, 2.75, -26, 0, SW, SH, 3.8, [], { glow: true }); q.hang('EXIT   Forsyth St', 0, 2.75, 26, 0, SW, SH, 3.8, [], { glow: true });
  await pause();
  // ---------------- concourse
  const cw = 22, cz0 = -14, cz1 = 26, ct = 14.6;
  p.deck(-cw, cz0, cw, cz1, C, { t: 0.4, color: '#6A5F54', kind: 'tile', under: null, rim: marble, holes: down });
  for (const [x, z, w, yaw, ch] of [[23.1, 6.3, 2.5, L, [-1, 1]], [23.1, 20.05, 2.4, L, [1]], [23.1, -7.45, 2.4, L, [-1]], [-23.1, 6.3, 2.5, R, [-1, 1]]]) p.flight(x, z, B, C, yaw, { len: 8.1, w, rise: 0.1667, cheeks: ch, cheek: marble, cheekKind: 'tile', color: '#8C877C' });
  for (const [i, h] of down.entries()) p.guard(h[0], h[1], h[2], h[3], C, [i < 3 ? 'x0' : 'x1'], { solid: true, color: marble, kind: 'tile' });
  sides(p, cw, cz0, cz1, C, ct, marble, 'tile'); p.wall(-cw, cz0, cw, cz0, C, ct, marble, 'tile'); p.wall(cw, cz1, -cw, cz1, C, ct, marble, 'tile');
  p.coffers(-cw, cz0, cw, cz1, ct - 0.9, { pitch: 5, depth: 0.85, bw: 0.6, beam: '#B3ADA1', panel: '#86817A', lamp: 1, r: 0.32 });
  await pause();
  for (const [x, zz, f] of [[0, cz0 + 0.05, PI], [-12, cz1 - 0.05, 0], [8, cz1 - 0.05, 0]]) {       // closed for the works above
    kit.box(x, C, zz, 8, 2.9, 0.08, '#8E9092', { shade: false }); for (let i = 1; i < 12; i++) p.bar([x - 3.95, C + i * 0.24, zz + (f ? 0.05 : -0.05)], [x + 3.95, C + i * 0.24, zz + (f ? 0.05 : -0.05)], 0.05, 0.03, '#6B6D70');
    p.sign('Closed for construction', x, C + 3.3, zz + (f ? 0.06 : -0.06), f, 2.88, 0.54, { bg: '#D9822B' });
  }
  p.gates(9.5, 11, 6, 0, C); for (const [a, b] of [[7, cz0], [15, cz1]]) kit.railing(9.5, a, 9.5, b, { y: C, color: '#55585C' });
  for (const [x, z] of [[-9, -8], [-9, 20], [3, -8], [3, 20]]) kit.box(x, C, z, 1.4, ct - C, 1.4, marble, { kind: 'tile', solid: true, walk: false, top: false, bottom: false });
  p.tickets(21.5, 0, L, C);
  p.hang('All trains', 6, C + 2.7, 11, L, 1.9, 0.36, ct - 0.9, ['Blue', 'Green', 'Red', 'Gold']);
}

// Five Points: the saved front of an old bank building: cream brick, carved bands, two tall arched windows over square ones.
function facade(p, at, w) {
  const cream = '#E2D3AE', stone = '#EDE2C6', frame = '#57381F', glass = '#3C4A54', A = 3.2, Y = 6.1;   // arch half width, its springing
  const box = (a, b, c, d, d0, d1, k, kind) => p.strip(at, [[a, b], [c, b]], [[a, d], [c, d]], d0, d1, k, kind);
  box(-w / 2, 0, w / 2, 10.6, 0, 0.12, cream, 'brick');
  for (const c of [-4.6, 4.6]) {
    box(c - A, 0.55, c + A, 3.5, 0.12, 0.14, glass); p.strip(at, [[c - A, 4.35], [c - A, Y], ...arcPts(c, Y, A, PI, PI / 2, 6).slice(1)], [[c + A, 4.35], [c + A, Y], ...arcPts(c, Y, A, 0, PI / 2, 6).slice(1)], 0.12, 0.14, glass);
    for (const s of [-1, 1]) { box(c + s * A - 0.1, 0.5, c + s * A + 0.1, 3.5, 0.12, 0.26, frame); box(c + s * A - 0.1, 4.35, c + s * A + 0.1, Y, 0.12, 0.26, frame); }
    for (const x of [-1.07, 1.07]) { box(c + x - 0.06, 0.5, c + x + 0.06, 3.5, 0.12, 0.24, frame); box(c + x - 0.06, 4.35, c + x + 0.06, Y + 2.85, 0.12, 0.24, frame); }
    for (const t of [0.5, 2.1, 3.4, 4.3, Y]) box(c - A, t, c + A, t + 0.12, 0.12, 0.25, frame);
    p.strip(at, arcPts(c, Y, A + 0.12, 0, PI, 12), arcPts(c, Y, A - 0.1, 0, PI, 12), 0.12, 0.27, frame);
    p.strip(at, arcPts(c, Y, A + 0.62, 0, PI, 12), arcPts(c, Y, A + 0.12, 0, PI, 12), 0.12, 0.34, stone);
    p.strip(at, arcPts(c, Y, A * 0.55, 0, PI, 8), arcPts(c, Y, A * 0.55 - 0.1, 0, PI, 8), 0.12, 0.24, frame);
    box(c - A, 3.55, c + A, 4.28, 0.12, 0.3, stone); for (let i = 0; i < 6; i++) box(c - A + 0.2 + i * 1.04, 3.68, c - A + 0.95 + i * 1.04, 4.14, 0.3, 0.36, '#CDB98C');
    box(c - 0.28, Y + A, c + 0.28, Y + A + 0.75, 0.12, 0.45, stone);
  }
  for (const x of [-8.95, 0, 8.95]) {                                                // pilasters with carved heads
    box(x - 0.75, 0, x + 0.75, 8.2, 0.12, 0.4, cream, 'brick'); box(x - 0.9, 0, x + 0.9, 0.5, 0.12, 0.5, stone);
    for (const t of [2, 3.6, 5.2, 6.8]) box(x - 0.8, t, x + 0.8, t + 0.22, 0.4, 0.5, '#CDB98C');
    box(x - 0.85, 8.2, x + 0.85, 8.5, 0.12, 0.5, stone); box(x - 1.0, 8.5, x + 1.0, 9.05, 0.12, 0.58, '#CDB98C'); box(x - 1.15, 9.05, x + 1.15, 9.3, 0.12, 0.66, stone);
    for (const s of [-1, 1]) p.strip(at, arcPts(x + s * 0.85, 8.72, 0.3, PI / 2, PI * 1.5, 5), arcPts(x + s * 0.85, 8.72, 0.3, PI / 2, -PI / 2, 5), 0.5, 0.7, stone);
  }
  box(-w / 2, 9.75, w / 2, 10.05, 0.12, 0.6, stone); box(-w / 2, 10.05, w / 2, 10.6, 0.12, 0.85, stone);
  for (let i = 0; i < 26; i++) box(-w / 2 + 0.2 + i * 0.77, 9.5, -w / 2 + 0.55 + i * 0.77, 9.75, 0.12, 0.5, '#CDB98C');
}

// Five Points, Blue and Green: long barrels between beams, a tube of light across each bay.
function barrels(q, x0, z0, x1, z1, y, holes) {
  const n = 9, w = (x1 - x0) / n, beam = '#B7B1A5';
  for (const h of holes) q.pieces(h[0] - 0.35, h[1] - 0.35, h[2] + 0.35, h[3] + 0.35, [h], (...f) => q.flat(...f, y - 0.015, false, beam));   // a flat frame over the cut ends of the barrels
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w, b = a + w;
    q.pieces(a, z0, b, z1, holes, (xa, za, xb, zb) => {
      if (xb - xa < 0.6) return q.soffit(xa, za, xb, zb, y, beam);
      const m = (xa + xb) / 2, r = (xb - xa) / 2 - 0.22, A = q.arc(m, y, r, 0.5, PI, 0, 6);
      q.soffit(xa, za, xa + 0.22, zb, y, beam); q.soffit(xb - 0.22, za, xb, zb, y, beam);
      for (const [z, s] of [[za, 1], [zb, -1]]) if (holes.some((h) => h[0] < b && h[2] > a && (h[1] === z || h[3] === z))) for (let k = 1; k < 7; k++) q.quad([A[k - 1][0], y, z], [A[k][0], y, z], [...A[k], z], [...A[k - 1], z], [m, y, z + s * 9], '#CFC9BD');   // closed at a hole
      q.vault(A, za, zb, [m, y - 3], '#CFC9BD', undefined, 0.92);
      q.ceil(xa, za, xb, zb, y + 0.1);
      for (let z = Math.ceil(za / 4) * 4; z < zb; z += 4) { q.flat(xa, max(za, z - 0.2), xb, min(zb, z + 0.2), y - 0.01, false, beam); if (z + 2 < zb && i % 2 === 0) q.flat(m - 0.09, z + 1.1, m + 0.09, min(zb, z + 2.9), y + 0.22, false, '#FFF8E6', 'light'); }
    });
  }
}
