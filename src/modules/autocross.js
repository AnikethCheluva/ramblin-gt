// SCC autocross (games-8): a cone course round the Student Competition Center for the seven team cars, scored like a
// student formula event: +2 s a cone, +20 s a missed gate, two runs, the faster one counts. One game id per car: ax_<key>.
//
// Course (about 270 m): down the east lot, left round the corner of the building, a four-cone slalom west along the north
// wall, a wide turn round the light pole and a four-cone slalom back. Every bend is on a radius of 11.5 m or more: the solar
// car and the LYRIQ need 9 to 10 m at walking pace. (On the 4 m hairpin of the first draft the solar car circled for ever;
// the kart and the LYRIQ stopped at its finish only because they ran into the cars that had finished before them, so the
// course is cleared before every entry.)
//
// Nothing exists until the first entry: the cones are one instanced mesh, hidden between games.
// Party ('ax'): everyone drives the car the host picked, side by side off the line. Who has not collected it gets it for the round.
import * as THREE from 'three';

const PI = Math.PI, START = { x: -730, z: -1300, yaw: 0 }, MID = { x: -770, z: -1370 };
const W = PI * 1.5, E = PI / 2;   // headings
// Gates in order: [x, z, heading, width]. A slalom cone [x, z, heading, side] has one post; side (-1 left, 1 right of the
// heading) is where the car goes past it.
const GATE = 6, G0 = (x, z, yaw) => ({ x, z, yaw }), SL = (x, z, yaw, side) => ({ x: x + Math.cos(yaw) * side * 3, z: z + Math.sin(yaw) * side * 3, yaw, post: [x, z] });
const CORNER = { x: -745, z: -1377, r: 15 }, TURN = { x: -816, z: -1398, r: 11.5 };
const COURSE = [
  G0(-730, -1328, 0), G0(-730, -1358, 0), G0(CORNER.x + CORNER.r * Math.SQRT1_2, CORNER.z - CORNER.r * Math.SQRT1_2, -PI / 4),
  SL(-760, -1388, W, 1), SL(-775, -1388, W, -1), SL(-790, -1388, W, 1), SL(-805, -1388, W, -1),
  G0(TURN.x - TURN.r, TURN.z, 0), G0(TURN.x, TURN.z - TURN.r, E),
  SL(-801, -1407.5, E, -1), SL(-787, -1407.5, E, 1), SL(-773, -1407.5, E, -1), SL(-759, -1407.5, E, 1),
  G0(-741, -1406, E),
];
const CARS = ['kart', 'gtm', 'hytech'];   // a party's cars, easy to fast
const CONE_S = 2, MISS_S = 20, LIMIT = 120, RUNS = 2, CONE_R = 0.17;

// Seconds without penalties of a plain test driver that steers at the next gate. Gold x 1.10, silver x 1.25, bronze x 1.5.
const BOT = { wreckracing: 28.7, solar: 37.4, hytech: 23.9, gtm: 25.2, baja: 29, ecocar: 34.2, kart: 30.5 };

export async function init(ctx) {
  const G = ctx.games, V = ctx.teamVehicles, T = ctx.traditions, A = ctx.avatar, { ui } = ctx, GT = ctx.look.GT;
  if (!G || !V) return;
  const gold = ctx.look.lin(GT.buzz), dim = gold.clone().multiplyScalar(0.35), white = new THREE.Color(0.9, 0.9, 0.9);
  const ids = V.list.map((d) => `ax_${d.key}`), allow = V.list.map((d) => `veh:${d.key}`);
  const carOf = () => (A.mode.startsWith('veh:') ? A.mode.slice(4) : null);
  V.list.forEach((d, i) => {
    const t = BOT[d.key], r = (k) => Math.round(t * k * 10) / 10;
    G.register({
      id: ids[i], key: 'game:ax', title: `Autocross · ${d.short}`, pin: 'SCC autocross', x: START.x, z: START.z, unit: 's', lowerIsBetter: true,
      medals: { gold: r(1.1), silver: r(1.25), bronze: r(1.5) }, hint: 'In a team car on the east lot of the SCC, 14th St',
      range: i ? 0 : 300, when: () => A.mode === 'walk' || !!carOf(),
    });
  });
  const reward = () => { V.gold = ids.every((id) => G.get(id).medal > 0); };
  reward();

  // ---------------------------------------------------------------- cones
  const cones = [];   // { x, z (standing), px, pz, py, yaw, tip, vx, vz, down }
  let mesh = null;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), p3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  function build() {
    const add = (x, z) => cones.push({ x, z, y: ctx.collide.groundAt(x, z, ctx.heightAt(x, z) + 1), px: x, pz: z, yaw: 0, tip: 0, vx: 0, vz: 0, down: false });
    const pair = (g) => { for (const s of [-1, 1]) add(g.x + Math.cos(g.yaw) * s * GATE / 2, g.z + Math.sin(g.yaw) * s * GATE / 2); };
    pair(START);
    for (const g of COURSE) if (g.post) add(...g.post); else pair(g);
    const ring = (c, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; add(c.x + Math.sin(a) * r, c.z - Math.cos(a) * r); } };   // compass angles
    ring(CORNER, 11.6, E, PI / 8, 2); ring(CORNER, 18.4, E, 0, 5);
    ring(TURN, 8, -PI * 0.9, -PI * 0.1, 5); ring(TURN, 15, -PI * 0.92, -PI * 0.58, 4); ring(TURN, 15, -PI * 0.42, -PI * 0.08, 4);
    for (let z = START.z - 14; z > -1356; z -= 14) if (Math.abs(z + 1328) > 4) pair({ x: START.x, z, yaw: 0 });
    // body and white collar (cylinder bands), square foot
    const part = (g, hex) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const n = g.attributes.position.count, c = ctx.look.linV(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.x, c.y, c.z], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const band = (r0, r1, y0, y1, hex) => part(new THREE.CylinderGeometry(r1, r0, y1 - y0, 8, 1, true).translate(0, (y0 + y1) / 2, 0), hex);
    const geo = ctx.utils.mergeGeometries([
      part(new THREE.BoxGeometry(0.34, 0.03, 0.34).translate(0, 0.015, 0), '#D9541A'), band(0.13, 0.085, 0.03, 0.2, '#F26A21'), band(0.087, 0.06, 0.2, 0.31, '#F2F2EE'), band(0.06, 0.025, 0.31, 0.46, '#F26A21'),
    ]);
    mesh = new THREE.InstancedMesh(geo, ctx.look.litMaterial({ vertexColors: true, side: THREE.DoubleSide }), cones.length);
    mesh.name = 'autocross:cones'; mesh.visible = false;
    cones.forEach(place);
    mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 12;   // a cone knocked away stays inside
    ctx.castShadow(mesh);
    ctx.addLayer('autocross', mesh);
  }
  function place(c, i) {
    q.setFromEuler(eul.set(-c.tip, -c.yaw, 0));   // tips over along yaw
    mesh.setMatrixAt(i, m4.compose(p3.set(c.px, c.y + 0.12 * Math.sin(c.tip), c.pz), q, one));
    mesh.instanceMatrix.needsUpdate = true;
  }
  function resetCones() { cones.forEach((c, i) => { if (!c.down) return; Object.assign(c, { px: c.x, pz: c.z, yaw: 0, tip: 0, vx: 0, vz: 0, down: false }); place(c, i); }); }
  function cornerCones(S, dt) {   // the car's outline against every standing cone, and the flight of the fallen ones
    const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), d = S.d;
    let hit = 0;
    for (let i = 0; i < cones.length; i++) {
      const c = cones[i];
      if (!c.down) {
        const dx = c.x - S.x, dz = c.z - S.z, f = dx * fx + dz * fz, r = dz * fx - dx * fz;
        if (f > d.len[0] + CONE_R || f < -d.len[1] - CONE_R || Math.abs(r) > d.hw + CONE_R) continue;
        c.down = true; hit++;
        const v = Math.hypot(S.vx, S.vz) || 1, k = Math.min(v, 14) * 0.8;
        c.vx = (S.vx / v) * k - fz * Math.sign(r) * 1.5; c.vz = (S.vz / v) * k + fx * Math.sign(r) * 1.5;
        c.yaw = Math.atan2(c.vx, -c.vz);
      } else if (c.vx || c.vz) {
        c.tip = Math.min(PI / 2, c.tip + 9 * dt);
        c.px += c.vx * dt; c.pz += c.vz * dt;
        const k = Math.exp(-2.5 * dt); c.vx *= k; c.vz *= k;
        if (Math.hypot(c.vx, c.vz) < 0.2 && c.tip >= PI / 2) c.vx = c.vz = 0;
        place(c, i);
      }
    }
    return hit;
  }

  // ---------------------------------------------------------------- one entry: two runs
  const ax = { on: false, key: null, run: 0, t: 0, next: 0, hits: 0, miss: 0, runs: [], rest: 0, px: 0, pz: 0, party: false, lent: false, at: START };
  const car = () => V.state(ax.key);
  const total = (r) => r.t + r.hits * CONE_S + r.miss * MISS_S;
  const penalties = (r) => [r.hits && `${r.hits} cone${r.hits > 1 ? 's' : ''}`, r.miss && `${r.miss} gate${r.miss > 1 ? 's' : ''} missed`].filter(Boolean).join(', ') || 'clean';
  function showGates() {
    const L = [];
    for (const k of [ax.next, ax.next + 1]) { const g = COURSE[k]; if (g) L.push([g.x, g.z, g.yaw, GATE / 2, k === COURSE.length - 1 ? white : k === ax.next ? gold : dim]); }
    T?.setGates(L);
    const g = COURSE[ax.next];
    if (g) ctx.markers.set('ax:next', { x: g.x, z: g.z, label: ax.next === COURSE.length - 1 ? 'Finish' : `Gate ${ax.next + 1}`, color: GT.gold, kind: 'pin' });
  }
  const shared = CARS.map((k) => V.list.findIndex((d) => d.key === k));
  G.party({
    id: 'ax', title: 'SCC autocross', unit: 's', lowerIsBetter: true, options: shared.map((i) => ({ label: `${V.list[i].team} ${V.list[i].short}`, value: i })),
    start: ({ opts }) => start(V.list[shared.includes(opts) ? opts : shared[0]].key),
  });
  // lend: the party's car. again: a retry, which does not ask about a party.
  async function start(lend, again) {
    if (!lend && !again && ctx.party && !(await ctx.party.ask('ax'))) return;
    let key = lend || carOf();
    if (!key) {   // on foot: bring one of your cars to the line
      const mine = V.list.filter((d) => V.got.has(d.key));
      if (!mine.length) { ui.toast('Collect a team car first: they stand in front of the SCC.', 3600); return; }
      key = await ui.choose('Autocross: which car?', mine.map((d) => { const b = G.get(`ax_${d.key}`).best; return { label: `${d.team} ${d.short}${b == null ? '' : ` · best ${G.fmt(b)}`}`, value: d.key }; }));
      if (!key || A.mode !== 'walk') return;
    }
    if (!(await G.claim('Autocross', stop, { allow: lend ? [`veh:${key}`] : allow, reset: () => { if (ax.on && !ax.rest) if (ax.party) back(); else line(); } }))) return;
    const lent = !!lend && !V.got.has(key);
    if (lent) V.got.add(key);   // only for pick(): it is not saved and not collected
    if (A.mode !== `veh:${key}`) V.pick(key);
    if (lent) V.got.delete(key);
    if (A.mode !== `veh:${key}`) { G.release(); return; }
    Object.assign(ax, { party: !!lend, lent, at: START });
    if (lend) {   // the lanes fit between the cones of the start line
      const side = Math.ceil((ctx.party.mine.members.length - 1) / 2) || 1;
      ax.at = G.spot(START.x, START.z, START.yaw, 1.8 / side);
    }
    if (!mesh) build();
    mesh.visible = true;
    ctx.emit('ui:buttons', { owner: 'ax', buttons: [{ action: 'reset', label: lend ? 'BACK' : 'REDO' }] });
    entry(key);
  }
  function entry(key) {
    Object.assign(ax, { on: true, key, run: 1, runs: [] });
    G.progress(0);
    V.home(MID.x, MID.z, 90);   // cars left on the course by earlier entries go back to their bays
    const w = ctx.wreck, h = ctx.anchors.wreckHome;
    if (w && h && Math.hypot(w.pos.x - MID.x, w.pos.z - MID.z) < 90) w.park(h.pos, h.yaw);
    line();
  }
  function line() {   // to the start line for the current run
    Object.assign(ax, { t: 0, next: 0, hits: 0, miss: 0, rest: 0 });
    resetCones();
    G.teleport(ax.at.x, ax.at.z, START.yaw);
    ax.px = ax.at.x; ax.pz = ax.at.z;
    showGates();
    G.countdown(3.4, null, `Run ${ax.run} of ${RUNS} · cone +${CONE_S} s, gate +${MISS_S} s`);
  }
  function back() {   // a party's clock goes on: the car returns to the last gate
    if (G.counting > 0) return;
    const g = ax.next ? COURSE[ax.next - 1] : ax.at;
    G.teleport(g.x, g.z, g.yaw ?? START.yaw);
    ax.px = g.x; ax.pz = g.z;
  }
  function clear() {
    ax.on = false;
    if (ax.lent) {   // the borrowed car goes back to its bay
      ax.lent = false;
      const S = car();
      if (carOf() === ax.key) A.setMode('walk');
      V.home(S.x, S.z, 0.5);
    }
    if (mesh) mesh.visible = false;
    T?.setGates([]); ctx.markers.delete('ax:next'); ui.panel('ax', null);
    ctx.emit('ui:buttons', { owner: 'ax', buttons: [] });
  }
  function stop() { clear(); G.release(); }
  function endRun(done) {
    ax.runs.push({ t: ax.t, hits: ax.hits, miss: ax.miss, done });
    const r = ax.runs[ax.runs.length - 1];
    if (done) { G.sfx.fanfare(); T?.confetti(A.pos.x, A.pos.y + 2, A.pos.z, 40); }
    if (ax.run < RUNS) {
      ax.rest = 3; T?.setGates([]); ctx.markers.delete('ax:next');
      ui.banner(done ? G.fmt(total(r)) : 'Out of time', `${done ? `Run 1 · ${penalties(r)}` : `Run 1 · over ${G.fmt(LIMIT)}`}. Back to the line for run 2.`, 2800);
      return;
    }
    const ok = ax.runs.filter((x) => x.done).sort((a, b) => total(a) - total(b)), d = car().d, id = `ax_${ax.key}`, best = ok[0];
    clear();
    const had = ids.filter((x) => G.get(x).medal > 0), val = best ? total(best) : null;
    const n = had.length + (val != null && !had.includes(id) && val <= G.list().find((g) => g.id === id).medals.bronze ? 1 : 0);
    G.finish({
      id, title: `${d.team} ${d.short}`, value: val, retry: () => start(null, true),
      lines: [
        ...ax.runs.map((x, i) => ({ k: `Run ${i + 1}`, v: x.done ? `${G.fmt(total(x))} · ${penalties(x)}` : 'Did not finish', hi: x === best })),
        { k: 'Cars with a medal', v: `${n} of ${ids.length}` },
      ],
    });
    reward();
    if (n === ids.length && had.length < n) ui.toast('All seven cars have a medal: gold lettering for the whole team row.', 5000);
  }
  function gates(S) {   // crossed the next gate's plane, or the one after it through its opening?
    for (let k = ax.next; k < Math.min(ax.next + 2, COURSE.length); k++) {
      const g = COURSE[k], fx = Math.sin(g.yaw), fz = -Math.cos(g.yaw), d0 = (ax.px - g.x) * fx + (ax.pz - g.z) * fz, d1 = (S.x - g.x) * fx + (S.z - g.z) * fz;
      if (!(d0 < 0 && d1 >= 0)) continue;
      const lat = Math.abs((S.z - g.z) * fx - (S.x - g.x) * fz), inside = lat <= GATE / 2;
      if (lat > 13 || (k > ax.next && !inside)) continue;
      const missed = k - ax.next + (inside ? 0 : 1);
      if (missed) { ax.miss += missed; ui.toast(`Gate missed: +${missed * MISS_S} s`, 1800); ctx.audio.tone({ type: 'square', f: 200, f1: 120, dur: 0.3, gain: 0.05, attack: 0.01 }); } else G.sfx.gate();
      ax.next = k + 1; G.progress((ax.run - 1 + ax.next / COURSE.length) / RUNS);
      if (ax.next >= COURSE.length) endRun(true); else showGates();
      return;
    }
  }
  let hudT = 0;
  function hud() {
    const best = G.get(`ax_${ax.key}`).best;
    ui.panel('ax', `<div class="rb-k">Autocross · Run ${ax.run}/${RUNS}</div><b style="font-size:22px">${G.fmt(ax.t + ax.hits * CONE_S + ax.miss * MISS_S)}</b>
<div>Cones ${ax.hits}${ax.hits ? ` · +${ax.hits * CONE_S} s` : ''}${ax.miss ? ` · Missed ${ax.miss}` : ''}</div><div>Gate ${Math.min(ax.next + 1, COURSE.length)}/${COURSE.length}</div><div class="rb-k">${best == null ? `Gold ${G.fmt(G.list().find((g) => g.id === `ax_${ax.key}`).medals.gold)}` : `Best ${G.fmt(best)}`}${ctx.isTouch ? '' : ax.party ? ' · R: last gate' : ' · R restarts the run'}</div>`);
  }

  // ---------------------------------------------------------------- start prompt and frame
  const LINE = new THREE.Vector3(START.x, ctx.collide.groundAt(START.x, START.z, ctx.heightAt(START.x, START.z) + 1), START.z);
  let wasReady = false;
  const atLine = () => !ctx.activity && Math.hypot(A.pos.x - LINE.x, A.pos.z - LINE.z) < 5;
  ctx.interact.add({
    id: 'ax:start', pos: LINE, r: 5, get label() { const k = carOf(); return k ? `Autocross · ${G.targets(`ax_${k}`)}` : 'Run the SCC autocross'; },
    when: () => !ctx.activity && (A.mode === 'walk' || !!carOf()), use: () => start(),
  });
  ctx.autocross = { start, state: () => ({ ...ax, gates: COURSE, start: START, cones }) };   // tests

  return {
    update(dt) {
      const ready = !!carOf() && atLine();   // on the start line Q (touch: START) starts the game instead of getting out
      if (ready !== wasReady) { wasReady = ready; ctx.emit('ui:buttons', { owner: 'ax:line', buttons: ready ? [{ action: 'interact', label: 'START' }] : [] }); }
      V.noExit = ready || ax.on;
      if (!ax.on) return;
      if (!G.live) return;
      const k = carOf();
      if (!k) { stop(); ui.toast('Autocross over: you left the car.'); return; }
      if (k !== ax.key) { entry(k); return; }   // another car from the hotbar: a new entry
      const S = car();
      if (G.counting > 0) { S.x = ax.at.x; S.z = ax.at.z; S.yaw = START.yaw; S.vx = S.vz = 0; return; }
      const hit = cornerCones(S, dt);
      if (ax.rest > 0) { if ((ax.rest -= dt) <= 0) { ax.run++; line(); } return; }
      if (hit) { ax.hits += hit; ctx.audio.noise({ dur: 0.12, gain: 0.12, filter: 'bandpass', f: 700, q: 1.5, attack: 0.003 }); }
      ax.t += dt;
      gates(S);
      ax.px = S.x; ax.pz = S.z;
      if (ax.on && !ax.rest && ax.t > LIMIT) endRun(false);
      if (ax.on && (hudT -= dt) <= 0) { hudT = 0.1; hud(); }
    },
  };
}
