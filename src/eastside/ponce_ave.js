// Ponce de Leon Avenue west and east of the market: the Leon, the car wash, Troy Peerless, the shops on the north side, Midtown Place,
// Green's and the Clermont with its radio mast. Plans: OpenStreetMap; heights: lidar; fronts: the city's street survey of late 2024.
import { K, spec } from './ponce_kit.js';
import { orient } from '../downtown/pemberton_kit.js';

const DARK = '#1b1d1f', R2 = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export async function avenue(W, ctx) {
  const { look } = ctx, H = ctx.heightAt, sp = (o) => spec(look, o);
  const front = sp({ bw: 5, fh: 3.8, ww: 4.5, wh: 3, sill: .15, panes: 4, rows: 2, bar: .08, glass: '#1d2326', frame: '#23282a', lit: -.8 });
  const faces = (R, i) => { R = orient(R); const p = R[i], q = R[(i + 1) % R.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [t[1], -t[0]]; return { l, t, o, at: (s, e = 0) => [p[0] + t[0] * s + o[0] * e, p[1] + t[1] * s + o[1] * e], r: [-t[0], -t[1]] }; };   // r: the way words run on it
  const low = (R) => Math.min(...R.map((p) => H(...p))) - .8;

  // ---------------------------------------------------------------- the Leon: six dark storeys on leaning steel, rust-red slats below
  {
    const A = [[2654.1, 127.4], [2682.3, 132.9], [2668.3, 203.3], [2640, 197.7]], g = sp({ bw: 4.4, fh: 3.3, ww: 3.3, wh: 2.5, sill: .4, panes: 3, rows: 2, bar: .06, glass: '#1c262c', frame: '#15181a', mir: .3, lit: .4 });
    W.tower(A, -7, .6, (i) => (i === 2 ? null : front), '#26292b', { lid: null, solid: false }); W.tower(A, .6, 4.4, () => null, '#6d2f1f', { k: K.SLAT, p: .24, lid: null, solid: false });
    W.tower(A, 4.4, 20.9, () => g, '#24282b', { lid: '#8f9090', bottom: -20 }); W.belt(A, 1.1, 20.9, 21.3, '#b9b5aa'); W.belt(A, .5, 4.2, 4.6, '#1a1c1e');
    const f = faces(A, 0), e = faces(A, 1); for (const [s0, s1] of [[8, 13], [20.5, 15.5]]) { const p = f.at(s0, .5), q = f.at(s1, .5); W.beam([p[0], 4.6, p[1]], [q[0], 20.9, q[1]], 1.15, '#34393d'); }
    for (const [s0, s1] of [[6, 12], [22, 16], [40, 46], [58, 52]]) { const p = e.at(s0, .5), q = e.at(s1, .5); W.beam([p[0], 4.6, p[1]], [q[0], 20.9, q[1]], 1.15, '#34393d'); }
    const q = f.at(21, .12); W.word('THE LEON', [q[0], 1.5, q[1]], f.r, 1.7, '#141617', 0);
  }
  // the car wash: dark blue-grey blocks, a long gate
  {
    const A = [[2686.7, 148.4], [2713.1, 154.2], [2710.2, 189.3], [2679.3, 182.7]]; W.block([[2687, 149], [2700.5, 151.8], [2693, 186], [2680, 183]], low(A), .6, '#33414d', K.SEAM, { p: .6, lid: '#8a8c8c' }); W.block([[2686.2, 148.2], [2701.6, 151.4], [2700.6, 156.4], [2685.2, 153.2]], low(A), 2.6, '#1f2a3a', 0, { lid: '#8a8c8c' });
    const f = faces([[2686.2, 148.2], [2701.6, 151.4], [2700.6, 156.4], [2685.2, 153.2]], 0), q = f.at(7.8, .06); W.word('CAR WASH', [q[0], .2, q[1]], f.r, 1.7, '#1f2a3a', 0);
    const P = [[2703, 160], [2706.5, 160.7], [2701, 187.5], [2697.5, 186.8]]; W.canopy(P, -1.6, .35, '#1f2a3a'); for (const p of P) W.post(p[0], p[1], .2, H(...p) - .5, -1.6, '#1f2a3a');
  }
  // Troy Peerless: a brick laundry of 1928, its stone door on Glen Iris Drive
  {
    const A = [[2694.1, 254.8], [2732.8, 255], [2732.5, 288.8], [2674.6, 288], [2674.8, 280.1]], w = sp({ bw: 5.6, fh: 4.9, ww: 3.6, wh: 3.4, sill: .9, panes: 9, rows: 6, tri: 3, bar: .05, glass: '#283036', frame: '#b5b6ad', trim: '#b9b09a', lintel: .25, ledge: .25, wall: 1, lit: .4 }), rows = [[-9, -4.6, null], [-4.6, .3, w], [.3, 5.2, w], [5.2, 6.6, null]], pier = { w: 1.1, end: 1.6, y0: -9, y1: 6.1, cap: .35, capC: '#b9b09a' };
    W.body(A, (i) => ({ n: [7, 6, 10, 1, 5][i], rows, pier }), { c: '#6c382b', roof: 5.6, parapet: 6.6, r: .22 }); W.solid(A, 5.6, -20); W.belt(A, .12, -4.95, -4.5, '#a49c88', K.STONE);
    W.block(R2(2731.6, 256.4, 2733.9, 264.4), -9, .6, '#a8a08c', K.STONE); W.block(R2(2731.4, 256, 2734.2, 264.8), .6, 1.2, '#b5ad98', K.STONE, { solid: false }); W.quad([2733.96, -6.6, 262.6], [2733.96, -6.6, 258.2], [2733.96, -2.4, 258.2], [2733.96, -2.4, 262.6], '#4a2c20', K.DECK, { p: 1 }); W.canopy(R2(2733.9, 257.2, 2736, 263.6), -2.2, .2, DARK);
    W.lathe(2734.1, 257.4, [[.02, -2.4], [.2, -2], [.2, -1.6], [0, -1.4]], 6, '#ffd59a', K.GLOW, { p: 1.6 }); W.lathe(2734.1, 263.5, [[.02, -2.4], [.2, -2], [.2, -1.6], [0, -1.4]], 6, '#ffd59a', K.GLOW, { p: 1.6 });
  }
  await W.breathe();

  // ---------------------------------------------------------------- low shops on the north side
  const shed = (R, y1, c, side, o = {}) => { const y0 = low(R), g = Math.max(...R.map((p) => H(...p))) - .1, yt = Math.min(g + 3.8, y1 - .4); W.tower(R, y0, yt, (i) => (side.includes(i) ? front : null), c, { k: o.k ?? 0, p: o.p, lid: null, solid: false }); W.tower(R, yt, y1, () => null, o.c2 || c, { k: o.k ?? 0, p: o.p, lid: o.lid || '#b4b1a8', bottom: y0 - 5 }); if (o.band) W.belt(R, .16, yt, yt + .5, o.band); return yt; };
  const awn = (R, i, y, d, c, p = 1) => { const f = faces(R, i), a = f.at(.3, .03), b = f.at(f.l - .3, .03), a1 = f.at(.3, d), b1 = f.at(f.l - .3, d); W.quad([b[0], y, b[1]], [a[0], y, a[1]], [a1[0], y - d * .55, a1[1]], [b1[0], y - d * .55, b1[1]], c, p ? K.STRIPE : 0, { p }); W.quad([b1[0], y - d * .55, b1[1]], [a1[0], y - d * .55, a1[1]], [a[0], y, a[1]], [b[0], y, b[1]], c, p ? K.STRIPE : 0, { p }); };
  const name = (R, i, s, y, h, t, bg, fg) => { const f = faces(R, i), q = f.at(f.l * s, .22); W.word(t, [q[0], y, q[1]], f.r, h, bg, fg); };
  { const CV = R2(2954.8, 84, 2986.7, 119.6); shed(CV, -5.4, '#b8ab8f', [2, 3], { k: K.CONC, p: 4, band: '#7d2f28' }); name(CV, 2, .5, -8, 1.3, 'PHARMACY', '#b8ab8f', 2); W.block(R2(2962, 117.6, 2978, 120.4), -8.2, -4.2, '#b8ab8f', K.CONC, { p: 4, solid: false, lid: '#7d2f28' });
    const SB = [[2898.2, 106.8], [2920.8, 108.8], [2919.5, 123.6], [2896.8, 121.6]]; shed(SB, -7.6, '#b9b7ae', [0, 1, 2, 3], { band: '#23282a' }); W.belt(SB, .9, -7.6, -7.2, '#23282a'); name(SB, 2, .5, -8.6, .8, 'COFFEE', '#23282a', 0);
    const TA = [[2813.6, 95.2], [2814.3, 78.5], [2830.9, 78.5], [2831.2, 115.9], [2824.8, 116.2]]; shed(TA, -4.6, '#b04a2c', [2, 3, 4], { band: '#d1a43a' }); awn(orient(TA), 3, -6.4, 1.6, '#a3261f', 0); name(TA, 3, .5, -5.9, .9, 'TACOS', '#b04a2c', 3);
    const BK = R2(2778, 95.5, 2792.6, 118.5); shed(BK, -4.9, '#c9c3ad', [1, 2, 3], { band: '#a3261f' }); awn(BK, 2, -5.6, 1.5, '#a3261f', 0); awn(BK, 3, -5.6, 1.5, '#a3261f', 0);
    const TG = R2(2752, 93, 2763, 107); shed(TG, -1, '#8b8f86', [2, 1], { band: '#2f7f95' });
    const W1 = [[3022, 66], [3061, 58.5], [3063.4, 72.7], [3101, 73.7], [3098.7, 95], [3071.7, 97.7], [3050.1, 104.7], [3054.3, 124.1], [3035.9, 129.9]]; shed(W1, 2, '#41474a', [7, 5], { k: K.RIB, p: .5, lid: '#aeb0ad' });
    const f2 = faces(W1, 7), a = f2.at(1, .1), b = f2.at(f2.l - 1, .1); W.quad([b[0], -5.6, b[1]], [a[0], -5.6, a[1]], [a[0], 1.4, a[1]], [b[0], 1.4, b[1]], '#d9d4c4', K.MURAL, { p: 5.1 }); }
  // Midtown Place: the big shops behind their car park, black and white
  {
    for (const [R, t, side, y] of [[[[2930, -128], [2943, -97], [2939, -88], [2885, -77], [2876, -117]], 'OFFICE SUPPLIES', 1, 8.4], [[[2939, -88], [2948, -47], [2952, -25], [2898, -14], [2885, -77]], 'GROCERY', 0, 9], [[[2948, -25], [2954, 4], [2965, 13], [2934, 21], [2907, 25], [2898, -14]], 'HOME IMPROVEMENT', 0, 9.6], [[[2907, 25], [2934, 21], [2935, 38], [2932, 85], [2908, 84]], 'MARKET', 2, 8.8]]) {
      const g = H(...faces(R, side).at(faces(R, side).l / 2, 4)), o = orient(R); W.tower(o, g - 4, g + y - 2, (i) => (i === side ? front : null), '#c9c8c2', { k: K.CONC, p: 4, lid: '#d2d1cb', bottom: g - 8 });
      const f = faces(o, side); W.block([f.at(f.l * .2, .9), f.at(f.l * .8, .9), f.at(f.l * .8, -.6), f.at(f.l * .2, -.6)], g + 4.2, g + y, '#212527', K.RIB, { p: .6, solid: false }); const q = f.at(f.l * .5, .95); W.word(t, [q[0], g + 5.1, q[1]], f.r, 2.1, '#212527', 0);
      for (let s = f.l * .22; s < f.l * .8; s += 6) { const p = f.at(s, .7); W.post(p[0], p[1], .4, g - .5, g + 4.2, '#212527'); }
    }
  }
  await W.breathe();
  // Green's: a long white store with a green awning over the corner
  {
    const A = [[3160, 127.9], [3177.9, 124.2], [3177.9, 110.5], [3203, 109.5], [3204, 128.8], [3199.4, 132.8], [3193.9, 156.7], [3181.7, 157], [3181.7, 134.2], [3150.3, 134.9], [3150.6, 129.6]]; shed(A, 4, '#cfccc2', [0, 2], { k: 0 });
    awn(A, 2, 2.6, 2.2, '#17683d', 0); awn(A, 0, 2.2, 2.2, '#17683d', 0); name(A, 2, .5, 2.75, 1.2, 'PACKAGE STORE', '#17683d', 0);
    const G3 = R2(3212.5, 118, 3228, 155); shed(G3, 3.2, '#9c8b76', [0, 1], { k: K.BRICK, band: '#50402f' }); const T3 = R2(3257, 53, 3269, 81); shed(T3, 9.6, '#70493a', [2], { k: K.BRICK }); const L3 = R2(3234, 50, 3250, 73); shed(L3, 6.4, '#4a5a54', [2], { k: K.RIB, p: .5, band: '#b9a15a' }); name(L3, 2, .5, 5.1, .9, 'BAR', '#4a5a54', 0);
    const B4 = R2(3308, 66, 3326, 80); shed(B4, 8.4, '#7fa3bf', [2, 1], { k: K.BRICK, band: '#b23a2a' });
  }
  await W.breathe();

  // ---------------------------------------------------------------- the Clermont (1924): brown brick, pale quoins, a shaped gable, the mast
  {
    const BR = '#5f3d35', CR = '#c6bca4', w = sp({ bw: 3.7, fh: 3.05, ww: 1.95, wh: 1.75, sill: .75, panes: 4, rows: 2, tri: 2, bar: .06, glass: '#2a343a', frame: '#23282b', trim: CR, lintel: 0, ledge: .14, wall: 1, lit: .5 }), w1 = sp({ bw: 2.5, fh: 3.05, ww: .95, wh: 1.75, sill: .75, panes: 2, rows: 2, bar: .06, glass: '#2a343a', frame: '#23282b', trim: CR, lintel: 0, ledge: .14, wall: 1, lit: .5 });
    const A = [[3308.3, 118.3], [3344.4, 118.3], [3344.5, 153.5], [3329.7, 153.5], [3329.6, 132.6], [3308.3, 132.6]];
    W.tower(A, -5, 20.25, (i) => (i === 0 || i === 2 ? w : w1), BR, { lid: null, solid: false }); W.tower(A, 20.25, 21, () => null, BR, { k: K.BRICK, lid: '#a8a59c', bottom: -20 }); W.belt(A, .18, 16.6, 17.2, CR, K.STONE); W.belt(A, .12, 20.9, 21.15, CR); W.belt(A, .14, 4.4, 4.9, CR, K.STONE);
    for (const i of [0, 1, 2, 3, 5]) { const p = A[i]; for (let y = -4, k = 0; y < 16.4; y += .72, k++) { const e = k % 2 ? .62 : .36; W.block(R2(p[0] - e, p[1] - e, p[0] + e, p[1] + e).map((q) => [Math.max(3308.2, Math.min(3344.58, q[0])), Math.max(118.2, Math.min(153.58, q[1]))]), y, y + .72, CR, K.STONE, { solid: false }); } }
    // the gable over the middle of the front, an oval window, balls on the corners
    for (const [x0, x1, y] of [[3318, 3334.6, 21.8], [3321, 3331.6, 22.9], [3323.4, 3329.2, 23.9]]) { W.block(R2(x0, 118.1, x1, 118.9), 20.9, y, BR, K.BRICK, { solid: false }); W.block(R2(x0 - .15, 118, x1 + .15, 119), y, y + .2, CR, K.STONE, { solid: false }); }
    { const V = Array.from({ length: 12 }, (_, i) => [3326.3 - .62 * Math.cos(i * .5236), 21.9 + .85 * Math.sin(i * .5236)]); for (let i = 1; i < 11; i++) W.tri([V[0][0], V[0][1], 118.06], [V[i][0], V[i][1], 118.06], [V[i + 1][0], V[i + 1][1], 118.06], CR); }
    for (const [x, z] of [[3309, 119], [3317.4, 118.6], [3335.2, 118.6], [3343.8, 119], [3343.8, 152.8]]) W.lathe(x, z, [[.28, 21], [.2, 21.7], [.42, 22.1], [.3, 22.5], [0, 22.6]], 8, CR);
    // roof bar and lift house
    W.block(R2(3319.5, 125.5, 3339, 131.8), 21, 23.3, '#3b3230', K.SEAM, { p: .5, lid: '#8c7156', lidK: K.DECK }); W.rail([[3309, 124], [3309, 132], [3319, 132]], 21); W.block(R2(3332, 133, 3339.5, 150), 21, 22.4, '#8c8f90', K.RIB, { p: .4 });
    // the mast with its letters one under the other
    const cx = 3334, cz = 128, y0 = 23.3, y1 = 45, C = '#2a2c2e', hw = (y) => .95 - .55 * (y - y0) / (y1 - y0); const P = (k, y) => [cx + (k % 3 ? 1 : -1) * hw(y), y, cz + (k < 2 ? -1 : 1) * hw(y)];
    for (let k = 0; k < 4; k++) W.beam(P(k, y0), P(k, y1), .13, C);
    for (let i = 0; i < 12; i++) { const a = y0 + (y1 - y0) * i / 12, b = y0 + (y1 - y0) * (i + 1) / 12; for (let k = 0; k < 4; k++) { W.tube(P(k, a), P((k + 1) % 4, b), .035, 3, C); W.tube(P(k, b), P((k + 1) % 4, b), .035, 3, C); } }
    for (const s of [1, -1]) W.letters('CLERMONT', [cx, 41.9, cz + s * 1.02], [s, 0], 1.55, .13, '#e8462c', K.GLOW, 1.2, { down: true, gap: .22, wide: 1.1 });
    W.tube([cx, y1, cz], [cx, 49, cz], .04, 4, C); W.lathe(cx, cz, [[.02, 49], [.14, 49.15], [0, 49.4]], 5, '#ff4a32', K.GLOW, { p: 2 }); ctx.collide.addCircle(cx, cz, .9, { top: y1, bottom: y0, id: 'es_ponce:mast' });
    // the entrance on the avenue and the two signs at the kerb
    W.canopy(R2(3322.6, 113.6, 3330, 118.2), 8.1, .5, '#1d3a30'); { W.word('CLERMONT', [3327.9, 8.65, 113.7], [-1, 0], .8, '#1d3a30', 0); W.word('HOTEL', [3323.9, 8.65, 113.7], [-1, 0], .8, '#1d3a30', 0); W.quad([3324.4, 5, 118.08], [3324.4, 7.7, 118.08], [3328.2, 7.7, 118.08], [3328.2, 5, 118.08], '#ffcf95', K.GLOW, { p: .7 }); for (const x of [3323, 3329.6]) W.post(x, 114, .14, 4, 8.1, DARK); }
    const gy = H(3304.5, 110); W.post(3304.5, 110, .22, gy - .5, gy + 6.2, '#8b8d8c'); W.block(R2(3302.5, 109.82, 3306.5, 110.18), gy + 4, gy + 6.3, '#e6e2d6', 0, { solid: false }); W.block(R2(3302.8, 109.86, 3306.2, 110.14), gy + 3.55, gy + 4, '#2b2d2f', 0, { solid: false }); for (const s of [1, -1]) { W.word('CLERMONT', [3304.5, gy + 5.2, 110 + s * .2], [s, 0], .9, '#e6e2d6', 1); W.word('LOUNGE', [3304.5, gy + 4.25, 110 + s * .2], [s, 0], .85, '#e6e2d6', 1); }
    // the blade beside the door, pale strips up the front, ivy between the windows of the ground floor
    W.block(R2(3321.1, 115.9, 3321.6, 118.1), 6.6, 13.6, '#1f4a3c', 0, { solid: false }); for (const s of [1, -1]) W.letters('MOTOR HOTEL', [3321.35 + s * .26, 12.75, 117], [0, -s], .52, .05, '#bfe8d2', K.GLOW, 1.1, { down: true, gap: .2, flat: true });
    for (const x of [3317.6, 3335]) W.block(R2(x - .22, 118.1, x + .22, 118.5), 4.9, 16.6, CR, K.STONE, { solid: false }); for (const z of [124, 138.5, 147]) W.block(R2(3344.2, z - .22, 3344.55, z + .22), -3, 16.6, CR, K.STONE, { solid: false });
    for (const [x0, x1, y0, y1] of [[3309, 3310.2, 4.6, 9.4], [3313.4, 3314.6, 4.6, 8.2], [3316, 3320.6, 7.6, 8.7], [3331.4, 3335.4, 7.7, 8.8], [3338.3, 3339.4, 4.6, 9.6], [3341.6, 3343.8, 7.2, 8.9]]) W.block(R2(x0, 117.95, x1, 118.35), y0, y1, '#4a5c33', K.LEAF, { solid: false });
    W.hedge([[3311, 109.6], [3321, 109.6]], 1.2, .9, '#3f5230'); W.hedge([[3331.5, 109.6], [3342, 109.6]], 1.2, .9, '#3f5230');
  }
  await W.breathe();
}
