// Jesse W. Mason Building (civil engineering): a six-level precast tower on an open ground floor at the east end, a
// long two-storey wing to the west and a link between them. Photos: Wikimedia Commons, Category:Jesse_W._Mason_Building;
// the split of the outline comes from roof shadows in the aerial, metres from storey counts.
import { halls, STYLE, PRECAST, rect, ccw, inset } from './_halls.js';

export const meta = {
  key: 'mason',
  name: 'Jesse W. Mason Building',
  osmIds: ['w179223077'],
  keepNames: true,
  anchor: [-90, -212],
  facts: ['Home of Civil and Environmental Engineering', 'A six-level tower beside a two-storey laboratory wing'],
};

const CREAM = '#CFC9BB';
const win = { wall: CREAM, surf: PRECAST, n: 5, w: 0.52, gap: 0.18, glass: '#3F5F66', trim: '#8F8B80', frame: 0.04 };
const S = {
  tower: STYLE({ ...win, bay: 4.3, sh: 4, sill: 1.05, head: 2.75, corner: 1.1 }),
  low: STYLE({ ...win, bay: 4.3, sh: 4, sill: 1.05, head: 2.75, corner: 1.9 }),
  plain: STYLE({ wall: CREAM, surf: PRECAST }),
  rib: STYLE({ wall: '#D6D0C3', surf: PRECAST }),
  core: STYLE({ wall: '#8A5045', bay: 6, sh: 4, n: 1, w: 2.4, sill: 0.1, head: 2.9, frame: 0.06, mull: 1.2, trim: '#3A3D3F', glass: '#26313A', lit: 0.6 }),
  slot: STYLE({ wall: CREAM, surf: PRECAST, bay: 2.4, sh: 24, n: 1, w: 1.3, sill: 4.5, head: 23.2, mull: 0.65, glass: '#3F5F66', trim: '#8F8B80', lit: 0.6 }),
  wingUp: STYLE({ ...win, w: 0.62, gap: 0.22, bay: 5.5, sh: 4.2, sill: 1.0, head: 2.7 }),
  panel: STYLE({ wall: '#8A5045' }),
  door: STYLE({ wall: '#8A5045', bay: 5.5, sh: 4.3, n: 1, w: 3, sill: 0.05, head: 2.7, frame: 0.07, mull: 1, trim: '#3A3D3F', glass: '#26313A', lit: 0.8 }),
};

export async function build(ctx) {
  const h = halls(ctx, meta.key), FL = 9.5, LOW = 5;
  const white = { hex: '#D9D7D0', cope: '#BDB7A9' };

  // ---- east tower: open ground level on columns round a brick core, five storeys, the lowest one 0.8 m proud
  const A = FL + 4, TOP = A + 20, c = [[-99.7, -226], [-76.7, -225.4], [-77.5, -197.2], [-100.4, -197.9]], T = c.flat();
  const proud = inset(T, -0.8), core = inset(T, 4.6);
  h.prism(core, LOW, A, S.core, FL); h.collide(core, A, LOW);
  h.use(S.plain); h.cap(proud, A - 0.5, false);
  h.prism(proud, A - 0.5, A, S.plain);
  h.prism(proud, A, A + 4, S.low);
  h.roof(proud, A + 3.9, { h: 0.1, t: 0.79, cope: '#C3BDAF', hex: CREAM });
  h.collide(proud, A + 4, A - 0.5);
  h.prism(T, A + 4, TOP, S.tower);
  h.prism(T, TOP, TOP + 1.2, S.plain);
  h.roof(T, TOP + 0.6, { h: 0.6, ...white });
  h.collide(T, TOP + 0.6, A);
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.round((L - 2.2) / 4.3), bay = (L - 2.2) / n;
    for (let j = 0; j <= n; j++) {
      const s = 1.1 + j * bay;
      h.slab(a, b, s - 0.22, s + 0.22, A + 4, TOP + 0.4, 0, 0.14, S.rib);                        // pilasters between the bays
      h.slab(a, b, s - 0.22, s + 0.22, A - 0.5, A + 4.6, 0.8, 1.0, S.rib);
      const k = Math.min(L - 0.4, Math.max(0.4, j ? (j < n ? s : L) : 0));                      // corner columns sit at the corners, clear of the path
      const col = h.slab(a, b, k - 0.4, k + 0.4, LOW, A - 0.5, -0.8, 0, S.plain);
      h.collide(col, A - 0.5, LOW, { walkable: false });
    }
    h.slab(a, b, -0.05, L + 0.05, TOP + 0.4, TOP + 1.2, 0, 0.3, S.rib);                          // cornice
  }
  // stair towers with a glass slot: the north-west corner (towards the link) and the south side
  const penthouse = { h: 0.3, t: 0.2, ...white };
  h.block(rect(-104.4, -99.4, -224.4, -218.6), LOW, TOP + 1.8, (i) => (i === 0 ? S.slot : S.plain), { v0: FL, ...penthouse });
  h.block(rect(-90.5, -86, -198, -194.6), LOW, TOP + 1.8, (i) => (i === 2 ? S.slot : S.plain), { v0: FL, ...penthouse });
  ctx.treeless.push(new Float32Array(rect(-91.5, -85, -199, -193.6)), new Float32Array(rect(-105.4, -98.4, -225.4, -217.6)));   // both stand outside the mapped outline
  for (const p of ctx.world.props) if (p.x > -91 && p.x < -85.5 && p.z > -198.5 && p.z < -194) p.z = -192.8;   // a mapped bike rack, now in front of the south tower
  h.solid(rect(-92, -84, -217, -206), TOP + 0.6, TOP + 3.2, S.plain);

  // ---- two-storey link and west wing: brick panels between precast pilasters, window groups above
  const link = ccw([-124.4, -220, -106.9, -219.5, -101.5, -219.4, -101.5, -204.9, -103.6, -194.1, -114.7, -194.3, -117.1, -198.9, -117.3, -205.4, -124.9, -205.6]);
  const cw = [[-158.6, -252.6], [-123.6, -251.8], [-125.2, -192.1], [-160.3, -193.1]], wing = cw.flat(), M = FL + 4.3, R = FL + 8.5;
  for (const [r, doorEdges] of [[link, [0, 4]], [wing, [1]]]) {
    h.prism(r, LOW, M, S.panel);
    h.prism(r, M, R, S.wingUp);
    h.prism(r, R, R + 0.5, S.plain);
    h.roof(r, R, { h: 0.5, ...white });
    h.collide(r, R, LOW);
    for (let i = 0; i < r.length / 2; i++) {
      const j = (i + 1) % (r.length / 2), a = [r[i * 2], r[i * 2 + 1]], b = [r[j * 2], r[j * 2 + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 5) continue;
      const n = Math.max(1, Math.round(L / 5.5)), bay = L / n;
      h.ribs(a, b, n, LOW, R, 0.7, 0.25, S.rib);
      h.slab(a, b, 0, L, M - 0.35, M, 0, 0.16, S.rib);
      h.slab(a, b, 0, L, R - 0.1, R + 0.5, 0, 0.35, S.rib);
      if (doorEdges.includes(i)) {
        const d = Math.floor(n / 2) * bay, p = (s) => [a[0] + ((b[0] - a[0]) * s) / L + (b[1] - a[1]) / L * 0.12, a[1] + ((b[1] - a[1]) * s) / L - (b[0] - a[0]) / L * 0.12];
        h.facade(p(d + 0.4), p(d + bay - 0.4), FL - 0.2, M - 0.4, S.door);
        h.collide(h.slab(a, b, d, d + bay, FL + 3, FL + 3.25, 0.3, 2.4, S.rib), FL + 3.25, FL + 3);   // flat canopy
      }
    }
  }
  // small stair enclosures at the wing's north and south ends
  for (const r of [rect(-155, -148.6, -256, -252.6), rect(-156.8, -150.6, -193, -189.5)]) { h.block(r, LOW, FL + 4.3, S.plain, { h: 0.2, ...white }); ctx.treeless.push(new Float32Array(r)); }

  return h.finish();
}
