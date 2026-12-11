// Downtown, the detailed region south of the campus. The engine is regions.js; here is what is special about it.
import { FILE, RECT } from './downtown.data.js';

// Same contract as src/landmarks/index.js: the module exports meta { osmIds, replaces } and build(ctx), update(dt, ctx)?.
// ctx is the region's: ctx.world holds downtown's data, ctx.ground its streets; everything else is shared.
// meta.replaces: keys of src/landmarks/ this one takes the place of. Those need meta.far = true.
export const LANDMARKS = [
  { key: 'dt_stadium', load: () => import('../downtown/stadium.js') },
  { key: 'dt_arena_district', load: () => import('../downtown/arena_district.js') },
  { key: 'dt_congress_center', load: () => import('../downtown/congress_center.js') },
  { key: 'dt_olympic_park', load: () => import('../downtown/olympic_park.js') },
  { key: 'dt_georgia_aquarium', load: () => import('../downtown/georgia_aquarium.js') },
  { key: 'dt_pemberton_place', load: () => import('../downtown/pemberton_place.js') },
  { key: 'dt_civil_rights_center', load: () => import('../downtown/civil_rights_center.js') },
  { key: 'dt_towers', load: () => import('../downtown/towers.js') },
  { key: 'dt_streetcar', load: () => import('../downtown/streetcar.js') },
];

export default {
  key: 'downtown', file: FILE, rect: RECT, landmarks: LANDMARKS,
  near: 420, far: 520,    // metres from the rectangle: shown inside, put away outside
  walkIn: 750,            // the download starts here,
  after: 2,               // or on a laptop after so many seconds of play
  urban: true,            // blocks paved to the walls, no yards
};
