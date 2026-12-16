// Flying the hangar's aircraft (a later chunk: ui.js loads it on the first pick, multiplayer.js on the first one it sees).
// Only at the airport: picked from the hotbar, the aircraft stands on the ground facing the view when the runway ahead is clear (300 m; the SR22 and
// the Baron more: runway()), else it starts in the air, 150 m up at 70 kt (1.3 times its stall speed if more). W / S pitch, A / D bank (the rudder follows), Shift (POWER +
// on a phone) more power, X less, Space brakes, G flaps (the Cub has none: no FLAPS button). The Baron's gear goes up and down
// by itself (flight.js gearAuto); a touchdown with it not down stops it there. The SR22's parachute (CAPS) brings the whole
// aircraft down. The keys and the stick go through assist.js first: let go holds the climb and levels the wings.
// The walk slot gets out once stopped on the ground; in the air below CHUTE_MAX you bail out under a parachute you steer
// (chute.js: A / D turn, W faster, S brakes) while the aircraft goes home; the SR22's CAPS drifts with W A S D. A wall, or a
// touchdown sinking faster than 3 m/s or banked, stops it there and you step out. Below HIGH it meets walls; near the edge of the map (at the airport: of its rectangle, ctx.area), unless the
// player banks, it turns back by itself in a held-up turn. The flight model is flight.js (per type, from club.md).
//   ctx.planes = { list, got (Set of ids), pick(id), getOut() -> true once on foot, makeVisual(id), state() }
//   mode 'plane:<id>'; save key 'planes' = { got: [ids] } (written by the hangar, interiors/flying_club.js)
import * as THREE from 'three';
import { FLEET, owned } from './fleet.js';
import { makePlane, makeFar, planeMaterial, propMesh, foldGear } from './models.js';
import { fit, state, step, gearAuto, KT, TYPES } from './flight.js';
import { assist } from './assist.js';
import { glide, hint } from './chute.js';
import { leave } from '../core/reap.js';
import { CHUTE_MAX } from '../ui/controls.js';

const HIGH = 450, HC = 1.25, PARK = 'planes:parked', DT = 1 / 60;
const HANGAR = { x: -2979, z: 13454.4 };   // where an unused aircraft goes back to (reap.js)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
let loading = null;
// A tail wheel aircraft pitches about its main wheels (model z zm), not about the pivot HC over its centre of gravity: where the
// pivot goes so the wheels stay put, [up, aft] for a pitch th.
const sit = (th, zm) => [zm * Math.sin(th) - HC * (1 - Math.cos(th)), zm * (1 - Math.cos(th)) + HC * Math.sin(th)];

export function load(ctx) { return (loading ??= Promise.resolve().then(() => init(ctx))); }

function init(ctx) {
  const { collide, input, avatar: A, look } = ctx, au = ctx.audio, touch = () => input.state.touch;
  const mat = planeMaterial(look), byId = new Map(FLEET.map((p, i) => [p.id, { ...p, row: i }])), models = new Map();
  const model = (id) => { if (!models.has(id)) { const p = byId.get(id); models.set(id, { ...makePlane(p.type, p.row), far: makeFar(p.type) }); } return models.get(id); };
  const got = new Set(owned(ctx.save));
  ctx.on('planes:collect', ({ id }) => { if (byId.has(id)) got.add(id); });

  // ---------------------------------------------------------------- the one aircraft out of the hangar
  const root = new THREE.Group(), pivot = new THREE.Group();
  root.name = 'planes'; root.visible = false;
  pivot.position.y = HC; pivot.rotation.order = 'YXZ';
  root.add(pivot);
  ctx.addLayer('planes', root);
  let D = null;   // { p, P (fit), s (flight state), body, prop, gy, parked }
  function show(id) {
    if (D?.p.id === id) return D;
    if (D) { home(); pivot.remove(D.body); if (D.geo !== D.m.body) D.geo.dispose(); }   // one aircraft out at a time
    const p = byId.get(id), m = model(id), geo = m.gear ? m.body.clone() : m.body, body = new THREE.Mesh(geo, mat), prop = propMesh(m, mat);
    body.position.y = -HC; pivot.position.set(0, HC, 0);
    body.add(prop); pivot.add(body);
    ctx.castShadow(body); ctx.castShadow(prop);
    D = { p, P: fit(p.type), s: state(), body, prop, m, geo, gy: 0, parked: false, spin: 0, ang: 0, gearK: 1, gearWant: 1 };
    return D;
  }
  function pose() {
    const s = D.s;
    root.position.set(s.x, s.y, s.z);
    pivot.rotation.set(s.pitch, -s.yaw, -s.roll, 'YXZ');
    if (D.P.T.td) { const [up, aft] = sit(clamp(s.pitch, -0.3, 0.3), D.m.dims.wheelZ); pivot.position.set(-Math.sin(s.yaw) * aft, HC + up, Math.cos(s.yaw) * aft); }
    if (Math.abs(s.gear - D.gearK) > 0.002) { foldGear(D.m, D.geo, 1 - s.gear); D.gearK = s.gear; }
  }
  function home() {   // back in the hangar (unused, or bailed out of)
    if (!D) return;
    root.visible = false; D.parked = false;
    collide.remove(PARK); ctx.interact.remove('pl:board');
  }
  const aboard = () => !!D && A.mode === `plane:${D.p.id}`;
  const walking = () => A.mode === 'walk';
  const boardPos = new THREE.Vector3();
  // The door, k m left of the centre line: a high wing's under the wing, beside the cabin; a low wing (the SR22, the Baron:
  // wing at 0.7-1.2 m, out to 5.8 m) is stepped off at its trailing edge, so the spot is 2.2 m further aft, behind it.
  const low = () => D.m.dims.tie[1] < 1.2;
  const door = (out, k) => { const s = D.s, aft = low() ? 2.2 : 0; return out.set(s.x - Math.cos(s.yaw) * k - Math.sin(s.yaw) * aft, s.y, s.z - Math.sin(s.yaw) * k + Math.cos(s.yaw) * aft); };
  function park() {
    const s = D.s, fx = Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    D.parked = true;
    collide.remove(PARK);
    collide.addBox(s.x + fx * 0.6, s.z + fz * 0.6, 0.62, 4.2, -s.yaw, { top: s.y + 2.1, bottom: s.y - 1, id: PARK, walkable: false });
    if (low()) collide.addBox(s.x - fx * 0.3, s.z - fz * 0.3, D.m.dims.span / 2, 1.3, -s.yaw, { top: s.y + 1.3, bottom: s.y + 0.4, id: PARK, walkable: false });   // the wing
    door(boardPos, 1.6);
    ctx.interact.add({ id: 'pl:board', pos: boardPos, r: 2.6, label: `Board ${D.p.tail}`, when: walking, use: () => pick(D.p.id, true) });
  }
  leave({ pos: root.position, home: HANGAR, out: () => !!D && D.parked && !aboard(), back: home });

  // ---------------------------------------------------------------- picking, getting out
  // The runway it needs: the Skyhawk and the Cub lift off within 300 m; the SR22 and the Baron get 1.3 times their POH ground
  // roll (out/planes4/sim4.mjs rolls 1.09 times it at sea level, about 5% more at campus height): 429 and 544 m.
  const runway = (T) => (T.to > 1000 ? 0.3048 * 1.3 * T.to : 300);
  function clearAhead(x, y, z, yaw, L) {   // L m of runway: no walls for the fuselage and the wing tips, ground no higher than the wheels
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = Math.sin(yaw);
    for (const o of [0, -5.6, 5.6]) for (const h of o ? [2.0] : [0.6, 1.6]) {
      if (collide.segmentHit(x + rx * o, y + h, z + rz * o, x + rx * o + fx * L, y + h, z + rz * o + fz * L) < 1) return false;
    }
    for (let d = 20; d <= L; d += 20) if (ctx.heightAt(x + fx * d, z + fz * d) > y + 3) return false;
    return !collide.shapesAt(x, z).some((q) => q.bottom > y + 0.05 && q.bottom < y + 3.2);
  }
  function pick(id, here = false) {
    if (!byId.has(id)) return;
    if (!got.has(id)) { ctx.ui.toast('Add it to your garage in the airport hangar first.'); return; }
    if (ctx.area?.key !== 'airport') { ctx.ui.toast('The aircraft fly only at the airport.'); return; }   // (fleet.js usable: off the hotbar elsewhere)
    const mode = `plane:${id}`;
    if (A.mode === mode) return;
    if (ctx.activity && !ctx.activity.allow?.includes(mode)) { ctx.ui.toast(ctx.activity.why || `Finish ${ctx.activity.name} first`); return; }   // (the airport lets it out)
    if (A.mode !== 'walk') { ctx.ui.toast('Leave your current vehicle first.'); return; }
    if (!(here && D?.p.id === id && D.parked)) {
      const R = show(id), s = R.s, yaw = A.camYaw, g = collide.groundAt(A.pos.x, A.pos.z, A.pos.y + 0.3);
      Object.assign(s, state({ x: A.pos.x, y: g, z: A.pos.z, yaw, pitch: R.P.T.td || 0 }));
      R.gearWant = 1;
      if (clearAhead(A.pos.x, g, A.pos.z, yaw, runway(R.P.T))) ctx.ui.toast(`${R.p.tail} lined up · ${touch() ? 'POWER +' : 'Shift'} for power, ${touch() ? 'stick down' : 'S'} at ${R.P.T.vr} kt to lift off`, 3200);
      else {   // no runway here: an air start
        const v = Math.max(70, 1.3 * R.P.T.vs[0]) * KT;
        Object.assign(s, { y: Math.max(g, ctx.heightAt(A.pos.x, A.pos.z)) + 150, ground: false, vx: Math.sin(yaw) * v, vz: -Math.cos(yaw) * v, thr: 0.75, pitch: 0.03, gear: R.P.dCDg ? 0 : 1 });
        R.gearWant = s.gear;
        ctx.ui.toast(`${R.p.tail}: no clear runway here, so you start in the air`, 2600);
      }
      R.thr = s.thr; R.flapSet = 0; R.gy = g; root.visible = true;
      pose();
    }
    A.setMode(mode);
  }
  function getOut() {
    if (!aboard()) return true;
    const s = D.s, v = Math.hypot(s.vx, s.vy, s.vz);
    if (s.ground && v < 1) { A.setMode('walk'); return true; }
    if (s.ground) { ctx.ui.toast(`Stop first: ${touch() ? 'BRAKE' : 'Space'} brakes`, 1800); return false; }
    if (D.bail) { ctx.ui.toast('Hang on: landing under the parachute.', 1800); return false; }
    if (s.y - D.gy > CHUTE_MAX) { ctx.ui.toast(`Too high to bail out: get below ${CHUTE_MAX} m`, 2200); return false; }
    const caps = !!D.P.T.caps;   // the SR22: the whole aircraft comes down under its parachute, at most 140 kt to pull it
    if (caps && v > 140 * KT) { ctx.ui.toast('Too fast for the parachute: slow below 140 kt', 2200); return false; }
    // bail out: the aircraft goes home, you float down (update -> drop) and are on foot on landing
    D.bail = true; D.caps = caps; s.thr = D.thr = 0;
    if (!caps) { root.visible = false; A.object.visible = true; s.roll = 0; }
    if (!canopy) { canopy = chute(); canopy.name = 'planes:chute'; ctx.addLayer('planes:chute', canopy); }
    canopy.visible = true; canopy.position.copy(A.pos); canopy.scale.setScalar(caps ? 2.4 : 1); ctx.camera.up.set(0, 1, 0);
    ctx.emit('ui:buttons', { owner: 'plane', buttons: [] }); ctx.ui.panel('plane', null); soundStop();
    ctx.ui.toast(`${caps ? 'You pull the parachute: the whole aircraft floats down' : 'You bail out: the parachute opens'} · ${hint(touch(), caps)}`, 3500);
    return false;
  }
  let canopy = null, chuteGeo = null, chuteMat = null;
  function chute() {   // a gold canopy (over the player, over the SR22, over another player's SR22): one draw call while it is out
    chuteGeo ??= new THREE.SphereGeometry(3, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2.6).translate(0, 4.2, 0);
    chuteMat ??= look.litMaterial({ side: THREE.DoubleSide, uniforms: { uC: { value: look.linV('#EAAA00') } }, fragmentPars: 'uniform vec3 uC;', fragmentMain: 'albedo = uC;' });
    return new THREE.Mesh(chuteGeo, chuteMat);
  }
  const _v = new THREE.Vector3();
  function drop(dt) {   // under the parachute, steered (chute.js), on foot on the ground
    const s = D.s, m = input.move, x0 = s.x, y0 = s.y, z0 = s.z;
    // the flare is for the ground below or 1.5 s ahead, whichever is higher: a roof edge it glides onto too
    glide(s, _v.set(s.vx, s.vy, s.vz), m.x, m.y, s.y - Math.max(D.gy, groundBelow(s.x + s.vx * 1.5, s.z + s.vz * 1.5, s.y)), dt, D.caps);
    s.vx = _v.x; s.vy = _v.y; s.vz = _v.z;
    s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt;
    const T = ctx.area || ctx.terrain;
    if (T) { s.x = clamp(s.x, T.x0 + 30, T.xMax - 30); s.z = clamp(s.z, T.z0 + 30, T.zMax - 30); }
    if (Math.min(y0, s.y) < HIGH) {   // a wall: stopped against it, the way on gone (it slides down). 0.9 m up: lower tops are stepped onto (groundBelow)
      const h = D.caps ? HC : 0.9, t = collide.segmentHit(x0, y0 + h, z0, s.x, s.y + h, s.z);
      if (t < 1) { s.x = x0 + (s.x - x0) * Math.max(0, t - 0.05); s.z = z0 + (s.z - z0) * Math.max(0, t - 0.05); }
      // and every frame clear of it by the wings (CAPS) or the player and the risers, up to the canopy: no clipping, no jump
      if (collide.resolve(_v.set(s.x, s.y, s.z), D.caps ? 5.5 : 1, D.caps ? 2.5 : 7, h) || t < 1) { s.x = _v.x; s.z = _v.z; s.vx = s.vz = 0; }
    }
    const g = (D.gy = groundBelow(s.x, s.z, s.y));
    if (s.y <= g) s.y = g;
    A.pos.set(s.x, s.y, s.z); A.yaw = s.yaw; A.vel.set(s.vx, s.vy, s.vz); A.grounded = false;
    canopy.position.copy(A.pos); canopy.rotation.set(0, -s.yaw, -s.roll);
    if (!D.caps) A.object.rotation.z = -s.roll;   // the bank, with the canopy (player.js turns it only about y)
    follow(dt, -0.5);
    if (D.caps) { s.pitch *= Math.exp(-0.8 * dt); pose(); }
    if (s.y <= g && D.caps) { D.bail = D.caps = false; Object.assign(s, { ground: true, vx: 0, vy: 0, vz: 0, roll: 0, pitch: D.P.T.td || 0 }); pose(); }   // down on its wheels: you step out beside it
    if (s.y <= g) A.setMode('walk');
  }

  const stalling = () => !D.s.ground && D.s.alpha > D.P.alS - 0.05;   // the stall warning: 3 degrees early
  const hgt = (x, z) => (ctx.area?.heightAt ?? ctx.heightAt)(x, z);   // the HUD's height: over the terrain, not over roofs
  const cue = () => { const s = D.s, T = D.P.T; return s.stall ? 'STALL' : stalling() ? 'STALL WARNING' : s.ground ? (s.thr > 0.5 && Math.hypot(s.vx, s.vz) >= T.vr * KT ? 'ROTATE' : '') : T.fl && D.flapSet === T.fl.length - 1 ? `APPROACH ${T.app}` : ''; };
  // ---------------------------------------------------------------- sound: the engine, the stall horn
  let snd = null, noiseBuf = null, hornT = 0;
  function soundStart() {
    const ac = au.ac;
    if (!ac || snd) return;
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(), olp = ac.createBiquadFilter();
    const wsrc = ac.createBufferSource(), bp = ac.createBiquadFilter(), wg = ac.createGain();   // the wind
    src.buffer = wsrc.buffer = noiseBuf; src.loop = wsrc.loop = true;
    lp.type = 'lowpass'; lp.frequency.value = 300;
    olp.type = 'lowpass'; olp.frequency.value = 240;
    bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    g.gain.value = wg.gain.value = 0;
    src.connect(lp).connect(g); olp.connect(g); g.connect(au.out);
    // each engine: its firing note and the second harmonic (the Baron's two a little apart, so they beat)
    const osc = Array.from({ length: 2 * D.P.T.eng }, (_, i) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 25 * (1 + (i % 2)); o.connect(olp); o.start(); return o; });
    wsrc.connect(bp).connect(wg).connect(au.out);
    src.start(); wsrc.start();
    snd = { src, osc, wsrc, lp, bp, g, wg };
  }
  function soundStop() {
    if (!snd) return;
    const t = au.ac.currentTime;
    snd.g.gain.setTargetAtTime(0, t, 0.1); snd.wg.gain.setTargetAtTime(0, t, 0.1);
    for (const n of [snd.src, ...snd.osc, snd.wsrc]) n.stop(t + 0.6);
    snd = null;
  }
  function soundTick(dt) {
    if (!au.ac || !snd) return;
    const s = D.s, T = D.P.T, t = au.ac.currentTime, rpm = 750 + (T.rpm - 750) * s.thr + 8 * Math.hypot(s.vx, s.vz), on = ctx.state === 'play';
    snd.osc.forEach((o, i) => o.frequency.setTargetAtTime((rpm / 120) * T.cyl * (1 + (i % 2)) * (1 + 0.013 * (i >> 1)), t, 0.15));   // four strokes: cyl / 2 firings a turn
    const V = Math.hypot(s.vx, s.vy, s.vz);   // the wind: louder with V squared, and a little higher
    snd.bp.frequency.setTargetAtTime(500 + 12 * V, t, 0.2);
    snd.wg.gain.setTargetAtTime(on ? Math.min(0.12, 0.05 * (V / 60) ** 2) : 0, t, 0.2);
    snd.lp.frequency.setTargetAtTime(350 + 700 * s.thr, t, 0.15);
    snd.g.gain.setTargetAtTime(on ? 0.07 + 0.1 * s.thr : 0, t, 0.1);
    if (on && stalling() && (hornT -= dt) <= 0) { hornT = 0.3; au.tone({ type: 'square', f: 1250, dur: 0.22, gain: 0.025, attack: 0.01 }); }
  }

  // ---------------------------------------------------------------- flight
  const BTN = [{ action: 'power', label: 'POWER +' }, { action: 'down', label: 'POWER −' }, { action: 'jump', label: 'BRAKE' }, { action: 'ability', label: 'FLAPS' }];
  const inp = { pitch: 0, roll: 0, thr: 0, flaps: 0, brake: 0 }, _o = new THREE.Vector3();
  let idle = 0, looked = 0, panelT = 0, toastT = 0, camRoll = 0;
  const sky = ctx.scene.getObjectByName('sky'), far0 = ctx.camera.far, near0 = ctx.camera.near;
  function seeFar(y) {   // high up the far plane and the sky move out, so the city stays in sight below
    const k = clamp((y - 300) / 1200, 0, 1), far = far0 + 1.5 * y * k;
    if (ctx.camera.far === far) return;
    ctx.camera.far = far; ctx.camera.near = near0 + 1.5 * k;
    ctx.camera.updateProjectionMatrix();
    if (sky) sky.scale.setScalar(far / far0);
  }
  const groundBelow = (x, z, y) => (y > HIGH ? ctx.heightAt(x, z) : collide.groundAt(x, z, y + 0.6, 0.3));
  function stop(why) {   // a wall or a hard touchdown: it stops here, on the ground, and you step out
    const s = D.s;
    s.vx = s.vy = s.vz = 0; s.thr = 0; s.roll = 0; s.pitch = D.P.T.td || 0;
    s.y = groundBelow(s.x, s.z, Math.min(s.y, HIGH)); s.ground = true;
    _o.set(s.x, s.y, s.z); collide.resolve(_o, 5.5, 2.5); s.x = _o.x; s.z = _o.z; s.y = groundBelow(s.x, s.z, s.y + 1);
    au.noise({ dur: 0.4, gain: 0.2, filter: 'lowpass', f: 500, q: 0.7, attack: 0.004 });
    ctx.ui.toast(why, 2600);
    pose();
    D.hit = true;   // step out further: clear of the wing, so the camera is not inside it
    A.setMode('walk');
  }
  function flight(dt) {
    const s = D.s, P = D.P, m = input.move;
    toastT -= dt;
    inp.pitch = -m.y; inp.roll = m.x; inp.brake = input.held('jump') ? 1 : 0;
    // POWER + is its own button on a phone; Shift works on any device (a touch screen laptop too), but the stick pushed past its
    // rim (sprint) moves no throttle
    D.thr = clamp(D.thr + ((input.held('power') || input.heldKey('sprint') ? 0.6 : 0) - (input.held('down') ? 0.6 : 0)) * dt, 0, 1);
    inp.thr = D.thr;
    const FL = P.T.fl;
    if (input.pressed('ability')) { if (FL) { D.flapSet = (D.flapSet + 1) % FL.length; ctx.ui.toast(`Flaps ${FL[D.flapSet]}`, 900); } else ctx.ui.toast(`The ${D.p.name} has no flaps`, 1200); }
    inp.flaps = FL ? D.flapSet / (FL.length - 1) : 0;
    if (P.dCDg) {   // the gear by itself
      const w = gearAuto(D.gearWant, s.y - D.gy, s.vy, inp.flaps, inp.thr);
      if (w !== D.gearWant) ctx.ui.toast(w ? 'Gear down' : 'Gear up', 900);
      inp.gear = D.gearWant = w;
    }
    // the edge of the map, the player not banking (a thumb resting on the stick is not): a turn back toward the middle, at
    // most 26 degrees of bank (the assist holds the height in it)
    const T = ctx.area || ctx.terrain, edge = 500;
    if (T && !s.ground && Math.abs(m.x) <= 0.12 && (s.x < T.x0 + edge || s.x > T.xMax - edge || s.z < T.z0 + edge || s.z > T.zMax - edge)) {
      const want = Math.atan2((T.x0 + T.xMax) / 2 - s.x, -((T.z0 + T.zMax) / 2 - s.z)), d = wrap(want - s.yaw);
      const r = clamp(1.4 * d, -0.65, 0.65);   // on a phone, the thumb's curve in assist.js undone
      if (Math.abs(d) > 0.2) inp.roll = touch() ? Math.sign(r) * (0.12 + 0.88 * Math.sqrt(Math.abs(r))) : r;
    }
    D.am.touch = touch();
    if (s.ground && !D.told && inp.pitch <= 0 && !D.am.up && D.thr > 0.5 && Math.hypot(s.vx, s.vz) > D.P.T.vr * KT) {   // taking off, fast enough: say how to lift off
      D.told = true;
      ctx.ui.toast(`Rotate: ${touch() ? 'pull the stick down' : 'hold S'} to lift off`, 2400);
    }
    const n = Math.ceil(dt / DT), h = dt / n;
    for (let i = 0; i < n; i++) {
      const x0 = s.x, y0 = s.y, z0 = s.z;
      D.gy = groundBelow(s.x, s.z, s.ground ? s.y + 0.6 : Math.max(s.y, y0));
      D.am.agl = s.y - D.gy;
      const g = s.ground, ev = step(s, P, assist(inp, s, P, h, D.am), h, D.gy);
      if (g && !s.ground) { s.y += D.am.rise * h; s.vy += D.am.rise; }   // lifting off up a slope (flight.js rolls a step behind on it, level): the road's climb comes along
      if (T) { s.x = clamp(s.x, T.x0 + 30, T.xMax - 30); s.z = clamp(s.z, T.z0 + 30, T.zMax - 30); }
      if (Math.min(y0, s.y) < HIGH) {   // walls: the fuselage and both wing tips, along this step
        const rx = Math.cos(s.yaw) * 5.4, rz = Math.sin(s.yaw) * 5.4, yl = s.ground ? 1.3 : HC;
        let t = collide.segmentHit(x0, y0 + yl, z0, s.x, s.y + yl, s.z);
        if (!s.ground) for (const k of [1, -1]) t = Math.min(t, collide.segmentHit(x0 + rx * k, y0 + 1.95, z0 + rz * k, s.x + rx * k, s.y + 1.95, s.z + rz * k));
        if (t < 1 && Math.hypot(s.x - x0, s.z - z0) > 1e-4) { s.x = x0 + (s.x - x0) * Math.max(0, t - 0.05); s.z = z0 + (s.z - z0) * Math.max(0, t - 0.05); s.y = y0; return stop('Bang: into a wall. It stops here.'); }
      }
      if (ev) {
        if (s.gear < 0.99) return stop('The gear was not down: a belly landing. It stops here.');
        if (ev.touch < -3 || Math.abs(s.roll) > 0.35) return stop(ev.touch < -3 ? `Hard landing (${Math.round(-ev.touch * 196.85)} ft/min down). It stops here.` : 'A wing tip hit the ground. It stops here.');
        if (toastT <= 0) { ctx.ui.toast(`Touchdown · ${Math.round(-ev.touch * 196.85)} ft/min`, 1600); toastT = 2; }
        au.noise({ dur: 0.12, gain: 0.05, filter: 'lowpass', f: 600, q: 0.7, attack: 0.003 });
      }
    }
    pose();
    A.pos.set(s.x, s.y, s.z); A.yaw = s.yaw; A.vel.set(s.vx, s.vy, s.vz); A.grounded = s.ground;
    // chase camera: behind and above, the view banked by 30% of the bank, unless the player looks around (more than 4 px in
    // about a quarter of a second: a slow look counts, a stray pixel does not)
    follow(dt, Math.atan2(s.vy, Math.max(5, Math.hypot(s.vx, s.vz))));
    camRoll += (0.3 * s.roll * Math.cos(s.yaw - A.camYaw) - camRoll) * Math.min(1, 4 * dt);   // the bank as seen along the view
    ctx.camera.up.set(Math.cos(A.camYaw) * Math.sin(camRoll), Math.cos(camRoll), Math.sin(A.camYaw) * Math.sin(camRoll));
    seeFar(s.y - D.gy);
  }
  function follow(dt, climb) {   // the chase camera onto the heading, unless the player looked round lately
    const L = input.look;
    looked = looked * Math.exp(-dt / 0.25) + Math.abs(L.dx) + Math.abs(L.dy);
    idle = looked > 4 ? 0 : idle + dt;
    if (idle > 1.5) {
      const k = 1 - Math.exp(-2.2 * dt);
      A.camYaw = wrap(A.camYaw + wrap(D.s.yaw - A.camYaw) * k);
      A.camPitch += (clamp(-0.06 + 0.5 * climb, -0.6, 0.25) - A.camPitch) * k;
    }
  }
  function hud(dt) {
    if ((panelT -= dt) > 0) return;
    panelT = 0.1;
    const s = D.s, T = D.P.T, v = Math.hypot(s.vx, s.vy, s.vz), agl = Math.max(0, s.y - hgt(s.x, s.z)), fpm = Math.round((s.vy * 196.85) / 10) * 10, c = cue();
    const parts = (T.fl ? ` · flaps ${T.fl[D.flapSet]}` : '') + (D.P.dCDg ? ` · gear ${s.gear > 0.99 ? 'down' : s.gear < 0.01 ? 'up' : 'moving'}` : '');
    const warn = c ? ` <b style="color:${/STALL/.test(c) ? '#E0573A' : '#EAAA00'}">${c}</b>` : '';
    ctx.ui.panel('plane', `<div class="rb-k">${D.p.tail} · ${D.p.name}</div><b style="font-size:20px">${Math.round(v / KT)}</b> kt${warn}`
      + `<div class="rb-k" style="margin-top:4px">${s.ground ? 'On the ground' : `${Math.round(agl * 3.281)} ft up · ${fpm > 0 ? '+' : ''}${fpm} ft/min`}${parts}</div>`
      + `<div style="margin-top:6px;height:7px;width:180px;max-width:100%;background:rgba(255,255,255,.14)"><div style="height:100%;width:${(s.thr * 100).toFixed(0)}%;background:#EAAA00"></div></div>`
      + `<div class="rb-k" style="margin-top:4px">Power ${Math.round(s.thr * 100)}%</div>`, 'rb-veh');
  }

  for (const p of FLEET) {
    A.modes.set(`plane:${p.id}`, {
      label: p.tail,
      enter() {
        show(p.id);
        collide.remove(PARK); ctx.interact.remove('pl:board');
        D.parked = false; D.bail = false; D.told = false; D.hit = false; D.am = {}; root.visible = true;
        const s = D.s;
        A.pos.set(s.x, s.y, s.z); A.yaw = s.yaw; A.camYaw = s.yaw; A.camPitch = -0.06; A.vel.set(s.vx, s.vy, s.vz); A.grounded = s.ground;
        Object.assign(A.cam, { dist: 13.5, height: 3.2, fov: 60, shoulder: 0, follow: false, lockY: false, spring: 0.12 });
        idle = 2; camRoll = 0;
        ctx.emit('ui:buttons', { owner: 'plane', buttons: D.P.T.fl ? BTN : BTN.slice(0, 3) });
        soundStart();
      },
      exit() {
        const s = D.s, gone = D.bail || !s.ground;   // bailed out, or taken out of it in the air (teleport, a room): it goes home
        ctx.emit('ui:buttons', { owner: 'plane', buttons: [] });
        ctx.ui.panel('plane', null);
        A.cam.spring = 0; ctx.camera.up.set(0, 1, 0); seeFar(0); soundStop();
        const out = new THREE.Vector3();
        if (canopy) canopy.visible = false;
        A.object.rotation.z = 0;
        if (gone) {
          home();
          out.set(s.x, groundBelow(s.x, s.z, Math.min(s.y, HIGH)), s.z);
        } else {
          s.vx = s.vy = s.vz = 0; s.thr = 0; D.thr = 0; pose(); park();
          door(out, D.hit ? 4 : 1.7);   // out of the left door, clear of the strut (after a stop, clear of the wing)
          out.y = collide.groundAt(out.x, out.z, s.y + 0.6);
        }
        collide.resolve(out, 0.36, 1.7);
        const far = Math.hypot(out.x - A.pos.x, out.z - A.pos.z) > 8 || Math.abs(out.y - A.pos.y) > 8;
        A.pos.copy(out); A.yaw = A.camYaw; A.vel.set(0, 0, 0);
        if (far) ctx.emit('teleport', { x: out.x, z: out.z });
      },
      update(dt) {
        if (D.bail) { drop(dt); return; }
        flight(dt);
        if (!aboard()) return;
        hud(dt); soundTick(dt);
        D.spin += (25 + 220 * D.s.thr - D.spin) * Math.min(1, 1.5 * dt);   // rad/s: idle about 750 rpm, full power about 2,500
        D.prop.spin((D.ang = (D.ang + D.spin * dt) % (2 * Math.PI)));
      },
    });
  }
  ctx.interact.add({ id: 'pl:out', pos: A.pos, r: 50, out: true, label: 'Get out', when: () => aboard() && D.s.ground && Math.hypot(D.s.vx, D.s.vz) < 1, use: getOut });
  ctx.on('teleport', () => {   // carried along (rb.tp, the map): on the ground there
    if (!aboard()) return;
    const s = D.s;
    s.x = A.pos.x; s.z = A.pos.z;
    if (s.ground) s.y = collide.groundAt(s.x, s.z, A.pos.y + 0.6);
    else s.y = Math.max(A.pos.y, ctx.heightAt(s.x, s.z) + 30);
    pose();
  });

  ctx.planes = {
    list: FLEET.map((p) => ({ id: p.id, tail: p.tail, type: p.type, name: p.name })),
    got, pick, getOut, state: () => D && { id: D.p.id, type: D.p.type, ...D.s, gy: D.gy, agl: Math.max(0, D.s.y - hgt(D.s.x, D.s.z)), flaps: D.flapSet, flapsName: D.P.T.fl?.[D.flapSet] ?? 'none', gearWant: D.gearWant,
      warn: stalling(), cue: cue(), chute: !!D.bail && !D.caps && aboard(), caps: !!D.caps, parked: D.parked, shown: root.visible },
    // Other players' aircraft (multiplayer): a far version past 250 m; the caller turns it; pitch and bank from how it moves; a
    // tail wheel aircraft sits on its tail while slow on the ground; the Baron's gear as its own gearAuto would have it (by the
    // height and the climb: poses carry no gear or flaps). An SR22 in the air sinking 6 m/s or more under 30 m/s (58 kt, below
    // its 61 kt stall, so it cannot be flying) is under its parachute: level, with the canopy over it.
    // 'chute' is a player who bailed out (multiplayer sends 'veh:gtfc_chute'): the canopy, the player hanging under it (seat),
    // both banked by the turn they make.
    makeVisual(id) {
      if (id === 'chute') {
        const o = new THREE.Group();
        let bank = 0;
        o.add(chute());
        Object.assign(o.userData, { seat: [0.9, 0], tagY: 7.6, animate(dt, r) {
          bank += (clamp(Math.atan2(r.turn * r.speed, 9.81), -0.35, 0.35) - bank) * Math.min(1, 3 * dt);
          if (o.parent) o.parent.rotation.z = -bank;   // the tilt group multiplayer.js holds the player and the form in
        } });
        return o;
      }
      if (!byId.has(id)) return null;
      const m = model(id), T = TYPES[byId.get(id).type], o = new THREE.Group(), lod = new THREE.LOD(), near = new THREE.Group(), tilt = new THREE.Group();
      const geo = m.gear ? m.body.clone() : m.body, body = new THREE.Mesh(geo, mat), prop = propMesh(m, mat), far = new THREE.Mesh(m.far, mat), w = new THREE.Vector3();
      body.add(prop); near.add(body);
      lod.addLevel(near, 0); lod.addLevel(far, 250);
      tilt.position.y = HC; lod.position.y = -HC; tilt.rotation.order = 'YXZ';
      tilt.add(lod); o.add(tilt);
      o.userData.tagY = 3.4;
      let pitch = T.td || 0, bank = 0, ang = 0, want = 1, gear = 1, gk = 1, cap = null;
      o.userData.animate = (dt, r) => {
        prop.spin((ang = (ang + (30 + 3 * Math.abs(r.speed)) * dt) % (2 * Math.PI)));
        o.getWorldPosition(w);
        const k = Math.min(1, 3 * dt), agl = w.y - groundBelow(w.x, w.z, w.y), air = agl > 0.5 || Math.abs(r.vy) > 0.5;   // over roofs and decks too
        const rest = T.td ? T.td * (1 - clamp((Math.abs(r.speed) / KT - 0.6 * T.tailV) / (0.4 * T.tailV), 0, 1)) : 0;
        const caps = T.caps && air && r.vy < -6 && Math.abs(r.speed) < 30;
        if (caps && !cap) { cap = chute(); cap.scale.setScalar(2.4); o.add(cap); }
        if (cap) { cap.visible = caps; cap.layers.mask = body.layers.mask; }   // the layer multiplayer.js gave the rest (the airport's, a room's)
        pitch += ((air && !caps ? Math.atan2(r.vy, Math.max(8, Math.abs(r.speed))) : rest) - pitch) * k;
        bank += ((air && !caps ? clamp(Math.atan2(r.turn * Math.abs(r.speed), 9.81), -1, 1) : 0) - bank) * k;
        tilt.rotation.set(pitch, 0, -bank);
        if (T.td) { const [up, aft] = sit(clamp(pitch, -0.3, 0.3), m.dims.wheelZ); tilt.position.set(0, HC + up, aft); }
        if (m.gear) {
          want = air ? gearAuto(want, agl, r.vy) : 1;
          gear += clamp(want - gear, -dt / 6, dt / 6);
          if (Math.abs(gear - gk) > 0.002) { foldGear(m, geo, 1 - gear); gk = gear; }
        }
      };
      return o;
    },
  };
  return ctx.planes;
}
