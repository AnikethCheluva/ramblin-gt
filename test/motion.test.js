import assert from 'node:assert/strict';
import test from 'node:test';
import { ROCKETS, rocketForces, soundSpeed } from '../src/core/motion.js';

function ascent(r) {   // straight up, engine on until it runs dry, as rockets.js steps it
  const f = [0, 0], dt = 1 / 60;
  let v = 0, h = 0, fuel = r.burn, mach = 0;
  for (let i = 0; i < 12000 && v >= 0; i++) {
    rocketForces(r, fuel, h, f);
    if (fuel > 0) { v += f[0] * dt; fuel = Math.max(0, fuel - dt); }
    v = (v - 9.81 * dt) / (1 + f[1] * v * dt);
    h += v * dt; mach = Math.max(mach, v / soundSpeed(h));
  }
  return { h, mach };
}
test('full burns straight up reach the real apogees', () => {
  for (const [id, apogee] of Object.entries({ goldilox: 1500, darcy2: 9200, felicette: 14400, vespula: 16650 })) {
    const { h } = ascent(ROCKETS[id]);
    assert.ok(Math.abs(h / apogee - 1) < 0.04, `${id}: ${Math.round(h)} m, really ${apogee} m`);
  }
  assert.ok(Math.abs(ascent(ROCKETS.vespula).mach - 1.89) < 0.06);
});
