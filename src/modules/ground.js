// ground: everything you walk on (AGENTS.md, DESIGN.md).
// - Terrain: 5 m tiles (~500 m) over the core + 150 m and (~1 km) over the east (Piedmont Park, the BeltLine, Ponce
//   City Market, Krog St), coarser far from the camera, one 20 m outer grid plus a far ring that melts into the
//   horizon. Skirts hide the cracks where two resolutions meet.
// - The Krog Street Tunnel: a lid with side walls over the road bed data.js cuts. Water shores get invisible walls.
// - Land cover painted into two canvases (1 m/px core, 4 m/px whole map), sampled in world space with three noise
//   scales on top. The cover's alpha channel is the water mask: water is shaded by the terrain shader itself.
// - Roads and paths: draped ribbons (<= 3 m samples), markings drawn procedurally, one material, 3x3 blocks.
// - Bridge decks over the Downtown Connector trench, level between the rims, with parapets and collision. Where the
//   highway is tagged as a tunnel under a wide deck (the 5th Street Bridge) a "lid" deck is built over it.
// - Footbridges over streets and into buildings: raised decks with railings, ramps and stair flights (fb decks; the
//   streets under them, surfaceAt and visibleAt look through them). Stop bars at signalised and minor approaches.
// ctx.ground = { coverAt(x, z) -> class, surfaceAt(x, z) -> terrain or deck height, visibleAt(x, z) -> height of the
//   mesh you see, drawnAt(x, z) -> the same with the street or walk lying on it, decks (road decks and
//   lids, no footbridges), krogTunnel, MOTORWAY (the motorway cross-section), approaches (where traffic stops before a
//   junction, below), roadAt(id, x, z) }. collide.groundAt is wrapped here to count the drawn streets and walks.
// - A detailed region (RECTS: downtown, the east side) runs init() again, with ctx.region set and its own world
//   (src/regions/regions.js): the same rules on finer data. The first run keeps what it draws inside a region's rectangle in
//   meshes of their own (`far[n]`), shown until the region is; after join() the first run's queries answer from the region there.
//   main.js calls pave(groups) when the landmarks are built: groundAt and drawnAt then count their paving too.

import * as THREE from 'three';
import { joinSteps, outlineSteps, halfAt, across, gradeStreets, gradeSteps, cutLine, lengthOf } from './streets.js';
import { steps, done, wait } from '../core/breathe.js';
import { TRENCH, DECK_Y, b17At } from '../core/trench.js';
import { bedAt, hasBed, hasLane, laneAt, rimAt } from '../core/roadbeds.js';
import { CY_W } from '../core/data.js';
import { SITES } from './signals.js';
import { RECTS, inside, regionOf } from '../regions/rects.js';

const CLASSES = ['none', 'grass', 'paved', 'road', 'water', 'wood', 'pitch', 'dirt', 'parking'];
const CLS = Object.fromEntries(CLASSES.map((c, i) => [c, i]));

// Land-cover palette (sRGB) and the class each paint reports through coverAt().
const COVER = {
  yard: ['#6F9646', 'grass'], lawn: ['#6B9A45', 'grass'], mulch: ['#5E4A34', 'grass'], wood: ['#4E5431', 'wood'],
  clay: ['#A8553A', 'dirt'], lot: ['#9A9078', 'dirt'], sand: ['#D3C39B', 'dirt'], urban: ['#A39E94', 'paved'], industrial: ['#8E8A82', 'paved'],
  ballast: ['#7A7268', 'paved'], concrete: ['#B9B4A8', 'paved'], plaza: ['#C3BDAF', 'paved'], brick: ['#9C5B45', 'paved'],
  gravel: ['#A39A86', 'paved'], boards: ['#8A6A48', 'paved'], play: ['#9A6A48', 'paved'], parking: ['#5E5F61', 'parking'],
  turf: ['#4C7740', 'pitch'], tennis: ['#3E7A5A', 'pitch'], court: ['#8E5A44', 'pitch'], track: ['#A4553F', 'pitch'],
  road: ['#55565A', 'road'], path: ['#C8C2B4', 'paved'], building: ['#A9A397', 'none'], water: ['#4C7F95', 'water'],
  tsqPaver: ['#9C6652', 'paved'],
};
// Hardscape from kerb to building line (research/tech_square.md "Street character": red brick pavers in Tech Square,
// paved sidewalks in Midtown). The Midtown ring's west edge runs about 50 m east of the Connector centreline so the
// trench's grass banks stay. Painted after land use and campus, before mapped grass, parks, parking and plazas.
const URBAN = [
  [Float32Array.of(570, -1500, 1250, -1500, 1250, 380, 707, 380, 695, 200, 693, 100, 680, 0, 666, -100, 655, -200, 653, -300, 640, -500, 600, -900, 577, -1300), 'urban'],
  [Float32Array.of(658, -335, 935, -335, 935, -45, 658, -45), 'tsqPaver'],
];
// West Midtown (Howell Mill to Marietta St, x < -1172): warehouses, lofts and lots. Its unmapped ground is paved
// instead of the default yard lawn (which reads as grass and grows a forest); land use, parks, parking and water
// paint over it as anywhere else.
const WM_GROUND = Float32Array.of(-2100, -1520, -1172, -1520, -1172, -100, -2100, -100);

function areaKey(a) {
  const t = a.tag;
  switch (a.kind) {
    case 'water': return 'water';
    case 'wood': return 'wood';
    case 'grass': return t === 'flowerbed' ? 'mulch' : 'lawn';
    case 'pitch': return /tennis/.test(t) ? 'tennis' : /basketball/.test(t) ? 'court' : /volley/.test(t) ? 'sand' : t === 'athletics' ? 'track' : 'turf';
    case 'track': return 'track';
    case 'stadium': return 'concrete';
    case 'sports': return t === 'tennis' ? 'tennis' : 'court';
    case 'playground': return 'play';
    case 'parking': return t === 'gravel' ? 'gravel' : 'parking';
    case 'bridge': return 'concrete';
    case 'plaza': return BRICKS.has(t) ? 'brick' : t === 'gravel' ? 'gravel' : t === 'wood' ? 'boards' : 'plaza';
    case 'sand': return 'sand';
    case 'dirt': return 'clay';
    case 'lu_residential': return 'yard';
    case 'lu_commercial': case 'lu_retail': case 'lu_garages': return 'urban';
    case 'lu_industrial': return 'industrial';
    case 'lu_railway': return 'ballast';
    default: return 'lawn'; // campus, lu_education, lu_religious, lu_institutional
  }
}
// Under wm_king_plow's own raised beds for NS main tracks 1-3 (its TRACKS, x -2097..-1602, 3 m either side) the
// rail is not painted: the landmark draws those tracks, the paint carries on past both ends.
const KP_BEDS = [-1599.7, -742.5, -1603.1, -739.5, -1599.7, -735.6, -1603.0, -732.7, -1599.7, -729.0, -1604.3, -725.0,
  -1667.6, -797.8, -1697.1, -835.3, -1920.3, -1085.1, -1945.3, -1106.2, -1962.4, -1119.0, -1999.2, -1143.1, -2020.4, -1154.6,
  -2038.1, -1162.4, -2058.2, -1170.9, -2093.6, -1183.7, -2092.3, -1187.3, -2097.8, -1189.0, -2096.0, -1194.8, -2064.8, -1184.5,
  -2063.1, -1188.8, -2042.1, -1180.6, -2002.6, -1162.9, -1980.2, -1151.0, -1959.4, -1137.7, -1934.9, -1119.0, -1910.0, -1095.1,
  -1754.5, -921.6, -1686.1, -844.6, -1656.5, -807.1];
// Mac Nease Baseball Park (src/landmarks/russ_chandler.js draws the field and everything round it).
const BALLPARK_AREA = 'w1353552290', BALLPARK_PITCH = 'w43335356';
const ORDER = { campus: 1, grass: 2, wood: 2, dirt: 2, sand: 3, stadium: 3, sports: 4, parking: 4, plaza: 5, playground: 5, bridge: 5, pitch: 6, track: 6, water: 7 };
const orderOf = (a) => (a.kind.startsWith('lu_') ? 0 : ORDER[a.kind] ?? 2);

// Road ribbon types (T, low 3 bits of the code) and marking flags (F).
// Code packed per vertex: T | F << 3 | lanes << 9 | bike lane left/right << 13 | parking left/right << 15 |
// lanes:backward << 17 (bake.py: bl, pk, lb; on a one-way road its painted left median instead, in quarter metres) | cycle lane << 21 (road.cycle). Negative: a concrete street.
const T_PLAIN = 0, T_ASPHALT = 1, T_CONCRETE = 2, T_BRICK = 3, T_STEPS = 4, T_ZEBRA = 5, T_LAWN = 6, T_LOOSE = 7;
const F_CENTER = 1, F_LANES = 2, F_EDGE = 4, F_MOTOR = 8, F_CURB = 16, F_DIV = 32;
// Crossings: F_EDGE = transverse edge lines (ladder, lines), F_CURB = no bars (lines only). Sidewalks: F_EDGE = brick
// curb band on the u > 0 side.
const RANK = { motorway: 7, trunk: 6, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2, busway: 2, service: 1, motorway_link: 5, trunk_link: 4, primary_link: 4, secondary_link: 3, tertiary_link: 2 };
const NEVER_LIFT = new Set(['motorway', 'motorway_link', 'trunk_link']);
const BIG_TUNNEL = new Set(['motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link', 'primary_link']);
const BRICKS = new Set(['paving_stones', 'sett', 'brick', 'bricks', 'cobblestone', 'pebblestone', 'unhewn_cobblestone']);
const LOOSE = new Set(['gravel', 'fine_gravel', 'unpaved', 'compacted', 'dirt', 'ground', 'earth', 'mud', 'sand', 'woodchips']);
const CURB_H = 0.13, DECK_T = 1.2;
const XW = 1.75;   // half width of a crosswalk (3.3-4.3 m measured on Midtown aerials)
// Green bike paint and a keep-clear box, read off Esri imagery: [x0, z0, x1, z1, width, colour] strips.
// State St northbound at 10th: a bike box before the stop bar (BIKE_BOX: way | 1 its own direction
// -> [how far back the bar stands, its gap for the feed lane from, to: right of the centreline], m), the feed lane between
// the left-turn and right lanes, dashed where right-turning cars cross it. Spring & 5th: a left-turn bike box and the X box.
const GREEN = '#2FA85A', WHITE = '#EDEDE6', YELLOW = '#E2B227';
const STRIPS = [
  [-165.8, -742, -165.8, -745.5, 8.4, GREEN], [-170, -745.65, -161.6, -745.65, 0.3, WHITE], [-166.1, -713, -166.1, -742, 2.1, GREEN],
  [-167.21, -713, -167.21, -742, 0.12, WHITE], [-164.99, -713, -164.99, -742, 0.12, WHITE],
  ...[-710, -707, -704, -701].map((z) => [-166.1, z, -166.1, z - 1.5, 2.1, GREEN]),
  [784.65, -236.9, 784.65, -240, 2.4, GREEN],
  [786, -247.2, 794.8, -247.2, 0.15, WHITE], [786, -236.6, 794.8, -236.6, 0.15, WHITE], [786, -236.6, 786, -247.2, 0.15, WHITE], [794.8, -236.6, 794.8, -247.2, 0.15, WHITE],
  [786, -236.6, 794.8, -247.2, 0.35, WHITE], [786, -247.2, 794.8, -236.6, 0.35, WHITE],
];
// Green bars where drives cross 14th St's cycle track (Urbanize Atlanta, May 2026).
for (const x of [-844.2, -783.8]) for (const d of [-2.4, -1.2, 0, 1.2, 2.4]) STRIPS.push([x + d - 0.3, -1283.55, x + d + 0.3, -1283.55, 2.5, GREEN]);
// Hemphill Ave from its fork north of 14th St to the island: a double yellow line, instead of the two halves' own ones (ALONE).
STRIPS.push([-904.4, -1301.65, -911.9, -1318.7, 0.12, YELLOW], [-904.6, -1301.55, -912.55, -1318.4, 0.12, YELLOW]);
const ALONE = [['w112511432', 0, 19], ['w295580652', 37, 57]];   // way id, from, to: no line at its left
const BIKE_BOX = { 'w62605955|1': [4.3, 0.8, 3] };
// Yellow hatching that opens a left-turn pocket: way id -> [arc length of its wide end, of its tip, side of the centre
// line (1 the way's own direction, -1 against it)]. North Ave by Techwood Dr (Esri); Ferst Dr and 5th St by Fowler St
// and Techwood Dr (July 2024 phase plan); 14th St where its centre turn lane becomes the second lane west.
const HATCH = { w169925547: [76, 45, -1], w311764289: [1, 22, 1], w311764288: [1, 17, 1], w144425184: [66, 44, -1], w1534518938: [0.3, 18, 1] };
// Northside Dr by 14th St and Hemphill Ave (2024 aerial). FLAT: paint at the left of these ways, no kerbed median (16th St's
// mouth too); CUTS: where a kerbed median is open, lines across the street and how far
// to either side (from Hemphill's fork to its island: a double yellow line). ISLES: concrete islands,
// [x0, z0, x1, z1, width] from tip to tip. GORES: hatched paint, [ring, the bars' angle, pitch, width, colour]: yellow with
// a line round it, white as bars between the street's own edge line and its kerb.
const FLAT = new Set(['w361218263', 'w365092620', 'w48663360', 'w1052987775', 'w1256478388', 'w1565345396']);
const CUTS = [[-950, -1108, -924, -1108], [-916.9, -1306.9, -900.5, -1314.5, 9.5]];
const ISLES = [[-936.2, -1294.5, -936.2, -1290, 1], [-936.6, -1269.4, -936.6, -1265.6, 1], [-936, -1351, -936, -1329, 1.1], [-925.2, -1329, -925.2, -1327, 1.2]];
const GORES = [[[-934.4, -1430.7, -929.6, -1430.5, -928.6, -1427.6, -931, -1426.2, -933.4, -1426.8], 25, 1.1, 0.2, YELLOW],
  [[-804.9, -1109.9, -804.3, -1108.5, -800.7, -1099.1, -799.5, -1099.6, -803, -1109, -803.6, -1110.4], 20, 1.3, 0.25, WHITE],   // Hemphill at Antico's, north of Curran St
  [[-821.9, -1144.3, -819.3, -1139, -818.1, -1139.6, -820.7, -1144.9], 20, 1.3, 0.25, WHITE]];
// How much further back the stop bar stands than the rules put it, and whether it lies square across its street rather than
// along an unpainted crosswalk: way | 1 its own direction, -1 against it.
const BACK = { 'w360576963|1': [12], 'w112511432|1': [20], 'w1118916313|-1': [3, 1] };
// Raised crosswalks: way id -> arc length. Ferst Dr at the Klaus curve (phase plan; placed to about 5 m).
const TABLES = { w1118916315: 5 };
// Two-stroke letters for SLOW on the cycle track: polylines on a 2 x 4 grid, y up.
const GLYPH = { S: [2, 4, 0, 4, 0, 2, 2, 2, 2, 0, 0, 0], L: [0, 4, 0, 0, 2, 0], O: [0, 0, 0, 4, 2, 4, 2, 0, 0, 0], W: [0, 4, 0.5, 0, 1, 3, 1.5, 0, 2, 4] };
// A bicycle seen from above its rear wheel, in glyph segments (m): two wheels and a frame.
const wheel = (f) => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, b = a + Math.PI / 5; return [0.4 * Math.cos(a), f + 0.4 * Math.sin(a), 0.4 * Math.cos(b), f + 0.4 * Math.sin(b), 0.09]; });
const BIKE_GLYPH = [...wheel(0.4), ...wheel(1.7), [0, 0.4, 0.45, 0.9, 0.09], [0.45, 0.9, 0.45, 1.5, 0.09], [0.45, 1.5, 0, 1.7, 0.09], [0.45, 1.5, 0.05, 1.0, 0.09], [0.45, 0.9, 0.05, 1.0, 0.09], [0.05, 1.0, 0, 0.4, 0.09]];
const CROSS_LIFT = 0.06;   // extra lift of the upper walk where two walks cross without a shared node
// Bridge starts the rim walk cannot find. The Spring-Techwood Connector (w38976081) is a viaduct from Spring St (z 684,
// y 16.4), but the terrain dips to the motorway's level under the bridge's own north end (z 738, y 10.2), so its deck
// started there and ran 2-4 m too low over the northbound lanes. Bridge id -> points its deck runs on over, in order
// toward the bridge's nearer end. A road bridge's deck then starts at the first one, at the ground's height there; a
// sidewalk on a road bridge's plane just gets the longer strip.
const DECK_FROM = {
  w38976081: [779, 684.1, 776.8, 699.9, 776.3, 732.3],   // Spring St NW (w247954172)
  w636114863: [770.2, 677, 770.1, 682.5],                  // its west sidewalk (w1450813218) from where it meets the deck
  w1047515161: [792.5, 735.2],                             // the east sidewalk's top (w637321696)
  w838446237: [1507, 1380.4],                              // Baker St: the bank falls away beside the NB exit (downtown's run)
  w115789929: [1742, 1698.9],                              // Ellis St, over the ramp below its bank
  w38978515: [546, -2660],                                 // Peachtree St over I-85, at the north edge
};
// Where bridges meet in the air: [x, z, height]. Baker St, Piedmont Ave and Ellis St cross on decks over the Connector,
// and West Peachtree St runs on south of its bridge on one (lidar 2018/19). The NB entry flyover from Williams St comes
// down on its ramp there, on the rim of the trench. Edgewood Ave crosses the BeltLine on two in a row. (The first run
// lays Baker St and Piedmont Ave on AREA_DECKS; downtown's run still builds their bridges, whose ends its streets and
// walks at the seam stand on.)
const DECK_AT = [[1407.6, 1378, 15.9], [1474, 1379, 14.6], [1629.5, 1756.5, 21.7], [715.6, 620.6, 15.8], [467.1, -2770.3, -10.3], [2909, 2251.3, 30.2]];
// Wide decks over a motorway that OSM maps as an outline (man_made=bridge) with the motorway a tunnel under it, which the
// first run's data has only as the streets on top (bake.py keeps the motorway open). One deck each: the streets, ramps and
// walks on it ride it, the motorway and its ramps run on underneath. Piedmont Ave and Baker St cross the Connector on one,
// 140 m along it, with the two slip roads between them and Folk Art Park's plots on its corners (w953207661, in metres; it
// runs on with Piedmont Ave north to z 1288 and with Baker St east to x 1507 and west to x 1345.5, walks included, where the
// ground comes up to it: the terrain has the cut's slope under all three). top: [x, z, y there, dy/dx, dy/dz], a plane
// through downtown's survey of the deck (USGS 3DEP lidar 2018/19, x 1370..1400: rms 0.10 m), the streets' heights where
// they crossed it, and the end at x 1507.
const AREA_DECKS = [{
  id: 'w953207661', top: [1430, 1370, 15.355, -0.02038, 0.01342],
  ring: [1397.3, 1298.9, 1397.5, 1288, 1414, 1288, 1414, 1313.9, 1419.6, 1318.9, 1478.5, 1371.3, 1507, 1372.3, 1507, 1388.4, 1503.2, 1394,
    1499, 1398.8, 1488.1, 1411, 1478.5, 1421.8, 1451.7, 1397.2, 1440.3, 1409.5, 1423.3, 1427.7, 1419.5, 1431.8, 1406.4, 1418.6,
    1398, 1410.1, 1376.8, 1385.9, 1345.5, 1386, 1345.5, 1369, 1362, 1369, 1360.2, 1366.9, 1364.7, 1362.1, 1379, 1346.7, 1387.7, 1337.3, 1373.9, 1324,
    1383.4, 1313.9, 1393.4, 1303],
}];
// Round it (60 m past its outline) the Connector's ground is fitted to its lanes (below).
const AREA_BOX = bbox(AREA_DECKS[0].ring).map((v, i) => v + (i < 2 ? -60 : 60)), nearArea = (x, z) => x > AREA_BOX[0] && x < AREA_BOX[2] && z > AREA_BOX[1] && z < AREA_BOX[3];
// p with the DECK_FROM points of way id joined at the end nearest them.
const deckFrom = (id, p) => {
  const q = DECK_FROM[id];
  if (!q) return p;
  const m = q.length, n = p.length;
  if (Math.hypot(q[m - 2] - p[0], q[m - 1] - p[1]) <= Math.hypot(q[m - 2] - p[n - 2], q[m - 1] - p[n - 1])) return [...q, ...p];
  const r = [];
  for (let i = m - 2; i >= 0; i -= 2) r.push(q[i], q[i + 1]);
  return [...p, ...r];
};
// Bridges whose first point is on another bridge's deck: that end takes the other deck's height (the ramp onto the
// Connector leaves the Spring-Techwood Connector at its north end).
const DECK_ON = { w9236719: 'w38976081', w309065103: 'w44062182' };
// Ramps that fork off another bridge (the one from Freedom Parkway to Highland Ave): a deck of their own though half of
// their points lie on the other's, and one surface with it where both are.
const FORK = { w9236399: 'w29094065' };
// Sidewalk bridges that belong to a road bridge though they lie further out than the host test below allows, or
// whose mapped ends stop short of the ground. North Ave's south walk (w924968756) is 13.9-14.4 m off the road's line:
// OSM maps the road 14.2 m wide where the real Paul V. Liles Jr. Bridge is one 29.4 m deck, a 21.3 m roadway with
// 3.7 m walks behind the kerbs. Its north walk (w924968760) passes the host test, but its mapped ends stop 6.7-8.6 m
// above the trench corners.
// The Spring-Techwood Connector's west walk (w636114863) and Ted Turner Dr's two walks (w637321699, w635570944) also
// end short of the ground, over the road beds data.js lowers beside the decks' ends.
const DECK_HOST = { w924968756: 'w38976991', w924968760: 'w38976991', w636114863: 'w38976081', w637321699: 'w38976112', w635570944: 'w38976112' };
// Flyovers whose straight deck runs too low over the motorway they cross. The NB entry ramp from Williams St
// (w38976093) crosses the NB main line at a 30 degree skew 75-130 m from its north end (DECK_FROM), so a straight deck
// left 4.1-4.6 m under its girders (1.8 m before its north end moved onto the rim); the HOV ramp w38976067 left 4.7 m
// over the SB lanes it climbs across; the Spring-Techwood Connector (with its sidewalks) and its ramp onto the
// Connector (w9236719) 4.8 m over the NB lanes; 10th St (w42106698, with its two sidewalk decks) 4.2 m over the NB
// lanes where the real bridge has 5.0 m (research/connector.md). These decks keep their end heights and rise in between
// to a crest that leaves CREST_CLEAR under the slab and girders (UNDER) over every lane and shoulder they cross,
// climbing at most CREST_G (a real ramp grade) from the straight line.
const CREST = new Set(['w38976093', 'w38976067', 'w38976081', 'w9236719', 'w42106698']), CREST_CLEAR = 5.0, CREST_G = 0.07, UNDER = 1.9;
// Main-line motorway cross-section (shared contract, published as ctx.ground.MOTORWAY): the asphalt ribbon is pad metres
// wider than the OSM width on each side (shoulders). The travel lanes keep their total width (r.width) and sit between
// the solid yellow edge line `inner` metres in from the left (median) edge of the ribbon and the solid white edge line
// `outer` metres in from the right edge. So lane k (0 = the median lane) is centred
// (r.width / 2 + pad - inner) - (r.width / lanes) * (k + 0.5) to the left of the way's direction of travel.
const MOTORWAY = Object.freeze({ pad: 1.8, inner: 1.2, outer: 2.4 });
// Cycle lanes inside the kerbs (road.cycle, set in bake.py STREET_ID). 1 / 2: the two-way track on Ferst Dr, 5th St and
// its bridge (3.0 m plus a 0.6 m buffer, along the left / right kerb). 3: one way, along the right kerb (1.9 m plus 0.9 m).
// A track by its street's name: how high its kerb stands (else 0.11 m), and its centre line dashed all along.
const TRACK = { '14th Street Northwest': 0.18 };
const CT_W = CY_W[1], BT_W = CY_W[3];
// Mapped paths a landmark models itself and that would otherwise poke through it: the path and steps across the
// Skiles light well and up its east bank (skiles.js), the steps on the Student Center's west terrace (student_center.js).
const NOT_DRAWN = new Set(['w310449487', 'w389048339', 'w1222367307', 'w742982463']);   // (the last: DeKalb at Krog, where the painted crossing is the only diagonal since 2026)
// The 5th Street Bridge plaza (the one lid over a motorway). The real deck is 78 x 68 m, x 564..642 (research/
// connector.md "Fifth Street Pedestrian Plaza Bridge"; tech_square.md "5th Street Bridge"). Across the street, s
// metres north of its centreline: the deck's south and north edges, then bands [upper s, cover key] from south to
// north: planter base, south lawn strip, brick walk under the trellis and 7.3 m brick sidewalk, the 14.4 m roadway,
// 7.3 m brick sidewalk, a concrete edge, the 23 m north lawn, planter base. fifth_street_bridge.js builds on these.
const PLAZA = {
  x0: 564, x1: 642, s0: -32, s1: 36.5,
  bands: [[-29.5, 'concrete'], [-21, 'lawn'], [-7.2, 'brick'], [7.2, 'road'], [14.5, 'brick'], [15.5, 'concrete'], [34, 'lawn'], [1e3, 'concrete']],
};
// Panel key -> [ribbon type, colour] on the deck mesh.
const PLAZA_KEYS = { concrete: [2, '#C3C1BC'], lawn: [6, '#6E8A45'], brick: [3, '#9C5B45'], road: [1, '#55565A'], tsqPaver: [3, '#9C6652'] };
// Kerb-return radius where two vehicle ways meet (m): tight at drives, wide on arterials (Atlanta: 15 to 35 ft).
const cornerR = (a, b) => (a.r.kind === 'motorway' || b.r.kind === 'motorway' ? 0 : Math.min(a.rank, b.rank) < 2 ? (Math.max(a.rank, b.rank) < 2 ? 2.5 : 3.5) : Math.min(9, Math.max(5, 0.8 * Math.min(a.hw, b.hw) + 1.5)));
// aMisc.x of an asphalt ribbon is 1 + these flags (ROAD_MAIN `mk`): solid lane lines forward / backward (before a stop
// bar), near a junction, no left / right edge line, no lane or centre lines (in a junction, on a crosswalk), no gutter at
// the left (a median of paint).
const M_FWD = 1, M_BACK = 2, M_NEAR = 4, M_NOL = 8, M_NOR = 16, M_BARE = 32, M_FLUSH = 64;

const ASPHALT = '#55565A', CONCRETE = '#B9B4A8';
// Where the centre line runs and how wide a lane is.
const centre = (st) => { const e0 = -st.hw + (st.inL || 0), e1 = st.hw - (st.inR || 0), lw = (e1 - e0) / Math.max(st.lanes || 1, 1); return { e0, e1, lw, uc: st.lb ? e0 + lw * st.lb : (e0 + e1) / 2 }; };
const FIT = [0.1, 0.37, 0.63, 0.9];   // where a street's piece is tried against the ground (ribbon fit)
// The ribbon fit of one piece of a street, rows A and B, raising U and V (ground.js init: a function of its own, so
// that it is compiled to plain numbers; init is too big for that). K: how much a turned piece counts at this row.
function fitPiece(A, B, U, V, G, lift, cap, WEST, K) {
  for (let q = 0; q + 1 < A.length; q++) {
    const a0 = A[q], a1 = A[q + 1], b0 = B[q], b1 = B[q + 1];
    // (written out, not with closures and arrays: the order of every sum is kept, so are the numbers to the last bit)
    for (let fi = 0; fi < 4; fi++) for (let gi = 0; gi < 4; gi++) {
      const f = FIT[fi], g = FIT[gi];
      const at0 = (a0[0] * (1 - g) + a1[0] * g) * (1 - f) + (b0[0] * (1 - g) + b1[0] * g) * f;
      const at1 = (a0[1] * (1 - g) + a1[1] * g) * (1 - f) + (b0[1] * (1 - g) + b1[1] * g) * f;
      const at2 = (a0[2] * (1 - g) + a1[2] * g) * (1 - f) + (b0[2] * (1 - g) + b1[2] * g) * f;
      const w0 = (1 - f) * (1 - g), w1 = (1 - f) * g, w2 = f * (1 - g), w3 = f * g;   // the corners' shares
      const turn = WEST ? Math.abs(a0[1] + b1[1] - a1[1] - b0[1]) * Math.max(Math.min(f * (1 - g), g * (1 - f)), Math.min(f * g, (1 - f) * (1 - g))) * K : 0;   // a turned piece is two triangles, as much as this below what at() says (not at the edge: the campus' piece does not go up with it)
      const e = G(at0, at2) + lift + turn - ((((at1 + w0 * U[q]) + w1 * U[q + 1]) + w2 * V[q]) + w3 * V[q + 1]);   // what is still missing here
      if (e > 0 && e < 2) {   // each corner by its share
        const d = (1 - 2 * f * (1 - f)) * (1 - 2 * g * (1 - g));
        U[q] = Math.min(cap, U[q] + (e * w0) / d); U[q + 1] = Math.min(cap, U[q + 1] + (e * w1) / d);
        V[q] = Math.min(cap, V[q] + (e * w2) / d); V[q + 1] = Math.min(cap, V[q + 1] + (e * w3) / d);
      }
    }
  }
}
export function roadStyle(r, H, nearSignal) {
  const k = r.kind, rank = RANK[k], s = r.surface;
  if (rank !== undefined) {
    if (k === 'service' && (s === 'concrete' || BRICKS.has(s))) {
      return s === 'concrete' ? { T: T_CONCRETE, F: 0, col: CONCRETE, lift: 0.05, layer: 2.1, hw: r.width / 2, vehicle: true, rank }
        : { T: T_BRICK, F: 0, col: '#9C5B45', lift: 0.05, layer: 2.1, hw: r.width / 2, vehicle: true, rank };
    }
    const two = !r.oneway && !k.endsWith('_link') && k !== 'motorway';
    let F = 0, lanes = r.lanes || (k === 'service' ? (two ? 2 : 1) : 0);
    if (k === 'motorway') { F = F_LANES | F_MOTOR; lanes = lanes || Math.max(2, Math.round(r.width / 3.6)); }
    else if (k.endsWith('_link')) F = F_EDGE;
    else if (k !== 'service') {
      F = F_CURB;
      lanes = lanes || (two ? Math.max(2, 2 * Math.round(r.width / 7)) : Math.max(1, Math.round(r.width / 3.5)));
      if (two && (rank >= 3 || r.width >= 9 || r.lanes >= 2)) F |= F_CENTER;
      if (lanes >= (two ? 3 : 2)) F |= F_LANES;
      if (rank >= 4 || (r.oneway && s === 'concrete' && /^Centennial Olympic/.test(r.name))) F |= F_EDGE;   // (one-way past the arena: a yellow line on its left)
    }
    // MUTCD 3B.06: the left edge line of a one-way roadway (each side of a divided road, ramps) is yellow.
    if (r.oneway && (F & F_EDGE)) F |= F_DIV;
    // Worn Atlanta asphalt (research/connector.md, freshman_hill.md); one colour so service joins show no seam.
    const conc = s === 'concrete' && !/motorway|_link/.test(k);   // Tech Parkway, part of 4th St
    return {
      T: T_ASPHALT, F, lanes: Math.min(lanes, 15), conc, col: conc ? CONCRETE : ASPHALT, lift: 0.05, layer: 2 + rank * 0.1, hw: r.width / 2 + (k === 'motorway' ? MOTORWAY.pad : 0), vehicle: true, rank,
      bike: r.bike & 3, park: r.park & 3, lb: two ? Math.min(r.lanesBack, 15) : Math.min(Math.round((r.medL || 0) * 4), 15), cyc: r.cycle, inL: r.inL, inR: r.inR,
    };
  }
  if (s === 'grass' || s === 'stepping_stones') return null;
  const hw = Math.max(0.6, r.width / 2);
  if (r.footway === 'crossing') {
    const cm = r.marking || '';
    if (BRICKS.has(s)) return { T: T_BRICK, F: 0, col: '#9C5B45', lift: 0.07, layer: 3.2, hw: 1.5 };
    // OSM crossing:markings: none drawn for no/unmarked (the curb cut stays), ladder = bars and edge lines,
    // lines = edge lines only, anything else continental bars; at a signal an unspecified crosswalk is a ladder too.
    const ladder = /ladder/.test(cm) || (/^(yes)?$/.test(cm) && (r.signal || nearSignal(r)));
    return { T: T_ZEBRA, F: ladder ? F_EDGE : /lines/.test(cm) ? F_EDGE | F_CURB : 0, col: ASPHALT, lift: 0.07, layer: 3.2, hw: XW, hide: /^(no|unmarked)$/.test(cm) };
  }
  if (k === 'steps') {
    // Steps the 5 m terrain shows as dead flat read as stairs painted on the ground: plain concrete there.
    const p = r.pts, n = p.length / 2;
    if (Math.abs(H(p[n * 2 - 2], p[n * 2 - 1]) - H(p[0], p[1])) < 0.1) return { T: T_CONCRETE, F: 0, col: '#BDB7AA', lift: 0.04, layer: 1.3, hw };
    return { T: T_STEPS, F: 0, col: '#BDB7AA', lift: 0.04, layer: 1.3, hw };
  }
  // Atlantic Drive: red brick herringbone with light granite bands (research/culc_green.md, g09)
  if (BRICKS.has(s)) return { T: T_BRICK, F: /^Atlantic Drive/.test(r.name || '') ? F_LANES : 0, col: '#9C5B45', lift: 0.04, layer: 1.2, hw };
  if (LOOSE.has(s)) return { T: T_LOOSE, F: 0, col: /gravel|compacted/.test(s) ? '#A39A86' : '#9A6A48', lift: 0.03, layer: 1.0, hw };
  if (s === 'wood') return { T: T_PLAIN, F: 0, col: '#8A6A48', lift: 0.05, layer: 1.25, hw };
  if (s === 'asphalt' && k !== 'footway') return { T: T_ASPHALT, F: 0, col: '#55565A', lift: 0.04, layer: 1.15, hw };
  // The wide walks round Tech Green (and Skiles Walkway) are concrete panels framed by 0.3 m red brick bands about
  // every 3 m; Skiles also has one wide brick band along its length (research/culc_green.md "Paths and paving").
  const p = r.pts, m = (p.length >> 2) << 1, green = r.width >= 4 && ((p[m] > -70 && p[m] < 140 && p[m + 1] > -90 && p[m + 1] < 90)
    || r.id === 'w1387780168');   // and the Ferst Dr shared path past Groseclose (bake.py PATH_ID)
  return { T: T_CONCRETE, F: (green ? F_LANES : 0) | (/^Skiles/.test(r.name || '') ? F_EDGE : 0), col: '#C8C2B4', lift: 0.04, layer: 1.1, hw };
}

const NONE = [];   // (an empty cell)
// Grid cells as Map keys: cell (i, j), and the cell a point is in.
const cellKey = (i, j) => i * 100000 + j, cellAt = (x, z, size) => cellKey(Math.floor(x / size), Math.floor(z / size));

// Ribbons drape on rows of their own, so one that should lie over another can dip under its coarser triangles.
// Raises each quad [batch, a0, a1, b0, b1] to 2 cm over the drawn ribbons of layers lo..hi (kerb tops left out) wherever
// it would dip. A function of its own: inside the module's big closure these loops run far slower.
async function raiseOver(batches, quads, lo, hi, [FX0, FZ0, FX1, FZ1], { due = () => false, rest }) {
  // tris: the triangles under the quads, [ax, ay, az, bx, by, bz, cx, cy, cz, det] end to end; lists: where each cell's start
  const CS = 3, tris = [], lists = [null], cellOf = (v) => Math.floor(v / CS);
  const MX = cellOf(FX0) - 9, MZ = cellOf(FZ0) - 9, MW = cellOf(FX1) - MX + 9, cells = new Uint32Array(MW * (cellOf(FZ1) - MZ + 9));   // a cell's place in lists, 0: none
  let nq = 0;
  for (const Q of quads) {   // (no arrays, closures or iterators per quad or sample: these loops run millions of times)
    if (!(++nq & 255) && due()) await rest();
    const P = Q[0].pos;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let n = 1; n < Q.length; n++) { const i = Q[n], x = P[i * 3], z = P[i * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let cx = cellOf(x0); cx <= cellOf(x1); cx++) for (let cz = cellOf(z0); cz <= cellOf(z1); cz++) { const k = (cz - MZ) * MW + cx - MX; if (!cells[k]) cells[k] = lists.push([]) - 1; }
  }
  for (const { pos: P, road, misc, idx } of batches) {
    const kerb = (i) => misc[i * 2] > 0 && Math.abs(road[i * 4]) > road[i * 4 + 2] + 0.01;   // (flush in a junction)
    for (let i = 0; i < idx.length; i += 3) {
      if (i % 1536 === 0 && due()) await rest();   // (every 512 triangles: one can go into many cells)
      const a = idx[i], b = idx[i + 1], c = idx[i + 2], layer = misc[a * 2 + 1];
      if (layer < lo || layer > hi || kerb(a) || kerb(b) || kerb(c)) continue;
      const ax = P[a * 3], az = P[a * 3 + 2], bx = P[b * 3], bz = P[b * 3 + 2], cx = P[c * 3], cz = P[c * 3 + 2], det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(det) < 1e-6) continue;
      let t = -1;
      for (let gx = cellOf(Math.min(ax, bx, cx)); gx <= cellOf(Math.max(ax, bx, cx)); gx++)
        for (let gz = cellOf(Math.min(az, bz, cz)); gz <= cellOf(Math.max(az, bz, cz)); gz++) { const k = cells[(gz - MZ) * MW + gx - MX]; if (k) { if (t < 0) t = tris.push(ax, P[a * 3 + 1], az, bx, P[b * 3 + 1], bz, cx, P[c * 3 + 1], cz, det) - 10; lists[k].push(t); } }
    }
  }
  const over = (x, y, z) => {   // how far they stand over (x, y - 2 cm, z); not one on another level
    const list = lists[cells[(cellOf(z) - MZ) * MW + cellOf(x) - MX]], t = tris;
    let up = 0;
    if (!list) return 0;   // paint on a street that leaves the region: nothing is laid out there
    for (let n = 0; n < list.length; n++) {
      const i = list[n];
      const cx = t[i + 6], cz = t[i + 8], l = ((t[i + 5] - cz) * (x - cx) + (cx - t[i + 3]) * (z - cz)) / t[i + 9], m = ((cz - t[i + 2]) * (x - cx) + (t[i] - cx) * (z - cz)) / t[i + 9];
      if (l < -0.001 || m < -0.001 || l + m > 1.001) continue;
      const d = l * t[i + 1] + m * t[i + 4] + (1 - l - m) * t[i + 7] + 0.02 - y;
      if (d > up && d < 0.6) up = d;
    }
    return up;
  };
  for (const Q of quads) {   // triangles a b c and b d c, sampled on a 3 x 3 grid
    const P = Q[0].pos, a = Q[1], b = Q[2], c = Q[3], d = Q[4];
    let up = 0;
    if (due()) await rest();
    for (let i = 0; i < 9; i++) {
      const s = (i % 3) / 2, t = Math.floor(i / 3) / 2, far = s + t > 1, o = (far ? d : a) * 3, p = (far ? c : b) * 3, q = (far ? b : c) * 3, f = far ? 1 - s : s, g = far ? 1 - t : t;
      up = Math.max(up, over(P[o] * (1 - f - g) + P[p] * f + P[q] * g, P[o + 1] * (1 - f - g) + P[p + 1] * f + P[q + 1] * g, P[o + 2] * (1 - f - g) + P[p + 2] * f + P[q + 2] * g));
    }
    if (up) { P[a * 3 + 1] += up; P[b * 3 + 1] += up; P[c * 3 + 1] += up; P[d * 3 + 1] += up; }
  }
}

// The drawn height of the ribbons, for what stands on them: (x, z, top) -> the highest ribbon at (x, z) not above top, or
// -Infinity. Paint, kerb faces and street furniture are left out. Reads the batches once and keeps the ribbons' quads
// (a b c and b d c; d = c for a lone triangle) in 8 m cells, coordinates in 16 bits: 7 cm across, 4 mm up.
export async function ribbonHeights(batches, box, { due = () => false, rest, buckets }) {
  const put = packer(box);
  let n = 0;
  for (const b of batches) n += b.idx.length / 3;
  const Q = new Uint16Array(n * 12);
  const P = [0, 0, 0, 0];
  n = 0;
  for (const { pos, road, misc, idx } of batches) for (let i = 0; i < idx.length; i += 3) {
    if (i % 12288 === 0 && due()) await rest();
    const a = idx[i], b = idx[i + 1], c = idx[i + 2], T = Math.abs(road[a * 4 + 3]) & 7, layer = misc[a * 2 + 1];
    const quad = idx[i + 3] === b && idx[i + 5] === c && idx[i + 4] === c + 1;
    P[0] = a; P[1] = b; P[2] = c; P[3] = quad ? c + 1 : c;
    if (quad) i += 3;
    if (T === T_ZEBRA || (T === T_PLAIN && (layer < 1 || layer > 3))) continue;
    const area = (o) => Math.abs((pos[b * 3] - pos[o * 3]) * (pos[c * 3 + 2] - pos[o * 3 + 2]) - (pos[b * 3 + 2] - pos[o * 3 + 2]) * (pos[c * 3] - pos[o * 3]));
    if (area(a) < 1e-4 && area(P[3]) < 1e-4) continue;   // upright
    for (let k = 0; k < 4; k++) put(Q, n * 12 + k * 3, pos, P[k] * 3);
    n++;
  }
  if (due()) await rest();
  return quadHeights(Q.slice(0, n * 12), box, 8, buckets);
}
const QY0 = -60, QKY = 65535 / 260;
const packer = ([x0, z0, x1, z1]) => {
  const kx = 65535 / (x1 - x0), kz = 65535 / (z1 - z0);
  return (Q, o, P, v) => { Q[o] = Math.max(0, Math.min(65535, (P[v] - x0) * kx + 0.5)); Q[o + 1] = (P[v + 1] - QY0) * QKY + 0.5; Q[o + 2] = Math.max(0, Math.min(65535, (P[v + 2] - z0) * kz + 0.5)); };
};
// Q: quads packed as above. CS: cell size (m). buckets: fewer lists than cells, which then share them (for quads that
// lie in a few places of a big box).
function quadHeights(Q, [FX0, FZ0, FX1, FZ1], CS, buckets) {
  const Y0 = QY0, KY = QKY, KX = 65535 / (FX1 - FX0), KZ = 65535 / (FZ1 - FZ0), n = Q.length / 12;
  const NX = Math.ceil((FX1 - FX0) / CS), NZ = Math.ceil((FZ1 - FZ0) / CS), cell = (v, k, n) => Math.min(n - 1, Math.floor(v / k / CS));
  const M = buckets || NX * NZ, start = new Uint32Array(M + 1);
  const cells = (q, f) => {
    const o = q * 12, x1 = cell(Math.max(Q[o], Q[o + 3], Q[o + 6], Q[o + 9]), KX, NX), z1 = cell(Math.max(Q[o + 2], Q[o + 5], Q[o + 8], Q[o + 11]), KZ, NZ);
    for (let j = cell(Math.min(Q[o + 2], Q[o + 5], Q[o + 8], Q[o + 11]), KZ, NZ); j <= z1; j++) for (let i = cell(Math.min(Q[o], Q[o + 3], Q[o + 6], Q[o + 9]), KX, NX); i <= x1; i++) f((j * NX + i) % M, q);
  };
  for (let q = 0; q < n; q++) cells(q, (c) => { start[c]++; });
  for (let c = 0, t = 0; c < start.length; c++) start[c] = t += start[c];   // (ends for now: filling counts them down)
  const list = new (n < 65536 ? Uint16Array : Uint32Array)(start[M]);
  for (let q = 0; q < n; q++) cells(q, (c, q) => { list[--start[c]] = q; });
  return (x, z, top) => {
    const X = (x - FX0) * KX, Z = (z - FZ0) * KZ, i = Math.floor((x - FX0) / CS), j = Math.floor((z - FZ0) / CS);
    if (!(i >= 0 && j >= 0 && i < NX && j < NZ)) return -Infinity;
    let y = -1;
    const lim = (top - Y0) * KY, c = (j * NX + i) % M;
    for (let e = start[c], e1 = start[c + 1]; e < e1; e++) {
      const o = list[e] * 12, bx = Q[o + 3], by = Q[o + 4], bz = Q[o + 5], cx = Q[o + 6], cy = Q[o + 7], cz = Q[o + 8];
      const s = (bz - cz) * (X - cx) + (cx - bx) * (Z - cz);
      for (let t = 0; t < 12; t += 9) {   // triangles a b c and d b c
        const ax = Q[o + t], az = Q[o + t + 2], det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), l = s / det;
        if (!det || l < -0.001 || l > 1.001) continue;
        const m = ((cz - az) * (X - cx) + (ax - cx) * (Z - cz)) / det;
        if (m < -0.001 || l + m > 1.001) continue;
        const h = l * Q[o + t + 1] + m * by + (1 - l - m) * cy;
        if (h > y && h <= lim) y = h;
      }
    }
    return y < 0 ? -Infinity : y / KY + Y0;
  };
}

// The floors landmarks lay over the ground (paving, plazas, beds, lawns), as quads for quadHeights. A floor is a piece of
// joined up-facing triangles, level enough to walk on, that has 40 m2 or a quarter of what lies under NEAR also under HI
// and is wide: benches, rims and low walls have a mean width (twice the area over the length of the outline) under WIDE.
// A kerb is narrow too, but all of it lies under KERB.
// Water is blue. What lies less than LO over the ground is left out, and what lies over REACH: there a floor needs a
// collider. (Where the ground falls away under a plaza, its floor is the same one.)
const LO = 0.04, HI = 0.35, NEAR = 0.6, REACH = 2, WIDE = 0.6, KERB = 0.25;
export const pavingQuads = (...a) => done(pavingSteps(...a));
export function* pavingSteps(groups, heightAt, box) {   // the same, a mesh or a loop at a time (breathe.js)
  const L = yield* levelTriangles(groups, heightAt), { tri, top } = L, n = top.length;
  yield;
  const { id, part, slots } = joinCorners(tri, n);
  yield;
  const floor = wide(L, n, id, part, slots);
  yield;
  const put = packer(box), Q = new Uint16Array(n * 12), has = (i, v) => id[i * 3] === v || id[i * 3 + 1] === v || id[i * 3 + 2] === v;
  let q = 0, last = -1;   // last: the triangle of the quad before, while it is alone
  for (let i = 0; i < n; i++) {
    if (top[i] < LO || !floor[part[i]]) continue;
    let a = -1, d = -1, common = 0;   // the corners the two do not share
    if (last >= 0) for (let k = 0; k < 3; k++) { if (has(i, id[last * 3 + k])) common++; else a = k; if (!has(last, id[i * 3 + k])) d = k; }
    if (common === 2 && d >= 0) {   // one quad: a b c and d b c
      for (let k = 0; k < 3; k++) put(Q, q * 12 - 12 + k * 3, tri, last * 9 + ((a + k) % 3) * 3);
      put(Q, q * 12 - 3, tri, i * 9 + d * 3);
      last = -1;
    } else {
      for (let k = 0; k < 4; k++) put(Q, q * 12 + k * 3, tri, i * 9 + Math.min(k, 2) * 3);
      last = i; q++;
    }
  }
  return Q.slice(0, q * 12);
}
// (These run once, on 0.5M triangles. One loop each: a loop compiles alone, so boot pays for few recompilations.)
// -> tri: x y z of three corners; mid, top: how far the middle and the highest sample are over the ground.
const AT = [0.9, 0.05, 0.05, 0.34, 0.05, 0.9, 0.05, 0.33];   // where a triangle is sampled: near the corners, last the middle
function* levelTriangles(groups, heightAt) {
  const out = { tri: [], mid: [], top: [] };
  const scan = (o) => {
    const A = o.geometry?.attributes, P = A?.position?.array;
    if (!o.isMesh || o.isInstancedMesh || !P || A.position.itemSize !== 3 || [].concat(o.material)[0].transparent) return;
    const e = o.matrixWorld.elements, I = o.geometry.index?.array;
    let W = P;   // corners in the world: most landmarks are built there
    if (e.some((v, k) => v !== (k % 5 ? 0 : 1))) {
      W = new Float32Array(P.length);
      for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) W[i + k] = e[k] * P[i] + e[4 + k] * P[i + 1] + e[8 + k] * P[i + 2] + e[12 + k];
    }
    levelIn(W, I, A.color, heightAt, out, o.userData?.floor);   // floor: everything of this mesh that faces up is ground (bowls, basins)
  };
  const all = [];
  for (const g of groups) { g.updateMatrixWorld(); g.traverseVisible((o) => all.push(o)); }
  for (const o of all) { scan(o); yield; }
  return out;
}
function levelIn(W, I, C, heightAt, { tri, mid, top }, all) {
  for (let i = 0, n = I ? I.length : W.length / 3; i + 2 < n; i += 3) {
    const a = (I ? I[i] : i) * 3, b = (I ? I[i + 1] : i + 1) * 3, c = (I ? I[i + 2] : i + 2) * 3, x = W[a], y = W[a + 1], z = W[a + 2];
    const ux = W[b] - x, uz = W[b + 2] - z, vx = W[c] - x, vz = W[c + 2] - z, Y = uz * vx - ux * vz;
    if (Y < 1e-4) continue;
    if (all) { tri.push(x, y, z, W[b], W[b + 1], W[b + 2], W[c], W[c + 1], W[c + 2]); mid.push(0.3); top.push(0.3); continue; }
    const uy = W[b + 1] - y, vy = W[c + 1] - y, X = uy * vz - uz * vy, Z = ux * vy - uy * vx;
    if (Y * Y < 0.64 * (X * X + Y * Y + Z * Z)) continue;   // over 37 degrees
    if (y - heightAt(x, z) > REACH + 1.2 * (Math.abs(ux) + Math.abs(uz) + Math.abs(vx) + Math.abs(vz))) continue;   // a roof, a sill: nowhere near
    let lo = 9, hi = -9, d = 0;
    for (let k = 0; k < 4; k++) {
      const s = AT[k], t = AT[k + 4];
      d = y + s * uy + t * vy - heightAt(x + s * ux + t * vx, z + s * uz + t * vz);
      if (d < lo) lo = d;
      if (d > hi) hi = d;
    }
    if (lo > REACH || hi < 0 || (C && C.getZ(a / 3) > 2 * C.getX(a / 3) + 0.02)) continue;
    tri.push(x, y, z, W[b], W[b + 1], W[b + 2], W[c], W[c + 1], W[c + 2]);
    mid.push(d); top.push(hi);
  }
}
// Triangles with a common corner (2 cm) are one piece. -> part: a triangle of the piece each one is in; id: the first
// corner at the place of each; slots: a hash table to use again.
function joinCorners(tri, n) {
  const part = new Int32Array(n), id = new Int32Array(n * 3), cm = new Int32Array(n * 9), mask = (1 << Math.ceil(Math.log2(n * 6 + 2))) - 1, slots = new Int32Array(mask + 1);
  const of = (i) => { while (part[i] !== i) i = part[i] = part[part[i]]; return i; };
  for (let i = 0; i < n * 9; i++) cm[i] = Math.round(tri[i] * 50);
  for (let i = 0; i < n; i++) part[i] = i;
  for (let v = 0; v < n * 3; v++) {
    const x = cm[v * 3], y = cm[v * 3 + 1], z = cm[v * 3 + 2];
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791), f;
    for (h ^= h >>> 15; (f = slots[h &= mask] - 1) >= 0 && (cm[f * 3] !== x || cm[f * 3 + 1] !== y || cm[f * 3 + 2] !== z); h++);
    if (f < 0) { slots[h] = v + 1; id[v] = v; } else { id[v] = f; part[of((v / 3) | 0)] = of((f / 3) | 0); }
  }
  for (let i = 0; i < n; i++) part[i] = of(i);
  return { part, id, slots };
}
// Which pieces are wide and low enough. An edge of the outline is one that is met once.
function wide({ tri, mid, top }, n, id, part, slots) {
  const area = new Float32Array(n), rim = new Float32Array(n), near = new Float32Array(n), low = new Float32Array(n), high = new Float32Array(n), mask = slots.length - 1;
  slots.fill(0);
  for (let e = 0; e < n * 3; e++) {
    const l = e % 3 === 2 ? e - 2 : e + 1, a = id[e], b = id[l], i = (e / 3) | 0, p = part[i], dx = tri[e * 3] - tri[l * 3], dz = tri[e * 3 + 2] - tri[l * 3 + 2], len = Math.sqrt(dx * dx + dz * dz);
    let h = Math.imul(Math.min(a, b), 73856093) ^ Math.imul(Math.max(a, b), 19349663), f;
    for (h ^= h >>> 15; (f = slots[h &= mask] - 1) >= 0; h++) { const g = id[f], j = id[f % 3 === 2 ? f - 2 : f + 1]; if ((g === a && j === b) || (g === b && j === a)) break; }
    if (f < 0) { slots[h] = e + 1; rim[p] += len; } else rim[p] -= len;
    if (e % 3) continue;
    const v = i * 9, s = ((tri[v + 5] - tri[v + 2]) * (tri[v + 6] - tri[v]) - (tri[v + 3] - tri[v]) * (tri[v + 8] - tri[v + 2])) / 2;
    area[p] += s;
    if (top[i] > high[p]) high[p] = top[i];
    if (mid[i] < NEAR) near[p] += s;
    if (mid[i] < HI) low[p] += s;
  }
  return area.map((s, p) => ((2 * s >= WIDE * rim[p] || high[p] < KERB) && low[p] > 0 && low[p] >= Math.min(40, near[p] / 4) ? 1 : 0));
}

// Of the stop lines that traffic in the same lanes meets within 15 m (45 m where sameJunction says they belong to one
// signalised junction) only the first is kept. A sign gives way to a signal, and a line before a fork (where a ramp
// only leaves the street) to one at the crossing. list: ctx.ground.approaches entries.
export function oneLine(list, sameJunction) {
  const ahead = (a, b) => {   // metres from a's line on to b's, NaN in other lanes
    const dx = b.x - a.x, dz = b.z - a.z, o = dz * a.tx - dx * a.tz;
    return a.tx * b.tx + a.tz * b.tz > 0.9 && Math.min(a.r, o + b.r) - Math.max(a.l, o + b.l) > 1 ? (dx * (a.tx + b.tx) + dz * (a.tz + b.tz)) / 2 : NaN;
  };
  const memo = new Map();
  const kept = (b, j) => {
    if (!memo.has(b)) memo.set(b, true).set(b, !list.some((a, i) => {   // (true first: no endless loop on a ring of lines)
      if (a === b || Math.abs(a.x - b.x) > 45 || Math.abs(a.z - b.z) > 45) return false;
      const f = ahead(a, b);
      if (a.signal !== b.signal) return a.signal && Math.abs(f) < 15;
      const near = Math.abs(f) < 15 || (Math.abs(f) < 45 && sameJunction(a, b));
      return near && (!a.fork !== !b.fork ? b.fork : f > 0.01 || (f > -0.01 && i < j)) && kept(a, i);
    }));
    return memo.get(b);
  };
  return list.filter(kept);
}

// ------------------------------------------------------------------ small geometry helpers (flat [x, z, ...] rings)
function inRing(x, z, r) {
  let inside = false;
  for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) {
    const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function bbox(r) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); }
  return [a, b, c, d];
}
function ringArea(r) {
  let a = 0;
  for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) a += r[j * 2] * r[i * 2 + 1] - r[i * 2] * r[j * 2 + 1];
  return a / 2;
}
function hull(pts) { // [[x, z]] -> convex hull, counter-clockwise in (x, z)
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function clipHalf(poly, a, b, c) { // keep a*x + b*z + c >= 0 (Sutherland-Hodgman, one plane)
  const out = [];
  for (let i = 0, n = poly.length / 2; i < n; i++) {
    const j = (i + 1) % n, x0 = poly[i * 2], z0 = poly[i * 2 + 1], x1 = poly[j * 2], z1 = poly[j * 2 + 1];
    const f0 = a * x0 + b * z0 + c, f1 = a * x1 + b * z1 + c;
    if (f0 >= 0) out.push(x0, z0);
    if ((f0 >= 0) !== (f1 >= 0)) { const t = f0 / (f0 - f1); out.push(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); }
  }
  return out;
}
function minAreaRect(ring) { // oriented bounding rectangle of the hull: centre, long axis, long and short side
  const pts = [];
  for (let i = 0; i < ring.length; i += 2) pts.push([ring[i], ring[i + 1]]);
  const h = hull(pts);
  let best = null;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-6) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const q of h) { const u = q[0] * ux + q[1] * uz, v = -q[0] * uz + q[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) {
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
      best = { A, cx: cu * ux - cv * uz, cz: cu * uz + cv * ux, ux, uz, a: u1 - u0, b: v1 - v0 };
    }
  }
  if (!best) return null;
  if (best.b > best.a) { [best.a, best.b] = [best.b, best.a]; [best.ux, best.uz] = [-best.uz, best.ux]; }
  return { cx: best.cx, cz: best.cz, ux: best.ux, uz: best.uz, L: best.a, S: best.b };
}
function selfCrosses(r) {
  const n = r.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = r[i * 2], az = r[i * 2 + 1], bx = r[((i + 1) % n) * 2], bz = r[((i + 1) % n) * 2 + 1];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const cx = r[j * 2], cz = r[j * 2 + 1], dx = r[((j + 1) % n) * 2], dz = r[((j + 1) % n) * 2 + 1];
      const d1 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d2 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
      const d3 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d4 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
      if (d1 * d2 < 0 && d3 * d4 < 0) return true;
    }
  }
  return false;
}
// Offset a polyline both ways (mitred) into a closed ring.
function bufferLine(p, hw) {
  const n = p.length / 2, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = p[b * 2] - p[a * 2], tz = p[b * 2 + 1] - p[a * 2 + 1];
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    let m = 1;
    if (i > 0 && i < n - 1) {
      const ox = p[(i + 1) * 2] - p[i * 2], oz = p[(i + 1) * 2 + 1] - p[i * 2 + 1], ol = Math.hypot(ox, oz) || 1;
      m = 1 / Math.max(0.5, (tx * ox + tz * oz) / ol);
    }
    const sx = -tz * hw * m, sz = tx * hw * m;
    L.push(p[i * 2] - sx, p[i * 2 + 1] - sz); R.push(p[i * 2] + sx, p[i * 2 + 1] + sz);
  }
  const ring = [...R];
  for (let i = n - 1; i >= 0; i--) ring.push(L[i * 2], L[i * 2 + 1]);
  return ring;
}
// p with points added so no segment is longer than step metres.
function densify(p, step) {
  const o = [p[0], p[1]];
  for (let i = 2; i < p.length; i += 2) {
    const k = Math.max(1, Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / step));
    for (let j = 1; j <= k; j++) o.push(p[i - 2] + ((p[i] - p[i - 2]) * j) / k, p[i - 1] + ((p[i + 1] - p[i - 1]) * j) / k);
  }
  return o;
}
function rev(p) { const o = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; }
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ GLSL
const GLSL_GROUND = /* glsl */ `
// Ground break-up, all in world space: macro patches (~50 m), mid clumps (~5 m), fine brush (~0.5 m), and blades and
// grit (17, 5 and 2 cm), each gone before it gets smaller than two pixels.
vec3 groundVariation(vec3 c, vec2 p, float dist) {
  float veg = clamp((c.g - max(c.r, c.b)) * 10.0, 0.0, 1.0);
  float m1 = fbm3(p * 0.017);
  float m0 = vnoise(p * 0.0045 + 5.3);
  float m2 = fbm3(p * 0.16 + 31.7);
  float m3 = vnoise(p * 1.9 + 7.3);
  float fk = 1.0 - smoothstep(20.0, 80.0, dist);
  float mk = 1.0 - smoothstep(600.0, 1800.0, dist);
  // Lawns: warm dry patches and deeper lush ones (tens of metres), darker clumps (metres), a fine brush.
  vec3 dry = c * vec3(1.20, 1.04, 0.78);
  vec3 lush = c * vec3(0.74, 0.88, 0.80);
  float pick = smoothstep(0.25, 0.75, m1 * 0.75 + m0 * 0.5 - 0.12);
  c = mix(c, mix(lush, dry, pick), veg * 0.9) * (1.0 - 0.08 * veg);
  c *= 1.0 + (m2 - 0.5) * (0.10 + 0.36 * veg) * mk + (m3 - 0.5) * 0.30 * fk * (0.35 + 0.65 * veg);
  c *= 1.0 - (1.0 - veg) * 0.10 * smoothstep(0.45, 0.8, m1);
  vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * p;
  vec3 k = 1.0 - smoothstep(0.22, 0.5, max(length(dFdx(p)), length(dFdy(p))) * vec3(6.0, 17.0, 43.0));
  float g1 = (vnoise(q * 6.0) - 0.5) * k.x, g2 = (vnoise(q * vec2(23.0, 11.0) + 9.0) - 0.5) * k.y, g3 = (vnoise(p * vec2(31.0, 55.0)) - 0.5) * k.z;
  c *= 1.0 + (g1 * 0.24 + g2 * 0.34 + g3 * 0.5) * (0.22 + 0.78 * veg);
  c = mix(c, c * vec3(1.18, 1.06, 0.80), veg * smoothstep(0.15, 0.4, g2 + 0.5 * g1));   // a few dry blades
  return c;
}
`;

const TERRAIN_PARS = /* glsl */ `
uniform sampler2D uCovF;
uniform sampler2D uCovC;
uniform vec4 uRF;
uniform vec4 uRC;
uniform vec3 uWater;
uniform vec3 uWaterTrees;
${GLSL_GROUND}
vec3 farCover(vec2 p) {
  float m = fbm3(p * 0.0035 + 3.1);
  float k = vnoise(p * 0.03 + 9.0);
  vec3 c = mix(vec3(0.075, 0.13, 0.045), vec3(0.24, 0.23, 0.21), smoothstep(0.42, 0.62, m));
  return mix(c, vec3(0.15, 0.30, 0.07), 0.25 * smoothstep(0.55, 0.8, k));
}
`;

const TERRAIN_MAIN = /* glsl */ `
vec2 p = vWorld.xz;
vec3 toCam = vWorld - uCamPos;
float dist = length(toCam);
// Sharper-than-bilinear lookup (edges blur over ~0.4 texel, not 1) plus a little world-space jitter, so painted
// edges read as organic boundaries instead of texels. Mip selection keeps the plain derivatives.
float nearK = 1.0 - smoothstep(30.0, 120.0, dist);
vec2 pj = p + (vec2(vnoise(p * 0.9 + 3.0), vnoise(p * 0.9 + 41.0)) - 0.5) * 0.7 * nearK;
vec2 uf = (pj - uRF.xy) * uRF.zw;
vec2 uc = (p - uRC.xy) * uRC.zw;
vec2 szF = vec2(textureSize(uCovF, 0));
vec2 tf = uf * szF - 0.5;
vec2 ufs = (floor(tf) + smoothstep(0.22, 0.78, fract(tf)) + 0.5) / szF;
vec4 cf = textureGrad(uCovF, ufs, dFdx(uf), dFdy(uf));
vec4 cc = texture(uCovC, uc);
vec2 ef = min(uf, 1.0 - uf) / uRF.zw;
vec2 ec = min(uc, 1.0 - uc) / uRC.zw;
float wf = smoothstep(0.0, 30.0, min(ef.x, ef.y));
float wc = smoothstep(-20.0, 150.0, min(ec.x, ec.y));
vec4 cv = mix(cc, cf, wf);
float a = mix(1.0, cv.a, wc);
vec3 gc = mix(farCover(p), clamp(cv.rgb / max(cv.a, 0.02), 0.0, 1.0), wc);
gc = groundVariation(gc, p, dist);
// Water: the cover's alpha is 0 on water. It reflects the sky, with a dark band of trees near the horizon; a slow swell
// and two crossing ripples, each gone before it gets smaller than two pixels; darker along the shore; a sun glint.
float wet = 1.0 - a;
float wm = clamp((wet - 0.5) / max(fwidth(wet) * 1.5, 0.002) + 0.5, 0.0, 1.0);
if (wm > 0.0) {
  vec3 V = toCam / max(dist, 1e-3);
  vec2 w0 = p * 0.3 + uTime * 0.05, w1 = mat2(0.8, 0.6, -0.6, 0.8) * p * vec2(1.2, 0.8) + uTime * vec2(0.48, 0.05), w2 = mat2(0.6, -0.8, 0.8, 0.6) * p * vec2(3.5, 2.4) - uTime * vec2(2.45, 0.2);
  vec3 rk = 1.0 - smoothstep(0.2, 0.5, max(length(dFdx(p)), length(dFdy(p))) * vec3(0.3, 1.2, 3.5));
  vec2 rp = (vec2(vnoise(w0), vnoise(w0 + 57.0)) - 0.5) * 0.07 * rk.x + (vec2(vnoise(w1), vnoise(w1 + 37.0)) - 0.5) * 0.15 * rk.y + (vec2(vnoise(w2), vnoise(w2 + 17.0)) - 0.5) * 0.13 * rk.z;
  vec3 N = normalize(vec3(rp.x, 1.0, rp.y));
  vec3 R = reflect(V, N);
  float fres = 0.05 + 0.95 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
  vec3 skyR = mix(horizonColor(R), uSkyMid, smoothstep(0.0, 0.6, R.y));
  skyR = mix(uWaterTrees * skyR, skyR, smoothstep(0.03, 0.20, R.y));
  float shore = 1.0 - smoothstep(0.0, 0.16, mix(cc.a, textureLod(uCovF, uf, 2.0).a, wf));   // 1 = open water
  vec3 wcol = mix(uWater, skyR, clamp(0.12 + fres, 0.0, 1.0)) * (0.65 + 0.35 * shore);
  gc = mix(gc, wcol, wm);
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), wm));
  emissive += uSunColor * pow(max(dot(R, uSunDirSky), 0.0), 400.0) * 1.5 * wm * (1.0 - uNight);
}
albedo = gc;
// Far away the ground melts into the horizon colour (fog alone is capped).
float far = smoothstep(4000.0, 8500.0, length(toCam.xz));   // level distance: from a rocket 15 km up the city is still there
albedo *= 1.0 - far;
if (far > 0.0) emissive += horizonColor(toCam / max(dist, 1e-3)) * (1.0 - fogAmount(vWorld)) * far;
`;

const ROAD_VERT_PARS = /* glsl */ `
attribute vec2 aRoad;
attribute vec4 aSide;
attribute vec4 aTint;
varying vec4 vRoad;
varying vec4 vMisc;
`;
const ROAD_VERT_MAIN = 'vRoad = vec4(aSide.x * 0.005, aRoad.x, aSide.y * 0.005, aRoad.y);';
// Street vertices on the graphics card, 32 bytes each: position; aRoad: metres along, code; aSide: metres across and half width in
// 5 mm steps (a half width of 99 and more only says "no edge near"), aMisc.x in 1/256, the layer in 1/1000; aTint: the root of the colour.
export async function roadGeometry(list, { due = () => false, rest } = {}) {   // list: batches { pos, col, road, misc, n }
  const n = list.reduce((s, b) => s + b.n, 0), P = new Float32Array(n * 3), R = new Float32Array(n * 2), S = new Int16Array(n * 4), C = new Uint8Array(n * 4);
  const five = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 200)));
  let i = 0;
  for (const { pos, col, road, misc, n } of list) for (let k = 0; k < n; k++, i++) {
    if (!(k & 4095) && due()) await rest();
    const a = i * 3, b = i * 4, p = k * 3, q = k * 4;
    for (let c = 0; c < 3; c++) { P[a + c] = pos[p + c]; C[b + c] = Math.round(Math.sqrt(col[p + c]) * 255); }
    R[i * 2] = road[q + 1]; R[i * 2 + 1] = road[q + 3];
    S[b] = five(road[q]); S[b + 1] = five(road[q + 2]); S[b + 2] = Math.round(misc[k * 2] * 256); S[b + 3] = Math.round(misc[k * 2 + 1] * 1000);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('aRoad', new THREE.BufferAttribute(R, 2));
  g.setAttribute('aSide', new THREE.BufferAttribute(S, 4));
  g.setAttribute('aTint', new THREE.BufferAttribute(C, 4, true));
  return g;
}
// Layering without polygon offset: pull each ribbon a tiny fraction of its distance toward the camera. Moving a
// point along its view ray keeps its pixel and only lowers its depth. This only breaks exact ties (under 1 mm when
// walking): ribbons that overlap on different heights are trimmed or have their pattern faded where they meet, and a
// layer meant to be seen on top of another needs a real lift of 3 cm or more.
const ROAD_VERT_WORLD = /* glsl */ `
vMisc = vec4(aSide.z / 256.0, aSide.w * 0.001, wp.x, wp.z);
wp.xyz = mix(wp.xyz, uCamPos, vMisc.y * 0.0004);
`;
const ROAD_PARS = /* glsl */ `
varying vec4 vRoad;
varying vec4 vMisc;
uniform vec3 uYellow;
uniform vec3 uWhite;
uniform vec3 uMotor;
uniform vec3 uCurb;
uniform vec3 uMortar;
uniform vec3 uBrick;
uniform vec3 uGranite;
${GLSL_GROUND}
float aaLine(float d, float w) {
  float fw = max(fwidth(d), 1e-4);
  return clamp((0.5 * w - abs(d)) / fw + 0.5, 0.0, 1.0) * clamp(w / fw, 0.0, 1.0);
}
// Running-bond pavers (0.22 x 0.11 m) in ribbon coordinates.
vec3 pavers(vec3 c, float u, float v, float fk, float n2) {
  float row = floor(u / 0.11);
  float off = mod(row, 2.0) * 0.11;
  float cell = floor((v + off) / 0.22);
  vec3 bc = c * (0.84 + 0.30 * hash2(vec2(row + 97.0, cell)));
  float mortar = max(aaLine((fract(u / 0.11 + 0.5) - 0.5) * 0.11, 0.014), aaLine((fract((v + off) / 0.22 + 0.5) - 0.5) * 0.22, 0.014));
  return mix(c * (1.0 + n2 * 0.12), mix(bc, uMortar, mortar * 0.75), fk);
}
// Herringbone read as chevron columns: 0.2 m columns of bricks laid at 45 degrees, alternating per column.
vec3 herring(vec3 c, float u, float v, float fk, float n2) {
  float col = floor(u / 0.2);
  float w = (v + (mod(col, 2.0) * 2.0 - 1.0) * u) / 0.1414;
  vec3 bc = c * (0.84 + 0.30 * hash2(vec2(col + 31.0, floor(w))));
  float mortar = max(aaLine((fract(u / 0.2 + 0.5) - 0.5) * 0.2, 0.014), aaLine((fract(w + 0.5) - 0.5) * 0.1414, 0.014));
  return mix(c * (1.0 + n2 * 0.12), mix(bc, uMortar, mortar * 0.75), fk);
}
`;
const ROAD_MAIN = /* glsl */ `
vec3 fn = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
n = fn;
float u = vRoad.x, v = vRoad.y, hw = vRoad.z, au = abs(u);
int code = int(abs(vRoad.w) + 0.5);
int T = code & 7;
int F = (code >> 3) & 63;
float lanes = float((code >> 9) & 15);
vec2 p = vMisc.zw;
float jf = min(vMisc.x, 1.0);
int mk = int(max(vMisc.x - 1.0, 0.0) + 0.5);   // M_FWD .. M_BARE
float dist = length(vWorld - uCamPos);
float fk = 1.0 - smoothstep(15.0, 60.0, dist);
// brick and paver joints fade out before they shrink under a pixel (they alias into ragged blocks)
float fkB = fk * (1.0 - smoothstep(0.04, 0.11, max(fwidth(u), fwidth(v))));
float n1 = vnoise(p * 2.3) - 0.5;
float n2 = fbm3(p * 0.07) - 0.5;
vec3 c = vColor;
if (T == 5) {
  // Crosswalk paint only (the road shows between): 0.6 m continental bars at 1.8 m pitch and/or 0.3 m edge lines.
  float bars = (F & 16) != 0 ? 0.0 : aaLine((fract(v / 1.8) - 0.5) * 1.8, 0.6) * step(au, hw - 0.2);
  float rails = (F & 4) != 0 ? aaLine(au - (hw - 0.15), 0.3) : 0.0;
  if (max(bars, rails) < 0.5) discard;
  c = uWhite * (1.0 + n1 * 0.08 * fk + n2 * 0.1);
} else if (T == 1) {
  float jl = (mk & 8) != 0 ? 0.0 : jf, jr = (mk & 16) != 0 ? 0.0 : jf;   // what each edge line has of it
  if ((mk & 32) != 0) jf = 0.0;
  c *= 1.0 + n1 * 0.10 * fk + n2 * 0.16;
  float fv = fwidth(v);
  float dash = mix(step(fract(v / 12.0), 0.25), 0.25, smoothstep(0.6, 2.5, fv));
  // Travel lanes sit between the bike lanes / parking lanes on either side (left = u < 0; u > 0 is the forward side).
  float bL = float((code >> 13) & 1) * 1.5, bR = float((code >> 14) & 1) * 1.5;
  float pL = float((code >> 15) & 1) * 2.2, pR = float((code >> 16) & 1) * 2.2;
  float lb = float((code >> 17) & 15);
  // Cycle lanes (road.cycle, see CT_W / BT_W): between the kerb and the bike and parking lanes.
  int cy = (code >> 21) & 3;
  float cL = cy == 1 ? ${CT_W.toFixed(2)} : 0.0, cR = cy == 2 ? ${CT_W.toFixed(2)} : cy == 3 ? ${BT_W.toFixed(2)} : 0.0;
  float mL = (F & 1) == 0 && lb > 7.5 ? lb * 0.25 : 0.0;   // a hatched median (road.medL), 2 m or wider: less is the lanes back of a two-way street without a centre line
  float e0 = -hw + bL + pL + cL + mL, e1 = hw - bR - pR - cR;
  // Motorways: the lanes sit between the inner (yellow) and outer (white) edge lines; the rest is shoulder (uMotor =
  // pad, inner, outer; see MOTORWAY).
  if ((F & 8) != 0) { e0 = -hw + uMotor.y; e1 = hw - uMotor.z; }
  float lw = (e1 - e0) / max(lanes, 1.0);
  bool two = (F & 1) != 0;
  // Odd lane count with no direction split: a two-way left-turn lane in the middle.
  bool twl = two && lb < 0.5 && lanes > 2.5 && mod(lanes, 2.0) > 0.5;
  float uc = lb > 0.5 ? e0 + lw * lb : 0.5 * (e0 + e1);
  if ((mk & (two && u < uc ? 2 : 1)) != 0) dash = 1.0;
  if (vRoad.w < 0.0) {   // concrete: a joint every 5 m and one along each lane line
    float lj = clamp(floor((u - e0) / lw + 0.5), 0.0, lanes);
    c *= 1.0 - 0.3 * max(aaLine((fract(v / 5.0) - 0.5) * 5.0, 0.04), aaLine(u - e0 - lj * lw, 0.04));
  }
  if (two) {
    float dc = abs(u - uc);
    float y = twl ? max(aaLine(dc - lw * 0.5 - 0.11, 0.1), aaLine(dc - lw * 0.5 + 0.11, 0.1) * dash) : aaLine(dc - 0.11, 0.1);
    c = mix(c, uYellow, y * jf);
  }
  if ((F & 2) != 0 && lanes > 1.5) {
    float d = two ? abs(u - uc) - (twl ? lw * 0.5 : 0.0) : u - e0;
    float nl = two ? (lb > 0.5 ? (u > uc ? lanes - lb : lb) : floor(lanes * 0.5)) : lanes;
    float r = d / lw, k = floor(r + 0.5);
    float on = step(0.5, k) * step(k, nl - 0.99);
    // Motorways with four or more lanes: the median lane is the HOV lane, behind a solid double white line (Georgia's
    // HOV lanes on the Connector), with a diamond in the lane every 160 m.
    bool hov = (F & 8) != 0 && lanes > 3.5;
    if (hov && k > 0.5 && k < 1.5) {
      float dl = (r - 1.0) * lw;
      c = mix(c, uWhite, max(aaLine(dl - 0.22, 0.12), aaLine(dl + 0.22, 0.12)) * jf);
    } else c = mix(c, uWhite, aaLine((r - k) * lw, 0.12) * on * dash * jf);
    if (hov) {
      float dm = abs(u - e0 - lw * 0.5) / 0.85 + abs(mod(v, 160.0) - 80.0) / 5.5;
      c = mix(c, uWhite, aaLine((dm - 1.0) * 0.85, 0.16) * step(abs(mod(v, 160.0) - 80.0), 5.6) * jf);
    }
  }
  // Edge lines: the bike-lane line where there is one, else the arterial edge line; yellow on a divided road's left.
  if (bR + pR + cR > 0.0 || (F & 4) != 0) c = mix(c, uWhite, aaLine(u - (bR + pR + cR > 0.0 ? e1 : hw - 0.3), bR > 0.0 ? 0.15 : 0.12) * jr);
  if (bL + pL + cL + mL > 0.0 || (F & 36) != 0) c = mix(c, (F & 32) != 0 ? uYellow : uWhite, aaLine(u - (bL + pL + cL + mL > 0.0 ? e0 : -hw + 0.3), bL > 0.0 ? 0.15 : 0.12) * jl);
  if (bR * pR > 0.0) c = mix(c, uWhite, aaLine(u - (hw - pR), 0.12) * jf);
  if (bL * pL > 0.0) c = mix(c, uWhite, aaLine(u - (pL - hw), 0.12) * jf);
  if ((F & 8) != 0) {   // solid edge lines; the shoulders outside them a touch lighter and rougher
    c *= 1.0 + 0.05 * (1.0 - step(e0, u) * step(u, e1)) * (1.0 + n1 * fk);
    c = mix(c, uYellow, aaLine(u - e0, 0.15));
    c = mix(c, uWhite, aaLine(u - e1, 0.15));
  }
  if (cL + cR > 0.0) {
    float ct = cL > 0.0 ? u + hw : hw - u;   // metres from its kerb
    if (cy == 3) {   // one way: hatched buffer
      float h = aaLine((fract((v + ct) / 4.0) - 0.5) * 2.83, 0.2) * step(1.9, ct) * step(ct, 2.8);
      c = mix(c, uWhite, max(max(aaLine(ct - 1.9, 0.15), aaLine(ct - 2.75, 0.15)), h) * jf);
    } else {   // two way: white line by the buffer, yellow centre line, dashed near junctions
      c = mix(c, uWhite, max(aaLine(ct - 3.0, 0.12), aaLine(ct - 3.5, 0.12)) * jf);
      c = mix(c, uYellow, aaLine(ct - 1.5, 0.12) * ((mk & 4) != 0 ? step(fract(v / 1.8), 0.5) : 1.0) * jf);
    }
  }
  if ((F & 16) != 0) {   // gutter, and the kerbs' own strips (they have u = hw)
    c *= 1.0 - 0.14 * smoothstep(hw - 0.5, hw, au) * (u < 0.0 ? jl * ((mk & 64) != 0 ? 0.0 : 1.0) : jr);
    if (au > hw + 0.1) c = uCurb * (fn.y < 0.7 ? 0.58 : 1.0) * (1.0 + n1 * 0.08 * fk);
  }
} else if (T == 2) {
  // Walks: jf fades the joints, the edge shade and the brick bands where another walk crosses this one, so two
  // ribbons draped a few millimetres apart show the same plain concrete instead of patches of each.
  c *= 1.0 + n1 * 0.07 * fk + n2 * 0.12;
  c *= 1.0 - 0.26 * aaLine((fract(v / 1.6) - 0.5) * 1.6, 0.025) * fk * jf;
  c *= 1.0 - 0.10 * smoothstep(hw - 0.12, hw, au) * jf;
  // Campus sidewalks: a red brick paver band about 1 m wide on the street side (research/freshman_hill.md, bcm.md).
  if ((F & 4) != 0) c = mix(c, pavers(uBrick, u, v, fkB * jf, n2), clamp((u - hw + 1.0) / max(fwidth(u), 1e-4) + 0.5, 0.0, 1.0) * jf);
  // Tech Green walks: 0.3 m brick cross bands every 3 m
  if ((F & 2) != 0) c = mix(c, pavers(uBrick, u, v, fkB * jf, n2), aaLine((fract(v / 3.0 + 0.5) - 0.5) * 3.0, 0.3) * step(au, hw - 0.12) * jf);
} else if (T == 3) {
  if ((F & 2) != 0) {   // Atlantic Drive: herringbone, a 0.45 m granite band every 6 m
    c = herring(c, u, v, fkB * jf, n2);
    c = mix(c, uGranite * (1.0 + n1 * 0.06 * fk + n2 * 0.08), aaLine((fract(v / 6.0 + 0.5) - 0.5) * 6.0, 0.45) * jf);
  } else c = pavers(c, u, v, fkB * jf, n2);
} else if (T == 4) {
  float st = fract(v / 0.34);
  float tread = mix(0.72 + 0.28 * smoothstep(0.0, 0.2, st), 0.9, smoothstep(0.1, 0.4, fwidth(v)));
  c *= tread * (1.0 + n1 * 0.06 * fk + n2 * 0.1);
} else if (T == 6) {
  c = groundVariation(c, p, dist);
} else if (T == 7) {
  c *= 1.0 + (hash2(floor(p * 6.0)) - 0.5) * 0.3 * fk + n2 * 0.18;
  if ((F & 1) != 0) {   // rail bed: 2.6 m sleepers every 0.6 m, two steel rails at standard gauge (heads 1.5 m apart)
    float tie = aaLine((fract(v / 0.6 + 0.5) - 0.5) * 0.6, 0.24) * aaLine(u, 2.6);
    c = mix(c, vec3(0.066, 0.045, 0.03) * (1.0 + n1 * 0.2 * fk), tie * 0.9);
    c = mix(c, vec3(0.26, 0.24, 0.22) * (1.0 + n1 * 0.1 * fk), max(aaLine(u - 0.75, 0.08), aaLine(u + 0.75, 0.08)));
  }
} else {
  if ((F & 1) != 0) {   // footbridge railing (u along, v up, hw its height): posts, balusters, top and bottom rails
    float post = aaLine((fract(u / 1.6 + 0.5) - 0.5) * 1.6, 0.06);
    // far off the balusters would alias: they fade out, leaving posts and rails
    float bal = aaLine((fract(u / 0.13 + 0.5) - 0.5) * 0.13, 0.02) * (1.0 - smoothstep(0.02, 0.05, fwidth(u)));
    float rail = max(step(v, 0.07), step(hw - 0.06, v));
    if (max(max(post, bal), rail) < 0.5) discard;
  }
  c *= 1.0 + n2 * 0.08 + n1 * 0.04 * fk;
}
albedo = c;
`;

// ------------------------------------------------------------------ module
export async function init(ctx) {
  const { THREE, world: W, terrain: T, look } = ctx;
  // A region builds while you play: `if (due()) await rest()` gives way when ctx.due says. At boot it gives way every 50 ms
  // (breathe.js), so that the loading screen stays alive.
  let rested = performance.now();
  const REG = ctx.region, due = ctx.due || (() => performance.now() - rested > 50), rest = ctx.rest || (async () => { await wait(); rested = performance.now(); });
  const RECT = REG ? REG.rect : RECTS[0], inRect = REG ? (x, z) => inside(RECT, x, z) : (x, z) => regionOf(x, z) >= 0;
  // Ribbon rows beside the seam are never thinned, and the region lays one row more: no gap where the two meet.
  const WEST = REG && !REG.urban;   // the east side's west edge is a seam too: outer_roads.js's strips end right on it
  const atSeam = (o) => (WEST && Math.abs(o.x - RECT[0]) < 6) || (REG ? [RECT] : RECTS).some((R) => (Math.abs(o.z - R[1]) < 6 && o.x > R[0] && o.x < R[2]) || (Math.abs(o.x - R[2]) < 6 && o.z > R[1] && o.z < R[3]));
  const far = RECTS.map(() => []), blocks = [];   // the first run's meshes inside each region; the street blocks and their boxes
  // Downtown's decks (src/regions/decks.js): T is their top there. What runs under them (road.low, the tracks) is laid with
  // storey = 1, and a street's row on a deck has the deck's surface run on past its edge (over): so H, and the two
  // look-ups of streets and paths near a point, mean the storey being built.
  const DK = REG?.decks;
  let storey = 0, over = null;
  // Beside a deck: its surface run on past an edge it joins the ground at, or the deck's corner stands in the asphalt.
  const joinY = (x, z) => { const y = DK.over(x, z), g = DK.low(x, z); return y - g < 2.2 ? y : g; };
  let rim = 0;   // 1, for walks 2, while walks and streets are laid: the land's level right up to the Connector's walls, see rimAt
  const H0 = DK ? (x, z) => (over || (storey ? DK.low : T.heightAt))(x, z) : WEST ? (x, z) => (z < RECT[1] || x < RECT[0] ? REG.ground.visibleAt : T.heightAt)(x, z) : T.heightAt, H = (x, z) => (rim ? rimAt(x, z, H0(x, z), rim > 1) : H0(x, z));
  const t0 = performance.now();
  // Rail tracks (bake.py kind 'rail'): kept out of every road pass; painted into the cover (paintRails) and laid as
  // ribbons in the fine region (rail beds below). Rail bridges get decks in the OSM bridge pass.
  const RD = W.roads.filter((r) => r.kind !== 'rail' && !NOT_DRAWN.has(r.id));
  if (DK) for (const r of W.roads) if (r.bridge) for (let i = 0; i < r.pts.length; i += 2) if (DK.on(r.pts[i], r.pts[i + 1])) { r.bridge = false; r.onDeck = true; }   // on or under a deck: no bridge of its own
  const nodeKey = (x, z) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
  const distToLine = (x, z, q) => {
    let b = Infinity;
    for (let i = 0; i + 3 < q.length; i += 2) {
      const dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - q[i]) * dx + (z - q[i + 1]) * dz) / l2));
      b = Math.min(b, Math.hypot(q[i] + dx * t - x, q[i + 1] + dz * t - z));
    }
    return b;
  };
  if (REG) {
    const run = W.roads.filter((r) => !r.tunnel && (r.kind === 'rail' || RANK[r.kind] > 1)), keep = (r) => r.kind === 'rail' || r.bridge || /^motorway/.test(r.kind) || /_link$/.test(r.kind);
    // The east side: not the banks at its bridges and tunnels, nor the last 70 m of a street before one: rimWalk() and the ramps read them.
    const deep = REG.urban ? [] : W.roads.filter((r) => (r.bridge || r.tunnel) && RANK[r.kind] > 1), tips = new Set(deep.flatMap((r) => [0, r.pts.length - 2].map((i) => nodeKey(r.pts[i], r.pts[i + 1]))));
    const lines = run.flatMap((r) => {
      const hw = (r.width || 4) / 2, p = Array.from(r.pts), n = p.length - 2;
      if (keep(r) || !tips.size) return { p, hw, keep: keep(r) };
      const [a, rest] = tips.has(nodeKey(p[0], p[1])) ? cutLine(p, 70) : [[], p], [b, c] = tips.has(nodeKey(p[n], p[n + 1])) ? cutLine(rest, lengthOf(rest) - 70) : [rest, []];
      return [{ p: a, hw, keep: true }, { p: b, hw }, { p: c, hw, keep: true }];
    });
    await steps(gradeSteps(T, DK ? DK.low : T.heightAt, lines, [RECT[0] + 5, RECT[1] + 15, RECT[2] - 5, RECT[3] - 5], (x, z) => (!DK || !DK.on(x, z)) && !deep.some((r) => distToLine(x, z, r.pts) < r.width / 2 + 12)), due, rest);
    await REG.grade();   // what its landmarks dig
  }
  // Under the Piedmont Ave deck (AREA_DECKS) and round its mouths the bake kept the ground of the streets over the
  // Connector, so grass banks stood on its shoulders: every 5 m triangle its pavement touches goes down to the lanes'
  // level there (where two claim a corner the higher has it: the Connector's two sides stand apart), as levelBeds() does
  // for the surveyed part. connector.js walls what then stands beside them.
  const LV = await import('../regions/level.js');   // (kept out of the boot bundle)
  if (!REG) { LV.levelArea(T, W.roads, nearArea, distToLine, NEVER_LIFT, RANK); await rest(); }   // (at boot it and the strips below are a long stretch)

  // A way whose last metre turns back on itself (West Peachtree St at Simpson St) loses the point it turns at.
  for (const r of RD) for (const [a, b, c] of [[0, 2, 4], [r.pts.length - 2, r.pts.length - 4, r.pts.length - 6]]) {
    const p = r.pts, x = p[b] - p[a], z = p[b + 1] - p[a + 1];
    if (p.length > 5 && x * x + z * z < 9 && x * (p[c] - p[b]) + z * (p[c + 1] - p[b + 1]) < 0) { r.pts = p.filter((_, i) => i !== b && i !== b + 1); break; }
  }
  const RAILS = W.roads.filter((r) => r.kind === 'rail' && !r.tunnel && !ctx.suppress.has(r.id));
  const group = new THREE.Group();
  group.name = 'ground';

  // ---------------------------------------------------------------- regions
  // Fine region: core + 150 m, snapped to the 20 m outer grid so the outer mesh can cut an exact hole for it.
  const snapLo = (v) => Math.max(0, Math.floor(v / 4) * 4), snapHi = (v, n) => Math.min(n - 1, Math.ceil(v / 4) * 4);
  const [kx0, kz0, kx1, kz1] = W.core;
  const edgeM = REG ? 0 : 150;   // a region is its rectangle and no more
  const I0 = snapLo((kx0 - edgeM - T.x0) / T.dx), I1 = snapHi((kx1 + edgeM - T.x0) / T.dx, T.nx);
  const J0 = snapLo((kz0 - edgeM - T.z0) / T.dx), J1 = snapHi((kz1 + edgeM - T.z0) / T.dx, T.nz);
  const FX0 = T.x0 + I0 * T.dx, FX1 = T.x0 + I1 * T.dx, FZ0 = T.z0 + J0 * T.dx, FZ1 = T.z0 + J1 * T.dx;
  // (the strip north of the fine region, and Fowler St along the top of its 8 m wall over the Connector)
  if (!REG) for (const box of [[-95, T.z0 + 15, 775, FZ0 - 5], [285, -2160, 385, -1900]]) gradeStreets(T, T.heightAt, W.roads.filter((r) => !r.tunnel && (r.kind === 'rail' || RANK[r.kind] > 1)).map((r) => ({ p: r.pts, hw: (r.width || 4) / 2, keep: r.kind === 'rail' || r.bridge || /^motorway/.test(r.kind) || /_link$/.test(r.kind) })), box, () => true);
  if (due()) await rest();
  const N0 = REG ? FZ0 - 60 : FZ0;   // a region's streets and cover run on over the seam to know what they meet there
  // Where the motorways run on past it: the Connector from Baker St to I-20 with its ramps, and I-75 and the Buford-Spring
  // Connector to the map's north edge. Streets there get the same ribbons, decks and 5 m ground (the cover stays coarse).
  // [x0, z0, x1, z1, street block]; the first is inside RECT: downtown's own streets take its place.
  const MORE = REG ? [] : [[1080, FZ1, RECT[2], 1440, -1], [RECT[2], FZ1, 2140, T.zMax, 101], [-100, T.z0, 780, FZ0, 102]];
  // (they join the core and each other: 10 m over those edges)
  const OVER = MORE.map(([a, b, c, d], i) => [a - (i === 1 ? 10 : -2), b - (i < 2 ? 10 : -2), c + (i ? -2 : 10), d + (i === 2 ? 10 : -2)]);
  const inFine = (x, z, m = 1) => (x > FX0 + (WEST ? Math.min(m, -8) : m) && x < FX1 - (REG ? Math.min(m, -8) : m) && z > N0 + m && z < FZ1 - m) || OVER.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
  // East fine terrain (Piedmont Park, the BeltLine, Ponce City Market, Historic Fourth Ward Park, Krog St): 5 m tiles
  // so landmark ribbons and footprints that follow heightAt neither float nor sink. Grid index boxes [i0, j0, i1, j1],
  // snapped like the core and not overlapping (cover and roads there stay the coarse paint).
  const EAST = (REG ? [] : [[1690, -2400, 2760, -900], [1690, -900, 2400, -780], [2400, -900, 3560, 2480], ...MORE])   // (the third: the far picture of the east side)
    .map(([a, b, c, d]) => [snapLo((a - T.x0) / T.dx), snapLo((b - T.z0) / T.dx), snapHi((c - T.x0) / T.dx, T.nx), snapHi((d - T.z0) / T.dx, T.nz)]);
  const EASTW = EAST.map(([a, b, c, d]) => [T.x0 + a * T.dx, T.z0 + b * T.dx, T.x0 + c * T.dx, T.z0 + d * T.dx]);
  const inFiveM = (x, z) => inFine(x, z, 0) || EASTW.some((e) => x >= e[0] && x <= e[2] && z >= e[1] && z <= e[3]);
  const lowMem = ctx.quality.detail < 0.7 || ctx.isTouch;

  // The outer mesh's height: the grid at every 4th vertex, split like terrain.js splits a cell.
  const NX4 = (T.nx - 1) / 4, NZ4 = (T.nz - 1) / 4, D4 = T.dx * 4, v4 = (i, j) => T.H[j * 4 * T.nx + i * 4];
  function chord(x, z) {
    let fx = (x - T.x0) / D4, fz = (z - T.z0) / D4;
    fx = fx < 0 ? 0 : fx > NX4 - 1.0001 ? NX4 - 1.0001 : fx;
    fz = fz < 0 ? 0 : fz > NZ4 - 1.0001 ? NZ4 - 1.0001 : fz;
    const i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, a = v4(i, j), b = v4(i + 1, j), c = v4(i, j + 1), d = v4(i + 1, j + 1);
    return u + w <= 1 ? a + (b - a) * u + (c - a) * w : d + (c - d) * (1 - u) + (b - d) * (1 - w);
  }
  // Its last row of cells before the east side has 5 m ones that run from the coarse mesh into the region's own grid: one
  // surface on both sides of the edge. [i0, j0, i1, j1] on the grid (west of it, north of it); east: the side the region is on.
  const SEAMS = REG ? [] : [[2380, -780, 2400, T.zMax, true], [2760, -920, T.xMax, -900, false]].map(([a, b, c, d, east]) => [(a - T.x0) / T.dx, (b - T.z0) / T.dx, (c - T.x0) / T.dx, (d - T.z0) / T.dx, east]);
  const seamH = ([i0, j0, i1, j1, east], i, j) => {
    const h = T.H[j * T.nx + i], end = east ? j === j0 : i === i0, f = end ? 1 : (east ? j === j1 : i === i1) ? 0 : east ? (i - i0) / 4 : (j - j0) / 4;   // (at one end lie other 5 m tiles, at the other the map's edge)
    return h * f + chord(T.x0 + i * T.dx, T.z0 + j * T.dx) * (1 - f);
  };
  const seamAt = (x, z) => SEAMS.find(([a, b, c, d]) => x >= T.x0 + a * T.dx && x < T.x0 + c * T.dx && z >= T.z0 + b * T.dx && z < T.z0 + d * T.dx);
  function h20(x, z) {
    const S = seamAt(x, z), fx = (x - T.x0) / T.dx, fz = (z - T.z0) / T.dx;
    if (!S) return chord(x, z);
    const i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, b = seamH(S, i + 1, j), c = seamH(S, i, j + 1);
    if (u + w <= 1) { const a = seamH(S, i, j); return a + (b - a) * u + (c - a) * w; }
    const d = seamH(S, i + 1, j + 1);
    return d + (c - d) * (1 - u) + (b - d) * (1 - w);
  }

  // ---------------------------------------------------------------- decks (bridges over dips, lids over trenches)
  const decks = [];
  let deckGrid = null;
  // Deck top at t metres along it: the straight line, or a crest profile sampled every 2 m from p0 (CREST).
  const deckT = (d, t) => {
    if (!d.prof) return d.h0 + d.g * t;
    const f = Math.min(d.prof.length - 1.001, Math.max(0, (t - d.p0) / 2)), i = f | 0;
    return d.prof[i] + (d.prof[i + 1] - d.prof[i]) * (f - i);
  };
  const plane = (d, x, z) => {
    if (d.bed) return bedAt(x, z, 30);   // (surveyed: it bends with its road)
    const y = deckT(d, (x - d.cx) * d.dx + (z - d.cz) * d.dz), q = d.plank ? b17At(x, z) : null;
    return q !== null && Math.abs(q - y) < 1.2 ? q : y;   // a ramp on the 17th Street Bridge lies flush with it
  };
  // Where motorway bridges join they are one surface: the mean of their planks, each weighted by how far inside it (x, z) lies.
  const deckH = (d, x, z) => {
    const y = plane(d, x, z);
    if (!d.mates) return y;
    let s = 0, w = 0;
    for (const e of d.mates) {
      const f = Math.max(0, e.hw + 2.6 - distToLine(x, z, e.line)), q = f && plane(e, x, z), g = f * Math.max(0, 1 - (q - y) * (q - y));
      s += g * q; w += g;
    }
    return w > 0 ? s / w : y;
  };
  // Walk outward from a bridge end while the ground keeps rising steeply: that is where the trench rim is.
  function rimWalk(x, z, dx, dz) {
    let h = H(x, z), d = 0;
    while (d < 40) {
      const h2 = H(x + dx * (d + 2.5), z + dz * (d + 2.5));
      if (h2 - h < 0.12) break;
      h = h2; d += 2.5;
    }
    return { x: x + dx * d, z: z + dz * d, h, d };
  }
  const inM = REG ? -40 : 30;
  const roadIn = (r) => { for (let i = 0; i < r.pts.length; i += 2) if (inFine(r.pts[i], r.pts[i + 1], inM)) return true; return false; };
  // Bridges also in the east 5 m boxes (Piedmont Ave and Highland Ave over the BeltLine): their decks are built there
  // too, with an asphalt top since the ribbons stop at the core. Kept out of visibleAt (the trail ribbons under them
  // follow it).
  const bridgeIn = (r) => { for (let i = 0; i < r.pts.length; i += 2) if (inFine(r.pts[i], r.pts[i + 1], inM) || inFiveM(r.pts[i], r.pts[i + 1])) return true; return false; };
  const addDeck = (d) => {
    if (ringArea(d.ring) < 0) { const r = d.ring, n = r.length / 2, o = []; for (let i = n - 1; i >= 0; i--) o.push(r[i * 2], r[i * 2 + 1]); d.ring = o; }
    d.bb = bbox(d.ring);
    d.dt = regionOf((d.bb[0] + d.bb[2]) / 2, (d.bb[1] + d.bb[3]) / 2) + 1;   // the region (its number + 1) that builds this one
    if (REG && d.dt !== REG.n + 1) d.dt = 0;
    decks.push(d);
    deckGrid = null;   // deckAt rebuilds its index on next use
  };
  const insideAnyDeck = (r) => {
    let k = 0;
    for (let i = 0; i < r.pts.length; i += 2) if (decks.some((d) => !d.plank && inRing(r.pts[i], r.pts[i + 1], d.ring))) k++;
    return k >= (r.pts.length / 2) * 0.6;
  };

  // Bridge walks that OSM split off a landmark-built bridge's own ways (the 17th Street Bridge's sidewalks and
  // crosswalks past the ids the landmark lists): same layer, sharing a node with one of them, transitively. They belong
  // to the landmark too: no deck, ribbon, paint or curb of their own.
  const heldWalks = new Set();
  {
    const walks = RD.filter((r) => r.bridge && !r.tunnel && RANK[r.kind] === undefined && !ctx.suppress.has(r.id));
    const held = RD.filter((r) => r.bridge && ctx.suppress.has(r.id));
    const touch = (a, b) => {
      for (let i = 0; i < a.pts.length; i += 2) for (let j = 0; j < b.pts.length; j += 2)
        if (Math.abs(a.pts[i] - b.pts[j]) < 0.3 && Math.abs(a.pts[i + 1] - b.pts[j + 1]) < 0.3) return true;
      return false;
    };
    for (let grew = held.length > 0; grew;) {
      grew = false;
      for (const r of walks) if (!heldWalks.has(r.id) && held.some((q) => (q.layer || 0) === (r.layer || 0) && touch(r, q))) { heldWalks.add(r.id); held.push(r); grew = true; }
    }
  }

  // OSM bridges: wide ones first so their sidewalks fold into them.
  // East side: the ground under a street's bridge stays under its deck, out to 1.5 m beside it (Freedom Parkway's east
  // abutment over the BeltLine stood up to 1 m through it), and level with it at its ends.
  const underDeck = (d) => {
    const T = ctx.terrain, w = d.hw + 4.1;
    for (let j = Math.max(0, Math.ceil((d.bb[1] - 3 - T.z0) / T.dx)); j < T.nz && T.z0 + j * T.dx <= d.bb[3] + 3; j++) for (let i = Math.max(0, Math.ceil((d.bb[0] - 3 - T.x0) / T.dx)); i < T.nx && T.x0 + i * T.dx <= d.bb[2] + 3; i++) {
      const x = T.x0 + i * T.dx, z = T.z0 + j * T.dx, t = (x - d.cx) * d.dx + (z - d.cz) * d.dz, k = j * T.nx + i;
      if (t < 0 || t > d.t1 || distToLine(x, z, d.line) > w) continue;
      T.H[k] = Math.min(T.H[k], deckH(d, x, z) - Math.min(0.35, Math.min(t, d.t1 - t) * 0.07));
    }
  };
  // CREST: the deck's lowest allowed top over every motorway lane and shoulder under it, of the ways that cross its line
  // and the same-kind ways joined end to end to those (a carriageway split into ways under the deck: the SB main piece
  // w1467386395 ends under the HOV ramp w38976067; a way merely passing under a deck end is not counted) (samples every 2 m along and across the pavement; where they run within 2 m of the straight deck they are not under
  // it yet), then
  // the profile max(straight line, top needed - CREST_G * distance), eased over +-8 m. The ends keep the straight
  // line's height.
  const crosses = (a, b) => {
    for (let i = 0; i + 3 < a.length; i += 2) for (let j = 0; j + 3 < b.length; j += 2) {
      const rx = a[i + 2] - a[i], rz = a[i + 3] - a[i + 1], sx = b[j + 2] - b[j], sz = b[j + 3] - b[j + 1], den = rx * sz - rz * sx;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((b[j] - a[i]) * sz - (b[j + 1] - a[i + 1]) * sx) / den, u = ((b[j] - a[i]) * rz - (b[j + 1] - a[i + 1]) * rx) / den;
      if (t > 0 && t < 1 && u > 0 && u < 1) return true;
    }
    return false;
  };
  const crestDeck = (d) => {
    const need = [];
    const xs = RD.filter((q) => !q.tunnel && q.kind.startsWith('motorway') && !d.src.has(q.id) && crosses(q.pts, d.line));
    const ends = (q) => [q.pts.slice(0, 2), q.pts.slice(-2)];
    const joins = (a, b) => ends(a).some(([x, z]) => ends(b).some(([u, v]) => Math.hypot(x - u, z - v) < 0.5));
    const ways = [...xs, ...RD.filter((q) => !q.tunnel && !xs.includes(q) && !d.src.has(q.id) && xs.some((c) => c.kind === q.kind && joins(c, q)))];
    for (const q of ways) {
      const p = q.pts, hw = q.width / 2 + (q.kind === 'motorway' ? MOTORWAY.pad : 1);
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], az = p[i + 1], L = Math.hypot(p[i + 2] - ax, p[i + 3] - az) || 1, ux = (p[i + 2] - ax) / L, uz = (p[i + 3] - az) / L;
        for (let s = 0; s <= L; s += 2) for (let o = -hw; o <= hw + 0.01; o += Math.min(2, hw)) {
          const x = ax + ux * s - uz * o, z = az + uz * s + ux * o;
          if (!inRing(x, z, d.ring)) continue;
          const on = decks.find((e) => e !== d && e.src.has(q.id) && inRing(x, z, e.ring)), y = on ? deckH(on, x, z) : H(x, z);
          const t = (x - d.cx) * d.dx + (z - d.cz) * d.dz;
          if (d.h0 + d.g * t - y >= 2) need.push(t, y + UNDER + CREST_CLEAR + 0.3);   // (0.3: what the easing takes off the top)
        }
      }
    }
    if (!need.length) return;
    let t0 = Infinity, t1 = -Infinity;
    for (let i = 0; i < d.ring.length; i += 2) { const t = (d.ring[i] - d.cx) * d.dx + (d.ring[i + 1] - d.cz) * d.dz; t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    // The ends are pinned to the straight line, so the crest also climbs at most CREST_G from each end: where lanes run
    // close under a deck end (10th St's west abutment is 4-6 m from the NB shoulder) the deck leaves less than
    // CREST_CLEAR there rather than step up at its end (stats: clear).
    const m = Math.ceil((t1 - t0) / 2) + 1, raw = new Float32Array(m), tE = t0 + (m - 1) * 2;
    const cap = (k) => d.h0 + d.g * (t0 + k * 2) + CREST_G * Math.min(k * 2, tE - t0 - k * 2);
    for (let k = 0; k < m; k++) {
      const t = t0 + k * 2;
      let h = d.h0 + d.g * t;
      for (let i = 0; i < need.length; i += 2) h = Math.max(h, need[i + 1] - CREST_G * Math.abs(t - need[i]));
      raw[k] = Math.min(h, cap(k));
    }
    // (eased, then held under the cap again: the easing's one-sided window at an end would otherwise kink it)
    const prof = raw.map((_, k) => { let s = 0, c = 0; for (let j = Math.max(0, k - 4); j <= Math.min(m - 1, k + 4); j++) { s += raw[j]; c++; } return Math.min(s / c, cap(k)); });
    d.prof = prof; d.p0 = t0;
    // what the crest leaves under the slab and girders at its worst sample
    let lo = Infinity;
    for (let i = 0; i < need.length; i += 2) lo = Math.min(lo, deckT(d, need[i]) - (need[i + 1] - CREST_CLEAR - 0.3 - UNDER));
    d.crest = { clear: +(lo - UNDER).toFixed(2), peak: +Math.max(...prof).toFixed(2) };
  };
  const deckSrc = new Set(), fbSrc = new Set(), approachRide = new Set();
  const HW = RD.filter((r) => NEVER_LIFT.has(r.kind));
  // OSM's wide decks (AREA_DECKS), in the first run: one plane, cut near downtown's edge so each side draws its own part.
  // Every street, ramp and walk with a point on it rides it (where it leaves, the ground takes over); the motorways
  // and their ramps run on underneath. The streets' own bridges on it get no deck of their own. (The far part's id has no
  // colon: the region's swap finds the collision it replaces by `ground:<kind>:<id>:`.) The near part starts 3.5 m inside
  // downtown, so Piedmont Ave's west sidewalk is the same paving as its east one; downtown's lidar deck runs on under it
  // to its edge (decks.js makeDecks, seam).
  if (!REG) for (const A of AREA_DECKS) {
    const [x, z, y, gx, gz] = A.top, g = Math.hypot(gx, gz), X = RECTS[0][2] - 3.5, src = new Set();
    for (const r of RD) if (!r.tunnel && !NEVER_LIFT.has(r.kind) && !ctx.suppress.has(r.id)) for (let i = 0; i < r.pts.length; i += 2) if (inRing(r.pts[i], r.pts[i + 1], A.ring)) { src.add(r.id); deckSrc.add(r.id); break; }
    for (const [a, c, id] of [[1, -X, A.id], [-1, X, `${A.id}_w`]]) {
      const ring = clipHalf(A.ring, a, 0, c);
      if (ring.length >= 6) addDeck({ id, kind: 'bridge', area: true, ring, cx: x, cz: z, dx: gx / g, dz: gz / g, h0: y, g, t0: -1e3, t1: 1e3, src, lawn: null, east: false, veh: true, layer: 1 });
    }
  }
  for (const r of [...RD, ...RAILS].filter((r) => r.bridge && !r.tunnel && bridgeIn(r) && !ctx.suppress.has(r.id)).sort((a, b) => b.width - a.width)) {
    if (due()) await rest();
    if (heldWalks.has(r.id)) { fbSrc.add(r.id); deckSrc.add(r.id); continue; }
    if (decks.some((d) => d.area && d.src.has(r.id))) continue;
    const dy = !REG && DECK_Y.get(r.id);
    if (insideAnyDeck(r) && !DECK_HOST[r.id] && !dy && !FORK[r.id]) continue;
    const p = r.pts, n = p.length / 2;
    if (n < 2) continue;
    const nrm = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
    const [dax, daz] = nrm(p[0] - p[2], p[1] - p[3]), [dbx, dbz] = nrm(p[n * 2 - 2] - p[n * 2 - 4], p[n * 2 - 1] - p[n * 2 - 3]);
    const end = (x, z, dx, dz) => { const q = DECK_AT.find((q) => Math.hypot(q[0] - x, q[1] - z) < 2); return q ? { x, z, h: q[2] } : rimWalk(x, z, dx, dz); };
    let A = end(p[0], p[1], dax, daz), B = end(p[n * 2 - 2], p[n * 2 - 1], dbx, dbz), pre = [], post = [];
    const pf = RANK[r.kind] !== undefined && DECK_FROM[r.id];   // (a road bridge's: they join its first point)
    if (pf) {   // (at whichever end of the way its last point is nearer)
      const m = pf.length, e = { x: pf[0], z: pf[1], h: H(pf[0], pf[1]) };
      if (Math.hypot(pf[m - 2] - p[0], pf[m - 1] - p[1]) <= Math.hypot(pf[m - 2] - p[n * 2 - 2], pf[m - 1] - p[n * 2 - 1])) { A = e; pre = pf.slice(2); }
      else { B = e; for (let i = m - 2; i >= 2; i -= 2) post.push(pf[i], pf[i + 1]); }
    }
    const on = !hasBed(r.id) && DECK_ON[r.id] && decks.find((d) => d.id === DECK_ON[r.id]);
    if (on) A = { x: p[0], z: p[1], h: deckH(on, p[0], p[1]) };
    // Bridges round Civic Center have their surveyed line (core/roadbeds.js): the deck runs on past each end until the street's ground carries it.
    const bed = hasBed(r.id);
    if (bed) {
      const rest = (x, z, dx, dz, hw) => {
        const e = end(x, z, dx, dz);
        if (DECK_AT.some((q) => q[2] === e.h)) return e;
        const meet = RD.some((q) => q !== r && q.bridge && hasBed(q.id) && [0, q.pts.length - 2].some((i) => Math.hypot(q.pts[i] - x, q.pts[i + 1] - z) < 2));
        // (never over the pavement of a ramp it does not run on into: w1450813231 comes down beside w175629560)
        const other = HW.filter((q) => q !== r && !q.bridge && !q.tunnel && distToLine(x, z, q.pts) > 1);
        const taken = (X, Z) => other.some((q) => distToLine(X, Z, q.pts) < q.width / 2 + 0.5);
        let d = 0;
        while (!meet && d < 16 && ![-hw - 2.6, 0, hw + 2.6].some((o) => taken(x + dx * (d + 2) - dz * o, z + dz * (d + 2) + dx * o)) && (d < 2 || [-hw, 0, hw].some((o) => { const X = x + dx * d - dz * o, Z = z + dz * d + dx * o; return H(X, Z) < bedAt(X, Z) - 0.06; }))) d += 2;
        return { x: x + dx * d, z: z + dz * d, h: bedAt(x + dx * d, z + dz * d) };
      };
      if (pf) { const l = Math.hypot(pf[0] - pf[2], pf[1] - pf[3]); A = rest(pf[0], pf[1], (pf[0] - pf[2]) / l, (pf[1] - pf[3]) / l, r.width / 2); pre = pf; } else A = rest(p[0], p[1], dax, daz, r.width / 2);
      B = rest(p[n * 2 - 2], p[n * 2 - 1], dbx, dbz, r.width / 2);
    }
    if (dy) { A = { x: p[0], z: p[1], h: dy[0] }; B = { x: p[n * 2 - 2], z: p[n * 2 - 1], h: dy[1] }; }
    let low = Infinity;
    for (let i = 0; i < n - 1; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[i * 2 + 2], bz = p[i * 2 + 3], k = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
      for (let j = 0; j <= k; j++) low = Math.min(low, H(ax + ((bx - ax) * j) / k, az + ((bz - az) * j) / k));
    }
    const line = (dy ? [...p] : [A.x, A.z, ...pre, ...p, ...post, B.x, B.z])
      .filter((v, i, l) => { const j = i & ~1; return !j || Math.hypot(l[j] - l[j - 2], l[j + 1] - l[j - 1]) > 0.01; });   // (a point twice would flare the deck)
    const L = Math.hypot(B.x - A.x, B.z - A.z) || 1;
    // A sidewalk mapped as its own bridge a few metres beside a road bridge on the same layer (the Spring-Techwood
    // Connector's west walk over the Downtown Connector, w636114863) is part of that bridge: it gets its own strip of
    // deck but on the road deck's plane, not a separate, lower deck between its own rims.
    // (most of its points within 6 m of the road's edge; its ends may run on past the road bridge's)
    const host = !dy && RANK[r.kind] === undefined && r.kind !== 'rail' && ((DECK_HOST[r.id] && decks.find((d) => d.id === DECK_HOST[r.id])) || decks.find((d) => d.kind === 'bridge' && d.veh && !d.plank && d.layer === (r.layer || 0) && d.line && (() => {
      let k = 0;
      for (let i = 0; i < p.length; i += 2) if (distToLine(p[i], p[i + 1], d.line) <= d.hw + 6) k++;
      return k >= n * 0.6;
    })()));
    if (!dy && low > Math.min(A.h, B.h) - 1.5) continue;      // nothing to span: leave it draped
    if (host) {
      // A DECK_HOST walk runs on to its rims like a deck of its own (North Ave's walks end 4-10 m short of the
      // ground at both ends, over the trench's cut corners), and its side toward the road is carried in to 0.3 m
      // inside the road deck's edge (hw + 2.6) wherever it leaves a gap of under 6 m, so walk and road are one deck:
      // no slot of air, no parapets between them. Ring vertex k is offset from point k < m ? k : 2m - 1 - k of the
      // walk's line (bufferLine), so the ladder holds. (The walks the hw + 6 test finds already meet their road deck
      // along the span; they only part from it at ends where they diverge, and are left as mapped.)
      const w0 = DECK_HOST[r.id] ? line : deckFrom(r.id, p);
      const q = host.prof ? densify(w0, 4) : w0, m = q.length / 2, ring = bufferLine(q, r.width / 2 + 0.5);
      if (DECK_HOST[r.id]) for (let k = 0; k < 2 * m; k++) {
        const j = k < m ? k : 2 * m - 1 - k, ox = ring[k * 2] - q[j * 2], oz = ring[k * 2 + 1] - q[j * 2 + 1], ol = Math.hypot(ox, oz) || 1;
        const dv = distToLine(ring[k * 2], ring[k * 2 + 1], host.line), g = dv - (host.hw + 2.3);
        // (only alongside the road deck: past its end the nearest point of its line is the end, and the walk would fan out)
        const mx = ring[k * 2] + (ox / ol) * g, mz = ring[k * 2 + 1] + (oz / ol) * g;
        if (dv < distToLine(q[j * 2], q[j * 2 + 1], host.line) && g > 0 && g < 6 && inRing(mx, mz, host.ring)) { ring[k * 2] = mx; ring[k * 2 + 1] = mz; }
      }
      addDeck({ id: r.id, kind: 'bridge', ring, ladder: !!host.prof, cx: host.cx, cz: host.cz, dx: host.dx, dz: host.dz, h0: host.h0, g: host.g, prof: host.prof, p0: host.p0, t0: host.t0, t1: host.t1, src: new Set([r.id]), lawn: null, east: host.east, veh: false, host: host.id });
      deckSrc.add(r.id);
      continue;
    }
    // A plank's ends lie on the mitre with the ways that run on from it, so no wedge opens at a bend.
    const beside = (x, z, dx, dz) => {
      let best = 0.8, at = null;
      for (const q of HW) if (q !== r) for (const [i, j] of [[0, 2], [q.pts.length - 2, q.pts.length - 4]]) {
        if (Math.hypot(q.pts[i] - x, q.pts[i + 1] - z) > 0.3) continue;
        const ex = q.pts[j] - q.pts[i], ez = q.pts[j + 1] - q.pts[i + 1], c = (ex * dx + ez * dz) / (Math.hypot(ex, ez) || 1);
        if (c > best) { best = c; at = [q.pts[j], q.pts[j + 1]]; }
      }
      return at;
    };
    const plankRing = () => {
      const a = beside(p[0], p[1], dax, daz), b = beside(p[n * 2 - 2], p[n * 2 - 1], dbx, dbz);
      const R = bufferLine([...(a || []), ...p, ...(b || [])], r.width / 2 + 2.6), m = R.length / 4, i = a ? 1 : 0, j = b ? m - 1 : m;
      return [...R.slice(i * 2, j * 2), ...R.slice((2 * m - j) * 2, (2 * m - i) * 2)];
    };
    addDeck({
      plank: !!dy, fill: !!dy && dy[2],
      // (a crest deck's ring every <= 4 m, so its mesh follows the profile: see ladder)
      id: r.id, kind: 'bridge', ring: dy ? plankRing() : bufferLine(CREST.has(r.id) || bed ? densify(line, 4) : line, r.width / 2 + (RANK[r.kind] !== undefined ? 2.6 : 0.5)), ladder: CREST.has(r.id) || bed || !!dy,
      cx: A.x, cz: A.z, dx: (B.x - A.x) / L, dz: (B.z - A.z) / L, h0: A.h, g: (B.h - A.h) / L, t0: 0, t1: L, src: new Set([r.id]), lawn: null,
      // A motorway or ramp on its own bridge rides its deck like any street (its ribbon and traffic on top, see the
      // ribbon rows); it still never lifts onto another road's deck.
      east: !roadIn(r), veh: RANK[r.kind] !== undefined, layer: r.layer || 0, line, hw: r.width / 2, rail: r.kind === 'rail',
    });
    deckSrc.add(r.id);
    // The deck reaches past the bridge's ends to the rims, over its approaches: motorway ways that meet it end to end
    // ride it there too, so their ribbons and traffic do not run inside the slab.
    if (NEVER_LIFT.has(r.kind)) {
      const d = decks[decks.length - 1], e = [p[0], p[1], p[n * 2 - 2], p[n * 2 - 1]];
      const meets = (x, z) => Math.hypot(x - e[0], z - e[1]) < 0.5 || Math.hypot(x - e[2], z - e[3]) < 0.5;
      for (const q of RD) {
        const m = q.pts.length;
        if (q !== r && !q.tunnel && NEVER_LIFT.has(q.kind) && m >= 4 && (meets(q.pts[0], q.pts[1]) || meets(q.pts[m - 2], q.pts[m - 1]))) { d.src.add(q.id); approachRide.add(q.id); }
      }
    }
    if (bed) {
      const d = decks[decks.length - 1], q = densify(line, 1), P = [];
      d.bed = true;   // its top every 2 m, run on 8 m past both ends
      for (let i = 0, t = 0; t <= L; t += 2) {
        while (i + 3 < q.length && (q[i + 2] - A.x) * d.dx + (q[i + 3] - A.z) * d.dz < t) i += 2;
        P.push(bedAt(q[i], q[i + 1]));
      }
      const a = (P[0] - P[3]) / 3, b = (P[P.length - 1] - P[P.length - 4]) / 3, m = P.length;
      d.prof = [...[4, 3, 2, 1].map((k) => P[0] + a * k), ...P, ...[1, 2, 3, 4].map((k) => P[m - 1] + b * k)]; d.p0 = -8;
    } else if (CREST.has(r.id)) crestDeck(decks[decks.length - 1]);
    if (REG?.key === 'eastside' && RANK[r.kind] !== undefined) underDeck(decks[decks.length - 1]);
  }
  for (const d of decks) if (d.plank) {
    const m = decks.filter((e) => e.plank && e.bb[0] < d.bb[2] && e.bb[2] > d.bb[0] && e.bb[1] < d.bb[3] && e.bb[3] > d.bb[1]);
    if (m.length > 1) d.mates = m;
  }
  for (const [a, b] of Object.entries(FORK)) { const m = decks.filter((d) => d.id === a || d.id === b); if (m.length > 1) for (const d of m) d.mates = m; }
  // A crest ramp leaving a crest deck (DECK_ON) shares a strip of margin with it where they split; the two profiles are
  // independent, so the ramp's slab would stand up to 0.7 m proud of the host there (a ledge with a stub of parapet).
  // The host's profile is raised to the ramp's top over that strip and re-eased over +-8 m. (In place: the host's
  // sidewalk decks share the array.)
  for (const [id, hid] of Object.entries(DECK_ON)) {
    const d = decks.find((e) => e.id === id), o = decks.find((e) => e.id === hid);
    if (!d || !o || !o.prof || hasBed(id)) continue;
    const P = o.prof, m = P.length, raw = Float32Array.from(P);
    for (let k = 0; k < m; k++) {
      const t = o.p0 + k * 2;
      for (let s = -40; s <= 40; s += 0.5) {   // (wide: the host bends away from its straight axis)
        const x = o.cx + o.dx * t - o.dz * s, z = o.cz + o.dz * t + o.dx * s;
        if (inRing(x, z, d.ring) && inRing(x, z, o.ring)) raw[k] = Math.max(raw[k], deckH(d, x, z));
      }
    }
    for (let k = 1; k < m - 1; k++) {
      let s = 0, c = 0;
      for (let j = Math.max(0, k - 4); j <= Math.min(m - 1, k + 4); j++) { s += raw[j]; c++; }
      P[k] = Math.max(raw[k], s / c);
    }
  }

  // Lids: big roads tagged as tunnels with other roads crossing over them (the 5th Street Bridge over the
  // Connector). The tunnelled highway is drawn (it runs under the deck); real tunnels stay hidden.
  const drawTunnel = new Set();
  {
    const tun = RD.filter((r) => r.tunnel && BIG_TUNNEL.has(r.kind) && roadIn(r));
    const groups = [];
    const near = (a, b) => { for (let i = 0; i < a.pts.length; i += 2) for (let j = 0; j < b.pts.length; j += 2) if (Math.hypot(a.pts[i] - b.pts[j], a.pts[i + 1] - b.pts[j + 1]) < 45) return true; return false; };
    for (const r of tun) {
      if (due()) await rest();
      const gs = groups.filter((g) => g.some((q) => near(q, r)));
      const merged = [r, ...gs.flat()];
      for (const g of gs) groups.splice(groups.indexOf(g), 1);
      groups.push(merged);
    }
    const segX = (ax, az, bx, bz, cx, cz, dx, dz) => {
      const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx;
      if (Math.abs(den) < 1e-9) return null;
      const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
      return t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999 ? [ax + rx * t, az + rz * t, rx, rz] : null;
    };
    for (const g of groups) {
      if (due()) await rest();
      const crossers = [];
      for (const r of RD) {
        if (due()) await rest();
        if (r.tunnel || r.bridge || RANK[r.kind] === undefined || NEVER_LIFT.has(r.kind) || !roadIn(r)) continue;
        let hit = null;
        for (let i = 0; i < r.pts.length - 2 && !hit; i += 2) for (const t of g) for (let j = 0; j < t.pts.length - 2 && !hit; j += 2)
          hit = segX(r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3], t.pts[j], t.pts[j + 1], t.pts[j + 2], t.pts[j + 3]);
        if (hit) crossers.push({ r, hit });
      }
      if (!crossers.length) continue;
      crossers.sort((a, b) => b.r.width - a.r.width);
      const [X, Z, rx, rz] = crossers[0].hit, rl = Math.hypot(rx, rz), dx = rx / rl, dz = rz / rl;
      const pts = [];
      for (const t of g) { const b = bufferLine(t.pts, t.width / 2 + 1); for (let i = 0; i < b.length; i += 2) pts.push([b[i], b[i + 1]]); }
      let h = hull(pts), tmin = Infinity, tmax = -Infinity;
      for (const q of h) { const t = (q[0] - X) * dx + (q[1] - Z) * dz; tmin = Math.min(tmin, t); tmax = Math.max(tmax, t); }
      const A = rimWalk(X + dx * tmin, Z + dz * tmin, -dx, -dz), B = rimWalk(X + dx * tmax, Z + dz * tmax, dx, dz);
      const ta = tmin - A.d, tb = tmax + B.d, gr = (B.h - A.h) / (tb - ta), h0 = A.h - gr * ta;
      // Stretch the lid out to the rims so the road meets the ground level. The rims were found on the crossing
      // road's centreline; where the ground off it is still lower than the deck, keep going (up to 15 m more) until
      // it is within 0.3 m, so no end of the lid stands up as a lip (the west end of the 5th Street Bridge).
      h = hull(h.flatMap((q) => {
        const t = (q[0] - X) * dx + (q[1] - Z) * dz, w = t < (tmin + tmax) / 2 ? -1 : 1;
        let s = w < 0 ? -A.d : B.d;
        for (let k = 0; k < 6 && H(q[0] + dx * s, q[1] + dz * s) < h0 + gr * (t + s) - 0.3; k++) s += w * 2.5;
        return [q, [q[0] + dx * s, q[1] + dz * s]];
      }));
      const w0 = crossers[0].r.width / 2;
      // Over the Connector (the 5th Street Bridge) the lid is a paved plaza; over a street (North Ave under Marietta
      // St and the railway) it is the grassy embankment the road and tracks cross.
      const plaza = g.some((t) => t.kind.startsWith('motorway'));
      let ring = h.flat();
      // The plaza is as wide as the real deck (PLAZA.s0..s1 across the street), not the motorway's whole footprint.
      if (plaza) {
        const ex = -dz, ez = dx, c0 = ex * X + ez * Z;
        ring = clipHalf(clipHalf(ring, ex, ez, -c0 - PLAZA.s0), -ex, -ez, c0 + PLAZA.s1);
      }
      addDeck({
        id: g[0].id, kind: 'lid', plaza, ring, cx: X, cz: Z, dx, dz, h0, g: gr, t0: ta, t1: tb,
        src: new Set(crossers.map((c) => c.r.id)), lawn: plaza ? null : { t0: tmin + 7, t1: tmax - 7, s0: w0 + 4.5, s1: w0 + 14 },
      });
      for (const t of g) drawTunnel.add(t.id);
    }
  }
  // The Krog Street Tunnel (Krog St SE under the CSX embankment; fixTerrain in data.js cuts the road bed to 24.6):
  // a level lid at the embankment top between the portals (t 2.2..121.1 m along the road, just behind the portal
  // faces ponce_krog.js draws at t 1.6 and 121.7), 9.5 m each side at the portals widening to 22 m over the cut, and
  // concrete side walls at 7.5 m from the road bed up to the lid's underside. Travel (d) runs across the road, so only
  // the two portal ends get a parapet.
  const KROG = { ax: 3099, az: 2344, ux: 42 / Math.hypot(42, 116), uz: 116 / Math.hypot(42, 116), y0: 24.6, half: 7.5, t0: 2.2, t1: 121.1 };
  if (!REG || REG.key === 'eastside') {
    const K = KROG, P = (t, s) => [K.ax + K.ux * t - K.uz * s, K.az + K.uz * t + K.ux * s];
    let top = -Infinity;
    for (let t = 20; t <= 105; t += 5) for (const s of [-22, 22]) top = Math.max(top, H(...P(t, s)));
    K.top = top + 0.03; K.under = K.top - DECK_T;
    const ring = (REG ? [[7.6, -16], [18, -22], [106, -22], [121.6, -12], [121.6, 12], [106, 22], [18, 22], [7.6, 16]]   // the real portal faces (src/eastside/tunnel.js)
      : [[K.t0, -9.5], [18, -22], [K.t1 - 15.8, -22], [K.t1, -9.5], [K.t1, 9.5], [K.t1 - 15.8, 22], [18, 22], [K.t0, 9.5]]).flatMap(([t, s]) => P(t, s));
    addDeck({ id: 'krog_tunnel', kind: 'lid', ring, cx: K.ax, cz: K.az, dx: -K.uz, dz: K.ux, h0: K.top, g: 0, t0: -22, t1: 22, src: new Set(REG ? RD.filter((r) => r.kind === 'rail').map((r) => r.id) : []), lawn: null, walls: REG ? null : K, open: !!REG, ground: true });   // (in detail src/eastside/tunnel.js builds what is under the lid, and Krog Street runs through)
  }
  // Footbridge decks (fb) stand over the streets and paths under them: ribbons, fillets, surfaceAt and visibleAt look
  // through them unless asked.
  // Decks indexed by 64 m cell (each cell lists its decks in registration order, so the first hit is the same deck
  // a scan of all decks would return).
  const DG = 64;
  const deckGridOf = () => {
    const g = new Map();
    for (const d of decks) {
      for (let i = Math.floor(d.bb[0] / DG); i <= Math.floor(d.bb[2] / DG); i++) for (let j = Math.floor(d.bb[1] / DG); j <= Math.floor(d.bb[3] / DG); j++) {
        const k = cellKey(i, j), l = g.get(k);
        if (l) l.push(d); else g.set(k, [d]);
      }
    }
    return g;
  };
  // id: the deck this way rides. Planks (the motorways' own bridges) are found by it alone: they stand over streets.
  const deckAt = (x, z, fb = false, id = null) => {
    const l = (deckGrid || (deckGrid = deckGridOf())).get(cellAt(x, z, DG));
    if (l) for (const d of l) if ((id ? d.src.has(id) : (fb || !(d.fb || d.open)) && !d.plank) && x >= d.bb[0] && x <= d.bb[2] && z >= d.bb[1] && z <= d.bb[3] && inRing(x, z, d.ring)) return d;
    return null;
  };
  // On the east side a street that passes under a bridge at a sharp angle stays below (Freedom Parkway under Highland Ave): deck d is
  // not for way r at (x, z) unless r ends on its road.
  const under = (d, r, x, z) => WEST && !!d.line && !d.src.has(r.id) && deckH(d, x, z) - H(x, z) > 2.5 && ![0, r.pts.length - 2].some((i) => distToLine(r.pts[i], r.pts[i + 1], d.line) < 1.5);
  // The plaza lid's surface (the 5th Street Bridge, research/connector.md and tech_square.md "5th Street Bridge") as
  // panels that tile its ring: [ring, cover key, ribbon type T, colour]. Between the real deck's ends (PLAZA.x0..x1)
  // bands across the street (s, +north, from the street's centreline); beyond them, where the lid is only stretched to
  // the trench rims: toward campus a concrete sidewalk each side of the street with grass banks beyond, at the
  // Williams St corner Tech Square's red pavers.
  // Williams St (w62607076, one-way north) crosses the deck's north-east corner, so the real north lawn and terraces
  // end at the back of its west sidewalk, not at the deck's east end. PLAZA_CUT is that line as [ax, az, bx, bz]
  // (3.5 m west of the kerb: the sidewalk and its kerb strip), or null if the way is missing. The panels east of it are
  // sidewalk; fifth_street_bridge.js stops its terraces, fence, seat walls and trees at it.
  if (due()) await rest();
  const PLAZA_CUT = (() => {
    const r = RD.find((q) => q.id === 'w62607076');
    if (!r || r.pts.length < 6) return null;
    const [ax, az, bx, bz] = [r.pts[2], r.pts[3], r.pts[4], r.pts[5]], L = Math.hypot(bx - ax, bz - az) || 1, o = r.width / 2 + 3.5;
    const nx = (bz - az) / L, nz = -(bx - ax) / L;   // the way runs north, so this normal points west (its left)
    return [ax + nx * o, az + nz * o, bx + nx * o, bz + nz * o];
  })();
  const plazaPanels = (d) => {
    if (!d.plaza) return [];
    if (d.panels) return d.panels;
    const ex = -d.dz, ez = d.dx, c0 = d.dx * d.cx + d.dz * d.cz, s0 = ex * d.cx + ez * d.cz;
    // t (along the street, from the lid's centre) of the deck's east and west ends, on the street's line
    const tAt = (x) => (x - d.cx) / (d.dx || 1e-9);
    const [ta, tb] = (d.tReal = [tAt(PLAZA.x0), tAt(PLAZA.x1)].sort((a, b) => a - b));
    const cut = (r, t0, t1, a, b) => {   // ring clipped to t in [t0, t1] and s in [a, b]
      let q = clipHalf(r, d.dx, d.dz, -(c0 + t0));
      q = clipHalf(q, -d.dx, -d.dz, c0 + t1);
      q = clipHalf(q, ex, ez, -(s0 + a));
      return clipHalf(q, -ex, -ez, s0 + b);
    };
    const out = [], add = (r, key) => { if (r.length >= 6) out.push([r, key, PLAZA_KEYS[key][0], PLAZA_KEYS[key][1]]); };
    const westHigh = d.dx < 0;   // t grows westward
    const [w0, w1, e0, e1] = westHigh ? [tb, 1e4, -1e4, ta] : [-1e4, ta, tb, 1e4];
    add(cut(d.ring, e0, e1, -1e3, 1e3), 'tsqPaver');
    add(cut(d.ring, w0, w1, -1e3, -14.5), 'lawn');
    add(cut(d.ring, w0, w1, -14.5, 14.5), 'concrete');
    add(cut(d.ring, w0, w1, 14.5, 1e3), 'lawn');
    const bands = PLAZA.bands, n = bands.length;
    // the Williams St cut as a half-plane: w(x, z) >= 0 on the plaza (west) side
    let wa = 0, wb = 0, wc = 1;
    if (PLAZA_CUT) {
      const [ax, az, bx, bz] = PLAZA_CUT, L = Math.hypot(bx - ax, bz - az) || 1;
      wa = (bz - az) / L; wb = -(bx - ax) / L; wc = -(wa * ax + wb * az);
    }
    for (let i = 0; i < n; i++) {
      const lo = i ? bands[i - 1][0] : -1e3, r = cut(d.ring, ta, tb, lo, i < n - 1 ? bands[i][0] : 1e3);
      // north of the sidewalk along 5th St, everything east of the cut is Williams St's west sidewalk (and the street)
      if (PLAZA_CUT && lo >= 14.5) { add(clipHalf(r, wa, wb, wc), bands[i][1]); add(clipHalf(r, -wa, -wb, -wc), 'concrete'); }
      else add(r, bands[i][1]);
    }
    return (d.panels = out);
  };
  // Lawn strips on a lid (both sides of the road, in the deck's own frame) as rings. An area deck's are its plots as
  // mapped (Folk Art Park's on the Piedmont Ave deck), those wholly on it; its walks are drawn over them.
  const lawnRings = (d) => {
    if (d.area) return W.areas.filter(({ kind, ring: q }) => kind === 'grass' && q.every((v, i) => i & 1 || inRing(v, q[i + 1], d.ring))).map((a) => a.ring);
    if (!d.lawn) return [];
    const { t0, t1, s0, s1 } = d.lawn, ex = -d.dz, ez = d.dx, out = [];
    for (const sg of [1, -1]) {
      const q = [[t0, s0], [t1, s0], [t1, s1], [t0, s1]].map(([t, s]) => [d.cx + d.dx * t + ex * s * sg, d.cz + d.dz * t + ez * s * sg]);
      let ring = q.flat();
      // keep inside the lid with a 3 m margin
      for (let i = 0, n = d.ring.length / 2; i < n && ring.length >= 6; i++) {
        const ax = d.ring[i * 2], az = d.ring[i * 2 + 1], bx = d.ring[((i + 1) % n) * 2], bz = d.ring[((i + 1) % n) * 2 + 1];
        const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L; // inward for a CCW ring
        ring = clipHalf(ring, nx, nz, -(nx * ax + nz * az) - 3);
      }
      if (ring.length >= 6) out.push(ring);
    }
    return out;
  };

  // ---------------------------------------------------------------- land cover painting
  if (due()) await rest();
  const areas = W.areas
    .filter((a) => !(a.kind.startsWith('lu_') && a.ring.length > 16 && selfCrosses(a.ring)))   // broken multipolygons
    // The ballpark (russ_chandler landmark) builds its own field, walls, stands and plazas: its stadium area is lawn
    // here, not concrete under the outfield and the left-field plaza.
    .map((a) => ({ a, key: a.id === BALLPARK_AREA ? 'lawn' : REG?.urban && /campus|institutional/.test(a.kind) ? 'urban' : REG?.urban && a.kind === 'dirt' ? 'lot' : REG?.key === 'eastside' && a.kind === 'lu_railway' ? 'concrete' : areaKey(a), o: orderOf(a), A: Math.abs(ringArea(a.ring)) }))
    // Georgia Aquarium: paved from the sidewalks of Ivan Allen Blvd and Luckie St to its walls (street photos)
    .concat(REG?.urban ? [[116, 1104, 262, 1104, 262, 1142, 116, 1142], [110, 1104, 126, 1104, 126, 1365, 110, 1365]].map((r) => ({ a: { id: 'aquarium', kind: 'plaza', ring: Float32Array.from(r) }, key: 'concrete', o: 2.9, A: 1 }))
      // the small car park beside International Plaza (aerials; its bays are lines in src/downtown/arena_district.js)
      .concat([{ a: { id: 'plazalot', kind: 'plaza', ring: Float32Array.from([-19.8, 1859, -3.4, 1859, -3.4, 1917, -19.8, 1917]) }, key: 'parking', o: 5.5, A: 1 }]) : [])
    .sort((p, q) => p.o - q.o || q.A - p.A);
  // Short street tunnels under a plaza or footbridge (6th St in Tech Square, 16 m) are drawn at grade: under a real
  // building the mass hides them. Service and foot tunnels (drives under plazas) stay hidden.
  const lenOf = (p) => { let s = 0; for (let i = 0; i + 3 < p.length; i += 2) s += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return s; };
  const shortTunnel = (r) => RANK[r.kind] >= 2 && !BIG_TUNNEL.has(r.kind) && lenOf(r.pts) < 40;
  const atBends = (r) => {   // a crosswalk that turns a corner in the street is two ladders
    const p = r.pts, out = [];
    let a = 0;
    for (let i = 2; i + 3 < p.length; i += 2) {
      const ux = p[i] - p[i - 2], uz = p[i + 1] - p[i - 1], vx = p[i + 2] - p[i], vz = p[i + 3] - p[i + 1];
      if (ux * vx + uz * vz < 0.7 * Math.hypot(ux, uz) * Math.hypot(vx, vz)) { out.push(p.slice(a, i + 2)); a = i; }
    }
    return a ? [...out, p.slice(a)].map((pts, i) => ({ ...r, id: i ? `${r.id}#${i}` : r.id, pts })) : [r];
  };
  if (due()) await rest();
  const drawn = RD.filter((r) => (!r.tunnel || drawTunnel.has(r.id) || shortTunnel(r)) && !ctx.suppress.has(r.id))   // landmark-built bridges
    .flatMap((r) => (r.footway === 'crossing' ? atBends(r) : [r]));
  const signals = W.props.filter((q) => q.k === 'signal');
  // Junctions with signals: the sites signals.js draws, and the OSM nodes but for mid-block crossings.
  if (due()) await rest();
  const junctionSignals = signals.filter((q) => !SITES.some((s) => s[4] !== 's' && Math.hypot(s[2] - q.x, s[3] - q.z) < 30)).concat(SITES.filter((s) => s[4] === 's').map((s) => ({ x: s[2], z: s[3] })));
  const signalWithin = (x, z, d, signals) => signals.some((q) => Math.abs(q.x - x) < d && Math.abs(q.z - z) < d && Math.hypot(q.x - x, q.z - z) < d);
  const nearSignal = ({ pts: p }) => signalWithin((p[0] + p[p.length - 2]) / 2, (p[1] + p[p.length - 1]) / 2, 25, signals);
  if (due()) await rest();
  const styles = new Map(drawn.map((r) => [r, roadStyle(r, H, nearSignal)]));
  // Into the list of cell k of each storey way r is on at (x, z): both where there is no deck.
  const byStorey = (maps, r, x, z, k, q) => {
    for (let i = 0; i < (DK ? 2 : 1); i++) if (!DK || !!r.low === !!i || !DK.on(x, z)) { const l = maps[i].get(k); if (l) l.push(q); else maps[i].set(k, [q]); }
  };
  // Vehicle segments in 24 m cells, each in every cell within 12 m of its kerbs: [ax, az, bx, bz, hw, rank, parking lanes, way].
  const VC = 24, vehicles = [new Map(), new Map()];   // by storey
  for (const r of drawn) {
    if (due()) await rest();
    const st = styles.get(r);
    if (!st || !st.vehicle) continue;
    for (let i = 0; i < r.pts.length - 2; i += 2) {
      const ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3], e = st.hw + 12, q = [ax, az, bx, bz, st.hw, st.rank, st.park || 0, r];
      for (let cx = Math.floor((Math.min(ax, bx) - e) / VC); cx <= Math.floor((Math.max(ax, bx) + e) / VC); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - e) / VC); cz <= Math.floor((Math.max(az, bz) + e) / VC); cz++) {
          const k = cellKey(cx, cz);
          byStorey(vehicles, r, (ax + bx) / 2, (az + bz) / 2, k, q);
        }
    }
  }
  // Nearest vehicle segment to (x, z) of a road ranked above minRank: { d (distance minus its half width), q, t }. Sure
  // to be found up to d = 12.
  const nearVeh = (x, z, minRank = -1) => {
    let best = null;
    for (const q of vehicles[storey].get(cellAt(x, z, VC)) || []) {
      if (q[5] <= minRank) continue;
      const dx = q[2] - q[0], dz = q[3] - q[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / L2));
      const d = Math.hypot(q[0] + dx * t - x, q[1] + dz * t - z) - q[4];
      if (!best || d < best.d) best = { d, q, t };
    }
    return best;
  };
  // At a deck's end a street is level across: on the deck or off it, as its middle is (a row's `over` below). What is painted
  // on it takes the surface at the street's middle too, not at its own.
  const onMiddle = (x, z) => {
    const n = nearVeh(x, z), q = n?.q;
    if (q) { x = q[0] + (q[2] - q[0]) * n.t; z = q[1] + (q[3] - q[1]) * n.t; }
    return DK.on(x, z) ? DK.over : joinY;
  };

  // On-street parking lanes mapped as thin parking areas along a street whose ribbon already carries them (the bake
  // widens a street for its parking:lane tags; Fowler St's east lane w43074354, 5th St in Tech Square): painted, the
  // part past the kerb shows as a dark asphalt strip between the kerb and the sidewalk. Not painted.
  if (due()) await rest();
  const laneStrips = new Set();
  for (const { a } of areas) {
    if (a.kind !== 'parking') continue;
    const R = minAreaRect(a.ring);
    if (!R || R.S > 6 || R.L < 4 * R.S) continue;
    const nv = nearVeh(R.cx, R.cz);
    if (!nv || !nv.q[6] || nv.d > R.S / 2) continue;   // a street with parking lanes; the strip's inner half lies on it
    const q = nv.q, ql = Math.hypot(q[2] - q[0], q[3] - q[1]) || 1;
    if (Math.abs(((q[2] - q[0]) * R.ux + (q[3] - q[1]) * R.uz) / ql) > 0.95) laneStrips.add(a);
  }

  // Footbridges: footway, path, cycleway and steps bridges the dip rule left draped (over at-grade streets, into
  // buildings). Ways meeting end to end are chained and given a height profile along their length:
  // - over a street (a drawn vehicle road under it, 6th St's short tunnel included): 4.6 m clearance plus a 0.6 m deck;
  // - at a building end the deck runs level into the wall; with no street under, a skybridge between two buildings
  //   keeps the same clearance over the ground, and a bridge from a ground end runs level from it;
  // - at least 0.35 m over the ground (less near a ground end), slopes of at most 1:12 toward a ground end;
  // - where a ground end is still above the ground, a stair flight (0.17 m risers, 0.29 m treads) carries on straight
  //   from it down to the ground.
  // Each straight piece becomes a planar deck with railings; low pieces off the street are solid to the ground
  // (abutments, stair walls), high ones stand on piers. Ribbons, fillets and surfaceAt / visibleAt look through them.
  const FB_CLEAR = 4.6, FB_T = 0.6, RISE = 0.17, TREAD = 0.29, KR = 1 / 12;
  if (due()) await rest();
  const footbridges = [];
  {
    const bbs = new Map();
    const atBuilding = (x, z) => W.buildings.some((b) => {
      if (b.part || b.type === 'roof') return false;
      let bb = bbs.get(b);
      if (!bb) bbs.set(b, (bb = bbox(b.ring)));
      if (x < bb[0] - 2 || x > bb[2] + 2 || z < bb[1] - 2 || z > bb[3] + 2) return false;
      const r = b.ring;
      if (inRing(x, z, r)) return true;
      for (let i = 0, n = r.length / 2; i < n; i++) {
        const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], dx = r[j * 2] - ax, dz = r[j * 2 + 1] - az, l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        if (Math.hypot(ax + dx * t - x, az + dz * t - z) < 2) return true;
      }
      return false;
    });
    const streetY = (x, z) => { const d = deckAt(x, z); return d ? deckH(d, x, z) : H(x, z); };
    // A walk on the OSM layer of a road bridge it touches (the 17th Street Bridge's sidewalks and crossings) is part of
    // that bridge, not a footbridge. Under a landmark-built bridge it is hidden (the landmark draws the sidewalks);
    // on a bridge decked here it drapes onto that deck like any sidewalk.
    const vBridges = RD.filter((q) => q.bridge && !q.tunnel && RANK[q.kind] !== undefined).map((q) => ({ q, bb: bbox(q.pts) }));
    const segD = (x, z, p) => {
      let b = Infinity;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / l2));
        b = Math.min(b, Math.hypot(p[i] + dx * t - x, p[i + 1] + dz * t - z));
      }
      return b;
    };
    const onRoadBridge = (r) => {
      const rb = bbox(r.pts);
      return vBridges.find(({ q, bb }) => {
        const e = q.width / 2 + 0.5;
        if ((q.layer || 0) !== (r.layer || 0) || rb[0] > bb[2] + e || rb[2] < bb[0] - e || rb[1] > bb[3] + e || rb[3] < bb[1] - e) return false;
        for (let i = 0; i + 3 < r.pts.length; i += 2) {
          const L = Math.max(1, Math.ceil(Math.hypot(r.pts[i + 2] - r.pts[i], r.pts[i + 3] - r.pts[i + 1])));
          for (let j = 0; j <= L; j++) if (segD(r.pts[i] + ((r.pts[i + 2] - r.pts[i]) * j) / L, r.pts[i + 1] + ((r.pts[i + 3] - r.pts[i + 1]) * j) / L, q.pts) < e) return true;
        }
        return false;
      })?.q;
    };
    const chains = RD.filter((r) => r.bridge && !r.tunnel && RANK[r.kind] === undefined && !deckSrc.has(r.id) && !ctx.suppress.has(r.id)
      && r.pts.length >= 4 && styles.get(r) && roadIn(r) && !insideAnyDeck(r))
      .map((r) => ({ ids: [r.id], ways: [r], p: Array.from(r.pts), hw: Math.max(0.9, r.width / 2) }));
    const same = (p, i, q, j) => Math.hypot(p[i] - q[j], p[i + 1] - q[j + 1]) < 0.5;
    for (let again = true; again;) {
      again = false;
      for (const a of chains) for (const b of chains) {
        if (a === b || a.gone || b.gone) continue;
        const an = a.p.length - 2, bn = b.p.length - 2;
        const p = same(a.p, an, b.p, 0) ? [...a.p, ...b.p.slice(2)] : same(a.p, an, b.p, bn) ? [...a.p, ...rev(b.p).slice(2)]
          : same(a.p, 0, b.p, bn) ? [...b.p, ...a.p.slice(2)] : same(a.p, 0, b.p, 0) ? [...rev(b.p), ...a.p.slice(2)] : null;
        if (!p) continue;
        a.p = p; a.ids.push(...b.ids); a.ways.push(...b.ways); a.hw = Math.max(a.hw, b.hw); b.gone = true; again = true;
      }
    }
    for (const ch of chains) {
      if (due()) await rest();
      if (ch.gone) continue;
      let onq = null;
      for (const r of ch.ways) if ((onq = onRoadBridge(r))) break;
      if (onq) {
        if (ctx.suppress.has(onq.id)) for (const r of ch.ids) { fbSrc.add(r); deckSrc.add(r); }
        continue;
      }
      const P = ch.p, n = P.length / 2, S = [];
      let acc = 0;
      for (let i = 0; i < n - 1; i++) {   // samples every <= 1 m; vtx marks a polyline corner
        const ax = P[i * 2], az = P[i * 2 + 1], bx = P[i * 2 + 2], bz = P[i * 2 + 3], L = Math.hypot(bx - ax, bz - az);
        if (L < 0.05) continue;
        const k = Math.max(1, Math.ceil(L));
        for (let j = 0; j < k; j++) S.push({ x: ax + ((bx - ax) * j) / k, z: az + ((bz - az) * j) / k, s: acc + (L * j) / k, vtx: j === 0 });
        acc += L;
      }
      S.push({ x: P[n * 2 - 2], z: P[n * 2 - 1], s: acc, vtx: true });
      if (acc < 2) continue;
      const mid = S[S.length >> 1];
      if (W.buildings.some((b) => !b.part && b.type !== 'roof' && Math.abs(b.cx - mid.x) < 300 && Math.abs(b.cz - mid.z) < 300 && inRing(mid.x, mid.z, b.ring))) continue;   // a corridor inside a building
      const m = S.length, g = S.map((o) => H(o.x, o.z)), rq = new Array(m).fill(-Infinity);
      let any = false;
      S.forEach((o, i) => {
        const nv = nearVeh(o.x, o.z);
        if (!nv || nv.d > 0.5) return;
        const q = nv.q;
        // a road running alongside (within ~37 degrees) is not one the bridge crosses; a motorway is crossed unless it
        // runs within ~16 degrees (the footbridge over the Connector at x 768 crosses it at 37 degrees)
        const j1 = Math.min(i + 1, m - 1), j0 = Math.max(i - 1, 0), fx = S[j1].x - S[j0].x, fz = S[j1].z - S[j0].z, qx = q[2] - q[0], qz = q[3] - q[1];
        if (Math.abs(fx * qx + fz * qz) > (q[5] >= RANK.motorway ? 0.96 : 0.8) * (Math.hypot(fx, fz) * Math.hypot(qx, qz) || 1)) return;
        rq[i] = Math.max(g[i], streetY(q[0] + (q[2] - q[0]) * nv.t, q[1] + (q[3] - q[1]) * nv.t)) + (q[5] >= RANK.motorway ? 5.0 : FB_CLEAR) + FB_T;   // 16.5 ft over interstates
        o.road = true; any = true;
      });
      const bA = atBuilding(S[0].x, S[0].z), bB = atBuilding(S[m - 1].x, S[m - 1].z);
      // clearance over the ground: 0.35 m, down to 0.05 m over the last 3 m before a ground end
      const top0 = S.map((o, i) => Math.max(g[i] + 0.05 + 0.3 * Math.min(1, (bA ? Infinity : o.s) / 3, (bB ? Infinity : acc - o.s) / 3), rq[i]));
      if (!any) {
        const lvl = !bA && !bB ? null : bA && bB ? Math.max(...g) + FB_CLEAR + FB_T : bA ? g[m - 1] + 0.05 : g[0] + 0.05;
        for (let i = 0; i < m; i++) top0[i] = Math.max(top0[i], lvl ?? g[0] + ((g[m - 1] - g[0]) * S[i].s) / acc + 0.05);
      } else {
        const i0 = rq.findIndex((v) => v > -Infinity), i1 = m - 1 - [...rq].reverse().findIndex((v) => v > -Infinity);
        if (bA) for (let i = 0; i < i0; i++) top0[i] = Math.max(top0[i], rq[i0]);
        if (bB) for (let i = i1 + 1; i < m; i++) top0[i] = Math.max(top0[i], rq[i1]);
      }
      const top = S.map((o) => { let v = -Infinity; for (let j = 0; j < m; j++) v = Math.max(v, top0[j] - KR * Math.abs(o.s - S[j].s)); return v; });
      const id = ch.ids[0];
      // straight pieces: split at polyline corners and where the slope changes
      let a = 0, k = 0;
      const slope = (i) => (top[i + 1] - top[i]) / (S[i + 1].s - S[i].s || 1);
      for (let i = 1; i < m; i++) {
        if (i < m - 1 && !S[i].vtx && Math.abs(slope(i) - slope(i - 1)) < 0.004) continue;
        const A = S[a], B = S[i], L = B.s - A.s, e0 = a > 0 && A.vtx ? Math.min(ch.hw, 1.2) : 0, e1 = i < m - 1 && B.vtx ? Math.min(ch.hw, 1.2) : 0;
        const dx = (B.x - A.x) / L, dz = (B.z - A.z) / L;
        let clear = 0, over = false;
        for (let q = a; q <= i; q++) { clear = Math.max(clear, top[q] - FB_T - g[q]); over = over || !!S[q].road; }
        addDeck({
          id: `${id}:${k++}`, kind: 'footbridge', fb: true, th: FB_T, ring: bufferLine([A.x - dx * e0, A.z - dz * e0, B.x + dx * e1, B.z + dz * e1], ch.hw),
          cx: A.x, cz: A.z, dx, dz, h0: top[a], g: (top[i] - top[a]) / L, t0: -e0, t1: L + e1, ends: [e0, e1], src: new Set(ch.ids), lawn: null,
          fill: !over && clear < 3, piers: [a > 0 && !A.road ? [A.x, A.z] : null, i === m - 1 && !bB && !B.road ? [B.x, B.z] : null],
        });
        a = i;
      }
      // a straight stair flight from (o, height h) down along (ux, uz) to the ground
      const addFlight = (o, ux, uz, h, did, extra) => {
        let N = Math.max(2, Math.round((h - H(o.x, o.z)) / RISE)), foot = H(o.x, o.z);
        for (let it = 0; it < 3; it++) { foot = H(o.x + ux * (N - 1) * TREAD, o.z + uz * (N - 1) * TREAD); N = Math.max(2, Math.round((h - foot) / RISE)); }
        // the ground where the flight really ends, so the first riser off it is one rise (on a slope the loop can stop a
        // tread off, and a 0.37 m first step left the next tread 0.54 m up: a wall at the 0.5 m step height)
        foot = H(o.x + ux * (N - 1) * TREAD, o.z + uz * (N - 1) * TREAD);
        const rise = (h - foot) / N, Ls = (N - 1) * TREAD;
        addDeck({
          id: did, kind: 'stairs', fb: true, th: FB_T, ring: bufferLine([o.x - ux * 0.02, o.z - uz * 0.02, o.x + ux * Ls, o.z + uz * Ls], ch.hw),
          cx: o.x, cz: o.z, dx: ux, dz: uz, h0: h, g: -rise / TREAD, t0: 0, t1: Ls, src: new Set(ch.ids), lawn: null, fill: true, stairs: { N, rise }, chain: id, ...extra,
        });
      };
      // stair flights off ground ends still above the ground
      for (const [end, bld] of [[0, bA], [m - 1, bB]]) {
        const h = top[end];
        if (bld || h - g[end] < 0.3) continue;
        const o = S[end], q = S[end ? m - 2 : 1];
        const ul = Math.hypot(o.x - q.x, o.z - q.z) || 1;
        addFlight(o, (o.x - q.x) / ul, (o.z - q.z) / ul, h, `${id}:stairs${end ? 1 : 0}`);
      }
      // side flights: a ground walk that OSM ends at the bridge part-way along it (the steps up from the North Ave
      // sidewalk at Burge) gets a flight from the deck edge down along the walk, through an opening in the railing.
      // Walks ending under a high span (> 3.5 m) or over a street pass beneath it instead.
      const cb = bbox(P), sides = [];
      for (const w of RD) {
        if (w.bridge || w.tunnel || RANK[w.kind] !== undefined || ch.ids.includes(w.id) || w.pts.length < 4 || !styles.get(w)) continue;
        const p = w.pts, nw = p.length / 2;
        for (const e of [0, nw - 1]) {
          const ex = p[e * 2], ez = p[e * 2 + 1];
          if (ex < cb[0] - 3 || ex > cb[2] + 3 || ez < cb[1] - 3 || ez > cb[3] + 3) continue;
          if (Math.hypot(ex - S[0].x, ez - S[0].z) < 2.5 || Math.hypot(ex - S[m - 1].x, ez - S[m - 1].z) < 2.5) continue;   // continues from an end
          let bi = -1, bd = 2;
          for (let i = 1; i < m - 1; i++) { const dd = Math.hypot(S[i].x - ex, S[i].z - ez); if (dd < bd) { bd = dd; bi = i; } }
          if (bi < 0 || S[bi].road || top[bi] - g[bi] < 0.5 || top[bi] - g[bi] > 3.5) continue;
          const f = e ? nw - 2 : 1;
          if (segD(p[f * 2], p[f * 2 + 1], P) < ch.hw + 0.5) continue;   // a walk under the deck (it leads nowhere off its side)
          const tx = S[bi + 1].x - S[bi - 1].x, tz = S[bi + 1].z - S[bi - 1].z, tl = Math.hypot(tx, tz) || 1;
          let ux = p[f * 2] - ex, uz = p[f * 2 + 1] - ez;
          const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
          const along = (ux * tx + uz * tz) / tl;
          if (Math.abs(along) > 0.7) continue;   // runs along or under the deck, not off its side
          // start on the deck edge, at the deck's height there
          const off = ch.hw / Math.sqrt(1 - along * along), o = { x: S[bi].x + ux * off, z: S[bi].z + uz * off };
          const h = top[bi] + ((top[bi + 1] - top[bi - 1]) / (S[bi + 1].s - S[bi - 1].s || 1)) * off * along;
          if (decks.some((d) => d.side && Math.hypot(d.cx - o.x, d.cz - o.z) < 2 * ch.hw)) continue;   // one flight per landing
          addFlight(o, ux, uz, h, `${id}:side${bi}:${w.id}`, { side: true, open: off + 0.05 });
          sides.push(`${w.id}@${bi}`);
        }
      }
      for (const r of ch.ids) { fbSrc.add(r); deckSrc.add(r); }
      const endTag = (bld, i) => (bld ? 'B' : top[i] - g[i] >= 0.3 ? 'S' : 'G') + (top[i] - g[i]).toFixed(1);   // building, stairs, ground
      footbridges.push(`${ch.ids.join('+')} ${endTag(bA, 0)} ${Math.max(...top.map((t, i) => t - g[i])).toFixed(1)} ${endTag(bB, m - 1)}${any ? ' street' : ''}${sides.length ? ` side ${sides.join(',')}` : ''}`);
    }
    for (const d of decks) if (d.fb || d.plank) ctx.treeless.push(Float32Array.from(d.plank ? bufferLine(d.line, d.hw + 6) : d.ring));
    // the streetcar's track east of downtown: Auburn Ave, Edgewood Ave and Jackson St
    if (!REG) for (const [x0, z0, x1, z1] of [[1400, 2232, 2112, 2249], [1400, 2107, 2105, 2121], [2105, 2107, 2131, 2249]]) ctx.treeless.push(new Float32Array([x0, z0, x1, z0, x1, z1, x0, z1]));
  }
  // Crosswalks run from kerb to kerb; from a crosswalk's end to the next walk there is a ramp; and where a walk ends on
  // either side of a corner, the two are joined behind the kerb. All in `drawn`, like any other walk.
  function fitWalks() {
    const CW = 20, cells = new Map(), walks = drawn.filter((r) => { const st = styles.get(r); return st && !st.vehicle && st.T !== T_STEPS && !fbSrc.has(r.id) && !r.low; });
    const add = (r) => { for (let i = 0; i + 3 < r.pts.length; i += 2) { const [ax, az, bx, bz] = r.pts.slice(i, i + 4); for (let x = Math.floor((Math.min(ax, bx) - 8) / CW); x <= Math.floor((Math.max(ax, bx) + 8) / CW); x++) for (let z = Math.floor((Math.min(az, bz) - 8) / CW); z <= Math.floor((Math.max(az, bz) + 8) / CW); z++) { const k = cellKey(x, z), q = [ax, az, bx, bz, r, styles.get(r).hw], l = cells.get(k); if (l) l.push(q); else cells.set(k, [q]); } } };
    for (const r of walks) if (r.footway !== 'crossing') add(r);
    const near = (x, z, ok = () => true) => {   // the nearest walk: [metres to its centreline, x, z, its segment] (sure up to 8 m)
      let best = null;
      for (const q of cells.get(cellAt(x, z, CW)) || []) {
        const dx = q[2] - q[0], dz = q[3] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1))), X = q[0] + dx * t, Z = q[1] + dz * t, d = Math.hypot(X - x, Z - z);
        if ((!best || d < best[0]) && ok(q, X, Z)) best = [d, X, Z, q];
      }
      return best;
    };
    const street = (x, z) => shape.at(x, z, (w) => w.rank > 1 && !w.r.tunnel && !(NEVER_LIFT.has(w.r.kind) && DK?.on(x, z))), lay = (id, pts, width, like) => { const r = { id, kind: 'footway', name: '', width, pts, surface: 'concrete', footway: 'ramp', layer: 0 }; drawn.push(r); styles.set(r, { ...roadStyle(r, H, nearSignal), F: 0, ...(like && { col: like.col }) }); add(r); };
    const plain = (q) => styles.get(q[4]).T === T_CONCRETE;
    for (let k = 0; k < drawn.length; k++) {
      const r = drawn[k], st = styles.get(r);
      if (r.footway !== 'crossing' || !st || st.T !== T_ZEBRA || r.low || deckSrc.has(r.id) || fbSrc.has(r.id)) continue;
      let p = Array.from(r.pts), S = resampleMid(p), moved = false;
      if (!S.some(([x, z]) => street(x, z))) continue;
      for (const end of [0, 1]) {
        const n = p.length, [x, z, a, b] = end ? [p[n - 2], p[n - 1], p[n - 4], p[n - 3]] : p, l = Math.hypot(x - a, z - b);
        if (l < 0.3) continue;
        const ux = (x - a) / l, uz = (z - b) / l;
        let e = 0;   // on to the kerb (or, from past it, back to it)
        if (street(x, z)) { while (e < 9 && street(x + ux * e, z + uz * e)) e += 0.25; if (e >= 9) continue; } else while (e > -l && !street(x + ux * e, z + uz * e)) e -= 0.25;
        if (e <= -l) continue;
        const kx = x + ux * e, kz = z + uz * e;
        if (e > 0.3) { if (end) p.push(kx, kz); else p.unshift(kx, kz); moved = true; }
        const w = near(kx + ux * 0.3, kz + uz * 0.3, (q, X, Z) => !street(X, Z));
        if (w && w[0] < w[3][5] + 0.4) continue;   // a walk is there
        const on = w && w[0] < 7 && (w[1] - kx) * ux + (w[2] - kz) * uz > -0.5 ? [w[1], w[2]] : [kx + ux * 1.6, kz + uz * 1.6];
        lay(`${r.id}:ramp${end}`, [kx, kz, ...on], 2.4, w && plain(w[3]) ? styles.get(w[3][4]) : null);
      }
      if (moved) { const c = { ...r, pts: p }; drawn[k] = c; styles.set(c, st); styles.delete(r); }
    }
    for (const c of shape.corners) {
      if (c.wa.rank < 2 || c.wb.rank < 2 || !c.wa.kerb || !c.wb.kerb || c.turn < 0.5 || c.turn > 2.6 || c.wa.r.low || !c.sa || !c.sb) continue;
      const n = c.arc.length - 1, E = [0, n].map((i) => {   // the walk beside the kerb at either end of the corner
        const [x, z] = c.arc[i], ox = (c.O[0] - x) / c.R, oz = (c.O[1] - z) / c.R, w = near(x + ox * 2, z + oz * 2, (q, X, Z) => { const dx = q[2] - q[0], dz = q[3] - q[1], l = Math.hypot(dx, dz) || 1, o = (X - x) * ox + (Z - z) * oz; return plain(q) && Math.abs(dx * ox + dz * oz) / l < 0.35 && o > 0.8 && o < 5.5 && Math.abs((X - x) * oz - (Z - z) * ox) < 4; });
        return w && [(w[1] - x) * ox + (w[2] - z) * oz, w];
      });
      if (!E[0] || !E[1]) continue;
      const P = c.arc.map(([x, z], i) => { const o = Math.min(c.R * 0.9, E[0][0] + ((E[1][0] - E[0][0]) * i) / n) / c.R; return [x + (c.O[0] - x) * o, z + (c.O[1] - z) * o]; });
      if (P.filter(([x, z]) => { const w = near(x, z); return w && w[0] < w[3][5] + 0.3; }).length > 0.7 * P.length) continue;   // it goes round already
      lay(`${c.wa.r.id}:${c.wb.r.id}:corner`, [E[0][1][1], E[0][1][2], ...P.flat(), E[1][1][1], E[1][1][2]].filter((_, i, l) => { const j = i & ~1; return j < 2 || Math.hypot(l[j] - l[j - 2], l[j + 1] - l[j - 1]) > 0.3; }), 1.8, styles.get(E[0][1][3][4]));
    }
  }
  const resampleMid = (p) => { const o = []; for (let i = 0; i + 3 < p.length; i += 2) { const n = Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1])) || 1; for (let k = 0; k <= n; k++) o.push([p[i] + ((p[i + 2] - p[i]) * k) / n, p[i + 1] + ((p[i + 3] - p[i + 1]) * k) / n]); } return o; };
  // How the streets run on into each other (widths, centre lines, halves of divided streets), and the one outline of all
  // that is paved: streets.js. ways: road -> its way there.
  const ways = new Map();
  let shape = null;
  {
    const vEnd = new Map();
    for (const r of drawn) {
      if (due()) await rest();
      const st = styles.get(r);
      if (!st || !st.vehicle) continue;
      const two = !r.oneway && st.rank > 1, n = Math.max(st.lanes || 1, 1), nl = st.lb || n >> 1;
      ways.set(r, { r, p: r.pts, hw: st.hw, rank: st.rank, link: /_link$|^motorway$/.test(r.kind), kerb: !!(st.F & F_CURB), two, uc: two ? centre(st).uc : 0, nl: Math.max(1, nl), nr: Math.max(1, n - nl), min: 2 * st.hw - n * Math.max(0, centre(st).lw - 2.9), stiff: r.bridge || r.tunnel, flat: FLAT.has(r.id), fixed: !!TRACK[r.name],
        y: (x, z) => { const d = deckAt(x, z, false, r.id) || deckAt(x, z); return d && (d.plaza || d.src.has(r.id)) ? deckH(d, x, z) : r.tunnel ? H(x, z) - 6 : hasLane(r.id) ? laneAt(r.id, x, z, (DK ? DK.low : H)(x, z)) : r.low && DK ? DK.low(x, z) : H(x, z); } });
      for (const i of [0, r.pts.length - 2]) { const k = nodeKey(r.pts[i], r.pts[i + 1]); vEnd.set(k, (vEnd.get(k) || 0) + 1); }
    }
    await steps(joinSteps([...ways.values()], nodeKey, drawn.flatMap((r) => (r.footway === 'crossing' && styles.get(r)?.T === T_ZEBRA && !styles.get(r).hide ? Array.from({ length: r.pts.length / 2 - 1 }, (_, i) => r.pts.slice(i * 2, i * 2 + 4)) : [])).concat(CUTS)), due, rest);
    for (const w of ways.values()) if (w.opp) styles.get(w.r).F |= F_DIV;   // half of a divided street: yellow on its left
    if (due()) await rest();
    shape = await steps(outlineSteps([...ways.values()].filter((w) => roadIn(w.r)), cornerR), due, rest);
    if (due()) await rest();
    fitWalks();
    if (due()) await rest();
    for (const m of vehicles) for (const l of m.values()) for (const q of l) { const w = ways.get(q[7]); if (w) q[4] = Math.max(q[4], halfAt(w, w.L / 2)); }
    // At an exit or a merge the main line changes width where the ramp's way begins, with the two still side by side: there
    // the narrower one (the widest of those that stop) starts at the other's width and comes in gently, so no square corner is left.
    const mEnd = new Map(), mains = drawn.filter((r) => r.kind === 'motorway' && styles.get(r) && !r.bridge && !r.tunnel);
    const endsOf = (r) => [nodeKey(r.pts[0], r.pts[1]), nodeKey(r.pts[r.pts.length - 2], r.pts[r.pts.length - 1])];
    for (const r of mains) endsOf(r).forEach((k) => { const l = mEnd.get(k); if (l) l.push(styles.get(r).hw); else mEnd.set(k, [styles.get(r).hw]); });
    for (const r of mains) {
      const st = styles.get(r);
      [st.w0, st.w1] = endsOf(r).map((k) => { const l = mEnd.get(k).sort((a, b) => b - a); return vEnd.get(k) > 2 && l.length > 1 && st.hw === l.find((h) => h < l[0]) ? Math.min(l[0], st.hw * 1.6) : st.hw; });
    }
  }
  // Campus sidewalks get their brick curb band on the street side (research/freshman_hill.md). The side is picked per
  // ribbon row (sideAt), from the nearest street running alongside, so sidewalks wrapping a corner keep it kerbside.
  for (const r of drawn) {
    if (due()) await rest();
    const st = styles.get(r);
    if (!st || r.footway !== 'sidewalk' || st.T !== T_CONCRETE || r.kind === 'steps') continue;
    const p = r.pts, j = Math.max(2, (p.length >> 2) << 1), a = j - 2, mx = (p[a] + p[j]) / 2, mz = (p[a + 1] + p[j + 1]) / 2;
    if (!W.campus.some((c) => inRing(mx, mz, c))) continue;
    const nv = nearVeh(mx, mz);
    if (nv && nv.d <= 12) st.F |= F_EDGE;
  }
  // +1 when the nearest street within 12 m running alongside (tx, tz) is on the u > 0 side ((-tz, tx)), -1 on the
  // other, 0 when there is none.
  const sideAt = (x, z, tx, tz) => {
    let best = 12, sd = 0;
    for (const q of vehicles[storey].get(cellAt(x, z, VC)) || []) {
      const dx = q[2] - q[0], dz = q[3] - q[1], L = Math.hypot(dx, dz) || 1;
      if (Math.abs(dx * tx + dz * tz) / L < 0.6) continue;
      const t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (L * L))), qx = q[0] + dx * t - x, qz = q[1] + dz * t - z;
      const d = Math.hypot(qx, qz) - q[4];
      if (d < best) { best = d; sd = -tz * qx + tx * qz < 0 ? -1 : 1; }
    }
    return sd;
  };
  if (due()) await rest();
  const parkingLots = W.areas.filter((a) => a.kind === 'parking' && a.tag !== 'gravel' && Math.abs(ringArea(a.ring)) > 300).map((a) => ({ a, bb: bbox(a.ring) }));
  const trace = (g, r) => { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); };
  const strokeLine = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };

  async function paint(g, cls, bounds, fine) {
    // A region's class canvas draws what it was given now and then (a read draws all of it): not all at the read at its end.
    let beat = 0;
    const pause = async () => { if (cls && REG && !(++beat & 7)) g.getImageData(0, 0, 1, 1); if (due()) await rest(); };
    const style = (key) => (cls ? `rgb(${CLS[COVER[key][1]] * 25},0,0)` : COVER[key][0]);
    const fillAreas = (ring, holes, key) => { g.beginPath(); trace(g, ring); if (holes) for (const h of holes) trace(g, h); g.fillStyle = style(key); g.fill('evenodd'); };
    const [x0, z0, x1, z1] = bounds;
    const vis = (r) => { const b = bbox(r); return b[2] > x0 && b[0] < x1 && b[3] > z0 && b[1] < z1; };
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = style('yard'); g.fillRect(x0 - 10, z0 - 10, x1 - x0 + 20, z1 - z0 + 20);
    if (REG?.urban) {   // downtown blocks are paved to the walls; the first run's yards fade out over 60 m from the seam
      if (cls) { g.fillStyle = style('urban'); g.fillRect(x0 - 10, RECT[1] + 30, x1 - x0 + 20, z1); } else {
        const f = g.createLinearGradient(0, RECT[1], 0, RECT[1] + 60), c = new THREE.Color(COVER.urban[0]).getStyle();
        f.addColorStop(0, c.replace(')', ', 0)').replace('rgb(', 'rgba(')); f.addColorStop(1, c);
        g.fillStyle = f; g.fillRect(x0 - 10, RECT[1], x1 - x0 + 20, z1);
      }
    }
    if (vis(WM_GROUND)) fillAreas(WM_GROUND, null, 'urban');
    for (const r of W.campus) if (vis(r)) fillAreas(r, null, 'lawn');
    let urb = false;
    // Campus parcels wholly inside the Midtown ring (the Academy of Medicine's lawn) stay lawn over the paving.
    const urban = () => {
      urb = true;
      for (const [r, k] of URBAN) if (vis(r)) fillAreas(r, null, k);
      for (const r of W.campus) if (bbox(r)[0] > URBAN[0][0][0] && vis(r)) fillAreas(r, null, 'lawn');
    };
    for (const { a, key, o } of areas) {
      if (!urb && o >= 2) urban();
      await pause();
      if (!vis(a.ring) || laneStrips.has(a)) continue;
      if (key !== 'water') { fillAreas(a.ring, a.holes, key); continue; }
      if (cls) { fillAreas(a.ring, a.holes, 'water'); continue; }
      if (/swim/.test(a.tag)) { g.beginPath(); trace(g, a.ring); g.strokeStyle = '#CFC9BB'; g.lineWidth = 1.4; g.stroke(); }
      g.globalCompositeOperation = 'destination-out';
      fillAreas(a.ring, a.holes, 'water');
      g.globalCompositeOperation = 'source-over';
    }
    if (!urb) urban();
    if (!cls && fine) paintDetails(g, vis);
    paintRails(g, cls, vis, bounds);
    // What runs under a deck is not painted on it (the ground there has the same picture, in the dark).
    const upper = (f) => { if (!DK) return f(); g.save(); g.beginPath(); g.rect(x0 - 10, z0 - 10, x1 - x0 + 20, z1 - z0 + 20); for (const q of DK.rings) trace(g, q); g.clip('evenodd'); f(); g.restore(); };
    // Roads: paths first, then roads by rank so bigger roads win at junctions.
    const list = drawn.filter((r) => styles.get(r) && !styles.get(r).hide && styles.get(r).T !== T_ZEBRA && !deckSrc.has(r.id) && vis(r.pts))
      .sort((a, b) => !a.low - !b.low || (styles.get(a).rank || 0) - (styles.get(b).rank || 0) || styles.get(a).layer - styles.get(b).layer);
    const bare = !fine && !cls && !REG;   // (not beside the ribbons: at 4 m a pixel they would show as smudges)
    if (bare) { g.save(); g.beginPath(); g.rect(x0 - 10, z0 - 10, x1 - x0 + 20, z1 - z0 + 20); for (const b of MORE) g.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); g.clip('evenodd'); }
    for (const r of list) {
      await pause();
      const s = styles.get(r);
      g.strokeStyle = cls ? style(s.vehicle ? 'road' : 'path') : `${s.col}`;
      // In the fine canvas paint stays a little inside the ribbon (and its tapered ends) so the shader's edge
      // jitter never shows it.
      g.lineWidth = Math.max(0.5, (ways.has(r) ? Math.min(s.hw, ...ways.get(r).end.map((e) => e.h)) : s.hw) * 2 + (fine ? -0.35 : (s.F & F_CURB ? 0.6 : 0)) + (r.kind === 'motorway_link' && hasLane(r.id) ? 3 : 0));   // (the Connector's ramps have paved shoulders, no grass up to the lane)
      if (r.low || (NEVER_LIFT.has(r.kind) && hasLane(r.id))) upper(() => strokeLine(g, r.pts)); else strokeLine(g, r.pts);
    }
    if (!REG) {   // the Krog Street Tunnel's road bed (OSM east of the data edge is not in the pack)
      const K = KROG;
      g.strokeStyle = style('road'); g.lineWidth = 2 * K.half + 4;   // the walls hide the overlap
      strokeLine(g, [K.ax - K.ux * 10, K.az - K.uz * 10, K.ax + K.ux * 132, K.az + K.uz * 132]);
    }
    for (const c of shape.corners) {
      const [x, z] = c.C;
      if (x < x0 || x > x1 || z < z0 || z > z1 || (c.wa.r.low && DK?.on(x, z)) || c.wa.r.bridge || c.wb.r.bridge) continue;
      g.fillStyle = cls ? style('road') : styles.get(c.wa.r).col;
      g.beginPath(); trace(g, [c.A, c.arc, c.B.slice().reverse()].flat(2)); g.fill();
    }
    g.fillStyle = cls ? style('road') : ASPHALT;
    for (const h of shape.holes) if (vis(h.flat())) { g.beginPath(); trace(g, h.flat()); g.fill(); }
    if (bare) g.restore();
    await pause();
    g.fillStyle = style('building');
    for (const b of W.buildings) {
      if (b.part || b.type === 'roof' || !vis(b.ring)) continue;
      g.beginPath(); trace(g, b.ring); g.fill();
    }
    await pause();
    if (cls) {  // what you stand on, on top of a deck
      const ids = new Set(decks.flatMap((d) => [...d.src])), onDecks = drawn.filter((r) => ids.has(r.id));
      for (const d of decks) {
        if (d.fb || d.open) continue;   // footbridges stand over the ground; what is under them stays
        fillAreas(d.ring, null, d.kind === 'lid' ? (d.plaza ? 'plaza' : 'yard') : d.veh && d.east ? 'road' : 'concrete');
        for (const lr of lawnRings(d)) fillAreas(lr, null, 'lawn');
        for (const [pr, key] of plazaPanels(d)) fillAreas(pr, null, key);
        g.strokeStyle = style('road');
        for (const r of onDecks) if (d.src.has(r.id)) { g.lineWidth = r.width; strokeLine(g, r.pts); }
      }
    }
  }

  // Rail: the 6 m ballast bed per track (the fine region's rail ribbons draw sleepers and rails over it). Roads paint
  // over it at level crossings and where a street bridge passes over the tracks.
  function paintRails(g, cls, vis, [x0, z0, x1, z1]) {
    g.save();
    g.beginPath(); g.rect(x0 - 10, z0 - 10, x1 - x0 + 20, z1 - z0 + 20); trace(g, KP_BEDS); if (DK) for (const q of DK.rings) trace(g, q); g.clip('evenodd');
    g.strokeStyle = cls ? `rgb(${CLS.paved * 25},0,0)` : COVER.ballast[0]; g.lineWidth = 6;
    for (const r of RAILS) if (!deckSrc.has(r.id) && vis(r.pts)) strokeLine(g, r.pts);   // (no bed under a rail bridge's deck)
    g.restore();
  }
  // Painter's details at 1 m/px: parking stalls along aisles, pitch lines, leaf litter, clay.
  function paintDetails(g, vis) {
    const rnd = mulberry(1234567);
    for (const { a, key } of areas) {
      if (!vis(a.ring)) continue;
      if (key === 'wood' || key === 'clay' || key === 'lot') {
        const [bx0, bz0, bx1, bz1] = bbox(a.ring), N = Math.min(6000, ((bx1 - bx0) * (bz1 - bz0)) / 5);
        const cols = key === 'wood' ? ['#5E4A2E', '#6B5A36', '#3F4626', '#5B633A', '#71603C'] : key === 'lot' ? ['#8A8468', '#7C7F58', '#A89C84', '#6F7A4C'] : ['#97492F', '#B8694A', '#8A4430', '#B0603F'];
        g.save(); g.beginPath(); trace(g, a.ring); g.clip();
        g.globalAlpha = 0.45;
        for (let i = 0; i < N; i++) {
          g.fillStyle = cols[(rnd() * cols.length) | 0];
          g.beginPath(); g.ellipse(bx0 + rnd() * (bx1 - bx0), bz0 + rnd() * (bz1 - bz0), 0.5 + rnd() * 1.6, 0.4 + rnd() * 1.0, rnd() * 3.14, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
      if (a.kind === 'pitch' && a.id !== BALLPARK_PITCH) pitchLines(g, a);   // the landmark paints its own diamond
    }
    // Stalls on both sides of the aisles (service roads) inside surface lots.
    g.strokeStyle = 'rgba(214,212,204,0.6)'; g.lineWidth = 0.2;
    for (const { a, bb } of parkingLots) {
      if (!vis(a.ring)) continue;
      const aisles = drawn.filter((r) => {
        if (r.kind !== 'service') return false;
        const m = (r.pts.length >> 2) << 1, x = r.pts[m], z = r.pts[m + 1];
        return x > bb[0] && x < bb[2] && z > bb[1] && z < bb[3] && inRing(x, z, a.ring);
      });
      if (!aisles.length) continue;
      g.save(); g.beginPath(); trace(g, a.ring); g.clip(); g.beginPath();
      for (const r of aisles) {
        const p = r.pts, hw = r.width / 2;
        for (let i = 0; i < p.length - 2; i += 2) {
          const ax = p[i], az = p[i + 1], L = Math.hypot(p[i + 2] - ax, p[i + 3] - az);
          if (L < 4) continue;
          const tx = (p[i + 2] - ax) / L, tz = (p[i + 3] - az) / L;
          for (let d = 1.4; d < L - 1.2; d += 2.75) for (const sd of [-1, 1]) {
            const px = ax + tx * d, pz = az + tz * d;
            g.moveTo(px - tz * sd * (hw + 0.3), pz + tx * sd * (hw + 0.3)); g.lineTo(px - tz * sd * (hw + 5.6), pz + tx * sd * (hw + 5.6));
          }
        }
      }
      g.stroke(); g.restore();
    }
  }

  function pitchLines(g, a) {
    const R = minAreaRect(a.ring);
    if (!R || R.S < 8) return;
    const tag = a.tag || '';
    g.save(); g.translate(R.cx, R.cz); g.rotate(Math.atan2(R.uz, R.ux));
    g.strokeStyle = 'rgba(246,246,240,0.92)'; g.lineWidth = 0.32;
    const box = (x, z, w, h) => g.strokeRect(x - w / 2, z - h / 2, w, h);
    if (/american_football/.test(tag)) {
      const s = Math.min(R.L / 112, R.S / 51, 1.3), L = 109.7 * s, Wd = 48.8 * s, ez = 9.14 * s;
      g.fillStyle = '#356F32';
      g.fillRect(-L / 2, -Wd / 2, ez, Wd); g.fillRect(L / 2 - ez, -Wd / 2, ez, Wd);
      box(0, 0, L, Wd);
      g.beginPath();
      for (let k = 0; k <= 20; k++) { const x = -L / 2 + ez + k * 4.572 * s; g.moveTo(x, -Wd / 2); g.lineTo(x, Wd / 2); }
      g.stroke();
    } else if (/soccer|multi/.test(tag) || (a.kind === 'pitch' && !tag && R.L > 60)) {
      const s = Math.min(R.L / 108, R.S / 71, 1.2), L = 105 * s, Wd = 68 * s;
      box(0, 0, L, Wd);
      g.beginPath(); g.moveTo(0, -Wd / 2); g.lineTo(0, Wd / 2); g.stroke();
      g.beginPath(); g.arc(0, 0, 9.15 * s, 0, Math.PI * 2); g.stroke();
      for (const sg of [-1, 1]) { box(sg * (L / 2 - 8.25 * s), 0, 16.5 * s, 40.3 * s); box(sg * (L / 2 - 2.75 * s), 0, 5.5 * s, 18.3 * s); }
    } else if (/tennis/.test(tag) && R.L > 20 && R.L < 42 && R.S > 9 && R.S < 24) {
      const L = 23.77, Wd = 10.97;
      box(0, 0, L, Wd); box(0, 0, L, 8.23);
      g.beginPath(); g.moveTo(0, -Wd / 2); g.lineTo(0, Wd / 2);
      for (const sg of [-1, 1]) { g.moveTo(sg * 6.4, -4.115); g.lineTo(sg * 6.4, 4.115); }
      g.moveTo(-6.4, 0); g.lineTo(6.4, 0); g.stroke();
    } else if (/baseball|softball/.test(tag)) {
      // Home plate is the sharpest corner of the field; the infield is a clay fan with a grass diamond.
      const r = a.ring, n = r.length / 2;
      let best = -1, bc = 2;
      for (let i = 0; i < n; i++) {
        const p0 = (i + n - 1) % n, p1 = (i + 1) % n;
        const ax = r[p0 * 2] - r[i * 2], az = r[p0 * 2 + 1] - r[i * 2 + 1], bx = r[p1 * 2] - r[i * 2], bz = r[p1 * 2 + 1] - r[i * 2 + 1];
        const c = (ax * bx + az * bz) / ((Math.hypot(ax, az) * Math.hypot(bx, bz)) || 1);
        if (Math.abs(c) < 0.45 && Math.hypot(ax, az) > 15 && Math.hypot(bx, bz) > 15 && (best < 0 || Math.abs(c) < bc)) { best = i; bc = Math.abs(c); }
      }
      g.restore();
      if (best < 0) return;
      const hx = r[best * 2], hz = r[best * 2 + 1];
      let fx = R.cx - hx, fz = R.cz - hz; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
      const sc = /softball/.test(tag) ? 0.67 : 1;
      g.save(); g.translate(hx, hz); g.rotate(Math.atan2(fz, fx));
      g.fillStyle = '#A0583C';
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 29 * sc, -Math.PI / 4, Math.PI / 4); g.closePath(); g.fill();
      g.fillStyle = '#3F8F3A';
      const b = 27.43 * sc * 0.86;
      g.beginPath(); g.moveTo(2.5 * sc, 0); g.lineTo(2.5 * sc + b * 0.707, -b * 0.707); g.lineTo(2.5 * sc + b * 1.414, 0); g.lineTo(2.5 * sc + b * 0.707, b * 0.707); g.closePath(); g.fill();
      g.fillStyle = '#A0583C';
      g.beginPath(); g.arc(18.4 * sc, 0, 2.7 * sc, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(0, 0, 4 * sc, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(246,246,240,0.9)'; g.lineWidth = 0.3;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(100 * 0.707, -100 * 0.707); g.moveTo(0, 0); g.lineTo(100 * 0.707, 100 * 0.707); g.stroke();
    }
    g.restore();
  }

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  async function coverTexture(bounds, ppm, fine) {
    const [x0, z0, x1, z1] = bounds, w = Math.ceil((x1 - x0) * ppm), h = Math.ceil((z1 - z0) * ppm);
    const c = canvas(w, h), g = c.getContext('2d');
    g.setTransform(w / (x1 - x0), 0, 0, h / (z1 - z0), (-x0 * w) / (x1 - x0), (-z0 * h) / (z1 - z0));
    await paint(g, false, bounds, fine);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());
    if (REG && Math.max(w, h) <= ctx.renderer.capabilities.maxTextureSize) await upInStrips(tex, c, w, h);   // (bigger: three.js scales it down)
    else ctx.renderer.initTexture(tex);
    c.width = c.height = 1;  // uploaded; free the pixels
    return tex;
  }
  // A region's cover in one upload stalls a frame for 100 ms and more (an sRGB canvas this size is slow to copy): the same
  // bytes go up in row strips, a frame apart. The canvas is drawn first off the main thread, the storage made on its own.
  async function upInStrips(tex, c, w, h) {
    const r = ctx.renderer, gl = r.getContext(), st = r.state, N = 8;
    (await createImageBitmap(c, 0, 0, 1, 1)).close(); await rest();
    tex.source.dataReady = false; r.initTexture(tex); tex.source.dataReady = true;   // storage, filters and levels as three.js makes them
    const wt = r.properties.get(tex).__webglTexture;
    const strip = (y0, rows, wide) => {   // the unpack state three.js uploads this texture with
      st.bindTexture(gl.TEXTURE_2D, wt);
      st.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); st.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      st.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); st.pixelStorei(gl.UNPACK_ALIGNMENT, tex.unpackAlignment);
      st.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y0, wide, rows, gl.RGBA, gl.UNSIGNED_BYTE, c);
      st.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    };
    strip(0, 1, 1); await rest();   // (the first write also clears the storage)
    for (let i = 0, s = Math.ceil(h / N); i * s < h; i++) { strip(i * s, Math.min(s, h - i * s), w); await rest(); }
    st.bindTexture(gl.TEXTURE_2D, wt); gl.generateMipmap(gl.TEXTURE_2D);
  }
  async function classRaster(bounds, ppm) {
    const [x0, z0, x1, z1] = bounds, w = Math.ceil((x1 - x0) * ppm), h = Math.ceil((z1 - z0) * ppm);
    const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
    g.setTransform(w / (x1 - x0), 0, 0, h / (z1 - z0), (-x0 * w) / (x1 - x0), (-z0 * h) / (z1 - z0));
    await paint(g, true, bounds, false);
    if (REG) { g.getImageData(0, 0, 1, 1); if (due()) await rest(); }
    const px = g.getImageData(0, 0, w, h).data, data = new Uint8Array(w * h);
    const codes = Uint8Array.from({ length: 256 }, (_, R) => { const k = Math.round(R / 25); return Math.abs(R - k * 25) <= 5 && k < CLASSES.length ? k : 255; });
    let last = CLS.grass;
    for (let i = 0; i < w * h; i++) {          // antialiased edges blend codes: keep the last clean one
      // (a blend can land on a third code, parking + none = water, so a code counts only where a neighbour agrees)
      const R = px[i * 4], k = codes[R];
      if (k !== 255 && (R === px[(i - 1) * 4] || R === px[(i - w) * 4])) last = k;
      data[i] = last;
    }
    c.width = c.height = 1;
    return { x0, z0, sx: w / (x1 - x0), sz: h / (z1 - z0), w, h, data };
  }

  const fineB = [FX0, N0, FX1, FZ1], allB = [T.x0, T.z0, T.xMax, T.zMax];
  const wideB = REG ? fineB : [FX0, T.z0, MORE[1][2], T.zMax];   // all that has ribbons
  const texF = await coverTexture(fineB, ctx.lean > 1 ? 0.42 : lowMem ? 0.5 : 1, true);
  const texC = REG ? REG.ground.texC : await coverTexture(allB, ctx.lean > 1 ? 0.18 : 0.25, false);
  const clsF = await classRaster(fineB, 0.5), clsC = REG ? null : await classRaster(allB, 0.125);
  const tPaint = performance.now();
  await new Promise((r) => setTimeout(r, 0));   // let the boot bar repaint between the long phases

  // ---------------------------------------------------------------- terrain
  if (due()) await rest();
  const terrainMat = look.litMaterial({
    uniforms: {
      uCovF: { value: texF }, uCovC: { value: texC },
      uRF: { value: new THREE.Vector4(FX0, N0, 1 / (FX1 - FX0), 1 / (FZ1 - N0)) },
      uRC: { value: new THREE.Vector4(T.x0, T.z0, 1 / (T.xMax - T.x0), 1 / (T.zMax - T.z0)) },
      uWater: { value: look.linV('#4C7F95') }, uWaterTrees: { value: look.linV('#24402E') },
    },
    fragmentPars: TERRAIN_PARS,
    fragmentMain: TERRAIN_MAIN,
  });
  // A vertical strip under a list of edge points [x, y, z, ...]: hides cracks between resolutions.
  function skirtGeometry(pts, drop) {
    const n = pts.length / 3, pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), idx = [];
    for (let i = 0; i < n; i++) {
      pos.set([pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], pts[i * 3], pts[i * 3 + 1] - drop, pts[i * 3 + 2]], i * 6);
      nor.set([0, 1, 0, 0, 1, 0], i * 6);
      if (i < n - 1) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, c, b, d, a, c, b, c, d, b); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    return g;
  }
  const gridPt = (i, j) => [T.x0 + i * T.dx, T.H[j * T.nx + i], T.z0 + j * T.dx];
  const edge = (i0, j0, i1, j1, st) => { const o = []; const n = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0)) / st; for (let k = 0; k <= n; k++) o.push(...gridPt(i0 + Math.sign(i1 - i0) * k * st, j0 + Math.sign(j1 - j0) * k * st)); return o; };

  // Static meshes: once a geometry is on the GPU, drop its JS arrays (nothing reads them later; bounding spheres are
  // computed first, and a lost GL context reloads the page).
  const freeAfterUpload = (g, hook = function () { this.array = null; }) => { g.index.isIndex = true; for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(hook); };
  // Fine tiles: at most `size` cells a side (core about 500 m), split on multiples of 4 cells. Each is drawn at one of
  // three levels by its distance from the camera, 5, 10 or 20 m cells, built when first needed.
  const tiles = REG ? REG.ground.tiles : [], LEVELS = [1, 2, 4];
  function fineTiles(I0, J0, I1, J1, size, tag) {
    const NTX = Math.ceil((I1 - I0) / size), NTZ = Math.ceil((J1 - J0) / size), cut = (a, b, k, n) => a + Math.round((k * (b - a)) / n / 4) * 4;
    for (let a = 0; a < NTX; a++) for (let b = 0; b < NTZ; b++) {
      const i0 = cut(I0, I1, a, NTX), i1 = cut(I0, I1, a + 1, NTX), j0 = cut(J0, J1, b, NTZ), j1 = cut(J0, J1, b + 1, NTZ);
      const m = new THREE.Mesh(undefined, terrainMat);
      m.name = `ground:tile:${tag}${a},${b}`;
      group.add(m);
      if (tag === 'far') far[0].push(m);
      if (tag === 'e2:') far[1].push(m);
      tiles.push({ m, at: [i0, j0, i1, j1], box: [T.x0 + i0 * T.dx, T.z0 + j0 * T.dx, T.x0 + i1 * T.dx, T.z0 + j1 * T.dx], level: -1, geo: [] });
    }
  }
  function setLevels(x, z) {
    const [d1, d2] = ctx.isTouch || ctx.quality.detail < 0.7 ? [250, 700] : [500, 1200];
    for (const t of tiles) {
      const b = t.box, d = Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));
      // (a finer level already shown holds on 10% further out, so a walk along the border does not switch back and forth)
      const l = d > d2 * (t.level < 2 ? 1.1 : 1) ? 2 : d > d1 * (t.level < 1 ? 1.1 : 1) ? 1 : 0;
      if (l === t.level) continue;
      if (ctx.lean && t.level >= 0 && t.level < l) { t.geo[t.level].dispose(); t.geo[t.level] = null; }   // (a phone builds the finer ones again)
      t.level = l;
      if (!t.geo[l]) { const g = (t.geo[l] = T.gridGeometry(...t.at, LEVELS[l], 5)); g.computeBoundingSphere(); freeAfterUpload(g); }
      t.m.geometry = t.geo[l];
    }
  }
  // West Midtown (x < -1172) in 1 km tiles, the rest in 500 m ones (split on the 100-cell tiling): fewer draw calls when
  // the far west is in view
  const JS = REG ? J0 : Math.round((RECT[1] - T.z0) / T.dx), iR = [RECT[0], RECT[2]].map((x) => Math.round((x - T.x0) / T.dx));
  const IW = Math.min(I1, Math.max(I0, I0 + Math.ceil((Math.round((-1172 - T.x0) / T.dx) - I0) / 100) * 100));
  if (REG) fineTiles(I0, J0, I1, J1, 200, `${REG.key}:`);
  else {
    if (IW > I0) fineTiles(I0, J0, IW, JS, 200, 'w');
    fineTiles(IW, J0, I1, JS, 100, '');
    fineTiles(I0, JS, iR[0], J1, 200, 's0:'); fineTiles(iR[1], JS, I1, J1, 200, 's1:');   // beside RECT, and inside it:
    fineTiles(iR[0], JS, iR[1], J1, 200, 'far');
    EAST.forEach(([i0, j0, i1, j1], k) => fineTiles(i0, j0, i1, j1, k === 2 ? 240 : 200, k === 3 ? 'far' : `e${k}:`));
  }
  for (const t of REG ? tiles.filter((t) => t.level < 0) : []) { const l = t.geo[2] = T.gridGeometry(...t.at, 4, 5); l.computeBoundingSphere(); freeAfterUpload(l); t.m.geometry = l; t.level = 2; if (due()) await rest(); }
  if (!REG) setLevels(ctx.avatar.pos.x, ctx.avatar.pos.z);
  // Before each render, when the camera's place is final (interiors.js puts its own hook here while inside and then
  // gives this one back).
  let lx = 1e9, lz = 1e9;
  if (!REG) ctx.scene.onBeforeRender = () => {
    const c = ctx.camera.position;
    if (Math.hypot(c.x - lx, c.z - lz) > 10) setLevels((lx = c.x), (lz = c.z));
  };
  ctx.on('quality', () => { lx = 1e9; });

  // Outer: one 20 m grid over the whole map with the fine regions cut out, their skirts, and a far ring to ~9 km.
  // What lies inside a region is a mesh of its own, which goes with that region's far picture (a draw range would not do: cells.js sets its own).
  if (!REG) {
    const go = T.gridGeometry(0, 0, T.nx - 1, T.nz - 1, 4);
    const cols = (T.nx - 1) / 4, rows = (T.nz - 1) / 4, src = go.index.array, keep = new Uint32Array(src.length);
    const cut = [[I0, J0, I1, J1], ...EAST], holes = [...cut, ...SEAMS];
    let q = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (holes.some(([a0, b0, a1, b1]) => c * 4 >= a0 && c * 4 + 4 <= a1 && r * 4 >= b0 && r * 4 + 4 <= b1)) continue;
      const k = (r * cols + c) * 6;
      for (let e = 0; e < 6; e++) keep[q++] = src[k + e];
    }
    go.setIndex(new THREE.BufferAttribute(keep.slice(0, q), 1));
    const parts = [go];
    for (const S of SEAMS) {
      const g = T.gridGeometry(...S.slice(0, 4)), y = g.attributes.position, w = S[2] - S[0] + 1;
      for (let k = 0; k < y.count; k++) y.setY(k, seamH(S, S[0] + (k % w), S[1] + Math.floor(k / w)));
      parts.push(g);
    }
    for (const [i0, j0, i1, j1] of cut) {
      for (const [a0, b0, a1, b1] of [[i0, j0, i1, j0], [i0, j1, i1, j1], [i0, j0, i0, j1], [i1, j0, i1, j1]]) parts.push(skirtGeometry(edge(a0, b0, a1, b1, 4), 4));
    }
    for (const [a0, b0, a1, b1] of [[iR[0], J1, iR[0], T.nz - 1], [iR[1], J1, iR[1], T.nz - 1], [iR[0], T.nz - 1, iR[1], T.nz - 1]]) parts.push(skirtGeometry(edge(a0, b0, a1, b1, 4), 4));
    {
      const [x0, z0, x1, z1] = RECTS[1], i0 = Math.round((x0 - T.x0) / T.dx), j0 = Math.round((z0 - T.z0) / T.dx), i1 = Math.round((x1 - T.x0) / T.dx), j1 = Math.round((z1 - T.z0) / T.dx);
      for (const [a0, b0, a1, b1] of [[i0, j0, i1, j0], [i0, j0, i0, j1], [i1, j0, i1, j1], [i0, j1, i1, j1]]) parts.push(skirtGeometry(edge(a0, b0, a1, b1, a0 === i0 && b0 === j0 ? 1 : 4), 4));
    }
    // Far ring: the map's edge at 20 m spacing, pushed outward and down so it slips under the horizon.
    const loop = [];
    for (let i = 0; i < T.nx - 1; i += 4) loop.push([i, 0]);
    for (let j = 0; j < T.nz - 1; j += 4) loop.push([T.nx - 1, j]);
    for (let i = T.nx - 1; i > 0; i -= 4) loop.push([i, T.nz - 1]);
    for (let j = T.nz - 1; j > 0; j -= 4) loop.push([0, j]);
    let hm = 0;
    for (const [i, j] of loop) hm += T.H[j * T.nx + i];
    hm /= loop.length;
    const D = [0, 300, 1000, 2500, 6500], n = loop.length, rp = new Float32Array(n * D.length * 3), rn = new Float32Array(n * D.length * 3), ri = [];
    const mx = (T.x0 + T.xMax) / 2, mz = (T.z0 + T.zMax) / 2;
    loop.forEach(([i, j], k) => {
      const [x, y, z] = gridPt(i, j), l = Math.hypot(x - mx, z - mz), ux = (x - mx) / l, uz = (z - mz) / l;
      const hs = [y, y + (hm - y) * 0.6, hm, hm - 12, hm - 80];
      D.forEach((d, r) => { rp.set([x + ux * d, hs[r], z + uz * d], (r * n + k) * 3); rn.set([0, 1, 0], (r * n + k) * 3); });
    });
    for (let r = 0; r < D.length - 1; r++) for (let k = 0; k < n; k++) {
      const a = r * n + k, b = r * n + ((k + 1) % n), c = a + n, d = b + n;
      ri.push(a, c, b, b, c, d, a, b, c, b, d, c);
    }
    const ring = new THREE.BufferGeometry();
    ring.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    ring.setAttribute('normal', new THREE.BufferAttribute(rn, 3));
    ring.setIndex(new THREE.BufferAttribute(new Uint32Array(ri), 1));
    parts.push(ring);
    const geo = ctx.utils.mergeGeometries(parts);
    const ix = geo.index.array, P = geo.attributes.position.array, split = [[], ...RECTS.map(() => [])];   // the rest, then each region's
    const within = (x, z, m) => 1 + RECTS.findIndex((R) => x > R[0] + m && x < R[2] - m && z > R[1] + m && z < R[3] - m);
    for (let i = 0; i < ix.length; i += 3) {
      const x = (P[ix[i] * 3] + P[ix[i + 1] * 3] + P[ix[i + 2] * 3]) / 3, z = (P[ix[i] * 3 + 2] + P[ix[i + 1] * 3 + 2] + P[ix[i + 2] * 3 + 2]) / 3;
      // A skirt's top is the 20 m chord: between two 5 m grids it would stand over the ground, right across the streets. So none
      // there, and where the other side is a region only with its far picture (showFar): the region brings 5 m ground.
      const v = [ix[i], ix[i + 1], ix[i + 2]], sx = P[ix[i] * 3] === P[ix[i + 1] * 3] && P[ix[i] * 3] === P[ix[i + 2] * 3], sz = P[ix[i] * 3 + 2] === P[ix[i + 1] * 3 + 2] && P[ix[i] * 3 + 2] === P[ix[i + 2] * 3 + 2];
      if (sx || sz) {
        const a = [x - sx, z - sz], b = [x + sx, z + sz], fine = [a, b].filter((q) => inFiveM(...q));
        if (fine.length === 2 || (seamAt(...a) || seamAt(...b)) && Math.max(...[0, 2].map((k) => Math.max(...v.map((q) => P[q * 3 + k])) - Math.min(...v.map((q) => P[q * 3 + k])))) > 6) continue;   // (beside a seam its own skirt, with a point every 5 m)
        const n = fine.length && within(...(fine[0] === a ? b : a), 0);
        if (n) { split[n].push(ix[i], ix[i + 1], ix[i + 2]); continue; }
      }
      split[within(x, z, 0.5)].push(ix[i], ix[i + 1], ix[i + 2]);
    }
    for (const [k, idx] of split.entries()) {   // (they share the vertices)
      const g = new THREE.BufferGeometry(), m = new THREE.Mesh(g, terrainMat);
      for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
      g.computeBoundingSphere();
      freeAfterUpload(g);
      m.name = 'ground:outer';
      m.frustumCulled = false;
      if (k) far[k - 1].push(m);
      group.add(m);
    }
  }
  const tTerrain = performance.now();
  await new Promise((r) => setTimeout(r, 0));   // let the boot bar repaint between the long phases

  // ---------------------------------------------------------------- roads and paths
  const roadMat = look.litMaterial({
    vertexColors: true,
    vertexPars: ROAD_VERT_PARS,
    vertexMain: ROAD_VERT_MAIN + 'vColor = aTint.rgb * aTint.rgb;',
    vertexWorld: ROAD_VERT_WORLD,
    fragmentPars: ROAD_PARS,
    fragmentMain: ROAD_MAIN,
    uniforms: { uYellow: { value: look.linV('#E2B227') }, uWhite: { value: look.linV('#EDEDE6') }, uCurb: { value: look.linV('#BDB7AA') }, uMortar: { value: look.linV('#B9A894') }, uBrick: { value: look.linV('#9C5B45') }, uGranite: { value: look.linV('#C6C8C4') },
      uMotor: { value: new THREE.Vector3(MOTORWAY.pad, MOTORWAY.inner, MOTORWAY.outer) } },
  });
  const RB = ctx.lean ? (REG ? 4 : 7) : REG ? 3 : 4, bw = (FX1 - FX0) / RB, bh = (FZ1 - FZ0) / RB;
  const blockOf = (x, z) => (REG ? z < RECT[1] - 3 || x > RECT[2] || (WEST && x < RECT[0] - 1.5) : inRect(x, z)) ? (REG ? -1 : -1 - regionOf(x, z)) : MORE.find((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3])?.[4] ?? Math.min(RB - 1, Math.max(0, Math.floor((x - FX0) / bw))) + RB * Math.min(RB - 1, Math.max(0, Math.floor((z - FZ0) / bh)));
  const batches = new Map();
  const batch = (k) => { let b = batches.get(k); if (!b) batches.set(k, (b = { pos: [], col: [], road: [], misc: [], idx: [], n: 0 })); return b; };
  const colCache = new Map();
  const linCol = (hex) => { let c = colCache.get(hex); if (!c) colCache.set(hex, (c = look.lin(hex))); return c; };
  const vert = (b, x, y, z, u, v, hw, code, jf, layer, col) => {
    b.pos.push(x, y, z); b.col.push(col.r, col.g, col.b); b.road.push(u, v, hw, code); b.misc.push(jf, layer);
    return b.n++;
  };

  // Blocks -1, -2: the first run's streets inside region 0, 1. A region's -1: its rows across the seam, which nobody draws.
  // Junctions: nodes where three or more way-ends meet. Markings fade and curbs drop (curb cuts) around them.
  const nodes = new Map();
  for (const r of drawn) {
    if (due()) await rest();
    if (!styles.get(r)) continue;
    const p = r.pts, n = p.length / 2, hw = styles.get(r).hw;
    for (let i = 0; i < n; i++) {
      const k = nodeKey(p[i * 2], p[i * 2 + 1]);
      let e = nodes.get(k);
      if (!e) nodes.set(k, (e = { deg: 0, w1: 0, w2: 0 }));
      e.deg += i === 0 || i === n - 1 ? 1 : 2;
      // the directions the ways leave the node in (unit vector, way): trimStart below tells a T from a bend
      for (const j of [i - 1, i + 1]) if (j >= 0 && j < n) {
        const dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(dx, dz);
        if (L > 0.05) (e.dir ??= []).push([dx / L, dz / L, r]);
      }
      if (hw > e.w1) { e.w2 = e.w1; e.w1 = hw; } else if (hw > e.w2) e.w2 = hw;
    }
  }

  // Paths that cross a road without sharing a node (crosswalks mapped curb to curb) also get curb cuts.
  // paths: their segments, each in every 20 m cell its ribbon touches.
  if (due()) await rest();
  const PC = 20, paths = [new Map(), new Map()];   // by storey
  for (const r of drawn) {
    if (due()) await rest();
    const st = styles.get(r);
    if (!st || st.vehicle || fbSrc.has(r.id)) continue;   // a footbridge passes over the curb
    for (let i = 0; i < r.pts.length - 2; i += 2) {
      const ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3], e = st.hw + 0.2;
      const q = [ax, az, bx, bz, st.hw, r, i === 0, i + 4 >= r.pts.length, st];   // (6, 7: a way's own ends)
      for (let cx = Math.floor((Math.min(ax, bx) - e) / PC); cx <= Math.floor((Math.max(ax, bx) + e) / PC); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - e) / PC); cz <= Math.floor((Math.max(az, bz) + e) / PC); cz++) {
          const k = cellKey(cx, cz);
          byStorey(paths, r, (ax + bx) / 2, (az + bz) / 2, k, q);
        }
    }
  }
  function pathCuts(p, out, zebra) {   // [arc length, radius] where a path (zebra: a painted crossing) crosses polyline p
    let s = 0;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az), seen = new Set();
      for (let cx = Math.floor(Math.min(ax, bx) / PC); cx <= Math.floor(Math.max(ax, bx) / PC); cx++)
        for (let cz = Math.floor(Math.min(az, bz) / PC); cz <= Math.floor(Math.max(az, bz) / PC); cz++)
          for (const q of paths[storey].get(cellKey(cx, cz)) || []) {
            if (seen.has(q) || (zebra && (q[8].T !== T_ZEBRA || q[8].hide))) continue;
            seen.add(q);
            const rx = bx - ax, rz = bz - az, sx = q[2] - q[0], sz = q[3] - q[1], den = rx * sz - rz * sx;
            if (Math.abs(den) < 1e-9) continue;
            const t = ((q[0] - ax) * sz - (q[1] - az) * sx) / den, u = ((q[0] - ax) * rz - (q[1] - az) * rx) / den;
            if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push([s + t * L, q[4] + 1.0]);
          }
      s += L;
    }
  }

  // Where a walk crosses a lower-layer walk without a shared node (brick over concrete, w241193245 over w44116562 by
  // the Coliseum steps), the two drapes are sampled apart and the lower one pokes through in a jagged notch. Returns
  // [arc length, reach, x, z, other id] along p for each such crossing: rows within reach of it are lifted CROSS_LIFT.
  function overCrossings(r, p, layer) {
    const out = [];
    let s = 0;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az), seen = new Set();
      for (let cx = Math.floor(Math.min(ax, bx) / PC); cx <= Math.floor(Math.max(ax, bx) / PC); cx++)
        for (let cz = Math.floor(Math.min(az, bz) / PC); cz <= Math.floor(Math.max(az, bz) / PC); cz++)
          for (const q of paths[storey].get(cellKey(cx, cz)) || []) {
            if (seen.has(q) || q[5] === r) continue;
            seen.add(q);
            if (q[5].footway === 'crossing' || q[8].layer >= layer) continue;
            const rx = bx - ax, rz = bz - az, sx = q[2] - q[0], sz = q[3] - q[1], den = rx * sz - rz * sx;
            if (Math.abs(den) < 1e-9) continue;
            const t = ((q[0] - ax) * sz - (q[1] - az) * sx) / den, u = ((q[0] - ax) * rz - (q[1] - az) * rx) / den;
            if (!(t >= 0 && t <= 1 && u >= 0 && u <= 1)) continue;
            const atR = t * L < 0.05 || (1 - t) * L < 0.05, atQ = Math.min(u, 1 - u) * Math.hypot(sx, sz) < 0.05;
            if (atR && atQ) continue;   // a shared node: both ribbons are sampled there
            // Tech Square's landmarks pave their plazas a few centimetres over the walks there; a lifted walk pokes through.
            if (inRing(ax + rx * t, az + rz * t, URBAN[1][0])) continue;
            out.push([s + t * L, q[4] + 3.2, ax + rx * t, az + rz * t, q[5].id]);   // reach: the other's half width plus a row step
          }
      s += L;
    }
    return out;
  }

  // Sample a polyline every <= 3 m. Each sample: x, z, arc length, tangent, miter scale.
  function resample(p, step = 3) {
    const out = [], n = p.length / 2;
    let s = 0;
    for (let i = 0; i < n - 1; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[i * 2 + 2], bz = p[i * 2 + 3], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, k = Math.max(1, Math.ceil(L / step));
      for (let j = 0; j < k; j++) out.push({ x: ax + ((bx - ax) * j) / k, z: az + ((bz - az) * j) / k, s: s + (L * j) / k, tx, tz, m: 1, corner: j === 0, node: j === 0 ? i : -1 });
      s += L;
    }
    if (!out.length) return out;
    const l = out[out.length - 1];
    out.push({ x: p[n * 2 - 2], z: p[n * 2 - 1], s, tx: l.tx, tz: l.tz, m: 1, corner: false, node: n - 1 });
    for (let q = 1; q < out.length - 1; q++) {
      const o = out[q];
      if (!o.corner) continue;
      const pr = out[q - 1];
      let ax = pr.tx + o.tx, az = pr.tz + o.tz;
      const al = Math.hypot(ax, az);
      if (al < 1e-3) continue;
      ax /= al; az /= al;
      o.m = 1 / Math.max(0.5, ax * o.tx + az * o.tz);
      o.tx = ax; o.tz = az;
    }
    return out;
  }

  // Main-line motorways that run into each other at a split or a merge (I-75 and I-85 north of 17th St): the wider
  // carriageway is drawn over the narrower one (a higher layer), and the narrower one's rows that still overlap it
  // stop at its edge, so the gore opens cleanly instead of two sets of lane lines fighting. Only rows that run alongside the other way count (not ways that simply
  // continue one another end to end).
  const alongside = (x, z, tx, tz, p) => {   // distance to p's centreline where it runs the same way past (x, z)
    let best = Infinity;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L2 = dx * dx + dz * dz || 1;
      if ((dx * tx + dz * tz) / Math.sqrt(L2) < 0.9) continue;
      const t = ((x - p[i]) * dx + (z - p[i + 1]) * dz) / L2;
      if (t > 0 && t < 1) best = Math.min(best, Math.hypot(p[i] + dx * t - x, p[i + 1] + dz * t - z));
    }
    return best;
  };
  if (due()) await rest();
  const opposed = (p, q) => { const n = p.length, m = q.length; return (p[n - 2] - p[0]) * (q[m - 2] - q[0]) + (p[n - 1] - p[1]) * (q[m - 1] - q[1]) < 0; };
  const mwUnder = new Map();   // narrower motorway -> [wider ones it runs alongside]
  {
    const mws = drawn.filter((r) => r.kind === 'motorway' && !r.bridge && styles.get(r) && roadIn(r)).map((r) => ({ r, hw: styles.get(r).hw, bb: bbox(r.pts) }));
    for (const a of mws) for (const b of mws) {
      if (a === b || b.hw < a.hw || (b.hw === a.hw && b.r.id < a.r.id)) continue;   // b is the wider (ties: by id)
      if (hasLane(a.r.id) && hasLane(b.r.id) && opposed(a.r.pts, b.r.pts)) continue;   // each at its own height, with the median wall between
      const e = a.hw + b.hw;
      if (a.bb[0] > b.bb[2] + e || a.bb[2] < b.bb[0] - e || a.bb[1] > b.bb[3] + e || a.bb[3] < b.bb[1] - e) continue;
      if (!resample(a.r.pts, 5).some((o) => alongside(o.x, o.z, o.tx, o.tz, b.r.pts) < e)) continue;
      if (!mwUnder.has(a.r)) mwUnder.set(a.r, []);
      mwUnder.get(a.r).push(b);
      styles.get(b.r).layer = 2.78;   // over the plain motorway layer (2.7), still under crossings (3.2)
    }
  }

  // Streets on the Connector's rims (Williams St along the east side): the 5 m grid under them falls away into the
  // trench at one edge, so a draped ribbon tilts across and its centre line wobbles. A vehicle street in the trench
  // box that runs beside a main-line motorway (half its length within 14 m of the motorway's edge) and tilts across
  // (a third of it more than 0.8 m kerb to kerb) is laid level across its width instead: each row at its smoothed
  // centreline height, rising only where the ground is higher still, fading back to draped over 9 m at its ends so it
  // meets its junctions. Real streets are level across; on a plain hillside nothing qualifies, so they still drape.
  // On the east side the same for the lanes beside a street that goes down into a tunnel (Boulevard at Decatur St).
  if (due()) await rest();
  const levelSt = new Set(), mouths = new Set(WEST ? W.roads.filter((r) => r.tunnel && RANK[r.kind] > 1).flatMap((r) => [0, r.pts.length - 2].map((i) => nodeKey(r.pts[i], r.pts[i + 1]))) : []);   // mouths: the nodes where the east side's streets go on into a tunnel
  {
    const sinks = (r) => !r.tunnel && RANK[r.kind] > 2 && [0, r.pts.length - 2].some((i) => mouths.has(nodeKey(r.pts[i], r.pts[i + 1])));
    const mws = drawn.filter((r) => (WEST ? sinks(r) : r.kind === 'motorway' || (NEVER_LIFT.has(r.kind) && nearArea(r.pts[0], r.pts[1]))) && styles.get(r)).map((m) => ({ m, hw: styles.get(m).hw, bb: bbox(m.pts) }));   // (round the Piedmont Ave deck, in the trench too, the ramps climb beside the streets)
    for (const r of drawn) {
      const st = styles.get(r);
      if (!st || !st.vehicle || NEVER_LIFT.has(r.kind) || r.bridge || r.tunnel || !roadIn(r) || (WEST && sinks(r))) continue;
      const bb = bbox(r.pts), hw = st.hw;
      if (!WEST) if ((bb[2] < TRENCH.x0 || bb[0] > TRENCH.x1 || bb[3] < TRENCH.z0 || bb[1] > TRENCH.z1) && !nearArea(r.pts[0], r.pts[1])) continue;
      const near = mws.filter((q) => !(q.bb[0] > bb[2] + 40 || q.bb[2] < bb[0] - 40 || q.bb[1] > bb[3] + 40 || q.bb[3] < bb[1] - 40));
      if (!near.length) continue;
      const S = resample(r.pts, 3);
      let along = 0, tilt = 0;
      for (const o of S) {
        const hs = [-1, -0.5, 0, 0.5, 1].map((f) => H(o.x - o.tz * hw * f, o.z + o.tx * hw * f));
        if (Math.max(...hs) - Math.min(...hs) > 0.8) tilt++;
        if (near.some((q) => Math.min(alongside(o.x, o.z, o.tx, o.tz, q.m.pts), alongside(o.x, o.z, -o.tx, -o.tz, q.m.pts)) < q.hw + hw + 14)) along++;
      }
      if (along >= S.length * 0.5 && tilt >= S.length * 0.3) levelSt.add(r);
    }
  }
  const levelSegs = [];   // [ax, az, bx, bz, ya, yb, hw]: level street lanes, for surfaceAt (ya, yb: the heights at the left edge, centre and right edge)

  // Walk ends stop at the edge of the walk or street they run into. A branch walk drawn on to its junction node lies
  // over the through walk's ribbon a few millimetres off (each drapes on its own rows), so the two showed in ragged
  // patches of each (brick bands broken up on the concrete); a walk mapped onto a carriageway did the same over the
  // asphalt. Only a branch end is cut (the node has a straight-through pair of other ways and none carrying straight on
  // from this one) or a free end; bends, Y forks and continuations are left alone. At most 20 m and never past a junction
  // further along the way; a way still covered there is left whole, and a way lying wholly inside others is dropped.
  const cutStart = (p, d) => {   // polyline p less its first d metres (null if it is shorter)
    for (let i = 0; i + 3 < p.length; i += 2) {
      const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
      if (d < L) { const f = d / L; return [p[i] + (p[i + 2] - p[i]) * f, p[i + 1] + (p[i + 3] - p[i + 1]) * f, ...p.slice(i + 2)]; }
      d -= L;
    }
    return null;
  };
  // Two crosswalks that meet at a corner: the one with the lower id stops at the other's edge, or their bars pile up into
  // a white wedge. Pieces of one crossing that run on into each other are left alone.
  const onLadder = (r, o) => {
    for (const u of [-XW, 0, XW]) {
      const x = o.x - o.tz * u, z = o.z + o.tx * u;
      for (const q of paths[storey].get(cellAt(x, z, PC)) || []) {
        if (q[8].T !== T_ZEBRA || q[8].hide || q[5].id <= r.id) continue;
        const dx = q[2] - q[0], dz = q[3] - q[1], L = Math.hypot(dx, dz) || 1, t = ((x - q[0]) * dx + (z - q[1]) * dz) / L / L, e = (x - q[0]) * dz - (z - q[1]) * dx;
        if (t > 0 && t < 1 && Math.abs(e) / L < XW + 0.1 && !(Math.abs(dx * o.tx + dz * o.tz) / L > 0.7 && [0, r.pts.length - 2].some((i) => Math.min(Math.hypot(r.pts[i] - q[0], r.pts[i + 1] - q[1]), Math.hypot(r.pts[i] - q[2], r.pts[i + 1] - q[3])) < 0.5)) && (nearVeh(q[0] + dx * t, q[1] + dz * t)?.d ?? 1) < -0.3) return true;
      }
    }
    return false;
  };
  const withPoint = (p, d) => {   // polyline p with a point d metres along it
    for (let i = 0; i + 3 < p.length; i += 2) {
      const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
      if (d > 0.1 && d < L - 0.1) return [...p.slice(0, i + 2), p[i] + ((p[i + 2] - p[i]) * d) / L, p[i + 1] + ((p[i + 3] - p[i + 1]) * d) / L, ...p.slice(i + 2)];
      d -= L;
    }
    return p;
  };
  const inOther = (r, x, z, ends, rk) => {   // (x, z) on a carriageway, or on another (non-crossing) walk's ribbon
    if ((nearVeh(x, z)?.d ?? 1) < 0) return true;
    for (const q of paths[storey].get(cellAt(x, z, PC)) || []) {
      const dx = q[2] - q[0], dz = q[3] - q[1], t0 = ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1), t = Math.max(0, Math.min(1, t0));
      if (Math.hypot(q[0] + dx * t - x, q[1] + dz * t - z) >= q[4] || q[5] === r || ends.has(q[5]) || q[8].T === T_ZEBRA) continue;
      // a way that carries on from r's far end ends square there (no round cap), so a point past that end is not on it
      if (!(t0 < 0 && q[6] && rk.has(nodeKey(q[0], q[1]))) && !(t0 > 1 && q[7] && rk.has(nodeKey(q[2], q[3])))) return true;
    }
    return false;
  };
  const trimStart = (r, p) => {   // metres to cut off the start of r's polyline p
    const o = (nodes.get(nodeKey(p[0], p[1]))?.dir || []).filter((q) => q[2] !== r), l = Math.hypot(p[2] - p[0], p[3] - p[1]) || 1;
    if (o.some((q) => (q[0] * (p[2] - p[0]) + q[1] * (p[3] - p[1])) / l < -0.9)) return 0;   // another way carries straight on
    if (o.length && !o.some((a) => o.some((b) => a[0] * b[0] + a[1] * b[1] < -0.9))) return 0;   // a bend or a Y
    // a way that ends here with nothing carrying straight on from it is trimmed too, so it is no cover here
    const ends = new Set(o.filter((a) => o.filter((q) => q[2] === a[2]).length === 1 && !o.some((b) => a[0] * b[0] + a[1] * b[1] < -0.9)).map((a) => a[2]));
    let stop = 20;   // at most 20 m, and never past a junction further along this way (a way branching there would be left hanging)
    for (let i = 2, d = 0; i < p.length - 2; i += 2) { d += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (d >= 20) break; if ((nodes.get(nodeKey(p[i], p[i + 1]))?.deg ?? 0) >= 3) { stop = d; break; } }
    const head = [p[0], p[1]];   // up to the stop and a metre past it (resampling a whole long walk every 0.25 m is slow)
    for (let i = 0, d = stop + 1.5; i + 3 < p.length && d > 0; i += 2) {
      const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), f = Math.min(1, d / (L || 1));
      head.push(p[i] + (p[i + 2] - p[i]) * f, p[i + 1] + (p[i + 3] - p[i + 1]) * f);
      d -= L;
    }
    const rk = new Set([nodeKey(p[p.length - 2], p[p.length - 1])]);   // r's far end
    // the first sample a metre clear of the others: a kerb strip or verge under a metre wide does not stop the cut
    const Q = resample(head, 0.25), memo = [], inQ = (i) => (memo[i] ??= i < Q.length && inOther(r, Q[i].x, Q[i].z, ends, rk));
    const k = Q.findIndex((q, i) => q.s > stop || !(inQ(i) || inQ(i + 1) || inQ(i + 2) || inQ(i + 3) || inQ(i + 4)));
    if (k < 0) return Infinity;
    if (Q[k].s > stop) return stop < 20 ? stop : 0;   // still under another 20 m in: leave it whole (a square end there breaks the other's pattern)
    if (k === 0) return 0;
    let a = 0, b = 1;   // to within 2 cm of the other's edge, so no strip of ground shows between them
    const A = Q[k - 1], B = Q[k];
    for (let i = 0; i < 4; i++) { const f = (a + b) / 2; if (inOther(r, A.x + (B.x - A.x) * f, A.z + (B.z - A.z) * f, ends, rk)) a = f; else b = f; }
    return A.s + (B.s - A.s) * a;
  };
  // Where traffic stops before a junction of streets (drives do not count): every approach of a curbed street to one with
  // traffic signals (one of signals.js's sites or an OSM node within 25 m), a mapped stop sign (those on drives too: such
  // an approach is a drive's), or a bigger street (inferred: a minor approach stops). The line is 1.2 m before the crosswalk, or 2.5 m back from the cross
  // street's kerb line where none is mapped, never on another street, and one to a junction however many nodes OSM gives it.
  // ctx.ground.approaches = [{ id (way), node (junction key), nx, nz (junction), x, z (on the centreline at the line),
  //   tx, tz (travel), hw (kerb), l, r (travel lanes left and right of the centreline), lanes (their
  //   centres, from the left), lw (lane width), signal, stop (0 none, 1 stop sign, 2 all-way stop), fork (a signal's
  //   line where no other street comes in), d (metres from the
  //   node), legs (its ways, from the node out), dk (the deck it is on), rx, rz, sk (the bar: direction to the right, and
  //   its stretch across a skew), bikes (a bike box's gap in the bar) }]
  if (due()) await rest();
  let approaches = [];
  if (due()) await rest();
  const solid = new Map(), inflow = new Map(), box = new Map();
  const arcOf = (p, i) => lenOf(p.slice(0, i * 2 + 2));
  // Half-width factor s metres along a way of length L: the wider of two streets joined end to end narrows over up to 30 m.
  const widen = (w, hw, s, L) => { const T = Math.min(L / 2, Math.max(30, 20 * (w - hw))); return s < T ? 1 + ((w - hw) / hw) * (1 - s / T) : 1; };
  let byId = null;   // taper()'s index of drawn
  const taperAt = (r, L, s) => { const st = styles.get(r); if (st.w0 > st.hw && s < L / 2) return widen(st.w0, st.hw, s, L); if (st.w1 > st.hw && s >= L / 2) return widen(st.w1, st.hw, L - s, L); return halfAt(ways.get(r), s) / st.hw; };
  // One leg's lanes in its direction of travel: l, r the travel lanes' edges right of the centreline, c the lane centres
  // from the left, codes their turn codes (the centre turn lane comes first where it has one).
  function layout({ r, st, ds }) {
    const { e0, uc, lw: w } = centre(st), n = Math.max(st.lanes || 1, 1), fwd = ds < 0;
    const cyc = CY_W[st.cyc], kerb = st.hw - 0.3 - ((fwd ? st.cyc > 1 : st.cyc === 1) ? cyc : 0);
    const twl = !r.oneway && !st.lb && n > 2 && n % 2, off = twl ? w / 2 : 0;
    const m = r.oneway ? n : fwd ? (st.lb ? n - st.lb : n >> 1) : st.lb || n >> 1, left = r.oneway ? e0 : (fwd ? uc : -uc) + off;
    const codes = ((fwd ? r.turnF : r.turnB) || '').split('|'), c = Array.from({ length: m }, (_, j) => left + w * (j + 0.5));
    if (twl && codes.length === m + 1) c.unshift(left - off);   // the centre turn lane
    return { l: r.oneway ? -st.hw + 0.3 + (st.cyc === 1 ? cyc : 0) + (r.medL || 0) : (fwd ? uc : -uc) + 0.15, r: kerb, c, codes: codes.length === c.length ? codes : [], w };
  }
  {
    const vnodes = new Map();
    for (const r of drawn) {
      if (due()) await rest();
      const st = styles.get(r);
      if (!st || !st.vehicle) continue;
      for (let i = 0, n = r.pts.length / 2; i < n; i++) {
        const k = nodeKey(r.pts[i * 2], r.pts[i * 2 + 1]);
        let e = vnodes.get(k);
        if (!e) vnodes.set(k, (e = []));
        e.push({ r, st, i, legs: i > 0 && i < n - 1 ? 2 : 1 });
      }
    }
    for (const [k, e] of vnodes) inflow.set(k, e.reduce((t, q) => t + (q.st.rank > 1 ? (q.r.oneway ? (q.i > 0 ? 1 : 0) : q.legs) : 0), 0));
    // Streets of different surface meet: the junction box takes the surface most legs have (the bigger street's on a tie),
    // drives run in under it. box: way -> [[arc length, reach, 1 it runs under the others here, half the box along it that
    // takes their surface]]: that half only where the crossing street is in two pieces that leave it ragged.
    for (const [, e] of vnodes) {
      if (due()) await rest();
      const st = e.filter((q) => q.st.T === T_ASPHALT), n = [0, 0];
      for (const q of st) if (q.st.rank > 1) n[q.st.conc ? 1 : 0] += q.legs;
      if (!n[1] || st.reduce((t, q) => t + q.legs, 0) < 3 || st.every((q) => q.st.conc)) continue;
      const top = Math.max(...st.map((q) => q.st.rank)), W2 = Math.max(...st.map((q) => q.st.hw));
      const under = (q) => q.st.rank === 1 || (n[0] === n[1] ? q.st.rank < top : q.st.conc === n[1] < n[0]), dir = (q) => nodes.get(nodeKey(q.r.pts[q.i * 2], q.r.pts[q.i * 2 + 1])).dir.find((d) => d[2] === q.r) || [0, 0];
      for (const q of st) {
        const d = dir(q), x = under(q) && q.st.rank > 1 && n[0] !== n[1] ? st.filter((o) => !under(o) && o.legs === 1 && Math.abs(dir(o)[0] * d[0] + dir(o)[1] * d[1]) < 0.7) : [];
        if (!box.has(q.r)) box.set(q.r, []);
        box.get(q.r).push([arcOf(q.r.pts, q.i), W2 + 8, under(q), x.length > 1 ? Math.max(...x.map((o) => o.st.hw)) + 0.3 : 0]);
      }
    }
    // Mapped stop signs, each taken to the junction ahead of it on its way, up to 30 m on: 'way|node|direction', and the
    // junctions where all ways stop.
    const signed = new Set(), allWay = new Set(), junction = (e, drive) => e && e.reduce((t, q) => t + (drive || q.st.rank > 1 ? q.legs : 0), 0) >= 3 && e.some((q) => q.st.rank > 1);
    for (const q of W.stops || []) {
      if (due()) await rest();
      let r = drawn.find((o) => o.id === q.way && styles.get(o)?.vehicle), at = null, all = q.all;
      if (r && inFine(q.x, q.z, 30)) {
        const drive = styles.get(r).rank === 1;
        let p = r.pts, bd = Infinity, j = 0, f = 1, d = 0;
        for (let i = 0; i + 3 < p.length; i += 2) {
          const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((q.x - p[i]) * dx + (q.z - p[i + 1]) * dz) / L / L)), o = Math.hypot(p[i] + dx * t - q.x, p[i + 1] + dz * t - q.z);
          if (o >= bd) continue;
          bd = o;
          f = r.oneway || Math.sin((q.heading * Math.PI) / 180) * dx - Math.cos((q.heading * Math.PI) / 180) * dz > 0 ? 1 : -1;
          j = i / 2 + (f > 0 ? (t * L < 1 ? 0 : 1) : (1 - t) * L < 1 ? 1 : 0); d = f > 0 ? (j > i / 2 ? (1 - t) * L : 0) : j > i / 2 ? 0 : t * L;
        }
        if (d < 1 && bd < 1 && junction(vnodes.get(nodeKey(p[j * 2], p[j * 2 + 1])), drive) && !drive) all = true;   // mapped on the junction itself
        while (d <= 30) {
          const k = nodeKey(p[j * 2], p[j * 2 + 1]), e = vnodes.get(k);
          if (junction(e, drive)) { at = `${r.id}|${k}|${f}`; break; }
          if (!at && !all && junction(e, true)) at = `${r.id}|${k}|${f}`;   // only drives ahead: the sign is at the first
          if (p[(j + f) * 2] === undefined) {   // OSM splits the street here: on into the next way
            const nx = e.length === 2 && e.find((o) => o.r !== r && o.legs === 1);
            if (!nx || (nx.st.rank === 1) !== drive) break;
            r = nx.r; p = r.pts; j = nx.i; f = j ? -1 : 1;
            continue;
          }
          d += Math.hypot(p[(j + f) * 2] - p[j * 2], p[(j + f) * 2 + 1] - p[j * 2 + 1]); j += f;
        }
        if (at) { if (all) allWay.add(at.split('|')[1]); else signed.add(at); }
      }
      if (!at) console.info(`ground: no junction for the stop sign at ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`);
    }
    const point = (p, s) => {   // s metres along polyline p
      for (let j = 0; j + 3 < p.length; j += 2) {
        const L = Math.hypot(p[j + 2] - p[j], p[j + 3] - p[j + 1]);
        if (s <= L) return [p[j] + ((p[j + 2] - p[j]) * s) / L, p[j + 1] + ((p[j + 3] - p[j + 1]) * s) / L];
        s -= L;
      }
      return null;
    };
    const along = (p, s) => {   // the same, with the direction back along it (over 5 m: a kink at the line does not turn it)
      const C = point(p, s), a = point(p, Math.max(0, s - 2.5)), b = point(p, s + 2.5) || C, L = C && Math.hypot(a[0] - b[0], a[1] - b[1]);
      return C && [...C, (a[0] - b[0]) / L, (a[1] - b[1]) / L];
    };
    // The street the point C lies on that the approach (its legs) crosses, if any (on a deck, what lies there runs below).
    const crossed = (C, legs) => !deckAt(C[0], C[1]) && (vehicles[storey].get(cellAt(C[0], C[1], VC)) || []).find((q) => {
      const dx = q[2] - q[0], dz = q[3] - q[1], L = Math.hypot(dx, dz) || 1, t = ((C[0] - q[0]) * dx + (C[1] - q[1]) * dz) / L / L;
      return q[5] > 1 && t > 0 && t < 1 && Math.abs(dx * C[2] + dz * C[3]) / L < 0.96 && Math.abs((C[0] - q[0]) * dz - (C[1] - q[1]) * dx) / L < q[4] - 0.2 && !legs.some((g) => g.r === q[7] || (g.r.name && g.r.name === q[7].name));
    })?.[7];
    // A ramp gives way to the streets it comes to, and a merge at a sharp angle needs no line.
    const classOf = (st, r) => (/_link$/.test(r.kind) ? 1.5 : st.rank), dirsOf = ({ r, i }) => [i - 1, i + 1].filter((j) => j >= 0 && j * 2 < r.pts.length).map((j) => { const x = r.pts[j * 2] - r.pts[i * 2], z = r.pts[j * 2 + 1] - r.pts[i * 2 + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
    // Whether the approach lies on another street d metres from its junction.
    const inBox = (legs, d, both, x = 0.3) => { const g = legs.filter((q) => q.a <= d).pop(), s = g.s + g.ds * (d - g.a), l = (shape.covers.get(ways.get(g.r)) || []).filter((c) => s >= c.a && s <= c.b && c.x > x && c.q.rank > 1 && !legs.some((l) => l.r === c.q.r)); return both ? l.some((c) => l.some((o) => o.q === c.q && o.side !== c.side)) : l.length > 0; };
    const XC = 50, xCells = new Map();   // by their middle
    for (const r of drawn) {
      if (due()) await rest();
      if (r.footway !== 'crossing') continue;
      for (let i = 0; i + 3 < r.pts.length; i += 2) {
        const k = cellAt((r.pts[i] + r.pts[i + 2]) / 2, (r.pts[i + 1] + r.pts[i + 3]) / 2, XC);
        if (!xCells.has(k)) xCells.set(k, []);
        xCells.get(k).push([r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3]]);
      }
    }
    const segT = (ax, az, bx, bz, q) => {   // where segment a-b meets q, as a fraction of a-b (or -1)
      const rx = bx - ax, rz = bz - az, sx = q[2] - q[0], sz = q[3] - q[1], den = rx * sz - rz * sx;
      if (Math.abs(den) < 1e-9) return -1;
      const t = ((q[0] - ax) * sz - (q[1] - az) * sx) / den, u = ((q[0] - ax) * rz - (q[1] - az) * rx) / den;
      return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
    };
    for (const r of drawn) {
      if (due()) await rest();
      const st = styles.get(r);
      if (!st || st.T !== T_ASPHALT || !(st.F & F_CURB || st.rank === 1) || !roadIn(r)) continue;
      const p = r.pts, n = p.length / 2, drive = st.rank === 1;
      for (let i = 0; i < n; i++) {
        const nx = p[i * 2], nz = p[i * 2 + 1], k = nodeKey(nx, nz), e = vnodes.get(k);
        if (!e || !inFine(nx, nz, 2) || !junction(e, true)) continue;
        let oRank = 0, oHw = 0, cRank = 0;   // cRank: of those it crosses
        const me = classOf(st, r), my = dirsOf(e.find((q) => q.r === r && q.i === i))[0];   // oRank: of the streets it meets, not its own next piece, nor the other half where it divides
        for (const q of e) if (q.r !== r) { oHw = Math.max(oHw, q.st.hw); if (!r.name || q.r.name !== r.name) { oRank = Math.max(oRank, q.st.rank); if (dirsOf(q).some((d) => Math.abs(d[0] * my[1] - d[1] * my[0]) > 0.57)) cRank = Math.max(cRank, classOf(q.st, q.r)); } }
        if (!oRank) continue;
        const pub = junction(e), signal = !drive && signalWithin(nx, nz, pub ? 25 : 10, junctionSignals);   // (a drive near a signal has none of its own)
        // approaches: from the previous vertex (forward traffic) and, on two-way streets, from the next one
        for (const dir of r.oneway ? [-1] : [-1, 1]) {
          // the approach polyline away from the node, on into the next way where OSM splits the street (<= 40 m)
          const away = [], legs = [{ r, st, ds: dir, s: arcOf(p, i), a: 0 }];
          for (let j = i; j >= 0 && j < n; j += dir) away.push(p[j * 2], p[j * 2 + 1]);
          for (let hop = 0, cur = r, len = lenOf(away); hop < 3 && len < 40 && away.length >= 4; hop++) {
            const ex = away[away.length - 2], ez = away[away.length - 1], f = vnodes.get(nodeKey(ex, ez));
            // its next piece, also where the two halves of a divided street join
            const nxt = f && f.every((q) => q.legs === 1 && (f.length === 2 || (cur.name && q.r.name === cur.name))) ? f.find((q) => {
              const m = q.i ? q.i - 1 : 1, dx = q.r.pts[m * 2] - ex, dz = q.r.pts[m * 2 + 1] - ez, bx = ex - away[away.length - 4], bz = ez - away[away.length - 3];
              return q.r !== cur && (f.length === 2 || dx * bx + dz * bz > 0.5 * Math.hypot(dx, dz) * Math.hypot(bx, bz));
            }) : null;
            if (!nxt) break;
            const q = nxt.r.pts, fw = Math.hypot(q[0] - ex, q[1] - ez) < 0.2;
            if (nxt.r.oneway && fw) break;   // traffic there runs away from the junction
            const ext = fw ? q : rev(q);
            legs.push({ r: nxt.r, st: styles.get(nxt.r), ds: fw ? 1 : -1, s: fw ? 0 : lenOf(q), a: lenOf(away), join: f.length > 2 });
            for (let j = 2; j < ext.length; j++) away.push(ext[j]);
            cur = nxt.r; len = lenOf(away);
          }
          if (away.length < 4) continue;
          // the nearest crosswalk over this approach within 30 m
          let sX = Infinity, acc = 0, xq = null, out = 0;   // out: where it leaves the other streets
          if (!drive) for (let d = 1; d < 40 && d < lenOf(away) && d < out + 8; d++) if (inBox(legs, d)) out = d;
          const reach = Math.max(30, out + 14);
          for (let j = 0; j + 3 < away.length && acc < reach; j += 2) {
            const ax = away[j], az = away[j + 1], bx = away[j + 2], bz = away[j + 3], L = Math.hypot(bx - ax, bz - az);
            for (let cx = Math.floor(Math.min(ax, bx) / XC) - 1; cx <= Math.floor(Math.max(ax, bx) / XC) + 1; cx++)
              for (let cz = Math.floor(Math.min(az, bz) / XC) - 1; cz <= Math.floor(Math.max(az, bz) / XC) + 1; cz++)
                for (const q of xCells.get(cellKey(cx, cz)) || []) { const t = segT(ax, az, bx, bz, q); if (t >= 0 && acc + t * L > Math.max(oHw * 0.5, out - 4) && acc + t * L < sX) { sX = acc + t * L; xq = q; } }
            acc += L;
          }
          let d = sX < reach ? sX + XW + 1.2 + 0.25 : Math.max(oHw + 2.75, out + 1.5), C = along(away, d), on;
          // back off a wide or skewed cross street; a line on any other street is in the middle of the junction
          while (C && (on = crossed(C, legs)) && e.some((q) => q.r === on) && d < 40) C = along(away, (d += 0.5));
          while (C && !drive && inBox(legs, d, false, sX < reach ? 0.8 : 0.3) && d < 40) C = along(away, (d += 0.5));
          if (!drive && [2, 4, 6, 8].some((f) => d + f < lenOf(away) && inBox(legs, d + f, true))) continue;   // no room for a car before the next street: this is inside the junction
          const jn = legs.find((q) => q.join && q.a > d && q.a < d + 5);   // just short of where the halves join: over the whole street
          if (C && jn) C = along(away, (d = jn.a + 1));
          const bikes = BIKE_BOX[`${r.id}|${-dir}`], [back, square] = BACK[`${r.id}|${-dir}`] || [bikes?.[0] || 0];
          if (C && back) C = along(away, (d += back));
          const dk = C && deckAt(C[0], C[1]);
          if (!C || on || !along(away, d + 1) || (dk && !dk.plaza)) continue;
          const stop = signal ? 0 : pub && !drive && allWay.has(k) ? 2 : signed.has(`${r.id}|${k}|${-dir}`) || (pub && !drive && me < cRank) ? 1 : 0;
          if (!signal && !stop) continue;
          // the bar runs over the travel lanes: [left, right] of the centreline, seen by the traffic, parallel to a skewed crosswalk
          const g = legs.filter((q) => q.a <= d).pop(), lay = layout(g);
          let rx = -C[3], rz = C[2], sk = 1;
          if (sX < reach && !square) {
            const qx = xq[2] - xq[0], qz = xq[3] - xq[1], ql = Math.hypot(qx, qz) || 1, c = (qx * rx + qz * rz) / ql;
            if (Math.abs(c) > 0.6) { rx = qx / ql / Math.sign(c); rz = qz / ql / Math.sign(c); sk = 1 / Math.abs(c); }
          }
          approaches.push({ id: r.id, node: k, nx, nz, x: C[0], z: C[1], tx: C[2], tz: C[3], hw: g.st.hw, l: lay.l, r: lay.r, lanes: lay.c, lw: lay.w, signal, stop, fork: signal && e.every((q) => q.r === r || q.r.name === r.name || (q.r.oneway && !q.i)), d, legs, dk, rx, rz, sk, bikes });
        }
      }
    }
    // every leg stops: an all-way stop, whatever the sign is tagged
    const at = new Map();
    for (const q of approaches) if (q.stop && q.legs[0].st.rank > 1) at.set(q.node, (at.get(q.node) || 0) + 1);
    for (const q of approaches) if (q.stop === 1 && at.get(q.node) >= inflow.get(q.node)) q.stop = 2;
    approaches = oneLine(approaches, (a, b) => {   // nodes of one signalised junction (a divided street crosses at two or four)
      const s = junctionSignals.reduce((m, q) => (Math.hypot(q.x - a.nx, q.z - a.nz) < Math.hypot(m.x - a.nx, m.z - a.nz) ? q : m));
      return a.signal && b.signal && Math.hypot(a.nx - b.nx, a.nz - b.nz) < 40 && (Math.hypot(a.nx - b.nx, a.nz - b.nz) < 22 || s === junctionSignals.reduce((m, q) => (Math.hypot(q.x - b.nx, q.z - b.nz) < Math.hypot(m.x - b.nx, m.z - b.nz) ? q : m)));
    });
    // downtown's bars as the city surveyed them: the line moves there, unless that puts it on the crosswalk
    const B = W.bars || [];
    for (const q of approaches) {
      let best = 12;
      for (let i = 0; i < B.length; i += 4) {
        const mx = (B[i] + B[i + 2]) / 2 - q.x, mz = (B[i + 1] + B[i + 3]) / 2 - q.z, o = mz * q.tx - mx * q.tz;
        if (Math.abs(mx) > 20 || Math.abs(mz) > 20 || o < q.l - 1.5 || o > q.r + 1.5) continue;
        let bx = B[i + 2] - B[i], bz = B[i + 3] - B[i + 1]; const L = Math.hypot(bx, bz), c = (bz * q.tx - bx * q.tz) / L;
        if (Math.abs(c) < 0.7) continue;
        bx /= L * Math.sign(c); bz /= L * Math.sign(c);
        const f = (mx * q.tx + mz * q.tz) - (o / Math.abs(c)) * (bx * q.tx + bz * q.tz);   // metres on along the travel, on the centreline
        if (f > 1.2 || Math.abs(f) >= best) continue;
        best = Math.abs(f); q.snap = [f, bx, bz, 1 / Math.abs(c)];
      }
      if (q.snap) { const [f, bx, bz, sk] = q.snap; q.x += q.tx * f; q.z += q.tz * f; q.d -= f; q.rx = bx; q.rz = bz; q.sk = sk; }
    }
    // lane lines turn solid over the 25 m before a signal's bar
    for (const q of approaches) if (q.signal) for (const g of q.legs) {
      const a0 = Math.max(q.d, g.a), a1 = Math.min(q.d + 25, g.a + lenOf(g.r.pts));
      if (a1 <= a0) continue;
      const s0 = g.s + g.ds * (a0 - g.a), s1 = g.s + g.ds * (a1 - g.a);
      if (!solid.has(g.r)) solid.set(g.r, []);
      solid.get(g.r).push([Math.min(s0, s1), Math.max(s0, s1), g.ds < 0 ? 1 : 2]);
    }
  }
  if (due()) await rest();
  let roadTris = 0;
  const paintQuads = [], streetQuads = [], boxQuads = [], topQuads = [], twins = [];   // [batch, a0, a1, b0, b1]: paint, and carriageway near junctions and crossings (raiseOver below)
  // A solid quad a b c d (round its edge) facing (nx, ny, nz), in the road batches.
  function quad3(b, a, b1, c, d, [nx, ny, nz], hex) {
    const n = b.n, col = linCol(hex), e = [0, 1, 2].map((i) => b1[i] - a[i]), f = [0, 1, 2].map((i) => c[i] - a[i]);
    for (const q of [a, b1, c, d]) vert(b, q[0], q[1], q[2], 0, 0, 0, T_PLAIN, 1, 0, col);
    const out = (e[1] * f[2] - e[2] * f[1]) * nx + (e[2] * f[0] - e[0] * f[2]) * ny + (e[0] * f[1] - e[1] * f[0]) * nz;
    if (out > 0) b.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); else b.idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
    roadTris += 2;
  }
  // A box on the ground: centre, half length along (tx, tz), half width, y0 .. y1.
  function box3(x, z, tx, tz, hl, hw, y0, y1, hex) {
    const b = batch(blockOf(x, z)), P = (f, o, y) => [x + tx * f - tz * o, y, z + tz * f + tx * o];
    quad3(b, P(-hl, -hw, y1), P(hl, -hw, y1), P(hl, hw, y1), P(-hl, hw, y1), [0, 1, 0], hex);
    for (const k of [-1, 1]) {
      quad3(b, P(-hl, k * hw, y0), P(hl, k * hw, y0), P(hl, k * hw, y1), P(-hl, k * hw, y1), [-tz * k, 0, tx * k], hex);
      quad3(b, P(k * hl, -hw, y0), P(k * hl, hw, y0), P(k * hl, hw, y1), P(k * hl, -hw, y1), [tx * k, 0, tz * k], hex);
    }
  }
  // What stands in a street's cycle buffer, clear of junctions, crossings and the plaza lid (fifth_street_bridge.js has
  // its own): a low rounded concrete kerb along the two-way track, 0.9 m white flexposts every 6 m along the one-way
  // lanes (spacing inferred). Like the kerbs, neither is solid: the posts bend.
  // Where a track has its street's kerb beside it, clear of crosswalks: [from, to] along the way.
  const kerbed = (r, st) => {
    const X = [], sd = st.cyc === 1 ? -1 : 1;
    pathCuts(r.pts, X, true);
    return shape.runs.filter((q) => q.w.r === r && q.side === sd).flatMap((q) => X.sort((a, b) => a[0] - b[0]).reduce((l, [c, R]) => l.flatMap(([a, b]) => [[a, Math.min(b, c - R)], [Math.max(a, c + R), b]]), [[q.a, q.b]])).filter(([a, b]) => b - a > 15);   // (no stubs)
  };
  const trackCuts = [];   // [way, [[from, to]]]: the junctions and crossings along a two-way track, for its paint
  function cycleKit(r, st, rows, ons, cuts, s0, L) {
    const { cyc, hw } = st, U = (ct) => (cyc === 1 ? ct - hw : hw - ct), along = TRACK[r.name] && kerbed(r, st), ok = rows.map((R, k) => R.inside && (along ? along.some(([a, b]) => R.o.s > a - 0.1 && R.o.s < b + 0.1) : R.jf === 1) && !ons[k]);
    const at = ({ v }, u, dy) => {   // on the drawn row, u metres right of the centreline
      for (let j = 0; j + 1 < v.length; j++) if (v[j][3] < v[j + 1][3] && u <= v[j + 1][3]) { const f = (u - v[j][3]) / (v[j + 1][3] - v[j][3]); return [0, 1, 2].map((i) => v[j][i] + (v[j + 1][i] - v[j][i]) * f + (i === 1 ? dy : 0)); }
    };
    let next = 3;
    for (let k = 0; k + 1 < rows.length; k++) {
      const A = rows[k], B = rows[k + 1];
      if (!ok[k] || !ok[k + 1]) continue;
      const { x, z, tx, tz } = A.o;
      if (cyc === 3) {
        for (next = Math.max(next, A.o.s); next < B.o.s; next += 6) {
          const f = (next - A.o.s) / (B.o.s - A.o.s), a = at(A, U(2.33), 0), b = at(B, U(2.33), 0), y = a[1] + (b[1] - a[1]) * f;
          box3(a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f, tx, tz, 0.045, 0.045, y, y + 0.9, '#F0F0EA');
        }
        continue;
      }
      const b = batch(blockOf(x, z)), top = TRACK[r.name] || 0.11, sec = [[3.08, 0], [3.15, top], [3.35, top], [3.42, 0]], a0 = sec.map(([c, y]) => at(A, U(c), y)), b0 = sec.map(([c, y]) => at(B, U(c), y));
      const side = cyc === 1 ? -1 : 1, rx = -tz * side, rz = tx * side;   // toward the kerb
      for (const [i, n] of [[0, [rx, 0.6, rz]], [1, [0, 1, 0]], [2, [-rx, 0.6, -rz]]]) quad3(b, a0[i], a0[i + 1], b0[i + 1], b0[i], n, '#D6D3C9');
      if (!ok[k - 1]) quad3(b, ...a0, [-tx, 0, -tz], '#D6D3C9');
      if (!ok[k + 2]) quad3(b, ...b0, [tx, 0, tz], '#D6D3C9');
    }
    if (cyc === 3 || along) return;
    const I = cuts.map(([c, R]) => [c - R + s0, c + R + s0]).sort((p, q) => p[0] - q[0]), M = [];
    for (const q of I) if (M.length && q[0] < M[M.length - 1][1] + 4) M[M.length - 1][1] = Math.max(M[M.length - 1][1], q[1]); else M.push(q);
    trackCuts.push([r, M, L + s0]);
  }
  // Juniper St's bike lane is a way of its own: planters in the gap between it and the street's kerb, where that is wide
  // enough (Midtown Alliance: "vertical landscape planters"; size and spacing inferred), and green before each signal.
  if (due()) await rest();
  const bikeGreen = approaches.filter((q) => q.signal && /^Juniper/.test(q.legs[0].r.name)).map((q) => {   // the middle of its 15 m
    const w = drawn.find((r) => /^Juniper St One-Way/.test(r.name) && r.pts[1] < q.z && r.pts[r.pts.length - 1] > q.z - 10);
    if (!w) return null;
    const S = resample(w.pts, 1), k = S.findIndex((o) => (o.x - q.x) * q.tx + (o.z - q.z) * q.tz > -8);
    return k < 0 ? null : [S[k].x, S[k].z, S[k].tx, S[k].tz];
  }).filter(Boolean);
  function planters(S) {
    for (let k = 6; k + 3 < S.length; k += 9) {
      const o = S[k], d = [-3, 0, 3].map((i) => nearVeh(S[k + i].x, S[k + i].z)?.d ?? -1), free = Math.min(...d) - 1.3;
      if (free < 0.6 || free > 4 || Math.max(...d) - Math.min(...d) > 0.6) continue;
      const hw = Math.min(0.9, free - 0.1) / 2, off = -(1 + (d[1] - 1.3) / 2), x = o.x - o.tz * off, z = o.z + o.tx * off, y = H(x, z);
      box3(x, z, o.tx, o.tz, 1.2, hw, y - 0.3, y + 0.6, '#77726A');
      box3(x, z, o.tx, o.tz, 1.1, hw - 0.06, y + 0.6, y + 0.95, '#587F3B');
      ctx.collide.addBox(x, z, hw, 1.2, Math.atan2(o.tx, o.tz), { top: y + 0.95, bottom: y - 0.5, id: 'ground:planter', walkable: false });
    }
  }
  // Where a street's markings stop: [from, to, flags] along each way. Its edge lines at the mouths of other streets (they
  // run on past drives), its lane and centre lines from stop bar to stop bar and on crosswalks.
  const unlined = new Map(), hide = (r, a, b, f) => { const l = unlined.get(r); if (l) l.push([a, b, f]); else unlined.set(r, [[a, b, f]]); };
  for (const [w, l] of shape.covers) for (const { side, a, b, q, x } of l) {
    if (q.rank < 2) continue;
    if (w.opp?.has(q) && x < 0.3) { if (w.laps?.has(q) && w.r.id < q.r.id) hide(w.r, a, b, M_NOL); continue; }   // (where its other half leaves no room for a median: one yellow line parts them)
    hide(w.r, a, b, side > 0 ? M_NOR : M_NOL);
    if (x > 0.3 || w.rank < q.rank || (w.rank === q.rank && (w.hw < q.hw || (w.hw === q.hw && w.r.id < q.r.id)))) hide(w.r, a, b, M_BARE);   // (side by side: the lesser one has none)
  }
  for (const c of shape.corners) if (c.wa.rank > 1 && c.wb.rank > 1) {
    if (c.sa) hide(c.wa.r, Math.min(c.ca, c.ta), Math.max(c.ca, c.ta), c.sa > 0 ? M_NOR : M_NOL);
    if (c.sb) hide(c.wb.r, Math.min(c.cb, c.tb), Math.max(c.cb, c.tb), c.sb > 0 ? M_NOR : M_NOL);
  }
  for (const q of shape.gone) q.flush ? hide(q.w.r, q.a - 1.5, q.b + 1.5, M_FLUSH) : hide(q.w.r, q.a, q.b, q.side > 0 ? M_NOR : M_NOL);
  for (const w of ways.values()) for (const [id, a, b] of ALONE) if (w.r.id === id) hide(w.r, a, b, M_NOL);
  for (const A of approaches) for (const g of A.legs) {
    const to = Math.min(A.d, g.a + lenOf(g.r.pts));
    if (to > g.a) { const a = g.s, b = g.s + g.ds * (to - g.a); hide(g.r, Math.min(a, b), Math.max(a, b), M_BARE); }
  }
  for (const [r, l] of unlined) {   // two mouths less than 10 m apart are one junction
    const M = [], L = lenOf(r.pts);
    for (const q of l.filter((q) => q[2] === M_BARE).sort((a, b) => a[0] - b[0])) if (M.length && q[0] < M[M.length - 1][1] + 10) M[M.length - 1][1] = Math.max(M[M.length - 1][1], q[1]); else M.push(q.slice());
    for (const q of M) { if (q[0] < 4) q[0] = 0; if (q[1] > L - 4) q[1] = L; }
    unlined.set(r, [...l.filter((q) => q[2] !== M_BARE), ...M]);
  }
  const withRows = (S, at) => {   // the samples S with one at each arc length in `at` too
    for (const s of at) {
      const i = S.findIndex((o) => o.s >= s);
      if (i < 1 || S[i].s - s < 0.2 || s - S[i - 1].s < 0.2) continue;
      const a = S[i - 1], b = S[i], l = b.s - a.s, f = (s - a.s) / l;
      S.splice(i, 0, { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, s, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l, m: 1, corner: false, node: -1 });
    }
    return S;
  };
  // Where streets leave their bridges above the ground: [x, z, height, direction, half width, how the deck falls there].
  const bridgeEnds = [];
  for (const w of ways.values()) {
    if (!w.kerb || w.r.low || w.r.kind === 'motorway') continue;
    if (due()) await rest();
    let last = null;
    const q = resample(w.p, 2), on = (o) => { const d = deckAt(o.x, o.z, false, w.r.id); return d && !under(d, w.r, o.x, o.z) && (d.src.has(w.r.id) || d.plaza || Math.abs(o.tx * d.dx + o.tz * d.dz) > 0.6) ? d : null; };
    const put = (o, d, sg) => { const y = deckH(d, o.x, o.z); if (y > H(o.x + o.tx * sg * 6, o.z + o.tz * sg * 6) - 0.5) bridgeEnds.push([o.x, o.z, y, o.tx * sg, o.tz * sg, w.hw, Math.max(-0.12, Math.min(0, (y - deckH(d, o.x - o.tx * sg * 6, o.z - o.tz * sg * 6)) / 6))]); };
    q.forEach((o, i) => {
      const d = on(o), p = q[i - 1];
      if (d && (!i || !last)) put(o, d, -1);
      if (!d && last) put(p, last, 1);
      if (d && i === q.length - 1) put(o, d, 1);
      last = d;
    });
  }
  const edges = new Map();   // way -> [[s, left edge (x, y, z), right edge, whether the next one follows on]], as drawn
  // The rows worth drawing: one that lies within 1-2 cm of the straight line between its neighbours, with the same
  // markings, adds nothing (about a tenth of all ribbon triangles). At most 24 m apart.
  function thin(rows, plain) {
    const out = [rows[0]], same = (A, B) => A.inside === B.inside && A.mk === B.mk && A.col === B.col;
    for (let a = 0, c = 1; c < rows.length; a = c++) {
      const A = rows[a];
      if (plain(A)) for (let e = c + 1; e < rows.length && e - a <= 8 && plain(rows[e - 1]) && plain(rows[e]) && same(A, rows[e]) && same(A, rows[e - 1]); e++) {
        const B = rows[e];
        if (!rows.slice(a + 1, e).every((R) => {
          const f = (R.o.s - A.o.s) / (B.o.s - A.o.s);
          return R.v.every((q, i) => {
            const p = A.v[i], n = B.v[i], dy = q[1] - p[1] - (n[1] - p[1]) * f;
            return dy < 0.01 && dy > -0.02 && Math.abs(q[0] - p[0] - (n[0] - p[0]) * f) < 0.02 && Math.abs(q[2] - p[2] - (n[2] - p[2]) * f) < 0.02 && Math.abs(q[3] - p[3] - (n[3] - p[3]) * f) < 0.02;
          });
        })) break;
        c = e;
      }
      out.push(rows[c]);
    }
    return out;
  }
  const flats = [];   // the carriageways' rows laid flat (level.js flat), and their lift: the ground goes under them
  for (const r of drawn) {
    if (due()) await rest();
    const st = styles.get(r);
    if (!st || st.hide || !roadIn(r) || fbSrc.has(r.id)) continue;   // footbridges: the deck is the walk
    storey = r.low ? 1 : 0; over = null; rim = storey || NEVER_LIFT.has(r.kind) || hasLane(r.id) ? 0 : st.vehicle ? 1 : 2;
    let P = r.pts, s0 = 0;
    const zebra = st.T === T_ZEBRA, apron = st.vehicle && st.T !== T_ASPHALT;
    // Crosswalk paint stays on the carriageway: sampled every 0.5 m, kept where a vehicle road is under it. Concrete
    // and brick drives stop at the edge of the street they join.
    const onOther = (o) => apron && (nearVeh(o.x, o.z, st.rank)?.d ?? 1) < -0.3;
    const steps = st.T === T_STEPS;
    if (!st.vehicle && !zebra && !steps) {   // walk ends trimmed (above); s0 keeps the bands' phase
      const a = trimStart(r, P), b = trimStart(r, rev(P));
      if (a) P = cutStart(P, a);
      if (P && b) P = cutStart(rev(P), b);
      if (!P || P.length < 4) continue;
      if (b) P = rev(P);
      s0 = a;
    }
    const bikeway = /^Juniper St One-Way/.test(r.name), boxes = box.get(r) || [];
    for (const [c, , , h] of boxes) if (h) for (const d of [c - h, c + h]) P = withPoint(P, d);   // a row at its edges
    const S = resample(P, zebra ? 0.5 : apron || bikeway ? 1 : steps ? 0.34 : 3);
    if (S.length < 2) continue;
    if (apron) withRows(S, S.slice(1).flatMap((b, k) => {   // a row at the street's edge
      let a = S[k], p = a, q = b;
      const v = onOther(a);
      if (v === onOther(b)) return [];
      for (let i = 0; i < 5; i++) { const m = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, s: (p.s + q.s) / 2 }; if (onOther(m) === v) p = m; else q = m; }
      return [(v ? q : p).s];
    }));
    // Two ways that meet end to end in a bend both stop on its mitre line, as a corner inside a way does: square ends lie
    // over each other inside the bend and leave a wedge open outside it.
    const way = ways.get(r);
    if (way) for (const [o, e] of [[S[0], way.end[0]], [S[S.length - 1], way.end[1]]]) if (e.t) { [o.tx, o.tz] = e.t; o.m = e.m; }
    if (!st.vehicle && !zebra && !steps) for (const [o, i, sg] of [[S[0], 0, -1], [S[S.length - 1], P.length - 2, 1]]) {
      const e = nodes.get(nodeKey(P[i], P[i + 1])), q = e?.deg === 2 && e.dir?.length === 2 && e.dir.find((d) => d[2] !== r);
      if (!q || styles.get(q[2]).vehicle) continue;
      const ax = o.tx + sg * q[0], az = o.tz + sg * q[1], l = Math.hypot(ax, az);
      if (l < 1) continue;   // turns back by more than 120 degrees
      o.m = 2 / l; o.tx = ax / l; o.tz = az / l;
    }
    const hw = st.hw, lined = way && st.T === T_ASPHALT && st.rank > 1;
    let off = unlined.get(r) || [];
    if (lined) {
      const X = [];
      pathCuts(P, X, true);
      X.sort((a, b) => a[0] - b[0]);
      const B = [[-9, 0], ...off.filter((q) => q[2] === M_BARE), [way.L, way.L + 9]], z = XW + 0.4, bare = way.opp ? M_BARE | M_NOL : M_BARE;   // none in the few metres between a crossing and the next gap either
      off = off.concat(X.map(([s]) => [s - z, s + z, M_BARE | M_NOL | M_NOR]), X.flatMap(([s]) => B.flatMap((q) => (q[0] > s + z && q[0] < s + z + 6 ? [[s + z, q[0], bare]] : q[1] < s - z && q[1] > s - z - 6 ? [[q[1], s - z, bare]] : []))));
      if (TRACK[r.name] && st.cyc === 2) off = off.map((q) => (q[2] & M_BARE ? [q[0], q[1], q[2] | M_NOR] : q));   // its white line is a lane line
      withRows(S, [...(way.rows || []).map((q) => q[4]), ...off.flatMap((q) => [q[0], q[1]]), ...(way.end[0].c ? [10, 36] : []), ...(way.end[1].c ? [way.L - 10, way.L - 36] : []), ...(TRACK[r.name] && st.cyc ? kerbed(r, st).flat() : [])]);
    } else if (way?.rows) withRows(S, way.rows.map((q) => q[4]));
    // cross-section: [u, dy]
    const prof = [];
    const m = zebra ? 2 : Math.max(1, Math.ceil((2 * hw) / 5));
    // Across a ribbon the 5 m grid can bulge between two profile vertices and poke through (Fowler St's sidewalk on its
    // steep east bank, a sawtooth of ground through the brick band): lift a vertex by how far the ground halfway to its
    // neighbour across stands over the straight line between them.
    const cw = (2 * hw) / m, sag = (ax, az, bx, bz) => Math.min(0.5, H((ax + bx) / 2, (az + bz) / 2) - (H(ax, az) + H(bx, bz)) / 2);
    if (steps) prof.push([-hw, -0.3]);   // stair sides down to the ground
    for (let k = 0; k <= m; k++) prof.push([-hw + (2 * hw * k) / m, 0]);
    if (way && (way.end[0].c || way.end[1].c) && !prof.some((q) => Math.abs(q[0] - way.uc) < 0.05)) { prof.push([way.uc, 0]); prof.sort((a, b) => a[0] - b[0]); }   // the centre line moves over by itself
    if (steps) prof.push([hw, -0.3]);
    // junction cuts along this road
    const cuts = [];
    // Walks too (concrete and brick): their pattern fades where another way meets them (see ROAD_MAIN).
    const paved = !st.vehicle && (st.T === T_CONCRETE || st.T === T_BRICK);
    if (st.vehicle || paved) for (const o of S) {
      if (o.node < 0) continue;
      const e = nodes.get(nodeKey(P[o.node * 2], P[o.node * 2 + 1]));
      if (!e || e.deg < 3) continue;
      const ow = e.w1 === hw ? e.w2 : e.w1;
      cuts.push([o.s, paved ? ow + 0.5 : ow + 6]);
      // Two walks that part at a sharp angle (a Y, so neither end is trimmed) lie over each other for longer: no pattern as far as that goes.
      // In downtown's odd-angled junctions the same for two streets, else the edge of each runs across the other.
      if (paved || REG) for (const sg of [-1, 1]) {
        const i = o.node * 2, j = i + sg * 2, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], l = Math.hypot(dx, dz);
        if (l) for (const [x, z, w] of e.dir) {
          const q = styles.get(w), c = (dx * x + dz * z) / l, R = Math.min(25, (q.hw + hw * c) / Math.sqrt(Math.max(1 - c * c, 1e-3)) + (paved ? 0 : 3)) / 2;
          if (w !== r && q.layer === st.layer && c > (paved ? 0 : 0.6) && (paved || (q.vehicle && c < 0.95))) cuts.push([o.s + sg * R, R]);
        }
      }
    }
    if (st.F & F_CURB) pathCuts(P, cuts);
    if (TABLES[r.id]) cuts.push([TABLES[r.id] - s0, 3]);
    const twoWay = st.cyc === 1 || st.cyc === 2, sol = solid.get(r);
    // What aMisc.x carries past 1 from the row at s to the next one, at s1.
    const markAt = (s, s1) => { const m = (s + s1) / 2; let v = twoWay && (TRACK[r.name] || cuts.some(([cs, R]) => Math.abs(m - cs) < R + 10)) ? M_NEAR : 0; for (const q of sol || []) if (m > q[0] && m < q[1]) v |= q[2]; for (const q of off) if (m > q[0] && m < q[1]) v |= q[2]; return 1 + v; };
    const xc = !st.vehicle && !zebra && !steps && r.footway !== 'crossing' ? overCrossings(r, P, st.layer) : [];
    const xLift = (s) => (xc.some(([cs, R]) => Math.abs(s - cs) < R) ? CROSS_LIFT : 0);
    const jfAt = (s) => { let d = Infinity; for (const [cs, R] of cuts) d = Math.min(d, Math.abs(s - cs) - R); return Math.max(0, Math.min(1, d / 2)); };
    const lift = !NEVER_LIFT.has(r.kind) && !drawTunnel.has(r.id), ownDeck = !lift && (deckSrc.has(r.id) || approachRide.has(r.id)) && !drawTunnel.has(r.id);
    const code = (st.conc ? -1 : 1) * (st.T + 8 * st.F + 512 * (st.lanes || 0) + 8192 * (st.bike || 0) + 32768 * (st.park || 0) + 131072 * (st.lb || 0) + 2097152 * (st.cyc || 0)), col = linCol(st.col);
    // Taper factor on the half width at arc length s (taperAt); markings keep the untapered u so they squeeze too.
    const L = S[S.length - 1].s, kAt = (s) => (way ? taperAt(r, L, s) : 1), wide = st.w0 > hw || st.w1 > hw;
    // Samples are up to a few metres apart: lift a row by how far the ground between it and its neighbours bulges
    // above the straight line, so ribbons never dip under a crest (off decks; the main line in the trench never lifts).
    const bedded = hasLane(r.id), tight = st.vehicle && lift && !hasBed(r.id), overBulge = !tight && !bedded && r.kind !== 'motorway' && !drawTunnel.has(r.id);   // (a street's pieces are fitted below: a surveyed one too, for the lid at Courtland St stands over its edge)
    const bump = (k) => { let e = 0; for (const q of [k - 1, k + 1]) { const o2 = S[q]; if (!o2) continue; const mx = (S[k].x + o2.x) / 2, mz = (S[k].z + o2.z) / 2; e = Math.max(e, H(mx, mz) - (H(S[k].x, S[k].z) + H(o2.x, o2.z)) / 2); } return Math.min(e, 0.5); };   // (more is the edge of a cut)
    // brick band side per row; rows with no street alongside take their neighbours' side
    const sds = st.T === T_CONCRETE && (st.F & F_EDGE) ? S.map((o) => sideAt(o.x, o.z, o.tx, o.tz)) : null;
    if (sds) { let l = sds.find((v) => v) || 1; for (let k = 0; k < sds.length; k++) l = sds[k] = sds[k] || l; }
    const ons = S.map((o) => {
      const d = (lift || ownDeck) && ((ownDeck && deckAt(o.x, o.z, false, r.id)) || deckAt(o.x, o.z));
      // On the plaza lid everything is on top (Williams St and the crosswalks at its east end run across it); its own
      // panels are the sidewalks, so the OSM sidewalk lines there are not drawn. A motorway only rides its own bridge.
      return d && !under(d, r, o.x, o.z) && !(lift && !d.plaza && !d.bed && H(o.x, o.z) > deckH(d, o.x, o.z) + 0.05) && (d.src.has(r.id) || (lift && (d.plaza || Math.abs(o.tx * d.dx + o.tz * d.dz) > 0.6))) ? d : null;
    });
    // A street comes up to a bridge's height from 25 m to 9 m before it, and the streets that join it there with it (the
    // terrain can dip there). Rows reach over a deck's skewed edge vertex by vertex.
    const near = lift && (zebra || (st.vehicle && st.rank > 1)) && !r.low ? bridgeEnds.filter((q) => distToLine(q[0], q[1], P) < 45) : [];
    const ridden = (o, x, z, g) => {
      let m = g;
      if (bedded || DK?.on(x, z)) return g;   // has the bridge's height already (or lies on one of downtown's decks)
      for (const [ex, ez, y0, tx, tz, w, fall] of near) {
        const dx = x - ex, dz = z - ez, a = dx * tx + dz * tz, y = y0 + fall * Math.max(0, a), l = Math.abs(dx * tz - dz * tx);
        if (a > -12 && a < 25 && l < w + 15 && y < g + 5) m = Math.max(m, g + (y - g) * (Math.abs(zebra ? o.tx * tz - o.tz * tx : o.tx * tx + o.tz * tz) > 0.6 ? 1 : Math.max(0, Math.min(1, 3 - y + g))) * Math.min(1, (25 - a) / 16) * Math.min(1, (w + 15 - l) / 14));
      }
      return m;
    };
    const overDeck = (o, x, z) => { const d = lined && lift && deckAt(x, z); return d && !under(d, r, o.x, o.z) && (d.plaza ? Math.abs(deckH(d, x, z) - H(x, z)) < 5 : Math.abs(o.tx * d.dx + o.tz * d.dz) > 0.6) ? d : null; };
    // Level streets (above): the row's height and how far the row is levelled (0 at the way's ends, 1 from 9 m in).
    // The trench's hold rule lets the 5 m grid sag under the near half and even the centre of the street (Williams St
    // dips 2-3 m in places), while the far side keeps the real rim level, so a row's height is the higher of its centre
    // and the rest of its cross-section less a kerb (as connector.js finds the street's level for its sidewalk), then
    // the mean over +-3 rows, never under that. Vertex y = max(ground, that height), blended.
    const level = levelSt.has(r) && !steps;
    const hc = level ? S.map((o, k) => {
      if (ons[k]) return deckH(ons[k], o.x, o.z);
      let m = -Infinity;
      for (const f of [-1, -0.5, 0.5, 1]) m = Math.max(m, H(o.x - o.tz * hw * f, o.z + o.tx * hw * f));
      // Where the whole width has sagged (Williams St north of the 5th St lid, 4 m under its rim), the ground 3 m past
      // either kerb still has the street's level. Taken only where it stands more than 1 m over the street (fully from
      // 1.8 m), so a bank rising beside a street that is not sagging does not lift it.
      const sh = Math.max(H(o.x - o.tz * (hw + 3), o.z + o.tx * (hw + 3)), H(o.x + o.tz * (hw + 3), o.z - o.tx * (hw + 3)));
      if (!WEST) m += Math.max(0, Math.min(1, (sh - m - 1) / 0.8)) * Math.max(0, sh - m);
      return Math.max(H(o.x, o.z), m - CURB_H);
    }) : null;
    const LY = level ? hc.map((h, k) => { let t = 0, c = 0; for (let j = Math.max(0, k - 3); j <= Math.min(S.length - 1, k + 3); j++) { t += hc[j]; c++; } return Math.max(h, t / c); }) : null;
    const lvW = (o) => Math.max(0, Math.min(1, Math.min(o.s, L - o.s) / 9));
    // Over the last 9 m the level fades back to the ground at the way's end row (the same offset across), in a straight
    // line, never under the ground: a sag inside those 9 m (the carved grid column under Williams St at 6th St) is
    // bridged instead of followed.
    const endH = (k, u) => { const E = S[S[k].s < L / 2 ? 0 : S.length - 1]; return H(E.x - E.tz * u, E.z + E.tx * u); };
    const yAt = (k, x, z, u = 0) => { const g = H(x, z); if (bedded) return laneAt(r.id, x, z, g); if (!level || DK?.on(x, z)) return g; const w = lvW(S[k]), y = w * LY[k] + (1 - w) * Math.max(g, endH(k, u)); return Math.max(g, WEST ? Math.min(y, H(RECT[0], z) + (x - RECT[0]) * 0.3) : y); };   // (at the east side's edge it starts at the ground's height, as the campus has it)
    let rows = S.map((o, k) => {
      if (DK && !storey) over = zebra ? onMiddle(o.x, o.z) : DK.on(o.x, o.z) ? (NEVER_LIFT.has(r.kind) && !r.onDeck && DK.over(o.x, o.z) - DK.low(o.x, o.z) > 3 ? DK.low : DK.over) : joinY;
      const bk = overBulge ? bump(k) : 0, sd = sds ? sds[k] : 1, xl = lift ? xLift(o.s) : 0;
      const on = ons[k];
      const jf = st.vehicle || paved ? jfAt(o.s) : 1;
      const sx = -o.tz, sz = o.tx, kk = kAt(o.s);
      // A walk mapped partly over a street (sidewalks drawn up to a metre into the gutter) is narrowed on that side to
      // stop at the kerb's outer edge, instead of lying over the asphalt a centimetre off it. A row lying across a
      // street stays whole; one wholly in a street that runs alongside is not drawn.
      let lo = -hw, hi = hw, gone = false;
      if (!st.vehicle && !zebra && !steps && !on && (nearVeh(o.x, o.z)?.d ?? 9) < hw * kk * o.m + 0.3) {
        for (const sg of [-1, 1]) {
          let e = hw * kk;
          for (let it = 0; it < 2; it++) { const d = nearVeh(o.x + sx * e * sg * o.m, o.z + sz * e * sg * o.m)?.d ?? 9; if (d >= 0.3) break; e -= 0.3 - d; }
          if (sg < 0) lo = -e / kk; else hi = e / kk;
        }
        if (hi - lo < 0.5) { const { d, q } = nearVeh(o.x, o.z); gone = d < -0.3 && Math.abs((q[2] - q[0]) * o.tx + (q[3] - q[1]) * o.tz) > 0.9 * Math.hypot(q[2] - q[0], q[3] - q[1]); lo = -hw; hi = hw; }
      }
      for (const b of mwUnder.get(r) || []) {   // beside a wider motorway: only what lies past its edge
        const d = alongside(o.x, o.z, o.tx, o.tz, b.r.pts), e = (d - b.hw) / kk - 0.2;
        if (!(e < hw)) continue;
        if (alongside(o.x + sx, o.z + sz, o.tx, o.tz, b.r.pts) < d) hi = Math.min(hi, e); else lo = Math.max(lo, -e);
        if (hi - lo < 0.5) { gone = true; lo = -hw; hi = hw; }
      }
      // Nor past the edge of a deck, through its parapet: only the part on the side the walk belongs to.
      if (DK && !storey && !st.vehicle && !zebra && !steps && !on && !gone) {
        const up = r.onDeck || DK.on(o.x, o.z), off = (e) => { const x = o.x + sx * e * kk * o.m, z = o.z + sz * e * kk * o.m; return DK.on(x, z) !== up && DK.over(x, z) - DK.low(x, z) > 0.6; };
        while (lo < hi && off(lo)) lo += 0.15;
        while (hi > lo && off(hi)) hi -= 0.15;
        gone = hi - lo < 0.5;
      }
      const cr = (cw * kk * o.m * (hi - lo)) / (2 * hw);   // the step to the next profile vertex across
      return {
        o, jf, mk: lined && k + 1 < S.length ? markAt(o.s, S[k + 1].s) : st.vehicle ? 1 : jf, box: boxes.find((q) => Math.abs(q[0] - o.s) < q[1])?.[2], col: bikeway && bikeGreen.some((q) => Math.abs(q[0] - o.x) + Math.abs(q[1] - o.z) < 8.5) ? linCol(GREEN) : null, inside: !gone && inFine(o.x, o.z, 2) && (!zebra || ([-0.9, 0, 0.9].every((u) => shape.at(o.x - o.tz * u, o.z + o.tx * u, (w) => (!w.r.low === !r.low || !DK?.on(o.x, o.z)) && !(WEST && w.r.tunnel))) && !onLadder(r, o))) && !onOther(o)
          && !(on && on.plaza && !st.vehicle && !zebra),
        v: prof.map(([u0, dy]) => {
          const u = lo + ((u0 + hw) * (hi - lo)) / (2 * hw);   // = u0 unless narrowed (walks have no kerb points)
          const ut = way && !wide ? across(way, o.s, u) : u * kk;
          const x = o.x + sx * ut * o.m, z = o.z + sz * ut * o.m;
          const dv = on || overDeck(o, x, z), y = (dv ? (dv.plaza || dv.bed || !lift ? deckH(dv, x, z) : Math.max(deckH(dv, x, z), H(x, z))) : ridden(o, x, z, yAt(k, x, z, ut))) + st.lift + dy + (on ? 0 : bk + xl)
            + (overBulge && !on && !level && !steps ? Math.max(0, u0 < hw - 0.01 ? sag(x, z, x + sx * cr, z + sz * cr) : 0, u0 > 0.01 - hw ? sag(x, z, x - sx * cr, z - sz * cr) : 0) : 0);
          return [x, y, z, (mwUnder.has(r) ? u : u0) * sd];
        }),
      };
    });
    // The 5 m grid creases between the rows: a street's piece goes up by what still stands over it there.
    // (along the top of a wall the grid lets the outer lane hang down its face: no more than 15 in 100 below the middle)
    if (tight) rows.forEach((R, k) => { const m = H(S[k].x, S[k].z) + st.lift; if (!ons[k]) for (const q of R.v) if (q[1] < m - 1) q[1] = m - 0.15 * Math.hypot(q[0] - S[k].x, q[2] - S[k].z); });
    // (a motorway too round the Piedmont Ave deck, over the ground drawn under it, by at most 0.25 m a corner: its lanes'
    // 5 m triangles are level, but the grid still creases between them and grass showed through the shoulders; it keeps
    // 6 cm over the ground, as 2 cm still let the grass flicker through)
    const fit = tight || NEVER_LIFT.has(r.kind), up = fit ? rows.map((R) => R.v.map(() => 0)) : null, G = tight ? H : DK ? DK.low : T.heightAt;
    if (up) for (let k = 0; k + 1 < rows.length; k++) {
      const A = rows[k].v, B = rows[k + 1].v;
      if (!rows[k].inside || !rows[k + 1].inside || !(tight || (!r.bridge && nearArea(S[k].x, S[k].z)))) continue;
      if (DK && Math.max(S[k].x, S[k + 1].x) > RECT[2]) continue;   // (past downtown's grid, where the first run's deck is drawn, the rows lie on the cut's floor)
      const U = up[k], V = up[k + 1], cap = tight ? 9 : 0.25, lift = tight ? 0.02 : 0.06;
      fitPiece(A, B, U, V, G, lift, cap, WEST, WEST ? Math.max(0, Math.min(1, (S[k].x - RECT[0]) / 4)) : 0);
    }
    // (it comes and goes by 1 in 12)
    if (up) for (const d of [1, -1]) for (let k = d > 0 ? 1 : up.length - 2; k >= 0 && k < up.length; k += d) up[k].forEach((e, q) => { up[k][q] = Math.max(e, up[k - d][q] - Math.abs(S[k].s - S[k - d].s) / 12); });
    up?.forEach((U, k) => U.forEach((e, q) => { rows[k].v[q][1] += e; }));
    if (st.vehicle && !steps && !zebra) flats.push([LV.flat(rows, S, prof, ons, (x, z) => LV.gap(vehicles[storey].get(cellAt(x, z, VC)), r, x, z), bedded && !nearArea(S[0].x, S[0].z) ? 0.08 : 0.03, NEVER_LIFT.has(r.kind)), st.lift]);
    over = null;
    if (tight || level) for (let k = 0; k < S.length - 1; k++) {
      const a = S[k], b = S[k + 1];
      if (ons[k] || ons[k + 1] || !rows[k].inside) continue;
      let up = 0;   // only where the street does leave the ground
      const across = ({ v }, o) => [-1, 0, 1].map((e) => {   // left edge, centre, right edge
        const i = e < 0 ? 0 : e ? v.length - 2 : Math.max(0, prof.findIndex((q) => q[0] >= 0) - 1), [p, q] = [v[i], v[i + 1]], f = e ? (e + 1) / 2 : -prof[i][0] / (prof[i + 1][0] - prof[i][0]);
        const at = (j) => p[j] + (q[j] - p[j]) * f, y = at(1);
        up = Math.max(up, y - H(at(0), at(2)));
        return y;
      }), ya = across(rows[k], a), yb = across(rows[k + 1], b);
      if (up > 0.1) levelSegs.push([a.x, a.z, b.x, b.z, ya, yb, hw]);
    }
    // Steps: every row level, its height snapped up to whole 0.17 m risers from the lowest point, and each change of
    // height emitted twice (end of the tread below, then the riser) so the quads stand up as risers.
    if (steps) {
      let y0 = Infinity, prev = null;
      for (const R of rows) for (const q of R.v) y0 = Math.min(y0, q[1]);
      const out = [];
      for (const R of rows) {
        let top = -Infinity;
        R.v.forEach((q, i) => { if (!prof[i][1]) top = Math.max(top, q[1]); });
        const y = y0 + Math.ceil((top - y0) / RISE - 0.05) * RISE, at = (yy) => ({ ...R, v: R.v.map((q, i) => [q[0], yy + prof[i][1], q[2], q[3]]) });
        if (prev !== null && Math.abs(y - prev) > 0.01) out.push(at(prev));
        out.push(at(y));
        out[out.length - 1].y = y;
        prev = y;
      }
      // a row in the middle of a level run (same height both sides, not a corner) adds nothing
      rows = out.filter((R, k) => k === 0 || k === out.length - 1 || R.o.corner || R.y !== out[k - 1].y || R.y !== out[k + 1].y);
    }
    if (zebra) for (let k = 0; k < rows.length; k++) {   // whole bars, centred between the kerbs of each street crossed
      const a = k;
      while (rows[k]?.inside) k++;
      if (k === a) continue;
      const s1 = rows[a].o.s, s2 = rows[k - 1].o.s, n = Math.max(1, Math.floor((s2 - s1 + 1.2) / 1.8));
      for (let i = a; i < k; i++) rows[i].ph = (n % 2 ? 0.9 : 0) - (s1 + s2) / 2;
    }
    let lastB = null, prevBase = -1, lastAlt = false, lastMk = 0;
    const E = way && [];
    if (way) edges.set(r, E);
    const falls = (p, q, l) => p.some((a, i) => i < q.length && Math.abs(a[1] - q[i][1]) > 1.2 + 0.7 * l) || [p, q].some((v) => Math.max(...v.map((a) => a[1])) - Math.min(...v.map((a) => a[1])) > 1.2 + 0.4 * hw);
    const thinned = steps || r.footway === 'crossing' ? rows : thin(rows, (q) => (q.jf === 1 || lined) && q.box === undefined && !atSeam(q.o));
    for (let k = 0; k < thinned.length - 1; k++) {
      const A = thinned[k], B = thinned[k + 1];
      // (a walk that runs off the side of a deck ends there, and one that runs off the edge of the cut round Civic Center, z > 640)
      if (!A.inside || !B.inside || (!steps && ((DK && Math.abs(A.v[0][1] - B.v[0][1]) > 0.6 + 0.35 * (B.o.s - A.o.s)) || (!st.vehicle && A.o.z > 640 && falls(A.v, B.v, B.o.s - A.o.s))))) { lastB = null; continue; }
      if (way) { const n = prof.length - 1; if (E.length && E[E.length - 1][0] === A.o.s) E[E.length - 1][3] = true; else E.push([A.o.s, A.v[0], A.v[n], true]); E.push([B.o.s, B.v[0], B.v[n], false]); }
      const b = batch(blockOf((A.o.x + B.o.x) / 2, (A.o.z + B.o.z) / 2)), alt = boxes.some((q) => q[3] && Math.abs((A.o.s + B.o.s) / 2 - q[0]) < q[3]);   // in the box: the others' surface
      const emitRow = (R) => { const base = b.n; for (const q of R.v) vert(b, q[0], q[1], q[2], q[3], R.o.s + (R.ph ?? s0), hw, alt ? -code : code, way ? A.mk : R.jf, R.box ? 1.9 : st.layer, alt ? linCol(st.conc ? ASPHALT : CONCRETE) : R.col || col); return base; };
      const a0 = lastB === b && lastAlt === alt && (!way || lastMk === A.mk) ? prevBase : emitRow(A);
      if (lastB === b && a0 !== prevBase) twins.push([b, prevBase, a0, prof.length]);
      const b0 = emitRow(B);
      for (let q = 0; q < prof.length - 1; q++) {
        b.idx.push(a0 + q, a0 + q + 1, b0 + q, a0 + q + 1, b0 + q + 1, b0 + q); roadTris += 2;
        if (r.footway === 'crossing') paintQuads.push([b, a0 + q, a0 + q + 1, b0 + q, b0 + q + 1]);
        else if (st.vehicle && (A.jf < 1 || B.jf < 1)) streetQuads.push([b, a0 + q, a0 + q + 1, b0 + q, b0 + q + 1]);
        if ((A.box === false || B.box === false) && prof[q][1] === prof[q + 1][1]) boxQuads.push([b, a0 + q, a0 + q + 1, b0 + q, b0 + q + 1]);
      }
      lastB = b; prevBase = b0; lastAlt = alt; lastMk = A.mk;
    }
    if (st.cyc) cycleKit(r, st, rows, ons, cuts, s0, L);
    else if (bikeway) planters(S);
  }
  // Level streets and those that come up to a bridge stand clear of the ground: a lookup over their lanes for surfaceAt /
  // visibleAt / roadAt (feet and wheels find the ribbon itself, below). It stops 0.6 m short of
  // the kerbs, so a wall built up to the street's edge (connector.js's Williams St sidewalk) still sees the ground there.
  const levelCells = new Map(), LC = 16;
  for (const sg of levelSegs) {
    const [ax, az, bx, bz, , , hw] = sg;
    for (let i = Math.floor((Math.min(ax, bx) - hw) / LC); i <= Math.floor((Math.max(ax, bx) + hw) / LC); i++)
      for (let j = Math.floor((Math.min(az, bz) - hw) / LC); j <= Math.floor((Math.max(az, bz) + hw) / LC); j++) {
        const key = i * 100000 + j;
        if (!levelCells.has(key)) levelCells.set(key, []);
        levelCells.get(key).push(sg);
      }
  }
  for (const [k, l] of levelCells) levelCells.set(k, l.slice());   // (without the room to grow)
  const levelAt = (x, z, base) => {
    const c = levelCells.get(Math.floor(x / LC) * 100000 + Math.floor(z / LC));
    if (!c) return base;
    for (const [ax, az, bx, bz, ya, yb, hw] of c) {
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = ((x - ax) * dx + (z - az) * dz) / L2;
      const u = ((z - az) * dx - (x - ax) * dz) / Math.sqrt(L2) / hw, e = u < 0 ? 0 : 2, at = (y) => y[1] + (y[e] - y[1]) * Math.abs(u);
      if (t < 0 || t > 1 || Math.abs(u) * hw > hw - 0.6) continue;
      base = Math.max(base, at(ya) + (at(yb) - at(ya)) * t);
    }
    return base;
  };
  // The corners between the ribbons, at the ribbons' own heights along them, and the kerbs: one strip round every block,
  // along the ribbons' edges and round the corners. It drops to the street where a walk comes down to it, and towards drives.
  const wayOf = new Map([...ways.values()].map((w) => [w.r.id, w]));
  const onEdge = (w, side, a, b) => {   // the edge of way w from s = a to s = b, [x, y, z] each, as drawn (pieces where it is not)
    const E = edges.get(w.r) || [], out = [], lo = Math.min(a, b), hi = Math.max(a, b), i = side > 0 ? 2 : 1;
    let P = null;
    for (let k = 0; k + 1 < E.length; k++) {
      const p = E[k], q = E[k + 1];
      if (!p[3] || q[0] < lo || p[0] > hi) { P = null; continue; }
      const at = (s) => { const f = (s - p[0]) / (q[0] - p[0]); return [0, 1, 2].map((j) => p[i][j] + (q[i][j] - p[i][j]) * f); };
      if (!P) out.push((P = [at(Math.max(lo, p[0]))]));
      if (Math.min(hi, q[0]) - Math.max(lo, p[0]) > 0.01) P.push(at(Math.min(hi, q[0])));
    }
    if (a > b) { out.reverse(); for (const p of out) p.reverse(); }
    return out;
  };
  const ground0 = (x, z) => H(x, z) + 0.05;
  rim = 1;
  // line: [x, y, z] along the kerb, nx / nz at each: towards the block; h0, h1: whether the kerb stands at its ends.
  function kerb(line, norm, h0, h1) {
    const P = line.map(([x, y, z], i) => ({ x, y, z, n: norm[i], s: 0 }));
    for (let i = 1; i < P.length; i++) P[i].s = P[i - 1].s + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    for (let i = 1, k = 0; i < P.length - 1; i++) {   // points on the straight line between their neighbours are left out
      const a = P[k], c = P[i + 1], on = (b) => { const f = (b.s - a.s) / (c.s - a.s || 1); return Math.hypot(a.x + (c.x - a.x) * f - b.x, a.z + (c.z - a.z) * f - b.z) < 0.02 && Math.abs(a.y + (c.y - a.y) * f - b.y) < 0.015; };
      if (c.s - a.s < 24 && P.slice(k + 1, i + 1).every(on) && a.n[0] * c.n[0] + a.n[1] * c.n[1] > 0.995) P[i].out = true; else k = i;
    }
    P.splice(0, P.length, ...P.filter((q) => !q.out));
    const L = P[P.length - 1].s, dips = [];
    if (L < 0.05) return;
    if (!h0) dips.push([0, 0]);
    if (!h1) dips.push([L, 0]);
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1], rx = b.x - a.x, rz = b.z - a.z, l = b.s - a.s, seen = new Set();
      if (l < 1e-3) continue;
      for (let k = 0, m = Math.ceil(l / 10); k <= m; k++) for (const q of paths[storey].get(cellAt(a.x + (rx * k) / m, a.z + (rz * k) / m, PC)) || []) {
        if (seen.has(q)) continue;
        seen.add(q);
        let sx = q[2] - q[0], sz = q[3] - q[1];
        const sl = Math.hypot(sx, sz) || 1, den = rx * sz - rz * sx, sin = Math.abs(den) / l / sl;
        if (sin < 0.35) continue;
        const t = ((q[0] - a.x) * sz - (q[1] - a.z) * sx) / den, u = ((q[0] - a.x) * rz - (q[1] - a.z) * rx) / den, e = 1.5 / sl;
        if (t >= 0 && t <= 1 && u >= (q[6] ? -e : 0) && u <= (q[7] ? 1 + e : 1)) dips.push([a.s + t * l, q[4] / sin]);
      }
    }
    const up = (s) => { let v = 1; for (const [c, R] of dips) v = Math.min(v, (Math.abs(s - c) - R) / 1.2); return Math.max(0, v); };
    const at = P.map((q) => q.s), rows = [];
    for (const [c, R] of dips) for (const s of [c - R - 1.2, c - R, c + R, c + R + 1.2]) if (s > 0.05 && s < L - 0.05) at.push(s);
    at.sort((a, b) => a - b);
    for (let k = 0, i = 0; k < at.length; k++) {
      const s = at[k];
      if (k && s - rows[rows.length - 1].s < 0.04) continue;
      while (i < P.length - 2 && P[i + 1].s <= s) i++;
      const a = P[i], b = P[i + 1], f = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))), mix = (p, q) => p + (q - p) * f;
      const x = mix(a.x, b.x), y = mix(a.y, b.y), z = mix(a.z, b.z), nx = mix(a.n[0], b.n[0]), nz = mix(a.n[1], b.n[1]), ox = x + nx * 0.3, oz = z + nz * 0.3, t = y + CURB_H * up(s), g = H(ox, oz);
      const foot = y - 0.07 - g < (WEST ? 6 : 3) ? Math.min(y - 0.07, g - 0.02) : y - 0.07;   // down to the ground where the street stands clear of it
      rows.push({ s, x, z, n: [nx, nz], v: [[ox, foot, oz], [ox, t, oz], [x, t, z], [x, y - 0.01, z]] });
    }
    const row = (b, R) => { const n = b.n; R.v.forEach(([x, y, z], i) => vert(b, x, y, z, i < 2 ? 1.3 : 1.15, R.s, 1, T_ASPHALT + 8 * F_CURB, 1, 2, kerbCol)); return n; };
    for (let k = 0, lb = null, n0 = 0; k + 1 < rows.length; k++) {
      const A = rows[k], B = rows[k + 1], b = batch(blockOf((A.x + B.x) / 2, (A.z + B.z) / 2)), a0 = b === lb ? n0 : row(b, A), b0 = row(b, B), left = (B.x - A.x) * A.n[1] - (B.z - A.z) * A.n[0] < 0;
      for (let q = 0; q < 3; q++) if (left) b.idx.push(a0 + q, a0 + q + 1, b0 + q, a0 + q + 1, b0 + q + 1, b0 + q); else b.idx.push(a0 + q, b0 + q, a0 + q + 1, a0 + q + 1, b0 + q, b0 + q + 1);
      roadTris += 6; lb = b; n0 = b0;
    }
  }
  const kerbCol = linCol(ASPHALT), normals = (P, sg) => P.map((_, i) => {   // to the right of a line (sg 1) or to its left, mitred
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(P.length - 1, i + 1)];
    let x = 0, z = 0;
    for (const [p, q] of [[a, b], [b, c]]) { const l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (l > 1e-4) { x += (q[0] - p[0]) / l; z += (q[2] - p[2]) / l; } }
    const l = Math.hypot(x, z) || 1, m = Math.min(1.5, 2 / l) * sg;
    return [(-z / l) * (i && i < P.length - 1 ? m : sg), (x / l) * (i && i < P.length - 1 ? m : sg)];
  });
  const standing = new Set();   // where a run's end goes on round a corner: 'way|side|s'
  for (const c of shape.corners) {
    if (due()) await rest();
    const { wa, wb, C } = c, kb = wa.kerb && wb.kerb;
    if (!inFine(C[0], C[1], 2)) continue;
    storey = wa.r.low && wb.r.low ? 1 : 0;
    const A = c.sa ? onEdge(wa, c.sa, c.ca, c.ta)[0] : c.A.map(([x, z]) => [x, ground0(x, z), z]), B = c.sb ? onEdge(wb, c.sb, c.cb, c.tb)[0] : c.B.map(([x, z]) => [x, ground0(x, z), z]);
    if (!A || !B) continue;
    const a = A[A.length - 1], b = B[B.length - 1], B0 = B[0][1], n = c.arc.length - 1, off = [a, b].map((q) => q[1] - ground0(q[0], q[2])), on = Math.max(...off.map(Math.abs)) < 0.6;
    const arc = c.arc.map(([x, z], i) => [x, on ? ground0(x, z) + off[0] + ((off[1] - off[0]) * i) / n : a[1] + ((b[1] - a[1]) * i) / n, z]);
    arc[0] = a; arc[n] = b;
    const ring = [...A.slice(1), ...arc.slice(1, -1), ...(Math.hypot(B[0][0] - C[0], B[0][2] - C[1]) > 0.05 ? B : B.slice(1)).reverse()], mid = [C[0], Math.max(A[0][1], B0), C[1]];
    const on0 = WEST && blockOf(C[0], C[1]) < 0 && ring.find((p) => p[2] > RECT[1]) || [C[0], 0, C[1]];   // (a corner over the edge is the region's)
    const bt = batch(blockOf(on0[0], on0[2])), col = linCol(styles.get(wa.r).col === styles.get(wb.r).col ? styles.get(wa.r).col : ASPHALT), base = bt.n, put = ([x, y, z]) => vert(bt, x, y, z, 0, 0, 0, T_ASPHALT, 0, 2, col);
    for (let i = 0; i + 1 < ring.length; i++) for (const [f, g] of [[0.33, 0.33], [0.5, 0.25], [0.25, 0.5], [0.15, 0.45], [0.15, 0.1]]) {   // (f: of the middle)
      const p = ring[i], q = ring[i + 1], at = (j) => mid[j] * f + p[j] * g + q[j] * (1 - f - g), e = H(at(0), at(2)) + 0.02 - at(1);
      if (e > 0 && e < 0.6) { mid[1] += e; if (i) p[1] += e; if (i + 2 < ring.length) q[1] += e; }
    }
    put(mid); ring.forEach(put);
    for (let i = 0; i + 1 < ring.length; i++) {
      const p = ring[i], q = ring[i + 1], up = (p[2] - mid[2]) * (q[0] - mid[0]) - (p[0] - mid[0]) * (q[2] - mid[2]) > 0;
      bt.idx.push(base, base + 1 + (up ? i : i + 1), base + 1 + (up ? i + 1 : i)); roadTris++;
      streetQuads.push([bt, base, base + 1 + i, base + 2 + i, base + 2 + i]);
    }
    // (the ribbons' own rows, and what lifts them over a walk, leave hairlines along that edge)
    const O = c.arc[n >> 1], hem = (P) => { for (let i = 0; i + 1 < P.length; i++) {
      const [p, q] = [P[i], P[i + 1]], l = Math.hypot(q[0] - p[0], q[2] - p[2]);
      if (l < 0.05) continue;
      let x = -(q[2] - p[2]) / l, z = (q[0] - p[0]) / l;
      if (x * (O[0] - p[0]) + z * (O[1] - p[2]) > 0) { x = -x; z = -z; }
      const b = bt.n, w = 0.35, V = [[p, -0.12], [q, -0.12], [p, w], [q, w]];
      for (const [v, o] of V) put([v[0] + x * o, v[1] - (o > 0 ? 0.02 : 0.008), v[2] + z * o]);
      const up = (V[1][0][0] - p[0]) * z - (V[1][0][2] - p[2]) * x < 0;
      bt.idx.push(...(up ? [b, b + 1, b + 2, b + 1, b + 3, b + 2] : [b, b + 2, b + 1, b + 1, b + 2, b + 3])); roadTris += 2;
    } };
    hem(A); hem(B);
    if (wa.kerb || wb.kerb) kerb(arc, c.arc.map(([x, z]) => [(c.O[0] - x) / c.R, (c.O[1] - z) / c.R]), wa.kerb, wb.kerb);
    if (wa.kerb) standing.add(`${wa.r.id}|${c.sa}|${c.ta.toFixed(2)}`);
    if (wb.kerb) standing.add(`${wb.r.id}|${c.sb}|${c.tb.toFixed(2)}`);
  }
  for (const q of shape.runs) {
    if (due()) await rest();
    if (!q.w.kerb) continue;
    storey = q.w.r.low ? 1 : 0;
    const stands = (s) => standing.has(`${q.w.r.id}|${q.side}|${s.toFixed(2)}`) || (s < 0.1 && q.w.end[0].mate) || (s > q.w.L - 0.1 && q.w.end[1].mate) || (q.side && !q.w.end[s > 1 ? 1 : 0].mate && (s < 0.1 || s > q.w.L - 0.1));
    if (!q.side) {   // the end of a street
      const p = q.w.r.pts, e = q.a < 1 ? 0 : p.length - 2;
      if (!inFine(q.P[0][0], q.P[0][1], 4) || mouths.has(nodeKey(p[e], p[e + 1]))) continue;
      const P = [q.P[0], q.P[q.P.length - 1]], l = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), dx = (P[1][0] - P[0][0]) / l, dz = (P[1][1] - P[0][1]) / l;
      kerb([[P[0][0] - dx * 0.3, ground0(...P[0]), P[0][1] - dz * 0.3], [P[1][0] + dx * 0.3, ground0(...P[1]), P[1][1] + dz * 0.3]], [[-dz, dx], [-dz, dx]], true, true);
      continue;
    }
    const L = onEdge(q.w, q.side, q.a, q.b);
    L.forEach((l, i) => { if (l.length > 1) kerb(l, normals(l, q.side), i > 0 || stands(q.a), i < L.length - 1 || stands(q.b)); });
  }
  const fill = (h, y, T, col, layer) => {
    const V = h.map(([x, z]) => new THREE.Vector2(x, z)), [x, z] = h[0];
    if (!inFine(x, z, 2)) return;
    const b = batch(blockOf(x, z)), n = b.n;
    for (const [x, z] of h) vert(b, x, y(x, z), z, 0, 0, 0, T, 0, layer, col);
    for (const t of THREE.ShapeUtils.triangulateShape(V, [])) { const [p, q, r] = t.map((i) => V[i]), up = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) < 0; b.idx.push(n + t[0], n + t[up ? 1 : 2], n + t[up ? 2 : 1]); roadTris++; }
  };
  // A median of paint: at the drawn heights of the streets' edges round it, with a hem under them. No edge over 1.5 m, so that
  // the ground does not stand up through it.
  const pave = (h) => {
    if (!inFine(...h[0], 2)) return;
    const clear = ([x, y, z], up = 0.03) => [x, Math.max(y, H(x, z) + up), z];
    const R = h.flatMap(([x, z], i) => { const [w, side, a, b] = h.paint[i], L = side ? onEdge(w, side, a, b).flat() : []; return L.length && h.paint.at(i - 1)[0] === w ? L : [[x, H(x, z), z], ...L]; });   // the edges as drawn, and the tips between two streets
    const P = R.flatMap((p, i) => { const q = R[(i + 1) % R.length], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.ceil(l / 1.5); return l < 0.05 ? [] : Array.from({ length: n }, (_, k) => clear(p.map((v, j) => v + ((q[j] - v) * k) / n))); });
    if (P.length < 3) return;
    const b = batch(blockOf(...h[0])), N = normals([P[P.length - 1], ...P, P[0]], -1).slice(1, -1), at = new Map(), put = ([x, y, z]) => vert(b, x, y, z, 0, 0, 0, T_ASPHALT, 0, 2, kerbCol);
    const id = (p) => { const k = `${p[0].toFixed(3)},${p[2].toFixed(3)}`; if (!at.has(k)) { at.set(k, b.n); put(p); } return at.get(k); };
    const tri = (p, q, r) => {   // each long side is halved, the same way from both its sides
      const V = [p, q, r], m = V.map((a, i) => { const c = V[(i + 1) % 3]; if (Math.hypot(a[0] - c[0], a[2] - c[2]) <= 1.51) return null; const x = (a[0] + c[0]) / 2, z = (a[2] + c[2]) / 2; return [x, ground0(x, z), z]; }), k = m.findIndex(Boolean);
      if (k < 0) { const up = (q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0]) < 0; b.idx.push(id(p), id(up ? q : r), id(up ? r : q)); roadTris++; return; }
      const [A, B, C] = [0, 1, 2].map((i) => V[(k + i) % 3]), [ab, bc, ca] = [0, 1, 2].map((i) => m[(k + i) % 3]);
      if (bc && ca) { tri(A, ab, ca); tri(ab, B, bc); tri(bc, C, ca); tri(ab, bc, ca); } else if (bc) { tri(ab, B, bc); tri(A, ab, bc); tri(A, bc, C); } else if (ca) { tri(A, ab, ca); tri(ab, B, C); tri(ab, C, ca); } else { tri(A, ab, C); tri(ab, B, C); }
    };
    for (const t of THREE.ShapeUtils.triangulateShape(P.map(([x, , z]) => new THREE.Vector2(x, z)), [])) tri(...t.map((i) => P[i]));
    const hem = b.n;
    P.forEach(([x, y, z], i) => { put([x - N[i][0] * 0.1, y - 0.01, z - N[i][1] * 0.1]); put(clear([x + N[i][0] * 0.8, y - 0.02, z + N[i][1] * 0.8], 0.01)); });
    P.forEach((_, i) => { const [a, c] = [hem + i * 2, hem + ((i + 1) % P.length) * 2]; b.idx.push(a, a + 1, c, a + 1, c + 1, c); roadTris += 2; });
  };
  const dense = (h) => h.flatMap(([x, z], i) => { const [a, b] = h[(i + 1) % h.length], n = Math.max(1, Math.ceil(Math.hypot(a - x, b - z) / 3)); return Array.from({ length: n }, (_, k) => [x + ((a - x) * k) / n, z + ((b - z) * k) / n]); });   // a point every 3 m round it
  for (const h of shape.holes) { if (due()) await rest(); if (h.paint) pave(h); else fill(h, ground0, T_ASPHALT, kerbCol, 2); }   // blocks too small to stand
  const capCol = linCol('#BDB7AA');   // medians and islands too narrow for grass: concrete between the kerbs
  for (const h of shape.isles) {
    if (due()) await rest();
    const P = dense(h);
    const low = WEST && P.filter(([x, z]) => deckAt(x, z)).length < 0.8 * P.length;   // (a median that runs on under a bridge)
    fill(P, (x, z) => { const d = !low && deckAt(x, z); return (d ? deckH(d, x, z) : H(x, z)) + CURB_H + 0.03; }, T_PLAIN, capCol, 1.9);
  }
  for (const [x0, z0, x1, z1, w] of ISLES) {
    const L = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / L, tz = (z1 - z0) / L, R = w / 2, n = Math.ceil(L / 3), P = [], y = (x, z) => H(x, z) + CURB_H + 0.05;
    if (!inFine(x0, z0, 2)) continue;
    for (const k of [1, -1]) {   // along one side and round the tip, then back along the other
      const [ax, az] = k > 0 ? [x0, z0] : [x1, z1];
      for (let i = 0; i < n; i++) P.push([ax + k * (tx * (R + ((L - w) * i) / n) - tz * R), az + k * (tz * (R + ((L - w) * i) / n) + tx * R)]);
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 6, f = L - R + R * Math.sin(a), o = R * Math.cos(a); P.push([ax + k * (tx * f - tz * o), az + k * (tz * f + tx * o)]); }
    }
    fill(P, y, T_PLAIN, capCol, 1.9);
    P.forEach(([x, z], i) => { const [a, b] = P[(i + 1) % P.length]; quad3(batch(blockOf(x, z)), [x, H(x, z) - 0.1, z], [a, H(a, b) - 0.1, b], [a, y(a, b), b], [x, y(x, z), z], [(x + a) / 2 - (x0 + x1) / 2, 0, (z + b) / 2 - (z0 + z1) / 2], '#8E8A80'); });
  }
  storey = 0;
  // ---- paint on top of the ribbons, in their batches (no extra draw calls)
  const SURF = (x, z) => { const d = deckAt(x, z); return d && d.plaza ? deckH(d, x, z) : H(x, z); };
  // A painted quad a0 a1 b0 b1 (points [x, z]; b after a).
  function paint4(q, col, list = paintQuads, layer = 3.1, lift = 0.07) {
    const b = batch(blockOf(q[0][0], q[0][1])), n = b.n, c = linCol(col), [A, B, D] = q;
    if (DK && !storey) over = onMiddle((q[0][0] + q[3][0]) / 2, (q[0][1] + q[3][1]) / 2);
    for (const [x, z] of q) vert(b, x, SURF(x, z) + lift, z, 0, 0, 1, T_PLAIN, 1, layer, c);
    over = null;
    if ((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) < 0) b.idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); else b.idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    roadTris += 2;
    list.push([b, n, n + 1, n + 2, n + 3]);
  }
  function strip(x0, z0, x1, z1, w, col, list = paintQuads, layer = 3.1, lift = 0.07) {
    const L = Math.hypot(x1 - x0, z1 - z0) || 1, tx = (x1 - x0) / L, tz = (z1 - z0) / L, n = Math.ceil(L / (w > 0.4 ? 0.75 : 1.5)), m = Math.ceil(w / 2);
    const b = batch(blockOf(x0, z0)), c = linCol(col), V = [];   // its pieces share their corners: raised (raiseOver), they stay one
    const at = (i, j) => (V[i * (m + 1) + j] ??= (() => { const s = (L * i) / n, u = w * (j / m - 0.5), x = x0 + tx * s - tz * u, z = z0 + tz * s + tx * u; vert(b, x, SURF(x, z) + lift, z, 0, 0, 1, T_PLAIN, 1, layer, c); return b.n - 1; })());
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const s = (L * (i + 0.5)) / n, u = w * ((j + 0.5) / m - 0.5);
      if (DK && !storey) over = onMiddle(x0 + tx * s - tz * u, z0 + tz * s + tx * u);
      const q = [at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)];
      over = null;
      b.idx.push(q[0], q[1], q[2], q[1], q[3], q[2]); roadTris += 2;
      list.push([b, ...q]);
    }
  }
  for (const q of STRIPS) strip(...q);
  // The point s metres along way r, u metres right of its centreline (squeezed where the street tapers), and its tangent.
  function onWay(r, s, u) {
    const p = r.pts, L = lenOf(p);
    let i = 0, d = Math.max(0, Math.min(L, s)), l = 0;
    for (; i + 3 < p.length; i += 2) { l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (d <= l || i + 5 >= p.length) break; d -= l; }
    const tx = (p[i + 2] - p[i]) / l, tz = (p[i + 3] - p[i + 1]) / l, v = across(ways.get(r), s, u);
    return [p[i] + tx * d - tz * v, p[i + 1] + tz * d + tx * v, tx, tz];
  }
  // A drawing in a local frame: at (x, z), f metres along (fx, fz) and o to its right; segs [o0, f0, o1, f1, width].
  const glyph = (x, z, fx, fz, segs, col, list, layer) => {
    const P = (o, f) => [x + fx * f - fz * o, z + fz * f + fx * o];
    for (const g of segs) if (g.length === 6) { const a = P(g[0], g[1]), b = P(g[2], g[3]), c = P(g[4], g[5]); paint4([a, b, c, c], col, list, layer); }   // a triangle
      else strip(...P(g[0], g[1]), ...P(g[2], g[3]), g[4], col, list, layer);
  };
  const bare1 = (x, z, fx, fz) => [-0.2, 1.25, 2.7].every((f) => [-0.5, 0.5].every((o) => shape.at(x + fx * f - fz * o, z + fz * f + fx * o))) && !(paths[storey].get(cellAt(x + fx * 1.25, z + fz * 1.25, PC)) || []).some((q) => q[8].T === T_ZEBRA && !q[8].hide && distToLine(x + fx * 1.25, z + fz * 1.25, q) < XW + 1.6);   // a drawing 2.5 m long fits there
  // Turn arrows, 2.5 m long, tail at 0: straight, left, right and their combinations.
  const ARROW = (k) => {
    const t = k.includes('t'), o = [], y = t ? 0.9 : 1.6;
    o.push([0, 0, 0, t ? 1.6 : y + 0.08, 0.15]);
    if (t) o.push([-0.27, 1.6, 0.27, 1.6, 0, 2.5]);
    for (const [c, g] of [['l', -1], ['u', -1], ['r', 1]]) if (k.includes(c)) o.push([0, y, g * 0.34, y, 0.16], [g * 0.32, y - 0.4, g * 0.32, y + 0.4, g * 0.75, y]);
    return o;
  };
  // Stop bars: 0.5 m white, across the travel lanes, parallel to a skewed crosswalk. Painted like crosswalk edge lines
  // (T_ZEBRA rails filling a 0.5 m strip).
  let stopBars = 0, arrows = 0;
  const wc = linCol(WHITE), barCode = T_ZEBRA + 8 * (F_EDGE | F_CURB);
  for (const A of approaches) {
    const { x: cx, z: cz, tx, tz, dk, rx, rz, sk, l: u0, r: u1 } = A, Y = (x, z) => (dk ? deckH(dk, x, z) : H(x, z)) + 0.08;
    const ax2 = rz, az2 = -rx;   // along the travel, square to the bar
    if (u1 - u0 < 1) continue;
    for (const [a0, a1] of A.bikes ? [[u0, A.bikes[1]], [A.bikes[2], u1]] : [[u0, u1]]) {
      const b = batch(blockOf(cx, cz)), base = b.n, J = Math.ceil((a1 - a0) / 3);
      for (let j = 0; j <= J; j++) {
        const u = a0 + ((a1 - a0) * j) / J;
        for (const k of [-0.25, 0.25]) { const x = cx + rx * u * sk + ax2 * k, z = cz + rz * u * sk + az2 * k; vert(b, x, Y(x, z), z, k, u, 0.25, barCode, 1, 3.2, wc); }
      }
      for (let j = 0; j < J; j++) { const a = base + j * 2; b.idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); roadTris += 4; paintQuads.push([b, a, a + 1, a + 2, a + 3]); }
    }
    stopBars++;
    // turn arrows: tips 3 m before the bar, and again 20 m back on a way over 35 m
    if (!W.marks) for (const back of [5.75, 25.75]) {
      const a = A.d + back, g = A.legs.filter((q) => q.a <= a - 2.5).pop();
      if (!g || a > g.a + lenOf(g.r.pts) - 2 || (back > 20 && lenOf(g.r.pts) < 35)) continue;
      const { c, codes } = layout(g), [x, z, dx, dz] = onWay(g.r, g.s + g.ds * (a - g.a), 0), f = -g.ds;
      codes.forEach((k, i) => {
        if (!/[ltru]/.test(k)) return;
        const o = across(ways.get(g.r), g.s + g.ds * (a - g.a), c[i] * f) * f;
        if (!bare1(x - dz * f * o, z + dx * f * o, dx * f, dz * f)) return;
        glyph(x - dz * f * o, z + dx * f * o, dx * f, dz * f, ARROW(k), WHITE); arrows++;
      });
    }
    // green for the 15 m before a signal on West Peachtree's protected lane, with a bike symbol
    if (A.signal && A.legs[0].st.cyc === 3 && /^West Peachtree/.test(A.legs[0].r.name)) {
      const g = A.legs[0], len = Math.min(15, lenOf(g.r.pts) - A.d - 1), lag = 0.35 - (rx * tx + rz * tz) * sk * (g.st.hw - 0.95), at = (q) => onWay(g.r, g.s - A.d - lag - q, g.st.hw - 0.95);   // lag: the bar there, on a skewed crosswalk
      for (let q = 0; q + 1 < len; q += 3) { const [ax, az] = at(Math.min(len, q + 3)), [bx, bz] = at(q); strip(ax, az, bx, bz, 1.7, GREEN); }
      if (len > 8) { const [x, z, dx, dz] = at(7); glyph(x, z, dx, dz, BIKE_GLYPH, WHITE, topQuads, 3.3); }
    }
  }
  for (const q of W.marks || []) {   // downtown's arrows where the city found them
    const dx = Math.sin(q.a), dz = -Math.cos(q.a), bike = q.k === 'b';
    if (due()) await rest();
    if (inFine(q.x, q.z, 2) && bare1(q.x - dx * 1.2, q.z - dz * 1.2, dx, dz)) glyph(q.x - dx * 1.2, q.z - dz * 1.2, dx, dz, bike ? BIKE_GLYPH : ARROW({ x: 'tr', y: 'tl', z: 'lr', w: 'tlr' }[q.k] || q.k), WHITE, ...(bike ? [topQuads, 3.3] : []));
    arrows++;
  }
  for (const r of drawn) {
    if (due()) await rest();
    const st = styles.get(r), hat = HATCH[r.id], tb = TABLES[r.id];
    if (hat && st) {   // diagonals between the centre line and a line that runs in to it at the tip
      const [s0, s1, f] = hat, { uc, lw } = centre(st), E = (s) => (lw - 0.25) * Math.max(0, (s1 - s) / (s1 - s0));
      const at = (s, o) => onWay(r, s, uc + f * (0.2 + o)), line = (a, b, w) => strip(a[0], a[1], b[0], b[1], w, YELLOW), k = Math.sign(s1 - s0);
      for (let s = s0; (s1 - s) * k > 0.5; s += k * 3) line(at(s, E(s)), at(s + k * Math.min(3, Math.abs(s1 - s)), E(s + k * Math.min(3, Math.abs(s1 - s)))), 0.12);
      for (let s = s0 + k; (s1 - s) * k > 3; s += k * 3.5) line(at(s, E(s)), at(s - k * E(s) * 0.7, 0), 0.25);
    }
    const X = [];
    if (st?.vehicle && r.medL) pathCuts(r.pts, X, true);
    if (st?.vehicle && r.medL) for (let s = 2.3, L = lenOf(r.pts); s < L; s += 4.6) {   // the hatched median at its left, out to the other half
      const other = (u) => shape.at(...onWay(r, s, u).slice(0, 2), (w) => w.r !== r, false);
      if (other(r.medL - st.hw) || X.some(([c, R]) => Math.abs(s - c) < R + r.medL / 2) || ISLES.some((q) => distToLine(...onWay(r, s, -st.hw).slice(0, 2), q) < r.medL)) continue;
      let e = -st.hw;
      while (e > -st.hw - 5 && !other(e)) e -= 0.25;
      const A = onWay(r, s + r.medL / 2, r.medL - st.hw + 0.1), B = onWay(r, s - r.medL / 2 + st.hw + e, e);
      strip(A[0], A[1], B[0], B[1], 0.45, YELLOW);
    }
    if (tb && st) {   // a brick table between the kerb and the cycle track, ramped ends, and the crosswalk over the track
      const e = st.hw - st.inR, side = [[-2.9, 0], [-1.7, 0.09], [1.7, 0.09], [2.9, 0]];
      for (let k = 0; k < 3; k++) for (let u = -st.hw; u < e - 0.1; u += 1.1) {
        const u1 = Math.min(e, u + 1.1), [[a, ya], [c, yc]] = [side[k], side[k + 1]], q = [[a, u, ya], [a, u1, ya], [c, u, yc], [c, u1, yc]];
        const b = batch(blockOf(...onWay(r, tb, 0))), n = b.n, cc = linCol(k === 1 ? '#9C5B45' : WHITE);
        for (const [ds, o, y] of q) { const [x, z] = onWay(r, tb + ds, o); vert(b, x, H(x, z) + 0.07 + y, z, o, ds + 5, 99, k === 1 ? T_BRICK : T_PLAIN, 1, 3.1, cc); }
        b.idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); roadTris += 2;
      }
      for (const ct of [0.5, 1.2, 1.9, 2.6]) { const [x0, z0] = onWay(r, tb - 1.5, st.hw - ct), [x1, z1] = onWay(r, tb + 1.5, st.hw - ct); strip(x0, z0, x1, z1, 0.35, WHITE); }
    }
  }
  for (const [flat, angle, pitch, w, col] of GORES) {   // bars across a hatched patch
    const ring = Array.from({ length: flat.length / 2 }, (_, i) => flat.slice(i * 2, i * 2 + 2));
    const c = Math.cos((angle * Math.PI) / 180), s = Math.sin((angle * Math.PI) / 180), P = ring.map(([x, z]) => [x * c + z * s, z * c - x * s]), o = P.map((p) => p[1]);   // along the bars, across them
    if (!inFine(...ring[0], 2)) continue;
    for (let v = Math.min(...o) + pitch / 2; v < Math.max(...o); v += pitch) {
      const X = P.flatMap(([a, b], i) => { const [d, e] = P[(i + 1) % P.length]; return b > v !== e > v ? [a + ((d - a) * (v - b)) / (e - b)] : []; }).sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) strip(X[i] * c - v * s, X[i] * s + v * c, X[i + 1] * c - v * s, X[i + 1] * s + v * c, w, col);
    }
    if (col === YELLOW) ring.forEach((a, i) => strip(...a, ...ring[(i + 1) % ring.length], 0.12, col));
  }
  // Ponce de Leon Avenue's bike lanes are green where drives and side streets cross them (the city's striping survey, 2024).
  if (REG?.key === 'eastside') {
    const key = (x, z) => `${Math.round(x * 5)},${Math.round(z * 5)}`, ends = new Map();
    for (const q of RD) if (/^(service|residential|tertiary|unclassified)$/.test(q.kind)) { const p = q.pts; for (let i = 0; i < p.length; i += 2) { const k = key(p[i], p[i + 1]); if (!ends.has(k)) ends.set(k, []); for (const j of [i - 2, i + 2]) if (j >= 0 && j < p.length) ends.get(k).push(p[j], p[j + 1]); } }
    for (const r of drawn) if (r.bike && /^Ponce de Leon Avenue/.test(r.name)) {
      const p = r.pts, hw = styles.get(r).hw, L = lenOf(p);
      for (let i = 0, d = 0; i < p.length; i += 2) {
        if (i) d += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
        const e = ends.get(key(p[i], p[i + 1])) || [], [, , tx, tz] = onWay(r, d, 0), done = new Set();
        for (let k = 0; k < e.length; k += 2) {
          const f = Math.sign((e[k + 1] - p[i + 1]) * tx - (e[k] - p[i]) * tz);   // the right is 1
          if (!f || done.has(f) || !(r.bike & (f > 0 ? 2 : 1))) continue;
          done.add(f);
          for (let q = Math.max(0.2, d - 5); q < Math.min(L - 0.9, d + 5); q += 1.4) { const [ax, az] = onWay(r, q, f * (hw - 0.85)), [bx, bz] = onWay(r, q + 0.7, f * (hw - 0.85)); strip(ax, az, bx, bz, 1.3, GREEN); }
        }
      }
    }
  }
  for (const [x, z, tx, tz] of bikeGreen) glyph(x, z, tx, tz, BIKE_GLYPH, WHITE, topQuads, 3.3);
  for (const r of drawn) if (TRACK[r.name] && styles.get(r)?.cyc) for (const [a, b] of kerbed(r, styles.get(r))) for (let s = a + 8; s < b - 12; s += 45) for (const f of [1, -1]) {   // its riders: a bike, then an arrow
    const { cyc, hw } = styles.get(r), u = (cyc === 1 ? 1.5 - hw : hw - 1.5) + f * 0.75, [x, z, tx, tz] = onWay(r, s + f * 2, u), [X, Z] = onWay(r, s + f * 5.5, u);
    glyph(x, z, tx * f, tz * f, BIKE_GLYPH, WHITE); glyph(X, Z, tx * f, tz * f, ARROW('t'), WHITE);
  }
  // The two-way track before each junction and crossing: short bars from both edges, and SLOW for the riders coming to it.
  for (const [r, M, L] of trackCuts) {
    const { cyc, hw } = styles.get(r), U = (ct) => (cyc === 1 ? ct - hw : hw - ct), dashAt = (s, ct) => strip(...onWay(r, s, U(ct - 0.25)).slice(0, 2), ...onWay(r, s, U(ct + 0.25)).slice(0, 2), 0.12, WHITE);
    M.forEach((q, i) => {
      for (const [e, f, room] of [[q[0], 1, q[0] - (i ? M[i - 1][1] : 0)], [q[1], -1, (i + 1 < M.length ? M[i + 1][0] : L) - q[1]]]) {   // f: the way its riders go
        if (room > 9) for (let j = 0; j < 4; j++) for (const ct of [0.4, 2.6]) dashAt(e - f * (1.5 + j * 1.5), ct);
        if (room < 16) continue;
        const [x, z, tx, tz] = onWay(r, e - f * 11, U(1.5) + f * 0.75);
        [...'SLOW'].forEach((c, n) => { const g = GLYPH[c], segs = []; for (let a = 0; a + 3 < g.length; a += 2) segs.push([g[a] * 0.13 + n * 0.35 - 0.66, g[a + 1] * 0.33, g[a + 2] * 0.13 + n * 0.35 - 0.66, g[a + 3] * 0.33, 0.09]); glyph(x, z, tx * f, tz * f, segs, WHITE); });
      }
    });
  }
  const onShow = (quads) => (REG ? quads.filter(([b]) => b !== batches.get(-1)) : quads);
  await raiseOver(batches.values(), onShow(streetQuads), 1, 1.5, wideB, { due, rest });   // streets and drives over the walks they cross
  for (const [{ pos }, a, b, n] of twins) for (let k = 0; k < n; k++) { const i = (a + k) * 3 + 1, j = (b + k) * 3 + 1; pos[i] = pos[j] = Math.max(pos[i], pos[j]); }   // a row drawn twice (its marks change there) stays one
  await raiseOver(batches.values(), onShow(boxQuads), 1.85, 1.95, wideB, { due, rest });  // the junction box over the streets of the other surface
  await raiseOver(batches.values(), onShow(paintQuads), 1.8, 3, wideB, { due, rest });    // then paint over the streets
  await raiseOver(batches.values(), onShow(topQuads), 1, 3.15, wideB, { due, rest });     // and symbols over green paint
  const toMesh = async (b, name) => {
    const g = await roadGeometry([b], { due, rest });
    if (due()) await rest();
    g.setIndex(new THREE.BufferAttribute(b.n < 65536 ? new Uint16Array(b.idx) : new Uint32Array(b.idx), 1));
    g.computeBoundingSphere();
    freeAfterUpload(g, ctx.shelf?.keep);
    const m = new THREE.Mesh(g, roadMat);
    m.name = name;
    return m;
  };
  // Rail beds: a 3 m ribbon per track (the 2.6 m sleepers; the cover paint has the 6 m ballast bed, and tracks 4 m apart
  // do not overlap) in the road batches (no extra draw calls), T_LOOSE ballast with F_CENTER, which ROAD_MAIN reads as
  // sleepers and two rails. 3 cm over the ground, so street ribbons (5 cm) cover it at level crossings, plus 0-8 mm per
  // track so turnouts where two ribbons do overlap do not z-fight; on the grassy lids (North Ave) and on a rail
  // bridge's own deck, 3 cm over the deck. Not under wm_king_plow's own raised beds (KP_BEDS) past their first 3 m.
  // Outside the fine region the cover paint stands in.
  {
    const RAIL = T_LOOSE + 8 * F_CENTER, cBal = linCol(COVER.ballast[0]), U = [-1.5, -0.5, 0.5, 1.5];
    // lift a vertex by how far the ground halfway to a neighbour stands over the straight line between them
    const sag = (ax, az, bx, bz) => Math.max(0, H((ax + bx) / 2, (az + bz) / 2) - (H(ax, az) + H(bx, bz)) / 2);
    storey = 1;
    RAILS.forEach((r, ri) => {
      if (REG && !roadIn(r)) return;
      const S = resample(r.pts, 3), lift = 0.03 + (ri % 3) * 0.004;
      // any rail bridge's deck carries the rails on it: it runs on to its rims over the approach tracks (other ways)
      // ponytail: a rail passing under another rail bridge would ride it too; none in the data
      const deckOf = (x, z) => { const d = deckAt(x, z); return d && ((d.kind === 'lid' && !d.plaza) || d.src.has(r.id) || d.rail) ? d : null; };
      const rows = S.map((o) => ({ o, ok: inFine(o.x, o.z, 2), kp: inRing(o.x, o.z, KP_BEDS), v: U.map((u) => [o.x - o.tz * u * o.m, o.z + o.tx * u * o.m]) }));
      let lastB = null, prevBase = -1;
      const emit = (b, R, k) => {
        const base = b.n;
        R.v.forEach(([x, z], i) => {
          const dk = deckOf(x, z);
          if (dk) { vert(b, x, deckH(dk, x, z) + lift, z, U[i], R.o.s, 3, RAIL, 1, 0.5, cBal); return; }   // (decks are planar: no sag)
          let e = 0;
          for (const q of [rows[k - 1], rows[k + 1]]) if (q) e = Math.max(e, sag(x, z, q.v[i][0], q.v[i][1]));
          for (const j of [i - 1, i + 1]) if (R.v[j]) e = Math.max(e, sag(x, z, R.v[j][0], R.v[j][1]));
          vert(b, x, H(x, z) + lift + e, z, U[i], R.o.s, 3, RAIL, 1, 0.5, cBal);
        });
        return base;
      };
      for (let k = 0; k + 1 < rows.length; k++) {
        const A = rows[k], B = rows[k + 1];
        if (!A.ok || !B.ok || (A.kp && B.kp)) { lastB = null; continue; }   // one row runs on under the raised bed's end
        const b = batch(blockOf((A.o.x + B.o.x) / 2, (A.o.z + B.o.z) / 2));
        const a0 = lastB === b ? prevBase : emit(b, A, k), b0 = emit(b, B, k + 1);
        for (let q = 0; q < U.length - 1; q++) { b.idx.push(a0 + q, a0 + q + 1, b0 + q, a0 + q + 1, b0 + q + 1, b0 + q); roadTris += 2; }
        lastB = b; prevBase = b0;
      }
    });
    storey = 0;
  }
  if (REG) batches.delete(-1);
  if (due()) await rest();
  const ribbon = await ribbonHeights([...batches.values()], wideB, { due, rest });
  // Feet and wheels stand on the drawn ribbons, not on the terrain 4-10 cm under them, and on the landmarks' paving
  // (ctx.ground.pave, once they are built).
  // Beyond the 5 m tiles the mesh you see is the coarse one, up to 2 m off the terrain: they stand on that one there.
  const bare = ctx.collide.groundAt;
  const joined = RECTS.map(() => null), paved = [];   // joined: each region's ctx.ground, once it is there (join)
  const paving = (x, z, top) => { const n = REG ? -1 : regionOf(x, z), f = n >= 0 && !joined[n] && paved[n]; return Math.max(paved.all ? paved.all(x, z, top) : -Infinity, f ? f(x, z, top) : -Infinity); };
  const regionAt = (x, z) => { const n = REG ? -1 : regionOf(x, z); return n < 0 ? null : joined[n]; };
  const ownAt = (x, z) => { const d = deckAt(x, z); return d && !d.east ? deckH(d, x, z) : inFiveM(x, z) ? levelAt(x, z, H(x, z)) : h20(x, z); };
  // A wide road's rows run on up to half its width past the region's edge: there the ribbons of both runs carry you.
  // -> the region with an edge this near, or -1
  const atSide = (x, z) => { const a = regionOf(x - 9, z - 9), b = regionOf(x + 9, z + 9), c = regionOf(x - 9, z + 9), d = regionOf(x + 9, z - 9); return a === b && c === d ? -1 : Math.max(a, b, c, d); };
  const onDeck = (x, z, top) => { const y = DK && DK.on(x, z) ? DK.over(x, z) : -Infinity; return y <= top ? y : -Infinity; };
  const feet = (x, z, top) => Math.max(ribbon(x, z, top), paving(x, z, top), onDeck(x, z, top));
  if (!REG) ctx.collide.groundAt = (x, z, y = Infinity, stepUp = 0.5) => {
    let g = bare(x, z, y, stepUp);
    const n = regionAt(x, z);
    if (n) return Math.max(g, n.feet(x, z, y + stepUp), paving(x, z, y + stepUp), atSide(x, z) >= 0 ? ribbon(x, z, y + stepUp) : -Infinity);
    if (!inFiveM(x, z)) { const o = h20(x, z); if (o <= y + stepUp) g = g === H(x, z) ? o : Math.max(g, o); }
    const s = atSide(x, z);
    return Math.max(g, feet(x, z, y + stepUp), s >= 0 && joined[s] ? joined[s].feet(x, z, y + stepUp) : -Infinity);
  };
  const nBlocks = batches.size;
  for (const l of [paintQuads, streetQuads, boxQuads, topQuads, twins]) l.length = 0;   // (each quad names its batch)
  for (const [k, b] of batches) if (batches.delete(k) && b.idx.length) {   // (the JS arrays, 180 MB of them, go one by one)
    const m = await toMesh(b, `ground:roads:${k}`);
    group.add(m);
    if (k < 0) far[-1 - k].push(m);
    else blocks.push({ m, pack: ctx.shelf?.pack([m]), box: k > 100 ? MORE[k - 100].slice(0, 4) : [FX0 + (k % RB) * bw, FZ0 + Math.floor(k / RB) * bh, FX0 + (k % RB + 1) * bw, FZ0 + (Math.floor(k / RB) + 1) * bh] });
    if (due()) await rest();
  }
  if (due()) await rest();
  const tRoads = performance.now();

  // ---------------------------------------------------------------- deck structures, parapets, collision
  rim = 0;
  const newDB = () => ({ pos: [], col: [], road: [], misc: [], idx: [], n: 0 }), DBS = [newDB(), ...RECTS.map(newDB)];   // all, and those inside each region of the first run
  let DB = DBS[0];
  const cTop = linCol('#BDB7AA'), cPlaza = linCol('#C3BDAF'), cSide = linCol('#B3AEA2'), cUnder = linCol('#8E8A82'), cLawn = linCol('#6B9A45'), cYard = linCol(COVER.yard[0]);
  const plain = T_PLAIN, quad = (a, b, c, d) => DB.idx.push(a, b, c, c, b, d, a, c, b, c, d, b);
  // Vehicle roads near a deck: where one crosses a parapet line at the deck's height (a ramp leaving the side of a
  // flyover, a lot drive at a footbridge end), that piece of parapet is left open. Mapped crosswalks count too (the
  // Williams St crossing at the west end of North Ave's north walk).
  if (due()) await rest();
  const joins = RD.filter((r) => !r.tunnel && (RANK[r.kind] !== undefined || r.footway === 'crossing')).map((r) => ({ r, bb: bbox(r.pts) }))
    .filter(({ bb: b }) => decks.some((d) => b[0] < d.bb[2] + 10 && b[2] > d.bb[0] - 10 && b[1] < d.bb[3] + 10 && b[3] > d.bb[1] - 10));
  // onLid: a plaza lid, where every street ribbon (not the motorway under it) rides the deck whatever the terrain.
  // (each list in 32 m cells: those whose box reaches into the cell)
  const through = (list) => { const cells = new Map(); for (const o of list) { const e = o.r.width / 2 + 0.3, b = o.bb; for (let i = Math.floor((b[0] - e) / 32); i <= Math.floor((b[2] + e) / 32); i++) for (let j = Math.floor((b[1] - e) / 32); j <= Math.floor((b[3] + e) / 32); j++) { const k = i * 4096 + j; (cells.get(k) || cells.set(k, []).get(k)).push(o); } }
    return (x, z, y, onLid = false, plank = false) => (cells.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)) || NONE).some(({ r, bb }) => {
    const e = r.width / 2 + 0.3;
    if (x < bb[0] - e || x > bb[2] + e || z < bb[1] - e || z > bb[3] + e) return false;
    if (r.bridge && plank) return false;
    if (!r.bridge && !(onLid && !NEVER_LIFT.has(r.kind)) && Math.abs(levelAt(x, z, H(x, z)) - y) > 1.2) return false;   // (a level street at its level)
    for (let p = r.pts, i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < e) return true;
    }
    return false;
  }); };
  if (due()) await rest();
  // East side: the walks, cycle tracks and stairs that reach a deck's edge at its height too (its streets meet their
  // bridges on slopes, and walks leave them anywhere along the way), and no parapet where there is no drop behind it.
  const EASTSIDE = REG?.key === 'eastside', walkThrough = EASTSIDE || decks.some((d) => d.area) ? through(RD.filter((r) => !r.tunnel && !r.bridge && RANK[r.kind] === undefined && r.footway !== 'crossing').map((r) => ({ r, bb: bbox(r.pts) }))) : () => false;
  const roadThrough = through(joins), crossThrough = through(joins.filter(({ r }) => r.footway === 'crossing'));
  // the streets that end on deck d's road: they come up to it, however low the bank is (Randolph St and Corley St at Highland Ave)
  const onto = (d) => through(d.fb || d.plank || !d.line ? [] : joins.filter(({ r: { kind, bridge, pts: p } }) => !bridge && RANK[kind] !== undefined && !NEVER_LIFT.has(kind)
    && [0, p.length - 2].some((i) => distToLine(p[i], p[i + 1], d.line) < 1.5)));
  const houses = new Map();   // the buildings by 80 m cell of their centre
  for (const b of W.buildings) { const k = Math.floor(b.cx / 80) * 4096 + Math.floor(b.cz / 80); (houses.get(k) || houses.set(k, []).get(k)).push(b); }
  const inHouse = (x, z, y) => {
    for (let I = Math.floor(x / 80), i = I - 1; i <= I + 1; i++) for (let J = Math.floor(z / 80), j = J - 1; j <= J + 1; j++) for (const b of houses.get(i * 4096 + j) || NONE) if (b.top > y && Math.abs(b.cx - x) < 80 && Math.abs(b.cz - z) < 80 && inRing(x, z, b.ring)) return true;
    return false;
  };
  const cWalk = linCol('#C8C2B4'), cRail = linCol('#5C6266'), cAsph = linCol('#55565A'), RAIL_H = 1.07;
  for (const d of decks) {
    if (REG && !d.dt) continue;   // the first run's
    if (due()) await rest();
    DB = DBS[REG ? 0 : d.dt];
    const r = d.ring, n = r.length / 2, h = (x, z) => deckH(d, x, z), th = d.th ?? DECK_T, ontoIt = onto(d);
    // underside, or the ground for decks that are solid to it (footbridge abutments and stair walls)
    const low = d.fill ? (x, z) => Math.min(H(x, z) - 0.3, h(x, z) - th) : (x, z) => h(x, z) - th;
    const contour = [];
    for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(r[i * 2], r[i * 2 + 1]));
    // A crest deck's ring is bufferLine's ladder (vertex i faces vertex 2n - 1 - i, either winding): one quad per rung,
    // so no triangle spans the crest and cuts under it.
    const tris = d.ladder ? Array.from({ length: n / 2 - 1 }, (_, i) => [[i, i + 1, n - 1 - i], [i + 1, n - 2 - i, n - 1 - i]]).flat()
      : THREE.ShapeUtils.triangulateShape(contour, []);
    // the Krog lid and the North Ave lid are grassy embankment tops (lawn shading, like the terrain's yard paint around
    // them); the east road bridges carry no ribbon, so their deck is the asphalt
    const yard = d.ground || (d.kind === 'lid' && !d.plaza);
    const top = yard ? cYard : d.kind === 'lid' ? cPlaza : d.fb ? cWalk : d.plank || (d.veh && d.east) ? cAsph : cTop, topT = yard ? T_LAWN : d.plank || (d.veh && d.east) ? T_ASPHALT : plain;
    if (d.stairs) {   // treads and risers across the flight: tread k at h0 - (k + 1) rise over t in [k, k + 1] treads
      const { N, rise } = d.stairs, sx = -d.dz, sz = d.dx, hw = Math.hypot(r[0] - r[6], r[1] - r[7]) / 2;
      const P = (t, u, y) => vert(DB, d.cx + d.dx * t + sx * u, y, d.cz + d.dz * t + sz * u, 0, 0, 0, plain, 1, 0.5, cWalk);
      for (let k = 0; k < N - 1; k++) {
        const y0 = d.h0 - k * rise, y1 = y0 - rise, t0 = k * TREAD, t1 = t0 + TREAD;
        const a = P(t0, -hw, y0); P(t0, hw, y0); P(t0, -hw, y1); P(t0, hw, y1); P(t1, -hw, y1); P(t1, hw, y1);
        quad(a, a + 1, a + 2, a + 3); quad(a + 2, a + 3, a + 4, a + 5);
      }
    } else if (d.plaza) {   // the plaza's panels (convex: clipped from the hull), shaded like ribbons in (s, t)
      const ex = -d.dz, ez = d.dx;
      for (const [pr, , T, hex] of plazaPanels(d)) {
        const m = pr.length / 2, base = DB.n, col = linCol(hex);
        for (let i = 0; i < m; i++) {
          const x = pr[i * 2], z = pr[i * 2 + 1];
          vert(DB, x, h(x, z) + 0.01, z, (x - d.cx) * ex + (z - d.cz) * ez, (x - d.cx) * d.dx + (z - d.cz) * d.dz, 1e3, T, 1, 0.5, col);
        }
        for (let i = 1; i < m - 1; i++) DB.idx.push(base, base + i, base + i + 1, base, base + i + 1, base + i);
      }
    } else if (d.bed && d.veh) {   // also bent along its road's edges: a neighbour's height at one rim must not lift it over the lanes
      const u = 2.3 / (2 * d.hw + 5.2), m = n / 2;
      for (let i = 0; i < m; i++) for (const t of [0, u, 1 - u, 1]) {
        const k = n - 1 - i, x = r[i * 2] + (r[k * 2] - r[i * 2]) * t, z = r[i * 2 + 1] + (r[k * 2 + 1] - r[i * 2 + 1]) * t;
        vert(DB, x, h(x, z) + 0.01, z, 0, 0, 0, topT, 1, 0.5, top);
        if (i && t) quad(DB.n - 6, DB.n - 5, DB.n - 2, DB.n - 1);
      }
    } else {
      const tb = DB.n, up = d.plank ? -0.12 : 0.01;   // (a plank is ribbon from edge to edge, and two may share a place)
      for (let i = 0; i < n; i++) vert(DB, r[i * 2], h(r[i * 2], r[i * 2 + 1]) + up, r[i * 2 + 1], 0, 0, 0, topT, 1, 0.5, top);
      for (const [a, b, c] of tris) DB.idx.push(tb + a, tb + b, tb + c, tb + a, tb + c, tb + b);
    }
    if (!d.fill) {
      const bb = DB.n;
      for (let i = 0; i < n; i++) vert(DB, r[i * 2], h(r[i * 2], r[i * 2 + 1]) - th, r[i * 2 + 1], 0, 0, 0, plain, 1, 0, cUnder);
      for (const [a, b, c] of tris) DB.idx.push(bb + a, bb + c, bb + b, bb + a, bb + b, bb + c);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const ex = (bx - ax) / L, ez = (bz - az) / L, nx = -ez, nz = ex;   // inward for a CCW (positive area) ring
      // Edges along the travel direction get a parapet, unless another deck continues past them (a sidewalk
      // bridge mapped beside its road). ponytail: tests the edge midpoint only; partial overlaps keep the wall.
      // Footbridge pieces test every 0.25 m instead (below), and also rail the ends they extend past a bend (the outer
      // corner's nub), so a chain's bends stay open inside and closed outside.
      const ox = (ax + bx) / 2 - nx * 0.6, oz = (az + bz) / 2 - nz * 0.6, along = d.area || Math.abs(ex * d.dx + ez * d.dz) > 0.64;
      const joint = d.ends && !along && d.ends[((ax + bx) / 2 - d.cx) * d.dx + ((az + bz) / 2 - d.cz) * d.dz < (d.t0 + d.t1) / 2 ? 0 : 1] > 0;
      const beyond = (x, z) => (deckGrid.get(cellAt(x, z, DG)) || []).some((e) => e !== d && !e.side && x >= e.bb[0] && x <= e.bb[2] && z >= e.bb[1] && z <= e.bb[3] && inRing(x, z, e.ring) && Math.abs(deckH(e, x, z) - deckH(d, x, z)) < 0.6);
      const para = d.fb ? along || joint : along && !d.open && (d.plank || !beyond(ox, oz));   // (open: the landmark there builds the ends)
      // The plaza lid's faces beyond the real deck's ends (where it is only stretched over the banks to the rims) reach
      // down to the ground when it is within 5 m, so no slot of daylight shows under them; built in <= 2 m pieces.
      // An area deck's faces are its abutments where the ground rises away from it (the cut's banks): down to the ground.
      // Over the trench floor (its portals, the median) and where another deck carries on (the cut at downtown's edge)
      // they stay a fascia.
      const nPc = d.plaza || d.area ? Math.max(1, Math.ceil(L / 2)) : 1, wall = d.area && !beyond(ox, oz);
      const lowE = (x, z) => {
        const y = low(x, z);
        if (wall) { const g = H(x, z); return H(x - nx * 3, z - nz * 3) > g + 1 ? Math.min(y, g - 0.3) : y; }
        if (!d.plaza || (x > PLAZA.x0 - 1 && x < PLAZA.x1 + 1)) return y;
        const g = H(x, z) - 0.3;
        return g < y && g > y - 5 ? g : y;
      };
      for (let q = 0; q < nPc; q++) {
        const x0 = ax + (bx - ax) * (q / nPc), z0 = az + (bz - az) * (q / nPc), x1 = ax + (bx - ax) * ((q + 1) / nPc), z1 = az + (bz - az) * ((q + 1) / nPc);
        const s = DB.n;
        vert(DB, x0, h(x0, z0) + 0.01, z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, h(x1, z1) + 0.01, z1, 0, 0, 0, plain, 1, 0, cSide);
        vert(DB, x0, lowE(x0, z0), z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, lowE(x1, z1), z1, 0, 0, 0, plain, 1, 0, cSide);
        quad(s, s + 2, s + 1, s + 3);
        // ... and where that leaves a small step (0.15-1.6 m: the Tech Square corner east of Williams St, the bank at the
        // west end) a ramp runs down to the ground over 4x the step instead (pavers east, grass west), with stepped
        // collision so you can walk up it.
        if (!d.plaza || (x0 > PLAZA.x0 - 1 && x0 < PLAZA.x1 + 1) || (x1 > PLAZA.x0 - 1 && x1 < PLAZA.x1 + 1)) continue;
        const stepAt = (x, z) => h(x, z) - H(x - nx * 2, z - nz * 2);
        const s0 = stepAt(x0, z0), s1 = stepAt(x1, z1);
        if (!(s0 > 0.15 && s0 < 1.6 && s1 > 0.15 && s1 < 1.6)) continue;
        const l0 = Math.min(5, Math.max(1.5, s0 * 4)), l1 = Math.min(5, Math.max(1.5, s1 * 4)), east = x0 > PLAZA.x1;
        const rc = east ? linCol(COVER.tsqPaver[0]) : cLawn, rT = east ? T_BRICK : T_LAWN, sx = -d.dz, sz = d.dx;
        const rp = (x, z, y) => vert(DB, x, y, z, (x - d.cx) * sx + (z - d.cz) * sz, (x - d.cx) * d.dx + (z - d.cz) * d.dz, 1e3, rT, 1, 0.5, rc);
        const fx0 = x0 - nx * l0, fz0 = z0 - nz * l0, fx1 = x1 - nx * l1, fz1 = z1 - nz * l1, r0 = DB.n;
        rp(x0, z0, h(x0, z0) + 0.01); rp(x1, z1, h(x1, z1) + 0.01); rp(fx0, fz0, H(fx0, fz0) + 0.03); rp(fx1, fz1, H(fx1, fz1) + 0.03);
        quad(r0, r0 + 2, r0 + 1, r0 + 3);
        for (let k = 0; k < 3; k++) {
          const a = k / 3, b = (k + 1) / 3, top = (h(x0, z0) + h(x1, z1)) / 2 - ((s0 + s1) / 2) * (k + 0.5) / 3;
          let ring = [x0 - nx * l0 * a, z0 - nz * l0 * a, x1 - nx * l1 * a, z1 - nz * l1 * a, x1 - nx * l1 * b, z1 - nz * l1 * b, x0 - nx * l0 * b, z0 - nz * l0 * b];
          if (ringArea(ring) < 0) ring = rev(ring);
          ctx.collide.addPolygon(new Float32Array(ring), { top, bottom: top - 1, id: `ground:ramp:${d.id}` });
        }
      }
      if (!para) continue;
      if (d.fb) {   // steel railing (posts, balusters and rails painted, see-through), collision like a parapet
        // left open where a side flight leaves this edge: runs [s0, s1] in metres along it
        let runs = [[0, L]];
        if (!d.stairs) for (const e of decks) {
          if (!e.side) continue;
          const t = (e.cx - ax) * ex + (e.cz - az) * ez;
          if (Math.abs((e.cx - ax) * nx + (e.cz - az) * nz) > 0.3 || t < -e.open || t > L + e.open) continue;
          runs = runs.flatMap(([s0, s1]) => [[s0, Math.min(s1, t - e.open)], [Math.max(s0, t + e.open), s1]]).filter(([s0, s1]) => s1 - s0 > 0.05);
        }
        // and where another deck at this height carries on just outside the edge (a chain's bends and joints)
        for (let s = 0; s < L; s += 0.25) {
          if (beyond(ax + ex * (s + 0.125) - nx * 0.15, az + ez * (s + 0.125) - nz * 0.15))
            runs = runs.flatMap(([s0, s1]) => [[s0, Math.min(s1, s)], [Math.max(s0, s + 0.25), s1]]).filter(([s0, s1]) => s1 - s0 > 0.05);
        }
        const P = (s) => [ax + ex * s, az + ez * s], u0 = (ax - d.cx) * d.dx + (az - d.cz) * d.dz, ue = ex * d.dx + ez * d.dz, ix = nx * 0.05, iz = nz * 0.05;
        for (const [s0, s1] of runs) {
          const [x0, z0] = P(s0), [x1, z1] = P(s1), p = DB.n, h0 = h(x0, z0), h1 = h(x1, z1);
          vert(DB, x0 + ix, h0, z0 + iz, u0 + s0 * ue, 0, RAIL_H, plain + 8, 1, 0, cRail); vert(DB, x1 + ix, h1, z1 + iz, u0 + s1 * ue, 0, RAIL_H, plain + 8, 1, 0, cRail);
          vert(DB, x0 + ix, h0 + RAIL_H, z0 + iz, u0 + s0 * ue, RAIL_H, RAIL_H, plain + 8, 1, 0, cRail); vert(DB, x1 + ix, h1 + RAIL_H, z1 + iz, u0 + s1 * ue, RAIL_H, RAIL_H, plain + 8, 1, 0, cRail);
          quad(p, p + 1, p + 2, p + 3);
          const pieces = Math.ceil((s1 - s0) / 4);
          for (let k = 0; k < pieces; k++) {
            const [qx0, qz0] = P(s0 + ((s1 - s0) * k) / pieces), [qx1, qz1] = P(s0 + ((s1 - s0) * (k + 1)) / pieces), hh = Math.max(h(qx0, qz0), h(qx1, qz1));
            ctx.collide.addPolygon(new Float32Array([qx0, qz0, qx1, qz1, qx1 + nx * 0.2, qz1 + nz * 0.2, qx0 + nx * 0.2, qz0 + nz * 0.2]), { top: hh + RAIL_H, bottom: hh - th - 0.3, id: `ground:parapet:${d.id}` });
          }
        }
        continue;
      }
      // parapet in pieces of <= 4 m (the collision top follows the slope); pieces a road passes through stay open,
      // but on a DECK_HOST walk only where the ground just outside stays within 1.2 m of the deck (North Ave's north
      // walk runs on past a service drive on the bank, 1-4.5 m below its east end)
      const pieces = Math.ceil(L / 4);
      for (let k = 0; k < pieces; k++) {
        const t0 = k / pieces, t1 = (k + 1) / pieces;
        let x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
        const drop = DECK_HOST[d.id] && [0, 0.5, 1].some((a) => { const x = x0 + (x1 - x0) * a, z = z0 + (z1 - z0) * a; return h(x, z) - H(x - nx, z - nz) > 1.2; });
        {
          const hh = Math.max(h(x0, z0), h(x1, z1));
          if ((EASTSIDE || d.area) && ([0, 0.5, 1].every((a) => { const x = x0 + (x1 - x0) * a, z = z0 + (z1 - z0) * a; return h(x, z) - H(x - nx, z - nz) < 0.6; })
            || beyond((x0 + x1) / 2 - nx * 0.6, (z0 + z1) / 2 - nz * 0.6)
            || walkThrough(x0, z0, hh) || walkThrough((x0 + x1) / 2, (z0 + z1) / 2, hh) || walkThrough(x1, z1, hh))) continue;
          if (d.plank) {   // open where another plank runs on beside it, or a ramp on the ground
            if ([0, 0.5, 1].some((a) => { const x = x0 + (x1 - x0) * a - nx * 0.4, z = z0 + (z1 - z0) * a - nz * 0.4; const q = b17At(x, z); return beyond(x, z) || (q !== null && Math.abs(q - hh) < 1.2) || roadThrough(x, z, hh, false, true); })) continue;
          } else if (!drop && (roadThrough(x0, z0, hh, d.plaza) || roadThrough((x0 + x1) / 2, (z0 + z1) / 2, hh, d.plaza) || roadThrough(x1, z1, hh, d.plaza))) continue;
          if (!drop && [0, 0.5, 1].some((a) => ontoIt(x0 + (x1 - x0) * a, z0 + (z1 - z0) * a, hh, true))) continue;
          // nor across a street that leaves over the deck's skewed end
          if (!drop && !d.plaza && !d.fb && [0, 0.5, 1].some((a) => { const x = x0 + (x1 - x0) * a, z = z0 + (z1 - z0) * a; return shape.at(x - nx * 1.2, z - nz * 1.2, (w) => w.rank > 1 && (w.end.some((e) => e.mate && d.src.has(e.mate[0].r.id)) || (Math.abs(ex * d.dx + ez * d.dz) < 0.95 && Math.abs(w.y(x, z) - hh) < 1.5))); })) continue;
          // a crosswalk meeting the walk at a piece's end where the bank falls away beside it (Williams St at North
          // Ave's NW corner): open only the 1 m it comes through
          const f = Math.min(1, 1 / Math.hypot(x1 - x0, z1 - z0));
          if (drop && crossThrough(x0, z0, hh)) { x0 += (x1 - x0) * f; z0 += (z1 - z0) * f; }
          else if (drop && crossThrough(x1, z1, hh)) { x1 -= (x1 - x0) * f; z1 -= (z1 - z0) * f; }
        }
        // nor where the bridge runs along a building (Civic Center station)
        if (inHouse((x0 + x1) / 2 - nx * 2.5, (z0 + z1) / 2 - nz * 2.5, Math.max(h(x0, z0), h(x1, z1)) + 2)) continue;
        const h0 = h(x0, z0), h1 = h(x1, z1), hh = Math.max(h0, h1);
        // along the real deck the plaza's edges are its planters and fence (fifth_street_bridge.js): collision only
        const tm = ((x0 + x1) / 2 - d.cx) * d.dx + ((z0 + z1) / 2 - d.cz) * d.dz;
        // beyond them, no parapet where the edge is only a small step (ramped down to the ground above)
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        if (d.plaza && (tm < d.tReal[0] || tm > d.tReal[1]) && h(mx, mz) - H(mx - nx * 2, mz - nz * 2) < 1.6) continue;
        if (!d.plaza || tm < d.tReal[0] || tm > d.tReal[1]) {
          const ix = nx * 0.32, iz = nz * 0.32, p = DB.n;
          vert(DB, x0, h0 + 1, z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, h1 + 1, z1, 0, 0, 0, plain, 1, 0, cSide);
          vert(DB, x0 + ix, h0 + 1, z0 + iz, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1 + ix, h1 + 1, z1 + iz, 0, 0, 0, plain, 1, 0, cSide);
          vert(DB, x0 + ix, h0, z0 + iz, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1 + ix, h1, z1 + iz, 0, 0, 0, plain, 1, 0, cSide);
          vert(DB, x0, h0 + 0.01, z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, h1 + 0.01, z1, 0, 0, 0, plain, 1, 0, cSide);
          quad(p, p + 2, p + 1, p + 3); quad(p + 2, p + 4, p + 3, p + 5); quad(p, p + 6, p + 1, p + 7);
        }
        ctx.collide.addPolygon(new Float32Array([x0, z0, x1, z1, x1 + nx * 0.35, z1 + nz * 0.35, x0 + nx * 0.35, z0 + nz * 0.35]), { top: hh + 1.0, bottom: d.fill ? hh - DECK_T - 0.5 : hh - th, id: `ground:parapet:${d.id}` });   // (no lower than the drawn deck: a street may pass under its edge)
      }
    }
    // footbridge piers: a slim wall across the deck at a joint off the street, from the ground to the underside
    for (const q of d.piers || []) {
      if (!q) continue;
      const [x, z] = q, yb = h(x, z) - th, yg = H(x, z) - 0.3;
      if (yb - yg < 0.8) continue;
      const hw = Math.hypot(r[0] - r[6], r[1] - r[7]) / 2 - 0.3, sx = -d.dz * hw, sz = d.dx * hw, tx = d.dx * 0.25, tz = d.dz * 0.25, p = DB.n;
      for (const [cx, cz] of [[x - sx - tx, z - sz - tz], [x + sx - tx, z + sz - tz], [x + sx + tx, z + sz + tz], [x - sx + tx, z - sz + tz]]) {
        vert(DB, cx, yb, cz, 0, 0, 0, plain, 1, 0, cSide); vert(DB, cx, yg, cz, 0, 0, 0, plain, 1, 0, cSide);
      }
      for (let e = 0; e < 4; e++) { const a = p + e * 2, b = p + ((e + 1) % 4) * 2; quad(a, a + 1, b, b + 1); }
      ctx.collide.addBox(x, z, Math.max(0.3, hw), 0.25, Math.atan2(d.dx, d.dz), { top: yb, bottom: yg, id: `ground:pier:${d.id}`, walkable: false });
    }
    if (d.walls) {   // tunnel side walls under a lid, along the road (t) at s = +-half, with colliders
      const K = d.walls, P = (t, s) => [K.ax + K.ux * t - K.uz * s, K.az + K.uz * t + K.ux * s];
      for (const sg of [-1, 1]) {
        const [x0, z0] = P(K.t0, sg * K.half), [x1, z1] = P(K.t1, sg * K.half), s = DB.n;
        vert(DB, x0, K.under, z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, K.under, z1, 0, 0, 0, plain, 1, 0, cSide);
        vert(DB, x0, K.y0 - 0.4, z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, K.y0 - 0.4, z1, 0, 0, 0, plain, 1, 0, cSide);
        quad(s, s + 2, s + 1, s + 3);
        const [x2, z2] = P(K.t1, sg * (K.half + 0.4)), [x3, z3] = P(K.t0, sg * (K.half + 0.4));
        ctx.collide.addPolygon(new Float32Array([x0, z0, x1, z1, x2, z2, x3, z3]), { top: K.top, bottom: K.y0 - 1, id: `ground:wall:${d.id}`, walkable: false });
      }
    }
    for (const lr of lawnRings(d)) {
      const m = lr.length / 2, base = DB.n, c2 = [];
      for (let i = 0; i < m; i++) { vert(DB, lr[i * 2], h(lr[i * 2], lr[i * 2 + 1]) + 0.07, lr[i * 2 + 1], 0, 0, 0, T_LAWN, 1, 1.0, cLawn); c2.push(new THREE.Vector2(lr[i * 2], lr[i * 2 + 1])); }
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(c2, [])) DB.idx.push(base + a, base + b, base + c, base + a, base + c, base + b);
    }
    // Walkable deck: strips across the travel direction, each flat, at most ~4 cm apart in height (stairs: one per
    // tread, at the tread).
    // Where motorway bridges join, the deck is drawn at the mean of their planes (deckH): a strip another bridge's plane
    // reaches into is cut in 1.5 m cells, each at what is drawn at its middle.
    const joined = d.mates && !d.stairs && !d.bed;
    const step = d.stairs ? TREAD : d.prof ? 0.75 : Math.min(25, Math.max(0.75, 0.04 / Math.max(Math.abs(d.g), 1e-4)));
    const proj = (x, z) => (x - d.cx) * d.dx + (z - d.cz) * d.dz;
    let tmin = Infinity, tmax = -Infinity;
    for (let i = 0; i < n; i++) { const t = proj(r[i * 2], r[i * 2 + 1]); tmin = Math.min(tmin, t); tmax = Math.max(tmax, t); }
    if (d.stairs) tmin = 0;
    const middle = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [x * 2 / p.length, z * 2 / p.length]; };
    let k = 0;
    for (let t = tmin; t < tmax - 1e-3; t += step, k++) {
      const c0 = d.dx * d.cx + d.dz * d.cz;
      let poly = clipHalf(r, d.dx, d.dz, -(c0 + t));
      poly = clipHalf(poly, -d.dx, -d.dz, c0 + t + step);
      if (poly.length < 6) continue;
      const tm = Math.min(t + step / 2, tmax), top = d.stairs ? d.h0 - (k + 1) * d.stairs.rise : d.plank ? deckH(d, d.cx + d.dx * tm, d.cz + d.dz * tm) - 0.05 : d.bed ? deckH(d, ...middle(poly)) - 0.06 : deckT(d, tm);   // (a bed's ribbon is what carries you: it bends, the strips do not)
      // (cut only where what is drawn strays more than 8 cm from the strip's flat top, checked every 1.5 m across it)
      let cut = false;
      if (joined) {
        let s0 = Infinity, s1 = -Infinity;
        for (let i = 0; i < poly.length; i += 2) { const s = poly[i + 1] * d.dx - poly[i] * d.dz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
        for (const T of [t, tm, Math.min(t + step, tmax)]) for (let S = s0; S < s1 + 1.5 && !cut; S += 1.5) {
          const u = Math.min(S, s1), x = (T + c0) * d.dx - u * d.dz, z = (T + c0) * d.dz + u * d.dx;
          cut = Math.abs(deckH(d, x, z) - (d.plank ? 0.05 : 0) - top) > 0.08;
        }
      }
      if (cut) {
        let j = 0;
        for (let u = t; u < Math.min(t + step, tmax) - 1e-3; u += 1.5) {
          const sp = clipHalf(clipHalf(r, d.dx, d.dz, -(c0 + u)), -d.dx, -d.dz, c0 + Math.min(u + 1.5, t + step));
          let s0 = Infinity, s1 = -Infinity;
          for (let i = 0; i < sp.length; i += 2) { const s = sp[i + 1] * d.dx - sp[i] * d.dz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
          // 1.5 m cells across, those next to each other within 3 cm of the same height as one
          const cell = (a, b) => clipHalf(clipHalf(sp, -d.dz, d.dx, -a), d.dz, -d.dx, b);
          let g0 = s0, gy = null;
          const flush = (b) => {
            const q = cell(g0, b);
            if (gy !== null && q.length >= 6) ctx.collide.addPolygon(new Float32Array(q), { top: gy + 0.03, bottom: d.fill ? Math.min(gy - th, H(q[0], q[1]) - 0.5) : gy - th, id: `ground:bridge:${d.id}:${k}.${j++}` });
          };
          for (let s = s0; s < s1 - 1e-3; s += 1.5) {
            const q = cell(s, s + 1.5);
            if (q.length < 6) continue;
            const y = deckH(d, ...middle(q)) - (d.plank ? 0.05 : 0);
            if (gy === null || Math.abs(y - gy) > 0.03) { flush(s); g0 = s; gy = y; }
          }
          flush(s1);
        }
        continue;
      }
      ctx.collide.addPolygon(new Float32Array(poly), { top: top + 0.03, bottom: d.fill ? Math.min(top - th, H(poly[0], poly[1]) - 0.5) : top - th, id: `ground:bridge:${d.id}:${k}` });
    }
  }
  // (the decks' ends, parapets and abutments above stand on the ground as it was: they meet the streets beside them)
  await steps(LV.underSteps(T, flats.splice(0), tiles, LEVELS, freeAfterUpload, REG ? inRect : undefined), due, rest);
  if (DK) {   // downtown's: their tops are ground, the rest joins the bridges
    const bents = [], rail = plain + 8;   // (the see-through railing)
    for (const r of drawn) {
      const st = styles.get(r);
      if (st?.vehicle && !r.low && !r.tunnel) for (const o of resample(r.pts, 15)) if (!o.corner && DK.on(o.x, o.z)) bents.push([o.x, o.z, o.tx, o.tz, st.hw + 2]);
    }
    // (decks.js asks with the line and its heights; a car within 1 m of the line counts, so the lanes' cover has no gaps)
    if (ctx.trafficRows) DK.lane((ax, az, bx, bz, y0, y1) => ctx.trafficRows.hits(ax, az, bx, bz, 1, y0, y1));
    const mw = RD.filter((r) => NEVER_LIFT.has(r.kind) && !r.bridge && !r.tunnel);
    const clear = (x, z) => { if (mw.some((r) => distToLine(x, z, r.pts) < r.width / 2 + (r.kind === 'motorway' ? 3 : 1.2))) return false; storey = 1; const d = nearVeh(x, z)?.d ?? 9; storey = 0; return d > 1.2 && !RAILS.some((r) => distToLine(x, z, r.pts) < 3); };
    const crosses = (x, z, ux, uz, d) => { const n = nearVeh(x, z), q = n?.q; return !!q && n.d < 3 && (d < 2.2 || !!deckAt(x + uz * 1.5, z - ux * 1.5)) && (n.d < -0.5 || Math.abs((q[2] - q[0]) * ux + (q[3] - q[1]) * uz) < 0.8 * Math.hypot(q[2] - q[0], q[3] - q[1])); };
    await DK.build({ vert: (x, y, z, u, v, hw, code, col) => vert(DB, x, y, z, u, v, hw, code || plain, 1, 0.5, col), tri: (a, b, c) => DB.idx.push(a, b, c), collide: ctx.collide, lin: linCol, bents, clear, crosses, rail, roofs: W.buildings.filter((b) => b.id === 'w501389325' || b.id === 'w270497377'), due, rest });
    const top = new THREE.Mesh(await DK.topGeometry({ due, rest }), terrainMat);
    top.name = 'ground:plaza';
    freeAfterUpload(top.geometry);
    group.add(top);
  }
  for (const [k, DB] of DBS.entries()) {
    if (!DB.idx.length) continue;
    const deckMesh = await toMesh(DB, 'ground:decks');
    group.add(deckMesh);
    if (k) far[k - 1].push(deckMesh);
    // the see-through railings cast posts and rails only (as ROAD_MAIN's (F & 1) branch; balusters are below shadow-map texel size)
    ctx.castShadow(deckMesh, look.depthMaterial({
      side: THREE.DoubleSide, vertexPars: ROAD_VERT_PARS, vertexMain: ROAD_VERT_MAIN, fragmentPars: 'varying vec4 vRoad;',
      depthMain: 'int code = int(vRoad.w + 0.5); if ((code & 7) == 0 && ((code >> 3) & 1) != 0) { float post = step(abs(fract(vRoad.x / 1.6 + 0.5) - 0.5) * 1.6, 0.03); float rail = max(step(vRoad.y, 0.07), step(vRoad.z - 0.06, vRoad.y)); if (max(post, rail) < 0.5) discard; }',
    }));
  }

  DBS.length = 0; DB = null;   // in the meshes now

  ctx.addLayer('ground', group);

  // Water is not for walking: an invisible knee-high wall along every lake and pond shore (Lake Clara Meer, the
  // reservoirs, park ponds; not pools or fountains), in pieces of <= 6 m whose tops follow the bank. Added once the
  // landmarks are built, so a pier or deck reaching over the water (Dockside) leaves its stretch of shore open.
  let waterWalls = 0;
  const waterWall = () => {
    const streets = drawn.filter((q) => styles.get(q)?.vehicle);
    for (const a of W.areas) {
      if (REG && (!inRect(a.ring[0], a.ring[1]) || a.id === 'w182470309')) continue;   // (the Fourth Ward Park's pond has its own shore)
      if (a.kind !== 'water' || /swim/.test(a.tag) || /fountain/i.test(a.name) || Math.abs(ringArea(a.ring)) < 150) continue;
      const r = a.ring, n = r.length / 2, sg = ringArea(r) > 0 ? 1 : -1, g = REG ? -1 : regionOf(r[0], r[1]), id = g < 0 ? 'ground:water' : `ground:water:far${g}`;   // (a region takes over the walls inside it)
      const bb = a.ring.reduce((b, v, i) => { const k = i & 1; b[k] = Math.min(b[k], v); b[k + 2] = Math.max(b[k + 2], v); return b; }, [Infinity, Infinity, -Infinity, -Infinity]);
      const cars = streets.filter((q) => q.pts.some((v, i) => !(i & 1) && v > bb[0] - 60 && v < bb[2] + 60 && q.pts[i + 1] > bb[1] - 60 && q.pts[i + 1] < bb[3] + 60));   // the streets near it
      const ps = [];   // the shore pieces: [x0, z0, x1, z1, nx, nz, o (how far out into the water), top]
      for (let i = 0; i < n; i++) {
        const ax = r[i * 2], az = r[i * 2 + 1], bx = r[((i + 1) % n) * 2], bz = r[((i + 1) % n) * 2 + 1], L = Math.hypot(bx - ax, bz - az);
        if (L < 0.05) continue;
        const nx = (-(bz - az) / L) * sg, nz = ((bx - ax) / L) * sg;   // into the water
        for (let k = 0, m = Math.ceil(L / 6); k < m; k++) {
          const x0 = ax + ((bx - ax) * k) / m, z0 = az + ((bz - az) * k) / m, x1 = ax + ((bx - ax) * (k + 1)) / m, z1 = az + ((bz - az) * (k + 1)) / m;
          const wx = (x0 + x1) / 2 + nx * 1.5, wz = (z0 + z1) / 2 + nz * 1.5;
          if (ctx.collide.groundAt(wx, wz) > H(wx, wz) + 0.3) { ps.push(null); continue; }   // something walkable over the water here
          // a street drawn over the shore line: the wall moves out into the water, just past the street's edge (none where
          // the street runs on into the water, a causeway)
          const onStreet = (o) => cars.some((q) => [0, 0.5, 1].some((t) => distToLine(x0 + (x1 - x0) * t + nx * o, z0 + (z1 - z0) * t + nz * o, q.pts) < q.width / 2 + 0.6));
          let o = 0;
          while (o <= 12 && onStreet(o)) o += 0.5;
          ps.push(o > 12 ? null : [x0, z0, x1, z1, nx, nz, o, Math.max(H(x0, z0), H(x1, z1), H(x0 - nx * 1.5, z0 - nz * 1.5), H(x1 - nx * 1.5, z1 - nz * 1.5)) + 1.2]);
        }
      }
      // each piece reaches out as far as its neighbours start, so no gap opens where the offset steps
      ps.forEach((p, k) => {
        if (!p) return;
        const [x0, z0, x1, z1, nx, nz, o, top] = p, o1 = Math.max(o, ps[(k + ps.length - 1) % ps.length]?.[6] ?? 0, ps[(k + 1) % ps.length]?.[6] ?? 0) + 0.5;
        ctx.collide.addPolygon(new Float32Array([x0 + nx * o, z0 + nz * o, x1 + nx * o, z1 + nz * o, x1 + nx * o1, z1 + nz * o1, x0 + nx * o1, z0 + nz * o1]), { top, bottom: top - 8, id, walkable: false });
        waterWalls++;
      });
    }
    ctx.ground.stats.waterWalls = waterWalls;
  };
  if (!REG) ctx.on('ready', waterWall);

  // ---------------------------------------------------------------- public
  const lookup = (R, x, z) => {
    const i = Math.floor((x - R.x0) * R.sx), j = Math.floor((z - R.z0) * R.sz);
    return i >= 0 && j >= 0 && i < R.w && j < R.h ? R.data[j * R.w + i] : -1;
  };
  const lowIds = DK && new Set(W.roads.filter((r) => r.low || r.kind === 'rail').map((r) => r.id));
  ctx.ground = {
    MOTORWAY,
    // The earth under downtown's decks (= heightAt elsewhere).
    low: DK ? DK.low : H,
    approaches,
    // Land-cover class at a point: 'grass' | 'paved' | 'road' | 'water' | 'wood' | 'pitch' | 'dirt' | 'parking' | 'none'
    // ('none' = under a building, or off the map). Top surface wins on bridges.
    coverAt(x, z) {
      const n = regionAt(x, z);
      if (n) return n.coverAt(x, z);
      let k = lookup(clsF, x, z);
      if (k < 0 && clsC) k = lookup(clsC, x, z);
      return k < 0 ? 'none' : CLASSES[k];
    },
    // Whether (x, z) is on a street as it is drawn, its corners included (motorways and what runs under decks left out).
    // Only until unpave(), which signals.js calls when its poles stand.
    paved: (x, z) => shape !== null && shape.at(x, z, (w) => !w.r.low && !w.r.tunnel && w.r.kind !== 'motorway'),
    unpave() { shape = null; edges.clear(); unlined.clear(); for (const w of ways.values()) w.rows = null; },
    // Walkable ground height: bridge deck where there is one, else terrain (or a level street's lanes above it).
    surfaceAt(x, z) { const n = regionAt(x, z); if (n) return n.surfaceAt(x, z); const d = deckAt(x, z); return d ? deckH(d, x, z) : levelAt(x, z, H(x, z)); },
    // Height of the ground mesh you see: a deck or lid where there is one, else the 5 m tiles (= heightAt) or the
    // 20 m outer grid between and beyond them.
    // ownAt: the same of this run alone, whatever region has come in there.
    visibleAt(x, z) { const n = regionAt(x, z); return n ? n.visibleAt(x, z) : ownAt(x, z); },
    ownAt,
    // Height of the top of what is drawn: the ribbon lying on `base` (visibleAt, unless the caller knows better: the
    // terrain under a bridge), or base where there is none. collide.groundAt counts the ribbons too.
    // Both count the landmarks' paving.
    drawnAt(x, z, base = this.visibleAt(x, z)) { return Math.max(base, feet(x, z, base + 1), regionAt(x, z)?.feet(x, z, base + 1) ?? -Infinity); },
    feet,
    // The landmarks are built: groundAt and drawnAt count the floors they lay over the ground from now on (main.js).
    // n: the groups are region n's far versions, whose floors go when it comes in.
    pave(groups, n = 'all') { done(this.paving(groups, n)); },
    *paving(groups, n = 'all') {   // the same as a generator (breathe.js): a region's, while you play
      const box = [T.x0, T.z0, T.xMax, T.zMax];
      paved[n] = quadHeights(yield* pavingSteps(groups, (x, z) => (inFiveM(x, z) ? H(x, z) : Math.min(H(x, z), h20(x, z))), box), box, 2, n === 'all' ? 65521 : 8191);
    },
    // How much wider or narrower than its own width way `id` is drawn s metres along it (length L).
    taper(id, s, L) {   // (drawn is final once init is done: index it by id at the first call, the first of each id as find() had it)
      if (!byId) { byId = new Map(); for (const q of drawn) if (!byId.has(q.id)) byId.set(q.id, q); }
      const r = byId.get(id), st = r && styles.get(r); return st && st.vehicle ? taperAt(r, L, s) : 1;
    },
    // Metres right of way id's line, s metres along it, where its cross-section has u: what is painted there (the halves of a divided street open out).
    across(id, s, u) { const w = wayOf.get(id); return w ? across(w, s, u) : u; },
    // Height of OSM way `id`'s ribbon at (x, z): the deck it rides (its own bridge, a motorway's approaches to its
    // bridge, the plaza lid), else visibleAt. For traffic, which cannot tell a bridge it drives on from one it passes
    // under by height alone.
    roadAt(id, x, z) { const n = regionAt(x, z); if (n) return n.roadAt(id, x, z); if (lowIds?.has(id)) return DK.low(x, z); let d = deckAt(x, z, false, id) || deckAt(x, z); if (WEST && d && wayOf.has(id) && under(d, wayOf.get(id).r, x, z)) d = null; return d && (d.src.has(id) || (d.plaza && !drawTunnel.has(id))) ? deckH(d, x, z)
      : hasLane(id) ? laneAt(id, x, z, H(x, z)) : d && !d.east ? deckH(d, x, z) : inFiveM(x, z) ? levelAt(x, z, H(x, z)) : h20(x, z); },
    // The Krog Street Tunnel: road axis from (ax, az) along (ux, uz), portals at t 1.6 / 121.7 m, road bed y0, side
    // walls at +-half, lid underside `under` and top `top` (ponce_krog.js opens its portals to match).
    krogTunnel: { ...KROG },
    // The regions: what they need of the first run (texC, tiles), and what the first run does for them. join(n, g): queries
    // inside region n go to g, its own ctx.ground, from now on. showFar(n, on): the first run's picture of it.
    // farIds(n): its colliders there, by the name after ground:<kind>:
    texC, tiles, far, blocks, waterWall, seams: SEAMS.map(([a, b, c, d]) => [T.x0 + a * T.dx, T.z0 + b * T.dx, T.x0 + c * T.dx, T.z0 + d * T.dx]), farIds: (n) => [...decks.filter((d) => d.dt === n + 1).map((d) => d.id), `far${n}`],
    join(n, g) {
      joined[n] = g;
      lx = 1e9;   // its tiles come coarse: refine them now, not after the next 10 m
      const l = ctx.ground.decks, own = l.filter((d) => d.dt !== n + 1);
      l.length = 0; l.push(...own, ...g.decks.filter((d) => d.dt));
    },
    showFar(n, on) { for (const m of far[n]) m.visible = on; },
    // plaza (the 5th Street Bridge lid only): its frame (centre on the street's centreline, unit vector along the street)
    // and PLAZA (real deck ends x0 / x1, edges s0 / s1 and the bands, s metres to the right of (dx, dz): north, since
    // the street runs west); cut: the line [ax, az, bx, bz] along the back of Williams St's west sidewalk where the north
    // lawn and terraces end (null if unknown). host: the road deck a sidewalk deck is part of (null for the rest).
    decks: decks.filter((d) => !d.fb).map((d) => ({ id: d.id, area: !!d.area, plank: d.plank && { line: d.line, hw: d.hw + 2.6, solid: d.fill }, dt: d.dt, kind: d.kind, ring: d.ring, dx: d.dx, dz: d.dz, heightAt: (x, z) => deckH(d, x, z), host: d.host || null,
      plaza: d.plaza ? { cx: d.cx, cz: d.cz, dx: d.dx, dz: d.dz, ...PLAZA, cut: PLAZA_CUT } : null })),
    stats: {
      ms: { paint: +(tPaint - t0).toFixed(0), terrain: +(tTerrain - tPaint).toFixed(0), roads: +(tRoads - tTerrain).toFixed(0), total: +(performance.now() - t0).toFixed(0) },
      roadTris, blocks: nBlocks, decks: decks.filter((d) => !d.fb).map((d) => `${d.kind}:${d.id}`), crests: decks.filter((d) => d.crest).map((d) => ({ id: d.id, ...d.crest })), footbridges, stopBars, fine: fineB, level: [...levelSt].map((r) => r.id),
    },
  };
  // Only the building asked these; what is public keeps this function's scope, and them with it, alive (22 MB).
  nodes.clear();
  for (const m of [...vehicles, ...paths]) m.clear();
  return {};
}
