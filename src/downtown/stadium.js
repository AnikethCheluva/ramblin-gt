// Mercedes-Benz Stadium and what stands round it: the Home Depot Backyard (the old Georgia Dome site), the terraces and
// the great stair up to the east plaza, the bridge over Northside Drive, the two parking decks and the falcon.
// Heights are game heights (NAVD88 - 284.1) and come from the USGS lidar of 2018/19 (points within 0.2 m); plans from the
// same lidar, OpenStreetMap and the aerial of February 2026; materials from photos. The decks and streets round it belong
// to the ground module: the east plaza is at 39.2, the land on the other sides at 26, the Backyard at 19.7.
// The shell is closed and has no inside: the window to the city shows floors, trusses and the halo board by tracing the
// view ray behind the film in the shader.
import * as THREE from 'three';

const YARD_WAYS = ['w667730446', 'w667730447', 'w667730448', 'w800491473', 'w800491475', 'w800491477', 'w800491485', 'w1213283244',
  'w1213283245', 'w1213283246', 'w1213283247', 'w1213283248', 'w1213283249', 'w1213283250', 'w1213283254', 'w1213283257', 'w1213283258',
  'w1213283259'];
const BRIDGE_WAYS = ['w1340149524', 'w1565257869', 'w1565257870', 'w667730442', 'w667730443'];
export const meta = {
  key: 'dt_stadium', name: 'Mercedes-Benz Stadium', replaces: ['mercedes_benz'], anchor: [-326, 2128],
  osmIds: ['w536744534', 'w870838411', ...YARD_WAYS, ...BRIDGE_WAYS],
  facts: [
    'Opened 2017; home of the Falcons and Atlanta United',
    'Eight roof petals open and close like a camera aperture',
    'The window to the city: one triangle of clear film, 88 m wide',
    'Hosted Super Bowl LIII and a 2026 World Cup semi-final',
  ],
};

const CX = -326, CZ = 2128, ROOF = 105.9, HI = 94.1, LO = 85.7, TIP = 45, SILL = 51, PLAZA = 39.2, GRADE = 26;
// Wings N, NW, W, SW, S, SE, E (the window), NE: high tip, low end of the eave, lower point (x, z).
const WINGS = [
  [-283.2, 2001.2, -386.2, 2019.8, -345.9, 2000.2], [-402.2, 2020.8, -458.2, 2093.2, -448.2, 2055.8],
  [-468.2, 2100.2, -457, 2190, -476.2, 2153.9], [-457.2, 2193.8, -373, 2249, -419.1, 2237.6],
  [-366.8, 2254.8, -262, 2236, -305.2, 2255.7], [-248.8, 2235.2, -192, 2161, -202.7, 2200.2],
  [-183.2, 2155.8, -194.8, 2068, -175.5, 2102.7], [-193.8, 2061.8, -278.2, 2007.8, -230, 2019.1],
];
// The flat roof, a star of 16 corners: two per wing, the ends of its facet's upper edge (beside the high tip first).
const STAR = [-269.2, 2022.2, -336.8, 2044.8, -370.2, 2027.8, -394.8, 2077.8, -447.2, 2088.2, -428.2, 2144.2, -447.2, 2169.2, -389.8, 2191.2,
  -380.8, 2235.2, -313.2, 2212.2, -279.2, 2228.8, -255.8, 2179.2, -202.8, 2168.8, -221.8, 2112.2, -203.8, 2087.2, -260.8, 2065.8];
// The closed crown: eight petals, per petal the seam's end, then two corners of its rim.
const CROWN = [-359.8, 2083.8, -379.8, 2089.2, -391.8, 2102.2, -390.2, 2120.8, -400.2, 2137.2, -395.8, 2154.2, -381.8, 2160.8, -374.2, 2180.2,
  -362.8, 2185.8, -337.8, 2183.2, -318.2, 2192.2, -305.2, 2189.2, -291.2, 2173.8, -264.8, 2163.2, -258.2, 2154.8, -260.2, 2136.8,
  -250.2, 2123.2, -253.8, 2103.8, -269.8, 2094.8, -275.2, 2077.2, -288.2, 2070.8, -310.8, 2073.8, -333.8, 2065.2, -346.8, 2068.2];
const RIBS = [295, 260, 222, 172, 118, 80, 42, 352];   // compass bearing of each petal's pillows
// The petals' rails on the flat roof (aerial, put back by the 7 m their height shifts them).
const RAILS = [[-350, 2037.3, -313.6, 2056.7], [-366, 2042.4, -340, 2055.9], [-282.6, 2038.4, -271.4, 2084], [-269.3, 2043.9, -258.6, 2095.6],
  [-225, 2084.9, -261.7, 2133.4], [-221, 2098.4, -260.3, 2146.3], [-226.9, 2153.4, -291.4, 2168.7], [-234.3, 2167.7, -302.9, 2181.6],
  [-288.6, 2204.9, -344.6, 2178.9], [-305, 2209.9, -360, 2181], [-372, 2209, -385, 2155.6], [-386, 2204, -397, 2151.3],
  [-429.6, 2162.7, -404, 2133.4], [-434.3, 2148.4, -400.7, 2108.4], [-427.9, 2094, -388.6, 2086.3], [-420.3, 2079.9, -375.7, 2071.3]];
// Canopies: four corners in plan, height of the top, 1 = white beams with dark slats, 0 = a closed white roof, standing level.
const CANOPIES = [
  [[-214.5, 2023, -182.5, 2028, -183.5, 2036, -211, 2031.5], 43.7, 1, PLAZA], [[-166, 2097, -140.5, 2102, -142, 2111, -167, 2104.5], 43.6, 1, PLAZA],
  [[-180, 2173, -157.5, 2178, -159, 2185.5, -181, 2181], 43.6, 1, PLAZA],
  [[-258, 2000, -229.5, 2000, -229.5, 2017, -236, 2017.5, -258, 2011], 31.2, 0, GRADE], [[-398, 2016, -396, 2011, -382, 2006, -379, 2011], 30.3, 0, GRADE],
  [[-446, 2048, -442, 2041, -415, 2023.5, -411, 2028], 30.4, 0, GRADE], [[-448, 2206, -444, 2203, -428, 2225, -432.5, 2228.5], 31.1, 1, GRADE],
  [[-411, 2239, -397, 2242.5, -397, 2250, -411, 2247], 29.6, 1, GRADE], [[-338, 2253, -300, 2254.5, -300, 2262.5, -338, 2258.5], 29.8, 1, GRADE],
  [[-243, 2225, -237, 2222.5, -232, 2231, -239, 2236], 32.4, 0, GRADE],
];
// The terraces at 26 between the Backyard and the stadium, with their two prows (OSM plazas w667730439, w800491474).
const TERRACE = [-445.7, 1984.8, -387.6, 1986.1, -348.2, 1963.4, -329, 1983.2, -305.4, 1984.1, -269.9, 1962.5, -267, 1967.5, -250.3, 1966.9, -235, 1966.7, -235, 1991, -445.7, 1991];
// The bridge over Northside Drive (x, z, height of the walk): the round ramp in the west, the tube, the loop in the east.
const BR_W = [-529.5, 1990, 26.2, -529.7, 2002.5, 27, -531.4, 2007, 27.4, -534.5, 2010.5, 27.7, -538.1, 2013.1, 28, -542.5, 2013.7, 28.3, -547.6, 2013.5, 28.8,
  -555.7, 2008.5, 29.7, -558.9, 2004.1, 30.2, -560.7, 1997.7, 30.8, -559.8, 1989.9, 31.1, -557, 1985.9, 31.3, -552.7, 1982.8, 31.5, -543.7, 1980.5, 31.8];
const BR_M = [-543.7, 1980.5, 31.8, -531.4, 1978.8, 32, -515, 1977.7, 32.2, -498.7, 1976.6, 32.3, -479.4, 1976.7, 32.2, -453.2, 1979.2, 31.9];
const BR_E = [-453.2, 1979.2, 31.9, -447.9, 1979.5, 31.7, -444, 1979.1, 31.6, -441.3, 1976.7, 31.4, -439.9, 1973.8, 31.2, -439.9, 1970.1, 31, -441.2, 1965.6, 30.6,
  -443.7, 1960.7, 30.2, -447.1, 1956.1, 29.9, -450.1, 1952.7, 29.6, -454, 1950.1, 29.4, -457, 1949.4, 29.2, -460.4, 1950.2, 29, -462.7, 1951.8, 28.9, -464, 1954.3, 28.7,
  -464.5, 1957.6, 28.6, -464.3, 1960.8, 28.4, -462.3, 1968.2, 28, -454.2, 1983.7, 27, -445.5, 1999.4, 26.1];
const SILVER = [-137.2, 2093.6, -107.5, 2100.5, -108.7, 2105.7, -101.5, 2107.4, -120.8, 2189.1, -122.7, 2188.6, -125, 2198.4, -160.1, 2190.2];

// Kinds of surface, painted by the shader. aK = (kind, flag, u, v).
const PLAIN = 0, WING = 1, WINDOW = 2, GLASS = 3, GABLE = 4, FLAT = 5, PETAL = 6, BASE = 7, CONC = 8, TUBE = 9, SIGN = 10, MURAL = 11, SOLAR = 12, PAVE = 13, STEEL = 14;

export async function build(ctx) {
  const C = ctx.collide, ID = 'dt_stadium:', F = (a) => Float32Array.from(a);
  const gY = ctx.heightAt;

  // ------------------------------------------------------------------ writer: flat triangles in one look
  let P, NR, CO, A, kind = PLAIN, flag = 0, col = [1, 1, 1];
  const open = () => { P = []; NR = []; CO = []; A = []; };
  const style = (k, hex = '#FFFFFF', f = 0) => { kind = k; flag = f; const c = ctx.look.lin(hex); col = [c.r, c.g, c.b]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // hint: a direction the face looks to. uv: one [u, v] per corner.
  function tri(a, b, c, hint, uv) {
    let n = cross(sub(b, a), sub(c, a));
    const l = Math.hypot(...n);
    if (l < 1e-5) return;
    n = n.map((v) => v / l);
    if (hint && dot(n, hint) < 0) { [b, c] = [c, b]; n = n.map((v) => -v); if (uv) uv = [uv[0], uv[2], uv[1]]; }
    [a, b, c].forEach((p, i) => { P.push(...p); NR.push(...n); CO.push(...col); A.push(kind, flag, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0); });
  }
  const quad = (a, b, c, d, hint, uv) => { tri(a, b, c, hint, uv && [uv[0], uv[1], uv[2]]); tri(a, c, d, hint, uv && [uv[0], uv[2], uv[3]]); };
  const both = (a, b, c, uv) => { tri(a, b, c, null, uv); tri(a, c, b, null, uv && [uv[0], uv[2], uv[1]]); };
  const mesh = (name, mat) => {
    const g = new THREE.BufferGeometry();
    for (const [k, v, s] of [['position', P, 3], ['normal', NR, 3], ['color', CO, 3], ['aK', A, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
    const m = new THREE.Mesh(g, mat);
    m.name = ID + name; m.matrixAutoUpdate = false;
    return m;
  };
  const UP = [0, 1, 0], DN = [0, -1, 0];
  const signed = (r) => { let s = 0; for (let i = 0, n = r.length; i < n; i += 2) s += r[i] * r[(i + 3) % n] - r[(i + 2) % n] * r[i + 1]; return s / 2; };
  const ccw = (r) => { if (signed(r) > 0) return r; const o = []; for (let i = r.length - 2; i >= 0; i -= 2) o.push(r[i], r[i + 1]); return o; };
  const area = (ring) => THREE.ShapeUtils.triangulateShape(Array.from({ length: ring.length / 2 }, (_, i) => new THREE.Vector2(ring[i * 2], ring[i * 2 + 1])), []);
  // A level polygon with walls from y0 (a number, or a function of x, z) up to y1. yAt: its own height per corner.
  function slab(ring, y0, y1, { top = true, under = false, walls = true, yAt = () => y1 } = {}) {
    ring = ccw(ring);
    const n = ring.length / 2, p = (i, y) => [ring[i * 2], y, ring[i * 2 + 1]], Y = (i) => yAt(ring[i * 2], ring[i * 2 + 1]);
    const lo = (i) => (typeof y0 === 'function' ? y0(ring[i * 2], ring[i * 2 + 1]) : y0 + Y(i) - y1);
    if (top || under) for (const [a, b, c] of area(ring)) {
      const uv = [a, b, c].map((i) => [ring[i * 2], ring[i * 2 + 1]]);
      if (top) tri(p(a, Y(a)), p(b, Y(b)), p(c, Y(c)), UP, uv);
      if (under) tri(p(a, lo(a)), p(b, lo(b)), p(c, lo(c)), DN, uv);
    }
    let u = 0;
    if (walls) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = ring[j * 2] - ring[i * 2], dz = ring[j * 2 + 1] - ring[i * 2 + 1], l = Math.hypot(dx, dz);
      quad(p(i, lo(i)), p(j, lo(j)), p(j, Y(j)), p(i, Y(i)), [dz, 0, -dx], [[u, lo(i)], [u + l, lo(j)], [u + l, Y(j)], [u, Y(i)]]);
      u += l;
    }
  }
  const rect = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
  // A beam of w x h (across, upright) from a to b.
  function beam(a, b, w, h = w) {
    const d = unit(sub(b, a)), s = unit(Math.abs(d[1]) > 0.95 ? [1, 0, 0] : cross(d, UP)), t = cross(s, d);
    const at = (p, i, j) => [p[0] + s[0] * w * i + t[0] * h * j, p[1] + s[1] * w * i + t[1] * h * j, p[2] + s[2] * w * i + t[2] * h * j];
    const q = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    for (let i = 0; i < 4; i++) {
      const [m, k] = [q[i], q[(i + 1) % 4]], o = [m[0] + k[0], m[1] + k[1]];
      quad(at(a, ...m), at(a, ...k), at(b, ...k), at(b, ...m), [0, 1, 2].map((e) => s[e] * o[0] + t[e] * o[1]));
    }
    quad(...q.map((m) => at(a, ...m)), d.map((v) => -v)); quad(...q.map((m) => at(b, ...m)), d);
  }
  const post = (x, z, y0, y1, w = 0.25) => beam([x, y0, z], [x, y1, z], w);
  const name = ((n) => (s) => `${ID}${s}${n++}`)(0);
  const poly = (ring, bottom, top, walkable = true, id = 'p') => C.addPolygon(F(ccw(ring)), { top, bottom, walkable, id: name(id) });
  const wall = (ax, az, bx, bz, y0, y1, w = 0.3, id = 'w') => C.addBox((ax + bx) / 2, (az + bz) / 2, w / 2, Math.hypot(bx - ax, bz - az) / 2, Math.atan2(bx - ax, bz - az), { bottom: y0, top: y1, walkable: false, id: name(id) });

  const mat = material(ctx.look, atlas());
  const group = new THREE.Group();
  group.name = 'landmark:dt_stadium';

  // ================================================================== the stadium
  open();
  const W = WINGS.map(([hx, hz, lx, lz, ax, az]) => ({ H: [hx, HI, hz], L: [lx, LO, lz], A: [ax, TIP, az] }));
  const S = (i) => [STAR[(i % 16) * 2], ROOF, STAR[(i % 16) * 2 + 1]];
  const out = (p) => [p[0] - CX, 0, p[2] - CZ];
  const kS = (SILL - TIP) / (LO - TIP);
  W.forEach((w, i) => { w.P = mix(W[(i + 1) % 8].A, w.L, kS); });
  const REC = 4.5;   // the base wall stands this far behind the sill
  W.forEach((w, i) => {
    const a = W[(i + 7) % 8].A, b = w.A, c = W[(i + 1) % 8].A;   // the lower point, moved in by REC from both its sides
    const n = (p, q) => unit([-(q[2] - p[2]), 0, q[0] - p[0]]), n1 = n(a, b), n2 = n(b, c), k = REC / (1 + dot(n1, n2)), s = dot(n1, out(b)) > 0 ? -1 : 1;
    w.Q = [b[0] + s * k * (n1[0] + n2[0]), TIP, b[2] + s * k * (n1[2] + n2[2])];
  });
  const glassPlane = [];
  for (let i = 0; i < 8; i++) {
    const w = W[i], nx = W[(i + 1) % 8], { H, L, A: T } = w, o = out(T), win = i === 6;
    // the wing: u along the eave from the high tip (left, seen from outside), v down its slope
    const eu = unit(sub(L, H)), d = sub(T, H), ev = unit(sub(d, eu.map((v) => v * dot(d, eu))));
    const uv = (p) => [dot(sub(p, H), eu), dot(sub(p, H), ev)];
    style(win ? WINDOW : WING, '#CDD1D4', i === 7 || i === 3 ? 1 : 0);
    const mid = mix(H, L, 0.5);
    tri(H, mid, T, o, [uv(H), uv(mid), uv(T)]); tri(mid, L, T, o, [uv(mid), uv(L), uv(T)]);
    // its roof facet
    style(FLAT, '#CFCECA');
    quad(H, S(i * 2), S(i * 2 + 1), L, UP, [[0, 0], [0, 25], [60, 25], [100, 0]]);
    // the dark gable up to the next facet
    const s1 = S(i * 2 + 1), s2 = S(i * 2 + 2), h2 = nx.H, gl = Math.hypot(L[0] - s1[0], L[2] - s1[2]);
    style(GABLE, '#59626B');
    const gn = unit([-(L[2] - s1[2]), 0, L[0] - s1[0]]), gh = dot(gn, sub(w.A, nx.A)) > 0 ? gn : gn.map((v) => -v);
    tri(s1, s2, L, gh, [[0, 0], [gl * 0.7, 0], [gl, 20]]); tri(s2, h2, L, gh, [[0, 0], [0, 0], [0, 12]]);
    // the roof's edge over it
    style(PLAIN, '#B7BBBD');
    for (const [p, q] of [[s1, s2], [s2, h2]]) beam([p[0] + gh[0] * 0.4, p[1] - 0.5, p[2] + gh[2] * 0.4], [q[0] + gh[0] * 0.4, q[1] - 0.5, q[2] + gh[2] * 0.4], 1.6, 1.1);
    // the glass triangle and the soffit out to the next wing's edge
    const gA = w.A, gP = w.P, len = Math.hypot(nx.A[0] - gA[0], nx.A[2] - gA[2]), e = [(nx.A[0] - gA[0]) / len, 0, (nx.A[2] - gA[2]) / len], guv = (p) => [dot(sub(p, gA), e), p[1]];
    style(GLASS, '#FFFFFF', i === 5 || i === 6 ? 1 : 0);
    const go = out(mix(gA, nx.A, 0.5));
    tri(gA, gP, L, go, [guv(gA), guv(gP), guv(L)]);
    glassPlane.push({ e, len, gA, go: unit(go) });
    style(PLAIN, '#7C848B');
    tri(nx.A, nx.H, L, go);
    // sill: beam, soffit, and the recessed wall of the base
    style(PLAIN, '#C9CDCF'); beam(gA, mix(gA, gP, 0.965), 0.9, 0.8);
    const qP = mix(w.Q, nx.Q, 1 - kS); qP[1] = SILL;
    style(PLAIN, '#8B9197');
    quad(gA, gP, qP, w.Q, DN); quad(gP, nx.A, nx.Q, qP, DN);
    const pl = i === 5 || i === 6, g0 = pl ? PLAZA : GRADE, lq = Math.hypot(nx.Q[0] - w.Q[0], nx.Q[2] - w.Q[2]), bu = (p) => [Math.hypot(p[0] - w.Q[0], p[2] - w.Q[2]), p[1] - g0];
    const foot = (p) => [p[0], 20, p[2]];
    style(BASE, '#FFFFFF', pl ? 1 : 0);
    for (const [p, q] of [[w.Q, qP], [qP, nx.Q]]) quad(foot(p), foot(q), q, p, go, [bu(foot(p)), bu(foot(q)), bu(q), bu(p)]);
    // the plaza runs on under the overhang to the doors: from just under the deck's edge (up to 7 m outside the glass) inward
    if (pl) for (let k = 0, open = true; k < 20; k++) {
      const at = (t, d) => [gA[0] + e[0] * len * t + d * go[0] / Math.hypot(...go), gA[2] + e[2] * len * t + d * go[2] / Math.hypot(...go)];
      const t0 = k / 20, t1 = t0 + 0.05, a = at(t0, 8), b = at(t1, 8), c = at(t1, -5.5), d = at(t0, -5.5), y0 = gY(...a) - 0.04, y1 = gY(...b) - 0.04;
      if (Math.min(y0, y1) < 38 || Math.max(y0, y1) > 40.5) continue;   // no deck outside: the stairs at the south corner
      style(CONC, '#BDB7AA', 1); quad([a[0], y0, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [d[0], y0, d[1]], UP);
      style(CONC, '#8E8A82'); quad([a[0], y0 - 0.9, a[1]], [b[0], y1 - 0.9, b[1]], [c[0], y1 - 0.9, c[1]], [d[0], y0 - 0.9, d[1]], DN);
      poly([...a, ...b, ...c, ...d], 36, (y0 + y1) / 2, true, 'edge');
      if (open && k) rail([...at(t0, 1.6), ...d], y0);
      open = false;
    }
    // leaning columns under the sill: narrow at the foot, on pale blocks
    const n = Math.round(len / 9);
    for (let k = 1; k < n; k++) {
      const t = k / n, x = gA[0] + e[0] * len * t, z = gA[2] + e[2] * len * t, yt = TIP + (SILL - TIP) * (t < 1 - kS ? t / (1 - kS) : (1 - t) / kS);
      const y0 = pl ? PLAZA : Math.min(GRADE, gY(x, z)) - 0.3, inw = go.map((v) => -v / Math.hypot(...go)), fx = x + inw[0] * 1.6, fz = z + inw[2] * 1.6;
      style(CONC, '#96958F');
      const ring = (px, pz, y, a, b) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, r]) => [px + e[0] * a * s + inw[0] * b * r, y, pz + e[2] * a * s + inw[2] * b * r]);
      const lo = ring(fx, fz, y0 + 2.4, 0.45, 0.6), hi = ring(x + inw[0] * 0.8, z + inw[2] * 0.8, yt - 0.3, 0.8, 0.75);
      for (let m = 0; m < 4; m++) { const r = (m + 1) % 4; quad(lo[m], lo[r], hi[r], hi[m], sub(mix(lo[m], lo[r], 0.5), [fx, y0 + 2.4, fz])); }
      style(CONC, '#BDB8A8');
      const bl = ring(fx, fz, 0, 0.95, 0.9).flatMap((p) => [p[0], p[2]]);
      slab(bl, y0, y0 + 2.9);
      // every other column carries a light at 5 m: the trees module finds lamps by this name (look.js lampLight)
      C.addCircle(fx, fz, 1.1, { bottom: y0, top: y0 + 5, walkable: false, id: name(k % 2 ? 'lampcol' : 'col') });
      C.addCircle(fx, fz, 1.1, { bottom: y0 + 5, top: yt, walkable: false, id: name('col') });
    }
    if (ctx.due()) await ctx.rest();
  }
  // the window's white frame, the beam at 50 and the white trusses behind the film are in the shader; its edges stand out
  {
    const { H, L, A: T } = W[6], f = (p) => [p[0] + 0.35, p[1], p[2]];
    style(PLAIN, '#C3CCD5');
    beam(f(H), f(T), 0.9); beam(f(L), f(T), 0.9); beam(f(H), f(L), 0.6);
    const t = (50 - TIP) / (HI - TIP), r = (50 - TIP) / (LO - TIP);
    beam(f(mix(T, H, t)), f(mix(T, L, r)), 0.8);
  }
  // the flat roof and the painted name at two of its edges
  style(FLAT, '#D3D1CD');
  for (let i = 0; i < 16; i++) tri([CX, ROOF, CZ], S(i), S(i + 1), UP, [[0, 25], [0, 25], [0, 25]]);
  for (const [i, inw] of [[1, 1], [5, 1]]) {   // NW and SE: along the facet's upper edge, read from the facet
    const a = S(i * 2), b = S(i * 2 + 1), d = unit(sub(b, a)), n = [-d[2], 0, d[0]], s = dot(n, [CX - a[0], 0, CZ - a[2]]) > 0 ? 1 : -1;
    const at = (u, v) => [a[0] + d[0] * u + n[0] * s * v, ROOF + 0.06, a[2] + d[2] * u + n[2] * s * v];
    style(SIGN, '#D3D1CD', 1);
    quad(at(4, 1), at(48, 1), at(48, 9.2), at(4, 9.2), UP, [[0, 0.8125], [1, 0.8125], [1, 1], [0, 1]]);
  }
  style(PLAIN, '#5A6066');
  for (const [ax, az, bx, bz] of RAILS) beam([ax, ROOF + 0.6, az], [bx, ROOF + 0.6, bz], 0.8, 1.1);
  for (const [x, z] of [[-215, 2172], [-262, 2036], [-424, 2100], [-392, 2205]]) post(x, z, ROOF, ROOF + 12, 0.18);
  // the crown
  {
    const n = 24, r = (i) => [CROWN[(i % n) * 2], CROWN[(i % n) * 2 + 1]], rim = [];
    for (let i = 0; i < n; i++) {
      const [x, z] = r(i), l = Math.hypot(x - CX, z - CZ), seam = i % 3 === 0, m = (d, y) => [x + (CX - x) * d / l, y, z + (CZ - z) * d / l];
      rim.push(seam ? [m(-1, 112), m(0, 117), m(2, 119.1)] : [m(0, 112), m(2.6, 117.2), m(8.5, 119.3)]);
    }
    const top = [CX, 120.5, CZ];
    for (let k = 0; k < 8; k++) {
      const th = RIBS[k] * Math.PI / 180, dir = [Math.sin(th), -Math.cos(th)], q = [0, 1, 2, 3].map((j) => rim[(k * 3 + j) % n]);
      const u = (p) => (p[0] - CX) * -dir[1] + (p[2] - CZ) * dir[0];
      // v: distance from the petal's nearer seam
      const sd = (j) => { const s = unit([q[j][2][0] - CX, 0, q[j][2][2] - CZ]); return (p) => Math.abs((p[0] - CX) * s[2] - (p[2] - CZ) * s[0]); };
      const d0 = sd(0), d1 = sd(3), m = mix(q[1][2], q[2][2], 0.5);
      style(PETAL, '#D3D7D9', RIBS[k]);
      const put = (a, b, c, d) => tri(a, b, c, UP, [a, b, c].map((p) => [u(p), d(p)]));
      put(top, q[0][2], q[1][2], d0); put(top, q[1][2], m, d0); put(top, m, q[2][2], d1); put(top, q[2][2], q[3][2], d1);
      for (let j = 0; j < 3; j++) for (let s = 0; s < 2; s++) {
        const a = q[j][s], b = q[j + 1][s], c = q[j + 1][s + 1], e = q[j][s + 1], o = [(a[0] + b[0]) / 2 - CX, 20, (a[2] + b[2]) / 2 - CZ];
        quad(a, b, c, e, o, [a, b, c, e].map((p) => [u(p), 9]));
      }
    }
    style(PLAIN, '#4C5359');
    const inner = rim.map((v) => { const p = v[0], l = Math.hypot(p[0] - CX, p[2] - CZ); return [p[0] + (CX - p[0]) * 6 / l, p[2] + (CZ - p[2]) * 6 / l]; });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = rim[i][0], b = rim[j][0], c = inner[j], d = inner[i];
      quad(a, b, [c[0], 112, c[1]], [d[0], 112, d[1]], DN);
      quad([d[0], ROOF, d[1]], [c[0], ROOF, c[1]], [c[0], 112, c[1]], [d[0], 112, d[1]], [d[0] - CX, 0, d[1] - CZ]);
    }
    style(PLAIN, '#E4E7E8');
    slab(Array.from({ length: 12 }, (_, i) => [CX + 3.5 * Math.cos(i * Math.PI / 6), CZ + 3.5 * Math.sin(i * Math.PI / 6)]).flat(), 120, 121.6);
    post(-328, 2118, 119, 123.4, 0.5);
    poly(inner.flat(), 60, 112, true, 'crown');
    poly(rim.flatMap((v) => [v[0][0], v[0][2]]), 112, 117, true, 'crown');
    poly(rim.flatMap((v) => [v[1][0], v[1][2]]), 112, 119.3, true, 'crown');
  }
  // colliders of the shell: its outline at a row of heights
  const lerpY = (a, b, y) => { const t = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; };
  for (let y = TIP; y < ROOF - 0.1;) {
    const dy = y < 84 ? 4.07 : 1.6835, y1 = y + dy, ym = y + dy / 2, o = [];
    for (let i = 0; i < 8; i++) {
      const { H, L, A: T } = W[i], nx = W[(i + 1) % 8];
      if (ym < LO) o.push(...lerpY(T, H, ym), ...lerpY(T, L, ym), ...lerpY(nx.A, L, ym));
      else if (ym < HI) o.push(...lerpY(T, H, ym), ...lerpY(H, L, ym), ...lerpY(L, S(i * 2 + 1), ym));
      else o.push(...lerpY(H, S(i * 2), ym), ...lerpY(L, S(i * 2 + 1), ym));
    }
    poly(o, y, y1, true, 'shell');
    y = y1;
  }
  poly(W.flatMap((w) => [w.Q[0], w.Q[2]]), 15, SILL, false, 'base');
  // gate names over the doors
  for (const [i, t, k] of [[0, 10, 0], [6, 10, 1], [6, 1, 2], [5, 4, 3]]) {
    const a = W[i].Q, b = W[(i + 1) % 8].Q, g = glassPlane[i], y = (i === 5 || i === 6 ? PLAZA : GRADE) + 3.1, l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const at = (u, v) => [a[0] + g.e[0] * u + g.go[0] * 0.25, y + v, a[2] + g.e[2] * u + g.go[2] * 0.25], u0 = l * (t + 0.5) / Math.round(g.len / 9) - 2.5;
    style(SIGN, '#23272C', 2);
    quad(at(u0, 0), at(u0 + 5, 0), at(u0 + 5, 1.25), at(u0, 1.25), g.go, [[k / 4, 0.25], [(k + 1) / 4, 0.25], [(k + 1) / 4, 0.375], [k / 4, 0.375]]);
  }
  // beside Gate 2 the plaza's wall turns to the glass: 13 m down to the street behind it (the way in: GATE_2 in regions/decks.js)
  style(CONC, '#B3AEA2'); beam([-228.7, 39.35, 2022.7], [-232.8, 39.35, 2023.2], 0.25, 1.2); wall(-228.7, 2022.7, -232.8, 2023.2, 38, 40, 0.25, 'par');
  group.add(mesh('shell', mat));
  if (ctx.due()) await ctx.rest();

  // ================================================================== what stands round it
  open();
  for (const [ring, y, slats, base] of CANOPIES) {
    const n = ring.length / 2, c = (i) => [ring[(i % n) * 2], ring[(i % n) * 2 + 1]];
    if (slats) {
      const a = c(0), b = c(1), d = c(2), e = c(3), L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(L / 2);
      style(PLAIN, '#E6E7E6');
      for (const f of [0.12, 0.88]) { const p = mix(a, e, f), q = mix(b, d, f); beam([p[0], y - 0.75, p[1]], [q[0], y - 0.75, q[1]], 0.3, 0.6); }
      for (let i = 0; i < m; i++) {
        const t = (i + 0.5) / m, p = mix(a, b, t), q = mix(e, d, t), h = 0.8 / L;
        const pa = mix(a, b, t - h), pb = mix(a, b, t + h), qa = mix(e, d, t - h), qb = mix(e, d, t + h), v = (r, z) => [r[0], y - z, r[1]];
        style(SOLAR, '#3A4653'); quad(v(pa, 0), v(pb, 0.35), v(qb, 0.35), v(qa, 0), UP, [[0, 0], [1.6, 0], [1.6, 8], [0, 8]]);
        style(PLAIN, '#C9CCCC'); quad(v(pa, 0.06), v(pb, 0.41), v(qb, 0.41), v(qa, 0.06), DN);
        if (i % 4 === 1) { style(PLAIN, '#DADCDB'); for (const s of [0.12, 0.88]) { const k = mix(p, q, s); post(k[0], k[1], base - 0.3, y - 1, 0.3); C.addCircle(k[0], k[1], 0.25, { bottom: base - 1, top: y, walkable: false, id: name('cp') }); } }
      }
    } else {
      style(PLAIN, '#D9DBDA'); slab(ring, y - 0.7, y, { under: true });
      for (let i = 0; i < n; i++) { const p = mix(c(i), [ring.filter((_, q) => !(q & 1)).reduce((s, v) => s + v, 0) / n, ring.filter((_, q) => q & 1).reduce((s, v) => s + v, 0) / n], 0.12); post(p[0], p[1], base - 0.5, y - 0.6, 0.45); C.addCircle(p[0], p[1], 0.35, { bottom: base - 1, top: y, walkable: false, id: name('cp') }); }
    }
    poly(ring, y - 0.9, y, true, 'canopy');
  }

  // ------------------------------------------------------------------ the falcon: steel plates on a bronze ball
  {
    const FX = -188, FZ = 2054, steel = ['#A8A399', '#C6C1B7', '#DAD6CD', '#8F8A82'];
    style(CONC, '#A3A6A8');
    for (let i = 0; i < 4; i++) {
      const r = 6.2 - i * 0.62, ring = Array.from({ length: 28 }, (_, k) => [FX + r * Math.cos(k * Math.PI / 14), FZ + r * Math.sin(k * Math.PI / 14)]).flat();
      slab(ring, PLAZA - 0.3, PLAZA + 0.28 * (i + 1));
      poly(ring, PLAZA - 0.5, PLAZA + 0.28 * (i + 1), true, 'plinth');
    }
    const y0 = PLAZA + 1.12, at = (f, s, u) => [FX + f, y0 + u, FZ + s];   // f: toward the plaza (east), s: south
    style(PLAIN, '#3A2C22');
    const ball = (a, b) => at(1.9 * Math.sin(a) * Math.cos(b), 2.4 * Math.sin(a) * Math.sin(b), 1.4 - 1.45 * Math.cos(a) * (1 + 0.05 * Math.sin(3 * b)));
    for (let i = 0; i < 8; i++) for (let j = 0; j < 16; j++) { const a = i * Math.PI / 8, b = j * Math.PI / 8, c = a + Math.PI / 8, d = b + Math.PI / 8; quad(ball(a, b), ball(c, b), ball(c, d), ball(a, d), sub(ball((a + c) / 2, (b + d) / 2), at(0, 0, 1.4))); }
    C.addCircle(FX, FZ, 2.2, { bottom: PLAZA, top: PLAZA + 8, walkable: false, id: name('ball') });
    let k = 0;
    // a pointed plate from p to q, w wide, raised along its spine so that both halves catch the light differently
    const feather = (p, q, w, n, at0 = 0.4) => {
      style(STEEL, steel[(k++ * 7) % 4]);
      const d = unit(sub(q, p)), s = unit(cross(d, n)).map((v) => v * w / 2), m = mix(p, q, at0), h = n.map((v) => v * w * 0.25);
      const l = [m[0] + s[0], m[1] + s[1], m[2] + s[2]], r = [m[0] - s[0], m[1] - s[1], m[2] - s[2]], c = [m[0] + h[0], m[1] + h[1], m[2] + h[2]];
      both(p, l, c); both(l, q, c); both(p, c, r); both(r, c, q);
    };
    // legs and claws on the ball
    style(STEEL, '#9A958C');
    for (const s of [-0.85, 0.85]) {
      beam(at(0.75, s, 2.55), at(-0.15, s * 0.95, 3.5), 0.3); beam(at(-0.15, s * 0.95, 3.5), at(0.15, s * 0.7, 4.9), 0.75);
      for (const t of [-0.5, 0, 0.5]) { beam(at(0.75, s, 2.6), at(1.45, s + t, 2.2), 0.2); beam(at(1.45, s + t, 2.2), at(1.75, s + t * 1.1, 1.75), 0.12); }
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; feather(at(0.1 + 0.45 * Math.cos(a), s * 0.8 + 0.45 * Math.sin(a), 4.7), at(-0.1 + 0.4 * Math.cos(a), s * 0.95 + 0.4 * Math.sin(a), 3.3), 0.55, unit([Math.cos(a), 0.1, Math.sin(a)])); }
    }
    // the body leans forward: rings of plates along an axis from the rump to the neck, the head on top
    const A0 = [-1.5, 0, 4.7], A1 = [1.25, 0, 6.7], ax = unit([A1[0] - A0[0], A1[2] - A0[2], 0]), px = [-ax[1], ax[0]];   // (f, u) along and across
    const rad = [0.45, 0.85, 1.15, 1.3, 1.3, 1.15, 0.85, 0.62, 0.55];
    for (let i = 8; i >= 0; i--) for (let j = 0; j < 12; j++) {
      const a = (j + (i % 2) / 2) * Math.PI / 6, t = i / 8, r = rad[i], o = [Math.cos(a), Math.sin(a)], c = [A0[0] + (A1[0] - A0[0]) * t, A0[2] + (A1[2] - A0[2]) * t];
      const pt = (l, e) => at(c[0] + ax[0] * l + px[0] * o[0] * r * e, o[1] * r * e, c[1] + ax[1] * l + px[1] * o[0] * r * e);
      feather(pt(0.35, 0.95), pt(-0.75, 1.1), 0.5 + r * 0.35, unit(sub(pt(0, 2), pt(0, 1))));
    }
    for (let i = -4; i <= 4; i++) feather(at(-1.3, i * 0.15, 4.9 - Math.abs(i) * 0.03), at(-3.9, i * 0.42, 3.9 - Math.abs(i) * 0.12), 0.7, UP);
    const hc = [1.55, 7.25];   // head, turned a little to the south
    for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) { const a = j * Math.PI * 2 / 9 + i * 0.35, r = [0.3, 0.55, 0.6][i], f = [0.62, 0.25, -0.15][i], b = (q, e) => at(hc[0] + q, r * e * Math.sin(a) + 0.12, hc[1] + r * e * Math.cos(a) - q * 0.12); feather(b(f, 0.9), b(f - 0.85, 1.15), 0.5, unit([0.2, Math.cos(a), Math.sin(a)])); }
    style(STEEL, '#7C776F'); { const b = at(2.95, 0.25, 6.75), q = [at(2.1, 0.12, 7.5), at(2.05, 0.4, 7.12), at(2.1, 0.12, 6.9), at(2.05, -0.16, 7.12)], m = at(2.8, 0.22, 7.2); for (let i = 0; i < 4; i++) { both(q[i], q[(i + 1) % 4], m); } both(q[0], m, b); both(q[1], m, b); both(q[3], m, b); }
    // wings, the south one raised, the north one spread level. spine: shoulder, elbow, wrist, tip of the arm
    for (const [spine, dirs, sp] of [
      [[at(0.1, 1.0, 6.4), at(-0.4, 2.6, 7.4), at(0.5, 4.1, 8.9), at(1.7, 4.9, 9.6)], [[-1.0, 0.5, -2.6], [-0.2, 2.1, -2.9], [2.0, 3.6, -1.3], [4.6, 3.4, 1.6]], 1],
      [[at(0.1, -1.0, 6.3), at(-0.7, -2.8, 7.0), at(-0.6, -4.6, 7.4), at(-0.9, -5.6, 7.3)], [[-1.0, -0.5, -2.6], [-0.9, -1.4, -2.9], [-1.0, -4.2, -1.9], [-1.4, -5.0, -0.1]], -1]]) {
      const on = (q, t) => { const x = Math.min(2.999, t * 3), i = x | 0; return mix(q[i], q[i + 1], x - i); }, n = unit([1, 0.2, sp * -0.2]);
      for (const [cnt, len, wd, off] of [[22, 1, 1.0, 0], [18, 0.62, 0.95, 0.14], [15, 0.36, 0.85, 0.27], [12, 0.2, 0.7, 0.38]]) for (let i = 0; i < cnt; i++) {
        const t = i / (cnt - 1), p = on(spine, t), d = on(dirs, t), L = len * (1 + 0.12 * ((i * 5) % 3));
        feather(p.map((v, a) => v + n[a] * off), [p[0] + d[0] * L, p[1] + d[2] * L, p[2] + d[1] * L].map((v, a) => v + n[a] * off * 0.5), wd, n, 0.55);
      }
      style(STEEL, '#A8A399'); for (let i = 0; i < 3; i++) beam(spine[i], spine[i + 1], 0.62 - i * 0.14);
    }
  }
  if (ctx.due()) await ctx.rest();

  // ------------------------------------------------------------------ the Backyard: walks over the grass, tree strips, terraces
  // A flat rectangle laid on the land: rows every 5 m on the terrain's own grid lines.
  function lay(x0, z0, x1, z1, lift, f) {
    const cut = (a, b) => { const o = [a]; for (let v = Math.ceil((a + 0.01) / 5) * 5; v < b - 0.01; v += 5) o.push(v); return o.concat(b); }, xs = cut(x0, x1), zs = cut(z0, z1);
    const p = (x, z) => [x, gY(x, z) + lift, z];
    flag = f;
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
      const a = p(xs[i], zs[j]), b = p(xs[i + 1], zs[j]), c = p(xs[i + 1], zs[j + 1]), d = p(xs[i], zs[j + 1]);
      tri(a, b, d, UP); tri(b, c, d, UP);
    }
  }
  style(PAVE, '#C9C3B6');
  lay(-443, 1842.5, -258, 1846.3, 0.09, 0); lay(-437.2, 1948.2, -258, 1964, 0.09, 0);
  style(PAVE, '#AFABA1'); lay(-402.5, 1846.3, -391, 1948.2, 0.09, 1); lay(-299.2, 1846.3, -287.2, 1948.2, 0.09, 1);
  style(PAVE, '#6A5540'); lay(-391, 1846.3, -387.8, 1948.2, 0.07, 2); lay(-302.3, 1846.3, -299.2, 1948.2, 0.07, 2); lay(-257.8, 1846.3, -252.5, 1962, 0.07, 2); lay(-461, 1866, -453.2, 1946, 0.07, 2);
  style(PAVE, '#8F4A3B'); lay(-452.6, 1868, -443.4, 1934, 0.09, 1);
  style(PAVE, '#6A5540'); lay(-344, 1964, -274, 1984.5, 0.07, 2); lay(-437.2, 1972.5, -386, 1986.5, 0.07, 2);
  // low walls with ornamental grasses
  const tufts = (x, z, y, s) => { style(PLAIN, (x * 7 | 0) % 3 ? '#B59B6B' : '#8E8A52'); for (let i = 0; i < 4; i++) { const a = i * 1.57 + x, d = [Math.cos(a) * s, Math.sin(a) * s]; both([x - d[0] * 0.25, y, z - d[1] * 0.25], [x + d[0] * 0.25, y, z + d[1] * 0.25], [x + d[1] * 0.7, y + s, z - d[0] * 0.7]); } };
  const low = (pts, y, h = 0.5, w = 0.45) => {
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const [ax, az, bx, bz] = pts.slice(i, i + 4), t = y ?? Math.max(gY(ax, az), gY(bx, bz)) + h;
      style(CONC, '#C6C0B2'); beam([ax, t - 0.6, az], [bx, t - 0.6, bz], w, 1.2);
      C.addBox((ax + bx) / 2, (az + bz) / 2, w / 2, Math.hypot(bx - ax, bz - az) / 2, Math.atan2(bx - ax, bz - az), { bottom: t - 1.4, top: t, id: name('low') });
      const n = Math.hypot(bx - ax, bz - az) / 1.7 | 0;
      for (let k = 0; k < n; k++) { const s = (k + 0.5) / n, x = ax + (bx - ax) * s, z = az + (bz - az) * s + 1.1; tufts(x, z, Math.max(gY(x, z), t - 0.5), 0.75 + ((k * 13) % 7) / 14); }
    }
  };
  low([-336.2, 1967.3, -311.1, 1969.2, -289.6, 1971.9]); low([-335.6, 1972.1, -331.5, 1974.6, -301.3, 1977.1]); low([-329, 1979.5, -299.3, 1980.6]);
  low([-434, 1976, -392, 1977.5]); low([-433, 1981, -392, 1982]); low([-386.5, 1965, -366, 1965]); low([-285, 1964.6, -273, 1964.6]);
  for (let z = 1850; z < 1945; z += 6.3) { tufts(-389.4, z, gY(-389.4, z), 0.7); tufts(-300.7, z, gY(-300.7, z), 0.7); tufts(-457 + (z % 5), z, gY(-457, z), 0.9); }
  // terraces at 26 with their retaining walls
  style(CONC, '#CBC4B6', 1); slab(TERRACE, (x, z) => Math.min(gY(x, z), 25.5) - 0.5, 26.15);
  poly(TERRACE, 15, 26.15, true, 'terrace');
  rail([-387.6, 1986.1, -348.2, 1963.4, -329, 1983.2, -305.4, 1984.1, -269.9, 1962.5, -267, 1967.5], 26.15);
  function rail(pts, y, h = 1.1) {
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const [ax, az, bx, bz] = pts.slice(i, i + 4), n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.4)), y0 = typeof y === 'function' ? y(ax, az) : y, y1 = typeof y === 'function' ? y(bx, bz) : y;
      style(PLAIN, '#4A4E52');
      for (const t of [0.35, 0.7, 1]) beam([ax, y0 + h * t, az], [bx, y1 + h * t, bz], t === 1 ? 0.09 : 0.04);
      for (let k = 0; k <= n; k++) post(ax + (bx - ax) * k / n, az + (bz - az) * k / n, y0 + (y1 - y0) * k / n - 0.2, y0 + (y1 - y0) * k / n + h, 0.07);
      wall(ax, az, bx, bz, Math.min(y0, y1) - 0.2, Math.max(y0, y1) + h, 0.2, 'rail');
    }
  }
  // A straight flight from a (bottom: x, z, y) to b (top), w wide, with closed sides down to `foot`.
  function stair(a, b, w, foot, sides = true) {
    const rise = b[2] - a[2], n = Math.ceil(rise / 0.17), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), s = [-dz / l * w / 2, dx / l * w / 2];
    const at = (t, k, y) => [a[0] + dx * t + s[0] * k, y, a[1] + dz * t + s[1] * k], back = [-dx, 0, -dz];
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, y0 = a[2] + rise * t0, y1 = a[2] + rise * t1;
      style(CONC, '#B3AEA2'); quad(at(t0, -1, y0), at(t0, 1, y0), at(t0, 1, y1), at(t0, -1, y1), back);
      style(CONC, '#CFC9BD'); quad(at(t0, -1, y1), at(t0, 1, y1), at(t1, 1, y1), at(t1, -1, y1), UP);
      if (i % 2 === 0) { const e = Math.min(1, t0 + 2 / n), p = [at(t0, -1), at(e, -1), at(e, 1), at(t0, 1)].flatMap((v) => [v[0], v[2]]); poly(p, foot - 1, Math.min(b[2], y0 + 0.34), true, 'st'); }
    }
    style(CONC, '#BDB7AB');
    const f = (t, k) => at(t, k, Math.min(foot, gY(...[0, 2].map((q) => at(t, k, 0)[q]))) - 0.3);
    for (const k of [-1, 1]) quad(f(0, k), f(1, k), at(1, k, b[2]), at(0, k, a[2]), [s[0] * k, 0, s[1] * k]);
    quad(f(1, -1), f(1, 1), at(1, 1, b[2]), at(1, -1, b[2]), [dx, 0, dz]);
    if (sides) for (const k of [-1, 1]) { const p = at(0, k, 0), q = at(1, k, 0); rail([p[0], p[2], (p[0] + q[0]) / 2, (p[2] + q[2]) / 2, q[0], q[2]], (x, z) => a[2] + rise * Math.hypot(x - p[0], z - p[2]) / l + 0.1); }
  }
  stair([-356.8, 1964.6, gY(-356.8, 1964.6)], [-382.5, 1979.4, 26.15], 3, 19.5);
  // the great stair to the plaza level under its four stepped white roofs
  stair([-273.5, 1973.2, 26.15], [-239.9, 1973.2, 36.95], 6.2, 25.5);
  for (const [x0, x1, y] of [[-272, -258.4, 31.1], [-258.4, -250.2, 34], [-250.2, -246, 37.2], [-246, -230.5, 40.7]]) {
    style(PLAIN, '#F1F1EE');
    const n = Math.max(1, Math.round((x1 - x0) / 7)), z0 = 1968.4, z1 = 1976.8;
    for (let i = 0; i < n; i++) {   // peaked membranes, seen from both sides
      const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, t = [(a + b) / 2, y, (z0 + z1) / 2], c = [[a, z0], [b, z0], [b, z1], [a, z1]].map(([x, z]) => [x, y - 1.3, z]), m = [[(a + b) / 2, z0], [b, (z0 + z1) / 2], [(a + b) / 2, z1], [a, (z0 + z1) / 2]].map(([x, z]) => [x, y - 0.85, z]);
      for (let k = 0; k < 4; k++) { both(c[k], m[k], t); both(m[k], c[(k + 1) % 4], t); }
    }
    style(PLAIN, '#DDDEDC');
    for (const x of [x0 + 0.3, x1 - 0.3]) for (const z of [z0 + 0.2, z1 - 0.2]) { const b = Math.max(25.8, 26.15 + (x + 273.5) / 33.6 * 10.8) - 1; post(x, z, b, y - 1.2, 0.2); if (z > 1970) C.addCircle(x, z, 0.12, { bottom: b, top: y - 1.2, walkable: false, id: name('lamp') }); }
  }
  // the lift and stair tower beside it
  style(CONC, '#A7A49C'); slab(rect(-236.4, 1979, -227.6, 1993), 24, 37); poly(rect(-236.4, 1979, -227.6, 1993), 20, 37, true, 'tower');
  style(PLAIN, '#3B434B'); quad([-236.45, 26.1, 1988], [-236.45, 26.1, 1992], [-236.45, 29, 1992], [-236.45, 29, 1988], [-1, 0, 0]);
  for (let y = 29.6; y < 36; y += 2.2) { quad([-236.45, y, 1979.6], [-236.45, y, 1992.4], [-236.45, y + 1.3, 1992.4], [-236.45, y + 1.3, 1979.6], [-1, 0, 0]); quad([-236, y, 1993.05], [-228, y, 1993.05], [-228, y + 1.3, 1993.05], [-236, y + 1.3, 1993.05], [0, 0, 1]); }
  rail([-235.6, 1979.6, -235.6, 1992.4, -228.4, 1992.4], 37);

  // shelters: the white pavilion, star sails on the two walks, peaked tents by the stair
  style(PLAIN, '#F0F0EC'); {
    const pv = (x, z) => 30.7 - (z - 1962) * 0.13, r = [-367, 1962, -360.5, 1967, -367, 1972, -420, 1972, -416, 1962];
    slab(r, 30.1, 30.7, { under: true, yAt: pv }); poly(r, 29.2, 30.6, true, 'pav');
    style(PLAIN, '#D4D5D3'); for (const x of [-414, -403, -392, -381, -370]) for (const z of [1962.8, 1971.3]) { post(x, z, gY(x, z) - 0.3, pv(x, z) - 0.5, 0.3); C.addCircle(x, z, 0.25, { bottom: 18, top: 30, walkable: false, id: name('pp') }); }
  }
  for (const [x, z] of [[-390, 1895], [-383, 1895], [-307, 1895], [-299, 1895]]) {
    const y = gY(x, z), v = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, r = i % 2 ? 2.3 : 4.9; return [x + r * Math.cos(a), y + (i % 4 === 0 ? 5.4 : i % 4 === 2 ? 3.4 : 4.3), z + r * Math.sin(a)]; });
    style(PLAIN, '#F4F4F1'); for (let i = 0; i < 8; i++) both(v[i], v[(i + 1) % 8], [x, y + 4.5, z]);
    style(PLAIN, '#55595D'); for (const i of [0, 2, 4, 6]) post(v[i][0], v[i][2], y - 0.2, v[i][1], 0.14);
  }
  for (const [x, z] of [[-272, 1954], [-266, 1954]]) {
    const y = gY(x, z) + 0.1, c = [[-2.9, -2.9], [2.9, -2.9], [2.9, 2.9], [-2.9, 2.9]].map(([a, b]) => [x + a, y + 2.4, z + b]);
    style(PLAIN, '#F2F2EF'); for (let i = 0; i < 4; i++) both(c[i], c[(i + 1) % 4], [x, y + 3.9, z]);
    style(PLAIN, '#C9CBCB'); for (const p of c) post(p[0], p[2], y - 0.2, y + 2.4, 0.09);
  }
  // the pylon with the place's name
  {
    const x = -330, z = 1957, y = gY(x, z) + 0.05, w = 1.15, h = 3.5;
    for (const s of [-1, 1]) {
      const q = (u0, u1, hx, uv, sk = 0) => { style(hx ? PLAIN : SIGN, hx || '#B9BCC0', hx ? 0 : 3); quad([x + u0 * s, y, z - 0.2 * s], [x + u1 * s, y, z - 0.2 * s], [x + u1 * s, y + h - sk, z - 0.2 * s], [x + u0 * s, y + h, z - 0.2 * s], [0, 0, -s], uv); };
      q(w, w - 0.35, '#E2541E', null); q(w - 0.35, -w, null, [[0.06, -0.8], [0.94, -0.8], [0.94, 0.54], [0.06, 0.74]], 0.5);
      style(PLAIN, s > 0 ? '#E2541E' : '#A6A9AC'); quad([x + w * s, y, z - 0.2], [x + w * s, y, z + 0.2], [x + w * s, y + h - (s < 0 ? 0 : 0), z + 0.2], [x + w * s, y + h, z - 0.2], [s, 0, 0]);
    }
    style(PLAIN, '#D8D9D8'); quad([x - w, y + h - 0.1, z - 0.2], [x + w, y + h - 0.1, z - 0.2], [x + w, y + h - 0.1, z + 0.2], [x - w, y + h - 0.1, z + 0.2], UP);
    C.addBox(x, z, w, 0.25, 0, { bottom: y - 1, top: y + h, walkable: false, id: name('pylon') });
  }
  // dark lamp poles: four square heads in the Backyard, two on the plaza
  const lamp = (x, z, y, h, n) => {
    style(PLAIN, '#3A3E42'); post(x, z, y - 0.3, y + h, 0.2); beam([x - 0.9, y + h - 0.15, z], [x + 0.9, y + h - 0.15, z], 0.1);
    if (n === 4) beam([x - 0.9, y + h - 1.1, z], [x + 0.9, y + h - 1.1, z], 0.1);
    for (const s of [-0.95, 0.95]) for (let i = 0; i < n / 2; i++) {
      const c = [x + s, y + h - i * 0.95, z]; style(PLAIN, '#34383C'); beam([c[0], c[1] - 0.12, z - 0.4], [c[0], c[1] - 0.12, z + 0.4], 0.75, 0.16);
      style(PLAIN, '#FFF1D6', 1.6); quad([c[0] - 0.32, c[1] - 0.21, z - 0.35], [c[0] + 0.32, c[1] - 0.21, z - 0.35], [c[0] + 0.32, c[1] - 0.21, z + 0.35], [c[0] - 0.32, c[1] - 0.21, z + 0.35], DN);
    }
    C.addCircle(x, z, 0.18, { bottom: y - 1, top: y + h, walkable: false, id: name('lamp') });
  };
  for (const [x, z] of [[-430, 1872], [-430, 1913], [-408.6, 1851], [-408.6, 1880], [-408.6, 1924], [-281, 1861], [-281, 1885], [-281, 1909], [-281, 1944], [-386, 1862], [-304, 1862], [-386, 1928], [-304, 1928], [-420, 1956], [-340, 1956]]) lamp(x, z, gY(x, z), 9, 4);
  for (const [x, z] of [[-211, 2012], [-190, 2008], [-176, 2044], [-166, 2072], [-165, 2118], [-163, 2142], [-167, 2162], [-177, 2188]]) lamp(x, z, PLAZA - (z < 2020 ? 0.5 : 0), 7.5, 2);
  for (const z of [2198.6, 2202.1, 2205.6]) { const y = gY(-485, z); style(PLAIN, '#D7DADB'); post(-485, z, y - 0.2, y + 14, 0.16); C.addCircle(-485, z, 0.2, { bottom: y - 1, top: y + 14, walkable: false, id: name('flag') }); }
  if (ctx.due()) await ctx.rest();

  // ------------------------------------------------------------------ the bridge over Northside Drive
  const HW = 2.6;
  function ribbon(path, solid, mural) {
    const n = path.length / 3, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, dx = path[b] - path[a], dz = path[b + 1] - path[a + 1], l = Math.hypot(dx, dz), y = path[i * 3 + 2];
      L.push([path[i * 3] + dz / l * HW, y, path[i * 3 + 1] - dx / l * HW]); R.push([path[i * 3] - dz / l * HW, y, path[i * 3 + 1] + dx / l * HW]);
    }
    let u = 0;
    for (let i = 0; i + 1 < n; i++) {
      const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][2] - L[i][2]);
      style(CONC, '#C9C3B7', 1); quad(L[i], L[i + 1], R[i + 1], R[i], UP);
      const lowY = (p) => (solid ? Math.min(gY(p[0], p[2]) - 0.4, p[1] - 0.8) : p[1] - 1);
      for (const [E, s] of [[L, 1], [R, -1]]) {
        const a = E[i], b = E[i + 1], o = [(L[i][0] - R[i][0]) * s, 0, (L[i][2] - R[i][2]) * s], a0 = [a[0], lowY(a), a[2]], b0 = [b[0], lowY(b), b[2]];
        style(mural && s < 0 ? MURAL : CONC, '#9A9188'); quad(a0, b0, b, a, o, [[u, a0[1]], [u + l, b0[1]], [u + l, b[1]], [u, a[1]]]);
        rail([a[0], a[2], b[0], b[2]], (x, z) => (Math.abs(x - a[0]) + Math.abs(z - a[2]) < 0.01 ? a[1] : b[1]), 1.15);
      }
      if (!solid) { style(CONC, '#A49C92'); const d = (p) => [p[0], p[1] - 1, p[2]]; quad(d(L[i]), d(L[i + 1]), d(R[i + 1]), d(R[i]), DN); }
      const k = Math.ceil(Math.abs(L[i + 1][1] - L[i][1]) / 0.3) || 1;
      for (let j = 0; j < k; j++) { const p = [mix(L[i], L[i + 1], j / k), mix(L[i], L[i + 1], (j + 1) / k), mix(R[i], R[i + 1], (j + 1) / k), mix(R[i], R[i + 1], j / k)], y = (p[0][1] + p[1][1]) / 2; poly(p.flatMap((v) => [v[0], v[2]]), solid ? Math.min(y - 1, gY(p[0][0], p[0][2]) - 1) : y - 1, y, true, 'br'); }
      u += l;
    }
    return [L, R];
  }
  ribbon(BR_W, true, false); ribbon(BR_M, false, false);
  const under = BR_E.slice(0, 18 * 3), tail = BR_E.slice(17 * 3);
  ribbon(under, true, true); ribbon(tail, true, false);
  // the planted inside of the loop
  style(PAVE, '#6A5540', 2); { const c = [-452, 28.6, 1964]; for (let i = 1; i < 17; i++) { const p = (k) => [BR_E[k * 3], BR_E[k * 3 + 2] - 0.3, BR_E[k * 3 + 1]], a = p(i), b = p(i + 1); tri(a, b, c, UP); poly([a[0], a[2], b[0], b[2], c[0], c[2]], 15, (a[1] + b[1] + 2 * c[1]) / 4, true, 'bed'); } tri([BR_E[51], 27.7, BR_E[52]], [BR_E[3], 30, BR_E[4] - 3], c, UP); poly([BR_E[51], BR_E[52], BR_E[3], BR_E[4], c[0], c[2]], 15, 28.7, true, 'bed'); poly([BR_E[51], BR_E[52], BR_E[0], BR_E[1], BR_E[3], BR_E[4]], 15, 28.2, true, 'bed'); }
  // round piers
  for (const [x, z] of [[-536, 1979.6], [-521, 1978.1], [-489, 1976.6], [-471, 1977.4]]) { const y = gY(x, z) - 0.5, r = Array.from({ length: 10 }, (_, k) => [x + 0.9 * Math.cos(k * Math.PI / 5), z + 0.9 * Math.sin(k * Math.PI / 5)]).flat(); style(CONC, '#A9A49B'); slab(r, y, 31.2, { top: false }); C.addCircle(x, z, 0.95, { bottom: y, top: 31, walkable: false, id: name('pier') }); }
  // the tube: grey perforated metal in a diamond pattern, waving in height
  {
    const N = 26, M = 12, on = (x) => { for (let i = 0; i + 5 < BR_M.length; i += 3) if (x <= BR_M[i + 3]) { const t = (x - BR_M[i]) / (BR_M[i + 3] - BR_M[i]); return [1, 2].map((k) => BR_M[i + k] + (BR_M[i + 3 + k] - BR_M[i + k]) * t); } return [1979.2, 31.9]; };
    const pt = (i, j) => { const x = -537 + 56 * i / N, [z, y] = on(x), e = Math.min(1, Math.min(i, N - i) / 3 + 0.35), a = -0.9 + (Math.PI + 1.8) * j / M, h = 4.7 * (0.75 + 0.25 * e) + 0.35 * Math.sin(i * 0.9); return [x, y - 0.9 + (Math.sin(a) + 0.78) / 1.78 * h, z + Math.cos(a) * 3.05]; };
    style(TUBE, '#8E9093');
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], uv = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a * 2.154, b * 1.15]); const c = on(-537 + 56 * (i + 0.5) / N), m = mix(q[0], q[2], 0.5), o = [0, m[1] - c[1] - 1.8, m[2] - c[0]]; quad(...q, o, uv); quad(...q, o.map((v) => -v), uv); }
  }
  if (ctx.due()) await ctx.rest();

  // ------------------------------------------------------------------ parking: the deck north of the plaza and the Silver Deck
  function deck(ring, levels, base, gaps = []) {   // gaps [z0, z1]: no parapet on the east side, where a bridge leaves
    ring = ccw(ring);
    const n = ring.length / 2;
    for (const y of levels) { style(CONC, '#CFCBC2', y === levels[levels.length - 1] ? 2 : 3); slab(ring, y - 0.6, y, { under: true }); }
    style(CONC, '#D2CEC4');
    const T = levels[levels.length - 1], sides = Array.from({ length: n }, (_, i) => { const j = (i + 1) % n; return [ring[i * 2], ring[i * 2 + 1], ring[j * 2], ring[j * 2 + 1]]; });
    const edge = sides.flatMap((e) => {   // the top parapet
      if (!gaps.length || e[0] !== e[2] || e[0] < -230) return [e];
      const z = Math.min(e[1], e[3]), end = Math.max(e[1], e[3]);
      return [z, ...gaps.map((g) => g[1])].map((a, i) => [e[0], a, e[0], gaps[i]?.[0] ?? end]);
    });
    for (const y of levels) for (const [x, z, x1, z1] of y === T ? edge : sides) beam([x, y + 0.35, z], [x1, y + 0.35, z1], 0.22, 1.5);
    style(CONC, '#B5B1A7');
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(ring[j * 2] - ring[i * 2], ring[j * 2 + 1] - ring[i * 2 + 1]), m = Math.max(1, Math.round(l / 9)); for (let k = 0; k < m; k++) { const x = ring[i * 2] + (ring[j * 2] - ring[i * 2]) * k / m, z = ring[i * 2 + 1] + (ring[j * 2 + 1] - ring[i * 2 + 1]) * k / m; post(x, z, base, levels[levels.length - 1], 0.7); } }
    // dark inside, so the floors read against shade
    const c = [0, 1].map((o) => ring.filter((_, i) => (i & 1) === o).reduce((s, v) => s + v, 0) / n), inn = ring.map((v, i) => v + (c[i & 1] - v) * 0.22);
    style(PLAIN, '#3A3B3B'); slab(inn, base, levels[levels.length - 1] - 0.6, { top: false });
    poly(ring, base - 2, levels[levels.length - 1], true, 'deck');
    for (const [x, z, x1, z1] of edge) wall(x, z, x1, z1, T, T + 1.1, 0.3, 'par');
  }
  deck(rect(-251, 1822, -213, 1943), [18, 22.9, 27.8, 32.6, 37.5], 12, [[1841.2, 1846.8], [1882.2, 1887.8], [1912.2, 1917.8]]);
  style(CONC, '#D2CEC4', 1);
  for (const [z, x1] of [[1844, -202.6], [1885, -192.6], [1915, -193.6]]) { const r = rect(-213.2, z - 3, x1, z + 3); slab(r, 36.7, 37.55, { under: true }); poly(r, 36.7, 37.55, true, 'link'); rail([-213, z - 2.9, x1, z - 2.9], 37.55); rail([-213, z + 2.9, x1, z + 2.9], 37.55); }
  style(PLAIN, '#DADAD6'); slab(rect(-232, 1822.5, -214, 1830), 37.4, 43); poly(rect(-232, 1822.5, -214, 1830), 36, 43, false, 'core');
  style(PLAIN, '#3B4A57'); quad([-231, 38, 1830.05], [-215, 38, 1830.05], [-215, 41.5, 1830.05], [-231, 41.5, 1830.05], [0, 0, 1]);
  deck(SILVER, [30.5, 34.4, 38.4, 42.3], 24);
  for (let i = 0; i < 13; i++) {   // rows of solar panels on steel over the whole top deck
    const z = 2098 + i * 7.1, t = (z - 2093) / 96, x0 = -137.6 - t * 22.2, x1 = Math.min(-101, (z < 2104 ? -108 : -102.2) - Math.max(0, z - 2107) * 0.236);
    style(SOLAR, '#27323F'); const q = [[x0, 47.6, z - 2.7], [x1, 47.6, z - 2.7], [x1, 46.7, z + 2.7], [x0, 46.7, z + 2.7]], uv = [[x0, 0], [x1, 0], [x1, 5.4], [x0, 5.4]];
    quad(...q, UP, uv); style(PLAIN, '#B9BCBC'); quad(...q.map((p) => [p[0], p[1] - 0.12, p[2]]), DN);
    beam([x0, 46.8, z], [x1, 46.8, z], 0.25, 0.4);
    for (const s of [0.15, 0.5, 0.85]) post(x0 + (x1 - x0) * s, z, 42.3, 46.7, 0.3);
  }
  group.add(mesh('around', mat));
  ctx.castShadow(group);

  // ------------------------------------------------------------------ trees: kept off the walks and lawns, planted in the strips
  for (const r of [rect(-443, 1842, -391, 1964), rect(-387.8, 1842, -302.3, 1964), rect(-299.2, 1842, -257.8, 1964), rect(-470, 1964, -227, 2004), rect(-461, 1866, -443, 1936),
    rect(-251, 1820, -195, 1945), [-466, 1947, -437, 1947, -437, 1985, -466, 1985], [-563, 1980, -527, 1975, -527, 2016, -563, 2016], [-530, 1973, -470, 1973, -470, 1981, -530, 1981], SILVER,
    WINGS.flatMap((w) => [w[4], w[5]])]) { const a = F(ccw(r)); a.grassOk = r[1] === 1842; ctx.treeless.push(a); }
  const T = (ctx.region.trees ||= []);   // x, z, species, scale: planted exactly there by the trees module
  for (let z = 1852; z < 1947; z += 8.6) T.push(-389.4, z, 0, 0.62, -300.7, z + 2, 0, 0.62);
  for (let z = 1850; z < 1945; z += 10.5) T.push(-255.2, z, 0, 0.5);
  for (let z = 1872; z < 1944; z += 9) T.push(-457, z, 1, 0.6);
  T.push(-326, 1967, 2, 0.8, -316, 1974, 0, 0.5, -300, 1973.5, 2, 0.8, -291, 1978.5, 0, 0.5, -309, 1978.8, 2, 0.7, -428, 1979, 0, 0.55, -412, 1979.4, 2, 0.8, -398, 1979.2, 0, 0.55);
  return group;

  // White letters on black, read in one channel.
  function atlas() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512;
    const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = '88px Georgia, "Times New Roman", serif'; g.fillText('Mercedes-Benz', 256, 72, 500);
    g.font = '54px Georgia, "Times New Roman", serif'; [...'STADIUM'].forEach((c, i) => g.fillText(c, 124 + i * 44, 144));
    g.font = '800 70px "Helvetica Neue", Arial, sans-serif'; g.fillText('BACKYARD', 256, 290, 440);
    g.font = '700 38px "Helvetica Neue", Arial, sans-serif'; for (let i = 0; i < 4; i++) g.fillText(`GATE ${i + 1}`, 64 + i * 128, 366);
    const t = new THREE.CanvasTexture(cv);
    t.format = THREE.RedFormat; t.anisotropy = 4;
    return t;
  }
}

function material(look, tex) {
  const c = (hex) => { const v = look.linV(hex); return `vec3(${[v.x, v.y, v.z].map((a) => a.toFixed(4)).join(', ')})`; };
  return look.litMaterial({
    vertexColors: true,
    uniforms: { uTxt: { value: tex } },
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    // what lies flat on the land or the roof slides a little toward the camera, so it does not flicker from far away
    vertexWorld: 'if (abs(aK.x - 13.0) < 0.5 || abs(aK.x - 10.0) < 0.5) wp.xyz += normalize(uCamPos - wp.xyz) * min(distance(uCamPos, wp.xyz) * 0.0012, 3.0);',
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform sampler2D uTxt;
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridL(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
vec3 skyRefl(vec3 R, vec3 nn) {
  vec3 rf = reflect(R, nn);
  vec3 s = mix(uHorizon, uSkyMid, clamp(rf.y * 1.6 + 0.15, 0.0, 1.0));
  return mix(mix(vec3(0.09, 0.095, 0.1) + uHorizon * 0.18, s, smoothstep(-0.02, 0.22, rf.y)), vec3(luma(s)), 0.2);
}
// What stands behind the film: white steel close to it, concourse floors at 10 m, the halo board and the bowl beyond.
// rgb: by day; a: how much of it glows at night.
vec4 inside(vec3 p, vec3 R, vec3 nn) {
  vec3 tg = normalize(cross(nn, vec3(0.0, 1.0, 0.0)));
  float k = 1.0 / max(-dot(R, nn), 0.12);
  vec3 a = p + R * 3.0 * k, b = p + R * 11.0 * k;
  float ua = dot(a, tg), ub = dot(b, tg), aa = max(fwidth(ua), 0.02) + 0.04, ab = max(fwidth(ub), 0.02) + 0.04;
  vec3 col = mix(${c('#2C3844')}, ${c('#4A5B6C')}, smoothstep(40.0, 92.0, b.y));
  float glow = 0.35 * smoothstep(90.0, 45.0, b.y);
  // the halo board: a cylinder of 52 m radius under the roof
  vec2 o = p.xz - vec2(-326.0, 2128.0), d = R.xz;
  float A = dot(d, d), B = dot(o, d), D = B * B - A * (dot(o, o) - 2704.0);
  if (D > 0.0) {
    float y = p.y + R.y * (-B - sqrt(D)) / A, m = smoothstep(69.5, 70.5, y) * (1.0 - smoothstep(87.5, 88.5, y));
    col = mix(col, ${c('#5A6F8C')}, m); glow = mix(glow, 1.2, m);
  }
  float f = gridL(b.y - 45.5, 7.0, 0.55, max(fwidth(b.y), 0.02)), cl = gridL(ub, 11.0, 0.45, ab);
  float flo = max(f, cl) * step(b.y, 82.0);
  col = mix(col, ${c('#8F979C')}, flo * 0.7); glow = mix(glow, 0.5, flo);
  float t = max(gridL(ua + a.y * 0.7, 22.0, 0.22, aa), gridL(ua - a.y * 0.7, 22.0, 0.22, aa));
  return vec4(mix(col, ${c('#CFD5D9')}, t * 0.4), mix(glow, 0.35, t));
}`,
    fragmentMain: /* glsl */ `
int kind = int(vK.x + 0.5);
float fl = vK.y, u = vK.z, v = vK.w, y = vWorld.y;
float au = max(fwidth(u), 1e-3), av = max(fwidth(v), 1e-3), ay = max(fwidth(y), 1e-3);
vec3 R = normalize(vWorld - uCamPos);
float fres = 0.2 + 0.6 * pow(1.0 - max(-dot(R, n), 0.04), 3.0);
vec3 glow = vec3(0.0);
if (kind == 0) {
  glow = vColor * fl;
} else if (kind == 1) {
  // aluminium: fine joints along the eave, bolder ones down the slope
  float j = gridL(v, 0.6, 0.03, av) * (1.0 - smoothstep(0.05, 0.3, av)) * 0.14 + gridL(u, 9.5, 0.08, au) * 0.32 + gridL(v, 9.5, 0.08, av) * 0.16;
  albedo = vColor * (0.95 + 0.07 * vnoise(vec2(u * 0.12, v * 0.5))) * (1.0 - j);
  if (fl > 0.5) {
    vec2 t = vec2((u - 33.5) / 34.0, 1.0 - (v - 10.5) / 10.6 * 0.3125);
    // sampled everywhere and masked: a lookup inside the mask alone would take a blurred level along its edge
    float in_ = step(0.0, t.x) * step(t.x, 1.0) * step(t.y, 1.0) * step(0.6875, t.y);
    float m = texture(uTxt, t).r * in_, sh = texture(uTxt, t + vec2(-0.006, 0.008)).r * in_;
    albedo = mix(mix(albedo, albedo * 0.45, sh), ${c('#6A7177')}, m);
    albedo = mix(albedo, ${c('#EDEFF0')}, m * uNight); glow = vec3(0.9, 0.95, 1.0) * m;
  }
} else if (kind == 2 || kind == 3) {
  bool w = kind == 2;
  float g = w ? max(gridL(u + 1.0, 11.0, 0.15, au), gridL(v, 5.1, 0.1, av)) : max(gridL(u, 8.6, 0.16, au), gridL(v - 45.0, 4.4, 0.08, av));
  float fine = (w ? gridL(u, 0.69, 0.05, au) : gridL(u, 0.54, 0.04, au)) * (1.0 - smoothstep(0.06, 0.35, au));
  float near = w || fl > 0.5 ? 1.0 : 0.45;
  vec4 q = inside(vWorld, R, n);
  vec3 tint = w ? ${c('#2F5592')} : ${c('#686C70')};
  vec3 gl = mix(mix(tint, q.rgb, w ? 0.4 : 0.5 * near), skyRefl(R, n), fres * (w ? 0.6 : 0.5));
  albedo = mix(mix(gl, w ? ${c('#8FA6C4')} : ${c('#B4BABD')}, fine * 0.4), w ? ${c('#B4C4D8')} : ${c('#C9CED1')}, g * 0.9);
  vec3 cool = ${c('#CFE3F2')}, warm = ${c('#FFDDB0')};
  glow = (w ? mix(warm, cool, 0.45) * (0.1 + 0.75 * q.a) : cool * (0.13 + 0.22 * q.a * near) * (0.8 + 0.4 * vnoise(vWorld.xz * 0.05 + y * 0.06))) * (1.0 - 0.75 * g);
} else if (kind == 4) {
  float j = gridL(y, 0.9, 0.06, ay) * (1.0 - smoothstep(0.08, 0.45, ay)) * 0.25 + gridL(u, 7.0, 0.05, au) * 0.15;
  albedo = vColor * (1.0 - j);
  float s = step(abs(v - 3.2), 1.0) * step(4.0, u) * step(u, 25.0) * step(0.3, fract(u / 2.2));
  albedo = mix(albedo, ${c('#1E2429')}, s * 0.9);
} else if (kind == 5) {
  albedo = vColor * (0.95 + 0.08 * fbm3(vWorld.xz * 0.06)) * (1.0 - 0.3 * thin(abs(v - 1.6), 0.25, av) * step(v, 24.0));
} else if (kind == 6) {
  // film pillows 2.8 m apart in each petal, the dark seams between petals, the ring track on top
  float th = radians(fl), x = fract(u / 2.8), far = 1.0 - smoothstep(0.35, 1.4, au);
  vec2 ac = vec2(cos(th), sin(th));
  n = normalize(n + vec3(ac.x, 0.0, ac.y) * (x - 0.5) * 1.1 * far);
  albedo = vColor * (1.0 - 0.3 * gridL(u, 2.8, 0.14, au)) * (0.86 + 0.14 * cos((x - 0.5) * 4.5) * far);
  albedo = mix(albedo, ${c('#565D63')}, thin(v, 0.35, av));
  float rr = length(vWorld.xz - vec2(-326.0, 2128.0)), ar = max(fwidth(rr), 1e-3);
  albedo = mix(albedo, ${c('#3C4247')}, max(thin(abs(rr - 45.6), 0.8, ar), 0.6 * thin(abs(rr - 49.2), 0.15, ar)));
  glow = ${c('#DDE8F2')} * 0.1;
} else if (kind == 7) {
  // the recessed wall of the base. Plaza side: doors under clear glass. Others: doors, dark panels, then tall glass.
  float h = v, top = fl > 0.5 ? 2.9 : 12.0;
  vec3 gl = mix(${c('#3E4B58')}, skyRefl(R, n), 0.25 + fres * 0.65);
  float g = max(gridL(u, 1.5, 0.05, au), gridL(h, 1.9, 0.05, av));
  vec3 tall = mix(gl, ${c('#AEB5BA')}, g * 0.8);
  float fy = fract((h - 2.9) / 4.4);   // lit rooms behind the glass: brighter under each ceiling, every bay a little different
  vec3 warm = ${c('#FFCB8A')} * (0.1 + 0.34 * smoothstep(0.2, 0.95, fy) * (0.55 + 0.45 * hash2(floor(vec2(u / 6.0, (h - 2.9) / 4.4))))) * (1.0 - gridL(h - 2.9, 4.4, 0.25, av)) * (1.0 - 0.8 * gridL(u, 6.0, 0.16, au)) * (1.0 - g);
  float leaf = max(gridL(u, 1.05, 0.07, au), thin(abs(h - 2.75), 0.12, av));
  float bay = step(0.35, fract(u / 24.0));
  vec3 door = mix(gl * 0.8, ${c('#B9BEC1')}, leaf);
  vec3 pan = ${c('#4A5059')} * (1.0 - 0.18 * max(gridL(u, 3.0, 0.04, au), gridL(h, 1.2, 0.04, av)));
  float strip = step(abs(h - 7.6), 0.85) * step(0.22, fract(u / 1.3)) * step(0.15, fract(u / 13.0));
  if (fl > 0.5) bay = 1.0;
  if (h > top) { albedo = tall; glow = warm * (fl > 0.5 ? 1.0 : 0.6); }
  else if (h < 2.9 && bay > 0.5) { albedo = door; glow = ${c('#FFD3A0')} * mix(0.22, 0.5, smoothstep(0.2, 2.6, h)) * (1.0 - leaf) * (0.75 + 0.25 * hash2(vec2(floor(u / 2.1), 5.0))); }
  else { albedo = mix(pan, gl * 0.9, strip); glow = ${c('#FFE2B8')} * 0.5 * strip * step(0.45, hash2(floor(vec2(u / 2.6, 1.0)))); }
} else if (kind == 8) {
  // concrete; flag 1: a walk with joints, 2: parking with painted bays
  float f = fbm3(vWorld.xz * 0.35 + y * 0.3), aw = max(max(fwidth(vWorld.x), fwidth(vWorld.z)), 1e-3);
  albedo = vColor * (0.9 + 0.17 * f);
  if (n.y > 0.7 && fl > 0.5 && fl < 1.5) albedo *= 1.0 - 0.16 * max(gridL(vWorld.x, 3.0, 0.03, aw), gridL(vWorld.z, 3.0, 0.03, aw));
  if (fl > 2.5) albedo *= 0.4;
  else if (n.y > 0.7 && fl > 1.5) albedo = mix(albedo, vec3(0.8), 0.6 * gridL(vWorld.z, 2.7, 0.06, aw) * step(0.45, abs(fract(vWorld.x / 17.0) - 0.5) * 1.5));
} else if (kind == 9) {
  // perforated triangles: some closed, some see-through
  vec2 q = vec2(u / 2.4 + v / 2.6, u / 2.4 - v / 2.6), cell = floor(q), r = fract(q);
  float half_ = step(r.x, r.y), hh = hash2(cell * 2.0 + half_ * 37.0), e = min(min(min(r.x, 1.0 - r.x), min(r.y, 1.0 - r.y)), abs(r.x - r.y) * 0.7);
  albedo = mix(vColor * mix(0.62, 1.25, hh), ${c('#C5C7D4')}, thin(e, 0.035, max(fwidth(q.x), 0.005)));
  glow = ${c('#E8EDF2')} * 0.12 * step(0.6, hh);
} else if (kind == 10) {
  // letters: 1 painted on the roof, 2 lit white on dark, 3 dark on the pylon
  float m = texture(uTxt, vec2(u, v)).r * (fl > 2.5 ? step(abs(v - 0.485), 0.065) : 1.0);
  albedo = mix(vColor, fl > 2.5 ? ${c('#2A2D31')} : fl > 1.5 ? vec3(0.9) : ${c('#6F7173')}, m);
  glow = fl > 1.5 && fl < 2.5 ? vec3(1.0) * m : vec3(0.0);
} else if (kind == 11) {
  // the painted wall of the loop: turquoise with loose warm shapes
  float a = vnoise(vec2(u * 0.22, v * 0.4)), b = vnoise(vec2(u * 0.5 + 40.0, v * 0.8));
  albedo = mix(${c('#2F8E93')}, ${c('#6CC1BD')}, smoothstep(0.4, 0.6, a));
  albedo = mix(albedo, ${c('#D8743C')}, smoothstep(0.7, 0.74, b)); albedo = mix(albedo, ${c('#20424E')}, smoothstep(0.26, 0.22, b));
} else if (kind == 14) {
  albedo = mix(vColor, skyRefl(R, n), 0.3);
} else if (kind == 12) {
  float g = max(gridL(u, 1.05, 0.03, au), gridL(v, 1.8, 0.03, av));
  albedo = mix(mix(vColor, skyRefl(R, n), 0.12 + 0.3 * fres), vec3(0.45), g * 0.5);
} else {
  // the Backyard's ground: 0 concrete walk, 1 small pavers, 2 planting bed
  float aw = max(max(fwidth(vWorld.x), fwidth(vWorld.z)), 1e-3), s = fl < 0.5 ? 3.0 : 1.2;
  float f = fbm3(vWorld.xz * 0.3);
  albedo = vColor * (0.85 + 0.3 * f);
  if (fl < 1.5) albedo *= 1.0 - 0.15 * max(gridL(vWorld.x, s, 0.03, aw), gridL(vWorld.z, s, 0.03, aw)) * (1.0 - smoothstep(0.05, 0.3, aw));
  else albedo = mix(albedo, ${c('#7C8448')}, smoothstep(0.35, 0.8, vnoise(vWorld.xz * 2.2)) * 0.6);
}
emissive += glow * uNight;
`,
  });
}
