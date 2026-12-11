// The bodies of the two GT Police patrol cars, loaded when the first one comes near (team_vehicles.js `fleet`): the Ford
// Mustang Mach-E GT (gloss black, outlined gold letters, no light bar: blue pods in the nose, on the wheel arches and
// under the sills) and the Ford Explorer patrol SUV (push bar, roof light bar, steel wheels). Sizes from the makers'
// sheets, shapes and letters from photographs of 2024 and 2025. Plain letters only: no logo, no seal, made-up unit numbers.
// Built facing -z, origin on the ground between the axles, with the builder B of team_vehicles.js.
const PAINT = 0, GLASS = 1, HEAD = 2, TAIL = 3, MATTE = 4, CHROME = 10, BLUE = 11;
const BLACK = '#0C0D10', LENS = '#AEBBC4', GOLD = '#E0B050', YELLOW = '#E0A526';

// [[a, b], ...] read as a line: b at a.
const on = (line, a) => {
  let i = 0;
  while (i < line.length - 2 && a > line[i + 1][0]) i++;
  const [a0, b0] = line[i], [a1, b1] = line[i + 1];
  return b0 + (b1 - b0) * Math.max(0, Math.min(1, (a - a0) / (a1 - a0)));
};

// A smooth surface through rows of points, on both sides of the car; its normals point away from the middle of the body.
function skin(B, rows) {
  for (const s of [1, -1]) {
    const V = rows.map((row, i) => row.map((p, j) => {
      const a = rows[Math.max(0, i - 1)][j], b = rows[Math.min(rows.length - 1, i + 1)][j], c = row[Math.max(0, j - 1)], d = row[Math.min(row.length - 1, j + 1)];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (n[0] * p[0] + n[1] * (p[1] - 0.6) + n[2] * p[2] * 0.15 < 0) n = n.map((e) => -e);
      return B.v(s * p[0], p[1], p[2], s * n[0], n[1], n[2]);
    }));
    for (let i = 0; i + 1 < V.length; i++) for (let j = 0; j + 1 < V[i].length; j++) B.quad(V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]);
  }
}

// The whole body from a few lines along the car. o: hw (half width), low (sill), belt (shoulder), top (middle of the hood
// and the deck), roof (edge of the roof: [z, height, half width]), glass [end of the windscreen, start of the rear window].
function body(B, d, o) {
  const { S, box, boxS } = B, hz = d.wb / 2, R = d.rw + 0.045;
  const arches = [-hz, hz].flatMap((c) => [0, 0.3, 0.65, 1, 1.35, 1.7, 2].map((k) => c - R * Math.cos(k * Math.PI / 2)).concat(c - R - 0.004, c + R + 0.004));   // the last two: the sill runs level right up to the arch
  const zs = [...new Set([...o.hw, ...o.belt, ...o.top].map((p) => p[0]))].filter((z) => arches.every((a) => Math.abs(a - z) > 0.07)).concat(arches).sort((a, b) => a - b);
  const low = (z) => { let y = on(o.low, z); for (const c of [-hz, hz]) { const e = R * R - (z - c) ** 2; if (e > -1e-6) y = Math.max(y, d.rw + Math.sqrt(Math.max(0, e))); } return y; };
  const line = (z) => {   // the cross-section from the sill up to the middle of the hood
    const w = on(o.hw, z), y0 = low(z), b = on(o.belt, z), t = on(o.top, z), up = (y, k) => Math.max(y, y0 + 0.012 * k);
    return [[w - 0.035, y0], [w, up(y0 + 0.34 * (b - y0), 1)], [w - 0.004, up(b - 0.13, 2)], [w - 0.03, up(b - 0.03, 3)], [w - 0.1, up(b, 4)], [w * 0.6, up(b + 0.7 * (t - b), 5)], [0, up(t, 6)]];
  };
  const rows = zs.map((z) => line(z).map(([x, y]) => [x, y, z]));
  S(BLACK); skin(B, rows);
  for (const [row, s] of [[rows[0], -1], [rows[rows.length - 1], 1]]) {   // flat ends
    const ring = [...row, ...row.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])].map((p) => B.v(...p, 0, 0, s)), m = B.v(0, (row[0][1] + row[6][1]) / 2, row[0][2], 0, 0, s);
    for (let i = 0; i < ring.length; i++) B.quad(m, ring[i], ring[(i + 1) % ring.length], m);
  }
  S('#0A0A0B', MATTE);   // floor and wheel wells
  box(-0.56, 0.24, -hz - 0.4, 0.56, 2 * d.rw + 0.07, hz + 0.4); boxS(0.5, on(o.hw, 0) - 0.06, 0.18, 0.5, -hz + R + 0.02, hz - R - 0.02);
  for (const c of [-hz, hz]) for (const s of [1, -1]) {
    const E = Array.from({ length: 9 }, (_, i) => { const t = Math.PI * i / 8, z = c - R * Math.cos(t), y = d.rw + R * Math.sin(t); return [B.v(s * (on(o.hw, z) - 0.03), y, z, 0, -1, 0), B.v(s * 0.5, y, z, 0, -1, 0)]; });
    for (let i = 0; i < 8; i++) B.quad(E[i][0], E[i + 1][0], E[i + 1][1], E[i][1]);
  }
  // cabin: glass all round, the roof and the pillars painted over it
  const roofZ = [...o.roof.map((r) => r[0])], foot = (z) => on(o.hw, z) - 0.085, yr = (z) => on(o.roof, z), xr = (z) => on(o.roof.map((r) => [r[0], r[2]]), z), base = (z) => on(o.belt, z) - 0.02;
  const side = (z, t, e = 0) => [foot(z) + (xr(z) - foot(z)) * t + e, base(z) + (yr(z) - base(z)) * t, z];
  const crown = (z) => [[xr(z), yr(z), z], [xr(z) * 0.6, yr(z) + o.crown * 0.75, z], [0, yr(z) + o.crown, z]];
  S('#12171D', GLASS); skin(B, roofZ.map((z) => [side(z, 0), side(z, 0.5), side(z, 1)]));
  const [g0, g1] = o.glass;
  skin(B, roofZ.filter((z) => z <= g0).map(crown)); skin(B, roofZ.filter((z) => z >= g1).map(crown));
  S(BLACK); skin(B, roofZ.filter((z) => z >= g0 && z <= g1).map((z) => crown(z).map(([x, y]) => [x, y + 0.004, z])));
  skin(B, roofZ.map((z) => [side(z, 0.88, 0.008), [xr(z) + 0.012, yr(z) + 0.006, z], [xr(z) - 0.07, yr(z) + o.crown * 0.22 + 0.006, z]]));   // roof rail and pillars along the edge
  for (const [a, b, w0, w1] of o.pillars) skin(B, Array.from({ length: Math.ceil(w0 / 0.1) + 1 }, (_, i, n = Math.ceil(w0 / 0.1)) => [0, 0.25, 0.5, 0.75, 1].map((t) => side(a + w0 * i / n + (b - a + (w1 - w0) * i / n) * t, t, 0.014))));
  S('#0A0A0B', MATTE); skin(B, roofZ.filter((z) => z > o.roof[0][0] + 0.3 && z < o.roof[o.roof.length - 1][0] - 0.2).map((z) => [side(z, 0, 0.01), side(z, 0.04, 0.01)]));   // window rubber
  // how far out the body is at (y, z): for what lies on its side
  return (y, z) => { const L = line(z); for (let i = 0; i + 1 < L.length; i++) if (y <= L[i + 1][1]) { const k = Math.max(0, (y - L[i][1]) / (L[i + 1][1] - L[i][1] || 1)); return L[i][0] + (L[i + 1][0] - L[i][0]) * k; } return 0; };
}

// A band round one end of the car, from y0 to y1: pts are half of its plan, [x, z] from the middle to the side; d deep.
function apron(B, pts, y0, y1, d = 0.1) {
  const e = Math.sign(pts[0][1]), inn = pts.map(([x, z]) => [Math.max(0, x - (x > 0 ? d : 0)), z - e * d]);
  for (const s of [1, -1]) for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, f] = [pts[i], pts[i + 1], inn[i + 1], inn[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = [s * Math.abs(dz) / l, 0, e * Math.abs(dx) / l], P = ([x, z], y, m) => B.v(s * x, y, z, ...m);
    B.quad(P(a, y0, n), P(b, y0, n), P(b, y1, n), P(a, y1, n));
    for (const [y, m] of [[y1, [0, 1, 0]], [y0, [0, -1, 0]]]) B.quad(P(a, y, m), P(b, y, m), P(c, y, m), P(f, y, m));
  }
}
// One word into the canvas: from x0 to x1 (px), its baseline falling from y0 to y1, capitals h high.
function word(g, text, x0, x1, y0, y1, h, fill, stroke, lw = 3, lean = 0.08) {
  g.font = '900 100px "Arial Black", "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const w = g.measureText(text).width, k = h / 71.6;
  g.save();
  g.transform((x1 - x0) / w, (y1 - y0) / w, -lean * k, k, x0 + lean * 2, y0);
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw / Math.sqrt(((x1 - x0) / w) * k); g.strokeText(text, 0, 0); }
  if (fill) { g.fillStyle = fill; g.fillText(text, 0, 0); }
  g.restore();
}
// The big door letters, laid on the flank, one panel per side because the words step down towards the nose on both.
// rows: [text, z rear, z front, baseline rear, baseline front, height, fill, stroke, width of the stroke]
function livery(B, X, [za, zb, ya, yb], rows, gap) {   // gap: the door gap behind them, a hairline
  for (const s of [1, -1]) {
    const rect = B.atlas.add({ bg: BLACK, rows: 2, aspect: (za - zb) / (yb - ya), draw(g, x, y, w, h) {
      const px = (z) => x + (s > 0 ? za - z : z - zb) / (za - zb) * w, py = (v) => y + (yb - v) / (yb - ya) * h;
      g.fillStyle = '#030304'; g.fillRect(px(gap) - 1, y, 2, h);
      for (const [t, r, f, b0, b1, H, fill, stroke, lw] of rows) word(g, t, px(s > 0 ? r : f), px(s > 0 ? f : r), py(s > 0 ? b0 : b1), py(s > 0 ? b1 : b0), H / (yb - ya) * h, fill, stroke, lw);
    } });
    B.sheet(s, s > 0 ? [za, zb] : [zb, za], ya, yb, X, rect);
  }
}
// Door gaps at z (top leaning back by `lean`), from y0 to y1; left out from a to b, where livery() paints it.
const gaps = (B, X, list, y0, y1) => { for (const [z, lean = 0, a = y1, b = y1] of list) for (const [p, q] of [[y0, a], [b, y1]]) if (q > p) for (const s of [1, -1]) { const at = (y) => z + lean * (y - y0) / (y1 - y0); B.sheet(s, [[at(p) - 0.005, p], [at(p) + 0.005, p], [at(q) + 0.005, q], [at(q) - 0.005, q]], 0.003, 0, X, null, 1, 5); } };
const small = (B, X, text, z, y, w, h, fg) => { const r = B.atlas.add({ text, fg, bg: BLACK, aspect: w / h, size: 0.85 }); for (const s of [1, -1]) B.sheet(s, [z + s * w / 2, z - s * w / 2], y - h / 2, y + h / 2, X, r); };
const pods = (B, list) => { for (const [x, y, z, a, b, c] of list) { B.S('#17191C', MATTE); B.boxS(x - a - 0.008, x + a + 0.008, y - b - 0.008, y + b + 0.008, z - c + 0.006, z + c + 0.006); B.S(LENS, BLUE); B.boxS(x - a, x + a, y - b, y + b, z - c, z + c); } };

// Wheel i of car d: its middle, the side it looks to, and a point at (share of the rim, angle) on its face.
const hub = (d, i) => ({ s: i % 2 ? 1 : -1, x: (i % 2 ? 1 : -1) * d.hx, z: (i < 2 ? -1 : 1) * d.wb / 2 });

function mache(B, d) {
  const { S, box, boxS, strutS, lathe } = B;
  const X = body(B, d, {
    hw: [[-2.37, 0.6], [-2.3, 0.74], [-2.15, 0.85], [-1.85, 0.925], [-1.49, 0.945], [-0.9, 0.925], [0, 0.915], [0.9, 0.925], [1.49, 0.945], [1.9, 0.92], [2.15, 0.86], [2.3, 0.78], [2.37, 0.68]],
    low: [[-2.37, 0.24], [-2.28, 0.2], [0, 0.205], [2.1, 0.24], [2.37, 0.3]],
    belt: [[-2.37, 0.7], [-2.2, 0.8], [-1.95, 0.88], [-1.49, 0.955], [-0.9, 0.99], [0.4, 1.0], [1.2, 1.04], [1.8, 1.06], [2.2, 1.03], [2.37, 0.95]],
    top: [[-2.37, 0.76], [-2.25, 0.87], [-1.95, 0.97], [-1.5, 1.035], [-0.95, 1.08], [0.4, 1.1], [1.9, 1.15], [2.18, 1.14], [2.28, 1.1], [2.37, 0.99]],
    roof: [[-0.98, 1.03, 0.72], [-0.75, 1.17, 0.69], [-0.4, 1.35, 0.64], [-0.05, 1.485, 0.6], [0.3, 1.54, 0.585], [0.65, 1.545, 0.575], [1, 1.5, 0.57], [1.35, 1.415, 0.58], [1.7, 1.31, 0.6], [2.08, 1.175, 0.64]],
    crown: 0.065, glass: [-0.05, 1], pillars: [[0.17, 0.26, 0.12, 0.1], [1.1, 0.98, 0.05, 0.05], [1.5, 1.3, 0.62, 0.75]],
  });
  // nose: flat dark shield, slim lamps that run back into the fenders, corner intakes, black splitter
  S('#08090B'); B.loft([[-2.405, 0.66, 0.46, 0.1], [-2.33, 0.67, 0.6, 0.13]], 5, 16);
  S('#0A0A0B', MATTE); box(-0.55, 0.3, -2.39, 0.55, 0.42, -2.3); apron(B, [[0, -2.4], [0.6, -2.385], [0.75, -2.32], [0.865, -2.16], [0.925, -1.95]], 0.17, 0.21, 0.14); boxS(0.6, 0.76, 0.34, 0.5, -2.31, -2.2); boxS(0.86, 0.935, 0.18, 0.215, -1, 1);
  for (const s of [1, -1]) {
    S('#DCE4EA', HEAD); B.sheet(s, [[-2.355, 0.64], [-1.88, 0.83], [-1.9, 0.885], [-2.355, 0.715]], 0.006, 0, X, null, 14, 6);
    S('#15181C', GLASS); for (const z of [-2.24, -2.16, -2.08]) B.sheet(s, [[z, 0.71 + 0.36 * (z + 2.24)], [z + 0.028, 0.72 + 0.36 * (z + 2.24)], [z + 0.06, 0.8 + 0.36 * (z + 2.24)], [z + 0.032, 0.79 + 0.36 * (z + 2.24)]], 0.01, 0, X, null, 1, 4);   // three bars
    S('#D9771E', PAINT); B.sheet(s, [[-1.98, 0.5], [-1.94, 0.5], [-1.94, 0.68], [-1.98, 0.68]], 0, 0, X, null, 1, 1);
    S('#A3201C', TAIL); B.sheet(s, [[1.98, 0.5], [2.02, 0.5], [2.02, 0.62], [1.98, 0.62]], 0, 0, X, null, 1, 1);
    for (const k of [0, 1, 2]) box(s * (0.42 + k * 0.1), 0.86, 2.36, s * (0.48 + k * 0.1), 1.0, 2.385);   // three upright tail lamps
  }
  S('#0A0A0B', MATTE); apron(B, [[0, 2.385], [0.68, 2.385], [0.79, 2.31], [0.87, 2.16], [0.91, 2]], 0.27, 0.48); box(-0.28, 0.62, 2.365, 0.28, 0.76, 2.38); S('#D8DAD6', PAINT); box(-0.155, 0.63, 2.375, 0.155, 0.75, 2.39);
  S(BLACK); B.loft([[1.98, 1.205, 0.6, 0.012], [2.2, 1.235, 0.62, 0.016]], 4, 12); box(-0.025, 1.5, 1.05, 0.025, 1.6, 1.2);   // ducktail, antenna fin
  // mirrors, wipers, door gaps
  S(BLACK); for (const s of [1, -1]) { B.loft([[-0.78, 1.1, 0.1, 0.055], [-0.7, 1.11, 0.125, 0.075], [-0.6, 1.11, 0.115, 0.065]], 3, 8, s * 0.985); box(s * 0.82, 1.04, -0.74, s * 0.95, 1.07, -0.66); }
  S('#030304', MATTE); gaps(B, X, [[-0.83], [0.2, 0, 0.42, 0.95], [1.13, 0.16]], 0.3, 0.98);
  S('#2A2D31', MATTE); strutS(0.1, 1.1, -0.99, 0.6, 1.08, -0.93, 0.008, 3);
  // letters
  livery(B, X, [1.08, -0.68, 0.42, 0.95], [['GEORGIA TECH', 1.07, 0.02, 0.825, 0.815, 0.1, null, GOLD, 2.2], ['POLICE', 1.03, -0.63, 0.5, 0.445, 0.295, null, GOLD, 3]], 0.2);
  small(B, X, 'EMERGENCY', 1.6, 0.995, 0.46, 0.072, GOLD); small(B, X, d.num, -0.755, 0.93, 0.13, 0.065, GOLD);
  // blue lights: four pods in the shield, the bumper corners, over the wheels, the rear quarter windows, under the sills, behind the windscreen
  pods(B, [[0.34, 0.71, -2.402, 0.045, 0.014, 0.012], [0.12, 0.61, -2.412, 0.045, 0.014, 0.012], [0.68, 0.46, -2.318, 0.05, 0.014, 0.012]]);
  S(LENS, BLUE); for (const s of [1, -1]) for (const z of [-1.49, 1.55]) B.sheet(s, [[z - 0.05, 0.9], [z + 0.05, 0.9], [z + 0.05, 0.925], [z - 0.05, 0.925]], 0.018, 0, X, null, 1, 1);
  boxS(0.9, 0.93, 0.165, 0.182, -0.71, 0.84); box(-0.42, 1.495, -0.07, 0.42, 1.515, -0.05); boxS(0.6, 0.72, 1.16, 1.18, 1.36, 1.46);
  // wheels: 20 inch, five long six-sided openings with bright edges, red calipers behind them
  const rr = 0.7 * d.rw, w = 0.245;
  for (let i = 0; i < 4; i++) {
    const { s, x, z } = hub(d, i), at = (r, t, e = 0) => [x + s * (w / 2 - 0.012 - e), d.rw + r * rr * Math.cos(t), z + r * rr * Math.sin(t)], P = (r, t, e) => B.v(...at(r, t, e), s, 0, 0);
    S('#3C3F42', MATTE); lathe(x + s * 0.02, d.rw, z, 'x', s, [[0.2, 0], [0.01, 0.004]], 16);                  // brake disc
    S('#B5121B', PAINT); box(Math.min(x + s * 0.01, x + s * 0.06), d.rw - 0.1, z + 0.09, Math.max(x + s * 0.01, x + s * 0.06), d.rw + 0.1, z + 0.19);
    B.part = i + 1;
    lathe(x, d.rw, z, 'x', s, [[rr * 0.9, -w / 2, '#131314', MATTE], [d.rw * 0.95, -w / 2], [d.rw, -w * 0.34], [d.rw, w * 0.34], [d.rw * 0.95, w / 2], [rr * 1.02, w / 2], [rr, w / 2 - 0.012, '#08090A', PAINT], [rr * 0.97, w / 2 - 0.09]], 22);
    const H = [[0.3, -0.3], [0.64, -0.36], [0.93, -0.16], [0.93, 0.16], [0.64, 0.36], [0.3, 0.3]];   // corners of an opening: [share of the rim, angle]
    for (let k = 0; k < 5; k++) {
      const t = k * Math.PI * 0.4, n = t + Math.PI * 0.4;
      S('#08090A', PAINT);
      const c = P(0, 0), h = H.map(([r, a]) => P(r, t + a)), g = H.map(([r, a]) => P(r, n + a));
      B.quad(c, h[0], h[5], c); B.quad(c, h[5], g[0], c); B.quad(h[5], h[4], g[1], g[0]); B.quad(h[4], h[3], g[2], g[1]);
      const E = [0, 0.16, 0.3, 0.42, 0.628, 0.84, 0.95, 1.07, Math.PI * 0.4].map((a) => P(1, t + a)), J = [P(0.93, t), h[3], h[3], h[4], P(0.64, t + 0.628), g[1], g[2], g[2], P(0.93, n)];
      for (let q = 0; q < 8; q++) if (q !== 3 && q !== 4) B.quad(J[q], E[q], E[q + 1], J[q + 1]);
      B.quad(h[3], E[2], E[4], h[3]); B.quad(h[3], E[4], g[2], h[3]); B.quad(E[4], E[6], g[2], E[4]);
      S('#C4C9CD', CHROME);
      for (let q = 0; q < 6; q++) {   // the bright edge: a band round the opening, and its depth
        const [r0, a0] = H[q], [r1, a1] = H[(q + 1) % 6], out = (r, a) => P(0.63 + (r - 0.63) * 1.13, t + a * 1.17, -0.003);
        B.quad(P(r0, t + a0, -0.003), out(r0, a0), out(r1, a1), P(r1, t + a1, -0.003));
      }
      S('#101112', MATTE); for (let q = 0; q < 6; q++) B.quad(P(H[q][0], t + H[q][1]), P(H[(q + 1) % 6][0], t + H[(q + 1) % 6][1]), P(H[(q + 1) % 6][0], t + H[(q + 1) % 6][1], 0.06), P(H[q][0], t + H[q][1], 0.06));
    }
    S('#C4C9CD', CHROME); lathe(x, d.rw, z, 'x', s, [[0.03, w / 2 - 0.012], [0, w / 2 - 0.002]], 8);
    B.part = 0;
  }
}

function explorer(B, d) {
  const { S, box, boxS, strut, strutS, pathS, lathe } = B;
  const X = body(B, d, {
    hw: [[-2.53, 0.72], [-2.45, 0.86], [-2.25, 0.95], [-1.5, 0.995], [0, 0.985], [1.5, 0.995], [2.1, 0.97], [2.4, 0.9], [2.53, 0.8]],
    low: [[-2.53, 0.42], [-2.42, 0.27], [0, 0.27], [2.2, 0.32], [2.53, 0.48]],
    belt: [[-2.53, 0.98], [-2.3, 1.03], [-1.5, 1.085], [-0.8, 1.1], [1, 1.12], [2, 1.15], [2.4, 1.13], [2.53, 1.05]],
    top: [[-2.53, 1.02], [-2.4, 1.09], [-2, 1.14], [-1.5, 1.165], [-0.8, 1.19], [1, 1.2], [2.35, 1.2], [2.47, 1.18], [2.53, 1.08]],
    roof: [[-0.9, 1.12, 0.8], [-0.6, 1.36, 0.74], [-0.2, 1.63, 0.68], [0.1, 1.69, 0.665], [0.7, 1.71, 0.66], [1.4, 1.695, 0.655], [2, 1.65, 0.65], [2.22, 1.6, 0.66], [2.46, 1.18, 0.74]],
    crown: 0.05, glass: [-0.2, 2], pillars: [[0.18, 0.2, 0.12, 0.11], [1.12, 1.06, 0.1, 0.08], [1.95, 1.66, 0.5, 0.5]],
  });
  // grille of dark mesh, lamps that wrap round the corner, bumper
  S('#0A0B0C', MATTE); box(-0.56, 0.7, -2.56, 0.56, 0.98, -2.5); box(-0.7, 0.34, -2.555, 0.7, 0.56, -2.45); S('#26292D', MATTE); for (const y of [0.76, 0.83, 0.9]) box(-0.55, y, -2.567, 0.55, y + 0.012, -2.555);
  S('#5B6064', PAINT); box(-0.08, 0.81, -2.57, 0.08, 0.87, -2.556);
  for (const s of [1, -1]) {
    S('#DCE4EA', HEAD); B.sheet(s, [[-2.5, 0.86], [-2.12, 0.89], [-2.12, 1.0], [-2.5, 0.97]], 0.004, 0, X, null, 5, 2); box(s * 0.58, 0.86, -2.545, s * 0.72, 0.97, -2.52);
    S('#D9771E', PAINT); B.sheet(s, [[-2.12, 0.9], [-2.07, 0.91], [-2.07, 0.98], [-2.12, 0.99]], 0.004, 0, X, null, 1, 1);
    S('#B3211C', TAIL); B.sheet(s, [[2.32, 0.93], [2.5, 0.93], [2.5, 1.04], [2.26, 1.07]], 0.012, 0, X, null, 6, 3); box(s * 0.5, 0.95, 2.53, s * 0.79, 1.07, 2.55);
    S('#17191B', MATTE);   // black arch trim and sill
    for (const c of [-d.wb / 2, d.wb / 2]) {
      const R = d.rw + 0.045, E = Array.from({ length: 13 }, (_, i) => { const t = Math.PI * (0.04 + 0.92 * i / 12), p = (r, e) => { const y = d.rw + r * Math.sin(t), z = c - r * Math.cos(t); return B.v(s * (X(Math.max(y, 0.3), z) + e), y, z, s, 0, 0); }; return [p(R, 0.014), p(R + 0.075, 0.012)]; });
      for (let i = 0; i < 12; i++) B.quad(E[i][0], E[i][1], E[i + 1][1], E[i + 1][0]);
    }
    B.sheet(s, [[-1.07, 0.28], [1.07, 0.28], [1.07, 0.4], [-1.07, 0.4]], 0.01, 0, X, null, 1, 1);
  }
  S('#0B0C0D', MATTE); box(-0.32, 1.12, -1.8, 0.32, 1.168, -1.35); apron(B, [[0, 2.555], [0.79, 2.55], [0.91, 2.42], [0.975, 2.14], [0.985, 2]], 0.36, 0.6); S('#D8DAD6', PAINT); box(-0.155, 0.8, 2.535, 0.155, 0.92, 2.55);
  S('#15171A', MATTE); for (const s of [1, -1]) { B.loft([[-0.72, 1.2, 0.12, 0.08], [-0.62, 1.21, 0.14, 0.1], [-0.52, 1.21, 0.13, 0.09]], 4, 8, s * 1.06); box(s * 0.88, 1.12, -0.68, s * 1, 1.15, -0.58); }
  S('#030304', MATTE); gaps(B, X, [[-0.82], [0.22, 0, 0.42, 1.04], [1.12]], 0.4, 1.08);
  S(BLACK); boxS(0.985, 1.005, 0.97, 0.995, 0.02, 0.16); boxS(0.985, 1.005, 0.98, 1.005, 0.94, 1.08); box(-0.03, 1.74, 1.4, 0.03, 1.83, 1.62);
  // push bar: two uprights, cross bars and a loop round each lamp
  S('#0E0F11', MATTE);
  strutS(0.3, 0.38, -2.6, 0.3, 0.75, -2.69, 0.035, 6); strutS(0.3, 0.75, -2.69, 0.3, 1.08, -2.62, 0.035, 6);
  for (const [y, z] of [[0.5, -2.64], [0.72, -2.69], [1.06, -2.63]]) strut(-0.3, y, z, 0.3, y, z, 0.026, 5);
  pathS([[0.3, 1.02, -2.64], [0.78, 1.04, -2.6], [0.98, 1.04, -2.32], [1.03, 0.98, -2.12], [1.0, 0.8, -2.3], [0.8, 0.78, -2.6], [0.3, 0.76, -2.68]], 0.018, 5);
  pathS([[0.3, 0.5, -2.64], [0.75, 0.5, -2.62], [0.98, 0.5, -2.35]], 0.035, 5);
  // roof light bar, spotlight
  S('#14161A', MATTE); box(-0.63, 1.765, 0.02, 0.63, 1.79, 0.3); boxS(0.42, 0.5, 1.72, 1.77, 0.1, 0.22);
  S(LENS, BLUE); boxS(0.08, 0.62, 1.79, 1.855, 0.03, 0.29); S('#E9EEF2', HEAD); box(-0.07, 1.79, 0.03, 0.07, 1.85, 0.29);
  S('#101114', MATTE); strut(-0.83, 1.2, -0.72, -0.93, 1.27, -0.8, 0.02, 4); lathe(-0.93, 1.29, -0.86, 'z', -1, [[0, -0.06], [0.07, -0.03], [0.075, 0.05], [0, 0.04, '#C9D2D8', CHROME]], 8);
  pods(B, [[0.2, 0.9, -2.7, 0.06, 0.018, 0.012]]);
  S(LENS, BLUE); boxS(0.5, 0.62, 1.22, 1.25, 2.42, 2.44);
  // letters: solid gold over white with a gold edge
  livery(B, X, [1.06, -0.66, 0.42, 1.04], [['POLICE', 1.0, -0.62, 0.5, 0.45, 0.265, '#E8E8E2', YELLOW, 5], ['GEORGIA TECH', 1.03, -0.5, 0.825, 0.775, 0.15, YELLOW, null, 0]], 0.22);
  small(B, X, 'EMERGENCY', 2.0, 1.02, 0.42, 0.065, YELLOW); small(B, X, d.num, -1.25, 1.0, 0.17, 0.08, '#E8E8E2');
  // black steel wheels with a small bright cap
  B.wheels(d, { w: 0.25, rim: 0.6, tyre: '#131314', rimCol: '#1B1D20', rimFin: PAINT, spoke: '#0A0B0C', spokes: 5, segs: 18 });
  for (let i = 0; i < 4; i++) { const { s, x, z } = hub(d, i); B.part = i + 1; S('#C4C9CD', CHROME); lathe(x, d.rw, z, 'x', s, [[0.055, 0.08], [0.05, 0.115], [0, 0.125]], 10); B.part = 0; }
}

export const builders = { gtpd: mache, gtpd_suv: explorer };
