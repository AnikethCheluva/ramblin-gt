// Mac Nease Baseball Park at Russ Chandler Stadium (Georgia Tech baseball), as of December 2026.
// Sources: Esri World Imagery z19 (measured in game metres), OSM (stadium relation 3156682, pitch w43335356, stadium
// area w1353552290), Wikimedia Commons photos (RussChandler2023, ChampionsHall2023, Russ_Chandler_vs_OSU, the 2000s
// aerial), Stadium Journey photos, ramblinwreck.com facility pages and Ballpark Digest (2018 videoboard).
// What is here:
// - the field, level with the terrain: natural grass in 15 ft checker mowing, clay skin, home circle, base paths,
//   the mound (a low dome), bases, plate, chalk lines, batter's boxes, a 5 m warning track all round, the home
//   bullpen in left-field foul ground. Home plate (217.9, -303.7), centre field due 54.8 deg, foul lines 9.8 / 99.8 deg
//   (LF pole 98 m = 322 ft, RF pole 103 m = 337 ft, deepest centre about 117 m), all measured from the aerial;
// - the walls: low red brick around foul ground with dugouts cut in (Georgia Tech on the third-base side, visitors on
//   the first-base side), the 8 ft slate-navy padded outfield wall with distance numbers, yellow foul poles;
//   Two ways in and out on foot: the steps by the home dugout (from the stands) and the field gate in right field;
// - the stands: the green chairback bowl from the third-base side round behind home, the main grandstand behind it
//   (brick, glass press level, charcoal standing-seam hip roof over the back rows on steel columns), the uncovered
//   aluminium bleachers on the first-base side over the visitors' dugout with the black GEORGIA TECH fascia;
// - Champions Hall (2021): two flat-roofed blocks behind the third-base stands, brick below, glass above, with the
//   taller brick tower (glazed top storey, thin overhanging roof) on the south block straight behind the main gate,
//   and the black GEORGIA TECH BASEBALL band on the north wing;
// - the black backstop netting on masts, chain-link on the side walls, six-by-four light racks on seven galvanised
//   poles (six of 27 m, one of 16 m; lit at night, the field glows under them), the 2018 videoboard in left-centre (plain
//   text only), the grey-green batter's eye (nine panels, 9.7 m high, straight behind the centre-field wall), the main gate on Cherry Street (a slim black beam with gold lettering, one granite pillar
//   and one steel column, iron fence) with a paved forecourt to the sidewalk path and a level terrace from the gate to
//   the top of the third-base stands, pop-up tents at the right-field corner entrance off Ferst Drive with a field gate
//   opposite, and the Leyland cypress screen along Fowler Street (modelled here as pointed cones on a grass strip);
// - the John and Mary Brock practice facility beyond left field (OSM w42877900): grey corrugated walls on a brick base
//   under a barrel-vault roof, the backdrop of every view from the stands.
// One opaque mesh (surface kinds painted in the shader), one see-through mesh (nets, chain-link, iron fence) and one
// additive mesh (night glow round the lamp racks). No logos: lettering is plain text.
import { earcut } from './crc.js';

export const meta = {
  key: 'russ_chandler',
  name: 'Mac Nease Baseball Park at Russ Chandler Stadium',
  osmIds: ['r3156682', 'r3156682_1', 'r3156682_2', 'w43332683', 'w43332684', 'w43332685', 'w42877900'],
  anchor: [262, -345],
  facts: [
    'Home of Georgia Tech baseball; the field was named Mac Nease Baseball Park in February 2021',
    'Phase II (2020-21) added Champions Hall and the Mark Teixeira Skyline Terrace',
    'The Daktronics videoboard in left-centre went up in 2018',
    'Seats 3,718: about 1,100 green chairbacks behind home and about 2,600 bench seats',
  ],
};

// ------------------------------------------------------------------ site frame (game metres, +x east, +z south)
const D2R = Math.PI / 180;
const dirB = (deg) => [Math.sin(deg * D2R), -Math.cos(deg * D2R)];
const H = [217.9, -303.7];                 // back point of home plate
const LFD = dirB(9.8), RFD = dirB(99.8);   // left- and right-field foul lines
const CFD = [(LFD[0] + RFD[0]) / Math.SQRT2, (LFD[1] + RFD[1]) / Math.SQRT2];
const FL = -9.05;                          // field level (the DEM floor of the bowl is -9.0 .. -9.3)
const fw = (a, b) => [H[0] + a * LFD[0] + b * RFD[0], H[1] + a * LFD[1] + b * RFD[1]];   // field (a along LF, b along RF)
// Inside faces of the walls round the field: backstop (P0-P1), the short angled wing (P1-P2), the third-base wall
// (P2-P3), the left-field wall (P3-P4), the centre-field diagonal (P4-P6), the right-field wall along Fowler (P6-P7)
// and the first-base wall along Ferst Drive (P7-P0).
const WALL = [[214.6, -285.9], [200.6, -306.6], [209.5, -318.0], [225.7, -400.3], [281.5, -400.3], [292.5, -396.4], [319.0, -363.0], [319.0, -286.2]];
// Paved forecourt in front of the main gate, from the end of the Cherry Street path (OSM w924973450) to the gate.
const GATE_PLAZA = [[169.0, -327.0], [172.0, -325.0], [177.3, -333.5], [177.3, -346.6], [174.0, -350.5]];
const LIGHTS = [[219.0, -378.0, 27], [264.5, -405.5, 27], [300.5, -395.5, 27], [320.0, -349.0, 27], [320.0, -312.5, 27], [285.0, -283.3, 27], [221.5, -285.0, 16]];   // x, z, height
const BOARD = [289.5, -402.0], SHOP = [[328.2, -383.4], [321.5, -377.1], [309.0, -390.8], [315.8, -397.0]];   // the videoboard, and the low building behind centre field (OSM w43332683)
// For the baseball game (src/modules/baseball*.js). build() adds `board` { x, y, z: the middle of the lit face, yaw: the way it looks, w, h } and
// `rows` of seats [x0, y of the floor, z0, x1, z1, dx, dz: the way they look].
export const PARK = { H, FL, WALL, board: null, rows: [] };

// Surface kinds painted by the shader.
const FIELD = 0, PLAIN = 1, BRICK = 2, TREAD = 3, RISER = 4, CHAIR = 5, PAD = 6, FACADE = 7, ROOF = 8, TEXT = 9,
  SCREEN = 10, LAMP = 11, SOFFIT = 12, CONC = 13, TRUSS = 14, PAVE = 15, GRASS = 16;
const UP = [0, 1, 0], DOWN = [0, -1, 0];

// ------------------------------------------------------------------ small 2D helpers
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, s) => [a[0] * s, a[1] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);
const mul3 = (c, s) => c.map((v) => v * s);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const FC = add(H, mul(CFD, 45));
// Unit normal of segment a->b pointing away from the field.
const outN = (a, b) => {
  const d = unit(sub(b, a)), m = lerp2(a, b, 0.5);
  const n = [d[1], -d[0]];
  return dot(n, sub(FC, m)) > 0 ? [-n[0], -n[1]] : n;
};
const ringArea = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
// Mitred offset of an open polyline whose segment normals are `nrm`.
const offsetOpen = (line, nrm, d) => line.map((p, i) => {
  if (i === 0) return add(p, mul(nrm[0], d));
  if (i === line.length - 1) return add(p, mul(nrm[nrm.length - 1], d));
  const a = nrm[i - 1], s = unit(add(a, nrm[i]));
  return add(p, mul(s, d / Math.max(0.3, dot(s, a))));
});
// Mitred offset of a closed ring; d > 0 grows it.
function offsetRing(ring, d) {
  const sg = Math.sign(ringArea(ring)), n = ring.length, nr = [];
  for (let i = 0; i < n; i++) { const u = unit(sub(ring[(i + 1) % n], ring[i])); nr.push([u[1] * sg, -u[0] * sg]); }
  return ring.map((p, i) => { const a = nr[(i + n - 1) % n], s = unit(add(a, nr[i])); return add(p, mul(s, d / Math.max(0.3, dot(s, a)))); });
}
// Sutherland-Hodgman: polygon clipped to a convex polygon.
function clipConvex(poly, conv) {
  const sg = Math.sign(ringArea(conv));
  let out = poly;
  for (let i = 0; i < conv.length && out.length; i++) {
    const a = conv[i], b = conv[(i + 1) % conv.length];
    const side = (p) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) * sg;
    const inp = out; out = [];
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], q = inp[(j + 1) % inp.length], sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
  }
  return out;
}

// ------------------------------------------------------------------ geometry builder (world coordinates)
// Non-indexed triangles with position, normal, colour and aK = [kind, s, t, q].
function builder() {
  const P = [], N = [], C = [], K = [];
  const push = (p, n, c, k) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); K.push(k[0], k[1], k[2], k[3]); };
  const B = {
    tri(p0, p1, p2, c, k0, k1, k2, hint) {
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = Math.hypot(n[0], n[1], n[2]);
      if (l < 1e-9) return;
      n = [n[0] / l, n[1] / l, n[2] / l];
      if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) {
        n = [-n[0], -n[1], -n[2]];
        push(p0, n, c, k0); push(p2, n, c, k2); push(p1, n, c, k1);
      } else { push(p0, n, c, k0); push(p1, n, c, k1); push(p2, n, c, k2); }
    },
    // Quad p[0..3]; st = per-corner [s, t]; q = 4th attribute.
    quad(p, c, kind, st, q, hint) {
      const k = (i) => [kind, st ? st[i][0] : 0, st ? st[i][1] : 0, q || 0];
      B.tri(p[0], p[1], p[2], c, k(0), k(1), k(2), hint);
      B.tri(p[0], p[2], p[3], c, k(0), k(2), k(3), hint);
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.computeBoundingSphere();
      return g;
    },
    get tris() { return P.length / 9; },
  };
  return B;
}

// ------------------------------------------------------------------ lettering and the videoboard picture
// One canvas: white text masks (read as .r) on top, the full-colour videoboard picture below.
const ATLAS = { cv: null, R: null, tex: null };
function makeAtlas() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1024;
  const g = cv.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 1024);
  const R = {};
  const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", Times, serif';
  const text = (key, str, font, y0, y1, x0 = 0, x1 = 1024, spacing = '0px') => {
    g.save();
    g.font = font;
    if ('letterSpacing' in g) g.letterSpacing = spacing;
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(str).width, sx = Math.min(1, (x1 - x0 - 12) / w), cx = (x0 + x1) / 2;
    g.translate(cx, (y0 + y1) / 2 + 2); g.scale(sx, 1); g.fillText(str, 0, 0);
    g.restore();
    R[key] = [cx - (w * sx) / 2 - 4, y0, cx + (w * sx) / 2 + 4, y1];
  };
  text('park', 'MAC NEASE BASEBALL PARK', `bold 60px ${SANS}`, 0, 80, 0, 1024, '3px');
  text('rcs', 'RUSS CHANDLER STADIUM', `bold 52px ${SANS}`, 80, 150, 0, 1024, '3px');
  text('gt', 'GEORGIA TECH', `bold 92px ${SERIF}`, 150, 260, 0, 1024, '6px');
  ['328', '391', '400', '353', '334'].forEach((n, i) => text(`n${n}`, n, `bold 64px ${SANS}`, 262, 340, i * 204, i * 204 + 204));
  text('ch', 'CHAMPIONS HALL', `bold 44px ${SANS}`, 340, 414, 0, 470, '3px');
  text('gtb', 'GEORGIA TECH BASEBALL', `bold 44px ${SANS}`, 340, 414, 470, 1024, '2px');

  // Videoboard (x 0..768, y 416..1024): a plain line score and count, white and gold on navy.
  const X0 = 0, Y0 = 416, W = 768, Hh = 608;
  g.fillStyle = '#0b1a33'; g.fillRect(X0, Y0, W, Hh);
  g.fillStyle = '#132a52'; g.fillRect(X0 + 14, Y0 + 14, W - 28, 110);
  g.fillStyle = '#f3f3ef'; g.font = `bold 58px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('GEORGIA TECH BASEBALL', X0 + W / 2, Y0 + 70);
  const cols = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'R', 'H', 'E'];
  const gx = (i) => X0 + 250 + i * 42 + (i > 8 ? 14 : 0);
  g.font = `bold 30px ${SANS}`; g.fillStyle = '#b3a369';
  cols.forEach((c, i) => g.fillText(c, gx(i), Y0 + 170));
  const rows = [['VISITORS', '0', '1', '0', '0', '2', '0', '0', '0', '0', '3', '7', '1'], ['GA TECH', '1', '0', '2', '0', '0', '1', '0', '1', '', '5', '9', '0']];
  rows.forEach((r, j) => {
    const y = Y0 + 225 + j * 58;
    g.fillStyle = '#1c3766'; g.fillRect(X0 + 20, y - 25, W - 40, 50);
    g.textAlign = 'left'; g.fillStyle = '#f3f3ef'; g.font = `bold 34px ${SANS}`; g.fillText(r[0], X0 + 34, y);
    g.textAlign = 'center';
    for (let i = 1; i < r.length; i++) { g.fillStyle = i > 9 ? '#eaaa00' : '#f3f3ef'; g.fillText(r[i], gx(i - 1), y); }
  });
  g.fillStyle = '#132a52'; g.fillRect(X0 + 14, Y0 + 340, W - 28, 250);
  g.textAlign = 'left'; g.font = `bold 40px ${SANS}`;
  [['BALL', 2], ['STRIKE', 1], ['OUT', 1]].forEach(([t, n], i) => {
    const y = Y0 + 395 + i * 64;
    g.fillStyle = '#f3f3ef'; g.fillText(t, X0 + 40, y);
    for (let k = 0; k < (t === 'BALL' ? 3 : 2); k++) {
      g.beginPath(); g.arc(X0 + 245 + k * 46, y, 16, 0, Math.PI * 2);
      g.fillStyle = k < n ? '#eaaa00' : '#2b3f66'; g.fill();
    }
  });
  g.fillStyle = '#f3f3ef'; g.font = `bold 44px ${SANS}`; g.textAlign = 'center';
  g.fillText('AT BAT  #12', X0 + 560, Y0 + 420);
  g.font = `32px ${SANS}`; g.fillStyle = '#b3a369';
  g.fillText('PITCH  91 MPH', X0 + 560, Y0 + 490);
  R.screen = [X0, Y0, X0 + W, Y0 + Hh];
  ATLAS.cv = cv; ATLAS.R = R;
}
const uvOf = (r) => [r[0] / 1024, 1 - r[3] / 1024, r[2] / 1024, 1 - r[1] / 1024];   // u0, v0 (bottom), u1, v1 (top)

let haloMesh = null;

export async function build(ctx) {
  const { THREE } = ctx;
  const hAt = (x, z) => ctx.heightAt(x, z);
  const hP = (p) => hAt(p[0], p[1]);
  const L = (hex) => { const c = ctx.look.lin(hex); return [c.r, c.g, c.b]; };
  const col = {
    brick: L('#8a4b38'), brickM: L('#8e4a36'), brickCH: L('#85594c'), conc: L('#aaa79f'), concD: L('#8e8b84'),
    chair: L('#1f3a2c'), alu: L('#a9adb2'), pad: L('#3a4452'), padBack: L('#4c5159'), cap: L('#55606b'),
    roof: L('#45484d'), fascia: L('#414246'), membrane: L('#dcdcd6'), black: L('#15171c'), gold: L('#b3a369'),
    granite: L('#8a8c8b'), galv: L('#9da2a5'), yellow: L('#e8c330'), eye: L('#4d625c'), eyeTop: L('#3f4f4a'),
    shed: L('#3d4a3f'), shedRoof: L('#5a5d5f'), dug: L('#23272d'), soffit: L('#5b5e63'), steel: L('#2a2d31'),
    white: L('#eeeeea'), navy: L('#26303c'),
  };
  if (!ATLAS.cv) makeAtlas();
  const R = ATLAS.R;
  const detail = ctx.quality?.detail ?? 1;

  const B = builder();     // opaque
  const NB = builder();    // nets and fences
  const CL = [];           // colliders: [ring (flat), options]
  const ringF = (pts) => { const r = new Float32Array(pts.length * 2); pts.forEach((p, i) => { r[i * 2] = p[0]; r[i * 2 + 1] = p[1]; }); return r; };
  const addC = (pts, top, bottom, id, walkable = true) => CL.push([ringF(pts), { top, bottom, id: `russ_chandler:${id}`, walkable }]);

  // ---------------------------------------------------------------- primitives
  // Vertical quad from a to b (xz), bottoms ya0/yb0, tops ya1/yb1; s runs along from s0, t = y - datum.
  const vq = (a, b, ya0, yb0, ya1, yb1, c, kind, n2, s0 = 0, q = 0, datum = 0, G = B) => {
    const l = len(sub(b, a));
    G.quad([[a[0], ya0, a[1]], [b[0], yb0, b[1]], [b[0], yb1, b[1]], [a[0], ya1, a[1]]], c, kind,
      [[s0, ya0 - datum], [s0 + l, yb0 - datum], [s0 + l, yb1 - datum], [s0, ya1 - datum]], q, n2 ? [n2[0], 0, n2[1]] : null);
  };
  const hq = (pts, y, c, kind, down = false) => B.quad(pts.map((p) => [p[0], y, p[1]]), c, kind, pts.map((p) => [p[0] + p[1], 0]), 0, down ? DOWN : UP);
  // Extruded polygon: sides (outward) and a top (earcut). Side s = distance round the ring, t = y - datum.
  const prism = (ring, y0, y1, cS, kS, cT, kT, qS = 0, datum = 0, qT = 0) => {
    const sg = Math.sign(ringArea(ring)), n = ring.length;
    let s = 0;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n], u = unit(sub(b, a));
      vq(a, b, y0, y0, y1, y1, cS, kS, [u[1] * sg, -u[0] * sg], s, typeof qS === 'function' ? qS(i) : qS, datum);
      s += len(sub(b, a));
    }
    if (cT) for (const [i, j, k] of earcut(ring)) {
      const p = [ring[i], ring[j], ring[k]];
      B.tri([p[0][0], y1, p[0][1]], [p[1][0], y1, p[1][1]], [p[2][0], y1, p[2][1]], cT,
        [kT, p[0][0] + p[0][1], 0, qT], [kT, p[1][0] + p[1][1], 0, qT], [kT, p[2][0] + p[2][1], 0, qT], UP);
    }
  };
  const rect = (c, u, hu, hv) => { const v = [-u[1], u[0]]; return [add(add(c, mul(u, -hu)), mul(v, -hv)), add(add(c, mul(u, hu)), mul(v, -hv)), add(add(c, mul(u, hu)), mul(v, hv)), add(add(c, mul(u, -hu)), mul(v, hv))]; };
  const cyl = (x, z, y0, y1, r0, r1, sides, c, kind) => {
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, am = (a0 + a1) / 2;
      B.quad([[x + Math.cos(a0) * r0, y0, z + Math.sin(a0) * r0], [x + Math.cos(a1) * r0, y0, z + Math.sin(a1) * r0],
        [x + Math.cos(a1) * r1, y1, z + Math.sin(a1) * r1], [x + Math.cos(a0) * r1, y1, z + Math.sin(a0) * r1]], c, kind,
      [[a0 * r0, y0], [a1 * r0, y0], [a1 * r0, y1], [a0 * r0, y1]], 0, [Math.cos(am), 0, Math.sin(am)]);
    }
  };
  // Square-section member between two 3D points.
  const beam = (a, b, r, c, kind) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], dl = Math.hypot(d[0], d[1], d[2]);
    const dn = [d[0] / dl, d[1] / dl, d[2] / dl], up = Math.abs(dn[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let e1 = [dn[1] * up[2] - dn[2] * up[1], dn[2] * up[0] - dn[0] * up[2], dn[0] * up[1] - dn[1] * up[0]];
    const l1 = Math.hypot(...e1); e1 = e1.map((v) => v / l1);
    const e2 = [dn[1] * e1[2] - dn[2] * e1[1], dn[2] * e1[0] - dn[0] * e1[2], dn[0] * e1[1] - dn[1] * e1[0]];
    const off = (p, x, y) => [p[0] + (e1[0] * x + e2[0] * y) * r, p[1] + (e1[1] * x + e2[1] * y) * r, p[2] + (e1[2] * x + e2[2] * y) * r];
    const sq = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = sq[i], [x1, y1] = sq[(i + 1) % 4];
      const n = [e1[0] * (x0 + x1) + e2[0] * (y0 + y1), e1[1] * (x0 + x1) + e2[1] * (y0 + y1), e1[2] * (x0 + x1) + e2[2] * (y0 + y1)];
      B.quad([off(a, x0, y0), off(a, x1, y1), off(b, x1, y1), off(b, x0, y0)], c, kind, null, 0, n);
    }
  };
  // Flat text plate on a face: centre c (xz), y centre, outward face normal n (xz), letter-box height hgt.
  const textQ = (c, y, n, hgt, key, ci, bg, lift = 0.03) => {
    const r = R[key], [u0, v0, u1, v1] = uvOf(r), w = (hgt * (r[2] - r[0])) / (r[3] - r[1]);
    const right = [n[1], -n[0]], cc = add(c, mul(n, lift));
    const a = add(cc, mul(right, -w / 2)), b = add(cc, mul(right, w / 2));
    B.quad([[a[0], y - hgt / 2, a[1]], [b[0], y - hgt / 2, b[1]], [b[0], y + hgt / 2, b[1]], [a[0], y + hgt / 2, a[1]]], bg, TEXT,
      [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ci, [n[0], 0, n[1]]);
    return w;
  };

  // ---------------------------------------------------------------- the field
  // The terrain's own triangles (5 m grid, split like terrain.js) clipped to convex pieces and lifted a few cm:
  // exact on the DEM, so nothing pokes through. Used for the field and the paved forecourt at the main gate.
  const drape = (parts, c, kind, lift) => {
    const T = ctx.terrain, dx = T.dx, xs = parts.flat().map((p) => p[0]), zs = parts.flat().map((p) => p[1]);
    const i0 = Math.floor((Math.min(...xs) - T.x0) / dx), i1 = Math.ceil((Math.max(...xs) - T.x0) / dx);
    const j0 = Math.floor((Math.min(...zs) - T.z0) / dx), j1 = Math.ceil((Math.max(...zs) - T.z0) / dx);
    const y = (p) => [p[0], hAt(p[0], p[1]) + lift, p[1]], k = (p) => [kind, p[0], p[1], 0];
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
      const x = T.x0 + i * dx, z = T.z0 + j * dx;
      const a = [x, z], b = [x + dx, z], cc = [x, z + dx], d = [x + dx, z + dx];
      for (const tri of [[a, cc, b], [b, cc, d]]) for (const part of parts) {
        const poly = clipConvex(tri, part);
        for (let m = 1; m + 1 < poly.length; m++) B.tri(y(poly[0]), y(poly[m]), y(poly[m + 1]), c, k(poly[0]), k(poly[m]), k(poly[m + 1]), UP);
      }
    }
  };
  {
    // Two convex pieces: the backstop corner and the rest.
    drape([[WALL[0], WALL[1], WALL[2]], [WALL[0], WALL[2], WALL[3], WALL[4], WALL[5], WALL[6], WALL[7]]], col.conc, FIELD, 0.06);
    // Granite-grey paved forecourt between the Cherry Street sidewalk path and the main gate.
    drape([GATE_PLAZA], L('#b4afa5'), PAVE, 0.09);
    // Grass strip under the cypress screen between the right-field wall and Fowler Street.
    drape([[[319.4, -286.5], [331.0, -286.5], [331.0, -400.0], [319.4, -400.0]]], col.conc, GRASS, 0.05);
    // Pitcher's mound: a 10 in dome, 18 ft across.
    const M = fw(13.04, 13.04), my = hP(M) + 0.07, S = 16;
    const ring = (r, h) => Array.from({ length: S }, (_, i) => { const t = (i / S) * Math.PI * 2; return [M[0] + Math.cos(t) * r, my + h, M[1] + Math.sin(t) * r]; });
    const r0 = ring(2.74, 0), r1 = ring(1.6, 0.17), top = [M[0], my + 0.25, M[1]], fk = [FIELD, 0, 0, 0];
    for (let i = 0; i < S; i++) {
      const j = (i + 1) % S;
      B.tri(r0[i], r0[j], r1[j], col.conc, fk, fk, fk, UP); B.tri(r0[i], r1[j], r1[i], col.conc, fk, fk, fk, UP);
      B.tri(r1[i], r1[j], top, col.conc, fk, fk, fk, UP);
    }
    // Bases (15 in bags, 1B and 3B inside fair territory, 2B centred on the corner).
    for (const [a, b] of [[0.19, 27.24], [27.24, 0.19], [27.432, 27.432]]) {
      const c = fw(a, b), g = hP(c) + 0.06;
      prism(rect(c, LFD, 0.19, 0.19), g - 0.02, g + 0.1, col.white, PLAIN, col.white, PLAIN);
    }
  }

  // ---------------------------------------------------------------- walls round the field and the dugouts
  const u3 = unit(sub(WALL[3], WALL[2]));
  const D3S = add(WALL[2], mul(u3, 0.8)), D3N = add(WALL[2], mul(u3, 19.0)), SN = add(WALL[2], mul(u3, 39.5));
  const GATE = add(WALL[2], mul(u3, 20.8));   // D3N to here: the way from the stands down to the field
  const onFirst = (x) => { const t = (x - WALL[0][0]) / (WALL[7][0] - WALL[0][0]); return lerp2(WALL[0], WALL[7], t); };
  const BLa = onFirst(217.6), BLb = onFirst(266.0), VDW = onFirst(222.5), VDE = onFirst(244.5);
  const TH = 0.35;
  const wallSeg = (a, b, top, kind, cF, cB, capC) => {
    const n = outN(a, b), a2 = add(a, mul(n, TH)), b2 = add(b, mul(n, TH)), y0 = Math.min(hP(a), hP(b), FL) - 0.5;
    const L0 = len(sub(b, a));
    vq(a, b, y0, y0, top, top, cF, kind, [-n[0], -n[1]], 0, 0);
    vq(a2, b2, y0, y0, top, top, cB, kind === PAD ? PLAIN : kind, n);
    B.quad([[a[0], top, a[1]], [b[0], top, b[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]]], capC, PLAIN, null, 0, UP);
    const d = unit(sub(b, a));
    vq(a2, a, y0, y0, top, top, capC, PLAIN, [-d[0], -d[1]]);
    vq(b, b2, y0, y0, top, top, capC, PLAIN, d);
    addC([a, b, b2, a2], top, y0, kind === PAD ? 'wall' : 'brick', false);
    return L0;
  };
  for (const [a, b, top] of [[WALL[0], WALL[1], FL + 1.1], [WALL[1], WALL[2], FL + 1.1], [WALL[2], D3S, FL + 2.53], [GATE, SN, FL + 1.1],
    [WALL[7], onFirst(292), FL + 1.1], [onFirst(288), BLb, FL + 1.1], [BLb, VDE, FL + 2.45], [VDW, BLa, FL + 2.45], [BLa, WALL[0], FL + 1.1]]) wallSeg(a, b, top, BRICK, col.brick, col.brick, col.concD);
  for (const [a, b] of [[SN, WALL[3]], [WALL[3], WALL[4]], [WALL[4], WALL[5]], [WALL[5], WALL[6]], [WALL[6], WALL[7]]]) wallSeg(a, b, FL + 2.4, PAD, col.pad, col.padBack, col.cap);

  // Dugouts: open fronts, dark inside, a rail and a bench; the stands' deck is their roof.
  const dugout = (a, b, D, hD, roofTop) => {
    const n = outN(a, b), d = unit(sub(b, a)), a2 = add(a, mul(n, D)), b2 = add(b, mul(n, D)), f = FL + 0.08;
    hq([a, b, b2, a2], f, col.concD, CONC);
    vq(a2, b2, FL - 0.3, FL - 0.3, FL + hD, FL + hD, col.dug, PLAIN, [-n[0], -n[1]]);
    vq(a, a2, FL - 0.3, FL - 0.3, roofTop, roofTop, col.dug, PLAIN, d);
    vq(b2, b, FL - 0.3, FL - 0.3, roofTop, roofTop, col.dug, PLAIN, [-d[0], -d[1]]);
    hq([a, b, b2, a2], FL + hD, col.dug, PLAIN, true);
    vq(a, b, FL + hD, FL + hD, roofTop, roofTop, col.navy, PLAIN, [-n[0], -n[1]]);
    const ra = add(a, mul(n, 0.12)), rb = add(b, mul(n, 0.12));
    beam([ra[0], FL + 1.05, ra[1]], [rb[0], FL + 1.05, rb[1]], 0.04, col.steel, PLAIN);
    const ba = add(add(a, mul(n, D - 0.5)), mul(d, 0.3)), bb = add(add(b, mul(n, D - 0.5)), mul(d, -0.3));
    prism([ba, bb, add(bb, mul(n, 0.45)), add(ba, mul(n, 0.45))], FL, FL + 0.45, col.navy, PLAIN, col.navy, PLAIN);
    addC([a2, b2, add(b2, mul(n, 0.5)), add(a2, mul(n, 0.5))], roofTop, FL - 1, 'dugout', false);
    addC([a, add(a, mul(d, 0.3)), add(a2, mul(d, 0.3)), a2], roofTop, FL - 1, 'dugout', false);
    addC([add(b, mul(d, -0.3)), b, b2, add(b2, mul(d, -0.3))], roofTop, FL - 1, 'dugout', false);
  };
  dugout(D3S, D3N, 3.2, 2.25, FL + 2.55);       // Georgia Tech (third-base side)
  dugout(VDW, VDE, 3.2, 2.15, FL + 2.45);       // visitors (first-base side)

  // Home bullpen in left-field foul ground: a low padded wall along the line and across its south end.
  {
    const p3b = (a) => { const t = (a - 12.66) / (96.5 - 12.66); return -10.71 + (1.96 * t); };
    const pa = fw(72, -1.0), pb = fw(98.0, -1.0), pc = fw(72, p3b(72) + 0.1);
    for (const [a, b] of [[pa, pb], [pc, pa]]) {
      const n = unit([-(b[1] - a[1]), b[0] - a[0]]), y0 = FL - 0.3, y1 = FL + 0.9;   // a jump (0.99 m) clears it from inside too
      const a2 = add(a, mul(n, 0.25)), b2 = add(b, mul(n, 0.25));
      vq(a, b, y0, y0, y1, y1, col.pad, PAD, [-n[0], -n[1]]); vq(a2, b2, y0, y0, y1, y1, col.pad, PAD, n);
      B.quad([[a[0], y1, a[1]], [b[0], y1, b[1]], [b2[0], y1, b2[1]], [a2[0], y1, a2[1]]], col.cap, PLAIN, null, 0, UP);
      addC([a, b, b2, a2], y1, y0, 'pen', false);
    }
  }

  // Foul poles: yellow, 12 m, with a screen on the fair side.
  for (const [p, side] of [[fw(98.45, 0), RFD], [[319.5, -286.0], LFD]]) {
    const g = FL - 0.3;
    cyl(p[0], p[1], g, FL + 12, 0.18, 0.14, 8, col.yellow, PLAIN);
    const q = add(p, mul(side, 0.65)), n = [-side[1], side[0]];
    vq(p, q, FL + 2.6, FL + 2.6, FL + 11.2, FL + 11.2, col.yellow, PLAIN, n);
    vq(q, p, FL + 2.6, FL + 2.6, FL + 11.2, FL + 11.2, col.yellow, PLAIN, [-n[0], -n[1]]);
    CL.push([ringF(Array.from({ length: 8 }, (_, i) => [p[0] + Math.cos(i * 0.785) * 0.25, p[1] + Math.sin(i * 0.785) * 0.25])), { top: FL + 12, bottom: g, id: 'russ_chandler:pole', walkable: false }]);
  }

  // Distance numbers on the outfield wall (posted: 328 / 391 / 400 / 353 / 334 ft): 0.6 m high, close under the cap.
  {
    const segPt = (a, b, t) => lerp2(a, b, t);
    const cfHit = (() => {   // where the centre-field line meets the diagonal wall
      const a = WALL[5], b = WALL[6], d = sub(b, a);
      const den = CFD[0] * d[1] - CFD[1] * d[0], w = sub(a, H);
      const s = (w[0] * d[1] - w[1] * d[0]) / den;
      return add(H, mul(CFD, s));
    })();
    for (const [p, a, b, key] of [[segPt(WALL[3], WALL[4], 0.22), WALL[3], WALL[4], 'n328'], [segPt(WALL[3], WALL[4], 0.933), WALL[3], WALL[4], 'n391'],
      [cfHit, WALL[5], WALL[6], 'n400'], [segPt(WALL[6], WALL[7], 0.495), WALL[6], WALL[7], 'n353'], [segPt(WALL[6], WALL[7], 0.965), WALL[6], WALL[7], 'n334']]) {
      const n = outN(a, b);
      textQ(p, FL + 1.9, [-n[0], -n[1]], 0.98, key, 0, col.pad, 0.02);
    }
  }

  // ---------------------------------------------------------------- stands
  // Rows along a polyline (the field wall), rising away from the field. Treads, risers, folding chair backs
  // (chairbacks) or bench planks (aluminium), stepped end caps and a back wall. Returns the back line.
  const stand = (line, o) => {
    const nSeg = line.length - 1, nrm = [], S = [0];
    for (let i = 0; i < nSeg; i++) { nrm.push(outN(line[i], line[i + 1])); S.push(S[i] + len(sub(line[i + 1], line[i]))); }
    const off = (d) => offsetOpen(line, nrm, d);
    const skip = o.skip || [], skipped = (i, r) => skip.some((k) => k.seg === i && r < k.rows);
    let dA = o.d0;
    const ends = [];
    for (let r = 0; r < o.rows; r++) {
      const dep = r === o.rows - 1 ? o.lastDepth : o.depth, dB = dA + dep, y = o.y0 + r * o.rise, yPrev = r === 0 ? o.yFront : y - o.rise;
      const la = off(dA), lb = off(dB), lc = off(dA + o.depth * 0.84);
      const tb = dep / o.depth;
      for (let i = 0; i < nSeg; i++) {
        if (skipped(i, r)) continue;
        const n = nrm[i], toF = [-n[0], -n[1]];
        B.quad([[la[i][0], y, la[i][1]], [la[i + 1][0], y, la[i + 1][1]], [lb[i + 1][0], y, lb[i + 1][1]], [lb[i][0], y, lb[i][1]]], o.treadC, TREAD,
          [[S[i], 0], [S[i + 1], 0], [S[i + 1], tb], [S[i], tb]], o.style, UP);
        const y0 = skip.find((k) => k.seg === i && r === k.rows)?.deckY ?? yPrev;
        if (r < o.seats) { const p = off(dA + 0.5); PARK.rows.push([p[i][0], y, p[i][1], p[i + 1][0], p[i + 1][1], ...toF]); }
        if (y - y0 > 0.01) vq(la[i], la[i + 1], y0, y0, y, y, o.riserC, RISER, toF, S[i], o.style);
        if (o.chairs) {
          B.quad([[lc[i][0], y, lc[i][1]], [lc[i + 1][0], y, lc[i + 1][1]], [lc[i + 1][0], y + 0.46, lc[i + 1][1]], [lc[i][0], y + 0.46, lc[i][1]]], o.seatC, CHAIR,
            [[S[i], 0], [S[i + 1], 0], [S[i + 1], 1], [S[i], 1]], 0, [toF[0], 0, toF[1]]);
          B.quad([[lc[i][0], y, lc[i][1]], [lc[i + 1][0], y, lc[i + 1][1]], [lc[i + 1][0], y + 0.46, lc[i + 1][1]], [lc[i][0], y + 0.46, lc[i][1]]], o.seatC, CHAIR,
            [[S[i], 0], [S[i + 1], 0], [S[i + 1], 0.6], [S[i], 0.6]], 0, [n[0], 0, n[1]]);
        }
        if (o.bench && r < o.rows - 1) {
          const p0 = off(dA + 0.42), p1 = off(dA + 0.74), yb = y + 0.43;
          B.quad([[p0[i][0], yb, p0[i][1]], [p0[i + 1][0], yb, p0[i + 1][1]], [p1[i + 1][0], yb, p1[i + 1][1]], [p1[i][0], yb, p1[i][1]]], o.treadC, TREAD,
            [[S[i], 0.2], [S[i + 1], 0.2], [S[i + 1], 0.35], [S[i], 0.35]], 2, UP);
          vq(p0[i], p0[i + 1], yb - 0.1, yb - 0.1, yb, yb, o.treadC, PLAIN, toF);
        }
        addC([la[i], la[i + 1], lb[i + 1], lb[i]], y, FL - 1, o.id, true);
      }
      // stepped end caps
      for (const [k, sgn] of [[0, -1], [nSeg, 1]]) {
        const si = Math.min(k, nSeg - 1), d = unit(sub(line[si + 1], line[si]));
        const a = la[k], b = lb[k], yb0 = Math.min(hP(a), hP(b)) - 0.4;
        if (sgn < 0) vq(b, a, yb0, yb0, y, y, o.capC, o.capK, [-d[0], -d[1]], 0, 0); else vq(a, b, yb0, yb0, y, y, o.capC, o.capK, d, 0, 0);
      }
      // caps where a skipped stretch (over a dugout) meets the full rows
      for (const { seg, rows, deckY } of skip) if (deckY && r < rows) for (const [k, sgn] of [[seg, -1], [seg + 1, 1]]) {
        const d = unit(sub(line[seg + 1], line[seg]));
        if (sgn < 0) vq(la[k], lb[k], y, y, deckY, deckY, o.capC, o.capK, [d[0], d[1]]);
        else vq(lb[k], la[k], y, y, deckY, deckY, o.capC, o.capK, [-d[0], -d[1]]);
      }
      dA = dB;
      ends.push(lb);
    }
    const back = off(dA), yTop = o.y0 + (o.rows - 1) * o.rise;
    for (let i = 0; i < nSeg; i++) {
      const a = back[i], b = back[i + 1], yb0 = Math.min(hP(a), hP(b)) - 0.4;
      // o.backTop: the back wall stops there (the open frame and rail above are drawn by the caller)
      const wTop = o.backTop ?? yTop + (o.parapet || 0);
      vq(a, b, yb0, yb0, wTop, wTop, o.backC, o.backK, nrm[i], S[i]);
      if (o.parapet) B.quad([[a[0], yTop + o.parapet, a[1]], [b[0], yTop + o.parapet, b[1]], [b[0] - nrm[i][0] * 0.25, yTop + o.parapet, b[1] - nrm[i][1] * 0.25], [a[0] - nrm[i][0] * 0.25, yTop + o.parapet, a[1] - nrm[i][1] * 0.25]], o.capC, PLAIN, null, 0, UP);
      // the rail or parapet at the back of the top row stops people walking off it
      if (o.rail) addC([a, b, sub(b, mul(nrm[i], 0.25)), sub(a, mul(nrm[i], 0.25))], yTop + o.rail, yTop - 0.5, `${o.id}:rail`, false);
    }
    // front column under the first row (behind the field wall) at the two ends
    for (const [k, sgn] of [[0, -1], [nSeg, 1]]) {
      const si = Math.min(k, nSeg - 1), d = unit(sub(line[si + 1], line[si])), f = off(TH), g = off(o.d0);
      const yb0 = Math.min(hP(f[k]), hP(g[k])) - 0.4;
      if (sgn < 0) vq(g[k], f[k], yb0, yb0, o.yFront, o.yFront, o.capC, o.capK, [-d[0], -d[1]]); else vq(f[k], g[k], yb0, yb0, o.yFront, o.yFront, o.capC, o.capK, d);
    }
    return { back, nrm, off, S };
  };

  // The chairback bowl: from the north end of the third-base stands, past the Georgia Tech dugout, round the
  // angled wing and along the backstop. 11 rows; the top row is a 2.35 m concourse walk on the third-base side.
  const bowlLine = [SN, GATE, D3N, WALL[2], WALL[1], WALL[0]];
  const BOWL = { rows: 11, d0: TH, depth: 0.85, lastDepth: 2.35, y0: FL + 1.3, rise: 0.42, yFront: FL + 1.1, style: 0, chairs: detail > 0.5,
    treadC: col.conc, riserC: col.conc, seatC: col.chair, capC: col.brick, capK: BRICK, backC: col.brick, backK: BRICK, id: 'bowl',
    seats: 10, skip: [{ seg: 2, rows: 4, deckY: FL + 2.55 }, { seg: 1, rows: 2 }] };
  const bowl = stand(bowlLine, BOWL), allOff = bowl.off;
  bowl.off = (d) => allOff(d).filter((_, i) => i !== 1);   // GATE lies on a straight stretch: what follows needs the corners only
  {
    // Four steps from the field up to the third row, between the dugout and the rows north of it, a handrail, and the gate standing open.
    const n = outN(D3N, SN), rise = (BOWL.y0 + 2 * BOWL.rise - FL) / 5, end = TH + 2 * BOWL.depth, at = (p, d) => add(p, mul(n, d)), south = [-u3[0], -u3[1]];
    for (let i = 0; i < 4; i++) {
      const d0 = (i * end) / 4, p = [at(D3N, d0), at(GATE, d0), at(GATE, end), at(D3N, end)], y = FL + (i + 1) * rise;
      prism(p, y - rise - (i ? 0 : 0.4), y, col.conc, CONC, col.conc, CONC);
      addC(p, y, FL - 1, 'steps', true);
    }
    vq(at(D3N, 0), at(D3N, end), FL - 0.3, FL - 0.3, FL + 2.55, FL + 2.55, col.brick, BRICK, u3);
    for (let r = 0; r < 2; r++) vq(at(GATE, TH + r * BOWL.depth), at(GATE, TH + (r + 1) * BOWL.depth), FL - 0.3, FL - 0.3, BOWL.y0 + r * BOWL.rise, BOWL.y0 + r * BOWL.rise, col.brick, BRICK, south);
    const h = (d, y) => { const q = add(at(GATE, d), mul(u3, -0.08)); return [q[0], FL + y, q[1]]; };
    beam(h(0.3, 1.4), h(end, 3.1), 0.025, col.galv, PLAIN);
    for (const [d, y0, y1] of [[0.3, 0, 1.4], [1.2, 1.2, 2.15], [end, 1.7, 3.1]]) beam(h(d, y0), h(d, y1), 0.025, col.galv, PLAIN);
    const g0 = add(GATE, mul(n, -0.08)), g1 = add(g0, mul(u3, 1.75));
    NB.quad([[g0[0], FL + 0.1, g0[1]], [g1[0], FL + 0.1, g1[1]], [g1[0], FL + 1.3, g1[1]], [g0[0], FL + 1.3, g0[1]]], L('#3c4044'), 1, [[0, 0], [1.75, 0], [1.75, 1.2], [0, 1.2]], 1.2, null);
  }
  {
    // deck over the home dugout (the roof the first rows sit behind)
    const o0 = bowl.off(0), o1 = bowl.off(BOWL.d0 + 4 * BOWL.depth);
    hq([o0[1], o0[2], o1[2], o1[1]], FL + 2.55, col.conc, CONC);
    addC([o0[1], o0[2], o1[2], o1[1]], FL + 2.55, FL + 2.25, 'deck', true);
  }
  // Stair from the north end of the concourse walk down to the left-field plaza.
  {
    const yTop = BOWL.y0 + 10 * BOWL.rise, o1 = bowl.off(9.7), o2 = bowl.off(11.2);
    const a0 = o1[0], b0 = o2[0], fwd = u3;      // on north from the end of the walk at SN
    const end = add(lerp2(a0, b0, 0.5), mul(fwd, 8));
    const gEnd = hP(end), n = Math.max(1, Math.ceil((yTop - gEnd) / 0.24)), run = 8 / n;
    for (let i = 1; i <= n; i++) {
      const y = yTop - (i * (yTop - gEnd)) / (n + 1);
      const p = [add(a0, mul(fwd, (i - 1) * run)), add(b0, mul(fwd, (i - 1) * run)), add(b0, mul(fwd, i * run)), add(a0, mul(fwd, i * run))];
      prism(p, Math.min(gEnd, y) - 1.0, y, col.conc, CONC, col.conc, CONC);
      addC(p, y, y - 2, 'stair', true);
    }
  }

  // Level concrete terrace from the main gate on Cherry Street to the top row of the third-base stands, between the
  // grandstand and the club block (the ground drops about 2 m in between).
  {
    const yC = BOWL.y0 + 10 * BOWL.rise, bk = bowl.off(11.2);
    const TERRACE = [[182.5, -340.5], [182.5, -327.5], lerp2(bk[1], bk[2], 0.4), bk[1]];
    const g0 = Math.min(...TERRACE.map(hP)) - 0.5;
    prism(TERRACE, g0, yC, col.conc, CONC, col.conc, CONC);
    addC(TERRACE, yC, g0, 'terrace', true);
    // a step up from the forecourt if the terrace stands proud of it
    const gw = hAt(181.9, -334);
    if (yC - gw > 0.45) {
      const st = [[181.7, -339.5], [181.7, -328.5], [182.5, -328.5], [182.5, -339.5]], ys = (yC + gw) / 2;
      prism(st, gw - 0.5, ys, col.conc, CONC, col.conc, CONC);
      addC(st, ys, gw - 0.5, 'step', true);
    }
  }

  // First-base bleachers (aluminium, uncovered, 14 rows) over the visitors' dugout, along Ferst Drive.
  const bLine = [BLa, BLb];
  const BL = { rows: 14, d0: 3.6, depth: 0.85, lastDepth: 1.1, y0: FL + 2.85, rise: 0.4, yFront: FL + 2.45, style: 1, bench: detail > 0.5,
    treadC: col.alu, riserC: L('#6d7176'), capC: col.alu, capK: TRUSS, backC: col.brick, backK: BRICK, id: 'bleachers', backTop: FL + 3.5, rail: 1.1, seats: 14 };
  const bl = stand(bLine, BL);
  {
    // Seen from Ferst Drive: a brick plinth, then the open steel frame (see-through) with the dark underside of the
    // rows sloping away behind it, and a chain-link rail along the top row.
    const [ba, bb] = bl.back, yTop = BL.y0 + (BL.rows - 1) * BL.rise, l = len(sub(bb, ba)), y0 = BL.backTop;
    const nb = bl.nrm[0], la = add(ba, mul(nb, 0.05)), lb = add(bb, mul(nb, 0.05)), hf = yTop - y0;
    NB.quad([[la[0], y0, la[1]], [lb[0], y0, lb[1]], [lb[0], yTop, lb[1]], [la[0], yTop, la[1]]], col.galv, 3, [[0, 0], [l, 0], [l, hf], [0, hf]], hf, null);
    NB.quad([[la[0], yTop, la[1]], [lb[0], yTop, lb[1]], [lb[0], yTop + 1.1, lb[1]], [la[0], yTop + 1.1, la[1]]], L('#3c4044'), 1, [[0, 0], [l, 0], [l, 1.1], [0, 1.1]], 1.1, null);
    const f = bl.off(BL.d0);
    B.quad([[f[0][0], BL.y0 - 0.1, f[0][1]], [f[1][0], BL.y0 - 0.1, f[1][1]], [bb[0], yTop - 0.1, bb[1]], [ba[0], yTop - 0.1, ba[1]]], L('#8a8e93'), PLAIN, null, 0, [nb[0], -1, nb[1]]);
  }
  {
    const n = outN(BLa, BLb), o0 = bl.off(TH), o1 = bl.off(3.6);
    hq([o0[0], o0[1], o1[1], o1[0]], FL + 2.45, col.conc, CONC);
    addC([o0[0], o0[1], o1[1], o1[0]], FL + 2.45, FL + 2.15, 'walk', true);
    // black fascia rail with GEORGIA TECH in white serif capitals
    const r0 = bl.off(0.2), r1 = bl.off(0.32), y0 = FL + 2.45, y1 = FL + 3.45, toF = [-n[0], -n[1]];
    vq(r0[0], r0[1], y0, y0, y1, y1, col.black, PLAIN, toF);
    vq(r1[0], r1[1], y0, y0, y1, y1, col.black, PLAIN, n);
    B.quad([[r0[0][0], y1, r0[0][1]], [r0[1][0], y1, r0[1][1]], [r1[1][0], y1, r1[1][1]], [r1[0][0], y1, r1[0][1]]], col.black, PLAIN, null, 0, UP);
    textQ(lerp2(r0[0], r0[1], 0.5), (y0 + y1) / 2, toF, 0.95, 'gt', 0, col.black, 0.02);
    addC([r0[0], r0[1], r1[1], r1[0]], y1, y0, 'rail', false);
    // stair from Ferst Drive up to the walk, at the west end of the bleachers
    const w0 = add(BLa, mul(unit(sub(BLb, BLa)), -3.0)), w1 = BLa, top = FL + 2.45;
    const s0 = add(w0, mul(n, 3.6)), s1 = add(w1, mul(n, 3.6));
    const gEnd = hP(add(s0, mul(n, 11))), steps = Math.max(1, Math.ceil((top - gEnd) / 0.24)), run = 10 / steps;
    for (let i = 0; i < steps; i++) {
      const y = top - ((i + 1) * (top - gEnd)) / (steps + 1);
      const p = [add(s0, mul(n, i * run)), add(s1, mul(n, i * run)), add(s1, mul(n, (i + 1) * run)), add(s0, mul(n, (i + 1) * run))];
      prism(p, Math.min(gEnd, y) - 1.0, y, col.conc, CONC, col.conc, CONC);
      addC(p, y, y - 2, 'stair', true);
    }
    hq([w0, w1, s1, s0], top, col.conc, CONC);
    addC([w0, w1, s1, s0], top, top - 0.3, 'walk', true);
  }

  // ---------------------------------------------------------------- main grandstand behind home
  // Brick body behind the top rows of the wing and the backstop, a glass press level above the seats, and a
  // charcoal standing-seam hip roof that reaches 4 m over the back rows on slim steel columns. Its back follows the
  // OSM outline along Cherry Street (173.6, -305.7) and Ferst Drive (199.4, -268.6).
  {
    const us = unit(sub(WALL[0], WALL[1])), nd = outN(WALL[1], WALL[0]);
    const sd = (s, d) => add(add(WALL[1], mul(us, s)), mul(nd, d));
    const front10 = bowl.off(10.0), front6 = bowl.off(6.0);
    const body = [front10[2], front10[3], sd(30.5, 10.0), sd(30.5, 21.8), [173.6, -305.7], [180.9, -324.5]];
    const base = Math.min(...body.map(hP)) - 0.5, topB = FL + 9.3;
    const sg = Math.sign(ringArea(body));
    let s = 0;
    for (let i = 0; i < body.length; i++) {
      const a = body[i], b = body[(i + 1) % body.length], u = unit(sub(b, a));
      vq(a, b, base, base, topB, topB, col.brickM, FACADE, [u[1] * sg, -u[0] * sg], s, i < 2 ? 0 : 2, FL);
      s += len(sub(b, a));
    }
    addC(body, topB + 0.5, base, 'grandstand', false);
    // roof
    const roofIn = [front6[2], front6[3], sd(30.5, 6.0), sd(30.5, 21.8), [173.6, -305.7], [180.9, -324.5]];
    const roof = offsetRing(roofIn, 0.6), top = offsetRing(roof, -4.2);
    const eave = FL + 9.8, ridge = FL + 11.9;
    const rsg = Math.sign(ringArea(roof));
    s = 0;
    for (let i = 0; i < roof.length; i++) {
      const j = (i + 1) % roof.length, a = roof[i], b = roof[j], u = unit(sub(b, a)), n = [u[1] * rsg, -u[0] * rsg], l = len(sub(b, a));
      vq(a, b, eave - 0.55, eave - 0.55, eave, eave, col.fascia, PLAIN, n);
      B.quad([[a[0], eave, a[1]], [b[0], eave, b[1]], [top[j][0], ridge, top[j][1]], [top[i][0], ridge, top[i][1]]], col.roof, ROOF,
        [[s, 0], [s + l, 0], [s + l, 1], [s, 1]], 0, [n[0] * 0.4, 1, n[1] * 0.4]);
      s += l;
    }
    for (const [i, j, k] of earcut(top)) B.tri([top[i][0], ridge, top[i][1]], [top[j][0], ridge, top[j][1]], [top[k][0], ridge, top[k][1]], col.roof,
      [ROOF, top[i][0], 0, 0], [ROOF, top[j][0], 0, 0], [ROOF, top[k][0], 0, 0], UP);
    // the underside, 5 cm over the soffit: it closes the strip between the walls and the roof's edge
    for (const t of earcut(roof)) B.tri(...t.map((i) => [roof[i][0], eave - 0.5, roof[i][1]]), col.soffit, [PLAIN, 0, 0, 0], [PLAIN, 0, 0, 0], [PLAIN, 0, 0, 0], DOWN);
    // soffit over the back rows, from the roof's front edge back to the press level
    const f10 = [front10[2], front10[3], sd(30.5, 10.0)], f6 = [roof[0], roof[1], roof[2]];
    for (let i = 0; i < 2; i++) hq([f6[i], f6[i + 1], f10[i + 1], f10[i]], eave - 0.55, col.soffit, SOFFIT, true);
    // columns at the front of the roof, standing on the rows
    const yRow = (d) => BOWL.y0 + Math.max(0, Math.floor((d - BOWL.d0) / BOWL.depth)) * BOWL.rise;
    const cl = bowl.off(6.5);
    const cols = [lerp2(cl[2], cl[3], 0.5), cl[3], ...[0.25, 0.5, 0.75, 1].map((t) => lerp2(cl[3], add(cl[4], mul(us, 4)), t))];
    for (const p of cols) {
      cyl(p[0], p[1], yRow(6.5) - 0.05, eave - 0.55, 0.14, 0.14, 6, col.steel, PLAIN);
      CL.push([ringF(Array.from({ length: 6 }, (_, i) => [p[0] + Math.cos(i * 1.047) * 0.2, p[1] + Math.sin(i * 1.047) * 0.2])), { top: eave, bottom: FL, id: 'russ_chandler:column', walkable: false }]);
    }
  }

  // ---------------------------------------------------------------- Champions Hall (2021) and the club block
  // Two flat-roofed two-storey blocks behind the third-base stands, set square to the third-base line: storefront
  // glass between brick piers below, a glazed upper floor, a deep charcoal fascia and a white membrane roof.
  {
    const ax = unit(dirB(11.0)), across = [-ax[1], ax[0]];
    const block = (c, hl, hw, h, id, sign) => {
      const ring = rect(c, ax, hl, hw);
      const stats = ring.map(hP), pad = Math.min(...stats);
      prism(ring, pad - 0.6, pad + h, col.brickCH, FACADE, col.membrane, PLAIN, 1, pad);
      addC(ring, pad + h, pad - 1, id, true);
      if (sign) {
        // the CHAMPIONS HALL letters on the charcoal fascia of the east face, towards the field, and the black
        // GEORGIA TECH BASEBALL band along its brick spandrel
        const e = add(c, mul(across, hw + 0.03)), ea = add(e, mul(ax, -hl)), eb = add(e, mul(ax, hl));
        textQ(add(c, mul(across, hw)), pad + 8.3, across, 0.6, 'ch', 0, col.fascia, 0.04);
        vq(ea, eb, pad + 3.62, pad + 3.62, pad + 4.52, pad + 4.52, col.black, PLAIN, across);
        textQ(add(c, mul(across, hw + 0.03)), pad + 4.07, across, 0.62, 'gtb', 0, col.black, 0.02);
      }
      return pad;
    };
    // The club block's east face is flush with the back of the third-base concourse.
    const A = [203.5, -377.4], Bc = [195.5, -354.0];
    block(A, 7.0, 9.85, 9.2, 'hall', true);
    const padB = block(Bc, 11.5, 9.5, 8.8, 'club', false);
    // The tall brick tower is the south half of the club block, straight behind the main gate: plain brick, a glazed
    // top storey and a thin flat roof that overhangs all round.
    const tr = rect(add(Bc, mul(ax, -5.45)), ax, 6.15, 9.6), slab = offsetRing(tr, 1.3);
    prism(tr, padB - 0.5, padB + 12.4, col.brickCH, FACADE, null, 0, 3, padB);
    prism(slab, padB + 12.4, padB + 12.8, col.fascia, PLAIN, col.membrane, PLAIN);
    hq(slab, padB + 12.4, col.fascia, PLAIN, true);
    addC(tr, padB + 12.8, padB - 1, 'tower', true);
  }

  // ---------------------------------------------------------------- outfield: videoboard, batter's eye, sheds
  {
    // Videoboard (2018): 36 x 31.5 ft on two black posts behind the left-centre wall, facing home.
    const c = BOARD, f = unit(sub(H, c)), right = [f[1], -f[0]], g = hP(c);
    const yb = g + 5.0, yt = yb + 9.6, hw = 5.5;
    const fc = c, bc = add(c, mul(f, -0.9));
    const corners = (cc) => [add(cc, mul(right, -hw)), add(cc, mul(right, hw))];
    const [fa, fb] = corners(fc), [ba, bb] = corners(bc);
    vq(fa, fb, yb, yb, yt, yt, col.black, PLAIN, f);
    vq(bb, ba, yb, yb, yt, yt, L('#3a3d42'), PLAIN, [-f[0], -f[1]]);
    vq(ba, fa, yb, yb, yt, yt, col.black, PLAIN, [-right[0], -right[1]]);
    vq(fb, bb, yb, yb, yt, yt, col.black, PLAIN, right);
    hq([fa, fb, bb, ba], yt, col.black, PLAIN);
    hq([fa, fb, bb, ba], yb, col.black, PLAIN, true);
    // LED face and the name band
    const [u0, v0, u1, v1] = uvOf(R.screen), sc = add(fc, mul(f, 0.03));
    const la = add(sc, mul(right, -5.2)), lb = add(sc, mul(right, 5.2)), ly0 = yb + 1.2, ly1 = yb + 9.43;
    B.quad([[la[0], ly0, la[1]], [lb[0], ly0, lb[1]], [lb[0], ly1, lb[1]], [la[0], ly1, la[1]]], col.black, SCREEN, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 0, [f[0], 0, f[1]]);
    PARK.board = { x: sc[0], y: (ly0 + ly1) / 2, z: sc[1], yaw: Math.atan2(f[0], -f[1]), w: 10.4, h: ly1 - ly0 };
    textQ(fc, yb + 0.62, f, 0.85, 'park', 0, col.black, 0.03);
    for (const sgn of [-1, 1]) {
      const p = add(add(c, mul(right, sgn * 3.3)), mul(f, -1.4));
      prism(rect(p, right, 0.28, 0.28), g - 0.5, yt - 0.5, col.black, PLAIN, col.black, PLAIN);
      addC(rect(p, right, 0.3, 0.3), yt, g - 1, 'board', false);
    }
    // Batter's eye: a flat screen close behind the diagonal wall, four times as high as the wall, nine upright panels
    // with thin dark joints (the photo from behind home, April 2023).
    {
      const u = unit(sub(WALL[6], WALL[5])), n = outN(WALL[5], WALL[6]), at = (s, d) => add(add(WALL[5], mul(u, s)), mul(n, d)), s0 = 19, w = 22.4 / 9;
      const eye = [at(s0, 0.48), at(s0 + 22.4, 0.48), at(s0 + 22.4, 0.85), at(s0, 0.85)], ge = Math.min(...eye.map(hP));
      prism(eye, ge - 0.5, FL + 9.7, col.eyeTop, PLAIN, col.eyeTop, PLAIN);
      for (let i = 0; i < 9; i++) vq(at(s0 + i * w + 0.04, 0.45), at(s0 + (i + 1) * w - 0.04, 0.45), FL + 1, FL + 1, FL + 9.7, FL + 9.7, mul3(col.eye, 0.94 + 0.12 * ((i * 4) % 9) / 8), PLAIN, mul(n, -1));
      addC(eye, FL + 9.7, ge - 1, 'eye', false);
    }
    // The low building behind it, and two small grounds sheds beyond the right-centre wall (OSM w43332684, w43332685), low and green.
    for (const ring of [SHOP, [[325.1, -372.8], [322.8, -375.1], [326.9, -378.9], [329.3, -376.3]], [[330.9, -406.5], [331.1, -396.9], [326.1, -401.7], [324.8, -401.7], [324.9, -406.6]]]) {
      const gs = Math.min(...ring.map(hP));
      const h = ring === SHOP ? 5 : 3.6;
      prism(ring, gs - 0.4, gs + h, col.shed, PLAIN, col.shedRoof, PLAIN);
      addC(ring, gs + h, gs - 1, 'shed', true);
    }
  }

  // ---------------------------------------------------------------- Leyland cypress screen along Fowler Street
  // Two staggered rows of tall, dark, pointed cypresses (13-15 m) behind the right- and centre-field wall: each tree
  // is two stacked eight-sided cones. The first row skips the grounds shed and the low building.
  {
    const rowC = (x, z0, z1, skip) => {
      for (let z = z0; z >= z1; z -= 4.2) {
        if (skip && z < -371 && z > -388) continue;
        const g = hAt(x, z), j = (((Math.abs(z) * 7.3) % 3) / 3);
        cyl(x, z, g - 0.3, g + 9.0, 2.2, 1.3, 8, L('#2b4328'), PLAIN);
        cyl(x, z, g + 9.0, g + 13.5 + 1.2 * j, 1.3, 0.05, 8, L('#2f4a2b'), PLAIN);
      }
      const gm = Math.min(hAt(x, z0), hAt(x, z1));
      addC([[x - 1.0, z0 + 1], [x + 1.0, z0 + 1], [x + 1.0, z1 - 1], [x - 1.0, z1 - 1]], gm + 13, gm - 1, 'cypress', false);
    };
    rowC(325.2, -293, -398, true);
    rowC(329.6, -295.1, -396, false);
  }

  // ---------------------------------------------------------------- Brock practice facility (OSM w42877900)
  // The indoor football practice hall beyond left field: ash-grey corrugated walls on a 3 m brick base under a
  // barrel-vault roof whose ridge runs north-south (eave about 10.5 m, crown 20 m).
  const brock = ctx.world.buildings.find((b) => b.id === 'w42877900');
  if (brock) {
    const r = Array.from({ length: brock.ring.length / 2 }, (_, i) => [brock.ring[i * 2], brock.ring[i * 2 + 1]]);
    // corners in OSM order: NE, SE, SW, NW. The span runs west to east, the ridge south to north.
    const NE = r[0], SE = r[1], SW = r[2], NW = r[3];
    const g = Math.min(...r.map(hP)), y0 = g - 0.5, yB = g + 3.0, yE = g + 10.5, rise = 9.5, NS = 10;
    const arc = (t) => yE + rise * Math.sin(Math.PI * t) ** 0.85;     // t 0 (west) .. 1 (east)
    const metal = L('#a7a9a6'), roofC = L('#d9d6cc');
    // walls: brick base, corrugated metal up to the eave
    const sg = Math.sign(ringArea(r));
    let s0 = 0;
    for (let i = 0; i < 4; i++) {
      const a = r[i], b = r[(i + 1) % 4], u = unit(sub(b, a)), n = [u[1] * sg, -u[0] * sg];
      vq(a, b, y0, y0, yB, yB, col.brick, BRICK, n, s0);
      vq(a, b, yB, yB, yE, yE, metal, ROOF, n, s0);
      s0 += len(sub(b, a));
    }
    // vault in strips along the ridge (seams run eave to crown); the end walls are filled up to the arch
    const Lr = len(sub(NW, SW)), dS = unit(sub(SW, NW));
    let pS = SW, pN = NW, py = yE;
    for (let k = 1; k <= NS; k++) {
      const t = k / NS, qS = lerp2(SW, SE, t), qN = lerp2(NW, NE, t), qy = arc(t);
      const w = unit(sub(qS, pS)), run = len(sub(qS, pS)), dy = qy - py, se = len(sub(pS, SW));
      B.quad([[pS[0], py, pS[1]], [qS[0], qy, qS[1]], [qN[0], qy, qN[1]], [pN[0], py, pN[1]]], roofC, ROOF,
        [[0, 0], [0, 1], [Lr, 1], [Lr, 0]], 0, [-dy * w[0], run, -dy * w[1]]);
      vq(pS, qS, yE, yE, py, qy, metal, ROOF, dS, se);
      vq(qN, pN, yE, yE, qy, py, metal, ROOF, [-dS[0], -dS[1]], se);
      pS = qS; pN = qN; py = qy;
    }
    // colliders: the walls up to the eave, then two narrower steps under the vault
    addC(r, yE, y0, 'brock', true);
    for (const [w, h] of [[0.2, 0.62], [0.35, 0.9]]) {
      const q = [lerp2(SW, SE, w), lerp2(SW, SE, 1 - w), lerp2(NW, NE, 1 - w), lerp2(NW, NE, w)];
      addC(q, yE + rise * h, yE, 'brock', true);
    }
  }

  // ---------------------------------------------------------------- light poles
  const T = add(H, mul(CFD, 52));
  const halos = [];
  for (const p of LIGHTS) {
    const g = hP(p), topY = g + p[2];
    cyl(p[0], p[1], g - 0.4, g + 0.9, 0.85, 0.85, 8, col.concD, CONC);
    cyl(p[0], p[1], g + 0.9, topY - 2, 0.42, 0.24, 8, col.galv, PLAIN);
    const f = unit(sub(T, p)), right = [f[1], -f[0]];
    const hw = 2.7, hh = 1.9, tilt = 0.4, cy = topY - 0.4;
    // the rack: a box tilted down towards the field, 4 rows of 5 lamps on its face
    const c0 = add(p, mul(f, 0.4));
    const fr = (s, t, d) => { const q = add(add(c0, mul(right, s)), mul(f, d + t * tilt)); return [q[0], cy + t * hh, q[1]]; };
    const F = [fr(-hw, -1, 0.5), fr(hw, -1, 0.5), fr(hw, 1, 0.5), fr(-hw, 1, 0.5)], Bk = [fr(-hw, -1, 0), fr(hw, -1, 0), fr(hw, 1, 0), fr(-hw, 1, 0)];
    const fn = [f[0], -0.4, f[1]];
    B.quad(F, col.galv, LAMP, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, fn);
    B.quad([Bk[1], Bk[0], Bk[3], Bk[2]], col.galv, PLAIN, null, 0, [-f[0], 0, -f[1]]);
    B.quad([Bk[0], F[0], F[3], Bk[3]], col.galv, PLAIN, null, 0, [-right[0], 0, -right[1]]);
    B.quad([F[1], Bk[1], Bk[2], F[2]], col.galv, PLAIN, null, 0, [right[0], 0, right[1]]);
    B.quad([F[3], F[2], Bk[2], Bk[3]], col.galv, PLAIN, null, 0, UP);
    B.quad([Bk[0], Bk[1], F[1], F[0]], col.galv, PLAIN, null, 0, DOWN);
    beam([p[0], topY - 2.2, p[1]], [c0[0], cy, c0[1]], 0.12, col.galv, PLAIN);
    halos.push([...fr(0, 0, 1.2)]);
    CL.push([ringF(Array.from({ length: 8 }, (_, i) => [p[0] + Math.cos(i * 0.785) * 0.9, p[1] + Math.sin(i * 0.785) * 0.9])), { top: topY, bottom: g - 1, id: 'russ_chandler:light', walkable: false }]);
  }

  // ---------------------------------------------------------------- main gate on Cherry Street
  // A long slim black steel beam with MAC NEASE BASEBALL PARK in gold. Its south end sits on a grey granite pillar;
  // the north end rests on a black steel column and runs on past it, curving down. RUSS CHANDLER STADIUM is on its
  // own smaller black panel hung under the north half. Black iron picket fence each side.
  {
    const gz0 = -345.6, gz1 = -334.4, gx = 177.3, g = Math.min(hAt(gx, gz0), hAt(gx, gz1), hAt(gx, -340));
    const pr = rect([gx, gz1], [0, -1], 0.6, 0.6);
    prism(pr, g - 0.5, g + 4.3, col.granite, PLAIN, col.granite, PLAIN);
    prism(offsetRing(pr, 0.08), g + 4.3, g + 4.6, col.granite, PLAIN, col.granite, PLAIN);
    addC(pr, g + 4.6, g - 1, 'gate', false);
    const cr = rect([gx, gz0], [0, -1], 0.18, 0.18);
    prism(cr, g - 0.5, g + 4.6, col.black, PLAIN, col.black, PLAIN);
    addC(cr, g + 4.6, g - 1, 'gate', false);
    const beamR = [[gx - 0.3, gz0 - 4.6], [gx - 0.3, gz1 + 0.4], [gx + 0.3, gz1 + 0.4], [gx + 0.3, gz0 - 4.6]];
    prism(beamR, g + 4.6, g + 5.3, col.black, PLAIN, col.black, PLAIN);
    hq(beamR, g + 4.6, col.black, PLAIN, true);
    // the curved-down north end
    beam([gx, g + 4.95, gz0 - 4.5], [gx, g + 4.7, gz0 - 5.6], 0.32, col.black, PLAIN);
    beam([gx, g + 4.7, gz0 - 5.6], [gx, g + 3.75, gz0 - 6.5], 0.3, col.black, PLAIN);
    textQ([gx - 0.3, -340.0], g + 4.95, [-1, 0], 0.5, 'park', 1, col.black, 0.02);
    textQ([gx + 0.3, -340.0], g + 4.95, [1, 0], 0.5, 'park', 1, col.black, 0.02);
    // the RUSS CHANDLER STADIUM panel on two short hangers
    const pz = -342.9, panel = rect([gx, pz], [0, -1], 2.5, 0.06);
    prism(panel, g + 3.95, g + 4.45, col.black, PLAIN, col.black, PLAIN);
    hq(panel, g + 3.95, col.black, PLAIN, true);
    for (const dz of [-1.8, 1.8]) beam([gx, g + 4.4, pz + dz], [gx, g + 4.62, pz + dz], 0.03, col.black, PLAIN);
    textQ([gx - 0.06, pz], g + 4.2, [-1, 0], 0.36, 'rcs', 1, col.black, 0.02);
    // fences along the stadium boundary (OSM area w1353552290)
    const fence = (a, b, h) => {
      const ga = hP(a) - 0.05, gb = hP(b) - 0.05, l = len(sub(b, a));
      NB.quad([[a[0], ga, a[1]], [b[0], gb, b[1]], [b[0], gb + h, b[1]], [a[0], ga + h, a[1]]], col.black, 2, [[0, 0], [l, 0], [l, h], [0, h]], h, null);
      const n = unit([-(b[1] - a[1]), b[0] - a[0]]);
      addC([add(a, mul(n, 0.08)), add(b, mul(n, 0.08)), add(b, mul(n, -0.08)), add(a, mul(n, -0.08))], Math.max(ga, gb) + h, Math.min(ga, gb) - 1, 'fence', false);
    };
    fence([gx, gz0 - 0.6], [181.7, -357.0], 2.1);
    fence([181.7, -357.0], [185.0, -355.5], 2.1);
    fence([gx, gz1 + 0.6], [182.0, -327.4], 2.1);
    fence([182.0, -327.4], [180.9, -324.5], 2.1);
  }

  // ---------------------------------------------------------------- right-field corner entrance: canopy tents
  // The secondary entrance off Ferst Drive behind the right-field corner has a few 3 m pop-up tents (navy, white).
  for (const [x, z, c] of [[274.5, -276.5, col.navy], [278.5, -276.0, col.white], [282.5, -276.5, col.navy], [287.0, -278.0, col.white]]) {
    const g = hAt(x, z), e = g + 2.3, pk = [x, g + 3.0, z], h = 1.5;
    const cn = [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
    for (let i = 0; i < 4; i++) {
      const a = cn[i], b = cn[(i + 1) % 4], m = lerp2(a, b, 0.5), n = unit(sub(m, [x, z]));
      B.tri([a[0], e, a[1]], [b[0], e, b[1]], pk, c, [PLAIN, 0, 0, 0], [PLAIN, 0, 0, 0], [PLAIN, 0, 0, 0], [n[0], 1, n[1]]);
      vq(a, b, e - 0.25, e - 0.25, e, e, c, PLAIN, n);
      beam([a[0], g, a[1]], [a[0], e, a[1]], 0.03, col.steel, PLAIN);
    }
  }

  // ---------------------------------------------------------------- netting and chain-link (see-through mesh)
  {
    const netTop = FL + 15.0;
    const nl = [add(WALL[2], mul(u3, 18.85)), WALL[2], WALL[1], WALL[0], onFirst(247.0)];
    const masts = [];
    let s = 0;
    for (let i = 0; i < nl.length - 1; i++) {
      const a0 = nl[i], b0 = nl[i + 1], n = outN(a0, b0), a = add(a0, mul(n, 0.25)), b = add(b0, mul(n, 0.25)), l = len(sub(b, a));
      const yb = i === 0 || i === nl.length - 2 ? FL + 1.1 : FL + 1.1;
      const parts = Math.max(1, Math.round(l / 4));
      for (let k = 0; k < parts; k++) {
        const t0 = k / parts, t1 = (k + 1) / parts, p0 = lerp2(a, b, t0), p1 = lerp2(a, b, t1);
        const sag = (t) => 0.9 * 4 * t * (1 - t) * Math.min(1, l / 25);
        const y0 = netTop - sag(t0), y1 = netTop - sag(t1);
        NB.quad([[p0[0], yb, p0[1]], [p1[0], yb, p1[1]], [p1[0], y1, p1[1]], [p0[0], y0, p0[1]]], col.black, 0,
          [[s + t0 * l, 0], [s + t1 * l, 0], [s + t1 * l, y1 - yb], [s + t0 * l, y0 - yb]], netTop - yb, null);
      }
      s += l;
      masts.push(add(a, mul(n, 0.25)));
      if (i === nl.length - 2) masts.push(add(b, mul(n, 0.25)));
    }
    for (const m of masts) {
      cyl(m[0], m[1], FL + 0.5, netTop + 0.8, 0.2, 0.14, 6, col.steel, PLAIN);
      CL.push([ringF(Array.from({ length: 6 }, (_, i) => [m[0] + Math.cos(i * 1.047) * 0.25, m[1] + Math.sin(i * 1.047) * 0.25])), { top: netTop, bottom: FL - 1, id: 'russ_chandler:mast', walkable: false }]);
    }
    // chain-link on the low brick walls beyond the netting
    const link = (a0, b0, y0, h) => {
      const n = outN(a0, b0), a = add(a0, mul(n, 0.12)), b = add(b0, mul(n, 0.12)), l = len(sub(b, a));
      NB.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y0 + h, b[1]], [a[0], y0 + h, a[1]]], L('#3c4044'), 1, [[0, 0], [l, 0], [l, h], [0, h]], h, null);
    };
    link(GATE, SN, FL + 1.1, 1.5);
    link(WALL[7], onFirst(292), FL + 1.1, 1.5);
    link(onFirst(288), BLb, FL + 1.1, 1.5);
  }

  // ---------------------------------------------------------------- meshes
  const maxAniso = ctx.renderer?.capabilities?.getMaxAnisotropy?.() || 4;
  if (!ATLAS.tex) {
    const t = new THREE.CanvasTexture(ATLAS.cv);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    ATLAS.tex = t;
  }
  const lv = ctx.look.linV;
  const seg = [];
  for (let i = 0; i < WALL.length; i++) { const a = WALL[i], b = WALL[(i + 1) % WALL.length]; seg.push(new THREE.Vector4(a[0], a[1], b[0], b[1])); }
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uAtlas: { value: ATLAS.tex },
      uH: { value: new THREE.Vector2(H[0], H[1]) }, uLd: { value: new THREE.Vector2(LFD[0], LFD[1]) }, uRd: { value: new THREE.Vector2(RFD[0], RFD[1]) },
      uSeg: { value: seg }, uFL: { value: FL },
      uSeat: { value: lv('#1f3a2c') }, uGrassA: { value: lv('#4f7f34') }, uGrassB: { value: lv('#5a8b3d') }, uClay: { value: lv('#b8734a') }, uTrack: { value: lv('#9c6650') },
      uMound: { value: lv('#c98d5c') }, uChalk: { value: lv('#f2f0ea') }, uConc: { value: lv('#aaa79f') }, uMortar: { value: lv('#c2b8a8') },
      uGold: { value: lv('#e2b93b') }, uGlassLo: { value: lv('#1d2630') }, uGlassHi: { value: lv('#5d7080') }, uFrame: { value: lv('#2b2e30') },
      uCharcoal: { value: lv('#414246') }, uWhite: { value: lv('#f2f2ee') }, uGoldT: { value: lv('#b3a369') },
    },
  });
  const mesh = new THREE.Mesh(B.build(THREE), mat);
  mesh.name = 'russ_chandler';
  mesh.matrixAutoUpdate = false;

  const nmat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: NET_PARS,
    fragmentMain: NET_MAIN,
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
  });
  const nets = new THREE.Mesh(NB.build(THREE), nmat);
  nets.name = 'russ_chandler:nets';
  nets.matrixAutoUpdate = false;
  nets.renderOrder = 2;

  // Night glow round each lamp rack: camera-facing cards, added on top, hidden by day.
  const hP3 = [], hK = [];
  for (const p of halos) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { hP3.push(p[0], p[1], p[2]); hK.push(0, x, y, 10); }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(hP3, 3));
  hg.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(hP3.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  hg.setAttribute('aK', new THREE.Float32BufferAttribute(hK, 4));
  const hmat = ctx.look.unlitMaterial({
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    vertexWorld: /* glsl */ `
vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
wp.xyz += (camR * aK.y + camU * aK.z) * aK.w;`,
    fragmentPars: 'varying vec4 vK;',
    fragmentMain: /* glsl */ `
float r2 = dot(vK.yz, vK.yz);
float gl = exp(-r2 * 5.5) * 0.55 + exp(-r2 * 40.0) * 0.9;
albedo = vec3(0.0);
emissive = vec3(1.0, 0.9, 0.74) * gl * uNight;`,
    fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  haloMesh = new THREE.Mesh(hg, hmat);
  haloMesh.name = 'russ_chandler:glow';
  haloMesh.frustumCulled = false;
  haloMesh.renderOrder = 3;
  haloMesh.visible = false;

  const group = new THREE.Group();
  group.add(mesh, nets);
  if (detail > 0.5) group.add(haloMesh); else haloMesh = null;
  ctx.castShadow(mesh);
  group.userData.tris = B.tris + NB.tris + hP3.length / 9;

  for (const [ring, o] of CL) ctx.collide.addPolygon(ring, o);

  // Nothing random grows inside the park or on the Brock facility's footprint.
  const area = ctx.world.areas.find((a) => a.id === 'w1353552290');
  if (area) ctx.treeless.push(area.ring);
  ctx.treeless.push(ringF(offsetRing(WALL, 3)), ringF([[168, -351], [182, -351], [182, -329], [168, -329]]), ringF(offsetRing(GATE_PLAZA, 4)),ringF(rect(BOARD, dirB(216), 2.5, 7)),
    ringF(offsetRing(SHOP, 2)),
    ringF([[281.5, -400.6], [292.5, -396.7], [319.3, -363.0], [321.0, -376.0], [309.0, -391.0], [300.0, -401.0]]),
    ringF([[319.0, -286.0], [332.0, -286.0], [332.0, -401.0], [319.0, -401.0]]));
  if (brock) ctx.treeless.push(brock.ring);
  return group;
}

export function update() {
  if (haloMesh) haloMesh.visible = haloMesh.material.uniforms.uNight.value > 0.02;
}

// ------------------------------------------------------------------ shaders
const COMMON = /* glsl */ `
varying vec4 vK;
float inside(float x, float lo, float hi, float aa) { return clamp(min(x - lo, hi - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { return abs(fract(x / s + 0.5) - 0.5) * s; }
float segD(vec2 p, vec2 a, vec2 b) { vec2 ab = b - a; float h = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0); return length(p - a - ab * h); }
float sdBox(vec2 p, vec2 h) { vec2 q = abs(p) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
`;

const FRAG_PARS = /* glsl */ `
${COMMON}
uniform sampler2D uAtlas;
uniform vec2 uH, uLd, uRd;
uniform vec4 uSeg[8];
uniform float uFL;
uniform vec3 uSeat, uGrassA, uGrassB, uClay, uTrack, uMound, uChalk, uConc, uMortar, uGold, uGlassLo, uGlassHi, uFrame, uCharcoal, uWhite, uGoldT;
vec3 brickTex(vec2 st, vec3 base) {
  vec2 aa = max(fwidth(st), vec2(1e-4));
  float row = floor(st.y / 0.0762);
  float bs = st.x + mod(row, 2.0) * 0.1015;
  float fine = 1.0 - smoothstep(0.012, 0.05, max(aa.x, aa.y));
  float mortar = max(thin(gridD(st.y, 0.0762), 0.006, aa.y), thin(gridD(bs, 0.203), 0.006, aa.x));
  vec3 br = base * (0.88 + 0.22 * (hash2(vec2(floor(bs / 0.203), row)) - 0.5) * fine * 2.0 * 0.5 + 0.08 * vnoise(st * 0.35));
  return mix(br, uMortar, mortar * 0.75);
}
`;

const FRAG_MAIN = /* glsl */ `
float k = floor(vK.x + 0.5);
vec3 P = vWorld;
float flood = 0.0, glow = 0.0;
vec3 glowC = vec3(1.0, 0.8, 0.55);
if (k < 0.5) {
  // ---------------- the field, painted from the home-plate frame: a along the left-field line, b along the right
  vec2 w = P.xz - uH;
  float a = dot(w, uLd), b = dot(w, uRd);
  float aa = max(max(fwidth(a), fwidth(b)), 1e-3);
  float near = 1.0 - smoothstep(0.25, 1.2, aa);
  float dw = 1e4;
  for (int i = 0; i < 8; i++) dw = min(dw, segD(P.xz, uSeg[i].xy, uSeg[i].zw));
  // Bermuda grass mown in a 15 ft checkerboard square to the foul lines
  float chk = mod(floor(a / 4.572) + floor(b / 4.572), 2.0);
  vec3 c = mix(uGrassA, uGrassB, chk * mix(0.55, 1.0, near)) * (0.93 + 0.1 * vnoise(P.xz * 0.27) + 0.04 * vnoise(P.xz * 3.1) * near);
  // infield skin: the 95 ft arc from the mound, the grass square inside the bases with clay round each of them, the 15 ft home circle
  vec2 ab = vec2(a, b);
  float dm = length(ab - vec2(13.04)), dh = length(ab);
  float arc = 1.0 - smoothstep(28.96 - aa, 28.96 + aa, dm);
  float fairish = inside(a, -0.91, 500.0, aa) * inside(b, -0.91, 500.0, aa);
  float sq = inside(a, 0.91, 26.52, aa) * inside(b, 0.91, 26.52, aa);
  sq *= smoothstep(3.96 - aa, 3.96 + aa, min(min(length(ab - vec2(27.43, 0.0)), length(ab - vec2(0.0, 27.43))), length(ab - vec2(27.43))));
  float homeC = 1.0 - smoothstep(4.57 - aa, 4.57 + aa, dh);
  float skin = max(arc * fairish * (1.0 - sq), homeC);
  vec3 clay = uClay * (0.9 + 0.12 * vnoise(P.xz * 1.7) + 0.05 * vnoise(P.xz * 9.0) * near);
  c = mix(c, clay, skin);
  // warning track all round, and the home bullpen in left-field foul ground
  float trk = 1.0 - smoothstep(4.6 - aa, 4.6 + aa, dw);
  float pen = inside(a, 72.0, 500.0, aa) * inside(b, -30.0, -1.0, aa);
  c = mix(c, uTrack * (0.9 + 0.14 * vnoise(P.xz * 1.3)), max(trk, pen));
  // on-deck circles on the track by each dugout: a pale mat with a ring
  float od = min(length(ab - vec2(14.5, -7.9)), length(ab - vec2(-12.7, 14.5)));
  c = mix(c, vec3(0.5, 0.36, 0.27) * (1.0 - 0.45 * thin(abs(od - 0.62), 0.03, aa)), 1.0 - smoothstep(0.76 - aa, 0.76 + aa, od));
  // mounds: the game mound and the two bullpen mounds
  float mound = 1.0 - smoothstep(2.74 - aa, 2.74 + aa, dm);
  float pm = (1.0 - smoothstep(2.2 - aa, 2.2 + aa, min(length(ab - vec2(93.0, -3.2)), length(ab - vec2(93.0, -6.6))))) * pen;
  float top = 1.0 - smoothstep(0.7, 1.4, dm);
  c = mix(c, uMound * (0.93 + 0.1 * vnoise(P.xz * 2.1)) * (1.0 + 0.08 * top), max(mound, pm));
  // chalk: foul lines, batter's boxes, plate and rubbers
  float u = (a + b) * 0.70711, v = (a - b) * 0.70711;
  float ch = max(thin(abs(b), 0.05, aa) * step(0.3, a), thin(abs(a), 0.05, aa) * step(0.3, b));
  ch = max(ch, thin(abs(sdBox(vec2(abs(v) - 0.978, u - 0.2), vec2(0.61, 0.915))), 0.04, aa));
  float plate = step(0.0, a) * step(0.0, b) * step(a + b, 0.611) * step(abs(a - b), 0.305);
  float rub = inside(u, 18.44, 18.59, aa) * inside(abs(v), -1.0, 0.305, aa);
  float pr = 0.0;
  for (int i = 0; i < 2; i++) {
    float bb = i == 0 ? -3.2 : -6.6;
    pr = max(pr, inside(a, 74.45, 74.75, aa) * inside(abs(b - bb), -1.0, 0.22, aa));
    pr = max(pr, inside(a, 92.9, 93.05, aa) * inside(abs(b - bb), -1.0, 0.3, aa));
  }
  ch = max(max(ch, plate), max(rub, pr * pen));
  c = mix(c, uChalk, ch * mix(0.55, 1.0, near));
  albedo = c;
  flood = 0.9;
} else if (k < 1.5) {
  albedo = vColor * (0.93 + 0.1 * vnoise(P.xz * 0.7 + P.y * 1.3));
  flood = length(P.xz - uH - 15.0 * (uLd + uRd)) < 20.0 ? 0.9 : 0.12;   // the bases are lit like the field
} else if (k < 2.5) {
  albedo = brickTex(vK.yz, vColor);
  flood = 0.18;
} else if (k < 3.5) {
  // ---------------- treads: s along the row, t across it (0 front, 1 back); style 0 concrete with seat pans,
  // 1 aluminium footboards, 2 aluminium bench planks
  float s = vK.y, t = vK.z, st = floor(vK.w + 0.5);
  float as_ = max(fwidth(s), 1e-4), at = max(fwidth(t), 1e-3);
  float aisle = 1.0 - smoothstep(0.55 - as_, 0.55 + as_, gridD(s + 4.5, 9.0));
  if (st < 0.5) {
    vec3 conc = uConc * (0.9 + 0.12 * vnoise(P.xz * 1.3));
    float pan = inside(t, 0.5, 0.82, at) * (1.0 - thin(gridD(s, 0.5), 0.05, as_)) * (1.0 - aisle);
    albedo = mix(conc, uSeat, pan);
    albedo = mix(albedo, uGold * 0.85, aisle * thin(abs(t - 0.04), 0.035, at));
  } else {
    float plank = thin(gridD(t * 0.85, 0.142), 0.012, at * 0.85);
    albedo = vColor * (0.92 + 0.08 * vnoise(P.xz * 2.0)) * (1.0 - 0.45 * plank * step(st, 1.5));
    if (st < 1.5) albedo = mix(albedo, uGold * 0.85, aisle * thin(abs(t - 0.04), 0.035, at));
  }
  flood = 0.3;
} else if (k < 4.5) {
  albedo = vK.w < 0.5 ? uConc * 0.8 * (0.92 + 0.1 * vnoise(P.xz)) : vColor * (0.9 + 0.1 * vnoise(P.xz * 3.0));
  flood = 0.2;
} else if (k < 5.5) {
  // ---------------- chair backs: cut apart every 0.5 m and at the aisles up close
  float s = vK.y, as_ = max(fwidth(s), 1e-4);
  float aisle = 1.0 - smoothstep(0.55 - as_, 0.55 + as_, gridD(s + 4.5, 9.0));
  float gap = 1.0 - smoothstep(0.045, 0.045 + as_, gridD(s, 0.5));
  float far = smoothstep(0.03, 0.1, as_);
  if (aisle > 0.5 || (gap > 0.5 && far < 0.5)) discard;
  albedo = vColor * (0.8 + 0.35 * vK.z) * (0.94 + 0.1 * hash2(vec2(floor(s / 0.5), floor(P.y * 2.0))));
  flood = 0.3;
} else if (k < 6.5) {
  // ---------------- outfield padding: 5 ft panels
  float s = vK.y, as_ = max(fwidth(s), 1e-4);
  float seam = thin(gridD(s, 1.524), 0.012, as_);
  albedo = vColor * (0.94 + 0.07 * vnoise(vec2(s * 0.6, P.y * 2.0))) * (1.0 - 0.35 * seam);
  flood = 0.4;
} else if (k < 7.5) {
  // ---------------- facades: s along, t = height above the building's datum; vK.w style
  // 0 press level over the seats, 1 Champions Hall, 2 brick with two window bands, 3 brick tower with a glazed top storey
  float s = vK.y, t = vK.z, sty = floor(vK.w + 0.5);
  float as_ = max(fwidth(s), 1e-4), at = max(fwidth(t), 1e-4);
  vec3 br = brickTex(vec2(s, t), vColor);
  float lo1 = 6.3, hi1 = 8.9, sp1 = 4.0, pw1 = 0.45, lo2 = -9.0, hi2 = -8.0, sp2 = 4.0, pw2 = 1.0, f0 = -9.0, f1 = -8.0;
  if (sty > 0.5 && sty < 1.5) { lo1 = 0.35; hi1 = 3.6; sp1 = 4.5; pw1 = 1.1; lo2 = 4.55; hi2 = 7.6; sp2 = 1.5; pw2 = 0.08; f0 = 7.6; f1 = 9.0; }
  else if (sty > 1.5 && sty < 2.5) { lo1 = 4.0; hi1 = 5.8; sp1 = 3.2; pw1 = 1.2; lo2 = 6.6; hi2 = 8.4; sp2 = 3.2; pw2 = 1.2; }
  else if (sty > 2.5) { lo1 = 8.8; hi1 = 12.3; sp1 = 1.5; pw1 = 0.08; }
  float b1 = inside(t, lo1, hi1, at) * (1.0 - inside(gridD(s, sp1), -1.0, pw1 * 0.5, as_));
  float b2 = inside(t, lo2, hi2, at) * (1.0 - inside(gridD(s, sp2), -1.0, pw2 * 0.5, as_));
  float band = max(b1, b2);
  float mull = clamp((thin(gridD(s, 1.5), 0.03, as_) + thin(gridD(t - lo1, 1.2), 0.03, at)) * b1, 0.0, 1.0);
  float lo = b1 > b2 ? lo1 : lo2, hi = b1 > b2 ? hi1 : hi2;
  vec3 gl = mix(uGlassLo, uGlassHi, 0.15 + 0.4 * clamp((t - lo) / max(hi - lo, 0.1), 0.0, 1.0)) + uHorizon * 0.06;
  gl = mix(gl, uFrame, mull);
  albedo = mix(br, gl, band);
  albedo = mix(albedo, uCharcoal * (0.95 + 0.06 * vnoise(P.xz)), inside(t, f0, f1, at));
  vec2 cell = vec2(floor(s / 1.5), floor(t / 1.6));
  float lit = step(hash2(cell + 7.0), 0.6);
  glow = band * (1.0 - mull) * (0.12 + 0.4 * lit);
  flood = 0.08;
} else if (k < 8.5) {
  // ---------------- standing-seam metal
  float s = vK.y, as_ = max(fwidth(s), 1e-4);
  float seam = thin(gridD(s, 0.45), 0.02, as_);
  albedo = vColor * (0.95 + 0.06 * vnoise(P.xz * 0.5)) * (1.0 - 0.22 * seam) + 0.015 * seam;
  flood = 0.05;
} else if (k < 9.5) {
  // ---------------- lettering: white (0) or gold (1) from the atlas mask
  float m = texture2D(uAtlas, vK.yz).r;
  vec3 tc = vK.w < 0.5 ? uWhite : uGoldT;
  albedo = mix(vColor, tc, m);
  emissive += tc * m * 0.3 * uNight;
} else if (k < 10.5) {
  // ---------------- videoboard LED face
  vec3 c = texture2D(uAtlas, vK.yz).rgb;
  c = c * c;
  vec2 px = vK.yz * vec2(1024.0, 1024.0) / 3.0;
  float pg = 1.0 - 0.25 * smoothstep(0.35, 0.5, max(abs(fract(px.x) - 0.5), abs(fract(px.y) - 0.5))) * (1.0 - smoothstep(0.3, 1.0, max(fwidth(px.x), fwidth(px.y))));
  albedo = c * 0.12;
  emissive += c * pg * (0.75 + 0.4 * uNight);
} else if (k < 11.5) {
  // ---------------- lamp rack: 5 x 4 floodlights, warm white at night
  vec2 q = abs(fract(vec2(vK.y * 5.0, vK.z * 4.0)) - 0.5);
  float head = 1.0 - smoothstep(0.3, 0.38, length(q));
  albedo = mix(vColor * 0.45, vec3(0.7, 0.72, 0.73), head);
  glow = head * 3.0; glowC = vec3(1.0, 0.93, 0.8);
} else if (k < 12.5) {
  // ---------------- soffit with downlights
  albedo = vColor * (0.92 + 0.08 * vnoise(P.xz));
  float dl = 1.0 - smoothstep(0.12, 0.22, length(vec2(gridD(P.x, 4.0), gridD(P.z, 4.0))));
  glow = dl * 2.2;
} else if (k < 13.5) {
  // ---------------- concrete with joints
  albedo = vColor * (0.9 + 0.12 * vnoise(P.xz * 0.9 + P.y * 0.6));
  albedo *= 1.0 - 0.12 * thin(gridD(vK.y, 3.0), 0.02, max(fwidth(vK.y), 1e-4));
  flood = 0.2;
} else if (k < 14.5) {
  // ---------------- bleacher understructure seen from behind: galvanised posts, girts and X braces over shadow
  float s = vK.y, y = P.y;
  float as_ = max(fwidth(s), 1e-4), ay = max(fwidth(y), 1e-4), ad = max(as_, ay * 1.5);
  float post = thin(gridD(s, 2.4), 0.07, as_);
  float girt = thin(gridD(y - uFL, 1.6), 0.05, ay);
  float br = max(thin(gridD(s + y * 1.5, 4.8), 0.07, ad), thin(gridD(s - y * 1.5, 4.8), 0.07, ad));
  float steel = clamp(post + girt + br * 0.8, 0.0, 1.0);
  albedo = mix(vColor * 0.16, vColor, steel);
  flood = 0.1;
} else if (k < 15.5) {
  // ---------------- granite pavers, 60 x 30 cm, running bond
  float row = floor(P.z / 0.3), px = P.x + 0.3 * mod(row, 2.0);
  float ax = max(fwidth(px), 1e-4), az = max(fwidth(P.z), 1e-4);
  float joint = max(thin(gridD(px, 0.6), 0.004, ax), thin(gridD(P.z, 0.3), 0.004, az));
  float fine = 1.0 - smoothstep(0.05, 0.2, max(ax, az));
  albedo = vColor * (0.92 + 0.12 * (hash2(vec2(floor(px / 0.6), row)) - 0.5) * fine + 0.06 * vnoise(P.xz * 0.4));
  albedo *= 1.0 - 0.3 * joint;
  flood = 0.15;
} else {
  // ---------------- plain lawn outside the walls
  albedo = uGrassA * (0.88 + 0.16 * vnoise(P.xz * 0.3));
}
emissive += glowC * glow * uNight + albedo * flood * uNight;
`;

const NET_PARS = /* glsl */ `
${COMMON}
`;

const NET_MAIN = /* glsl */ `
{
  float kind = floor(vK.x + 0.5);
  vec2 p = vK.yz;
  float aa = max(max(fwidth(p.x), fwidth(p.y)), 1e-4);
  float far = 0.0, cov = 0.0;
  if (kind < 0.5) {
    // knotted square net, 45 mm mesh, with hem ropes top and bottom
    float d = min(gridD(p.x, 0.045), gridD(p.y, 0.045));
    float wire = thin(d, 0.0015, aa) * 0.8;
    far = smoothstep(0.002, 0.008, aa);
    cov = mix(wire, 0.09, far);
    cov = max(cov, max(thin(abs(p.y - vK.w), 0.03, aa), thin(abs(p.y), 0.03, aa)));
  } else if (kind < 1.5) {
    // chain-link diamonds, a top rail and posts every 3 m
    float d1 = gridD(p.x + p.y, 0.085), d2 = gridD(p.x - p.y, 0.085);
    float wire = max(thin(d1, 0.003, aa), thin(d2, 0.003, aa));
    far = smoothstep(0.015, 0.06, aa);
    cov = mix(wire, 0.22, far);
    cov = max(cov, max(thin(abs(p.y - vK.w), 0.025, aa), thin(gridD(p.x, 3.0), 0.03, aa)));
  } else if (kind < 2.5) {
    // iron pickets, two rails, posts every 2.4 m
    float pk = thin(gridD(p.x, 0.125), 0.011, aa);
    float rails = max(thin(abs(p.y - 0.15), 0.025, aa), thin(abs(p.y - (vK.w - 0.12)), 0.025, aa));
    float post = thin(gridD(p.x, 2.4), 0.05, aa);
    far = smoothstep(0.02, 0.08, aa);
    cov = max(max(mix(pk, 0.2, far), rails), post);
  } else {
    // bleacher frame from behind: posts every 2.4 m, girts every 1.6 m and X braces
    float ad = aa * 1.8;
    float post = thin(gridD(p.x, 2.4), 0.07, aa), girt = thin(gridD(p.y, 1.6), 0.05, aa);
    float br = max(thin(gridD(p.x + p.y * 1.5, 4.8), 0.06, ad), thin(gridD(p.x - p.y * 1.5, 4.8), 0.06, ad));
    cov = clamp(post + girt + br * 0.8, 0.0, 1.0);
  }
  alpha = clamp(cov, 0.0, 1.0);
  if (alpha < 0.02) discard;
  albedo = vColor;
}
`;
