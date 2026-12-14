// The nine MARTA stations (eight underground, the Airport raised): platforms, stairs and halls, built with parts.js over the interior kit.
// Station-local metres: y 0 = platform floor = car floor, -z = the way a southbound (westbound) train goes, +x = its
// right hand. Level differences and colours are estimates from photos and map data; the art is our own.
// The ride (src/interiors/marta.js) adds the edge walls, the cars, the tunnel mouths and the arrival boards.
import { makeParts } from './parts.js';
import { STOPS } from './doors.js';
import midtown, { hall as midtown_hall } from './stations/midtown.js';
import north_avenue, { hall as north_avenue_hall } from './stations/north_avenue.js';
import civic_center, { hall as civic_center_hall } from './stations/civic_center.js';
import arts_center, { hall as arts_center_hall } from './stations/arts_center.js';
import peachtree_center, { hall as peachtree_center_hall } from './stations/peachtree_center.js';
import five_points, { hall as five_points_hall } from './stations/five_points.js';
import sec_district, { hall as sec_district_hall } from './stations/sec_district.js';
import vine_city, { hall as vine_city_hall } from './stations/vine_city.js';
import airport, { hall as airport_hall } from './stations/airport.js';

const BUILD = { midtown, north_avenue, civic_center, arts_center, peachtree_center, five_points, sec_district, vine_city, airport };
export const HALL = { midtown: midtown_hall, north_avenue: north_avenue_hall, civic_center: civic_center_hall, arts_center: arts_center_hall, peachtree_center: peachtree_center_hall, five_points: five_points_hall, sec_district: sec_district_hall, vine_city: vine_city_hall, airport: airport_hall };

export async function buildStation(ctx, kit, key, pause) {
  const p = makeParts(kit), stop = STOPS.find((s) => s.key === key);
  const S = { p, kit, pause, name: stop.name, boards: [], doors: stop.doors.map((d) => d.to) };
  await BUILD[key](S);
  HALL[key].forEach((h, i) => p.door(h, S.doors[i]));
  return { boards: S.boards };
}
