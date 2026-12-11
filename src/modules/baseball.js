// Baseball, boot part: the pin, the start prompts and the party entry of Russ Chandler Stadium. The game (baseball_game.js, with its
// simulation, stage and teams) is loaded at the first start, so nothing of it exists before that.
//   ctx.baseball = { start({ level, seed, team }), state() } for tests.
import { BEAM } from './beams.js';
export async function init(ctx) {
  const { THREE, ui, input, games: G, avatar: A } = ctx;
  if (!G) return;
  const NAME = 'Baseball', ID = 'baseball', title = 'Georgia Tech against Georgia', options = ['Freshman', 'Sophomore', 'Senior'].map((label, value) => ({ label, value }));
  const at = { x: 174.5, z: -340 };   // the forecourt of the main gate on Cherry Street

  let game = null, run = 0, last = null;   // run: counts starts and stops, so a start that was stopped while it loads can tell
  async function begin(o) {
    const my = ++run, gone = () => my !== run;
    last = null;
    const stop = () => { run++; if (game?.on) game.stop(); else G.release(); };
    if (!(await G.claim(NAME, stop, { allow: [], still: true, digits: true, hands: true }))) return;
    const slow = setTimeout(() => ui.toast('Getting the teams ready', 2400), 700);
    if (A.mode !== 'walk') A.setMode('walk');
    try {
      game ||= (await import('./baseball_game.js')).create(ctx);
      if (!gone()) await game.start({ ...o, first: last, retry: () => play(o.level) }, gone);
    } catch (e) {
      ctx.report('baseball', e);
      if (gone()) return;
      stop();
      ui.toast('Baseball did not load. Refresh the page.', 3600);
    } finally { clearTimeout(slow); }
  }
  // Alone, from a prompt or the Retry button (level: as before). With a server and nobody else online it is a round of one,
  // which whoever comes later can join.
  async function play(level) {
    const how = !ctx.party || (level != null && ctx.multiplayer.net.online > 1) ? true : await ctx.party.ask(ID);
    if (!how) return;
    level ??= await ui.choose(title, options);
    if (level == null) return;
    if (how === 'open' && !ctx.activity) ctx.party.host(ID, level, 0);
    else await begin({ seed: Math.floor(Math.random() * 2 ** 24), level, team: 0 });
  }

  G.register({ id: ID, title, ...at, range: 200, unit: 'runs', pin: NAME, hint: 'On foot at the main gate on Cherry Street, or on the field' });
  G.party({
    id: ID, title, live: true, teams: ['Georgia Tech', 'Georgia'], unit: 'runs', options,
    start: ({ seed, team, opts, late }) => begin({ seed, team: team === 1 ? 1 : 0, level: options[opts] ? opts : 0, late, party: true }),
  });
  // at the gate, by third base, at the open gate on Fowler Street, and all over the infield
  for (const [id, x, z, r] of [['gate', at.x, at.z, 4], ['deck', 212.6, -319.8, 5], ['field', 290, -282, 4], ['mound', 233, -314.3, 24]]) {
    ctx.interact.add({ id: `${ID}:${id}`, pos: new THREE.Vector3(x, ctx.heightAt(x, z), z), r, beam: BEAM.game, label: `Play baseball: ${title}`, when: () => A.mode === 'walk' && !ctx.activity, use: () => play() });
  }

  // The mouse is free during a match (it aims), and that is no pause: main.js listens after this one.
  document.addEventListener('pointerlockchange', (e) => {
    if (!game?.on) return;
    if (document.pointerLockElement) input.exitLock();   // a menu that closes captures it again
    e.stopImmediatePropagation();
  });
  ctx.party?.on('state', (from, n) => { last = n; game?.hear(from, n); });   // here, not in the game: one that comes while the game loads is not lost
  ctx.baseball = { start: (o = {}) => begin({ seed: 1, level: 0, team: 0, ...o }), state: () => game?.state };
  return { update(dt) { game?.update(dt); } };
}
