// The Historic Academy of Medicine (1941), 875 West Peachtree St NW (OSM w42725820, GT building 198).
// Hentz, Adler & Shutze (R. Kennon Perry project architect, Philip Shutze principal). Photos viewed: Wikimedia
// Commons "Academy of Medicine, Atlanta straighten.jpg" (2019) and "Academy of Medicine (Atlanta).JPG" (2011),
// and the bluffton.edu Shutze pages (front, side, back). What they show, and what is built here:
// a one-storey cream stucco temple on a raised base facing West Peachtree (west) across a lawn: a pedimented portico
// of six unfluted Tuscan columns with ACADEMY OF MEDICINE on the frieze and a caduceus relief in the tympanum,
// wings of tall compass-headed windows, end pavilions with a big recessed arch and corner pilasters, low hipped roofs
// of green patinated copper, a square attic tower over the rotunda with a coffered lunette on each face, and the
// oval auditorium behind. Brick walk from a wrought-iron gate at the sidewalk, box hedges along the front.
// (The brief said red brick, Ionic and a slate roof; the photos show stucco, Tuscan and copper, so they win.)
// One merged mesh, one material, one small canvas texture for the inscription and the caduceus.
import { geoBuilder } from './crc.js';

export const meta = {
  key: 'academy_of_medicine',
  name: 'Academy of Medicine',
  osmIds: ['w42725820'],
  anchor: [984, -410],
  facts: [
    'Built 1941 for Atlanta\'s physicians; Shutze, architect',
    'Six Tuscan columns, a caduceus in the pediment',
    'Rotunda chandelier from Gone with the Wind',
    'Given to Georgia Tech in 2008; now an events venue',
  ],
};

// Local frame: x along the front (north = +x), -z = the way the front faces (west, turned to the Midtown grid).
// Fitted to the OSM ring: front pavilions z -14.8, recessed wings and portico wall z -12.1, portico front -15.6,
// back wall 4.5, oval auditorium to 15.7 and a service block to 19.2; x symmetric +-20.
const YAW = (-85.675 * Math.PI) / 180;               // compass heading of the front
const OX = 983.61, OZ = -409.44;                      // local origin in world metres
const STUCCO = 0, WIN = 1, ROOF = 2, PAVE = 3, SIGN = 4, HEDGE = 5, PLAIN = 6, STONE = 7;
const COLS = [-5.75, -3.45, -1.15, 1.15, 3.45, 5.75], COLZ = -15.0;
const PX = 6.6, PZ0 = -15.6, PZ1 = -12.1;             // portico half width, front, back
// Attic tower over the rotunda, close behind the portico: from the gate its lunette springs at the pediment apex.
const TX = 3.6, TZ0 = -10.0, TZ1 = -2.8;

export async function build(ctx) {
  const { THREE } = ctx;
  const L = (h) => { const c = ctx.look.lin(h); return [c.r, c.g, c.b]; };
  const col = { st: L('#E4DAC2'), trim: L('#EEE8D8'), base: L('#D3C8AE'), white: L('#F1EEE6'), floor: L('#D7D0C0'),
    flat: L('#8F8E88'), w: [1, 1, 1], iron: L('#26282A'), hedge: L('#3E5A2C'), shrub: L('#47652F'), brick: L('#9C5B45') };
  const th = -YAW, cs = Math.cos(th), sn = Math.sin(th);
  const W = (x, z) => [OX + x * cs + z * sn, OZ - x * sn + z * cs];
  const H = (x, z) => { const [wx, wz] = W(x, z); return ctx.heightAt(wx, wz); };
  const lowAlong = (a, b) => {
    let m = Infinity; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let i = 0; i <= n; i++) m = Math.min(m, H(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n));
    return m - 0.3;
  };

  // Levels: the lawn at the foot of the steps, the floor on its raised base, the cornice, the tower.
  const gStep = H(0, -18.6);
  let gMax = -Infinity;
  for (let x = -20; x <= 20; x += 2) for (let z = -15; z <= 19; z += 2) gMax = Math.max(gMax, H(x, z));
  const NSTEP = Math.max(5, Math.round(1.45 / 0.18));
  const FL = Math.max(gStep + NSTEP * 0.18, gMax + 0.5), RISE = (FL - gStep) / NSTEP;
  const E = FL + 5.55, TOWER = FL + 12.0;   // order 4.55 m = 1.98 column spacings, as in the 2019 photo

  const G = geoBuilder();
  const Q = (pts, c, k, st, q = 0, n) => G.quad(pts, c, k, st, q, n);
  // copper roof plane, normal turned upward
  const RQ = (pts, st) => {
    const [a, b, d] = [pts[0], pts[1], pts[3]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) * Math.sign(n[1]);
    Q(pts, col.w, ROOF, st, 0, n.map((x) => x / l));
  };

  // ---------------------------------------------------------------- walls
  // Positive ring -> segments with outward normal (dz, -dx). Each wall: rusticated base to FL + 0.2, stucco to the
  // cornice, a cornice band 0.18 m proud.
  const pos = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0 ? r : r.slice().reverse(); };
  const seg = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, l, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l }; };
  const at = (f, s, off) => [f.a[0] + f.ux * s + f.nx * off, f.a[1] + f.uz * s + f.nz * off];
  const band = (f, s0, s1, y0, y1, k, c, off = 0) => {
    const [ax, az] = at(f, s0, off), [bx, bz] = at(f, s1, off);
    Q([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], c, k, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], 0, [f.nx, 0, f.nz]);
  };
  const cornice = (f, y0, y1, d = 0.18) => {
    band(f, -d, f.l + d, y0, y1, STUCCO, col.trim, d);
    const [ax, az] = at(f, -d, 0), [bx, bz] = at(f, f.l + d, 0), [cx, cz] = at(f, f.l + d, d), [dx, dz] = at(f, -d, d);
    Q([[ax, y0, az], [bx, y0, bz], [cx, y0, cz], [dx, y0, dz]], col.trim, STUCCO, null, 0, [0, -1, 0]);
    Q([[ax, y1, az], [bx, y1, bz], [cx, y1, cz], [dx, y1, dz]], col.trim, STUCCO, null, 0, [0, 1, 0]);
  };
  const wall = (f, top = E, corn = true) => {
    band(f, 0, f.l, lowAlong(f.a, f.b), FL + 0.2, STONE, col.base);
    band(f, 0, f.l, FL + 0.2, top, STUCCO, col.st);
    if (corn) cornice(f, top - 0.35, top);
  };
  const ring = (r, top, corn) => { r = pos(r); const fs = r.map((p, i) => seg(p, r[(i + 1) % r.length])); for (const f of fs) wall(f, top, corn); return fs; };
  // Window on face f centred at local point p: w wide, sill y0, springing y1 (style 0 window, 1 door, 2 niche,
  // 3 lunette). vColor carries (w, springing above sill).
  const win = (f, p, w, y0, y1, style = 0, off = 0.03) => {
    const s = (p[0] - f.a[0]) * f.ux + (p[1] - f.a[1]) * f.uz, h = y1 - y0 + w / 2;
    const [ax, az] = at(f, s - w / 2, off), [bx, bz] = at(f, s + w / 2, off);
    Q([[ax, y0, az], [bx, y0, bz], [bx, y0 + h, bz], [ax, y0 + h, az]], [w, y1 - y0, 0], WIN, [[0, 0], [w, 0], [w, h], [0, h]], style, [f.nx, 0, f.nz]);
  };
  const faceAt = (fs, p) => fs.reduce((best, f) => {
    const s = (p[0] - f.a[0]) * f.ux + (p[1] - f.a[1]) * f.uz, d = Math.abs((p[0] - f.a[0]) * f.nx + (p[1] - f.a[1]) * f.nz);
    return s > 0 && s < f.l && d < (best ? best.d : 0.3) ? { f, d } : best;
  }, null).f;

  // main block
  const MAIN = [[-20, -14.8], [-10.7, -14.8], [-10.7, -12.1], [10.7, -12.1], [10.7, -14.8], [20, -14.8], [20, 4.5], [-20, 4.5]];
  const mf = ring(MAIN, E, true);
  const WS = FL + 1.0, WT = FL + 3.5;                // wing window sill, springing
  for (const sx of [-1, 1]) {
    win(faceAt(mf, [8.6 * sx, -12.1]), [8.6 * sx, -12.1], 1.3, WS, WT);            // wing bay
    win(faceAt(mf, [2.3 * sx, -12.1]), [2.3 * sx, -12.1], 1.3, FL + 0.9, FL + 3.1);   // under the portico
    const pf = faceAt(mf, [15.35 * sx, -14.8]);
    win(pf, [15.35 * sx, -14.8], 3.0, FL + 0.25, FL + 3.3, 2);                      // pavilion niche
    win(pf, [15.35 * sx, -14.8], 1.3, WS, FL + 3.1, 0, 0.06);
    const sf = faceAt(mf, [20 * sx, -5]);
    for (const z of [-10.0, -5.15, -0.3]) win(sf, [20 * sx, z], 1.3, WS, WT);       // sides
    const bf = faceAt(mf, [13 * sx, 4.5]);
    for (const x of [10.2, 16.0]) win(bf, [x * sx, 4.5], 1.3, WS, WT);             // back
  }
  win(faceAt(mf, [0, -12.1]), [0, -12.1], 1.7, FL, FL + 2.9, 1);                    // the door
  // corner pilasters on the pavilions and the back corners
  const pil = (x, z, nx, nz) => {
    const hw = 0.35, d = 0.12, tx = -nz, tz = nx;
    const r = [[x - tx * hw, z - tz * hw], [x + tx * hw, z + tz * hw], [x + tx * hw + nx * d, z + tz * hw + nz * d], [x - tx * hw + nx * d, z - tz * hw + nz * d]];
    const rr = pos(r);
    for (let i = 0; i < 4; i++) { const f = seg(rr[i], rr[(i + 1) % 4]); band(f, 0, f.l, FL + 0.2, E - 0.35, STUCCO, col.trim); }
  };
  for (const sx of [-1, 1]) {
    pil(11.1 * sx, -14.8, 0, -1); pil(19.6 * sx, -14.8, 0, -1);
    pil(20 * sx, -14.4, sx, 0); pil(20 * sx, 4.1, sx, 0); pil(19.6 * sx, 4.5, 0, 1);
  }

  // oval auditorium and the service block behind it
  const AUD = [[7, 4.5]];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; AUD.push([7 * Math.cos(a), 9.8 + 5.9 * Math.sin(a)]); }
  AUD.push([-7, 4.5]);
  const af = ring(AUD, E, true);
  for (const f of af) {
    const mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[1] + f.b[1]) / 2;
    if (Math.abs(f.a[1] - 4.5) < 0.01 && Math.abs(f.b[1] - 4.5) < 0.01) continue;
    if (Math.abs(Math.abs(mx) - 7) < 0.01) win(f, [mx, 7.2], 1.3, WS, WT);
  }
  for (const i of [2, 4, 9, 11]) { const f = af[i]; win(f, [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2], 1.2, WS, WT); }
  G.hpoly(new Float32Array(pos(AUD).flat()), E - 0.25, col.flat, PLAIN);
  ring([[-3.2, 14.6], [3.2, 14.6], [3.2, 19.2], [-3.2, 19.2]], FL + 4.0, true);
  G.hpoly(new Float32Array([-3.2, 14.6, 3.2, 14.6, 3.2, 19.2, -3.2, 19.2]), FL + 4.0, col.flat, PLAIN);

  // ---------------------------------------------------------------- copper roofs (low hips)
  // hip(x0, x1, z0, z1, eave, rise): ridge along the long side; st = (along the eave, up the slope).
  const hip = (x0, x1, z0, z1, y, rise) => {
    const alongX = x1 - x0 >= z1 - z0, half = (alongX ? z1 - z0 : x1 - x0) / 2, top = y + rise;
    const slope = Math.hypot(half, rise);
    if (alongX) {
      const zm = (z0 + z1) / 2, ra = x0 + half, rb = x1 - half;
      RQ([[x0, y, z0], [x1, y, z0], [rb, top, zm], [ra, top, zm]], [[x0, 0], [x1, 0], [rb, slope], [ra, slope]]);
      RQ([[x1, y, z1], [x0, y, z1], [ra, top, zm], [rb, top, zm]], [[x1, 0], [x0, 0], [ra, slope], [rb, slope]]);
      RQ([[x0, y, z1], [x0, y, z0], [ra, top, zm], [ra, top, zm]], [[z1, 0], [z0, 0], [zm, slope], [zm, slope]]);
      RQ([[x1, y, z0], [x1, y, z1], [rb, top, zm], [rb, top, zm]], [[z0, 0], [z1, 0], [zm, slope], [zm, slope]]);
    } else {
      const xm = (x0 + x1) / 2, ra = z0 + half, rb = z1 - half;
      RQ([[x1, y, z0], [x1, y, z1], [xm, top, rb], [xm, top, ra]], [[z0, 0], [z1, 0], [rb, slope], [ra, slope]]);
      RQ([[x0, y, z1], [x0, y, z0], [xm, top, ra], [xm, top, rb]], [[z1, 0], [z0, 0], [ra, slope], [rb, slope]]);
      RQ([[x0, y, z0], [x1, y, z0], [xm, top, ra], [xm, top, ra]], [[x0, 0], [x1, 0], [xm, slope], [xm, slope]]);
      RQ([[x1, y, z1], [x0, y, z1], [xm, top, rb], [xm, top, rb]], [[x1, 0], [x0, 0], [xm, slope], [xm, slope]]);
    }
  };
  hip(-11.5, 11.5, -12.35, 4.75, E, 1.3);
  hip(-20.25, -10.45, -15.05, 4.75, E, 1.5);
  hip(10.45, 20.25, -15.05, 4.75, E, 1.5);

  // ---------------------------------------------------------------- attic tower over the rotunda
  {
    const tr = pos([[-TX, TZ0], [TX, TZ0], [TX, TZ1], [-TX, TZ1]]), tf = tr.map((p, i) => seg(p, tr[(i + 1) % 4]));
    for (const f of tf) { band(f, 0, f.l, E - 0.5, TOWER - 0.4, STUCCO, col.st); cornice(f, TOWER - 0.4, TOWER + 0.05, 0.22); }
    for (const f of tf) win(f, [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2], 3.8, FL + 9.3, FL + 9.3, 3);   // clear of the gable ridge (E + PH + 0.2)
    G.hpoly(new Float32Array([-TX - 0.2, TZ0 - 0.2, TX + 0.2, TZ0 - 0.2, TX + 0.2, TZ1 + 0.2, -TX - 0.2, TZ1 + 0.2]), TOWER + 0.05, col.base, STUCCO);
  }

  // ---------------------------------------------------------------- portico
  {
    // podium, floor, steps
    const pr = [[-PX, PZ0], [PX, PZ0], [PX, PZ1], [-PX, PZ1]];
    for (const f of pos(pr).map((p, i, r) => seg(p, r[(i + 1) % 4]))) band(f, 0, f.l, lowAlong(f.a, f.b), FL, STONE, col.base);
    G.hpoly(new Float32Array(pr.flat()), FL, col.floor, PLAIN);
    for (let i = 1; i < NSTEP + 0.5; i++) {
      const top = FL - i * RISE, z0 = PZ0 - i * 0.32, z1 = PZ0 - (i - 1) * 0.32;
      G.box(-3.4, 3.4, Math.min(top - 0.3, gStep - 0.3), top, z0, z1, col.floor, PLAIN, col.floor, PLAIN);
    }
    for (const x of [-3.2, -1.0, 1.0, 3.2]) {   // iron handrails
      const zb = PZ0 - NSTEP * 0.32 + 0.15;
      G.beam([x, gStep + 0.95, zb], [x, FL + 0.95, PZ0 + 0.2], 0.03, col.iron, PLAIN);
      G.beam([x, gStep, zb], [x, gStep + 0.95, zb], 0.025, col.iron, PLAIN);
      G.beam([x, FL, PZ0 + 0.2], [x, FL + 0.95, PZ0 + 0.2], 0.025, col.iron, PLAIN);
    }
    // six unfluted Tuscan columns: plinth, torus, tapered shaft, echinus, abacus
    for (const x of COLS) {
      G.box(x - 0.46, x + 0.46, FL, FL + 0.25, COLZ - 0.46, COLZ + 0.46, col.white, STUCCO, col.white, STUCCO);
      G.cyl(x, COLZ, FL + 0.25, FL + 0.42, 0.45, 0.39, 12, col.white, STUCCO);
      G.cyl(x, COLZ, FL + 0.42, FL + 4.1, 0.38, 0.32, 12, col.white, STUCCO);
      G.cyl(x, COLZ, FL + 4.1, FL + 4.32, 0.32, 0.45, 12, col.white, STUCCO);
      G.box(x - 0.48, x + 0.48, FL + 4.32, FL + 4.55, COLZ - 0.48, COLZ + 0.48, col.white, STUCCO, null);
    }
    // entablature: architrave, lettered frieze, cornice; soffit over the porch
    G.box(-PX, PX, FL + 4.55, E - 0.3, PZ0, PZ1, col.trim, STUCCO, null);
    Q([[-PX, FL + 4.55, PZ0], [PX, FL + 4.55, PZ0], [PX, FL + 4.55, PZ1], [-PX, FL + 4.55, PZ1]], col.trim, STUCCO, null, 0, [0, -1, 0]);
    Q([[-PX, FL + 4.9, PZ0 - 0.02], [PX, FL + 4.9, PZ0 - 0.02], [PX, FL + 5.27, PZ0 - 0.02], [-PX, FL + 5.27, PZ0 - 0.02]], col.w, SIGN, [[1, 0.5], [0, 0.5], [0, 1], [1, 1]], 0, [0, 0, -1]);   // u runs right to left in local x
    cornice(seg([-PX, PZ0], [PX, PZ0]), E - 0.3, E);
    // pediment: tympanum (caduceus), raking cornice, copper gable back to the tower
    const PH = 2.0, RZ = TZ0, ext = 0.25;
    Q([[-PX + 0.2, E, PZ0 + 0.05], [PX - 0.2, E, PZ0 + 0.05], [0, E + PH - 0.15, PZ0 + 0.05], [0, E + PH - 0.15, PZ0 + 0.05]], col.w, SIGN, [[1, 0], [0, 0], [0.5, 0.5 * (PH - 0.15) / PH], [0.5, 0.5 * (PH - 0.15) / PH]], 0, [0, 0, -1]);
    for (const sx of [-1, 1]) {
      const eo = [sx * (PX + ext), E - 0.05], ei = [sx * (PX - 0.2), E], ap = [0, E + PH + 0.2], ai = [0, E + PH - 0.15];
      Q([[eo[0], eo[1], PZ0 - 0.2], [0, ap[1], PZ0 - 0.2], [0, ai[1], PZ0 - 0.2], [ei[0], ei[1], PZ0 - 0.2]], col.trim, STUCCO, null, 0, [0, 0, -1]);
      RQ([[eo[0], eo[1], PZ0 - 0.2], [0, ap[1], PZ0 - 0.2], [0, ap[1], RZ], [eo[0], eo[1], RZ]],
        [[0, 0], [0, Math.hypot(PX + ext, PH + 0.25)], [PZ0 - RZ, Math.hypot(PX + ext, PH + 0.25)], [PZ0 - RZ, 0]]);
      Q([[eo[0], eo[1] - 0.25, PZ0 - 0.2], [eo[0], eo[1], PZ0 - 0.2], [eo[0], eo[1], PZ1], [eo[0], eo[1] - 0.25, PZ1]], col.trim, STUCCO, null, 0, [sx, 0, 0]);
    }
    Q([[-PX, E - 0.05, RZ], [PX, E - 0.05, RZ], [0, E + PH + 0.2, RZ], [0, E + PH + 0.2, RZ]], col.st, STUCCO, null, 0, [0, 0, 1]);
  }

  // ---------------------------------------------------------------- grounds: brick walk, hedges, iron gate
  const WALK0 = -18.6, WALK1 = -43.2;
  {
    const rows = [];
    for (let z = WALK1; z <= PZ0 - NSTEP * 0.32 + 0.01; z += 1.5) rows.push([-1.8, 1.8].map((x) => [x, H(x, z) + 0.05, z]));
    const zl = PZ0 - NSTEP * 0.32; rows.push([-1.8, 1.8].map((x) => [x, H(x, zl) + 0.05, zl]));
    G.surface(rows, [0, 1, 0], col.brick, PAVE);
    const hedge = (x0, x1, z0, z1, h) => { const g = Math.min(H(x0, z0), H(x1, z1), H(x0, z1), H(x1, z0)) - 0.2; G.box(x0, x1, g, g + 0.2 + h, z0, z1, col.hedge, HEDGE, col.hedge, HEDGE); };
    for (const sx of [-1, 1]) {
      const a = 7.0, b = 19.8;
      hedge(sx > 0 ? a : -b, sx > 0 ? b : -a, -16.4, -15.3, 1.0);
      hedge(sx > 0 ? 2.3 : -3.3, sx > 0 ? 3.3 : -2.3, -42.6, -31.0, 0.9);
      const x = 5.0 * sx, g = H(x, -16.8);
      G.cyl(x, -16.8, g - 0.1, g + 0.9, 0.75, 0.8, 8, col.shrub, HEDGE);
      G.cone(x, -16.8, g + 0.9, g + 1.6, 0.8, 8, col.shrub, HEDGE);
    }
    // gate: two posts, rails, pickets with spear tops (pickets as thin beams)
    const gz = WALK1 + 0.3, gy = H(0, gz);
    for (const x of [-1.85, 1.85]) G.beam([x, gy - 0.1, gz], [x, gy + 1.9, gz], 0.07, col.iron, PLAIN);
    for (const y of [0.15, 1.45]) G.beam([-1.85, gy + y, gz], [1.85, gy + y, gz], 0.025, col.iron, PLAIN);
    for (let x = -1.7; x <= 1.71; x += 0.14) G.beam([x, gy + 0.1, gz], [x, gy + 1.62 + 0.12 * Math.cos((x / 1.85) * Math.PI), gz], 0.012, col.iron, PLAIN);
  }

  // ---------------------------------------------------------------- mesh
  const mesh = new THREE.Mesh(G.build(THREE), academyMaterial(ctx, THREE));
  mesh.name = 'academy_of_medicine';
  mesh.position.set(OX, 0, OZ);
  mesh.rotation.y = th;
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(mesh);

  // ---------------------------------------------------------------- collision and treeless ground
  const c = ctx.collide;
  const WR = (r) => new Float32Array(pos(r).flatMap(([x, z]) => W(x, z)));
  const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const g0 = gStep - 3;
  c.addPolygon(WR(MAIN), { top: E, bottom: g0, id: 'academy_of_medicine:main' });
  c.addPolygon(WR(AUD), { top: E, bottom: g0, id: 'academy_of_medicine:auditorium' });
  c.addPolygon(WR(box(-3.2, 3.2, 14.6, 19.2)), { top: FL + 4.0, bottom: g0, id: 'academy_of_medicine:service' });
  c.addPolygon(WR(box(-TX - 0.2, TX + 0.2, TZ0 - 0.2, TZ1 + 0.2)), { top: TOWER + 0.05, bottom: E - 0.5, id: 'academy_of_medicine:tower' });
  c.addPolygon(WR(box(-PX, PX, PZ0, PZ1)), { top: FL, bottom: g0, id: 'academy_of_medicine:porch' });
  c.addPolygon(WR(box(-PX - 0.25, PX + 0.25, PZ0 - 0.2, PZ1)), { top: E + 0.6, bottom: FL + 4.55, id: 'academy_of_medicine:pediment' });
  for (let i = 1; i < NSTEP + 0.5; i++) c.addPolygon(WR(box(-3.4, 3.4, PZ0 - i * 0.32, PZ0 - (i - 1) * 0.32)), { top: FL - i * RISE, bottom: g0, id: `academy_of_medicine:step${i}` });
  COLS.forEach((x, i) => { const [wx, wz] = W(x, COLZ); c.addCircle(wx, wz, 0.42, { top: FL + 4.55, bottom: FL - 0.5, id: `academy_of_medicine:col${i}`, walkable: false }); });
  for (const sx of [-1, 1]) {
    const hz = H(13 * sx, -16);
    c.addPolygon(WR(sx > 0 ? box(7.0, 19.8, -16.4, -15.3) : box(-19.8, -7.0, -16.4, -15.3)), { top: hz + 1.0, bottom: hz - 1, id: `academy_of_medicine:hedge${sx}` });
    const wz = H(2.8 * sx, -37);
    c.addPolygon(WR(sx > 0 ? box(2.3, 3.3, -42.6, -31.0) : box(-3.3, -2.3, -42.6, -31.0)), { top: wz + 0.9, bottom: wz - 1, id: `academy_of_medicine:walkhedge${sx}` });
  }
  { const gz = WALK1 + 0.3, gy = H(0, gz); c.addPolygon(WR(box(-1.85, 1.85, gz - 0.05, gz + 0.05)), { top: gy + 1.9, bottom: gy - 0.5, id: 'academy_of_medicine:gate', walkable: false }); }   // the closed iron gate
  ctx.treeless.push(WR(box(-21.5, 21.5, -19.5, 20.5)), WR(box(-3.6, 3.6, WALK1 - 0.5, WALK0)));
  return group;
}

// ------------------------------------------------------------------ material (one, painted by kind)
function academyMaterial(ctx, THREE) {
  const lv = ctx.look.linV;
  return ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform sampler2D uSign;
uniform vec3 uSt, uTrim, uGlass, uSky, uCu, uCuD, uMortar, uLetter, uDoor, uWarm;
float l1(float d, float w, float aa) { return 1.0 - smoothstep(w, w + aa, d); }`,
    fragmentMain: /* glsl */ `
{
  float k = vK.x, s = vK.y, t = vK.z, q = vK.w;
  float aa = max(max(fwidth(s), fwidth(t)), 1e-4);
  float fine = 1.0 - smoothstep(0.03, 0.15, aa);
  if (k < 0.5) {
    // smooth stucco, faint trowel mottling
    albedo = vColor * (0.95 + 0.08 * vnoise(vec2(s * 0.45, t * 0.6)));
  } else if (k < 1.5) {
    // compass-headed opening: q 0 window, 1 door, 2 recessed niche, 3 lunette
    float w = vColor.x, hs = vColor.y, R = 0.5 * w, cx = s - R, dy = t - hs;
    float r = length(vec2(cx, max(dy, 0.0)));
    float edge = dy > 0.0 ? R - r : min(R - abs(cx), t);
    if (edge < 0.0) discard;
    if (q > 1.5 && q < 2.5) {
      float sh = smoothstep(-1.0, 1.0, dy);
      albedo = uSt * mix(0.8, 0.6, sh) * mix(1.0, 1.12, l1(edge, 0.07, aa));
    } else {
      float lun = step(2.5, q);
      float fr = mix(0.09, 0.32, lun);
      vec3 g = uGlass * (0.8 + 0.35 * smoothstep(0.0, hs + R, t)) + uSky * 0.07;
      float mun;
      if (dy < 0.0) {
        float pw = w / 3.0, rows = max(1.0, floor(hs / 0.55 + 0.5)), ph = hs / rows;
        mun = max(l1(min(fract(s / pw), 1.0 - fract(s / pw)) * pw, 0.025, aa), l1(min(fract(t / ph), 1.0 - fract(t / ph)) * ph, 0.025, aa));
      } else {
        float sec = atan(dy, cx) / 3.14159 * mix(5.0, 9.0, lun);
        mun = l1(min(fract(sec), 1.0 - fract(sec)) * r * 3.14159 / mix(5.0, 9.0, lun), 0.025, aa);
        mun = max(mun, max(l1(abs(r - R * 0.33), 0.03, aa), l1(abs(dy), 0.03, aa)));
      }
      float frame = l1(edge, fr, aa);
      // coffers in the lunette's arch band
      float coff = lun * frame * step(0.06, edge) * step(edge, fr - 0.04) * step(0.25, fract(atan(dy, cx) / 3.14159 * 9.0));
      vec3 c = mix(g, uTrim, max(mun * fine, frame));
      c *= 1.0 - 0.18 * coff;
      float glass = (1.0 - max(mun, frame));
      if (q > 0.5 && q < 1.5 && dy < 0.0) {
        // door: two panelled leaves
        float lx = abs(cx), pm = l1(min(lx, min(abs(lx - 0.14), abs(lx - R + 0.14))), 0.02, aa);
        pm = max(pm, l1(min(min(abs(t - 0.3), abs(t - 1.4)), min(abs(t - 1.6), abs(t - hs + 0.2))), 0.02, aa));
        c = mix(uDoor, uDoor * 0.82, pm * fine);
        c = mix(c, uTrim, frame);
        glass = 0.0;
      }
      albedo = c;
      float lit = step(hash2(floor(vWorld.xz * 0.5) + floor(t)), 0.7);
      emissive += uWarm * 0.7 * glass * mix(0.3, 1.0, lit) * uNight;
    }
  } else if (k < 2.5) {
    // green patinated copper, standing seams every 0.5 m along the eave, streaked downhill
    float seam = l1(min(fract(s / 0.5), 1.0 - fract(s / 0.5)) * 0.5, 0.025, aa);
    vec3 c = mix(uCu, uCuD, 0.55 * vnoise(vec2(s * 1.3, t * 0.25)) + 0.25 * vnoise(vec2(s * 0.2, t * 0.6)));
    albedo = mix(c, uCu * 1.15, seam * fine);
  } else if (k < 3.5) {
    // brick paving, running bond across the walk (s = x across, t = z along)
    float row = floor(t / 0.1), bs = s / 0.2 + 0.5 * mod(row, 2.0);
    vec3 c = vColor * (0.82 + 0.3 * hash2(vec2(floor(bs), row)));
    float j = max(l1((0.5 - abs(fract(t / 0.1) - 0.5)) * 0.1, 0.006, aa), l1((0.5 - abs(fract(bs) - 0.5)) * 0.2, 0.006, aa));
    albedo = mix(vColor, mix(c, uMortar, j), fine);
  } else if (k < 4.5) {
    // carved inscription (r) and caduceus relief (g fill, b outline) on cast stone
    vec3 m = texture(uSign, vec2(s, t)).rgb;
    albedo = mix(uTrim * (1.0 + 0.08 * m.g) * (1.0 - 0.45 * m.b), uLetter, m.r);
  } else if (k < 5.5) {
    // clipped boxwood
    vec3 p = vWorld * 2.3;
    albedo = vColor * (0.7 + 0.55 * vnoise(p.xz + p.y * 0.7) * vnoise(p.zy * 1.7 + 3.0));
  } else if (k < 6.5) {
    albedo = vColor;
  } else {
    // rusticated base: 0.45 m courses, blocks 1.2 m
    float row = floor(t / 0.45), bs = s / 1.2 + 0.5 * mod(row, 2.0);
    float j = max(l1((0.5 - abs(fract(t / 0.45) - 0.5)) * 0.45, 0.012, aa), l1((0.5 - abs(fract(bs) - 0.5)) * 1.2, 0.012, aa));
    albedo = vColor * (0.95 + 0.07 * vnoise(vec2(s, t))) * (1.0 - 0.22 * j * fine);
  }
}`,
    uniforms: {
      uSign: { value: signTexture(THREE) },
      uSt: { value: lv('#E4DAC2') }, uTrim: { value: lv('#EEE8D8') }, uGlass: { value: lv('#3A4650') }, uSky: { value: lv('#9DB2C0') },
      uCu: { value: lv('#8FAE98') }, uCuD: { value: lv('#6F8C7A') }, uMortar: { value: lv('#B9AE9A') }, uLetter: { value: lv('#5C5648') },
      uDoor: { value: lv('#D9D5CA') }, uWarm: { value: lv('#FFC27A') },
    },
  });
}

// 1024 x 256 mask: top half the frieze inscription (13.2 x 0.37 m), bottom half the tympanum caduceus (12.8 x 2 m).
function signTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256);
  // inscription: letters 0.24 m tall, drawn in metre space (77.6 px/m) and stretched to the frieze's aspect
  g.save();
  g.translate(512, 64); g.scale(1, 128 / 0.37 / 77.6);
  g.fillStyle = '#F00';
  g.font = 'bold 24px Georgia, "Times New Roman", serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const txt = 'ACADEMY  OF  MEDICINE', sp = 28;
  for (let i = 0; i < txt.length; i++) g.fillText(txt[i], (i - (txt.length - 1) / 2) * sp, 0);
  g.restore();
  // caduceus: staff, two snakes, spread wings; metre space 80 px/m across, 64 px/m up, origin at the tympanum base
  g.save();
  g.translate(512, 256); g.scale(80, -64);
  g.save(); g.scale(0.78, 0.78);   // caduceus only: keeps the wings (y <= 1.38 m) under the raking cornice
  const fill = '#0F0', line = '#00F';
  const wing = (sx) => {
    g.beginPath(); g.moveTo(0.05 * sx, 1.35);
    g.bezierCurveTo(0.5 * sx, 1.75, 1.1 * sx, 1.7, 1.45 * sx, 1.55);
    g.bezierCurveTo(1.1 * sx, 1.45, 0.9 * sx, 1.35, 1.2 * sx, 1.28);
    g.bezierCurveTo(0.8 * sx, 1.2, 0.6 * sx, 1.15, 0.9 * sx, 1.08);
    g.bezierCurveTo(0.5 * sx, 1.05, 0.2 * sx, 1.1, 0.05 * sx, 1.2);
    g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 0.03; g.strokeStyle = line; g.stroke();
  };
  wing(-1); wing(1);
  g.fillStyle = fill; g.fillRect(-0.05, 0.25, 0.1, 1.35);
  g.lineWidth = 0.03; g.strokeStyle = line; g.strokeRect(-0.05, 0.25, 0.1, 1.35);
  g.beginPath(); g.arc(0, 1.68, 0.09, 0, Math.PI * 2); g.fill(); g.stroke();
  for (const sx of [-1, 1]) {
    g.beginPath();
    for (let i = 0; i <= 40; i++) { const y = 0.35 + (i / 40) * 0.85; const x = sx * 0.22 * Math.sin((i / 40) * Math.PI * 3); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.lineWidth = 0.07; g.strokeStyle = line; g.stroke(); g.lineWidth = 0.04; g.strokeStyle = fill; g.stroke();
  }
  g.restore();
  // laurel sprays either side
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
    g.beginPath(); g.ellipse(sx * (1.7 + i * 0.32), 0.45 - i * 0.03, 0.16, 0.07, sx * 0.4, 0, Math.PI * 2);
    g.fillStyle = fill; g.fill(); g.lineWidth = 0.02; g.strokeStyle = line; g.stroke();
  }
  g.restore();
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = 4;
  return t;
}
