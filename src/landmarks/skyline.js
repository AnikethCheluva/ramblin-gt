// Midtown skyline icons (research/skyline.md, photos viewed there). Seen from campus at 1.0-1.9 km, so the
// silhouettes, crowns and colours are modelled and the window grids are painted in one facade shader.
// - One Atlantic Center: pink granite shaft, gothic arched crown with pinnacles, copper pyramid, gold lantern.
// - Promenade II: tan art-deco ziggurat crown with lit setback ledges and a steel spire.
// - 1180 Peachtree (King & Spalding): notched glass shaft whose bowed long faces rise past the roof as two blue-lit
//   glass sails on a white steel frame, a lit seam up each long face, the sign on the west face, a glass podium.
// - Google / 1105 West Peachtree: white X-braced exoskeleton over teal glass (no letters: the real "G" is a logo).
// - Four Seasons / GLG Grand: pink granite shaft between two wings, slate hip caps (OSM tower parts were never baked).
// - Tower Square (ex-AT&T Midtown Center): cream precast slab with notched corners, the nearest 200 m tower.
// - 1072 West Peachtree (2026): blue glass shaft on a beige office block over a blank stone parking base.
// - Federal Reserve Bank of Atlanta: white marble block, pier loggia and the old bank's free-standing columns.
// - The plainer Midtown, Connector and Atlantic Station towers are rows of blocks in towers() (plan: their OSM rings,
//   heights: Wikipedia's list of tallest buildings in Atlanta, looks: Wikimedia Commons photos of Oct-Nov 2025).
// This file also exports the geometry kit and facade material that skyline_downtown.js and fox_theatre.js use.

export const meta = {
  key: 'skyline',
  name: 'Midtown skyline',
  osmIds: [
    'w39450314',     // One Atlantic Center
    'w269637575',    // Promenade II
    'w885660351',    // 1180 Peachtree
    'w1427404721',   // 1105 West Peachtree office tower part (Google); the rest of the block stays procedural
    'w269843469',    // Four Seasons outline (+ its podium part); tower parts below are not baked yet
    'w1451185775', 'w1451185776', 'w1451185777', 'w1453256511',
    'w26800371',     // Tower Square
    'w1464967906', 'w1464967895', 'w1464967904', 'w1464967905',   // 1072 West Peachtree outline + parts
    'w28979077',     // Federal Reserve Bank of Atlanta outline (its parts go with it and are rebuilt here)
    // towers(): whole outlines
    'w1344630139',   // Norfolk Southern headquarters
    'w536719882',    // 1280 West
    'w1300600861', 'w1300604915', 'w791850319',   // 1020 Spring, Sora, Modera Midtown
    'w269542125',    // 171 17th Street
    'w886036475',    // 999 Peachtree
    'w30978402', 'w234939892',                    // One Georgia Center, Crowne Plaza
    'w996610148', 'w996610147',                   // Elevance, 712 West Peachtree
    // towers(): only the tower part, the podium stays procedural
    'w884897812', 'w1563682781',                  // The Atlantic, Twelve Midtown
    'w1562299300', 'w1562299301', 'w1562299302',  // 271 17th Street
    'w886024375', 'w1427593091', 'w1434982572',   // 1100 Peachtree, 1075 Peachtree
  ],
  keepNames: true,
  anchor: [1010, -1300],
  facts: [
    'One Atlantic Center, 250 m, copper pyramid (1987)',
    'Promenade II 211 m, 1180 Peachtree 200 m',
    'Google Atlanta at 1105 West Peachtree (2021)',
    'Tower Square, 206 m, 1 km east of Tech Green',
  ],
};

// Surface kinds painted by the facade shader.
// GRID / FINS / SAIL / GLOW are 1180 Peachtree's: white aluminium grid on the long faces, dense vertical fins on the
// end faces, the grid on the crown sails (no floors behind it), and its cool-blue crown and seam light.
// RIB: opaque ribbed panels, seed = metres between joints. STRIPE / LATTICE: the Fox Theatre's brick and onion dome.
// WIN: a window system from the table facade() fills, seed = row + random share. SIGN: letters of k.text(), seed = night
// light. SCREEN: an LED wall, seed = brightness.
export const K = { PLAIN: 0, STONE: 1, GLASS: 2, BAND: 3, GOOG: 4, ROOF: 5, LIT: 6, LED: 7, COPPER: 8, WARM: 9, ARCH: 10,
  GRID: 11, FINS: 12, SAIL: 13, GLOW: 14, RIB: 15, STRIPE: 16, LATTICE: 17, WIN: 18, SIGN: 19, SCREEN: 20 };

export const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
export function circle(cx, cz, r, n = 24) {
  const o = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push(cx + r * Math.cos(t), cz + r * Math.sin(t)); }
  return o;
}
// Signed-area orientation (AGENTS.md): outer rings positive. OSM rings copied by hand may come either way.
export function ccw(r) {
  let a = 0;
  const n = r.length / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; }
  if (a >= 0) return r;
  const o = [];
  for (let i = n - 1; i >= 0; i--) o.push(r[i * 2], r[i * 2 + 1]);
  return o;
}
export function centroid(r) {
  let x = 0, z = 0;
  for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; }
  return [x / (r.length / 2), z / (r.length / 2)];
}
export function scaleR(r, s, c = centroid(r)) {
  const o = [];
  for (let i = 0; i < r.length; i += 2) o.push(c[0] + (r[i] - c[0]) * s, c[1] + (r[i + 1] - c[1]) * s);
  return o;
}
// Local ring (x east, z south about 0) turned by compass heading h and moved to (cx, cz).
export function place(r, cx, cz, h) {
  const c = Math.cos(h), s = Math.sin(h), o = [];
  for (let i = 0; i < r.length; i += 2) o.push(cx + r[i] * c - r[i + 1] * s, cz + r[i] * s + r[i + 1] * c);
  return o;
}

// Window systems for K.WIN, one row each: bay and floor in metres, the window in it (ww x wh, sill above the floor; as wide
// as the bay = a band, as high as the floor = a strip), panes across and rows of panes, mullion width, colours of glass,
// spandrel (above and below the window) and frame; rib: pitch of grooves in the wall; mir: share of mirrored sky, 0 = no glass but panels;
// rows negative: round headed window; lit: share of rooms lit at night, negative = cool light from inside. Returns the row.
const ROWS = 160, WINDOWS = new Map(), winData = new Float32Array(ROWS * 5 * 4);
let winTex = null;
export function facade(look, o) {
  const key = JSON.stringify(o);
  let row = WINDOWS.get(key);
  if (row !== undefined) return row;
  WINDOWS.set(key, (row = WINDOWS.size));
  if (row >= ROWS) throw new Error('skyline: no free window row');
  const { bw, fh, ww = bw, wh = fh, sill = (fh - wh) / 2, panes = 1, rows = 1, mull = 0.06, glass, sp = glass, fr = '#8A8D90', rib = 0, mir = 0.15, lit = 0.3 } = o;
  const c = (hex) => { const v = look.linV(hex); return [v.x, v.y, v.z]; };
  winData.set([bw, fh, ww, wh, ...c(glass), sill, ...c(sp), panes, ...c(fr), rib, mull, mir, lit, rows], row * 20);
  if (winTex) winTex.needsUpdate = true;
  return row;
}

// One sheet of capitals, figures and a few marks for every sign on a building (K.SIGN). Plain sans, no logo lettering.
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.", GW = 64, GH = 102, PX = 80, CAP = 0.715;
let glyphTex = null;
const advance = new Float32Array(GLYPHS.length);
function glyphs(THREE) {
  if (glyphTex) return glyphTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `bold ${PX}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  g.filter = 'blur(1.2px)';   // a soft edge makes round letters round when the shader cuts them out
  [...GLYPHS].forEach((ch, i) => {
    advance[i] = Math.min(g.measureText(ch).width, GW - 2) / PX;
    g.fillText(ch, (i % 8) * GW + GW / 2, Math.floor(i / 8) * GH + 80, GW - 6);
  });
  glyphTex = new THREE.CanvasTexture(cv);
  glyphTex.colorSpace = THREE.NoColorSpace; glyphTex.format = THREE.RedFormat; glyphTex.anisotropy = 8;
  return glyphTex;
}

// Geometry kit: one merged buffer, colours as sRGB (linearised in the shader), aW = (u, v, kind, seed),
// u = metres along the surface, v = metres above the building's pad.
export function kit(ctx) {
  const { THREE } = ctx;
  const P = [], N = [], C = [], A = [], I = [];
  let nv = 0, col = [1, 1, 1], kind = 0, seed = 0, pad = 0;
  const style = (k, hex, s = 0) => { kind = k; seed = s; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255); };
  const vx = (p, n, u, v) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(...col); A.push(u, v, kind, seed); return nv++; };
  // quad p0..p3 (around), facing n; uv per corner
  function quad(p, n, uv) {
    const b = nv;
    for (let i = 0; i < 4; i++) vx(p[i], n, uv[i][0], uv[i][1]);
    const ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], az = p[1][2] - p[0][2];
    const bx = p[2][0] - p[0][0], by = p[2][1] - p[0][1], bz = p[2][2] - p[0][2];
    const d = (ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2];
    if (d >= 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  // side faces between ring ra at y0 and ring rb at y1 (same vertex count); a pyramid is rb shrunk to a point
  function loft(ra, y0, rb, y1, u0 = 0) {
    const n = ra.length / 2;
    let u = u0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = [ra[i * 2], y0, ra[i * 2 + 1]], b = [ra[j * 2], y0, ra[j * 2 + 1]];
      const c = [rb[j * 2], y1, rb[j * 2 + 1]], d = [rb[i * 2], y1, rb[i * 2 + 1]];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (len < 0.01) continue;
      // outward normal: (c - a) x (b - a), falling back to the plan normal
      const ex = c[0] - a[0], ey = c[1] - a[1], ez = c[2] - a[2], fx = b[0] - a[0], fz = b[2] - a[2];
      let nx = ey * fz, ny = ez * fx - ex * fz, nz = -ey * fx;
      const l = Math.hypot(nx, ny, nz);
      if (l < 1e-6) { nx = fz / len; ny = 0; nz = -fx / len; } else { nx /= l; ny /= l; nz /= l; }
      quad([a, b, c, d], [nx, ny, nz], [[u, y0 - pad], [u + len, y0 - pad], [u + len, y1 - pad], [u, y1 - pad]]);
      u += len;
    }
    return u;
  }
  const walls = (r, y0, y1) => loft(r, y0, r, y1);
  function cap(r, y, up = true, holes = []) {
    const v2 = (q) => { const o = []; for (let i = 0; i < q.length; i += 2) o.push(new THREE.Vector2(q[i], q[i + 1])); return o; };
    const pts = v2(r), hs = holes.map(v2);
    const b = nv, n = [0, up ? 1 : -1, 0];
    for (const p of pts.concat(...hs)) vx([p.x, y, p.y], n, p.x, p.y);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, hs)) {
      const [i0, i1, i2] = [b + t[0], b + t[1], b + t[2]];
      const ux = P[i1 * 3] - P[i0 * 3], uz = P[i1 * 3 + 2] - P[i0 * 3 + 2], wx = P[i2 * 3] - P[i0 * 3], wz = P[i2 * 3 + 2] - P[i0 * 3 + 2];
      if ((uz * wx - ux * wz > 0) === up) I.push(i0, i1, i2); else I.push(i0, i2, i1);
    }
  }
  const box = (r, y0, y1) => { walls(r, y0, y1); cap(r, y1); };
  const pyramid = (r, y0, y1) => loft(r, y0, scaleR(r, 0), y1);
  // text on an upright (or lying: up) plane: middle of the line (x, y, z), reading direction t = [tx, tz], capitals h high
  function text(str, x, y, z, t, h, o = {}) {
    glyphs(THREE);
    const ids = [...str].map((ch) => GLYPHS.indexOf(ch)), s = h / CAP, gap = (o.gap ?? 0.04) * s;
    const L = ids.reduce((a, i) => a + (i < 0 ? 0.3 : advance[i]) * s + gap, -gap), up = o.up || [0, 1, 0], n = o.n || [-t[1], 0, t[0]];
    const w = GW / PX * s, top = 80 / PX * s - h / 2, low = top - GH / PX * s;
    let a = -L / 2;
    for (const i of ids) {
      const adv = (i < 0 ? 0.3 : advance[i]) * s;
      if (i >= 0) {
        const c = a + adv / 2, u = (i % 8) / 8, v = 1 - Math.floor(i / 8) * GH / 512, p = (d, e) => [x + t[0] * d + up[0] * e, y + up[1] * e, z + t[1] * d + up[2] * e];
        quad([p(c - w / 2, low), p(c + w / 2, low), p(c + w / 2, top), p(c - w / 2, top)], n, [[u, v - GH / 512], [u + 0.125, v - GH / 512], [u + 0.125, v], [u, v]]);
      }
      a += adv + gap;
    }
    return L;
  }
  // square tube a -> b (no end caps), width w
  function beam(a, b, w, u0 = 0) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
    d[0] /= L; d[1] /= L; d[2] /= L;
    const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const nrm = (p) => { const l = Math.hypot(...p); return [p[0] / l, p[1] / l, p[2] / l]; };
    const e1 = nrm(cr(d, up)), e2 = nrm(cr(d, e1)), h = w / 2;
    const o = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => [h * (s * e1[0] + t * e2[0]), h * (s * e1[1] + t * e2[1]), h * (s * e1[2] + t * e2[2])]);
    for (let m = 0; m < 4; m++) {
      const p = o[m], q = o[(m + 1) % 4], n = nrm([p[0] + q[0], p[1] + q[1], p[2] + q[2]]);
      const P0 = [a[0] + p[0], a[1] + p[1], a[2] + p[2]], P1 = [a[0] + q[0], a[1] + q[1], a[2] + q[2]];
      const P2 = [b[0] + q[0], b[1] + q[1], b[2] + q[2]], P3 = [b[0] + p[0], b[1] + p[1], b[2] + p[2]];
      quad([P0, P1, P2, P3], n, [[u0, P0[1] - pad], [u0 + w, P1[1] - pad], [u0 + L, P2[1] - pad], [u0 + L, P3[1] - pad]]);
    }
  }
  // seat a building on its own ground: pad = median terrain under the ring, returns a base below the lowest point
  function seat(r) { const s = ctx.terrain.ringStats(new Float32Array(r)); pad = s.median; return s.min - 2.5; }
  const Y = (h) => pad + h;
  function mesh(name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 4));
    g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    P.length = N.length = C.length = A.length = I.length = nv = 0;   // copied: the landmark's other functions keep this kit alive
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, facadeMaterial(ctx));
    m.name = name;
    m.matrixAutoUpdate = false;
    return m;
  }
  const ring = (id) => { const b = ctx.world.byId && ctx.world.byId.get(id); return b ? Array.from(b.ring) : null; };
  // edge i of a ring: start, unit direction (tx, tz) and length; its outward normal is (tz, -tx)
  function edge(r, i) {
    const n = r.length / 2, j = (i + 1) % n, dx = r[j * 2] - r[i * 2], dz = r[j * 2 + 1] - r[i * 2 + 1], L = Math.hypot(dx, dz) || 1;
    return { x: r[i * 2], z: r[i * 2 + 1], tx: dx / L, tz: dz / L, L };
  }
  // index of the ring's longest edge that faces (nx, nz)
  function side(r, nx, nz) {
    let best = 0, bl = 0;
    for (let i = 0; i < r.length / 2; i++) { const e = edge(r, i); if (e.L > bl && e.tz * nx - e.tx * nz > 0.8) { best = i; bl = e.L; } }
    return best;
  }
  // upright strip on edge i, from a to b metres along it, o metres proud of the wall
  function panel(r, i, a, b, y0, y1, o = 0.2) {
    const e = edge(r, i), p = (s, y) => [e.x + e.tx * s + e.tz * o, y, e.z + e.tz * s - e.tx * o];
    quad([p(a, y0), p(b, y0), p(b, y1), p(a, y1)], [e.tz, 0, -e.tx], [[0, y0 - pad], [b - a, y0 - pad], [b - a, y1 - pad], [0, y1 - pad]]);
  }
  // fn(x, z, edge) about every s metres round a ring, each corner once
  function along(r, s, fn) {
    for (let i = 0; i < r.length / 2; i++) { const e = edge(r, i), n = Math.max(1, Math.round(e.L / s)); for (let k = 0; k < n; k++) fn(e.x + e.tx * e.L * k / n, e.z + e.tz * e.L * k / n, e); }
  }
  // flat strips on every wall: vertical ones about every s metres, or bands h tall every s metres up
  function ribs(r, s, w, y0, y1) {
    for (let i = 0; i < r.length / 2; i++) { const L = edge(r, i).L, n = Math.round(L / s); for (let k = 0; k <= n && L > 2; k++) { const a = (L - w) * k / Math.max(n, 1); panel(r, i, a, a + w, y0, y1); } }
  }
  function bands(r, s, h, y0, y1, o) { for (let y = y0; y + h <= y1 + 0.01; y += s) for (let i = 0; i < r.length / 2; i++) panel(r, i, 0, edge(r, i).L, y, y + h, o); }
  // ring r with a slot cut d deep into edge i, from a to b metres along it
  function notch(r, i, a, b, d) {
    const e = edge(r, i), p = (s, o) => [e.x + e.tx * s - e.tz * o, e.z + e.tz * s + e.tx * o];
    return [...r.slice(0, i * 2 + 2), ...p(a, 0), ...p(a, d), ...p(b, d), ...p(b, 0), ...r.slice(i * 2 + 2)];
  }
  // A building as data: rows of [ring or OSM id, y0, y1, kind, colour, seed, roof colour], heights in metres above the
  // outline's pad (y0 null: down into the ground). Every block gets a roof and a collider. False without the outline.
  function blocks(key, id, rows) {
    const o = ring(id), base = o && seat(o);
    if (o) rows.forEach(([q, y0, y1, kind, hex, sd = (y1 * 0.37) % 1, roof = '#8F8E88'], i) => {
      const r = typeof q === 'string' ? ring(q) : q, a = y0 === null ? base : Y(y0);
      if (!r) return;
      // punched and ribbon windows never reach the sidewalk: those towers get a glazed ground floor
      const g = y0 === null && y1 > 9 && (kind === K.STONE || kind === K.BAND) ? Y(3.9) : a;
      if (g > a) { style(K.WARM, '#3A4248', sd); walls(r, a, g); }
      style(kind, hex, sd); walls(r, g, Y(y1));
      style(K.ROOF, roof); cap(r, Y(y1));
      ctx.collide.addPolygon(new Float32Array(r), { top: Y(y1), bottom: a, id: `${key}:${id}-${i}` });
    });
    return !!o;
  }
  const collide = (key) => (r, top, bottom, id) => ctx.collide.addPolygon(new Float32Array(r), { top, bottom, id: `${key}:${id}` });
  return { style, quad, loft, walls, cap, box, pyramid, beam, seat, Y, mesh, collide, ring, edge, side, panel, along, ribs, bands, notch, blocks, text, get pad() { return pad; }, get count() { return I.length; } };
}

// ------------------------------------------------------------------ the shared facade material
let MAT = null;
export function facadeMaterial(ctx) {
  if (MAT) return MAT;
  winTex = new ctx.THREE.DataTexture(winData, 5, ROWS, ctx.THREE.RGBAFormat, ctx.THREE.FloatType);
  winTex.needsUpdate = true;
  MAT = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aW; varying vec4 vW;',
    vertexMain: 'vW = aW; vColor = pow(vColor, vec3(2.2));',
    fragmentPars: /* glsl */ `
varying vec4 vW;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
vec3 sky(float v) { return mix(uHorizon, uSkyMid, clamp(v / 220.0, 0.0, 1.0)); }
uniform highp sampler2D uWin;
uniform sampler2D uGlyph;`,
    uniforms: { uWin: { value: winTex }, uGlyph: { value: glyphs(ctx.THREE) } },
    fragmentMain: /* glsl */ `
float u = vW.x, v = vW.y, seed = vW.w;
int k = int(vW.z + 0.5);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
float winM = 0.0, avgW = 0.0, litShare = 0.4, glow = 1.0;
vec2 cell = vec2(0.0);
vec3 wallC = vColor;
if (k == 1) {
  // ---- stone / precast piers with dark windows (granite towers)
  float bw = 3.0, fh = 3.9;
  float fx = fract(u / bw) * bw, fy = fract(v / fh) * fh;
  cell = vec2(floor(u / bw) + floor(seed * 211.0), floor(v / fh));
  vec3 glass = vec3(0.03, 0.036, 0.046) * (0.8 + 0.5 * hash2(cell)) + sky(v) * 0.09;
  float win = inside(fx, 0.8, bw - 0.8, au) * inside(fy, 1.1, fh - 0.45, av);
  vec3 stone = wallC * (0.92 + 0.1 * vnoise(vec2(u * 0.2, v * 0.1) + seed * 40.0));
  float fine = smoothstep(1.2, 3.5, min(bw / au, fh / av));
  avgW = 0.37;
  albedo = mix(mix(stone, glass, avgW * 0.85), mix(stone, glass, win), fine);
  winM = win;
} else if (k == 2 || k == 9) {
  // ---- curtain wall: reflective glass, mullions every 1.5 m, floor lines; WARM = dense lit band (restaurants)
  float fh = 3.7, bw = 1.5, fy = fract(v / fh) * fh;
  cell = vec2(floor(u / 4.5) + floor(seed * 97.0), floor(v / fh));
  float refl = 0.75 + 0.4 * vnoise(vec2(u * 0.06 + seed * 30.0, v * 0.012));
  vec3 glass = wallC * refl + sky(v) * 0.06;
  float mull = thin(abs(fract(u / bw + 0.5) - 0.5) * bw, 0.05, au);
  float fl = thin(abs(fy - 0.15), 0.14, av);
  float fine = smoothstep(1.0, 3.5, bw / au);
  albedo = mix(mix(glass, vec3(0.45, 0.48, 0.5), 0.1), mix(glass, vec3(0.45, 0.48, 0.5), max(mull * 0.6, fl * 0.55)), fine);
  winM = inside(fy, 0.4, fh - 0.3, av) * (1.0 - mull);
  avgW = 0.8; litShare = k == 9 ? 0.9 : 0.35; glow = k == 9 ? 1.6 : 0.8;
} else if (k == 3) {
  // ---- precast with continuous ribbon windows and balcony rails
  float fh = 3.0, fy = fract(v / fh) * fh;
  cell = vec2(floor(u / 3.6) + floor(seed * 131.0), floor(v / fh));
  float win = inside(fy, 0.9, 2.45, av);
  float mull = thin(abs(fract(u / 1.8 + 0.5) - 0.5) * 1.8, 0.1, au);
  vec3 glass = vec3(0.03, 0.035, 0.045) + sky(v) * 0.08;
  float fine = smoothstep(1.2, 3.5, fh / av);
  avgW = 0.45;
  albedo = mix(mix(wallC, glass, avgW * 0.8), mix(wallC, glass, win * (1.0 - mull)), fine);
  winM = win * (1.0 - mull);
} else if (k == 4) {
  // ---- Google exoskeleton plane (1 m outside the glass): 3 bays per face, rings every 24.5 m, X braces in the
  //      outer bays. Up close the gaps are cut out; far away the plane is the average of frame and glass.
  float W = seed, bw = W / 3.0, hh = 24.5, y = v - 9.0;
  float bi = floor(u / bw), fx = u - bi * bw, fy = y - floor(y / hh) * hh;
  float colm = thin(min(fx, bw - fx), 0.65, au);
  float ring = thin(min(fy, hh - fy), 0.55, av) * step(0.0, y);
  float L = sqrt(bw * bw + hh * hh);
  float d1 = abs(fx * hh - fy * bw) / L, d2 = abs(fx * hh - (hh - fy) * bw) / L;
  float xb = (abs(bi - 1.0) > 0.5 && y > 0.0) ? thin(min(d1, d2), 0.45, max(au, av)) : 0.0;
  float fr = max(max(colm, ring), xb);
  float fine = 1.0 - smoothstep(350.0, 600.0, distance(vWorld, uCamPos));   // by distance: fwidth blows up edge-on
  if (fr < 0.5 && fine > 0.5) discard;
  vec3 glassC = vec3(0.05, 0.12, 0.12) + sky(v) * 0.05;
  albedo = mix(mix(glassC, wallC, 0.28), wallC, fine);
  cell = vec2(floor(u / 3.0), floor(v / 4.0));
  avgW = 0.6 * (1.0 - fine); winM = 0.0; litShare = 0.45;
} else if (k == 5) {
  albedo = wallC * (0.88 + 0.18 * fbm3(vWorld.xz * 0.15 + seed * 40.0));
} else if (k == 6) {
  // ---- floodlit crown / lamp: seed = night intensity, 10 + intensity: gold light
  albedo = wallC * (0.93 + 0.1 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.2));
  emissive += (seed > 5.0 ? vec3(1.0, 0.6, 0.2) * (seed - 10.0) : wallC * seed) * uNight;
} else if (k == 7) {
  // ---- SkyView LEDs: white by day, slowly cycling colours along the rim at night
  albedo = wallC;
  vec3 c = 0.55 + 0.45 * cos(6.2832 * (uTime * 0.025 + u * 0.006 + vec3(0.0, 0.33, 0.67)));
  emissive += mix(c, vec3(0.55, 0.75, 1.0), 0.35) * 1.1 * uNight;
} else if (k == 8) {
  // ---- copper roof: standing seams, floodlit from below at night
  float seam = smoothstep(0.3, 0.9, abs(fract(u / 1.2) - 0.5) * 2.0) * min(1.0, 0.06 / au);
  albedo = wallC * (0.85 + 0.2 * seam + 0.1 * vnoise(vec2(u * 0.1, v * 0.2)));
  emissive += vec3(0.85, 0.75, 0.5) * wallC * 2.2 * smoothstep(seed + 32.0, seed, v) * uNight;
} else if (k == 10) {
  // ---- gothic crown: tall pointed arches between piers; seed = base height above pad; floodlit at night
  float bw = 4.4, fx = fract(u / bw) * bw, y = v - seed;
  float top = 27.0 - 1.4 * abs(fx - bw * 0.5);
  float win = inside(fx, 1.1, bw - 1.1, au) * inside(y, 3.0, top, av);
  vec3 glass = vec3(0.035, 0.04, 0.05) + sky(v) * 0.1;
  float fine = smoothstep(1.2, 3.5, bw / au);
  albedo = mix(mix(wallC, glass, 0.38), mix(wallC, glass, win), fine);
  emissive += wallC * 0.3 * uNight;
} else if (k >= 11 && k <= 13) {
  // ---- 1180 Peachtree curtain wall: blue-silver glass in white aluminium. GRID / SAIL: a mullion every 1.5 m and a
  //      wide white floor band every 4.1 m; FINS: a deep vertical fin every 0.75 m (the west sign bay's pinstripes).
  //      SAIL has no floors behind it: no windows, a faint blue backlight from the crown lamps at night.
  float fh = 4.1, bw = k == 12 ? 0.75 : 1.5, fy = fract(v / fh) * fh;
  cell = vec2(floor(u / 3.0) + floor(seed * 97.0), floor(v / fh));
  float refl = 0.82 + 0.3 * vnoise(vec2(u * 0.05 + seed * 30.0, v * 0.012));
  vec3 glass = wallC * refl + sky(v) * 0.07;
  vec3 alu = vec3(0.78, 0.81, 0.83);
  float mull = thin(abs(fract(u / bw + 0.5) - 0.5) * bw, k == 12 ? 0.11 : 0.1, au);
  float band = thin(abs(fy - 0.25), k == 12 ? 0.07 : 0.24, av);
  float avgF = k == 12 ? 0.3 : 0.2;
  float fine = smoothstep(1.0, 3.5, min(bw / au, 1.4 / av));
  albedo = mix(mix(glass, alu, avgF), mix(glass, alu, max(mull, band)), fine);
  winM = inside(fy, 0.5, fh - 0.15, av) * (1.0 - mull);
  avgW = k == 13 ? 0.0 : 0.75; litShare = 0.35; glow = 0.8;
  // sail glass lit from inside by the crown lamps: brighter toward the tips, the grid catching the light
  if (k == 13) emissive += vec3(0.28, 0.62, 1.0) * (0.35 + 0.35 * smoothstep(175.0, 200.0, v) + 0.6 * max(mull, band) * fine) * uNight;
} else if (k == 14) {
  // ---- 1180 Peachtree crown and seam light: cool blue at night, seed = intensity
  albedo = wallC * (0.95 + 0.08 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.2));
  emissive += vec3(0.22, 0.6, 1.0) * seed * uNight;
} else if (k == 15) {
  // ---- ribbed metal or concrete panels, a joint every seed metres
  albedo = wallC * (0.93 + 0.1 * vnoise(vec2(u * 0.3, v * 0.06)));
  albedo *= 1.0 - 0.4 * thin(abs(fract(u / seed + 0.5) - 0.5) * seed, min(0.1, seed * 0.14), au);
} else if (k == 16) {
  // ---- cream and tan brick in metre-high stripes
  float st = clamp((0.5 - abs(fract(v * 0.5) * 2.0 - 1.0)) / av + 0.5, 0.0, 1.0);
  albedo = wallC * mix(vec3(0.7, 0.63, 0.53), vec3(1.0), st) * (0.94 + 0.1 * vnoise(vec2(u * 0.4, v * 0.4)));
} else if (k == 17) {
  // ---- tiled dome: a brown diamond lattice on white, pale blue hearts; (u, v) count diamonds, seed = night intensity
  float d = 0.5 - max(abs(fract(u + v) - 0.5), abs(fract(u - v) - 0.5)), aa = max(au, av);
  vec3 tile = mix(vec3(0.69, 0.76, 0.73), vec3(0.33, 0.54, 0.55), smoothstep(0.2 - aa, 0.2 + aa, d));
  albedo = mix(wallC, tile, smoothstep(0.1 - aa, 0.1 + aa, d));
  emissive += albedo * seed * uNight;
} else if (k == 18) {
  // ---- a row of the window table
  int row = int(seed);
  vec4 a = texelFetch(uWin, ivec2(0, row), 0), b = texelFetch(uWin, ivec2(1, row), 0), c = texelFetch(uWin, ivec2(2, row), 0);
  vec4 d = texelFetch(uWin, ivec2(3, row), 0), e = texelFetch(uWin, ivec2(4, row), 0);
  float fx = fract(u / a.x) * a.x, fy = fract(v / a.y) * a.y, x0 = (a.x - a.z) * 0.5;
  cell = vec2(floor(u / a.x), floor(v / a.y)) + floor(fract(seed) * 211.0);
  float fineX = smoothstep(1.2, 3.5, a.x / au), fineY = smoothstep(1.2, 3.5, a.y / av);
  float col = a.z > a.x - 0.01 ? 1.0 : mix(a.z / a.x, inside(fx, x0, x0 + a.z, au), fineX);
  float bar = a.w > a.y - 0.01 ? 1.0 : mix(a.w / a.y, inside(fy, b.w, b.w + a.w, av), fineY);
  if (e.w < 0.0) {   // round headed
    e.w = -e.w;
    float rr = min(a.z * 0.5, a.w), cy = b.w + a.w - rr;
    bar *= mix(1.0, clamp((rr - length(vec2(fx - a.x * 0.5, max(fy - cy, 0.0)))) / au + 0.5, 0.0, 1.0), min(fineX, fineY));
  }
  // glass: dark room, blinds half down in some, the sky in the rest
  float pw = a.z / c.w, ph = a.w / e.w, px = (fx - x0) / pw, py = (fy - b.w) / ph, h1 = hash2(cell + 3.0);
  vec3 V = normalize(vWorld - uCamPos);
  vec3 R = reflect(V, normalize(n + (hash2(cell + floor(vec2(px, py)) * 0.37) - 0.5) * 0.025 * fineX));
  float az = atan(R.x, R.z), city = smoothstep(-0.16, 0.1, R.y - 0.13 * step(0.45, vnoise(vec2(floor(az * 24.0) * 7.1, 1.0))) * vnoise(vec2(floor(az * 24.0), 0.5)));
  vec3 air = mix(b.rgb * 0.45, mix(uHorizon, uSkyMid, clamp(R.y * 1.6, 0.0, 1.0)) * (0.8 + 0.35 * fbm3(R.xz / (abs(R.y) + 0.35) * 0.7)), city);
  float clear = step(0.001, e.y), fres = e.y + clear * (1.0 - e.y) * 0.5 * pow(1.0 - min(abs(dot(V, n)), 1.0), 4.0);
  vec3 g = b.rgb * mix(1.0, 1.0 + (h1 - 0.5) * mix(0.1, 0.5, clear), fineX);
  g = mix(g, vec3(0.42, 0.4, 0.36), clear * fineX * step(e.y, 0.3) * 0.6 * step(hash2(cell + 17.0), 0.3) * smoothstep(0.0, 0.03, fy - b.w - a.w * (0.25 + 0.6 * h1)));
  g = mix(g, air, fres);
  g *= 1.0 - 0.45 * fineY * (a.w < a.y - 0.01 ? smoothstep(0.35, 0.05, b.w + a.w - fy) : 0.0);   // shade under the head
  float mu = max(thin(abs(fract(px + 0.5) - 0.5) * pw, e.x, au), thin(abs(fract(py + 0.5) - 0.5) * ph, e.x, av));
  g = mix(g, d.rgb, mu * mix(0.35, 1.0, smoothstep(0.8, 3.0, min(pw / au, ph / av))));
  vec3 w2 = wallC * (0.93 + 0.1 * vnoise(vec2(u * 0.2, v * 0.1) + fract(seed) * 40.0));
  if (d.w > 0.0) w2 *= 1.0 - 0.38 * thin(abs(fract(u / d.w + 0.5) - 0.5) * d.w, min(0.1, d.w * 0.16), au);
  w2 *= 1.0 - 0.3 * fineY * col * thin(abs(fy - b.w + 0.05), 0.05, av) * step(0.1, b.w);   // the sill's shadow
  albedo = mix(w2, mix(c.rgb, g, bar), col);
  if (c.r == b.r && c.g == b.g && bar < 1.0) albedo = mix(w2, g, bar * col);   // no spandrel of its own: wall
  winM = col * bar * (1.0 - mu);
  litShare = abs(e.z); glow = 0.9;
  avgW = 0.0;
  float on = step(hash2b(cell * 1.37 + 11.0), litShare), far2 = min(fineX, fineY);
  vec3 wl = e.z < 0.0 ? vec3(0.62, 0.78, 1.0) * 0.9 : mix(vec3(1.0, 0.6, 0.3), vec3(1.0, 0.82, 0.58), hash2(cell + 7.0)) * (0.35 + 0.45 * hash2(cell + 23.0));
  emissive += wl * mix(litShare * 0.6 * col * bar, on * winM, far2) * uNight;
} else if (k == 19) {
  // ---- letters
  float ink = texture(uGlyph, vec2(u, v)).r;
  if (ink < 0.5 - 0.22 * smoothstep(0.004, 0.02, au)) discard;
  albedo = wallC;
  emissive += wallC * seed * uNight;
} else if (k == 20) {
  // ---- LED wall: bright by day too
  albedo = wallC * 0.4;
  emissive += wallC * seed * (0.45 + 0.55 * uNight) * (0.9 + 0.1 * step(0.2, fract(v / 0.5)));
} else {
  albedo = wallC * (0.93 + 0.12 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.2));
}
// night: a share of windows lit warm; far away a dim average
if (avgW > 0.0) {
  float lit = step(hash2b(cell * 1.37 + 11.0), litShare);
  float hw = hash2(cell + 7.0);
  vec3 wc = mix(vec3(1.0, 0.55, 0.24), vec3(1.0, 0.76, 0.47), hw) * (0.4 + 0.4 * hash2(cell + 23.0));
  float fineN = smoothstep(1.2, 3.5, min(3.0 / au, 3.2 / av));
  emissive += wc * glow * mix(litShare * 0.45 * avgW, lit * winM, fineN) * uNight;
}`,
  });
  return MAT;
}

// ------------------------------------------------------------------ Midtown
export async function build(ctx) {
  const { THREE } = ctx;
  const k = kit(ctx), { style, walls, cap, box, pyramid, loft, beam, seat, Y, ring } = k;
  const poly = k.collide('skyline');

  // ============================================================ One Atlantic Center (250 m to the finial)
  {
    const r = ring('w39450314');
    if (r) {
      const yb = seat(r), cx = 921.8, cz = -1373.3;
      style(K.STONE, '#C9A497', 0.11); walls(r, yb, Y(175));
      style(K.ARCH, '#C9A497', 175); walls(r, Y(175), Y(207));
      style(K.STONE, '#BE9789', 0.12); walls(r, Y(207), Y(210));
      style(K.ROOF, '#8E8A84'); cap(r, Y(209.6));
      // pinnacles on the chamfered corners and the face centres
      style(K.STONE, '#D1AD9F', 0.4);
      for (const [x, z, s] of [[943.4, -1394.7, 3], [943.2, -1352.1, 3], [900.2, -1352, 3], [900.3, -1394.8, 3],
        [921.8, -1398, 2.2], [946.8, -1373.3, 2.2], [921.8, -1348.6, 2.2], [896.8, -1373.3, 2.2]]) {
        const q = rect(x - s / 2, x + s / 2, z - s / 2, z + s / 2);
        walls(q, Y(209), Y(214)); pyramid(q, Y(214), Y(220));
      }
      // copper pyramid, gold lantern and spike
      const sq = (h) => rect(cx - h, cx + h, cz - h, cz + h);
      style(K.COPPER, '#4F8C84', 207); loft(sq(19), Y(209.6), sq(2.6), Y(237.5));
      style(K.LIT, '#D6AE3A', 1.2); box(sq(2.2), Y(237.5), Y(242)); pyramid(sq(1.6), Y(242), Y(250));
      poly(r, Y(210), yb, 'one-atlantic');
    }
  }

  // ============================================================ Promenade II (211 m with the spire)
  {
    const r = ring('w269637575');
    if (r) {
      const yb = seat(r), cx = 1128, cz = -1460.5, H = -45.5 * Math.PI / 180;
      style(K.STONE, '#CBBBA1', 0.27); walls(r, yb, Y(150));
      style(K.ROOF, '#C9BEA9'); cap(r, Y(150));
      // wide dark grey-violet glass central bays between the tan piers
      style(K.GLASS, '#5A5F6E', 0.3);
      for (let j = 0; j < r.length; j += 2) {
        const ax = r[j], az = r[j + 1], bx = r[(j + 2) % r.length], bz = r[(j + 3) % r.length], L = Math.hypot(bx - ax, bz - az);
        if (L < 25) continue;
        const nx = (bz - az) / L, nz = -(bx - ax) / L, p = (t, yy) => [ax + (bx - ax) * t + nx * 0.2, yy, az + (bz - az) * t + nz * 0.2];
        k.quad([p(0.3, yb + 6), p(0.7, yb + 6), p(0.7, Y(149)), p(0.3, Y(149))], [nx, 0, nz], [[0, yb + 6 - k.pad], [L * 0.4, yb + 6 - k.pad], [L * 0.4, 149], [0, 149]]);
      }
      // ziggurat: tiers stepping in on both axes (width across, length along the 135 deg axis)
      let y = Y(150);
      for (const [w, l, h] of [[34, 48, 156], [30, 42, 162], [26, 36, 168], [21, 30, 174], [16, 24, 180], [12, 18, 185], [8, 12, 190]]) {
        const t = place(rect(-w / 2, w / 2, -l / 2, l / 2), cx, cz, H);
        style(K.STONE, '#CBBBA1', 0.27); walls(t, y, Y(h - 0.8));
        style(K.LIT, '#E6DAC3', 0.55); walls(t, Y(h - 0.8), Y(h));   // light trim cap, lit at night
        style(K.ROOF, '#D2C6B0'); cap(t, Y(h));
        y = Y(h);
      }
      style(K.LIT, '#E6DAC3', 0.9); box(place(rect(-2.5, 2.5, -2.5, 2.5), cx, cz, H), y, Y(196));
      style(K.PLAIN, '#C8CCD0'); pyramid(place(rect(-1.4, 1.4, -1.4, 1.4), cx, cz, H), Y(196), Y(210.6));
      poly(r, Y(150), yb, 'promenade-ii');
    }
  }

  // ============================================================ 1180 Peachtree / King & Spalding (Symphony Tower)
  let sign1180 = null;
  {
    const r = ring('w885660351');
    if (r) sign1180 = symphony(ctx, k, r, poly);
  }

  // ============================================================ Google: 1105 West Peachtree office tower
  {
    const r = ring('w1427404721');
    if (r) {
      const yb = seat(r);
      style(K.GLASS, '#3F6A6A', 0.83); walls(r, yb, Y(129));
      style(K.ROOF, '#9A9C98'); cap(r, Y(129));
      poly(r, Y(129), yb, 'google');
      // exoskeleton planes on the bbox, 0.8 m out
      const x0 = 892.5, x1 = 945.5, z0 = -1164.7, z1 = -1109.0, c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      for (let i = 0; i < 4; i++) {
        const a = c[i], b = c[(i + 1) % 4], w = Math.hypot(b[0] - a[0], b[1] - a[1]);
        style(K.GOOG, '#D9DCDC', w);
        k.quad([[a[0], yb, a[1]], [b[0], yb, b[1]], [b[0], Y(133), b[1]], [a[0], Y(133), a[1]]],
          [(b[1] - a[1]) / w, 0, -(b[0] - a[0]) / w], [[0, yb - k.pad], [w, yb - k.pad], [w, 133], [0, 133]]);
        // the frame posts poke above the roof
        style(K.PLAIN, '#DADDDD');
        for (const t of [0, 1 / 3, 2 / 3]) {
          const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
          beam([x, Y(127), z], [x, Y(135.5), z], 1.5);
        }
      }
      // the frame's top ring beam behind the posts, seen against the sky
      style(K.PLAIN, '#DADDDD');
      for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; beam([a[0], Y(132.4), a[1]], [b[0], Y(132.4), b[1]], 1.3); }
    }
  }

  // ============================================================ Four Seasons / GLG Grand (186 m)
  {
    const r = ring('w269843469');
    if (r) {
      const yb = seat(r);
      style(K.STONE, '#C7A090', 0.52); box(r, yb, Y(16.8));
      const shaft = rect(1099, 1117, -1299, -1268);
      style(K.STONE, '#C7A090', 0.53); walls(shaft, Y(16.8), Y(172));
      style(K.ROOF, '#4C5560'); loft(shaft, Y(172), rect(1107.6, 1108.4, -1290, -1277), Y(186));
      for (const w of [rect(1086, 1099, -1296, -1271), rect(1117, 1130, -1296, -1271)]) {
        style(K.STONE, '#C7A090', 0.6); walls(w, Y(16.8), Y(165));
        style(K.ROOF, '#4C5560'); loft(w, Y(165), scaleR(w, 0.25), Y(177));
      }
      poly(r, Y(16.8), yb, 'four-seasons-podium');
      poly(rect(1086, 1130, -1299, -1268), Y(186), Y(16.8), 'four-seasons-tower');
    }
  }

  // ============================================================ Tower Square (206 m)
  {
    const r = ring('w26800371');
    if (r) {
      const yb = seat(r);
      style(K.STONE, '#DCD5C4', 0.31); walls(r, yb, Y(204.5));
      style(K.PLAIN, '#E4DED0'); walls(r, Y(204.5), Y(206.4));
      style(K.ROOF, '#9A968C'); cap(r, Y(206));
      style(K.PLAIN, '#C9C3B4'); box([980, 196, 1010, 198.5, 1008, 224, 978, 221.5], Y(206), Y(212));
      poly(r, Y(206.4), yb, 'tower-square');
    }
  }

  // ============================================================ 1072 West Peachtree (228.3 m, 60 floors, 2026)
  // Blank stone parking base, beige precast office block with punched windows, blue glass shaft with a dark balcony
  // slot up the east face, a glass parapet screen hiding the roof (research/skyline.md section 14).
  {
    const base = ring('w1464967895'), office = ring('w1464967905'), tw = ring('w1464967904');
    if (base && office && tw) {
      const yb = seat(base);
      style(K.PLAIN, '#B9B1A2'); walls(base, yb, Y(39));
      style(K.ROOF, '#8F8E88'); cap(base, Y(39));
      style(K.STONE, '#C8BCA6', 0.71); walls(office, Y(39), Y(76.5));
      style(K.ROOF, '#9A968C'); cap(office, Y(76.5));
      style(K.GLASS, '#4A6E94', 0.72); walls(tw, Y(76.5), Y(223.5));
      style(K.GLASS, '#6F8FB0', 0.73); walls(tw, Y(223.5), Y(228.3));
      style(K.ROOF, '#8F8E88'); cap(tw, Y(228.3));   // level with the parapet top and the collider
      style(K.BAND, '#7E858C', 0.74);
      const sx = 863.0 + 0.15, z0 = -1056.5, z1 = -1052.5, y0 = Y(78), y1 = Y(222);
      k.quad([[sx, y0, z0], [sx, y0, z1], [sx, y1, z1], [sx, y1, z0]], [1, 0, 0], [[0, 78], [4, 78], [4, 222], [0, 222]]);
      poly(base, Y(39), yb, '1072-base');
      poly(office, Y(76.5), Y(39), '1072-office');
      poly(tw, Y(228.3), Y(76.5), '1072-tower');
    }
  }

  // ============================================================ Federal Reserve Bank of Atlanta (2001)
  // White Georgia marble, 10 storeys with deep punched windows and a chamfered corner tower; along Peachtree a
  // two-storey loggia of square piers, and in front of it a free-standing row of Corinthian columns from the old bank
  // (photo Federal_Reserve_Bank_Building__Atlanta___Sept_2023.jpg). Every OSM part is rebuilt from its ring.
  {
    const r = ring('w28979077');
    if (r) {
      const yb = seat(r);
      for (const b of ctx.world.buildings) {
        if (b.of !== 'w28979077') continue;
        const pr = Array.from(b.ring), hs = (b.holes || []).map((h) => Array.from(h));
        const loggia = b.id === 'w1457022228';
        style(loggia ? K.GLASS : K.STONE, loggia ? '#4A5866' : '#E9E8E4', 0.9 + b.h * 0.002);
        walls(pr, yb, Y(b.h));
        style(K.STONE, '#E9E8E4', 0.95);
        for (const h of hs) walls(h, yb, Y(b.h));
        style(K.ROOF, '#C4C1B9'); cap(pr, Y(b.h), true, hs);
        ctx.collide.addPolygon(b.ring, { holes: b.holes, top: Y(b.h), bottom: yb, id: `skyline:${b.id}` });
      }
      // loggia piers and their entablature along the east face (1188.8,-887) -> (1187,-830.8)
      style(K.PLAIN, '#ECEBE7');
      const ax = 1189.6, az = -887.0, bx = 1187.8, bz = -830.8, NP = 10;
      for (let i = 0; i <= NP; i++) {
        const t = i / NP, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        beam([x, yb, z], [x, Y(12.2), z], 1.5);
        ctx.collide.addBox(x, z, 0.75, 0.75, 0, { top: Y(13.6), bottom: yb, id: `skyline:fed-pier${i}` });
      }
      beam([ax, Y(12.8), az], [bx, Y(12.8), bz], 1.6);
      // the old bank's columns: plinth, round shaft, flared capital
      style(K.PLAIN, '#DAD6CC');
      for (let i = 0; i < 8; i++) {
        const x = 1199.5 - i * 0.2, z = -879 + i * 6.2, g = ctx.heightAt(x, z) - 0.3;
        box(rect(x - 0.8, x + 0.8, z - 0.8, z + 0.8), g, g + 1.0);
        walls(circle(x, z, 0.55, 8), g + 1.0, g + 8.4);
        loft(circle(x, z, 0.55, 8), g + 8.4, circle(x, z, 0.95, 8), g + 9.4);
        box(rect(x - 1.0, x + 1.0, z - 1.0, z + 1.0), g + 9.4, g + 9.8);
        cap(rect(x - 1.0, x + 1.0, z - 1.0, z + 1.0), g + 9.4, false);   // abacus soffit, seen from the lawn
        ctx.collide.addCircle(x, z, 0.8, { top: g + 9.8, bottom: g, id: `skyline:fed-col${i}` });
      }
      // column row and pier line stand outside the OSM footprints: keep trees and tufts off them
      ctx.treeless.push(new Float32Array(rect(1187.4, 1201.5, -888, -830)));   // piers, the gap and the column row
    }
  }

  towers(ctx, k);

  const mesh = k.mesh('skyline');
  ctx.castShadow(mesh);
  const group = new THREE.Group();
  group.add(mesh);
  if (sign1180) group.add(sign1180);
  return group;
}

// ------------------------------------------------------------------ Midtown, Connector and Atlantic Station towers
// Each is a few rows of blocks on its OSM rings plus the details that make it recognisable. No signs or logos.
function towers(ctx, k) {
  const { style, walls, cap, box, pyramid, loft, beam, quad, Y, ring, side, panel, along, ribs, bands, notch } = k;
  const blocks = (id, rows) => k.blocks('skyline', id, rows);
  // square posts from the ground to y1 about every s metres along the edges of r that keep(edge) accepts
  const posts = (r, s, w, y1, keep = () => true) => along(r, s, (x, z, e) => {
    if (!keep(e)) return;
    const g = ctx.heightAt(x, z) - 0.5;
    beam([x, g, z], [x, y1, z], w);
    ctx.collide.addBox(x, z, w / 2, w / 2, 0, { top: y1, bottom: g, id: 'skyline:post' });
  });

  // ============================================================ Norfolk Southern headquarters (96 m, 2021)
  // Three sheared glass slabs side by side in each block, finned end bays, a link between the blocks.
  const ns = { w1344630134: 94, w1344630135: 96, w1344630136: 96, w1344630131: 61, w1344630132: 63, w1344630133: 63 };
  if (blocks('w1344630139', [
    ...Object.entries(ns).flatMap(([id, h]) => [[id, null, 6, K.WARM, '#3C464A'], [id, 6, h - 5, K.GLASS, '#4A5F66'], [id, h - 5, h, K.RIB, '#2B3438', 3]]),
    ...[['w1344630137', 82], ['w1344870482', 82], ['w1344630138', 49], ['w1344870481', 49]].map(([id, h]) => [id, null, h, K.FINS, '#34434A']),
    ['w1344630130', null, 24, K.GLASS, '#4A5F66'], ['w1344630129', null, 9, K.PLAIN, '#B9BCBA'],
    ['w1344630127', 4.6, 5.2, K.PLAIN, '#C9CDCC'], ['w1344630128', 4.6, 5.2, K.PLAIN, '#C9CDCC'],
  ])) {
    style(K.PLAIN, '#B9BCBA');
    for (const [id, nx, nz] of [['w1344630135', 0, 1], ['w1344630136', 0, -1], ['w1344630132', 1, 0], ['w1344630133', -1, 0]]) {
      posts(ring(id), 7.5, 1, Y(6), (e) => e.tz * nx - e.tx * nz > 0.8);
    }
    style(K.LIT, '#E6EAEA', 0.5); beam([868, Y(96), 239.6], [854.5, Y(5), 239.6], 0.8);   // the raking white line
  }

  // ============================================================ 1280 West (125 m, 1989)
  // Blank cream corners, a balcony bay up the middle of every face, shoulders stepping in under a green hipped roof.
  if (blocks('w536719882', [
    ['w1453256515', null, 24, K.PLAIN, '#CFCCC1'], ['w1453246985', null, 20.2, K.STONE, '#CFCCC1'], ['w1428119749', null, 24, K.STONE, '#CFCCC1'],
    ['w536720791', null, 9, K.PLAIN, '#CFCCC1'], ['w1428119758', null, 5.2, K.PLAIN, '#CFCCC1'],
    ['w1453256516', null, 24, K.PLAIN, '#CFCCC1'], ['w1453256517', null, 24, K.PLAIN, '#CFCCC1'],
    [SHAFT_1280, null, 110, K.STONE, '#DAD8CE'], [rect(782, 812.4, -1675.3, -1641.2), 110, 113, K.PLAIN, '#DAD8CE'],
  ])) {
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = side(SHAFT_1280, nx, nz), L = nx ? 34.1 : 38;
      style(K.PLAIN, '#DAD8CE');
      panel(SHAFT_1280, i, nx ? 0 : 8, nx ? L : L - 8, Y(21), Y(110));
      style(K.BAND, '#A79F86', 0.4); panel(SHAFT_1280, i, L / 2 - 6, L / 2 + 6, Y(25), Y(nz ? 113 : 110), 0.4);
    }
    style(K.PLAIN, '#E6E4DB'); box(rect(781.7, 812.7, -1675.6, -1640.9), Y(113), Y(113.8)); cap(rect(781.7, 812.7, -1675.6, -1640.9), Y(113), false);
    const hip = (t) => rect(783 + 6.5 * t, 811.4 - 6.5 * t, -1674 + 8 * t, -1642.4 - 8 * t);
    style(K.COPPER, '#2F8268', 100); loft(hip(0), Y(113.8), hip(1), Y(124.2));
    style(K.PLAIN, '#E6E4DB'); box(hip(1), Y(124.2), Y(125));
    for (let i = 0; i < 5; i++) k.collide('skyline')(hip((i + 0.5) / 5), Y(113.8 + 2.08 * (i + 1)) + (i === 4 ? 0.8 : 0), Y(113), '1280-roof');
  }

  // ============================================================ 1020 Spring (121.9 m, 2024)
  // Dark blue glass on a charcoal finned parking base with one open floor of white V-trusses facing the Connector.
  {
    const base = ring('w1300600861'), tw = ring('w1431517736');
    if (base && tw) {
      const i = side(tw, -1, 0), slot = notch(tw, i, 51, 56, 3);   // 18 m in from the north-west corner
      blocks('w1300600861', [
        [base, null, 34, K.RIB, '#213543', 1.5], [slot, 34, 117.9, K.GLASS, '#1B4A62'], [notch(tw, i, 28, 56, 4), 117.9, 121.9, K.GLASS, '#1B4A62'],
        ['w1431517730', 34, 61.5, K.RIB, '#2A3F4D', 1.5],
      ]);
      const w = side(base, -1, 0);
      style(K.WARM, '#2C4250'); panel(base, w, 2, 104, Y(16), Y(20));
      style(K.PLAIN, '#DDE1E2');
      for (let s = 2; s < 104; s += 6) {
        const a = 636.6 - 0.3, z = (d) => -847.3 - d, p = (d, y) => [a, Y(y), z(d)];
        beam(p(s, 16), p(s + 3, 20), 0.4); beam(p(s + 3, 20), p(s + 6, 16), 0.4);
      }
    }
  }

  // ============================================================ Sora (107 m) and Modera Midtown (100 m)
  if (blocks('w1300604915', [
    ['w1456782061', null, 35, K.STONE, '#3C444C'], ['w1431380393', null, 107, K.STONE, '#D9DCDD'],
    ['w1456782063', null, 100, K.STONE, '#D9DCDD'], ['w1456782064', null, 100, K.STONE, '#D9DCDD'], ['w1456782062', null, 93, K.STONE, '#D9DCDD'],
  ])) {
    const r = ring('w1431380393');
    style(K.GLASS, '#36617C', 0.4); panel(r, side(r, 1, 0), 15, 29, Y(35), Y(105));
    const q = ring('w1456782064'); panel(q, side(q, 0, 1), 4, 18, Y(35), Y(98));
  }
  if (blocks('w791850319', [
    ['w791850319', null, 22, K.STONE, '#C9CCC8'], ['w791850320', 22, 92, K.BAND, '#5A6466'], ['w791850320', 92, 100, K.STONE, '#5A6466'],
    ['w791850321', 22, 85, K.STONE, '#D5D8D4'],
  ])) {
    // pale balcony slabs on the painted 3 m floors, a glass bay up each long face
    const r = ring('w791850320');
    style(K.GLASS, '#557177', 0.6); for (const nx of [1, -1]) panel(r, side(r, nx, 0), 24, 35, Y(24), Y(92));
    style(K.PLAIN, '#C9CDCB'); bands(r, 3, 0.35, Y(24), Y(91), 0.35);
  }

  // ============================================================ One Georgia Center (113.1 m, 1968)
  // White concrete fins and slabs over dark glass, a blank ribbed crown, an open colonnade at the foot.
  {
    const r = ring('w30978402');
    if (r && blocks('w30978402', [[scaleR(r, 0.8), null, 9, K.WARM, '#3A444C'], [r, 9, 99, K.GRID, '#3A444C'], [r, 99, 113.1, K.RIB, '#CFD3D3', 3.3]])) {
      style(K.PLAIN, '#DADDDD'); cap(r, Y(9), false);
      ribs(r, 3, 0.7, Y(9), Y(99)); bands(r, 4.1, 1, Y(12.3), Y(99));   // on the painted grid's 1.5 x 4.1 m lines
      ribs(r, 3.3, 0.5, Y(99), Y(113.1));
      posts(r, 3.3, 0.6, Y(9));
    }
  }
  // ============================================================ Crowne Plaza (96 m, 1972)
  // Blank white end walls, black glass between thin white piers, a white box on columns over a dark ground floor.
  {
    const p = ring('w1456370857'), t = ring('w1456370858');
    if (p && t && blocks('w234939892', [[rect(800, 895, 481, 502.5), null, 9, K.WARM, '#33383B'], [p, 9, 17, K.PLAIN, '#D8DBDA'], [t, 17, 88, K.GLASS, '#2E3840'], [t, 88, 96, K.PLAIN, '#D8DBDA']])) {
      style(K.PLAIN, '#D8DBDA'); cap(p, Y(9), false);
      for (const nx of [1, -1]) { const i = side(t, nx, 0); panel(t, i, 0, 24, Y(17), Y(88), 0.15); }
      ribs(t, 8.1, 0.5, Y(17), Y(88)); bands(t, 7.4, 0.7, Y(18.2), Y(88));   // on the painted 3.7 m floors
      posts(p, 8, 0.8, Y(9));
    }
  }

  // ============================================================ Elevance (95.4 m, 2020) and 712 West Peachtree (95 m, 2021)
  // Dark glass on blank metal parking bases. Elevance is three white-banded blocks, the north-east one lower, round a
  // plain glass core set back 4 m or more between them (OSM ring; photo AAnthemTechCentr740WPMT2510-0489 from the east).
  {
    const t = ring('w1344870475'), low = rect(898.5, 912, -41.9, -21.8), se = rect(890.8, 912.1, -2.8, 20.5), nw = rect(863.2, 884.9, -42.4, -3);
    if (t && blocks('w996610148', [
      ['w996610148', null, 6, K.WARM, '#3C464C'], ['w996610148', 6, 33, K.RIB, '#66757E', 3],
      [t, 33, 90.4, K.GLASS, '#3C505D'], [se, 90.4, 95.4, K.RIB, '#C9CED0', 1.5], [nw, 90.4, 95.4, K.RIB, '#C9CED0', 1.5], [low, 33, 81, K.GLASS, '#3C505D', 0.5, '#6F8A5A'],
    ])) {
      style(K.PLAIN, '#D5DADC');
      for (const [q, top] of [[se, 90.4], [nw, 90.4], [low, 81]]) bands(q, 3.7, 1.2, Y(36.7), Y(top));   // on the painted floors
      // the folded facet over the corner entrance
      const A = [912.5, Y(32), -42.2], C = [914, Y(6), -43.8], P = [912.5, Y(6), -34], Q = [904, Y(6), -42.3], f = 26;
      style(K.RIB, '#8C9AA2', 3);
      quad([A, P, C, C], [1, 0.06, 0], [[0, f], [-8, 0], [2, 0], [2, 0]]); quad([A, C, Q, Q], [0, 0.06, -1], [[0, f], [-2, 0], [8, 0], [8, 0]]);
      style(K.PLAIN, '#C9CED0'); quad([P, C, Q, Q], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [1, 1]]);
    }
    blocks('w996610147', [
      ['w996610147', null, 6, K.WARM, '#33393B'], ['w996610147', 6, 30, K.RIB, '#3F4649', 3], ['w1344870476', 30, 92, K.GLASS, '#3E4D51'],
      [rect(872, 886, 50, 60), 92, 95, K.RIB, '#2B3133', 0.75], [rect(880, 911.4, 23.5, 32.6), 30, 58, K.STONE, '#A9ABA6'], ['w1344870473', 30, 57.8, K.STONE, '#A9ABA6'],
    ]);
  }

  // ============================================================ The Atlantic (176 m, 2009)
  // Tan precast stepping in twice under an open picket crown; dark balcony slots up the long faces.
  {
    const r = ring('w884897812');
    if (r && blocks('w269542078', [
      [r, null, 148, K.STONE, '#C9BFA0'], [scaleR(r, 0.93), 148, 160, K.STONE, '#C9BFA0'], [scaleR(r, 0.82), 160, 168, K.STONE, '#D2C8AA'],
    ])) {
      style(K.BAND, '#8B8470', 0.6);
      for (const nz of [1, -1]) { const i = side(r, 0, nz); for (const a of [12, 27]) panel(r, i, a, a + 5, Y(22), Y(148)); }
      const c = scaleR(r, 0.8);
      style(K.LIT, '#DAD3BC', 0.5);
      along(c, 2, (x, z) => {
        beam([x, Y(168), z], [x, Y(176), z], 0.6);
        ctx.collide.addBox(x, z, 0.3, 0.3, 0, { top: Y(176), bottom: Y(168), id: 'skyline:picket' });
      });
      for (let i = 0; i < c.length; i += 2) { const j = (i + 2) % c.length; beam([c[i], Y(173.5), c[i + 1]], [c[j], Y(173.5), c[j + 1]], 0.5); }
    }
  }
  // ============================================================ Twelve Midtown (102.4 m, 2006)
  {
    const r = ring('w1563682781'), caps = [-113, -105.5, -38, -30.6].flatMap((x) => [[x, -1884.4], [x, -1858]]);
    if (r && blocks('w247997228', [[r, null, 94, K.GRID, '#5E8A7C'], ...caps.map(([x, z]) => [rect(x - 1.5, x + 1.5, z - 1.5, z + 1.5), 94, 102.4, K.PLAIN, '#C2BBA8'])])) {
      style(K.STONE, '#C2BBA8', 0.2);
      for (const nx of [1, -1]) { const i = side(r, nx, 0); panel(r, i, 0, nx > 0 ? 33.6 : 30.2, Y(6), Y(94)); }
      style(K.LIT, '#ECEEEA', 1.5); for (const [x, z] of caps) beam([x, Y(102.4), z], [x, Y(107), z], 0.5);
    }
  }
  // ============================================================ 271 17th Street (114.3 m, 2009) and 171 17th Street (120 m, 2003)
  if (blocks('w269542282', [
    ['w1562299302', null, 98, K.STONE, '#2B3033'], ['w1562299302', 98, 114.3, K.RIB, '#23282B', 1.5],
    ['w1562299300', null, 98, K.GLASS, '#39474B'], ['w1562299301', null, 98, K.GLASS, '#39474B'],
  ])) {
    style(K.PLAIN, '#D8DCDD');
    for (const [id, nz] of [['w1562299300', -1], ['w1562299301', 1]]) { const q = ring(id), i = side(q, 0, nz); for (let y = 18.5; y < 97; y += 3.7) panel(q, i, 0, 66, Y(y - 0.05), Y(y + 0.35)); }
  }
  if (blocks('w269542125', [['w1562299337', null, 101, K.STONE, '#CFC9B8'], ['w1562299339', null, 111, K.GLASS, '#5F7670'], ['w1562299338', null, 120, K.GLASS, '#4F6B66']])) {
    style(K.PLAIN, '#D5D8D4'); bands(ring('w1562299339'), 3.7, 0.4, Y(22.15), Y(110));
  }

  // ============================================================ 1075 Peachtree (148.7 m, 2010): a thin roof plate over the glass
  {
    const r = ring('w1434982572');
    if (r && blocks('w234935278', [[r, null, 143.7, K.GLASS, '#3F6670'], [scaleR(r, 1.08), 147.7, 148.7, K.PLAIN, '#C9CED0', 0, '#C9CED0']])) {
      style(K.PLAIN, '#C9CED0'); cap(scaleR(r, 1.08), Y(147.7), false);
      along(scaleR(r, 0.94), 12, (x, z) => beam([x, Y(143.7), z], [x, Y(147.7), z], 0.5));
    }
  }
  // ============================================================ 999 Peachtree (120.7 m, 1987): cream precast, a barrel-vaulted top
  {
    const c = '#D3CDBF', r = ring('w234733182');
    if (r && blocks('w886036475', [
      ['w796359188', null, 14.2, K.STONE, c], ['w796359189', null, 14.2, K.STONE, c], ['w796359190', null, 9.3, K.STONE, c],
      ['w886036478', null, 54.6, K.STONE, c], ['w886036479', null, 54.6, K.STONE, c], ['w886036480', null, 54.6, K.STONE, c],
      [r, null, 110, K.STONE, c], ['w796359186', 110, 115, K.PLAIN, c],
    ])) {
      style(K.GLASS, '#3A4248', 0.7);
      for (const nx of [1, -1]) { const i = side(r, nx, 0); panel(r, i, 20, 29, Y(12), Y(109)); }
      // the vault: an arc along the 38 m ring, its gables on the west and east faces, a medallion on each
      const A = [1254.4, -727.1], D = [1252.3, -699.7], B = [1270.9, -725.8], C = [1268.8, -698.4], M = 10;
      const at = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], y = (t) => Y(115 + 5.7 * Math.sin(Math.PI * t) ** 0.75);
      for (let j = 0; j < M; j++) {
        const t0 = j / M, t1 = (j + 1) / M, [w0, w1, e0, e1] = [at(A, D, t0), at(A, D, t1), at(B, C, t0), at(B, C, t1)];
        const s = y(t1) - y(t0), n = Math.hypot(s, 2.75), uv = [[0, 0], [2, 0], [2, 2], [0, 2]];
        style(K.ROOF, '#BDB7A9'); quad([[w0[0], y(t0), w0[1]], [w1[0], y(t1), w1[1]], [e1[0], y(t1), e1[1]], [e0[0], y(t0), e0[1]]], [0, 2.75 / n, -s / n], uv);
        style(K.PLAIN, c);
        k.collide('skyline')([...w0, ...e0, ...e1, ...w1], (y(t0) + y(t1)) / 2, Y(115), '999-vault');
        for (const [a, b, nx] of [[w0, w1, -1], [e0, e1, 1]]) quad([[a[0], Y(115), a[1]], [b[0], Y(115), b[1]], [b[0], y(t1), b[1]], [a[0], y(t0), a[1]]], [nx, 0, 0], uv);
      }
      style(K.PLAIN, '#5F5A50');
      for (const [x, z, nx] of [[1253.15, -713.4, -1], [1270.05, -712.1, 1]]) {
        const q = circle(0, 0, 1.6, 8), P = (i) => [x, Y(117.9) + q[i * 2], z + q[i * 2 + 1]];
        for (const f of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) quad(f.map(P), [nx, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }
    }
  }
  // ============================================================ 1100 Peachtree (130.5 m, 1990)
  // Banded grey-beige granite on the diagonal, dark glass up the middle of each face, an octagonal attic under a stepped pyramid.
  {
    const r = ring('w886024375'), o = ring('w1427593091');
    if (r && o && blocks('w39450210', [[r, null, 103, K.BAND, '#CFC7BB'], [o, 103, 115, K.LIT, '#D2CAC0', 0.35]])) {
      for (const [nx, nz] of [[0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) {
        const i = side(r, nx, nz);
        style(K.GLASS, '#2E3438', 0.3); panel(r, i, 15.5, 21.5, Y(10), Y(99));
        style(K.PLAIN, '#CFC7BB'); panel(r, i, 0, 37, Y(99), Y(103));
      }
      style(K.PLAIN, '#33302D'); ribs(o, 4, 1.8, Y(104.5), Y(111.5));
      for (let s = 0; s < 8; s++) {
        const q = scaleR(o, 1.0 - s * 0.115), y0 = 115 + s * 1.94;
        style(K.PLAIN, '#A9A59E'); walls(q, Y(y0), Y(y0 + 1.94)); style(K.ROOF, '#B5B1AA'); cap(q, Y(y0 + 1.94));
        k.collide('skyline')(q, Y(y0 + 1.94), Y(y0), '1100-roof');
      }
    }
  }
  // ============================================================ Spire (138 m, 2005): the glass lantern and mast on the procedural tower
  {
    const r = ring('w536841833');
    if (r) {
      k.seat(r);
      style(K.GLASS, '#5C7F84', 0.5); walls(rect(1108.5, 1114, -401, -395.5), Y(109.5), Y(124)); k.collide('skyline')(rect(1108.5, 1114, -401, -395.5), Y(126), Y(109.5), 'spire-lantern');
      style(K.LIT, '#A9C4C6', 0.6); pyramid(rect(1108.5, 1114, -401, -395.5), Y(124), Y(129));
      style(K.PLAIN, '#C8CCD0'); beam([1111.2, Y(127), -398.2], [1111.2, Y(138), -398.2], 0.5);
    }
  }
}
const SHAFT_1280 = rect(778.3, 816.3, -1675.3, -1641.2);

// ------------------------------------------------------------------ 1180 Peachtree (King & Spalding, 2006)
// research/skyline.md section 9. Plan from the OSM parts of w885660351: a 58 x 34.6 m shaft (x 1215.8..1273.8)
// whose two short ends each carry a 21.9 m bay standing 3.7 m proud, so every corner is a notch. The north and south
// faces bow inward from 118 m (6.2 m in at the top) and run on past the 175 m roof as two glass "sails" to 200 m,
// split by a full-height seam (lit blue at night) and braced by a white steel frame between them, lit blue from
// inside. West of the shaft a glass podium (54 m, the parking deck) with a pointed west nose and a roof garden.
// "KING & SPALDING" sits at the top of the west end face (plain serif capitals, its own small mesh).
function symphony(ctx, k, r, poly) {
  const { THREE } = ctx;
  const { style, quad, walls, cap, box, beam, seat, Y } = k;
  const yb = seat(r), pad = k.pad;
  const XW = 1215.8, XE = 1273.8, ZS = -1338.8, ZN = -1373.4;   // shaft faces (south face is the larger z)
  const B0 = -1366.9, B1 = -1345.0, BX = 3.7;                    // end bays: z span and how far they stand out
  const ROOF = 175, TOP = 197.6, TIP = 200.2, C0 = 118, LEAN = 6.2, T = 0.8, SW = 1.0;
  const lean = (h) => (h <= C0 ? 0 : LEAN * ((h - C0) / (TIP - C0)) ** 2);
  const zS = (h) => ZS - lean(h), zN = (h) => ZN + lean(h);
  const xsS = XW + 0.45 * (XE - XW), xsN = XE - 0.45 * (XE - XW);   // seams, the same way round on both faces
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // quad a b c d with its normal from the geometry, turned to agree with hint
  function q(a, b, c, d, hint, uv) {
    let n = crs(sub(b, a), sub(d, a));
    const l = Math.hypot(...n) || 1;
    n = n.map((x) => x / l);
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = n.map((x) => -x);
    quad([a, b, c, d], n, uv);
  }

  // shaft ring at height h (metres above pad); tag = how the edge from this vertex is clad:
  // L long face, S seam slot, E east end, W west end (inside the podium below 42.8 m)
  const ringAt = (h) => {
    const s = zS(h), nn = zN(h);
    return [
      [XW, nn, 'L'], [xsN - SW / 2, nn, 'S'], [xsN - SW / 2, nn + T, 'S'], [xsN + SW / 2, nn + T, 'S'], [xsN + SW / 2, nn, 'L'],
      [XE, nn, 'E'], [XE, B0, 'E'], [XE + BX, B0, 'E'], [XE + BX, B1, 'E'], [XE, B1, 'E'],
      [XE, s, 'L'], [xsS + SW / 2, s, 'S'], [xsS + SW / 2, s - T, 'S'], [xsS - SW / 2, s - T, 'S'], [xsS - SW / 2, s, 'L'],
      [XW, s, 'W'], [XW, B1, 'W'], [XW - BX, B1, 'W'], [XW - BX, B0, 'W'], [XW, B0, 'W'],
    ];
  };
  const flat = (rg) => rg.flatMap((p) => [p[0], p[1]]);
  const H = [yb - pad, 8, 42.8, 54, C0, 133, 147, 161, 167, ROOF];
  const base = ringAt(0), n = base.length;
  const u0 = [0];
  for (let i = 1; i <= n; i++) u0.push(u0[i - 1] + Math.hypot(base[i % n][0] - base[i - 1][0], base[i % n][1] - base[i - 1][1]));
  for (let j = 0; j < H.length - 1; j++) {
    const h0 = H[j], h1 = H[j + 1], ra = ringAt(Math.max(h0, 0)), rb = ringAt(h1);
    for (let i = 0; i < n; i++) {
      const t = ra[i][2], i2 = (i + 1) % n;
      if (t === 'W' && h0 < 42.8) continue;                     // west end: inside the podium
      if (i === 17 && h0 >= 167) continue;                       // west bay face top: the sign mesh draws it
      const lobby = h0 < 8 && t !== 'S';
      if (t === 'S') style(K.GLOW, '#3A4B5A', 1.3);
      else if (lobby) style(K.WARM, '#4D6072', 0.43);
      else if (i >= 16 && i <= 18) style(K.FINS, '#7F9DB8', 0.42);   // only the west (sign) bay has fins
      else style(K.GRID, '#6A8DB2', 0.41);                            // long faces, the east end, the strips beside the bay
      const a = [ra[i][0], Y(h0), ra[i][1]], b = [ra[i2][0], Y(h0), ra[i2][1]];
      const c = [rb[i2][0], Y(h1), rb[i2][1]], d = [rb[i][0], Y(h1), rb[i][1]];
      const dx = ra[i2][0] - ra[i][0], dz = ra[i2][1] - ra[i][1];
      q(a, b, c, d, [dz, 0, -dx], [[u0[i], h0], [u0[i + 1], h0], [u0[i + 1], h1], [u0[i], h1]]);
    }
  }
  style(K.ROOF, '#8E9092'); cap(flat(ringAt(ROOF)), Y(ROOF));

  // ---- the two sails: each long face carried on above the roof as a 0.8 m glass blade, in two leaves either side
  //      of the seam, level at 197.6 m with the corners turned up to 200.2 m (the tips)
  const top = (x) => TOP + (TIP - TOP) * Math.abs(2 * (x - XW) / (XE - XW) - 1) ** 6;
  for (const [zo, sg, xs] of [[zS, -1, xsS], [zN, 1, xsN]]) {        // sg: direction into the building
    for (const [xa, xb] of [[XW, xs - SW / 2], [xs + SW / 2, XE]]) {
      const NC = Math.ceil((xb - xa) / 6.5), NR = 5;
      const P = (i, j, inner) => {
        const x = xa + (xb - xa) * i / NC, y = ROOF + (top(x) - ROOF) * j / NR;
        return [x, Y(y), zo(y) + (inner ? sg * T : 0)];
      };
      const uv = (p) => [p[0] - XW, p[1] - pad];
      for (let i = 0; i < NC; i++) {
        for (let j = 0; j < NR; j++) {
          const o = [P(i, j, 0), P(i + 1, j, 0), P(i + 1, j + 1, 0), P(i, j + 1, 0)];
          style(K.SAIL, '#6A8DB2', 0.41); q(...o, [0, 0, -sg], o.map(uv));
          const w = [P(i, j, 1), P(i + 1, j, 1), P(i + 1, j + 1, 1), P(i, j + 1, 1)];
          style(K.GLOW, '#7C93A6', 0.5); q(...w, [0, 0, sg], w.map(uv));
        }
        const t4 = [P(i, NR, 0), P(i + 1, NR, 0), P(i + 1, NR, 1), P(i, NR, 1)];
        style(K.GLOW, '#DCE2E6', 1.4); q(...t4, [0, 1, 0], t4.map(uv));
      }
      for (const [i, sx] of [[0, -1], [NC, 1]]) {
        // caps facing the seam match the seam slot (dark by day, cyan at night); the outer corner caps stay white
        const atSeam = sx < 0 ? xa > XW : xb < XE;
        style(K.GLOW, atSeam ? '#3A4B5A' : '#DCE2E6', atSeam ? 1.3 : 1.4);
        for (let j = 0; j < NR; j++) {
          const e = [P(i, j, 0), P(i, j, 1), P(i, j + 1, 1), P(i, j + 1, 0)];
          q(...e, [sx, 0, 0], e.map((p) => [p[2], p[1] - pad]));
        }
      }
    }
  }

  // ---- the white steel frame between the sails: eight portal frames (posts against the blades, a top chord,
  //      X braces) tied by three longitudinal chords; posts start inside the roof, chords end inside the posts
  style(K.GLOW, '#E3E7EA', 0.9);
  const YC = 195.8, FX = [];
  for (let i = 0; i < 8; i++) FX.push(XW + 3.5 + i * (XE - XW - 7) / 7);
  const post = (zo, sg, x, y) => [x, Y(y), zo(y) + sg * (T + 0.35)];
  for (const x of FX) {
    for (const [zo, sg] of [[zS, -1], [zN, 1]]) {
      const ys = [ROOF - 0.4, 183, 190, YC];
      for (let j = 0; j < ys.length - 1; j++) beam(post(zo, sg, x, ys[j]), post(zo, sg, x, ys[j + 1]), 0.7);
    }
    beam(post(zS, -1, x, YC), post(zN, 1, x, YC), 0.7);
    beam(post(zS, -1, x, ROOF + 1.5), post(zN, 1, x, YC - 0.6), 0.45);
    beam(post(zN, 1, x, ROOF + 1.5), post(zS, -1, x, YC - 0.6), 0.45);
  }
  const x0 = FX[0], x1 = FX[FX.length - 1];
  beam(post(zS, -1, x0, YC), post(zS, -1, x1, YC), 0.6);
  beam(post(zN, 1, x0, YC), post(zN, 1, x1, YC), 0.6);
  beam([x0, Y(YC), (zS(YC) + zN(YC)) / 2], [x1, Y(YC), (zS(YC) + zN(YC)) / 2], 0.6);

  // ---- podium (OSM parts w885660381 54 m, w885660360 / w1424485364 42.8 m, w1424485361 9 m): glass deck block with
  //      a pointed west nose, a 54 m top storey set in from the long edges, white rooftop pavilions and a garden
  const pBase = [1215.8, -1338.8, 1215.8, -1373.4, 1171.9, -1373.5, 1163.2, -1366.2, 1160.3, -1361.3, 1160.3, -1351.3, 1163.2, -1346.4, 1172.4, -1338.9];
  const pTop = [1215.8, -1341.5, 1215.8, -1370.5, 1199.1, -1370.8, 1184.8, -1370.2, 1172.0, -1367.2, 1160.3, -1361.3, 1160.4, -1351.3, 1171.3, -1345.8, 1179.9, -1343.2, 1185.4, -1342.2];
  const pNose = [1163.2, -1346.4, 1160.3, -1351.3, 1160.3, -1361.3, 1163.2, -1366.2, 1151.8, -1359.8, 1151.9, -1352.7];
  const B = ccw(pBase), PT = ccw(pTop), PN = ccw(pNose);
  style(K.WARM, '#4D6072', 0.47); walls(B, yb, Y(8)); walls(PN, yb, Y(8));
  style(K.GRID, '#7F9CB2', 0.55); walls(B, Y(8), Y(42.8)); walls(PN, Y(8), Y(9));
  style(K.ROOF, '#9A9A96'); cap(B, Y(42.8)); cap(PN, Y(9));
  style(K.GRID, '#7F9CB2', 0.56); walls(PT, Y(42.8), Y(54));
  style(K.ROOF, '#7F8C6E'); cap(PT, Y(54));
  style(K.PLAIN, '#E4E6E4');
  for (const b of ctx.world.buildings) {
    if (b.of !== 'w885660351' || b.h < 55 || b.h > 60) continue;
    box(ccw(Array.from(b.ring)), Y(53.9), Y(b.h));
  }

  // ---- collision
  poly(flat(ringAt(0)), Y(ROOF), yb, '1180-tower');
  for (const [zo, sg] of [[zS, -1], [zN, 1]]) {
    const za = zo(ROOF), zb = zo(TIP) + sg * T;
    poly(ccw([XW, za, XE, za, XE, zb, XW, zb]), Y(TIP), Y(ROOF), `1180-sail${sg}`);
  }
  poly(B, Y(42.8), yb, '1180-podium');
  poly(PT, Y(54), Y(42.8), '1180-podium-top');
  poly(PN, Y(9), yb, '1180-nose');

  // ---- the west bay's top storeys with the sign (on the face, replacing that strip of the main mesh)
  return symphonySign(ctx, XW - BX, B0, B1, Y(167), Y(ROOF), 167);
}

// The west end face from 167 m to the roof: the same fin cladding as the rest of the west bay, with the "King &" /
// "Spalding" wordmark near the top: two left-aligned lines in serif small caps (tall initials), dark metal by day,
// lit white at night. Sizes measured from photos (research/skyline.md section 9): initials 2.05 m, small caps
// 1.45 m, ampersand 2.45 m (8 ft), baselines 2.67 m apart, first cap line 2.4 m below the roof, lines start 1.0 m
// in from the north edge, "SPALDING" 18.4 m long, 1.2 m between "KING" and "&". The real letters are ~1.4x wider than
// Georgia's, so glyphs (not the &) are widened SX and only lightly tracked; a dark mounting rail runs under each line.
// One quad, facing west; letters in the red channel, rails in green, of a texture covering only the lettering box.
function symphonySign(ctx, x, z0, z1, y0, y1, v0) {
  const { THREE } = ctx;
  const W = z1 - z0, Ht = y1 - y0, roof = v0 + Ht;
  const CAP = 2.05, SC = 1.45, AMP = 2.45, LEAD = 2.67, TOPGAP = 2.4, LEFT = 1.0, LEN2 = 18.4, WORD = 1.2, SX = 1.4, RAIL = 0.35;
  const BL = 0.6, BW = 19.4, BB = roof - TOPGAP - CAP - LEAD - 0.5, BH = roof - 1.3 - BB;   // texture box, metres
  const PPM = 1024 / BW;
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = Math.round(BH * PPM);
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  g.textBaseline = 'alphabetic';
  const FONT = 'Georgia, "Times New Roman", serif';
  // font px that gives glyph c an ink height of h metres
  const size = (c, h) => { g.font = `400 100px ${FONT}`; return h * PPM * 100 / g.measureText(c).actualBoundingBoxAscent; };
  const pxCap = size('K', CAP), pxSC = size('K', SC), pxAmp = size('&', AMP);
  const glyphs = (t) => [...t].map((c, i) => [c, c === '&' ? pxAmp : (i === 0 || t[i - 1] === ' ') ? pxCap : pxSC]);
  const adv = ([c, px]) => { g.font = `400 ${px}px ${FONT}`; return g.measureText(c).width * (c === '&' ? 1 : SX); };
  const L1 = glyphs('KING &'), L2 = glyphs('SPALDING');
  const track = (LEN2 * PPM - L2.reduce((s, q) => s + adv(q), 0)) / (L2.length - 1);
  const line = (gs, base) => {
    const x0 = (LEFT - BL) * PPM;
    let px = x0;
    g.fillStyle = '#f00';
    for (const q of gs) {
      if (q[0] === ' ') { px += WORD * PPM - track; continue; }   // word gap measured ink to ink
      g.font = `400 ${q[1]}px ${FONT}`;
      g.save(); g.translate(px, base); g.scale(q[0] === '&' ? 1 : SX, 1); g.fillText(q[0], 0, 0); g.restore();
      px += adv(q) + track;
    }
    g.globalCompositeOperation = 'lighter'; g.fillStyle = '#0f0';   // mounting rail just under the baseline
    g.fillRect(x0, base + 0.08 * PPM, px - track - x0, RAIL * PPM);
    g.globalCompositeOperation = 'source-over';
  };
  const base1 = (BB + BH - (roof - TOPGAP - CAP)) * PPM;
  line(L1, base1); line(L2, base1 + LEAD * PPM);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  // quad spans z0..z1 on the plane x, facing -x; aS = (metres along the face from its south end, metres above pad)
  const P = [x, y0, z1, x, y0, z0, x, y1, z0, x, y1, z1];
  const A = [0, v0, 0, 0, W, v0, 1, 0, W, v0 + Ht, 1, 1, 0, v0 + Ht, 0, 1];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([-1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0], 3));
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(A, 4));
  geo.setIndex([0, 2, 1, 0, 3, 2]);
  geo.computeBoundingSphere();
  const L = (h) => { const c = ctx.look.lin(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  const mat = ctx.look.litMaterial({
    vertexPars: 'attribute vec4 aS; varying vec4 vS;',
    vertexMain: 'vS = aS;',
    uniforms: { uSign: { value: tex } },
    fragmentPars: /* glsl */ `
uniform sampler2D uSign; varying vec4 vS;
float thinS(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }`,
    fragmentMain: /* glsl */ `
float au = max(fwidth(vS.x), 1e-4), av = max(fwidth(vS.y), 1e-4);
// texture box: BL .. BL+BW metres from the north end, BB .. BB+BH metres above the pad
vec2 tq = vec2((${W.toFixed(3)} - vS.x - ${BL.toFixed(2)}) / ${BW.toFixed(2)}, (vS.y - ${BB.toFixed(3)}) / ${BH.toFixed(3)});
float inBox = step(0.0, tq.x) * step(tq.x, 1.0) * step(0.0, tq.y) * step(tq.y, 1.0);
vec2 sg = texture2D(uSign, tq).rg; float tpp = max(au, av) * ${(1024 / BW).toFixed(2)};   // texels per pixel
// sharp edges up close; far away the mip average is the coverage (thresholding it would erase thin strokes)
vec2 cov = mix(smoothstep(0.35, 0.65, sg), min(vec2(1.0), sg * 1.3), clamp(tpp - 0.5, 0.0, 1.0)) * inBox;
float letter = cov.x, rail = cov.y;
float fin = thinS(abs(fract(vS.x / 0.75 + 0.5) - 0.5) * 0.75, 0.11, au);
float band = thinS(abs(fract(vS.y / 4.1) * 4.1 - 0.25), 0.07, av);
float fine = smoothstep(1.0, 3.5, min(0.75 / au, 1.4 / av));
vec3 glass = ${L('#7F9DB8')} * 0.9 + mix(uHorizon, uSkyMid, 0.8) * 0.07, alu = vec3(0.78, 0.81, 0.83);
vec3 wall = mix(mix(glass, alu, 0.3), mix(glass, alu, max(fin, band)), fine);
albedo = mix(wall, ${L('#4A5058')}, letter);   // dark metal letters by day, lit white at night
albedo = mix(albedo, ${L('#3A3F45')}, rail * (1.0 - letter));   // rails stay dark
emissive += vec3(1.0, 0.98, 0.94) * 1.5 * letter * uNight;`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.name = 'skyline-1180-sign';
  m.matrixAutoUpdate = false;
  return m;
}
