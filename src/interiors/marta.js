// MARTA: nine stations and the ride between them, in one room. Each station stands at its true x/z on the room's height;
// the room's frame is the world's (see INTERIORS), so spawns and exits are world metres.
//
// The car you ride in never moves. While you are aboard, the station slides past it, a tunnel scrolls, and half way to the
// next station, in the dark, you are moved from this station's track ("dock") to the same place at the next one's. So
// colliders stand still and you walk on, about and off as usual. Trains are a pure function of the clock (time.js):
// nothing here stores progress, so a tab that slept for five minutes is put right by the next frame.
//
// ctx.marta = { train: id of the train you stand in | null, clock: pinned seconds | null (?martat=), place, onMap, off, note }: place
// and onMap are for multiplayer.js and the maps, off how far the station on show has slid (Last Jacket Standing draws riders of other
// trains with it), note(key) words a game adds to "Get off at". Event 'marta:shift' { from, to } (the docks' frames): you were moved
// between docks. Event 'marta:toward' { stop, from } (stop keys): the train you ride has shut its doors and set off from `from` for
// `stop`, once per run (the airport loads on the way there and is let go when you ride away from it, src/airport). Not on
// boarding: you may still step off a standing train.
import * as THREE from 'three';
import { createKit } from './kit.js';
import { DOORS, STOPS, COLORS } from '../marta/doors.js';
import { where, next, out, into, mapPos, run, FRAMES, TRAINS, DEST, DOORS_Z, DOOR_W, EDGE, PLATFORM, CLOSE, VMAX } from '../marta/time.js';
import { createTrains, SOLIDS } from '../marta/train.js';
import { buildStation, HALL } from '../marta/stations.js';
import { PASSAGE } from '../marta/stations/airport.js';
import { LAYER } from '../landmarks/interiors.js';

const Y0 = 3050, HALF = 47.1;                        // the room's floor; half a train
const NAME = Object.fromEntries(STOPS.map((s) => [s.key, s.name]));
const frameOf = (key) => FRAMES.ns[key] || FRAMES.ew[key];   // the station's own frame (Five Points: Red and Gold)

// What the announcement adds before a stop.
const NOTE = {
  arts_center: 'Exit for the High Museum and the Woodruff Arts Center.', midtown: 'Exit for 10th Street and Peachtree Place.',
  north_avenue: 'Exit for Georgia Tech, Tech Square and the Fox Theatre.', civic_center: 'Exit for West Peachtree Street.',
  peachtree_center: 'Our deepest station: long escalators ahead.', five_points: 'Change here between Red, Gold, Blue and Green.',
  sec_district: 'Exit for Mercedes-Benz Stadium and State Farm Arena.', vine_city: 'Exit for Northside Drive and the stadium.',
  airport: 'Last stop. Exit for the Domestic Terminal.',
};
const dest = (w) => DEST[w.line][w.dir === 1 ? 0 : 1];
const ends = (stop, dir) => stop === 'airport' && dir === 1;   // the Airport's arrival track: trains from the north end there
const to = (line, dir, stop) => (ends(stop, dir) ? `from ${DEST[line][1]}` : `to ${DEST[line][dir === 1 ? 0 : 1]}`);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const halls = DOORS.map((d) => ({ d, f: frameOf(d.stop), h: HALL[d.stop][d.k] }));
export const meta = {
  key: 'marta', name: 'MARTA', landmark: 'marta', doors: DOORS,
  spawns: halls.map(({ f, h }) => ({ ...out(f, h.x, h.y, h.z), yaw: h.yaw + f.yaw })),
  exits: halls.map(({ d, f, h }, i) => ({ ...out(f, h.x - Math.sin(h.yaw) * 1.6, h.y, h.z + Math.cos(h.yaw) * 1.6), r: 1.8, door: i, label: d.stop === 'airport' ? 'Exit to the curb' : `Exit to ${d.to}` })),
  bounds: { y0: -4, y1: 45 }, camDist: 4.2,   // the Airport's platform is 35 m up
};

export function build(ctx, _, hooks) {
  const A = ctx.avatar, root = new THREE.Group();
  const trains = createTrains(ctx, { trains: 4, inside: true });
  root.add(trains.mesh);
  const tunnel = makeTunnel(ctx), T = tunnel.material.uniforms;
  root.add(tunnel);
  const mouthGeo = ctx.utils.mergeGeometries([-1, 1].map((s) => new THREE.PlaneGeometry(4.6, 5).rotateY(s < 0 ? 0 : Math.PI).translate(0, 1.2, s * PLATFORM)));
  const mouthMat = ctx.look.unlitMaterial({          // a flat quad, painted as the tunnel you would see through it
    vertexPars: 'varying vec3 vP, vR;', vertexMain: 'vP = transformed; vR = transformed - (inverse(modelMatrix * instanceMatrix) * vec4(uCamPos, 1.0)).xyz;',
    fragmentPars: 'varying vec3 vP, vR;',
    fragmentMain: /* glsl */ `
      float x = ((vR.x > 0.0 ? 2.3 : -2.3) - vP.x) / vR.x, y = ((vR.y > 0.0 ? 3.7 : -1.3) - vP.y) / vR.y, k = min(x, y);
      vec3 p = vP + vR * k;                                  // where the view ray meets the tube
      float d = abs(vR.z * k), l = abs(fract(d / 12.0) - 0.5) * 12.0;
      albedo = vec3(0.16, 0.14, 0.12) * (0.14 + 1.3 / (1.0 + 0.55 * l * l + 1.1 * (p.y - 1.9) * (p.y - 1.9))) * exp(-d / 38.0);
      if (x < y && l < 0.55 && abs(p.y - 1.9) < 0.07) emissive = vec3(1.0, 0.92, 0.75) * exp(-d / 60.0);
    `,
  });

  const boards = makeBoards(ctx), hud = makeHud(ctx), sound = makeSound(ctx);

  // The Domestic Terminal, the train to the gates and Concourse A (atl.js): east of the Airport's hall, started while that station
  // is on show, freed when the train you ride leaves it or the airport goes.
  let atl = null, atlP = null, quiet = false, retry = 0, bar = null, warned = false;
  function terminal() {
    if (atlP || performance.now() < retry) return;
    const p = atlP = import('./atl.js').then((m) => { if (atlP === p) atl = m.start(ctx, { root, meta, R, Y0, makeTunnel, makeSound }); })
      .catch((e) => { if (atlP === p) { atlP = null; retry = performance.now() + 5000; } ctx.report('terminal', e); });
  }
  // The passage east is shut until the terminal stands (atl.open): a slow or failed load must not leave a walker on nothing.
  function passage() {
    const f = frameOf('airport'), { x0, z0, z1, y } = PASSAGE;
    if (!bar) {
      const ring = new Float32Array(8);
      [[x0 - 0.1, z0], [x0 + 0.3, z0], [x0 + 0.3, z1], [x0 - 0.1, z1]].forEach(([x, z], i) => { out(f, x, 0, z, P); ring[i * 2] = P.x; ring[i * 2 + 1] = P.z; });
      ctx.collide.addPolygon(ring, { top: Y0 + f.y + y + 3, bottom: Y0 + f.y + y - 1, id: 'marta:passage', walkable: false });
      out(f, x0 + 0.1, 0, (z0 + z1) / 2, P);
      bar = ctx.collide.shapesAt(P.x, P.z).findLast((q) => q.id === 'marta:passage');
    }
    bar.alive = !atl?.open;
    if (!bar.alive || warned) return;
    into(f, A.pos.x, A.pos.y - Y0, A.pos.z, L);
    if (L.x > x0 && L.x < x0 + 3 && L.z > z0 && L.z < z1 && Math.abs(L.y - y) < 2) { warned = true; ctx.ui.toast('The terminal is closed for now', 2500); }
  }
  function unterminal() { atl?.free(); atl = atlP = null; }
  ctx.on('marta:toward', (d) => { if (d?.stop === 'airport') import('./atl.js').catch(() => {}); });
  ctx.on('airport:out', unterminal);   // a quit or a jump away from the airport: nothing of the terminal stays behind

  const pinned = ctx.params.get('martat');
  const M = ctx.marta = { train: null, clock: pinned === null ? null : +pinned, place, onMap };
  if (window.rb) window.rb.marta = M;
  const W = TRAINS.map((id) => where(id, 0));        // every train now, refilled each frame
  const L = {}, P = {}, C = {}, O = {}, POS = {};   // scratch
  let live = false, cur = null, dock = null, shown = null, leaving = false, t = 0, told = null, nag = null;   // cur: the entry of W I stand in; told: the last 'marta:toward'

  // ------------------------------------------------ stations: at most two in memory
  const stations = new Map(), solid = new Set();     // key -> { key, group, ceilingAt, boards, mouths }; stations whose colliders exist
  const frameTick = () => new Promise((r) => requestAnimationFrame(r)), noWait = () => Promise.resolve();
  function need(key, pause) {
    let s = stations.get(key);
    if (!s) {
      stations.set(key, s = { key, group: null });
      s.built = make(s, pause).catch((e) => { forget(s); throw e; });
    }
    return s.built;
  }
  async function make(s, pause) {
    const { key } = s, f = frameOf(key);
    // Colliders stay for the session (collide.remove leaves its arrays behind): a station built again brings none.
    const kit = createKit(solid.has(key) ? { look: ctx.look, collide: { addPolygon() {} } } : ctx, { key: `marta:${key}`, origin: { x: f.x, y: Y0 + f.y, z: f.z }, rot: -f.yaw });   // a station is built from its own platform's height
    const { boards: list = [] } = await buildStation(ctx, kit, key, pause);
    await pause();
    const k = kit.finish(), D = docksOf(key);
    solid.add(key);
    s.ceilingAt = k.ceilingAt;
    k.group.position.y = f.y;                        // a child of the room, which is at its height already
    // the tunnel mouths beside the platforms, two per track
    s.mouths = new THREE.InstancedMesh(mouthGeo, mouthMat, D.length);
    s.mouths.frustumCulled = false;
    s.open = -2;
    k.group.add(s.mouths, boards.mesh(list));
    k.group.traverse((o) => o.layers.set(LAYER));
    k.group.visible = false;
    s.group = k.group;
    if (s.dead) free(s); else root.add(s.group);
  }
  const forget = (s) => { if (stations.get(s.key) === s) stations.delete(s.key); };   // not the one built in its place
  function free(s) {
    s.dead = true;
    forget(s);
    if (!s.group) return;                            // still being built: make() comes back here
    root.remove(s.group);
    s.mouths.dispose();
    s.group.traverse((o) => {
      const tex = o.material?.uniforms.uAtlas?.value;
      if (tex) { tex.dispose(); tex.image.width = tex.image.height = 0; }
      if (o.isMesh && o !== s.mouths) { o.geometry.dispose(); if (o.material !== boards.material) o.material.dispose(); }
    });
  }
  const ready = (key) => !!stations.get(key)?.group;

  // ------------------------------------------------ docks: the places trains stop, and what stops a walker there
  const docks = new Map();
  function docksOf(key) {
    let list = docks.get(key);
    if (list) return list;
    docks.set(key, list = []);
    for (const net of ['ns', 'ew']) for (const dir of [1, -1]) {
      const g = FRAMES[net][key];
      if (!g) continue;
      const f = { ...out(g, dir * g.h, 0, 0), yaw: g.yaw };
      const sides = [g.sides !== 'out' && -dir, g.sides !== 'in' && dir].filter(Boolean);   // -1 | 1: the platform is on the train's -x | +x side
      const put = (x0, z0, x1, z1, top, walkable = false) => {
        const ring = new Float32Array(8), id = 'marta:dock';
        [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([x, z], i) => { out(f, x, 0, z, P); ring[i * 2] = P.x; ring[i * 2 + 1] = P.z; });
        ctx.collide.addPolygon(ring, { top: Y0 + f.y + top, bottom: Y0 + f.y - 1, id, walkable });
        out(f, (x0 + x1) / 2, 0, (z0 + z1) / 2, P);
        return ctx.collide.shapesAt(P.x, P.z).findLast((p) => p.id === id);   // switched with its `alive` flag from now on
      };
      const D = { key, net, dir, f, sides, w: null, open: false, bar: {}, shell: {} };
      put(-EDGE, -HALF, EDGE, HALF, 0, true);                                              // the car's floor
      for (const s of sides) {
        const a = Math.min(s * 1.6, s * 1.72), b = Math.max(s * 1.6, s * 1.72);
        let z = -PLATFORM;
        for (const d of DOORS_Z) { put(a, z, b, d - DOOR_W / 2, 1.2); z = d + DOOR_W / 2; }   // a wall along the platform edge, with a gap at each door
        put(a, z, b, PLATFORM, 1.2);
        D.bar[s] = put(Math.min(s * 1.5, s * 1.64), -HALF, Math.max(s * 1.5, s * 1.64), HALF, 1.2);   // shuts those gaps
      }
      D.solids = SOLIDS.map(([x0, z0, x1, z1, top]) => put(x0, z0, x1, z1, top));
      for (const s of [1, -1]) D.shell[s] = put(Math.min(s * 1.5, s * 1.64), -HALF, Math.max(s * 1.5, s * 1.64), HALF, 2.2);   // all the train's doors on one side
      list.push(D);
    }
    return list;
  }

  // ------------------------------------------------ you
  const local = (D, o = L) => into(D.f, A.pos.x, A.pos.y - Y0, A.pos.z, o);
  const put = (D, x, y, z) => { out(D.f, x, y, z, P); A.pos.set(P.x, P.y + Y0, P.z); };
  function setName(key) { if (ctx.inside) ctx.inside.name = `${NAME[key]} Station`; }
  function board(D) { cur = D.w; dock = D; M.train = cur.id; A.cam.dist = 2.4; R.lightRot = -D.f.yaw; }
  const round = () => !!ctx.activity && ctx.activity !== ctx.interiors?.visit && !ctx.area;   // a game let me in, not at the airport
  function alight() { cur = dock = null; M.train = ctx.mapPos = told = null; }
  function toward() {                                // once per run: where my train goes next
    const k = cur.id + cur.stop + cur.next;
    if (cur.next === cur.stop || k === told) return;
    told = k;
    ctx.emit('marta:toward', { stop: cur.next, from: cur.stop });
  }
  // Half way to the next station, or at the turn behind an end station: from my dock to the train's new one, unseen.
  function shift() {
    const D = docksOf(cur.stop).find((d) => d.net === cur.net && d.dir === cur.dir), from = dock.f, a = D.f.yaw - dock.f.yaw, c = Math.cos(a), s = Math.sin(a), { x, z } = A.vel;
    local(dock); put(D, L.x, L.y, L.z);
    A.yaw += a; A.camYaw += a;
    A.vel.x = x * c - z * s; A.vel.z = x * s + z * c;
    if (D.key !== dock.key) hooks.setDoor(DOORS.findIndex((d) => d.stop === D.key));   // every way out ends at this station now
    dock = D; R.lightRot = -D.f.yaw;
    setName(D.key);
    ctx.emit('marta:shift', { from, to: D.f });
  }
  // Keep the station my train is at and the one it goes to.
  function stock() {
    const key = !ready(dock.key) ? dock.key : cur.next;
    if (leaving || stations.has(key)) return;
    for (const s of [...stations.values()]) if (s.key !== dock.key) free(s);
    need(key, frameTick).catch((e) => {
      ctx.report(`station ${key}`, e);
      if (!live || leaving) return;
      leaving = true;
      ctx.ui.toast(`${NAME[key]} Station is closed. You left the train there`, 3500);
      hooks.setDoor(DOORS.findIndex((d) => d.stop === key));
      hooks.leave();
    });
  }

  // ------------------------------------------------ the one prompt: through the nearest open door
  const item = { id: 'marta:door', pos: new THREE.Vector3(), r: 2.8, label: '', D: null, s: 1, z: 0,
    when: () => live && !!item.D,
    use: () => put(item.D, item.s * (cur ? 2.4 : 0.7), 0, item.z) };
  ctx.interact.add(item);
  function prompt(list) {
    let best = cur ? 7.5 : 4;                        // aboard it reaches across the car
    item.D = null;
    for (const D of list) if (D.open && (!cur || D === dock)) {
      local(D);
      if (Math.abs(L.y) > 1) continue;
      for (const s of D.sides) for (const z of DOORS_Z) {
        const d = (L.x - s * 1.57) ** 2 + (L.z - z) ** 2;
        if (d < best) { best = d; item.D = D; item.s = s; item.z = z; }
      }
    }
    if (!item.D) return;
    out(item.D.f, item.s * 1.57, 0, item.z, P); item.pos.set(P.x, P.y + Y0, P.z);
    const w = item.D.w, label = cur ? `Get off at ${NAME[w.stop]}${M.note?.(w.stop) || ''}` : `Board the ${w.line} Line to ${dest(w)}`;
    if (label !== item.label) { item.label = label; ctx.interact.remove(item.id); ctx.interact.add(item); }   // words are read when a prompt appears
  }

  // ------------------------------------------------ per frame
  const off = M.off = { x: 0, z: 0 };               // how far the station on show has slid (0 on a platform)
  const mtx = new THREE.Matrix4(), eul = new THREE.Matrix4();
  function update(dt) {
    t = M.clock ?? Date.now() / 1000;
    for (let i = 0; i < W.length; i++) where(TRAINS[i], t, W[i]);
    if (!live) { live = true; setName(shown); }
    if (cur && (cur.stop !== dock.key || cur.dir !== dock.dir)) shift();
    if (cur?.kind === 'run') toward();
    const here = cur ? dock.key : shown, list = docksOf(here);

    for (const D of list) {
      D.w = null;
      for (const w of W) if (w.kind === 'dwell' && w.stop === here && w.net === D.net && w.dir === D.dir) D.w = w;
      D.open = !!D.w && D.w.open && ready(here);
      local(D);
      const x = Math.abs(L.x), near = Math.abs(L.z) < HALF && L.y > -1.5 && L.y < 2;
      if (D.open) {
        const stay = D.w.next === 'airport' && round();   // a game's round (Last Jacket Standing) stays on the map: off at Five Points
        if (stay && (D === dock || near && x < 1.5) && nag !== D.w.id) { nag = D.w.id; ctx.ui.toast('This train goes on to the Airport. The round stays on the map', 3000); }
        if (D === dock) { if (!near || x >= 1.5 || stay) { alight(); A.cam.dist = meta.camDist; } } else if (!cur && near && x < 1.5 && !stay) board(D);
      } else if (D === dock) { if (x > 1.1) put(D, Math.sign(L.x) * 1.1, L.y, L.z); }         // in the doorway as they shut
      else if (!cur && x < 1.95 && Math.abs(L.z) < PLATFORM && L.y > -1.5 && L.y < 1.2)       // the same, or on the track somehow: to the platform
        put(D, (D.sides.length === 1 ? D.sides[0] : Math.sign(L.x) || 1) * 2.1, Math.max(L.y, 0), L.z);
      const on = !!D.w || D === dock;
      for (const p of D.solids) p.alive = on;
      for (const s of [1, -1]) D.shell[s].alive = on && !(D.open && D.sides.includes(s));
      for (const s of D.sides) D.bar[s].alive = !D.open;
    }

    if (cur && !dock.open) stock();
    shown = cur ? (ready(dock.key) ? dock.key : null) : shown;
    if (shown === 'airport' && !cur) terminal();
    if (shown === 'airport') passage();
    else if (atl && cur?.kind === 'run' && cur.next !== 'airport') unterminal();
    off.x = off.z = 0;
    if (cur) {
      const f = FRAMES[cur.net][cur.stop];
      out(f, 0, 0, -cur.z, P); off.x = P.x - f.x; off.z = P.z - f.z;
      ctx.mapPos = mapPos(cur, POS);
    }
    for (const s of stations.values()) {
      if (!s.group) continue;
      s.group.visible = s.key === shown && (!cur || Math.abs(cur.z) < 270) && !atl?.far;
      if (!s.group.visible) continue;
      const f = frameOf(s.key), mine = cur ? list.indexOf(dock) : -1;
      s.group.position.set(f.x + off.x, f.y, f.z + off.z);
      if (s.open !== mine) {                         // my own track's mouths are open while I am aboard
        s.open = mine;
        list.forEach((D, i) => {
          into(f, D.f.x, D.f.y, D.f.z, P);
          s.mouths.setMatrixAt(i, mtx.makeTranslation(P.x, P.y, P.z).multiply(eul.makeRotationY(f.yaw - D.f.yaw)).scale(i === mine ? v0 : v1));
        });
        s.mouths.instanceMatrix.needsUpdate = true;
      }
    }

    let n = 0;
    if (cur) drawTrain(n++, cur, dock.f.x, dock.f.y, dock.f.z);
    for (const w of W) {
      if (w === cur || !onShow(w) || n === 4) continue;
      const f = FRAMES[w.net][w.stop];
      out(f, w.dir * f.h, 0, w.z, P);
      drawTrain(n++, w, P.x + off.x, P.y, P.z + off.z);
    }
    trains.count(n);

    tunnel.visible = !!cur;
    if (cur) {
      tunnel.position.set(dock.f.x, dock.f.y, dock.f.z); tunnel.rotation.y = -dock.f.yaw;
      T.uZ.value = cur.z;
      T.uPitch.value = cur.kind === 'run' ? cur.L / Math.round(cur.L / 12) : 12;   // a whole number of lamps per leg: no jump half way
      T.uLeg.value = cur.kind === 'run' && cur.stop === cur.next ? -cur.dir * cur.L : 0;           // and the same stains
      T.uHole.value = shown ? PLATFORM : 0;
      const day = DAY[cur.net][cur.stop];
      T.uDay.value.set(day ? day[0] : 1e4, day ? day[1] : 1e4);
    }
    prompt(list);
    if (shown) boards.update(shown, t);
    atl?.update(dt);
    if (atl?.here) { if (!quiet) { quiet = true; hud.stop(); } sound.update(cur, W, null); }   // in the terminal: its own panel and sounds
    else { quiet = false; hud.update(cur, dock, here, list, W, t); sound.update(cur, W, shown); }
  }
  const v0 = new THREE.Vector3(0, 0, 0), v1 = new THREE.Vector3(1, 1, 1);
  const onShow = (w) => !!shown && w.stop === shown && Math.abs(w.z) < PLATFORM + HALF;   // any of it beside the platform
  function drawTrain(i, w, x, y, z) {
    const g = FRAMES[w.net][w.stop], door = w !== cur || shown ? w.door : 0;
    O.line = w.line; O.dest = dest(w); O.lead = w.dir;
    O.left = g.sides === 'both' || (g.sides === 'in') === (w.dir === 1) ? door : 0;      // left = the train's -x side
    O.right = g.sides === 'both' || (g.sides === 'out') === (w.dir === 1) ? door : 0;
    trains.set(i, x, y, z, g.yaw, O);
  }

  // ------------------------------------------------ other players
  const riderOf = (mode) => { const m = /^veh:(marta_|pb_m)(\w+)/.exec(mode || ''); return m ? W[TRAINS.indexOf(m[2])] || null : null; };   // (pb_m: a rider in a round of Last Jacket Standing)
  function stationAt(x, z, net) {
    let best = Infinity, key = null;
    for (const s of STOPS) if (!net || FRAMES[net][s.key]) { const f = frameOf(s.key), d = (f.x - x) ** 2 + (f.z - z) ** 2; if (d < best) { best = d; key = s.key; } }
    return key;
  }
  // Puts another player where this page draws them: riders in their train as I see it now, people on a platform with it.
  function place(object, p) {
    if (p.y < Y0 - 50) return;
    const w = riderOf(p.mode);
    let see = false;
    if (w) {
      const f = FRAMES[w.net][stationAt(p.x, p.z, w.net)], g = FRAMES[w.net][w.stop];
      into(f, p.x, p.y - Y0, p.z, L);
      const x = L.x - Math.sign(L.x) * f.h;
      see = w === cur || onShow(w);
      if (w === cur) out(dock.f, x, L.y, L.z, P); else { out(g, w.dir * g.h + x, L.y, w.z + L.z, P); P.x += off.x; P.z += off.z; }
      object.position.set(P.x, P.y + Y0, P.z);
      object.rotation.y = -(p.yaw + g.yaw - f.yaw);
    } else {
      see = stationAt(p.x, p.z) === shown && (!cur || Math.abs(cur.z + local(dock).z) < PLATFORM);   // until I have left the platform's end: name tags show through walls
      object.position.x += off.x; object.position.z += off.z;
    }
    object.userData.marta = live && see;
  }
  const spare = {};
  function onMap(p, o = {}) {
    const w = riderOf(p.mode);
    return w ? mapPos(where(w.id, M.clock ?? Date.now() / 1000, spare), o) : null;
  }

  let compiled = null;
  const R = {
    group: root, update, lightRot: 0,
    sees: (o) => atl?.sees(o) ?? o.userData.marta === true,
    ceilingAt(x, z, feet) {                          // the camera stays in my car, or under the station's ceilings
      if (cur) { into(dock.f, x, 0, z, C); return Math.abs(C.x) < 1.5 && Math.abs(C.z) < HALF ? dock.f.y + 2.15 : Infinity; }
      const a = atl?.ceilingAt(x, z, feet);
      if (a != null) return a;
      const s = stations.get(shown);
      if (!s?.group) return Infinity;
      const f = frameOf(shown);
      into(f, x, 0, z, C);
      return f.y + s.ceilingAt(C.x, C.z, feet - f.y);
    },
    // Only builds: the visit can still be refused after it. The rest starts in the first update().
    async onEnter(door) {
      const key = DOORS[door].stop;
      for (const s of [...stations.values()]) if (s.key !== key) free(s);
      if (key !== 'airport') unterminal();
      compiled ||= ctx.renderer.compileAsync(root, ctx.camera, ctx.scene).catch(() => {});   // the train's and the tunnel's programs
      await Promise.all([need(key, noWait), compiled]);
      docksOf(key);
      alight();
      shown = key; leaving = false; R.lightRot = -frameOf(key).yaw;
    },
    onLeave() { live = false; item.D = null; alight(); hud.stop(); sound.stop(); atl?.stop(); },
  };
  return R;
}

// Where the tunnel is open to the sky: metres from the middle of each station along its frame's z (the same two cuts, seen
// from both ends of a leg). West of Five Points the railway gulch, west of Vine City the open cut; from the portal 650 m south of
// Five Points (src/marta/open.js) to the Airport, and round the Airport's tail tracks.
const DAY = { ew: { five_points: [-232, -89], sec_district: [400, 543], vine_city: [-194, -92] }, ns: { five_points: [-1e4, -650], airport: [-1e4, 1e4] } };

// The tube round my track, 400 m long. It stands still with the car: lamps and ribs scroll in the shader. (atl.js uses it too.)
export function makeTunnel(ctx) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5, 400).translate(0, 1.2, 0), ctx.look.unlitMaterial({
    side: THREE.BackSide,
    uniforms: { uZ: { value: 0 }, uPitch: { value: 12 }, uLeg: { value: 0 }, uHole: { value: 0 }, uDay: { value: new THREE.Vector2(1e4, 1e4) } },
    vertexPars: 'varying vec3 vP;', vertexMain: 'vP = transformed;',
    fragmentPars: 'varying vec3 vP; uniform float uZ, uPitch, uLeg, uHole; uniform vec2 uDay;',
    fragmentMain: /* glsl */ `
      float q = vP.z + uZ;                                   // metres from the station's middle
      if (abs(q) < uHole) discard;
      float lamp = abs(fract(q / uPitch + 0.5) - 0.5) * uPitch, rib = abs(fract(q * 2.0 / uPitch) - 0.5) * uPitch * 0.5;
      float wall = step(2.29, abs(vP.x)), h = vP.y;
      bool day = q > uDay.x && q < uDay.y;
      float k = 0.16 + 1.9 / (1.0 + 0.55 * lamp * lamp + 1.1 * (h - 1.9) * (h - 1.9));
      vec3 light = k * vec3(1.0, 0.88, 0.7);
      if (day) light = mix(vec3(2.6), vec3(0.16, 0.2, 0.32), uNight);
      albedo = vec3(0.17, 0.17, 0.18) * (0.75 + 0.5 * fbm3(vec2((q + uLeg) * 1.3, h * 1.7 + vP.x * 3.0)));
      albedo *= mix(1.0, 0.45, smoothstep(0.35, 0.3, rib) * step(h, day ? 1.0 : 9.0));
      albedo *= mix(1.0, 0.3, wall * step(abs(abs(h - 1.3) - 0.14), 0.035) * (day ? 0.0 : 1.0));   // two cables
      albedo *= light;
      if (day && (h > 1.15 || wall < 0.5 && h > 0.0)) {      // a cut: a low wall, then trees, a far skyline and the sky
        vec3 d = normalize(vWorld - uCamPos);
        float a = atan(d.x, -d.z) * 32.0, c = floor(a), top = 0.03 + 0.13 * hash2(vec2(c, 3.0)) * hash2(vec2(c, 8.0));
        float dark = mix(1.0, 0.12, uNight);
        albedo = mix(uHorizon, uSkyTop, clamp(d.y * 1.5, 0.0, 1.0));
        if (d.y < top) {
          vec2 w = vec2(fract(a) * 5.0, d.y * 160.0);
          float lit = step(0.66, hash2(floor(w) + c * 7.0)) * step(0.3, fract(w.x)) * step(0.4, fract(w.y));
          albedo = mix(albedo, mix(vec3(0.2, 0.22, 0.26), vec3(0.36, 0.33, 0.3), hash2(vec2(c, 5.0))) * dark * (1.0 - 0.25 * lit), 0.7) + vec3(0.8, 0.55, 0.28) * lit * uNight;
        }
        if (d.y < 0.018 + 0.022 * fbm3(vec2(a * 3.0, 4.0))) albedo = vec3(0.07, 0.10, 0.045) * dark * (0.7 + 0.7 * fbm3(vec2(a * 9.0, d.y * 260.0))) * (0.55 + 0.45 * smoothstep(-0.35, 0.02, d.y));
        if (h < 1.75 && (h > 1.71 || abs(fract(q / 3.0) - 0.5) < 0.012)) albedo = vec3(0.05, 0.055, 0.06) * dark;   // a fence on the wall: it shows the speed
      } else if (!day && wall > 0.5 && lamp < 0.55 && abs(h - 1.9) < 0.06) emissive = vec3(1.0, 0.92, 0.75);
    `,
  }));
  m.visible = false;
  return m;
}

// ---------------------------------------------------------------- arrival boards
// One canvas with a cell per net and direction; every board of a station is a quad on its cell.
function makeBoards(ctx) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv), drawn = [], o = {};
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const material = ctx.look.unlitMaterial({ uniforms: { uMap: { value: tex } }, vertexPars: 'varying vec2 vUv2;', vertexMain: 'vUv2 = uv;',
    fragmentPars: 'varying vec2 vUv2; uniform sampler2D uMap;', fragmentMain: 'albedo = vec3(0.0); emissive = texture(uMap, vUv2).rgb;' });
  const cell = (net, dir) => (net === 'ew' ? 2 : 0) + (dir === 1 ? 0 : 1);
  let last = null;
  return {
    material,
    mesh(list) {                                     // list: [{ x, y, z, yaw, net, dir }] in the station's frame, 2.4 x 0.6 m, facing yaw
      const p = [], uv = [], n = [];
      for (const b of list) {
        const c = cell(b.net, b.dir), u = (c & 1) / 2, v = c < 2 ? 0.5 : 0, rx = -Math.cos(b.yaw) * 1.2, rz = -Math.sin(b.yaw) * 1.2;
        for (const [a, h] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
          p.push(b.x + rx * a, b.y + (h - 0.5) * 0.6, b.z + rz * a); n.push(Math.sin(b.yaw), 0, -Math.cos(b.yaw));
          uv.push(u + (a + 1) / 4, v + h / 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return new THREE.Mesh(geo, material);
    },
    update(key, t) {
      const now = key + Math.floor(t);
      if (now === last) return;
      last = now;
      for (const net of ['ns', 'ew']) if (FRAMES[net][key]) for (const dir of [1, -1]) {
        const rows = [0, 1].map((skip) => { next(net, key, dir, t, skip, o); return [o.line, ends(key, dir) ? to(o.line, dir, key) : o.dest, o.in === 0 ? (ends(key, dir) ? 'Arrived' : 'Boarding') : o.in < 30 ? 'Arriving' : `${Math.round(o.in / 60)} min`]; });
        const c = cell(net, dir), text = rows.join();
        if (drawn[c] === text) continue;
        drawn[c] = text;
        const x = (c & 1) * 512, y = c < 2 ? 0 : 128;
        g.fillStyle = '#05070A'; g.fillRect(x, y, 512, 128);
        g.textBaseline = 'middle';
        rows.forEach(([line, to, when], i) => {
          const m = y + 35 + i * 58;
          g.fillStyle = COLORS[line]; g.fillRect(x + 12, m - 21, 92, 42);
          g.fillStyle = line === 'Gold' ? '#14100A' : '#FFFFFF'; g.font = '700 26px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(line.toUpperCase(), x + 58, m + 2, 84);
          g.fillStyle = '#FFC46B'; g.font = '600 33px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(to, x + 116, m + 2, 246);
          g.textAlign = 'right'; g.fillText(when, x + 500, m + 2, 128);
        });
        tex.needsUpdate = true;
      }
    },
  };
}

// ---------------------------------------------------------------- the panel: next trains, next stop, announcements
// All of it is worked out from the clock, the announcements too: each has its few seconds before or after a stop.
function makeHud(ctx) {
  const dot = (line) => `<span style="display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:50%;background:${COLORS[line]}"></span>`;
  const o = {};
  let last = null;
  function aboard(w, dock, t) {
    const both = dock.sides.length === 2, right = dock.sides[0] === dock.dir, side = both ? 'on both sides' : `on the ${right ? 'right' : 'left'}`;   // facing the way it runs
    const first = w.kind === 'run' && run(w.L) - w.left < 5, soon = w.kind !== 'dwell' && w.kind !== 'wait' && w.kind !== 'out' && w.left < 12;
    let line = '', say = '';
    if (w.kind === 'dwell') {
      line = `At <b>${NAME[w.stop]}</b> · leaves in ${mmss(w.left)}`;
      say = w.left < CLOSE + 1.6 ? 'Doors are closing. Please keep clear.' : w.end ? `Last stop${w.stop === 'airport' ? '' : ' on the map'}. Stay aboard to ride back.` : '';
    } else if (w.kind === 'run') {
      line = `Next: <b>${NAME[w.next]}</b> · ${mmss(w.left)}`;
      if (first) say = `${w.line} Line to ${dest(w)}. Next stop, ${NAME[w.next]}.`;
    } else {
      const back = next(w.net, w.stop, 1, t, 0, o).id === w.id ? o.in : next(w.net, w.stop, -1, t, 0, o).in;
      line = `Back at <b>${NAME[w.stop]}</b> · ${mmss(back)}`;
      say = `This train ${w.stop === 'airport' ? 'turns round south of the station' : 'goes on past the edge of the map'}. Stay aboard: it comes back in ${Math.round(back)} seconds.`;
    }
    if (soon) say = `Now arriving: ${NAME[w.next]}. Doors open ${side}. ${NOTE[w.next]}`;
    if (innerWidth < 600) return dot(w.line) + line + (soon ? `<div style="opacity:.85">Doors open ${side}</div>` : '');   // a phone: the panel lies over your own head
    return `<div class="rb-k">${dot(w.line)}${w.line} Line to ${dest(w)}</div>${line}`
      + (w.kind === 'run' && !soon && w.stop === w.next ? `<div style="opacity:.7">Doors open ${side}</div>` : '') + (say ? `<div style="opacity:.85;margin-top:4px">${say}</div>` : '');
  }
  function platform(here, list, W, t) {
    let rows = '', say = '';
    for (const D of list) {
      next(D.net, here, D.dir, t, 0, o);
      rows += `<div style="display:flex;justify-content:space-between;gap:12px"><span>${dot(o.line)}${o.line} ${to(o.line, D.dir, here)}</span><b>${o.in === 0 ? 'here' : mmss(o.in)}</b></div>`;
    }
    for (const w of W) if (w.stop === here && w.next === here && (w.kind === 'run' || w.kind === 'back') && w.left < 7) say = `${w.line} Line train ${to(w.line, w.dir, here)}, arriving now.`;
    return `<div class="rb-k">${NAME[here]} Station</div>${rows}${say ? `<div style="opacity:.85;margin-top:4px">${say}</div>` : ''}`;
  }
  return {
    update(cur, dock, here, list, W, t) {
      const now = `${Math.floor(t * 2)}${here}${cur?.id}`;
      if (now === last) return;
      last = now;
      ctx.ui.panel('marta', cur ? aboard(cur, dock, t) : platform(here, list, W, t));
    },
    stop() { last = null; ctx.ui.panel('marta', null); },
  };
}

// ---------------------------------------------------------------- sound
export function makeSound(ctx, vmax = VMAX) {   // vmax: the top speed of the trains it hears (atl.js: the gates train)
  const au = ctx.audio, doors = {};
  let roll = null, hum = null, rg, hg;
  return {
    update(cur, W, shown) {
      if (!au.ac) return;
      if (!roll) {
        [rg, hg] = [0, 1].map(() => { const g = au.ac.createGain(); g.gain.value = 0; g.connect(au.out); return g; });
        roll = au.noise({ dur: 1e5, gain: 1, filter: 'lowpass', f: 420, q: 0.4, dest: rg });
        hum = au.tone({ type: 'triangle', f: 60, dur: 1e5, gain: 1, dest: hg });
      }
      let level = 0, pull = 0, v = 0;
      const on = ctx.state === 'play';
      for (const w of W) {
        if (w !== cur && (w.stop !== shown || cur && cur.kind !== 'dwell')) { doors[w.id] = 0; continue; }
        const k = (w.v / vmax) * (w === cur ? 1 : Math.max(0, 1 - Math.abs(w.z) / 220));
        if (k > level) { level = k; v = w.v; pull = w.v < vmax - 0.01 ? k : 0; }
        const p = w.kind !== 'dwell' ? 1 : w.left < CLOSE ? 4 : w.left < CLOSE + 1.6 ? 3 : 2;   // moving, open, about to shut, shutting
        if (on && doors[w.id] && doors[w.id] !== p && p > 1) {
          if (p === 3) { au.tone({ type: 'sine', f: 784, dur: 0.5, gain: 0.05 }); au.tone({ type: 'sine', f: 587, dur: 0.8, gain: 0.05, at: 0.38 }); }
          else au.noise({ dur: 0.9, gain: 0.05, filter: 'highpass', f: 2400, attack: 0.03 });
        }
        doors[w.id] = p;
      }
      rg.gain.value = on ? 0.16 * level : 0;
      roll.playbackRate.value = 0.6 + (0.5 * v) / vmax;
      hg.gain.value = on ? 0.022 * pull : 0;
      hum.frequency.value = 50 + v * 21;
    },
    stop() {
      if (roll) { roll.stop(); hum.stop(); rg.disconnect(); hg.disconnect(); roll = null; }
      for (const k in doors) doors[k] = 0;
    },
  };
}
