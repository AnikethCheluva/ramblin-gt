// Player counts and server load: one "[stats] {json}" log line a minute (kept for good by tools/stats.mjs), /stats and
// /stats.json. Only counts ever leave this file: no names, ids, addresses or chat. All of it is in memory, since the
// last start. index.js and room.js call it; routes() also starts the clock, so tests of the room stay quiet.
import { readFileSync } from 'node:fs';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { gzipSync } from 'node:zlib';

const SLOT = 10000, MINUTE = 60000, DAY_ROWS = 1440, RESOLUTION = 50;
const SOLO = 121000;        // a page beacons every 120 s and has no id: one window holds each of them once
// What /stats and /stats.json may send together: anyone can ask for them in a loop, and the data is for playing.
const PAGE_BYTES = 1e6, PAGE_RATE = 100000 / MINUTE;   // saved up at most; bytes per ms
const SOLO_MAX = 5000, VISITS_MAX = 2000, BROWSERS_MAX = 50000;   // bounds on memory
export const ALLOWANCE_MB = 5000;    // Render's free outbound data a month, for the whole account
export const CPU_SHARE_MS = 6000;    // 0.1 CPU: ms of processor time in a minute
export const FIELDS = ['t', 'online', 'solo', 'opens', 'joins', 'refused', 'mb', 'cpu', 'lag'];   // a row of /stats.json; t in minutes since 1970

const round = (x, digits = 0) => Math.round(x * 10 ** digits) / 10 ** digits;
const total = (list) => list.reduce((a, b) => a + b, 0);
const dayOf = (now) => new Date(now).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const hash = (text) => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193); return h; };
const median = (list) => { const s = list.toSorted((a, b) => a - b), m = s.length >> 1; return !s.length ? null : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export function createStats(clock = Date.now, log = console.log) {
  const started = clock();
  const totals = { opens: 0, joins: 0, refused: 0, visits: 0, bytes: 0 }, reasons = {};
  const fresh = (online) => ({ online, opens: 0, joins: 0, refused: 0, left: 0, played: 0, bytes: 0, cpu: 0, lags: [] });
  const rows = [], slots = [], solos = [], visits = [], browsers = new Set();   // browsers: hashes, never printed
  let getDoor = () => ({ max: 0, mb: 0, shut: null }), here = 0, minute = fresh(0), minuteNo = Math.floor(started / MINUTE), day = dayOf(started);
  let peak = 0, slotBytes = 0, cpu = process.cpuUsage(), delay = null, cached = null;

  const see = () => { minute.online = Math.max(minute.online, here); peak = Math.max(peak, here); return here; };
  const soloNow = () => { const from = clock() - SOLO; while (solos[0] <= from) solos.shift(); return solos.length; };
  const count = (key) => { totals[key]++; minute[key]++; };

  // The last 60 s, renewed every 10 s: cpu in ms of processor time (of CPU_SHARE_MS), lag in ms that the event loop runs
  // late (95th percentile), mb sent. cpu and lag are null in the first 20 s.
  const load = () => ({
    cpu: slots.length ? round(total(slots.map((s) => s.cpu))) : null,
    lag: slots.length ? round(total(slots.map((s) => s.lag)) / slots.length, 1) : null,
    mb: round(total(slots.map((s) => s.bytes)) / 1e6, 3),
  });

  function closeMinute(now) {
    const m = minute, solo = m.solo ?? soloNow(), lag = m.lags.length ? round(total(m.lags) / m.lags.length, 1) : null;
    const mb = round(m.bytes / 1e6, 3), ms = round(m.cpu);
    rows.push([minuteNo, m.online, solo, m.opens, m.joins, m.refused, mb, ms, lag]);
    if (rows.length > DAY_ROWS) rows.shift();
    if (m.online || solo || m.opens || m.joins || m.refused) {
      log('[stats] ' + JSON.stringify({
        t: new Date(minuteNo * MINUTE).toISOString(), online: m.online, solo, opens: m.opens, joins: m.joins, refused: m.refused,
        left: m.left, played: round(m.played), peak, browsers: browsers.size, mb, cpu: ms, lag, shut: getDoor().shut,
      }));
    }
    minute = fresh(here);
    minuteNo = Math.floor(now / MINUTE);
    if (dayOf(now) !== day) { day = dayOf(now); peak = here; browsers.clear(); }   // "today" is Atlanta's
  }

  // Every 10 s.
  function tick() {
    const used = process.cpuUsage(cpu);
    cpu = process.cpuUsage();
    const slot = { cpu: (used.user + used.system) / 1000, lag: 0, bytes: slotBytes };
    if (delay) { slot.lag = delay.count ? Math.max(0, delay.percentile(95) / 1e6 - RESOLUTION) : 0; delay.reset(); }
    slotBytes = 0;
    slots.push(slot);
    if (slots.length > 6) slots.shift();
    minute.cpu += slot.cpu;
    minute.lags.push(slot.lag);
    see();
    const now = clock();
    if (Math.floor(now / MINUTE) !== minuteNo) closeMinute(now);
    // Counted inside its minute (after a frozen one they would all seem gone), and the least of it: for the one second in
    // which two beacons of a page are both in the window it counts twice.
    else minute.solo = Math.min(minute.solo ?? SOLO_MAX, soloNow());
  }

  // rows newer than `since` (minutes since 1970), so an open page does not fetch the whole day every 15 s
  const view = (since = 0) => ({
    started, now: clock(), online: see(), solo: soloNow(), peak, browsers: browsers.size,
    door: getDoor(),   // { max: places, mb: the data after which it closes, shut: why nobody new gets in now, or null }
    totals: { opens: totals.opens, joins: totals.joins, refused: totals.refused, visits: totals.visits, mb: round(totals.bytes / 1e6, 3) },
    reasons, median: median(visits), load: load(), allowance: ALLOWANCE_MB, cpuShare: CPU_SHARE_MS,
    fields: FIELDS, rows: rows.filter((row) => row[0] > since),
  });

  const stats = {
    join(browser) { here++; count('joins'); if (browsers.size < BROWSERS_MAX) browsers.add(hash(String(browser))); see(); },
    leave(seconds) {
      here--;
      totals.visits++; minute.left++;
      if (!(seconds >= 0)) return;
      minute.played += seconds; visits.push(seconds);
      if (visits.length > VISITS_MAX) visits.shift();
    },
    refuse(reason = 'other') {
      count('refused');
      const key = reason in reasons || Object.keys(reasons).length < 8 ? String(reason).slice(0, 20) : 'other';
      reasons[key] = (reasons[key] || 0) + 1;
    },
    open() { count('opens'); },
    solo() { soloNow(); if (solos.length < SOLO_MAX) solos.push(clock()); },
    sent(bytes) {   // all that leaves the process, these pages included: index.js counts at the sockets
      totals.bytes += bytes; minute.bytes += bytes; slotBytes += bytes;
    },
    door(get) { getDoor = get; },
    load, tick, view,

    routes(app) {
      delay = monitorEventLoopDelay({ resolution: RESOLUTION });
      // Starting up is hard work on 0.1 CPU. Left out, or the first players would find the server "busy".
      setTimeout(() => { delay.enable(); cpu = process.cpuUsage(); setInterval(tick, SLOT).unref(); }, SLOT).unref();
      const pack = (text) => ({ plain: Buffer.from(text), gzip: gzipSync(text) });
      let left = PAGE_BYTES, at = clock();
      const refused = (response) => {
        left = Math.min(PAGE_BYTES, left + (clock() - at) * PAGE_RATE);
        at = clock();
        if (left > 0 && getDoor().shut !== 'data') return false;
        response.status(503).end();
        return true;
      };
      const send = (request, response, type, body) => {
        const zip = /\bgzip\b/.test(request.headers['accept-encoding'] || '');
        left -= (zip ? body.gzip : body.plain).length + 300;
        response.set({ 'Content-Type': type, 'Cache-Control': 'no-store', Vary: 'Accept-Encoding', ...(zip ? { 'Content-Encoding': 'gzip' } : {}) });
        response.end(zip ? body.gzip : body.plain);
      };
      const page = pack(readFileSync(new URL('./stats.html', import.meta.url), 'utf8'));
      app.get('/stats', (request, response) => { if (!refused(response)) send(request, response, 'text/html; charset=utf-8', page); });
      app.get('/stats.json', (request, response) => {
        if (refused(response)) return;
        const since = Number(request.query.since);
        let body;
        if (since >= minuteNo - 30) body = pack(JSON.stringify(view(since)));
        else {   // the whole day: packed at most every 10 s, however many ask
          if (!cached || clock() - cached.at > SLOT) cached = { at: clock(), body: pack(JSON.stringify(view())) };
          body = cached.body;
        }
        send(request, response, 'application/json', body);
      });
      app.post('/solo', (_request, response) => { stats.solo(); response.set('Access-Control-Allow-Origin', '*').status(204).end(); });
    },
  };
  return stats;
}

export const stats = createStats();
