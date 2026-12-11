// Downtown's traffic signals: where they stand and which streets meet there. src/modules/signals.js builds the poles and
// heads and runs the phases, as on campus; this file only writes its site table, from the streets of the region's own pack
// (so it follows the pack when that changes). streetcar.js calls build() while downtown is made ready.
//
// Where: the OSM highway=traffic_signals nodes, and CITY: the City of Atlanta's list (Signalized_Intersections layer, read
// 2026-12-10; 115 of its 121 records here have a place). Each is walked along the streets to its junction; junctions
// within 26 m of each other are one site. Left out: what the campus table (signals.js SITES) has already.
// ponytail: a street's service drives get no head of their own; the six city records without a place are only there if
// OSM has them.
import { init as signals, SITES } from '../modules/signals.js';

export const meta = { key: 'dt_signals', name: 'Downtown traffic signals', osmIds: [] };

// x, z (m), flags: 1 leading walk, 2 all-way walk, 4 bike phase, 16 audible buttons, 32 a beacon over a crosswalk (HAWK)
const CITY = [278,2543,1,1000,2471,1,5,1144,17,656,2312,1,185,1373,4,645,1176,0,907,1180,1,772,1178,1,771,1254,0,629,1253,0,492,1252,0,769,1371,1,480,2498,1,1219,1376,1,44,2392,0,1041,1797,1,667,1858,1,1213,1799,1,1221,1139,1,560,2377,1,872,2093,0,491,1369,1,417,1797,0,616,1799,1,420,2458,1,355,2410,1,489,1512,1,627,1512,1,487,1651,1,503,1106,16,502,1895,1,589,2570,17,1397,1942,1,1207,2231,1,830,2447,0,669,2449,32,110,1108,1,398,2623,1,1039,1938,1,-940,2207,0,-504,1836,1,351,1368,32,908,1092,1,4,1835,1,816,2226,2,-505,2026,0,501,1034,0,897,2383,1,691,2640,1,532,2072,1,730,1702,0,896,1871,1,-545,2638,0,483,2014,0,1217,1517,1,698,2249,1,1105,2564,1,764,1971,1,582,2126,1,650,2068,0,221,1610,1,1008,2229,1,1219,2436,1,767,1512,1,1045,1514,1,904,1512,1,956,2301,0,626,1652,0,278,1737,0,1043,1656,1,902,1653,1,-71,2117,0,643,1105,17,774,1104,1,726,2364,1,493,1199,0,819,2032,1,1209,2111,1,121,1473,1,354,1853,1,-507,2213,0,431,1954,1,-848,2211,0,-117,2221,0,230,2334,1,-508,2299,0,154,2463,1,-253,2600,0,107,2534,0,-500,1494,1,-519,1242,0,1071,1118,1,905,1372,1,747,2176,1,796,2081,32,158,1996,1,763,1652,1,-167,2470,0,553,1955,0,1059,2404,32,1226,1013,1,1112,2342,2,1211,1940,1,1215,1658,1,770,2297,1,1390,2236,1,900,1795,1,1399,1801,1,437,2299,1,1037,2109,1,1395,2113,1,1047,1374,1,628,1370,1,628,2182,1];
const RANK = { trunk: 5, primary: 4, secondary: 3, tertiary: 2, residential: 1, unclassified: 1, living_street: 1, busway: 1, trunk_link: 4, primary_link: 3, secondary_link: 2, tertiary_link: 2, motorway_link: 3 };
const SHORT = { Street: 'St', Avenue: 'Ave', Drive: 'Dr', Boulevard: 'Blvd', Place: 'Pl', Northwest: 'NW', Northeast: 'NE', Southwest: 'SW', Southeast: 'SE', Junior: 'Jr', West: 'W', International: 'Intl', Connector: 'Conn', 'Martin Luther King': 'M L King' };
export const shortName = (n) => n.replace(/^(North )?Martin Luther King/, 'M L King').replace(/Centennial Olympic Park/, 'Centennial Oly Pk').replace(/[A-Z][a-z]+/g, (w) => SHORT[w] || w);

// The rows signals.js wants ([id, name, x, z, kind, flags, legs], see there) and the names their legs point to.
export async function signalTable(world, rect, { taken = SITES, rest = () => 0, city = CITY, id = 'dt' } = {}) {
  const key = (x, z) => Math.round(x * 10) * 1e6 + Math.round(z * 10), at = new Map(), N = [], names = [];
  const node = (x, z) => { const k = key(x, z); let n = at.get(k); if (n === undefined) { at.set(k, n = N.length); N.push({ x, z, out: [] }); } return n; };
  const cross = [];
  for (const r of world.roads) {
    if (r.footway === 'crossing') cross.push(r.pts);
    if (!RANK[r.kind] || r.tunnel) continue;
    for (let i = 2; i < r.pts.length; i += 2) {
      const a = node(r.pts[i - 2], r.pts[i - 1]), b = node(r.pts[i], r.pts[i + 1]);
      if (a === b || (r.low && world.decks?.on((N[a].x + N[b].x) / 2, (N[a].z + N[b].z) / 2))) continue;   // (a street under a deck meets none of those on it)
      const l = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z);
      N[a].out.push({ to: b, r, d: 1, l }); N[b].out.push({ to: a, r, d: -1, l });
    }
  }
  const joint = (n) => N[n].out.length > 2;
  // the nodes within `far` metres of node n along the streets, nearest first: [node, metres]
  const reach = (n, far) => {
    const best = new Map([[n, 0]]), todo = [n];
    while (todo.length) { const a = todo.shift(), d = best.get(a); for (const o of N[a].out) { const e = d + o.l; if (e <= far && !(best.get(o.to) <= e)) { best.set(o.to, e); todo.push(o.to); } } }
    return [...best].sort((p, q) => p[1] - q[1]);
  };
  const nearest = (x, z, far, ok) => { let b = -1, bd = far; for (let n = 0; n < N.length; n++) { if (Math.abs(N[n].x - x) > far || Math.abs(N[n].z - z) > far) continue; const d = Math.hypot(N[n].x - x, N[n].z - z); if (d < bd && ok(n)) { bd = d; b = n; } } return b; };
  // a new node where a crosswalk within 25 m of (x, z) meets a street that has none there (crosswalks in two halves, with an island), or null
  const cut = (x, z) => {
    let b = null, bd = 25;
    for (const c of cross) for (let i = 2; i < c.length; i += 2) {
      const l = Math.hypot(c[i] - c[i - 2], c[i + 1] - c[i - 1]) || 1, ux = (c[i] - c[i - 2]) / l, uz = (c[i + 1] - c[i - 1]) / l;
      if (Math.hypot(c[i - 2] - x, c[i - 1] - z) > l + 28) continue;
      for (let a = 0; a < N.length; a++) if (Math.hypot(N[a].x - x, N[a].z - z) < 200) for (const o of N[a].out) {
        if (o.d < 0 || (RANK[o.r.kind] || 0) < 2) continue;
        const dx = (N[o.to].x - N[a].x) / o.l, dz = (N[o.to].z - N[a].z) / o.l, det = dx * uz - dz * ux;
        if (Math.abs(det) < 0.5) continue;
        const ex = c[i - 2] - N[a].x, ez = c[i - 1] - N[a].z, t = (ex * uz - ez * ux) / det, k = (ex * dz - ez * dx) / det;   // metres along the street, along the crosswalk
        const px = N[a].x + dx * t, pz = N[a].z + dz * t, d = Math.hypot(px - x, pz - z);
        if (t > -1 && t < o.l + 1 && k > -3 && k < l + 3 && d < bd) { bd = d; b = { a, o, t, px, pz }; }
      }
    }
    if (!b) return null;
    const { a, o, t } = b;
    if (t < 1 || t > o.l - 1) return t < 1 ? a : o.to;
    const m = N.push({ x: b.px, z: b.pz, out: [] }) - 1, back = N[o.to].out.find((q) => q.to === a && q.r === o.r), l1 = Math.hypot(b.px - N[a].x, b.pz - N[a].z), l2 = o.l - l1;
    N[m].out.push({ to: a, r: o.r, d: -1, l: l1 }, { to: o.to, r: o.r, d: 1, l: l2 });
    back.to = m; back.l = l2; o.to = m; o.l = l1;
    return m;
  };
  // a signal node stands at its junction or at a stop line before it; one that has no junction near is a crosswalk's
  const seeds = new Map();
  const seed = (n, flags) => seeds.set(n, (seeds.get(n) || 0) | flags);
  for (const p of world.props) if (p.k === 'signal') {
    await rest();
    const n = nearest(p.x, p.z, 4, () => true);
    if (n >= 0) seed((reach(n, 34).find(([m]) => joint(m)) || [n])[0], 0);
  }
  for (let i = 0; i < city.length; i += 3) {
    await rest();
    const hawk = city[i + 2] & 32, n = hawk ? -1 : nearest(city[i], city[i + 1], 32, joint);
    if (n >= 0) seed(n, city[i + 2]);
    else {   // on a crosswalk between two junctions: the middle of the one nearest to the city's point
      let b = null, bd = 16;
      for (const c of cross) for (let k = 2; k < c.length; k += 2) { const m = at.get(key(c[k], c[k + 1])); if (m === undefined) continue; const d = Math.hypot(c[k] - city[i], c[k + 1] - city[i + 1]); if (d < bd) { bd = d; b = m; } }
      if (b === null && hawk && city !== CITY) b = cut(city[i], city[i + 1]);   // (downtown keeps the table it has)
      if (b !== null) seed(b, city[i + 2] | 64);
    }
  }
  // one site per junction
  const sites = [], of = new Map();
  for (const n of seeds.keys()) {
    if (of.has(n)) continue;
    const s = { nodes: [], flags: 0 }, todo = [n];
    of.set(n, s);
    while (todo.length) {
      const a = todo.pop();
      s.nodes.push(a); s.flags |= seeds.get(a) || 0;
      for (const [m, d] of reach(a, 30)) if (!of.has(m) && d && Math.hypot(N[m].x - N[a].x, N[m].z - N[a].z) < 26 && (seeds.has(m) || (d < 14 && joint(m) && !(s.flags & 32)))) { of.set(m, s); todo.push(m); }
    }
    sites.push(s);
  }
  const rows = [];
  for (const s of sites) {
    await rest();
    const x = s.nodes.reduce((a, n) => a + N[n].x, 0) / s.nodes.length, z = s.nodes.reduce((a, n) => a + N[n].z, 0) / s.nodes.length;
    if (x < rect[0] || x > rect[2] || z < rect[1] || z > rect[3] || taken.some((t) => Math.hypot(t[2] - x, t[3] - z) < 40)) continue;
    const mid = s.flags & 96 || s.nodes.every((n) => !joint(n)), zebra = cross.filter((c) => Math.hypot(c[0] - x, c[1] - z) < 60), legs = [], inS = new Set(s.nodes), rad = Math.max(...s.nodes.map((n) => Math.hypot(N[n].x - x, N[n].z - z)));
    for (const n of s.nodes) for (const o0 of N[n].out) {
      if (inS.has(o0.to)) continue;
      // along the street to rad + 18 m, noting the first crosswalk
      const L = [[N[n].x, N[n].z]];
      let o = o0, d = o0.l, from = n;
      for (; ;) {
        L.push([N[o.to].x, N[o.to].z]);
        if (d > rad + 18 || N[o.to].out.length !== 2) break;
        const nx = N[o.to].out.find((q) => q.to !== from);
        if (!nx) break;
        from = o.to; o = nx; d += o.l;
      }
      if (d < 7 || inS.has(o.to)) continue;
      const [ex, ez] = L.slice(1).reduce((a, p) => (Math.hypot(p[0] - x, p[1] - z) < rad + 26 ? p : a), L[1]), [sx, sz] = L[0];
      const l = Math.hypot(ex - sx, ez - sz) || 1, ux = (ex - sx) / l, uz = (ez - sz) / l, r = o0.r, dir = o0.d;   // out of the junction
      let cw = -1;
      for (const c of zebra) for (let i = 3; i < c.length; i += 2) {   // where a crossing cuts the ray from (sx, sz) along (ux, uz)
        const ax = c[i - 3] - sx, az = c[i - 2] - sz, bx = c[i - 1] - sx, bz = c[i] - sz, sa = ax * uz - az * ux, sb = bx * uz - bz * ux;
        if (sa * sb > 0 || sa === sb) continue;
        const f = sa / (sa - sb), g = (ax + (bx - ax) * f) * ux + (az + (bz - az) * f) * uz;
        if (g > 1 && g < 26 && (cw < 0 || g < cw)) cw = g;
      }
      if (mid && zebra.some((c) => c.some((_, i) => !(i & 1) && Math.hypot(c[i] - sx, c[i + 1] - sz) < 0.3))) cw = 0;   // the crossing itself
      const off = (sx - x) * ux + (sz - z) * uz, one = r.oneway ? (dir > 0 ? 2 : 1) : 0, n0 = r.lanes || Math.max(1, Math.round(r.width / 3.3));
      const back = r.lanesBack || n0 >> 1, fwd = Math.max(1, r.oneway ? n0 : n0 - back), nin = one === 2 ? 0 : one === 1 ? fwd : Math.max(1, dir > 0 ? back : fwd), nout = one === 1 ? 0 : one === 2 ? fwd : Math.max(1, dir > 0 ? fwd : back);
      const hX = Math.max(5, ...s.nodes.flatMap((m) => N[m].out.filter((q) => q.r !== r && q.r.name !== r.name).map((q) => q.r.width / 2)));
      const stop = cw >= 0 ? cw + off + (cw ? 2.6 : 3.5) : Math.min(hX + off + 2.5, rad + 12);
      const px = sx + ux * (stop - off), pz = sz + uz * (stop - off), q = (v) => Math.round(v * 10) / 10, hw = r.width / 2;
      const nm = shortName(r.name);
      let ni = nm ? names.indexOf(nm) : -1;
      if (nm && ni < 0) ni = names.push(nm) - 1;
      legs.push([Math.round((Math.atan2(ux, -uz) * 180 / Math.PI + 360) % 360), nin, nout, q(r.width), one, cw >= 0 ? q(cw + off) : -1, q(stop), q(px + uz * hw), q(pz - ux * hw), one === 1 ? q(px - uz * hw) : 0, one === 1 ? q(pz + ux * hw) : 0, RANK[r.kind], ni]);
    }
    const ins = legs.filter((l) => l[1] > 0);
    if (!ins.length) continue;
    const bend = (a, b) => Math.abs(Math.sin((a[0] - b[0]) * Math.PI / 180)) > 0.4, axes = legs.some((a) => bend(a, legs[0]));
    const kind = s.flags & 32 ? 'h' : s.flags & 64 || !axes ? 'p' : 's';
    const label = [...new Set(legs.filter((l) => l[12] >= 0).map((l) => names[l[12]]))].slice(0, 2).join(' & ');
    rows.push([id + rows.length, label, Math.round(x * 10) / 10, Math.round(z * 10) / 10, kind, s.flags & 23, legs]);
  }
  return { rows, names };
}

export async function build(ctx, table) {   // table: the east side's own (src/regions/east_signals.js)
  if (ctx.npcs) ctx.npcs.traffic.approaches = ctx.ground.approaches;   // the cars' stop lines
  const s = await signals(ctx, await signalTable(ctx.world, ctx.world.core, { ...table, rest: async () => { if (ctx.due()) await ctx.rest(); } }));
  return s.update;
}
