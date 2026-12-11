// Baseball, the match as you play it: mouse, keys and fingers go into baseball_sim.js, its state goes to baseball_stage.js, and this
// file draws the strike zone, the rings and the few words. Loaded by baseball.js at the first start.
//
// In a party every browser runs the whole match. The host's decides and sends `state` (pack, 60 numbers) when something has changed and twice a
// second; the others send `in` [3001, kind, pitch number, a, b, c, d] to the host. Who swings is judged by his own clock and his own
// picture, so a long way to the host costs him nothing: the host waits for his answer.
//   kind 0 here I am; 1 pitch: type, u mm, v mm, marker (0 middle - 100 end); 2 swing: 1 or 0 (let it go by), ms late, u mm, v mm; 3 dive: tick; 4 cheer
// A person is a number in the state: codeOf(id, round).
import * as Sim from './baseball_sim.js';
import { createStage } from './baseball_stage.js';
import { GEORGIA, TECH } from './baseball_teams.js';
import { PARK } from '../landmarks/russ_chandler.js';
import { keyName } from '../ui/controls.js';

const { PHASE, WHY, HZ, ZONE, PITCHES, codeOf } = Sim, KIND = { HERE: 0, PITCH: 1, SWING: 2, DIVE: 3, CHEER: 4 }, YAW = (9.8 * Math.PI) / 180;
const TOP = [[0, 0, 0, 0], [3, 900, 1800, 100], [1, 400, 2000, 3000], [1200, 0, 0, 0], [0, 0, 0, 0]], LOW = [[0, 0, 0, 0], [0, -900, 100, 0], [0, -400, -2000, -2000], [1, 0, 0, 0], [0, 0, 0, 0]];
export const checkIn = (n) => Array.isArray(n) && n.length === 7 && n.every(Number.isInteger) && n[0] === Sim.INPUT && n[1] >= 0 && n[1] <= 4 && n[2] >= 0 && n[2] <= 9999 && n.slice(3).every((v, i) => v >= LOW[n[1]][i] && v <= TOP[n[1]][i]);
const SWAY = [1.9, 1.55, 1.25], SEEN = 18;   // s the pitcher's marker takes there and back; ms until a picture is on the screen
/** The marker at `t` ms: -1 to 1, the middle is best. */
export const marker = (level, t) => Math.sin((t / 1000 / SWAY[level]) * Math.PI * 2 - Math.PI / 2);
const runs = (n) => `${['No', 'One', 'Two', 'Three', 'Four'][n]} run${n === 1 ? '' : 's'}`, nth = (n) => ['1st', '2nd', 'Extra'][n - 1];

// What happened, in plain words. fresh: in somebody's first match with the rule behind it. who: the team names
export function told(s, who, fresh) {
  const { why, runs: n, feet } = s.res, in_ = n && why !== WHY.HOMER ? ` ${runs(n)} in.` : '', out = fresh ? ` ${s.outs} of ${Sim.OUTS} out.` : ' Out.';
  switch (why) {
    case WHY.BALL: return fresh ? `Outside the box: ball ${s.balls}. Four of them are a free way to first base.` : `Ball ${s.balls}.`;
    case WHY.STRIKE: return fresh ? `Through the box without a swing: strike ${s.strikes} of 3.` : `Strike ${s.strikes}.`;
    case WHY.MISS: return `Missed: strike ${s.strikes}${fresh ? ' of 3' : ''}.`;
    case WHY.FOUL: return fresh ? 'Foul: it went outside the white lines.' : 'Foul.';
    case WHY.WALK: return `Fourth ball, a free way to first base.${in_}`;
    case WHY.KOUT: return `Third strike.${out}`;
    case WHY.FLY: return `Caught in the air.${out}${in_}`;
    case WHY.GROUND: return `The ball was at first base before him.${out}${in_}`;
    case WHY.HIT1: return `A hit${fresh ? ', he is safe on first base' : ''}.${in_}`;
    case WHY.HIT2: return `A long hit, he is on second base.${in_}`;
    case WHY.HIT3: return `All the way to third base.${in_}`;
    case WHY.HOMER: return `Over the wall: ${feet} feet. ${runs(n)}.`;
    default: return '';
  }
}
/** How your own swing was: where the ball was when you missed it, how hard you hit it. */
export function swingWords(s) {
  const w = s.swing, p = s.pitch, { w: ms, r } = Sim.tolerance(s.level), dy = p.v - w.v, dx = p.u - w.u, t = w.dt < 0 ? 'early' : 'late', fair = s.hit.side >= 0 && s.hit.side <= 90;
  if (w.hit === 1) return `${Math.abs(w.dt) < ms * 0.35 ? 'Good timing' : Math.abs(w.dt) < ms || fair ? `A little ${t}` : `Too ${t}`}.${dy > 0.5 * r ? ' You got under it.' : dy < -0.35 * r ? ' You hit the top of it.' : ''} ${Math.round(s.hit.mph)} mph.`;
  return Math.abs(w.dt) > 1.7 * ms ? `Too ${t}.` : Math.abs(dy) > r ? `You swung ${dy > 0 ? 'under' : 'over'} it.` : `It was further ${dx > 0 ? 'right' : 'left'}.`;
}

const CSS = `
.rb-bl-on :is(.rb-readout, .rb-compass, .rb-mini, .rb-hotbar, .rb-hint, .rb-wp, .rb-panels) { display: none !important; }
.rb-bl-aim canvas { cursor: none; }
.rb-root.rb-bl-on .rb-mp { --mp-top: 10px; }
@media (max-width: 1000px) and (orientation: landscape) { .rb-root.rb-bl-on .rb-mp { --mp-top: 92px; } }
.rb-bl { position: absolute; inset: 0; overflow: hidden; pointer-events: none; font: 600 14px/1.35 var(--rb-font, ui-monospace, monospace); color: #fff; }
.rb-root:not([data-state="play"]) .rb-bl { visibility: hidden; }
.rb-bl > svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; }
.rb-bl .z { stroke: #fff; stroke-width: 2; stroke-opacity: .85; } .rb-bl .zz { stroke: #001a32; stroke-width: 4.5; stroke-opacity: .45; }
.rb-bl .a { stroke: #FFD15C; stroke-width: 3.5; } .rb-bl .ab { stroke: #001a32; stroke-width: 7; stroke-opacity: .55; } .rb-bl .ac { fill: #FFD15C; }
.rb-bl .c { stroke: #fff; stroke-width: 3; } .rb-bl .c.now { stroke: #5BE38D; stroke-width: 6; }
.rb-bl .m { fill: #fff; stroke: #001a32; stroke-width: 2; } .rb-bl .m.in { fill: #FFD15C; }
.rb-bl-top { position: absolute; left: 50%; top: calc(10px + env(safe-area-inset-top)); transform: translateX(-50%); zoom: var(--ui, 1); text-align: center; width: max-content; max-width: 94vw; }
.rb-bl-line { display: inline-flex; align-items: center; background: rgba(0,26,50,.88); white-space: nowrap; }
.rb-bl-line > span { padding: 7px 12px; } .rb-bl-line > span + span { border-left: 1px solid rgba(179,163,105,.38); } .rb-bl-line .t { border-left: 6px solid var(--c) !important; }
.rb-bl-line .t b { font-size: 20px; line-height: 1; margin-left: 6px; } .rb-bl-line b { font-weight: inherit; white-space: pre; } .rb-bl-line small { font: inherit; } .rb-bl-line i { display: none; font-style: normal; }
.rb-bl-line .t.bat { background: rgba(179,163,105,.3); } .rb-bl-line .t.bat small::after, .rb-bl-line .t.bat i::after { content: ' bats'; color: #FFD15C; }
.rb-bl-line .n { display: inline-flex; gap: 12px; } .rb-bl-line .n u { text-decoration: none; display: inline-flex; align-items: center; gap: 4px; } .rb-bl-line .n em { display: block; width: 9px; height: 9px; border: 1.5px solid #fff; border-radius: 50%; box-sizing: border-box; }
.rb-bl-line .n em.on { background: #FFD15C; border-color: #FFD15C; } .rb-bl-line .n .o em.on { background: #FF7A5C; border-color: #FF7A5C; }
.rb-bl-line svg { display: block; width: 34px; height: 26px; margin: -4px 0; } .rb-bl-line rect { fill: none; stroke: #fff; stroke-width: 1.5; } .rb-bl-line rect.on { fill: #FFD15C; stroke: #FFD15C; }
.rb-bl-say { width: max-content; max-width: 100%; box-sizing: border-box; margin: 5px auto 0; padding: 5px 12px; background: rgba(0,26,50,.8); white-space: normal; } .rb-bl-say:empty { visibility: hidden; }
.rb-bl-low { position: absolute; left: 50%; bottom: calc(40px + env(safe-area-inset-bottom)); transform: translateX(-50%); zoom: var(--ui, 1); }
.rb-bl-bar { position: relative; height: 22px; margin: 0 auto 9px; max-width: 460px; background: linear-gradient(90deg, #8E2B22, #A8752A 26%, #A8752A 36%, #2FA866 42%, #2FA866 58%, #A8752A 64%, #A8752A 74%, #8E2B22); border: 2px solid rgba(0,26,50,.9); }
.rb-bl-bar::after { content: ''; position: absolute; left: calc(50% - 1px); top: 0; bottom: 0; width: 2px; background: rgba(255,255,255,.6); }
.rb-bl-bar b { position: absolute; top: -6px; bottom: -6px; left: 0; width: 6px; margin-left: -3px; background: #fff; border: 1px solid #001a32; will-change: transform; }
.rb-bl-cards { display: flex; gap: 8px; }
.rb-bl-cards button { pointer-events: auto; position: relative; width: 148px; padding: 8px 10px; font: inherit; color: #fff; text-align: left; background: rgba(0,32,60,.9); border: 1px solid rgba(179,163,105,.5); border-radius: 0; cursor: pointer; touch-action: manipulation; }
.rb-bl-cards button.on { border-color: #FFD15C; background: rgba(0,62,108,.95); box-shadow: inset 0 -3px #FFD15C; } .rb-bl-cards button:hover { border-color: #FFD15C; } .rb-bl-cards button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
.rb-bl-cards kbd { font: inherit; font-size: 12px; color: #FFD15C; margin-right: 6px; } .rb-bl-cards small { display: block; font-size: 12px; font-weight: 400; line-height: 1.35; color: rgba(255,255,255,.84); }
.rb-bl-name { position: absolute; left: 0; top: 0; font-size: 12px; white-space: nowrap; text-shadow: 0 1px 2px #000, 0 0 6px rgba(0,0,0,.8); will-change: transform; }
.rb-bl-name b { display: block; transform: translate(-50%, -100%); max-width: 130px; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
.rb-bl [hidden] { display: none; }
.rb-touchui .rb-bl-cards kbd { display: none; }
.rb-touchui .rb-bl-low { bottom: calc(var(--tb, env(safe-area-inset-bottom)) + 34px); }
@media (max-width: 1000px) { .rb-bl-line small { display: none; } .rb-bl-line i { display: inline; } .rb-bl-line > span { padding: 6px 8px; } .rb-bl-cards { gap: 5px; } .rb-bl-cards button { width: 112px; padding: 6px 7px; font-size: 13px; } .rb-bl-cards small { display: none; } }
@media (max-height: 520px) { .rb-touchui .rb-bl-say { max-width: calc(100vw - 316px); } .rb-touchui .rb-bl-low { bottom: calc(10px + env(safe-area-inset-bottom)); } body:has(.rb-bl-on) .rb-banner { top: calc(84px + env(safe-area-inset-top)); } }
@media (max-height: 520px) and (max-width: 780px) { .rb-bl-top { left: 10px; transform: none; text-align: left; } .rb-bl-say { margin-left: 0; } body:has(.rb-bl-on) .rb-banner { top: calc(100px + env(safe-area-inset-top)); } }   /* left of the pause button */
@media (orientation: portrait) and (max-width: 760px) {
  .rb-bl-line .w { display: none; } .rb-bl-top { top: calc(62px + env(safe-area-inset-top)); } .rb-bl-line { font-size: 12px; } .rb-bl-line > span { padding: 6px 6px; } .rb-bl-line .n { gap: 7px; } .rb-bl-line .n em { width: 7px; height: 7px; } .rb-bl-line .n u { gap: 2px; } .rb-bl-line .t b { font-size: 17px; margin-left: 4px; }
  .rb-bl-low { left: 8px; right: 8px; transform: none; } .rb-touchui .rb-bl-low { bottom: calc(var(--tb, 8px) + 200px); }   /* over the big button */
  .rb-bl-cards button { flex: 1; width: auto; min-width: 0; padding: 12px 2px; font-size: 12px; text-align: center; }
}
@media (orientation: portrait) and (max-width: 760px), (max-height: 520px) { body:has(.rb-bl-on) .rb-gquit { top: var(--tt, 8px); right: var(--te, 16px); } }   /* beside the pause button, where the map was */`;

export function create(ctx) {
  const { ui, input, avatar: A, games: G } = ctx, net = ctx.multiplayer?.net, host = document.querySelector('.rb-root') || document.body;
  const touch = () => ctx.isTouch || input.state.touch, el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; parent.appendChild(e); return e; };
  const draw = (tag, cls, parent) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); if (cls) e.setAttribute('class', cls); parent.appendChild(e); return e; };
  const set = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } }, show = (e, on) => { if (e._on !== on) { e._on = on; e.style.display = on ? '' : 'none'; } }, cls = (e, name, on) => { if (e[name] !== on) { e[name] = on; e.classList.toggle(name, on); } };
  const _p = { x: 0, y: 0, on: false }, _q = { x: 0, y: 0, on: false }, _a = { u: 0, v: 0 }, names = new Map(), WHO = [TECH.name, GEORGIA.name];
  let M = null, css = null;   // M: the match that is on

  // ---------------------------------------------------------------- start and end
  async function start(o, gone) {
    close();   // a party's round can begin while you play alone
    const teams = [TECH, GEORGIA], sy = Math.sin(YAW), cy = Math.cos(YAW), place = { x: PARK.H[0], z: PARK.H[1], y: PARK.FL, yaw: YAW, board: PARK.board, rows: PARK.rows };
    const stage = await createStage(ctx, place, teams);
    if (gone()) { stage.dispose(); return; }
    const party = !!o.party && ctx.party.playing, round = party ? ctx.party.mine.round : 0, off = new AbortController(), x = 12 + 1.2 * Math.min(13, party ? ctx.party.slot : 0), y = -8;   // by the home dugout: the avatar waits there, hidden
    M = {
      o, place, stage, teams, party, round, team: o.team, off, sy, cy, me: codeOf(party ? net.id : 'me', round), s: Sim.create({ seed: o.seed & 0xffffff, level: o.level }),
      others: new Map(), heard: new Map(), now: 0, acc: 0, at: 0, synced: false, rivals: false, rollT: 0, sendT: 0, dirty: true, quiet: 0, cut: false, rated: 0,
      phase: -1, count: -1, own: { hits: 0, homers: 0, long: 0, outs: 0 }, score: '', word: null, endT: 0, sayT: 0, hint: '', pressed: false, dived: -1, cam: '',
      cur: { x: innerWidth / 2, y: innerHeight / 2 }, aim: { u: 0, v: 0.78 }, finger: null, type: 0, markT: 0, names: [], fresh: !G.get('baseball').plays, seen: { bat: 0, pitch: 0, dive: 0 },
      bench: new ctx.THREE.Vector3(place.x + sy * x + cy * y, place.y, place.z - cy * x + sy * y),
    };
    const q = { signal: off.signal, capture: true };
    addEventListener('keydown', key, q);
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(n, pointer, q);
    addEventListener('click', (e) => { if (e.target === ctx.canvas && ctx.state === 'play') e.stopPropagation(); }, q);   // it would capture the mouse
    input.exitLock();
    build();
    G.teleport(M.bench.x, M.bench.z, YAW + Math.PI / 4, M.bench.y);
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
    host.classList.remove('rb-bl-on'); document.body.classList.remove('rb-bl-aim');
    ctx.emit('ui:buttons', { owner: 'baseball', buttons: [] });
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
    const { o, s, team, own, rivals, party } = M, [a, b] = s.score, mine = s.score[team], other = s.score[1 - team], over = s.phase === PHASE.END, was = G.get('baseball').best;
    const medal = over && mine > other && !o.late ? Math.min(o.level + 1, rivals ? 2 : 3) : 0;
    close();
    G.finish({
      id: 'baseball', title: !over ? 'Ended early' : a === b ? 'Draw' : `${WHO[a > b ? 0 : 1]} wins`, value: mine, show: `${a} – ${b}`, medal, best: false,
      next: medal || !over ? null : mine > other ? 'Play a whole match for a medal' : 'Win for a medal',
      lines: [{ k: 'Your hits', v: own.homers ? `${own.hits}, ${own.homers} over the wall` : String(own.hits) }, { k: 'Your longest hit', v: own.long ? `${own.long} feet` : 'none' }, { k: 'Your strikeouts as pitcher', v: String(own.outs) }, { k: 'Most runs of the team', v: String(Math.max(was || 0, mine)), hi: mine > (was || 0) }],
      retry: party && ctx.party.mine?.members.length > 1 ? null : o.retry,
    });
  }

  // ---------------------------------------------------------------- who is in
  const boss = () => !M.party || !ctx.party.mine || ctx.party.isHost;   // this browser decides
  function roll() {   // twice a second
    const s = M.s, decides = boss(), away = new Set(), list = M.party ? ctx.party.others() : [], order = M.party ? ctx.party.mine?.members || [] : [], men = [[], []];
    M.others.clear(); names.clear();
    for (const o of list) { const code = codeOf(o.id, M.round); M.others.set(o.id, code); names.set(code, o.name); }
    // The host leaves out whom he has not heard for 3 s (a hidden tab, a locked phone, an open menu), himself too: the computer plays on for him.
    if (!decides) M.heard.clear();
    else if (M.party) for (const [id, code] of [...M.others, [net.id, M.me]]) {
      if (!M.heard.has(id)) M.heard.set(id, M.now);
      if (M.now - M.heard.get(id) > 3) away.add(code);
    }
    for (const m of order) { const c = m.id === net.id ? M.me : M.others.get(m.id); if (c && !away.has(c)) men[m.team].push(c); }
    if (!men[M.team].includes(M.me) && !away.has(M.me)) men[M.team].push(M.me);   // alone, or out of reach of the server: you play on
    if (men[1 - M.team].length) M.rivals = true;
    s.men = men;
    peers(M.others);
  }
  const onField = (p) => { const dx = p.x - M.place.x, dz = p.z - M.place.z, x = dx * M.sy - dz * M.cy, y = dx * M.cy + dz * M.sy; return x > -18 && y > -18 && x < 106 && y < 103 && Math.abs(p.y - M.place.y) < 5; };
  // The others' avatars wait by the dugout beside yours: hidden, with their names, while they play. So is, for the players, whoever walks into the match.
  function peers(ids) {
    for (const o of ctx.scene.children) {
      if (o.name !== 'remote-player') continue;
      const id = o.userData.playerId, on = !ids?.has(id) && !(M && onField(o.position));
      if (o.visible === on) continue;
      o.visible = on;
      if (o.userData.tag) o.userData.tag.visible = on && !net.muted(id);
    }
  }

  // ---------------------------------------------------------------- messages
  function hear(from, n) {   // the host's state
    if (!M?.party || boss() || from !== ctx.party.mine.host || !Sim.check(n)) return;
    if (M.synced) Sim.hear(M.s, n); else Sim.unpack(M.s, n);
    M.synced = true; M.quiet = 0;
  }
  ctx.party?.on('in', (from, n) => {
    const code = M?.party && M.others.get(from);
    if (!code || !checkIn(n)) return;
    M.heard.set(from, M.now);
    if (boss()) does(code, n);
  });
  // What somebody did, in the browser that decides: his own turn only
  function does(code, [, kind, n, a, b, c, d]) {
    const s = M.s;
    let ok = false;
    if (kind === KIND.PITCH) ok = s.who[0] === code && s.pitch.n === n && Sim.throwPitch(s, a, b / 1000, c / 1000, d / 100);
    else if (kind === KIND.SWING) ok = s.who[1] === code && Sim.answer(s, n, a, b, c / 1000, d / 1000);
    else if (kind === KIND.DIVE) ok = s.men[1 - s.off].includes(code) && Sim.dive(s, n, a);
    else if (kind === KIND.CHEER) { s.cheer = (s.cheer + 1) % 100; ok = true; }
    if (ok) M.dirty = true;
    return ok;
  }
  // Yours: at once here, and to the host. The numbers are whole before they are used, so both work out the same play.
  function act(kind, a = 0, b = 0, c = 0, d = 0) {
    const n = [Sim.INPUT, kind, M.s.pitch.n, ...[a, b, c, d].map((v) => Math.round(v))];
    if (!checkIn(n)) return false;
    const ok = does(M.me, n);
    if (M.party && !boss()) ctx.party.send('in', n, 'host');
    return ok;
  }
  function talk(dt) {
    const s = M.s;
    M.sendT += dt;
    if (boss()) {
      if (!M.dirty && s.phase === M.sentPhase && M.sendT < (M.others.size ? 0.5 : 1)) return;
      if (M.sendT < 0.05) return;   // two changes in one moment go together
      ctx.party.send('state', Sim.pack(s));
      M.sentPhase = s.phase; M.dirty = false;
    } else {
      if (ctx.state !== 'play' || M.sendT < 1) return;
      ctx.party.send('in', [Sim.INPUT, KIND.HERE, 0, 0, 0, 0, 0], 'host');
    }
    M.sendT = 0;
  }

  // ---------------------------------------------------------------- mouse, keys, fingers
  const typing = (t) => /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName) || t?.isContentEditable || host.dataset.modal;
  const bats = () => M.s.who[1] === M.me && M.s.phase <= PHASE.PITCH, pitches = () => M.s.who[0] === M.me && M.s.phase === PHASE.PICK;
  const menu = () => ctx.state !== 'play' || document.documentElement.classList.contains('rb-mp-open');
  // The right hand: J L ; ' throw the pitch of their card; K throws the chosen one, swings and dives, as Space does. 1 to 4 only pick a pitch.
  const hand = (e) => { const i = input.CARDS.indexOf(e.code); return i < PITCHES.length ? i : -1; };
  function key(e) {
    if (typing(e.target) || ctx.state !== 'play' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code), a = input.state.keys?.[e.code] || input.KEYMAP[e.code], i = hand(e);
    if (m) { e.stopPropagation(); if (pitches()) choose(m[1] - 1); } else if (i >= 0 && (pitches() || !a)) { e.stopPropagation(); e.preventDefault(); if (pitches()) { choose(i); press(e.timeStamp); } }   // Firefox: ' would open its quick find else if ((a === 'jump' || a === 'fire') && !(e.target.tagName === 'BUTTON' && a === 'jump' && !e.target.closest('.rb-bl'))) press(e.timeStamp);
  }
  // When the button went down counts, not the frame in which it is noticed: the window of a swing is 40 to 62 ms wide.
  function pointer(e) {
    const finger = e.pointerType === 'touch', c = M.cur;
    if (menu()) return;
    if (e.type === 'pointerdown') {
      if (e.target.closest?.('.rb-tbtn[data-action=jump]')) { press(e.timeStamp); return; }
      if (e.target !== ctx.canvas) return;
      if (finger) { M.finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; input.state.touch = true; e.stopPropagation(); return; }   // not the walking stick
      c.x = e.clientX; c.y = e.clientY;
      if (e.button === 0) press(e.timeStamp);
      return;
    }
    const f = M.finger;
    if (finger) {
      if (f?.id !== e.pointerId) return;
      if (e.type === 'pointermove') { c.x += (e.clientX - f.x) * 1.15; c.y += (e.clientY - f.y) * 1.15; f.x = e.clientX; f.y = e.clientY; tame(); } else M.finger = null;   // from where the ring is: the finger hides nothing
      e.stopPropagation();
    } else if (e.type === 'pointermove') { c.x = e.clientX; c.y = e.clientY; }
  }
  function tame() {   // the pointer stays near the strike zone
    const s = M.stage, c = M.cur; s.screen(-0.7, 1.6, _p); s.screen(0.7, 0.1, _q);
    c.x = Math.min(Math.max(_p.x, _q.x), Math.max(Math.min(_p.x, _q.x), c.x)); c.y = Math.min(_q.y, Math.max(_p.y, c.y));
  }
  const clock = (stamp) => ((M.s.tick + M.s.f) * 1000) / HZ + Math.max(-50, Math.min(250, (stamp || performance.now()) - M.at)) - SEEN;   // ms of this phase at that moment
  function press(stamp) {
    const s = M.s, solo = boss() && !M.others.size;
    M.pressed = true;
    if (pitches()) {
      if (act(KIND.PITCH, M.type, M.aim.u * 1000, M.aim.v * 1000, Math.abs(marker(s.level, clock(stamp))) * 100)) { M.seen.pitch++; G.sfx.beep(520, 0.05); }
    } else if (bats()) {
      if (s.phase !== PHASE.PITCH || s.swing.set) return;   // before the ball is on its way a press means nothing
      const k = touch() ? 1.2 : 1, { u, v } = s.pitch;   // a finger may be a little further off
      act(KIND.SWING, 1, Math.max(-400, Math.min(400, clock(stamp) - (s.pitch.T * 1000) / HZ)), (u - (u - M.aim.u) / k) * 1000, (v - (v - M.aim.v) / k) * 1000);
    } else if (s.phase === PHASE.PLAY && s.off !== M.team && M.dived !== s.pitch.n && s.tick > 7 && Sim.playOf(s).why > WHY.GROUND) {
      M.dived = s.pitch.n;
      const w = Sim.diveWindow(s), ok = act(KIND.DIVE, s.tick);
      if (ok) { M.seen.dive++; say('What a dive!', 1.6); } else if (w && Sim.playOf(s).why !== WHY.HOMER) say(s.tick < w[0] ? 'Too soon.' : 'Too late.', 1.2);
    } else if (solo && (s.phase === PHASE.BREAK ? s.tick > 30 : s.phase === PHASE.DEAD ? s.tick > 35 : Sim.playTime(s) > 1.5)) Sim.skip(s);
    else if (!solo && s.off === M.team && s.phase < PHASE.BREAK && ctx.time - (M.cheerT || -9) > 2) { M.cheerT = ctx.time; act(KIND.CHEER); }
  }
  function read(dt) {
    if (!M.pressed && (input.pressed('jump') || input.pressed('fire'))) press(0);   // a pad or a script: no event of its own
    M.pressed = false;
    const s = M.s, mv = input.move, c = M.cur, aims = bats() || pitches() || (s.who[0] === M.me && s.phase <= PHASE.PITCH);
    if (aims !== M.aims) { M.aims = aims; document.body.classList.toggle('rb-bl-aim', aims); }
    if (!aims) return;
    if (mv.x || mv.y) { M.stage.screen(0, 0.2, _p); M.stage.screen(0, 1.2, _q); const k = Math.abs(_p.y - _q.y) * 0.95 * dt; c.x += mv.x * k; c.y -= mv.y * k; tame(); }
    M.stage.plate(c.x, c.y, _a);
    if (!Number.isFinite(_a.u)) return;
    M.aim.u = Math.min(0.75, Math.max(-0.75, _a.u)); M.aim.v = Math.min(1.7, Math.max(0.12, _a.v));
    if (s.level === 0 && s.phase === PHASE.PITCH && bats()) {   // a Freshman's bat finds its way a little by itself
      const k = 0.35 * Math.min(1, s.tick / s.pitch.T), { u, v } = s.pitch;
      if (Math.hypot(u - M.aim.u, v - M.aim.v) < 0.5 && Sim.inZone(u, v)) { M.aim.u += (u - M.aim.u) * k; M.aim.v += (v - M.aim.v) * k; }
    }
  }
  function choose(i) { M.type = i; G.sfx.beep(620, 0.05); M.cards.forEach((b, j) => b.classList.toggle('on', i === j)); }

  // ---------------------------------------------------------------- what is on the screen
  function build() {
    if (!css) { css = el('style', '', document.head); css.textContent = CSS; }
    host.classList.add('rb-bl-on');
    const hud = M.hud = el('div', 'rb-bl', host), svg = draw('svg', '', hud);
    svg.setAttribute('aria-hidden', 'true');
    M.zone = [draw('path', 'zz', svg), draw('path', 'z', svg)]; M.close = draw('circle', 'c', svg); M.ring = [draw('circle', 'ab', svg), draw('circle', 'a', svg), draw('circle', 'ac', svg)]; M.ring[2].setAttribute('r', 2.5); M.dot = draw('circle', 'm', svg);
    const top = el('div', 'rb-bl-top', hud), line = el('div', 'rb-bl-line', top);
    const team = (t) => { const e = el('span', 't', line); e.style.setProperty('--c', t.short === 'GT' ? t.trim : t.shirt); el('small', '', e).textContent = t.name; el('i', '', e).textContent = t.short; return [e, el('b', '', e)]; };
    M.line = [team(M.teams[0]), team(M.teams[1])]; { const e = el('span', '', line); M.inn = el('b', '', e); M.inning = el('b', 'w', e); M.inning.textContent = ' inning'; }
    const bases = draw('svg', '', el('span', '', line)); bases.setAttribute('viewBox', '0 0 34 26'); bases.setAttribute('role', 'img'); M.diamond = bases;
    M.bases = [[25, 17], [17, 8], [9, 17]].map(([x, y]) => { const r = draw('rect', '', bases); for (const [k, v] of Object.entries({ x: x - 5, y: y - 5, width: 10, height: 10, transform: `rotate(45 ${x} ${y})` })) r.setAttribute(k, v); return r; });
    const n = el('span', 'n', line); M.marks = [['Balls', 'B', 3, ''], ['Strikes', 'S', 2, ''], ['Outs', 'O', Sim.OUTS - 1, 'o']].map(([word, short, k, c]) => { const u = el('u', c, n); el('small', '', u).textContent = word; el('i', '', u).textContent = short; u.setAttribute('role', 'img'); return { u, word, dots: Array.from({ length: k }, () => el('em', '', u)) }; });
    M.say = el('div', 'rb-bl-say', top); M.say.setAttribute('role', 'status');
    const low = M.low = el('div', 'rb-bl-low', hud); M.mark = el('b', '', M.bar = el('div', 'rb-bl-bar', low));
    const box = el('div', 'rb-bl-cards', low); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Pick a pitch');
    M.cards = PITCHES.map((p, i) => { const b = el('button', i ? '' : 'on', box); b.type = 'button'; b.innerHTML = `<kbd>${keyName(input.CARDS[i])}</kbd>${p.name}<small>${p.say}</small>`; b.setAttribute('aria-label', `${p.name}. ${p.say}`); b.onclick = () => { choose(i); ctx.canvas.focus?.({ preventScroll: true }); }; return b; });
  }
  const say = (text, secs = 0) => { set(M.say, text); M.sayT = secs ? ctx.time + secs : 0; };
  const circle = (e, x, y, r) => { e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1)); if (r != null) e.setAttribute('r', Math.max(0, r).toFixed(1)); };
  function overlay() {
    const s = M.s, S = M.stage, t = s.tick + s.f, now = M.cam === 'bat' || M.cam === 'pitch', mine = bats(), sets = s.who[0] === M.me && s.phase < PHASE.PITCH, thrown = s.phase === PHASE.DEAD && s.res.why < WHY.FLY && s.res.why !== WHY.FOUL;
    for (const e of M.zone) show(e, now);
    if (now) {
      const d = [[-1, ZONE.hi], [1, ZONE.hi], [1, ZONE.lo], [-1, ZONE.lo]].map(([k, v]) => { S.screen(k * ZONE.u, v, _p); return `${_p.x.toFixed(1)} ${_p.y.toFixed(1)}`; }).join('L');
      for (const e of M.zone) e.setAttribute('d', `M${d}Z`);
      S.screen(0, 0.775, _p); S.screen(0.1, 0.775, _q);
    }
    const metre = Math.abs(_q.x - _p.x) * 10, R = Sim.tolerance(s.level).r * metre * (touch() ? 1.2 : 1), ring = now && (mine || sets);
    for (const e of M.ring) show(e, ring);
    if (ring) { S.screen(M.aim.u, M.aim.v, _p); M.ring.forEach((e, i) => circle(e, _p.x, _p.y, i < 2 ? (mine ? R : Math.max(9, 0.06 * metre)) : null)); }
    // It closes round the ball until the moment to swing. A Freshman sees where the ball will come, a Sophomore where it is, a Senior has to do without
    const k = mine && s.phase === PHASE.PITCH && !s.swing.set && s.level < 2 ? 1 - t / s.pitch.T : -1, on = now && k > -0.12;
    show(M.close, on);
    if (on) {
      const o = s.level ? Sim.pitchAt(s, t, _a) : s.pitch;
      S.screen(o.u, o.v, _p); circle(M.close, _p.x, _p.y, R * (1 + 2.6 * Math.max(0, k))); cls(M.close, 'now', Math.abs(k) * s.pitch.T < 4);
    }
    show(M.dot, now && thrown);
    if (now && thrown) { S.screen(s.pitch.u, s.pitch.v, _p); circle(M.dot, _p.x, _p.y, 0.05 * metre); cls(M.dot, 'in', Sim.inZone(s.pitch.u, s.pitch.v)); }
  }
  function cards() {
    const on = pitches();
    if (M.low.hidden === on || M.low._first === undefined) { M.low._first = 1; M.low.hidden = !on; if (!on && M.low.contains(document.activeElement)) ctx.canvas.focus?.({ preventScroll: true }); }
    if (on) M.mark.style.transform = `translateX(${((marker(M.s.level, clock(M.at) + SEEN) + 1) / 2 * (M.bar.clientWidth)).toFixed(1)}px)`;
  }
  function tags() {   // the names of the people who pitch and bat, except you
    const s = M.s; let k = 0;
    if (s.phase < PHASE.PLAY || (s.phase === PHASE.DEAD && s.res.why < WHY.FLY)) for (const [j, i] of [[0, 0], [1, 9]]) {
      const name = s.who[j] !== M.me && names.get(s.who[j]);
      if (!name) continue;
      const e = M.names[k] ||= el('div', 'rb-bl-name', M.hud);
      k++; set(e.firstChild || el('b', '', e), name);
      M.stage.at(i, _p, 2.05); show(e, _p.on);
      if (_p.on) e.style.transform = `translate(${_p.x.toFixed(1)}px,${Math.max(120, _p.y).toFixed(1)}px)`;
    }
    for (; k < M.names.length; k++) show(M.names[k], false);
  }
  function word() {   // what the big button does now
    const s = M.s;
    if (pitches()) return 'THROW';
    if (bats()) return 'SWING';
    if (s.phase === PHASE.PLAY && s.off !== M.team && M.dived !== s.pitch.n) { const w = Sim.diveWindow(s); if (w && s.tick <= w[1]) return s.tick >= w[0] ? 'DIVE!' : 'DIVE'; }
    return M.others.size && s.off === M.team && s.phase < PHASE.BREAK ? 'CHEER' : '';
  }
  function lines() {
    const s = M.s, sc = s.score.join(), w = word();
    M.line.forEach(([e, b], i) => { set(b, String(s.score[i])); cls(e, 'bat', s.phase < PHASE.BREAK && s.off === i); });
    set(M.inn, s.phase === PHASE.END ? 'Final' : nth(s.inning)); show(M.inning, s.phase !== PHASE.END);
    const bases = s.phase === PHASE.PLAY ? s.was : s.on, said = bases.map((v, i) => v && ['first', 'second', 'third'][i]).filter(Boolean).join(', ');
    M.bases.forEach((r, i) => cls(r, 'on', !!bases[i])); if (M.said !== said) { M.said = said; M.diamond.setAttribute('aria-label', said ? `Runners on ${said}` : 'No runner'); }
    [s.balls, s.strikes, s.outs].forEach((v, i) => { const m = M.marks[i]; m.dots.forEach((d, j) => cls(d, 'on', j < v)); if (m.v !== v) { m.v = v; m.u.setAttribute('aria-label', `${m.word} ${v}`); } });
    if (sc !== M.score) { M.score = sc; G.progress(s.score[M.team]); }
    if (w !== M.word) {
      M.word = w;
      ctx.emit('ui:buttons', { owner: 'baseball', buttons: [{ action: 'jump', label: w || 'GO', hidden: !w }, ...['ability', 'transform', 'slot1', 'scan', 'map', 'fire', 'interact'].map((action) => ({ action, hidden: true }))] });
      if (w === 'DIVE!' && M.seen.dive < 2) say(touch() ? 'Now: DIVE!' : `Now: ${keyName('KeyK')} or click, and he dives!`, 1.2);
    }
    if (M.sayT && ctx.time > M.sayT) say(M.hint);
  }

  // ---------------------------------------------------------------- what happens, seen from the state
  function watch() {
    const s = M.s, t = touch(), me = M.me, own = M.own, fresh = M.fresh;
    if (s.count !== M.count) {
      const first = M.count < 0, { why, feet } = s.res, bat = s.who[1] === me, text = told(s, WHO, fresh);
      M.count = s.count;
      if (!first && why) {
        if (bat && why > WHY.GROUND) { own.hits++; own.long = Math.max(own.long, feet); }
        if (bat && why === WHY.HOMER) own.homers++;
        if (s.who[0] === me && why === WHY.KOUT) own.outs++;
        say(`${bat && s.swing.on ? `${swingWords(s)} ` : ''}${text}`, 3.2);
        if (why === WHY.HOMER) ui.banner('HOME RUN', `${feet} feet, ${runs(s.res.runs).toLowerCase()}`, 2600);
      }
    }
    const turn = `${s.phase} ${s.pitch.n} ${s.who}`;
    if (turn === M.turn) return;
    M.turn = turn;
    const was = M.phase, bat = s.who[1] === me, field = s.who[0] === me, mine = s.off === M.team;
    M.phase = s.phase;
    if (s.phase !== PHASE.WIND) M.hint = '';
    if (s.phase === PHASE.BREAK) {
      say('');
      ui.banner(`${WHO[s.off].toUpperCase()} BATS`, s.inning > Sim.INNINGS && !s.half ? 'A draw so far: one more inning' : mine ? 'Hit the ball between the white lines' : `Get ${Sim.OUTS} of them out`, 2800);
    } else if (s.phase === PHASE.PICK) {
      const wait = Sim.waits(s, me), name = names.get(s.who[mine ? 1 : 0]);
      if (field) { if (M.seen.pitch < 4) M.hint = M.seen.pitch ? 'Aim at the edge of the box: harder to hit than the middle.' : t ? 'Drag to aim. THROW when the marker is in the green.' : `Aim with the mouse. When the marker is in the green, click, or press the key on a card (${input.CARDS.slice(0, PITCHES.length).map(keyName).join(' ')}) to throw that pitch.`; } else if (bat) { if (M.seen.bat < 4) M.hint = `${t ? 'Drag' : 'Move'} the ring to the ball. ${t ? 'SWING' : `Click or press ${keyName('KeyK')}`} when ${s.level < 2 ? 'the white ring has closed on it' : 'it is over the plate: no white ring helps you here'}.`; } else if (name) M.hint = `${name} ${mine ? 'bats' : 'pitches'}. ${wait === 1 ? 'You are next.' : wait > 1 ? `You are in ${wait} turns.` : 'You come in with the next batter.'}`;
      if (!M.sayT) say(M.hint);   // what happened last can be read to its end
      if (bat) M.seen.bat++;
    } else if (s.phase === PHASE.PLAY) { if (Sim.playOf(s).why !== WHY.FOUL || !bat) say(bat ? swingWords(s) : ''); } else if (s.phase === PHASE.END && was !== PHASE.END) { const [a, b] = s.score; say(''); ui.banner(a === b ? 'DRAW' : `${WHO[a > b ? 0 : 1].toUpperCase()} WINS`, `${a} – ${b}`, 2800); }
  }
  function camera() {
    const s = M.s, hit = s.phase === PHASE.PLAY || (s.phase === PHASE.DEAD && s.res.why >= WHY.FLY) ? Sim.playOf(s).why !== WHY.FOUL : false;
    return s.phase >= PHASE.BREAK ? 'wide' : hit ? 'ball' : s.off === M.team ? 'bat' : 'pitch';
  }

  function update(dt) {
    let t;
    if (M && A.object) A.object.visible = ctx.state === 'editor';   // Customize from the pause menu shows him
    if (!M || !G.live) return;
    if (A.mode !== 'walk') { stop(); return; }
    input.state.arrowLook = false;   // the arrows aim
    A.pos.copy(M.bench); A.vel.set(0, 0, 0); A.grounded = true;
    M.now += Math.min(dt, 0.25);   // a pause of this browser is not a silence of the others
    if (ctx.state === 'play') M.heard.set(net?.id, M.now);
    if ((M.rollT -= dt) < 0) { M.rollT = 0.5; roll(); }
    const s = M.s, decides = boss();
    if (ctx.state === 'play') read(dt);
    if (M.party) talk(dt);
    // No word from the host for 2.5 s: stand still and say so, until his next state, another host, or the end of the party (then you play on alone)
    if (decides) M.quiet = 0;
    const cut = !decides && M.synced && (M.quiet += dt) > 2.5 && s.phase !== PHASE.END, view = { cam: M.cam = camera(), team: M.team, aim: M.aim };
    if (cut !== M.cut) { M.cut = cut; say(cut ? 'Connection lost. Waiting…' : ''); }
    if (cut) { M.acc = 0; M.stage.draw(s, view, 0); return; }
    s.lag = s.who[1] && s.who[1] !== M.me ? 15 : 0;
    M.acc = Math.min(M.acc + dt * HZ, 6);
    for (; M.acc >= 1; M.acc--) { Sim.step(s, decides); watch(); }
    s.f = M.acc; M.at = performance.now();
    if (s.phase === PHASE.PITCH && bats() && !s.swing.set && clock(M.at) > (s.pitch.T * 1000) / HZ + Sim.tolerance(s.level).w * 1.7 + 25) act(KIND.SWING, 0);   // let it go by
    if (s.phase === PHASE.END && (M.endT += dt) > 3.4) { result(); return; }
    view.cam = M.cam = camera();
    M.stage.draw(s, view, dt);
    if ((M.cam === 'bat' || M.cam === 'pitch') && (t = `${s.half}${s.inning} ${innerWidth}`) !== M.faced) { M.faced = t; M.stage.screen(0, 0.775, _p); M.cur.x = _p.x; M.cur.y = _p.y; }   // a new half, a turned phone, another view: the ring starts in the middle
    lines(); overlay(); cards(); tags();
  }

  return { get on() { return !!M; }, get state() { return M && { ...M.s, me: M.me, team: M.team, boss: boss(), word: M.word, say: M.say.textContent, own: M.own, others: M.others.size, synced: M.synced, aim: M.aim, cam: M.cam, stage: M.stage }; }, start, stop, update, hear };
}
