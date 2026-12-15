import * as THREE from 'three';
import { createDecoder, LOOK_KEYS } from '../../server/wire.js';
import { createTags } from './name-tags.js';
import { lateAt, PoseBuffer } from './pose-buffer.js';
import { ALONE, NEAR } from '../core/reap.js';
import { checkWorld, createSession } from './session.js';

const VERSION = 3;
const INTERVAL = 1 / 15;
const DELAY = 170;   // ms others are shown late when a server sends every pose: one pose interval, its 20 Hz and some jitter
const FRESH = 10000;   // ms an answer about the shared world is good enough to join by
const BEACON = 120000;   // ms between two signs of life of a single player (a bare POST /solo: only counted, server/stats.js)
// Passengers: free seats per vehicle mode (server/room.js has the same). at: [right, up, back] m, where they show on the car;
// cars without it have dark glass, so only the name is drawn.
const SEATS = { wreck: 3, 'veh:solar': 3, 'veh:ecocar': 4, 'veh:wreckracing': 1, 'veh:gtpd': 4 };
const SEAT_AT = { wreck: [[0.74, 0.37, 0.1], [-0.74, 0.37, 0.1], [0, 0.42, 1.2]] };   // both running boards, then the rumble seat
const RIDE = /^ride:([\w-]+):([1-4])$/;
// The SDK loads on the first connect (not at boot, and never under ?snap / offline builds).
let sdk = null;

export async function init(ctx) {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  // ?snap renders offline (deterministic snapshots) unless a server is named explicitly.
  const endpoint = (local && ctx.params.get('multiplayerServer')) || (!ctx.params.has('snap') &&
    (document.querySelector('meta[name="multiplayer-server"]')?.content || (local ? 'http://localhost:2567' : ''))) || '';
  const peers = new Map();
  const looks = new Map();
  let room = null;
  let parties = false;   // this server has sent 'parties'. An older one does not know 'party', 'pm' and 'report' and cuts off who sends them
  let generation = 0;
  let elapsed = INTERVAL;
  let sequence = 0;
  let lastSent = null;
  let teleport = false;
  let heartbeat = 0;
  let unread = 0;
  let lookDirty = true;   // the look to send: the saved one under a round's outfit (A.worn, player.js)
  let lastLookSent = 0;
  let carT = 0;
  const names = new Map();
  let myName = '';
  try { myName = localStorage.getItem('rb-name') || ''; } catch {}
  if (!myName) {
    myName = 'Jacket ' + String(1000 + Math.floor(Math.random() * 9000));
    try { localStorage.setItem('rb-name', myName); } catch {}
  }
  // The server drops a name that comes within 1 s of the last one, so the latest is sent 1.5 s after it.
  let nameAt = -1e9, nameT = 0;
  function sendName() {
    clearTimeout(nameT);
    const wait = nameAt + 1500 - performance.now();
    if (wait > 0) nameT = setTimeout(sendName, wait);
    else if (room) { nameAt = performance.now(); room.send('name', myName); }
  }
  // A random id for this browser: it only lets the server keep a chat mute across page loads.
  let browser = '';
  try { browser = localStorage.getItem('rb-browser') || ''; } catch {}
  if (!browser) {
    browser = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join('-');
    try { localStorage.setItem('rb-browser', browser); } catch {}
  }
  const handlers = new Map();   // message type -> function, from ctx.multiplayer.net.on
  const muted = new Set();   // player ids hidden on this page
  const anon = (id) => 'Player ' + id.slice(-4);
  const nameOf = (id) => names.get(id) || anon(id);

  // Shared time of day: while connected the server's clock sets the hour (not with ?hour= or ?snap, which pin it).
  const pinned = ctx.params.has('snap') || ctx.params.has('hour');
  let serverTime = null;   // { hour, rate, t (performance.now() when received) }
  const timeStyle = document.createElement('style');   // the hour and speed settings follow the server while online
  timeStyle.textContent = `
    .rb-mp-time [data-set="hour"], .rb-mp-time [data-set="speed"] { opacity: .4; pointer-events: none; }
    /* Chat sits under the readout (on touch phones also under the hotbar there). */
    .rb-mp { --mp-top: 208px; position: fixed; left: calc(var(--rb-pad, 14px) + var(--sal, 0px)); top: calc(var(--mp-top) + var(--sat, 0px)); z-index: 20; width: min(300px, 80vw / var(--ui)); color: #fff; font: 12px/1.4 var(--rb-font); pointer-events: none; }
    .rb-mp-bar { display: inline-flex; align-items: center; height: 36px; background: var(--rb-plate); border: 1px solid rgba(179,163,105,.45); color: var(--rb-t2); }
    .rb-mp .rb-mp-bar [hidden] { display: none; }
    .rb-mp [data-mode] { color: var(--rb-t2); font-weight: 400; }
    .rb-mp [data-toggle]:not([hidden]) + [data-mode] { padding-left: 0; }
    /* "Global lobby has room": a small piece of the bar, in place of the words "Personal lobby" */
    .rb-mp-room { display: inline-flex; height: 100%; }
    .rb-mp .rb-mp-room .rb-btn { font-weight: 400; color: #fff; }
    .rb-mp-room .rb-mp-dot { background: var(--rb-buzz); }
    .rb-mp-room b { margin-left: 10px; color: var(--rb-buzz); font-weight: 600; }
    .rb-mp .rb-mp-room .rb-btn + .rb-btn { min-width: 32px; padding: 0 10px; border-left: 1px solid rgba(179,163,105,.45) !important; color: var(--rb-t2); }
    .rb-touchui .rb-mp .rb-mp-room .rb-btn + .rb-btn { min-width: 44px; font-size: 18px; }
    .rb-mp .rb-mp-bar .rb-btn { min-height: 100%; padding: 0 12px; border: 0 !important; letter-spacing: .08em; text-transform: none; }
    .rb-mp .rb-btn, .rb-mp [data-chat] { pointer-events: auto; }
    .rb-mp-dot { flex: none; width: 9px; height: 10.4px; margin-right: 7px; clip-path: var(--rb-hexclip); background: #54585A; }
    .rb-mp-bar > * { white-space: nowrap; }
    .rb-mp.on:not(:has([data-online]:empty)) [data-status] { position: absolute; clip-path: inset(50%); }   /* the count says it */
    .rb-mp:not(.on) [data-online] { display: none; }
    .rb-mp.on .rb-mp-dot { background: var(--rb-buzz); }
    .rb-mp [data-chat] { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; padding: 12px; background: #01203d; max-height: calc(100dvh / var(--ui) - var(--mp-top) - 58px - var(--sat, 0px) - var(--sab, 0px)); box-sizing: border-box; }
    .rb-mp [data-chat][hidden] { display: none; }
    .rb-mp [data-messages] { flex: 0 1 132px; min-height: 40px; height: 132px; overflow: auto; overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }
    .rb-mp-note { color: var(--rb-t2); }
    .rb-mp [data-messages] button { display: inline; margin: 0; padding: 0; border: 0; background: none; font: inherit; color: var(--rb-buzz); text-align: left; cursor: pointer; }
    .rb-mp [data-messages] button:hover, .rb-mp [data-messages] button:focus-visible { text-decoration: underline; }
    .rb-mp [data-messages] button:focus-visible { outline: 2px solid var(--rb-buzz); outline-offset: -1px; }
    .rb-mp-act { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0; }
    .rb-mp [data-messages] .rb-mp-act button { min-height: 32px; padding: 0 12px; overflow-wrap: normal; border: 1px solid var(--rb-gold); color: #fff; }
    .rb-touchui .rb-mp [data-messages] button { padding: 6px 0; }
    .rb-touchui .rb-mp [data-messages] .rb-mp-act button { min-height: 44px; padding: 0 14px; }
    .rb-mp form { display: flex; gap: 8px; margin: 0; }
    .rb-mp form input { flex: 1; min-width: 0; height: 44px; padding: 0 10px; box-sizing: border-box; font: inherit; color: #fff; background: #001a33; border: 1px solid var(--rb-gold); border-radius: 0; }
    .rb-mp form input::placeholder { color: var(--rb-t2); opacity: 1; }
    .rb-mp form input:focus-visible { outline: 2px solid var(--rb-buzz); outline-offset: 1px; }
    .rb-mp form .rb-btn { min-height: 44px; }
    .rb-mp form :disabled { opacity: .7; cursor: default; }
    .rb-mp :is([data-close], [data-peek]) { display: none; }
    /* Touch: one slim row at the bottom edge. Open, the row becomes the head of a sheet that comes up from below (--kb: the
       height of the on-screen keyboard, --vvh: what is left above it), with the chat or the party under it. */
    .rb-touchui .rb-mp { left: var(--te); top: auto; bottom: var(--tb); width: auto; max-width: 178px; }
    .rb-touchui .rb-mp-bar { display: flex; height: 40px; background: rgba(0,26,50,.6); border-color: rgba(179,163,105,.3); }
    .rb-touchui .rb-mp .rb-mp-bar .rb-btn { position: relative; min-width: 44px; padding: 0 7px; font-size: 11px; letter-spacing: 0; }
    .rb-touchui .rb-mp .rb-mp-bar .rb-btn::after { content: ''; position: absolute; inset: -3px 0; background: none; clip-path: none; }   /* 44 px to a finger */
    .rb-touchui .rb-mp .rb-mp-bar [data-party].new::before { content: ''; position: absolute; right: 2px; top: 5px; width: 7px; height: 7px; background: var(--rb-buzz); clip-path: var(--rb-hexclip); }
    .rb-touchui .rb-mp [data-toggle]:not([hidden]) + [data-mode] { flex: 0 1 auto; padding-left: 0; }
    .rb-touchui .rb-mp-bar .unread + [data-mode] [data-online] { display: none; }   /* the row is short: the dot stays */
    .rb-touchui .rb-mp [data-mode] span { overflow: hidden; text-overflow: ellipsis; }
    .rb-touchui .rb-mp-dot { margin-right: 5px; }
    .rb-touchui .rb-mp [data-peek]:not(:empty) { display: block; position: absolute; left: 0; bottom: calc(100% + 10px); width: max-content; max-width: min(300px, 100vw - 2 * var(--te)); padding: 3px 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-shadow: 0 1px 2px #001; background: rgba(0,26,50,.45); animation: rb-peek 6s both; }
    @keyframes rb-peek { 80% { opacity: 1; } 100% { opacity: 0; visibility: hidden; } }
    .rb-touchui .rb-mp .rb-invite { position: fixed; left: 50%; top: calc(var(--tt) + 62px); margin: 0; width: min(300px, 100vw - 2 * var(--te)); transform: translateX(-50%); }
    .rb-mp-open .rb-root.rb-touchui .rb-mp { left: 0; right: auto; bottom: var(--kb, 0px); display: flex; flex-direction: column; width: max(50vw, 340px); max-width: 520px; max-height: min(62dvh, (var(--vvh, 100dvh) - var(--sat)) * .8);
      padding: 0 16px max(10px, var(--sab) - var(--kb, 0px)) var(--te); box-sizing: border-box; pointer-events: auto; background: #01203d; border-top: 1px solid var(--rb-gold); animation: rb-up .18s ease-out; }
    .rb-mp-open .rb-touchui.rb-rm .rb-mp { animation: none; }
    @keyframes rb-up { from { transform: translateY(100%); } }
    .rb-mp-open .rb-touchui .rb-mp-bar { flex: none; height: 48px; background: none; border: 0; touch-action: none; }
    .rb-mp-open .rb-touchui .rb-mp .rb-mp-bar .rb-btn { font-size: 13px; }
    .rb-mp-open .rb-touchui .rb-mp .rb-mp-bar [aria-expanded="true"] { color: var(--rb-buzz); font-weight: 700; }
    .rb-mp-open .rb-touchui .rb-mp [data-close] { display: block; position: static; order: 9; flex: none; margin-left: auto; width: 44px; height: 44px; text-align: center; pointer-events: auto; }
    .rb-mp-open .rb-touchui .rb-mp :is([data-chat], .rb-party):not([hidden]) { flex: 0 1 auto; min-height: 0; max-height: none; margin: 0; padding: 0; background: none; border: 0; }
    .rb-mp-open .rb-touchui .rb-mp :is([data-chat], .rb-party)::before { display: none; }
    .rb-mp-open .rb-touchui .rb-mp [data-messages] { flex: 1 1 200px; height: 200px; touch-action: pan-y; overscroll-behavior: contain; }
    /* a low phone with its keyboard open: no head, the x stands beside Send */
    .rb-low.rb-mp-open .rb-root.rb-touchui .rb-mp { flex-direction: row-reverse; max-height: calc(var(--vvh) - var(--sat)); padding-top: 6px; }
    .rb-low.rb-mp-open .rb-touchui .rb-mp-bar { align-self: flex-end; margin-left: 4px; }
    .rb-low.rb-mp-open .rb-touchui .rb-mp .rb-mp-bar .rb-btn { display: none; }
    .rb-low.rb-mp-open .rb-touchui .rb-mp :is([data-chat], .rb-party):not([hidden]) { flex: 1 1 0; min-width: 0; }
    @media (orientation: landscape) { .rb-mp-open .rb-root.rb-touchui .rb-mp:has(.rb-party:not([hidden])) { max-height: calc(min(var(--vvh, 100dvh), 100dvh) - var(--sat) - 8px); } }
    @media (max-width: 760px) and (orientation: portrait) {
      .rb-touchui .rb-mp { max-width: calc(100vw - 2 * var(--te) - 110px); }
      .rb-touchui .rb-mp .rb-mp-bar .rb-btn { padding: 0 10px; font-size: 12px; }
      .rb-touchui .rb-mp [data-peek]:not(:empty) { bottom: calc(100% + 58px); max-width: calc(100vw - 2 * var(--te) - 90px * var(--k)); }
      .rb-touchui .rb-mp .rb-invite { top: calc(var(--tt) + 160px); }
      .rb-mp-open .rb-root.rb-touchui .rb-mp { width: 100vw; max-width: none; }
    }
    .rb-touchui .rb-mp form input { font-size: 16px; }   /* iOS zooms the page on smaller ones */
    .rb-mp [data-mode]:hover, .rb-mp [data-mode]:focus-visible { color: #fff; }
    /* touch: the notice floats over the row, where a new message shows as well */
    .rb-touchui .rb-mp-room:not([hidden]) { position: absolute; left: 0; bottom: calc(100% + 10px); height: 44px; background: var(--rb-plate); border: 1px solid rgba(179,163,105,.45); }
    .rb-touchui .rb-mp:has(.rb-mp-room:not([hidden])) [data-peek] { visibility: hidden; }
    @media (max-width: 760px) and (orientation: portrait) { .rb-touchui .rb-mp-room:not([hidden]) { bottom: calc(100% + 58px); } }
    `;
  document.head.appendChild(timeStyle);
  const setServerTime = (time) => {
    serverTime = time;
    document.documentElement.classList.toggle('rb-mp-time', !!time);
  };

  // Other players' forms, built by the owning module: shared geometry, own uniforms, so each one moves by itself. A form
  // nobody uses waits in `spare` for the next player in that mode. userData, all optional:
  //   seat [pelvis height, z] keeps the rider visible on it (none hides the walker); tagY name tag height;
  //   base [half wheelbase, half track] m: tilts with the ground under it; size [half width, half length] m: contact shadow;
  //   animate(dt, motion, rider): wheels, wings, flames, from `motion` (below)
  const spare = new Map();
  const releaseForm = (mode, o) => { o.removeFromParent(); if (!spare.has(mode)) spare.set(mode, []); spare.get(mode).push(o); };
  function makeForm(mode) {
    const old = spare.get(mode)?.pop();
    if (old) return old;
    let o = null;
    try {
      if (mode === 'buzz') o = ctx.buzz?.makeVisual?.();
      else if (mode === 'wreck') o = ctx.wreck?.makeVisual?.();
      else if (mode === 'trike') o = ctx.traditions?.makeTrike?.();
      else if (mode === 'rocket-bike' && ctx.characters.makeBikeMesh) { o = ctx.characters.makeBikeMesh(); }
      else if (mode.startsWith('veh:yjsp_')) o = ctx.rockets?.makeVisual?.(mode.slice(9));   // YJSP rockets (see pose below)
      else if (mode.startsWith('veh:gtfc_')) o = ctx.planes ? ctx.planes.makeVisual(mode.slice(9)) : (import('../planes/plane.js').then((m) => m.load(ctx)).catch((e) => ctx.report('planes', e)), null);   // flying club: a later chunk, there next pose
      else if (mode.startsWith('veh:pb_')) o = ctx.paint?.makeVisual?.(mode.slice(7)) || null;   // Last Jacket Standing (paint.js): null while falling
      else if (mode.startsWith('veh:')) o = ctx.teamVehicles?.makeVisual?.(mode.slice(4));
      if (o) {
        o.traverse((m) => m.layers.set(0));   // a clone keeps the shadow layer but is no registered caster: drawn there with its own material, a feedback loop
        const top = new THREE.Box3().setFromObject(o).max.y;
        o.userData.tagY ??= Math.max(top, o.userData.seat ? o.userData.seat[0] + 0.85 : 0) + 0.4;
      }
    } catch (error) { ctx.report('multiplayer form ' + mode, error); o = null; }
    return o;
  }
  ctx.vehicles = { make: makeForm };

  const tags = createTags(ctx);

  const panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Campus chat');
  panel.hidden = true;
  panel.className = 'rb-mp';
  panel.innerHTML = `<div class="rb-mp-bar"><button class="rb-btn" type="button" data-toggle aria-expanded="false">Chat</button><button class="rb-btn" type="button" data-mode title="Global lobby or personal lobby"><i class="rb-mp-dot"></i><span data-status></span><span data-online></span></button><span class="rb-mp-room" role="status" hidden></span><button class="rb-x" type="button" data-close aria-label="Close">✕</button></div>
    <div data-peek aria-hidden="true"></div>
    <div class="rb-panel" data-chat hidden><div data-messages role="log" aria-live="polite"></div>
    <form><input maxlength="240" aria-label="Message" autocomplete="off" enterkeyhint="send"><button class="rb-btn" type="submit">Send</button></form></div>`;
  (document.querySelector('.rb-root') || document.body).appendChild(panel);
  const status = panel.querySelector('[data-status]');
  const chat = panel.querySelector('[data-chat]');
  const messages = panel.querySelector('[data-messages]');
  const input = panel.querySelector('form input');
  const online = panel.querySelector('[data-online]');
  const send = panel.querySelector('form button');
  const toggle = panel.querySelector('[data-toggle]');
  toggle.title = 'Chat (C)';
  const modeButton = panel.querySelector('[data-mode]'), notice = panel.querySelector('.rb-mp-room');
  const LINE = { title: '', solo: 'Personal lobby', joining: 'Connecting…', online: 'Online', lost: 'Reconnecting…', alone: 'Personal lobby', old: 'Game updated · Refresh' };
  const session = createSession();
  function show() {   // after every change of state
    const { state } = session, text = LINE[state];
    if (status.textContent !== text) status.textContent = text;
    panel.classList.toggle('on', state === 'online');
    toggle.hidden = state === 'solo' || state === 'alone' || state === 'old';
    if (toggle.hidden) setChat(false);
    input.disabled = send.disabled = !room;
    input.placeholder = room ? ctx.isTouch ? 'Message' : 'Message (Enter to send)' : 'Not connected.';
    showNotice();
    ctx.emit('mp:mode');
  }
  // Settings shows the name field (ui.js); only where there is a server to play on.
  if (endpoint) ctx.multiplayer = {
    // Where the others are now, for the maps and games: [{ id, x, y, z, yaw, mode, name, bx, bz }]. Muted players are left out.
    // Aboard a train x, z are its place on the line; bx, bz the body as sent (in the frame of the platform its car stands at).
    get passengers() { return room ? riders(room.sessionId).size : 0; },   // in this player's car
    get players() {
      const list = [];
      for (const [id, peer] of peers) {
        const p = peer.sample.mode ? peer.sample : peer.poses.samples.at(-1);
        if (!p || muted.has(id) || peer.ride) continue;   // a passenger counts with the driver
        const n = riders(id).size, at = (/^veh:(marta_|pb_m)/.test(p.mode) && ctx.marta?.onMap(p, {})) || p;   // a train's place on its line
        list.push({ id, x: at.x, y: p.y, z: at.z, bx: p.x, bz: p.z, yaw: p.yaw, mode: p.mode, name: nameOf(id) + (n ? ` +${n}` : '') });
      }
      return list;
    },
    // The players the maps show: ctx.seen(id, mode) may hide some (paint.js: 0 not there, 1 a body without name or arrow, 2 all)
    get shown() { const s = ctx.seen, l = this.players; return s ? l.filter((p) => s(p.id, p.mode) > 1) : l; },
    // For src/modules/party.js: the connection itself, null and silent on a server without parties. on() handlers outlive a
    // reconnect; online counts this player too.
    net: {
      get id() { return (parties && room?.sessionId) || null; },
      get up() { return parties && !!room?.connection.isOpen; },   // false while it reconnects
      get online() { return peers.size + 1; },
      get ids() { return [...peers.keys()]; },   // the others online
      send(type, message) { if (parties) room?.send(type, message); },
      on(type, fn) { handlers.set(type, fn); },
      nameOf: (id) => (id === room?.sessionId ? myName : muted.has(id) ? anon(id) : nameOf(id)),
      posOf: (id) => peers.get(id)?.poses.samples.at(-1) || null,
      body: (id) => peers.get(id)?.character,   // the student (paint_stage.js puts a marker in its hands)
      muted: (id) => muted.has(id),
      mute: (id) => (muted.has(id) ? unmute(id) : mute(id, false)),   // and back
      panel, setChat: (open) => setChat(open),
      get relock() { return relock; }, set relock(v) { relock = v; },
    },
    // For the title and the pause menu (ui.js), which listen to 'mp:mode'.
    mode: {
      get state() { return session.state; },
      get online() { return room ? onlineNow : asks() && world ? world.n : 0; },   // 0: nobody, or not known
      get full() { return !room && asks() && !!world && !world.open; },
      get solo() { return ctx.save.get('solo', false); },   // what was played last
      choose, ask,
    },
    get name() { return myName; },
    setName(text) {
      const n = text.replace(/\s+/g, ' ').trim().slice(0, 20);
      if (n) {
        myName = n;
        try { localStorage.setItem('rb-name', n); } catch {}
        sendName();
      }
      return myName;
    },
  };
  const toEnd = () => { messages.scrollTop = messages.scrollHeight; }, atEnd = () => messages.scrollHeight - messages.scrollTop - messages.clientHeight < 8;
  let stay = true;   // at the newest line: it stays in view when the keyboard or a turn of the phone makes the list lower
  messages.addEventListener('scroll', () => { stay = atEnd(); });
  new ResizeObserver(() => { if (stay) toEnd(); }).observe(messages);
  function addLine(line) {
    const follow = atEnd() && !messages.querySelector('.rb-mp-act');   // not while reading back or muting someone
    messages.appendChild(line);
    while (messages.childElementCount > 50) messages.firstElementChild.remove();
    if (follow) toEnd();
    return line;
  }
  function note(text) {
    const line = document.createElement('div');
    line.className = 'rb-mp-note';
    line.textContent = text;
    return addLine(line);
  }
  const button = (text, onclick) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick });
  const peerTag = (id, on) => { const p = peers.get(id); if (p) p.tag.visible = on; };
  const tell = (id, on) => { if (parties) room?.send('party', { op: 'mute', id, on }); };   // the server sends no invitations from them
  function unmute(id) {
    muted.delete(id);
    tell(id, false);
    peerTag(id, true);
    for (const l of messages.querySelectorAll('[data-from]')) if (l.dataset.from === id) l.hidden = false;
    for (const l of messages.querySelectorAll('[data-muted]')) if (l.dataset.muted === id) l.remove();
  }
  // Mute works on this page only: it hides the player's messages, name tag and name. Report also tells the server.
  function mute(id, report) {
    report &&= parties;
    const name = nameOf(id);
    muted.add(id);
    tell(id, true);
    peerTag(id, false);
    for (const line of messages.querySelectorAll('[data-from]')) if (line.dataset.from === id) line.hidden = true;
    if (report) room?.send('report', { id });
    const line = note((report ? 'Reported and muted ' : 'Muted ') + name + '. ');
    line.dataset.muted = id;
    const undo = button('Unmute', () => { unmute(id); input.focus(); });
    line.appendChild(undo);
    undo.focus();
    toEnd();
  }
  function chatLine(id, text) {
    const line = document.createElement('div');
    line.dataset.from = id;
    const who = button(nameOf(id), () => {
      const open = line.querySelector('.rb-mp-act');
      who.setAttribute('aria-expanded', String(!open));
      if (open) { open.remove(); return; }
      const act = document.createElement('div');
      act.className = 'rb-mp-act';
      act.append(button('Mute', () => mute(id, false)), button('Report', () => mute(id, true)));
      const invite = ctx.party?.canInvite(id);
      if (invite) act.append(button(invite, () => { ctx.party.inviteTo(id); act.remove(); who.setAttribute('aria-expanded', 'false'); who.focus(); }));
      line.appendChild(act);
      act.scrollIntoView({ block: 'nearest' });
    });
    who.title = 'Mute or report';
    who.setAttribute('aria-expanded', 'false');
    line.append(who, ': ' + text);
    return addLine(line);
  }
  note('Say hi to everyone on campus. Be kind, and keep phone numbers and addresses private. ' + (ctx.isTouch ? 'Tap' : 'Click') + ' a name to mute or report.');
  let onlineNow = 0;
  const setOnline = (n) => { onlineNow = n; online.textContent = n > 0 ? n + ' online' : ''; ctx.emit('mp:mode'); };
  let relock = false;   // the mouse was captured when the chat or the party panel opened: capture it again after
  function setChat(open) {
    if (chat.hidden !== open) return;
    chat.hidden = !open;
    if (open) ctx.emit('mp:chat');   // the party panel closes
    toggle.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('rb-mp-open', open);
    if (open) {
      ctx.input.letGo();
      peek.textContent = '';
      unread = 0;
      toggle.textContent = 'Chat';
      toggle.classList.remove('unread');
      relock = ctx.input.state.locked;
      toEnd();
      (input.disabled ? toggle : input).focus();
      ctx.input.exitLock();
    } else {
      ctx.canvas.focus();
      if (relock && ctx.state === 'play') ctx.input.requestLock();
    }
  }
  toggle.onclick = () => setChat(chat.hidden);
  // The touch sheet: the x, a swipe down on its head or a tap on the world closes it, the chat as well as the party.
  const peek = panel.querySelector('[data-peek]'), bar = panel.querySelector('.rb-mp-bar');
  const shut = () => { setChat(false); ctx.emit('mp:chat'); };
  panel.querySelector('[data-close]').onclick = shut;
  let y0 = null;
  bar.addEventListener('pointerdown', (e) => { y0 = e.pointerType === 'touch' && document.documentElement.classList.contains('rb-mp-open') ? e.clientY : null; });
  addEventListener('pointermove', (e) => { if (y0 !== null && e.pointerType === 'touch' && e.clientY - y0 > 48) { y0 = null; shut(); } });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { y0 = null; });
  const vv = window.visualViewport;
  const keyboard = () => {
    const s = document.documentElement.style, kb = Math.round(innerHeight - vv.height - vv.offsetTop);
    s.setProperty('--kb', (vv.scale === 1 && kb > 40 ? kb : 0) + 'px');   // under 40: the browser's own bars
    s.setProperty('--vvh', Math.round(vv.height) + 'px');
    document.documentElement.classList.toggle('rb-low', vv.height < 240);
  };
  if (vv) { vv.addEventListener('resize', keyboard); vv.addEventListener('scroll', keyboard); keyboard(); }
  // Freeing the mouse for the chat or the party panel is not a pause (main.js listens after this module). A capture asked for
  // before the panel opened arrives after it: free the mouse again. A click on the world goes back to the game.
  document.addEventListener('pointerlockchange', (e) => {
    const open = document.documentElement.classList.contains('rb-mp-open'), locked = !!document.pointerLockElement;
    if (open && locked) { relock = true; ctx.input.exitLock(); }
    if (open || (!locked && panel.contains(document.activeElement))) e.stopImmediatePropagation();
  });
  ctx.canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') setChat(false); });
  // C or Enter (KEYMAP), in every mode and on your own too: the panel then says how to meet others. Enter on a button presses it.
  // Held a little too long, its repeats go to the field that has the focus by then: they are no text.
  let opener = '';
  addEventListener('keyup', (e) => { if (e.code === opener) opener = ''; }, true);
  addEventListener('keydown', (e) => { if (!e.repeat) opener = ''; else if (e.code === opener) e.preventDefault(); }, true);
  addEventListener('keydown', (e) => {
    if (ctx.input.KEYMAP[e.code] !== 'chat' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || ctx.state !== 'play') return;
    if ((/Enter$/.test(e.code) ? /^(INPUT|BUTTON|A)$/ : /^(INPUT|TEXTAREA|SELECT)$/).test(e.target.tagName)) return;
    e.preventDefault(); opener = e.code;   // the key is not typed into the field that gets the focus
    if (!endpoint || toggle.hidden) ctx.ui.toast(session.state === 'old' ? 'The game was updated. Refresh the page to play with others.' : 'You are in your personal lobby. Chat works in the global lobby.');
    else if (chat.hidden) setChat(true);
    else if (room) input.focus();
  });
  // Text and the keys that work the panel stay here; with the focus on its buttons, the game keeps the rest.
  panel.addEventListener('keydown', (event) => {
    if (event.target === input || /^(Enter|NumpadEnter|Space|Tab)$/.test(event.code) || (event.code === 'Escape' && !chat.hidden)) event.stopPropagation();
    if (event.code === 'Escape' && !chat.hidden) { setChat(false); event.preventDefault(); }
  });
  send.onmousedown = (e) => e.preventDefault();   // the focus stays in the text field, and with it the keyboard
  panel.querySelector('form').onsubmit = (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!room || !message) return;
    if (send.disabled) return;
    room.send('chat', message);
    input.value = '';
    send.disabled = true;
    setTimeout(() => { send.disabled = !room; }, 1000);
  };

  // A peer is a root group (position, yaw) holding the pooled character, the nametag and the form for its mode.
  function dropPeer(peer) {
    peer.root.removeFromParent();
    peer.tag.dispose();
    peer.character.dispose();
    if (peer.form) releaseForm(peer.mode, peer.form);
    peer.gone = true;   // what they left standing goes too
  }

  // ---------------------------------------------------------------- passengers: mode 'ride:<driver>:<seat>'
  const A = ctx.avatar, ride = { driver: '', seat: 0, mode: '', place: true, at: new THREE.Vector3(), yaw: 0, retry: 0, no: 0 }, car = { id: '', pos: new THREE.Vector3() };
  const riders = (driver) => {
    const s = new Set();
    for (const p of peers.values()) if (p.ride?.driver === driver) s.add(p.ride.seat);
    if (A.mode === 'ride' && ride.driver === driver) s.add(ride.seat);
    return s;
  };
  function findCar() {   // the nearest slow car with a free seat
    car.id = '';
    if (A.mode !== 'walk') return;
    let best = 4.2 * 4.2;
    for (const [id, p] of peers) {
      const d = p.root.position.distanceToSquared(A.pos);
      if (d < best && SEATS[p.mode] && !muted.has(id) && Math.abs(p.motion.v) < 5 && riders(id).size < SEATS[p.mode]) { best = d; car.id = id; }
    }
    if (car.id) car.pos.copy(peers.get(car.id).root.position);
  }
  function takeSeat(driver) {   // the first free one; false: none
    const p = peers.get(driver), taken = riders(driver);
    let seat = 1;
    while (taken.has(seat)) seat++;
    if (!(seat <= SEATS[p?.mode])) return false;
    Object.assign(ride, { driver, seat, mode: `ride:${driver}:${seat}`, place: true, yaw: p.motion.yaw });
    ride.at.copy(p.root.position);
    return true;
  }
  function getIn() { if (takeSeat(car.id)) { ride.no = 0; A.setMode('ride'); } }
  // The server refused the seat. Why is known when the others' newest poses are here: someone was faster (take the next one),
  // or the driver is out (followCar says so).
  function unseat(mode) {
    if (mode !== ride.mode || ride.retry) return;
    ride.retry = setTimeout(() => {
      ride.retry = 0;
      if (A.mode !== 'ride' || mode !== ride.mode) return;
      const free = ![...peers.values()].some((p) => p.mode === mode);
      if (free && ++ride.no < 4) return;   // no four times: a server that does not know this car's seats
      if (free || !takeSeat(ride.driver)) getOut('That seat is taken');
    }, 350);   // the newest poses are up to 220 ms old (LATE in wire.js)
  }
  function getOut(text) { if (A.mode === 'ride') { A.setMode('walk'); if (text) ctx.ui.toast(text, 2600); } }
  A.modes.set('ride', {
    label: 'Passenger',
    enter() {
      const p = peers.get(ride.driver);
      A.yaw = A.camYaw = p.motion.yaw; A.camPitch = -0.18;
      Object.assign(A.cam, { dist: 7.5, height: 2.05, fov: 60, shoulder: 0, follow: true });
      ctx.ui.toast(`Riding with ${nameOf(ride.driver)}`, 2600);
    },
    exit() {
      A.vel.set(0, 0, 0);
      if (!ride.place) return;
      const x0 = A.pos.x, y0 = A.pos.y, z0 = A.pos.z, rx = Math.cos(A.yaw), rz = Math.sin(A.yaw), side = ride.seat === 2 ? -1 : 1;
      for (const [r, b] of [[1.6 * side, 1.2 * (ride.seat >> 1)], [-1.6 * side, 0], [0, 3.2], [0, -3.2]]) {   // beside the car, level with it, not through a wall
        const x = x0 + rx * r - rz * b, z = z0 + rz * r + rx * b, g = ctx.collide.groundAt(x, z, y0 + 0.6);
        if (Math.abs(g - y0) > 0.6 || ctx.collide.segmentHit(x0, y0 + 0.5, z0, x, y0 + 0.5, z) < 1) continue;
        A.pos.set(x, g, z);
        break;
      }
      ctx.collide.resolve(A.pos, 0.36, 1.7);
    },
    update() {},   // followCar, after this frame's positions
  });
  function followCar() {
    if (A.mode !== 'ride') return;
    const p = peers.get(ride.driver);
    if (!p || !SEATS[p.mode] || ride.seat > SEATS[p.mode]) {
      A.pos.copy(ride.at); A.yaw = ride.yaw;   // beside the car, not beside the driver who walks off
      getOut(p ? `${nameOf(ride.driver)} got out` : 'The driver left');
      return;
    }
    const last = p.poses.samples[0];   // the last place where the driver was still in it
    if (SEATS[last.mode]) { ride.at.copy(last); ride.yaw = last.yaw; }
    if (p.root.position.distanceToSquared(A.pos) > 900) teleport = true;
    A.pos.copy(p.root.position); A.yaw = p.motion.yaw;
    A.vel.set(Math.sin(A.yaw) * p.motion.v, 0, -Math.cos(A.yaw) * p.motion.v);
    const at = SEAT_AT[p.mode]?.[ride.seat - 1];
    if (A.object && (A.object.visible = !!at)) {
      p.root.updateMatrixWorld();
      p.tilt.localToWorld(A.object.position.set(at[0], at[1], at[2]));
      A.object.rotation.y = -A.yaw;
    }
  }
  // Another player on a car: drawn on the car itself, not from their own late positions.
  function seatPeer(peer) {
    const mine = peer.ride.driver === room?.sessionId, d = mine ? null : peers.get(peer.ride.driver), mode = mine ? A.mode : d?.mode;
    if (!SEATS[mode]) { peer.character.object.visible = false; return; }
    const at = SEAT_AT[mode]?.[peer.ride.seat - 1], r = mine ? mode === 'wreck' && ctx.wreck.object.rotation : d.tilt.rotation;
    peer.root.position.copy(mine ? A.pos : d.root.position);
    peer.root.rotation.y = mine ? -A.yaw : d.root.rotation.y;
    peer.tilt.rotation.set(r ? r.x : 0, 0, r ? r.z : 0);
    peer.character.object.visible = !!at;
    if (at) peer.character.object.position.set(at[0], at[1], at[2]);
    peer.tag.y = mine ? 2.2 : d.tag.y;
    peer.tag.anchor = 0.5 - 1.15 * (peer.ride.seat - (mine ? 1 : 0));   // names stack over the driver's
  }
  ctx.interact.add({ id: 'mp:ride', pos: car.pos, r: 4.2, get label() { return `Ride with ${nameOf(car.id)}`; }, when: () => A.mode === 'walk' && !!car.id && (!ctx.activity || !!ctx.activity.allow?.includes('ride')), use: getIn });   // (the airport lets you ride)
  ctx.interact.add({ id: 'mp:leave', pos: A.pos, r: 4, out: true, get label() { return Math.abs(peers.get(ride.driver)?.motion.v || 0) < 1 ? 'Get out' : ''; }, when: () => A.mode === 'ride', use: () => getOut() });
  ctx.on('teleport', () => { if (A.mode === 'ride') { ride.place = false; A.setMode('walk'); } });

  // The car, trike or aircraft a player gets out of on the ground stands there for the others too: until they go away, take
  // something else, or leave. Then it shrinks away, as a rocket, the rocket bike, a bailed-out aircraft (the player under the
  // parachute is 'veh:gtfc_chute') and that parachute on landing do at once. Back in the same one: the same form drives on.
  const STANDS = /^(wreck|trike|veh:(?!marta_|stinger|yjsp_|pb_|gtfc_chute))/, standing = [];   // { peer, mode, form, at (its place), t (s), k (size) }
  function park(peer, next) {
    const { form, mode, root } = peer, stands = STANDS.test(mode) && !peer.motion.air;
    if (!(stands || (/^(walk|veh:gtfc_chute)$/.test(next) && /^(rocket-bike|veh:yjsp_|veh:gtfc_)/.test(mode))) || root.position.distanceToSquared(ctx.camera.position) > 200 * 200) { releaseForm(mode, form); return; }
    const at = new THREE.Group(), r = peer.tilt.rotation;
    at.name = 'left-behind';
    at.position.copy(root.position);
    at.rotation.set(r.x, root.rotation.y, r.z, 'YXZ');
    form.userData.animate?.(0, newMotion(0), peer.character);   // lamps off
    at.add(form);
    ctx.scene.add(at);
    standing.push({ peer, mode, form, at, t: stands ? 0 : Infinity, k: 1 });
    if (standing.length > 8) standing[standing.length - 9].t = Infinity;
  }
  function unpark(i) {
    const [s] = standing.splice(i, 1);
    s.at.removeFromParent();
    return s;
  }
  function standTick(dt) {
    for (let i = standing.length; i--;) {
      const s = standing[i], p = s.at.position;
      if ((s.t += dt) > ALONE || s.peer.gone || s.peer.mode !== 'walk' || s.peer.root.position.distanceToSquared(p) > NEAR * NEAR) { s.t = Infinity; s.k -= dt / 0.4; }
      if (s.k > 0) {
        s.form.scale.setScalar(s.k);
        const size = (s.at.visible = s.peer.root.visible) && s.form.userData.size;   // (ctx.seen: not there in a round of one's own)
        if (size) ctx.contact?.add(p.x, p.y, p.z, -s.at.rotation.y, size[0] * s.k, size[1] * s.k, s.at.rotation.x);
      } else { unpark(i); s.form.scale.setScalar(1); releaseForm(s.mode, s.form); }
    }
  }

  const BUS = 'veh:stinger';   // riding a Stinger or the streetcar: every player sees the same bus in the same place, so only the name is drawn
  function setForm(peer, mode) {
    if (peer.form) park(peer, mode);
    const back = standing.findIndex((s) => s.peer === peer && s.mode === mode && s.k === 1 && s.at.position.distanceToSquared(peer.root.position) < 64);
    peer.mode = mode;
    const seated = RIDE.exec(mode);
    peer.ride = seated && { driver: seated[1], seat: +seated[2] };
    peer.tag.anchor = 0.5;
    peer.form = mode === BUS || seated ? null : back >= 0 ? unpark(back).form : makeForm(mode);
    if (seated && seated[1] === room?.sessionId) ctx.ui.toast(`${nameOf(peer.root.userData.playerId)} got in`, 2600);
    if (peer.form) { peer.tilt.add(peer.form); const mask = peer.root.layers.mask; peer.form.traverse((m) => { m.layers.mask = mask; }); }   // the player's layer (interiors.js: a room's, the airport's)
    const seat = peer.form?.userData.seat;
    peer.character.object.visible = mode !== BUS && (!peer.form || !!seat);
    if (!seat) peer.character.object.position.set(0, 0, 0);
    peer.tilt.rotation.set(0, 0, 0);
    peer.tag.y = mode === BUS ? 3.4 : peer.form ? peer.form.userData.tagY : 2.15;
  }

  // What the pose stream does not carry, worked out from how the player moves: speed, climb and turn rate, whether it is off the
  // ground, and the slope under a vehicle. The ground is only sampled near the camera.
  const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  function move(peer, dt, dx, dy, dz, yaw) {
    const m = peer.motion, o = peer.root.position, step = Math.max(dt, 0.001), k = ease(12, dt), jump = Math.hypot(dx, dy, dz) > 15;
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), turn = Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw)) / step;
    m.yaw = yaw;
    if (jump) m.v = m.was = m.speed = m.vy = m.turn = 0;
    else {
      m.v += ((dx * fx + dz * fz) / step - m.v) * k;
      m.speed += (Math.hypot(dx, dz) / step - m.speed) * k;
      m.vy += (dy / step - m.vy) * k;
      m.turn += (turn - m.turn) * k;
    }
    m.was += (Math.abs(m.v) - m.was) * ease(1 / 0.3, dt);   // the speed some 0.3 s ago: from frame to frame it trembles
    m.brake += ((Math.abs(m.v) > 0.5 && m.was - Math.abs(m.v) > 0.3 * 2.5 ? 1 : 0) - m.brake) * ease(10, dt);   // over 2.5 m/s2
    m.night += ((ctx.U.uNight.value > 0.2 ? 1 : 0) - m.night) * ease(6, dt);
    if (!peer.root.visible || o.distanceToSquared(ctx.camera.position) > 200 * 200) { m.air = peer.mode === 'buzz'; return; }
    const at = ctx.collide.groundAt, g = at(o.x, o.z, o.y, 0.5);
    m.air = o.y - g > 0.35;
    const form = peer.form?.userData, base = form?.base;
    if (form?.size && !m.air) ctx.contact?.add(o.x, o.y, o.z, yaw, form.size[0], form.size[1], peer.tilt.rotation.x);
    if (!base || m.air) return;
    const y = o.y + 0.1, h = (f, r) => at(o.x + fx * f - fz * r, o.z + fz * f + fx * r, y, 0.5), [b, w] = base;
    let pitch, roll = 0;
    if (w) {
      const fl = h(b, -w), fr = h(b, w), bl = h(-b, -w), br = h(-b, w);
      pitch = Math.atan2(fl + fr - bl - br, 4 * b); roll = Math.atan2(fr + br - fl - bl, 4 * w);
    } else pitch = Math.atan2(h(b, 0) - h(-b, 0), 2 * b);
    const r = peer.tilt.rotation, kt = ease(14, dt);
    r.x += (pitch - r.x) * kt; r.z += (roll - r.z) * kt;
  }
  const newMotion = (yaw) => ({ v: 0, was: 0, speed: 0, vy: 0, turn: 0, yaw, air: false, brake: 0, night: 0,   // m/s forward (signed), level, up; rad/s; 0-1 lamps
    steer(wheelbase) { return Math.abs(this.v) < 0.4 ? 0 : Math.max(-0.55, Math.min(0.55, Math.atan((this.turn * wheelbase) / this.v))); } });

  function clearPeers() {
    for (const peer of peers.values()) dropPeer(peer);
    peers.clear();
    looks.clear();
    names.clear();
    setOnline(0);
  }

  // A pose is placed in time by its sender's clock: by its arrival, every hiccup of the network would show as a jerk.
  // `lag`: from that clock to this one, on average. No t: an older page, or a snapshot.
  function timeOf(peer, t, now) {
    if (!Number.isFinite(t)) return now;
    const d = now - t;
    peer.lag = Math.abs(d - peer.lag) < 250 ? peer.lag + (d - peer.lag) * 0.1 : d;
    return t + peer.lag;
  }

  function receivePose(pose) {
    if (!pose || pose.id === room?.sessionId) return;
    let peer = peers.get(pose.id);
    if (!peer) {
      const character = ctx.characters.make(looks.get(pose.id) || pose.look);
      const root = new THREE.Group();
      root.name = 'remote-player';
      root.userData.playerId = pose.id;
      if (pose.name) names.set(pose.id, pose.name);
      const tilt = new THREE.Group();   // what leans with the ground; the name tag does not
      tilt.rotation.order = 'YXZ';
      tilt.add(character.object);
      root.add(tilt);
      ctx.scene.add(root);
      root.position.set(pose.x, pose.y, pose.z);
      const tag = root.userData.tag = tags.make(root, nameOf(pose.id));
      peer = { root, raw: root.position.clone(), tilt, character, tag, form: null, poses: new PoseBuffer(DELAY), late: 0, lag: NaN, sample: {}, mode: 'walk', motion: newMotion(pose.yaw) };
      peers.set(pose.id, peer);
      tag.visible = !muted.has(pose.id);
      setForm(peer, pose.mode);
    }
    if (pose.late) pose.seq = (peer.poses.samples.at(-1)?.seq || 0) + 1;   // counts this player's poses, as the old stream does (dining_wars.js)
    // At once the right delay for someone new, who jumped, or who sets off after a rest: while they stood, you may have come
    // from far away, and nothing was sent about them.
    const last = peer.poses.samples.at(-1), jump = !peer.late || pose.teleport || performance.now() - peer.poses.delay > last?.time + 300;
    peer.late = pose.late || 0;
    if (jump) peer.poses.delay = delayOf(peer);
    if (peer.poses.add(pose, timeOf(peer, pose.t, performance.now())) && pose.teleport) {
      peer.root.position.copy(peer.raw.set(pose.x, pose.y, pose.z));
    }
  }
  // ms this player is shown late. The compact stream sends far players seldom (server/wire.js).
  const delayOf = (peer) => (peer.late ? Math.max(peer.late, lateAt(peer.root.position.distanceTo(A.pos))) : DELAY);

  // ---------------------------------------------------------------- multiplayer or single player: the states are in session.js
  let world = null, worldAt = -1e9, asking = null, titleAt = 0, titleWait = 0;   // world: the last answer, { open, id, n }
  let soloAt = -1e9, soloFails = 0;
  if (ctx.params.has('lobby')) ctx.save.set('solo', false);   // ?lobby= is an invitation to play together
  // Who chose single player while there was room does not ask, so what was heard last says nothing to them.
  const asks = () => session.state === 'title' || session.waits;

  async function fetchWorld() {
    const get = async (path) => {
      const response = await fetch(new URL(path, endpoint), { cache: 'no-store', signal: AbortSignal.timeout?.(90000) });   // a server that sleeps answers once it is awake
      if (!response.ok) throw new Error('Multiplayer is not available');
      return response.json();
    };
    try { return checkWorld(await get('/lobbies')); } catch (error) {
      if (error.name === 'TimeoutError') throw error;
      const { roomId } = await get('/session');   // an older server: no numbers
      return { open: !!roomId, id: roomId, n: 0 };
    }
  }
  function look(age) {   // an answer at most `age` ms old; one request at a time
    if (performance.now() - worldAt < age) return Promise.resolve(world);
    asking ||= fetchWorld().then((w) => { worldAt = performance.now(); return (world = w); }, (error) => { world = null; throw error; })
      .finally(() => { asking = null; ctx.emit('mp:mode'); });
    return asking;
  }
  // Is there room? For the title, and in the game for those who wait for it.
  function ask(age = 5000) {
    if (!asks() || (asking && session.state !== 'title')) return;
    if (session.state !== 'title') session.askAt = Infinity;
    look(age).then((w) => w.open, () => false).then((open) => { if (session.heard(open)) enter(); else show(); });
  }

  function leave() {
    generation++;
    const current = room;
    getOut();
    room = null;
    clearPeers();
    setServerTime(null);
    lastSent = null;
    current?.leave().catch(() => {});
  }
  let next = null;
  function choose(solo) {   // from the title (takes effect with 'play') or in the game (now)
    const { full } = ctx.multiplayer.mode;
    if (!solo || !full) ctx.save.set('solo', solo);   // with no other choice it says nothing about the next time
    if (session.state === 'title') { next = [solo, full]; return; }
    if (!solo && session.state === 'old') location.reload();
    if (solo ? session.alone && session.why !== 'gone' : /^(joining|online|lost|old)$/.test(session.state)) return;   // there already
    if (room) ctx.emit('mp:leave');
    leave();
    begin(solo);
  }
  function begin(solo, full) {
    session.start(solo, full);
    show();
    if (!solo) enter();
  }
  function alone(why, text) {   // on in single player, with one line that says why
    const first = session.state !== 'alone';
    session.fail(why);
    if (first && text) ctx.ui.toast(text, 5000);
    show();
  }

  async function enter() {
    const attempt = ++generation;
    const lib = (sdk ||= import('@colyseus/sdk'));   // in parallel with the question
    lib.catch(() => { if (sdk === lib) sdk = null; });   // a failed load retries with the next try
    try {
      for (let n = 0; ; n++) {   // a second time when the answer was a few seconds old
        const old = !n && performance.now() - worldAt < FRESH && world, w = old || await look(0);
        if (generation !== attempt) return;
        if (session.state === 'alone' && session.why !== 'gone') { session.heard(w.open); show(); return; }   // it took too long: ask first
        if (w.open) {
          try {
            // the server answers, but the library's file is gone from the site: a newer version is out
            const { Client } = await lib.catch(() => { throw new Error('no library: another version'); }), joined = await new Client(endpoint).joinById(w.id, { version: VERSION, browser, lite: 1 });
            if (generation !== attempt) { await joined.leave(); return; }
            arrive(joined);
            return;
          } catch (error) {
            if (generation !== attempt) return;
            if (/version/i.test(error.message)) { session.old(); ctx.ui.toast('The game was updated. Refresh the page to play with others.', 6000); show(); return; }
            if (n < 4 && /too many/i.test(error.message)) {   // a rush at the door: the server takes a few a second
              await new Promise((go) => setTimeout(go, (1 + Math.random()) * 1000 * (n + 1)));
              if (generation !== attempt) return;
              continue;
            }
            console.warn('Not let in:', error);
          }
        }
        if (n || !old) break;
      }
      alone('full', 'The global lobby is full right now. You play in your personal lobby.');
    } catch (error) {
      if (generation !== attempt) return;
      console.warn('Multiplayer connection failed:', error);
      alone('away', 'The global lobby is not ready yet. You play in your personal lobby.');
    }
  }

  function arrive(joined) {
    room = joined;
    // The place is kept for 30 s. Random waits: after a restart of the server all pages are in this at once.
    Object.assign(room.reconnection, { minUptime: 0, maxDelay: 8000, backoff: (n, delay) => 2 ** n * delay * (0.5 + Math.random()) });
    const decode = createDecoder();
    room.onMessage('p', (bytes) => { for (const pose of decode(bytes)) receivePose(pose); });   // the compact stream
    room.onMessage('snapshot', (players) => { clearPeers(); players.forEach(receivePose); });
    room.onMessage('online', (n) => setOnline(n));
    room.onMessage('time', ({ hour, rate }) => {
      if (!pinned && Number.isFinite(hour) && Number.isFinite(rate)) setServerTime({ hour, rate, t: performance.now() });
    });
    room.onMessage('name', ({ id, name }) => {
      names.set(id, name);
      peers.get(id)?.tag.set(name);
    });
    room.onMessage('poses', (poses) => {   // an older server
      for (const [id, seq, x, y, z, yaw, mode, teleport, look, t] of poses) {
        receivePose({ id, seq, x, y, z, yaw, mode, teleport, look, t });
      }
    });
    room.onMessage('unseat', unseat);
    parties = false;
    room.onMessage('parties', () => { if (!parties) { parties = true; if (muted.size) tell([...muted], true); } });   // before party.js reads it
    for (const [type, fn] of handlers) room.onMessage(type, fn);
    const setLook = (id, look) => { looks.set(id, look); peers.get(id)?.character.setLook(look); };
    room.onMessage('look', ({ id, look }) => setLook(id, look));   // an older server
    room.onMessage('looks', (list) => {
      for (const [id, look, name] of list) {
        if (look) setLook(id, Object.fromEntries(LOOK_KEYS.map((key, i) => [key, look[i]])));
        if (name) names.set(id, name);
      }
    });
    room.onMessage('left', ({ id }) => { const p = peers.get(id); if (p) dropPeer(p); peers.delete(id); looks.delete(id); names.delete(id); });
    room.onMessage('joined', () => { lastSent = null; });   // an older server
    room.onMessage('chat', ({ id, name, text }) => {
      if (id === room?.sessionId) { addLine(Object.assign(document.createElement('div'), { textContent: 'You: ' + text })); toEnd(); return; }
      if (name) names.set(id, name);
      if (muted.has(id)) return;
      chatLine(id, text);
      if (chat.hidden) {
        unread++;
        toggle.textContent = 'Chat (' + unread + ')';
        toggle.classList.add('unread');
        peek.textContent = '';
        requestAnimationFrame(() => { peek.textContent = nameOf(id) + ': ' + text; });   // empty first: the fade starts again
      }
    });
    room.onMessage('notice', ({ text }) => {   // from the server to this player only: not sent, muted, name refused
      note(text);
      if (chat.hidden) ctx.ui.toast(text, 4000);
    });
    room.onDrop(() => { session.dropped(); show(); });
    room.onReconnect(() => { session.back(); show(); lastSent = null; lookDirty = true; sendName(); room.send('snapshot'); });
    room.onLeave(() => {
      if (room !== joined) return;
      const party = ctx.party?.mine;   // party.js says it then
      leave();
      alone('gone', party ? '' : 'Connection lost. You play on your own.');
    });
    session.joined();
    show();
    sendName();
    room.send('look', { ...A.look, ...A.worn });
    lastLookSent = performance.now();
    lookDirty = false;
    room.send('snapshot');
  }

  // Room again, for someone who plays alone only because multiplayer was full: one small piece of the chat bar. It stays until it
  // is used or put away, takes no focus and stops nothing.
  const go = button('', () => choose(false)), no = button('', () => { session.dismiss(); showNotice(); });
  go.className = no.className = 'rb-btn';
  go.innerHTML = `<i class="rb-mp-dot"></i>Global lobby has room<b>${ctx.isTouch ? '' : 'Y '}Switch</b>`;
  no.textContent = ctx.isTouch ? '\u00d7' : 'N \u00d7';
  no.setAttribute('aria-label', 'Dismiss');
  function showNotice() {
    const on = session.notice;
    if (notice.hidden !== on) return;
    if (notice.contains(document.activeElement)) ctx.canvas.focus();
    notice.hidden = !on;
    modeButton.hidden = on;
    notice.replaceChildren(...(on ? [go, no] : []));   // filled as it appears: a screen reader reads it out
  }
  addEventListener('keydown', (e) => {
    if (!session.notice || e.repeat || e.ctrlKey || e.metaKey || e.altKey || ctx.state !== 'play' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.code === 'KeyY') { e.preventDefault(); go.click(); } else if (e.code === 'KeyN') { e.preventDefault(); no.click(); }
  });
  modeButton.onclick = () => { if (session.state === 'old') location.reload(); else ctx.emit('mp:open'); };

  function sessionTick() {
    const now = performance.now();
    if (ctx.state === 'title') {   // once when it shows (this also wakes the server), then less and less often
      if (now < titleAt) return;
      titleAt = now + titleWait;
      titleWait = Math.min(titleWait * 2, 300000);
      ask();
      return;
    }
    if (session.slow) alone('away', 'The global lobby is not ready yet. You play in your personal lobby.');
    else if (session.over) room?.leave().catch(() => {});
    else if (session.due) ask(0);
    if (ctx.state !== 'play') return;
    if (/^(solo|alone|old)$/.test(session.state) && soloFails < 2 && now - soloAt >= BEACON) {
      soloAt = now;
      fetch(new URL('/solo', endpoint), { method: 'POST', mode: 'no-cors', signal: AbortSignal.timeout?.(10000) }).then(() => { soloFails = 0; }, () => { soloFails++; });
    }
  }
  show();

  // Closing or reloading the page is leaving; a lost connection keeps the place for 30 s.
  addEventListener('pagehide', () => { room?.leave().catch(() => {}); });
  let snap = false;   // you jumped: those near you now are not shown as late as from afar
  ctx.on('teleport', () => { teleport = snap = true; });
  ctx.on('marta:shift', () => { teleport = snap = true; });   // a rider goes over to the next station's place in the world
  ctx.on('player:look', () => { lookDirty = true; });
  ctx.on('modeChange', () => { lastSent = null; });
  ctx.on('state', ({ to }) => {
    panel.hidden = !endpoint || to !== 'play';   // the map, inventory, settings and pause menu all run in 'pause': chat stays off them
    if (to === 'title') { leave(); session.to('title'); next = null; titleAt = 0; titleWait = 30000; show(); }
    else if (to === 'play' && endpoint && session.state === 'title') begin(...(next || [ctx.multiplayer.mode.solo]));
    else if (to === 'pause' && endpoint && session.alone) ask();   // its menu says whether there is room
  });

  return {
    update(dt) {
      if (endpoint) sessionTick();
      if (room && lookDirty && performance.now() - lastLookSent >= 200) {
        room.send('look', { ...A.look, ...A.worn });
        lastLookSent = performance.now();
        lookDirty = false;
      }
      elapsed += dt;
      heartbeat += dt;
      if (room && elapsed >= INTERVAL) {
        elapsed = 0;
        const a = ctx.avatar;
        // rocket modes go out as 'veh:yjsp_<id>', with '_c' while its parachute is out (the server accepts veh:<key>
        // modes); y is the rocket's middle. Bailed out of an aircraft: 'veh:gtfc_chute' (a page from before it shows a walker)
        const rk = a.mode.startsWith('rocket:') ? a.mode.slice(7) : null;
        const pose = { x: a.pos.x, y: Math.min(a.pos.y, 4990) /* the server drops poses over 5000 */, z: a.pos.z, yaw: a.yaw, mode: ctx.marta?.train ? (ctx.activity?.pose ? 'veh:pb_m' : 'veh:marta_') + ctx.marta.train : rk ? 'veh:yjsp_' + rk + (ctx.rockets?.state(rk)?.phase === 'chute' ? '_c' : '') : a.mode.startsWith('plane:') ? 'veh:gtfc_' + (ctx.planes?.state()?.chute ? 'chute' : a.mode.slice(6)) : a.mode === 'stinger' || a.mode === 'streetcar' ? BUS : a.mode === 'ride' ? ride.mode : ctx.activity?.pose || a.mode };   // pose: a game's own (paint.js: on foot in a round)
        if (!lastSent || teleport || heartbeat >= 2 || Math.hypot(pose.x - lastSent.x, pose.y - lastSent.y, pose.z - lastSent.z) > 0.01 ||
            Math.abs(pose.yaw - lastSent.yaw) > 0.01 || pose.mode !== lastSent.mode) {
          room.send('pose', { ...pose, seq: ++sequence, teleport, t: Math.round(performance.now()) });
          lastSent = pose;
          heartbeat = 0;
          teleport = false;
        }
      }
      const now = performance.now();
      if (serverTime) ctx.clock.hour = (((serverTime.hour + ((now - serverTime.t) / 1000) * serverTime.rate) % 24) + 24) % 24;
      for (const peer of peers.values()) {
        const object = peer.root;
        const sample = peer.sample;
        if (peer.late) { const late = delayOf(peer); if (snap) peer.poses.delay = late; else peer.poses.ease(late, dt * 1000); }
        if (!peer.poses.sample(now, sample)) continue;
        ctx.baja?.peer(sample);   // the Baja course lies only in its racers' world
        // How they moved themselves, between two poses: a train carries its riders without their legs moving.
        const dx = sample.x - peer.raw.x, dy = sample.y - peer.raw.y, dz = sample.z - peer.raw.z;
        const distance = Math.hypot(dx, dy, dz);
        if (sample.mode !== peer.mode || (!peer.form && ctx.planes && sample.mode.startsWith('veh:gtfc_'))) setForm(peer, sample.mode);   // before they move: a car stays where it stood
        object.position.copy(peer.raw.set(sample.x, sample.y, sample.z));
        object.rotation.y = -sample.yaw;
        ctx.marta?.place(object, sample);
        if (peer.ride) continue;
        if (peer.form?.userData.rocket) {   // poses carry no pitch: point the nose along fast motion, upright when slow or under the chute
          const tilt = !peer.form.userData.chute && distance / Math.max(dt, 0.001) > 12 ? Math.atan2(dy, Math.hypot(dx, dz)) : Math.PI / 2;
          peer.elev = (peer.elev ?? Math.PI / 2) + (tilt - (peer.elev ?? Math.PI / 2)) * Math.min(1, 6 * dt);
          peer.form.rotation.x = peer.elev - Math.PI / 2;
        }
        const seat = peer.form?.userData.seat, character = peer.character, m = peer.motion;
        move(peer, dt, dx, dy, dz, sample.yaw);
        if (seat) character.update(dt, distance > 0.002 ? 1 : 0, false);
        else if (character.object.visible) character.update(dt, Math.min(m.speed, 7), m.air && Math.abs(m.vy) > 0.5, m.vy);
        peer.form?.userData.animate?.(dt, m, character);
        if (seat) {
          character.landT = 0; character.landK = 1.45;
          character.object.position.set(0, seat[0] - character.pelvisY, seat[1]);
        }
      }
      for (const peer of peers.values()) if (peer.ride) { seatPeer(peer); if (peer.character.object.visible) peer.character.update(dt, 0, false); }
      snap = false;
      standTick(dt);
      followCar();
      // Who is there (ctx.seen, paint.js): a round of Last Jacket Standing is a world of its own, with names over squadmates only
      const seen = ctx.seen;
      if (seen) for (const [id, peer] of peers) { const k = seen(id, peer.mode); peer.root.visible = k > 0; peer.tag.visible = !muted.has(id) && k > 1; }
      tags.update();
      if ((carT -= dt) <= 0) { carT = 0.2; findCar(); }
    },
  };
}
