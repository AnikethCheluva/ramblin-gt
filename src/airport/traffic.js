// The airliners at the airport: the real ones from our server's GET /flights (adsb.lol) while it has them, else the simulated
// day of sim.js. src/airport/area.js loads this on the way to the airport:
//   const t = await (await import('./traffic.js')).start(ctx, air); t.update(dt) each frame there; t.dispose() before leaving.
// air: { root, add(obj), layer, rect, heightAt(x, z), rest() }. Everything drawn goes through air.add.
// Live aircraft are shown 22 s late through PoseBuffer (a poll every 20 s), so there is always a newer fix to move towards;
// a late one is dead-reckoned for one interval more, and a new one starts one delay back along its track, so it moves at once.
// Parked sim airliners fill the stands that no live aircraft stands near, and sim ones in the air when the live data came fly
// on to the end of their tracks. Polls only while somebody watches: frames come (not hidden, not in a room) and the camera moved
// in the last 5 minutes. With them: the ground crews (gse.js), the jet sound (jets.js) and the aircraft lights (airliners.js).
import * as THREE from 'three';
import { proj } from '../core/geo.js';
import { PoseBuffer } from '../modules/pose-buffer.js';
import { createFleet, createLights, schemeOf, tailOf } from './airliners.js';
import { createGse } from './gse.js';
import { createJets } from './jets.js';
import { createSim, LEN } from './sim.js';

const POLL = 20000, DELAY = 22000, IDLE = 300000, FADE = 2, NEAR = 650, FIELD_Y = 28.7, KT = 0.514444, FIX = 5;   // ms, ms, ms, s, m, game y of the field, m/s, m from the nose to the ADS-B fix
const ARP = proj(33.6367, -84.4281);
const CREDIT = 'Aircraft positions: adsb.lol (ODbL 1.0)';

export async function start(ctx, air) {
  const res = await fetch('./assets/airport/paths.json.gz');
  if (!res.ok) throw new Error('airport paths: ' + res.status);
  const P = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
  await air.rest();
  const sim = createSim(P);
  const fleet = createFleet(ctx, (o) => air.add(o)), gse = createGse(ctx, air, sim);
  const lights = ctx.U ? createLights(ctx, (o) => air.add(o)) : null, jets = ctx.audio && ctx.host ? createJets(ctx) : null;   // (not in the node tests)
  // the day so far is made now, in slices of 10 ms, one a frame, not in the first frames (at 4 ms the frame rate, not the work,
  // set how long it took)
  while (!sim.warm(Date.now() + 60000, 10)) await air.rest();

  // The server, found as multiplayer.js finds it: none under ?snap (unless named) or where the page has none.
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const endpoint = (local && ctx.params.get('multiplayerServer')) || (!ctx.params.has('snap') &&
    (document.querySelector('meta[name="multiplayer-server"]')?.content || (local ? 'http://localhost:2567' : ''))) || '';
  const planes = new Map();   // hex -> { buf, cls, tail, yaw, x, z, gs, missed, pitch, roll }
  const empty = new Set();    // stands within 30 m of a live aircraft
  let stopped = false, timer = 0, credited = false, lastTake = 0, lastFrame = Date.now(), lastMove = Date.now(), liveSince = 0;
  const seen = new THREE.Matrix4();   // the camera, as last seen

  function take(answer) {
    const now = Date.now(), rows = answer?.src === 'live' && Array.isArray(answer.ac) ? answer.ac : [];
    if (rows.length && now - lastTake > 2.5 * POLL) planes.clear();   // back after a pause: those fixes are old
    if (rows.length) lastTake = now;
    for (const p of planes.values()) p.missed++;
    for (const r of rows.slice(0, 400)) {
      if (!Array.isArray(r) || typeof r[0] !== 'string' || r[0].length > 8) continue;
      const [hex, xd, zd, y, gs, hdg, cls] = r;
      if (![xd, zd, y, gs].every(Number.isFinite) || !(cls >= 0 && cls <= 3) || Math.abs(xd) > 3e5 || Math.abs(zd) > 3e5) continue;
      const x = ARP[0] + xd / 10, z = ARP[1] + zd / 10, wy = y < 0 ? air.heightAt(x, z) : FIELD_Y + y;   // game height
      let p = planes.get(hex);
      const fresh = !p;
      if (fresh) planes.set(hex, (p = { buf: new PoseBuffer(DELAY), seq: 0, cls: cls | 0, tail: tailOf(hex), yaw: 0, x, z, gs: 0, missed: 0, pose: {}, pitch: 0, roll: 0 }));
      // heading: parked ones their stand's (a parked one may send a stale or zero heading), else the track, else from the way it
      // moved, else as it was
      const stand = y < 0 && gs < 1 ? standNear(x, z, 30) : null;
      if (stand) p.yaw = stand.yaw;
      else if (Number.isFinite(hdg)) p.yaw = (hdg * Math.PI) / 180;
      else if (Math.hypot(x - p.x, z - p.z) > 3) p.yaw = Math.atan2(x - p.x, -(z - p.z));
      if (fresh && gs > 1 && Number.isFinite(hdg)) {   // where it was one delay ago, so that it moves from the first frame
        const k = (DELAY / 1000) * gs * KT;
        p.buf.add({ seq: ++p.seq, x: x - Math.sin(p.yaw) * k, y: wy, z: z + Math.cos(p.yaw) * k, yaw: p.yaw, mode: 'air' }, now - DELAY);
      }
      p.buf.add({ seq: ++p.seq, x, y: wy, z, yaw: p.yaw, mode: 'air' }, now);
      Object.assign(p, { x, z, gs, missed: 0, cls: cls | 0 });
    }
    for (const [hex, p] of planes) if (p.missed >= 2) planes.delete(hex);   // gone for two polls (or two failed ones): it fades out
    empty.clear();
    for (const p of planes.values()) for (const s of sim.stands) if (Math.hypot(s.x - Math.sin(s.yaw) * 20 - p.x, s.z + Math.cos(s.yaw) * 20 - p.z) < 30) empty.add(s.k);   // (20 m behind the nose: about the middle)
    const live = planes.size > 0;
    if (live && !credited) liveSince = now;
    if (live !== credited) { credited = live; ctx.ui.panel('air:credit', live ? CREDIT : null); }
  }
  const standNear = (x, z, r) => { let best = null, d0 = r; for (const s of sim.stands) { const d = Math.hypot(s.x - x, s.z - z); if (d < d0) { d0 = d; best = s; } } return best; };

  async function poll() {
    if (stopped) return;
    const now = Date.now();
    if (now - lastFrame > 3000 || now - lastMove > IDLE) {   // hidden, in a room or idle: no requests, and the live ones go
      if (planes.size) take(null);
      timer = setTimeout(poll, 2000);
      return;
    }
    let answer = null;
    try {
      const r = await fetch(new URL('/flights', endpoint), { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (r.ok) answer = await r.json();
    } catch { /* asleep or gone: simulate */ }
    if (stopped) return;
    take(answer);
    timer = setTimeout(poll, POLL);
  }
  if (endpoint) poll();

  // What is shown: id -> { pose, cls, tail, fade, frame }. Ones no longer wanted fade out where they were.
  const shown = new Map(), order = [], out = [], q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YZX'), m = new THREE.Matrix4();
  const v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  let frame = 0;
  function want(id, cls, tail, src) {
    let s = shown.get(id);
    if (!s) shown.set(id, (s = { id, pose: {}, cls, tail, fade: 0, frame: 0, y: 0, d: 0, code: schemeOf(id), phase: (schemeOf(id + 'l') * 0.29) % 1.2 }));
    Object.assign(s.pose, src); s.cls = cls; s.frame = frame;
  }

  return {
    sim, planes, gse, jets, lights,
    update(dt) {
      const now = Date.now();
      frame++; lastFrame = now;
      if (!seen.equals(ctx.camera.matrixWorld)) { seen.copy(ctx.camera.matrixWorld); lastMove = now; }
      const n = sim.poses(now, out, planes.size ? empty : null, liveSince);
      for (let i = 0; i < n; i++) { const o = out[i]; want(o.id, o.cls, null, o); }
      for (const [hex, p] of planes) {
        const o = p.pose;
        if (!p.buf.sample(now, o)) continue;
        const last = p.buf.samples.at(-1), late = now - DELAY - last.time;
        if (late > 0 && p.gs > 1) { const k = Math.min(late, POLL) / 1000 * p.gs * KT; o.x += Math.sin(last.yaw) * k; o.z -= Math.cos(last.yaw) * k; }   // dead reckoning
        const back = LEN[p.cls] / 2 - FIX, agl = o.y - air.heightAt(o.x, o.z);   // the model's origin is its middle, behind the fix
        o.x -= Math.sin(o.yaw) * back; o.z += Math.cos(o.yaw) * back;
        o.air = agl > 2 ? 1 : 0; o.gear = agl < 450; o.v = p.gs * KT; o.pow = 0; o.tug = 0; o.stand = -1; o.frt = false;
        // pitch from the climb or descent, bank from the turn (a coordinated turn: tan(bank) = v * turn rate / g), both of the two
        // fixes the pose shown lies between (not the newest, a delay ahead), eased over about a second
        const [a, b = a] = p.buf.samples, span = (b.time - a.time) / 1000, v = Math.max(30, o.v), k = Math.min(1, dt);
        const vs = span > 1 ? (b.y - a.y) / span : 0, turn = span > 1 ? Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) / span : 0;
        p.pitch += ((o.air ? Math.min(0.3, Math.max(-0.08, 0.04 + Math.atan2(vs, v))) : 0) - p.pitch) * k;
        p.roll += ((o.air ? Math.min(0.45, Math.max(-0.45, Math.atan((v * turn) / 9.81))) : 0) - p.roll) * k;
        o.pitch = p.pitch; o.roll = p.roll;
        want(hex, p.cls, p.tail, o);
      }
      // the near models to the nearest ones (64 a class), the far ones to the rest
      const cam = ctx.camera.position, lift = air.root?.position.y || 0;   // (the root is lifted while a concourse room looks out on it)
      order.length = 0;
      for (const [id, s] of shown) {
        s.fade += (s.frame === frame ? dt : -dt) / FADE;
        if (s.fade <= 0) { shown.delete(id); continue; }
        if (s.fade > 1) s.fade = 1;
        const o = s.pose, h = air.heightAt(o.x, o.z);
        s.y = o.air ? Math.max(o.y, h) : h; s.d = Math.hypot(o.x - cam.x, s.y + lift - cam.y, o.z - cam.z);
        order.push(s);
      }
      order.sort((a, b) => a.d - b.d);
      fleet.begin();
      const night = lights?.on;
      if (night) lights.begin();
      for (const s of order) {
        const o = s.pose, tail = s.tail || (s.tail = tailOf(s.id));
        e.set(o.roll || 0, Math.PI / 2 - o.yaw, o.pitch || 0);
        m.compose(v.set(o.x, s.y, o.z), q.setFromEuler(e), one);
        const code = s.code + (o.frt && s.cls !== 3 ? 4 : 0);
        if (!(s.d < NEAR && fleet.put(s.cls, true, m, tail, s.fade, o.gear, code))) fleet.put(s.cls, false, m, tail, s.fade, o.gear, code);
        if (night) lights.put(m, s.cls, o, s.phase);
      }
      fleet.end();
      if (lights) { if (night) lights.end(); else lights.points.visible = false; }
      gse.update(order, now);
      jets?.feed(order);
    },
    dispose() {
      stopped = true; clearTimeout(timer);
      if (credited) ctx.ui.panel('air:credit', null);
      fleet.dispose(); gse.dispose(); lights?.dispose(); jets?.dispose(); shown.clear(); planes.clear();
    },
  };
}
