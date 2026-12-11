// Ponce City Market, its block, Ponce de Leon Avenue and Briarcliff Plaza. Built with the region (src/regions/eastside.js); contract:
// LANDMARKS in src/regions/downtown.js. The meshes share one material (ponce_kit.js): the market (+ its fences), what stands round it,
// the avenue, the Plaza Theatre, and the food hall inside, which is drawn only from near by.
import * as THREE from 'three';
import { kit, CO, SI, OX, OZ } from './ponce_kit.js';
import { market } from './ponce_market.js';
import { hall } from './ponce_hall.js';
import { roof, block } from './ponce_block.js';
import { avenue } from './ponce_ave.js';
import { plaza, lift } from './ponce_plaza.js';

export const meta = {
  key: 'es_ponce', name: 'Ponce City Market', anchor: [2915, 150], replaces: ['ponce_krog'], keepNames: true,
  osmIds: ['w184803195', 'w335151383', 'w223977988', 'w1365544414', 'w269992060', 'w1139043884', 'w183666531', 'w741961703', 'w741961704', 'w182531217',   // the market, its tower, shed and terrace; Signal House, 619, the shops, 725, the grocery, the Ford lofts
    'w1139043885', 'w208170014', 'w208170018', 'w181548370', 'w181548374', 'w181548369', 'w208170016', 'w208170017', 'w183668716', 'w219554150', 'w181972252', 'w181972257', 'w181972253', 'w44600187',
    'w208126200', 'w208127208', 'w208126822', 'w208126821', 'w208127207', 'w208127206',   // the last: an empty lot since 2024
    'w208130993', 'w208130996', 'w208130997', 'w208131002'],   // Briarcliff Plaza
  facts: ['Built in 1926 as a warehouse and store', 'Reopened in 2014 with a food hall and offices', 'A bridge leads from its terrace to the BeltLine'],
  names: [   // what OpenStreetMap leaves without a name
    { name: 'Clermont Hotel', sub: 'Hotel of the 1920s, radio tower on the roof', ring: [3308.2, 118.2, 3344.6, 118.2, 3344.6, 153.6, 3329.6, 153.6, 3329.6, 132.6, 3308.2, 132.6] },
    { name: 'Scout', sub: 'Apartments', ring: [2757, 213, 2812.4, 217, 2810.8, 236, 2780.4, 233.7, 2778.8, 254, 2754.6, 252.2] },
    { name: 'Midtown Place', sub: 'Shopping centre', ring: [2948, -24.6, 2954.4, 4, 2964, 6.4, 2964.8, 12.6, 2933.8, 20.6, 2906.8, 25.2, 2897.6, -14.4] },
    { name: 'Briarcliff Plaza', sub: '1939 shopping centre', ring: [4100.6, 131.2, 4137.2, 130.8, 4137.2, 175, 4100.6, 175] },
    { name: 'Briarcliff Plaza', sub: '1939 shopping centre', ring: [4025, 105.4, 4048.8, 105.4, 4048.6, 161, 4025.4, 161] },
  ],
};

// The hall's floor lies a hand's breadth over the old ground: that goes down under it (nodes well inside the walls only).
export function grade(T) {
  for (let j = 0; j < 10; j++) for (let i = 0; i < 22; i++) {
    const x = 2845 + i * 5, z = 160 + j * 5, a = (x - OX) * CO + (z - OZ) * SI, b = (z - OZ) * CO - (x - OX) * SI, k = Math.round((z - T.z0) / T.dx) * T.nx + Math.round((x - T.x0) / T.dx);
    if (a > 20 && a < 150 && b > 7 && b < 37) T.H[k] = Math.min(T.H[k], -10.4);
  }
  // the Clermont's forecourt is level up to the door; the grid draws it down towards the cellar behind
  for (let z = 110; z <= 120; z += 5) for (let x = 3310; x <= 3340; x += 5) T.H[Math.round((z - T.z0) / T.dx) * T.nx + Math.round((x - T.x0) / T.dx)] = 4.75 + (x - 3310) * .008;
  // level ground before the Plaza Theatre's row, and a little before the diner
  for (let z = 115; z <= 130; z += 5) for (let x = 4065; x <= 4140; x += 5) T.H[Math.round((z - T.z0) / T.dx) * T.nx + Math.round((x - T.x0) / T.dx)] = 26.18 + (x - 4098) * .006;
}

// the plaza is written over level 0: its colliders go up with it
const lifted = (ctx) => {
  const c = ctx.collide, o = (q, x) => ({ ...q, top: q.top + lift(x), bottom: q.bottom + lift(x) });
  return Object.create(ctx, { collide: { value: { addPolygon: (r, q) => c.addPolygon(r, o(q, (r[0].length ? r[0] : r)[0])), addCircle: (x, z, r, q) => c.addCircle(x, z, r, o(q, x)) } } });
};

let room = null;
export async function build(ctx) {
  const g = new THREE.Group();
  // what the lidar took for trees within 1.8 m of these walls are the walls themselves (40 m "trees" along the market's fronts)
  for (const id of meta.osmIds) {
    const r = ctx.world.byId.get(id)?.ring; if (!r) continue;
    for (let i = 0, n = r.length; i < n; i += 2) {
      const a = r[i], b = r[i + 1], c = r[(i + 2) % n], d = r[(i + 3) % n], l = Math.hypot(c - a, d - b) || 1, u = (c - a) / l * 1.8, v = (d - b) / l * 1.8;
      ctx.treeless.push(Float32Array.of(a - u + v, b - v - u, c + u + v, d + v - u, c + u - v, d + v + u, a - u - v, b - v + u));
    }
  }
  for (const [key, parts] of [['es_ponce', [market, roof]], ['es_ponce_block', [block]], ['es_ponce_ave', [avenue]], ['es_ponce_plaza', [plaza]], ['es_ponce_hall', [hall]]]) {
    const up = parts[0] === plaza, W = kit(up ? lifted(ctx) : ctx, key);
    for (const f of parts) await f(W, ctx);
    const m = W.done(); g.add(m);
    if (up) for (const { geometry: q } of m.children) { const p = q.attributes.position.array; for (let i = 0; i < p.length; i += 3) p[i + 1] += lift(p[i]); q.computeBoundingSphere(); q.computeBoundingBox(); }
    if (parts[0] === hall) { room = m; ctx.uncastShadow?.(m.children[0]); }
    await W.breathe();
  }
  return g;
}

// the hall is seen only through its doors or from inside
export function update(dt, ctx) {
  const p = ctx.camera.position, x = p.x - OX, z = p.z - OZ, a = x * CO + z * SI, b = z * CO - x * SI;
  room.visible = a > 10 && a < 135 && b > -32 && b < 78 && p.y < 12;
}
