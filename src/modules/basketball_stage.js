// Basketball: everything you see and hear of a match. basketball_sim.js plays it, basketball_game.js starts both and draws the HUD,
// the room (interiors/mccamish.js, arena.js) has the court, the hoops and the boards.
//
//   const stage = await createStage(ctx, place, teams)   place { key, x, z, y, yaw, rows, away, net }, teams [home, visitors] (basketball_teams.js)
//   stage.draw(s, { mine, team }, dt)                    once a frame after the steps of the simulation
//   stage.at(i, out, up = 2.3) -> { x, y, on }           CSS pixels of the point `up` metres over the floor at athlete i
//   stage.dispose()
//
// The players are students of ctx.characters: a vest with its number on the spine joint is the only gear (one instanced mesh). Poses, marks,
// crowd cards and the sound of the hall come from match_parts.js, as in football. Court frame: x along, y to its right = room x, z.
import { ACT, BALL, COURT, dir, dribbles, HZ, lift, N, OUT, PHASE, RIM, teamOf, WHY } from './basketball_sim.js';
import { BALL_COLOR, ballGeometry, ballMaterial, ballSounds } from './ball_parts.js';
import { arm, ARROW, body, CARD, clamp, crowdCards, crowdSound, digitTexture, ease, HED, groundMarks, instancer, key, leg, legs, mix, PEL, poser, R, RING, SPI, T, TL, TR, wrap } from './match_parts.js';

const NUMBERS = [[3, 11, 24], [5, 10, 32]], SKINS = ['#7D4F31', '#A9714A', '#55331F', '#CC9466', '#E6B591'], HAIR = ['buzz', 'short', 'afro'], SIZE = [1, 1.06, 1.12];

// ---------------------------------------------------------------- poses: a.z the ball's height over the floor, a.still 1 standing
const POSE = {
  guard(a) {   // defence: low, arms wide
    const w = Math.sin(a.c.t * 5 + a.i) * 6;
    if (a.still < 0.5) { arm(false, 34, 46, 46); arm(true, 34, 46, 46); T[SPI] -= 8 * R; return a.c.pelvisY - 0.05; }
    body(-16, -16, 0, 20); arm(false, 48 + w, 52, 34); arm(true, 48 - w, 52, 34);
    const y = legs(44, -62, 40, -60); T[TL + 2] = -14 * R; T[TR + 2] = 14 * R; return y;
  },
  dribble(a) {   // the right hand goes with the ball
    const k = clamp((a.z - 0.35) / 0.55, 0, 1);
    T[SPI] -= 9 * R; T[HED] = 8 * R; arm(false, mix(22, 16, k), 8, mix(34, 76, k)); if (a.still > 0.5) { arm(true, 30, 24, 60); body(-10, -12, 8, 14); const y = legs(34, -46, 14, -40); return y; }
    return null;
  },
  hold() { arm(false, 34, -14, 86); arm(true, 34, -14, 86); return null; },   // both hands on the ball at the chest
  shoot(a, t) {   // down, up over the forehead, and there it waits
    const u = key(t, 0, 0, 0.14, 0, 0.42, 1), k = key(t, 0, 0, 0.12, 1, 0.34, 0);
    body(-6 * k, -10 * k, 0, 10 + 8 * u); arm(false, mix(40, 128, u), mix(-10, 4, u), mix(92, 88, u)); arm(true, mix(44, 122, u), mix(-14, -8, u), mix(86, 74, u));
    return legs(34 * k, -62 * k, 26 * k, -56 * k);
  },
  follow(a, t) {   // the arm stays up, the wrist has dropped
    const d = ease(0.22, 0.42, t); body(0, 2, 0, 14);
    arm(false, mix(160, 60, d), 2, mix(6, 40, d)); arm(true, mix(138, 40, d), 6, mix(24, 40, d)); return legs(2, -8, -4, -14);
  },
  pass(a, t) { const u = key(t, 0, 0.4, 0.07, 1); T[SPI] -= 10 * R; arm(false, mix(50, 84, u), -4, mix(80, 6, u)); arm(true, mix(50, 84, u), -4, mix(80, 6, u)); return a.still > 0.5 ? legs(30, -24, -18, -18) : null; },
  catch() { arm(false, 72, -8, 34); arm(true, 72, -8, 34); return null; },
  jump(a, t) { const u = ease(0, 0.16, t), d = ease(0.55, 0.76, t), h = mix(174, 40, d) * u; body(0, 4, 0, 16); arm(false, h, 6, 8); arm(true, h - 6, 10, 10); return legs(mix(30, 10, u), mix(-60, -34, u), mix(26, -6, u), mix(-56, -40, u)); },
  steal(a, t) { const u = key(t, 0, 0, 0.08, 1, 0.22, 0); body(-12, -26 * u - 8, 22 * u, 18); arm(false, 60 * u + 14, 2, 20); arm(true, 10, 44, 40); return legs(46 * u, -50 * u - 6, -20 * u, -30 * u - 6); },
  stun(a, t) { const w = Math.sin(t * 14) * 12; body(4, 10, w, -6); arm(false, 30 + w, 50, 30); arm(true, 30 - w, 50, 30); return null; },
  layup(a, t) {   // the knee goes up with the ball
    const u = key(t, 0, 0, 0.3, 1, 0.5, 1, 0.68, 0); body(-4, 4 * u, 0, 22 * u); arm(false, mix(50, 168, u), 2, mix(80, 12, u)); arm(true, mix(46, 70, u), 10, 60);
    leg(true, -10 * R, -14 * R); leg(false, mix(20, 84, u) * R, mix(-40, -88, u) * R); return 0.9;
  },
  dunk(a, t) {
    const u = key(t, 0, 0, 0.26, 1), h = ease(0.34, 0.44, t), d = ease(0.6, 0.78, t); body(mix(0, -8, h), mix(8 * u, -22, h), 0, 18); for (const l of [false, true]) arm(l, mix(mix(50, 176, u), mix(112, 30, d), h), 6, mix(mix(70, 26, u), 20, h));
    return legs(mix(0, 46, u), mix(0, -86, u), mix(0, 28, u), mix(0, -80, u));
  },
  cheer(a, t) {
    const hop = Math.abs(Math.sin(t * 6 + a.i)); T[HED] = 12 * R;
    if (a.i % 3) { arm(false, 150 + 16 * hop, 10, 50 - 40 * hop); if (a.i % 3 === 2) arm(true, 150 + 16 * hop, 10, 50 - 40 * hop); } else { arm(false, 70, -22, 60 + 20 * hop); arm(true, 70, -22, 60 + 20 * hop); }
    return null;
  },
  sad() { body(-4, -16, 0, -34); arm(false, 20, 26, 84, -50); arm(true, 20, 26, 84, -50); return null; },   // hands on the hips
  // the referee
  two() { arm(false, 168, 6, 8); T[HED] = 4 * R; return null; }, three() { arm(false, 170, 10, 4); arm(true, 170, 10, 4); return null; }, blow() { arm(false, 160, 4, 6); arm(true, 58, -22, 118); return null; },
};
const { NAMES, pose, blend } = poser(POSE, { catch: 14, jump: 18, steal: 22, dunk: 16, follow: 30, pass: 26 }, { follow: 7, jump: 8, cheer: 5, shoot: 20 });
const DOING = { [ACT.SHOOT]: 'shoot', [ACT.RELEASE]: 'follow', [ACT.LAYUP]: 'layup', [ACT.DUNK]: 'dunk', [ACT.JUMP]: 'jump', [ACT.STEAL]: 'steal', [ACT.STUN]: 'stun', [ACT.PASS]: 'pass', [ACT.CHEER]: 'cheer', [ACT.SAD]: 'sad' };

// A vest over the torso of player.js: the same shape, 7 mm wider, and at the waist over the shorts
function vestGeometry(THREE) {
  const tr = (y) => 0.166 + (0.034 * (y + 0.03)) / 0.47, g = new THREE.CylinderGeometry(1, 1, 1, 20, 8, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = -0.06 + (p.getY(i) + 0.5) * 0.5, low = ease(0.12, 0, y), r = tr(y) + 0.007 + 0.02 * low, x = p.getX(i) * r, ax = Math.abs(x);
    p.setXYZ(i, x, y - (y > 0.4 ? (0.035 * Math.max(0, ax - 0.07)) / 0.13 : 0), p.getZ(i) * r * (0.62 + 0.08 * low));
  }
  g.deleteAttribute('uv'); g.computeVertexNormals();
  return g;
}

export async function createStage(ctx, place, teams) {
  const { THREE, look, camera, audio } = ctx, calm = () => ctx.ui.reducedMotion;
  const FX = Math.sin(place.yaw), FZ = -Math.cos(place.yaw), RX = Math.cos(place.yaw), RZ = Math.sin(place.yaw), FLOOD = 0.3;
  const toWorld = (x, y, h, out) => out.set(place.x + FX * x + RX * y, place.y + h, place.z + FZ * x + RZ * y);
  const root = new THREE.Group(), field = new THREE.Group(), trash = [], people = [];
  root.name = 'basketball';
  field.position.set(place.x, place.y, place.z); field.rotation.y = -place.yaw;   // in it: x = across, z = -along
  root.add(field);
  const keep = (x) => { trash.push(x); return x; }, instanced = instancer(ctx, keep), uNum = { value: keep(digitTexture(THREE, 4)) };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

  // ---------------------------------------------------------------- vests: shirt, number and edges per instance
  const vest = instanced(vestGeometry(THREE), keep(look.litMaterial({
    uniforms: { uNum }, side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aA; attribute vec3 aB, aC; varying vec3 vO, vON; flat varying vec4 vA; flat varying vec3 vB, vC;', vertexMain: 'vO = position; vON = normal; vA = aA; vB = aB; vC = aC;',
    fragmentPars: 'uniform sampler2D uNum; varying vec3 vO, vON; flat varying vec4 vA; flat varying vec3 vB, vC;',
    fragmentMain: `
      float front = step(vON.z, 0.0), side = abs(vO.x), two = step(9.5, vA.w), h = mix(0.21, 0.16, front), w = h * 0.64;
      albedo = mix(vA.rgb, vC, max(step(0.142, side) * step(0.01, vO.y) * step(vO.y, 0.33), step(0.41, vO.y - 0.4 * max(0.0, side - 0.09))));   // bands down the sides, not to the hem (the shorts come through there), and round the neck
      float u = (front > 0.5 ? -vO.x : vO.x) / w, v = (vO.y - mix(0.13, 0.15, front)) / h, at = u * 0.94 + 0.5 * two + 0.5, cell = floor(at);
      float on = step(0.0, at) * step(cell, two) * step(0.0, v) * step(v, 1.0) * step(0.35, abs(vON.z)), d = two > 0.5 && cell < 0.5 ? floor(vA.w / 10.0) : mod(vA.w, 10.0);
      vec2 t = textureGrad(uNum, vec2((d + fract(at)) / 10.0, v), vec2(dFdx(u) * 0.094, dFdx(v)), vec2(dFdy(u) * 0.094, dFdy(v))).rg * on;
      albedo = mix(mix(albedo, vC, smoothstep(0.35, 0.65, t.g)), vB, smoothstep(0.35, 0.65, t.r));
      if (!gl_FrontFacing) { n = -n; albedo *= 0.35; }
      emissive = albedo * ${FLOOD} * uNight;`,
  })), N, false);
  const paint = (name, size, i, hex, w = 0) => {
    const at = vest.geometry.attributes[name] || vest.geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(N * size), size)).attributes[name];
    _c.set(hex); at.set(size > 3 ? [_c.r, _c.g, _c.b, w] : [_c.r, _c.g, _c.b], i * size);
  };
  root.add(vest);

  // ---------------------------------------------------------------- players and the referee
  const hands = [new THREE.Matrix4(), new THREE.Matrix4()];
  let holder = -1;
  function person(i, look0, size) {
    const c = ctx.characters.make(look0), a = { i, c, size, h: 0, hip: 0, still: 1, up: 0, z: 1, seen: false, act: 0, w: {}, t: {}, also: '', catch: null };
    for (const n of NAMES) a.w[n] = 0, a.t[n] = 0;
    c.over = () => pose(a);
    c.after = (J) => { if (i < N) vest.setMatrixAt(i, J[1]); if (i === holder) { hands[0].copy(J[4]); hands[1].copy(J[6]); } };
    c.object.scale.set(size * 0.99, size, size * 0.99);
    root.add(c.object); people.push(a);
    return a;
  }
  teams.forEach((t, team) => {
    for (let k = 0; k < 3; k++) {
      const i = team * 3 + k, a = person(i, { top: 'jersey', topColor: t.shirt, bottom: 'shorts', bottomColor: t.shirt, shoes: team ? 'black sneakers' : 'white sneakers', hairStyle: HAIR[(i * 5 + 1) % 3], hat: 'none', hairColor: '#1F1813', skin: SKINS[(i * 3 + team) % 5] }, SIZE[k]);
      a.c.paint[42] = 5;   // no such top: the sleeves and the printed 12 of the jersey go, the torso stays (player.js)
      paint('aA', 4, i, t.shirt, NUMBERS[team][k]); paint('aB', 3, i, t.number); paint('aC', 3, i, t.trim === t.number ? (t.trim === '#FFFFFF' ? '#FFFFFF' : t.trim) : t.trim);
    }
  });
  const ref = person(N, { top: 'polo', topColor: '#8A8D92', bottom: 'joggers', bottomColor: '#1B1B1D', shoes: 'black sneakers', hairStyle: 'short', hat: 'none', hairColor: '#3A2E26', skin: SKINS[3] }, 1);
  Object.assign(ref, { x: 0, y: -8.1, v: 0, sign: '', signT: 0 });

  // ---------------------------------------------------------------- the ball
  const ball = instanced(ballGeometry(THREE), keep(ballMaterial(look)), 1, true);
  ball.setColorAt(0, _c.set(BALL_COLOR));
  root.add(ball);
  const B = { pos: new THREE.Vector3(), from: new THREE.Vector3(), q: new THREE.Quaternion(), last: new THREE.Vector3(), how: '', join: 9 };
  function drawBall(s, dt) {
    const b = s.ball, i = b.st === BALL.HELD ? b.i : -1, free = i >= 0 && dribbles(s, i), how = i < 0 ? `${b.st}${b.from}${b.out}` : `${free ? 'd' : 'h'}${i}`;
    if (how !== B.how) { B.join = B.how ? 0 : 9; B.how = how; B.from.copy(B.pos); }
    B.join += dt;
    if (i >= 0 && !free) {   // between the hands, or on the right one as it goes to the rim
      const one = Math.max(people[i].w.layup, people[i].w.dunk);
      _v.set(0, -0.36, -0.07).applyMatrix4(hands[1]); _w.set(0, -0.36, -0.07).applyMatrix4(hands[0]); _v.lerp(_w, 0.5 * (1 - one));
      _v.x += Math.sin(place.yaw + people[i].h) * 0.07 * (1 - one); _v.z -= Math.cos(place.yaw + people[i].h) * 0.07 * (1 - one); _v.y += 0.05 + 0.06 * one;
    } else { toWorld(b.x + (i >= 0 ? s.ox[i] : 0), b.y + (i >= 0 ? s.oy[i] : 0), b.z, _v); if (i >= 0) people[i].z = b.z; }
    const k = ease(0, i >= 0 ? 0.14 : 0.08, B.join); if (k < 1) _v.lerpVectors(B.from, _v, k);
    B.pos.copy(_v);
    _w.copy(_v).sub(B.last); B.last.copy(_v);
    const v = Math.hypot(_w.x, _w.z);   // it rolls the way it goes; a shot has its spin backwards
    if (v > 1e-4 && (i < 0 || free)) B.q.premultiply(_q.setFromAxisAngle(_s.set(_w.z / v, 0, -_w.x / v), (b.st === BALL.SHOT ? -1 : 1) * Math.min(0.3, b.st === BALL.LOOSE && b.z < 0.2 ? v / 0.12 : dt * 11)));
    ball.setMatrixAt(0, _m.compose(_v, B.q, _s.setScalar(i >= 0 ? 1.08 : 1.15))); ball.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- marks on the floor
  const { HEX, mark, clear, flush } = groundMarks(ctx, instanced, keep, field, 12), DARK = look.linV('#140C06');
  function drawMarks(s, v) {
    clear();
    const b = s.ball, m = v.mine, live = s.phase !== PHASE.END && s.phase !== PHASE.HALF;
    if (b.st !== BALL.HELD) mark(RING, b.x, b.y, 0.36, 0.36, 0, DARK, 0.55);   // where it is over the floor
    if (live) for (let i = 0; i < N; i++) {
      if (!s.who[i]) continue;
      const x = s.px[i] + s.ox[i], y = s.py[i] + s.oy[i];
      if (i === m) mark(RING, x, y, 1.5, 1.5, s.hd[i], HEX.gold, 0.95, clamp(s.en[i] / 100, 0, 1)); else mark(RING, x, y, 1.3, 1.3, 0, HEX.white, 0.5);
    }
    if (live && m >= 0 && b.st === BALL.PASS && b.i === m) mark(RING, b.x + (b.vx * (b.T - b.t)) / HZ, b.y + (b.vy * (b.T - b.t)) / HZ, 1.1, 1.1, 0, HEX.ball, 0.8);
    if (live && m >= 0 && b.i !== m && !api.at(m, P).on) { const h = Math.atan2(s.py[m] - b.y, s.px[m] - b.x); mark(ARROW, b.x + 1.9 * Math.cos(h), b.y + 1.9 * Math.sin(h), 0.7, 1.4, h, HEX.gold, 0.95); }   // you are over there
    flush();
  }
  const P = { x: 0, y: 0, on: false };

  // ---------------------------------------------------------------- crowd: every row of the hall is full
  const uCrowd = { value: new THREE.Vector4(0, 0, 0, 0) }, spots = [], [home, away] = teams, sf = place.key === 'sf';
  for (const [x0, y, z0, x1, z1, dx, dz] of place.rows || []) {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / CARD);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; spots.push(mix(x0, x1, t), y, mix(z0, z1, t), Math.atan2(dx, dz)); }
  }
  const crowd = crowdCards(ctx, keep, {
    spots, most: (sf ? 3400 : 1700) * (ctx.quality.detail < 0.7 ? 0.5 : 1), uCrowd, colors: [...(sf ? [home.shirt, '#1A1A1A', '#E9E7DF'] : ['#E9E7DF', home.trim, '#E9E7DF']), away.shirt, away.trim, '#E9E7DF'],
    away: (x, z) => { const u = (x - place.x) * FX + (z - place.z) * FZ, v = (x - place.x) * RX + (z - place.z) * RZ, a = place.away; return a && u > a[0] && u < a[2] && v > a[1] && v < a[3]; },
  });
  if (crowd) { crowd.name = 'basketball crowd'; root.add(crowd); }

  // ---------------------------------------------------------------- camera: from the side without the benches, along with the ball; behind the shooter at a free throw
  const fov0 = camera.fov, cam = { pos: new THREE.Vector3(), look: new THREE.Vector3() }, eye = { x: 0, y: 15, h: 7.5, lx: 0, ly: 0, lh: 1, on: false, free: false };
  function moveCamera(s, dt) {
    const b = s.ball, tall = camera.aspect < 1, free = s.phase === PHASE.FREE, d = dir(s, s.next.team), i = b.st === BALL.HELD ? b.i : -1, bx = i >= 0 ? s.px[i] + s.ox[i] : b.x, by = i >= 0 ? s.py[i] + s.oy[i] : b.y;
    let x, y, h, lx, ly, lh;
    if (free) { x = d * (RIM.line - (tall ? 7 : 5.2)); y = 1.5; h = tall ? 4.2 : 3.1; lx = d * RIM.x; ly = 0; lh = tall ? 1.6 : 2.1; } else {
      x = clamp(bx + (s.phase === PHASE.LIVE ? 1.4 * dir(s, s.off) : 0), -9.2, 9.2) * 0.94; y = tall ? 17.5 : 13.4; h = tall ? 16 : 6.7; lx = x + clamp(bx - x, -1.5, 1.5); ly = clamp(by * 0.25, -1, 1) + (tall ? 1.6 : 0.8); lh = 1;
    }
    const cut = !eye.on || free !== eye.free, k = cut ? 1 : 1 - Math.exp(-4 * dt);
    eye.on = true; eye.free = free;
    for (const [n, v] of [['x', x], ['y', y], ['h', h], ['lx', lx], ['ly', ly], ['lh', lh]]) eye[n] += (v - eye[n]) * k;
    toWorld(eye.x, eye.y, eye.h, cam.pos); toWorld(eye.lx, eye.ly, eye.lh, cam.look);
    const fov = free ? (tall ? 74 : 52) : tall ? 66 : 43;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.copy(cam.pos); camera.lookAt(cam.look); camera.updateMatrixWorld();   // main.js does it again; `at` needs it now
    ctx.camOverride = cam;
  }

  // ---------------------------------------------------------------- sound
  const sound = crowdSound(audio), { S, soundOn, noise, tone } = sound, own = ballSounds(audio, () => S.bus);
  const buzzer = () => { tone('sawtooth', 220, 0.8, 0.08, { attack: 0.01 }); tone('sawtooth', 277, 0.8, 0.07, { attack: 0.01 }); };
  const was = { phase: -1, st: -1, out: 0, i: -1, from: -1, count: -1, low: false, vz: 0, act: new Uint8Array(N) }, up = [0, 0], swing = [9, 9];
  let shoe = 0, drum = 0, beat = 0;
  const react = (team, k) => { up[team] = Math.max(up[team], k); if (!S.bus) return; if (team === 0) sound.cheer(k); else { sound.cheer(k * 0.3); sound.groan(k); } };   // the hall is full of home supporters
  function events(s, dt) {
    soundOn();
    const b = s.ball, r = s.res, ph = s.phase, on = S.bus && was.phase >= 0 && audio.ac.state === 'running', live = ph === PHASE.LIVE;
    if (was.phase >= 0) {
      const low = b.st === BALL.HELD ? dribbles(s, b.i) && b.z < 0.3 : b.st === BALL.LOOSE && b.vz > 0.8 && was.vz < 0 && b.z < 0.5;
      if (on) {
        if (low && !was.low) own.thud(b.st === BALL.HELD ? 0.8 : Math.min(1, b.vz / 4));
        if (b.st === BALL.PASS && was.st !== BALL.PASS) noise(0.1, 0.07, 'bandpass', 900, { q: 0.7 });
        if (b.st === BALL.HELD && was.st === BALL.PASS) noise(0.045, 0.2, 'bandpass', 1300, { q: 0.9, attack: 0.001 });
        if (was.st === BALL.SHOT && b.out !== was.out) own.clank();
        else if (was.st === BALL.SHOT && b.st === BALL.LOOSE && was.out > OUT.RATTLE && was.out < OUT.AIR) (was.out === OUT.LONG ? own.thud(1) : own.clank());
        if (ph !== was.phase && (ph === PHASE.DEAD ? r.why !== WHY.MADE && r.why !== WHY.LATE : ph === PHASE.TIP || ph === PHASE.FREE)) sound.whistle(false);
        shoe -= dt; if (live && shoe < 0) { shoe = 0.17 + Math.random() * 0.5; const i = (Math.random() * N) | 0; if (Math.hypot(s.vx[i], s.vy[i]) > 4) noise(0.06, 0.025, 'bandpass', 2800, { q: 6, f1: 3300, attack: 0.004 }); }
        drum -= dt; if (live && s.off === 1 && drum < 0) { beat = (beat + 1) % 4; drum = [0.36, 0.36, 0.9, 0.9][beat]; tone('sine', 86, 0.22, beat < 3 ? 0.16 : 0.001, { f1: 46, attack: 0.003 }); }   // two and one: their rhythm when the visitors attack
      }
      if (s.count !== was.count) {
        const t = r.i >= 0 ? teamOf(r.i) : 0;
        if (r.why === WHY.MADE) { swing[dir(s, t) > 0 ? 1 : 0] = 0; if (on) own.net(); react(t, r.pts === 3 ? 1 : 0.75); ref.sign = r.pts === 3 ? 'three' : 'two'; ref.signT = 1.6; }
        else if (r.why === WHY.BLOCK) react(t, 0.7); else if (r.why === WHY.STEAL) react(t, 0.45); else if (r.why === WHY.MISS) { if (on && t === 0) sound.groan(0.4); }
        else if (r.why === WHY.FOUL || r.why === WHY.SHOTFOUL || r.why === WHY.OUT || r.why === WHY.LATE) { ref.sign = 'blow'; ref.signT = 1.4; if (r.why === WHY.LATE) { if (on) buzzer(); react(1 - t, 0.6); } }
        else if (r.why === WHY.TIME) { if (on) buzzer(); if (ph === PHASE.END && s.score[0] !== s.score[1]) react(s.score[0] > s.score[1] ? 0 : 1, 1); }
      }
      was.low = low;
    }
    Object.assign(was, { phase: ph, st: b.st, out: b.out, count: s.count, vz: b.vz });
    for (const side of [0, 1]) if (swing[side] < 1) { swing[side] += dt; place.net?.(side, key(swing[side], 0, 0.2, 0.07, 1, 0.26, 0.15, 0.4, 0.45, 0.6, 0.05, 0.75, 0.15, 0.95, 0)); }
    const close = s.half > 1 && s.clock < 20 * HZ && Math.abs(s.score[0] - s.score[1]) < 4 ? 0.35 : 0, hot = (live ? (b.st === BALL.SHOT ? 0.9 : 0.6) : 0.45) + close;
    S.level += (hot - S.level) * Math.min(1, dt * (hot > S.level ? 4 : 1.2));
    if (S.hum) S.hum.gain.value = ctx.state === 'play' ? 0.1 * S.level : 0.03;
    up[0] = Math.max(0, up[0] - dt * 0.35); up[1] = Math.max(0, up[1] - dt * 0.35);
    const k = calm() ? 0 : 1, c = uCrowd.value; c.x += (Math.min(1, up[0] * 1.6) * k - c.x) * Math.min(1, dt * 5); c.y += (Math.min(1, up[1] * 1.6) * k - c.y) * Math.min(1, dt * 5); c.z += dt * k;
  }

  // ---------------------------------------------------------------- a frame
  function walk(a, vx, vy, face, dt, air) {   // legs where he goes, chest where he looks
    const sp = Math.hypot(vx, vy), c = a.c;
    if (!a.seen) { a.h = face; a.seen = true; }
    a.h = wrap(a.h + wrap(face - a.h) * (1 - Math.exp(-14 * dt)));
    let off = sp > 0.5 && !air ? wrap(Math.atan2(vy, vx) - a.h) : 0, back = false;
    if (Math.abs(off) > 100 * R) { off = wrap(off + Math.PI); back = true; }
    a.hip += (clamp(off, -75 * R, 75 * R) * 0.85 - a.hip) * Math.min(1, dt * 9);
    a.still = 1 - ease(0.5, 1.8, sp);
    const p0 = c.phase;
    c.update(dt, air ? 0 : sp / a.size);
    if (back) { c.phase = 2 * p0 - c.phase; c.phase -= Math.floor(c.phase); }
    c.landT = Math.max(c.landT, 0.35);
  }
  function drawPlayers(s, dt) {
    const b = s.ball, ph = s.phase, live = ph === PHASE.LIVE;
    holder = b.st === BALL.HELD ? b.i : -1;
    for (let i = 0; i < N; i++) {
      const a = people[i], act = s.act[i], x = s.px[i] + s.ox[i], y = s.py[i] + s.oy[i], l = lift(s, i);
      a.up += (l - a.up) * Math.min(1, dt * 25);
      walk(a, s.vx[i], s.vy[i], s.hd[i], dt, a.up > 0.08 || act === ACT.SHOOT);
      let now = DOING[act] || '';
      if (now) a.t[now] = s.at[i] / HZ;
      if (now === 'cheer' && i === holder) now = '';
      a.also = '';
      if (!now) {
        if (i === holder) now = dribbles(s, i) ? 'dribble' : 'hold';
        else if (act === ACT.CATCH || (b.st === BALL.PASS && b.i === i && (b.T - b.t) / HZ < 0.4)) now = 'catch';
        else if (live && teamOf(i) !== s.off && Math.hypot(b.x - x, b.y - y) < 7.5 && Math.hypot(s.vx[i], s.vy[i]) < 5) now = 'guard';
      }
      blend(a, now, dt);
      toWorld(x, y, a.up, a.c.object.position); a.c.object.rotation.y = -(place.yaw + a.h);
    }
    // the referee goes along in front of the benches
    const to = clamp(b.x * 0.8, -11, 11), v = clamp((to - ref.x) * 1.6, -5.6, 5.6); ref.v = mix(ref.v, Math.abs(to - ref.x) < 0.5 ? 0 : v, Math.min(1, dt * 5)); ref.x += ref.v * dt;
    ref.signT -= dt; walk(ref, ref.v, 0, Math.abs(ref.v) > 1.5 ? (ref.v > 0 ? 0 : Math.PI) : Math.atan2(b.y - ref.y, b.x - ref.x), dt, false); blend(ref, ref.signT > 0 ? ref.sign : '', dt);
    toWorld(ref.x, ref.y, 0, ref.c.object.position); ref.c.object.rotation.y = -(place.yaw + ref.h);
  }

  const api = {
    draw(s, view, dt) {
      dt = Math.min(dt, 0.1);
      events(s, dt); drawPlayers(s, dt); moveCamera(s, dt);
      ctx.characters.sync();   // now, so that the vests and the ball get this frame's joints
      vest.instanceMatrix.needsUpdate = true;
      drawBall(s, dt); drawMarks(s, view);
    },
    at(i, out, h = 2.3) {
      const o = people[i].c.object.position;
      _v.set(o.x, place.y + h, o.z).applyMatrix4(camera.matrixWorldInverse);
      const front = _v.z < -0.5; _v.applyMatrix4(camera.projectionMatrix);
      out.x = (_v.x * 0.5 + 0.5) * innerWidth; out.y = (0.5 - _v.y * 0.5) * innerHeight; out.on = front && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1;
      return out;
    },
    dispose() {
      for (const a of people) a.c.dispose();
      ctx.uncastShadow(ball);
      root.removeFromParent();
      for (const t of trash) t.dispose();
      sound.stop();
      for (const side of [0, 1]) place.net?.(side, 0);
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
