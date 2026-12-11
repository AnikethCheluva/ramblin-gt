// The GT Police traffic stop in numbers: which street has which limit, when a car is too fast, where it is waved to the
// kerb and how it is steered there. Plain functions without three.js (test/gtpd.test.js); src/modules/gtpd_patrol.js uses them.

export const OVER = 25;                          // mph over the limit that nobody minds: without Shift no car gets there
export const BOX = [-1100, -1400, 1000, 500];    // campus and the streets round it: x0, z0, x1, z1. Patrol cars stay in it
const FAST = 1.5;                                // s of that before it counts
// Atlanta's 25 mph where no limit is mapped. Anything that is not here (motorways, ramps, service drives, paths) has none.
const LIMIT = { residential: 25, living_street: 25, unclassified: 25, tertiary: 25, secondary: 30, primary: 35, trunk: 35 };
const STREET = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)(_link)?$/;

export const inBox = (x, z, m = 0) => x > BOX[0] + m && x < BOX[2] - m && z > BOX[1] + m && z < BOX[3] - m;
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const named = (r) => `${r.kind}|${r.name}`;

// mph on road r, 0 where nobody watches. same: named(r) -> the lowest limit mapped on a street of that name (a street with
// a limit on one stretch has it on the others). Never over 35: two bits of 10th Street say 55 by mistake.
export function limitOf(r, same) {
  if (!LIMIT[r.kind] || r.tunnel || r.closed || (r.mph && r.mph < 15)) return 0;   // 5 mph: a drive between houses
  return Math.min(35, r.mph || (r.name && same?.get(named(r))) || LIMIT[r.kind]);
}

// How long a car has been too fast. tick(): true once, then not before the pause is over.
export function createNotice() {
  let t = 0, pause = 0;
  return {
    tick(dt, mph, limit) {
      if (pause > 0) { pause -= dt; t = 0; return false; }
      t = limit && mph >= limit + OVER ? t + dt : Math.max(0, t - 2 * dt);
      return t >= FAST - 1e-6;
    },
    rest(s) { pause = s; t = 0; },
    get pause() { return pause; },
  };
}

// May a stop go on? o: what is true of the player right now. The first of these that is wrong ends it at once.
export const mayGoOn = (o) => o.play && !o.inside && o.car && !o.police && !o.activity && !o.party && !o.riders && !o.air && o.on;
// May one start? Also not in the first 20 s after a jump, a change of vehicle or the start of the game.
export const mayStop = (o) => mayGoOn(o) && o.since >= 20;

// The streets inside the box, in cells of 40 m.
const CELL = 40;
export function roadIndex(roads) {
  const same = new Map(), cells = new Map(), nodes = new Map(), segs = [];
  const near = (x, z) => inBox(x, z, -100);
  for (const r of roads) if (r.mph >= 15 && LIMIT[r.kind]) same.set(named(r), Math.min(same.get(named(r)) ?? 99, r.mph));
  for (const r of roads) {
    if (!STREET.test(r.kind)) continue;
    const mph = limitOf(r, same), p = r.pts;
    for (let i = 0; i + 3 < p.length; i += 2) {
      if (!near(p[i], p[i + 1]) && !near(p[i + 2], p[i + 3])) continue;
      const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
      if (L < 0.05) continue;
      const s = { r, mph, L, ax: p[i], az: p[i + 1], bx: p[i + 2], bz: p[i + 3], ux: (p[i + 2] - p[i]) / L, uz: (p[i + 3] - p[i + 1]) / L, a: null, b: null };
      for (const [end, x, z] of [['a', s.ax, s.az], ['b', s.bx, s.bz]]) { const k = `${Math.round(x * 10)},${Math.round(z * 10)}`; if (!nodes.has(k)) nodes.set(k, []); s[end] = nodes.get(k); s[end].push(s); }
      const n = segs.push(s) - 1;   // mph 0 (ramps, turn lanes): only an arm of a junction, and asphalt
      for (let d = 0, last = ''; d <= Math.ceil(L / 10); d++) {   // every cell it runs through
        const t = Math.min(L, d * 10), c = `${Math.floor((s.ax + s.ux * t) / CELL)},${Math.floor((s.az + s.uz * t) / CELL)}`;
        if (c !== last) { if (!cells.has(c)) cells.set(c, []); cells.get(c).push(n); last = c; }
      }
    }
  }
  // The street a car at (x, z) with that heading is on: out = { s (segment), dir (1: along its points), t (m from where it
  // enters it), off (m right of the middle) }, or null. One-way streets too, whichever way it goes.
  const hit = { s: null, dir: 1, t: 0, off: 0 };
  function nearest(x, z, yaw) {
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    let best = Infinity;
    hit.s = null;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const list = cells.get(`${i},${j}`);
      if (list) for (const n of list) {
        const s = segs[n], along = fx * s.ux + fz * s.uz;
        if (!s.mph || Math.abs(along) < 0.7) continue;
        const dx = x - s.ax, dz = z - s.az, t = clamp(dx * s.ux + dz * s.uz, 0, s.L), d = Math.hypot(dx - s.ux * t, dz - s.uz * t);
        if (d >= best || d > s.r.width / 2 + 3) continue;
        const dir = along > 0 ? 1 : -1;
        best = d; hit.s = s; hit.dir = dir; hit.t = dir > 0 ? t : s.L - t; hit.off = dir * (dx * -s.uz + dz * s.ux);
      }
    }
    return hit.s && hit;
  }
  // Is (x, z) on the asphalt of a street or a ramp? A cycle track with posts is not.
  function paved(x, z) {
    const list = cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
    return !!list && list.some((n) => { const s = segs[n], dx = x - s.ax, dz = z - s.az, t = clamp(dx * s.ux + dz * s.uz, 0, s.L); return !s.r.tunnel && Math.hypot(dx - s.ux * t, dz - s.uz * t) < kerb(s, dx * -s.uz + dz * s.ux > 0 ? 1 : -1); });
  }
  return { nearest, paved, segs: segs.filter((s) => s.mph) };
}

// The right-hand kerb a car can stand at, m from the middle of the road: a cycle track with posts lies inside the kerb.
function kerb(s, dir) {
  const r = s.r, track = r.cycle && (r.cycle === 1) === (dir < 0);
  return r.width / 2 - (track ? (dir > 0 ? r.inR : r.inL) : 0);
}
// The way ahead of `at` (a result of nearest), straight on through joints and junctions, up to `len` m:
// { P: [x, z, m from here, kerb, ...] per corner, no: [from, to] stretches where nobody should stand, L }.
export function wayAhead(at, len = 300) {
  let { s, dir } = at, d = -at.t;   // d: where this segment starts
  const P = [], no = [];
  for (let n = 0; n < 80; n++) {
    const a = dir > 0 ? [s.ax, s.az] : [s.bx, s.bz], end = dir > 0 ? s.b : s.a, ux = dir * s.ux, uz = dir * s.uz;
    P.push(a[0], a[1], d, kerb(s, dir));
    if (s.r.bridge) no.push([d - 5, d + s.L + 5]);
    d += s.L;
    if (end.length > 2) no.push([d - 14, d + 14]);   // a junction, with its crosswalks
    let next = null, best = 0.866;                   // the straightest way on, no sharper than 30 degrees
    for (const o of end) {
      if (o === s || !o.mph) continue;
      const od = o.a === end ? 1 : -1, cs = od * (ux * o.ux + uz * o.uz) + (o.r === s.r ? 0.01 : 0);
      if (cs > best && !(o.r.oneway && od < 0 && !(s.r.oneway && dir < 0))) { best = cs; next = [o, od]; }
    }
    if (d > len || !next) { P.push(a[0] + ux * s.L, a[1] + uz * s.L, d, kerb(s, dir)); if (!next) no.push([d - 10, d + 99]); break; }
    [s, dir] = next;
  }
  return { P, no, L: d };
}
// The point s m along way w and off m to the right of its middle: out = { x, z, yaw, kerb }.
export function onWay(w, s, off, out) {
  const { P } = w;
  let i = 0;
  while (i + 11 < P.length && P[i + 6] < s) i += 4;
  const L = Math.hypot(P[i + 4] - P[i], P[i + 5] - P[i + 1]) || 1, ux = (P[i + 4] - P[i]) / L, uz = (P[i + 5] - P[i + 1]) / L, t = s - P[i + 2];
  out.x = P[i] + ux * t - uz * off; out.z = P[i + 1] + uz * t + ux * off; out.yaw = Math.atan2(ux, -uz); out.kerb = P[i + 3];
  return out;
}
// Where (x, z) is on it: [m along, m to the right of the middle].
const PRJ = [0, 0];
export function project(w, x, z) {
  const { P } = w;
  let best = Infinity;
  for (let i = 0; i + 7 < P.length; i += 4) {
    const L = P[i + 6] - P[i + 2], ux = (P[i + 4] - P[i]) / L, uz = (P[i + 5] - P[i + 1]) / L, dx = x - P[i], dz = z - P[i + 1], t = clamp(dx * ux + dz * uz, 0, L), d = Math.hypot(dx - ux * t, dz - uz * t);
    if (d < best) { best = d; PRJ[0] = P[i + 2] + t; PRJ[1] = dz * ux - dx * uz; }
  }
  return PRJ;
}

const brakes = (c) => Math.min(6.5, 0.75 * c.brake), Q = { x: 0, z: 0, yaw: 0, kerb: 0 }, Q2 = { ...Q }, Q3 = { ...Q };
// The speed for the bends within braking distance: half of what the tyres hold.
function bend(c, w, s, v) {
  const B = brakes(c), reach = 10 + (v * v) / (2 * B);
  let m = 99;
  for (let d = 0; d <= reach; d += 10) {
    const k = Math.abs(wrap(onWay(w, s + d + 12, 0, Q2).yaw - onWay(w, s + d, 0, Q).yaw)) / 12;
    if (k > 0.002) m = Math.min(m, Math.sqrt((0.5 * c.grip) / k + 2 * B * Math.max(0, d - 4)));
  }
  return m;
}
// How far right of the middle the car drives s m along way w, on its way to spot: in its lane as long as it can (cars park
// at the kerb before the spot), then over, and straight for the last 10 m.
const aside = (v, d) => Math.max(8, 1.4 * Math.min(v, 15) * Math.sqrt(Math.abs(d)));   // m that a change of d m takes
const side = (w, s, edge) => Math.max(0, onWay(w, s, 0, Q3).kerb - edge);   // as far right as it can drive; 0 beside a cycle track
export function lane(w, spot, s) {
  const k = clamp((s - spot.from) / (spot.s - 10 - spot.from), 0, 1), lim = side(w, s, spot.edge);
  return clamp(spot.off0 + (spot.off - spot.off0) * k * k * (3 - 2 * k), -lim, lim);
}
// Where car c ({ v, brake, grip, hw, off: m right of the middle now }) at the start of way w can stand: { s (m along), off
// (m right of the middle), and the way there for lane() }, or null.
// free(x, z, yaw, stand): no wall, post or parked car is there; stand: it is also a good place to stand.
export function place(c, w, free = () => true) {
  const v = Math.abs(c.v), edge = c.hw + 0.4;   // edge: from the middle of the car to the kerb
  if (v > 1.2 * bend(c, w, 0, v)) return null;   // it would not get round the next bend: later
  const lim = side(w, 0, edge), off0 = clamp(c.off, -lim, lim), ok = (spot, s, stand) => { onWay(w, s, lane(w, spot, s), Q2); return free(Q2.x, Q2.z, Q2.yaw, stand); };
  const first = Math.max(25, (v * v) / (2 * brakes(c)) + v * 0.3, 14 + aside(v, side(w, 30, edge) - off0));
  let seen = 6;   // its own lane is free up to here
  for (let s = first; s <= Math.min(first + 90, w.L - 6); s += 5) {
    if (w.no.some(([a, b]) => s + 4 > a && s - 14 < b)) continue;   // the patrol car stands behind it
    const off = side(w, s, edge), spot = { s, off, off0, edge, from: s - 10 - aside(v, off - off0) };
    if (spot.from < 0) continue;   // too little room to get over there
    for (; seen < spot.from; seen += 3) if (!ok(spot, seen)) return null;   // something stands in its lane
    let good = true;
    for (let d = Math.max(spot.from, 6); good && d < s - 16; d += 3) good = ok(spot, d);
    for (let d = -16; good && d <= 9; d += 3) good = ok(spot, s + d, true);   // to 9 m ahead: it must be able to drive on
    if (good) return spot;
  }
  return null;
}
// One step of the way to the kerb: stick and handbrake for car c ({ x, z, yaw, v, brake, grip, hw }) into out.
// True when it only has to stand still.
export function pullOver(c, w, spot, out) {
  const [s, o] = project(w, c.x, c.z), left = spot.s - s, B = brakes(c), v = Math.abs(c.v);
  out.hold = false;
  onWay(w, s, 0, Q);
  const lost = Math.abs(o) > Q.kerb + 8 || Math.abs(wrap(Q.yaw - c.yaw)) > 1.05;   // spun or off the street: it stops where it is
  if (lost || left < 0.5 || (v < 0.8 && left < 3)) {
    out.x = 0; out.hold = v < 3; out.y = out.hold ? 0 : -0.8;   // the handbrake: holds on a hill, never becomes the reverse gear
    return out.hold;
  }
  const t = s + 4 + 0.5 * v;
  onWay(w, t, Math.min(lane(w, spot, t), onWay(w, t, 0, Q).kerb - spot.edge - 0.03 * v), Q);   // fast, it keeps off the kerb
  out.x = clamp(1.8 * wrap(Math.atan2(Q.x - c.x, c.z - Q.z) - c.yaw), -1, 1);
  out.y = clamp(0.5 * (Math.min(Math.sqrt(2 * B * left), bend(c, w, s, v)) - v), -0.8, 0.4);
  return false;
}
