import test from 'node:test';
import assert from 'node:assert/strict';
import { shown, HEIGHT, BEAM } from '../src/modules/beams.js';

test('beams stand where something can be entered or started now', () => {
  const door = { beam: BEAM.door }, field = { beam: BEAM.game, room: 'stadium' };
  assert.equal(shown(door, {}), true);
  assert.equal(shown({}, {}), false);                                   // no beam asked for
  assert.equal(shown(door, { playing: true }), false);                  // a game is on
  assert.equal(shown(door, { room: 'stadium' }), false);                // you are in a room: not those outside
  assert.equal(shown(field, { room: 'stadium' }), true);
  assert.equal(shown(field, { room: 'arena' }), false);
  assert.equal(shown(field, {}), false);
  assert.ok(Math.abs(HEIGHT - 2.19) < 0.01);                            // 1.25 people
});
