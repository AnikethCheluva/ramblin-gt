// Bunger-Henry Building (1964): three storeys of white precast fins on an arcade of chamfered concrete piers, over a
// low brick terrace beside Tech Walkway. Photos: Wikimedia Commons, Category:Bunger-Henry_Building; aerial.
// Storey count from the photos; metres inferred from it. The west stair annex is two storeys by its aerial lean.
import { halls, STYLE, PRECAST, METAL, rect, ccw, inset } from './_halls.js';

export const meta = {
  key: 'bunger_henry',
  name: 'Bunger-Henry Building',
  // the building, then the mapped steps and path that the terrace stair replaces
  osmIds: ['w43332735', 'w43674729', 'w788056176'],
  keepNames: true,
  anchor: [-86, -108],
  facts: ['Opened in 1964', 'Home of Chemical and Biomolecular Engineering for decades', 'White precast fins shade every window'],
};

const WHITE = '#D9D6CE', BRICK_HEX = '#A9674F';
const S = {
  grid: STYLE({ wall: WHITE, surf: PRECAST, bay: 5.4, sh: 3.9, n: 3, w: 1.42, gap: 0.24, sill: 1.25, head: 3.45, sp: 0.75, mull: 0, corner: 0.9, glass: '#33404B', trim: '#7E878C' }),
  white: STYLE({ wall: WHITE, surf: PRECAST }),
  shade: STYLE({ wall: '#C9C5BB', surf: PRECAST }),
  core: STYLE({ wall: BRICK_HEX, bay: 5.4, sh: 4.3, n: 1, w: 2.2, sill: 0.1, head: 3.3, frame: 0.07, mull: 1.1, trim: '#3A3D3F', glass: '#26313A', lit: 0.6 }),
  brick: STYLE({ wall: BRICK_HEX }),
  annex: STYLE({ wall: WHITE, surf: PRECAST, bay: 8, sh: 4.1, n: 1, w: 0.9, sill: 0.8, head: 3.3, frame: 0.06 }),
  concrete: STYLE({ wall: '#C2BCAF', surf: PRECAST }),
  metal: STYLE({ wall: '#B9BEC2', surf: METAL }),
  louvre: STYLE({ wall: BRICK_HEX, bay: 8, sh: 3, n: 1, w: 4.5, sill: 0.8, head: 2.4, mull: 0.3, trim: '#8E9296', glass: '#5B6165', lit: 0 }),
};

export async function build(ctx) {
  const h = halls(ctx, meta.key);
  const FL = 4.55, A1 = FL + 4.3, TOP = A1 + 3 * 3.9, ROOF_Y = TOP + 0.2, LOW = -1;      // arcade floor (5 cm over the mapped ground at 4.5), its head, the fascia
  // outer wall line (OSM, squared up), clockwise seen from above from the north-west corner
  const c = [[-108.5, -140.8], [-60.7, -140.4], [-61.2, -75.1], [-109.1, -75.6]], ring = c.flat();
  const core = inset(ring, 2.5);

  // ---- arcade: slab, brick and glass core, square piers with 45 degree heads
  const deck = inset(ring, 0.12);                                                         // behind the faces of the piers
  h.prism(deck, LOW, FL, S.concrete); h.roof(deck, FL, { h: 0, hex: '#C6C0B4' });
  h.collide(deck, FL, LOW);
  h.prism(core, FL, A1, S.core);
  h.collide(core, A1, LOW);
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round((L - 1.8) / 5.4), P = 0.75, H = 0.62, HY = 0.95;
    h.slab(a, b, 0, L, A1 - 0.55, A1, -0.75, 0, S.white, 't');                                // edge beam
    for (const r of h.ribs(a, b, n, LOW, A1 - 0.55, P, P, S.white, -P)) h.collide(r, A1, LOW, { walkable: false });
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = uz, nz = -ux;
    for (let j = 0; j <= n; j++) {                                                        // chamfers under the beam
      const s = Math.min(L - P, Math.max(0, (L * j) / n - P / 2));
      for (const [e, d] of [[s, -1], [s + P, 1]]) {
        if (e < 0.1 || e > L - 0.1) continue;
        const Q = (t, y, o) => [a[0] + ux * (e + d * t) + nx * o, y, a[1] + uz * (e + d * t) + nz * o];
        const y0 = A1 - 0.55 - HY, y1 = A1 - 0.55, q = [Q(0, y0, 0), Q(H, y1, 0), Q(0, y1, 0)];
        h.use(S.white);
        h.quad([q[0], q[1], q[2], q[2]], [nx, 0, nz], [[0, 0], [H, HY], [0, HY], [0, HY]]);
        const k = Math.hypot(H, HY);
        h.quad([Q(0, y0, 0), Q(H, y1, 0), Q(H, y1, -P), Q(0, y0, -P)], [(d * ux * HY) / k, -H / k, (d * uz * HY) / k], [[0, 0], [k, 0], [k, P], [0, P]]);
      }
    }
  }
  // the west bays north of the stair annex are cut into the hill: brick between the piers
  h.slab(c[3], c[0], 33, 64.6, FL - 0.1, A1 - 0.5, -0.6, -0.2, S.brick, 'tb');
  h.collide(rect(-108.7, -108.2, -140.2, -108.8), A1, LOW);

  // ---- three storeys of grid
  h.use(S.white); h.cap(ring, A1, false);
  h.prism(ring, A1, TOP, S.grid);
  h.prism(ring, TOP, TOP + 0.8, S.white);
  h.roof(ring, ROOF_Y, { h: 0.6, cope: '#C4BFB4', hex: '#D3D1CA' });
  h.collide(ring, ROOF_Y, A1);
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round((L - 1.8) / 5.4), bay = (L - 1.8) / n;
    const pitch = ((1.42 + 0.24) / 5.4) * bay, sunny = i === 1 || i === 3;                 // east and west get the eyebrow fins
    for (let f = 0; f < 3; f++) {
      const y = A1 + f * 3.9;
      for (let j = 0; j < n; j++) {
        const s = 0.9 + bay * (j + 0.5);
        for (let m = -1.5; m < 2; m++) h.slab(a, b, s + m * pitch - 0.07, s + m * pitch + 0.07, y + 0.55, y + 3.6, 0, 0.6, S.shade, 'tb');   // 14 cm wide: no caps
        if (sunny) h.slab(a, b, s - 1.5 * pitch, s + 1.5 * pitch, y + 2.8, y + 2.9, 0, 0.55, S.shade, 'se');   // one shelf through the four fins
      }
      h.slab(a, b, 0, L, y + 3.72, y + 3.9, 0, 0.14, S.white);                            // floor line
    }
  }

  // ---- penthouse: brick and louvres, ribbed metal upper part
  h.block(rect(-98, -74, -136, -88), ROOF_Y, ROOF_Y + 3, S.louvre, { h: 0.3 });
  const up = rect(-94, -78, -126, -98);
  h.block(up, ROOF_Y + 3, ROOF_Y + 6, S.metal, { h: 0.2, cope: '#AEB3B6', hex: '#C9CBCB' });

  // ---- west stair annex and its link
  const annex = ccw([-117.2, -99.4, -117.2, -96.2, -125.7, -96.3, -125.6, -108.8, -117.1, -108.7]);
  h.block(annex, LOW, A1 + 3.9, S.annex, { v0: FL, hex: '#D3D1CA' });
  h.block(rect(-117.2, -108.9, -105.5, -99.3), LOW, A1 + 3.3, S.white, { h: 0.3, hex: '#D3D1CA' });

  // ---- terrace: paving, the wide stair on the mapped path, brick walls and planted beds down to the walkways. The
  // mapped steps from Tech Walkway (z -109) pass between the two east beds.
  const paving = (r) => h.block(r, LOW, FL - 0.12, S.concrete, { h: 0, hex: '#C6C0B4' });
  paving(rect(-97, -59.5, -76, -70.4));
  h.solid(rect(-97, -73, -70.4, -70), LOW, FL + 0.55, S.brick);
  h.stair([-65.5, -70.4], [-73, -70.4], FL - 0.12, 1.5, S.concrete);
  const bed = (x0, x1, z0, z1) => h.block(rect(x0, x1, z0, z1), LOW, FL + 0.4, S.brick, { h: 0.12, cope: BRICK_HEX, hex: '#59713C' });
  bed(-65.5, -55.4, -70.4, -69);
  bed(-59.5, -55.4, -106.2, -70.4);
  bed(-59.5, -55.4, -139.5, -111.2);
  ctx.treeless.push(new Float32Array(rect(-110, -53, -141.5, -64)));
  return h.finish();
}
