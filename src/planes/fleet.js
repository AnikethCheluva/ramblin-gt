// The hangar's four aircraft, four kinds. Boot: data only. N885GT is the flying club's own Skyhawk (FAA registry and the club's
// fleet page, December 2026); the other three tail numbers were "Not Assigned/Reserved" in the FAA N-number inquiry on
// 2026-12-15, so no real aircraft carries them.
export const FLEET = [
  { id: 'n885gt', tail: 'N885GT', type: '172S', name: 'Cessna 172S Skyhawk SP', year: 2004 },
  { id: 'n365gt', tail: 'N365GT', type: 'J3', name: 'Piper J-3 Cub', year: 1946 },
  { id: 'n922gt', tail: 'N922GT', type: 'SR22', name: 'Cirrus SR22', year: 2016 },
  { id: 'n558gt', tail: 'N558GT', type: 'G58', name: 'Beechcraft Baron G58', year: 2022 },
];

// Saves from before December 2026 may hold the club's four other aircraft, which have left the game: each one owned becomes
// the next new kind not yet owned (the Cub, the SR22, the Baron, then the Skyhawk for a fourth when it was not owned), its
// hotbar slot with it. Nobody loses an aircraft or gets more than the four. owned(save) -> the ids owned (in FLEET order); it
// rewrites the save once when it changed.
const OLD = ['n161gt', 'n314gt', 'n98714', 'n2247t'];
export function owned(save) {
  const was = save.get('planes', null)?.got;
  if (!Array.isArray(was)) return [];
  const ids = FLEET.map((p) => p.id), got = new Set(was.filter((id) => ids.includes(id))), free = [...ids.slice(1), ids[0]].filter((id) => !got.has(id)), to = {};
  for (const id of OLD) if (was.includes(id) && free.length) got.add((to[id] = free.shift()));
  const list = ids.filter((id) => got.has(id));
  if (list.join() !== was.join()) {
    save.set('planes', { got: list });
    const bar = save.get('hotbar', null);
    if (Array.isArray(bar)) save.set('hotbar', bar.map((m) => (typeof m === 'string' && to[m.slice(6)] ? `plane:${to[m.slice(6)]}` : m)));
  }
  return list;
}

// The aircraft on the hotbar and in the garage now: the owned ones, only while at the airport (ctx.area, src/airport/area.js).
export const usable = (ctx) => { const got = owned(ctx.save); return ctx.area?.key === 'airport' ? got : []; };
