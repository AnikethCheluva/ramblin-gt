import test from 'node:test';
import assert from 'node:assert/strict';
import { ATLANTA, GEORGIA, matchTeams, TECH, VISITORS } from '../src/modules/football_teams.js';

const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('34 teams, each once, with colours in which the numbers can be read', () => {
  const all = [TECH, GEORGIA, ATLANTA, ...VISITORS];
  assert.equal(all.length, 34);
  for (const k of ['short', 'name']) assert.equal(new Set(all.map((t) => t[k])).size, 34);
  for (const t of all) {
    for (const k of ['helmet', 'shirt', 'trousers', 'number', 'trim']) assert.match(t[k], /^#[0-9A-F]{6}$/, `${t.name} ${k}`);
    assert.ok(contrast(t.number, t.shirt) >= 4.5, `${t.name}: ${contrast(t.number, t.shirt)}`);
  }
});

test('the same seed gives everybody the same match', () => {
  assert.deepEqual(matchTeams('bd', 5), [TECH, GEORGIA]);
  const met = new Set();
  for (let seed = 0; seed < 31; seed++) {
    const [home, visitors] = matchTeams('mb', seed * 1000003);
    assert.equal(home, ATLANTA);
    assert.equal(visitors, matchTeams('mb', seed * 1000003)[1]);
    met.add(visitors);
  }
  assert.ok(met.size > 25 && !met.has(undefined));
});
