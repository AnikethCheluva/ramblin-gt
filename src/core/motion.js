// How fast things really go: the forces along the road for the driven cars (team_vehicles.js, wreck.js) and along the
// flight path for the YJSP rockets (rockets.js). Pure numbers, no three.js, so test/motion.test.js can run them.

// Car numbers: acc = most the tyres or the motor torque can push (m/s2), pw = power at the wheels per kg with the driver
// aboard (W/kg), cd = air drag (1/m: 0.5 rho CdA / m), vo = real top speed, vc = town speed without Shift (m/s).
// Pull on the throttle: tyre-limited first, then power / speed, easing off over the last 1.5 m/s before `lim`.
export const pull = (h, v, lim) => Math.max(0, Math.min(h.acc, h.pw / Math.max(v, 1)) * Math.min(1, (lim - v) / 1.5));
// Rolling resistance and air, always there.
export const drag = (h, v) => 0.15 + h.cd * v * v;

// Rocket numbers: thrust (N), wet and dry mass (kg), burn (s), diam (m), cd (drag coefficient over the whole flight).
// Average thrust, burn and wet mass are the team's for Darcy II and Felicette (gtspaceprogram.com/darcy); thrust and size
// for Vespula and GoldiLOX (gtspaceprogram.com/kerolox). The masses and burns of those two are estimates. cd is fitted so
// that a straight-up full burn ends at the real apogee: 9.2 km, 14.4 km (high drag: its nose cone came off just after
// lift-off), 16.65 km above the pad (56,590 ft above sea level, Mach 1.89) and 1.5 km.
export const ROCKETS = {
  goldilox: { thrust: 4000, wet: 90, dry: 81, burn: 4.45, diam: 0.203, cd: 0.6, agile: 1.0 },
  darcy2: { thrust: 2000, wet: 25.6, dry: 13, burn: 12, diam: 0.102, cd: 1.38, agile: 1.4 },
  felicette: { thrust: 8000, wet: 177, dry: 85, burn: 23, diam: 0.203, cd: 2.02, agile: 0.75 },
  vespula: { thrust: 11100, wet: 260, dry: 170, burn: 18, diam: 0.254, cd: 0.72, agile: 0.9 },
};
// With `fuel` seconds of burn left, `alt` metres up: out[0] = thrust (m/s2), out[1] = drag (1/m: deceleration is out[1] v2).
export function rocketForces(r, fuel, alt, out) {
  const m = r.dry + ((r.wet - r.dry) * fuel) / r.burn;
  out[0] = r.thrust / m;
  out[1] = (0.5 * 1.1 * Math.exp(-Math.max(0, alt) / 8800) * r.cd * Math.PI * r.diam * r.diam) / 4 / m;
  return out;
}
export const soundSpeed = (alt) => Math.max(295, 340 - 0.0039 * alt);
