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
// Dense in and around buildings and at every named site, lighter along streets, sparse in empty land. Built-up land (builtUp: three
// buildings within 70 m) has a spot within 60 m of nearly every point; every site holds SITE_MIN or more within its radius + 20 m.
export const SITE_MIN = 18, NEAR = 60;
const FRONT_CELL = 100, KERB_CELL = 180, HOLE = 65;   // m: a front per cell outside sites, a kerb per cell, a hole in built-up land this far from any spot
const loot = [], cells = [], taken = new Map();   // taken: cell of a size -> count
const cellKey = (x, z, s) => key(Math.floor(x / s), Math.floor(z / s));
const near = new Map(), NG = 20;   // spots by 20 m cell, for the spacing check
const nearKey = (x, z) => key(Math.floor(x / NG), Math.floor(z / NG));
function crowded(x, z, d) {
  for (let i = Math.floor((x - d) / NG); i <= Math.floor((x + d) / NG); i++) for (let j = Math.floor((z - d) / NG); j <= Math.floor((z + d) / NG); j++)
    for (const p of near.get(key(i, j)) || []) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < d * d) return true;
  return false;
}
function put(list, x, z, flags, cap, size, gap = 9) {
  x = Math.round(x); z = Math.round(z);   // (checked where it is stored)
  const k = cellKey(x, z, size) + size * 1e9;
  if ((taken.get(k) || 0) >= cap) return false;
  if (crowded(x, z, gap)) return false;
  for (const p of cells) if (Math.abs(p[0] - x) < 9 && Math.abs(p[1] - z) < 9) return false;
  if (why(x, z)) return false;
  taken.set(k, (taken.get(k) || 0) + 1);
  const p = [Math.round(x), Math.round(z), flags];
  list.push(p);
  const nk = nearKey(p[0], p[1]);
  if (!near.has(nk)) near.set(nk, []);
  near.get(nk).push(p);
  return true;
}
const richAt = (x, z) => { const s = siteAt(x, z); return s >= 0 ? SITES[s][4] : 0; };
// built-up land: three buildings (their middles) within 70 m
const mids = new Map();
for (const b of builds) { const x = (b.box[0] + b.box[2]) / 2, z = (b.box[1] + b.box[3]) / 2, k = key(Math.floor(x / 70), Math.floor(z / 70)); if (!mids.has(k)) mids.set(k, []); mids.get(k).push([x, z]); }
export function builtUp(x, z) {
  let n = 0;
  for (let i = Math.floor(x / 70) - 1; i <= Math.floor(x / 70) + 1; i++) for (let j = Math.floor(z / 70) - 1; j <= Math.floor(z / 70) + 1; j++)
    for (const [bx, bz] of mids.get(key(i, j)) || []) if ((bx - x) ** 2 + (bz - z) ** 2 < 4900 && ++n >= 3) return true;
  return false;
}
// building fronts: the middle of the longest wall, and of every other wall 14 m or longer, 3 or 5 m out
const fronts = [];
for (const b of builds) {
  if (Math.abs(b.a) < 60) continue;
  const r = b.r, s = Math.sign(b.a), walls = [];
  for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; walls.push([Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]), i]); }
  walls.sort((p, q) => q[0] - p[0] || p[1] - q[1]);
  for (const [n, [bl, best]] of walls.entries()) {
    if (n > 0 && bl < 14) break;
    const j = (best + 2) % r.length, dx = (r[j] - r[best]) / bl, dz = (r[j + 1] - r[best + 1]) / bl;
    for (const out of [3, 5]) {
      const x = (r[best] + r[j]) / 2 + dz * s * out, z = (r[best + 1] + r[j + 1]) / 2 - dx * s * out;
      if (!why(x, z, 1.5)) { fronts.push([x, z]); break; }
    }
  }
}
// a stable order, the same on every run: by place
fronts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const hash = (x, z) => { let h = Math.imul(Math.round(x) * 73856093 ^ Math.round(z) * 19349663, 0x9E3779B1); return ((h >>> 0) % 1000) / 1000; };
const byHash = (l) => l.sort((a, b) => hash(a[0], a[1]) - hash(b[0], b[1]) || a[0] - b[0] || a[1] - b[1]);
// Hive Cells: fronts inside sites, one per 40 m of the site's radius
for (const [i, S] of SITES.entries()) {
  const want = Math.max(1, Math.round(S[3] / 40)), mine = byHash(fronts.filter(([x, z]) => siteAt(x, z) === i));
  let n = 0;
  for (const [x, z] of mine) {
    if (n >= want) break;
    if (cells.some((c) => Math.hypot(c[0] - x, c[1] - z) < 25)) continue;
    cells.push([Math.round(x), Math.round(z)]); n++;
  }
}
// sites: their fronts, then open ground 10 m apart inside, then in a 20 m band round it, until one per 600 m² (SITE_MIN at least)
for (const [x, z] of byHash(fronts.slice())) if (siteAt(x, z) >= 0) put(loot, x, z, richAt(x, z), 8, 40);
export const siteCount = (list, i, step = 3) => { const S = SITES[i], R2 = (S[3] + 20) ** 2; let n = 0; for (let k = 0; k < list.length; k += step) if ((list[k] - S[1]) ** 2 + (list[k + 1] - S[2]) ** 2 < R2) n++; return n; };
for (const [i, S] of SITES.entries()) {
  const want = Math.max(SITE_MIN, Math.round(Math.PI * S[3] * S[3] / 600)), flat = () => loot.flatMap((p) => [p[0], p[1]]);
  let have = siteCount(flat(), i, 2);
  for (const band of [[0, S[3]], [S[3], S[3] + 20]]) {
    const pts = [];
    for (let x = S[1] - band[1]; x <= S[1] + band[1]; x += 10) for (let z = S[2] - band[1]; z <= S[2] + band[1]; z += 10) { const d = Math.hypot(x - S[1], z - S[2]); if (d >= band[0] && d < band[1]) pts.push([x, z]); }
    for (const [x, z] of byHash(pts)) { if (have >= want) break; if (put(loot, x, z, S[4], 12, 40)) have++; }
  }
}
// around buildings outside the sites: a front per FRONT_CELL m
for (const [x, z] of byHash(fronts.slice())) if (siteAt(x, z) < 0) put(loot, x, z, 0, 1, FRONT_CELL);
// kerbs of streets: low-end loot (flag 4), lighter
for (const r of roads) {
  if (!r.kerb && !r.foot) continue;
  for (let i = 0; i + 3 < r.p.length; i += 2) {
    const ax = r.p[i], az = r.p[i + 1], bx = r.p[i + 2], bz = r.p[i + 3], l = Math.hypot(bx - ax, bz - az);
    if (l < 20) continue;
    const dx = (bx - ax) / l, dz = (bz - az) / l, side = hash(ax, az) < 0.5 ? 1 : -1, x = (ax + bx) / 2 + dz * side * (r.hw + 1.6), z = (az + bz) / 2 - dx * side * (r.hw + 1.6);
    if (r.foot && areaOf(x, z) !== 0) continue;
    if (hash(x, z) < 0.35) put(loot, x, z, 4 | richAt(x, z), 1, KERB_CELL);
  }
}
for (const [x, z] of busStops) put(loot, x + 2, z + 2, 4, 2, 60);
for (const o of open) if (o.k === 'plaza') { let cx = 0, cz = 0; for (let i = 0; i < o.r.length; i += 2) { cx += o.r[i]; cz += o.r[i + 1]; } cx /= o.r.length / 2; cz /= o.r.length / 2; if (inRing(o.r, cx, cz)) put(loot, cx, cz, richAt(cx, cz), 2, 60); }
// holes: built-up land HOLE m from any spot gets one (a front near, else open ground), empty land 110 m from any gets a low-end one
const fcell = new Map();
for (const f of fronts) { const k = key(Math.floor(f[0] / 30), Math.floor(f[1] / 30)); if (!fcell.has(k)) fcell.set(k, []); fcell.get(k).push(f); }
const ring = (x, z, rs) => { const out = [[x, z]]; for (const r of rs) for (let a = 0; a < 8; a++) out.push([x + Math.cos(a * 0.785) * r, z + Math.sin(a * 0.785) * r]); return out; };
for (const [step, gap, urban] of [[30, HOLE, true], [150, 110, false]]) {
  for (let x = BOUNDS[0] + 25; x < BOUNDS[2] - 20; x += step) for (let z = BOUNDS[1] + 25; z < BOUNDS[3] - 20; z += step) {
    if (builtUp(x, z) !== urban || crowded(x, z, gap)) continue;
    const fs = urban ? [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => fcell.get(key(Math.floor(x / 30) + i, Math.floor(z / 30) + j)) || [])).filter((f) => Math.abs(f[0] - x) < 30 && Math.abs(f[1] - z) < 30).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)) : [];
    for (const [px, pz] of fs.concat(ring(x, z, urban ? [8, 16, 24] : [15, 30, 50]))) if (put(loot, px, pz, urban ? richAt(px, pz) : 4, 99, 50)) break;
  }
}
// a ceiling: drop low-end kerb spots first, then plain fronts outside sites, by hash
export const LOOT_MAX = 6500;
for (const pass of [(p) => p[2] & 4, (p) => (p[2] & 3) === 0 && siteAt(p[0], p[1]) < 0]) {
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
// a scooter stands beside its spot, 4.5 m clear of any Hive Cell or bench: one press of Q (one USE) has one thing to do there
const clear = (x, z) => !why(x, z, 1.5) && !cells.concat(bench).some((c) => Math.hypot(c[0] - x, c[1] - z) < 4.5);
for (const [x, z] of SCOOT_AT) {
  const p = pickNear(kerbs.concat(fronts), x, z, scoot, 30);
  if (!p) continue;
  const at = [[1.5, 0], [4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5], [6, 0], [-6, 0], [0, 6], [0, -6]].map(([dx, dz]) => [p[0] + dx, p[1] + dz]).find(([a, b]) => clear(a, b)) || p;
  scoot.push([Math.round(at[0]), Math.round(at[1])]);
}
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
