// Late for Class: a campus dash from door to door (games-9). Game id late.
// The whistle blows, the schedule names a class, you run to that building's front door before the bell. Half of the
// time left is banked for the next leg; one missed bell ends the day. Ten classes is a full day, then extra credit
// until you are late. Classes 1-3 have a pin, 4-6 a name and an arrow, from 7 on only a hint.
// The schedule is seeded by the calendar day (UTC), so everybody gets the same one and can compare counts. A party's
// round has one of its own, the same for all in it.
// Nothing runs and nothing is drawn while no game is on. ctx.late = { start, state } (tests).

// The doors. Interiors use the same places (landmarks/interiors.js). codes: course-style names for the card.
const B = {
  tower: { name: 'Tech Tower', codes: ['ADVISING', 'DEAN\'S VISIT'], hint: 'Its lit letters lose a T now and then' },
  culc: { name: 'Clough Commons', codes: ['ENGL 1101', 'CHEM 1310'], hint: 'Open all night, with a garden on the roof' },
  sc: { name: 'Student Center', codes: ['LUNCH', 'CLUB MEETING'], hint: 'Food court, bowling lanes and WREK radio' },
  lib: { name: 'Price Gilbert Library', codes: ['STUDY GROUP', 'RESEARCH HELP'], hint: 'Opened in 1953, for people who like quiet' },
  skiles: { name: 'Skiles', codes: ['MATH 1552', 'LMC 3403'], hint: 'Math lives here, by a ginkgo that turns gold' },
  ece: { name: 'Van Leer', codes: ['ECE 2020', 'ECE 2040'], hint: 'A concrete block screen and a brick drum' },
  klaus: { name: 'Klaus', codes: ['CS 3510', 'CS 2200'], hint: 'A long curved front under a white steel visor' },
  howey: { name: 'Howey Physics', codes: ['PHYS 2211', 'PHYS 2212'], hint: 'The place to ask why apples fall' },
  coc: { name: 'College of Computing', codes: ['CS 1331', 'CS 1332'], hint: 'Its Binary Bridge leads to Klaus' },
  crc: { name: 'CRC', codes: ['SWIM CLASS', 'CLIMBING'], hint: 'The 1996 Olympic pool is inside' },
};
// [building, x, z], and the metres on foot to every door before it in the list: shortest walks on a 1 m grid through the
// real collision (walls, trunks, steps), both ways averaged. They are 1.00 to 1.5 times the straight line.
const DOORS = [['tower', 242.2, 258.05], ['culc', 71.2, 49.6], ['culc', 71, -43.6], ['sc', -119.7, 72], ['lib', 166.9, 19.3], ['skiles', 98.7, 86],
  ['ece', 16.9, -113], ['klaus', 75.7, -258.7], ['howey', -107, -282.8], ['coc', -16.4, -268.6], ['crc', -534.3, -88.7]];
const WALK = [[],
  [296], [394, 108], [438, 196, 245], [277, 148, 137, 332], [251, 46, 150, 220, 120], [471, 186, 88, 234, 204, 228],
  [575, 319, 215, 404, 304, 362, 176], [690, 413, 326, 359, 451, 446, 278, 188], [630, 362, 260, 369, 358, 404, 210, 95, 95], [892, 642, 630, 493, 757, 676, 604, 652, 482, 570]];
const walk = (a, b) => (a === b ? 0 : WALK[Math.max(a, b)][Math.min(a, b)]);
const START = { x: -114.5, z: 76, door: 3 }, R = 4;

// seconds for a leg of d metres: the pace asked for rises, and past a full day it passes the 6 m/s sprint
const pace = (n) => (n < 5 ? 4.5 : n < 9 ? 5 : 5.5 + (n - 9) * 0.15);
const legTime = (n, d) => d / pace(n) + 6;

// The door of building `key` nearest on foot to door `from`: { door, d }.
function nearest(key, from) {
  let best = null;
  DOORS.forEach((o, i) => { if (o[0] === key && !(best?.d <= walk(from, i))) best = { door: i, d: walk(from, i) }; });
  return best;
}
// The day's schedule: next(n) -> { key, code }, n = 1, 2, 3 ... in turn. Never a place from the last three, short legs
// first, the far CRC once a day. It plans from the door it would send you to, so which Clough door you use changes nothing.
function schedule(seed) {
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };   // mulberry32
  const recent = [DOORS[START.door][0]];
  let from = START.door, crc = false;
  return (n) => {
    const all = Object.keys(B).filter((k) => !recent.includes(k) && (k !== 'crc' || (!crc && n > 3))).map((key) => ({ key, ...nearest(key, from) }));
    const c = all.filter((o) => o.d > 80 && o.d < (o.key === 'crc' ? 500 : n < 4 ? 260 : 420));
    const o = c.length ? c[Math.floor(rnd() * c.length)] : all.reduce((p, q) => (q.d < p.d ? q : p));
    crc ||= o.key === 'crc';
    from = o.door;
    recent.push(o.key);
    if (recent.length > 3) recent.shift();
    return { key: o.key, code: B[o.key].codes[Math.floor(rnd() * 2)] };
  };
}

export async function init(ctx) {
  const { ui, games: G, look } = ctx, A = ctx.avatar;
  const TITLES = [[14, 'Perfect attendance'], [10, 'Dean\'s List'], [7, 'Front row'], [4, 'Passing'], [0, 'Slept in']];
  const S = { on: false, n: 0, left: 0, run: 0, cls: null, next: null };   // n: the class you run to, 1 first
  const touch = () => ctx.isTouch || ctx.input.state.touch;

  G.register({
    id: 'late', title: 'Late for Class', x: START.x, z: START.z, range: 300, unit: 'classes', medals: { gold: 10, silver: 7, bronze: 4 },
    hint: 'On foot by the Student Center\'s east door',
  });
  G.party({ id: 'late', title: 'Late for Class', unit: 'classes', start: () => start() });
  ctx.interact.add({
    id: 'late:start', pos: new ctx.THREE.Vector3(START.x, ctx.heightAt(START.x, START.z), START.z), r: 2.5, label: 'Check your schedule: Late for Class',
    when: () => A.mode === 'walk' && !ctx.activity, use: () => start(),
  });

  async function start() {
    if (S.on) return;
    if (A.mode !== 'walk') A.setMode('walk');
    if (!(await G.claim('Late for Class', () => end(), { timed: true, party: 'late' }))) return;
    const now = new Date(), day = now.getUTCFullYear() * 400 + now.getUTCMonth() * 32 + now.getUTCDate();
    S.at = G.spot(START.x, START.z, Math.PI / 2);
    G.teleport(S.at.x, S.at.z, Math.PI / 2);
    Object.assign(S, { on: true, n: 0, left: 0, run: 0, cls: null, next: schedule(ctx.party?.playing ? Math.floor(G.rand() * 2 ** 31) : day) });
    ctx.emit('ui:buttons', { owner: 'late', buttons: [{ action: 'transform', hidden: true }, { action: 'slot1', hidden: true }] });
    ui.banner('LATE FOR CLASS', touch() ? 'Push the stick past the ring to sprint.' : 'Be at each door before the bell. Hold Shift to sprint.', 3600);
    G.countdown(4.2, () => { ctx.traditions?.whistle(); assign(START.door); }, 'Be at each door before the bell');
  }

  function assign(from) {   // the next class on the schedule; half of the time left carries over
    G.progress(S.n++);   // the classes made so far
    const c = S.next(S.n), b = B[c.key];
    S.cls = Object.assign(c, nearest(c.key, from));
    S.left = S.left / 2 + legTime(S.n, c.d);
    if (S.n < 4) ctx.markers.set('late:door', { x: DOORS[c.door][1], z: DOORS[c.door][2], label: b.name, color: look.GT.buzz, kind: 'pin' });
    else ctx.markers.delete('late:door');
    ui.banner(c.code, S.n < 7 ? b.name : b.hint, 2600);
    if (S.n === 4) ui.toast('No more pins: follow the arrow.', 3200);
    if (S.n === 7) ui.toast('Hints only from here. The map still helps.', 3200);
    if (S.n === 11) ui.toast('That was a full day. Extra credit!', 3200);
    hud();
  }

  function arrive(door) {
    const bank = Math.floor(S.left / 2);
    S.run += S.cls.d;
    G.sfx.gate();
    if (S.n === 10) { G.sfx.fanfare(); ctx.traditions?.confetti(A.pos.x, A.pos.y + 2.5, A.pos.z); }
    else ui.toast(bank > 0 ? `On time: +${bank} s banked` : 'Just in time', 1800);
    assign(door);
  }

  // why: 'late' (missed the bell), 'foot' (changed mode), 'moved' (teleported away); none: quit, no card
  function end(why) {
    if (!S.on) return;
    S.on = false;
    ctx.markers.delete('late:door');
    ui.panel('late', null);
    ctx.emit('ui:buttons', { owner: 'late', buttons: [] });
    G.release();
    if (!why) return;
    const made = Math.max(0, S.n - 1), full = made >= 10;
    if (full) G.sfx.cheer(); else G.sfx.beep(220, 0.5);
    const missed = S.cls && { k: 'Missed', v: `${S.cls.code}, ${B[S.cls.key].name}` };
    G.finish({
      id: 'late', value: made || null, show: `${made} ${made === 1 ? 'class' : 'classes'}`, retry: start,
      title: why === 'foot' ? 'On foot only' : why === 'moved' ? 'No shortcuts' : full ? 'A full day of classes' : 'You are already late for class',
      lines: [...(missed ? [missed] : []), { k: 'Run', v: `${Math.round(S.run)} m` }, { k: 'Report card', v: TITLES.find((t) => made >= t[0])[1], hi: full }],
    });
  }
  ctx.on('teleport', () => { if (S.on) end('moved'); });

  function hud() {
    const c = S.cls, b = B[c.key], d = DOORS[c.door], low = S.left < 6;
    const where = S.n < 7 ? `<div>${S.n < 4 ? b.name : G.way(b.name, d[1], d[2], look.GT.buzz)}</div>` : `<div style="max-width:190px">${b.hint}</div>`;
    ui.panel('late', `<div class="rb-k">Class ${S.n} · ${c.code}</div><b style="font-size:22px${low ? ';color:#FF8A7A' : ''}">${G.fmt(Math.max(0, S.left))}</b>${where}`);
  }

  let t10 = 0;
  function update(dt) {
    if (!S.on || !G.live) return;
    if (A.mode !== 'walk') { end('foot'); return; }
    if (!S.cls) { A.pos.x = S.at.x; A.pos.z = S.at.z; A.vel.set(0, 0, 0); return; }   // the countdown
    for (let i = 0; i < DOORS.length; i++) {
      const d = DOORS[i];
      if (d[0] === S.cls.key && Math.hypot(A.pos.x - d[1], A.pos.z - d[2]) < R) { arrive(i); return; }
    }
    const was = Math.ceil(S.left);
    S.left -= dt;
    if (S.left <= 0) { end('late'); return; }
    if (S.left < 5 && Math.ceil(S.left) !== was) G.sfx.beep(660);
    if ((t10 += dt) > 0.1) { t10 = 0; hud(); }
  }

  ctx.late = { start, state: () => ({ ...S, next: undefined, door: S.cls && DOORS[S.cls.door] }), schedule, nearest, legTime, DOORS };
  return { update };
}
