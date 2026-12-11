// Rooftop hoops on Peters Parking Deck (games-4): 60 seconds around the north basketball court, five spots, four balls
// each and one from half court. Game id 'hoops', on ctx.games (games.js).
// Hold the button: a ring fills and drains round the ball. Let go inside the green arc and it drops, in the amber it
// rattles and goes in half the time, else it hits the front rim (early) or the board (late). Left and right are aimed
// for you. The arcs shrink 10% each time round. Three makes in a row turn the ball gold: +1 a make until you miss.
// Balls fly at 52 degrees to a contact point picked at the release, so what you see is what is scored.
// Reward: after a gold medal, hold F (BOUNCE) on either court to dribble a gold ball. The balls (one instanced draw)
// and the ring are built on first use and hidden after.   ctx.hoops = { start, state } for tests.
// Party: everyone shoots at once, side by side, round the same drawn order of spots; the others' balls fly here too ('hoop').
export async function init(ctx) {
  const { THREE, look, input, ui, audio, games: G } = ctx, A = ctx.avatar;
  const FLOOR = -2.6, SX = 0.96126, SZ = -0.27564, OX = 350, OZ = -30;   // peters_deck.js: court level; unit vector along the courts; its local origin
  const RIM = new THREE.Vector3(372.17, 0.45, 2.24), RR = 0.23, BR = 0.12, g = 9.81, TAN = Math.tan((52 * Math.PI) / 180);
  const SPOTS = [   // at: where on the ring the green sits (further out, later)
    { x: 368.1, z: 3.4, pts: 1, n: 4, at: 0.5, name: 'Free throw' },
    { x: 365.74, z: -1.33, pts: 3, n: 4, at: 0.64, name: 'Left wing' },
    { x: 365.06, z: 4.28, pts: 3, n: 4, at: 0.64, name: 'Top of the arc' },
    { x: 368.6, z: 8.67, pts: 3, n: 4, at: 0.64, name: 'Right wing' },
    { x: 360.25, z: 5.66, pts: 5, n: 1, at: 0.8, name: 'Half court' },
  ];
  // FILL: seconds to fill the ring; WIN: half the green arc, in ring units (+/-45 ms). Simulated players with 85 / 55 /
  // 35 ms of timing noise make 51 / 69 / 88% and score 27 / 41 / 66 in the middle; the medals come from that.
  const TIME = 60, FILL = 0.9, WIN = 0.05, SLIDE = 0.4, HOLD = 1.35, RELEASE = 2.1;
  const ease = (t) => t * t * (3 - 2 * t), touch = () => ctx.isTouch || input.state.touch;

  // ph: 'slide' to a spot | 'ready' | 'charge' (button held) | 'air' (waiting for the ball)
  const S = { on: false, ph: '', t: 0, left: 0, spot: 0, shot: 0, loop: 0, p: 0, pts: 0, made: 0, shots: 0, run: 0, best: 0, hop: 0, vy: 0 };
  const OWN = 4, MATES = 12;   // balls: mine, then one for each other player in the party
  const balls = Array.from({ length: OWN + MATES }, () => ({ live: false, gold: false, step: '', left: 0, spin: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), dx: 0, dz: 0, e: 0 }));
  const mates = new Map();   // player id -> their ball
  let bi = 0, B = balls[0], spots = SPOTS;
  const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3() }, from = new THREE.Vector3();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _c = new THREE.Color(), AX = new THREE.Vector3();
  let mesh = null, el, fill, arcs, txt, dir = { x: 0, z: 0, d: 1 };

  function build() {
    mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(BR, 4), look.litMaterial({
      vertexPars: 'varying vec3 vO;', vertexMain: 'vO = position;', fragmentPars: 'varying vec3 vO;',
      fragmentMain: `
        vec3 o = normalize(vO);
        float seam = min(min(abs(o.x), abs(o.y)), min(abs(length(o - vec3(0.0, 0.0, 1.25)) - 0.95), abs(length(o + vec3(0.0, 0.0, 1.25)) - 0.95)));
        albedo = mix(vColor, vec3(0.03), 1.0 - smoothstep(0.02, 0.05, seam));`,
    }), balls.length);
    mesh.frustumCulled = false;
    for (let i = 0; i < balls.length; i++) mesh.setColorAt(i, _c.set('#C4622A'));
    ctx.addLayer('hoops', mesh);
    const css = document.createElement('style');
    css.textContent = `.rb-hoop { position: absolute; left: 0; top: 0; width: 96px; height: 96px; margin: -48px 0 0 -48px; pointer-events: none; }
.rb-hoop[hidden] { display: none; }
.rb-root:not([data-state="play"]) .rb-hoop { visibility: hidden; }
.rb-hoop svg { width: 100%; height: 100%; transform: rotate(-90deg); fill: none; stroke-width: 9; }
.rb-hoop .bg { stroke: rgba(0,32,60,.85); stroke-width: 15; } .rb-hoop .a { stroke: #E0A030; } .rb-hoop .g { stroke: #35C46F; stroke-width: 13; } .rb-hoop .f { stroke: #fff; stroke-width: 5; }
.rb-hoop div { position: absolute; left: 50%; top: 102px; transform: translateX(-50%); padding: 4px 10px; white-space: nowrap; text-align: center; font: 600 14px/1.3 var(--rb-font, ui-monospace, monospace); color: #fff;
  background: rgba(0,32,60,.9); border: 1px solid #B3A369; }`;
    document.head.appendChild(css);
    el = document.createElement('div');
    el.className = 'rb-hoop'; el.hidden = true;
    el.innerHTML = `<svg viewBox="0 0 100 100">${['bg', 'a', 'g', 'f'].map((k) => `<circle class="${k}" cx="50" cy="50" r="41" pathLength="1"/>`).join('')}</svg><div role="status"></div>`;
    (document.querySelector('.rb-root') || document.body).appendChild(el);
    arcs = [el.querySelector('.a'), el.querySelector('.g')]; fill = el.querySelector('.f'); txt = el.querySelector('div');
  }
  const win = () => WIN * 0.9 ** S.loop;
  function arc(c, mid, half) { c.setAttribute('stroke-dasharray', `0 ${mid - half} ${half * 2} 1`); }

  // ---------------------------------------------------------------- spots and balls
  function aimFrom(x, z) { const dx = RIM.x - x, dz = RIM.z - z, d = Math.hypot(dx, dz); dir.x = dx / d; dir.z = dz / d; dir.d = d; }
  function goTo(i) {
    from.copy(A.pos);
    S.spot = i; S.shot = 0; S.ph = 'slide'; S.t = 0;
    const s = spots[i], w = win();
    aimFrom(s.x, s.z);
    arc(arcs[0], s.at, w * 2); arc(arcs[1], s.at, w);
    hud();
  }
  function ready() {
    const s = spots[S.spot];
    S.ph = 'ready'; S.t = 0; S.p = 0;
    B = balls[bi = (bi + 1) % OWN];
    B.live = true; B.step = 'hand'; B.gold = S.run >= 3; B.dx = dir.x; B.dz = dir.z;
    paint(bi, B.gold);
    txt.textContent = S.shots < 2 ? (touch() ? 'Hold SHOOT, let go on green' : 'Hold Space, let go on green') : `${s.name} · ${s.pts + (B.gold ? 1 : 0)} pt`;
    fill.setAttribute('stroke-dasharray', '0 1');
  }
  function paint(i, gold) { mesh.setColorAt(i, _c.set(gold ? look.GT.buzz : '#C4622A')); mesh.instanceColor.needsUpdate = true; }
  // Send ball b from where it is to q, `tan` the launch angle's; or over a hop of T seconds.
  function lob(b, qx, qy, qz, T) {
    const dx = qx - b.p.x, dy = qy - b.p.y, dz = qz - b.p.z;
    T ??= Math.sqrt((2 * (Math.hypot(dx, dz) * TAN - dy)) / g);
    b.v.set(dx / T, dy / T + 0.5 * g * T, dz / T); b.left = T;
  }
  function shoot() {
    const e = B.e = (S.p - spots[S.spot].at) / win(), a = Math.abs(e);   // in half-arcs: under 1 green, under 2 amber
    S.ph = 'air'; S.shots++;
    S.vy = 4.2;                                                          // a jump: the arms come up with it
    const long = 0.255 / (dir.x * SX + dir.z * SZ);                      // from the rim's centre to the board, along the shot
    B.step = a <= 1 ? 'swish' : a <= 2 ? 'rattle' : e > 0 ? 'board' : e > -5 ? 'front' : 'air';
    const off = B.step === 'swish' ? e * 0.07 : B.step === 'rattle' ? Math.sign(e) * 0.2 : B.step === 'board' ? long : B.step === 'front' ? -RR - 0.07 : -RR - 0.45;
    const up = B.step === 'rattle' || B.step === 'front' ? 0.11 : B.step === 'board' ? Math.min(0.75, 0.3 + (a - 2) * 0.06) : B.step === 'air' ? -0.3 : 0;
    lob(B, RIM.x + dir.x * off, RIM.y + up, RIM.z + dir.z * off);
    tell(B);
    audio.noise({ dur: 0.1, gain: 0.05, filter: 'bandpass', f: 900, q: 0.7 });
    txt.textContent = '';
  }
  const clank = () => { audio.tone({ type: 'triangle', f: 420, f1: 300, dur: 0.18, gain: 0.12, attack: 0.002 }); audio.tone({ type: 'sine', f: 1130, dur: 0.25, gain: 0.03, attack: 0.002 }); };
  const thud = (k) => audio.tone({ type: 'sine', f: 150, f1: 70, dur: 0.1, gain: 0.16 * k, attack: 0.003 });
  function contact(b) {   // the ball got where it was sent
    const k = b.step, dx = b.dx, dz = b.dz;
    b.left = 0; b.step = 'free';
    if (k === 'swish' || k === 'in') {
      b.v.set(dx * 0.5, -2.6, dz * 0.5);
      audio.noise({ dur: 0.22, gain: 0.13, filter: 'bandpass', f: 3200, f1: 1400, q: 0.8, attack: 0.01 });
      score(true, k === 'swish' ? 'Swish' : 'In off the rim');
    } else if (k === 'rattle') {
      clank();
      const good = G.rand() < 0.5, s = good ? 0 : Math.sign(b.e) * 0.42;
      b.step = good ? 'in' : 'out';
      lob(b, RIM.x + dx * s, RIM.y, RIM.z + dz * s, 0.46);
    } else if (k === 'out') score(false, 'Rattled out');
    else if (k === 'front') { clank(); b.v.set(-dx * 1.7, 2.4, -dz * 1.7); score(false, 'Short: hold longer'); }
    else if (k === 'board') {
      thud(1);
      const n = (b.v.x * SX + b.v.z * SZ) * 1.6;
      b.v.x = (b.v.x - n * SX) * 0.75; b.v.z = (b.v.z - n * SZ) * 0.75; b.v.y = 0.6;
      score(false, 'Long: let go sooner');
    } else score(false, 'Airball: hold longer');
    tell(b);
  }
  // A party sees each other's balls: where one is and how it moves, at the shot and after each contact. Between those it just falls.
  const tell = (b) => ctx.party?.send('hoop', [...b.p.toArray(), ...b.v.toArray(), b.gold ? 1 : 0]);
  ctx.party?.on('hoop', (from, n) => {
    if (!S.on || n.length !== 7 || !n.every((v, i) => Math.abs(v - [RIM.x, RIM.y, RIM.z, 0, 0, 0, 0][i]) < 25)) return;
    let b = mates.get(from);
    if (!b) { if (mates.size >= MATES) return; mates.set(from, b = balls[OWN + mates.size]); }
    const h = Math.hypot(n[3], n[5]) || 1;
    b.p.fromArray(n); b.v.fromArray(n, 3); b.dx = n[3] / h; b.dz = n[5] / h;
    b.live = true; b.step = 'free'; b.left = 0; b.until = ctx.time + 4;
    paint(balls.indexOf(b), n[6] > 0);
  });
  function score(good, say) {
    const s = spots[S.spot], pts = s.pts + (B.gold ? 1 : 0);
    if (good) {
      S.pts += pts; G.progress(S.pts); S.made++; S.run++; S.best = Math.max(S.best, S.run);
      if (S.run === 3) { G.sfx.fanfare(); txt.textContent = `${say} +${pts}. Gold ball!`; } else { G.sfx.gate(); txt.textContent = `${say} +${pts}`; }
    } else { S.run = 0; txt.textContent = say; }
    S.shot++; S.t = 0; S.ph = 'after';
    hud();
  }
  function moveBall(b, dt) {
    if (b.step === 'hand') return;
    const last = b.left > 0 && b.left <= dt, h = last ? b.left : dt;     // stop exactly at the contact
    b.p.addScaledVector(b.v, h); b.p.y -= 0.5 * g * h * h; b.v.y -= g * h; b.spin += h * 9;
    if (last) contact(b); else if (b.left > 0) b.left -= dt;
    if (b.p.y < FLOOR + BR && b.v.y < 0) {
      b.p.y = FLOOR + BR; b.v.y *= -0.72; b.v.x *= 0.8; b.v.z *= 0.8;
      if (b.v.y > 0.8) { if (!b.until) thud(Math.min(1, b.v.y / 5)); } else b.v.y = 0;
    }
  }
  function draw() {
    mesh.count = OWN + mates.size;
    for (let i = 0; i < mesh.count; i++) {
      const b = balls[i];
      mesh.setMatrixAt(i, b.live ? _m.compose(b.p, _q.setFromAxisAngle(AX.set(-b.dz, 0, b.dx), -b.spin), _s) : _m.makeScale(0, 0, 0));
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- start and end
  async function start() {
    if (!(await G.claim('Rooftop hoops', quit, { party: 'hoops' }))) return;
    if (A.mode !== 'walk') A.setMode('walk');
    if (!mesh) build();
    if (dribble) dribbleOff();
    Object.assign(S, { on: true, left: TIME, loop: 0, pts: 0, made: 0, shots: 0, run: 0, best: 0, hop: 0, vy: 0 });
    for (const b of balls) { b.live = false; b.step = 'hand'; }
    mates.clear(); layout(); G.progress(0);
    mesh.visible = true; el.hidden = false; ctx.castShadow(mesh);
    ctx.emit('ui:buttons', { owner: 'hoops', buttons: [{ action: 'jump', label: 'SHOOT' }, { action: 'slot1', hidden: true }, { action: 'transform', hidden: true }] });
    aimFrom(spots[0].x, spots[0].z);
    G.teleport(spots[0].x, spots[0].z, Math.atan2(dir.x, -dir.z), FLOOR);
    goTo(0); S.t = SLIDE;
    frameCam(1); ctx.camOverride = cam;
    // a shorter GO than the usual one: on upright phones the banner covers the ring
    G.countdown(3.2, () => ui.banner('GO!', '', 450), touch() ? 'Hold SHOOT, let go on the green' : 'Hold Space, let go on the green');
  }
  // A party: the four near spots in a drawn order, then half court, and a place beside the others' at each.
  function layout() {
    spots = SPOTS;
    if (!ctx.party?.playing) return;
    spots = SPOTS.slice(0, 4);
    for (let i = 3; i > 0; i--) { const k = Math.floor(G.rand() * (i + 1)); [spots[i], spots[k]] = [spots[k], spots[i]]; }
    const gap = Math.min(1, 6 / ctx.party.mine.members.length);
    spots = [...spots, SPOTS[4]].map((s) => ({ ...s, ...G.spot(s.x, s.z, Math.atan2(RIM.x - s.x, s.z - RIM.z), gap) }));
  }
  function end() {
    S.on = false; S.ph = '';
    mesh.visible = false; el.hidden = true; ctx.uncastShadow(mesh);
    if (ctx.camOverride === cam) ctx.camOverride = null;
    A.pos.y = FLOOR; A.vel.set(0, 0, 0); A.grounded = true;
    ctx.emit('ui:buttons', { owner: 'hoops', buttons: [] });
    ui.panel('hoops', null);
  }
  function quit() { end(); G.release(); }
  function finish() {
    end();
    G.sfx.fanfare();
    const none = !S.pts;   // solo a lost game, in a party last place with 0
    G.finish({ id: 'hoops', title: none ? 'Time! No points yet' : 'Time!', value: none && !ctx.party?.playing ? null : S.pts, best: none ? false : undefined, retry: start, lines: [{ k: 'Made', v: `${S.made} of ${S.shots}` }, { k: 'Best streak', v: S.best, hi: S.best >= 3 }] });
    gold = G.get('hoops').medal === 3;
  }
  let shown = -1;
  function hud() {
    const s = Math.ceil(Math.max(0, S.left));
    shown = s;
    ui.panel('hoops', `<div class="rb-k">Rooftop hoops</div><b style="font-size:22px${s <= 10 ? ';color:#FFD15C' : ''}">0:${String(s).padStart(2, '0')}</b><b style="font-size:22px;float:right;margin-left:16px">${S.pts}<span style="font-size:13px"> pt</span></b>
<div style="clear:both">${S.run >= 3 ? `Gold ball: ${S.run} straight` : `Streak ${S.run}/3`}</div>`);
  }

  // Over the shooter's right shoulder, with a longer lens further out: it only moves between spots, so the shot is easy
  // to read. k: how far along the slide from the last view (v0: yaw, distance to the rim) to this one.
  const v0 = { yaw: 0, d: 4 };
  function frameCam(k) {
    const turn = Math.atan2(dir.x, -dir.z) - v0.yaw, yaw = v0.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * k, d = v0.d + (dir.d - v0.d) * k;
    if (k === 1) { v0.yaw = yaw; v0.d = d; }
    const tall = ctx.camera.aspect < 1, dx = Math.sin(yaw), dz = -Math.cos(yaw), side = tall ? 0.4 : 0.8, back = 2.7 + 0.3 * (d - 4), y = FLOOR + 2.2, f = d * 0.7;
    cam.pos.set(A.pos.x - dx * back - dz * side, y, A.pos.z - dz * back + dx * side);
    cam.look.set(A.pos.x + dx * f, y + (f + back) * 0.065, A.pos.z + dz * f);
    const fov = (54 - 2 * (d - 4)) * (tall ? 1.3 : 1);
    if (Math.abs(ctx.camera.fov - fov) > 0.05) { ctx.camera.fov = fov; ctx.camera.updateProjectionMatrix(); }
  }
  let dribble = false, gold = G.get('hoops').medal === 3, t4 = 0;

  function update(dt) {
    if (!G.live) return;
    if (!S.on) { if (gold) roam(dt); return; }
    if (A.mode !== 'walk') { quit(); return; }
    const s = spots[S.spot], go = G.counting <= 0, held = input.held('jump') || input.held('fire');
    S.t += dt;
    if (go) {
      const was = S.left;
      S.left -= dt;
      if (Math.ceil(S.left) !== shown) hud();
      if ((was > 10 && S.left <= 10) || (S.left > 0 && S.left < 3 && Math.ceil(was) !== Math.ceil(S.left))) G.sfx.beep(880);
      if (S.left <= 0 && S.ph !== 'air') { if (S.ph !== 'after' || S.t > 0.7) { finish(); return; } }
    }
    let k = 1;
    if (S.ph === 'slide') { k = Math.min(1, S.t / SLIDE); if (k === 1 && S.left > 0) ready(); }
    else if (S.ph === 'ready') { if (go && held && S.t > 0.08) { S.ph = 'charge'; S.t = 0; } }
    else if (S.ph === 'charge') {
      const q = (S.t / FILL) % 2;
      S.p = q < 1 ? q : 2 - q;
      fill.setAttribute('stroke-dasharray', `${S.p.toFixed(3)} 1`);
      if (!held) { if (S.t < 0.1) S.ph = 'ready'; else shoot(); }
    } else if (S.ph === 'after' && S.t > 0.35 && S.left > 0) {
      if (S.shot < s.n) ready();
      else { if (S.spot === spots.length - 1) S.loop++; goTo((S.spot + 1) % spots.length); }
    }
    // the walk mode has moved us already: back to the spot (a slide between spots), the jump shot on top
    if (S.vy || S.hop > 0) { S.hop += S.vy * dt; S.vy -= 14 * dt; if (S.hop <= 0) S.hop = S.vy = 0; }
    const e = ease(k), run = k < 1 ? Math.min(6, Math.hypot(s.x - from.x, s.z - from.z) / SLIDE) : 0;
    A.pos.set(from.x + (s.x - from.x) * e, FLOOR + S.hop, from.z + (s.z - from.z) * e);
    if (k === 1) from.set(s.x, FLOOR, s.z);
    A.yaw = A.camYaw = Math.atan2(dir.x, -dir.z); A.camPitch = -0.1;
    A.grounded = !(S.hop > 0); A.vel.set(dir.x * run, S.vy, dir.z * run);
    if (B.step === 'hand' && B.live) {   // in the hands, up over the head as the ring fills
      const h = S.ph === 'charge' ? Math.min(1, S.t / 0.35) : 0;
      B.p.set(A.pos.x + dir.x * 0.36, FLOOR + HOLD + (RELEASE - HOLD) * ease(h), A.pos.z + dir.z * 0.36);
    }
    for (const b of balls) if (b.live) { moveBall(b, dt); if (b.until < ctx.time) b.live = false; }
    draw();
    frameCam(e);
    if (S.ph === 'ready' || S.ph === 'charge') {   // the ring sits where the ball is let go
      _p.set(A.pos.x + dir.x * 0.36, FLOOR + RELEASE - 0.05, A.pos.z + dir.z * 0.36).project(ctx.camera);
      el.style.transform = `translate(${((_p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - _p.y) / 2 * innerHeight).toFixed(1)}px)`;
    }
    el.firstChild.style.visibility = S.ph === 'ready' || S.ph === 'charge' ? '' : 'hidden';
  }

  // ---------------------------------------------------------------- the gold ball, to bounce on either court
  const onCourt = () => {
    const x = A.pos.x - OX, z = A.pos.z - OZ, s = x * SX + z * SZ, t = -x * SZ + z * SX;
    return !ctx.activity && A.mode === 'walk' && Math.abs(A.pos.y - FLOOR) < 1.5 && Math.abs(s) < 17.5 && t > 24 && t < 82;
  };
  function dribbleOff() { dribble = false; if (mesh) { mesh.visible = false; ctx.uncastShadow(mesh); } ctx.emit('ui:buttons', { owner: 'hoops', buttons: [] }); }
  function roam(dt) {
    if ((t4 += dt) > 0.25) {
      t4 = 0;
      const on = onCourt();
      if (on && !dribble) { dribble = true; if (!mesh) build(); mates.clear(); for (const b of balls) b.live = false; mesh.visible = true; ctx.castShadow(mesh); paint(0, true); draw(); ctx.emit('ui:buttons', { owner: 'hoops', buttons: [{ action: 'fire', label: 'BOUNCE' }] }); } else if (!on && dribble) dribbleOff();
    }
    if (!dribble) return;
    const b = balls[0], on = input.held('fire');
    if (!on && !b.live) return;
    if (on) {
      if (!b.live) { b.live = true; b.spin = 0; }
      const was = b.spin, sx = Math.sin(A.yaw), cz = -Math.cos(A.yaw);
      b.spin += dt / 0.62;
      if (Math.floor(b.spin + 0.5) !== Math.floor(was + 0.5)) thud(0.7);
      const u = (b.spin % 1) * 2 - 1;   // down at the half beat
      b.p.set(A.pos.x + sx * 0.4 - cz * 0.32, A.pos.y + BR + 0.75 * (1 - (1 - Math.abs(u)) ** 2), A.pos.z + cz * 0.4 + sx * 0.32);
      b.dx = sx; b.dz = cz;
    } else b.live = false;
    draw();
  }

  G.register({
    id: 'hoops', title: 'Rooftop hoops', x: 365.1, z: 4.3, y: FLOOR, range: 70, unit: 'pt', pin: 'Rooftop hoops',
    medals: { gold: 55, silver: 35, bronze: 15 }, hint: 'North court on Peters Parking Deck, up the stairs from Brittain Drive',
    pins: [{ x: 397.1, z: 36.2, pin: 'Hoops: stairs from Brittain' }],
  });
  G.party({ id: 'hoops', title: 'Rooftop hoops', unit: 'pt', start: () => start() });
  ctx.interact.add({ id: 'hoops:start', pos: new THREE.Vector3(365.1, FLOOR, 4.3), r: 2.5, label: 'Shoot around, 60 seconds', when: () => A.mode === 'walk' && !ctx.activity, use: start });
  ctx.interact.add({ id: 'hoops:up', pos: new THREE.Vector3(397.1, ctx.heightAt(397.1, 36.2), 36.2), r: 3, label: 'Up to the court', when: () => A.mode === 'walk' && !ctx.activity, use: () => G.teleport(365.1, 4.3, A.yaw, FLOOR) });   // the pin at the stairs
  ctx.hoops = { start, state: () => ({ ...S, at: spots[S.spot].at, spots, mates: [...mates.values()].map((b) => ({ live: b.live, p: b.p.toArray() })), win: win(), fill: FILL, step: B.step, ball: B.p.toArray() }) };
  return { update };
}
