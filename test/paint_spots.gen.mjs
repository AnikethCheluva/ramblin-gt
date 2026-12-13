// Writes src/modules/paint_spots.js: where Last Jacket Standing puts loot, Hive Cells, the last ring, benches and vehicles, baked from
// data/world.json, data/downtown.json and data/eastside.json (coordinates in decimetres). Run by hand after a data change:
//   node test/paint_spots.gen.mjs
// Every spot lies outside every building, off motorways and trunks and their links, off water, and away from places that are
// no place for a paint fight: the National Center for Civil and Human Rights, churches, chapels, hospitals, schools,
// places of worship and cemeteries. test/paint_rules.test.js checks the output against the same data.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SITES, siteAt, areaOf } from '../src/modules/paint_rules.js';

export const BOUNDS = [-2000, -2400, 4200, 2600];
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(ROOT + 'data/' + f + '.json', 'utf8'));
const files = ['world', 'downtown', 'eastside'].map(read);
const m = (a) => Array.from(a, (v) => v / 10);

// ---------------------------------------------------------------- what is there
const builds = [], roads = [], waters = [], bad = [], open = [], parks = [], lots = [];
for (const f of files) {
  for (const b of f.buildings) {
    const r = m(b.r);
    if (r.length < 6) continue;
    let a = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length;
      a += r[i] * r[j + 1] - r[j] * r[i + 1];
      x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]);
    }
    const o = { r, a: a / 2, box: [x0, z0, x1, z1], t: b.t, n: b.n || '' };
    builds.push(o);
    if (/^(church|chapel|cathedral|hospital|school|mosque|synagogue|temple)$/.test(b.t || '')) bad.push({ box: [x0 - 30, z0 - 30, x1 + 30, z1 + 30] });
  }
  for (const r of f.roads) {
    const p = m(r.p), hw = (r.w || 60) / 20;
    if (/^(motorway|trunk)(_link)?$/.test(r.k)) roads.push({ p, hw: hw + 2.5, hard: true });
    else if (/^(residential|tertiary|secondary|primary|living_street|unclassified)$/.test(r.k)) roads.push({ p, hw, kerb: true, k: r.k });
    else if (r.k === 'footway' || r.k === 'pedestrian') roads.push({ p, hw: 1, foot: true });
  }
  for (const a of f.areas || []) {
    const r = m(a.r);
    if (a.k === 'water') waters.push(r);
    if (a.k === 'lu_religious' || /cemet|grave/i.test(String(a.tg || '') + ' ' + (a.n || ''))) bad.push({ ring: r });
    if (/^(grass|pitch|plaza|sports|track)$/.test(a.k)) open.push({ r, k: a.k, n: a.n || '' });
    if (a.k === 'parking') lots.push(r);
  }
  for (const p of f.pois || []) {
    if (/place_of_worship|amenity:school|amenity:hospital|grave_yard|cemetery/.test(p.k)) bad.push({ box: [p.x / 10 - 40, p.z / 10 - 40, p.x / 10 + 40, p.z / 10 + 40] });
    if (/leisure:park/.test(p.k)) parks.push([p.x / 10, p.z / 10]);
  }
}
bad.push({ box: [396 - 120, 1175 - 120, 396 + 120, 1175 + 120] });   // the National Center for Civil and Human Rights
const busStops = files.flatMap((f) => (f.busstops || []).map((s) => [s.x / 10, s.z / 10]));

// a grid of buildings and hard roads, for the checks
const G = 40, grid = new Map(), key = (i, j) => i * 100000 + j;
const add = (box, o) => { for (let i = Math.floor(box[0] / G); i <= Math.floor(box[2] / G); i++) for (let j = Math.floor(box[1] / G); j <= Math.floor(box[3] / G); j++) { const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); } };
for (const b of builds) add(b.box, b);
for (const r of roads) if (r.hard) for (let i = 0; i + 3 < r.p.length; i += 2) { const s = { seg: [r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]], hw: r.hw }; add([Math.min(s.seg[0], s.seg[2]) - s.hw, Math.min(s.seg[1], s.seg[3]) - s.hw, Math.max(s.seg[0], s.seg[2]) + s.hw, Math.max(s.seg[1], s.seg[3]) + s.hw], s); }

export function inRing(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
}
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const ringD = (r, x, z) => { let d = 1e9; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; d = Math.min(d, segD(x, z, r[i], r[i + 1], r[j], r[j + 1])); } return d; };
const inBox = (b, x, z, pad = 0) => x >= b[0] - pad && x <= b[2] + pad && z >= b[1] - pad && z <= b[3] + pad;
/** Why (x, z) is no spot, or '' when it is one. pad: metres it keeps from every wall. */
export function why(x, z, pad = 1.2) {
  if (x < BOUNDS[0] + 20 || x > BOUNDS[2] - 20 || z < BOUNDS[1] + 20 || z > BOUNDS[3] - 20) return 'bounds';
  for (const o of grid.get(key(Math.floor(x / G), Math.floor(z / G))) || []) {
    if (o.r && inBox(o.box, x, z, pad) && (inRing(o.r, x, z) || ringD(o.r, x, z) < pad)) return 'building';
    if (o.seg && segD(x, z, ...o.seg) < o.hw) return 'highway';
  }
  for (const w of waters) if (inRing(w, x, z)) return 'water';
  for (const b of bad) if (b.box ? inBox(b.box, x, z) : inRing(b.ring, x, z)) return 'excluded';
  return '';
}

// ---------------------------------------------------------------- loot spots
const loot = [], cells = [], taken = new Map();   // taken: cell of 60 m -> count
const cellKey = (x, z, s) => key(Math.floor(x / s), Math.floor(z / s));
function put(list, x, z, flags, cap, size) {
  const k = cellKey(x, z, size) + size * 1e9;
  if ((taken.get(k) || 0) >= cap) return false;
  for (const p of list) if (Math.abs(p[0] - x) < 9 && Math.abs(p[1] - z) < 9) return false;
  for (const p of cells) if (Math.abs(p[0] - x) < 9 && Math.abs(p[1] - z) < 9) return false;
  if (why(x, z)) return false;
  taken.set(k, (taken.get(k) || 0) + 1);
  list.push([Math.round(x), Math.round(z), flags]);
  return true;
}
// building fronts: the middle of the longest wall, 2 m out
const fronts = [];
for (const b of builds) {
  if (Math.abs(b.a) < 120) continue;
  const r = b.r, s = Math.sign(b.a);
  let best = -1, bl = 0;
  for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, l = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]); if (l > bl) { bl = l; best = i; } }
  const j = (best + 2) % r.length, dx = (r[j] - r[best]) / bl, dz = (r[j + 1] - r[best + 1]) / bl;
  for (const out of [3, 5]) {
    const x = (r[best] + r[j]) / 2 + dz * s * out, z = (r[best + 1] + r[j + 1]) / 2 - dx * s * out;
    if (!why(x, z, 1.5)) { fronts.push([x, z]); break; }
  }
}
// a stable order, the same on every run: by place
fronts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const hash = (x, z) => { let h = Math.imul(Math.round(x) * 73856093 ^ Math.round(z) * 19349663, 0x9E3779B1); return ((h >>> 0) % 1000) / 1000; };
// Hive Cells: fronts inside sites, one per 40 m of the site's radius
for (const [i, S] of SITES.entries()) {
  const want = Math.max(1, Math.round(S[3] / 40)), mine = fronts.filter(([x, z]) => siteAt(x, z) === i).sort((a, b) => hash(a[0], a[1]) - hash(b[0], b[1]));
  let n = 0;
  for (const [x, z] of mine) {
    if (n >= want) break;
    if (cells.some((c) => Math.hypot(c[0] - x, c[1] - z) < 25)) continue;
    cells.push([Math.round(x), Math.round(z)]); n++;
  }
}
for (const [x, z] of fronts) { const s = siteAt(x, z); if (s >= 0) put(loot, x, z, SITES[s][4], 6, 60); }
// open ground in every site: a grid 16 m apart, until the site holds one spot per 9 m of its radius
for (const [i, S] of SITES.entries()) {
  const want = Math.max(7, Math.round(S[3] / 9)), have = () => loot.filter((p) => siteAt(p[0], p[1]) === i).length, pts = [];
  for (let x = S[1] - S[3]; x <= S[1] + S[3]; x += 16) for (let z = S[2] - S[3]; z <= S[2] + S[3]; z += 16) if (siteAt(x, z) === i) pts.push([x, z]);
  pts.sort((a, b) => hash(a[0], a[1]) - hash(b[0], b[1]));
  for (const [x, z] of pts) { if (have() >= want) break; put(loot, x, z, S[4], 8, 60); }
}
for (const [x, z] of fronts) if (siteAt(x, z) < 0 && hash(x, z) < 0.5) put(loot, x, z, 0, 1, 150);
// kerbs of streets: low-end loot (flag 4)
for (const r of roads) {
  if (!r.kerb && !r.foot) continue;
  for (let i = 0; i + 3 < r.p.length; i += 2) {
    const ax = r.p[i], az = r.p[i + 1], bx = r.p[i + 2], bz = r.p[i + 3], l = Math.hypot(bx - ax, bz - az);
    if (l < 20) continue;
    const dx = (bx - ax) / l, dz = (bz - az) / l, side = hash(ax, az) < 0.5 ? 1 : -1, x = (ax + bx) / 2 + dz * side * (r.hw + 1.6), z = (az + bz) / 2 - dx * side * (r.hw + 1.6);
    if (r.foot && areaOf(x, z) !== 0) continue;
    if (hash(x, z) < 0.35) put(loot, x, z, 4 | Math.max(0, siteAt(x, z) >= 0 ? SITES[siteAt(x, z)][4] : 0), 1, 200);
  }
}
for (const [x, z] of busStops) put(loot, x + 2, z + 2, 4, 2, 60);
for (const o of open) if (o.k === 'plaza') { let cx = 0, cz = 0; for (let i = 0; i < o.r.length; i += 2) { cx += o.r[i]; cz += o.r[i + 1]; } cx /= o.r.length / 2; cz /= o.r.length / 2; if (inRing(o.r, cx, cz)) put(loot, cx, cz, siteAt(cx, cz) >= 0 ? SITES[siteAt(cx, cz)][4] : 0, 2, 60); }
// Too many: drop low-end kerb spots first, then plain fronts, by hash, until 1124 are left
const LOOT_MAX = 1124;
for (const pass of [(p) => p[2] & 4, (p) => (p[2] & 3) === 0]) {
  const extra = loot.length - LOOT_MAX;
  if (extra <= 0) break;
  const cut = new Set(loot.filter(pass).sort((a, b) => hash(a[0] + 7, a[1]) - hash(b[0] + 7, b[1])).slice(0, extra));
  for (let i = loot.length; i--;) if (cut.has(loot[i])) loot.splice(i, 1);
}
loot.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
cells.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

// ---------------------------------------------------------------- the last ring's spots: open lawns, pitches, plazas and parks, 8 or more per area
const finals = [];
for (const o of open) {
  let cx = 0, cz = 0, a = 0;
  for (let i = 0; i < o.r.length; i += 2) { const j = (i + 2) % o.r.length; const c = o.r[i] * o.r[j + 1] - o.r[j] * o.r[i + 1]; a += c; cx += (o.r[i] + o.r[j]) * c; cz += (o.r[i + 1] + o.r[j + 1]) * c; }
  if (Math.abs(a / 2) < 1500) continue;
  cx /= 3 * a; cz /= 3 * a;
  if (!inRing(o.r, cx, cz) || ringD(o.r, cx, cz) < 12 || why(cx, cz, 15)) continue;
  if (finals.some((f) => Math.hypot(f[0] - cx, f[1] - cz) < 120)) continue;
  finals.push([Math.round(cx), Math.round(cz), areaOf(cx, cz)]);
}
for (const [x, z] of parks) if (!why(x, z, 15) && !finals.some((f) => Math.hypot(f[0] - x, f[1] - z) < 120)) finals.push([Math.round(x), Math.round(z), areaOf(x, z)]);
const FINAL_MAX = 72, byArea = [0, 1, 2, 3, 4].map((a) => finals.filter((f) => f[2] === a).sort((p, q) => hash(p[0], p[1]) - hash(q[0], q[1])));
const final = [];
for (let k = 0; final.length < FINAL_MAX && byArea.some((l) => l.length > k); k++) for (const l of byArea) if (l[k] && final.length < FINAL_MAX) final.push(l[k]);
final.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

// ---------------------------------------------------------------- benches, scooters, trucks
const pickNear = (list, x, z, used, min = 30) => { let best = null, bd = 1e9; for (const p of list) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd && !used.some((u) => Math.hypot(u[0] - p[0], u[1] - p[1]) < min)) { bd = d; best = p; } } return best; };
const BENCH_AT = [[-350, -270], [60, -455], [-203, -450], [262, -345], [760, -215], [1016, -713], [411, 1673], [527, 2300], [2915, 150], [3076, 1990]];   // maker spaces, workshops and squares
const bench = [];
for (const [x, z] of BENCH_AT) { const p = pickNear(fronts, x, z, bench.concat(loot.filter((l) => Math.hypot(l[0] - x, l[1] - z) < 6)), 40); if (p) bench.push([Math.round(p[0]), Math.round(p[1])]); }
const SCOOT_AT = [[0, 0], [244, 254], [-116, 79], [552, 320], [262, -345], [50, -270], [-615, -110], [-684, -520], [-768, -1105], [-222, -1821], [760, -215], [1016, -713],
  [1035, 420], [924, -1610], [2060, -1150], [-1330, -950], [411, 1673], [901, 1674], [527, 2300], [-326, 2128], [2915, 150], [2985, 670], [3076, 1990], [3500, 300]];
const scoot = [];
const kerbs = loot.filter((p) => p[2] & 4).concat(busStops.map(([x, z]) => [x - 2, z - 2]).filter(([x, z]) => !why(x, z, 2)));
for (const [x, z] of SCOOT_AT) { const p = pickNear(kerbs.concat(fronts), x, z, scoot, 30); if (p && !why(p[0] + 1.5, p[1], 1.5)) scoot.push([Math.round(p[0] + 1.5), Math.round(p[1])]); else if (p) scoot.push([Math.round(p[0]), Math.round(p[1])]); }
const TRUCK_AT = [[900, -500], [1100, 300], [600, 1300], [900, 2000], [-300, 1900], [2900, 400], [3100, 1800], [-300, -1750]];
const lotSpots = lots.map((r) => { let cx = 0, cz = 0; for (let i = 0; i < r.length; i += 2) { cx += r[i]; cz += r[i + 1]; } return [cx / (r.length / 2), cz / (r.length / 2), r]; }).filter(([x, z, r]) => inRing(r, x, z) && ringD(r, x, z) > 5 && !why(x, z, 4));
const truck = [];
for (const [x, z] of TRUCK_AT) { const p = pickNear(lotSpots, x, z, truck, 200); if (p) truck.push([Math.round(p[0]), Math.round(p[1])]); }

// ---------------------------------------------------------------- write
const flat = (l, n) => l.map((p) => p.slice(0, n).join(',')).join(',');
const counts = [0, 1, 2, 3, 4].map((a) => loot.filter((p) => areaOf(p[0], p[1]) === a).length);
const text = `// Generated by test/paint_spots.gen.mjs from data/world.json, downtown.json and eastside.json. Do not edit: run it again.
// Metres. LOOT [x, z, flags] (flags: rich 0-2 of the site it is in, + 4 at a kerb), CELLS [x, z] Hive Cells, FINAL [x, z] where the
// last ring may end, BENCH [x, z] Tune-up Benches, SCOOT and TRUCK [x, z] where the vehicles stand at the start. BOUNDS: the play box.
// ${loot.length} loot spots (campus ${counts[0]}, Midtown ${counts[1]}, Downtown ${counts[2]}, east side ${counts[3]}, west ${counts[4]}), ${cells.length} cells, ${final.length} finals.
export const BOUNDS = ${JSON.stringify(BOUNDS)};
export const LOOT = new Int16Array([${flat(loot, 3)}]);
export const CELLS = new Int16Array([${flat(cells, 2)}]);
export const FINAL = new Int16Array([${flat(final, 2)}]);
export const BENCH = new Int16Array([${flat(bench, 2)}]);
export const SCOOT = new Int16Array([${flat(scoot, 2)}]);
export const TRUCK = new Int16Array([${flat(truck, 2)}]);
`;
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  fs.writeFileSync(ROOT + 'src/modules/paint_spots.js', text);
  console.log(`loot ${loot.length} [${counts}], cells ${cells.length}, finals ${final.length} [${[0, 1, 2, 3, 4].map((a) => final.filter((f) => f[2] === a).length)}], bench ${bench.length}, scoot ${scoot.length}, truck ${truck.length}, ${text.length} bytes`);
}
