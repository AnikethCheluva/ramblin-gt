// Tech Green furniture that reads from the paths and is not drawn by another module (research/culc_green.md):
// the low stone walls (OSM barriers), the stepped gravel terraces of the south grove (g03), the SE hammock bed (g02),
// the flush cistern hatches (g01), the Einstein monument (g11, g12), the Tech Green plaque (g04, location inferred)
// and the GTPD emergency phones (m02). There is no permanent stage (events bring temporary ones), so none is built.
// The lawn is painted by the ground module; lamps, benches, bins and trees come from the trees module (the edge rows
// and the south grove are listed here in ctx.anchors.techGreenTrees for it to plant).
import { geoBuilder, hash } from './culc.js';

export const meta = {
  key: 'tech_green',
  name: 'Tech Green',
  osmIds: [],
  anchor: [0.1, -0.3],
  facts: [
    'Campus quad, dedicated 2011',
    'Over a 1.4 million gallon cistern',
    'Largest open space on campus: room for 10,000',
    'Einstein by Robert Berks sits at the north-west corner',
  ],
};

const PLAIN = 0, STONE = 1, GRANITE = 2, CONCRETE = 3, GRAVEL = 4, MULCH = 5, STEEL = 6, BRONZE = 7, FABRIC = 8, BLUE = 9, PLAQUE = 10;
const EIN = [-48.5, -48.3], EIN_YAW = (125 * Math.PI) / 180;   // facing the lawn (orientation inferred)
const PLAQUE_AT = [-43.2, -61.0];                               // NW path junction (inferred)

export async function build(ctx) {
  const { THREE } = ctx;
  const H = (x, z) => ctx.heightAt(x, z);
  const C = (hex) => ctx.look.lin(hex);
  const col = {
    stone: C('#C4BFB3'), cap: C('#D3CFC5'), concrete: C('#C9C4B8'), coping: C('#D6D2C8'), gravel: C('#BFAE88'),
    mulch: C('#A08C78'), steel: C('#A8A69C'), bronze: C('#8A7A66'), granite: C('#AEAFAD'), dais: C('#3A3A3A'),
    post: C('#1F1F1E'), fabric: C('#D9D0B8'), table: C('#2C302E'), phone: C('#2A2B2D'), blue: C('#3D6FD9'), paper: C('#D8D2C0'),
  };
  const G = geoBuilder();
  const c = ctx.collide;
  const treeless = [];

  // ---------------------------------------------------------------- stone walls (OSM barrier=wall, height 1 m)
  const walls = ctx.world.barriers.filter((b) => b.kind === 'wall' && inGreen(b.pts));
  let wid = 0;
  for (const b of walls) {
    const pts = resample(b.pts, 2.0);
    const n = pts.length / 2, hw = 0.23, cw = 0.28, top = [], low = [];
    for (let i = 0; i < n; i++) { const t = H(pts[i * 2], pts[i * 2 + 1]); top.push(t + 0.92); low.push(t - 0.5); }
    for (let i = 0; i < n - 1; i++) {
      const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[i * 2 + 2], bz = pts[i * 2 + 3];
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l;
      for (const s of [1, -1]) {
        const o = s * hw;
        G.poly([[ax + nx * o, low[i], az + nz * o], [bx + nx * o, low[i + 1], bz + nz * o], [bx + nx * o, top[i + 1], bz + nz * o], [ax + nx * o, top[i], az + nz * o]], [nx * s, 0, nz * s], col.stone, STONE);
        const p = s * cw;   // coping: 5 cm overhang, 8 cm thick
        G.poly([[ax + nx * p, top[i], az + nz * p], [bx + nx * p, top[i + 1], bz + nz * p], [bx + nx * p, top[i + 1] + 0.08, bz + nz * p], [ax + nx * p, top[i] + 0.08, az + nz * p]], [nx * s, 0, nz * s], col.cap, GRANITE);
      }
      G.poly([[ax + nx * cw, top[i] + 0.08, az + nz * cw], [bx + nx * cw, top[i + 1] + 0.08, bz + nz * cw], [bx - nx * cw, top[i + 1] + 0.08, bz - nz * cw], [ax - nx * cw, top[i] + 0.08, az - nz * cw]], [0, 1, 0], col.cap, GRANITE);
    }
    for (const [i, j] of [[0, 1], [n - 1, n - 2]]) {   // end faces
      const x = pts[i * 2], z = pts[i * 2 + 1], dx = x - pts[j * 2], dz = z - pts[j * 2 + 1], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      G.poly([[x - uz * cw, low[i], z + ux * cw], [x + uz * cw, low[i], z - ux * cw], [x + uz * cw, top[i] + 0.08, z - ux * cw], [x - uz * cw, top[i] + 0.08, z + ux * cw]], [ux, 0, uz], col.stone, STONE);
    }
    // colliders: ~4 m pieces, walkable caps
    for (let i = 0; i < n - 1; i += 2) {
      const j = Math.min(i + 2, n - 1), ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[j * 2], bz = pts[j * 2 + 1];
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = (dz / l) * cw, nz = (-dx / l) * cw;
      let t = -1e9, lo = 1e9;
      for (let k = i; k <= j; k++) { t = Math.max(t, top[k] + 0.08); lo = Math.min(lo, low[k]); }
      c.addPolygon(new Float32Array([ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz, ax - nx, az - nz]), { top: t, bottom: lo - 0.5, id: `culc:green-wall${wid++}` });
    }
  }

  // ---------------------------------------------------------------- south grove terraces (g03)
  // Three gravel tiers stepping up toward Skiles Walkway, each fronted by two low concrete steps (g03): a riser, a
  // 0.45 m tread, a second riser, then the gravel. Each 2.875 m segment is level and every riser is 0.15-0.28 m, so a
  // walking player climbs them (walk mode steps up about 0.33 m).
  const X0 = -26, X1 = 20, NX = 16, ZF = [45.5, 50.5, 55.5], DEPTH = 5, SEAT = 0.45;
  const xs = Array.from({ length: NX + 1 }, (_, i) => X0 + ((X1 - X0) * i) / NX);
  const tiers = ZF.map(() => []), treads = ZF.map(() => []);   // gravel and tread heights per segment
  for (let i = 0; i < NX; i++) {
    const a = xs[i], b = xs[i + 1];
    let lo = Math.min(H(a, ZF[0] - 0.4), H(b, ZF[0] - 0.4));
    ZF.forEach((zf, k) => {
      const want = Math.max(H(a, zf + DEPTH), H(b, zf + DEPTH), H(a, zf + 1), H(b, zf + 1)) + 0.06;
      tiers[k][i] = Math.min(Math.max(want, lo + 0.3), lo + 0.56);
      treads[k][i] = (lo + tiers[k][i]) / 2;
      lo = tiers[k][i];
    });
  }
  // vertical concrete face across z at x (bottoms ya at z0 and yb at z1, top y1), facing +x (s 1) or -x (s -1)
  const faceX = (x, z0, z1, ya, yb, y1, s) => G.poly([[x, yb, z1], [x, ya, z0], [x, y1, z0], [x, y1, z1]], [s, 0, 0], col.concrete, CONCRETE);
  ZF.forEach((zf, k) => {
    const zs = zf + SEAT, zb = zf + DEPTH, T = tiers[k], S = treads[k];
    for (let i = 0; i < NX; i++) {
      const a = xs[i], b = xs[i + 1], t = T[i], s = S[i];
      const fa = k ? tiers[k - 1][i] - 0.02 : H(a, zf) - 0.4, fb = k ? tiers[k - 1][i] - 0.02 : H(b, zf) - 0.4;
      G.poly([[a, fa, zf], [b, fb, zf], [b, s, zf], [a, s, zf]], [0, 0, -1], col.concrete, CONCRETE);                  // riser
      G.poly([[a, s, zf], [b, s, zf], [b, s, zs], [a, s, zs]], [0, 1, 0], col.coping, CONCRETE);                      // tread
      G.poly([[a, s - 0.02, zs], [b, s - 0.02, zs], [b, t, zs], [a, t, zs]], [0, 0, -1], col.concrete, CONCRETE);     // riser
      G.poly([[a, t, zs], [b, t, zs], [b, t, zb], [a, t, zb]], [0, 1, 0], col.gravel, GRAVEL);                        // gravel
      if (i < NX - 1) {   // small end faces where the next segment sits higher or lower
        const s2 = S[i + 1], t2 = T[i + 1];
        if (s2 !== s) faceX(b, zf, zs, Math.min(s, s2), Math.min(s, s2), Math.max(s, s2), Math.sign(s - s2));
        if (t2 !== t) faceX(b, zs, zb, Math.min(t, t2), Math.min(t, t2), Math.max(t, t2), Math.sign(t - t2));
      }
      if (k === 2) {   // back lip down to the grade behind the top tier
        const ga = H(a, zb) - 0.3, gb = H(b, zb) - 0.3;
        if (t > Math.min(ga, gb) + 0.35) G.poly([[b, gb, zb], [a, ga, zb], [a, t, zb], [b, t, zb]], [0, 0, 1], col.concrete, CONCRETE);
      }
      c.addPolygon(new Float32Array([a, zf, b, zf, b, zs, a, zs]), { top: s, bottom: H(a, zf) - 2, id: `culc:green-tread${k}_${i}` });
      c.addPolygon(new Float32Array([a, zs, b, zs, b, zb, a, zb]), { top: t, bottom: H(a, zf) - 2, id: `culc:green-tier${k}_${i}` });
    }
    for (const [x, i, sd] of [[X0, 0, -1], [X1, NX - 1, 1]]) {   // tier ends
      faceX(x, zf, zs, H(x, zf) - 0.4, H(x, zs) - 0.4, S[i], sd);
      faceX(x, zs, zb, H(x, zs) - 0.4, H(x, zb) - 0.4, T[i], sd);
    }
  });
  treeless.push(new Float32Array([X0 - 0.6, ZF[0] - 0.6, X1 + 0.6, ZF[0] - 0.6, X1 + 0.6, ZF[2] + DEPTH + 0.4, X0 - 0.6, ZF[2] + DEPTH + 0.4]));
  // Tables with stools on the gravel (g03: about a dozen dark metal sets).
  const tierY = (k, x) => tiers[k][Math.max(0, Math.min(NX - 1, Math.floor(((x - X0) * NX) / (X1 - X0))))];
  const tables = [[0, -19], [0, -5], [0, 9], [1, -14], [1, 1], [1, 15], [2, -21], [2, -8], [2, 5], [2, 16]].map(([k, x], n) => [k, x, ZF[k] + 2.9 + 0.6 * (hash(n, 3) - 0.5)]);
  tables.forEach(([k, x, z], n) => {
    const y = tierY(k, x);
    G.cyl(x, z, 0.05, y, y + 0.72, 6, col.table, PLAIN);
    G.cyl(x, z, 0.46, y + 0.72, y + 0.76, 10, col.table, PLAIN, true);
    for (const a of [0.4 + n, 2.5 + n, 4.6 + n]) {
      const sx = x + Math.cos(a) * 0.85, sy = tierY(k, sx);
      G.cyl(sx, z + Math.sin(a) * 0.85, 0.19, sy, sy + 0.46, 8, col.table, PLAIN, true);
    }
    c.addCircle(x, z, 0.5, { top: y + 0.76, bottom: y - 0.5, id: `culc:green-table${n}`, walkable: false }, 8);
  });

  // ---------------------------------------------------------------- SE hammock bed (g02)
  const hammocks = [[[24.0, 49.0], [28.2, 49.6]], [[30.6, 51.2], [34.8, 50.8]], [[25.0, 54.6], [29.2, 55.0]], [[31.4, 55.6], [35.4, 56.2]]];
  {
    const x0 = 22, x1 = 41, z0 = 45.5, z1 = 58, nx = 9, nz = 6;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const a = x0 + ((x1 - x0) * i) / nx, b = x0 + ((x1 - x0) * (i + 1)) / nx, p = z0 + ((z1 - z0) * j) / nz, q = z0 + ((z1 - z0) * (j + 1)) / nz;
      G.poly([[a, H(a, p) + 0.035, p], [b, H(b, p) + 0.035, p], [b, H(b, q) + 0.035, q], [a, H(a, q) + 0.035, q]], [0, 1, 0], col.mulch, MULCH);
    }
    treeless.push(new Float32Array([x0, z0, x1, z0, x1, z1, x0, z1]));
    hammocks.forEach(([p, q], n) => {
      for (const [x, z] of [p, q]) {
        const y = H(x, z);
        G.cyl(x, z, 0.065, y - 0.4, y + 2.35, 8, col.post, PLAIN, true);
        c.addCircle(x, z, 0.14, { top: y + 2.35, bottom: y - 1, id: `culc:green-hpost${n}`, walkable: false }, 8);
      }
      hammock(G, p, q, H, col.fabric);
    });
  }

  // ---------------------------------------------------------------- cistern hatches, flush with the turf (g01)
  for (const [x, z] of [[31, -50], [28.6, -51.8], [27.3, -50.4], [22, -41], [12, -47.5], [7.5, -36], [26, -29], [-4, -31], [-19, -44]]) {
    const y = H(x, z) + 0.035, ring = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ring.push([x + Math.cos(a) * 0.52, y, z + Math.sin(a) * 0.52]); }
    G.poly(ring, [0, 1, 0], col.steel, STEEL, x, z);
    treeless.push(new Float32Array([x - 0.7, z - 0.7, x + 0.7, z - 0.7, x + 0.7, z + 0.7, x - 0.7, z + 0.7]));   // no tufts through it
  }

  // ---------------------------------------------------------------- Einstein monument (g11, g12)
  einstein(G, H, col, c, treeless);

  // ---------------------------------------------------------------- Tech Green plaque: bronze disc in a radial brick ring (g04)
  {
    const [x, z] = PLAQUE_AT, y = H(x, z) + 0.09, ring = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ring.push([x + Math.cos(a) * 1.65, y, z + Math.sin(a) * 1.65]); }
    G.poly(ring, [0, 1, 0], col.bronze, PLAQUE, x, z);
  }

  // ---------------------------------------------------------------- GTPD emergency phones, NW / NE / SW corners (m02)
  [[-49.6, -65.2], [47.4, -68.8], [-49.6, 68.4]].forEach(([x, z], n) => {
    const y = H(x, z);
    G.box(x - 0.15, x + 0.15, y - 0.3, y + 2.45, z - 0.15, z + 0.15, col.phone, PLAIN, col.phone, PLAIN);
    G.box(x - 0.13, x + 0.13, y + 2.45, y + 2.75, z - 0.13, z + 0.13, col.blue, BLUE, col.phone, PLAIN);
    G.box(x - 0.17, x + 0.17, y + 2.75, y + 2.82, z - 0.17, z + 0.17, col.phone, PLAIN, col.phone, PLAIN);
    G.box(x - 0.16, x + 0.16, y + 1.1, y + 1.55, z - 0.02 - 0.15, z - 0.15, col.blue, BLUE, null);   // call panel
    c.addCircle(x, z, 0.24, { top: y + 2.82, bottom: y - 1, id: `culc:green-phone${n}`, walkable: false }, 8);
  });

  // ---------------------------------------------------------------- mesh
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: { uBrick: { value: ctx.look.linV('#9C5642') }, uConc: { value: ctx.look.linV('#C9C4B8') } },
  });
  const mesh = new THREE.Mesh(G.build(THREE), mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'tech_green';
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);
  // The open turf has no trees (research: interior, north edge; m02, g01, g08), and the strip between the east
  // promenade and CULC gets the planted row below instead of big scatter oaks.
  const lawn = new Float32Array([-34.5, -54.1, 36.4, -53.0, 34.7, 44.5, -36.3, 44.5]);
  lawn.grassOk = true;   // no trees or furniture, but grass tufts do grow (trees.js)
  treeless.push(lawn, new Float32Array([46, -50, 61, -50, 61, 44, 46, 44]));
  ctx.treeless.push(...treeless);

  // Young trees in rows, planted by the trees module exactly as listed in ctx.anchors.techGreenTrees ([x, z, species
  // (0 oak, 1 magnolia), scale] groups; the treeless rings above would otherwise also push them off the lawn edges):
  // rows about 10 m apart inside the east and west lawn edges and between the east promenade and CULC (m02, g08, c03),
  // and the south grove about 6.5 m apart, one row on each terrace's gravel and one behind (g03, g02).
  const tr = [];
  for (const [x, z] of [[37.7, -52], [36.0, -38.5]]) tr.push(x, z, 1, 0.65);   // OSM-mapped, east edge
  for (let z = -28; z <= 43; z += 10) tr.push(37.3, z, 1, 0.65);
  for (let z = -50; z <= 40; z += 10) tr.push(-37.6, z, 1, 0.65);
  for (let z = -45; z <= 35; z += 10) tr.push(55, z, 1, 0.65);
  const segD = (px, pz, [ax, az], [bx, bz]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(px - ax - dx * t, pz - az - dz * t);
  };
  for (const z0 of [ZF[0] + 2.7, ZF[1] + 2.7, ZF[2] + 2.7, 63.3]) for (let x0 = -36; x0 < 40; x0 += 6.5) {
    const x = x0 + 1.5 * (hash(x0, z0) - 0.5), z = z0 + 1.5 * (hash(z0, x0) - 0.5);
    if (tables.some(([, tx, tz]) => Math.hypot(x - tx, z - tz) < 1.6) || hammocks.some(([p, q]) => segD(x, z, p, q) < 1.2)) continue;
    const oak = hash(x, z) < 0.2;   // young trees, crowns about 5-7 m across: the gravel shows between them (g03)
    tr.push(x, z, oak ? 0 : 1, oak ? 0.5 : 0.55 + 0.15 * hash(z, x));
  }
  ctx.anchors.techGreenTrees = new Float32Array(tr);
  return group;
}

// ------------------------------------------------------------------ parts
function inGreen(p) {
  for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i]) > 58 || p[i + 1] < -72 || p[i + 1] > 74) return false;
  return true;
}

function resample(p, step) {
  const out = [p[0], p[1]];
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 1; k <= n; k++) out.push(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n);
  }
  return out;
}

// Hammock: a sagging cloth strip between two posts (8 segments, both faces).
function hammock(G, p, q, H, c) {
  const [ax, az] = p, [bx, bz] = q, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
  const ya = H(ax, az) + 1.55, yb = H(bx, bz) + 1.55, S = 8, pts = [];
  for (let i = 0; i <= S; i++) {
    const t = i / S, sag = 1.0 * Math.sin(Math.PI * t), w = 0.12 + 0.48 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.08) / 0.84)));
    pts.push([ax + dx * t, ya + (yb - ya) * t - sag, az + dz * t, w]);
  }
  for (let i = 0; i < S; i++) {
    const [x0, y0, z0, w0] = pts[i], [x1, y1, z1, w1] = pts[i + 1];
    const q4 = [[x0 - nx * w0, y0 + 0.08 * w0, z0 - nz * w0], [x1 - nx * w1, y1 + 0.08 * w1, z1 - nz * w1], [x1 + nx * w1, y1 + 0.08 * w1, z1 + nz * w1], [x0 + nx * w0, y0 + 0.08 * w0, z0 + nz * w0]];
    G.poly(q4, [0, 1, 0], c, FABRIC);
    G.poly(q4, [0, -1, 0], c, FABRIC);
  }
}

// Seated bronze on a curved three-step granite bench around a dark round dais. Built facing local -z, then turned.
function einstein(G, H, col, c, treeless) {
  const [ex, ez] = EIN, base = H(ex, ez) + 0.04, cs = Math.cos(-EIN_YAW), sn = Math.sin(-EIN_YAW);
  const W = (x, y, z) => [ex + x * cs + z * sn, base + y, ez - x * sn + z * cs];
  const R0 = 2.3, STEP = 0.42, DEPTH = 0.5, A0 = -1.75, A1 = 1.75, SEG = 12;   // arc behind the figure (+z side)
  const at = (r, a, y) => W(Math.sin(a) * r, y, Math.cos(a) * r);
  // plinth below grade and the dark dais
  const dais = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; dais.push(W(Math.cos(a) * (R0 + 0.02), 0.02, Math.sin(a) * (R0 + 0.02))); }
  G.poly(dais, [0, 1, 0], col.dais, PLAIN);
  for (let k = 0; k < 3; k++) {
    const r0 = R0 + DEPTH * k, r1 = R0 + DEPTH * 3, y = STEP * (k + 1), yb = k ? STEP * k : -0.4;
    for (let i = 0; i < SEG; i++) {
      const a = A0 + ((A1 - A0) * i) / SEG, b = A0 + ((A1 - A0) * (i + 1)) / SEG, m = (a + b) / 2;
      const rt = r0 + DEPTH;
      G.poly([at(r0, a, y), at(r0, b, y), at(rt, b, y), at(rt, a, y)], [0, 1, 0], col.granite, GRANITE);
      G.poly([at(r0, a, yb), at(r0, b, yb), at(r0, b, y), at(r0, a, y)], dirW(-Math.sin(m), -Math.cos(m), cs, sn), col.granite, GRANITE);
      if (k === 2) G.poly([at(r1, b, -0.4), at(r1, a, -0.4), at(r1, a, y), at(r1, b, y)], dirW(Math.sin(m), Math.cos(m), cs, sn), col.granite, GRANITE);
    }
    for (const a of [A0, A1]) {   // step ends
      const s = a < 0 ? -1 : 1;
      G.poly([at(r0, a, -0.4), at(r1, a, -0.4), at(r1, a, y), at(r0, a, y)], dirW(s * Math.cos(a), -s * Math.sin(a), cs, sn), col.granite, GRANITE);
    }
    // walkable step collider: the arc band from this step's inner edge to the back
    const ring = [];
    for (let i = 0; i <= SEG; i++) { const a = A0 + ((A1 - A0) * i) / SEG, p = at(r0, a, 0); ring.push(p[0], p[2]); }
    for (let i = SEG; i >= 0; i--) { const a = A0 + ((A1 - A0) * i) / SEG, p = at(r1, a, 0); ring.push(p[0], p[2]); }
    c.addPolygon(new Float32Array(ring), { top: base + y, bottom: base - 1, id: `culc:green-einstein_step${k}` });
  }
  // The figure: a heavy-set seated bronze on the second step, knees forward, papers in the left hand, about 3.4 m
  // from the dais to the crown of the hair (the Washington cast is 12 ft).
  const s = R0 + 0.78, b = col.bronze, L = (p, q, r0, r1, n = 8) => limb(G, W(...p), W(...q), r0, r1, n, b);
  L([0, 0.95, s + 0.08], [0, 2.35, s + 0.3], 0.5, 0.55);                            // torso, leaning back
  L([-0.6, 2.24, s + 0.3], [0.6, 2.24, s + 0.3], 0.24, 0.24);                      // shoulders
  L([0, 2.4, s + 0.28], [0, 2.62, s + 0.22], 0.17, 0.16, 6);                        // neck
  G.blob(...W(0, 2.93, s + 0.16), 0.33, 0.4, 0.34, b, 5);                            // head
  G.blob(...W(0, 3.06, s + 0.3), 0.45, 0.33, 0.42, b, 9);                            // wild hair
  for (const side of [-1, 1]) {
    L([side * 0.3, 1.1, s + 0.02], [side * 0.55, 1.36, s - 1.1], 0.31, 0.24);       // thigh, knees apart
    L([side * 0.55, 1.36, s - 1.1], [side * 0.6, 0.18, s - 1.42], 0.21, 0.15);      // shin
    L([side * 0.6, 0.12, s - 1.36], [side * 0.66, 0.12, s - 1.86], 0.14, 0.12, 6);  // foot
    L([side * 0.64, 2.2, s + 0.3], [side * 0.74, 1.55, s - 0.12], 0.19, 0.16);      // upper arm
  }
  L([-0.74, 1.55, s - 0.12], [-0.55, 1.5, s - 1.0], 0.15, 0.12, 6);                // left forearm to the knee
  L([0.74, 1.55, s - 0.12], [0.62, 1.46, s - 0.86], 0.15, 0.12, 6);                // right forearm
  const sheet = [W(-0.75, 1.42, s - 1.05), W(-0.12, 1.5, s - 1.12), W(-0.08, 1.86, s - 0.95), W(-0.71, 1.78, s - 0.88)];
  G.poly(sheet, dirW(0, -1, cs, sn), col.paper, PLAIN);
  G.poly(sheet, dirW(0, 1, cs, sn), col.paper, PLAIN);
  const fc = W(0, 0, s - 0.6);
  c.addCircle(fc[0], fc[2], 0.95, { top: base + 3.4, bottom: base - 1, id: 'culc:green-einstein', walkable: false }, 10);
  const tr = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; tr.push(ex + Math.cos(a) * (R0 + 1.9), ez + Math.sin(a) * (R0 + 1.9)); }
  treeless.push(new Float32Array(tr));
}
function dirW(x, z, cs, sn) { return [x * cs + z * sn, 0, -x * sn + z * cs]; }

// Tapered tube between two world points (no caps: the ends sit inside other parts).
function limb(G, a, b, r0, r1, sides, c) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u = d.map((v) => v / l);
  const ref = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let e1 = [u[1] * ref[2] - u[2] * ref[1], u[2] * ref[0] - u[0] * ref[2], u[0] * ref[1] - u[1] * ref[0]];
  const l1 = Math.hypot(...e1); e1 = e1.map((v) => v / l1);
  const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
  for (let i = 0; i < sides; i++) {
    const t0 = (i / sides) * Math.PI * 2, t1 = ((i + 1) / sides) * Math.PI * 2, tm = (t0 + t1) / 2;
    const o = (t, r) => [Math.cos(t) * e1[0] * r + Math.sin(t) * e2[0] * r, Math.cos(t) * e1[1] * r + Math.sin(t) * e2[1] * r, Math.cos(t) * e1[2] * r + Math.sin(t) * e2[2] * r];
    const p0 = o(t0, r0), p1 = o(t1, r0), q0 = o(t0, r1), q1 = o(t1, r1), nm = o(tm, 1);
    G.poly([[a[0] + p0[0], a[1] + p0[1], a[2] + p0[2]], [a[0] + p1[0], a[1] + p1[1], a[2] + p1[2]], [b[0] + q1[0], b[1] + q1[1], b[2] + q1[2]], [b[0] + q0[0], b[1] + q0[1], b[2] + q0[2]]], nm, c, BRONZE);
  }
}

// ------------------------------------------------------------------ shader
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
uniform vec3 uBrick, uConc;
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float u = abs(n.x) > abs(n.z) ? P.z : P.x;
float au = max(fwidth(u), 1e-4), ay = max(fwidth(P.y), 1e-4);
vec3 base = vColor;
albedo = base;
if (kind < 0.5) {
  albedo = base * (0.95 + 0.08 * vnoise(P.xz * 0.9 + P.y));
} else if (kind < 1.5) {
  // ashlar: 0.3 m courses of 0.55-0.95 m blocks, light mortar, per-block tint
  float row = floor(P.y / 0.3), bu = u / 0.75 + 0.5 * mod(row, 2.0) + 0.3 * hash2(vec2(row, 7.0));
  float j = max(thin(gridD(P.y, 0.3), 0.007, ay), thin(gridD(bu, 1.0) * 0.75, 0.007, au));
  albedo = base * (0.86 + 0.22 * hash2(vec2(floor(bu), row))) * (0.94 + 0.1 * vnoise(vec2(u, P.y) * 3.0));
  albedo = mix(albedo, base * 1.12, j * clamp(0.02 / max(au, ay), 0.0, 1.0));
} else if (kind < 2.5) {
  // granite: fine salt-and-pepper speckle, faded when sub-pixel
  float f = clamp(0.03 / max(fwidth(P.x) + fwidth(P.z) + ay, 1e-4) - 0.3, 0.0, 1.0);
  float sp = hash2(floor(P.xz * 40.0 + P.y * 37.0));
  albedo = base * (0.96 + 0.08 * vnoise(P.xz * 2.0 + P.y)) * mix(1.0, 0.92 + 0.14 * sp, f);
} else if (kind < 3.5) {
  // concrete: saw-cut joints every 1.5 m, faint mottling
  float jj = thin(gridD(u, 1.5), 0.006, au) * step(abs(n.y), 0.5) + thin(gridD(P.x, 1.5), 0.006, max(fwidth(P.x), 1e-4)) * step(0.5, n.y);
  albedo = base * (0.92 + 0.12 * fbm3(P.xz * 0.6 + P.y)) * (1.0 - 0.3 * jj);
} else if (kind < 4.5) {
  // decomposed granite gravel
  float f = clamp(0.05 / max(fwidth(P.x) + fwidth(P.z), 1e-4) - 0.3, 0.0, 1.0);
  albedo = base * (0.9 + 0.18 * fbm3(P.xz * 0.5)) * mix(1.0, 0.82 + 0.3 * hash2(floor(P.xz * 25.0)), f);
} else if (kind < 5.5) {
  // shredded bark mulch: dark chips, a lighter dry cast
  float f = clamp(0.06 / max(fwidth(P.x) + fwidth(P.z), 1e-4) - 0.3, 0.0, 1.0);
  float ch = hash2(floor(vec2(P.x * 9.0 + P.z * 3.0, P.z * 14.0 - P.x * 2.0)));
  float ch2 = hash2(floor(vec2(P.x * 4.0 - P.z * 6.0, P.z * 5.0 + P.x * 7.0)) + 17.0);
  albedo = base * (0.78 + 0.4 * fbm3(P.xz * 0.35)) * mix(1.0, 0.6 + 0.45 * ch + 0.25 * ch2, f);
  albedo = mix(albedo, base * vec3(1.25, 1.15, 1.0), 0.3 * smoothstep(0.55, 0.8, fbm3(P.xz * 0.9 + 4.0)));
} else if (kind < 6.5) {
  // pale galvanised hatch lid in a dark recessed rim, a faint inner ring (vK.yz = centre)
  float r = length(P.xz - vK.yz);
  float fr = max(fwidth(r), 1e-4);
  float gap = thin(abs(r - 0.47), 0.05, fr);
  float ring = thin(abs(r - 0.25), 0.012, fr);
  albedo = base * (1.0 - 0.2 * ring) * (0.9 + 0.15 * vnoise(P.xz * 18.0));
  albedo = mix(albedo, vec3(0.023), gap);   // dark recessed rim (g01)
} else if (kind < 7.5) {
  // rough cast bronze: lumpy highlights, dark hollows, a little green-brown patina
  float rough = fbm3(P.xz * 5.0 + vec2(P.y * 4.3, -P.y * 3.1));
  albedo = base * (0.55 + 0.75 * rough);
  albedo = mix(albedo, vec3(0.16, 0.16, 0.11), 0.25 * smoothstep(0.55, 0.75, fbm3(P.zx * 1.7 + P.y * 1.3)));
} else if (kind < 8.5) {
  // hammock cloth: woven stripes along the length
  albedo = base * (0.9 + 0.1 * step(0.5, fract(u * 3.0)));
} else if (kind < 9.5) {
  // blue emergency light
  albedo = base;
  emissive += vec3(0.25, 0.45, 1.0) * (0.25 + 1.4 * uNight);
} else {
  // plaque: bronze disc with a ring of raised letters, radial brick ring, concrete outside (vK.yz = centre)
  vec2 d = P.xz - vK.yz;
  float r = length(d), a = atan(d.y, d.x), fr = max(fwidth(r), 1e-4);
  vec3 bz = vec3(0.26, 0.2, 0.13) * (0.85 + 0.3 * vnoise(d * 30.0));
  float letters = step(0.33, r) * step(r, 0.48) * step(0.45, hash2(vec2(floor(a * 22.0), floor(r * 30.0))));
  bz = mix(bz, vec3(0.62, 0.55, 0.42), letters * 0.8);
  float rowR = floor((r - 0.6) / 0.21), bc = floor(a * r / 0.2 + rowR * 0.5);
  vec3 br = uBrick * (0.85 + 0.3 * hash2(vec2(bc, rowR)));
  float mj = max(thin(gridD(r - 0.6, 0.21), 0.006, fr), thin(gridD(a * r / 0.2 + rowR * 0.5, 1.0) * 0.2, 0.006, max(fwidth(a * r), 1e-4)));
  br = mix(br, uConc * 0.9, mj);
  albedo = r < 0.58 ? bz : r < 1.6 ? br : uConc * (0.95 + 0.08 * vnoise(d * 4.0));
}
`;
