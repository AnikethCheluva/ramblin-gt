// Campus public art: the outdoor sculptures, statues and murals from research/sculptures.md that no other landmark
// builds (Einstein, Griffin, the Campanile, Pathway of Progress, the GT letters, the Pride staircase and Crown live
// in their own files). Positions are the GT campus-map pins / OSM nodes (+-5 m); a work whose pin sits on a path is
// nudged off it, and a work with no known facing turns toward its nearest walk.
// One material (the kind of surface is a vertex attribute, the murals sample one canvas atlas), one merged mesh per
// site cluster (works within 90 m share one, so the far ones are culled) plus an additive mesh for the cluster's night
// uplight pools. Statues are blocky low-poly figures in bronze or granite.

const D = Math.PI / 180;
const ring = (x, z, r, n = 10) => {
  const a = [];
  for (let i = 0; i < n; i++) a.push(+(x + r * Math.cos((i / n) * 2 * Math.PI)).toFixed(2), +(z - r * Math.sin((i / n) * 2 * Math.PI)).toFixed(2));
  return a;
};

// key: [name, sub (artist, year), x, z, heading deg (null: face the nearest walk), clearance radius, nudge off paths]
const WORKS = {
  koan: ['Koan', 'John Portman, 2020', 74.7, -93.6, 0, 4.4, false],
  cinch: ['Cinch', 'Adam Garey, 2013', -500, 19, 20, 1.2, true],
  within: ['Without Within', 'Robert Winkler, 2017', -34, -691, 30, 1.9, true],
  rice: ['Homer Rice', 'Statue by Don and Teena Haugen, 2021', 331.6, 336.5, 105, 0, false],
  heisman: ['John Heisman', 'Statue by William McVey', 331.6, 343.5, 105, 0, false],
  dodd: ['Bobby Dodd', 'Statue by Don and Teena Haugen, 2012', 372.4, 96.7, 0, 1.4, false],
  callaway: ['Callaway Plaza obelisk', 'Fuller E. Callaway Jr. memorial', 416, 110, 0, 0.9, false],
  rosa: ['Rosa Parks: Continuing the Conversation', 'Martin Dawe, 2018', 207, 201, null, 2.3, true],
  pioneers: ['The Three Pioneers', 'Martin Dawe, 2019', 183, 175, null, 3.0, true],
  squirt: ['Squirt', 'John Clement, 2013', 4, 83, 0, 1.3, true],
  untitled: ['Untitled', 'Terrence Karpowicz, 2013', -15, 102, 0, 0.9, true],
  tumpkin: ['Big Red Tumpkin', 'Verina Baxter, 2013', 65, -233, null, 1.9, true],
  tux: ['Tux', 'Isaac Duncan III, 2013', 55, -476, null, 0.9, true],
  ohd: ["Oh'd", 'Bret Price, 2013', 68, -139, null, 0.9, true],
  watchtower: ['Watchtower', 'Mike Roig, kinetic', -334, -139, 0, 1.2, true],
  mvm: ['Mercury, Venus, Mars', 'Peter Lundberg, 2013', -299, -166, null, 1.3, true],
  rim: ['Rim', 'William Tucker, 1981', -433, -302, null, 2.3, true],
  veil: ['The Veil: Women in Architecture', 'Emily Wirt and Stephanie Wright, 2018', -331, -192, null, 2.5, true],
  ovation: ['Ovation', 'Barbara Rowlett-Rheingrover, 1995', -165, 51, null, 1.6, true],
  because: ['Because of You', 'Josh Garber, 2018', -111, -723, 0, 1.3, true],
  poly: ['Poly', 'Julian Voss-Andreae, 2017', -69, -717, null, 1.5, true],
  aceso: ['Macrophage "Aceso"', 'Josh Garber, 2018', -154, -736, 0, 1.4, true],
  iaso: ['Macrophage "Iaso"', 'Josh Garber, 2018', -122, -750, 70, 1.4, true],
  merge: ['Merge', 'Mural by Cinta Vidal, 2021', 866, -127, 0, 0, false],
  microgrid: ['Smart Energy Lab', 'Mural by George F. Baker III, 2021', 684.6, -111, 0, 0, false],
  culture: ['Culture of Inclusion', 'Mural by Fabian Williams, 2021', 62, 78.5, 0, 0, false],
};

export const meta = {
  key: 'sculptures',
  name: 'Campus public art',
  osmIds: [],          // the OSM statue nodes (Koan, Bobby Dodd) draw nothing on their own
  anchor: [74.7, -93.6],
  keepNames: true,     // no area label for the whole set; each work is named on its own (names below)
  facts: [
    'Over twenty outdoor works line the campus walks',
    'Koan by John Portman rises nearly 40 ft north of the CULC',
    'Many pieces arrived in 2013; the Merge mural covers a Coda wall',
  ],
  names: Object.entries(WORKS).map(([k, [name, sub, x, z, , r]]) => ({ name, sub,
    ring: k === 'merge' ? ring(866, -134, 9) : k === 'microgrid' ? ring(681, -111, 6) : ring(x, z, Math.max(2.5, r + 1)) })),
};

// Surface kinds (aK.x).
const MATTE = 0, PAINT = 1, POLISH = 2, BRONZE = 3, RUST = 4, STONE = 5, MURAL = 6, BRUSH = 7, LAMP = 8, SCALES = 9, SPIKY = 10, LATTICE = 11;

let pools = [];

export async function build(ctx) {
  const { THREE, look, collide } = ctx;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const G = ctx.ground;
  const gy = (x, z) => (G && G.visibleAt ? G.visibleAt(x, z) : ctx.heightAt(x, z));
  const parts = [], poolQuads = [];

  // ---------------------------------------------------------------- placement: off the paths, facing a walk
  const roads = ctx.world.roads.filter((r) => !r.tunnel && !r.bridge);
  function nearestRoad(x, z) {
    let best = null;
    for (const r of roads) {
      const p = r.pts;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az;
        if (Math.abs(ax - x) > 80 && Math.abs(p[i + 2] - x) > 80) continue;
        if (Math.abs(az - z) > 80 && Math.abs(p[i + 3] - z) > 80) continue;
        const L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
        const qx = ax + t * dx, qz = az + t * dz, d = Math.hypot(x - qx, z - qz) - r.width / 2;
        if (!best || d < best.d) best = { d, qx, qz, r };
      }
    }
    return best;
  }
  const site = {};
  for (const [k, w] of Object.entries(WORKS)) {
    let [, , x, z, h, r, nudge] = w;
    if (nudge) for (let it = 0; it < 4; it++) {
      const n = nearestRoad(x, z);
      if (!n || n.d >= r + 0.4) break;
      const dx = x - n.qx, dz = z - n.qz, L = Math.hypot(dx, dz) || 1;
      x += (dx / L) * (r + 0.5 - n.d); z += (dz / L) * (r + 0.5 - n.d);
    }
    if (h === null) { const n = nearestRoad(x, z); h = n ? Math.atan2(n.qx - x, -(n.qz - z)) / D : 0; }
    site[k] = { x, z, h };
  }

  // ---------------------------------------------------------------- geometry writer
  // W: the current frame (local -> world). Local models face -z (north) at rest, like everything else here.
  let W = new THREE.Matrix4(), base = 0, upl = 0, uplH = 1, spin = 0;
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const _v = new THREE.Vector3(), _c = new THREE.Color();
  const local = (at = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) =>
    new THREE.Matrix4().compose(_p.set(at[0], at[1], at[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2], rot[3] || 'XYZ')), _s.set(scl[0], scl[1], scl[2]));
  function frame(m, fn) { const old = W; W = old.clone().multiply(m); fn(); W = old; }
  // A work: frame at (x, ground, z) turned to heading h (deg).
  function work(k, fn, o = {}) {
    const s = site[k], y = o.y ?? gy(s.x, s.z);
    base = y; upl = o.upl || 0; uplH = o.uplH || 3;
    W = local([s.x, y, s.z], [0, -s.h * D, 0]);
    fn(s, y);
    upl = 0;
  }
  function add(geo, hex, kind, m = null, uvRect = null) {
    if (m) geo.applyMatrix4(m);
    geo.applyMatrix4(W);
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const n = geo.attributes.position.count, pos = geo.attributes.position.array;
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    if (uvRect) {
      const uv = geo.attributes.uv.array;
      for (let i = 0; i < n; i++) { uv[i * 2] = uvRect[0] + uv[i * 2] * (uvRect[2] - uvRect[0]); uv[i * 2 + 1] = uvRect[1] + uv[i * 2 + 1] * (uvRect[3] - uvRect[1]); }
    }
    const c = look.lin(hex), col = new Float32Array(n * 3), ak = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      ak[i * 3] = kind;
      ak[i * 3 + 1] = upl ? upl * Math.max(0.12, 1 - Math.max(0, pos[i * 3 + 1] - base) / uplH) : 0;
      ak[i * 3 + 2] = spin;
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aK', new THREE.Float32BufferAttribute(ak, 3));
    parts.push(geo);
  }
  // primitives, local coordinates, centred on `at`
  const box = (w, h, d, at, hex, kind, rot) => add(new THREE.BoxGeometry(w, h, d), hex, kind, local(at, rot));
  const cyl = (rt, rb, h, seg, at, hex, kind, rot, scl) => add(new THREE.CylinderGeometry(rt, rb, h, seg), hex, kind, local(at, rot, scl));
  const sph = (r, at, hex, kind, scl = [1, 1, 1], ws = 10, hs = 7) => add(new THREE.SphereGeometry(r, ws, hs), hex, kind, local(at, [0, 0, 0], scl));
  const torus = (R, r, at, rot, hex, kind, rs = 5, ts = 24, arc = 2 * Math.PI) => add(new THREE.TorusGeometry(R, r, rs, ts, arc), hex, kind, local(at, rot));
  // a square bar from a to b (w across, d deep), or a round rod
  const _y = V3(0, 1, 0);
  function along(a, b) {
    const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(_y, d.normalize());
    return { L, m: new THREE.Matrix4().compose(V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, V3(1, 1, 1)) };
  }
  const bar = (a, b, w, d, hex, kind) => { const { L, m } = along(a, b); add(new THREE.BoxGeometry(w, L, d), hex, kind, m); };
  const rod = (a, b, r, hex, kind, seg = 6, r2 = r) => { const { L, m } = along(a, b); add(new THREE.CylinderGeometry(r2, r, L, seg, 1), hex, kind, m); };

  // Sweep a rectangle (w across, t thick) along a smooth curve. wdir(u, T) gives the width direction.
  function ribbon(pts, w, t, wdir, seg = 40, closed = false) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), closed, 'centripetal');
    const P = [], N = [], I = [];
    const T = V3(), A = V3(), B = V3(), c = V3();
    const ns = closed ? seg : seg + 1;
    for (let i = 0; i < ns; i++) {
      const u = i / seg;
      curve.getPointAt(u, c); curve.getTangentAt(u, T);
      A.copy(wdir(u, T, c)); A.addScaledVector(T, -A.dot(T)).normalize();
      B.crossVectors(T, A).normalize();
      const hw = (typeof w === 'function' ? w(u) : w) / 2, ht = t / 2;
      // 4 faces x 2 verts: +B, -B, +A, -A
      for (const [n, e, off, span] of [[B, A, ht, hw], [B.clone().negate(), A, ht, hw], [A, B, hw, ht], [A.clone().negate(), B, hw, ht]]) {
        const o = c.clone().addScaledVector(n, off);
        for (const sg of [-1, 1]) { const p = o.clone().addScaledVector(e, sg * span); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); }
      }
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 8, b = ((i + 1) % ns) * 8;
      for (let f = 0; f < 4; f++) I.push(a + f * 2, b + f * 2, b + f * 2 + 1, a + f * 2, b + f * 2 + 1, a + f * 2 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setIndex(I);
    // flip any triangle whose winding disagrees with its normal (faces were written without caring)
    const ix = g.index.array, pa = g.attributes.position.array, na = g.attributes.normal.array;
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, d] = [ix[i], ix[i + 1], ix[i + 2]];
      const ux = pa[b * 3] - pa[a * 3], uy = pa[b * 3 + 1] - pa[a * 3 + 1], uz = pa[b * 3 + 2] - pa[a * 3 + 2];
      const vx = pa[d * 3] - pa[a * 3], vy = pa[d * 3 + 1] - pa[a * 3 + 1], vz = pa[d * 3 + 2] - pa[a * 3 + 2];
      if ((uy * vz - uz * vy) * na[a * 3] + (uz * vx - ux * vz) * na[a * 3 + 1] + (ux * vy - uy * vx) * na[a * 3 + 2] < 0) { ix[i + 1] = d; ix[i + 2] = b; }
    }
    return g;
  }
  // A tube of varying radius r(u, angle) along a smooth curve, end caps closed.
  function tubeVar(pts, r, seg = 24, rad = 8) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), false, 'centripetal');
    const fr = curve.computeFrenetFrames(seg, false);
    const P = [], I = [], c = V3();
    for (let i = 0; i <= seg; i++) {
      const u = i / seg; curve.getPointAt(u, c);
      for (let j = 0; j < rad; j++) {
        const a = (j / rad) * 2 * Math.PI, rr = r(u, a);
        const n = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
        P.push(c.x + n.x * rr, c.y + n.y * rr, c.z + n.z * rr);
      }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) {
      const a = i * rad + j, b = i * rad + ((j + 1) % rad), d = a + rad, e = b + rad;
      I.push(a, d, b, b, d, e);
    }
    const s0 = P.length / 3; curve.getPointAt(0, c); P.push(c.x, c.y, c.z);
    const s1 = s0 + 1; curve.getPointAt(1, c); P.push(c.x, c.y, c.z);
    for (let j = 0; j < rad; j++) { const jn = (j + 1) % rad; I.push(s0, j, jn, s1, seg * rad + jn, seg * rad + j); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    // outward check on the middle ring: flip all if the normals point in
    const mid = (seg >> 1) * rad, pa = g.attributes.position.array, na = g.attributes.normal.array;
    curve.getPointAt(0.5, c);
    if ((pa[mid * 3] - c.x) * na[mid * 3] + (pa[mid * 3 + 1] - c.y) * na[mid * 3 + 1] + (pa[mid * 3 + 2] - c.z) * na[mid * 3 + 2] < 0) {
      const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
      g.computeVertexNormals();
    }
    return g;
  }
  // a square-section tapered post (half-widths at top and bottom), depth scaled by dz
  const taper = (ht, hb, h, at, hex, kind, rot, dz = 1) =>
    add(new THREE.CylinderGeometry(ht * Math.SQRT2, hb * Math.SQRT2, h, 4).rotateY(Math.PI / 4).scale(1, 1, dz), hex, kind, local(at, rot));
  const lathe = (prof, seg, at, hex, kind) => add(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg), hex, kind, local(at));
  // a raised round pad (top at y, h deep), and a bed (mulch, gravel, pavers) draped 4 cm over the ground
  const disc = (r, y, h, hex, kind, seg = 20, at = [0, 0]) => cyl(r, r, h, seg, [at[0], y - h / 2, at[1]], hex, kind);
  function bed(r, hex, kind = MATTE, seg = 24, lift = 0.04) {
    const g = new THREE.RingGeometry(0.01, r, seg, Math.max(2, Math.ceil(r / 1.5))).rotateX(-Math.PI / 2), pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      _v.set(pa.getX(i), 0, pa.getZ(i)).applyMatrix4(W);
      pa.setXYZ(i, _v.x, gy(_v.x, _v.z) + lift, _v.z);
    }
    const old = W, u = upl; W = new THREE.Matrix4(); upl = 0; add(g, hex, kind); W = old; upl = u;
  }
  const pool = (lx, lz, r, y) => { _v.set(lx, y || 0, lz).applyMatrix4(W); poolQuads.push(_v.x, (y ? _v.y : gy(_v.x, _v.z)) + 0.06, _v.z, r); };
  const fixture = (lx, lz, aim, y = 0) => {
    const u = upl; upl = 0;
    box(0.18, 0.12, 0.18, [lx, y + 0.06, lz], '#2B2D2F', MATTE, [0, aim, 0]); box(0.12, 0.02, 0.12, [lx, y + 0.125, lz], '#FFE2A8', LAMP);
    upl = u; pool(lx, lz, 1.6, y);
  };

  // ---------------------------------------------------------------- blocky figures
  // Built for a 1.8 m person, feet (or seat) at the origin, facing -z; frame() scales them. o.c: colours.
  function figure(pose, o = {}) {
    const k = o.kind ?? BRONZE, c = o.c || {};
    const skin = c.skin || '#7A5A3C', top = c.top || skin, low = c.low || top, shoe = c.shoe || low, hair = c.hair || skin;
    const sh = o.seat || 0.45;
    let J;
    if (pose === 'stand' || pose === 'walk') {
      const wk = pose === 'walk' ? 1 : 0;
      J = {
        fL: [0.11, 0, -0.26 * wk], kL: [0.11, 0.5, -0.14 * wk], hL: [0.1, 0.92, 0],
        fR: [-0.11, 0, 0.24 * wk], kR: [-0.11, 0.49, 0.1 * wk], hR: [-0.1, 0.92, 0],
        pel: 0.95, t0: 0.98, t1: 1.46, lean: 0,
        sL: [0.21, 1.42, 0], eL: [0.25, 1.15, 0.08 * wk], wL: [0.25, 0.88, 0.16 * wk],
        sR: [-0.21, 1.42, 0], eR: [-0.25, 1.15, -0.08 * wk], wR: [-0.25, 0.88, -0.16 * wk],
      };
    } else if (pose === 'seat') {
      J = {
        fL: [0.12, 0, -0.46], kL: [0.12, sh + 0.06, -0.42], hL: [0.1, sh + 0.1, 0.04],
        fR: [-0.12, 0, -0.46], kR: [-0.12, sh + 0.06, -0.42], hR: [-0.1, sh + 0.1, 0.04],
        pel: sh + 0.12, t0: sh + 0.16, t1: sh + 0.64, lean: 0,
        sL: [0.21, sh + 0.6, 0.02], eL: [0.24, sh + 0.34, -0.02], wL: [0.12, sh + 0.2, -0.3],
        sR: [-0.21, sh + 0.6, 0.02], eR: [-0.24, sh + 0.34, -0.02], wR: [-0.12, sh + 0.2, -0.3],
      };
    } else if (pose === 'kneel') {   // right knee down, left knee up, hands on the left knee
      J = {
        fL: [0.13, 0, -0.46], kL: [0.13, 0.52, -0.5], hL: [0.1, 0.55, -0.02],
        fR: [-0.12, 0.05, 0.5], kR: [-0.12, 0.06, 0.12], hR: [-0.1, 0.55, 0.04],
        pel: 0.55, t0: 0.58, t1: 1.05, lean: -0.18,
        sL: [0.21, 1.0, -0.16], eL: [0.22, 0.62, -0.42], wL: [0.06, 0.6, -0.56],
        sR: [-0.21, 1.0, -0.16], eR: [-0.18, 0.62, -0.4], wR: [0.02, 0.62, -0.58],
      };
    } else {                         // 'ground': sitting on the ground, legs folded to her left, leaning on the right hand
      J = {
        fL: [0.32, 0.06, 0.05], kL: [0.34, 0.12, -0.42], hL: [0.1, 0.13, 0],
        fR: [0.1, 0.05, 0.12], kR: [0.12, 0.1, -0.46], hR: [-0.1, 0.13, 0],
        pel: 0.16, t0: 0.2, t1: 0.68, lean: 0.02,
        sL: [0.21, 0.64, 0], eL: [0.27, 0.42, -0.1], wL: [0.26, 0.22, -0.3],
        sR: [-0.21, 0.64, 0], eR: [-0.3, 0.38, 0.04], wR: [-0.36, 0.02, 0.1],
      };
    }
    const tw = o.slim ? 0.38 : 0.44;
    // legs, feet
    const lw = o.skirt && pose !== 'stand' ? 0.2 : 0.17;
    bar(J.hL, J.kL, lw, lw, low, k); bar(J.kL, J.fL, 0.15, 0.15, low, k);
    bar(J.hR, J.kR, lw, lw, low, k); bar(J.kR, J.fR, 0.15, 0.15, low, k);
    for (const f of [J.fL, J.fR]) box(0.12, 0.08, 0.26, [f[0], f[1] + 0.04, f[2] - 0.06], shoe, k);
    if (o.skirt && pose === 'stand') cyl(0.17, 0.24, 0.5, 6, [0, 0.7, 0], low, k);
    // pelvis, torso (tapered), neck, head
    box(0.34, 0.2, 0.22, [0, J.pel, J.lean * 0.3], low, k);
    const tm = (J.t0 + J.t1) / 2, th = J.t1 - J.t0;
    taper(tw / 2, tw * 0.42, th, [0, tm, J.lean], top, k, [J.lean * 0.6, 0, 0], 0.58);
    if (o.tie) box(0.07, th * 0.6, 0.02, [0, J.t1 - th * 0.35, J.lean - 0.135], o.tie, k);
    box(0.09, 0.07, 0.09, [0, J.t1 + 0.04, J.lean], skin, k);
    const hy = J.t1 + 0.17, hz = J.lean * 1.4;
    box(0.2, 0.24, 0.22, [0, hy, hz], skin, k);
    box(0.05, 0.05, 0.04, [0, hy - 0.02, hz - 0.12], skin, k);   // nose
    if (o.hair === 'bun') { box(0.22, 0.08, 0.24, [0, hy + 0.12, hz + 0.01], hair, k); sph(0.07, [0, hy + 0.1, hz + 0.14], hair, k); }
    else if (o.hair === 'cap') { box(0.23, 0.07, 0.24, [0, hy + 0.13, hz], hair, k); box(0.2, 0.025, 0.1, [0, hy + 0.1, hz - 0.15], hair, k); }
    else box(0.21, 0.05, 0.23, [0, hy + 0.12, hz + 0.005], hair, k);
    // arms, hands
    const aw = 0.135;
    bar(J.sL, J.eL, aw, aw, top, k); bar(J.eL, J.wL, 0.115, 0.115, o.sleeve || top, k);
    bar(J.sR, J.eR, aw, aw, top, k); bar(J.eR, J.wR, 0.115, 0.115, o.sleeve || top, k);
    for (const w of [J.wL, J.wR]) box(0.1, 0.12, 0.1, [w[0], w[1] - 0.04, w[2]], skin, k);
    box(tw + 0.04, 0.12, 0.22, [0, J.t1 - 0.04, J.lean], top, k);    // shoulders
    return J;
  }

  // ================================================================ 1. Koan
  work('koan', (s, y) => {
    const DY = 0.6;
    bed(6.2, '#9C5B45', MATTE, 40);                                      // brick paver circle
    for (const [r, y] of [[4.25, 0.2], [3.85, 0.4], [3.45, 0.6]]) disc(r, y, y + 0.3, '#3E4043', STONE, 32);   // 3-step charcoal granite dais
    for (const [x, z] of [[-1.5, 1.0], [1.6, -1.0], [-1.9, -1.2], [1.8, 1.3]]) box(0.35, 0.5, 0.35, [x, DY + 0.25, z], '#4E5357', BRUSH);   // steel feet
    const C = [0.8, DY + 8.4, 0];
    const around = (amp, k, ph) => (u, T, p) => {
      const L = Math.hypot(p.x, p.z) || 1, R = V3(p.x / L, 0, p.z / L);
      const side = V3().crossVectors(T, R).normalize(), f = amp * Math.sin(k * u + ph);
      return side.multiplyScalar(Math.cos(f)).addScaledVector(R, Math.sin(f));
    };
    const WH = '#F3F2EC';
    const old = W; W = W.clone().multiply(local([0, 0, 0], [0, 0, 0], [1.45, 1, 1.45]));   // the knot spreads about 9 m
    // upper loop: a broad twisting band around a round hole
    const U = V3(0.94, 0, 0.34), Vv = V3(0, 1, 0), Nn = V3().crossVectors(U, Vv);
    const loop = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; loop.push([C[0] + 2.1 * (Math.cos(a) * U.x), C[1] + 2.1 * Math.sin(a), C[2] + 2.1 * Math.cos(a) * U.z]); }
    add(ribbon(loop, (u) => 1.9 + 0.6 * Math.sin(u * 2 * Math.PI), 0.08, (u, T, p) => {
      const R = V3(p.x - C[0], p.y - C[1], p.z - C[2]).normalize(), f = 0.45 * Math.sin(u * 2 * Math.PI + 0.6);
      return R.multiplyScalar(Math.cos(f)).addScaledVector(Nn, Math.sin(f));
    }, 56, true), WH, PAINT);
    const Y = (p) => [p[0], p[1] + DY, p[2]];
    add(ribbon([[-1.5, 0.4, 1.0], [-0.6, 1.6, 1.9], [1.6, 3.0, 1.2], [2.0, 4.6, -0.8], [0.3, 5.8, -1.6], [-1.6, 6.6, -0.4], [-1.0, 7.5, 0.9], [0.8, 6.6, 0.4]].map(Y),
      (u) => 2.2 - 0.8 * u, 0.1, around(0.8, 1.8, 0.3), 56), WH, PAINT);
    add(ribbon([[1.6, 0.4, -1.0], [2.5, 1.6, 0.4], [0.6, 2.9, 1.8], [-1.7, 4.1, 1.0], [-2.3, 5.6, -0.7], [-0.6, 7.0, -1.7], [1.7, 8.4, -1.2], [2.7, 9.6, 0.2]].map(Y),
      (u) => 2.0 - 0.5 * u, 0.1, around(0.7, 1.6, 1.4), 56), WH, PAINT);
    // flared lower skirt with curled edges about 1.5 m up
    add(ribbon([[-1.9, 0.4, -1.2], [-2.9, 1.5, -0.3], [-1.6, 1.2, -2.4], [0.9, 1.6, -2.6], [2.9, 2.0, -1.0], [2.3, 2.8, 1.4]].map(Y),
      (u) => 1.2 + 0.6 * Math.sin(u * Math.PI), 0.09, around(0.6, 2, 0), 40), WH, PAINT);
    // the upper swoop on the left that crowns the knot
    add(ribbon([[-1.0, 6.4, 0.9], [-2.8, 8.0, 0.5], [-2.6, 10.2, -0.5], [-0.8, 11.3, -0.4], [0.6, 10.8, 0.2], [1.2, 10.4, 0.3]].map(Y),
      (u) => 1.8 - 0.6 * u, 0.1, around(0.8, 1.7, 2.2), 44), WH, PAINT);
    W = old;
    for (const [x, z, a] of [[3.6, 3.6, 0.8], [-3.6, 3.6, -0.8], [0, -5.0, 3.1]]) fixture(x, z, a);
    for (const [r, t] of [[4.25, 0.2], [3.85, 0.4], [3.45, 0.6]]) collide.addCircle(s.x, s.z, r, { top: y + t, bottom: y - 1, id: `sculptures:koan-dais${t}` }, 24);
    collide.addCircle(s.x, s.z, 2.6, { top: y + 12, bottom: y + 0.6, id: 'sculptures:koan', walkable: false }, 12);
  }, { upl: 0.45, uplH: 11 });

  // ================================================================ 2. Cinch: weathering-steel blades gathered by a block
  work('cinch', (s) => {
    const RU = '#7A4A2E', z = () => V3(0, 0, 1);
    for (const pts of [
      [[-0.35, -0.2, 0.2], [-0.5, 2.0, 0.2], [-0.4, 4.5, 0.1], [0.2, 6.6, 0], [1.0, 7.6, -0.1]],
      [[0.3, -0.2, -0.2], [0.4, 2.0, -0.1], [0.1, 4.2, 0.2], [-0.6, 5.8, 0.4], [-1.3, 6.6, 0.5]],
      [[0.1, -0.2, 0.4], [0.2, 1.8, 0.5], [0.7, 3.6, 0.7], [1.3, 5.0, 0.8]],
      [[-0.1, -0.2, -0.4], [-0.2, 1.9, -0.5], [-0.6, 3.4, -0.8], [-1.0, 4.4, -1.1]],
      [[0.0, -0.2, 0.0], [0.1, 2.2, 0.0], [0.5, 4.8, -0.4], [0.9, 6.3, -0.9]],
    ]) add(ribbon(pts, (u) => 0.4 - 0.16 * u, 0.22, z, 24), RU, RUST);
    box(1.1, 1.2, 0.9, [0, 1.7, 0], RU, RUST, [0, 0.25, 0]);
    box(0.6, 0.55, 1.25, [0.25, 2.4, 0.05], RU, RUST, [0, -0.2, 0.15]);
    collide.addCircle(s.x, s.z, 0.7, { top: base + 7.6, bottom: base, id: 'sculptures:cinch', walkable: false }, 8);
  });

  // ================================================================ 3. Without Within: 30 orange slats twisting up a leaning stack
  work('within', (s) => {
    disc(1.75, 0.25, 0.45, '#C9C4B8', STONE, 24);
    for (let i = 0; i < 30; i++) {
      const u = i / 29, y = 0.32 + i * 0.185;
      const a = u * 165 * D, dx = 0.45 * Math.sin(u * Math.PI * 1.1), w = 2.9 - 0.9 * Math.sin(u * Math.PI);
      box(w, 0.1, 0.5, [dx, y, 0.15 * u], '#D2642A', PAINT, [0, a, 0]);
    }
    collide.addCircle(s.x, s.z, 1.75, { top: base + 0.25, bottom: base - 1, id: 'sculptures:within-plinth' }, 16);
    collide.addCircle(s.x, s.z, 1.2, { top: base + 5.9, bottom: base + 0.25, id: 'sculptures:within', walkable: false }, 10);
  });

  // ================================================================ 4. Heisman and Rice on the granite seat wall west of the stadium walk
  {
    const y = Math.min(gy(331.6, 330), gy(331.6, 351)), x = 331.6;
    W = local([x, y, 340.5]); base = y;
    box(0.7, 0.75, 21, [0, 0.375 - 0.15, 0], '#9EA1A3', STONE);                    // ashlar seat wall (top 0.6)
    box(0.8, 0.06, 21.1, [0, 0.63, 0], '#B5B7B6', STONE);
    rod([0.6, -0.2, 0], [0.6, 4.4, 0], 0.07, '#2F3B35', BRUSH);                     // lamp post between the statues
    box(0.32, 0.5, 0.32, [0.6, 4.6, 0], '#2F3B35', BRUSH); box(0.24, 0.34, 0.24, [0.6, 4.6, 0], '#FFE2A8', LAMP);
    box(0.02, 0.9, 0.5, [0.65, 3.5, 0.3], '#C9A23A', MATTE); box(0.02, 0.9, 0.5, [0.65, 3.5, -0.3], '#2F4D7A', MATTE);   // banners
    collide.addBox(x, 340.5, 0.4, 10.5, 0, { top: y + 0.66, bottom: y - 1, id: 'sculptures:heisman-wall' });
    ctx.treeless.push(new Float32Array([x - 0.6, 329.5, x + 1.4, 329.5, x + 1.4, 351.5, x - 0.6, 351.5]));
    for (const k of ['rice', 'heisman']) {
      const q = site[k], top = y + 0.66;
      W = local([q.x, top, q.z], [0, -q.h * D, 0]); base = top;
      box(0.85, 0.2, 0.75, [0, 0.1, 0], '#C8C8C3', STONE);
      if (k === 'rice') frame(local([0, 0.2, 0], [0, 0, 0], [1.17, 1.17, 1.17]), () =>
        figure('stand', { c: { skin: '#6E5035', top: '#5E432C', low: '#5A402A', hair: '#5A402A' }, tie: '#7E6040', slim: true }));
      else frame(local([0, 0.2, 0], [0, 0, 0], [1.2, 1.2, 1.2]), () => {
        figure('stand', { c: { skin: '#6E5035', top: '#634630', low: '#58402B', hair: '#4E3825' }, hair: 'cap' });
        rod([-0.28, 0.95, -0.05], [-0.36, 0.55, -0.2], 0.035, '#5E4530', BRONZE, 8, 0.13);   // megaphone, bell down
      });
      collide.addBox(q.x, q.z, 0.43, 0.38, -q.h * D, { top: top + 2.4, bottom: top - 1, id: `sculptures:${k}`, walkable: false });
    }
  }

  // ================================================================ 5. Bobby Dodd kneeling with a football, raised planter
  work('dodd', (s, y) => {
    const u = upl; upl = 0;   // the planter stays dark; the lights wash the slab and the figure
    box(2.8, 0.75, 2.2, [0, 0.075, 0], '#A9ABA8', STONE);
    box(2.5, 0.05, 1.9, [0, 0.43, 0], '#4D6B3A', MATTE);
    upl = u;                          // groundcover in the planter
    box(1.25, 0.3, 1.0, [0, 0.6, 0], '#8E9190', STONE);                           // granite slab
    box(1.0, 0.05, 0.85, [0, 0.77, 0], '#5C4A36', BRONZE);                        // rough bronze ground plate
    frame(local([0, 0.79, 0.1], [0, 0, 0], [1.05, 1.05, 1.05]), () => {
      const J = figure('kneel', { c: { skin: '#6A4E35', top: '#5C432E', low: '#57402C', hair: '#4A3624' }, sleeve: '#6A4E35' });
      sph(0.13, [0.04, J.wL[1] + 0.02, -0.66], '#4E3A28', BRONZE, [0.8, 0.8, 1.3], 8, 6);   // football
    });
    fixture(0.75, -0.75, 0, 0.455); fixture(-0.75, -0.75, 0, 0.455);
    collide.addBox(s.x, s.z, 1.4, 1.1, -s.h * D, { top: y + 0.75, bottom: y - 1, id: 'sculptures:dodd-planter' });
    collide.addBox(s.x, s.z, 0.6, 0.5, -s.h * D, { top: y + 2.2, bottom: y, id: 'sculptures:dodd', walkable: false });
  }, { upl: 0.7, uplH: 2.3 });

  // ================================================================ 6. Callaway Plaza obelisk with bronze bust and plaque
  work('callaway', (s, y) => {
    box(1.5, 0.45, 1.5, [0, 0.075, 0], '#8F9294', STONE);
    box(1.1, 0.5, 1.1, [0, 0.55, 0], '#E2D6B8', STONE);
    taper(0.2, 0.3, 2.4, [0, 2.0, 0], '#E6DBBF', STONE);
    taper(0, 0.2, 0.32, [0, 3.36, 0], '#E6DBBF', STONE);
    box(0.42, 0.56, 0.04, [0, 1.45, -0.27], '#4A3B2B', BRONZE, [-0.04, 0, 0]);   // plaque
    sph(0.13, [0, 2.32, -0.25], '#4A3B2B', BRONZE, [0.85, 1.1, 0.6], 8, 6);      // relief bust
    box(0.24, 0.12, 0.08, [0, 2.12, -0.25], '#4A3B2B', BRONZE);
    fixture(0, -1.3, 0);
    collide.addBox(s.x, s.z, 0.75, 0.75, -s.h * D, { top: y + 0.3, bottom: y - 1, id: 'sculptures:callaway-step' });
    collide.addBox(s.x, s.z, 0.55, 0.55, -s.h * D, { top: y + 3.5, bottom: y + 0.2, id: 'sculptures:callaway', walkable: false });
  }, { upl: 0.3, uplH: 3.6 });

  // ================================================================ 7. Rosa Parks: two seated granite figures and the empty chair
  work('rosa', (s, y) => {
    const GR = '#B9BCBA', GD = '#A7AAA8';
    box(4.4, 0.3, 3.2, [0, -0.1, 0], '#C9C6BD', STONE);
    for (const sx of [-1, 1]) {
      box(1.2, 0.45, 0.6, [sx * 1.5, 0.27, 0.2], GD, STONE, [0, sx * Math.PI / 2, 0]);
      frame(local([sx * 1.4, 0.05, 0.2], [0, (sx * Math.PI) / 2, 0]), () =>
        figure('seat', { kind: STONE, seat: 0.45, skirt: true, slim: true, hair: sx < 0 ? 'bun' : 'flat', c: { skin: GR, top: '#B2B5B3', low: '#B5B8B6', shoe: '#ADB0AE', hair: '#A9ACAA' } }));
    }
    box(0.62, 0.45, 0.6, [0, 0.27, 0.9], GD, STONE);                              // the empty chair
    box(0.62, 0.8, 0.14, [0, 0.85, 1.13], GD, STONE);
    collide.addBox(s.x, s.z, 2.2, 1.6, -s.h * D, { top: y + 0.05, bottom: y - 1, id: 'sculptures:rosa-pad' });
    for (const [lx, lz, hw, hd] of [[-1.5, 0.2, 0.32, 0.62], [1.5, 0.2, 0.32, 0.62], [0, 0.95, 0.33, 0.35]]) {
      const c = Math.cos(-s.h * D), sn = Math.sin(-s.h * D);
      collide.addBox(s.x + lx * c + lz * sn, s.z - lx * sn + lz * c, hw, hd, -s.h * D, { top: y + 1.2, bottom: y, id: `sculptures:rosa${lx}`, walkable: false });
    }
  });

  // ================================================================ 8. The Three Pioneers walking side by side, seat wall behind
  work('pioneers', (s, y) => {
    bed(3.6, '#9C5B45', MATTE, 28);                                                // red brick pavers
    for (let i = 0; i < 9; i++) {                                                   // low curved concrete seat wall
      const a0 = (-40 + i * 10) * D, a1 = a0 + 10 * D, R = 3.2;
      bar([R * Math.sin(a0), 0.3, R * Math.cos(a0) - 0.4], [R * Math.sin(a1), 0.3, R * Math.cos(a1) - 0.4], 0.6, 0.45, '#CFCBC1', STONE);
    }
    const C = { skin: '#7A5A3C', top: '#7A5A3C', low: '#70533A', hair: '#5A4230' };
    for (const [x, z, sc] of [[-0.85, 0.1, 1.0], [0, -0.35, 1.06], [0.85, 0.05, 1.02]])
      frame(local([x, 0, z], [0, 0, 0], [sc, sc, sc]), () => figure('walk', { c: C, tie: '#5E4530', slim: true }));
    collide.addBox(s.x, s.z, 1.3, 0.4, -s.h * D, { top: y + 1.9, bottom: y, id: 'sculptures:pioneers', walkable: false });
  });

  // ================================================================ 9. Squirt: orange pipe loops on the grass
  work('squirt', (s) => {
    const pts = [];
    for (let i = 0; i <= 36; i++) {
      const t = (i / 36) * 4.6 * Math.PI;
      pts.push([1.05 * Math.cos(t) + 0.15 * Math.cos(2.3 * t), Math.max(0.12, 1.12 + 1.05 * Math.sin(0.9 * t + 0.9) * Math.cos(0.55 * t)), 0.95 * Math.sin(1.13 * t) + 0.12 * Math.sin(3.1 * t)]);
    }
    add(tubeVar(pts, () => 0.115, 150, 8), '#D9822B', PAINT);
    collide.addCircle(s.x, s.z, 1.1, { top: base + 2.3, bottom: base, id: 'sculptures:squirt', walkable: false });
  });

  // ================================================================ 10. Untitled (Karpowicz): flared body, collar, granite shaft, bronze sphere
  work('untitled', (s) => {
    bed(1.4, '#5E4A34');
    box(1.3, 0.3, 1.3, [0, -0.08, 0], '#8C4A32', RUST);
    lathe([[0.001, 0], [0.33, 0], [0.3, 0.15], [0.2, 0.6], [0.17, 1.1], [0.001, 1.12]], 8, [0, 0.06, 0], '#6E4A30', MATTE);
    rod([-0.26, 1.2, 0], [0.26, 1.2, 0], 0.11, '#4B4D4F', BRUSH, 8);
    box(0.3, 1.25, 0.3, [0, 1.88, 0], '#8E5A4E', STONE);
    for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [0.6, 1.1], [-0.6, 2.2], [1.2, 0.5]]) torus(0.27, 0.035, [0, 2.78, 0], [rx, ry, 0], '#8FA39A', BRONZE, 4, 20);
    collide.addBox(s.x, s.z, 0.25, 0.25, -s.h * D, { top: base + 3.0, bottom: base, id: 'sculptures:untitled', walkable: false });
  });

  // ================================================================ 11. Big Red Tumpkin: oxblood frame with a louvred eye ceiling
  work('tumpkin', (s) => {
    const OX = '#6B1E26', HX = 1.525, HZ = 0.95, T = 4.0;
    for (const [x, z] of [[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ]]) box(0.12, T, 0.12, [x, T / 2 - 0.1, z], OX, PAINT);
    for (const z of [-HZ, HZ]) box(2 * HX + 0.12, 0.14, 0.12, [0, T - 0.17, z], OX, PAINT);
    for (const x of [-HX, HX]) box(0.12, 0.14, 2 * HZ, [x, T - 0.17, 0], OX, PAINT);
    for (const z of [-HZ, HZ]) box(2 * HX, 0.1, 0.1, [0, T - 0.55, z], OX, PAINT);
    // louvres across the short side, cut by a lens; a ring in the middle
    for (let i = 0; i < 22; i++) {
      const x = -HX + 0.14 + i * ((2 * HX - 0.28) / 21), e = 0.8 * Math.sqrt(Math.max(0, 1 - (x / 1.25) ** 2));
      for (const sg of [-1, 1]) {
        const a = sg * e, b = sg * HZ * 0.92, L = Math.abs(b - a);
        if (L > 0.04) box(0.025, 0.14, L, [x, T - 0.32, (a + b) / 2], '#C9CDD0', BRUSH);
      }
    }
    torus(0.42, 0.03, [0, T - 0.32, 0], [Math.PI / 2, 0, 0], '#C9CDD0', BRUSH, 4, 20);
    const c = Math.cos(-s.h * D), sn = Math.sin(-s.h * D);
    for (const [x, z] of [[-HX, -HZ], [HX, -HZ], [HX, HZ], [-HX, HZ]])
      collide.addCircle(s.x + x * c + z * sn, s.z - x * sn + z * c, 0.12, { top: base + T, bottom: base, id: `sculptures:tumpkin${x}${z}`, walkable: false }, 6);
  });

  // ================================================================ 12. Tux: stainless crook with a tilted dish and a ball
  work('tux', (s) => {
    for (const [r, y] of [[0.6, 0.08], [0.46, 0.16], [0.32, 0.24]]) disc(r, y, 0.1, '#A9AEB2', POLISH, 20);
    rod([0, 0.2, 0], [0, 3.7, 0], 0.06, '#B8BDC1', POLISH, 8);
    const arc = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; arc.push([0.35 - 0.35 * Math.cos(a), 3.7 + 0.42 * Math.sin(a), 0]); }
    add(tubeVar(arc, () => 0.06, 16, 8), '#B8BDC1', POLISH);
    cyl(0.66, 0.6, 0.15, 20, [0.75, 3.95, -0.1], '#C2C6C9', BRUSH, [0.45, 0, -0.55], [1, 1, 0.78]);
    sph(0.16, [0.55, 4.55, 0.1], '#D6DADD', POLISH, [1, 1, 1], 12, 8);
    collide.addCircle(s.x, s.z, 0.6, { top: base + 0.3, bottom: base - 1, id: 'sculptures:tux-base' });
    collide.addCircle(s.x, s.z, 0.1, { top: base + 4.9, bottom: base, id: 'sculptures:tux', walkable: false }, 6);
  });

  // ================================================================ 13. Oh'd: a galvanized band coiling in nested loops
  work('ohd', (s) => {
    const pts = [];
    for (let i = 0; i <= 36; i++) {
      const t = (i / 36) * 3 * 2 * Math.PI, r = 0.98 - 0.16 * (i / 36) * 3;
      pts.push([r * Math.sin(t) * 0.68, 1.12 - r * Math.cos(t), 0.18 * Math.sin(t * 0.5) - 0.2 + 0.13 * (i / 36) * 3]);
    }
    add(ribbon(pts, 0.13, 0.025, () => V3(0, 0, 1), 140), '#5E6266', MATTE);
    for (const [x, a] of [[-0.2, 0.4], [0.18, -0.5]]) box(0.35, 0.18, 0.25, [x, 0.09, 0], '#45484B', BRUSH, [0.2, a, 0.3]);
    collide.addCircle(s.x, s.z, 0.6, { top: base + 2.1, bottom: base, id: 'sculptures:ohd', walkable: false });
  });

  // ================================================================ 14. Watchtower: coloured tripod, mast, spinning silver loops
  work('watchtower', (s) => {
    disc(0.75, 0.12, 0.3, '#B9B4A8', STONE, 16);
    for (const [a, hex] of [[0, '#2E5FA8'], [120, '#C0392B'], [240, '#EDEDE8']]) {
      const ca = Math.cos(a * D), sa = Math.sin(a * D);
      box(0.6, 1.9, 0.04, [0.45 * sa, 1.0, 0.45 * ca], hex, PAINT, [-0.28, a * D, 0, 'YXZ']);
    }
    rod([0, 0.6, 0], [0, 4.1, 0], 0.05, '#C9CDD0', POLISH, 6);
    spin = 1;
    const M = '#D0D4D7';
    rod([-2.7, 4.15, 0], [2.7, 4.15, 0], 0.025, M, POLISH, 5);
    torus(1.0, 0.025, [-1.5, 4.25, 0], [Math.PI / 2 - 0.2, 0, 0], M, POLISH, 4, 24);
    torus(0.85, 0.025, [1.4, 4.45, 0.2], [Math.PI / 2 + 0.3, 0.3, 0], M, POLISH, 4, 24);
    torus(0.5, 0.02, [0.2, 4.75, -0.1], [0.4, 0, 0], M, POLISH, 4, 20);
    rod([0.2, 4.15, -0.1], [0.2, 4.45, -0.1], 0.02, M, POLISH, 5);
    for (const [x, y, z] of [[-2.7, 4.15, 0], [2.7, 4.15, 0], [0.2, 5.25, -0.1]]) cyl(0.11, 0.11, 0.02, 12, [x, y, z], '#E4E7E9', POLISH, [Math.PI / 2, 0, 0]);
    for (const [x, y, z] of [[-2.45, 4.25, 0.3], [2.2, 4.5, -0.3], [0.65, 4.75, -0.1]]) sph(0.06, [x, y, z], '#E4E7E9', POLISH, [1, 1, 1], 8, 6);
    cyl(0, 0.09, 0.3, 6, [-3.0, 4.15, 0], M, POLISH, [0, 0, Math.PI / 2]);
    spin = 0;
    collide.addCircle(s.x, s.z, 0.75, { top: base + 0.27, bottom: base - 1, id: 'sculptures:watchtower-base' });
    collide.addCircle(s.x, s.z, 0.45, { top: base + 4.1, bottom: base, id: 'sculptures:watchtower', walkable: false }, 8);
    ctx.treeless.push(new Float32Array(ring(s.x, s.z, 3.4, 12)));
  });

  // ================================================================ 15. Mercury, Venus, Mars: three knobbly concrete columns
  work('mvm', (s) => {
    const lump = (seed, r0) => (u, a) => r0 * (0.75 + 0.25 * Math.sin(u * 13 + seed) * Math.cos(a * 3 + seed * 2) + 0.18 * Math.sin(u * 29 + a * 2 + seed)) * (u > 0.94 ? 0.6 : 1);
    add(tubeVar([[-0.9, -0.1, 0.1], [-0.95, 0.6, 0.15], [-0.75, 1.3, 0.05]], lump(1, 0.17), 14, 7), '#4A4C4A', STONE);
    add(tubeVar([[0.05, -0.1, -0.1], [0.1, 0.8, -0.05], [-0.1, 1.6, 0.1], [0.25, 2.3, 0.0], [0.6, 2.55, -0.05]], lump(4, 0.26), 22, 8), '#4A4C4A', STONE);
    add(tubeVar([[0.85, -0.1, 0.25], [0.9, 0.9, 0.3], [1.0, 1.7, 0.2], [0.9, 2.3, 0.1]], lump(7, 0.22), 18, 8), '#4A4C4A', STONE);
    collide.addBox(s.x, s.z, 1.2, 0.35, -s.h * D, { top: base + 2.6, bottom: base, id: 'sculptures:mvm', walkable: false });
  });

  // ================================================================ 16. Rim: a rusted ring on its point, crossbars through it
  work('rim', (s) => {
    bed(2.6, '#8D8B86');
    const R = 2.05;
    torus(R, 0.13, [0, R + 0.1, 0], [0, 0, Math.PI / 4], '#5A3A28', RUST, 4, 40);
    for (const a of [20, 52, 82, 112, 140, 168, 200, 232, 318, 345]) {
      const x = R * Math.cos(a * D), y = R + 0.1 + R * Math.sin(a * D);
      box(0.13, 0.13, 1.0, [x, y, 0], '#553624', RUST, [0, 0, a * D]);
    }
    collide.addBox(s.x, s.z, 2.1, 0.5, -s.h * D, { top: base + 4.3, bottom: base, id: 'sculptures:rim', walkable: false });
  });

  // ================================================================ 17. The Veil: silver tube A-frame on a gravel circle
  work('veil', (s) => {
    bed(2.5, '#5B5D60');
    const T = '#C7CBCF', r = 0.055, A = [-1.1, 3.5, 0];
    for (const f of [[-1.9, 0, 0.95], [-1.9, 0, -0.95], [0.9, 0, 0.1]]) rod(f, A, r, T, POLISH, 6);
    for (const z of [-0.7, 0.7]) rod([1.6, 0, z], [1.6, 2.45, z], r, T, POLISH, 6);
    rod([1.6, 2.45, -0.75], [1.6, 2.45, 0.75], r, T, POLISH, 6);
    rod([-1.45, 2.45, 0], [1.6, 2.45, 0], r, T, POLISH, 6);
    rod([0.2, 0, -0.6], [1.6, 2.45, -0.7], r * 0.8, T, POLISH, 6);
    for (let i = 0; i < 5; i++) rod([-1.9 + i * 0.3, 0.3 + i * 0.6, 0.95 - i * 0.19], [1.6, 0.4 + i * 0.5, 0.7], 0.008, '#B9BDC0', POLISH, 3);   // wire web
    collide.addCircle(s.x, s.z, 1.6, { top: base + 3.5, bottom: base, id: 'sculptures:veil', walkable: false }, 8);
  });

  // ================================================================ 18. Ovation: white marble flame on a block
  work('ovation', (s) => {
    disc(1.6, 0.1, 0.3, '#C3BFB5', STONE, 24);
    box(0.95, 1.05, 0.95, [0, 0.55, 0], '#B4B5B1', STONE);
    // one thick marble loop: a figure-eight whose upper lobe is turned 90 degrees to the lower
    const pts = [];
    for (let i = 0; i <= 32; i++) { const t = (i / 32) * 2 * Math.PI, w = 0.42 * Math.sin(2 * t), up = Math.sin(t) > 0;
      pts.push([up ? 0.12 * w : w, 2.0 + 0.92 * Math.sin(t), up ? w : 0.12 * w]); }
    add(tubeVar(pts, () => 0.17, 96, 10), '#F1EFEA', STONE);
    collide.addBox(s.x, s.z, 0.5, 0.5, -s.h * D, { top: base + 1.1, bottom: base - 1, id: 'sculptures:ovation-block' });
    collide.addBox(s.x, s.z, 0.3, 0.3, -s.h * D, { top: base + 3.05, bottom: base + 1, id: 'sculptures:ovation', walkable: false });
  });

  // ================================================================ 19a. Because of You: spiky balls on knotted bumpy tubes
  work('because', (s) => {
    bed(1.6, '#C8C2B4', STONE);                                                    // paving
    const ST = '#7A7F84';
    const ico = new THREE.IcosahedronGeometry(1, 1), ip = ico.attributes.position, dirs = [];
    for (let i = 0; i < ip.count; i++) { const v = V3(ip.getX(i), ip.getY(i), ip.getZ(i)).normalize(); if (!dirs.some((d) => d.distanceTo(v) < 0.01)) dirs.push(v); }
    const spiky = (c, r) => {
      sph(r * 0.75, c, ST, SPIKY, [1, 1, 1], 8, 6);
      for (const d of dirs) { const a = [c[0] + d.x * r * 0.6, c[1] + d.y * r * 0.6, c[2] + d.z * r * 0.6]; rod(a, [c[0] + d.x * r * 1.3, c[1] + d.y * r * 1.3, c[2] + d.z * r * 1.3], 0.045, ST, SPIKY, 4, 0.004); }
    };
    const bump = (u) => 0.16 + 0.04 * Math.sin(u * 40);
    add(tubeVar([[-0.6, 0.25, 0.3], [-0.5, 0.9, 0.1], [0.1, 1.2, -0.2], [0.3, 1.7, 0.1], [0.7, 1.95, -0.1]], bump, 30, 6), ST, SPIKY);
    add(tubeVar([[0.5, 0.25, -0.2], [0.2, 0.7, 0.2], [-0.3, 1.3, 0.3], [-0.45, 1.9, -0.1]], bump, 26, 6), ST, SPIKY);
    add(tubeVar([[0.1, 1.2, -0.2], [0.2, 1.9, -0.4], [0.15, 2.2, -0.3]], bump, 14, 6), ST, SPIKY);
    for (const [c, r] of [[[-0.6, 0.25, 0.3], 0.26], [[0.5, 0.25, -0.2], 0.26], [[-0.45, 1.95, -0.1], 0.38], [[0.7, 1.95, -0.1], 0.36], [[0.15, 2.3, -0.3], 0.28]]) spiky(c, r);
    collide.addCircle(s.x, s.z, 0.9, { top: base + 2.5, bottom: base, id: 'sculptures:because', walkable: false }, 8);
  });

  // ================================================================ 19b. Poly: seated woman in a dark bronze lattice, pine-straw bed
  work('poly', (s) => {
    bed(1.6, '#8A6A3E');
    frame(local([0, 0.02, 0], [0, 0, 0], [1.9, 1.9, 1.9]), () =>
      figure('ground', { kind: LATTICE, slim: true, c: { skin: '#3A3128', top: '#3A3128', low: '#3A3128', hair: '#3A3128' } }));
    collide.addCircle(s.x, s.z, 0.8, { top: base + 1.8, bottom: base, id: 'sculptures:poly', walkable: false }, 8);
  });

  // ================================================================ 19c-d. Macrophages: silver-sequin multi-lobed blobs in mulch beds
  for (const k of ['aceso', 'iaso']) work(k, (s) => {
    bed(2.2, '#5E4A34');
    sph(0.75, [0, 0.6, 0], '#C8CCD0', SCALES, [1.05, 0.8, 0.95], 12, 8);
    const lobes = k === 'aceso'
      ? [[[0.4, 0.6, 0], [1.0, 0.5, 0.1], [1.25, 0.35, -0.1]], [[-0.3, 0.7, 0.2], [-0.8, 1.1, 0.4], [-1.0, 1.4, 0.3]], [[0, 0.9, -0.3], [0.2, 1.4, -0.4], [0.1, 1.55, -0.6]], [[-0.2, 0.5, -0.4], [-0.7, 0.3, -0.8]], [[0.2, 0.5, 0.4], [0.5, 0.3, 0.9]]]
      : [[[0.4, 0.6, 0.2], [0.9, 0.9, 0.4], [1.1, 1.3, 0.3]], [[-0.4, 0.6, 0], [-1.1, 0.4, -0.1]], [[0, 0.9, 0.3], [-0.2, 1.4, 0.5]], [[0.1, 0.5, -0.5], [0.4, 0.35, -1.0]]];
    for (const L of lobes) add(tubeVar(L, (u) => 0.32 * (0.8 + 0.35 * Math.sin(u * Math.PI * 0.9)), 12, 9), '#C8CCD0', SCALES);
    collide.addCircle(s.x, s.z, 1.1, { top: base + 1.5, bottom: base, id: `sculptures:${k}`, walkable: false }, 8);
  });

  // ================================================================ murals (one canvas atlas)
  const atlas = muralAtlas();
  W = new THREE.Matrix4();
  // a wall strip from a (viewer's left) to b (right), bottom following the ground, normal toward the viewer
  function mural(a, b, yb, yt, uv, nseg) {
    const P = [], UV = [], I = [];
    for (let i = 0; i <= nseg; i++) {
      const t = i / nseg, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y0 = yb(x, z), y1 = yt(x, z, y0);
      P.push(x, y0, z, x, y1, z); UV.push(t, 0, t, 1);
      if (i) { const k = i * 2; I.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = [-dz / L, 0, dx / L];   // left-to-right x up = toward the viewer
    g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(P.length / 3).fill(n).flat(), 3));
    for (let i = 0; i < I.length; i += 3) {   // wind each triangle to face the normal
      const p = I[i] * 3, q = I[i + 1] * 3, r = I[i + 2] * 3;
      const ux = P[q] - P[p], uy = P[q + 1] - P[p + 1], uz = P[q + 2] - P[p + 2], vx = P[r] - P[p], vy = P[r + 1] - P[p + 1], vz = P[r + 2] - P[p + 2];
      if ((uy * vz - uz * vy) * n[0] + (ux * vy - uy * vx) * n[2] < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
    }
    g.setIndex(I);
    add(g, '#FFFFFF', MURAL, null, uv);
  }
  // M1 Merge: north face of the Coda DataBank block (z -126.8), x 843-888.6, on Armstead Place
  {
    const db = ctx.world.byId.get('w791413998'), top = (db ? db.pad : 12.75) + 21.9, zf = (x) => -126.8 + (x - 828) * (0.1 / 61) - 0.06;
    mural([888.6, zf(888.6)], [843, zf(843)], (x, z) => gy(x, z - 0.6) + 0.3, () => top, atlas.merge, 12);
  }
  // M2 Smart Energy Lab mural: the parking deck's west wall on the Williams Street side, 2.2 m tall
  {
    const xf = (z) => 684.5 + ((z + 63.9) * 1.0) / -77.2 - 0.06;
    mural([xf(-123), -123], [xf(-99), -99], (x, z) => gy(x - 0.6, z) + 0.12, (x, z, y0) => y0 + 2.2, atlas.micro, 12);
  }
  // M3 Culture of Inclusion: a brick retaining wall on the south edge of Skiles Walkway, planter terrace behind
  {
    const zW = 78.3, x0 = 55.8, x1 = 68.2, yb = Math.min(gy(x0, zW - 0.4), gy(x1, zW - 0.4), gy(62, zW - 0.4));
    const yt = yb + 2.0;
    W = local([62, yb, 0]);
    box(x1 - x0 + 0.3, yt - yb + 0.6, 0.4, [0, (yt - yb) / 2 - 0.3, zW + 0.2], '#8E4434', MATTE);
    box(x1 - x0 + 0.4, 0.08, 0.5, [0, yt - yb + 0.04, zW + 0.2], '#C9C1B2', STONE);
    box(x1 - x0 + 0.3, yt - yb + 0.2, 2.0, [0, (yt - yb) / 2 - 0.2 - 0.06, zW + 1.4], '#6F5642', MATTE);
    box(x1 - x0 + 0.1, 0.12, 1.8, [0, yt - yb - 0.1, zW + 1.4], '#4F7038', MATTE);     // planter groundcover
    W = new THREE.Matrix4();
    mural([x1, zW - 0.02], [x0, zW - 0.02], (x) => gy(x, zW - 0.5) + 0.08, () => yt - 0.1, atlas.culture, 8);
    collide.addBox(62, zW + 1.2, (x1 - x0) / 2 + 0.2, 1.2, 0, { top: yt - 0.04, bottom: yb - 1, id: 'sculptures:culture-wall' });
    ctx.treeless.push(new Float32Array([x0 - 0.5, zW - 0.3, x1 + 0.5, zW - 0.3, x1 + 0.5, zW + 2.6, x0 - 0.5, zW + 2.6]));
  }

  // treeless: every free-standing work keeps its lawn clear
  for (const [k, w] of Object.entries(WORKS)) {
    const r = w[5]; if (!r || k === 'rice' || k === 'heisman') continue;
    ctx.treeless.push(new Float32Array(ring(site[k].x, site[k].z, r + 1.2, 10)));
  }

  // ================================================================ meshes and material
  // Leader clustering on each part's box centre: one mesh per cluster, parts kept in build order.
  const clusters = [];
  const clusterAt = (x, z) => {
    let c = clusters.find((q) => Math.hypot(q.x - x, q.z - z) < 90);
    if (!c) clusters.push(c = { x, z, parts: [], pools: [] });
    return c;
  };
  for (const g of parts) {
    g.computeBoundingBox();
    const b = g.boundingBox;
    clusterAt((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2).parts.push(g);
  }
  // A tiny cluster (the two east murals, 8 quads each) joins the nearest one within 250 m: a draw call costs more
  // than drawing it off screen.
  for (const c of [...clusters]) {
    if (c.parts.reduce((t, g) => t + g.index.count, 0) > 600) continue;
    let best = null, bd = 250;
    for (const q of clusters) { const d = Math.hypot(q.x - c.x, q.z - c.z); if (q !== c && d < bd) { best = q; bd = d; } }
    if (best) { best.parts.push(...c.parts); clusters.splice(clusters.indexOf(c), 1); }
  }
  for (let i = 0; i < poolQuads.length; i += 4) clusterAt(poolQuads[i], poolQuads[i + 2]).pools.push(...poolQuads.slice(i, i + 4));
  const tex = new THREE.CanvasTexture(atlas.canvas);
  tex.anisotropy = 4;
  const spinC = { value: new THREE.Vector2(site.watchtower.x, site.watchtower.z) };
  const VERT = {
    vertexPars: 'attribute vec3 aK; varying vec3 vK; varying vec2 vUv; uniform vec2 uSpinC;',
    vertexMain: 'vK = aK; vUv = uv;',
    // Watchtower's top turns slowly in the "wind" about its mast
    vertexWorld: `if (aK.z > 0.5) {
      float a = uTime * 0.22 + 0.8 * sin(uTime * 0.11), c = cos(a), s = sin(a);
      vec2 d = wp.xz - uSpinC; wp.xz = uSpinC + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
      wn.xz = vec2(c * wn.x - s * wn.z, s * wn.x + c * wn.z);
    }`,
    uniforms: { uSpinC: spinC },
  };
  const mat = look.litMaterial({
    ...VERT,
    vertexColors: true,
    uniforms: { uSpinC: spinC, uMural: { value: tex } },
    fragmentPars: `varying vec3 vK; varying vec2 vUv; uniform sampler2D uMural;
vec3 skyR(vec3 V, vec3 nn) { vec3 r = reflect(V, nn); return mix(horizonColor(r), uSkyMid, smoothstep(0.05, 0.6, r.y)) * smoothstep(-0.35, 0.05, r.y) + vec3(0.05, 0.05, 0.045) * (1.0 - smoothstep(-0.35, 0.05, r.y)); }`,
    fragmentMain: `
      int k = int(vK.x + 0.5);
      vec3 V = normalize(vWorld - uCamPos);
      float fr = pow(1.0 - abs(dot(V, n)), 3.0);
      vec3 p = vWorld;
      float spec = pow(max(dot(reflect(V, n), uSunDir), 0.0), 40.0) * (1.0 - uNight);
      if (k == ${PAINT}) {
        albedo = vColor * (0.96 + 0.06 * vnoise(p.xz * 3.0 + p.y * 2.0));
        albedo = mix(albedo, skyR(V, n), 0.06 + 0.25 * fr);
        emissive += uSunColor * spec * 0.25;
      } else if (k == ${POLISH}) {
        albedo = mix(vColor * 0.35, skyR(V, n), 0.7);
        emissive += uSunColor * spec * 0.8;
      } else if (k == ${BRONZE}) {
        float m = fbm3(p.xz * 7.0 + p.y * 5.0);
        albedo = vColor * (0.7 + 0.55 * m);
        albedo = mix(albedo, albedo * vec3(0.75, 1.05, 0.95), smoothstep(0.55, 0.8, m) * 0.5);
        albedo = mix(albedo, vColor * 1.7, 0.35 * fr);
        emissive += uSunColor * spec * 0.18;
      } else if (k == ${RUST}) {
        float m = fbm3(p.xz * 4.0 + p.y * 3.0);
        albedo = vColor * (0.7 + 0.5 * m) * mix(vec3(1.0), vec3(1.25, 0.95, 0.8), smoothstep(0.6, 0.85, vnoise(p.xy * 9.0 + p.z * 5.0)));
      } else if (k == ${STONE}) {
        albedo = vColor * (0.9 + 0.12 * vnoise(p.xz * 9.0 + p.y * 7.0) + 0.06 * vnoise(p.xy * 23.0 + p.z * 11.0));
      } else if (k == ${MURAL}) {
        vec3 t = texture(uMural, vUv).rgb;
        albedo = pow(t, vec3(2.2)) * (0.95 + 0.08 * vnoise(p.xz * 6.0 + p.y * 6.0));
      } else if (k == ${BRUSH}) {
        albedo = vColor * (0.88 + 0.14 * vnoise(vec2((p.x + p.z) * 20.0, p.y * 2.0)));
        albedo = mix(albedo, skyR(V, n), 0.12 + 0.2 * fr);
        emissive += uSunColor * spec * 0.15;
      } else if (k == ${LAMP}) {
        emissive += vec3(1.0, 0.82, 0.55) * 2.2 * uNight;
      } else if (k == ${SCALES}) {
        vec2 q = vec2((p.x + p.z) * 7.0, p.y * 7.0 + floor((p.x + p.z) * 7.0) * 0.5);
        vec2 f = fract(q) - 0.5; float h = hash2(floor(q) + 17.0);
        float seam = smoothstep(0.38, 0.48, max(abs(f.x), abs(f.y)));
        vec3 nn = normalize(n + vec3(h - 0.5, hash2(floor(q) + 41.0) - 0.5, 0.0) * 0.6);
        albedo = mix(vColor * (0.35 + 0.3 * h), skyR(V, nn), 0.55) * (1.0 - 0.6 * seam);
        emissive += uSunColor * pow(max(dot(reflect(V, nn), uSunDir), 0.0), 30.0) * 0.6 * (1.0 - uNight) * (1.0 - seam);
      } else if (k == ${SPIKY}) {
        float d = step(0.55, vnoise(p.xz * 26.0 + p.y * 19.0));
        albedo = mix(vColor * 0.55, skyR(V, n) * 1.1, 0.25 + 0.45 * d);
        emissive += uSunColor * spec * 0.5 * d;
      } else if (k == ${LATTICE}) {
        vec2 q = vec2((p.x - p.z) * 5.5, p.y * 5.5);
        float c = length(fract(q) - 0.5) + 0.25 * vnoise(q * 1.7);
        albedo = mix(vec3(0.16, 0.2, 0.1), vColor * (0.8 + 0.4 * vnoise(q)), smoothstep(0.36, 0.44, c));
        emissive += uSunColor * spec * 0.12;
      } else {
        albedo = vColor * (0.92 + 0.14 * vnoise(p.xz * 4.0 + p.y * 3.0));
      }
      emissive += albedo * vec3(1.0, 0.82, 0.58) * vK.y * uNight * 2.4;`,
  });
  const group = new THREE.Group();
  group.userData.sites = site;   // final positions and headings (debugging, other modules)
  const depth = look.depthMaterial({ ...VERT });
  // night light pools at the uplit works (additive, hidden by day)
  const pm = look.unlitMaterial({
    vertexPars: 'varying vec2 vUv;', vertexMain: 'vUv = uv;',
    fragmentPars: 'varying vec2 vUv;',
    fragmentMain: 'float r = length(vUv * 2.0 - 1.0); albedo = vec3(0.0); emissive = vec3(1.0, 0.8, 0.52) * pow(max(1.0 - r, 0.0), 2.0) * 0.28 * uNight;',
    fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  pools = [];
  for (const cl of clusters) {
    if (cl.parts.length) {
      const geo = ctx.utils.mergeGeometries(cl.parts, false);
      for (const p of cl.parts) p.dispose();
      geo.computeBoundingSphere();
      // the Watchtower's top turns in the vertex shader (arms up to 3.1 m from its mast): grow the cull sphere to cover it
      const bs = geo.boundingSphere, wt = site.watchtower;
      if (Math.hypot(bs.center.x - wt.x, bs.center.z - wt.z) < bs.radius + 0.1) bs.radius += 3.2;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false;
      mesh.name = 'sculptures';
      group.add(mesh);
      ctx.castShadow(mesh, depth);
    }
    if (!cl.pools.length) continue;
    const pq = cl.pools, P = [], UV = [], I = [];
    for (let i = 0; i < pq.length; i += 4) {
      const [x, y, z, r] = pq.slice(i, i + 4), b = P.length / 3;
      P.push(x - r, y, z - r, x + r, y, z - r, x + r, y, z + r, x - r, y, z + r);
      UV.push(0, 0, 1, 0, 1, 1, 0, 1);
      I.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    pg.setAttribute('normal', new THREE.Float32BufferAttribute(Array(P.length / 3).fill([0, 1, 0]).flat(), 3));
    pg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    pg.setIndex(I);
    pg.computeBoundingSphere();
    const pl = new THREE.Mesh(pg, pm);
    pl.matrixAutoUpdate = false;
    pl.renderOrder = 2;
    pl.name = 'sculptures:pools';
    group.add(pl);
    pools.push(pl);
  }
  return group;
}

export function update(dt, ctx) {
  const on = ctx.U.uNight.value > 0.02;
  for (const p of pools) p.visible = on;
}

// ---------------------------------------------------------------- mural atlas (canvas, painted in code)
// Merge 0..1040 x 0..540; Culture of Inclusion 0..2048 x 548..788; Smart Energy Lab 0..2048 x 796..1000. v = 0 at the bottom.
function muralAtlas() {
  const W = 2048, H = 1024, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const uv = (x0, y0, x1, y1) => [x0 / W, 1 - y1 / H, x1 / W, 1 - y0 / H];
  const poly = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };

  // ---- Merge (Cinta Vidal): cream panels, tan isometric slabs and stairs at many angles, tiny figures, palm fronds
  g.save(); g.beginPath(); g.rect(0, 0, 1040, 540); g.clip();
  g.fillStyle = '#E6DFCF'; g.fillRect(0, 0, 1040, 540);
  for (let i = 0; i < 16; i++) {
    const cx = 60 + rnd() * 920, cy = 40 + rnd() * 460, s = 50 + rnd() * 90, a = rnd() * Math.PI * 2, d = 0.35 + rnd() * 0.4;
    const ux = Math.cos(a) * s, uy = Math.sin(a) * s, vx = -Math.sin(a) * s * d, vy = Math.cos(a) * s * d;
    poly([[cx - ux - vx, cy - uy - vy], [cx + ux - vx, cy + uy - vy], [cx + ux + vx, cy + uy + vy], [cx - ux + vx, cy - uy + vy]], rnd() < 0.5 ? '#D9C4A0' : '#CDB48C');
    poly([[cx - ux + vx, cy - uy + vy], [cx + ux + vx, cy + uy + vy], [cx + ux + vx + 14, cy + uy + vy + 18], [cx - ux + vx + 14, cy - uy + vy + 18]], '#A88B66');
    poly([[cx + ux - vx, cy + uy - vy], [cx + ux + vx, cy + uy + vy], [cx + ux + vx + 14, cy + uy + vy + 18], [cx + ux - vx + 14, cy + uy - vy + 18]], '#8E9DAA');
    if (rnd() < 0.5) for (let st = 0; st < 5; st++) poly([[cx + st * 10, cy - st * 12], [cx + st * 10 + 30, cy - st * 12], [cx + st * 10 + 30, cy - st * 12 + 6], [cx + st * 10, cy - st * 12 + 6]], '#B79A74');
  }
  for (let i = 0; i < 9; i++) {   // palm fronds
    const x = 40 + rnd() * 960, y = 60 + rnd() * 440; g.strokeStyle = '#5E7F3E'; g.lineWidth = 3;
    for (let f = 0; f < 9; f++) { const a = (f / 9) * Math.PI * 2 + rnd(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); }
  }
  for (let i = 0; i < 26; i++) {  // small people at odd angles
    const x = 30 + rnd() * 980, y = 30 + rnd() * 480, a = rnd() * Math.PI * 2;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = ['#C0392B', '#2E5FA8', '#E0A526', '#3B3B3B', '#7A4E8C'][i % 5]; g.fillRect(-4, -9, 8, 13);
    g.fillStyle = '#5A3E2B'; g.fillRect(-4, 4, 3, 9); g.fillRect(1, 4, 3, 9);
    g.fillStyle = '#C99A72'; g.beginPath(); g.arc(0, -13, 4, 0, 7); g.fill(); g.restore();
  }
  g.strokeStyle = 'rgba(120,115,105,0.35)'; g.lineWidth = 1.5;   // panel joints
  for (let x = 0; x <= 1040; x += 34) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 540); g.stroke(); }
  for (let y = 0; y <= 540; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(1040, y); g.stroke(); }
  g.restore();

  // ---- Culture of Inclusion: warm sky, a row of people (graduate, guitarist, a yellow jacket), Atlanta skyline
  const cy0 = 548, ch = 240;
  g.save(); g.beginPath(); g.rect(0, cy0, W, ch); g.clip();
  const grd = g.createLinearGradient(0, cy0, W, cy0);
  grd.addColorStop(0, '#5BB8D6'); grd.addColorStop(0.45, '#F2C94C'); grd.addColorStop(0.8, '#F0A04B'); grd.addColorStop(1, '#E86A6A');
  g.fillStyle = grd; g.fillRect(0, cy0, W, ch);
  for (let i = 0; i < 14; i++) {   // skyline on the right
    const x = 1500 + i * 38, h = 60 + rnd() * 140;
    g.fillStyle = ['#C2457A', '#E07B39', '#7A4E8C', '#D9534F'][i % 4]; g.fillRect(x, cy0 + ch - h - 30, 30, h);
  }
  g.fillStyle = '#3E8F5A'; g.fillRect(0, cy0 + ch - 30, W, 30);
  const skins = ['#8D5A3B', '#C99A72', '#6B4226', '#E0B48C', '#A0703F'];
  const shirts = ['#2E5FA8', '#C0392B', '#2FA67A', '#7A4E8C', '#E0A526', '#1F2A44', '#D2642A'];
  for (let i = 0; i < 16; i++) {
    const x = 60 + i * 88 + rnd() * 10, s = 0.9 + rnd() * 0.3, top = cy0 + 40 + rnd() * 20;
    g.fillStyle = i === 5 ? '#B3A369' : shirts[i % shirts.length];   // the graduate in gold
    g.fillRect(x - 28 * s, top + 52 * s, 56 * s, ch - 52 * s);
    g.fillStyle = skins[i % skins.length]; g.beginPath(); g.arc(x, top + 28 * s, 24 * s, 0, 7); g.fill();
    g.fillStyle = '#1E1A18'; g.fillRect(x - 24 * s, top + 4 * s, 48 * s, 12 * s);
    if (i === 5) { g.fillStyle = '#003057'; g.fillRect(x - 32, top - 6, 64, 10); }
    if (i === 8) { g.fillStyle = '#8B5A2B'; g.beginPath(); g.ellipse(x + 10, top + 130, 30, 22, 0.4, 0, 7); g.fill(); g.fillRect(x + 20, top + 70, 8, 60); }
  }
  // a cartoon yellow jacket
  const bx = 1380, by = cy0 + 110;
  g.fillStyle = '#F2C200'; g.beginPath(); g.ellipse(bx, by, 70, 46, 0, 0, 7); g.fill();
  g.fillStyle = '#1A1A1A'; for (const dx of [-30, 0, 30]) g.fillRect(bx + dx - 8, by - 44, 14, 88);
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(bx - 10, by - 60, 40, 22, -0.5, 0, 7); g.fill();
  g.fillStyle = '#1A1A1A'; g.beginPath(); g.arc(bx + 78, by - 6, 30, 0, 7); g.fill();
  g.fillStyle = '#FFFFFF'; g.font = 'bold 22px sans-serif'; g.fillText('CULTURE OF INCLUSION', 40, cy0 + 26);
  g.restore();

  // ---- Smart Energy Lab (microgrid): navy and teal, big lettering, turbines and bolts
  const my0 = 796, mh = 204;
  g.save(); g.beginPath(); g.rect(0, my0, W, mh); g.clip();
  g.fillStyle = '#1E2C5A'; g.fillRect(0, my0, W, mh);
  g.fillStyle = '#2FA6A0'; for (let i = 0; i < 6; i++) poly([[i * 380, my0 + mh], [i * 380 + 220, my0], [i * 380 + 330, my0], [i * 380 + 110, my0 + mh]], '#2FA6A0');
  g.fillStyle = '#F2C94C'; poly([[1840, my0], [2048, my0], [2048, my0 + mh], [1900, my0 + mh]], '#F2C94C');
  poly([[1930, my0], [1990, my0], [1960, my0 + mh], [1900, my0 + mh]], '#D9534F');
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 5;
  for (const tx of [90, 1760]) {   // wind turbines
    g.beginPath(); g.moveTo(tx, my0 + mh); g.lineTo(tx, my0 + 70); g.stroke();
    for (let b = 0; b < 3; b++) { const a = b * 2.094 + 0.3; g.beginPath(); g.moveTo(tx, my0 + 70); g.lineTo(tx + Math.cos(a) * 55, my0 + 70 + Math.sin(a) * 55); g.stroke(); }
  }
  g.fillStyle = '#FFFFFF'; g.font = 'bold 34px sans-serif'; g.fillText('WELCOME TO THE SMART', 330, my0 + 48);
  g.font = 'bold 118px sans-serif'; g.fillText('ENERGY LAB', 300, my0 + 170);
  g.strokeStyle = '#1A1A1A'; g.lineWidth = 3; g.strokeText('ENERGY LAB', 300, my0 + 170);
  for (const [x, y] of [[1150, 40], [1300, 120], [1450, 60], [1600, 140]]) poly([[x, my0 + y], [x + 22, my0 + y], [x + 10, my0 + y + 26], [x + 26, my0 + y + 26], [x - 6, my0 + y + 64], [x + 4, my0 + y + 34], [x - 10, my0 + y + 34]], '#F2C94C');
  g.fillStyle = '#E8B230'; g.fillRect(1650, my0 + 90, 70, 114);
  g.restore();

  return { canvas: cv, merge: uv(0, 0, 1040, 540), culture: uv(0, cy0, W, cy0 + ch), micro: uv(0, my0, W, my0 + mh) };
}
