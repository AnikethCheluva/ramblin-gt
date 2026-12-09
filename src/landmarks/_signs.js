// Campus sign system, after GT Facilities' exterior sign standards (2018 set, Dec 2024 draft): the gateway pylons
// (type XM) at the campus entries and the primary building ID monuments (type XI). Not a landmark: gt_signs.js adds
// it. Text only, in a generic sans; no seal, logo or wordmark. One mesh, one material, one canvas atlas.

const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const NAVY = '#003057', BODY = '#CDD0D1', ALU = '#B9BCBE', CONC = '#B9B4A8', MULCH = '#5B4634', SHRUB = '#3E5A2C', LED = '#EAAA00';
// campus map areas: the colour of the building-number disc
const ZONE = { SW: '#307FE2', C: '#C5E86C', NE: '#9063CD', TS: '#6CACE4', NW: '#FF8F61' };

// Building ID monuments: [x, z, heading the front looks toward (deg), name lines, street address, building number
// (null: not known), campus area (inferred from the location), ground y (omit: terrain)]. Double-sided, set at right
// angles to the street or walk they serve. Numbers and addresses from OSM (gatech:BLDG_NUM, addr:*) and research/.
const XI = [
  [104.0, 260.4, 90, ['Montgomery Knight', 'Building'], '270 Ferst Drive', 101, 'C'],          // Ferst Dr planting strip
  [92.94, 84.93, 0, ['Skiles Classroom', 'Building'], '686 Cherry Street', 2, 'C', 7.1],        // the plaza by the planter
  [-822, -586, 0, ['Bud and Val Peterson', 'Residence Hall'], '920 Curran Street', 225, 'NW'], // lawn by Curran St
  [-355.5, -29.5, 0, ['Exhibition Hall'], '460 Fourth Street', null, 'SW'],                     // entry plaza
  [181.6, 126.6, 0, ['D. M. Smith', 'Building'], '685 Cherry Street', 24, 'C'],                 // south-west corner
  [58.0, 66.0, 90, ['Clough Undergraduate', 'Learning Commons'], '266 Fourth Street', 166, 'C'], // south plaza walk
  [-72.0, 74.0, 90, ['John Lewis', 'Student Center'], '350 Ferst Drive', 104, 'C'],             // east plaza
  [163.0, 74.0, 0, ['Price Gilbert', 'Memorial Library'], '704 Cherry Street', 77, 'C'],        // Cherry St plaza
  [169.0, -274.0, 150, ['Klaus Advanced', 'Computing Building'], '266 Ferst Drive', 153, 'NE'], // Ferst Dr, east stair
];
// Gateway pylons: [x, z, heading the faces look toward (deg)], on the campus side of each entry corner, in a planting
// bed with a concrete edge.
const XM = [
  [121, 351, 215],     // North Ave at Tech Pkwy, the lawn west of Guggenheim
  [600.5, 355.4, 140],     // North Ave at Williams St
  [412, -741, 0],      // 10th St at McCamish
  [-915, -742, 315],   // Northside Dr at 10th St, south-east corner
];

// XI: 1.575 m overall: a 0.24 m aluminium base, a 1/2" reveal, then the 0.91 x 0.235 x 1.335 m body, on a concrete mowing
// pad. XM: centre 1.22 x 0.42 x 10.7 m, flanks 0.47 and 0.52 m wide, 0.81 m gaps.
const AW = 2048, AH = 1024, PXM = 316;      // atlas size; monument face pixels per metre
const FW = 288, FH = Math.round(1.335 * PXM), SW = 74, STRIDE = 370, ROWS = [0, 512], PYL = [1920, 0, 2048, 1024];

function atlas(THREE) {
  const cv = document.createElement('canvas');
  cv.width = AW; cv.height = AH;
  const g = cv.getContext('2d');
  const font = (w, m) => `${w} ${Math.round(m * PXM)}px ${FONT}`;
  const cells = XI.map(([, , , lines, addr, num, zone], i) => {
    const ox = (i % 5) * STRIDE, oy = ROWS[Math.floor(i / 5)], M = (m) => m * PXM;
    // face: grey body, plain "Georgia Tech" at the top, the white name panel, the scan line
    g.fillStyle = BODY; g.fillRect(ox, oy, FW + SW + 8, FH);
    g.fillStyle = NAVY; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = font(700, 0.075); g.fillText('Georgia Tech', ox + M(0.07), oy + M(0.17), M(0.6));
    g.fillStyle = '#FFFFFF'; g.fillRect(ox + M(0.01), oy + M(0.24), M(0.89), M(0.66));
    g.fillStyle = NAVY; g.font = font(700, 0.088);   // 2 1/2" caps on a 0.108 m pitch
    lines.forEach((s, j) => g.fillText(s, ox + M(0.05), oy + M(0.37 + j * 0.108), M(0.8)));
    g.font = font(600, 0.052); g.fillText(addr, ox + M(0.05), oy + M(0.85), M(0.8));
    g.font = font(700, 0.045); g.fillText('Scan for Info', ox + M(0.36), oy + M(1.03), M(0.36));
    g.fillStyle = '#2A2D30'; g.fillRect(ox + M(0.75), oy + M(0.94), M(0.11), M(0.11));
    g.fillStyle = BODY;
    for (const [a, b] of [[0.76, 0.95], [0.82, 0.95], [0.76, 1.01]]) g.fillRect(ox + M(a) + 2, oy + M(b) + 2, M(0.03), M(0.03));
    // edge: the building-number disc in the campus-area colour
    const sx = ox + FW + 8;
    g.fillStyle = ZONE[zone]; g.beginPath(); g.arc(sx + SW / 2, oy + M(0.34), M(0.075), 0, Math.PI * 2); g.fill();
    if (num != null) {
      g.fillStyle = zone === 'C' ? NAVY : '#FFFFFF'; g.font = font(700, 0.06); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(num), sx + SW / 2, oy + M(0.345), M(0.12));
    }
    return { face: [ox, oy, ox + FW, oy + FH], edge: [sx, oy, sx + SW, oy + FH] };
  });
  // pylon face (1.22 x 10.7 m): brushed aluminium, "Georgia Tech" reading bottom to top, the system line at the base
  // The face runs from 1 m below grade to the top (11.7 m); Yg(m) is the canvas row m metres above grade. Lettering from
  // 7.4 to 10.3 m, as in the standard; the 6.4-7.4 m band, where the logo goes on the real one, stays blank.
  const [px0, , px1] = PYL, ky = AH / 11.7, Yg = (m) => AH - (m + 1) * ky;
  g.fillStyle = ALU; g.fillRect(px0, 0, px1 - px0, AH);
  g.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = px0 + 3; x < px1; x += 7) g.fillRect(x, 0, 1, AH);
  g.fillStyle = NAVY; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.save(); g.translate(px0 + 84, Yg(7.4)); g.rotate(-Math.PI / 2);
  g.font = `700 46px ${FONT}`; g.fillText('Georgia Tech', 0, 0, 2.9 * ky); g.restore();
  g.textAlign = 'center'; g.font = `700 13px ${FONT}`;
  ['A Unit of the', 'University System', 'of Georgia'].forEach((s, j) => g.fillText(s, (px0 + px1) / 2, Yg(0.82 - j * 0.17), 118));
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  const uv = ([a, b, c, d]) => [a / AW, 1 - d / AH, c / AW, 1 - b / AH];
  return { tex, cells: cells.map((c) => ({ face: uv(c.face), edge: uv(c.edge) })), pylon: uv(PYL) };
}

export function campusSigns(ctx) {
  const { THREE, look } = ctx;
  const L = look.linV, cBody = L(BODY), cAlu = L(ALU), cConc = L(CONC), cMulch = L(MULCH), cShrub = L(SHRUB), cLed = L(LED);
  const A = atlas(THREE);
  const P = [], N = [], C = [], T = [];
  // current placement: origin (ox, oz), sign frame turned so its front (+z) looks along the heading
  let ox = 0, oz = 0, cs = 1, sn = 0, th = 0;
  const place = (x, z, hDeg) => { th = Math.PI - (hDeg * Math.PI) / 180; ox = x; oz = z; cs = Math.cos(th); sn = Math.sin(th); };
  const W = (lx, lz) => [ox + lx * cs + lz * sn, oz - lx * sn + lz * cs];
  const quad = (q, n, [col, k, uv]) => {
    const wn = [n[0] * cs + n[2] * sn, n[1], -n[0] * sn + n[2] * cs];
    const st = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : null;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, y, z] = q[i], [wx, wz] = W(x, z);
      P.push(wx, y, wz); N.push(...wn); C.push(col.x, col.y, col.z); T.push(st ? st[i][0] : 0, st ? st[i][1] : 0, k);
    }
  };
  // box in the sign frame (no bottom face); f: { all, front, back, side, top } = [colour, kind, uv]
  // kinds: 0 plain, 1 atlas, 2 LED stripe (glows at night), 3 atlas with lit letters (dark ink glows at night)
  const box = (x0, x1, y0, y1, z0, z1, f) => {
    const F = (key) => f[key] || f.all;
    quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], F('front'));
    quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], F('back'));
    quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], F('side'));
    quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], F('side'));
    quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], F('top'));
  };
  // ground range under a footprint, and its ring for the treeless list
  const span = (hw, hd) => {
    let lo = Infinity, hi = -Infinity;
    for (const [a, b] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [0, 0]]) {
      const [x, z] = W(a, b), t = ctx.heightAt(x, z), h = Math.max(t, ctx.collide.groundAt(x, z, t, 0.5));   // paving over the terrain
      lo = Math.min(lo, t); hi = Math.max(hi, h);
    }
    return [lo, hi];
  };
  const ring = (hw, hd) => Float32Array.from([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].flatMap(([a, b]) => W(a, b)));

  // ---- building ID monuments
  XI.forEach(([x, z, h, , , , , y], i) => {
    place(x, z, h);
    const [lo, hi] = y != null ? [y, y] : span(0.51, 0.17), g = hi + 0.24;
    box(-0.5, 0.5, lo - 0.1, hi + 0.04, -0.165, 0.165, { all: [cConc, 0] });                 // mowing pad
    box(-0.455, 0.455, lo - 0.35, g - 0.013, -0.1175, 0.1175, { all: [cBody, 0] });          // base section
    box(-0.44, 0.44, g - 0.02, g, -0.1025, 0.1025, { all: [cAlu, 0] });                     // reveal
    const face = [cBody, 1, A.cells[i].face];
    box(-0.455, 0.455, g, g + 1.335, -0.1175, 0.1175, { front: face, back: face, side: [cBody, 1, A.cells[i].edge], all: [cBody, 0] });
    ctx.collide.addBox(x, z, 0.5, 0.165, th, { top: g + 1.335, bottom: lo - 0.35, id: `gt_signs:xi${i}` });
    ctx.treeless.push(ring(1.2, 0.8));
  });

  // ---- gateway pylons in a mulch bed (concrete edge) with a low shrub row in front
  // The bed follows the slope: each corner sits 0.1 m above its own ground, so it stays at grade on a hill.
  const gy = (lx, lz) => { const [x, z] = W(lx, lz), t = ctx.heightAt(x, z); return Math.max(t, ctx.collide.groundAt(x, z, t, 0.5)); };
  XM.forEach(([x, z, h], i) => {
    place(x, z, h);
    const BX = 3.4, BZ = 1.4, cn = [[-BX, BZ], [BX, BZ], [BX, -BZ], [-BX, -BZ]], cy = cn.map(([a, b]) => gy(a, b) + 0.1);
    const bed = (lx, lz) => { const u = (lx + BX) / (2 * BX), v = (lz + BZ) / (2 * BZ);   // bilinear over the corners
      return (cy[3] * (1 - u) + cy[2] * u) * (1 - v) + (cy[0] * (1 - u) + cy[1] * u) * v; };
    let lift = 0;   // a hump inside the bed: raise the whole bed until the ground stays under the mulch
    for (let a = -1; a <= 1; a += 0.25) for (let b = -1; b <= 1; b += 0.5) lift = Math.max(lift, gy(a * BX, b * BZ) + 0.05 - bed(a * BX, b * BZ));
    for (let k = 0; k < 4; k++) cy[k] += lift;
    quad(cn.map(([a, b], k) => [a, cy[k], b]), [0, 1, 0], [cMulch, 0]);
    for (let k = 0; k < 4; k++) {   // concrete edge, down to 0.3 m under each corner's top
      const [a, b] = cn[k], [c, d] = cn[(k + 1) % 4], ya = cy[k], yc = cy[(k + 1) % 4];
      quad([[a, ya - 0.3, b], [c, yc - 0.3, d], [c, yc, d], [a, ya, b]], [Math.sign(a + c) * (a === c), 0, Math.sign(b + d) * (b === d)], [cConc, 0]);
    }
    const g = bed(0, 0);
    for (let j = 0; j < 4; j++) {
      const sx = -2.44 + j * 1.62, sy = bed(sx, 1.02);
      box(sx - 0.76, sx + 0.76, sy - 0.3, sy + 0.32 + 0.08 * ((j * 5) % 3), 0.75, 1.3, { all: [cShrub, 0] });
    }
    const pf = [cAlu, 3, A.pylon];
    box(-0.61, 0.61, g - 1, g + 10.7, -0.21, 0.21, { front: pf, back: pf, all: [cAlu, 0] });
    ctx.collide.addBox(x, z, 0.61, 0.21, th, { top: g + 10.7, bottom: g - 1, id: `gt_signs:xm${i}` });
    for (const [x0, x1, top] of [[-1.89, -1.42, 8.3], [1.42, 1.945, 9.1]]) {
      box(x0, x1, g - 1, g + top, -0.16, 0.16, { all: [cAlu, 0] });
      const m = (x0 + x1) / 2;
      for (const s of [1, -1]) box(m - 0.025, m + 0.025, g + 0.4, g + top - 0.35, s > 0 ? 0.16 : -0.185, s > 0 ? 0.185 : -0.16, { all: [cLed, 2] });
      const [cx, cz] = W(m, 0);
      ctx.collide.addBox(cx, cz, (x1 - x0) / 2, 0.16, th, { top: g + top, bottom: g - 1, id: `gt_signs:xm${i}f${x0 < 0 ? 'l' : 'r'}` });
    }
    ctx.treeless.push(ring(4.2, 2.2));
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3));
  geo.computeBoundingSphere();
  const mat = look.litMaterial({
    vertexColors: true,
    uniforms: { uAtlas: { value: A.tex } },
    vertexPars: 'attribute vec3 aT; varying vec3 vT;',
    vertexMain: 'vT = aT;',
    fragmentPars: 'uniform sampler2D uAtlas; varying vec3 vT;',
    fragmentMain: /* glsl */ `
float k = vT.z;
if (k > 0.5 && abs(k - 2.0) > 0.5) {
  vec3 tx = texture(uAtlas, vT.xy).rgb;
  albedo = pow(tx, vec3(2.2));
  if (k > 2.5) emissive += vec3(1.0, 0.97, 0.9) * (1.0 - smoothstep(0.2, 0.45, tx.r)) * 1.2 * uNight;
} else {
  albedo = vColor * (0.95 + 0.08 * vnoise(vWorld.xz * 3.0 + vWorld.y * 2.0));
  if (k > 1.5) emissive += vColor * (0.08 + 1.5 * uNight);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'gt_signs:campus';
  return mesh;
}
