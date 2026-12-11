// State Farm Arena from inside: the bowl of bowl.js with the terrace, the walk behind it, the wall of suites on the bench-free side, wood
// and boards in the corners and dark steel under the roof. True to the arena's maps of 2026 and photographs of 2018 to 2023.
import { K } from './stadium_look.js';
import { ARENA as P } from './bowl_plan.js';
import { bowl, metaOf } from './bowl.js';
import { PIC } from './court.js';

const RED = '#C8102E', BLACK = '#1B1B1F', R = P.ring, WK = P.walk, DECK = 32, BACK = P.tiers[1].d + P.tiers[1].tread * P.tiers[1].n;
export const meta = metaOf(P, { dir: [0.25, 1, 0.28], tint: [1.02, 0.99, 0.95], shade: [0.42, 0.42, 0.45], bounce: [0.055, 0.045, 0.035] });

const look = {
  seat: '#2C2E34', dim: 0.92, pad: '#A50F26', trim: '#26282D', bench: '#1E2024', step: '#A39A88', soffit: '#2A2C30', floor: '#4A4A4D', apron: '#2B2C2F', signs: BLACK, warm: '#FFCF8A', wood: '#663610',
  conWalls: 34, conWall: [K.WOOD, '#7A5230'], high: [K.PLAIN, '#26282D'], conTop: 11.9, gapTop: WK.y, boardName: 'ATLANTA', out: BACK + 0.2,
  people: 620, shirts: ['#C8102E', '#C8102E', '#A5132B', '#1D1F23', '#1D1F23', '#E4E1DA', '#8C9096', '#31486B', '#D8D3C6', '#5B2333'], away: [-20, -34, -6, -11],
  court: { wood: '#DDC09F', arc: [1, 1, 1], lane: RED, border: BLACK, letters: '#F4F2EC', fill: RED, edge: BLACK, mid: 'ATLANTA', midW: 11.5, end: ['ATLANTA HAWKS', 'ATLANTA HAWKS'], side: 'ATLANTA, GEORGIA', dashes: 1, glow: '#B01A30', hall: [45, 37, 12.3, 28], lamps: [0, 2.2] },
  boards: { back: ['#26262B', '#0E0E11'], hot: '#F2B632', mid: 'ATLANTA', rest: ['ATLANTA', 'HAWKS'], words: ['ATLANTA', 'HAWKS', 'MAKE SOME NOISE', 'ATLANTA'], ribbon: '#A50F26', led: BLACK },
  lobby: { floor: '#8E8B86', ceil: '#C9C5BD', wall: [K.WOOD, '#8A5A34'], name: 'WELCOME TO ATLANTA', low: BACK - WK.d1 + 0.1 },
  ceiling(x, z, d, feet, s) {
    const t = P.towers.find((t) => Math.abs(s - t.c) < t.g), u = t ? s - t.c : 0, west = s > P.suites.s0 && s < P.suites.s1;
    if (feet < 11) return d > 1.8 && west ? 11.5 : t && (d > 6 || (d > 3.6 && u > 3)) ? 13.9 : DECK - 4;
    return u < -2.6 && feet < 15.5 && d > 6.8 && d < 9.1 ? 17 : DECK - 4;
  },
};

export async function build(ctx, kit) {
  const H = await bowl(ctx, kit, P, look), { B, at, rect, rest, solid, fence, rail, ringWall, cutsOf, screen, sign } = H, L = R.len;

  // ------------------------------------------------------------------ the walk behind the terrace, under the upper bowl; it goes round three sides
  const [c0, c1] = P.towers.map((t) => t.c), g = P.towers[0].g, pieces = [];
  for (const [s0, s1, n] of P.tiers[0].spans) { const c = cutsOf(s0, s1, n); for (let i = 0; i < n; i++) pieces.push([c[i], c[i + 1], WK.d0]); }
  for (const t of P.towers) for (const [a, b] of [[-g, 0], [0, 3], [3, g]]) pieces.push([t.c + a, t.c + b, P.con.d]);
  pieces.forEach(([s0, s1, d0], i) => {
    const q = [at(s0, d0), at(s1, d0), at(s1, WK.d1), at(s0, WK.d1)], deep = P.con.d - 0.1, r = [at(s0, deep), at(s1, deep), q[2], q[3]], lobby = s0 < P.lobby.s1 && s1 > P.lobby.s0, m = (s0 + s1) / 2;
    B.style(K.FLOOR, '#57575A').flat(...q, WK.y); if (d0 === WK.d0) B.style(K.TREAD, '#8C8A84', 99, 0.8).wall(q[0], q[1], WK.y - 0.35, WK.y, [0, 0]);
    else { B.style(K.PLAIN, look.trim).wall(q[0], q[1], WK.y - 0.35, WK.y, [0, 0]); if (s1 <= Math.round(s1) + 9 && !(P.towers.some((t) => Math.abs(s0 - t.c - 3) < 1e-6))) rail(q[0], q[1], WK.y, 1.05); }
    solid(r, WK.y - 0.4, WK.y);
    ringWall([s0, ...[P.lobby.s0, P.lobby.s1].filter((s) => s > s0 && s < s1), s1], WK.d1, WK.y, P.tiers[1].under + (d0 === WK.d0 ? 0 : 6), -1, look.conWall, lobby ? [[P.lobby.s0, P.lobby.s1, P.tiers[1].under]] : []);
    if (!lobby && d0 === WK.d0) H.stall(at(s0, WK.d1), at(s1, WK.d1), WK.y, i, at(m, 9));
  });
  for (const [s, o] of [[c0 + g, 1], [c1 - g, -1]]) { const a = at(s, 3.5), b = at(s, WK.d1); B.style(...look.conWall).wall(a, b, P.con.y, P.tiers[1].under, at(s - o * 9, 8)); fence(a, b, P.con.y - 0.2, P.tiers[1].under, 0.16); }   // it ends at the suites
  await rest();

  // ------------------------------------------------------------------ the suites: two lit floors with a row of chairs in front
  { const { s0, s1, floors } = P.suites, c = cutsOf(s0, s1, 12), tops = [floors[1] - 0.3, P.tiers[1].under];
    floors.forEach((y, f) => { for (let i = 0; i < 12; i++) {
      const [u, v] = [c[i], c[i + 1]], q = (a, b) => [at(u, a), at(v, a), at(v, b), at(u, b)], front = q(1.9, 3.6), lo = y - 0.3 - (f ? 0 : 0.1);
      H.ribbon(u, v, front[0], front[1], lo, y + 0.4); B.style(K.PLAIN, look.trim).wall(at(u, 2), at(v, 2), y, y + 0.4, at((u + v) / 2, 9)); B.flat(front[0], front[1], at(v, 2), at(u, 2), y + 0.4);
      B.style(K.CONC, '#3A3C41').flat(...q(1.9, 6), lo, -1); H.row(at(u, 2.3), at(v, 2.3), at(u, 3.2), at(v, 3.2), y + 0.02, 0, look.seat, 0.9, [0.3, 0.3], 99);
      B.style(K.FLOOR, '#4A4A4D').flat(...q(2, 3.6), y); B.style(K.SUITE).wall(front[3], front[2], y, tops[f], [0, 0], { u: u, unit: 1 });
      if (i) { B.style(K.PLAIN, '#3A2A1E').wall(at(u, 2.3), at(u, 3.6), y, tops[f], at(u + 2, 3)); B.wall(at(u, 2.3), at(u, 3.6), y, tops[f], at(u - 2, 3)); }
    } }); }
  await rest();

  // ------------------------------------------------------------------ the corners: wood and a board in front of the stairs; a wall behind them up to the roof
  P.towers.forEach((t, i) => {
    const west = i < 2, w = west ? 7.4 : 4.6, h = west ? 4.3 : 5, c = at(t.c, 0.2), o = at(t.c, 1.2), n = [o[0] - c[0], o[1] - c[1]], e = [-n[1], n[0]], p = (u, v) => [c[0] + e[0] * u + n[0] * v, c[1] + e[1] * u + n[1] * v];
    const box = [p(-w, 0), p(w, 0), p(w, 1.3), p(-w, 1.3)]; B.style(K.WOOD, look.wood); box.forEach((a, j) => B.wall(a, box[(j + 1) % 4], 11.6, 18.6, [a[0] + box[(j + 1) % 4][0] - 2 * p(0, 0.65)[0], a[1] + box[(j + 1) % 4][1] - 2 * p(0, 0.65)[1]], { dir: 1 })); B.style(K.PLAIN, '#26282D').flat(...box, 11.6, -1); B.flat(...box, 18.6);
    const k = west ? 6.6 : 3.65; B.style(K.PLAIN, '#111216').wall(p(-k - 0.15, -0.03), p(k + 0.15, -0.03), 12.2, 12.5 + h + 0.15, [-n[0], -n[1]], { dir: 1 }); screen(p(k, -0.06), p(-k, -0.06), 12.35, 12.35 + h, [-n[0], -n[1]], west ? PIC.wide : PIC.main, { u0: 1, u1: 0 });
    B.style(K.PLAIN, '#3A3D42'); for (const s of [-1, 1]) { const q = p(s * (w - 0.6), 0.65); B.block(H.round(...q, 0.28, 8), P.con.y, 11.6, { top: false }); solid(H.round(...q, 0.3, 6), P.con.y, 11.6, false); }
  });
  // the wall behind the upper rows, with light panels high up; the roof over all
  { const cuts = [...P.tiers[1].spans.flatMap(([a, b, n]) => cutsOf(a, b, n)), ...P.towers.map((t) => t.c)].map((s) => (s + L) % L).sort((a, b) => a - b), top = P.tiers[1]; cuts.push(cuts[0] + L);
    const yB = top.y + top.rise * top.n - 0.6;
    for (let i = 0; i + 1 < cuts.length; i++) { const s0 = cuts[i], s1 = cuts[i + 1], a = at(s0, BACK), b = at(s1, BACK), foot = H.inGap((s0 + s1) / 2) ? WK.y : yB; B.style(K.METAL, '#2C2F35').wall(a, b, foot, 28.4, [0, 0], { u: s0 }); B.style(K.GLOW, '#5A5F64').wall(a, b, 28.4, 30.4, [0, 0], { u: s0 }); B.style(K.METAL, '#2C2F35').wall(a, b, 30.4, DECK, [0, 0], { u: s0 }); fence(a, b, foot, DECK, 0.2); }
    for (const t of P.towers) for (const s of [t.c - g, t.c + g]) { const q = [WK.d1, BACK].map((d) => at(s, d)); B.style(K.METAL, '#2C2F35').wall(...q, WK.y, 23, at(t.c, 16)); }
    B.style(K.METAL, '#1D1F23').flat([-64, -56], [64, -56], [64, 56], [-64, 56], DECK, -1, [[-64, -56], [64, -56], [64, 56], [-64, 56]]); }
  await rest();

  // ------------------------------------------------------------------ dark steel: seven trusses across, five along, three catwalks, lamps
  const lo = P.top, hi = DECK - 0.4, steel = '#3A3E45', inside = (x, z) => R.find(x, z).d < BACK;
  for (const along of [0, 1]) for (let i = along ? -2 : -3; i <= (along ? 2 : 3); i++) {
    const c = i * (along ? 18 : 15.5), q = (u, y) => (along ? [u, y, c] : [c, y, u]), E = along ? 64 : 56, M = 4;
    B.style(K.PLAIN, steel);
    for (let u = -E; u < E; u += M) { if (!inside(...(along ? [u, c] : [c, u])) || !inside(...(along ? [u + M, c] : [c, u + M]))) continue; B.bar(q(u, lo), q(u + M, lo), 0.42, 0.42); B.bar(q(u, hi), q(u + M, hi), 0.36, 0.36); B.bar(q(u, lo), q(u, hi), 0.22); const up = (u / M) & 1; B.bar(q(u, up ? lo : hi), q(u + M, up ? hi : lo), 0.22); }
  }
  for (const z of [-27, -9, 9, 27]) { B.style(K.PLAIN, '#24272C').bar([-46, lo - 0.5, z * 0.75], [46, lo - 0.5, z * 0.75], 0.9, 0.12); for (const s of [-0.45, 0.45]) B.bar([-46, lo + 0.5, z * 0.75 + s], [46, lo + 0.5, z * 0.75 + s], 0.05); }
  for (const z of [-20.2, -6.8, 6.8, 20.2]) for (let i = 0; i < 10; i++) { const x = -27 + i * 6; B.style(K.PLAIN, '#16181C').block(rect(x, z, 1.5, 0.7), lo - 1, lo - 0.6); B.style(K.LAMP, '#FFF8EA', 1.8); for (const s of [-0.38, 0.38]) B.flat(...rect(x + s, z, 0.6, 0.5), lo - 1.01, -1); }
  for (const s of [-1, 1]) for (let i = -2; i < 2; i++) { const z = s * 41, a = [i * 14, lo + 1.6, z], b = [i * 14 + 14, lo + 1.6, z]; B.style(K.PLAIN, '#6E747A').bar(a, b, 1, 1); }   // ducts
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) {                  // plain banners in the corners
    const x = sx * (24 + i * 4.4), z = sz * (33 - i * 3.4), d = [-sx, -sz], [bg, fg] = i % 2 ? ['#EDEAE2', RED] : [RED, '#F4F2EC'];
    for (const f of [1, -1]) sign('ATLANTA', x + d[0] * 0.02 * f, z + d[1] * 0.02 * f, 23.6, 3, 0.9, d[0] * f, d[1] * f, { bg, fg, glow: 0.12, px: 40 });
    const l = Math.SQRT1_2, e = [d[1] * l * 1.5, -d[0] * l * 1.5]; for (const f of [1, -1]) B.style(K.PLAIN, bg).wall([x - e[0] + d[0] * 0.02 * f, z - e[1] + d[1] * 0.02 * f], [x + e[0] + d[0] * 0.02 * f, z + e[1] + d[1] * 0.02 * f], 19.8, 23.6, [d[0] * f, d[1] * f], { dir: 1 });
    B.style(K.PLAIN, steel); for (const k of [-1, 1]) B.bar([x + e[0] * k * 0.95, 24.5, z + e[1] * k * 0.95], [x + e[0] * k * 0.95, lo, z + e[1] * k * 0.95], 0.04);
  }
  return H.done();
}
