// Krog Street between Irwin Street and Edgewood Avenue: the food hall (outside krog_market.js, inside krog_hall.js), the stove
// works and the newer buildings of the street (krog_street.js), and those beside the BeltLine (krog_trail.js).
// Contract of a region's landmark: LANDMARKS in src/regions/downtown.js.
import * as THREE from 'three';
import { writer, pts } from './krog_kit.js';
import { market, X, F, N, S, WIDE, DOORS } from './krog_market.js';
import { hall } from './krog_hall.js';
import { street } from './krog_street.js';
import { trail, level } from './krog_trail.js';

export const meta = {
  key: 'es_krog', name: 'Krog Street Market', anchor: [3076, 1990], keepNames: true, replaces: ['ponce_krog'],
  osmIds: ['r5413435', 'w287287318', 'w211061297', 'w1139043893', 'w218549887', 'w429537633', 'w738377168', 'w738377169', 'w738377170', 'w1396654871', 'w1396654874', 'w1396654875', 'r11742136', 'w1390483461', 'w1390483462', 'w1390483463', 'w1396654868', 'w1396654867'],
};

// Lowers the ground under the hall's floor and where the bank of 2018 has gone (krog_trail.js); only inside this file's own buildings and plazas.
export function grade(T) {
  const put = (i, j, y) => { const k = j * T.nx + i; if (T.H[k] > y) T.H[k] = y; }, I = (x) => Math.round((x - T.x0) / T.dx), J = (z) => Math.round((z - T.z0) / T.dx);
  for (let z = 1940; z <= 2020; z += 5) for (let x = 3060; x <= 3100; x += 5) if (x > X(2.5, z) && x < X(WIDE + 2, z)) put(I(x), J(z), z > 2017 ? 17.3 : x > X(WIDE - 2, z) ? 17.2 : 16.9);
  for (let z = 1905; z <= 2230; z += 5) for (let x = 2925; x <= 2980; x += 5) put(I(x), J(z), level(x, z));
}

// Where no tree stands any more: the halls, the passages and the patios.
const OPEN = ['3055.5,1915 3092,1921 3092,1936 3104,1936 3104,2027 3056,2027', '3001,1901 3048,1901 3043,1944 3048,1944 3046.5,2042 3046.5,2090 2976,2087 2986,2027 2979,2026 2982,2010 2986,2010 2996,1943', '3062,2028 3103,2027 3103,2108 3067,2108', '2929,1897 2983,1896 2977,1930 2967,1992 2983,1998 2981,2012 2970,2012 2951,2142 2936,2232 2908,2236 2921,2142 2944,2000 2936,1990 2916,1968',
  '3066,2120 3108,2113 3114,2166 3118,2190 3074,2206', '2966,2099 3050,2092 3060,2208 2966,2232', '2840,1984 2866,1964 2885,1964 2910,1986 2903,2143 2836,2141'];
let parts = null;
export async function build(ctx) {
  const W = writer(ctx, 'es_krog'), g = new THREE.Group();
  for (const R of OPEN) ctx.treeless.push(Float32Array.from(pts(R).flat()));
  await market(W); await W.breathe();
  await street(W); await W.breathe();
  await trail(W); await W.breathe();
  await hall(W); await W.breathe();
  W.part('shut');   // dark doorways while the hall is not drawn
  W.quad([X(DOORS.north[1], N), F, N + .44], [X(DOORS.north[0], N), F, N + .44], [X(DOORS.north[0], N), 20.4, N + .44], [X(DOORS.north[1], N), 20.4, N + .44], '#1d1712');
  W.quad([X(DOORS.south[0], S), F, S - .44], [X(DOORS.south[1], S), F, S - .44], [X(DOORS.south[1], S), 20.1, S - .44], [X(DOORS.south[0], S), 20.1, S - .44], '#1d1712');
  { const [a, b] = DOORS.krog, x = (z) => X(.44, z); W.quad([x(a), F, a], [x(b), F, b], [x(b), 20.5, b], [x(a), 20.5, a], '#1d1712'); }
  parts = W.finish();
  for (const [name, m] of Object.entries(parts)) { g.add(m); if (name !== 'air' && name !== 'hall' && name !== 'shut') ctx.castShadow(m); }
  return g;
}

// The hall is drawn from 45 m round the building on (its doors stand open); from further off they are dark.
export function update(dt, ctx) {
  if (!parts) return;
  const p = ctx.camera.position, d = Math.hypot(Math.max(3056 - p.x, 0, p.x - 3104), Math.max(N - p.z, 0, p.z - S)), near = d < 45 && p.y < 40;
  parts.hall.visible = near; parts.shut.visible = !near;
}
