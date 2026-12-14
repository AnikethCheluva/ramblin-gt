// Traditions (DESIGN.md mechanics 4 and 5; research/buzz_traditions.md, research/tech_tower.md, research/tech_square.md).
//   - The Holland steam whistle blows at :55 of every game hour from 7:55 to 17:55: a three-tone chime and a steam plume.
//   - Steal the T (as Buzz): lift the east T off Tech Tower, carry it past three photo stops with the searchlights after
//     you (walls hide you from them), then plant it at midfield, Bobby Dodd.
//   - The Freshman Cake Race: a timed run on foot along the 2025 route against five RAT-capped freshmen.
//   - The Mini 500: 3 laps around Peters Parking Deck on a tiny trike (avatar mode 'trike') against four others, one pit
//     stop, the seated rule. All three run on ctx.games (games.js): activity, countdown, results card, saved bests.
//     In a party (party.js) the NPC rivals stay home. Steal the T in a party is Steal the T together: one T passed from
//     Buzz to Buzz, a drop-off for each player, one spotted meter, F distracts (2b below, rules in steal_t_coop.js).
//   - George P. Burdell's 12 hidden signatures, a penny on Sideways' grave for luck, a late-night taco for speed.
// Draw calls: the merged static mesh and the trike always; gate arches, particles, searchlights and the rival trikes
// (one instanced draw, built at the first race) only while in use.
// Runners and the trike rider are ctx.characters (player.js's one instanced call). CPU: state().ms, a running average.
// API: ctx.traditions = { whistle(), startCakeRace(), startMini500(), stealT(), collect(i), state(), burdell: { spots, found() },
//   setGates([[x, z, yaw, radius, Color, flat?], ...]) (up to 8 arches or half rings; [] hides them), confetti(x, y, z, n) }
// Events: 'traditions:whistle' {hour}, 'traditions:done' {name, time, best}, 'traditions:burdell' {found, total}.
// Listens: 'teleport' (trike speed), 'buzz:drop' (changing back at midfield plants the T).
import { leave } from '../core/reap.js';
import { apart } from '../landmarks/_apart.js';
import { BEAM } from './beams.js';
import * as Co from './steal_t_coop.js';

export async function init(ctx) {
  const { THREE, look, input, ui, audio, games: G } = ctx, { fmt, path, at, teleport } = G, A = ctx.avatar, col = ctx.collide, hAt = ctx.heightAt;
  const { lin, linV, GT } = look;
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrap = (a) => a - TAU * Math.floor((a + PI) / TAU);
  const rnd = (s) => (Math.random() * 2 - 1) * s;
  const heading = (ax, az, bx, bz) => Math.atan2(bx - ax, -(bz - az));
  const S = { lap500: null, tCount: 0, burdell: [], pennies: 0, tacos: 0, ...ctx.save.get('traditions', {}) };
  const store = () => ctx.save.set('traditions', S);
  const root = ctx.addLayer('traditions', new THREE.Group());
  const C = { gold: lin(GT.buzz), white: lin('#FFFFFF'), navy: lin(GT.navy), burdell: lin('#BBE6F2'), steam: lin('#E2E6E9'), copper: lin('#B8774A'), dim: lin('#8FA3B8') };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _d = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  // ---------------------------------------------------------------- routes (OSM street centrelines, research 2.3 / 2.4)
  // Freshman Cake Race 2025: the Fowler & 6th corral, south on Fowler, east on 4th, Techwood, west on Bobby Dodd Way up
  // Freshman Hill, south on Cherry Street to Harrison Square.
  const CAKE = path([[343.5, -381, 'Start'], [342.7, -318.6], [341.9, -250.9], [341.4, -200.7], [340.6, -140.1, 'Fowler & 4th'],
    [356.3, -137.7], [372.8, -134], [385.9, -129.9], [400, -124.2], [413.6, -117.1], [424.1, -110.7], [436.5, -101.7], [443.5, -95],
    [465.8, -71.5], [482.2, -55.3], [485.3, -53.6], [495.5, -53.3, 'Techwood Drive'], [495.6, -37.1], [494.6, 73.1],
    [494.6, 83.1, 'Bobby Dodd Way'], [440.6, 83.1], [424.5, 83.9], [413.9, 83.8, 'Freshman Hill'], [333.1, 82.9], [279.4, 82.3],
    [223.4, 81.5], [171.5, 81.8, 'Cherry Street'], [170.4, 165], [173.5, 198, '', 5], [189.3, 208.9, 'Harrison Square', 14]], 34);
  // Mini 500: a closed 610 m loop around Peters Parking Deck: Fowler, 4th, Brittain Drive, Bobby Dodd Way.
  const MINI = path([[333.4, 78.5, 'Start'], [333.6, 76.4], [327.7, 51], [312.8, -10.2], [294.4, -81.2, 'Fowler bend'],
    [281.1, -134.7, 'Fowler & 4th'], [287, -136.2], [310.4, -139.5], [322.9, -140.3], [340.6, -140.1], [356.3, -137.7],
    [372.8, -134, '4th & Brittain'], [371.5, -127.6], [373.5, -116.8], [381.9, -92.4], [388.6, -60.9], [390.5, -44.7],
    [391.2, -13.5, 'Brittain Drive'], [393.5, 6.9], [398.6, 26.4], [412.7, 66.3], [414.2, 74.2], [413.9, 83.7, 'Bobby Dodd Way'],
    [333.1, 82.9], [333.4, 78.5]], 30, 10);
  const gateYaw = (P, k) => { const g = P.gates[k], o = at(P, Math.min(g.s + 3, P.len - 0.01), {}); return Math.atan2(o.dx, -o.dz); };

  // ---------------------------------------------------------------- atlas: signature, banners, pit box (canvas, no files)
  const AW = 1024, AH = 512, cv = document.createElement('canvas');
  cv.width = AW; cv.height = AH;
  const g2 = cv.getContext('2d');
  await Promise.race([document.fonts?.load('700 44px "RB Mono"').catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  const MONO = '"RB Mono", ui-monospace, Menlo, monospace';
  const R = (x, y, w, h) => [x / AW, 1 - (y + h) / AH, (x + w) / AW, 1 - y / AH];   // canvas px -> uv (flipY)
  g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = g2.strokeStyle = '#FFFFFF';
  g2.font = 'italic 600 62px "Snell Roundhand", "Segoe Script", "Bradley Hand", "Brush Script MT", cursive';
  g2.fillText('G. P. Burdell', 256, 56, 470);
  g2.lineWidth = 4; g2.lineCap = 'round';
  g2.beginPath(); g2.moveTo(70, 100); g2.bezierCurveTo(190, 122, 330, 84, 452, 104); g2.stroke();
  const banner = (y, text, bg, fg, rule) => {
    g2.fillStyle = bg; g2.fillRect(0, y, 512, 128);
    g2.fillStyle = rule; g2.fillRect(0, y + 9, 512, 5); g2.fillRect(0, y + 114, 512, 5);
    g2.fillStyle = fg; g2.font = `700 46px ${MONO}`; g2.fillText(text, 256, y + 66, 470);
  };
  banner(128, 'FRESHMAN CAKE RACE', GT.navy, '#FFFFFF', GT.gold);
  banner(256, 'MINI 500', GT.buzz, GT.navy, GT.navy);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {   // chequered flags at both ends of the Mini 500 banner
    g2.fillStyle = (i + j) % 2 ? GT.navy : '#FFFFFF';
    g2.fillRect(14 + i * 14, 300 + j * 10, 14, 10); g2.fillRect(442 + i * 14, 300 + j * 10, 14, 10);
  }
  g2.strokeStyle = '#F2C230'; g2.lineWidth = 16; g2.strokeRect(520, 8, 240, 496);
  g2.save(); g2.translate(640, 256); g2.scale(1, 2.4); g2.fillStyle = '#F2EEE2'; g2.font = `800 76px ${MONO}`; g2.fillText('PIT', 0, 0); g2.restore();
  const UV_SIG = R(0, 0, 512, 128), UV_CAKE = R(0, 128, 512, 128), UV_MINI = R(0, 256, 512, 128), UV_PIT = R(512, 0, 256, 512);
  const atlas = new THREE.CanvasTexture(cv);
  atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;

  // ---------------------------------------------------------------- static mesh (one draw call)
  // kinds: 0 plain, 1 glow, 2 banner, 3 Burdell scrawl (id = signature), 4 chequered line, 5 pit box, 6 barrier bars
  const GB = { p: [], n: [], c: [], uv: [], k: [] }, _c = new THREE.Color();
  function quad4(a, b, c, d, n, hex, kind = 0, id = 0, uv = [0, 0, 1, 1]) {   // corners bottom-left, -right, top-right, top-left
    _c.set(hex);
    for (const [p, u, v] of [[a, uv[0], uv[1]], [b, uv[2], uv[1]], [c, uv[2], uv[3]], [a, uv[0], uv[1]], [c, uv[2], uv[3]], [d, uv[0], uv[3]]]) {
      GB.p.push(p[0], p[1], p[2]); GB.n.push(n[0], n[1], n[2]); GB.c.push(_c.r, _c.g, _c.b); GB.uv.push(u, v); GB.k.push(kind, id);
    }
  }
  function face(x, y, z, ux, uy, uz, vx, vy, vz, hex, kind, id, uv) {   // centre, half-axes u (viewer's right) and v (up)
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    quad4([x - ux - vx, y - uy - vy, z - uz - vz], [x + ux - vx, y + uy - vy, z + uz - vz], [x + ux + vx, y + uy + vy, z + uz + vz],
      [x - ux + vx, y - uy + vy, z - uz + vz], [nx, ny, nz], hex, kind, id, uv);
  }
  function box(x, y0, z, w, h, d, yaw, hex, kind = 0) {   // w across, d along heading `yaw`, base at y0 (no bottom face)
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = Math.sin(yaw), hw = w / 2, hd = d / 2, hh = h / 2, cy = y0 + hh;
    face(x, y0 + h, z, rx * hw, 0, rz * hw, fx * hd, 0, fz * hd, hex, kind, 0);
    face(x + fx * hd, cy, z + fz * hd, -rx * hw, 0, -rz * hw, 0, hh, 0, hex, kind, 0);
    face(x - fx * hd, cy, z - fz * hd, rx * hw, 0, rz * hw, 0, hh, 0, hex, kind, 0);
    face(x + rx * hw, cy, z + rz * hw, fx * hd, 0, fz * hd, 0, hh, 0, hex, kind, 0);
    face(x - rx * hw, cy, z - rz * hw, -fx * hd, 0, -fz * hd, 0, hh, 0, hex, kind, 0);
  }
  function panel(x, y, z, yaw, w, h, kind, uv, off = 0, hex = '#FFFFFF', id = 0) {   // vertical quad facing heading `yaw`
    const nx = Math.sin(yaw), nz = -Math.cos(yaw);
    face(x + nx * off, y, z + nz * off, nz * w / 2, 0, -nx * w / 2, 0, h / 2, 0, hex, kind, id, uv);   // u = the viewer's right, so the normal is the heading
  }
  function decal(x, z, yaw, w, d, kind, uv, y = null, id = 0) {   // flat, u across heading `yaw`, v along it
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = Math.sin(yaw);
    const su = y == null ? Math.ceil(w / 1.5) : 1, sv = y == null ? Math.ceil(d / 1.5) : 1;
    const P = (i, j) => {
      const a = -w / 2 + (w * i) / su, b = -d / 2 + (d * j) / sv, px = x + rx * a + fx * b, pz = z + rz * a + fz * b;
      return [px, y == null ? hAt(px, pz) + 0.06 : y, pz];
    };
    const U = (i) => uv[0] + ((uv[2] - uv[0]) * i) / su, V = (j) => uv[1] + ((uv[3] - uv[1]) * j) / sv;
    for (let i = 0; i < su; i++) for (let j = 0; j < sv; j++)
      quad4(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [0, 1, 0], '#FFFFFF', kind, id, [U(i), V(j), U(i + 1), V(j + 1)]);
  }
  function gantry(x, z, yaw, span, uv, solid = true) {   // start gantry over the road: two posts, a gold bar and a two-sided banner
    const rx = Math.cos(yaw), rz = Math.sin(yaw), ends = [-1, 1].map((s) => [x + (rx * s * span) / 2, z + (rz * s * span) / 2]);
    const bw = span - 0.5, bh = bw / 4, y0 = Math.max(...ends.map(([px, pz]) => hAt(px, pz))) + 3.4;
    for (const [px, pz] of ends) {
      const gy = hAt(px, pz);
      box(px, gy - 0.3, pz, 0.2, y0 + bh + 0.55 - gy, 0.2, yaw, '#30363C');
      if (solid) col.addBox(px, pz, 0.15, 0.15, 0, { top: y0 + bh, bottom: gy - 2, id: 'traditions:gantry', walkable: false });
    }
    box(x, y0 + bh + 0.08, z, span + 0.2, 0.2, 0.2, yaw, GT.gold);
    box(x, y0 - 0.14, z, span, 0.1, 0.1, yaw, '#30363C');
    panel(x, y0 + bh / 2, z, yaw + PI, bw, bh, 2, uv, 0.05);
    panel(x, y0 + bh / 2, z, yaw, bw, bh, 2, uv, 0.05);
  }
  function fence(x, z, run, len) {   // a steel crowd barrier along heading `run`
    const gy = hAt(x, z);
    panel(x, gy + 0.55, z, run + PI / 2, len, 1.0, 6, [0, 0, len * 4, 1], 0.01, '#B9BEC2');
    panel(x, gy + 0.55, z, run - PI / 2, len, 1.0, 6, [0, 0, len * 4, 1], 0.01, '#B9BEC2');
    box(x, gy + 1.03, z, 0.06, 0.06, len, run, '#9AA0A5');
    col.addBox(x, z, len / 2, 0.08, PI / 2 - run, { top: gy + 1.06, bottom: gy - 1, id: 'traditions:fence' });
  }

  // Freshman Cake Race corral (Fowler & 6th): banner, start line, crowd barriers behind it.
  const C0 = CAKE.gates[0], cakeYaw = gateYaw(CAKE, 0), cf = [Math.sin(cakeYaw), -Math.cos(cakeYaw)], cr = [Math.cos(cakeYaw), Math.sin(cakeYaw)];
  gantry(C0.x, C0.z, cakeYaw, 9.4, UV_CAKE);
  decal(C0.x, C0.z, cakeYaw, 7.4, 0.9, 4, [0, 0, 12, 2]);
  for (const s of [-1, 1]) for (const b of [2.6, 5.2, 7.8]) fence(C0.x + cr[0] * s * 4.3 - cf[0] * b, C0.z + cr[1] * s * 4.3 - cf[1] * b, cakeYaw, 2.4);
  for (let z = 186.4; z < 196; z += 2.75) fence(177, z, 0, 2.75);   // the last corner goes south of the Three Pioneers wall (x 178-188, z 186.5-193)
  const CAKE_START = { x: C0.x - cf[0] * 1.6, z: C0.z - cf[1] * 1.6, yaw: cakeYaw };
  // Mini 500 start / finish (Fowler at Bobby Dodd Way), the grid, the check-in and the pit box on the deck side.
  const M0 = MINI.gates[0], miniYaw = gateYaw(MINI, 0), mf = [Math.sin(miniYaw), -Math.cos(miniYaw)], mr = [Math.cos(miniYaw), Math.sin(miniYaw)];
  decal(M0.x, M0.z, miniYaw, 7.4, 0.9, 4, [0, 0, 12, 2]);
  gantry(M0.x + mf[0] * 8, M0.z + mf[1] * 8, miniYaw, 9.4, UV_MINI);   // 8 m up Fowler, clear of the corner the trikes cut into the line
  const GRID = { x: M0.x - mf[0] * 3, z: M0.z - mf[1] * 3, yaw: miniYaw };
  const PARK = { x: GRID.x + mr[0] * 2.4, z: GRID.z + mr[1] * 2.4 };
  const CHECKIN = new THREE.Vector3(GRID.x - mr[0] * 3.4, 0, GRID.z - mr[1] * 3.4);
  CHECKIN.y = hAt(CHECKIN.x, CHECKIN.z);
  const pp = at(MINI, 32, {}), pitYaw = Math.atan2(pp.dx, -pp.dz);
  const PIT = new THREE.Vector3(pp.x + Math.cos(pitYaw) * 2.4, 0, pp.z + Math.sin(pitYaw) * 2.4);
  PIT.y = hAt(PIT.x, PIT.z);
  decal(PIT.x, PIT.z, pitYaw, 2.5, 5, 5, UV_PIT);

  // The steam whistle on the Holland Building roof (research 2.2): standpipe, perforated sleeve, collar, a cage of bars
  // around the brass bell, a finial, and the squat ventilator beside it. The research spot (x 250) is off the roof, so
  // it stands on the flat roof of the plant's east bay (y about 17.1), where the French Building's windows look at it.
  const WX = 273, WZ = 166, WY = col.groundAt(WX, WZ);
  box(WX, WY, WZ, 0.6, 0.2, 0.6, 0, '#8E9296');
  box(WX, WY, WZ, 0.17, 2.05, 0.17, 0, '#D9DBDD');
  box(WX, WY + 0.5, WZ, 0.24, 0.75, 0.24, 0, '#A8ABAE');
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; box(WX + Math.cos(a) * 0.32, WY, WZ + Math.sin(a) * 0.32, 0.05, 1.1, 0.05, 0, '#A8ABAE'); }
  box(WX, WY + 2.02, WZ, 0.3, 0.07, 0.3, 0, '#F2F3F4');
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; box(WX + Math.cos(a) * 0.15, WY + 2.08, WZ + Math.sin(a) * 0.15, 0.025, 0.9, 0.025, 0, '#D9DBDD'); }
  box(WX, WY + 2.15, WZ, 0.13, 0.7, 0.13, 0, '#B08D57');
  box(WX, WY + 2.97, WZ, 0.36, 0.05, 0.36, 0, '#F2F3F4');
  box(WX, WY + 3.0, WZ, 0.03, 0.5, 0.03, 0, '#F2F3F4');
  box(WX + 1.4, WY, WZ - 0.6, 1.1, 0.75, 1.1, 0.4, '#9EA2A6');
  box(WX + 1.4, WY + 0.75, WZ - 0.6, 1.25, 0.12, 1.25, 0.4, '#C2C5C8');
  const STEAM_AT = new THREE.Vector3(WX, WY + 2.6, WZ);

  // George P. Burdell (research 2.8): 12 signatures in the Burdell accent colour, each with one fact.
  const SPOTS = [
    { t: 'wall', x: 282.1, z: 251.95, yaw: PI, fact: 'Enrolled in 1927 by Ed Smith, on a spare enrolment form.' },          // Carnegie
    { t: 'wall', x: 186.7, z: 112, yaw: -PI / 2, fact: 'Smith did every assignment twice. Burdell graduated in 1930.' },   // D. M. Smith
    { t: 'wall', x: 203.65, z: 284.9, yaw: PI / 2, fact: 'Offered membership by the ANAK Society in 1930.' },               // Savant
    { t: 'wall', x: -57.6, z: -304.05, yaw: PI / 2, fact: 'Registered for every class in 1969: over 3,000 hours.' },         // Howey
    { t: 'wall', x: 97.05, z: 308.2, yaw: -PI / 2, fact: 'Engraved on the Prox-1 satellite in 2019.' },                     // Montgomery Knight
    { t: 'plaque', x: 247.5, z: 281, yaw: PI, fact: 'Signed the letter that came with the stolen T in 1999.' },             // Tech Tower stair
    { t: 'plaque', x: 352, z: 98, yaw: 0, fact: 'Listed as a football and basketball letterman.' },                         // Bobby Dodd Way
    { t: 'plaque', x: -594, z: -34, yaw: PI, fact: 'On the swimming record board at the CRC, 1988.' },                      // CRC
    { t: 'plaque', x: -112, z: 50, yaw: PI / 2, fact: 'A WREK radio staff member, according to WREK.' },                     // Student Center
    { t: 'roof', x: 340, z: -60, yaw: 0.3, fact: 'Flew with a WWII bomber crew. On paper.' },                                // Peters Parking Deck, open top
    { t: 'roof', x: 200, z: 51, yaw: 0.2, dy: 0.2, fact: 'Sat on the board of Mad magazine.' },                              // Crosland Tower (drawn roof above its collider)
    { t: 'roof', x: 272, z: 160, yaw: -0.4, fact: "Led Time's 2001 online Person of the Year poll." },                       // Holland, by the whistle
  ];
  SPOTS.forEach((s, i) => {
    const nx = Math.sin(s.yaw), nz = -Math.cos(s.yaw);
    if (s.t === 'roof' && col.groundAt(s.x, s.z) - hAt(s.x, s.z) < 2) s.t = 'plaque';   // no roof there: a plaque instead
    if (s.t === 'wall') {
      const y = hAt(s.x + nx, s.z + nz) + 1.6;
      panel(s.x, y, s.z, s.yaw, 1.4, 0.35, 3, UV_SIG, 0.05, '#FFFFFF', i);
      s.pos = new THREE.Vector3(s.x + nx * 0.6, y, s.z + nz * 0.6);
    } else if (s.t === 'plaque') {
      const gy = hAt(s.x, s.z);
      box(s.x, gy - 0.2, s.z, 0.09, 1.0, 0.09, s.yaw, '#2B2F33');
      box(s.x, gy + 0.72, s.z, 0.62, 0.42, 0.06, s.yaw, '#7A5C38');
      panel(s.x, gy + 0.95, s.z, s.yaw, 0.54, 0.135, 3, UV_SIG, 0.032, '#FFFFFF', i);
      box(s.x, gy + 0.76, s.z + 0, 0.4, 0.02, 0.065, s.yaw, '#C9A86A');
      s.pos = new THREE.Vector3(s.x + nx * 0.5, gy + 0.95, s.z + nz * 0.5);
    } else {
      const y = col.groundAt(s.x, s.z) + (s.dy ?? 0.04);
      decal(s.x, s.z, s.yaw, 2.6, 0.65, 3, UV_SIG, y, i);
      s.pos = new THREE.Vector3(s.x, y, s.z);
    }
  });
  const gotMask = () => S.burdell.reduce((m, i) => m + 2 ** i, 0);

  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(GB.p, 3));
  sg.setAttribute('normal', new THREE.Float32BufferAttribute(GB.n, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(GB.c, 3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(GB.uv, 2));
  sg.setAttribute('aK', new THREE.Float32BufferAttribute(GB.k, 2));
  sg.computeBoundingSphere();
  const uGot = { value: gotMask() };
  const statMat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec2 aK; varying vec2 vK; varying vec2 vUv;',
    vertexMain: 'vK = aK; vUv = uv;',
    vertexWorld: 'if (aK.x > 2.5 && aK.x < 5.5) wp.xyz += normalize(uCamPos - wp.xyz) * 0.03;',   // decals win the depth test
    fragmentPars: 'uniform sampler2D uAtlas; uniform float uGot; uniform vec3 uBurdell; varying vec2 vK; varying vec2 vUv;',
    fragmentMain: `
      float k = vK.x;
      if (k > 0.5 && k < 1.5) emissive = vColor * (0.35 + 1.2 * uNight);
      else if (k > 1.5 && k < 2.5) { vec3 t = texture(uAtlas, vUv).rgb; albedo = vColor * t; emissive = t * 0.35 * uNight; }
      else if (k > 2.5 && k < 3.5) {
        if (texture(uAtlas, vUv).a < 0.45) discard;
        float id = floor(vK.y + 0.5), got = mod(floor(uGot / exp2(id) + 0.001), 2.0);
        albedo = mix(vec3(0.03, 0.05, 0.09), vec3(0.2, 0.22, 0.25), got);
        emissive = uBurdell * (1.0 - got) * (0.7 + 0.3 * sin(uTime * 2.2 + id * 1.7)) * (0.65 + 0.85 * uNight);
      }
      else if (k > 3.5 && k < 4.5) albedo = vec3(mix(0.03, 0.85, mod(floor(vUv.x) + floor(vUv.y), 2.0)));
      else if (k > 4.5 && k < 5.5) { vec4 t = texture(uAtlas, vUv); if (t.a < 0.5) discard; albedo = t.rgb * 0.9; }
      else if (k > 5.5 && fract(vUv.x) > 0.22 && vUv.y > 0.1 && vUv.y < 0.86) discard;`,
    uniforms: { uAtlas: { value: atlas }, uGot, uBurdell: { value: linV('#BBE6F2') } },
  });
  const statMesh = new THREE.Mesh(sg, statMat);
  apart(statMesh);   // no two faces in one plane
  statMesh.name = 'traditions:static';
  statMesh.matrixAutoUpdate = false;
  root.add(statMesh);

  // ---------------------------------------------------------------- gate arches and the midfield ring (instanced)
  const gates = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.05, 6, 32, PI), look.litMaterial({
    fragmentMain: 'emissive = vColor * (0.7 + 0.9 * uNight) * (0.8 + 0.2 * sin(uTime * 5.0));',
  }), 8);
  for (let i = 0; i < 8; i++) gates.setColorAt(i, C.gold);
  gates.count = 0; gates.frustumCulled = false; gates.visible = false; gates.name = 'traditions:gates';
  root.add(gates);
  function setGates(list) {   // [x, z, yaw, radius, colour, flat]
    list.forEach(([x, z, yaw, r, c, flat], i) => {
      _q.setFromEuler(_e.set(flat ? -PI / 2 : 0, -yaw, 0, 'YXZ'));
      gates.setMatrixAt(i, _m.compose(_p.set(x, col.groundAt(x, z) + (flat ? 0.05 : -0.15), z), _q, _s.set(r, r, r)));
      gates.setColorAt(i, c);
    });
    gates.count = list.length; gates.visible = list.length > 0;
    gates.instanceMatrix.needsUpdate = true; gates.instanceColor.needsUpdate = true;
  }

  // ---------------------------------------------------------------- particles: steam, glints, confetti, a penny
  const FXN = 220, fA = new Float32Array(FXN * 4), fB = new Float32Array(FXN * 4), fC = new Float32Array(FXN * 4), fD = new Float32Array(FXN * 3);
  for (let i = 0; i < FXN; i++) fA[i * 4 + 3] = -1e5;
  const fxGeo = new THREE.InstancedBufferGeometry(), card = new THREE.PlaneGeometry(1, 1);
  fxGeo.setIndex(card.index);
  for (const k of ['position', 'normal', 'uv']) fxGeo.setAttribute(k, card.attributes[k]);
  const fxAttr = [['iA', fA, 4], ['iB', fB, 4], ['iC', fC, 4], ['iD', fD, 3]].map(([k, a, n]) => {
    const b = new THREE.InstancedBufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);
    fxGeo.setAttribute(k, b);
    return b;
  });
  fxGeo.instanceCount = FXN;
  const STEAM = 0, GLINT = 1, CONF = 2, COIN = 3;
  const fx = new THREE.Mesh(fxGeo, look.litMaterial({
    transparent: true, depthWrite: false,
    vertexPars: 'attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec3 iD; varying vec4 vP; varying vec2 vQ; varying vec3 vCol;',
    vertexMain: 'transformed = vec3(0.0);',
    vertexWorld: `
      float age = uTime - iA.w, life = iC.x, k = iB.w, a = clamp(age / life, 0.0, 1.0), sz = iC.y;
      vec3 c = iA.xyz + iB.xyz * age;
      if (k < 0.5) { c = iA.xyz + iB.xyz * (1.0 - exp(-1.3 * age)) / 1.3 + vec3(uWind.x * 1.4, 0.9, uWind.y * 1.4) * age; sz *= 0.45 + 3.4 * sqrt(a); }
      else if (k < 1.5) sz *= sin(3.14159 * a);
      else if (k < 2.5) c = iA.xyz + iB.xyz * (1.0 - exp(-1.6 * age)) / 1.6 - vec3(0.0, 1.3 * age, 0.0) + 0.3 * vec3(sin(age * 7.0 + iC.z * 40.0), 0.0, cos(age * 6.0 + iC.z * 30.0));
      else c -= vec3(0.0, 4.9 * age * age, 0.0);
      float on = step(0.0, age) * step(age, life), r = iC.w * age;
      vec2 q = mat2(cos(r), sin(r), -sin(r), cos(r)) * position.xy;
      wp.xyz = c + (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * q.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * q.y) * sz * on;
      vP = vec4(a, k, iC.z, on); vQ = uv; vCol = iD;`,
    fragmentPars: 'varying vec4 vP; varying vec2 vQ; varying vec3 vCol;',
    fragmentMain: `
      if (vP.w < 0.5) discard;
      vec2 q = vQ * 2.0 - 1.0;
      float r2 = dot(q, q), k = vP.y, a = vP.x;
      albedo = vCol;
      if (k < 0.5) {
        if (r2 > 1.0) discard;
        n = normalize(uSunDir + vec3(0.0, 0.7, 0.0));
        alpha = (1.0 - r2) * (1.0 - r2) * (1.0 - a) * smoothstep(0.0, 0.06, a) * 0.7;
        emissive = albedo * 0.16 * uNight;   // the plant's roof lights catch it after dark
      } else if (k < 1.5) {
        float g = max(max(0.0, 1.0 - abs(q.x) * 7.0) * (1.0 - abs(q.y)), max(0.0, 1.0 - abs(q.y) * 7.0) * (1.0 - abs(q.x)));
        g = max(g, max(0.0, 1.0 - r2 * 5.0));
        if (g < 0.03) discard;
        albedo = vec3(0.0); emissive = vCol * g * 2.2; alpha = g;
      } else if (k < 2.5) {
        if (abs(q.y) > 0.55) discard;
        emissive = vCol * 0.2; alpha = 1.0 - smoothstep(0.75, 1.0, a);
      } else {
        if (r2 > 1.0) discard;
        if (k < 3.5) emissive = vCol * (0.5 + 0.8 * (1.0 - r2));
        else if (r2 > 0.3 + 0.7 * vnoise(q * 1.5 + vP.z * 50.0)) discard;   // 4: a clod of mud, thrown like the coin but dull and ragged
      }`,
  }));
  fx.frustumCulled = false; fx.visible = false; fx.name = 'traditions:fx';
  root.add(fx);
  let fxI = 0, fxDirty = false, fxUntil = 0;
  function emit(kind, x, y, z, vx, vy, vz, life, size, c, spin = 0, delay = 0) {
    const i = fxI, t0 = ctx.time + delay;
    fxI = (fxI + 1) % FXN;
    fA[i * 4] = x; fA[i * 4 + 1] = y; fA[i * 4 + 2] = z; fA[i * 4 + 3] = t0;
    fB[i * 4] = vx; fB[i * 4 + 1] = vy; fB[i * 4 + 2] = vz; fB[i * 4 + 3] = kind;
    fC[i * 4] = life; fC[i * 4 + 1] = size; fC[i * 4 + 2] = Math.random(); fC[i * 4 + 3] = spin;
    fD[i * 3] = c.r; fD[i * 3 + 1] = c.g; fD[i * 3 + 2] = c.b;
    fxDirty = true; fxUntil = Math.max(fxUntil, t0 + life);
  }
  const PAL = [C.gold, C.white, C.navy];
  function confetti(x, y, z, n = 70) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = 2 + Math.random() * 4;
      emit(CONF, x, y, z, Math.cos(a) * s, 5 + Math.random() * 5, Math.sin(a) * s, 3 + Math.random(), 0.17, PAL[i % 3], rnd(6));
    }
  }
  function sparkle(p, c, n = 12, spread = 0.6, delay = 0) {
    for (let i = 0; i < n; i++) emit(GLINT, p.x + rnd(spread), p.y + rnd(spread * 0.4), p.z + rnd(spread), rnd(0.3), 0.5 + Math.random(), rnd(0.3), 0.7 + Math.random() * 0.5, 0.2, c, 0, delay + Math.random() * 0.3);
  }

  // ---------------------------------------------------------------- searchlights for the T chase (instanced cones)
  const uBeamK = { value: 0 }, BR0 = 0.55, BR1 = 4.1;   // cone radius BR0 + BR1 * t / len, drawn and hit-tested alike
  const beams = new THREE.InstancedMesh(new THREE.CylinderGeometry(BR0 + BR1, BR0, 1, 16, 1, true).translate(0, 0.5, 0), look.unlitMaterial({
    fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    vertexPars: 'varying vec3 vAO; varying vec3 vAD;',
    vertexWorld: 'vAO = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vAD = mat3(modelMatrix) * instanceMatrix[1].xyz;',
    fragmentPars: 'uniform float uBeamK; uniform vec3 uBeamC; varying vec3 vAO; varying vec3 vAD;',
    // a volume, not a surface: how close the view ray passes to the beam axis, against the cone radius there.
    // Only the far wall draws, so it reads the same from outside, inside, or brushing the camera.
    fragmentMain: `
      float L = length(vAD); vec3 u = vAD / L, d = normalize(vWorld - uCamPos), w = uCamPos - vAO;
      float b = dot(d, u), q = max(1.0 - b * b, 1e-4), uw = dot(u, w), dw = dot(d, w);
      float s = (b * uw - dw) / q, t = clamp((uw - b * dw) / q, 0.0, L);
      float m = length(w + d * s - u * t) / (${BR0.toFixed(2)} + ${BR1.toFixed(2)} * t / L);
      albedo = vec3(0.0);
      emissive = uBeamC * sqrt(max(0.0, 1.0 - m * m)) * (1.0 - 0.85 * sqrt(t / L)) * uBeamK * smoothstep(1.5, 10.0, s);`,
    uniforms: { uBeamK, uBeamC: { value: linV('#CFE6FF') } },
  }), 3);
  beams.frustumCulled = false; beams.visible = false; beams.name = 'traditions:searchlights';
  root.add(beams);
  // Where campus police can put a searchlight: the drives south of Tech Tower and by the stadium, and the lawns around
  // the photo stops (checked clear of buildings and trunks). Three beams move between them. The last three light the
  // far drop-offs of Steal the T together (Freshman Hill, Peters Deck roof, Howey Physics); the solo heist does not use them.
  const LAMPS = [[226, 300], [290, 289], [335, 314], [372, 180], [-30, 150], [-95, 122], [-60, 5], [25, -30], [30, 28], [432, 101], [301, -21], [-34, -280]].map(([x, z]) => [x, col.groundAt(x, z) + 0.9, z]);
  const SOLO_LAMPS = LAMPS.slice(0, 9);
  const BEAM_R = 100;   // how far a light can see
  const LIGHTS = [[3, 0], [4, 0], [4, 0.8]].map(([v, lead], i) => ({ spot: null, next: 0, age: 0, ax: 0, ay: 0, az: 0, v, lead, ph: i * 2.1 }));

  // ---------------------------------------------------------------- the trike (one mesh; fork and wheels move in the shader)
  const R_F = 0.36, R_R = 0.2, WB = 0.85, SEAT = 0.62;
  const uTk = { value: new THREE.Vector4() };   // steer, front wheel spin, rear wheel spin, pit flip 0..1
  const tkV = (decl) => ({   // 'uniform' for the player's trike, 'attribute' for the rivals' (one per instance)
    vertexPars: `attribute vec2 aK; ${decl} vec4 uTk; vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }`,
    vertexMain: `
      if (aK.x > 2.5) {
        transformed.zy = rot2(transformed.zy - vec2(0.0, ${R_R}), uTk.z) + vec2(0.0, ${R_R}); objectNormal.zy = rot2(objectNormal.zy, uTk.z);
      } else if (aK.x > 0.5) {
        if (aK.x > 1.5) { transformed.zy = rot2(transformed.zy - vec2(${-WB}, ${R_F}), uTk.y) + vec2(${-WB}, ${R_F}); objectNormal.zy = rot2(objectNormal.zy, uTk.y); }
        float a = uTk.x + uTk.w * 3.14159;
        transformed.xz = rot2(transformed.xz - vec2(0.0, ${-WB}), a) + vec2(0.0, ${-WB}); objectNormal.xz = rot2(objectNormal.xz, a);
        transformed.y += sin(uTk.w * 3.14159) * 0.28;
      }`,
  });
  const tkVertex = { ...tkV('uniform'), uniforms: { uTk } };
  const trikeMesh = new THREE.Mesh(trikeGeometry(), look.litMaterial({ vertexColors: true, ...tkVertex }));
  trikeMesh.name = 'traditions:trike';
  const trike = { group: new THREE.Group(), yaw: GRID.yaw };
  trike.group.rotation.order = 'YXZ';
  trike.group.add(trikeMesh);
  root.add(trike.group);
  ctx.castShadow(trikeMesh, look.depthMaterial(tkVertex));
  parkTrike(PARK.x, PARK.z, GRID.yaw);
  leave({ pos: trike.group.position, home: PARK, out: () => A.mode !== 'trike' && Math.hypot(trike.group.position.x - PARK.x, trike.group.position.z - PARK.z) > 2, back: () => parkTrike(PARK.x, PARK.z, GRID.yaw) });
  function parkTrike(x, z, yaw, y = hAt(x, z) + 1) {
    trike.yaw = yaw;
    trike.group.position.set(x, col.groundAt(x, z, y), z);
    trike.group.rotation.set(0, -yaw, 0);
  }
  function trikeGeometry() {
    const parts = [], M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3();
    const put = (geo, hex, part, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
      const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), Sc.set(sx, sy, sz)));
      const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new Float32Array(n * 2), pos = g.attributes.position;
      for (let i = 0; i < n; i++) {
        _c.set(typeof hex === 'function' ? hex(pos.getX(i), pos.getY(i), pos.getZ(i)) : hex);
        c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; k[i * 2] = part;
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.setAttribute('aK', new THREE.BufferAttribute(k, 2));
      g.deleteAttribute('uv');
      parts.push(g);
    };
    const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const FRAME = GT.buzz, DARK = '#1E1F21', RIM = '#EDEDED', SEATC = GT.navy;
    // front wheel, hub, spokes, cranks and pedals (part 2: spins and steers)
    put(new THREE.TorusGeometry(R_F - 0.045, 0.045, 6, 22), DARK, 2, 0, R_F, -WB, 0, PI / 2, 0);
    put(new THREE.TorusGeometry(R_F - 0.1, 0.014, 4, 22), RIM, 2, 0, R_F, -WB, 0, PI / 2, 0);
    put(new THREE.CylinderGeometry(0.05, 0.05, 0.13, 8), RIM, 2, 0, R_F, -WB, 0, 0, PI / 2);
    for (let i = 0; i < 3; i++) put(bx(0.016, 2 * (R_F - 0.1), 0.016), RIM, 2, 0, R_F, -WB, (i * PI) / 3);
    for (const s of [-1, 1]) {
      put(bx(0.025, 0.15, 0.03), '#B9BEC2', 2, s * 0.1, R_F - s * 0.075, -WB);
      put(bx(0.11, 0.025, 0.07), DARK, 2, s * 0.17, R_F - s * 0.15, -WB);
    }
    // fork, head, stem, handlebar, grips and number plate (part 1: steers)
    for (const s of [-1, 1]) put(bx(0.03, 0.44, 0.03), FRAME, 1, s * 0.06, R_F + 0.22, -WB);
    put(bx(0.16, 0.05, 0.07), FRAME, 1, 0, R_F + 0.44, -WB);
    put(bx(0.035, 0.3, 0.035), '#B9BEC2', 1, 0, R_F + 0.6, -WB + 0.03);
    put(bx(0.52, 0.03, 0.03), '#B9BEC2', 1, 0, R_F + 0.74, -WB + 0.06);
    for (const s of [-1, 1]) put(bx(0.1, 0.045, 0.045), SEATC, 1, s * 0.26, R_F + 0.74, -WB + 0.06);
    put(bx(0.2, 0.14, 0.012), '#F4F1E8', 1, 0, R_F + 0.58, -WB - 0.03);
    // frame, rear axle and step, seat, the striped yellow-jacket abdomen (research m04) (part 0)
    put(bx(0.06, 0.06, 0.8), FRAME, 0, 0, 0.55, -0.46, 0.6);
    put(bx(0.05, 0.32, 0.05), FRAME, 0, 0, 0.44, -0.17);
    put(bx(0.3, 0.07, 0.34), SEATC, 0, 0, SEAT, -0.15);
    put(bx(0.78, 0.045, 0.045), FRAME, 0, 0, R_R, 0);
    put(bx(0.5, 0.03, 0.24), FRAME, 0, 0, 0.29, 0.04);
    put(new THREE.SphereGeometry(1, 12, 14), (x, y, z) => (Math.floor((z + 1) / 0.075) % 2 ? '#141414' : GT.buzz), 0, 0, 0.56, 0.17, PI / 2, 0, 0, 0.19, 0.26, 0.16);
    put(new THREE.ConeGeometry(0.03, 0.12, 6), '#141414', 0, 0, 0.56, 0.47, PI / 2);
    // rear wheels (part 3: spin)
    for (const s of [-1, 1]) {
      put(new THREE.TorusGeometry(R_R - 0.035, 0.035, 6, 16), DARK, 3, s * 0.4, R_R, 0, 0, PI / 2, 0);
      put(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8), RIM, 3, s * 0.4, R_R, 0, 0, 0, PI / 2);
      for (let i = 0; i < 2; i++) put(bx(0.014, 2 * (R_R - 0.05), 0.014), RIM, 3, s * 0.4, R_R, 0, (i * PI) / 2);
    }
    const g = ctx.utils.mergeGeometries(parts);
    g.computeBoundingSphere();
    return g;
  }

  // ---------------------------------------------------------------- sound (synthesised)
  const sfx = {
    ...G.sfx,
    shutter() { for (const at of [0, 0.07]) audio.noise({ dur: 0.04, gain: 0.1, filter: 'highpass', f: 2600, attack: 0.002, at }); },
    ref() { for (const at of [0, 0.16]) audio.tone({ type: 'square', f: 2300, f1: 2500, dur: at ? 0.3 : 0.1, gain: 0.035, attack: 0.01, at }); },   // the judge's whistle
    bell() { for (const at of [0, 0.17]) { audio.tone({ type: 'sine', f: 2350, dur: 0.45, gain: 0.06, attack: 0.002, at }); audio.tone({ type: 'sine', f: 3140, dur: 0.3, gain: 0.03, attack: 0.002, at }); } },
    bump() { audio.noise({ dur: 0.12, gain: 0.12, filter: 'lowpass', f: 420, attack: 0.003 }); },
    scribble() {
      for (let i = 0; i < 3; i++) audio.noise({ dur: 0.09, gain: 0.05, filter: 'bandpass', f: 2600, f1: 4200, q: 3, attack: 0.005, at: i * 0.11 });
      audio.tone({ type: 'sine', f: 1568, dur: 0.6, gain: 0.05, attack: 0.01, at: 0.36 });
    },
    clink(at) { audio.tone({ type: 'sine', f: 2637, dur: 0.25, gain: 0.06, attack: 0.002, at }); audio.tone({ type: 'sine', f: 3951, dur: 0.18, gain: 0.03, attack: 0.002, at: at + 0.012 }); },
    crunch() {
      for (let i = 0; i < 3; i++) audio.noise({ dur: 0.07, gain: 0.1, filter: 'lowpass', f: 2200, attack: 0.003, at: i * 0.12 });
      audio.tone({ type: 'triangle', f: 440, f1: 880, dur: 0.4, gain: 0.05, attack: 0.02, at: 0.4 });
    },
    siren(dur = 5) {
      const ac = audio.ac;
      if (!ac) return;
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1800;
      o.frequency.setValueAtTime(700, t);
      for (let k = 1; k <= dur * 2; k++) o.frequency.linearRampToValueAtTime(k % 2 ? 1250 : 700, t + k * 0.5);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.04, t + 0.15);
      g.gain.setValueAtTime(0.04, t + dur - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f).connect(g).connect(audio.out); o.start(t); o.stop(t + dur + 0.05);
    },
    // Three chambers at about 440, 572 and 765 Hz with weaker 3rd harmonics, onsets about 0.9 s apart, a slight upward
    // drift and a breathy hiss (research 2.2: the 5 s class-change blast). Distance delays, softens and dulls it.
    whistle(dist) {
      const ac = audio.ac;
      if (!ac) return;
      const t0 = ac.currentTime + Math.min(dist / 343, 4), amp = clamp(60 / (dist + 30), 0.04, 1) * 0.1, END = 5;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 9000 / (1 + dist / 180); lp.connect(audio.out);
      [440, 572, 765].forEach((f, i) => {
        const at = t0 + i * 0.9, g = ac.createGain();
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(amp, at + 0.75);
        g.gain.setValueAtTime(amp, t0 + END - 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t0 + END);
        g.connect(lp);
        for (const [m, k] of [[1, 1], [3, 0.25]]) {
          const o = ac.createOscillator(), og = ac.createGain();
          o.frequency.setValueAtTime(f * m * 0.97, at); o.frequency.exponentialRampToValueAtTime(f * m, at + 0.5);
          o.frequency.linearRampToValueAtTime(f * m * 1.01, t0 + END);
          og.gain.value = k; o.connect(og).connect(g); o.start(at); o.stop(t0 + END + 0.05);
        }
      });
      audio.noise({ dur: END, gain: amp * 0.35, filter: 'bandpass', f: 1800, q: 0.7, attack: 0.3, at: t0 - ac.currentTime, dest: lp });
      audio.noise({ dur: 0.35, gain: amp * 0.5, filter: 'highpass', f: 2500, attack: 0.01, at: t0 - ac.currentTime, dest: lp });
    },
  };

  // ---------------------------------------------------------------- markers, touch buttons, gates
  const mark = (id, x, z, label, color = GT.buzz, y) => {
    const k = `trad:${id}`, o = ctx.markers.get(k);
    if (!o || o.x !== x || o.z !== z || o.label !== label) ctx.markers.set(k, { x, z, y, label, color, kind: 'pin' });
  };
  const unmark = (...ids) => ids.forEach((id) => ctx.markers.delete(`trad:${id}`));
  const touch = () => ctx.isTouch || input.state.touch;
  // touch buttons change once the finger lifts (or after 0.5 s): a button rebuilt or moved under a finger loses its
  // pointerup, so its action stays held and the next tap of it is lost. update() flushes the queue.
  const btnQ = new Map();
  let btnT = 0;
  const buttons = (owner, list) => { btnQ.set(owner, list); btnT = ctx.time; };
  function showGates(P, next, finishIdx) {   // the next checkpoint bright, the one after dim, the finish white
    const list = [];
    for (const k of [next, next + 1]) {
      const kk = P === MINI ? k % P.gates.length : k;
      if (kk >= P.gates.length) continue;
      const g = P.gates[kk];
      list.push([g.x, g.z, gateYaw(P, kk), kk === finishIdx ? 5.2 : 4.6, kk === finishIdx ? C.white : k === next ? C.gold : C.dim]);
    }
    if (finishIdx > next + 1) { const g = P.gates[finishIdx]; list.push([g.x, g.z, gateYaw(P, finishIdx), 5.2, C.white]); }
    setGates(list);
    const g = P.gates[next % P.gates.length];
    mark('next', g.x, g.z, P === MINI && next % P.gates.length === 0 ? 'Finish line' : g.name || 'Checkpoint');
  }

  // ---------------------------------------------------------------- 1. the steam whistle
  const wh = { t: 99, acc: 0, lastH: -1, lastT: -1e9 };
  function blow(tick) {   // tick: the clock's own, with the time in the toast; races blow it as well
    sfx.whistle(Math.hypot(A.pos.x - STEAM_AT.x, A.pos.y - STEAM_AT.y, A.pos.z - STEAM_AT.z));
    wh.t = 0; wh.acc = 0;
    const H = Math.floor(ctx.clock.hour);
    if (tick === true) ui.toast(`Steam whistle · ${H % 12 || 12}:55 ${H < 12 ? 'AM' : 'PM'}`, 3200);
    ctx.emit('traditions:whistle', { hour: ctx.clock.hour });
  }
  function whistleTick(dt) {
    const c = ctx.clock, d = c.hour - c.prevHour;
    if (d > 0 && d < 0.02 && ctx.state === 'play' && c.prevHour % 1 < 55 / 60 && c.hour % 1 >= 55 / 60) {   // the clock flowed past :55
      const H = Math.floor(c.hour);   // a jump (settings, rb.hour) never counts, and never twice in the same hour
      if (H >= 7 && H <= 17 && (H !== wh.lastH || (ctx.time - wh.lastT) * c.speed > 12)) { wh.lastH = H; wh.lastT = ctx.time; blow(true); }   // the class-change blasts: 7:55 to 17:55
    }
    if (wh.t < 5) {   // the plume: a dense puff stream for the length of the blast
      wh.t += dt; wh.acc += dt * 14;
      const w = ctx.U.uWind.value, k = 1 - wh.t / 5;
      for (; wh.acc >= 1; wh.acc--) {
        emit(STEAM, STEAM_AT.x + rnd(0.08), STEAM_AT.y + 0.3, STEAM_AT.z + rnd(0.08), w.x * 1.5 + rnd(0.5), 2.2 + 2.2 * k + Math.random(), w.y * 1.5 + rnd(0.5),
          3 + Math.random() * 1.4, 0.8 + Math.random() * 0.5, C.steam);
      }
    }
  }

  // ---------------------------------------------------------------- 2. Steal the T (as Buzz)
  const MID = new THREE.Vector3(414, 0, 239);   // midfield, Bobby Dodd Stadium
  MID.y = col.groundAt(MID.x, MID.z);
  // The getaway: Buzz is slow with the T (ctx.activity.maxSpeed), the beams never give up, and the T has to pose for
  // three photos (any order) before midfield takes it. Tower, Wreck garage, Campanile, Tech Green, midfield: about 1 km.
  const T_SPEED = 9.6, SHOT_R = 12, SHOT_T = 1.5, SHOT_H = 45, CALM = 3, DOOR = [242.2, 258.05];
  const heist = { on: false, t: 0, heat: 0, calm: 0, lit: 0, clone: null, orig: null, back: 0, seen: false, cue: 0, shots: [] };
  const SHOTS = [['Wreck garage', -58.5, 134.2], ['Campanile', -78.9, 39.3], ['Tech Green', 0, 0]].map(([name, x, z]) => ({ name, x, z }));
  const tAnchor = () => { const a = ctx.anchors.techTowerT; return a && a.object ? a : null; };
  const FAR = new THREE.Vector3(1e6, 0, 1e6);
  async function stealT() {
    const a = tAnchor(), B = ctx.buzz;
    if (heist.on || heist.back > 0 || !a || !a.object.visible || !B || A.mode !== 'buzz' || B.carrying) return false;
    if (!(await G.claim('Steal the T', () => endHeist('stop'), { maxSpeed: T_SPEED, party: 'stealT' }))) return false;
    const clone = a.object.clone();
    clone.name = 'traditions:T'; clone.visible = true;
    a.object.updateWorldMatrix(true, false);
    a.object.matrixWorld.decompose(clone.position, clone.quaternion, clone.scale);
    ctx.castShadow(clone);
    a.object.visible = false;
    B.carry(clone);
    Object.assign(heist, { on: true, t: 0, heat: 0, calm: CALM, lit: 0, clone, orig: a.object, seen: false, cue: 0, shots: SHOTS.map(() => 0) });
    for (const L of LIGHTS) { L.spot = null; L.next = 0; L.tx = L.ty = L.tz = undefined; L.lure = 0; }
    sfx.siren(6);
    ui.banner('THE T IS YOURS', 'Three photo stops, then midfield. Walls hide you from the lights.', 3800);
    if (ctx.party?.playing) { heist.at = A.pos.clone(); G.countdown(4.2, null, 'Three photos, then midfield.'); }   // all fly off together
    heistMarks();
    return true;
  }
  function heistMarks() {   // the photo stops still to do, then midfield
    const left = SHOTS.filter((o, i) => { const todo = heist.shots[i] < SHOT_T; if (todo) mark(`shot${i}`, o.x, o.z, `Photo · ${o.name}`, '#BBE6F2'); else unmark(`shot${i}`); return todo; });
    if (!left.length) mark('drop', MID.x, MID.z, 'Midfield · plant the T', GT.buzz, MID.y);
    setGates((left.length ? left : [MID]).flatMap((o) => [0, PI].map((yaw) => [o.x, o.z, yaw, left.length ? SHOT_R : 9, left.length ? C.burdell : C.gold, true])));
    heist.left = left.length;
  }
  function restoreT() {   // our copy leaves the world, the real T is back on the tower
    const c = heist.clone;
    if (c) { ctx.uncastShadow(c); c.removeFromParent(); heist.clone = null; }
    if (heist.orig) heist.orig.visible = true;
    heist.orig = null; heist.back = 0;
  }
  const HEIST_OUT = { busted: ['Busted', 'Campus police kept the lights on you.'], lost: ['The T slipped away', 'You let go of it before midfield.'] };
  const TODAY = { k: 'Today', v: 'Banned: the climb is dangerous' };   // research/tech_tower.md, the 1999 ban
  function endHeist(why) {
    if (!heist.on) return;
    heist.on = false;
    let o = null;
    if (why !== 'done' && ctx.buzz?.carrying) { try { o = ctx.buzz.drop(); } catch (e) { ctx.report('traditions', e); } }   // only ours while the heist runs
    G.release();
    beams.visible = false;
    setGates([]); unmark('drop', 'shot0', 'shot1', 'shot2');
    ui.panel('trad:race', null);
    if (why === 'busted' && o) { placeT(o, o.position.x, o.position.z); heist.back = 5; sfx.siren(2.5); }   // it lies where you dropped it, then goes home
    else if (why !== 'done') restoreT();
    const out = HEIST_OUT[why];
    if (out) G.finish({ id: 'stealT', title: out[0], lines: [{ k: 'Why', v: out[1] }, { k: 'Photos', v: `${SHOTS.length - heist.left} of ${SHOTS.length}` }, TODAY], retry: againT });
  }
  function placeT(o, x, z) {
    root.add(o);
    o.position.set(x, col.groundAt(x, z, o.position.y) + 0.66, z);
    o.rotation.set(0, PI / 2, 0);   // at midfield it faces the west stands
    o.scale.set(1, 1, 1);
    o.visible = true;
  }
  // To the tower's east T as Buzz: the prompt at the tower door, and Retry.
  function toT() {
    const a = tAnchor();
    if (!a) return false;
    if (A.mode !== 'buzz') A.setMode('buzz');
    if (A.mode !== 'buzz') { ui.toast('Change back to walking first.'); return false; }
    restoreT();
    const f = a.face ?? PI / 2, n = ctx.party?.playing ? ctx.party.slot : 0, d = Math.ceil(n / 2) * (n % 2 ? 1.6 : -1.6);   // a party hovers side by side (G.spot looks at the ground)
    teleport(a.pos.x + Math.sin(f) * 4 + Math.cos(f) * d, a.pos.z - Math.cos(f) * 4 + Math.sin(f) * d, f + PI, a.pos.y - 1.2);   // in front of the letter, looking at it
    return true;
  }
  const againT = () => toT() && stealT();
  function deliver() {
    if (heist.calm < CALM) { ui.toast('Lose the lights first.', 1800); sfx.beep(330, 0.2); return; }
    const B = ctx.buzz;
    let o = null;
    try { o = B && B.carrying ? B.drop() : null; } catch (e) { ctx.report('traditions', e); }
    o = o || heist.clone;
    if (!o) return;
    heist.clone = o;
    placeT(o, MID.x, MID.z);
    const time = heist.t;
    S.tCount++; store();
    endHeist('done');
    heist.back = 45;   // it goes back on the tower after a while
    confetti(MID.x, MID.y + 1.5, MID.z, 90);
    sfx.fanfare(); sfx.cheer();
    G.finish({
      id: 'stealT', title: 'Planted at midfield', value: time, retry: againT,
      lines: [{ k: 'Heist', v: `No. ${S.tCount}` }, { k: 'In the lights', v: `${heist.lit.toFixed(1)} s` }, TODAY],
    });
    ctx.emit('traditions:done', { name: 'Steal the T', time, best: G.get('stealT').best });
  }
  // changing back from Buzz sets the load down: at midfield that plants it; anywhere else heistTick calls it lost next frame
  ctx.on('buzz:drop', (e) => { if (heist.on && e.auto && e.object === heist.clone && !heist.left && Math.hypot(A.pos.x - MID.x, A.pos.z - MID.z) < 16) deliver(); });
  ctx.on('teleport', () => { if (heist.on) endHeist('lost'); if (team.on && !team.warping) endTeam('lost'); });   // no shortcuts with the T
  function heistTick(dt) {
    if (!heist.on) return;
    const B = ctx.buzz, p = A.pos, v = A.vel;
    if (A.mode !== 'buzz' || !B || !B.carrying) { endHeist('lost'); return; }
    if (G.counting > 0) { p.copy(heist.at); v.set(0, 0, 0); return; }
    heist.t += dt;
    G.progress(heist.shots.reduce((n, t) => n + Math.min(1, t / SHOT_T), 0) / (SHOTS.length + 1));   // the plant is the last step
    if (heist.left) SHOTS.forEach((o, i) => {   // hover in the ring until the shutter clicks
      if (heist.shots[i] >= SHOT_T || Math.hypot(p.x - o.x, p.z - o.z) > SHOT_R || p.y - hAt(o.x, o.z) > SHOT_H) return;
      if ((heist.shots[i] += dt) < SHOT_T) return;
      sfx.shutter(); _p.set(p.x, p.y + 1, p.z); sparkle(_p, C.white, 14, 1.2);
      heistMarks();
      ui.toast(heist.left ? `${o.name}: got it. ${heist.left} to go.` : 'All three photos. To midfield!', 2200);
    });
    const lit = aimLights(dt, p, v, heist.t);
    const fade = clamp((heist.t - 0.8) / 1.2, 0, 1), seen = lit && fade > 0.5;
    uBeamK.value = fade * (0.12 + 0.33 * ctx.U.uNight.value);
    beams.visible = fade > 0;
    if (seen) heist.lit += dt;
    if (seen && !heist.seen && heist.t > heist.cue) { heist.cue = heist.t + 5; sfx.beep(440, 0.25); ui.toast('Spotted! Weave, or get behind a wall.', 1600); }
    heist.seen = seen;
    heist.heat = clamp(heist.heat + (seen ? dt / 3 : -dt / 5), 0, 1);
    heist.calm = heist.heat < 0.15 ? heist.calm + dt : 0;
    if (heist.heat >= 1) endHeist('busted');
  }

  // Each beam follows the light nearest to Buzz (p) that no other beam uses, hunts him with a lag (the third one aims
  // ahead of him, so straight lines get caught), and loses him behind walls. clock: the heist's. Together (lureAt given)
  // the lights are quicker, so a holder flying straight is caught too, and a light can be lured (L.lure: until when,
  // L.who: whom lureAt(who) finds): it turns to that Buzz and sees nobody. -> is p in a beam
  function aimLights(dt, p, v, clock, lureAt) {
    let lit = false;
    for (let i = 0; i < LIGHTS.length; i++) {
      const L = LIGHTS[i], lure = L.spot && L.lure > ctx.time ? lureAt(L.who) : null;
      if (!lure && ((L.next -= dt) <= 0 || !L.spot)) {
        L.next = 0.7;
        let best = L.spot, bd = best ? Math.hypot(best[0] - p.x, best[2] - p.z) - 40 : Infinity;
        for (const q of lureAt ? LAMPS : SOLO_LAMPS) if (q !== L.spot && q !== LIGHTS[(i + 1) % 3].spot && q !== LIGHTS[(i + 2) % 3].spot) { const d = Math.hypot(q[0] - p.x, q[2] - p.z); if (d < bd) { bd = d; best = q; } }
        if (best !== L.spot) { L.spot = best; L.age = 0; L.ax = (best[0] + p.x) / 2 + G.rand() * 50 - 25; L.ay = p.y + 10; L.az = (best[2] + p.z) / 2 + G.rand() * 50 - 25; }
      }
      const [sx, sy, sz] = L.spot;
      L.age += dt;
      const see = !lure && Math.hypot(p.x - sx, p.z - sz) < BEAM_R && col.segmentHit(sx, sy, sz, p.x, p.y + 0.8, p.z) >= 1;
      const w = lure ? 1.5 : see ? (lureAt ? 5 : 10) * Math.abs(Math.sin(clock * 0.5 + L.ph)) : 14, lead = see ? L.lead : 0;   // it wavers on and off him; hidden, it sweeps wide around the last place it looked
      if (see) { L.tx = p.x + v.x * lead; L.ty = p.y + 0.8; L.tz = p.z + v.z * lead; }
      if (lure) { L.tx = lure.x; L.ty = lure.y + 1.4; L.tz = lure.z; }
      const dx = (L.tx ?? L.ax) + Math.sin(ctx.time * 0.7 + L.ph) * w - L.ax, dy = (L.ty ?? L.ay) - L.ay, dz = (L.tz ?? L.az) + Math.cos(ctx.time * 0.6 + L.ph) * w - L.az;
      const v0 = lure ? L.v * 3 : lureAt ? L.v + 6 : L.v, k = lureAt ? 0.5 : 0.25;   // a lured one swings round fast
      const d = Math.hypot(dx, dy, dz) || 1, step = Math.min(d, (v0 + k * d) * dt) / d;
      L.ax += dx * step; L.ay += dy * step; L.az += dz * step;
      const len = drawBeam(i, L);
      const px = p.x - sx, py = p.y + 0.5 - sy, pz = p.z - sz, t = px * _d.x + py * _d.y + pz * _d.z;
      if (see && t > 0 && t < len) {
        const r = BR0 + (BR1 * t) / len, ex = px - _d.x * t, ey = py - _d.y * t, ez = pz - _d.z * t;
        if (ex * ex + ey * ey + ez * ez < r * r) lit = true;
      }
    }
    beams.instanceMatrix.needsUpdate = true;
    return lit;
  }
  function drawBeam(i, L) {   // -> its length; _d: its direction
    const [sx, sy, sz] = L.spot;
    _d.set(L.ax - sx, L.ay - sy, L.az - sz);
    const len = (_d.length() + 30) * clamp(L.age / 0.8, 0.01, 1);   // a light that has just come on shoots its beam up
    _d.normalize();
    beams.setMatrixAt(i, _m.compose(_p.set(sx, sy, sz), _q.setFromUnitVectors(UP, _d), _s.set(1, len, 1)));
    return len;
  }

  // ---------------------------------------------------------------- 2b. Steal the T together (a party of two or more)
  // One T for the party, passed from Buzz to Buzz (Q, to the teammate nearest the middle of the view), and as many
  // drop-offs as players (steal_t_coop.js has the rules and their numbers). The lights hunt whoever holds it: one team
  // meter, and when it fills the holder and the T are back at Tech Tower. The others are fast and may distract (F): Buzz
  // waves, and the lights near him turn to him for a while. The host's browser runs the lights, the meter, catches,
  // pick-ups and drop-offs (party.js, live) and sends it all as 'state' five times a second; the rest is drawn from that.
  const TEAM = 'Steal the T together', RU = Co.RULE;
  const team = { on: false, s: null, round: 0, me: 0, codes: new Map(), ids: new Map(), obj: null, sendT: 0, now: false, cool: 0, aim: null, was: null, at: null,
    warping: false, last: null, wait: 0, won: null, most: 0, dist: new Map(), idle: { c: 0, t: 0 }, prev: { x: 0, y: 0, z: 0, c: 0 }, vel: new THREE.Vector3(), btn: '' };
  const _w = new THREE.Vector3();
  const myId = () => ctx.multiplayer?.net?.id || 'me';
  const runs = () => !ctx.party?.mine || ctx.party.isHost;   // this browser runs the world
  const nameOf = (c) => { const id = team.ids.get(c); return c === team.me ? 'You' : (id && ctx.multiplayer?.net?.nameOf(id)) || 'A teammate'; };
  function roster() {   // the codes of those in the round now (party.js: not done, not waiting, connected), this player first
    team.codes.clear(); team.ids.clear();
    team.codes.set(myId(), team.me); team.ids.set(team.me, myId());
    for (const o of ctx.party?.others() || []) { const c = Co.code(o.id, team.round); team.codes.set(o.id, c); team.ids.set(c, o.id); }
    return [...team.ids.keys()];
  }
  const remote = (id) => ctx.scene.children.find((o) => o.name === 'remote-player' && o.userData.playerId === id) || null;
  function where(c) {   // a player's place: this one's own; the others' as the network last gave it (host) or as drawn
    if (c === team.me) return A.pos;
    const id = team.ids.get(c), q = id && ctx.multiplayer?.net?.posOf(id);
    return q || remote(id)?.position || null;
  }
  function towerSpot() {   // in front of the east T, as toT() puts you
    const a = tAnchor(), f = a.face ?? PI / 2;
    return { x: a.pos.x + Math.sin(f) * 4, z: a.pos.z - Math.cos(f) * 4, y: a.pos.y - 1.2, yaw: f + PI };
  }

  async function teamStart(seed, late) {
    const p = ctx.party?.mine, a = tAnchor(), n = p ? p.members.filter((m) => !m.wait).length : 1;
    if (!late && n < 2) return againT();   // a party of one plays the heist alone
    if (!a || !p || !toT()) return false;
    if (!(await G.claim(TEAM, () => endTeam('stop'), { party: 'stealT', fire: distract }))) return false;
    restoreT();
    const o = a.object.clone();
    o.name = 'traditions:T'; o.visible = true;
    a.object.updateWorldMatrix(true, false);
    a.object.matrixWorld.decompose(o.position, o.quaternion, o.scale);
    ctx.castShadow(o);
    root.add(o);
    const first = p.members.find((m) => !m.wait) || { id: myId() };
    Object.assign(team, { on: true, round: p.round, me: Co.code(myId(), p.round), obj: o, sendT: 0, now: true, cool: 0, aim: null, at: A.pos.clone(), wait: 0, won: null, most: 0, btn: '' });
    team.dist.clear(); team.idle.c = 0;
    o.visible = false;   // the tower's own until GO
    team.s = Co.fresh(Co.pickDrops(seed, n), Co.code(first.id, p.round), a.pos.x, a.pos.y, a.pos.z);
    team.was = { ...team.s };
    if (late) { team.s.want = 0; if (team.last?.[1] === team.round) hear(team.last[0], team.last[2], true); }   // the world as it is
    for (const L of LIGHTS) { L.spot = null; L.next = 0; L.tx = L.ty = L.tz = undefined; L.lure = 0; }
    roster();
    sfx.siren(4);
    if (!late) G.countdown(4.2, null, `${Co.count(team.s.want)} drop-offs. Pass the T with ${touch() ? 'the gold button' : 'Q'}.`);
    ui.banner('STEAL THE T TOGETHER', `${team.s.holder === team.me ? 'You have the T.' : `${nameOf(team.s.holder)} has the T.`} Bring it to every drop-off.`, 3800);
    teamMarks();
    return true;
  }
  function endTeam(why) {
    if (!team.on) return;
    team.on = false;
    const B = ctx.buzz, o = team.obj, s = team.s;
    if (B?.carrying === o) { try { B.drop(); } catch (e) { ctx.report('traditions', e); } }
    team.obj = null;
    for (const [id, t] of theirs) { t.removeFromParent(); theirs.delete(id); }
    beams.visible = false;
    setGates([]); unmark('tloose', 'tholder', ...Co.DROPS.map((_, i) => `drop${i}`));
    ui.panel('trad:race', null);
    buttons('trad:team', []);
    if (team.cool > 0 || B?.waving) B?.wave(0);
    G.release();
    if (why === 'won') {   // it stays in the last ring for a while, then goes home (the solo heist's way)
      const d = Co.DROPS[team.won ?? 0];
      heist.clone = o; heist.orig = tAnchor()?.object || null; heist.back = 45;
      placeT(o, d[1], d[2]);
      if (heist.orig) heist.orig.visible = false;
      const y = col.groundAt(d[1], d[2]);
      confetti(d[1], y + 1.5, d[2], 90);
      sfx.fanfare(); sfx.cheer();
      G.finish({
        id: 'stealTteam', title: 'Every drop-off done', value: s.t, unit: 's', lowerIsBetter: true,
        lines: [{ k: 'Team', v: `${team.most} Buzz` }, { k: 'Drop-offs', v: String(Co.count(s.want)) }, { k: 'Passes', v: String(s.passes) }, { k: 'Sent back', v: String(s.busts) }, TODAY],
      });
      ctx.emit('traditions:done', { name: TEAM, time: s.t, best: G.get('stealTteam').best });
      return;
    }
    if (o) { ctx.uncastShadow(o); o.removeFromParent(); }
    if (tAnchor()) tAnchor().object.visible = true;
    if (why === 'lost') G.finish({ id: 'stealTteam', title: 'Out of the heist', lines: [{ k: 'Why', v: 'You stopped being Buzz, or left the place' }, { k: 'Drop-offs', v: `${Co.count(s.done)} of ${Co.count(s.want)}` }] });
  }

  // Q, by the holder: the T flies to the teammate nearest the middle of the view
  function pass() {
    const to = team.codes.get(team.aim);
    if (!team.on || team.s.holder !== team.me || team.s.to) return;
    if (!to) { ui.toast(`No teammate in view within ${RU.reach} m.`, 1500); sfx.beep(330, 0.2); return; }
    if (runs()) hostPass(team.me, to); else ctx.party.send('tpass', [to], 'host');
  }
  // F, by the others: Buzz waves his arms and wags his stinger; the lights near him turn to him for RU.lure s
  function distract() {
    const s = team.s;
    if (!team.on || G.counting > 0) return;
    if (s.holder === team.me) { ui.toast('Whoever has the T cannot distract. Pass it first.', 2200); sfx.beep(330, 0.2); return; }
    if (team.cool > 0) { ui.toast(`Distract again in ${Math.ceil(team.cool)} s.`, 1500); sfx.beep(330, 0.2); return; }
    if (!LIGHTS.some((L) => L.spot && Math.hypot(L.spot[0] - A.pos.x, L.spot[2] - A.pos.z) < RU.lureR)) { ui.toast('No searchlight near enough. Get closer to the T.', 2200); sfx.beep(330, 0.2); return; }
    team.cool = RU.cool;
    ctx.buzz?.wave(RU.lure);
    sfx.ref();
    if (runs()) lure(team.me);
    ctx.party?.send('tdist', [A.pos.x, A.pos.y, A.pos.z]);   // the others see him wave; the host turns the lights
  }
  function lure(c) {   // host
    const p = where(c);
    if (!p) return;
    for (const L of LIGHTS) if (L.spot && Math.hypot(L.spot[0] - p.x, L.spot[2] - p.z) < RU.lureR) { L.lure = ctx.time + RU.lure; L.who = c; }
    team.dist.set(c, ctx.time);   // the next state, at most 0.2 s on, carries the turned lights
  }
  function hostPass(from, to) {
    const s = team.s, ros = roster(), a = where(from), b = where(to);
    if (from !== s.holder || to === from || !ros.includes(to) || !a || !b || Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > RU.reach + 10) return;
    Object.assign(s, { x: a.x, y: a.y, z: a.z, to, f: 0, holder: 0, hover: -1, hoverT: 0 });
    s.passes++;
    team.now = true;
  }
  ctx.party?.on('state', (from, n) => {
    if (!Co.check(n)) return;
    team.last = [from, n[1], n];   // one who joins late starts from it
    hear(from, n);
  });
  ctx.party?.on('tpass', (from, n) => { if (team.on && runs() && team.s.holder === team.codes.get(from) && Number.isInteger(n[0])) hostPass(team.codes.get(from), n[0]); });
  ctx.party?.on('tdist', (from) => {
    if (!team.on) return;
    const o = remote(from);
    if (o) o.userData.wave = ctx.time + RU.lure;   // buzz.js waves that Buzz
    const c = team.codes.get(from);   // the host keeps the cooldown too: a sender's own count is not to be trusted
    if (runs() && c && c !== team.s.holder && !(ctx.time - team.dist.get(c) < RU.cool - 0.5)) lure(c);
  });
  function hear(from, n, first = false) {   // the host's world
    if (!team.on || (!first && (runs() || from !== ctx.party?.mine?.host))) return;
    const u = Co.unpack(n), late = !team.s.want;
    if (u.round !== team.round) return;
    delete u.round;
    Object.assign(team.s, u);
    if (late) team.was = { ...team.s };   // one who joins late hears nothing of what happened before
    team.s.lights.forEach(([k, x, y, z], i) => {   // the lights as the host aims them: here they ease there
      const L = LIGHTS[i];
      if (!LAMPS[k]) { L.spot = null; return; }
      if (L.spot !== LAMPS[k]) { L.spot = LAMPS[k]; L.age = 0; L.ax = x; L.ay = y; L.az = z; }
      L.rx = x; L.ry = y; L.rz = z;
    });
  }

  function hostTick(dt) {
    const s = team.s, ros = roster();
    s.t += dt;
    s.grace = Math.max(0, s.grace - dt);
    if (s.holder && !ros.includes(s.holder)) {   // the holder left or lost the connection: the T falls where they were
      Object.assign(s, { holder: 0, loose: 0, hover: -1, hoverT: 0 });
      s.y = col.groundAt(s.x, s.z, s.y);
      team.now = true;
    }
    if (s.to && (s.f = Math.min(1, s.f + dt / RU.fly)) >= 1) {   // a pass lands
      const b = ros.includes(s.to) && where(s.to);
      if (b) Object.assign(s, { holder: s.to, x: b.x, y: b.y, z: b.z }); else Object.assign(s, { loose: 0, y: col.groundAt(s.x, s.z, s.y) });
      s.to = 0; s.f = 0;
      team.now = true;
    }
    let p = null;
    if (s.holder) {
      p = where(s.holder);
      if (p) { s.x = p.x; s.y = p.y; s.z = p.z; }
      // a holder who has not moved for RU.idle s (walked off, or hid the tab: the connection, and so the T, stays) lets a
      // teammate right by them take it
      const I = team.idle;
      if (!p || I.c !== s.holder || Math.hypot(p.x - I.x, p.y - I.y, p.z - I.z) > 1) Object.assign(I, { c: s.holder, x: p?.x, y: p?.y, z: p?.z, t: 0 });
      else if ((I.t += dt) > RU.idle) for (const c of ros) {
        const q = c !== s.holder && where(c);
        if (q && Math.hypot(q.x - p.x, q.z - p.z) < RU.pick && Math.abs(q.y - p.y) < 4) { Object.assign(s, { holder: c, hover: -1, hoverT: 0 }); p = q; team.now = true; break; }
      }
    } else if (!s.to) {   // loose: whoever comes near takes it; nobody for a while, and facilities take it home
      const tower = s.loose < 0, a = tAnchor();
      if (!tower && (s.loose += dt) > RU.loose && a) { Object.assign(s, { loose: -1, x: a.pos.x, y: a.pos.y, z: a.pos.z }); team.now = true; }
      for (const c of ros) {
        const q = where(c);
        if (!q || Math.hypot(q.x - s.x, q.z - s.z) > (tower ? 8 : RU.pick) || q.y - s.y > (tower ? 10 : 8) || q.y - s.y < -4) continue;
        Object.assign(s, { holder: c, loose: 0, x: q.x, y: q.y, z: q.z });
        team.now = true;
        break;
      }
    }
    // the holder's speed, for the light that aims ahead of him
    const P = team.prev;
    if (p && P.c === s.holder && dt > 0) team.vel.set((p.x - P.x) / dt, 0, (p.z - P.z) / dt).multiplyScalar(0.3).add(team.vel.multiplyScalar(0.7));
    else team.vel.set(0, 0, 0);
    Object.assign(P, { x: s.x, y: s.y, z: s.z, c: s.holder });
    // drop-offs: the holder hovers in a ring
    let inRing = -1;
    if (p) Co.DROPS.forEach(([, x, z], i) => { if ((s.want & ~s.done & (1 << i)) && Math.hypot(p.x - x, p.z - z) < RU.ring && p.y - hAt(x, z) < RU.high) inRing = i; });
    if (inRing !== s.hover) { s.hover = inRing; s.hoverT = 0; }
    if (inRing >= 0 && (s.hoverT += dt) >= RU.hover) {
      s.done |= 1 << inRing; s.hover = -1; s.hoverT = 0; team.now = true;
      if (s.done === s.want) { s.won = 1; s.t = Math.round(s.t * 100) / 100; team.won = inRing; }   // as pack() sends it: one time on every card
    }
    // the lights: after the T where it is, and the meter only for a holder
    _w.set(s.x, s.y, s.z);
    const lit = aimLights(dt, p || _w, team.vel, s.t, where), seen = !!p && lit && s.grace <= 0 && s.t > 1.5;
    s.seen = seen ? 1 : 0;
    s.heat = Co.heat(s.heat, seen, dt);
    s.lured = LIGHTS.reduce((m, L, i) => m | (L.spot && L.lure > ctx.time ? 1 << i : 0), 0);
    if (s.heat >= 1) {   // sent back: the holder and the T to the tower; what is done stays done
      const a = tAnchor();
      Object.assign(s, { heat: 0, grace: RU.grace, hover: -1, hoverT: 0 });
      if (a) Object.assign(s, { x: a.pos.x, y: a.pos.y, z: a.pos.z });
      s.busts++;
      for (const L of LIGHTS) { L.spot = null; L.next = 0; L.tx = L.ty = L.tz = undefined; L.lure = 0; }
      team.now = true;
    }
    s.lights = LIGHTS.map((L) => [L.spot ? LAMPS.indexOf(L.spot) : -1, L.ax, L.ay, L.az]);
    if ((team.sendT += dt) >= 0.2 || team.now) { team.sendT = 0; team.now = false; ctx.party?.send('state', Co.pack(s, team.round)); }
  }
  function followTick(dt) {   // not the host: the clock, a pass in the air and the lights go on between the host's states
    const s = team.s, k = 1 - Math.exp(-6 * dt);
    if (!s.won) s.t += dt;
    if (s.to) s.f = Math.min(1, s.f + dt / RU.fly);
    LIGHTS.forEach((L, i) => {
      if (!L.spot) { beams.setMatrixAt(i, _m.makeScale(0, 0, 0)); return; }
      L.age += dt;
      L.ax += (L.rx - L.ax) * k; L.ay += (L.ry - L.ay) * k; L.az += (L.rz - L.az) * k;
      drawBeam(i, L);
    });
    beams.instanceMatrix.needsUpdate = true;
  }

  function teamTick(dt) {
    if (!team.on) return;
    const B = ctx.buzz, s = team.s;
    if (A.mode !== 'buzz' || !B) { endTeam('lost'); return; }
    if (G.counting > 0) { A.pos.copy(team.at); A.vel.set(0, 0, 0); return; }
    if (!s.want) { if ((team.wait += dt) > 6) { ui.toast('That heist is played alone. Join the next round.', 3600); endTeam('stop'); } return; }   // late: no world from the host yet
    if (runs()) hostTick(dt); else { roster(); followTick(dt); }
    team.cool = Math.max(0, team.cool - dt);
    team.most = Math.max(team.most, team.ids.size);
    const mine = s.holder === team.me, act = ctx.activity;
    if (act && act.name === TEAM) { act.maxSpeed = mine ? T_SPEED : 0; act.noSprint = mine; }
    // the T: under this Buzz, under another one's, in the air, on the ground, or back on the tower
    const o = team.obj, a = tAnchor();
    if (mine && B.carrying !== o && !B.carrying) {
      if (!o.parent) root.add(o);
      o.visible = true;
      o.position.set(A.pos.x, A.pos.y - 1.2, A.pos.z);
      o.updateMatrixWorld(true);
      B.carry(o);
    } else if (!mine && B.carrying === o) B.drop();
    if (!mine) {
      if (!o.parent) root.add(o);
      const holder = s.holder && !s.to ? remote(team.ids.get(s.holder)) : null;
      o.visible = !holder && !(!s.holder && !s.to && s.loose < 0);
      if (s.to) {
        const b = where(s.to) || s;
        Co.arc({ x: s.x, y: s.y - 1.4, z: s.z }, { x: b.x, y: b.y - 1.4, z: b.z }, s.f, _w);
        o.position.copy(_w); o.rotation.set(0, PI / 2 + s.f * TAU, 0);
      } else if (!s.holder && s.loose >= 0) placeT(o, s.x, s.z);
      else if (s.holder && !holder) { o.position.set(s.x, s.y - 1.6, s.z); o.rotation.set(0, PI / 2, 0); }
    }
    if (a) a.object.visible = !s.holder && !s.to && s.loose < 0;
    theirTs(s.holder && !s.to && !mine ? team.ids.get(s.holder) : null);
    // whom a pass would go to
    team.aim = null;
    if (mine && !s.to && team.codes.size > 1) {
      const mates = [];
      for (const [id, c] of team.codes) { if (c === team.me) continue; const q = remote(id); if (q) mates.push({ id, x: q.position.x, y: q.position.y, z: q.position.z }); }
      ctx.camera.getWorldDirection(_d);
      team.aim = Co.passTarget(A.pos, ctx.camera.position, _d, mates, (m) => col.segmentHit(A.pos.x, A.pos.y + 0.5, A.pos.z, m.x, m.y + 0.5, m.z) >= 1);
    }
    const fade = clamp((s.t - 0.8) / 1.2, 0, 1);
    uBeamK.value = fade * (0.12 + 0.33 * ctx.U.uNight.value);
    beams.visible = fade > 0 && LIGHTS.some((L) => L.spot);
    G.progress(Co.count(s.done) / Co.count(s.want));
    react();
  }
  // What changed since the last frame, as this player sees and hears it
  function react() {
    const s = team.s, w = team.was, mine = s.holder === team.me;
    if (s.holder !== w.holder && s.holder) {
      if (mine) { ui.toast(`You have the T: slow, no sprint. ${touch() ? 'Look at a teammate and tap Pass.' : 'Look at a teammate and press Q to pass.'}`, 2600); sfx.gate(); }
      else if (!w.to || w.to !== s.holder) ui.toast(`${nameOf(s.holder)} has the T.`, 1800);
    }
    if (s.passes > w.passes) audio.noise({ dur: 0.5, gain: 0.05, filter: 'bandpass', f: 900, f1: 2400, q: 1.2, attack: 0.05 });
    if (s.busts > w.busts) {
      sfx.siren(2.5);
      if (mine) {
        const t = towerSpot();
        team.warping = true; teleport(t.x, t.z, t.yaw, t.y); team.warping = false;
        ui.toast('Spotted too long: you and the T are back at Tech Tower.', 3200);
      } else ui.toast(`${nameOf(s.holder)} was spotted too long: back at Tech Tower with the T.`, 3200);
    }
    if (s.done !== w.done) {
      Co.DROPS.forEach(([name, x, z], i) => {
        if (!(s.done & ~w.done & (1 << i))) return;
        sfx.shutter(); _w.set(x, col.groundAt(x, z) + 2, z); sparkle(_w, C.white, 14, 1.2);
        const left = Co.count(s.want & ~s.done);
        if (left) ui.toast(`${name}: done. ${left} to go.`, 2200);
      });
      teamMarks();
    }
    if (!s.holder && !s.to && (w.holder || w.to || (w.loose < 0) !== (s.loose < 0))) ui.toast(s.loose < 0 ? 'Facilities took the T back to Tech Tower. Fetch it.' : 'The T fell. Fly over it to pick it up.', 2600);
    if (!s.seen !== !w.seen && s.seen && mine) { sfx.beep(440, 0.25); }
    team.was = { ...s };
    if (s.won) { team.won = team.won ?? Co.DROPS.findIndex((_, i) => (s.done & (1 << i)) && !(w.done & (1 << i))); endTeam('won'); }
  }
  function teamMarks() {   // the rings still to do, the nearest four drawn (eight arch halves at most)
    const s = team.s, left = Co.DROPS.map((d, i) => [d, i]).filter(([, i]) => s.want & ~s.done & (1 << i));
    Co.DROPS.forEach(([name, x, z], i) => { if (left.some(([, j]) => j === i)) mark(`drop${i}`, x, z, `Drop-off · ${name}`, '#BBE6F2'); else unmark(`drop${i}`); });
    left.sort((m, n) => Math.hypot(m[0][1] - s.x, m[0][2] - s.z) - Math.hypot(n[0][1] - s.x, n[0][2] - s.z));
    setGates(left.slice(0, 4).flatMap(([[, x, z]]) => [0, PI].map((yaw) => [x, z, yaw, RU.ring, C.burdell, true])));
  }
  function teamHud() {
    const s = team.s, mine = s.holder === team.me, key = (k) => (touch() ? '' : `<b>${k}</b> `);
    if (!s.want) { ui.panel('trad:race', `${big(TEAM, '…')}<div>Waiting for the host</div>`); return; }
    const q = s.holder && !mine && where(s.holder), near = q && Math.hypot(q.x - A.pos.x, q.z - A.pos.z) < 10;
    const who = s.to ? `The T is in the air to ${nameOf(s.to)}` : mine ? 'You have the T: slow, no sprint' : near ? `${nameOf(s.holder)} has the T. If they stop playing, fly right up to take it` : s.holder ? `${nameOf(s.holder)} has the T` : s.loose < 0 ? 'The T is back on Tech Tower' : 'The T is loose: fly over it';
    const drops = Co.DROPS.map(([name], i) => [name, i]).filter(([, i]) => s.want & (1 << i)).map(([name, i]) => {
      const ok = s.done & (1 << i);
      return `<div style="opacity:${ok ? 0.6 : 1}">${ok ? '✓' : '◇'} ${name}</div>${s.hover === i ? bar(s.hoverT / RU.hover, '#BBE6F2') : ''}`;
    }).join('');
    const lured = Co.count(s.lured), act = mine ? (team.aim ? `${key('Q')}Pass to ${nameOf(team.codes.get(team.aim))}` : `Pass: look at a teammate within ${RU.reach} m`)
      : team.cool > 0 ? `Distract in ${Math.ceil(team.cool)} s` : `${key('F')}Distract: ready`;
    ui.panel('trad:race', `${big(TEAM, fmt(s.t))}<div>${who}</div>${drops}<div style="margin-top:4px">Spotted ${Math.round(s.heat * 100)}%${lured ? ` · ${lured} light${lured > 1 ? 's' : ''} distracted` : ''}</div>${bar(s.heat, s.seen || s.heat > 0.6 ? '#FF6B5A' : GT.buzz)}<div style="margin-top:4px">${act}</div>`);
    // where the T is, on the map and over the world
    if (q) mark('tholder', Math.round(q.x), Math.round(q.z), `The T · ${nameOf(s.holder)}`, GT.buzz); else unmark('tholder');
    if (!s.holder && !s.to) mark('tloose', s.x, s.z, 'The T', GT.buzz, s.y - 3); else unmark('tloose');
    const label = mine ? '' : team.cool > 0 ? `WAIT ${Math.ceil(team.cool)}` : 'DISTRACT';
    if (label !== team.btn) { team.btn = label; buttons('trad:team', [{ action: 'fire', label: label || 'DISTRACT', hidden: !label }]); }
  }

  // ---------------------------------------------------------------- 3. the Freshman Cake Race
  const hillA = CAKE.gates.findIndex((g) => g.name === 'Freshman Hill'), hillB = CAKE.gates.findIndex((g) => g.name === 'Cherry Street');
  const sHillA = CAKE.gates[hillA].s, sHillB = CAKE.gates[hillB].s, HILL = 0.88;
  // a flat-out sprint along the centreline, hill included, takes about 175 s; the gates let you cut corners and Gold needs it
  const cake = { on: false, party: false, at: CAKE_START, t: 0, next: 1, runners: [], endT: 0, npcDone: 0 };
  const _o = {}, _o2 = {};
  async function startCakeRace() {
    if (cake.on || mini.on) return false;
    if (A.mode !== 'walk') { ui.toast('The Cake Race is on foot.'); return false; }
    if (!(await G.claim('Freshman Cake Race', () => endCake('stop'), { timed: true, party: 'cake' }))) return false;
    clearRunners();
    const at = G.spot(CAKE_START.x, CAKE_START.z, CAKE_START.yaw), party = !!ctx.party?.playing;
    teleport(at.x, at.z, CAKE_START.yaw);
    const sub = touch() ? 'Push the stick past the ring to sprint.' : 'Fowler & 6th to Harrison Square, up Freshman Hill. Hold Shift to sprint.';   // short on a phone: the banner is 92vw there and runs under the side panels
    Object.assign(cake, { on: true, party, at, t: 0, next: 1, npcDone: 0, endT: 0 });
    if (ctx.characters && !party) {
      // the leader finishes in 170-179 s (its pace varies a little): a clean, corner-cutting sprint (about 168 s) wins narrowly
      [[-1.3, 0, 6.1], [1.3, 0, 5.95], [-2.6, 0.3, 5.3], [2.6, 0.3, 5.0], [3.9, 0.6, 4.7]].forEach(([lane, back, v], i) => {
        const c = ctx.characters.make({ ...ctx.characters.randomLook(), hat: 'RAT cap' });
        root.add(c.object);
        cake.runners.push({ c, lane, s: -back - 1.6, v: v + rnd(0.15), cur: 0, ph: i * 1.7, done: false, x: 0, z: 0, y: 0, init: false });
      });
    }
    showGates(CAKE, 1, CAKE.gates.length - 1);
    const fin = CAKE.gates[CAKE.gates.length - 1];
    mark('finish', fin.x, fin.z, 'Cake Race finish', GT.gold);
    ui.banner('FRESHMAN CAKE RACE', sub, 3600);
    G.countdown(4.2, null, sub);
    return true;
  }
  const againCake = () => { if (A.mode !== 'walk') A.setMode('walk'); startCakeRace(); };   // disqualified on something else
  const CAKE_OUT = { dq: ['Disqualified', 'The Cake Race is on foot only.'], lost: ['Off the route', 'You left the course.'] };
  function endCake(why) {
    if (!cake.on) return;
    cake.on = false;
    G.release();
    A.buffs?.delete('trad:hill');
    setGates([]); unmark('next', 'finish');
    ui.panel('trad:race', null);
    if (why === 'done') cake.endT = 12; else clearRunners();
    const out = CAKE_OUT[why];
    if (out) G.finish({ id: 'cake', title: out[0], lines: [{ k: 'Why', v: out[1] }, { k: 'Checkpoint', v: `${cake.next} of ${CAKE.gates.length - 1}` }], retry: againCake });
  }
  function clearRunners() { for (const r of cake.runners) r.c.dispose(); cake.runners.length = 0; }
  function cakeTick(dt) {
    if (!cake.on) return;
    if (A.mode !== 'walk') { endCake('dq'); return; }
    if (G.counting > 0) { A.pos.x = cake.at.x; A.pos.z = cake.at.z; A.vel.set(0, 0, 0); return; }
    cake.t += dt;
    const P = CAKE, g = P.gates[cake.next], d = Math.hypot(A.pos.x - g.x, A.pos.z - g.z), last = cake.next === P.gates.length - 1;
    G.progress(clamp((g.s - d) / P.len, 0, 1));
    const onHill = cake.next > hillA && cake.next <= hillB;
    if (onHill && A.buffs && !A.buffs.has('trad:hill')) A.buffs.set('trad:hill', { speedMul: HILL });
    if (!onHill) A.buffs?.delete('trad:hill');
    if (d < g.r) {
      if (last) { finishCake(); return; }
      cake.next++;
      sfx.gate();
      if (g.name) ui.toast(g.name === 'Freshman Hill' ? 'Freshman Hill: dig in!' : g.name, 1800);
      showGates(P, cake.next, P.gates.length - 1);
    } else {
      const pg = P.gates[cake.next - 1];
      if (d > Math.hypot(g.x - pg.x, g.z - pg.z) + 120) endCake('lost');
    }
  }
  function finishCake() {
    const time = cake.t, n = cake.runners.length + 1, place = 1 + cake.runners.filter((r) => r.done).length;
    endCake('done');
    const fin = CAKE.gates[CAKE.gates.length - 1];
    confetti(fin.x, hAt(fin.x, fin.z) + 2.5, fin.z);
    sfx.fanfare();
    const { medal } = G.finish({
      id: 'cake', title: cake.party ? 'Finished' : `${ordinal(place)} of ${n}`, value: time, retry: againCake,
      lines: [{ k: 'Pace', v: `${(CAKE.len / time).toFixed(1)} m/s` }, { k: 'Prize', v: place === 1 && !cake.party ? 'The cake, and a cupcake' : 'A cupcake, like every finisher' }],
    });
    ctx.emit('traditions:done', { name: 'Freshman Cake Race', time, best: G.get('cake').best, place, medal });
  }
  const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
  function runnersTick(dt) {
    if (cake.endT > 0 && (cake.endT -= dt) <= 0) { clearRunners(); return; }
    const going = !cake.on || G.counting <= 0;
    for (const r of cake.runners) {
      let v = 0;
      if (going && !r.done && ctx.state === 'play') {
        const hill = r.s > sHillA && r.s < sHillB;
        r.cur = Math.min(r.v, r.cur + dt * 3.5);
        v = r.cur * (hill ? 0.86 : 1) * (1 + 0.05 * Math.sin(ctx.time * 0.4 + r.ph));
        r.s += v * dt;
        if (r.s >= CAKE.len) { r.s = CAKE.len; r.done = true; cake.npcDone++; }
      }
      at(CAKE, Math.max(r.s, 0), _o);
      const back = Math.min(r.s, 0);   // still behind the start line
      const tx = _o.x + _o.dx * back - _o.dz * r.lane, tz = _o.z + _o.dz * back + _o.dx * r.lane;
      if (!r.init) { r.x = tx; r.z = tz; r.y = hAt(tx, tz); r.init = true; }
      const k = 1 - Math.exp(-8 * dt);
      r.x += (tx - r.x) * k; r.z += (tz - r.z) * k;
      r.y = col.groundAt(r.x, r.z, r.y + 0.5);
      at(CAKE, Math.max(r.s, 0) + 2, _o2);
      r.c.object.position.set(r.x, r.y, r.z);
      r.c.object.rotation.y = -Math.atan2(_o2.x - _o.x || _o.dx, -(_o2.z - _o.z || _o.dz));
      r.c.update(dt, v, false);
    }
  }

  // ---------------------------------------------------------------- 4. the Mini 500 and the trike
  const VMAX = 7.6, ACC = 3.6, LAT = 7.0, PIT_HOLD = 2.4;
  const perf = { ms: 0, acc: 0 };
  const K = { v: 0, steer: 0, steerIn: 0, crank: 0, spinR: 0, tip: 0, spill: 0, side: 1, roll: 0, pitch: 0, pit: 0, arm: false, up: 0, sit: 0 };
  // Seated rule: up to STAND seconds standing at a time (it comes back while you sit); longer is a warning, the 4th disqualifies.
  const STAND = 1.5, WARNINGS = 4;
  const mini = { on: false, party: false, t: 0, lap: 1, next: 1, lapT0: 0, laps: [], pitted: false, warn: 0, rank: 5, endT: 0 };
  let rider = null, swapFrame = -1;   // no getting off and back on with the same key press
  const TRIKE_CAM = { dist: 3.4, height: 1.1, fov: 62, shoulder: 0, follow: true };
  ctx.on('teleport', () => { K.v = 0; });
  A.modes.set('trike', {
    label: 'Trike',
    enter() {
      Object.assign(A.cam, TRIKE_CAM);
      Object.assign(K, { v: 0, steerIn: 0, tip: 0, spill: 0, pit: 0 });
      A.vel.set(0, 0, 0); A.grounded = true;
      if (!rider && ctx.characters) rider = ctx.characters.make(A.look);
      if (rider) { rider.setLook(A.look || rider.look); trike.group.add(rider.object); rider.object.visible = true; }
      buttons('traditions', [{ action: 'forward', label: 'PEDAL' }, { action: 'back', label: 'BRAKE' }, { action: 'jump', label: 'STAND' }, { action: 'horn', label: 'BELL' }, { action: 'reset', label: 'RESET' }]);
      if (!mini.on) ui.toast(`Trike: ${touch() ? 'the stick steers, STAND for speed, EXIT to get off' : 'W pedal, A/D steer, Shift stand, H bell, Q get off'}`, 3800);   // a race start has its banner
    },
    exit() {
      swapFrame = ctx.frame;
      if (rider) rider.object.visible = false;
      trike.yaw = A.yaw; uTk.value.set(0, uTk.value.y, uTk.value.z, 0);
      trike.group.rotation.set(0, -A.yaw, 0);
      buttons('traditions', []);
      if (mini.on) endMini('dq');
      const rx = Math.cos(A.yaw), rz = Math.sin(A.yaw);   // step off to the right
      A.pos.x += rx * 0.9; A.pos.z += rz * 0.9;
      col.resolve(A.pos, 0.35, 1.75);
      A.pos.y = col.groundAt(A.pos.x, A.pos.z, A.pos.y + 0.5);
    },
    update(dt) { const t0 = performance.now(); trikeUpdate(dt); perf.acc += performance.now() - t0; },
  });
  function mount() {
    if (A.mode === 'trike' || ctx.frame === swapFrame) return;
    const p = trike.group.position;
    A.pos.set(p.x, p.y, p.z); A.yaw = A.camYaw = trike.yaw;
    A.setMode('trike');
    ctx.emit('teleport', { x: p.x, z: p.z });
  }
  function resetTrike() {
    K.v = 0; K.tip = 0; K.spill = 0;
    if (mini.on && G.counting <= 0) {   // back to the last checkpoint, facing the next one
      const n = MINI.gates.length, a = MINI.gates[(mini.next - 1 + n) % n], b = MINI.gates[mini.next % n];
      teleport(a.x, a.z, heading(a.x, a.z, b.x, b.z));
    }
  }
  function wipeout() {
    K.spill = 1.4; K.side = K.steer > 0 ? 1 : -1; K.tip = 0; K.v *= 0.3;
    sfx.bump(); audio.noise({ dur: 0.5, gain: 0.08, filter: 'bandpass', f: 900, attack: 0.01, at: 0.08 });
    ui.toast('Wipeout! Ease off in the corners.', 2200);
  }
  let buffMul = 1;
  const addBuff = (b) => { if (b.until == null || b.until > ctx.time) buffMul *= b.speedMul ?? 1; };
  function trikeUpdate(dt) {
    const p = A.pos, m = input.move;
    // input.move is clipped to a circle; a trike wants full pedal and full lock at once, so stretch it back to the square
    const sq = Math.hypot(m.x, m.y) / (Math.max(Math.abs(m.x), Math.abs(m.y)) || 1), mx = m.x * sq, my = m.y * sq;
    if (input.pressed('horn')) sfx.bell();
    if (input.pressed('reset')) resetTrike();
    const counting = mini.on && G.counting > 0;
    if (input.pressed('interact') && !ctx.interact.current) {
      if (!mini.on) { A.setMode('walk'); return; }
      askQuit();
    }
    // pit stop: hold Q (or USE) in the box; the crew stops the trike and reverses the front wheel. The hold has to start
    // near the box, so a touch hold stuck from an earlier tap never pits by itself.
    const dPit = Math.hypot(p.x - PIT.x, p.z - PIT.z);
    if (!input.held('interact')) K.arm = false; else if (input.pressed('interact') && dPit < 12) K.arm = true;
    const crew = mini.on && !mini.pitted && !counting && dPit < 3.4 && K.arm;
    if (crew && Math.abs(K.v) < 1.2) {
      K.pit += dt;
      if (K.pit >= PIT_HOLD) { mini.pitted = true; K.pit = 0; sfx.fanfare(); ui.toast('Front wheel reversed. Go go go!', 2200); }
    } else K.pit = Math.max(0, K.pit - dt * 2);
    const frozen = counting || K.spill > 0 || K.pit > 0;
    buffMul = 1;
    if (A.buffs) A.buffs.forEach(addBuff);   // forEach: no iterator garbage every frame
    K.sit -= dt;
    // touch: the STAND button only. The stick counts as sprint past its ring, and a thumb pushed right up would disqualify you.
    const stand = !frozen && K.sit <= 0 && (input.held('jump') || (!touch() && input.held('sprint'))), pedal = frozen ? 0 : Math.max(0, my), brake = frozen ? 0 : Math.max(0, -my);
    K.up = stand && mini.on ? K.up + dt : Math.max(0, K.up - dt * 1.5);
    if (K.up > STAND) {
      K.up = 0; K.sit = 1; mini.warn++;
      sfx.ref();
      if (mini.warn < WARNINGS) ui.toast(`Let go of ${touch() ? 'STAND' : 'Shift'}! Warning ${mini.warn} of ${WARNINGS}.`, 2600);
    }
    const fx = Math.sin(A.yaw), fz = -Math.cos(A.yaw);
    // pedals on the front wheel: power comes in pulses twice a turn, and every push twists the bars
    const vmax = VMAX * (stand ? 1.15 : 1) * buffMul;
    let a = pedal * ACC * (0.55 + 0.9 * Math.abs(Math.sin(K.crank))) * (stand ? 1.2 : 1) * Math.max(0, 1 - K.v / vmax);
    if (brake > 0) a -= K.v > 0.3 ? 6 * brake : K.v > -1.2 ? 1.5 * brake : 0;
    if (K.spill > 0 || crew) a -= Math.sign(K.v) * (crew ? 8 : 4);
    const hF = col.groundAt(p.x + fx * 0.6, p.z + fz * 0.6, p.y + 0.5), hB = col.groundAt(p.x - fx * 0.4, p.z - fz * 0.4, p.y + 0.5);
    K.pitch = Math.atan2(hF - hB, 1.0);
    a -= 9.8 * Math.sin(K.pitch) * 0.7;
    K.v += a * dt;
    const drag = (0.3 + 0.015 * K.v * K.v) * dt;
    K.v = Math.abs(K.v) <= drag ? 0 : K.v - Math.sign(K.v) * drag;
    // steering: speed-limited lock, tyre grip, and a tip-over if you keep asking for more than the tyres give
    K.steerIn += ((frozen ? 0 : mx) - K.steerIn) * (1 - Math.exp(-6 * dt));
    const wob = (Math.sin(K.crank) * 0.07 * pedal * (stand ? 2 : 1)) / (1 + Math.abs(K.v) * 0.35);
    K.steer = (K.steerIn * 0.62) / (1 + Math.abs(K.v) * 0.22) + wob;
    let yawRate = (K.v * Math.tan(K.steer)) / WB;
    const lat = Math.abs(K.v * yawRate);
    if (lat > LAT) yawRate *= LAT / lat;
    K.tip = clamp(K.tip + (lat > LAT * 1.3 ? (lat / LAT - 1.3) * 0.9 : -0.8) * dt, 0, 1.2);
    if (K.tip >= 1 && K.spill <= 0) wipeout();
    A.yaw = wrap(A.yaw + yawRate * dt);
    p.x += fx * K.v * dt; p.z += fz * K.v * dt;
    if (col.resolve(p, 0.5, 1.2)) { if (Math.abs(K.v) > 2.5) sfx.bump(); K.v *= Math.abs(K.v) > 2.5 ? 0.45 : 0.9; }
    const R = ctx.area?.rect;   // (the airport's fence)
    if (R && (p.x < R[0] || p.x > R[2] || p.z < R[1] || p.z > R[3])) { p.x = clamp(p.x, R[0], R[2]); p.z = clamp(p.z, R[1], R[3]); K.v = 0; }
    p.y = col.groundAt(p.x, p.z, p.y, 0.5);
    if (!Number.isFinite(p.x + p.y + p.z)) { const h = ctx.area?.home || GRID; teleport(h.x, h.z, h.yaw); K.v = 0; }
    A.vel.set(fx * K.v, 0, fz * K.v); A.grounded = true;
    K.crank = (K.crank + (K.v / R_F) * dt) % (TAU * 64); K.spinR = (K.spinR + (K.v / R_R) * dt) % (TAU * 64);
    // the look: lean out in turns, pedal wobble, a spill that rolls over and back
    let roll = clamp((K.v * yawRate) / 9.8, -1, 1) * 0.3 + wob * 0.6;
    if (K.spill > 0) {
      K.spill = Math.max(0, K.spill - dt);
      const u = 1 - K.spill / 1.4;
      roll = K.side * 1.25 * (u < 0.25 ? Math.sin((u / 0.25) * PI * 0.5) : u > 0.7 ? Math.cos(((u - 0.7) / 0.3) * PI * 0.5) : 1);
    }
    K.roll += (roll - K.roll) * (1 - Math.exp(-10 * dt));
    trike.group.position.copy(p);
    trike.group.rotation.set(K.pitch, -A.yaw, K.roll);
    trike.yaw = A.yaw;
    uTk.value.set(K.steer, K.crank, K.spinR, mini.pitted ? 0 : clamp(K.pit / PIT_HOLD, 0, 1));
    if (rider) seat(rider, dt, K.v, K.crank, stand);
  }
  // Four rivals: the trike geometry in one instanced draw (built at the first race, hidden after it) and a character each.
  // They follow the course at [lane offset m (clear of the parked cars from 1.7 m right), lap seconds], pit on lap 2 and roll on past the line when they finish.
  const RIVALS = [[-2.4, 92], [-1.1, 96], [0.2, 101], [1.5, 107]], LAPS = 3, PIT_S = 32;
  const rivals = [];
  let rivalMesh = null;
  function makeRivals() {
    clearRivals();
    if (!ctx.characters) return;
    if (!rivalMesh) {
      const g = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(trikeMesh.geometry.attributes)) g.setAttribute(k, a);
      g.setAttribute('uTk', new THREE.InstancedBufferAttribute(new Float32Array(RIVALS.length * 4), 4).setUsage(THREE.DynamicDrawUsage));
      rivalMesh = new THREE.InstancedMesh(g, look.litMaterial({ vertexColors: true, ...tkV('attribute') }), RIVALS.length);
      rivalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      rivalMesh.frustumCulled = false; rivalMesh.name = 'traditions:rivals';
      root.add(rivalMesh);
      ctx.castShadow(rivalMesh, look.depthMaterial(tkV('attribute')));
    }
    RIVALS.forEach(([lane, lap], i) => {
      const c = ctx.characters.make(ctx.characters.randomLook()), g = new THREE.Group();
      g.rotation.order = 'YXZ'; g.add(c.object); root.add(g);
      rivals.push({ c, g, lane, at: lane, v: MINI.len / (lap * (1 + rnd(0.03))), s: i === 1 || i === 2 ? -0.5 : -3, cur: 0, pit: -1, hit: 0, crank: i * 1.3, t: 0, x: NaN, z: 0, y: 0, yaw: GRID.yaw });
    });
    rivalMesh.visible = true;
  }
  function clearRivals() {
    for (const r of rivals) { r.c.dispose(); r.g.removeFromParent(); }
    rivals.length = 0;
    if (rivalMesh) rivalMesh.visible = false;
  }
  function rivalsTick(dt) {
    if (mini.endT > 0 && (mini.endT -= dt) <= 0) { clearRivals(); return; }
    const tk = rivalMesh.geometry.attributes.uTk, going = ctx.state === 'play' && !(mini.on && G.counting > 0), p = A.pos;
    if (!going && ctx.state !== 'play') return;
    for (let i = 0; i < rivals.length; i++) {
      const r = rivals[i];
      let v = 0;
      if (going) {
        const pitAt = MINI.len + PIT_S + 4.5 + i * 1.7;   // on lap 2, one ahead of the other, clear of your box
        if (r.pit < 0 && r.s >= pitAt) r.pit = 4;
        const stop = r.pit > 0 || (r.pit < 0 && r.s > pitAt - 4);
        r.cur += clamp((r.pit > 0 ? 0 : stop ? 2.5 : r.s > MINI.len * LAPS ? 3 : r.v) - r.cur, -6 * dt, 3 * dt);
        if (r.pit > 0) r.pit = Math.max(0, r.pit - dt);
        v = r.cur;
        r.s += v * dt;
        if (r.s < MINI.len * LAPS) r.t = mini.t;
        const lane = r.pit > 0 || Math.abs(r.s - pitAt) < 9 ? 2.6 : r.lane;
        r.at += clamp(lane - r.at, -1.6 * dt, 1.6 * dt);
      }
      at(MINI, ((r.s % MINI.len) + MINI.len) % MINI.len, _o);
      const tx = _o.x - _o.dz * r.at, tz = _o.z + _o.dx * r.at, k = Number.isNaN(r.x) ? 1 : 1 - Math.exp(-8 * dt), ox = r.x, oz = r.z;
      if (k === 1) { r.x = tx; r.z = tz; r.y = hAt(tx, tz); } else { r.x += (tx - r.x) * k; r.z += (tz - r.z) * k; }
      if (v > 0.5) r.yaw = wrap(r.yaw + wrap(Math.atan2(r.x - ox, oz - r.z) - r.yaw) * (1 - Math.exp(-10 * dt)));
      r.y = col.groundAt(r.x, r.z, r.y + 0.5);
      // bumping one costs you speed; either way you do not ride through it
      r.hit -= dt;
      const dx = p.x - r.x, dz = p.z - r.z, d = Math.hypot(dx, dz);
      if (A.mode === 'trike' && d < 0.95 && d > 1e-3 && Math.abs(p.y - r.y) < 1.5) {
        p.x += (dx / d) * (0.95 - d); p.z += (dz / d) * (0.95 - d);
        if (r.hit <= 0 && mini.on && going) { r.hit = 1.2; K.v *= 0.6; sfx.bump(); }
      }
      const fx = Math.sin(r.yaw), fz = -Math.cos(r.yaw);
      r.crank = (r.crank + (v / R_F) * dt) % (TAU * 64);
      r.g.position.set(r.x, r.y, r.z);
      r.g.rotation.set(Math.atan2(col.groundAt(r.x + fx * 0.6, r.z + fz * 0.6, r.y + 0.5) - col.groundAt(r.x - fx * 0.4, r.z - fz * 0.4, r.y + 0.5), 1), -r.yaw, v * 0.006 * Math.sin(r.crank));
      rivalMesh.setMatrixAt(i, _m.compose(r.g.position, r.g.quaternion, _s.set(1, 1, 1)));
      tk.setXYZW(i, 0.05 * Math.sin(r.crank), r.crank, (r.crank * R_F) / R_R, r.pit > 0 ? 1 - r.pit / 4 : 0);
      seat(r.c, dt, v, r.crank, false);
    }
    rivalMesh.instanceMatrix.needsUpdate = true; tk.needsUpdate = true;
  }
  function seat(c, dt, v, crank, stand) {   // a crouched student, legs turning with the cranks
    c.update(dt, Math.abs(v) > 0.15 ? 1 : 0, false);
    c.phase = (((crank / TAU) % 1) + 1) % 1;
    c.landT = 0; c.landK = stand ? 0.7 : 1.45;
    c.object.position.set(0, SEAT + 0.03 - c.pelvisY, -0.08);
  }
  async function startMini500() {
    if (mini.on || cake.on) return false;
    if (A.mode !== 'walk' && A.mode !== 'trike') { ui.toast('Walk to the Mini 500 check-in to race.'); return false; }
    if (!(await G.claim('Mini 500', () => { endMini('stop'); A.setMode('walk'); }, { timed: true, party: 'mini' }))) return false;
    const sub = touch() ? 'STAND is fast: 1.5 s at most. Pit once.' : '3 laps, one pit stop: hold Q in the box. Shift stands, 1.5 s at most.';
    const at = G.spot(GRID.x, GRID.z, GRID.yaw, 1.2), party = !!ctx.party?.playing;
    Object.assign(mini, { on: true, party, t: 0, lap: 1, next: 1, lapT0: 0, laps: [], pitted: false, warn: 0, rank: 5, endT: 0 });
    if (A.mode !== 'trike') { swapFrame = -1; trike.group.position.set(at.x, 0, at.z); mount(); }   // a party's next round takes you off and on in one frame
    teleport(at.x, at.z, GRID.yaw);
    Object.assign(K, { v: 0, tip: 0, spill: 0, pit: 0, up: 0, sit: 0 });
    if (party) clearRivals(); else makeRivals();
    showGates(MINI, 1, 0);
    mark('pit', PIT.x, PIT.z, 'Pit box', '#F2C230');
    ui.banner('MINI 500', sub, 3600);
    G.countdown(4.2, null, sub);
    return true;
  }
  function askQuit() {   // Q with no prompt mid-race
    if (!mini.pitted && Math.hypot(A.pos.x - PIT.x, A.pos.z - PIT.z) < 12) { ui.toast(`Pit stop: stop in the box and hold ${touch() ? 'USE' : 'Q'}.`, 2600); return; }   // just short of the box is no quit
    ui.choose('Quit the Mini 500?', [{ label: 'Quit the race', value: true }]).then((ok) => { if (ok && mini.on) ctx.activity.stop(); });
  }
  const MINI_OUT = { dq: ['Disqualified', 'You left the trike.'], seat: ['Disqualified', 'Out of the seat: 4th warning.'], lost: ['Off the course', 'You left the loop.'] };
  function endMini(why) {
    if (!mini.on) return;
    mini.on = false;
    G.release();
    setGates([]); unmark('next', 'pit');
    ui.panel('trad:race', null);
    if (why === 'stop') clearRivals(); else mini.endT = 15;
    const out = MINI_OUT[why];
    if (out) G.finish({ id: 'mini', title: out[0], lines: [{ k: 'Why', v: out[1] }, { k: 'Lap', v: `${mini.lap} of ${LAPS}` }], retry: startMini500 });
  }
  function miniTick(dt) {
    if (!mini.on || G.counting > 0) return;
    mini.t += dt;
    if (mini.warn >= WARNINGS) { endMini('seat'); return; }
    const n = MINI.gates.length, g = MINI.gates[mini.next % n], d = Math.hypot(A.pos.x - g.x, A.pos.z - g.z);
    const mine = (mini.lap - 1) * MINI.len + (mini.next % n ? g.s : MINI.len) - d;
    G.progress(clamp(mine / (MINI.len * LAPS), 0, 1));
    mini.rank = 1;
    for (let i = 0; i < rivals.length; i++) if (rivals[i].s > mine) mini.rank++;
    if (d < g.r) {
      if (mini.next % n === 0) {   // across the line: a lap
        const lt = mini.t - mini.lapT0;
        mini.laps.push(lt); mini.lapT0 = mini.t;
        if (mini.lap >= LAPS) { finishMini(); return; }
        mini.lap++; mini.next = 1;
        sfx.fanfare();
        ui.toast(`Lap ${mini.laps.length}: ${fmt(lt)}${mini.lap === LAPS ? ' · Final lap!' : ''}${mini.pitted ? '' : ' · Pit stop still to do'}`, 2600);
      } else { mini.next++; sfx.gate(); }
      showGates(MINI, mini.next, 0);
    } else {
      const pg = MINI.gates[(mini.next - 1) % n];
      if (d > Math.hypot(g.x - pg.x, g.z - pg.z) + 150) endMini('lost');
    }
  }
  function finishMini() {
    const pen = mini.pitted ? 0 : 20, time = mini.t + pen, lapBest = Math.min(...mini.laps);
    const place = 1 + rivals.filter((r) => (r.s >= MINI.len * LAPS ? r.t : r.t + (MINI.len * LAPS - r.s) / r.v) < time).length;   // the +20 s counts for the place too
    if (S.lap500 == null || lapBest < S.lap500) S.lap500 = +lapBest.toFixed(2);   // `miniLap` in old saves is from before the seated rule
    store();
    endMini('done');
    confetti(M0.x, hAt(M0.x, M0.z) + 3, M0.z);
    sfx.fanfare(); sfx.cheer();
    G.finish({
      id: 'mini', title: mini.party ? 'Finished' : `${ordinal(place)} of ${rivals.length + 1}`, value: time, retry: startMini500, medal: place === 1 && !mini.party ? 3 : undefined,   // the winner gets gold at any time
      lines: [{ k: 'Best lap', v: `${fmt(lapBest)} (record ${fmt(S.lap500)})` }, { k: 'Pit stop', v: pen ? 'skipped, +20 s' : 'yes' }, { k: 'Warnings', v: `${mini.warn} of ${WARNINGS}` }],
    });
    ctx.emit('traditions:done', { name: 'Mini 500', time, best: G.get('mini').best, lapBest });
  }

  // ---------------------------------------------------------------- 5-7. Burdell, Sideways' penny, the late-night taco
  function collect(i) {
    if (S.burdell.includes(i)) return;
    S.burdell.push(i); store();
    uGot.value = gotMask();
    const s = SPOTS[i], n = S.burdell.length;
    sfx.scribble(); sparkle(s.pos, C.burdell, 16);
    ui.toast(`Burdell ${n}/${SPOTS.length} · ${s.fact}`, 4800);
    if (n === SPOTS.length) { ui.banner('BURDELL DIPLOMA', 'All 12 signatures. George P. Burdell, B.S. 1930, salutes you.', 5600); sfx.fanfare(); }
    ctx.emit('traditions:burdell', { found: n, total: SPOTS.length });
  }
  const GRAVE = new THREE.Vector3(221.4, hAt(221.4, 231.1) + 0.3, 231.1);   // OSM node, research tech_tower.md
  const grave = () => ctx.anchors.sidewaysGrave?.pos || GRAVE;
  function penny() {
    const g = grave(), luck = A.buffs?.get('luck');
    if (luck && luck.until > ctx.time) { ui.toast('Sideways already has your penny. Luck is with you.', 2400); return; }
    S.pennies++; store();
    const T = 0.55, sx = A.pos.x, sy = A.pos.y + 1.25, sz = A.pos.z, ty = g.y + 0.12;
    emit(COIN, sx, sy, sz, (g.x - sx) / T, (ty - sy) / T + 4.9 * T, (g.z - sz) / T, T, 0.07, C.copper, 16);
    _p.set(g.x, ty + 0.15, g.z);
    sparkle(_p, C.gold, 10, 0.3, T);   // the glints wait for the penny to land
    sfx.clink(T);
    A.buffs?.set('luck', G.perk(1.08, 90));
    ui.toast("A penny for Sideways, campus dog 1945-47. Lucky for 90 s: Burdell's trail glints.", 4200);
  }
  const TACO_FALLBACK = new THREE.Vector3(765.5, hAt(765.5, -626) + 1, -626);   // 930 Spring St storefront (research)
  const taco = () => ctx.anchors.tacoBell?.pos || TACO_FALLBACK;
  const late = () => ctx.clock.hour >= 22 || ctx.clock.hour < 4;
  function eatTaco() {
    const h = ctx.clock.hour, b = A.buffs?.get('taco');
    if (h >= 5 && h < 9) { ui.toast('Taco Bell opens at 9 AM.', 2400); return; }
    if (b && b.until > ctx.time) { ui.toast('Still full. Run it off first.', 2200); return; }
    const L = late(), mul = L ? 1.5 : 1.35, secs = L ? 90 : 60;
    A.buffs?.set('taco', G.perk(mul, secs));
    S.tacos++; store();
    sfx.crunch();
    _p.set(A.pos.x, A.pos.y + 1.2, A.pos.z);
    sparkle(_p, C.gold, 14, 0.5);
    ui.toast(`${L ? 'Late-night taco' : 'Taco'}: +${Math.round((mul - 1) * 100)}% speed for ${secs} s.`, 3600);
  }

  // ---------------------------------------------------------------- interactions
  const walking = () => A.mode === 'walk';
  const CAKE_E = new THREE.Vector3(CAKE_START.x - cf[0] * 2.5, 0, CAKE_START.z - cf[1] * 2.5);
  CAKE_E.y = hAt(CAKE_E.x, CAKE_E.z);
  const I = ctx.interact;
  G.register({
    id: 'cake', key: 'trad:cake', title: 'Freshman Cake Race', x: CAKE_E.x, z: CAKE_E.z, range: 300, unit: 's', lowerIsBetter: true,
    medals: { gold: 173.3, silver: 190.9, bronze: 218.9 }, hint: 'On foot at the banner, Fowler & 6th',
  });
  G.register({
    id: 'mini', key: 'trad:mini', title: 'Mini 500', x: CHECKIN.x, z: CHECKIN.z, range: 300, unit: 's', lowerIsBetter: true,
    medals: { gold: 285, silver: 300, bronze: 325 }, hint: 'Trike check-in, Fowler & Bobby Dodd Way', when: () => walking() || A.mode === 'trike',
  });
  G.register({
    id: 'stealT', title: 'Steal the T', x: 247.9, z: 256.4, unit: 's', lowerIsBetter: true,
    medals: { gold: 112, silver: 125, bronze: 150 }, hint: 'As Buzz on Tech Tower, or from its front door',
  });
  for (const [id, title, start] of [['cake', 'Freshman Cake Race', startCakeRace], ['mini', 'Mini 500', startMini500]]) G.party({ id, title, unit: 's', lowerIsBetter: true, start: () => start() });
  G.party({ id: 'stealT', title: 'Steal the T', unit: 's', lowerIsBetter: true, live: true, start: ({ seed, late }) => teamStart(seed, late) });   // together: one T, one world
  I.add({ id: 'trad:cake', pos: CAKE_E, r: 6, beam: BEAM.game, get label() { return `Cake Race · ${G.targets('cake')}`; }, when: () => walking() && !cake.on && !mini.on, use: () => startCakeRace() });
  I.add({ id: 'trad:mini', pos: CHECKIN, r: 3.4, beam: BEAM.game, get label() { return `Mini 500 · ${G.targets('mini')}`; }, when: () => (walking() || A.mode === 'trike') && !mini.on && !cake.on, use: () => startMini500() });
  I.add({ id: 'trad:trike', pos: trike.group.position, r: 2.4, label: 'Ride the trike', when: () => walking() && (!ctx.activity || ctx.activity.allow?.includes('trike')) && trike.group.position.distanceTo(CHECKIN) > 4, use: mount });
  I.add({ id: 'trad:pit', pos: PIT, r: 6, label: 'Hold to reverse the front wheel', when: () => mini.on && !mini.pitted && A.mode === 'trike' && G.counting <= 0, use: () => {} });
  const OFF = { x: 0, y: undefined, z: 0 };
  const offPos = () => { OFF.x = A.pos.x + 30; OFF.z = A.pos.z; return OFF; };
  I.add({
    id: 'trad:stealT', get pos() { return tAnchor()?.pos || FAR; }, r: 8, label: 'Steal the T',
    when: () => A.mode === 'buzz' && !!ctx.buzz && !ctx.buzz.carrying && !heist.on && !team.on && heist.back <= 0 && !!tAnchor()?.object.visible, use: () => stealT(),
  });
  // on foot at the tower door: the farthest prompt again, so the door's own wins beside it
  I.add({
    id: 'trad:toT', get pos() { return offPos(); }, r: 31, beam: BEAM.game, beamAt: new THREE.Vector3(247.9, hAt(247.9, 256.4), 256.4), label: 'Steal the T as Buzz',
    when: () => walking() && !ctx.activity && !!ctx.buzz && heist.back <= 0 && Math.hypot(A.pos.x - DOOR[0], A.pos.z - DOOR[1]) < 25 && !!tAnchor()?.object.visible, use: toT,
  });
  I.add({   // where the holder is: no other prompt comes nearer
    id: 'trad:pass', get pos() { return A.pos; }, r: 1, get label() { return `Pass the T to ${nameOf(team.codes.get(team.aim))}`; },
    when: () => team.on && !!team.aim && team.s.holder === team.me, use: pass,
  });
  const MIDP = new THREE.Vector3();   // follows Buzz's height: the prompt needs only the 16 m radius, like the change-back plant
  I.add({
    id: 'trad:tDrop', get pos() { return MIDP.set(MID.x, Math.min(A.pos.y, MID.y + 120), MID.z); }, r: 16, label: 'Plant the T at midfield',
    when: () => heist.on && !heist.left && A.mode === 'buzz' && !!ctx.buzz?.carrying, use: deliver,
  });
  SPOTS.forEach((s, i) => I.add({
    id: `trad:burdell${i}`, pos: s.pos, r: s.t === 'roof' ? 4 : 2.6, label: 'Sign the register',
    when: () => !S.burdell.includes(i) && (walking() || A.mode === 'buzz'), use: () => collect(i),
  }));
  I.add({ id: 'trad:penny', get pos() { return grave(); }, r: 3, label: 'Leave a penny for Sideways', when: () => walking() && !(A.buffs?.get('luck')?.until > ctx.time), use: penny });
  I.add({
    id: 'trad:taco', get pos() { return taco(); }, r: 6, when: () => walking() && !(A.buffs?.get('taco')?.until > ctx.time), use: eatTaco,
    get label() { const h = ctx.clock.hour; return h >= 5 && h < 9 ? 'Taco Bell (opens 9 AM)' : late() ? 'Late-night taco' : 'Grab a taco'; },
  });

  // ---------------------------------------------------------------- HUD panels and markers (a few times a second)
  const bar = (k, c) => `<div style="height:4px;margin-top:4px;background:rgba(255,255,255,.18)"><div style="height:100%;width:${Math.round(k * 100)}%;background:${c}"></div></div>`;
  const bestRow = (id) => { const b = G.get(id).best; return b == null ? '' : `<div class="rb-k">Best ${fmt(b)}</div>`; };
  const big = (k, t) => `<div class="rb-k">${k}</div><b style="font-size:22px">${t}</b>`;
  const hexes = (n, of) => Array.from({ length: of }, (_, i) => `<i class="rb-hexi" style="width:12px;height:13.8px;margin:0 4px 0 0;background:${i < n ? '#FF6B5A' : 'rgba(255,255,255,.25)'}"></i>`).join('');
  function hud() {
    if (G.counting > 0) return;
    if (cake.on) {
      const g = CAKE.gates[cake.next];
      ui.panel('trad:race', `${big('Freshman Cake Race', fmt(cake.t))}<div>Checkpoint ${cake.next}/${CAKE.gates.length - 1}${g.name ? ` · ${g.name}` : ''}</div>${bestRow('cake')}`);
    } else if (mini.on) {
      ui.panel('trad:race', `${big(`Mini 500 · Lap ${mini.lap}/${LAPS}`, `${fmt(mini.t)}${mini.party ? '' : ` <span style="float:right;margin-left:8px">P${mini.rank}<span style="opacity:.6;font-size:14px"> of ${rivals.length + 1}</span></span>`}`)}
<div>${mini.pitted ? 'Pit stop done' : K.pit > 0 ? `Reversing wheel ${Math.round((K.pit / PIT_HOLD) * 100)}%` : 'Pit stop: to do'}</div>${K.pit > 0 ? bar(K.pit / PIT_HOLD, '#F2C230') : ''}
<div style="margin-top:4px">${hexes(mini.warn, WARNINGS)}Seat</div>${bar(K.sit > 0 ? 1 : K.up / STAND, K.sit > 0 || K.up > 1 ? '#FF6B5A' : GT.buzz)}${bestRow('mini')}`);
    } else if (team.on) teamHud();
    else if (heist.on) {
      const where = heist.left ? SHOTS.map((o, i) => `<div style="opacity:${heist.shots[i] >= SHOT_T ? 0.6 : 1}">${heist.shots[i] >= SHOT_T ? '✓' : '◇'} ${o.name}</div>${heist.shots[i] > 0 && heist.shots[i] < SHOT_T ? bar(heist.shots[i] / SHOT_T, '#BBE6F2') : ''}`).join('') : heist.calm < CALM ? '<div>Lose the lights first</div>' : '<div>Plant it at midfield</div>';
      ui.panel('trad:race', `${big('Steal the T', fmt(heist.t))}${where}<div style="margin-top:4px">${heist.seen ? 'Spotted! Weave or hide' : 'Out of the lights'}</div>${bar(heist.heat, heist.seen || heist.heat > 0.6 ? '#FF6B5A' : GT.buzz)}${bestRow('stealT')}`);
    }
  }
  function slow() {
    if (team.on && team.s.want) teamMarks();
    const p = A.pos, free = !ctx.activity;
    const near = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
    const a = tAnchor();
    if (free && a && a.object.visible && heist.back <= 0 && (A.mode === 'buzz' || (walking() && near(a.pos.x, a.pos.z, 300)))) mark('t', a.pos.x, a.pos.z, 'Steal the T', GT.buzz, a.pos.y - 3); else unmark('t');
    const tb = taco();
    if (free && walking() && near(tb.x, tb.z, 250)) mark('taco', tb.x, tb.z, late() ? 'Late-night taco' : 'Taco Bell', '#9B59B6'); else unmark('taco');
    // Sideways' luck points at the nearest signature still unsigned
    const luck = A.buffs?.get('luck');
    let best = null, bd = Infinity;
    if (luck && luck.until > ctx.time) for (let i = 0; i < SPOTS.length; i++) {
      if (S.burdell.includes(i)) continue;
      const d = Math.hypot(SPOTS[i].pos.x - p.x, SPOTS[i].pos.z - p.z);
      if (d < bd) { bd = d; best = SPOTS[i]; }
    }
    if (best) mark('hint', best.pos.x, best.pos.z, 'Burdell?', '#BBE6F2', best.pos.y - 3); else unmark('hint');
    const rows = [];
    if (!ctx.activity?.timed) for (const [k, name] of [['taco', 'Taco boost'], ['luck', "Sideways' luck"]]) {
      const b = A.buffs?.get(k);
      if (b && b.until > ctx.time) rows.push(`<div>${name} · ${Math.ceil(b.until - ctx.time)} s</div>`);
    }
    ui.panel('trad:buff', rows.length ? `<div class="rb-k">Boosts</div>${rows.join('')}` : null);
  }

  // Steal the T together: the T under another player's Buzz, where Buzz carries one (buzz.js: 0.4 m below the feet). Nothing
  // is sent for it: the host's state says who has it.
  const theirs = new Map();   // player id -> the T under them
  let tPose = null;           // a carried T's place under the player who holds it
  function theirTs(holder) {   // holder: the id of another player who has the T now, or null
    for (const [id, o] of theirs) if (id !== holder || !o.parent?.parent) { o.removeFromParent(); theirs.delete(id); }
    if (!holder || theirs.has(holder)) return;
    const a = tAnchor(), r = remote(holder);
    if (!a || !r) return;
    if (!tPose) {   // the T as Buzz holds it: turned as it was on the tower when he faced it (toT), its top 0.4 m below his feet
      const t = a.object.clone(), box = new THREE.Box3();
      t.visible = true;
      t.traverse((m) => m.layers.set(0));
      a.object.updateWorldMatrix(true, false);
      a.object.matrixWorld.decompose(_p, t.quaternion, t.scale);
      t.quaternion.premultiply(_q.setFromAxisAngle(UP, (a.face ?? PI / 2) + PI));
      t.position.set(0, 0, 0);
      t.updateMatrixWorld(true);
      box.setFromObject(t);
      t.position.set(-(box.min.x + box.max.x) / 2, -0.4 - box.max.y, -(box.min.z + box.max.z) / 2);
      tPose = t;
    }
    const t = tPose.clone();
    t.name = 'traditions:theirT';
    r.add(t);
    theirs.set(holder, t);
  }

  // ---------------------------------------------------------------- frame
  let t10 = 0, t2 = 0;
  function update(dt) {
    const t0 = performance.now();
    whistleTick(dt);
    if (G.live) { cakeTick(dt); miniTick(dt); heistTick(dt); teamTick(dt); }
    if (cake.runners.length) runnersTick(dt);
    if (rivals.length) rivalsTick(dt);
    if (heist.back > 0 && (heist.back -= dt) <= 0) { restoreT(); if (Math.hypot(A.pos.x - MID.x, A.pos.z - MID.z) < 250) ui.toast('Facilities took the T back to Tech Tower.', 3000); }
    if (btnQ.size && (ctx.time - btnT > 0.5 || !input.held('interact'))) { btnQ.forEach((list, owner) => ctx.emit('ui:buttons', { owner, buttons: list })); btnQ.clear(); }
    if (fxDirty) { for (const b of fxAttr) b.needsUpdate = true; fxDirty = false; }
    fx.visible = ctx.time < fxUntil;
    if ((t10 += dt) > 0.1) { t10 = 0; hud(); }
    if ((t2 += dt) > 0.5) { t2 = 0; slow(); }
    perf.acc += performance.now() - t0; perf.ms += (perf.acc - perf.ms) * 0.05; perf.acc = 0;   // running average, CPU only
  }

  ctx.traditions = {
    whistle: () => blow(), startCakeRace, startMini500, stealT, collect, setGates, confetti, fx: emit,
    // Other players' trikes (multiplayer): own uniforms, the same geometry; userData.seat = [pelvis height, z] for the rider.
    makeTrike() {
      const m = trikeMesh.material.clone();
      m.uniforms = { ...trikeMesh.material.uniforms, uTk: { value: new THREE.Vector4() } };
      const o = new THREE.Mesh(trikeMesh.geometry, m);
      let crank = 0, spin = 0;
      Object.assign(o.userData, { seat: [SEAT + 0.03, -0.08], base: [0.5, 0], size: [0.4, 0.8], animate(dt, r, rider) {
        crank = (crank + (r.v / R_F) * dt) % (TAU * 64); spin = (spin + (r.v / R_R) * dt) % (TAU * 64);
        m.uniforms.uTk.value.set(r.steer(WB), crank, spin, 0);
        rider.phase = (((crank / TAU) % 1) + 1) % 1;   // the legs turn with the cranks
      } });
      return o;
    },
    ride(p, yaw) { if (Math.hypot(trike.group.position.x - p.x, trike.group.position.z - p.z) > 4) parkTrike(p.x, p.z, yaw, p.y + 0.3); mount(); },   // the hotbar: it comes to you
    burdell: { spots: SPOTS, found: () => S.burdell.length },
    state: () => ({
      cake: { on: cake.on, count: cake.on ? G.counting : 0, t: cake.t, next: cake.next, gates: CAKE.gates.length, len: CAKE.len, runners: cake.runners.map((r) => +r.s.toFixed(1)) },
      mini: { on: mini.on, count: mini.on ? G.counting : 0, t: mini.t, lap: mini.lap, next: mini.next, gates: MINI.gates.length, len: MINI.len, pitted: mini.pitted, laps: mini.laps.slice(), v: K.v, pit: K.pit, spill: K.spill, warn: mini.warn, rank: mini.rank, rivals: rivals.map((r) => +r.s.toFixed(1)) },
      team: team.on ? { on: true, host: runs(), me: team.me, ...team.s, lights: team.s.lights.map((l) => l.slice()), aim: team.aim, cool: team.cool, codes: Object.fromEntries(team.codes) } : { on: false },
      heist: { on: heist.on, t: heist.t, heat: heist.heat, seen: heist.seen, calm: heist.calm, left: heist.left, shots: heist.shots.slice(), lit: heist.lit, back: heist.back }, ms: perf.ms,
      whistle: { t: wh.t }, save: { ...S, burdell: S.burdell.slice() }, pit: [PIT.x, PIT.z], grid: [GRID.x, GRID.z, GRID.yaw], cake0: [CAKE_E.x, CAKE_E.z], trike: trike.group.position.toArray(),
    }),
  };
  return { update };
}
