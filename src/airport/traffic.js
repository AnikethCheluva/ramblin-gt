// The airliners at the airport: the real ones from our server's GET /flights (adsb.lol) while it has them, else the simulated
// day of sim.js. src/airport/area.js loads this on the way to the airport:
//   const t = await (await import('./traffic.js')).start(ctx, air); t.update(dt) each frame there; t.dispose() before leaving.
// air: { root, add(obj), layer, rect, heightAt(x, z), rest() }. Everything drawn goes through air.add.
// Live aircraft are shown 22 s late through PoseBuffer (a poll every 20 s), so there is always a newer fix to move towards;
// a late one is dead-reckoned for one interval more. Parked sim airliners fill the stands that no live aircraft stands near.
import * as THREE from 'three';
import { proj } from '../core/geo.js';
import { PoseBuffer } from '../modules/pose-buffer.js';
import { createFleet, tailOf } from './airliners.js';
import { createSim } from './sim.js';

const POLL = 20000, DELAY = 22000, FADE = 2, NEAR = 650, FIELD_Y = 28.7, KT = 0.514444;   // ms, ms, s, m, game y of the field, m/s
const ARP = proj(33.6367, -84.4281);
const CREDIT = 'Aircraft positions: adsb.lol (ODbL 1.0)';

export async function start(ctx, air) {
  const res = await fetch('./assets/airport/paths.json.gz');
  if (!res.ok) throw new Error('airport paths: ' + res.status);
  const P = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
  await air.rest();
  const sim = createSim(P);
  const fleet = createFleet(ctx, (o) => air.add(o));
  // the movements of the next minutes have their taxi routes found now, in slices, not in the first frames
  for (const d of [-1, 0]) for (const ev of sim.events(Math.floor(Date.now() / 86400000) + d)) {
    if (Math.abs(ev.t * 1000 - Date.now()) > 3600e3) continue;
    const t0 = performance.now(); sim.track(ev);
    if (performance.now() - t0 > 4) await air.rest();
  }
  await air.rest();

  // The server, found as multiplayer.js finds it: none under ?snap (unless named) or where the page has none.
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const endpoint = (local && ctx.params.get('multiplayerServer')) || (!ctx.params.has('snap') &&
    (document.querySelector('meta[name="multiplayer-server"]')?.content || (local ? 'http://localhost:2567' : ''))) || '';
  const planes = new Map();   // hex -> { buf, cls, tail, yaw, x, z, gs, missed }
  const empty = new Set();    // stands within 30 m of a live aircraft
  let stopped = false, timer = 0, credited = false;

  function take(answer) {
    const now = Date.now(), rows = answer?.src === 'live' && Array.isArray(answer.ac) ? answer.ac : null;
    for (const p of planes.values()) p.missed++;
    if (rows) for (const r of rows.slice(0, 400)) {
      if (!Array.isArray(r) || typeof r[0] !== 'string' || r[0].length > 8) continue;
      const [hex, xd, zd, y, gs, hdg, cls] = r;
      if (![xd, zd, y, gs].every(Number.isFinite) || !(cls >= 0 && cls <= 3) || Math.abs(xd) > 3e5 || Math.abs(zd) > 3e5) continue;
      const x = ARP[0] + xd / 10, z = ARP[1] + zd / 10;
      let p = planes.get(hex);
      if (!p) planes.set(hex, (p = { buf: new PoseBuffer(DELAY), seq: 0, cls: cls | 0, tail: tailOf(hex), yaw: 0, x, z, gs: 0, missed: 0, pose: {} }));
      // heading: the track, else from the way it moved, else as it was; parked ones turn to their stand's heading
      if (Number.isFinite(hdg)) p.yaw = (hdg * Math.PI) / 180;
      else if (Math.hypot(x - p.x, z - p.z) > 3) p.yaw = Math.atan2(x - p.x, -(z - p.z));
      else if (y < 0 && gs < 1) { const s = standNear(x, z, 30); if (s) p.yaw = s.yaw; }
      const agl = y < 0 ? 0 : Math.max(0, FIELD_Y + y - air.heightAt(x, z));
      p.buf.add({ seq: ++p.seq, x, y: agl, z, yaw: p.yaw, mode: 'air' }, now);
      Object.assign(p, { x, z, gs, missed: 0, cls: cls | 0 });
    }
    for (const [hex, p] of planes) if (!rows || p.missed >= 2) planes.delete(hex);   // gone for two polls: it fades out
    empty.clear();
    for (const p of planes.values()) for (const s of sim.stands) if (Math.hypot(s.x - Math.sin(s.yaw) * 20 - p.x, s.z + Math.cos(s.yaw) * 20 - p.z) < 30) empty.add(s.k);   // (20 m behind the nose: about the middle)
    const live = planes.size > 0;
    if (live !== credited) { credited = live; ctx.ui.panel('air:credit', live ? CREDIT : null); }
  }
  const standNear = (x, z, r) => { let best = null, d0 = r; for (const s of sim.stands) { const d = Math.hypot(s.x - x, s.z - z); if (d < d0) { d0 = d; best = s; } } return best; };

  async function poll() {
    if (stopped) return;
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
  const shown = new Map(), out = [], q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YZX'), m = new THREE.Matrix4();
  const v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  let frame = 0;
  function want(id, cls, tail, src) {
    let s = shown.get(id);
    if (!s) shown.set(id, (s = { pose: {}, cls, tail, fade: 0, frame: 0 }));
    Object.assign(s.pose, src); s.cls = cls; s.frame = frame;
  }

  return {
    sim, planes,
    update(dt) {
      const now = Date.now();
      frame++;
      const n = sim.poses(now, out, planes.size ? empty : null);
      for (let i = 0; i < n; i++) { const o = out[i]; want(o.id, o.cls, null, o); }
      for (const [hex, p] of planes) {
        const o = p.pose;
        if (!p.buf.sample(now, o)) continue;
        const last = p.buf.samples.at(-1), late = now - DELAY - last.time;
        if (late > 0 && p.gs > 1) { const k = Math.min(late, POLL) / 1000 * p.gs * KT; o.x += Math.sin(last.yaw) * k; o.z -= Math.cos(last.yaw) * k; }   // dead reckoning
        o.air = o.y > 2 ? 1 : 0; o.gear = o.y < 450; o.pitch = o.air ? 0.04 : 0; o.roll = 0;
        want(hex, p.cls, p.tail, o);
      }
      fleet.begin();
      const cam = ctx.camera.position;
      for (const [id, s] of shown) {
        s.fade += (s.frame === frame ? dt : -dt) / FADE;
        if (s.fade <= 0) { shown.delete(id); continue; }
        if (s.fade > 1) s.fade = 1;
        const o = s.pose, h = air.heightAt(o.x, o.z), y = o.air ? Math.max(o.y, h) : h;
        e.set(o.roll || 0, Math.PI / 2 - o.yaw, o.pitch || 0);
        m.compose(v.set(o.x, y, o.z), q.setFromEuler(e), one);
        const near = Math.hypot(o.x - cam.x, y - cam.y, o.z - cam.z) < NEAR;
        const tail = s.tail || (s.tail = tailOf(id));
        if (!(near && fleet.put(s.cls, true, m, tail, s.fade, o.gear))) fleet.put(s.cls, false, m, tail, s.fade, o.gear);
      }
      fleet.end();
    },
    dispose() {
      stopped = true; clearTimeout(timer);
      if (credited) ctx.ui.panel('air:credit', null);
      fleet.dispose(); shown.clear(); planes.clear();
    },
  };
}
