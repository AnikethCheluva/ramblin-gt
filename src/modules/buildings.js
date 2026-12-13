// Procedural buildings. Every ordinary OSM building ((c) OpenStreetMap contributors, ODbL) is extruded, given a
// Georgia Tech archetype (Hill red brick, modern brick + glass, 60s-70s concrete, dorms, decks, Midtown glass,
// Tech Square, Home Park and frat row houses, shops, sheds) and merged into 450 m chunks (1100 m off campus): one draw call per chunk,
// ONE shared facade material. Floors, windows, mullions, trim and night lights are painted in the fragment shader
// from per-vertex parameters. Landmarks replace some buildings (ctx.suppress). See AGENTS.md.

import { RECTS, regionOf } from '../regions/rects.js';
const ARCH = ['historic', 'modern', 'concrete', 'dorm', 'deck', 'tower', 'techsq', 'house', 'frat', 'commercial',
  'industrial', 'office', 'church', 'shed', 'canopy'];
const AI = Object.fromEntries(ARCH.map((a, i) => [a, i]));
const FACADE = 0, PLAIN = 1, TRIM = 2, FLAT = 3, PITCH = 4, BOX = 5;   // surface kinds (aFac.w)

// Colours are sRGB hex. win: [bay m, window width (fraction of bay), sill, head (fractions of floor)].
// fh: floor height m. par: parapet m (0 = none). pitch: roof pitch in degrees when pitched.
const LOOK = {
  historic: { wall: ['#9C5C48', '#A2614C', '#965841', '#905642', '#A76650'], trim: ['#D8CCAE', '#D2C6A6'], glass: ['#36434D'], roof: ['#86857F', '#7A7974'], pitched: ['#4B5157', '#475058', '#555A5E'], win: [3.0, 0.42, 0.24, 0.8], fh: 4.2, par: 0.9, pitch: 28 },
  modern: { wall: ['#9C5C48', '#A2614C', '#965841', '#A7664F', '#905642'], trim: ['#B9B4A8', '#8E9499', '#C8C4BA'], glass: ['#3E4F5C', '#41556A', '#3A4A56'], roof: ['#A9A8A2', '#C4C3BD', '#9A9993'], win: [3.4, 0.6, 0.2, 0.86], fh: 4.0, par: 1.0 },
  concrete: { wall: ['#9C6050', '#A2644D', '#8E5846', '#AA6B54'], trim: ['#B9B4A8', '#C3BEB2', '#ADA89C'], glass: ['#37444E', '#3E4F5C'], roof: ['#8F8E88', '#85847E'], win: [2.3, 0.72, 0.34, 0.82], fh: 3.8, par: 1.0 },
  dorm: { wall: ['#9C5C48', '#A2614C', '#965841', '#A7664F', '#905642'], trim: ['#D8CCAE', '#C9C3B5'], glass: ['#3E4F5C', '#36434D'], roof: ['#8F8E88'], pitched: ['#4B5157', '#55524D'], win: [3.0, 0.4, 0.32, 0.8], fh: 3.1, par: 0.9, pitch: 26 },
  deck: { wall: ['#B9B4A8', '#C2BDB1', '#ADA89C'], trim: ['#A9A398', '#B3AEA2'], glass: ['#202326'], roof: ['#7D7B76', '#86847E'], win: [8.5, 1, 0, 1], fh: 3.2, par: 1.05 },
  tower: { wall: ['#C9C2B4', '#BEB6A6', '#A9A49A'], trim: ['#B5BEC4', '#9AA4AA', '#C4CACD'], glass: ['#6E8899', '#7E95A5', '#8CA3B2', '#9DB2C0', '#647D8E', '#4F6575', '#5E8A8C', '#6F9A97', '#A9B6BE', '#B4BEC4'], roof: ['#8F8E88', '#9A9993'], win: [1.5, 0.6, 0.25, 0.85], fh: 3.9, par: 1.4 },
  techsq: { wall: ['#A7654F', '#B49A7A', '#7C4C3D', '#8A8680', '#A26751'], trim: ['#D8CCAE', '#6E7378', '#B9B4A8'], glass: ['#3E4F5C', '#3A4A58', '#41525F'], roof: ['#8F8E88'], win: [3.2, 0.62, 0.18, 0.9], fh: 4.0, par: 1.0 },
  house: { wall: ['#EDEBE4', '#E8DDBF', '#B8BCBC', '#E9DC9C', '#A9B7BF', '#A8B19A', '#F2EFE6', '#9C5C48', '#8C5542', '#D9D2C3'], trim: ['#F4F2EC', '#EFEDE6'], glass: ['#3A4752'], roof: ['#8F8E88'], pitched: ['#4B5157', '#55524D', '#3F4246', '#5E4E44', '#6A6560', '#4E4A47'], win: [3.4, 0.32, 0.3, 0.8], fh: 3.0, par: 0, pitch: 32 },
  frat: { wall: ['#A7654F', '#A7654F', '#9C5C48', '#AA6B54', '#EFEDE6', '#E6DCC2', '#A0614B'], trim: ['#F4F2EC'], glass: ['#36434D'], roof: ['#8F8E88'], pitched: ['#4B5157', '#3F4246', '#55524D'], win: [3.0, 0.36, 0.28, 0.8], fh: 3.4, par: 0, pitch: 30 },
  commercial: { wall: ['#9C5C48', '#8E5A43', '#D9CDB4', '#CFC3A8', '#BDB6A6', '#B49A7A', '#A8A397'], trim: ['#C8C2B4', '#5D6266', '#E2DBC9'], glass: ['#3E4F5C'], roof: ['#8F8E88', '#9A9993'], win: [3.6, 0.5, 0.3, 0.8], fh: 3.8, par: 0.8 },
  industrial: { wall: ['#A7AAA6', '#B8B2A2', '#8F959A', '#C4BBA5', '#9C9F98'], trim: ['#7E837F', '#8F8E88'], glass: ['#4A5660'], roof: ['#9A9994', '#8F8E88'], win: [2.6, 0.42, 0, 1], fh: 4.5, par: 0.4 },
  office: { wall: ['#C9C2B4', '#BEB6A6', '#D4CCBC', '#9C5C48', '#B49A7A', '#A9A49A'], trim: ['#B9B4A8', '#5D6266', '#D8CCAE'], glass: ['#3E4F5C', '#465A6A'], roof: ['#8F8E88'], win: [3.0, 0.5, 0.3, 0.82], fh: 3.6, par: 1.0 },
  church: { wall: ['#915442', '#9C5C48', '#CFC3A6'], trim: ['#D8CCAE'], glass: ['#3A3550', '#2F3D52'], roof: ['#8F8E88'], pitched: ['#4B5157'], win: [4.5, 0.26, 0.15, 0.85], fh: 9.5, par: 0, pitch: 40 },
  shed: { wall: ['#B9B4A8', '#A7AAA6', '#9C5C48', '#C4BBA5'], trim: ['#8F8E88'], glass: ['#3E4F5C'], roof: ['#8F8E88'], win: [3, 0, 0, 0], fh: 3.5, par: 0 },
  canopy: { wall: ['#9DA3A6', '#B9B4A8'], trim: ['#C8C6C0', '#B5B3AD'], glass: ['#3E4F5C'], roof: ['#9DA3A6', '#A9A8A2'], win: [3, 0, 0, 0], fh: 4, par: 0 },
};

// The east side's houses, by year and form (data/eastside_buildings.json). porch: its width as a share of the front, d: its depth,
// piers: brick piers under the posts, lean: the porch roof leans on the house (else a gable of its own), stack: share with a
// chimney, si: whose windows the shader paints.
const HOUSES = {
  w: { wall: ['#EDEBE4', '#E8DDBF', '#C3CACB', '#E6DBAA', '#AEBBC2', '#AEB8A0', '#F2EFE6', '#D9D2C3', '#93A6A3', '#C7A58F'], win: [3.0, 0.3, 0.24, 0.8], porch: 0.8, d: 2.1, lean: 1, stack: 0.5 },      // wood cottages, 1880s to 1940s
  v: { wall: ['#D9CBA8', '#9FB09A', '#8FA3AD', '#C6A79C', '#EFEDE6', '#7F9087', '#B7A58C', '#A8B7C4', '#E3D6B4'], win: [2.6, 0.32, 0.18, 0.84], fh: 3.4, porch: 0.86, d: 2.4, lean: 1, stack: 0.8 },        // Victorian, Inman Park
  b: { wall: ['#8E5340', '#7F4A3A', '#A0654E', '#75483A', '#93604C', '#B9A98C', '#A7AD9C', '#8A5A48'], win: [3.3, 0.42, 0.26, 0.78], porch: 0.62, d: 2.6, piers: 1, stack: 0.8 },                               // bungalows of the 1910s to 1940s
  r: { wall: ['#9C6050', '#A87562', '#8E5A4A', '#B98F78', '#D9D2C3'], win: [3.4, 0.4, 0.34, 0.78], porch: 0.22, d: 1.4, lean: 1, stack: 0.3 },                                                              // 1950s to 1980s
  n: { wall: ['#E6E4DC', '#8C9AA0', '#C6C0AE', '#707C7A', '#A8988A', '#F0EEE8', '#9C5C48', '#B8BFC0', '#5F6B70'], win: [2.8, 0.36, 0.2, 0.82], porch: 0.6, d: 2.0, lean: 1, stack: 0.3 },                  // new, in the old manner
  m: { wall: ['#EDEBE6', '#D6D4CE', '#5B5F62', '#8C8F8E', '#B89A78', '#3E4245', '#C9C5BB'], win: [3.6, 0.62, 0.1, 0.86], roof: ['#B4B2AC', '#A9A8A2'], si: 'office' },                                     // new, flat roofs
  t: { wall: ['#8E5340', '#A0654E', '#B49A7A', '#C9C2B4', '#6F4B40', '#9C5C48', '#D4CCBC'], win: [2.6, 0.42, 0.16, 0.8], fh: 3.2, par: 0.5, si: 'dorm' },                                                   // town houses
};
const HOUSE_T = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'residential', 'cabin', 'static_caravan']);
const SHED_T = new Set(['shed', 'kiosk', 'hut', 'garage', 'garages', 'carport', 'guardhouse', 'booth', 'toilets', 'storage_tank', 'transformer_tower', 'steps']);
const IND_T = new Set(['industrial', 'warehouse', 'hangar', 'manufacture', 'service', 'train_station', 'transportation']);
const COM_T = new Set(['retail', 'commercial', 'supermarket', 'store', 'fast_food', 'retail;apartments']);
const COM_A = new Set(['restaurant', 'fast_food', 'bar', 'cafe', 'bank', 'fuel', 'pharmacy', 'nightclub', 'pub', 'atm']);
// Older GT buildings on and around the Hill: red brick, limestone trim, hipped slate roofs where small.
const HISTORIC_RE = /carnegie|bradley|chapin|william emerson|alumni and faculty|success center|president/i;   // the others are landmarks
const GREEK_RE = /^((alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|omicron|pi|rho|sigma|tau|upsilon|phi|chi|psi|omega)\s*){2,3}$/i;
// The 1960s-70s campus buildings with concrete-banded ribbon windows (others are forced in data.js FIX).
const CONCRETE_RE = /weber space|groseclose|business services|o'keefe gym/i;
const OLD_DORMS_RE =/brown resid|harris resid|cloudman|howell|harrison resid|smith resid/i;
// The Downtown Connector centre line (x by z), from the motorway carriageways in world.json.
const CONN = [[-1300, 542], [-900, 566], [-500, 583], [-300, 595], [-200, 611], [-100, 631], [0, 645], [100, 658], [200, 660], [400, 672], [600, 660], [800, 770], [1000, 1075]];

export async function init(ctx) {
  const { THREE, world, collide, region, due = () => false } = ctx;   // region, due: a region's own run (src/regions/regions.js)
  const t0 = performance.now();
  const resRings = world.areas.filter((a) => a.kind === 'lu_residential').map((a) => a.ring);
  let nearestRoad = roadIndex(world.roads);
  const arch = new Map(), fronts = new Map(), chunks = new Map();
  const partCols = [], partCut = new Map();   // crown-tier colliders and cut main-block tops of parts (added after the loop)
  const tallest = new Map(), partArea = new Map();   // outline id -> height of its tallest part, summed area of its parts
  for (const p of world.buildings) if (p.of) {
    tallest.set(p.of, Math.max(tallest.get(p.of) || 0, p.h)); partArea.set(p.of, (partArea.get(p.of) || 0) + p.area);
  }
  // Parts that cover little of an outline with a height of its own are extras, so the outline is drawn too: the tower
  // behind its mapped canopies (Loews, Lilli, Midtown Center) or the podium under its mapped tower (Omni, Grady).
  for (const b of world.buildings) if (b.hasParts && Math.abs(tallest.get(b.id) - b.h) > 0.1 * b.h && partArea.get(b.id) < 0.75 * b.area) b.hasParts = false;
  // Its lower parts from the ground up are then buried inside it and would only cut through its walls.
  const skip = new Set(world.buildings.filter((p) => { const o = world.byId.get(p.of); return o && !o.hasParts && p.h < o.h && !(p.mh > 0.5); }));
  let K = null;   // look record of the building being written (vertex attributes shared by all its vertices)

  // ------------------------------------------------------------- vertex writer
  // 28 bytes a vertex, as the graphics card gets them: p the place, n the normal folded into two numbers (facadeMaterial unfolds it),
  // k the look (a row of looks) and the surface, uv in centimetres.
  const newBatch = () => ({ p: new Float32Array(3072), n: new Int16Array(2048), k: new Uint16Array(2048), uv: new Int16Array(4096), i: [], nv: 0 });
  // The looks: 16 bytes each (colour, trim, glass, window, facade), in a texture that a region's buildings add theirs to.
  const looks = region ? region.buildings.looks : { data: new Uint8Array(1 << 18), n: 0, tex: { value: null } }, lookOf = new Map();
  const B = new Uint8Array(16), B4 = new Uint32Array(B.buffer);
  let l0 = -1, l1 = 0, l2 = 0, l3 = 0, lookId = 0;
  function look(col) {
    const { trim: t, glass: s, w, f } = K;
    B[0] = col[0]; B[1] = col[1]; B[2] = col[2]; B[3] = f[0]; B[4] = t[0]; B[5] = t[1]; B[6] = t[2]; B[7] = f[1];
    B[8] = s[0]; B[9] = s[1]; B[10] = s[2]; B[11] = f[2]; B[12] = w[0]; B[13] = w[1]; B[14] = w[2]; B[15] = w[3];
    if (B4[0] === l0 && B4[1] === l1 && B4[2] === l2 && B4[3] === l3) return lookId;   // the last vertex's
    const key = `${l0 = B4[0]},${l1 = B4[1]},${l2 = B4[2]},${l3 = B4[3]}`;
    lookId = lookOf.get(key);
    if (lookId === undefined) {
      if (looks.n > 65535) throw new Error('buildings: no free look (aLook is 16 bit)');   // (all regions in: about 46,000)
      lookOf.set(key, (lookId = looks.n++));
      if (looks.n * 16 > looks.data.length) { const a = new Uint8Array(looks.data.length * 2); a.set(looks.data); looks.data = a; }
      looks.data.set(B, lookId * 16);
    }
    return lookId;
  }
  const cm = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 100)));
  function vtx(bt, x, y, z, nx, ny, nz, col, surf, u, v, len, hb) {
    const i = bt.nv++;
    if (i * 3 === bt.p.length) for (const k of ['p', 'n', 'k', 'uv']) { const a = new bt[k].constructor(bt[k].length * 2); a.set(bt[k]); bt[k] = a; }
    bt.p[i * 3] = x; bt.p[i * 3 + 1] = y; bt.p[i * 3 + 2] = z;
    const l = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) || 1, a = nx / l, c = nz / l;
    bt.n[i * 2] = Math.round(32767 * (ny < 0 ? (1 - Math.abs(c)) * (a < 0 ? -1 : 1) : a)); bt.n[i * 2 + 1] = Math.round(32767 * (ny < 0 ? (1 - Math.abs(a)) * (c < 0 ? -1 : 1) : c));
    bt.k[i * 2] = look(col); bt.k[i * 2 + 1] = surf;
    bt.uv[i * 4] = cm(u); bt.uv[i * 4 + 1] = cm(v); bt.uv[i * 4 + 2] = cm(len); bt.uv[i * 4 + 3] = cm(hb);
    return i;
  }
  // Triangle, wound so its geometric normal agrees with (nx, ny, nz): no winding bugs anywhere.
  function tri(bt, a, b, c, nx, ny, nz) {
    const P = bt.p, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
    const vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const d = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz;
    if (d < 0) bt.i.push(a, c, b); else bt.i.push(a, b, c);
  }
  // Vertical walls along a ring (outer rings positive area, holes negative: the normal (dz, -dx) faces out of the
  // solid either way). u runs along each wall from 0 to its length; v is height above the pad.
  function walls(bt, ring, y0, y1, pad, hb, surf, col, flip = false) {
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = ring[i * 2], az = ring[i * 2 + 1], bx = ring[j * 2], bz = ring[j * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05) continue;
      let nx = (bz - az) / len, nz = -(bx - ax) / len;
      if (flip) { nx = -nx; nz = -nz; }
      const a = vtx(bt, ax, y0, az, nx, 0, nz, col, surf, 0, y0 - pad, len, hb);
      const b = vtx(bt, bx, y0, bz, nx, 0, nz, col, surf, len, y0 - pad, len, hb);
      const c = vtx(bt, bx, y1, bz, nx, 0, nz, col, surf, len, y1 - pad, len, hb);
      const d = vtx(bt, ax, y1, az, nx, 0, nz, col, surf, 0, y1 - pad, len, hb);
      tri(bt, a, b, c, nx, 0, nz); tri(bt, a, c, d, nx, 0, nz);
    }
  }
  // Horizontal polygon with holes (earcut), facing up or down.
  function hpoly(bt, ring, holes, y, up, col, surf, pad) {
    const contour = [], hs = [];
    for (let i = 0; i < ring.length; i += 2) contour.push(new THREE.Vector2(ring[i], ring[i + 1]));
    for (const h of holes || []) { const a = []; for (let i = 0; i < h.length; i += 2) a.push(new THREE.Vector2(h[i], h[i + 1])); hs.push(a); }
    const faces = THREE.ShapeUtils.triangulateShape(contour, hs);
    const base = bt.nv, ny = up ? 1 : -1;
    for (const p of contour.concat(...hs)) vtx(bt, p.x, y, p.y, 0, ny, 0, col, surf, p.x, y - pad, 0, 999);
    for (const f of faces) tri(bt, base + f[0], base + f[1], base + f[2], 0, ny, 0);
  }
  // Planar convex polygon ([x, y, z] points), flat normal oriented along `hint`.
  function poly(bt, pts, hint, col, surf, pad, hb = 999) {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const base = bt.nv;
    for (const p of pts) vtx(bt, p[0], p[1], p[2], nx, ny, nz, col, surf, 0, p[1] - pad, 0, hb);
    for (let k = 1; k < pts.length - 1; k++) tri(bt, base, base + k, base + k + 1, nx, ny, nz);
  }
  // Oriented box: centre, unit axis (ax, az), half length along it, half width across, from y0 to y1.
  function box(bt, cx, cz, ax, az, hl, hw, y0, y1, side, sideSurf, top, topSurf, pad) {
    const r = new Float32Array(8);
    [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].forEach(([a, b], i) => { r[i * 2] = cx + ax * a - az * b; r[i * 2 + 1] = cz + az * a + ax * b; });
    if (signedArea(r) < 0) r.set([r[6], r[7], r[4], r[5], r[2], r[3], r[0], r[1]]);
    walls(bt, r, y0, y1, pad, 999, sideSurf, side);
    if (top) hpoly(bt, r, null, y1, true, top, topSurf, pad);
  }

  // ------------------------------------------------------------- classification
  function classify(b) {
    const t = b.type, am = b.amenity, nm = b.name;
    if (b.arch) return b.arch;
    if (t === 'roof' && !(b.part && b.levels >= 4 && !(b.mh > 0.5))) return 'canopy';   // a many-storey 'roof' part on the ground is a solid block
    if (t === 'stadium' || t === 'grandstand') return 'deck';             // open concrete concourses, no glass
    if (t === 'parking' || (am === 'parking' && b.h > 4.5) || /parking (deck|garage)/i.test(nm)) return 'deck';
    if (b.campus && (am === 'social_centre' || am === 'social_center' || GREEK_RE.test(nm))) return 'frat';
    if (am === 'place_of_worship' || t === 'church' || t === 'chapel' || t === 'cathedral') return b.campus ? (b.area < 900 ? 'house' : 'historic') : 'church';
    if (b.part && b.h >= 40 && !b.campus) return 'tower';                  // a slim slice of a tower is no shed
    if (SHED_T.has(t) || b.area < 45) return 'shed';
    if (IND_T.has(t)) return 'industrial';
    if (HOUSE_T.has(t) && b.h <= 14 && !(b.campus && b.area > 700)) return 'house';
    const east = b.cx > connX(b.cz) + 10;
    if (b.h >= 40 && !b.campus) return 'tower';
    if (b.campus) {
      if (t === 'dormitory' || t === 'residential' || t === 'apartments' || am === 'student_accommodation' || /residence|apartments|living center|houses$/i.test(nm)) return 'dorm';
      if (HISTORIC_RE.test(nm)) return 'historic';
      if (east) return b.h >= 40 ? 'tower' : 'techsq';
      if (Math.hypot(b.cx - 245, b.cz - 243) < 175) return 'historic';
      if (b.h >= 40) return 'tower';
      return CONCRETE_RE.test(nm) ? 'concrete' : 'modern';   // GT academic buildings are mostly brick, punched windows
    }
    if (east && b.cx < connX(b.cz) + 430 && b.cz > -480 && b.cz < -40 && b.h < 40) return 'techsq';
    if (east && b.h > 30) return 'tower';
    if (t === 'apartments' || t === 'dormitory' || t === 'hotel') return b.area < 500 && b.h <= 12.5 ? 'house' : 'office';
    if (COM_T.has(t) || COM_A.has(am)) return b.h > 16 ? 'office' : 'commercial';
    if (t !== 'yes') return 'office';
    if (b.area < 400 && resRings.some((r) => inRing(b.cx, b.cz, r))) return 'house';
    return b.h > 16 ? 'office' : 'commercial';
  }

  // Per-building look: colours (sRGB bytes) with a small seeded hue/value spread, window parameters, roof plan.
  function lookFor(b, a, rnd) {
    const S = HOUSES[b.style], L = S ? { ...LOOK.house, ...S } : LOOK[a], o = world.byId.get(b.of) || b;   // a part with no colour of its own takes its outline's
    const color = b.color || o.color, tint = b.glass || o.glass;
    const wall = (color && cssBytes(THREE, color)) || vary(pick(L.wall, rnd), rnd, a === 'tower' ? 0.04 : 0.07);
    const trim = vary(pick(L.trim, rnd), rnd, 0.03);
    const glass = vary(pick(L.glass, rnd), rnd, 0.05);
    const H = b.top - b.pad;
    let fh = L.fh;
    if (b.levels > 0 && a !== 'church') fh = clamp((H - (b.roofH || 0)) / b.levels, 2.7, 5.5);
    if (a === 'church') fh = Math.min(9.9, Math.max(4, H * 0.7));
    let roof = 'flat';
    const rs = b.roof;
    if (/gabled|crosspitched|round|saltbox|gambrel/.test(rs)) roof = 'gable';
    else if (/hipped|mansard|half/.test(rs)) roof = 'hip';
    else if (/pyramid|dome|cone|onion/.test(rs)) roof = 'pyramid';
    else if (!rs && !b.holes) {
      if (a === 'house') roof = b.area < 900 ? (rnd() < 0.55 ? 'hip' : 'gable') : 'flat';
      else if (a === 'frat') roof = rnd() < 0.65 ? 'hip' : 'gable';
      else if (a === 'church') roof = 'gable';
      else if (a === 'historic' && b.area < 1500 && !b.part) roof = 'hip';
      else if (a === 'dorm' && OLD_DORMS_RE.test(b.name) && b.area < 1700) roof = 'hip';
    }
    const pitched = roof !== 'flat';
    let roofCol = b.roofColor && cssBytes(THREE, b.roofColor);
    if (!roofCol) roofCol = vary(pick(pitched ? L.pitched || LOOK.house.pitched : L.roof, rnd), rnd, 0.06);
    const win = b.win || L.win;
    const k = {
      a, wall, trim, glass, roofCol, roof, fh, pitch: L.pitch || 30,
      par: a === 'house' && !S || a === 'shed' || a === 'canopy' || b.area < 120 ? 0 : L.par,
      w: [Math.round((win[0] / 10) * 255), Math.round(win[1] * 255), Math.round(win[2] * 255), Math.round(win[3] * 255)],
      f: [Math.round((Math.min(fh, 9.9) / 10) * 255), Math.floor(rnd() * 256), AI[L.si || a]],
    };
    // aFac.z = archetype | 16 curtain wall | 32 glazed ground floor (a tall lobby on towers)
    if (tint) k.glass = cssBytes(THREE, tint) || k.glass;
    const tall = a === 'tower' || (a === 'office' && H > 30);
    const cw = tall && (b.cw ?? o.cw ?? (a === 'tower' && rnd() < 0.7));
    // the tall lobby only on near-level sites (else it floats over the downhill plinth)
    const glz = (tall && b.pad - b.y0 < 3) || a === 'techsq' || a === 'commercial' || (a === 'modern' && rnd() < 0.45);
    k.cw = cw;
    k.f[2] |= (cw ? 16 : 0) | (glz ? 32 : 0);
    return k;
  }

  // ------------------------------------------------------------- one building
  function build(bt, b, rnd) {
    const k = K, pad = b.pad, top = b.top;
    const yb = b.mh > 0.5 ? b.bottom : b.y0 - 0.5;
    const rings = [b.ring, ...(b.holes || [])];
    if (k.a === 'canopy') {
      const y0 = top - 0.45;
      for (const r of rings) walls(bt, r, y0, top, pad, 999, TRIM, k.trim);
      hpoly(bt, b.ring, b.holes, top, true, k.roofCol, FLAT, pad);
      hpoly(bt, b.ring, b.holes, y0, false, k.trim, TRIM, pad);
      if (b.id === 'w270468871') {   // the lid over Freedom Parkway: piers along its long sides and between the two roadways, 13 m apart
        for (const [x0, z0, n] of [[3252, 1229, 15], [3257, 1242, 15], [3266, 1253, 10]]) for (let i = 0; i < n; i++) {
          const x = x0 + i * 11.8, z = z0 - i * 5.4, y = ctx.heightAt(x, z);
          box(bt, x, z, 0.91, -0.414, 0.5, 0.5, y - 0.5, y0, k.wall, TRIM, null, 0, pad);
          collide.addBox(x, z, 0.5, 0.5, 0.427, { top: y0, bottom: y - 1, id: b.id, walkable: false });
        }
        return;
      }
      const n = b.ring.length / 2;
      if (n <= 12 && top - pad < 12) for (let i = 0; i < n; i++) {
        let x = b.ring[i * 2], z = b.ring[i * 2 + 1];
        const dx = b.cx - x, dz = b.cz - z, d = Math.hypot(dx, dz) || 1;
        x += (dx / d) * 0.4; z += (dz / d) * 0.4;
        box(bt, x, z, 1, 0, 0.12, 0.12, ctx.heightAt(x, z) - 0.3, y0, k.trim, TRIM, null, 0, pad);
      }
      return;
    }
    // Roof plan first: it decides where the walls stop.
    let plan = null;
    if (k.roof !== 'flat' && b.ring.length <= 160) plan = pitchedPlan(b, k);
    const H = top - pad;
    if (plan) {
      const eave = top - plan.rh;
      if (b.levels > 0 && k.a !== 'church') k.f[0] = Math.round(clamp((eave - pad) / b.levels, 2.7, 5.5) * 25.5);   // the storeys share the wall below the eave
      for (const r of rings) walls(bt, r, yb, eave, pad, eave - pad - 0.3, FACADE, k.wall);
      emitPitched(bt, plan, eave, pad);
      if (b.mh > 0.5) hpoly(bt, b.ring, b.holes, yb, false, k.trim, TRIM, pad);
      return plan;
    }
    // Flat roof at the data top (that is where collision puts the walkable roof), parapet above it.
    // Midtown / Downtown towers mapped as one outline (no building:parts) stand on a podium: the tower is the outline
    // set back about 4.5 m above a parking (residential) or 3-storey lobby (office) base.
    const pod = podiumOf(b, k, rnd);
    if (pod) {
      const yp = pad + pod.h, kt = K;
      if (pod.k) K = pod.k;
      flatBlock(bt, b.ring, null, yb, yp, pad, 1.0, K);
      hpoly(bt, b.ring, [pod.ring], yp, true, K.roofCol, FLAT, pad);
      K = kt;
      const st = stepTiers(b, pod.ring, k, top, rnd), yT = st ? st.y0 : top;
      flatBlock(bt, pod.ring, null, yp - 0.3, yT, pad, st ? 1.0 : k.par, k);
      hpoly(bt, pod.ring, null, yT, true, k.roofCol, FLAT, pad);
      collide.remove(b.id);
      collide.addPolygon(b.ring, { top: yp, bottom: b.y0 - 3, id: b.id });
      collide.addPolygon(pod.ring, { top: yT, bottom: yp - 0.5, id: b.id });
      if (st) emitTiers(bt, b, st, k); else roofBoxes(bt, b, pod.ring, k, top, rnd);
      return null;
    }
    // Stepped crowns are cut out of the data height (an architectural height), not stacked on it.
    const st = H > 40 && !b.holes && b.area > 400 && b.ring.length <= 120 && (b.crown || k.a === 'tower') ? stepTiers(b, b.ring, k, top, rnd) : null;
    const yT = st ? st.y0 : top;
    flatBlock(bt, b.ring, b.holes, yb, yT, pad, st ? 1.0 : k.par, k);
    hpoly(bt, b.ring, b.holes, yT, true, k.roofCol, FLAT, pad);
    if (b.mh > 0.5) hpoly(bt, b.ring, b.holes, yb, false, k.trim, TRIM, pad);
    if (st) {
      if (b.of) partCut.set(b.id, yT);
      else { collide.remove(b.id); collide.addPolygon(b.ring, { holes: b.holes, top: yT, bottom: b.mh > 0.5 ? b.bottom : b.y0 - 3, id: b.id }); }
      emitTiers(bt, b, st, k);
    } else if (H > 40 && !b.holes && b.area > 400 && b.ring.length <= 120 && (b.crown || k.a === 'tower')) roofBoxes(bt, b, b.ring, k, top, rnd);
    else if (!b.part && !b.holes && b.area > 1400 && H > 7) roofBoxes(bt, b, b.ring, k, top, rnd);
    else if (b.part && H > 40 && b.area > 400) roofBoxes(bt, b, b.ring, k, top, rnd);
    return null;
  }

  // Facade walls from y0 to top + parapet ph (cornice band at the roof line), parapet inner face and coping.
  function flatBlock(bt, ring, holes, y0, top, pad, ph, k) {
    const H = top - pad, rings = [ring, ...(holes || [])];
    const hb = ph > 0 ? H - 0.35 : H - (k.a === 'house' ? 0.25 : 0.4);
    for (const r of rings) walls(bt, r, y0, top + ph, pad, hb, FACADE, k.wall);
    if (ph > 0) for (const r of rings) {
      const ins = offsetRing(r, 0.3);
      walls(bt, ins, top, top + ph, pad, 999, PLAIN, k.wall, true);
      capRing(bt, r, ins, top + ph, k.trim, pad);
    }
  }

  // Podium under a tower outline: { h (m above pad), ring (the tower, set back), k (podium look or null) } or null.
  function podiumOf(b, k, rnd) {
    const H = b.top - b.pad;
    if (k.a !== 'tower' || b.part || b.holes || b.mh > 0.5 || H < 45 || b.area < 1500 || b.ring.length > 120) return null;
    if (b.cx < connX(b.cz) + 10 || b.cz > 150) return null;   // Midtown only (Downtown is skyline at 1.5 km+)
    const o = obb(b.ring);
    if (!o || o.hw < 15) return null;
    const res = /apartments|residential|dormitory|hotel/.test(b.type);
    if (!res && rnd() < 0.45) return null;   // many office towers meet a plaza with their own glass
    const s = Math.min(4.5, o.hw * 0.25);
    let ring = offsetRing(b.ring, s);
    if (!ringOk(b.ring, ring)) {   // 1-2 m jogs (Mira, Hanover) collapse the miter inset: set back the oriented box instead
      const L = o.hl - s, W = o.hw - s, P = (a, c) => [o.cx + o.ax * a - o.az * c, o.cz + o.az * a + o.ax * c];
      ring = new Float32Array([...P(-L, -W), ...P(L, -W), ...P(L, W), ...P(-L, W)]);
      // inside the outline iff its corners are and no outline vertex pokes into it
      for (let i = 0; i < 8; i += 2) if (!inRing(ring[i], ring[i + 1], b.ring)) return null;
      for (let i = 0; i < b.ring.length; i += 2) {
        const dx = b.ring[i] - o.cx, dz = b.ring[i + 1] - o.cz;
        if (Math.abs(dx * o.ax + dz * o.az) < L && Math.abs(-dx * o.az + dz * o.ax) < W) return null;
      }
    }
    if (!res) return { h: 3 * k.fh + 1.5, ring, k: null };   // the tower look, its lobby on the street
    const pk = lookFor({ ...b, color: '', win: null, levels: 0, glass: '', cw: false }, 'deck', rnd);
    pk.wall = k.cw ? vary('#BDB8AE', rnd, 0.05) : k.wall;
    return { h: 3.2 * (5 + Math.floor(rnd() * 3)) + 0.5, ring, k: pk };   // 5-7 parking levels
  }

  // Stepped crown: 2-3 setback tiers whose top is the data top (FIX crown 'step', or 40% of Midtown towers over 60 m,
  // on the tallest part only; FIX crown 'flat' and Downtown's flat-topped historic towers keep their roofs). { tiers, hs, y0 = where the main block stops } or null.
  function stepTiers(b, ring, k, top, rnd) {
    const midtown = b.cx > connX(b.cz) + 10 && b.cz < 150;
    if (!(top - b.pad > 60 && (b.crown === 'step' || (!b.crown && midtown && b.h >= (tallest.get(b.of) || 0) && rnd() < 0.4)))) return null;
    const o = obb(ring);
    if (!o) return null;
    const n = b.crown === 'step' ? 3 : 2, tiers = [];
    for (let i = 0; i < n; i++) {
      const ri = offsetRing(ring, Math.min(o.hw * 0.12 * (i + 1), 3 * (i + 1)));
      if (!ringOk(ring, ri)) break;
      tiers.push(ri);
    }
    if (!tiers.length) return null;
    const hs = tiers.map((_, i) => k.fh * (i === tiers.length - 1 ? 1.4 : 2));
    return { tiers, hs, y0: top - hs.reduce((a, c) => a + c, 0) };
  }
  function emitTiers(bt, b, st, k) {   // the top tier is the crown: no penthouse above the data top
    let y = st.y0;
    st.tiers.forEach((ri, i) => {
      const yt = y + st.hs[i];
      flatBlock(bt, ri, null, y - 0.3, yt, b.pad, 1.0, k);
      hpoly(bt, ri, null, yt, true, k.roofCol, FLAT, b.pad);
      const o = { top: yt, bottom: y - 0.5, id: b.of || b.id };
      if (b.of) partCols.push([ri, o]); else collide.addPolygon(ri, o);
      y = yt;
    });
  }

  function capRing(bt, outer, inner, y, col, pad) {
    const n = outer.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      poly(bt, [[outer[i * 2], y, outer[i * 2 + 1]], [outer[j * 2], y, outer[j * 2 + 1]], [inner[j * 2], y, inner[j * 2 + 1]], [inner[i * 2], y, inner[i * 2 + 1]]], [0, 1, 0], col, TRIM, pad);
    }
  }

  // Pitched roofs: an oriented-box hip / gable / pyramid when the footprint is close to a rectangle, else a hip made
  // by insetting the outline (validated, else null -> flat). Ridge at b.top, eaves below it.
  function pitchedPlan(b, k) {
    const o = obb(b.ring);
    if (!o) return null;
    const ov = k.a === 'house' ? 0.45 : k.a === 'frat' || k.a === 'historic' ? 0.6 : 0.35;
    const tan = Math.tan((k.pitch * Math.PI) / 180);
    const H = b.top - b.pad;
    const minWall = b.levels > 0 ? b.levels * 3 : k.a === 'house' ? 2.7 : 3.2;
    const fit = (rh) => {
      if (b.roofH > 0.5) rh = b.roofH;   // a tagged roof:height wins over the archetype pitch (Bank of America Plaza: 27 m)
      rh = Math.min(rh, H - minWall);
      return rh >= 1.0 ? rh : H > 4.2 ? Math.min(1.0, H - 2.6) : 0;
    };
    if (b.area / (4 * o.hl * o.hw) >= 0.8) {
      const rh = fit((o.hw + ov) * tan);
      return rh > 0 ? { kind: k.roof, o, ov, rh } : null;
    }
    if (b.ring.length > 120) return null;
    const eaveRing = offsetRing(b.ring, -ov);
    if (ringOk(b.ring, eaveRing)) for (let s = (o.hw + ov) * 0.9, i = 0; i < 4; i++, s *= 0.62) {
      const inner = offsetRing(eaveRing, s);
      if (!ringOk(eaveRing, inner)) continue;
      const rh = fit(s * tan);
      return rh > 0 ? { kind: 'inset', eaveRing, inner, rh, s } : null;
    }
    // President's House by audit: its inset fails, so hip the oriented box. Not a generic rule: on L- and cross-plans
    // the box roof would float a corner over the notch (gate any generic rule on every OBB corner being inside the ring).
    if (b.id === 'w42796721') {
      const rh = fit((o.hw + ov) * tan);
      return rh > 0 ? { kind: k.roof === 'gable' ? 'gable' : k.roof === 'pyramid' ? 'pyramid' : 'hip', o, ov, rh } : null;
    }
    return null;
  }

  function emitPitched(bt, plan, ye, pad) {
    const k = K, rc = k.roofCol, yr = ye + plan.rh;
    if (plan.kind === 'inset') {
      const E = plan.eaveRing, T = plan.inner, n = E.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        poly(bt, [[E[i * 2], ye, E[i * 2 + 1]], [E[j * 2], ye, E[j * 2 + 1]], [T[j * 2], yr, T[j * 2 + 1]], [T[i * 2], yr, T[i * 2 + 1]]], [0, 1, 0], rc, PITCH, pad);
      }
      hpoly(bt, T, null, yr, true, rc, PITCH, pad);
      hpoly(bt, E, null, ye, false, k.trim, TRIM, pad);
      return;
    }
    const o = plan.o, L = o.hl + plan.ov, W = o.hw + plan.ov, ax = o.ax, az = o.az;
    const P = (a, c, y) => [o.cx + ax * a - az * c, y, o.cz + az * a + ax * c];
    const up = [0, 1, 0];
    if (plan.kind === 'gable') {
      const r0 = P(-L, 0, yr), r1 = P(L, 0, yr);
      poly(bt, [P(-L, W, ye), P(L, W, ye), r1, r0], up, rc, PITCH, pad);
      poly(bt, [P(L, -W, ye), P(-L, -W, ye), r0, r1], up, rc, PITCH, pad);
      poly(bt, [P(L, -W, ye), P(L, W, ye), r1], [ax, 0, az], k.wall, FACADE, pad);
      poly(bt, [P(-L, W, ye), P(-L, -W, ye), r0], [-ax, 0, -az], k.wall, FACADE, pad);
    } else {
      const rl = plan.kind === 'pyramid' ? 0 : Math.max(0, L - W);
      const r0 = P(-rl, 0, yr), r1 = P(rl, 0, yr);
      poly(bt, [P(-L, W, ye), P(L, W, ye), r1, r0], up, rc, PITCH, pad);
      poly(bt, [P(L, -W, ye), P(-L, -W, ye), r0, r1], up, rc, PITCH, pad);
      poly(bt, [P(L, W, ye), P(L, -W, ye), r1], up, rc, PITCH, pad);
      poly(bt, [P(-L, -W, ye), P(-L, W, ye), r0], up, rc, PITCH, pad);
    }
    poly(bt, [P(-L, -W, ye), P(L, -W, ye), P(L, W, ye), P(-L, W, ye)], [0, -1, 0], k.trim, TRIM, pad);
  }

  // Mechanical penthouses and boxes on big flat roofs; a stepped crown on towers.
  function roofBoxes(bt, b, ring, k, top, rnd) {
    const o = obb(ring);
    if (!o || b.crown === 'flat') return;
    const col = vary(pick(['#B4B2AC', '#A9AAA6', '#C2C0B8'], rnd), rnd, 0.04);
    const H = top - b.pad;
    if (H > 40) {
      const r = offsetRing(ring, Math.min(o.hw * 0.28, 9));
      const hh = 4 + rnd() * 3;
      if (!b.holes && ring.length <= 200 && ringOk(ring, r)) {
        walls(bt, r, top - 0.5, top + hh, b.pad, 999, BOX, col);
        hpoly(bt, r, null, top + hh, true, k.roofCol, FLAT, b.pad);
        return;
      }
    }
    const count = b.area > 6000 ? 3 : b.area > 2800 ? 2 : 1;
    for (let c = 0; c < count; c++) for (let tries = 0; tries < 5; tries++) {
      const hl = o.hl * (0.1 + 0.12 * rnd()) + 1.2, hw = o.hw * (0.14 + 0.14 * rnd()) + 1.2;
      const ca = (rnd() - 0.5) * 1.6 * Math.max(0, o.hl - hl), cb = (rnd() - 0.5) * 1.2 * Math.max(0, o.hw - hw);
      const cx = o.cx + o.ax * ca - o.az * cb, cz = o.cz + o.az * ca + o.ax * cb;
      let ok = true;
      for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = cx + o.ax * hl * sa - o.az * hw * sb, z = cz + o.az * hl * sa + o.ax * hw * sb;
        if (!inRing(x, z, ring)) { ok = false; break; }
      }
      if (!ok) continue;
      box(bt, cx, cz, o.ax, o.az, hl, hw, top - 0.2, top + 2.2 + rnd() * 2.2, col, BOX, vary('#9A9993', rnd, 0.04), FLAT, b.pad);
      break;
    }
  }

  // Porches on the street side of houses; two-storey white porticos with a pediment on frat row.
  function porch(bt, b, plan) {
    const k = K, frat = k.a === 'frat', S = HOUSES[b.style];
    const q = nearestRoad(b.cx, b.cz, 70);
    if (!q) return;
    let dx = q[0] - b.cx, dz = q[1] - b.cz;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl; dz /= dl;
    const r = b.ring, n = r.length / 2;
    let best = null, bs = 0.55;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ex = r[j * 2] - r[i * 2], ez = r[j * 2 + 1] - r[i * 2 + 1], len = Math.hypot(ex, ez);
      if (len < (frat ? 6 : 3.6)) continue;
      const s = (ez / len) * dx + (-ex / len) * dz + Math.min(len, 16) * 0.012;
      if (s > bs) { bs = s; best = i; }
    }
    if (best === null) return;
    const i = best, j = (i + 1) % n, ax0 = r[i * 2], az0 = r[i * 2 + 1], len = Math.hypot(r[j * 2] - ax0, r[j * 2 + 1] - az0);
    const tx = (r[j * 2] - ax0) / len, tz = (r[j * 2 + 1] - az0) / len, nx = tz, nz = -tx;
    const mx = ax0 + tx * len * 0.5, mz = az0 + tz * len * 0.5;
    const wb = S ? clamp(len * S.porch / 2, 1.1, 5) : Math.min(len * (frat ? 0.31 : 0.36), frat ? 7 : 4.4), D = S?.d ?? (frat ? 3.2 : 2.4);
    const eave = plan ? b.top - plan.rh : b.top;
    const floorY = b.pad + (frat ? 0.65 : 0.5);
    const roofY = Math.min(frat && eave - b.pad > 7.2 ? b.pad + 6.7 : b.pad + 3.0, eave - 0.25);
    if (roofY - floorY < 2.2) return;
    const at = (s, d) => [mx + tx * s + nx * d, mz + tz * s + nz * d];
    let g = Infinity;
    for (const [s, d] of [[-wb, D], [wb, D], [0, D], [-wb, 0.3], [wb, 0.3]]) { const p = at(s, d); g = Math.min(g, ctx.heightAt(p[0], p[1])); }
    const pc = at(0, D / 2);
    if (S) {   // where the house stands at the walk, the steps may not reach into it
      const clear = (d) => { const e = at(0, d + 0.3 * clamp(Math.ceil((floorY - g) / 0.2) - 1, 1, 6)), c = nearestRoad(e[0], e[1], 30); return !c || Math.hypot(c[0] - e[0], c[1] - e[1]) > c[2] + 1.9; };
      const d = [D, 1.3].find(clear);
      return d && front(bt, b, k, S, { at, tx, tz, nx, nz, wb, D: d, g, floorY, roofY: Math.min(b.pad + 2.95, eave - (S.lean ? 0.7 : 0.2)) });
    }
    box(bt, pc[0], pc[1], tx, tz, wb, D / 2, g - 0.3, floorY, frat ? k.trim : hexBytes('#8C5542'), frat ? TRIM : PLAIN, hexBytes('#A49C90'), FLAT, b.pad);
    const nc = frat ? (wb > 4.6 ? 6 : 4) : Math.max(2, Math.round((2 * wb) / 2.6) + 1);
    const cw = frat ? 0.27 : 0.11;
    for (let c = 0; c < nc; c++) {
      const s = -wb + cw + 0.15 + ((2 * wb - 2 * cw - 0.3) * c) / (nc - 1);
      const p = at(s, D - cw - 0.1);
      box(bt, p[0], p[1], tx, tz, cw, cw, floorY, roofY, k.trim, TRIM, null, 0, b.pad);
    }
    const rc = at(0, D / 2 - 0.1);
    if (!frat) {
      box(bt, rc[0], rc[1], tx, tz, wb + 0.15, D / 2 + 0.2, roofY, roofY + 0.22, k.trim, TRIM, k.roofCol, FLAT, b.pad);
    } else {
      const ye = roofY + 0.7, hp = (wb + 0.2) * 0.42;
      box(bt, rc[0], rc[1], tx, tz, wb + 0.2, D / 2 + 0.2, roofY, ye, k.trim, TRIM, k.trim, TRIM, b.pad);
      const P = (s, d, y) => { const p = at(s, d); return [p[0], y, p[1]]; };
      const W = wb + 0.2, d0 = -0.3, d1 = D + 0.1;
      poly(bt, [P(-W, d0, ye), P(-W, d1, ye), P(0, d1, ye + hp), P(0, d0, ye + hp)], [0, 1, 0], k.roofCol, PITCH, b.pad);
      poly(bt, [P(W, d1, ye), P(W, d0, ye), P(0, d0, ye + hp), P(0, d1, ye + hp)], [0, 1, 0], k.roofCol, PITCH, b.pad);
      poly(bt, [P(-W, d1, ye), P(W, d1, ye), P(0, d1, ye + hp)], [nx, 0, nz], k.trim, TRIM, b.pad);
    }
    fronts.set(b.id, { x: mx, z: mz, nx, nz, y: roofY, width: 2 * wb });
  }

  // The front of an east side house: porch with posts, its own roof, steps down to the yard. It all collides.
  function front(bt, b, k, S, { at, tx, tz, nx, nz, wb, D, g, floorY, roofY }) {
    const ang = Math.atan2(-tz, tx), deck = hexBytes('#8D8579'), brick = S.piers ? k.wall : null;
    const put = (s, d, hl, hw, y0, y1, col, surf, top, ts, solid) => {
      const p = at(s, d);
      box(bt, p[0], p[1], tx, tz, hl, hw, y0, y1, col, surf, top, ts, b.pad);
      if (solid) collide.addBox(p[0], p[1], hl, hw, ang, { top: y1, bottom: y0, id: b.id });
    };
    put(0, D / 2, wb, D / 2, g - 0.3, floorY, brick || hexBytes('#9A8F82'), PLAIN, deck, FLAT, true);
    const n = clamp(Math.ceil((floorY - g) / 0.2) - 1, 1, 6), sx = wb > 2 ? (b.cx * 7 % 1 < 0.5 ? -0.4 : 0.4) * wb * (S.lean ? 1 : 0) : 0;
    for (let i = 1; i <= n; i++) put(sx, D + i * 0.3 - 0.15, 0.65, 0.15, g - 0.3, floorY - (i * (floorY - g)) / (n + 1), hexBytes('#A7A196'), PLAIN, hexBytes('#B3ADA2'), FLAT, true);
    const nc = wb < 1.8 ? 2 : Math.max(3, Math.round((2 * wb) / 2.5) + 1);
    for (let c = 0; c < nc; c++) {
      if (S.piers && nc > 3 && c > 0 && c < nc - 1 && c !== 1 && c !== nc - 2) continue;
      const s = -wb + 0.25 + ((2 * wb - 0.5) * c) / (nc - 1), y = S.piers ? floorY + 1 : floorY;
      if (S.piers) put(s, D - 0.25, 0.24, 0.24, floorY, y, k.wall, PLAIN, k.trim, TRIM);
      put(s, D - 0.25, S.piers ? 0.14 : 0.07, S.piers ? 0.14 : 0.07, y, roofY, k.trim, TRIM, null, 0);
    }
    if (nc > 2 && !S.piers) for (const [a, c] of [[-wb + 0.25, sx - 0.7], [sx + 0.7, wb - 0.25]]) if (c - a > 0.5) put((a + c) / 2, D - 0.25, (c - a) / 2, 0.03, floorY + 0.72, floorY + 0.85, k.trim, TRIM, k.trim, TRIM);   // the rail
    const P = (s, d, y) => { const p = at(s, d); return [p[0], y, p[1]]; }, W = wb + 0.25, d1 = D + 0.2, yb = roofY + 0.2;
    put(0, D / 2 + 0.1, W, D / 2 + 0.1, roofY, yb, k.trim, TRIM, null, 0, true);
    if (S.lean) {
      poly(bt, [P(-W, 0, yb + 0.45), P(W, 0, yb + 0.45), P(W, d1, yb), P(-W, d1, yb)], [0, 1, 0], k.roofCol, PITCH, b.pad);
      for (const e of [-1, 1]) poly(bt, [P(e * W, 0, yb), P(e * W, d1, yb), P(e * W, 0, yb + 0.45)], [tx * e, 0, tz * e], k.trim, TRIM, b.pad);
    } else {
      const hp = W * 0.45;
      for (const e of [-1, 1]) poly(bt, [P(e * W, -0.3, yb), P(e * W, d1, yb), P(0, d1, yb + hp), P(0, -0.3, yb + hp)], [tx * e, 1, tz * e], k.roofCol, PITCH, b.pad);
      poly(bt, [P(-W, d1, yb), P(W, d1, yb), P(0, d1, yb + hp)], [nx, 0, nz], k.trim, TRIM, b.pad);
    }
    const c = at(0, 0);
    fronts.set(b.id, { x: c[0], z: c[1], nx, nz, y: roofY, width: 2 * wb });
  }
  function chimney(bt, b, plan, rnd) {
    const o = plan.o, s = rnd() < 0.5 ? -1 : 1, q = plan.kind === 'gable' ? 0.75 : 0.35, x = o.cx + o.ax * o.hl * q * s - o.az * o.hw * 0.3, z = o.cz + o.az * o.hl * q * s + o.ax * o.hw * 0.3;
    box(bt, x, z, o.ax, o.az, 0.45, 0.32, b.top - plan.rh, b.top + 0.7, hexBytes('#7C4A3C'), PLAIN, hexBytes('#4A4440'), FLAT, b.pad);
  }

  // Small untagged structures got a generic 9-19 m height in the bake (no height, no levels): make them sheds and
  // keep collision in step.
  function fixTiny(b) {
    if (b.levels || b.part || b.type !== 'yes' || b.area >= 150 || /tower/i.test(b.name)) return;
    if (Math.abs(b.h - Math.min(9 + Math.sqrt(b.area) / 6, 19)) > 0.35) return;
    b.h = b.area < 60 ? 3.2 : 4.6;
    b.top = b.pad + b.h;
    collide.remove(b.id);
    collide.addPolygon(b.ring, { holes: b.holes, top: b.top, bottom: b.y0 - 3, id: b.id });
  }

  // Pitched roofs: walls stop at the eave and terraces follow the slope (steps <= 0.45 m, within rh / (2N)), so roofs are
  // walkable where they are drawn instead of at the ridge height. Same remove-then-add as fixTiny; parts with an outline
  // get a plain prism at their own top after the build loop.
  function stepRoof(b, plan) {
    const ye = b.top - plan.rh, N = Math.min(20, Math.max(2, Math.ceil(plan.rh / 0.45)));
    const bottom = b.type === 'roof' ? b.top - 0.8 : b.mh > 0.5 ? b.bottom : b.y0 - 3;
    collide.remove(b.id);
    collide.addPolygon(b.ring, { holes: b.holes, top: ye, bottom, id: b.id });
    if (region && plan.o) {   // one shape with a slope: the east side has 4,000 houses
      const p = plan.o, l = p.hl + plan.ov, w = p.hw + plan.ov;
      collide.addBox(p.cx, p.cz, l, w, Math.atan2(-p.az, p.ax), { top: b.top, bottom: ye - 0.1, id: b.id, rise: { x: p.cx, z: p.cz, ax: p.ax, az: p.az, l, w, r: plan.kind === 'gable' ? l : plan.kind === 'pyramid' ? 0 : Math.max(0, l - w), y: ye } });
      return;
    }
    for (let s = 1; s <= N; s++) {
      const q = 1 - (s - 0.5) / N, o = { top: ye + (plan.rh * s) / N, bottom: ye, id: b.id };
      if (plan.kind === 'inset') { const r = offsetRing(plan.eaveRing, plan.s * (1 - q)); if (ringOk(plan.eaveRing, r)) collide.addPolygon(r, o); continue; }
      const p = plan.o, L = p.hl + plan.ov, W = p.hw + plan.ov;
      const hl = plan.kind === 'gable' ? L : plan.kind === 'pyramid' ? L * q : L - W + W * q;
      collide.addBox(p.cx, p.cz, hl, W * q, Math.atan2(-p.az, p.ax), o);
    }
  }

  // ------------------------------------------------------------- shared walls
  // OSM often draws two buildings (a tower and its podium, two parts of one block) with an outer wall on the same line
  // facing the same way, so the two facades lie in one plane and flicker through each other (Midtown, Sam Nunn). An
  // exact duplicate is drawn once (skip, above). Otherwise the lower building (the smaller on a tie) has just those walls moved 1 m
  // into its own footprint: inside the taller one they are hidden, past it they read as a shallow recess; its other
  // walls stay put, so nothing it abuts opens a gap. Of three on one line the lowest moves 2 m. The world's rings are left as they are.
  // ponytail: 1 m separates the planes out to about 2 km; split the shared wall intervals if it flickers further out.
  const shifted = new Map();
  {
    const drawn = world.buildings.filter((b) => !ctx.suppress.has(b.id) && !b.hasParts && !(b.of && ctx.suppress.has(b.of)));
    for (const b of drawn) fixTiny(b);
    const E = [], CS = 4, grid = new Map();
    for (const b of drawn) {
      const r = b.ring, n = r.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x0 = r[i * 2], z0 = r[i * 2 + 1], x1 = r[j * 2], z1 = r[j * 2 + 1], L = Math.hypot(x1 - x0, z1 - z0);
        if (L < 0.8) continue;
        const e = E.push({ b, i, x0, z0, x1, z1, nx: (z1 - z0) / L, nz: -(x1 - x0) / L, lo: b.bottom ?? b.pad, hi: b.top }) - 1;
        for (let gx = Math.floor(Math.min(x0, x1) / CS); gx <= Math.floor(Math.max(x0, x1) / CS); gx++)
          for (let gz = Math.floor(Math.min(z0, z1) / CS); gz <= Math.floor(Math.max(z0, z1) / CS); gz++) {
            const k = gx * 100000 + gz;
            if (!grid.has(k)) grid.set(k, []);
            grid.get(k).push(e);
          }
      }
    }
    const same = (a, b) => a.ring.length === b.ring.length && Math.abs(a.top - b.top) < 0.1 && a.ring.every((v, i) => Math.abs(v - b.ring[i]) < 0.05);
    const pairs = [];   // [the lower edge, the one it makes way for]
    for (const c of grid.values()) for (let p = 0; p < c.length; p++) for (let q = p + 1; q < c.length; q++) {
      const A = E[c[p]], B = E[c[q]];
      if (A.b === B.b || skip.has(A.b) || skip.has(B.b) || A.nx * B.nx + A.nz * B.nz < 0.995) continue;
      if (Math.abs((B.x0 - A.x0) * A.nx + (B.z0 - A.z0) * A.nz) > 0.12 || Math.abs((B.x1 - A.x0) * A.nx + (B.z1 - A.z0) * A.nz) > 0.12) continue;
      const tx = -A.nz, tz = A.nx, s1 = (A.x1 - A.x0) * tx + (A.z1 - A.z0) * tz, t0 = (B.x0 - A.x0) * tx + (B.z0 - A.z0) * tz, t1 = (B.x1 - A.x0) * tx + (B.z1 - A.z0) * tz;
      if (Math.min(Math.max(0, s1), Math.max(t0, t1)) - Math.max(Math.min(0, s1), Math.min(t0, t1)) < 1) continue;
      if (Math.min(A.hi, B.hi) - Math.max(A.lo, B.lo) < 0.5) continue;
      if (same(A.b, B.b)) { skip.add(B.b); continue; }
      pairs.push(A.hi < B.hi || (A.hi === B.hi && A.b.area < B.b.area) ? [A, B] : [B, A]);
    }
    const moves = new Map(), dist = (e) => moves.get(e.b)?.get(e.i) || 0;   // building -> edge index -> metres to move in
    pairs.sort(([a], [b]) => b.hi - a.hi || b.b.area - a.b.area);   // from the top down: the one it makes way for is in its place
    for (const [lo, hi] of pairs) {
      if (skip.has(lo.b) || skip.has(hi.b)) continue;
      if (!moves.has(lo.b)) moves.set(lo.b, new Map());
      moves.get(lo.b).set(lo.i, Math.max(dist(lo), dist(hi) + 1));
    }
    for (const [b, set] of moves) {
      if (skip.has(b)) continue;
      const r = b.ring, n = r.length / 2;
      const nIn = (i) => { const j = (i + 1) % n, dx = r[j * 2] - r[i * 2], dz = r[j * 2 + 1] - r[i * 2 + 1], L = Math.hypot(dx, dz) || 1; return [-dz / L, dx / L]; };
      for (const d of [1, 0.4, 0.15]) {   // less where the walls are short; 2 x one is never another
        const out = new Float32Array(r);
        for (let i = 0; i < n; i++) {
          const pe = (i + n - 1) % n, d0 = d * (set.get(pe) || 0), d1 = d * (set.get(i) || 0);
          if (!d0 && !d1) continue;
          // the point d0 in from the previous edge's line and d1 in from the next one's (only one moves along the other)
          const [ax, az] = nIn(pe), [bx, bz] = nIn(i), det = ax * bz - az * bx;
          let px, pz;
          if (Math.abs(det) > 0.2) { px = (d0 * bz - d1 * az) / det; pz = (ax * d1 - bx * d0) / det; }
          else { const [cx, cz] = d0 ? [ax, az] : [bx, bz]; px = cx * (d0 || d1); pz = cz * (d0 || d1); }
          out[i * 2] += px; out[i * 2 + 1] += pz;
        }
        if (ringOk(r, out)) { shifted.set(b, out); break; }
      }
    }
  }

  // ------------------------------------------------------------- build all
  for (let b of world.buildings) {
    if (due()) await ctx.rest();
    if (ctx.suppress.has(b.id)) { arch.set(b.id, classify(b)); continue; }
    if (skip.has(b)) { arch.set(b.id, classify(b)); continue; }
    if (!b.hasParts) fixTiny(b);
    if (shifted.has(b)) b = { ...b, ring: shifted.get(b) };
    const a = classify(b);
    arch.set(b.id, a);
    if (b.hasParts || (b.of && ctx.suppress.has(b.of))) continue;
    const rnd = rng(hashStr(b.of || b.id));   // the parts of one building share one look
    K = lookFor(b, a, rnd);
    // What a region draws itself is in meshes of its own here (far[n]), shown until the region is.
    const inR = region ? -1 : regionOf(b.cx, b.cz);
    const s = region ? 900 : Math.hypot(b.cx, b.cz) < 800 ? 450 : 1100;   // chunk size in m: smaller ones draw more calls, bigger ones more triangles
    const key = `${inR < 0 ? '' : `far${inR}:`}${s}:${Math.floor(b.cx / s)}:${Math.floor(b.cz / s)}`;
    let bt = chunks.get(key);
    if (!bt) chunks.set(key, (bt = newBatch()));
    try {
      const plan = build(bt, b, rnd);
      if (plan && !(b.part && b.of)) stepRoof(b, plan);
      const S = HOUSES[b.style];
      if (S ? S.porch && !(b.style === 'n' && rnd() < 0.2) : (a === 'frat' || (a === 'house' && rnd() < 0.75)) && !b.part && b.area > 60) porch(bt, b, plan);
      if (S?.stack > rnd() && plan?.o) chimney(bt, b, plan, rnd);
    } catch (e) { ctx.report(`buildings ${b.id}`, e); }
  }
  // Multi-part outlines: main.js gives the outline one prism at its own top; give each part its own height instead.
  const partsOf = new Map();
  for (const p of world.buildings) if (p.of) { if (!partsOf.has(p.of)) partsOf.set(p.of, []); partsOf.get(p.of).push(p); }
  for (const [oid, ps] of partsOf) {
    const o = world.byId.get(oid);
    if (!o || ctx.suppress.has(oid)) continue;
    if (o.hasParts) collide.remove(oid);
    for (const p of ps) if (!ctx.suppress.has(p.id) && !skip.has(p)) collide.addPolygon(p.ring, { holes: p.holes, top: partCut.get(p.id) ?? p.top, bottom: arch.get(p.id) === 'canopy' ? p.top - 0.8 : p.mh > 0.5 ? p.bottom : o.y0 - 3, id: oid });
  }
  for (const [r, o] of partCols) if (!ctx.suppress.has(o.id)) collide.addPolygon(r, o);

  // ------------------------------------------------------------- meshes
  const mat = region ? region.buildings.mat : facadeMaterial(ctx, looks.tex), far = RECTS.map(() => []);
  lookOf.clear();
  looks.tex.value?.dispose();
  looks.tex.value = new THREE.DataTexture(looks.data.slice(0, Math.ceil(looks.n / 256) * 4096), 1024, Math.ceil(looks.n / 256));   // 256 looks a row
  looks.tex.value.needsUpdate = true;
  looks.tex.value.onUpdate = (t) => { t.image.data = null; };
  const group = new THREE.Group();
  let tris = 0;
  for (const [key, bt] of chunks) {
    chunks.delete(key);   // (ctx.buildings' closures would otherwise keep the build arrays alive)
    if (!bt.i.length) continue;
    if (due()) await ctx.rest();
    const g = new THREE.BufferGeometry(), n = bt.nv;
    g.setAttribute('position', new THREE.BufferAttribute(bt.p.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(bt.n.slice(0, n * 2), 2, true));
    g.setAttribute('aLook', new THREE.BufferAttribute(bt.k.slice(0, n * 2), 2));
    g.setAttribute('aUV', new THREE.BufferAttribute(bt.uv.slice(0, n * 4), 4));
    g.setIndex(bt.nv > 65535 ? new THREE.Uint32BufferAttribute(bt.i, 1) : new THREE.Uint16BufferAttribute(bt.i, 1));
    g.computeBoundingSphere();
    // static: drop the JS arrays once they are on the GPU (nothing reads them later; a lost GL context reloads the page)
    for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(function () { this.array = null; });
    const m = new THREE.Mesh(g, mat);
    m.matrixAutoUpdate = false;
    group.add(m);
    if (key.startsWith('far')) far[+key[3]].push(m);
    tris += bt.i.length / 3;
  }
  nearestRoad = null;
  ctx.addLayer('buildings', group);
  ctx.castShadow(group);
  const joined = [];   // the regions' ctx.buildings
  ctx.buildings = {
    mat, looks, far, join(n, b) { joined[n] = b; },
    archetypeOf: (id) => arch.get(id) || joined.reduce((v, b) => v || b.archetypeOf(id), null),
    frontOf: (id) => fronts.get(id) || joined.reduce((v, b) => v || b.frontOf(id), null),   // street-facing porch of a house / frat: {x, z, nx, nz, y, width}
    stats: { chunks: group.children.length, tris, ms: Math.round(performance.now() - t0) },
  };
  return {};
}

// ------------------------------------------------------------- the facade material
function facadeMaterial(ctx, uLooks) {
  // uRich: brick courses, window reveals and sky reflections. Skipped on Low, and on phones below High. (A uniform: to
  // compile the other shader when the preset changes would stop the game.)
  const rich = () => (ctx.quality.name === 'low' || (ctx.isTouch && ctx.quality.name !== 'high') ? 0 : 1), uRich = { value: rich() };
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    uniforms: { uRich, uLooks },
    vertexPars: /* glsl */ `
attribute vec2 aLook; attribute vec4 aUV; uniform sampler2D uLooks;
varying vec3 vTrim; varying vec3 vGlass; varying vec4 vWin; varying vec4 vFac; varying vec4 vUV;`,
    vertexMain: /* glsl */ `
objectNormal = vec3(normal.x, 1.0 - abs(normal.x) - abs(normal.y), normal.y);
if (objectNormal.y < 0.0) objectNormal.xz = (1.0 - abs(objectNormal.zx)) * vec2(normal.x < 0.0 ? -1.0 : 1.0, normal.y < 0.0 ? -1.0 : 1.0);
int lk = int(aLook.x + 0.5);
ivec2 lp = ivec2((lk & 255) * 4, lk >> 8);
vec4 l0 = texelFetch(uLooks, lp, 0), l1 = texelFetch(uLooks, lp + ivec2(1, 0), 0), l2 = texelFetch(uLooks, lp + ivec2(2, 0), 0);   // colour, trim, glass; facade in the w
vColor = pow(l0.rgb, vec3(2.2));
vTrim = pow(l1.rgb, vec3(2.2));
vGlass = pow(l2.rgb, vec3(2.2));
vWin = texelFetch(uLooks, lp + ivec2(3, 0), 0); vWin.x *= 10.0;
vFac = vec4(l0.w * 10.0, l1.w, floor(l2.w * 255.0 + 0.5), aLook.y);
vUV = aUV * 0.01;`,
    fragmentPars: /* glsl */ `
uniform float uRich;
varying vec3 vTrim; varying vec3 vGlass; varying vec4 vWin; varying vec4 vFac; varying vec4 vUV;
// per archetype: share of windows lit at night, base course height (m)
const float LIT[15] = float[15](0.32, 0.38, 0.3, 0.55, 0.0, 0.36, 0.42, 0.42, 0.55, 0.5, 0.06, 0.36, 0.3, 0.0, 0.0);
const float BASEH[15] = float[15](0.95, 0.6, 0.8, 0.8, 0.25, 0.35, 0.6, 0.55, 0.75, 0.45, 0.4, 0.7, 0.9, 0.3, 0.0);
// 1 inside [a, b], antialiased over aa
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
// line of half width hw at distance d; fades out when thinner than a pixel
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }`,
    fragmentMain: /* glsl */ `
float sf = vFac.w, seed = vFac.y;
int code = int(vFac.z + 0.5), si = code & 15;          // archetype | 16 curtain wall | 32 glazed ground floor
bool cwF = (code & 16) != 0, glz = (code & 32) != 0;
float u = vUV.x, v = vUV.y, L = vUV.z, Hb = vUV.w;
vec3 wallC = vColor;
if (sf < 0.5) {
  // ---------------- facade
  float fh = max(vFac.x, 2.5);
  float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
  float baseH = BASEH[si];
  albedo = wallC * mix(0.84, 1.05, smoothstep(0.0, max(Hb, 8.0), v));
  albedo *= 0.93 + 0.14 * vnoise(vec2(u * 0.55 + seed * 97.0, v * 0.4 + seed * 41.0));
  vec3 wall0 = albedo, Tn = vec3(-n.z, 0.0, n.x), Vd = vWorld - uCamPos;   // Tn: the wall's own right hand, +u
  float dist = max(length(Vd), 0.01);
  Vd /= dist;
  // red walls: running bond up close, 3-brick tone blocks further off. Both keep the wall's average colour, and each
  // fades before it is finer than a few pixels on either axis (oblique walls squeeze u first). Reds have r/b 3.8 and up,
  // buff and cream 2.5 and down: those stay plain, mortar would not show on them.
  float qu = L > 0.0 ? u : dot(vWorld, Tn), aq = max(fwidth(qu), 1e-4);   // gable ends carry no u
  if (uRich > 0.5 && max(av / 0.2032, aq / 0.61) < 0.8 && wallC.r > 3.2 * wallC.b && luma(wallC) < 0.4) {
    float kB = 1.0 - smoothstep(0.12, 0.32, max(av / 0.0677, aq / 0.2032));
    float kT = 1.0 - smoothstep(0.3, 0.8, max(av / 0.2032, aq / 0.61));
    vec2 tb = vec2(qu / 0.61, v / 0.2032), bb = vec2(qu / 0.2032, v / 0.0677);
    tb.x += 0.5 * mod(floor(tb.y), 2.0); bb.x += 0.5 * mod(floor(bb.y), 2.0);
    vec2 jd = (0.5 - abs(fract(bb) - 0.5)) * vec2(0.2032, 0.0677);
    float joint = max(thin(jd.x, 0.005, aq), thin(jd.y, 0.005, av));
    albedo *= 1.0 + 0.14 * kT * (hash2(floor(tb) + floor(seed * 91.0)) - 0.5) + 0.26 * kB * (hash2(floor(bb)) - 0.5);
    albedo += (vec3(0.38, 0.34, 0.30) - wall0) * 0.55 * (joint - 0.19) * kB;
  }
  vec3 wallA = albedo;
  float bay = vWin.x;
  float nb = max(1.0, floor(L / bay + 0.5));
  float bw = max(L / nb, 0.05);   // gable ends have L = 0: no windows, no NaN
  float bx = u / bw, bi = floor(bx);
  float fx = (bx - bi - 0.5) * bw;
  // towers: a 5.4 m glazed lobby storey, the floor grid starts above it
  float LH = (glz && (si == 5 || si == 11)) ? 5.4 : 0.0;
  float vf = LH > 0.0 ? v - LH + fh : v;
  float fi = floor(vf / fh);
  float fy = vf - fi * fh;
  float ww = 0.5 * vWin.y * bw;
  float sill = vWin.z * fh, head = vWin.w * fh;
  float wallId = floor(L * 3.7) * 17.0 + floor(seed * 251.0);
  bool curtain = cwF || (si == 1 && L > 18.0 && hash2(vec2(floor(L * 4.7), seed * 255.0)) < 0.06);
  float winM = 0.0;              // glass mask for night lights
  // Window cells smaller than a few pixels fade to their average colour and glow: no shimmer on far facades.
  float rk = uRich * (1.0 - smoothstep(60.0, 110.0, dist));   // window reveals fade out as they get thinner than a pixel
  float fine = smoothstep(1.6, 4.5, min(bw / au, fh / av));
  vec3 avgC = wallA;
  float avgW = 0.0;
  vec2 cell = vec2(bi + wallId, fi + floor(seed * 113.0)), pane = cell;
  float officeK = (si == 1 || si == 5 || si == 6 || si == 11 || si == 2) ? 1.0 : 0.0;

  if (si == 4) {
    // parking deck: concrete rails and slab edges, dark open floors, columns at each bay
    float open = inside(fy, fi < 0.5 ? 0.3 : 1.05, fh - 0.32, av) * inside(abs(fx), -1.0, 0.5 * bw - 0.28, au) * inside(v, 0.0, Hb, av) * step(2.0, L);
    vec3 dark = vec3(0.028, 0.03, 0.034) + wallC * 0.05 * smoothstep(fh - 0.32, 1.05, fy);
    albedo = mix(albedo, dark, open);
    avgC = mix(wallA, vec3(0.03), 0.5 * step(2.0, L));
    emissive += vec3(1.0, 0.78, 0.45) * 0.11 * mix(0.5, open * (0.6 + 0.4 * hash2(cell)), fine) * uNight * step(2.0, L);
  } else if (curtain) {
    // curtain wall: vertical mullions, a spandrel at each floor line, glass brightening with height
    float zone = inside(v, baseH, Hb, av) * step(2.0, L);
    float mull = thin(abs(abs(fx) - 0.5 * bw), 0.045, au);
    mull = max(mull, thin(abs(fract(bx / 3.0 + 1.0 / 6.0) - 0.5) * 3.0 * bw, 0.11, au) * 0.85);   // pier every 3rd mullion
    float spand = inside(fy, -0.05, 0.6, av);
    float trans = thin(abs(fy - 0.62), 0.025, av);
    float h1 = hash2(vec2(floor(bx * 0.5) + wallId, fi + floor(seed * 113.0)));
    vec3 g = vGlass * (0.8 + 0.12 * h1 + 0.35 * clamp(fy / fh, 0.0, 1.0)) + uHorizon * 0.06 * smoothstep(0.0, 90.0, v);
    vec3 c = mix(g, g * 0.62 + vTrim * 0.04, spand);
    c = mix(c, vTrim * 0.8, max(mull, trans));
    albedo = mix(albedo, c, zone);
    winM = zone * (1.0 - spand) * (1.0 - mull);
    cell = vec2(floor(bx * 0.5) + wallId, fi + floor(seed * 113.0));
    avgC = mix(wallA, vGlass * 0.9 + uHorizon * 0.06 * smoothstep(0.0, 90.0, v), zone);
    avgW = zone * 0.8;
  } else {
    // punched / ribbon windows
    float voff = LH > 0.0 ? LH - fh : 0.0;
    float rowOk = step(fi * fh + head + voff, Hb - 0.15) * step(baseH + 0.05, fi * fh + sill + voff) * step(1.5, L) * step(0.01, vWin.y);
    if (glz && LH == 0.0 && fi < 0.5 && Hb > 3.4) {                    // storefront / glazed ground floor
      sill = 0.45; head = min(fh - 0.55, 3.2); ww = 0.5 * bw - 0.28;
      rowOk = step(1.5, L);
    }
    if (si == 10 || si == 12) {                                         // clerestory band / tall church windows
      fi = 0.0; fy = v;
      sill = si == 10 ? Hb - 2.2 : 1.6; head = si == 10 ? Hb - 1.0 : Hb - 1.0;
      rowOk = step(3.4, Hb) * step(1.5, L);
      cell = vec2(bi + wallId, floor(seed * 113.0));
    }
    float paneW = (si == 7 || si == 8) ? 0.55 : si == 0 ? 0.62 : si == 12 ? 0.34 : 1.15;
    float frameW = (si == 7 || si == 8) ? 0.08 : 0.05;
    float win = inside(abs(fx), -1.0, ww, au) * inside(fy, sill, head, av) * rowOk;
    float frame = inside(abs(fx), -1.0, ww + frameW, au) * inside(fy, sill - frameW, head + frameW, av) * rowOk - win;
    bool cased = si == 0 || si == 3 || si == 7 || si == 8 || si == 12;   // stone or painted casing, else a dark metal frame
    vec3 frameC = cased ? vTrim : vTrim * 0.32;
    // the glass sits RD behind the wall face: (gx, gy) is where the view ray meets it, outside the opening it meets
    // the reveal. Walking the same depth toward the sun gives the shadow the reveal throws on the glass.
    float gx = fx, gy = fy, inG = 1.0, sunIn = 1.0, sash = 0.0;
    if (rk > 0.0) {
      const float RD = 0.14;
      float vd = RD * rk / max(-dot(Vd, n), 0.15), sn = dot(uSunDir, n), sd = RD * rk / max(sn, 0.1);
      gx += vd * dot(Vd, Tn); gy += vd * Vd.y;
      inG = mix(1.0, inside(abs(gx), -1.0, ww, au) * inside(gy, sill, head, av), rk);
      sunIn = inside(abs(gx + sd * dot(uSunDir, Tn)), -1.0, ww, max(au, 0.03)) * inside(gy + sd * uSunDir.y, -1.0, head, max(av, 0.03));
      sunIn = 1.0 - 0.5 * rk * (1.0 - sunIn) * smoothstep(0.0, 0.15, sn);
      sash = rk * max(thin(abs(abs(gx) - ww), 0.06, au), thin(min(abs(gy - sill), abs(gy - head)), 0.06, av));
    }
    if (!cased) frame *= 1.0 - rk;                                     // metal frames go back with the glass
    float np = max(1.0, floor(2.0 * ww / paneW + 0.5));
    float pw = 2.0 * ww / np;
    pane = cell + vec2(37.0 * floor((gx + ww) / pw), 0.0);
    float mull = max(sash, thin(abs(fract((gx + ww) / pw + 0.5) - 0.5) * pw, 0.03, au));
    float tk = (si == 7 || si == 8) ? 0.5 : (si == 0 || si == 12) ? 0.68 : -1.0;
    float trans = tk > 0.0 ? thin(abs(gy - mix(sill, head, tk)), 0.03, av) : 0.0;
    float wy = clamp((gy - sill) / max(head - sill, 0.05), 0.0, 1.0);
    float hc = hash2(cell);
    vec3 g = vGlass * (0.84 + 0.24 * hc) * (0.78 + 0.3 * wy) + uHorizon * 0.04 * smoothstep(0.0, 40.0, v);
    if (si == 12) g *= vec3(0.8 + 0.5 * hash2(cell + 3.0), 0.75 + 0.4 * hash2(cell + 9.0), 1.0);
    g *= 1.0 - 0.45 * (1.0 - rk) * smoothstep(0.84, 1.0, wy);         // far off: a painted head shadow instead of the reveal
    float blind = step(0.8, hc) * step(1.0 - wy, 0.15 + 0.45 * hash2b(cell));
    g = mix(g, vec3(0.3, 0.28, 0.24), blind * 0.35);
    vec3 c = mix(g, frameC, max(mull, trans)) * sunIn;
    c = mix(gy > head ? wall0 * 0.42 : gy < sill ? (cased ? vTrim : wall0) * 0.95 : wall0 * 0.62, c, inG);   // head, sill, jamb
    if (si == 2) {                                                     // 60s-70s: concrete slab band over each window row
      float spd = inside(fy, head + 0.02, fh + 0.12, av) * inside(v, baseH + 1.0, Hb, av) * step(1.5, L);
      albedo = mix(albedo, vTrim * (0.94 + 0.1 * vnoise(vec2(u, v) * 0.8)), spd);
    }
    if (si == 0 || si == 3) {                                          // limestone lintels and sills
      float lw = ww + 0.14;
      float lint = inside(abs(fx), -1.0, lw, au) * inside(fy, head + frameW, head + frameW + 0.3, av) * rowOk;
      float sl = inside(abs(fx), -1.0, lw - 0.04, au) * inside(fy, sill - frameW - 0.1, sill - frameW, av) * rowOk;
      albedo = mix(albedo, vTrim, max(lint, sl));
      if (si == 0) albedo = mix(albedo, vTrim, inside(v, fh - 0.12, fh + 0.22, av) * step(fh * 1.6, Hb) * step(1.5, L));
    }
    if (si == 7 || si == 8) {
      // painted siding (light walls) and dark shutters on some houses
      float sid = step(0.3, luma(wallC));
      albedo *= 1.0 - sid * 0.1 * (1.0 - smoothstep(0.0, 0.3, fract(v / 0.2))) * min(1.0, 0.012 / av);
      float shw = max(ww * 0.55, 0.3);
      float sh = inside(abs(fx), ww + frameW + 0.02, ww + frameW + shw, au) * inside(fy, sill - frameW, head + frameW, av) * rowOk * step(0.45, fract(seed * 7.31));
      albedo = mix(albedo, vec3(0.026, 0.04, 0.032), sh);
    }
    if (si == 9 && Hb > 4.2) albedo = mix(albedo, vTrim, inside(v, min(fh, 3.9) - 0.6, min(fh, 3.9) - 0.05, av) * step(1.5, L));   // sign band
    if (si == 10) albedo *= 0.94 + 0.06 * smoothstep(0.2, 0.5, abs(fract(u / 0.3) - 0.5) * 2.0) * min(1.0, 0.015 / au);   // ribbed metal
    albedo = mix(albedo, c, win);
    albedo = mix(albedo, frameC, clamp(frame, 0.0, 1.0));
    winM = win * inG * (1.0 - max(mull, trans * rk)) * (1.0 - blind * 0.6);
    avgW = (2.0 * ww / bw) * clamp((head - sill) / fh, 0.0, 1.0) * rowOk;
    avgC = mix(wallA, vGlass * 0.9, avgW);
  }
  // tower lobby: tall storefront glass, dark mullions and transom, a metal fascia band; warm glow at night
  float lz = 0.0, lglow = 0.0;
  if (LH > 0.0 && L > 3.0) {
    lz = 1.0 - inside(v, LH, 1e6, av);
    float nb2 = max(1.0, floor(L / 1.8 + 0.5)), bw2 = L / nb2;
    float lm = max(thin(abs(fract(u / bw2 + 0.5) - 0.5) * bw2, 0.05, au), thin(abs(v - 3.4), 0.04, av));
    float gl = inside(v, 0.3, LH - 0.85, av);
    pane = mix(pane, vec2(floor(u / bw2) + wallId, step(3.4, v)), step(v, LH));
    vec3 sg = vGlass * 0.5 + vec3(0.02, 0.024, 0.026);
    vec3 fas = vTrim * 0.28;
    vec3 lc = mix(fas, mix(sg, vec3(0.03), lm), gl);
    albedo = mix(albedo, lc, lz);
    avgC = mix(avgC, mix(fas, sg, 0.75), lz);
    lglow = lz * gl * (1.0 - lm);
  }
  albedo = mix(avgC, albedo, fine);
  // the sky in the glass, every pane tilted a hair differently, over a dark tree line; gone in the far haze
  float gm = uRich * mix(mix(avgW, winM, fine), mix(0.6, lglow, fine), lz) * exp(-0.003 * dist) * smoothstep(700.0, 450.0, dist) * (1.0 - 0.85 * uNight);
  if (gm > 0.01) {
    float th = hash2(pane);
    vec3 R = reflect(Vd, normalize(n + (Tn * (th - 0.5) + vec3(0.0, fract(th * 15.94) - 0.5, 0.0)) * 0.05 * rk));
    vec3 sky = mix(horizonColor(R), uSkyMid, smoothstep(0.0, 0.5, R.y));
    sky = mix(uHorizon * 0.22, sky, smoothstep(0.03, 0.10, R.y + 0.05 * vnoise(vec2(u, v) * 0.35)));
    float fr = 1.0 - clamp(dot(R, n), 0.0, 1.0);
    fr *= fr;
    gm *= 0.10 + 0.75 * fr * fr;
    albedo *= 1.0 - gm;
    emissive += sky * gm;
  }
  // base course, cornice / parapet band with its shadow line, ground contact
  vec3 baseC = mix(vTrim, wallC, 0.4) * 0.68;
  albedo = mix(albedo, v < 0.0 ? wallA * 0.9 : baseC, 1.0 - inside(v, baseH, 1e6, av));   // below the pad: brick lower storeys, not a plinth
  albedo = mix(albedo, vTrim * (0.96 + 0.07 * vnoise(vec2(u, v) * 0.7)), inside(v, Hb, 1e6, av));
  albedo *= 1.0 - 0.3 * inside(v, Hb - 0.16, Hb, av);
  shadeK *= mix(0.74, 1.0, smoothstep(-0.6, 2.4, v));
  // night: a share of windows lit warm (offices partly cool), as emissive so it survives fog
  float lit = step(hash2b(cell * 1.37 + 11.0), LIT[si]);
  float hw = hash2(cell + 7.0);
  vec3 wc = mix(mix(vec3(1.0, 0.52, 0.22), vec3(1.0, 0.76, 0.46), hw), vec3(0.8, 0.87, 1.0), step(0.76, hw) * officeK);
  wc *= 0.78 + 0.32 * clamp(fy / fh, 0.0, 1.0);     // ceiling light: a little brighter toward the head
  // far away: pairs of bays lit together (still sparkles on the skyline), then a dim average
  vec2 cc = floor(cell / vec2(2.0, 1.0));
  float fineC = smoothstep(1.6, 4.5, min(2.0 * bw / au, fh / av));
  float farLit = mix(LIT[si] * 0.3, step(hash2b(cc * 1.37 + 3.0), LIT[si]) * (0.45 + 0.3 * hash2(cc + 5.0)), fineC) * avgW;
  emissive += wc * mix(farLit, lit * winM * (0.34 + 0.42 * hash2(cell + 23.0)), fine) * uNight * (1.0 - lz);
  emissive += vec3(1.0, 0.74, 0.44) * 0.42 * mix(0.75, lglow, fine) * lz * uNight;
} else if (sf < 1.5) {
  // ---------------- plain wall (parapet insides)
  albedo = wallC * 0.9 * (0.93 + 0.14 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.2));
} else if (sf < 2.5) {
  // ---------------- trim: copings, soffits, columns, porticos
  albedo = vTrim * (0.95 + 0.08 * vnoise(vWorld.xz * 0.5 + vWorld.y * 0.3));
} else if (sf < 3.5) {
  // ---------------- flat roof membrane / gravel
  albedo = wallC * (0.86 + 0.2 * fbm3(vWorld.xz * 0.11 + seed * 61.0));
  float sx = vWorld.x / 1.83;
  albedo *= 1.0 - 0.07 * thin(abs(fract(sx + 0.5) - 0.5) * 1.83, 0.03, max(fwidth(vWorld.x), 1e-4));
} else if (sf < 4.5) {
  // ---------------- pitched roof: slate / shingle courses
  float c = vWorld.y / 0.14;
  float ac = max(fwidth(c), 1e-4);
  float row = smoothstep(0.0, 0.3, fract(c));
  albedo = wallC * (0.84 + 0.14 * mix(0.75, row, min(1.0, 0.3 / ac))) * (0.9 + 0.18 * vnoise(vWorld.xz * 0.9 + seed * 31.0));
} else {
  // ---------------- rooftop penthouse / box: louvre bands
  float c = v / 0.22;
  albedo = wallC * (0.9 + 0.1 * mix(0.5, smoothstep(0.0, 0.4, fract(c)), min(1.0, 0.3 / max(fwidth(c), 1e-4))));
}
`,
  });
  ctx.on('quality', () => { uRich.value = rich(); });
  return mat;
}

// ------------------------------------------------------------- helpers
function connX(z) {
  if (z <= CONN[0][0]) return CONN[0][1];
  for (let i = 1; i < CONN.length; i++) {
    if (z <= CONN[i][0]) { const [z0, x0] = CONN[i - 1], [z1, x1] = CONN[i]; return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0); }
  }
  return CONN[CONN.length - 1][1];
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];
const hexBytes = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// Seeded spread: value +-amt, a little warmer or cooler.
function vary(h, r, amt) {
  const c = hexBytes(h), k = 1 + (r() - 0.5) * 2 * amt, w = (r() - 0.5) * amt * 0.5;
  return [c[0] * (k + w), c[1] * k, c[2] * (k - w)].map((x) => Math.max(0, Math.min(255, Math.round(x))));
}
// OSM colour tags (hex or CSS names) -> sRGB bytes, or null.
function cssBytes(THREE, s) {
  const c = new THREE.Color();
  if (!/^#[0-9a-f]{3,6}$/i.test(s) && !THREE.Color.NAMES[s.toLowerCase()]) return null;
  c.setStyle(s.toLowerCase());
  return hexBytes('#' + c.getHexString());
}
function signedArea(r) {
  let a = 0;
  const n = r.length / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; }
  return a * 0.5;
}
function inRing(x, z, r) {
  let ins = false;
  const n = r.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
// Minimum-area rectangle over the ring's edge directions: centre, long axis (ax, az), half length, half width.
function obb(r) {
  const n = r.length / 2;
  let best = null;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    let ux = r[j * 2] - r[i * 2], uz = r[j * 2 + 1] - r[i * 2 + 1];
    const l = Math.hypot(ux, uz);
    if (l < 0.5) continue;
    ux /= l; uz /= l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let k = 0; k < n; k++) {
      const x = r[k * 2], z = r[k * 2 + 1], a = x * ux + z * uz, b = -x * uz + z * ux;
      if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b;
    }
    const area = (a1 - a0) * (b1 - b0);
    if (!best || area < best.area) best = { area, ux, uz, a0, a1, b0, b1 };
  }
  if (!best) return null;
  const { ux, uz, a0, a1, b0, b1 } = best;
  const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
  const o = { cx: ux * ca - uz * cb, cz: uz * ca + ux * cb, ax: ux, az: uz, hl: (a1 - a0) / 2, hw: (b1 - b0) / 2 };
  if (o.hw > o.hl) Object.assign(o, { ax: -uz, az: ux, hl: o.hw, hw: o.hl });
  return o;
}
// Miter offset of a ring: d > 0 moves into the solid (works for outer rings and holes alike), d < 0 outwards.
function offsetRing(r, d) {
  const n = r.length / 2, out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, q = (i + 1) % n, x = r[i * 2], z = r[i * 2 + 1];
    let e0x = x - r[p * 2], e0z = z - r[p * 2 + 1], e1x = r[q * 2] - x, e1z = r[q * 2 + 1] - z;
    const l0 = Math.hypot(e0x, e0z) || 1, l1 = Math.hypot(e1x, e1z) || 1;
    e0x /= l0; e0z /= l0; e1x /= l1; e1z /= l1;
    let mx = -e0z - e1z, mz = e0x + e1x;
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-6) { mx = -e0z; mz = e0x; } else { mx /= ml; mz /= ml; }
    const c = Math.max(mx * -e0z + mz * e0x, 0.34);
    out[i * 2] = x + (mx * d) / c; out[i * 2 + 1] = z + (mz * d) / c;
  }
  return out;
}
// An offset ring is usable when every edge keeps its direction and the ring does not cross itself.
function ringOk(a, b) {
  const n = a.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ex = a[j * 2] - a[i * 2], ez = a[j * 2 + 1] - a[i * 2 + 1], fx = b[j * 2] - b[i * 2], fz = b[j * 2 + 1] - b[i * 2 + 1];
    if (ex * fx + ez * fz <= 0.02) return false;
  }
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    if (segsCross(b, i, (i + 1) % n, j, (j + 1) % n)) return false;
  }
  return true;
}
function segsCross(r, i0, i1, j0, j1) {
  const ax = r[i0 * 2], az = r[i0 * 2 + 1], bx = r[i1 * 2], bz = r[i1 * 2 + 1];
  const cx = r[j0 * 2], cz = r[j0 * 2 + 1], dx = r[j1 * 2], dz = r[j1 * 2 + 1];
  const d1 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d2 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  const d3 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d4 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  return d1 * d2 < 0 && d3 * d4 < 0;
}
// Nearest point on a street (not footways or service lanes) within maxD of (x, z): [x, z] or null.
function roadIndex(roads) {
  const KEEP = new Set(['residential', 'tertiary', 'secondary', 'primary', 'unclassified', 'living_street', 'trunk', 'pedestrian', 'tertiary_link', 'secondary_link', 'primary_link']);
  const C = 40, grid = new Map();
  for (const r of roads) {
    if (!KEEP.has(r.kind) || r.tunnel) continue;
    const p = r.pts;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const s = [p[i], p[i + 1], p[i + 2], p[i + 3], r.width / 2];
      for (let x = Math.floor(Math.min(s[0], s[2]) / C); x <= Math.floor(Math.max(s[0], s[2]) / C); x++)
        for (let z = Math.floor(Math.min(s[1], s[3]) / C); z <= Math.floor(Math.max(s[1], s[3]) / C); z++) {
          const k = x * 100003 + z;
          let a = grid.get(k);
          if (!a) grid.set(k, (a = []));
          a.push(s);
        }
    }
  }
  return (x, z, maxD) => {
    let best = null, bd = maxD * maxD;
    const R = Math.ceil(maxD / C);
    const cx = Math.floor(x / C), cz = Math.floor(z / C);
    for (let i = cx - R; i <= cx + R; i++) for (let j = cz - R; j <= cz + R; j++) {
      for (const s of grid.get(i * 100003 + j) || []) {
        const vx = s[2] - s[0], vz = s[3] - s[1], l2 = vx * vx + vz * vz;
        const t = l2 > 0 ? clamp(((x - s[0]) * vx + (z - s[1]) * vz) / l2, 0, 1) : 0;
        const qx = s[0] + vx * t, qz = s[1] + vz * t, d = (qx - x) ** 2 + (qz - z) ** 2;
        if (d < bd) { bd = d; best = [qx, qz, s[4]]; }
      }
    }
    return best;
  };
}
