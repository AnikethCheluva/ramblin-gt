// Stinger buses (research/stinger.md, research/stinger_routes.json): Georgia Tech's campus buses on their seven
// weekday routes, with the real stops, run times and service hours from the live tracker and the PTS schedule.
//
// - Where a bus is is a pure function of the wall clock (Date.now) and its route slot, so every player sees the same
//   bus at the same place. The game clock (ctx.clock.hour) only decides how many buses each route runs.
// - Speeds: buses pull away at 1.0 m/s2, drive at the street's speed limit (25 mph on campus), slow for curves and brake
//   at 1.2 m/s2. What the tracker's time to the next stop has left over, a bus spends standing at the stop, 12 to 22 s.
// - Each route's tracker path (street centrelines) is resampled every ~2 m and moved into the right-hand kerb lane of
//   the nearest OSM street (between its bike and parking lanes); heights come from ctx.ground.visibleAt. Buses pull to
//   the kerb at each stop (into the bike or parking lane where there is one) and dwell with the doors open.
// - A bus never drives into the player or the Wreck: it slows and waits behind them, then catches up at the stops.
//   That hold is a local pose offset along the lane (slot.lag); the timetable itself never changes. Buses within
//   DRAW_FAR of the camera stop the same way at red signals (ctx.signals.stopAhead), 0.5 m short of the stop bar; the
//   next-stop ETA adds the time a bus is held back, and a bus out of sight drops it. A late bus still calls at its stops.
// - Two bodies, one draw call: ENC E-Z Rider II hybrids (Gold, Clough, Green) and StarTrans Senator II diesels (Red,
//   Blue, Northside, Emory). Each instance collapses the body it is not. Livery white / Tech Gold / navy, plain block
//   letters "STINGER" on the sides, route name and colour on an amber destination sign. No logos.
// - Draw calls: buses 1 (+1 shadow), stop poles 1. Solid to the walker (pushed aside) and to the Wreck (stopped) when
//   they run into a bus.
// - Ride: at a stop press Q by the front door. Q while riding gets off at the next stop (at once if standing).
//
//   ctx.stingers = { routes, stops, buses (live poses), ride: { slot, want }, ms (update cost) }
// ponytail: weekday service only (the weekend routes are left out); add a day switch if weekend play matters.
import * as THREE from 'three';
import { CY_W } from '../core/data.js';
import { apart } from '../landmarks/_apart.js';

const STEP = 2, DWELL = [12, 22], LATE = 9, LAYOVER = 40, DRAW_FAR = 1500;   // s a bus stands at a stop: shortest, longest
const MPH = 0.447, LIMIT = { trunk: 35, primary: 35, secondary: 30, service: 15, living_street: 15 };   // where the map has no speed limit; 25 elsewhere
const WRECK_C = [0.95, -0.15, -1.25];   // wreck.js collision circles (centre offsets along its axis, radius 0.83)
const RB = [[7, 7.25, 1], [7.25, 7.5, 2], [7.5, 17, 3], [17, 20, 2], [20, 22, 1]];
// key (in DATA), HUD name, destination sign, tracker colour, body (0 hybrid, 1 diesel), weekday [from h, to h, buses]
const ROUTES = [
  { key: 'Gold', name: 'Gold Route', sign: 'GOLD ROUTE', col: '#E0C43A', type: 0, svc: [[5.25, 6.5, 1], [6.5, 7, 2], [7, 8, 3], [8, 17.5, 4], [17.5, 19, 3], [19, 22, 2], [22, 24, 1]] },
  { key: 'Clough', name: 'Clough Route', sign: 'CLOUGH', col: '#391B69', type: 0, svc: [[7.5, 7.75, 1], [7.75, 10, 2], [10, 17.5, 3], [17.5, 22, 2], [22, 24, 1]] },
  { key: 'Red', name: 'Red Route', sign: 'RED ROUTE', col: '#FF0000', type: 1, svc: RB },
  { key: 'Blue', name: 'Blue Route', sign: 'BLUE ROUTE', col: '#0000CF', type: 1, svc: RB },
  { key: 'Green', name: 'Green Route', sign: 'GREEN ROUTE', col: '#4AB335', type: 0, svc: [[6.75, 8.25, 1], [8.25, 19, 2]] },
  { key: 'Northside Dr. - Atlantic Station', name: 'Northside – Atlantic Station', sign: 'ATLANTIC STN', col: '#C962E0', type: 1, svc: [[7.25, 19, 1]] },
  { key: 'Emory', name: 'Emory Route', sign: 'EMORY', col: '#E35BE3', type: 1, svc: [[7.25, 19.25, 1]] },
];
// Bodies, facing -z, origin on the ground mid-length. fAx / rAx: axle z; doors: door centre z (right side, +x);
// letL / letR: "STINGER" box on the left / right side [z0, z1, y0, y1], clear of the doors, about the photos' size.
const TYPES = [
  { len: 10.83, hw: 1.295, fAx: -3.05, rAx: 2.55, doors: [-4.65, 1.2], letL: [-0.6, 3.9, 1.05, 2.15], letR: [-4.0, 0.45, 1.05, 2.15] },   // ENC E-Z Rider II 35 ft
  { len: 11.5, hw: 1.22, fAx: -4.8, rAx: 2.35, doors: [-3.8], letL: [-1.9, 2.5, 1.45, 2.5], letR: [-1.9, 2.5, 1.45, 2.5] },              // StarTrans Senator II HD
];
const PAINT = 0, GLASS = 1, SIGN = 2, HEAD = 3, TAIL = 4, DOOR = 5, PLATE = 6, PLAIN = 7;   // PLAIN: paint on something other than a bus
const WHITE = '#F2F2EE', GOLD = '#B3A369', NAVY = '#003057', GL = '#151A1F', BLACK = '#18191B', TYRE = '#1C1C1E', RIM = '#A9ADB1', DARK = '#0B0D0F';
const DRIVE = /^(trunk|primary|secondary|tertiary|unclassified|residential|service|living_street)(_link)?$/;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export async function init(ctx) {
  const { scene, collide, avatar: A, input } = ctx;
  const T = ctx.terrain;
  const surf = (x, z) => (ctx.ground?.visibleAt ? ctx.ground.visibleAt(x, z) : ctx.heightAt(x, z));

  // ---------------------------------------------------------------- streets near a point (for the kerb lane)
  const RC = 24, roadGrid = new Map();
  for (const r of ctx.world.roads) {
    if (!DRIVE.test(r.kind) || r.tunnel) continue;
    const p = r.pts;
    for (let i = 0; i + 3 < p.length; i += 2) {   // every cell the segment crosses (OSM segments run up to ~1 km)
      const n = Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / (RC / 2));
      let last = NaN;
      for (let q = 0; q <= n; q++) {
        const key = Math.floor((p[i] + ((p[i + 2] - p[i]) * q) / n) / RC) * 100000 + Math.floor((p[i + 1] + ((p[i + 3] - p[i + 1]) * q) / n) / RC);
        if (key === last) continue;
        last = key;
        let a = roadGrid.get(key);
        if (!a) roadGrid.set(key, (a = []));
        if (a[a.length - 1] !== i || a[a.length - 2] !== r) a.push(r, i);
      }
    }
  }
  for (const [k, l] of roadGrid) roadGrid.set(k, l.slice());   // (without the room to grow)
  // The street that runs along (tx, tz) at (x, z): out = [lane centre right of its centreline, half width, nearest
  // centreline point x, z, half width to the kerb lane's usable edge, speed limit (m/s)]. False if there is none within 9 m.
  function laneOf(x, z, tx, tz, out) {
    let best = 9 + 6, br = null, fw = true;
    const ci = Math.floor(x / RC), cj = Math.floor(z / RC);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const list = roadGrid.get((ci + a) * 100000 + cj + b);
      if (!list) continue;
      for (let n = 0; n < list.length; n += 2) {
        const r = list[n], i = list[n + 1], p = r.pts;
        const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L2 = dx * dx + dz * dz || 1;
        const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), d = Math.sqrt((ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2);
        if (d > 9 || (r.oneway && dx * tx + dz * tz < 0)) continue;   // never against a one-way street
        const sc = d + 6 * (1 - Math.abs(dx * tx + dz * tz) / Math.sqrt(L2));
        if (sc < best) { best = sc; br = r; out[2] = ax + dx * t; out[3] = az + dz * t; fw = dx * tx + dz * tz >= 0; }
      }
    }
    if (!br) return false;
    // Travel lanes sit between the bike, parking and cycle lanes (road.inL / inR), as ground.js paints them (and
    // npcs.js drives them); the bus takes the kerb-side travel lane, and on lanes too narrow for it keeps its body
    // 0.15 m clear of the painted centre line (over the bike or parking lane) so oncoming traffic can pass. A cycle track along a kerb (road.cycle) takes CY_W off that side.
    const h = br.width / 2, e0 = -h + br.inL, e1 = h - br.inR, W = e1 - e0;
    const n = br.oneway ? br.lanes || Math.max(1, Math.round(W / 3.4)) : Math.max(2, br.lanes || 2 * Math.round(W / 7)), w = W / n;
    out[0] = fw ? e1 - w / 2 : -e0 - w / 2;   // centre of the kerb travel lane, right of travel
    if (!br.oneway) { const uc = br.lanesBack ? e0 + w * Math.min(br.lanesBack, n - 1) : (e0 + e1) / 2; out[0] = Math.max(out[0], (fw ? uc : -uc) + 1.45); }
    out[1] = h;
    out[5] = MPH * Math.min(35, br.mph || LIMIT[br.kind] || 25);
    out[4] = h - ((fw ? br.cycle > 1 : br.cycle === 1) ? CY_W[br.cycle] : 0);   // the kerb a bus may pull to: never into a cycle track on its right
    return true;
  }

  // Keep (x, z) on the asphalt: if it is beyond `margin` inside the edge of the nearest street (within 12 m of it),
  // move it towards that street's centreline. Returns [x, z, distance from the nearest street edge (< 12)] in `o`.
  function onRoad(x, z, margin, o) {
    let best = 12, bx = 0, bz = 0, bd = 0, bh = 0;
    const ci = Math.floor(x / RC), cj = Math.floor(z / RC);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const list = roadGrid.get((ci + a) * 100000 + cj + b);
      if (!list) continue;
      for (let n = 0; n < list.length; n += 2) {
        const r = list[n], i = list[n + 1], p = r.pts;
        const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L2 = dx * dx + dz * dz || 1;
        const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.sqrt((px - x) ** 2 + (pz - z) ** 2);   // (Math.hypot is several times slower)
        const e = d - r.width / 2;
        if (e < best) { best = e; bx = px; bz = pz; bd = d; bh = r.width / 2; }
      }
    }
    o[0] = x; o[1] = z; o[2] = best;
    const lim = Math.max(0, bh - margin);
    if (best < 12 && bd > lim) { const f = lim / bd; o[0] = bx + (x - bx) * f; o[1] = bz + (z - bz) * f; }
    return o;
  }

  // ---------------------------------------------------------------- routes: lane samples, stops, timetable
  const routes = [], tmp = [0, 0, 0, 0, 0, 0];
  const offMap = (x, z) => x < T.x0 + 20 || x > T.xMax - 20 || z < T.z0 + 20 || z > T.zMax - 20;
  ROUTES.forEach((def, ri) => {
    const raw = DATA[def.key];
    let n = raw.path.length / 2;
    const P = raw.path;
    if (Math.hypot(P[0] - P[n * 2 - 2], P[1] - P[n * 2 - 1]) < 0.5) n--;   // closed loop: drop the repeated first point
    const cum = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; cum[i + 1] = cum[i] + Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]); }
    const L = cum[n], N = Math.max(8, Math.round(L / STEP)), st = L / N;
    const CX = new Float32Array(N), CZ = new Float32Array(N), HID = new Uint8Array(N);
    for (let k = 0, sg = 0; k < N; k++) {
      const s = k * st;
      while (cum[sg + 1] < s) sg++;
      const j = (sg + 1) % n, sl = cum[sg + 1] - cum[sg], u = sl > 0 ? (s - cum[sg]) / sl : 0;
      CX[k] = P[sg * 2] + (P[j * 2] - P[sg * 2]) * u; CZ[k] = P[sg * 2 + 1] + (P[j * 2 + 1] - P[sg * 2 + 1]) * u;
      HID[k] = sl > 600 || offMap(CX[k], CZ[k]) ? 1 : 0;   // the Emory path's straight jump between its cut ends
    }
    // kerb-lane offset from the street underneath, filled where there is none, then smoothed over ~20 m
    // The tracker path runs up to ~5 m off the OSM centreline, so the lane hangs off the centreline itself (snapped).
    const OFF = new Float32Array(N).fill(NaN), HW = new Float32Array(N).fill(NaN), TX = new Float32Array(N), TZ = new Float32Array(N);
    const SX = Float32Array.from(CX), SZ = Float32Array.from(CZ);
    for (let k = 0; k < N; k++) {
      const a = (k + N - 2) % N, b = (k + 2) % N;
      let tx = CX[b] - CX[a], tz = CZ[b] - CZ[a];
      const l = Math.hypot(tx, tz) || 1;
      TX[k] = tx /= l; TZ[k] = tz /= l;
      if (laneOf(CX[k], CZ[k], tx, tz, tmp)) { OFF[k] = tmp[0]; HW[k] = tmp[1]; SX[k] = tmp[2]; SZ[k] = tmp[3]; }
    }
    let lo = 1.8, lh = 3.8;
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < N; k++) {
      if (Number.isNaN(OFF[k])) { if (pass) { OFF[k] = lo; HW[k] = lh; } } else { lo = OFF[k]; lh = HW[k]; }
    }
    const RX = new Float64Array(N), RZ = new Float64Array(N), KR = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      let so = 0, sh = 0, sx = 0, sz = 0;
      for (let d = -5; d <= 5; d++) { const q = (k + d + N) % N; so += OFF[q]; sh += HW[q]; if (d * d <= 9) { sx += SX[q]; sz += SZ[q]; } }
      so /= 11; sh /= 11; sx /= 7; sz /= 7;
      if (HID[k]) { sx = CX[k]; sz = CZ[k]; }
      RX[k] = sx - TZ[k] * so; RZ[k] = sz + TX[k] * so;
      KR[k] = Math.max(1.4, sh - so);
    }
    // Clean the lane: drop samples that step backwards (inside corners, where the kerb offset is wider than the turn
    // radius), round the corners (passes of 1-2-1, ~4 m) and resample every STEP metres. O = source sample.
    const qx = [], qz = [], qo = [];
    for (let k = 0; k < N; k++) {
      const c = qx.length;
      if (c && !HID[k] && (RX[k] - qx[c - 1]) * TX[k] + (RZ[k] - qz[c - 1]) * TZ[k] < 0.5) continue;
      qx.push(RX[k]); qz.push(RZ[k]); qo.push(k);
    }
    const Q = qx.length;
    // then keep the body on the asphalt (1.4 m inside the edge), ease that, and clamp again
    const pull = () => { for (let k = 0; k < Q; k++) if (!HID[qo[k]]) { onRoad(qx[k], qz[k], 1.4, tmp); qx[k] = tmp[0]; qz[k] = tmp[1]; } };
    for (let pass = 0; pass < 8; pass++) {
      if (pass === 6) pull();
      let px = qx[Q - 1], pz = qz[Q - 1];
      const fx = qx[0], fz = qz[0];
      for (let k = 0; k < Q; k++) {
        const nx = k + 1 < Q ? qx[k + 1] : fx, nz = k + 1 < Q ? qz[k + 1] : fz, cx = qx[k], cz = qz[k];
        if (!HID[qo[k]]) { qx[k] = (px + 2 * cx + nx) / 4; qz[k] = (pz + 2 * cz + nz) / 4; }
        px = cx; pz = cz;
      }
    }
    pull();
    const qc = new Float64Array(Q + 1);
    for (let k = 0; k < Q; k++) { const j2 = (k + 1) % Q; qc[k + 1] = qc[k] + Math.hypot(qx[j2] - qx[k], qz[j2] - qz[k]); }
    const NL = Math.max(8, Math.round(qc[Q] / STEP)), lst = qc[Q] / NL;
    const LX = new Float32Array(NL), LZ = new Float32Array(NL), LY = new Float32Array(NL), KERB = new Float32Array(NL), LH = new Uint8Array(NL), O = new Int32Array(NL);
    for (let k = 0, sg = 0; k < NL; k++) {
      const sv = k * lst;
      while (qc[sg + 1] < sv) sg++;
      const j2 = (sg + 1) % Q, sl = qc[sg + 1] - qc[sg], u = sl > 0 ? (sv - qc[sg]) / sl : 0;
      LX[k] = qx[sg] + (qx[j2] - qx[sg]) * u; LZ[k] = qz[sg] + (qz[j2] - qz[sg]) * u;
      O[k] = qo[sg]; KERB[k] = KR[qo[sg]]; LH[k] = HID[qo[sg]] | HID[qo[j2]];
    }
    // At the inside of a street corner the kept samples lie on either side of it, and the line between them cuts the corner
    // (off the asphalt by up to 0.8 m): pull the lane in there again, eased over 12 m each way.
    const cutC = new Uint8Array(NL);
    for (let k = 0; k < NL; k++) if (!LH[k] && onRoad(LX[k], LZ[k], 1.4, tmp)[2] > -1.3 && tmp[2] < 3) for (let d = -6; d <= 6; d++) cutC[(k + d + NL) % NL] = 1;
    for (let pass = 0; pass < 12; pass++) for (let k = 0; k < NL; k++) {
      if (!cutC[k] || LH[k]) continue;
      const a = (k + NL - 1) % NL, b = (k + 1) % NL;
      if (pass < 11) { LX[k] = (LX[a] + 2 * LX[k] + LX[b]) / 4; LZ[k] = (LZ[a] + 2 * LZ[k] + LZ[b]) / 4; }
      onRoad(LX[k], LZ[k], 1.4, tmp); LX[k] = tmp[0]; LZ[k] = tmp[1];
    }
    // Heights: the visible ground (decks included), except a deck far above the road just behind (passing under a
    // bridge, e.g. Tech Pkwy under Northside Dr): there the terrain. Start where no deck is; ease deck-end steps.
    let k0 = 0;
    while (k0 < NL - 1 && Math.abs(surf(LX[k0], LZ[k0]) - ctx.heightAt(LX[k0], LZ[k0])) > 0.05) k0++;
    for (let i = 0, prev = surf(LX[k0], LZ[k0]); i < NL; i++) {
      const k = (k0 + i) % NL;
      let y = surf(LX[k], LZ[k]);
      if (y - prev > 3) y = ctx.heightAt(LX[k], LZ[k]);
      LY[k] = prev = y;
    }
    for (let pass = 0; pass < 3; pass++) {
      let py = LY[NL - 1];
      const f0 = LY[0];
      for (let k = 0; k < NL; k++) { const c = LY[k], ny = k + 1 < NL ? LY[k + 1] : f0; LY[k] = Math.max(c - 0.06, (py + 2 * c + ny) / 4); py = c; }
    }
    for (let k = 0; k < NL; k++) LY[k] += 0.05;   // the street's ribbon lies that much over the ground
    // Speed cap: the street's limit (the highest within 12 m, so a side street at a junction does not count) and the curve
    // (~1.6 m/s2 sideways, 3 m/s at least); brake 1.2, pull away 1.0 m/s2.
    const lim = new Float32Array(NL);
    for (let k = 0, last = 25 * MPH; k < NL; k++) {
      const a = (k + NL - 2) % NL, b = (k + 2) % NL, tx = LX[b] - LX[a], tz = LZ[b] - LZ[a], l = Math.hypot(tx, tz) || 1;
      if (LH[k]) last = 14; else if (laneOf(LX[k], LZ[k], tx / l, tz / l, tmp)) last = tmp[5];
      lim[k] = last;
    }
    const VC = new Float32Array(NL);
    for (let k = 0; k < NL; k++) {
      const a = (k + NL - 3) % NL, b = (k + 3) % NL;
      const h1 = Math.atan2(LX[k] - LX[a], LZ[k] - LZ[a]), h2 = Math.atan2(LX[b] - LX[k], LZ[b] - LZ[k]);
      let da = Math.abs(h2 - h1);
      if (da > Math.PI) da = 2 * Math.PI - da;
      let top = 0;
      for (let d = -6; d <= 6; d++) top = Math.max(top, lim[(k + d + NL) % NL]);
      VC[k] = LH[k] ? 14 : clamp(Math.sqrt((1.6 * 3 * lst) / Math.max(da, 1e-3)), 3, top);
    }
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < NL; i++) {
      const k = i, kp = (k + NL - 1) % NL, kb = NL - 1 - i, kn = (kb + 1) % NL;
      VC[k] = Math.min(VC[k], Math.sqrt(VC[kp] * VC[kp] + 2.0 * lst));
      VC[kb] = Math.min(VC[kb], Math.sqrt(VC[kn] * VC[kn] + 2.4 * lst));
    }
    // stops: the first close pass of the path after the previous stop; stops off the terrain fold into the leg
    const stops = [], legT = [];
    let from = 0;
    raw.stops.forEach(([name, x, z, secs], i) => {
      let k = -1;
      if (!offMap(x, z)) {
        let bd = 30;
        // the first stop may sit just before the path's start (Northside's Exhibition Hall): look back 80 m too
        for (let q = i ? from : -40; q < N; q++) {
          const qq = (q + N) % N, d = Math.hypot(CX[qq] - x, CZ[qq] - z);
          if (d < bd) { bd = d; k = qq; } else if (k >= 0 && d > bd + 15) break;
        }
      }
      if (k < 0) { from += 100; if (stops.length) legT[legT.length - 1] += secs; return; }
      from = k > N - 50 ? 0 : k + 1;
      let kl = 0;
      while (kl < NL - 1 && O[kl] < k) kl++;   // the lane sample made from path sample k
      stops.push({ name, x, z, k: kl, s: kl * lst, i });
      legT.push(secs);
    });
    // At each stop the bus pulls over until its right side is 0.15 m off the kerb (across a bike or parking lane), less
    // where the body pulling in, at the stop or pulling out would leave the asphalt or meet a collider (parked cars, walls).
    const hwB = TYPES[def.type].hw, lenB = TYPES[def.type].len;
    const clear = (k, y, p) => {
      for (let d0 = -30; d0 <= 30; d0 += 1.5) {
        const kk = (k + Math.round(d0 / lst) + NL) % NL, x = LX[kk], z = LZ[kk], pp = p * (1 - smooth(6, 30, Math.abs(d0))), a = (kk + NL - 2) % NL, b = (kk + 2) % NL, l = Math.hypot(LX[b] - LX[a], LZ[b] - LZ[a]) || 1, tx = (LX[b] - LX[a]) / l, tz = (LZ[b] - LZ[a]) / l;   // turned as the lane is there
        for (let d = -lenB / 2 - 0.5; d <= lenB / 2 + 0.6; d += 1.2) for (const q of [-hwB + 0.17, hwB - 0.17, hwB]) {
        const wx = x + tx * d - tz * (pp + q), wz = z + tz * d + tx * (pp + q);
        if (q < hwB && onRoad(wx, wz, 0, tmp)[2] > 0.1) return false;   // wheels on the asphalt
        for (const c of collide.shapesAt(wx, wz)) if (c.bottom < y + 3.2 && c.top > y + 0.25 && !/^(wreck|stingers)/.test(c.id || '')) return false;
        }
      }
      return true;
    };
    for (const st of stops) {
      const k = st.k, a = (k + NL - 2) % NL, b = (k + 2) % NL, l = Math.hypot(LX[b] - LX[a], LZ[b] - LZ[a]) || 1, tx = (LX[b] - LX[a]) / l, tz = (LZ[b] - LZ[a]) / l;
      st.pull = 0;
      if (LH[k] || !laneOf(LX[k], LZ[k], tx, tz, tmp)) continue;
      let p = clamp(tmp[4] - hwB - 0.15 - ((LX[k] - tmp[2]) * -tz + (LZ[k] - tmp[3]) * tx), 0, 3.5);
      while (p > 0.2 && !clear(k, LY[k], p)) p -= 0.25;
      st.pull = p > 0.2 ? p : 0;
      st.dy = st.pull ? surf(LX[k] - tz * st.pull, LZ[k] + tx * st.pull) - surf(LX[k], LZ[k]) : 0;   // kerb-side camber
    }
    const m = stops.length, start = new Float64Array(m + 1), dw = new Float32Array(m);
    // legs that leave the map (Emory beyond Piedmont Rd): riders get off at the stop before
    const legOff = stops.map((st, j) => { for (let k = st.k, n = 0; n < NL && k !== stops[(j + 1) % m].k; k = (k + 1) % NL, n++) if (LH[k]) return true; return false; });
    // The drive: V = speed at each lane sample, TM = seconds since the stop before it (TM of a stop: the whole leg there).
    const V = Float32Array.from(VC), TM = new Float32Array(NL);
    for (const st of stops) V[st.k] = 0;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < NL; i++) {
      const k = i, kp = (k + NL - 1) % NL, kb = NL - 1 - i, kn = (kb + 1) % NL;
      V[k] = Math.min(V[k], Math.sqrt(V[kp] * V[kp] + 2.0 * lst));
      V[kb] = Math.min(V[kb], Math.sqrt(V[kn] * V[kn] + 2.4 * lst));
    }
    for (let j = 0; j < m; j++) {
      const k1 = stops[j].k, n = (stops[(j + 1) % m].k - k1 + NL) % NL || NL;
      let t = 0, hid = 0;
      for (let i = 1; i <= n; i++) { const a = (k1 + i - 1) % NL, b = (k1 + i) % NL; t += (2 * lst) / (V[a] + V[b]); TM[b] = t; hid += LH[b]; }
      // the tracker's time includes the stop and the traffic; off the map it is spent out there
      const spare = legT[j] - t;
      dw[j] = clamp(spare, ...DWELL) + (j === 0 ? LAYOVER : 0);
      if (legOff[j] && spare > DWELL[1]) {
        const x = (spare - DWELL[1]) / hid;
        let add = 0;
        for (let i = 1; i <= n; i++) { const b = (k1 + i) % NL; if (LH[b]) add += x; TM[b] += add; }
        t += add;
      }
      legT[j] = t;
      start[j + 1] = start[j] + dw[j] + t;
    }
    const maxN = Math.max(...def.svc.map((v) => v[2]));
    routes.push({ ...def, ri, L: NL * lst, N: NL, st: lst, LX, LZ, LY, KERB, HID: LH, V, TM, stops, legT, dw, legOff, start, P: start[m], m, maxN, ph: ri * 97.3, VC, want: 0 });
  });

  // ---------------------------------------------------------------- the buses: one slot per peak bus of each route
  const slots = [];
  for (const R of routes) for (let k = 0; k < R.maxN; k++) {
    slots.push({ R, k, ph: R.ph + (k * R.P) / R.maxN, on: false, hid: false, x: 0, y: 0, z: 0, dx: 0, dz: -1, pitch: 0, v: 0,
      door: 0, dwell: false, j: 0, eta: 0, near: Infinity, s0: 0, v0: 0, sd: 0, lag: 0, vd: 0, held: 0, tj: 0, wait: 0, serve: 0, late: -1, s0p: NaN });
  }
  const lp = { x: 0, y: 0, z: 0, h: 0 }, lq = { x: 0, y: 0, z: 0, h: 0 };
  function laneAt(R, s, o) {
    let f = s / R.st;
    f -= Math.floor(f / R.N) * R.N;
    const i = f | 0, j = (i + 1) % R.N, u = f - i;
    o.x = R.LX[i] + (R.LX[j] - R.LX[i]) * u; o.z = R.LZ[i] + (R.LZ[j] - R.LZ[i]) * u; o.y = R.LY[i] + (R.LY[j] - R.LY[i]) * u;
    o.h = R.HID[i] | R.HID[j];
  }
  // Kerb pull (m, right of the lane) at lane position s on leg j: full within 6 m of a stop, eased out over 24 m.
  let pullDy = 0;   // height change with the pull (set by pullAt)
  function pullAt(R, j, s) {
    let p = 0;
    pullDy = 0;
    for (let q = 0; q < 2; q++) {
      const st = R.stops[(j + q) % R.m];
      if (!st.pull) continue;
      let d = s - st.s;
      d -= Math.round(d / R.L) * R.L;
      const f = 1 - smooth(6, 30, Math.abs(d));
      if (st.pull * f > p) { p = st.pull * f; pullDy = st.dy * f; }
    }
    return p;
  }
  // Pose of a slot at wall-clock time t (seconds).
  function pose(b, t) {
    const R = b.R, ty = TYPES[R.type];
    let loc = (t + b.ph) % R.P;
    if (loc < 0) loc += R.P;
    let j = 0;
    while (j < R.m - 1 && loc >= R.start[j + 1]) j++;
    const tau = loc - R.start[j], D = R.dw[j];
    let s;
    if (tau < D) {
      s = R.stops[j].s; b.v = 0; b.dwell = true;
      b.door = smooth(0.6, 1.8, tau) * (1 - smooth(D - 2.6, D - 1.2, tau));
    } else {
      // between two lane samples: steady acceleration (off the map: steady speed)
      const td = tau - D, k1 = R.stops[j].k, n = (R.stops[(j + 1) % R.m].k - k1 + R.N) % R.N || R.N;
      let lo = 0, hi = n;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (R.TM[(k1 + mid) % R.N] <= td) lo = mid; else hi = mid; }
      const a = (k1 + lo) % R.N, c = (k1 + hi) % R.N, t0 = lo ? R.TM[a] : 0, g = R.TM[c] - t0, q = clamp(td - t0, 0, g), dv = R.HID[c] ? 0 : (R.V[c] - R.V[a]) / g, v0 = R.HID[c] ? R.st / g : R.V[a];
      s = (k1 + lo) * R.st + q * (v0 + 0.5 * dv * q); b.v = v0 + dv * q; b.dwell = false; b.door = 0;
      if (s >= R.L) s -= R.L;
    }
    b.j = b.tj = j; b.eta = R.start[j + 1] - loc; b.wait = tau < D ? D - tau : 0;
    b.s0 = s; b.v0 = b.v;
    if (b.lag > 0) {   // held back behind the player (see update): a local offset, the timetable is untouched
      s -= b.lag; b.v = b.vd;
      const f = 1 - smooth(0.1, 0.6, b.lag);
      b.door *= f; if (f < 0.5) b.dwell = false;
      // b.j: the stop it really left last, where the timetable is past one that it has not reached
      if (!b.dwell) for (let n = 0, k = j; n < R.m; n++) {
        let d = R.stops[k].s - s;
        d -= Math.round(d / R.L) * R.L;
        if (d < 0.02) break;
        b.eta = d / 9; b.j = k = (k + R.m - 1) % R.m;
      }
      if (b.serve > 0) { b.j = b.late; b.dwell = true; b.door = smooth(0.6, 1.8, b.serve) * (1 - smooth(LATE - 2.6, LATE - 1.2, b.serve)); }
    }
    b.sd = s;
    laneAt(R, s - ty.fAx, lp); laneAt(R, s - ty.rAx, lq);
    let dx = lp.x - lq.x, dz = lp.z - lq.z;
    let l = Math.hypot(dx, dz) || 1;
    dx /= l; dz /= l;
    const pf = pullAt(R, j, s - ty.fAx);   // over to the kerb at stops
    lp.y += pullDy;
    const pr = pullAt(R, j, s - ty.rAx);
    lq.y += pullDy;
    if (pf + pr > 0) {
      lp.x -= dz * pf; lp.z += dx * pf; lq.x -= dz * pr; lq.z += dx * pr;
      dx = lp.x - lq.x; dz = lp.z - lq.z; l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    }
    b.dx = dx; b.dz = dz;
    b.x = lq.x + dx * ty.rAx; b.z = lq.z + dz * ty.rAx;
    b.y = lq.y + ((lp.y - lq.y) * ty.rAx) / (ty.rAx - ty.fAx);
    b.pitch = Math.atan2(lp.y - lq.y, l);
    b.hid = !!(lp.h || lq.h) || !!ctx.baja?.closed(b);   // the Green Route turns on the SCC lot: not while this player's Baja course lies there
  }
  const activeN = (R, h) => { const v = R.svc; for (let i = 0; i < v.length; i++) if (h >= v[i][0] && h < v[i][1]) return v[i][2]; return 0; };

  // ---------------------------------------------------------------- the atlas: STINGER + one destination per route
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const write = (row, text, color, px) => {
    g.font = `900 ${px}px "Arial Black", Arial, Helvetica, sans-serif`;
    const w = g.measureText(text).width, sx = row ? Math.min(1, 470 / w) : 500 / w;   // STINGER fills its row
    g.save(); g.translate(256, row * 64 + 33); g.scale(sx, 1); g.fillStyle = color; g.fillText(text, 0, 0); g.restore();
  };
  write(0, 'STINGER', '#FFFFFF', 72);
  routes.forEach((R, i) => write(i + 1, R.sign, '#FFFFFF', 46));
  const atlas = new THREE.CanvasTexture(cv);
  atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter;   // no bleeding between rows
  atlas.onUpdate = () => { cv.width = cv.height = 1; };   // painted once: after its upload the canvas only holds memory

  // ---------------------------------------------------------------- geometry
  const lin = (h) => ctx.look.linV(h);
  function part(geo, hex, kind, type, door = 0) {
    const gm = geo, n = gm.attributes.position.count, c = lin(hex), cc = new Float32Array(n * 3), pp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { cc[i * 3] = c.x; cc[i * 3 + 1] = c.y; cc[i * 3 + 2] = c.z; pp[i * 3] = kind; pp[i * 3 + 1] = type; pp[i * 3 + 2] = door; }
    gm.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    gm.setAttribute('aP', new THREE.BufferAttribute(pp, 3));
    return gm;
  }
  const box = (x0, x1, y0, y1, z0, z1, hex, kind, type, door) =>
    part(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex, kind, type, door);
  const both = (x0, x1, ...r) => [box(x0, x1, ...r), box(-x1, -x0, ...r)];
  function wheels(ty, r, type) {
    const o = [];
    for (const z of [ty.fAx, ty.rAx]) for (const s of [-1, 1]) {
      o.push(part(new THREE.CylinderGeometry(r, r, 0.3, 14).rotateZ(Math.PI / 2).translate(s * (ty.hw - 0.17), r, z), TYRE, PAINT, type));
      o.push(part(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.06, 10).rotateZ(Math.PI / 2).translate(s * (ty.hw - 0.01), r, z), RIM, PAINT, type));
    }
    return o;
  }
  // a body band split around the wheel arches
  function band(ty, y0, y1, z0, z1, hex, type) {
    const o = [], cuts = [[ty.fAx - 0.62, ty.fAx + 0.62], [ty.rAx - 0.62, ty.rAx + 0.62]];
    let a = z0;
    for (const [c0, c1] of cuts) { if (c1 <= z0 || c0 >= z1) continue; if (c0 > a) o.push(box(-ty.hw, ty.hw, y0, y1, a, c0, hex, PAINT, type)); a = Math.max(a, c1); }
    if (a < z1) o.push(box(-ty.hw, ty.hw, y0, y1, a, z1, hex, PAINT, type));
    return o;
  }
  function door(ty, zc, w, y0, y1, type) {
    const x = ty.hw;
    return [box(x - 0.02, x + 0.006, y0, y1, zc - w, zc + w, DARK, PAINT, type),
      box(x + 0.006, x + 0.03, y0 + 0.02, y1 - 0.02, zc - w, zc, GL, DOOR, type, zc - w),   // last arg: hinge z
      box(x + 0.006, x + 0.03, y0 + 0.02, y1 - 0.02, zc, zc + w, GL, DOOR, type, zc + w)];
  }
  function hybrid() {
    const ty = TYPES[0], hw = ty.hw, f = -ty.len / 2, r = ty.len / 2, t = 0;
    return [
      ...band(ty, 0.32, 1.0, f + 0.03, r, NAVY, t),
      box(-hw + 0.34, hw - 0.34, 0.3, 1.0, f + 0.3, r - 0.3, DARK, PAINT, t),               // wheel wells
      box(-hw, hw, 1.0, 1.28, f + 0.03, r, GOLD, PAINT, t),
      box(-hw + 0.01, hw - 0.01, 1.28, 2.98, f + 0.03, r, WHITE, PAINT, t),
      box(hw - 0.02, hw + 0.01, 1.36, 2.34, -4.05, 0.5, GL, GLASS, t), box(hw - 0.02, hw + 0.01, 1.36, 2.34, 1.9, 5.05, GL, GLASS, t),
      box(-hw - 0.01, -hw + 0.02, 1.36, 2.34, -5.2, 5.05, GL, GLASS, t),
      box(-1.14, 1.14, 1.3, 2.56, f - 0.02, f + 0.04, GL, GLASS, t),                        // windscreen (gold band below)
      box(-1.1, 1.1, 2.62, 2.92, f - 0.03, f + 0.04, BLACK, SIGN, t),                      // destination sign
      box(-hw, hw, 0.28, 0.62, f - 0.13, f + 0.05, BLACK, PAINT, t),                       // bumper
      box(-0.8, 0.8, 0.55, 0.62, f - 0.45, f - 0.12, '#2A2D30', PAINT, t), box(-0.8, 0.8, 0.98, 1.04, f - 0.42, f - 0.36, '#2A2D30', PAINT, t),
      ...both(0.8, 1.15, 0.7, 0.85, f - 0.03, f + 0.02, '#F4F0E0', HEAD, t),
      ...both(1.0, 1.22, 0.8, 1.25, r - 0.02, r + 0.03, '#B0201A', TAIL, t),
      box(-1.0, 1.0, 2.0, 2.6, r - 0.02, r + 0.03, GL, GLASS, t),
      box(-1.0, 1.0, 0.45, 0.95, r - 0.02, r + 0.03, BLACK, PAINT, t),                     // engine louvres
      box(-1.05, 1.05, 2.98, 3.25, -3.7, 4.5, GOLD, PAINT, t),                             // roof pod
      ...door(ty, ty.doors[0], 0.5, 0.34, 2.45, t), ...door(ty, ty.doors[1], 0.6, 0.34, 2.4, t),
      ...wheels(ty, 0.5, t),
    ];
  }
  function diesel() {
    const ty = TYPES[1], hw = ty.hw, f = -ty.len / 2, r = ty.len / 2, c = -4.4, t = 1;
    return [
      box(-1.05, 1.05, 0.62, 1.5, f + 0.13, c + 0.02, GOLD, PAINT, t),                      // hood
      box(-1.18, 1.18, 0.62, 1.12, -5.3, c + 0.02, GOLD, PAINT, t),                         // fenders
      box(-0.42, 0.42, 0.8, 1.42, f + 0.1, f + 0.14, '#6E7276', PAINT, t),                  // grille
      box(-1.1, 1.1, 0.42, 0.68, f - 0.03, f + 0.25, RIM, PAINT, t),                        // bumper
      ...both(0.62, 0.95, 1.1, 1.25, f + 0.1, f + 0.15, '#F4F0E0', HEAD, t),
      ...band(ty, 0.55, 1.1, c, r, NAVY, t),
      box(-hw + 0.34, hw - 0.34, 0.3, 1.1, -5.3, r - 0.3, DARK, PAINT, t),
      box(-hw, hw, 1.1, 1.78, c, r, GOLD, PAINT, t),
      box(-hw + 0.01, hw - 0.01, 1.78, 3.2, c, r, WHITE, PAINT, t),
      box(hw - 0.02, hw + 0.01, 1.86, 2.62, -3.1, 5.3, GL, GLASS, t),
      box(-hw - 0.01, -hw + 0.02, 1.86, 2.62, -4.3, 5.3, GL, GLASS, t),
      box(-1.15, 1.15, 1.62, 2.72, c - 0.03, c + 0.03, GL, GLASS, t),                       // windscreen
      box(-0.75, 0.75, 2.8, 3.05, c - 0.04, c + 0.03, BLACK, SIGN, t),
      box(-0.6, 0.6, 3.2, 3.32, -1.2, 1.2, WHITE, PAINT, t),                                // roof AC
      ...both(0.95, 1.15, 0.9, 1.4, r - 0.02, r + 0.03, '#B0201A', TAIL, t),
      box(-0.9, 0.9, 2.0, 2.75, r - 0.02, r + 0.03, GL, GLASS, t),
      box(-hw, hw, 0.4, 0.6, r - 0.05, r + 0.12, BLACK, PAINT, t),
      ...door(ty, ty.doors[0], 0.5, 0.6, 2.72, t),
      ...wheels(ty, 0.47, t),
    ];
  }
  const solid = (parts) => { const g = ctx.utils.mergeGeometries(parts); apart(new THREE.Mesh(g)); return g; };   // no two faces in one plane
  const busGeo = ctx.utils.mergeGeometries([solid(hybrid()), solid(diesel())]);
  const NB = slots.length;
  const aBus = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4);
  aBus.setUsage(THREE.DynamicDrawUsage);
  busGeo.setAttribute('aBus', aBus);

  const SHADER = {
    vertexPars: `attribute vec3 aP; attribute vec4 aBus; varying vec3 vL; varying vec3 vK; varying vec2 vUv2;`,
    vertexMain: `
      vL = position; vK = vec3(aP.x, aBus.x, aBus.z); vUv2 = uv;
      if (aP.z != 0.0) { transformed.z = aP.z + (position.z - aP.z) * (1.0 - 0.82 * aBus.y); transformed.x += aBus.y * 0.06; }   // leaves fold to their hinges
      if (abs(aP.y - aBus.x) > 0.5) transformed = vec3(0.0);`,
  };
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    ...SHADER,
    uniforms: {
      uAtlas: { value: atlas },
      uRC: { value: routes.map((R) => lin(R.col)) },
      uLet: { value: TYPES.flatMap((t) => [new THREE.Vector4(...t.letL), new THREE.Vector4(...t.letR)]) },
      uHW: { value: new THREE.Vector2(TYPES[0].hw, TYPES[1].hw) },
    },
    fragmentPars: `uniform sampler2D uAtlas; uniform vec3 uRC[${routes.length}]; uniform vec4 uLet[4]; uniform vec2 uHW;
      varying vec3 vL; varying vec3 vK; varying vec2 vUv2;`,
    fragmentMain: `
      int kind = int(vK.x + 0.5), ty = int(vK.y + 0.5);
      float night = uNight;
      if (kind == ${GLASS} || kind == ${DOOR}) {
        if (kind == ${DOOR} && (vUv2.x < 0.08 || vUv2.x > 0.92 || vUv2.y < 0.03 || vUv2.y > 0.97 || abs(vUv2.y - 0.5) < 0.02)) albedo = vec3(0.004);
        else if (ty == 1 && abs(vL.x) > 1.1 && fract((vL.z + 3.1) / 1.05) < 0.1) albedo = vec3(0.86, 0.86, 0.84);
        else emissive = vec3(0.9, 0.9, 0.85) * (abs(vL.x) > uHW[ty] - 0.05 ? 0.11 : 0.04) * night;   // lit cabin at night
      } else if (kind == ${SIGN}) {
        float u = vUv2.x;
        vec3 rc = uRC[int(vK.z + 0.5)];
        if (u < 0.14) { albedo = rc; emissive = rc * (0.25 + 0.7 * night); }
        else {
          float a = texture2D(uAtlas, vec2(0.02 + (u - 0.15) / 0.85 * 0.96, 1.0 - (vK.z + 2.0 - clamp(vUv2.y, 0.06, 0.94)) / 8.0)).a;
          albedo = vec3(0.01);
          emissive = vec3(1.0, 0.42, 0.0) * a * (0.5 + 0.6 * night);
        }
      } else if (kind == ${HEAD}) emissive = vec3(1.0, 0.93, 0.78) * (0.08 + 1.8 * night);
      else if (kind == ${TAIL}) emissive = vec3(0.9, 0.05, 0.02) * (0.05 + 0.9 * night);
      else if (kind == ${PLATE}) {
        float a = texture2D(uAtlas, vec2(vUv2.x, 1.0 - (1.0 - clamp((vUv2.y - 0.3) * 2.5, 0.0, 1.0)) / 8.0)).a;
        albedo = mix(albedo, vec3(0.92), a);
      }
      // STINGER in plain block letters along both sides
      vec4 lt = uLet[ty * 2 + (vL.x > 0.0 ? 1 : 0)];
      if (abs(vL.x) > uHW[ty] - 0.035 && vL.z > lt.x && vL.z < lt.y && vL.y > lt.z && vL.y < lt.w && kind < ${DOOR}) {
        float u = vL.x > 0.0 ? (lt.y - vL.z) / (lt.y - lt.x) : (vL.z - lt.x) / (lt.y - lt.x);
        float a = texture2D(uAtlas, vec2(u, 1.0 - (1.0 - clamp((vL.y - lt.z) / (lt.w - lt.z), 0.04, 0.96)) / 8.0)).a;
        albedo = mix(albedo, vec3(0.9), a); emissive *= 1.0 - a;
      }`,
  });
  const depth = ctx.look.depthMaterial({ ...SHADER });
  const buses = new THREE.InstancedMesh(busGeo, mat, NB);
  buses.count = 0; buses.frustumCulled = false; buses.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  let warm = 8;   // the first updates draw the (maybe empty) mesh unculled, so its main and shadow programs compile at boot
  busGeo.computeBoundingSphere();
  const BUS_R = busGeo.boundingSphere.center.length() + busGeo.boundingSphere.radius + 0.5;   // any pose, doors open
  const bs = buses.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);   // set each update (frustumCulled stays on)
  const group = new THREE.Group();
  group.add(buses);
  ctx.castShadow(buses, depth);

  // ---------------------------------------------------------------- stops: one pole sign per stop (merged by name)
  const stops = [];
  for (const R of routes) for (const s of R.stops) {
    let u = stops.find((o) => o.name === s.name && Math.hypot(o.sx - s.x, o.sz - s.z) < 40);
    if (!u) {
      const k = s.k, a = (k + R.N - 2) % R.N, b = (k + 2) % R.N;
      let tx = R.LX[b] - R.LX[a], tz = R.LZ[b] - R.LZ[a];
      const l = Math.hypot(tx, tz) || 1;
      tx /= l; tz /= l;
      // 0.7 m beyond the right edge of the bus's street (from its centreline), else beyond the kerb lane
      let x, z;
      if (laneOf(R.LX[k], R.LZ[k], tx, tz, tmp)) { x = tmp[2] - tz * (tmp[1] + 0.7); z = tmp[3] + tx * (tmp[1] + 0.7); }
      else { x = R.LX[k] - tz * (R.KERB[k] + 0.7); z = R.LZ[k] + tx * (R.KERB[k] + 0.7); }
      // at a corner the spot can land in the cross street: slide along the kerb, up to 12 m, until it is clear
      for (const d of [0, -3, 3, -6, 6, -9, 9, -12, 12]) if (onRoad(x + tx * d, z + tz * d, 0, tmp)[2] > 0.4) { x += tx * d; z += tz * d; break; }
      stops.push(u = { name: s.name, sx: s.x, sz: s.z, x, z, tx, tz, routes: [] });
    }
    if (!u.routes.includes(R.name)) u.routes.push(R.name);
  }
  const poleGeo = ctx.utils.mergeGeometries([
    box(-0.04, 0.04, 0, 2.9, -0.04, 0.04, '#8A8D90', PAINT, 0),
    box(-0.3, 0.3, 2.12, 2.6, -0.025, 0.025, NAVY, PLATE, 0),
    box(-0.3, 0.3, 2.6, 2.86, -0.03, 0.03, GOLD, PAINT, 0),
  ]);
  poleGeo.setAttribute('aBus', new THREE.InstancedBufferAttribute(new Float32Array(stops.length * 4), 4));
  const poles = new THREE.InstancedMesh(poleGeo, mat, stops.length);
  const m4 = new THREE.Matrix4();
  stops.forEach((s, i) => {
    m4.makeRotationY(Math.atan2(-s.tx, -s.tz));
    m4.setPosition(s.x, (ctx.ground?.surfaceAt ? ctx.ground.surfaceAt(s.x, s.z) : ctx.heightAt(s.x, s.z)) - 0.05, s.z);
    poles.setMatrixAt(i, m4);
  });
  poles.computeBoundingSphere();
  group.add(poles);

  // ---------------------------------------------------------------- shelters, at every stop OSM gives one
  // A white frame, a flat canopy held from the back, a glass back and a bench, 4.0 x 1.5 x 2.6 m (size inferred from the
  // GT photo at Tech Square). It stands behind the sidewalk, along the street and facing it, at the clear spot nearest
  // to the stop: off every street, path, tree, lamp, pole and building.
  const shelters = [];
  for (const q of ctx.world.busStops || []) {
    if (!q.shelter) continue;
    let st = null, bd = 1e9;
    const segs = [], TR = ctx.trees, posts = stops.map((o) => [o.x, o.z]);
    for (const r of ctx.world.roads) {
      if (r.tunnel || r.bridge) continue;
      const p = r.pts, veh = DRIVE.test(r.kind), far = r.kind === 'service' ? 15 : 0;   // a drive only where no street is within 15 m of it
      for (let i = 0; i + 3 < p.length; i += 2) {
        const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz) || 1, t = clamp(((q.x - p[i]) * dx + (q.z - p[i + 1]) * dz) / l / l, 0, 1), d = Math.hypot(p[i] + dx * t - q.x, p[i + 1] + dz * t - q.z);
        if (d > 45) continue;
        segs.push([p[i], p[i + 1], dx / l, dz / l, l, r.width / 2]);
        if (veh && d < 30 && d + far < bd) { bd = d + far; const side = dx * (q.z - p[i + 1]) - dz * (q.x - p[i]) > 0 ? 1 : -1; st = { x: p[i] + dx * t, z: p[i + 1] + dz * t, tx: (dx / l) * side, tz: (dz / l) * side, hw: r.width / 2 }; }   // the stop on its right
      }
    }
    if (TR) {
      for (let i = 0; i < TR.count; i++) if (Math.abs(TR.x[i] - q.x) < 30 && Math.abs(TR.z[i] - q.z) < 30) posts.push([TR.x[i], TR.z[i]]);
      for (const k in TR.props) for (let a = TR.props[k], i = 0; i < a.length; i += 4) posts.push([a[i], a[i + 2]]);
    }
    if (!st) continue;
    const { tx, tz } = st, ox = -tz, oz = tx;   // along the street, away from it
    const clear = (x, z) => {
      for (const [f, o] of [[-2.1, -0.8], [0, -0.8], [2.1, -0.8], [-2.1, 0.8], [0, 0.8], [2.1, 0.8]]) {
        const px = x + tx * f + ox * o, pz = z + tz * f + oz * o;
        for (const g of segs) { const t = clamp((px - g[0]) * g[2] + (pz - g[1]) * g[3], 0, g[4]); if (Math.hypot(g[0] + g[2] * t - px, g[1] + g[3] * t - pz) < g[5] + 0.1) return false; }
        if (collide.shapesAt(px, pz).length) return false;
      }
      return !posts.some(([a, b]) => Math.abs((a - x) * tx + (b - z) * tz) < 2.5 && Math.abs((a - x) * ox + (b - z) * oz) < 1.2);
    };
    let best = null, bc = 1e9;
    const ys = (ctx.ground?.surfaceAt ?? ctx.heightAt)(st.x, st.z);
    for (let f = -16; f <= 16; f += 2) for (let o = st.hw + 1.3; o < st.hw + 12; o += 0.4) {
      const x = st.x + tx * f + ox * o, z = st.z + tz * f + oz * o, dy = Math.abs(ctx.heightAt(x, z) - ys);   // at the street's level, a small bank at most
      const c = Math.abs(f) + (o - st.hw) * 1.5 + Math.max(0, dy - 0.5) * 20;
      if (c < bc && dy < 1.2 && clear(x, z)) { bc = c; best = { x, z, tx, tz }; }
    }
    if (best) shelters.push(best); else console.info(`stingers: no room for the shelter at ${q.x}, ${q.z}`);
  }
  const WHT = '#EDEEEC', shGeo = solid([
    box(-2, 2, 2.45, 2.6, -0.75, 0.75, WHT, PLAIN, 0),                                                  // canopy
    ...[-1.9, 0, 1.9].map((x) => box(x - 0.05, x + 0.05, -0.4, 2.45, 0.6, 0.7, WHT, PLAIN, 0)),           // posts, behind
    box(-1.85, 1.85, 0.35, 2.2, 0.64, 0.66, '#7F99A3', PLAIN, 0),                                        // glass back
    box(-1.3, 1.3, 0.42, 0.48, 0.1, 0.5, '#8C6A48', PLAIN, 0),                                           // bench
    ...[-1.1, 1.1].map((x) => box(x - 0.04, x + 0.04, -0.2, 0.42, 0.15, 0.45, '#8A8D90', PLAIN, 0)),
  ]);
  shGeo.setAttribute('aBus', new THREE.InstancedBufferAttribute(new Float32Array(shelters.length * 4), 4));
  const shelter = new THREE.InstancedMesh(shGeo, mat, shelters.length);
  shelters.forEach((s, i) => {
    const y = ctx.heightAt(s.x, s.z), yaw = Math.atan2(-s.tz, s.tx);   // the back (+z of the model) away from the street
    m4.makeRotationY(yaw).setPosition(s.x, y, s.z);
    shelter.setMatrixAt(i, m4);
    collide.addBox(s.x - s.tz * 0.65, s.z + s.tx * 0.65, 1.95, 0.08, yaw, { top: y + 2.6, bottom: y - 0.5, id: 'stingers:shelter', walkable: false });
    collide.addBox(s.x - s.tz * 0.3, s.z + s.tx * 0.3, 1.3, 0.2, yaw, { top: y + 0.48, bottom: y - 0.5, id: 'stingers:shelter' });
  });
  if (shelters.length) { shelter.computeBoundingSphere(); group.add(shelter); ctx.castShadow(shelter, depth); }
  ctx.addLayer('stingers', group);

  // ---------------------------------------------------------------- riding
  const ride = { slot: null, want: false, place: true };
  let hudT = 0;
  const board = { slot: null, pos: new THREE.Vector3() };
  let frameT = -1, nowT = 0;
  const now = () => { if (frameT !== ctx.frame) { frameT = ctx.frame; nowT = Date.now() / 1000; } return nowT; };
  const hiss = () => { if (ctx.audio?.ac) ctx.audio.noise({ dur: 0.6, gain: 0.05, filter: 'highpass', f: 2600, attack: 0.02 }); };
  function sideSpot(b, out, lat) {   // beside the front door (lat: metres out from the body)
    const ty = TYPES[b.R.type], rx = -b.dz, rz = b.dx, dz = ty.doors[0];
    out.set(b.x + rx * (ty.hw + lat) - b.dx * dz, b.y, b.z + rz * (ty.hw + lat) - b.dz * dz);
    return out;
  }
  const stopName = (b, j) => b.R.stops[j % b.R.m].name;
  function hud(b) {
    const R = b.R, nx = b.j + 1, eta = Math.max(0, Math.round(b.eta + (b.lag > 0 && b.v0 > 1 && b.j === b.tj ? b.lag / b.v0 : 0)));   // timetable + time held back
    const at = b.dwell ? `At <b>${esc(stopName(b, b.j))}</b><br>` : '';
    const key = ctx.isTouch ? 'EXIT' : 'Q';
    ctx.ui.panel('stingers', `<div class="rb-k"><span style="display:inline-block;width:9px;height:9px;margin-right:6px;background:${R.col}"></span>Stinger · ${esc(R.name)}</div>`
      + `${at}Next stop <b>${esc(stopName(b, nx))}</b>${b.dwell ? '' : ` · ${eta} s`}`
      + `<div style="opacity:.7">${b.dwell ? `${key}: get off here` : ride.want ? 'Stop requested' : `${key}: get off at the next stop`}</div>`);
  }
  A.modes.set('stinger', {
    label: 'Stinger',
    enter() {
      ride.slot = board.slot; ride.want = false; ride.place = true;
      pose(ride.slot, now());
      A.camYaw = Math.atan2(ride.slot.dx, -ride.slot.dz); A.camPitch = -0.22;
      Object.assign(A.cam, { dist: 15, height: 3.4, fov: 60, shoulder: 0, follow: true });
      hiss();
      ctx.ui.toast(`Boarded the ${ride.slot.R.name}`, 1800);
    },
    exit() {
      const b = ride.slot;
      if (b && ride.place) {
        pose(b, now());
        sideSpot(b, A.pos, 1.0);
        A.pos.y = collide.groundAt(A.pos.x, A.pos.z, b.y + 0.6);
        collide.resolve(A.pos, 0.36, 1.7);
        A.yaw = Math.atan2(-b.dz, -b.dx); A.camYaw = Math.atan2(b.dx, -b.dz);   // facing away from the bus, seen along it: behind the walker the camera would be in the bus
        hiss();
      }
      A.vel.set(0, 0, 0);
      ride.slot = null; ride.want = false;
      ctx.ui.panel('stingers', null);
    },
    update() {
      const b = ride.slot;
      if (!b) { A.setMode('walk'); return; }
      pose(b, now());
      A.pos.set(b.x, b.y + 0.4, b.z);
      A.yaw = Math.atan2(b.dx, -b.dz);
      A.vel.set(b.dx * b.v, 0, b.dz * b.v);
      if ((ride.want || b.R.legOff[b.j]) && b.dwell && b.door > 0.7) {
        if (!ride.want) ctx.ui.toast('Last stop on the map', 2200);
        A.setMode('walk'); return;
      }
      if (b.dwell !== ride.wasDwell) { ride.wasDwell = b.dwell; hudT = 0; }
      if ((hudT -= 1) <= 0) { hudT = 15; hud(b); }
    },
  });
  const riding = () => A.mode === 'stinger' && ride.slot;
  const getOff = () => { if (ride.slot?.dwell) A.setMode('walk'); else { ride.want = !ride.want; hudT = 0; } };
  ctx.interact.add({ id: 'stingers:off', pos: A.pos, r: 4, out: true, label: 'Get off', when: () => riding() && ride.slot.dwell, use: getOff });
  ctx.interact.add({ id: 'stingers:cord', pos: A.pos, r: 4, out: true, label: '', when: () => riding() && !ride.slot.dwell, use: getOff });
  const boardItem = { id: 'stingers:board', pos: board.pos, r: 3.2, label: 'Board the Stinger', when: () => A.mode === 'walk' && !!board.slot, use: () => { if (board.slot) A.setMode('stinger'); } };
  ctx.interact.add(boardItem);
  ctx.on('teleport', () => { if (A.mode === 'stinger') { ride.place = false; A.setMode('walk'); } });

  // ---------------------------------------------------------------- frame
  const arr = buses.instanceMatrix.array, ab = aBus.array, cam = ctx.camera.position;
  const wp = new THREE.Vector3();
  let markT = 0;
  // push a body (x, z, radius) out of a bus footprint; returns true and moves `p` when it overlaps by more than `tol`
  // (a grazing Wreck slides along the bus instead of being stopped dead every frame)
  function pushOut(b, p, rad, tol = 0) {
    const ty = TYPES[b.R.type], ox = p.x - b.x, oz = p.z - b.z;
    const lz = -(ox * b.dx + oz * b.dz), lx = ox * -b.dz + oz * b.dx;   // local +z = backward, +x = right
    let px = ty.hw + rad - Math.abs(lx), pz = ty.len / 2 + rad - Math.abs(lz);
    if (px <= tol || pz <= tol) return false;
    px += tol ? 0.02 : 0; pz += tol ? 0.02 : 0;
    if (px < pz) { const s = Math.sign(lx) * px; p.x += -b.dz * s; p.z += b.dx * s; }
    else { const s = -Math.sign(lz) * pz; p.x += b.dx * s; p.z += b.dz * s; }
    return true;
  }
  // Clear distance (m) from the bus's nose to a body (centre p, half width rl, half length rlong, heading yaw) on its
  // path within 55 m ahead, Infinity if none; 0 if the body is already alongside in the way. Oncoming bodies only count
  // when they are head-on (narrow streets pass with centimetres to spare).
  const lr = { x: 0, y: 0, z: 0, h: 0 }, lr2 = { x: 0, y: 0, z: 0, h: 0 };
  function blockGap(b, p, rl, rlong, yaw) {
    const R = b.R, ty = TYPES[R.type], ox = p.x - b.x, oz = p.z - b.z, d = ox * b.dx + oz * b.dz;
    if (d < -ty.len / 2 || d > 55 + ty.len / 2 + rlong || ox * ox + oz * oz > 4400) return Infinity;
    laneAt(R, b.sd + d, lr); laneAt(R, b.sd + d + 1, lr2);   // the lane (plus kerb pull) where the bus will be
    const tx = lr2.x - lr.x, tz = lr2.z - lr.z, l = Math.hypot(tx, tz) || 1;
    const side = ((p.x - lr.x) * -tz + (p.z - lr.z) * tx) / l - pullAt(R, b.j, b.sd + d);
    const onc = Math.sin(yaw) * b.dx - Math.cos(yaw) * b.dz < -0.5;
    if (Math.abs(side) > ty.hw + rl + (onc ? -0.1 : 0.15)) return Infinity;
    return Math.max(0, d - ty.len / 2 - rlong);
  }
  const api = ctx.stingers = { routes, stops, buses: slots, ride, ms: 0, pose, TYPES };   // ms: update cost (moving average); pose(slot, t) for tests

  return {
    update(dt) {
      const t0 = performance.now(), t = now(), h = ((ctx.clock.hour % 24) + 24) % 24;
      let n = 0, best = null, bd = 14;
      for (let i = 0; i < routes.length; i++) routes[i].want = activeN(routes[i], h);   // once per route, not per slot
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;   // drawn buses' bounds
      for (let si = 0; si < slots.length; si++) {   // indexed: no iterator per frame
        const b = slots[si], want = b.R.want, i = Math.ceil((b.k * want) / b.R.maxN);   // running buses spread over the peak slots
        b.on = b === ride.slot || (i < want && Math.floor((i * b.R.maxN) / want) === b.k);
        if (!b.on) { b.lag = 0; b.s0p = NaN; continue; }
        pose(b, t);
        // yield: slow and wait behind the player's body or vehicle and the Wreck (parked or driven), then catch up
        let ds = b.s0 - b.s0p;
        ds -= Math.round(ds / b.R.L) * b.R.L;
        b.s0p = b.s0;
        let gap = Infinity;
        const nearP = (b.x - A.pos.x) ** 2 + (b.z - A.pos.z) ** 2 < 360 * 360, seen = nearP || (b.x - cam.x) ** 2 + (b.z - cam.z) ** 2 < DRAW_FAR * DRAW_FAR;
        if (!b.hid && nearP) {
          const W = ctx.wreck;
          if (W && W.pos && Math.abs(W.pos.y - b.y) < 3) gap = blockGap(b, W.pos, 0.86, 2.0, W.yaw);
          if (A.mode !== 'stinger' && A.mode !== 'wreck' && A.pos.y < b.y + 3.4 && A.pos.y > b.y - 1.5) {
            const veh = A.mode !== 'walk' && A.mode !== 'buzz';
            gap = Math.min(gap, blockGap(b, A.pos, veh ? 0.9 : 0.35, veh ? 2.2 : 0.4, A.yaw));
          }
          // street cars too. One that stands across its way holds it for 15 s at most: then it drives on and npcs.js takes
          // the car away, so a bus and a car never lock up
          let g2 = Infinity;
          const cars = ctx.npcs?.traffic?.list;
          if (cars) for (let k = 0; k < cars.length; k++) {
            const c = cars[k];
            if (!c.on || Math.abs(c.y - b.y) > 3) continue;
            const al = Math.sin(c.yaw) * b.dx - Math.cos(c.yaw) * b.dz, a = Math.abs(al), s = Math.sqrt(Math.max(0, 1 - a * a));
            const g = blockGap(b, c, 0.95 * a + c.half * s, c.half * a + 0.95 * s, c.yaw);   // its length and width as the bus meets them
            if (al > 0.8) gap = Math.min(gap, g); else g2 = Math.min(g2, g);
          }
          b.held = g2 > 6 ? 0 : b.held + (b.v < 0.3 ? dt : 0);
          if (b.held < 15) gap = Math.min(gap, g2);
        }
        // signals: buses within DRAW_FAR of the camera (or 360 m of the player) stop at red (or stoppable yellow), the stop bar
        // counting as a body 0.5 m past it. ponytail: the timetable already includes the average signal delay, so a bus
        // out of sight drops the time it was held and snaps back onto its timetable (a jump nobody sees beyond DRAW_FAR).
        if (ctx.signals && !b.hid && seen) {
          const hl = TYPES[b.R.type].len / 2, d = ctx.signals.stopAhead(b.x + b.dx * hl, b.z + b.dz * hl, Math.atan2(b.dx, -b.dz), b.v, b.y);
          if (d < Infinity) gap = Math.min(gap, d + 2);
        }
        if (b.dwell && b.door > 0.5) b.late = b.j;   // it has called here
        if (!(Math.abs(ds) < 60) || (gap === Infinity && (b.lag < 0.05 || !seen))) { b.lag = b.serve = 0; b.vd = b.v0; }   // new, jumped, unseen; free
        else {
          const R = b.R, i = Math.floor((((b.sd / R.st) % R.N) + R.N) % R.N);
          let want = b.lag > 0.05 ? Math.min(b.v0 + Math.sqrt(1.6 * b.lag), Math.max(b.v0, R.VC[i])) : b.v0;   // late: as fast as the street allows, easing in where the timetable's bus is
          // A late bus still calls at each stop: it stands there LATE seconds (b.serve), unless it can join the timetable's
          // own halt. b.late: the stop it called at.
          const nj = (b.j + 1) % R.m;
          if (b.serve > 0) { want = 0; b.serve += dt; if (b.serve > LATE) b.serve = 0; }
          else if (nj !== b.late && !b.dwell) {
            let d = R.stops[nj].s - b.sd;
            d -= Math.round(d / R.L) * R.L;
            if (d >= 0 && d < b.lag + 0.05 && !(nj === b.tj && b.wait > LATE)) {
              want = d < 0.15 ? 0 : Math.min(want, Math.sqrt(2.4 * d));
              if (d < 0.15) { b.serve = dt; b.late = nj; }
            }
          }
          if (gap < Infinity) want = Math.min(want, Math.sqrt(Math.max(0, 5 * (gap - 2.5))));   // stop 2.5 m short at 2.5 m/s2
          b.vd = clamp(want, b.vd - 6 * Math.min(dt, 0.1), b.vd + 1.5 * Math.min(dt, 0.1));   // 6 m/s2: an emergency stop for who steps in front
          b.lag = Math.max(0, b.lag + ds - b.vd * Math.min(dt, 0.1));
          if (b.lag > 0) pose(b, t);
        }
        if (b.hid) continue;
        if ((b.x - cam.x) ** 2 + (b.z - cam.z) ** 2 < DRAW_FAR * DRAW_FAR) {
          const cp = Math.cos(b.pitch), sp = Math.sin(b.pitch);
          // basis: right r = (-dz, 0, dx); back = -(dx cp, sp, dz cp); up = back x right
          const rx = -b.dz, rz = b.dx, bx = -b.dx * cp, by = -sp, bz = -b.dz * cp;
          const ux = by * rz, uy = bz * rx - bx * rz, uz = -by * rx;
          const o = n * 16;
          arr[o] = rx; arr[o + 1] = 0; arr[o + 2] = rz; arr[o + 3] = 0;
          arr[o + 4] = ux; arr[o + 5] = uy; arr[o + 6] = uz; arr[o + 7] = 0;
          arr[o + 8] = bx; arr[o + 9] = by; arr[o + 10] = bz; arr[o + 11] = 0;
          arr[o + 12] = b.x; arr[o + 13] = b.y; arr[o + 14] = b.z; arr[o + 15] = 1;
          ab[n * 4] = b.R.type; ab[n * 4 + 1] = b.door; ab[n * 4 + 2] = b.R.ri; ab[n * 4 + 3] = 0;
          n++;
          ctx.contact?.add(b.x, b.y, b.z, Math.atan2(b.dx, -b.dz), TYPES[b.R.type].hw + 0.25, TYPES[b.R.type].len / 2 + 0.35, b.pitch);
          if (b.x < x0) x0 = b.x; if (b.x > x1) x1 = b.x; if (b.y < y0) y0 = b.y; if (b.y > y1) y1 = b.y; if (b.z < z0) z0 = b.z; if (b.z > z1) z1 = b.z;
        }
        // solid: push the walker (and any other on-foot mode) and the Wreck out of the bus
        if ((b.x - A.pos.x) ** 2 + (b.z - A.pos.z) ** 2 < 256 && b !== ride.slot && A.mode !== 'stinger' && A.mode !== 'wreck' && A.pos.y < b.y + 3.4 && A.pos.y > b.y - 1.5) {
          if (pushOut(b, A.pos, 0.36)) collide.resolve(A.pos, 0.36, 1.7);
        }
        const W = ctx.wreck;
        if (W && W.pos && (b.x - W.pos.x) ** 2 + (b.z - W.pos.z) ** 2 < 256 && Math.abs(W.pos.y - b.y) < 3) {
          // the Wreck's body as wreck.js collides it: three 0.83 m circles along its axis
          const fx = Math.sin(W.yaw), fz = -Math.cos(W.yaw);
          let mx = 0, mz = 0;
          for (const o of WRECK_C) {
            wp.set(W.pos.x + fx * o, 0, W.pos.z + fz * o);
            const x0 = wp.x, z0 = wp.z;
            if (pushOut(b, wp, 0.83, 0.06) && (wp.x - x0) ** 2 + (wp.z - z0) ** 2 > mx * mx + mz * mz) { mx = wp.x - x0; mz = wp.z - z0; }
          }
          if (mx || mz) { wp.set(W.pos.x + mx, W.pos.y, W.pos.z + mz); W.park(wp, W.yaw); }
        }
        if (b.dwell && b.door > 0.55 && b !== ride.slot && !b.R.legOff[b.j]) {
          sideSpot(b, wp, 0.6);
          const d = Math.hypot(wp.x - A.pos.x, wp.z - A.pos.z);
          if (d < bd) { bd = d; best = b; board.pos.copy(wp); }
        }
      }
      buses.count = n; if (warm && !--warm) buses.frustumCulled = true;
      buses.visible = n > 0 || warm > 0;   // no empty instanced draw (main + shadow) once warm
      buses.instanceMatrix.needsUpdate = true; aBus.needsUpdate = true;
      let close = warm > 0;   // poles and shelters further away than 1 km are a pixel or two
      for (let i = 0; i < stops.length && !close; i++) close = (stops[i].x - cam.x) ** 2 + (stops[i].z - cam.z) ** 2 < 1e6;
      poles.visible = shelter.visible = close;
      if (n) {   // one sphere around every drawn bus (origin within BUS_R of each body), so the mesh culls when none is in view
        bs.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        bs.radius = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2 + (z1 - z0) ** 2) / 2 + BUS_R;
      }
      board.slot = best;
      const label = best ? `Board the ${best.R.name} → ${stopName(best, best.j + 1)}` : '';
      if (best && label !== boardItem.label) { boardItem.label = label; ctx.interact.remove(boardItem.id); ctx.interact.add(boardItem); }

      // map marker: the nearest stop on foot, the next stop while riding
      if ((markT -= dt) <= 0) {
        markT = 0.5;
        let mk = null;
        if (riding()) {
          const b = ride.slot, s = b.R.stops[(b.j + 1) % b.R.m];
          const u = stops.find((o) => o.name === s.name && Math.hypot(o.sx - s.x, o.sz - s.z) < 40);
          if (u) mk = { x: u.x, z: u.z, label: `Next stop · ${u.name}`, color: b.R.col, kind: 'pin' };
        } else {
          let d0 = 450;
          for (const s of stops) { const d = Math.hypot(s.x - A.pos.x, s.z - A.pos.z); if (d < d0) { d0 = d; mk = s; } }
          if (mk) mk = { x: mk.x, z: mk.z, label: `Stinger stop · ${mk.name}`, color: '#B3A369', kind: 'pin', range: 120 };
        }
        if (mk) ctx.markers.set('stingers:stop', mk); else ctx.markers.delete('stingers:stop');
      }
      api.ms += (performance.now() - t0 - api.ms) * 0.05;
    },
  };
}

// Tracker data (research/stinger_routes.json, from bus.gatech.edu): stops [name, x, z, seconds to the next stop] and the
// driven path (street centrelines, simplified to 0.8 m), game metres. Emory's path is clipped at the terrain edge;
// Northside's GPS corner-cut from Tech Pkwy up Regents Dr to Ferst (-497, 93 .. -459, 46) follows the OSM centreline.
const DATA = {
  "Gold": { stops: [["Weber Loop",29,167,48],["Student Center",-171,136,78],["Exhibition Hall",-482,-29,87],["Ferst Dr & Hemphill Ave",-323,-419,66],["Cherry Emerson",0,-389,41],["Klaus Building EB",171,-269,73],["5th Street Bridge EB",491,-240,63],["Technology Square EB",701,-237,73],["College of Business",886,-233,50],["Academy of Medicine",934,-429,166],["MARTA Midtown Station",1011,-681,67],["Publix at the Plaza",801,-665,216],["Technology Square WB",699,-250,50],["5th Street Bridge WB",520,-252,48],["Russ Chandler Stadium",304,-258,37],["Klaus Building WB",162,-312,53],["Nanotechnology",-70,-405,30],["Kendeda Building",-206,-409,43],["Couch Park",-433,-365,58],["CRC & Stamps Health",-492,-49,72],["Ferst Drive & Student Center",-208,139,61]],
    path: [30.5,167,29.6,154.8,25.9,150.4,20.4,148.2,13,149.3,9.3,154.8,7.4,161.4,7.4,167,9.3,173.6,12,176.9,19.4,181.3,26.8,182.4,24.1,189.1,12,203.5,-15.7,183.6,-28.7,175.8,-41.6,169.2,-59.2,163.6,-90.7,155.9,-99,155.9,-306.3,116.1,-346.1,109.5,-356.3,102.8,-395.1,92.9,-419.2,81.8,-436.8,68.6,-459,46.4,-470.1,26.5,-481.2,-1.1,-483,-19.9,-483.9,-81.8,-481.2,-124.9,-475.6,-184.7,-474.7,-215.6,-468.2,-301.9,-464.5,-317.3,-457.1,-333.9,-448.8,-347.2,-432.1,-364.9,-367.4,-415.8,-348.8,-423.5,-333.1,-425.7,-294.3,-425.7,-285.9,-424.6,-231.3,-412.4,-225.8,-410.2,-176.7,-401.4,-43.5,-399.2,-30.5,-398.1,31.5,-398.1,43.5,-397,53.7,-395.9,65.7,-392.5,96.2,-380.4,120.3,-362.7,137.9,-341.7,146.2,-328.4,147.1,-325.1,149,-324,174.9,-273.1,188.8,-259.8,205.4,-254.3,245.2,-254.3,322,-251,342.4,-246.6,430.3,-244.4,490.4,-244.4,574.6,-242.2,606.1,-245.5,771.7,-242.2,840.2,-238.8,886.5,-238.8,892,-237.7,927.2,-238.8,926.3,-320.7,930,-485.4,930,-540.7,928.1,-603.7,920.7,-641.3,916.1,-655.7,908.7,-671.2,890.2,-718.7,881.8,-756.3,936.4,-753,959.6,-754.1,1010.5,-753,1030.8,-754.1,1091,-754.1,1122.4,-756.3,1137.2,-759.6,1148.3,-764.1,1167.8,-715.4,1174.2,-692.2,1175.2,-676.7,1119.6,-677.8,1073.4,-675.6,986.4,-675.6,967,-676.7,961.4,-675.6,936.4,-675.6,923.5,-674.5,889.2,-667.9,770.8,-654.6,791.2,-516.4,792.1,-448.9,790.2,-241.1,562.6,-246.6,503.4,-248.8,483.9,-251,441.4,-252.1,341.4,-253.2,335,-248.8,322,-251,303.5,-252.1,245.2,-254.3,205.4,-254.3,188.8,-259.8,178.6,-269.8,149,-324,147.1,-325.1,146.2,-328.4,137.9,-341.7,120.3,-362.7,96.2,-380.4,65.7,-392.5,53.7,-395.9,43.5,-397,31.5,-398.1,-30.5,-398.1,-43.5,-399.2,-176.7,-401.4,-198,-403.6,-231.3,-412.4,-285.9,-424.6,-294.3,-425.7,-333.1,-425.7,-348.8,-423.5,-367.4,-415.8,-432.1,-364.9,-448.8,-347.2,-457.1,-333.9,-464.5,-317.3,-468.2,-301.9,-486.7,-34.3,-485.8,-21,-486.7,0,-483.9,12.2,-475.6,32.1,-470.1,42,-449.7,69.7,-436.8,80.7,-418.2,92.9,-382.2,106.2,-372.9,106.2,-358.1,110.6,-346.1,109.5,-306.3,116.1,-188.8,138.2,-169.3,143.7,-119.4,151.5,-99,155.9,-90.7,155.9,-59.2,163.6,-22.2,181.3,-10.2,189.1,11.1,206.8,25,190.2,29.6,180.2,30.5,167] },
  "Clough": { stops: [["Clough Commons",110,-68,126],["Fowler Street NB",347,-208,46],["5th Street Bridge EB",491,-240,63],["Technology Square EB",701,-237,73],["College of Business",886,-233,50],["Academy of Medicine",934,-429,166],["MARTA Midtown Station",1011,-681,67],["Publix at the Plaza",801,-665,216],["Technology Square WB",699,-250,50],["5th Street Bridge WB",520,-252,55],["Fowler Street SB",336,-208,104]],
    path: [114.7,-67.5,114.7,-59.7,154.5,-67.5,157.3,-70.8,189.7,-86.2,236,-118.3,272,-132.7,298,-138.2,322,-140.4,340.5,-140.4,340.5,-195.7,342.4,-246.6,473.8,-244.4,483,-243.3,488.6,-246.6,574.6,-246.6,771.7,-242.2,840.2,-238.8,886.5,-238.8,892,-237.7,927.2,-238.8,926.3,-320.7,930,-485.4,930,-540.7,928.1,-603.7,920.7,-641.3,916.1,-655.7,908.7,-671.2,890.2,-718.7,881.8,-756.3,936.4,-753,959.6,-754.1,1010.5,-753,1030.8,-754.1,1091,-754.1,1122.4,-756.3,1137.2,-759.6,1148.3,-764.1,1167.8,-715.4,1174.2,-692.2,1175.2,-676.7,1119.6,-677.8,1073.4,-675.6,986.4,-675.6,967,-676.7,961.4,-675.6,936.4,-675.6,923.5,-674.5,889.2,-667.9,770.8,-654.6,791.2,-516.4,792.1,-448.9,790.2,-241.1,731,-243.3,637.5,-244.4,551.5,-247.7,489.5,-247.7,483.9,-251,341.4,-253.2,342.4,-246.6,340.5,-209,340.5,-140.4,322,-140.4,298,-138.2,272,-132.7,236,-118.3,189.7,-86.2,157.3,-70.8,154.5,-67.5,146.2,-73,128.6,-81.8,114.7,-80.7,114.7,-67.5] },
  "Red": { stops: [["North Avenue Apts - To West Campus",516,524,172],["Brown Residence Hall",501,310,54],["Techwood Dr & Field Residence Hall",501,66,63],["Techwood & 5th - North",488,-232,54],["Russ Chandler Stadium",304,-258,40],["Klaus Building WB",162,-312,54],["Nanotechnology",-70,-405,32],["Kendeda Building",-206,-409,53],["Center St. Apartments & Hemphill Ave",-471,-558,50],["Paper Tricentennial",-678,-657,110],["West Village",-683,-548,57],["8th St & Hemphill Ave",-501,-550,43],["Ferst Dr & Hemphill Ave",-323,-419,67],["Cherry Emerson",0,-389,44],["Klaus Building EB",171,-269,87],["Techwood Dr & 5th St - South",484,-199,50],["Techwood Dr & Bobby Dodd Way",494,34,173],["COP & North Ave.",476,442,39]],
    path: [515.4,519.7,523.7,518.6,528.4,513.1,528.4,504.2,522.8,497.6,520,496.5,480.2,497.6,483,372.6,488.6,370.4,492.3,353.8,494.1,333.9,495,-23.2,496.9,-87.4,494.1,-126.1,483.9,-226.7,484.9,-236.6,483.9,-251,341.4,-253.2,335,-248.8,322,-251,303.5,-252.1,209.1,-254.3,198,-256.5,184.1,-265.4,174.9,-276.4,138.8,-341.7,120.3,-363.8,112.9,-370.4,96.2,-380.4,66.6,-392.5,53.7,-395.9,-55.5,-400.3,-126.8,-401.4,-135.1,-402.5,-176.7,-401.4,-198,-403.6,-260,-419.1,-294.3,-425.7,-333.1,-425.7,-348.8,-423.5,-367.4,-415.8,-439.5,-503.1,-554.3,-653.5,-704.2,-655.7,-805,-655.7,-807.8,-653.5,-810.6,-649.1,-812.4,-639.1,-812.4,-549.6,-671.8,-550.7,-660.7,-551.8,-494.1,-551.8,-481.2,-557.3,-439.5,-503.1,-367.4,-415.8,-348.8,-423.5,-315.5,-426.8,-285.9,-424.6,-231.3,-412.4,-225.8,-410.2,-176.7,-401.4,-151.8,-402.5,-95.3,-401.4,-73.1,-402.5,-43.5,-399.2,13,-398.1,53.7,-395.9,66.6,-392.5,96.2,-380.4,112.9,-370.4,120.3,-363.8,138.8,-341.7,174.9,-276.4,184.1,-265.4,198,-256.5,209.1,-254.3,322,-251,342.4,-246.6,483,-243.3,496.9,-87.4,495,-23.2,496.9,24.3,496.9,86.2,495,110.6,494.1,285.3,495,332.8,490.4,363.8,483.9,374.8,479.3,519.7,496.9,520.8,515.4,519.7] },
  "Blue": { stops: [["Fitten Hall",-635,-400,155],["West Village",-683,-548,53],["8th St & Hemphill Ave",-501,-550,48],["Couch Park",-433,-365,64],["CRC & Stamps Health",-492,-49,90],["Ferst Drive & Student Center",-208,139,58],["Weber Building Loop",29,167,210],["COP & North Ave.",476,442,91],["North Avenue Apts - To East Campus",515,492,138],["Ferst Dr & Cherry St",171,263,29],["Ferst Dr. and Weber Building",34,208,50],["Student Center",-171,136,86],["Exhibition Hall",-482,-29,112]],
    path: [-635.7,-399.2,-634.8,-444.5,-784.7,-444.5,-814.3,-445.6,-812.4,-549.6,-675.5,-550.7,-660.7,-551.8,-632.9,-550.7,-490.4,-550.7,-481.2,-556.2,-450.6,-519.7,-417.3,-476.6,-387.7,-442.3,-367.4,-413.5,-431.2,-364.9,-440.5,-354.9,-451.6,-339.5,-462.7,-317.3,-469.1,-290.8,-474.7,-215.6,-475.6,-185.8,-488.6,-25.4,-485.8,-3.3,-472.8,31,-471.9,42,-456.2,63,-444.2,75.2,-433.1,84,-418.2,92.9,-402.5,99.5,-373.8,107.3,-360.9,106.2,-207.3,134.9,-188.8,137.1,-75,159.2,-59.2,163.6,-23.1,181.3,12,206.8,23.1,191.3,28.7,185.8,29.6,181.3,30.5,157,25.9,150.4,22.2,148.2,16.7,148.2,12,150.4,8.3,152.6,6.5,157,6.5,165.9,8.3,172.5,11.1,176.9,26.8,184.7,12,204.6,-26.8,179.1,-59.2,163.6,-97.2,154.8,-99.9,172.5,-98.1,190.2,-46.3,199,-20.4,207.9,0,217.8,23.1,233.3,26.8,237.7,37.9,245.5,63.8,275.3,111,367.1,140.6,366,257.2,369.3,337.7,369.3,380.3,370.4,403.4,372.6,483,372.6,479.3,519.7,496.9,520.8,521,519.7,527.4,515.3,528.4,504.2,522.8,497.6,520,496.5,480.2,497.6,483,372.6,403.4,372.6,380.3,370.4,337.7,369.3,257.2,369.3,167.5,367.1,165.6,352.7,166.6,257.6,163.8,253.2,115.7,248.8,98.1,251,81.4,251,64.8,247.7,52.7,238.8,31.5,217.8,15.7,210.1,12,205.7,-7.4,190.2,-22.2,181.3,-52.7,165.9,-90.7,155.9,-99,155.9,-169.3,142.6,-213.8,131.6,-306.3,115,-346.1,109.5,-356.3,102.8,-395.1,92.9,-403.4,89.6,-419.2,81.8,-436.8,68.6,-459,46.4,-469.1,29.9,-482.1,-3.3,-487.6,-26.5,-483.9,-58.6,-483.9,-84,-475.6,-185.8,-474.7,-215.6,-469.1,-290.8,-631.1,-288.6,-638.5,-303,-637.5,-367.1,-635.7,-399.2] },
  "Green": { stops: [["Baker Building",-176,-629,41],["Kendeda Building",-206,-409,53],["Center St. Apartments & Hemphill Ave",-471,-558,27],["Georgia Tech Police Department",-592,-712,59],["Hemphill Ave & Curran St",-799,-1105,127],["GT Competition Center (575 14th Street)",-739,-1295,133],["14th St & State St",-136,-1268,30],["GTRI Conference Center",161,-1285,120],["McCamish & 10th St.",437,-769,46],["Graduate Living Center",103,-760,60]],
    path: [-171.2,-629.2,-170.3,-612.6,-171.2,-550.7,-174.9,-471,-174.9,-399.2,-207.3,-405.8,-274.8,-422.4,-294.3,-425.7,-333.1,-425.7,-348.8,-423.5,-367.4,-415.8,-439.5,-503.1,-478.4,-552.9,-565.4,-669,-596.8,-707.7,-625.5,-746.4,-652.4,-788.4,-656.1,-798.3,-681,-845.9,-692.1,-872.4,-811.5,-1112.4,-814.3,-1121.2,-810.6,-1124.5,-808.7,-1134.5,-807.8,-1279.3,-731,-1279.3,-731.9,-1295.9,-722.7,-1297,-719.9,-1300.4,-719,-1353.4,-721.8,-1362.3,-729.2,-1366.7,-731.9,-1366.7,-731,-1279.3,-695.8,-1278.2,-568.1,-1279.3,-440.5,-1278.2,-421.9,-1277.1,11.1,-1276,79.6,-1283.8,233.2,-1304.8,249.8,-1303.7,260,-1305.9,378.5,-1315.8,498.8,-1315.8,496.9,-1292.6,496,-1143.3,493.2,-1062.6,493.2,-969.7,494.1,-944.3,496.9,-922.2,497.8,-873.5,497.8,-761.9,437.7,-761.9,399.7,-759.6,364.6,-759.6,276.7,-756.3,243.4,-757.4,102.7,-756.3,85.1,-757.4,-167.5,-758.5,-171.2,-629.2] },
  "Northside Dr. - Atlantic Station": { stops: [["Exhibition Hall",-482,-29,109],["Center St. Apartments & Hemphill Ave",-471,-558,31],["Georgia Tech Police Department",-592,-712,75],["MARTA Stop 10th St. @ Northside Dr.",-907,-770,191],["16th & Village St.",-512,-1553,111],["MARTA Stop (17th & State)",-183,-1849,45],["MARTA Stop (17th & Village)",-492,-1680,36],["MARTA Stop (17th & Bishop)",-687,-1810,234],["MARTA Stop Northside Dr. @ 10th St.",-951,-795,170]],
    path: [-484.9,-49.8,-483.9,-84,-475.6,-185.8,-474.7,-215.6,-469.1,-296.3,-464.5,-317.3,-457.1,-333.9,-448.8,-347.2,-441.4,-356,-409,-383.7,-367.4,-415.8,-451.6,-518.6,-565.4,-669,-613.5,-729.8,-628.3,-749.7,-633.8,-760.7,-932.7,-763,-932.7,-894.5,-930.9,-1016.2,-931.8,-1114.6,-930,-1199.7,-930.9,-1279.3,-929,-1346.8,-937.4,-1416.5,-930.9,-1422,-924.4,-1425.3,-882.8,-1425.3,-874.4,-1428.6,-845.7,-1429.7,-776.3,-1428.6,-753.2,-1430.8,-739.3,-1435.3,-726.4,-1441.9,-692.1,-1462.9,-554.3,-1552.5,-545.9,-1555.8,-533.9,-1558,-355.3,-1558,-326.6,-1559.1,-317.4,-1561.3,-303.5,-1566.8,-263.7,-1587.8,-249.8,-1593.4,-139.7,-1655.3,-129.5,-1658.6,-131.4,-1666.4,-133.2,-1692.9,-133.2,-1750.4,-130.5,-1824.5,-131.4,-1842.2,-147.1,-1843.3,-198.9,-1843.3,-234.1,-1840,-264.6,-1833.3,-303.5,-1818.9,-323.9,-1809,-347.9,-1794.6,-362.7,-1783.6,-395.1,-1750.4,-400.7,-1746,-404.4,-1740.4,-412.7,-1732.7,-438.6,-1699.5,-462.7,-1680.7,-471.9,-1676.3,-489.5,-1673,-511.7,-1666.4,-524.7,-1664.1,-549.6,-1664.1,-571.9,-1668.6,-606.1,-1684,-619,-1694,-636.6,-1710.6,-657.9,-1742.6,-670.9,-1767,-684.7,-1789.1,-691.2,-1803.5,-706.9,-1828.9,-732.9,-1861,-746.7,-1873.1,-763.4,-1886.4,-781.9,-1893,-810.6,-1898.6,-828.2,-1898.6,-835.6,-1897.4,-868.9,-1886.4,-887.4,-1877.5,-920.7,-1865.4,-940.1,-1859.9,-943.8,-1859.9,-987.3,-1842.2,-990.1,-1815.6,-990.1,-1764.8,-988.2,-1728.3,-970.7,-1621,-958.6,-1522.6,-957.7,-1522.6,-944.8,-1383.3,-942,-1269.4,-942.9,-1175.4,-942,-1136.7,-942.9,-939.9,-944.8,-925.5,-943.8,-911.1,-944.8,-821.6,-948.5,-795,-945.7,-761.9,-946.6,-527.4,-938.3,-508.6,-933.7,-460,-929,-430.1,-919.8,-390.3,-904,-346.1,-885.5,-308.5,-866.1,-275.3,-855,-259.8,-817.1,-214.5,-712.5,-109.5,-620.9,-14.4,-605.2,3.3,-594.1,13.3,-558.9,49.8,-533.9,69.7,-506,89,-501,76,-486,44,-483,36,-481,22,-477.5,10,-480.2,-1.1,-483.9,-6.6,-487.6,-25.4,-484.9,-49.8] },
  "Emory": { stops: [["Cherry Emerson",0,-389,52],["Klaus Building EB",171,-269,301],["10th St & MARTA EB",1010,-742,278],["Piedmont Road EB",2133,-1859,560],["Clifton Road at Wesley EB",5899,-3182,258],["HSRB Emory",7412,-2151,225],["Woodruff Circle Transit Hub",7002,-2019,318],["Clifton Road at Wesley WB",5906,-3197,566],["Piedmont Road WB",2144,-1904,349],["10th St & MARTA WB",1011,-759,261],["Baker Building on State St.",-176,-629,81]],
    path: [0,-398.1,31.5,-398.1,53.7,-395.9,81.4,-387,96.2,-380.4,112,-369.3,124.9,-358.3,137.9,-341.7,147.1,-325.1,149,-324,175.8,-273.1,183.2,-264.3,188.8,-259.8,205.4,-254.3,245.2,-254.3,322,-251,342.4,-246.6,341.4,-253.2,342.4,-416.9,347,-758.5,360.9,-759.6,399.7,-759.6,439.5,-761.9,511.7,-761.9,529.3,-760.7,668.1,-759.6,738.4,-757.4,767.1,-755.2,769.9,-756.3,863.3,-756.3,880.9,-757.4,1004.9,-754.1,1009.5,-753,1065,-754.1,1109.5,-755.2,1129.8,-758.5,1158.5,-767.4,1180.7,-776.2,1199.2,-779.5,1306.6,-782.9,1371.3,-782.9,1498.1,-787.3,1560.1,-787.3,1578.6,-853.6,1591.6,-890.1,1609.1,-917.8,1648,-964.2,1676.7,-1004,1694.3,-1036.1,1701.7,-1050.5,1731.3,-1124.5,1746.1,-1171,1755.3,-1193.1,1768.3,-1247.3,1772.9,-1280.4,1778.5,-1292.6,1779.4,-1315.8,1778.5,-1320.3,1774.8,-1324.7,1774.8,-1392.1,1777.6,-1423.1,1785,-1440.8,1814.6,-1478.4,1854.4,-1523.7,1952.4,-1625.4,1982,-1657.5,2004.3,-1684,2014.4,-1697.3,2032.9,-1726.1,2075.5,-1786.9,2156,-1906.3,2181.9,-1940.6,2266.1,-2043.4,2273.5,-2056.7,2305,-2095.4,2439.2,-2256.8,2460.4,-2284.5,2490.1,-2318.7,2544.6,-2387.3,2559.5,-2403.9,2575.2,-2424.9,2613.1,-2470.2,2632.6,-2496.8,2671.4,-2559.8,3612.5,-2528.8,3663.4,-2504.5,3675.4,-2500.1,3663.4,-2504.5,3612.5,-2528.8,2671.4,-2559.8,2632.6,-2496.8,2613.1,-2470.2,2575.2,-2424.9,2559.5,-2403.9,2544.6,-2387.3,2490.1,-2318.7,2460.4,-2284.5,2439.2,-2256.8,2273.5,-2056.7,2266.1,-2043.4,2172.7,-1928.4,2149.5,-1907.4,2138.4,-1889.7,2140.3,-1883.1,2075.5,-1786.9,2032.9,-1726.1,2014.4,-1697.3,2004.3,-1684,1982,-1657.5,1952.4,-1625.4,1854.4,-1523.7,1814.6,-1478.4,1785,-1440.8,1777.6,-1423.1,1775.7,-1407.6,1774.8,-1324.7,1767.4,-1314.7,1763.7,-1313.6,1763.7,-1312.5,1759,-1312.5,1754.4,-1309.2,1715.6,-1309.2,1701.7,-1307,1652.6,-1308.1,1464.8,-1308.1,1452.8,-1310.3,1402.8,-1310.3,1401.9,-1203,1395.4,-1065.9,1388.9,-960.9,1371.3,-782.9,1306.6,-782.9,1199.2,-779.5,1180.7,-776.2,1158.5,-767.4,1129.8,-758.5,1109.5,-755.2,1065,-754.1,1010.5,-755.2,1004.9,-754.1,975.3,-754.1,880.9,-757.4,863.3,-756.3,769.9,-756.3,767.1,-755.2,738.4,-757.4,668.1,-759.6,529.3,-760.7,511.7,-761.9,439.5,-761.9,399.7,-759.6,360.9,-759.6,335.9,-757.4,44.4,-757.4,25,-758.5,-26.8,-758.5,-42.6,-757.4,-44.4,-758.5,-167.5,-758.5,-172.1,-612.6,-171.2,-546.2,-174.9,-500.9,-176.7,-401.4,0,-398.1] },
};
