// The court the two halls paint and build is the court the game is played on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURT, MCCAMISH, ARENA } from '../src/interiors/bowl_plan.js';
import * as sim from '../src/modules/basketball_sim.js';

test('lines, rims and boards of the rooms are those of the game', () => {
  assert.deepEqual([COURT.x, COURT.z, COURT.rim, COURT.rimY, COURT.rimR, COURT.board, COURT.ft], [sim.COURT.x, sim.COURT.y, sim.RIM.x, sim.RIM.z, sim.RIM.r, sim.RIM.board, sim.RIM.line]);
  [MCCAMISH, ARENA].forEach((P, i) => assert.deepEqual([P.lane, P.three, P.side], [sim.RIM.lane[i], sim.LINE[i].r, sim.LINE[i].y]));
});
