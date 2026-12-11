// The detailed regions: which rectangle [x0, z0, x1, z1] (metres) belongs to which. RECTS[n] is region n everywhere: in
// src/regions/regions.js, and in what the first run of ground.js and buildings.js keeps apart for it (`far[n]`).
import { RECT as DOWNTOWN } from './downtown.data.js';
import { RECT as EASTSIDE } from './eastside.data.js';

export const RECTS = [DOWNTOWN, EASTSIDE], KEYS = ['downtown', 'eastside'];
export const inside = (r, x, z) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
export const regionOf = (x, z) => { for (let n = 0; n < RECTS.length; n++) if (inside(RECTS[n], x, z)) return n; return -1; };   // -1: the campus' own
