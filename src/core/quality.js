// Graphics settings: the presets, what the player chose by hand, and what Auto does where the game runs badly.
// Everything here is plain numbers (test/quality.test.js); main.js applies the result as ctx.quality.

export const presets = (touch) => ({
  low: { name: 'low', dpr: touch ? 1.5 : 1, maxPixels: 1.0e6, shadowSize: 1024, shadowHalf: 120, shadowEvery: 3, detail: 0.45, trees: 'simple' },
  medium: { name: 'medium', dpr: 2, maxPixels: touch ? 1.6e6 : 2.3e6, shadowSize: 2048, shadowHalf: 170, shadowEvery: 2, detail: 0.7, trees: 'full' },
  high: { name: 'high', dpr: 2, maxPixels: touch ? 2.0e6 : 3.7e6, shadowSize: touch ? 2048 : 4096, shadowHalf: 230, shadowEvery: touch ? 2 : 1, detail: 1.0, trees: 'full' },
});
const RANK = ['low', 'medium', 'high'];
// The rows in Settings and what each can be set to by hand. Anything else means 'auto'.
export const ROWS = { quality: RANK, trees: ['full', 'simple'], people: ['on', 'off'], traffic: ['on', 'off'], shadows: ['full', 'simple', 'off'], sharp: ['1', '0.75', '0.5'] };

// What Auto takes away where the game is not playable, one after the other, each on top of those before it.
export const STEPS = [{}, { sharp: 0.87 }, { sharp: 0.75 }, { shadows: 'simple' }, { trees: 'simple' }, { quality: 'medium' }, { quality: 'low' }, { traffic: 'off' }, { people: 'off' }];
const PRESET_STEP = 5;   // from here on the preset itself is lower

// hand: the rows set by hand. start: the preset Auto begins with on this device. step: how many of STEPS are taken.
export function resolve(P, hand, start, step = 0) {
  const byHand = (k) => ROWS[k].includes(hand[k]), w = { quality: start, sharp: 1, people: 'on', traffic: 'on' };
  if (byHand('quality')) w.quality = hand.quality;
  else for (const s of STEPS.slice(1, step + 1)) if (!s.quality || RANK.indexOf(s.quality) < RANK.indexOf(w.quality)) Object.assign(w, s);
  for (const k in ROWS) if (k !== 'quality' && byHand(k)) w[k] = hand[k];
  const { high, low } = P, q = { ...P[w.quality] }, sh = { full: high, simple: low, off: { ...low, shadowSize: 0 } }[w.shadows];
  if (sh) Object.assign(q, { shadowSize: sh.shadowSize, shadowHalf: sh.shadowHalf, shadowEvery: sh.shadowEvery });
  if (w.sharp === '1') Object.assign(q, { dpr: high.dpr, maxPixels: high.maxPixels });   // by hand: the full picture, whatever the preset
  const top = byHand('sharp') ? q : high;   // 75 % and 50 % by hand are a share of what the preset shows, so never more than it does
  return Object.assign(q, {
    auto: !byHand('quality'), trees: w.trees || q.trees, people: w.people === 'on', traffic: w.traffic === 'on',
    sharp: +w.sharp, top: { dpr: top.dpr, maxPixels: top.maxPixels },
  });
}
// Canvas pixels per CSS pixel. A lower preset never draws more pixels than the steps before it did.
export function pixelRatio(q, w, h, dpr) {
  const most = (p) => Math.min(dpr, p.dpr, Math.sqrt(p.maxPixels / (w * h)));
  return Math.max(0.5, Math.min(most(q), most(q.top) * q.sharp));
}
// The STEPS that change anything here: none where the preset was chosen, none of the rows set by hand.
export function ladder(P, hand, start) {
  const look = (i) => JSON.stringify(resolve(P, hand, start, i)), out = [0];
  for (let i = 1; i < STEPS.length; i++) if (look(i) !== look(out.at(-1))) out.push(i);
  return out;
}

// The best preset this device can hold: High on every computer; phones by their memory and graphics limits, and where
// the browser does not say (iPhones), by their screen: 844 points is an iPhone 12.
export function startPreset({ touch, memory, texture = 16384, screen = [0, 0] }) {
  if (!touch) return 'high';
  if (memory <= 2 || texture < 8192) return 'low';
  return (memory ? memory >= 6 : Math.max(...screen) >= 844) ? 'high' : 'medium';
}

// Auto: give it the time of every frame (ms); frame() is true when `step` has changed.
// Down: half of the frames of 4 s took over 40 ms (25 a second; a browser that shows 30 to save its battery is left
// alone). Up: 20 s in which they took under 22 ms, or twice as long under 35 (some never show more than 30 to 45). Where
// the step up was too much within a minute, the next try waits three times as long, 3 minutes at most; a step that
// lasted a minute ends that. So a slow spell never costs more than a few minutes, and a weak computer does not flap.
// fails: the visits that went badly within their first minute. After two it starts at a lower preset and stays there;
// a good minute then gives the next visit the full picture again. begin: the preset to start from and not to leave
// upwards (the graphics were lost, the phone ran out of memory). tell(n): a new number of fails to remember.
const SETTLE = 4000, WINDOW = 4000, BAD = 40, AWFUL = 80, ROOM = 22, FAIR = 35, UP_AFTER = 20000, UP_MOST = 180000, MINUTE = 60000;
export function createAuto(rungs, { fails = 0, begin = null, tell = () => {} } = {}) {
  const ms = new Float32Array(1024), find = (step) => rungs.findLastIndex((r) => r <= step);   // (a step this device does not have: the one before it)
  const first = begin === 'low' ? PRESET_STEP + 1 : begin === 'medium' || fails >= 2 ? PRESET_STEP : 0;
  let top = find(first), at = top, n = 0, sum = 0, wait = SETTLE, good = 0, played = 0, told = !!begin;
  let need = UP_AFTER, climbed = null;   // good time before the next step up; when the last one was, until it has proved itself
  return {
    get step() { return rungs[at]; },
    set rungs(list) {   // a row was set by hand
      const s = rungs[at];
      rungs = list; top = find(first); at = Math.max(top, find(s));
      n = sum = good = 0; need = UP_AFTER; climbed = null;
    },
    rest(t = SETTLE) { wait = Math.max(wait, t); n = sum = 0; },   // not a fair moment: loading, another tab, a jump
    frame(t) {
      t = Math.min(t, 250);
      if (wait > 0) { wait -= t; return false; }
      played += t; sum += t; ms[n++] = t;
      if (sum < WINDOW && n < ms.length) return false;
      const median = ms.subarray(0, n).sort()[n >> 1], was = at;
      good = median < FAIR ? good + (median < ROOM ? sum : sum / 2) : 0;
      n = sum = 0;
      if (climbed !== null && played - climbed >= MINUTE) { need = UP_AFTER; climbed = null; }
      if (median > BAD && at < rungs.length - 1) {
        if (climbed !== null) need = Math.min(need * 3, UP_MOST);
        climbed = null;
        at = Math.min(at + (median > AWFUL ? 2 : 1), rungs.length - 1);
      } else if (good >= need && at > top) { at--; climbed = played; }
      if (!told && at > top && rungs[at] >= PRESET_STEP && played < MINUTE) { told = true; tell(Math.min(2, fails + 1)); }
      if (!told && played >= MINUTE) { told = true; if (fails && rungs[at] <= rungs[top]) tell(fails - 1); }
      if (at === was) return false;
      good = 0; wait = 1500;
      return true;
    },
  };
}

// What was saved: { hand, begin }. `quality` is the key of the releases before 11 December, where a preset chosen by hand
// has autoQuality false; since then main.js writes it when the graphics were lost: the preset for the next run only
// (begin), also where the player has chosen one (hand.quality), which stays as it is. `died`: a phone ran out of memory
// or lost its graphics; every visit then begins on Low, until the player picks a preset by hand (main.js clears it).
export function saved(save) {
  const old = save.get('quality', null), now = save.get('graphics', null), hand = { ...now };
  let begin = null;
  if (old && !now) { if (save.get('autoQuality', true) === false) hand.quality = old; else if (old === 'low') begin = old; }
  else if (old) begin = old;
  if (old) save.set('quality', null);
  if (old || !now) save.set('graphics', hand);
  if (save.get('died', null)) begin = 'low';
  return { hand, begin };
}
