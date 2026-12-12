// Football, boot part: pins, start prompts and party entries of the two stadiums. The game (football_game.js, with its
// simulation, stage and teams) is loaded at the first start, so nothing of it exists before that.
//   ctx.football = { start(id, { level, seed }), state() } for tests.
import { BEAM } from './beams.js';
export async function init(ctx) {
  const { THREE, ui, input, games: G, avatar: A } = ctx;
  if (!G) return;
  const ROOM = 'stadium', NAME = 'Football', door = ctx.interiors?.door(ROOM), options = ['Freshman', 'Sophomore', 'Senior'].map((label, value) => ({ label, value }));
  // x z y yaw: the middle of the field and the way the home team attacks (compass). crowd: the stands [x0, z0, x1, z1, highest seat].
  // at: the start on the map. bench, sign: where the players' avatars wait (metres across the field), see football_game.js.
  const PLACES = [{
    id: 'football_bd', key: 'bd', title: 'Georgia Tech against Georgia', sides: ['Georgia Tech', 'Georgia'], x: 413.95, z: 238.85, y: -4.72, yaw: Math.PI, layer: 0,
    crowd: [[450, 183, 465, 300, 9], [467, 183, 484, 300, 60], [354, 183, 380, 300, 14], [326, 175, 350, 306, 60], [385, 162, 439, 178, 9], [385, 120, 435, 156, 60], [385, 299.5, 446, 314, 9]],
    at: { x: 413.95, z: 238.85, y: -4.72 }, pin: NAME, range: 150, hint: 'On foot in the middle of the field, Bobby Dodd Stadium',
  }];
  if (door) PLACES.push({
    id: 'football_mb', key: 'mb', title: 'Atlanta Falcons at home', sides: ['Falcons', 'Visitors'], x: -326, z: 2128, yaw: 58 * Math.PI / 180, layer: 5, room: ROOM,
    at: { x: door.x + Math.cos(door.yaw) * 5, z: door.z + Math.sin(door.yaw) * 5, y: door.y }, pin: 'Falcons football', range: 60, hint: 'At the door of Mercedes-Benz Stadium, or on its field',
  });

  let game = null, run = 0, last = null;   // run: counts starts and stops, so a start that was stopped while it loads can tell
  async function begin(P, o) {
    const my = ++run, gone = () => my !== run;
    last = null;
    const stop = () => { run++; if (game?.on) game.stop(); else G.release(); };
    if (!(await G.claim(NAME, stop, { allow: [], still: true, digits: true, hands: true, room: P.room }))) return;
    const slow = setTimeout(() => ui.toast('Getting the teams ready', 2400), 700);
    if (A.mode !== 'walk') A.setMode('walk');
    try {
      game ||= (await import('./football_game.js')).create(ctx);
      if (P.room && !gone() && ctx.inside?.key !== P.room) {
        for (let i = 0; !(await ctx.interiors.enter(P.room, { instant: !!o.party })); i++) {   // busy: you were just going through a door
          if (gone()) return;
          if (!ctx.interiors.busy || i > 40) throw new Error('the stadium did not open');
          await new Promise((ok) => { setTimeout(ok, 250); });
        }
        if (gone() && ctx.interiors.visit && ctx.activity === ctx.interiors.visit) ctx.interiors.leave({ instant: true });
      }
      if (!gone()) await game.start(P, { ...o, first: last, retry: () => play(P, o.level) }, gone);
    } catch (e) {
      ctx.report('football', e);
      if (gone()) return;
      stop();
      ui.toast('Football did not load. Refresh the page.', 3600);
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
    G.register({ id: P.id, title: P.title, ...P.at, range: P.range, unit: 'points', pin: P.pin, hint: P.hint });
    G.party({
      id: P.id, title: P.title, live: true, teams: P.sides, unit: 'points', options,
      start: ({ seed, team, opts, late }) => begin(P, { seed, team: team === 1 ? 1 : 0, level: options[opts] ? opts : 0, late, party: true }),
    });
    const prompt = (id, pos, r, when, room) => ctx.interact.add({ id: `${P.id}:${id}`, pos, r, room, beam: BEAM.game, label: `Play football: ${P.title}`, when: () => A.mode === 'walk' && when(), use: () => play(P) });
    prompt('start', new THREE.Vector3(P.at.x, P.at.y ?? ctx.heightAt(P.at.x, P.at.z), P.at.z), P.room ? 2.4 : 24, () => !ctx.activity);
    if (P.room) {   // the middle of the field, from sideline to sideline
      const pos = new THREE.Vector3(0, -1e4, 0);
      ctx.on('interiors:enter', ({ key }) => { const f = key === ROOM && ctx.interiors.room.extra.field; if (f) pos.set(f.x, f.y, f.z); });
      prompt('field', pos, 24, () => ctx.inside?.key === ROOM && ctx.activity === ctx.interiors.visit, ROOM);
    }
  }

  // The mouse is free during a match (cards and players are clicked), and that is no pause: main.js listens after this one.
  document.addEventListener('pointerlockchange', (e) => {
    if (!game?.on) return;
    if (document.pointerLockElement) input.exitLock();   // a menu that closes captures it again
    e.stopImmediatePropagation();
  });
  ctx.party?.on('state', (from, n) => { last = n; game?.hear(from, n); });   // here, not in the game: one that comes while the game loads is not lost
  // For the screens in the stadium: the time and the score of the match that is on
  const board = () => { const s = game?.on && game.state, t = s && Math.ceil(s.clock / 60); return s ? { t: `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, half: s.half, a: s.score[0], b: s.score[1] } : null; };
  ctx.football = { get board() { return board(); }, start: (id, o = {}) => begin(PLACES.find((P) => P.id === id), { seed: 1, level: 0, team: 0, ...o }), state: () => game?.state };
  return { update(dt) { game?.update(dt); } };
}
