// Eighteen Straight: field goals at Bobby Dodd Stadium (games-2). Georgia Tech beat Cumberland 222-0 on this field on
// 7 October 1916 and Jim Preas kicked 18 extra points. Kick until you miss: 20 yards first, then further back, from
// the hashes after kick 4, with a wind after kick 7. Runs on ctx.games (games.js), game id 'fg'.
// One button, three beats: an arrow sweeps (press: aim), a bar fills and drains (press: power), the ball flies.
// The flight is closed-form (gravity, the wind's side push), so the verdict never depends on the frame rate.
// Reward: at 18 the whistle blows, and the ball stays gold from then on. Ball and trail, arrow and its pin, lit posts (4 draw calls) and the
// meter are built at the first kick and hidden after.   ctx.fieldGoal = { start, state } for tests.
// Party: everyone kicks in their own time, side by side, with the same winds; the others' balls fly here too ('kick').
import { BEAM } from './beams.js';
export async function init(ctx) {
  const { THREE, look, input, ui, audio, games: G } = ctx, A = ctx.avatar;
  const PX = 413.95, PZ = 293.71, BAR = -1.67, HALF = 2.82, YARD = 0.9144, HASH = 6.1;   // south posts: bobby_dodd.js
  const TEE = { x: 414, z: 239, y: -4.72 }, START = { x: 414, z: 254, y: -4.72 };   // football is offered in the middle of the field
  const g = 9.81, SIN = Math.sin((42 * Math.PI) / 180), COS = Math.cos((42 * Math.PI) / 180);
  const V0 = 14, V1 = 28, OVER = 0.93, HOOK = 4;                    // the bar in m/s; above OVER the kick hooks 4 m left
  const SWEEP = 15, R = Math.PI / 180, RUNUP = 0.42, TRAIL = 14;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => t * t * (3 - 2 * t);
  const YARDS = [20, 25, 30, 33, 37, 40, 43, 46, 48, 50];
  const yards = (n) => YARDS[n - 1] ?? Math.min(60, 41 + n);
  const speedFor = (d) => Math.sqrt((g * d * d) / (2 * COS * COS * (d * (SIN / COS) - (BAR - TEE.y - 0.15))));   // just over the bar
  const powerFor = (yd) => (speedFor(yd * YARD) - V0) / (V1 - V0);
  const touch = () => ctx.isTouch || input.state.touch;
  const saw = (t, period) => { const p = (t / period) % 1; return p < 0.5 ? p * 2 : 2 - p * 2; };   // 0 -> 1 -> 0

  // ph: 'aim' | 'power' | 'run' | 'fly' | 'done'. Positive angles and winds go to the kicker's right (west, -x).
  const S = { on: false, n: 0, ph: '', t: 0, yd: 0, x: 0, z: 0, aim: 0, p: 0, wind: 0, hook: 0, dir: 1, mid: 0, push: 0, T: 0, good: false, clank: false, why: '', long: 0 };
  const ball = new THREE.Vector3(), cam = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _col = new THREE.Color();
  const MATES = 12, mates = new Map(), _b = new THREE.Vector3();   // player id -> { x, z, aim, p, push, clank, T, t }: the others' last kicks
  let root = null, balls, others, arrow, pin, el, needle, band, txt;

  function build() {
    root = ctx.addLayer('field_goal', new THREE.Group());
    const prof = [];
    for (let i = 0; i <= 14; i++) { const s = (i / 14) * 2 - 1; prof.push(new THREE.Vector2(0.086 * (1 - s * s) ** 0.75 + 1e-4, s * 0.14)); }
    // instance 0 is the ball; the rest are its trail (a colour above 1 marks them: they only glow)
    balls = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 14), look.litMaterial({
      vertexPars: 'varying vec3 vO;', vertexMain: 'vO = position;', fragmentPars: 'varying vec3 vO;',
      fragmentMain: `
        if (vColor.r > 1.2) { albedo = vec3(0.0); emissive = vColor * 0.4; }
        else {
          float a = abs(vO.y);
          float lace = step(0.0, vO.z) * step(a, 0.06) * max(step(abs(vO.x), 0.006), step(abs(vO.x), 0.02) * step(0.6, fract(vO.y * 55.0)));
          albedo = mix(vColor, vec3(0.85), max(lace, step(0.082, a) * step(a, 0.097)));
        }`,
    }), 1 + TRAIL);
    balls.frustumCulled = false;
    for (let i = 1; i <= TRAIL; i++) balls.setColorAt(i, _col.setRGB(2.2, 1.6, 0.5));
    const sh = new THREE.Shape();   // the aim arrow, along -z at rest: a tapering shaft and a head
    [[-0.07, -0.7], [0.07, -0.7], [0.07, -5.6], [0.34, -5.6], [0, -6.8], [-0.34, -5.6], [-0.07, -5.6]].forEach(([x, y], i) => (i ? sh.lineTo(x, -y) : sh.moveTo(x, -y)));
    const flat = (hex) => look.unlitMaterial({ uniforms: { uC: { value: look.linV(hex) } }, fragmentPars: 'uniform vec3 uC;', fragmentMain: 'albedo = uC;', side: THREE.DoubleSide });
    arrow = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), flat(look.GT.buzz));
    pin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.6, 6).translate(0, 1.3, 0), flat('#FFFFFF'));   // where the arrow points, under the bar
    arrow.add(pin);
    const glow = (w, h, x, y) => new THREE.BoxGeometry(w, h, 0.16).translate(PX + x, y, PZ);   // the posts lit up: thin gold tubes get lost against the stand
    const posts = new THREE.Mesh(ctx.utils.mergeGeometries([glow(0.2, 9.2, -HALF, BAR + 4.6), glow(0.2, 9.2, HALF, BAR + 4.6), glow(2 * HALF, 0.2, 0, BAR)]), arrow.material);
    others = new THREE.InstancedMesh(balls.geometry, balls.material, MATES);
    others.frustumCulled = false; others.count = 0;
    for (let i = 0; i < MATES; i++) others.setColorAt(i, _col.set('#7A3F22'));
    root.add(balls, others, arrow, posts);

    const css = document.createElement('style');
    css.textContent = `.rb-fg { position: absolute; left: 50%; bottom: calc(88px + env(safe-area-inset-bottom)); zoom: var(--ui, 1); transform: translateX(-50%); width: min(400px, 94vw); padding: 10px 14px 9px;
  font: 600 14px/1.35 var(--rb-font, ui-monospace, monospace); color: #fff; text-align: center; background: rgba(0,32,60,.9); border: 1px solid #B3A369; pointer-events: none; }
.rb-root:not([data-state="play"]) .rb-fg { visibility: hidden; }
.rb-fg[hidden] { display: none; }
.rb-fg-h { display: flex; justify-content: space-between; letter-spacing: .06em; }
.rb-fg-h b { color: #FFD15C; }
.rb-fg-b { position: relative; height: 18px; margin: 7px 0 19px; background: linear-gradient(90deg, rgba(255,255,255,.16) ${OVER * 100}%, #B3372B ${OVER * 100}%); }
.rb-fg-b i { position: absolute; top: 0; bottom: 0; }
.rb-fg-b span { position: absolute; top: 18px; width: 40px; margin-left: -20px; font-size: 12px; }
.rb-fg-b span::before { content: ''; position: absolute; left: 50%; top: -18px; width: 1px; height: 18px; background: rgba(255,255,255,.55); }
.rb-fg-s { background: #2E8B57; }
.rb-fg-n { left: 0; width: 100%; border-left: 4px solid #FFD15C; margin-left: -2px; will-change: transform; }
.rb-fg-t { min-height: 19px; }
.rb-touchui .rb-fg { left: calc(var(--te) + 188px); right: calc(var(--te) + 112px); bottom: var(--tb); width: auto; max-width: 400px; margin: 0 auto; padding: 6px 12px; transform: none; font-size: 12px; background: rgba(0,32,60,.75); }
@media (max-width: 760px) and (orientation: portrait) { .rb-touchui .rb-fg { left: var(--te); right: calc(var(--te) + 92px * var(--k)); bottom: calc(var(--tb) + 56px); margin: 0; } }`;
    document.head.appendChild(css);
    el = document.createElement('div');
    el.className = 'rb-fg'; el.hidden = true; el.setAttribute('role', 'status');
    el.innerHTML = `<div class="rb-fg-h"><span></span><b></b></div><div class="rb-fg-b"><i class="rb-fg-s"></i>${[20, 30, 40, 50, 60].map((y) => `<span style="left:${(powerFor(y) * 100).toFixed(1)}%">${y}</span>`).join('')}<i class="rb-fg-n"></i></div><div class="rb-fg-t"></div>`;
    (document.querySelector('.rb-root') || document.body).appendChild(el);
    needle = el.querySelector('.rb-fg-n'); band = el.querySelector('.rb-fg-s'); txt = el.querySelector('.rb-fg-t');
  }

  // ---------------------------------------------------------------- one kick
  function tee(n) {
    S.n = n; S.yd = yards(n); S.ph = 'aim'; S.t = 0; S.aim = 0; S.p = 0; S.hook = 0; S.good = S.clank = false; S.why = '';
    S.dir = G.rand() < 0.5 ? -1 : 1;
    const x = PX + (n < 5 ? 0 : n % 2 ? HASH : -HASH), z = PZ - S.yd * YARD, at = G.spot(x, z, Math.PI, Math.min(1.5, 9 / (ctx.party?.mine?.members.length || 1)));
    S.x = at.x; S.z = z;
    S.mid = (Math.atan2(at.x - PX, PZ - z) - Math.atan2(x - PX, PZ - z)) / R;   // beside the others the arrow sweeps about the same line to the posts
    S.wind = n < 8 ? 0 : (1 + Math.floor(G.rand() * Math.min(4, n - 6))) * (G.rand() < 0.5 ? -1 : 1);   // metres at the posts
    ball.set(S.x, TEE.y + 0.15, S.z);
    stand(0);
    G.teleport(_p.x, _p.z, Math.PI, TEE.y);
    arrow.position.set(S.x, TEE.y + 0.06, S.z); arrow.visible = true;
    balls.count = 1; setBall(0);
    band.hidden = n > 5;
    band.style.left = `${powerFor(S.yd) * 100}%`; band.style.width = `${(OVER - powerFor(S.yd)) * 100}%`;
    needle.style.transform = 'none';
    const [a, b] = el.firstChild.children;
    a.textContent = `KICK ${n} · ${S.yd} YD`;
    b.textContent = S.wind ? `WIND ${S.wind < 0 ? `◀ ${-S.wind} m` : `${S.wind} m ▶`}` : '';
    const key = touch() ? 'KICK' : 'Space';
    txt.textContent = S.wind ? `Wind takes it ${Math.abs(S.wind)} m ${S.wind < 0 ? 'left: aim right' : 'right: aim left'}` : `${key}: stop the pin between the posts`;
    hud();
  }
  // Where the kicker stands: k 0 waiting, 1 at the ball. Two steps back and two to the left, like any soccer-style kicker.
  function stand(k) { _p.set(S.x + 1.5 - 1.2 * k, TEE.y, S.z - 2.1 + 1.75 * k); }
  function press() {
    if (S.ph === 'aim' && S.t > 0.25) {
      S.ph = 'power'; S.t = 0;
      txt.textContent = `${touch() ? 'KICK' : 'Space'}: past ${S.yd}, short of the red`;
      G.sfx.beep(520, 0.07);
    } else if (S.ph === 'power' && S.t > 0.12) {
      S.ph = 'run'; S.t = 0; S.hook = S.p > OVER ? -HOOK : 0;
      txt.textContent = S.hook ? 'Overhit!' : '';
      G.sfx.beep(700, 0.07);
    }
  }
  function flight(t, K = S, out = ball) {   // the ball at t seconds after the kick
    const v = (V0 + (V1 - V0) * K.p) * COS, a = K.aim * R, u = t / K.T;
    out.x = K.x - v * Math.sin(a) * t - K.push * u * u;
    out.z = K.z + v * Math.cos(a) * t;
    out.y = TEE.y + 0.15 + (V0 + (V1 - V0) * K.p) * SIN * t - 0.5 * g * t * t;
    if (K.clank && t > K.T) out.z = 2 * PZ - out.z;
    return out;
  }
  const reach = (K) => (PZ - K.z) / ((V0 + (V1 - V0) * K.p) * COS * Math.cos(K.aim * R));   // seconds to the posts
  function strike() {
    S.T = reach(S); S.push = S.wind + S.hook;
    S.ph = 'fly'; S.t = 0; arrow.visible = false;
    audio.noise({ dur: 0.12, gain: 0.3, filter: 'lowpass', f: 420, q: 0.8, attack: 0.003 });
    audio.tone({ type: 'sine', f: 130, f1: 55, dur: 0.16, gain: 0.25, attack: 0.003 });
    flight(S.T);
    const off = PX - ball.x, up = ball.y - BAR;   // right of the middle, above the bar
    S.good = Math.abs(off) < HALF && up > 0;
    if (!S.good) S.why = up <= 0 ? 'Short' : S.hook && off < 0 ? 'Hooked it left' : off < 0 ? 'Wide left' : 'Wide right';
    S.clank = !S.good && up > -0.3 && Math.abs(off) < HALF + 0.25;
    if (S.clank) S.why = up <= 0 ? 'Off the crossbar' : 'Off the upright';
    ctx.party?.send('kick', [S.x, S.z, S.aim, S.p, S.push, S.clank ? 1 : 0]);
  }
  ctx.party?.on('kick', (from, n) => {
    const [x, z, aim, p, push, clank] = n;
    if (!S.on || n.length !== 6 || Math.abs(x - PX) > 30 || Math.abs(PZ - 40 - z) > 30 || Math.abs(aim) > 45 || p < 0 || p > 1 || Math.abs(push) > 12) return;
    const K = { x, z, aim, p, push, clank: clank > 0, t: 0 };
    K.T = reach(K);
    mates.set(from, K);
  });
  function drawMates(dt) {
    others.count = 0;
    for (const K of mates.values()) {
      if ((K.t += dt) > K.T + 1.3 || others.count === MATES) continue;
      others.setMatrixAt(others.count++, _m.compose(flight(K.t, K, _b), _q.setFromEuler(_e.set(0.25 - K.t * 14, 0, 0)), _s.setScalar(1.25)));
    }
    if (others.count) others.instanceMatrix.needsUpdate = true;
  }
  function setBall(t) {   // the ball, end over end, and where it was the last 0.6 s
    for (let i = 0; i < balls.count; i++) {
      if (i) flight(Math.max(0, t - i * 0.045));
      const k = i ? 0.75 * (1 - i / (TRAIL + 2)) : 1.25;
      balls.setMatrixAt(i, _m.compose(ball, _q.setFromEuler(_e.set(i ? 0 : 0.25 - t * 14, 0, 0)), _s.set(k, i ? k * 0.6 : k, k)));
    }
    if (balls.count > 1) flight(t);   // `ball` was on loan to the trail
    balls.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- start, next, end
  async function start() {
    if (!(await G.claim('Eighteen Straight', quit, { party: 'fg' }))) return;
    if (A.mode !== 'walk') A.setMode('walk');
    const fresh = !root;
    if (fresh) build();
    S.on = true; S.long = 0; mates.clear(); G.progress(0);
    root.visible = true; el.hidden = false;
    balls.setColorAt(0, G.get('fg').medal === 3 ? _col.set(look.GT.buzz) : _col.set('#7A3F22'));
    balls.instanceColor.needsUpdate = true;
    ctx.castShadow(balls);
    ctx.emit('ui:buttons', { owner: 'fg', buttons: [{ action: 'jump', label: 'KICK' }] });
    tee(1);
    ctx.camOverride = cam; frameCam(0);
    if (ctx.party?.playing) G.countdown(4.2, () => ui.banner('GO!', '', 450), 'Until you miss. Same wind for all.');
    else if (fresh) { S.t = -2.2; ui.banner('EIGHTEEN STRAIGHT', 'Jim Preas kicked 18 here in 1916', 2000); }   // the arrow waits for the banner, once
  }
  function end() {
    S.on = false; S.ph = '';
    root.visible = false; el.hidden = true;
    ctx.uncastShadow(balls);
    if (ctx.camOverride === cam) ctx.camOverride = null;
    ctx.emit('ui:buttons', { owner: 'fg', buttons: [] });
    ui.panel('fg', null);
  }
  function quit() { end(); G.release(); }
  function result() {
    const made = S.n - 1, none = !made, at = `${S.why}, ${S.yd} yards`, long = S.long;
    end();
    G.finish({
      id: 'fg', title: at, value: none && !ctx.party?.playing ? null : made, best: none ? false : undefined, retry: start,
      lines: [{ k: 'Longest', v: long ? `${long} yd` : 'none' }, { k: 'Jim Preas, 1916', v: made < 18 ? '18' : made === 18 ? 'Tied' : 'Beaten', hi: made >= 18 }],
    });
  }
  function verdict() {   // the ball is at the posts
    S.ph = 'done'; S.t = S.T;
    if (S.good) {
      S.long = Math.max(S.long, S.yd); G.progress(S.n);
      txt.textContent = `Good! ${S.n} in a row`;
      G.sfx.cheer();
      ctx.traditions?.confetti(PX, BAR + 2, PZ, 45);
      if (S.n === 18) { ctx.traditions?.whistle(); ui.banner('EIGHTEEN STRAIGHT', 'Ties Jim Preas, 1916. The ball is gold now.', 4200); balls.setColorAt(0, _col.set(look.GT.buzz)); balls.instanceColor.needsUpdate = true; }
    } else {
      txt.textContent = S.why;
      G.sfx.beep(S.clank ? 1500 : 180, 0.35);
    }
  }
  function hud() {
    if (innerHeight > innerWidth) { ui.panel('fg', null); return; }   // upright phones: it would cover the posts
    const made = S.n - 1, m = G.get('fg').best, next = [5, 10, 18].find((v) => v > made);
    ui.panel('fg', `<div class="rb-k">In a row</div><b style="font-size:22px">${made}</b><div>${next ? `${['Bronze', 'Silver', 'Gold'][[5, 10, 18].indexOf(next)]} at ${next}` : 'Past Jim Preas'}</div>${m ? `<div class="rb-k">Best ${m}</div>` : ''}`);
  }

  ctx.on('resize', () => { if (S.on) hud(); });   // the phone was turned

  // Behind the ball on the line to the posts, so the arrow stands upright when it points between them, closer in with
  // a longer lens for long kicks. It looks
  // low, which lifts the ball clear of the meter. In flight it climbs after the ball, halfway between ball and bar.
  function frameCam(u) {
    const dx = PX - S.x, dz = PZ - S.z, d = Math.hypot(dx, dz), far = clamp((S.yd - 20) / 40, 0, 1), back = 6.6 + 3.4 * far;
    const still = ui.reducedMotion, k = still ? 0 : ease(clamp(u * 2.5, 0, 1)), s = (still ? 0 : Math.min(Math.hypot(ball.x - S.x, ball.z - S.z), d)) - back;   // reduced motion: it stays at the tee
    const c = cam.pos.set(S.x + (dx / d) * s, TEE.y + 2.5 + k * 0.62 * Math.max(0, ball.y - TEE.y), S.z + (dz / d) * s);
    _p.set(PX, BAR + 1.5, PZ).sub(c).normalize();
    cam.look.copy(_p).lerp(_s.copy(ball).sub(c).normalize(), 0.62 - 0.12 * k).add(c);
    const fov = Math.min(95, (55 - 15 * far + k * 10) * (ctx.camera.aspect < 1 ? 1.36 : 1));
    if (Math.abs(ctx.camera.fov - fov) > 0.05) { ctx.camera.fov = fov; ctx.camera.updateProjectionMatrix(); }
  }

  function update(dt) {
    if (!S.on || !G.live) return;
    if (A.mode !== 'walk') { quit(); return; }
    S.t = G.counting > 0 ? 0 : S.t + dt;
    drawMates(dt);
    if (input.pressed('jump') || input.pressed('fire')) press();
    let k = 0, v = 0;
    if (S.ph === 'aim') S.aim = S.mid + S.dir * SWEEP * (saw(Math.max(0, S.t), sweep(S.n)) * 2 - 1);
    else if (S.ph === 'power') { S.p = saw(S.t, fill(S.n)); needle.style.transform = `translateX(${(S.p * 100).toFixed(1)}%)`; }
    else if (S.ph === 'run') { k = Math.min(1, S.t / RUNUP); v = 4.6; if (k >= 1) strike(); }
    if (S.ph === 'aim') { arrow.rotation.y = Math.PI - S.aim * R; pin.position.z = -S.yd * YARD / Math.cos(S.aim * R); }
    if (S.ph === 'fly' || S.ph === 'done') {
      k = 1;
      balls.count = 1 + Math.min(TRAIL, Math.floor(S.t / 0.045));
      flight(S.t);
      if (S.ph === 'fly' && S.t >= S.T) verdict();
      setBall(S.t);
      if (S.ph === 'done' && S.t > S.T + (S.good ? 0.9 : 1.3)) { if (S.good) tee(S.n + 1); else { result(); return; } }
    }
    // the walk mode has moved us already: back to the mark. A speed only plays the run-up's steps.
    stand(S.ph === 'aim' ? 0 : k);
    A.pos.copy(_p); A.vel.set(0, 0, v); A.yaw = A.camYaw = Math.PI; A.camPitch = -0.1; A.grounded = true;
    frameCam(S.ph === 'fly' || S.ph === 'done' ? S.t / S.T : 0);
  }
  // Seconds there and back, shorter each kick. Simulated players with 85 / 55 / 35 ms of timing noise who allow for half /
  // most / all of the wind kick about 6 / 10 / 18 in a row in the middle.
  const sweep = (n) => Math.max(1.3, 3 - n * 0.14), fill = (n) => Math.max(1.2, 2.2 - n * 0.08);

  G.register({
    id: 'fg', title: 'Eighteen Straight', ...START, range: 150, unit: 'in a row', pin: 'Field goals',
    medals: { gold: 18, silver: 10, bronze: 5 }, hint: 'On foot beside midfield, Bobby Dodd Stadium',
  });
  G.party({ id: 'fg', title: 'Eighteen Straight', unit: 'in a row', start: () => start() });
  ctx.interact.add({ id: 'fg:start', pos: new THREE.Vector3(START.x, START.y, START.z), r: 4, beam: BEAM.game, label: 'Kick field goals', when: () => A.mode === 'walk' && !ctx.activity, use: start });
  ctx.fieldGoal = { start, state: () => ({ ...S, sweep: sweep(S.n), need: powerFor(S.yd || 20), over: OVER, ball: ball.toArray(), mates: others?.count || 0 }) };
  return { update };
}
