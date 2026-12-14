// ctx.games: what every minigame shares. Loads before traditions, dining_wars and the game modules, which build on it.
//
//   init():   G.register({ id, title, x, z, range, unit, pin, hint, medals, lowerIsBetter, when, map })
//   start():  if (!(await G.claim('Pi Mile', () => end('stop'), { timed: true }))) return;   // asks to quit a running one
//             G.teleport(x, z, yaw); G.countdown(4.2, () => { ... }, 'one line of rules');
//   update(): while (G.counting > 0) hold the player still; then run the clock
//   end:      G.finish({ id, title: '2nd of 6', value: 178.2, lines: [{ k: 'Place', v: '2nd' }], retry: start });   // also releases
//
// register  x, z, title: the start, as the map pins it. pin: map label (default: title). hint: how to start, one line.
//           range: metres within which the start also gets a marker, while nothing runs and when() holds (default: on foot).
//           unit: 's' shows 2:53.3, anything else '43 hits'. medals { gold, silver, bronze } in the same unit.
//           key: an own marker id (default 'game:<id>'). pins: further starts [{ x, z, pin }].
// claim     (name, stop, opts) -> Promise(bool). opts land on ctx.activity beside { name, stop }:
//             timed: speed boosts (see perk) do nothing until release; allow: avatar modes the hotbar may switch to meanwhile;
//             maxSpeed: m/s cap while not on foot (carrying the T, the bike in Dining Wars);
//             still: your own figure only waits: no scan over the picture; hands: the right hand's keys act (input.js, HANDS);
//             room: played in the room (interiors.js) of this key: standing in it is nothing to quit, and you are in it again after.
//           stop() must end the game without a card: the pause menu's Quit row and the touch X call it.
// countdown (n, onGo, sub): 3-2-1-GO banners over the last 3 s, then onGo(). release() cancels it.
// finish    (opts, over what was registered): saves best / medal / plays under 'games', then shows ctx.ui.results;
//           the card's Retry button calls retry. Lost: value null (or left out) and the reason in title or lines.
//           show: card text for value; medal (0-3), next and best (false: no badge): set by the game instead of worked out.
//           Returns { medal, isNew }. Medals: 0 none, 1 bronze, 2 silver, 3 gold.
// perk      (mul, seconds) -> an avatar.buffs entry that counts as 1 while a timed game runs.
// path, at  a course: path([[x, z, name?, gateRadius?], ...], gap) and the point { x, z, dx, dz } at distance s on it.
// targets   'gold 2:53.3': the next medal to win, for start prompts (a label getter: it changes).
// way       (name, x, z, color) -> HTML for a HUD panel: an arrow turned to the place as the camera sees it, name, metres.
// party     ({ id, title, start, unit, lowerIsBetter, live, teams, options }): the game can be played together; the fields are in
//           party.js. Then: claim(..., { party: id }) asks "solo or party?" while others are online. In start() take the place
//           from spot(x, z, yaw[, gap]) (side by side) and chance from rand() (the same for everyone); call progress(v) as it
//           goes on; and let the clock run while `live` (the round does not wait for one player's pause menu).
// sfx       beep, gate, fanfare, cheer. More in ctx.traditions: setGates, confetti, whistle.
// Emits 'games:finish' { id, value, medal, isNew }.
export async function init(ctx) {
  const { ui, audio, input } = ctx, A = ctx.avatar, col = ctx.collide;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fmt = (t) => `${Math.floor(t / 60)}:${(Math.floor(t * 10 + 1e-6) / 10 % 60).toFixed(1).padStart(4, '0')}`;
  const games = new Map(), parties = new Map(), MEDAL = ['', 'bronze', 'silver', 'gold'];

  // ---------------------------------------------------------------- saved results
  // First load: the bests kept by traditions.js and dining_wars.js before this file existed. The races were easier then
  // (boosts on, standing all the way, a straight line with the T): their times are kept as `old`, shown but not raced.
  const S = ctx.save.get('games', null) || (() => {
    const t = ctx.save.get('traditions', null) || {}, d = ctx.save.get('dining', null) || {}, o = {};
    if (t.cake > 0) o.cake = { best: null, medal: 0, plays: 1, old: t.cake };
    if (t.mini > 0) o.mini = { best: null, medal: 0, plays: 1, old: t.mini };
    if (t.tCount > 0) o.stealT = { best: null, medal: 0, plays: t.tCount, old: t.tBest };
    if (d.rounds > 0) o.dining = { best: d.best || 0, medal: d.wins > 0 ? 2 : 0, plays: d.rounds };   // it was Sophomore only: silver
    return o;
  })();
  // v 1 carried those times over as bests. What nobody can run under today's rules goes to `old`, once.
  if (S.v !== 2) {
    for (const [id, floor] of [['cake', 168], ['mini', 278]]) { const s = S[id]; if (s?.best && s.best < floor) { s.old = s.best; s.best = null; } }
    S.v = 2;
    ctx.save.set('games', S);
  }
  const medalOf = (v, g) => {
    if (v == null || !g?.medals) return 0;
    for (let m = 3; m > 0; m--) if (g.lowerIsBetter ? v <= g.medals[MEDAL[m]] : v >= g.medals[MEDAL[m]]) return m;
    return 0;
  };
  const show = (v, unit) => (unit === 's' ? fmt(v) : `${v}${unit ? ` ${unit}` : ''}`);
  function get(id) {
    const s = { best: null, medal: 0, plays: 0, ...S[id] };
    s.medal = Math.max(s.medal, medalOf(s.best, games.get(id)));
    return s;
  }
  const targets = (id) => { const g = games.get(id), m = MEDAL[Math.min(3, get(id).medal + 1)]; return `${m} ${show(g.medals[m], g.unit)}`; };
  function finish(opts) {
    const g = { ...games.get(opts.id), ...opts }, { id, value, unit } = g, done = value != null;
    const s = S[id] = { best: null, medal: 0, plays: 0, ...S[id] };
    const isNew = value > 0 && (s.best == null || (g.lowerIsBetter ? value < s.best : value > s.best));
    const medal = g.medal ?? (done ? medalOf(value, g) : 0);
    let next = g.next;
    if (next === undefined && g.medals && medal < 3) {
      const m = MEDAL[medal + 1], need = g.medals[m], gap = Math.abs(value - need);
      next = `${m[0].toUpperCase()}${m.slice(1)} needs ${show(need, unit)}${done ? `, you were ${unit === 's' ? `${Math.max(0.1, gap).toFixed(1)} s` : Math.ceil(gap)} off` : ''}`;
    }
    s.plays++;
    s.medal = Math.max(s.medal, medal);
    if (isNew) s.best = +value.toFixed(2);
    ctx.save.set('games', S);
    release();
    const name = games.get(id)?.title || g.title, party = ctx.party?.finish(done ? value : null);
    ui.results({
      kicker: `${name} · result`, title: g.title, value: g.show ?? (done ? show(value, unit) : null), medal, next,
      lines: s.old ? [...g.lines, { k: 'Old rules record', v: show(s.old, unit) }] : g.lines,
      best: g.best ?? (isNew || (s.best == null ? null : show(s.best, unit))), again: g.retry && !(party && ctx.party.mine?.members.length > 1) ? 'Retry' : false, map: g.x == null ? null : { x: g.x, z: g.z, name },
    }).then((v) => { if (v === 'again') { again = true; g.retry(); again = false; } });
    ctx.emit('games:finish', { id, value, medal, isNew });
    return { medal, isNew };
  }

  // ---------------------------------------------------------------- one activity at a time, its countdown and its perks
  let act = null, cd = null, again = false;   // again: a retry, so no question about a party
  async function claim(name, stop, opts) {
    if (opts?.party && !again && ctx.party && !ctx.party.starting && !(await ctx.party.ask(opts.party))) return false;
    const cur = ctx.activity;
    if (cur && cur.name !== name && !(opts?.room && cur === ctx.interiors?.visit && ctx.inside.key === opts.room)) {
      if (!ctx.party?.starting && !(await ui.choose(`${cur.quit || `Quit ${cur.name}`}?`, [{ label: `Quit and start ${name}`, value: true }]))) return false;   // a party's round waits for nobody: all that can be left is a visit to another room
      try { cur.stop(); } catch (e) { ctx.report('games', e); }
    }
    if (opts?.timed && [...A.buffs.values()].some((b) => b.perk && b.until > ctx.time)) ui.toast('Speed boosts are off during this game.', 2600);
    act = ctx.activity = { name, stop, ...opts };
    input.state.keys = opts?.hands ? input.HANDS : null;
    return true;
  }
  function release() {
    if (ctx.activity === act) ctx.activity = ctx.interiors?.visit || null;
    input.state.keys = null;
    act = cd = null;
  }
  function countdown(n, onGo, sub = '') { cd = { t: n, last: 0, go: onGo, sub, at: ctx.party?.playing ? performance.now() + n * 1000 : 0 }; }   // a party: real time, so a slow frame does not delay one player's GO
  function countTick(dt) {
    const c = cd, n = Math.ceil(c.t = c.at ? (c.at - performance.now()) / 1000 : c.t - dt);
    if (n !== c.last && n <= 3) {
      if (n > 0) { ui.banner(String(n), c.sub, 1100); sfx.beep(660); } else { ui.banner('GO!', c.sub, 1500); sfx.beep(1320, 0.3); }
    }
    c.last = n;
    if (c.t <= 0) { cd = null; c.go?.(); }
  }
  // ---------------------------------------------------------------- parties (src/modules/party.js)
  // A party's round goes on under this player's pause menu or map, unless nobody else is in it.
  const live = () => ctx.state === 'play' || (ctx.state === 'pause' && !!ctx.party?.playing && ctx.party.mine?.members.length > 1);
  let seeded = 0;
  function rand() {   // mulberry32: the same numbers for everyone in a party's round
    if (!ctx.party?.playing) return Math.random();
    seeded = (seeded + 0x6D2B79F5) | 0;
    let t = Math.imul(seeded ^ (seeded >>> 15), 1 | seeded);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // A start place beside the others': every second player right, then left, 1 m apart, where there is room.
  function spot(x, z, yaw, gap = 1) {
    const n = ctx.party?.playing ? ctx.party.slot : 0, d = Math.ceil(n / 2) * (n % 2 ? 1 : -1) * gap;
    const at = { x: x + Math.cos(yaw) * d, z: z + Math.sin(yaw) * d }, y = col.groundAt(x, z, ctx.heightAt(x, z) + 1);
    return d && (col.segmentHit(x, y + 1, z, at.x, y + 1, at.z) < 1 || Math.abs(col.groundAt(at.x, at.z, y + 1) - y) > 0.5) ? { x, z } : at;
  }

  const perk = (mul, secs) => ({ perk: true, get speedMul() { return ctx.activity?.timed ? 1 : mul; }, until: ctx.time + secs });

  function teleport(x, z, yaw, y) {
    A.pos.set(x, y ?? col.groundAt(x, z, ctx.heightAt(x, z) + 1), z);
    A.vel.set(0, 0, 0);
    A.yaw = A.camYaw = yaw;
    ctx.emit('teleport', { x, z });
  }
  // activity.maxSpeed: the mode has moved A.pos already, so take the part of the step over the cap back
  const prev = { x: A.pos.x, z: A.pos.z };
  ctx.on('teleport', () => { prev.x = A.pos.x; prev.z = A.pos.z; });
  function capSpeed(cap, dt) {
    const dx = A.pos.x - prev.x, dz = A.pos.z - prev.z, d = Math.hypot(dx, dz), v = Math.hypot(A.vel.x, A.vel.z);
    if (d > cap * dt) { A.pos.x = prev.x + (dx / d) * cap * dt; A.pos.z = prev.z + (dz / d) * cap * dt; }
    if (v > cap) { A.vel.x *= cap / v; A.vel.z *= cap / v; }
  }

  // ---------------------------------------------------------------- courses
  function path(pts, gap, r = 11) {
    const L = [0];
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const gates = [0];   // checkpoints: points with a name or a radius, plus one every `gap` metres or so
    for (let i = 1; i < pts.length; i++) if (pts[i][2] || pts[i][3] || i === pts.length - 1 || L[i] - L[gates[gates.length - 1]] >= gap) gates.push(i);
    if (pts[pts.length - 1][0] === pts[0][0] && pts[pts.length - 1][1] === pts[0][1]) gates.pop();   // closed loop: the start is the finish
    return { pts, L, len: L[L.length - 1], gates: gates.map((i) => ({ i, x: pts[i][0], z: pts[i][1], s: L[i], name: pts[i][2] || '', r: pts[i][3] || r })) };
  }
  function at(P, s, o) {   // point and unit direction at distance s along a path, into o
    s = clamp(s, 0, P.len);
    let lo = 0, hi = P.L.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P.L[mid] <= s) lo = mid; else hi = mid; }
    const a = P.pts[lo], b = P.pts[hi], l = P.L[hi] - P.L[lo] || 1, t = (s - P.L[lo]) / l;
    o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; o.dx = (b[0] - a[0]) / l; o.dz = (b[1] - a[1]) / l;
    return o;
  }

  const way = (name, x, z, color) => `<i style="display:inline-block;font-style:normal;color:${color};transform:rotate(${Math.round((Math.atan2(x - A.pos.x, A.pos.z - z) - A.camYaw) * 57.3)}deg)">▲</i> ${name} ${Math.round(Math.hypot(x - A.pos.x, z - A.pos.z))} m`;

  const sfx = {
    beep(f = 660, dur = 0.14) { audio.tone({ type: 'square', f, dur, gain: 0.06, attack: 0.005 }); },
    gate() { audio.tone({ type: 'sine', f: 880, f1: 1320, dur: 0.14, gain: 0.07, attack: 0.005 }); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => audio.tone({ type: 'triangle', f, dur: 0.34, gain: 0.08, attack: 0.01, at: i * 0.12 })); },
    cheer() {
      audio.noise({ dur: 2.6, gain: 0.07, filter: 'bandpass', f: 1100, q: 0.6, attack: 0.25 });
      for (let i = 0; i < 5; i++) audio.tone({ type: 'triangle', f: 500 + Math.random() * 300, f1: 900 + Math.random() * 400, dur: 0.5, gain: 0.02, attack: 0.05, at: Math.random() * 1.2 });
    },
  };

  // ---------------------------------------------------------------- the touch X by the minimap: quits the running game
  const css = document.createElement('style');
  css.textContent = `.rb-gquit { position: fixed; right: calc(var(--te) + 94px); top: calc(var(--tt) + 106px); z-index: 21; width: 44px; height: 44px; padding: 0; color: #fff;
  background: rgba(0,48,87,.86); border: 1px solid #B3A369; font: 700 18px/1 var(--rb-font, ui-monospace, monospace); touch-action: manipulation; }
@media (min-width: 761px), (orientation: landscape) { .rb-gquit { top: calc(var(--tt) + 53px); right: calc(var(--te) + 144px); } }`;
  const quit = document.createElement('button');
  quit.type = 'button'; quit.className = 'rb-gquit'; quit.textContent = '✕'; quit.hidden = true;
  quit.onclick = () => {
    const cur = act;
    if (cur) ui.choose(`${cur.quit || `Quit ${cur.name}`}?`, [{ label: cur.quit || 'Quit the game', value: true }]).then((ok) => { if (ok && act === cur) cur.stop(); });
  };
  document.head.appendChild(css);
  document.body.appendChild(quit);

  // Pause > Customize during a game: the character editor has its own camera, so the game's ctx.camOverride steps aside
  let cam = null;
  ctx.on('state', ({ from, to }) => {
    if (to === 'editor' && act) { cam = ctx.camOverride; ctx.camOverride = null; }
    if (from === 'editor' && cam) { if (act) ctx.camOverride = cam; cam = null; }
  });

  // ---------------------------------------------------------------- frame
  function startMarks() {
    for (const g of games.values()) {
      if (!g.range) continue;
      const k = g.key || `game:${g.id}`, on = !ctx.activity && (g.when ? g.when() : A.mode === 'walk') && Math.hypot(A.pos.x - g.x, A.pos.z - g.z) < g.range;
      if (!on) ctx.markers.delete(k);
      else if (!ctx.markers.has(k)) ctx.markers.set(k, { x: g.x, z: g.z, y: g.y, label: g.pin || g.title, color: ctx.look.GT.gold, kind: 'pin' });
    }
  }
  let t2 = 0;
  function update(dt) {
    const play = live(), hide = !(ctx.state === 'play' && act && (ctx.isTouch || input.state.touch));
    if (quit.hidden !== hide) { quit.hidden = hide; if (act) quit.setAttribute('aria-label', act.quit || `Quit ${act.name}`); }
    if (play && cd) countTick(dt);
    if (play && act?.maxSpeed && A.mode !== 'walk') capSpeed(act.maxSpeed, dt);
    prev.x = A.pos.x; prev.z = A.pos.z;
    if ((t2 += dt) > 0.5) {
      t2 = 0; startMarks();
      if (ctx.interact.current) ui.prompt(ctx.interact.current.label);   // interact shows a label once; some follow the car, the clock or the next medal
    }
  }

  ctx.games = {
    claim, release, countdown, fmt, finish, get, perk, teleport, path, at, sfx, targets, way,
    get counting() { return cd ? cd.t : 0; },
    register(g) { games.set(g.id, g); return g; },
    parties, party(d) { parties.set(d.id, { ...d, start: (o) => { seeded = o.seed | 0; return d.start(o); } }); },
    progress(v) { ctx.party?.progress(v); }, get live() { return live(); }, rand, spot,
    list: () => [...games.values()],
  };
  return { update };
}
