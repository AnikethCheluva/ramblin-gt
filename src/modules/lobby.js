// Single player or a lobby: one small state machine, without DOM or network (multiplayer.js drives it, ui.js shows it).
//   title    no game yet
//   solo     single player, chosen. Never asks the server anything
//   joining  on the way into a lobby. The game runs already, so nobody waits for the server
//   online   in a lobby
//   lost     the connection dropped; the server keeps the place for a while
//   alone    wanted a lobby and could not get one: single player for now. why:
//              'full'    no lobby takes anyone (or the server has enough to do)
//              'away'    the server is asleep or out of reach
//              'invite'  the lobby of the invite link, or the one picked, is full
//              'gone'    was in a lobby and lost it
//            Asks again seldom. When there is room it offers it ('gone' goes back by itself: that player had a place).
//   old      the server is newer than this page: only a reload helps
export const SLOW = 12000;     // ms on the way in before it counts as 'away': a slow phone gets in within this, a server that sleeps does not
export const KEEP = 30000;     // ms the server keeps a lost place (allowReconnection in room.js)
const ASK = 60000, MOST = 5;   // asks again after 1 to 2 minutes, then 2 to 4, up to 5 to 10

export const hasRoom = (l) => l.n < l.max;
// The fullest lobby that has room, so that people meet; `key` first if that one has room.
export function pick(lobbies, key, not = '') {
  const free = lobbies.filter((l) => hasRoom(l) && l.id !== not);
  return free.find((l) => key && l.key === key) || free.sort((a, b) => b.n - a.n)[0] || null;
}

// /lobbies comes from the network: keep only what fits.
export function checkLobbies(data) {
  const ok = (l) => l && typeof l.id === 'string' && typeof l.key === 'string' && typeof l.name === 'string' && Number.isFinite(l.n) && Number.isFinite(l.max);
  if (!Array.isArray(data?.lobbies)) throw new Error('No list of lobbies');
  const lobbies = data.lobbies.filter(ok).slice(0, 50).map((l) => ({ key: l.key.slice(0, 40), name: l.name.slice(0, 40), id: l.id, n: l.n, max: l.max }));
  return { open: data.open !== false, lobbies };
}

export function createSession(now = () => performance.now(), random = Math.random) {
  const S = {
    state: 'title', why: '', offer: null, since: 0, askAt: 0, tries: 0,
    to(state) { S.state = state; S.since = now(); S.offer = null; if (state !== 'alone') S.why = ''; },
    start(solo) { S.tries = 0; S.to(solo ? 'solo' : 'joining'); },
    joined() { S.tries = 0; S.to('online'); },
    dropped() { if (S.state === 'online') S.to('lost'); },
    back() { if (S.state === 'lost') S.to('online'); },
    // Into single player. Random, so that after a restart of the server the pages come back one by one.
    fail(why) {
      if (S.state === 'alone') why = S.why;   // trying again did not help
      S.to('alone'); S.why = why;
      S.askAt = now() + (why === 'gone' && !S.tries ? 3000 + random() * 27000 : ASK * (1 + random()) * Math.min(2 ** Math.max(0, S.tries - (why === 'gone')), MOST));
      S.tries++;
    },
    old() { S.to('old'); },
    get slow() { return S.state === 'joining' && now() - S.since > SLOW; },
    get over() { return S.state === 'lost' && now() - S.since > KEEP; },
    get due() { return S.state === 'alone' && !S.offer && now() >= S.askAt; },
    // The list came while alone: true: go back in now. Else S.offer is the lobby to offer, or the next question is put off.
    heard({ open, lobbies }, key) {
      const best = open && S.state === 'alone' ? pick(lobbies, key) : null;
      if (!best) { if (S.state === 'alone') S.fail(S.why); return false; }
      if (S.why === 'gone') return true;
      S.offer = best;
      return false;
    },
    decline() { if (S.offer) S.fail(S.why); },
  };
  return S;
}
