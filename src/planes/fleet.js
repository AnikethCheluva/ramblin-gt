// The hangar's four aircraft, four kinds. Boot: data only. N885GT is the flying club's own Skyhawk (FAA registry and the club's
// fleet page, December 2026); the other three tail numbers were "Not Assigned/Reserved" in the FAA N-number inquiry on
// 2026-12-15, so no real aircraft carries them.
// icon: the hotbar's and the garage's picture (src/modules/ui.js puts it in a 32 x 32 svg), head on, white with a navy edge (the
// Cub yellow with a black one, as its model) and gold propellers: a high wing over the cabin with struts down to it, or a low wing
// under it; the wheels it stands on; the Baron's two engines. Every type needs one (test/planes.test.js).
const AW = (x, y, r = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#0b0f14" stroke="#9AA3AD" stroke-width="1"/>`;
const AB = 'fill="#F9F6E5" stroke="#003057" stroke-width=".9"', CUB = 'fill="#F0BC1C" stroke="#17181A" stroke-width=".9"', AP = (x, y, w) => `<path d="M${x - w} ${y + 2}L${x + w} ${y - 2}" stroke="#EAAA00" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="1.1" fill="#003057"/>`;
export const FLEET = [
  { id: 'n885gt', tail: 'N885GT', type: '172S', name: 'Cessna 172S Skyhawk SP', year: 2004,
    icon: `<path d="M13 17L5 10.5M19 17L27 10.5" stroke="#F9F6E5" stroke-width="1.3"/><path d="M13.5 19L9.5 24.5M18.5 19L22.5 24.5M16 20V24.5" stroke="#9AA3AD" stroke-width="1.3"/><rect x="12" y="8" width="8" height="13" rx="3" ${AB}/><rect x="13.3" y="10.8" width="5.4" height="2.6" rx=".8" fill="#3E4F5C"/>${AP(16, 16.6, 6)}<rect x="1" y="7.4" width="30" height="3" rx="1.2" ${AB}/>${AW(9.5, 26)}${AW(22.5, 26)}${AW(16, 26, 1.7)}` },
  { id: 'n365gt', tail: 'N365GT', type: 'J3', name: 'Piper J-3 Cub', year: 1946,
    icon: `<path d="M14 16.5L4.5 10M14 16.5L9.5 10M18 16.5L27.5 10M18 16.5L22.5 10" stroke="#F9F6E5" stroke-width="1.1"/><path d="M14.3 18L9.5 24M17.7 18L22.5 24M10.5 22.5H21.5" stroke="#9AA3AD" stroke-width="1.2"/><rect x="13.5" y="8" width="5" height="11.5" rx="2.3" ${CUB}/><rect x="14.4" y="10.4" width="3.2" height="2.4" rx=".6" fill="#3E4F5C"/>${AP(16, 15.6, 7)}<rect x="1" y="7.6" width="30" height="2.4" rx="1" ${CUB}/>${AW(9.5, 25.5, 2.5)}${AW(22.5, 25.5, 2.5)}` },
  { id: 'n922gt', tail: 'N922GT', type: 'SR22', name: 'Cirrus SR22', year: 2016,
    icon: `<path d="M9.5 18.5V24M22.5 18.5V24M16 21V24.5" stroke="#9AA3AD" stroke-width="1.3"/><path d="M1 14.6L16 18.8L31 14.6V16.8L16 21.4L1 16.8Z" ${AB}/><rect x="12.3" y="8.5" width="7.4" height="13" rx="3.7" ${AB}/><ellipse cx="16" cy="12" rx="2.7" ry="2.1" fill="#3E4F5C"/>${AP(16, 16.6, 6)}${AW(9.5, 25.5)}${AW(22.5, 25.5)}${AW(16, 26, 1.7)}` },
  { id: 'n558gt', tail: 'N558GT', type: 'G58', name: 'Beechcraft Baron G58', year: 2022,
    icon: `<path d="M8 19.5V24M24 19.5V24M16 21V24.5" stroke="#9AA3AD" stroke-width="1.3"/><path d="M1 15.4L16 18.6L31 15.4V17.6L16 21.2L1 17.6Z" ${AB}/><rect x="12.8" y="8.5" width="6.4" height="12.8" rx="3" ${AB}/><rect x="13.9" y="10.6" width="4.2" height="2.6" rx=".8" fill="#3E4F5C"/><ellipse cx="8" cy="16.6" rx="2.5" ry="3.2" ${AB}/><ellipse cx="24" cy="16.6" rx="2.5" ry="3.2" ${AB}/>${AP(8, 16.4, 4.6)}${AP(24, 16.4, 4.6)}${AW(8, 25.5)}${AW(24, 25.5)}${AW(16, 26, 1.7)}` },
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
