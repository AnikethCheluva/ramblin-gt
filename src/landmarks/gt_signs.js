// GT signs: our own chunky block "G" and "T" (not the trademark) where the real lit GT marks are:
// the gold sculpture on the Fanning Center forecourt, the white letters on the Fanning east wall, George Tower's south
// and north crowns, CODA's drum. One merged mesh, one material; faces glow at night.
// Plus the campus sign system from _signs.js (gateway pylons, building ID monuments): a second mesh with text.
import { campusSigns } from './_signs.js';

export const meta = {
  key: 'gt_signs',
  name: 'GT signs',
  osmIds: [],
  minor: true,   // signs on many buildings: no landmark stop of their own
  anchor: [806, -276],
  facts: [
    'Lit GT marks crown George Tower, CODA and the Fanning Center',
    'They glow gold-white over Midtown after dark',
  ],
  showName: false,
};

// Letter strokes on a unit grid (stroke 1, cap height 5), x to the right as seen from the front.
const GW = 3.8, GAP = 0.5, TOTAL = GW * 2 + GAP;
const G = [[0, GW, 4, 5], [0, 1, 0, 5], [0, GW, 0, 1], [GW - 1, GW, 0, 3], [1.9, GW, 2, 3]];
const T = [[0, GW, 4, 5], [GW / 2 - 0.5, GW / 2 + 0.5, 0, 4]];
const RECTS = [...G, ...T.map(([a, b, c, d]) => [a + GW + GAP, b + GW + GAP, c, d])];

export async function build(ctx) {
  const { THREE, look } = ctx;
  const P = [], N = [], C = [], A = [];
  const cream = look.linV('#F4F1E6'), white = look.linV('#F7F3E8'), gold = look.linV('#B3A369');
  const navy = look.linV('#003057'), plinthC = look.linV('#A4925A'), goldCream = look.linV('#F2E2B0');

  // box in sign space (x right, y up, z out of the face); xf maps a point / normal to world
  let xf, seg = 1e9;   // seg: max piece length along x (bent signs split faces so they follow the curve)
  const quad = (a, b, c, d, n, col, g) => {
    for (const p of [a, b, c, a, c, d]) {
      const [w, wn] = xf(p, n);
      P.push(...w); N.push(...wn); C.push(col.x, col.y, col.z); A.push(g);
    }
  };
  const box = (X0, X1, y0, y1, z0, z1, front, side, gF, gS) => {
    const k = Math.max(1, Math.ceil((X1 - X0) / seg - 1e-6));
    for (let i = 0; i < k; i++) {
      const x0 = X0 + ((X1 - X0) * i) / k, x1 = X0 + ((X1 - X0) * (i + 1)) / k;
      quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], front, gF);
      quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], side, 0);
      quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], side, gS);
      quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], side, 0);
    }
    quad([X1, y0, z1], [X1, y0, z0], [X1, y1, z0], [X1, y1, z1], [1, 0, 0], side, gS);
    quad([X0, y0, z0], [X0, y0, z1], [X0, y1, z1], [X0, y1, z0], [-1, 0, 0], side, gS);
  };
  // the letters centred on the origin: face layer, gold rim (e1) and optional outline (e2) behind it; gF = face glow (lower keeps a tinted face from clipping to white)
  // sx widens the letters (the real marks are wider than our block letters)
  const letters = (H, d, face, e1, e2, outline, gF = 1, sx = 1) => {
    const s = H / 5, X = (x) => (x - TOTAL / 2) * s * sx, Y = (y) => (y - 2.5) * s;
    for (const [a, b, c, e] of RECTS) {
      box(X(a), X(b), Y(c), Y(e), 0.02, 0.02 + d, face, gold, gF, 0.15);
      // each layer's face 12 cm behind the one in front (closer layers z-fight from the street)
      box(X(a) - e1, X(b) + e1, Y(c) - e1, Y(e) + e1, 0.015, d - 0.1, gold, gold, 0.18, 0.1);
      if (e2) box(X(a) - e1 - e2, X(b) + e1 + e2, Y(c) - e1 - e2, Y(e) + e1 + e2, 0.01, d - 0.22, outline, outline, 0, 0);
    }
    return TOTAL * s * sx;
  };
  // flat placement: c = centre of the mounting plane, h = compass heading the face looks toward
  const flat = (c, h) => {
    const t = Math.PI - h, cs = Math.cos(t), sn = Math.sin(t);
    const r = ([x, y, z]) => [x * cs + z * sn, y, -x * sn + z * cs];
    return (p, n) => { const w = r(p); return [[w[0] + c[0], w[1] + c[1], w[2] + c[2]], r(n)]; };
  };

  // ---- George Tower crowns on the north and south glass faces: letters 5.8 m tall (x 802.8-812.2, y 87.0-92.8), the
  // top about 3 m under the parapet (y 96.0), starting about 1.2 m in from the west corner (x 801.6). Cream letters with
  // gold returns; the faces glow brighter than the lit windows around them.
  for (const [z, h] of [[-276.21, Math.PI], [-297.79, 0]]) {
    xf = flat([807.5, 89.9, z], h);
    letters(5.8, 0.35, cream, 0.1, 0, null, 1.5);
  }

  // ---- CODA drum, west face: letters bent around the drum (DCx 882.1, DCz -89.9, R 7.2), 0.45 m off the glass
  {
    const DCx = 882.1, DCz = -89.9, R0 = 7.2 + 0.45;
    xf = ([x, y, z], [nx, ny, nz]) => {
      const f = x / R0, r = R0 + z, cs = Math.cos(f), sn = Math.sin(f);
      return [[DCx - r * cs, y + 124.0, DCz + r * sn], [nx * sn - nz * cs, ny, nx * cs + nz * sn]];
    };
    seg = 0.4;
    letters(4.5, 0.3, white, 0.12, 0.1, navy);
    seg = 1e9;
  }

  // ---- Fanning Center forecourt: free-standing gold-rimmed gold-cream letters (real one glows warm) on a gold plinth, facing NNE
  {
    const cx = 481, cz = 91, h = (30 * Math.PI) / 180, y0 = ctx.heightAt(cx, cz);
    xf = flat([cx, y0 + 0.9 + 1.2, cz], h);
    // letters 2.4 m tall and 4.5 m wide; the plinth runs under the G and the T's stem (the real letters overlap, so
    // their plinth is only 2.6 m wide; ours stop the T from floating), and the T's bar overhangs it
    const W = letters(2.4, 0.5, goldCream, 0.1, 0, null, 0.22, 1.16);
    const stemR = (GW + GAP + GW / 2 + 0.5 - TOTAL / 2) * 0.48 * 1.16;
    box(-W / 2 - 0.15, stemR + 0.15, -1.2 - 0.9 - 0.3, -1.2, -0.05, 0.6, plinthC, plinthC, 0, 0);
    const t = Math.PI - h;
    ctx.collide.addBox(cx + 0.27 * Math.sin(t), cz + 0.27 * Math.cos(t), W / 2 + 0.2, 0.4, t, { top: y0 + 3.4, bottom: y0 - 0.5, id: 'gt_signs:fanning' });
    const cs = Math.cos(t), sn = Math.sin(t), ring = new Float32Array(8);
    [[-W / 2 - 1, -1], [W / 2 + 1, -1], [W / 2 + 1, 1.6], [-W / 2 - 1, 1.6]].forEach(([lx, lz], i) => {
      ring[i * 2] = cx + lx * cs + lz * sn; ring[i * 2 + 1] = cz - lx * sn + lz * cs;
    });
    ctx.treeless.push(ring);
  }

  // ---- Fanning Center east wall: white letters 1.6 m tall (2.6 m wide) on the brick parapet bay over the south end of
  // the main block (bobby_dodd.js builds the bay: x 483.6-484.4, z 154-165, y 16.8-20.2), facing Techwood
  xf = flat([484.41, 18.4, 159.5], Math.PI / 2);
  letters(1.6, 0.15, white, 0.04, 0, null);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aG', new THREE.Float32BufferAttribute(A, 1));
  geo.computeBoundingSphere();
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute float aG; varying float vG;',
    vertexMain: 'vG = aG;',
    fragmentPars: 'varying float vG;',
    // lit faces: warm white, brighter than the windows and CODA's drum glow; gold rims glow softer
    fragmentMain: `
      albedo = vColor * (0.96 + 0.08 * vnoise(vWorld.xz * 0.7 + vWorld.y));
      emissive += mix(vColor, vec3(1.0, 0.9, 0.7), 0.6) * vG * 1.7 * uNight;`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'gt_signs';
  const group = new THREE.Group();
  group.add(mesh, campusSigns(ctx));
  ctx.castShadow(group);
  return group;
}
