// Ambient students. They walk the campus footways and paths around the player (busy at 16:30, a few at 03:00),
// keep right, step around the player, hop out of the Wreck's way and stay out of walls; some stand and chat beside
// the paths. Students are ctx.characters (player.js: one instanced draw call for everyone). Students off screen are
// hidden, and the ones on screen take the lowest character slots, so the shared mesh draws as few rows as possible.
// Not loaded by main.js: dining_wars.js creates the pool, calls update() every frame and recruits from it.
//
//   const npcs = createNpcs(ctx)        npcs.update(dt) once per frame, after moving owned students
//   npcs.take(x, z, r, hiddenOnly)      hand over the crowd student nearest (x, z) within r, else a fresh one -> npc | null
//   npcs.place(npc, x, z, yaw, y?)      put an owned student down (snapped to the ground at or under y)
//   npcs.drive(npc, dt, tx, tz, speed, faceX?, faceZ?)   steer an owned student: walls, the player, ground, gait
//   npcs.stagger(npc, fromX, fromZ)     a comic hit: hop, spin, knock-back
//   npcs.dress(npc, look)               change clothes
//   npcs.release(npc)                   back to the crowd: stands around a while, leaves once nobody is looking
//   npcs.avoidTops = ['#003057', ...] | null   top colours the crowd never shows (team shirts during a round)
//   npcs.inView(x, y, z, r), npcs.stats(), npcs.list, npcs.enabled
//   npc: { pos (Vector3, feet), yaw, look, owner, visible, air, hy (hop height) }
import * as THREE from 'three';

// Cycleways too: on campus they are the shared paths (Tech Green's ring, Atlantic Drive's mall).
const WALKWAYS = new Set(['footway', 'path', 'pedestrian', 'steps', 'cycleway']);
const CELL = 24, MAXN = 76;
const R_IN = 16, R_OUT = 82, R_GONE = 104, R_FAR = 150;
const FREE = 0, WALK = 1, LOITER = 2, OWNED = 3;
// Share of students out and about by hour (16:30 = 1), linear between keys.
const BUSY = [0, 0.2, 2, 0.1, 3, 0.06, 5.5, 0.06, 7, 0.25, 8.5, 0.75, 12, 0.9, 16.5, 1, 18.5, 0.85, 21, 0.55, 23, 0.3, 24, 0.2];
const TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);

export function createNpcs(ctx) {
  const col = ctx.collide, camera = ctx.camera, A = ctx.avatar, TR = ctx.terrain;
  const surface = (x, z) => (ctx.ground && ctx.ground.surfaceAt ? ctx.ground.surfaceAt(x, z) : ctx.heightAt(x, z));
  const recs = [];
  const traffic = createTraffic(ctx);
  const api = {
    list: recs, enabled: !!ctx.characters, max: 60, avoidTops: null,
    update, take, place, drive, stagger, dress, release, inView, stats, hide: hideAll, traffic,
  };
  if (!api.enabled) {   // no characters (player.js off): an empty crowd that never hands anyone over
    const no = () => null;
    const roll = (dt) => traffic.update(dt, A.pos.x, A.pos.z, ctx.state === 'play');
    return Object.assign(api, { update: roll, take: no, place: no, drive: () => 0, stagger: no, dress: no, release: no, inView: () => false, stats: () => ({}), hide: no });
  }

  // ---------------------------------------------------------------- the walkway graph
  // Nodes are OSM vertices (shared vertices join ways), edges the segments between them. Each edge is checked once,
  // when a student first wants it: an edge that runs through a wall is never used.
  const key = new Map(), nx = [], nz = [], ea = [], eb = [];
  for (const r of ctx.world.roads) {
    if (!WALKWAYS.has(r.kind) || r.tunnel) continue;
    const p = r.pts;
    let prev = -1;
    for (let i = 0; i < p.length; i += 2) {
      const k = (Math.round(p[i] * 10) + 60000) * 120000 + Math.round(p[i + 1] * 10) + 60000;
      let n = key.get(k);
      if (n === undefined) { n = nx.length; key.set(k, n); nx.push(p[i]); nz.push(p[i + 1]); }
      if (prev >= 0 && prev !== n) { ea.push(prev); eb.push(n); }
      prev = n;
    }
  }
  const NN = nx.length, NE = ea.length;
  const NX = Float32Array.from(nx), NZ = Float32Array.from(nz), EA = Int32Array.from(ea), EB = Int32Array.from(eb);
  const EL = new Float32Array(NE), EOK = new Uint8Array(NE), ECOMP = new Float32Array(NE), ELANE = new Float32Array(NE);
  for (let e = 0; e < NE; e++) EL[e] = Math.max(0.05, Math.hypot(NX[EB[e]] - NX[EA[e]], NZ[EB[e]] - NZ[EA[e]]));
  // adjacency (CSR)
  const AS = new Int32Array(NN + 1), AE = new Int32Array(NE * 2);
  for (let e = 0; e < NE; e++) { AS[EA[e] + 1]++; AS[EB[e] + 1]++; }
  for (let i = 0; i < NN; i++) AS[i + 1] += AS[i];
  { const fill = AS.slice(0, NN); for (let e = 0; e < NE; e++) { AE[fill[EA[e]]++] = e; AE[fill[EB[e]]++] = e; } }
  // connected walkway length per edge: students only start on networks longer than a stub
  {
    const par = new Int32Array(NN).map((_, i) => i), len = new Float32Array(NN);
    const f = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    for (let e = 0; e < NE; e++) { const a = f(EA[e]), b = f(EB[e]); if (a !== b) par[a] = b; }
    for (let e = 0; e < NE; e++) len[f(EA[e])] += EL[e];
    for (let e = 0; e < NE; e++) ECOMP[e] = len[f(EA[e])];
  }
  // edge grid (CSR) for spawning near the player
  const GX0 = TR.x0, GZ0 = TR.z0, GW = Math.ceil((TR.xMax - TR.x0) / CELL) + 1, GH = Math.ceil((TR.zMax - TR.z0) / CELL) + 1;
  const cellOf = (x, z) => { const i = Math.floor((x - GX0) / CELL), j = Math.floor((z - GZ0) / CELL); return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; };
  const CS = new Int32Array(GW * GH + 1);
  let CE;
  {
    const cells = (e, fn) => {
      const i0 = Math.floor((Math.min(NX[EA[e]], NX[EB[e]]) - GX0) / CELL), i1 = Math.floor((Math.max(NX[EA[e]], NX[EB[e]]) - GX0) / CELL);
      const j0 = Math.floor((Math.min(NZ[EA[e]], NZ[EB[e]]) - GZ0) / CELL), j1 = Math.floor((Math.max(NZ[EA[e]], NZ[EB[e]]) - GZ0) / CELL);
      for (let j = Math.max(0, j0); j <= Math.min(GH - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GW - 1, i1); i++) fn(j * GW + i);
    };
    for (let e = 0; e < NE; e++) cells(e, (c) => CS[c + 1]++);
    for (let c = 0; c < GW * GH; c++) CS[c + 1] += CS[c];
    CE = new Int32Array(CS[GW * GH]);
    const fill = CS.slice(0, GW * GH);
    for (let e = 0; e < NE; e++) cells(e, (c) => { CE[fill[c]++] = e; });
  }
  // A body-height wall at (x, z)? (the walkway's own deck or a low step does not count)
  function blocked(x, z) {
    const y = surface(x, z);
    for (const p of col.shapesAt(x, z)) if (p.bottom < y + 1.6 && p.top > y + 0.4) return true;
    return false;
  }
  // Also how far off the centre line students may walk: a path that hugs a wall keeps them near its middle.
  function edgeOk(e) {
    if (EOK[e]) return EOK[e] === 1;
    const ax = NX[EA[e]], az = NZ[EA[e]], bx = NX[EB[e]], bz = NZ[EB[e]], n = Math.max(1, Math.ceil(EL[e] / 2));
    const px = -(bz - az) / EL[e], pz = (bx - ax) / EL[e];
    let ok = true, side = 1.05;
    for (let i = 0; i <= n && ok; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      if (blocked(x, z)) ok = false;
      else if (side > 0.2 && (blocked(x + px * 1.3, z + pz * 1.3) || blocked(x - px * 1.3, z - pz * 1.3))) side = 0.2;
    }
    EOK[e] = ok ? 1 : 2;
    ELANE[e] = side;
    return ok;
  }

  // ---------------------------------------------------------------- camera view test (last frame's camera)
  const cb = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: -1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, th: 1, tv: 1 };
  function camBasis() {
    const e = camera.matrixWorld.elements;
    cb.x = e[12]; cb.y = e[13]; cb.z = e[14];
    cb.rx = e[0]; cb.ry = e[1]; cb.rz = e[2]; cb.ux = e[4]; cb.uy = e[5]; cb.uz = e[6]; cb.fx = -e[8]; cb.fy = -e[9]; cb.fz = -e[10];
    cb.tv = Math.tan((camera.fov * Math.PI) / 360); cb.th = cb.tv * camera.aspect;
  }
  // Sphere (x, y, z, r) against the view pyramid, a little generous so shadows and edges never pop.
  function inView(x, y, z, r) {
    const vx = x - cb.x, vy = y - cb.y, vz = z - cb.z, a = vx * cb.fx + vy * cb.fy + vz * cb.fz;
    if (a < -r) return false;
    const k = r * 1.5;
    return Math.abs(vx * cb.rx + vy * cb.ry + vz * cb.rz) <= a * cb.th + k && Math.abs(vx * cb.ux + vy * cb.uy + vz * cb.uz) <= a * cb.tv + k;
  }
  traffic.inView = inView;

  // ---------------------------------------------------------------- records and characters
  const group = new THREE.Group();
  ctx.addLayer('npcs', group);
  function rec() {
    const r = {
      i: recs.length, char: null, look: null, pos: new THREE.Vector3(), yaw: 0, mode: FREE, owner: null, visible: false,
      e: -1, from: 0, t: 0, h: 0, off: 0.7, lane: 0.7, base: 1.3, slow: 1, wait: 0, gait: 0, life: 0, gx: 0, gz: 0, jit: 0, jitT: 0,
      vx: 0, vz: 0, kx: 0, kz: 0, hy: 0, vy: 0, air: false, spin: 0, wob: 0, tilt: 0,
    };
    recs.push(r);
    return r;
  }
  function freeRec() {
    for (const r of recs) if (r.mode === FREE) return r;
    return recs.length < MAXN ? rec() : null;
  }
  function ensureChar(r) {
    if (r.char) return;
    r.char = ctx.characters.make(r.look);
    r.char.who = r;
    r.char.object.rotation.order = 'YXZ';
    r.char.object.visible = false;
    group.add(r.char.object);
  }
  // On screen: take the lowest character slot among hidden students, so the shared mesh draws fewer rows. A crowd student
  // in a colour on api.avoidTops changes top while nobody is looking (spawned or not, students show hidden first).
  function show(r) {
    if (api.avoidTops && r.mode !== OWNED && api.avoidTops.includes(r.look.topColor)) { r.look.topColor = Math.random() < 0.5 ? '#F2F2EE' : '#8E9194'; r.char.who = null; }
    let best = null;
    for (const o of recs) if (o !== r && o.char && !o.visible && o.char.slot < (best ? best.char.slot : r.char.slot)) best = o;
    if (best) { const c = r.char; r.char = best.char; best.char = c; }
    if (r.char.who !== r) { r.char.setLook(r.look); r.char.who = r; }
    r.char.object.visible = true;
    r.visible = true;
  }
  function hide(r) { if (r.char) r.char.object.visible = false; r.visible = false; }
  function hideAll() { for (const r of recs) if (r.visible) hide(r); }
  function retire(r) { hide(r); r.mode = FREE; r.owner = null; r.air = false; r.hy = 0; }

  // ---------------------------------------------------------------- spawning
  const spot = { e: 0, from: 0, t: 0, x: 0, z: 0 };
  function pickSpot(px, pz, r0, r1, allowView) {
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * TAU, rr = Math.sqrt(r0 * r0 + Math.random() * (r1 * r1 - r0 * r0));
      const c = cellOf(px + Math.sin(a) * rr, pz - Math.cos(a) * rr);
      if (c < 0 || CS[c + 1] === CS[c]) continue;
      const e = CE[CS[c] + Math.floor(Math.random() * (CS[c + 1] - CS[c]))];
      if (ECOMP[e] < 60 || !edgeOk(e)) continue;
      const from = Math.random() < 0.5 ? EA[e] : EB[e], to = from === EA[e] ? EB[e] : EA[e], t = Math.random() * EL[e];
      const x = NX[from] + ((NX[to] - NX[from]) * t) / EL[e], z = NZ[from] + ((NZ[to] - NZ[from]) * t) / EL[e];
      const d2 = (x - px) ** 2 + (z - pz) ** 2;
      if (d2 < r0 * r0 * 0.7 || d2 > r1 * r1 * 1.15) continue;
      // Out of sight: off screen, behind a building, or far off (ponytail: pops in at 70 m+; fade it if that shows).
      if (!allowView && d2 < 4900 && inView(x, surface(x, z) + 1, z, 3)) {
        const y = surface(x, z) + 1.2;
        if (col.segmentHit(cb.x, cb.y, cb.z, x, y, z) >= 1) continue;
      }
      spot.e = e; spot.from = from; spot.t = t; spot.x = x; spot.z = z;
      return true;
    }
    return false;
  }
  function onEdge(r, e, from, t, off) {
    r.e = e; r.from = from; r.t = t; r.off = off;
    const to = from === EA[e] ? EB[e] : EA[e], L = EL[e], ux = (NX[to] - NX[from]) / L, uz = (NZ[to] - NZ[from]) / L;
    r.h = Math.atan2(ux, -uz); r.yaw = r.h;
    r.pos.x = NX[from] + ux * t - uz * off; r.pos.z = NZ[from] + uz * t + ux * off;
    r.pos.y = col.groundAt(r.pos.x, r.pos.z, surface(r.pos.x, r.pos.z) + 0.3, 0.3);
  }
  function walker(r) {
    r.mode = WALK; r.owner = null; r.wait = 0; r.slow = 1; r.air = false; r.hy = 0; r.vy = 0; r.spin = 0; r.wob = 0; r.tilt = 0;
    r.lane = rnd(0.45, 1.05);
    r.base = Math.random() < 0.09 ? rnd(2.6, 3.2) : rnd(1.1, 1.55);   // a few are late for class
  }
  function spawnOne(px, pz, allowView) {
    if (!pickSpot(px, pz, R_IN, R_OUT, allowView)) return 0;
    const loiter = Math.random() < 0.14;
    const n = loiter ? (Math.random() < 0.6 ? 2 : 3) : 1;
    const { e, from, t } = spot, L = EL[e], side = Math.random() < 0.5 ? -1 : 1, off = side * rnd(1.7, 2.5);
    let made = 0;
    for (let k = 0; k < n; k++) {
      const tk = clamp(t + k * 1.15 - (n - 1) * 0.55, 0, L), ok = off + (k === 2 ? side * 0.95 : 0);
      if (loiter) {   // stand beside the path, out of the walls
        const to = from === EA[e] ? EB[e] : EA[e], x = NX[from] + ((NX[to] - NX[from]) * tk) / L - ((NZ[to] - NZ[from]) / L) * ok;
        const z = NZ[from] + ((NZ[to] - NZ[from]) * tk) / L + ((NX[to] - NX[from]) / L) * ok;
        if (blocked(x, z)) continue;
      }
      const r = freeRec();
      if (!r) break;
      r.look = ctx.characters.randomLook();
      ensureChar(r);
      if (r.char.who === r) r.char.who = null;   // new clothes when it shows
      walker(r);
      onEdge(r, e, from, tk, loiter ? ok : r.lane);
      if (loiter) {
        r.mode = LOITER; r.life = rnd(25, 110); r.jitT = rnd(1, 5); r.jit = 0;
        const to = from === EA[e] ? EB[e] : EA[e];
        const mt = clamp(t, 0, L), mx = NX[from] + ((NX[to] - NX[from]) * mt) / L, mz = NZ[from] + ((NZ[to] - NZ[from]) * mt) / L;
        r.gx = mx - ((NZ[to] - NZ[from]) / L) * (off + side * 0.3); r.gz = mz + ((NX[to] - NX[from]) / L) * (off + side * 0.3);
        r.yaw = Math.atan2(r.gx - r.pos.x, -(r.gz - r.pos.z)) || r.yaw;
      }
      made++;
    }
    return made;
  }

  // ---------------------------------------------------------------- crowd behaviour
  function busy(h) {
    for (let i = 2; i < BUSY.length; i += 2) if (h <= BUSY[i]) return BUSY[i - 1] + ((BUSY[i + 1] - BUSY[i - 1]) * (h - BUSY[i - 2])) / (BUSY[i] - BUSY[i - 2]);
    return BUSY[1];
  }
  function targetCount() {
    const q = ctx.quality || {}, scale = q.detail >= 0.9 ? 1 : q.detail >= 0.6 ? 0.8 : 0.6;
    const cap = Math.round(api.max * scale * (ctx.isTouch ? 0.75 : 1));
    return Math.round(4 + (cap - 4) * busy(((ctx.clock.hour % 24) + 24) % 24));
  }
  function nextEdge(r) {
    const n = r.from === EA[r.e] ? EB[r.e] : EA[r.e], L = EL[r.e];
    const dx = (NX[n] - NX[r.from]) / L, dz = (NZ[n] - NZ[r.from]) / L;
    let pick = -1, sum = 0;
    for (let k = AS[n]; k < AS[n + 1]; k++) {
      const e = AE[k];
      if (e === r.e || !edgeOk(e)) continue;
      const m = EA[e] === n ? EB[e] : EA[e];
      const c = ((NX[m] - NX[n]) * dx + (NZ[m] - NZ[n]) * dz) / EL[e];
      const w = 0.15 + (1 + c) * (1 + c) + Math.random() * 0.4;   // mostly straight on
      sum += w;
      if (Math.random() * sum < w) pick = e;
    }
    r.from = n;
    if (pick < 0) { r.wait = rnd(0.8, 3.2); return; }                // dead end: a pause, then back the way it came
    r.e = pick;
    if (Math.random() < 0.035) r.wait = rnd(2, 7);                     // stops to check the phone
  }
  // How a student shares the path with the player: the walk / car clearance and look-ahead.
  const near = { x: 0, z: 0, vx: 0, vz: 0, on: false, clear: 1.25, ahead: 4.2, r: 0.62, car: false };
  function walk(r, dt) {
    let L = EL[r.e];
    if (r.wait > 0) { r.wait -= dt; r.gait = 0; } else {
      const v = r.base * r.slow;
      r.gait = v;
      r.t += v * dt;
      for (let g = 0; g < 4 && r.t >= L; g++) {
        const over = r.t - L;
        nextEdge(r);
        L = EL[r.e];
        r.t = r.wait > 0 ? Math.min(0.8, L * 0.5) : Math.min(over, L);   // pause a step back from the node: dead ends are often doors
      }
    }
    const a = r.from, b = EA[r.e] === a ? EB[r.e] : EA[r.e];
    const ux = (NX[b] - NX[a]) / L, uz = (NZ[b] - NZ[a]) / L, t = Math.min(r.t, L);
    const lx = NX[a] + ux * t, lz = NZ[a] + uz * t;
    const k = 1 - Math.exp(-5 * dt);
    r.h += wrap(Math.atan2(ux, -uz) - r.h) * k;
    const sx = Math.sin(r.h), sz = -Math.cos(r.h);
    // give way: slide across the path, away from the player, and slow down
    let lane = Math.min(r.lane, ELANE[r.e]), slow = 1;
    if (near.on) {
      const qx = near.x - lx, qz = near.z - lz, q2 = qx * qx + qz * qz;
      if (q2 < (near.ahead + 1.5) ** 2) {
        const along = qx * sx + qz * sz, lat = -qx * sz + qz * sx;
        if (along > -0.8 && along < near.ahead && Math.abs(lat - r.off) < near.clear) {
          lane = clamp(lat > r.off ? lat - near.clear : lat + near.clear, -2.6, 2.6);
          slow = clamp((Math.sqrt(q2) - 0.4) / 1.6, 0.55, 1);
          if (near.car && along < 3 && !r.air && Math.abs(lat - r.off) < 1.2 && near.vx * near.vx + near.vz * near.vz > 9) { r.air = true; r.vy = 3.6; r.gait = 0; }
        }
      }
    }
    r.slow += (slow - r.slow) * k;
    r.off += clamp(lane - r.off, -(near.car ? 4 : 1.6) * dt, (near.car ? 4 : 1.6) * dt);
    r.pos.x = lx - sz * r.off; r.pos.z = lz + sx * r.off;
    r.yaw += wrap(r.h - r.yaw) * (1 - Math.exp(-8 * dt));
  }
  function loiter(r, dt) {
    r.life -= dt; r.gait = 0;
    r.jitT -= dt;
    if (r.jitT < 0) { r.jitT = rnd(2.5, 7); r.jit = (Math.random() - 0.5) * 0.9; }
    const th = Math.atan2(r.gx - r.pos.x, -(r.gz - r.pos.z)) + r.jit;
    r.yaw += wrap(th - r.yaw) * (1 - Math.exp(-2.5 * dt));
    if (r.life > 0) return;
    if (r.e >= 0) {                       // done chatting: back onto the path, half of them the other way
      const keep = r.off;
      walker(r);
      if (Math.random() < 0.5) { const L = EL[r.e]; r.from = r.from === EA[r.e] ? EB[r.e] : EA[r.e]; r.t = L - r.t; r.off = -keep; } else r.off = keep;
      r.h = r.yaw;
    } else if (!r.visible) retire(r); else r.life = rnd(3, 8);
  }
  // Owned students: hop, spin and wobble (stagger); everyone: the hop.
  function physics(r, dt) {
    if (r.air) {
      r.hy += r.vy * dt; r.vy -= 16 * dt;
      if (r.hy <= 0 && r.vy < 0) { r.hy = 0; r.vy = 0; r.air = false; }
    }
    if (r.spin) { r.yaw += r.spin * dt; r.spin *= Math.exp(-2.6 * dt); if (Math.abs(r.spin) < 0.3) r.spin = 0; }
    if (r.wob > 0) { r.wob = Math.max(0, r.wob - dt * 0.9); r.tilt = Math.sin(ctx.time * 17 + r.i) * 0.28 * r.wob; } else r.tilt = 0;
  }
  // Nobody stands inside the player.
  function pushOut(r) {
    if (!near.on) return;
    const rad = near.r, dx = r.pos.x - near.x, dz = r.pos.z - near.z, d2 = dx * dx + dz * dz;
    if (d2 >= rad * rad || d2 < 1e-6) return;
    const d = Math.sqrt(d2);
    r.pos.x = near.x + (dx / d) * rad; r.pos.z = near.z + (dz / d) * rad;
  }

  // ---------------------------------------------------------------- owned students
  function take(x, z, rad = 40, hiddenOnly = false) {
    let best = null, bd = rad * rad;
    for (const r of recs) {
      if ((r.mode !== WALK && r.mode !== LOITER) || (hiddenOnly && r.visible)) continue;
      const d = (r.pos.x - x) ** 2 + (r.pos.z - z) ** 2;
      if (d < bd) { bd = d; best = r; }
    }
    if (!best) {
      best = freeRec();
      if (!best) return null;
      best.look = ctx.characters.randomLook();
      ensureChar(best);
      if (best.char.who === best) best.char.who = null;
      place(best, x, z, 0);
    }
    best.mode = OWNED; best.owner = 'owned'; best.vx = best.vz = best.kx = best.kz = 0; best.spin = 0; best.wob = 0; best.gait = 0;
    return best;
  }
  function place(r, x, z, yaw, y = surface(x, z)) {
    r.pos.set(x, col.groundAt(x, z, y + 0.5, 0.5), z);
    r.yaw = yaw; r.vx = r.vz = r.kx = r.kz = 0; r.hy = 0; r.air = false;
  }
  function dress(r, look) {
    r.look = look;
    if (r.char && r.visible) { r.char.setLook(look); r.char.who = r; } else if (r.char) r.char.who = null;
  }
  function release(r) {
    if (!r || r.mode !== OWNED) return;
    r.mode = LOITER; r.owner = null; r.e = -1; r.life = rnd(6, 16); r.jitT = 1; r.spin = 0;
    r.gx = r.pos.x + Math.sin(r.yaw) * 3; r.gz = r.pos.z - Math.cos(r.yaw) * 3;
  }
  function stagger(r, fx, fz) {
    const dx = r.pos.x - fx, dz = r.pos.z - fz, d = Math.hypot(dx, dz) || 1;
    r.kx = (dx / d) * 4.2; r.kz = (dz / d) * 4.2;
    r.air = true; r.vy = 3.4; r.spin = (Math.random() < 0.5 ? -1 : 1) * rnd(8, 11); r.wob = 1;
  }
  const _p = new THREE.Vector3();
  function drive(r, dt, tx, tz, speed, fx, fz) {
    const p = r.pos, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    const want = d > 0.2 ? Math.min(speed, d * 2.2) : 0, ux = d > 1e-4 ? dx / d : 0, uz = d > 1e-4 ? dz / d : 0;
    const k = 1 - Math.exp(-7 * dt);
    r.vx += (ux * want - r.vx) * k; r.vz += (uz * want - r.vz) * k;
    p.x += (r.vx + r.kx) * dt; p.z += (r.vz + r.kz) * dt;
    const kd = Math.exp(-4.5 * dt);
    r.kx *= kd; r.kz *= kd;
    pushOut(r);
    _p.set(p.x, p.y + 0.05, p.z);
    col.resolve(_p, 0.3, 1.6);
    p.x = _p.x; p.z = _p.z;
    p.y = col.groundAt(p.x, p.z, p.y + 0.3, 0.5);
    const sp = Math.hypot(r.vx, r.vz);
    r.gait = r.air ? 0 : sp;
    if (!r.spin) {
      const face = fx !== undefined && (fx - p.x) ** 2 + (fz - p.z) ** 2 > 0.04 ? Math.atan2(fx - p.x, -(fz - p.z)) : sp > 0.3 ? Math.atan2(r.vx, -r.vz) : r.yaw;
      r.yaw += wrap(face - r.yaw) * (1 - Math.exp(-9 * dt));
    }
    return d;
  }

  // ---------------------------------------------------------------- frame
  let fill = true, tgt = 0, tgtT = 0, retT = 0, step = 0;
  ctx.on('teleport', ({ x, z }) => {
    fill = true; tgtT = 0;
    for (const r of recs) if ((r.mode === WALK || r.mode === LOITER) && (r.pos.x - x) ** 2 + (r.pos.z - z) ** 2 > R_GONE * R_GONE) retire(r);
  });
  ctx.on('state', ({ to }) => { if (to === 'play' || to === 'title') { fill = true; tgtT = 0; } });   // the crowd's centre jumps
  function update(dt) {
    camBasis();
    // In play the crowd lives around the player; under the title flyover, around the camera.
    const play = ctx.state === 'play', live = play || ctx.state === 'title';
    const px = play ? A.pos.x : cb.x, pz = play ? A.pos.z : cb.z;
    if (live) {
      step++;
      tgtT -= dt;
      if (tgtT <= 0) { tgtT = 1; tgt = targetCount(); }
      // where the player is and how much room to give
      const mode = A.mode, flying = mode === 'buzz' && A.pos.y > ctx.heightAt(px, pz) + 2.5;
      near.on = play && !flying; near.x = px; near.z = pz; near.vx = A.vel.x; near.vz = A.vel.z;
      near.car = mode === 'wreck' || mode.startsWith('veh:') || mode === 'rocket-bike' || mode === 'trike';
      near.clear = near.car ? 2.3 : 1.25; near.ahead = near.car ? 4 + Math.hypot(A.vel.x, A.vel.z) * 0.6 : 4.2; near.r = near.car ? 1.9 : 0.62;
      let active = 0;
      for (let ri = 0; ri < recs.length; ri++) {   // indexed loops in the per-frame paths: no iterator objects
        const r = recs[ri];
        if (r.mode === FREE) continue;
        if (r.mode === OWNED) { physics(r, dt); continue; }
        if (r.mode === WALK) walk(r, dt); else loiter(r, dt);
        physics(r, dt);
        if (r.mode === FREE) continue;
        pushOut(r);
        const d2 = (r.pos.x - px) ** 2 + (r.pos.z - pz) ** 2;
        if (d2 > R_GONE * R_GONE && (!r.visible || d2 > (R_GONE + 40) ** 2)) {   // left behind: back near the player
          retire(r);
          continue;
        }
        // stay out of walls (visible students: near ones every other frame, far ones every sixth; unseen ones never show it)
        if (r.visible && r.mode === WALK && (step + r.i) % (d2 < 3600 ? 2 : 6) === 0) {
          _p.set(r.pos.x, r.pos.y + 0.05, r.pos.z);
          if (col.resolve(_p, 0.28, 1.6)) r.lane *= 0.85;
          r.pos.x = _p.x; r.pos.z = _p.z;
        }
        r.pos.y = col.groundAt(r.pos.x, r.pos.z, r.pos.y + 0.3, 0.5);
        active++;
      }
      // keep the crowd at the target size: refill out of sight (anywhere after a teleport), retire the extras unseen
      let budget = fill ? 90 : 1;
      while (active < tgt && budget-- > 0) { const n = spawnOne(px, pz, fill); if (!n) break; active += n; }
      fill = false;
      retT -= dt;
      if (active > tgt + 2 && retT <= 0) {
        retT = 0.15;
        for (const r of recs) if (r.mode === WALK && !r.visible) { retire(r); break; }
      }
      // owned students keep a little apart
      for (let i = 0; i < recs.length; i++) {
        const a = recs[i];
        if (a.mode !== OWNED) continue;
        for (let j = i + 1; j < recs.length; j++) {
          const b = recs[j];
          if (b.mode !== OWNED) continue;
          const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d2 = dx * dx + dz * dz;
          if (d2 > 0.55 || d2 < 1e-6) continue;
          const d = Math.sqrt(d2), m = (0.75 - d) * 0.5;
          a.pos.x -= (dx / d) * m; a.pos.z -= (dz / d) * m; b.pos.x += (dx / d) * m; b.pos.z += (dz / d) * m;
        }
      }
    }
    // visibility, transforms and gait
    for (let ri = 0; ri < recs.length; ri++) {
      const r = recs[ri];
      if (r.mode === FREE) { if (r.visible) hide(r); continue; }
      const d2 = (r.pos.x - cb.x) ** 2 + (r.pos.z - cb.z) ** 2;
      const vis = d2 < R_FAR * R_FAR && inView(r.pos.x, r.pos.y + 0.9 + r.hy, r.pos.z, 2.4);
      if (vis !== r.visible) { if (vis) show(r); else hide(r); }
      if (!vis) continue;
      const o = r.char.object;
      o.position.set(r.pos.x, r.pos.y + r.hy, r.pos.z);
      o.rotation.set(0, -r.yaw, r.tilt);
      if (live) r.char.update(dt, r.gait, r.air, r.vy);
    }
    traffic.update(dt, px, pz, live);
  }
  function stats() {
    let walk = 0, loit = 0, owned = 0, visible = 0, top = 0;
    for (const r of recs) {
      if (r.mode === WALK) walk++; else if (r.mode === LOITER) loit++; else if (r.mode === OWNED) owned++;
      if (r.visible) { visible++; top = Math.max(top, r.char.slot); }
    }
    return { walk, loiter: loit, owned, visible, target: tgt, records: recs.length, topSlot: top, nodes: NN, edges: NE };
  }
  return api;
}

// ---------------------------------------------------------------- street traffic
// Cars on the campus streets around the player (about 18 at rush hour, a few at night). Each follows the OSM street
// graph in its own lane on the right (one-way streets respected), slows for turns, keeps its distance to the car or
// Stinger bus ahead (buses are stingers.js's, read from ctx.stingers), stops for the player and the parked Wreck, and
// obeys the traffic signals (ctx.signals.stopAhead: stop at the stop bar on red, and on yellow when there is room).
// Each plans its way through the next junction and takes a lane whose turn code (road.turnF / turnB) allows it. At a
// stop line with no signal (ctx.ground.approaches) it halts 1.5 s, then goes: in order of arrival at an all-way stop, in
// a gap at a minor approach.
// One instanced draw call; lamps glow at night.
// ponytail: no traffic colliders (cars yield to the player instead); add them if traffic gets busier.
const DRIVE = { trunk: 15, primary: 14, secondary: 13, tertiary: 11, unclassified: 10, residential: 9, trunk_link: 11, primary_link: 11, secondary_link: 10, tertiary_link: 9 };
const BIG_TUNNEL = /^(trunk|primary|secondary)/;
const MAXC = 24, T_IN = 55, T_OUT = 210, T_GONE = 260, TCELL2 = 32;
const TBUSY = [0, 0.25, 5, 0.12, 7, 0.6, 8.5, 1, 16, 1, 18.5, 1, 21, 0.55, 24, 0.25];
const CAR_COL = ['#E8E8E4', '#1E1F22', '#6B6E72', '#A9ACAF', '#2C4A6E', '#8E1E1E', '#D9D6CF', '#3A3D40', '#E8E8E4', '#6B6E72'];

// The lane to be in for a movement ('l', 't', 'r'): k counts from the kerb, n lanes, codes their turn codes from the left
// (if they have any). The nearest lane to k that allows it; with no codes, the outer lane on that side.
export function laneFor(codes, move, k, n) {
  k = Math.min(k, n - 1);
  const allows = (j) => { const c = codes[n - 1 - j]; return c.includes(move) || (move === 't' && c === '-'); };
  const coded = codes.length === n ? codes.map((_, j) => j).filter(allows) : [];
  if (coded.length) return coded.reduce((a, j) => (Math.abs(j - k) < Math.abs(a - k) ? j : a));
  return move === 'r' ? 0 : move === 'l' ? n - 1 : k;
}
// May a car that has halted at its stop line go? me: { stop (1 minor approach, 2 all-way), wait (s since it halted),
// arr (when) }. others: the cars at the same junction: { wait, arr } if they face a stop line, inBox if they are in the
// junction, coming if they are about to enter it without a stop. Whoever waits 10 s goes, so no set of cars locks up.
export function mayGo(me, others) {
  if (me.wait < 1.5) return false;
  if (me.wait > 10) return true;
  return !others.some((o) => o.inBox || (me.stop === 2 ? o.wait >= 0 && o.arr < me.arr : o.coming));
}

function createTraffic(ctx) {
  const col = ctx.collide, A = ctx.avatar, TR = ctx.terrain, core = ctx.world.core;
  // ---- directed street graph: OSM vertices are nodes, segments edges (a -> b in way order; one-way: only that way)
  const key = new Map(), nxA = [], nzA = [], ea = [], eb = [], ow = [], hw = [], ln = [], vm = [], br = [], iL = [], iR = [], lbk = [], way = [];
  const inCore = (x, z) => !core || (x > core[0] && x < core[2] && z > core[1] && z < core[3]);
  for (const r of ctx.world.roads) {
    const v = Math.min(DRIVE[r.kind], r.mph ? r.mph * 0.447 : 99);
    if (!v || (r.tunnel && !BIG_TUNNEL.test(r.kind))) continue;
    const p = r.pts;
    let prev = -1;
    for (let i = 0; i < p.length; i += 2) {
      const k = (Math.round(p[i] * 10) + 60000) * 120000 + Math.round(p[i + 1] * 10) + 60000;
      let n = key.get(k);
      if (n === undefined) { n = nxA.length; key.set(k, n); nxA.push(p[i]); nzA.push(p[i + 1]); }
      if (prev >= 0 && prev !== n && inCore(p[i], p[i + 1])) {
        ea.push(prev); eb.push(n); ow.push(r.oneway ? 1 : 0); hw.push(r.width / 2); ln.push(r.lanes || 0); vm.push(v); br.push(r.bridge ? 1 : 0);
        iL.push(r.inL); iR.push(r.inR); lbk.push(r.lanesBack || 0); way.push(r);
      }
      prev = n;
    }
  }
  const NN = nxA.length, NE = ea.length, NX = Float32Array.from(nxA), NZ = Float32Array.from(nzA), EA = Int32Array.from(ea), EB = Int32Array.from(eb);
  // stop lines: way, node and direction -> ctx.ground.approaches entry
  const APS = new Map();
  for (const a of ctx.ground?.approaches || []) {
    const n = a.stop && key.get((Math.round(a.nx * 10) + 60000) * 120000 + Math.round(a.nz * 10) + 60000);
    if (n !== undefined && a.stop) APS.set(`${a.id}|${n}|${-a.legs[0].ds}`, a);
  }
  const codesOf = (e, dir) => ((dir > 0 ? way[e].turnF : way[e].turnB) || '').split('|');
  const EL = new Float32Array(NE);
  for (let e = 0; e < NE; e++) EL[e] = Math.max(0.05, Math.hypot(NX[EB[e]] - NX[EA[e]], NZ[EB[e]] - NZ[EA[e]]));
  const AS = new Int32Array(NN + 1), AE = new Int32Array(NE * 2);
  for (let e = 0; e < NE; e++) { AS[EA[e] + 1]++; AS[EB[e] + 1]++; }
  for (let i = 0; i < NN; i++) AS[i + 1] += AS[i];
  { const f = AS.slice(0, NN); for (let e = 0; e < NE; e++) { AE[f[EA[e]]++] = e; AE[f[EB[e]]++] = e; } }
  // edge grid (CSR, by midpoint) for spawning
  const GX0 = TR.x0, GZ0 = TR.z0, GW = Math.ceil((TR.xMax - TR.x0) / TCELL2) + 1, GH = Math.ceil((TR.zMax - TR.z0) / TCELL2) + 1;
  const cellOf = (x, z) => { const i = Math.floor((x - GX0) / TCELL2), j = Math.floor((z - GZ0) / TCELL2); return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; };
  const CS = new Int32Array(GW * GH + 1), CE = new Int32Array(NE);
  const mid = (e) => cellOf((NX[EA[e]] + NX[EB[e]]) / 2, (NZ[EA[e]] + NZ[EB[e]]) / 2);
  for (let e = 0; e < NE; e++) { const c = mid(e); if (c >= 0) CS[c + 1]++; }
  for (let c = 0; c < GW * GH; c++) CS[c + 1] += CS[c];
  { const f = CS.slice(0, GW * GH); for (let e = 0; e < NE; e++) { const c = mid(e); if (c >= 0) CE[f[c]++] = e; } }

  // ---- models: built facing -z, unit = metres. aK = (takes the instance colour, glows at night)
  function model(parts) {
    const gs = [];
    for (const [x0, x1, y0, y1, z0, z1, hex, tint, glow, top] of parts) {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed();
      g.deleteAttribute('uv');
      if (top) {   // [front z, rear z, x scale] of the top face: raked windscreen and rear window, tumblehome
        const P = g.attributes.position;
        for (let i = 0; i < P.count; i++) if (P.getY(i) > y1 - 1e-4) P.setXYZ(i, P.getX(i) * top[2], y1, P.getZ(i) < (z0 + z1) / 2 ? top[0] : top[1]);
        g.computeVertexNormals();
      }
      const n = g.attributes.position.count, c = ctx.look.linV(hex), cc = new Float32Array(n * 3), kk = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { cc[i * 3] = c.x; cc[i * 3 + 1] = c.y; cc[i * 3 + 2] = c.z; kk[i * 2] = tint; kk[i * 2 + 1] = glow; }
      g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); g.setAttribute('aK', new THREE.BufferAttribute(kk, 2));
      gs.push(g);
    }
    return ctx.utils.mergeGeometries(gs);
  }
  const CAR_LIN = CAR_COL.map((h) => ctx.look.linV(h));
  const GL = '#2A3138', TY = '#1C1C1E', LAMP = '#F4F0E0', TAIL = '#B0201A';
  const wheels = (xs, zs, r, w) => { const o = []; for (const z of zs) for (const s of [-1, 1]) o.push([s * xs - w / 2, s * xs + w / 2, 0, r * 2, z - r, z + r, TY, 0, 0]); return o; };
  const carGeo = model([   // a mid-size sedan, 4.5 x 1.76 x 1.45 m
    [-0.88, 0.88, 0.3, 0.95, -2.25, 2.25, '#FFFFFF', 1, 0],
    [-0.8, 0.8, 0.95, 1.4, -1.35, 1.6, GL, 0, 0, [-0.45, 1.0, 0.88]],
    [-0.7, 0.7, 1.4, 1.45, -0.42, 0.97, '#FFFFFF', 1, 0],
    [-0.75, -0.45, 0.66, 0.8, -2.27, -2.2, LAMP, 0, 1], [0.45, 0.75, 0.66, 0.8, -2.27, -2.2, LAMP, 0, 1],
    [-0.8, -0.5, 0.72, 0.84, 2.2, 2.27, TAIL, 0, 1], [0.5, 0.8, 0.72, 0.84, 2.2, 2.27, TAIL, 0, 1],
    ...wheels(0.78, [-1.4, 1.4], 0.32, 0.24),
  ]);
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec2 aK; varying float vGlow;',
    vertexMain: `
#ifdef USE_INSTANCING_COLOR
  vColor = color.rgb * mix(vec3(1.0), instanceColor, aK.x);
#endif
  vGlow = aK.y;`,
    fragmentPars: 'varying float vGlow;',
    fragmentMain: 'emissive = vColor * vGlow * uNight * 1.6;',
  });
  const cars = new THREE.InstancedMesh(carGeo, mat, MAXC);
  cars.count = 0; cars.frustumCulled = false; cars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  let warm = 8;   // the first updates draw the (maybe empty) mesh unculled, so its main and shadow programs compile at boot
  carGeo.computeBoundingSphere();
  const CAR_R = carGeo.boundingSphere.center.length() + carGeo.boundingSphere.radius + 0.1;   // any heading and pitch
  const bs = cars.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);   // set each update (frustumCulled stays on)
  cars.setColorAt(0, new THREE.Color(1, 1, 1));
  const group = new THREE.Group();
  group.add(cars);
  ctx.addLayer('traffic', group);
  ctx.castShadow(cars);

  // ---- vehicles
  const list = [];
  for (let i = 0; i < MAXC; i++) list.push({ on: false, e: 0, dir: 1, t: 0, v: 0, k: 0, off: 0, path: [], ap: null, wait: 0, arr: 0, out: 't', turn: 1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, half: 2.25 });
  // Stinger buses near the player (stingers.js poses; x, z mid-length, dx dz heading), refreshed each update
  const near = [];
  const busesNear = (px, pz) => {
    near.length = 0;
    const S = ctx.stingers;
    if (S) for (let i = 0, B = S.buses; i < B.length; i++) { const b = B[i]; if (b.on && !b.hid && (b.x - px) ** 2 + (b.z - pz) ** 2 < T_GONE * T_GONE) near.push(b); }
  };
  const from = (c) => (c.dir > 0 ? EA[c.e] : EB[c.e]), to = (c) => (c.dir > 0 ? EB[c.e] : EA[c.e]);
  // Lane centre, right of travel. Lanes sit between the bike, parking and cycle lanes (road.inL / inR), laid out as
  // ground.js paints them: lanesBack lanes left of the centre line, the rest right of it.
  // [lanes the car can use, all lanes]: its own direction's, and the centre turn lane where that has a left-turn code.
  function lanesFor(e, dir) {
    const W = 2 * hw[e] - iL[e] - iR[e];
    if (ow[e]) { const n = ln[e] || Math.max(1, Math.round(W / 3.3)); return [n, n]; }
    const N = Math.max(2, ln[e] || 2 * Math.round(W / 7)), lb = Math.min(lbk[e], N - 1), n = dir > 0 ? (lb ? N - lb : N >> 1) : lb || N >> 1;
    return [n + (!lb && N % 2 && codesOf(e, dir).length === n + 1 ? 1 : 0), N];
  }
  function laneOff(c) {
    const e = c.e, [n, N] = lanesFor(e, c.dir), e0 = -hw[e] + iL[e], w = (hw[e] - iR[e] - e0) / N, k = Math.min(c.k, n - 1);   // k 0: the kerb lane
    if (ow[e]) return e0 + w * (n - k - 0.5);
    return c.dir * (e0 + w * ((c.dir > 0 ? N - 1 - k : k) + 0.5));
  }
  // The ways on from the end of edge e: [edge, direction, cosine of the turn, movement].
  function waysOn(e, dir) {
    const n = dir > 0 ? EB[e] : EA[e], a = dir > 0 ? EA[e] : EB[e], dx = (NX[n] - NX[a]) / EL[e], dz = (NZ[n] - NZ[a]) / EL[e], out = [];
    for (let k = AS[n]; k < AS[n + 1]; k++) {
      const o = AE[k];
      if (o === e || (ow[o] && EA[o] !== n)) continue;
      const m = EA[o] === n ? EB[o] : EA[o], vx = (NX[m] - NX[n]) / EL[o], vz = (NZ[m] - NZ[n]) / EL[o], cs = vx * dx + vz * dz;
      if (cs < -0.3) continue;                                     // no hairpins
      out.push([o, EA[o] === n ? 1 : -1, cs, cs > 0.7 ? 't' : dx * vz - dz * vx > 0 ? 'r' : 'l']);
    }
    return out;
  }
  // Plan to the far side of the next junction (or stop line): c.path, the edges to it and the one out of it; c.k, the
  // lane for that; c.ap, its stop line, if any.
  function plan(c) {
    let e = c.e, dir = c.dir;
    c.path.length = 0; c.ap = null; c.wait = 0;
    for (let hop = 0; hop < 40; hop++) {
      const o = waysOn(e, dir), ap = APS.get(`${way[e].id}|${dir > 0 ? EB[e] : EA[e]}|${dir}`);
      if (!o.length) { if (!ow[e]) c.path.push([e, -dir, -1, 'u']); return; }   // dead end: turn around
      if (o.length === 1 && !ap) { c.path.push(o[0]); [e, dir] = o[0]; continue; }
      const codes = codesOf(e, dir), [n] = lanesFor(e, dir);
      const ok = codes.length === n ? o.filter((q) => codes.some((s) => s.includes(q[3]) || (q[3] === 't' && s === '-'))) : o;
      let sum = 0, pick = o[0];
      for (const q of ok.length ? ok : o) { const w = 0.1 + (1 + q[2]) ** 2 + Math.random() * 0.3; sum += w; if (Math.random() * sum < w) pick = q; }
      c.path.push(pick); c.ap = ap || null; c.k = laneFor(codes, pick[3], c.k, n);
      return;
    }
  }
  const turnOf = (c) => (c.path.length ? c.path[0][2] : -1);
  function target(c, out) {
    const a = from(c), b = to(c), L = EL[c.e], ux = (NX[b] - NX[a]) / L, uz = (NZ[b] - NZ[a]) / L, t = Math.min(c.t, L);
    out.x = NX[a] + ux * t - uz * c.off; out.z = NZ[a] + uz * t + ux * c.off; out.h = Math.atan2(ux, -uz);
  }
  const tp = { x: 0, z: 0, h: 0 };
  function spawn(c, px, pz, anywhere) {
    for (let tries = 0; tries < 10; tries++) {
      const a = Math.random() * TAU, rr = T_IN + Math.random() * (T_OUT - T_IN), cell = cellOf(px + Math.sin(a) * rr, pz - Math.cos(a) * rr);
      if (cell < 0 || CS[cell + 1] === CS[cell]) continue;
      const e = CE[CS[cell] + Math.floor(Math.random() * (CS[cell + 1] - CS[cell]))];
      c.e = e; c.dir = ow[e] || Math.random() < 0.5 ? 1 : -1; c.t = Math.random() * EL[e]; c.k = Math.floor(Math.random() * 2);
      plan(c); c.off = laneOff(c);
      if (c.ap && (c.ap.x - NX[to(c)]) ** 2 + (c.ap.z - NZ[to(c)]) ** 2 > (EL[e] - c.t - c.half) ** 2) c.wait = -1;   // it starts past its line
      target(c, tp);
      if (!anywhere && rr < 140 && npcsInView(tp.x, ctx.heightAt(tp.x, tp.z) + 1, tp.z, c.half)) continue;
      let close = false;
      for (const o of list) if (o.on && (o.x - tp.x) ** 2 + (o.z - tp.z) ** 2 < 144) close = true;
      for (const b of near) if ((b.x - tp.x) ** 2 + (b.z - tp.z) ** 2 < 225) close = true;
      if (close) continue;
      const g0 = ctx.heightAt(tp.x, tp.z);
      c.y = col.groundAt(tp.x, tp.z, g0 + (br[e] ? 40 : 0.5), 0.6);
      if (col.shapesAt(tp.x, tp.z).some((p) => p.bottom < c.y + 1.5 && p.top > c.y + 0.4)) continue;
      c.x = tp.x; c.z = tp.z; c.yaw = tp.h; c.pitch = 0; c.v = vm[e] * 0.8; c.on = true;
      c.col = Math.floor(Math.random() * CAR_COL.length);
      c.turn = turnOf(c);
      return true;
    }
    return false;
  }
  // the view test is the crowd's (last frame's camera); set by createNpcs
  let npcsInView = () => false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(), cl = new THREE.Color();
  const busyT = (h) => { for (let i = 2; i < TBUSY.length; i += 2) if (h <= TBUSY[i]) return TBUSY[i - 1] + ((TBUSY[i + 1] - TBUSY[i - 1]) * (h - TBUSY[i - 2])) / (TBUSY[i] - TBUSY[i - 2]); return TBUSY[1]; };
  let fill = true, spawnT = 0;
  ctx.on('teleport', () => { fill = true; for (const c of list) c.on = false; });
  ctx.on('state', ({ to: s }) => { if (s === 'play' || s === 'title') { fill = true; for (const c of list) c.on = false; } });

  // Something within `gap` ahead in this lane: target speed brings the car to a stop `keep` short of it.
  function yieldTo(c, fx, fz, ox, oz, gap, keep, tgt) {
    const dx = ox - c.x, dz = oz - c.z, al = dx * fx + dz * fz;
    return al > 0 && al < gap && Math.abs(dx * fz - dz * fx) < 1.9 ? Math.min(tgt, Math.max(0, (al - keep) * 0.9)) : tgt;
  }
  // A Stinger body (inflated by the car's half width) on the look-ahead, ahead or crossing: stop short of it.
  // Returns -1 if the car already overlaps a bus.
  function busYield(c, fx, fz, tgt) {
    const TY = near.length && ctx.stingers.TYPES;
    for (let i = 0; i < near.length; i++) {
      const b = near[i], ox = c.x - b.x, oz = c.z - b.z;
      if (ox * ox + oz * oz > 1600) continue;
      const ty = TY[b.R.type], hl = ty.len / 2 + 1.1, hw2 = ty.hw + 1.1, gap = c.half + 8 + c.v * 1.2;
      for (let d = 0; d <= gap; d = d ? d + 2 : c.half) {
        const qx = ox + fx * d, qz = oz + fz * d, lat = qx * -b.dz + qz * b.dx, lon = qx * b.dx + qz * b.dz;
        if (Math.abs(lat) < hw2 && Math.abs(lon) < hl) {
          if (!d) return -1;
          tgt = Math.min(tgt, Math.max(0, (d - c.half - 1) * 0.9));
          break;
        }
      }
    }
    return tgt;
  }
  // Speed for the stop line ahead: halt 0.5 m or so short of it, then wait for mayGo.
  let clock = 0;
  const me = { stop: 0, wait: 0, arr: 0 }, pool = [], there = [];   // reused: a waiting car asks every frame
  const other = (wait, arr, inBox, coming) => { const o = pool[there.length] ??= {}; o.wait = wait; o.arr = arr; o.inBox = inBox; o.coming = coming; there.push(o); };
  function stopLine(c, fx, fz, tgt, dt) {
    const a = c.ap, d = (a.x - c.x - fx * c.half) * a.tx + (a.z - c.z - fz * c.half) * a.tz;
    if (d > 60) return tgt;
    if (c.v < 0.3 && d < 2) {
      if (!c.wait) c.arr = clock;
      c.wait += dt;
      there.length = 0;
      for (const o of list) {
        if (o === c || !o.on) continue;
        const r = Math.hypot(o.x - a.nx, o.z - a.nz), mine = o.ap && o.ap.node === a.node, toward = (a.nx - o.x) * Math.sin(o.yaw) - (a.nz - o.z) * Math.cos(o.yaw);
        if (r > 40) continue;
        other(mine && o.wait > 0 ? o.wait : -1, o.arr, r < 9 && o.v > 0.5 || (mine && o.wait < 0 && toward > -8), !mine && o.v > 2 && toward > 0 && r < 8 + o.v * 3);
      }
      for (const b of near) { const r = Math.hypot(b.x - a.nx, b.z - a.nz), toward = (a.nx - b.x) * b.dx + (a.nz - b.z) * b.dz; other(-1, 0, r < 12 && b.v > 0.5, toward > 0 && r < 30 && b.v > 2); }
      me.stop = a.stop; me.wait = c.wait; me.arr = c.arr;
      if (mayGo(me, there)) { c.wait = -1; return tgt; }
    }
    return Math.min(tgt, Math.sqrt(6 * Math.max(0, d - 0.8)));
  }
  function update(dt, px, pz, live) {
    if (!NE) return;
    clock += dt;
    if (live && dt > 0) {
      const q0 = ctx.quality || {}, scale = (q0.detail >= 0.9 ? 1 : q0.detail >= 0.6 ? 0.75 : 0.5) * (ctx.isTouch ? 0.75 : 1);
      const want = Math.round(18 * scale * busyT(((ctx.clock.hour % 24) + 24) % 24));
      let nc = 0;
      for (let i = 0; i < list.length; i++) { const c = list[i]; if (c.on) { if ((c.x - px) ** 2 + (c.z - pz) ** 2 > T_GONE * T_GONE) c.on = false; else nc++; } }
      busesNear(px, pz);
      spawnT -= dt;
      if (fill || spawnT <= 0) {   // one car try per tick; after a jump, fill up at once
        spawnT = 0.25;
        for (const c of list) {
          if (c.on || nc >= want) continue;
          if (spawn(c, px, pz, fill)) nc++;
          if (!fill) break;
        }
        fill = false;
      }
      const wk = ctx.wreck, wOn = wk && !wk.occupied, play = ctx.state === 'play', SG = ctx.signals;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (!c.on) continue;
        const L = EL[c.e], fx = Math.sin(c.yaw), fz = -Math.cos(c.yaw), rem = L - c.t;
        let tgt = vm[c.e], beside = false;
        if (rem < 18 && c.turn < 0.9) tgt = Math.min(tgt, 3.5 + Math.max(0, c.turn) * 5 + rem * 0.5);   // slow into a turn
        // yield: the player (any mode), the parked Wreck, the vehicle ahead in this direction
        if (play) tgt = yieldTo(c, fx, fz, A.pos.x, A.pos.z, c.half + 9, c.half + 2.5, tgt);
        if (wOn) tgt = yieldTo(c, fx, fz, wk.pos.x, wk.pos.z, c.half + 9, c.half + 3, tgt);
        for (let oi = 0; oi < list.length; oi++) {
          const o = list[oi];
          if (o === c || !o.on) continue;
          const al = (o.x - c.x) * fx + (o.z - c.z) * fz;
          if (Math.abs(al) < 7 && (o.x - c.x) ** 2 + (o.z - c.z) ** 2 < 64) beside = true;   // no lane change now
          // yieldTo's own range test first: most pairs make no call
          if (al > 0 && al < c.half + o.half + 4 + c.v * 1.2 && Math.sin(o.yaw) * fx - Math.cos(o.yaw) * fz > 0.5) tgt = yieldTo(c, fx, fz, o.x, o.z, c.half + o.half + 4 + c.v * 1.2, c.half + o.half + 1.8, tgt);
        }
        tgt = busYield(c, fx, fz, tgt);
        if (tgt < 0) { c.on = false; continue; }   // a Stinger ran into it (buses keep the wall-clock timetable)
        // signals: brake at 3 m/s2 aiming 0.8 m short of the stop bar; the 9 m/s2 brake limit lets cars run on to about
        // 0.5 m short. stopAhead lets through a car that is in the junction or can no longer stop.
        if (SG) { const d = SG.stopAhead(c.x + fx * c.half, c.z + fz * c.half, c.yaw, c.v, c.y); if (d < 90) tgt = Math.min(tgt, Math.sqrt(6 * Math.max(0, d - 0.8))); }
        if (c.ap && c.wait >= 0) tgt = stopLine(c, fx, fz, tgt, dt);
        c.v += clamp(tgt - c.v, -9 * dt, 2.5 * dt);
        c.t += c.v * dt;
        for (let g = 0; g < 3 && c.t >= EL[c.e]; g++) {
          const p = c.path.shift();
          if (!p) { c.on = false; break; }
          c.t -= EL[c.e]; c.e = p[0]; c.dir = p[1];
          if (p[3] !== 't') { c.k = p[3] === 'r' ? 0 : lanesFor(c.e, c.dir)[0] - 1; c.off = laneOff(c); }   // round the corner into the near lane
          if (!c.path.length) plan(c);
          c.turn = turnOf(c);
        }
        if (!c.on) continue;
        // ease across to the lane wanted, inside the kerbs
        const off = laneOff(c), room = Math.max(0.5, hw[c.e] - 1);
        if (!beside || Math.abs(off - c.off) < 0.6) c.off += clamp(off - c.off, -0.25 * c.v * dt, 0.25 * c.v * dt);
        c.off = clamp(c.off, -room, room);
        // follow the lane point: the lag rounds the corners at junctions and eases lane changes
        target(c, tp);
        const k = 1 - Math.exp(-5 * dt), ox = c.x, oz = c.z;
        c.x += (tp.x - c.x) * k; c.z += (tp.z - c.z) * k;
        const mx = c.x - ox, mz = c.z - oz;
        if (mx * mx + mz * mz > 1e-6) c.yaw += wrap(Math.atan2(mx, -mz) - c.yaw) * Math.min(1, dt * 10);
        const y0 = c.y + 0.3, hf = c.half * 0.65, sx = Math.sin(c.yaw) * hf, sz = -Math.cos(c.yaw) * hf;
        const g = col.groundAt(c.x, c.z, y0, 0.6), gF = col.groundAt(c.x + sx, c.z + sz, y0, 0.6), gB = col.groundAt(c.x - sx, c.z - sz, y0, 0.6);
        c.y = g; c.pitch = Math.atan2(gF - gB, 2 * hf);
      }
    }
    let ic = 0, x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c.on) continue;
      if (c.x < x0) x0 = c.x; if (c.x > x1) x1 = c.x; if (c.y < y0) y0 = c.y; if (c.y > y1) y1 = c.y; if (c.z < z0) z0 = c.z; if (c.z > z1) z1 = c.z;
      eul.set(c.pitch, -c.yaw, 0); q.setFromEuler(eul);
      pv.set(c.x, c.y + (c.y === ctx.heightAt(c.x, c.z) ? 0.05 : 0), c.z);   // on the road ribbon, not in it
      m4.compose(pv, q, one);
      cars.setMatrixAt(ic, m4); const v = CAR_LIN[c.col]; cars.setColorAt(ic++, cl.setRGB(v.x, v.y, v.z));
    }
    cars.count = ic; if (warm && !--warm) cars.frustumCulled = true;
    cars.visible = ic > 0 || warm > 0;   // no empty instanced draw (main + shadow) once warm
    if (ic) { bs.center.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.05, (z0 + z1) / 2); bs.radius = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2 + (z1 - z0) ** 2) / 2 + CAR_R; }
    cars.instanceMatrix.needsUpdate = true;
    if (cars.instanceColor) cars.instanceColor.needsUpdate = true;
  }
  return {
    update, list,
    set inView(f) { npcsInView = f; },
    stats: () => ({ cars: list.filter((c) => c.on).length, edges: NE }),
  };
}
