// The campus map in the game palette, drawn from ctx.world as Path2D layers cut into 300 m tiles.
//   art.raster      1 px/m canvas over the core, painted once: the minimap blits a rotated crop of it each frame
//   art.draw(...)   full map: the raster while zoomed out (fast, crisp at 1 device px/m), vector tiles when zoomed in
// Colours are opaque so features that sit in several tiles can be drawn twice without showing it.

export const MAP_COL = {
  bg: '#062440', lawn: '#1d4b3e', wood: '#1a4535', pitch: '#235a3c', track: '#5f3b37', water: '#2b6886', plaza: '#0f3354',
  parking: '#0b2c4a', path: '#2e4f6d', road: '#617a90', major: '#7f97ab', motorway: '#8b7f55', bld: '#163c60', campusBld: '#2a5d8b',
  greek: '#7b6e46', landmark: '#B3A369', campus: '#B3A369', rail: '#4b5157',
};
const AREA = { grass: 'lawn', playground: 'lawn', wood: 'wood', pitch: 'pitch', sports: 'pitch', stadium: 'pitch', track: 'track', water: 'water',
  plaza: 'plaza', bridge: 'plaza', sand: 'plaza', dirt: 'plaza', parking: 'parking' };
const FILLS = ['parking', 'plaza', 'lawn', 'wood', 'pitch', 'track', 'water'];
const BLDS = ['bld', 'campusBld', 'greek', 'landmark'];
const ROAD = { // kind -> [layer, width m]
  motorway: ['motorway', 16], motorway_link: ['motorway', 7], trunk: ['major', 13], trunk_link: ['major', 7], primary: ['major', 12],
  secondary: ['major', 11], tertiary: ['road', 9], tertiary_link: ['road', 6], unclassified: ['road', 7], residential: ['road', 7],
  service: ['road', 4.5], pedestrian: ['path', 5], footway: ['path', 2.2], path: ['path', 1.8], cycleway: ['path', 2.2], steps: ['path', 2.2],
  rail: ['rail', 1.5],
};
const STROKE_ORDER = ['rail', 'path', 'road', 'major', 'motorway'];
const TILE = 300;

export function createMapArt(world, isLandmarkId, isGreek, extraPaths = [], RK = 1) {
  const tiles = new Map();
  const strokes = new Map();   // `${layer}|${width}` -> {layer, w}
  function each(x0, z0, x1, z1, fn) {
    for (let i = Math.floor(x0 / TILE); i <= Math.floor(x1 / TILE); i++) for (let j = Math.floor(z0 / TILE); j <= Math.floor(z1 / TILE); j++) {
      const k = i * 4096 + j;
      let t = tiles.get(k);
      if (!t) tiles.set(k, (t = { x0: i * TILE, z0: j * TILE, p: new Map() }));
      fn(t);
    }
  }
  const pathOf = (t, key) => { let p = t.p.get(key); if (!p) t.p.set(key, (p = new Path2D())); return p; };
  function bbox(r) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < r.length; i += 2) { if (r[i] < x0) x0 = r[i]; if (r[i] > x1) x1 = r[i]; if (r[i + 1] < z0) z0 = r[i + 1]; if (r[i + 1] > z1) z1 = r[i + 1]; }
    return [x0, z0, x1, z1];
  }
  function ring(p, r) { if (r.length < 6) return; p.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]); p.closePath(); }
  function line(p, r) { p.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]); }
  function addPoly(key, r, holes) {
    const [x0, z0, x1, z1] = bbox(r);
    each(x0, z0, x1, z1, (t) => { const p = pathOf(t, key); ring(p, r); if (holes) for (const h of holes) ring(p, h); });
  }

  for (const a of world.areas) { const k = AREA[a.kind]; if (k) addPoly(k, a.ring, a.holes); }
  for (const r of world.roads) {
    const d = ROAD[r.kind];
    if (!d || r.tunnel || r.pts.length < 4) continue;
    const key = `${d[0]}|${d[1]}`;
    if (!strokes.has(key)) strokes.set(key, { layer: d[0], w: d[1], key });
    const [x0, z0, x1, z1] = bbox(r.pts);
    each(x0, z0, x1, z1, (t) => line(pathOf(t, key), r.pts));
  }
  for (const pts of extraPaths) {   // landmark-drawn paths OSM lacks (the BeltLine)
    const key = 'path|4.3';
    if (!strokes.has(key)) strokes.set(key, { layer: 'path', w: 4.3, key });
    const [x0, z0, x1, z1] = bbox(pts);
    each(x0, z0, x1, z1, (t) => line(pathOf(t, key), pts));
  }
  for (const b of world.buildings) {
    if (b.part && b.of) continue;
    const k = isLandmarkId(b.id) ? 'landmark' : isGreek(b) ? 'greek' : b.campus ? 'campusBld' : 'bld';
    addPoly(k, b.ring, b.holes);
  }
  const strokeList = [...strokes.values()].sort((a, b) => STROKE_ORDER.indexOf(a.layer) - STROKE_ORDER.indexOf(b.layer) || b.w - a.w);
  const campus = new Path2D();
  for (const r of world.campus || []) ring(campus, r);
  const tileList = [...tiles.values()];

  // Vector paint. k: device px per metre; (ox, oz): world point at the canvas origin; w, h: canvas size in px.
  function vector(g, k, ox, oz, w, h) {
    const vx0 = ox - TILE, vz0 = oz - TILE, vx1 = ox + w / k, vz1 = oz + h / k;
    const vis = tileList.filter((t) => t.x0 >= vx0 && t.z0 >= vz0 && t.x0 <= vx1 && t.z0 <= vz1);
    g.setTransform(k, 0, 0, k, -ox * k, -oz * k);
    for (const key of FILLS) { g.fillStyle = MAP_COL[key]; for (const t of vis) { const p = t.p.get(key); if (p) g.fill(p); } }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of strokeList) {
      g.strokeStyle = MAP_COL[s.layer]; g.lineWidth = Math.max(s.w, (s.layer === 'path' ? 0.9 : 1.3) / k);
      for (const t of vis) { const p = t.p.get(s.key); if (p) g.stroke(p); }
    }
    for (const key of BLDS) { g.fillStyle = MAP_COL[key]; for (const t of vis) { const p = t.p.get(key); if (p) g.fill(p); } }
    g.strokeStyle = MAP_COL.campus; g.lineWidth = Math.max(2.5, 1.6 / k); g.setLineDash([14, 9]);
    g.stroke(campus);
    g.setLineDash([]);
  }

  // The minimap raster: RK px per metre over the detailed core (1; fewer on phones, whose minimap shows no more).
  const [cx0, cz0, cx1, cz1] = world.core;
  const raster = document.createElement('canvas');
  raster.width = Math.ceil((cx1 - cx0) * RK); raster.height = Math.ceil((cz1 - cz0) * RK);
  const rg = raster.getContext('2d');
  rg.fillStyle = MAP_COL.bg; rg.fillRect(0, 0, raster.width, raster.height);
  vector(rg, RK, cx0, cz0, raster.width, raster.height);
  // A coarse 4 m/px raster over every tile (the east, Midtown, the SCC lot) under the core one.
  const FK = 0.25;
  let fx0 = Infinity, fz0 = Infinity, fx1 = -Infinity, fz1 = -Infinity;
  for (const t of tileList) { fx0 = Math.min(fx0, t.x0); fz0 = Math.min(fz0, t.z0); fx1 = Math.max(fx1, t.x0 + TILE); fz1 = Math.max(fz1, t.z0 + TILE); }
  if (world.terrain) { const t = world.terrain; fx0 = Math.max(fx0, t.x0); fz0 = Math.max(fz0, t.z0); fx1 = Math.min(fx1, t.xMax); fz1 = Math.min(fz1, t.zMax); }   // roads run on past the ground there is
  const far = document.createElement('canvas');
  far.width = Math.ceil((fx1 - fx0) * FK); far.height = Math.ceil((fz1 - fz0) * FK);
  const fgc = far.getContext('2d');
  fgc.fillStyle = MAP_COL.bg; fgc.fillRect(0, 0, far.width, far.height);
  vector(fgc, FK, fx0, fz0, far.width, far.height);

  return {
    raster, x0: cx0, z0: cz0, RK, far, fx0, fz0, FK,
    free() { raster.width = far.width = 1; },   // at once, not when the collector comes
    draw(g, k, ox, oz, w, h) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = MAP_COL.bg; g.fillRect(0, 0, w, h);
      const inCore = ox >= cx0 && oz >= cz0 && ox + w / k <= cx1 && oz + h / k <= cz1;
      if (k > 1.05 * RK || (!inCore && k > 0.4)) vector(g, k, ox, oz, w, h);
      else {
        g.imageSmoothingEnabled = true;
        g.setTransform(k / FK, 0, 0, k / FK, (fx0 - ox) * k, (fz0 - oz) * k);
        g.drawImage(far, 0, 0);
        g.setTransform(k / RK, 0, 0, k / RK, (cx0 - ox) * k, (cz0 - oz) * k);
        g.drawImage(raster, 0, 0);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}

// Pointy-top hex outline (the hive marker shape) as a path on g; caller fills / strokes.
export function hexPath(g, x, y, r) {
  const w = r * 0.8660254;
  g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + w, y - r / 2); g.lineTo(x + w, y + r / 2); g.lineTo(x, y + r); g.lineTo(x - w, y + r / 2); g.lineTo(x - w, y - r / 2); g.closePath();
}

// Train lines: each row { colors: [a, b], pts } as two thin lines side by side on a dark edge. s: px per metre, (ox, oz): the
// world point at the canvas corner.
export function lineMap(g, rows, hex, s, ox, oz) {
  for (const { colors, pts } of rows) {
    const n = pts.length / 2, dir = (i) => Math.atan2(pts[i * 2 + 3] - pts[i * 2 + 1], pts[i * 2 + 2] - pts[i * 2]);
    const path = (d) => {
      g.beginPath();
      for (let i = 0; i < n; i++) {   // d px to the side, mitred at the bends
        const a = dir(Math.max(0, i - 1)), b = dir(Math.min(n - 2, i)), m = (a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 2), k = d / Math.cos(m - a);
        g.lineTo((pts[i * 2] - ox) * s - Math.sin(m) * k, (pts[i * 2 + 1] - oz) * s + Math.cos(m) * k);
      }
      g.stroke();
    };
    g.lineWidth = 6; g.strokeStyle = 'rgba(2,22,42,.85)'; path(0);
    g.lineWidth = 2; colors.forEach((c, i) => { g.strokeStyle = hex[c]; path(i ? 1.1 : -1.1); });
  }
}

// The streetcar's loop: a broken light line, so that nobody takes it for one of MARTA's.
export function loopMap(g, pts, hex, s, ox, oz) {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo((pts[i] - ox) * s, (pts[i + 1] - oz) * s);
  g.closePath();
  g.lineWidth = 5.5; g.strokeStyle = 'rgba(2,22,42,.85)'; g.stroke();
  g.lineWidth = 2.5; g.strokeStyle = hex; g.setLineDash([9, 5]); g.stroke(); g.setLineDash([]);
}

// Another player: a white arrow that points where they face.
export function playerArrow(g, x, y, a, s) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.beginPath(); g.moveTo(0, -10); g.lineTo(7.5, 8); g.lineTo(0, 4); g.lineTo(-7.5, 8); g.closePath();
  g.fillStyle = '#ffffff'; g.strokeStyle = '#001a33'; g.lineWidth = 2.5; g.stroke(); g.fill(); g.restore();
}

// Heading-up minimap: blit a rotated crop of the raster, then range ring, markers, north and the player arrow.
export function drawMinimap(g, art, size, x, z, hdg, yaw, radius, markers, color, players = []) {
  const c = size / 2, k = c / radius, cos = Math.cos(-hdg), sin = Math.sin(-hdg);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = MAP_COL.bg; g.fillRect(0, 0, size, size);
  const px = x - art.x0, pz = z - art.z0, half = radius * 1.45;
  g.setTransform(k * cos, k * sin, -k * sin, k * cos, c - k * (cos * px - sin * pz), c - k * (sin * px + cos * pz));
  const fpx = (x - art.fx0) * art.FK, fpz = (z - art.fz0) * art.FK, fh = half * art.FK;
  const fsx = Math.max(0, fpx - fh), fsz = Math.max(0, fpz - fh);
  const fsw = Math.min(art.far.width, fpx + fh) - fsx, fsh = Math.min(art.far.height, fpz + fh) - fsz;
  const { RK } = art, rw = art.raster.width / RK, rh = art.raster.height / RK;
  const inCore = px >= half && pz >= half && px + half <= rw && pz + half <= rh;   // core raster covers it all
  if (!inCore && fsw > 1 && fsh > 1) {
    g.save(); g.transform(1 / art.FK, 0, 0, 1 / art.FK, art.fx0 - art.x0, art.fz0 - art.z0);
    g.drawImage(art.far, fsx, fsz, fsw, fsh, fsx, fsz, fsw, fsh); g.restore();
  }
  const sx = Math.max(0, px - half), sz = Math.max(0, pz - half);
  const sw = Math.min(rw, px + half) - sx, sh = Math.min(rh, pz + half) - sz;
  if (sw > 1 && sh > 1) g.drawImage(art.raster, sx * RK, sz * RK, sw * RK, sh * RK, sx, sz, sw, sh);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // Range ring at half radius.
  g.strokeStyle = 'rgba(179,163,105,.28)'; g.lineWidth = 1;
  g.beginPath(); g.arc(c, c, c * 0.5, 0, Math.PI * 2); g.stroke();
  // Markers: pointy-top cells in the marker colour with a navy wall; pinned to the rim when out of range.
  const edge = c - 7 * (size / 176);
  for (const m of markers.values()) {
    const dx = (m.x - x) * k, dz = (m.z - z) * k;
    let mx = cos * dx - sin * dz, mz = sin * dx + cos * dz;
    const l = Math.max(Math.abs(mx), Math.abs(mz)), out = l > edge;
    if (out) { mx *= edge / l; mz *= edge / l; }
    const r = (m.kind === 'zone' && !out ? 7 : 5.5) * (size / 176);
    g.fillStyle = color(m.color);
    g.strokeStyle = '#001a33'; g.lineWidth = 1.5 * (size / 176);
    hexPath(g, c + mx, c + mz, r); g.fill(); g.stroke();
  }
  // Other players in range: small white arrows.
  for (const p of players) {
    const dx = (p.x - x) * k, dz = (p.z - z) * k, mx = cos * dx - sin * dz, mz = sin * dx + cos * dz;
    if (Math.max(Math.abs(mx), Math.abs(mz)) < edge) playerArrow(g, c + mx, c + mz, p.yaw - hdg, (size / 176) * 0.62);
  }
  // North tick on the rim.
  const nx = c - Math.sin(hdg) * (c - 11), ny = c - Math.cos(hdg) * (c - 11);
  g.fillStyle = 'rgba(0,30,56,.85)'; g.beginPath(); g.arc(nx, ny, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(10 * Math.max(1, size / 176))}px "RB Mono", ui-monospace, monospace`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', nx, ny + 0.5);
  // Player arrow (character facing relative to the view).
  const a = yaw - hdg, s = size / 176;
  g.setTransform(Math.cos(a) * s, Math.sin(a) * s, -Math.sin(a) * s, Math.cos(a) * s, c, c);
  g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath();
  g.fillStyle = '#EAAA00'; g.strokeStyle = '#001c36'; g.lineWidth = 1.5; g.fill(); g.stroke();
  g.setTransform(1, 0, 0, 1, 0, 0);
}
