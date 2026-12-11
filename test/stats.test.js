import assert from 'node:assert/strict';
import test from 'node:test';
import { createStats, FIELDS } from '../server/stats.js';
import { COLUMNS, parseLog, summary, toCells } from '../tools/stats.mjs';

// A server with a clock that the test moves: 10 s a step.
function sample(start = '2026-12-11T15:00:05Z') {
  let now = Date.parse(start);
  const lines = [], lobby = { key: 'tech-green', name: 'Tech Green', n: 0, max: 40 };
  const stats = createStats(() => now, (line) => lines.push(line));
  stats.lobbies(() => [lobby]);
  return { stats, lines, lobby, wait(seconds) { for (let s = 0; s < seconds; s += 10) { now += 10000; stats.tick(); } } };
}

test('a minute becomes one log line of counts, and none while nobody is there', () => {
  const { stats, lines, lobby, wait } = sample();
  wait(120);
  assert.equal(lines.length, 0);
  stats.open(); stats.refuse('full'); stats.sent(250000);
  lobby.n = 2; stats.join('tech-green', 'secret-browser-1'); stats.join('tech-green', 'secret-browser-1');
  lobby.n = 1; stats.leave('tech-green', 90);
  wait(60);
  assert.equal(lines.length, 1);
  const row = JSON.parse(lines[0].slice('[stats] '.length));
  assert.equal(row.t, '2026-12-11T15:02:00.000Z');
  for (const [key, value] of Object.entries({ online: 2, solo: 0, opens: 1, joins: 2, refused: 1, left: 1, played: 90, peak: 2, browsers: 1, mb: .25 })) assert.equal(row[key], value, key);
  assert.deepEqual(row.lobbies, { 'tech-green': 1 });
  assert.ok(!(lines[0] + JSON.stringify(stats.view())).includes('secret'));
});

test('single players: each beacon every 2 minutes counts once and goes when it stops', () => {
  const { stats, wait } = sample();
  for (let i = 0; i < 5; i++) { for (let n = 0; n < 7; n++) stats.solo(); wait(60); assert.equal(stats.view().solo, 7); wait(60); }
  assert.ok(stats.view().rows.slice(1).every((row) => row[2] === 7), 'never twice in a minute');
  wait(10);
  assert.equal(stats.view().solo, 0);
  for (let i = 0; i < 20000; i++) stats.solo();
  assert.equal(stats.view().solo, 5000);
});

test('memory is bounded to a day, nothing measured is null, and a new Atlanta day starts over', () => {
  const { stats, lobby, wait } = sample('2026-12-11T04:50:00Z');   // 23:50 in Atlanta
  assert.deepEqual(stats.load(), { cpu: null, lag: null, mb: 0 });
  assert.equal(stats.view().median, null);
  lobby.n = 3; stats.join('tech-green', 'a');
  lobby.n = 1; stats.leave('tech-green', 60); stats.leave('tech-green', 300);
  assert.equal(stats.view().median, 180);
  wait(300);
  assert.deepEqual([stats.view().peak, stats.view().browsers], [3, 1]);
  wait(600);
  assert.deepEqual([stats.view().peak, stats.view().browsers], [1, 0]);
  wait(1500 * 60);
  const { rows } = stats.view();
  assert.equal(rows.length, 1440);
  assert.equal(rows.at(-1).length, FIELDS.length);
  assert.equal(stats.view(rows.at(-3)[0]).rows.length, 2);
  for (let i = 0; i < 50; i++) stats.refuse('r' + i);
  assert.equal(Object.keys(stats.view().reasons).length, 9);
});

test('the log reader takes only whole stats lines and sums them by day', () => {
  const { stats, lines, lobby, wait } = sample();
  lobby.n = 4; stats.join('tech-green', 'a'); stats.leave('tech-green', 120);
  wait(120);
  const entry = (message) => JSON.stringify({ id: 'x', labels: [{ name: 'type', value: 'app' }], message, timestamp: '2026-12-11T15:01:00.970211715Z' }, null, 2);
  const log = [...lines, '[report] {"said":["[stats] {"]}', '[stats] {"t":"2026-', '', 'a } { b'].map(entry).join('');   // as the CLI prints it
  const entries = parseLog(log + '\n');
  assert.equal(entries.length, 6);
  const cells = entries.map((e) => toCells(e.message)).filter(Boolean);
  assert.equal(cells.length, 2);
  assert.equal(cells[0].length, COLUMNS.length);
  assert.equal(cells[0].at(-1), 'tech-green:4');
  assert.match(summary(cells.map((c) => c.join(','))), /2026-12-11 +4 +0 +0 +1 +0 +2\.0 min/);
  assert.deepEqual(parseLog(''), []);
});
