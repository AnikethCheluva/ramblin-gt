// GT Police patrol cars and traffic stops, boot part: the rest (gtpd_patrol.js) comes when somebody has played for a moment.
export async function init(ctx) {
  let t = 0, run = null;
  return {
    update(dt) {
      if (run) return run.update(dt);
      if (ctx.state !== 'play' || t < 0 || (t += dt) < 2.5 || !ctx.npcs?.traffic || !ctx.teamVehicles) return;
      t = -1;
      import('./gtpd_patrol.js').then((m) => { run = m.create(ctx); }).catch((e) => { t = -60; console.warn('[gtpd]', e); });   // no patrol cars this time
    },
  };
}
