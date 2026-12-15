// The Domestic Terminal, the train to the gates and Concourse A: part of the station room (marta.js starts this file while the
// stop on show is the Airport, and frees it when you ride away). Room frame = world frame, y above the room's 3050, as there.
// Nothing here is in the boot.
//
// - East of the station's street hall, through the gates in its east wall: the atrium (outside security), the checkpoint, the
//   escalators down to the Domestic platform at y 14.2. Walking through is walking in the same room: no fade, no events.
// - The airport arrives when you step into the passage (src/airport/area.js arrive() with the campus mask 1, as from the curb).
//   Until it stands (and this file has loaded and built) marta.js keeps a bar across the passage: `open` says it may go.
// - The train (src/airport/apm.js, a function of the clock) works as the city's: the car you ride stands still at its dock, the
//   stops slide past, the tunnel scrolls (marta.js makeTunnel), and half way you are moved unseen to the same place at the next
//   stop's dock ('marta:shift', so other pages snap you there). Board by walking in, get off by walking out or with Q.
// - Concourse A at gate level (ground + 6.4 m) with glass on both sides. While you stand in it the airport's root is lifted to the
//   room's height and the camera draws its layer, so the live ramp shows through the glass; the room's light follows the sun then.
// Debug: rb.atl() { ms, tris, clock (set it to pin the train clock), here, ride, lifted }.
import * as THREE from 'three';
import { createKit } from './kit.js';
import { makeParts } from '../marta/parts.js';
import { LAYER } from '../landmarks/interiors.js';
import { STOPS, FRAME, TRAINS, where, next, out, into, run, H, EDGE, HALF, PLATFORM, Y, DOORS_Z, DOOR_W, VMAX, CLOSE } from '../airport/apm.js';

const AIR_LAYER = 6, LIFT = 3050;
const XW = -4513.9, XE = -4270, ZN = 14763, ZS = 14841, YT = 26.2, HT = 16;   // the atrium: the station's outer wall to the east wall; floor and height
const PZ0 = 14822.6, PZ1 = 14828.6, PH = 6.2;                                    // the passage from the station's hall (stations/airport.js PASSAGE)
const CHECK = -4340, LANES = [14787, 3.8, 6];                                     // the checkpoint's line, its lanes: first z, width, how many
const YA = 29.9, SW = -3885.3, SE = -3860.3, SN = 14469, SS = 15170, HW = -3919, HE = -3825, HN = 14782, HS = 14805;   // Concourse A
const FLIGHT = { domestic: [-4284, YT], a: [-3848, YA] };                         // escalators: foot on the island (x), top floor
const SOFF = Y + 4.5, BAND = 4.5, OUTER = H + 1.55;                              // platform ceiling, half the island, the track walls
const STONE = '#BDB7AA', WALL = '#D9D4C8', DARK = '#2A2D31', STEEL = '#9A9D9C', GLASS = '#B9D3D8';
const LETTER = { t: 'Tango', a: 'Alpha', b: 'Bravo', c: 'Charlie', e: 'Echo', f: 'Foxtrot' };
const SAY = (k) => (k === 'domestic' ? 'Domestic Terminal, Baggage Claim' : `${k.toUpperCase()} gates${LETTER[k] ? ` (${k.toUpperCase()} as in ${LETTER[k]})` : ''}${k === 'f' ? ', International Terminal' : ''}`);
const PLACE = (k) => (k === 'domestic' ? 'Domestic Terminal' : `Concourse ${k.toUpperCase()}`);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// What stays for the page's life: colliders (collide.remove leaves its arrays behind), the docks' shapes.
const docks = new Map(), made = new Set();

export function start(ctx, { root, meta, R, Y0, makeTunnel, makeSound }) {
  const A = ctx.avatar, cam = ctx.camera, U = ctx.U;
  const group = new THREE.Group(), stats = { ms: 0, tris: 0, clock: null, here: false, ride: null, lifted: false };
  group.name = 'atl';
  root.add(group);
  let main = null, conc = null, dead = false, cur = null, dock = null, shown = null, here = false, zone = '', lifted = null, keep = null;
  const L = {}, P = {}, C = {}, off = { x: 0, z: 0 };
  const W = TRAINS.map((id) => where(id, 0));
  const tunnel = makeTunnel(ctx), T = tunnel.material.uniforms, sound = makeSound(ctx, VMAX);
  tunnel.layers.set(LAYER); root.add(tunnel);
  const timed = (fn) => { const t0 = performance.now(); const r = fn(); stats.ms += performance.now() - t0; return r; };
  const tick = () => new Promise((r) => requestAnimationFrame(r));
  const stub = { look: ctx.look, collide: { addPolygon() {} } };

  // ---------------------------------------------------------------- the car, the doors and lamps, the board
  const car = timed(() => makeCar(ctx, stub)), cars = new THREE.InstancedMesh(car.geometry, car.material, 3);
  cars.frustumCulled = false; cars.count = 0;
  const pmat = ctx.look.litMaterial({ uniforms: { uFlash: { value: 0 } }, fragmentPars: 'uniform float uFlash;',
    fragmentMain: 'albedo = vColor; if (vColor.r > 0.9 && vColor.g < 0.02) { emissive = vec3(1.0, 0.06, 0.04) * uFlash * 1.6; albedo = vec3(0.12, 0.02, 0.02); }' });
  const panels = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), pmat, 160);
  panels.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(160 * 3), 3);
  panels.frustumCulled = false; panels.count = 0;
  const board = makeBoard(ctx);
  for (const o of [cars, panels, board.mesh]) o.layers.set(LAYER);
  root.add(cars, panels); group.add(board.mesh);   // the trains and doors are placed in the room; the board slides with its stop

  // ---------------------------------------------------------------- build: the terminal and every stop now, Concourse A once the gates are known
  const built = (async () => {
    const kit = createKit(made.has('main') ? stub : ctx, { key: 'atl', origin: { x: 0, y: Y0, z: 0 }, rot: 0 }), p = makeParts(kit);
    timed(() => atrium(p, kit));
    await tick(); if (dead) return;
    timed(() => { for (const s of STOPS) band(p, kit, s); });
    await tick(); if (dead) return;
    main = timed(() => finishKit(kit, 'main'));
    for (const s of STOPS) docksOf(s.key);
    stats.ms = +stats.ms.toFixed(1);
  })().catch((e) => ctx.report('terminal', e));
  function finishKit(kit, key) {
    const k = kit.finish();
    made.add(key);
    k.group.position.set(0, 0, 0);
    k.group.traverse((o) => o.layers.set(LAYER));
    group.add(k.group);
    stats.tris += k.tris;
    return k;
  }
  function concourse(gates) {
    const kit = createKit(made.has('conc') ? stub : ctx, { key: 'atl:a', origin: { x: 0, y: Y0, z: 0 }, rot: 0 }), p = makeParts(kit);
    timed(() => { hall(p, kit, gates); conc = finishKit(kit, 'conc'); });
    stats.ms = +stats.ms.toFixed(1);
  }

  // ---------------------------------------------------------------- docks: where trains stop, and what stops a walker there
  function docksOf(key) {
    let list = docks.get(key);
    if (list) return list;
    docks.set(key, list = []);
    const F = FRAME[key];
    for (const dir of [1, -1]) {
      const f = { ...out(F, dir * H, 0, 0), yaw: F.yaw }, sides = [-dir];   // an island: the platform is on the inner side of each track
      const put = (x0, z0, x1, z1, top, walkable = false) => {
        const ring = new Float32Array(8), id = 'atl:dock';
        [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([x, z], i) => { out(f, x, 0, z, P); ring[i * 2] = P.x; ring[i * 2 + 1] = P.z; });
        ctx.collide.addPolygon(ring, { top: Y0 + f.y + top, bottom: Y0 + f.y - 1, id, walkable });
        out(f, (x0 + x1) / 2, 0, (z0 + z1) / 2, P);
        return ctx.collide.shapesAt(P.x, P.z).findLast((q) => q.id === id);
      };
      const D = { key, dir, f, sides, w: null, open: false, bar: {}, shell: {} };
      put(-EDGE, -HALF, EDGE, HALF, 0, true);                                   // the car's floor
      for (const s of sides) {
        const a = Math.min(s * EDGE, s * (EDGE + 0.12)), b = Math.max(s * EDGE, s * (EDGE + 0.12));
        let z = -PLATFORM;
        for (const d of DOORS_Z) { put(a, z, b, d - DOOR_W / 2, 2.4); z = d + DOOR_W / 2; }   // the screen doors' wall, a gap at each door
        put(a, z, b, PLATFORM, 2.4);
        D.bar[s] = put(Math.min(s * 1.45, s * 1.57), -HALF, Math.max(s * 1.45, s * 1.57), HALF, 2.4);   // shuts the gaps
      }
      for (const s of [1, -1]) D.shell[s] = put(Math.min(s * 1.3, s * 1.44), -HALF, Math.max(s * 1.3, s * 1.44), HALF, 2.2);   // the car's sides
      D.ends = [-1, 1].map((s) => put(-1.5, Math.min(s * HALF, s * (HALF + 0.3)), 1.5, Math.max(s * HALF, s * (HALF + 0.3)), 2.2))
        .concat([-12.75, 0, 12.75].map((e) => put(-1.5, e - 0.15, 1.5, e + 0.15, 2.2)));   // and the ends between its four cars (makeCar)
      list.push(D);
    }
    return list;
  }

  // ---------------------------------------------------------------- you
  const local = (D, o = L) => into(D.f, A.pos.x, A.pos.y - Y0, A.pos.z, o);
  const put = (D, x, y, z) => { out(D.f, x, y, z, P); A.pos.set(P.x, P.y + Y0, P.z); };
  let boarded = null;   // the stop I got on at
  function board_(D) { cur = D.w; dock = D; boarded = D.key; stats.ride = cur.id; A.cam.dist = 2.4; }
  function alight() { cur = dock = null; stats.ride = null; }
  function shift() {
    const D = docksOf(cur.stop).find((d) => d.dir === cur.dir), from = dock.f;
    local(dock); put(D, L.x, L.y, L.z);
    dock = D;
    ctx.emit('marta:shift', { from, to: D.f });
  }
  const item = { id: 'atl:door', pos: new THREE.Vector3(), r: 2.8, label: '', D: null, s: 1, z: 0,
    when: () => !!item.D, use: () => put(item.D, item.s * (cur ? 2.3 : 0.6), 0, item.z) };
  ctx.interact.add(item);
  function prompt(list) {
    let best = cur ? 7.5 : 4;
    item.D = null;
    if (here) for (const D of list) if (D.open && (!cur || D === dock)) {
      local(D);
      if (Math.abs(L.y) > 1) continue;
      for (const s of D.sides) for (const z of DOORS_Z) {
        const d = (L.x - s * EDGE) ** 2 + (L.z - z) ** 2;
        if (d < best) { best = d; item.D = D; item.s = s; item.z = z; }
      }
    }
    if (!item.D) return;
    out(item.D.f, item.s * EDGE, 0, item.z, P); item.pos.set(P.x, P.y + Y0, P.z);
    const w = item.D.w, label = cur ? `Get off at ${w.stop === 'domestic' ? 'the Domestic Terminal' : w.stop.toUpperCase()}` : `Board the train to ${(w.dir === 1) !== w.end ? 'the gates' : 'the Domestic Terminal'}`;   // a train that ends here turns back
    if (label !== item.label) { item.label = label; ctx.interact.remove(item.id); ctx.interact.add(item); }
  }

  // ---------------------------------------------------------------- the airport: it arrives at the passage; the ramp in the windows
  let loading = null, retry = 0, open = false;
  function airport() {
    if (ctx.area?.key === 'airport') return true;
    if (!loading && performance.now() > retry) loading = import('../airport/area.js').then((m) => m.load(ctx).then(() => m)).catch((e) => { if (!e.abort) ctx.report('airport', e); loading = null; retry = performance.now() + 5000; return null; });
    if (!loading) return false;
    if (inPassage() && !ctx.area) loading.then((m) => { if (m && !ctx.area && !dead && inPassage()) try { m.arrive(ctx, 1); } catch { /* not ready yet */ } });   // 1: main.js draws the campus on layer 0 only
    return false;
  }
  const inPassage = () => A.pos.x > XW - 6 && A.pos.x < XW + 30 && A.pos.z > PZ0 - 2 && A.pos.z < PZ1 + 2 && Math.abs(A.pos.y - Y0 - YT) < 2;
  const inConcourse = () => !cur && A.pos.y > Y0 + YA - 1 && A.pos.x > HW - 1 && A.pos.x < HE + 1 && A.pos.z > SN - 1 && A.pos.z < SS + 1;
  const OFF = ['airport:trees', 'airport:boxes'];
  let hid = [], cast = null;
  const sun = { dir: [0, 1, 0], tint: [1, 1, 1], shade: [1, 1, 1], bounce: [0, 0, 0] };
  function lift(on, leaving = false) {   // leaving: the room is being left, and the camera's layers are interiors.js's to set
    const r = ctx.area?.root || null;
    if (on && r) {
      if (lifted !== r) {
        lifted = r; r.position.y = LIFT; r.updateMatrixWorld(true); keep = R.lightRot;
        hid = r.children.filter((o) => OFF.includes(o.name) && o.visible);   // the scenery off the field: not seen past the ramp, 0.1 M triangles
        for (const o of hid) o.visible = false;
        cast = r.getObjectByName('airport:buildings');   // shadows are off in rooms: the lifted buildings would only fill the shadow pass
        if (cast) ctx.uncastShadow(cast);
      }
      cam.layers.enable(AIR_LAYER);
      U.uSunDir.value.toArray(sun.dir); U.uShadeMul.value.toArray(sun.shade); U.uBounce.value.toArray(sun.bounce);   // (outdoor values here, out of the render hooks)
      const t = U.uSunTint.value;
      sun.tint[0] = Math.max(t.x, 0.47); sun.tint[1] = Math.max(t.y, 0.44); sun.tint[2] = Math.max(t.z, 0.4);   // ponytail: one rig for the room and the ramp, floored so the room is not black at night
      meta.light = sun; R.lightRot = 0;
    } else if (lifted) {
      lifted.position.y = 0; lifted.updateMatrixWorld(true);
      for (const o of hid) o.visible = true;
      if (cast && ctx.area?.root === lifted) ctx.castShadow(cast);   // (area.js casts it; a freed airport is not cast again)
      hid = []; cast = null; lifted = null;
      if (ctx.inside && !leaving) cam.layers.disable(AIR_LAYER);
      delete meta.light; R.lightRot = keep ?? -Math.PI;
    }
    stats.lifted = !!lifted;
  }

  // ---------------------------------------------------------------- per frame
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  let n = 0, quiet = true, lastHud = '';
  // The kit of the atrium and every stop is one mesh as long as the line: in Concourse A it is drawn only while A's shaft is in view.
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), pit = new THREE.Box3();
  { const h = holeOf('a'); pit.min.set(h[0], Y0 + Y, h[1]); pit.max.set(h[2], Y0 + YA + 1.2, h[3]); }
  const seesPit = () => fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsBox(pit);
  function panel(x, y, z, sx, sy, sz, c) {
    if (n >= panels.instanceMatrix.count) return;
    panels.setMatrixAt(n, mtx.compose(v.set(x, y, z), q, s3.set(sx, sy, sz)));
    panels.setColorAt(n, col.set(c)); n++;
  }
  function nearest() {   // the stop whose platform you are by (x only: they all lie along the line)
    let best = 1e9, k = null;
    for (const s of STOPS) { const d = Math.abs(A.pos.x - s.x); if (d < best && d < PLATFORM + 40) { best = d; k = s.key; } }
    return A.pos.y < Y0 + Y + 6 ? k : A.pos.x > -4000 ? 'a' : 'domestic';
  }
  function update(dt) {
    if (!main || dead) { here = stats.here = false; return; }
    const t = stats.clock ?? Date.now() / 1000;
    for (let i = 0; i < W.length; i++) where(TRAINS[i], t, W[i]);
    const ok = open = airport();
    if (ok && !conc && ctx.area.gates) concourse(ctx.area.gates);
    here = stats.here = !!cur || A.pos.x > XW + 0.2;
    if (cur && (cur.stop !== dock.key || cur.dir !== dock.dir)) shift();
    shown = cur ? dock.key : here ? nearest() : null;
    const list = shown ? docksOf(shown) : [];
    for (const D of list) {
      D.w = null;
      for (const w of W) if (w.kind === 'dwell' && w.stop === shown && w.dir === D.dir) D.w = w;
      D.open = !!D.w && D.w.open && !!FLIGHT[D.key];   // T and B to F have no way up yet: there the doors stay shut
      local(D);
      const x = Math.abs(L.x), near = Math.abs(L.z) < HALF && L.y > -1.5 && L.y < 2;
      if (D.open) {
        if (D === dock) { if (!near || x >= 1.4) { alight(); A.cam.dist = meta.camDist; } } else if (!cur && near && x < 1.4) board_(D);
      } else if (D === dock) { if (x > 1.2) put(D, Math.sign(L.x) * 1.2, L.y, L.z); }
      else if (!cur && x < 1.45 && Math.abs(L.z) < PLATFORM && L.y > -1.5 && L.y < 1.2) put(D, D.sides[0] * 2.3, Math.max(L.y, 0), L.z);   // on the track somehow
      const on = !!D.w || D === dock;
      for (const s of [1, -1]) D.shell[s].alive = on && !(D.open && D.sides.includes(s));
      for (const e of D.ends) e.alive = on;
      for (const s of D.sides) D.bar[s].alive = !D.open;
    }
    for (const [key, l] of docks) if (key !== shown) for (const D of l) { D.w = null; for (const s of [1, -1]) D.shell[s].alive = false; for (const e of D.ends) e.alive = false; for (const s of D.sides) D.bar[s].alive = true; }

    // the stops slide past the car I stand in
    off.x = off.z = 0;
    if (cur) { const f = FRAME[cur.stop]; out(f, 0, 0, -cur.z, P); off.x = P.x - f.x; off.z = P.z - f.z; }
    group.position.set(off.x, 0, off.z);
    group.visible = here || A.pos.x > XW - 12;
    if (conc) conc.group.visible = cur ? cur.stop === 'a' : A.pos.x > -4000;
    main.group.visible = !lifted || (Math.abs(A.pos.z - FRAME.a.z) < 40 && seesPit());   // from the concourse only A's stop, down its shaft, can be seen
    // trains: mine at its dock (it stands still), the others at the stop on show
    n = 0;
    let k = 0, flash = 0;
    const draw = (w, x, y, z) => {
      if (k >= 3) return;
      cars.setMatrixAt(k++, mtx.compose(v.set(x, y, z), q.setFromAxisAngle(up, -FRAME[w.stop].yaw), s3.set(1, 1, 1)));
      q.identity();
      for (const s of [1, -1]) for (const dz of DOORS_Z) {
        const d = s === -w.dir && FLIGHT[w.stop] ? w.door : 0;
        for (const e of [-1, 1]) panel(x - dz - (0.4 + d * 0.75) * e, y + 0.02, z + s * 1.4, 0.8, 1.95, 0.05, '#D3D8D8');
      }
      if (w.kind === 'dwell' && w.left < CLOSE + 1.6) flash = Math.max(flash, (Math.floor(t * 3) % 2));
    };
    if (cur) draw(cur, dock.f.x, dock.f.y, dock.f.z);
    if (shown) for (const w of W) {
      if (w === cur || w.stop !== shown || Math.abs(w.z) > PLATFORM + HALF) continue;
      out(FRAME[shown], w.dir * H, 0, w.z, P);
      draw(w, P.x + off.x, P.y, P.z + off.z);
    }
    cars.count = k; cars.instanceMatrix.needsUpdate = true;
    if (shown) {                                   // the screen doors and lamps of the stop on show, and the tunnel mouths but my own
      const F = FRAME[shown];
      for (const D of list) {
        const d = D.w && FLIGHT[shown] ? D.w.door : 0, ez = F.z + D.dir * (H - EDGE);
        for (const dz of DOORS_Z) {
          for (const e of [-1, 1]) panel(F.x - dz - (0.4 + d * 0.78) * e + off.x, Y, ez + off.z, 0.8, 2.12, 0.04, '#A9C9CC');
          panel(F.x - dz + off.x, Y + 2.3, ez - D.dir * 0.13 + off.z, 0.5, 0.1, 0.03, '#FF0000');
        }
        for (const e of [-1, 1]) if (!(cur && D === dock)) panel(F.x + e * (PLATFORM + 1.05) + off.x, Y - 0.9, F.z + D.dir * H + off.z, 0.1, 4.5, 3.1, '#07080A');
      }
    }
    panels.count = n; panels.instanceMatrix.needsUpdate = true; if (panels.instanceColor) panels.instanceColor.needsUpdate = true;
    pmat.uniforms.uFlash.value = flash;

    tunnel.visible = !!cur;
    if (cur) {
      tunnel.position.set(dock.f.x, dock.f.y, dock.f.z); tunnel.rotation.y = -dock.f.yaw;
      T.uZ.value = cur.z;
      T.uPitch.value = cur.kind === 'run' ? cur.L / Math.round(cur.L / 12) : 12;
      T.uLeg.value = cur.kind === 'run' && cur.stop === cur.next ? -cur.dir * cur.L : 0;
      T.uHole.value = PLATFORM;
      T.uDay.value.set(1e4, 1e4);
    }
    prompt(list);
    lift(inConcourse());
    board.update(t);
    // where you are, and the panel
    const z = cur ? 'Train to the gates' : !here ? '' : A.pos.x > -4000 || shown === 'a' ? 'Concourse A' : A.pos.y < Y0 + Y + 6 && shown && shown !== 'domestic' ? PLACE(shown) : 'Domestic Terminal';   // (shown is null off every platform)
    if (z !== zone && ctx.inside) { zone = z; ctx.inside.name = z || 'Airport Station'; }
    if (here && ctx.area) ctx.mapPos = A.pos;   // (ui.js: the place panel names a MARTA room's places 'MARTA' unless the maps follow a pose; they follow me)
    else if (ctx.mapPos === A.pos) ctx.mapPos = null;
    if (here) { quiet = false; sound.update(cur, W, shown); hud(cur, shown, t); }
    else if (!quiet) { quiet = true; sound.update(null, W, null); ctx.ui.panel('atl', null); lastHud = ''; }
  }
  function hud(w, key, t) {
    const now = `${Math.floor(t * 2)}${key}${w?.id}${innerWidth < 600}`;
    if (now === lastHud) return;
    lastHud = now;
    let html = '';
    const o = {};
    if (w) {
      const first = w.kind === 'run' && run(w.L) - w.left < 6, soon = w.kind === 'run' && w.stop === w.next && w.left < 10;
      let line = '', say = '';
      if (w.kind === 'dwell') {
        line = `At <b>${PLACE(w.stop)}</b> · leaves in ${mmss(w.left)}`;
        const shut = !FLIGHT[w.stop];   // no way up there yet: its doors stay shut
        say = w.left < CLOSE + 1.6 && !shut ? 'Doors closing. Please stand clear of the doors.' : w.end ? 'This train turns back here. Stay aboard to ride back.'
          : shut ? 'This stop is closed for now. Please stay aboard.' : w.left > 22 && w.stop === boarded ? 'Welcome aboard. Hold on: the train leaves shortly.' : '';
      } else if (w.kind === 'run') {
        line = `Next stop: <b>${SAY(w.next)}</b>`;
        if (first) say = 'Please hold on and move to the middle of the car.';
        if (soon) say = `Now arriving: ${SAY(w.next)}.`;
      } else { line = 'This train turns back.'; say = 'Stay aboard: it returns to the platform shortly.'; }
      html = innerWidth < 600 ? line + (say ? `<div style="opacity:.85">${say}</div>` : '') : `<div class="rb-k">Train to the gates</div>${line}${say ? `<div style="opacity:.85;margin-top:4px">${say}</div>` : ''}`;
    } else if (key === 'domestic' || key === 'a') {
      const row = (dir, to) => { next(key, dir, t, o); return `<div style="display:flex;justify-content:space-between;gap:12px"><span>${to}</span><b>${o.in === 0 ? 'Boarding' : mmss(o.in)}</b></div>`; };
      html = `<div class="rb-k">${PLACE(key)}</div>` + (key === 'domestic' ? row(1, 'Trains to All Gates') : row(1, 'To Concourses B to F') + row(-1, 'To the Domestic Terminal, Baggage Claim'));
    } else if (key) html = `<div class="rb-k">${PLACE(key)}</div>${key === 't' ? 'Concourse T: use the North and South checkpoints.' : 'This stop is closed for now. Ride on.'}`;
    ctx.ui.panel('atl', html || null);
  }

  // ---------------------------------------------------------------- other players: those in my car, or on a platform while I am not riding
  function sees(o) {
    if (!main) return null;
    const p = o.position;
    if (p.x < XW) return null;                       // in the station: its rules
    const key = cur ? dock.key : (() => { let b = 1e9, k = null; for (const s of STOPS) { const d = Math.abs(p.x - s.x); if (d < b) { b = d; k = s.key; } } return k; })();
    for (const D of docksOf(key)) {
      into(D.f, p.x, p.y - Y0, p.z, C);
      if (Math.abs(C.x) < 1.45 && Math.abs(C.z) < HALF && C.y > -1 && C.y < 2.5) return cur ? D === dock : !!D.w;
    }
    return !cur;
  }

  function ceilingAt(x, z, feet) {
    if (!main) return null;
    if (cur) { into(dock.f, x, 0, z, C); return Math.abs(C.x) < 1.45 && Math.abs(C.z) < HALF ? dock.f.y + 2.15 : Infinity; }
    if (x < XW) return null;
    const c = Math.min(main.ceilingAt(x, z, feet), conc ? conc.ceilingAt(x, z, feet) : Infinity);
    return c === Infinity ? null : c;
  }

  function stop() {
    lift(false, true);
    if (cur) alight();
    here = stats.here = open = false; zone = '';
    if (ctx.mapPos === A.pos) ctx.mapPos = null;
    sound.stop(); ctx.ui.panel('atl', null); lastHud = ''; quiet = true;
    item.D = null;
  }
  function free() {
    stop();
    dead = true;
    ctx.interact.remove(item.id);
    root.remove(group, tunnel, cars, panels);   // (left in the room they were drawn, and so uploaded, again)
    tunnel.geometry.dispose(); tunnel.material.dispose();
    car.geometry.dispose(); car.material.dispose(); panels.geometry.dispose(); pmat.dispose(); panels.dispose(); cars.dispose();
    board.dispose();
    for (const k of [main, conc]) k?.group.traverse((o) => {
      const tex = o.material?.uniforms?.uAtlas?.value;
      if (tex) { tex.dispose(); tex.image.width = tex.image.height = 0; }
      if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); }
    });
    if (window.rb?.atl && window.rb.atl.api === api) delete window.rb.atl;
  }
  const api = { update, ceilingAt, sees, stop, free, built, get here() { return here; }, get open() { return open; }, get far() { return here && A.pos.x > XW + 50; } };
  if (window.rb) { window.rb.atl = () => stats; window.rb.atl.api = api; }
  return api;

  // ================================================================ the building
  function atrium(p, kit) {
    // the hall: 78 m wide, three storeys, a skylight band; the passage from the station in its west wall
    kit.room({ x0: XW, z0: ZN, x1: XE, z1: ZS, y: YT, h: HT, wall: WALL, ceil: '#E4E0D6', ceilKind: 'plain', noFloor: true,
      open: [{ side: 'left', at: (PZ0 + PZ1) / 2 - ZN, w: PZ1 - PZ0, h: PH }] });
    const hole = holeOf('domestic');
    p.deck(XW, ZN, XE, ZS, YT, { t: 0.5, color: STONE, kind: 'stone', under: '#9C978C', holes: [hole] });
    p.guard(...hole, YT, 'x0', { color: '#6A6E72' });
    for (let x = XW + 30; x < XE - 20; x += 40) p.quad([x, YT + HT - 0.05, 14793], [x + 26, YT + HT - 0.05, 14793], [x + 26, YT + HT - 0.05, 14811], [x, YT + HT - 0.05, 14811], 'down', '#3A3F44', 'window', [1, 1, 1, 1], [0, 0, 8, 0, 8, 4, 0, 4]);
    for (let x = XW + 20; x < XE - 10; x += 20) p.flat(x - 0.4, ZN + 10, x + 0.4, ZS - 10, YT + HT - 0.06, false, '#FFF4DE', 'light');
    // balconies of the two upper storeys along both long walls, and columns under them
    for (const [z0, z1, s] of [[ZN, ZN + 7, 1], [ZS - 7, ZS, -1]]) for (const y of [YT + 5.4, YT + 10.8]) {
      kit.slab(XW + 0.1, z0, XE - 0.1, z1, { y, t: 0.6, color: '#CFC8BA', under: '#C4BDB0' });
      const ze = s > 0 ? z1 : z0;
      kit.glass(XW, ze, XE, ze, { y, h: 1.1, tint: GLASS, solid: false });
      kit.box((XW + XE) / 2, y + 1.05, ze, XE - XW, 0.08, 0.1, STEEL, { shade: false });
    }
    for (let x = XW + 18; x < XE - 5; x += 24) for (const z of [ZN + 7, ZS - 7]) kit.column(x, z, { y: YT, h: 10.8, r: 0.45, sides: 8, color: '#D2CCBF' });
    // shops along the north wall, baggage claim to both sides, the info desk, ground transport by the passage
    for (const [x, name] of [[XW + 40, 'Food Court'], [XW + 70, 'Coffee'], [XW + 100, 'Newsstand'], [XW + 130, 'Food Court']]) {
      kit.box(x, YT, ZN + 7.4, 16, 3.6, 0.3, '#3E4247', { shade: false });
      kit.box(x, YT + 0.1, ZN + 7.55, 15, 2.6, 0.05, '#E9D8B4', { shade: false, kind: 'light' });
      p.sign(name, x, YT + 3.2, ZN + 7.6, Math.PI, 4, 0.5, { bg: '#2E3135' });
    }
    p.hang('Baggage Claim North', XW + 60, YT + 4, ZN + 12, Math.PI, 3.6, 0.5, YT + 5.4, [], { bg: '#F2C230', fg: '#14161A' });
    p.hang('Baggage Claim South', XW + 60, YT + 4, ZS - 12, 0, 3.6, 0.5, YT + 5.4, [], { bg: '#F2C230', fg: '#14161A' });
    p.sign('Ground Transportation', XW + 0.1, YT + 7, (PZ0 + PZ1) / 2 - 12, Math.PI / 2, 4.4, 0.55, { bg: '#2E3135' });
    p.sign('Trains to the City', XW + 0.1, YT + PH + 0.6, (PZ0 + PZ1) / 2, Math.PI / 2, 3.6, 0.55, { bg: '#2B6CA3' });
    kit.box(XW + 75, YT, 14802, 8, 1.1, 2.4, '#5B6066', { solid: true, walk: false });
    kit.box(XW + 75, YT + 1.1, 14802, 8.3, 0.06, 2.7, '#D9D4C8', { shade: false });
    p.hang('Information', XW + 75, YT + 3.6, 14802, Math.PI / 2, 2.4, 0.45, YT + HT);
    for (const x of [XW + 30, XW + 90, XW + 150]) p.hang('Trains to All Gates  →', x, YT + 4.2, 14802, Math.PI / 2, 3.6, 0.5, YT + HT, [], { bg: '#1F5E96' });
    // the checkpoint: a wall across the hall but for the lanes; in each lane a belt and an arch, then the way out beside them
    const [z0, w, nl] = LANES, z1 = z0 + w * nl, ze = z1 + w;
    kit.wall(CHECK, ZN, CHECK, z0, { y: YT, h: 4.5, t: 0.4, color: '#C9C3B6' });
    kit.wall(CHECK, ze, CHECK, ZS, { y: YT, h: 4.5, t: 0.4, color: '#C9C3B6' });
    for (let i = 0; i <= nl + 1; i++) kit.box(CHECK - 4, YT, z0 + i * w, 22, 0.9, 0.5, '#5A5F66', { solid: true, walk: false });
    for (let i = 0; i < nl; i++) {
      const zc = z0 + (i + 0.5) * w;
      kit.box(CHECK - 9, YT + 0.9, zc - 1.1, 6, 0.12, 0.8, '#2B2D30', { shade: false });   // the belt
      kit.box(CHECK - 6, YT, zc - 1.1, 1.6, 1.8, 1.1, '#8A8F95', { solid: true, walk: false });   // the scanner
      for (const e of [-0.8, 0.8]) kit.box(CHECK + 2, YT, zc + 0.6 + e, 0.25, 2.2, 0.3, '#B9BDC2', { solid: true, walk: false });   // the arch: 1.3 m clear
      kit.box(CHECK + 2, YT + 2.2, zc + 0.6, 0.3, 0.25, 1.9, '#B9BDC2');
    }
    p.hang('Security Checkpoint', CHECK - 12, YT + 5, (z0 + z1) / 2, Math.PI / 2, 4.4, 0.55, YT + HT, [], { bg: '#1F5E96' });
    p.hang('Exit  ·  No Entry', CHECK + 4, YT + 3.2, z1 + w / 2, Math.PI / 2, 2.4, 0.45, YT + HT);
    p.hang('Trains to All Gates', hole[0] - 4, YT + 4.2, FRAME.domestic.z, Math.PI / 2, 3.2, 0.5, YT + HT, [], { bg: '#1F5E96' });
    flights(p, kit, 'domestic');
  }

  // A stop: the island, the screen doors along both edges, the tracks behind them, a ceiling; escalators where they are open.
  function band(p, kit, F) {
    const { x, z, key } = F, x0 = x - PLATFORM, x1 = x + PLATFORM, full = !!FLIGHT[key];
    const hole = full ? holeOf(key) : null;
    p.flat(x0, z - BAND, x1, z + BAND, Y, true, '#B5AFA3', 'stone'); kit.collider.floor(x0, z - BAND, x1, z + BAND, Y, 1);
    for (const s of [-1, 1]) {
      const e = z + s * BAND, a = Math.min(e, e - s * 0.6), b = Math.max(e, e - s * 0.6);
      p.flat(x0, a, x1, b, Y + 0.005, true, '#E4BE2C', 'domes');
      // the track: its bed, the guide beam, the wall behind it with the stop's name
      const t0 = Math.min(e, z + s * OUTER), t1 = Math.max(e, z + s * OUTER);
      p.flat(x0 - 1, t0, x1 + 1, t1, Y - 0.9, true, '#5C5852', 'stone'); kit.collider.floor(x0, t0, x1, t1, Y - 0.9, 1);
      kit.box(x, Y - 0.9, z + s * H, 2 * PLATFORM + 2, 0.35, 0.4, '#8A857C', { shade: false });
      if (s < 0) p.wall(x0 - 1, z - OUTER, x1 + 1, z - OUTER, Y - 0.9, SOFF, '#A7A196', 'boards', { solid: false });
      else p.wall(x1 + 1, z + OUTER, x0 - 1, z + OUTER, Y - 0.9, SOFF, '#A7A196', 'boards', { solid: false });
      for (const u of [-18, 0, 18]) p.sign(PLACE(key), x + u, Y + 2.6, z + s * (OUTER - 0.03), s < 0 ? Math.PI : 0, 3.2, 0.5, { bg: '#1F5E96' });
      // the screen doors: glass between the doors, posts, a header with a lamp over each door (the lamps are the panels')
      let u = x0;
      for (const d of [...DOORS_Z].map((q) => x - q).sort((m, k) => m - k)) {
        kit.glass(u, e, d - DOOR_W / 2 - 0.08, e, { y: Y, h: 2.15, tint: GLASS, solid: false });
        for (const g of [-1, 1]) kit.box(d + g * (DOOR_W / 2 + 0.04), Y, e, 0.08, 2.2, 0.14, STEEL, { shade: false });
        u = d + DOOR_W / 2 + 0.08;
      }
      kit.glass(u, e, x1, e, { y: Y, h: 2.15, tint: GLASS, solid: false });
      kit.box(x, Y + 2.15, e, 2 * PLATFORM, 0.45, 0.2, '#5A5E63', { shade: false, bottom: true });
    }
    p.soffit(x0 - 1, z - OUTER, x1 + 1, z + OUTER, SOFF, '#D6D2C8', undefined, hole ? [hole] : []);
    for (const s of [-2.2, 2.2]) p.flat(x0, z + s - 0.12, x1, z + s + 0.12, SOFF - 0.02, false, '#FFF4DE', 'light');
    // the ends: a wall across the island, the tunnel mouths beside it
    p.wall(x0, z + BAND, x0, z - BAND, Y, SOFF, WALL); p.wall(x1, z - BAND, x1, z + BAND, Y, SOFF, WALL);
    for (const s of [-1, 1]) { p.wall(x0 - 1, z + s * OUTER, x0 - 1, z + s * BAND, Y + 3.6, SOFF, WALL, undefined, { solid: false }); p.wall(x1 + 1, z + s * BAND, x1 + 1, z + s * OUTER, Y + 3.6, SOFF, WALL, undefined, { solid: false }); }
    if (!full) {   // a stop with no way up yet: a wall down the island with its words
      kit.box(x, Y, z, 24, 3.4, 0.4, '#C9C3B6', { solid: true, walk: false });
      for (const s of [-1, 1]) p.sign(key === 't' ? 'Concourse T: use the North and South checkpoints' : `${PLACE(key)}  ·  closed for now`, x, Y + 2.2, z + s * 0.22, s < 0 ? Math.PI : 0, 6, 0.55, { bg: '#2E3135' });
      for (const u of [-20, 20]) p.bench(x + u, z, { w: 3.6, yaw: Math.PI / 2, y: Y });
      return;
    }
    for (const u of [-25, -11]) p.bench(x + u, z, { w: 3.6, yaw: Math.PI / 2, y: Y });
    p.rimWalls(...hole, SOFF, (key === 'a' ? YA : YT) - 0.5, WALL);   // solid: the shaft keeps you on the landing between the flights
    if (key === 'a') flights(p, kit, 'a');
    board.place(kit, key, x - 18, Y + 3.1, z);
  }
  function holeRun(key) { return ((FLIGHT[key][1] - Y) / 2) / Math.tan(Math.PI / 6); }
  function holeOf(key) { const x = FLIGHT[key][0], z = FRAME[key].z; return [x - 2 * holeRun(key) - 3, z - 1.7, x + 1.4, z + 1.7]; }   // from the top of the upper flight
  // Two flights of escalators up the island toward the west, a landing between them.
  function flights(p, kit, key) {
    const [x, top] = FLIGHT[key], z = FRAME[key].z, mid = (Y + top) / 2, len = holeRun(key);
    p.escalator(x, z, Y, mid, -Math.PI / 2, { len, lanes: 2 });
    p.flat(x - len - 3, z - 1.65, x - len, z + 1.65, mid, true, '#7E8183', 'stone'); kit.collider.floor(x - len - 3, z - 1.65, x - len, z + 1.65, mid, 0.4);
    p.flat(x - len - 3, z - 1.65, x - len, z + 1.65, mid - 0.4, false, '#9C978C');
    p.escalator(x - len - 3, z, mid, top, -Math.PI / 2, { len, lanes: 2, base: mid });
  }

  // Concourse A at gate level: the centre and the long arm, glass along both sides, a holdroom at every gate.
  function hall(p, kit, gates) {
    const hole = holeOf('a');
    p.deck(HW, HN, HE, HS, YA, { t: 0.5, color: STONE, kind: 'stone', under: '#9C978C', holes: [hole] });
    p.guard(...hole, YA, 'x0', { color: '#6A6E72' });
    for (const [a, b] of [[SN, HN], [HS, SS]]) {
      p.flat(SW, a, SE, b, YA, true, STONE, 'stone'); kit.collider.floor(SW, a, SE, b, YA, 1);
      p.soffit(SW, a, SE, b, YA + 5, '#E9E6DE');
      for (let z = a + 4; z < b - 2; z += 8) kit.light((SW + SE) / 2, z, { y: YA + 4.98, w: 1.4, d: 3.2 });
    }
    p.soffit(HW, HN, HE, HS, YA + 9, '#E9E6DE');
    for (let x = HW + 6; x < HE - 4; x += 10) kit.light(x, (HN + HS) / 2, { y: YA + 8.98, w: 2, d: 12 });
    // glass, a low sill and mullions; a header where the arm meets the centre; plain ends
    const pane = (ax, az, bx, bz, top) => {
      kit.glass(ax, az, bx, bz, { y: YA + 0.45, h: top - YA - 0.45, tint: GLASS });
      kit.wall(ax, az, bx, bz, { y: YA, h: 0.45, t: 0.15, color: '#6A6E72', solid: false });
      const l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / 6));
      for (let i = 0; i <= m; i++) kit.box(ax + (bx - ax) * i / m, YA, az + (bz - az) * i / m, 0.12, top - YA, 0.12, '#4E5257', { shade: false });
    };
    for (const x of [SW, SE]) for (const [a, b] of [[SN, HN], [HS, SS]]) pane(x, a, x, b, YA + 5);
    for (const z of [HN, HS]) { pane(HW, z, SW, z, YA + 9); pane(SE, z, HE, z, YA + 9); kit.wall(SW, z, SE, z, { y: YA + 5, h: 4, t: 0.3, color: WALL, solid: false }); }
    pane(HW, HN, HW, HS, YA + 9); pane(HE, HN, HE, HS, YA + 9);
    p.wall(SW, SN, SE, SN, YA, YA + 5, WALL); p.wall(SE, SS, SW, SS, YA, YA + 5, WALL);
    // signs in the centre
    p.hang('Gates A1 – A18', (SW + SE) / 2, YA + 3.6, HS - 1, 0, 3.2, 0.5, YA + 9, [], { bg: '#1F5E96' });
    p.hang('Gates A19 – A34', (SW + SE) / 2, YA + 3.6, HN + 1, 0, 3.2, 0.5, YA + 9, [], { bg: '#1F5E96' });
    p.hang('Trains to All Gates  ·  Baggage Claim', hole[0] - 3, YA + 3.8, FRAME.a.z, Math.PI / 2, 5, 0.5, YA + 9, [], { bg: '#1F5E96' });
    p.hang('Concourse A', HW + 14, YA + 5, (HN + HS) / 2, Math.PI / 2, 3.2, 0.6, YA + 9);
    // the gates: seats facing the glass, a desk, the bridge door and the number
    for (const [ref, gx, at] of gates) {   // (the spine ends inside the building's outline, A34 at its north end)
      if (!/^A\d+$/.test(ref) || at < SN - 3 || at > SS + 3 || (at > HN - 3 && at < HS + 3)) continue;
      const gz = Math.min(Math.max(at, SN + 11), SS - 11), door = Math.min(Math.max(at, SN + 1.5), SS - 1.5);   // the holdroom inside the room, the bridge door where it is
      const s = gx < (SW + SE) / 2 ? -1 : 1, wx = s < 0 ? SW : SE, inn = -s;
      p.flat(wx + inn * 0.2, gz - 11, wx + inn * 8, gz + 11, YA + 0.012, true, '#4C5868', 'carpet');
      for (const r of [3.2, 5.6]) {
        kit.box(wx + inn * r, YA, gz - 1, 0.55, 0.45, 12, '#3A3F46', { solid: true, walk: false });
        kit.box(wx + inn * (r + 0.27), YA + 0.45, gz - 1, 0.08, 0.45, 12, '#3A3F46', { shade: false });
      }
      kit.box(wx + inn * 1.6, YA, gz + 7, 0.7, 1.05, 1.8, '#5A5F66', { solid: true, walk: false });
      kit.box(wx + inn * 0.12, YA, door, 0.1, 2.5, 2.4, DARK, { shade: false });
      p.hang(ref, wx + inn * 2.2, YA + 3.3, gz + 7, 0, 0.8, 0.5, YA + 5, [], { bg: '#14161A', fg: '#FFD23F' });
    }
  }
}

// ---------------------------------------------------------------- the car: four shells of 12.75 m, white with a blue band, windows open
// Train-local: x across (the doors at +-1.4), z along, y 0 = floor = platform. One kit mesh, drawn as instances.
function makeCar(ctx, stub) {
  const kit = createKit(stub, { key: 'atl:car', origin: { x: 0, y: 0, z: 0 }, rot: 0 }), o = { shade: false, bottom: true };
  const BODY = '#E9ECEC', BAND = '#2F6FB0';
  for (let c = 0; c < 4; c++) {
    const zc = -19.125 + c * 12.75, z0 = zc - 6.3, z1 = zc + 6.3, doors = [zc - 3.2, zc + 3.2];
    kit.box(0, -0.7, zc, 2.85, 0.7, 12.6, '#3B3E42', o);                                 // the floor and what is under it
    kit.box(0, -0.02, zc, 2.7, 0.04, 12.5, '#6B6F74', { ...o, kind: 'domes' });
    kit.box(0, 2.25, zc, 2.85, 0.5, 12.6, BODY, o);                                       // the roof
    kit.box(0, 2.2, zc, 2.6, 0.05, 12.4, '#F4F2EC', { ...o, kind: 'light' });
    for (const s of [-1, 1]) {
      let z = z0;
      for (const d of [...doors, z1 + DOOR_W / 2]) {                                      // between the doors: a low wall, posts, the band
        const a = z, b = Math.min(d - DOOR_W / 2, z1);
        if (b - a > 0.1) {
          kit.box(s * 1.38, 0, (a + b) / 2, 0.08, 1.0, b - a, BODY, o);
          kit.box(s * 1.38, 0.85, (a + b) / 2, 0.09, 0.12, b - a, BAND, o);
          kit.box(s * 1.38, 2.0, (a + b) / 2, 0.08, 0.25, b - a, BODY, o);
          for (const e of [a + 0.05, b - 0.05]) kit.box(s * 1.38, 1.0, e, 0.08, 1.0, 0.1, BODY, o);
          if (b - a > 3) kit.box(s * 1.38, 1.0, (a + b) / 2, 0.08, 1.0, 0.08, BODY, o);
        }
        z = d + DOOR_W / 2;
      }
      for (const d of doors) kit.box(s * 1.38, 1.95, d, 0.09, 0.3, DOOR_W + 0.1, BODY, o);   // over the doors
    }
    for (const e of [z0, z1]) { kit.box(0, 0, e, 2.85, 2.25, 0.06, BODY, o); kit.box(0, 0.85, e, 2.86, 0.12, 0.08, BAND, o); }
    for (const zp of [zc - 1.6, zc + 1.6]) kit.cyl(0, 0, zp, 0.03, 2.2, '#C9CBCC', { sides: 6 });   // poles
  }
  const k = kit.finish(), m = k.group.children[0];
  return { geometry: m.geometry, material: m.material };
}

// ---------------------------------------------------------------- the board on each open platform: the next trains
function makeBoard(ctx) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv), o = {}, quads = [];
  tex.colorSpace = THREE.SRGBColorSpace;
  const material = ctx.look.unlitMaterial({ uniforms: { uMap: { value: tex } }, vertexPars: 'varying vec2 vUv2;', vertexMain: 'vUv2 = uv;',
    fragmentPars: 'varying vec2 vUv2; uniform sampler2D uMap;', fragmentMain: 'albedo = vec3(0.0); emissive = texture(uMap, vUv2).rgb;' });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.frustumCulled = false;
  let last = '';
  return {
    mesh,
    place(kit, key, x, y, z) {   // a dark case on rods, a screen on both faces (each 2.4 x 0.6, facing along the line)
      kit.box(x, y - 0.42, z, 0.18, 0.84, 2.6, '#131518', { shade: false, bottom: true });
      for (const s of [-0.6, 0.6]) kit.box(x, y + 0.42, z + s, 0.05, Y + 4.5 - y - 0.42, 0.05, '#2A2C30', { shade: false, top: false });
      const v = key === 'a' ? 0.5 : 0;                // the canvas' upper half is A's, the lower Domestic's
      for (const f of [-1, 1]) {
        const X = x + f * 0.1;
        const P = [[X, y - 0.3, z + f * 1.2], [X, y - 0.3, z - f * 1.2], [X, y + 0.3, z - f * 1.2], [X, y - 0.3, z + f * 1.2], [X, y + 0.3, z - f * 1.2], [X, y + 0.3, z + f * 1.2]];
        const UV = [[0, v], [1, v], [1, v + 0.5], [0, v], [1, v + 0.5], [0, v + 0.5]];
        P.forEach((q, i) => quads.push([...q, ...UV[i], f]));
      }
      const pos = [], uv = [], nrm = [];
      for (const [px, py, pz, u, w, f] of quads) { pos.push(px, py, pz); uv.push(u, w); nrm.push(f, 0, 0); }
      mesh.geometry.dispose();
      mesh.geometry = new THREE.BufferGeometry();
      mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mesh.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    },
    update(t) {
      const now = String(Math.floor(t));
      if (now === last) return;
      last = now;
      g.fillStyle = '#05070A'; g.fillRect(0, 0, 512, 256);
      g.textBaseline = 'middle';
      const rows = [['domestic', 128, [[1, 'Trains to All Gates']]], ['a', 0, [[1, 'To Concourses B to F'], [-1, 'To Domestic Terminal']]]];
      for (const [key, y0, list] of rows) list.forEach(([dir, words], i) => {
        next(key, dir, t, o);
        const y = y0 + (list.length === 1 ? 64 : 34 + i * 60);
        g.fillStyle = '#FFC46B'; g.font = '600 30px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(words, 18, y, 340);
        g.textAlign = 'right'; g.fillText(o.in === 0 ? 'Boarding' : o.in < 20 ? 'Arriving' : mmss(o.in), 494, y, 130);
      });
      tex.needsUpdate = true;
    },
    dispose() { mesh.geometry.dispose(); material.dispose(); tex.dispose(); },
  };
}
