// Basketball, the match as you play it: keys, mouse and fingers go into basketball_sim.js, its state goes to basketball_stage.js and to
// the boards of the hall, and this file draws the few words on the screen. Loaded by basketball.js at the first start.
//
// In a party every browser runs the whole match. The host's decides (catches, baskets, whistles, clocks) and sends `state` (pack, 96
// numbers) 7.5 times a second in play (the server lets 8 through) and 4 in breaks; the others send `in` to the host:
//   [2001, dir, flags, rel, press, pass]   dir -1 or 0-31 (32nds of a turn in the court's frame), flags 1 runs 2 holds the shot,
//   rel 0 or how many ms he held it, press 1 jump 2 steal 4 change the player, pass 1-3 (basketball_sim.js, newInput)
// A person is a number in there: codeOf(id, round).
import * as Sim from './basketball_sim.js';
import { createStage } from './basketball_stage.js';
import { banner, matchTeams } from './basketball_teams.js';
import { meterRing } from './ball_parts.js';
import { keyName } from '../ui/controls.js';

const { PHASE, BALL, WHY, ACT, OUT, HZ, codeOf } = Sim, TAU = Math.PI * 2;
const TOP = [Sim.INPUT, 31, 3, 1000, 7, 3], LOW = [Sim.INPUT, -1, 0, 0, 0, 0];
export const checkIn = (n) => Array.isArray(n) && n.length === 6 && n.every((v, i) => Number.isInteger(v) && v >= LOW[i] && v <= TOP[i]);
const steer = (I, dir) => { I.x = dir < 0 ? 0 : Math.cos(dir * TAU / 32); I.y = dir < 0 ? 0 : Math.sin(dir * TAU / 32); };
const many = (t) => t.endsWith('s'), has = (t) => `${t} ${many(t) ? 'have' : 'has'} the ball`, wins = (t) => `${t} ${many(t) ? 'win' : 'wins'}`;   // the Hawks have, Georgia has
export const time = (ticks) => { const t = Math.ceil(ticks / HZ); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export const period = (s) => (s.phase === PHASE.END ? 'FINAL' : s.phase === PHASE.HALF ? 'HALF' : ['1ST', '2ND', 'EXTRA'][s.half - 1]);

// What happened, in plain words. shot: how your own shot ended, if it was yours. close: a lay-up or dunk, which has no meter
export function told(s, who, shot, close) {
  const { why, i, pts } = s.res, t = i >= 0 ? Sim.teamOf(i) : 0, next = `${has(who[s.next.team])}.`;
  switch (why) {
    case WHY.MADE: return `${pts === 3 ? 'Three points' : pts === 2 ? 'Two points' : 'One point'}, ${who[t]}.`;
    case WHY.MISS: return !shot ? '' : close ? 'Off the rim.' : shot === OUT.SHORT || shot === OUT.AIR ? 'Short. Hold a little longer.' : shot === OUT.LONG ? 'Long. Let go a little sooner.' : 'Off the rim.';
    case WHY.BLOCK: return `Blocked by ${who[t]}.`;
    case WHY.STEAL: return `${who[t]} ${many(who[t]) ? 'take' : 'takes'} the ball.`;
    case WHY.SHOTFOUL: return `Foul on the shot. One free throw for ${pts} points, ${who[1 - t]}.`;
    case WHY.FOUL: return `Foul. ${next}`;
    case WHY.OUT: return `Out of bounds. ${next}`;
    case WHY.LATE: return `14 seconds without a shot. ${next}`;
    default: return '';
  }
}
// Counts what you did into T.own, the numbers of the card. m: who you were before this step. Returns null, or { shot, close } for told()
// when something has happened. T.saw: the shot was seen in the air; a dunk can be over between two states of the host.
export function tally(T, s, m) {
  const b = s.ball, flies = b.st === BALL.SHOT, { why, i, pts } = s.res, own = T.own;
  if (flies && !T.flies) { T.saw = true; T.shot = b.from >= 0 && b.from === m ? b.out : 0; T.close = s.act[b.from] === ACT.LAYUP || s.act[b.from] === ACT.DUNK; }
  T.flies = flies;
  if (s.count === T.count) return null;
  T.count = s.count;
  const missed = !T.saw && i === m && (why === WHY.MADE || why === WHY.MISS), how = { shot: missed ? OUT.OFF : T.shot, close: missed || T.close };
  if (why === WHY.MADE && how.shot) { own.pts += pts; if (pts === 3) own.threes++; }
  if (i >= 0 && i === m) { if (why === WHY.REBOUND) own.boards++; if (why === WHY.STEAL || why === WHY.BLOCK) own.steals++; }
  if (!flies) { T.saw = false; T.shot = 0; }
  return how;
}

const CSS = `
.rb-bb-on :is(.rb-readout, .rb-compass, .rb-mini, .rb-hotbar, .rb-hint, .rb-wp, .rb-panels) { display: none !important; }
.rb-root.rb-bb-on .rb-mp { --mp-top: 10px; }
body:has(.rb-bb-on) .rb-gquit { top: calc(var(--tt) + 3px); right: var(--te); }   /* where the small map was: off the words */
@media (max-width: 1000px) and (orientation: landscape) { .rb-root.rb-bb-on .rb-mp { --mp-top: 112px; } .rb-root.rb-bb-on .rb-banner { top: calc(112px + env(safe-area-inset-top)); } }   /* the chat button and the banner: under the score and the words */
.rb-bb { position: absolute; inset: 0; overflow: hidden; pointer-events: none; font: 600 14px/1.35 var(--rb-font, ui-monospace, monospace); color: #fff; }
.rb-root:not([data-state="play"]) .rb-bb { visibility: hidden; }
.rb-bb-top { position: absolute; left: 50%; top: calc(10px + env(safe-area-inset-top)); transform: translateX(-50%); zoom: var(--ui, 1); text-align: center; width: max-content; max-width: 94vw; }
.rb-bb-line { display: inline-flex; align-items: stretch; background: rgba(0,26,50,.88); white-space: nowrap; }
.rb-bb-line > span { padding: 6px 12px; min-width: 2ch; } .rb-bb-line .t { border-left: 6px solid var(--c); } .rb-bb-line .t + .c { min-width: 9ch; }
.rb-bb-line b { font-size: 20px; line-height: 1; margin-left: 5px; } .rb-bb-line small { font: inherit; } .rb-bb-line i { display: none; font-style: normal; }
.rb-bb-line .t::after { content: ''; display: inline-block; width: 8px; height: 8px; margin: 0 0 2px 8px; border-radius: 50%; background: transparent; } .rb-bb-line .t.ball::after { background: #E88A3C; }
.rb-bb-shot { display: block; width: 44px; margin: 0 auto; padding: 2px 0; background: rgba(0,26,50,.88); font-size: 17px; line-height: 1.25; color: #FFD15C; } .rb-bb-shot.low { background: #B3211E; color: #fff; } .rb-bb-shot:empty { visibility: hidden; }
.rb-bb-say { width: max-content; max-width: 100%; box-sizing: border-box; margin: 5px auto 0; padding: 4px 11px; background: rgba(0,26,50,.78); white-space: normal; } .rb-bb-say:empty { visibility: hidden; }
.rb-bb-tag, .rb-bb-name { position: absolute; left: 0; top: 0; will-change: transform; }
.rb-bb-tag b { display: block; width: 24px; margin: -24px 0 0 -12px; border-radius: 12px; text-align: center; line-height: 24px; background: #FFD15C; border: 1px solid #fff; box-sizing: border-box; color: #001c36; }
.rb-bb-to { position: absolute; left: 0; top: 0; width: 22px; height: 15px; margin: -15px 0 0 -11px; background: #FFD15C; clip-path: polygon(0 0, 100% 0, 50% 100%); will-change: transform; }
.rb-bb-name { font-size: 12px; white-space: nowrap; text-shadow: 0 1px 2px #000, 0 0 6px rgba(0,0,0,.8); }
.rb-bb-name b { display: block; transform: translate(-50%, -100%); max-width: 110px; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
.rb-bb [hidden] { display: none; }
@media (max-width: 1000px) { .rb-bb-line small { display: none; } .rb-bb-line i { display: inline; } }
@media (orientation: portrait) and (max-width: 760px) { .rb-bb-top { top: calc(62px + env(safe-area-inset-top)); } .rb-bb-line > span { padding: 6px 8px; } }`;

export function create(ctx) {
  const { ui, input, avatar: A, games: G } = ctx, net = ctx.multiplayer?.net, host = document.querySelector('.rb-root') || document.body;
  const touch = () => ctx.isTouch || input.state.touch, el = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
  const set = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } };
  const _p = { x: 0, y: 0, on: false }, names = new Map();
  const key = (a) => keyName(Object.keys(input.HANDS).find((c) => input.HANDS[c] === a));   // the right hand's keys (input.js): K shoots, J passes, L steals, U I pass to 1 2
  let M = null, css = null, ring = null;   // M: the match that is on

  // ---------------------------------------------------------------- start and end
  async function start(P, o, gone) {
    const teams = matchTeams(P.key, o.seed), { extra: X, kit } = ctx.interiors.room, w = (x, y, z) => kit.toWorld(x, y, z).toArray();
    const place = { key: P.key, ...X.field, away: X.away, net: X.net };
    const bench = [X.bench?.home, X.bench?.away].filter((b) => b?.length).map((b) => { const x = b.map((p) => p[0]); return [[Math.min(...x) - 0.4, b[0][1]], [Math.max(...x) + 0.4, b[0][1]], 0, b.length, 0, 1]; });
    place.rows = [...X.rows, ...bench].map(([a, b, y, , dx, dz]) => { const p = w(a[0], y, a[1]), q = w(b[0], y, b[1]), d = w(a[0] + dx, y, a[1] + dz); return [...p, q[0], q[2], d[0] - p[0], d[2] - p[2]]; });   // the match fills the seats
    const stage = await createStage(ctx, place, teams);
    if (gone()) { stage.dispose(); return; }
    const party = !!o.party && ctx.party.playing, round = party ? ctx.party.mine.round : 0, at = w(1.1 * Math.min(5, party ? ctx.party.slot : 0), 0, -6.5);   // in front of the scorers' table: the avatar waits there, hidden
    M = {
      P, o, place, stage, teams, party, round, team: o.team, who: teams.map((t) => t.name), board: X.show, me: codeOf(party ? net.id : 'me', round), s: Sim.create({ seed: o.seed & 0xffffff, level: o.level, line: P.key === 'sf' ? 1 : 0 }),
      inputs: new Map(), others: new Map(), acc: 0, dir: -1, run: false, had: false, lock: false, synced: false, rivals: false, rollT: 0, sendT: 0, sentPhase: -1, sentKey: '',
      count: 0, phase: -1, shot: 0, close: false, saw: false, flies: false, own: { pts: 0, threes: 0, boards: 0, steals: 0 }, score: '', word: null, sayT: 0, endT: 0, ringT: 0, boardT: 0, boardKey: '', tags: [], names: [],
      teach: G.get(P.id).plays ? {} : { shot: 1, pass: 1, steal: 1 }, bench: new ctx.THREE.Vector3(...at),
    };
    M.inputs.set(M.me, M.in = Sim.newInput()); M.out = Sim.newInput();
    build();
    G.teleport(M.bench.x, M.bench.z, place.yaw + Math.PI / 2, M.bench.y);
    roll();
    if (o.first) hear(ctx.party?.mine?.host, o.first);   // joined late: the match as it is
    if (M.s.phase === PHASE.END) { ui.toast('That match just ended.', 2600); stop(); return; }
    ui.banner(`${M.who[0]} – ${M.who[1]}`, `You play for ${M.who[M.team]}`, 2600);
    G.progress(M.s.score[M.team]);
  }
  function close() {
    const m = M;
    M = null;
    if (!m) return;
    m.hud.remove(); ring.el.hidden = true;
    host.classList.remove('rb-bb-on');
    ctx.emit('ui:buttons', { owner: 'basketball', buttons: [] });
    input.state.arrowLook = ctx.save.get('settings', null)?.arrows !== 'move';
    peers(null);
    if (A.object) A.object.visible = A.mode === 'walk';
    m.board?.(null);
    m.stage.dispose();
  }
  // Quit, by the player or because the party's round is being closed: then the score so far counts and gets its card.
  function stop() {
    if (M?.party && ctx.party.mine?.ending) { result(); return; }
    close();
    G.release();
  }
  function result() {
    const { P, o, s, team, who, own, rivals, party } = M, [a, b] = s.score, mine = s.score[team], other = s.score[1 - team], over = s.phase === PHASE.END, was = G.get(P.id).best;
    const medal = over && mine > other && !o.late ? Math.min(o.level + 1, rivals ? 2 : 3) : 0;
    close();
    G.finish({
      id: P.id, title: !over ? 'Ended early' : a === b ? 'Draw' : wins(who[a > b ? 0 : 1]), value: mine, show: `${a} – ${b}`, medal, best: false,
      next: medal || !over ? null : mine > other ? 'Play a whole match for a medal' : 'Win for a medal',
      lines: [{ k: 'Your points', v: own.threes ? `${own.pts}, with ${own.threes} three${own.threes > 1 ? 's' : ''}` : String(own.pts) }, { k: 'Rebounds', v: String(own.boards) }, { k: 'Steals and blocks', v: String(own.steals) }, { k: 'Most points of the team', v: String(Math.max(was || 0, mine)), hi: mine > (was || 0) }],
      retry: party && ctx.party.mine?.members.length > 1 ? null : o.retry,
    });
  }

  // ---------------------------------------------------------------- who is in
  const runs = () => !M.party || !ctx.party.mine || ctx.party.isHost;   // this browser decides
  function roll() {   // twice a second
    const list = M.party ? ctx.party.others() : [], order = M.party ? ctx.party.mine?.members || [] : [], men = [[], []];
    M.others.clear(); names.clear();
    for (const o of list) { const code = codeOf(o.id, M.round); M.others.set(o.id, code); names.set(code, o.name); }
    for (const m of order) { const c = m.id === net.id ? M.me : M.others.get(m.id); if (c) men[m.team].push(c); }
    if (!men[M.team].includes(M.me)) men[M.team].push(M.me);   // alone, or out of reach of the server: you play on
    if (men[1 - M.team].length) M.rivals = true;
    M.s.men = men;
    for (const code of M.inputs.keys()) if (code !== M.me && !names.has(code)) M.inputs.delete(code);
    if (M.party) peers(M.others);
  }
  // The others' avatars wait beside yours: hidden, with their names, while they play.
  function peers(ids) {
    for (const o of ctx.scene.children) {
      if (o.name !== 'remote-player') continue;
      const id = o.userData.playerId, show = !ids?.has(id);
      if (o.visible === show) continue;
      o.visible = show;
      if (o.userData.tag) o.userData.tag.visible = show && !net.muted(id);
    }
  }

  // ---------------------------------------------------------------- messages
  function hear(from, n) {   // the host's state
    if (!M?.party || runs() || from !== ctx.party.mine.host || !Sim.check(n)) return;
    if (M.synced) Sim.sync(M.s, n, Sim.mineOf(M.s, M.me)); else Sim.unpack(M.s, n);
    M.synced = true;
    // the others' sticks stay with the host: here they go on the way they went
    const s = M.s;
    for (let i = 0; i < Sim.N; i++) {
      const code = s.who[i];
      if (!code || code === M.me) continue;
      const v = Math.hypot(s.vx[i], s.vy[i]), I = inputOf(code);
      I.x = v > 1 ? s.vx[i] / v : 0; I.y = v > 1 ? s.vy[i] / v : 0; I.run = v > 5.6;
    }
  }
  const inputOf = (code) => M.inputs.get(code) || M.inputs.set(code, Sim.newInput()).get(code);
  ctx.party?.on('in', (from, n) => {
    const code = M?.party && M.others.get(from);
    if (!code || !checkIn(n)) return;
    const I = inputOf(code), [, dir, flags, rel, press, pass] = n;
    steer(I, dir); I.run = !!(flags & 1); I.hold = !!(flags & 2);
    I.rel ||= rel; I.pass ||= pass; if (press & 1) I.jump = 1; if (press & 2) I.steal = 1; if (press & 4) I.swap = 1;
  });
  function hit(what, v = 1) { M.in[what] = v; if (!runs()) M.out[what] = v; }   // a press: for the next step here, and for the host
  function talk(dt) {
    const s = M.s, O = M.out;
    M.sendT += dt;
    if (runs()) {
      const wait = !M.others.size ? 1 : s.phase === PHASE.LIVE || s.phase === PHASE.FREE || s.phase === PHASE.TIP ? 0.132 : 0.249;
      if (s.phase === M.sentPhase && M.sendT < wait) return;
      ctx.party.send('state', Sim.pack(s));
      M.sentPhase = s.phase;
    } else {
      const flags = (M.run ? 1 : 0) + (M.in.hold ? 2 : 0), key = `${M.dir} ${flags}`, now = O.rel || O.jump || O.steal || O.swap || O.pass || (flags ^ (M.sentFlags || 0)) & 2;   // a press and the two ends of a shot go at once
      if (!now && M.sendT < (key !== M.sentKey ? 0.1 : 1)) return;
      ctx.party.send('in', [Sim.INPUT, M.dir, flags, O.rel, O.jump + O.steal * 2 + O.swap * 4, O.pass], 'host');
      M.sentKey = key; M.sentFlags = flags; O.rel = O.jump = O.steal = O.swap = O.pass = 0;
    }
    M.sendT = 0;
  }

  // ---------------------------------------------------------------- keys, mouse, fingers
  const mine = () => Sim.mineOf(M.s, M.me), HOLD = () => (touch() ? 'Hold SHOOT, let go on green.' : `Hold ${key('jump')}, let go on green.`);
  function read() {
    const s = M.s, I = M.in, mv = input.move, m = mine(), b = s.ball, ball = m >= 0 && Sim.holder(s) === m && (s.phase === PHASE.LIVE || s.phase === PHASE.FREE), down = input.held('jump') || input.held('fire');
    M.dir = Math.hypot(mv.x, mv.y) > 0.25 ? (Math.round((Math.atan2(-mv.y, mv.x) * 32) / TAU) + 32) % 32 : -1;   // right on the screen is +x, up is -y: the camera stands at +y
    M.run = M.dir >= 0 && input.held('sprint');
    steer(I, M.dir); I.run = M.run;
    if (ball !== M.had) { M.had = ball; M.lock = down; }   // a button that was down already means nothing new when the ball changes hands
    if (!down) M.lock = false;
    const hold = !M.lock && (ball || s.phase === PHASE.TIP) && (down || input.pressed('jump') || input.pressed('fire'));   // a press shorter than a frame counts, too
    if (ball && I.hold && !hold && s.act[m] === ACT.SHOOT) { const ms = Math.round((s.at[m] * 1000) / HZ); hit('rel', Math.max(1, Math.min(1000, ms))); if (ms >= 100) M.teach.shot = 0; else say(HOLD(), 2); }
    I.hold = hold;
    const other = input.pressed('interact') || input.pressed('ability');
    if (ball) {
      if (s.phase !== PHASE.LIVE || s.act[m] === ACT.SHOOT) return;
      if (input.pressed('slot1')) hit('pass', 1); else if (input.pressed('slot2')) hit('pass', 2); else if (other) hit('pass', 3);
      if (I.pass) M.teach.pass = 0;
    } else if (m >= 0 && (s.phase === PHASE.LIVE || s.phase === PHASE.TIP)) {
      if (input.pressed('jump')) hit('jump');
      if (input.pressed('fire')) { hit('steal'); M.teach.steal = 0; }
      if (other) hit('swap');
    }
  }

  // ---------------------------------------------------------------- what is on the screen
  function build() {
    if (!css) { css = el('style', '', document.head); css.textContent = CSS; ring = meterRing(); }
    host.classList.add('rb-bb-on');
    const hud = M.hud = el('div', 'rb-bb', host), top = el('div', 'rb-bb-top', hud), line = el('div', 'rb-bb-line', top);
    const team = (t) => { const e = el('span', 't', line); e.style.setProperty('--c', banner(t)); el('small', '', e).textContent = t.name; el('i', '', e).textContent = t.short; return [e, el('b', '', e)]; };
    const home = team(M.teams[0]); M.clock = el('span', 'c', line); M.line = [home, team(M.teams[1])];
    M.shotEl = el('div', 'rb-bb-shot', top);
    M.say = el('div', 'rb-bb-say', top); M.say.setAttribute('role', 'status');
    for (let i = 0; i < 2; i++) { const t = el('div', 'rb-bb-tag', hud); el('b', '', t).textContent = key(`slot${i + 1}`); t.hidden = true; M.tags.push(t); }
    M.to = el('div', 'rb-bb-to', hud); M.to.hidden = true;
  }
  const say = (text, secs = 0) => { set(M.say, text); M.sayT = secs ? ctx.time + secs : 0; };
  const put = (e, i) => {   // a tag over athlete i
    M.stage.at(i, _p);
    if (e.hidden === _p.on) e.hidden = !_p.on;
    if (_p.on) e.style.transform = `translate(${_p.x.toFixed(1)}px,${_p.y.toFixed(1)}px)`;
  };
  // Fingers: an arrow over the mate PASS would go to, at the edge of the screen when he is not on it
  function passMark(m) {
    const on = M.had && M.s.phase === PHASE.LIVE && touch();
    if (M.to.hidden === on) M.to.hidden = !on;
    if (!on) return;
    M.stage.at(Sim.passTo(M.s, m, { x: M.in.x, y: M.in.y, pass: 3 }), _p);
    const x = Math.max(18, Math.min(innerWidth - 18, _p.x)), y = Math.max(150, Math.min(innerHeight - 190, _p.y)), a = x === _p.x ? 0 : Math.atan2(_p.y - y, _p.x - x) - Math.PI / 2;
    M.to.style.transform = `translate(${x.toFixed(1)}px,${(a ? y + 30 : _p.y).toFixed(1)}px) rotate(${a.toFixed(2)}rad)`;
  }
  function tags() {
    const s = M.s, m = mine(), pass = M.had && s.phase === PHASE.LIVE && !touch(), list = pass ? Sim.mates(m) : [];
    M.tags.forEach((t, j) => { if (pass) put(t, list[j]); else if (!t.hidden) t.hidden = true; });
    let k = 0;
    for (let i = 0; i < Sim.N; i++) {
      const name = s.who[i] && s.who[i] !== M.me && names.get(s.who[i]);
      if (!name || list.includes(i)) continue;   // his number is there
      const e = M.names[k] ||= el('div', 'rb-bb-name', M.hud);
      k++; set(e.firstChild || el('b', '', e), name); put(e, i);
    }
    for (; k < M.names.length; k++) if (!M.names[k].hidden) M.names[k].hidden = true;
  }
  function meter(dt) {   // the ring at your feet while you hold the shot, and a moment after
    const s = M.s, m = mine(), on = m >= 0 && s.act[m] === ACT.SHOOT;
    if (on) { M.ringT = 0.45; ring.arcs(Sim.GREEN / Sim.FILL, Sim.green(s, m) / Sim.FILL); ring.fill(Math.min(1, s.at[m] / HZ / Sim.FILL).toFixed(3)); M.ringI = m; } else M.ringT -= dt;
    const free = s.phase === PHASE.FREE && M.had && !on, show = on || M.ringT > 0;
    if (ring.el.hidden === show) ring.el.hidden = !show;
    set(ring.text, ''); ring.text.hidden = true;
    if (show) { M.stage.at(M.ringI, _p, 0.1); ring.el.style.transform = `translate(${_p.x.toFixed(1)}px,${_p.y.toFixed(1)}px) scale(.8)`; }
    if (free && !M.say.textContent) say(HOLD());
  }
  function word() {   // what the buttons do now
    const s = M.s, m = mine();
    if (m < 0) return s.phase === PHASE.HALF || s.phase === PHASE.END ? '' : 'out';   // more than three on your side, or you have just come
    if (s.phase === PHASE.FREE) return M.had ? 'free' : '';
    if (s.phase === PHASE.TIP) return 'tip';
    if (s.phase !== PHASE.LIVE) return '';
    return M.had ? 'ball' : Sim.teamOf(m) === s.off ? 'mate' : 'guard';
  }
  const BUTTONS = { free: [['jump', 'SHOOT']], tip: [['jump', 'JUMP']], ball: [['jump', 'SHOOT'], ['ability', 'PASS']], mate: [['jump', 'JUMP'], ['ability', 'SWITCH']], guard: [['jump', 'BLOCK'], ['ability', 'SWITCH'], ['fire', 'STEAL', 1]], out: [], '': [] };   // STEAL after SWITCH: it must not lie where PASS was
  function lines(dt) {
    const s = M.s, sc = s.score.join(), at = s.phase === PHASE.HALF || s.phase === PHASE.END || s.phase === PHASE.TIP ? -1 : s.off, shot = s.phase === PHASE.LIVE || s.phase === PHASE.DEAD ? Math.ceil(s.shot / HZ) : null;
    M.line.forEach(([e, b], i) => { set(b, String(s.score[i])); if (e._b !== (at === i)) { e._b = at === i; e.classList.toggle('ball', e._b); } });
    set(M.clock, s.phase === PHASE.HALF ? 'Half-time' : `${['1st', '2nd', 'Extra'][s.half - 1]} ${time(s.clock)}`);
    set(M.shotEl, shot === null || s.half === 3 && s.clock < s.shot ? '' : String(shot)); const low = shot !== null && shot < 6; if (M.low !== low) { M.low = low; M.shotEl.classList.toggle('low', low); }
    if (sc !== M.score) { M.score = sc; G.progress(s.score[M.team]); }
    const w = word();
    if (w !== M.word) {
      M.word = w;
      ctx.emit('ui:buttons', { owner: 'basketball', buttons: [...BUTTONS[w].map(([action, label, late]) => ({ action, label, late })), ...['transform', 'slot1', 'scan', 'map'].map((action) => ({ action, hidden: true })), ...(BUTTONS[w].length ? [] : [{ action: 'jump', hidden: true }])] });
      teach(w);
    }
    if (M.sayT && ctx.time > M.sayT) { say(''); teach(w); }
    if ((M.boardT -= dt) < 0) {
      M.boardT = 0.25;
      const key = [sc, time(s.clock), shot, period(s), s.phase === PHASE.DEAD ? s.count : ''].join('|');
      if (key !== M.boardKey) {
        M.boardKey = key;
        const r = s.res, up = (t) => t.toUpperCase(), [a, b] = s.score;
        M.board?.({ home: up(M.who[0]), away: up(M.who[1]), short: M.teams.map((t) => t.short), colors: M.teams.map(banner), score: [a, b], clock: time(s.clock), shot, period: period(s),
          note: s.phase === PHASE.END ? (a === b ? 'DRAW' : up(wins(M.who[a > b ? 0 : 1]))) : s.phase === PHASE.HALF ? (s.half === 1 ? 'HALF TIME' : 'EXTRA TIME') : s.phase === PHASE.DEAD && r.why === WHY.MADE && r.pts === 3 ? '3 POINTS' : '' });
      }
    }
  }
  function teach(w) {   // three hints in the first match, each until you did it
    if (M.sayT) return;
    const T = M.teach, t = touch();
    say(w === 'out' ? 'You come in at the next whistle.' : w === 'ball' && T.shot ? `${HOLD()} Near the basket: run and tap it.`
      : w === 'ball' && T.pass ? (t ? 'PASS gives it to the player you steer at.' : `${key('interact')} passes to the player you steer at, ${key('slot1')} and ${key('slot2')} to that player.`)
        : w === 'guard' && T.steal ? (t ? 'STEAL reaches for the ball, BLOCK jumps at a shot.' : `${key('fire')} reaches for the ball, ${key('jump')} jumps at a shot, ${key('interact')} changes the player.`) : w === 'tip' ? (t ? 'Tap JUMP when the ball comes down.' : `Press ${key('jump')} when the ball comes down.`) : '');
  }

  // ---------------------------------------------------------------- what happens, seen from the state. m: who you were before this step
  function watch(m) {
    const s = M.s, how = tally(M, s, m), text = how && told(s, M.who, how.shot, how.close);
    if (text) say(text, 2.4);
    if (s.phase === M.phase) return;
    const was = M.phase;
    M.phase = s.phase;
    if (s.phase === PHASE.HALF) ui.banner(s.half === 1 ? 'HALF TIME' : 'EXTRA TIME', s.half === 1 ? `${s.score[0]} – ${s.score[1]}` : 'The next basket wins', 3000);
    else if (s.phase === PHASE.LIVE && was === PHASE.DEAD && s.half === 2 && s.clock > 89 * HZ && mine() >= 0) say(`Now you shoot at the ${Sim.dir(s, M.team) > 0 ? 'right' : 'left'} basket.`, 3);
    else if (s.phase === PHASE.LIVE && was === PHASE.TIP && mine() >= 0) say(`You shoot at the ${Sim.dir(s, M.team) > 0 ? 'right' : 'left'} basket.`, 3);
    else if (s.phase === PHASE.END) { const [a, c] = s.score; say(''); ui.banner(a === c ? 'DRAW' : wins(M.who[a > c ? 0 : 1]).toUpperCase(), `${a} – ${c}`, 2800); }
  }

  function update(dt) {
    if (!M || !G.live) return;
    if (A.mode !== 'walk' || !ctx.inside) { stop(); return; }
    input.state.arrowLook = false;   // the arrows run
    A.pos.copy(M.bench); A.vel.set(0, 0, 0); A.grounded = true; A.object.visible = false;
    if ((M.rollT -= dt) < 0) { M.rollT = 0.5; roll(); }
    read();
    if (M.party) talk(dt);
    const boss = runs(), s = M.s;
    M.acc = Math.min(M.acc + dt * HZ, 6);
    for (; M.acc >= 1; M.acc--) { const m = mine(); Sim.step(s, M.inputs, boss); watch(m); }
    if (s.phase === PHASE.END && (M.endT += dt) > 3) { result(); return; }
    M.stage.draw(s, { mine: mine(), team: M.team }, dt);
    lines(dt); tags(); passMark(mine()); meter(dt);
  }

  return { get on() { return !!M; }, get state() { return M && { ...M.s, me: mine(), team: M.team, boss: runs(), had: M.had, word: M.word, say: M.say.textContent, own: M.own, others: M.others.size, synced: M.synced, names: M.who }; }, start, stop, update, hear };
}
