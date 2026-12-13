// An autopilot for a page in a round: turn toward the nearest enemy and fire, else walk to dry ground. Keys, as a person.
export async function pilot(page, ms, { log, shot, name = 'solo', every = 0 } = {}) {
  const t0 = Date.now();
  let k = 0, down = new Set();
  const key = async (code, on) => { if (on && !down.has(code)) { down.add(code); await page.keyboard.down(code); } if (!on && down.has(code)) { down.delete(code); await page.keyboard.up(code); } };
  while (Date.now() - t0 < ms) {
    const s = await page.ev(`
      const g = c.paint.game, d = c.paint.debug, st = d.state(); if (!st || !g.on) return { done: true };
      const W = d.W(), A = c.avatar, me = W.jackets[st.me] || {}, R = await import('./src/modules/paint_rules.js');
      const Z = R.zoneAt(W.R, Math.max(0, st.t)), nx = Z.shown ? Z.nx : Z.x, nz = Z.shown ? Z.nz : Z.z, nr = Z.shown ? Z.nr : Z.r;
      let best = null, bd = 1e9;
      W.jackets.forEach((J, i) => { if (i === st.me || J.life !== 0 || J.team === me.team || !J.landed) return; const dd = Math.hypot(J.x - A.pos.x, J.z - A.pos.z); if (dd < bd) { bd = dd; best = { i, x: J.x, z: J.z }; } });
      const out = Math.hypot(A.pos.x - nx, A.pos.z - nz) > nr * 0.7;
      let tx = nx, tz = nz, fire = false;
      const armed = st.slots.some(Boolean), near = !armed && st.mode === 'foot' ? d.near() : null;
      if (near && !out) { tx = near.x; tz = near.z; }
      if (best && bd < 70 && st.mode === 'foot' && armed) { tx = best.x; tz = best.z; fire = bd < 60; }
      if (st.mode === 'foot' || st.mode === 'wing' || st.mode === 'fall') { A.camYaw = Math.atan2(tx - A.pos.x, -(tz - A.pos.z)); A.camPitch = fire ? -0.05 : -0.2; }
      return { st, fire, walk: st.mode === 'wing' || st.mode === 'foot' && (out || (near && near.d > 1.2) || (armed && best && bd > 12 && bd < 70) || (!near && !armed)), take: near && near.d <= 2.2, cell: near?.cell, bd: Math.round(bd), out };
    `);
    if (s.done) break;
    await key('KeyF', s.fire); await key('KeyW', s.walk); await key('ShiftLeft', s.walk && !s.fire);
    if (s.take) { await page.keyboard.down('KeyQ'); await new Promise((r) => setTimeout(r, s.cell ? 1300 : 120)); await page.keyboard.up('KeyQ'); }
    if (s.st.mode === 'hive' && s.st.t > 8 + Math.random() * 20) await page.keyboard.press('Space');
    if (s.st.mode === 'foot' && s.st.slots[0] && s.st.slots[0].hop === 0 && !s.fire) await page.keyboard.press('KeyR');
    if (++k % 25 === 0) log?.(name, JSON.stringify({ t: Math.round(s.st.t), mode: s.st.mode, life: s.st.life, clean: Math.round(s.st.clean), alive: s.st.alive, kept: s.st.kept, tags: s.st.tags, bd: s.bd, x: Math.round(s.st.x), z: Math.round(s.st.z) }));
    if (every && k % every === 0) await shot?.(page, `${name}_${k}`);
    await new Promise((r) => setTimeout(r, 200));
  }
  for (const c of down) await page.keyboard.up(c);
}
