// Baseball: everything you see and hear of a match. baseball_sim.js plays it, baseball_game.js starts both and draws the HUD,
// landmarks/russ_chandler.js is the ballpark (PARK: its seats and the videoboard).
//
//   const stage = await createStage(ctx, place, teams)   place { x, z, y, yaw, board, rows }, teams [home, visitors] (baseball_teams.js)
//   stage.draw(s, { cam: 'bat' | 'pitch' | 'ball' | 'wide', team }, dt)   once a frame after the steps of the simulation
//   stage.screen(u, v, out) -> { x, y, on }              CSS pixels of a point of the plate plane; stage.plate(px, py, out) -> { u, v } is the way back
//   stage.at(i, out, up = 2.3) -> { x, y, on }           CSS pixels of the point `up` metres over the ground at man i
//   stage.dispose()
//
// Thirteen students of ctx.characters: nine in the field, the batter, three runners. They change clothes with every half inning. Shirts with
// numbers, batting helmets, gloves, the catcher's gear, the bat, the ball and the live picture of the videoboard are instanced meshes with one
// material. Hands find the bat and the ball by `reach` (two bones). Poses, marks, crowd cards and sound of the stands: match_parts.js.
// Field frame: x along the left foul line, y along the right one, z up (see baseball_sim.js).
import * as THREE from 'three';
import { ACT, ballAt, BASES, HZ, landing, manAt, numberOf, PHASE, plateXY, playOf, playTime, scene, WHY } from './baseball_sim.js';
import { AL, AR, arm, body, CARD, clamp, crowdCards, crowdSound, digitTexture, ease, groundMarks, HED, instancer, key, leg, legs, mix, PEL, poser, R, RING, SPI, T, TAU, TL, TR, wrap } from './match_parts.js';

const N = 13, S2 = Math.SQRT1_2, SKINS = ['#E6B591', '#7D4F31', '#CC9466', '#55331F', '#A9714A'], HAIR = ['buzz', 'short', 'long', 'short', 'curly'];
const MOUND = [13.04, 13.04], TRAIL = 12;

// ---------------------------------------------------------------- poses
// reach() puts a hand at a point: of the chest's frame, or of the man's (right, up, back) if `py`, the height of his pelvis, is given.
// swivel turns the elbow outward. `a.dir` is the way the bat points, in the chest's frame.
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
const UPPER = 0.29, LOWER = 0.305;
function reach(left, x, y, z, py = null, swivel = 0) {
  _b.set(x, y, z);
  if (py != null) {
    _b.y -= py; _b.applyQuaternion(_q.setFromEuler(_e.set(T[PEL], T[PEL + 1], T[PEL + 2])).invert());
    _b.y -= 0.07; _b.applyQuaternion(_q.setFromEuler(_e.set(T[SPI], T[SPI + 1], T[SPI + 2])).invert());
  }
  _b.x += left ? 0.21 : -0.21; _b.y -= 0.395;
  const l = clamp(_b.length(), 0.14, 0.585), bend = Math.acos(clamp((l * l - UPPER * UPPER - LOWER * LOWER) / (2 * UPPER * LOWER), -1, 1));
  _q.setFromUnitVectors(_a.set(0, -UPPER - LOWER * Math.cos(bend), -LOWER * Math.sin(bend)).normalize(), _b.normalize());
  if (swivel) _q.premultiply(_q2.setFromAxisAngle(_b, (left ? -swivel : swivel) * R));
  _e.setFromQuaternion(_q);
  const j = left ? AL : AR;
  T[j] = _e.x; T[j + 1] = _e.y; T[j + 2] = _e.z; T[j + 3] = bend; T[j + 4] = T[j + 5] = 0;
}
function toward(left, k, fwd, out, elbow) { const j = left ? AL : AR; T[j] = mix(T[j], fwd * R, k); T[j + 1] *= 1 - k; T[j + 2] = mix(T[j + 2], (left ? -out : out) * R, k); T[j + 3] = mix(T[j + 3], elbow * R, k); }
// Both hands on the bat: the grip `r` metres from the spine on the heading `at` (degrees to the left of where his chest looks when he stands), at
// height y of the chest; the bat points to the heading `to`, `up` degrees over the level.
function grip(a, at, r, y, to, up) {
  const turn = (T[SPI + 1] + T[PEL + 1]) / R, h = (at - turn) * R, g = (to - turn) * R, c = Math.cos(up * R);
  a.dir.set(-Math.sin(g) * c, Math.sin(up * R), -Math.cos(g) * c);
  const x = -Math.sin(h) * r, z = -Math.cos(h) * r;
  reach(true, x - a.dir.x * 0.045, y - a.dir.y * 0.045, z - a.dir.z * 0.045, null, 20); reach(false, x + a.dir.x * 0.045, y + a.dir.y * 0.045, z + a.dir.z * 0.045, null, 35);
}
const spread = (l, r = l) => { T[TL + 2] = -l * R; T[TR + 2] = r * R; };
const POSE = {
  ready(a) {   // in the field: low, glove open over the grass
    const sway = Math.sin(a.c.t * 2.1 + a.i) * 2;
    body(-20, -30, 0, 34); const y = legs(48 + sway, -74, 44 - sway, -72); spread(16);
    reach(true, -0.12, 0.5, -0.5, y); reach(false, 0.12, 0.52, -0.46, y);
    return y;
  },
  hold() { body(0, -4, 0, 2); reach(true, -0.04, 0.24, -0.27); reach(false, 0.05, 0.25, -0.25); return legs(3, -7, -3, -7); },   // the ball hides in the glove
  wind(a, t) {   // a right-handed pitcher: the left knee comes up, a long step to the plate, the arm over the top at 0.9 s
    body(0, key(t, 0, -4, 0.45, 5, 0.72, -2, 0.9, -30, 1.12, -58, 1.35, -50, 1.8, -8));
    T[PEL + 1] = key(t, 0, 0, 0.3, -78, 0.55, -84, 0.74, -52, 0.9, 6, 1.1, 24, 1.8, 0) * R;
    T[SPI + 1] = key(t, 0, 0, 0.55, -14, 0.76, -42, 0.9, 16, 1.1, 42, 1.8, 0) * R;
    T[HED] = key(t, 0, 2, 0.75, 4, 0.9, 20, 1.15, 40, 1.8, 4) * R; T[HED + 1] = clamp(-(T[PEL + 1] + T[SPI + 1]), -78 * R, 78 * R);
    reach(true, -0.03, 0.22, -0.27); reach(false, 0.05, 0.24, -0.25);
    const k = ease(0.46, 0.62, t) * ease(1.9, 1.5, t);
    toward(false, k, key(t, 0.5, -10, 0.66, 20, 0.78, 108, 0.84, 118, 0.9, 150, 1.0, 92, 1.14, 34, 1.5, 24), key(t, 0.5, 40, 0.66, 86, 0.78, 88, 0.84, 76, 0.9, 26, 1.0, -6, 1.14, -34, 1.5, -10), key(t, 0.5, 20, 0.66, 40, 0.78, 100, 0.84, 104, 0.9, 10, 1.0, 10, 1.14, 26, 1.5, 40));
    toward(true, k, key(t, 0.5, 40, 0.7, 88, 0.84, 70, 0.95, 34, 1.5, 24), key(t, 0.5, 40, 0.7, 74, 0.84, 34, 0.95, 12), key(t, 0.5, 30, 0.7, 8, 0.84, 70, 0.95, 108, 1.5, 70));
    const y = legs(key(t, 0, 3, 0.28, 78, 0.48, 96, 0.64, 48, 0.76, 48, 0.9, 52, 1.2, 46, 1.8, 2), key(t, 0, -7, 0.28, -80, 0.48, -104, 0.64, -34, 0.76, -38, 0.9, -56, 1.2, -44, 1.8, -6),
      key(t, 0, -3, 0.46, -2, 0.64, -18, 0.78, -42, 0.9, -44, 1.06, 6, 1.24, 26, 1.8, -2), key(t, 0, -7, 0.46, -12, 0.64, -34, 0.78, -22, 0.9, -34, 1.06, -86, 1.24, -44, 1.8, -6));
    T[TL + 2] = key(t, 0.46, 0, 0.64, -34, 0.78, -18, 0.92, -2) * R;
    return y;
  },
  crouch(a) {   // the catcher: the glove waits where the ball will be
    body(-14, -16, 0, 16); const y = legs(104, -126, 104, -126); spread(26);
    reach(true, a.aim.x, a.aim.y, a.aim.z, y); arm(false, 18, 22, 96);
    return y;
  },
  stance(a) {   // side-on to the pitcher, bat up behind the right ear. load: the front foot lifts as the ball comes
    const l = a.load, sway = Math.sin(a.c.t * 2.6) * 4;
    body(-8, -14, -8 - 12 * l, 8); T[HED + 1] = 74 * R - T[SPI + 1];
    const y = legs(26 + 26 * l, -44 - 26 * l, 24, -44 - 4 * l); spread(15 + 5 * l, 17);
    grip(a, -58 - 14 * l, 0.25, 0.3, -152 - 10 * l + sway, 54 - 8 * l + sway);
    return Math.min(y, 0.83);
  },
  swing(a, t) {   // 0: the bat is at the ball in two frames. low: the barrel goes down to a low pitch
    const turn = key(t, 0, 6, 0.04, 30, 0.2, 72, 0.4, 86, 1.1, 74), up = key(t, 0, -6, 0.035, a.low, 0.11, a.low * 0.4, 0.3, 34, 0.5, 62, 1.1, 52);
    body(-4, key(t, 0, -16, 0.2, -6), 0, 6); T[PEL + 1] = turn * 0.42 * R; T[SPI + 1] = turn * 0.58 * R; T[HED + 1] = key(t, 0, 40, 0.1, 10, 0.5, 60) * R - T[SPI + 1];
    const y = legs(key(t, 0, 30, 0.1, 20), key(t, 0, -30, 0.1, -10), -24, key(t, 0, -36, 0.1, -16)); spread(14, 12); T[TR + 6] -= 36 * ease(0, 0.1, t) * R;   // up on the back toe
    grip(a, key(t, 0, -34, 0.035, 2, 0.12, 48, 0.32, 118, 0.5, 124), key(t, 0, 0.36, 0.035, 0.47, 0.12, 0.45, 0.32, 0.27), key(t, 0, 0.2, 0.035, 0.12, 0.12, 0.16, 0.32, 0.4), key(t, 0, -88, 0.035, 0, 0.12, 104, 0.3, 190, 0.5, 222), up);
    return Math.min(y, 0.86);
  },
  catch(a) {   // the glove goes to the ball, wherever it is
    const b = a.ball, low = ease(1, 0.2, b.y);
    let y = a.c.pelvisY;
    if (a.still > 0.5) { body(-6 - 36 * low, -6 - 34 * low, 0, 10 + 20 * ease(1.4, 2.1, b.y)); y = legs(10 + 62 * low, -16 - 76 * low, 6 + 20 * low, -14 - 70 * low); spread(6 + 10 * low); } else T[SPI] -= 22 * low * R;
    reach(true, b.x, b.y, b.z, y); reach(false, b.x + 0.16, b.y - 0.1, b.z + 0.08, y);
    return y;
  },
  throw(a, t) {   // a quarter of a second to let go
    T[SPI] = key(t, 0, 0, 0.12, 5, 0.27, -22, 0.45, -26) * R; T[SPI + 1] = key(t, 0, -15, 0.12, -52, 0.25, 22, 0.45, 42) * R; T[HED + 1] = -0.85 * T[SPI + 1];
    arm(false, key(t, 0, 60, 0.13, 108, 0.25, 142, 0.42, 42), key(t, 0, 40, 0.13, 88, 0.25, 24, 0.42, -22), key(t, 0, 104, 0.14, 100, 0.25, 12, 0.42, 24));
    arm(true, key(t, 0, 60, 0.12, 86, 0.28, 24), key(t, 0, 0, 0.12, 20), key(t, 0, 80, 0.12, 14, 0.28, 92));
    return a.still > 0.5 ? legs(key(t, 0, 10, 0.18, 34), key(t, 0, -14, 0.18, -28), key(t, 0, -8, 0.25, -26), key(t, 0, -18, 0.25, -32)) : null;
  },
  dive(a, t) {
    body(key(t, 0, -16, 0.16, -78, 0.4, -86), key(t, 0, -14, 0.2, 8), 0, key(t, 0, 20, 0.2, 58)); arm(true, key(t, 0, 60, 0.12, 168), 6, 4); arm(false, key(t, 0, 40, 0.16, 120), 24, 30);
    T[TL] = key(t, 0, 10, 0.2, -12) * R; T[TL + 3] = -14 * R; T[TL + 6] = -60 * R; T[TR] = key(t, 0, 30, 0.2, 4) * R; T[TR + 3] = key(t, 0, -60, 0.3, -30) * R; T[TR + 6] = -60 * R;
    return key(t, 0, 0.8, 0.14, 0.7, 0.36, 0.17);
  },
  lead() { body(-14, -24, 0, 26); arm(false, 34, 26, 40); arm(true, 34, 26, 40); const y = legs(42, -64, 38, -62); spread(20); return y; },
  cheer(a, t) {
    const hop = Math.abs(Math.sin(t * 6.5 + a.i)); T[HED] = 12 * R;
    if (a.i % 3) { arm(true, 160, 12 + 8 * hop, 12); arm(false, 160, 12 + 8 * hop, 12); } else arm(false, 148 + 20 * hop, 8, 50 - 40 * hop);
    return a.still < 0.5 ? null : legs(14 * (1 - hop), -26 * (1 - hop), 14 * (1 - hop), -26 * (1 - hop)) + 0.24 * hop;
  },
  sad() { body(-6, -18, 0, -30); arm(false, 8, 8, 14); arm(true, 8, 8, 14); return legs(4, -8, -2, -8); },
};
const { NAMES, pose, blend } = poser(POSE, { swing: 60, catch: 9, throw: 22, dive: 22, stance: 7, wind: 14, ready: 5, lead: 6 }, { swing: 7, dive: 4, wind: 8, throw: 7, ready: 9 });
const DOING = { [ACT.READY]: 'ready', [ACT.HOLD]: 'hold', [ACT.WIND]: 'wind', [ACT.CROUCH]: 'crouch', [ACT.STANCE]: 'stance', [ACT.SWING]: 'swing', [ACT.CATCH]: 'catch', [ACT.THROW]: 'throw', [ACT.DIVE]: 'dive', [ACT.CHEER]: 'cheer', [ACT.SAD]: 'sad', [ACT.LEAD]: 'lead' };

// ---------------------------------------------------------------- gear. aKind: 0 shell, 1 dark metal, 2 shirt with belt, 3 leather, 4 padding, 5 bat, 6 ball, 7 the videoboard
function gearGeometry(merge) {
  const tag = (g, kind) => { g = g.index ? g.toNonIndexed() : g; g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(kind), 1)); return g; };
  const blob = (x, y, z, sx, sy, sz, kind, rz = 0, rx = 0) => tag(new THREE.SphereGeometry(1, 9, 6).scale(sx, sy, sz).rotateX(rx).rotateZ(rz).translate(x, y, z), kind);
  // Batting helmet on the head joint, face at -z: a round shell down to the brow, a peak, and flaps over the ears.
  const shell = new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI * 0.55).scale(0.134, 0.15, 0.154).translate(0, 0.215, 0.012);
  const peak = new THREE.CylinderGeometry(0.112, 0.112, 0.014, 12, 1, false, Math.PI / 2, Math.PI).scale(1, 1, 1.05).rotateX(-0.12).translate(0, 0.218, -0.125), ears = [-1, 1].map((s) => blob(s * 0.126, 0.165, 0.005, 0.018, 0.072, 0.062, 0));
  const helmet = merge([tag(shell, 0), tag(peak, 0), ...ears]);
  // Shirt: the torso of player.js 7 mm wider, with a belt at the waist
  const tr = (y) => 0.166 + (0.034 * (y + 0.03)) / 0.47, shirt = new THREE.CylinderGeometry(1, 1, 1, 20, 8, true), p = shirt.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = -0.085 + (p.getY(i) + 0.5) * 0.525, low = ease(0.1, 0, y), r = tr(y) + 0.007 + 0.024 * low, x = p.getX(i) * r;
    p.setXYZ(i, x, y - (y > 0.4 ? (0.035 * Math.max(0, Math.abs(x) - 0.07)) / 0.13 : 0), p.getZ(i) * r * (0.62 + 0.15 * low));
  }
  shirt.computeVertexNormals();
  // Glove on the left hand: the pocket looks at his right side, the thumb is in front
  const finger = (z, l, rx) => blob(0.004, -0.37 - l * 0.45, z, 0.026, 0.058 + l * 0.3, 0.023, 3, 0.16, rx);
  const glove = merge([blob(-0.012, -0.335, -0.008, 0.036, 0.078, 0.082, 3), finger(0.062, 0.02, -0.24), finger(0.026, 0.07, -0.08), finger(-0.012, 0.07, 0.06), finger(-0.05, 0.05, 0.22), blob(0.012, -0.352, -0.094, 0.026, 0.07, 0.026, 3, 0.1, 0.5), blob(0.014, -0.41, -0.072, 0.012, 0.05, 0.034, 3, 0.16, 0.3)]);
  // The catcher's: mask on the head joint (w 1), padding on the chest (2) and the shins (3); the shader shows each instance its own
  const bars = [0.06, 0.1, 0.14].map((y) => new THREE.TorusGeometry(0.125, 0.008, 4, 12, Math.PI * 0.8).rotateX(Math.PI / 2).rotateY(Math.PI * 1.1 - Math.PI).rotateY(Math.PI).translate(0, y, -0.02));
  const part = (g, w) => { g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(w), 1)); return g; };
  const tub = (r1, r0, y1, y0, dz, z) => new THREE.CylinderGeometry(r1, r0, y1 - y0, 12, 3, true, Math.PI * 0.5, Math.PI).scale(1, 1, dz).translate(0, (y0 + y1) / 2, z);
  const catcher = merge([...bars.map((g) => part(tag(g, 1), 1)), part(tag(new THREE.BoxGeometry(0.02, 0.1, 0.012).translate(0, 0.1, -0.15), 1), 1), part(tag(tub(0.19, 0.175, 0.42, 0.0, 0.8, -0.012), 4), 2), part(tag(tub(0.094, 0.08, 0.05, -0.38, 1.1, -0.004), 4), 3)]);
  const bat = new THREE.LatheGeometry([[0, -0.07], [0.024, -0.066], [0.024, -0.052], [0.0125, -0.045], [0.0125, 0.2], [0.02, 0.4], [0.033, 0.58], [0.033, 0.755], [0.024, 0.782], [0, 0.785]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
  return { helmet, shirt: tag(shirt, 2), glove, catcher, bat: tag(bat, 5), ball: tag(new THREE.SphereGeometry(0.037, 14, 10), 6), board: tag(new THREE.PlaneGeometry(1, 1), 7) };
}

export async function createStage(ctx, place, teams) {
  const { look, camera, audio } = ctx, calm = () => ctx.ui.reducedMotion;
  const FX = Math.sin(place.yaw), FZ = -Math.cos(place.yaw), RX = Math.cos(place.yaw), RZ = Math.sin(place.yaw), FLOOD = 0.4;
  const toWorld = (x, y, h, out) => out.set(place.x + FX * x + RX * y, place.y + h, place.z + FZ * x + RZ * y);
  // The field follows the land (russ_chandler.js draws it 6 cm over it), and the mound is a dome on it: how high the grass is over place.y
  const ground = (x, y) => {
    const r = Math.hypot(x - MOUND[0], y - MOUND[1]);
    return ctx.heightAt(place.x + FX * x + RX * y, place.z + FZ * x + RZ * y) + 0.06 - place.y + key(r, 0, 0.25, 1.6, 0.17, 2.74, 0);
  };
  const root = new THREE.Group(), field = new THREE.Group(), trash = [], people = [];
  root.name = 'baseball';
  field.position.set(place.x, place.y, place.z); field.rotation.y = -place.yaw;   // in it: x = across, z = -along
  root.add(field);
  const keep = (x) => { trash.push(x); return x; }, instanced = instancer(ctx, keep), uNum = { value: keep(digitTexture(THREE, 4)) };
  const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), NONE = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------------------------------------------------------------- the videoboard: what it says now, painted when something changed
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = 512; cv.height = 405;
  const uBoard = { value: keep(new THREE.CanvasTexture(cv)) };
  uBoard.value.colorSpace = THREE.SRGBColorSpace; uBoard.value.generateMipmaps = true; uBoard.value.minFilter = THREE.LinearMipmapLinearFilter;
  let shown = '';
  function paintBoard(s) {
    const order = [1, 0], line = order.map((t) => [teams[t].name.toUpperCase(), s.score[t], s.hits[t], s.runs[t].slice(0, Math.max(2, s.inning))]), over = s.phase === PHASE.END;
    const said = { [WHY.HOMER]: 'HOME RUN', [WHY.HIT1]: 'SINGLE', [WHY.HIT2]: 'DOUBLE', [WHY.HIT3]: 'TRIPLE', [WHY.KOUT]: 'STRIKEOUT', [WHY.WALK]: 'WALK', [WHY.FLY]: 'OUT', [WHY.GROUND]: 'OUT' }[s.phase === PHASE.DEAD ? s.res.why : 0];
    const low = over ? 'FINAL' : said || (s.phase === PHASE.DEAD ? `${Math.round(s.pitch.mph)} MPH` : `${s.half ? 'BOTTOM' : 'TOP'} ${s.inning}`);
    const k = JSON.stringify([line, low, s.off, over || [s.balls, s.strikes, s.outs]]);
    if (k === shown) return;
    shown = k;
    const text = (t, x, y, size, color, align = 'left', wide = 400) => { g.font = `bold ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.textAlign = align; g.fillStyle = color; g.fillText(t, x, y, wide); };
    g.fillStyle = '#071426'; g.fillRect(0, 0, 512, 405); g.textBaseline = 'middle';
    line[0][3].forEach((_, i) => text(String(i + 1), 262 + i * 40, 24, 24, '#C9BC86', 'center')); text('R', 412, 24, 26, '#C9BC86', 'center'); text('H', 474, 24, 26, '#C9BC86', 'center');
    line.forEach(([name, runs, hits, by], i) => {
      const t = order[i], y = 78 + i * 76;
      g.fillStyle = '#14294A'; g.fillRect(8, y - 35, 496, 70); g.fillStyle = t ? teams[1].shirt : teams[0].trim; g.fillRect(8, y - 35, 10, 70);
      text(name, 26, y, 44, '#FFFFFF', 'left', 212); if (!over && s.off === t) { g.fillStyle = '#FFD15C'; g.beginPath(); g.arc(497, y - 27, 5, 0, TAU); g.fill(); }
      by.forEach((n, j) => text(j + 1 < s.inning || (j + 1 === s.inning && (s.half || !i)) || over ? String(n) : '', 262 + j * 40, y, 28, '#B9C6DA', 'center')); text(String(runs), 412, y, 54, '#FFD15C', 'center'); text(String(hits), 474, y, 34, '#FFFFFF', 'center');
    });
    if (!over) [['BALL', s.balls, 3], ['STRIKE', s.strikes, 2], ['OUT', s.outs, 2]].forEach(([t, n, m], i) => {
      const x = [30, 222, 400][i]; text(t, x, 232, 24, '#C9BC86');
      for (let j = 0; j < m; j++) { g.fillStyle = j < n ? '#FFD15C' : '#2A3D5E'; g.beginPath(); g.arc(x + 16 + j * 38, 266, 15, 0, TAU); g.fill(); }
    });
    g.fillStyle = '#14294A'; g.fillRect(8, 296, 496, 101); text(low, 256, 348, 74, '#FFFFFF', 'center', 470);
    uBoard.value.needsUpdate = true;
  }

  // ---------------------------------------------------------------- gear: colours per instance, the rest in the shader
  const gearMat = keep(look.litMaterial({
    uniforms: { uNum, uBoard }, side: THREE.DoubleSide,
    vertexPars: 'attribute float aKind; attribute vec4 aA, aB, aC; varying vec3 vO, vON; varying vec2 vU; flat varying vec4 vA; flat varying vec3 vB, vC; varying float vK;',
    vertexMain: 'vO = position; vON = normal; vU = uv; vA = aA; vB = aB.rgb; vC = aC.rgb; vK = aKind; if (aB.w > 0.5 && abs(aB.w - aC.w) > 0.5) transformed = vec3(0.0);',
    fragmentPars: 'uniform sampler2D uNum, uBoard; varying vec3 vO, vON; varying vec2 vU; flat varying vec4 vA; flat varying vec3 vB, vC; varying float vK;',
    fragmentMain: `
      albedo = vA.rgb;
      float shine = 0.0, glow = ${FLOOD};
      if (vK < 0.5) shine = 1.0;
      else if (vK < 1.5) albedo = vec3(0.05, 0.055, 0.065);
      else if (vK < 2.5) {   // shirt: buttons down the front, the number on the back and a small one in front, belt
        float front = step(vON.z, 0.0), h = mix(0.23, 0.1, front), w = h * 0.64, two = step(9.5, vA.w), x = front > 0.5 ? -vO.x - 0.085 : vO.x;
        float u = x / w, v = (vO.y - mix(0.12, 0.2, front)) / h, at = u * 0.94 + 0.5 * two + 0.5, cell = floor(at);
        float on = step(0.0, at) * step(cell, two) * step(0.0, v) * step(v, 1.0) * step(0.35, abs(vON.z)), d = two > 0.5 && cell < 0.5 ? floor(vA.w / 10.0) : mod(vA.w, 10.0);
        vec2 t = textureGrad(uNum, vec2((d + fract(at)) / 10.0, v), vec2(dFdx(u) * 0.094, dFdx(v)), vec2(dFdy(u) * 0.094, dFdy(v))).rg * on;
        albedo = mix(albedo, vC, front * step(abs(abs(vO.x) - 0.016), 0.0035) * step(0.0, vO.y));
        albedo = mix(mix(albedo, vC, smoothstep(0.35, 0.65, t.g)), vB, smoothstep(0.35, 0.65, t.r));
        if (vO.y < -0.03) albedo = front * step(abs(vO.x), 0.022) > 0.5 ? vec3(0.5) : vec3(0.02, 0.022, 0.03);
      } else if (vK < 3.5) albedo *= 0.8 + 0.35 * vnoise(vO.yz * 40.0) - 0.4 * smoothstep(0.004, 0.02, vO.x) * step(-0.4, vO.y);
      else if (vK < 4.5) albedo *= 1.0 - 0.35 * step(0.44, abs(fract(vO.y * 13.0) - 0.5));
      else if (vK < 5.5) albedo = vO.y < 0.2 ? vec3(0.03) + 0.03 * step(0.5, fract(vO.y * 60.0)) : mix(albedo, vB, step(abs(vO.y - 0.3), 0.02));
      else if (vK < 6.5) {   // seams: the curve of two figures of eight; a dark rim, so that the sky does not swallow it
        vec3 o = normalize(vO); float seam = abs(length(o - vec3(0.0, 0.0, 1.1)) - 0.95), back = abs(length(o + vec3(0.0, 0.0, 1.1)) - 0.95);
        albedo = mix(vec3(0.9, 0.89, 0.85), vec3(0.55, 0.03, 0.03), 1.0 - smoothstep(0.03, 0.09, min(seam, back)));
        albedo *= 1.0 - 0.75 * smoothstep(0.62, 0.86, 1.0 - abs(dot(n, normalize(uCamPos - vWorld))));
        glow = 0.9; emissive = albedo * 0.25;
      } else { albedo = vec3(0.004); emissive = texture2D(uBoard, vU).rgb * (0.8 + 0.3 * uNight); glow = 0.0; }
      if (!gl_FrontFacing) { n = -n; albedo *= vK > 2.5 ? 1.0 : 0.35; shine = 0.0; }
      emissive += albedo * glow * uNight + 0.3 * shine * pow(max(dot(n, normalize(normalize(uCamPos - vWorld) + uSunDir)), 0.0), 50.0) * uSunTint;`,
  }));
  const geo = gearGeometry(ctx.utils.mergeGeometries), MANY = { helmet: 5, shirt: N, glove: 9, catcher: 4, bat: 1, ball: 1, board: 1 }, G = {};
  for (const [k, n] of Object.entries(MANY)) {
    if (geo[k].attributes.aPart) { const p = geo[k].attributes.aPart, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) c[i * 4 + 3] = p.getX(i); geo[k].deleteAttribute('aPart'); geo[k].setAttribute('aC', new THREE.BufferAttribute(c, 4)); }
    for (const a of ['aA', 'aB', 'aC']) if (!geo[k].attributes[a]) geo[k].setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    root.add(G[k] = instanced(geo[k], gearMat, n, false));
  }
  const paint = (mesh, i, ...colors) => colors.forEach(([hex, w = 0], k) => { const at = mesh.geometry.attributes[['aA', 'aB', 'aC'][k]]; _c.set(hex); at.setXYZW(i, _c.r, _c.g, _c.b, w); at.needsUpdate = true; });
  paint(G.bat, 0, ['#C9A26A'], ['#1A1A1A']); paint(G.ball, 0, ['#FFFFFF']);
  for (let i = 0; i < 9; i++) paint(G.glove, i, [i === 1 ? '#5A3420' : ['#8A5427', '#6E3F1E', '#A06A35', '#3A2A20'][i % 4]]);
  if (place.board) { const b = place.board; G.board.setMatrixAt(0, _m.compose(_v.set(b.x + Math.sin(b.yaw) * 0.15, b.y, b.z - Math.cos(b.yaw) * 0.15), _q.setFromAxisAngle(UP, Math.PI - b.yaw), _s.set(b.w, b.h, 1))); }

  // ---------------------------------------------------------------- the men
  const hands = [new THREE.Matrix4(), new THREE.Matrix4()], batAt = new THREE.Matrix4(), batDir = new THREE.Vector3(0, 1, 0);
  let holder = -1, off = -1, pitchN = -1;
  for (let i = 0; i < N; i++) {
    const c = ctx.characters.make({}), a = { i, c, h: 0, hip: 0, still: 1, slide: 0, load: 0, low: -10, seen: false, act: -1, num: -1, at: {}, w: {}, t: {}, also: '', dir: new THREE.Vector3(0, 1, 0), ball: new THREE.Vector3(0, 1, -0.5), aim: new THREE.Vector3(-0.1, 0.7, -0.5) }, size = 0.98 + ((i * 7) % 5) * 0.016;
    for (const n of NAMES) a.w[n] = 0, a.t[n] = 0;
    c.over = () => pose(a);
    c.after = (J) => {
      G.shirt.setMatrixAt(i, J[1]);
      if (i < 9) G.glove.setMatrixAt(i, i === 1 ? _m.copy(J[4]).multiply(MITT) : J[4]); else G.helmet.setMatrixAt(i - 8, J[2]);
      if (i === 1) { G.helmet.setMatrixAt(0, _m.copy(J[2]).multiply(BACKWARD)); G.catcher.setMatrixAt(0, J[2]); G.catcher.setMatrixAt(1, J[1]); G.catcher.setMatrixAt(2, J[8]); G.catcher.setMatrixAt(3, J[11]); }
      if (i === holder) { hands[0].copy(J[4]); hands[1].copy(J[6]); }
      if (i === 9) {   // along the line through both hands
        batDir.copy(a.dir).transformDirection(J[1]);
        _v.set(0, -0.305, -0.01).applyMatrix4(J[4]); _w.set(0, -0.305, -0.01).applyMatrix4(J[6]); _v.lerp(_w, 0.5).addScaledVector(batDir, -0.04);
        batAt.compose(_v, _q.setFromUnitVectors(UP, batDir), _s.setScalar(1));
      }
    };
    c.object.scale.setScalar(size); a.size = size;
    root.add(c.object); people.push(a);
  }
  const BACKWARD = new THREE.Matrix4().makeRotationY(Math.PI), MITT = new THREE.Matrix4().makeTranslation(0, 0.1, 0).scale(_s.set(1.35, 1.28, 1.3));
  function dress(s) {   // who bats, who is in the field: with every half inning. Numbers of batters and runners: with every pitch
    if (off !== s.off) {
      off = s.off;
      for (const a of people) {
        const i = a.i, t = teams[i < 9 ? 1 - off : off], k = i < 9 ? i : i + 5 * s.inning;
        a.c.setLook({ top: 'polo', topColor: t.shirt, bottom: 'joggers', bottomColor: t.trousers, shoes: 'black sneakers', hairStyle: i < 9 && i !== 1 ? HAIR[(k * 3 + off) % 5] : 'buzz', hat: i < 9 && i !== 1 ? 'GT cap' : 'none', hairColor: ['#1F1813', '#3B2519', '#6B4229'][k % 3], skin: SKINS[(k * 2 + off) % 5] });
        for (const [slot, hex] of [[3, t.trim], [7, t.cap], [8, t.cap]]) { _c.set(hex); a.c.paint.set([_c.r, _c.g, _c.b], slot * 4); }   // edges; a plain cap
        if (i > 8 || i === 1) paint(G.helmet, i === 1 ? 0 : i - 8, [t.cap], [t.trim]);
        if (i === 1) for (let j = 0; j < 4; j++) paint(G.catcher, j, [t.cap], ['#000000', [1, 2, 3, 3][j]]);
        a.num = -1;
      }
      pitchN = -1;
    }
    for (const a of people) {
      const n = numberOf(s, a.i);
      if (a.num === n) continue;
      a.num = n; const t = teams[a.i < 9 ? 1 - off : off]; paint(G.shirt, a.i, [t.shirt, n], [t.number], [t.trim]);
    }
  }
  const NOW = { on: false, x: 0, y: 0, h: 0, v: 0, act: 0, t: 0 }, BALL = { i: -1, x: 0, y: 0, z: 0 };
  const free = { on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), ax: new THREE.Vector3(), y: 0 };   // the bat he has thrown away
  function walk(a, v, face, dt) {
    if (!a.seen) { a.h = face; a.seen = true; a.c.phase = a.i * 0.13; }
    a.h = wrap(a.h + wrap(face - a.h) * (1 - Math.exp(-(a.i > 8 ? 8 : 13) * dt)));   // runners round the bases
    a.still = 1 - ease(0.5, 1.8, v);
    a.c.update(dt, v / a.size); a.c.landT = Math.max(a.c.landT, 0.35);
  }
  function drawMen(s, view, dt) {
    const p = s.pitch, ph = s.phase, fresh = pitchN !== p.n || ph === PHASE.BREAK;
    if (fresh && pitchN !== p.n) { pitchN = p.n; if (ph !== PHASE.PLAY) for (const a of people) a.seen = false; }
    ballAt(s, BALL); holder = BALL.i;
    for (const k of ['helmet', 'shirt', 'glove', 'catcher']) for (let i = 0; i < MANY[k]; i++) G[k].setMatrixAt(i, NONE);
    for (const a of people) {
      const o = manAt(s, a.i, NOW), vis = o.on && !(a.i === 1 && view.cam === 'bat');
      a.c.object.visible = vis;
      if (!vis) { a.seen = false; continue; }
      const now = o.v > 0.3 && o.act !== ACT.CATCH && o.act !== ACT.DIVE && o.act !== ACT.THROW && o.act !== ACT.CHEER ? '' : DOING[o.act] || '', cut = !a.seen;
      walk(a, o.act === ACT.DIVE ? 0 : o.v, o.act === ACT.LEAD ? Math.atan2(MOUND[1] - o.y, MOUND[0] - o.x) : o.h, dt);
      if (now) a.t[now] = o.t;
      const ch = Math.cos(a.h), sh = Math.sin(a.h), near = (x, y, z, out, far) => { const dx = x - o.x, dy = y - o.y, f = dx * ch + dy * sh, r = dy * ch - dx * sh, d = Math.hypot(f, r) || 1e-6, k = Math.min(1, far / d); return out.set(clamp(r * k, -0.5, 0.4), clamp(z, 0.1, 2.2), -Math.max(0.2, f * k)); };
      if (now === 'catch') { const d = holder === a.i ? 0 : Math.hypot(BALL.x - o.x, BALL.y - o.y), z = holder === a.i ? (a.ball.y < 0.6 && o.t < 0.8 ? a.ball.y : 1.1) : d > 4 && BALL.z > 3 ? 2.1 : BALL.z - ground(o.x, o.y); near(BALL.x, BALL.y, z, _v, 0.5); a.ball.lerp(_v, cut ? 1 : 1 - Math.exp(-18 * dt)); }
      if (now === 'crouch') { const on = ph === PHASE.PITCH || ph === PHASE.DEAD; _v.set(clamp(on ? -p.u : 0, -0.55, 0.45) * 1 - 0.05, clamp(on ? p.v : 0.62, 0.15, 1.35), -0.55); a.aim.lerp(_v, 1 - Math.exp(-(on ? 9 : 4) * dt)); }
      if (now === 'stance') a.load = ph === PHASE.PITCH ? ease(0.05, 0.55, s.tick / p.T) : ph === PHASE.WIND ? 0 : a.load * Math.exp(-4 * dt);
      if (now === 'swing') a.low = clamp(-Math.asin(clamp((1.02 - s.swing.v) / 0.62, -0.3, 0.85)) / R, -52, 16);
      a.slide = now === 'wind' ? key(o.t, 0.3, 0, 0.46, 0.1, 0.64, 0.42, 0.78, 0.66, 0.9, 0.9, 1.2, 1.1) : cut ? 0 : a.slide * Math.exp(-5 * dt);   // the long step to the plate
      blend(a, now, cut ? 1 : dt);
      const x = o.x + ch * a.slide, y = o.y + sh * a.slide;
      a.at.x = x; a.at.y = y;
      toWorld(x, y, ground(x, y), a.c.object.position); a.c.object.rotation.y = -(place.yaw + a.h);
    }
    // the bat: in his hands, or where he let it fall
    const b = people[9], held = b.c.object.visible && (b.w.stance > 0.02 || b.w.swing > 0.35);
    if (held) free.on = false; else if (!free.on && b.c.object.visible) {
      free.on = true; batAt.decompose(free.p, free.q, _s); free.v.set(RX * -1.6, 0.6, RZ * -1.6); free.ax.set(FX, 0.4, FZ).normalize(); free.y = place.y + ground(...plateXY(-1.6, 0.2)) + 0.04;
    }
    if (!b.c.object.visible) free.on = false;
    if (free.on && free.p.y > free.y) {
      free.v.y -= 9.8 * dt; free.p.addScaledVector(free.v, dt); free.q.premultiply(_q.setFromAxisAngle(free.ax, dt * 4));
      if (free.p.y <= free.y) { free.p.y = free.y; free.q.setFromUnitVectors(UP, _w.set(0, 1, 0).applyQuaternion(free.q).setY(0.01).normalize()); }
    }
  }

  // ---------------------------------------------------------------- the ball and its trail, a ribbon that fades
  const B = { pos: new THREE.Vector3(), from: new THREE.Vector3(), q: new THREE.Quaternion(), how: '', join: 9, trail: Array.from({ length: TRAIL }, () => new THREE.Vector3()), n: 0 };
  const tape = keep(new THREE.BufferGeometry()), tp = new THREE.BufferAttribute(new Float32Array(TRAIL * 6), 3), ta = new THREE.BufferAttribute(new Float32Array(TRAIL * 2), 1), idx = [];
  for (let i = 0; i < TRAIL - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  tape.setAttribute('position', tp.setUsage(THREE.DynamicDrawUsage)); tape.setAttribute('aFade', ta.setUsage(THREE.DynamicDrawUsage)); tape.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(TRAIL * 6).fill(1), 3)); tape.setIndex(idx);
  const trail = new THREE.Mesh(tape, keep(look.unlitMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexPars: 'attribute float aFade; varying float vF;', vertexMain: 'vF = aFade;', fragmentPars: 'varying float vF;', fragmentMain: 'albedo = vec3(1.0, 0.8, 0.32); alpha = vF;' })));
  trail.frustumCulled = false; trail.renderOrder = 5; root.add(trail);
  function drawBall(s, view, dt) {
    const i = BALL.i, how = i < 0 ? (s.phase === PHASE.PITCH ? 'p' : playTime(s) >= 0 ? (playOf(s).throw && playTime(s) >= playOf(s).throw.from ? 't' : 'h') : 'x') : `i${i}`, size = (camera.aspect < 1 ? 9 : 7) + (BALL.z > 5 ? 2 : 0);
    if (how !== B.how) { B.join = B.how ? 0 : 9; B.from.copy(B.pos); if (i < 0) B.n = 0; B.how = how; }
    B.join += dt;
    if (i >= 0) {   // in the glove, or in the bare hand of the one who throws
      const a = people[i], k = Math.max(i === 0 ? ease(0.42, 0.56, a.t.wind) * a.w.wind : 0, a.w.throw);
      _v.set(0.03, -0.36, -0.03).applyMatrix4(hands[0]); _w.set(0, -0.35, -0.05).applyMatrix4(hands[1]); _v.lerp(_w, clamp(k, 0, 1));
      const t = ease(0, 0.08, B.join); if (t < 1) _v.lerpVectors(B.from, _v, t);
    } else {
      toWorld(BALL.x, BALL.y, Math.max(BALL.z, ground(BALL.x, BALL.y) + 0.037), _v);
      const t = ease(0, how === 'h' ? 0.02 : 0.12, B.join); if (t < 1) _v.lerpVectors(B.from, _v, t);
      B.q.premultiply(_q.setFromAxisAngle(_s.set(RX, 0, RZ), dt * (BALL.z < 0.06 ? 20 : 34)));
    }
    B.pos.copy(_v);
    // never smaller than `size` pixels: seen from far it is drawn larger
    const px = (innerHeight || 720) / (2 * Math.tan((camera.fov * R) / 2)), big = (p) => clamp((size * camera.position.distanceTo(p)) / (px * 0.074), 1.2, 14), k = i >= 0 ? 1.05 : big(_v);
    const hide = i >= 0 && (i === 1 && view.cam === 'bat') || (i >= 0 && !people[i].c.object.visible);
    G.ball.setMatrixAt(0, hide ? NONE : _m.compose(_v, B.q, _s.setScalar(k))); G.ball.instanceMatrix.needsUpdate = true;
    // the trail
    if (i >= 0 || calm() || BALL.z < 0.08) B.n = Math.max(0, B.n - 1);
    else { for (let j = TRAIL - 1; j > 0; j--) B.trail[j].copy(B.trail[j - 1]); B.trail[0].copy(_v); if (B.n < TRAIL) B.n++; }
    for (let j = 0; j < TRAIL; j++) {
      const e = Math.min(j, Math.max(0, B.n - 1)), q = B.trail[e], r = B.trail[e < B.n - 1 ? e + 1 : Math.max(0, e - 1)], half = 0.03 * big(q) * (1 - e / TRAIL);
      _w.subVectors(q, r); _s.subVectors(camera.position, q).cross(_w); const l = _s.length(); _s.multiplyScalar(l > 1e-6 ? half / l : 0);
      tp.setXYZ(j * 2, q.x + _s.x, q.y + _s.y, q.z + _s.z); tp.setXYZ(j * 2 + 1, q.x - _s.x, q.y - _s.y, q.z - _s.z);
      const f = B.n > 2 ? 0.7 * (1 - j / (B.n - 1)) : 0; ta.setX(j * 2, Math.max(0, f)); ta.setX(j * 2 + 1, Math.max(0, f));
    }
    tp.needsUpdate = ta.needsUpdate = true; trail.visible = B.n > 2;
    G.bat.setMatrixAt(0, free.on ? _m.compose(free.p, free.q, _s.setScalar(1)) : people[9].c.object.visible ? batAt : NONE);
    for (const n of Object.keys(MANY)) G[n].instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- marks on the grass: the ball's shadow, and where a high ball comes down
  const { HEX, mark, clear, flush } = groundMarks(ctx, instanced, keep, field, 6), DARK = look.linV('#0C120A'), LAND = { on: false, x: 0, y: 0, left: 0 };
  const far = (x, y, up) => clamp(camera.position.distanceTo(toWorld(x, y, up, _v)) / 22, 1, 3.5);   // larger the farther off it lies
  function drawMarks(s) {
    clear();
    if (BALL.i < 0 && s.phase !== PHASE.PITCH) { const up = ground(BALL.x, BALL.y), w = (0.2 + 0.02 * Math.min(20, BALL.z)) * far(BALL.x, BALL.y, up); mark(RING, BALL.x, BALL.y, w, w, 0, DARK, 0.5, 3, up); }
    if (landing(s, LAND).on) {
      const up = ground(LAND.x, LAND.y), k = far(LAND.x, LAND.y, up), thick = 0.5 + 0.5 * k, w = k * (1.3 + 1.2 * clamp(LAND.left, 0, 3));
      mark(RING, LAND.x, LAND.y, 1.1 * k, 1.1 * k, 0, HEX.white, 0.9, thick, up); mark(RING, LAND.x, LAND.y, w, w, 0, HEX.white, 0.75, thick, up);
    }
    flush();
  }

  // ---------------------------------------------------------------- crowd: seven of ten seats are taken; people on the first-base side like the visitors now and then
  const uCrowd = { value: new THREE.Vector4(0, 0, 0, 0) }, spots = [], [home, away] = teams;
  let seat = 0;
  for (const [x0, y, z0, x1, z1, dx, dz] of place.rows || []) {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / CARD);
    for (let i = 0; i < n; i++, seat++) if ((seat * 7) % 10 < 7) { const t = (i + 0.5) / n; spots.push(mix(x0, x1, t), y, mix(z0, z1, t), Math.atan2(dx, dz)); }
  }
  const crowd = ctx.quality.people === false ? null : crowdCards(ctx, keep, {
    spots, most: ctx.quality.detail < 0.7 ? spots.length / 8 : 1e4, uCrowd, colors: [home.cap, home.trim, '#E9E7DF', away.shirt, away.trim, '#E9E7DF'],
    away: (x, z) => x > 217 && z > -286 && (Math.round(x * 3.1) + Math.round(z * 7.7)) % 8 === 0,
  });
  if (crowd) { crowd.name = 'baseball crowd'; root.add(crowd); }

  // ---------------------------------------------------------------- cameras
  const fov0 = camera.fov, cam = { pos: new THREE.Vector3(), look: new THREE.Vector3() }, eye = { mode: '', x: 0, y: 0, h: 5, lx: 10, ly: 10, lh: 1, t: 0 };
  const mid = (d) => d * S2;   // d metres from home toward the mound
  function moveCamera(s, mode, dt) {
    if (mode === 'ball' && playTime(s) >= 0) mode = scene(s);
    const tall = camera.aspect < 1, cut = mode !== eye.mode && (mode !== 'ball' || eye.mode !== 'bat') && (mode !== 'base' || eye.mode !== 'home');
    eye.mode = mode; eye.t += calm() ? 0 : dt;
    let x, y, h, lx, ly, lh, fov, kp = 1e3, kl = 1e3;
    if (mode === 'bat' || mode === 'pitch') {
      // The lens follows from how large the strike zone (0.59 m) must be to aim at: `px` pixels, its middle at `at` of the height, whatever the screen.
      // Behind the mound a little to first base, so that the pitcher stands beside the zone.
      const H = innerHeight || 720, low = H < 520, bat = mode === 'bat', d = bat ? -5.5 : 40, side = bat ? 0 : mid(tall ? 1.1 : 2.1);
      const px = bat ? (tall ? 0.118 * H : Math.max(80, 0.152 * H)) : tall ? 0.1 * H : Math.max(80, 0.127 * H), at = bat ? (low || tall ? 0.7 : 0.75) : tall ? 0.4 : low ? 0.45 : 0.42, all = (0.59 * H) / px;
      x = mid(d) - side; y = mid(d) + side; h = bat ? (low ? 1.9 : 2.5) : 3.1; lx = ly = mid(0.22); lh = 0.775 + (at - 0.5) * all; fov = (2 * Math.atan(all / 2 / Math.hypot(d - 0.22, h - 0.775))) / R;
    } else if (mode === 'ball') {
      const i = BALL.i, bx = i >= 0 ? people[i].at.x : BALL.x, by = i >= 0 ? people[i].at.y : BALL.y, bz = i >= 0 ? 1.2 : BALL.z, r = Math.hypot(bx, by), a = r < 3 ? Math.PI / 4 : clamp(Math.atan2(by, bx), -4 * R, 94 * R), foul = playTime(s) >= 0 && playOf(s).why === WHY.FOUL;
      // a high ball: farther back, higher, and looking between the ball and the grass, so that those who run for it are in the picture
      const back = clamp(r - (tall ? 24 : 17) - bz * 0.5, -8 - bz * 0.25, foul ? 4 : 84);
      x = Math.cos(a) * back; y = Math.sin(a) * back; h = clamp(4.2 + Math.max(0, back) * 0.07 + bz * 0.5, 3, 17); lx = bx; ly = by; lh = bz * (bz > 3 ? mix(1, 0.5, ease(3, 9, bz)) : 1); fov = (tall ? 66 : 50) + Math.min(8, bz * 0.5); kp = 2.2; kl = 9;
    } else if (mode === 'home') {   // from behind the plate up the third-base line: they run toward you
      x = -8; y = 3.5; h = 2.6; lx = 9; ly = -0.5; lh = 1; fov = tall ? 62 : 45;
    } else if (mode === 'base') {   // the batter on his base, seen from the infield
      const [bx, by] = BASES[playOf(s).why - WHY.GROUND], r = Math.hypot(bx, by), c = bx / r, n = by / r, back = r - (tall ? 12 : 14), side = c > n ? -3 : 3;
      x = c * back + n * side; y = n * back - c * side; h = 3; lx = bx; ly = by; lh = 1; fov = tall ? 58 : 42; kp = kl = 3;
    } else if (mode === 'trot') {   // beside him on his way round, the stands behind him
      const m = people[9].at, a = Math.atan2(m.y, m.x) - 0.12, r = Math.hypot(m.x, m.y) + (tall ? 8 : 6.5);
      x = Math.cos(a) * r; y = Math.sin(a) * r; h = 2.2; lx = m.x; ly = m.y; lh = 1.3; fov = tall ? 60 : 45;
    } else {
      const over = s.phase === PHASE.END, w = (over ? 1.1 : 3.9) + eye.t * 0.05;   // around the infield
      if (over) { x = MOUND[0] + Math.cos(w) * 17; y = MOUND[1] + Math.sin(w) * 17; h = 4.2; lx = MOUND[0]; ly = MOUND[1]; lh = 1.2; } else { x = mid(-8) + Math.sin(eye.t * 0.12) * 2; y = mid(-8) - Math.sin(eye.t * 0.12) * 2; h = 7; lx = ly = mid(34); lh = 2.5; }
      fov = tall ? 72 : 52; kp = kl = 4;
    }
    if (calm() && playTime(s) >= 0 && mode !== 'bat' && mode !== 'pitch') { x = y = mid(-8); h = 8; }   // looks round from one place
    const a = cut ? 1 : 1 - Math.exp(-kp * dt), b = cut ? 1 : 1 - Math.exp(-kl * dt);
    eye.x += (x - eye.x) * a; eye.y += (y - eye.y) * a; eye.h += (h - eye.h) * a; eye.lx += (lx - eye.lx) * b; eye.ly += (ly - eye.ly) * b; eye.lh += (lh - eye.lh) * b;
    const f = cut || kp > 99 ? fov : mix(camera.fov, fov, 1 - Math.exp(-5 * dt));
    if (Math.abs(camera.fov - f) > 0.02) { camera.fov = f; camera.updateProjectionMatrix(); }
    toWorld(eye.x, eye.y, eye.h, cam.pos); toWorld(eye.lx, eye.ly, eye.lh, cam.look);
    camera.position.copy(cam.pos); camera.lookAt(cam.look); camera.updateMatrixWorld();   // main.js does it again; `screen` needs it now
    ctx.camOverride = cam;
  }

  // ---------------------------------------------------------------- sound
  const sound = crowdSound(audio), { S, soundOn, noise, tone } = sound, was = { phase: -1, count: -1, n: -1, swing: 0, T: -1, cheer: -1, i: -1, claps: 0 }, up = [0, 0];
  const thump = (k = 1) => { tone('sine', 120, 0.09, 0.22 * k, { f1: 70, attack: 0.002 }); noise(0.035, 0.2 * k, 'bandpass', 1100, { q: 0.8, attack: 0.001 }); };
  const crack = (mph) => { const k = clamp(mph / 100, 0.35, 1.05); noise(0.012, 0.5 * k, 'bandpass', 2500, { q: 0.6, attack: 0.0006 }); tone('triangle', 700 + 380 * k, 0.07, 0.3 * k, { f1: 420, attack: 0.0008 }); tone('sine', 190, 0.05, 0.16 * k, { f1: 110, attack: 0.001 }); };
  const react = (team, k) => { up[team] = Math.max(up[team], k); if (!S.bus) return; if (team === 0) sound.cheer(k); else { sound.cheer(k * 0.3); sound.groan(k * 0.8); } };   // they are nearly all for Tech
  function events(s, dt) {
    soundOn();
    const on = S.bus && was.phase >= 0 && audio.ac.state === 'running', T0 = was.T, t = playTime(s), P = t >= 0 ? playOf(s) : null, o = s.off, past = (x) => x != null && T0 < x && t >= x;
    if (was.phase >= 0) {
      if (on) {
        if (s.swing.hit === 2 && was.swing !== 2 && was.n === s.pitch.n) noise(0.16, 0.14, 'bandpass', 700, { f1: 1500, q: 1.1, attack: 0.04 });
        if (s.phase === PHASE.PLAY && was.phase !== PHASE.PLAY) crack(s.hit.mph);
        if (BALL.i >= 0 && was.i < 0 && BALL.i !== 0) thump(BALL.i === 1 ? 1 : 0.7);
        if (s.phase === PHASE.WIND && was.phase === PHASE.PICK && s.strikes === 2 && o === 1) was.claps = 3;
        if (was.claps > 0 && (was.beat = (was.beat || 0) - dt) < 0) { was.beat = 0.3; was.claps--; for (let i = 0; i < 4; i++) noise(0.03, 0.05, 'bandpass', 1400 + Math.random() * 900, { q: 1.4, attack: 0.001, at: Math.random() * 0.025 }); }
      }
      if (P && s.phase === PHASE.PLAY) {
        if (T0 < 0.05 && t >= 0.05 && P.why !== WHY.FOUL && s.hit.up > 15) up[o] = Math.max(up[o], 0.35);
        if (P.why === WHY.HOMER && past(Math.max(0.6, P.F.over / HZ - 0.4))) react(o, 1); else if (P.why > WHY.GROUND && P.why < WHY.HOMER && past(Math.min(1, (P.F.land?.t ?? 60) / HZ + 0.1))) react(o, 0.4 + 0.15 * (P.why - WHY.HIT1));
        if (P.got && (P.why === WHY.FLY || P.why === WHY.GROUND) && past(P.why === WHY.FLY ? P.got.t / HZ : P.throw?.t)) react(1 - o, P.dove ? 0.9 : 0.5);
      }
      if (s.count !== was.count) {
        const { why, runs } = s.res;
        if (on && (why === WHY.STRIKE || why === WHY.MISS || why === WHY.KOUT)) { tone('square', 620, 0.07, 0.035); tone('square', 780, 0.1, 0.035, { at: 0.11 }); } else if (on && why === WHY.BALL) tone('square', 330, 0.1, 0.03);
        if (why === WHY.KOUT) react(1 - o, 0.8); else if (why === WHY.WALK) react(o, 0.35); else if (runs && why !== WHY.HOMER) react(o, 0.7); if (why >= WHY.HIT1 && o === 0) was.claps = 8;
      }
      if (s.phase === PHASE.END && was.phase !== PHASE.END && s.score[0] !== s.score[1]) react(s.score[0] > s.score[1] ? 0 : 1, 1);
      if (s.cheer !== was.cheer) { if (on) sound.cheer(0.3); up[view0] = Math.max(up[view0], 0.4); }
    }
    Object.assign(was, { phase: s.phase, count: s.count, n: s.pitch.n, swing: s.swing.hit, T: t, cheer: s.cheer, i: BALL.i });
    const hot = (s.phase === PHASE.PLAY ? 0.9 : s.phase === PHASE.WIND || s.phase === PHASE.PITCH ? 0.5 : 0.4) + (s.strikes === 2 ? 0.1 : 0) + (s.on[1] || s.on[2] ? 0.12 : 0);
    S.level += (hot - S.level) * Math.min(1, dt * (hot > S.level ? 4 : 1.2));
    if (S.hum) S.hum.gain.value = ctx.state === 'play' ? 0.08 * S.level : 0.025;
    up[0] = Math.max(0, up[0] - dt * 0.3); up[1] = Math.max(0, up[1] - dt * 0.3);
    const k = calm() ? 0 : 1, c = uCrowd.value; c.x += (Math.min(1, up[0] * 1.6) * k - c.x) * Math.min(1, dt * 5); c.y += (Math.min(1, up[1] * 1.6) * k - c.y) * Math.min(1, dt * 5); c.z += dt * k;
  }
  let view0 = 0;

  // ---------------------------------------------------------------- a frame
  const pixel = (p, out) => {   // p: world
    p.applyMatrix4(camera.matrixWorldInverse);
    const front = p.z < -0.3; p.applyMatrix4(camera.projectionMatrix);
    out.x = (p.x * 0.5 + 0.5) * innerWidth; out.y = (0.5 - p.y * 0.5) * innerHeight; out.on = front && Math.abs(p.x) < 1 && Math.abs(p.y) < 1;
    return out;
  };
  const api = {
    draw(s, view, dt) {
      dt = Math.min(dt, 0.1); view0 = view.team === 1 ? 1 : 0;
      dress(s); drawMen(s, view, dt); events(s, dt); moveCamera(s, view.cam, dt);
      ctx.characters.sync();   // now, so that the gear and the ball get this frame's joints
      drawBall(s, view, dt); drawMarks(s); paintBoard(s);
    },
    screen(u, v, out) { const [x, y] = plateXY(u); return pixel(toWorld(x, y, v, _v), out); },
    plate(px, py, out) {
      _v.set((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5).unproject(camera).sub(camera.position);
      toWorld(...plateXY(0), 0, _w).sub(camera.position);
      const nx = (FX + RX) * S2, nz = (FZ + RZ) * S2, d = _v.x * nx + _v.z * nz, t = (_w.x * nx + _w.z * nz) / (Math.abs(d) > 1e-6 ? d : 1e-6);   // the plane looks to the mound
      out.u = (_v.x * t - _w.x) * (RX - FX) * S2 + (_v.z * t - _w.z) * (RZ - FZ) * S2; out.v = _v.y * t - _w.y;
      return out;
    },
    at(i, out, h = 2.3) { const o = people[i].c.object.position; return pixel(_v.set(o.x, o.y + h, o.z), out); },
    dispose() {
      for (const a of people) a.c.dispose();
      root.removeFromParent();
      for (const t of trash) t.dispose();
      sound.stop();
      if (ctx.camOverride === cam) ctx.camOverride = null;
      if (ctx.characters.flood) ctx.characters.flood.value = 0;
      camera.fov = fov0; camera.updateProjectionMatrix();
    },
  };
  root.visible = false;
  ctx.scene.add(root);
  try { await ctx.renderer.compileAsync(root, camera, ctx.scene); } catch (e) { api.dispose(); throw e; }
  root.visible = true;
  if (ctx.characters.flood) ctx.characters.flood.value = FLOOD;
  return api;
}
