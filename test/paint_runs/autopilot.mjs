// An autopilot that plays a round of Last Jacket Standing as a person would, inside the page: keys as keyboard events, the view
// turned as a mouse would turn it (at a hand's speed, with a little shake), a reaction time before the first shot at a new target,
// the target led by its speed, bursts (taps for the Pop, Bucket and Theodolite, short holds for the Swarm), the aim key held at range,
// strafing while it fights. Between fights it jumps from the Hive, dives, walks to markers and Hive Cells and takes them, and keeps
// to dry ground. install(page, opts) starts it; page.ev('return window.__pilot.log') reads what it did.
//   opts: { jumpAt (round s), only (a jacket to fight, -1 any), react (ms), shake (degrees), turn (rad/s), loot (bool), hunt (bool) }
export async function install(page, opts = {}) {
  await page.ev(`
    if (window.__pilot) window.__pilot.on = false;
    await new Promise((r) => setTimeout(r, 50));
    const o = Object.assign({ jumpAt: 12, only: -1, react: 300, shake: 0.35, turn: 7, loot: true, hunt: true }, arg);
    const R = await import('./src/modules/paint_rules.js');
    const P = window.__pilot = { on: true, o, tgt: -1, seenAt: 0, burst: 0, rest: 0, cd: 0, keys: new Set(), hist: new Map(), strafe: 1, strafeT: 0, useT: 0,
      stuckT: 0, sx: 0, sz: 0, side: 0, skip: [], goal: -1, goalD: 0, goalT: 0, log: { landT: null, markerT: null, firstShotT: null, fights: 0 } };
    const key = (code, on) => { if (on === P.keys.has(code)) return; if (on) P.keys.add(code); else P.keys.delete(code); dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); };
    const tap = (code, ms = 45) => { key(code, true); setTimeout(() => key(code, false), ms); };
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const dir = new c.THREE.Vector3(), A = c.avatar;
    let last = performance.now();
    const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    // turn the view toward a world point (from where the camera is): at most o.turn rad/s, with a little shake
    function look(x, y, z, dt) {
      const cam = c.camera.position, dx = x - cam.x, dy = y - cam.y, dz = z - cam.z, h = Math.hypot(dx, dz);
      c.camera.getWorldDirection(dir);
      const ey = wrap(Math.atan2(dx, -dz) - Math.atan2(dir.x, -dir.z)), ep = Math.atan2(dy, h) - Math.asin(Math.max(-1, Math.min(1, dir.y)));
      const k = Math.min(1, dt * 14), lim = o.turn * dt, sh = o.shake * Math.PI / 180 * Math.sqrt(dt * 30);
      A.camYaw += Math.max(-lim, Math.min(lim, ey * k)) + gauss() * sh * 0.5;
      A.camPitch += Math.max(-lim, Math.min(lim, ep * k)) + gauss() * sh * 0.3;
      return Math.hypot(ey, ep);
    }
    function walkTo(x, z, run = true) {
      A.camYaw = Math.atan2(x - A.pos.x, -(z - A.pos.z)); A.camPitch += (-0.15 - A.camPitch) * 0.2;
      key('KeyW', true); key('ShiftLeft', run); key('KeyS', false);
      key('KeyA', P.side < 0); key('KeyD', P.side > 0);
    }
    function frame(now) {
      if (!P.on) { for (const k of [...P.keys]) key(k, false); return; }
      requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      try { step(now, dt); } catch (e) { P.err = String(e); }
    }
    function step(now, dt) {
      const d = c.paint.debug, g = c.paint.game, st = d?.state?.();
      if (!st || !g?.on) { for (const k of [...P.keys]) key(k, false); return; }
      const W = d.W(), me = W.jackets[st.me];
      if (st.mode === 'hive') { if (st.t > o.jumpAt) tap('Space'); return; }
      if (st.mode === 'fall' || st.mode === 'wing') { key('KeyW', true); return; }
      if (st.mode !== 'foot' || st.life !== 0) { for (const k of [...P.keys]) key(k, false); P.tgt = -1; return; }
      if (P.log.landT == null) P.log.landT = st.t;
      const armed = st.slots.find(Boolean), sel = st.slots[0] || st.slots[1];
      if (armed && P.log.markerT == null) P.log.markerT = st.t;
      // stuck: a short side step
      if ((P.stuckT += dt) > 1.5) { if (Math.hypot(A.pos.x - P.sx, A.pos.z - P.sz) < 0.6 && P.keys.has('KeyW')) P.side = Math.random() < 0.5 ? -1 : 1; else P.side = 0; P.stuckT = 0; P.sx = A.pos.x; P.sz = A.pos.z; }
      // a target: the nearest enemy up, landed and in sight within 90 m
      let best = -1, bd = 1e9, bp = null;
      if (armed) W.jackets.forEach((J, i) => {
        if (i === st.me || J.life !== 0 || J.team === me.team || !J.landed || (o.only >= 0 && i !== o.only)) return;
        const p = d.pos(i); if (!p) return;
        const dd = Math.hypot(p.x - A.pos.x, p.z - A.pos.z);
        if (dd < bd && dd < 90 && c.collide.segmentHit(A.pos.x, A.pos.y + 1.5, A.pos.z, p.x, p.y + 1.3, p.z) >= 1) { bd = dd; best = i; bp = p; }
      });
      if (best !== P.tgt) { P.tgt = best; P.seenAt = now; P.hist.clear(); if (best >= 0) P.log.fights++; }
      if (best >= 0) {
        const h = st.slots[st.sel < 2 ? st.sel : 0] || armed, k = R.kindOf(h.code), M = R.MARKERS[k];
        if (st.sel === 2 || !st.slots[st.sel]) tap(st.slots[0] ? 'Digit1' : 'Digit2');
        // lead: the target's speed over the last 0.3 s, times the ball's time of flight
        const q = P.hist.get('p'); let vx = 0, vz = 0;
        if (q && now - q.t > 50) { vx = (bp.x - q.x) / ((now - q.t) / 1000); vz = (bp.z - q.z) / ((now - q.t) / 1000); }
        if (!q || now - q.t > 300) P.hist.set('p', { x: bp.x, z: bp.z, t: now, vx, vz }); else { vx = q.vx; vz = q.vz; }
        const fly = bd / M.speed, err = look(bp.x + vx * fly, bp.y + 1.15, bp.z + vz * fly, dt);
        const want = k === 3 ? 8 : k === 4 ? 40 : 20;
        key('KeyW', bd > want + 6); key('KeyS', bd < want - 6); key('ShiftLeft', false);
        if ((P.strafeT -= dt) <= 0) { P.strafe = -P.strafe; P.strafeT = 0.7 + Math.random() * 0.9; }
        key('KeyA', P.strafe < 0 && bd < 70); key('KeyD', P.strafe > 0 && bd < 70);
        key('KeyG', bd > 8 || k === 4);   // the aim key at range (the Theodolite's scope always)
        const ready = now - P.seenAt > o.react && err < Math.max(0.012, 0.42 / bd), hop = h.hop;
        if (hop === 0) { key('KeyF', false); if (st.ammo[M.ammo] > 0) tap('KeyR'); return; }
        if (bd > (M.far || 140)) { key('KeyF', false); return; }
        if (P.rest > 0) { P.rest -= dt; key('KeyF', false); return; }
        if (M.auto) {   // the Swarm: hold for a burst, rest, again
          if (ready) { key('KeyF', true); P.burst += dt; if (P.burst > 0.55 + Math.random() * 0.4) { P.burst = 0; P.rest = 0.25 + Math.random() * 0.2; key('KeyF', false); } } else key('KeyF', false);
        } else if (ready && (P.cd -= dt) <= 0) {   // taps at the marker's pace, rest after a few
          tap('KeyF'); P.cd = 1 / M.rate + 0.05; if (++P.burst >= (k === 1 ? 4 : 2)) { P.burst = 0; P.rest = 0.35 + Math.random() * 0.25; }
          if (P.log.firstShotT == null) P.log.firstShotT = st.t;
        }
        return;
      }
      key('KeyF', false); key('KeyG', false); key('KeyS', false);
      // dry ground first, then loot, then hunt
      const Z = R.zoneAt(W.R, Math.max(0, st.t)), nx = Z.shown ? Z.nx : Z.x, nz = Z.shown ? Z.nz : Z.z, nr = Z.shown ? Z.nr : Z.r;
      const out = Math.hypot(A.pos.x - nx, A.pos.z - nz) > Math.max(30, nr * 0.75);
      const n = o.loot && st.mode === 'foot' && (!armed || !(st.slots[0] && st.slots[1]) || st.pouch.length < 2) ? d.near(P.skip, armed ? 70 : 250) : null;
      if (P.useT > 0) { P.useT -= dt; return; }
      if (n && !(out && R.sprayAt(Z, A.pos.x, A.pos.z) > 0) && n.d < (armed ? 25 : 250)) {
        // an item it cannot reach (in a building, over a wall): after 5 s without getting nearer, the next one
        if (n.id !== P.goal) { P.goal = n.id; P.goalD = n.d; P.goalT = 0; } else if (n.d < P.goalD - 1) { P.goalD = n.d; P.goalT = 0; } else if ((P.goalT += dt) > 5) { P.skip.push(n.id); P.goal = -1; return; }
        if (n.d > 1.3) { walkTo(n.x, n.z, n.d > 6); return; }
        key('KeyW', false); key('ShiftLeft', false);
        key('KeyQ', true); P.useT = n.cell ? 1.3 : 0.2; setTimeout(() => key('KeyQ', false), n.cell ? 1250 : 120);
        return;
      }
      if (out) { walkTo(nx, nz); return; }
      if (o.hunt && armed) {   // where it last heard an enemy: the nearest up within 220 m
        let hx = null, hd = 220;
        W.jackets.forEach((J, i) => { if (i !== st.me && J.life === 0 && J.team !== me.team && J.landed) { const p = d.pos(i); const dd = p && Math.hypot(p.x - A.pos.x, p.z - A.pos.z); if (p && dd < hd) { hd = dd; hx = p; } } });
        if (hx) { walkTo(hx.x, hx.z, hd > 30); return; }
      }
      if (Math.hypot(A.pos.x - nx, A.pos.z - nz) > 25) walkTo(nx, nz, false); else { key('KeyW', false); key('ShiftLeft', false); }
    }
    requestAnimationFrame(frame);
    return 1;
  `, opts);
}
export const stop = (page) => page.ev(`if (window.__pilot) window.__pilot.on = false; return 1`);
