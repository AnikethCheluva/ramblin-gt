// SCC Baja course, boot part: pin, start prompt, party entry, other players' height. The course itself is baja_run.js:
// it is loaded and built at the first start, so nothing of it exists before that.
export async function init(ctx) {
  const G = ctx.games, V = ctx.teamVehicles, A = ctx.avatar, { ui, collide } = ctx, KEY = 'baja', MODE = 'veh:baja';
  if (!G || !V) return;
  const X = -757, Z = -1300, LINE = new ctx.THREE.Vector3(X, collide.groundAt(X, Z, ctx.heightAt(X, Z) + 1), Z);
  const inCar = () => A.mode === MODE;
  G.register({
    id: KEY, title: 'SCC Baja course', x: X, z: Z, unit: 's', lowerIsBetter: true, range: 300,
    medals: { gold: 142, silver: 167.8, bronze: 201.3 }, hint: 'With the Baja car beside the SCC, 14th St', when: () => A.mode === 'walk' || inCar(),
  });
  let run = null;
  async function start(party) {
    const t0 = performance.now();
    if (!party && !inCar() && !V.got.has(KEY)) { ui.toast('Collect the Baja car first: it stands in front of the SCC.', 3600); return; }
    let off = false;   // quit while the file loads
    if (!(await G.claim('Baja course', () => { off = true; if (run) run.stop(); else G.release(); }, { allow: [MODE], party: KEY, reset: () => run?.back() }))) return;
    try { run ||= (await import('./baja_run.js')).create(ctx, () => start()); }
    catch (e) { ctx.report('baja', e); if (!off) G.release(); ui.toast('The course did not load. Refresh the page.', 3600); return; }
    if (!off) run.start(!!party, t0);
  }
  G.party({ id: KEY, title: 'SCC Baja course', unit: 's', lowerIsBetter: true, start: () => start(true) });
  ctx.interact.add({
    id: 'baja:start', pos: LINE, r: 5, get label() { return `Baja course · ${G.targets(KEY)}`; },
    when: () => !ctx.activity && (A.mode === 'walk' || inCar()), use: () => start(),
  });
  const near = (p, m) => p.x > -837 - m && p.x < -706 + m && p.z > -1416 - m && p.z < -1294 + m;
  let was = false;
  ctx.baja = {
    start, get state() { return run?.state; },
    closed: (p) => !!run?.on && near(p, 6),   // the Stinger buses that turn on this lot stay away
    peer(p) {   // another player's pose, before it is shown: the dirt exists only for those who race
      if (!near(p, 0)) return;
      if (run?.on) p.y = Math.max(p.y, run.h(p.x, p.z));
      else if (p.mode === MODE) p.y = collide.groundAt(p.x, p.z, ctx.heightAt(p.x, p.z) + 0.5);
    },
  };
  return {
    update(dt) {
      const ready = inCar() && !ctx.activity && Math.hypot(A.pos.x - X, A.pos.z - Z) < 5;
      if (ready !== was) { was = ready; ctx.emit('ui:buttons', { owner: 'baja:line', buttons: ready ? [{ action: 'interact', label: 'START' }] : [] }); }
      if (ready || run?.on) V.noExit = true;   // autocross.js sets it every frame, just before
      run?.update(dt);
    },
  };
}
