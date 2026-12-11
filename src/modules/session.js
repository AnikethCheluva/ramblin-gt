// Multiplayer or single player: one small state machine, without DOM or network (multiplayer.js drives it, ui.js shows it).
// There is one world that everybody in multiplayer shares.
//   title    no game yet
//   solo     single player, chosen
//   joining  on the way in. The game runs already, so nobody waits for the server
//   online   in the shared world
//   lost     the connection dropped; the server keeps the place for a while
//   alone    wanted multiplayer and could not get in: single player for now. why:
//              'full'   no place (or the server has enough to do)
//              'away'   the server is asleep or out of reach
//              'gone'   was in and lost it. Goes back by itself, for some minutes: that player had a place
//   old      the server is newer than this page: only a reload helps
// The notice "Multiplayer has room" is for those who play alone only because it was full: they wait. Who chose single player
// while there was room is never told, and never asks the server.
export const SLOW = 12000;     // ms on the way in before it counts as 'away': a slow phone gets in within this, a server that sleeps does not
export const KEEP = 30000;     // ms the server keeps a lost place (allowReconnection in room.js)
const ASK = 60000, MOST = 5;   // asks again after 1 to 2 minutes, then 2 to 4, up to 5 to 10
const BACK = 4;                // so often someone who lost their place tries to go back by themselves

// /lobbies comes from the network: keep only what fits. The one entry of its list is the shared world.
export function checkWorld(data) {
  if (!Array.isArray(data?.lobbies)) throw new Error('No answer about multiplayer');
  const w = data.lobbies[0], ok = typeof w?.id === 'string' && Number.isFinite(w.n) && Number.isFinite(w.max);
  return ok ? { open: data.open !== false && w.n < w.max, id: w.id, n: w.n } : { open: false, id: '', n: 0 };
}

export function createSession(now = () => performance.now(), random = Math.random) {
  const S = {
    state: 'title', why: '', since: 0, askAt: 0, tries: 0, waits: false, room: false, dismissed: false,   // dismissed: for this visit
    to(state) { S.state = state; S.since = now(); if (state !== 'alone') S.why = ''; },
    // full: what this player saw when they pressed Single player
    start(solo, full = false) { S.tries = 0; S.waits = solo && full; S.room = false; S.to(solo ? 'solo' : 'joining'); S.later(); },
    joined() { S.tries = 0; S.waits = S.room = false; S.to('online'); },
    dropped() { if (S.state === 'online') S.to('lost'); },
    back() { if (S.state === 'lost') S.to('online'); },
    // Into single player. Random, so that after a restart of the server the pages come back one by one.
    fail(why) {
      if (S.state === 'alone') why = S.why;   // trying again did not help
      if (why === 'gone' && S.tries >= BACK) why = 'away';
      S.to('alone'); S.why = why; S.waits = true; S.room = false;
      if (why === 'gone' && !S.tries) S.askAt = now() + 3000 + random() * 27000; else S.later(S.tries - (why === 'gone'));
      S.tries++;
    },
    later(tries = 0) { S.askAt = now() + ASK * (1 + random()) * Math.min(2 ** Math.max(0, tries), MOST); },
    old() { S.waits = S.room = false; S.to('old'); },
    get alone() { return S.state === 'solo' || S.state === 'alone'; },
    get slow() { return S.state === 'joining' && now() - S.since > SLOW; },
    get over() { return S.state === 'lost' && now() - S.since > KEEP; },
    get due() { return S.alone && now() >= S.askAt && (S.why === 'gone' || (S.waits && !S.dismissed)); },
    get notice() { return S.alone && S.waits && S.room && !S.dismissed && S.why !== 'gone'; },
    // The answer came (false: full, closed, or none at all). True: go back in now.
    heard(open) {
      if (!S.alone) return false;
      if (S.why === 'gone') { if (!open) S.fail('gone'); return open; }
      S.room = open;
      S.later(open ? S.tries = 0 : S.tries++);
      return false;
    },
    dismiss() { S.dismissed = true; },
  };
  return S;
}
