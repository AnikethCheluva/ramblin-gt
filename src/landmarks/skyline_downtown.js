// Downtown skyline icons (research/skyline.md). Seen from campus at 1.7-2.2 km, south-south-east, on the Peachtree
// ridge 23-41 m above Tech Green: each building sits on its own ground.
// - Westin Peachtree Plaza: the bronze glass cylinder, lit restaurant ring, mast (missing from the baked data).
// - Truist Plaza: grey notched shaft, stepped crown lit white, TRUIST block letters, spire beacon.
// - 191 Peachtree: cream twin towers with open temple crowns, lit warm at night.
// - Georgia-Pacific: pink granite sawtooth, four tiers falling east (baked data only had a 50 m stub).
// - Marriott Marquis: white lens-plan slab flaring at the base (no sign: the real one is a script logo).
// - Hyatt Regency: cream slab with the Polaris saucer and its blue dome, Radius cylinder beside it.
// - The dark masses: State of Georgia Building, Equitable, 101 Marietta Street (plain boxes, no signs).
// - SkyView Atlanta: the 61 m Ferris wheel, LEDs cycling at night.
// Geometry kit and facade material are shared with skyline.js.
import { K, kit, rect, circle, ccw, scaleR } from './skyline.js';

const WESTIN_POD = [772.9, 1661.4, 763.9, 1704.2, 795.1, 1704.4, 888.6, 1704.9, 888.8, 1661.7, 844.0, 1661.4, 806.5, 1661.5, 782.8, 1661.5];
const GP = [   // w479134201..204, 100 / 150 / 200 / 212.5 m
  [100, [926.4, 1884.9, 906.5, 1921.7, 938.0, 1921.9, 947.4, 1921.9, 956.1, 1922.0, 964.8, 1922.1, 964.9, 1909.9, 974.2, 1910.0, 974.4, 1898.0, 983.5, 1898.0, 983.7, 1885.2, 974.4, 1885.1, 965.2, 1885.0, 956.1, 1885.0, 944.3, 1884.9, 934.9, 1884.9]],
  [150, [926.4, 1884.9, 906.5, 1921.7, 947.4, 1921.9, 956.1, 1922.0, 956.1, 1909.8, 964.9, 1909.9, 965.1, 1898.0, 974.4, 1898.0, 974.4, 1885.1, 965.2, 1885.0, 956.1, 1885.0, 944.3, 1884.9, 934.9, 1884.9]],
  [200, [926.4, 1884.9, 906.5, 1921.7, 947.4, 1921.9, 947.5, 1909.7, 956.1, 1909.8, 956.0, 1898.0, 965.1, 1898.0, 965.2, 1885.0, 956.1, 1885.0, 944.3, 1884.9, 934.9, 1884.9]],
  [212.5, [926.4, 1884.9, 906.5, 1921.7, 938.0, 1921.9, 938.1, 1909.6, 947.5, 1909.7, 947.7, 1898.0, 956.0, 1898.0, 956.1, 1885.0, 944.3, 1884.9, 934.9, 1884.9]],
];
const MARRIOTT = [1196.7, 1460.4, 1197.2, 1428.9, 1193.1, 1424.1, 1184.7, 1417.4, 1176.4, 1413.3, 1167.7, 1410.6, 1159.1, 1409.1, 1151.3, 1409.1, 1142.7, 1410.0, 1133.6, 1412.8, 1125.8, 1416.9, 1121.0, 1420.5, 1117.5, 1424.2, 1113.4, 1429.1, 1113.2, 1439.4, 1115.9, 1439.3, 1115.8, 1442.3, 1113.9, 1442.3, 1113.9, 1444.8, 1113.9, 1447.5, 1115.8, 1447.5, 1115.7, 1450.2, 1113.0, 1450.2, 1112.8, 1460.5, 1116.7, 1464.8, 1125.1, 1471.0, 1133.5, 1475.7, 1141.9, 1478.0, 1150.8, 1479.7, 1158.7, 1479.7, 1167.6, 1478.4, 1175.4, 1476.3, 1184.3, 1471.7, 1192.1, 1466.3];
const HYATT_SLAB = [943.4, 1418.0, 1004.9, 1418.0, 1004.6, 1472.6, 945.5, 1471.8, 942.0, 1471.8, 943.0, 1449.1, 943.3, 1432.4];
const HYATT_INTL = [945.1, 1502.8, 915.6, 1502.7, 915.8, 1471.5, 942.0, 1471.8, 945.5, 1471.8];

export const meta = {
  key: 'skyline_downtown',
  name: 'Downtown skyline',
  osmIds: [
    'w42904130', 'w192939493',                                      // Westin (not baked yet)
    'w41390676',                                                    // Truist Plaza
    'w261043963', 'w537432531', 'w537432532', 'w537432533',         // 191 Peachtree
    'w479134200', 'w479134201', 'w479134202', 'w479134203', 'w479134204',   // Georgia-Pacific
    'w39448231', 'w536787107',                                      // Marriott Marquis
    'w40808010', 'w39448958', 'w536754033', 'w40808009', 'w39448226',       // Hyatt Regency
    'w262879645', 'w1389861153', 'w345615605',                      // 101 Marietta, Equitable, State of Georgia Building
    'w1292668916',                                                  // SkyView Atlanta
  ],
  keepNames: true,
  anchor: [900, 1600],
  facts: [
    'Westin Peachtree Plaza, 220 m glass cylinder (1976)',
    'Truist Plaza 265 m, 191 Peachtree 235 m',
    'Hyatt Regency\'s blue Polaris dome (1967)',
    'SkyView Atlanta, 61 m Ferris wheel (2013)',
  ],
  names: [{ name: 'The Westin Peachtree Plaza', sub: '73 floors, 220 m, 1976', ring: WESTIN_POD }],
};

export async function build(ctx) {
  const { THREE, look } = ctx;
  const W = (id) => ctx.world.byId && ctx.world.byId.get(id);
  const ring = (id) => { const b = W(id); return b ? Array.from(b.ring) : null; };
  const k = kit(ctx), { style, walls, cap, box, pyramid, loft, beam, seat, Y } = k;
  const poly = k.collide('skyline_downtown');
  const treeless = (r) => ctx.treeless && ctx.treeless.push(new Float32Array(r));
  const SP = [], SC = [], ST = [], SI = [];   // sign quads (TRUIST)

  // ============================================================ Westin Peachtree Plaza (220.4 m + mast)
  {
    const pod = ccw(WESTIN_POD), yb = seat(pod);
    style(K.GLASS, '#3A444C', 0.15); walls(pod, yb, Y(28));
    style(K.ROOF, '#8F8E88'); cap(pod, Y(28));
    const cyl = circle(810, 1684, 19.5, 32);
    style(K.GLASS, '#5E7389', 0.62); walls(cyl, Y(28), Y(203));
    style(K.WARM, '#2A3038', 0.77); walls(cyl, Y(203), Y(214));   // Sun Dial restaurant ring
    style(K.GLASS, '#22272D', 0.71); walls(cyl, Y(214), Y(220.4));
    style(K.ROOF, '#7C7B76'); cap(cyl, Y(220.4));
    style(K.PLAIN, '#9A9EA2'); beam([810, Y(220), 1684], [810, Y(245), 1684], 1.2);
    style(K.LIT, '#FF4A3A', 2.0); beam([810, Y(244.5), 1684], [810, Y(245.5), 1684], 1.4);   // aircraft light
    poly(pod, Y(28), yb, 'westin-podium');
    poly(cyl, Y(220.4), yb, 'westin-tower');
    treeless(pod);
  }

  // ============================================================ Truist Plaza (264 m roof, 275 m spire)
  {
    const r = ring('w41390676');
    if (r) {
      const yb = seat(r), c = [997, 1322];
      style(K.STONE, '#73777C', 0.2); walls(r, yb, Y(226));
      let y = Y(226), prev = r;
      for (const [s, h] of [[0.86, 234], [0.72, 242], [0.58, 250]]) {
        const t = scaleR(r, s, c);
        style(K.ROOF, '#A9ABAE'); cap(prev, y);
        style(K.LIT, '#B4B7BB', 0.95); walls(t, y, Y(h));
        prev = t; y = Y(h);
      }
      style(K.ROOF, '#A9ABAE'); cap(prev, y);
      const sq = (h) => rect(c[0] - h, c[0] + h, c[1] - h, c[1] + h);
      style(K.LIT, '#C2C5C8', 1.05); box(sq(10), y, Y(258.5));
      style(K.LIT, '#D0D3D6', 1.2); box(sq(6), Y(258.5), Y(264.3));
      style(K.PLAIN, '#9A9EA2'); beam([c[0], Y(264), c[1]], [c[0], Y(275), c[1]], 0.9);
      style(K.LIT, '#FFFFFF', 2.5); beam([c[0], Y(271.5), c[1]], [c[0], Y(273.5), c[1]], 1.8);   // beacon
      // TRUIST in plain block capitals on the north face of the top block (no logo); read from the north, east is left
      const z = c[1] - 10.25, w = 8.4;
      for (const [p, uv] of [[[c[0] + w, Y(251.6), z], [0, 0]], [[c[0] - w, Y(251.6), z], [1, 0]], [[c[0] - w, Y(256.6), z], [1, 1]], [[c[0] + w, Y(256.6), z], [0, 1]]]) {
        SP.push(...p); SC.push(1, 1, 1); ST.push(...uv);
      }
      SI.push(0, 2, 1, 0, 3, 2);
      poly(r, Y(250), yb, 'truist');
    }
  }

  // ============================================================ 191 Peachtree (234.7 m, twin temple crowns)
  {
    const r = ring('w261043963');
    if (r) {
      const yb = seat(r);
      style(K.STONE, '#D8CDBE', 0.44); box(r, yb, Y(30));
      style(K.GLASS, '#2F3945', 0.5); box(rect(973, 987, 1720, 1742), Y(30), Y(192));
      for (const [x0, s] of [[947, 0.45], [987, 0.46]]) {
        const x1 = x0 + 26, z0 = 1718, z1 = 1744, sq = (i) => rect(x0 + i, x1 - i, z0 + i, z1 - i);
        style(K.STONE, '#D8CDBE', s); walls(sq(0), Y(30), Y(198));
        style(K.ROOF, '#BDB3A5'); cap(sq(0), Y(198));
        style(K.STONE, '#D8CDBE', s + 0.1); walls(sq(1.5), Y(198), Y(215));
        style(K.ROOF, '#BDB3A5'); cap(sq(1.5), Y(215));
        // crown: corner turrets with small domes, a colonnade between them, a hollow entablature, a low core
        const L = '#E3D8C6', a0 = x0 + 1.5, a1 = x1 - 1.5, b0 = z0 + 1.5, b1 = z1 - 1.5;
        style(K.LIT, L, 0.55);
        for (const [x, z] of [[a0 + 2.5, b0 + 2.5], [a1 - 2.5, b0 + 2.5], [a1 - 2.5, b1 - 2.5], [a0 + 2.5, b1 - 2.5]]) {
          box(rect(x - 2.5, x + 2.5, z - 2.5, z + 2.5), Y(215), Y(229.5));
          pyramid(circle(x, z, 2.6, 8), Y(229.5), Y(234.7));
        }
        for (const t of [0.4, 0.6]) {
          const x = a0 + (a1 - a0) * t, z = b0 + (b1 - b0) * t;
          beam([x, Y(215), b0 + 0.6], [x, Y(227), b0 + 0.6], 1.2); beam([x, Y(215), b1 - 0.6], [x, Y(227), b1 - 0.6], 1.2);
          beam([a0 + 0.6, Y(215), z], [a0 + 0.6, Y(227), z], 1.2); beam([a1 - 0.6, Y(215), z], [a1 - 0.6, Y(227), z], 1.2);
        }
        for (const e of [rect(a0, a1, b0, b0 + 2), rect(a0, a1, b1 - 2, b1), rect(a0, a0 + 2, b0 + 2, b1 - 2), rect(a1 - 2, a1, b0 + 2, b1 - 2)]) {
          walls(e, Y(227), Y(229)); cap(e, Y(229)); cap(e, Y(227), false);
        }
        style(K.LIT, '#CFC4B3', 0.4); box(rect(x0 + 8, x1 - 8, z0 + 8, z1 - 8), Y(215), Y(224));
        poly(rect(x0, x1, z0, z1), Y(229), Y(30), `191-tower-${x0}`);
      }
      poly(r, Y(30), yb, '191-base');
    }
  }

  // ============================================================ Georgia-Pacific (212.5 m sawtooth)
  {
    const tiers = GP.map(([h, r]) => [h, ccw(r)]);
    const yb = seat(tiers[0][1]);
    let y = yb;
    tiers.forEach(([h, r], i) => {
      style(K.STONE, '#B48D80', 0.71 + i * 0.03); walls(r, y, Y(h));
      style(K.ROOF, '#9C8178'); cap(r, Y(h));
      poly(r, Y(h), i ? Y(tiers[i - 1][0]) : yb, `gp-${i}`);
      // each east step face: granite piers either side of a deep dark banded slot down the middle third
      style(K.BAND, '#5A4A45', 0.7);
      for (let j = 0; j < r.length; j += 2) {
        const ax = r[j], az = r[j + 1], bx = r[(j + 2) % r.length], bz = r[(j + 3) % r.length];
        const L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L;
        if (nx < 0.9 || L < 6) continue;
        const p = (t, yy) => [ax + (bx - ax) * t + nx * 0.2, yy, az + (bz - az) * t + nz * 0.2];
        const y0 = y + 1, y1 = Y(h) - 1, u0 = 0, u1 = L / 3;
        k.quad([p(1 / 3, y0), p(2 / 3, y0), p(2 / 3, y1), p(1 / 3, y1)], [nx, 0, nz],
          [[u0, y0 - k.pad], [u1, y0 - k.pad], [u1, y1 - k.pad], [u0, y1 - k.pad]]);
      }
      y = Y(h);
    });
  }

  // ============================================================ Marriott Marquis (168.9 m)
  {
    const pr = ring('w39448231');
    const t = ccw(MARRIOTT), c = [1155, 1444.4];
    const yb = seat(pr || t);
    if (pr) { style(K.STONE, '#C9C5BC', 0.9); box(pr, yb, Y(12.8)); poly(pr, Y(12.8), yb, 'marriott-podium'); }
    // the lowest floors flare outward to the podium
    let prevR = scaleR(t, 1.13, c), prevY = Y(12.8);
    style(K.STONE, '#E6E4DE', 0.93);
    for (const [s, h] of [[1.07, 26], [1.03, 39], [1.0, 52], [1.0, 166]]) {
      const n = scaleR(t, s, c);
      loft(prevR, prevY, n, Y(h));
      prevR = n; prevY = Y(h);
    }
    style(K.PLAIN, '#ECEAE4'); walls(t, Y(166), Y(168.9));
    style(K.ROOF, '#8F8E88'); cap(t, Y(168.6));
    style(K.PLAIN, '#55595E'); box(rect(1140, 1148, 1425, 1464), Y(168.6), Y(172)); box(rect(1162, 1170, 1425, 1464), Y(168.6), Y(172));
    poly(t, Y(168.9), Y(12.8), 'marriott-tower');
  }

  // ============================================================ Hyatt Regency + Polaris (104 m to the dome)
  {
    const pr = ring('w40808010'), slab = ccw(HYATT_SLAB), intl = ccw(HYATT_INTL);
    const yb = seat(pr || slab);
    if (pr) { style(K.STONE, '#C9C2B4', 0.12); box(pr, yb, Y(8)); poly(pr, Y(8), yb, 'hyatt-podium'); }
    const y8 = pr ? Y(8) : yb;   // the towers share the podium's walls, so they start on its roof
    style(K.BAND, '#D8D0C2', 0.21); walls(slab, y8, Y(90));
    style(K.ROOF, '#A9A69F'); cap(slab, Y(90));
    style(K.BAND, '#D3CBBD', 0.37); walls(intl, y8, Y(100));
    style(K.ROOF, '#A9A69F'); cap(intl, Y(100));
    const rad = circle(984.5, 1492.8, 10.3, 20);
    style(K.GLASS, '#2F3A45', 0.58); walls(rad, yb, Y(98));
    style(K.ROOF, '#7C7B76'); cap(rad, Y(98));
    // Polaris: stem, white saucer with a lit window ring, blue dome
    const cx = 973.5, cz = 1455.6, C = (r) => circle(cx, cz, r, 24);
    style(K.PLAIN, '#ECECE8'); walls(C(5.5), Y(90), Y(94));
    loft(C(5.5), Y(94), C(14), Y(97));
    style(K.WARM, '#3A4350', 0.31); walls(C(14), Y(97), Y(98.6));
    style(K.PLAIN, '#ECECE8'); loft(C(14), Y(98.6), C(9.2), Y(99.6));
    style(K.LIT, '#3D6FA8', 1.6);
    let py = Y(99.6), pr2 = 8.5;
    loft(C(9.2), py, C(pr2), py);
    for (const [r2, h] of [[7.8, 101.6], [6.0, 103.1], [3.3, 104.2], [0, 104.6]]) {
      if (r2) loft(C(pr2), py, C(r2), Y(h)); else pyramid(C(pr2), py, Y(h));
      pr2 = r2; py = Y(h);
    }
    poly(slab, Y(90), yb, 'hyatt-slab'); poly(intl, Y(100), yb, 'hyatt-intl'); poly(rad, Y(98), yb, 'hyatt-radius');
  }

  // ============================================================ the dark towers: State of Georgia, Equitable, 101 Marietta
  {
    const o = k.ring('w345615605'), g = o && scaleR(o, 1.01);   // 0.2 m clear of the neighbour it shares a wall line with
    if (g && k.blocks('skyline_downtown', 'w345615605', [[g, null, 169.5, K.GLASS, '#2B2F31']])) { style(K.PLAIN, '#C9CCCC'); k.ribs(g, 3, 0.45, Y(6), Y(169.5)); }
    const r = k.ring('w1389861153');
    if (r) k.blocks('skyline_downtown', 'w1389861153', [[r, null, 131, K.BAND, '#26292B'], [scaleR(r, 1.04), 131, 138.1, K.PLAIN, '#17191A']]);
    const m = k.ring('w262879645');
    if (m && k.blocks('skyline_downtown', 'w262879645', [[m, null, 140, K.GLASS, '#2A3A42']])) {
      // two light tubes drawing a large V on the top of the broad north-east face
      const a = [470.8, 1931.0], b = [510.8, 1976.6], p = (t, y) => [a[0] + (b[0] - a[0]) * t + 0.3, Y(y), a[1] + (b[1] - a[1]) * t - 0.25];
      style(K.LIT, '#E8EEF0', 1.2); beam(p(0.3, 139.5), p(0.64, 118), 0.5); beam(p(0.64, 118), p(0.98, 139.5), 0.5);
    }
  }

  // ============================================================ SkyView Atlanta (61 m wheel, plane along 42 deg)
  {
    const cx = 507, cz = 1750, b = 42 * Math.PI / 180, dx = Math.sin(b), dz = -Math.cos(b), nx = -dz, nz = dx;
    seat(rect(cx - 8, cx + 8, cz - 8, cz + 8));
    const HUB = Y(33.5), R = 27.5, M = 36;
    const at = (a, rr, o) => [cx + dx * rr * Math.sin(a) + nx * o, HUB + rr * Math.cos(a), cz + dz * rr * Math.sin(a) + nz * o];
    style(K.LED, '#ECEEEF');
    for (let i = 0; i < M; i++) {
      const a0 = (i / M) * Math.PI * 2, a1 = ((i + 1) / M) * Math.PI * 2, u = i * 4.8;
      beam(at(a0, R, 1.1), at(a1, R, 1.1), 0.7, u); beam(at(a0, R, -1.1), at(a1, R, -1.1), 0.7, u);
      beam(at(a0, 1.5, i % 2 ? 0.9 : -0.9), at(a0, R, i % 2 ? 1.1 : -1.1), 0.25, u);
    }
    style(K.PLAIN, '#E6E8E9');
    beam([cx - nx * 2.6, HUB, cz - nz * 2.6], [cx + nx * 2.6, HUB, cz + nz * 2.6], 3.2);
    for (const s of [1, -1]) for (const t of [1, -1]) {
      beam([cx + nx * s * 2.2, HUB, cz + nz * s * 2.2], [cx + dx * t * 13 + nx * s * 7, Y(-1), cz + dz * t * 13 + nz * s * 7], 1.2);
    }
    style(K.GLASS, '#C9D6DD', 0.9);
    for (let i = 0; i < 42; i++) {
      const p = at((i / 42) * Math.PI * 2, R + 1.4, 0);
      beam([p[0], p[1] - 1.9, p[2]], [p[0], p[1] + 0.7, p[2]], 2.2);
    }
    ctx.collide.addBox(cx, cz, 6, 4, b, { top: Y(4), bottom: Y(-2), id: 'skyline_downtown:skyview-base' });
    treeless(circle(cx, cz, 16, 12));
    style(K.PLAIN, '#D9DCDE'); box(ccw([cx - dx * 6 - nx * 4, cz - dz * 6 - nz * 4, cx + dx * 6 - nx * 4, cz + dz * 6 - nz * 4, cx + dx * 6 + nx * 4, cz + dz * 6 + nz * 4, cx - dx * 6 + nx * 4, cz - dz * 6 + nz * 4]), Y(-2), Y(4));
  }

  const mesh = k.mesh('skyline_downtown');
  ctx.castShadow(mesh);
  const group = new THREE.Group();
  group.add(mesh);

  // ------------------------------------------------------------------ TRUIST sign (cut-out canvas, lit at night)
  if (SP.length) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 112px Helvetica, Arial, sans-serif';
    g.fillText('TRUIST', 256, 68, 500);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
    sg.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
    sg.setAttribute('aT', new THREE.Float32BufferAttribute(ST, 2));
    sg.setAttribute('normal', new THREE.Float32BufferAttribute(SP.map((_, i) => (i % 3 === 2 ? -1 : 0)), 3));
    sg.setIndex(SI);
    sg.computeBoundingSphere();
    const signs = new THREE.Mesh(sg, look.litMaterial({
      vertexColors: true,
      vertexPars: 'attribute vec2 aT; varying vec2 vT;',
      vertexMain: 'vT = aT;',
      fragmentPars: 'uniform sampler2D uSign; varying vec2 vT;',
      fragmentMain: /* glsl */ `
float a = texture(uSign, vT).r;
if (a < 0.45) discard;
emissive += vColor * 1.1 * uNight;`,
      uniforms: { uSign: { value: tex } },
      side: THREE.DoubleSide,
    }));
    signs.name = 'skyline_downtown:signs';
    signs.matrixAutoUpdate = false;
    group.add(signs);
  }
  return group;
}
