// Pi Mile 3:14: how far can you run in three minutes fourteen (games-10). Game id pi.
// The Pi Mile is Tech's road race, run since the early 1970s; gold discs mark the 3.14 mile Tyler Brown Pi Mile Trail.
// You run Ferst Drive north from the CRC crosswalk, the published start and direction of the race; the rest of the line
// just follows Ferst to Fowler Street. Sprinting empties a stamina bar, jogging fills it, downhill is cheap. An empty
// bar leaves you winded (slow, half the refill), so just holding sprint loses to pacing it. A disc every twentieth of
// 3.14 km, right and left in turn, gives some back.
// The discs (one instanced call, under 1,000 triangles) are built at the first run and hidden after each.
// ctx.pi = { start, state, ... } is for tests.

// The centreline of Ferst Drive, then Fowler Street south (data/world.json).
const ROUTE = [[-483.9, -69], [-482.8, -85.4], [-478.5, -154.1], [-477.7, -168], [-470.5, -284.1], [-469.5, -295.8], [-464.9, -314.7], [-459.4, -329.2],
  [-450.1, -345], [-443.7, -352.8], [-431.5, -364.8], [-413.9, -378], [-389.8, -397], [-374.2, -408.3], [-359.1, -416.1], [-346.8, -419.8], [-334.8, -422.3],
  [-322.6, -423.2], [-309.5, -423.5], [-284.8, -421.7], [-260.4, -416.9], [-214.9, -405.3], [-191.8, -400.7], [-171.3, -399.6], [-49.5, -397.2],
  [18.9, -396.7], [46.7, -395.9], [66.9, -392.2], [83.1, -386.2], [102.1, -376], [114.4, -367.5], [124.3, -359.6], [132.5, -350.2], [145.1, -329.6],
  [177.2, -270.8], [183.3, -264.5], [190.7, -259.8], [202.3, -254.3], [211.9, -253.3], [280, -251.8], [341.9, -250.9], [341.4, -200.7], [340.6, -140.1]];
const TIME = 194, STEP = 50 * Math.PI, SIDE = 4, REACH = 1.5;        // s; m between discs; m off the centreline; m to take one
const DRAIN = 4, FILL = 5, DISC = 12, WINDED = 4, OFF = 25, OFF_T = 5;   // stamina per second, per disc; s; m off the route for s
// player.js: what it multiplies (walk, touch jog, sprint), and what a run wants. Keys have no jog, so walking becomes one.
const WALK_V = 1.6, JOG_V = 3.6, RUN_V = 6, TIRED_V = 2.6;

export async function init(ctx) {
  const { THREE, ui, input, look, games: G } = ctx, A = ctx.avatar, clamp = THREE.MathUtils.clamp;
  const P = G.path(ROUTE, 1e9), o = {}, N = Math.floor(P.len / STEP);
  const S = { on: false, t: 0, s: 0, far: 0, side: 0, st: 100, winded: 0, off: 0, got: 0, next: 1, y: 0, down: false };   // s, far: metres along the route
  const touch = () => ctx.isTouch || input.state.touch;
  const start0 = G.at(P, 0, {}), yaw0 = Math.atan2(start0.dx, -start0.dz);
  const discAt = (k) => { G.at(P, k * STEP, o); const d = k % 2 ? SIDE : -SIDE; o.x -= o.dz * d; o.z += o.dx * d; return o; };   // right first
  const jog = { get speedMul() { const run = input.held('sprint'); return (S.winded > 0 ? TIRED_V : run ? RUN_V : JOG_V) / (run ? RUN_V : touch() ? JOG_V : WALK_V); } };

  const MEDALS = { gold: 1000, silver: 930, bronze: 800 };
  G.register({
    id: 'pi', title: 'Pi Mile 3:14', pin: 'Pi Mile', x: start0.x, z: start0.z, range: 300, unit: 'm', medals: MEDALS,
    hint: 'On foot at the CRC crosswalk on Ferst Drive',
  });
  G.party({ id: 'pi', title: 'Pi Mile', unit: 'm', start: () => start() });
  ctx.interact.add({
    id: 'pi:start', pos: new THREE.Vector3(start0.x, ctx.heightAt(start0.x, start0.z), start0.z), r: 3, get label() { return `Run the Pi Mile 3:14 · ${G.targets('pi')}`; },
    when: () => A.mode === 'walk' && !ctx.activity, use: () => start(),
  });

  // ---------------------------------------------------------------- the discs
  let discs = null;
  const gold = look.lin(look.GT.buzz), dim = look.lin('#8FA3B8');
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function buildDiscs() {   // a gold coin at chest height, a navy pi on the side the runner sees
    const part = (g, hex) => {
      g = g.toNonIndexed(); g.deleteAttribute('uv');
      const c = look.lin(hex), a = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }
      return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    };
    const bar = (w, h, x, y) => part(new THREE.BoxGeometry(w, h, 0.05).translate(x, y, 0.06), look.GT.navy);
    const geo = ctx.utils.mergeGeometries([part(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 20).rotateX(Math.PI / 2), look.GT.buzz), bar(0.6, 0.11, 0, 0.2), bar(0.11, 0.45, -0.14, -0.05), bar(0.11, 0.45, 0.16, -0.05)]);
    discs = new THREE.InstancedMesh(geo, look.litMaterial({ vertexColors: true, fragmentMain: 'emissive = vColor * (0.35 + 0.6 * uNight);' }), N);
    discs.name = 'pi:discs'; discs.frustumCulled = false;
    ctx.scene.add(discs);
  }
  function setDisc(k, on) {
    discAt(k);
    _q.setFromAxisAngle(UP, -Math.atan2(o.dx, -o.dz));
    discs.setMatrixAt(k - 1, _m.compose(_p.set(o.x, ctx.heightAt(o.x, o.z) + 1.25, o.z), _q, _s.setScalar(on ? 1 : 0)));
    discs.instanceMatrix.needsUpdate = true;
  }
  function showNext() {   // an arch over the road at the next two discs, a pin on the next one
    const list = [];
    for (let k = S.next; k <= Math.min(N, S.next + 1); k++) { G.at(P, k * STEP, o); list.push([o.x, o.z, Math.atan2(o.dx, -o.dz), 6, k === S.next ? gold : dim]); }
    ctx.traditions?.setGates(list);
    if (S.next > N) { ctx.markers.delete('pi:disc'); return; }
    discAt(S.next);
    ctx.markers.set('pi:disc', { x: o.x, z: o.z, label: 'π disc', color: look.GT.buzz, kind: 'pin' });
  }

  // ---------------------------------------------------------------- a run
  async function start() {
    if (S.on) return;
    if (A.mode !== 'walk') A.setMode('walk');
    if (!(await G.claim('Pi Mile', () => end(), { timed: true, party: 'pi' }))) return;
    S.at = G.spot(start0.x, start0.z, yaw0);
    G.teleport(S.at.x, S.at.z, yaw0);
    Object.assign(S, { on: true, t: TIME, s: 0, far: 0, side: 0, st: 100, winded: 0, off: 0, got: 0, next: 1, y: ctx.heightAt(start0.x, start0.z), down: false });
    if (!discs) buildDiscs();
    discs.visible = true;
    for (let k = 1; k <= N; k++) setDisc(k, true);
    showNext();
    const best = G.get('pi').best;
    if (best) { G.at(P, best, o); ctx.markers.set('pi:best', { x: o.x, z: o.z, label: `Your best, ${best} m`, color: '#BBE6F2', kind: 'pin' }); }
    A.buffs.set('pi', jog);
    ctx.emit('ui:buttons', { owner: 'pi', buttons: [{ action: 'transform', hidden: true }, { action: 'slot1', hidden: true }] });
    ui.banner('PI MILE 3:14', touch() ? 'Stick past the ring sprints. Ease off to recover.' : 'Shift sprints and drains stamina. Jog to recover.', 3600);
    G.countdown(4.2, null, 'How far in 3:14?');
  }

  // why: 'time', 'off' (left the route), 'foot' (changed mode); none: quit, no card
  function end(why) {
    if (!S.on) return;
    S.on = false;
    A.buffs.delete('pi');
    ctx.traditions?.setGates([]);
    ctx.markers.delete('pi:disc'); ctx.markers.delete('pi:best');
    discs.visible = false;
    ui.panel('pi', null);
    ctx.emit('ui:buttons', { owner: 'pi', buttons: [] });
    G.release();
    if (!why) return;
    const m = Math.floor(S.far), done = why === 'time', lines = [{ k: 'Pi discs', v: `${S.got} of ${S.next - 1}` }];
    if (done) {
      ctx.traditions?.whistle(); G.sfx.fanfare();
      ctx.traditions?.confetti(A.pos.x, A.pos.y + 2.5, A.pos.z);
      lines.push({ k: 'Average', v: `${(m / TIME).toFixed(2)} m/s` }, { k: 'Of 3.14 miles', v: `${Math.round(m / 50.53)}%` });   // 3.14 miles = 5,053 m
      if (m >= MEDALS.gold) lines.push({ k: 'Race bib', v: 'No. 314', hi: true });
    } else lines.push({ k: 'Got to', v: `${m} m` });
    G.finish({ id: 'pi', title: done ? 'Time! 3:14' : why === 'off' ? 'Off the route' : 'On foot only', value: done ? m : undefined, lines, retry: start });
  }

  // Where the runner is along the route: the nearest point on it within 40 m of the last one.
  function locate() {
    const x = A.pos.x, z = A.pos.z, L = P.L, R = P.pts;
    let bd = Infinity, bs = S.s, side = 0;
    for (let i = 1; i < L.length; i++) {
      if (L[i] < S.s - 40 || L[i - 1] > S.s + 40) continue;
      const ax = R[i - 1][0], az = R[i - 1][1], dx = R[i][0] - ax, dz = R[i][1] - az, l = L[i] - L[i - 1];
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (l * l), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < bd) { bd = d; bs = L[i - 1] + l * t; side = d; }
    }
    S.s = bs; S.side = side;
  }

  function hud() {
    const pace = Math.round(S.far - ((TIME - S.t) / TIME) * MEDALS.gold), c = S.winded > 0 || S.st < 20 ? '#FF6B5A' : look.GT.buzz;
    ui.panel('pi', `<div class="rb-k">Pi Mile</div><b style="font-size:22px">${G.fmt(Math.max(0, S.t))} <span style="float:right;margin-left:10px">${Math.floor(S.far)} m</span></b>
<div>${S.off > 0 ? 'Back to Ferst Drive!' : `Gold pace ${pace < 0 ? '−' : '+'}${Math.abs(pace)} m`}</div>
<div style="height:8px;margin-top:6px;background:rgba(255,255,255,.18)" role="img" aria-label="Stamina ${Math.round(S.st)}"><div style="height:100%;width:${Math.round(S.st)}%;background:${c}"></div></div>
<div>${S.winded > 0 ? 'Winded!' : 'Stamina'}${S.down ? ' · downhill' : ''}</div>`);
  }

  let t10 = 0;
  function update(dt) {
    if (!S.on || !G.live) return;
    if (A.mode !== 'walk') { end('foot'); return; }
    if (G.counting > 0) { A.pos.x = S.at.x; A.pos.z = S.at.z; A.vel.set(0, 0, 0); return; }
    const v = Math.hypot(A.vel.x, A.vel.z), running = v > JOG_V + 0.5;
    S.t -= dt;
    locate();
    if (S.side < OFF) S.far = Math.max(S.far, S.s);
    G.progress(S.far);
    if (S.t <= 0) { end('time'); return; }
    if (S.side > OFF) { if ((S.off += dt) > OFF_T) { end('off'); return; } } else S.off = 0;
    S.winded = Math.max(0, S.winded - dt);
    S.st = clamp(S.st + (running ? (S.down ? -DRAIN / 2 : -DRAIN) : S.winded > 0 ? FILL / 2 : FILL) * dt, 0, 100);
    if (S.st <= 0 && !(S.winded > 0)) { S.winded = WINDED; G.sfx.beep(220, 0.3); }
    if (S.next <= N) {
      discAt(S.next);
      const hit = Math.hypot(A.pos.x - o.x, A.pos.z - o.z) < REACH;
      if (hit) { S.got++; S.st = Math.min(100, S.st + DISC); setDisc(S.next, false); G.sfx.gate(); }
      if (hit || S.s > S.next * STEP + 4) { S.next++; showNext(); }
    }
    if ((t10 += dt) > 0.1) {
      const y = ctx.heightAt(A.pos.x, A.pos.z);
      S.down = v > 1 && (y - S.y) / (v * t10) < -0.015;   // the slope over the last tenth of a second
      S.y = y; t10 = 0; hud();
    }
  }

  ctx.pi = { start, state: () => ({ ...S }), P, STEP, N, discAt: (k) => ({ ...discAt(k) }) };
  return { update };
}
