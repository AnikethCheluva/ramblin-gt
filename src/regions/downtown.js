// Downtown, the detailed region south of the campus. The engine is regions.js; here is what is special about it.
import { FILE, RECT } from './downtown.data.js';

// Same contract as src/landmarks/index.js: the module exports meta { osmIds, replaces } and build(ctx), update(dt, ctx)?.
// ctx is the region's: ctx.world holds downtown's data, ctx.ground its streets; everything else is shared.
// meta.replaces: keys of src/landmarks/ this one takes the place of. Those need meta.far = true.
const LANDMARKS = [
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

const STATIONS = [   // [box x0 z0 x1 z1, the door x z, towards the street]
  [20, 1968, 80, 2030, 54.1, 1998, -1.5, -1.5], [-158, 2022, -122, 2060, -140, 2041.1, -2, 0],   // SEC District, by the arena and by the stadium
];

// MARTA's street houses (src/landmarks/marta.js) were built on the first run's ground. Where the surveyed street lies
// higher, the house, its colliders and its door go up with it. Each: what belongs to the house, and the point in front of
// its door. (When marta.js asks for this surface itself, this finds nothing to lift.)
function liftStations(ctx, surfaceAt) {
  const mesh = [];
  ctx.landmarks.get('marta')?.group?.traverse((o) => { if (o.isMesh && o.geometry.attributes.position.array.length) mesh.push(o); });
  for (const [x0, z0, x1, z1, x, z, fx, fz] of STATIONS) {
    const d = ctx.anchors.martaDoors?.find((q) => q.x === x && q.z === z), dy = d ? surfaceAt(x + fx, z + fz) - d.pos.y : 0;
    if (!(dy > 0.6)) continue;
    d.y = d.pos.y += dy;
    for (const { geometry: g } of mesh) {
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) { const X = a.getX(i), Z = a.getZ(i); if (X > x0 && X < x1 && Z > z0 && Z < z1) a.setY(i, a.getY(i) + dy); }
      a.needsUpdate = true;
      g.computeBoundingSphere(); g.computeBoundingBox();
    }
    ctx.collide.forEach((p) => { const X = (p.minx + p.maxx) / 2, Z = (p.minz + p.maxz) / 2; if (p.id === 'marta' && X > x0 && X < x1 && Z > z0 && Z < z1) { p.top += dy; p.bottom += dy; } });
  }
}

export default {
  key: 'downtown', file: FILE, rect: RECT, landmarks: LANDMARKS,
  first: () => import('./south.js'),   // the city south of the map's edge
  joined: (ctx, ground) => liftStations(ctx, ground.surfaceAt),
  streets: 500,           // from here, campus street blocks further off than this are not drawn
  near: 420, far: 520,    // metres from the rectangle: shown inside, put away outside
  walkIn: 750,            // the download starts here,
  after: 2,               // or on a laptop after so many seconds of play
  urban: true,            // blocks paved to the walls, no yards
};
