// Campus Recreation Center (CRC). The 1996 Olympic natatorium (Stanley, Love-Stanley) with its long metal roof,
// enclosed and extended in 2001-04. See research/athletics.md (C01-C05, S01, A01).
// Read from Stamps Field and the east lawn: a huge silver-grey metal hall whose roof rolls down over its east end,
// a dark lattice mast at that corner, a red-brick podium with white bands and two sloped canopies on the north
// face; on the east the 2004 wing: curved white roofs stepping down to the south and sweeping up toward the
// entrance, glass clerestories between them, a tall box with a window grid, and the entrance canopy on masts.
// Built in the building's own frame (u along the long axis at bearing 93.8 deg, v across it, toward the south),
// one merged mesh, ONE material: panels, brick, mullions, roof seams and night light are painted in the shader.

export const meta = {
  key: 'crc',
  name: 'Campus Recreation Center',
  osmIds: ['w179224195', 'w42872520'],   // the hall and its parking deck (baked at 19 m, really one level over the field)
  anchor: [-615, -110],
  facts: [
    '1996 Olympic venue: swimming, diving, water polo',
    'Enclosed and expanded in 2001-04 to about 300,000 sq ft',
    'Home of the Coach Herb McAuley Aquatic Center',
    'Indoor track on the 5th floor: 6.5 laps to the mile',
    'Esports arena and athletic training center opened on Level 2 in spring 2026',
  ],
};

// Surface kinds painted by the shader (aK.x). aK.yz = (s, t) surface coordinates in metres, aK.w = a parameter.
export const PLAIN = 0, METAL = 1, BRICK = 2, GLASS = 3, ROOF = 4, WING = 5, STEEL = 6, SIGN = 7, GRID = 8, DECK = 9;

// Frame: local origin (world x, z) and the long axis.
const AX = (93.8 * Math.PI) / 180, OX = -621, OZ = -111;
// Hall datums (local metres, world y). Heights estimated in the research (+-3 m): ridge ~32 m over the field grade.
const U0 = -59.5, U1 = 38.7, VN = -34.2, VS = 31.5, VR = -15.5, US = 17;
const Y_RIDGE = 42.0, Y_NE = 40.2, Y_SE = 35.5, DROP = 8.4;
// East wing: a spine with clerestories, a wing falling north, and four wings stepping down to the south.
const SP0 = -20, SP1 = -8, Y_SP = 32.0;   // spine top: about 3 m under the hall's east eave (C01, C02)
const SIGN_W = 9, SIGN_H = 1.1;
const Y_DECK = 17.1;   // parking deck top: 6.25 m over the turf (y 10.85)
// Centres of the two lobes of the north hood. A camera solved on C01 (light poles, deck piers, mast and hall ends
// line up) puts the hood at u -49.8..0, west of the two OSM links to the deck; S01 agrees.
const HOOD = [-40.95, -8.8];

const roofBase = (v) => (v <= VR
  ? Y_RIDGE - ((Y_RIDGE - Y_NE) * (VR - v)) / (VR - VN)
  : Y_RIDGE + (Y_SE - Y_RIDGE) * Math.pow(Math.min(1, (v - VR) / (VS - VR)), 1.5));
const shoulder = (u) => DROP * Math.pow(Math.min(1, Math.max(0, (u - US) / (U1 - US))), 1.7);
const hallY = (u, v) => roofBase(v) - shoulder(u);
// The 2004 wings are arched shells: their fascias curve up toward the entrance and peak about two-thirds of the way
// east (C02, C03): 0 at U1, 2.4 m at u 71.8, 1.9 m at u 86.
const lift = (u) => 2.4 * Math.sin((Math.PI * Math.min(1, Math.max(0, (u - U1) / (86 - U1)))) / 1.4);

export const toWorld = (ox, oz, ax) => {
  const ex = Math.sin(ax), ez = -Math.cos(ax);
  return (u, v) => [ox + u * ex - v * ez, oz + u * ez + v * ex];
};
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

export async function build(ctx) {
  const { THREE } = ctx;
  const W = toWorld(OX, OZ, AX);
  const hAt = (u, v) => { const p = W(u, v); return ctx.heightAt(p[0], p[1]); };
  const osm = ctx.world.buildings.find((b) => b.id === 'w179224195');
  const yLow = (osm ? osm.y0 : 9.9) - 1.6;
  const L = (h) => { const c = ctx.look.lin(h); return [c.r, c.g, c.b]; };
  const col = {
    metal: L('#A9B3BE'), metalL: L('#BFC6CD'), roof: L('#B4B8B9'), wing: L('#E4E3DB'), white: L('#E2E3DC'),
    brick: L('#8E412F'), stone: L('#D2CFC3'), glass: L('#334360'), grid: L('#2F3B4A'), steel: L('#4A4F5F'),
    soffit: L('#C9CCCB'), red: L('#B3242B'), door: L('#2B3540'), conc: L('#B9B4A8'), hood: L('#8E99A6'),
  };
  const G = geoBuilder();
  const Q = G.quad;
  // Vertical wall from (u0, v0) to (u1, v1); the outward normal is on the left of travel (north wall: travel +u).
  const wall = (u0, v0, u1, v1, b0, t0, b1, t1, c, k, s0 = 0) => {
    const du = u1 - u0, dv = v1 - v0, l = Math.hypot(du, dv) || 1;
    Q([[u0, b0, v0], [u1, b1, v1], [u1, t1, v1], [u0, t0, v0]], c, k, [[s0, b0], [s0 + l, b1], [s0 + l, t1], [s0, t0]], [t0, t1, t1, t0], [dv / l, 0, -du / l]);
    return s0 + l;
  };
  // Glazing on a wall plane, a few cm proud of it; s, t run from its own corner so mullion grids align.
  const pane = (u0, v0, u1, v1, y0, y1, c, k, pitch, off = 0.06) => {
    const du = u1 - u0, dv = v1 - v0, l = Math.hypot(du, dv) || 1, nx = dv / l, nz = -du / l;
    const a = [u0 + nx * off, v0 + nz * off], b = [u1 + nx * off, v1 + nz * off];
    Q([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], c, k, [[0, 0], [l, 0], [l, y1 - y0], [0, y1 - y0]], pitch, [nx, 0, nz]);
  };
  // Wall strip at constant v over the u stations `us`, between bot(u) and top(u), facing nz (+1 south, -1 north).
  const band = (us, v, nz, bot, top, c, k, pitch = 0) => {
    const glassy = k === GLASS || k === GRID;
    for (let i = 0; i < us.length - 1; i++) {
      const a = us[i], b = us[i + 1], a0 = bot(a), b0 = bot(b), a1 = top(a), b1 = top(b);
      const st = glassy ? [[a - us[0], 0], [b - us[0], 0], [b - us[0], b1 - b0], [a - us[0], a1 - a0]] : [[a, a0], [b, b0], [b, b1], [a, a1]];
      Q([[a, a0, v], [b, b0, v], [b, b1, v], [a, a1, v]], c, k, st, glassy ? pitch : [a1, b1, b1, a1], [0, 0, nz]);
    }
  };
  const flat = (ring, y, c, k) => G.hpoly(ring, y, c, k);
  // Walls around a ring (outside on the left of travel), except the edges listed in `skip`; optional flat top.
  const prism = (ring, b, t, c, k, top, skip = []) => {
    const n = ring.length / 2;
    let s = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (!skip.includes(i)) s = wall(ring[i * 2], ring[i * 2 + 1], ring[j * 2], ring[j * 2 + 1], b, t, b, t, c, k, s);
    }
    if (top) flat(ring, t, top, ROOF);
  };
  const beam = (a, b, r, c, k = STEEL) => G.beam(a, b, r, c, k);
  const steps = (a, b, n) => { const r = []; for (let i = 0; i <= n; i++) r.push(a + ((b - a) * i) / n); return r; };
  const roofs = [];   // collider cells [u0, v0, u1, v1, top, id] following the curved roofs to about 1 m

  // ================================================================ the big hall (1996 natatorium)
  // Roof: ridge near the north side, long convex slope to the south eave, the east end rolled down (C01, S01).
  {
    const vs = [VN, ...steps(VR, VS, 8)];
    const us = [];
    for (let i = 0; i <= 10; i++) us.push(US + ((U1 - US) * i) / 10);
    G.surface(vs.map((v) => [U0, US].map((u) => [u, hallY(u, v), v])), [0, 1, 0], col.roof, ROOF, 0);
    G.surface(vs.map((v) => us.map((u) => [u, hallY(u, v), v])), [0, 1, 0], col.roof, ROOF, 1);
    const uAll = [U0, ...us];
    band(uAll, VN, -1, () => yLow, (u) => hallY(u, VN), col.metal, METAL);
    band(uAll, VS, 1, () => yLow, (u) => hallY(u, VS), col.metal, METAL);
    for (let j = 0; j < vs.length - 1; j++) {
      const a = vs[j], b = vs[j + 1];
      wall(U0, b, U0, a, yLow, hallY(U0, b), yLow, hallY(U0, a), col.metal, METAL, -b);
      wall(U1, a, U1, b, yLow, hallY(U1, a), yLow, hallY(U1, b), col.metal, METAL, a);
    }
    // North face above the podium: the indoor-track ribbon under the eave, grid windows under and beside the hood.
    pane(-58, VN, -46, VN, 35.2, 38.4, col.glass, GLASS, 1.6);
    pane(10, VN, 24, VN, 35.2, 38.4, col.glass, GLASS, 1.6);
    for (const c of HOOD) {
      pane(c - 6.8, VN, c - 1.0, VN, 29.4, 34.0, col.grid, GRID, 1.4);
      pane(c + 1.0, VN, c + 6.8, VN, 29.4, 34.0, col.grid, GRID, 1.4);
    }
    pane(HOOD[0] + 9.45, VN, HOOD[1] - 9.45, VN, 29.4, 34.0, col.grid, GRID, 1.4);
    pane(-58.5, VN, -51.5, VN, 29.4, 34.0, col.grid, GRID, 1.6);
    pane(0.6, VN, 6.4, VN, 29.4, 34.0, col.grid, GRID, 1.6);
    pane(7.4, VN, 13.2, VN, 29.4, 34.0, col.grid, GRID, 1.6);
    // South face: a long ribbon over the low south rooms.
    pane(10, VS, -52, VS, 26.8, 29.8, col.glass, GLASS, 1.6);
    const ub = [U0, -20, US, 22, 26, 29, 31, 33, 34.5, 36, 37.5, U1], vb = [VN, -25, VR, 0, 12, 22, 27, VS];
    for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) roofs.push([ub[i], vb[j], ub[i + 1], vb[j + 1], hallY((ub[i] + ub[i + 1]) / 2, (vb[j] + vb[j + 1]) / 2), 'hall']);
  }

  // ================================================================ north podium: red brick, cast-stone bands
  {
    // two full brick storeys with stone bands show over the deck (C01, S01); the bays' piers stop at the coping
    const YP = 28.8, VP = VN - 0.6;
    wall(-44.6, VP, 27.6, VP, yLow, YP, yLow, YP, col.brick, BRICK);
    prism(new Float32Array([-58.0, -36.6, -44.6, -36.6, -44.6, VP, -58.0, VP]), yLow, YP, col.brick, BRICK, null, [2]);
    // two links reach the parking deck (OSM; bridges and stairs): the west one glazed under the hood's middle piece,
    // the east one brick with a window like the podium around it (C01)
    const links = [[-28.3, -20.6], [3.7, 11.7]];
    for (const [a, b] of links) {
      const bay = new Float32Array([a, -39.75, b, -39.75, b, VP, a, VP]), glazed = a < 0;
      prism(bay, yLow, YP, glazed ? col.metalL : col.brick, glazed ? METAL : BRICK, null, [2]);
      flat(bay, YP, col.stone, PLAIN);
      pane(a + (glazed ? 0.5 : 1.6), -39.75, b - (glazed ? 0.5 : 1.6), -39.75, Y_DECK + 0.3, YP - (glazed ? 1.0 : 2.6), col.grid, GRID, 1.15);
    }
    // brick bays under the hood lobes, their piers up to the coping (C01, S01)
    for (const c of HOOD) {
      const bay = new Float32Array([c - 7.3, -39.75, c + 7.3, -39.75, c + 7.3, VP, c - 7.3, VP]);
      prism(bay, yLow, YP, col.brick, BRICK, null, [2]);
      flat(bay, YP, col.stone, PLAIN);
    }
    flat(new Float32Array([-58.0, -36.6, -44.6, -36.6, -44.6, VP, 27.6, VP, 27.6, VN, -58.0, VN]), YP, col.stone, PLAIN);
    // big glazed bays between brick piers, two floors each, under a solid brick band (C01)
    const solid = [...links, ...HOOD.map((c) => [c - 7.3, c + 7.3])];
    for (let u = -43.0; u + 6.4 < 26.5; u += 8.0) {
      if (solid.some(([a, b]) => u + 4 > a && u + 4 < b)) continue;
      pane(u + 0.9, VP, u + 7.1, VP, 13.6, YP - 2.6, col.grid, GRID, 1.55);
    }
    pane(-56.6, -36.6, -46.0, -36.6, 13.6, YP - 2.6, col.grid, GRID, 1.5);
    // ONE grey metal hood over the upper windows (S01, C01): a lobe on each brick bay, sloping 45 deg down to its top,
    // and a shallower middle piece over the recessed glazed bay. Nothing reaches over the deck (A01).
    const hood = (a, b, y0, y1, v1, caps) => {
      const th = 0.35, nTop = norm([0, VN - v1, y1 - y0]);
      Q([[a, y0, VN], [b, y0, VN], [b, y1, v1], [a, y1, v1]], col.hood, WING, [[a, VN], [b, VN], [b, v1], [a, v1]], 0, nTop);
      Q([[a, y1 - th, v1], [b, y1 - th, v1], [b, y0 - th, VN], [a, y0 - th, VN]], col.soffit, PLAIN, null, 0, [0, -nTop[1], -nTop[2]]);
      wall(a, v1, b, v1, y1 - th, y1, y1 - th, y1, col.soffit, PLAIN);
      if (!caps) return;
      Q([[a, y0 - th, VN], [a, y1 - th, v1], [a, y1, v1], [a, y0, VN]], col.soffit, PLAIN, null, 0, [-1, 0, 0]);
      Q([[b, y1 - th, v1], [b, y0 - th, VN], [b, y0, VN], [b, y1, v1]], col.soffit, PLAIN, null, 0, [1, 0, 0]);
    };
    for (const c of HOOD) hood(c - 8.8, c + 8.8, 34.55, YP + 0.35, -39.78, true);   // underside meets the bay top
    hood(HOOD[0] + 8.8, HOOD[1] - 8.8, 34.55, 31.6, -37.15, false);
    // north-east corner block with a sloped roof, at the foot of the rolled hall end, a little over the podium (C01)
    prism(new Float32Array([27.5, -36.5, 40.9, -36.5, 40.9, -29.3, 27.5, -29.3]), yLow, YP, col.metalL, METAL, null, [2]);
    Q([[27.3, YP, -36.7], [41.1, YP, -36.7], [41.1, YP + 2.2, -29.1], [27.3, YP + 2.2, -29.1]], col.wing, WING, [[27, -36], [41, -36], [41, -29], [27, -29]], 0, norm([0, 1, -0.29]));
    wall(40.9, -36.5, 40.9, -29.3, YP, YP, YP, YP + 2.2, col.metalL, PLAIN);
    wall(27.5, -29.3, 27.5, -36.5, YP, YP + 2.2, YP, YP, col.metalL, PLAIN);
    pane(29.5, -36.5, 38.9, -36.5, 18.6, 24.4, col.grid, GRID, 1.2);
  }

  // ================================================================ the parking deck between the field and the podium
  // One level over the field, the top about 6.3 m above the turf (research): concrete spandrels, dark open bands and
  // brick piers painted on its faces (S01, C01), open parking on top (A01). OSM outline w42872520.
  const deck = ctx.world.buildings.find((b) => b.id === 'w42872520');
  if (deck) {
    const r = new Float32Array(deck.ring.length), ex = Math.sin(AX), ez = -Math.cos(AX);
    for (let i = 0; i < r.length; i += 2) {
      const dx = deck.ring[i] - OX, dz = deck.ring[i + 1] - OZ;
      r[i] = dx * ex + dz * ez; r[i + 1] = dz * ex - dx * ez;
    }
    prism(r, deck.y0 - 1, Y_DECK, col.conc, DECK, null);
    flat(r, Y_DECK, col.conc, DECK);
    flat(new Float32Array([-33.65, -39.9, 3.7, -39.9, 3.7, VN - 0.6, -33.65, VN - 0.6]), Y_DECK, col.conc, PLAIN);   // and on to the podium between its bays: open shafts there were traps
  }

  // ================================================================ low ranges west and south
  let west, south;
  {
    west = new Float32Array([U0, 24.5, -60.8, 24.5, -71.6, 14.6, -69.4, 12.3, -67.9, 12.3, -67.9, 10.8, -70.4, 3.0, -71.6, -3.8,
      -71.8, -11.2, -71.3, -18.0, -74.3, -18.0, -74.2, -26.0, -69.1, -26.1, -66.7, -31.3, U0, -31.3]);
    prism(west, yLow, 21.6, col.metal, METAL, col.roof, [14]);
    pane(-71.6, -3.8, -71.8, -11.2, 15.2, 19.6, col.glass, GLASS, 1.6);
    pane(-70.4, 3.0, -71.6, -3.8, 15.2, 19.6, col.glass, GLASS, 1.6);
    for (const [u, v] of [[-66, -20], [-66, -6], [-65, 8]]) G.box(u - 1.6, u + 1.6, 21.5, 23.4, v - 2.4, v + 2.4, col.metalL, METAL, col.roof);
    south = new Float32Array([11.4, VS, 11.4, 38.7, -0.5, 39.0, -0.5, 33.0, -16.6, 33.1, -16.7, 39.0, -24.5, 39.0, -24.5, 33.0,
      -32.6, 33.0, -32.6, 38.9, -40.3, 39.0, -40.3, 33.0, -49.0, 33.0, -49.0, VS]);
    prism(south, yLow, 21.2, col.metal, METAL, col.roof, [0, 13]);
    pane(-0.5, 33.05, -16.6, 33.05, 15.6, 19.4, col.glass, GLASS, 1.6);
    pane(-32.6, 33.05, -40.3, 33.05, 15.6, 19.4, col.glass, GLASS, 1.6);
    // south block: brick base, ribbon windows, flat roof
    const sb = new Float32Array([11.4, VS, U1, VS, U1, 29.4, 51.3, 29.4, 51.3, 46.0, 51.3, 67.7, 11.7, 67.8, 11.4, 38.7]);
    prism(sb, yLow, 30.5, col.metal, METAL, col.roof, [0, 1]);
    wall(51.3, 67.75, 11.7, 67.85, yLow, 17.4, yLow, 17.4, col.brick, BRICK);
    wall(11.68, 67.8, 11.38, 38.7, yLow, 17.4, yLow, 17.4, col.brick, BRICK);
    for (const y of [18.6, 23.4]) {
      pane(51.3, 67.7, 11.7, 67.8, y, y + 2.8, col.glass, GLASS, 1.6, 0.1);
      pane(11.7, 67.8, 11.4, 38.7, y, y + 2.8, col.glass, GLASS, 1.6, 0.1);
      pane(51.3, 46.0, 51.3, 67.7, y, y + 2.8, col.glass, GLASS, 1.6);
    }
    pane(51.3, 29.4, 51.3, 46.0, 24.4, 28.0, col.glass, GLASS, 1.6);
  }

  // ================================================================ the 2004 east wing
  // Curved wing roof from the high edge vh (yh) to the wall line vl (yl) plus an overhang. Convex profile; `up`
  // adds the sweep toward the entrance. Gables at both ends, an eave wall at the wall line, soffit and fascia.
  const wing = (ua, ub, vh, vl, yh, yl, over, up) => {
    const dir = Math.sign(vl - vh), d = Math.abs(vl - vh), th = 0.35, ue = up ? ub + 1.2 : ub;
    const lf = up ? lift : () => 0;
    const prof = (v) => yh - (yh - yl) * Math.pow(Math.abs(v - vh) / d, 1.8);
    const n = up ? 6 : 1, us = steps(ua, ue, n), uw = steps(ua, ub, n), ve = vl + dir * over;
    const vs = [...steps(vh, vl, 6), ve];
    G.surface(vs.map((v) => us.map((u) => [u, prof(v) + lf(u), v])), [0, 1, 0], col.wing, WING, 0);
    for (let k = 0; k < vs.length - 1; k++) {
      const va = vs[k], vb = vs[k + 1];
      if (k < 6) for (const [u, nx] of [[ua, -1], [ub, 1]]) {
        const ya = prof(va) + lf(u), yb = prof(vb) + lf(u);
        Q([[u, yLow, va], [u, yLow, vb], [u, yb, vb], [u, ya, va]], col.metalL, METAL, [[va * nx, yLow], [vb * nx, yLow], [vb * nx, yb], [va * nx, ya]], [ya, yb, yb, ya], [nx, 0, 0]);
      }
      // roof edges: white fascia at both ends, soffit under the overhang beyond the entrance-end gable
      for (const [u, nx] of [[ua - 0.03, -1], [ue + 0.03, 1]]) Q([[u, prof(va) + lf(u) - th, va], [u, prof(vb) + lf(u) - th, vb], [u, prof(vb) + lf(u), vb], [u, prof(va) + lf(u), va]], col.white, PLAIN, null, 0, [nx, 0, 0]);
      if (ue > ub && k < 6) Q([[ub, prof(va) + lf(ub) - th, va], [ue, prof(va) + lf(ue) - th, va], [ue, prof(vb) + lf(ue) - th, vb], [ub, prof(vb) + lf(ub) - th, vb]], col.soffit, PLAIN, null, 0, [0, -1, 0]);
    }
    const yw = (u) => yl + lf(u), ye = (u) => prof(ve) + lf(u);
    band(uw, vl, dir, () => yLow, yw, col.metalL, METAL);
    for (let i = 0; i < us.length - 1; i++) {
      const a = us[i], b = us[i + 1];
      Q([[a, yw(a) - th, vl], [b, yw(b) - th, vl], [b, ye(b) - th, ve], [a, ye(a) - th, ve]], col.soffit, PLAIN, null, 0, [0, -1, 0]);
    }
    band(us, ve, dir, (u) => ye(u) - th, ye, col.white, PLAIN);
    const nv = Math.ceil(yh - yl) + 1, cu = steps(ua, ub, n), cv = steps(vh, vl, nv);
    for (let i = 0; i < n; i++) for (let j = 0; j < nv; j++) roofs.push([cu[i], cv[j], cu[i + 1], cv[j + 1], prof((cv[j] + cv[j + 1]) / 2) + lf((cu[i] + cu[i + 1]) / 2), 'wing']);
    return { us: uw, prof };
  };
  {
    const E = 87.4;   // on the OSM face, where the base collider stops a walker
    // spine with clerestories on both long sides and the east end; it sweeps up toward the entrance like the wings
    const usp = steps(U1, E, 6), ysp = (u) => Y_SP + lift(u);
    G.surface([SP0, SP1].map((v) => usp.map((u) => [u, ysp(u), v])), [0, 1, 0], col.roof, ROOF, 0);
    for (let i = 0; i < 6; i++) roofs.push([usp[i], SP0, usp[i + 1], SP1, ysp((usp[i] + usp[i + 1]) / 2), 'wing']);
    band(usp, SP0, -1, () => yLow, ysp, col.metalL, METAL);
    band(usp, SP1, 1, () => yLow, ysp, col.metalL, METAL);
    wall(E, SP0, E, SP1, yLow, ysp(E), yLow, ysp(E), col.metalL, METAL);
    band(usp, SP0 - 0.06, -1, () => 28.9, (u) => ysp(u) - 0.6, col.glass, GLASS, 1.5);
    pane(E, SP0, E, SP1, ysp(E) - 3.4, ysp(E) - 0.6, col.glass, GLASS, 1.5);
    // north wing falls toward the parking deck (C01), a stair tower at its east end
    wing(U1, 86.0, SP0, -30.4, 28.6, 21.6, 1.1, false);
    pane(41.0, -30.46, 84.0, -30.46, 17.0, 20.2, col.glass, GLASS, 1.6);
    G.box(77.0, 83.4, yLow, 35.6, -29.6, -23.4, col.metalL, METAL, col.roof);
    pane(77.6, -29.6, 82.8, -29.6, 24.6, 34.4, col.grid, GRID, 1.3);
    // four wings stepping down to the south; glass clerestories where each tucks under the one above
    // clerestories 2.2 m tall between the shells (C02, C03); under the 32 m spine the upper two shells fall 0.8 m
    const H1 = [28.9, 28.1], H2 = [25.15, 24.35], H3 = [21.4, 20.0], H4 = [19.6, 18.4];
    const w1 = wing(U1, 86.0, SP1, 5.0, ...H1, 1.3, true);
    band(w1.us, SP1 + 0.06, 1, (u) => H1[0] + lift(u) + 0.3, (u) => ysp(u) - 0.6, col.glass, GLASS, 1.5);
    const w2 = wing(U1, 84.0, 5.0, 17.0, ...H2, 1.3, true);
    band(w2.us, 5.06, 1, (u) => H2[0] + lift(u) + 0.3, (u) => H1[1] + lift(u) - 0.45, col.glass, GLASS, 1.5);
    const w3 = wing(U1, 83.8, 17.0, 28.4, ...H3, 1.0, true);
    band(w3.us, 17.06, 1, (u) => H3[0] + lift(u) + 0.3, (u) => H2[1] + lift(u) - 0.45, col.glass, GLASS, 1.5);
    const w4 = wing(51.3, 77.3, 28.4, 46.0, ...H4, 2.2, true);
    // the lowest roof's long overhang rests on slender struts (C02)
    for (const u of steps(53.5, 75.5, 4)) beam([u, hAt(u, 47.6) - 0.3, 47.6], [u, w4.prof(47.6) + lift(u) - 0.4, 47.6], 0.09, col.white, PLAIN);
    // windows and brick wainscot along the south and east faces
    const wb = (us, v, nz) => band(us, v + nz * 0.05, nz, () => yLow, (u) => hAt(u, v) + 1.3, col.brick, BRICK);
    wb(w4.us, 46.0, 1);
    band(w4.us, 46.08, 1, (u) => hAt(u, 46) + 1.9, (u) => H4[1] + lift(u) - 0.7, col.glass, GLASS, 1.5);
    wb([77.3, 83.8], 28.4, 1);
    pane(83.6, 28.4, 77.6, 28.4, 20.0, H3[1] + lift(80) - 0.9, col.glass, GLASS, 1.5);
    // east gables: smooth metal over a storefront band and a red brick wainscot (C02, C03)
    for (const [v0, v1, u] of [[-30.4, SP0, 86.0], [SP0, SP1, E], [SP1, 5.0, 86.0], [5.0, 12.3, 84.0], [20.7, 28.4, 83.8]]) {
      Q([[u + 0.05, yLow, v0], [u + 0.05, yLow, v1], [u + 0.05, hAt(u, v1) + 1.3, v1], [u + 0.05, hAt(u, v0) + 1.3, v0]], col.brick, BRICK, [[v0, yLow], [v1, yLow], [v1, 99], [v0, 99]], 99, [1, 0, 0]);
      const g = Math.max(hAt(u, v0), hAt(u, v1));
      pane(u, v0 + 0.9, u, v1 - 0.9, g + 1.4, g + 3.9, col.glass, GLASS, 1.5, 0.08);
    }
    // entrance vestibule under the canopy: storefront and doors (C03)
    prism(new Float32Array([83.8, 12.3, 87.0, 12.3, 87.0, 20.7, 83.8, 20.7]), yLow, 22.6, col.metalL, METAL, col.roof, [3]);
    pane(87.0, 12.6, 87.0, 20.4, hAt(87, 16) - 0.1, 22.0, col.door, GRID, 1.3);
    // the tall box with its window grid (C02, C03)
    G.box(45.0, 55.0, 26.0, 41.5, -6.0, 6.0, col.metalL, METAL, col.roof);
    pane(55.0, -4.6, 55.0, 4.6, 33.8, 40.8, col.grid, GRID, 1.75);
    pane(53.8, 6.0, 46.2, 6.0, 34.6, 40.8, col.grid, GRID, 1.55);
  }

  // ================================================================ the lattice mast (north-east of the hall)
  {
    const cu = 38.0, cv = -30.5, h = 1.25, y0 = 27.0, y1 = 48.6, n = 7;
    const P = (i, j, y) => [cu + (i ? h : -h), y, cv + (j ? h : -h)];
    const legs = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const [i, j] of legs) beam(P(i, j, y0), P(i, j, y1), 0.16, col.steel);
    for (let k = 0; k <= n; k++) {
      const y = y0 + ((y1 - y0) * k) / n;
      for (let e = 0; e < 4; e++) beam(P(...legs[e], y), P(...legs[(e + 1) % 4], y), 0.07, col.steel);
      if (k < n) {
        const yb = y0 + ((y1 - y0) * (k + 1)) / n;
        for (let e = 0; e < 4; e++) {
          const a = legs[e], b = legs[(e + 1) % 4];
          beam(P(...a, y), P(...b, yb), 0.05, col.steel);
          beam(P(...b, y), P(...a, yb), 0.05, col.steel);
        }
      }
    }
    const H = 2.1, yt = y1 + 0.2;
    const T = (i, j, y) => [cu + (i ? H : -H), y, cv + (j ? H : -H)];
    for (let e = 0; e < 4; e++) { beam(T(...legs[e], yt), T(...legs[(e + 1) % 4], yt), 0.1, col.steel); beam(P(...legs[e], y1), T(...legs[e], yt), 0.08, col.steel); }
    beam([cu, y1, cv], [cu, y1 + 4.2, cv], 0.06, col.steel);
  }

  // ================================================================ entrance canopy on masts and tie rods (C03)
  const CY = [24.2, 23.8], CT = 0.6, CU = [84.0, 97.0], CV = [7.4, 21.4];
  {
    const [u0, u1] = CU, [v0, v1] = CV, [yi, yo] = CY, th = CT;
    const nTop = norm([(yi - yo) / (u1 - u0), 1, 0]);
    Q([[u0, yi, v0], [u1, yo, v0], [u1, yo, v1], [u0, yi, v1]], col.white, WING, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 0, nTop);
    Q([[u0, yi - th, v1], [u1, yo - th, v1], [u1, yo - th, v0], [u0, yi - th, v0]], col.soffit, PLAIN, null, 1, [-nTop[0], -nTop[1], 0]);
    wall(u1, v0, u1, v1, yo - th, yo, yo - th, yo, col.white, PLAIN);
    wall(u0, v0, u1, v0, yi - th, yi, yo - th, yo, col.white, PLAIN);
    wall(u1, v1, u0, v1, yo - th, yo, yi - th, yi, col.white, PLAIN);
    for (const v of [8.6, 20.2]) {
      const g = hAt(90.0, v), top = yi + 4.2;
      beam([90.0, g - 0.3, v], [90.0, top, v], 0.17, col.white, PLAIN);
      beam([89.4, top - 0.6, v], [90.6, top - 0.6, v], 0.06, col.white, PLAIN);
      beam([90.0, top - 0.1, v], [u1 - 0.3, yo, v], 0.03, col.white, PLAIN);
      beam([90.0, top - 0.1, v], [u0 + 0.3, yi, v], 0.03, col.white, PLAIN);
      beam([90.0, top - 0.1, v], [90.0, yi, v < 14 ? v1 - 0.4 : v0 + 0.4], 0.03, col.white, PLAIN);
    }
    for (const v of [v0 + 0.6, v1 - 0.6]) beam([93.6, hAt(93.6, v) - 0.3, v], [96.4, yo - th, v], 0.12, col.white, PLAIN);
    // the name band under the canopy edge, facing the lawn
    const su = 94.6, sv0 = 14.4 - SIGN_W / 2, ys = 21.6;
    Q([[su, ys, sv0 + SIGN_W], [su, ys, sv0], [su, ys + SIGN_H, sv0], [su, ys + SIGN_H, sv0 + SIGN_W]], col.white, SIGN,
      [[0, 0], [SIGN_W, 0], [SIGN_W, SIGN_H], [0, SIGN_H]], 0, [1, 0, 0]);
    Q([[su - 0.06, ys, sv0], [su - 0.06, ys, sv0 + SIGN_W], [su - 0.06, ys + SIGN_H, sv0 + SIGN_W], [su - 0.06, ys + SIGN_H, sv0]], col.metalL, PLAIN, null, 0, [-1, 0, 0]);
    for (const v of [sv0 + 0.8, sv0 + SIGN_W - 0.8]) beam([su - 0.03, ys + SIGN_H, v], [su - 0.03, yo - th + 0.05 + ((yi - yo) * (u1 - su)) / (u1 - u0), v], 0.025, col.metalL, PLAIN);
    // red glass spike sculpture on the lawn beside the entrance (C03)
    for (const [du, dv, h] of [[0, 0, 4.6], [0.7, 0.4, 3.6], [-0.5, 0.6, 3.1], [0.3, -0.7, 2.7], [-0.7, -0.3, 2.2]]) {
      const u = 96.0 + du, v = 3.0 + dv, g = hAt(u, v);
      G.cone(u, v, g - 0.1, g + h, 0.16, 4, col.red, PLAIN);
    }
  }

  // ================================================================ mesh and material
  const mesh = new THREE.Mesh(G.build(THREE), crcMaterial(ctx, THREE));
  mesh.position.set(OX, 0, OZ);
  mesh.rotation.y = Math.PI / 2 - AX;
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  mesh.name = 'crc';
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // ================================================================ collision (ids 'crc:...'): walls block, tops walk
  const c = ctx.collide, low = yLow - 2;
  const ring = (pts) => { const r = new Float32Array(pts.length); for (let i = 0; i < pts.length; i += 2) { const p = W(pts[i], pts[i + 1]); r[i] = p[0]; r[i + 1] = p[1]; } return r; };
  const box = (u0, v0, u1, v1, top, id, bottom = low) => c.addPolygon(ring([u0, v0, u1, v0, u1, v1, u0, v1]), { top, bottom, id: 'crc:' + id });
  if (osm) c.addPolygon(osm.ring, { holes: osm.holes || undefined, top: 18.0, bottom: low, id: 'crc:base' });
  if (deck) c.addPolygon(deck.ring, { holes: deck.holes || undefined, top: Y_DECK, bottom: low, id: 'crc:deck' });
  if (deck) box(-33.65, -39.9, 3.7, VN, Y_DECK, 'deck');
  for (const r of roofs) box(...r);
  c.addPolygon(ring(west), { top: 21.6, bottom: low, id: 'crc:west' });
  c.addPolygon(ring(south), { top: 21.2, bottom: low, id: 'crc:south' });
  box(-58, -36.6, -44.6, VN, 28.8, 'podium'); box(-44.6, VN - 0.6, 27.6, VN, 28.8, 'podium');
  box(-28.3, -39.75, -20.6, VN, 28.8, 'podium'); box(3.7, -39.75, 11.7, VN, 28.8, 'podium'); box(27.5, -36.5, 40.9, -29.3, 29.9, 'podium');
  for (const h of HOOD) box(h - 7.3, -39.75, h + 7.3, VN, 28.8, 'podium');
  box(11.4, VS, 51.3, 67.7, 30.5, 'south'); box(U1, 29.4, 51.3, VS, 30.5, 'south');
  box(83.8, 12.3, 87, 20.7, 22.6, 'vest');
  box(45, -6, 55, 6, 41.5, 'box'); box(77, -29.6, 83.4, -23.4, 35.6, 'tower');
  box(CU[0], CV[0], CU[1], CV[1], CY[0], 'canopy', CY[1] - CT);
  const post = (u, v, r, top, id) => { const p = W(u, v); c.addCircle(p[0], p[1], r, { top, bottom: low, id: 'crc:' + id, walkable: false }, 8); };
  for (const v of [8.6, 20.2]) post(90.0, v, 0.3, CY[0] + 4.2, 'mast');
  for (const v of [CV[0] + 0.6, CV[1] - 0.6]) post(93.8, v, 0.25, CY[1], 'strut');
  for (const u of steps(53.5, 75.5, 4)) post(u, 47.6, 0.2, 21.5, 'strut');
  post(96.0, 3.0, 0.9, hAt(96, 3) + 4.5, 'sculpture');
  post(38.0, -30.5, 1.6, 48.8, 'lattice');

  // Nothing grows under the entrance canopy, on the lawn strip in front of the east face or under the south overhang.
  ctx.treeless.push(ring([83.5, -32.0, 102.0, -32.0, 102.0, 30.0, 83.5, 30.0]), ring([51.0, 45.5, 77.6, 45.5, 77.6, 49.0, 51.0, 49.0]));
  return group;
}

// ------------------------------------------------------------------ material
function crcMaterial(ctx, THREE) {
  return ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform sampler2D uSign;
uniform vec3 uStone, uFascia, uMull, uWarm, uBrickD, uDeckOpen;
float crcIn(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float crcThin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float crcLines(float x, float period, float hw, float aa) { return crcThin(abs(fract(x / period + 0.5) - 0.5) * period, hw, aa); }`,
    fragmentMain: /* glsl */ `
{
  float k = vK.x, s = vK.y, t = vK.z, p = vK.w;
  float as = max(fwidth(s), 1e-4), at = max(fwidth(t), 1e-4);
  vec3 base = vColor;
  if (k < 0.5) {
    albedo = base * (0.95 + 0.07 * vnoise(vWorld.xz * 0.4 + vWorld.y * 0.3));
    emissive += uWarm * uNight * 0.35 * step(abs(p - 1.0), 0.5);   // lit soffits (p = 1; plain walls carry their top height)
  } else if (k < 1.5) {
    // silver metal panels: horizontal reveals, vertical joints, a light fascia at the top edge, base darker
    float rev = crcLines(t, 1.2, 0.03, at), jt = crcLines(s, 3.6, 0.025, as);
    float pan = hash2(vec2(floor(s / 3.6) + 31.0, floor(t / 1.2)));
    albedo = base * (0.95 + 0.06 * pan) * (1.0 - 0.16 * rev - 0.1 * jt) * mix(0.86, 1.04, smoothstep(10.0, 40.0, vWorld.y));
    albedo = mix(albedo, uFascia, crcIn(t, p - 0.55, p + 1.0, at));
  } else if (k < 2.5) {
    // red brick: coursing, white cast-stone bands at each floor and a coping at the top
    float row = floor(t / 0.2);
    float brk = hash2(vec2(floor(s / 0.42 + 0.5 * mod(row, 2.0)), row));
    float fine = min(1.0, 0.03 / at);
    albedo = base * (1.0 + (0.16 * brk - 0.08) * fine) * (1.0 - 0.18 * fine * crcLines(t, 0.2, 0.012, at));
    float band = crcIn(mod(t - 13.8, 4.4), 0.0, 0.42, at) * step(11.0, t);   // ... 22.6, 27.0 under the 28.8 coping
    albedo = mix(albedo, uStone, max(band, crcIn(t, p - 0.55, p + 1.0, at)));
  } else if (k < 3.5) {
    // glazing band: tinted glass, brighter toward the head, mullions every p; warm light at night
    float mull = crcLines(s, p, 0.05, as);
    vec2 cell = vec2(floor(s / p) + floor(vWorld.x * 0.37), floor(vWorld.y / 3.0));
    float h = hash2(cell);
    albedo = base * (0.8 + 0.25 * h) * (0.85 + 0.2 * clamp(t / 3.0, 0.0, 1.0)) + uHorizon * 0.05;
    albedo = mix(albedo, uMull, mull);
    float lit = step(hash2(vec2(floor(s / (p * 3.0)) + floor(vWorld.x * 0.37), floor(vWorld.y / 3.0)) + 3.0), 0.8);
    emissive += uWarm * uNight * lit * (0.3 + 0.1 * h) * (1.0 - mull);
  } else if (k < 4.5) {
    // standing-seam metal roof: ribs (across u on the main roof, across v on the rolled end), fading with distance
    float x = p < 0.5 ? s : t, ax = p < 0.5 ? as : at;
    albedo = base * (0.92 + 0.1 * fbm3(vWorld.xz * 0.05)) * (1.0 - 0.12 * min(1.0, 0.05 / ax) * crcLines(x, 0.6, 0.04, ax));
  } else if (k < 5.5) {
    // white curved wing roofs: broad seams
    albedo = base * (0.96 + 0.05 * vnoise(vWorld.xz * 0.2)) * (1.0 - 0.08 * crcLines(s, 2.4, 0.03, as));
  } else if (k < 6.5) {
    albedo = base * (0.9 + 0.2 * clamp(n.y + 0.5, 0.0, 1.0));
  } else if (k < 7.5) {
    // name band: dark letters on light metal, softly lit at night
    vec3 tx = pow(texture2D(uSign, vec2(s / ${SIGN_W.toFixed(1)}, t / ${SIGN_H.toFixed(2)})).rgb, vec3(2.2));
    albedo = tx;
    emissive += uWarm * uNight * 0.25 * tx;
  } else if (k > 8.5) {
    // parking deck. Top: concrete with stall lines. Faces (p = deck top): spandrels, dark open bands, brick piers.
    if (n.y > 0.5) {
      float row = mod(t + 78.3, 19.5);
      float stall = crcLines(s, 2.7, 0.05, as) * max(crcIn(row, 0.5, 5.8, at), crcIn(row, 13.7, 19.0, at));
      albedo = mix(base * (0.88 + 0.14 * vnoise(vWorld.xz * 0.15)), vec3(0.78), 0.7 * stall);
    } else {
      float d = p - t, open = max(crcIn(d, 1.4, 2.8, at), crcIn(d, 4.3, 5.9, at));
      float pier = crcIn(mod(s + 4.3, 8.6), 0.0, 1.3, as);
      vec3 c = mix(base * (0.9 + 0.1 * vnoise(vec2(s * 0.5, t * 2.0))), uDeckOpen * (0.8 + 0.4 * vnoise(vec2(s * 0.3, t))), open);
      float row = floor(t / 0.2);
      float brk = hash2(vec2(floor(s / 0.42 + 0.5 * mod(row, 2.0)), row));
      albedo = mix(c, uBrickD * (0.95 + 0.1 * brk * min(1.0, 0.03 / at)), pier);
      emissive += uWarm * uNight * 0.4 * open * (1.0 - pier);
    }
  } else {
    // big multi-pane windows: glass with a mullion and transom grid of pitch p
    float g = max(crcLines(s, p, 0.045, as), crcLines(t, p, 0.045, at));
    vec2 cell = vec2(floor(s / p) + floor(vWorld.x * 0.13), floor(t / p) + floor(vWorld.z * 0.13));
    float h = hash2(cell);
    albedo = base * (0.8 + 0.3 * h) + uHorizon * 0.06;
    albedo = mix(albedo, uMull, g);
    float lit = step(hash2(floor(vWorld.xz / 7.0) + floor(vWorld.y / 5.0) * 3.1 + 11.0), 0.85);
    emissive += uWarm * uNight * lit * (0.3 + 0.1 * h) * (1.0 - g);
  }
}`,
    uniforms: {
      uSign: { value: signTexture(THREE) },
      uStone: { value: ctx.look.linV('#D6D2C4') }, uFascia: { value: ctx.look.linV('#E4E6E6') },
      uMull: { value: ctx.look.linV('#C9CED2') }, uWarm: { value: new THREE.Vector3(1.0, 0.66, 0.34) },
      uBrickD: { value: ctx.look.linV('#8A4632') }, uDeckOpen: { value: ctx.look.linV('#2A2C2E') },
    },
  });
}

function signTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#C9CED2'; g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#B4BABF'; g.fillRect(0, 0, 1024, 6); g.fillRect(0, 122, 1024, 6);
  g.fillStyle = '#3A3F45';
  g.font = '600 62px Georgia, "Times New Roman", serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = '6px';
  g.fillText('CAMPUS RECREATION CENTER', 512, 68, 980);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

// ------------------------------------------------------------------ geometry builder (shared with stamps_field.js)
// Vertices carry position, normal, linear colour and aK = (kind, s, t, p). Faces are wound to agree with their normal.
export function geoBuilder() {
  const P = [], N = [], C = [], K = [], I = [];
  let nv = 0;
  const vert = (p, n, c, k, s, t, q) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); K.push(k, s, t, q); return nv++; };
  const face = (a, b, c, n) => {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (d < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  const G = {
    // Planar quad. st: per-corner [s, t] (default x + z, y), q: number or per-corner array, n: normal (else from points).
    quad(pts, c, k, st, q = 0, n) {
      if (!n) {
        const [a, b, d] = [pts[0], pts[1], pts[3]];
        n = norm([(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])]);
      }
      const ids = pts.map((p, i) => vert(p, n, c, k, st ? st[i][0] : p[0] + p[2], st ? st[i][1] : p[1], Array.isArray(q) ? q[i] : q));
      face(ids[0], ids[1], ids[2], n); face(ids[0], ids[2], ids[3], n);
    },
    // Smooth surface through a grid of points rows[j][i]; normals from central differences, turned toward `hint`.
    // s, t = the point's x and z (roof seams), q = parameter.
    surface(rows, hint, c, k, q = 0) {
      const nr = rows.length, nc = rows[0].length, base = nv, ns = [];
      const at = (j, i) => rows[Math.max(0, Math.min(nr - 1, j))][Math.max(0, Math.min(nc - 1, i))];
      for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) {
        const a = at(j, i + 1), b = at(j, i - 1), d = at(j + 1, i), e = at(j - 1, i);
        const du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dv = [d[0] - e[0], d[1] - e[1], d[2] - e[2]];
        let n = norm([du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]]);
        if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = [-n[0], -n[1], -n[2]];
        const p = rows[j][i];
        vert(p, n, c, k, p[0], p[2], q); ns.push(n);
      }
      for (let j = 0; j < nr - 1; j++) for (let i = 0; i < nc - 1; i++) {
        const a = base + j * nc + i, b = a + 1, d = a + nc, e = d + 1, m = ns[j * nc + i];
        face(a, b, e, m); face(a, e, d, m);
      }
    },
    // Horizontal polygon (ear clipping), facing up (or down).
    hpoly(ring, y, c, k, down = false) {
      const pts = [];
      for (let i = 0; i < ring.length; i += 2) pts.push([ring[i], ring[i + 1]]);
      const n = [0, down ? -1 : 1, 0], base = nv;
      for (const p of pts) vert([p[0], y, p[1]], n, c, k, p[0], p[1], 0);
      for (const [a, b, d] of earcut(pts)) face(base + a, base + b, base + d, n);
    },
    // Axis-aligned box (local frame); top colour null = open top.
    box(x0, x1, y0, y1, z0, z1, cs, ks, ct, kt = ROOF) {
      const S = (ax, az, bx, bz, nx, nz) => G.quad([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], cs, ks,
        [[0, y0], [Math.hypot(bx - ax, bz - az), y0], [Math.hypot(bx - ax, bz - az), y1], [0, y1]], y1, [nx, 0, nz]);
      S(x0, z0, x1, z0, 0, -1); S(x1, z0, x1, z1, 1, 0); S(x1, z1, x0, z1, 0, 1); S(x0, z1, x0, z0, -1, 0);
      if (ct) G.quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], ct, kt, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0, [0, 1, 0]);
    },
    // Square-section member from a to b (half width r), four sides, no caps.
    beam(a, b, r, c, k) {
      const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const e1 = norm([d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]);
      const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
      const off = (p, x, y) => [p[0] + (e1[0] * x + e2[0] * y) * r, p[1] + (e1[1] * x + e2[1] * y) * r, p[2] + (e1[2] * x + e2[2] * y) * r];
      const sq = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
      for (let i = 0; i < 4; i++) {
        const [x0, y0] = sq[i], [x1, y1] = sq[(i + 1) % 4];
        const n = norm([e1[0] * (x0 + x1) + e2[0] * (y0 + y1), e1[1] * (x0 + x1) + e2[1] * (y0 + y1), e1[2] * (x0 + x1) + e2[2] * (y0 + y1)]);
        G.quad([off(a, x0, y0), off(a, x1, y1), off(b, x1, y1), off(b, x0, y0)], c, k, null, 0, n);
      }
    },
    // Upright tapered tube (sides only, smooth normals).
    cyl(x, z, y0, y1, r0, r1, sides, c, k) {
      const tilt = (r0 - r1) / Math.max(0.01, y1 - y0);
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
        const n0 = norm([Math.cos(a0), tilt, Math.sin(a0)]), n1 = norm([Math.cos(a1), tilt, Math.sin(a1)]);
        const q = [vert([x + Math.cos(a0) * r0, y0, z + Math.sin(a0) * r0], n0, c, k, a0 * r0, y0, 0), vert([x + Math.cos(a1) * r0, y0, z + Math.sin(a1) * r0], n1, c, k, a1 * r0, y0, 0),
          vert([x + Math.cos(a1) * r1, y1, z + Math.sin(a1) * r1], n1, c, k, a1 * r0, y1, 0), vert([x + Math.cos(a0) * r1, y1, z + Math.sin(a0) * r1], n0, c, k, a0 * r0, y1, 0)];
        const nm = norm([Math.cos((a0 + a1) / 2), tilt, Math.sin((a0 + a1) / 2)]);
        face(q[0], q[1], q[2], nm); face(q[0], q[2], q[3], nm);
      }
    },
    // Cone / pyramid (sides only); y1 under y0: it hangs point down.
    cone(x, z, y0, y1, r, sides, c, k) {
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, am = (a0 + a1) / 2;
        const p0 = [x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r];
        const n = norm([Math.cos(am), r / (y1 - y0 || 0.01), Math.sin(am)]);
        face(vert(p0, n, c, k, 0, y0, 0), vert(p1, n, c, k, 0, y0, 0), vert([x, y1, z], n, c, k, 0, y1, 0), n);
      }
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
    get tris() { return I.length / 3; },
  };
  return G;
}

// Ear clipping for a simple polygon ([[x, z], ...], any winding) -> [[a, b, c], ...].
export function earcut(pts) {
  const n = pts.length, idx = [...Array(n).keys()], out = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; }
  const sg = area > 0 ? 1 : -1;
  const cross = (a, b, c) => ((pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c][0] - pts[a][0])) * sg;
  const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 5000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cross(a, b, c) <= 1e-9) continue;
      let ok = true;
      for (const q of idx) if (q !== a && q !== b && q !== c && inTri(q, a, b, c)) { ok = false; break; }
      if (!ok) continue;
      out.push([a, b, c]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}
