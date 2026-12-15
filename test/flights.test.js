import assert from 'node:assert/strict';
import test from 'node:test';
import zlib from 'node:zlib';
import { ARP, CAP, createFlights, row } from '../server/flights.js';
import { proj } from '../src/core/geo.js';

const plane = (o = {}) => ({ hex: 'ad1d3d', flight: 'AAL1273 ', r: 'N944NN', t: 'B738', ownOp: 'SOME AIRLINE', alt_baro: 975, alt_geom: 925, gs: 107, track: 88.93, category: 'A3', lat: 33.631851, lon: -84.435369, seen_pos: 1.3, ...o });
const reply = (body, status = 200, headers = {}) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers });
const open = (b) => JSON.parse(zlib.gunzipSync(b).toString());

// A server whose clock and upstream the test holds.
function server(answers) {
  let t = Date.parse('2026-12-14T15:00:00Z');
  const asked = [], lines = [];
  const fetch = async (url, init) => { asked.push({ url, init }); const a = answers.shift() ?? reply({ ac: [plane()] }); return typeof a === 'function' ? a(init) : a; };
  const f = createFlights({ fetch, now: () => t, log: (l) => lines.push(l), upstream: 'http://upstream.test/x' });
  return { f, asked, lines, wait(ms) { t += ms; }, get t() { return t; } };
}

test('one upstream request per 20 s however many pages ask, and with the generic agent and a timeout', async () => {
  const s = server([]);
  const [a, b] = await Promise.all([s.f.answer(), s.f.answer()]);
  assert.equal(a, b);
  assert.equal(s.asked.length, 1);
  assert.equal(s.asked[0].url, 'http://upstream.test/x');
  assert.equal(s.asked[0].init.headers['User-Agent'], 'Mozilla/5.0 (compatible)');
  assert.ok(s.asked[0].init.signal instanceof AbortSignal);
  s.wait(19000); await s.f.answer();
  assert.equal(s.asked.length, 1, 'cached under 20 s');
  s.wait(2000); await s.f.answer();
  assert.equal(s.asked.length, 2);
  assert.deepEqual(s.lines, ['[flights] polls today 1']);
});

test('the answer: shape, the place in decimetres from the ARP, and nothing that names a flight or an owner', async () => {
  const s = server([]);
  const out = open(await s.f.answer());
  assert.deepEqual(Object.keys(out), ['t', 'src', 'ac']);
  assert.equal(out.src, 'live');
  assert.equal(out.t, s.t);
  const [hex, x, z, y, gs, hdg, cls, tail] = out.ac[0];
  assert.equal(out.ac[0].length, 8);
  const [px, pz] = proj(33.631851, -84.435369);
  assert.equal(hex, 'ad1d3d');
  assert.ok(Math.abs(x / 10 - (px - ARP[0])) <= 0.05 && Math.abs(z / 10 - (pz - ARP[1])) <= 0.05);
  assert.ok(x < 0 && z > 0, 'west and south of the ARP');
  assert.ok(Math.abs(y - (925 * 0.3048 - 283)) < 0.1 || y === 0);
  assert.deepEqual([gs, hdg, cls, tail], [107, 88.9, 0, 'N944NN']);
  const text = zlib.gunzipSync(await s.f.answer()).toString();
  for (const secret of ['AAL', 'B738', 'SOME AIRLINE', 'A3"', 'flight']) assert.ok(!text.includes(secret), secret);
});

test('every field is checked', () => {
  assert.equal(row(plane({ hex: 'zzzzzz' })), null);
  assert.equal(row(plane({ hex: 42 })), null);
  assert.equal(row(plane({ lat: '33.6' })), null);
  assert.equal(row(plane({ lat: 51.5 })), null, 'far away');
  assert.equal(row(plane({ lon: NaN })), null);
  assert.equal(row(plane({ seen_pos: 61 })), null, 'stale');
  assert.equal(row(plane({ seen_pos: undefined })), null);
  assert.equal(row(plane({ alt_baro: 8000 })), null, 'too high');
  assert.equal(row(plane({ alt_baro: 'up' })), null);
  assert.equal(row(plane({ alt_baro: 'ground' }))[3], -1);
  assert.equal(row(plane({ alt_geom: undefined, alt_baro: 2026 }))[3], 304.8, 'barometric when there is no geometric height');
  assert.equal(row(plane({ track: undefined, true_heading: 292.5 }))[5], 292.5);
  assert.equal(row(plane({ track: undefined, nav_heading: 400 }))[5], null);
  assert.equal(row(plane({ gs: -3 }))[4], 0);
  assert.equal(row(plane({ r: '<script>' }))[7], '');
  assert.equal(row(plane({ hex: '~A1B2C3' }))[0], '~a1b2c3');
  assert.equal(row(null), null);
});

test('type to class on the server, the category as a fallback, light aircraft and helicopters left out', () => {
  const cls = (o) => row(plane(o))?.[6];
  assert.deepEqual(['B738', 'A21N', 'B763', 'CRJ9', 'B712', 'E75L', 'A359', 'B739', 'B39M'].map((t) => cls({ t })), [0, 1, 2, 3, 0, 3, 2, 1, 1]);
  assert.equal(cls({ t: 'XXXX', category: 'A4' }), 1);
  assert.equal(cls({ t: 'XXXX', category: 'A5' }), 2);
  assert.equal(cls({ t: 'XXXX', category: 'A2' }), 3);
  assert.equal(cls({ t: 'XXXX', category: undefined }), 0, 'unknown type, no category');
  for (const category of ['A1', 'A7', 'B1', 'C1', 'A6']) assert.equal(cls({ t: 'C172', category }), undefined, category);
});

test('only aircraft on the ground or under 8,000 ft with a fresh position', async () => {
  const s = server([reply({ ac: [plane(), plane({ hex: 'aaaaaa', alt_baro: 'ground', alt_geom: undefined }), plane({ hex: 'bbbbbb', alt_baro: 35000 }), plane({ hex: 'cccccc', seen_pos: 90 }), 'junk', null] })]);
  assert.deepEqual(open(await s.f.answer()).ac.map((a) => a[0]), ['ad1d3d', 'aaaaaa']);
});

test('400 polls in a UTC day, then the pages simulate until the next day', async () => {
  const s = server([]);
  for (let i = 0; i < CAP; i++) { assert.equal(open(await s.f.answer()).src, 'live'); s.wait(20000); }
  assert.equal(s.asked.length, CAP);
  assert.equal(open(await s.f.answer()).src, 'sim');
  assert.equal(s.asked.length, CAP);
  assert.ok(s.lines.includes('[flights] polls today 400') && s.lines.length === 9);
  s.wait(86400000 - (s.t % 86400000) + 1000);   // the next day
  assert.equal(open(await s.f.answer()).src, 'live');
  assert.equal(s.f.polls, 1);
});

test('a 429 waits for Retry-After, in seconds or as a date', async () => {
  const s = server([reply('slow down', 429, { 'Retry-After': '120' })]);
  assert.equal(open(await s.f.answer()).src, 'sim');
  s.wait(100000); assert.equal(open(await s.f.answer()).src, 'sim');
  assert.equal(s.asked.length, 1, 'no request while waiting');
  s.wait(21000); assert.equal(open(await s.f.answer()).src, 'live');
  assert.equal(s.asked.length, 2);
  const a = server([reply('', 429, { 'Retry-After': new Date('2026-12-14T15:05:00Z').toUTCString() })]);
  assert.equal(open(await a.f.answer()).src, 'sim');
  a.wait(250000); await a.f.answer(); assert.equal(a.asked.length, 1);
  a.wait(60000); await a.f.answer(); assert.equal(a.asked.length, 2);
});

test('errors, timeouts, bad JSON, big answers: the pages simulate', async () => {
  const cases = [
    reply('{"ac": [', 200), reply('<html>', 200), reply({ msg: 'no ac' }), reply('oops', 500), reply('x'.repeat(10), 200, { 'Content-Length': String(2 << 20) }),
    reply(JSON.stringify({ ac: [plane()], pad: 'x'.repeat(1100000) })),
    () => Promise.reject(new DOMException('The operation was aborted due to timeout', 'TimeoutError')),
    () => Promise.reject(new TypeError('fetch failed')),
  ];
  for (const c of cases) {
    const s = server([c]);
    assert.equal(open(await s.f.answer()).src, 'sim');
    s.wait(20000);
    assert.equal(open(await s.f.answer()).src, 'live', 'and live again at the next poll');
  }
});

test('a hung upstream ends at the 8 s timeout', async () => {
  const s = server([(init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)))]);
  const t0 = Date.now(), awake = setInterval(() => {}, 1000);   // (the timeout's timer alone does not keep node running)
  assert.equal(open(await s.f.answer()).src, 'sim');
  clearInterval(awake);
  const took = Date.now() - t0;
  assert.ok(took >= 7900 && took < 9500, String(took));
});

test('the day count and a 429 wait outlast a restart (the state file)', async () => {
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flights-')), state = path.join(dir, 'state.json');
  let t = Date.parse('2026-12-14T15:00:00Z'), asked = 0;
  const make = (status) => createFlights({ fetch: async () => { asked++; return status === 429 ? reply('', 429, { 'Retry-After': '600' }) : reply({ ac: [plane()] }); }, now: () => t, log: () => {}, upstream: 'http://upstream.test/x', state });
  const a = make(200);
  // the file is written in the background: wait until it says what the next server should read (a fixed 50 ms lost the race on CI)
  const saved = async (ok) => { for (let i = 0; i < 150; i++) { try { if (ok(JSON.parse(fs.readFileSync(state, 'utf8')))) return; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 20)); } };
  for (let i = 0; i < 3; i++) { await a.answer(); t += 20000; }
  await saved((s) => s.polls === 3);
  const b = make(429);
  await b.answer(); t += 20000;
  assert.equal(b.polls, 4, 'counted on from 3');
  await saved((s) => s.polls === 4 && s.until > 0);
  const c = make(200);
  assert.equal(open(await c.answer()).src, 'sim', 'still waiting out the 429 after the restart');
  assert.equal(asked, 4);
  fs.rmSync(dir, { recursive: true, force: true });
});
