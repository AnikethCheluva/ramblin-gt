// Bank of America Plaza, 600 Peachtree St NE (KRJDA, 1992). Research: research/boa_plaza.md; contracts: AGENTS.md.
// Elevation from photo 23 (Westin roof, corner-on) and the research tables. A square shaft set diagonally (faces
// NE / SE / SW / NW at +-27 m from the centre) whose corners are full-height re-entrant notches that deepen at the
// setbacks (169.1 and 212.8 m); a granite cornice at 230.7 m over a dark open gap with posts and super-column
// finials; a 50 m open-lattice octagonal pyramid in three gold-ledged tiers; the cream finial to 311.8 m. At the
// ground each notch is closed by a portal wall with a six-ring stepped arch and a balustraded terrace, between legs
// with corbelled capitals. Two meshes: the solid body (one material, facade pattern painted per pixel) and the
// lattice shell (area-filtered cut-out with alpha to coverage, so far away it reads as a see-through haze).

export const meta = {
  key: 'boa_plaza',
  name: 'Bank of America Plaza',
  osmIds: ['w39449840'],
  anchor: [1035.5, 419.6],
  facts: [
    'Tallest building in the Southeast: 311.8 m to the tip',
    '55 floors, opened 1992 as NationsBank Plaza',
    'Designed by Kevin Roche John Dinkeloo and Associates',
    'Its lattice pyramid glows gold at night',
  ],
};

const CX = 1035.5, CZ = 419.6, R2 = Math.SQRT1_2, HF = 27;
// Shaft tiers: [bottom, top] in metres above the plaza pad, notch depth. The faces never set back; the notches deepen.
const TIER = [[0, 169.1, 11.0], [169.1, 212.8, 13.4], [212.8, 229.5, 15.7]];
// Surface kinds painted by the body shader.
const GRAN = 0, FACE = 1, NOTCH = 2, GOLD = 3, STEEL = 4, DRUM = 5, PLANT = 6, FIN = 7, PORTAL = 8, BAL = 9;

// Plan frame: u = 0.7071 (dx - dz) points NE, v = 0.7071 (dx + dz) points SE. rot() turns N corner -> E -> S -> W.
const W = ([u, v]) => [CX + R2 * (u + v), CZ + R2 * (v - u)];
const rot = (k, [u, v]) => { for (let i = 0; i < k; i++) [u, v] = [-v, u]; return [u, v]; };
// Notched square (12 vertices, N corner first, positive ring order) and the base octagon that closes the notches.
const ring12 = (n, h = HF) => [[h - n, -h], [h - n, -h + n], [h, -h + n], [h, h - n], [h - n, h - n], [h - n, h],
  [-h + n, h], [-h + n, h - n], [-h, h - n], [-h, -h + n], [-h + n, -h + n], [-h + n, -h]];
const oct8 = (n, h = HF) => [[h - n, -h], [h, -h + n], [h, h - n], [h - n, h], [-h + n, h], [-h, h - n], [-h, -h + n], [-h + n, -h]];
// Regular octagon of the crown, facets facing N, NE, E ...; world [x, z].
const octW = (a) => {
  const r = a / Math.cos(Math.PI / 8), o = [];
  for (let k = 0; k < 8; k++) { const t = Math.PI / 8 + (k * Math.PI) / 4; o.push([CX + r * Math.sin(t), CZ - r * Math.cos(t)]); }
  return o;
};

export async function build(ctx) {
  const { THREE, look } = ctx;
  const tw = ctx.world.buildings.find((b) => b.id === 'w39449840');
  const Y0 = tw ? tw.pad : ctx.heightAt(CX, CZ);
  const Y = (h) => Y0 + h;
  const flat = (pts) => new Float32Array(pts.flat());
  const BASE = oct8(11).map(W);
  const Yb = ctx.terrain.ringStats(flat(BASE)).min - 0.5;   // walls start below the lowest ground (North Ave side)

  // ------------------------------------------------------------------ vertex writer (body mesh)
  const P = [], N = [], CL = [], K = [], I = [];
  let nv = 0, kind = GRAN, col = [0, 0, 0];
  const style = (k, hex = '#C6A99B') => { kind = k; const c = look.lin(hex); col = [c.r, c.g, c.b]; };
  // aK: kind, local ground above the pad (plinth and base course follow the sloping plaza), two pattern coordinates.
  function vx(x, y, z, nx, ny, nz, p = 0, q = 0) {
    P.push(x, y, z); N.push(nx, ny, nz); CL.push(col[0], col[1], col[2]);
    K.push(kind, ctx.heightAt(x, z) - Y0, p, q);
    return nv++;
  }
  function tri(a, b, c, nx, ny, nz) {   // wound so the geometric normal agrees with (nx, ny, nz)
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
    if ((uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz < 0) I.push(a, c, b); else I.push(a, b, c);
  }
  function quad(p0, p1, p2, p3, nx, ny, nz, pq) {
    const v = [p0, p1, p2, p3].map((p, i) => vx(p[0], p[1], p[2], nx, ny, nz, pq ? pq[i][0] : 0, pq ? pq[i][1] : 0));
    tri(v[0], v[1], v[2], nx, ny, nz); tri(v[0], v[2], v[3], nx, ny, nz);
  }
  // Vertical wall a -> b (ring order: outward normal (dz, -dx)).
  function wall(ax, az, bx, bz, y0, y1) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    if (l < 1e-4 || y1 <= y0) return;
    quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], dz / l, 0, -dx / l);
  }
  const wallUV = (a, b, y0, y1) => { const p = W(a), q = W(b); wall(p[0], p[1], q[0], q[1], y0, y1); };
  const ringW = (pts, y0, y1) => { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; wall(a[0], a[1], b[0], b[1], y0, y1); } };
  function hpoly(pts, y, up) {   // world [x, z] polygon
    const ny = up ? 1 : -1, ids = pts.map(([x, z]) => vx(x, y, z, 0, ny, 0));
    for (const t of THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), [])) tri(ids[t[0]], ids[t[1]], ids[t[2]], 0, ny, 0);
  }
  const hpolyUV = (uv, y, up) => hpoly(uv.map(W), y, up);
  const hquadUV = (a, b, c, d, y, up) => { const p = [a, b, c, d].map(W); quad(...p.map(([x, z]) => [x, y, z]), 0, up ? 1 : -1, 0); };
  function boxUV(u0, u1, v0, v1, y0, y1, c = 0, top = true, bottom = true) {
    const r = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => W(rot(c, p)));
    ringW(r, y0, y1);
    if (top) hpoly(r, y1, true);
    if (bottom) hpoly(r, y0, false);
  }
  // Square frustum centred on the plan centre, sides parallel to the shaft faces (corners point N, E, S, W).
  function frustum(a0, a1, y0, y1, top) {
    for (let c = 0; c < 4; c++) {
      const p = [[a0, -a0, y0], [a0, a0, y0], [a1, a1, y1], [a1, -a1, y1]].map(([u, v, y]) => { const [x, z] = W(rot(c, [u, v])); return [x, y, z]; });
      const [nu, nw] = rot(c, [y1 - y0, 0]);
      const nx = R2 * (nu + nw), nz = R2 * (nw - nu), ny = a0 - a1, l = Math.hypot(nx, ny, nz);
      quad(p[0], p[1], p[2], p[3], nx / l, ny / l, nz / l);
    }
    if (top) hpolyUV([[-a1, -a1], [a1, -a1], [a1, a1], [-a1, a1]], y1, true);
  }

  // ------------------------------------------------------------------ shaft faces
  // One grid per face, so the three tiers share edges (no T-junctions); columns <= 4 m let the plinth follow the plaza.
  const SB = [-16, -13.6, -11.3, -8, -4, 0, 4, 8, 11.3, 13.6, 16];
  const ROWS = [[Yb, Y(169.1), 16], [Y(169.1), Y(212.8), 13.6], [Y(212.8), Y(229.5), 11.3]];
  style(FACE);
  for (let f = 0; f < 4; f++) for (const [y0, y1, e] of ROWS) for (let i = 0; i < SB.length - 1; i++) {
    if (Math.abs(SB[i]) > e + 0.01 || Math.abs(SB[i + 1]) > e + 0.01) continue;
    wallUV(rot(f, [HF, SB[i]]), rot(f, [HF, SB[i + 1]]), y0, y1);
  }
  // Notch walls (granite, punched windows, glazed slot at the inside corner); below 16 m the portal block fills the notch.
  style(NOTCH);
  TIER.forEach(([h0, h1, n], t) => {
    const a = HF - n, y0 = t ? Y(h0) : Y(16);
    for (let c = 0; c < 4; c++) {
      wallUV(rot(c, [a, -HF]), rot(c, [a, -a]), y0, Y(h1));
      wallUV(rot(c, [a, -a]), rot(c, [HF, -a]), y0, Y(h1));
    }
  });
  // Granite fin up each inside corner, one per tier.
  style(GRAN);
  TIER.forEach(([h0, h1, n], t) => {
    const a = HF - n, y0 = t ? Y(h0) : Y(16), y1 = t < 2 ? Y(h1) - 0.6 : Y(h1);
    for (let c = 0; c < 4; c++) {
      const R = (p) => rot(c, p);
      wallUV(R([a + 0.6, -a - 0.6]), R([a + 0.6, -a]), y0, y1);
      wallUV(R([a, -a - 0.6]), R([a + 0.6, -a - 0.6]), y0, y1);
      hpolyUV([[a, -a - 0.6], [a + 0.6, -a - 0.6], [a + 0.6, -a], [a, -a]].map(R), y1, true);
    }
  });
  // Setbacks: the L-shaped horn roofs get a flat granite cap with a 0.6 m coping projecting 0.3 m.
  for (let t = 0; t < 2; t++) {
    const a = HF - TIER[t][2], b = HF - TIER[t + 1][2], yt = Y(TIER[t][1]), yc = yt - 0.6, o = 0.3;
    const inner = [[b, -HF], [a, -HF], [a, -a], [HF, -a], [HF, -b]];
    const outer = [[b, -HF - o], [a + o, -HF - o], [a + o, -a - o], [HF + o, -a - o], [HF + o, -b]];
    for (let c = 0; c < 4; c++) {
      const R = (p) => rot(c, p);
      for (let i = 0; i < 4; i++) {
        wallUV(R(outer[i]), R(outer[i + 1]), yc, yt);
        hquadUV(R(inner[i]), R(inner[i + 1]), R(outer[i + 1]), R(outer[i]), yc, false);
      }
      wallUV(R([HF + o, -b]), R([HF, -b]), yc, yt);
      wallUV(R([b, -HF]), R([b, -HF - o]), yc, yt);
      hpolyUV([...outer, [b, -b]].map(R), yt, true);
    }
  }
  // Cornice band 229.5-230.7 m: the top tier's ring 0.4 m proud, its top the roof the crown stands on.
  {
    const r3 = ring12(TIER[2][2]), r3o = ring12(TIER[2][2], HF + 0.4);
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      wallUV(r3o[i], r3o[j], Y(229.5), Y(230.7));
      hquadUV(r3[i], r3[j], r3o[j], r3o[i], Y(229.5), false);
    }
    hpolyUV(r3o, Y(230.7), true);
  }

  // ------------------------------------------------------------------ ground level: portals, terraces, leg capitals
  const portalGround = [];
  for (let c = 0; c < 4; c++) {
    const R = (p) => rot(c, p);
    const A = R([16, -HF]), B = R([HF, -16]);
    portalGround.push(+portal(A, B).toFixed(2));
    style(GRAN, '#BE9A8A');
    hpolyUV([A, B, R([16, -16])], Y(16), true);   // terrace over the portal
    style(GRAN);
    for (const [h0, h1, p] of [[20.5, 21.5, 0.3], [21.5, 22.5, 0.6], [22.5, 23.5, 0.9]]) {
      boxUV(16 - 4.6, 16 + p, -HF - p, -HF + 3.0, Y(h0), Y(h1), c);   // leg on the NW-face side of the notch
      boxUV(HF - 3.0, HF + p, -16 - p, -16 + 4.6, Y(h0), Y(h1), c);   // leg on the NE-face side
    }
  }
  // Portal wall across a notch mouth A -> B: stepped arch of six rings (0.4 m smaller, 0.25 m deeper each), glazed
  // arch with brass doors, balustrade on the terrace edge. The arch stands on the local ground. Returns that ground.
  function portal(A, B) {
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const e = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], d = [-e[1], e[0]];   // along the wall; into the building
    const at = (a, dd) => W([M[0] + a * e[0] + dd * d[0], M[1] + a * e[1] + dd * d[1]]);
    const P3 = (a, y, dd) => { const [x, z] = at(a, dd); return [x, y, z]; };
    const ex = R2 * (e[0] + e[1]), ez = R2 * (e[1] - e[0]);
    const ox = -R2 * (d[0] + d[1]), oz = -R2 * (d[1] - d[0]);   // outward normal (world)
    let g = -Infinity;
    for (const a of [-5.2, -2.6, 0, 2.6, 5.2]) for (const dd of [-0.5, 0.75, 1.5]) { const [x, z] = at(a, dd); g = Math.max(g, ctx.heightAt(x, z)); }
    const R0 = 5.2, ys = g + 8.0, S = 10;
    const outline = (r) => {
      const o = [[r, g], [r, ys]];
      for (let j = 1; j < S; j++) o.push([r * Math.cos((Math.PI * j) / S), ys + r * Math.sin((Math.PI * j) / S)]);
      o.push([-r, ys], [-r, g]);
      return o;
    };
    style(GRAN);
    const ctr = [[-L / 2, Yb], [L / 2, Yb], [L / 2, Y(16)], [-L / 2, Y(16)]], hole = outline(R0);
    const ids = [...ctr, ...hole].map(([a, y]) => { const [x, z] = at(a, 0); return vx(x, y, z, ox, 0, oz); });
    for (const t of THREE.ShapeUtils.triangulateShape(ctr.map(([a, y]) => new THREE.Vector2(a, y)), [hole.map(([a, y]) => new THREE.Vector2(a, y))])) {
      tri(ids[t[0]], ids[t[1]], ids[t[2]], ox, 0, oz);
    }
    for (let k = 0; k < 6; k++) {
      const r = R0 - 0.4 * k, o = outline(r), d0 = 0.25 * k, d1 = d0 + 0.25, o2 = outline(r - 0.4);
      for (let j = 0; j < o.length - 1; j++) {
        const [a0, y0] = o[j], [a1, y1] = o[j + 1];
        let na = y0 - y1, ny = a1 - a0;   // soffit faces the opening's axis
        const l = Math.hypot(na, ny); na /= l; ny /= l;
        quad(P3(a0, y0, d0), P3(a1, y1, d0), P3(a1, y1, d1), P3(a0, y0, d1), na * ex, ny, na * ez);
        if (k < 5) quad(P3(a0, y0, d1), P3(a1, y1, d1), P3(o2[j + 1][0], o2[j + 1][1], d1), P3(o2[j][0], o2[j][1], d1), ox, 0, oz);
      }
    }
    style(PORTAL, '#2A3540');
    const gl = outline(R0 - 2.0), gi = gl.map(([a, y]) => { const [x, z] = at(a, 1.5); return vx(x, y, z, ox, 0, oz, a, y - g); });
    for (const t of THREE.ShapeUtils.triangulateShape(gl.map(([a, y]) => new THREE.Vector2(a, y)), [])) tri(gi[t[0]], gi[t[1]], gi[t[2]], ox, 0, oz);
    style(GRAN, '#B08A7C');
    quad(P3(-R0, g + 0.03, 0), P3(R0, g + 0.03, 0), P3(R0, g + 0.03, 1.5), P3(-R0, g + 0.03, 1.5), 0, 1, 0);
    style(BAL);
    const h = L / 2, pq = [[-h, 0], [h, 0], [h, 0], [-h, 0]];
    quad(P3(-h, Y(16), 0), P3(h, Y(16), 0), P3(h, Y(17), 0), P3(-h, Y(17), 0), ox, 0, oz, pq);
    quad(P3(-h, Y(16), 0.4), P3(h, Y(16), 0.4), P3(h, Y(17), 0.4), P3(-h, Y(17), 0.4), -ox, 0, -oz, pq);
    quad(P3(-h, Y(17), 0), P3(h, Y(17), 0), P3(h, Y(17), 0.4), P3(-h, Y(17), 0.4), 0, 1, 0, pq);
    return g;
  }

  // ------------------------------------------------------------------ capital zone (230.7-235 m)
  // Dark drum with X-bracing painted between the posts, sixteen posts, eight super-column finials.
  style(DRUM, '#1A1719');
  {
    const dr = octW(23), hw = 23 * Math.tan(Math.PI / 8);
    for (let k = 0; k < 8; k++) {
      const a = dr[k], b = dr[(k + 1) % 8], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      quad([a[0], Y(230.7), a[1]], [b[0], Y(230.7), b[1]], [b[0], Y(235.0), b[1]], [a[0], Y(235.0), a[1]], dz / l, 0, -dx / l, [[-hw, 0], [hw, 0], [hw, 0], [-hw, 0]]);
    }
    hpoly(dr, Y(230.7), false);   // seen from below where it bridges the notches
  }
  style(STEEL, '#4A4246');
  {
    const po = octW(25.6);
    for (let k = 0; k < 8; k++) {
      const a = po[k], b = po[(k + 1) % 8];
      for (const [x, z] of [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]) {
        const u = R2 * (x - CX - (z - CZ)), v = R2 * (x - CX + (z - CZ));
        boxUV(u - 0.25, u + 0.25, v - 0.25, v + 0.25, Y(230.7), Y(235.0), 0, false, true);
      }
    }
  }
  style(GRAN);
  for (let c = 0; c < 4; c++) for (const s of [-10.1, 10.1]) boxUV(24.6, 27.0, s - 1.2, s + 1.2, Y(230.7), Y(233.8), c, true, false);

  // ------------------------------------------------------------------ crown: ledges, plant core, finial
  for (const [h0, h1, a] of [[235.0, 235.7, 26.1], [242.2, 243.5, 23.0], [254.0, 255.4, 17.0], [274.6, 275.0, 6.95], [285.1, 286.1, 3.85]]) {
    const o = octW(a);
    style(GOLD, '#D9BC8A'); ringW(o, Y(h0), Y(h1));
    style(STEEL, '#4A4246'); hpoly(o, Y(h1), true); hpoly(o, Y(h0), false);
  }
  // Penthouses and cooling tower: photo 23 shows only a slightly darker middle, about 12 m wide, in tiers 1-2.
  style(PLANT, '#5A4E50');
  for (const [h0, h1, a] of [[235.7, 252.0, 6.0], [252.0, 262.0, 4.0]]) { const o = octW(a); ringW(o, Y(h0), Y(h1)); hpoly(o, Y(h1), true); }
  style(FIN, '#E2DDD4'); frustum(1.9, 1.9, Y(286.1), Y(290.0), true);
  style(GOLD, '#D9BC8A'); frustum(1.6, 1.9, Y(290.0), Y(292.6), false);
  style(FIN, '#E2DDD4'); frustum(1.9, 1.0, Y(292.6), Y(297.1), false); frustum(1.0, 1.0, Y(297.1), Y(308.8), false); frustum(1.0, 0, Y(308.8), Y(311.8), false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(CL, 3));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
  geo.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  geo.computeBoundingSphere();
  const body = new THREE.Mesh(geo, bodyMaterial(THREE, look, Y0));
  body.name = 'boa_plaza:body';
  body.matrixAutoUpdate = false;

  // ------------------------------------------------------------------ lattice shell (mesh 2)
  // Octagonal frustum shells; aL = (metres from the facet centre, facet half-width).
  const LP = [], LN = [], LA = [], LI = [];
  const t8 = Math.tan(Math.PI / 8);
  for (const [h0, h1, a0, a1] of [[235.7, 242.2, 25.13, 22.75], [243.5, 254.0, 20.85, 16.9], [255.4, 274.8, 15.15, 6.75], [274.8, 285.1, 6.75, 3.85]]) {
    const o0 = octW(a0), o1 = octW(a1), w0 = a0 * t8, w1 = a1 * t8;
    for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8, b = LP.length / 3, tn = ((k + 1) * Math.PI) / 4;
      let nx = Math.sin(tn) * (h1 - h0), nz = -Math.cos(tn) * (h1 - h0), ny = a0 - a1;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      LP.push(o0[k][0], Y(h0), o0[k][1], o0[j][0], Y(h0), o0[j][1], o1[j][0], Y(h1), o1[j][1], o1[k][0], Y(h1), o1[k][1]);
      for (let q = 0; q < 4; q++) LN.push(nx, ny, nz);
      LA.push(-w0, w0, w0, w0, w1, w1, -w1, w1);
      // facet k+1 runs clockwise (seen from above) from vertex k to k+1: (b, b+2, b+1) faces outward
      LI.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
  }
  const lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3));
  lgeo.setAttribute('normal', new THREE.Float32BufferAttribute(LN, 3));
  lgeo.setAttribute('aL', new THREE.Float32BufferAttribute(LA, 2));
  lgeo.setIndex(LI);
  lgeo.computeBoundingSphere();
  const latOpts = {
    side: THREE.DoubleSide,
    uniforms: { uY0: { value: Y0 } },
    vertexPars: 'attribute vec2 aL; varying vec2 vL;',
    vertexMain: 'vL = aL;',
    fragmentPars: LATTICE_GLSL,
  };
  const latMat = look.litMaterial({
    ...latOpts,
    fragmentMain: /* glsl */ `
float H = vWorld.y - uY0;
vec3 lc = latCov(H, vL, max(fwidth(vL.x), 1e-4), max(fwidth(H), 1e-4), vWorld);
float cov = lc.x;
float nt = smoothstep(0.3, 0.7, uNight);
alpha = mix(cov, 1.0, nt);   // night: the shell glows solid, structure brighter than the gaps
if (alpha < 0.02) discard;
// mauve-brown louvres and members with pale sunlit top edges (photos 02 and 23)
albedo = mix(mix(${glsl(look, '#7E6668')}, ${glsl(look, '#CDBDB8')}, lc.y), ${glsl(look, '#4A3C40')}, lc.z) * (0.9 + 0.2 * vnoise(vWorld.xz * 0.37 + H * 0.29));
emissive += ${glsl(look, '#F0A848')} * 1.1 * uNight * mix(0.35, 1.0, cov);`,
  });
  latMat.alphaToCoverage = true;   // MSAA turns the coverage into real see-through; no sorting needed
  const lattice = new THREE.Mesh(lgeo, latMat);
  lattice.name = 'boa_plaza:lattice';
  lattice.matrixAutoUpdate = false;
  const latDepth = look.depthMaterial({
    ...latOpts,
    depthMain: 'float H = vWorld.y - uY0; if (latCov(H, vL, max(fwidth(vL.x), 1e-4), max(fwidth(H), 1e-4), vWorld).x < 0.5) discard;',
  });

  const group = new THREE.Group();
  group.name = 'landmark:boa_plaza';
  group.add(body, lattice);
  ctx.castShadow(body);
  ctx.castShadow(lattice, latDepth);

  // ------------------------------------------------------------------ collision (ids prefixed with the key)
  const C = ctx.collide, id = (s) => `boa_plaza:${s}`;
  C.addPolygon(flat(BASE), { top: Y(16), bottom: Yb - 3, id: id('base') });
  for (let c = 0; c < 4; c++) {   // terrace balustrades
    const A = W(rot(c, [16, -HF])), B = W(rot(c, [HF, -16])), dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz);
    C.addBox((A[0] + B[0]) / 2 - (0.2 * dz) / l, (A[1] + B[1]) / 2 + (0.2 * dx) / l, l / 2, 0.2, Math.atan2(-dz, dx), { top: Y(17), bottom: Y(15.9), id: id(`balustrade${c}`), walkable: false });
  }
  C.addPolygon(flat(ring12(11).map(W)), { top: Y(169.1), bottom: Yb - 3, id: id('t1') });
  C.addPolygon(flat(ring12(13.4).map(W)), { top: Y(212.8), bottom: Y(169.1), id: id('t2') });
  C.addPolygon(flat(ring12(15.7).map(W)), { top: Y(230.7), bottom: Y(212.8), id: id('t3') });
  let lo = 230.7;
  [[26.1, 235.7], [22.75, 243.5], [16.9, 255.4], [10.0, 272.0], [3.85, 286.1]].forEach(([a, top], i) => {
    C.addPolygon(flat(octW(a)), { top: Y(top), bottom: Y(lo), id: id(`crown${i}`) });
    lo = top;
  });
  C.addCircle(CX, CZ, 1.9, { top: Y(311.8), bottom: Y(286.1), id: id('finial') });
  ctx.treeless.push(flat(oct8(13.34, 31).map(W)));   // the base octagon plus 4 m
  group.userData.portalGround = portalGround;
  return group;
}

const glsl = (look, hex) => { const c = look.lin(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

// Lattice coverage at H (above the pad) and L = (metres from the facet centre, facet half-width): 0.32 m louvres every
// 0.8 m, plus 0.7 m members on the hips, 0.4 m on the facet centre line and one X per panel (one panel per facet in tiers 1-2,
// three in tier 3). Box-filtered, and the louvres fade to their average once they are under a pixel.
// Returns (coverage, share of it that is a louvre's light top edge, share that is a louvre's shaded underside).
const LATTICE_GLSL = /* glsl */ `
uniform float uY0;
varying vec2 vL;
float pulseL(float x, float a, float b, float w) { return (clamp(x + 0.5 * w, a, b) - clamp(x - 0.5 * w, a, b)) / w; }
vec3 latCov(float H, vec2 L, float ax, float ah, vec3 wp) {
  float hb = 235.7, ht = 242.2;
  if (H > 255.0) { hb = H < 264.5 ? 255.4 : (H < 274.8 ? 264.5 : 274.8); ht = H < 264.5 ? 264.5 : (H < 274.8 ? 274.8 : 285.1); }
  else if (H > 243.0) { hb = 243.5; ht = 254.0; }
  float x = abs(L.x), hw = max(L.y, 0.05);
  float b = clamp((H - hb) / (ht - hb), 0.0, 1.0);
  float xd = abs(hw * (2.0 * b - 1.0));
  float sf = (ht - hb) / length(vec2(2.0 * hw, ht - hb));
  float mh = pulseL(hw - x, -0.35, 0.35, ax);   // hips: pale edges that outline each facet (photos 04, 23)
  float m = max(pulseL(x, -0.2, 0.2, ax), pulseL(abs(x - xd) * sf, -0.2, 0.2, ax * sf));
  // Louvres 0.32 m thick and 0.6 m deep: seen from below, each one's shaded underside shows beneath its front edge,
  // so from the street and campus the crown reads nearly solid and darker; level views (photo 23) see through.
  vec3 rv = wp - uCamPos;
  float lo = -0.16 - min(0.6 * abs(rv.y) / max(length(rv.xz), 1.0), 0.24);   // stays inside the 0.8 m cell (<= 70%)
  float xt = (fract(H / 0.8 + 0.325) - 0.5) * 0.8;
  float far = smoothstep(0.3, 0.6, ah / 0.8);
  float tube = mix(pulseL(xt, lo, 0.16, ah), (0.16 - lo) / 0.8, far);
  float hi = mix(pulseL(xt, 0.05, 0.16, ah), 0.1375, far);           // the sunlit top edge
  float un = mix(pulseL(xt, lo, -0.16, ah), (-0.16 - lo) / 0.8, far); // the underside
  float cov = 1.0 - (1.0 - tube) * (1.0 - m) * (1.0 - mh);
  float k = (1.0 - m) * (1.0 - mh) / max(cov, 1e-3);
  return vec3(cov, hi * k + mh / max(cov, 1e-3), un * k);
}`;

// ---------------------------------------------------------------------- body material
function bodyMaterial(THREE, look, Y0) {
  const c = (hex) => glsl(look, hex);
  return look.litMaterial({
    vertexColors: true,
    uniforms: { uC: { value: new THREE.Vector2(CX, CZ) }, uY0: { value: Y0 } },
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: /* glsl */ `
uniform vec2 uC;
uniform float uY0;
varying vec4 vK;
const vec3 GRANITE = ${c('#C6A99B')}, PLINTH = ${c('#6E3A35')}, GLASS = ${c('#1C1D2C')}, SPAND = ${c('#10161C')};
const vec3 SLOTG = ${c('#1E2440')}, WARM = ${c('#FFE2A8')}, STEELC = ${c('#4A4246')}, AMBER = ${c('#F0A848')};
const vec3 SLAT = ${c('#9C8584')};
float pulse(float x, float a, float b, float w) { return (clamp(x + 0.5 * w, a, b) - clamp(x - 0.5 * w, a, b)) / w; }
// Dark glass that mirrors the sky at grazing angles (looking up the face from the plaza).
vec3 sheen(vec3 g, vec3 R, vec3 nn) {
  float k = clamp(-dot(R, nn), 0.0, 1.0);
  vec3 rf = reflect(R, nn);
  vec3 sky = mix(uHorizon, uSkyMid, clamp(rf.y * 1.4 + 0.1, 0.0, 1.0));
  return mix(g, sky, 0.05 + 0.55 * pow(1.0 - k, 4.0));
}`,
    fragmentMain: /* glsl */ `
int kind = int(vK.x + 0.5);
float H = vWorld.y - uY0;
vec2 dd = vWorld.xz - uC;
float U = 0.70710678 * (dd.x - dd.y), V = 0.70710678 * (dd.x + dd.y);
float aU = max(fwidth(U), 1e-4), aV = max(fwidth(V), 1e-4), aH = max(fwidth(H), 1e-4);
float aP = max(fwidth(vK.z), 1e-4), aQ = max(fwidth(vK.w), 1e-4);
vec3 n0 = n;
vec3 R = normalize(vWorld - uCamPos);
float hl = H - vK.y;        // height above the local ground
float glow = 0.0;           // warm window light at night
vec3 gem = vec3(0.0);       // other night light
if (kind == 1 || kind == 2) {
  float nu = n0.x - n0.z, nv = n0.x + n0.z;
  bool onU = abs(nu) > abs(nv);
  float s = onU ? V : U, aw = onU ? aV : aU, as = abs(s);
  float fid = onU ? (nu > 0.0 ? 0.0 : 2.0) : (nv > 0.0 ? 1.0 : 3.0);
  float nn = H < 169.1 ? 11.0 : (H < 212.8 ? 13.4 : 15.7);
  float fl = floor(H / 4.0), fy = H - fl * 4.0;
  vec3 glass = sheen(GLASS, R, n0);
  if (kind == 1) {
    // ---- face: 11 dark-glass strips (0.65 of a 1.55 m bay) between two 2.4 m super-columns, a glazed corner bay
    // outside each super-column above the leg capitals; piers run unbroken, a dark spandrel per 4 m floor
    float sc = H < 212.8 ? 10.3 : 10.1;
    float edge = 27.0 - nn;
    float inner = pulse(as, -(sc - 1.2), sc - 1.2, aw);
    float bay = pulse(as, sc + 1.2, max(edge - 0.45, sc + 1.2), aw) * step(23.5, H);
    float fine = 1.0 - smoothstep(0.3, 0.6, aw / 1.55);
    float gS = pulse(abs(fract(s / 1.55 + 0.5) - 0.5) * 1.55, -0.504, 0.504, aw);
    float sp = pulse(abs(fract((H - 0.6) / 4.0 + 0.5) - 0.5) * 4.0, -0.6, 0.6, aH);
    vec3 gl = mix(glass, SPAND, sp);
    // far away the piers read narrower than their 35% (their sides and the glass beside them fall in shadow)
    vec3 strip = mix(mix(GRANITE, mix(glass, SPAND, 0.3), 0.72), mix(GRANITE, gl, gS), fine);
    float bc = 0.5 * (sc + 1.2 + edge - 0.45);
    vec3 bayC = mix(gl, GRANITE * 0.85, pulse(as - bc, -0.07, 0.07, aw) * fine);
    float zone = step(3.7, hl) * step(H, 229.6);
    albedo = GRANITE;
    albedo = mix(albedo, strip, inner * zone);
    albedo = mix(albedo, bayC, bay * zone);
    float k = floor(s / 1.55 + 0.5);
    float lit = step(0.72, hash2(vec2(floor(k / 3.0) + fid * 61.0, fl + 11.0)));
    float litB = step(0.7, hash2(vec2(floor(s / 2.0) + fid * 37.0 + 100.0, fl + 5.0)));
    glow = zone * (inner * mix(0.72 * 0.7 * 0.28, gS * (1.0 - sp) * lit, fine) + bay * (1.0 - sp) * litB);
  } else {
    // ---- notch wall: granite, one deep punched window per floor centred on the granite part, glazed slot in the
    // last 2 m at the inside corner (the fin is geometry)
    float t = 27.0 - as;
    float slotM = pulse(t, nn - 2.0, 40.0, aw) * step(17.0, H);
    float tc = 0.5 * (nn - 2.0);
    float win = pulse(t, tc - 0.9, tc + 0.9, aw) * pulse(fy, 1.0, 3.0, aH) * step(24.0, H);
    float rev = win * max(pulse(fy, 2.75, 3.2, aH), pulse(t, tc + 0.65, tc + 1.0, aw));   // painted reveal
    vec3 wg = sheen(SLOTG, R, n0);
    albedo = mix(GRANITE, wg, win - rev);
    shadeK *= 1.0 - 0.5 * rev;
    float sm = pulse(abs(fract(H / 4.0 + 0.5) - 0.5) * 4.0, -0.09, 0.09, aH);
    albedo = mix(albedo, mix(wg, GRANITE * 0.55, sm), slotM);
    float cid = (U > 0.0 ? 1.0 : 0.0) + (V > 0.0 ? 2.0 : 0.0);
    glow = (win - rev) * step(0.65, hash2(vec2(fid + 4.0 * cid + 300.0, fl))) + slotM * (1.0 - sm) * step(0.7, hash2(vec2(cid + 200.0, fl))) * 0.8;
  }
  if (hl < 1.2) albedo = PLINTH;
} else if (kind == 0) {
  // ---- flamed granite (caps, legs, capitals, portal walls, arch rings); polished dark red plinth at the ground
  albedo = vColor * (0.94 + 0.1 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.15));
  if (hl < 1.2 && abs(n0.y) < 0.5) albedo = PLINTH;
} else if (kind == 3) {
  // gold: a 0.4 m line along the top of each ledge face (louvre-coloured below it), and the finial collar
  float lt = H < 239.0 ? 235.7 : (H < 249.0 ? 243.5 : (H < 265.0 ? 255.4 : (H < 280.0 ? 275.0 : 286.1)));
  float gline = H > 287.0 ? 1.0 : pulse(H, lt - 0.4, lt + 1.0, aH);
  albedo = mix(SLAT, vColor, gline);
  gem = ${c('#FFD58A')} * 1.6;
} else if (kind == 4) {
  albedo = vColor;                       // steel: ledge tops and undersides, posts
} else if (kind == 5) {
  // ---- dark drum under the base ledge, X-braced between the posts
  float bx = abs(vK.z) / 9.527, by = clamp((H - 230.7) / 4.3, 0.0, 1.0);
  float dm = min(abs(bx - by), abs(bx - (1.0 - by))) * 3.92;
  float br = pulse(dm, -0.15, 0.15, 0.41 * aP + 0.91 * aH);
  albedo = mix(vColor, STEELC, br);
  gem = AMBER * 0.35 * (0.3 + br);
} else if (kind == 6) {
  albedo = vColor;                       // plant inside the pyramid
  gem = ${c('#C07830')} * 0.5;
} else if (kind == 7) {
  albedo = vColor;                       // cream finial, floodlit white at night
  gem = ${c('#F4F1E8')} * 0.8;
} else if (kind == 8) {
  // ---- arched glazing with a gold mullion grid, brass-framed doors
  float a = vK.z, q = vK.w;
  float mg = max(pulse(abs(fract(a / 0.9 + 0.5) - 0.5) * 0.9, -0.05, 0.05, aP), pulse(abs(fract(q / 0.9 + 0.5) - 0.5) * 0.9, -0.05, 0.05, aQ));
  float door = pulse(abs(a), -1.8, 1.8, aP) * pulse(q, -1.0, 3.0, aQ);
  vec3 dc = mix(${c('#1E2228')}, ${c('#B08D57')}, max(pulse(abs(fract(a / 0.9 + 0.5) - 0.5) * 0.9, -0.09, 0.09, aP), pulse(q, 2.85, 3.1, aQ)));
  albedo = mix(mix(sheen(vColor, R, n0), ${c('#D9BC8A')}, mg), dc, door);
  glow = (1.0 - mg) * 0.9;
} else {
  // ---- balustrade: rail and base course, balusters with dark gaps between
  float rail = step(16.8, H) + step(H, 16.15) + step(0.5, n0.y);
  float bal = pulse(abs(fract(vK.z / 0.4 + 0.5) - 0.5) * 0.4, -0.07, 0.07, aP);
  albedo = GRANITE;
  if (rail < 0.5) { albedo = mix(${c('#3A2C28')}, GRANITE, bal); shadeK *= mix(0.6, 1.0, bal); }
}
emissive += WARM * glow * 0.7 * uNight + gem * uNight;`,
  });
}
