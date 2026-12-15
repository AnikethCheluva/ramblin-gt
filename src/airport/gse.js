// Ground crews' vehicles at the airport, started by traffic.js: at every parked airliner a tug, a belt loader at the forward
// hold, a baggage tractor with three carts, a fuel truck under the right wing, a ground power unit by the nose and four cones;
// they drive in one by one from 5 min after it parks and out one by one up to 10 min before its push (then only the push tug,
// waiting at the nose). A tug 5 m ahead of the nose of each push back. Vans and baggage trains drive round the service lanes
// behind the stands (U-turns at the ends), as a pure function of the time (every page sees the same). One InstancedMesh per kind
// (7 calls), boxes in plain white, grey, yellow and dark red.
// update(shown, now): shown = traffic.js's poses, each { pose: sim.poses fields, y, cls }. The still kits are made again only
// when the set of stands holding them changes; those driving in or out, and the movers, are written each frame.
import * as THREE from 'three';
import { DIMS } from './airliners.js';
import { LEN } from './sim.js';

const WHITE = '#e9eaea', GREY = '#8c9196', DARK = '#3a3d40', YELLOW = '#d2a92c', RED = '#7e2b25';
// Boxes [x, y, z (middle), length, height, width, colour, pitch]: x forward, y up, z right; the bottom at y 0.
const KINDS = {
  tug: [[0, 0.75, 0, 6.2, 1.1, 2.9, YELLOW], [-2.2, 1.7, 0, 1.4, 0.9, 1.6, DARK], [2.9, 0.5, 0, 0.5, 0.5, 2.6, DARK]],
  belt: [[-1, 0.45, 0, 6.5, 0.7, 2.0, YELLOW], [0.6, 1.9, 0, 7.6, 0.25, 1.2, DARK, 0.3], [-3.3, 1.3, 0, 1.2, 1.0, 1.6, GREY]],
  cart: [[0, 0.55, 0, 3.0, 0.4, 1.6, GREY], [0, 1.35, 0, 2.8, 1.2, 1.5, WHITE]],
  fuel: [[2.4, 1.3, 0, 2.0, 2.2, 2.4, WHITE], [-1.1, 1.25, 0, 4.6, 1.9, 2.4, WHITE], [-1.1, 0.4, 0, 6.8, 0.5, 2.2, GREY]],
  gpu: [[0, 0.8, 0, 2.6, 1.3, 1.5, GREY], [0.8, 1.6, 0, 0.9, 0.4, 1.3, DARK]],
  // the baggage tractor: a low body, an open seat behind the bonnet and a roof on four thin posts
  tractor: [[0, 0.55, 0, 2.9, 0.6, 1.4, YELLOW], [0.7, 1.0, 0, 1.1, 0.3, 1.3, YELLOW], [-0.5, 1.15, 0, 0.6, 0.6, 0.9, DARK], [-0.4, 2.0, 0, 1.6, 0.08, 1.4, DARK],
    [0.3, 1.45, 0.6, 0.07, 1.0, 0.07, DARK], [0.3, 1.45, -0.6, 0.07, 1.0, 0.07, DARK], [-1.1, 1.45, 0.6, 0.07, 1.0, 0.07, DARK], [-1.1, 1.45, -0.6, 0.07, 1.0, 0.07, DARK]],
  cone: [[0, 0.38, 0, 0.45, 0.75, 0.45, RED]],
};
const CAP = { tug: 280, belt: 240, cart: 820, fuel: 280, gpu: 280, tractor: 280, cone: 960 };
const WORK = { after: 300, before: 600, hook: 600 };   // s: bare after it parks and before its push; the push tug waits at the nose
const LANES = 30, LANE_V = [5.5, 8.5], KEEP = 2.5;   // movers on the service lanes; their speeds, m/s; m right of the lane

function boxes(list, lin) {
  const P = [], N = [], C = [];
  const F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
  for (const [x, y, z, l, h, w, hex, pitch = 0] of list) {
    const c = lin(hex), s = [l / 2, h / 2, w / 2], cp = Math.cos(pitch), sp = Math.sin(pitch);
    const rot = (p) => [x + p[0] * cp - p[1] * sp, y + p[0] * sp + p[1] * cp, z + p[2]];
    for (const [n, u, v] of F) {
      const at = (a, b) => rot([0, 1, 2].map((i) => (n[i] + u[i] * a + v[i] * b) * s[i]));
      const q = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], nn = rot(n).map((t, i) => t - [x, y, z][i]);
      const e1 = [0, 1, 2].map((i) => q[1][i] - q[0][i]), e2 = [0, 1, 2].map((i) => q[2][i] - q[0][i]);
      const out = (e1[1] * e2[2] - e1[2] * e2[1]) * nn[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * nn[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * nn[2] > 0;
      for (const k of out ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...q[k]); N.push(...nn); C.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

export function createGse(ctx, air, sim) {
  const material = ctx.look.litMaterial({ vertexColors: true });
  const mesh = {}, count = {}, fixed = {};
  for (const k in KINDS) {
    const m = new THREE.InstancedMesh(boxes(KINDS[k], ctx.look.lin), material, CAP[k]);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.count = 0; m.visible = false; m.name = 'gse:' + k;
    air.add(m); mesh[k] = m; count[k] = 0; fixed[k] = 0;
  }
  // one instance: at (x, z) on the ground, facing yaw (compass)
  const put = (k, x, z, yaw, y = air.heightAt(x, z)) => {
    const i = count[k];
    if (i >= CAP[k]) return;
    const a = mesh[k].instanceMatrix.array, o = i * 16, f = [Math.sin(yaw), -Math.cos(yaw)];
    a[o] = f[0]; a[o + 1] = 0; a[o + 2] = f[1]; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = 1; a[o + 6] = 0; a[o + 7] = 0;
    a[o + 8] = -f[1]; a[o + 9] = 0; a[o + 10] = f[0]; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
    count[k] = i + 1;
  };

  // A stand's kit, about the parked plane's middle (x, z), facing yaw, class c. back(i): how far vehicle i (0 tug, 1 belt loader,
  // 2 baggage train, 3 fuel truck, 4 power unit; the cones with the tug) stands back along its own heading, driving in or out, or
  // -1 when it is not there.
  function kit(x, z, yaw, c, y, back = () => 0) {
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx, L = LEN[c], R = DIMS[c].D / 2, S = DIMS[c].S;
    const at = (f, r) => [x + fx * f + rx * r, z + fz * f + rz * r];
    const P = (k, i, f, r, dy) => {
      const b = back(i), h = yaw + dy;
      if (b < 0) return;
      const [px, pz] = at(f, r);
      if (b) put(k, px - Math.sin(h) * b, pz + Math.cos(h) * b, h); else put(k, px, pz, h, y);
    };
    P('tug', 0, L / 2 + 7, -5, Math.PI);
    P('belt', 1, L * 0.24, R + 4.4, -Math.PI / 2 - 0.35);
    P('tractor', 2, L * 0.24 - 3, R + 11, 0);   // its carts behind
    for (let k = 0; k < 3; k++) P('cart', 2, L * 0.24 - 6.2 - 3.5 * k, R + 11, 0);
    P('fuel', 3, -L * 0.03, R + 6 + S * 0.12, 0);
    P('gpu', 4, L * 0.36, -(R + 2.6), Math.PI / 2);
    if (back(0) === 0) {
      P('cone', 0, L / 2 + 1.5, 0, 0); P('cone', 0, -L / 2 - 1.5, 0, 0);
      const tip = -L * 0.1; P('cone', 0, tip, S / 2 + 0.6, 0); P('cone', 0, tip, -S / 2 - 0.6, 0);
    }
  }
  // The vehicles of a kit come one by one, GAP s apart from WORK.after after it parks, each driving the last IN s in at 3 m/s,
  // and leave the same way, the last WORK.before before its push. A stand is still (drawn with the fixed ones,
  // made again every 2 s) between: IN s of margin before the first leaves.
  const GAP = 25, IN = 15, N = 5;
  const still = (o) => o.since > WORK.after + GAP * (N - 1) && o.until > WORK.before + GAP * (N - 1) + IN;
  const worked = (o) => o.since > WORK.after - IN && o.until > WORK.before - IN;
  const backOf = (o) => (i) => {
    const a = WORK.after + GAP * i - o.since, b = WORK.before + GAP * i - o.until;   // (s still to come in; s since it set off)
    return a >= IN || b >= IN ? -1 : 3 * Math.max(0, a, b);
  };

  // The service lanes: behind each row of stands, 8 m past the tail of the longest plane it takes; rows split at gaps of 120 m
  // and where a lane would come within 6.5 m of a parked plane's fuselage line (another row's stand), its points there dropped.
  const lanes = [], body = (s) => Math.max(...[0, 1, 2, 3].filter((c) => sim.fits(s, c)).map((c) => LEN[c]), 36);
  {
    const lines = sim.stands.map((s) => [s.x, s.z, s.x - Math.sin(s.yaw) * body(s), s.z + Math.cos(s.yaw) * body(s)]);
    let some = lines;   // (those near the row at hand)
    const near = (x, z) => some.some(([ax, az, bx, bz]) => {
      if (Math.abs(x - ax) > 80 || Math.abs(z - az) > 80) return false;
      const dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(ax + dx * f - x, az + dz * f - z) < 6.5;
    });
    const cuts = (a, b) => { for (let k = 1, n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2); k < n; k++) if (near(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) return true; return false; };
    const rows = new Map();
    for (const s of sim.stands) {
      const Lmax = body(s);
      const fx = Math.sin(s.yaw), fz = -Math.cos(s.yaw), x = s.x - fx * (Lmax + 8), z = s.z - fz * (Lmax + 8);
      const key = Math.round(s.yaw / 0.17) % 37 + ':' + Math.round((x * fx + z * fz) / 40);
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key).push({ x, z, side: x * -fz + z * fx });
    }
    for (const row of rows.values()) {
      row.sort((a, b) => a.side - b.side);
      const xs = row.map((p) => p.x), zs = row.map((p) => p.z);
      some = lines.filter(([ax, az]) => ax > Math.min(...xs) - 80 && ax < Math.max(...xs) + 80 && az > Math.min(...zs) - 80 && az < Math.max(...zs) + 80);
      let run = [];
      const close = () => { if (run.length >= 4) lanes.push(run); run = []; };
      for (const p of row) {
        if (near(p.x, p.z)) { close(); continue; }
        if (run.length && (p.side - run.at(-1).side > 120 || cuts(run.at(-1), p))) close();
        run.push(p);
      }
      close();
    }
    const measure = (L) => { L.d = [0]; for (let i = 1; i < L.length; i++) L.d.push(L.d[i - 1] + Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z)); L.len = L.d.at(-1); return L; };
    // each lane's two ways, KEEP m right of it out and back (mitred at its bends, so a mover never jumps there)
    const hd = (a, b) => Math.atan2(b.x - a.x, -(b.z - a.z));
    const way = (L) => measure(L.map((p, i) => {
      const n = L.length, h1 = hd(L[Math.max(0, i - 1)], L[Math.max(1, i)]), h2 = hd(L[Math.min(i, n - 2)], L[Math.min(i + 1, n - 1)]);
      const t = Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1)) / 2, h = h1 + t, k = KEEP / Math.max(0.5, Math.cos(t));
      return { x: p.x + Math.cos(h) * k, z: p.z + Math.sin(h) * k };
    }));
    for (const L of lanes) { measure(L); L.out = way(L); L.back = way([...L].reverse()); }
  }
  // The movers: [lane, speed, phase (m round the loop: out on one side, round the end, back on the other)], train]
  const loop = (L) => L.out.len + L.back.len + 2 * Math.PI * KEEP;
  const movers = [], total = lanes.reduce((a, L) => a + L.len, 0);
  let seed = 1234567;
  const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  for (const L of lanes) for (let k = Math.max(1, Math.round((LANES * L.len) / total)); k > 0; k--) movers.push([L, LANE_V[0] + (LANE_V[1] - LANE_V[0]) * rnd(), rnd() * loop(L), rnd() < 0.35]);
  // where a mover is u m along a polyline: x, z, compass heading (turned over the 3 m each side of a bend, not at once)
  const hOf = (L, i) => Math.atan2(L[i].x - L[i - 1].x, -(L[i].z - L[i - 1].z));
  const along = (L, u, o) => {
    let i = 1;
    while (i < L.length - 1 && L.d[i] < u) i++;
    const a = L[i - 1], b = L[i], l = L.d[i] - L.d[i - 1], f = (u - L.d[i - 1]) / (l || 1), B = Math.min(3, l / 2), h = hOf(L, i);
    o.x = a.x + (b.x - a.x) * f; o.z = a.z + (b.z - a.z) * f; o.h = h;
    const e = u - L.d[i - 1], g = L.d[i] - u, bend = (j, k) => Math.atan2(Math.sin(hOf(L, j) - h), Math.cos(hOf(L, j) - h)) * k;
    if (e < B && i > 1) o.h += bend(i - 1, 0.5 - (0.5 * e) / B);
    else if (g < B && i < L.length - 1) o.h += bend(i + 1, 0.5 - (0.5 * g) / B);
    return o;
  };
  // where a mover is s m round its lane's loop: out on the right of the lane, a U-turn to the left round its end (KEEP m from it
  // each side), back on the other side, and round its start again -> o { x, z, h }
  const round = (L, s, o) => {
    s = ((s % loop(L)) + loop(L)) % loop(L);
    for (const [w, c] of [[L.out, L.len], [L.back, 0]]) {
      if (s < w.len) return along(w, s, o);
      s -= w.len;
      if (s < Math.PI * KEEP) {
        along(L, c, o);
        const a = s / KEEP, h = c ? o.h : o.h + Math.PI;
        o.x += KEEP * (Math.cos(h) * Math.cos(a) + Math.sin(h) * Math.sin(a)); o.z += KEEP * (Math.sin(h) * Math.cos(a) - Math.cos(h) * Math.sin(a)); o.h = h - a;
        return o;
      }
      s -= Math.PI * KEEP;
    }
    return along(L.out, 0, o);
  };
  const q = { x: 0, z: 0, h: 0 };

  let fixedKey = '', since = 0, fixedAt = new Set();
  return {
    lanes, movers,
    update(shown, now) {
      // the still kits, again when the stands that hold them change (looked at every 2 s); then those coming or going
      if (now - since > 2000) {
        since = now;
        const list = [];
        for (const s of shown) if (s.pose.stand >= 0 && still(s.pose) && s.fade > 0.99) list.push(s);
        const key = list.map((s) => s.pose.stand).join(',');
        if (key !== fixedKey) {
          fixedKey = key; fixedAt = new Set(list.map((s) => s.pose.stand));
          for (const k in count) count[k] = 0;
          for (const s of list) kit(s.pose.x, s.pose.z, s.pose.yaw, s.cls, s.y);
          for (const k in count) fixed[k] = count[k];
        }
      }
      for (const k in count) count[k] = fixed[k];
      for (const s of shown) { const o = s.pose; if (o.stand >= 0 && s.fade > 0.99 && worked(o) && !fixedAt.has(o.stand)) kit(o.x, o.z, o.yaw, s.cls, s.y, backOf(o)); }
      // push tugs, and those hooked up before the push
      for (const s of shown) {
        const o = s.pose;
        if (!(o.tug || (o.stand >= 0 && o.until < WORK.hook))) continue;
        const half = LEN[s.cls] / 2 + 5;
        put('tug', o.x + Math.sin(o.yaw) * half, o.z - Math.cos(o.yaw) * half, o.yaw + Math.PI, s.y);
      }
      // the service lanes, round and round, keeping right; a train's carts follow the tractor's way 3.6 m apart
      const t = now / 1000;
      for (const [L, v, ph, train] of movers) {
        const s = t * v + ph;
        round(L, s, q); put(train ? 'tractor' : 'fuel', q.x, q.z, q.h);
        if (train) for (let k = 1; k <= 3; k++) { round(L, s - 3.6 * k, q); put('cart', q.x, q.z, q.h); }
      }
      for (const k in mesh) {
        const m = mesh[k], n = count[k];
        m.count = n; m.visible = n > 0;
        if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; }
      }
    },
    dispose() {
      for (const k in mesh) { mesh[k].removeFromParent(); mesh[k].geometry.dispose(); mesh[k].dispose?.(); }
      material.dispose();
    },
  };
}
