// The MARTA timetable and the places trains stop: pure functions of the wall clock. No three.js, no DOM, no state, so
// `node --test` runs it and every browser computes the same trains. Only loaded when a station or an open stretch of
// track needs it; names, street doors and the map lines are in doors.js (loaded at boot).
//
// Frames. Every station has one frame: x/z of the middle of its platforms, `yaw` = compass heading of a SOUTHBOUND
// (Red, Gold) or WESTBOUND (Blue, Green) train there. Local -z = that heading, +x = its right hand, y 0 = platform
// floor = car floor. A `dir` 1 train (south/west) stands on track x = +h and moves to -z, a `dir` -1 train
// (north/east) on x = -h and moves to +z. A car never turns: its own axes are the station's, whichever way it runs.
// Positions are from line.json (OpenStreetMap track geometry); speeds and times are estimates.

export const HEADWAY = 120, ACC = 1.1, VMAX = 22, OPEN = 2.5, CLOSE = 3;
export const EDGE = 1.66, PLATFORM = 91.5, TRAIN = 94.2;   // platform edge from the track centre, half platform length, train length

// middle of each of the 12 door openings (1.30 m wide, both sides of the train), m from the middle of the train
export const DOORS_Z = [-41.14, -34.355, -27.585, -18.225, -11.455, -4.685, 4.685, 11.455, 18.225, 27.585, 34.355, 41.14], DOOR_W = 1.3;

// net -> stop -> frame, stops in dir 1 order. h = track centre from the middle; y = floor above the room's 3050; sides: which side of its track the platform is on,
// 'in' = island between the tracks, 'out' = side platforms, 'both'
export const FRAMES = {
  ns: {
    arts_center: { x: 924.33, z: -1610.00, yaw: 2.9810, h: 5.80, y: 0, sides: 'in' },
    midtown: { x: 1019.53, z: -705.56, yaw: 3.0886, h: 2.75, y: 0, sides: 'out' },
    north_avenue: { x: 956.18, z: 228.13, yaw: 3.3302, h: 2.80, y: 0, sides: 'out' },
    civic_center: { x: 910.58, z: 901.47, yaw: 3.1543, h: 2.45, y: 0, sides: 'out' },
    peachtree_center: { x: 900.56, z: 1674.49, yaw: 3.1535, h: 4.65, y: 0, sides: 'in' },
    five_points: { x: 526.65, z: 2301.60, yaw: 3.7411, h: 6.50, y: 0, sides: 'both' },
    airport: { x: -4523.5, z: 14801, yaw: Math.PI, h: 6.50, y: 35, sides: 'in' },    // raised, in the west end of the Domestic Terminal (tracks at x -4530 and -4517)
  },
  ew: {
    five_points: { x: 530.49, z: 2296.58, yaw: 5.3119, h: 7.50, y: 5.8, sides: 'both' },
    sec_district: { x: -35.39, z: 2039.75, yaw: 4.8951, h: 8.97, y: 0, sides: 'in' },
    vine_city: { x: -647.54, z: 2003.69, yaw: 4.6655, h: 6.64, y: 0, sides: 'in' },
  },
};

// stops in dir 1 order, metres between stops (mean of both tracks), dwell s, tail = metres run past an end station.
// Five Points to the Airport is about 11.7 km with six stations between: here one leg of 1,500 m (about 88 s).
const NET = {
  ns: { stops: Object.keys(FRAMES.ns), legs: [910, 942, 677, 773.5, 772, 1500], dwell: [22, 22, 22, 22, 22, 30, 30], tail: 150, loop: 1200, phase: 0, lines: ['Red', 'Gold'] },
  ew: { stops: Object.keys(FRAMES.ew), legs: [632, 616.5], dwell: [30, 22, 22], tail: 150, loop: 480, phase: 37, lines: ['Blue', 'Green'] },
};
export const DEST = { Red: ['Airport', 'North Springs'], Gold: ['Airport', 'Doraville'], Blue: ['H. E. Holmes', 'Indian Creek'], Green: ['Bankhead', 'Edgewood-Candler Park'] };   // [dir 1, dir -1]

// ---------------------------------------------------------------- motion
export const run = (L) => (L > (VMAX * VMAX) / ACC ? L / VMAX + VMAX / ACC : 2 * Math.sqrt(L / ACC));
export function dist(L, t) {   // metres covered t seconds after starting a run of L metres
  const T = run(L), a = Math.min(VMAX / ACC, T / 2);
  if (t <= 0) return 0;
  if (t >= T) return L;
  if (t < a) return 0.5 * ACC * t * t;
  return t > T - a ? L - 0.5 * ACC * (T - t) ** 2 : 0.5 * ACC * a * a + ACC * a * (t - a);
}
export const speed = (L, t) => { const T = run(L), a = Math.min(VMAX / ACC, T / 2); return t <= 0 || t >= T ? 0 : ACC * Math.min(t, a, T - t); };

// ---------------------------------------------------------------- one lap as a list of phases
for (const n of Object.values(NET)) {
  const P = n.phases = [], last = n.stops.length - 1;
  n.arrive = { 1: [], '-1': [] };
  let t = 0;
  const put = (kind, dur, o) => { P.push({ kind, t, dur, ...o }); t += dur; };
  const runs = n.legs.reduce((a, L) => a + run(L), 0) * 2, stops = n.dwell.reduce((a, d) => a + d, 0) * 2;
  const tail = run(n.tail), wait = (n.loop - runs - stops - 4 * tail) / 2;   // what is left is spent waiting at the two tails
  for (const dir of [1, -1]) for (let k = 0; k <= last; k++) {
    const i = dir === 1 ? k : last - k, j = i + dir;
    n.arrive[dir][i] = t;
    put('dwell', n.dwell[i], { dir, i, j: k < last ? j : i, end: k === last });
    if (k < last) { const L = n.legs[Math.min(i, j)]; put('run', run(L), { dir, i, j, L }); }
    else { put('out', tail, { dir, i, j: i, L: n.tail }); put('wait', wait, { dir, i, j: i, L: n.tail }); put('back', tail, { dir: -dir, i, j: i, L: n.tail }); }
  }
  n.wait = wait; n.lap = t;
  n.trains = n.loop / HEADWAY;
}
export const LINES = NET;
export const TRAINS = Object.entries(NET).flatMap(([k, n]) => Array.from({ length: n.trains }, (_, i) => k + i));   // ns0..ns9, ew0..ew3

const mod = (a, b) => ((a % b) + b) % b;
const netOf = (id) => id.slice(0, 2);

// Where train `id` is at time t (s, Date.now() / 1000). Fills and returns `o` (no allocation when you pass one):
//   id, net, line, dir            line changes never; dir 1 | -1 flips behind the end stations
//   stop, next                    the station whose frame `z` is in (switches half way), and the one it goes to
//   z                             centre of the train in that frame, m (0 = stopped at the platform); its track is x = dir * h
//   kind                          'dwell' | 'run' | 'out' | 'wait' | 'back' (the last three: behind an end station)
//   v, gone, L                    speed m/s, metres run on this leg, length of the leg
//   door                          0 shut .. 1 open; walkable while `open`
//   left                          seconds until this phase ends (dwell: until the train leaves)
//   end                           at, or behind, the last station of the map
export function where(id, t, o = {}) {
  const net = netOf(id), n = NET[net], k = +id.slice(2), tau = mod(t - n.phase - k * HEADWAY, n.loop);
  let p = n.phases[0];
  for (let i = 1; i < n.phases.length && n.phases[i].t <= tau; i++) p = n.phases[i];
  const u = tau - p.t, half = p.kind === 'run' && u >= p.dur / 2;
  o.id = id; o.net = net; o.line = n.lines[k % 2]; o.kind = p.kind; o.left = p.dur - u; o.end = !!p.end || p.j === p.i;
  o.dir = p.kind === 'wait' && u >= p.dur / 2 ? -p.dir : p.dir;         // the driver walks to the other cab, the train is on the other track
  o.stop = n.stops[half ? p.j : p.i]; o.next = n.stops[p.j]; o.L = p.L || 0;
  o.gone = p.kind === 'wait' ? p.L : p.L ? dist(p.L, u) : 0;
  o.v = p.kind === 'wait' || !p.L ? 0 : speed(p.L, u);
  o.z = p.kind === 'dwell' ? 0 : p.kind === 'run' ? (half ? p.dir * (p.L - o.gone) : -p.dir * o.gone)
    : p.kind === 'back' ? p.dir * (p.L - o.gone) : -p.dir * o.gone;     // out: on past the platform; back: in from the same side
  o.door = p.kind === 'dwell' ? Math.max(0, Math.min(1, u / OPEN, (p.dur - u) / CLOSE)) : 0;
  o.open = o.door > 0.6;
  return o;
}

// Next train at a station in one direction, for the platform sign: { id, line, dest, in } with `in` = seconds until it
// stops (0 while it stands there). skip = 1 gives the one after.
export function next(net, stop, dir, t, skip = 0, o = {}) {
  const n = NET[net], i = n.stops.indexOf(stop), s = t - n.phase - n.arrive[dir][i];
  let best = Infinity, b = 0;
  for (let k = 0; k < n.trains; k++) {
    let w = mod(k * HEADWAY - s, n.loop);                               // until train k arrives
    if (w > n.loop - n.dwell[i]) w -= n.loop;                           // it stands there since -w seconds
    if (w < best) { best = w; b = k; }
  }
  b = (b + skip) % n.trains; o.id = net + b; o.line = n.lines[b % 2];
  o.in = Math.max(0, best + skip * HEADWAY); o.dest = DEST[o.line][dir === 1 ? 0 : 1];
  return o;
}

// ---------------------------------------------------------------- frames
export function out(f, x, y, z, o = {}) {                               // local -> world (y relative to the room)
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  o.x = f.x + x * c - z * s; o.y = f.y + y; o.z = f.z + x * s + z * c; return o;
}
export function into(f, X, Y, Z, o = {}) {                              // world -> local
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw), dx = X - f.x, dz = Z - f.z;
  o.x = dx * c + dz * s; o.y = Y - f.y; o.z = dz * c - dx * s; return o;
}

// ---------------------------------------------------------------- the real track, for the maps and the open stretches
// p: x, z, ... in running order; s: metres along it, counted from its point `zero` (what is before that has s < 0).
const line = (p, zero = 0) => { const s = [0]; for (let i = 2; i < p.length; i += 2) s.push(s.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); const o = s[zero]; return { p, s: s.map((v) => v - o), L: s.at(-1) - o }; };
export const TRACK = {
  rg: line([960.6,-3078.7,942,-3044.7,929.3,-3018.4,910.2,-2972.5,900.5,-2944.9,888.7,-2903.9,880.3,-2864.7,875.5,-2831.4,873.7,-2813.6,872.5,-2791.2,872.5,-2776.1,882.1,-1884.5,885.9,-1836.2,908.3,-1674.1,927.6,-1552.3,956.7,-1358.3,994.5,-1091.9,996,-1077.3,1016.4,-713.1,1038.1,-278.8,1036.7,-242.2,1033.9,-205.7,1028.9,-169.3,919.4,406.5,914.2,457.4,907.2,969.3,903.8,1366,897.1,1603.6,895.3,1773.1,897,1826.1,896.5,1857.7,894.5,1867.8,891.7,1876.4,882.7,1892.9,835.5,1987.8,824,2006.8,812.1,2022,803,2031.7,791.5,2041.8,613,2191.7,597.8,2206.2,583.5,2221.3,559.9,2249.3,524,2300.1,275.7,2670.6]),
  wb: line([4410.8,1651.8,4383.5,1669.5,4360.5,1685.4,4305,1728.2,4278,1751.4,4255.3,1771.9,4230.8,1795.5,4092.6,1922.6,4029.3,1981.3,4003.4,2005.9,3971,2035.5,3922.3,2076.5,3907.7,2088.5,3870.7,2116.1,3833.2,2140,3798.6,2160.4,3762,2180.1,3728,2195.4,3687.2,2211.5,3645.6,2225.2,3603,2236.9,3549.2,2249.5,3303.8,2298.6,3136.3,2336.2,3038.8,2361.7,2977.5,2379.1,2876.2,2410.5,2826.3,2426.8,2763.6,2448.5,2703.7,2470.3,2530.1,2535.9,2471.1,2556.7,2124.6,2686.6,2022.8,2723.4,1922.7,2762.4,1855,2787.6,1793.9,2808,1745.9,2821,1717.6,2827.1,1672.8,2834.3,1642.6,2838,1605.6,2841.4,1378.8,2855.3,1355.9,2856.4,1330.6,2856.4,1318.4,2855.8,1295.7,2853.2,1266.4,2846.9,1247.3,2841.2,1221.9,2831.6,1200,2821.2,1182.8,2811.3,1167.9,2801.4,1142.3,2781.8,1109.3,2752.8,999.7,2660.4,963.4,2628.1,915.6,2588.6,892.1,2570.8,838.9,2535,777.7,2491.4,761.6,2478.7,733.9,2454.5,699.7,2420.2,670.4,2393.8,665.3,2387.9,637.6,2364.3,532.7,2292.7,459,2240.4,342.9,2160.5,264.7,2112.3,240.5,2099.7,207.2,2085.4,188.4,2078.3,160.9,2070.7,94,2054.6,-194.2,2001.2,-277.8,1988.1,-305.3,1985.2,-340.8,1983,-387.8,1982.9,-426.3,1984.2,-497.7,1987.8,-616.2,1995.6,-681.6,1998.6,-796,2005.2,-842.2,2008.4,-1004.2,2021.9,-1100.3,2026.2,-1193.6,2028.3,-1296.2,2027.6,-1897,2008,-2022.9,2006.5,-2623.8,2005.6,-2677.1,2006.6], 11),
  eb: line([-2692.1,2012,-2624.3,2010.9,-2022.9,2010.7,-1838.7,2014.1,-1295.7,2032.6,-1191.8,2033.5,-1100.1,2031.7,-933.7,2024.9,-778.3,2015.8,-615.7,2009,-476.5,2002.2,-426.9,1998.8,-391.6,1997.3,-348.1,1997,-319.8,1997.9,-289.3,2001.4,-248.4,2009.6,130.8,2079.5,177.1,2090.6,229.6,2106.5,267.8,2122.3,281,2128.6,298.3,2138.7,338,2166.1,400.6,2213.3,427,2231.9,639.6,2375.8,652.8,2385.6,665.9,2397,711.8,2444.4,733.2,2465.2,746.2,2476.7,775,2498,867,2559.1,901.9,2583.7,960.5,2632.1,1138.4,2783.9,1161.8,2802.6,1177.3,2813,1196.6,2824.4,1216.5,2833.9,1235.1,2841.7,1257.5,2849.2,1281.3,2855,1298.2,2857.8,1317.5,2859.9,1333.3,2860.5,1358.4,2860.3,1392.8,2858.4,1607.6,2845.2,1650.9,2841.5,1685.5,2837.1,1726.5,2829.7,1761,2821.7,1803.1,2809.7,1841.4,2796.7,1924.3,2766.7,2314.9,2619.6,2751.9,2456.6,2859.5,2420.6,2974.5,2384.5,3085.4,2353.6,3137.8,2339.9,3284.2,2307.3,3514.4,2260.4,3550.3,2253.7,3616.3,2238,3662.3,2224.3,3705.7,2208.8,3779.8,2177.1,3840.9,2143.1,3870.3,2123.7,3909.3,2094.5,3961.6,2051,4026.6,1992.5,4094.7,1926.4,4166.1,1860.8,4233.2,1797.8,4254.7,1779.1,4280.5,1755.6,4305.5,1734.1,4340.2,1706.3,4368.8,1685.3,4404.6,1661.2]),
};
export function at(T, s, o = {}) {
  let a = 1, b = T.s.length - 1;
  while (a < b) { const m = (a + b) >> 1; if (T.s[m] < s) a = m + 1; else b = m; }
  const u = Math.max(0, Math.min(1, (s - T.s[a - 1]) / (T.s[a] - T.s[a - 1]))), i = a * 2;
  o.x = T.p[i - 2] + (T.p[i] - T.p[i - 2]) * u; o.z = T.p[i - 1] + (T.p[i + 1] - T.p[i - 1]) * u;
  return o;
}
const S_RG = [1488.3, 2398.2, 3339.3, 4016.2, 4789.8, 5561.0, 7061.0], S_WB = [3717.2, 4351.7, 4970.2], S_EB = [3290.8, 2660.9, 2045.8];   // stops along rg, wb, eb

// The real x, z of a train (for the maps), from what where() returned. TRACK.rg ends just past the map's south edge: a train on its
// way to the Airport (S_RG past the end) leaves the map there and waits at the edge until it is back.
export function mapPos(w, o = {}) {
  const rg = w.net === 'ns', S = rg ? S_RG : S_WB, n = NET[w.net], i = n.stops.indexOf(w.stop), j = n.stops.indexOf(w.next);
  if (w.kind !== 'run') return at(rg ? TRACK.rg : TRACK.wb, S[i] - w.z, o);
  const from = j - w.dir;
  return at(rg ? TRACK.rg : TRACK.wb, S[from] + (S[j] - S[from]) * (w.gone / w.L), o);
}

// Blue and Green trains as the street sees them: they run on along the real track to both ends of TRACK instead of
// turning round behind the end stations (nobody can ride there, so nobody can tell), and stop at the three stations in
// the open east of Five Points: Georgia State, King Memorial, Inman Park. At the stations you can enter they are the
// trains of where(). fn(track 'wb' | 'eb', s, v, line, trip) for every train; s = metres along TRACK[track] of its middle.
const OUT = [['wb', 1, [-324, 2016.8, 3053.9, ...S_WB], 3], ['eb', -1, [...[...S_EB].reverse(), 3954.2, 4995.3, 7341], 0]].map(([track, dir, S, k]) => {   // k: where the first stop you can enter is in S
  const n = NET.ew, T = TRACK[track], I = S.map((_, i) => (i < k || i > k + 2 ? -1 : dir === 1 ? i - k : 2 - i + k));   // index in n.stops, -1 = outdoors only
  const stay = I.map((i) => n.dwell[i] ?? 22), L = S.slice(1).map((v, i) => (I[i] < 0 || I[i + 1] < 0 ? v - S[i] : n.legs[Math.min(I[i], I[i + 1])])), t = I.map((i) => n.arrive[dir][i]);
  for (let i = k - 1; i >= 0; i--) t[i] = t[i + 1] - run(L[i]) - stay[i];
  for (let i = k + 3; i < S.length; i++) t[i] = t[i - 1] + stay[i - 1] + run(L[i - 1]);
  const ramp = VMAX / ACC, d0 = 0.5 * VMAX * ramp, last = S.length - 1;
  return { track, S, L, t, stay, last, ramp, d0, from: t[0] - ramp - (S[0] - T.s[0] - d0) / VMAX, to: t[last] + stay[last] + ramp + (T.L - S[last] - d0) / VMAX };
});
export function outdoor(t, fn) {
  const n = NET.ew, now = t - n.phase;
  for (const { track, S, L, t: A, stay, last, ramp, d0, from, to } of OUT) for (let j = Math.ceil((now - to) / HEADWAY); j <= Math.floor((now - from) / HEADWAY); j++) {
    const u = now - j * HEADWAY, gone = (b) => (b < ramp ? 0.5 * ACC * b * b : d0 + VMAX * (b - ramp));
    let i = 0;
    while (i < last && u >= A[i + 1]) i++;
    const b = u - A[i] - stay[i];   // seconds since it left stop i
    if (u < A[0]) fn(track, S[0] - gone(A[0] - u), Math.min(VMAX, ACC * (A[0] - u)), n.lines[mod(j, 2)], j);
    else if (b <= 0) fn(track, S[i], 0, n.lines[mod(j, 2)], j);
    else if (i === last) fn(track, S[i] + gone(b), Math.min(VMAX, ACC * b), n.lines[mod(j, 2)], j);
    else fn(track, S[i] + (S[i + 1] - S[i]) * (dist(L[i], b) / L[i]), speed(L[i], b), n.lines[mod(j, 2)], j);
  }
}
