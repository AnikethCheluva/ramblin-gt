// The Fifth Street Pedestrian Plaza Bridge (2006) over the Downtown Connector, between Techwood Dr and Williams St.
// Research: research/connector.md "Fifth Street Pedestrian Plaza Bridge", research/tech_square.md "5th Street Bridge"
// (photos s01-s07, c07), the 2025 cycle track (R_web_bridge.md, photo b43).
// ground.js builds the deck itself (the lid over the motorway) and paints its surface: brick sidewalks, lawns, the
// roadway with the two-way cycle track on the south curb. It publishes the deck's frame and bands as
// ctx.ground.decks[...].plaza. This file adds what stands on it, all with heights taken from the deck:
// - south: the white steel trellis over the walk (the Stinger stop), covered in vines; low seat walls; a lawn strip of
//   narrow trees; the ribbed precast planter wall on the edge;
// - north: ribbed terraced planters stepping up to the edge (2.4 m, trees on top) with a black iron fence, a seat wall
//   along the sidewalk, a blue-light emergency pole on the lawn;
// - black shepherd's-crook lamps on both kerbs and short post lamps by the lawns, lit at night;
// - delineator posts on a low curb between the cycle track and the traffic lane.
// The outer planter faces run down past the deck slab, so from the motorway the bridge's fascia is ribbed precast
// with trees above. One merged mesh, one material, kinds painted in the shader (one draw call).

export const meta = {
  key: 'fifth_street_bridge',
  name: 'Fifth Street Bridge',
  osmIds: [],
  anchor: [603, -247],
  facts: [
    'Opened December 2006: a 68 m wide plaza over the Connector',
    'Lawns, a vine-covered trellis and planters up to 2.7 m tall',
    '2007 PCI award for the best non-highway bridge',
    'A two-way protected cycle track opened on it in August 2025',
  ],
};

// Shader kinds (aK).
const PLAIN = 0, RIB = 1, VINE = 2, LAMP = 3, BLUE = 4, SHRUB = 5, DELIN = 6;

export async function build(ctx) {
  const { THREE, look } = ctx;
  const deck = (ctx.ground?.decks || []).find((d) => d.plaza);
  if (!deck) return null;
  const F = deck.plaza, Y = deck.heightAt, C = (h) => look.lin(h);
  const ex = -F.dz, ez = F.dx;   // +s: north (to the right of the street's direction, which runs west)
  const P = (t, s) => [F.cx + F.dx * t + ex * s, F.cz + F.dz * t + ez * s];
  const tAt = (x) => (x - F.cx) / F.dx;
  const [T0, T1] = [tAt(F.x0), tAt(F.x1)].sort((a, b) => a - b);   // the real deck's ends along the street
  const S0 = F.s0, S1 = F.s1;
  // North of the street the deck's east edge is Williams St (one-way north across the corner): the lawn, terraces,
  // fence, seat walls and trees there stop at the back of its west sidewalk, F.cut (from ground.js). eT(s) is the t of
  // that line at s (T0 if it is unknown).
  const eT = (() => {
    if (!F.cut) return () => T0;
    const fr = (x, z) => [(x - F.cx) * F.dx + (z - F.cz) * F.dz, (x - F.cx) * ex + (z - F.cz) * ez];
    const [ta, sa] = fr(F.cut[0], F.cut[1]), [tb, sb] = fr(F.cut[2], F.cut[3]);
    return (s) => Math.max(T0, ta + ((s - sa) * (tb - ta)) / (sb - sa || 1));
  })();

  const col = {
    precast: C('#BEC0BC'), precastDk: C('#A5A9A6'), seat: C('#C9C6BE'), white: C('#EDEFEA'), vine: C('#466B2A'),
    shrub: C('#4F6E2E'), iron: C('#1E1F20'), lamp: C('#FFE2B0'), blue: C('#2A66D6'), curb: C('#3A3B3D'), delin: C('#F2F2EE'),
  };

  // ------------------------------------------------------------------ geometry builders (deck frame)
  const pos = [], nor = [], clr = [], kind = [];
  const tri = (a, b, c, cc, k) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const q of [a, b, c]) { pos.push(q[0], q[1], q[2]); nor.push(nx, ny, nz); clr.push(cc.r, cc.g, cc.b); kind.push(k); }
  };
  const quad = (a, b, c, d, cc, k) => { tri(a, b, c, cc, k); tri(a, c, d, cc, k); };   // counter-clockwise from the front
  // A box in the deck frame: t0..t1 along the street, s0..s1 across, from y0 to y1 above the deck (each corner follows
  // the deck's slope). Sides and top (the top's kind and colour may differ), and the underside if asked. t0 or t1 may
  // be a pair [t at s0, t at s1] for an end cut on the slant (along Williams St).
  const tv = (t, i) => (Array.isArray(t) ? t[i] : t);
  const boxTS = (t0, t1, s0, s1, y0, y1, cc, k = PLAIN, topK = k, topC = cc, under = false) => {
    const c = [[tv(t0, 0), s0], [tv(t1, 0), s0], [tv(t1, 1), s1], [tv(t0, 1), s1]].map(([t, s]) => { const [x, z] = P(t, s); return [x, z, Y(x, z)]; });
    const lo = c.map(([x, z, h]) => [x, h + y0, z]), hi = c.map(([x, z, h]) => [x, h + y1, z]);
    // seen from above the corners run clockwise in (t, s), so each side is built from corner i back to corner i - 1
    for (let i = 0; i < 4; i++) { const j = (i + 3) % 4; quad(lo[i], lo[j], hi[j], hi[i], cc, k); }
    quad(hi[0], hi[3], hi[2], hi[1], topC, topK);
    if (under) quad(lo[0], lo[1], lo[2], lo[3], cc, k);
  };
  // A thin vertical member between two world points (square section w).
  const member = (a, b, w, cc, k = PLAIN) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1;
    const t = [dx / L, dy / L, dz / L], up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]];
    const ul = Math.hypot(...u); u = u.map((v) => (v / ul) * w / 2);
    const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [u[0] * p + v[0] * q, u[1] * p + v[1] * q, u[2] * p + v[2] * q]);
    for (let i = 0; i < 4; i++) {
      const p = cs[i], q = cs[(i + 1) % 4];
      quad([a[0] + p[0], a[1] + p[1], a[2] + p[2]], [a[0] + q[0], a[1] + q[1], a[2] + q[2]], [b[0] + q[0], b[1] + q[1], b[2] + q[2]], [b[0] + p[0], b[1] + p[1], b[2] + p[2]], cc, k);
    }
  };
  const W = (t, s, y) => { const [x, z] = P(t, s); return [x, Y(x, z) + y, z]; };   // world point y above the deck

  // ------------------------------------------------------------------ collision
  const coll = ctx.collide;
  const collTS = (t0, t1, s0, s1, y0, y1, id, walkable = true) => {
    const c = [[tv(t0, 0), s0], [tv(t0, 1), s1], [tv(t1, 1), s1], [tv(t1, 0), s0]].map(([t, s]) => P(t, s));
    let a = 0;
    for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; a += p[0] * q[1] - q[0] * p[1]; }
    if (a < 0) c.reverse();
    const hs = c.map(([x, z]) => Y(x, z));
    coll.addPolygon(new Float32Array(c.flat()), { top: Math.max(...hs) + y1, bottom: Math.min(...hs) + y0, id: `fifth_street_bridge:${id}`, walkable });
  };

  // ------------------------------------------------------------------ planters (ribbed precast) and the fascia
  // South edge: a low precast curb wall along the whole deck, 0.6 m over the walk and 0.5 m thick (photo s01), its
  // ribbed outer face down past the slab (5 cm proud of the deck's own edge so the two never fight).
  const SEG = 6.5;   // curb pieces follow the deck's slope piecewise
  for (let t = T0; t < T1 - 0.01; t += SEG) {
    const t1 = Math.min(T1, t + SEG);
    boxTS(t, t1, S0 - 0.05, S0 + 0.45, -1.3, 0.6, col.precast, RIB, PLAIN, col.precast);
    collTS(t, t1, S0 - 0.05, S0 + 0.45, -1.3, 0.6, 'planter');
  }
  // North edge: three terraces stepping up to the edge (0.45, 1.2 and 2.4 m), the tallest with its face down past the
  // slab; trees grow from the top one. Their east ends are cut on the slant along Williams St's sidewalk.
  const NORTH = [[S1 - 7.0, S1 - 5.0, 0.45], [S1 - 5.0, S1 - 2.5, 1.2], [S1 - 2.5, S1 + 0.05, 2.4]];
  for (const [a, b, h] of NORTH) {
    const ea = eT(a), eb = eT(b);
    for (let t = Math.max(ea, eb); t < T1 - 0.01; t += SEG) {
      const t0 = t === Math.max(ea, eb) ? [ea, eb] : t, t1 = Math.min(T1, t + SEG);
      boxTS(t0, t1, a, b, h === 2.4 ? -1.3 : -0.05, h, h === 2.4 ? col.precast : col.precastDk, RIB, SHRUB, col.shrub);
      collTS(t0, t1, a, b, h === 2.4 ? -1.3 : -0.05, h, 'terrace');
    }
  }
  // a low kerb wall along the sidewalk from the 5th St sidewalk's concrete edge to the terraces, closing the lawn
  {
    const a = 15.5, b = S1 - 7.0;
    boxTS([eT(a), eT(b)], [eT(a) + 0.4, eT(b) + 0.4], a, b, -0.05, 0.45, col.seat);
    collTS([eT(a), eT(b)], [eT(a) + 0.4, eT(b) + 0.4], a, b, -0.05, 0.45, 'seat');
  }

  // Black iron fence on top of the north planter's outer edge: posts every 2.4 m, two rails, pickets every 0.3 m
  // (flat quads facing both ways).
  {
    const s = S1 - 0.15, h0 = 2.4, fh = 1.1, ta = eT(s) + 0.3, tb = T1 - 0.3;
    for (let t = ta; t <= tb + 1e-3; t += (tb - ta) / Math.round((tb - ta) / 2.4)) member(W(t, s, h0), W(t, s, h0 + fh), 0.07, col.iron);
    for (const y of [0.12, fh - 0.06]) member(W(ta, s, h0 + y), W(tb, s, h0 + y), 0.04, col.iron);
    for (let t = ta + 0.15; t < tb; t += 0.3) {
      const a = W(t - 0.012, s, h0 + 0.05), b = W(t + 0.012, s, h0 + 0.05), c = W(t + 0.012, s, h0 + fh), d = W(t - 0.012, s, h0 + fh);
      quad(a, b, c, d, col.iron, PLAIN); quad(b, a, d, c, col.iron, PLAIN);
    }
    collTS(ta - 0.3, T1, s - 0.1, s + 0.1, h0, h0 + fh, 'fence', false);
    // the fence turns along the terrace's slanted end above Williams St's sidewalk
    const sr = S1 - 2.35, tr = eT(sr) + 0.3;
    member(W(tr, sr, h0), W(tr, sr, h0 + fh), 0.07, col.iron);
    for (const y of [0.12, fh - 0.06]) member(W(tr, sr, h0 + y), W(ta, s, h0 + y), 0.04, col.iron);
    for (let f = 0.12; f < 1; f += 0.12) {
      const t = tr + (ta - tr) * f, q = sr + (s - sr) * f;
      member(W(t, q, h0 + 0.05), W(t, q, h0 + fh), 0.024, col.iron);
    }
  }

  // ------------------------------------------------------------------ the trellis over the south walk
  // White square posts in two rows (s -20.4 and -15.2) every 4.5 m, cross beams on top at 3.9 m, two long beams and
  // slats across every 0.6 m, with a vine canopy over it and vine curtains on the lawn side.
  {
    const sA = -20.4, sB = -15.2, yT = 3.9, n = Math.round((T1 - T0 - 4) / 4.5), dt = (T1 - T0 - 4) / n;
    for (let i = 0; i <= n; i++) {
      const t = T0 + 2 + dt * i;
      for (const s of [sA, sB]) {
        member(W(t, s, 0), W(t, s, yT), 0.25, col.white);
        const [x, z] = P(t, s);
        coll.addCircle(x, z, 0.2, { top: Y(x, z) + yT, bottom: Y(x, z) - 0.5, id: 'fifth_street_bridge:trellis', walkable: false });
      }
      boxTS(t - 0.12, t + 0.12, sA - 0.9, sB + 0.9, yT, yT + 0.35, col.white);
    }
    for (const s of [sA, sB]) boxTS(T0 + 1.8, T1 - 1.8, s - 0.1, s + 0.1, yT + 0.35, yT + 0.55, col.white);
    for (let t = T0 + 2; t <= T1 - 2; t += 0.6) boxTS(t - 0.04, t + 0.04, sA - 0.6, sB + 0.6, yT + 0.55, yT + 0.65, col.white);
    // vines: a ragged canopy over the slats in pieces with small gaps (seen from below too), and short ragged
    // curtains hanging from both long beams, thickest round the posts
    const fr = (v) => ((v % 1) + 1) % 1;
    for (let t = T0 + 2, i = 0; t < T1 - 2; t += 3, i++) {
      const g = 0.05 + 0.3 * fr(i * 0.618), t1 = Math.min(T1 - 2, t + 3 - g), w = 0.4 * fr(i * 0.382);
      boxTS(t, t1, sA - 0.7 - w, sB + 0.6 + w, yT + 0.66, yT + 1.0 + w, col.vine, VINE, VINE, col.vine, true);
      for (const [s, sg] of [[sA, -1], [sB, 1]]) {
        const drop = 0.5 + 1.3 * fr(i * 0.754 + (sg > 0 ? 0.5 : 0));
        boxTS(t + 0.3, t1 - 0.2, s + sg * 0.1, s + sg * 0.35, yT - drop, yT + 0.66, col.vine, VINE, VINE, col.vine, true);
      }
    }
  }

  // ------------------------------------------------------------------ seat walls
  // South: along the lawn strip's walk side, in 12 m runs. North: along the lawn's sidewalk edge, in 15 m runs.
  for (const [s0, s1, run, gap] of [[-21.6, -21.1, 12, 3], [15.6, 16.2, 15, 4]]) {
    for (let t = Math.max(T0 + 4, s0 > 0 ? eT(s1) + 1.5 : -Infinity); t + run <= T1 - 2; t += run + gap) {
      boxTS(t, t + run, s0, s1, -0.05, 0.45, col.seat);
      collTS(t, t + run, s0, s1, -0.05, 0.45, 'seat');
    }
  }

  // ------------------------------------------------------------------ lamps
  // Tall shepherd's-crook lamps 0.8 m behind each kerb every ~19 m, the crook reaching over the street; short post
  // lamps along the lawn edges.
  const lampHeads = [];
  const crook = (t, s, sg) => {   // sg: +1 reaches toward +s
    const base = W(t, s, 0), top = W(t, s, 6.0);
    member(base, W(t, s, 0.6), 0.32, col.iron);
    member(base, top, 0.14, col.iron);
    const arc = [];
    for (let i = 0; i <= 5; i++) { const a = (Math.PI * i) / 5; arc.push(W(t, s + sg * 0.55 * (1 - Math.cos(a)), 6.0 + 0.55 * Math.sin(a))); }
    for (let i = 0; i < 5; i++) member(arc[i], arc[i + 1], 0.09, col.iron);
    const hx = s + sg * 1.1;
    member(W(t, hx, 6.0), W(t, hx, 5.75), 0.05, col.iron);
    boxTS(t - 0.16, t + 0.16, hx - 0.16, hx + 0.16, 5.3, 5.75, col.lamp, LAMP);
    lampHeads.push(P(t, hx));
    const [x, z] = P(t, s);
    coll.addCircle(x, z, 0.2, { top: Y(x, z) + 6, bottom: Y(x, z) - 0.5, id: 'fifth_street_bridge:lamp', walkable: false });
  };
  {
    const n = 4, dt = (T1 - T0 - 8) / n;
    // the north row starts 1 m clear of Williams St's west kerb (3.5 m east of the cut line)
    const tN = Math.max(T0 + 4, eT(8.0) - 2.5), dtN = (T1 - 4 - tN) / n;
    for (let i = 0; i <= n; i++) { crook(T0 + 4 + dt * i, -8.0, 1); crook(tN + dtN * i, 8.0, -1); }
    for (let i = 0; i < n; i++) for (const s of [-13.9, 14.0]) {
      const t = T0 + 4 + dt * (i + 0.5);
      member(W(t, s, 0), W(t, s, 3.4), 0.12, col.iron);
      boxTS(t - 0.15, t + 0.15, s - 0.15, s + 0.15, 3.4, 3.85, col.lamp, LAMP);
      const [x, z] = P(t, s);
      coll.addCircle(x, z, 0.15, { top: Y(x, z) + 3.4, bottom: Y(x, z) - 0.5, id: 'fifth_street_bridge:lamp', walkable: false });
    }
  }

  // ------------------------------------------------------------------ blue-light emergency pole (north lawn)
  {
    const t = (T0 + T1) / 2 + 9, s = 18.5;
    boxTS(t - 0.16, t + 0.16, s - 0.16, s + 0.16, 0, 2.6, col.iron);
    boxTS(t - 0.2, t + 0.2, s - 0.2, s + 0.2, 2.6, 3.0, col.blue, BLUE);
    const [x, z] = P(t, s);
    coll.addCircle(x, z, 0.25, { top: Y(x, z) + 3, bottom: Y(x, z) - 0.5, id: 'fifth_street_bridge:pole', walkable: false });
  }

  // ------------------------------------------------------------------ cycle track buffer: low curb and delineators
  // The buffer's centre is 3.25 m in from the south curb of the 14.4 m roadway (ground.js CYCLE_TRACK). It stops
  // short of the crosswalk at Williams St (the deck's east end).
  {
    const s = -7.2 + 3.25, ta = T0 + 13, tb = T1 - 1;   // T0 is the east end (t grows westward)
    boxTS(ta, tb, s - 0.18, s + 0.18, 0.02, 0.16, col.curb);
    for (let t = ta + 1; t < tb; t += 3) boxTS(t - 0.05, t + 0.05, s - 0.05, s + 0.05, 0.16, 1.05, col.delin, DELIN);
  }

  // ------------------------------------------------------------------ trees: narrow trees on the south lawn strip,
  // trees on the north planters (trees.js plants them at ctx.ground.surfaceAt: on the deck)
  const trees = [];
  // South: a tight row of narrow evergreens just outside the trellis, one per post bay, forming a green wall beside the
  // walk (the Smallwood photo, osm5/mont.jpg): small magnolias, the narrowest crown there is.
  {
    const nb = Math.round((T1 - T0 - 4) / 4.5), db = (T1 - T0 - 4) / nb;
    for (let i = 0; i < nb; i++) trees.push(...P(T0 + 2 + db * (i + 0.5), -22.6), 1, 0.45);
  }
  for (let t = eT(S1 - 1.3) + 3; t < T1 - 3; t += 13) trees.push(...P(t, S1 - 1.3), 1, 0.85);   // magnolia on the top terrace
  const prevT = ctx.anchors.landmarkTrees;
  ctx.anchors.landmarkTrees = prevT ? Float32Array.from([...prevT, ...trees]) : new Float32Array(trees);

  // no random trees, tufts or street furniture on the deck
  ctx.treeless.push(new Float32Array([...P(T0, S0), ...P(T1, S0), ...P(T1, S1), ...P(T0, S1)]));

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(kind, 1));
  geo.computeBoundingSphere();
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute float aK; varying float vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: 'varying float vK; uniform vec3 uWarm; uniform vec3 uBlue; uniform vec3 uFlower;',
    fragmentMain: /* glsl */ `
      int k = int(vK + 0.5);
      if (k == ${RIB}) {
        // horizontal ribs every 0.45 m on the walls (not the tops): a shadowed groove under each rib, a lit top edge
        float r = fract(vWorld.y / 0.45), side = step(0.3, 1.0 - abs(n.y));
        albedo = vColor * (1.0 - side * (0.3 * (1.0 - smoothstep(0.0, 0.18, r)) - 0.08 * smoothstep(0.8, 0.95, r)));
        albedo *= 0.94 + 0.08 * vnoise(vWorld.xz * 0.7 + vWorld.y);
      } else if (k == ${VINE} || k == ${SHRUB}) {
        float g = fbm3(vWorld.xz * 0.9 + vWorld.y * 0.7);
        albedo = vColor * (0.7 + 0.6 * g);
        if (k == ${VINE}) albedo = mix(albedo, uFlower, step(0.93, vnoise(vWorld.xz * 4.3 + vWorld.y * 3.7)) * 0.7);
        shadeK *= 0.85 + 0.15 * g;
      } else if (k == ${LAMP}) {
        emissive += uWarm * (0.04 + 2.6 * uNight);
      } else if (k == ${BLUE}) {
        emissive += uBlue * (0.4 + 1.8 * uNight);
      } else if (k == ${DELIN}) {
        // white posts with two black bands
        float y = fract(vWorld.y * 1.25);
        albedo = mix(vColor, vec3(0.02), step(0.55, y) * step(y, 0.75));
      }`,
    uniforms: { uWarm: { value: look.linV('#FFC27A') }, uBlue: { value: look.linV('#3D7BFF') }, uFlower: { value: look.linV('#D9C23A') } },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'fifth_street_bridge';
  mesh.matrixAutoUpdate = false;
  ctx.castShadow(mesh);
  const group = new THREE.Group();
  group.name = 'fifth_street_bridge';
  group.add(mesh);
  group.userData.stats = { tris: pos.length / 9, trees: trees.length / 4, lamps: lampHeads.length };
  return group;
}
