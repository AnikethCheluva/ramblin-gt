// Taco Bell (Midtown), 930 Spring St NW, on the ground floor of University House. Research: research/tech_square.md
// ("The Midtown Taco Bell", photo tb03); contracts: AGENTS.md.
// The procedural pass keeps the 19-storey tower (w609565488) and its 2-level podium (w791848359). This adds the
// two-storey retail base on the tower's Spring St face, 6 cm proud of the procedural wall: an aluminium storefront with
// a magenta LED strip along the head, a plain "TACO BELL" sign (generic sans, no bell logo) on a charcoal band in the
// light grey panel fascia, the deep charcoal overhang with round downlights over wide concrete seat-steps in the corner
// by the podium, the raised landing, the paved forecourt and two tables of the Spring St parklet seating.
// One merged mesh, one material (one draw call): glazing, panels, letters (canvas masks), downlights and the warm
// late-night glow are painted per pixel.

export const meta = {
  key: 'taco_bell',
  name: 'Taco Bell (Midtown)',
  osmIds: [],
  anchor: [763, -619],                 // the forecourt in front of the door
  facts: [
    "Atlanta's first Taco Bell Cantina when it opened in 2016",
    'Ground floor of University House, a 19-storey student tower',
    'Open past midnight, about 380 m up Spring St from 5th St',
    'Campus lost its Student Center Taco Bell in May 2018: students played taps',
  ],
};

// Surface kinds painted by the shader.
const PLAIN = 0, PAVE = 1, GLAZE = 2, PANEL = 3, SIGN = 4, SOFFIT = 5;
// Along the frontage, u (m) runs from the 4 m return on the Peachtree Pl face, round the NE corner (u 4) and the kink
// by the shop (u ~17.9), south to the podium's north wall (U_END). Zones: neighbour shops, the red window graphic
// next door, the Taco Bell bays under the sign, the door, the Taco Bell bays over the seat-steps.
const Z_RED = 14.0, D0 = 22.35, D1 = 23.45, OVH = 22.9, U_END = 29.25, U_STEP = 33.0;
const HEAD = 3.1, SILL_S = 1.55;     // storefront head and the raised sill of the south bays (m above the floor):
                                     // 5 cm above the top seat-step, a charcoal base panel shows under it (tb03)
const RISE = 0.3;                    // seat-step rise: the player stays grounded over rises up to ~0.32 m
// Seat-steps: [start u, depth from the wall]; each rises RISE above the one below, toward the podium corner, and the
// flight runs on past the corner in front of the podium (to U_STEP).
const STEPS = [[23.5, 5.4], [24.3, 4.5], [25.1, 3.6], [25.9, 2.7], [26.7, 1.8]];
const T_POD = 2.6, T_POD2 = 3.6;     // the podium's east face, out from the tower face, at U_END and at U_STEP

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt;
  const tower = ctx.world.buildings.find((b) => b.id === 'w609565488');
  if (!tower) return null;

  // ------------------------------------------------------------------ the frontage line (OSM ring of the tower part)
  const snap = (x, z) => {
    let best = [x, z], bd = 1;
    for (let i = 0; i < tower.ring.length; i += 2) {
      const d = Math.hypot(tower.ring[i] - x, tower.ring[i + 1] - z);
      if (d < bd) { bd = d; best = [tower.ring[i], tower.ring[i + 1]]; }
    }
    return best;
  };
  const P0 = snap(758.4, -638.1), P1 = snap(760.5, -624.4), P2 = snap(759.2, -611.7);
  const nl = Math.hypot(P0[0] - 708.2, P0[1] + 635.2);
  const CW = [P0[0] + ((708.2 - P0[0]) / nl) * 4, P0[1] + ((-635.2 - P0[1]) / nl) * 4];
  const VTX = [CW, P0, P1, P2], S = [];
  for (let i = 0, acc = 0; i < 3; i++) {
    const [ax, az] = VTX[i], [bx, bz] = VTX[i + 1], len = Math.hypot(bx - ax, bz - az);
    S.push({ ax, az, tx: (bx - ax) / len, tz: (bz - az) / len, nx: (bz - az) / len, nz: -(bx - ax) / len, len, u0: acc });
    acc += len;
  }
  const KINK = S[2].u0;
  const segAt = (u) => (u < S[1].u0 ? S[0] : u < S[2].u0 ? S[1] : S[2]);
  // (u, t) -> [x, z], t metres out from the wall; mitred at the inner vertices so strips tile round the corners.
  function P(u, t) {
    for (let i = 1; i < 3; i++) if (Math.abs(u - S[i].u0) < 1e-4) {
      const a = S[i - 1], b = S[i], k = t / (1 + a.nx * b.nx + a.nz * b.nz);
      return [b.ax + (a.nx + b.nx) * k, b.az + (a.nz + b.nz) * k];
    }
    const s = segAt(u), d = u - s.u0;
    return [s.ax + s.tx * d + s.nx * t, s.az + s.tz * d + s.nz * t];
  }
  // stations from u0 to u1: the inner vertices are always stations; long pieces are split to `step`
  function stations(u0, u1, step = 1e9) {
    const cut = [u0, ...S.slice(1).map((s) => s.u0).filter((u) => u > u0 + 1e-3 && u < u1 - 1e-3), u1], out = [u0];
    for (let i = 0; i + 1 < cut.length; i++) {
      const n = Math.max(1, Math.ceil((cut[i + 1] - cut[i]) / step));
      for (let k = 1; k <= n; k++) out.push(cut[i] + ((cut[i + 1] - cut[i]) * k) / n);
    }
    return out;
  }

  // Floor level: the landing stands about a kerb above the sidewalk at the door; the sidewalk climbs north past it.
  const FL = H(...P(D0, 2.6)) + 0.3;
  // Top of the base: just above the procedural tower's level-3 floor line, so the cut is clean either way.
  const fh = Math.min(5.5, Math.max(2.7, (tower.h - (tower.roofH || 0)) / (tower.levels || 19)));
  const YTOP = tower.pad + 2 * fh + 0.3;
  let gMin = Infinity;
  for (const u of stations(0, U_END, 2)) gMin = Math.min(gMin, H(...P(u, 0)));
  const YB = Math.min(gMin, FL) - 0.5;
  // Spring St: the forecourt stops short of the kerb (road centre line and half width from OSM)
  const spring = ctx.world.roads.find((r) => r.id === 'w234013260');
  const tMax = (u) => {
    if (!spring) return 6.5;
    const ax = spring.pts[0], az = spring.pts[1], dx = spring.pts[2] - ax, dz = spring.pts[3] - az, l = Math.hypot(dx, dz);
    const d = (q) => ((q[0] - ax) * -dz + (q[1] - az) * dx) / l;   // metres west of the centre line
    const d0 = d(P(u, 0)), k = d0 - d(P(u, 1));
    return Math.max(3, (d0 - spring.width / 2 - 0.35) / k);
  };

  // ------------------------------------------------------------------ vertex writer (one merged mesh)
  const B = { p: [], n: [], c: [], k: [], i: [], nv: 0 };
  let col = [0, 0, 0], kind = PLAIN, W = 0;   // W: per-vertex shader extra (spill, coping line)
  const style = (k, hex) => { kind = k; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16)); };
  function vx(x, y, z, nx, ny, nz, a, b, w = W) {
    B.p.push(x, y, z); B.n.push(nx, ny, nz); B.c.push(col[0], col[1], col[2]); B.k.push(kind, a, b, w);
    return B.nv++;
  }
  // Quad (4 vertex ids), wound so its geometric normal agrees with (nx, ny, nz).
  function quad(v, nx, ny, nz) {
    const p = (j) => [B.p[v[j] * 3], B.p[v[j] * 3 + 1], B.p[v[j] * 3 + 2]];
    const a = p(0), b = p(1), c = p(2);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const d = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz;
    if (d < 0) B.i.push(v[0], v[2], v[1], v[0], v[3], v[2]); else B.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
  }
  // Vertical strip along the frontage at offset t (shader coords: u, height above the floor).
  function wallStrip(u0, u1, t, y0, y1) {
    const st = stations(u0, u1);
    for (let j = 0; j + 1 < st.length; j++) {
      const ua = st[j], ub = st[j + 1], s = segAt((ua + ub) / 2), A = P(ua, t), C = P(ub, t);
      quad([vx(A[0], y0, A[1], s.nx, 0, s.nz, ua, y0 - FL), vx(C[0], y0, C[1], s.nx, 0, s.nz, ub, y0 - FL),
        vx(C[0], y1, C[1], s.nx, 0, s.nz, ub, y1 - FL), vx(A[0], y1, A[1], s.nx, 0, s.nz, ua, y1 - FL)], s.nx, 0, s.nz);
    }
  }
  // Level strip between offsets t0 and t1 at height y, facing up (or down). Shader coords (u, t); w = night spill.
  function flatStrip(u0, u1, t0, t1, y, up = 1, w0 = 0, w1 = 0) {
    const st = stations(u0, u1);
    for (let j = 0; j + 1 < st.length; j++) {
      const v = [[st[j], t0, w0], [st[j + 1], t0, w0], [st[j + 1], t1, w1], [st[j], t1, w1]].map(([u, t, w]) => {
        const q = P(u, t);
        return vx(q[0], y, q[1], 0, up, 0, u, t, w);
      });
      quad(v, 0, up, 0);
    }
  }
  // Vertical kerb face along offset t (facing out) from y down to below the ground.
  function kerb(u0, u1, t, y) {
    const st = stations(u0, u1, 2.5);
    for (let j = 0; j + 1 < st.length; j++) {
      const ua = st[j], ub = st[j + 1], s = segAt((ua + ub) / 2), A = P(ua, t), C = P(ub, t);
      const ya = Math.min(H(A[0], A[1]), y) - 0.3, yb = Math.min(H(C[0], C[1]), y) - 0.3;
      quad([vx(A[0], ya, A[1], s.nx, 0, s.nz, ua, ya - FL), vx(C[0], yb, C[1], s.nx, 0, s.nz, ub, yb - FL),
        vx(C[0], y, C[1], s.nx, 0, s.nz, ub, y - FL), vx(A[0], y, A[1], s.nx, 0, s.nz, ua, y - FL)], s.nx, 0, s.nz);
    }
  }
  // Face across the frontage at station u (from t0 to t1), facing -u (north end) or +u (south end).
  function endFace(u, t0, t1, y0, y1, dir) {
    const s = segAt(u + dir * 1e-3), A = P(u, t0), C = P(u, t1), nx = s.tx * dir, nz = s.tz * dir;
    const ya = y0 === null ? H(A[0], A[1]) - 0.3 : y0, yc = y0 === null ? H(C[0], C[1]) - 0.3 : y0;
    quad([vx(A[0], ya, A[1], nx, 0, nz, t0, ya - FL), vx(C[0], yc, C[1], nx, 0, nz, t1, yc - FL),
      vx(C[0], y1, C[1], nx, 0, nz, t1, y1 - FL), vx(A[0], y1, A[1], nx, 0, nz, t0, y1 - FL)], nx, 0, nz);
  }
  // Upright n-sided cylinder (tables and stools).
  function cyl(x, z, r, y0, y1, n) {
    const c = [];
    for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * Math.PI * 2; c.push([x + Math.cos(a) * r, z + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    for (let k = 0; k < n; k++) {
      const p = c[k], q = c[(k + 1) % n], mx = (p[2] + q[2]) / 2, mz = (p[3] + q[3]) / 2;
      quad([vx(p[0], y0, p[1], mx, 0, mz, 0, 0), vx(q[0], y0, q[1], mx, 0, mz, 0, 0), vx(q[0], y1, q[1], mx, 0, mz, 0, 0), vx(p[0], y1, p[1], mx, 0, mz, 0, 0)], mx, 0, mz);
    }
    for (let k = 1; k + 1 < n; k += 2) {
      const ids = [0, k, k + 1, Math.min(k + 2, n - 1)].map((j) => vx(c[j][0], y1, c[j][1], 0, 1, 0, 0, 0));
      quad(ids, 0, 1, 0);
    }
  }

  // ------------------------------------------------------------------ the base: storefront, fascia, sign
  style(GLAZE, '#2F3A44');
  wallStrip(0, U_END, 0.06, YB, FL + HEAD);
  style(PANEL, '#C6C9CB');                                   // light grey panel fascia
  wallStrip(0, OVH, 0.06, FL + HEAD, YTOP);
  style(PANEL, '#34353A');                                   // charcoal wall under the overhang
  wallStrip(OVH, U_END, 0.06, FL + HEAD, FL + 4.75);
  style(PANEL, '#393A37');                                   // dark grey letter band over the TB and red bays
  wallStrip(Z_RED, OVH, 0.09, FL + HEAD, FL + 4.45);

  // Sign: "TACO BELL" from a canvas (R face, G grey returns, B soft shadow) on a dark grey box 14 cm proud of the wall.
  const sign = signTexture(THREE);
  const su1 = D1 + 0.45, bandW = Math.min(1.1 * sign.aspect, su1 - KINK - 0.1), su0 = su1 - bandW;
  const bandH = bandW / sign.aspect, sy0 = FL + 3.25, sy1 = sy0 + bandH;
  {
    const s = segAt((su0 + su1) / 2), Q = (u, t) => P(u, t);
    style(SIGN, '#393A37');
    const a = Q(su1, 0.2), b = Q(su0, 0.2);
    quad([vx(a[0], sy0, a[1], s.nx, 0, s.nz, 0, 0), vx(b[0], sy0, b[1], s.nx, 0, s.nz, 1, 0),
      vx(b[0], sy1, b[1], s.nx, 0, s.nz, 1, 1), vx(a[0], sy1, a[1], s.nx, 0, s.nz, 0, 1)], s.nx, 0, s.nz);
    style(PLAIN, '#393A37');
    flatStrip(su0, su1, 0.06, 0.2, sy1, 1);
    flatStrip(su0, su1, 0.06, 0.2, sy0, -1);
    endFace(su0, 0.06, 0.2, sy0, sy1, -1);
    endFace(su1, 0.06, 0.2, sy0, sy1, 1);
  }

  // Light grey canopy over the neighbouring shops (north of the red bays).
  style(PLAIN, '#C9CCCE');
  const cu0 = 4.4, cu1 = Z_RED - 0.3, cy0 = FL + HEAD + 0.02, cy1 = cy0 + 0.32;
  flatStrip(cu0, cu1, 0.06, 1.7, cy1, 1);
  flatStrip(cu0, cu1, 0.06, 1.7, cy0, -1);
  wallStrip(cu0, cu1, 1.7, cy0, cy1);
  endFace(cu0, 0.06, 1.7, cy0, cy1, -1);
  endFace(cu1, 0.06, 1.7, cy0, cy1, 1);

  // Charcoal overhang (the podium's upper level reaching north over the steps), downlights in its soffit.
  const OT = 4.2, oy0 = FL + 4.75;
  style(SOFFIT, '#2E2F35');
  flatStrip(OVH, U_STEP, 0.06, OT, oy0, -1);
  style(PANEL, '#40444C');
  W = YTOP - FL;                                             // a lighter coping line along its top
  wallStrip(OVH, U_STEP, OT, oy0, YTOP);
  endFace(OVH, 0.06, OT, oy0, YTOP, -1);
  endFace(U_STEP, T_POD2, OT, oy0, YTOP, 1);
  W = 0;
  style(PLAIN, '#55565A');
  flatStrip(OVH, U_STEP, 0.06, OT, YTOP, 1);

  // ------------------------------------------------------------------ ground: landing, seat-steps, forecourt
  const LU0 = 8;
  style(PAVE, '#A9A9A6');
  flatStrip(LU0, D1, 0.06, 2.6, FL, 1, 1, 0.75);
  flatStrip(D1, U_STEP, 0.06, 6.0, FL, 1, 1, 0.5);
  kerb(LU0, D1, 2.6, FL);
  kerb(D1, U_STEP, 6.0, FL);
  endFace(D1, 2.6, 6.0, null, FL, -1);
  endFace(U_STEP, T_POD2, 6.0, null, FL, 1);
  endFace(LU0, 0.06, 2.6, null, FL, -1);
  style(PAVE, '#B5B4AC');
  STEPS.forEach(([u0, d], k) => {
    const y0 = FL + k * RISE, y1 = y0 + RISE, nx = STEPS[k + 1];
    if (nx) {                                       // tread: the part the next step up leaves uncovered
      flatStrip(u0, U_STEP, nx[1], d, y1, 1, 0.9, 0.7);
      flatStrip(u0, nx[0], 0.06, nx[1], y1, 1, 1, 0.9);
    } else flatStrip(u0, U_STEP, 0.06, d, y1, 1, 1, 0.9);
    wallStrip(u0, U_STEP, d, y0, y1);               // riser facing the street
    endFace(u0, 0.06, d, y0, y1, -1);               // riser facing north
    if (d > T_POD2) endFace(U_STEP, T_POD2, d, y0, y1, 1);
  });

  // Forecourt: concrete from the wall to near the kerb, draped on the terrain (7 cm up), over the grass and path.
  style(PAVE, '#A3A3A3');
  const fst = stations(4, U_STEP, 2.6), cols = fst.map((u) => {
    const tm = tMax(u), ts = [0.06, 2.4, 4.8, (4.8 + tm) / 2, tm];
    return ts.map((t) => { const q = P(u, t); return vx(q[0], H(q[0], q[1]) + 0.07, q[1], 0, 1, 0, u, t, Math.max(0, 1 - t / 6)); });
  });
  for (let j = 0; j + 1 < cols.length; j++) for (let r = 0; r + 1 < 5; r++) quad([cols[j][r], cols[j + 1][r], cols[j + 1][r + 1], cols[j][r + 1]], 0, 1, 0);

  // Two parklet tables with stools, north of the door (Spring St Parklets, OSM outdoor seating).
  const TABLES = [[19.0, 5.3], [21.4, 5.5]].map(([u, t]) => { const q = P(u, t); return [q[0], q[1], H(q[0], q[1]) + 0.07]; });
  for (const [x, z, y] of TABLES) {
    style(PLAIN, '#4A4D52');
    cyl(x, z, 0.05, y, y + 0.72, 4);
    cyl(x, z, 0.24, y, y + 0.04, 6);
    style(PLAIN, '#9A9EA2');
    cyl(x, z, 0.4, y + 0.72, y + 0.76, 8);
    style(PLAIN, '#7C8085');
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.5;
      cyl(x + Math.cos(a) * 0.72, z + Math.sin(a) * 0.72, 0.17, y, y + 0.46, 6);
    }
  }

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(B.c), 3, true));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(B.k, 4));
  geo.setIndex(B.nv > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material(look, sign.tex, KINK));
  mesh.matrixAutoUpdate = false;
  mesh.name = 'taco_bell:storefront';
  const group = new THREE.Group();
  group.name = 'landmark:taco_bell';
  group.add(mesh);
  ctx.castShadow(mesh);

  // ------------------------------------------------------------------ collision, anchor, keep-clear rings
  const C = ctx.collide, F = (pts) => new Float32Array(pts.flat());
  const line = (u0, u1, t) => stations(u0, u1).map((u) => P(u, t));
  C.addPolygon(F([...line(LU0, U_STEP, 0), P(U_STEP, 6.0), P(D1, 6.0), ...line(LU0, D1, 2.6).reverse()]), { top: FL, bottom: FL - 3, id: 'taco_bell:landing' });
  STEPS.forEach(([u0, d], k) => C.addPolygon(F([P(u0, 0), P(U_STEP, 0), P(U_STEP, d), P(u0, d)]), { top: FL + (k + 1) * RISE, bottom: FL - 3, id: `taco_bell:step${k + 1}` }));
  C.addPolygon(F([P(OVH, 0), P(U_STEP, 0), P(U_STEP, OT), P(OVH, OT)]), { top: YTOP, bottom: oy0, id: 'taco_bell:overhang' });
  // one circle per table that also covers its stools (centres 0.72 m out, r 0.17)
  TABLES.forEach(([x, z, y], k) => C.addCircle(x, z, 0.92, { top: y + 0.76, bottom: y - 0.5, id: `taco_bell:table${k + 1}` }, 8));

  const door = P((D0 + D1) / 2, 0.9);
  ctx.anchors.tacoBell = { pos: new THREE.Vector3(door[0], FL, door[1]), name: 'Taco Bell' };
  // trees.js marks 2.5 m cells by their centres: the ring reaches 1.8 m (half a cell diagonal) past the paving's
  // kerb side and south end, so no cell under the paving keeps soil (the overlap into the road grows nothing)
  const fr = stations(4, U_STEP + 1.8, 2.6);
  ctx.treeless.push(F([...line(4, U_STEP + 1.8, 0), ...fr.reverse().map((u) => P(u, tMax(Math.min(u, U_STEP)) + 1.8))]));
  return group;
}

// ---------------------------------------------------------------------- sign masks
// Plain bold sans "TACO BELL" (no logo). Channels: R letter face, G the letter returns, B a soft drop shadow.
function signTexture(THREE) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  const font = '700 232px "Helvetica Neue", Helvetica, Arial, sans-serif', text = 'TACO BELL';
  g.font = font;
  const w = Math.ceil(g.measureText(text).width + 64);
  cv.width = w; cv.height = 256;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, 256);
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.globalCompositeOperation = 'lighter';
  g.filter = 'blur(6px)'; g.fillStyle = '#0000ff'; g.fillText(text, w / 2 - 8, 140);
  // G: a 12 px (~5 cm) extrusion down-left, painted as the grey letter returns (tb03 sees them from below, south)
  g.filter = 'none'; g.fillStyle = '#00ff00';
  for (let k = 1; k <= 12; k++) g.fillText(text, w / 2 - k * 0.5, 130 + k);
  g.fillStyle = '#ff0000'; g.fillText(text, w / 2, 130);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return { tex, aspect: w / 256 };
}

// ---------------------------------------------------------------------- the material
function material(look, signTex, kink) {
  const u = (hex) => ({ value: look.linV(hex) });
  const f = (x) => x.toFixed(3);
  // interior decor seen through the glass: colourful slats (tb03)
  const DECOR = ['#E3892F', '#EAC54A', '#C8453B', '#C93A8E', '#6E3D8F', '#5AA05E'].map((h) => look.linV(h));
  return look.litMaterial({
    vertexColors: true,
    uniforms: {
      uSign: { value: signTex }, uFrame: u('#A9ADB0'), uDark: u('#2E2F34'), uLed: u('#D5A1CF'), uFace: u('#F2F5F0'),
      uEdge: u('#A9ADA6'), uRed: u('#C9343C'), uWhite: u('#ECE8E2'),
    },
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vColor = pow(vColor, vec3(2.2)); vK = aK;',
    fragmentPars: /* glsl */ `
uniform sampler2D uSign;
uniform vec3 uFrame, uDark, uLed, uFace, uEdge, uRed, uWhite;
varying vec4 vK;
const vec3 DECOR[6] = vec3[6](${DECOR.map((c) => `vec3(${f(c.x)}, ${f(c.y)}, ${f(c.z)})`).join(', ')});
const vec3 WARM = vec3(1.0, 0.66, 0.38);
const vec3 MAG = vec3(0.78, 0.2, 0.86);
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }`,
    fragmentMain: /* glsl */ `
int kd = int(vK.x + 0.5);
float a = vK.y, b = vK.z;
vec3 sg = texture(uSign, vec2(a, b)).rgb;            // read in uniform control flow; only the sign uses it
float aa = max(fwidth(a), 1e-4), ab = max(fwidth(b), 1e-4);
vec3 base = vColor;
if (kd == ${PLAIN}) {
  albedo = base * (0.93 + 0.12 * vnoise(vWorld.xz * 0.9 + vWorld.y * 0.7));
} else if (kd == ${PAVE}) {
  // concrete: 1.5 m joints on the treads, a darker foot on the risers, warm spill from the shop at night
  float j = n.y > 0.5 ? max(thin(abs(fract(a / 1.5 + 0.5) - 0.5) * 1.5, 0.012, aa), thin(abs(fract(b / 1.5 + 0.5) - 0.5) * 1.5, 0.012, ab)) : 0.0;
  albedo = base * (0.9 + 0.16 * fbm3(vWorld.xz * 0.6 + vWorld.y)) * (1.0 - 0.2 * j);
  emissive += base * WARM * 0.3 * vK.w * uNight;
} else if (kd == ${GLAZE}) {
  // storefront: a = u along the frontage, b = height above the floor
  float u = a, v = b;
  float z0 = 0.0, bw = 2.0, zone = 0.0;
  if (u >= ${f(Z_RED)}) { zone = 1.0; z0 = ${f(Z_RED)}; bw = ${f((kink - Z_RED) / 2)}; }
  if (u >= ${f(kink)}) { zone = 2.0; z0 = ${f(kink)}; bw = ${f((D0 - kink) / 3)}; }
  if (u >= ${f(D0)}) { zone = 3.0; z0 = ${f(D0)}; bw = ${f(D1 - D0)}; }
  if (u >= ${f(D1)}) { zone = 4.0; z0 = ${f(D1)}; bw = ${f((U_END - D1) / 3)}; }
  float tb = step(1.5, zone);                                   // the Taco Bell bays
  float sill = zone > 3.5 ? ${f(SILL_S)} : 0.0, head = ${f(HEAD)};
  float fx = (fract((u - z0) / bw) - 0.5) * bw;
  float bay = floor((u - z0) / bw) + zone * 7.0;
  float inFrame = inside(v, sill - 0.04, head + 0.02, ab);
  float mull = thin(bw * 0.5 - abs(fx), zone > 2.5 && zone < 3.5 ? 0.07 : 0.035, aa);
  float rails = max(inside(v, sill - 0.04, sill + 0.08, ab), inside(v, head - 0.12, head + 0.02, ab));
  float trans = zone > 2.5 && zone < 3.5 ? inside(v, 2.26, 2.36, ab) : thin(abs(v - 2.42), 0.03, ab);
  float bar = zone > 2.5 && zone < 3.5 ? inside(v, 0.98, 1.04, ab) * inside(abs(fx), -1.0, 0.36, aa) : 0.0;
  float frame = clamp(max(max(mull, rails), max(trans, bar)), 0.0, 1.0) * inFrame;
  float glass = inside(v, sill, head, ab) * (1.0 - frame);
  // glass: dark tint, brighter with height (sky in it); the lit interior shows through
  float wy = clamp((v - sill) / max(head - sill, 0.1), 0.0, 1.0);
  vec3 g = base * (0.8 + 0.5 * wy) + uHorizon * (0.05 + 0.14 * wy);
  float slat = hash2(vec2(floor(u / 0.34), 17.0));
  vec3 deco = DECOR[int(slat * 5.99)];
  float decoM = tb * inside(v, 1.75, 2.95, ab) * step(0.25, fract(u / 0.34));
  vec3 inner = mix(WARM * 0.35, deco, decoM);
  g = mix(g, inner * 0.55, 0.22 + 0.2 * decoM);
  // next door: a red window graphic with white rays (a generic comic burst, no text)
  if (zone > 0.5 && zone < 1.5) {
    vec2 q = vec2(fx, v - 1.35);
    float ray = step(0.5, fract(atan(q.y, q.x) * 2.546 + 0.25));
    vec3 burst = mix(uRed, uWhite, ray * smoothstep(0.35, 0.45, length(q)) * 0.85);
    burst = mix(burst, uWhite, 1.0 - smoothstep(0.3, 0.34, length(q)));
    g = mix(g, burst, inside(v, 0.15, 2.36, ab) * inside(abs(fx), -1.0, bw * 0.5 - 0.06, aa));
  }
  albedo = mix(uDark * (0.95 + 0.08 * vnoise(vec2(u * 0.5, v * 2.0))), g, glass);
  albedo = mix(albedo, uFrame, frame);
  // magenta LED strip along the Taco Bell head
  float led = tb * inside(v, head - 0.19, head - 0.13, ab);
  albedo = mix(albedo, uLed, led);
  // night (and a little by day): warm interior, the decor, pendant lamps, the LED
  float lit = tb > 0.5 ? 1.0 : step(0.3, hash2(vec2(bay, 5.0)));
  vec3 night = WARM * (0.42 + 0.22 * hash2(vec2(bay, 9.0))) + deco * decoM * 0.55;
  vec2 lc = vec2((fract(u / 1.2) - 0.5) * 1.2, v - 2.62);
  night += WARM * tb * 1.2 * (1.0 - smoothstep(0.05, 0.12, length(lc)));
  emissive += night * glass * lit * (0.06 + 0.94 * uNight);
  emissive += MAG * led * (0.45 + 1.2 * uNight);
} else if (kd == ${PANEL}) {
  // panel fascia: long horizontal panels, 2.4 m x 0.6 m, 4 cm joints (they read to ~60 m); the LED's magenta wash
  // just above the head at night
  float ju = thin(abs(fract(a / 2.4 + 0.5) - 0.5) * 2.4, 0.02, aa);
  float jv = thin(abs(fract((b - ${f(HEAD)}) / 0.6 + 0.5) - 0.5) * 0.6, 0.02, ab);
  albedo = base * (0.94 + 0.08 * vnoise(vec2(a, b) * 0.6)) * (1.0 - 0.3 * max(ju, jv));
  albedo *= mix(0.92, 1.04, smoothstep(${f(HEAD)}, ${f(HEAD + 4)}, b));
  if (vK.w > 0.0) albedo = mix(albedo, base * 1.7, inside(b, vK.w - 0.2, vK.w + 1.0, ab));   // coping
  emissive += MAG * 0.22 * exp(-max(b - ${f(HEAD)}, 0.0) * 2.2) * step(${f(kink)}, a) * step(b, ${f(HEAD + 2)}) * uNight;
} else if (kd == ${SIGN}) {
  // dark grey band; letters: white faces, light grey returns, a soft shadow; the faces glow white at night
  vec3 c = mix(base, base * 0.4, sg.b * (1.0 - sg.g));
  c = mix(c, uEdge, sg.g);
  c = mix(c, uFace, sg.r);
  albedo = c;
  emissive += vec3(1.0, 0.97, 0.93) * 0.95 * sg.r * uNight;
} else {
  // soffit: round downlights every 2.1 m x 1.5 m
  vec2 cc = vec2((fract((a - ${f(OVH + 0.9)}) / 2.1) - 0.5) * 2.1, (fract((b - 0.8) / 1.5) - 0.5) * 1.5);
  float r = length(cc);
  float disc = (1.0 - smoothstep(0.09, 0.09 + 1.5 * max(aa, ab), r)) * step(b, 4.2);
  albedo = base * (0.95 + 0.06 * vnoise(vWorld.xz * 0.8));
  albedo = mix(albedo, vec3(0.5), disc);
  emissive += vec3(1.0, 0.82, 0.56) * (disc * 1.2 + 0.1 * exp(-r * 3.0) * step(b, 4.2)) * uNight;
  // the LED's purple glow under the dark soffit, fading out ~2 m from the Taco Bell glass (the night beacon)
  emissive += MAG * 0.3 * exp(-b * 0.8) * step(a, ${f(U_END)}) * uNight;
}
`,
  });
}
