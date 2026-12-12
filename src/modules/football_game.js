// Football, the match as you play it: keys, mouse and fingers go into football_sim.js, its state goes to football_stage.js, and
// this file draws the few words on the screen. Loaded by football.js at the first start.
//
// In a party every browser runs the whole match. The host's decides (catches, tackles, score) and sends `state` (pack, 154
// numbers) 7 times a second in a play and 4 between plays (the server passes on 8); the others send `in` [dir, run, act, pass, swap, pick] to the host.
//   dir -1 or 0-31 (32nds of a turn in the field's frame), run 0 1, act 0 or pressed (for a kick: at which tick), pass 1-3, swap 1, pick 1-5
// A person is a number in there: codeOf(id, round).
import * as Sim from './football_sim.js';
import { createStage } from './football_stage.js';
import { matchTeams } from './football_teams.js';
import { keyName } from '../ui/controls.js';

const { PHASE, BALL, WHY, YD, GOAL, HZ } = Sim, TAU = Math.PI * 2;
// ponytail: two people of a match of 14 share a code in 0.3% of rounds and then steer one player; an agreed list if it matters
export function codeOf(id, round) {
  let h = 0x811c9dc5;
  for (const c of `${id}:${round}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return 1 + ((h >>> 0) % 32766);
}
export const checkIn = (n) => Array.isArray(n) && n.length === 6 && n.every((v, i) => Number.isInteger(v) && v >= (i ? 0 : -1) && v <= [31, 1, 600, 3, 1, 5][i]);
const steer = (I, dir) => { I.x = dir < 0 ? 0 : Math.cos(dir * TAU / 32); I.y = dir < 0 ? 0 : Math.sin(dir * TAU / 32); };
const yards = (n) => `${Math.abs(n)} yard${Math.abs(n) === 1 ? '' : 's'}`;

const has = (team) => `${team} ${team.endsWith('s') ? 'have' : 'has'} the ball`, wins = (team) => `${team} ${team.endsWith('s') ? 'win' : 'wins'}`;   // the Falcons have, Georgia has

// What happened, in plain words. P: { caught, turned } this play, fresh: his first match; who: the team names.
export function told(s, who, P) {
  const { why } = s.res, off = who[s.off], def = who[1 - s.off], to10 = (x) => Math.max(1, Math.round((Sim.dir(s.off) * (s.ltg - x)) / YD));
  let { yd } = s.res;
  const first = !Sim.gained(s) ? '' : P.fresh ? ' Past the yellow line: four new tries.' : ' First down.', clock = s.clock && s.clock < 30 * HZ ? ' The clock stops.' : '';
  if (!first && s.next.kind === 0 && yd > 0) yd = Math.min(yd, to10(s.los) - to10(s.next.x));   // 9.6 yards are 9 when one more is needed
  const gain = yd > 0 ? `${yards(yd)}.` : yd < 0 ? `${yards(yd)} lost.` : 'No gain.', to = who[s.next.team];
  switch (why) {
    case WHY.TACKLE: case WHY.OUT: return `${P.caught ? 'Caught. ' : why === WHY.OUT ? 'Out of bounds. ' : ''}${gain}${first}${why === WHY.OUT ? clock : ''}`;
    case WHY.INCOMPLETE: return `Not caught. Same place, next try.${clock}`;
    case WHY.TOUCHDOWN: return `Touchdown, ${P.turned ? def : off}.`;
    case WHY.INTERCEPTED: return `Intercepted. ${has(def)}.`;
    case WHY.SAFETY: return `Tackled in the own end zone: 2 points for ${def}.`;
    case WHY.GOOD: return s.down ? 'The kick is good: 3 points.' : 'The kick is good: 1 point.';
    case WHY.MISSED: return s.down ? `No good. ${has(to)}.` : 'No good.';
    case WHY.PUNT: return `Kicked away. ${has(to)}.`;
    case WHY.TOUCHBACK: return `Kicked into the end zone. ${to} start${to.endsWith('s') ? '' : 's'} 20 yards from the goal line.`;
    case WHY.DOWNS: return `Four tries are over. ${has(to)}.`;
    default: return '';
  }
}
// The right end of the line at the top. plain: in somebody's first match 'Try 2, 7 yards' in place of '2nd and 7'; 'long' where there is room
export function situation(s, plain = '') {
  if (s.phase === PHASE.BREAK || s.phase === PHASE.END) return '';
  if (!s.down) return 'Kick';
  const d = Sim.dir(s.off), need = Math.max(1, Math.round((d * (s.ltg - s.los)) / YD));
  const goal = d * s.ltg >= GOAL - 0.2, nth = ['1st', '2nd', '3rd', '4th'][s.down - 1];
  if (plain) return plain === 'long' ? `${nth} try, ${need} yard${need === 1 ? '' : 's'} to ${goal ? 'the end zone' : 'go'}` : `Try ${s.down}, ${yards(need)}`;
  return `${nth} and ${goal ? 'goal' : need}`;
}

// A play as a small drawing: the goal is up, 2.4 px a metre across; `up` px a metre ahead, so that it fills its card.
// side: the ball lies left or right, so the play is mirrored.
const at = ([u, v], side, up = 2.4) => [60 + v * side * 2.4, 66 - u * (u < 0 ? 2.4 : up)].map((p) => p.toFixed(1)).join(' ');
const dots = (spots, side, r, cls) => spots.map((p) => { const [x, y] = at(p, side).split(' '); return `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`; }).join('');
function drawing(card, defence, side, tags) {   // tags: the keys that throw to receivers 1 2 3
  const line = '<path d="M0 66H120" class="l"/>';
  if (card === 4) return `${line}<path d="M60 22V12M44 12H76M44 12V0M76 12V0" class="t"/><path d="M60 64Q50 24 58 6" class="r"/>`;
  const O = Sim.OFFENCE[card], keys = Sim.targets({ play: [card], side });
  if (defence) return line + dots(Sim.OFFENCE[0].spots, side, 2.2, 'f') + dots(Sim.DEFENCE[card].spots, side, 3.6, 'd');
  const up = 52 / Math.min(26, Math.max(...O.routes.flat().map((p) => p[0])));
  return line + O.routes.map((r, k) => {
    const n = keys.indexOf(k) + 1;
    if (!r.length) return '';
    const pts = [O.spots[k], ...r].map((p) => at([Math.min(p[0], 26), p[1]], side, up));
    const [x, y] = pts.at(-1).split(' ').map(Number);
    return `<path d="M${pts.join('L')}" class="${n || O.run ? 'r' : 'l'}"/>${n ? `<text x="${Math.min(113, Math.max(7, x))}" y="${Math.max(11, y - 3)}">${tags[n - 1]}</text>` : O.run ? `<path d="M${x - 4} ${y + 6}L${x} ${y - 1}L${x + 4} ${y + 6}" class="r"/>` : ''}`;
  }).join('') + dots(O.spots, side, 2.8, 'd');
}

const CSS = `
.rb-fb-on :is(.rb-readout, .rb-compass, .rb-mini, .rb-hotbar, .rb-hint, .rb-wp, .rb-panels) { display: none !important; }
.rb-root.rb-fb-on .rb-mp { --mp-top: 10px; }   /* the chat and party buttons, away from the receivers */
@media (max-width: 1000px) and (orientation: landscape) { .rb-root.rb-fb-on .rb-mp { --mp-top: 52px; } }
.rb-fb { position: absolute; inset: 0; overflow: hidden; pointer-events: none; font: 600 14px/1.35 var(--rb-font, ui-monospace, monospace); color: #fff; }
.rb-root:not([data-state="play"]) .rb-fb { visibility: hidden; }
.rb-fb-top { position: absolute; left: 50%; top: calc(10px + env(safe-area-inset-top)); transform: translateX(-50%); zoom: var(--ui, 1); text-align: center; width: max-content; max-width: 94vw; }
.rb-fb-line { display: inline-flex; align-items: stretch; background: rgba(0,26,50,.86); white-space: nowrap; }
.rb-fb-line > span { padding: 6px 11px; } .rb-fb-line > span:empty { display: none; }
.rb-fb-line > span + span { border-left: 1px solid rgba(179,163,105,.38); }
.rb-fb-line .t { border-left: 5px solid var(--c); } .rb-fb-line .t + .t { border-left: 5px solid var(--c); }
.rb-fb-line .t.ball::after { content: ''; display: inline-block; width: 9px; height: 6px; margin: 0 0 2px 7px; border-radius: 50%; background: #FFD15C; }
.rb-fb-line b { font-size: 17px; line-height: 1; }
.rb-fb-say { width: max-content; max-width: 100%; box-sizing: border-box; margin: 5px auto 0; padding: 4px 11px; background: rgba(0,26,50,.72); white-space: normal; } .rb-fb-say:empty { visibility: hidden; }
.rb-fb-cards { position: absolute; left: 50%; bottom: calc(34px + env(safe-area-inset-bottom)); transform: translateX(-50%); zoom: var(--ui, 1); display: flex; gap: 8px; }
.rb-fb-cards[hidden] { display: none; }
.rb-fb-cards button { pointer-events: auto; position: relative; width: 168px; padding: 8px 8px 9px; font: inherit; color: #fff; text-align: left; background: rgba(0,32,60,.9); border: 1px solid rgba(179,163,105,.5); border-radius: 0; cursor: pointer; touch-action: manipulation; }
.rb-fb-cards button.on, .rb-fb-cards button:hover { border-color: #FFD15C; background: rgba(0,52,94,.94); }
.rb-fb-cards button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
.rb-fb-cards svg { display: block; width: 120px; height: 84px; margin: 0 auto 6px; }
.rb-fb-cards kbd { position: absolute; left: 7px; top: 6px; font: inherit; font-size: 12px; color: #FFD15C; }
.rb-fb-cards small { display: block; min-height: 34px; font-size: 12px; font-weight: 400; line-height: 1.4; color: rgba(255,255,255,.82); }
.rb-fb-cards > i { position: absolute; left: 0; right: 0; bottom: -7px; height: 3px; background: #FFD15C; transform-origin: 0 50%; }
.rb-fb-cards .r { fill: none; stroke: #FFD15C; stroke-width: 2; } .rb-fb-cards .l { fill: none; stroke: rgba(255,255,255,.45); stroke-width: 1.2; } .rb-fb-cards .t { fill: none; stroke: #fff; stroke-width: 2; }
.rb-fb-cards .d { fill: #fff; } .rb-fb-cards .f { fill: rgba(255,255,255,.4); } .rb-fb-cards text { fill: #FFD15C; font: 700 12px var(--rb-font, monospace); text-anchor: middle; }
.rb-fb-tag, .rb-fb-name { position: absolute; left: 0; top: 0; will-change: transform; }
.rb-fb-tag b { display: block; width: 26px; margin: -26px 0 0 -13px; border-radius: 13px; text-align: center; line-height: 26px; font-size: 15px; background: rgba(30,40,52,.8); border: 1px solid rgba(255,255,255,.55); box-sizing: border-box; }
.rb-fb-tag.open b { width: 32px; margin: -32px 0 0 -16px; border-radius: 16px; line-height: 30px; font-size: 18px; background: #EAAA00; border-color: #fff; color: #001c36; }
.rb-fb-name { font-size: 12px; white-space: nowrap; text-shadow: 0 1px 2px #000, 0 0 6px rgba(0,0,0,.8); }
.rb-fb-name b { display: block; transform: translate(-50%, -100%); max-width: 110px; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
.rb-fb [hidden] { display: none; }
@media (max-width: 1000px), (max-height: 520px) {
  .rb-fb-cards { gap: 5px; } .rb-fb-cards button { width: 124px; padding: 5px; font-size: 13px; } .rb-fb-cards small { display: none; } .rb-fb-cards svg { width: 100px; height: 70px; margin-bottom: 3px; }
}
.rb-touchui .rb-fb-cards { bottom: calc(var(--tb, env(safe-area-inset-bottom)) + 30px); }
.rb-touchui .rb-fb-cards kbd { display: none; }
@media (orientation: portrait) and (max-width: 760px), (max-height: 520px) {
  body:has(.rb-fb-on) .rb-gquit { top: var(--tt, 8px); right: var(--te, 16px); }   /* beside the pause button, where the map was: lower it covers the words */
}
@media (max-height: 520px) { .rb-touchui .rb-fb-say { max-width: calc(100vw - 316px); } body:has(.rb-fb-on) .rb-banner { top: calc(48px + env(safe-area-inset-top)); } }   /* the words stay clear of the pause button, the big words (TOUCHDOWN) of the score */
@media (orientation: portrait) and (max-width: 760px) {
  .rb-fb-top { top: calc(62px + env(safe-area-inset-top)); } .rb-fb-line { font-size: 13px; } .rb-fb-line > span { padding: 6px 7px; }
  .rb-touchui .rb-fb-cards { bottom: calc(var(--tb, 8px) + 52px); }   /* over the chat bar */
  .rb-fb-cards { left: 8px; right: 8px; transform: none; } .rb-fb-cards button { flex: 1; width: auto; min-width: 0; padding: 4px 2px; font-size: 12px; line-height: 1.2; text-align: center; }
  .rb-fb-cards svg { width: 100%; height: auto; }
}`;

export function create(ctx) {
  const { ui, input, avatar: A, games: G } = ctx, net = ctx.multiplayer?.net, host = document.querySelector('.rb-root') || document.body;
  const touch = () => ctx.isTouch || input.state.touch, el = (tag, cls, parent) => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
  const set = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } };
  const _p = { x: 0, y: 0, on: false }, names = new Map(), THROW = ['slot1', 'slot2', 'slot3'];
  const key = (a) => keyName(Object.keys(input.HANDS).find((c) => input.HANDS[c] === a)), K = () => key('jump'), UIO = () => { const [a, b, c] = THROW.map(key); return `${a}, ${b} or ${c}`; };   // the right hand's keys (input.js)
  let M = null, css = null;   // M: the match that is on

  // ---------------------------------------------------------------- start and end
  async function start(P, o, gone) {
    const teams = matchTeams(P.key, o.seed), place = { key: P.key, x: P.x, z: P.z, y: P.y, yaw: P.yaw, layer: P.layer, crowd: P.crowd || null };
    if (P.room) {
      const { extra: X, kit } = ctx.interiors.room, w = (x, y, z) => kit.toWorld(x, y, z).toArray();
      Object.assign(place, X.field || { y: ctx.collide.groundAt(P.x, P.z, ctx.interiors.room.origin.y + 3) }, { crowd: X.crowd ? null : X.seats || null });
      place.rows = X.rows?.map(([a, b, y, , dx, dz]) => { const p = w(a[0], y, a[1]), q = w(b[0], y, b[1]), d = w(a[0] + dx, y, a[1] + dz); return [...p, q[0], q[2], d[0] - p[0], d[2] - p[2]]; });   // the match fills the room's seats
    }
    const stage = await createStage(ctx, place, teams);
    if (gone()) { stage.dispose(); return; }
    const party = !!o.party && ctx.party.playing, round = party ? ctx.party.mine.round : 0, sy = Math.sin(place.yaw), cy = Math.cos(place.yaw);
    const along = -8 + 1.2 * Math.min(13, party ? ctx.party.slot : 0), across = -29.5, off = new AbortController();
    M = {
      P, o, place, stage, teams, party, round, team: o.team, who: teams.map((t) => t.name), me: codeOf(party ? net.id : 'me', round), s: Sim.create({ seed: o.seed & 0xffffff, level: o.level }),
      inputs: new Map(), others: new Map(), acc: 0, off, dir: -1, run: false, synced: false, rivals: false, rollT: 0, sendT: 0, sentPhase: -1, sentKey: '', pickT: -9, choice: 0, cards: '',
      phase: -1, count: -1, passed: false, caught: false, turned: false, own: { yd: 0, caught: 0, thrown: 0, picks: 0 }, score: '', word: null, sayT: 0, endT: 0, openT: 0, fresh: !G.get(P.id).plays, taught: [0, 0], ran: false, near: false, tags: [], names: [], now: 0, heard: new Map(), quiet: 0, cut: false, sy, cy,
      bench: new ctx.THREE.Vector3(place.x + sy * along + cy * across, place.y, place.z - cy * along + sy * across),
    };
    M.inputs.set(M.me, M.in = Sim.newInput()); M.out = Sim.newInput();
    const q = { signal: off.signal, capture: true };
    addEventListener('keydown', keys, q);
    addEventListener('pointerdown', press, q);
    addEventListener('click', (e) => { if (e.target === ctx.canvas && ctx.state === 'play') e.stopPropagation(); }, q);   // it would capture the mouse
    input.exitLock();
    build();
    G.teleport(M.bench.x, M.bench.z, place.yaw + Math.PI / 2, M.bench.y);
    roll();
    if (o.first) hear(ctx.party?.mine?.host, o.first);   // joined late: the match as it is
    if (M.s.phase === PHASE.END) { ui.toast('That match just ended.', 2600); stop(); return; }
    G.progress(M.s.score[M.team]);
  }
  function close() {
    const m = M;
    M = null;
    if (!m) return;
    m.off.abort();
    m.hud.remove();
    host.classList.remove('rb-fb-on');
    ctx.emit('ui:buttons', { owner: 'football', buttons: [] });
    input.state.arrowLook = ctx.save.get('settings', null)?.arrows !== 'move';
    peers(null);
    if (A.object) A.object.visible = A.mode === 'walk';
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
    const medal = over && mine > other && !o.late ? Math.min(o.level + 1, rivals ? 2 : 3) : 0, best = Math.max(was || 0, mine);
    close();
    G.finish({
      id: P.id, title: !over ? 'Ended early' : a === b ? 'Draw' : wins(who[a > b ? 0 : 1]), value: mine, show: `${a} – ${b}`, medal, best: false,
      next: medal || !over ? null : mine > other ? 'Play a whole match for a medal' : 'Win for a medal',
      lines: [{ k: 'Yards', v: String(own.yd) }, { k: 'Passes caught', v: `${own.caught} of ${own.thrown}` }, { k: 'Interceptions', v: String(own.picks) }, { k: 'Most points', v: String(best), hi: mine > (was || 0) }],
      retry: party && ctx.party.mine?.members.length > 1 ? null : o.retry,
    });
  }

  // ---------------------------------------------------------------- who is in
  const runs = () => !M.party || !ctx.party.mine || ctx.party.isHost;   // this browser decides
  function roll() {   // twice a second
    const s = M.s, boss = runs(), away = new Set(), list = M.party ? ctx.party.others() : [], order = M.party ? ctx.party.mine?.members || [] : [];
    const men = [[], []];
    M.others.clear(); names.clear();
    for (const o of list) { const code = codeOf(o.id, M.round); M.others.set(o.id, code); names.set(code, o.name); }
    // The host leaves out whom he has not heard for 3 s (a hidden tab, a locked phone, an open menu), himself too: the computer plays on for him.
    if (!boss) M.heard.clear();
    else if (M.party) for (const [id, code] of [...M.others, [net.id, M.me]]) {
      if (!M.heard.has(id)) M.heard.set(id, M.now);
      if (M.now - M.heard.get(id) > 3) { away.add(code); if (code !== M.me) M.inputs.delete(code); }
    }
    for (const m of order) { const c = m.id === net.id ? M.me : M.others.get(m.id); if (c && !away.has(c)) men[m.team].push(c); }
    if (!men[M.team].includes(M.me) && !away.has(M.me)) men[M.team].push(M.me);   // alone, or out of reach of the server: you play on
    if (men[1 - M.team].length) M.rivals = true;
    s.men = men;
    for (const code of M.inputs.keys()) if (code !== M.me && !names.has(code)) M.inputs.delete(code);
    peers(M.others);
  }
  const onField = (p) => { const x = p.x - M.place.x, z = p.z - M.place.z; return Math.abs(x * M.sy - z * M.cy) < 57 && Math.abs(x * M.cy + z * M.sy) < 27 && Math.abs(p.y - M.place.y) < 8; };
  // The others' avatars wait on the bench beside yours: hidden, with their names, while they play. So is, for the players, whoever walks into the match.
  function peers(ids) {
    for (const o of ctx.scene.children) {
      if (o.name !== 'remote-player') continue;
      const id = o.userData.playerId, show = !ids?.has(id) && !(M && onField(o.position));
      if (o.visible === show) continue;
      o.visible = show;
      if (o.userData.tag) o.userData.tag.visible = show && !net.muted(id);
    }
  }

  // ---------------------------------------------------------------- messages
  function hear(from, n) {   // the host's state
    if (!M?.party || runs() || from !== ctx.party.mine.host || !Sim.check(n)) return;
    if (M.synced) Sim.sync(M.s, n, Sim.mineOf(M.s, M.me)); else Sim.unpack(M.s, n);
    M.synced = true; M.quiet = 0;
    // the others' sticks stay with the host: here they go on the way they went
    const s = M.s;
    for (let i = 0; i < Sim.N; i++) {
      const code = s.who[i];
      if (!code || code === M.me) continue;
      const v = Math.hypot(s.vx[i], s.vy[i]), I = inputOf(code);
      I.x = v > 1 ? s.vx[i] / v : 0; I.y = v > 1 ? s.vy[i] / v : 0; I.run = v > 6.4;
    }
  }
  const inputOf = (code) => M.inputs.get(code) || M.inputs.set(code, Sim.newInput()).get(code);
  ctx.party?.on('in', (from, n) => {
    const code = M?.party && M.others.get(from);
    if (!code || !checkIn(n)) return;
    const I = inputOf(code), [dir, run, act, pass, swap, pick] = n;
    M.heard.set(from, M.now);
    steer(I, dir); I.run = !!run;
    I.act ||= act; I.pass ||= pass; I.swap ||= swap; I.pick ||= pick;
  });
  // A press: for the next step here, and for the host. (A step clears what is in M.in.) In a kick it says at which tick.
  function hit(what, v = 1) {
    const s = M.s;
    M.in[what] = v;
    if (!runs()) M.out[what] = what === 'act' && s.phase === PHASE.KICK ? Math.max(1, Math.min(600, s.tick)) : v;
  }
  function talk(dt) {
    const s = M.s;
    M.sendT += dt;
    if (runs()) {
      const wait = !M.others.size ? 1 : s.phase === PHASE.LIVE || s.phase === PHASE.KICK || s.phase === PHASE.FLY ? 0.13 : 0.249;
      if (s.phase === M.sentPhase && M.sendT < wait) return;
      ctx.party.send('state', Sim.pack(s));
      M.sentPhase = s.phase;
    } else if (ctx.state === 'play') {
      const key = `${M.dir} ${M.run}`, O = M.out;
      if (M.sendT < (O.act || O.pass || O.swap || O.pick ? 0.066 : key !== M.sentKey ? 0.1 : 1)) return;
      ctx.party.send('in', [M.dir, M.run ? 1 : 0, O.act, O.pass, O.swap, O.pick], 'host');
      M.sentKey = key; O.act = O.pass = O.swap = O.pick = 0;
    }
    M.sendT = 0;
  }

  // ---------------------------------------------------------------- keys, mouse, fingers
  const typing = (t) => /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName) || t?.isContentEditable || host.dataset.modal;
  function keys(e) {   // a card: 1 to 5 or J L ; ' H; a throw: 1 2 3 or U I O
    const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code), n = m ? +m[1] : M.cards ? input.CARDS.indexOf(e.code) + 1 : THROW.indexOf(input.HANDS[e.code]) + 1;
    if (!n || typing(e.target) || ctx.state !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopPropagation(); e.preventDefault();   // Firefox: ' would open its quick find
    if (!e.repeat) number(n);
  }
  function number(n) {
    if (M.cards) choose(n - 1);
    else if (n <= 3 && M.s.phase === PHASE.LIVE) hit('pass', n);
  }
  const passer = () => { const s = M.s, i = Sim.mineOf(s, M.me); return i >= 0 && i === s.off * 7 && s.play[0] >= 0 && s.play[0] < 4 && (s.phase === PHASE.SET || (s.phase === PHASE.LIVE && (s.ball.st === BALL.GROUND || (s.ball.st === BALL.HELD && s.ball.i === i)) && Sim.dir(s.off) * (s.px[i] - s.los) < 0.3)); };
  function press(e) {
    if (e.target !== ctx.canvas || ctx.state !== 'play' || document.documentElement.classList.contains('rb-mp-open')) return;
    const finger = e.pointerType === 'touch', s = M.s;
    if (e.button !== 2 && s.phase === PHASE.LIVE && passer()) {
      let best = finger ? 56 : 48, n = 0;
      M.tags.forEach((t, j) => {
        const d = Math.hypot(t.x - e.clientX, t.y - e.clientY);
        if (!t.hidden && d < best) { best = d; n = j + 1; }
      });
      if (n) { hit('pass', n); e.stopPropagation(); e.preventDefault(); return; }
    }
    if (finger) return;   // the stick
    if (e.button === 2) hit('swap'); else if (!M.cards) hit('act');
  }
  function read() {
    const I = M.in, f = M.team ? -1 : 1, mv = input.move, l = Math.hypot(mv.x, mv.y);   // up on the stick is the way your team attacks, the way the camera looks
    M.dir = l > 0.25 ? (Math.round((Math.atan2(mv.x * f, mv.y * f) * 32) / TAU) + 32) % 32 : -1;
    M.run = M.dir >= 0 && input.held('sprint');
    steer(I, M.dir); I.run = M.run;
    if (M.cards) {
      const n = M.list.length, d = (input.pressed('right') ? 1 : 0) - (input.pressed('left') ? 1 : 0);
      if (d) { M.choice = (M.choice + d + n) % n; mark(); }
      if (input.pressed('jump')) choose(M.choice);
      I.x = I.y = 0; M.dir = -1;
    } else if (input.pressed('jump')) hit('act');
    if (input.pressed('interact') || input.pressed('ability')) hit('swap');
  }

  // ---------------------------------------------------------------- the cards
  function choose(i) {
    if (!(i < M.list.length)) return;
    hit('pick', i + 1); M.pickT = ctx.time;
    G.sfx.beep(620, 0.06);
    showCards('');
  }
  const mark = () => M.list.forEach((b, i) => b.classList.toggle('on', i === M.choice));
  function cardTick() {
    const s = M.s, off = s.off === M.team;
    const on = s.phase === PHASE.PICK && s.down > 0 && Sim.caller(s, M.team) === M.me && s.play[off ? 0 : 1] < 0 && ctx.time - M.pickT > 1.5;
    showCards(on ? `${off ? 'o' : 'd'}${off && Sim.mayKick(s) ? 5 : ''}${s.side}` : '');
    if (on) M.bar.style.transform = `scaleX(${Math.max(0, 1 - s.tick / (8 * HZ)).toFixed(3)})`;
  }
  function showCards(is) {
    if (is === M.cards) return;
    const box = M.box, s = M.s, defence = is[0] === 'd', more = M.cards[0] === is[0];   // more: the Kick card comes to the others
    M.cards = is;
    if (box.contains(document.activeElement)) ctx.canvas.focus?.({ preventScroll: true });
    box.hidden = !is;
    if (!is) return;
    box.textContent = '';
    box.setAttribute('aria-label', defence ? 'Choose a defence' : 'Choose a play');
    const list = (defence ? Sim.DEFENCE : Sim.OFFENCE).map((p) => [p.name, p.say]);
    if (is[1] === '5') { const d = Math.round((GOAL - Sim.dir(s.off) * s.los) / YD); list.push(['Kick', d <= 35 ? `For 3 points, from ${d + 17} yards` : 'Give them the ball, but far away']); }
    M.list = list.map(([name, say], i) => {
      const b = el('button', '', box);
      b.type = 'button'; b.setAttribute('aria-label', `${name}. ${say}`);
      b.innerHTML = `<kbd>${keyName(input.CARDS[i])}</kbd><svg viewBox="0 0 120 84" aria-hidden="true">${drawing(i, defence, s.side, touch() ? ['1', '2', '3'] : THROW.map(key))}</svg>${name}<small>${say}</small>`;
      b.onclick = () => choose(i);
      return b;
    });
    M.bar = el('i', '', box);
    if (!more) M.choice = 0;
    mark();
  }

  // ---------------------------------------------------------------- what is on the screen
  function build() {
    if (!css) { css = el('style', '', document.head); css.textContent = CSS; }
    host.classList.add('rb-fb-on');
    const hud = M.hud = el('div', 'rb-fb', host), top = el('div', 'rb-fb-top', hud), line = el('div', 'rb-fb-line', top);
    M.line = M.teams.map((t) => { const e = el('span', 't', line); e.style.setProperty('--c', t.name === 'Georgia Tech' ? '#B3A369' : t.shirt === '#F2F2EE' ? t.number : t.trim); e.append(`${t.short} `); return [e, el('b', '', e)]; });
    M.clock = el('span', '', line); M.need = el('span', '', line);
    M.say = el('div', 'rb-fb-say', top); M.say.setAttribute('role', 'status');
    M.box = el('div', 'rb-fb-cards', hud); M.box.hidden = true; M.box.setAttribute('role', 'group');
    for (let i = 0; i < 3; i++) { const t = el('div', 'rb-fb-tag', hud); el('b', '', t).textContent = i + 1; t.hidden = true; M.tags.push(t); }
  }
  const say = (text, secs = 0) => { set(M.say, text); M.sayT = secs ? ctx.time + secs : 0; };
  const put = (e, i, keep) => {   // a tag over athlete i. keep: at the edge of the picture when he is a little outside it
    M.stage.at(i, _p);
    if (keep && _p.x > -innerWidth && _p.x < innerWidth * 2 && _p.y > 0 && _p.y < innerHeight) {
      const x = M.x, room = x?.width && _p.y > x.top && _p.y < x.bottom + 34 ? x.left - 20 : innerWidth - 24;   // beside the quit button, too
      _p.x = Math.min(room, Math.max(24, _p.x)); _p.on = true;
      for (const t of M.tags) if (t === e) break; else if (!t.hidden && Math.abs(t.x - _p.x) < 32 && Math.abs(t.y - _p.y) < 32) _p.y = t.y - 34;
    }
    if (e.hidden === _p.on) e.hidden = !_p.on;
    e.x = _p.x; e.y = _p.y;
    if (_p.on) e.style.transform = `translate(${_p.x.toFixed(1)}px,${_p.y.toFixed(1)}px)`;
  };
  const tagged = new Map();
  function tags(dt) {
    const s = M.s, on = passer(), list = on ? Sim.targets(s) : [], look = (M.openT -= dt) < 0;
    if (look) { M.openT = 0.12; M.x = on && touch() ? document.querySelector('.rb-gquit')?.getBoundingClientRect() : null; }
    M.tags.forEach((t, j) => {
      if (!(j < list.length)) { if (!t.hidden) t.hidden = true; return; }
      if (look) t.classList.toggle('open', Sim.openness(s, list[j]) > 2.5);
      set(t.firstChild, touch() ? String(j + 1) : key(THROW[j]));   // a finger taps the number
      put(t, s.off * 7 + list[j], true);
    });
    tagged.clear();
    let k = 0;
    for (let i = 0; i < Sim.N; i++) {
      const name = s.who[i] && s.who[i] !== M.me && names.get(s.who[i]);
      if (!name) continue;
      tagged.set(i, name);
      const e = M.names[k] ||= el('div', 'rb-fb-name', M.hud);
      k++;
      set(e.firstChild || el('b', '', e), name);
      if (on && list.includes(i % 7) && (i < 7 ? 0 : 1) === s.off) { if (!e.hidden) e.hidden = true; continue; }   // his number is there
      put(e, i);
      // no name over a number or over another name
      if (_p.on && (M.tags.some((t) => !t.hidden && Math.abs(t.x - _p.x) < 56 && Math.abs(t.y - _p.y) < 26) || M.names.some((o, j) => j < k - 1 && !o.hidden && Math.abs(o.x - _p.x) < 84 && Math.abs(o.y - _p.y) < 15))) e.hidden = true;
    }
    for (; k < M.names.length; k++) if (!M.names[k].hidden) M.names[k].hidden = true;
  }
  function word() {   // what the big button does now
    const s = M.s, i = Sim.mineOf(s, M.me), side = i < 7 ? 0 : 1;
    if (i < 0) return '';
    if (s.phase === PHASE.SET) return i === s.off * 7 ? 'SNAP' : '';
    if (s.phase === PHASE.KICK) return Sim.caller(s, s.off) === M.me && !Sim.punting(s) ? 'KICK' : '';
    if (s.phase !== PHASE.LIVE) return '';
    if (s.ball.st === BALL.HELD && s.ball.i === i) return 'DODGE';
    return side !== (s.ball.st === BALL.HELD ? (s.ball.i < 7 ? 0 : 1) : s.off) ? 'TACKLE' : '';
  }
  function lines() {
    const s = M.s, t = Math.ceil(s.clock / HZ), sc = `${s.score[0]} ${s.score[1]}`;
    const at = s.phase === PHASE.BREAK || s.phase === PHASE.END ? -1 : s.ball.st === BALL.HELD ? (s.ball.i < 7 ? 0 : 1) : s.off;
    M.line.forEach(([e, b], i) => { set(b, String(s.score[i])); if (e._b !== (at === i)) { e._b = at === i; e.classList.toggle('ball', e._b); } });
    set(M.clock, `${s.half === 3 ? 'Extra ' : ''}${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`);
    set(M.need, situation(s, !M.fresh ? '' : innerWidth > 760 ? 'long' : 'short'));
    if (sc !== M.score) { M.score = sc; G.progress(s.score[M.team]); }
    const w = word();
    if (w !== M.word) {
      M.word = w;
      const hide = ['transform', 'slot1', 'scan', 'map'].map((action) => ({ action, hidden: true }));
      ctx.emit('ui:buttons', { owner: 'football', buttons: [{ action: 'jump', label: w || 'GO', hidden: !w }, { action: 'ability', label: 'SWITCH', hidden: w !== 'TACKLE' }, ...hide] });
    }
    if (M.sayT && ctx.time > M.sayT) say('');
  }

  // ---------------------------------------------------------------- what happens, seen from the state
  function watch() {
    const s = M.s, b = s.ball;
    if (s.phase === PHASE.LIVE || (s.phase === PHASE.DEAD && M.phase === PHASE.LIVE)) {   // a catch in the end zone is over at once
      if (b.st === BALL.PASS) { if (!M.passed) { M.passed = true; say(''); } }
      else if (b.st === BALL.HELD && (b.i < 7 ? 0 : 1) === s.off) M.caught ||= M.passed;
      else if (b.st === BALL.HELD && !M.turned) { M.turned = true; ui.banner('INTERCEPTION', has(M.who[1 - s.off]), 1800); }
      if (M.fresh && !M.ran && s.phase === PHASE.LIVE && b.st === BALL.HELD && s.at[b.i] > 12 && b.i === Sim.mineOf(s, M.me) && b.i !== s.off * 7) { M.ran = true; say(touch() ? 'Run with the stick. DODGE is a sidestep.' : `Run! Shift is faster, ${K()} is a sidestep.`, 3); }
    }
    if (s.phase === M.phase && s.count === M.count) return;
    M.phase = s.phase; M.count = s.count;
    const mine = s.off === M.team, caller = Sim.caller(s, M.team), i = Sim.mineOf(s, M.me), t = touch(), out = i < 0 && (M.synced || runs());
    if (s.phase === PHASE.PICK) M.taught[mine ? 0 : 1]++;
    const help = M.fresh && M.taught[mine ? 0 : 1] < 3;   // the first two plays with the ball, and the first two without
    if (s.phase === PHASE.PICK) {
      M.passed = M.caught = M.turned = false;
      if (out) { const k = Sim.waits(s, M.me); say(s.men[M.team].length < 8 ? 'You come in with the next play.' : k > 1 ? `You come in after ${k} drives.` : 'You are next: you come in with the next drive.'); }
      else if (caller && caller !== M.me && names.has(caller)) say(`${names.get(caller)} calls the ${mine ? 'play' : 'defence'}.`);
      else if (M.fresh && mine && !M.near && GOAL - Sim.dir(s.off) * s.los < 20 * YD) { M.near = true; say('Carry the ball into the end zone: 6 points. Choose a play.'); }
      else if (help) say(!mine ? `${has(M.who[1 - M.team])}. Choose a defence.` : s.down === 1 ? 'Four tries to reach the yellow line. Choose a play.' : 'Choose a play.');
    } else if (s.phase === PHASE.SET) {
      const run = s.play[0] === 0;
      if (out) return;   // he still reads when he comes in
      if (!help) say('');
      else if (!mine) say(`Wait until somebody has the ball, then chase him. ${t ? 'TACKLE' : K()} dives at him.`);
      else if (i === s.off * 7) say(run ? (t ? 'Tap SNAP, then run with the stick.' : `Press ${K()}, then run with WASD or the arrows.`) : t ? 'Tap SNAP, then tap a number to throw.' : `Press ${K()}, then ${UIO()} to throw.`);
      else if (i >= 0) say(`${names.get(s.who[s.off * 7]) || 'The computer'} has the ball first. Get free of your man.`);
      else say('');
    } else if (s.phase === PHASE.LIVE) {
      if (!out) say(help && i === s.off * 7 && s.play[0] ? (t ? 'Tap a number to throw.' : `Press ${UIO()} to throw.`) : '');
    } else if (s.phase === PHASE.KICK) {
      say(Sim.caller(s, s.off) === M.me && !Sim.punting(s) ? (t ? 'Tap KICK when the arrow points between the posts.' : `Press ${K()} when the arrow points between the posts.`) : '');
    } else if (s.phase === PHASE.FLY) say('');
    else if (s.phase === PHASE.DEAD) {
      const own = M.own;
      say(s.res.why === WHY.TOUCHDOWN ? '' : told(s, M.who, M), 4);   // a touchdown has the big word
      if (s.play[0] < 4) {
        if (!mine) own.picks += M.turned ? 1 : 0;
        else { if (!M.turned) own.yd += s.res.yd; own.thrown += M.passed ? 1 : 0; own.caught += M.caught ? 1 : 0; }
      }
      if (s.res.why === WHY.TOUCHDOWN) ui.banner('TOUCHDOWN', M.who[M.turned ? 1 - s.off : s.off], 2600);
    } else if (s.phase === PHASE.BREAK) {
      if (s.half === 1) ui.banner(`${M.who[0]} – ${M.who[1]}`, 'You attack this way', 3400);
      else { ui.banner(s.half === 2 ? 'HALF TIME' : 'EXTRA TIME', s.half === 2 ? `${s.score[0]} – ${s.score[1]}` : 'The first score wins', 3000); say(''); }
    } else if (s.phase === PHASE.END) {
      const [a, c] = s.score;
      say(''); ui.banner(a === c ? 'DRAW' : wins(M.who[a > c ? 0 : 1]).toUpperCase(), `${a} – ${c}`, 2800);
    }
  }

  function update(dt) {
    if (M && A.object) A.object.visible = ctx.state === 'editor';   // Customize from the pause menu shows him
    if (!M || !G.live) return;
    if (A.mode !== 'walk' || (M.P.room && !ctx.inside)) { stop(); return; }
    input.state.arrowLook = false;   // the arrows run
    A.pos.copy(M.bench); A.vel.set(0, 0, 0); A.grounded = true;
    M.now += Math.min(dt, 0.25);   // a pause of this browser is not a silence of the others
    if (ctx.state === 'play') M.heard.set(net?.id, M.now);
    if ((M.rollT -= dt) < 0) { M.rollT = 0.5; roll(); }
    read();
    if (M.party) talk(dt);
    const boss = runs(), s = M.s;
    // No word from the host for 2 s: stand still and say so, until his next state, another host, or the end of the party (then you play on alone)
    if (boss) M.quiet = 0;
    const cut = !boss && M.synced && (M.quiet += dt) > 2 && s.phase !== PHASE.END;
    if (cut !== M.cut) { M.cut = cut; say(cut ? 'Connection lost. Waiting…' : ''); }
    if (cut) { M.acc = 0; M.stage.draw(s, { mine: Sim.mineOf(s, M.me), team: M.team, names: tagged }, 0); showCards(''); return; }
    M.acc = Math.min(M.acc + dt * HZ, 6);
    for (; M.acc >= 1; M.acc--) { Sim.step(s, M.inputs, boss); watch(); }
    if (s.phase === PHASE.END && (M.endT += dt) > 3) { result(); return; }
    M.stage.draw(s, { mine: Sim.mineOf(s, M.me), team: M.team, names: tagged }, dt);
    cardTick(); lines(); tags(dt);
  }

  return { get on() { return !!M; }, get state() { return M && { ...M.s, me: Sim.mineOf(M.s, M.me), team: M.team, boss: runs(), cards: M.cards, word: M.word, say: M.say.textContent, own: M.own, others: M.others.size, synced: M.synced }; }, start, stop, update, hear };
}
