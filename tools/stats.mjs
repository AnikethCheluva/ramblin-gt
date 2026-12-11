// Keeps the multiplayer server's player counts for good. The server forgets them when it restarts and Render's log goes
// back about a week, so run this at least weekly: it reads the "[stats]" lines (read only, through the signed-in
// `render` CLI), adds the new minutes to a CSV outside git and prints a summary.
// node tools/stats.mjs [file.csv]        default: ~/gt-simulator-stats.csv
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SERVICE = 'ramblin-multiplayer', PAGE = 100, WEEK = 7 * 864e5;
export const COLUMNS = ['t', 'online', 'solo', 'opens', 'joins', 'refused', 'left', 'played', 'peak', 'browsers', 'mb', 'cpu', 'lag', 'lobbies'];

// `render logs --output json` prints one indented object after another, without commas or a list around them.
export function parseLog(text) {
  const body = text.trim();
  return !body ? [] : body.startsWith('[') ? JSON.parse(body) : JSON.parse('[' + body.replace(/^\}\s*\{$/gm, '},{') + ']');
}

// A log message -> CSV cells, or null when it is not a whole stats line (chat reports are in the same log).
export function toCells(message) {
  if (!message?.startsWith('[stats] {')) return null;
  let row;
  try { row = JSON.parse(message.slice(8)); } catch { return null; }
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:00\.000Z$/.test(row.t) || !Number.isFinite(row.online)) return null;
  const lobbies = Object.entries(row.lobbies || {}).map(([key, n]) => `${key.replace(/[^\w-]/g, '')}:${+n}`).join(' ');
  return COLUMNS.map((key) => key === 't' ? row.t : key === 'lobbies' ? lobbies : Number.isFinite(row[key]) ? String(row[key]) : '');   // empty: not measured
}

export function summary(lines) {
  if (!lines.length) return 'No player counts yet.';
  const days = new Map(), at = (line, key) => +line.split(',')[COLUMNS.indexOf(key)];
  for (const line of lines) {
    const day = new Date(line.split(',')[0]).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
    (days.get(day) || days.set(day, []).get(day)).push(line);
  }
  const sum = (list, key) => list.reduce((s, line) => s + at(line, key), 0), max = (list, key) => Math.max(...list.map((line) => at(line, key)));
  const head = ['Day (Atlanta)', 'most multi', 'most single', 'asked for lobby', 'joins', 'refused', 'average visit', 'MB out'];
  const table = [...days].slice(-14).map(([day, l]) => [day, max(l, 'online'), max(l, 'solo'), sum(l, 'opens'), sum(l, 'joins'), sum(l, 'refused'),
    sum(l, 'left') ? (sum(l, 'played') / sum(l, 'left') / 60).toFixed(1) + ' min' : 'no data', sum(l, 'mb').toFixed(1)]);
  const wide = head.map((h, i) => Math.max(h.length, ...table.map((r) => String(r[i]).length)));
  const top = lines.reduce((a, b) => at(b, 'online') > at(a, 'online') ? b : a);
  return [head, ...table].map((r) => r.map((x, i) => i ? String(x).padStart(wide[i]) : x.padEnd(wide[i])).join('  ')).join('\n') +
    `\nMost players ever: ${at(top, 'online')}, ${new Date(top.split(',')[0]).toLocaleString()}. Minutes with nobody there are not in the log.`;
}

if (process.argv[1] && import.meta.filename === fs.realpathSync(process.argv[1])) {
  const file = path.resolve(process.argv[2] || path.join(os.homedir(), 'gt-simulator-stats.csv'));
  const render = (...args) => execFileSync('render', [...args, '--output', 'json', '--confirm'], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'inherit'] });
  const have = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').slice(1).filter(Boolean) : [];
  const seen = new Set(have), added = [];   // whole lines: a restart can give one minute two rows
  let failed = false;
  try {
    const service = JSON.parse(render('services')).map((s) => s.service).find((s) => s?.name === SERVICE);
    if (!service) throw new Error(`No service "${SERVICE}" in this Render workspace.`);
    // Oldest first, a page at a time. The next page starts at the last entry of this one.
    let start = Math.max(Date.now() - WEEK, have.length ? Date.parse(have.at(-1).split(',')[0]) : 0);
    for (;;) {
      const entries = parseLog(render('logs', '-r', service.id, '--type', 'app', '--text', 'stats', '--direction', 'forward', '--limit', String(PAGE), '--start', new Date(start).toISOString()));
      for (const entry of entries) {
        const line = toCells(entry.message)?.join(',');
        if (line && !seen.has(line)) { seen.add(line); added.push(line); }
      }
      const last = Math.max(0, ...entries.map((entry) => Date.parse(entry.timestamp)));
      if (entries.length < PAGE || last <= start) break;
      start = last;
    }
  } catch (error) {   // what was read so far is kept; the next run goes on from there
    failed = true;
    console.error('Reading the log stopped: ' + error.message.split('\n')[0]);
  }
  added.sort();
  if (!have.length && added.length) fs.writeFileSync(file, COLUMNS.join(',') + '\n');
  if (added.length) fs.appendFileSync(file, added.join('\n') + '\n');
  console.log(`${added.length} new minutes, ${have.length + added.length} in ${file}\n\n${summary([...have, ...added])}`);
  process.exitCode = failed ? 1 : 0;
}
