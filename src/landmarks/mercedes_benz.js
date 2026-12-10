// Mercedes-Benz Stadium (2017), downtown Atlanta, 2.1 km south-west of Tech Green. Research: research/mercedes_benz.md.
// A skyline landmark that also reads from the air, so it is a closed, watertight shell with a real inside:
// - outside: a glazed storefront base under a soffit on the OSM ring (w536744534); above it eight 45-degree facade
//   sectors, each one continuous faceted skin split into a big silver "wing" triangle and inverted glass triangles
//   (no layered panels, so nothing can z-fight); the eave rises from 52 m to a 70 m tip in a pinwheel; the "window
//   to the city" is the east-north-east sector, an inverted glass triangle leaning out over the plaza;
// - the roof: dark upper box, near-white roof facets rising to a low dome of eight ETFE petals, drawn retracted
//   onto the fixed roof so the opening is a straight-edged pinwheel octagon at 88 m; two masts;
// - inside: the halo board (a 360-degree video ring hung under the roof), the petal undersides (trusses over pale
//   ETFE) sloping up from the board to the opening, the roof underside with its light ring,
//   the seating bowl (red lower and upper bowls, dark club tier, suite fascias with LED ribbons, the upper tiers
//   left out at the window end), and the field (artificial turf, yard lines, black end zones, goalposts).
// Small detail (seat rows, aisles, mullions, trusses, screen content) is painted in the shader. Sun and sky under
// the roof are masked analytically through the opening, so the bowl is shaded right even outside the shadow map.
// No star, no wordmarks, no team marks, no falcon sculpture. One merged mesh, one material, one draw call.

export const meta = {
  key: 'mercedes_benz',
  name: 'Mercedes-Benz Stadium',
  far: true,   // stands in for src/downtown/stadium.js until downtown is loaded
  osmIds: ['w536744534'],
  anchor: [-326, 2128],
  facts: [
    'Opened 2017; home of the Falcons and Atlanta United',
    'Eight ETFE roof petals open like a camera aperture',
    'Halo board: 58 ft tall, about 1,100 ft around',
    'Hosted Super Bowl LIII and a 2026 World Cup semi-final',
  ],
};

const ID = 'w536744534';
const RING = [-345.9, 2000.2, -284.2, 2002.9, -281.2, 2005.5, -230.0, 2019.1, -192.7, 2062.7, -175.5, 2102.7,
  -182.7, 2154.4, -198.9, 2189.2, -202.7, 2200.2, -250.5, 2234.4, -305.2, 2255.7, -367.0, 2253.9, -419.1, 2237.6,
  -457.0, 2193.9, -457.7, 2189.1, -476.2, 2153.9, -468.1, 2101.0, -448.2, 2055.8, -401.6, 2021.8];
const CX = -326, CZ = 2128;               // roof and field centre
const WIN = 58 * Math.PI / 180;           // window bearing = field axis (the window is behind the east end zone)
const AX = [Math.sin(WIN), -Math.cos(WIN)], PX = [Math.cos(WIN), Math.sin(WIN)];   // field axis, across the field
// Heights above the pad (research: 93 m with the roof closed; eave 52-72 m; window top about 62 m).
const BASE = 12, LOW = 52, TIP = 70, WTOP = 62, BOX = 72;
// Roof aperture: a pinwheel octagon at 88 m (about 90 m across), its corners on an oval 0.8 the size of the halo's, turned 10 degrees;
// the petal dome starts 0.45 of the way in from the box.
const APH = 88, AP = 0.8, PINW = 10 * Math.PI / 180, PF = 0.45;
// Oculus and halo board: an oval about 112 x 98 m (the board is 58 ft tall and about 1,080 ft around).
const OA = 56, OB = 49, HTH = 2.5, HALO0 = 46, HALO1 = 64, UNDER0 = 63;
// Front row of the bowl: a rounded rectangle (superellipse) round the field and its sideline areas.
const BHL = 67, BHW = 42;
const N = 192, S = N / 8;                 // columns round the building; 24 per facade sector
const TW1 = 5, TW2 = 6;                   // pinwheel twist of the roof creases, in columns
// Surface kinds (painted by the shader).
const STORE = 0, SOFFIT = 1, WING = 2, GLASS = 3, DARK = 4, ROOF = 5, PETAL = 6,
  FIELD = 7, SEAT = 8, FASCIA = 9, WALK = 10, HALO = 11, UNDER = 12, POST = 13, PLAZA = 14;

export async function build(ctx) {
  const { THREE, look } = ctx;
  const bld = ctx.world.buildings.find((o) => o.id === ID);
  const ring = bld ? Array.from(bld.ring) : RING;
  const st = ctx.terrain.ringStats(ring);
  const Y0 = st.median, YB = st.min - 1.0;
  const D = (2 * Math.PI) / 8, B0 = WIN - D / 2;
  const colB = (c) => B0 + (c * 2 * Math.PI) / N;

  // Distance from the centre to the ring along compass bearing b (outermost hit).
  function rAt(b) {
    const dx = Math.sin(b), dz = -Math.cos(b), n = ring.length / 2;
    let best = 100;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = ring[i * 2] - CX, az = ring[i * 2 + 1] - CZ, ex = ring[j * 2] - CX - ax, ez = ring[j * 2 + 1] - CZ - az;
      const den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = (ax * ez - az * ex) / den, s = (ax * dz - az * dx) / den;
      if (t > 0 && s >= 0 && s <= 1) best = Math.max(best, t);
    }
    return best;
  }
  const fieldUV = (b) => { const dx = Math.sin(b), dz = -Math.cos(b); return [dx * AX[0] + dz * AX[1], dx * PX[0] + dz * PX[1]]; };
  const rEll = (b, a, c) => { const [du, dv] = fieldUV(b); return 1 / Math.hypot(du / a, dv / c); };
  const rSup = (b) => { const [du, dv] = fieldUV(b); return 1 / Math.pow((du / BHL) ** 4 + (dv / BHW) ** 4, 0.25); };
  const rOut = (b) => rAt(b) - 6;
  // Point at bearing b, `off` metres outside the ring (or at radius off when abs), h above the pad.
  const pt = (b, h, off, abs = false) => { const r = abs ? off : rAt(b) + off; return [CX + Math.sin(b) * r, Y0 + h, CZ - Math.cos(b) * r]; };
  const fw = (fu, fv, y) => [CX + AX[0] * fu + PX[0] * fv, y, CZ + AX[1] * fu + PX[1] * fv];   // field frame -> world
  const out = (b) => [Math.sin(b), 0, -Math.cos(b)];
  const tan = (b) => [Math.cos(b), 0, Math.sin(b)];

  // Field level: 1 m above the highest ground under the bowl floor, so no terrain pokes through the turf
  // (and the depth buffer can tell the two apart from far away).
  let gMax = -1e9;
  for (let i = 0; i < 64; i++) {
    const b = (i / 64) * 2 * Math.PI, r0 = rSup(b) + 4;
    for (let r = 0; r <= r0; r += 4) {
      const x = CX + Math.sin(b) * r, z = CZ - Math.cos(b) * r;
      gMax = Math.max(gMax, ctx.heightAt(x, z), ctx.ground?.visibleAt ? ctx.ground.visibleAt(x, z) : -1e9);
    }
  }
  const hF = Math.max(1.0, gMax + 1.0 - Y0), FY = Y0 + hF;

  // ------------------------------------------------------------------ writer: flat-shaded triangles
  const P = [], NR = [], A = [];
  // hint: orient the triangle to face it (null keeps the winding). nrm: shading normal for a whole planar facet,
  // or three per-vertex normals [na, nb, nc] (smooth shading on twisted strips).
  function tri(a, b, c, hint, kind, flag = 0, nrm = null, u = null) {
    let vn = nrm && Array.isArray(nrm[0]) ? nrm.slice() : null;
    if (vn) nrm = null;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-4) return;
    nx /= l; ny /= l; nz /= l;
    if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { [b, c] = [c, b]; nx = -nx; ny = -ny; nz = -nz; if (vn) [vn[1], vn[2]] = [vn[2], vn[1]]; }
    if (nrm) { const s = Math.sign(nrm[0] * nx + nrm[1] * ny + nrm[2] * nz) || 1; nx = nrm[0] * s; ny = nrm[1] * s; nz = nrm[2] * s; }
    const pts = [a, b, c];
    for (let v = 0; v < 3; v++) {
      const p = pts[v];
      P.push(p[0], p[1], p[2]);
      if (vn) { const m = vn[v], s = Math.sign(m[0] * nx + m[1] * ny + m[2] * nz) || 1; NR.push(m[0] * s, m[1] * s, m[2] * s); } else NR.push(nx, ny, nz);
      A.push(kind, flag, 0, u ? u(p) : Math.atan2(p[0] - CX, CZ - p[2]) * 135);
    }
  }
  const quad = (a, b, c, d, hint, kind, flag) => { tri(a, b, c, hint, kind, flag); tri(a, c, d, hint, kind, flag); };
  const planeN = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], l = Math.hypot(...n);
    return n.map((v) => v / l);
  };
  // A closed band between two rows of N points (column c of each row at the same bearing, or shifted by `shift`).
  // The winding is chosen once for the whole band (by a vote against hint(c)), so folded parts keep it.
  function band(lo, hi, hint, kind, flag = 0, shift = 0, smooth = false) {
    let vote = 0;
    for (let c = 0; c < N; c++) {
      const a = lo[c], b = lo[(c + 1) % N], d = hi[(c + shift) % N], n = planeN(a, b, d), h = hint(c);
      if (Number.isFinite(n[0])) vote += n[0] * h[0] + n[1] * h[1] + n[2] * h[2];
    }
    // smooth: per-vertex normals of the ruled surface (along the row x across to the other row)
    const sn = (row, c, oth) => {
      const p = row[(c + N - 1) % N], q = row[(c + 1) % N], r = row[c], o = oth;
      const ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = o[0] - r[0], by = o[1] - r[1], bz = o[2] - r[2];
      const n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], l = Math.hypot(...n) || 1;
      return n.map((v) => v / l);
    };
    for (let c = 0; c < N; c++) {
      const a = lo[c], b = lo[(c + 1) % N], e = hi[(c + 1 + shift) % N], d = hi[(c + shift) % N];
      const na = smooth ? sn(lo, c, d) : null, nb = smooth ? sn(lo, (c + 1) % N, e) : null;
      const ne = smooth ? sn(hi, (c + 1 + shift) % N, b) : null, nd = smooth ? sn(hi, (c + shift) % N, a) : null;
      if (vote >= 0) { tri(a, b, e, null, kind, flag, smooth ? [na, nb, ne] : null); tri(a, e, d, null, kind, flag, smooth ? [na, ne, nd] : null); }
      else { tri(a, e, b, null, kind, flag, smooth ? [na, ne, nb] : null); tri(a, d, e, null, kind, flag, smooth ? [na, nd, ne] : null); }
    }
  }
  const cols = (f) => Array.from({ length: N }, (_, c) => f(c, colB(c)));
  const inUp = (c) => { const o = out(colB(c)); return [-o[0] * 0.5, 1, -o[2] * 0.5]; };   // into the bowl and up
  const outward = (c) => out(colB(c));
  const inward = (c) => out(colB(c)).map((v) => -v);
  const UP = () => [0, 1, 0], DOWN = () => [0, -1, 0];

  // ------------------------------------------------------------------ base: storefront on the ring inset 2 m, soffit
  {
    const n = ring.length / 2, inr = inset(ring, 2.0), rim = inset(ring, -0.6);
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = inr[i * 2], az = inr[i * 2 + 1], bx = inr[j * 2], bz = inr[j * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az), h = [(bz - az) / len, 0, -(bx - ax) / len];
      const a0 = [ax, YB, az], b0 = [bx, YB, bz], b1 = [bx, Y0 + BASE + 0.3, bz], a1 = [ax, Y0 + BASE + 0.3, az];
      const uf = ((u0) => (p) => u0 + Math.hypot(p[0] - ax, p[2] - az))(u);   // metres along the base, for the columns
      tri(a0, b0, b1, h, STORE, 0, null, uf); tri(a0, b1, a1, h, STORE, 0, null, uf);
      u += len;
      // the soffit reaches 0.6 m past the ring, so the facade above always lands on it
      const y = Y0 + BASE;
      quad([ax, y, az], [bx, y, bz], [rim[j * 2], y, rim[j * 2 + 1]], [rim[i * 2], y, rim[i * 2 + 1]], [0, -1, 0], SOFFIT);
    }
  }

  // ------------------------------------------------------------------ facade: eight faceted sectors (one skin each)
  const eave = (k, s) => (k === 0 ? WTOP : LOW + (TIP - LOW) * s);
  const lean = (k, s) => (k === 0 ? 10 : 2 + 3 * s);
  const bear = (k, s) => B0 + (k + s) * D;
  const BX = cols((c, b) => pt(b, BOX, -10));                                  // set-back upper box edge
  const Tk = [], Bk = [], facT = Array.from({ length: 8 }, () => []);   // facT: each sector's outer-skin triangles (for colliders)
  for (let k = 0; k < 8; k++) {
    const B = [], T = [];
    for (let i = 0; i <= S; i++) { const s = i / S; B.push(pt(bear(k, s), BASE, 0)); T.push(pt(bear(k, s), eave(k, s), lean(k, s))); }
    Bk.push(B); Tk.push(T);
  }
  // The window is one flat inverted triangle: its top edge is a straight line (not the bent ring), pushed out
  // along the window bearing until every point of it is at least 2 m outside the ring, so the glass still leans out.
  {
    const T = Tk[0], o = out(WIN);
    for (let i = 1; i < S; i++) T[i] = T[0].map((v, j) => v + (T[S][j] - v) * i / S);
    let need = 0;
    for (let i = 0; i <= S; i++) need = Math.max(need, rAt(bear(0, i / S)) + 2 - Math.hypot(T[i][0] - CX, T[i][2] - CZ));
    for (const p of T) { p[0] += o[0] * need; p[2] += o[2] * need; }
  }
  for (let k = 0; k < 8; k++) {
    const B = Bk[k], T = Tk[k], m = k === 0 ? S / 2 : S / 4, hint = out(bear(k, 0.5));
    // Each part is one planar-looking facet: a shared shading normal from its three corners.
    const left = planeN(T[0], B[0], B[m]), mid = planeN(B[m], T[0], T[S]), right = planeN(T[S], B[m], B[S]);
    const fix = (n) => (n[0] * hint[0] + n[2] * hint[2] < 0 ? n.map((v) => -v) : n);
    const nl = fix(left), nm = fix(mid), nr = fix(right);
    // mullion coordinate: metres along the sector's chord, so the glazing grid runs straight on each facet
    const tg = tan(bear(k, 0.5)), uf = (p) => (p[0] - CX) * tg[0] + (p[2] - CZ) * tg[2];
    for (let i = 0; i < m; i++) { tri(T[0], B[i], B[i + 1], hint, k === 0 ? WING : GLASS, 0, nl, uf); facT[k].push([T[0], B[i], B[i + 1]]); }
    for (let i = 0; i < S; i++) { tri(B[m], T[i], T[i + 1], hint, GLASS, k === 0 ? 1 : 0, nm, uf); facT[k].push([B[m], T[i], T[i + 1]]); }
    for (let i = m; i < S; i++) { tri(T[S], B[i], B[i + 1], hint, WING, 0, nr, uf); facT[k].push([T[S], B[i], B[i + 1]]); }
    // roof from the eave up to the set-back box, creases twisted TW1 columns (the pinwheel read from the air)
    // (smooth normals along this twisted strip, so its shading does not band from quad to quad)
    const rn = (i, top) => {
      const c = k * S + i + TW1, t0 = T[Math.max(0, i - 1)], t1 = T[Math.min(S, i + 1)], x0 = BX[(c + N - 1) % N], x1 = BX[(c + 1) % N];
      const al = top ? [t1[0] - t0[0], t1[1] - t0[1], t1[2] - t0[2]] : [x1[0] - x0[0], x1[1] - x0[1], x1[2] - x0[2]];
      const ac = [BX[c % N][0] - T[i][0], BX[c % N][1] - T[i][1], BX[c % N][2] - T[i][2]];
      const n = [al[1] * ac[2] - al[2] * ac[1], al[2] * ac[0] - al[0] * ac[2], al[0] * ac[1] - al[1] * ac[0]], l = Math.hypot(...n) || 1;
      return n.map((v) => (v / l) * (n[1] < 0 ? -1 : 1));
    };
    for (let i = 0; i < S; i++) {
      const a = T[i], b = T[i + 1], c = BX[(k * S + i + 1 + TW1) % N], d = BX[(k * S + i + TW1) % N];
      const na = rn(i, true), nb = rn(i + 1, true), nc = rn(i + 1, false), nd = rn(i, false);
      tri(a, b, c, [0, 1, 0], ROOF, k % 2, [na, nb, nc]); tri(a, c, d, [0, 1, 0], ROOF, k % 2, [na, nc, nd]);
      facT[k].push([a, b, c], [a, c, d]);
    }
    // the joint to the next sector: the wedge between the two facade edges and the step between the two roofs
    const kn = (k + 1) % 8, b = bear(k, 1), base = B[S], tp = T[S], tn = Tk[kn][0], x = BX[(kn * S + TW1) % N];
    const hm = (BASE + Math.min(eave(k, 1), eave(kn, 0))) / 2;
    const oK = lean(k, 1) * (hm - BASE) / (eave(k, 1) - BASE), oN = lean(kn, 0) * (hm - BASE) / (eave(kn, 0) - BASE);
    const t = tan(b), nt = t.map((v) => -v);
    tri(base, tp, tn, oK > oN ? t : nt, DARK);
    tri(tp, tn, x, eave(k, 1) > eave(kn, 0) ? t : nt, DARK);
    facT[k].push([base, tp, tn], [tp, tn, x]);
  }

  // ------------------------------------------------------------------ roof top: box, petal dome, aperture, masts
  // The fixed roof rises from the set-back box (72 m) to a low dome of eight petals around the open aperture at
  // 88 m (the closed crown is about 93 m). The petals are drawn retracted onto the fixed roof's trusses, so the
  // opening is a straight-edged pinwheel octagon, smaller than the halo board hanging below it.
  const Ein = (h) => cols((c, b) => pt(b, h, rEll(b, OA, OB), true));
  const Eout = (h) => cols((c, b) => pt(b, h, rEll(b, OA + HTH, OB + HTH), true));
  const lerp3 = (p, q, f) => p.map((v, j) => v + (q[j] - v) * f);
  const Q = Array.from({ length: 8 }, (_, k) => { const b = colB(k * S) + PINW; return pt(b, APH, rEll(b, OA * AP, OB * AP), true); });
  const RM = cols((c) => lerp3(Q[Math.floor(c / S)], Q[(Math.floor(c / S) + 1) % 8], (c % S) / S));   // aperture edge
  const RL = RM.map((p) => [p[0], p[1] - 2.5, p[2]]);                                                    // its lower lip
  // where the petals start: part-way along the straight roof lines, lifted 2 m so the petal dome reads raised
  const PM = RM.map((q, j) => { const p = lerp3(BX[(j - TW2 + N) % N], q, PF); p[1] += 2; return p; });
  const roofT0 = P.length;
  band(BX, PM, UP, ROOF, 0, TW2, true);
  band(PM, RM, UP, PETAL, 0);
  const roofT1 = P.length;
  band(RL, RM, inward, PETAL, 1);           // the petals' leading-edge truss round the opening
  {
    // two masts at the ends of the field axis, standing in the roof
    for (const sg of [1, -1]) {
      const [mx, , mz] = fw(sg * 64, 0, 0), y0 = Y0 + 70, y1 = Y0 + 100, w = 0.45;
      const c = [[mx - w, mz - w], [mx + w, mz - w], [mx + w, mz + w], [mx - w, mz + w]];
      for (let i = 0; i < 4; i++) {
        const p = c[i], q = c[(i + 1) % 4];
        quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [(p[0] + q[0]) / 2 - mx, 0, (p[1] + q[1]) / 2 - mz], DARK);
      }
      quad([c[0][0], y1, c[0][1]], [c[1][0], y1, c[1][1]], [c[2][0], y1, c[2][1]], [c[3][0], y1, c[3][1]], [0, 1, 0], DARK);
    }
  }

  // ------------------------------------------------------------------ the halo board and the roof underside
  const H0i = Ein(HALO0), H1i = Ein(HALO1), H0o = Eout(HALO0), H1o = Eout(UNDER0);
  band(H1i, RL, inward, UNDER, 1);          // the petal undersides: trusses and pale ETFE sloping up to the opening
  band(H0i, H1i, inward, HALO);             // the screen, facing the field
  band(H0i, H0o, DOWN, DARK, 1);            // underside of the board
  band(H0o, H1o, outward, DARK, 1);         // back of the board

  // ------------------------------------------------------------------ the seating bowl
  // Profile (t from the front row to 6 m inside the ring, h above the pad). At the window end the club and upper
  // tiers are left out: those rings fold down onto a concourse at 14 m, and the back wall becomes the glass.
  const PROF = [[0, hF], [0, hF + 1.5], [0.40, 14], [0.43, 14], [0.43, 22], [0.55, 28], [0.55, 33], [0.58, 33], [0.92, 52], [0.92, 62]];
  const WPROF = [[0, hF], [0, hF + 1.5], [0.40, 14], [0.43, 14], [0.53, 14], [0.63, 14], [0.73, 14], [0.83, 14], [0.92, 14], [0.92, 62]];
  const winW = (b) => { let d = Math.abs(((b - WIN) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * 180 / Math.PI; return Math.min(1, Math.max(0, (19 - d) / 3)); };
  const bowlPt = (b, t, h) => { const ri = rSup(b), r = ri + (rOut(b) - ri) * t; return [CX + Math.sin(b) * r, Y0 + h, CZ - Math.cos(b) * r]; };
  const rows = PROF.map((p, j) => cols((c, b) => {
    const w = winW(b), q = WPROF[j];
    return bowlPt(b, p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w);
  }));
  const STRIPS = [[FASCIA, 0], [SEAT, 0], [WALK, 0], [FASCIA, 1], [SEAT, 1], [FASCIA, 1], [WALK, 0], [SEAT, 2], [FASCIA, 2]];
  STRIPS.forEach(([kind, flag], j) => band(rows[j], rows[j + 1], inUp, kind, flag));
  band(H1o, rows[9], DOWN, UNDER, 0);       // roof underside from the board out to the top of the bowl
  // the floor: one fan from the centre spot to the foot of the field wall
  {
    const c0 = [CX, FY, CZ], r0 = rows[0];
    for (let c = 0; c < N; c++) tri(c0, r0[c], r0[(c + 1) % N], [0, 1, 0], FIELD);
  }
  // goalposts (NFL): single gooseneck post 6 ft behind the end line, 18 ft 6 in crossbar at 10 ft, 35 ft uprights
  function box(cu, cv, y0, y1, hu, hv, kind) {
    const c = [fw(cu - hu, cv - hv, 0), fw(cu + hu, cv - hv, 0), fw(cu + hu, cv + hv, 0), fw(cu - hu, cv + hv, 0)];
    const m = fw(cu, cv, 0);
    for (let i = 0; i < 4; i++) {
      const p = c[i], q = c[(i + 1) % 4];
      quad([p[0], y0, p[2]], [q[0], y0, q[2]], [q[0], y1, q[2]], [p[0], y1, p[2]], [(p[0] + q[0]) / 2 - m[0], 0, (p[2] + q[2]) / 2 - m[2]], kind);
    }
    quad([c[0][0], y1, c[0][2]], [c[1][0], y1, c[1][2]], [c[2][0], y1, c[2][2]], [c[3][0], y1, c[3][2]], [0, 1, 0], kind);
  }
  for (const sg of [1, -1]) {
    const gl = 54.86, bk = gl + 1.83, xb = FY + 3.05;
    box(sg * bk, 0, FY - 0.05, xb + 0.2, 0.17, 0.17, POST);                     // post, foot set into the turf
    box(sg * (gl + bk) / 2, 0, xb - 0.12, xb + 0.12, (bk - gl) / 2 + 0.12, 0.12, POST);   // gooseneck arm
    box(sg * gl, 0, xb - 0.12, xb + 0.12, 0.12, 2.82 + 0.1, POST);             // crossbar
    for (const v of [2.82, -2.82]) box(sg * gl, v, xb - 0.12, xb + 10.67, 0.08, 0.08, POST);   // uprights
  }

  // ------------------------------------------------------------------ the plaza apron round the base
  // Concrete paving 15 cm above the visible ground, draped on a 5 m grid so it never dips under the terrain, with a
  // kerb skirt into the ground at its outer edge. Widest in front of the window (the east plaza over the rail
  // deck), wide on the Backyard side (north), narrow on the south where the street climbs.
  // The ground you see is the 5 m terrain, the 20 m outer grid, or the skirts between them (their tops follow the
  // 20 m grid), so the paving clears the highest of the three. h20 repeats the outer mesh's triangle split.
  const T = ctx.terrain, D4 = T.dx * 4, NX4 = (T.nx - 1) / 4, NZ4 = (T.nz - 1) / 4;
  const v4 = (i, j) => T.H[j * 4 * T.nx + i * 4];
  const h20 = (x, z) => {
    if (!T.H) return -1e9;
    const fx = Math.min(Math.max((x - T.x0) / D4, 0), NX4 - 1.0001), fz = Math.min(Math.max((z - T.z0) / D4, 0), NZ4 - 1.0001);
    const i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, a = v4(i, j), b = v4(i + 1, j), c = v4(i, j + 1), d = v4(i + 1, j + 1);
    return u + w <= 1 ? a + (b - a) * u + (c - a) * w : d + (c - d) * (1 - u) + (b - d) * (1 - w);
  };
  const vis = (x, z) => (ctx.ground?.visibleAt ? ctx.ground.visibleAt(x, z) : ctx.heightAt(x, z));
  const groundY = (x, z) => Math.max(ctx.heightAt(x, z), vis(x, z), h20(x, z));
  const groundLo = (x, z) => Math.min(ctx.heightAt(x, z), vis(x, z));
  const apronW = (b) => 10 + 30 * Math.max(0, Math.cos(b - WIN)) ** 2 + 10 * Math.max(0, Math.cos(b)) ** 2;
  const apronOut = [];
  {
    const n = ring.length / 2, inner = inset(ring, 2.5), ROWS = 8;
    // per-vertex outward widths, applied with the same bisector offset as inset()
    const outer = [];
    for (let i = 0; i < n; i++) {
      const w = apronW(Math.atan2(ring[i * 2] - CX, CZ - ring[i * 2 + 1])), o = inset(ring, -w);
      outer.push(o[i * 2], o[i * 2 + 1]);
    }
    apronOut.push(...outer);
    const at = (i, f) => {   // f = -1 inner (under the storefront), 0 the ring, 1 the outer edge
      const x = f < 0 ? ring[i * 2] + (inner[i * 2] - ring[i * 2]) * -f : ring[i * 2] + (outer[i * 2] - ring[i * 2]) * f;
      const z = f < 0 ? ring[i * 2 + 1] + (inner[i * 2 + 1] - ring[i * 2 + 1]) * -f : ring[i * 2 + 1] + (outer[i * 2 + 1] - ring[i * 2 + 1]) * f;
      return [x, z];
    };
    const fr = [-1, ...Array.from({ length: ROWS + 1 }, (_, k) => k / ROWS)];
    // One closed grid round the whole building: columns along the ring (<= 4 m apart), rows out from it. Columns at
    // ring vertices are shared by both edges, so raising a point below can never open a crack.
    const G = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, len = Math.hypot(ring[j * 2] - ring[i * 2], ring[j * 2 + 1] - ring[i * 2 + 1]);
      const segs = Math.max(1, Math.ceil(len / 4));
      for (let s = 0; s < segs; s++) {
        const t = s / segs;
        G.push(fr.map((f) => { const a = at(i, f), b = at(j, f), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, groundY(x, z) + 0.15, z]; }));
      }
    }
    const M = G.length, K = fr.length;
    // The paving is flat between its points; where the ground crests between them (a convex crease) lift the
    // cell until it clears the ground by 10 cm at its centre and edge midpoints.
    for (let pass = 0; pass < 3; pass++) {
      for (let s = 0; s < M; s++) for (let k = 0; k + 1 < K; k++) {
        const c = [G[s][k], G[(s + 1) % M][k], G[(s + 1) % M][k + 1], G[s][k + 1]];
        let need = 0;
        for (const [wa, wb, wc, wd] of [[0.25, 0.25, 0.25, 0.25], [0.5, 0.5, 0, 0], [0, 0.5, 0.5, 0], [0, 0, 0.5, 0.5], [0.5, 0, 0, 0.5]]) {
          const x = c[0][0] * wa + c[1][0] * wb + c[2][0] * wc + c[3][0] * wd, z = c[0][2] * wa + c[1][2] * wb + c[2][2] * wc + c[3][2] * wd;
          const y = c[0][1] * wa + c[1][1] * wb + c[2][1] * wc + c[3][1] * wd;
          need = Math.max(need, groundY(x, z) + 0.1 - y);
        }
        if (need > 0) for (const p of c) p[1] += need;
      }
    }
    for (let s = 0; s < M; s++) {
      const s1 = (s + 1) % M;
      for (let k = 0; k + 1 < K; k++) quad(G[s][k], G[s1][k], G[s1][k + 1], G[s][k + 1], [0, 1, 0], PLAZA);
      // kerb: the outer edge down into the ground
      const p = G[s][K - 1], q = G[s1][K - 1];
      const h = [(q[2] - p[2]), 0, -(q[0] - p[0])];
      quad(p, q, [q[0], groundLo(q[0], q[2]) - 0.6, q[2]], [p[0], groundLo(p[0], p[2]) - 0.6, p[2]], h, PLAZA, 1);
    }
  }

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(NR, 3));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(A, 4));
  geo.computeBoundingSphere();
  // the eight petal seams (from where the dome starts to the aperture corners), for the shader
  // (and under them, from the halo board's top up to the aperture corners)
  const seams = [PM, RM, H1i].map((R) => Array.from({ length: 8 }, (_, k) => [R[k * S][0], R[k * S][2]]).flat());
  const mesh = new THREE.Mesh(geo, material(look, Y0, FY, seams));
  mesh.matrixAutoUpdate = false;
  mesh.name = 'mercedes_benz:body';
  const group = new THREE.Group();
  group.name = 'landmark:mercedes_benz';
  group.add(mesh);
  ctx.castShadow(group);

  // ------------------------------------------------------------------ collision: a hollow bowl you can fly into
  const F = (a) => new Float32Array(a);
  const C = ctx.collide;
  const CC = 2;                               // every 2nd column is plenty for colliders
  const loop = (f, c0 = 0, c1 = N) => { const o = []; for (let c = c0; c <= c1; c += CC) { const p = f(colB(c % N)); o.push(p[0], p[2]); } return o; };
  const fullRing = (f) => { const o = loop(f, 0, N - CC); return F(o); };
  const atT = (t) => (b) => bowlPt(b, t, 0);
  const ell = (a, c) => (b) => pt(b, 0, rEll(b, a, c), true);
  // outer wall band (facade, concourses) and the roof ring above it
  C.addPolygon(F(ring), { holes: [fullRing(atT(0.92))], top: Y0 + LOW, bottom: YB, id: 'mercedes_benz:shell' });
  // The leaning facade and the sloped roof strip above it, cut from the outer skin's own triangles: per sector,
  // sixth-of-a-sector pieces in layers (6 m up to the lowest eave, then 4 m up to the box), each reaching out to
  // the furthest the skin gets within the layer. Below the eave they run back into the shell, above it in to the
  // top of the bowl, where the roof rings take over.
  function reach(k, b, h) {   // outermost radius of the skin at height h along bearing b (0 where there is none)
    const dx = Math.sin(b), dz = -Math.cos(b);
    let best = 0;
    for (const kk of [k + 7, k, k + 1]) for (const [p, q, r] of facT[kk % 8]) {
      if ((p[1] < h && q[1] < h && r[1] < h) || (p[1] > h && q[1] > h && r[1] > h)) continue;   // most of them
      const cut = [];
      for (const [u, v] of [[p, q], [q, r], [r, p]]) {
        if (u[1] === v[1] || (u[1] - h) * (v[1] - h) > 0) continue;
        const t = (h - u[1]) / (v[1] - u[1]);
        cut.push([u[0] + (v[0] - u[0]) * t - CX, u[2] + (v[2] - u[2]) * t - CZ]);
      }
      if (cut.length < 2) continue;
      const [e0, e1] = cut, ex = e1[0] - e0[0], ez = e1[1] - e0[1], den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = (e0[0] * ez - e0[1] * ex) / den, sg = (e0[0] * dz - e0[1] * dx) / den;
      if (t > 0 && sg >= -1e-6 && sg <= 1 + 1e-6) best = Math.max(best, t);
    }
    return best;
  }
  const LAY = [12, 18, 24, 30, 36, 42, 47, 52, 56, 60, 64, 68, 72];
  for (let k = 0; k < 8; k++) for (let q = 0; q < 6; q++) {
    const s0 = q / 6, s1 = (q + 1) / 6;
    for (let li = 0; li + 1 < LAY.length; li++) {
      const h0 = LAY[li], h1 = LAY[li + 1], o = [], inn = [];
      let any = false;
      for (let i = 0; i <= 3; i++) {
        const b = bear(k, s0 + (s1 - s0) * i / 3);
        let r = 0;
        for (const h of [h0 + 0.01, (h0 + h1) / 2, h1 - 0.01]) r = Math.max(r, reach(k, b, Y0 + h));
        for (let kk = 0; kk < 8; kk++) for (const s of [0, 1]) { const e = eave(kk, s); if (e > h0 && e < h1) r = Math.max(r, reach(k, b, Y0 + e - 0.01)); }
        if (r > 0) any = true;
        const p = pt(b, 0, Math.max(r, rAt(b) - 1), true), w = h1 <= LOW ? pt(b, 0, -2) : bowlPt(b, 0.92, 0);
        o.push(p[0], p[2]); inn.push(w[0], w[2]);
      }
      if (!any) continue;
      for (let i = inn.length - 2; i >= 0; i -= 2) o.push(inn[i], inn[i + 1]);
      C.addPolygon(F(o), { top: Y0 + h1, bottom: Y0 + h0, id: `mercedes_benz:skin${k}_${q}_${li}` });
    }
  }
  // The roof: rings stepping out from the aperture to the back of the bowl. Over the petal undersides they follow
  // the underside's own columns (24 rings, so each ring's bottom is the underside height at its outer edge, at most
  // 0.9 m low); beyond the halo they are ovals out to the bowl's back wall, bottomed on the ceiling (62 m). A ring's
  // top is the visible roof over it (the mean over both its edges).
  function surfY(x, z, i0, i1, pick) {
    let y = null;
    for (let i = i0; i < i1; i += 9) {
      const ax = P[i], az = P[i + 2], bx = P[i + 3], bz = P[i + 5], cx = P[i + 6], cz = P[i + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (l1 < -1e-6 || l2 < -1e-6 || l1 + l2 > 1 + 1e-6) continue;
      const v = l1 * P[i + 1] + l2 * P[i + 4] + (1 - l1 - l2) * P[i + 7];
      y = y === null ? v : pick(y, v);
    }
    return y;
  }
  const sc = (s) => (b) => (s <= 1.6 ? ell(OA * s, OB * s)(b) : lerp3(ell(OA * 1.6, OB * 1.6)(b), atT(0.92)(b), (s - 1.6) / 0.4));
  const NG = 24, rings = [], bots = [];
  for (let i = NG; i >= 0; i--) {
    const o = [];
    for (let c = 0; c < N; c += CC) { const p = lerp3(H1i[c], RL[c], i / NG); o.push(p[0], p[2]); }
    rings.push(F(o)); bots.push(Y0 + HALO1 + (RL[0][1] - Y0 - HALO1) * i / NG);
  }
  for (const sv of [1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0]) { rings.push(fullRing(sc(sv))); bots.push(Y0 + 62); }
  for (let i = 1; i < rings.length; i++) {
    let sum = 0, cnt = 0;
    for (const r of [rings[i], rings[i - 1]]) for (let j = 0; j < r.length; j += 2) { const y = surfY(r[j], r[j + 1], roofT0, roofT1, Math.max); if (y !== null) { sum += y; cnt++; } }
    C.addPolygon(rings[i], { holes: [rings[i - 1]], top: sum / cnt, bottom: bots[i], id: 'mercedes_benz:roof' + i });
  }
  C.addPolygon(fullRing(ell(OA + HTH, OB + HTH)), { holes: [fullRing(ell(OA, OB))], top: Y0 + HALO1, bottom: Y0 + HALO0, id: 'mercedes_benz:halo' });
  // field and lower bowl (stepped bands, full circle)
  C.addPolygon(fullRing(atT(0)), { top: FY, bottom: FY - 1.5, id: 'mercedes_benz:field' });
  const hAt = (t) => { for (let j = 0; j + 1 < PROF.length; j++) { const [t0, h0] = PROF[j], [t1, h1] = PROF[j + 1]; if (t <= t1 && t1 > t0) return h0 + (h1 - h0) * Math.max(0, (t - t0) / (t1 - t0)); } return 62; };
  const bandC = (t0, t1, top, id, c0 = 0, c1 = N) => {
    if (c1 - c0 >= N) { C.addPolygon(fullRing(atT(t1)), { holes: [fullRing(atT(t0))], top, bottom: YB, id }); return; }
    const o = loop(atT(t1), c0, c1), i = loop(atT(t0), c0, c1);
    for (let k = i.length - 2; k >= 0; k -= 2) o.push(i[k], i[k + 1]);
    C.addPolygon(F(o), { top, bottom: YB, id });
  };
  for (let i = 0; i < 5; i++) { const t0 = i * 0.08, t1 = t0 + 0.08; bandC(t0, t1, Y0 + hAt((t0 + t1) / 2 + 0.02), 'mercedes_benz:lower' + i); }
  bandC(0.40, 0.43, Y0 + 14, 'mercedes_benz:walk');
  // club and upper tiers, a C round everything but the window end, which gets a concourse floor at 14 m
  const WC0 = S - 2, WC1 = N + 2;             // columns outside the window (window centre is column S / 2)
  const tiers = [[0.43, 0.49], [0.49, 0.55], [0.55, 0.58], [0.58, 0.65], [0.65, 0.72], [0.72, 0.79], [0.79, 0.86], [0.86, 0.92]];
  tiers.forEach(([t0, t1], i) => bandC(t0, t1, Y0 + hAt(Math.min(t1, (t0 + t1) / 2 + 0.02)), 'mercedes_benz:tier' + i, WC0, WC1));
  bandC(0.43, 0.92, Y0 + 14, 'mercedes_benz:concourse', 2, S - 2);

  ctx.treeless.push(F(apronOut));
  // The Home Depot Backyard (old Georgia Dome site): an open event lawn, no groves
  for (const id of ['w25312496', 'w800491486', 'w800491487']) { const a = ctx.world.areas.find((o) => o.id === id); if (a) ctx.treeless.push(a.ring); }
  return group;
}

// Ring moved inward by d (bisector offset; negative d moves it out). Outer rings have positive signed area.
function inset(r, d) {
  const n = r.length / 2, o = [];
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, q = (i + 1) % n;
    const e1x = r[i * 2] - r[p * 2], e1z = r[i * 2 + 1] - r[p * 2 + 1], e2x = r[q * 2] - r[i * 2], e2z = r[q * 2 + 1] - r[i * 2 + 1];
    const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1;
    const n1x = -e1z / l1, n1z = e1x / l1, n2x = -e2z / l2, n2z = e2x / l2, k = d / (1 + n1x * n2x + n1z * n2z);
    o.push(r[i * 2] + (n1x + n2x) * k, r[i * 2 + 1] + (n1z + n2z) * k);
  }
  return o;
}

function material(look, y0, fy, seams) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    uniforms: {
      uY0: { value: y0 }, uFY: { value: fy }, uC: { value: [CX, CZ] }, uAx: { value: AX }, uPx: { value: PX },
      uOc: { value: [OA, OB] }, uWin: { value: WIN }, uAp: { value: AP }, uApH: { value: APH },
      uSA: { value: seams[0] }, uSB: { value: seams[1] }, uSC: { value: seams[2] },
      uStoreG: u('#4F6170'), uCol: u('#9EA4A9'), uWing: u('#B8BEC4'), uGl: u('#8FA3B3'), uGrid: u('#E4E7EA'),
      uDark: u('#6C737B'), uRoof: u('#CACED1'), uPet: u('#E8EBEC'), uSeam: u('#BFC5C9'), uRail: u('#4A5056'),
      uInt: u('#7590A6'), uCool: u('#CFE3F2'), uWarm: u('#FFD9A0'), uHalo: u('#F4F1EA'), uHalo2: u('#E0533A'),
      uTurf: u('#3F8F3A'), uTurf2: u('#378232'), uEnd: u('#1E2023'), uLine: u('#F2F2EE'), uSeat: u('#A51E2A'),
      uClub: u('#2E3136'), uAisle: u('#6E6E6C'), uWall: u('#1C2330'), uSuite: u('#262A31'), uBack: u('#33373D'),
      uWalk: u('#8C8B86'), uUnder: u('#3C4148'), uTruss: u('#80868D'), uBlack: u('#17191C'), uPost: u('#F2C230'),
      uCity: u('#4B5A6A'), uPave: u('#C8C2B4'), uTr2: u('#8A9096'),
    },
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    // The plaza and the turf lie close over the ground: from far away slide them toward the camera along the view
    // ray (same place on screen, a depth margin that grows with distance: 1.2 m at 1 km, 3 m cap).
    vertexWorld: 'if (aK.x > 13.5 || abs(aK.x - 7.0) < 0.5) wp.xyz += normalize(uCamPos - wp.xyz) * min(distance(uCamPos, wp.xyz) * 0.0012, 3.0);',
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform float uY0, uFY, uWin, uAp, uApH; uniform vec2 uC, uAx, uPx, uOc, uSA[8], uSB[8], uSC[8];
// distance in plan from p to the nearest of the eight segments a[i]-b[i]
float segD(vec2 p, vec2 a[8], vec2 b[8]) {
  float d = 1e3;
  for (int i = 0; i < 8; i++) { vec2 pa = p - a[i], ba = b[i] - a[i]; d = min(d, length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0))); }
  return d;
}
uniform vec3 uStoreG, uCol, uWing, uGl, uGrid, uDark, uRoof, uPet, uSeam, uRail, uInt, uCool, uWarm, uHalo, uHalo2;
uniform vec3 uTurf, uTurf2, uEnd, uLine, uSeat, uClub, uAisle, uWall, uSuite, uBack, uWalk, uUnder, uTruss, uBlack, uPost, uCity, uPave, uTr2;
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridL(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
vec3 skyRefl(vec3 R, vec3 nn) {
  vec3 rf = reflect(R, nn);
  vec3 s = mix(uHorizon, uSkyMid, clamp(rf.y * 1.6 + 0.15, 0.0, 1.0));
  s = mix(vec3(0.09, 0.095, 0.1) + uHorizon * 0.18, s, smoothstep(-0.02, 0.22, rf.y));
  return mix(s, vec3(luma(s)), 0.35);
}
// The halo board's soft video: a slow gradient of cool white and red-orange, no content.
vec3 halo(float a) { return mix(uHalo, uHalo2, 0.5 + 0.5 * cos(a * 2.0 + uTime * 0.4)); }
// Where (x, z) sits in the oculus: 1 on the edge of the opening, < 1 inside it.
float ocu(vec2 xz) { vec2 q = xz - uC; return length(vec2(dot(q, uAx), dot(q, uPx)) / uOc); }`,
    fragmentMain: /* glsl */ `
int kind = int(vK.x + 0.5);
float fl = vK.y;
float u = vK.w, y = vWorld.y, h = y - uY0;
float au = max(fwidth(u), 1e-3), av = max(fwidth(y), 1e-3);
vec3 R = normalize(vWorld - uCamPos);
float fres = 0.2 + 0.6 * pow(1.0 - max(-dot(R, n), 0.04), 3.0);
vec2 d = vWorld.xz - uC;
float rr = length(d), ang = atan(d.x, -d.y);
float fu = dot(d, uAx), fv = dot(d, uPx);
float deg = ang * 57.29578;
float dw = abs(mod(ang - uWin + 3.14159265, 6.2831853) - 3.14159265) * 57.29578;   // degrees from the window
float win = clamp((19.0 - dw) / 3.0, 0.0, 1.0);
float aa = max(fwidth(ang * rr), 0.02);
vec3 glow = vec3(0.0), lit = vec3(0.0);   // glow: night only; lit: screens and lamps, day and night
if (kind == 0) {
  // storefront: glass between grey columns about 9.5 m apart, a transom at 5 m
  float col = gridL(u, 9.5, 0.45, au), tr = thin(abs(h - 5.0), 0.15, av);
  vec3 g = mix(uStoreG, skyRefl(R, n) * 0.7, fres * 0.7);
  float m = max(col, tr * 0.8);
  albedo = mix(g, uCol, m);
  glow = uWarm * (0.18 + 0.1 * vnoise(vec2(u * 0.11, 0.0))) * (1.0 - m) * (1.0 - tr);
} else if (kind == 1) {
  albedo = uCol;
} else if (kind == 2) {
  // silver wing: faint horizontal panel joints, fading out with distance
  float j = gridL(y, 1.6, 0.04, av) * (1.0 - smoothstep(0.05, 0.4, av));
  albedo = uWing * (0.96 + 0.06 * vnoise(vWorld.xz * 0.05 + y * 0.02)) * (1.0 - 0.12 * j);
} else if (kind == 3) {
  bool w = fl > 0.5;
  float pu = w ? 15.5 : 5.0, pv = w ? 6.5 : 4.5;
  float g = max(gridL(u, pu, w ? 0.35 : 0.18, au), gridL(h, pv, w ? 0.3 : 0.15, av));
  g *= 1.0 - smoothstep(0.3, 1.5, max(au, av) / (w ? 1.0 : 0.5)) * 0.6;
  vec3 tint = w ? uInt : uGl;
  vec3 gl = mix(tint, skyRefl(R, n) * (w ? 0.85 : 1.0), fres * (w ? 0.8 : 0.55));
  albedo = mix(gl, uGrid, g);
  if (w) {
    // seen through the window: the bowl lights, and the halo board as a band about 46-64 m up
    float band = smoothstep(44.0, 47.0, h) * (1.0 - smoothstep(62.0, 65.0, h));
    glow = (uWarm * (0.3 + 0.15 * smoothstep(20.0, 0.0, h)) * (1.0 - band) + halo(u * 0.02) * band * 0.9) * (1.0 - g);
  } else {
    glow = uCool * 0.16 * (1.0 - g) * (0.8 + 0.4 * vnoise(vWorld.xz * 0.03 + h * 0.05));
  }
} else if (kind == 4) {
  albedo = fl > 0.5 ? uBlack : uDark;
} else if (kind == 5) {
  // outer roof: the steep set-back box is dark metal, the shallow facets near-white
  float k = smoothstep(0.62, 0.72, n.y);
  albedo = mix(uDark, uRoof * (fl > 0.5 ? 0.93 : 1.0), k);
  glow = uCool * 0.05 * k;
} else if (kind == 6) {
  if (fl < 0.5) {
    // ETFE petal top: fine radial cushion seams, and a dark steel line where one petal laps the next
    float ma = abs(fract(deg / 1.5 + 0.5) - 0.5) * 1.5 * 0.017453 * rr;
    float seam = thin(ma, 0.12, aa) * (1.0 - smoothstep(0.1, 0.6, aa));
    albedo = mix(mix(uPet, uSeam, seam * 0.7), uRail, thin(segD(vWorld.xz, uSA, uSB), 0.5, aa));
    glow = uPet * 0.22;   // the petals are flood-lit white at night
  } else {
    // the petal's deep edge truss: dark steel with light diagonals
    float x = gridL(u + h * 3.0, 6.0, 0.25, au + av) + gridL(u - h * 3.0, 6.0, 0.25, au + av);
    albedo = mix(uTr2, uGrid, min(x, 1.0) * 0.4 * (1.0 - smoothstep(0.3, 1.2, au)));
  }
} else if (kind == 7) {
  // the field: artificial turf, NFL markings (yards in metres), black end zones, 6 ft white border
  float aq = max(max(fwidth(fu), fwidth(fv)), 1e-3);
  float afu = abs(fu), afv = abs(fv);
  vec3 c = mix(uTurf, uTurf2, step(0.5, fract(fu / 9.144)));
  float inF = step(afu, 54.86) * step(afv, 24.38);
  c = mix(c, uEnd, inF * step(45.72, afu));
  float L = thin(abs(afv - 24.33), 0.1, aq) * step(afu, 54.9);
  L = max(L, thin(abs(afu - 54.81), 0.1, aq) * step(afv, 24.38));
  L = max(L, step(24.38, afv) * step(afv, 26.21) * step(afu, 56.7));
  L = max(L, thin(abs(fract(fu / 4.572 + 0.5) - 0.5) * 4.572, 0.1, aq) * step(afu, 45.8) * step(afv, 24.38));
  float tick = thin(abs(fract(fu / 0.9144 + 0.5) - 0.5) * 0.9144, 0.05, aq) * step(afu, 45.72);
  L = max(L, (step(abs(afv - 2.82), 0.3) + step(abs(afv - 23.4), 0.3)) * tick * (1.0 - smoothstep(0.04, 0.12, aq)));
  // yard numbers, painted as two blocks each side of every 10-yard line, 12 yards in from the sideline
  float ten = abs(fract(fu / 9.144 + 0.5) - 0.5) * 9.144;
  L = max(L, step(afu, 41.0) * step(0.35, ten) * step(ten, 1.7) * step(abs(afv - 12.5), 0.9) * 0.95);
  // the 50: a plain white ring at midfield
  L = max(L, thin(abs(length(vec2(fu, fv)) - 4.5), 0.15, aq) * 0.9);
  albedo = mix(c, uLine, L);
} else if (kind == 8) {
  // seats: rows (riser and tread), aisles every 7.5 degrees, vomitory mouths in the lower bowl
  float rise = fl < 0.5 ? 0.38 : (fl < 1.5 ? 0.5 : 0.55);
  float row = fract(h / rise), ra = av / rise;
  vec3 seat = (fl > 0.5 && fl < 1.5) ? uClub : uSeat;
  vec3 c = mix(seat * 0.55, seat, smoothstep(0.45 - ra, 0.6 + ra, row));
  c = mix(c, seat * 0.8, smoothstep(0.3, 1.0, ra));
  float aisleM = abs(fract(deg / 7.5 + 0.5) - 0.5) * 7.5 * 0.017453 * rr;
  c = mix(c, uAisle, thin(aisleM, 0.6, aa) * 0.8);
  if (fl < 0.5) {
    float vm = abs(fract(deg / 15.0) - 0.5) * 15.0 * 0.017453 * rr;   // metres from the middle between aisles
    c = mix(c, uBlack, step(vm, 1.6) * step(abs(h - (uFY - uY0) - 7.0), 1.1));
  }
  // at the window end the club and upper rows are folded into the concourse floor
  albedo = mix(c, uWalk, win * step(0.5, fl));
  glow = albedo * 0.4;
} else if (kind == 9) {
  if (fl < 0.5) {
    // field wall: padded, dark navy, with an LED ribbon along the top
    float rib = step(uFY - uY0 + 0.9, h);
    albedo = mix(uWall, vec3(0.02), rib);
    lit = rib * mix(vec3(0.9, 0.12, 0.1), vec3(0.9), step(0.5, fract(deg / 6.0 + uTime * 0.02))) * 0.55;
  } else if (fl < 1.5) {
    // suite fascias: an LED ribbon at the foot, then dark glass suites with warm lit bays
    float rib = step(abs(h - 15.0), 0.6) + step(abs(h - 29.0), 0.6);
    float bay = step(abs(h - 19.0), 1.8) + step(abs(h - 31.3), 1.0);
    float mul = gridL(deg * 0.017453 * rr, 3.2, 0.15, aa);
    albedo = mix(uSuite, vec3(0.02), rib);
    lit = rib * vec3(0.85, 0.85, 0.9) * 0.5;
    glow = uWarm * bay * (1.0 - mul) * 0.35;
    lit += uWarm * bay * (1.0 - mul) * 0.05;
    albedo = mix(albedo, uWalk, win);
    lit *= 1.0 - win; glow *= 1.0 - win;
  } else {
    // back wall under the roof; at the window end it is the glass, looking out to the city
    float colm = gridL(deg * 0.017453 * rr, 9.0, 0.5, aa);
    vec3 c = mix(uBack, uBack * 1.5, colm);
    float g = max(gridL(deg * 0.017453 * rr, 15.5, 0.3, aa), gridL(h, 6.5, 0.25, av));
    float sky = clamp((h - 14.0) / 48.0, 0.0, 1.0);
    float town = step(h, 24.0 + 16.0 * vnoise(vec2(deg * 3.0, 1.0)) * step(0.35, vnoise(vec2(deg * 1.1, 7.0))));
    vec3 view = mix(mix(uHorizon, uSkyMid, sky), uCity, town);
    vec3 wv = mix(view, uGrid * 0.8, g);
    albedo = mix(c, wv, win);
    lit = win * (1.0 - g) * (view * 0.55 * (1.0 - uNight) + uWarm * town * step(0.82, hash2(floor(vec2(deg * 1.2, h / 3.5)))) * (1.0 - gridL(h, 3.5, 0.4, av)) * 0.6 * uNight);
  }
} else if (kind == 10) {
  albedo = uWalk;
  glow = albedo * 0.35;
} else if (kind == 11) {
  // the halo board's screen: eight video panels (live pictures of the field and crowd, and score panels)
  float hh = clamp((h - 46.0) / 18.0, 0.0, 1.0);
  float pf = fract(deg / 45.0 + 0.25), pid = floor(deg / 45.0 + 0.25 + 8.0);
  float sep = 1.0 - thin(min(pf, 1.0 - pf) * 41.0, 0.35, max(fwidth(pf) * 41.0, 0.02));
  vec3 turf = mix(vec3(0.06, 0.32, 0.07), vec3(0.09, 0.42, 0.1), step(0.5, fract(pf * 7.0 + 0.02 * uTime)));
  vec3 crowd = mix(vec3(0.25, 0.04, 0.05), vec3(0.55, 0.12, 0.12), vnoise(vec2(pf * 90.0, hh * 25.0)));
  vec3 vid = mix(turf, crowd, smoothstep(0.6, 0.66, hh));
  vec3 blue = mix(vec3(0.01, 0.04, 0.25), vec3(0.03, 0.1, 0.5), hh);
  blue = mix(blue, vec3(0.85), step(abs(hh - 0.5), 0.1) * step(abs(pf - 0.5), 0.3) + step(abs(hh - 0.25), 0.04) * step(abs(pf - 0.5), 0.18));
  vec3 scr = mix(vid, blue, step(0.5, mod(pid, 2.0)));
  albedo = vec3(0.03);
  lit = scr * sep * 0.9;
} else if (kind == 12) {
  if (fl < 0.5) {
    // roof underside: dark steel deck and trusses, the sports-light ring just outside the board
    float ar = max(fwidth(rr), 0.02);
    float x = max(gridL(rr, 9.0, 0.35, ar), gridL(deg * 0.017453 * rr, 7.0, 0.3, aa)) * (1.0 - smoothstep(0.4, 1.5, ar));
    albedo = mix(uUnder, uTruss, x * 0.6);
    float e = ocu(vWorld.xz);
    float lamp = step(abs(e - 1.1), 0.012) * step(0.6, fract(deg / 1.5));
    lit = vec3(1.0, 0.96, 0.88) * lamp * 1.4;
  } else {
    // the petal undersides: pale translucent ETFE between dark steel trusses (radial chords every 5.6 degrees,
    // rings every 4 m of rise, lattice diagonals); daylight glows through the panels, the bowl lights them at night
    float ma = abs(fract(deg / 5.625 + 0.5) - 0.5) * 5.625 * 0.017453 * rr, sa = deg * 0.017453 * rr;
    float x = max(thin(ma, 0.35, aa), 0.7 * gridL(h, 4.0, 0.12, av));
    x = max(x, 0.7 * min(1.0, gridL(sa + h * 1.5, 7.0, 0.14, aa + av) + gridL(sa - h * 1.5, 7.0, 0.14, aa + av)));
    x = max(x, thin(segD(vWorld.xz, uSC, uSB), 1.1, aa));   // the main petal-edge trusses
    x *= 1.0 - 0.5 * smoothstep(0.4, 1.5, aa);
    albedo = mix(uPet * 0.85, uRail, x);
    lit = uPet * 0.16 * (1.0 - x) * (1.0 - uNight);
    glow = uPet * 0.3 * (1.0 - x);
  }
} else if (kind == 13) {
  albedo = uPost;
} else {
  // plaza paving: 1.5 m concrete pavers, a darker kerb
  float aw = max(max(fwidth(vWorld.x), fwidth(vWorld.z)), 1e-3);
  float j = max(gridL(vWorld.x, 1.5, 0.03, aw), gridL(vWorld.z, 1.5, 0.03, aw)) * (1.0 - smoothstep(0.03, 0.12, aw));
  albedo = uPave * (0.94 + 0.1 * vnoise(vWorld.xz * 0.12)) * (1.0 - 0.15 * j) * (fl > 0.5 ? 0.8 : 1.0);
}
if (kind >= 7 && kind <= 13) {
  // Inside the bowl: the sun only reaches what sees it through the oculus, and the sky is mostly the roof.
  float tk = (uY0 + uApH - y) / max(uSunDir.y, 0.02);
  float open = (1.0 - smoothstep(0.85, 0.93, ocu(vWorld.xz + uSunDir.xz * tk) / uAp)) * step(0.02, uSunDir.y);
  float s = sunShadow(vWorld, n);
  vec3 full = twoTone(vec3(1.0), n, s), want = twoTone(vec3(1.0), n, min(s, open));
  albedo *= want / max(full, vec3(1e-4));
  shadeK *= mix(0.6, 1.0, 1.0 - smoothstep(0.9, 1.6, ocu(vWorld.xz) / uAp));
  // the stadium lights are on by day too: a touch of fill, much more at night
  if (kind == 7) glow = albedo * 0.45;
  lit += glow * 0.08;
}
emissive += glow * uNight + lit;
`,
  });
}
