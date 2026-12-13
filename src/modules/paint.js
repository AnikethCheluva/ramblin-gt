// Last Jacket Standing, boot part: a paintball battle royale over the whole map, as a minigame. Loaded after the first frame
// (main.js; tools/build.mjs AFTER), so it costs the boot nothing. It pins the start on Tech Green, joins the party list and keeps
// the host's 'state' until the game is loaded; the game itself (paint_game.js with paint_stage.js, paint_rules.js, paint_bots.js and
// paint_spots.js) loads at the first start.
//   ctx.paint = { makeVisual(kind), start({ opt, seed }), game (once loaded), debug (once loaded) }
//   makeVisual: another player's form in a round (multiplayer.js, modes veh:pb_<kind>): hive (aboard, nothing shown), foot, fall and
//   m<train> (aboard a MARTA train: src/interiors/marta.js places them) (null: the character itself), wing, scoot, truck, ride (a passenger: the character seated), out (spectating: nothing).
// A round is a world of its own (ctx.seen, read by multiplayer.js): who plays one is not there for anyone outside it (a player in a
// round sends a veh:pb_ mode, on foot too: veh:pb_foot), and in it only the players of the same round are there.
import { BEAM } from './beams.js';
import { CONTROLS } from '../ui/controls.js';

export const TITLE = 'Last Jacket Standing', START = { x: -36, z: -30 };
const OPTIONS = ['Solo', 'Duos (2)', 'Squads (4)'].flatMap((m, i) => ['Freshman', 'Sophomore', 'Senior'].map((s, j) => ({ label: `${m} · ${s} bots`, value: i * 3 + j })));
// a party's list starts with the squad modes (party.js makes a new party with the first): friends who team up play on one squad
const PARTY_OPTIONS = [...OPTIONS.slice(3), ...OPTIONS.slice(0, 3)];
// its rows of the controls line and sheet (src/ui/controls.js): on foot, in the air, in a vehicle, watching. controls(mode) picks them.
// A round lends the keys players of the kind expect (paint_game.js start: E take, R reload, Tab pouch): the rows name them.
function addControls() {
  const [MOVE, RUN, JUMP, , CHAT, , MAP] = CONTROLS.walk[1], DRIVE = CONTROLS.drive[1][0], WASD = MOVE[0];
  const TAKE = (word, text) => [['KeyE'], word, `Paintball: ${text}`, ['interact', 'KeyJ']];
  Object.assign(CONTROLS, {
    paint: [TITLE, [MOVE, ['Click', 'fire', 'Paintball: fire, or use the pouch item (also F, L)'], ['Right click', 'aim', 'Paintball: aim (hold), slower view; the Theodolite scopes (also G, ;)'],
      TAKE('take', 'take, open (hold), tune up (hold), get in; hold by a splatted squadmate to rinse'), [['KeyR'], 'reload', 'Paintball: reload (also ,)'],
      ['1 2', 'markers', 'Paintball: marker 1 or 2 (again: reload)'], [['Tab'], 'pouch', 'Paintball: the pouch (again: its next kind; also 3)'], RUN, JUMP, MAP, CHAT]],
    paintAir: ['', [[WASD, 'steer', 'Paintball: steer in the air; W dives, S floats'], [['jump'], 'jump, glider', 'Paintball: jump from the Hive, open the glider'], ['Mouse', 'look', 'Look; the glider view follows a turn'], MAP, CHAT]],
    paintCar: ['', [DRIVE, TAKE('get out', 'get in and out'), [['jump'], 'brake', 'Handbrake'], [['horn'], 'horn', 'Horn'], MAP, CHAT]],
    paintRide: ['', [TAKE('get out', 'get in and out'), ['Click', 'fire', 'Paintball: a passenger fires'], ['Mouse', 'look', 'Look'], MAP, CHAT]],
    paintOut: ['', [[['left', 'right'], 'watch', 'Paintball: watch another jacket (also click, right click)'], TAKE('results (hold)', 'hold for the results'), MAP, CHAT]],
  });
}
const controls = (mode) => (mode === 'walk' ? 'paint' : mode === 'veh:pb_out' ? 'paintOut' : /^veh:pb_(hive|fall|wing)$/.test(mode) ? 'paintAir' : mode === 'veh:pb_ride' ? 'paintRide' : mode.startsWith('veh:pb_') ? 'paintCar' : '');

// main.js, a moment after the first frame: the pin, the party entry and an updater
export async function start(ctx, updaters) { const u = await init(ctx); if (u) updaters.push({ name: 'paint', fn: u.update }); }

export async function init(ctx) {
  const { THREE, ui, games: G, avatar: A } = ctx;
  if (!G) return null;
  addControls();
  let game = null, loading = null, last = null, run = 0;
  const load = () => (loading ||= import('./paint_game.js').then((m) => { game = m.create(ctx, { last: () => last, home: START }); ctx.paint.game = game; ctx.paint.debug = game.debug; return game; }));
  const shells = [];   // other players' forms made before the stage was loaded
  ctx.paint = {
    TITLE, OPTIONS, game: null, debug: { load: async () => (await load()).debug.load() },   // tests: a round to look at
    makeVisual(kind) {
      if (kind === 'fall' || kind === 'foot' || kind[0] === 'm') return null;
      const o = new THREE.Group();
      o.name = `paint:${kind}`;
      o.userData.tagY = kind === 'truck' ? 2.6 : 2.2;
      if (kind === 'ride' || kind === 'scoot' || kind === 'truck' || kind === 'wing') o.userData.seat = kind === 'wing' ? [0.2, 0] : kind === 'scoot' ? [0.85, 0.1] : [1.25, 0.4];
      if (kind === 'scoot') Object.assign(o.userData, { size: [0.35, 0.8] });
      if (kind === 'truck') Object.assign(o.userData, { size: [1.05, 3], base: [1.85, 0.8] });
      shells.push([o, kind]);
      import('./paint_stage.js').then((S) => { for (const [g, k] of shells.splice(0)) S.fillVisual(ctx, g, k); }).catch((e) => ctx.report('paint', e));
      return o;
    },
    start: (o = {}) => begin({ seed: o.seed ?? Math.floor(Math.random() * 2 ** 30), opt: o.opt ?? 0, late: false, party: false }),
  };

  async function begin(o) {
    const my = ++run;
    const stop = () => { run++; if (game?.on) game.stop(); else G.release(); };
    if (!(await G.claim(TITLE, stop, { allow: [], hands: true, digits: true, timed: true, controls }))) return;
    const slow = setTimeout(() => ui.toast('Filling the Hive', 2400), 700);
    try {
      await load();
      if (my === run) await game.start(o);
    } catch (e) {
      ctx.report('paint', e);
      if (my === run) { stop(); ui.toast('Last Jacket Standing did not load. Refresh the page.', 3600); }
    } finally { clearTimeout(slow); }
  }
  // From the pin: alone, or a round of one that others can join while nobody else is online
  async function play() {
    const how = !ctx.party ? true : await ctx.party.ask('paint');
    if (!how) return;
    const opt = await ui.choose(`${TITLE}: 32 jackets drop in, the last squad up wins`, OPTIONS);
    if (opt == null) return;
    if (how === 'open' && !ctx.activity) ctx.party.host('paint', opt, 0);
    else begin({ seed: Math.floor(Math.random() * 2 ** 30), opt, late: false, party: false });
  }

  // others online: 0 not there, 1 there without a name tag or map arrow (an enemy in my round), 2 all
  ctx.seen = (id, mode) => (game?.on ? game.seen(id, mode) : /^veh:pb_/.test(mode || '') ? 0 : 2);
  G.register({ id: 'paint', title: TITLE, x: START.x, z: START.z, range: 300, unit: 'outlasted', pin: TITLE, hint: 'On foot on Tech Green, at the pink beam' });
  G.party({
    id: 'paint', title: TITLE, live: true, unit: 'outlasted', options: PARTY_OPTIONS,
    start: ({ seed, opts, late }) => begin({ seed, opt: OPTIONS[opts] ? opts : 0, late, party: true }),
  });
  ctx.interact.add({
    id: 'paint:start', pos: new THREE.Vector3(START.x, ctx.heightAt(START.x, START.z), START.z), r: 3, beam: BEAM.game, label: `Board the Hive: ${TITLE}`,
    when: () => A.mode === 'walk' && !ctx.activity, use: play,
  });
  ctx.party?.on('state', (from, n) => { last = n; game?.hear('state', from, n); });   // here: a state that comes while the game loads is kept
  return { update(dt) { game?.update(dt); ctx.paint.stageTick?.(dt); } };
}
