// GET /flights: the aircraft at Hartsfield-Jackson right now, from adsb.lol (no key, ODbL 1.0, 500 requests a day for an
// address). Fetched only when a page asks and the last answer is older than 20 s, so a server nobody asks polls nothing (no
// timers). At most CAP polls in a UTC day; a 429 waits out its Retry-After. Whenever there is no fresh live answer the pages
// get {"src":"sim"} and simulate the traffic themselves.
// The answer is built and gzipped once a poll, the same bytes for everybody:
//   {"t":ms,"src":"live","ac":[[hex, x_dm, z_dm, yAgl_or_-1, gs_kt, hdg_or_null, cls, tail], ...]}
// x, z: decimetres east and south of the airport reference point in the game's projection. No callsign, no type, no owner
// leaves this file, and the list is kept nowhere but in the last answer.
// The day's count and a 429's wait are kept in the file `state` (server/index.js: the system's temp folder), so a restart does
// not start a new budget. (On a free Render instance that folder goes with the instance; then the first poll after waking may
// meet a 429 once, and waits out its Retry-After.)
import fs from 'node:fs';
import zlib from 'node:zlib';
import { proj } from '../src/core/geo.js';

const UPSTREAM = 'https://api.adsb.lol/v2/point/33.6367/-84.4281/8';
export const ARP = proj(33.6367, -84.4281);
export const CAP = 400, FRESH = 20000, MAX_BYTES = 1 << 20;
const FIELD_FT = 1026, GEOID_M = 283;   // ground at the field: 1,026 ft barometric, 283 m above the ellipsoid (alt_geom)

// Model class by ICAO type: 0 narrow (A320 / 737), 1 long narrow (A321 / 757, and the 42 m 737-900 / MAX 9), 2 wide, 3 regional.
// B712 rides as class 0.
const TYPES = [
  [0, 'A318 A319 A320 A19N A20N B736 B737 B738 B37M B38M B712 BCS1 BCS3 MD88 MD90'],
  [1, 'A321 A21N B752 B753 B739 B39M B3XM'],
  [2, 'B762 B763 B764 A332 A333 A338 A339 B772 B773 B77L B77W B778 B779 B788 B789 B78X A359 A35K A306 MD11 B744 B748 A388'],
  [3, 'CRJ2 CRJ7 CRJ9 CRJX E135 E145 E45X E170 E75L E75S E190 E195 E290 E295 DH8D AT72 AT76'],
];
export const CLASS = new Map(TYPES.flatMap(([c, list]) => list.split(' ').map((t) => [t, c])));
const CATEGORY = { A0: 0, A2: 3, A3: 0, A4: 1, A5: 2 };   // A1 light, A6 fast, A7 rotor, B gliders and balloons, C ground: none

const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const r1 = (v) => Math.round(v * 10) / 10;

// One aircraft of the upstream list -> our row, or null.
export function row(a) {
  if (!a || typeof a !== 'object') return null;
  const hex = typeof a.hex === 'string' && /^~?[0-9a-f]{6}$/i.test(a.hex) ? a.hex.toLowerCase() : null;
  const lat = num(a.lat, 32.6, 34.7), lon = num(a.lon, -85.5, -83.4), seen = num(a.seen_pos, 0, 60);
  if (!hex || lat === null || lon === null || seen === null) return null;
  const ground = a.alt_baro === 'ground', baro = num(a.alt_baro, -2000, 60000);
  if (!ground && (baro === null || baro >= 8000)) return null;
  const type = typeof a.t === 'string' ? a.t : '', cat = typeof a.category === 'string' ? a.category : '';
  const cls = CLASS.has(type) ? CLASS.get(type) : cat ? CATEGORY[cat] : 0;
  if (cls === undefined) return null;
  const geom = num(a.alt_geom, -2000, 60000);
  const y = ground ? -1 : r1(Math.max(0, geom !== null ? geom * 0.3048 - GEOID_M : (baro - FIELD_FT) * 0.3048));
  const hdg = num(a.track, 0, 360) ?? num(a.true_heading, 0, 360) ?? num(a.nav_heading, 0, 360);
  const [x, z] = proj(lat, lon);
  const tail = typeof a.r === 'string' && /^[A-Z0-9-]{1,8}$/i.test(a.r) ? a.r.toUpperCase() : '';
  return [hex, Math.round((x - ARP[0]) * 10), Math.round((z - ARP[1]) * 10), y, r1(num(a.gs, 0, 800) ?? 0), hdg === null ? null : r1(hdg), cls, tail];
}

// fetch: injectable for the tests; upstream: FLIGHTS_UPSTREAM replaces the real one in tests on a machine; state: a file path or null.
export function createFlights({ fetch = globalThis.fetch, now = Date.now, log = console.log, upstream = process.env.FLIGHTS_UPSTREAM || UPSTREAM, state = null } = {}) {
  const SIM = zlib.gzipSync('{"src":"sim"}');
  let saved = {};
  try { if (state) saved = JSON.parse(fs.readFileSync(state, 'utf8')) || {}; } catch { /* none yet */ }
  let body = SIM, at = -Infinity, pending = null;
  let day = Number.isInteger(saved.day) ? saved.day : -1, polls = Number.isInteger(saved.polls) ? saved.polls : 0, until = Number.isFinite(saved.until) ? saved.until : 0;
  const save = () => state && fs.promises.writeFile(state, JSON.stringify({ day, polls, until })).catch(() => {});

  async function poll(t) {
    const d = Math.floor(t / 86400000);
    if (d !== day) { day = d; polls = 0; }
    if (t < until || polls >= CAP) return SIM;
    if (++polls === 1 || polls % 50 === 0 || polls === CAP) log(`[flights] polls today ${polls}`);
    save();
    try {
      const response = await fetch(upstream, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible)', Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
      if (response.status === 429) {
        const wait = Number(response.headers.get('retry-after')), date = Date.parse(response.headers.get('retry-after') || '');
        until = t + Math.min(86400000, Number.isFinite(wait) && wait > 0 ? wait * 1000 : Number.isFinite(date) ? Math.max(0, date - t) : 60000);
        save();
        return SIM;
      }
      if (!response.ok || Number(response.headers.get('content-length')) > MAX_BYTES) return SIM;
      const parts = [];
      let size = 0;
      for await (const part of response.body) {
        if ((size += part.length) > MAX_BYTES) return SIM;   // (leaving the loop cancels the rest)
        parts.push(part);
      }
      const data = JSON.parse(Buffer.concat(parts).toString('utf8'));
      if (!data || !Array.isArray(data.ac)) return SIM;
      const ac = data.ac.slice(0, 2000).map(row).filter(Boolean).slice(0, 400);
      return zlib.gzipSync(JSON.stringify({ t, src: 'live', ac }));
    } catch {
      return SIM;   // timeout, network, bad JSON
    }
  }

  return {
    // -> gzipped JSON. Callers at the same time share one upstream request.
    async answer() {
      const t = now();
      if (t - at < FRESH) return pending || body;
      at = t;
      pending = poll(t).then((b) => (body = b), () => (body = SIM)).finally(() => { pending = null; });
      return pending;
    },
    get polls() { return polls; },
  };
}
