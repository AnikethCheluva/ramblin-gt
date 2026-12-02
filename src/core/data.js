// Loads the baked data pack (data/manifest.json lists the files) with byte progress, then decodes it.
// The decoded shapes are the contract every module reads; see AGENTS.md "World data".
import { makeTerrain } from './terrain.js';
import { carveTrench } from './trench.js';

// Per-building corrections where OSM is wrong or missing (sources: the landmark research notes and photos).
// h / mh: metres above the pad; color: wall colour; arch: forces the buildings.js archetype.
const FIX = {
  w42872520: { h: 6.8 },                              // Campus Recreation parking deck: two decks above Stamps Field
  w42706131: { mh: 7 },                               // Van Leer - MiRC skywalk: one glazed storey, open below
  w609565488: { arch: 'office', color: '#C5C1BB' },   // University House tower: light grey panels, punched windows
  w791848359: { color: '#40444C' },                   // University House's Spring St podium: charcoal
};

async function fetchBytes(url, onBytes, tries = 3) {
  for (let t = 1; ; t++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const reader = res.body.getReader();
      const parts = [];
      let n = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); n += value.length; onBytes(value.length);
      }
      const out = new Uint8Array(n);
      let o = 0;
      for (const p of parts) { out.set(p, o); o += p.length; }
      return out;
    } catch (e) {
      if (t >= tries) throw new Error(`Could not download ${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 600 * t));
    }
  }
}

async function gunzip(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

// Where the 5 m DEM smooths a built grade away (the landmark builders measured these against photos). Only lowers ground.
function fixTerrain(t, H) {
  const { x0, z0, dx, nx } = t;
  // Bobby Dodd Stadium: the field is flat at the turf (field top -4.72); the DEM rises up to 1.1 m at both ends.
  for (let z = 180.5; z <= 297.2; z += dx) for (let x = 386; x <= 447.5; x += dx) {
    const k = Math.round((z - z0) / dx) * nx + Math.round((x - x0) / dx);
    H[k] = Math.min(H[k], -4.8);
  }
  // Klaus east plaza: the DEM smears the building into a ~3.5 m ramp up its brick base, but the plaza runs flat to the
  // wall. Within R 116-146 m of the arc centre (15.3, -255.9), bearings 52-118 deg (eased over 4 deg at each end),
  // lower the grid to the grade at R 146 on the same bearing.
  const h0 = makeTerrain(t, H.slice()).heightAt, D = Math.PI / 180;
  for (let j = Math.floor((-402 - z0) / dx); j <= Math.ceil((-110 - z0) / dx); j++) {
    for (let i = Math.floor((-131 - x0) / dx); i <= Math.ceil((162 - x0) / dx); i++) {
      const x = x0 + i * dx - 15.3, z = z0 + j * dx + 255.9, R = Math.hypot(x, z), a = Math.atan2(x, -z) / D;
      const e = Math.min(1, (a - 52) / 4, (118 - a) / 4);
      if (R < 116 || R > 146 || e <= 0) continue;
      const g = h0(15.3 + 146 * Math.sin(a * D), -255.9 - 146 * Math.cos(a * D));
      H[j * nx + i] -= e * Math.max(0, H[j * nx + i] - g);
    }
  }
  // Van Leer's south front: one level paved grade from the colonnade to the drum, where the DEM banks up to 4.5 m
  // against the connector, the west colonnade bays and the drum. Lower to the colonnade grade (-0.8) inside
  // x -18..47, z -122..-78, eased back to the DEM over 8 m. x < -26 keeps the DEM (the Atlantic Drive path).
  for (let j = Math.floor((-130 - z0) / dx); j <= Math.ceil((-70 - z0) / dx); j++) {
    for (let i = Math.floor((-26 - x0) / dx); i <= Math.ceil((55 - x0) / dx); i++) {
      const x = x0 + i * dx, z = z0 + j * dx, d = Math.max(-18 - x, x - 47, -122 - z, z + 78, 0);
      if (d < 8) H[j * nx + i] -= (1 - d / 8) * Math.max(0, H[j * nx + i] + 0.8);
    }
  }
}

const m = (a) => { const f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] * 0.1; return f; };

function centroidArea(ring) {
  let a = 0, cx = 0, cz = 0;
  const n = ring.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = ring[i * 2], z0 = ring[i * 2 + 1], x1 = ring[j * 2], z1 = ring[j * 2 + 1];
    const c = x0 * z1 - x1 * z0;
    a += c; cx += (x0 + x1) * c; cz += (z0 + z1) * c;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-6) return { cx: ring[0], cz: ring[1], area: 0 };
  return { cx: cx / (6 * a), cz: cz / (6 * a), area: Math.abs(a) };
}

export async function loadData(base, onProgress) {
  const manifest = await (await fetch(base + 'manifest.json')).json();
  const total = manifest.files.reduce((s, f) => s + f.bytes, 0);
  let got = 0;
  const raw = {};
  await Promise.all(manifest.files.map(async (f) => {
    raw[f.name] = await fetchBytes(base + f.name, (n) => { got += n; onProgress(Math.min(1, got / total)); });
  }));

  const w = JSON.parse(new TextDecoder().decode(raw['world.json']));

  // Terrain: Int16 decimetres, each row delta-coded along +x, gzip.
  const tb = await gunzip(raw['terrain.bin.gz']);
  const d16 = new Int16Array(tb.buffer, tb.byteOffset, tb.byteLength / 2);
  const { nx, nz } = w.terrain;
  const H = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    let v = 0;
    for (let i = 0; i < nx; i++) { v += d16[j * nx + i]; H[j * nx + i] = v * 0.1; }
  }
  fixTerrain(w.terrain, H);
  carveTrench(w, H);
  const terrain = makeTerrain(w.terrain, H);

  const buildings = w.buildings.map((b) => {
    const ring = m(b.r);
    const { cx, cz, area } = centroidArea(ring);
    const st = terrain.ringStats(ring);
    const f = FIX[b.id] || {};
    const h = f.h ?? b.h * 0.1, mh = f.mh ?? (b.mh || 0) * 0.1;
    return {
      id: b.id, ring, holes: b.hl ? b.hl.map(m) : null, h, mh, roofH: (b.rh || 0) * 0.1, levels: b.lv || 0,
      type: b.t, name: b.n || '', roof: b.rs || '', roofColor: b.rc || '', color: f.color || b.bc || '', arch: f.arch || '', material: b.bm || '',
      amenity: b.am || '', part: !!b.part, hasParts: !!b.hp, of: b.of || '', campus: !!b.cp, outer: !!b.o, cx, cz, area,
      y0: st.min, pad: st.median, top: st.median + h, bottom: st.median + mh,
    };
  });
  // Parts stand on their outline's pad so one building never steps on a slope.
  const byId = new Map(buildings.map((b) => [b.id, b]));
  for (const b of buildings) {
    const o = b.of && byId.get(b.of);
    if (!o) continue;
    b.pad = o.pad; b.y0 = Math.min(b.y0, o.y0); b.top = b.pad + b.h; b.bottom = b.pad + b.mh;
  }
  const roads = w.roads.map((r) => ({
    id: r.id, kind: r.k, name: r.n || '', width: r.w * 0.1, pts: m(r.p), surface: r.s || '', bridge: !!r.br,
    tunnel: !!r.tn, layer: r.ly || 0, lanes: r.ln || 0, oneway: !!r.ow, footway: r.fw || '',
  }));
  const areas = w.areas.map((a) => ({ id: a.id, kind: a.k, name: a.n || '', ring: m(a.r), holes: a.hl ? a.hl.map(m) : null, tag: a.tg || '' }));
  const barriers = (w.barriers || []).map((b) => ({ kind: b.k, pts: m(b.p) }));

  return {
    origin: w.origin, core: w.core, outer: w.outer, terrain,
    buildings, byId, roads, areas, barriers, props: (w.props || []).map((p) => ({ k: p.k, x: p.x * 0.1, z: p.z * 0.1 })),
    trees: m(w.trees), pois: w.pois.map((p) => ({ ...p, x: p.x * 0.1, z: p.z * 0.1 })),
    campus: w.campus ? w.campus.map(m) : [],
  };
}
