// Ponce City Market and Krog Street, on the Atlanta BeltLine Eastside Trail. Research: research/beltline.md.
// - Ponce City Market (1926 Sears, Roebuck & Co. building, OSM w184803195): the stepped red-brick mass on the OSM
//   outline (west wing 27 m, Ponce bar 36 m, the BeltLine block 40.5 m), steel factory windows painted per pixel,
//   the central tower with its arched lantern and verdigris hipped roof, the rooftop sign in plain block capitals
//   on a steel frame (lit red at night), and a striped Skyline Park tent. Neighbours for scale: the Beltline Shed,
//   725 Ponce and the Ford Factory Lofts.
// - Krog Street Market (r5413435): a brick warehouse with white metal gables, a black canopy and the block-letter
//   name; Krog St NE in front of it.
// - The Krog Street Tunnel: graffiti-covered concrete portals and wing walls under the CSX embankment, with the
//   tracks and a parked double-stack train on top. The baked terrain fills the underpass (the lidar ground runs
//   over the embankment), so the portals are faces with painted openings; walking through needs a terrain cut.
// No logos or script wordmarks; graffiti is procedural colour, no real tags. One mesh, one material.

const PCM = [2999.7,224.3,2999,233.8,3009,234.5,3002.4,325.8,2998.5,325.5,2993,325.1,2992.2,336.6,2931.1,332.3,2938.6,228.2,2939.2,220.6,2939.7,214.1,2939.9,210.7,2935.8,210.4,2898.8,207.8,2865.6,205.4,2861.7,259,2826,256.5,2828.5,221.8,2832.9,160.3,2878.8,163.5,2933.2,167.4,2933.4,163.8,2943.3,164.5,2950.4,165,2950.2,168.7,3003.4,172.5];
const SHED = [3023.4,215,3025.7,225.7,3046.4,322.7,3039.5,324.7,3018.9,225.2,3017,216.8];
const P725 = [3071.3,263.4,3098.3,249.5,3122.9,297.4,3127.1,305.4,3123.7,373.6,3105.7,373.3,3102.9,368.6,3099.1,368.4,3093.6,368.2,3093.9,362.2,3096.4,311.8];
const FORD = [3083.9,141,3101.1,234.1,3064.8,241.8,3060.1,242.8,3056,223.7,3040.9,154.2];
const KSM = [3064.7,1928.6,3067.2,1902.1,3067.1,1900.5,3078.3,1900.8,3080.3,1915,3086,1914.1,3086.9,1919.2,3088.3,1922.3,3090.5,1924.4,3094.4,1925.4,3108.1,1926.3,3110.5,1927.3,3111.9,1928.9,3111.9,1935.1,3105.8,1935.2,3097.4,2021.4,3056.8,2022,3058.6,1989.8,3056.4,1989.6,3057,1971.4,3060,1971.6,3062.9,1935.9];
const RAIL1 = [3267.7,2316.4,3182.2,2336.9,3104.4,2355.6,2986.5,2388];
const RAIL2 = [3255.7,2323.9,3213.6,2333.8,3159.9,2346.4,3086,2364.8,3035.2,2379];

export const meta = {
  key: 'ponce_krog',
  name: 'Ponce City Market',
  osmIds: ['w184803195', 'w223977988', 'w741961703', 'w182531217', 'r5413435'],
  anchor: [2915, 150],
  facts: [
    'Built 1926 as a Sears, Roebuck & Co. warehouse and store',
    'Later City Hall East; reopened 2014 as a food hall and offices',
    '2.1 million sq ft, one of the largest buildings in the Southeast',
    'Skyline Park on the roof; the BeltLine runs past its back door',
  ],
  names: [
    { name: 'Ponce City Market', sub: '1926 Sears building, food hall', ring: PCM },
    { name: 'Krog Street Market', sub: 'Food hall in a 1920s stove works', ring: KSM },
    { name: 'Krog Street Tunnel', sub: 'Graffiti underpass below the CSX line', ring: [3092, 2342, 3108, 2336, 3150, 2458, 3134, 2464] },
  ],
};

// Surface kinds.
const BRICK = 0, GLASSF = 1, ROOF = 2, PLAIN = 3, VERD = 4, SIGN = 5, TENT = 6, METAL = 7, GRAF = 8, ROAD = 9, BALLAST = 10, CONT = 11;
// Ponce City Market local frame: a along the Ponce frontage (bearing about 94 deg), b to the south.
const TH = Math.atan2(7.1, 100.3), CT = Math.cos(TH), ST = Math.sin(TH), OX = 2832.9, OZ = 160.3;
const L2W = (a, b) => [OX + a * CT - b * ST, OZ + a * ST + b * CT];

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

// Block-capital text atlas (system sans, bold): rows 0 PONCE CITY MARKET, 1 KROG STREET, 2 MARKET.
const ROWS = ['PONCE CITY MARKET', 'KROG STREET', 'MARKET'];
function textAtlas(THREE) {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const aspect = [], tw = new THREE.Vector3();
  ROWS.forEach((t, i) => {
    let px = 150;
    g.font = `bold ${px}px Arial, Helvetica, sans-serif`;
    let w = g.measureText(t).width;
    if (w > 1980) { px = Math.floor((px * 1980) / w); g.font = `bold ${px}px Arial, Helvetica, sans-serif`; w = g.measureText(t).width; }
    g.fillText(t, 1024, i * 170 + 85);
    aspect.push(w / (px * 0.74));   // width over cap height
    tw.setComponent(i, w / 2048);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.format = THREE.RedFormat;   // the shader reads one channel: a quarter of the memory
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex, aspect, tw };
}

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export async function build(ctx) {
  const { THREE, look } = ctx;
  const S = surfaceFn(ctx), h5 = ctx.heightAt, C = ctx.collide;
  const lin = (hex) => { const c = look.lin(hex); return [c.r, c.g, c.b]; };
  const { tex, aspect, tw } = textAtlas(THREE);

  // ------------------------------------------------------------------ writer
  const P = [], N = [], CL = [], A = [];
  let kind = BRICK, col = lin('#8E4A35'), sty = 0;
  function tri(a, b, c, hint, ka, kb, kc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-6) return;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { [b, c] = [c, b]; [kb, kc] = [kc, kb]; nx = -nx; ny = -ny; nz = -nz; }
    for (const [p, k] of [[a, ka], [b, kb], [c, kc]]) {
      P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); CL.push(col[0], col[1], col[2]);
      A.push(kind, k ? k[0] : 0, k ? k[1] : 0, k ? k[2] : sty);
    }
  }
  const quad = (a, b, c, d, hint, ka, kb, kc, kd) => { tri(a, b, c, hint, ka, kb, kc); tri(a, c, d, hint, ka, kc, kd); };
  // Prism on a positive-area ring (flat [x, z, ...]): walls y0..y1 (u = metres round the perimeter, v = metres
  // above `base`), optional flat roof.
  function prism(r, y0, y1, base, roof = true, wallKind = kind) {
    const n = r.length / 2;
    let u = 0;
    const k0 = kind;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], l = Math.hypot(bx - ax, bz - az);
      if (l < 0.05) continue;
      kind = wallKind;
      quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [(bz - az) / l, 0, -(bx - ax) / l],
        [u, y0 - base, sty], [u + l, y0 - base, sty], [u + l, y1 - base, sty], [u, y1 - base, sty]);
      u += l;
    }
    if (roof) {
      kind = ROOF;
      const v2 = [];
      for (let i = 0; i < n; i++) v2.push(new THREE.Vector2(r[i * 2], r[i * 2 + 1]));
      for (const t of THREE.ShapeUtils.triangulateShape(v2, [])) tri(...t.map((k) => [r[k * 2], y1, r[k * 2 + 1]]), [0, 1, 0]);
    }
    kind = k0;
  }
  const boxL = (a0, a1, b0, b1) => [L2W(a0, b0), L2W(a1, b0), L2W(a1, b1), L2W(a0, b1)].flat();   // positive area in world
  const ring4 = (r) => { const v = []; for (let i = 0; i < 4; i++) v.push([r[i * 2], r[i * 2 + 1]]); return v; };
  const flat = (a) => new Float32Array(a);
  const minY = (r) => ctx.terrain.ringStats(flat(r)).min;
  const medY = (r) => ctx.terrain.ringStats(flat(r)).median;

  // ================================================================== Ponce City Market
  const Y0 = medY(PCM), YB = Math.min(minY(PCM), S(2880, 170)) - 1;
  const BRK = lin('#7A3D2C');
  kind = BRICK; col = BRK; sty = 0;
  prism(PCM, YB, Y0 + 27, Y0);
  const NB = boxL(1.5, 106.5, 1, 46.5), EB = boxL(107.5, 170.5, 1, 163), EW = boxL(170.4, 180.3, 62.5, 152.5);
  prism(NB, Y0 + 27, Y0 + 36, Y0);
  prism(EB, Y0 + 27, Y0 + 40.5, Y0);
  prism(EW, Y0 + 27, Y0 + 40.5, Y0);
  // parapet stair towers along the roofline (the brick bulkheads in the photos)
  for (const [a, b, top] of [[30, 8, 39], [80, 30, 39.5], [120, 150, 44], [160, 100, 43.5], [125, 60, 43]]) prism(boxL(a, a + 8, b, b + 7), Y0 + 30, Y0 + top, Y0);
  // the tower: brick shaft, arched lantern, cornice, verdigris hipped roof
  const TA = 147, TB = 21;
  prism(boxL(TA - 7, TA + 7, TB - 7, TB + 7), Y0 + 36, Y0 + 55, Y0);
  sty = 1;   // lantern: tall arched openings
  prism(boxL(TA - 6.5, TA + 6.5, TB - 6.5, TB + 6.5), Y0 + 55, Y0 + 61, Y0);
  sty = 0;
  kind = PLAIN; col = lin('#D9D2C2');
  prism(boxL(TA - 8.6, TA + 8.6, TB - 8.6, TB + 8.6), Y0 + 61, Y0 + 62.2, Y0);
  kind = VERD; col = lin('#8FB5A6');
  {
    const e = 9.0, c = [L2W(TA - e, TB - e), L2W(TA + e, TB - e), L2W(TA + e, TB + e), L2W(TA - e, TB + e)], apex = L2W(TA, TB);
    const yb = Y0 + 62.2, yt = Y0 + 66.5;
    for (let i = 0; i < 4; i++) {
      const p = c[i], q = c[(i + 1) % 4];
      tri([p[0], yb, p[1]], [q[0], yb, q[1]], [apex[0], yt, apex[1]], [(p[0] + q[0]) / 2 - apex[0], 2, (p[1] + q[1]) / 2 - apex[1]]);
    }
    kind = PLAIN; col = lin('#3A3C3E');
    prism([apex[0] - 0.12, apex[1] - 0.12, apex[0] + 0.12, apex[1] - 0.12, apex[0] + 0.12, apex[1] + 0.12, apex[0] - 0.12, apex[1] + 0.12], yt - 1, yt + 6, Y0, false);
  }
  // the rooftop sign: steel lattice frame on the Ponce bar, letters both ways
  {
    const capH = 5.2, len = capH * aspect[0], a0 = 74 - len / 2, b = 21, yb = Y0 + 36, yf = Y0 + 39;
    kind = PLAIN; col = lin('#3B3E42');
    for (let a = a0; a <= a0 + len + 0.01; a += len / 8) {
      const [x, z] = L2W(a, b);
      prism([x - 0.2, z - 0.2, x + 0.2, z - 0.2, x + 0.2, z + 0.2, x - 0.2, z + 0.2], yb, yf + capH * 0.6, Y0, false);
    }
    prism(boxL(a0, a0 + len, b - 0.3, b + 0.3), yf - 0.4, yf, Y0, true);
    kind = SIGN; col = lin('#D8452B');
    for (const f of [-1, 1]) {
      const bb = b + f * 0.35, p0 = L2W(a0, bb), p1 = L2W(a0 + len, bb), hint = [-ST * f, 0, CT * f];
      // u runs left to right as read from that side
      const [l, r] = f < 0 ? [p1, p0] : [p0, p1];
      quad([l[0], yf, l[1]], [r[0], yf, r[1]], [r[0], yf + capH * 1.12, r[1]], [l[0], yf + capH * 1.12, l[1]], hint, [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]);
    }
  }
  // Skyline Park tent: green and white striped octagon
  {
    kind = TENT; col = lin('#E8E6DE');
    const [cx, cz] = L2W(22, 26), yb = Y0 + 36, ye = yb + 3.2, yt = yb + 7, r = 5.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, b2 = ((i + 1) / 8) * Math.PI * 2;
      const p = [cx + Math.cos(a) * r, cz + Math.sin(a) * r], q = [cx + Math.cos(b2) * r, cz + Math.sin(b2) * r], m = [(p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz];
      quad([p[0], yb, p[1]], [q[0], yb, q[1]], [q[0], ye, q[1]], [p[0], ye, p[1]], m, [i, 0, 0], [i + 1, 0, 0], [i + 1, 1, 0], [i, 1, 0]);
      tri([p[0], ye, p[1]], [q[0], ye, q[1]], [cx, yt, cz], [m[0], 2, m[2]], [i, 1, 0], [i + 1, 1, 0], [i + 0.5, 2, 0]);
    }
  }
  // neighbours: the shed on the trail side, 725 Ponce (glass office), Ford Factory Lofts (brick)
  kind = BRICK; col = lin('#7E3F2E'); sty = 2;
  { const y = medY(SHED); prism(SHED, minY(SHED) - 1, y + 6, y); }
  { const y = medY(FORD); col = lin('#93503A'); sty = 3; prism(FORD, minY(FORD) - 1, y + 20, y); }
  { const y = medY(P725); kind = GLASSF; col = lin('#3F5566'); sty = 0; prism(P725, minY(P725) - 1, y + 50, y); }

  C.addPolygon(flat(PCM), { top: Y0 + 27, bottom: YB, id: 'ponce_krog:pcm' });
  for (const [r, t] of [[NB, 36], [EB, 40.5], [EW, 40.5]]) C.addPolygon(flat(r), { top: Y0 + t, bottom: Y0 + 26, id: 'ponce_krog:pcm' });
  C.addPolygon(flat(boxL(TA - 7, TA + 7, TB - 7, TB + 7)), { top: Y0 + 58, bottom: Y0 + 35, id: 'ponce_krog:tower' });
  for (const [r, h, id] of [[SHED, 6, 'shed'], [FORD, 20, 'ford'], [P725, 50, '725']]) C.addPolygon(flat(r), { top: medY(r) + h, bottom: minY(r) - 1, id: `ponce_krog:${id}` });

  // ================================================================== Krog Street Market
  {
    const y = medY(KSM), yb = minY(KSM) - 1;
    kind = BRICK; col = lin('#8A4532'); sty = 4;
    prism(KSM, yb, y + 5.5, y, false);
    kind = METAL; col = lin('#E4E2DC');
    prism(KSM, y + 5.5, y + 7.2, y, true, METAL);
    // three white metal gables running north-south over the hall (x 3058..3106, z 1936..2021)
    const xs = [3058, 3074, 3090, 3106], z0 = 1936, z1 = 2021, yr = y + 7.2, yt = y + 10.2;
    for (let g = 0; g < 3; g++) {
      const xa = xs[g], xb = xs[g + 1], xm = (xa + xb) / 2;
      quad([xa, yr, z0], [xm, yt, z0], [xm, yt, z1], [xa, yr, z1], [-(yt - yr), xm - xa, 0], [0, 0, 1], [0, 1, 1], [1, 1, 1], [1, 0, 1]);
      quad([xm, yt, z0], [xb, yr, z0], [xb, yr, z1], [xm, yt, z1], [yt - yr, xb - xm, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1]);
      for (const [z, f] of [[z0, -1], [z1, 1]]) tri([xa, yr, z], [xb, yr, z], [xm, yt, z], [0, 0, f], [0, 0, 1], [0, 0, 1], [0, 0, 1]);
    }
    // canopy and the block-letter name on the Krog St (west) side
    const zc = 1972, wx = 3058.5;
    kind = PLAIN; col = lin('#1F2124');
    prism([wx - 4.5, zc - 9, wx, zc - 9, wx, zc + 9, wx - 4.5, zc + 9], y + 3.6, y + 4.4, y);
    for (const z of [zc - 8.5, zc + 8.5]) prism([wx - 4.3, z - 0.1, wx - 4.1, z - 0.1, wx - 4.1, z + 0.1, wx - 4.3, z + 0.1], y, y + 3.6, y, false);
    kind = SIGN; col = lin('#18191B');
    const put = (row, capH, x, ya, zc2) => {
      const len = capH * aspect[row], vr = (row * 170 + 85) / 512;
      quad([x, ya, zc2 - len / 2], [x, ya, zc2 + len / 2], [x, ya + capH * 1.12, zc2 + len / 2], [x, ya + capH * 1.12, zc2 - len / 2], [-1, 0, 0],
        [0, 0, row], [1, 0, row], [1, 1, row], [0, 1, row]);
    };
    put(1, 1.5, wx - 3.2, y + 4.5, zc);
    kind = PLAIN; col = lin('#2A2C2F');
    prism([wx - 3.1, zc - 7, wx - 3.0, zc - 7, wx - 3.0, zc + 7, wx - 3.1, zc + 7], y + 4.4, y + 4.6, y, true);
    kind = SIGN; col = lin('#F1EFE8');
    put(2, 0.55, wx - 4.53, y + 3.78, zc + 4);
    C.addPolygon(flat(KSM), { top: y + 7.2, bottom: yb, id: 'ponce_krog:ksm' });
  }

  // ================================================================== Krog St NE, the tunnel portals, the tracks
  kind = ROAD; col = lin('#4A4B4D');
  const road = (pts, hw) => {
    let prev = null, s = 0;
    const M = Math.ceil((2 * hw) / 2.5);
    for (let i = 0; i < pts.length / 2 - 1; i++) {
      const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[i * 2 + 2], bz = pts[i * 2 + 3], L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.ceil(L / 2.5));
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (let j = i ? 1 : 0; j <= k; j++) {
        const cx = ax + (bx - ax) * (j / k), cz = az + (bz - az) * (j / k), ss = s + (L * j) / k, row = [];
        for (let m = 0; m <= M; m++) { const v = -hw + (2 * hw * m) / M, px = cx - tz * v, pz = cz + tx * v; row.push([[px, Math.max(S(px, pz), S(px + 1.25, pz), S(px - 1.25, pz), S(px, pz + 1.25), S(px, pz - 1.25)) + 0.1, pz], v]); }
        if (prev) for (let m = 0; m < M; m++) quad(prev.r[m][0], prev.r[m + 1][0], row[m + 1][0], row[m][0], [0, 1, 0], [prev.s, prev.r[m][1], 0], [prev.s, prev.r[m + 1][1], 0], [ss, row[m + 1][1], 0], [ss, row[m][1], 0]);
        prev = { r: row, s: ss };
      }
      s += L;
      ctx.treeless.push(flat([ax + tz * (hw + 1), az - tx * (hw + 1), bx + tz * (hw + 1), bz - tx * (hw + 1), bx - tz * (hw + 1), bz + tx * (hw + 1), ax - tz * (hw + 1), az + tx * (hw + 1)]));
    }
  };
  road([3062, 1892, 3058, 1915, 3054, 1940, 3052, 1966, 3051, 1996, 3052, 2033, 3056, 2080, 3060, 2118, 3066, 2177, 3072, 2216, 3089, 2304, 3096, 2336], 5);
  road([3141, 2462, 3150, 2490], 5);

  // portals: graffiti concrete faces across the road at the toe of the embankment, painted openings, wing walls
  // op > 0 cuts a real opening (|u| < op, up to yo) through the face, matching ground.js's tunnel walls and lid
  const portal = (x, z, tx, tz, wHalf, yr, ytop, graf, op = 0, yo = 0) => {
    // (tx, tz) points into the embankment; face spans +-wHalf across
    const sx = -tz, sz = tx, out = [-tx, 0, -tz];
    kind = GRAF; col = lin('#9A968C');
    const p = (u, y, d = 0) => [x + sx * u + tx * d, y, z + sz * u + tz * d];
    const face = (u0, u1, y0, y1) => quad(p(u0, y0), p(u1, y0), p(u1, y1), p(u0, y1), out, [u0, y0 - yr, graf], [u1, y0 - yr, graf], [u1, y1 - yr, graf], [u0, y1 - yr, graf]);
    const yaw = Math.atan2(-tx, -tz), box = (u0, u1, y0, y1) => C.addBox(x + sx * (u0 + u1) / 2 - tx * 0.2, z + sz * (u0 + u1) / 2 - tz * 0.2, (u1 - u0) / 2, 0.4, yaw, { top: y1, bottom: y0, id: 'ponce_krog:portal', walkable: false });
    if (op > 0) {
      face(-wHalf, -op, yr - 1, ytop); face(op, wHalf, yr - 1, ytop); face(-op, op, yo, ytop);
      kind = PLAIN; col = lin('#8E8A80');
      quad(p(-op, yo), p(op, yo), p(op, yo, 1.0), p(-op, yo, 1.0), [0, -1, 0]);   // soffit back to the lid
      box(-wHalf, -op, yr - 1, ytop); box(op, wHalf, yr - 1, ytop); box(-op, op, yo, ytop);
    } else {
      face(-wHalf, wHalf, yr - 1, ytop);
      box(-wHalf, wHalf, yr - 1, ytop);
    }
    // parapet cap and wing walls angled back up the bank
    kind = PLAIN; col = lin('#8E8A80');
    quad(p(-wHalf, ytop), p(wHalf, ytop), p(wHalf, ytop, 1.2), p(-wHalf, ytop, 1.2), [0, 1, 0]);
    kind = GRAF; col = lin('#9A968C');
    for (const sgn of [-1, 1]) {
      const a = p(sgn * wHalf, yr - 1), b = p(sgn * (wHalf + 9), yr - 1, 6), b1 = [b[0], S(b[0], b[2]) + 0.4, b[2]], a1 = p(sgn * wHalf, ytop);
      quad(a, b, b1, a1, out, [sgn * wHalf, -1, graf], [sgn * (wHalf + 9), -1, graf], [sgn * (wHalf + 9), b1[1] - yr, graf], [sgn * wHalf, ytop - yr, graf]);
    }
  };
  {
    // Krog St SE: north toe about (3099, 2344), south toe about (3141, 2460); portals 1 and 2 open onto ground.js's
    // tunnel (road bed cut, side walls at +-KT.half, lid underside KT.under) when it is there
    const ux = 3141 - 3099, uz = 2460 - 2344, l = Math.hypot(ux, uz), tx = ux / l, tz = uz / l;
    const KT = ctx.ground && ctx.ground.krogTunnel, op = KT && KT.under ? KT.half : 0, yo = KT ? KT.under : 0;
    portal(3099.5, 2345.5, tx, tz, 9, Math.min(h5(3099, 2344), S(3099, 2344)), 30.6, 1, op, yo);
    portal(3140.5, 2458.5, -tx, -tz, 9, Math.min(h5(3141, 2460), S(3141, 2460)), 30.6, 2, op, yo);
    portal(3110.5, 2344.5, 0.36, 0.93, 3.2, Math.min(h5(3108, 2344), S(3108, 2344)), 30.4, 3);
    ctx.treeless.push(flat([3085, 2330, 3125, 2325, 3160, 2470, 3125, 2475]));
  }
  // tracks on the embankment: ballast beds and a parked double-stack train
  kind = BALLAST; col = lin('#7A7268');
  const track = (pts) => {
    for (let i = 0; i < pts.length / 2 - 1; i++) {
      const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[i * 2 + 2], bz = pts[i * 2 + 3], L = Math.hypot(bx - ax, bz - az), k = Math.ceil(L / 6);
      const tx = (bx - ax) / L, tz = (bz - az) / L, sx = -tz * 2, sz = tx * 2;
      for (let j = 0; j < k; j++) {
        const f0 = j / k, f1 = (j + 1) / k, x0 = ax + (bx - ax) * f0, z0 = az + (bz - az) * f0, x1 = ax + (bx - ax) * f1, z1 = az + (bz - az) * f1;
        const y = (x, z) => S(x, z) + 0.25;
        quad([x0 - sx, y(x0 - sx, z0 - sz), z0 - sz], [x0 + sx, y(x0 + sx, z0 + sz), z0 + sz], [x1 + sx, y(x1 + sx, z1 + sz), z1 + sz], [x1 - sx, y(x1 - sx, z1 - sz), z1 - sz], [0, 1, 0],
          [L * f0, -2, 0], [L * f0, 2, 0], [L * f1, 2, 0], [L * f1, -2, 0]);
      }
    }
  };
  track(RAIL1); track(RAIL2);
  {
    const ax = RAIL2[2], az = RAIL2[3], bx = RAIL2[6], bz = RAIL2[7], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
    const CC = ['#9C3B2E', '#2F5D8A', '#C8C3B5', '#5B6B3A', '#B5752E', '#7A2E3A', '#3C4A55', '#D2A03A'];
    for (let i = 0; i < 9; i++) {
      const d = 6 + i * 16.5, cx = ax + tx * d, cz = az + tz * d, y = S(cx, cz) + 0.75;
      kind = PLAIN; col = lin('#2B2D2F');
      prism(orient(cx, cz, tx, tz, 1.0, 7.2), y - 0.5, y, y);
      prism(orient(cx, cz, tx, tz, 1.35, 8), y, y + 0.9, y);
      kind = CONT; col = lin(CC[i % 8]);
      prism(orient(cx, cz, tx, tz, 1.25, 7.6), y + 0.9, y + 3.5, y, true, CONT);
      col = lin(CC[(i + 3) % 8]);
      prism(orient(cx, cz, tx, tz, 1.25, 7.6), y + 3.5, y + 6.1, y, true, CONT);
    }
  }
  ctx.treeless.push(flat(PCM), flat(KSM), flat(P725), flat(FORD), flat(SHED));

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(CL, 3));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(A, 4));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material(look, tex, tw));
  mesh.name = 'ponce_krog:body';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.name = 'landmark:ponce_krog';
  group.add(mesh);
  ctx.castShadow(group, look.depthMaterial({ ...VERT, uniforms: { uText: { value: tex }, uTW: { value: tw } }, fragmentPars: 'varying vec4 vK; uniform sampler2D uText; uniform vec3 uTW;' + SIGN_A, depthMain: 'if (int(vK.x + 0.5) == 5 && signA(vK) < 0.5) discard;' }));
  return group;
}

// rectangle centred on (cx, cz), long axis along (tx, tz); positive area
function orient(cx, cz, tx, tz, hw, hl) {
  const sx = -tz, sz = tx, p = (a, b) => [cx + sx * a + tx * b, cz + sz * a + tz * b];
  const r = [p(-hw, -hl), p(hw, -hl), p(hw, hl), p(-hw, hl)].flat();
  let a = 0;
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; }
  return a >= 0 ? r : [r[6], r[7], r[4], r[5], r[2], r[3], r[0], r[1]];
}

const VERT = { vertexPars: 'attribute vec4 aK; varying vec4 vK;', vertexMain: 'vK = aK;' };
// sign glyph coverage: vK.y = u 0..1 along the text, vK.z = v 0..1 up, vK.w = atlas row
const SIGN_A = /* glsl */ `
float signA(vec4 k) {
  float row = floor(k.w + 0.5);
  vec2 uv = vec2(0.5 + (k.y - 0.5) * (row < 0.5 ? uTW.x : row < 1.5 ? uTW.y : uTW.z), 1.0 - (row * 170.0 + 85.0 + (0.5 - k.z) * 125.0) / 512.0);
  return texture2D(uText, uv).r;
}`;

function material(look, tex, tw) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    vertexColors: true,
    ...VERT,
    uniforms: {
      uText: { value: tex }, uTW: { value: tw }, uFrame: u('#C9C6BC'), uGlass: u('#2E3A44'), uWarm: u('#FFC47A'), uPier: u('#5E2E22'), uBand: u('#8C5440'),
      uRoof: u('#8F8E88'), uGreen: u('#3E8A5A'), uRed: u('#FF4A2A'), uDark: u('#141516'), uMul: u('#6A7480'),
      uG0: u('#E23B2E'), uG1: u('#F2C230'), uG2: u('#2F8FD8'), uG3: u('#3DBB5A'), uG4: u('#E05AB8'), uG5: u('#F08A2B'),
    },
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform sampler2D uText; uniform vec3 uTW;
uniform vec3 uFrame, uGlass, uWarm, uPier, uBand, uRoof, uGreen, uRed, uDark, uMul, uG0, uG1, uG2, uG3, uG4, uG5;
${SIGN_A}
vec3 gpal(float h) { return h < 0.17 ? uG0 : h < 0.33 ? uG1 : h < 0.5 ? uG2 : h < 0.67 ? uG3 : h < 0.83 ? uG4 : uG5; }
float box1(float x, float a, float b, float aa) { return smoothstep(a - aa, a + aa, x) * (1.0 - smoothstep(b - aa, b + aa, x)); }`,
    fragmentMain: /* glsl */ `
int kind = int(vK.x + 0.5);
float u = vK.y, h = vK.z, st = floor(vK.w + 0.5);
float au = max(fwidth(u), 1e-3), ah = max(fwidth(h), 1e-3);
vec3 R = normalize(vWorld - uCamPos);
if (kind == 0) {
  // brick: piers between window bays, big steel factory windows; st 1 = tower lantern arches,
  // 2 = shed (low, skylit), 3 = lofts, 4 = Krog Street Market (punched windows over a stone base)
  float n = fbm3(vec2(u, h) * 0.6);
  vec3 b = vColor * (0.88 + 0.18 * n);
  float bay = st == 4.0 ? 6.0 : 4.6, fl = st == 3.0 ? 5.0 : 4.4;
  float cu = fract(u / bay), ch = fract(h / fl), row = floor(h / fl), cell = floor(u / bay);
  float win = box1(cu, 0.2, 0.8, au / bay) * box1(ch, 0.24, 0.88, ah / fl);
  if (st == 1.0) { float r = abs(cu - 0.5) * 2.0; win = box1(cu, 0.2, 0.8, au / bay) * box1(h - 55.0, 0.7, 4.4 + 0.8 * sqrt(max(0.0, 1.0 - r * r)), ah); }
  if (st == 2.0) win = box1(cu, 0.1, 0.9, au / bay) * box1(h, 0.6, 4.2, ah);
  if (st == 4.0) win = box1(cu, 0.2, 0.8, au / bay) * box1(h, 1.6, 4.2, ah);
  if (h < 0.0) win = 0.0;
  float pier = 1.0 - box1(fract(u / (bay * 2.0)), 0.04, 0.96, au / bay * 0.5);
  b = mix(b, uPier * (0.9 + 0.15 * n), pier * 0.7);
  b = mix(b, uBand, box1(ch, 0.94, 1.0, ah / fl) * 0.35);
  // steel sash: 4 x 3 panes with light frames
  float mu = abs(fract((cu - 0.2) / 0.6 * 3.0 + 0.5) - 0.5), mh = abs(fract((ch - 0.24) / 0.64 * 4.0 + 0.5) - 0.5);
  float fr = max(1.0 - smoothstep(0.03, 0.06, mu), 1.0 - smoothstep(0.03, 0.06, mh)) * (1.0 - smoothstep(0.02, 0.06, au / bay));
  vec3 gl = mix(uGlass, mix(uHorizon, uSkyMid, 0.5), 0.25 * (1.0 - n));
  vec3 w = mix(gl, uFrame, fr * 0.6);
  albedo = mix(b, w, win * (st == 4.0 ? 1.0 : 0.95));
  float lit = step(0.62, hash2(vec2(cell, row) + vec2(0.0, st * 17.0)));
  emissive += uWarm * 0.32 * win * lit * (1.0 - fr) * uNight;
} else if (kind == 1) {
  // 725 Ponce: glass bands between light spandrels and fins
  float fl = 4.2, cu = fract(u / 1.6), ch = fract(h / fl);
  float spand = box1(ch, 0.0, 0.25, ah / fl), fin = 1.0 - box1(cu, 0.06, 0.94, au / 1.6);
  vec3 sky = mix(uHorizon, uSkyMid, clamp(reflect(R, n).y * 1.5 + 0.2, 0.0, 1.0));
  vec3 gl = mix(vColor, sky, 0.35);
  albedo = mix(gl, vec3(0.32, 0.33, 0.34), max(spand, fin * 0.6));
  float lit = step(0.6, hash2(vec2(floor(u / 3.2), floor(h / fl)) + 41.0));
  emissive += uWarm * 0.22 * (1.0 - spand) * (1.0 - fin) * lit * uNight;
} else if (kind == 2) {
  albedo = uRoof * (0.9 + 0.15 * fbm3(vWorld.xz * 0.1));
} else if (kind == 4) {
  albedo = vColor * (0.9 + 0.15 * fbm3(vWorld.xz * 2.0 + vWorld.y));
} else if (kind == 5) {
  if (signA(vK) < 0.5) discard;
  albedo = vColor;
  if (st == 0.0) emissive += uRed * 1.8 * uNight;
  if (st == 1.0) emissive += uWarm * 0.6 * uNight;
} else if (kind == 6) {
  albedo = mix(vColor, uGreen, step(0.5, fract(u * 2.0)));
  emissive += uWarm * 0.25 * uNight;
} else if (kind == 7) {
  // white corrugated metal
  float rib = 0.5 + 0.5 * cos(u * 6.2832 / 0.15);
  albedo = vColor * (0.94 + 0.06 * mix(rib, 0.5, smoothstep(0.03, 0.1, au)));
} else if (kind == 8) {
  // graffiti: dense saturated blotches, dark outlines and tag-like strokes on concrete;
  // the opening of each portal is painted as the dim tunnel (piers lit orange at night)
  float n1 = fbm3(vec2(u, h) * 0.45 + st * 9.0), n2 = fbm3(vec2(u, h) * 1.3 - st * 5.0), n3 = vnoise(vec2(u * 3.0, h * 1.2) + st * 3.0);
  vec3 c = gpal(hash2(floor(vec2(u, h) * 0.5 + floor(n1 * 4.0) * 7.0)));
  c = mix(c, gpal(fract(n2 * 3.7)), smoothstep(0.5, 0.58, n2));
  c = mix(c, uDark, smoothstep(0.03, 0.0, abs(n1 - 0.52)) * 0.85);
  c = mix(c, uDark, smoothstep(0.72, 0.78, n3) * 0.8);
  vec3 conc = vColor * (0.85 + 0.2 * fbm3(vec2(u, h)));
  float paint = smoothstep(0.32, 0.42, fbm3(vec2(u, h) * 0.2 + 3.0)) * step(h, 6.5) * step(-0.8, h);
  albedo = mix(conc, c, paint);
  float wHalf = st == 3.0 ? 2.4 : 7.5, open = step(abs(u), wHalf) * box1(h, 0.0, st == 3.0 ? 3.4 : 3.7, ah);
  if (open > 0.5) {
    float pier = st == 3.0 ? 0.0 : step(abs(fract(u / 5.0 + 0.5) - 0.5) * 5.0, 0.45);
    float depth = 0.12 + 0.18 * smoothstep(3.7, 0.0, h);
    albedo = mix(uDark * 1.5 + c * 0.05, c * 0.7, pier);
    emissive += (uWarm * 0.08 * depth + c * 0.05 * pier) * (0.4 + uNight);
  }
} else if (kind == 9) {
  float aw = max(fwidth(h), 1e-3);
  albedo = vColor * (0.9 + 0.15 * fbm3(vWorld.xz * 0.4));
  albedo = mix(albedo, vec3(0.62, 0.48, 0.12), (1.0 - smoothstep(0.06, 0.06 + aw, abs(abs(h) - 0.12))) * (1.0 - smoothstep(0.05, 0.2, au)));
} else if (kind == 10) {
  float aw = max(fwidth(h), 1e-3);
  albedo = vColor * (0.8 + 0.3 * vnoise(vWorld.xz * 2.0));
  float tie = step(0.5, fract(u / 0.6)) * box1(abs(h), 0.0, 1.3, aw);
  albedo = mix(albedo, vec3(0.2, 0.15, 0.1), tie * 0.5 * (1.0 - smoothstep(0.05, 0.2, au)));
  albedo = mix(albedo, uMul * 0.6, (1.0 - smoothstep(0.04, 0.04 + aw, abs(abs(h) - 0.72))));
} else if (kind == 11) {
  float rib = step(0.5, fract(u / 0.4));
  albedo = vColor * (0.9 + 0.1 * mix(rib, 0.5, smoothstep(0.05, 0.2, au)));
} else {
  albedo = vColor;
}
`,
  });
}
