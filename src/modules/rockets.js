// Yellow Jacket Space Program rockets: the four student liquid rockets on display outside Montgomery Knight
// (ctx.anchors.yjspRockets, built by src/landmarks/aerospace.js from the team's published numbers).
// Walk up to a plaque and press Q to add that rocket to your garage. Pick it from the hotbar and it stands up on
// its fins where you are, with you inside (avatar mode 'rocket:<id>').
//   Space or Shift (touch THRUST) burns. W noses over toward the heading, S pulls back up to vertical, A / D turn.
//   Fuel only burns while the engine runs. Empty, it cuts out: the rocket coasts, the fins swing its nose into the
//   airflow (nose-down on the way back), and a parachute opens near the ground, as on every real YJSP flight. Q opens
//   it early. Under it A / D turn, W glides faster, S brakes (src/planes/chute.js, fetched on boarding; until it is there the
//   parachute comes straight down at CHUTE_VY). Touchdown puts you on foot beside the rocket, which refuels there before it can fly again.
//   They fly on their real thrust, mass and burn time (ROCKETS in src/core/motion.js): a full burn straight up takes
//   18 s at most 23 s, passes Mach 1 (not GoldiLOX) and ends at the height the team reached. Over HIGH there is only air.
//   Too fast into the ground (no parachute) and it ends up lying on its side; walls bounce it off.
// Draw calls while flying: the rocket and one instanced effects mesh (plume, smoke, dust and the parachute).
//   ctx.rockets = { list, got (Set of ids), pick(id), collect(id), getOut() -> true once on foot, makeVisual(id) }
//   save key 'rockets': { got: [ids] }
import * as THREE from 'three';
import { ROCKETS, rocketForces, soundSpeed } from '../core/motion.js';
import { leave } from '../core/reap.js';
import { CHUTE_MAX } from '../ui/controls.js';

const HALF_PI = Math.PI / 2, G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
// Plume colours: KeroLOX burns bright orange-yellow, nitrous oxide / IPA a paler bluish white. [core, mid, outer]
const PLUME = { kerolox: ['#FFF4C2', '#FFB43A', '#FF6A1A'], n2o_ipa: ['#FFFFFF', '#D4E4FF', '#8DB2FF'] };
const SMOKE = { kerolox: '#B9B5AD', n2o_ipa: '#DCDAD4' };
const HIGH = 450;                      // above every building: no walls or roofs (and not the rooms 2 km up, interiors.js)
const FAST = 250;                      // m/s: from here the turn rate falls with speed (about 25 g of turn at most)
const REFUEL = 8;                      // s on the ground to fill up again after a flight
const CHUTE_VY = -7;                   // m/s under the parachute without chute.js
const PARK = 'rockets:parked';
const NF = 240, PL = 3, CH = PL, P0 = PL + 1;   // effects slots: plume 0-2, parachute 3, particles after
const PLEN = [0.55, 0.8, 1.05], PWID = [0.75, 1.05, 1.35], PGLOW = [2.2, 1.7, 1.3];   // plume core, mid, outer

export async function init(ctx) {
  const anchors = ctx.anchors.yjspRockets;
  if (!Array.isArray(anchors) || !anchors.length) return;   // no display, no rockets
  const { look, collide, input, avatar: A } = ctx;
  const au = ctx.audio;
  const touch = () => input.state.touch;

  // ---------------------------------------------------------------- rockets
  const group = new THREE.Group();
  const list = anchors.filter((a) => ROCKETS[a.id]).map((a) => {
    const st = ROCKETS[a.id];
    const mesh = a.model();
    // centre the rocket on its own origin (it turns about its middle) and turn the lettering toward the chase camera
    mesh.geometry.rotateY(Math.PI).translate(0, -a.length / 2, 0);
    mesh.geometry.computeBoundingBox();
    mesh.rotation.order = 'YXZ';
    mesh.visible = false;
    group.add(mesh);
    ctx.castShadow(mesh);
    return {
      id: a.id, name: a.name, a, st, mesh, mode: `rocket:${a.id}`, len: a.length, r: a.diameter / 2,
      reach: mesh.geometry.boundingBox.max.x,   // fin tips at 45 degrees: half the width across, and the height lying down
      puff: a.propellant === 'kerolox' ? 1 : 0.55, plume: PLUME[a.propellant] || PLUME.kerolox, smoke: SMOKE[a.propellant] || SMOKE.kerolox,
      C: new THREE.Vector3(), V: new THREE.Vector3(), yaw: 0, elev: HALF_PI, phase: 'home', fuel: st.burn, top: 0, refuel: false,
      offT: 0, agl: 0, gy: 0, roll: 0, chute: 0, chuteGone: 0, smokeAcc: 0, burning: false,
    };
  });
  if (!list.length) return;
  const byId = new Map(list.map((R) => [R.id, R]));
  ctx.addLayer('rockets', group);

  // ---------------------------------------------------------------- effects: one instanced mesh
  // Each instance draws either a smoke / flame puff (an icosphere) or the parachute (a 12-gore canopy with its shroud
  // lines meeting at the instance origin); the other part collapses in the vertex shader.
  let flameMat = null, canopyGeo = null, canopyMat = null;   // the canopy alone, for other players' rockets (makeVisual)
  const fxGeo = (() => {
    const puff = new THREE.IcosahedronGeometry(1, 1);
    puff.deleteAttribute('uv');
    const pos = [], col = [], part = [], cpos = [], ccol = [];
    const pp = puff.attributes.position.array;
    for (let i = 0; i < pp.length; i++) pos.push(pp[i]);
    for (let i = 0; i < pp.length / 3; i++) { col.push(1, 1, 1); part.push(0); }
    const orange = look.lin('#E8641E'), white = look.lin('#F1EFE8'), cord = look.lin('#D8D4CA');
    const tri = (a, b, c, k) => { cpos.push(...a, ...b, ...c); for (let j = 0; j < 3; j++) ccol.push(k.r, k.g, k.b); };
    const RING = [[1.0, 0.55], [1.18, 0.5], [1.3, 0.36], [1.37, 0.14]], N = 12;   // [height, radius], vent hole on top
    const at = (j, y, r) => { const a = (j / N) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    for (let j = 0; j < N; j++) {
      const k = j % 2 ? white : orange;
      for (let q = 0; q < RING.length - 1; q++) {
        const [y0, r0] = RING[q], [y1, r1] = RING[q + 1];
        tri(at(j, y0, r0), at(j + 1, y0, r0), at(j + 1, y1, r1), k);
        tri(at(j, y0, r0), at(j + 1, y1, r1), at(j, y1, r1), k);
      }
      if (j % 2 === 0) {   // a shroud line to every other seam, a thin ribbon from the attachment point
        const p = at(j, 1.0, 0.55), s = 0.006;
        tri([-s, 0, 0], [s, 0, 0], p, cord); tri([0, 0, -s], [0, 0, s], p, cord);
      }
    }
    canopyGeo = new THREE.BufferGeometry();
    canopyGeo.setAttribute('position', new THREE.Float32BufferAttribute(cpos, 3));
    canopyGeo.setAttribute('color', new THREE.Float32BufferAttribute(ccol, 3));
    canopyGeo.computeVertexNormals();
    pos.push(...cpos); col.push(...ccol);
    for (let i = 0; i < cpos.length / 3; i++) part.push(1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
    g.computeVertexNormals();
    puff.dispose();
    return g;
  })();
  const fxKind = new THREE.InstancedBufferAttribute(new Float32Array(NF * 2), 2);   // (0 puff / 1 parachute, glow)
  fxGeo.setAttribute('iFx', fxKind);
  const fx = new THREE.InstancedMesh(fxGeo, look.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexPars: 'attribute float aPart; attribute vec2 iFx; varying float vGlow; varying float vPart;',
    vertexMain: 'if (abs(aPart - iFx.x) > 0.5) transformed = vec3(0.0); vGlow = iFx.y; vPart = aPart;',
    fragmentPars: 'varying float vGlow; varying float vPart;',
    // smoke scatters light: puffs shade softly, turned toward the sun; flames glow
    fragmentMain: 'if (vPart < 0.5) n = normalize(n + uSunDir * 0.6); emissive = albedo * vGlow; albedo *= 1.0 - min(vGlow, 1.0) * 0.7;',
  }), NF);
  fx.name = 'rockets:fx';
  fx.frustumCulled = false;   // instances span the whole flight
  fx.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fx.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NF * 3).fill(1), 3);
  fx.visible = false;
  group.add(fx);
  const M = fx.instanceMatrix.array, IC = fx.instanceColor.array, IK = fxKind.array;
  M.fill(0);
  IK[CH * 2] = 1;
  const setCol = (i, c) => { IC[i * 3] = c.r; IC[i * 3 + 1] = c.g; IC[i * 3 + 2] = c.b; fx.instanceColor.needsUpdate = true; };
  const plumeCol = new Map(list.map((R) => [R, R.plume.map((h) => look.lin(h))]));
  const smokeCol = new Map(list.map((R) => [R, look.lin(R.smoke)]));
  const dustCol = look.lin('#B49A78'), padCol = look.lin('#E4E2DC');
  // particles (slots P0..NF-1, a ring buffer)
  const NP = NF - P0;
  const pp = new Float32Array(NP * 3), pv = new Float32Array(NP * 3), pa = new Float32Array(NP), pl = new Float32Array(NP), ps = new Float32Array(NP * 2);
  let pNext = 0, pLive = 0;
  function spawn(x, y, z, vx, vy, vz, life, s0, s1, c) {
    const i = pNext;
    pNext = (pNext + 1) % NP;
    pp[i * 3] = x; pp[i * 3 + 1] = y; pp[i * 3 + 2] = z;
    pv[i * 3] = vx; pv[i * 3 + 1] = vy; pv[i * 3 + 2] = vz;
    pa[i] = 0; pl[i] = life; ps[i * 2] = s0; ps[i * 2 + 1] = s1;
    setCol(P0 + i, c);
    pLive = Math.max(pLive, 2);   // keeps the effects mesh on for at least the next updates
  }
  function dust(x, y, z, n, sp) {
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + Math.random();
      spawn(x + Math.cos(a) * 0.4, y + 0.2, z + Math.sin(a) * 0.4, Math.cos(a) * sp, 0.8 + Math.random(), Math.sin(a) * sp, 1.1 + Math.random() * 0.5, 0.35, 1.3, dustCol);
    }
  }
  // instance matrix with columns (ax, ay, az) and translation t
  function setM(i, ax, ay, az, t) {
    const o = i * 16;
    M[o] = ax[0]; M[o + 1] = ax[1]; M[o + 2] = ax[2]; M[o + 3] = 0;
    M[o + 4] = ay[0]; M[o + 5] = ay[1]; M[o + 6] = ay[2]; M[o + 7] = 0;
    M[o + 8] = az[0]; M[o + 9] = az[1]; M[o + 10] = az[2]; M[o + 11] = 0;
    M[o + 12] = t[0]; M[o + 13] = t[1]; M[o + 14] = t[2]; M[o + 15] = 1;
  }
  const zero16 = (i) => M.fill(0, i * 16, i * 16 + 16);
  const ax = [0, 0, 0], ay = [0, 0, 0], az = [0, 0, 0], tv = [0, 0, 0];

  // ---------------------------------------------------------------- sound: a roar while the engine runs
  let snd = null, noiseBuf = null;
  function soundStart() {
    const ac = au.ac;
    if (!ac || snd) return;
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
    const osc = ac.createOscillator(), olp = ac.createBiquadFilter();
    src.buffer = noiseBuf; src.loop = true;
    lp.type = 'lowpass'; lp.frequency.value = 300; lp.Q.value = 0.7;
    osc.type = 'sawtooth'; osc.frequency.value = 42; olp.type = 'lowpass'; olp.frequency.value = 160;
    g.gain.value = 0;
    src.connect(lp).connect(g); osc.connect(olp).connect(g); g.connect(au.out);
    src.start(); osc.start();
    snd = { src, osc, lp, g };
  }
  function soundStop() {
    if (!snd) return;
    const t = au.ac.currentTime;
    snd.g.gain.setTargetAtTime(0, t, 0.1);
    snd.src.stop(t + 0.6); snd.osc.stop(t + 0.6);
    snd = null;
  }
  function soundTick(R) {
    if (!au.ac) return;
    if (!snd) { if (R && ctx.state === 'play') soundStart(); return; }
    const t = au.ac.currentTime, wind = R ? Math.min(0.3, R.V.length() / 300) : 0, on = R && R.burning ? 1 : 0;
    snd.g.gain.setTargetAtTime(ctx.state === 'play' ? 0.24 * on + 0.08 * wind : 0, t, on ? 0.05 : 0.15);
    snd.lp.frequency.setTargetAtTime(on ? 900 + 500 * Math.random() : 400 + 1200 * wind, t, 0.06);
  }
  const ignite = () => { au.noise({ dur: 0.5, gain: 0.25, filter: 'lowpass', f: 1400, f1: 200, q: 0.6, attack: 0.01 }); au.tone({ type: 'sine', f: 90, f1: 40, dur: 0.4, gain: 0.12, attack: 0.01 }); };
  const thud = (k) => { au.noise({ dur: 0.25, gain: 0.06 + 0.12 * k, filter: 'lowpass', f: 300, q: 0.8, attack: 0.004 }); au.tone({ type: 'sine', f: 70, f1: 35, dur: 0.2, gain: 0.05 + 0.08 * k, attack: 0.003 }); };
  const pop = () => au.noise({ dur: 0.35, gain: 0.12, filter: 'bandpass', f: 900, f1: 300, q: 0.9, attack: 0.005 });

  // ---------------------------------------------------------------- placing, parking, getting out
  let D = null;   // the rocket that is out of its display (one at a time)
  const dir = (R, out) => { const c = Math.cos(R.elev); out.set(c * Math.sin(R.yaw), Math.sin(R.elev), -c * Math.cos(R.yaw)); return out; };
  const _f = [0, 0], _d = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3();
  function pose(R) {
    R.mesh.position.copy(R.C);
    R.mesh.rotation.set(R.elev - HALF_PI, -R.yaw, R.phase === 'chute' ? -R.roll : 0);   // under the canopy: swung out in a turn (chute.js)
  }
  function home(R) {
    R.phase = 'home'; R.mesh.visible = false; R.a.setShown(true);
    if (D === R) { D = null; collide.remove(PARK); ctx.interact.remove('rk:board'); }
  }
  // stand R up on its fins with its aft end at (x, y, z), nose up, heading yaw
  function stand(R, x, y, z, yaw) {
    if (D && D !== R) home(D);
    D = R; R.a.setShown(false); R.mesh.visible = true;
    R.C.set(x, y + R.len / 2, z); R.V.set(0, 0, 0); R.yaw = yaw; R.elev = HALF_PI; R.phase = 'pad'; R.chute = 0;
    R.gy = y; R.agl = 0;
    pose(R);
  }
  function park(R) {   // a collider and a prompt for the rocket left standing or lying
    collide.remove(PARK);
    if (R.phase === 'lying') collide.addBox(R.C.x, R.C.z, R.reach, R.len / 2, -R.yaw, { top: R.gy + R.reach * 2, bottom: R.gy - 1, id: PARK, walkable: false });
    else collide.addCircle(R.C.x, R.C.z, Math.max(0.2, R.reach), { top: R.C.y + R.len / 2, bottom: R.gy - 1, id: PARK, walkable: false });
    boardPos.set(R.C.x, R.gy, R.C.z);
    ctx.interact.add({ id: 'rk:board', pos: boardPos, r: Math.max(2.4, R.phase === 'lying' ? R.len / 2 + 1 : 2.4), label: `Board the ${R.name}`, when: walking, use: () => board(R) });
  }
  const boardPos = new THREE.Vector3();
  const walking = () => A.mode === 'walk';
  const busy = (R) => ctx.activity && !ctx.activity.allow?.includes(R.mode);   // (the airport lets them out)
  function board(R) {
    if (busy(R)) { ctx.ui.toast(ctx.activity.why || `Finish ${ctx.activity.name} first`); return; }
    if (R.phase === 'lying') stand(R, R.C.x, collide.groundAt(R.C.x, R.C.z, R.gy + 0.5), R.C.z, R.yaw);   // set it back up
    A.setMode(R.mode);
  }
  // a free spot on the ground beside the rocket for the player
  function exitSpot(R, out) {
    const y0 = R.gy;
    for (let pass = 0; pass < 2; pass++) for (let j = 0; j < 8; j++) {
      const a = R.yaw + HALF_PI + (j * Math.PI) / 4, lying = R.phase === 'lying';
      const d = lying ? (j % 4 === 0 ? R.reach + 0.75 : j % 4 === 2 ? R.len / 2 + 0.8 : Math.hypot(R.reach + 0.75, R.len / 2)) : R.reach + 0.8 + pass;
      const x = R.C.x + Math.sin(a) * d, z = R.C.z - Math.cos(a) * d, gy = collide.groundAt(x, z, y0 + 0.6);
      if (Math.abs(gy - y0) > 1.2 && !pass) continue;
      out.set(x, gy, z);
      if (!collide.resolve(out, 0.36, 1.7) || pass) return;
    }
  }
  function getOut() {
    if (!D || A.mode !== D.mode) return true;
    if (D.phase === 'pad') { A.setMode('walk'); return true; }
    ctx.ui.toast(D.phase === 'chute' ? 'Hang on: landing under the parachute.' : `Open the parachute first (${touch() ? 'CHUTE' : 'Q'}).`, 1800);
    return false;
  }

  // ---------------------------------------------------------------- garage
  const saved = ctx.save.get('rockets', null);
  const got = new Set((saved && Array.isArray(saved.got) ? saved.got : []).filter((id) => byId.has(id)));
  function collect(R) {
    if (got.has(R.id)) return;
    got.add(R.id);
    ctx.save.set('rockets', { got: [...got] });
    ctx.ui.banner(`YJSP ${R.name}`, `In your garage (${got.size}/${list.length}) · pick it from the hotbar or inventory`, 2600);
    ctx.ui.toast('It stands up wherever you summon it', 2600);
    au.tone({ type: 'triangle', f: 660, f1: 990, dur: 0.25, gain: 0.05, attack: 0.01 });
    plaquePrompt(R);
    ctx.emit('rockets:collect', { id: R.id, count: got.size });
  }
  function plaquePrompt(R) {
    ctx.interact.add({
      id: `rk:${R.id}`, pos: R.a.plaque, r: 1.7, when: walking,
      label: got.has(R.id) ? `Fly the ${R.name}` : `Collect the YJSP ${R.name}`,
      use: () => (got.has(R.id) ? pick(R.id) : collect(R)),
    });
  }
  function pick(id) {
    const R = byId.get(id);
    if (!R) return;
    if (!got.has(id)) { ctx.ui.toast('Collect it at the YJSP display outside Montgomery Knight first.'); return; }
    if (A.mode === R.mode) return;
    if (busy(R)) { ctx.ui.toast(ctx.activity.why || `Finish ${ctx.activity.name} first`); return; }
    if (A.mode.startsWith('rocket:') && !getOut()) return;
    if (A.mode.startsWith('veh:') || A.mode === 'rocket-bike') A.setMode('walk');
    if (A.mode !== 'walk') { ctx.ui.toast(A.mode !== 'buzz' ? 'Leave your current vehicle first.' : 'Pick Walk in the hotbar to land first.'); return; }
    // stand it up where you are, unless it is already parked right here
    if (!(D === R && Math.hypot(R.C.x - A.pos.x, R.C.z - A.pos.z) < 5)) {
      const g = collide.groundAt(A.pos.x, A.pos.z, A.pos.y + 0.3);
      // a deck, bridge or canopy overhead lower than the rocket: no room to stand it up
      if (collide.shapesAt(A.pos.x, A.pos.z).some((p) => p.bottom > g + 0.05 && p.bottom < g + R.len + 0.5)) { ctx.ui.toast('No room to stand it up here: find open sky.', 2000); return; }
      stand(R, A.pos.x, g, A.pos.z, A.camYaw);
      ctx.ui.toast(`YJSP ${R.name} on the pad`, 1500);
    }
    board(R);
  }

  // ---------------------------------------------------------------- flight
  const BTN = {
    pad: [{ action: 'jump', label: 'THRUST' }],
    fly: [{ action: 'jump', label: 'THRUST' }, { action: 'down', label: 'CHUTE' }, { action: 'exit', hidden: true }],
    chute: [{ action: 'exit', hidden: true }],
  };
  const setPhase = (R, ph) => { R.phase = ph; ctx.emit('ui:buttons', { owner: 'rocket', buttons: BTN[ph] || [] }); };
  let idle = 0, toastT = 0, panelT = 0, audioT = 0, tipT = 0, K = null;   // K: chute.js
  const told = { v: !!ctx.save.get('rockets:told', false) };

  function openChute(R) {
    if (R.phase !== 'fly') return;
    setPhase(R, 'chute'); R.burning = false; R.chute = R.roll = 0;
    pop();
    ctx.ui.toast(`Parachute out · ${touch() ? 'the stick steers' : 'A / D steer'}`, 1800);
  }
  // touchdown: soft (upright, slow) or hard (lies down); either way you step out beside it
  function touchdown(R, g, hard) {
    R.V.set(0, 0, 0); R.burning = false; R.gy = g; R.refuel = true; R.chuteGone = R.chute; R.chute = 0;
    // Lying down needs both ends and the middle on one surface (not hanging off a roof edge) and nothing in the way of
    // the body (not into a wall): slide back against the heading, up to one length, until that holds.
    let lie = false;
    if (hard) {
      const fx0 = Math.sin(R.yaw), fz0 = -Math.cos(R.yaw), h = R.len / 2, e = h + 0.2;
      for (let k = 0; k <= 2 * R.len && !lie; k++) {
        const x = R.C.x - fx0 * 0.5 * k, z = R.C.z - fz0 * 0.5 * k;
        const gA = collide.groundAt(x - fx0 * h, z - fz0 * h, g + 1), gN = collide.groundAt(x + fx0 * h, z + fz0 * h, g + 1), gM = collide.groundAt(x, z, g + 1);
        const y = (gA + gN) / 2 + R.reach;
        if (Math.abs(gN - gA) > 1 || Math.abs(gM - (gA + gN) / 2) > 0.5) continue;
        if (collide.segmentHit(x - fx0 * e, y, z - fz0 * e, x + fx0 * e, y, z + fz0 * e) < 1) continue;
        lie = true;
        R.C.set(x, y, z); R.elev = Math.atan2(gN - gA, R.len); R.gy = (gA + gN) / 2;
      }
    }
    if (lie) {
      R.phase = 'lying';
      dust(R.C.x, R.gy, R.C.z, 18, 7); thud(1);
      ctx.ui.toast('Hard landing: no parachute. It refuels where it lies.', 2400);
    } else if (hard) {   // nowhere to lie: it ends up standing on its fins where its low end hit, clear of walls
      _p.set(R.lx ?? R.C.x, g, R.lz ?? R.C.z);
      collide.resolve(_p, R.reach, R.len);
      R.C.set(_p.x, g + R.len / 2, _p.z); R.elev = HALF_PI; R.gy = g;
      R.phase = 'parked';
      dust(R.C.x, g, R.C.z, 18, 7); thud(1);
      ctx.ui.toast('Hard landing: no parachute. It refuels where it landed.', 2400);
    } else {
      R.elev = HALF_PI; R.C.y = g + R.len / 2;
      R.phase = 'parked';
      dust(R.C.x, g, R.C.z, 12, 4); thud(0.4);
      ctx.ui.toast(`Touchdown. Refuelling (${REFUEL} s)`, 2000);
    }
    pose(R);
    A.setMode('walk');
  }

  const _o = new THREE.Vector3();
  // move by V dt with walls (swept along both ends), roofs and terrain
  function move(R, dt) {
    const d = dir(R, _d), h = R.len / 2, C = R.C, V = R.V;
    const lowEnd = d.y >= 0 ? -1 : 1, spread = Math.abs(Math.cos(R.elev)) * R.reach;
    const prevLow = C.y + lowEnd * d.y * h - spread, prevTop = C.y - lowEnd * d.y * h + spread;
    _o.copy(C);
    C.addScaledVector(V, dt);
    const high = Math.min(_o.y, C.y) > HIGH;
    // walls: the swept paths of the nose and the aft end
    let t = 1;
    for (let s = 1; s >= -1; s -= 2) {
      const ox = _o.x + s * d.x * h, oy = _o.y + s * d.y * h, oz = _o.z + s * d.z * h;
      const tt = high ? 1 : collide.segmentHit(ox, oy, oz, ox + V.x * dt, oy + V.y * dt, oz + V.z * dt);
      if (tt < t) { t = tt; _q.set(ox + V.x * dt * tt, oy + V.y * dt * tt - 0.4, oz + V.z * dt * tt); }
    }
    if (t < 1) {
      C.lerpVectors(_o, C, Math.max(0, t - 0.02));
      _p.copy(_q);
      collide.resolve(_p, 0.8, 0.8);
      let nx = _p.x - _q.x, nz = _p.z - _q.z, nl = Math.hypot(nx, nz);
      if (nl < 1e-4) { nx = -V.x; nz = -V.z; nl = Math.hypot(nx, nz) || 1; }
      nx /= nl; nz /= nl;
      C.x += nx * 0.3; C.z += nz * 0.3;
      const vn = V.x * nx + V.z * nz, sp = V.length();
      if (R.phase === 'chute') V.x = V.z = 0;   // under the canopy the way on stops against it, the heading kept
      else {
        if (vn < 0) { V.x -= 1.5 * vn * nx; V.z -= 1.5 * vn * nz; }   // bounce off at half the speed into the wall
        V.multiplyScalar(0.6);
        if (Math.hypot(V.x, V.z) > 1) R.yaw = Math.atan2(V.x, -V.z);
      }
      dust(_q.x, _q.y, _q.z, 8, 3); thud(Math.min(1, sp / 60));
      if (sp > 25 && toastT <= 0) { ctx.ui.toast('Bonk! Walls win.', 1200); toastT = 1.5; }
    }
    // stay over the terrain grid (or in the area you are in: the airport)
    const TR = ctx.area || ctx.terrain;
    const cx = clamp(C.x, TR.x0 + 30, TR.xMax - 30), cz = clamp(C.z, TR.z0 + 30, TR.zMax - 30);
    if (cx !== C.x) { C.x = cx; V.x = 0; }
    if (cz !== C.z) { C.z = cz; V.z = 0; }
        // the lowest end against the ground and roofs (anything not above where it was last frame)
    const d2 = dir(R, _d), lx = C.x + lowEnd * d2.x * h, lz = C.z + lowEnd * d2.z * h, low = C.y + lowEnd * d2.y * h - spread;
    const g = high ? ctx.heightAt(lx, lz) : collide.groundAt(lx, lz, Math.max(prevLow, low) + 0.05, 0.3);
    R.agl = low - g; R.gy = g; R.lx = lx; R.lz = lz;
    // the high end against the undersides of decks, bridges and canopies it climbs into (only when rising)
    const top = C.y - lowEnd * d2.y * h + spread;
    if (!high && top > prevTop) {
      let under = Infinity;
      for (const p of collide.shapesAt(C.x - lowEnd * d2.x * h, C.z - lowEnd * d2.z * h)) if (p.bottom >= prevTop - 0.05 && p.bottom < top && p.bottom < under) under = p.bottom;
      if (under < Infinity) {
        C.y -= top - under + 0.02;
        if (V.y > 0) { thud(Math.min(1, V.y / 40)); V.y *= -0.3; }
      }
    }
    return g;
  }

  // Kilometres up: the sky dome and the camera's far plane move out so the whole map stays in sight below, the near plane
  // too (or the depth buffer could not tell a road from the ground).
  const sky = ctx.scene.getObjectByName('sky'), far0 = ctx.camera.far, near0 = ctx.camera.near;
  function seeFar(y) {
    const k = clamp((y - 1000) / 1000, 0, 1), far = far0 + y * k;
    if (ctx.camera.far === far) return;
    ctx.camera.far = far; ctx.camera.near = near0 + 3 * k;
    ctx.camera.updateProjectionMatrix();
    if (sky) sky.scale.setScalar(far / far0);
  }

  function flight(R, dt) {
    const m = input.move, thrust = input.held('jump') || (input.held('sprint') && !touch()), V = R.V, C = R.C;
    toastT -= dt;
    if (R.phase === 'pad') {
      R.yaw = wrap(R.yaw + m.x * 1.2 * dt);   // aim the heading before launch
      if (thrust) {
        if (R.refuel) { if (toastT <= 0) { ctx.ui.toast(`Refuelling: ${Math.round((100 * R.fuel) / R.st.burn)}%`, 1200); toastT = 1.3; } }
        else { setPhase(R, 'fly'); R.offT = 0; R.top = 0; ignite(); }
      }
    }
    if (R.phase === 'fly' && (input.pressed('interact') || input.pressed('down')) && R.agl > 6) {
      if (R.agl < CHUTE_MAX) openChute(R);
      else ctx.ui.toast('Too high for the parachute: it opens by itself near the ground.', 2200);
    }
    if (R.phase === 'fly') {
      const burn = thrust && R.fuel > 0;
      if (burn) {
        R.fuel = Math.max(0, R.fuel - dt);
        if (R.fuel === 0) { ctx.ui.toast('Fuel gone: engine cut', 1800); au.tone({ type: 'square', f: 300, f1: 120, dur: 0.3, gain: 0.03 }); }
      }
      R.burning = burn;
      R.offT = burn ? 0 : R.offT + dt;
      // steering: thrust vectoring while it burns, only the fins after
      const sp = V.length(), rate = R.st.agile * (burn ? 1 : 0.35) / Math.max(1, sp / FAST);
      R.elev = clamp(R.elev - m.y * 1.3 * rate * dt, -1.45, HALF_PI);
      R.yaw = wrap(R.yaw + m.x * 1.6 * rate * dt);
      if (!burn && sp > 2) {   // weathervaning: the fins swing the nose into the airflow (nose-down on the way back)
        const k = 1 - Math.exp(-(0.8 + sp / 20) * dt), hs = Math.hypot(V.x, V.z);
        R.elev += (Math.asin(clamp(V.y / sp, -1, 1)) - R.elev) * k;
        if (hs > 1) R.yaw = wrap(R.yaw + wrap(Math.atan2(V.x, -V.z) - R.yaw) * k);
      }
      const d = dir(R, _d);
      // forces: thrust along the nose, gravity, quadratic drag; the fins turn the velocity toward the nose
      const [T, drag] = rocketForces(R.st, R.fuel, C.y, _f), vy = V.y;
      if (burn) V.addScaledVector(d, T * dt);
      V.y -= G * dt;
      V.multiplyScalar(1 / (1 + drag * V.length() * dt));
      R.top = Math.max(R.top, sp / soundSpeed(C.y));
      if (sp > 5) {
        const along = V.dot(d), k = 1 - Math.exp(-(burn ? 2.5 : 1) * Math.min(1, sp / 60) * dt);
        V.x -= (V.x - d.x * along) * k; V.y -= (V.y - d.y * along) * k; V.z -= (V.z - d.z * along) * k;
      }
      if (vy > 0 && V.y <= 0 && R.agl > 1000) ctx.ui.toast(`Apogee ${(R.agl / 1000).toFixed(1)} km · fastest Mach ${R.top.toFixed(2)}`, 4000);
      const g = move(R, dt);
      // the recovery parachute: out of fuel (or the engine idle a moment), falling, close to the ground
      if ((R.fuel <= 0 || R.offT > 0.6) && V.y < -6 && R.agl < 20 + 0.8 * -V.y) openChute(R);
      if (R.agl <= 0) {
        if (burn && V.y > -15) {   // skimming the ground under power: ride over it
          C.y -= R.agl; if (V.y < 0) V.y = 0;
          R.elev = Math.max(R.elev, 0.05);
          V.x *= Math.exp(-1.5 * dt); V.z *= Math.exp(-1.5 * dt);
          if ((ctx.frame & 7) === 0) dust(C.x, g, C.z, 3, 4);
        } else if (R.phase === 'fly') return touchdown(R, g, !(V.length() < 14 && R.elev > 1.2));
      }
    }
    if (R.phase === 'chute') {
      R.burning = false;
      R.chute = Math.min(1, R.chute + dt * 2.5);
      const k = 1 - Math.exp(-4 * R.chute * dt);
      const lo = C.y - R.len / 2;   // flare for the ground 1.5 s ahead too: a roof edge it glides onto
      if (K) K.glide(R, V, m.x, m.y, Math.min(R.agl, lo - collide.groundAt(C.x + V.x * 1.5, C.z + V.z * 1.5, lo)), dt);
      else { V.x *= 1 - k * 0.6; V.z *= 1 - k * 0.6; V.y += (CHUTE_VY - V.y) * k; }
      R.elev += (HALF_PI - R.elev) * (1 - Math.exp(-2 * dt));   // it hangs nose-up under the canopy
      // gliding on against a wall: held clear of it (so it does not bump it again and again), sliding down
      if (lo < HIGH && collide.resolve(_p.set(C.x, lo, C.z), R.reach + 0.35, R.len, 0.3)) { C.x = _p.x; C.z = _p.z; }
      const g = move(R, dt);
      if (R.agl <= 0) return touchdown(R, g, (K ? -V.y : V.length()) > 16);   // gliding in is no crash: only the sink counts
    }
    pose(R);
    A.pos.copy(C); A.yaw = R.yaw; A.vel.copy(V); A.grounded = R.phase === 'pad';

    // chase camera: unless the player looks around, swing behind the flight path; below it on a climb
    const L = input.look, sp = V.length();
    idle = L.dx || L.dy ? 0 : idle + dt;
    if (idle > 0.8) {
      const phi = sp > 8 ? Math.asin(clamp(V.y / sp, -1, 1)) : 0;
      const high = clamp((C.y - 400) / 1200, 0, 1);   // up there the view is the city below
      const tp = R.phase === 'fly' ? THREE.MathUtils.lerp(clamp(-0.2 + 0.32 * phi, -0.85, 0.3), -0.9, high) : R.phase === 'chute' ? -0.12 : 0.05;
      const k = 1 - Math.exp(-2.5 * dt);
      A.camYaw = wrap(A.camYaw + wrap(R.yaw - A.camYaw) * k);
      A.camPitch += (tp - A.camPitch) * k;
    }
    seeFar(C.y);
    const f = clamp(sp / 300, 0, 1), hang = R.phase === 'chute' ? 1 : 0;   // under the canopy: back off to see it
    A.cam.fov = 60 + 20 * f; A.cam.dist = R.len + 4.5 + 3 * f + 6 * hang; A.cam.height = 0.3 + (R.len / 2 + 1.5) * hang;
  }

  for (const R of list) {
    plaquePrompt(R);
    A.modes.set(R.mode, {
      label: R.name,
      enter() {
        collide.remove(PARK); ctx.interact.remove('rk:board');
        if (R.phase !== 'pad') { R.phase = 'pad'; R.elev = HALF_PI; R.C.y = R.gy + R.len / 2; R.V.set(0, 0, 0); pose(R); }
        A.pos.copy(R.C); A.yaw = R.yaw; A.camYaw = R.yaw; A.camPitch = 0.05; A.vel.set(0, 0, 0); A.grounded = true;
        Object.assign(A.cam, { dist: R.len + 4.5, height: 0.3, fov: 60, shoulder: 0, follow: false, lockY: true });
        idle = 1; R.offT = 0;
        setPhase(R, 'pad');
        soundStart();
        K || import('../planes/chute.js').then((c) => { K = c; }, () => {});
        au.noise({ dur: 0.08, gain: 0.08, filter: 'lowpass', f: 700, q: 0.7, attack: 0.003 });   // the hatch
        tipT = told.v ? 0 : 12;
        if (!told.v) { if (touch()) ctx.ui.toast('THRUST burns, the stick steers, CHUTE lands', 5000); told.v = true; ctx.save.set('rockets:told', true); }
        if (R.refuel) ctx.ui.toast(`Refuelling: ${Math.round((100 * R.fuel) / R.st.burn)}%`, 1500);
      },
      exit() {
        if (R.phase === 'fly' || R.phase === 'chute') {   // forced out mid-flight (teleport, debug): drop it where it is
          const g = collide.groundAt(R.C.x, R.C.z, Math.min(R.C.y, HIGH));
          R.V.set(0, 0, 0); R.burning = false; R.chute = 0; R.gy = g; R.elev = HALF_PI; R.C.y = g + R.len / 2; R.refuel = true; pose(R);
        }
        if (R.phase === 'pad' || R.phase === 'fly' || R.phase === 'chute') R.phase = 'parked';
        A.cam.lockY = false; seeFar(0);
        park(R);
        exitSpot(R, A.pos);
        A.yaw = A.camYaw; A.vel.set(0, 0, 0);
        ctx.emit('ui:buttons', { owner: 'rocket', buttons: [] });
        ctx.ui.panel('rocket', null);
        soundStop();
      },
      update(dt) { flight(R, dt); },
    });
  }
  // On the pad this is always the nearest prompt. In the air Q / X (touch CHUTE) opens the parachute, with no prompt.
  const aboard = () => !!D && A.mode === D.mode;
  for (const R of list) leave({ pos: R.C, home: R.a, out: () => D === R && !aboard(), back: () => home(R) });
  ctx.interact.add({ id: 'rk:out', pos: A.pos, r: 50, out: true, label: 'Get out', when: () => aboard() && D.phase === 'pad', use: getOut });
  ctx.on('teleport', () => {
    if (!aboard()) return;
    D.C.copy(A.pos);
    D.C.y = Math.max(A.pos.y, collide.groundAt(A.pos.x, A.pos.z) + D.len / 2);
    if (D.phase === 'pad') D.gy = D.C.y - D.len / 2;
    pose(D);
  });
  ctx.rockets = {
    list: list.map((R) => ({ id: R.id, name: R.name, thrust: R.st.thrust, g: R.st.thrust / R.st.wet / G, burn: R.st.burn })),
    got, pick, getOut, collect: (id) => { const R = byId.get(id); if (R) collect(R); },
    state: (id) => byId.get(id),
    // Other players' rocket (multiplayer): the same geometry and material, turned about its middle by the caller.
    // '<id>_c' is the rocket hanging under its open parachute (multiplayer sends it while the canopy is out).
    makeVisual(key) {
      const chute = key.endsWith('_c'), R = byId.get(chute ? key.slice(0, -2) : key);
      if (!R) return null;
      const o = new THREE.Group(), m = new THREE.Mesh(R.mesh.geometry, R.mesh.material);
      o.add(m);
      o.userData.rocket = true; o.userData.chute = chute; o.userData.tagY = R.len / 2 + 1;
      if (!chute) {   // the engine: lit while the rocket gains speed on its way up
        flameMat ??= look.unlitMaterial({ uniforms: { uFlame: { value: look.linV('#FF9A3C') } }, fragmentPars: 'uniform vec3 uFlame;', fragmentMain: 'albedo = uFlame; emissive = uFlame * 1.4;' });
        const L = 0.6 + 16 * R.r, f = new THREE.Mesh(new THREE.ConeGeometry(R.r * 0.8, L, 10).rotateX(Math.PI), flameMat);
        let on = 0, sp = 0;
        f.position.y = -(R.len + L) / 2; f.visible = false;
        o.add(f);
        o.userData.animate = (dt, r) => {
          const s = Math.hypot(r.speed, r.vy);
          sp += (s - sp) * (1 - Math.exp(-dt / 0.3));   // its speed some 0.3 s ago: from frame to frame it trembles
          on = s - sp > 0.6 && r.vy > 0.5 ? 0.3 : on - dt;
          f.visible = on > 0; f.scale.y = 0.9 + 0.2 * Math.random();
        };
      }
      if (chute) {
        canopyMat ??= look.litMaterial({ vertexColors: true, side: THREE.DoubleSide });
        const c = new THREE.Mesh(canopyGeo, canopyMat), S = 1.2 + 0.25 * R.len;
        c.position.y = R.len / 2; c.scale.setScalar(S);
        o.add(c);
        o.userData.tagY = R.len / 2 + S * 1.4 + 0.6;
      }
      return o;
    },
  };

  // ---------------------------------------------------------------- per frame: refuelling, effects, HUD
  return {
    update(dt) {
      for (const R of list) {
        if (!R.refuel || R.phase === 'fly' || R.phase === 'chute') continue;
        R.fuel = Math.min(R.st.burn, R.fuel + (R.st.burn / REFUEL) * dt);
        if (R.fuel >= R.st.burn) { R.refuel = false; if (aboard() && D === R) ctx.ui.toast('Fuelled up', 1200); }
      }
      if ((audioT -= dt) <= 0) { audioT = 1 / 15; soundTick(aboard() ? D : null); }
      const R = D;
      let on = pLive > 0;
      // plume
      if (R && R.burning) {
        const d = dir(R, _d), h = R.len / 2, ex = R.C.x - d.x * h, ey = R.C.y - d.y * h, ez = R.C.z - d.z * h;
        // two axes across the flame
        _p.set(d.z, 0, -d.x); if (_p.lengthSq() < 1e-4) _p.set(1, 0, 0); _p.normalize();
        _q.crossVectors(d, _p);
        const Lp = 0.6 + 8 * R.r * 2, cols = plumeCol.get(R), fl = 0.9 + 0.2 * Math.random();
        for (let j = 0; j < PL; j++) {
          const L = Lp * PLEN[j] * fl, w = R.r * PWID[j];
          ax[0] = _p.x * w; ax[1] = _p.y * w; ax[2] = _p.z * w;
          ay[0] = -d.x * L; ay[1] = -d.y * L; ay[2] = -d.z * L;
          az[0] = _q.x * w; az[1] = _q.y * w; az[2] = _q.z * w;
          tv[0] = ex - d.x * L * 0.92; tv[1] = ey - d.y * L * 0.92; tv[2] = ez - d.z * L * 0.92;
          setM(j, ax, ay, az, tv);
          if (IK[j * 2 + 1] !== PGLOW[j] || IC[j * 3] !== cols[j].r) { IK[j * 2 + 1] = PGLOW[j]; fxKind.needsUpdate = true; setCol(j, cols[j]); }
        }
        // smoke trail, spaced along the path; a ground cloud at lift-off
        const sp = R.V.length();
        R.smokeAcc += sp * dt + 3 * dt;
        const gap = 0.8 + R.r * 4;
        for (let n = 0; R.smokeAcc > gap && n < 5; n++) {
          R.smokeAcc -= gap;
          const back = R.smokeAcc;   // spread over this frame's path
          spawn(ex - d.x * Lp - (R.V.x / (sp || 1)) * back, ey - d.y * Lp - (R.V.y / (sp || 1)) * back, ez - d.z * Lp - (R.V.z / (sp || 1)) * back,
            R.V.x * 0.08 + (Math.random() - 0.5) * 1.5, R.V.y * 0.08 + (Math.random() - 0.5) * 1.5, R.V.z * 0.08 + (Math.random() - 0.5) * 1.5,
            2.2, 0.3 + R.r * 2, (0.7 + R.r * 8) * R.puff, smokeCol.get(R));
        }
        if (R.smokeAcc > gap) R.smokeAcc = 0;
        if (R.agl < 10 && (ctx.frame & 1) === 0) {
          const a = Math.random() * Math.PI * 2, s = 6 + Math.random() * 4;
          spawn(ex, R.gy + 0.3, ez, Math.cos(a) * s, 0.5, Math.sin(a) * s, 1.6, 0.4, 1.7, padCol);
        }
        on = true;
      } else for (let j = 0; j < PL; j++) zero16(j);
      // parachute: canopy over the nose, opening out, deflating after touchdown
      if (R && (R.chute > 0 || R.chuteGone > 0)) {
        if (R.chute <= 0) R.chuteGone = Math.max(0, R.chuteGone - dt * 1.2);
        const open = R.chute > 0 ? R.chute : R.chuteGone, S = 1.2 + 0.25 * R.len;
        const d = dir(R, _d), h = R.len / 2, wx = S * (0.25 + 0.75 * open), wy = S * (R.chute > 0 ? 1 : open);
        const r = R.phase === 'chute' ? R.roll : 0, sr = Math.sin(r), cr = Math.cos(r), cy = Math.cos(R.yaw), sy = Math.sin(R.yaw);   // banked as the rocket (pose)
        ax[0] = wx * cr * cy; ax[1] = -wx * sr; ax[2] = wx * cr * sy; ay[0] = wy * sr * cy; ay[1] = wy * cr; ay[2] = wy * sr * sy; az[0] = -wx * sy; az[1] = 0; az[2] = wx * cy;
        tv[0] = R.C.x + (cr * d.x + sr * cy) * h; tv[1] = R.C.y + cr * d.y * h; tv[2] = R.C.z + (cr * d.z + sr * sy) * h;
        setM(CH, ax, ay, az, tv);
        on = true;
      } else zero16(CH);
      // particles
      if (pLive > 0) {
        let live = 0;
        const dr = Math.exp(-1.4 * dt);
        for (let i = 0; i < NP; i++) {
          const o = (P0 + i) * 16;
          if (pa[i] >= pl[i]) { if (M[o] !== 0 || M[o + 15] !== 0) M.fill(0, o, o + 16); continue; }
          pa[i] += dt;
          const t = Math.min(1, pa[i] / pl[i]);
          pv[i * 3] *= dr; pv[i * 3 + 1] = pv[i * 3 + 1] * dr + 0.5 * dt; pv[i * 3 + 2] *= dr;
          pp[i * 3] += pv[i * 3] * dt; pp[i * 3 + 1] += pv[i * 3 + 1] * dt; pp[i * 3 + 2] += pv[i * 3 + 2] * dt;
          let s = ps[i * 2] + (ps[i * 2 + 1] - ps[i * 2]) * Math.sqrt(t);
          if (t > 0.7) s *= (1 - t) / 0.3;   // shrink away instead of fading (opaque, no sorting)
          M[o] = s; M[o + 1] = 0; M[o + 2] = 0; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = s; M[o + 6] = 0; M[o + 7] = 0;
          M[o + 8] = 0; M[o + 9] = 0; M[o + 10] = s; M[o + 11] = 0;
          M[o + 12] = pp[i * 3]; M[o + 13] = pp[i * 3 + 1]; M[o + 14] = pp[i * 3 + 2]; M[o + 15] = 1;
          live++;
        }
        pLive = live;
        on = true;
      }
      fx.visible = on;
      if (on) fx.instanceMatrix.needsUpdate = true;

      // HUD: speed, height, fuel gauge
      if (aboard()) {
        tipT -= dt;
        if ((panelT -= dt) <= 0) {
          panelT = 0.1;
          const f = R.fuel / R.st.burn, sp = R.V.length();
          const status = R.phase === 'pad' ? (R.refuel ? `Refuelling ${Math.round(f * 100)}%` : 'Ready') : R.phase === 'chute' ? 'Parachute' : R.burning ? 'Burn' : R.fuel <= 0 ? 'Engine out' : 'Coast';
          const tip = touch() && tipT > 0 ? `<div style="opacity:.75;margin-top:6px;line-height:1.45">THRUST burns · stick steers · CHUTE</div>` : '';
          const alt = Math.max(0, R.phase === 'pad' ? 0 : R.agl);
          ctx.ui.panel('rocket', `<div class="rb-k">YJSP · ${R.name}</div><b style="font-size:20px">${Math.round(sp * 2.237)}</b> mph · ${sp > 240 ? `Mach ${(sp / soundSpeed(R.C.y)).toFixed(2)} · ` : ''}${alt < 2000 ? `${Math.round(alt)} m` : `${(alt / 1000).toFixed(1)} km`} up`
            + `<div style="margin-top:7px;height:7px;width:180px;max-width:100%;background:rgba(255,255,255,.14)"><div style="height:100%;width:${(f * 100).toFixed(1)}%;background:${f < 0.25 ? '#E0573A' : '#EAAA00'}"></div></div>`
            + `<div class="rb-k" style="margin-top:5px">Fuel ${(R.fuel).toFixed(1)} s · ${status}</div>${tip}`, 'rb-veh');
        }
      }
    },
  };
}
