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
//   on(type, fn(from, numbers))       numbers come from another browser: check them before use. Every game hears every type.
//   isHost changes when the host leaves or hides the tab: whoever has it runs the world.
//
//   mine: the party this player is in, as the server sends it, or null.  playing: this player's round is on.
//   host(id, opts, team): nobody else is online (ask() said 'open'): a round of one, which others may join later.
//   list, seed, slot (this player's place among the members), others() -> [{ id, name, team, pos }] still in the round
//   inviteTo(id): invite that one player (outside a party: start one of the last game first); canInvite(id): the label of the
//   button for it, or '' (the server is older, that player is offline, in a party or muted, or there is nothing to invite to)
export async function init(ctx) {
  const net = ctx.multiplayer?.net, G = ctx.games, A = ctx.avatar, ui = ctx.ui;
  if (!net) return;
  const D = document, el = (tag, cls, text) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (text, onclick, cls = 'rb-btn', key = text) => {   // key: the button keeps the focus under this name when the panel is drawn again
    const b = Object.assign(el('button', cls, text), { type: 'button', onclick });
    b.dataset.k = key;
    return b;
  };
  const S = { list: [], id: 0, round: 0, value: null, lost: 0, playing: false, idle: 0, seed: 0, sentT: 0, sent: null, progress: null, starting: false, one: false };
  const scores = new Map();     // player id -> progress in this round
  const handlers = new Map();
  const mine = () => S.list.find((p) => p.members.some((m) => m.id === net.id)) || null;
  const me = (p = mine()) => p?.members.find((m) => m.id === net.id) || null;
  const def = (p) => G.parties.get(p.game);
  const title = (p) => def(p)?.title || 'A game';
  const op = (msg) => net.send('party', msg);
  const ready = () => net.up || (ui.toast('No connection. Try again in a moment.', 2800), false);
  let from = null;   // the connection S.list came over
  function dropped() {   // it is gone (the server restarted, or was out of reach for too long), and with it the place in a party
    if (from && S.list.some((p) => p.members.some((m) => m.id === from))) ui.toast(S.playing ? 'Connection lost. You play on alone.' : 'Connection lost. You are out of the party.', 4000);
    from = net.id; S.list = [];
  }

  // ---------------------------------------------------------------- server messages
  net.on('parties', (list) => {
    if (net.id !== from) dropped();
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
    if (invited && (now || !S.list.some((p) => p.id === invited.id))) invite(null);
    if (pending && now) { if (now.host === net.id && performance.now() - pending[1] < 5000) op({ op: 'invite', to: pending[0] }); pending = null; }
    render(); standings();
  });
  net.on('party:go', (msg) => go(msg));
  net.on('time', (t) => { S.one = t?.i === 1; });   // this server sends an invitation to one player only to them
  net.on('party:invite', ({ id, from, to }) => {
    if (to) { asked.set(to, performance.now()); ui.toast(`Invited ${called(to)}`, 1800); render(); return; }
    if (from === net.id || mine()?.id === id) { sent = { t: performance.now(), id, from }; render(); }
    if (from === net.id) ui.toast('Invitation sent', 1800);
    if (from !== net.id && !net.muted(from) && !mine() && S.list.some((p) => p.id === id)) invite({ id, from });
  });
  net.on('party:no', ({ to, why, s }) => {
    const n = called(to);
    ui.toast(why === 'wait' ? `Wait ${s} s before you invite ${n}` : why === 'party' ? (mine()?.members.some((m) => m.id === to) ? `${n} is already in your party` : `${n} is in another party`)
      : `${n} is not online right now`, 3200);
  });
  net.on('party:out', ({ why }) => ui.toast(why === 'kicked' ? 'The host removed you from that party' : 'That party is over', 2800));
  net.on('pm', (msg) => {
    if (!S.playing || !Array.isArray(msg)) return;
    const [from, type, numbers] = msg;
    if (type === 'prog') { if (numbers[0] >= 0 && numbers[0] <= 1e6) scores.set(from, numbers[0]); return; }
    for (const fn of handlers.get(type) || []) fn(from, numbers);
  });

  // ---------------------------------------------------------------- a round
  async function go({ id, round, seed, late = false }) {
    const p = mine(), d = p && def(p);
    if (!p || p.id !== id || ctx.state === 'title' || ctx.state === 'loading') return;
    if (!d) { op({ op: 'finish', round, value: null }); ui.toast('Refresh the page to play this game', 3200); return; }
    scores.clear();
    Object.assign(S, { id, round, seed, value: null, playing: true, idle: 0, progress: null, sent: null });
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
    S.value = Number.isFinite(value) ? value : null;
    op({ op: 'finish', round: S.round, value: S.value });
    return true;
  }
  function closed(now) {
    if (S.playing) { S.playing = false; try { ctx.activity?.stop(); } catch (e) { ctx.report('party', e); } }
    const rows = ranked(now), best = rows[0]?.value;
    if (!now.live && rows.length > 1 && best != null && (best || def(now)?.lowerIsBetter)) {   // 0 points: nobody won
      const who = rows[1].value === best ? 'Draw' : rows[0].id === net.id ? 'You win' : `${net.nameOf(rows[0].id)} wins`;
      ui.toast(`${who} · ${title(now)}`, 4200);
    }
    boardUntil = ctx.time + 20;
    unseen = true;
  }

  // ---------------------------------------------------------------- standings
  let boardUntil = 0, unseen = false;
  const show = (p, v) => { const d = def(p); return d?.unit === 's' ? G.fmt(v) : `${Math.round(v * 10) / 10}${d?.unit ? ` ${v === 1 ? d.unit.replace(/(?<=ss)es$|(?<!s)s$/, '') : d.unit}` : ''}`; };
  // Finishers first in a race; by score otherwise. Those who did not finish go last.
  function key(p, m) {
    const prog = (m.id === net.id ? S.progress : scores.get(m.id)) || 0;
    if (def(p)?.lowerIsBetter) return m.done ? (m.value == null ? [2, 0] : [0, m.value]) : [1, -prog];
    return m.done ? (m.value == null ? [1, 0] : [0, -m.value]) : [0, -prog];
  }
  const cmp = (p, m, n) => { const a = key(p, m), b = key(p, n); return a[0] - b[0] || a[1] - b[1]; };
  const ranked = (p) => p.members.filter((m) => !m.wait && (p.state === 'play' || m.done)).sort((m, n) => cmp(p, m, n));
  function score(p, m) {
    if (m.done) return m.value == null ? 'out' : show(p, m.value);
    const v = m.id === net.id ? S.progress : scores.get(m.id);
    return v == null ? '' : def(p)?.lowerIsBetter ? `${Math.round(Math.min(1, v) * 100)}%` : show(p, v);
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  function standings() {
    const p = mine(), on = p && p.members.length > 1 && !p.live && (p.state === 'play' ? me(p) && !me(p).wait : ctx.time < boardUntil);
    const rows = on ? ranked(p) : [];
    if (!rows.length) { ui.panel('party', null); return; }   // also in the lobby once the host has picked another game
    // On a phone the game's own panel needs the room: upright two rows, sideways only this player's place, on the button.
    const at = rows.findIndex((m) => m.id === net.id), n = p.state === 'play' && innerHeight > innerWidth ? 2 : 5, top = rows.slice(0, n);
    const place = (m) => 1 + rows.findIndex((o) => !cmp(p, o, m));   // a tie shares it
    if (p.state === 'play' && innerHeight < 520) { ui.panel('party', null); open.textContent = `Party ${place(rows[at])}/${rows.length}`; return; }
    if (at >= n) top[n - 1] = rows[at];
    ui.panel('party', `<div class="rb-k">${p.state === 'play' ? 'Party' : 'Party result'}</div>${top.map((m) => `<div class="rb-prow${m.id === net.id ? ' me' : ''}"><b>${place(m)}</b><span>${esc(m.id === net.id ? 'You' : net.nameOf(m.id))}</span><i>${esc(score(p, m))}</i></div>`).join('')}`);
  }

  // ---------------------------------------------------------------- the panel
  const css = el('style');
  css.textContent = `
    .rb-mp [data-party] { position: relative; border-left: 1px solid rgba(179,163,105,.45) !important; }
    .rb-mp [data-party].new::after { content: ''; position: absolute; right: 5px; top: 6px; width: 7px; height: 7px; background: var(--rb-buzz); clip-path: var(--rb-hexclip); }
    /* The keys that open them, with a keyboard only. The dot of .new is a ::before on touch screens. */
    .rb-root:not(.rb-touchui) .rb-mp :is([data-toggle], [data-party])::before { margin-right: 7px; padding: 1px 5px; border: 1px solid rgba(255,209,92,.6); color: #FFD15C; font-size: 11px; font-weight: 700; letter-spacing: 0; }
    .rb-root:not(.rb-touchui) .rb-mp [data-toggle]::before { content: 'C'; }
    .rb-root:not(.rb-touchui) .rb-mp [data-party]::before { content: 'P'; }
    .rb-party { pointer-events: auto; display: flex; flex-direction: column; gap: 8px; margin-top: 10px; padding: 12px; background: #01203d; box-sizing: border-box; overflow: auto;
      max-height: calc(100dvh / var(--ui) - var(--mp-top) - 58px - var(--sat, 0px) - var(--sab, 0px)); }
    .rb-party[hidden] { display: none; }
    .rb-party:focus { outline: none; }
    .rb-party :disabled, .rb-party [aria-disabled=true] { opacity: .7; cursor: default; }
    .rb-party h3 { margin: 0; font-size: 14px; }
    .rb-party p { margin: 0; color: var(--rb-t2); }
    .rb-party .row { display: flex; align-items: center; gap: 8px; min-height: 36px; }
    .rb-party .row > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rb-party .row small { display: block; white-space: normal; font-size: 12px; color: var(--rb-t2); overflow: hidden; text-overflow: ellipsis; }
    .rb-party .row i { font-style: normal; color: var(--rb-t2); }
    .rb-party .acts { display: flex; flex-wrap: wrap; gap: 8px; }
    .rb-party .rb-btn, .rb-party select { min-height: 36px; padding: 0 12px; text-transform: none; letter-spacing: .04em; }
    .rb-party .acts .rb-btn { padding: 0 10px; }   /* Start, Invite and Leave in one row */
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
  const box = el('div', 'rb-panel rb-party'); box.hidden = true; box.tabIndex = -1; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Party');
  const card = el('div', 'rb-panel rb-invite'); card.hidden = true; card.setAttribute('role', 'status');
  net.panel.append(card, box);
  function setOpen(on) {
    if (box.hidden !== on) return;
    box.hidden = !on;
    open.setAttribute('aria-expanded', String(on));
    if (on) { net.setChat(false, true); ctx.input.letGo(); }   // first: closing the chat takes rb-mp-open away
    D.documentElement.classList.toggle('rb-mp-open', on);
    if (on) {
      unseen = false; menu = '';
      net.relock = ctx.input.state.locked;
      render();
      box.focus();   // not a button: the next key may be meant for the game
      ctx.input.exitLock();
    } else if (box.contains(D.activeElement) || D.activeElement === open || D.activeElement === D.body) {
      ctx.canvas.focus();
      if (net.relock && ctx.state === 'play') ctx.input.requestLock();
    }
    open.classList.toggle('new', unseen);
  }
  ctx.canvas.addEventListener('pointerdown', () => setOpen(false));
  net.panel.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !box.hidden) { setOpen(false); e.preventDefault(); e.stopPropagation(); } });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ctx.state !== 'play' || (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !box.contains(e.target))) return;
    if (e.code === 'KeyP' && net.id) { e.preventDefault(); setOpen(box.hidden); }
    else if (e.code === 'KeyY' && invited) { e.preventDefault(); accept(); }
    else if (e.code === 'KeyN' && invited) { e.preventDefault(); invite(null); }
  });

  // An invitation: a card under the chat bar for 20 s. sent: the last one from this player or party, one in 20 s.
  let invited = null, inviteT = 0, sent = { t: -1e9, id: 0, from: '' };
  const resting = (p) => performance.now() - sent.t < 20000 && (sent.from === net.id || sent.id === p.id);
  function invite(v) {
    invited = v; clearTimeout(inviteT);
    card.hidden = !v;
    card.textContent = '';
    if (!v) return;
    const p = S.list.find((x) => x.id === v.id), touch = ctx.isTouch;
    card.append(el('span', '', `${net.nameOf(v.from)} invites you: ${title(p)}${p.state === 'play' && p.live ? ' (round on)' : ''}`),
      btn(touch ? 'Join' : 'Y  Join', accept, 'rb-btn go'), btn(touch ? 'Not now' : 'N  Not now', () => invite(null)), btn('Mute', () => { net.mute(v.from); invite(null); }));
    inviteT = setTimeout(() => invite(null), 20000);
  }
  function accept() { const v = invited; invite(null); if (v) join(v.id); }

  // Fewer members on a side: the side to join.
  const smaller = (p) => { const n = [0, 0]; for (const m of p.members) n[m.team]++; return n[1] < n[0] ? 1 : 0; };
  async function leaveGame() {   // joining or leaving in the middle of another game
    const cur = ctx.activity;
    if (!cur || cur === ctx.interiors?.visit) return true;   // looking round a room: nothing to lose
    if (!(await ui.choose(`Quit ${cur.name}?`, [{ label: `Quit ${cur.name}`, value: true }]))) return false;
    try { cur.stop(); } catch (e) { ctx.report('party', e); }
    return true;
  }
  async function join(id, team) {
    const p = S.list.find((x) => x.id === id);
    if (!ready() || !p || (p.state === 'play' && p.live && !(await leaveGame()))) return;
    op({ op: 'join', id, team: team ?? smaller(p) });
  }
  const kind = (d) => ({ live: !!d.live, race: !!d.lowerIsBetter });
  let last = null;   // [game, opts] of the last party this player started: "Invite" outside a party starts one of it
  function create(game, opts = 0, team = 0) { const d = G.parties.get(game); if (d && ready()) { last = [game, opts]; op({ op: 'create', game, opts, team, ...kind(d) }); } }

  // One player: from the list in the panel, or a name in the chat. asked: id -> when, the server takes one in 20 s.
  const asked = new Map(), names = new Map();   // names: as they were when asked, for an answer after that player left
  let pending = null;   // [id, when]: invited before the party was there
  const left = (id) => Math.ceil((20000 - performance.now() + (asked.get(id) ?? -1e9)) / 1000), recent = (id) => left(id) > 0;
  const called = (id) => names.get(id) || net.nameOf(id), here = (id) => net.ids.includes(id) && !!names.set(id, net.nameOf(id));   // online
  const inAny = (id) => S.list.some((p) => p.members.some((m) => m.id === id));
  function inviteTo(id) {
    here(id);
    if (recent(id)) ui.toast(`Wait ${left(id)} s before you invite ${called(id)}`, 2400);
    else if (!ready()) return;
    else if (mine()) op({ op: 'invite', to: id });
    else if (last) { pending = [id, performance.now()]; create(...last); }
  }
  // The label of the button for that player, or '' (the server cannot, or there is nothing to invite to).
  const canInvite = (id) => (!S.one || !net.id || !here(id) || inAny(id) || net.muted(id) ? '' : mine() ? 'Invite to party' : last ? `Invite to ${G.parties.get(last[0])?.title || 'a game'}` : '');
  const start = () => { const p = mine(); if (p?.host === net.id) op({ op: 'start' }); };

  let drawn = '', menu = '';   // menu: the member whose buttons (mute, remove) are shown
  function render() {
    const p = mine(), n = S.list.length;
    open.textContent = p ? `Party ${p.members.length}` : n ? `Party (${n})` : 'Party';
    open.title = ctx.isTouch ? '' : 'Party (P)';
    open.hidden = !net.id;
    if (!net.id) { setOpen(false); invite(null); }
    if (box.hidden) { drawn = ''; return; }
    const key = JSON.stringify([S.list, net.online, S.playing, menu, p && [resting(p), p.members.map((m) => [net.nameOf(m.id), net.muted(m.id)]), others()]]);
    if (key === drawn) return;
    drawn = key;
    const focus = box.contains(D.activeElement) ? D.activeElement.dataset.k || '' : null, scroll = box.scrollTop;   // keep the keyboard's place
    box.textContent = '';
    if (p) inParty(p); else noParty();
    box.scrollTop = scroll;
    if (focus != null) (box.querySelector(`[data-k="${focus}"]:enabled`) || box).focus({ preventScroll: true });
  }
  function gamePicker(value) {
    const s = el('select'); s.setAttribute('aria-label', 'Game'); s.dataset.k = 'game';
    s.onkeydown = (e) => { if (e.key.length === 1 && e.key !== ' ') e.preventDefault(); else if (/^Arrow/.test(e.key)) e.stopPropagation(); };   // W walks, it does not pick Wreck Parade
    for (const d of G.parties.values()) for (const o of d.options || [null]) s.append(new Option(d.title + (o ? ` · ${o.label}` : ''), `${d.id}:${o ? o.value : 0}`));
    s.value = value || s.options[0]?.value;
    return s;
  }
  // Who could be asked: everyone online but those muted and this party's members, by name. [id, name, in another party, just invited]
  const others = () => (S.one ? net.ids.filter((id) => !net.muted(id) && !mine()?.members.some((m) => m.id === id)).map((id) => [id, here(id) && names.get(id), inAny(id), recent(id)]).sort((a, b) => a[1].localeCompare(b[1])) : []);
  function noParty() {
    box.append(el('h3', '', 'Play together'));
    for (const p of S.list) {
      const row = el('div', 'row'), who = el('span', '', title(p)), d = def(p), live = p.state === 'play' && p.live;
      who.append(el('small', '', `${net.nameOf(p.host)}${p.members.length > 1 ? ` +${p.members.length - 1}` : ''} · ${p.state === 'lobby' ? 'waiting to start' : live ? 'round on, join in' : 'playing, next round'}`));
      row.append(who);
      if (d?.teams) d.teams.forEach((t, i) => row.append(btn(t, () => join(p.id, i), 'rb-btn', `${i}:${p.id}`))); else row.append(btn('Join', () => join(p.id), 'rb-btn', `join:${p.id}`));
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
    // the buttons first: the list of members may be long
    if (host) acts.append(lobby ? btn(p.round ? 'Play again' : 'Start', start, 'rb-btn go', 'start') : btn('End the round', () => op({ op: 'end' })));
    else if (lobby) box.append(el('p', '', `Waiting for ${net.nameOf(p.host)} to start.`));
    if (p.live && !lobby && !p.ending && me(p).done && !S.playing) acts.append(btn('Join again', () => join(p.id, me(p).team), 'rb-btn go'));
    const rest = net.online - p.members.length;
    if (rest > 0) {
      const b = btn(resting(p) ? 'Invited' : rest > 1 ? `Invite all ${rest}` : 'Invite all', () => op({ op: 'invite' }), 'rb-btn', 'invite');
      b.disabled = resting(p);
      acts.append(b);
    }
    acts.append(btn('Leave', leave));
    box.append(acts);
    const free = others();
    const order = p.round ? [...ranked(p), ...p.members.filter((m) => !ranked(p).includes(m))] : p.members;
    for (const m of order) {
      const row = el('div', 'row'), self = m.id === net.id, name = net.nameOf(m.id), who = el('span', '', self ? 'You' : name);
      const note = [m.id === p.host && 'host', d?.teams?.[m.team], m.off && 'reconnecting', m.wait && 'plays next round'].filter(Boolean).join(' · ');
      if (note) who.append(el('small', '', note));
      row.append(who);
      if (m.done) row.append(el('i', '', m.value == null ? 'out' : show(p, m.value)));
      if (self && d?.teams && lobby) row.append(btn(`Join ${d.teams[1 - m.team]}`, () => op({ op: 'team', team: 1 - m.team }), 'rb-btn', 'team'));
      box.append(row);
      if (self) continue;
      const more = btn('⋯', () => { menu = menu === m.id ? '' : m.id; render(); }, 'rb-btn', `more:${m.id}`);
      more.setAttribute('aria-label', host ? `Mute or remove ${name}` : `Mute ${name}`); more.setAttribute('aria-expanded', String(menu === m.id));
      row.append(more);
      if (menu !== m.id) continue;
      const own = el('div', 'acts');
      own.append(btn(net.muted(m.id) ? 'Unmute' : 'Mute', () => { net.mute(m.id); render(); }, 'rb-btn', `mute:${m.id}`));
      if (host) own.append(btn('Remove from the party', () => op({ op: 'kick', id: m.id }), 'rb-btn', `kick:${m.id}`));
      box.append(own);
    }
    if (free.length) box.append(el('h3', '', 'Invite'));
    for (const [id, name, busy, done] of free) {
      const row = el('div', 'row'), who = el('span', '', name);
      if (busy) who.append(el('small', '', 'in a party'));
      row.append(who);
      if (!busy) {
        const b = btn(done ? 'Invited' : 'Invite', () => inviteTo(id), 'rb-btn', `inv:${id}`);
        b.setAttribute('aria-disabled', done); b.setAttribute('aria-label', `${done ? 'Invited' : 'Invite'} ${name}`);   // focusable: the keyboard keeps its place
        row.append(b);
      }
      box.append(row);
    }
  }
  function leave() {
    const playing = S.playing;
    S.playing = false;
    op({ op: 'leave' });
    if (playing) try { ctx.activity?.stop(); } catch (e) { ctx.report('party', e); }
  }

  // games.js asks before a solo start while others are online: true: play alone; false: a party took over. 'open': a live game
  // and nobody else online, so start it with host() and whoever comes later can join.
  // team: the side whose door they stand at, if the game has sides.
  async function ask(id, team) {
    const d = G.parties.get(id), p = mine();
    if (!d || !net.up) return true;
    if (p && (p.host !== net.id || p.state !== 'lobby')) return true;   // waiting in a lobby: play alone meanwhile
    if (net.online < 2) return d.live ? 'open' : true;
    const choices = [{ label: 'Play solo', value: 'solo' }];
    if (p?.members.length > 1) choices.push({ label: `Start for the party (${p.members.length})`, value: 'mine' });
    else {
      for (const q of S.list) if (q.game === id && q !== p) choices.push({ label: `Join ${net.nameOf(q.host)}'s party (${q.members.length})`, value: q.id });
      choices.push({ label: 'Start a party', value: 'new' });
    }
    const v = await ui.choose(d.title, choices);
    if (v == null || v === 'solo') return !!v;
    if (!ready()) return false;   // the connection went while the question was open
    if (v === 'mine') { op({ op: 'game', game: id, opts: p.game === id ? p.opts : d.options?.[0].value || 0, ...kind(d) }); start(); }
    else if (v === 'new') { create(id, d.options?.[0].value || 0, team); setOpen(true); }
    else join(v, team);
    return false;
  }

  ctx.party = {
    get mine() { return mine(); }, get list() { return S.list; }, get playing() { return S.playing; }, get starting() { return S.starting; },
    get isHost() { return !S.playing || mine()?.host === net.id; },
    get seed() { return S.seed; }, get slot() { return Math.max(0, mine()?.members.findIndex((m) => m.id === net.id) ?? 0); },
    others: () => (S.playing ? mine()?.members || [] : []).filter((m) => m.id !== net.id && !m.done && !m.wait && !m.off).map((m) => ({ id: m.id, name: net.nameOf(m.id), team: m.team, pos: net.posOf(m.id) })),
    create, join, leave, start, ask, inviteTo, canInvite, host(id, opts, team) { create(id, opts, team); op({ op: 'start' }); }, finish, setOpen,
    send(type, numbers, to = 'all') { if (S.playing) net.send('pm', [to, type, numbers]); },
    on(type, fn) { handlers.set(type, [...(handlers.get(type) || []), fn]); },
    progress(v) { if (S.playing && Number.isFinite(v)) S.progress = v; },
  };

  ctx.on('state', ({ to }) => { if (to !== 'play') setOpen(false); if (to === 'title') S.list = []; });   // the title screen: multiplayer.js has hung up
  ctx.on('mp:leave', () => { S.list = []; });   // off to another lobby, or to single player: the party stays behind
  ctx.on('mp:chat', () => setOpen(false));
  let t = 0;
  return {
    update(dt) {
      if (S.playing && !S.starting) {   // the game stopped without a result: quit, or its place in the world is gone
        S.idle = ctx.activity && ctx.activity !== ctx.interiors?.visit ? 0 : S.idle + dt;   // only standing in a room (interiors.js) is no game
        if (S.idle > 1) finish(null);
      }
      if ((t += dt) < 0.5) return;
      t = 0;
      if (net.id !== from) dropped();
      // The server still waits for a result: this player's start or result fell into a lost connection.
      const p = mine(), m = me(p);
      S.lost = p?.state === 'play' && !m.done && !m.wait && !S.playing ? S.lost + 0.5 : 0;
      if (S.lost > 3) { S.lost = 0; op({ op: 'finish', round: p.round, value: S.id === p.id && S.round === p.round ? S.value : null }); }
      if (S.playing && S.progress !== S.sent) { S.sent = S.progress; ctx.party.send('prog', [S.progress]); }
      open.classList.toggle('new', unseen && box.hidden);
      render(); standings();
    },
  };
}
