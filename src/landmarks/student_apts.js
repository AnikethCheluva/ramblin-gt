// Student apartments: the off-campus towers where many Georgia Tech students live, hand-modelled at massing level from
// the photos and plans in research/student_apts.md. Real heights replace the OSM values (most are untagged defaults or
// levels x 3.8 m). Modelled: The Standard, The Mark, Hub Atlanta, Kinetic with its twin Momentum Midtown (they share a
// garage), Inspire, The Hive (not in OSM), The Rive Spring St, Rambler, 100 Midtown, The Rive Atlanta and The Connector. University House stays
// procedural (taco_bell.js builds its storefront) and SQ5 has its own file.
// Two meshes: one merged opaque mesh (punched windows, curtain walls, cladding, floor bands, roofs, pools and decks are
// painted in the shader from per-vertex kinds) and one cut-out mesh for sign letters (canvas glyph atlas, system fonts)
// and railings / bracing. No logos: signs are plain letters where a real sign exists.

export const meta = {
  key: 'student_apts',
  name: 'Student apartments',
  keepNames: true,
  osmIds: [
    'w779716217', 'w886041057', 'w1344425542', 'w1344425541', // The Standard (outline + parts)
    'w949064440', // The Mark Atlanta
    'w1292463852', // Hub Atlanta
    'w1430110660', 'w1430110663', 'w1430110665', 'w1430110667', // Kinetic
    'w1300599071', 'w1430110662', 'w1430110666', 'w1430110668', // Momentum Midtown (shares Kinetic's garage)
    'w1227482701', 'w1227482702', 'w1227485865', // Inspire Atlanta 1-3
    'w1300589921', // The Rive Spring St
    'w1300601309', // Rambler Atlanta
    'w159182993', 'w886034001', // 100 Midtown and its entrance podium
    'w1135031684', // The Rive Atlanta
    'w1001561466', 'w1344630055', 'w1344630054', 'w1344630053', // The Connector Apartments
  ],
  anchor: [790, -400],
  // extra place-name rings (flat x, z) for parts with no OSM footprint: Hub's east part to Spring St and The Hive.
  // Read only if src/ui/places.js registers meta.names (see the report); harmless otherwise.
  names: [
    { name: 'Hub Atlanta', sub: 'Student apartments', ring: [733.6, -659.4, 756.1, -660.7, 754.1, -694.7, 731.7, -693.4] },
    { name: 'The Hive', sub: 'Student apartments', ring: [408, 469, 466, 469, 466, 519, 437, 519, 437, 513, 408, 513] },
  ],
  facts: [
    "Georgia Tech's 2025 housing guide names The Standard, SQ5, The Mark, UHouse and 935M",
    'Most lease by the bed: The Mark 780+, Hub 792, Rambler 798',
    'Kinetic, 34 storeys and 752 beds on Spring St, opened in 2024',
    "The Standard's 40,467 sq ft roof deck is billed as the largest in Atlanta",
  ],
};

const PLAIN = 0, WALL = 1, GLASS = 2, ROOF = 3, GLYPH = 0, RAIL = 1;
// facade window patterns and claddings (WALL), roof finishes (ROOF), railing patterns (RAIL)
const NONE = 0, PUNCH = 1, PAIR = 2, STAGGER = 3, RIBBON = 4, FRAMED = 5, SHOP = 6, OPEN = 7;
const PANEL = 0, BRICK = 1, RIBBED = 2, PLANK = 3, BLOCK = 4, SQUARE = 5, CONCRETE = 6, SCREEN = 7;
const MEMBRANE = 0, PAVERS = 1, TURF = 2, POOL = 3, DECK = 4, BALLAST = 5, PLANTING = 6, PARKING = 7, SOFFIT = 8;
const PICKET = 0, XBRACE = 1, GLASSRAIL = 2, FRAME = 3;
const D2R = Math.PI / 180, TAU = Math.PI * 2, Z4 = [0, 0, 0, 0];

export async function build(ctx) {
  const { THREE } = ctx;
  const L = ctx.look, hAt = ctx.heightAt, col = ctx.collide;
  const byId = new Map(ctx.world.buildings.map((b) => [b.id, b]));
  const B = builder(false), X = builder(true), A = glyphAtlas(THREE);
  const cc = new Map();
  const C = (h) => { let c = cc.get(h); if (!c) cc.set(h, (c = L.lin(h))); return c; };
  const run = (name, fn) => { try { fn(); } catch (e) { ctx.report(`student_apts ${name}`, e); } };

  // ---------------------------------------------------------------- styles
  // wall: cladding colour c, frame / band / cap colour c2, glass g; window grid from floor level f0 (below it: plinth),
  // nf floors of height fh, bays fitted to each face (~bay m); window width ww (share of a bay), sill / head in m.
  const wall = (o) => ({
    o, auto: true, c: C(o.c), c2: C(o.c2 ?? '#2B2E33'), g: C(o.g ?? '#2C3640'),
    k: [WALL, 0, 0, (o.pat ?? PUNCH) + 16 * (o.tex ?? PANEL) + 256 * (o.band ?? 0) + 4096 * (o.cap ? 1 : 0) + 8192 * (o.dark ? 1 : 0)],
    w: [o.f0 ?? 0, o.fh ?? 3.05, o.bay ?? 3, o.nf ?? 0], x: [o.ww ?? 0.45, o.sill ?? 0.8, o.head ?? 2.5, o.lit ?? 0.4],
  });
  // curtain wall: glass g, mullions m every ~ms m, a spandrel of spH m (colour sp) at each floor line, glow = own-colour night glow
  const glass = (o) => ({
    o, auto: true, c: C(o.sp ?? '#262B30'), c2: C(o.m ?? '#9AA3AA'), g: C(o.g ?? '#34424D'),
    k: [GLASS, 0, 0, 0], w: [o.f0 ?? 0, o.fh ?? 3.05, o.ms ?? 1.5, o.mw ?? 0.04], x: [o.glow ?? 0, o.spH ?? 0.8, 0, o.lit ?? 0.4],
  });
  const vary = (s, o) => (s.k[0] === GLASS ? glass({ ...s.o, ...o }) : wall({ ...s.o, ...o }));
  const plain = (h, m = 0.05, ng = 0, dg = 0) => ({ c: C(h), k: [PLAIN, m, ng, dg] });
  const roof = (h, st = MEMBRANE, dir = 0) => ({ c: C(h), k: [ROOF, st, dir, 0] });
  const darker = (st, f) => ({ c: st.c.clone().multiplyScalar(f), k: [PLAIN, 0.04, 0, 0] });

  // ---------------------------------------------------------------- plan geometry: points are [x, z]
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const at = (a, b, d) => lerp(a, b, d / dist(a, b));
  const add = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const ngon = (x, z, r, n = 8) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * TAU), z + r * Math.sin((i / n) * TAU)]);
  // a rotated frame: a along `deg` (0 = east, positive turns toward south), b 90 degrees clockwise from it
  const frame = (ox, oz, deg) => { const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R); return (a, b) => [ox + a * c - b * s, oz + a * s + b * c]; };
  const ringOf = (id) => {
    const r = byId.get(id)?.ring;
    if (!r) throw new Error(`missing ${id}`);
    const p = [];
    for (let i = 0; i < r.length; i += 2) p.push([r[i], r[i + 1]]);
    return p;
  };
  const gmin = (pts) => ctx.terrain.ringStats(pts.flat()).min;
  const area = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; } return s; };
  const clean = (pts) => pts.filter((p, i) => dist(p, pts[(i + 1) % pts.length]) > 0.05);
  // outward normal of edge p -> q; s is the ring's area sign (flipped for holes, whose outside is the solid)
  const nrm = (p, q, s) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return s > 0 ? [dz / l, -dx / l] : [-dz / l, dx / l]; };
  function offset(pts, d, s = Math.sign(area(pts))) {   // d > 0 grows the ring
    const n = pts.length, out = [];
    for (let i = 0; i < n; i++) {
      const n1 = nrm(pts[(i + n - 1) % n], pts[i], s), n2 = nrm(pts[i], pts[(i + 1) % n], s);
      const k = d / Math.max(0.3, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
      out.push([pts[i][0] + (n1[0] + n2[0]) * k, pts[i][1] + (n1[1] + n2[1]) * k]);
    }
    return out;
  }
  // a building face from p to q with its outward normal on the side of `out`
  const edge = (p, q, out) => {
    const len = dist(p, q);
    let n = [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
    if (n[0] * out[0] + n[1] * out[1] < 0) n = [-n[0], -n[1]];
    return { p, q, n, L: len };
  };
  const E = (pts, i) => { const p = pts[i], q = pts[(i + 1) % pts.length]; return { p, q, n: nrm(p, q, Math.sign(area(pts))), L: dist(p, q) }; };

  // ---------------------------------------------------------------- solids
  const P3 = (p, y) => [p[0], y, p[1]];
  const quad = (p, q, y0, y1, st, n) => B.face([P3(p, y0), P3(q, y0), P3(q, y1), P3(p, y1)], [n[0], 0, n[1]], st);
  function cap(rings, y, st, up = 1) {
    const V = (r) => r.map((p) => new THREE.Vector2(p[0], p[1]));
    const tris = THREE.ShapeUtils.triangulateShape(V(rings[0]), rings.slice(1).map(V));
    const all = rings.flat();
    for (const t of tris) B.face(t.map((i) => P3(all[i], y)), [0, up, 0], st);
  }
  // Extruded footprint (holes allowed). o: par (parapet height; the roof sits par below y1), roof, cope, top (false =
  // open), bottom (true / style: an underside), segL + style(f) (per-segment facade style or null to skip the segment;
  // f = { ri, i, j, ns, n, len, mid }), id (collider 'student_apts:<id>', top = roof, bottom = cb).
  function prism(outer, y0, y1, st, o = {}) {
    const rings = [clean(outer), ...(o.holes || []).map(clean)];
    const sg = rings.map((r, ri) => (ri ? -1 : 1) * Math.sign(area(r)));
    const par = o.par ?? 0, yr = y1 - par;
    rings.forEach((r, ri) => {
      for (let i = 0; i < r.length; i++) {
        const p = r[i], q = r[(i + 1) % r.length], len = dist(p, q), n = nrm(p, q, sg[ri]);
        const ns = o.segL ? Math.max(1, Math.round(len / o.segL)) : 1;
        for (let j = 0; j < ns; j++) {
          const a = lerp(p, q, j / ns), b = lerp(p, q, (j + 1) / ns);
          const S = o.style ? o.style({ ri, i, j, ns, n, len, mid: lerp(a, b, 0.5) }) : st;
          if (S) quad(a, b, y0, y1, S, n);
        }
      }
    });
    if (o.top !== false) {
      if (par > 0) {
        const cs = o.cope ?? darker(st, 0.9), inner = rings.map((r, ri) => offset(r, -(o.inset ?? 0.3), sg[ri]));
        rings.forEach((r, ri) => {
          const ir = inner[ri];
          for (let i = 0; i < r.length; i++) {
            const i1 = (i + 1) % r.length, n = nrm(r[i], r[i1], sg[ri]);
            B.face([P3(ir[i], yr), P3(ir[i1], yr), P3(ir[i1], y1), P3(ir[i], y1)], [-n[0], 0, -n[1]], cs);
            B.face([P3(r[i], y1), P3(r[i1], y1), P3(ir[i1], y1), P3(ir[i], y1)], [0, 1, 0], cs);
          }
        });
        cap(inner, yr, o.roof ?? roof('#CDCFCD'));
      } else cap(rings, y1, o.roof ?? roof('#CDCFCD'));
    }
    if (o.bottom) cap(rings, y0, o.bottom === true ? darker(st, 0.72) : o.bottom, -1);
    if (o.id) {
      col.addPolygon(rings[0].flat(), { holes: rings.slice(1).map((r) => r.flat()), top: o.colTop ?? yr, bottom: o.cb ?? y0 - 2, id: `student_apts:${o.id}` });
    }
    return rings;
  }
  // a box standing dep m proud of face e, between d0..d1 along it
  function fascia(e, d0, d1, y0, y1, dep, st, o = {}) {
    const a = at(e.p, e.q, d0), b = at(e.p, e.q, d1);
    const top = o.roof ?? (st.k[0] === PLAIN ? st : darker(st, 0.92));
    return prism([a, b, add(b, e.n, dep), add(a, e.n, dep)], y0, y1, st, { style: (f) => (f.i === 0 ? null : st), roof: top, bottom: o.bottom ?? darker(st, 0.75) });
  }
  // a flat facade panel just in front of face e (curtain-wall strips, storefronts, cladding changes)
  function skin(e, d0, d1, y0, y1, st, off = 0.06) {
    quad(add(at(e.p, e.q, d0), e.n, off), add(at(e.p, e.q, d1), e.n, off), y0, y1, { ...st, k: [st.k[0] + 0.25, ...st.k.slice(1)] }, e.n);   // kind + 0.25: see `mat`
  }
  // railing / bracing / open frame in the cut-out mesh (bars of half width hw)
  function rail(p, q, yb, yt, h, pat = PICKET, sp = 0.13, hw = 0.022) {
    const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz);
    if (l < 0.05) return;
    X.face([P3(p, yb), P3(q, yb), P3(q, yt), P3(p, yt)], [dz / l, 0, -dx / l], { c: C(h), auto: true, k: [RAIL, 0, 0, pat], w: [yb, yt, sp, hw] });
  }
  // stacked balconies on face e: slabs dep deep from d0..d1, first deck at yA, count floors
  function balconies(e, d0, d1, yA, fh, count, dep, slab, railC, pat = GLASSRAIL) {
    const a = at(e.p, e.q, d0), b = at(e.p, e.q, d1), a2 = add(a, e.n, dep), b2 = add(b, e.n, dep);
    const ss = plain(slab, 0.04), sp = pat === GLASSRAIL ? 1.5 : 0.13;
    for (let k = 0; k < count; k++) {
      const y = yA + k * fh;
      prism([a, b, b2, a2], y - 0.22, y, ss, { style: (f) => (f.i === 0 ? null : ss), roof: ss, bottom: ss });
      rail(a2, b2, y, y + 1.05, railC, pat, sp);
      rail(a, a2, y, y + 1.05, railC, pat, sp);
      rail(b, b2, y, y + 1.05, railC, pat, sp);
    }
  }
  // plain letters on a face: c = point on the face, n = its outward normal; centred, or stacked top to bottom
  function word(text, c, n, y, size, colr, o = {}) {
    const t = [n[1], -n[0]];
    const gs = [...text].map((ch) => (ch === ' ' ? null : A.map.get(ch) || null));
    const adv = (g) => (g ? g.adv : 0.38) * size, tr = (o.track ?? 0.08) * size, off = o.off ?? 0.07;
    let W = 0;
    gs.forEach((g, i) => { W += adv(g) + (i ? tr : 0); });
    let s = -W / 2;
    gs.forEach((g, i) => {
      let cu = 0, cy = y;
      if (o.vertical) cy = y + ((gs.length - 1) / 2 - i) * size * 1.25;
      else { cu = s + adv(g) / 2; s += adv(g) + tr; }
      if (!g) return;
      const S = (g.k * size) / 2, ix = g.i % 8, iy = Math.floor(g.i / 8);
      const uv = [[ix / 8, 1 - (iy + 1) / 8], [(ix + 1) / 8, 1 - (iy + 1) / 8], [(ix + 1) / 8, 1 - iy / 8], [ix / 8, 1 - iy / 8]];
      const cx = c[0] + t[0] * cu + n[0] * off, cz = c[1] + t[1] * cu + n[1] * off;
      const cl = typeof colr === 'function' ? colr(i) : colr;
      X.face([[cx - t[0] * S, cy - S, cz - t[1] * S], [cx + t[0] * S, cy - S, cz + t[1] * S], [cx + t[0] * S, cy + S, cz + t[1] * S], [cx - t[0] * S, cy + S, cz - t[1] * S]],
        [n[0], 0, n[1]], { c: cl, k: [GLYPH, o.glow ?? 0.6, o.day ?? 0, 0] }, uv);
    });
  }
  const clear = (pts) => ctx.treeless.push(new Float32Array(pts.flat()));

  // ================================================================ The Standard at Atlanta (708 Spring St, 2018)
  // OSM draws the whole block at 72.8 m; really a 19-storey L tower (about 61 m above 4th St) on the north half and a
  // 10-storey block (deck about 36 m above 3rd St) with the big pool deck on the south half.
  run('standard', () => {
    const T = [[726.4, -38.4], [766.7, -39.0], [773.5, -39.1], [773.6, -23.8], [773.6, 16.8], [754.2, 16.8], [754.2, -19.7], [726.1, -19.3]];
    const S = [[771.6, 17], [770.7, 76.5], [723.5, 75.7], [724.8, -0.4], [754.2, 0.1], [754.1, 5.1], [752.6, 5.1], [752.4, 16.7]];
    const base = Math.min(gmin(T), gmin(S)) - 1.2;
    const lg = wall({ c: '#D2D7DA', c2: '#3E434A', g: '#2B3238', f0: 16.1, fh: 3.05, nf: 18, bay: 3.2, ww: 0.44, sill: 0.75, head: 2.5, lit: 0.42, dark: true });
    const ch = vary(lg, { c: '#4C5159', c2: '#25282C', ww: 0.36 });
    prism(T, base, 70.6, lg, { top: false, id: 'standard', colTop: 71.4, style: (f) => (f.i === 4 ? ch : lg) });
    prism(offset(T, 0.35), 70.6, 72.6, plain('#4C5159', 0.04), { par: 1.2, bottom: true, roof: roof('#BFC2C2') });   // projecting dark parapet
    const N = edge([773.5, -39.1], [726.4, -38.4], [0, -1]);   // 4th St face, from the Spring St corner
    skin(N, 4, 9.5, 16.1, 70.6, glass({ g: '#33414C', m: '#3A3F45', sp: '#2E3338', f0: 16.1, fh: 3.05, ms: 1.4, spH: 0.5, lit: 0.5 }));
    fascia(N, 9.5, 12.7, 11.5, 70.6, 0.35, ch);
    fascia(N, 44.4, 47.1, 11.5, 70.6, 0.35, ch);
    const Ef = edge([773.6, -39.1], [773.6, 16.8], [1, 0]);   // Spring St face
    fascia(Ef, 13, 16.2, 11.5, 70.6, 0.35, ch);
    const Sf = edge([773.6, 16.8], [754.2, 16.8], [0, 1]);   // dark face over the deck, amber fins
    for (const d of [2.2, 7.0, 11.8, 16.6]) fascia(Sf, d, d + 1.1, 44.6, 70.6, 0.45, plain('#E2BC88', 0.05));
    balconies(edge([726.1, -19.3], [726.4, -38.4], [-1, 0]), 6.5, 12.5, 19.15, 3.05, 17, 1.5, '#C9CDD0', '#9AA4AA');
    balconies(Ef, 46, 53, 19.15, 3.05, 17, 1.4, '#C9CDD0', '#9AA4AA');
    balconies(Ef, 5, 10.5, 25.25, 3.05, 15, 1.4, '#C9CDD0', '#9AA4AA');
    // the charcoal box over the Starbucks corner, warm wood soffit
    prism(rect(761, -42.5, 777, -31), 19.6, 25.7, vary(lg, { c: '#6A6E75', c2: '#2E3237', nf: 2, dark: false, ww: 0.5 }), { bottom: roof('#A87748', SOFFIT), roof: plain('#5E6268', 0.04) });
    const shop = glass({ g: '#2B3238', m: '#2E3236', sp: '#2E3236', f0: 11.5, fh: 4.0, ms: 2.0, spH: 0, lit: 0.75 });
    skin(N, 0.4, 46, 11.5, 15.5, shop);
    skin(Ef, 0.4, 55, 11.5, 15.5, shop);
    // double-height storefront under the corner box (std02)
    const shop2 = vary(shop, { fh: 8.1 });
    skin(N, -0.08, 12.4, 11.5, 19.6, shop2, 0.08);
    skin(Ef, -0.08, 7.9, 11.5, 19.6, shop2, 0.08);
    // vertical STANDARD blade on Spring St, just above the box: a white lit blade with dark letters
    const bz = -36.4;
    prism(rect(773.6, bz - 0.2, 775.2, bz + 0.2), 26.2, 35.4, plain('#E6E8E9', 0.02, 0.55));
    word('STANDARD', [774.4, bz - 0.2], [0, -1], 30.8, 0.78, C('#2E3237'), { vertical: true, glow: 0, off: 0.03 });
    word('STANDARD', [774.4, bz + 0.2], [0, 1], 30.8, 0.78, C('#2E3237'), { vertical: true, glow: 0, off: 0.03 });
    // the 10-storey southern block and its deck: pool, putting green, glass lounge, cabanas, shade frames
    const lgS = vary(lg, { f0: 6.95, nf: 12, dark: false });
    prism(S, base, 44.55, lgS, { par: 1.0, id: 'standard_deck', roof: roof('#CFCBC3', PAVERS), style: (f) => (f.i === 7 ? null : lgS) });
    balconies(edge(S[0], S[1], [1, 0]), 38, 57, 16.1, 3.05, 9, 1.4, '#C9CDD0', '#9AA4AA');
    const dk = 43.55;
    const pool = [[733, 33], [748, 31.5], [756, 35], [757, 44], [750, 48], [742, 46.5], [735, 49], [731, 43]];
    cap([offset(pool, 0.8)], dk + 0.03, roof('#E4E2DC', PAVERS));
    cap([pool], dk + 0.06, roof('#5FD3E0', POOL));
    cap([rect(755.5, 55, 769.8, 74.5)], dk + 0.05, roof('#6E9A40', TURF));
    prism(rect(752.6, 17.2, 771.2, 26), dk, 49.6, glass({ g: '#3A4C56', m: '#C8CDD0', sp: '#3A4C56', f0: dk, fh: 6.05, ms: 2.2, spH: 0, lit: 0.8 }),
      { par: 1.1, roof: roof('#C9C6BE', PAVERS), id: 'standard_lounge' });
    for (const [p, q] of [[[752.6, 26], [771.2, 26]], [[752.6, 17.2], [752.6, 26]]]) rail(p, q, 49.6, 50.6, '#B9C2C7', GLASSRAIL, 1.5);
    for (let i = 0; i < 4; i++) prism(rect(726.2, 30 + i * 5, 729.2, 33 + i * 5), dk, dk + 2.6, plain('#3F4247'));
    for (const [x0, z0] of [[759, 31], [744, 55]]) {
      prism(rect(x0, z0, x0 + 7, z0 + 5), dk + 2.9, dk + 3.2, plain('#3A3D42'), { bottom: true });
      for (const [px, pz] of [[x0 + 0.3, z0 + 0.3], [x0 + 6.5, z0 + 0.3], [x0 + 6.5, z0 + 4.5], [x0 + 0.3, z0 + 4.5]]) prism(rect(px, pz, px + 0.2, pz + 0.2), dk, dk + 2.9, plain('#3A3D42'), { top: false });
    }
    prism(rect(760.5, 63, 767.5, 70), dk, dk + 4.4, plain('#E4E3DF', 0.03), { roof: plain('#4A4D52') });
    for (let i = 0; i < 7; i++) rail(S[i], S[i + 1], 44.55, 45.6, '#B9C2C7', GLASSRAIL, 1.5);
    const mech = wall({ c: '#9A9FA5', pat: NONE, tex: RIBBED });
    prism(rect(736, -34, 750, -25), 71.4, 74.6, mech, { roof: plain('#8E9399') });
    prism(rect(758, -12, 770, 0), 71.4, 74.0, mech, { roof: plain('#8E9399') });
  });

  // ================================================================ The Mark Atlanta (10th and Spring, 2020)
  // 28 floors, about 93 m to the main roof (OSM: 18.9 m default). An L tower (10th St wing + east slab) over a
  // six-level podium whose roof is the pool deck; a glazed, X-braced amenity level over the podium; the blue stripe.
  run('mark', () => {
    const R = [[770.8, -738.8], [815.9, -740.7], [832.4, -671.6], [780.5, -664.6]];
    const nN = at(R[1], R[0], 24), sE = at(R[2], R[3], 24), wS = at(R[0], R[3], 20), inC = at(nN, sE, 20);
    const tw = [R[0], R[1], R[2], sE, inC, wS], pod = [wS, inC, sE, R[3]];
    const base = gmin(R) - 1.2;
    const wh = wall({ c: '#ECE9E3', c2: '#A3A8AA', g: '#31505A', f0: 14.0, fh: 3.2, nf: 27, bay: 3.0, ww: 0.5, sill: 0.7, head: 2.6, lit: 0.42 });
    prism(tw, base, 101.6, wh, { par: 1.2, id: 'mark', roof: roof('#D4D4D0') });
    const whP = vary(wh, { f0: 7.6, nf: 7 });
    prism(pod, base, 31.2, whP, { par: 1.2, id: 'mark_podium', roof: roof('#C9C6BE', PAVERS), style: (f) => (f.i < 2 ? null : whP) });
    const amen = glass({ g: '#3E5660', m: '#E9E7E2', sp: '#3E5660', f0: 30.0, fh: 6.4, ms: 3.2, spH: 0, lit: 0.8 });
    for (const i of [3, 4]) {
      const e = E(tw, i);
      skin(e, 0, e.L, 30.0, 36.4, amen);
      rail(add(e.p, e.n, 0.4), add(e.q, e.n, 0.4), 30.0, 36.4, '#EEECE7', XBRACE, 6.4, 0.11);
    }
    // dark blue glass: a stripe on 10th St, a column at the north-west corner, a wide band on the slab over the deck
    const blue = glass({ g: '#2A4560', m: '#3B5874', sp: '#284058', f0: 14.0, fh: 3.2, ms: 1.6, spH: 0.35, lit: 0.45, glow: 0.6 });
    const Nf = E(tw, 0), Wf = E(tw, 5), Sl = E(tw, 3);   // 10th St face (west to east), west face (south to north), slab over the deck (south to north)
    skin(Nf, 31, 38, 14.0, 101.6, blue, 0.08);
    skin(Wf, Wf.L - 3.6, Wf.L, 14.0, 101.6, blue, 0.08);
    skin(Sl, 1, 16, 36.4, 101.6, blue, 0.08);
    word('M', at(Nf.p, Nf.q, 9), Nf.n, 97.0, 4.0, C('#34404D'), { glow: 0.25 });
    const shop = glass({ g: '#2C3A40', m: '#D9D9D4', sp: '#2C3A40', f0: 8.5, fh: 5.0, ms: 2.4, spH: 0, lit: 0.8 });
    skin(Nf, 0.5, 30, 8.5, 13.4, shop);
    skin(Wf, 0.3, Wf.L - 0.3, 8.5, 13.4, shop);
    const Ss = E(tw, 2);
    skin(Ss, 0.4, Ss.L - 0.4, 4.6, 13.4, vary(shop, { f0: 4.6, fh: 4.4 }));
    for (const i of [2, 3]) { const e = E(pod, i); skin(e, 0.5, e.L - 0.5, 4.6, 8.6, vary(shop, { f0: 4.6, fh: 4.0 })); }
    const Pw = E(pod, 3);   // podium face on Spring St: a glazed lounge block near the tower
    skin(Pw, Pw.L - 22, Pw.L - 1, 8.6, 27.4, glass({ g: '#2C3A40', m: '#E3E1DC', sp: '#DAD7D1', f0: 7.6, fh: 3.25, ms: 1.8, spH: 0.5, lit: 0.6 }), 0.08);
    const slab = [nN, R[1], R[2], sE];
    prism(offset(slab, -2.5), 100.4, 104.6, wall({ c: '#E6E3DD', pat: NONE }), { par: 0.6, roof: roof('#C9CBC9') });
    const Q = (s, t) => lerp(lerp(wS, inC, s), lerp(R[3], sE, s), t);   // podium deck: s west -> east, t north -> south
    cap([[Q(0.2, 0.3), Q(0.64, 0.3), Q(0.64, 0.56), Q(0.2, 0.56)]], 30.05, roof('#E4E2DC', PAVERS));
    cap([[Q(0.24, 0.34), Q(0.6, 0.34), Q(0.6, 0.52), Q(0.24, 0.52)]], 30.08, roof('#5FC9D6', POOL));
    cap([[Q(0.08, 0.68), Q(0.42, 0.68), Q(0.42, 0.92), Q(0.08, 0.92)]], 30.05, roof('#6FA33A', TURF));
    for (const [s, t] of [[0.15, 0.6], [0.72, 0.42], [0.72, 0.62], [0.5, 0.8]]) {
      const [x, z] = Q(s, t);
      prism(ngon(x, z, 1.3), 32.2, 32.4, plain('#2F9C9C', 0.04), { bottom: true });
      prism(ngon(x, z, 0.05, 4), 30.0, 32.2, plain('#DADADA'), { top: false });
    }
    for (const i of [2, 3]) rail(pod[i], pod[(i + 1) % 4], 31.2, 32.25, '#B9C2C7', GLASSRAIL, 1.5);
  });

  // ================================================================ Hub Atlanta (Spring St and Peachtree Pl, 2023)
  // 19 storeys, about 62 m (OSM: 14.6 m default, and its ring stops ~20 m short of Spring St). Orange wood-look wings
  // with black bands, the silver-mullioned glass prism at the corner, a two-storey charcoal brick base.
  run('hub', () => {
    const F = frame(733.5, -661.9, -3.33);
    const P = (pts) => pts.map(([a, b]) => F(a, b));
    const tw = P([[-55.5, -3.4], [-29.3, -3.4], [-29.3, 0], [20, 0], [20, -31], [0, -31], [0, -18.5], [-55.5, -18.5]]);
    const gar = P([[-55.5, -18.5], [0, -18.5], [0, -31], [-55.5, -31]]);
    const base = Math.min(gmin(tw), gmin(gar)) - 1.2;
    prism(tw, base, 12.2, wall({ c: '#3B3B3E', c2: '#1F2124', g: '#2B3238', tex: BRICK, f0: 0.2, fh: 4.0, nf: 3, bay: 6.5, ww: 0.78, sill: 0.3, head: 3.5, lit: 0.6 }), { top: false });
    const org = wall({ c: '#C99460', c2: '#23282E', g: '#3F5A5C', tex: PLANK, f0: 12.2, fh: 3.15, nf: 17, bay: 2.5, ww: 0.48, sill: 0.35, head: 2.85, band: 4, lit: 0.42 });
    const wht = vary(org, { c: '#D6D8D8', tex: PANEL, c2: '#3A3F45', band: 0, bay: 3.0, ww: 0.45 });
    prism(tw, 12.2, 66.9, org, { par: 1.15, id: 'hub', cb: base - 2, roof: roof('#CFCFCB'), style: (f) => (f.i === 5 || f.i === 6 ? wht : org) });
    const pr = glass({ g: '#6E8A8C', m: '#DCE3E4', sp: '#55686E', f0: 12.2, fh: 3.15, ms: 1.55, mw: 0.09, spH: 0.3, lit: 0.45 });
    const eS = E(tw, 2), eE = E(tw, 3);
    skin(eS, eS.L - 20, eS.L, 12.2, 66.9, pr, 0.08);
    skin(eE, 0, 17, 12.2, 66.9, pr, 0.08);
    const k0 = F(0, 0), k1 = F(20, 0), k2 = F(20, -17), k3 = F(0, -17);
    for (const [p, q] of [[k0, k1], [k1, k2], [k2, k3], [k3, k0]]) rail(p, q, 66.9, 70.0, '#C9D3D5', FRAME, 1.55, 0.07);
    prism(gar, base, 17.2, wall({ c: '#B5B8B8', c2: '#8E9294', tex: SCREEN, pat: NONE }), { par: 1.1, id: 'hub_garage', roof: roof('#5F8A3E', PLANTING), style: (f) => (f.i <= 1 ? null : wall({ c: '#B5B8B8', tex: SCREEN, pat: NONE })) });
    cap([P([[-53, -29.5], [-45, -29.5], [-45, -24], [-53, -24]])], 16.15, roof('#5FC9D6', POOL));
    prism(P([[-29.3, 0], [20, 0], [20, 2.2], [-29.3, 2.2]]), 7.6, 7.95, plain('#202326'), { bottom: true });
    prism(P([[20, -31], [22.2, -31], [22.2, 2.2], [20, 2.2]]), 7.6, 7.95, plain('#202326'), { bottom: true });
    // HUB blade sign on the corner base: plain letters, yellow to magenta
    const ea = [F(1, 0)[0] - F(0, 0)[0], F(1, 0)[1] - F(0, 0)[1]];
    prism(P([[17.3, 2.25], [17.7, 2.25], [17.7, 3.85], [17.3, 3.85]]), 4.0, 10.4, plain('#9C6B44', 0.06));
    const hubC = [C('#F2D23C'), C('#F08A5A'), C('#D8428C')];
    const sc = F(17.5, 3.05);
    word('HUB', add(sc, ea, 0.2), ea, 7.2, 1.45, (i) => hubC[i], { vertical: true, glow: 1.2, off: 0.03 });
    word('HUB', add(sc, ea, -0.2), [-ea[0], -ea[1]], 7.2, 1.45, (i) => hubC[i], { vertical: true, glow: 1.2, off: 0.03 });
    clear(P([[0, 2.5], [22.5, 2.5], [22.5, -31.5], [0, -31.5]]));
    clear(P([[-56, -21], [0, -21], [0, -31.5], [-56, -31.5]]));
  });

  // ================================================================ Kinetic (1025 Spring St) and Momentum Midtown
  // Kinetic: interlocking white and grey bars, a sliding bar on the west edge, a white crown overhanging on wood
  // soffits; about 113 m to the crown (OSM 132.8 m). Momentum: dark panels with white-framed window groups, ~113 m.
  // They share a nine-level screened garage with a roof deck.
  run('kinetic', () => {
    // A white bar (Spring St half), a grey bar running north-south on the east half up to ~106 m, white floors over the
    // grey bar, the white crown overhanging on wood soffits, the lower west top, and boxes sliding out at the SW corner.
    const kb = 13.6;
    const wh = wall({ c: '#D3D5D8', c2: '#1F2226', g: '#2E363E', pat: STAGGER, f0: 20.8, fh: 3.05, nf: 30, bay: 2.9, ww: 0.32, sill: 0.5, head: 2.65, lit: 0.42 });
    const gr = wall({ c: '#8C8E96', c2: '#1F2226', g: '#2E363E', pat: PAIR, f0: 20.8, fh: 3.05, nf: 27, bay: 3.2, ww: 0.62, sill: 0.6, head: 2.6, lit: 0.42 });
    // the grey bar also runs along the bottom ten floors of the Spring St half (the entrance front), white above;
    // on the south face only the bottom three floors are grey (kin01)
    prism(rect(761.5, -889.6, 790.7, -867.8), kb, 24.6, gr, { top: false, id: 'kinetic', colTop: 112.3, style: (f) => (f.i === 1 ? null : gr) });
    prism(rect(761.5, -889.6, 790.7, -867.8), 24.6, 45.2, gr, { top: false, style: (f) => (f.i === 1 ? null : f.i === 2 ? wh : gr) });
    prism(rect(761.5, -889.6, 790.7, -867.8), 45.2, 112.3, wh, { top: false, style: (f) => (f.i === 1 ? null : wh) });
    prism(rect(790.7, -901.5, 812.7, -867.8), kb, 91.0, gr, { top: false, id: 'kinetic_grey', colTop: 112.3 });
    prism(rect(790.7, -901.5, 812.7, -867.8), 91.0, 112.3, wh, { par: 1.0, roof: roof('#BDBEBF') });
    const whU = vary(wh, { nf: 34 });
    prism(rect(761.5, -889.6, 782, -867.8), 112.3, 123.0, whU, { par: 1.2, id: 'kinetic_w', roof: roof('#C9CACB'), style: (f) => (f.i === 1 ? null : whU) });
    prism(rect(782, -891.2, 813.7, -866.6), 112.3, 128.6, vary(wh, { nf: 35 }), { par: 1.5, id: 'kinetic_crown', roof: roof('#CACBCC'), bottom: roof('#B8834E', SOFFIT) });
    for (const [y0, y1] of [[106.0, 123.0], [81.0, 97.6], [57.0, 72.6], [33.0, 48.6]]) {
      prism(rect(759.6, -877.8, 761.5, -867.8), y0, y1, wh, { style: (f) => (f.i === 1 ? null : wh), roof: plain('#C3C4C8'), bottom: roof('#B8834E', SOFFIT) });
    }
    word('kinetic', [759.6, -872.8], [-1, 0], 120.6, 1.45, C('#5DAA4A'), { glow: 1.3, track: 0.03 });
    // the entrance on Spring St: dark canopy with a wood soffit, vertical brass letters
    const cnp = plain('#2A2D31');
    prism(rect(758.6, -885.5, 761.5, -877.5), 20.3, 20.75, cnp, { style: (f) => (f.i === 1 ? null : cnp), roof: cnp, bottom: roof('#B8834E', SOFFIT, 1) });
    word('kinetic', [761.5, -878.4], [-1, 0], 23.6, 0.55, C('#B8955A'), { vertical: true, glow: 0.35, off: 0.05 });
    clear(rect(756, -872, 766, -862));
    // the ten-storey block on the north-west corner: shops on Spring St, flats above, pool deck on top
    const pw = vary(gr, { nf: 8 });
    prism(rect(761.9, -902, 790.7, -889.6), kb, 45.2, pw, { par: 1.0, id: 'kinetic_podium', roof: roof('#C9C6BE', PAVERS), style: (f) => (f.i === 1 || f.i === 2 ? null : pw) });
    cap([rect(766, -899.5, 779, -893)], 44.25, roof('#5FC9D6', POOL));
    prism(rect(781, -900, 788, -893), 44.2, 47.4, plain('#3A3D42'), { bottom: true, roof: plain('#4A4D52') });
    const shopK = glass({ g: '#2B333A', m: '#1E2124', sp: '#1E2124', f0: 15.8, fh: 4.6, ms: 2.2, spH: 0, lit: 0.75 });
    skin(edge([761.5, -867.8], [761.5, -889.6], [-1, 0]), 0.5, 21.3, 15.8, 20.4, shopK);
    skin(edge([761.9, -889.6], [761.9, -902], [-1, 0]), 0.3, 12.1, 15.8, 20.4, shopK);
    // shared garage behind its perforated screen
    const gp = [[812.1, -867.7], [841.4, -867.2], [841.9, -893.9], [823.7, -894.2], [824.1, -918], [812.1, -918.2], [812, -912.9], [806.8, -913], [806.6, -901.2], [812.7, -901.1]];
    const scr = wall({ c: '#B9BCC0', c2: '#9C9FA4', tex: SCREEN, pat: NONE });
    prism(gp, gmin(gp) - 1.2, 46.0, scr, { par: 1.1, id: 'kinetic_garage', roof: roof('#C4C1BA', PAVERS), style: (f) => ([1, 2, 3, 9].includes(f.i) ? null : scr) });
    for (const r of [rect(815, -880, 821, -872), rect(826, -887, 833, -879), rect(815, -912, 821, -905)]) prism(r, 44.9, 45.6, plain('#6B6E70'), { roof: roof('#55803A', PLANTING) });
    const mo = wall({ c: '#34383D', c2: '#D3D4D6', g: '#262C32', pat: FRAMED, f0: 23.6, fh: 3.05, nf: 35, bay: 3.3, ww: 0.62, sill: 0.45, head: 2.55, lit: 0.4 });
    const east = [[842.3, -916.7], [863.5, -916.3], [862.6, -864.2], [841.4, -864.5]];
    prism(east, gmin(east) - 1.2, 131.6, mo, { par: 1.3, id: 'momentum', roof: roof('#BDBEBF') });
    // Momentum's lower wing over the garage: light panels, a black balcony stack on its south face
    const sw = [[824.1, -918], [842.3, -917.6], [841.9, -893.9], [823.7, -894.2]];
    const mo2 = wall({ c: '#CDD0D2', c2: '#2A2D31', g: '#2A3138', f0: 23.6, fh: 3.05, nf: 26, bay: 3.0, ww: 0.5, sill: 0.6, head: 2.6, lit: 0.42 });
    prism(sw, gmin(sw) - 1.2, 104.6, mo2, { par: 1.2, id: 'momentum_sw', roof: roof('#BDBEBF'), style: (f) => (f.i === 1 ? null : mo2) });
    balconies(edge([841.9, -893.9], [823.7, -894.2], [0, 1]), 9.5, 17.0, 49.3, 3.05, 18, 1.5, '#2E3135', '#1E2023', PICKET);
  });

  // ================================================================ Inspire Atlanta (Centennial Olympic Park Dr, 2021)
  // A 12-storey white-and-red bar on a concrete garage base (the site falls toward North Ave and the east) and
  // 7-storey U wings, brick-red with white corners and a white top floor. Pool deck on the bar's north end.
  run('inspire', () => {
    const I1 = ringOf('w1227482701'), I2 = ringOf('w1227482702'), I3 = ringOf('w1227485865');
    const WH = '#D0D6DC', RED = '#94493C';
    const mk = (c, f0, nf) => wall({ c, c2: '#2B2E33', g: '#2E3A44', f0, fh: 3.4, nf, bay: 3.2, ww: 0.42, sill: 0.8, head: 2.6, lit: 0.42 });
    const b1 = gmin(I1) - 1.2;
    prism(I1, b1, 10.8, wall({ c: '#6E767A', c2: '#4E5559', tex: CONCRETE, pat: OPEN, f0: 4.0, fh: 3.4, nf: 2, bay: 6.0 }), { top: false });
    const red1 = (m) => (m[1] < 462.5 && m[0] > 300.5) || m[1] > 480.5;
    prism(I1, 10.8, 44.8, mk(WH, 10.8, 10), { top: false, segL: 6, id: 'inspire_1', cb: b1 - 2, colTop: 44.8, style: (f) => mk(red1(f.mid) ? RED : WH, 10.8, 10) });
    prism(I1, 44.8, 46.4, plain('#E3E6E8', 0.03), { par: 1.6, roof: roof('#E6E6E6') });
    const wf = edge([281, 496.6], [281.6, 446], [-1, 0]);
    for (const d of [12, 25.5, 39]) skin(wf, d, d + 2.2, 10.8, 44.8, mk('#3A3F4B', 10.8, 10));
    cap([rect(283.5, 448.5, 299, 471)], 44.86, roof('#C9C3B8', PAVERS));
    cap([rect(286.5, 453, 296.5, 468)], 44.9, roof('#5FC9D6', POOL));
    prism(rect(282, 474, 300, 495), 44.8, 48.6, mk(WH, 44.8, 1), { par: 0.6, roof: roof('#E6E6E6') });
    word('INSPIRE', [317.75, 444.8], [0, -1], 45.6, 0.95, C('#2B2E33'), { glow: 0.3, off: 0.05 });
    const b2 = gmin(I2) - 1.2;
    const corner = (f) => f.len > 20 && (f.j === 0 || f.j === f.ns - 1);
    prism(I2, b2, 7.4, mk(WH, 4.0, 1), { top: false });
    prism(I2, 7.4, 24.4, mk(RED, 7.4, 5), { top: false, segL: 7, style: (f) => mk(corner(f) ? WH : RED, 7.4, 5) });
    prism(I2, 24.4, 28.8, mk(WH, 24.4, 1), { par: 1.0, id: 'inspire_2', cb: b2 - 2, roof: roof('#E6E6E6') });
    prism(rect(345, 462.3, 351, 480.7), 7.4, 28.2, wall({ c: '#3A3F4B', c2: '#22252B', g: '#2A333B', f0: 7.4, fh: 3.4, nf: 6, bay: 3.0, ww: 0.6, lit: 0.4 }), { par: 0.6, roof: roof('#5A5F66'), bottom: true });
    prism(rect(393.2, 463, 399.5, 475), 7.0, 7.35, plain('#2E3236'), { bottom: true });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) prism(rect(331 + c * 5.4, 446 + r * 5, 332.3 + c * 5.4, 447.1 + r * 5), 27.8, 28.8, plain('#9EA2A4'));
    const b3 = gmin(I3) - 1.2;
    prism(I3, b3, 32.4, mk(WH, 11.0, 6), { par: 1.0, segL: 6, id: 'inspire_3', roof: roof('#E6E6E6'), style: (f) => mk(f.mid[0] > 300 ? RED : WH, 11.0, 6) });
  });

  // ================================================================ The Hive (566 Centennial Olympic Park Dr, 2024)
  // Not in OSM: outline traced by eye from the Esri aerial (aer05). Eight storeys (~27 m) of taupe panels with big
  // black-framed windows around a pool courtyard (hiv01); condenser rows on the white roof. Street faces unseen.
  run('hive', () => {
    const R = [[408, 469], [466, 469], [466, 519], [437, 519], [437, 513], [408, 513]], hole = rect(426, 488, 450, 507);
    const g = ctx.terrain.ringStats(R.flat()), base = g.min - 1.2, top = g.median + 27;
    const tp = wall({ c: '#C4B5A4', c2: '#1E1E1E', g: '#2E3A42', f0: g.median + 0.5, fh: 3.25, nf: 8, bay: 3.4, ww: 0.55, sill: 0.55, head: 2.6, lit: 0.42 });
    prism(R, base, top, tp, { holes: [hole], par: 1.0, id: 'hive', roof: roof('#DCDCD8') });
    const dy = ctx.terrain.ringStats(hole.flat()).max + 0.12;
    cap([hole], dy, roof('#9A9C9C', PAVERS));
    cap([rect(431, 494, 446, 502)], dy + 0.03, roof('#5FC9D6', POOL));
    for (const [x0, x1, z] of [[412, 424, 474], [412, 424, 480], [452, 462, 474], [452, 462, 480], [452, 462, 512], [412, 422, 506]]) {
      prism(rect(x0, z, x1, z + 1.2), top - 1.0, top + 0.1, plain('#9EA2A4'));
    }
    clear(offset(R, 1.0));
  });

  // ================================================================ The Rive Spring St (ex-Whistler, 859 Spring St, 2023)
  // A slim 25-storey slab, about 80 m (OSM: 14.9 m default): dark curtain-wall band in a greige frame on Spring St,
  // stacked balconies, a double-height glazed amenity level over a charcoal glazed-brick ground floor.
  run('rive_spring', () => {
    const R = ringOf('w1300589921');
    const base = gmin(R) - 1.2;
    prism(R, base, 12.2, wall({ c: '#2F2B27', c2: '#1B1C1E', g: '#2A3138', tex: BRICK, f0: 7.2, fh: 5.0, nf: 1, bay: 4.2, ww: 0.8, sill: 0.25, head: 4.3, lit: 0.7 }), { top: false });
    prism(R, 12.2, 19.2, glass({ g: '#3B4954', m: '#1B1C1E', sp: '#24272A', f0: 12.2, fh: 7.0, ms: 2.1, spH: 0.5, lit: 0.85 }), { top: false });
    const body = wall({ c: '#D6CEC5', c2: '#3A3B3D', g: '#2C3842', f0: 19.2, fh: 3.08, nf: 22, bay: 3.0, ww: 0.5, sill: 0.6, head: 2.6, lit: 0.42 });
    const fr = vary(body, { c: '#ACA5A3' });
    prism(R, 19.2, 88.0, body, { par: 1.0, id: 'rive_spring', cb: base - 2, roof: roof('#CBCBC6'), style: (f) => (f.n[0] < -0.9 ? fr : body) });
    const Wf = edge([802, -381.3], [801.9, -406.3], [-1, 0]);
    // Wf runs from the south corner (d 0) north: a solid greige pier beside the south balconies, then ~12 m of glass (whi01)
    skin(Wf, 0, 10.0, 19.2, 88.0, wall({ c: '#D3CBC2', pat: NONE }), 0.08);
    skin(Wf, 10.0, Wf.L - 3.0, 19.2, 86.4, glass({ g: '#2A3846', m: '#3A4652', sp: '#26313C', f0: 19.2, fh: 3.08, ms: 1.6, spH: 0.7, lit: 0.45 }), 0.08);
    balconies(edge([802, -381.3], [855.2, -380.3], [0, 1]), 1.0, 9.0, 22.28, 3.08, 21, 1.6, '#3A3B3D', '#2E3236', PICKET);
    prism(rect(799.2, -405.5, 801.9, -382), 11.2, 11.55, plain('#1B1C1E'), { bottom: true });
    cap([rect(816, -399, 834, -385)], 87.04, roof('#BFC3C0', PAVERS));
    cap([rect(820, -397, 831, -388)], 87.08, roof('#5FC9D6', POOL));
    prism(rect(838, -400, 853, -383), 87.0, 90.4, wall({ c: '#D6CEC5', pat: NONE }), { par: 0.5, roof: plain('#AFA9A3') });
  });

  // ================================================================ Rambler Atlanta (Peachtree St at 4th, 2025)
  // 19 storeys, about 62 m (OSM 72.8 m): dark grey boxes on a light grey slab over a white four-storey base, the
  // wood-soffit cafe colonnade on Peachtree, a three-level garage behind dark brick on Cypress St.
  run('rambler', () => {
    const F = frame(1044.4, -30, 4.41);
    const P = (pts) => pts.map(([a, b]) => F(a, b));
    const R = P(rect(0, 0, 115.6, 27.5));
    const base = gmin(R) - 1.2;
    // white four-storey base; on Peachtree its double-height cafe level is set 2.8 m back under a wood soffit
    const wb = wall({ c: '#EBE6E1', c2: '#17171A', g: '#22272C', f0: 23.0, fh: 4.0, nf: 4, bay: 2.4, ww: 0.46, sill: 0.9, head: 3.2, lit: 0.45 });
    prism(R, base, 23.0, wb, { roof: roof('#B9B4AA', PAVERS) });
    const sf = glass({ g: '#2A2F33', m: '#151517', sp: '#151517', f0: 23.0, fh: 4.1, ms: 2.4, mw: 0.06, spH: 0, lit: 0.85 });
    prism(P(rect(0, 0, 112.8, 27.5)), 23.0, 31.2, wb, { top: false, style: (f) => (f.i === 1 ? sf : wb) });
    prism(R, 31.2, 39.0, wb, { top: false, bottom: roof('#96683F', SOFFIT, 1) });
    const gy = wall({ c: '#C2BFBC', c2: '#2C2E31', g: '#2A3138', f0: 39.0, fh: 3.08, nf: 15, bay: 3.1, ww: 0.46, sill: 0.7, head: 2.55, lit: 0.42 });
    prism(R, 39.0, 86.4, gy, { par: 1.2, id: 'rambler', cb: base - 2, roof: roof('#CBCAC6') });
    const dkS = vary(gy, { c: '#55575B', c2: '#1E1F21', g: '#23282D' });
    const eN = E(R, 0), eE = E(R, 1), eW = E(R, 3);
    // Peachtree end: dark grey from the south corner to about 6 m short of 4th St, two balcony stacks (ram04)
    fascia(eE, 6, 27, 39.0, 85.2, 0.6, dkS);
    const eE2 = { ...eE, p: add(eE.p, eE.n, 0.6), q: add(eE.q, eE.n, 0.6) };
    balconies(eE2, 7.6, 15.2, 42.08, 3.08, 14, 1.3, '#4A4C50', '#1E1F21', PICKET);
    balconies(eE2, 16.4, 24.0, 42.08, 3.08, 14, 1.3, '#4A4C50', '#1E1F21', PICKET);
    // 4th St face: light grey with balcony stacks, no dark boxes
    for (const d of [20, 46, 72, 98]) balconies(eN, d, d + 6, 42.08, 3.08, 14, 1.3, '#C2BFBC', '#3A3C40', PICKET);
    // in the recess: round concrete columns, a white canopy with the red script sign, a dark brick end with COFFEE
    for (const b of [13.75, 26.4]) prism(ngon(...F(114.5, b), 0.5), 23.0, 31.2, plain('#C2B8A6', 0.06), { top: false });
    const eR = edge(F(112.8, 0), F(112.8, 27.5), eE.n);
    prism(P(rect(112.8, 1.5, 114.4, 11.5)), 26.4, 26.75, plain('#ECE8E3', 0.03), { bottom: true });
    word('Rambler', F(113.6, 6.5), eE.n, 27.3, 0.62, C('#E0312B'), { glow: 2.4, off: 0.0 });
    skin(eR, 21.5, 27.4, 23.0, 31.2, wall({ c: '#4A4038', tex: BRICK, pat: NONE }), 0.06);
    word('COFFEE', at(eR.p, eR.q, 24.4), eE.n, 28.6, 0.5, C('#C9A24A'), { glow: 0.5, off: 0.1 });
    const brk = wall({ c: '#4A4038', c2: '#2A2420', tex: BRICK, pat: OPEN, f0: 16.5, fh: 4.1, nf: 3, bay: 3.0 });
    skin(eW, 0.3, eW.L - 0.3, base + 0.5, 29.0, brk, 0.07);
    skin(eN, 0.3, 30, base + 0.5, 23.0, brk, 0.07);
    cap([P(rect(88, 3, 113, 24.5))], 85.25, roof('#BDB8B0', PAVERS));
    cap([P(rect(95, 6, 109, 13))], 85.3, roof('#4FC3D3', POOL));
    prism(P(rect(40, 8, 62, 20)), 85.2, 89.2, wall({ c: '#9FA0A0', pat: NONE, tex: RIBBED }), { roof: plain('#8E8F90') });
  });

  // ================================================================ 100 Midtown (100 10th St, 1971; students since 2004)
  // A long silver slab on Williams St: square panels, blue-grey ribbon windows, maroon frames and coping, a tan block
  // base, the mirror-glass penthouse, and the blue louvred porte-cochere with its plain-letter sign on 10th St.
  run('m100', () => {
    const R = [[658.2, -737.1], [657.2, -654.1], [638.7, -654.3], [639.7, -737.2]];
    const base = gmin(R) - 1.2;
    const blk = wall({ c: '#CDB8A0', c2: '#7E3B4B', g: '#3A4C5A', tex: BLOCK, f0: -1.5, fh: 3.5, nf: 2, bay: 5.5, ww: 0.24, sill: 1.1, head: 2.4, lit: 0.35 });
    prism(R, base, 5.5, blk, { top: false });
    const rib = wall({ c: '#CBD3D9', c2: '#7E3B4B', g: '#5E7280', tex: SQUARE, pat: RIBBON, f0: 5.5, fh: 3.33, nf: 9, bay: 1.5, sill: 0.85, head: 2.35, lit: 0.42, cap: true });
    const pun = vary(rib, { pat: PUNCH, bay: 3.4, ww: 0.42 });
    prism(R, 5.5, 36.5, rib, { par: 1.0, id: 'm100', cb: base - 2, roof: roof('#CDCDC8'), cope: plain('#7E3B4B', 0.04), style: (f) => (Math.abs(f.n[0]) > 0.7 ? rib : pun) });
    const mir = glass({ g: '#4F86AE', m: '#7E3B4B', sp: '#3F6E92', f0: 5.5, fh: 3.33, ms: 1.2, spH: 0.4, lit: 0.3 });
    const eN = edge([639.7, -737.2], [658.2, -737.1], [0, -1]);
    skin(eN, eN.L / 2 - 1.3, eN.L / 2 + 1.3, 3.2, 35.5, mir, 0.08);
    skin(edge([658.2, -737.1], [657.2, -654.1], [1, 0]), 4.0, 7.6, 5.5, 35.5, mir, 0.08);
    // mirror-glass penthouse mid-roof on the Williams St side, with a glazed top storey running south from it
    const mirT = vary(mir, { f0: 35.5, fh: 3.6, m: '#3B4C5C', spH: 0.3 });
    prism([[645.5, -714], [657.9, -714], [657.65, -694], [645.5, -694]], 35.5, 42.0, mirT, { par: 0.4, roof: roof('#8C8E8F'), id: 'm100_top' });
    prism([[651, -694], [657.65, -694], [657.25, -656], [651, -656]], 35.5, 39.6, mirT, { par: 0.3, roof: roof('#8C8E8F') });
    const mt = (i) => C(i < 3 || i > 11 ? '#F4F4F2' : '#D9A93C');
    word('100 MIDTOWN STUDENT LIVING', [639.6, -725.5], [-1, 0], 33.4, 1.05, mt, { glow: 0.5 });
    // entrance podium, porte-cochere, orange entrance box
    const Pd = [[658.2, -737.1], [697, -736.8], [696.8, -707], [658, -707.3]];
    const pg = ctx.terrain.ringStats(Pd.flat()).median, pb = gmin(Pd) - 1.2;
    const pst = vary(blk, { f0: pg - 0.3, nf: 2, fh: 3.1 });
    prism(Pd, pb, pg + 6.2, pst, { par: 0.9, id: 'm100_podium', roof: roof('#C9C9C3'), style: (f) => (f.i === 3 ? null : pst) });
    const yg = hAt(680, -742);
    prism(rect(667, -746.5, 691, -737.2), yg + 5.2, yg + 8.4, wall({ c: '#4D6C82', tex: PLANK, pat: NONE }), { roof: plain('#3F5A6E'), bottom: plain('#2E3133') });
    for (const x of [667.8, 690.2]) prism(ngon(x, -745.7, 0.35), yg - 1, yg + 5.2, plain('#DAD8D2'), { top: false });
    word('100', [683.4, -746.5], [0, -1], yg + 7.05, 1.5, C('#F4F4F2'), { glow: 0.5 });
    word('MIDTOWN', [677.2, -746.5], [0, -1], yg + 7.05, 1.1, C('#D9A93C'), { glow: 0.5 });
    word('STUDENT LIVING', [679, -746.5], [0, -1], yg + 5.75, 0.42, C('#F4F4F2'), { glow: 0.4 });
    prism(rect(661.8, -741, 667.2, -737.2), yg - 1, yg + 4.6, plain('#E8441A', 0.04), { roof: plain('#C83A14') });
    prism(rect(658.5, -740.5, 667, -737.2), yg + 4.6, yg + 4.9, plain('#3A3C40'), { bottom: true });
    clear(rect(658, -747.5, 692, -737));
  });

  // ================================================================ The Rive Atlanta (ex-Theory Interlock, Northside Dr, 2023)
  // Five residential floors over a full-block retail podium (main roof ~25 m above Northside; OSM 19 m default):
  // alternating white, buff-brick and grey-brick bays with charcoal caps, three courtyards, an open-deck garage in the
  // north-west, and the charcoal corner tower at Northside and Ethel with its orange balcony recess (~31 m).
  run('rive_atlanta', () => {
    const R = ringOf('w1135031684');
    const base = gmin(R) - 1.2;
    prism(R, base, 5.0, wall({ c: '#6F757B', c2: '#25292D', g: '#2F3B40', pat: SHOP, f0: -3.0, fh: 4.0, nf: 2, bay: 6.0, sill: 0.15, head: 3.3, lit: 0.7 }),
      { roof: roof('#B9B6AE', PAVERS), id: 'rive_atl_podium' });
    const res = [[-956.5, -1084.7], [-957.3, -996.7], [-1035.2, -995.3], [-1043.4, -1000.5], [-1071.9, -1000.2], [-1072.3, -1058], [-1044, -1058], [-1044, -1085.5]];
    const holes = [rect(-1009, -1068, -976, -1053), rect(-1009, -1035, -976, -1019), rect(-1052, -1040, -1029, -1022)];
    const bay = (c, tex) => wall({ c, tex, c2: '#5A6571', g: '#5F7466', pat: PAIR, f0: 5.0, fh: 3.2, nf: 5, bay: 3.4, ww: 0.6, sill: 0.8, head: 2.5, lit: 0.42, cap: true });
    const st = [bay('#ECEEED', PANEL), bay('#C9C2B3', BRICK), bay('#8A8580', BRICK)];
    const court = vary(st[0], { cap: false });
    prism(res, 5.0, 21.8, st[0], { holes, par: 0.8, segL: 15, id: 'rive_atl', cb: base - 2, roof: roof('#D9D9D6'), style: (f) => (f.ri > 0 ? court : st[(f.i * 2 + f.j) % 3]) });
    const ch = wall({ c: '#5A6571', c2: '#2E3338', g: '#5F7466', tex: RIBBED, f0: 5.0, fh: 3.2, nf: 6, bay: 3.2, ww: 0.5, sill: 0.7, head: 2.6, lit: 0.42 });
    prism(rect(-975.3, -1085.3, -956.2, -1065.7), 5.0, 27.8, ch, { par: 1.0, id: 'rive_atl_tower', roof: roof('#C9CAC8') });
    const eN = edge([-956.2, -1085.3], [-975.3, -1085.3], [0, -1]);
    skin(eN, 2.5, 11.5, 5.0, 24.2, wall({ c: '#E9A56E', tex: PLANK, c2: '#1E1F21', g: '#5F7466', f0: 5.0, fh: 3.2, nf: 6, bay: 3.0, ww: 0.5, sill: 0.1, head: 2.6, lit: 0.45 }));
    balconies(eN, 2.5, 11.5, 8.2, 3.2, 5, 0.45, '#2E3338', '#1E1F21', PICKET);
    prism(rect(-1073.1, -1085.6, -1044, -1058), base, 15.2, wall({ c: '#B4B5B1', c2: '#8E8F8C', tex: CONCRETE, pat: OPEN, f0: -1.5, fh: 3.2, nf: 5, bay: 5.5 }),
      { par: 1.1, id: 'rive_atl_garage', roof: roof('#8F918F', PARKING) });
    cap([rect(-1043, -1084, -1020, -1069)], 21.06, roof('#C9C3B8', PAVERS));
    cap([rect(-1038, -1081, -1028, -1074)], 21.1, roof('#55C3D3', POOL));
    prism(rect(-1024.4, -1083, -1024, -1076.5), 21.0, 24.8, plain('#3E5E8C', 0.1, 0.7, 0.06));
  });

  // ================================================================ The Connector Apartments (3rd St at Spring St)
  // Student tower (opened as HERE Atlanta): a 29-storey bar on 3rd St (~97 m; OSM 110.2 m) and a 25-storey wing on
  // Spring St whose roof is the pool deck, beside a six-level garage. No photos were found: neutral colours.
  run('connector', () => {
    const nb = rect(798, 96.8, 847, 114), wwg = [[798, 113.9], [815.1, 113.9], [815, 157.3], [797.9, 157.3]];
    const base = gmin([[798, 96.8], [851, 96.8], [851, 164], [797.9, 164]]) - 1.2;
    const wt = wall({ c: '#E3E5E4', c2: '#3A3F45', g: '#2C3640', f0: 14.0, fh: 3.25, nf: 28, bay: 3.2, ww: 0.46, sill: 0.7, head: 2.6, lit: 0.42 });
    prism(nb, base, 106.2, wt, { par: 1.2, id: 'connector', roof: roof('#CBCBC8') });
    const ww = vary(wt, { nf: 24 });
    prism(wwg, base, 93.2, ww, { par: 1.2, id: 'connector_w', roof: roof('#C9C3B8', PAVERS), style: (f) => (f.i === 0 ? null : ww) });
    const gc = glass({ g: '#2F4553', m: '#4A4F55', sp: '#2A3036', f0: 14.0, fh: 3.25, ms: 1.6, spH: 0.6, lit: 0.45 });
    skin(edge([798, 96.8], [847, 96.8], [0, -1]), 0, 7, 14.0, 106.2, gc, 0.08);
    skin(edge([798, 157.3], [798, 96.8], [-1, 0]), 53.5, 60.5, 14.0, 106.2, gc, 0.08);
    const dkC = vary(wt, { c: '#4A4F55', c2: '#25282C' });
    fascia(edge([798, 96.8], [847, 96.8], [0, -1]), 30, 33.5, 8.5, 106.2, 0.4, dkC);
    fascia(edge([798, 157.3], [798, 96.8], [-1, 0]), 20, 23.5, 8.5, 93.2, 0.4, dkC);
    const shop = glass({ g: '#2B3238', m: '#2E3236', sp: '#2E3236', f0: 8.5, fh: 5.0, ms: 2.2, spH: 0, lit: 0.75 });
    skin(edge([798, 96.8], [847, 96.8], [0, -1]), 0.4, 48.5, 8.5, 13.2, shop);
    skin(edge([798, 157.3], [798, 96.8], [-1, 0]), 0.4, 60, 8.5, 13.2, shop);
    prism(offset(nb, -2.5), 105.0, 109.6, wall({ c: '#D5D8D8', pat: NONE, tex: RIBBED }), { par: 0.5, roof: roof('#BFC0BF') });
    cap([rect(802, 123, 811, 141)], 92.06, roof('#5FC9D6', POOL));
    for (let i = 1; i < 4; i++) rail(wwg[i], wwg[(i + 1) % 4], 93.2, 94.25, '#B9C2C7', GLASSRAIL, 1.5);
    prism(ringOf('w1344630053'), base, 27.5, wall({ c: '#A9ADB0', c2: '#8D9194', tex: CONCRETE, pat: OPEN, f0: 8.5, fh: 3.1, nf: 6, bay: 5.5 }),
      { par: 1.1, id: 'connector_garage', roof: roof('#8F918F', PARKING) });
    const mid = [[815.1, 113.9], [833.6, 114], [833.6, 164], [797.9, 163.9], [797.9, 157.3], [815, 157.3]];
    prism(mid, base, 18.0, vary(wt, { nf: 1 }), { par: 1.0, id: 'connector_podium', roof: roof('#C9C6BE', PAVERS) });
    cap([rect(818, 120, 831, 150)], 17.06, roof('#6E9A40', TURF));
  });

  // ---------------------------------------------------------------- meshes
  const mat = L.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; attribute vec4 aW; attribute vec4 aX; attribute vec3 aC; attribute vec3 aG; varying vec4 vK; varying vec4 vW; varying vec4 vX; varying vec3 vC2; varying vec3 vG;',
    // a skin stands further off its wall with distance, at least four steps of the depth buffer (d * d / 5e6 m each)
    vertexMain: `vK = aK; vW = aW; vX = aX; vC2 = aC; vG = aG;
      if (fract(aK.x) > 0.1) { vec3 e = position - cameraPosition; transformed += objectNormal * dot(e, e) * 8e-7; }`,
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: { uMortar: { value: L.linV('#B9B4AC') }, uConc: { value: L.linV('#8E918F') } },
  });
  const matX = L.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aK; attribute vec4 aW; attribute vec2 aT; varying vec4 vK; varying vec4 vW; varying vec2 vT;',
    vertexMain: 'vK = aK; vW = aW; vT = aT;',
    fragmentPars: XFRAG_PARS,
    fragmentMain: XFRAG_MAIN,
    uniforms: { uAtlas: { value: A.tex } },
  });
  const group = new THREE.Group();
  group.name = 'student_apts';
  const mesh = new THREE.Mesh(B.build(THREE), mat);
  mesh.name = 'student_apts';
  mesh.matrixAutoUpdate = false;
  group.add(mesh);
  const meshX = new THREE.Mesh(X.build(THREE), matX);
  meshX.name = 'student_apts:cut';
  meshX.matrixAutoUpdate = false;
  group.add(meshX);
  ctx.castShadow(mesh, L.depthMaterial({ side: THREE.DoubleSide }));
  return group;
}

// ------------------------------------------------------------------ glyph atlas: 8 x 8 cells of 128 px, white on black
function glyphAtlas(THREE) {
  const S = 1024, cell = 128, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, S, S);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = '700 92px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const cap = g.measureText('H').actualBoundingBoxAscent || 66;
  const map = new Map();
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abceiklmnrt'].forEach((ch, i) => {
    g.fillText(ch, (i % 8) * cell + cell / 2, Math.floor(i / 8) * cell + cell / 2 + cap / 2);
    map.set(ch, { i, adv: g.measureText(ch).width / cap, k: cell / cap });
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.format = THREE.RedFormat;   // the shader reads one channel: a quarter of the memory
  tex.anisotropy = 4;
  return { map, tex };
}

// ------------------------------------------------------------------ merged geometry builder
// face(pts, hint, style, uv): convex planar polygon (fan), wound to face `hint`. Styles with `auto` get u (from the
// face's left edge, seen from outside) and the face width in aK.y / aK.z.
function builder(cut) {
  const P = [], N = [], Cl = [], K = [], W = [], Xa = [], C2 = [], G = [], T = [], I = [];
  let nv = 0;
  return {
    face(pts, h, st, uv) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9) return;
      const flip = nx * h[0] + ny * h[1] + nz * h[2] < 0, s = (flip ? -1 : 1) / len;
      nx *= s; ny *= s; nz *= s;
      let us = null, Lw = 0;
      if (st.auto) {
        let tx = nz, tz = -nx;
        const tl = Math.hypot(tx, tz);
        if (tl < 0.3) { tx = 1; tz = 0; } else { tx /= tl; tz /= tl; }
        us = pts.map((p) => p[0] * tx + p[2] * tz);
        const m = Math.min(...us);
        us = us.map((u) => u - m);
        Lw = Math.max(...us);
      }
      const k = st.k, w = st.w || Z4, x = st.x || Z4, c = st.c, c2 = st.c2 || c, g = st.g || c;
      const b = nv;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); Cl.push(c.r, c.g, c.b);
        if (us) K.push(k[0], us[i], Lw, k[3]); else K.push(k[0], k[1], k[2], k[3]);
        W.push(w[0], w[1], w[2], w[3]);
        if (cut) T.push(uv ? uv[i][0] : 0, uv ? uv[i][1] : 0);
        else { Xa.push(x[0], x[1], x[2], x[3]); C2.push(c2.r, c2.g, c2.b); G.push(g.r, g.g, g.b); }
        nv++;
      }
      for (let i = 1; i < pts.length - 1; i++) if (flip) I.push(b, b + i + 1, b + i); else I.push(b, b + i, b + i + 1);
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 4));
      if (cut) g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 2));
      else {
        g.setAttribute('aX', new THREE.Float32BufferAttribute(Xa, 4));
        g.setAttribute('aC', new THREE.Float32BufferAttribute(C2, 3));
        g.setAttribute('aG', new THREE.Float32BufferAttribute(G, 3));
      }
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
}

// ------------------------------------------------------------------ shaders
// vK.x kind. PLAIN: y mottling, z night glow, w constant glow (own colour). WALL: y u, z face width, w style
// (pattern + 16 cladding + 256 band period + 4096 cap + 8192 dark plinth); vW = floor level, floor height, bay, floors;
// vX = window width (share of bay), sill, head, lit share; vC2 frame / band / cap colour; vG glass. GLASS: y u, z width;
// vW = base level, floor height, mullion spacing; vX = own-colour night glow, spandrel height, -, lit share; vertex
// colour = spandrel, vC2 = mullions, vG = glass. ROOF: y finish, z direction of boards / stalls.
const COMMON = /* glsl */ `
varying vec4 vK;
varying vec4 vW;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
`;

const FRAG_PARS = /* glsl */ `${COMMON}
varying vec4 vX;
varying vec3 vC2;
varying vec3 vG;
uniform vec3 uMortar, uConc;
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float ay = max(fwidth(P.y), 1e-4);
vec3 base = vColor;
if (kind < 0.5) {
  albedo = base * (1.0 + vK.y * (2.0 * fbm3(P.xz * 0.7 + P.y * 0.53) - 1.0));
  emissive += base * (vK.z * uNight + vK.w);
} else if (kind < 1.5) {
  // ---------------- facades: cladding, windows by pattern, floor bands, cap, plinth, night lights
  float u = vK.y, L = vK.z, s = floor(vK.w + 0.5);
  float pat = mod(s, 16.0), tex = mod(floor(s / 16.0), 16.0), band = mod(floor(s / 256.0), 16.0);
  float capB = mod(floor(s / 4096.0), 2.0), darkB = mod(floor(s / 8192.0), 2.0);
  float f0 = vW.x, fh = max(vW.y, 1.0), bay = max(vW.z, 0.4), nf = vW.w;
  float y = P.y - f0, au = max(fwidth(u), 1e-4);
  vec2 q = vec2(u, P.y);
  vec3 wc = base * (0.95 + 0.1 * fbm3(q * 0.3 + f0 * 1.7));
  if (tex < 0.5) {
    wc *= 1.0 - 0.09 * max(thin(gridD(y, fh), 0.012, ay), thin(gridD(u, bay * 0.5), 0.01, au));
  } else if (tex < 1.5) {
    float cb = P.y / 0.0677, row = floor(cb);
    float bu = u / 0.203 + 0.5 * mod(row, 2.0);
    float fb = clamp(0.3 / max(fwidth(cb), 1e-4) - 0.2, 0.0, 1.0);
    vec3 brD = wc * (0.82 + 0.34 * hash2(vec2(floor(bu), row)));
    float joint = max(thin(gridD(cb, 1.0) * 0.0677, 0.006, ay), thin(gridD(bu, 1.0) * 0.203, 0.006, au));
    wc = mix(wc, mix(brD, mix(base, uMortar, 0.35), joint), fb);
  } else if (tex < 2.5) {
    wc *= 1.0 - 0.16 * smoothstep(0.22, 0.42, abs(fract(u / 0.3) - 0.5)) * clamp(0.04 / au - 0.2, 0.0, 1.0);
  } else if (tex < 3.5) {
    float r = floor(P.y / 0.2);
    float tb = 0.86 + 0.26 * hash2(vec2(floor(u / 2.4 + 0.5 * mod(r, 2.0)), r));
    float fb = clamp(0.25 / max(fwidth(P.y / 0.2), 1e-4) - 0.2, 0.0, 1.0);
    wc *= mix(1.0, tb * (1.0 - 0.3 * thin(gridD(P.y, 0.2), 0.008, ay)), fb);
  } else if (tex < 4.5) {
    float r = floor(P.y / 0.2);
    float bu = u / 0.4 + 0.5 * mod(r, 2.0);
    float fb = clamp(0.25 / max(fwidth(P.y / 0.2), 1e-4) - 0.2, 0.0, 1.0);
    vec3 blk = wc * (0.86 + 0.22 * hash2(vec2(floor(bu), r)) + 0.16 * (vnoise(q * 11.0) - 0.5));
    float joint = max(thin(gridD(P.y, 0.2), 0.006, ay), thin(gridD(bu, 1.0) * 0.4, 0.006, au));
    wc = mix(wc, mix(blk, blk * 0.78, joint), fb);
  } else if (tex < 5.5) {
    wc *= (0.95 + 0.07 * hash2(floor(q / 1.5) + 3.0)) * (1.0 - 0.2 * max(thin(gridD(u, 1.5), 0.014, au), thin(gridD(P.y, 1.5), 0.014, ay)));
  } else if (tex < 6.5) {
    wc *= (0.9 + 0.16 * fbm3(q * 0.9)) * (1.0 - 0.1 * max(thin(gridD(P.y, 1.2), 0.01, ay), thin(gridD(u, 2.4), 0.01, au)));
  } else {
    vec2 dq = fract(q / 0.1) - 0.5;
    float dots = (1.0 - smoothstep(0.24, 0.36, length(dq))) * clamp(0.02 / max(au, ay) - 0.3, 0.0, 1.0);
    wc *= (1.0 - 0.4 * dots) * (1.0 - 0.18 * thin(gridD(u, 1.2), 0.012, au)) * 0.93;
  }
  albedo = wc;
  vec3 avgC = wc;
  float winM = 0.0, avgW = 0.0;
  float nb = max(1.0, floor(L / bay + 0.5)), bw = L / nb;
  float bx = u / bw, bi = floor(bx), fx = (bx - bi - 0.5) * bw;
  float fl = floor(y / fh), yy = y - fl * fh;
  float wid = floor(L * 3.7) + floor(f0 * 5.3) * 7.0 + floor(n.x * 3.0 + n.z * 5.0 + 9.0) * 41.0;
  vec2 cell = vec2(bi + wid, fl + 17.0);
  float fine = smoothstep(1.6, 4.5, min(bw / au, fh / ay));
  float zone = step(0.0, y) * step(y, nf * fh - 0.01) * step(1.2, L);
  float hw = 0.5 * vX.x * bw, sill = vX.y, head = vX.z;
  vec3 frameC = vC2;
  if (pat > 0.5 && zone > 0.5) {
    float x = fx, okW = 1.0, mullP = 0.0;
    if (pat < 1.5) {
    } else if (pat < 2.5) {
      x = abs(fx) - 0.25 * bw; hw *= 0.5;
    } else if (pat < 3.5) {
      vec2 sc = vec2(bi + wid, floor(fl * 0.5) + 31.0);
      float sl = max(0.0, 0.5 * bw - hw - 0.2);
      x = fx - (hash2(sc + 5.0) - 0.5) * 2.0 * sl;
      okW = step(hash2b(cell + 2.0), 0.9);
    } else if (pat < 4.5) {
      x = 0.0; hw = 1.0; mullP = 1.0;
      okW = inside(u, 0.5, L - 0.5, au);
    } else if (pat < 5.5) {
      float gr = floor(fl * 0.5), off = mod(gr, 2.0);
      float gu = bx + off, gi = floor(gu * 0.5), gx = (gu - 2.0 * gi) * bw, gy = y - gr * 2.0 * fh;
      float fr = max(thin(min(gx, 2.0 * bw - gx), 0.17, au), thin(min(gy, 2.0 * fh - gy), 0.17, ay));
      albedo = mix(albedo * 0.8, frameC, fr);
      avgC = mix(wc * 0.8, frameC, clamp(0.34 / bw + 0.34 / fh, 0.0, 1.0));
      x = (fract(gu) - 0.5) * bw;
      okW = 1.0 - fr;
      cell = vec2(floor(gu) + wid, fl + 17.0);
    } else if (pat < 6.5) {
      x = 0.0; hw = 1.0; mullP = 2.0;
      okW = inside(u, 0.3, L - 0.3, au);
    } else {
      float open = inside(abs(fx), -1.0, 0.5 * bw - 0.3, au) * inside(yy, 1.05, fh - 0.4, ay);
      vec3 dk = vec3(0.03, 0.032, 0.036) + wc * 0.07 * smoothstep(fh - 0.4, 1.0, yy);
      albedo = mix(albedo, dk, open);
      avgC = mix(wc, vec3(0.035), 0.55);
      emissive += vec3(1.0, 0.82, 0.55) * 0.1 * mix(0.55, open * (0.6 + 0.4 * hash2(cell)), fine) * uNight;
      okW = 0.0;
    }
    if (okW > 0.0) {
      float fw = 0.07;
      float win = inside(abs(x), -1.0, hw, au) * inside(yy, sill, head, ay) * okW;
      float frm = clamp(inside(abs(x), -1.0, hw + fw, au) * inside(yy, sill - fw, head + fw, ay) * okW - win, 0.0, 1.0);
      float wy = clamp((yy - sill) / max(head - sill, 0.1), 0.0, 1.0);
      vec3 g = vG * (0.8 + 0.3 * hash2(cell + 3.0)) * (0.82 + 0.3 * wy) + uHorizon * 0.05 * (0.5 + smoothstep(0.0, 60.0, P.y));
      g *= 1.0 - 0.4 * smoothstep(0.85, 1.0, wy);
      float mull = mullP > 0.5 ? thin(gridD(u, bw * (mullP > 1.5 ? 1.0 : 0.5)), 0.035, au) : thin(abs(x), 0.025, au) * step(1.1, 2.0 * hw);
      if (mullP > 1.5) mull = max(mull, thin(abs(yy - head + 0.75), 0.03, ay));
      g = mix(g, frameC, mull);
      albedo = mix(albedo, g, win);
      albedo = mix(albedo, frameC, frm);
      winM = win * (1.0 - mull);
      float gw = mullP > 0.5 ? 1.0 : min(1.0, (2.0 * hw + 2.0 * fw) / bw) * (pat > 1.5 && pat < 2.5 ? 2.0 : 1.0);
      avgW = clamp(gw * (head - sill) / fh, 0.0, 1.0);
      avgC = mix(avgC, vG * 0.85 + frameC * 0.1 + uHorizon * 0.04, avgW);
    }
  }
  albedo = mix(avgC, albedo, fine);
  if (band > 0.5) {
    float bp = band * fh;
    float bd = inside(y - bp * floor(y / bp + 0.5), -0.3, 0.2, ay) * step(0.5, y) * step(y, nf * fh + 0.3);
    albedo = mix(albedo, frameC * (0.95 + 0.1 * vnoise(q)), bd);
  }
  if (capB > 0.5) albedo = mix(albedo, frameC * (0.95 + 0.08 * vnoise(q * 0.5)), inside(y, nf * fh, 1e5, ay));
  vec3 plc = darkB > 0.5 ? frameC * (0.92 + 0.1 * vnoise(q * 0.8)) : uConc * (0.88 + 0.16 * fbm3(q * 0.5));
  albedo = mix(albedo, plc, 1.0 - inside(y, 0.0, 1e6, ay));
  float lit = step(hash2b(cell * 1.37 + 11.0), vX.w);
  vec3 wcol = mix(vec3(1.0, 0.56, 0.26), vec3(1.0, 0.78, 0.5), hash2(cell + 7.0));
  vec2 ccl = floor(cell / vec2(4.0, 2.0));
  float fineC = smoothstep(1.6, 4.5, min(4.0 * bw / au, 2.0 * fh / ay));
  float farLit = mix(vX.w * 0.3, step(hash2b(ccl * 1.37 + 3.0), vX.w) * (0.35 + 0.45 * hash2(ccl + 5.0)), fineC) * avgW;
  emissive += wcol * mix(farLit, lit * winM * (0.34 + 0.42 * hash2(cell + 23.0)), fine) * uNight;
} else if (kind < 2.5) {
  // ---------------- curtain wall: mullions, floor transoms, spandrels, reflections, lit panes, own-colour glow
  float u = vK.y, L = vK.z, au = max(fwidth(u), 1e-4);
  float f0 = vW.x, fh = max(vW.y, 0.5), ms = max(vW.z, 0.3);
  float y = P.y - f0;
  float nb = max(1.0, floor(L / ms + 0.5)), bw = L / nb;
  float bi = floor(u / bw), fl = floor(y / fh), yy = y - fl * fh;
  float mw = max(vW.w, 0.02);
  float mull = max(thin(gridD(u, bw), mw, au), thin(min(u, L - u), 0.09, au));
  float tr = thin(gridD(y, fh), max(mw, 0.05), ay);
  float spH = vX.y;
  float spd = inside(yy, -0.05, spH, ay);
  vec2 cell = vec2(bi, fl) + floor(L * 7.3 + f0 * 3.1 + n.x * 13.0 + n.z * 29.0);
  vec3 g = vG * (0.74 + 0.3 * hash2(cell)) * (0.86 + 0.28 * clamp(yy / fh, 0.0, 1.0)) + uHorizon * 0.1 * (0.5 + 0.5 * smoothstep(0.0, 80.0, y));
  vec3 c = mix(g, base * (0.9 + 0.1 * hash2(cell + 4.0)), spd);
  c = mix(c, vC2, max(mull, tr));
  float fine = smoothstep(1.2, 3.5, min(bw / au, fh / ay));
  float sf = clamp(spH / fh, 0.0, 1.0);
  vec3 avg = mix(mix(vG * 0.9 + uHorizon * 0.1, base, sf), vC2, 0.1);
  albedo = mix(avg, c, fine);
  float open = (1.0 - max(mull, tr)) * (1.0 - spd);
  float lit = step(hash2b(cell + 5.0), vX.w);
  vec3 wcol = mix(vec3(1.0, 0.6, 0.3), vec3(1.0, 0.82, 0.55), hash2(cell + 7.0));
  emissive += wcol * mix(vX.w * 0.35 * (1.0 - sf), lit * open * (0.32 + 0.4 * hash2(cell + 9.0)), fine) * uNight;
  emissive += vG * vX.x * (0.6 + 0.4 * hash2(cell + 2.0)) * mix(1.0 - sf, open, fine) * uNight;
} else {
  // ---------------- roofs and decks
  float st = floor(vK.y + 0.5);
  vec2 xz = P.xz;
  float ax = max(max(fwidth(xz.x), fwidth(xz.y)), 1e-4);
  float ua = vK.z > 0.5 ? xz.y : xz.x, va = vK.z > 0.5 ? xz.x : xz.y;
  if (st < 0.5) {
    albedo = base * (0.88 + 0.2 * fbm3(xz * 0.15)) * (1.0 - 0.07 * thin(gridD(ua, 1.83), 0.03, ax));
  } else if (st < 1.5) {
    float fb = clamp(0.08 / ax - 0.2, 0.0, 1.0);
    albedo = base * mix(0.97, 0.88 + 0.18 * hash2(floor(xz / 0.6)), fb) * (1.0 - 0.18 * fb * max(thin(gridD(xz.x, 0.6), 0.012, ax), thin(gridD(xz.y, 0.6), 0.012, ax)));
  } else if (st < 2.5) {
    albedo = base * (0.86 + 0.24 * fbm3(xz * 0.45)) * (1.0 + 0.07 * (step(0.5, fract(ua / 3.0)) - 0.5));
  } else if (st < 3.5) {
    float w = vnoise(xz * 0.8 + vec2(uTime * 0.35, uTime * 0.21)) + 0.5 * vnoise(xz * 2.1 - vec2(uTime * 0.27, uTime * 0.4));
    albedo = base * (0.8 + 0.22 * w) + uHorizon * 0.1;
    emissive += base * (0.25 + 0.12 * w) * uNight;
  } else if (st < 4.5) {
    float c = ua / 0.16, r = floor(c);
    albedo = base * (0.84 + 0.28 * hash2(vec2(r, floor(va / 2.4 + hash2(vec2(r, 3.0)) * 7.0)))) * (1.0 - 0.3 * thin(gridD(c, 1.0) * 0.16, 0.008, ax));
  } else if (st < 5.5) {
    albedo = base * mix(0.96, 0.78 + 0.34 * hash2(floor(xz * 8.0)), clamp(0.03 / ax, 0.0, 1.0));
  } else if (st < 6.5) {
    float m = fbm3(xz * 0.35);
    albedo = mix(base * 0.62, base * 1.3, m) * (0.86 + 0.26 * hash2(floor(xz * 1.7)));
  } else if (st < 7.5) {
    albedo = base * (0.86 + 0.18 * fbm3(xz * 0.3));
    float lane = step(5.4, mod(va, 16.0)) * step(mod(va, 16.0), 10.6);
    albedo = mix(albedo, vec3(0.72, 0.72, 0.68), thin(gridD(ua, 2.7), 0.05, ax) * (1.0 - lane) * 0.85);
  } else {
    float c = ua / 0.12;
    albedo = base * (0.86 + 0.24 * hash2(vec2(floor(c), 5.0))) * (1.0 - 0.3 * thin(gridD(c, 1.0) * 0.12, 0.01, ax));
    float dl = 1.0 - smoothstep(0.07, 0.14, length(fract(xz / 2.4) - 0.5) * 2.4);
    emissive += vec3(1.0, 0.85, 0.6) * dl * 1.6 * uNight;
  }
}
`;

// Cut-out mesh: glyphs (atlas alpha test, own-colour glow: vK.y at night, vK.z always) and railing patterns
// (vW = bottom y, top y, spacing, bar half width).
const XFRAG_PARS = /* glsl */ `${COMMON}
varying vec2 vT;
uniform sampler2D uAtlas;
`;

const XFRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float ay = max(fwidth(P.y), 1e-4);
if (kind < 0.5) {
  if (texture(uAtlas, vT).r < 0.5) discard;
  emissive += vColor * (vK.y * uNight + vK.z);
} else {
  float u = vK.y, pat = floor(vK.w + 0.5), yb = vW.x, yt = vW.y, sp = max(vW.z, 0.05), hw = max(vW.w, 0.01);
  float au = max(fwidth(u), 1e-4);
  float m = max(inside(P.y, yt - 2.0 * hw, yt + 1.0, ay), inside(P.y, yb - 1.0, yb + 2.0 * hw, ay));
  if (pat > 0.5 && pat < 1.5) {
    float qy = (P.y - yb) / max(yt - yb, 0.1) * sp;
    m = max(m, max(thin(gridD(u + qy, 2.0 * sp), hw * 1.3, au), thin(gridD(u - qy, 2.0 * sp), hw * 1.3, au)));
    m = max(m, thin(gridD(u, sp), hw * 0.8, au));
  } else m = max(m, thin(gridD(u, sp), hw, au));
  if (m < 0.5) discard;
}
`;
