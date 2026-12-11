// The Krog Street Tunnel and what stands around it: the road under the Hulsey Yard tracks with its three rows of columns and raised
// walks, both portals, the MARTA viaduct along DeKalb Avenue, the edge of the yard with its trailers, the long painted wall on Wylie
// Street and the Krog Pocket Park (2026). Houses and shops on both sides: tunnel_town.js; paint: tunnel_paint.js.
// Levels and lines from USGS lidar (2018) and the 2024 aerial; sizes marked "est." are read from photographs.
import * as THREE from 'three';
import { writer, at, lerp, offset } from '../downtown/pemberton_kit.js';
import { paint, K, AX, ASPECT } from './tunnel_paint.js';
import { SUPPRESS, town } from './tunnel_town.js';

export const meta = {
  key: 'es_tunnel', name: 'Krog Street Tunnel', anchor: [3119, 2400], replaces: ['ponce_krog'], keepNames: true,
  names: [{ name: 'Krog Street Tunnel', sub: 'Street art since the 1960s', ring: [3089.3, 2345.3, 3107.2, 2338.8, 3150.2, 2457.4, 3132.3, 2463.9] }],   // mouth to mouth, less the 6 m a name reaches out; the houses keep their own names
  // the tunnel's lanes and walks, the two tracks of the viaduct, lanes of the yard over the tunnel, the trail's crossing of DeKalb Avenue, then the buildings of tunnel_town.js
  osmIds: ['w44062162', 'w662899138', 'w722838795', 'w741059566', 'w742982462', 'w1387073215', 'w741059565', 'w741059567', 'w905879533', 'w46226105',
    'w871673964', 'w871673965', 'w871673946', 'w871673953', 'w1353860787', ...SUPPRESS],
};

// ---------------------------------------------------------------- lines and levels (metres; t along Krog St from its north mouth, s across, + west)
const P = (t, s) => [AX.x + AX.ux * t - AX.uz * s, AX.z + AX.uz * t + AX.ux * s];
const toTS = (x, z) => { const a = x - AX.x, b = z - AX.z; return [a * AX.ux + b * AX.uz, b * AX.ux - a * AX.uz]; };
const ROAD = [[-42, 25.7], [-28, 25.15], [-13, 24.4], [-1, 24.2], [8, 24.18], [122, 23.75], [131, 23.95], [142, 24.75], [150, 25.05]];
const N = 7.6, S = 121.6;                                 // the faces of the two portals
const WW = 7.5, WE = -8.9, PW = 5.1, PE = -4.9, PC = 0.3; // outer walls; the rows of piers (west, east, middle)
const CEIL = 28.15, NB = 24.25;
const WALK_W = [[0.6, 24.36], [7, 24.45], [16, 24.75], [40, 24.72], [S, 24.5], [132, 24.6], [146, 24.95]];
const WALK_E = [[0.6, 24.45], [7, 24.5], [16, 24.75], [40, 24.72], [S, 24.6], [135, 24.85], [146, 25.2]];
// the wall on Wylie Street: its foot's line from Carroll Street to the tunnel and from the tunnel to the corrugated part
export const WALL_W = [[2866, 2557.5], [2903, 2546.2], [2940, 2534.8], [2970, 2525.6], [3000, 2516.3], [3040, 2505.3], [3060, 2499.5], [3080, 2494], [3100, 2487.5], [3122.5, 2481.5], [3132.8, 2460.8]];
export const WALL_E = [[3148.7, 2453.8], [3169.5, 2468], [3200, 2459.8], [3220, 2453], [3240, 2446.3], [3260, 2441]];
const PANELS = [[3260, 2441], [3280, 2435.5], [3300, 2431], [3320.5, 2427], [3340, 2426], [3360, 2426.5], [3400, 2429], [3440, 2432], [3478, 2434.5]];
const FOOT = [[2866, 25.6], [2880, 25.2], [2908, 23.8], [2927, 22.8], [2940, 22.1], [2950, 21.6], [2968, 20.95], [2988, 20.7], [3010, 20.9], [3029, 21.2], [3050, 21.7], [3070, 22.2], [3090, 22.95], [3110, 23.7], [3122, 24.3], [3133, 24.5], [3149, 24.7], [3157, 25.1], [3165, 25.8], [3170, 26.2], [3189, 26.9], [3209, 27.8], [3228, 28.6], [3245, 29.2], [3260, 29.5]];
const YARD = [[2866, 28.3], [3030, 28.3], [3060, 28.4], [3100, 28.5], [3122, 28.65], [3133, 29.05], [3149, 29.2], [3260, 29.2]];
const TOP = [[2866, 31.35], [3105, 31.35], [3122, 31.1], [3133, 30.5], [3149, 30.5], [3260, 30.65]];
const DEKALB = [[2883, 2402], [2990, 2370], [3048, 2353], [3096, 2338], [3152, 2324], [3206, 2310], [3287, 2293]];
const LOWTOP = [[2950, 27.2], [3000, 27.0], [3048, 26.3], [3092, 25.5], [3110, 25.7], [3140, 27.4], [3165, 28.8], [3190, 30.2]];
const BANK = 29.45;
const RED = '#8A4A3C', PALE = '#A9A295', DARK = '#3B3A38';

// nearest point of a line: [distance, side (+ on the (dz, -dx) side), x there]
function near(L, x, z) {
  let best = [Infinity, 0, 0];
  for (let i = 0; i < L.length - 1; i++) {
    const [ax, az] = L[i], dx = L[i + 1][0] - ax, dz = L[i + 1][1] - az, l = dx * dx + dz * dz, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), px = ax + dx * k, pz = az + dz * k, d = Math.hypot(x - px, z - pz);
    if (d < best[0]) best = [d, (x - ax) * dz - (z - az) * dx, px];
  }
  return best;
}

// Boulevard goes under Decatur Street in a cut that the 5 m grid makes too wide: its side lanes climb to the crossing on the rims.
const RIMS = [[[2404, 2521], [2413, 2545], [2418, 2566]], [[2427, 2528], [2436, 2551], [2440, 2560]]];
// ... and the cut itself is level from wall to wall, one even slope down to the mouth (by x; the survey's grid has every second node on its
// bank). The side lanes stand level beside it on their outer banks (levelSt in ground.js), their kerbs' faces are the walls.
const LID = [[2425.2, 2551.6], [2450, 2618]], CUT = [[2374.6, 2414], [2427.2, 2557]], BED = [[2400, 27.9], [2402.5, 27.35], [2408, 26.7], [2413.6, 26], [2419, 25.3], [2425.4, 24.4]];

// The 5 m grid under what is dug out here: the road bed, the street side of the retaining walls. What lies above it again (yard, banks) is built below.
export function grade(T) {
  for (let z = 2515; z < 2580; z += 5) for (let x = 2395; x < 2450; x += 5) if (RIMS.some((L) => near(L, x, z)[0] < 5)) { const k = Math.round((z - T.z0) / T.dx) * T.nx + Math.round((x - T.x0) / T.dx); T.H[k] = Math.max(T.H[k], 29.4); }
  for (let z = 2470; z < 2560; z += 5) for (let x = 2405; x < 2445; x += 5) {
    const [d, , px] = near(CUT, x, z);
    if (px > 2400 && d < (px > 2420 ? 9.5 : 11)) T.H[Math.round((z - T.z0) / T.dx) * T.nx + Math.round((x - T.x0) / T.dx)] = at(BED, px);
  }
  // the yard beside the underpass is level with its lid: the survey's hollow is wider than the road
  for (let z = 2560; z < 2612; z += 5) for (let x = 2400; x < 2480; x += 5) { const d = near(LID, x, z)[0], k = Math.round((z - T.z0) / T.dx) * T.nx + Math.round((x - T.x0) / T.dx); if (d > 11 && d < 24) T.H[k] = Math.max(T.H[k], 28.9); }
  for (let j = Math.floor((2296 - T.z0) / T.dx); j * T.dx + T.z0 < 2566; j++) for (let i = Math.floor((2862 - T.x0) / T.dx); i * T.dx + T.x0 < 3264; i++) {
    const x = T.x0 + i * T.dx, z = T.z0 + j * T.dx, k = j * T.nx + i, [t, s] = toTS(x, z);
    if (t > -42 && t < 150 && Math.abs(s + 0.7) < (t > -1 && t < 124 ? 14.2 : 6.4)) { T.H[k] = at(ROAD, t); continue; }
    for (const L of [WALL_W, WALL_E]) {
      const [d, side, px] = near(L, x, z);
      if (d < 7.4 && px > L[0][0] + 0.1 && px < L[L.length - 1][0] - 0.1) T.H[k] = side > 0 ? at(FOOT, px) - 0.25 : Math.min(T.H[k], at(FOOT, px));
    }
    if (x > 2950 && x < 3192 && (t < 0 || Math.abs(s) > 14)) { const [d, side] = near(DEKALB, x, z); if (side < 0 && d < 14.2) T.H[k] = Math.min(T.H[k], at(LOWTOP, x) + (d < 10.2 ? -1.2 : (d - 8.9) * 0.45 - 0.5)); }   // the foot of the bank
  }
}

export async function build(ctx) {
  const mats = paint(ctx.look), group = new THREE.Group(), add = (W) => { for (const m of [...W.finish().children]) group.add(m); };
  // the writer counts u from right to left on a wall; letters have to read the other way
  const open = (key) => { const w = writer(ctx, `es_tunnel:${key}`, mats), wall = w.wall; w.wall = (L, lo, hi, c, k, o) => wall(L, lo, hi, c, k, k === K.ART || k === K.MURAL || k === K.ARTCORR ? { ...o, mirror: true } : o); return w; };
  let W = open('road');
  await tunnel(W, ctx);
  add(W);
  W = open('rail');
  await viaduct(W, ctx);
  await yard(W, ctx);
  add(W);
  for (const part of town) { W = open(part.name); await part(W, ctx, kit(W)); add(W); }
  return group;
}

const sign = (W, text, p, r, h, fg, bg, wide = 1) => {
  const s = ASPECT[text], H2 = h * 1.62, w = H2 * s.a / 2 * wide, y = p[1] - h * 0.36;
  W.quad([p[0] - r[0] * w, y, p[2] - r[1] * w], [p[0] + r[0] * w, y, p[2] + r[1] * w], [p[0] + r[0] * w, y + H2, p[2] + r[1] * w], [p[0] - r[0] * w, y + H2, p[2] - r[1] * w], bg, K.SIGN, { p: fg, t: [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]] });
};
const kit = (W) => ({ sign: (...a) => sign(W, ...a) });
const at3 = (p, y) => [p[0], y, p[1]];
// a pipe along L at the height y(x, z) + up
const pipe = (W, L, y, up, r, colour) => { for (let i = 0; i < L.length - 1; i++) W.tube(at3(L[i], y(...L[i]) + up), at3(L[i + 1], y(...L[i + 1]) + up), r, 4, colour); };

// ---------------------------------------------------------------- the tunnel
async function tunnel(W, ctx) {
  const road = (t) => at(ROAD, t);
  // the road, from kerb to kerb
  const END = toTS(3140.4, 2459.8)[0] + 0.5;   // where the street goes on
  W.sheet([P(0, PE + 0.25), P(END, PE + 0.25), P(END, PW - 0.25), P(0, PW - 0.25)], '#85807A', K.FLOOR, 0.05);
  // the trail's crossing of DeKalb Avenue, painted in 2026: pale blue and yellow stones on dark violet between two white lines
  {
    const a = [3104.9, 2343.1], b = [3088.6, 2333.2], g = ctx.ground?.drawnAt ? (x, z) => ctx.ground.drawnAt(x, z) + 0.1 : W.H, L = [a, b];
    W.sheet([...offset(L, 1.75), ...offset(L, -1.75).reverse()], '#FFFFFF', K.STONES, 0.06, { y: g, x: a[0], z: a[1] });
  }
  // raised walks with painted kerb walls; outside the south mouth they widen to the walls
  for (const [L, pier, wall, sg] of [[WALK_W, PW, WW, 1], [WALK_E, PE, WE, -1]]) {
    const y = (t) => at(L, t), edge = pier - sg * 0.25, cut = [0.6, 7, 12, 16, 28, 40, 60, 80, 100, S, 127, 132, 139, 145];
    for (let i = 0; i < cut.length - 1; i++) {
      const a = cut[i], b = cut[i + 1], out = (t) => (t <= S ? wall : sg > 0 ? lerp(WW, 6.9, Math.min(1, (t - S) / 6)) : lerp(WE, -9.4, Math.min(1, (t - S) / 8)));
      const R = [P(a, edge), P(b, edge), P(b, out(b)), P(a, out(a))], ys = [y(a), y(b), y(b), y(a)];
      W.cap(R, ys, '#A7A196', K.PAVE, { p: 1.5 });
      const f = [P(a, edge), P(b, edge)]; if (sg < 0) f.reverse();
      W.wall(f, (x, z) => road(toTS(x, z)[0]) - 0.4, (x, z) => y(toTS(x, z)[0]), PALE, K.ART, { p: sg > 0 ? 3 : 4, u0: sg > 0 ? a : 200 - b, v0: road(a) - 0.1 });
      for (let t = a; t < b - 0.01; t += 2.5) { const e = Math.min(b, t + 2.5); W.solid([P(t, edge), P(e, edge), P(e, out(e)), P(t, out(t))], y((t + e) / 2), 20); }
    }
    W.wall(sg > 0 ? [P(0.6, wall), P(0.6, edge)] : [P(0.6, edge), P(0.6, wall)], 23.6, y(0.6), PALE, K.CONC);
    await W.breathe();
    // the outer wall, painted from end to end
    const w = [P(N, wall), P(S, wall)]; if (sg < 0) w.reverse();
    W.wall(w, (x, z) => y(toTS(x, z)[0]) - 0.3, CEIL, PALE, K.ART, { p: sg > 0 ? 5 : 6, v0: 24.3 });
    W.solidBar([P(N - 0.2, wall + sg * 0.35), P(S + 0.2, wall + sg * 0.35)], 0.66, 29, 20);
    // chain link between two pipes from pier to pier, and down the walks outside
    const fl = []; for (let t = N + 0.2; t < S; t += 22.6) fl.push(P(t, pier - sg * 0.12)); fl.push(P(S, pier - sg * 0.12), P(S + 9, pier), P(S + 18, pier));
    W.fence(fl, 1.05, (x, z) => y(toTS(x, z)[0]), { z: 11.05, post: null });
    for (let t = S + 2.5; t < S + 18.5; t += 2.5) W.post(...P(t, pier), 0.11, y(t) - 0.2, y(t) + 1.12, '#B9B2A8', K.ART);
  }
  await W.breathe();
  // ceiling, the beams over the piers, the columns
  W.cap([P(N, WE), P(S, WE), P(S, WW), P(N, WW)], CEIL, '#8D867A', K.CONC, { up: false });
  const n = 25, step = (S - N - 0.8) / n;
  [[PW, 10], [PC, 12], [PE, 14]].forEach(([s, seed], r) => {
    const L = [P(N + 0.4, s), P(S - 0.4, s)], foot = (t) => (r === 1 ? road(t) : at(r ? WALK_E : WALK_W, t)), yb = CEIL - 0.72;
    for (const [a, b, u] of [[offset(L, 0.27), 0, 0], [offset(L, -0.27), 1, 50]]) W.wall(b ? a.reverse() : a, yb, CEIL, '#9A9385', K.ART, { p: 64 + seed + b, v0: yb, u0: u });
    W.cap([P(N + 0.4, s - 0.27), P(S - 0.4, s - 0.27), P(S - 0.4, s + 0.27), P(N + 0.4, s + 0.27)], yb, '#8D867A', K.CONC, { up: false });
    for (let i = 0; i <= n; i++) {
      const t = N + 0.4 + i * step, y0 = foot(t), hw = r === 1 ? 0.36 : 0.3, box = (h) => [P(t - h, s - h), P(t + h, s - h), P(t + h, s + h), P(t - h, s + h)].reverse(), p = 32 + (i * 7 + seed) % 31, u0 = i * 9.7 + seed * 3;
      let y1 = y0;
      if (r === 1) { const A = box(0.62), B = box(0.4); y1 = y0 + 0.62; W.wall([...A, A[0]], y0 - 0.5, y0 + 0.08, '#8E887C', K.ART, { p, u0 }); W.wall([...A, A[0]], y0 + 0.08, y1, '#8E887C', K.ART, { p, top: [...B, B[0]], u0: u0 + 2 }); }
      const R = box(hw); W.wall([...R, R[0]], y1 - 0.2, yb, PALE, K.ART, { p, u0: u0 + 5, v0: y1 - 1.1 * ((i + r) % 3) });
      for (const d of [-1, 1]) if (i + d >= 0 && i + d <= n) {   // the haunches make eight-sided openings
        const a = P(t + d * hw, s - hw * 0.85), b = P(t + d * hw, s + hw * 0.85), c = P(t + d * (hw + 0.82), s + hw * 0.85), e = P(t + d * (hw + 0.82), s - hw * 0.85), yl = yb - 0.85, Q = d > 0 ? [a, b, c, e] : [b, a, e, c];
        W.quad(at3(Q[0], yl), at3(Q[1], yl), at3(Q[2], yb), at3(Q[3], yb), '#C9C3B7', K.ART, { p });
        for (const [m, o] of [[a, e], [b, c]]) { const g = [at3(m, yl), at3(o, yb), at3(m, yb)]; if ((m === a) === (d > 0)) g.reverse(); W.tri(...g, '#A79F90', K.ART, 64 + i); }
      }
      W.solid(box(r === 1 ? 0.45 : hw), CEIL, 20, { walkable: false });
    }
  });
  for (let k = 1; 9.2 * k < S - 2; k++) for (const [s, d] of [[PW, -1], [PE, 1]]) {   // wall lamps, where the shader has their light
    const q = P(9.2 * k, s + d * 0.36); W.post(...q, 0.3, 27.48, 27.62, DARK); W.post(...q, 0.24, 27.3, 27.48, '#FFE08A', K.GLOW);
  }
  for (const s of [PW - 0.4, PE + 0.4]) W.tube(at3(P(N + 1, s), CEIL - 0.08), at3(P(S - 1, s), CEIL - 0.08), 0.045, 4, '#4A4742');
  await W.breathe();

  // ------------- the mouths: beam, cornice, painted band, the wall ends; north: t = N facing -t, south: t = S facing +t
  for (const [t, d, words, y0, y1, y2] of [[N, -1, 'HELLO INMAN PARK', 28.05, 29.15, 30.35], [S, 1, 'HELLO CABBAGETOWN', 27.5, 28.65, 29.7]]) {
    const bar = (q, lo, hi, thick, colour, kind, p, e = 0.7) => { const R = [P(q, WE - e), P(q + d * thick, WE - e), P(q + d * thick, WW + e), P(q, WW + e)]; W.box(R, lo, hi, colour, kind, { p }); W.cap(R, lo, '#7d776c', K.CONC, { up: false }); return R; };
    const beam = bar(t - d * 0.5, y0, y1, 0.8, d > 0 ? '#B4AC9C' : '#4A474C', K.ART, d > 0 ? 74 : 81);
    bar(t - d * 0.5, y1, y1 + 0.14, 1.0, d > 0 ? '#B4AC9C' : '#2F4BB0', d > 0 ? K.CONC : K.PLAIN);
    const ground = d > 0 ? '#16181c' : '#E0B41C', b0 = y1 + 0.14;
    bar(t - d * 0.4, b0, y2, 0.5, ground, K.PLAIN);
    const face = t + d * 0.13, r = d > 0 ? [AX.uz, -AX.ux] : [-AX.uz, AX.ux], mid = P(face, (WE + WW) / 2), h = (y2 - b0) * 0.6;
    // coloured wedges behind the words
    for (let i = 0; i < 14; i++) { const s0 = WE + 0.2 + i * 1.18, a = at3(P(face - d * 0.02, s0), b0 + 0.03), b = at3(P(face - d * 0.02, s0 + 0.9), b0 + 0.03), c = at3(P(face - d * 0.02, s0 + (i % 2 ? 0.1 : 0.8)), y2 - 0.03); W.tri(...(d > 0 ? [b, a, c] : [a, b, c]), ['#17A8B4', '#E8532F', '#2D63C8', '#F0C23A'][(i * 3) % 4]); }
    sign(W, words, [mid[0], b0 + h * 0.42, mid[1]], r, h, d > 0 ? 0 : 1, ground, 1.5);
    const q = P(t + d * 0.32, d > 0 ? -3.4 : 2.6); sign(W, '12-2', [q[0], y0 + 0.42, q[1]], r, 0.34, 1, '#E9B52A');
    W.solid(beam, y2, y0, { walkable: true });
    for (const s of [WE, WW]) { const e = s < 0 ? -0.7 : 0.7, i = s - e * 0.03; W.box([P(t - d * 0.5, i), P(t + d * 0.3, i), P(t + d * 0.3, s + e), P(t - d * 0.5, s + e)], 23.5, y0, PALE, K.ART, { p: 20 + s }); }
    if (d > 0) W.fence([P(t - 0.15, WE - 0.6), P(t - 0.15, (WE + WW) / 2), P(t - 0.15, WW + 0.6)], 2.5, () => y2, { z: 12.5, post: '#8d9092' });
    else pipe(W, [P(t + 0.2, WE - 0.6), P(t + 0.2, WW + 0.6)], () => y2, 0.5, 0.03, '#9a9c9d');
  }
  await W.breathe();

  // ------------- north: wing walls with sloping copings, paved and painted slopes, the low wall along DeKalb Avenue
  const low = offset(DEKALB, -8.9), lowAt = (x) => { for (let i = 1; i < low.length; i++) if (x <= low[i][0]) { const k = (x - low[i - 1][0]) / (low[i][0] - low[i - 1][0]); return [x, lerp(low[i - 1][1], low[i][1], k)]; } return low[low.length - 1]; };
  for (const [s, sg, x1, xe, seed] of [[WW, 1, 3071, 2952, 7], [WE, -1, 3130, 3190, 8]]) {
    const a = P(N, s), b = lowAt(P(0.9, s)[0]), yb = at(LOWTOP, b[0]), L = [a, b], q = sg > 0 ? L : [b, a], hi = sg > 0 ? [BANK, yb] : [yb, BANK];
    W.wall(sg > 0 ? [b, a] : [a, b], 23.6, sg > 0 ? [yb, BANK] : [BANK, yb], PALE, K.ART, { p: seed, v0: 24.2 });
    W.bar(q, 0.42, hi.map((y) => y - 0.02), hi.map((y) => y + 0.2), '#E3B92E', K.ART, { p: 72 + seed });   // the coping
    W.solidBar(L, 0.5, BANK, 20);
    // the paved slope, flat panes between the low wall and the top of the bank
    const c = [x1, lowAt(x1)[1]], top = [P(N, s), P(N, sg > 0 ? 21 : -21)], m = [lerp(b[0], c[0], 0.5), 0]; m[1] = lowAt(m[0])[1];
    const Q = [b, m, c], R = [top[0], [lerp(top[0][0], top[1][0], 0.5), lerp(top[0][1], top[1][1], 0.5)], top[1]], yl = (x) => at(LOWTOP, x) - 0.12;
    for (let i = 0; i < 2; i++) {   // left to right as seen from the street
      const k = sg > 0 ? [i, i + 1] : [i + 1, i];
      W.quad(at3(Q[k[0]], yl(Q[k[0]][0])), at3(Q[k[1]], yl(Q[k[1]][0])), at3(R[k[1]], BANK), at3(R[k[0]], BANK), '#AFA796', K.ART, { p: 9 + i + (sg > 0 ? 0 : 3), t: [[k[0] * 11 * sg, 0], [k[1] * 11 * sg, 0], [k[1] * 11 * sg, 7], [k[0] * 11 * sg, 7]] });
    }
    W.solid([b, m, c, top[1], top[0]], BANK, 20, { walkable: false });
    // the cheek where the paved slope ends and the grass begins; the shoulder behind the lid's corner
    W.bar([c, top[1]], 0.4, [23, 27], [yl(c[0]) + 0.35, BANK + 0.3], '#B5AD9D', K.CONC);
    { const t = [P(N, sg * 15.9), P(18, sg * 21.9), P(N, sg * 21.9)]; W.cap(t, BANK - 0.03, '#7A7268', K.BALLAST); W.solid(t, BANK - 0.03, 20); }
    pipe(W, [P(N + 0.3, s + sg * 0.8), P(N + 0.3, sg * 21)], () => BANK, 1.05, 0.03, '#8d9092'); pipe(W, [P(N + 0.3, s + sg * 0.8), P(N + 0.3, sg * 21)], () => BANK, 0.55, 0.025, '#8d9092');
    for (let i = 0; i < 6; i++) W.post(...P(N + 0.3, s + sg * (1 + i * 2.3)), 0.06, BANK - 0.2, BANK + 1.08, '#8d9092');
    W.solidBar([P(N + 0.3, s), P(N + 0.3, sg * 21)], 0.12, BANK + 1.1, BANK - 1);
    // the low wall, painted on its street side
    const X = []; for (let x = b[0]; sg > 0 ? x > xe : x < xe; x -= sg * 9) X.push(lowAt(x)); X.push(lowAt(xe));
    if (sg > 0) X.reverse();
    W.bar(X, 0.3, (x) => at(LOWTOP, x) - 2, (x) => at(LOWTOP, x), PALE, K.ART, { p: seed + 11, v0: 24, lidK: K.CONC });
    W.solidBar(X, 0.34, (x) => at(LOWTOP, x), 20);
    await W.breathe();
  }
}

// ---------------------------------------------------------------- the MARTA viaduct (East Line) along DeKalb Avenue
async function viaduct(W) {
  // middle of the two tracks; deck level (lidar)
  const L = [[2704, 2472], [2764, 2450], [2826, 2429], [2876, 2412], [2978, 2381.1], [3039, 2364.2], [3083, 2352.2], [3137, 2338], [3178, 2329], [3241, 2314.2], [3304, 2301.1], [3370, 2288], [3440, 2274], [3500, 2262], [3549, 2252.2]];
  const Y = [[2704, 37], [2960, 37.4], [3040, 37.8], [3100, 38.05], [3160, 38.35], [3250, 38.6], [3300, 38.9], [3400, 39.15], [3549, 39.6]], y = (x) => at(Y, x), up = (d) => (x) => y(x) + d;
  const strip = (a, b, dy, colour, k, o) => { const A = offset(L, a), B = offset(L, b); for (let i = 0; i < L.length - 1; i++) { const q = [[A[i], i], [A[i + 1], i + 1], [B[i + 1], i + 1], [B[i], i]].map(([p, j]) => at3(p, y(L[j][0]) + dy)), l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); if (a > b) q.reverse(); W.quad(...q, colour, k, { t: [[0, 0], [0, 0], [0, 0], [0, 0]].map((_, j) => [j === 1 || j === 2 ? l : 0, j > 1 ? Math.abs(a - b) : 0]), ...o }); } };
  const side = (a, lo, hi, colour, k, flip) => { const A = offset(L, a), M = flip ? A.slice().reverse() : A, f = (d) => (x, z, i) => y(L[flip ? L.length - 1 - i : i][0]) + d; W.wall(M, f(lo), f(hi), colour, k); };
  const GREY = '#A8A49B';
  strip(-4.6, 4.6, 0, GREY, K.CONC);                                                                      // deck
  side(4.6, -0.55, 0.35, GREY, K.CONC); side(-4.6, -0.55, 0.35, GREY, K.CONC, true);                        // its edges
  side(4.4, 0, 0.35, GREY, K.CONC, true); side(-4.4, 0, 0.35, GREY, K.CONC); strip(4.4, 4.6, 0.35, GREY, K.CONC); strip(-4.6, -4.4, 0.35, GREY, K.CONC);
  { const A = offset(L, -4.6), B = offset(L, 4.6); for (let i = 0; i < L.length - 1; i++) W.quad(at3(A[i], y(L[i][0]) - 0.55), at3(B[i], y(L[i][0]) - 0.55), at3(B[i + 1], y(L[i + 1][0]) - 0.55), at3(A[i + 1], y(L[i + 1][0]) - 0.55), '#6d6a64', K.CONC); }
  side(2.2, -2.5, -0.55, RED, K.STEEL); side(-2.2, -2.5, -0.55, RED, K.STEEL, true);                        // the steel box under it
  { const A = offset(L, -2.2), B = offset(L, 2.2); for (let i = 0; i < L.length - 1; i++) W.quad(at3(A[i], y(L[i][0]) - 2.5), at3(B[i], y(L[i][0]) - 2.5), at3(B[i + 1], y(L[i + 1][0]) - 2.5), at3(A[i + 1], y(L[i + 1][0]) - 2.5), '#6f3b30', K.STEEL); }
  for (const c of [-2.15, 2.15]) {
    strip(c - 1.25, c + 1.25, 0.03, '#7b756b', K.BALLAST);
    for (const r of [-0.76, 0.76]) { side(c + r + 0.04, 0.03, 0.2, '#6b5a4c', K.PLAIN); side(c + r - 0.04, 0.03, 0.2, '#6b5a4c', K.PLAIN, true); strip(c + r - 0.04, c + r + 0.04, 0.2, '#B9BCBD', K.PLAIN); }
    const t = c < 0 ? c + 1.45 : c - 1.45; side(t + 0.08, 0.1, 0.36, '#D8D4C8', K.PLAIN); side(t - 0.08, 0.1, 0.36, '#D8D4C8', K.PLAIN, true); strip(t - 0.08, t + 0.08, 0.36, '#D8D4C8', K.PLAIN);   // third rail's cover
  }
  await W.breathe();
  // piers about every 26 m (2024 aerial: shadows at x 3061, 3086, 3113, 3139, 3160), red-brown like the box
  const on = (x) => { let i = 1; while (i < L.length - 1 && L[i][0] < x) i++; const k = (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]), d = [L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]], l = Math.hypot(...d); return [[x, lerp(L[i - 1][1], L[i][1], k)], [d[0] / l, d[1] / l]]; };
  for (const x of [2724, 2750, 2776, 2802, 2828, 2854, 2880, 2906, 2932, 2958, 2984, 3010, 3035, 3061, 3086, 3113, 3139, 3163, 3189, 3215, 3241, 3267, 3293, 3319, 3345, 3371, 3397, 3423, 3449, 3475, 3501, 3527]) {
    const [p, u] = on(x), R = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => [p[0] + u[0] * i - u[1] * j, p[1] + u[1] * i + u[0] * j]), g = W.H(...p);
    W.box(R(1.15, 0.8), g - 2.5, y(x) - 3.2, RED, K.STEEL); W.box(R(1.25, 2.1), y(x) - 3.2, y(x) - 2.5, RED, K.STEEL);
    { const c = R(1.25, 2.1); W.cap(c, y(x) - 3.2, '#6f3b30', K.STEEL, { up: false }); }
    if (g < 31.5) { const c = R(1.17, 0.82); W.wall([...c, c[0]], g - 1, g + 2.6, RED, K.ART, { p: 64 + x % 30, u0: x }); }   // tags at hand height
    W.solid(R(1.15, 0.8), y(x) - 2.6, g - 6, { walkable: false });
  }
  const A = offset(L, 4.6), B = offset(L, -4.6);
  for (let i = 0; i < L.length - 1; i++) { const n = Math.ceil(Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]) / 25), m = (P0, P1, k) => [lerp(P0[0], P1[0], k), lerp(P0[1], P1[1], k)]; for (let k = 0; k < n; k++) W.solid([m(A[i], A[i + 1], k / n), m(A[i], A[i + 1], (k + 1) / n), m(B[i], B[i + 1], (k + 1) / n), m(B[i], B[i + 1], k / n)], y(lerp(L[i][0], L[i + 1][0], (k + 0.5) / n)), y(L[i][0]) - 2.5); }
}

// ---------------------------------------------------------------- Hulsey Yard's south edge, the wall on Wylie Street, the pocket park
async function yard(W, ctx) {
  const CON = '#B4AE9F';
  const edge = (L, inner) => {   // the yard's floor over the lowered ground: strips along the wall, 13 m deep
    const B = offset(L, 13.2);
    for (let i = 0; i < L.length - 1; i++) {
      const R = [L[i], L[i + 1], B[i + 1], B[i]], y = (x) => at(YARD, x) + 0.05;
      W.cap(R, (x) => y(Math.max(L[0][0], Math.min(L[L.length - 1][0], x))), CON, K.PAVE); W.solid(R, at(YARD, (L[i][0] + L[i + 1][0]) / 2) + 0.05, 20);
    }
    W.cap(inner, (x) => at(YARD, x) + 0.04, CON, K.PAVE); W.solid(inner, at(YARD, inner[0][0]) + 0.04, 20);
  };
  // west part ends at the corner of the pocket park, the last leg runs to the portal
  const legW = WALL_W.slice(0, -1), legE = WALL_E.slice(1);
  edge(legW, [WALL_W[10], WALL_W[9], offset(legW, 13.2)[9], P(105.3, 21.9), P(S - 0.4, 11.9), P(S - 0.4, 8.2)]);
  edge(legE, [WALL_E[1], WALL_E[0], P(S - 0.4, -9.6), P(S - 0.4, -11.9), P(105.3, -21.9), offset(legE, 13.2)[0]]);
  // the engine's lid over the tunnel is plain green: ballast and the three tracks of the main line, then the yard's worn concrete
  // with its three disused spurs (where each track crosses: OpenStreetMap; t at s = 22 and at s = -22)
  const lid = ctx.ground?.krogTunnel?.top; if (lid) {
    const y = lid + 0.07, strip = (t0, t1, a, b, dy, colour, k, p) => { const q = [P(t0 + a, 21.9), P(t0 + b, 21.9), P(t1 + b, -21.9), P(t1 + a, -21.9)]; W.quad(...q.map((c) => at3(c, y + dy)), colour, k, { p, t: [[0, 0], [0, b - a], [43.8, b - a], [43.8, 0]] }); };
    W.cap([P(N + 0.4, 15.7), P(18, 21.95), P(33, 21.95), P(33, -21.95), P(18, -21.95), P(N + 0.4, -15.7)], y, '#75695B', K.BALLAST);
    W.cap([P(33, 21.95), P(105.5, 21.95), P(S - 0.4, 11.9), P(S - 0.4, -11.9), P(105.5, -21.95), P(33, -21.95)], y, '#A79F90', K.PAVE, { p: 6 });
    for (const [t0, t1, on] of [[14.9, 19.4, 1], [23.1, 25.9, 1], [87.6, 91.9, 0], [92.4, 96.4, 0], [96.6, 100.7, 0]]) {
      strip(t0, t1, -1.3, 1.3, 0.03, on ? '#6A5A4A' : '#8A8072', K.BALLAST, 1);
      for (const e of [-0.72, 0.72]) strip(t0, t1, e - 0.06, e + 0.06, on ? 0.14 : 0.07, on ? '#A9A7A2' : '#6d5546', K.PLAIN);
    }
  }
  await W.breathe();
  const top = (x) => at(TOP, x), foot = (x) => at(FOOT, x);
  let u = 0;
  for (const L of [WALL_W, WALL_E]) {
    for (let i = 0; i < L.length - 1; i++) {   // the street side: one picture after the other
      const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), corner = L === WALL_W ? i === 9 : i === 0, f0 = foot(a[0]), f1 = foot(b[0]), ya = top(a[0]), yb = top(b[0]);
      // seen from the street (+z): from b to a
      W.quad(at3(a, f0 - 0.8), at3(b, f1 - 0.8), at3(b, yb), at3(a, ya), PALE, K.MURAL, { p: corner ? 7 : Math.min(ya - f0, 9), t: [[u, -0.8], [u + l, -0.8], [u + l, yb - f1], [u, ya - f0]] });
      u += l + (corner ? 2.2 : 0);
    }
    const back = offset(L, 0.45);
    W.wall(back.slice().reverse(), (x) => at(YARD, x) - 1, (x) => top(x), PALE, K.CONC);
    for (let i = 0; i < L.length - 1; i++) W.quad(at3(back[i], top(L[i][0])), at3(L[i], top(L[i][0])), at3(L[i + 1], top(L[i + 1][0])), at3(back[i + 1], top(L[i + 1][0])), '#8f887b', K.CONC);
    W.solidBar(offset(L, 0.22), 0.5, 32, 15);
  }
  // east of Pearl Street the wall is a row of painted steel boxes beside the trail
  for (let i = 0; i < PANELS.length - 1; i++) {
    const a = PANELS[i], b = PANELS[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 12.2), q = (k) => [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)];
    for (let k = 0; k < n; k++) {
      const c = q(k), e = q(k + 1), y0 = Math.max(W.H(...c), W.H(...e)), g = offset([c, e], 2.4), R = [c, e, g[1], g[0]], lo = Math.min(W.H(...c), W.H(...e), W.H(...g[0])) - 0.6;
      W.quad(at3(c, lo), at3(e, lo), at3(e, y0 + 2.95), at3(c, y0 + 2.95), ['#3f7f5c', '#7d8a90', '#b8b3a6', '#2f5a86'][(i + k) % 4], K.ARTCORR, { p: 14 + (i * 3 + k) % 12, t: [[0, lo - y0], [12, lo - y0], [12, 2.95], [0, 2.95]] });
      W.wall([e, g[1], g[0], c], lo, y0 + 2.95, '#5d6f66', K.CORR); W.cap(R, y0 + 2.95, '#6f7a74', K.CORR); W.solid(R, y0 + 2.95, lo - 4);
    }
    await W.breathe();
  }
  // trailers on their chassis, side by side against the wall (2024 aerial)
  const BOX = ['#5F7FA6', '#5C6B7C', '#4C5A45', '#54604F', '#6A7786', '#5F7FA6', '#414E3F', '#D9D3C6', '#64707C', '#4F6B92'];
  const parked = (L, x0, x1, skip) => {
    for (let x = x0, k = 0; x < x1; x += 3.05, k++) {
      if (skip.some(([a, b]) => x > a && x < b)) continue;
      let i = 1; while (L[i][0] < x) i++;
      const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], nn = [d[1], -d[0]], z = lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])), y = at(YARD, x) + 0.05, R = (s, e, w) => [[-w, s], [w, s], [w, e], [-w, e]].map(([i2, j]) => [x + d[0] * i2 + nn[0] * j, z + d[1] * i2 + nn[1] * j]);
      const h = k % 4 ? 0 : 0.3, col = k % 23 === 11 ? '#B5483A' : BOX[(k * 7) % 10];
      W.box(R(1.7, 13.9, 1.22), y + 1.2, y + 3.85 + h, col, K.CORR, { p: k % 9, lid: col, lidK: K.CORR }); W.box(R(1.7, 14.2, 0.5), y + 0.75, y + 1.2, '#2a2b2c'); W.box(R(2.4, 4.6, 1.2), y, y + 0.95, '#1b1b1b');
      W.solid(R(1.7, 13.9, 1.22), y + 3.85 + h, y - 1);
    }
  };
  parked(WALL_W, 2876, 3120, [[2979, 2985], [2996, 3002], [3050, 3057]]); await W.breathe();
  parked(WALL_E, 3172, 3252, [[3184, 3188], [3198, 3207], [3229, 3233]]);
  // a train waits on the south track of the main line: long steel boxes on flat cars
  const track = [[2960, 2405.5], [3060, 2379.5], [3160, 2353.5], [3240, 2335]];
  for (let k = 0, x = 2966; x < 3225; x += 21.5, k++) {
    let i = 1; while (track[i][0] < x) i++;
    const a = track[i - 1], b = track[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = [x, lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))], y = 29.75, R = (u0, u1, w) => [[u0, -w], [u1, -w], [u1, w], [u0, w]].map(([p, q]) => [c[0] + d[0] * p - d[1] * q, c[1] + d[1] * p + d[0] * q]);
    W.box(R(-10, 10, 1.3), y + 0.7, y + 1.05, '#3a3a38'); for (const e of [-7.6, 7.6]) W.box(R(e - 1.4, e + 1.4, 1), y, y + 0.7, '#1d1c1b');
    W.box(R(-8.4, 8.4, 1.22), y + 1.05, y + 3.9, ['#2E5A8E', '#B4552F', '#6C7A5A', '#2E5A8E', '#C9C2B2'][k % 5], K.CORR, { p: k, lidK: K.CORR }); if (k % 3) W.box(R(-8, 7.9, 1.22), y + 3.95, y + 6.8, ['#8E3B2E', '#33618F', '#BDB7A8'][k % 3], K.CORR, { p: k + 3, lidK: K.CORR });
    W.solid(R(-10, 10, 1.3), y + (k % 3 ? 6.8 : 3.9), y - 1);
  }
  for (const [x, z] of [[2988, 2488], [3059.7, 2467.6], [3127.3, 2448.5], [3207.6, 2424.5]]) {   // light masts, 26 m est.
    const y = 28.6; W.lathe(x, z, [[0.28, y - 0.5], [0.14, y + 26]], 6, '#8b8d8c'); W.box([[x - 1.5, z - 0.25], [x + 1.5, z - 0.25], [x + 1.5, z + 0.25], [x - 1.5, z + 0.25]], y + 25.6, y + 26, '#c9c6b8', K.GLOW, { p: 0.12 }); W.solid([[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]], y + 26, y - 2, { walkable: false });
  }
  await W.breathe();
  pocketPark(W, ctx);
}

// Krog Pocket Park, opened in June 2026, after its plan: mulch, a curved walk from Wylie to Krog Street, two stone pads with bicycle hoops
function pocketPark(W, ctx) {
  const A = [3132.6, 2463], B = [3123.4, 2481.9], C = [3139.6, 2478.6], D = [3137.6, 2463.5];
  W.sheet([A, B, C, D], '#5A3D2A', K.MULCH, 0.06);
  const walk = [[3125.5, 2480.9], [3127.3, 2476.5], [3131, 2472.6], [3133.6, 2468.4], [3137.2, 2465.4]], w = (d) => offset(walk, d);
  W.sheet([...w(1.1), ...w(-1.1).reverse()], '#A9A59B', K.PAVE, 0.1);
  for (const R of [[[3129.2, 2480.3], [3131, 2478], [3138.2, 2476.3], [3139.1, 2478.4]], [[3136, 2468.6], [3138.1, 2467.6], [3139.6, 2475.6], [3137.2, 2475.4]]]) W.sheet(R, '#77838A', K.STONE, 0.12);
  const iron = '#141516', hoop = (x, z, a) => { const c = Math.cos(a) * 0.36, s = Math.sin(a) * 0.36, y = W.H(x, z); W.tube([x - c, y - 0.1, z - s], [x - c, y + 0.62, z - s], 0.035, 5, iron); W.tube([x + c, y - 0.1, z + s], [x + c, y + 0.62, z + s], 0.035, 5, iron); W.tube([x - c, y + 0.62, z - s], [x - c * 0.5, y + 0.92, z - s * 0.5], 0.035, 5, iron); W.tube([x + c, y + 0.62, z + s], [x + c * 0.5, y + 0.92, z + s * 0.5], 0.035, 5, iron); W.tube([x - c * 0.5, y + 0.92, z - s * 0.5], [x + c * 0.5, y + 0.92, z + s * 0.5], 0.035, 5, iron); };
  for (const q of [[3131.6, 2479, 1.2], [3133.4, 2478.5, 1.2], [3135.2, 2478.1, 1.2], [3137, 2477.6, 1.2], [3137.4, 2470, 0.2], [3137.8, 2471.8, 0.2], [3138.1, 2473.6, 0.2]]) hoop(...q);
  for (const [x, z, r] of [[3132.4, 2475.6, 0.8], [3134.4, 2473.4, 0.65], [3135.4, 2475, 0.5], [3129.3, 2474, 0.6]]) { const y = W.H(x, z); W.lathe(x, z, [[r, y - 0.2], [r * 1.02, y + r * 0.4], [r * 0.55, y + r * 0.85], [0, y + r * 0.95]], 7, '#A48F78', K.STONE); W.solid([[x - r * 0.7, z - r * 0.7], [x + r * 0.7, z - r * 0.7], [x + r * 0.7, z + r * 0.7], [x - r * 0.7, z + r * 0.7]], y + r * 0.8, y - 1); }
  for (const [x, z, a] of [[3128.9, 2477.6, 0.9], [3129.6, 2471.6, 0.95], [3135.6, 2470, 0.6], [3132.6, 2464.8, 0.9]]) { const c = Math.cos(a), s = -Math.sin(a), y = W.H(x, z), R = (l, d) => [[-l, -d], [l, -d], [l, d], [-l, d]].map(([i, j]) => [x + c * i - s * j, z + s * i + c * j]); W.box(R(0.75, 0.2), y + 0.36, y + 0.47, '#9A9C99', K.STONE); for (const e of [-0.5, 0.5]) W.post(x + c * e, z + s * e, 0.24, y - 0.1, y + 0.36, '#86847E', K.STONE); W.solid(R(0.75, 0.2), y + 0.47, y - 1); }
  for (const x of [3124.6, 3125.6]) { const z = 2482.4 - (x - 3124.6) * 0.3, y = W.H(x, z); W.lathe(x, z, [[0.3, y], [0.3, y + 1], [0.1, y + 1.08], [0, y + 1.08]], 8, '#22303A', K.ART, { p: 50 }); }
  // the wire figure (2010) at the corner: loose loops of steel rod
  { const x = 3138.2, z = 2479.6, y = W.H(x, z); let a = [x, y, z]; for (let i = 1; i <= 12; i++) { const b = [x + 0.22 * Math.sin(i * 1.9), y + i * 0.22, z + 0.22 * Math.cos(i * 2.3)]; W.tube(a, b, 0.018, 3, '#9FA3A5'); a = b; } }
  for (const [x, z] of [[3131.3, 2467.4], [3130.2, 2469.4], [3128.2, 2473.2], [3127.1, 2475.4], [3125.6, 2478.4], [3133, 2463.6]]) W.shrub(x, z, 0.75, 1, '#3F5E33');
  // a welcome board
  const q = [3139.2, 2476.6], y = W.H(...q); for (const e of [-0.8, 0.8]) W.post(q[0] - 1.6 + e, q[1] + 1.9, 0.09, y - 0.1, y + 1.3, '#3a3a38');
  sign(W, 'KROG POCKET PARK', [q[0] - 1.6, y + 0.95, q[1] + 1.96], [1, 0], 0.18, 0, '#2C5B3C');
}
