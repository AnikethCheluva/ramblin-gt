// Downtown seen from the campus (1.7 to 2.2 km south-south-east, on the Peachtree ridge): the towers of skyline_towers.js,
// which stay when the player gets there, and a far picture of the SkyView wheel, which rests while downtown's own turns.
import { K, kit, rect, circle, ccw } from './skyline.js';
import { IDS, towers } from './skyline_towers.js';
import { plan } from './skyline_plans.js';

export const meta = {
  key: 'skyline_downtown',
  name: 'Downtown skyline',
  osmIds: [...IDS, 'w1292668916'],   // and SkyView Atlanta
  keepNames: true,
  anchor: [900, 1600],
  facts: [
    'Westin Peachtree Plaza, 220 m glass cylinder (1976)',
    'Truist Plaza 256 m, 191 Peachtree 235 m',
    'Hyatt Regency\'s blue Polaris dome (1967)',
    'SkyView Atlanta, 61 m Ferris wheel (2013)',
  ],
  names: [{ name: 'The Westin Peachtree Plaza', sub: '73 floors, 220 m, 1976', ring: plan('o95') }],
};

let mesh = null, still = 0;   // the indices before the wheel's

export async function build(ctx) {
  const { THREE } = ctx;
  const k = kit(ctx), { style, box, beam, seat, Y } = k;
  const treeless = (r) => ctx.treeless && ctx.treeless.push(new Float32Array(r));
  towers(ctx, k);
  still = k.count;
  // no trees on the streetcar's track east of downtown's own region (Edgewood and Auburn Avenue, Jackson Street)
  for (const r of [rect(1400, 2112, 2232, 2249), rect(1400, 2105, 2107, 2121), rect(2105, 2131, 2107, 2249)]) treeless(r);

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

  mesh = k.mesh('skyline_downtown');
  ctx.castShadow(mesh);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

export function update(dt, ctx) {
  const n = ctx.downtown?.shown ? still : Infinity;
  if (mesh.geometry.drawRange.count !== n) mesh.geometry.setDrawRange(0, n);
}
