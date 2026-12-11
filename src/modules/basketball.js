// Basketball, boot part: pins, start prompts and party entries of McCamish Pavilion and State Farm Arena. The game (basketball_game.js,
// with its simulation, stage and teams) is loaded at the first start, so nothing of it exists before that.
//   ctx.basketball = { start(id, { level, seed }), state() } for tests.
import { BEAM } from './beams.js';
export async function init(ctx) {
  const { THREE, ui, games: G, avatar: A } = ctx;
  if (!G) return;
  const NAME = 'Basketball', options = ['Freshman', 'Sophomore', 'Senior'].map((label, value) => ({ label, value }));
  const PLACES = [   // a hall that is not built is left out
    { id: 'bball_mc', key: 'mc', room: 'mccamish', title: 'Georgia Tech against Georgia', sides: ['Georgia Tech', 'Georgia'], pin: NAME, hint: 'At the door of McCamish Pavilion, or on its court' },
    { id: 'bball_sf', key: 'sf', room: 'arena', title: 'Atlanta Hawks at home', sides: ['Hawks', 'Visitors'], pin: 'Hawks basketball', hint: 'At the doors of State Farm Arena, or on its court' },
  ].filter((P) => (P.door = ctx.interiors?.door(P.room)));

  let game = null, run = 0, last = null;   // run: counts starts and stops, so a start that was stopped while it loads can tell
  async function begin(P, o) {
    const my = ++run, gone = () => my !== run;
    last = null;
    const stop = () => { run++; if (game?.on) game.stop(); else G.release(); };
    if (!(await G.claim(NAME, stop, { allow: [], still: true, digits: true, hands: true, room: P.room }))) return;
    const slow = setTimeout(() => ui.toast('Getting the teams ready', 2400), 700);
    if (A.mode !== 'walk') A.setMode('walk');
    try {
      game ||= (await import('./basketball_game.js')).create(ctx);
      if (!gone() && ctx.inside?.key !== P.room) {
        for (let i = 0; !(await ctx.interiors.enter(P.room, { instant: !!o.party })); i++) {   // busy: you were just going through a door
          if (gone()) return;
          if (!ctx.interiors.busy || i > 40) throw new Error('the hall did not open');
          await new Promise((ok) => { setTimeout(ok, 250); });
        }
        if (gone() && ctx.interiors.visit && ctx.activity === ctx.interiors.visit) ctx.interiors.leave({ instant: true });
      }
      if (!gone()) await game.start(P, { ...o, first: last, retry: () => play(P, o.level) }, gone);
    } catch (e) {
      ctx.report('basketball', e);
      if (gone()) return;
      stop();
      ui.toast('Basketball did not load. Refresh the page.', 3600);
    } finally { clearTimeout(slow); }
  }
  // Alone, from a prompt or the Retry button (level: as before). With a server and nobody else online it is a round of one,
  // which whoever comes later can join.
  async function play(P, level) {
    const how = !ctx.party || (level != null && ctx.multiplayer.net.online > 1) ? true : await ctx.party.ask(P.id);
    if (!how) return;
    level ??= await ui.choose(P.title, options);
    if (level == null) return;
    if (how === 'open' && (!ctx.activity || ctx.activity === ctx.interiors?.visit)) ctx.party.host(P.id, level, 0);
    else await begin(P, { seed: Math.floor(Math.random() * 2 ** 24), level, team: 0 });
  }

  for (const P of PLACES) {
    const { x, z, y, yaw } = P.door, c = Math.cos(yaw), n = Math.sin(yaw), at = { x: x + c * 5 + n * 2, z: z + n * 5 - c * 2, y };   // beside the door, 2 m off the wall
    G.register({ id: P.id, title: P.title, ...at, range: 60, unit: 'points', pin: P.pin, hint: P.hint });
    G.party({
      id: P.id, title: P.title, live: true, teams: P.sides, unit: 'points', options,
      start: ({ seed, team, opts, late }) => begin(P, { seed, team: team === 1 ? 1 : 0, level: options[opts] ? opts : 0, late, party: true }),
    });
    const prompt = (id, pos, r, when, room) => ctx.interact.add({ id: `${P.id}:${id}`, pos, r, room, beam: BEAM.game, label: `Play basketball: ${P.title}`, when: () => A.mode === 'walk' && when(), use: () => play(P) });
    prompt('start', new THREE.Vector3(at.x, at.y ?? ctx.heightAt(at.x, at.z), at.z), 2.4, () => !ctx.activity);
    const pos = new THREE.Vector3(0, -1e4, 0);   // the middle of the court, from sideline to sideline
    ctx.on('interiors:enter', ({ key }) => { const f = key === P.room && ctx.interiors.room.extra.field; if (f) pos.set(f.x, f.y, f.z); });
    prompt('court', pos, 8, () => ctx.inside?.key === P.room && ctx.activity === ctx.interiors.visit, P.room);
  }

  ctx.party?.on('state', (from, n) => { last = n; game?.hear(from, n); });   // here, not in the game: one that comes while the game loads is not lost
  ctx.basketball = { start: (id, o = {}) => begin(PLACES.find((P) => P.id === id), { seed: 1, level: 0, team: 0, ...o }), state: () => game?.state };
  return { update(dt) { game?.update(dt); } };
}
