// ctx.party: play a minigame together. The server (server/party.js) keeps the parties; this module shows them and starts
// the games. Loads after multiplayer.js and games.js, before the games. Without a server ctx.party is undefined.
//
// A game takes part by telling games.js (see the top of games.js):
//   G.party({ id, title, start, unit, lowerIsBetter, live, teams, options })
//     start({ seed, team, opts, late }): run one round now, without asking anything. Everyone's countdown starts together.
//     late: the round was already on.
//     live: one shared world, run by the host's browser; others may join mid-round. teams: ['Nav', 'Willage'].
//     options: [{ label, value }] (whole numbers) the host picks from.
//   and, while it runs, G.progress(v): how far this player is (0-1 in a race, the score so far otherwise).
// games.js passes G.finish on as the player's result; a game that stops without one counts as "did not finish".
//
// Shared worlds (live) also use
//   send(type, numbers, to = 'all')   type: a-z, up to 8 letters. to: 'all', 'host' or a player id. Up to 45 a second.
//                                     type 'state' is the host's world: the server keeps the last one for those who join.
//   on(type, fn(from, numbers))       numbers come from another browser: check them before use.
//   isHost changes when the host leaves or hides the tab: whoever has it runs the world.
//
//   mine: the party this player is in, as the server sends it, or null.  playing: this player's round is on.
//   list, seed, slot (this player's place among the members), others() -> [{ id, name, team, pos }] still in the round
export async function init(ctx) {
  const net = ctx.multiplayer?.net, G = ctx.games, A = ctx.avatar, ui = ctx.ui;
  if (!net) return;
  const D = document, el = (tag, cls, text) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, onclick, cls = 'rb-btn') => Object.assign(el('button', cls, text), { type: 'button', onclick });
  const S = { list: [], round: 0, playing: false, idle: 0, seed: 0, sentT: 0, sent: null, progress: null, starting: false };
  const scores = new Map();     // player id -> progress in this round
  const handlers = new Map();
  const mine = () => S.list.find((p) => p.members.some((m) => m.id === net.id)) || null;
  const me = (p = mine()) => p?.members.find((m) => m.id === net.id) || null;
  const def = (p) => G.parties.get(p.game);
  const title = (p) => def(p)?.title || 'A game';
  const op = (msg) => net.send('party', msg);

  // ---------------------------------------------------------------- server messages
  net.on('parties', (list) => {
    const was = mine();
    S.list = Array.isArray(list) ? list : [];
    const now = mine();
    if (was && !now && S.playing) { S.playing = false; ui.panel('party', null); }
    if (now?.ending && now.round === S.round && S.playing) {   // hand in what there is: a score counts, half a race does not
      finish(def(now)?.lowerIsBetter ? null : S.progress);
      try { ctx.activity?.stop(); } catch (e) { ctx.report('party', e); }
    }
    if (was?.id === now?.id && was?.state === 'play' && now.state === 'lobby') closed(now);
    if (was?.id === now?.id && now && was.host !== now.host && now.host === net.id) ui.toast(now.state === 'play' && now.live ? 'You are the host now. Keep this tab open.' : 'You are the host now.', 3200);
    if (now && was?.id === now.id) for (const m of now.members) if (m.id !== net.id && !was.members.some((w) => w.id === m.id)) ui.toast(`${net.nameOf(m.id)} joined the party`, 2200);
    if (now && invited?.id === now.id) invite(null);
    render(); standings();
  });
  net.on('party:go', (msg) => go(msg));
  net.on('party:invite', ({ id, from }) => { if (from !== net.id && !net.muted(from) && !mine() && S.list.some((p) => p.id === id)) invite({ id, from }); });
  net.on('party:out', ({ why }) => ui.toast(why === 'kicked' ? 'The host removed you from that party' : 'That party is over', 2800));
  net.on('pm', (msg) => {
    if (!S.playing || !Array.isArray(msg)) return;
    const [from, type, numbers] = msg;
    if (type === 'prog') { if (Number.isFinite(numbers[0])) scores.set(from, numbers[0]); return; }
    handlers.get(type)?.(from, numbers);
  });

  // ---------------------------------------------------------------- a round
  async function go({ id, round, seed, late = false }) {
    const p = mine(), d = p && def(p);
    if (!p || p.id !== id || ctx.state === 'title' || ctx.state === 'loading') return;
    if (!d) { op({ op: 'finish', round, value: null }); ui.toast('Refresh the page to play this game', 3200); return; }
    scores.clear();
    Object.assign(S, { round, seed, playing: true, idle: 0, progress: null, sent: null });
    setOpen(false);
    if (ctx.state !== 'play') ctx.setState('play');
    try { ctx.activity?.stop(); } catch (e) { ctx.report('party', e); }
    if (A.mode !== 'walk') A.setMode('walk');
    S.starting = true;
    try { await d.start({ seed, team: me(p).team, opts: p.opts, late }); } catch (e) { ctx.report('party', e); }
    S.starting = false;
    render(); standings();
  }
  // games.js: the player's round is over, with a value or without
  function finish(value) {
    if (!S.playing) return false;
    S.playing = false;
    op({ op: 'finish', round: S.round, value: Number.isFinite(value) ? value : null });
    return true;
  }
  function closed(now) {
    if (S.playing) { S.playing = false; try { ctx.activity?.stop(); } catch (e) { ctx.report('party', e); } }
    const rows = ranked(now);
    if (!now.live && rows.length > 1 && rows[0].done && rows[0].value != null) ui.toast(`${rows[0].id === net.id ? 'You win' : `${net.nameOf(rows[0].id)} wins`} · ${title(now)}`, 4200);
    boardUntil = ctx.time + 20;
    unseen = true;
  }

  // ---------------------------------------------------------------- standings
  let boardUntil = 0, unseen = false;
  const show = (p, v) => { const d = def(p); return d?.unit === 's' ? G.fmt(v) : `${Math.round(v * 10) / 10}${d?.unit ? ` ${v === 1 ? d.unit.replace(/(?<=ss)es$|(?<!s)s$/, '') : d.unit}` : ''}`; };
  // Finishers first in a race; by score otherwise. Those who did not finish go last.
  function ranked(p) {
    const low = def(p)?.lowerIsBetter, play = p.state === 'play';
    const key = (m) => {
      const prog = m.id === net.id ? S.progress : scores.get(m.id);
      if (low) return m.done ? (m.value == null ? [2, 0] : [0, m.value]) : [1, -(prog || 0)];
      return m.done ? (m.value == null ? [1, 0] : [0, -m.value]) : [0, -(prog || 0)];
    };
    return p.members.filter((m) => !m.wait && (play || m.done)).map((m) => [m, key(m)]).sort(([, a], [, b]) => a[0] - b[0] || a[1] - b[1]).map(([m]) => m);
  }
  function score(p, m) {
    if (m.done) return m.value == null ? 'out' : show(p, m.value);
    const v = m.id === net.id ? S.progress : scores.get(m.id);
    return v == null ? '' : def(p)?.lowerIsBetter ? `${Math.round(Math.min(1, v) * 100)}%` : show(p, v);
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  function standings() {
    const p = mine(), on = p && p.members.length > 1 && !p.live && (p.state === 'play' ? me(p) && !me(p).wait : ctx.time < boardUntil);
    if (!on) { ui.panel('party', null); return; }
    const rows = ranked(p), at = rows.findIndex((m) => m.id === net.id), n = p.state === 'play' && innerHeight > innerWidth ? 2 : 5, top = rows.slice(0, n);   // (upright phone: the game needs the room)
    if (at >= n) top[n - 1] = rows[at];
    ui.panel('party', `<div class="rb-k">${p.state === 'play' ? 'Party' : 'Party result'}</div>${top.map((m) => `<div class="rb-prow${m.id === net.id ? ' me' : ''}"><b>${rows.indexOf(m) + 1}</b><span>${esc(m.id === net.id ? 'You' : net.nameOf(m.id))}</span><i>${esc(score(p, m))}</i></div>`).join('')}`);
  }

  // ---------------------------------------------------------------- the panel
  const css = el('style');
  css.textContent = `
    .rb-mp [data-party] { position: relative; border-left: 1px solid rgba(179,163,105,.45) !important; margin: 0 -12px 0 12px; }
    .rb-mp [data-party].new::after { content: ''; position: absolute; right: 5px; top: 6px; width: 7px; height: 7px; background: var(--rb-buzz); clip-path: var(--rb-hexclip); }
    .rb-party { pointer-events: auto; display: flex; flex-direction: column; gap: 8px; margin-top: 10px; padding: 12px; background: #01203d; box-sizing: border-box; overflow: auto;
      max-height: calc(100dvh / var(--ui) - var(--mp-top) - 58px - var(--sat, 0px) - var(--sab, 0px)); }
    .rb-touchui .rb-party { max-height: calc(100dvh - var(--mp-top) - 66px - var(--sat, 0px) - var(--sab, 0px)); }
    .rb-party[hidden] { display: none; }
    .rb-party h3 { margin: 0; font-size: 14px; }
    .rb-party p { margin: 0; color: var(--rb-t2); }
    .rb-party .row { display: flex; align-items: center; gap: 8px; min-height: 36px; }
    .rb-party .row > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rb-party .row small { display: block; font-size: 12px; color: var(--rb-t2); overflow: hidden; text-overflow: ellipsis; }
    .rb-party .row i { font-style: normal; color: var(--rb-t2); }
    .rb-party .acts { display: flex; flex-wrap: wrap; gap: 8px; }
    .rb-party .rb-btn, .rb-party select { min-height: 36px; padding: 0 12px; text-transform: none; letter-spacing: .04em; }
    .rb-touchui .rb-party .rb-btn, .rb-touchui .rb-party select { min-height: 44px; }
    :is(.rb-party, .rb-invite) .go { background: var(--rb-buzz); color: #001c36; font-weight: 700; }
    .rb-party select { width: 100%; font: inherit; color: #fff; background: #001a33; border: 1px solid var(--rb-gold); border-radius: 0; }
    .rb-party :is(button, select):focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
    .rb-invite { pointer-events: auto; margin-top: 10px; padding: 10px 12px; background: #01203d; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .rb-invite[hidden] { display: none; }
    .rb-invite span { flex: 1 1 100%; }
    .rb-invite .rb-btn { min-height: 36px; padding: 0 12px; text-transform: none; letter-spacing: .04em; }
    .rb-touchui .rb-invite .rb-btn { min-height: 44px; }
    .rb-prow { display: flex; gap: 8px; margin-top: 3px; min-width: 170px; }
    .rb-prow b { width: 1.2em; } .rb-prow span { flex: 1; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .rb-prow i { font-style: normal; }
    .rb-prow.me { color: var(--rb-buzz); }`;
  D.head.appendChild(css);
  const open = btn('Party', () => setOpen(box.hidden));
  open.dataset.party = ''; open.setAttribute('aria-expanded', 'false');
  net.panel.querySelector('.rb-mp-bar').appendChild(open);
  const box = el('div', 'rb-panel rb-party'); box.hidden = true; box.tabIndex = -1;
  const card = el('div', 'rb-panel rb-invite'); card.hidden = true; card.setAttribute('role', 'status');
  net.panel.append(card, box);
  let relock = false;
  function setOpen(on) {
    if (box.hidden !== on) return;
    box.hidden = !on;
    open.setAttribute('aria-expanded', String(on));
    D.documentElement.classList.toggle('rb-mp-open', on);
    if (on) {
      net.setChat(false, true);
      unseen = false;
      relock = ctx.input.state.locked;
      render();
      (box.querySelector('button, select') || box).focus();
      ctx.input.exitLock();
    } else if (box.contains(D.activeElement) || D.activeElement === open || D.activeElement === D.body) {
      ctx.canvas.focus();
      if (relock && ctx.state === 'play') ctx.input.requestLock();
    }
    open.classList.toggle('new', unseen);
  }
  net.panel.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !box.hidden) { setOpen(false); e.preventDefault(); e.stopPropagation(); } });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ctx.state !== 'play' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.code === 'KeyP' && net.id) { e.preventDefault(); setOpen(box.hidden); }
    else if (e.code === 'KeyY' && invited) { e.preventDefault(); accept(); }
    else if (e.code === 'KeyN' && invited) { e.preventDefault(); invite(null); }
  });

  // An invitation: a card under the chat bar for 20 s.
  let invited = null, inviteT = 0;
  function invite(v) {
    invited = v; clearTimeout(inviteT);
    card.hidden = !v;
    card.textContent = '';
    if (!v) return;
    const p = S.list.find((x) => x.id === v.id), touch = ctx.isTouch;
    card.append(el('span', '', `${net.nameOf(v.from)} invites you: ${title(p)}${p.state === 'play' && p.live ? ' (round on)' : ''}`),
      btn(touch ? 'Join' : 'Y  Join', accept, 'rb-btn go'), btn(touch ? 'Not now' : 'N  Not now', () => invite(null)));
    inviteT = setTimeout(() => invite(null), 20000);
  }
  function accept() { const v = invited; invite(null); if (v) join(v.id); }

  // Fewer members on a side: the side to join.
  const smaller = (p) => { const n = [0, 0]; for (const m of p.members) n[m.team]++; return n[1] < n[0] ? 1 : 0; };
  async function leaveGame() {   // joining or leaving in the middle of another game
    const cur = ctx.activity;
    if (!cur) return true;
    if (!(await ui.choose(`Quit ${cur.name}?`, [{ label: `Quit ${cur.name}`, value: true }]))) return false;
    try { cur.stop(); } catch (e) { ctx.report('party', e); }
    return true;
  }
  async function join(id, team) {
    const p = S.list.find((x) => x.id === id);
    if (!p || (p.state === 'play' && p.live && !(await leaveGame()))) return;
    op({ op: 'join', id, team: team ?? smaller(p) });
  }
  const kind = (d) => ({ live: !!d.live, race: !!d.lowerIsBetter });
  function create(game, opts = 0, team = 0) { const d = G.parties.get(game); if (d) op({ op: 'create', game, opts, team, ...kind(d) }); }
  const start = () => { const p = mine(); if (p?.host === net.id) op({ op: 'start' }); };

  let drawn = '';
  function render() {
    const p = mine(), n = S.list.length;
    open.textContent = p ? `Party ${p.members.length}` : n ? `Party (${n})` : 'Party';
    open.title = ctx.isTouch ? '' : 'P';
    open.hidden = !net.id;
    if (!net.id) { setOpen(false); invite(null); }
    if (box.hidden) { drawn = ''; return; }
    const key = JSON.stringify([S.list, net.online, p && p.members.map((m) => net.nameOf(m.id))]);
    if (key === drawn) return;
    drawn = key;
    const at = [...box.querySelectorAll('button, select')].indexOf(D.activeElement), scroll = box.scrollTop;   // keep the keyboard's place
    box.textContent = '';
    if (p) inParty(p); else noParty();
    box.scrollTop = scroll;
    if (at >= 0) (box.querySelectorAll('button, select')[at] || box.querySelector('button') || box).focus();
  }
  function gamePicker(value) {
    const s = el('select'); s.setAttribute('aria-label', 'Game');
    for (const d of G.parties.values()) for (const o of d.options || [null]) s.append(new Option(d.title + (o ? ` · ${o.label}` : ''), `${d.id}:${o ? o.value : 0}`));
    s.value = value || s.options[0]?.value;
    return s;
  }
  function noParty() {
    box.append(el('h3', '', 'Play together'));
    for (const p of S.list) {
      const row = el('div', 'row'), who = el('span', '', title(p)), d = def(p), live = p.state === 'play' && p.live;
      who.append(el('small', '', `${net.nameOf(p.host)}${p.members.length > 1 ? ` +${p.members.length - 1}` : ''} · ${p.state === 'lobby' ? 'waiting to start' : live ? 'round on, join in' : 'playing, next round'}`));
      row.append(who);
      if (d?.teams) d.teams.forEach((t, i) => row.append(btn(t, () => join(p.id, i)))); else row.append(btn('Join', () => join(p.id)));
      box.append(row);
    }
    if (!S.list.length) box.append(el('p', '', 'No parties yet. Pick a game, then invite everyone.'));
    const s = gamePicker(), acts = el('div', 'acts');
    acts.append(btn('Start a party', () => { const [g, o] = s.value.split(':'); create(g, +o); }, 'rb-btn go'));
    box.append(s, acts);
  }
  function inParty(p) {
    const d = def(p), host = p.host === net.id, lobby = p.state === 'lobby', acts = el('div', 'acts');
    box.append(el('h3', '', title(p)));
    if (host && lobby) {
      const s = gamePicker(`${p.game}:${p.opts}`);
      s.onchange = () => { const [g, o] = s.value.split(':'); op({ op: 'game', game: g, opts: +o, ...kind(G.parties.get(g)) }); };
      box.append(s);
    } else if (d?.options) box.append(el('p', '', d.options.find((o) => o.value === p.opts)?.label || ''));
    const order = p.round ? [...ranked(p), ...p.members.filter((m) => !ranked(p).includes(m))] : p.members;
    for (const m of order) {
      const row = el('div', 'row'), self = m.id === net.id, who = el('span', '', self ? 'You' : net.nameOf(m.id));
      const note = [m.id === p.host && 'host', d?.teams?.[m.team], m.off && 'reconnecting', m.wait && 'plays next round'].filter(Boolean).join(' · ');
      if (note) who.append(el('small', '', note));
      row.append(who);
      if (m.done) row.append(el('i', '', m.value == null ? 'out' : show(p, m.value)));
      if (self && d?.teams && lobby) row.append(btn(`Join ${d.teams[1 - m.team]}`, () => op({ op: 'team', team: 1 - m.team })));
      if (host && !self) { const x = btn('✕', () => op({ op: 'kick', id: m.id })); x.setAttribute('aria-label', `Remove ${net.nameOf(m.id)}`); row.append(x); }
      box.append(row);
    }
    if (host) acts.append(lobby ? btn(p.round ? 'Play again' : 'Start', start, 'rb-btn go') : btn('End the round', () => op({ op: 'end' })));
    else if (lobby) box.append(el('p', '', `Waiting for ${net.nameOf(p.host)} to start.`));
    if (net.online > p.members.length) acts.append(btn(`Invite everyone (${net.online - p.members.length})`, () => { op({ op: 'invite' }); ui.toast('Invitation sent', 1800); }));
    acts.append(btn('Leave', leave));
    box.append(acts);
  }
  function leave() {
    const playing = S.playing;
    S.playing = false;
    op({ op: 'leave' });
    if (playing) try { ctx.activity?.stop(); } catch (e) { ctx.report('party', e); }
  }

  // games.js asks before a solo start while others are online: true: play alone; false: a party took over.
  // team: the side whose door they stand at, if the game has sides.
  async function ask(id, team) {
    const d = G.parties.get(id), p = mine();
    if (!d || !net.id || net.online < 2) return true;
    if (p && (p.host !== net.id || p.state !== 'lobby')) return true;   // waiting in a lobby: play alone meanwhile
    const choices = [{ label: 'Play solo', value: 'solo' }];
    if (p) { if (p.members.length > 1) choices.push({ label: `Start for the party (${p.members.length})`, value: 'mine' }); }
    else {
      for (const q of S.list) if (q.game === id) choices.push({ label: `Join ${net.nameOf(q.host)}'s party (${q.members.length})`, value: q.id });
      choices.push({ label: 'Start a party', value: 'new' });
    }
    if (choices.length < 2) return true;
    const v = await ui.choose(d.title, choices);
    if (v === 'solo') return true;
    if (v === 'mine') { op({ op: 'game', game: id, opts: p.game === id ? p.opts : d.options?.[0].value || 0, ...kind(d) }); start(); }
    else if (v === 'new') { create(id, d.options?.[0].value || 0, team); setOpen(true); }
    else if (v != null) join(v, team);
    return false;
  }

  ctx.party = {
    get mine() { return mine(); }, get list() { return S.list; }, get playing() { return S.playing; }, get starting() { return S.starting; },
    get isHost() { return !S.playing || mine()?.host === net.id; },
    get seed() { return S.seed; }, get slot() { return Math.max(0, mine()?.members.findIndex((m) => m.id === net.id) ?? 0); },
    others: () => (S.playing ? mine()?.members || [] : []).filter((m) => m.id !== net.id && !m.done && !m.wait && !m.off).map((m) => ({ id: m.id, name: net.nameOf(m.id), team: m.team, pos: net.posOf(m.id) })),
    create, join, leave, start, ask, finish, setOpen,
    send(type, numbers, to = 'all') { if (S.playing) net.send('pm', [to, type, numbers]); },
    on(type, fn) { handlers.set(type, fn); },
    progress(v) { if (S.playing && Number.isFinite(v)) S.progress = v; },
  };

  ctx.on('state', ({ to }) => { if (to !== 'play') setOpen(false); });
  ctx.on('mp:chat', () => setOpen(false));
  let t = 0;
  return {
    update(dt) {
      if (S.playing && !S.starting) {   // the game stopped without a result: quit, or its place in the world is gone
        S.idle = ctx.activity ? 0 : S.idle + dt;
        if (S.idle > 1) finish(null);
      }
      if ((t += dt) < 0.5) return;
      t = 0;
      if (S.playing && S.progress !== S.sent) { S.sent = S.progress; ctx.party.send('prog', [S.progress]); }
      open.classList.toggle('new', unseen && box.hidden);
      render(); standings();
    },
  };
}
