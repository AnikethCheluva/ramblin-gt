import { Room } from '@colyseus/core';
import { randomBytes } from 'node:crypto';

export const PROTOCOL_VERSION = 3;
export const CREATION_KEY = randomBytes(32).toString('hex');
const LOOK_KEYS = ['skin', 'hairStyle', 'hairColor', 'top', 'topColor', 'bottom', 'bottomColor', 'shoes', 'hat'];
// Player names: 1-20 printable characters, no control characters.
export function cleanName(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
}
const VALID_MODES = new Set(['walk', 'rocket-bike', 'wreck', 'buzz', 'trike']);
const validMode = (mode) => VALID_MODES.has(mode) || (typeof mode === 'string' && /^veh:[a-z0-9_]{1,24}$/.test(mode));
// The shared clock: every player sees this hour. Same start and 'Normal' speed as the client (src/main.js, ui.js).
export const DAY = { start: 16.5, rate: 1 / 180 };   // rate: game hours per real second
export const hourAt = (elapsedMs) => (DAY.start + (elapsedMs / 1000) * DAY.rate) % 24;

export function validPose(pose, previousSequence = -1) {
  return pose && Number.isSafeInteger(pose.seq) && pose.seq > previousSequence &&
    ['x', 'y', 'z', 'yaw'].every((key) => Number.isFinite(pose[key])) &&
    Math.abs(pose.x) <= 20000 && Math.abs(pose.z) <= 20000 &&
    Math.abs(pose.y) <= 5000 && Math.abs(pose.yaw) <= 10000 &&
    validMode(pose.mode) && typeof pose.teleport === 'boolean';
}

export class CampusRoom extends Room {
  maxClients = 40;
  autoDispose = false;
  players = new Map();
  pendingPoses = new Map();

  onCreate(options) {
    if (options.creationKey !== CREATION_KEY) throw new Error('This server has one shared campus.');
    this.epoch = Date.now();
    this.clock.setInterval(() => this.broadcast('time', this.time()), 10000);
    this.clock.setInterval(() => {
      if (!this.pendingPoses.size) return;
      const poses = [];
      for (const pose of this.pendingPoses.values()) {
        const packed = [pose.id, pose.seq, pose.x, pose.y, pose.z, pose.yaw, pose.mode, pose.teleport];
        if (pose.look) packed.push(pose.look);
        poses.push(packed);
      }
      this.broadcast('poses', poses);
      this.pendingPoses.clear();
    }, 1000 / 30);
    this.onMessage('look', (client, value) => {
      const player = this.players.get(client.sessionId);
      const now = Date.now();
      if (!player || now - player.lastLook < 100 || !value || typeof value !== 'object' ||
          LOOK_KEYS.some((key) => typeof value[key] !== 'string' || value[key].length > 30)) return;
      player.lastLook = now;
      const look = Object.fromEntries(LOOK_KEYS.map((key) => [key, value[key]]));
      player.look = look;
      const pending = this.pendingPoses.get(client.sessionId);
      if (pending?.look) pending.look = look;
      this.broadcast('look', { id: client.sessionId, look }, { except: client });
    });
    this.onMessage('name', (client, value) => {
      const player = this.players.get(client.sessionId);
      const name = cleanName(value);
      const now = Date.now();
      if (!player || !name || name === player.name || now - player.lastName < 1000) return;
      player.lastName = now;
      player.name = name;
      this.broadcast('name', { id: client.sessionId, name });
    });
    this.onMessage('chat', (client, value) => {
      const player = this.players.get(client.sessionId);
      const now = Date.now();
      if (!player || typeof value !== 'string' || now - player.lastChat < 1000) return;
      const text = value.trim().slice(0, 240);
      if (!text) return;
      player.lastChat = now;
      this.broadcast('chat', { id: client.sessionId, text, ...(player.name ? { name: player.name } : {}) });
    });
    this.onMessage('snapshot', (client) => this.sendSnapshot(client));
    this.onMessage('pose', (client, pose) => {
      const player = this.players.get(client.sessionId);
      const now = Date.now();
      if (!player || !validPose(pose, player.pose?.seq) || now - player.lastUpdate < 40) return;
      const isFirstPose = !player.pose;
      player.lastUpdate = now;
      player.pose = { seq: pose.seq, x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, mode: pose.mode, teleport: pose.teleport };
      const previous = this.pendingPoses.get(client.sessionId);
      this.pendingPoses.set(client.sessionId, {
        id: client.sessionId, ...player.pose,
        teleport: player.pose.teleport || !!previous?.teleport,
        ...((isFirstPose && player.look) || previous?.look ? { look: previous?.look || player.look } : {}),
      });
    });
  }

  onAuth(client, options) {
    if (options.version !== PROTOCOL_VERSION) throw new Error('Game version changed. Refresh the page.');
    return true;
  }

  onJoin(client) {
    this.players.set(client.sessionId, { pose: null, look: null, name: '', lastUpdate: 0, lastChat: 0, lastLook: 0, lastName: 0 });
    this.sendSnapshot(client);
    this.broadcast('joined', { id: client.sessionId }, { except: client });
    this.broadcastCount();
  }

  async onDrop(client) {
    try {
      await this.allowReconnection(client, 30);
    } catch {
      this.removePlayer(client);
    }
  }

  onReconnect(client) {
    this.sendSnapshot(client);
    this.broadcastCount();
  }

  time() {
    return { hour: hourAt(Date.now() - this.epoch), rate: DAY.rate };
  }

  broadcastCount() {
    this.broadcast('online', this.players.size);
  }

  sendSnapshot(client) {
    client.send('snapshot', [...this.players].filter(([id, player]) => id !== client.sessionId && player.pose)
      .map(([id, player]) => ({ id, ...player.pose, ...(player.look ? { look: player.look } : {}), ...(player.name ? { name: player.name } : {}) })));
    client.send('online', this.players.size);
    client.send('time', this.time());
  }

  onLeave(client) {
    this.removePlayer(client);
  }

  removePlayer(client) {
    this.pendingPoses.delete(client.sessionId);
    if (this.players.delete(client.sessionId)) {
      this.broadcast('left', { id: client.sessionId });
      this.broadcastCount();
    }
  }
}
