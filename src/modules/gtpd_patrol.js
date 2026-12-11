// GT Police patrol cars in the street traffic (npcs.js drives them, this draws them) and the traffic stop. Whoever drives
// much too fast on a campus street near one gets blue lights behind, is steered to the right-hand kerb, waits a few
// seconds, hears a friendly line and drives on. Nothing is lost. Rules and steering: src/core/patrol.js.
//   roam -> follow (blue lights; the player steers, after a moment at 20 mph) -> pull (input.state.auto steers
//   to the kerb) -> hold -> leave -> roam
// A stop that has begun always ends at the side of the road: the patrol car may come from anywhere, so as long as nobody
// sees it, it skips the way round (comeUp). No place at the kerb for too long: the car stops where it is.
// stop() is the only way out and puts everything back. input.state.auto lasts one frame, so if this module fails in any
// way, the player has the car back in the next frame.
//   ctx.gtpd = { state, cooldown, cop, spot, here, rest(s), force() } for tests.
import { createNotice, inBox, mayGoOn, mayStop, onWay, place, pullOver, roadIndex, wayAhead } from '../core/patrol.js';

const NEAR = 90;                         // m: a patrol car notices that far
const SLOW = 1.5, PULL = 2.5, LATE = 14, PULL_MAX = 18, WAIT = 10;   // s of blue lights until: the car slows down, it looks for the kerb, it stops anywhere; s for the way to the kerb, and for the patrol car to arrive
const CRAWL = 9;                         // m/s while it looks for the kerb
const HOLD = 7, HOLD_FIRST = 9, REST = 240, REST_SHORT = 60;   // s
const STAND = 12.6, STEP = 3, LONG = 40; // m between the middles of the two cars at rest; the trail: a point every 3 m, 40 of them
const WRECK = { hw: 0.86, grip: 7, brake: 6 };
const LINES = [
  (s, l) => `Hi there. ${s} is a ${l} mph street. A little slower, please.`,
  () => 'Lots of people cross here between classes. Thanks for slowing down.',
  () => 'Nice car! Save the top speed for the autocross.',
  () => 'No ticket today. Watch out for scooters.',
  (s) => `Wreck 'em on the field, not on ${s}.`,
  (s, l) => `The sign says ${l}. Your car says otherwise. Easy on the right pedal.`,
  () => 'Squirrels have the right of way here. So do freshmen.',
  () => 'Late for class? It starts without tire marks, too.',
  () => 'Seat belt on, eyes up. Have a good one.',
  (s) => `${s} is prettier at half the speed. Take a look around.`,
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

export function create(ctx) {
  const { avatar: A, collide, input, ui } = ctx, V = ctx.teamVehicles, tr = ctx.npcs.traffic, notice = createNotice();
  let ix = roadIndex(ctx.world.roads);
  ctx.on('region', ({ world }) => { ix = roadIndex(world.roads); });   // downtown has come: its streets are in it
  tr.beat = inBox;

  // ---- the two cars as drawn
  // The shine of the blue lights: a halo at each lamp and a pool on the road, all children of the car they are on.
  const { THREE } = ctx, shine = new THREE.Group();
  const LAMPS = [[0.34, 0.71, -2.5], [0.12, 0.61, -2.5], [0.98, 0.91, -1.49], [0.98, 0.91, 1.55], [0.66, 1.4, 1.5]], BAR = [[0.5, 1.83, 0.15], [0.22, 1.83, 0.15], [0.2, 0.9, -2.78], [0.56, 1.24, 2.5]];
  const cv = document.createElement('canvas'), pen = cv.getContext('2d');
  cv.width = cv.height = 64;
  const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [t, a] of [[0, 1], [0.12, 0.75], [0.35, 0.22], [0.7, 0.05], [1, 0]]) fade.addColorStop(t, `rgba(255,255,255,${a})`);
  pen.fillStyle = fade; pen.fillRect(0, 0, 64, 64);
  const soft = { map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false };
  const both = (pts) => new Float32Array(pts.flatMap(([x, y, z]) => [x, y, z, -x, y, z]));
  const halos = [LAMPS, BAR].map((pts) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(both(pts), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pts.length * 6), 3));
    const o = new THREE.Points(g, new THREE.PointsMaterial({ ...soft, size: 1.5 }));
    shine.add(o);
    return o;
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...soft, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10 }));
  pool.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12), 3));
  pool.position.y = 0.12; shine.add(pool);
  function beat(right) {   // in step with the lamps in the shader of team_vehicles.js: left and right in turn, each 1.5 times a second
    if (ui.reducedMotion) return 0.6;
    const s = clamp((0.15 + 0.5 * Math.sin(ctx.U.uTime.value * 9.42 + (right ? Math.PI : 0))) / 0.3, 0, 1);
    return 0.1 + 0.9 * s * s * (3 - 2 * s);
  }
  // The blue lights on the edges of the picture while a stop lasts, so that nobody misses it: in step with the lamps, never
  // dark in between, half as strong once the car stands.
  const glow = document.createElement('div'), sides = ['0%', '100%'].map((x) => {
    const el = glow.appendChild(document.createElement('i'));
    el.style.cssText = `position:absolute;inset:0;background:radial-gradient(42% 95% at ${x} 60%,rgba(40,120,255,.95),rgba(28,96,255,.42) 40%,transparent)`;
    return el;
  });
  glow.setAttribute('aria-hidden', 'true');
  glow.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s;z-index:-1';
  document.getElementById('ui').prepend(glow);
  function shineIn() {
    const k = !S.blue || ctx.state !== 'play' ? 0 : S.state === 'hold' || S.state === 'leave' ? 0.5 : 1;
    if (+glow.style.opacity !== k) glow.style.opacity = k;
    if (k) sides.forEach((el, i) => { el.style.opacity = 0.3 + 0.7 * beat(i === 1); });
  }
  function light(i) {
    const R = beat(true), L = beat(false), night = ctx.U.uNight.value, paint = (o, m) => { const C = o.geometry.attributes.color, P = o.geometry.attributes.position; for (let n = 0; n < C.count; n++) { const v = (P.getX(n) > 0 ? R : L) * m; C.setXYZ(n, 0.1 * v, 0.28 * v, v); } C.needsUpdate = true; };
    halos.forEach((o, n) => { o.visible = n === i; }); paint(halos[i], 1); paint(pool, 0.1 + 0.4 * night);
  }
  const looks = ['gtpd', 'gtpd_suv'].map((key) => {
    const o = V.makeVisual(key), r = { v: 0, turn: 0, night: 0, brake: 0, blue: 0, steer: () => r.turn };
    o.name = key; o.rotation.order = 'YXZ'; o.visible = false;
    ctx.scene.add(o); ctx.castShadow(o);
    return { o, r, yaw: 0 };
  });
  function draw(dt) {
    const p = ctx.camera.position, own = V.blue && V.state('gtpd');   // the player's own patrol car, after its horn
    if (own) { if (shine.parent !== ctx.scene) ctx.scene.add(shine); shine.position.set(own.x, own.y, own.z); shine.rotation.set(own.pitch, -own.yaw, own.roll, 'YXZ'); light(0); } else if (shine.parent === ctx.scene) ctx.scene.remove(shine);
    looks.forEach((L, i) => {
      const c = tr.list.find((e) => e.on && e.cop === i + 1);
      L.o.visible = !!c && (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 260 * 260;
      if (!c) return;
      L.o.position.set(c.x, c.y, c.z); L.o.rotation.set(c.pitch, -c.yaw, -c.roll);
      const { r } = L, w = dt > 0 ? wrap(c.yaw - L.yaw) / dt : 0;
      L.yaw = c.yaw; r.v = c.v; r.brake = c.brake; r.night = ctx.U.uNight.value > 0.2 ? 1 : 0; r.blue = c === S.cop && S.blue ? 1 : 0;
      r.turn += (clamp(Math.atan2(3 * w, Math.max(c.v, 2)), -0.5, 0.5) - r.turn) * (1 - Math.exp(-8 * dt));
      L.o.userData.animate(dt, r);
      if (r.blue) { if (shine.parent !== L.o) { L.o.add(shine); shine.position.set(0, 0, 0); shine.rotation.set(0, 0, 0); } light(i); } else if (shine.parent === L.o) L.o.remove(shine);
    });
  }

  // ---- the player's car
  const me = { x: 0, y: 0, z: 0, yaw: 0, v: 0, hw: 0, grip: 0, brake: 0, off: 0 };
  function car() {   // null: not in a car that can be stopped
    if (A.mode === 'wreck') { const w = ctx.wreck; return Object.assign(me, WRECK, { x: w.pos.x, y: w.pos.y, z: w.pos.z, yaw: w.yaw, v: w.speed }); }
    const d = A.mode.startsWith('veh:') && V.list.find((e) => e.key === A.mode.slice(4));
    if (!d) return null;
    const s = V.state(d.key);
    return Object.assign(me, { x: s.x, y: s.y, z: s.z, yaw: s.yaw, v: s.vf, hw: d.hw, grip: d.h.grip, brake: d.h.brake });
  }
  let since = 0, airT = 0;
  const now = (c) => ({
    play: ctx.state === 'play', inside: !!ctx.inside, car: c, police: A.mode === 'veh:gtpd', activity: !!ctx.activity,
    party: !!(ctx.party?.mine || ctx.party?.playing || ctx.party?.starting), riders: ctx.multiplayer?.passengers || 0,
    air: airT > 0.7, on: ui.trafficStops !== false && ctx.quality.traffic && (!S.cop || (S.cop.on && S.cop.own)), since,
  });

  // ---- a stop
  const S = { state: 'roam', t: 0, cop: null, blue: false, way: null, spot: null, still: 0, lost: 0, here: false, turn: -1, long: HOLD, street: '', mph: 0, why: '' }, auto = { x: 0, y: 0, hold: false };
  const go = (state) => { S.state = state; S.t = 0; };
  const sees = (c, x, z, y) => collide.segmentHit(c.x, c.y + 1.2, c.z, x, y + 1.2, z) >= 1;
  function street(c) {   // where the car drives, or null: not on a street, or on one that passes above or below it
    const at = ix.nearest(c.x, c.z, c.yaw);
    return at && Math.abs(c.y - (at.s.r.bridge ? c.y : ctx.heightAt(c.x, c.z))) < 2.5 ? at : null;
  }
  let siren = null;
  function wail() {
    const ac = ctx.audio.ac;
    if (!ac) return;
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1800;
    o.frequency.setValueAtTime(650, t); o.frequency.linearRampToValueAtTime(1400, t + 1.1); o.frequency.linearRampToValueAtTime(650, t + 2.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.028, t + 0.15); g.gain.setValueAtTime(0.028, t + 2.1); g.gain.linearRampToValueAtTime(0.0001, t + 2.5);
    o.connect(f).connect(g).connect(ctx.audio.out); o.start(t); o.stop(t + 2.6);
    siren = { g, t: ac.currentTime + 2.5 };
  }
  const hush = () => { if (siren && ctx.audio.ac.currentTime < siren.t) siren.g.gain.cancelScheduledValues(0), siren.g.gain.setTargetAtTime(0, ctx.audio.ac.currentTime, 0.05); siren = null; };
  const driven = () => S.state === 'pull' || S.state === 'hold' || (S.state === 'follow' && S.t > SLOW);   // the game has the pedals
  // The panel: what happens, and why. While the game drives, the keys and buttons for driving are out of the way (ui/style.js).
  function tell(what, text) {
    const el = document.createElement('i');
    el.textContent = text;   // a street name from the map is text, not markup
    ui.panel('gtpd', `<div class="rb-k">GT Police</div>${what ? `<b style="font-size:15px">${what}</b>` : ''}<div style="max-width:260px;margin-top:4px">${el.innerHTML}</div>`, driven() ? 'rb-noexit rb-driven' : '');
  }
  function begin(cop, c, at) {
    tr.take(cop);
    S.street = at?.s.r.name.replace(/ (Northwest|Northeast|Southwest|Southeast)$/, '') || 'this street'; S.mph = at?.s.mph || 25;
    S.why = `Too fast: ${Math.round(Math.abs(c.v) * 2.237)} mph in a ${S.mph} zone.`;
    S.cop = cop; S.blue = true; S.way = S.spot = null; S.lost = 0; S.here = false;
    near = -1;
    go('follow'); wail(); tell('Blue lights behind you', S.why);
    ui.toast('Blue lights behind you: GT Police', 3000);
  }
  // The end of every stop, whatever the reason: the player has the keys, the patrol car is traffic again. rest: s of peace.
  function stop(rest) {
    if (S.state === 'roam') return;
    free();
    const c = S.cop;
    S.cop = null; S.blue = false;
    go('roam'); notice.rest(Math.max(rest, notice.pause)); hush();
    ctx.markers.delete('gtpd');
    if (c?.on) tr.rejoin(c);
  }
  function free() {
    input.state.auto = null;
    if (ctx.wreck) ctx.wreck.noExit = false;
    V.noExit = false;
    ui.panel('gtpd', null);
  }
  for (const e of ['teleport', 'modeChange']) ctx.on(e, () => { since = 0; trail.length = 0; stop(REST_SHORT); });
  ctx.on('state', ({ from, to }) => { if (to === 'title') stop(0); if (from === 'title' || from === 'loading') since = 0; });

  // Nothing stands at (x, z): no wall, post, tree or parked car. stand: a place to stop, so no traffic either, and the kerb is
  // really beside it, not the next lane of a wider road.
  const at3 = ctx.avatar.pos.clone();
  function clear(x, z, yaw, stand) {
    const gy = collide.groundAt(x, z, me.y + 1.5), fx = Math.sin(yaw), fz = -Math.cos(yaw);
    if (Math.abs(gy - me.y) > 8) return false;
    for (const d of [-1.3, 1.3]) {
      at3.set(x + fx * d, gy + 0.3, z + fz * d);
      if (collide.resolve(at3, me.hw, 1.2) || ctx.wreck?.pushOut(at3, me.hw)) return false;
    }
    const k = me.hw + 2.4;
    return !stand || (!ix.paved(x - fz * k, z + fx * k) && !tr.list.some((c) => c.on && !c.own && (c.x - x) ** 2 + (c.z - z) ** 2 < 25));
  }
  // The speed car c may have because of the traffic in front of it.
  function room(c, own) {
    const fx = Math.sin(c.yaw), fz = -Math.cos(c.yaw);
    let v = 99;
    for (const e of tr.list) {
      if (!e.on || e.own) continue;
      const dx = e.x - c.x, dz = e.z - c.z, d = dx * fx + dz * fz;
      if (d < 0 || d > 60 || Math.abs(dz * fx - dx * fz) > 2) continue;
      if (own && d < 30 && !tr.seen(e.x, e.y, e.z)) { e.on = false; continue; }   // nobody looks: the patrol car gets through
      v = Math.min(v, Math.sqrt(Math.max(0, e.v * Math.cos(e.yaw - c.yaw)) ** 2 + 10 * Math.max(0, d - 7)));
    }
    return v;
  }
  function pull(c, at) {   // to the kerb, if there is a place for it
    me.off = at.off;
    S.way = wayAhead(at); S.spot = place(me, S.way, clear);
    if (!S.spot) return;
    S.still = 0;
    go('pull'); tell('Pulling over', `${S.why} Your car stops by itself, and you drive on in a moment.`);
  }
  let line = Math.floor(Math.random() * LINES.length);
  function hold() { S.turn = -1; go('hold'); tell('Pulled over', `${S.why} You can drive on in a moment.`); }
  function speak() {   // the patrol car stands behind: now the wait begins
    const first = !ctx.save.get('gtpd', null);
    if (first) ctx.save.set('gtpd', { told: true });
    S.long = first ? HOLD_FIRST : HOLD; S.here = true; S.t = 0;
    tell('', LINES[line = (line + 1) % LINES.length](S.street, S.mph));
  }

  // ---- the patrol car behind the player: along the way the player drove, as a car with a turning circle
  const trail = [];
  let near = -1;   // the point of the trail it drives to
  function remember(c) {
    const l = trail[trail.length - 1];
    if (l && (c.x - l[0]) ** 2 + (c.z - l[1]) ** 2 < STEP * STEP) return;
    trail.push([c.x, c.z, c.y]);
    if (trail.length > LONG) { trail.shift(); if (near > 0) near--; }
  }
  // From a side street or the other lane nobody catches a fast car. So while neither it nor the place is in the picture, it is
  // on the player's trail, 30 m back.
  function comeUp(c, p) {
    const i = trail.length - 11, dx = c.x - p.x, dz = c.z - p.z;
    if (i < 0 || (Math.hypot(dx, dz) < 45 && dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < -8 && Math.abs(wrap(c.yaw - p.yaw)) < 0.8)) return;
    const [x, z, y] = trail[i], [nx, nz] = trail[i + 1];
    if (tr.seen(c.x, c.y, c.z) || tr.seen(x, y, z)) return;
    Object.assign(c, { x, z, y, yaw: Math.atan2(nx - x, z - nz), v: Math.max(Math.abs(p.v), 6), pitch: 0, roll: 0 });
    near = i + 1;
  }
  function chase(c, p, dt) {
    if (!S.here) comeUp(c, p);
    if (Math.abs(p.v) > 3 && (c.x - p.x) * Math.sin(p.yaw) - (c.z - p.z) * Math.cos(p.yaw) > 2) {   // the player is still to come past: it waits
      c.v = Math.max(0, c.v - 9 * dt); c.brake = 1; near = -1;
      c.x += Math.sin(c.yaw) * c.v * dt; c.z -= Math.cos(c.yaw) * c.v * dt;
      return stand(c, dt);
    }
    if (near < 0) {   // the nearest point it can see
      let best = Infinity;
      trail.forEach(([x, z], i) => { const d = (x - c.x) ** 2 + (z - c.z) ** 2; if (d < best && sees(c, x, z, p.y)) { best = d; near = i; } });
      if (near < 0) near = trail.length - 1;
    }
    const reach = 5 + 0.4 * c.v;
    while (near < trail.length - 1 && Math.hypot(trail[near][0] - c.x, trail[near][1] - c.z) < reach) near++;
    const end = near >= trail.length - 1, [tx, tz] = end ? [p.x, p.z] : trail[near], gap = Math.hypot(p.x - c.x, p.z - c.z);
    const a = wrap(Math.atan2(tx - c.x, c.z - tz) - c.yaw), d = Math.max(4, Math.hypot(tx - c.x, tz - c.z)), k = clamp((2 * Math.sin(clamp(a, -1.57, 1.57))) / d, -1 / 5.5, 1 / 5.5);
    const left = gap - STAND, b = Math.abs(p.v);
    let vt = left < 0.3 ? 0 : Math.min(45, Math.sqrt(b * b + 2 * 5 * left), b + 0.8 * left + 0.3);
    if (Math.abs(a) > 0.5) vt = Math.min(vt, 7);
    if (S.state !== 'hold' || S.t < 4) vt = Math.min(vt, room(c, true));   // it does not wait in a queue for ever
    c.brake = vt < c.v - 0.3 || c.v < 0.1 ? 1 : 0;
    c.v = Math.max(0, c.v + clamp(vt - c.v, -9 * dt, 6 * dt));
    c.yaw = wrap(c.yaw + c.v * k * dt);
    c.x += Math.sin(c.yaw) * c.v * dt; c.z -= Math.cos(c.yaw) * c.v * dt;
    const dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz);
    if (l < 5.4 && l > 0.1) { c.x = p.x + (dx / l) * 5.4; c.z = p.z + (dz / l) * 5.4; c.v = 0; }   // the player ran into something: never into the player
    stand(c, dt);
  }
  // No wall and no tree is driven through, and the car lies on its four wheels.
  const gw = [0, 0, 0, 0];
  function stand(c, dt) {
    const fx = Math.sin(c.yaw), fz = -Math.cos(c.yaw);
    if (c.v > 0.1) for (const d of [1.3, -1.3]) {
      const x = c.x + fx * d, z = c.z + fz * d;
      at3.set(x, Math.max(c.y, collide.groundAt(x + fx * Math.sign(d), z + fz * Math.sign(d), c.y + 0.3, 0.45)) + 0.4, z);   // the ground it drives up to, so no bridge end is a wall
      if (!(collide.resolve(at3, 0.9, 1.1) | (ctx.wreck?.pushOut(at3, 0.9) || 0))) continue;
      c.x += at3.x - x; c.z += at3.z - z; c.v *= 0.9;
    }
    for (let i = 0; i < 4; i++) {
      const f = i < 2 ? 1.49 : -1.49, s = i % 2 ? 0.8 : -0.8, x = c.x + fx * f - fz * s, z = c.z + fz * f + fx * s, g = collide.groundAt(x, z, c.y + 0.3, 0.45);
      gw[i] = g === ctx.heightAt(x, z) ? g + 0.05 : g;   // the streets lie 5 cm over the ground
    }
    const y = (gw[0] + gw[1] + gw[2] + gw[3]) / 4, k = 1 - Math.exp(-14 * dt);
    c.y += (y - c.y) * k;
    c.pitch += (clamp(Math.atan2((gw[0] + gw[1] - gw[2] - gw[3]) / 2, 2.98), -0.3, 0.3) - c.pitch) * k;
    c.roll += (clamp(Math.atan2((gw[0] + gw[2] - gw[1] - gw[3]) / 2, 1.6), -0.15, 0.15) - c.roll) * k;
  }

  // The view turns by itself at the start of a wait and of the way on; the mouse has it back after 1.5 s.
  function swing(yaw, t, dt) { if (t < 1.5 && !ui.reducedMotion) A.camYaw = wrap(A.camYaw + wrap(yaw - A.camYaw) * (1 - Math.exp(-4 * dt))); }

  let lookT = 0, broken = false;
  function step(dt) {
    const c = car(), o = now(c);
    since += dt;
    airT = c && c.y - collide.groundAt(c.x, c.z, c.y + 0.3) > 0.5 ? airT + dt : 0;
    if (c) remember(c); else trail.length = 0;
    if (S.state === 'roam') {
      if ((lookT += dt) < 0.1) return;
      const at = c && mayStop(o) ? street(c) : null, hit = notice.tick(lookT, c ? Math.abs(c.v) * 2.237 : 0, at ? at.s.mph : 0);
      lookT = 0;
      if (!hit || !at) return;
      let best = NEAR, cop = null;
      for (const e of tr.list) {
        if (!e.on || !e.cop || e.own) continue;
        const dx = e.x - c.x, dz = e.z - c.z, d = Math.hypot(dx, dz);
        if (d < best && dx * Math.sin(c.yaw) - dz * Math.cos(c.yaw) < 15 && Math.abs(e.y - c.y) < 12 && sees(e, c.x, c.z, c.y)) { best = d; cop = e; }
      }
      if (cop) begin(cop, c, at);
      return;
    }
    if (!mayGoOn(o)) { if (o.play && o.car && (o.air || !S.cop.on)) ui.toast('GT Police drives on', 2200); return stop(REST_SHORT); }
    S.t += dt;
    const p = S.cop;
    chase(p, c, dt);
    ctx.markers.set('gtpd', { x: p.x, z: p.z, label: 'GT Police', color: '#5B8CFF', kind: 'pin' });
    const v = Math.abs(c.v), gap = Math.hypot(p.x - c.x, p.z - c.z);
    if (S.state === 'follow') {
      const at = street(c), was = S.t - dt;
      if (was <= SLOW && S.t > SLOW) tell('Blue lights behind you', `${S.why} Your car slows down by itself.`);
      S.lost = at ? 0 : S.lost + dt;
      if (S.t > PULL) {
        if (v < 1) hold(); else if (at && S.t < LATE && Math.floor(was * 5) !== Math.floor(S.t * 5)) pull(c, at);
      }
      const end = S.t > LATE || S.lost > 1.5 || input.held('back');   // no place, off the street, or the player brakes: it stops here
      auto.x = null; auto.hold = end && v < 3; auto.y = end ? (v < 3 ? 0 : -0.8) : clamp(0.25 * (Math.min(CRAWL, room(c)) - v), v < 1 ? 0 : -0.7, 0.4);
    } else if (S.state === 'pull') {
      pullOver(c, S.way, S.spot, auto);
      if (!auto.hold) {   // not into the car in front
        const free = room(c);
        auto.y = Math.min(auto.y, clamp(0.5 * (free - v), -0.8, 0.4));
        if (free < 0.5 && v < 3) { auto.y = 0; auto.hold = true; }
      }
      S.still = v < 0.4 ? S.still + dt : 0;
      if (S.still > 0.5) hold(); else if (S.t > PULL_MAX) { go('follow'); S.t = LATE; }
    } else if (S.state === 'hold') {
      auto.x = auto.y = 0; auto.hold = true;
      if (!S.here && ((p.v < 0.3 && gap < STAND + 4) || S.t > WAIT)) speak();
      if (S.here || gap < 25) S.turn = Math.max(0, S.turn + dt);
      if (S.turn >= 0) swing(c.yaw + Math.PI + (ctx.camera.aspect < 1 ? 0.3 : 0.62), S.turn, dt);   // back at the two cars, from the kerb side
      if (S.here && S.t > S.long) { free(); go('leave'); ui.toast('Drive safe!', 2200); notice.rest(REST); return; }
    } else { swing(c.yaw, S.t, dt); if (S.t > 2) return stop(REST); }
    if (driven()) { input.state.auto = auto; V.noExit = true; if (ctx.wreck) ctx.wreck.noExit = true; }
  }
  function update(dt) {
    if (broken) return;
    try {
      const q = ctx.quality, ready = looks.every((L) => L.o.geometry.index);
      tr.cops = !ready || !q.traffic ? 0 : q.detail >= 0.9 && !ctx.isTouch ? 2 : 1;
      if (ctx.state === 'play' && dt > 0) {
        step(dt);
        for (const c of tr.list) if (c.on && c.own && c !== S.cop) tr.rejoin(c);   // one that stood beside the street
      }
      draw(dt); shineIn();
    } catch (e) {   // never with the player's car in hand
      broken = true; tr.cops = 0;
      try { stop(0); } catch { free(); }
      for (const c of tr.list) if (c.cop) c.on = c.own = false;
      for (const L of looks) L.o.visible = false;
      glow.remove();
      ctx.report('gtpd', e);
    }
  }
  ctx.gtpd = {
    get state() { return S.state; }, get cooldown() { return notice.pause; }, get cop() { return S.cop; }, get spot() { return S.spot; }, get here() { return S.here; }, rest: (t) => { notice.rest(t); },
    force() {   // tests: a patrol car right behind, now
      const c = car();
      if (!c || S.state !== 'roam' || !mayGoOn(now(c))) return false;
      const p = tr.list.find((e) => e.on && e.cop) || tr.list[0], [x, z] = trail[Math.max(0, trail.length - 9)] || [c.x, c.z];
      p.on = true; p.cop ||= 1; p.half = 2.37; p.type = 1; p.x = x; p.z = z; p.y = c.y; p.yaw = c.yaw; p.v = Math.abs(c.v); p.pitch = p.roll = 0;
      begin(p, c, street(c));
      return true;
    },
  };
  return { update };
}
