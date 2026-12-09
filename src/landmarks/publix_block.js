// Publix at The Plaza Midtown (950 West Peachtree St NW) and the plain grey club at Spring and 8th St (887 Spring St).
//
// Plaza Midtown (2006): two condo towers (OSM parts w235009103 / w235009104, drawn by buildings.js) on a podium that
// OSM maps only as the outline w791412997, which the building pass skips. This builds that podium:
//  - the Publix entrance pavilion on the chamfered Spring St / Peachtree Pl corner: brick piers, glazed doors under a
//    teal hipped awning, a glass clerestory with plain green "Publix / FOOD & PHARMACY" lettering (generic
//    sans, no logo), a light grey cornice and hipped cap (InvenTrust photo 1);
//  - brick retail storefronts with a cast-stone base and band (photos 1-4; the 8th St side is mostly blank precast),
//    a one-storey strip along Peachtree Pl in front of the north tower;
//  - light grey precast parking above the retail (one open row under the parapet) and rooftop parking with painted stalls,
//    parked cars and a cart corral (the deck where Publix shoppers park), the vehicle entrance in the 8th St recess;
//  - the residents' amenity deck one level higher between the towers: paving, planting, the saltwater pool (OSM
//    w1451201943) and the round glazed clubhouse (Google aerials in Urbanize Atlanta).
// The club: the Cheetah's former car dealership (since 1987), the nearest club to the Publix. At the user's request
// it is a plain grey, windowless, unnamed box: the five OSM outlines, at heights read off the 2022 street view.
// One merged mesh, one material (one draw call); storefronts, openings, stalls and the letters are painted per pixel.

export const meta = {
  key: 'publix_block',
  name: 'Publix (Plaza Midtown)',
  osmIds: ['w42792925', 'w42792926', 'w42792927', 'w42792928', 'w42792960'],   // the club's outlines
  anchor: [792, -652],              // the Publix corner, Spring St at Peachtree Pl
  facts: [
    'Publix at The Plaza Midtown, 950 West Peachtree St',
    'A 32,550 sq ft urban Publix under two condo towers (2006)',
    'Shoppers park in the deck above the store',
  ],
};

// Surface kinds painted by the shader.
const PLAIN = 0, SHOP = 1, GATE = 2, PAV_F = 3, PAV_S = 4, PARK = 5, DECK = 6, WATER = 7, DRUM = 8, AWN = 9, CLUB = 10;

const LEG = 5;           // chamfer legs at the Publix corner (m): a 7.1 m entrance face
const PAV = 10.8;        // pavilion depth along each street (its 1 m cap stays over the 12 m strip)
const STRIP = 12;        // the one-storey retail strip along Peachtree Pl
const SIGN_W = 5.6;      // lettering width on the pavilion face (m)

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt;
  const out = ctx.world.byId.get('w791412997');
  if (!out) return null;

  // ------------------------------------------------------------------ plan helpers ([[x, z], ...], positive area)
  const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const pos = (P) => (area(P) < 0 ? P.reverse() : P);
  const inPoly = (P, x, z) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, zi] = P[i], [xj, zj] = P[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  // keep the side where nx * x + nz * z <= c (Sutherland-Hodgman)
  const clip = (P, nx, nz, c) => {
    const o = [], f = (p) => nx * p[0] + nz * p[1] - c;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
      if (fa <= 0) o.push(a);
      if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return o;
  };
  // mitred offset, d > 0 outward
  const offset = (P, d) => P.map((v, i) => {
    const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
    const l0 = Math.hypot(v[0] - a[0], v[1] - a[1]), l1 = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const n0 = [(v[1] - a[1]) / l0, -(v[0] - a[0]) / l0], n1 = [(b[1] - v[1]) / l1, -(b[0] - v[0]) / l1];
    const k = d / (1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [v[0] + (n0[0] + n1[0]) * k, v[1] + (n0[1] + n1[1]) * k];
  });
  const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k];

  // the outline, chamfered at the Publix corner (the vertex nearest the Publix POI)
  const O0 = [];
  for (let i = 0; i < out.ring.length; i += 2) O0.push([out.ring[i], out.ring[i + 1]]);
  pos(O0);
  let ci = 0;
  O0.forEach((p, i) => { if (Math.hypot(p[0] - 786.3, p[1] + 644.1) < Math.hypot(O0[ci][0] - 786.3, O0[ci][1] + 644.1)) ci = i; });
  const C = O0[ci], VS = O0[(ci + O0.length - 1) % O0.length], VP = O0[(ci + 1) % O0.length];
  const s = unit(C, VS), p = unit(C, VP);            // along Spring St (south), along Peachtree Pl (east)
  const A = add(C, s, LEG), B = add(C, p, LEG);
  const O = [...O0.slice(0, ci), A, B, ...O0.slice(ci + 1)];
  const np = [p[1], -p[0]];                          // outward normal of the Peachtree Pl edge (north)
  const dP = (q) => -((q[0] - C[0]) * np[0] + (q[1] - C[1]) * np[1]);   // metres in from Peachtree Pl

  // ------------------------------------------------------------------ levels (m, world y)
  const FL = H(...add(add(C, s, LEG / 2), p, LEG / 2)) + 0.15;   // shop floor at the corner door
  const Y1 = FL + 6.4;        // retail roof / first parking level
  const YG = Y1 + 5.8;        // rooftop parking (two open levels below)
  const YD = YG + 3.2;        // residents' amenity deck
  const YP = FL + 9.4;        // pavilion soffit (InvenTrust photo 1, scaled from the 2.13 m doors)

  // ------------------------------------------------------------------ regions (overlapping prisms; the highest wins)
  const cN = -(C[0] * np[0] + C[1] * np[1]) + STRIP;     // dP(q) <= STRIP  <=>  -np.q <= cN
  const Rpav = pos([add(C, s, PAV), A, B, add(C, p, PAV), add(add(C, s, PAV), p, PAV)]);
  const Rn = pos(clip(O, -np[0], -np[1], cN));
  const Rg = pos(clip(O, np[0], np[1], -cN));
  const Rd = pos(clip(clip(clip(O, np[0], np[1], -cN), -1, 0, -838), 0, 1, -578));
  const R = [
    { P: Rg, top: YG, par: 1.1, roof: PARK, wall: SHOP, col: '#D8D8D3' },
    { P: Rn, top: Y1, par: 0.6, roof: PLAIN, wall: SHOP, col: '#D8D8D3', rc: '#8F8E88' },
    { P: Rd, top: YD, par: 1.1, roof: DECK, wall: SHOP, col: '#D8D8D3' },
    { P: Rpav, top: YP, par: 0, roof: PLAIN, wall: PAV_S, col: '#8A4632', rc: '#8F8E88', pav: true },
  ];
  // the club: its five OSM outlines, at absolute tops (street view 2022: ~8 m walls at the corner, taller hall behind)
  const CLUB_TOP = { w42792960: 10.9, w42792926: 10.9, w42792927: 12.4, w42792928: 9.2, w42792925: 11.6 };
  const clubR = [];
  for (const id of Object.keys(CLUB_TOP)) {
    const b = ctx.world.byId.get(id);
    if (!b) continue;
    const P = [];
    for (let i = 0; i < b.ring.length; i += 2) P.push([b.ring[i], b.ring[i + 1]]);
    clubR.push({ P: pos(P), top: CLUB_TOP[id], par: 0, roof: PLAIN, wall: CLUB, col: '#8F908C', rc: '#7D7E7B', club: true });
  }

  // ------------------------------------------------------------------ vertex writer
  const G = { p: [], n: [], c: [], k: [], i: [], nv: 0 };
  let col = [0, 0, 0], kind = PLAIN;
  const style = (k, hex) => { kind = k; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16)); };
  const vx = (x, y, z, nx, ny, nz, a, b, w) => {
    G.p.push(x, y, z); G.n.push(nx, ny, nz); G.c.push(...col); G.k.push(kind, a, b, w);
    return G.nv++;
  };
  // quad from 4 vertex ids, wound so the face normal agrees with (nx, ny, nz)
  function quad(v, nx, ny, nz) {
    const q = (j) => [G.p[v[j] * 3], G.p[v[j] * 3 + 1], G.p[v[j] * 3 + 2]];
    const a = q(0), b = q(1), c = q(2);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const d = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz;
    if (d < 0) G.i.push(v[0], v[2], v[1], v[0], v[3], v[2]); else G.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
  }
  // flat polygon at height y facing up (+1) or down (-1); shader coords = world x, z
  function flat(P, y, up = 1) {
    const ids = P.map((q) => vx(q[0], y, q[1], 0, up, 0, q[0], q[1], y));
    const tri = THREE.ShapeUtils.triangulateShape(P.map((q) => new THREE.Vector2(q[0], q[1])), []);
    for (const [a, b, c] of tri) {
      const [ax, , az] = [G.p[ids[a] * 3], 0, G.p[ids[a] * 3 + 2]], [bx, bz] = [G.p[ids[b] * 3], G.p[ids[b] * 3 + 2]], [cx, cz] = [G.p[ids[c] * 3], G.p[ids[c] * 3 + 2]];
      const cr = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);   // > 0: facing -y in this frame (z south)
      if ((cr < 0) === (up > 0)) G.i.push(ids[a], ids[b], ids[c]); else G.i.push(ids[a], ids[c], ids[b]);
    }
  }
  // vertical wall from a to b ([x, z]) with per-end bottoms; shader a = u, b = y, w = ground under the end
  function wall(a, b, ua, ub, ya0, yb0, ya1, yb1, nx, nz) {
    quad([vx(a[0], ya0, a[1], nx, 0, nz, ua, ya0, H(a[0], a[1])), vx(b[0], yb0, b[1], nx, 0, nz, ub, yb0, H(b[0], b[1])),
      vx(b[0], yb1, b[1], nx, 0, nz, ub, yb1, H(b[0], b[1])), vx(a[0], ya1, a[1], nx, 0, nz, ua, ya1, H(a[0], a[1]))], nx, 0, nz);
  }
  // oriented box (5 faces, the bottom left out: every box stands on something)
  function box(cx, cz, yaw, hl, hw, y0, y1) {
    const ca = Math.cos(yaw), sa = Math.sin(yaw);
    const P = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([l, w]) => [cx + l * ca - w * sa, cz + l * sa + w * ca]);
    for (let i = 0; i < 4; i++) {
      const a = P[i], b = P[(i + 1) % 4], d = unit(a, b);
      // the side normal that points away from the centre
      const m = [(a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cz], o = m[1] * d[0] - m[0] * d[1] > 0 ? 1 : -1;
      wall(a, b, 0, hl * 2, y0, y0, y1, y1, -d[1] * o, d[0] * o);
    }
    flat(P, y1, 1);
  }

  // ------------------------------------------------------------------ prisms: walls only where nothing covers them
  // For each region edge, split at every crossing with another region, and per piece: skip it if a higher region
  // covers its inside, or if a region at least as high stands outside it; otherwise wall from the neighbour's top (or
  // the ground) up to the region's top (+ parapet with an inner face and a coping).
  function prisms(list) {
    const topAt = (x, z, skip) => {
      let t = -Infinity;
      list.forEach((Q, qi) => { if (qi !== skip && inPoly(Q.P, x, z)) t = Math.max(t, Q.top); });
      return t;
    };
    const covered = (x, z, ri) => list.some((Q, qi) => qi !== ri && inPoly(Q.P, x, z) && (Q.top > list[ri].top || (Q.top === list[ri].top && qi < ri)));
    list.forEach((Rg_, ri) => {
      const P = Rg_.P, inner = Rg_.par > 0 ? offset(P, -0.3) : null;
      let u = 0;
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 0.01) continue;
        const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [d[1], -d[0]];
        const ts = [0, 1];
        list.forEach((Q, qi) => {
          if (qi === ri) return;
          for (let j = 0; j < Q.P.length; j++) {
            const c = Q.P[j], e = Q.P[(j + 1) % Q.P.length];
            // vertex on this edge
            const t = ((c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1]) / len, off = (c[0] - a[0]) * n[0] + (c[1] - a[1]) * n[1];
            if (Math.abs(off) < 0.08 && t > 0 && t < 1) ts.push(t);
            // proper crossing
            const ex = e[0] - c[0], ez = e[1] - c[1], den = d[0] * ez - d[1] * ex;
            if (Math.abs(den) < 1e-9) continue;
            const tt = ((c[0] - a[0]) * ez - (c[1] - a[1]) * ex) / den / len, w = ((c[0] - a[0]) * d[1] - (c[1] - a[1]) * d[0]) / den;
            if (tt > 0 && tt < 1 && w >= 0 && w <= 1) ts.push(tt);
          }
        });
        ts.sort((x, y) => x - y);
        const edgeKind = Rg_.kinds ? Rg_.kinds[i] : Rg_.wall;
        for (let k = 0; k + 1 < ts.length; k++) {
          const t0 = ts[k], t1 = ts[k + 1];
          if ((t1 - t0) * len < 0.02) continue;
          const tm = (t0 + t1) / 2, m = [a[0] + (b[0] - a[0]) * tm, a[1] + (b[1] - a[1]) * tm];
          if (covered(m[0] - n[0] * 0.15, m[1] - n[1] * 0.15, ri)) continue;
          const nb = topAt(m[0] + n[0] * 0.15, m[1] + n[1] * 0.15, ri);
          if (nb >= Rg_.top) continue;
          // columns of <= 4 m so a ground-standing wall follows the terrain
          const nc = Math.max(1, Math.ceil(((t1 - t0) * len) / 4)), yTop = Rg_.top + Rg_.par;
          style(edgeKind, Rg_.col);
          for (let c = 0; c < nc; c++) {
            const ta = t0 + ((t1 - t0) * c) / nc, tb = t0 + ((t1 - t0) * (c + 1)) / nc;
            const pa = [a[0] + (b[0] - a[0]) * ta, a[1] + (b[1] - a[1]) * ta], pb = [a[0] + (b[0] - a[0]) * tb, a[1] + (b[1] - a[1]) * tb];
            const ya = Number.isFinite(nb) ? nb - 0.05 : H(pa[0], pa[1]) - 0.6, yb = Number.isFinite(nb) ? nb - 0.05 : H(pb[0], pb[1]) - 0.6;
            const ua = Rg_.uFn ? Rg_.uFn(i, ta * len, len) : u + ta * len, ub = Rg_.uFn ? Rg_.uFn(i, tb * len, len) : u + tb * len;
            wall(pa, pb, ua, ub, ya, yb, yTop, yTop, n[0], n[1]);
          }
          if (inner) {   // parapet: inner face and coping
            const ia = [inner[i][0] + (inner[(i + 1) % P.length][0] - inner[i][0]) * t0, inner[i][1] + (inner[(i + 1) % P.length][1] - inner[i][1]) * t0];
            const ib = [inner[i][0] + (inner[(i + 1) % P.length][0] - inner[i][0]) * t1, inner[i][1] + (inner[(i + 1) % P.length][1] - inner[i][1]) * t1];
            const pa = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], pb = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
            style(edgeKind, Rg_.col);
            wall(ib, ia, u + t1 * len, u + t0 * len, Rg_.top - 0.05, Rg_.top - 0.05, yTop, yTop, -n[0], -n[1]);
            style(PLAIN, '#C9C3B4');
            quad([vx(pa[0], yTop, pa[1], 0, 1, 0, 0, 0, 0), vx(pb[0], yTop, pb[1], 0, 1, 0, 0, 0, 0), vx(ib[0], yTop, ib[1], 0, 1, 0, 0, 0, 0), vx(ia[0], yTop, ia[1], 0, 1, 0, 0, 0, 0)], 0, 1, 0);
          }
        }
        u += len;
      }
      style(Rg_.roof, Rg_.rc || Rg_.col);
      if (Rg_.roof === PARK) style(PARK, '#A9A69E');
      if (Rg_.roof === DECK) style(DECK, '#C9C1B0');
      flat(P, Rg_.top, 1);
    });
  }

  // pavilion faces: the corner face (u 0..LF across it) and the two street faces (u = metres from the corner face)
  const LF = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const pavR = R[3];
  pavR.kinds = pavR.P.map((q, i) => {
    const r = pavR.P[(i + 1) % pavR.P.length];
    const isF = (Math.hypot(q[0] - A[0], q[1] - A[1]) < 0.01 && Math.hypot(r[0] - B[0], r[1] - B[1]) < 0.01) ||
      (Math.hypot(q[0] - B[0], q[1] - B[1]) < 0.01 && Math.hypot(r[0] - A[0], r[1] - A[1]) < 0.01);
    return isF ? PAV_F : PAV_S;
  });
  pavR.uFn = (i, t, len) => {
    const q = pavR.P[i], r = pavR.P[(i + 1) % pavR.P.length];
    // corner face: u runs from B (the left as you face the doors) to A, so the lettering reads the right way round
    if (pavR.kinds[i] === PAV_F) return Math.hypot(q[0] - B[0], q[1] - B[1]) < 0.01 ? t : len - t;
    // street faces: distance from the corner face; inner faces get large u (plain brick)
    const qa = Math.min(Math.hypot(q[0] - A[0], q[1] - A[1]), Math.hypot(q[0] - B[0], q[1] - B[1]));
    const ra = Math.min(Math.hypot(r[0] - A[0], r[1] - A[1]), Math.hypot(r[0] - B[0], r[1] - B[1]));
    if (qa < 0.01) return t;
    if (ra < 0.01) return len - t;
    return 100 + t;
  };
  // the 8th St recess (the long edge facing south inside the notch) holds the garage entrance: u centred on it
  {
    const g = R[0];
    let best = -1, bl = 0;
    g.P.forEach((q, i) => {
      const r = g.P[(i + 1) % g.P.length], l = Math.hypot(r[0] - q[0], r[1] - q[1]), mz = (q[1] + r[1]) / 2;
      if (mz > -562 && mz < -554 && l > 20 && l > bl) { best = i; bl = l; }
    });
    if (best >= 0) {
      g.kinds = g.P.map((_, i) => (i === best ? GATE : SHOP));
      g.uFn = (i, t, len) => (i === best ? t - len / 2 : t + i * 37.0);
    }
  }
  prisms(R);
  prisms(clubR);

  // ------------------------------------------------------------------ pavilion cap: soffit, fascia, hipped top
  {
    const Pv = pavR.P, Ov = offset(Pv, 1.0), In = offset(Pv, -3.0), y0 = YP, y1 = YP + 0.7, y2 = YP + 2.2;
    style(PLAIN, '#CFCBC2');
    for (let i = 0; i < Pv.length; i++) {
      const j = (i + 1) % Pv.length, a = Ov[i], b = Ov[j], d = unit(a, b), n = [d[1], -d[0]];
      wall(a, b, 0, 1, y0, y0, y1, y1, n[0], n[1]);
      // soffit strip (faces down)
      quad([vx(Pv[i][0], y0, Pv[i][1], 0, -1, 0, 0, 0, 0), vx(Pv[j][0], y0, Pv[j][1], 0, -1, 0, 0, 0, 0), vx(b[0], y0, b[1], 0, -1, 0, 0, 0, 0), vx(a[0], y0, a[1], 0, -1, 0, 0, 0, 0)], 0, -1, 0);
      // hip slope
      const ia = In[i], ib = In[j];
      const sn = [n[0] * (1.5 / 3.27), 3.0 / 3.27, n[1] * (1.5 / 3.27)];   // 1.5 m rise over a 3 m run
      style(PLAIN, '#C4C0B7');
      quad([vx(a[0], y1, a[1], sn[0], sn[1], sn[2], 0, 0, 0), vx(b[0], y1, b[1], sn[0], sn[1], sn[2], 0, 0, 0), vx(ib[0], y2, ib[1], sn[0], sn[1], sn[2], 0, 0, 0), vx(ia[0], y2, ia[1], sn[0], sn[1], sn[2], 0, 0, 0)], sn[0], sn[1], sn[2]);
      style(PLAIN, '#CFCBC2');
    }
    style(PLAIN, '#B9B5AC');
    flat(In, y2, 1);
  }

  // ------------------------------------------------------------------ teal hipped awning over the doors
  {
    const d = unit(A, B), n = [d[1], -d[0]];    // outward (the corner side)
    const mid = add(A, d, LF / 2), hw = 3.3, dep = 2.3;
    const yW = FL + 3.85, yF = FL + 3.2, yU = FL + 2.9;
    const w0 = add(mid, d, -hw), w1 = add(mid, d, hw);
    const f0 = add(add(w0, n, dep), d, 0.6), f1 = add(add(w1, n, dep), d, -0.6);   // hipped ends
    const e0 = add(w0, n, 0.02), e1 = add(w1, n, 0.02);
    style(AWN, '#2E7E7C');
    // sloped top (normal up and out)
    const tl = Math.hypot(dep, yW - yF), sn = [n[0] * (yW - yF) / tl, dep / tl, n[1] * (yW - yF) / tl];
    quad([vx(e0[0], yW, e0[1], ...sn, 0, 0, 0), vx(e1[0], yW, e1[1], ...sn, hw * 2, 0, 0), vx(f1[0], yF, f1[1], ...sn, hw * 2 - 0.6, 0, 0), vx(f0[0], yF, f0[1], ...sn, 0.6, 0, 0)], ...sn);
    // valance
    quad([vx(f0[0], yU, f0[1], n[0], 0, n[1], 0.6, 0, 0), vx(f1[0], yU, f1[1], n[0], 0, n[1], hw * 2 - 0.6, 0, 0), vx(f1[0], yF, f1[1], n[0], 0, n[1], hw * 2 - 0.6, 0, 0), vx(f0[0], yF, f0[1], n[0], 0, n[1], 0.6, 0, 0)], n[0], 0, n[1]);
    // hipped ends (from the wall to the valance)
    for (const [e, f, sgn] of [[e0, f0, -1], [e1, f1, 1]]) {
      const nn = [d[0] * sgn, d[1] * sgn];
      quad([vx(e[0], yU, e[1], nn[0], 0, nn[1], 0, 0, 0), vx(f[0], yU, f[1], nn[0], 0, nn[1], 0, 0, 0), vx(f[0], yF, f[1], nn[0], 0, nn[1], 0, 0, 0), vx(e[0], yW, e[1], nn[0], 0, nn[1], 0, 0, 0)], nn[0], 0, nn[1]);
    }
    // underside
    style(PLAIN, '#2A5C5B');
    quad([vx(e0[0], yU, e0[1], 0, -1, 0, 0, 0, 0), vx(e1[0], yU, e1[1], 0, -1, 0, 0, 0, 0), vx(f1[0], yU, f1[1], 0, -1, 0, 0, 0, 0), vx(f0[0], yU, f0[1], 0, -1, 0, 0, 0, 0)], 0, -1, 0);
  }

  // ------------------------------------------------------------------ brick paving in the corner forecourt
  {
    style(PLAIN, '#9C5B45');
    const N = 6, ids = [];
    const pt = (i, j) => { const a = C, b = add(C, s, LEG), c = add(C, p, LEG); return [a[0] + (b[0] - a[0]) * (i / N) + (c[0] - a[0]) * (j / N), a[1] + (b[1] - a[1]) * (i / N) + (c[1] - a[1]) * (j / N)]; };
    for (let i = 0; i <= N; i++) { ids.push([]); for (let j = 0; j <= N - i; j++) { const q = pt(i, j); ids[i].push(vx(q[0], H(q[0], q[1]) + 0.07, q[1], 0, 1, 0, q[0], q[1], 0)); } }
    const tri = (a, b, c) => {
      const P3 = (v) => [G.p[v * 3], G.p[v * 3 + 2]];
      const [ax, az] = P3(a), [bx, bz] = P3(b), [cx, cz] = P3(c);
      if ((bx - ax) * (cz - az) - (bz - az) * (cx - ax) < 0) G.i.push(a, b, c); else G.i.push(a, c, b);
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {
      tri(ids[i][j], ids[i + 1][j], ids[i][j + 1]);
      if (j + 1 <= N - i - 1) tri(ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]);
    }
  }

  // ------------------------------------------------------------------ amenity deck: pool, clubhouse drum, planters
  const pool = ctx.world.areas.find((a) => a.id === 'w1451201943');
  if (pool) {
    const P = [];
    for (let i = 0; i < pool.ring.length; i += 2) P.push([pool.ring[i], pool.ring[i + 1]]);
    pos(P);
    style(PLAIN, '#E2DDD0');
    flat(offset(P, 0.7), YD + 0.05, 1);
    style(WATER, '#4C9FB5');
    flat(P, YD + 0.1, 1);
  }
  const DC = [846, -587], DR = 6.5, DH = 4.2, NS = 24;
  {
    style(DRUM, '#3E4F5C');
    for (let k = 0; k < NS; k++) {
      const a0 = (k / NS) * Math.PI * 2, a1 = ((k + 1) / NS) * Math.PI * 2, am = (a0 + a1) / 2;
      const pa = [DC[0] + Math.cos(a0) * DR, DC[1] + Math.sin(a0) * DR], pb = [DC[0] + Math.cos(a1) * DR, DC[1] + Math.sin(a1) * DR];
      const ua = (a0 * DR), ub = (a1 * DR);
      quad([vx(pa[0], YD - 0.05, pa[1], Math.cos(a0), 0, Math.sin(a0), ua, YD - 0.05, 0), vx(pb[0], YD - 0.05, pb[1], Math.cos(a1), 0, Math.sin(a1), ub, YD - 0.05, 0),
        vx(pb[0], YD + DH, pb[1], Math.cos(a1), 0, Math.sin(a1), ub, YD + DH, 0), vx(pa[0], YD + DH, pa[1], Math.cos(a0), 0, Math.sin(a0), ua, YD + DH, 0)], Math.cos(am), 0, Math.sin(am));
    }
    const ring = [];
    for (let k = 0; k < NS; k++) { const a = (k / NS) * Math.PI * 2; ring.push([DC[0] + Math.cos(a) * DR, DC[1] + Math.sin(a) * DR]); }
    pos(ring);
    style(PLAIN, '#7E8A70');   // planted roof with solar panels painted by noise
    flat(ring, YD + DH, 1);
  }
  style(PLAIN, '#8C8478');
  const PLANTERS = [[868, -590, 1.57, 2.4, 0.9], [842, -604, 0.0, 2.2, 0.9], [880, -620, 1.4, 3.2, 0.9]];
  for (const [x, z, yaw, hl, hw] of PLANTERS) {
    if (!inPoly(Rd, x, z)) continue;
    style(PLAIN, '#8C8478');
    box(x, z, yaw, hl, hw, YD - 0.05, YD + 0.55);
    style(PLAIN, '#4F7A33');
    box(x, z, yaw, hl - 0.12, hw - 0.12, YD + 0.55, YD + 0.9);
  }

  // ------------------------------------------------------------------ rooftop parking: cars and a cart corral
  // Stalls run along Spring St: modules of two 5.5 m stall rows and a 7 m aisle eastward, 2.7 m stalls northward.
  const NAX = [-s[0], -s[1]], EAX = [-NAX[1], NAX[0]];   // north along Spring St; east = north turned clockwise
  const O_STALL = add(add(VS, EAX, 1.2), NAX, 1.0);
  const stallAt = (e, n) => [O_STALL[0] + EAX[0] * e + NAX[0] * n, O_STALL[1] + EAX[1] * e + NAX[1] * n];
  const CAR = ['#1F2328', '#C9CCCF', '#7A8088', '#E8E8E6', '#33465E', '#7E2A2A', '#4A4E52', '#B7B2A6'];
  const yawCar = Math.atan2(EAX[1], EAX[0]);
  const free = (q, m) => inPoly(Rg, q[0], q[1]) && !inPoly(offset(Rd, m), q[0], q[1]) && !inPoly(offset(Rpav, m), q[0], q[1]) &&
    inPoly(offset(Rg, -m), q[0], q[1]);
  let cars = 0, h = 7;
  const rnd = () => ((h = (h * 16807) % 2147483647) / 2147483647);
  for (let mod = 0; mod < 7; mod++) for (const row of [2.75, 8.25]) for (let j = 0; j < 40; j++) {
    const q = stallAt(mod * 18 + row, j * 2.7 + 1.35);
    if (!free(q, 3.2) || rnd() > 0.42 || cars >= 30) continue;
    const body = CAR[Math.floor(rnd() * CAR.length)];
    style(PLAIN, body);
    box(q[0], q[1], yawCar, 2.3, 0.9, YG - 0.02, YG + 0.85);
    style(PLAIN, '#2B3036');                     // windows
    box(q[0], q[1], yawCar, 1.2, 0.8, YG + 0.85, YG + 1.28);
    style(PLAIN, body);                          // roof panel
    box(q[0], q[1], yawCar, 1.05, 0.74, YG + 1.28, YG + 1.4);
    cars++;
    // a collider per parked car so nobody walks or drives through it
    const ca = Math.cos(yawCar), sa = Math.sin(yawCar);
    const ring = [[-2.3, -0.9], [2.3, -0.9], [2.3, 0.9], [-2.3, 0.9]].map(([l, w]) => [q[0] + l * ca - w * sa, q[1] + l * sa + w * ca]);
    ctx.collide.addPolygon(new Float32Array(pos(ring).flat()), { top: YG + 1.4, bottom: YG - 0.1, id: 'publix_block:car' + cars });
  }
  // cart corral: two rails on posts round a row of nested carts, in an aisle near the stair core (pavilion)
  {
    let q = null;
    for (let j = 0; j < 40 && !q; j++) { const c = stallAt(12.5, j * 2.7 + 1.35); if (free(c, 3.0) && Math.hypot(c[0] - A[0], c[1] - A[1]) > 20) q = c; }
    if (q) {
      const yw = Math.atan2(NAX[1], NAX[0]);
      style(PLAIN, '#A3A7AB');
      for (const sd of [-0.55, 0.55]) {
        const c = add(q, EAX, sd);
        box(c[0], c[1], yw, 2.0, 0.03, YG + 0.75, YG + 0.82);
        for (const t of [-1.95, 1.95]) { const pp = add(c, NAX, t); box(pp[0], pp[1], yw, 0.03, 0.03, YG - 0.02, YG + 0.82); }
      }
      style(PLAIN, '#C14B3B');   // red cart handles and baskets read as carts at 20 m
      for (let k = 0; k < 4; k++) { const c = add(q, NAX, -1.2 + k * 0.45); box(c[0], c[1], yw, 0.45, 0.28, YG - 0.02, YG + 0.95); }   // nested carts: one solid stack on the deck
    }
  }

  // ------------------------------------------------------------------ the club's door (plain, dark, no sign)
  {
    const b = ctx.world.byId.get('w42792960');
    if (b) {
      // west face of the corner block, near 8th St
      const x = 799.66, z = -526.5, y0 = H(x - 0.5, z);
      style(PLAIN, '#3D3F42');
      const a = [x - 0.08, z - 0.95], c = [x - 0.08, z + 0.95];
      wall(c, a, 0, 1, y0 - 0.3, y0 - 0.3, y0 + 2.4, y0 + 2.4, -1, 0);
      wall([x, z - 0.95], a, 0, 1, y0 - 0.3, y0 - 0.3, y0 + 2.4, y0 + 2.4, 0, -1);
      wall(c, [x, z + 0.95], 0, 1, y0 - 0.3, y0 - 0.3, y0 + 2.4, y0 + 2.4, 0, 1);
      quad([vx(a[0], y0 + 2.4, a[1], 0, 1, 0, 0, 0, 0), vx(c[0], y0 + 2.4, c[1], 0, 1, 0, 0, 0, 0), vx(x, y0 + 2.4, z + 0.95, 0, 1, 0, 0, 0, 0), vx(x, y0 + 2.4, z - 0.95, 0, 1, 0, 0, 0, 0)], 0, 1, 0);
    }
  }

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(G.c), 3, true));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(G.k, 4));
  geo.setIndex(G.nv > 65535 ? new THREE.Uint32BufferAttribute(G.i, 1) : new THREE.Uint16BufferAttribute(G.i, 1));
  geo.computeBoundingSphere();
  const sign = signTexture(THREE);
  const mesh = new THREE.Mesh(geo, material(look, sign, { FL, Y1, YG, YD, LF, NAX, EAX, O_STALL }));
  mesh.matrixAutoUpdate = false;
  mesh.name = 'publix_block';
  const group = new THREE.Group();
  group.name = 'landmark:publix_block';
  group.add(mesh);
  ctx.castShadow(mesh);

  // ------------------------------------------------------------------ collision, anchors, keep-clear rings
  const F = (P) => new Float32Array(P.flat());
  const low = (P) => Math.min(...P.map((q) => H(q[0], q[1]))) - 3;
  const Cl = ctx.collide;
  Cl.addPolygon(F(Rg), { top: YG, bottom: low(Rg), id: 'publix_block:deck' });
  Cl.addPolygon(F(Rn), { top: Y1, bottom: low(Rn), id: 'publix_block:strip' });
  Cl.addPolygon(F(Rd), { top: YD, bottom: low(Rd), id: 'publix_block:amenity' });
  // the cap follows the hip: the 1 m overhang band, then the flat top inside the slopes
  Cl.addPolygon(F(offset(Rpav, 1.0)), { top: YP + 0.7, bottom: YP - 0.1, id: 'publix_block:cap' });
  Cl.addPolygon(F(offset(Rpav, -3.0)), { top: YP + 2.2, bottom: YP + 0.7, id: 'publix_block:capTop' });
  Cl.addPolygon(F(Rpav), { top: YP, bottom: low(Rpav), id: 'publix_block:pavilion' });
  Cl.addCircle(DC[0], DC[1], DR, { top: YD + DH, bottom: YD - 0.5, id: 'publix_block:clubhouse' }, 16);
  // parapets of the rooftop parking and the deck railing: thin walls so nobody walks off the roof
  for (const [Rr, y, id] of [[Rg, YG, 'pg'], [Rd, YD, 'pd']]) {
    const In = offset(Rr, -0.3);
    Rr.forEach((q, i) => {
      const j = (i + 1) % Rr.length;
      Cl.addPolygon(F([q, Rr[j], In[j], In[i]]), { top: y + 1.1, bottom: y - 0.1, id: `publix_block:${id}${i}` });
    });
  }
  for (const r of clubR) Cl.addPolygon(F(r.P), { top: r.top, bottom: low(r.P), id: 'publix_block:club' });
  const door = add(add(C, s, LEG / 2), p, LEG / 2);
  ctx.anchors.publix = { pos: new THREE.Vector3(door[0], FL, door[1]), name: 'Publix' };
  ctx.treeless.push(F(pos([C, A, B])), F(O));
  return group;
}

// ---------------------------------------------------------------------- sign masks
// Plain bold sans "Publix" (R) over "FOOD & PHARMACY" (G); no logo mark.
function signTexture(THREE) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = 1024; cv.height = 448;
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 448);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.globalCompositeOperation = 'lighter';
  g.font = '700 330px "Helvetica Neue", Helvetica, Arial, sans-serif';
  g.fillStyle = '#ff0000'; g.fillText('Publix', 512, 300, 1010);
  g.font = '700 92px "Helvetica Neue", Helvetica, Arial, sans-serif';
  g.fillStyle = '#00ff00'; g.fillText('FOOD & PHARMACY', 512, 425, 1000);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------------- the material
function material(look, signTex, L) {
  const u = (hex) => ({ value: look.linV(hex) });
  const f = (x) => x.toFixed(3);
  const s0 = (L.LF - SIGN_W) / 2, s1 = s0 + SIGN_W, t0 = 4.6, t1 = t0 + (SIGN_W * 448) / 1024;
  return look.litMaterial({
    vertexColors: true,
    uniforms: {
      uSign: { value: signTex },
      uBrick: u('#8C4733'), uStone: u('#CDBFA3'), uFrame: u('#34373A'), uGlass: u('#3E4F5C'), uDeckIn: u('#2C2E30'),
      uLine: u('#E8E4D8'), uGreen: u('#6CBE45'), uRail: u('#8FA6AE'), uPlant: u('#4F7A33'), uPanel: u('#2C3640'),
    },
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vColor = pow(vColor, vec3(2.2)); vK = aK;',
    fragmentPars: /* glsl */ `
uniform sampler2D uSign;
uniform vec3 uBrick, uStone, uFrame, uGlass, uDeckIn, uLine, uGreen, uRail, uPlant, uPanel;
varying vec4 vK;
const vec3 WARM = vec3(1.0, 0.7, 0.42);
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
// storefront glass with the lit shop behind it (v: height in the opening, 0..1)
vec3 shopGlass(float wy) { return uGlass * (0.8 + 0.5 * wy) + uHorizon * (0.05 + 0.14 * wy); }
vec3 brick(vec3 c, float y, float aa) {
  float course = thin(abs(fract(y / 0.2) - 0.5) * 0.2, 0.012, aa) * (1.0 - smoothstep(0.02, 0.05, aa));
  return c * (0.9 + 0.16 * vnoise(vWorld.xz * 1.7 + y * 2.3)) * (1.0 - 0.25 * course);
}`,
    fragmentMain: /* glsl */ `
int kd = int(vK.x + 0.5);
float a = vK.y, b = vK.z, w = vK.w;
vec2 suv = vec2((a - ${f(s0)}) / ${f(s1 - s0)}, (b - ${f(L.FL)} - ${f(t0)}) / ${f(t1 - t0)});
vec3 sg = texture(uSign, clamp(suv, 0.0, 1.0)).rgb;   // read in uniform control flow; only the corner face uses it
float aa = max(fwidth(a), 1e-4), ab = max(fwidth(b), 1e-4);
vec3 base = vColor;
float y = vWorld.y;
if (kd == ${SHOP} || kd == ${GATE}) {
  float v = y - w;                                      // above the sidewalk under this spot
  if (y < ${f(L.Y1)}) {
    // retail: cast-stone base, 6 m bays of storefront between brick piers, cast-stone band under the deck
    float head = clamp(${f(L.Y1)} - 1.4 - w, 2.6, 4.4);
    float bw = 6.0, fx = (fract(a / bw) - 0.5) * bw, bay = floor(a / bw);
    float gate = kd == ${GATE} ? inside(abs(a), -1.0, 3.6, aa) * inside(v, -1.0, 4.3, ab) : 0.0;
    // the 8th St (south) side is mostly blank precast: only about 1 bay in 5 has glass
    float south = step(0.7, n.z);
    float opening = inside(abs(fx), -1.0, bw * 0.5 - 0.55, aa) * step(mix(0.16, 0.8, south), hash2(vec2(bay, 3.0))) * (1.0 - gate);
    // where the street drops away (8th St side) the shop floor is taller: an upper row of glass under the band
    float top2 = ${f(L.Y1)} - 1.0 - w, has2 = step(head + 2.0, top2);
    float gl = (inside(v, 0.55, head, ab) + has2 * inside(v, head + 0.6, top2, ab)) * opening;
    float mull = thin(abs(fract(fx / 1.62 + 0.5) - 0.5) * 1.62, 0.04, aa) + inside(v, 2.55, 2.65, ab);
    float frame = clamp(mull, 0.0, 1.0) * gl + (inside(v, 0.5, 0.6, ab) + inside(v, head - 0.1, head, ab)) * opening;
    albedo = brick(uBrick, y, ab);
    albedo = mix(albedo, uStone * (0.95 + 0.08 * vnoise(vWorld.xz)), max(step(v, 0.5), inside(y, ${f(L.Y1)} - 0.75, ${f(L.Y1)} + 0.1, ab)));
    vec3 g = shopGlass(clamp((v - 0.55) / max(head - 0.55, 0.1), 0.0, 1.0));
    albedo = mix(albedo, g, gl);
    albedo = mix(albedo, uFrame, clamp(frame, 0.0, 1.0));
    float lit = step(0.25, hash2(vec2(bay, 11.0)));
    emissive += WARM * (0.24 + 0.16 * hash2(vec2(bay, 5.0))) * gl * (1.0 - clamp(frame, 0.0, 1.0)) * lit * (0.05 + 0.95 * uNight);
    // the deck's vehicle entrance in the 8th St recess: a dark opening with a steel header and the ramp lights
    albedo = mix(albedo, uDeckIn * (0.8 + 0.4 * smoothstep(0.0, 4.0, v)), gate);
    albedo = mix(albedo, uFrame, inside(abs(a), -1.0, 3.75, aa) * inside(v, 4.3, 4.55, ab) * (kd == ${GATE} ? 1.0 : 0.0));
    emissive += vec3(1.0, 0.86, 0.66) * 0.12 * gate * step(3.4, v) * (0.2 + 0.8 * uNight);
    albedo = mix(albedo, base * (0.95 + 0.06 * vnoise(vWorld.xz)), south * (1.0 - gate) * (1.0 - gl));
    emissive *= 1.0 - 0.8 * south * (1.0 - gate);
  } else if (y < ${f(L.YG + 1.2)}) {
    // parking: light grey precast, one open row (2.6-4.7 m above the retail roof), columns every 8 m; the parapet on top
    float lv = y - ${f(L.Y1)}, fz = mod(lv, 2.9), lvl = floor(lv / 2.9), fo = lv - 2.6;
    float fx = (fract(a / 8.0) - 0.5) * 8.0;
    float open = inside(lv, 2.6, 4.7, ab) * inside(abs(fx), 0.35, 9.0, aa);
    albedo = base * (0.93 + 0.1 * vnoise(vec2(a * 0.4, y * 0.8)));
    albedo *= 1.0 - 0.18 * thin(abs(fz - 1.05), 0.03, ab) * (1.0 - open);
    // inside the deck: dark, with car shapes and the ceiling lights
    float car = step(0.45, hash2(vec2(floor(a / 2.7), lvl))) * step(fo, 1.3);
    vec3 inner = mix(uDeckIn, uDeckIn * 1.6, car);
    albedo = mix(albedo, inner, open);
    albedo = mix(albedo, base * 1.08, inside(y, ${f(L.YG)} + 1.0, ${f(L.YG)} + 1.2, ab));
    emissive += vec3(1.0, 0.9, 0.74) * 0.16 * open * (1.0 - car) * smoothstep(1.5, 2.0, fo) * (0.1 + 0.9 * uNight);
  } else {
    // the amenity deck's edge: precast with reveals, then the glass railing
    albedo = base * (0.95 + 0.08 * vnoise(vec2(a * 0.3, y)));
    albedo *= 1.0 - 0.15 * thin(abs(fract(a / 3.0 + 0.5) - 0.5) * 3.0, 0.02, aa);
    float rail = step(${f(L.YD)}, y);
    float post = thin(abs(fract(a / 1.5 + 0.5) - 0.5) * 1.5, 0.03, aa) + inside(y, ${f(L.YD)} + 1.0, ${f(L.YD)} + 1.2, ab);
    albedo = mix(albedo, mix(uRail * 0.75 + uHorizon * 0.12, uFrame, clamp(post, 0.0, 1.0)), rail);
  }
} else if (kd == ${PAV_F} || kd == ${PAV_S}) {
  // the Publix pavilion: v above the shop floor; a across the corner face, or metres from it on the street faces
  float v = y - ${f(L.FL)};
  bool front = kd == ${PAV_F};
  float pierL = front ? min(a, ${f(L.LF)} - a) : 99.0;
  float sideGlass = front ? 1.0 : step(a, 5.2);
  albedo = brick(uBrick, y, ab);
  // shop level: glass doors and windows on the corner face; one display window round each corner
  float gS = front ? inside(pierL, 1.05, 99.0, aa) : inside(a, 0.6, 4.6, aa);
  float gl0 = gS * inside(v, 0.25, 2.75, ab);
  float fx0 = front ? a - ${f(L.LF / 2)} : a;
  float m0 = thin(abs(fract(fx0 / (front ? 1.55 : 1.33) + 0.5) - 0.5) * (front ? 1.55 : 1.33), 0.045, aa) + inside(v, 2.45, 2.55, ab);
  float doors = front ? inside(abs(fx0), -1.0, 1.4, aa) * inside(v, 0.0, 2.45, ab) : 0.0;
  // clerestory: glass from just above the awning to 9 m
  float gS1 = front ? inside(pierL, 0.75, 99.0, aa) : sideGlass * inside(a, 0.4, 5.2, aa);
  float gl1 = gS1 * inside(v, 3.9, 9.0, ab);
  float pitch = front ? ${f((L.LF - 1.5) / 7)} : 1.6;
  float m1 = thin(abs(fract((front ? a - 0.75 : a - 0.4) / pitch + 0.5) - 0.5) * pitch, 0.05, aa) + inside(v, 6.0, 6.1, ab) + inside(v, 7.6, 7.7, ab);
  float gl = max(gl0, gl1);
  float frame = clamp(gl0 * m0 + gl1 * m1, 0.0, 1.0) * (1.0 - doors * 0.6);
  vec3 g = shopGlass(clamp((v - 0.25) / 9.0, 0.0, 1.0) * 0.6 + 0.4 * fract(v / 3.6));
  albedo = mix(albedo, g, gl);
  albedo = mix(albedo, uFrame, frame);
  // cream band under the cornice
  albedo = mix(albedo, uStone, inside(v, 9.0, 9.5, ab));
  albedo = mix(albedo, uStone, step(v, 0.25) * (1.0 - doors));
  // the lettering on the corner face (green, glowing at night)
  float letters = front ? clamp(sg.r + sg.g, 0.0, 1.0) * step(0.0, suv.x) * step(suv.x, 1.0) * step(0.0, suv.y) * step(suv.y, 1.0) : 0.0;
  albedo = mix(albedo, uGreen, letters);
  emissive += uGreen * 1.6 * letters * (0.15 + 0.85 * uNight);
  // the store at night: cool-white ceiling lights high up, a dimmer warm glow lower down, behind the mullions
  float inLit = mix(0.16, 0.34, smoothstep(2.0, 9.0, v)) * (0.85 + 0.3 * vnoise(vec2(a * 0.7, v * 0.5)));
  emissive += vec3(1.0, 0.9, 0.74) * inLit * gl * (1.0 - frame) * (1.0 - letters) * (0.06 + 0.94 * uNight);
  // inner faces (on the roof): plain light panel
  if (!front && a > 50.0) albedo = uStone * 0.95;
} else if (kd == ${PARK}) {
  // rooftop parking: concrete, stall lines, oil stains
  vec2 q = vWorld.xz - vec2(${f(L.O_STALL[0])}, ${f(L.O_STALL[1])});
  float e = dot(q, vec2(${f(L.EAX[0])}, ${f(L.EAX[1])})), nn = dot(q, vec2(${f(L.NAX[0])}, ${f(L.NAX[1])}));
  float m = mod(e, 18.0), aw = max(fwidth(e), 1e-4);
  float stall = step(m, 11.0);
  float ln = stall * thin(abs(fract(nn / 2.7 + 0.5) - 0.5) * 2.7, 0.06, aw);
  ln = max(ln, thin(abs(m - 5.5), 0.06, aw) * 0.6);
  albedo = base * (0.9 + 0.12 * fbm3(vWorld.xz * 0.35 + 1.0));
  albedo *= 1.0 - 0.2 * stall * smoothstep(0.55, 0.8, vnoise(vWorld.xz * 0.9)) * step(abs(m - 2.75), 1.2);
  albedo = mix(albedo, uLine, ln * 0.85);
} else if (kd == ${DECK}) {
  // amenity deck: 1.2 m pavers and planting beds
  float jx = thin(abs(fract(vWorld.x / 1.2) - 0.5) * 1.2, 0.015, aa), jz = thin(abs(fract(vWorld.z / 1.2) - 0.5) * 1.2, 0.015, ab);
  albedo = base * (0.93 + 0.1 * vnoise(vWorld.xz * 0.7)) * (1.0 - 0.18 * max(jx, jz));
  float bed = smoothstep(0.56, 0.6, fbm3(vWorld.xz * 0.05 + 3.0));
  albedo = mix(albedo, uPlant * (0.75 + 0.45 * vnoise(vWorld.xz * 1.3)), bed);
} else if (kd == ${WATER}) {
  float r = fbm3(vWorld.xz * 0.8 + uTime * 0.3);
  albedo = base * (0.85 + 0.3 * r);
  emissive += vec3(0.2, 0.7, 0.9) * 0.35 * uNight;
} else if (kd == ${DRUM}) {
  // round glazed clubhouse: mullions every 1.4 m, solid base and fascia
  float v = b - ${f(L.YD)};
  float gl = inside(v, 0.45, 3.6, ab);
  float mull = thin(abs(fract(a / 1.4 + 0.5) - 0.5) * 1.4, 0.04, aa) * gl;
  albedo = mix(uStone, shopGlass(v / 4.0), gl);
  albedo = mix(albedo, uFrame, mull);
  emissive += WARM * 0.45 * gl * (1.0 - mull) * (0.05 + 0.95 * uNight);
} else if (kd == ${AWN}) {
  float seam = thin(abs(fract(a / 0.45 + 0.5) - 0.5) * 0.45, 0.02, aa);
  albedo = base * (0.95 + 0.06 * vnoise(vWorld.xz * 2.0)) * (1.0 - 0.18 * seam);
} else if (kd == ${CLUB}) {
  // plain grey stucco, two faint reveals near the top
  albedo = base * (0.93 + 0.1 * vnoise(vec2(a * 0.25, y * 0.6)) + 0.03 * vnoise(vWorld.xz * 3.0 + y));
} else {
  albedo = base * (0.94 + 0.1 * vnoise(vWorld.xz * 0.6 + vWorld.y * 0.4));
}
`,
  });
}
