import test from 'node:test';
import assert from 'node:assert/strict';
import { ATLANTA, banner, GEORGIA, lum, matchTeams, TECH, VISITORS } from '../src/modules/basketball_teams.js';

const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const apart = (a, b) => Math.hypot(...[1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));

test('32 teams, each once, with numbers one can read and shirts one can tell apart', () => {
  assert.equal(VISITORS.length, 29);
  const all = [TECH, GEORGIA, ATLANTA, ...VISITORS];
  for (const k of ['short', 'name']) assert.equal(new Set(all.map((t) => t[k])).size, 32);
  assert.ok(!VISITORS.some((t) => /Atlanta|Hawks/.test(t.name)));
  for (const t of all) {
    for (const k of ['shirt', 'number', 'trim']) assert.match(t[k], /^#[0-9A-F]{6}$/, `${t.name} ${k}`);
    assert.ok(contrast(t.number, t.shirt) >= 4.5, `${t.name}: ${contrast(t.number, t.shirt)}`);
    assert.ok(contrast(banner(t), '#001A32') >= 1.05, `${t.name}: its colour on the score line`);
  }
  for (const t of VISITORS) { assert.ok(apart(t.shirt, ATLANTA.shirt) > 90, `${t.name} beside Atlanta`); assert.ok(apart(t.shirt, '#DDC09F') > 60, `${t.name} on the floor`); }
  assert.ok(apart(TECH.shirt, GEORGIA.shirt) > 90);
});

test('the same seed gives everybody the same match', () => {
  assert.deepEqual(matchTeams('mc', 5), [TECH, GEORGIA]);
  const met = new Set();
  for (let seed = 0; seed < 29; seed++) {
    const [home, visitors] = matchTeams('sf', seed * 1000003);
    assert.equal(home, ATLANTA);
    assert.equal(visitors, matchTeams('sf', seed * 1000003)[1]);
    met.add(visitors);
  }
  assert.ok(met.size > 25 && !met.has(undefined));
});
