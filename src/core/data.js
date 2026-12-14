// Loads the baked data pack (data/manifest.v2.json lists the files) with byte progress, then decodes it.
// tools/bake.py packs the files (pack() says how) and their names carry the layout's version: raise it there,
// here and in tools/build.mjs with any change of layout, so no page ever reads a pack it does not know.
// The decoded shapes are the contract every module reads; see AGENTS.md "World data".
import { EDGE } from '../regions/eastside.data.js';
import { makeTerrain } from './terrain.js';
import { carveTrench } from './trench.js';
import { levelBeds } from './roadbeds.js';
import { breathe } from './breathe.js';
import { gradeCuts, besideCuts } from '../marta/cuts.js';

// Per-building corrections where OSM is wrong or missing (sources: the landmark research notes and photos).
// h / mh: metres above the pad; color: wall colour; arch: forces the buildings.js archetype; n: name ('' drops it);
// lv: levels; rc: roof colour. Freshness fixes (as of 2026-12-02, sources in the audit) are marked "now".
const FIX = {
  w42872520: { h: 6.8 },                              // Campus Recreation parking deck: two decks above Stamps Field
  w42706131: { mh: 7 },                               // Van Leer - MiRC skywalk: one glazed storey, open below
  w609565488: { arch: 'office', color: '#C5C1BB' },   // University House tower: light grey panels, punched windows
  w791848359: { color: '#40444C' },                   // University House's Spring St podium: charcoal
  w1317972044: { h: 59, lv: 13 },                     // now: Science Square Labs, 13 storeys
  w1317972981: { h: 45, lv: 14 },                     // now: The Grace Residences, 14 storeys
  w43330481: { n: 'Paper Tricentennial Building' },   // now: renamed (Renewable Bioproducts Institute)
  w270006394: { n: 'LOOP' },                          // now: Creative Quarter arts venue, 665 Marietta St (June 2026)
  w269843407: { h: 111.9, n: 'The Midtowne (stalled tower)' },   // now: the former Campanile office tower, a bare frame
  w1464967906: { n: '1072 West Peachtree' },          // now: finished 60-storey tower (Alina)
  w1300601307: { h: 109.7, lv: 31 },                  // now: Society Atlanta, 31 storeys
  w1300601308: { h: 96 },                             // now: Modera Parkside
  w239746831: { n: '' },                              // now: Hooters (209 Peachtree) closed June 2025
  w1427404724: { n: '' },                             // now: Reverence closed; ENZO not open yet
  // accuracy round 1 (audits bld-west / bld-east / materials; Wikipedia, GT News, Wikimedia Commons photos).
  // win: [bay m, window width, sill, head] overrides the archetype's window rhythm.
  w42825797: { arch: 'historic' },                    // Couch Building: 1935 brick school
  w42872589: { color: '#9C5C48' },                    // Montag: brick like its 1972 twin Freeman
  w560915363: { h: 27, lv: 6, color: '#9C5C48' },     // Krone EBB: seven storeys on the slope, brick and glass
  w42796728: { h: 24, lv: 5, color: '#9C5C48', n: 'Molecular Science and Engineering Building (Robinson)' },
  w42822497: { color: '#9C5C48' },                    // Eighth Street Apartments East: same brick as West / South
  w178658173: { h: 16.5, lv: 4 },                     // Armstrong Hall: four floors, like Hefner
  w42872564: { color: '#9C5C48' },                    // Nelson-Shell: brick like Maulding
  w42825900: { color: '#9C5C48' },                    // Zbar Hall: brick like the Olympic-era halls
  w977377065: { h: 12.5, lv: 2, arch: 'modern', color: '#8E6650' },   // Kendeda: 2 storeys, recycled brick + treated wood, glass
  w42831079: { arch: 'concrete', color: '#9C5C48' },  // Montgomery Knight: brick, banded windows (no curtain wall)
  r3178625: { arch: 'modern' },                       // Weber SST III: 2010s brick and glass
  // accuracy round 2 (campus materials audit). roof / rh: roof:shape and roof:height overrides.
  w42872637: { h: 11.5, lv: 2, arch: 'modern', color: '#9C5C48', win: [3.2, 0.5, 0.3, 0.8] },   // Instructional Center: two storeys, brick
  w43331463: { h: 27, lv: 7, arch: 'concrete', color: '#A9583B' },   // Centennial Research: seven storeys, brick and cream bands
  w42706787: { h: 9, lv: 2 },                         // Lambda Chi Alpha: two storeys
  w42796721: { h: 12.5, lv: 2, rh: 4.5 },             // President's House: two storeys under a hipped slate roof
  w42726100: { arch: 'historic', h: 15, lv: 3 },      // O'Keefe Main: 1920s brick school, stone trim
  // Midtown towers (Wikipedia list of tallest buildings in Atlanta; NCR photo research/sq5.md c08). glass: curtain-wall
  // tint; cw: true = glass curtain wall, false = punched windows in stone / precast; crown: 'step' = stepped top (cut out
  // of h), 'flat' = none. Parts without color, glass or cw take their outline's. Multi-part outlines need no h: buildings.js gives each part its own collider.
  w886033995: { arch: 'tower', h: 97, lv: 21, cw: true, glass: '#3E7489' },   // NCR HQ north tower: blue-teal glass
  w886033999: { arch: 'tower', cw: true, glass: '#3E7489' },                  // NCR HQ south tower
  w1297223465: { h: 114, cw: true, glass: '#6F8E9C' },                        // Midtown Union office (2022), 26 floors
  w1297223462: { h: 98, mh: 0, lv: 26, cw: true, glass: '#7D96A2' },         // Mira at Midtown Union, 26 floors: OSM has no podium under its 33.8 m min_height
  w269843399: { h: 111.9, cw: false, color: '#C9A497', crown: 'step' },         // Regions Plaza: rose granite "mini One Atlantic"
  w269843396: { h: 104.9, crown: 'step' },                                      // The Proscenium, 24 floors
  w234935281: { cw: true, glass: '#2F6F86', crown: 'flat' },                  // 1010 Midtown: blue glass
  w234935283: { cw: true, glass: '#6F8C8E', crown: 'flat' },                  // Loews: pale green-grey glass
  w795480473: { h: 100.6, lv: 29, cw: true, glass: '#2B353A', crown: 'flat' },   // The Dagny: near-black glass
  w536841834: { cw: true, glass: '#5C7F84', crown: 'flat' },                  // Spire (lantern and mast in skyline.js)
  w885777456: { h: 157, cw: false, color: '#CFCCBE', crown: 'flat' }, w1453256512: { h: 150, cw: false, color: '#CFCCBE' },   // The Hue
  w39449002: { h: 114.6, cw: true, glass: '#46535A', crown: 'flat' },         // Peachtree Summit: dark glass
  w208355680: { cw: false, color: '#A89C88', rc: '#66705C' },                 // Ponce Condominium (1913): pale stone, green hipped turrets
  w208355682: { cw: false, color: '#5E4038', glass: '#3A4146' },              // Hotel Indigo (Cox-Carlton, 1925): very dark brown brick
  w886041064: { cw: false, color: '#A89F90', glass: '#454D52' }, w1341948172: { cw: true, glass: '#5F7FA0', crown: 'flat' },   // Georgian Terrace: grey-tan stone, dark windows, a blue glass turret (its cone is in fox_theatre.js)
  // Podiums under a mapped tower: OSM's levels of the outline, which the bake gave its tower's height
  w536841833: { h: 31.5, cw: false }, w1300600862: { h: 24, cw: false }, w886041054: { h: 9 },
  // Built in skyline.js / skyline_downtown.js: these rows only carry the name, height and floors shown on labels.
  w1344630139: { n: 'Norfolk Southern Headquarters', h: 96, lv: 17 }, w30978402: { n: 'One Georgia Center', h: 113.1, lv: 24 },
  w234939892: { n: 'Crowne Plaza Midtown', h: 96, lv: 25 }, w996610148: { h: 95.4, lv: 21 }, w996610147: { h: 95, lv: 21 },
  w536719882: { lv: 38 }, w1300600861: { h: 121.9, lv: 25 }, w1300604915: { h: 107, lv: 30 }, w791850319: { h: 100, lv: 29 },
  w269542125: { h: 120 }, w269542282: { h: 114.3 }, w247997228: { h: 102.4 }, w886036475: { h: 120.7 }, w39450210: { h: 130.5 }, w234935278: { h: 148.7 },
  w262879645: { n: '101 Marietta Street', h: 134.8, lv: 36 }, w1389861153: { h: 137.2 }, w345615605: { h: 163.1 },
  w505414295: { h: 109 }, w885777452: { h: 109 },                             // Atlantic House, 32 floors
  w505421514: { h: 107 },                                                     // Hanover Midtown, 31 floors
  w1300593936: { h: 108 },                                                    // Nomia, 32 floors
  // Civic Center MARTA station spans the Connector. fixTerrain grades the road bed under it (pads become 12.25 and
  // 14.56), so the two halves float from about 19 m (just under the West Peachtree St deck, 20.5) up to their mapped tops.
  w269550509: { h: 17.5, mh: 6.8 }, w270470108: { h: 15, mh: 4.5 },
  w270468871: { h: 10.9 },   // east side: the concrete lid over Freedom Parkway, 190 m long: level (lidar), the road dips under it
  w737362873: { mh: 5 },   // the bridge between two lofts over the BeltLine at DeKalb Ave
  w429537633: { n: 'Ayla on Krog' }, w208170018: { n: 'Troy Peerless Lofts' },   // OSM has an old name and a slip
  // Outer towers whose height sits on a building part (heights: Wikipedia list of tallest buildings in Atlanta;
  // colours: Wikimedia Commons photos). The Mayfair's corner turrets end in dark pyramids above the shaft.
  w1450884820: { h: 101.2, cw: true, glass: '#2C3033', color: '#8A8D8E', crown: 'flat' },   // Georgia Power: near-black box, fine grey floor lines
  w270470181: { h: 36, arch: 'deck' },                                         // Ascent Peachtree's parking deck; the tower is in new_towers.js
  w1522340326: { h: 94.3, cw: false, color: '#CDBFA3', crown: 'flat' },     // Omni: tan precast, punched windows
  w536739494: { h: 94.5, cw: true, glass: '#3F6377', crown: 'flat' },       // The Starling: blue glass
  w536728182: { h: 115, cw: false, color: '#DAD9D4', crown: 'flat' }, w1451201958: { h: 118, cw: false, color: '#DAD9D4' },   // Mayfair Renaissance
  w1451201959: { h: 120.4, rh: 5.4, cw: false, color: '#DAD9D4', rc: '#3E4248' }, w1451201960: { h: 120.4, rh: 5.4, cw: false, color: '#DAD9D4', rc: '#3E4248' },
  w1451201961: { h: 120.4, rh: 5.4, cw: false, color: '#DAD9D4', rc: '#3E4248' }, w1451201962: { h: 120.4, rh: 5.4, cw: false, color: '#DAD9D4', rc: '#3E4248' },
};
// now: construction dirt where buildings are finished (1072 West Peachtree; Peterson Hall and Stella, built as landmarks)
// Per-road corrections at decode: w = width (m), ln = lanes, lb = lanes running backwards, bl = painted bike lanes, tw = centre turn lane, br = on a bridge.
const ROAD_FIX = {
  // State St's last block before 10th: the bike lane moves in between the turn lanes (green, drawn by ground.js STRIPS).
  w62605955: { bl: 0 },
  // West Peachtree St over the Connector, between the two halves of Civic Center station: four lanes, not two (aerial).
  w38976074: { w: 13.4, ln: 4 }, w38976077: { w: 13.4, ln: 4 },
  // Two streets, a drive and their walks over the tracks at Pryor Street: the ground is filled up to them there (src/marta/cuts.js), and
  // without a gap below a walk tagged as a bridge would climb over the drives it crosses.
  ...Object.fromEntries(['w54032747', 'w54032756', 'w800878283', 'w1051522723', 'w1051522725', 'w1051522726', 'w1390731413'].map((id) => [id, { br: 0 }])),
};
export const CY_W = [0, 3.6, 3.6, 2.8];   // width of a road's cycle zone by its `cycle` code (bake.py has the same)
const DROP_AREAS = new Set(['w1429394320', 'w1451249433', 'w1209228407', 'w1193404270']);   // the last: woods where the rail cut west of Forsyth Street is
// Points of interest by OSM source id: '' drops one, a string renames it. POI_ADD: places OSM does not have yet (metres).
const POI_FIX = {
  w447782439: '', n8533230593: '', n12198020683: '', n12979290346: '', w1427404724: '',   // closed
  n6250268928: 'Sideways Cafe by Blue Donkey', n2390865221: 'Sublime Doughnuts',
};
const POI_ADD = [
  { n: 'Chick-fil-A', k: 'amenity:fast_food', x: -140, z: 40 },          // John Lewis Student Center food court
  { n: 'Panda Express', k: 'amenity:fast_food', x: -137, z: 43 },
  { n: 'Tech It To Go', k: 'shop:convenience', x: -143, z: 37 },
  { n: 'Nova Café', k: 'amenity:cafe', x: -684, z: -520 },               // West Village
  { n: "Kaldi's Coffee @ Tech Square", k: 'amenity:cafe', x: 858, z: -256 },
  { n: 'Tech Square Tavern', k: 'amenity:restaurant', x: 772, z: -200 },  // Georgia Tech Hotel
  { n: 'Ladybird Grove & Mess Hall', k: 'amenity:restaurant', x: -1200, z: -945 },
  { n: "McDonald's", k: 'amenity:fast_food', x: -881, z: -1137 },         // rebuilt in 2025 at 1105 Northside Dr
];

async function fetchBytes(url, onBytes, tries = 3) {
  for (let t = 1; ; t++) {
    // A line that hangs never reports an error: 15 s without a byte count as one. (In two parts: after a long task of
    // this page the bytes that came meanwhile are read before the second runs out.)
    const stop = new AbortController();
    let idle;
    const wait = () => { clearTimeout(idle); idle = setTimeout(() => { idle = setTimeout(() => stop.abort(), 2000); }, 13000); };
    wait();
    try {
      const res = await fetch(url, { signal: stop.signal });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const reader = res.body.getReader();
      const parts = [];
      let n = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        wait();
        parts.push(value); n += value.length; onBytes(value.length);
      }
      const out = new Uint8Array(n);
      let o = 0;
      for (const p of parts) { out.set(p, o); o += p.length; }
      return out;
    } catch (e) {
      if (t >= tries) throw new Error(`Could not download ${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 600 * t));
    } finally { clearTimeout(idle); }
  }
}

async function gunzip(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

// Signed integers from three planes of zigzag bytes: all low bytes, then all middle ones, then all high ones
// (24 bits, so floats hold them exactly).
function ints(b) {
  const n = b.length / 3, out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const z = b[i] | b[n + i] << 8 | b[2 * n + i] << 16; out[i] = z >>> 1 ^ -(z & 1); }
  return out;
}

// data/world.json again, its rings and lines as views into one array.
export function unpackWorld(b) {
  const head = 4 + new DataView(b.buffer, b.byteOffset).getUint32(0, true);
  const w = JSON.parse(new TextDecoder().decode(b.subarray(4, head))), p = ints(b.subarray(head));
  if (w.pts != null) return unpackColumns(w, p);
  for (let i = 2; i < p.length; i++) p[i] += p[i - 2];
  let at = 0;
  const take = (n) => p.subarray(at, at += n);
  for (const [list, f] of [[w.buildings, 'r'], [w.roads, 'p'], [w.areas, 'r'], [w.barriers, 'p']]) for (const o of list) {
    o[f] = take(o[f]);
    if (o.hl) o.hl = o.hl.map((n) => take(n));
  }
  if (w.decks) { w.decks.rings = w.decks.rings.map(take); w.decks.h = take(w.decks.h); }
  w.trees = take(w.trees); w.campus = w.campus.map((n) => take(n));
  if (w.grown) { w.grown = take(w.grown); w.bars = take(w.bars); w.marks.p = take(w.marks.p); }
  return w;
}

// The east side's file: tools/bake.py pack_columns().
function unpackColumns(w, p) {
  for (let i = 2; i < w.pts; i++) p[i] += p[i - 2];
  let at = 0, raw = w.pts;
  // a building's outline: corner by corner square to the wall before
  const walls = (n) => {
    const r = new Float32Array(n), fl = Math.floor; r.set(p.subarray(at, at += 4));
    for (let i = 4; i < n; i += 2) {
      const ex = r[i - 2] - r[i - 4], ez = r[i - 1] - r[i - 3], L = Math.sqrt(ex * ex + ez * ez);
      const a = p[raw++] + (n === 8 && i === 6 ? fl(Math.sqrt((r[2] - r[0]) ** 2 + (r[3] - r[1]) ** 2) + 0.5) : 0);
      r[i] = r[i - 2] + p[raw++] + fl(-ez * a / L + 0.5); r[i + 1] = r[i - 1] + p[raw++] + fl(ex * a / L + 0.5);
    }
    return r.map((v) => v * w.q);
  };
  const take = (n, u = w.q) => { const a = p.subarray(at, at += n); for (let i = 0; i < n; i++) a[i] *= u; return a; };
  const line = (o, f, t) => { o[f] = t(o[f]); if (o.hl) o.hl = o.hl.map((n) => take(n)); };
  const place = (o) => { [o.x, o.z] = take(2); };
  for (const [k, f] of [['buildings', 'r'], ['roads', 'p'], ['areas', 'r'], ['barriers', 'p'], ['pois'], ['props'], ['stops'], ['busstops']]) {
    const { n, id, f: F } = w[k], L = w[k] = Array.from({ length: n }, () => ({}));
    for (const [g, D] of Object.entries(F)) for (let i = 0; i < n; i++) { const v = p[raw++]; if (v) L[i][g] = D[v - 1]; }
    id.reduce((v, d, i) => { const [a, z] = L[i].id.split('|'); L[i].id = a + (v + d) + z; return v + d; }, 0);
    for (const o of L) if (f) line(o, f, k === 'buildings' ? walls : take); else place(o);
  }
  w.trees = take(w.trees, 10); w.bars = take(w.bars); w.marks.p = take(w.marks.p);
  w.grown = p.slice(raw, raw += w.grown);
  const { nx, h } = w.strip, H = w.strip.h = p.slice(raw, raw + h);
  for (let k = 0, v = 0; k < h; k++) { v += H[k]; H[k] = v + (k < nx ? 0 : H[k - nx]); }
  return w;
}

// Ground heights in metres, rows along +z. The file holds what is left of each height after left + up - up-left.
export function unpackTerrain(b, nx) {
  const H = ints(b);
  for (let k = nx; k < H.length; k++) H[k] += H[k - nx];   // now each less its left neighbour
  for (let k = 0, v = 0; k < H.length; k++) { v = (k % nx ? v : 0) + H[k]; H[k] = v * 0.1; }
  return H;
}

// The terrain ends at x 3680, the east side in detail 600 m further. So that every module has its final grid from the start, it gets
// those 600 m here: a plain slope up to the heights of the new edge. loadRegion() lays the real ground over it.
function widen(t, H) {
  const { nx, nz } = t, more = 120, n = nx + more, W = new Float32Array(n * nz);
  for (let j = 0; j < nz; j++) {
    const a = H[j * nx + nx - 1], q = j >> 2, b = (EDGE[q] + ((EDGE[q + 1] ?? EDGE[q]) - EDGE[q]) * (j & 3) / 4) * 0.1;
    W.set(H.subarray(j * nx, (j + 1) * nx), j * n);
    for (let i = 1; i <= more; i++) W[j * n + nx - 1 + i] = a + ((b - a) * i) / more;
  }
  t.nx = n;
  return W;
}

// Where the 5 m DEM smooths a built grade away or fills a passage (the landmark builders measured these against
// photos). Lowers ground everywhere except a few spots that are raised: the pit on Price Gilbert's south plaza,
// Williams St at the north edge of the 5th St plaza deck, the Fanning Center forecourt (set to a plane) and the
// corner by D. M. Smith's south ramp.
function fixTerrain(t, H) {
  const { x0, z0, dx, nx } = t;
  // Williams St (w62607076) where it leaves the 5th St plaza deck northward: the DEM smears the deck's north edge into
  // a 4-5 m hollow under the street (4.0 at (635, -280), 4.9 at (635, -285)), so the street fell off the deck (8.55).
  // The 2019 lidar has the street at 7.9-8.4 from z -290 north. Lift the street and its east sidewalk to that level
  // (x 635-640; the row at z -280 is under the deck's edge, kept 0.3 m below its top). trench.js keeps these up.
  for (const [x, z, y] of [[635, -280, 8.25], [640, -280, 8.25], [635, -285, 8.45], [640, -285, 8.45], [635, -290, 8.4], [640, -290, 8.4]]) {
    const k = Math.round((z - z0) / dx) * nx + Math.round((x - x0) / dx);
    H[k] = Math.max(H[k], y);
  }
  // Price Gilbert's south plaza: the 2019 lidar holds a flat-bottomed pit about 14 x 10 m and 3.8 m deep (x 157-171,
  // z 52-62), probably the works on the library's south front when it was flown. The real plaza is level with level 1
  // of both buildings (y about 13.1). Fill it to that level; the corner vertex at (155, 50) gets 12.5 so the fill
  // eases into the lower strip along the west wall (11.9 at (150, 50)).
  for (let z = 50; z <= 65; z += dx) for (let x = 155; x <= 175; x += dx) {
    const k = Math.round((z - z0) / dx) * nx + Math.round((x - x0) / dx);
    H[k] = Math.max(H[k], x === 155 && z === 50 ? 12.5 : 13.1);
  }
  // Fanning Center forecourt (bobby_dodd.js): the DEM folds into a 2.6 m bump on Frat Row's south side, under the
  // paved corner plaza. Set x 455-485, z 85-110 to one plane through the plaza's edges (-4.27 at (465, 90), rising
  // 3 cm/m east and 4 cm/m south).
  for (let z = 85; z <= 110; z += dx) for (let x = 455; x <= 485; x += dx) {
    H[Math.round((z - z0) / dx) * nx + Math.round((x - x0) / dx)] = -4.27 + 0.03 * (x - 465) + 0.04 * (z - 90);
  }
  // Skiles north spine entrance: the DEM buries the east block's level 1 (10.8) under 10-12.5 m of ground. Lower to
  // 9.2 between Skiles Walkway and the building (x 115-145, z 80-85) and under the east block's north wall (z 90,
  // x 115-140), so the spine has a stair up to its L1 deck and the east block a light well (skiles.js builds the
  // stair, the deck, and the brick banks that hold the walkway up). The z 75 row stays: the walkway keeps its grade
  // and eases down to the plaza in front of the spine.
  for (let z = 80; z <= 90; z += dx) for (let x = 115; x <= (z === 90 ? 140 : 145); x += dx) {
    const k = Math.round((z - z0) / dx) * nx + Math.round((x - x0) / dx);
    H[k] = Math.min(H[k], 9.2);
  }
  // John Lewis Student Center (student_center.js): the DEM still holds the old grade (up to 9.5) under the Wenn
  // NE terrace and the recess under its cantilever, so the terrace sat 1 m too high and stopped short of the glazing.
  // Cap the grid there (x -125..-110, z 15..30), easing up westward into the building. Only lowers. The east columns
  // keep their z 15 row, so the walk north of the terrace meets it at grade instead of dipping into a pit.
  for (let z = 15; z <= 30; z += dx) for (const [x, y] of [[-125, z <= 20 ? 8.6 : Infinity], [-120, 8.0], [-115, z >= 20 ? 5.9 : Infinity], [-110, z >= 20 ? 5.9 : Infinity]]) {
    const k = Math.round((z - z0) / dx) * nx + Math.round((x - x0) / dx);
    H[k] = Math.min(H[k], y);
  }
  // Its north plaza in front of the Stamps porch starts level with the door flight (5.8) and eases down toward the NE
  // corner (4.4 in the research table), so no 5 m cell falls more than 1 m; the DEM fell 1.7 m right at the porch.
  for (const z of [80, 85]) for (const [x, y] of [[-80, 5.8], [-75, 5.6], [-70, 4.8]]) H[Math.round((z - z0) / dx) * nx + Math.round((x - x0) / dx)] = y;
  // D. M. Smith's south ramp (dm_smith.js) runs east along the wall from the portico landing (about 14.95) to x 211.6.
  // The DEM drops 2.4 m in those 8 m (a smear of the bank east of the building), which made the ramp 1:3.6. Fill the
  // grade at the building's south-east corner (x 210-215, z 125-135) to 14.25-14.0 so the ramp can be about 1:12,
  // and ease x 220 to 9.2 so the bank east of the ramp falls over two grid squares instead of one cliff.
  for (let z = 125; z <= 135; z += dx) for (const [x, y] of [[210, 14.25], [215, 14.0], [220, 9.2]]) {
    const k = Math.round((z - z0) / dx) * nx + Math.round((x - x0) / dx);
    H[k] = Math.max(H[k], y);
  }
  // Civic Center MARTA station: the station and West Peachtree St bridge over the Connector, but the DEM keeps their
  // decks as a 13 m hump (9 -> 23 -> 11.5 m) across both carriageways, so the motorway climbed into the station. Grade
  // the road bed straight from 10.0 to 11.8 m along the motorway (axis through (888, 885), heading (0.856, 0.517)):
  // full within 30 m of the axis (both carriageways and their shoulders), eased out by 8 m at the sides and 10 m at
  // the ends. The station buildings float over it (FIX mh above).
  for (let j = Math.floor((800 - z0) / dx); j <= Math.ceil((980 - z0) / dx); j++) {
    for (let i = Math.floor((830 - x0) / dx); i <= Math.ceil((980 - x0) / dx); i++) {
      const px = x0 + i * dx - 888, pz = z0 + j * dx - 885, t = px * 0.856 + pz * 0.517, s = Math.abs(pz * 0.856 - px * 0.517);
      const e = Math.min(1, (38 - s) / 8, (t + 30) / 10, (90 - t) / 10), k = j * nx + i;
      if (e > 0) H[k] -= e * Math.max(0, H[k] - (10 + 1.8 * Math.min(1, Math.max(0, (t + 15) / 90))));
    }
  }
  // Roads under bridges: the bare-earth DEM fills the hole under a deck from its abutments, so the road humps up into the
  // girders. The bed [x, z, y, ...] is graded straight between its points: grid vertices from n metres on the left of each
  // piece (seen along it) to r metres on its right, 5 m past its ends. Only lowers. (Round Civic Center: roadbeds.js.)
  // - The service drive (w467478286, w467478285) under the two short rail bridges by Northside Dr (w874902945/7): the
  //   DEM gully left 1.9 m under their slabs (-2.3); graded -2.9 -> -5.8 -> -5.5 along it, 3.5 m under them.
  // - The ramp w9234734 and the road below w9236399, both under the two bridges of Freedom Parkway: 10.6 all through (the hump
  //   was 17.7 and 11.5, so ground.js saw nothing to span).
  // - Worcester Dr at the north end of Piedmont Park, level from its bridge to the mouth of its tunnel: -22.7 -> -22.2 (the bank: -16.1).
  for (const [P, n, r] of [[[-1035.6, -1525.6, -2.9, -1016.1, -1498.6, -5.8, -1005.5, -1484.1, -5.5], 6, 6],
    [[3551, 999, 10.6, 3557, 1024, 10.6, 3563, 1040, 10.6, 3570, 1052, 10.6], 7, 7], [[3477, 1140, 10.6, 3484, 1156, 10.6], 8, 8],
    [[2407, -1645.5, -22.7, 2379, -1645, -22.2], 7, 7]]) for (let q = 0; q + 5 < P.length; q += 3) {
    const [ax, az, ya, bx, bz, yb] = P.slice(q, q + 6);
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, R = L + n + 5;
    for (let j = Math.floor((Math.min(az, bz) - R - z0) / dx); j <= Math.ceil((Math.max(az, bz) + R - z0) / dx); j++) {
      for (let i = Math.floor((Math.min(ax, bx) - R - x0) / dx); i <= Math.ceil((Math.max(ax, bx) + R - x0) / dx); i++) {
        const px = x0 + i * dx - ax, pz = z0 + j * dx - az, t = px * ux + pz * uz, s = pz * ux - px * uz;   // s: + right
        if (s > r || s < -n || t < -5 || t > L + 5) continue;
        const k = j * nx + i;
        H[k] = Math.min(H[k], ya + (yb - ya) * Math.min(1, Math.max(0, t / L)));
      }
    }
  }
  gradeCuts(H, nx, x0, z0, dx);   // MARTA's tracks in the open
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
  // Krog Street Tunnel: Krog St SE passes under the CSX embankment between the portals at (3099, 2344) and
  // (3141, 2460) (t = 1.6 and 121.7 m along the road), but the DEM runs over the top (~29.4). Cut the road bed to the
  // street level at both portals (24.6): 9.5 m each side at the portals, widening to 14.6 m under the embankment so
  // every 5 m triangle that reaches the road between the side walls (ground.js lids it and walls it at 7.5 m) is
  // flat, 7 m on the approaches.
  {
    const ax = 3099, az = 2344, L = Math.hypot(42, 116), ux = 42 / L, uz = 116 / L;
    for (let j = Math.floor((2300 - z0) / dx); j <= Math.ceil((2510 - z0) / dx); j++) {
      for (let i = Math.floor((3060 - x0) / dx); i <= Math.ceil((3190 - x0) / dx); i++) {
        const px = x0 + i * dx - ax, pz = z0 + j * dx - az, t = px * ux + pz * uz, s = Math.abs(pz * ux - px * uz);
        if (t < -8 || t > 130) continue;
        const w = t < 1.6 || t > 121.7 ? 7 : 9.5 + 5.1 * Math.min(1, (t - 1.6) / 6.4, (121.7 - t) / 6.4);
        if (s <= w) H[j * nx + i] = Math.min(H[j * nx + i], 24.6);
      }
    }
  }
  // BeltLine Northeast Trail under Piedmont Ave NE (OSM w226119769, bridge over the old rail cut): the DEM carries a
  // ~3 m hump under the bridge (-28.2 to -25.0 to -27.7), leaving ~1.8 m headroom. Grade the cut floor straight from
  // (2470.7, -2232.6) at -28.14 to (2431.7, -2319.2) at -27.87: full within 6 m of that line, eased out by 11 m.
  {
    const ax = 2470.7, az = -2232.6, bx = 2431.7, bz = -2319.2, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let j = Math.floor((-2335 - z0) / dx); j <= Math.ceil((-2215 - z0) / dx); j++) {
      for (let i = Math.floor((2415 - x0) / dx); i <= Math.ceil((2490 - x0) / dx); i++) {
        const px = x0 + i * dx - ax, pz = z0 + j * dx - az, t = px * ux + pz * uz, s = Math.abs(px * uz - pz * ux);
        if (t < 0 || t > L || s > 11) continue;
        const y = -28.14 + 0.27 * (t / L), e = Math.min(1, (11 - s) / 5, t / 10, (L - t) / 10), k = j * nx + i;
        H[k] -= e * Math.max(0, H[k] - y);
      }
    }
  }
  // The BeltLine under Edgewood Ave, Freedom Pkwy, Virginia Ave and Piedmont Ave: ground.js's decks run level from rim
  // to rim, which leaves the trail 3.2-4.3 m of headroom over the DEM's cut floor. Lower the floor by d (m) within 6 m
  // of the trail centreline (x, z, heading ux, uz; eased out by 11 m) across the deck (|t| <= 12 m along the trail),
  // easing back to the DEM at 4% along the trail, for about 4.6 m clear.
  for (const [cx, cz, ux, uz, d] of [[2945.2, 2255.7, -0.068, 0.998, 1.6], [3489.7, 1130, 0.004, 1, 0.75],
    [2727.4, -714.9, 0.541, 0.841, 1.5], [2446, -2290.4, -0.395, -0.919, 0.35]]) {
    const T = 12 + d / 0.04, R = T + 11;
    for (let j = Math.floor((cz - R - z0) / dx); j <= Math.ceil((cz + R - z0) / dx); j++) {
      for (let i = Math.floor((cx - R - x0) / dx); i <= Math.ceil((cx + R - x0) / dx); i++) {
        const px = x0 + i * dx - cx, pz = z0 + j * dx - cz, t = Math.abs(px * ux + pz * uz), s = Math.abs(px * uz - pz * ux);
        const e = Math.min(1, (11 - s) / 5, (T - t) / (T - 12));
        if (e > 0) H[j * nx + i] -= d * e;
      }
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
  const inPage = document.getElementById('pack');   // put there by tools/build.mjs
  const manifest = inPage ? JSON.parse(inPage.textContent) : await (await fetch(base + 'manifest.v2.json')).json();
  const total = manifest.files.reduce((s, f) => s + f.bytes, 0);
  let got = 0;
  const [wb, tb] = await Promise.all(manifest.files.map(async (f) =>
    gunzip(await fetchBytes(base + f.name, (n) => { got += n; onProgress(Math.min(1, got / total)); }))));
  const w = unpackWorld(wb);
  await breathe();
  const H = widen(w.terrain, unpackTerrain(tb, w.terrain.nx));
  await breathe();
  fixTerrain(w.terrain, H);
  await breathe();
  carveTrench(w, H);
  levelBeds(w.terrain, H);
  await breathe();
  const terrain = makeTerrain(w.terrain, H);
  await breathe();
  return decode(w, terrain);
}

// A second detailed region (tools/bake.py region()): a world of its own, `core` its rectangle, on the terrain of the
// first. Its file name carries its content's hash (src/regions/<name>.data.js), so a new deploy never meets an old one.
// strip: the ground beyond the first one's east edge (widen).
// decksOf: src/regions/decks.js. The region's world stands on its decks (terrain: their tops, decks.low: what is under them).
export async function loadRegion(url, terrain, decksOf, rest = async () => {}, due = () => false) {
  const b = await gunzip(await fetchBytes(url, () => {}));
  await rest();
  const w = unpackWorld(b);
  await rest();
  if (w.strip) {
    const { x, z, nx, h } = w.strip, T = terrain, i0 = Math.round((x - T.x0) / T.dx), j0 = Math.round((z - T.z0) / T.dx);
    // a height every 10 m, the ones between half way
    for (let j = 0, n = 2 * h.length / nx - 1; j < n; j++) for (let i = 0; i < 2 * nx - 1; i++) {
      const a = (j >> 1) * nx + (i >> 1), b = a + (i & 1), c = (j & 1) * nx;
      T.H[(j0 + j) * T.nx + i0 + i] = (h[a] + h[b] + h[a + c] + h[b + c]) * 0.025;
    }
  }
  const decks = w.decks && await decksOf({ ...w.decks, rings: w.decks.rings.map(m) }, terrain);   // (decksOf may take its time)
  await rest();
  return { ...await decode(w, decks ? decks.upper : terrain, due, rest), decks };
}

// Facade types of downtown's ordinary buildings (tools/bake.py `ft`): the archetype of buildings.js, its window [bay m, width,
// sill, head (fractions)] and whether it is a curtain wall. Sizes read from photographs, +-20 %.
const FT = {
  P: ['office', [3.2, 0.41, 0.21, 0.71]], S: ['commercial', [2.4, 0.46, 0.24, 0.72]], A: ['office', [3.6, 0.5, 0.25, 0.81]], D: ['office', [4, 0.6, 0.06, 0.76]], M: ['office', [4, 0.38, 0.15, 0.65]],
  R: ['office', [1.5, 0.5, 0, 1]], B: ['office', [6, 1, 0.28, 0.8]], G: ['office', [8.5, 0.82, 0.06, 0.94]], L: ['office', [6, 0, 0, 0]],   // ribs, bands, a large grid, blank walls
  C: ['tower', null, true], K: ['deck'], H: ['church'], W: ['industrial'],
  w: ['house'], v: ['house'], b: ['house'], r: ['house'], n: ['house'], m: ['house'], t: ['house'],   // the east side's houses: HOUSES in buildings.js
};

// The packed world in metres: the shapes AGENTS.md "World data" lists. A region's in pieces: rest() when due().
async function decode(w, terrain, due = () => false, rest) {
  const map = async (a, f) => { const o = new Array(a.length); for (let i = 0; i < a.length; i++) { if (due()) await rest(); o[i] = f(a[i]); } return o; };
  const buildings = await map(w.buildings, (b) => {
    const ring = m(b.r);
    const { cx, cz, area } = centroidArea(ring);
    const st = terrain.ringStats(ring);
    const t = FT[b.ft], f = { ...(t && { arch: t[0], win: t[1], cw: !!t[2] }), ...FIX[b.id] };
    const h = f.h ?? b.h * 0.1, mh = f.mh ?? (b.mh || (w.region && b.t === 'bridge' ? 50 : 0)) * 0.1;   // downtown's skywalks: 5 m clear (estimated) where OSM has no min_height
    return {
      id: b.id, ring, holes: b.hl ? b.hl.map(m) : null, h, mh, roofH: f.rh ?? (b.rh || 0) * 0.1, levels: f.lv ?? (b.lv || 0),
      type: b.t, name: f.n ?? (b.n || ''), roof: f.roof ?? (b.rs || ''), roofColor: f.rc || b.rc || '', color: f.color || b.bc || '', arch: f.arch || '', win: f.win || null, material: b.bm || '', style: b.ft > 'a' ? b.ft : '',
      glass: f.glass || b.bg || '', cw: f.cw ?? null, crown: f.crown || '',
      amenity: b.am || '', part: !!b.part, hasParts: !!b.hp, of: b.of || '', campus: !!b.cp, outer: !!b.o, cx, cz, area,
      y0: st.min, pad: st.median, top: st.median + h, bottom: st.median + mh,
    };
  });
  // Parts stand on their outline's pad so one building never steps on a slope.
  const byId = new Map(buildings.map((b) => [b.id, b]));
  for (const b of buildings) {
    const o = b.of && byId.get(b.of);
    if (!o) continue;
    if (w.region) { b.arch ||= o.arch; b.win ||= o.win; b.cw ??= o.cw; }
    b.pad = o.pad; b.y0 = Math.min(b.y0, o.y0); b.top = b.pad + b.h; b.bottom = b.pad + b.mh;
  }
  const roads = (await map(w.roads, (r) => {
    const f = ROAD_FIX[r.id] || {}, bl = f.bl ?? (r.bl || 0), pk = r.pk || 0, cy = r.cy || 0;
    return besideCuts({
      id: r.id, kind: r.k, name: r.n || '', width: f.w ?? r.w * 0.1, pts: m(r.p), surface: r.s || '', bridge: !!(f.br ?? r.br),
      tunnel: !!r.tn, low: !!r.lo, closed: !!r.cl, layer: r.ly || 0, lanes: f.ln ?? (r.ln || 0), oneway: !!r.ow, footway: r.fw || '',
      // An odd count with no split tagged and no centre turn lane: the extra lane runs forward.
      lanesBack: f.lb ?? (r.lb || (!r.ow && !r.tw && r.ln > 2 && r.ln % 2 ? r.ln >> 1 : 0)), bike: bl, park: pk, marking: r.cm || '',
      // Two-way left-turn lane in the middle; turn lanes by OSM ('l|-|tr', left to right, forward and backward); mph.
      turnLane: f.tw ?? !!r.tw, turnF: r.tl || '', turnB: r.tb || '', mph: r.ms || 0,
      // cycle: 1 / 2 a two-way cycle track along the left / right kerb, 3 a protected one-way bike lane at the right kerb.
      // medL: metres of hatched paint at the left of a one-way road. inL / inR: metres of the carriageway that bike, parking
      // and cycle lanes (and that paint) take on the left / right of the travel lanes.
      cycle: cy, medL: (r.il || 0) * 0.1, inL: (bl & 1) * 1.5 + (pk & 1) * 2.2 + (cy === 1 ? CY_W[1] : 0) + (r.il || 0) * 0.1, inR: (bl >> 1) * 1.5 + (pk >> 1) * 2.2 + (cy > 1 ? CY_W[cy] : 0),
      // Side bits (1 left, 2 right): kerbed bike track, buffered bike lane, sharrows, diagonal parking; bus-only lanes (bit 0 = leftmost).
      track: r.ct || 0, buffer: r.cb || 0, sharrow: r.cs || 0, diagonal: r.pd || 0, busLanes: r.bu || 0,
      signal: !!r.xs, island: !!r.ci, calming: r.tc || '',   // crossings: signalised, refuge island; traffic_calming
    });
  })).flat();
  const areas = w.areas.filter((a) => !DROP_AREAS.has(a.id)).map((a) => ({ id: a.id, kind: a.k, name: a.n || '', ring: m(a.r), holes: a.hl ? a.hl.map(m) : null, tag: a.tg || '' }));
  // heading: compass degrees of the traffic the sign faces.
  const stops = (w.stops || []).map((s) => ({ x: s.x * 0.1, z: s.z * 0.1, heading: s.d, all: !!s.a, yield: !!s.y, way: s.w }));
  const busStops = (w.busstops || []).map((s) => ({ x: s.x * 0.1, z: s.z * 0.1, name: s.n || '', shelter: !!s.s, bench: !!s.b }));
  const barriers = (w.barriers || []).map((b) => ({ kind: b.k, pts: m(b.p) }));

  return {
    origin: w.origin, core: w.core, outer: w.outer, terrain,
    buildings, byId, roads, areas, barriers, stops, busStops, props: (w.props || []).map((p) => ({ k: p.k, x: p.x * 0.1, z: p.z * 0.1 })),
    // Downtown's measured extras: tree sizes [height in 0.5 m, crown radius in 0.2 m], painted stop bars [x1, z1, x2, z2], painted arrows.
    trees: m(w.trees), grown: w.grown, bars: w.bars && m(w.bars), marks: w.marks && [...w.marks.k].map((k, i) => ({ k, x: w.marks.p[i * 2] * 0.1, z: w.marks.p[i * 2 + 1] * 0.1, a: w.marks.a[i] * Math.PI / 90 })),
    pois: w.pois.filter((p) => POI_FIX[p.src] !== '').map((p) => ({ ...p, n: POI_FIX[p.src] || p.n, x: p.x * 0.1, z: p.z * 0.1 })).concat(w.region ? [] : POI_ADD),
    campus: w.campus ? w.campus.map(m) : [],
  };
}
