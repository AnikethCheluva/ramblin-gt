// Atlanta BeltLine: the Eastside Trail (10th St / Monroe Dr to the Krog St underpass) and the Northeast Trail along
// the east edge of Piedmont Park. Research: research/beltline.md, research/beltline_route.json (OSM ways, ODbL).
// - A 4.3 m concrete ribbon on the ground the player sees (the 5 m terrain, or the 20 m outer mesh where that is
//   higher), mulch-and-gravel shoulders, saw-cut joints, warm pools of light from slim poles every 32 m.
// - The three old rail bridges (Ponce de Leon Ave, North Ave, Ralph McGill Blvd) as level decks with black steel
//   railings and abutments over a short stretch of the street below.
// - Retaining walls where the old rail line runs in a cut, some painted with procedural colour panels (no real art).
// - Historic Fourth Ward Park's stormwater pond with its stone rim.
// Ponce City Market, Krog Street and Piedmont Park are their own landmarks (ponce_krog.js, piedmont_park.js).
// This is the far version: it is drawn until the east side in detail is in, which has the trail and the park themselves
// (src/eastside/beltline.js, fourth_ward.js). The Northeast Trail (z < -900) is outside that region and stays: the same
// code builds it as beltline_ne.js.
// Two draw calls, one material: the flat ribbons (no shadow) and the structures (cast shadows).

const EAST = [2666,-813.1,2669.9,-806.6,2680.6,-789.3,2703,-752.9,2734.4,-704.1,2739,-698,2762.4,-672.5,2764.8,-669.5,2767.3,-666.5,2799.4,-618.7,2815.5,-593.4,2854.7,-525,2874.8,-489,2891.4,-453.4,2910.1,-406.3,2926.4,-348.4,2932.3,-326.1,2957,-232.6,2959.1,-223.8,3004.2,-4.4,3019.7,100.4,3024.9,125,3025.4,127.5,3032.2,159.5,3046,224.3,3058.1,278.3,3058.5,280.2,3062.9,295.2,3086.2,357.7,3086.9,363.8,3085.2,369.9,3085.1,376.1,3095.1,404.1,3096.9,407.7,3103.9,412.8,3106.5,415.9,3108.5,420.5,3109.1,421.7,3125,458.2,3144.9,493.1,3149.8,501.6,3199,577.7,3216.8,601.9,3234.6,626.2,3236.5,628.4,3254.9,649.6,3257.2,652.4,3278.8,677.3,3284.4,683.7,3309.4,713.5,3333.2,741.9,3355.4,766.9,3369.2,783.2,3389,806.4,3418.7,843.8,3441.4,878.9,3460.4,916.7,3464.5,927.4,3469.3,940,3478.2,970.7,3484.2,995.8,3489.5,1026.7,3492.1,1051.1,3492,1071.4,3492.2,1082.5,3489.6,1106.5,3489.8,1157.6,3487.6,1169.2,3484,1187.7,3475.7,1218.9,3467.7,1244,3465.3,1251.7,3463.9,1255.9,3458.6,1271.1,3450.3,1291.9,3434.5,1321.6,3423.2,1339.7,3415,1352.3,3406.9,1363.2,3404.8,1366,3394.6,1379.9,3374.2,1406.9,3350.4,1430.9,3284.5,1493.3,3283,1494.8,3225.4,1540.2,3220.7,1543.9,3178.1,1578.1,3143.5,1609.1,3112.5,1643.7,3101.1,1658.1,3086.7,1677.5,3075.6,1693.5,3054.2,1731.6,3036.8,1768.9,3027.1,1790.8,3013.1,1837.3,3002.5,1884.8,3001.5,1890.6,3000.6,1895.3,2998.6,1906.9,2993.3,1937.7,2982.1,2003.7,2980.1,2015,2971.6,2067.3,2967.1,2095.1,2957.4,2163.1,2950.1,2213.4,2946.1,2241.9,2944.9,2259.6,2945.2,2267.9,2947.4,2277.8,2954,2290.9,2957.1,2294.5,2967.9,2306.1,2973.7,2318.2,2979.7,2335.1,2985.1,2343.1,2992.8,2347.9,3001.4,2351.3,3007.3,2351.7,3011.9,2351.1,3017.7,2349.6,3085.3,2331.5,3089.2,2333.5,3096.1,2338.1,3104.3,2342.7];
const NE = [2666,-813.1,2654.5,-832,2637.5,-857,2621.6,-878.8,2594.1,-918.6,2575.1,-948.4,2544.5,-998.2,2515.4,-1048.7,2505.5,-1067.9,2496.8,-1087,2493.7,-1094.8,2489.1,-1107.2,2481.4,-1128.3,2474.8,-1148.8,2471.7,-1160.7,2465.3,-1185.3,2461.3,-1196.8,2456.4,-1208.8,2449.6,-1226.7,2445.9,-1239,2443.4,-1251.6,2442.5,-1261.3,2441.8,-1271.5,2440.8,-1306.2,2441.2,-1327.3,2443.6,-1359.7,2445.2,-1375.5,2446.2,-1389.3,2446.2,-1399,2445.8,-1420.2,2446.1,-1438.8,2447.3,-1453.7,2449.9,-1474.2,2453.2,-1497.6,2456.1,-1513.1,2458.8,-1526.6,2460.9,-1540.6,2463.1,-1558.1,2464.3,-1567.8,2466.2,-1578.1,2469.3,-1591.1,2471.5,-1599.4,2472.2,-1604.3,2471.9,-1608.9,2470.7,-1613.3,2468.4,-1617.4,2465.3,-1621.2,2459.5,-1624.3,2452.5,-1626.1,2448.6,-1626.2,2442.8,-1624.6,2436.1,-1621.3,2435.2,-1620.8,2432.6,-1619.9,2428,-1619.6,2422.7,-1620.7,2420.1,-1622.1,2417.5,-1623.6,2413.9,-1626.4,2412.6,-1630.3,2412.6,-1631.8,2412.5,-1634.1,2413.9,-1638.2,2416.8,-1650.4,2420,-1672.9,2422.1,-1683.7,2424,-1692.3,2429.4,-1707.8,2435.9,-1724.2,2443,-1744.1,2445.6,-1753.4,2451.6,-1777.9,2454.2,-1787.9,2457.4,-1796.4,2463.6,-1810.1,2465.8,-1816.8,2467.4,-1824.1,2467.6,-1832.2,2467.5,-1839.8,2466,-1849.7,2464,-1859,2460.8,-1868.2,2457,-1876,2452.8,-1882.5,2448,-1887.5,2442.8,-1891.6,2439,-1893.9,2433.7,-1897.2,2430.2,-1900.3,2427.4,-1903.6,2424.9,-1908.1,2422.5,-1913.3,2418.8,-1921.9,2412.5,-1932,2402.1,-1944.8,2395.8,-1953.2,2392.5,-1964,2391.5,-1975.7,2393.1,-1986.7,2397.2,-1994.8,2403,-2002.8,2419.1,-2016.2,2433.6,-2029.9,2445.3,-2041.1,2457.5,-2055.8,2471.1,-2077.8,2480.1,-2094.6,2483.5,-2101.8,2485.7,-2105.5,2489,-2108.4,2492.9,-2110.1,2497.3,-2111.7,2495,-2120.5,2494,-2124.4,2491.2,-2134.8,2490,-2141.5,2489.9,-2147.3,2490.8,-2155.9,2491.2,-2165.4,2490.9,-2171.5,2489.3,-2181.5,2486.1,-2192.8,2481.2,-2206.8,2475.6,-2221,2462.1,-2252.9,2445.2,-2292.2,2445.1,-2292.3,2435.9,-2311.3,2389.6,-2399.8,2354.6,-2464.3,2348,-2475.2,2337.8,-2491.4,2329.5,-2505.5,2320.8,-2523,2313.9,-2539.5,2307.4,-2559.4,2303.7,-2570.4,2300.3,-2579.6,2292.7,-2596.0,2286.2,-2609.4,2258.7,-2668.8,2256.0,-2679.0];
const H4W = [3071.4,1012.8,3011.3,1056.9,2962,993,2946.2,965.8,2942.4,945.4,2940.6,935.7,2940.5,917,2940.1,840.2,2940.4,819.9,2945.4,806.9,2947,744.5,2941.8,735.2,2939.2,719.6,2942.3,704.9,2948.3,602.9,2954.3,581,2959.8,565.6,2957.9,550.5,2970.6,539,2979.6,530.1,2978.2,514.1,2969.3,498.2,2958.6,466,2946.6,444,2940.1,433.1,2921.6,414.3,2908.6,401.1,2988.9,401.4,3007.6,437.2,3052.4,516.4,3091.7,586.1,3103,606.4,3109.1,617.4,3037.9,647,3033.3,653.5,3033,870,3007.5,892.5,3009.2,895.2,3012.5,900.5,3007.9,926.6,3036.1,927.7,3062,985.1,3059.3,985.8,3069,1007.5];
const POND = [3034.1,612.2,3034.1,617.7,3032.2,622.1,3027.3,625,3021.5,624.9,3014.7,628.4,3010.4,632.8,3006.4,638.2,3001.6,647.6,2999.6,652.5,3000.3,657.1,3003,659.5,3006.4,663.2,3008.9,668.1,3009.2,674.4,3008.6,681.5,3006.7,687,3004.6,692.8,3002.6,696.8,3001.5,704.2,3001.8,711.5,3003.5,721.3,3001.8,729.5,2997.8,735.2,2989.6,738.8,2984.3,740.1,2984.3,737.3,2982.7,735,2980.1,732.7,2976.1,733.5,2973.8,735.5,2968.6,731,2966.1,724,2968.1,714.1,2974.3,705.7,2981.2,697,2985.2,687.8,2987.2,678.3,2986.7,669.2,2985.2,660.6,2981.6,651.8,2978.1,645.5,2973.8,640.9,2969.2,634.3,2964,628.5,2962.7,621,2964.4,612.3,2968.6,606.1,2975.3,601.3,2982,599.5,2990.4,599.8,2997,602.6,3001.6,607.3,3011,609.7,3014.4,611,3022.7,611.2,3029.6,608.6];
const SKATE = [3390.3,1092.2,3394,1093.5,3394.7,1096,3393.3,1099.1,3394.9,1103,3398.3,1103,3401.6,1101.5,3403.5,1098.7,3407.5,1095.7,3410.9,1095.7,3415.5,1096.3,3437,1086.5,3439.5,1089.3,3459.8,1082.2,3461.9,1087.7,3425.3,1101.2,3422.3,1105.2,3417.9,1107,3415.8,1109.7,3413,1112.8,3408.1,1112.8,3403.5,1112.5,3400.1,1113.4,3396.1,1117.7,3393,1119.8,3390.6,1126.2,3383.8,1127.2,3378.3,1124.4,3374.6,1120.7,3374.3,1117.4,3375.5,1112.5,3378,1107.9,3377,1103.9,3377.7,1100,3377.7,1096.9,3376.4,1094.2,3377.3,1091.1,3375.2,1087.7,3377.3,1084.1,3377.7,1079.8,3378.9,1075.2,3383.5,1071.8,3387,1072,3388.7,1074.4,3389.8,1077.4,3389.8,1081.2,3391.6,1083,3393,1085.9,3391.8,1088.2];

// OSM road bridges over the trail (bridge=yes, layer 1). ground.js builds their decks; this adds abutments under them.
const OVER_IDS = ['w226119769', 'w44062174', 'w44062182', 'w29094065', 'w156324725', 'w9236399'];
const W = 4.3;          // trail width (14 ft)
const SH = 1.5;         // shoulder width
const LAMP = 32;        // lamp spacing, metres of chainage
const BRIDGES = [[26, 27, 'Ponce de Leon Ave', 16], [35, 36, 'North Ave', 14], [56, 57, 'Ralph McGill Blvd', 12]];   // points of NORTH + EAST
// NE crosses the region's north edge (z -900) between its 4th and 5th point. South of it the line is the far version's.
const CUT = [NE[6] + (NE[8] - NE[6]) * (900 + NE[7]) / (NE[7] - NE[9]), -900];
const NORTH = [...CUT, NE[6], NE[7], NE[4], NE[5], NE[2], NE[3]], BEYOND = [...CUT, ...NE.slice(8)];
// Surface kinds painted by the shader.
const TRAIL = 0, SHOULDER = 1, CONC = 2, MURAL = 3, STEEL = 4, LAMPK = 5, ROAD = 6, WATER = 7, STONE = 8, PLAIN = 9;

// Polyline buffered to a closed ring (left side out, right side back); used for names and the treeless mask.
function buffer(p, r) {
  const n = p.length / 2, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = p[b * 2] - p[a * 2], tz = p[b * 2 + 1] - p[a * 2 + 1];
    const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    L.push(p[i * 2] + tz * r, p[i * 2 + 1] - tx * r);
    R.unshift(p[i * 2] - tz * r, p[i * 2 + 1] + tx * r);
  }
  for (let i = 0; i < R.length; i += 2) L.push(R[i], R[i + 1]);
  return L;
}
const every = (p, k) => p.filter((_, i) => (i >> 1) % k === 0 || i >= p.length - 2);

export const meta = {
  key: 'beltline',
  name: 'Atlanta BeltLine',
  far: true,
  osmIds: [],
  anchor: [3090, 392],   // the North Ave bridge, the classic skyline view
  facts: [
    'A 22-mile loop of trails on old railway lines',
    'Eastside Trail opened 2012: Piedmont Park to Krog St',
    'Busiest stretch of the loop: walkers, bikes, scooters',
    'Old rail bridges cross Ponce, North Ave and Ralph McGill',
  ],
  names: [
    { name: 'BeltLine Eastside Trail', sub: 'Rail-trail, 10th St to Krog St', ring: buffer(every(EAST, 2), 9) },
    { name: 'Historic Fourth Ward Park', sub: 'Park and stormwater pond', ring: H4W },
  ],
};

// Height of the ground the player sees. Outside ground.js's fine region the terrain is drawn as a 20 m grid
// (every 4th vertex of the 5 m one, same diagonal split); draw on whichever is higher so nothing gets buried.
function surfaceFn(ctx) {
  const T = ctx.terrain, H = T.H, h5 = ctx.heightAt, G = ctx.ground;
  if (G && G.visibleAt) return (x, z) => Math.max(h5(x, z), G.visibleAt(x, z));
  const fine = G && G.stats && G.stats.fine;
  const NX = (T.nx - 1) / 4, NZ = (T.nz - 1) / 4, D = T.dx * 4;
  const v = (i, j) => H[j * 4 * T.nx + i * 4];
  function h20(x, z) {
    let fx = (x - T.x0) / D, fz = (z - T.z0) / D;
    fx = fx < 0 ? 0 : fx > NX - 1.0001 ? NX - 1.0001 : fx;
    fz = fz < 0 ? 0 : fz > NZ - 1.0001 ? NZ - 1.0001 : fz;
    const i = fx | 0, j = fz | 0, u = fx - i, w = fz - j;
    const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1);
    return u + w <= 1 ? a + (b - a) * u + (c - a) * w : d + (c - d) * (1 - u) + (b - d) * (1 - w);
  }
  return (x, z) => {
    const a = h5(x, z);
    if (!G || (fine && x > fine[0] && x < fine[2] && z > fine[1] && z < fine[3])) return a;
    return Math.max(a, h20(x, z));
  };
}

export const NE_NAME = { name: 'BeltLine Northeast Trail', sub: 'Rail-trail along Piedmont Park', ring: buffer(every(NE, 3), 9) };

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export async function build(ctx, ne = false) {
  const KEY = ne ? 'beltline_ne' : 'beltline';
  const { THREE, look } = ctx;
  const S = surfaceFn(ctx), h5 = ctx.heightAt;
  const C = ctx.collide;
  const lin = (hex) => { const c = look.lin(hex); return [c.r, c.g, c.b]; };
  const COL = {
    trail: lin('#C8C2B4'), mulch: lin('#8E5A3A'), gravel: lin('#9C958A'), conc: lin('#B5B0A5'), dark: lin('#2B2D2F'),
    steel: lin('#1E2022'), sub: lin('#A39D91'), road: lin('#4A4B4D'), water: lin('#4C7F95'), stone: lin('#9A9488'), lamp: lin('#3A3C3E'),
  };

  // ------------------------------------------------------------------ writer: two buffers (flat, solid)
  const mk = () => ({ P: [], N: [], C: [], A: [] });
  const FLAT = mk(), SOLID = mk();
  let buf = FLAT, kind = TRAIL, col = COL.trail;
  function tri(a, b, c, hint, ka, kb, kc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-6) return;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { [b, c] = [c, b]; [kb, kc] = [kc, kb]; nx = -nx; ny = -ny; nz = -nz; }
    for (const [p, k] of [[a, ka], [b, kb], [c, kc]]) {
      buf.P.push(p[0], p[1], p[2]); buf.N.push(nx, ny, nz); buf.C.push(col[0], col[1], col[2]);
      buf.A.push(kind, k ? k[0] : 0, k ? k[1] : 0, k ? k[2] : 0);
    }
  }
  // quad a b c d (in order), per-corner attributes [u, v, w]
  const quad = (a, b, c, d, hint, ka, kb, kc, kd) => { tri(a, b, c, hint, ka, kb, kc); tri(a, c, d, hint, ka, kc, kd); };
  // axis box around a centre, rotated by heading (tx, tz) = forward
  function obox(cx, y0, cz, tx, tz, hw, hd, y1, ku = 0) {
    const sx = -tz, sz = tx;
    const p = (a, b, y) => [cx + sx * a + tx * b, y, cz + sz * a + tz * b];
    const c4 = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    for (let i = 0; i < 4; i++) {
      const [a0, b0] = c4[i], [a1, b1] = c4[(i + 1) % 4], mx = (a0 + a1) / 2, mz = (b0 + b1) / 2;
      const h = [sx * mx + tx * mz, 0, sz * mx + tz * mz];
      quad(p(a0, b0, y0), p(a1, b1, y0), p(a1, b1, y1), p(a0, b0, y1), h, [ku, 0, 0], [ku, 0, 0], [ku, y1 - y0, 0], [ku, y1 - y0, 0]);
    }
    quad(p(-hw, -hd, y1), p(hw, -hd, y1), p(hw, hd, y1), p(-hw, hd, y1), [0, 1, 0]);
  }

  // ------------------------------------------------------------------ sample a trail
  function samples(pts, step = 3) {
    const n = pts.length / 2, out = [];
    let s = 0;
    for (let i = 0; i < n - 1; i++) {
      const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[i * 2 + 2], bz = pts[i * 2 + 3], L = Math.hypot(bx - ax, bz - az);
      const k = Math.max(1, Math.ceil(L / step));
      for (let j = 0; j < k; j++) out.push({ x: ax + ((bx - ax) * j) / k, z: az + ((bz - az) * j) / k, s: s + (L * j) / k, i, f: j / k });
      s += L;
    }
    out.push({ x: pts[n * 2 - 2], z: pts[n * 2 - 1], s, i: n - 1, f: 0 });
    for (let k = 0; k < out.length; k++) {
      const a = out[Math.max(0, k - 1)], b = out[Math.min(out.length - 1, k + 1)];
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      out[k].tx = (b.x - a.x) / l; out[k].tz = (b.z - a.z) / l;
    }
    return out;
  }
  const at = (sm, s) => {   // position along the samples at chainage s (clamped)
    let k = 0;
    while (k < sm.length - 2 && sm[k + 1].s < s) k++;
    const a = sm[k], b = sm[k + 1], f = Math.max(-3, Math.min(3, (s - a.s) / ((b.s - a.s) || 1)));
    return [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f, a.tx, a.tz];
  };

  const roads = [];    // street stubs under the bridges: [x, z, ux, uz, halfLen, halfWidth]
  const lampsAt = [];
  let wallId = 0, segId = 0;
  const OVERS = planOverpasses(ctx).filter((o) => ne === o.cz < -900);
  const underDeck = (x, z) => OVERS.some((o) => inRing(o.ring, x, z));

  function buildTrail(pts, name, bridgeSpans) {
    const sm = samples(pts);
    // decks: chainage zone and level line
    const decks = [];
    for (const [i0, i1, street, rw] of bridgeSpans) {
      const s0 = sm.find((o) => o.i === i0 && o.f === 0).s, s1 = sm.find((o) => o.i === i1 && o.f === 0).s;
      const A = at(sm, s0 - 22), B = at(sm, s1 + 22);
      const yA = S(A[0], A[1]), yB = S(B[0], B[1]);
      let low = Infinity, sl = s0;
      for (let s = s0; s <= s1; s += 1) { const p = at(sm, s), h = h5(p[0], p[1]); if (h < low) { low = h; sl = s; } }
      if (low > Math.min(yA, yB) - 1.5) continue;
      decks.push({ a: s0 - 22, b: s1 + 22, yA, yB, s0, s1, street, rw, sl });
    }
    const deckAt = (s) => decks.find((d) => s >= d.a && s <= d.b);
    const deckY = (d, s) => d.yA + ((d.yB - d.yA) * (s - d.a)) / (d.b - d.a);
    // the structure spans where the ground drops away under the deck
    for (const d of decks) {
      let a = d.s0, b = d.s1;
      const dropped = (s) => { const p = at(sm, s); return h5(p[0], p[1]) < deckY(d, s) - 1.2; };
      while (a > d.a + 2 && dropped(a - 1)) a -= 1;
      while (b < d.b - 2 && dropped(b + 1)) b += 1;
      d.ta = a - 1.5; d.tb = b + 1.5;
    }
    const onSpan = (s) => decks.find((d) => s > d.ta && s < d.tb);

    // levels
    for (const o of sm) {
      const sx = -o.tz, sz = o.tx, hw = W / 2;
      o.ys = Math.max(S(o.x, o.z), S(o.x + sx * hw, o.z + sz * hw), S(o.x - sx * hw, o.z - sz * hw)) + 0.07;
      const d = deckAt(o.s);
      o.y = d ? Math.max(deckY(d, o.s) + 0.07, d.ta < o.s && o.s < d.tb ? -1e9 : o.ys) : o.ys;
      o.span = onSpan(o.s);
    }

    // lamp k stands at chainage LAMP/2 + k*LAMP unless a road bridge is over or against it; the shader's pool for a
    // missing lamp is switched off through the ribbon's 4th attribute (1 = no lamp)
    const memo = new Map(), sEnd = sm[sm.length - 1].s;
    const noLamp = (s) => {
      const k = Math.round((s - LAMP / 2) / LAMP);
      if (!memo.has(k)) {
        const sl = LAMP / 2 + k * LAMP, [x0, z0, tx, tz] = at(sm, sl), off = W / 2 + 0.5, x = x0 - tz * off, z = z0 + tx * off;
        memo.set(k, sl < 0 || sl >= sEnd || [-3, 0, 3].some((e) => underDeck(x + tx * e, z + tz * e)) ? 1 : 0);
      }
      return memo.get(k);
    };

    // ribbon + shoulders (flat buffer); bridge spans get a deck instead of shoulders
    for (let k = 0; k < sm.length - 1; k++) {
      const A = sm[k], B = sm[k + 1];
      const prof = (o) => {
        const sx = -o.tz, sz = o.tx, hw = W / 2, ow = hw + SH;
        const e = (u, y) => [o.x + sx * u, y, o.z + sz * u];
        return {
          oL: e(-ow, Math.min(S(o.x - sx * ow, o.z - sz * ow) - 0.12, o.y - 0.05)), eL: e(-hw, o.y), eR: e(hw, o.y),
          oR: e(ow, Math.min(S(o.x + sx * ow, o.z + sz * ow) - 0.12, o.y - 0.05)),
        };
      };
      const a = prof(A), b = prof(B);
      buf = FLAT; kind = TRAIL; col = COL.trail;
      const na = noLamp(A.s), nb = noLamp(B.s);
      quad(a.eL, a.eR, b.eR, b.eL, [0, 1, 0], [A.s, -1, na], [A.s, 1, na], [B.s, 1, nb], [B.s, -1, nb]);
      if (A.span && B.span) continue;
      kind = SHOULDER; col = COL.mulch;
      quad(a.oL, a.eL, b.eL, b.oL, [0, 1, 0], [A.s, -2, 0], [A.s, -1, 0], [B.s, -1, 0], [B.s, -2, 0]);
      col = COL.gravel;
      quad(a.eR, a.oR, b.oR, b.eR, [0, 1, 0], [A.s, 1, 1], [A.s, 2, 1], [B.s, 2, 1], [B.s, 1, 1]);
    }

    // bridges: deck slab, fascia, railings, abutments, the street below
    buf = SOLID;
    for (const d of decks) {
      const DW = W / 2 + 0.6;
      const run = sm.filter((o) => o.s >= d.ta - 0.01 && o.s <= d.tb + 0.01);
      for (let k = 0; k < run.length - 1; k++) {
        const A = run[k], B = run[k + 1];
        for (const side of [-1, 1]) {
          const pa = [A.x - A.tz * side * DW, A.y, A.z + A.tx * side * DW], pb = [B.x - B.tz * side * DW, B.y, B.z + B.tx * side * DW];
          const hint = [-A.tz * side, 0, A.tx * side];
          kind = CONC; col = COL.conc;
          quad([pa[0], pa[1] - 1.1, pa[2]], [pb[0], pb[1] - 1.1, pb[2]], [pb[0], pb[1] + 0.25, pb[2]], [pa[0], pa[1] + 0.25, pa[2]], hint);
          // railing: both faces, cut-out in the shader (u along, v height)
          kind = STEEL; col = COL.steel;
          const ra = [pa[0] + A.tz * side * 0.15, pa[1] + 0.25, pa[2] - A.tx * side * 0.15], rb = [pb[0] + B.tz * side * 0.15, pb[1] + 0.25, pb[2] - B.tx * side * 0.15];
          for (const f of [1, -1]) quad(ra, rb, [rb[0], rb[1] + 1.05, rb[2]], [ra[0], ra[1] + 1.05, ra[2]], hint.map((v) => v * f), [A.s, 0, 0], [B.s, 0, 0], [B.s, 1.05, 0], [A.s, 1.05, 0]);
        }
        // deck top between the ribbon and the fascia
        kind = CONC; col = COL.conc;
        for (const side of [-1, 1]) {
          const e = (o, w) => [o.x - o.tz * side * w, o.y - 0.01, o.z + o.tx * side * w];
          quad(e(A, W / 2), e(B, W / 2), e(B, DW), e(A, DW), [0, 1, 0]);
        }
        // underside
        const u = (o, side) => [o.x - o.tz * side * DW, o.y - 1.1, o.z + o.tx * side * DW];
        quad(u(A, -1), u(A, 1), u(B, 1), u(B, -1), [0, -1, 0]);
      }
      // abutments at both ends of the span: a concrete wall down to the street
      for (const s of [d.ta, d.tb]) {
        const [x, z, tx, tz] = at(sm, s), y = deckY(d, s);
        kind = CONC; col = COL.conc;
        obox(x, Math.min(h5(x, z), S(x, z)) - 1, z, tx, tz, DW + 0.8, 1.2, y - 0.3);
      }
      // street stub below: perpendicular to the bridge through its low point
      const [x, z, tx, tz] = at(sm, d.sl);
      roads.push([x, z, -tz, tx, 70, d.rw / 2]);
      // colliders: deck walkable, railings
      for (let k = 0; k < run.length - 1; k++) {
        const A = run[k], B = run[k + 1], top = Math.max(A.y, B.y);
        const r = [A.x + A.tz * DW, A.z - A.tx * DW, B.x + B.tz * DW, B.z - B.tx * DW, B.x - B.tz * DW, B.z + B.tx * DW, A.x - A.tz * DW, A.z + A.tx * DW];
        C.addPolygon(ccw(r), { top, bottom: top - 1.2, id: `${KEY}:deck${segId++}` });
        for (const side of [-1, 1]) {
          const mx = (A.x + B.x) / 2 - ((A.tz + B.tz) / 2) * side * (DW - 0.1), mz = (A.z + B.z) / 2 + ((A.tx + B.tx) / 2) * side * (DW - 0.1);
          C.addBox(mx, mz, 0.12, Math.hypot(B.x - A.x, B.z - A.z) / 2 + 0.05, Math.atan2(A.tx, A.tz), { top: top + 1.3, bottom: top - 1.2, id: `${KEY}:rail${segId++}`, walkable: false });
        }
      }
    }

    // walkable trail where it sits above the 5 m terrain (the avatar stands on heightAt otherwise); every 3 m pair (in two
    // pieces) so tops step < 0.5 m on the steep grades; pairs touching a span close the gap to the deck edge
    for (let k = 0; k + 1 < sm.length; k++) {
      if (sm[k].span && sm[k + 1].span) continue;
      // two 1.5 m pieces per pair, so the flat tops step at most half the profile's rise over 3 m
      const M = { x: (sm[k].x + sm[k + 1].x) / 2, z: (sm[k].z + sm[k + 1].z) / 2, y: (sm[k].y + sm[k + 1].y) / 2, tx: sm[k].tx, tz: sm[k].tz };
      for (const [A, B] of [[sm[k], M], [M, sm[k + 1]]]) {
        const top = Math.max(A.y, B.y) - 0.05;
        let hmin = Infinity;
        for (const o of [A, B]) for (const u of [-W / 2, 0, W / 2]) hmin = Math.min(hmin, h5(o.x - o.tz * u, o.z + o.tx * u));
        if (top - hmin < 0.1) continue;
        const hw = W / 2 + 0.2;
        const r = [A.x + A.tz * hw, A.z - A.tx * hw, B.x + B.tz * hw, B.z - B.tx * hw, B.x - B.tz * hw, B.z + B.tx * hw, A.x - A.tz * hw, A.z + A.tx * hw];
        C.addPolygon(ccw(r), { top, bottom: hmin - 0.5, id: `${KEY}:trail${segId++}` });
      }
    }

    // retaining walls where the line runs in a cut (deeper than 1.6 m within 7.5 m of the centre)
    for (const side of [-1, 1]) {
      let run = [];
      const flush = () => {
        if (run.length > 3) wallRun(run, side);
        run = [];
      };
      for (const o of sm) {
        if (o.span || deckAt(o.s) || underDeck(o.x, o.z)) { flush(); continue; }
        const sx = -o.tz * side, sz = o.tx * side;
        const hc = Math.max(S(o.x + sx * 7.5, o.z + sz * 7.5), S(o.x + sx * 10, o.z + sz * 10)) - o.y;
        if (hc > 1.6) run.push({ o, h: Math.min(hc + 0.3, 5.5) }); else flush();
      }
      flush();
    }

    // lamps: one side, every 32 m of chainage (the shader lights matching pools on the concrete)
    buf = SOLID;
    for (let s = LAMP / 2; s < sEnd; s += LAMP) {
      if (noLamp(s)) continue;   // no lamp under or against a road bridge
      const [x0, z0, tx, tz] = at(sm, s), side = 1, off = W / 2 + 0.5;
      const x = x0 - tz * side * off, z = z0 + tx * side * off, d = onSpan(s);
      const y0 = d ? deckY(d, s) + 0.07 : Math.min(S(x, z), h5(x, z)) - 0.2;
      kind = PLAIN; col = COL.lamp;
      obox(x, y0, z, tx, tz, 0.08, 0.08, y0 + 5.2 + (d ? 0 : 0.2));
      const yt = y0 + 5.2 + (d ? 0 : 0.2), hx = x + tz * side * 0.5, hz = z - tx * side * 0.5;
      obox(hx, yt - 0.18, hz, tx, tz, 0.55, 0.16, yt + 0.02);
      kind = LAMPK; col = COL.lamp;
      const sx = -tz, sz = tx, y = yt - 0.19;
      quad([hx - sx * 0.5 - tx * 0.13, y, hz - sz * 0.5 - tz * 0.13], [hx + sx * 0.5 - tx * 0.13, y, hz + sz * 0.5 - tz * 0.13],
        [hx + sx * 0.5 + tx * 0.13, y, hz + sz * 0.5 + tz * 0.13], [hx - sx * 0.5 + tx * 0.13, y, hz - sz * 0.5 + tz * 0.13], [0, -1, 0]);
      C.addCircle(x, z, 0.15, { top: yt, bottom: y0 - 1, id: `${KEY}:lamp${segId++}`, walkable: false }, 6);
      lampsAt.push(x, z);
    }

    return sm;
  }

  function wallRun(run, side) {
    buf = SOLID;
    const off = W / 2 + SH + 0.2;
    const id = wallId++, painted = hash(id, side) < 0.55;
    for (let k = 0; k < run.length - 1; k++) {
      const A = run[k], B = run[k + 1];
      // taper the ends down into the bank
      const ta = Math.min(1, k / 2, (run.length - 1 - k) / 2), tb = Math.min(1, (k + 1) / 2, (run.length - 2 - k) / 2);
      const pa = [A.o.x - A.o.tz * side * off, A.o.z + A.o.tx * side * off], pb = [B.o.x - B.o.tz * side * off, B.o.z + B.o.tx * side * off];
      const ya = A.o.y - 0.5, yb = B.o.y - 0.5, ha = A.o.y + Math.max(0.6, A.h * ta), hb = B.o.y + Math.max(0.6, B.h * tb);
      const hint = [A.o.tz * side, 0, -A.o.tx * side];   // facing the trail
      kind = painted ? MURAL : CONC; col = COL.conc;
      const ua = A.o.s, ub = B.o.s;
      quad([pa[0], ya, pa[1]], [pb[0], yb, pb[1]], [pb[0], hb, pb[1]], [pa[0], ha, pa[1]], hint,
        [ua, ya - A.o.y, id], [ub, yb - B.o.y, id], [ub, hb - B.o.y, id], [ua, ha - A.o.y, id]);
      // coping
      kind = CONC;
      const qa = [pa[0] - A.o.tz * side * 0.45, pa[1] + A.o.tx * side * 0.45], qb = [pb[0] - B.o.tz * side * 0.45, pb[1] + B.o.tx * side * 0.45];
      quad([pa[0], ha, pa[1]], [pb[0], hb, pb[1]], [qb[0], hb, qb[1]], [qa[0], ha, qa[1]], [0, 1, 0]);
      if (k % 2 === 0) {
        const mx = (pa[0] + pb[0]) / 2, mz = (pa[1] + pb[1]) / 2, l = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
        C.addBox(mx, mz, 0.3, l, Math.atan2(A.o.tx, A.o.tz), { top: Math.max(ha, hb), bottom: Math.min(ya, yb) - 1, id: `${KEY}:wall${segId++}`, walkable: false });
      }
    }
  }

  const east = ne ? buildTrail(BEYOND, 'Northeast', [[136, 137, 'Clear Creek', 0]]) : buildTrail([...NORTH, ...EAST], 'Eastside', BRIDGES);

  // ------------------------------------------------------------------ under the road bridges over the trail
  // Piedmont Ave, Highland Ave, Edgewood Ave and Freedom Pkwy cross over the old rail cut (OSM bridge=yes, layer 1).
  // ground.js builds their decks (level between the banks, parapets, collision); the trail runs on underneath. This
  // adds what holds them up: concrete abutment walls along both trail edges, from the cut floor to the deck soffit,
  // and wing walls under the deck edges closing the fill behind them. Trail lamps and cut walls stop under the deck.
  for (const o of OVERS) {
    const { d, cx, cz, a } = o, th = d.th ?? 1.2;
    const mx = -o.tz, mz = o.tx;                                       // across the trail
    const f = (x, z) => (x - cx) * mx + (z - cz) * mz;                 // signed offset from the trail centre line
    const soffit = (x, z) => d.heightAt(x, z) - th;                   // ground.js decks are 1.2 m slabs
    const r = d.ring, n = r.length / 2;
    buf = SOLID; kind = CONC; col = COL.sub;
    const wall = (ax, az, bx, bz, hint, sink) => {
      const ga = S(ax, az) - sink, gb = S(bx, bz) - sink, ta = soffit(ax, az), tb = soffit(bx, bz);
      if (ga >= ta && gb >= tb) return;
      quad([ax, Math.min(ga, ta), az], [bx, Math.min(gb, tb), bz], [bx, tb, bz], [ax, ta, az], hint, [0, 0, 0], [0, 0, 0], [0, tb - gb, 0], [0, ta - ga, 0]);
      const l = Math.hypot(bx - ax, bz - az);
      if (l > 0.2) C.addBox((ax + bx) / 2 - hint[0] * 0.3, (az + bz) / 2 - hint[2] * 0.3, 0.3, l / 2, Math.atan2(bx - ax, bz - az),
        { top: Math.min(ta, tb), bottom: Math.min(ga, gb) - 2, id: `${KEY}:abut${segId++}`, walkable: false });
    };
    // wing walls: every ring edge, cut where it enters the trail opening (f is linear along an edge)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const out = [(bz - az) / L, 0, -(bx - ax) / L];                 // outward for a CCW ring
      const fa = f(ax, az), fb = f(bx, bz), cuts = [0, 1];
      for (const e of [-a, a]) if ((fa - e) * (fb - e) < 0) cuts.push((e - fa) / (fb - fa));
      cuts.sort((p, q) => p - q);
      for (let k = 0; k < cuts.length - 1; k++) {
        const t0 = cuts[k], t1 = cuts[k + 1], tm = (t0 + t1) / 2;
        if (Math.abs(fa + (fb - fa) * tm) < a) continue;
        const pieces = Math.max(1, Math.ceil(((t1 - t0) * L) / 3));
        for (let q = 0; q < pieces; q++) {
          const u0 = t0 + ((t1 - t0) * q) / pieces, u1 = t0 + ((t1 - t0) * (q + 1)) / pieces;
          wall(ax + (bx - ax) * u0, az + (bz - az) * u0, ax + (bx - ax) * u1, az + (bz - az) * u1, out, 0.6);
        }
      }
    }
    // abutments: the lines f = +-a across the deck, between where they cross the ring
    for (const e of [-a, a]) {
      const hits = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], fa = f(ax, az), fb = f(bx, bz);
        if ((fa - e) * (fb - e) <= 0 && fa !== fb) { const t = (e - fa) / (fb - fa); hits.push([ax + (bx - ax) * t, az + (bz - az) * t]); }
      }
      if (hits.length < 2) continue;
      hits.sort((p, q) => (p[0] - q[0]) * o.tx + (p[1] - q[1]) * o.tz);
      const [p0, p1] = [hits[0], hits[hits.length - 1]], hint = [-mx * Math.sign(e), 0, -mz * Math.sign(e)];
      const pieces = Math.max(1, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 3));
      const wid = 40 + segId++;   // one mural id per abutment wall, so its 8 m panels run across the 3 m pieces
      for (let q = 0; q < pieces; q++) {
        const u0 = q / pieces, u1 = (q + 1) / pieces;
        // painted panels on the trail side, like the cut walls (0.6 of them)
        kind = hash(o.id.length * 7 + e, cx) < 0.6 ? MURAL : CONC;
        const ax = p0[0] + (p1[0] - p0[0]) * u0, az = p0[1] + (p1[1] - p0[1]) * u0, bx = p0[0] + (p1[0] - p0[0]) * u1, bz = p0[1] + (p1[1] - p0[1]) * u1;
        const ga = S(ax, az) - 0.8, gb = S(bx, bz) - 0.8, ta = soffit(ax, az), tb = soffit(bx, bz);
        const sa = (ax - cx) * o.tx + (az - cz) * o.tz, sb = (bx - cx) * o.tx + (bz - cz) * o.tz, y0 = S(cx, cz);
        if (ga < ta || gb < tb) {
          quad([ax, Math.min(ga, ta), az], [bx, Math.min(gb, tb), bz], [bx, tb, bz], [ax, ta, az], hint,
            [sa, Math.min(ga, ta) - y0, wid], [sb, Math.min(gb, tb) - y0, wid], [sb, tb - y0, wid], [sa, ta - y0, wid]);
          C.addBox((ax + bx) / 2 - hint[0] * 0.3, (az + bz) / 2 - hint[2] * 0.3, 0.3, Math.hypot(bx - ax, bz - az) / 2, Math.atan2(bx - ax, bz - az),
            { top: Math.min(ta, tb), bottom: Math.min(ga, gb) - 2, id: `${KEY}:abut${segId++}`, walkable: false });
        }
      }
      kind = CONC;
    }
  }

  // ------------------------------------------------------------------ streets under the bridges
  buf = FLAT; kind = ROAD; col = COL.road;
  for (const [x, z, ux, uz, hl, hw] of roads) {
    ctx.treeless.push(new Float32Array(buffer([x - ux * hl, z - uz * hl, x + ux * hl, z + uz * hl], hw + 1)));
    const M = Math.ceil((2 * hw) / 2.5);
    let prev = null;
    for (let s = -hl; s <= hl + 0.01; s += 2.5) {
      const cx = x + ux * s, cz = z + uz * s, sx = -uz, sz = ux, row = [];
      for (let m = 0; m <= M; m++) { const v = -hw + (2 * hw * m) / M, px = cx + sx * v, pz = cz + sz * v; row.push([[px, Math.max(S(px, pz), S(px + 1.25, pz), S(px - 1.25, pz), S(px, pz + 1.25), S(px, pz - 1.25)) + 0.1, pz], v]); }
      if (prev) for (let m = 0; m < M; m++) quad(prev[m][0], prev[m + 1][0], row[m + 1][0], row[m][0], [0, 1, 0], [s - 2.5, prev[m][1], 0], [s - 2.5, prev[m + 1][1], 0], [s, row[m + 1][1], 0], [s, row[m][1], 0]);
      prev = row;
    }
  }

  // ------------------------------------------------------------------ Historic Fourth Ward Park pond
  if (!ne) {
    const r = POND, n = r.length / 2;
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += r[i * 2] / n; cz += r[i * 2 + 1] / n; }
    // water level: just over the highest ground inside the ring (the 5 m terrain fills the basin)
    let lo = -Infinity;
    for (let x = 2960; x < 3036; x += 2) for (let z = 598; z < 742; z += 2) if (inRing(r, x, z)) lo = Math.max(lo, h5(x, z));
    const yw = lo + 0.1, top = Math.max(yw + 1.0, ctx.terrain.ringStats(new Float32Array(r)).max + 0.1);
    const v2 = [];
    for (let i = 0; i < n; i++) v2.push(new THREE.Vector2(r[i * 2], r[i * 2 + 1]));
    buf = FLAT; kind = WATER; col = COL.water;
    for (const t of THREE.ShapeUtils.triangulateShape(v2, [])) tri(...t.map((k) => [r[k * 2], yw, r[k * 2 + 1]]), [0, 1, 0]);
    // stone rim: inner face, coping, outer face down into the lawn
    buf = SOLID; kind = STONE; col = COL.stone;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
      const l = Math.hypot(bx - ax, bz - az) || 1, ox = (bz - az) / l, oz = -(bx - ax) / l;   // outward
      const ta = Math.max(yw + 0.6, S(ax, az) + 0.35), tb = Math.max(yw + 0.6, S(bx, bz) + 0.35), t = Math.min(top, Math.max(ta, tb));
      quad([ax, yw - 0.3, az], [bx, yw - 0.3, bz], [bx, t, bz], [ax, t, az], [-ox, 0, -oz], [0, 0, 0], [l, 0, 0], [l, t - yw, 0], [0, t - yw, 0]);
      quad([ax, t, az], [bx, t, bz], [bx + ox * 0.9, t, bz + oz * 0.9], [ax + ox * 0.9, t, az + oz * 0.9], [0, 1, 0]);
      quad([ax + ox * 0.9, t, az + oz * 0.9], [bx + ox * 0.9, t, bz + oz * 0.9], [bx + ox * 0.9, S(bx, bz) - 0.4, bz + oz * 0.9], [ax + ox * 0.9, S(ax, az) - 0.4, az + oz * 0.9], [ox, 0, oz]);
    }
    C.addPolygon(new Float32Array(r), { top: yw + 0.2, bottom: yw - 3, id: 'beltline:pond', walkable: false });
    ctx.treeless.push(new Float32Array(r));
  }

  // ------------------------------------------------------------------ meshes
  const mat = material(look, lampsAt);
  const group = new THREE.Group();
  group.name = `landmark:${KEY}`;
  const mesh = (b, name) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(b.A, 4));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.matrixAutoUpdate = false;
    return m;
  };
  const flat = mesh(FLAT, `${KEY}:ground`), solid = mesh(SOLID, `${KEY}:structures`);
  group.add(flat, solid);
  ctx.castShadow(solid, depthMat(look));

  // ------------------------------------------------------------------ trees along the old rail corridor, map, marker
  const trees = [];
  const skip = (x, z) => (x > 2800 && x < 3140 && z > 120 && z < 390)            // Ponce City Market, 725 Ponce, Ford lofts
    || inRing(POND, x, z) || underDeck(x, z) || (x > 3370 && x < 3470 && z > 1065 && z < 1135)      // pond, skatepark
    || roads.some(([rx, rz, ux, uz, hl, hw]) => { const dx = x - rx, dz = z - rz, a = dx * ux + dz * uz; return Math.abs(a) < hl && Math.abs(dx * uz - dz * ux) < hw + 4; });
  for (const [pts, gap] of ne ? [[BEYOND, 14]] : [[EAST, 11]]) {
    const sm = samples(pts, gap);
    for (const o of sm) for (const side of [-1, 1]) {
      const h = hash(o.s, side);
      if (h < 0.3) continue;
      const off = 8 + 14 * hash(o.s + 7, side * 3), along = (hash(o.s, side * 5) - 0.5) * 6;
      const x = o.x - o.tz * side * off + o.tx * along, z = o.z + o.tx * side * off + o.tz * along;
      if (skip(x, z)) continue;
      trees.push(x, z, hash(x, z) < 0.4 ? 3 : 0, 0.75 + 0.5 * hash(z, x));
    }
  }
  // Historic Fourth Ward Park: young trees around the lawn edge
  if (!ne) for (let i = 0; i < H4W.length; i += 4) {
    const x = H4W[i], z = H4W[i + 1];
    if (!inRing(POND, x, z) && hash(x, z) > 0.3) trees.push(x - 6 * Math.sign(x - 3010), z, 0, 0.55);
  }
  const prevT = ctx.anchors.landmarkTrees;
  ctx.anchors.landmarkTrees = prevT ? Float32Array.from([...prevT, ...trees]) : new Float32Array(trees);
  for (const o of OVERS) ctx.treeless.push(new Float32Array(o.ring));
  ctx.treeless.push(new Float32Array(buffer(ne ? BEYOND : EAST, W / 2 + SH)));
  if (ne) return group;
  ctx.treeless.push(new Float32Array([3080, 380, 3088, 400, 2990, 330, 2990, 300]));   // the open skyline view west from the North Ave bridge

  ctx.anchors.beltline = { east: east.map((o) => [o.x, o.y, o.z]), trailhead: [EAST[0], EAST[1]], lines: [EAST, NE] };   // lines: flat [x, z, ...] for the map
  return group;
}


// Crossing of polyline p with polyline t: point and t's unit tangent there.
function crossing(p, t) {
  for (let i = 0; i + 3 < p.length; i += 2) for (let j = 0; j + 3 < t.length; j += 2) {
    const ax = p[i], az = p[i + 1], rx = p[i + 2] - ax, rz = p[i + 3] - az, cx = t[j], cz = t[j + 1], sx = t[j + 2] - cx, sz = t[j + 3] - cz;
    const den = rx * sz - rz * sx;
    if (Math.abs(den) < 1e-9) continue;
    const u = ((cx - ax) * sz - (cz - az) * sx) / den, v = ((cx - ax) * rz - (cz - az) * rx) / den;
    if (u < 0 || u > 1 || v < 0 || v > 1) continue;
    const l = Math.hypot(sx, sz);
    return { x: ax + rx * u, z: az + rz * u, tx: sx / l, tz: sz / l };
  }
  return null;
}

// The ground module's decks for the road bridges over the trail, with where each crosses the trail.
function planOverpasses(ctx) {
  const out = [], decks = (ctx.ground && ctx.ground.decks) || [];
  for (const r of ctx.world.roads) {
    if (!OVER_IDS.includes(r.id)) continue;
    const d = decks.find((k) => k.id === r.id || (k.src && k.src.has && k.src.has(r.id)));
    if (!d || !d.heightAt || out.some((o) => o.d === d)) continue;
    for (const T of [EAST, NE]) {
      const c = crossing(r.pts, T);
      if (c) out.push({ id: r.id, d, ring: d.ring, cx: c.x, cz: c.z, tx: c.tx, tz: c.tz, a: W / 2 + SH + 0.6 });
    }
  }
  return out;
}

function ccw(r) {
  let a = 0;
  const n = r.length / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; }
  if (a >= 0) return new Float32Array(r);
  const o = [];
  for (let i = n - 1; i >= 0; i--) o.push(r[i * 2], r[i * 2 + 1]);
  return new Float32Array(o);
}
function inRing(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length / 2 - 1; i < r.length / 2; j = i++) {
    const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

const VERT = { vertexPars: 'attribute vec4 aK; varying vec4 vK;', vertexMain: 'vK = aK;' };
// Railing cut-out: posts every 2 m, top and bottom rails, pickets every 0.14 m (solid when too fine to resolve).
const RAIL_CUT = /* glsl */ `
float railKeep(vec4 k) {
  float u = k.y, v = k.z, fw = fwidth(u);
  if (fw > 0.05) return 1.0;
  float d = abs(fract(u / 0.14 + 0.5) - 0.5) * 0.14, p = abs(fract(u / 2.0 + 0.5) - 0.5) * 2.0;
  return (d < 0.02 || p < 0.05 || v < 0.1 || v > 0.97 || abs(v - 0.15) < 0.03) ? 1.0 : 0.0;
}`;
function depthMat(look) {
  return look.depthMaterial({ ...VERT, fragmentPars: 'varying vec4 vK;' + RAIL_CUT, depthMain: 'if (int(vK.x + 0.5) == 4 && railKeep(vK) < 0.5) discard;' });
}

function material(look, lamps) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    vertexColors: true,
    ...VERT,
    uniforms: {
      uJoint: u('#8F8A80'), uWarm: u('#FFC47A'), uGrav: u('#B3AA9B'), uGrass: u('#6B8A45'), uLine: u('#D8B13A'), uWhite: u('#E9E6DD'),
      uM0: u('#E23B2E'), uM1: u('#F2C230'), uM2: u('#2F8FD8'), uM3: u('#3DBB5A'), uM4: u('#E05AB8'), uM5: u('#F08A2B'),
      uSky: u('#9DB4C6'),
    },
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform vec3 uJoint, uWarm, uGrav, uGrass, uLine, uWhite, uM0, uM1, uM2, uM3, uM4, uM5, uSky;
${RAIL_CUT}
vec3 pal(float h) {
  return h < 0.17 ? uM0 : h < 0.33 ? uM1 : h < 0.5 ? uM2 : h < 0.67 ? uM3 : h < 0.83 ? uM4 : uM5;
}
float thinL(float d, float hw, float aa) { return 1.0 - smoothstep(hw - aa, hw + aa, d); }`,
    fragmentMain: /* glsl */ `
int kind = int(vK.x + 0.5);
float s = vK.y, v = vK.z;
float fs = max(fwidth(s), 1e-3);
if (kind == 0) {
  // concrete: saw-cut joints every 4 m and along the centre, worn edges, lamp pools at night
  float j = thinL(abs(fract(s / 4.0 + 0.5) - 0.5) * 4.0, 0.025, fs) * (1.0 - smoothstep(0.1, 0.5, fs));
  float c = thinL(abs(v) * 2.15, 0.02, max(fwidth(v * 2.15), 1e-3)) * (1.0 - smoothstep(0.1, 0.5, fs)) * 0.6;
  float n = fbm3(vWorld.xz * 0.35);
  albedo = vColor * (0.92 + 0.12 * n) * (1.0 - 0.06 * smoothstep(0.75, 1.0, abs(v)));
  albedo = mix(albedo, uJoint, max(j, c));
  float d = abs(fract(s / 32.0) - 0.5) * 32.0;
  emissive += uWarm * 0.16 * exp(-d * d / 45.0) * (1.0 - 0.35 * abs(v)) * uNight * (1.0 - vK.w);   // w: no lamp here
} else if (kind == 1) {
  // shoulders: red mulch with grass tufts (west) or ballast gravel (east)
  float n = fbm3(vWorld.xz * 0.9), g = smoothstep(0.55, 0.7, fbm3(vWorld.xz * 0.21 + 7.0));
  vec3 base = vK.w > 0.5 ? uGrav * (0.85 + 0.25 * vnoise(vWorld.xz * 2.3)) : vColor * (0.8 + 0.35 * n);
  albedo = mix(base, uGrass * (0.8 + 0.3 * n), g * smoothstep(1.2, 1.9, abs(v)));
} else if (kind == 2 || kind == 8) {
  float n = fbm3(vWorld.xz * 0.5 + vWorld.y * 0.7);
  albedo = vColor * (0.9 + 0.15 * n);
  if (kind == 8) albedo *= 0.88 + 0.16 * hash2(floor(vec2((vWorld.x + vWorld.z) * 1.4 + floor(vWorld.y * 3.0) * 0.5, vWorld.y * 3.0)));
} else if (kind == 3) {
  // mural: colour panels 6-10 m wide with soft blobs and a dark outline band, plain concrete between some panels
  float cell = floor(s / 8.0) + vK.w * 13.0;
  float on = step(0.3, hash2(vec2(cell, 3.0)));
  vec2 p = vec2(s, v * 1.4);
  float b1 = fbm3(p * 0.35 + cell * 1.7), b2 = fbm3(p * 0.8 - cell);
  vec3 c = pal(hash2(vec2(cell, 7.0)));
  c = mix(c, pal(hash2(vec2(cell, 11.0))), smoothstep(0.45, 0.55, b1));
  c = mix(c, pal(hash2(vec2(cell, 19.0))), smoothstep(0.58, 0.64, b2));
  float edge = smoothstep(0.04, 0.0, abs(b1 - 0.5)) * 0.8;
  c = mix(c, vec3(0.03), edge);
  float n = fbm3(vWorld.xz * 0.5 + vWorld.y);
  albedo = mix(vColor * (0.9 + 0.15 * n), c, on * step(0.25, v));
} else if (kind == 4) {
  if (railKeep(vK) < 0.5) discard;
  albedo = vColor;
} else if (kind == 5) {
  albedo = vec3(0.6);
  emissive += uWarm * 2.4 * uNight;
} else if (kind == 6) {
  // asphalt with a double yellow centre line and white edge lines
  float aw = max(fwidth(v), 1e-3), hw = 0.0;
  float yl = thinL(abs(abs(v) - 0.15), 0.07, aw), wl = 0.0;
  albedo = vColor * (0.9 + 0.15 * fbm3(vWorld.xz * 0.4));
  albedo = mix(albedo, uLine, yl * (1.0 - smoothstep(0.08, 0.3, aw)));
} else if (kind == 7) {
  vec3 R = normalize(vWorld - uCamPos);
  float fres = 0.15 + 0.7 * pow(1.0 - max(-R.y, 0.0), 4.0);
  albedo = mix(vColor * (0.85 + 0.2 * fbm3(vWorld.xz * 0.08 + uTime * 0.02)), uSky, fres);
} else {
  albedo = vColor;
}
`,
  });
}
