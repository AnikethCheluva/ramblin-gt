import * as THREE from 'three';
import { PoseBuffer } from './pose-buffer.js';

const VERSION = 3;
const INTERVAL = 1 / 15;
const DELAY = 170;   // ms others are shown late: one pose interval, the server's 20 Hz and some jitter
// Passengers: free seats per vehicle mode (server/room.js has the same). at: [right, up, back] m, where they show on the car;
// cars without it have dark glass, so only the name is drawn.
const SEATS = { wreck: 3, 'veh:solar': 3, 'veh:ecocar': 4, 'veh:wreckracing': 1 };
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
  let connecting = false;
  let retryQuiet = false;
  let generation = 0;
  let retry = 0;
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
  if (!myName) myName = 'Jacket ' + String(1000 + Math.floor(Math.random() * 9000));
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
    /* Chat sits under the readout (on touch phones also under the hotbar there). Only the button and the open chat take
       input, so touches on the status text still reach the stick zone (left 45%). */
    .rb-mp { --mp-top: 208px; position: fixed; left: calc(var(--rb-pad, 14px) + var(--sal, 0px)); top: calc(var(--mp-top) + var(--sat, 0px)); z-index: 20; width: min(300px, 80vw / var(--ui)); color: #fff; font: 12px/1.4 var(--rb-font); pointer-events: none; }
    .rb-mp-bar { display: inline-flex; align-items: center; height: 36px; padding-right: 12px; background: var(--rb-plate); border: 1px solid rgba(179,163,105,.45); color: var(--rb-t2); }
    .rb-mp .rb-mp-bar .rb-btn { min-height: 100%; padding: 0 12px; border: 0 !important; letter-spacing: .08em; text-transform: none; }
    .rb-mp .rb-btn, .rb-mp [data-chat] { pointer-events: auto; }
    .rb-mp-dot { flex: none; width: 9px; height: 10.4px; margin-right: 7px; clip-path: var(--rb-hexclip); background: #54585A; }
    .rb-mp-bar > * { white-space: nowrap; }
    .rb-mp.on:not(:has([data-online]:empty)) [data-status] { position: absolute; clip-path: inset(50%); }   /* the count says it */
    .rb-mp.on .rb-mp-dot { background: var(--rb-buzz); }
    .rb-mp [data-chat] { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; padding: 12px; background: #01203d; max-height: calc(100dvh / var(--ui) - var(--mp-top) - 58px - var(--sat, 0px) - var(--sab, 0px)); box-sizing: border-box; }
    .rb-mp [data-chat][hidden] { display: none; }
    .rb-mp [data-messages] { flex: 0 1 132px; min-height: 40px; height: 132px; overflow: auto; overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }
    .rb-mp-note { color: var(--rb-t2); }
    .rb-mp [data-messages] button { display: inline; margin: 0; padding: 0; border: 0; background: none; font: inherit; color: var(--rb-buzz); text-align: left; cursor: pointer; }
    .rb-mp [data-messages] button:hover, .rb-mp [data-messages] button:focus-visible { text-decoration: underline; }
    .rb-mp [data-messages] button:focus-visible { outline: 2px solid var(--rb-buzz); outline-offset: -1px; }
    .rb-mp-act { display: flex; gap: 8px; margin: 4px 0; }
    .rb-mp [data-messages] .rb-mp-act button { min-height: 32px; padding: 0 12px; border: 1px solid var(--rb-gold); color: #fff; }
    .rb-touchui .rb-mp [data-messages] button { padding: 6px 0; }
    .rb-touchui .rb-mp [data-messages] .rb-mp-act button { min-height: 44px; padding: 0 14px; }
    .rb-mp form { display: flex; gap: 8px; margin: 0; }
    .rb-mp form input { flex: 1; min-width: 0; height: 44px; padding: 0 10px; box-sizing: border-box; font: inherit; color: #fff; background: #001a33; border: 1px solid var(--rb-gold); border-radius: 0; }
    .rb-mp form input::placeholder { color: var(--rb-t2); opacity: 1; }
    .rb-mp form input:focus-visible { outline: 2px solid var(--rb-buzz); outline-offset: 1px; }
    .rb-mp form .rb-btn { min-height: 44px; }
    .rb-mp form :disabled { opacity: .7; cursor: default; }
    .rb-touchui .rb-mp { --mp-top: 224px; left: calc(10px + var(--sal, 0px)); }
    .rb-touchui .rb-mp-bar { height: 44px; }
    .rb-touchui .rb-mp [data-chat] { max-height: calc(100dvh - var(--mp-top) - 66px - var(--sat, 0px) - var(--sab, 0px)); }
    .rb-touchui .rb-mp form input { font-size: 16px; }   /* iOS zooms the page on smaller ones */
    /* landscape phones: straight under the readout, above the thumb's resting height (panels stack below, see style.js) */
    @media (max-height: 520px) and (orientation: landscape) {
      .rb-touchui .rb-mp { --mp-top: 126px; }
      .rb-mp [data-messages] { flex-basis: 64px; }
      .rb-mp-open #credit { display: none; }
    }`;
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

  // Nametag: a canvas sprite above the head, drawn on top of the world, constant size on screen (a share of its height, more on low screens).
  const tagSize = (sprite) => { const k = Math.max(1, 700 / innerHeight); sprite.scale.set(0.16 * k, 0.03 * k, 1); };
  ctx.on('resize', () => { for (const p of peers.values()) tagSize(p.tag); });
  function makeTag(text) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 48;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false }));
    tagSize(sprite);
    sprite.position.y = 2.15;
    sprite.renderOrder = 10;
    sprite.userData.draw = (t) => {
      const g = c.getContext('2d');
      g.clearRect(0, 0, 256, 48);
      g.font = '600 24px system-ui, sans-serif';
      const w = Math.min(248, g.measureText(t).width + 24);
      g.fillStyle = 'rgba(0,26,51,0.78)';
      g.fillRect(128 - w / 2, 6, w, 36);
      g.fillStyle = '#B3A369';
      g.fillRect(128 - w / 2, 40, w, 2);
      g.fillStyle = '#fff';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(t, 128, 25, 232);
      tex.needsUpdate = true;
    };
    sprite.userData.draw(text);
    return sprite;
  }

  const panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Campus chat');
  panel.hidden = true;
  panel.className = 'rb-mp';
  panel.innerHTML = `<div class="rb-mp-bar"><button class="rb-btn" type="button" data-toggle aria-expanded="false">Chat</button><i class="rb-mp-dot"></i><span data-status role="status"></span><span data-online></span></div>
    <div class="rb-panel" data-chat hidden><div data-messages role="log" aria-live="polite"></div>
    <form><input maxlength="240" aria-label="Message" autocomplete="off" enterkeyhint="send"><button class="rb-btn" type="submit">Send</button></form></div>`;
  (document.querySelector('.rb-root') || document.body).appendChild(panel);
  const status = panel.querySelector('[data-status]');
  const chat = panel.querySelector('[data-chat]');
  const messages = panel.querySelector('[data-messages]');
  const input = panel.querySelector('form input');
  const online = panel.querySelector('[data-online]');
  const send = panel.querySelector('form button');
  function setStatus(text) {
    if (status.textContent !== text) status.textContent = text;
    panel.classList.toggle('on', !!room);
    input.disabled = send.disabled = !room;
    input.placeholder = room ? ctx.isTouch ? 'Message' : 'Message (Enter to send)' : 'You are playing solo.';
  }
  setStatus('Solo');
  // Settings shows the name field (ui.js); only where there is a server to play on.
  if (endpoint) ctx.multiplayer = {
    // Where the others are now, for the maps and games: [{ id, x, y, z, yaw, mode, name }]. Muted players are left out.
    get players() {
      const list = [];
      for (const [id, peer] of peers) {
        const p = peer.poses.samples.at(-1);
        if (!p || muted.has(id) || peer.ride) continue;   // a passenger counts with the driver
        const n = riders(id).size, at = (p.mode.startsWith('veh:marta_') && ctx.marta?.onMap(p, {})) || p;   // a train's place on its line
        list.push({ id, x: at.x, y: p.y, z: at.z, yaw: p.yaw, mode: p.mode, name: nameOf(id) + (n ? ` +${n}` : '') });
      }
      return list;
    },
    // For src/modules/party.js: the connection itself, null and silent on a server without parties. on() handlers outlive a
    // reconnect; online counts this player too.
    net: {
      get id() { return (parties && room?.sessionId) || null; },
      get up() { return parties && !!room?.connection.isOpen; },   // false while it reconnects
      get online() { return peers.size + 1; },
      send(type, message) { if (parties) room?.send(type, message); },
      on(type, fn) { handlers.set(type, fn); },
      nameOf: (id) => (id === room?.sessionId ? myName : muted.has(id) ? anon(id) : nameOf(id)),
      posOf: (id) => peers.get(id)?.poses.samples.at(-1) || null,
      muted: (id) => muted.has(id),
      mute: (id) => (muted.has(id) ? unmute(id) : mute(id, false)),   // and back
      panel, setChat: (open) => setChat(open),
      get relock() { return relock; }, set relock(v) { relock = v; },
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
  const toEnd = () => { messages.scrollTop = messages.scrollHeight; };
  function addLine(line) {
    const follow = messages.scrollHeight - messages.scrollTop - messages.clientHeight < 8 && !messages.querySelector('.rb-mp-act');   // not while reading back or muting someone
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
  const peerTag = (id, show) => { const p = peers.get(id); if (p) p.tag.visible = show; };
  function unmute(id) {
    muted.delete(id);
    peerTag(id, true);
    for (const l of messages.querySelectorAll('[data-from]')) if (l.dataset.from === id) l.hidden = false;
    for (const l of messages.querySelectorAll('[data-muted]')) if (l.dataset.muted === id) l.remove();
  }
  // Mute works on this page only: it hides the player's messages, name tag and name. Report also tells the server.
  function mute(id, report) {
    report &&= parties;
    const name = nameOf(id);
    muted.add(id);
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
      line.appendChild(act);
      act.scrollIntoView({ block: 'nearest' });
    });
    who.title = 'Mute or report';
    who.setAttribute('aria-expanded', 'false');
    line.append(who, ': ' + text);
    return addLine(line);
  }
  note('Say hi to everyone on campus. Be kind, and keep phone numbers and addresses private. ' + (ctx.isTouch ? 'Tap' : 'Click') + ' a name to mute or report.');
  const setOnline = (n) => { online.textContent = n > 0 ? n + ' online' : ''; };
  const toggle = panel.querySelector('[data-toggle]');
  let relock = false;   // the mouse was captured when the chat or the party panel opened: capture it again after
  function setChat(open) {
    if (chat.hidden !== open) return;
    chat.hidden = !open;
    if (open) ctx.emit('mp:chat');   // the party panel closes
    toggle.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('rb-mp-open', open);
    if (open) {
      unread = 0;
      toggle.textContent = 'Chat';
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
  // Freeing the mouse for the chat or the party panel is not a pause (main.js listens after this module). A capture asked for
  // before the panel opened arrives after it: free the mouse again. A click on the world goes back to the game.
  document.addEventListener('pointerlockchange', (e) => {
    const open = document.documentElement.classList.contains('rb-mp-open'), locked = !!document.pointerLockElement;
    if (open && locked) { relock = true; ctx.input.exitLock(); }
    if (open || (!locked && panel.contains(document.activeElement))) e.stopImmediatePropagation();
  });
  ctx.canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') setChat(false); });
  addEventListener('keydown', (e) => {
    if (e.code !== 'Enter' || e.repeat || !room || ctx.state !== 'play' || panel.hidden || !chat.hidden || /^(INPUT|BUTTON|A)$/.test(e.target.tagName)) return;
    e.preventDefault();
    setChat(true);
  });
  // Text and the keys that work the panel stay here; with the focus on its buttons, the game keeps the rest.
  panel.addEventListener('keydown', (event) => {
    if (event.target === input || /^(Enter|NumpadEnter|Space|Tab)$/.test(event.code) || (event.code === 'Escape' && !chat.hidden)) event.stopPropagation();
    if (event.code === 'Escape' && !chat.hidden) { setChat(false); event.preventDefault(); }
  });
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
    peer.tag.material.map.dispose(); peer.tag.material.dispose();
    peer.character.dispose();
    if (peer.form) releaseForm(peer.mode, peer.form);
  }

  // ---------------------------------------------------------------- passengers: mode 'ride:<driver>:<seat>'
  const A = ctx.avatar, ride = { driver: '', seat: 0, mode: '', place: true, at: new THREE.Vector3(), yaw: 0, retry: 0 }, car = { id: '', pos: new THREE.Vector3() };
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
  function getIn() { if (takeSeat(car.id)) A.setMode('ride'); }
  // The server refused the seat. Why is known when the others' newest poses are here: someone was faster (take the next one),
  // or the driver is out (followCar says so).
  function unseat(mode) {
    if (mode !== ride.mode || ride.retry) return;
    ride.retry = setTimeout(() => {
      ride.retry = 0;
      if (A.mode !== 'ride' || mode !== ride.mode || ![...peers.values()].some((p) => p.mode === mode)) return;
      if (!takeSeat(ride.driver)) getOut('That seat is taken');
    }, DELAY + 130);
  }
  function getOut(text) { if (A.mode === 'ride') { A.setMode('walk'); if (text) ctx.ui.toast(text, 2600); } }
  A.modes.set('ride', {
    label: 'Passenger',
    enter() {
      const p = peers.get(ride.driver);
      A.yaw = A.camYaw = p.motion.yaw; A.camPitch = -0.18;
      Object.assign(A.cam, { dist: 7.5, height: 2.05, fov: 60, shoulder: 0, follow: true });
      ctx.ui.toast(`Riding with ${nameOf(ride.driver)}`, 2600);
      ctx.emit('ui:buttons', { owner: 'ride', buttons: [{ action: 'interact', label: 'GET OUT' }, { action: 'jump', hidden: true }] });
    },
    exit() {
      ctx.emit('ui:buttons', { owner: 'ride', buttons: [] });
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
    peer.tag.position.y = mine ? 2.2 : d.tag.position.y;
    peer.tag.center.y = 0.5 - 1.15 * (peer.ride.seat - (mine ? 1 : 0));   // names stack over the driver's
  }
  ctx.interact.add({ id: 'mp:ride', pos: car.pos, r: 4.2, get label() { return `Ride with ${nameOf(car.id)}`; }, when: () => A.mode === 'walk' && !!car.id && !ctx.activity, use: getIn });
  ctx.interact.add({ id: 'mp:leave', pos: A.pos, r: 4, get label() { return Math.abs(peers.get(ride.driver)?.motion.v || 0) < 1 ? 'Get out' : ''; }, when: () => A.mode === 'ride', use: () => getOut() });
  ctx.on('teleport', () => { if (A.mode === 'ride') { ride.place = false; A.setMode('walk'); } });

  const BUS = 'veh:stinger';   // riding a Stinger or the streetcar: every player sees the same bus in the same place, so only the name is drawn
  function setForm(peer, mode) {
    if (peer.form) releaseForm(peer.mode, peer.form);
    peer.mode = mode;
    const seated = RIDE.exec(mode);
    peer.ride = seated && { driver: seated[1], seat: +seated[2] };
    peer.tag.center.y = 0.5;
    peer.form = mode === BUS || seated ? null : makeForm(mode);
    if (seated && seated[1] === room?.sessionId) ctx.ui.toast(`${nameOf(peer.root.userData.playerId)} got in`, 2600);
    if (peer.form) peer.tilt.add(peer.form);
    const seat = peer.form?.userData.seat;
    peer.character.object.visible = mode !== BUS && (!peer.form || !!seat);
    if (!seat) peer.character.object.position.set(0, 0, 0);
    peer.tilt.rotation.set(0, 0, 0);
    peer.tag.position.y = mode === BUS ? 3.4 : peer.form ? peer.form.userData.tagY : 2.15;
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
    if (o.distanceToSquared(ctx.camera.position) > 200 * 200) { m.air = peer.mode === 'buzz'; return; }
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
      const tag = makeTag(nameOf(pose.id));
      const tilt = new THREE.Group();   // what leans with the ground; the name tag does not
      tilt.rotation.order = 'YXZ';
      tilt.add(character.object);
      root.add(tilt, tag);
      ctx.scene.add(root);
      root.position.set(pose.x, pose.y, pose.z);
      peer = { root, raw: root.position.clone(), tilt, character, tag, form: null, poses: new PoseBuffer(DELAY), lag: NaN, sample: {}, mode: 'walk', motion: newMotion(pose.yaw) };
      peers.set(pose.id, peer);
      tag.visible = !muted.has(pose.id);
      setForm(peer, pose.mode);
    }
    if (peer.poses.add(pose, timeOf(peer, pose.t, performance.now())) && pose.teleport) {
      peer.root.position.copy(peer.raw.set(pose.x, pose.y, pose.z));
    }
  }

  function disconnect() {
    generation++;
    const current = room;
    getOut();
    room = null;
    connecting = false;
    clearPeers();
    setServerTime(null);
    lastSent = null;
    if (current) current.leave().catch(() => {});
    setStatus('Solo');
  }

  async function connect() {
    if (!endpoint || room || connecting) return;
    connecting = true;
    const attempt = ++generation;
    if (!retryQuiet) setStatus('Connecting…');
    const lib = (sdk ||= import('@colyseus/sdk'));   // in parallel with /session
    lib.catch(() => { if (sdk === lib) sdk = null; });   // a failed load retries with the next connect
    try {
      const response = await fetch(new URL('/session', endpoint), { cache: 'no-store' });
      if (!response.ok) throw new Error('Session unavailable');
      const { roomId } = await response.json();
      if (!roomId) throw new Error('Session is starting');
      const { Client } = await lib;
      const joined = await new Client(endpoint).joinById(roomId, { version: VERSION, browser });
      if (generation !== attempt) { await joined.leave(); return; }
      room = joined;
      room.reconnection.minUptime = 0;
      retryQuiet = false;
      setStatus('Online');
      room.onMessage('snapshot', (players) => { clearPeers(); players.forEach(receivePose); });
      room.onMessage('online', (n) => setOnline(n));
      room.onMessage('time', ({ hour, rate }) => {
        if (!pinned && Number.isFinite(hour) && Number.isFinite(rate)) setServerTime({ hour, rate, t: performance.now() });
      });
      room.onMessage('name', ({ id, name }) => {
        names.set(id, name);
        peers.get(id)?.tag.userData.draw(name);
      });
      room.onMessage('poses', (poses) => {
        for (const [id, seq, x, y, z, yaw, mode, teleport, look, t] of poses) {
          receivePose({ id, seq, x, y, z, yaw, mode, teleport, look, t });
        }
      });
      room.onMessage('unseat', unseat);
      parties = false;
      room.onMessage('parties', () => { parties = true; });   // before party.js reads it
      for (const [type, fn] of handlers) room.onMessage(type, fn);
      room.onMessage('look', ({ id, look }) => {
        looks.set(id, look);
        peers.get(id)?.character.setLook(look);
      });
      room.onMessage('left', ({ id }) => { const p = peers.get(id); if (p) dropPeer(p); peers.delete(id); looks.delete(id); names.delete(id); });
      room.onMessage('joined', () => { lastSent = null; });
      room.onMessage('chat', ({ id, name, text }) => {
        if (id === room?.sessionId) { addLine(Object.assign(document.createElement('div'), { textContent: 'You: ' + text })); toEnd(); return; }
        if (name) names.set(id, name);
        if (muted.has(id)) return;
        chatLine(id, text);
        if (chat.hidden) {
          unread++;
          toggle.textContent = 'Chat (' + unread + ')';
        }
      });
      room.onMessage('notice', ({ text }) => {   // from the server to this player only: not sent, muted, name refused
        note(text);
        if (chat.hidden) ctx.ui.toast(text, 4000);
      });
      room.onDrop(() => { setStatus('Reconnecting…'); });
      room.onReconnect(() => { setStatus('Online'); lastSent = null; lookDirty = true; sendName(); room.send('snapshot'); });
      room.onLeave(() => {
        if (room !== joined) return;
        room = null;
        clearPeers();
        setServerTime(null);
        setStatus('Solo · reconnecting');
        retry = 3;
      });
      sendName();
      room.send('look', { ...A.look, ...A.worn });
      lastLookSent = performance.now();
      lookDirty = false;
      room.send('snapshot');
    } catch (error) {
      if (generation === attempt) {
        setStatus(/version/i.test(error.message) ? 'Game updated. Refresh this page.' : 'Solo');
        retryQuiet = true;   // later tries stay silent
        retry = 5;
        console.warn('Multiplayer connection failed:', error);
      }
    } finally {
      if (generation === attempt) connecting = false;
    }
  }

  // Closing or reloading the page is leaving; a lost connection keeps the place for 30 s.
  addEventListener('pagehide', () => { room?.leave().catch(() => {}); });
  ctx.on('teleport', () => { teleport = true; });
  ctx.on('marta:shift', () => { teleport = true; });   // a rider goes over to the next station's place in the world
  ctx.on('player:look', () => { lookDirty = true; });
  ctx.on('modeChange', () => { lastSent = null; });
  ctx.on('state', ({ to }) => {
    panel.hidden = !endpoint || to !== 'play';   // the map, inventory, settings and pause menu all run in 'pause': chat stays off them
    if (to === 'title') disconnect();
    else if (to === 'play') connect();
  });

  return {
    update(dt) {
      if (!room && !connecting && ctx.state === 'play' && endpoint) {
        retry -= dt;
        if (retry <= 0) connect();
      }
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
        // modes); y is the rocket's middle
        const rk = a.mode.startsWith('rocket:') ? a.mode.slice(7) : null;
        const pose = { x: a.pos.x, y: Math.min(a.pos.y, 4990) /* the server drops poses over 5000 */, z: a.pos.z, yaw: a.yaw, mode: ctx.marta?.train ? 'veh:marta_' + ctx.marta.train : rk ? 'veh:yjsp_' + rk + (ctx.rockets?.state(rk)?.phase === 'chute' ? '_c' : '') : a.mode === 'stinger' || a.mode === 'streetcar' ? BUS : a.mode === 'ride' ? ride.mode : a.mode };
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
        if (!peer.poses.sample(now, sample)) continue;
        ctx.baja?.peer(sample);   // the Baja course lies only in its racers' world
        // How they moved themselves, between two poses: a train carries its riders without their legs moving.
        const dx = sample.x - peer.raw.x, dy = sample.y - peer.raw.y, dz = sample.z - peer.raw.z;
        const distance = Math.hypot(dx, dy, dz);
        object.position.copy(peer.raw.set(sample.x, sample.y, sample.z));
        object.rotation.y = -sample.yaw;
        ctx.marta?.place(object, sample);
        if (sample.mode !== peer.mode) setForm(peer, sample.mode);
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
      followCar();
      if ((carT -= dt) <= 0) { carT = 0.2; findCar(); }
    },
  };
}
