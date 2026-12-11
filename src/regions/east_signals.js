// The east side's traffic signals: the City of Atlanta's list (Signalized_Intersections layer, read 2026-12-10) and OSM's nodes,
// made into sites and run by src/downtown/traffic.js, like downtown's.
import { build as signals } from '../downtown/traffic.js';

// x, z (m), flags: 1 leading walk, 2 all-way walk, 16 audible buttons, 32 a beacon over a crosswalk (HAWK)
export const CITY = [2939,143,0,2911,390,0,3000,392,0,2640,106,32,3259,94,32,4026,91,32,2720,1885,0,2728,1474,0,3096,2340,2,4145,619,0,3497,391,0,3581,712,0,3450,94,0,2741,390,0,2741,126,0,2732,1183,0,3111,117,0,3861,92,17,2650,-784,16,4146,396,0,4147,91,16,4148,-85,1,3978,-854,1,3129,-784,1,3865,1997,0,3070,2216,0,2711,2252,0,2583,-535,1,3651,1439,0,4109,1339,0,3572,92,16,3573,-85,0,2447,108,0,2412,-782,32,3227,853,0,3235,390,32];
export const meta = { key: 'es_signals', name: 'East side traffic signals', osmIds: [] };
let lamps = null;
export async function build(ctx) { lamps = await signals(ctx, { city: CITY, id: 'es' }); return null; }
export function update(dt, ctx) { lamps?.(dt, ctx); }
