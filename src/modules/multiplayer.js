import { Client } from '@colyseus/sdk';
import { PoseBuffer } from './pose-buffer.js';

const VERSION = 2;
const INTERVAL = 1 / 15;

export async function init(ctx) {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const endpoint = (local && ctx.params.get('multiplayerServer')) ||
    document.querySelector('meta[name="multiplayer-server"]')?.content ||
    (local ? 'http://localhost:2567' : '');
  const peers = new Map();
  const looks = new Map();
  let room = null;
  let connecting = false;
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

  const panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Campus chat');
  panel.hidden = true;
  panel.style.cssText = 'position:fixed;right:12px;top:60px;z-index:20;width:min(300px,80vw);color:white;font:12px var(--rb-font);pointer-events:auto';
  panel.innerHTML = '<button class="rb-btn" type="button" data-toggle>Campus chat</button> <span data-status role="status">Offline</span><div class="rb-panel" data-chat hidden style="padding:10px"><div data-messages role="log" aria-live="polite" style="height:120px;overflow:auto"></div><form><label>Message <input maxlength="240" aria-label="Message" style="max-width:145px;background:#001a33;color:#fff;border:1px solid #b3a369;padding:7px"></label> <button class="rb-btn" type="submit">Send</button></form></div>';
  (document.querySelector('.rb-root') || document.body).appendChild(panel);
  const status = panel.querySelector('[data-status]');
  const chat = panel.querySelector('[data-chat]');
  const messages = panel.querySelector('[data-messages]');
  const input = panel.querySelector('input');
  const toggle = panel.querySelector('[data-toggle]');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.onclick = () => {
    chat.hidden = !chat.hidden;
    toggle.setAttribute('aria-expanded', String(!chat.hidden));
    if (!chat.hidden) {
      unread = 0;
      toggle.textContent = 'Campus chat';
      input.focus();
    } else {
      ctx.canvas.focus();
    }
  };
  panel.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape' && !chat.hidden) {
      chat.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      ctx.canvas.focus();
      event.preventDefault();
    }
  });
  panel.querySelector('form').onsubmit = (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!room || !message) return;
    const button = panel.querySelector('button[type="submit"]');
    if (button.disabled) return;
    room.send('chat', message);
    input.value = '';
    button.disabled = true;
    setTimeout(() => { button.disabled = false; }, 1000);
  };

  function clearPeers() {
    for (const peer of peers.values()) peer.character.dispose();
    peers.clear();
    looks.clear();
  }

  function receivePose(pose) {
    if (!pose || pose.id === room?.sessionId) return;
    let peer = peers.get(pose.id);
    if (!peer) {
      const character = ctx.characters.make(looks.get(pose.id) || pose.look);
      character.object.name = 'remote-player';
      character.object.userData.playerId = pose.id;
      const bike = ctx.characters.makeBikeMesh();
      bike.visible = false;
      character.object.add(bike);
      ctx.scene.add(character.object);
      character.object.position.set(pose.x, pose.y, pose.z);
      peer = { character, bike, poses: new PoseBuffer(), sample: {}, mode: pose.mode };
      peers.set(pose.id, peer);
    }
    if (peer.poses.add(pose, performance.now()) && pose.teleport) {
      peer.character.object.position.set(pose.x, pose.y, pose.z);
    }
  }

  function disconnect() {
    generation++;
    const current = room;
    room = null;
    connecting = false;
    clearPeers();
    lastSent = null;
    if (current) current.leave().catch(() => {});
    status.textContent = 'Offline';
  }

  async function connect() {
    if (!endpoint || room || connecting) return;
    connecting = true;
    const attempt = ++generation;
    status.textContent = 'Connecting…';
    try {
      const response = await fetch(new URL('/session', endpoint), { cache: 'no-store' });
      if (!response.ok) throw new Error('Session unavailable');
      const { roomId } = await response.json();
      if (!roomId) throw new Error('Session is starting');
      const joined = await new Client(endpoint).joinById(roomId, { version: VERSION });
      if (generation !== attempt) { await joined.leave(); return; }
      room = joined;
      room.reconnection.minUptime = 0;
      status.textContent = 'Connected';
      room.onMessage('snapshot', (players) => { clearPeers(); players.forEach(receivePose); });
      room.onMessage('poses', (poses) => {
        for (const [id, seq, x, y, z, yaw, mode, teleport, look] of poses) {
          receivePose({ id, seq, x, y, z, yaw, mode, teleport, look });
        }
      });
      room.onMessage('look', ({ id, look }) => {
        looks.set(id, look);
        peers.get(id)?.character.setLook(look);
      });
      room.onMessage('left', ({ id }) => { peers.get(id)?.character.dispose(); peers.delete(id); looks.delete(id); });
      room.onMessage('joined', () => { lastSent = null; });
      room.onMessage('chat', ({ id, text }) => {
        const line = document.createElement('div');
        line.textContent = (id === room?.sessionId ? 'You' : 'Player ' + id.slice(-4)) + ': ' + text;
        messages.appendChild(line);
        if (chat.hidden && id !== room?.sessionId) {
          unread++;
          toggle.textContent = 'Campus chat (' + unread + ')';
        }
        while (messages.childElementCount > 50) messages.firstElementChild.remove();
        messages.scrollTop = messages.scrollHeight;
      });
      room.onDrop(() => { status.textContent = 'Reconnecting…'; });
      room.onReconnect(() => { status.textContent = 'Connected'; lastSent = null; lookDirty = true; room.send('snapshot'); });
      room.onLeave(() => {
        if (room !== joined) return;
        room = null;
        clearPeers();
        status.textContent = 'Disconnected. Retrying…';
        retry = 3;
      });
      room.send('look', ctx.avatar.look);
      lastLookSent = performance.now();
      lookDirty = false;
      room.send('snapshot');
    } catch (error) {
      if (generation === attempt) {
        status.textContent = /version/i.test(error.message) ? 'Game updated. Refresh this page.' : 'Unavailable. Retrying…';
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
    panel.hidden = to !== 'play' && to !== 'pause';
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
        const pose = { x: a.pos.x, y: a.pos.y, z: a.pos.z, yaw: a.yaw, mode: a.mode };
        if (!lastSent || teleport || heartbeat >= 2 || Math.hypot(pose.x - lastSent.x, pose.y - lastSent.y, pose.z - lastSent.z) > 0.01 ||
            Math.abs(pose.yaw - lastSent.yaw) > 0.01 || pose.mode !== lastSent.mode) {
          room.send('pose', { ...pose, seq: ++sequence, teleport });
          lastSent = pose;
          heartbeat = 0;
          teleport = false;
        }
      }
      const now = performance.now();
      for (const peer of peers.values()) {
        const object = peer.character.object;
        const sample = peer.sample;
        if (!peer.poses.sample(now, sample)) continue;
        const distance = Math.hypot(sample.x - object.position.x, sample.y - object.position.y, sample.z - object.position.z);
        object.position.set(sample.x, sample.y, sample.z);
        object.rotation.y = -sample.yaw;
        peer.mode = sample.mode;
        peer.bike.visible = peer.mode === 'rocket-bike';
        peer.character.update(dt, Math.min(distance / Math.max(dt, 0.001), 6), false);
        if (peer.mode === 'rocket-bike') { peer.character.landT = 0; peer.character.landK = 1.45; }
      }
    },
  };
}
