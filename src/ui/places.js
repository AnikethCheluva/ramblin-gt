// Named places for the HUD place line, place banners, map labels and Tech Scan targets.
// A uniform grid (CSR arrays) answers "smallest named place under (x, z)" without allocating.
//   const P = createPlaces(ctx); P.addLandmarks(); P.query(x, z) -> sets P.best / P.imp (indices into P.list, or -1)

const GREEK = {
  alpha: 'Α', beta: 'Β', gamma: 'Γ', delta: 'Δ', epsilon: 'Ε', zeta: 'Ζ', eta: 'Η', theta: 'Θ', iota: 'Ι', kappa: 'Κ',
  lambda: 'Λ', mu: 'Μ', nu: 'Ν', xi: 'Ξ', omicron: 'Ο', pi: 'Π', rho: 'Ρ', sigma: 'Σ', tau: 'Τ', upsilon: 'Υ', phi: 'Φ',
  chi: 'Χ', psi: 'Ψ', omega: 'Ω',
};
// "Sigma Nu" -> "ΣΝ"; '' for anything that is not a chapter name.
export function greekLetters(name) {
  const w = String(name || '').trim().split(/\s+/);
  if (w.length < 2 || w.length > 4) return '';
  let s = '';
  for (const x of w) { const g = GREEK[x.toLowerCase()]; if (!g) return ''; s += g; }
  return s;
}
const SORORITIES = new Set(['Alpha Chi Omega', 'Alpha Delta Chi', 'Alpha Delta Pi', 'Alpha Gamma Delta', 'Alpha Omicron Pi', 'Alpha Phi',
  'Alpha Xi Delta', 'Kappa Alpha Theta', 'Phi Mu', 'Zeta Tau Alpha']);

// Districts from the real streets, local metres [x0, z0, x1, z1].
const TECH_SQUARE = [640, -400, 935, -50];   // Spring St to West Peachtree St, 4th St to 6th St
const MIDTOWN = [650, -2720, 2760, 372];     // east of the Downtown Connector, north of North Avenue, to Monroe Dr
// East-side neighbourhoods (the city's, outlines simplified; the smallest place under a point wins). The Eastside Trail parts Midtown
// and the Old Fourth Ward from the rest.
const TRAIL = [2666, -813, 2764, -670, 2891, -454, 2957, -233, 3019, 100, 3046, 224, 3086, 360, 3125, 458, 3257, 652, 3389, 806, 3478, 970, 3489, 1157, 3450, 1292, 3350, 1430, 3101, 1658, 3002, 1884, 2967, 2095, 2946, 2242, 2979, 2340];
const trail = (a, b) => TRAIL.slice(a * 2, b * 2 + 2), back = (a, b) => trail(a, b).reduce((o, v, i, t) => (i & 1 ? o : [v, t[i + 1], ...o]), []);
const EAST_SIDE = [
  ['Midtown', [2400, -813, ...trail(0, 4), 3024, 130, 2400, 130]],                                          // to the trail, north of Ponce de Leon Ave
  ['Old Fourth Ward', [1400, 130, 3024, 130, ...trail(5, 18), 1400, 2340]],                                // Piedmont Ave to the trail, down to DeKalb Ave
  ['Virginia-Highland', [2760, -2720, 4280, -2720, 4280, 92, 3250, 92, 3110, 118, 3024, 130, ...back(0, 4)]],
  ['Poncey-Highland', [3024, 130, 3110, 118, 3250, 92, 4280, 92, 4280, 600, 4145, 619, 3600, 900, 3489, 1130, ...back(5, 10)]],   // Ponce to Freedom Parkway
  ['Inman Park', [3489, 1130, 3600, 900, 4145, 619, 4280, 600, 4280, 2360, 3100, 2360, ...back(11, 18)]],   // Freedom Parkway to the rail line
  ['Cabbagetown', [2390, 2430, 3230, 2430, 3230, 2640, 2390, 2640]],                                       // south of the rail line, Boulevard to Pearl St
  ['Reynoldstown', [3230, 2430, 4280, 2430, 4280, 2640, 3230, 2640]],                                      // and on to the east
];
// West-side neighbourhoods (approximate street boxes). The OSM 'Atlantic Station' area is landuse (skipped below) and
// Home Park has none. Points inside the GT campus polygon stay Georgia Tech (offCampus, see contains).
const WEST_SIDE = [
  ['Atlantic Station', [-560, -2300, 470, -1640]],   // Northside Dr side to the Connector, 16th St to 20th St
  ['Home Park', [-900, -1290, -130, -830]],          // Northside Dr / Hemphill Ave to State St / Atlantic Dr, 14th St to campus
];
const IMPORTANT_AREAS = new Set(['grass', 'pitch', 'plaza', 'stadium', 'track', 'sports', 'wood']);
const BTYPE = {
  dormitory: 'Residence hall', university: 'Academic building', college: 'Academic building', house: 'House', apartments: 'Apartments',
  residential: 'Residential', commercial: 'Commercial', office: 'Offices', retail: 'Retail', hotel: 'Hotel', church: 'Church',
  parking: 'Parking deck', stadium: 'Stadium', sports_centre: 'Sports', hospital: 'Hospital', school: 'School', industrial: 'Industrial',
};
const CELL = 32;

export function inRing(r, x, z) {
  let inside = false;
  const n = r.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function near(r, x, z, m) {
  const n = r.length >> 1, m2 = m * m;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = r[j * 2], az = r[j * 2 + 1], vx = r[i * 2] - ax, vz = r[i * 2 + 1] - az, l2 = vx * vx + vz * vz;
    let t = l2 > 0 ? ((x - ax) * vx + (z - az) * vz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = ax + vx * t - x, dz = az + vz * t - z;
    if (dx * dx + dz * dz < m2) return true;
  }
  return false;
}
function ringArea(r) {
  let a = 0;
  const n = r.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i++) a += r[j * 2] * r[i * 2 + 1] - r[i * 2] * r[j * 2 + 1];
  return Math.abs(a) / 2;
}

export function createPlaces(ctx) {
  const W = ctx.world, T = W.terrain, list = [];
  const campusRings = (W.campus || []).filter((r) => r.length >= 6);
  const inCampus = (x, z) => campusRings.some((r) => inRing(r, x, z));

  function polyPlace(o, polys, margin = 0) {
    let minx = Infinity, minz = Infinity, maxx = -Infinity, maxz = -Infinity, area = 0;
    for (const rings of polys) {
      const r = rings[0];
      for (let i = 0; i < r.length; i += 2) {
        if (r[i] < minx) minx = r[i]; if (r[i] > maxx) maxx = r[i];
        if (r[i + 1] < minz) minz = r[i + 1]; if (r[i + 1] > maxz) maxz = r[i + 1];
      }
      area += ringArea(r);
      for (let h = 1; h < rings.length; h++) area -= ringArea(rings[h]);
    }
    return Object.assign({
      type: 'poly', polys, margin, minx: minx - margin, minz: minz - margin, maxx: maxx + margin, maxz: maxz + margin,
      area: Math.max(1, area + margin * 2 * (maxx - minx + maxz - minz)), cx: (minx + maxx) / 2, cz: (minz + maxz) / 2,
      sub: '', facts: null, important: false,
    }, o);
  }
  const boxPlace = (o, [x0, z0, x1, z1]) => Object.assign({ type: 'box', minx: x0, minz: z0, maxx: x1, maxz: z1, area: (x1 - x0) * (z1 - z0), cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, sub: '', facts: null }, o);
  function circlesPlace(o, c) {
    let minx = Infinity, minz = Infinity, maxx = -Infinity, maxz = -Infinity, area = 0, sx = 0, sz = 0;
    for (let i = 0; i < c.length; i += 3) {
      minx = Math.min(minx, c[i] - c[i + 2]); maxx = Math.max(maxx, c[i] + c[i + 2]);
      minz = Math.min(minz, c[i + 1] - c[i + 2]); maxz = Math.max(maxz, c[i + 1] + c[i + 2]);
      area += Math.PI * c[i + 2] * c[i + 2] * 0.6; sx += c[i]; sz += c[i + 1];
    }
    const n = c.length / 3;
    return Object.assign({ type: 'circles', c, minx, minz, maxx, maxz, area, cx: sx / n, cz: sz / n, sub: '', facts: null }, o);
  }

  // Campus, districts.
  for (const a of W.areas) {
    if (a.kind === 'campus' && a.name === 'Georgia Tech') list.push(polyPlace({ name: 'Georgia Tech', kind: 'campus', important: true, sub: 'Atlanta, Georgia' }, [[a.ring, ...(a.holes || [])]]));
  }
  const techSquare = boxPlace({ name: 'Tech Square', kind: 'district', important: true, sub: 'Midtown Atlanta', key: 'tech_square' }, TECH_SQUARE);
  const midtown = boxPlace({ name: 'Midtown', kind: 'district', important: true, sub: 'Atlanta, Georgia' }, MIDTOWN);
  list.push(techSquare, midtown);
  for (const [name, ring] of EAST_SIDE) list.push(polyPlace({ name, kind: 'district', important: true, sub: 'Atlanta, Georgia' }, [[Float32Array.from(ring)]]));
  for (const [name, box] of WEST_SIDE) list.push(boxPlace({ name, kind: 'district', important: true, sub: 'Atlanta, Georgia', offCampus: true }, box));

  // Named areas (lawns, fields, plazas...). On-campus green spaces and fields are important (banners).
  const areaByName = new Map();
  for (const a of W.areas) {
    if (!a.name || a.kind === 'campus' || a.kind === 'parking' || a.kind.startsWith('lu_')) continue;
    const p = polyPlace({ name: a.name, kind: 'area', open: true }, [[a.ring, ...(a.holes || [])]]);
    p.important = IMPORTANT_AREAS.has(a.kind) && inCampus(p.cx, p.cz);
    p.sub = p.important ? 'Georgia Tech' : '';
    list.push(p);
    areaByName.set(a.name.toLowerCase(), p);
  }

  // Named buildings, with a little margin so a door counts. Greek houses get their letters and make Frat Row.
  const greekCircles = [];
  for (const b of W.buildings) {
    if (!b.name || (ctx.suppress.has(b.id) && !ctx.named.has(b.id)) || (b.part && b.of)) continue;
    const letters = greekLetters(b.name);
    const p = polyPlace({
      name: b.name, kind: letters ? 'greek' : 'building', letters, id: b.id, y0: b.pad, y1: b.top, levels: b.levels, campus: b.campus,
      sub: letters ? (SORORITIES.has(b.name) ? 'Sorority house' : 'Fraternity house') : BTYPE[b.type] || '',
    }, [[b.ring, ...(b.holes || [])]], 6);
    p.cx = b.cx; p.cz = b.cz;
    list.push(p);
    if (letters && b.campus) greekCircles.push(b.cx, b.cz, 46);
  }
  const fratRow = greekCircles.length
    ? circlesPlace({ name: 'Frat Row', kind: 'district', important: true, sub: `${greekCircles.length / 3} Greek houses`, key: 'frat_row' }, new Float32Array(greekCircles))
    : null;
  if (fratRow) list.push(fratRow);

  // Landmarks (call once they are built): their replaced OSM footprints, else their group's box, else a circle.
  const _box = new ctx.THREE.Box3();
  function addLandmarks() {
    const gone = new Set([...ctx.landmarks.values()].flatMap((L) => L.meta?.replaces || []));   // far versions a region has taken the place of
    for (const [key, L] of ctx.landmarks) {
      if (gone.has(key)) continue;
      const m = L.meta || {};
      const name = m.name || key, facts = Array.isArray(m.facts) && m.facts.length ? m.facts : null;
      // Named parts without their own OSM ring (meta.names: [{ name, sub, ring: [x, z, ...], open }]). open: a trail or a park, which
      // streets run through: on one of them its name counts (ui.js, placeLines).
      for (const n of m.names || []) list.push(polyPlace({ name: n.name, kind: 'building', sub: n.sub || '', open: n.open }, [[new Float32Array(n.ring)]], n.open ? 1 : 6));
      // Its buildings keep their own names (see the building loop); showName also labels the landmark itself.
      if (m.keepNames && key !== 'frat_row' && !m.showName) continue;
      if (key === 'tech_square' || key === 'frat_row') {
        const d = key === 'tech_square' ? techSquare : fratRow;
        if (d) { d.facts = facts; d.lm = key; }
        continue;
      }
      // meta.minor: modelled in detail but an ordinary building to the UI (no landmark banner, title orbit or highlight).
      const kind = m.minor ? 'building' : 'landmark', important = !m.minor;
      const same = areaByName.get(name.toLowerCase());
      if (same) { Object.assign(same, { kind, important, facts, lm: key, sub: (facts && facts[0]) || same.sub || 'Georgia Tech' }); continue; }
      const o = { name, kind, important, facts, lm: key, sub: (facts && facts[0]) || 'Georgia Tech' };
      const polys = [];
      for (const id of m.osmIds || []) { const b = W.byId.get(id); if (b && !(b.part && b.of)) polys.push([b.ring, ...(b.holes || [])]); }
      let p = null;
      if (polys.length) p = polyPlace(o, polys, 8);
      else if (L.group) {
        _box.setFromObject(L.group);
        if (!_box.isEmpty() && _box.max.x - _box.min.x < 450 && _box.max.z - _box.min.z < 450) p = boxPlace(o, [_box.min.x - 6, _box.min.z - 6, _box.max.x + 6, _box.max.z + 6]);
      }
      const a = m.anchor;
      if (!p && a && (a[0] || a[1] || key === 'tech_green')) p = circlesPlace(o, new Float32Array([a[0], a[1], 40]));
      if (!p) continue;
      if (a) { p.cx = a[0]; p.cz = a[1]; }
      list.push(p);
      // Anchor outside every outline (plaza or forecourt in front of the building): add a 25 m circle there too,
      // so standing at the landmark still gives its banner. Map labels and scan targets skip these aliases.
      if (a && polys.length && !contains(p, a[0], a[1])) list.push(Object.assign(circlesPlace({ ...o }, new Float32Array([a[0], a[1], 25])), { alias: true }));
    }
    rebuild();
  }

  // ---------------------------------------------------------------- grid
  const nx = Math.ceil((T.xMax - T.x0) / CELL) + 1, nz = Math.ceil((T.zMax - T.z0) / CELL) + 1;
  const ci = (x) => Math.max(0, Math.min(nx - 1, Math.floor((x - T.x0) / CELL)));
  const cj = (z) => Math.max(0, Math.min(nz - 1, Math.floor((z - T.z0) / CELL)));
  let start = new Int32Array(nx * nz + 1), items = new Int32Array(0);
  function rebuild() {
    const count = new Int32Array(nx * nz + 1);
    for (const p of list) for (let j = cj(p.minz); j <= cj(p.maxz); j++) for (let i = ci(p.minx); i <= ci(p.maxx); i++) count[j * nx + i + 1]++;
    for (let k = 1; k < count.length; k++) count[k] += count[k - 1];
    start = count.slice();
    items = new Int32Array(count[count.length - 1]);
    list.forEach((p, idx) => { for (let j = cj(p.minz); j <= cj(p.maxz); j++) for (let i = ci(p.minx); i <= ci(p.maxx); i++) items[count[j * nx + i]++] = idx; });
  }
  rebuild();

  function contains(p, x, z) {
    if (x < p.minx || x > p.maxx || z < p.minz || z > p.maxz) return false;
    if (p.type === 'box') return !(p.offCampus && inCampus(x, z));
    if (p.type === 'circles') {
      const c = p.c;
      for (let i = 0; i < c.length; i += 3) { const dx = x - c[i], dz = z - c[i + 1]; if (dx * dx + dz * dz < c[i + 2] * c[i + 2]) return true; }
      return false;
    }
    for (let k = 0; k < p.polys.length; k++) {
      const rings = p.polys[k];
      let inside = false;
      for (let h = 0; h < rings.length; h++) if (inRing(rings[h], x, z)) inside = !inside;
      if (inside || (p.margin > 0 && near(rings[0], x, z, p.margin))) return true;
    }
    return false;
  }

  const P = {
    list, best: -1, imp: -1, fratRow, techSquare, midtown, addLandmarks, contains,
    query(x, z) {
      P.best = -1; P.imp = -1;
      if (x < T.x0 || z < T.z0 || x > T.xMax || z > T.zMax) return;
      const c = cj(z) * nx + ci(x);
      let ba = Infinity, ia = Infinity;
      for (let k = start[c]; k < start[c + 1]; k++) {
        const i = items[k], p = list[i];
        if (p.area >= ba && (!p.important || p.area >= ia)) continue;
        if (!contains(p, x, z)) continue;
        if (p.area < ba) { ba = p.area; P.best = i; }
        if (p.important && p.area < ia) { ia = p.area; P.imp = i; }
      }
    },
  };
  return P;
}
