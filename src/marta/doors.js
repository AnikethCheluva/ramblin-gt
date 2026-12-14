// MARTA names, street doors and map lines: the part that loads at boot (the interiors registry, the map and the street
// landmark read it). Everything that moves is in time.js, loaded on the first visit.
// Doors: world metres, yaw = heading facing out, y only where the floor is not the terrain. Their order within a stop
// is the order of `hall` in stations/<key>.js. Positions: OpenStreetMap entrances unless marked.
export const COLORS = { Red: '#CE242B', Gold: '#D4A723', Blue: '#0075B2', Green: '#009D4B' };

export const STOPS = [
  { key: 'arts_center', name: 'Arts Center', net: 'ns', x: 924, z: -1610, doors: [
    { x: 913.2, z: -1602.5, yaw: 4.55, to: 'West Peachtree St' },
    { x: 981.9, z: -1615.1, yaw: 1.41, to: 'Woodruff Arts Center' },
    { x: 964.8, z: -1535.3, yaw: 2.98, to: '15th St' }] },
  { key: 'midtown', name: 'Midtown', net: 'ns', x: 1016, z: -713, doors: [
    { x: 1016.5, z: -732.7, yaw: 0, to: '10th St' },
    { x: 1016.7, z: -694.9, yaw: Math.PI, to: 'Peachtree Pl' },
    { x: 1003.9, z: -772.6, yaw: Math.PI / 2, to: '10th St, north side' }] },
  { key: 'north_avenue', name: 'North Avenue', net: 'ns', x: 950, z: 320, doors: [
    { x: 950, z: 343.5, yaw: 2.45, to: 'North Ave' },
    { x: 942.2, z: 132.6, yaw: -Math.PI / 2, to: 'West Peachtree St' },
    { x: 973, z: 107.6, yaw: 0, to: '3rd St and Tech Square' }] },
  { key: 'civic_center', name: 'Civic Center', net: 'ns', x: 911, z: 901, doors: [
    { x: 920.5, z: 928.9, y: 23.87, yaw: -Math.PI / 2, to: 'West Peachtree St, east side' },     // 0.9 m inside the house front, so that you come out on the 2 m sidewalk and not in the lane
    { x: 899.3, z: 905, y: 23.67, yaw: Math.PI / 2, to: 'West Peachtree St, west side' }] },      // the same
  { key: 'peachtree_center', name: 'Peachtree Center', net: 'ns', x: 901, z: 1674, doors: [
    { x: 914, z: 1543.8, yaw: -Math.PI / 2, to: 'Peachtree St, northeast' },
    { x: 888, z: 1612, yaw: Math.PI / 2, to: 'Peachtree St, northwest' },                        // moved 34 m: the mapped door is inside a generic tower
    { x: 917.3, z: 1830, yaw: -Math.PI / 2, to: 'Ellis St and the streetcar' },
    { x: 880.5, z: 1855.4, yaw: Math.PI, to: 'Carnegie Way and the library' }] },
  { key: 'five_points', name: 'Five Points', net: 'ns', x: 527, z: 2300, doors: [
    { x: 475.2, z: 2258.4, yaw: 5.31, to: 'Forsyth St' }] },                                     // the only one open in December 2026
  { key: 'sec_district', name: 'SEC District', net: 'ew', x: -35, z: 2040, doors: [
    { x: 54.1, z: 1998, yaw: 5.50, to: 'State Farm Arena' },                                     // turned: the arena is 5.5 m in front of the mapped heading
    { x: -140, z: 2041.1, yaw: -Math.PI / 2, to: 'Mercedes-Benz Stadium' }] },
  { key: 'vine_city', name: 'Vine City', net: 'ew', x: -647, z: 2004, doors: [
    { x: -648, z: 1993, yaw: 5.25, to: 'Electric Ave' },
    { x: -588, z: 2003, yaw: Math.PI / 2, to: 'Northside Dr' }] },
  // last, so that no door number above moves: the end of Red and Gold, 13 km south; its street side is the airport's (src/airport)
  { key: 'airport', name: 'Airport', net: 'ns', x: -4524, z: 14801, doors: [
    { x: -4535.2, z: 14811, y: 26.2, yaw: 3 * Math.PI / 2, to: 'Domestic Terminal' }] },
];
// one flat list: its index is the interior's door number
export const DOORS = STOPS.flatMap((s) => s.doors.map((d, k) => ({ ...d, stop: s.key, k, label: `Enter ${s.name} Station` })));

// Centre lines for the maps, metres, 4 m tolerance, cut at the edges of the map: [colour, colour], [x, z, ...]
export const MAP_LINES = [
  { colors: ['Red', 'Gold'], pts: [875,-2720,882,-1884,996,-1077,1038,-279,1029,-169,919,406,914,457,896,1858,836,1988,812,2022,598,2206,524,2300,297,2640] },
  // it leaves over the south edge and comes back further east: between them lie Georgia State and King Memorial
  { colors: ['Blue', 'Green'], pts: [3680,2214,3549,2250,3304,2299,3136,2336,2978,2379,2764,2449,2249,2640] },
  { colors: ['Blue', 'Green'], pts: [976,2640,892,2571,762,2479,638,2364,343,2161,265,2112,207,2085,161,2071,94,2055,-194,2001,-278,1988,-341,1983,-426,1984,-796,2005,-1004,2022,-1194,2028,-1296,2028,-1897,2008,-2400,2006] },
];
