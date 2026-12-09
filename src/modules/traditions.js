// Traditions (DESIGN.md mechanics 4 and 5; research/buzz_traditions.md, research/tech_tower.md, research/tech_square.md).
//   - The Holland steam whistle blows at :55 of every game hour: a three-tone chime and a steam plume on the roof.
//   - Steal the T (as Buzz): lift the east T off Tech Tower, dodge the searchlights, plant it at midfield, Bobby Dodd.
//   - The Freshman Cake Race: a timed run on foot along the 2025 route against five RAT-capped freshmen.
//   - The Mini 500: 3 laps around Peters Parking Deck on a tiny trike (avatar mode 'trike'), one pit stop.
//   - George P. Burdell's 12 hidden signatures, a penny on Sideways' grave for luck, a late-night taco for speed.
// Draw calls: the merged static mesh and the trike always; gate arches, particles and searchlights only while in use.
// Runners and the trike rider are ctx.characters (player.js's one instanced call). CPU: state().ms, a running average.
// API: ctx.traditions = { whistle(), startCakeRace(), startMini500(), stealT(), collect(i), state(), burdell: { spots, found() } }
// Events: 'traditions:whistle' {hour}, 'traditions:done' {name, time, best}, 'traditions:burdell' {found, total}.
// Listens: 'teleport' (trike speed), 'buzz:drop' (changing back at midfield plants the T).
export async function init(ctx) {
  const { THREE, look, input, ui, audio } = ctx, A = ctx.avatar, col = ctx.collide, hAt = ctx.heightAt;
  const { lin, linV, GT } = look;
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrap = (a) => a - TAU * Math.floor((a + PI) / TAU);
  const rnd = (s) => (Math.random() * 2 - 1) * s;
  const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  const heading = (ax, az, bx, bz) => Math.atan2(bx - ax, -(bz - az));
  const S = { cake: null, mini: null, miniLap: null, tBest: null, tCount: 0, burdell: [], pennies: 0, tacos: 0, ...ctx.save.get('traditions', {}) };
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
    [223.4, 81.5], [171.5, 81.8, 'Cherry Street'], [170.4, 165], [175, 195], [189.3, 208.9, 'Harrison Square']], 34);
  // Mini 500: a closed 610 m loop around Peters Parking Deck: Fowler, 4th, Brittain Drive, Bobby Dodd Way.
  const MINI = path([[333.4, 78.5, 'Start'], [333.6, 76.4], [327.7, 51], [312.8, -10.2], [294.4, -81.2, 'Fowler bend'],
    [281.1, -134.7, 'Fowler & 4th'], [287, -136.2], [310.4, -139.5], [322.9, -140.3], [340.6, -140.1], [356.3, -137.7],
    [372.8, -134, '4th & Brittain'], [371.5, -127.6], [373.5, -116.8], [381.9, -92.4], [388.6, -60.9], [390.5, -44.7],
    [391.2, -13.5, 'Brittain Drive'], [393.5, 6.9], [398.6, 26.4], [412.7, 66.3], [414.2, 74.2], [413.9, 83.7, 'Bobby Dodd Way'],
    [333.1, 82.9], [333.4, 78.5]], 30);
  function path(pts, gap) {
    const L = [0];
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const gates = [0];   // checkpoints: named corners plus a point every `gap` metres or so
    for (let i = 1; i < pts.length; i++) if (pts[i][2] || i === pts.length - 1 || L[i] - L[gates[gates.length - 1]] >= gap) gates.push(i);
    if (pts[pts.length - 1][0] === pts[0][0] && pts[pts.length - 1][1] === pts[0][1]) gates.pop();   // closed loop: the start is the finish
    return { pts, L, len: L[L.length - 1], gates: gates.map((i) => ({ i, x: pts[i][0], z: pts[i][1], s: L[i], name: pts[i][2] || '' })) };
  }
  function at(P, s, o) {   // point and unit direction at distance s along a path
    s = clamp(s, 0, P.len);
    let lo = 0, hi = P.L.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P.L[mid] <= s) lo = mid; else hi = mid; }
    const a = P.pts[lo], b = P.pts[hi], l = P.L[hi] - P.L[lo] || 1, t = (s - P.L[lo]) / l;
    o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; o.dx = (b[0] - a[0]) / l; o.dz = (b[1] - a[1]) / l;
    return o;
  }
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
  statMesh.name = 'traditions:static';
  statMesh.matrixAutoUpdate = false;
  root.add(statMesh);

  // ---------------------------------------------------------------- gate arches and the midfield ring (instanced)
  const gates = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.05, 6, 32, PI), look.litMaterial({
    fragmentMain: 'emissive = vColor * (0.7 + 0.9 * uNight) * (0.8 + 0.2 * sin(uTime * 5.0));',
  }), 6);
  for (let i = 0; i < 6; i++) gates.setColorAt(i, C.gold);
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
        emissive = vCol * (0.5 + 0.8 * (1.0 - r2));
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
  // campus police searchlights on the service drives south of Tech Tower and by the stadium (checked clear of buildings)
  const LIGHTS = [[226, 300], [290, 289], [335, 314]].map(([x, z], i) => ({ sx: x, sy: hAt(x, z) + 0.9, sz: z, ax: x, ay: 0, az: z, ph: i * 2.1 }));

  // ---------------------------------------------------------------- the trike (one mesh; fork and wheels move in the shader)
  const R_F = 0.36, R_R = 0.2, WB = 0.85, SEAT = 0.62;
  const uTk = { value: new THREE.Vector4() };   // steer, front wheel spin, rear wheel spin, pit flip 0..1
  const tkVertex = {
    vertexPars: 'attribute vec2 aK; uniform vec4 uTk; vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }',
    vertexMain: `
      if (aK.x > 2.5) {
        transformed.zy = rot2(transformed.zy - vec2(0.0, ${R_R}), uTk.z) + vec2(0.0, ${R_R}); objectNormal.zy = rot2(objectNormal.zy, uTk.z);
      } else if (aK.x > 0.5) {
        if (aK.x > 1.5) { transformed.zy = rot2(transformed.zy - vec2(${-WB}, ${R_F}), uTk.y) + vec2(${-WB}, ${R_F}); objectNormal.zy = rot2(objectNormal.zy, uTk.y); }
        float a = uTk.x + uTk.w * 3.14159;
        transformed.xz = rot2(transformed.xz - vec2(0.0, ${-WB}), a) + vec2(0.0, ${-WB}); objectNormal.xz = rot2(objectNormal.xz, a);
        transformed.y += sin(uTk.w * 3.14159) * 0.28;
      }`,
    uniforms: { uTk },
  };
  const trikeMesh = new THREE.Mesh(trikeGeometry(), look.litMaterial({ vertexColors: true, ...tkVertex }));
  trikeMesh.name = 'traditions:trike';
  const trike = { group: new THREE.Group(), yaw: GRID.yaw };
  trike.group.rotation.order = 'YXZ';
  trike.group.add(trikeMesh);
  root.add(trike.group);
  ctx.castShadow(trikeMesh, look.depthMaterial(tkVertex));
  parkTrike(PARK.x, PARK.z, GRID.yaw);
  function parkTrike(x, z, yaw) {
    trike.yaw = yaw;
    trike.group.position.set(x, col.groundAt(x, z, hAt(x, z) + 1), z);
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
    beep(f = 660, dur = 0.14) { audio.tone({ type: 'square', f, dur, gain: 0.06, attack: 0.005 }); },
    gate() { audio.tone({ type: 'sine', f: 880, f1: 1320, dur: 0.14, gain: 0.07, attack: 0.005 }); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => audio.tone({ type: 'triangle', f, dur: 0.34, gain: 0.08, attack: 0.01, at: i * 0.12 })); },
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
    cheer() {
      audio.noise({ dur: 2.6, gain: 0.07, filter: 'bandpass', f: 1100, q: 0.6, attack: 0.25 });
      for (let i = 0; i < 5; i++) audio.tone({ type: 'triangle', f: 500 + Math.random() * 300, f1: 900 + Math.random() * 400, dur: 0.5, gain: 0.02, attack: 0.05, at: Math.random() * 1.2 });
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

  // ---------------------------------------------------------------- shared helpers: activity, markers, panels
  async function claim(name, stop) {
    const cur = ctx.activity;
    if (cur && cur.name !== name) {
      const ok = await ui.choose(`Quit ${cur.name}?`, [{ label: `Quit and start ${name}`, value: true }]);
      if (!ok) return false;
      try { cur.stop(); } catch (e) { ctx.report('traditions', e); }
      if (ctx.activity === cur) ctx.activity = null;
    }
    ctx.activity = { name, stop };
    return true;
  }
  const release = (name) => { if (ctx.activity && ctx.activity.name === name) ctx.activity = null; };
  const mark = (id, x, z, label, color = GT.buzz, y) => {
    const k = `trad:${id}`, o = ctx.markers.get(k);
    if (!o || o.x !== x || o.z !== z || o.label !== label) ctx.markers.set(k, { x, z, y, label, color, kind: 'pin' });
  };
  const unmark = (...ids) => ids.forEach((id) => ctx.markers.delete(`trad:${id}`));
  function teleport(x, z, yaw) {
    A.pos.set(x, col.groundAt(x, z, hAt(x, z) + 1), z);
    A.vel.set(0, 0, 0);
    A.yaw = A.camYaw = yaw;
    ctx.emit('teleport', { x, z });
  }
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
  function countdown(o, dt) {   // the title for a second, then 3-2-1-GO with the race instructions kept underneath; true while counting
    if (o.count <= 0) return false;
    const before = Math.ceil(o.count);
    o.count -= dt;
    const now = Math.ceil(o.count);
    if (now !== before && now <= 3) {
      if (now > 0) { ui.banner(String(now), o.sub, 1100); sfx.beep(660); } else { ui.banner('GO!', o.sub, 1500); sfx.beep(1320, 0.3); }
    }
    return o.count > 0;
  }

  // ---------------------------------------------------------------- 1. the steam whistle
  const wh = { t: 99, acc: 0, lastH: -1, lastT: -1e9 };
  function blow() {
    sfx.whistle(Math.hypot(A.pos.x - STEAM_AT.x, A.pos.y - STEAM_AT.y, A.pos.z - STEAM_AT.z));
    wh.t = 0; wh.acc = 0;
    const H = Math.floor(ctx.clock.hour);
    ui.toast(`Steam whistle · ${H % 12 || 12}:55 ${H < 12 ? 'AM' : 'PM'}`, 3200);
    ctx.emit('traditions:whistle', { hour: ctx.clock.hour });
  }
  function whistleTick(dt) {
    const c = ctx.clock, d = c.hour - c.prevHour;
    if (d > 0 && d < 0.02 && ctx.state === 'play' && c.prevHour % 1 < 55 / 60 && c.hour % 1 >= 55 / 60) {   // the clock flowed past :55
      const H = Math.floor(c.hour);   // a jump (settings, rb.hour) never counts, and never twice in the same hour
      if (H !== wh.lastH || (ctx.time - wh.lastT) * c.speed > 12) { wh.lastH = H; wh.lastT = ctx.time; blow(); }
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
  const heist = { on: false, t: 0, heat: 0, chase: 0, clone: null, orig: null, back: 0, gaveUp: false, px: 0, pz: 0, py: 0, pv: 0, seen: false, cue: 0 };
  const tAnchor = () => { const a = ctx.anchors.techTowerT; return a && a.object ? a : null; };
  const FAR = new THREE.Vector3(1e6, 0, 1e6);
  async function stealT() {
    const a = tAnchor(), B = ctx.buzz;
    if (heist.on || heist.back > 0 || !a || !a.object.visible || !B || A.mode !== 'buzz' || B.carrying) return false;
    if (!(await claim('Steal the T', () => endHeist('stop')))) return false;
    const clone = a.object.clone();
    clone.name = 'traditions:T'; clone.visible = true;
    a.object.updateWorldMatrix(true, false);
    a.object.matrixWorld.decompose(clone.position, clone.quaternion, clone.scale);
    ctx.castShadow(clone);
    a.object.visible = false;
    B.carry(clone);
    Object.assign(heist, { on: true, t: 0, heat: 0, chase: 35, clone, orig: a.object, gaveUp: false, px: A.pos.x, py: A.pos.y, pz: A.pos.z, pv: 0, seen: false, cue: 0 });
    for (const L of LIGHTS) { L.ax = a.pos.x + rnd(30); L.ay = a.pos.y - 12; L.az = a.pos.z + rnd(30); }
    sfx.siren(6);
    ui.banner('THE T IS YOURS', 'Fly it to midfield at Bobby Dodd. Stay out of the searchlights.', 3800);
    mark('drop', MID.x, MID.z, 'Midfield · plant the T', GT.buzz, MID.y);
    setGates([[MID.x, MID.z, 0, 9, C.gold, true], [MID.x, MID.z, PI, 9, C.gold, true]]);
    return true;
  }
  function restoreT() {   // our copy leaves the world, the real T is back on the tower
    const c = heist.clone;
    if (c) { ctx.uncastShadow(c); c.removeFromParent(); heist.clone = null; }
    if (heist.orig) heist.orig.visible = true;
    heist.orig = null; heist.back = 0;
  }
  function endHeist(why) {
    if (!heist.on) return;
    heist.on = false;
    if (why !== 'done' && ctx.buzz?.carrying) { try { ctx.buzz.drop(); } catch (e) { ctx.report('traditions', e); } }   // only ours while the heist runs
    release('Steal the T');
    beams.visible = false;
    setGates([]); unmark('drop');
    ui.panel('trad:race', null);
    if (why !== 'done') restoreT();
    if (why === 'busted') { ui.banner('BUSTED', 'Campus police lit you up. The T goes back on Tech Tower.', 4200); sfx.siren(2.5); }
    else if (why === 'lost') ui.toast('The T slipped away. Facilities put it back.', 3600);
  }
  function deliver() {
    const B = ctx.buzz;
    let o = null;
    try { o = B && B.carrying ? B.drop() : null; } catch (e) { ctx.report('traditions', e); }
    o = o || heist.clone;
    if (!o) return;
    heist.clone = o;
    root.add(o);
    o.position.set(MID.x, MID.y + 0.66, MID.z);
    o.rotation.set(0, PI / 2, 0);   // stands facing the west stands
    o.scale.set(1, 1, 1);
    o.visible = true;
    const time = heist.t, best = S.tBest == null || time < S.tBest;
    S.tCount++;
    if (best) S.tBest = +time.toFixed(2);
    store();
    endHeist('done');
    heist.back = 45;   // it goes back on the tower after a while
    confetti(MID.x, MID.y + 1.5, MID.z, 90);
    sfx.fanfare(); sfx.cheer();
    ui.banner('T STOLEN', `Planted at midfield in ${fmt(time)}${best ? ' · New record' : ` · Record ${fmt(S.tBest)}`} · Heist #${S.tCount}`, 5200);
    ctx.emit('traditions:done', { name: 'Steal the T', time, best: S.tBest });
  }
  // changing back from Buzz sets the load down: at midfield that plants it; anywhere else heistTick calls it lost next frame
  ctx.on('buzz:drop', (e) => { if (heist.on && e.auto && e.object === heist.clone && Math.hypot(A.pos.x - MID.x, A.pos.z - MID.z) < 16) deliver(); });
  function heistTick(dt) {
    if (!heist.on) return;
    heist.t += dt;
    const B = ctx.buzz, p = A.pos;
    if (A.mode !== 'buzz' || !B || !B.carrying) { endHeist('lost'); return; }
    const sp = Math.hypot(p.x - heist.px, p.y - heist.py, p.z - heist.pz) / Math.max(dt, 1e-3);
    heist.pv += (Math.min(sp, 60) - heist.pv) * Math.min(1, dt * 4);
    heist.px = p.x; heist.py = p.y; heist.pz = p.z;
    heist.chase -= dt;
    let lit = false;
    if (heist.chase > 0) {
      for (let i = 0; i < LIGHTS.length; i++) {   // each beam hunts Buzz with a lag that grows with his speed: keep moving
        const L = LIGHTS[i];
        const tx = p.x + Math.sin(ctx.time * 0.7 + L.ph) * 4, ty = p.y + 0.8, tz = p.z + Math.cos(ctx.time * 0.6 + L.ph) * 4;
        const dx = tx - L.ax, dy = ty - L.ay, dz = tz - L.az, d = Math.hypot(dx, dy, dz), step = (5 + 0.45 * heist.pv + 0.25 * d) * dt;
        if (d > step) { L.ax += (dx / d) * step; L.ay += (dy / d) * step; L.az += (dz / d) * step; } else { L.ax = tx; L.ay = ty; L.az = tz; }
        _d.set(L.ax - L.sx, L.ay - L.sy, L.az - L.sz);
        const len = _d.length() + 30;
        _d.normalize();
        beams.setMatrixAt(i, _m.compose(_p.set(L.sx, L.sy, L.sz), _q.setFromUnitVectors(UP, _d), _s.set(1, len, 1)));
        const px = p.x - L.sx, py = p.y + 0.5 - L.sy, pz = p.z - L.sz, t = px * _d.x + py * _d.y + pz * _d.z;
        if (t > 0 && t < len) {
          const r = BR0 + (BR1 * t) / len, ex = px - _d.x * t, ey = py - _d.y * t, ez = pz - _d.z * t;
          if (ex * ex + ey * ey + ez * ez < r * r) lit = true;
        }
      }
      beams.instanceMatrix.needsUpdate = true;
    } else if (!heist.gaveUp) { heist.gaveUp = true; ui.toast('The searchlights gave up. Get the T to midfield!', 3200); }
    const fade = clamp(Math.min(heist.t - 0.8, heist.chase) / 1.2, 0, 1), seen = lit && fade > 0.5;
    uBeamK.value = fade * (0.12 + 0.33 * ctx.U.uNight.value);
    beams.visible = fade > 0;
    if (seen && !heist.seen && heist.t > heist.cue) { heist.cue = heist.t + 3; sfx.beep(440, 0.25); ui.toast('Spotted! Keep moving.', 1400); }
    heist.seen = seen;
    heist.heat = clamp(heist.heat + (seen ? dt / 2.2 : -dt / 5), 0, 1);
    if (heist.heat >= 1) endHeist('busted');
  }

  // ---------------------------------------------------------------- 3. the Freshman Cake Race
  const hillA = CAKE.gates.findIndex((g) => g.name === 'Freshman Hill'), hillB = CAKE.gates.findIndex((g) => g.name === 'Cherry Street');
  const sHillA = CAKE.gates[hillA].s, sHillB = CAKE.gates[hillB].s, HILL = 0.88;
  const IDEAL = CAKE.len / 6 + ((sHillB - sHillA) / 6) * (1 / HILL - 1);   // flat-out sprint, hill included
  const cake = { on: false, count: 0, t: 0, next: 1, runners: [], endT: 0, npcDone: 0 };
  const _o = {}, _o2 = {};
  async function startCakeRace() {
    if (cake.on || mini.on) return false;
    if (A.mode !== 'walk') { ui.toast('The Cake Race is on foot.'); return false; }
    if (!(await claim('Freshman Cake Race', () => endCake('stop')))) return false;
    clearRunners();
    teleport(CAKE_START.x, CAKE_START.z, CAKE_START.yaw);
    const sub = touch() ? 'Push the stick past the ring to sprint.' : 'Fowler & 6th to Harrison Square, up Freshman Hill. Hold Shift to sprint.';   // short on a phone: the banner is 92vw there and runs under the side panels
    Object.assign(cake, { on: true, count: 4.2, t: 0, next: 1, npcDone: 0, endT: 0, sub });
    buttons('traditions:cake', [{ action: 'transform', hidden: true }]);   // no BUZZ button beside JUMP: one mis-tap would disqualify
    if (ctx.characters) {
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
    return true;
  }
  function endCake(why) {
    if (!cake.on) return;
    cake.on = false; cake.count = 0;
    buttons('traditions:cake', []);
    release('Freshman Cake Race');
    A.buffs?.delete('trad:hill');
    setGates([]); unmark('next', 'finish');
    ui.panel('trad:race', null);
    if (why === 'done') cake.endT = 12; else clearRunners();
    if (why === 'dq') ui.toast('Cake Race: on foot only. Disqualified.', 3600);
    if (why === 'lost') ui.toast('You left the route. Cake Race abandoned.', 3600);
  }
  function clearRunners() { for (const r of cake.runners) r.c.dispose(); cake.runners.length = 0; }
  function cakeTick(dt) {
    if (!cake.on) return;
    if (A.mode !== 'walk') { endCake('dq'); return; }
    if (countdown(cake, dt)) { A.pos.x = CAKE_START.x; A.pos.z = CAKE_START.z; A.vel.set(0, 0, 0); return; }
    cake.t += dt;
    const P = CAKE, g = P.gates[cake.next], d = Math.hypot(A.pos.x - g.x, A.pos.z - g.z), last = cake.next === P.gates.length - 1;
    const onHill = cake.next > hillA && cake.next <= hillB;
    if (onHill && A.buffs && !A.buffs.has('trad:hill')) A.buffs.set('trad:hill', { speedMul: HILL });
    if (!onHill) A.buffs?.delete('trad:hill');
    if (d < (last ? 14 : 11)) {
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
    const time = cake.t, best = S.cake == null || time < S.cake, place = 1 + cake.runners.filter((r) => r.done).length;
    if (best) S.cake = +time.toFixed(2);
    store();
    const medal = time <= IDEAL * 0.99 ? 'Gold' : time <= IDEAL * 1.09 ? 'Silver' : time <= IDEAL * 1.25 ? 'Bronze' : '';   // gates let you cut corners: Gold needs it
    endCake('done');
    const fin = CAKE.gates[CAKE.gates.length - 1];
    confetti(fin.x, hAt(fin.x, fin.z) + 2.5, fin.z);
    sfx.fanfare();
    ui.banner(`CAKE RACE · ${fmt(time)}`, `${ordinal(place)} of ${cake.runners.length + 1}${medal ? ` · ${medal} time` : ''}${best ? ' · New best' : ` · Best ${fmt(S.cake)}`}`, 5200);
    ui.toast(place === 1 ? 'You won the cake! (And a cupcake.)' : 'Every finisher gets a cupcake.', 4200);
    ctx.emit('traditions:done', { name: 'Freshman Cake Race', time, best: S.cake, place, medal });
  }
  const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;
  function runnersTick(dt) {
    if (cake.endT > 0 && (cake.endT -= dt) <= 0) { clearRunners(); return; }
    const going = !cake.on || cake.count <= 0;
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
  const K = { v: 0, steer: 0, steerIn: 0, crank: 0, spinR: 0, tip: 0, spill: 0, side: 1, roll: 0, pitch: 0, pit: 0, arm: false };
  const mini = { on: false, count: 0, t: 0, lap: 1, next: 1, lapT0: 0, laps: [], pitted: false, last: 0 };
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
      buttons('traditions', [{ action: 'jump', hidden: true }, { action: 'horn', label: 'BELL' }, { action: 'reset', label: 'RESET' }]);
      if (!mini.on) ui.toast(`Trike: ${touch() ? 'stick to pedal and steer, BELL, USE to get off' : 'W pedal, A/D steer, Shift stand, H bell, Q get off'}`, 3800);   // a race start has its banner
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
    if (mini.on && mini.count <= 0) {   // back to the last checkpoint, facing the next one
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
    const counting = mini.on && mini.count > 0;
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
    const stand = !frozen && input.held('sprint'), pedal = frozen ? 0 : Math.max(0, my), brake = frozen ? 0 : Math.max(0, -my);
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
    p.y = col.groundAt(p.x, p.z, p.y, 0.5);
    if (!Number.isFinite(p.x + p.y + p.z)) { teleport(GRID.x, GRID.z, GRID.yaw); K.v = 0; }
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
    if (rider) {   // a crouched student, legs turning with the cranks
      rider.update(dt, Math.abs(K.v) > 0.15 ? 1 : 0, false);
      rider.phase = (((K.crank / TAU) % 1) + 1) % 1;
      rider.landT = 0; rider.landK = stand ? 0.7 : 1.45;
      rider.object.position.set(0, SEAT + 0.03 - rider.pelvisY, -0.08);
    }
  }
  async function startMini500() {
    if (mini.on || cake.on) return false;
    if (A.mode !== 'walk' && A.mode !== 'trike') { ui.toast('Walk to the Mini 500 check-in to race.'); return false; }
    if (!(await claim('Mini 500', () => endMini('stop')))) return false;
    const sub = touch() ? '3 laps. One pit stop: hold USE in the pit box.' : '3 laps of Peters Parking Deck. One pit stop: hold Q in the pit box.';
    Object.assign(mini, { on: true, count: 4.2, t: 0, lap: 1, next: 1, lapT0: 0, laps: [], pitted: false, sub });
    if (A.mode !== 'trike') { trike.group.position.set(GRID.x, 0, GRID.z); mount(); }
    teleport(GRID.x, GRID.z, GRID.yaw);
    Object.assign(K, { v: 0, tip: 0, spill: 0, pit: 0 });
    showGates(MINI, 1, 0);
    mark('pit', PIT.x, PIT.z, 'Pit box', '#F2C230');
    ui.banner('MINI 500', sub, 3600);
    return true;
  }
  function askQuit() {   // Q with no prompt mid-race (touch: the far 'Quit the Mini 500' prompt)
    if (!mini.pitted && Math.hypot(A.pos.x - PIT.x, A.pos.z - PIT.z) < 12) { ui.toast(`Pit stop: stop in the box and hold ${touch() ? 'USE' : 'Q'}.`, 2600); return; }   // just short of the box is no quit
    ui.choose('Quit the Mini 500?', [{ label: 'Quit the race', value: true }]).then((ok) => { if (ok && mini.on) { endMini('stop'); A.setMode('walk'); } });
  }
  function endMini(why) {
    if (!mini.on) return;
    mini.on = false; mini.count = 0;
    release('Mini 500');
    setGates([]); unmark('next', 'pit');
    ui.panel('trad:race', null);
    if (why === 'dq') ui.toast('Mini 500: you left the trike. Disqualified.', 3600);
    if (why === 'lost') ui.toast('You left the course. Mini 500 abandoned.', 3600);
  }
  function miniTick(dt) {
    if (!mini.on) return;
    if (countdown(mini, dt)) return;
    mini.t += dt;
    const n = MINI.gates.length, g = MINI.gates[mini.next % n], d = Math.hypot(A.pos.x - g.x, A.pos.z - g.z);
    if (d < 10) {
      if (mini.next % n === 0) {   // across the line: a lap
        const lt = mini.t - mini.lapT0;
        mini.laps.push(lt); mini.lapT0 = mini.t;
        if (mini.lap >= 3) { finishMini(); return; }
        mini.lap++; mini.next = 1;
        sfx.fanfare();
        ui.toast(`Lap ${mini.laps.length}: ${fmt(lt)}${mini.lap === 3 ? ' · Final lap!' : ''}${mini.pitted ? '' : ' · Pit stop still to do'}`, 2600);
      } else { mini.next++; sfx.gate(); }
      showGates(MINI, mini.next, 0);
    } else {
      const pg = MINI.gates[(mini.next - 1) % n];
      if (d > Math.hypot(g.x - pg.x, g.z - pg.z) + 150) endMini('lost');
    }
  }
  function finishMini() {
    const pen = mini.pitted ? 0 : 20, time = mini.t + pen, lapBest = Math.min(...mini.laps), best = S.mini == null || time < S.mini;
    if (best) S.mini = +time.toFixed(2);
    if (S.miniLap == null || lapBest < S.miniLap) S.miniLap = +lapBest.toFixed(2);
    store();
    endMini('done');
    confetti(M0.x, hAt(M0.x, M0.z) + 3, M0.z);
    sfx.fanfare(); sfx.cheer();
    ui.banner(`MINI 500 · ${fmt(time)}`, `${pen ? 'No pit stop: +20 s · ' : ''}Best lap ${fmt(lapBest)}${best ? ' · New record' : ` · Record ${fmt(S.mini)}`}`, 5200);
    ctx.emit('traditions:done', { name: 'Mini 500', time, best: S.mini, lapBest });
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
    A.buffs?.set('luck', { speedMul: 1.08, until: ctx.time + 90, luck: true });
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
    A.buffs?.set('taco', { speedMul: mul, until: ctx.time + secs });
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
  I.add({ id: 'trad:cake', pos: CAKE_E, r: 6, label: 'Start the Freshman Cake Race', when: () => walking() && !cake.on && !mini.on, use: () => startCakeRace() });
  I.add({ id: 'trad:mini', pos: CHECKIN, r: 3.4, label: 'Mini 500: race 3 laps', when: () => (walking() || A.mode === 'trike') && !mini.on && !cake.on, use: () => startMini500() });
  I.add({ id: 'trad:trike', pos: trike.group.position, r: 2.4, label: 'Ride the trike', when: () => walking() && !ctx.activity && trike.group.position.distanceTo(CHECKIN) > 4, use: mount });
  I.add({ id: 'trad:pit', pos: PIT, r: 3.4, label: 'Hold to reverse the front wheel', when: () => mini.on && !mini.pitted && A.mode === 'trike' && mini.count <= 0, use: () => {} });
  // touch shows USE only with a prompt: getting off is the farthest prompt, so any real one nearby wins
  const OFF = { x: 0, y: undefined, z: 0 };
  const offPos = () => { OFF.x = A.pos.x + 30; OFF.z = A.pos.z; return OFF; };
  I.add({ id: 'trad:getoff', get pos() { return offPos(); }, r: 31, label: 'Get off the trike', when: () => A.mode === 'trike' && !mini.on && touch(), use: () => A.setMode('walk') });
  // also during the countdown: USE stays put under the finger that started the race (a vanishing button loses its pointerup)
  I.add({ id: 'trad:quit', get pos() { return offPos(); }, r: 31, label: 'Quit the Mini 500', when: () => A.mode === 'trike' && mini.on && touch(), use: askQuit });
  I.add({
    id: 'trad:stealT', get pos() { return tAnchor()?.pos || FAR; }, r: 8, label: 'Steal the T',
    when: () => A.mode === 'buzz' && !!ctx.buzz && !ctx.buzz.carrying && !heist.on && heist.back <= 0 && !!tAnchor()?.object.visible, use: () => stealT(),
  });
  const MIDP = new THREE.Vector3();   // follows Buzz's height: the prompt needs only the 16 m radius, like the change-back plant
  I.add({
    id: 'trad:tDrop', get pos() { return MIDP.set(MID.x, Math.min(A.pos.y, MID.y + 120), MID.z); }, r: 16, label: 'Plant the T at midfield',
    when: () => heist.on && A.mode === 'buzz' && !!ctx.buzz?.carrying, use: deliver,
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
  function hud() {
    if (cake.on && cake.count <= 0) {
      const g = CAKE.gates[cake.next];
      ui.panel('trad:race', `<div class="rb-k">Freshman Cake Race</div><b style="font-size:22px">${fmt(cake.t)}</b><div>Checkpoint ${cake.next}/${CAKE.gates.length - 1}${g.name ? ` · ${g.name}` : ''}</div>${S.cake != null ? `<div class="rb-k">Best ${fmt(S.cake)}</div>` : ''}`);
    } else if (mini.on && mini.count <= 0) {
      ui.panel('trad:race', `<div class="rb-k">Mini 500 · Lap ${mini.lap}/3</div><b style="font-size:22px">${fmt(mini.t)}</b><div>Lap ${fmt(mini.t - mini.lapT0)}${mini.laps.length ? ` · Last ${fmt(mini.laps[mini.laps.length - 1])}` : ''}</div><div>${mini.pitted ? 'Pit stop done' : K.pit > 0 ? `Reversing wheel ${Math.round((K.pit / PIT_HOLD) * 100)}%` : 'Pit stop: to do'}</div>${K.pit > 0 ? bar(K.pit / PIT_HOLD, '#F2C230') : ''}${S.mini != null ? `<div class="rb-k">Record ${fmt(S.mini)}</div>` : ''}`);
    } else if (heist.on) {
      ui.panel('trad:race', `<div class="rb-k">Steal the T</div><b style="font-size:22px">${fmt(heist.t)}</b><div>${heist.seen ? 'Spotted! Keep moving' : heist.chase > 0 ? `Searchlights ${Math.ceil(heist.chase)} s` : 'Searchlights gone'}</div>${bar(heist.heat, heist.seen || heist.heat > 0.6 ? '#FF6B5A' : GT.buzz)}`);
    }
  }
  function slow() {
    const p = A.pos, free = !ctx.activity;
    const near = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
    if (free && walking() && near(CAKE_E.x, CAKE_E.z, 300)) mark('cake', CAKE_E.x, CAKE_E.z, 'Freshman Cake Race', GT.gold); else unmark('cake');
    if (free && (walking() || A.mode === 'trike') && near(CHECKIN.x, CHECKIN.z, 300)) mark('mini', CHECKIN.x, CHECKIN.z, 'Mini 500', GT.gold); else unmark('mini');
    const a = tAnchor();
    if (free && A.mode === 'buzz' && a && a.object.visible && heist.back <= 0) mark('t', a.pos.x, a.pos.z, 'Steal the T', GT.buzz, a.pos.y - 3); else unmark('t');
    const tb = taco();
    if (free && walking() && near(tb.x, tb.z, 250)) mark('taco', tb.x, tb.z, late() ? 'Late-night taco' : 'Taco Bell', '#9B59B6'); else unmark('taco');
    if (I.current?.id === 'trad:taco') ui.prompt(I.current.label);   // interact shows a label once; this one follows the clock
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
    for (const [k, name] of [['taco', 'Taco boost'], ['luck', "Sideways' luck"]]) {
      const b = A.buffs?.get(k);
      if (b && b.until > ctx.time) rows.push(`<div>${name} · ${Math.ceil(b.until - ctx.time)} s</div>`);
    }
    ui.panel('trad:buff', rows.length ? `<div class="rb-k">Boosts</div>${rows.join('')}` : null);
  }

  // ---------------------------------------------------------------- frame
  let t10 = 0, t2 = 0;
  function update(dt) {
    const t0 = performance.now();
    whistleTick(dt);
    if (ctx.state === 'play') { cakeTick(dt); miniTick(dt); heistTick(dt); }
    if (cake.runners.length) runnersTick(dt);
    if (heist.back > 0 && (heist.back -= dt) <= 0) { restoreT(); if (Math.hypot(A.pos.x - MID.x, A.pos.z - MID.z) < 250) ui.toast('Facilities took the T back to Tech Tower.', 3000); }
    if (btnQ.size && (ctx.time - btnT > 0.5 || (!input.held('interact') && !input.held('transform')))) { btnQ.forEach((list, owner) => ctx.emit('ui:buttons', { owner, buttons: list })); btnQ.clear(); }
    if (fxDirty) { for (const b of fxAttr) b.needsUpdate = true; fxDirty = false; }
    fx.visible = ctx.time < fxUntil;
    if ((t10 += dt) > 0.1) { t10 = 0; hud(); }
    if ((t2 += dt) > 0.5) { t2 = 0; slow(); }
    perf.acc += performance.now() - t0; perf.ms += (perf.acc - perf.ms) * 0.05; perf.acc = 0;   // running average, CPU only
  }

  ctx.traditions = {
    whistle: blow, startCakeRace, startMini500, stealT, collect,
    // Other players' trikes (multiplayer): own uniforms, the same geometry; userData.seat = [pelvis height, z] for the rider.
    makeTrike() {
      const m = trikeMesh.material.clone();
      m.uniforms = { ...trikeMesh.material.uniforms, uTk: { value: new THREE.Vector4() } };
      const o = new THREE.Mesh(trikeMesh.geometry, m);
      o.userData.seat = [SEAT + 0.03, -0.08];
      return o;
    },
    burdell: { spots: SPOTS, found: () => S.burdell.length },
    state: () => ({
      cake: { on: cake.on, count: cake.count, t: cake.t, next: cake.next, gates: CAKE.gates.length, len: CAKE.len, ideal: IDEAL, runners: cake.runners.map((r) => +r.s.toFixed(1)) },
      mini: { on: mini.on, count: mini.count, t: mini.t, lap: mini.lap, next: mini.next, gates: MINI.gates.length, len: MINI.len, pitted: mini.pitted, laps: mini.laps.slice(), v: K.v, pit: K.pit, spill: K.spill },
      heist: { on: heist.on, t: heist.t, heat: heist.heat, chase: heist.chase, back: heist.back }, ms: perf.ms,
      whistle: { t: wh.t }, save: { ...S, burdell: S.burdell.slice() }, pit: [PIT.x, PIT.z], grid: [GRID.x, GRID.z, GRID.yaw], cake0: [CAKE_E.x, CAKE_E.z], trike: trike.group.position.toArray(),
    }),
  };
  return { update };
}
