import * as THREE from 'three';
import { PoseBuffer } from './pose-buffer.js';

const VERSION = 3;
const INTERVAL = 1 / 15;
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
  let lookDirty = true;
  let lastLookSent = 0;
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
  const nameOf = (id) => names.get(id) || 'Player ' + id.slice(-4);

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
    .rb-mp.on .rb-mp-dot { background: var(--rb-buzz); }
    .rb-mp [data-chat] { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; padding: 12px; background: #01203d; max-height: calc(100dvh / var(--ui) - var(--mp-top) - 58px - var(--sat, 0px) - var(--sab, 0px)); box-sizing: border-box; }
    .rb-mp [data-chat][hidden] { display: none; }
    .rb-mp [data-messages] { flex: 0 1 132px; min-height: 40px; height: 132px; overflow: auto; overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }
    .rb-mp [data-messages]:empty::before { content: 'No messages yet. Say hi to everyone on campus.'; color: var(--rb-t2); }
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

  // Other players' forms: one lazily built prototype per mode from the owning module, cloned per player (shared
  // geometry and material). userData.seat = [pelvis height, z] keeps the rider visible on it; no seat hides the walker.
  const forms = new Map();
  function makeForm(mode) {
    if (!forms.has(mode)) {
      let o = null;
      try {
        if (mode === 'buzz') o = ctx.buzz?.makeVisual?.();
        else if (mode === 'wreck') o = ctx.wreck?.makeVisual?.();
        else if (mode === 'trike') o = ctx.traditions?.makeTrike?.();
        else if (mode === 'rocket-bike' && ctx.characters.makeBikeMesh) { o = ctx.characters.makeBikeMesh(); o.userData.seat = [0.9, 0.15]; }
        else if (mode.startsWith('veh:yjsp_')) o = ctx.rockets?.makeVisual?.(mode.slice(9));   // YJSP rockets (see pose below)
        else if (mode.startsWith('veh:')) o = ctx.teamVehicles?.makeVisual?.(mode.slice(4));
        if (o) {
          o.traverse((m) => m.layers.set(0));   // a clone keeps the shadow layer but is no registered caster: drawn there with its own material, a feedback loop
          const top = new THREE.Box3().setFromObject(o).max.y;
          o.userData.tagY ??= Math.max(top, o.userData.seat ? o.userData.seat[0] + 0.85 : 0) + 0.4;
        }
      } catch (error) { ctx.report('multiplayer form ' + mode, error); o = null; }
      forms.set(mode, o);
    }
    return forms.get(mode)?.clone() || null;
  }
  ctx.vehicles = { make: makeForm };

  // Nametag: a canvas sprite above the head, drawn on top of the world, constant size on screen.
  function makeTag(text) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 48;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false }));
    sprite.scale.set(0.16, 0.03, 1);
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
  panel.innerHTML = `<div class="rb-mp-bar"><button class="rb-btn" type="button" data-toggle aria-expanded="false">Campus chat</button><i class="rb-mp-dot"></i><span data-status role="status"></span><span data-online></span></div>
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
  const setOnline = (n) => { online.textContent = n > 0 ? '\u00a0· ' + n + ' here' : ''; };
  const toggle = panel.querySelector('[data-toggle]');
  let relock = false;   // the mouse was captured when the chat opened: capture it again after
  function setChat(open) {
    if (chat.hidden !== open) return;
    chat.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('rb-mp-open', open);
    if (open) {
      unread = 0;
      toggle.textContent = 'Campus chat';
      relock = ctx.input.state.locked;
      (input.disabled ? toggle : input).focus();
      ctx.input.exitLock();
    } else {
      ctx.canvas.focus();
      if (relock && ctx.state === 'play') ctx.input.requestLock();
    }
  }
  toggle.onclick = () => setChat(chat.hidden);
  // Freeing the mouse to type is not a pause (main.js listens after this module).
  document.addEventListener('pointerlockchange', (e) => { if (!document.pointerLockElement && panel.contains(document.activeElement)) e.stopImmediatePropagation(); });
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
  }

  function setForm(peer, mode) {
    peer.mode = mode;
    peer.form?.removeFromParent();
    peer.form = makeForm(mode);
    if (peer.form) peer.root.add(peer.form);
    const seat = peer.form?.userData.seat;
    peer.character.object.visible = !peer.form || !!seat;
    if (!seat) peer.character.object.position.set(0, 0, 0);
    peer.tag.position.y = peer.form ? peer.form.userData.tagY : 2.15;
  }

  function clearPeers() {
    for (const peer of peers.values()) dropPeer(peer);
    peers.clear();
    looks.clear();
    names.clear();
    setOnline(0);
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
      root.add(character.object, tag);
      ctx.scene.add(root);
      root.position.set(pose.x, pose.y, pose.z);
      peer = { root, character, tag, form: null, poses: new PoseBuffer(), sample: {}, mode: 'walk' };
      peers.set(pose.id, peer);
      setForm(peer, pose.mode);
    }
    if (peer.poses.add(pose, performance.now()) && pose.teleport) {
      peer.root.position.set(pose.x, pose.y, pose.z);
    }
  }

  function disconnect() {
    generation++;
    const current = room;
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
      const joined = await new Client(endpoint).joinById(roomId, { version: VERSION });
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
        for (const [id, seq, x, y, z, yaw, mode, teleport, look] of poses) {
          receivePose({ id, seq, x, y, z, yaw, mode, teleport, look });
        }
      });
      room.onMessage('look', ({ id, look }) => {
        looks.set(id, look);
        peers.get(id)?.character.setLook(look);
      });
      room.onMessage('left', ({ id }) => { const p = peers.get(id); if (p) dropPeer(p); peers.delete(id); looks.delete(id); names.delete(id); });
      room.onMessage('joined', () => { lastSent = null; });
      room.onMessage('chat', ({ id, name, text }) => {
        if (name && id !== room?.sessionId) names.set(id, name);
        const line = document.createElement('div');
        line.textContent = (id === room?.sessionId ? 'You' : nameOf(id)) + ': ' + text;
        messages.appendChild(line);
        if (chat.hidden && id !== room?.sessionId) {
          unread++;
          toggle.textContent = 'Campus chat (' + unread + ')';
        }
        while (messages.childElementCount > 50) messages.firstElementChild.remove();
        messages.scrollTop = messages.scrollHeight;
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
      room.send('look', ctx.avatar.look);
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

  ctx.on('teleport', () => { teleport = true; });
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
        room.send('look', ctx.avatar.look);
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
        const pose = { x: a.pos.x, y: a.pos.y, z: a.pos.z, yaw: a.yaw, mode: rk ? 'veh:yjsp_' + rk + (ctx.rockets?.state(rk)?.phase === 'chute' ? '_c' : '') : a.mode };
        if (!lastSent || teleport || heartbeat >= 2 || Math.hypot(pose.x - lastSent.x, pose.y - lastSent.y, pose.z - lastSent.z) > 0.01 ||
            Math.abs(pose.yaw - lastSent.yaw) > 0.01 || pose.mode !== lastSent.mode) {
          room.send('pose', { ...pose, seq: ++sequence, teleport });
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
        const dx = sample.x - object.position.x, dy = sample.y - object.position.y, dz = sample.z - object.position.z;
        const distance = Math.hypot(dx, dy, dz);
        object.position.set(sample.x, sample.y, sample.z);
        object.rotation.y = -sample.yaw;
        if (sample.mode !== peer.mode) setForm(peer, sample.mode);
        if (peer.form?.userData.rocket) {   // poses carry no pitch: point the nose along fast motion, upright when slow or under the chute
          const tilt = !peer.form.userData.chute && distance / Math.max(dt, 0.001) > 12 ? Math.atan2(dy, Math.hypot(dx, dz)) : Math.PI / 2;
          peer.elev = (peer.elev ?? Math.PI / 2) + (tilt - (peer.elev ?? Math.PI / 2)) * Math.min(1, 6 * dt);
          peer.form.rotation.x = peer.elev - Math.PI / 2;
        }
        const seat = peer.form?.userData.seat, character = peer.character;
        character.update(dt, seat ? (distance > 0.002 ? 1 : 0) : Math.min(distance / Math.max(dt, 0.001), 6), false);
        if (seat) {
          character.landT = 0; character.landK = 1.45;
          character.object.position.set(0, seat[0] - character.pelvisY, seat[1]);
        }
      }
    },
  };
}
