// Nav vs Willage: Dining Wars (DESIGN.md mechanic 3), and the ambient students of npcs.js.
//
// Pick a side at a hall door ([Q] Join Nav at North Avenue, [Q] Join Willage at West Village), then the length and the
// difficulty: Quick is 2:30 over the three zones on your side of campus, Full is 5:00 over all five; Freshman, Sophomore
// and Senior set the crew sizes. Five capture zones sit between the halls (Glenn-Towers Quad, Harrison Square, Tech Green, Stamps Field,
// Burger Bowl): stand in one to fill its ring. Students recruited from the crowd wear team colours (a pip floats over
// each), run zone to zone, take zones back and throw food. F, left click or THROW throws a taco, waffle, pizza slice
// or cookie in an arc toward the aim (it locks onto a rival near the crosshair); a hit makes a rival stagger out of the
// zone for a few seconds. Ammo is limited: a zone you stand in feeds you one at a time, and [Q] Restock at Brittain's
// supply table (neutral ground) or at your own hall refills at once.
// The side holding the most zones when time runs out wins (a tie goes to the longer total hold). You do not count in
// a zone while you ride, drive or fly; the rocket bike is there for the way between zones (12 m/s at most, 18 in a quick round; no throwing).
// The round is a ctx.games activity: claim, results card and saved best come from games.js.
//
// Together (party.js, live): one world for both sides, anyone may join mid-round. The host's browser decides where the
// crews go, who holds a zone and the clock; every browser keeps the whole round and goes on by itself when the host is gone.
// Messages (numbers only, see "playing together" below):
//   state  host, 5 a second: [time, half, hold x2, 5 x (ctl, owner, n x2), crew x (tag, zone, ox, oz, x, z, stun)]
//   zone [i]  the zone you stand in, -1: none.   throw [x, y, z, vx, vy, vz, type]
//   hit [type]  "you got me", to the thrower: you decide what hits you.   bot [tag]  I hit that student
//   splat []  I was hit, by anyone: nothing hits me for 2 s.   ping [ms], pong [ms]  how long a throw takes to reach you
// Students you can see still walk, throw and dodge in your own browser; their food only ever hits you, not other players.
//
// Draw calls: zone rings, beacons and team pips (1, unlit, uniform-driven), food and crumbs (1, instanced, lit), the
// supply table (1, lit). Students are ctx.characters (player.js).
//   ctx.dining = { active, side, timeLeft, ammo, zones, score(), join(side, opts), start(side, opts), stop(), restock(),
//                  throwFood(), sim(seconds), stats() }       side: 'nav' | 'willage';
//                  opts: { quick, level: 0 Freshman | 1 Sophomore | 2 Senior } (default: full, Sophomore)
//   ctx.npcs = the crowd (npcs.js)
import * as THREE from 'three';
import { createNpcs } from './npcs.js';

const NAME = 'Dining Wars';
const NAV = 0, WV = 1, NONE = -1;
const ROUND = [300, 150], AMMO = 12, FEED = 1.5, CAP = 1 / 8, GRAV = 12, SPLAT = 0.9, GRACE = 1.1, STUN = 3.6;
const BIKE = [12, 18];   // m/s, full and quick: in 2:30 the same distances would be 70% of the round at 12
const LEVELS = [{ name: 'Freshman', army: [5, 4] }, { name: 'Sophomore', army: [4, 5] }, { name: 'Senior', army: [4, 6] }];   // your crew, theirs
const NEUTRAL = '#D6DBD4';
const TEAMS = [
  { key: 'nav', name: 'Nav', up: 'NAV', hall: 'North Avenue', glow: '#4C9BE8', shirt: '#003057', hat: 'GT cap', door: [514, 395] },
  { key: 'willage', name: 'Willage', up: 'WILLAGE', hall: 'West Village', glow: '#EAAA00', shirt: '#EAAA00', hat: 'RAT cap', door: [-673, -545.5] },
];   // (the researched Willage door, -678, -544, stands in a row of street trees: this is 5 m east, its pad on the walk and lawn, off the street)
const BRITTAIN = [540, 245];
// East to west, symmetric about the halls (research/buzz_traditions.md 2.1; Brittain stays neutral).
const ZONES = [
  { key: 'gtq', name: 'Glenn-Towers Quad', short: 'GLN', x: 556, z: 157, r: 10 },
  { key: 'har', name: 'Harrison Square', short: 'HAR', x: 189, z: 214, r: 11 },
  { key: 'tg', name: 'Tech Green', short: 'GRN', x: -12, z: -6, r: 13 },
  { key: 'rsf', name: 'Stamps Field', short: 'STF', x: -588, z: -237, r: 13 },
  { key: 'bbf', name: 'Burger Bowl', short: 'BBF', x: -519, z: -412, r: 13 },
];
// Quick: the zones in play per side, and where the rival crew starts (their hall is too far away for 2:30).
const QUICK = [{ zones: ['gtq', 'har', 'tg'], from: [20, 60] }, { zones: ['rsf', 'bbf', 'tg'], from: [-250, -150] }];
const AWAY = [[-190, 200], [-258, -150]];   // in a party that side has players, not only students: open lawns about as far from the zones as the hall is
const FOOD = ['taco', 'waffle', 'pizza slice', 'cookie'];
const CRUMB = [['#E2B04E', '#6DB33F', '#D3452E'], ['#D99A3E', '#FFE07A', '#B9782F'], ['#F1BE48', '#B7342A', '#C98848'], ['#C58A4E', '#3B2414', '#E0B07A']];
const CREW = 12, START = 4.2;   // in a party: students per side at most (the message size), and the countdown
const LINES = {
  join: [['First 24-hour dining hall on campus. The Night Shift remembers.', 'Ten floors of 1996 Olympic Village above you. Eat like an athlete.'],
    ['Three floors of porches. One very large roof.', "Opened 2017 on a parking lot. You're welcome, West Campus."]],
  brittain: ['1928. Ten stone faces are watching you eat.', 'No fryer since 2026. The fries are baked. Make peace with it.', 'The great window was a student project. So is your food fight.'],
  hit: ["Taco'd!", 'Waffled!', 'Pizza delivered!', 'Cookie crumbled!'],
  hurt: ['Taco to the face. Extra sauce.', 'Waffled. Syrup everywhere.', 'Pizza slice. Cheesy move.', "Cookie'd. Crumbs in your hair."],
};
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export async function init(ctx) {
  const { scene, camera, input, collide: col } = ctx;
  const A = ctx.avatar, G = ctx.games;
  const npcs = createNpcs(ctx);
  ctx.npcs = npcs;
  const groundY = (x, z, y = Infinity) => col.groundAt(x, z, y, 0);

  // ---------------------------------------------------------------- places (anchors from the dining landmarks, else research doors)
  const anchorXZ = (k, d) => { const a = ctx.anchors && ctx.anchors[k]; return a && a.pos ? [a.pos.x, a.pos.z] : d; };
  const doors = [anchorXZ('nav', TEAMS[0].door), anchorXZ('willage', TEAMS[1].door)];
  const doorV = doors.map(([x, z]) => new THREE.Vector3(x, groundY(x, z, ctx.heightAt(x, z) + 1.5), z));
  const bd = anchorXZ('brittain', BRITTAIN);
  // Supply table on Brittain Lawn, south of the walk to the door (as in the 2024 photo), facing the walk.
  // Its pad (1.6 m in front, r 2.6) must miss the lamps, benches and trunks trees.js already placed (no colliders).
  const clearOfProps = (x, z, r) => {
    const T = ctx.trees;
    if (!T) return true;
    for (const a of Object.values(T.props)) for (let i = 0; i < a.length; i += 4) if (Math.hypot(a[i] - x, a[i + 2] - z) < r) return false;
    for (let i = 0; i < T.count; i++) if (Math.hypot(T.x[i] - x, T.z[i] - z) < r) return false;
    return true;
  };
  let table = null;
  for (const [ox, oz] of [[-12, 6.5], [-9, 6.5], [-12, 9.5], [-12, -6.5], [-17, 4]]) {
    const x = bd[0] + ox, z = bd[1] + oz;
    if (!col.shapesAt(x, z).some((p) => p.top > ctx.heightAt(x, z) + 0.4) && clearOfProps(x, z - 1.6, 3.2)) { table = { x, z }; break; }
  }
  table = table || { x: bd[0] - 12, z: bd[1] + 6.5 };
  table.y = groundY(table.x, table.z, ctx.heightAt(table.x, table.z) + 0.5);
  const tableV = new THREE.Vector3(table.x, table.y, table.z - 1.2);
  const zones = ZONES.map((Z) => ({ ...Z, y: groundY(Z.x, Z.z, ctx.heightAt(Z.x, Z.z) + 1), ctl: 0, owner: NONE, n: [0, 0], flash: 0, tick: 0, off: false, rays: [] }));
  // Approach lines into each zone: students who appear near you jog in along one of these. Each is walked out from the
  // centre in 2 m steps for as long as a student could walk back in: no wall, no step up of more than 0.9 m.
  for (const Z of zones) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * TAU, sx = Math.sin(a), sz = -Math.cos(a), ys = new Float32Array(33);
      let y = Z.y, d = 0;
      ys[0] = y;
      for (let st = 2; st <= 64; st += 2) {
        const x = Z.x + sx * st, z = Z.z + sz * st, g = col.groundAt(x, z, y + 0.6, 0);
        if (g < y - 0.9 || col.shapesAt(x, z).some((p) => p.bottom < g + 1.6 && p.top > g + 0.6)) break;
        y = g; d = st; ys[st / 2] = g;
      }
      if (d >= Z.r + 8) Z.rays.push({ a, d: d - 2, sx, sz, ys });
    }
    if (!Z.rays.length) Z.rays.push({ a: 0, d: Z.r + 8, sx: 0, sz: -1, ys: new Float32Array(33).fill(Z.y) });
  }

  // ---------------------------------------------------------------- zone rings, beacons, team pips: one unlit draw
  // Sites 0-4 zones, 5 Nav door, 6 Willage door, 7 supply table, 8 the progress ring at your feet while you stand in a
  // zone, 9 the lock ring under the rival F would hit. Per-site state lives in uniforms; pips (16) float over team
  // students, positioned by uniforms too.
  const SITES = [
    ...zones.map((Z) => ({ x: Z.x, z: Z.z, y: Z.y, r: Z.r, zone: true, beam: 55 })),
    { x: doorV[0].x, z: doorV[0].z, y: doorV[0].y, r: 2.1, zone: false, beam: 16 },
    { x: doorV[1].x, z: doorV[1].z, y: doorV[1].y, r: 2.1, zone: false, beam: 16 },
    { x: table.x, z: table.z - 1.6, y: table.y, r: 2.6, zone: false, beam: 9 },
    { x: 0, z: 0, y: 0, r: 1.2, zone: false, follow: true, beam: 0 },
    { x: 0, z: 0, y: 0, r: 0.75, zone: false, follow: true, beam: 0 },
  ];
  const NPIP = 16;
  const uA = SITES.map(() => new THREE.Vector4()), uB = SITES.map(() => new THREE.Vector4()), uC = SITES.map(() => new THREE.Vector4());
  const uP = SITES.map((S) => new THREE.Vector4(S.x, S.y, S.z, S.zone ? 1.1 : 0.6));
  const uH = Array.from({ length: NPIP }, () => new THREE.Vector4());
  const glow = TEAMS.map((t) => ctx.look.linV(t.glow)), neutralV = ctx.look.linV(NEUTRAL), greyV = ctx.look.linV('#8A8F94');
  const siteMesh = (() => {
    const pos = [], nor = [], st = [], idx = [];
    const v = (x, y, z, a, b, c, s, part, u, w) => { pos.push(x, y, z); nor.push(a, b, c); st.push(s, part, u, w); return pos.length / 3 - 1; };
    SITES.forEach((S, s) => {
      const g = S.follow ? () => -0.07 : (x, z) => groundY(x, z, S.y + 0.8);
      const SEG = S.zone ? 96 : S.follow ? 48 : 40, w = S.zone ? 0.7 : 0.22, r0 = S.r - w, RP = S.follow ? 5 : 0;
      let b = pos.length / 3;
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG, a = u * TAU, sx = Math.sin(a), sz = -Math.cos(a);
        v(S.x + sx * r0, g(S.x + sx * r0, S.z + sz * r0) + 0.13, S.z + sz * r0, 0, 1, 0, s, RP, u, 0);
        v(S.x + sx * S.r, g(S.x + sx * S.r, S.z + sz * S.r) + 0.13, S.z + sz * S.r, 0, 1, 0, s, RP, u, 1);
      }
      for (let i = 0; i < SEG; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      if (S.follow) return;
      const DS = SEG / 2, RK = S.zone ? 5 : 2;
      b = pos.length / 3;
      for (let k = 0; k <= RK; k++) for (let i = 0; i <= DS; i++) {
        const u = i / DS, a = u * TAU, rr = (r0 * k) / RK, x = S.x + Math.sin(a) * rr, z = S.z - Math.cos(a) * rr;
        v(x, g(x, z) + 0.09, z, 0, 1, 0, s, 1, u, k / RK);
      }
      for (let k = 0; k < RK; k++) for (let i = 0; i < DS; i++) { const a = b + k * (DS + 1) + i, c = a + DS + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
      const y0 = g(S.x, S.z);
      for (const [rad, part, segs] of [[S.zone ? 0.22 : 0.12, 2, 10], [S.zone ? 1.1 : 0.6, 3, 14]]) {
        b = pos.length / 3;
        for (let j = 0; j <= 1; j++) for (let i = 0; i <= segs; i++) {
          const u = i / segs, a = u * TAU, sx = Math.sin(a), sz = -Math.cos(a);
          v(S.x + sx * rad, y0 + j * S.beam, S.z + sz * rad, sx, 0, sz, s, part, u, j);
        }
        for (let i = 0; i < segs; i++) { const a = b + i, c = a + segs + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
      }
    });
    // team pips: small spinning diamonds (octahedra), placed by uH
    const O = [[0, 0.26, 0], [0, -0.26, 0], [0.15, 0, 0], [-0.15, 0, 0], [0, 0, 0.15], [0, 0, -0.15]];
    const F = [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 4, 2], [1, 3, 4], [1, 5, 3], [1, 2, 5]];
    for (let k = 0; k < NPIP; k++) for (const f of F) {
      const b0 = pos.length / 3;
      for (const i of f) v(O[i][0], O[i][1], O[i][2], O[i][0], O[i][1], O[i][2], 100 + k, 4, 0, 0);
      idx.push(b0, b0 + 1, b0 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('aSite', new THREE.Float32BufferAttribute(st, 4));
    geo.setIndex(idx);
    const mat = ctx.look.unlitMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: [-2, -4],
      uniforms: { uA: { value: uA }, uB: { value: uB }, uC: { value: uC }, uP: { value: uP }, uH: { value: uH }, uTeam: { value: [neutralV, glow[0], glow[1], greyV] } },
      vertexPars: /* glsl */ `
attribute vec4 aSite;
uniform vec4 uA[${SITES.length}]; uniform vec4 uB[${SITES.length}]; uniform vec4 uC[${SITES.length}]; uniform vec4 uP[${SITES.length}];
uniform vec4 uH[${NPIP}]; uniform vec3 uTeam[4];
varying vec4 vS; varying vec4 vA; varying vec4 vB; varying vec4 vC;`,
      vertexMain: /* glsl */ `
vS = aSite;
if (aSite.x > 99.5) {
  vec4 h = uH[int(aSite.x + 0.5) - 100];
  float c = cos(uTime * 2.3), s = sin(uTime * 2.3), on = step(0.5, h.w);
  vec3 p = transformed;
  p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z);
  transformed = (h.xyz + p + vec3(0.0, 0.07 * sin(uTime * 3.1 + h.x * 0.7), 0.0)) * on;
  vA = vec4(uTeam[int(clamp(h.w, 0.0, 3.0) + 0.5)], 1.0); vB = vA; vC = vec4(on, 1.0, 0.0, 0.0);
} else {
  int i = int(aSite.x + 0.5);
  vA = uA[i]; vB = uB[i]; vC = uC[i];
  vec4 P = uP[i];
  if (aSite.y > 4.5) transformed += P.xyz;   // the ring at your feet
  else if (aSite.y > 1.5) {   // beacons widen with distance so they still read across campus
    float d = distance(uCamPos.xz, P.xz);
    transformed.xz = P.xz + (transformed.xz - P.xz) * max(1.0, d * 0.0045 / (aSite.y > 2.5 ? P.w : P.w * 0.2));
  }
  if (vC.x < 0.01) transformed = vec3(0.0);
}`,
      fragmentPars: /* glsl */ `
varying vec4 vS; varying vec4 vA; varying vec4 vB; varying vec4 vC;
float hexEdge(vec2 p) {          // 0 at a honeycomb cell centre, 1 on its edge
  p *= 0.62;
  vec2 s = vec2(1.0, 1.7320508);
  vec4 hc = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - hc.xy * s, p - (hc.zw + 0.5) * s);
  vec2 q = abs(dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw);
  return max(dot(q, s * 0.5), q.x) * 2.0;
}`,
      fragmentMain: /* glsl */ `
float part = vS.y, u = vS.z, v = vS.w;
vec3 arc = vA.rgb, base = vB.rgb, c = base;
float frac = vA.a, pulse = vB.a, beam = vC.y, flash = vC.z, a = 0.0;
if (part < 0.5 || part > 4.5) {   // ring: capture progress fills clockwise from north in the capturing colour
  bool f = u <= frac;
  c = f ? arc : base;
  a = (f ? 0.95 : 0.4) * (0.72 + 0.28 * step(0.3, fract(u * 64.0)));
  a *= 0.45 + 0.55 * smoothstep(0.0, 0.35, v) * smoothstep(1.0, 0.65, v);
} else if (part < 1.5) {          // floor: a faint honeycomb toward the rim
  c = frac > 0.999 ? arc : base;
  a = (0.03 + 0.07 * v * v + smoothstep(0.82, 0.95, hexEdge(vWorld.xz)) * (0.02 + 0.16 * v * v)) * (0.75 + 0.5 * pulse);
} else if (part < 2.5) {          // beacon core: bands rising
  c = arc;
  a = beam * pow(1.0 - v, 1.25) * (0.5 + 0.3 * smoothstep(0.0, 0.3, fract(v * 7.0 - uTime * 0.6)));
} else if (part < 3.5) {          // beacon glow, soft at its silhouette
  c = arc;
  vec3 vd = uCamPos - vWorld;
  float rim = abs(dot(normalize(vec2(n.x, n.z) + 1e-5), normalize(vd.xz + 1e-5)));
  a = beam * pow(1.0 - v, 2.0) * 0.34 * rim * rim;
} else if (part < 4.5) {          // team pip
  c = arc; a = 0.95;
}
if (part > 1.5 && part < 3.5) a *= smoothstep(8.0, 45.0, distance(uCamPos.xz, vWorld.xz));   // a beacon is for finding zones from afar
albedo = vec3(0.0);
emissive = c * (1.0 + flash * 1.4);
alpha = clamp(a * vC.x * (1.0 + flash * 0.6), 0.0, 1.0);`,
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.renderOrder = 2;
    return m;
  })();
  ctx.addLayer('dining', siteMesh);

  // ---------------------------------------------------------------- food: tacos, waffles, pizza slices, cookies, crumbs (one instanced draw)
  const NT = 11, NPROJ = 24, NCR = 64, NI = NT + NPROJ + NCR;
  const food = (() => {
    const parts = [];
    const add = (g, kind, hex) => {
      if (g.index) g = g.toNonIndexed();
      g.deleteAttribute('uv');
      g.computeVertexNormals();
      const n = g.attributes.position.count, c = new THREE.Color(hex), cl = new Float32Array(n * 3), k = new Float32Array(n);
      for (let i = 0; i < n; i++) { cl[i * 3] = c.r; cl[i * 3 + 1] = c.g; cl[i * 3 + 2] = c.b; k[i] = kind; }
      g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
      g.setAttribute('aKind', new THREE.BufferAttribute(k, 1));
      parts.push(g);
    };
    const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    // taco: a folded shell (open half tube along x) with lettuce, meat, tomato and cheese
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 9, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2), 0, '#E2B04E');
    add(box(0.21, 0.03, 0.15, 0, -0.012, 0), 0, '#6DB33F');
    add(box(0.19, 0.03, 0.1, 0, -0.04, 0), 0, '#7B4A2B');
    for (const [x, z] of [[-0.06, 0.03], [0.02, -0.035], [0.07, 0.02]]) add(box(0.035, 0.03, 0.035, x, 0.01, z), 0, '#D3452E');
    add(box(0.05, 0.02, 0.03, -0.01, 0.012, 0.01), 0, '#F4C542');
    // waffle: round, golden, a butter pat (the grid is painted in the shader)
    add(new THREE.CylinderGeometry(0.12, 0.12, 0.042, 10), 1, '#D99A3E');
    add(box(0.05, 0.022, 0.05, 0.01, 0.031, 0), 1, '#FFE07A');
    // pizza slice: a wedge, crust on the arc, pepperoni
    add(new THREE.CylinderGeometry(0.21, 0.21, 0.026, 3, 1, false, -0.34, 0.68).translate(0, 0, -0.1), 2, '#F1BE48');
    add(new THREE.CylinderGeometry(0.215, 0.215, 0.046, 3, 1, true, -0.34, 0.68).translate(0, 0.008, -0.1), 2, '#C98848');
    for (const [x, z] of [[0, -0.02], [-0.03, 0.05], [0.035, 0.045]]) add(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 7).translate(x, 0.016, z), 2, '#B7342A');
    // cookie: chips painted in the shader
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 11), 3, '#C58A4E');
    // crumb (coloured per instance)
    add(new THREE.TetrahedronGeometry(0.05), 4, '#FFFFFF');
    const geo = ctx.utils.mergeGeometries(parts, false);
    for (const g of parts) g.dispose();
    const type = new THREE.InstancedBufferAttribute(new Float32Array(NI), 1);
    type.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aType', type);
    const mat = ctx.look.litMaterial({
      vertexColors: true, side: THREE.DoubleSide,
      vertexPars: 'attribute float aKind; attribute float aType; varying vec3 vLoc; varying float vKind;',
      vertexMain: 'vLoc = position; vKind = aKind; if (abs(aKind - aType) > 0.5) transformed = vec3(0.0);',
      fragmentPars: 'varying vec3 vLoc; varying float vKind;',
      fragmentMain: /* glsl */ `
if (vKind > 0.5 && vKind < 1.5) { vec2 g = abs(fract(vLoc.xz * 21.0) - 0.5); albedo *= (abs(vLoc.y) > 0.012 && min(g.x, g.y) < 0.13) ? 0.62 : 1.0; }
else if (vKind > 2.5 && vKind < 3.5) albedo = mix(albedo, vec3(0.05, 0.025, 0.012), step(0.8, hash2(floor(vLoc.xz * 36.0 + 40.0))) * step(0.0, vLoc.y));
emissive = albedo * 0.18 * uNight;`,
    });
    const m = new THREE.InstancedMesh(geo, mat, NI);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < NI; i++) m.setColorAt(i, new THREE.Color(1, 1, 1));
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.count = NT;
    m.userData.type = type;
    return m;
  })();
  ctx.addLayer('dining-food', food);

  // ---------------------------------------------------------------- Brittain's supply table (one lit draw): skirted folding table, trays, sign
  const tableMesh = (() => {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 144;
    const g2 = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const paint = () => {
      const f = (w, s) => `${w} ${s}px "RB Mono", ui-monospace, Menlo, monospace`;
      g2.fillStyle = '#003057'; g2.fillRect(0, 0, 256, 144);
      g2.strokeStyle = '#B3A369'; g2.lineWidth = 5; g2.strokeRect(8, 8, 240, 128);
      g2.textAlign = 'center';
      g2.fillStyle = '#EAAA00'; g2.font = f(700, 20); g2.fillText('FOOD FIGHT', 128, 46);
      g2.fillStyle = '#FFFFFF'; g2.font = f(800, 34); g2.fillText('SUPPLIES', 128, 88);
      g2.fillStyle = 'rgba(255,255,255,.75)'; g2.font = f(500, 13); g2.fillText("neutral · baked, not fried", 128, 117);
      tex.needsUpdate = true;
    };
    paint();
    document.fonts?.ready?.then(paint).catch(() => {});
    const parts = [];
    const add = (g, hex, sign = false) => {
      if (g.index) g = g.toNonIndexed();
      const n = g.attributes.position.count, c = new THREE.Color(hex), cl = new Float32Array(n * 3), s = new Float32Array(n), nz = g.attributes.normal;
      for (let i = 0; i < n; i++) { cl[i * 3] = c.r; cl[i * 3 + 1] = c.g; cl[i * 3 + 2] = c.b; s[i] = sign && nz.getZ(i) < -0.5 ? 1 : 0; }
      g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
      g.setAttribute('aSign', new THREE.BufferAttribute(s, 1));
      parts.push(g);
    };
    const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    add(box(2.2, 0.72, 0.74, 0, 0.36, 0), '#2E7D6B');
    add(box(2.28, 0.045, 0.82, 0, 0.742, 0), '#38917D');
    for (const x of [-0.72, 0, 0.72]) add(box(0.62, 0.025, 0.42, x, 0.777, 0), '#B5BAC0');
    add(box(0.05, 1.55, 0.05, 1.42, 0.775, 0.12), '#2A2B2E');
    add(box(0.84, 0.48, 0.03, 1.42, 1.36, 0.1), '#003057', true);
    const geo = ctx.utils.mergeGeometries(parts, false);
    for (const g of parts) g.dispose();
    geo.translate(table.x, table.y, table.z);
    const mat = ctx.look.litMaterial({
      vertexColors: true,
      vertexPars: 'attribute float aSign; varying float vSign; varying vec2 vUv2;',
      vertexMain: 'vSign = aSign; vUv2 = uv;',
      fragmentPars: 'uniform sampler2D uSign; varying float vSign; varying vec2 vUv2;',
      fragmentMain: 'if (vSign > 0.5) { vec3 t = texture(uSign, vUv2).rgb; albedo = t; emissive = t * (0.08 + 0.5 * uNight); }',
      uniforms: { uSign: { value: tex } },
    });
    const m = new THREE.Mesh(geo, mat);
    ctx.castShadow(m);
    return m;
  })();
  ctx.addLayer('dining-table', tableMesh);

  // food on the table's trays (static instances 0..NT-1)
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _ax = new THREE.Vector3(), _e = new THREE.Euler();
  const typeArr = food.userData.type.array;
  const TRAY = [[0, -0.88, -0.1, 0.4], [0, -0.7, 0.1, -0.3], [0, -0.52, -0.05, 0.2], [1, -0.12, -0.06, 0.3], [1, -0.12, -0.06, 0.6], [3, 0.12, 0.08, 0], [3, 0.14, -0.1, 0],
    [2, 0.56, 0.02, 0.4], [2, 0.74, -0.05, -2.2], [2, 0.9, 0.06, 0.9], [3, -0.05, 0.12, 0]];
  TRAY.forEach(([ty, x, z, r], i) => {
    const stack = TRAY.slice(0, i).filter((o) => o[0] === ty && Math.abs(o[1] - x) < 0.05).length;
    _v.set(table.x + x, table.y + 0.8 + (ty === 0 ? 0.08 : 0.02) + stack * 0.045, table.z + z);
    _q.setFromEuler(_e.set(0, r, 0));
    food.setMatrixAt(i, _m.compose(_v, _q, _s.set(1, 1, 1)));
    typeArr[i] = ty;
  });

  // ---------------------------------------------------------------- sound (synthesised)
  const au = ctx.audio;
  const near = (x, z, k = 1) => k * clamp(1.2 - Math.hypot(x - A.pos.x, z - A.pos.z) / 35, 0, 1);
  const sfx = {
    throw(g = 1) { if (g > 0.01) au.noise({ dur: 0.17, gain: 0.05 * g, filter: 'bandpass', f: 500, f1: 2400, q: 1.4, attack: 0.01 }); },
    splat(g = 1) {
      if (g < 0.01) return;
      au.noise({ dur: 0.22, gain: 0.08 * g, filter: 'lowpass', f: 1600, f1: 240, q: 0.9, attack: 0.003 });
      au.tone({ type: 'sine', f: 200, f1: 70, dur: 0.16, gain: 0.05 * g, attack: 0.004 });
    },
    bonk() { au.tone({ type: 'triangle', f: 660, f1: 300, dur: 0.14, gain: 0.05 }); this.splat(0.8); },
    good() { [523, 659, 784, 1047].forEach((f, i) => au.tone({ type: 'triangle', f, dur: 0.18, gain: 0.045, at: i * 0.08 })); },
    bad() { [392, 311, 233].forEach((f, i) => au.tone({ type: 'triangle', f, dur: 0.22, gain: 0.04, at: i * 0.1 })); },
    tick(k = 0) { au.tone({ type: 'sine', f: 880 + k * 220, dur: 0.06, gain: 0.03 }); },
    empty() { au.tone({ type: 'square', f: 150, dur: 0.07, gain: 0.025 }); },
    restock() { au.noise({ dur: 0.25, gain: 0.03, filter: 'highpass', f: 2500, attack: 0.01 }); [988, 1319].forEach((f, i) => au.tone({ type: 'sine', f, dur: 0.25, gain: 0.04, at: 0.05 + i * 0.09 })); },
    pop() { au.tone({ type: 'triangle', f: 420, f1: 980, dur: 0.12, gain: 0.04 }); },
    // the GT steam whistle, roughly: two reedy tones and a breath of steam
    whistle(d = 1.6) {
      au.tone({ type: 'sawtooth', f: 370, dur: d, gain: 0.022, attack: 0.09 });
      au.tone({ type: 'triangle', f: 466, dur: d, gain: 0.04, attack: 0.07 });
      au.noise({ dur: d, gain: 0.03, filter: 'bandpass', f: 3200, q: 0.7, attack: 0.05 });
    },
  };

  // ---------------------------------------------------------------- projectiles and crumbs (pooled, no per-frame allocation)
  const proj = Array.from({ length: NPROJ }, () => ({ on: false, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, type: 0, team: 0, age: 0, ax: 0, ay: 1, az: 0, ang: 0, spin: 0, by: null }));
  const crumbs = Array.from({ length: NCR }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, r: 1, g: 1, b: 1, s: 1, ax: 0, ay: 1, az: 0, ang: 0 }));
  let crumbNext = 0;
  const _c = new THREE.Color();
  function burst(x, y, z, colors, n, speed = 3, up = 2.5, size = 1) {
    for (let i = 0; i < n; i++) {
      const c = crumbs[crumbNext];
      crumbNext = (crumbNext + 1) % NCR;
      const a = Math.random() * TAU, s = speed * rnd(0.3, 1);
      _c.set(colors[i % colors.length]);
      Object.assign(c, { on: true, x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: up * rnd(0.5, 1.3), life: rnd(0.9, 1.6), r: _c.r, g: _c.g, b: _c.b, s: size * rnd(0.6, 1.3), ang: 0 });
      c.max = c.life;
      _ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      c.ax = _ax.x; c.ay = _ax.y; c.az = _ax.z;
    }
  }
  // Launch velocity to hit (tx, ty, tz) from (x, y, z) at `speed` (low arc; 45 degrees when out of reach).
  const vel = { x: 0, y: 0, z: 0 };
  function aimAt(x, y, z, tx, ty, tz, speed) {
    const dx = tx - x, dz = tz - z, d = Math.max(0.01, Math.hypot(dx, dz)), h = ty - y, v2 = speed * speed;
    const disc = v2 * v2 - GRAV * (GRAV * d * d + 2 * h * v2);
    const th = disc >= 0 ? Math.atan((v2 - Math.sqrt(disc)) / (GRAV * d)) : Math.PI / 4;
    vel.x = (dx / d) * Math.cos(th) * speed; vel.z = (dz / d) * Math.cos(th) * speed; vel.y = Math.sin(th) * speed;
    return vel;
  }
  function launch(x, y, z, v, team, by, type = Math.floor(Math.random() * 4)) {   // by: null you, a student, or another player's id
    let p = proj.find((q) => !q.on);
    if (!p) p = proj.reduce((a, b) => (a.age > b.age ? a : b));
    _ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    Object.assign(p, { on: true, x, y, z, px: x, py: y, pz: z, vx: v.x, vy: v.y, vz: v.z, type, team, age: 0, ax: _ax.x, ay: _ax.y, az: _ax.z, ang: 0, spin: rnd(9, 15), by });
    return p;
  }

  // ---------------------------------------------------------------- the round
  const R = {
    on: false, party: false, side: NAV, half: NAV, quick: false, level: 1, round: ROUND[0], time: 0, ammo: AMMO, feed: 0, quip: '', quipT: 0, cool: 0, splat: 0, hits: 0, hurt: 0, thrown: 0, hold: [0, 0],
    agents: [], final: null, warned: 0, last10: 11, emptyT: 0, at: null, late: false,
  };
  let slowT = 0;   // HUD refresh timer: hits and splats reset it so their quip shows at once
  const record = Object.assign({ rounds: 0, wins: 0, losses: 0, draws: 0, hits: 0, nav: 0, willage: 0, best: 0 }, ctx.save.get('dining', null) || {});
  record.bests = record.bests || [0, record.best, 0];   // most hits per difficulty; rounds used to be Sophomore only
  const teamLook = (team, base) => ({ ...(base || ctx.characters?.randomLook?.() || {}), top: Math.random() < 0.5 ? 'GT tee' : 'hoodie', topColor: TEAMS[team].shirt, hat: TEAMS[team].hat });
  const toast = (s, ms = 2600) => ctx.ui.toast(s, ms);

  const OUTFIT = (side) => ({ topColor: TEAMS[side].shirt, hat: TEAMS[side].hat });
  // Where a side starts: its hall, or in a quick round on the other half of campus a place near the middle.
  const base = (team) => (R.quick && team !== R.half ? (R.party ? AWAY : QUICK.map((q) => q.from))[R.half] : doors[team]);
  function setHalf(half) { R.half = half; for (const Z of zones) Z.off = R.quick && !QUICK[half].zones.includes(Z.key); }

  function agent(team, x, z, delay, tag = 0) {
    return { tag, ex: 0, ez: 0, team, x, z, zone: -1, ox: 0, oz: 0, think: delay, stun: 0, npc: null, throwT: rnd(1.5, 3), leaving: false, lx: 0, lz: 0, rx: 0, rz: 0,
      speed: rnd(5.6, 6.8), jog: rnd(3.6, 4.3), foe: null, stuck: 0, cheer: 0 };
  }
  // party: null alone, else { half, st }: whose half of campus a quick round uses, and for those who join late its state
  function start(side, { quick = false, level = 1 } = {}, party = null) {
    if (R.on) return;
    const late = !!party?.st;
    Object.assign(R, { on: true, party: !!party, late, at: null, side, quick, level, round: ROUND[quick ? 1 : 0], time: 0, ammo: AMMO, feed: 0, quipT: 0, cool: 0.3, splat: 0, hits: 0, hurt: 0, thrown: 0, hold: [0, 0], final: null, warned: 0, last10: 11 });
    for (const Z of zones) Object.assign(Z, { ctl: 0, owner: NONE, n: [0, 0], flash: 0, tick: 0 });
    setHalf(party ? party.half : side);
    for (const p of proj) p.on = false;
    R.agents = [];
    npcs.avoidTops = [TEAMS[NAV].shirt, TEAMS[WV].shirt, '#B3A369'];   // only teams wear navy and gold; old gold reads as gold
    A.wear?.(OUTFIT(side));   // you too, for the round (player.js; not saved)
    if (party) enter(party);
    // both crews start at their halls and fan out over a few seconds
    else for (const team of [NAV, WV]) {
      const n = LEVELS[level].army[team === side ? 0 : 1], [hx, hz] = base(team);
      for (let i = 0; i < n; i++) R.agents.push(agent(team, hx + rnd(-6, 6), hz + rnd(-6, 6), i * 1.4 + rnd(0, 0.8)));
    }
    // up to two students near you sign up on the spot
    let joined = 0;
    for (const a of R.agents) {
      if (a.team !== side || joined >= 2 || late) continue;
      const n = nearestCrowd(A.pos.x, A.pos.z, 24);
      if (!n) break;
      const taken = npcs.take(n.pos.x, n.pos.z, 1);
      if (!taken) break;
      npcs.dress(taken, teamLook(side, taken.look));
      a.npc = taken; a.x = taken.pos.x; a.z = taken.pos.z; a.cheer = 1.6; a.think = 1.6 + joined;
      taken.air = true; taken.vy = 3.2;
      burst(a.x, taken.pos.y + 1.4, a.z, [TEAMS[side].glow, '#FFFFFF', TEAMS[side].shirt], 12, 2.2, 3, 0.8);
      joined++;
    }
    // joined at your own door: the rest of the crew comes out of the hall, in a fan in front of you
    let crew = 0;
    if (!late && Math.hypot(A.pos.x - base(side)[0], A.pos.z - base(side)[1]) < 25) for (const a of R.agents) {
      if (a.team !== side || a.npc) continue;
      let x = 0, z = 0, ok = false;
      for (let j = 0; j < 12 && !ok; j++) {   // in view first, then around you; never inside a wall or behind one
        const ang = A.camYaw + (crew - 1.5) * 0.5 + (j ? (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.6 : 0);
        x = A.pos.x + Math.sin(ang) * 4; z = A.pos.z - Math.cos(ang) * 4;
        ok = !col.shapesAt(x, z).some((p) => p.bottom < A.pos.y + 1.6 && p.top > A.pos.y + 0.4) && col.segmentHit(A.pos.x, A.pos.y + 1, A.pos.z, x, A.pos.y + 1, z) >= 1;
      }
      if (!ok) continue;
      const n = npcs.take(x, z, 0.01);   // a fresh student
      if (!n) break;
      npcs.dress(n, teamLook(side));
      npcs.place(n, x, z, Math.atan2(A.pos.x - x, -(A.pos.z - z)), A.pos.y);
      a.npc = n; a.x = x; a.z = z; a.cheer = 1.8 + crew * 0.25; a.think = 2.2 + crew;
      n.air = true; n.vy = 3.2;
      burst(x, n.pos.y + 1.4, z, [TEAMS[side].glow, '#FFFFFF', TEAMS[side].shirt], 10, 2.2, 3, 0.8);
      crew++;
    }
    const T = TEAMS[side];
    ctx.ui.banner(`${TEAMS[0].up} VS ${TEAMS[1].up}`, late ? `You're ${T.name}. ${mmss(R.round - R.time)} to go.` : `You're ${T.name}. Hold the most zones in ${mmss(R.round)}.`, 4200);
    toast(joined ? `${joined} student${joined > 1 ? 's' : ''} joined ${T.name}! ${pick(LINES.join[side])}` : pick(LINES.join[side]), 4200);
    sfx.whistle();
    if (joined || crew) sfx.pop();
    setMarkers();
    buttons();
    ctx.emit('dining:start', { side: T.key });
  }
  function end(stopped = false) {
    if (!R.on) return;
    R.on = false;
    for (const a of R.agents) if (a.npc) { npcs.release(a.npc); a.npc = null; }
    npcs.avoidTops = null;
    A.wear?.(null);
    if (R.party) { men.clear(); net.send('look', A.look); }
    G.release();
    ctx.ui.panel('dining', null);
    clearMarkers();
    buttons();
    if (A.buffs) A.buffs.delete('dining_splat');
    const [n0, n1] = score();
    if (stopped) { ctx.emit('dining:end', { stopped: true }); return; }
    const h = Math.round(R.hold[0] * 10) - Math.round(R.hold[1] * 10);   // tenths, as sent: every player's card says the same
    const winner = n0 !== n1 ? (n0 > n1 ? NAV : WV) : Math.abs(h) > 10 ? (h > 0 ? NAV : WV) : NONE;
    const you = winner === R.side, T = TEAMS[R.side], better = R.hits > record.bests[R.level];
    record.rounds++; record.hits += R.hits; record[T.key]++;
    if (winner === NONE) record.draws++; else if (you) record.wins++; else record.losses++;
    record.best = Math.max(record.best, R.hits);
    record.bests[R.level] = Math.max(record.bests[R.level], R.hits);
    ctx.save.set('dining', record);
    sfx.whistle(1.1);
    if (you) {
      sfx.good();
      A.buffs?.set('dining_win', G.perk(1.15, 90));
      toast('Victory snack: +15% speed for 90 s.', 5000);
    } else if (winner !== NONE) sfx.bad();
    R.final = { winner, n0, n1 };
    const L = LEVELS[R.level].name, medal = you && !R.late && R.time > R.round - 2 ? R.level + 1 : 0,   // for a whole round: in a party people join late and the host can end it
      goal = Math.max(medal, G.get('dining').medal), o = { quick: R.quick, level: R.level }, side = R.side;
    const mine = side === NAV ? [n0, n1] : [n1, n0], held = side === NAV ? R.hold : [R.hold[1], R.hold[0]];
    G.finish({
      id: 'dining', title: winner === NONE ? 'Draw' : `${TEAMS[winner].name} wins`, value: R.hits || (R.party ? 0 : null), show: `${mine[0]} – ${mine[1]}`, medal, best: false,   // the best is in hits, the big number in zones: no badge beside it
      next: goal > 2 ? null : you && !medal ? 'Play a whole round for a medal' : `Win on ${LEVELS[goal].name} for ${['bronze', 'silver', 'gold'][goal]}`,
      lines: [
        { k: 'Splats', v: `${R.hits} given, ${R.hurt} taken` },
        { k: 'Zone time', v: `${mmss(held[0])}, theirs ${mmss(held[1])}`, hi: n0 === n1 && winner !== NONE },   // breaks a tie
        { k: `Best, ${L}`, v: `${record.bests[R.level]} hits`, hi: better }, { k: 'Record', v: `${record.wins} won, ${record.losses} lost` },
      ],
      retry: R.party && ctx.party.mine?.members.length > 1 ? null : () => {
        if (A.mode !== 'walk') A.setMode('walk');
        G.teleport(doors[side][0], doors[side][1], Math.atan2(QUICK[side].from[0] - doors[side][0], doors[side][1] - QUICK[side].from[1]));
        join(side, o);
      },
    });
    ctx.emit('dining:end', { winner: winner === NONE ? null : TEAMS[winner].key, nav: n0, willage: n1, hits: R.hits });
  }
  function score() {
    let n0 = 0, n1 = 0;
    for (const Z of zones) { if (Z.owner === NAV) n0++; else if (Z.owner === WV) n1++; }
    return [n0, n1];
  }
  const claim = (o) => G.claim(NAME, () => end(!(R.party && ctx.party.mine?.ending)), { allow: ['walk', 'rocket-bike'], maxSpeed: BIKE[o?.quick ? 1 : 0] });
  async function join(side, opts) {
    if (R.on) return false;
    let how;
    if (!opts) {
      const rounds = openRounds();
      if (rounds.length) {
        const v = await ctx.ui.choose(`${TEAMS[0].name} vs ${TEAMS[1].name}`, [...rounds.map((p) => ({ label: `Join ${net.nameOf(p.host)}'s round for ${TEAMS[side].name}`, value: p.id })), { label: 'Play solo', value: 'solo' }]);
        if (v && v !== 'solo') ctx.party.join(v, side);
        if (v !== 'solo') return false;
      } else if (ctx.party && !(how = await ctx.party.ask('dining', side))) return false;
      // one list, not two questions in a row: the mouse is captured again between them
      opts = await ctx.ui.choose(`Join ${TEAMS[side].name}: Quick is 3 halls, Full is all 5`, [true, false].flatMap((quick) => LEVELS.map((l, level) => ({
        label: `${quick ? 'Quick 2:30' : 'Full 5:00'} · ${l.name}`, value: { quick, level } }))));
      if (!opts) return false;
    } else if (net?.online < 2) how = await ctx.party?.ask('dining', side);   // Retry
    // nobody else is online: a round of one, so that whoever comes later can join it
    if (how === 'open' && !ctx.activity) { ctx.party.host('dining', OPTS.findIndex((o) => o.quick === opts.quick && o.level === opts.level), side); return true; }
    if (!(await claim(opts))) return false;
    start(side, opts);
    return true;
  }
  function restock() {
    if (!R.on) return;
    const had = R.ammo;
    R.ammo = AMMO;
    sfx.restock();
    toast(had >= AMMO ? 'Hands full already.' : `Restocked: ${AMMO} tacos, waffles, pizza and cookies.`, 2400);
    burst(A.pos.x, A.pos.y + 1, A.pos.z, CRUMB[Math.floor(Math.random() * 4)], 6, 1.2, 2, 0.7);   // at your hands: table or home door
    if (ctx.markers.has('dining:supply') || ctx.markers.has('dining:home')) setMarkers();
  }

  // ---------------------------------------------------------------- crowd helpers
  function nearestCrowd(x, z, r) {
    let best = null, bd = r * r;
    for (const n of npcs.list) {
      if (n.mode !== 1 && n.mode !== 2) continue;   // walking or loitering
      if (!n.visible) continue;
      const d = (n.pos.x - x) ** 2 + (n.pos.z - z) ** 2;
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  // Bring a student on screen for an agent arriving at the zone you are near: on the approach line closest to its
  // bearing, at its distance, out of view when possible.
  function embody(a) {
    const Z = zones[a.zone], da = Math.hypot(a.x - Z.x, a.z - Z.z), b = Math.atan2(a.x - Z.x, -(a.z - Z.z));
    let x = Z.x, z = Z.z, y = Z.y, bs = Infinity;
    for (const ray of Z.rays) {
      const d = Math.min(ray.d, Math.max(Z.r + 6, da)), rx = Z.x + ray.sx * d, rz = Z.z + ray.sz * d, ry = ray.ys[Math.round(d / 2)];
      const s = Math.abs(Math.atan2(Math.sin(ray.a - b), Math.cos(ray.a - b))) + (npcs.inView(rx, ry + 1, rz, 2) ? 2.5 : 0);
      if (s < bs) { bs = s; x = rx; z = rz; y = ry; }
    }
    const n = npcs.take(x, z, 30, true);
    if (!n) return;
    npcs.dress(n, teamLook(a.team, n.look));
    npcs.place(n, x, z, Math.atan2(Z.x - x, -(Z.z - z)), y);
    a.npc = n; a.x = x; a.z = z; a.stuck = 0;
  }
  function disembody(a) { if (a.npc) { npcs.release(a.npc); a.npc = null; } a.leaving = false; }

  // ---------------------------------------------------------------- the zone the player stands in (walk mode only)
  function zoneHere() {
    if (!R.on || A.mode !== 'walk') return -1;
    for (let i = 0; i < zones.length; i++) {
      const Z = zones[i];
      if (Z.off) continue;
      if ((A.pos.x - Z.x) ** 2 + (A.pos.z - Z.z) ** 2 < Z.r * Z.r && Math.abs(A.pos.y - Z.y) < 4) return i;
    }
    return -1;
  }
  const playerZone = () => (R.splat > 0 ? -1 : zoneHere());
  function nearestZone(x, z, max, notOf = null) {   // notOf: skip the zones this team holds
    let bi = -1, bd = max * max;
    zones.forEach((Z, i) => { if (Z.off || Z.owner === notOf) return; const d = (x - Z.x) ** 2 + (z - Z.z) ** 2; if (d < bd) { bd = d; bi = i; } });
    return bi;
  }

  // ---------------------------------------------------------------- crews: where to go
  // focus: per zone, 1 a Nav player is there or heading there, 2 a Willage one
  function choose(a, focus) {
    const T = a.team;
    let best = a.zone, bs = -Infinity;
    for (let i = 0; i < zones.length; i++) {
      if (zones[i].off) continue;
      const Z = zones[i], ownMine = Z.owner === T, ownTheirs = Z.owner === 1 - T, prog = T === NAV ? Z.ctl : -Z.ctl;
      let s = ownTheirs ? 3.4 : ownMine ? 0.4 : 2.8;
      if (ownMine && Z.n[1 - T] > 0) s += 2.6;                     // defend
      if (!ownMine && prog > 0.2) s += 0.6;                        // finish what we started
      s -= Math.hypot(a.x - Z.x, a.z - Z.z) / 230;
      let crowd = 0;
      for (const b of R.agents) if (b !== a && b.team === T && b.zone === i) crowd++;
      s -= crowd * 1.3 + (crowd > 2 ? 2 : 0);
      if (i === a.zone) s += 0.7;
      if (focus[i] & (1 << T)) s += 1.0;                                // help the player
      if (focus[i] & (2 >> T)) s += Z.owner === T ? 1.2 : 1.6;           // answer the player
      s += Math.random() * 0.5;
      if (s > bs) { bs = s; best = i; }
    }
    if (best === a.zone) return;
    const ang = Math.random() * TAU, rr = Math.sqrt(Math.random()) * zones[best].r * 0.55;
    sendTo(a, best, Math.sin(ang) * rr, -Math.cos(ang) * rr);
  }
  function sendTo(a, zone, ox, oz) {
    const was = a.zone;
    a.zone = zone; a.ox = ox; a.oz = oz;
    if (!a.npc || was < 0) return;                                  // on screen: jog out along the clear line toward the next zone
    const Z = zones[was], Zn = zones[zone], b = Math.atan2(Zn.x - Z.x, -(Zn.z - Z.z));
    let ray = Z.rays[0];
    for (const r of Z.rays) if (Math.abs(Math.atan2(Math.sin(r.a - b), Math.cos(r.a - b))) < Math.abs(Math.atan2(Math.sin(ray.a - b), Math.cos(ray.a - b)))) ray = r;
    const d = Math.min(ray.d, 45);
    a.leaving = true; a.lx = Z.x + ray.sx * d; a.lz = Z.z + ray.sz * d;
  }
  function stunAgent(a, fx, fz) {
    a.stun = STUN + rnd(0, 0.8);
    a.foe = null;
    const Z = zones[a.zone] || zones[nearestZone(a.x, a.z, 1e5)];
    let dx = a.x - Z.x, dz = a.z - Z.z, d = Math.hypot(dx, dz);
    if (d < 0.5) { dx = a.x - fx; dz = a.z - fz; d = Math.hypot(dx, dz) || 1; }
    a.rx = Z.x + (dx / d) * (Z.r + 5); a.rz = Z.z + (dz / d) * (Z.r + 5);     // reel out of the zone
    if (a.npc) npcs.stagger(a.npc, fx, fz); else { a.x = a.rx; a.z = a.rz; }
  }

  // ---------------------------------------------------------------- throwing
  const _f = new THREE.Vector3();
  function throwFood() {
    if (!R.on || A.mode !== 'walk' || ctx.state !== 'play') return false;
    if (R.cool > 0 || R.time < 0) return false;
    if (R.ammo <= 0) {
      sfx.empty();
      if (ctx.time > R.emptyT) { R.emptyT = ctx.time + 5; toast(`Out of food. Stand in a zone to refill, or [Q] Restock at Brittain or ${TEAMS[R.side].hall}.`, 3200); }
      return false;
    }
    R.ammo--; R.cool = 0.34; R.thrown++;
    const e = camera.matrixWorld.elements, fx = -e[8], fy = -e[9], fz = -e[10], hl = Math.hypot(fx, fz) || 1;
    const rx = Math.cos(A.camYaw), rz = Math.sin(A.camYaw);
    const ox = A.pos.x + rx * 0.3 + (fx / hl) * 0.35, oy = A.pos.y + 1.45, oz = A.pos.z + rz * 0.3 + (fz / hl) * 0.35;
    const tgt = lockTarget();
    let v;
    if (tgt) {
      const n = tgt, lag = n.lag || 0;
      let t = Math.hypot(n.pos.x - ox, n.pos.z - oz) / 18;
      for (let k = lag ? 3 : 1; k > 0; k--) {   // a player gets far ahead in that time: again with the flight to there
        const x = n.pos.x + n.vx * (t + lag), z = n.pos.z + n.vz * (t + lag);
        v = aimAt(ox, oy, oz, x, n.pos.y + 1.15, z, 18);
        t = Math.hypot(x - ox, z - oz) / Math.hypot(v.x, v.z);
      }
    } else {
      _f.set(fx, fy + 0.3, fz).normalize().multiplyScalar(19);   // a lob that lands about 15 m out
      v = _f;
    }
    const p = launch(ox, oy, oz, v, R.side, null);
    if (R.party) ctx.party.send('throw', [p.x, p.y, p.z, p.vx, p.vy, p.vz, p.type]);
    sfx.throw();
    return true;
  }
  // The rival nearest the crosshair, the one F would hit (a white ring marks it), or null: a student (npcs.js) or a player (men).
  function lockTarget() {
    const e = camera.matrixWorld.elements, fx = -e[8], fz = -e[10], hl = Math.hypot(fx, fz) || 1;
    const cone = Math.cos(((ctx.isTouch || input.state.touch) ? 24 : 15) * Math.PI / 180);
    let tgt = null, bs = -Infinity;
    const look = (n) => {
      const dx = n.pos.x - camera.position.x, dz = n.pos.z - camera.position.z, d = Math.hypot(dx, dz);
      const dd = Math.hypot(n.pos.x - A.pos.x, n.pos.z - A.pos.z);
      if (dd > 32 || dd < 0.8) return;
      const c = (dx * fx + dz * fz) / (d * hl);
      if (c < cone) return;
      const s = c * 4 - dd / 30;
      if (s > bs) { bs = s; tgt = n; }
    };
    for (const a of R.agents) if (a.team !== R.side && a.npc && a.stun <= 0 && a.npc.visible) look(a.npc);
    for (const m of men.values()) if (m.team !== R.side && m.up) look(m);
    return tgt;
  }
  function agentThrow(a) {
    const n = a.npc, enemy = 1 - a.team;
    let bx = 0, by = 0, bz = 0, bvx = 0, bvz = 0, bd = 22 * 22, found = false;
    if (enemy === R.side && A.mode === 'walk') {
      const d = (A.pos.x - n.pos.x) ** 2 + (A.pos.z - n.pos.z) ** 2;
      if (d < bd) { bd = d * 0.7; bx = A.pos.x; by = A.pos.y; bz = A.pos.z; bvx = A.vel.x; bvz = A.vel.z; found = true; a.foe = A.pos; }
    }
    for (const b of R.agents) {
      if (b.team !== enemy || !b.npc || b.stun > 0) continue;
      const d = (b.npc.pos.x - n.pos.x) ** 2 + (b.npc.pos.z - n.pos.z) ** 2;
      if (d < bd) { bd = d; bx = b.npc.pos.x; by = b.npc.pos.y; bz = b.npc.pos.z; bvx = b.npc.vx; bvz = b.npc.vz; found = true; a.foe = b.npc.pos; }
    }
    for (const m of men.values()) {
      if (m.team !== enemy || !m.up) continue;
      const d = (m.pos.x - n.pos.x) ** 2 + (m.pos.z - n.pos.z) ** 2;
      if (d < bd) { bd = d * 0.7; bx = m.pos.x; by = m.pos.y; bz = m.pos.z; bvx = m.vx; bvz = m.vz; found = true; a.foe = m.pos; }
    }
    if (!found) { a.foe = null; return; }
    const ox = n.pos.x, oy = n.pos.y + 1.45, oz = n.pos.z;
    if (col.segmentHit(ox, oy, oz, bx, by + 1.2, bz) < 1) return;
    const d = Math.hypot(bx - ox, bz - oz), t = d / 16, err = a.foe.isPlayer || a.foe === A.pos ? 0.7 + d * 0.06 : 0.35 + d * 0.045;   // go easy on the player
    launch(ox, oy, oz, aimAt(ox, oy, oz, bx + bvx * t * 0.6 + rnd(-err, err), by + 1.1 + rnd(-0.3, 0.4), bz + bvz * t * 0.6 + rnd(-err, err), 16), a.team, a);
    sfx.throw(near(ox, oz, 0.7));
  }
  function hitPlayer(p) {
    R.splat = SPLAT; R.hurt++;
    if (R.party) ctx.party.send('splat', []);
    if (A.buffs) A.buffs.set('dining_splat', { speedMul: 0.55, until: ctx.time + 1.1 });
    burst(A.pos.x, A.pos.y + 1.55, A.pos.z, CRUMB[p.type], 10, 2.4, 2.6, 1.1);
    sfx.splat(1.2);
    R.quip = `${LINES.hurt[p.type]}${men.has(p.by) ? ` · ${esc(men.get(p.by).name)}` : ''}`; R.quipT = ctx.time + 2.2; slowT = 0;   // in the panel's status line, not over the fight
  }

  // ---------------------------------------------------------------- frame: the round's simulation step
  const focus = zones.map(() => 0);
  function step(dt) {
    R.time += dt;
    R.cool -= dt; R.splat -= dt;
    if (R.time < 0) return;   // the countdown of a party round
    const pz = playerZone(), boss = runs(), over = R.party && R.time >= R.round;
    focus.fill(0);
    for (const m of men.values()) { const i = m.near; if (i >= 0) focus[i] |= 1 << m.team; }
    const here = pz >= 0 ? pz : nearestZone(A.pos.x, A.pos.z, 70);
    if (here >= 0) focus[here] |= 1 << R.side;
    // a zone you stand in feeds you (+1 every FEED s): the halls and Brittain are 200-1400 m from most zones
    if (pz >= 0 && R.ammo < AMMO) { R.feed += dt; if (R.feed >= FEED) { R.feed = 0; R.ammo++; } } else R.feed = 0;
    // crews
    for (const a of R.agents) {
      a.think -= dt;
      if (a.think <= 0 && a.stun <= 0 && a.cheer <= 0 && boss) { a.think = rnd(1.4, 2.6); choose(a, focus); }
      if (a.stun > 0) a.stun -= dt;
      if (a.cheer > 0) a.cheer -= dt;
      if (a.zone < 0) { if (a.npc) npcs.drive(a.npc, dt, a.npc.pos.x, a.npc.pos.z, 0, A.pos.x, A.pos.z); continue; }   // new recruits cheer at you
      const Z = zones[a.zone];
      // on screen near the player at its zone, abstract everywhere else
      const dZp = Math.hypot(A.pos.x - Z.x, A.pos.z - Z.z), dZa = Math.hypot(a.x - Z.x, a.z - Z.z);
      if (!a.npc) {
        if (!a.leaving && dZp < 95 && dZa < 62) embody(a);
      } else {
        const dp = Math.hypot(a.x - A.pos.x, a.z - A.pos.z), lx = a.leaving ? Math.hypot(a.x - a.lx, a.z - a.lz) : Infinity;
        if (dp > 110 || (a.leaving && (lx < 1.5 || (!a.npc.visible && dp > 20))) || (!a.npc.visible && dZp > 95 && dp > 25) || (a.stuck > 1.2 && !a.npc.visible) || a.stuck > 4) disembody(a);
      }
      if (a.npc) {
        const n = a.npc;
        let tx, tz, sp, fx, fz;
        if (a.cheer > 0) { tx = n.pos.x; tz = n.pos.z; sp = 0; fx = A.pos.x; fz = A.pos.z; }
        else if (a.stun > 0) { tx = a.rx; tz = a.rz; sp = 2.4; }
        else if (a.leaving) { tx = a.lx; tz = a.lz; sp = a.jog; }
        else {
          tx = Z.x + a.ox; tz = Z.z + a.oz;
          const d = Math.hypot(tx - n.pos.x, tz - n.pos.z);
          sp = d > 6 ? a.jog : 1.7;
          if (a.foe && dZa < Z.r + 6) { fx = a.foe.x; fz = a.foe.z; }
        }
        if ((a.ex || a.ez) && !a.leaving && a.stun <= 0) {   // toward where the host has it, 3 m/s at most; walls hold (drive)
          const e = Math.hypot(a.ex, a.ez), s = Math.min(1, (3 * dt) / e);
          n.pos.x += a.ex * s; n.pos.z += a.ez * s; a.ex -= a.ex * s; a.ez -= a.ez * s;
        }
        const bx = n.pos.x, bz = n.pos.z, want = Math.hypot(tx - bx, tz - bz);
        npcs.drive(n, dt, tx, tz, sp, fx, fz);
        a.x = n.pos.x; a.z = n.pos.z;
        const moved = Math.hypot(a.x - bx, a.z - bz);
        a.stuck = sp > 1 && want > 2 && moved < sp * dt * 0.25 ? a.stuck + dt : Math.max(0, a.stuck - dt);
        if (a.stun <= 0 && a.cheer <= 0) { a.throwT -= dt; if (a.throwT <= 0) { a.throwT = rnd(2.6, 4.2); agentThrow(a); } }
      } else {
        // abstract: run straight there (nobody sees it), stunned ones wait outside
        if (a.stun > 0) continue;
        a.leaving = false;
        const tx = Z.x + a.ox, tz = Z.z + a.oz, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
        if (d > 0.3) { const s = Math.min(d, (d > Z.r ? a.speed : 1.7) * dt); a.x += (dx / d) * s; a.z += (dz / d) * s; }
      }
    }
    // zones: who is inside, capture, abstract scuffles
    for (let i = 0; i < zones.length; i++) {
      const Z = zones[i], r2 = Z.r * Z.r;
      if (Z.off || over) continue;
      let [n0, n1] = Z.n;
      if (boss) {
        n0 = n1 = 0;
        for (const a of R.agents) if (a.stun <= 0 && (a.x - Z.x) ** 2 + (a.z - Z.z) ** 2 < r2) { if (a.team === NAV) n0++; else n1++; }
        for (const m of men.values()) if (m.zone === i && performance.now() - m.zoneT < 4000) { if (m.team === NAV) n0++; else n1++; }
        if (pz === i) { if (R.side === NAV) n0++; else n1++; }
        Z.n[0] = n0; Z.n[1] = n1;
      }
      if (n0 && n1 && boss) {   // off screen, crews fight it out by chance; on screen they really throw
        for (const a of R.agents) {
          if (a.npc || a.stun > 0 || (a.x - Z.x) ** 2 + (a.z - Z.z) ** 2 > r2 || Math.random() > 0.22 * dt) continue;
          const foes = R.agents.filter((b) => b.team !== a.team && !b.npc && b.stun <= 0 && (b.x - Z.x) ** 2 + (b.z - Z.z) ** 2 < r2);
          if (foes.length) stunAgent(pick(foes), a.x, a.z);
        }
      }
      const diff = n0 - n1, before = Z.ctl;
      if (diff) Z.ctl = clamp(Z.ctl + Math.sign(diff) * CAP * (1 + 0.5 * (Math.min(Math.abs(diff), 4) - 1)) * dt, -1, 1);
      else if (!n0) { const t = Z.owner === NAV ? 1 : Z.owner === WV ? -1 : 0; Z.ctl += clamp(t - Z.ctl, -0.05 * dt, 0.05 * dt); }
      if (!boss) { /* the host says who holds it */ }
      else if (Z.ctl >= 1 && Z.owner !== NAV) flip(Z, NAV);
      else if (Z.ctl <= -1 && Z.owner !== WV) flip(Z, WV);
      else if ((Z.owner === NAV && Z.ctl <= 0) || (Z.owner === WV && Z.ctl >= 0)) flip(Z, NONE);
      if (Z.owner >= 0) R.hold[Z.owner] += dt;
      if (pz === i) {   // ticks as your side's progress passes each quarter
        const me = R.side === NAV ? 1 : -1, q = Math.floor(Math.max(0, Z.ctl * me) * 4), q0 = Math.floor(Math.max(0, before * me) * 4);
        if (q > q0 && q < 4) sfx.tick(q);
      }
      Z.flash = Math.max(0, Z.flash - dt * 1.2);
    }
    // the clock
    const left = R.round - R.time;
    if (left <= 30 && R.warned < 1) { R.warned = 1; toast('30 seconds left!', 2500); sfx.tick(2); }
    if (left <= 10 && Math.ceil(left) < R.last10) { R.last10 = Math.ceil(left); sfx.tick(R.last10 <= 3 ? 3 : 1); }
    if (left <= 0 && (boss || left < -12)) {   // others wait for the host's last state: one result for everybody
      if (boss && R.party) sendState();
      end(false);
    }
  }
  function flip(Z, team) {
    const was = Z.owner;
    Z.owner = team; Z.flash = 1;
    const mine = team === R.side, lost = team === NONE && was === R.side;
    if (team === NONE) { if (lost) { toast(`Lost ${Z.name}!`, 2600); sfx.bad(); } }
    else if (mine) { toast(`${Z.name} captured for ${TEAMS[team].name}!`, 2800); sfx.good(); }
    else { toast(`${TEAMS[team].name} took ${Z.name}.`, 2600); sfx.bad(); }
    setMarkers();
    ctx.emit('dining:capture', { zone: Z.key, owner: team === NONE ? null : TEAMS[team].key });
  }

  // Closest approach in plan view (squared) of a projectile's last step to a body now at (x, z) that moved (mx, mz) in the
  // same step; the food's height there goes to segY. A point test misses at low frame rates: at 10 fps food moves 1.8 m
  // a frame and a jogging student 0.5 m.
  let segY = 0;
  function segD2(p, x, z, mx, mz) {
    const ax = p.px - x + mx, az = p.pz - z + mz, sx = p.x - x - ax, sz = p.z - z - az, L2 = sx * sx + sz * sz;
    const u = L2 > 1e-9 ? clamp(-(ax * sx + az * sz) / L2, 0, 1) : 1;
    const dx = ax + sx * u, dz = az + sz * u;
    segY = p.py + (p.y - p.py) * u;
    return dx * dx + dz * dz;
  }
  // projectiles and crumbs, every frame (also after a round, so the last throws land)
  function physics(dt) {
    for (const p of proj) {
      if (!p.on) continue;
      p.age += dt;
      p.px = p.x; p.py = p.y; p.pz = p.z;
      p.x += p.vx * dt; p.y += (p.vy - 0.5 * GRAV * dt) * dt; p.z += p.vz * dt;   // exact arc at any frame rate (aimAt's)
      p.vy -= GRAV * dt;
      p.ang += p.spin * dt;
      let hit = false;
      if (R.on) {
        if (p.team !== R.side && A.mode === 'walk' && R.splat < -GRACE && segD2(p, A.pos.x, A.pos.z, A.vel.x * dt, A.vel.z * dt) < 0.36 && segY > A.pos.y + 0.2 && segY < A.pos.y + 1.95) {
          hitPlayer(p); hit = true;
          if (men.has(p.by)) ctx.party.send('hit', [p.type], p.by);
        }
        else for (const a of R.agents) {
          if (a.team === p.team || !a.npc || a.stun > 0) continue;
          const n = a.npc;
          if (segD2(p, n.pos.x, n.pos.z, n.vx * dt, n.vz * dt) < 0.3 && segY > n.pos.y + n.hy + 0.2 && segY < n.pos.y + n.hy + 1.95) {
            const own = p.team === R.side && !p.by;
            if (own || (typeof p.by !== 'string' && runs())) stunAgent(a, p.px, p.pz);   // another player's hits: their browser says (bot)
            if (own && R.party) ctx.party.send('bot', [a.tag]);
            burst(p.x, p.y, p.z, CRUMB[p.type], 9, 2.6, 2.4);
            if (own) { R.hits++; sfx.bonk(); R.quip = LINES.hit[p.type]; R.quipT = ctx.time + 1.6; slowT = 0; } else sfx.splat(near(p.x, p.z, 0.8));
            hit = true;
            break;
          }
        }
        if (!hit) for (const m of men.values()) {   // a rival player: only the splat, the hit is theirs to report
          if (m.team === p.team || m.id === p.by || !m.up || segD2(p, m.pos.x, m.pos.z, m.vx * dt, m.vz * dt) > 0.3 || segY < m.pos.y + 0.2 || segY > m.pos.y + 1.95) continue;
          burst(p.x, p.y, p.z, CRUMB[p.type], 9, 2.6, 2.4); sfx.splat(near(p.x, p.z, 0.8));
          hit = true;
          break;
        }
      }
      if (hit) { p.on = false; continue; }
      const g = col.groundAt(p.x, p.z, p.y + 0.2, 0);
      if (p.y <= g + 0.05 || col.segmentHit(p.px, p.py, p.pz, p.x, p.y, p.z) < 1 || p.age > 3.5) {
        if (p.age <= 3.5) { burst(p.px, Math.max(p.py, g + 0.1), p.pz, CRUMB[p.type], 6, 1.8, 1.8); sfx.splat(near(p.x, p.z, 0.6)); }
        p.on = false;
      }
    }
    for (const c of crumbs) {
      if (!c.on) continue;
      c.life -= dt;
      if (c.life <= 0) { c.on = false; continue; }
      c.vy -= 14 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      c.ang += 9 * dt;
      const g = col.groundAt(c.x, c.z, c.y + 0.2, 0);
      if (c.y < g + 0.03) { c.y = g + 0.03; c.vy = Math.abs(c.vy) * 0.25; c.vx *= 0.55; c.vz *= 0.55; }
    }
  }
  // instances: table food stays at 0..NT-1, flying food and crumbs after it
  const _sc = new THREE.Vector3();
  function writeInstances() {
    let k = NT;
    const ic = food.instanceColor;
    for (const p of proj) {
      if (!p.on) continue;
      _q.setFromAxisAngle(_ax.set(p.ax, p.ay, p.az), p.ang);
      food.setMatrixAt(k, _m.compose(_v.set(p.x, p.y, p.z), _q, _sc.set(1.8, 1.8, 1.8)));
      ic.setXYZ(k, 1, 1, 1);
      typeArr[k++] = p.type;
    }
    for (const c of crumbs) {
      if (!c.on) continue;
      const s = c.s * Math.min(1, c.life / 0.35);
      _q.setFromAxisAngle(_ax.set(c.ax, c.ay, c.az), c.ang);
      food.setMatrixAt(k, _m.compose(_v.set(c.x, c.y, c.z), _q, _sc.set(s, s, s)));
      ic.setXYZ(k, c.r, c.g, c.b);
      typeArr[k++] = 4;
    }
    if (k !== food.count || k > NT) {
      food.count = k;
      food.instanceMatrix.needsUpdate = true; ic.needsUpdate = true; food.userData.type.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- playing together
  const net = ctx.multiplayer?.net;
  // The other players in the round: id -> what students (npcs.js) have too (pos, vx, vz), so both can be aimed at.
  // zone, zoneT: where they say they stand, and when; near: the zone they are at or heading for; food: throws saved up;
  // up: food can hit them (on foot, not just splatted: until stunT); lag: how far behind their own screen they are drawn here,
  // and a throw of yours arrives there, s (pings the rival you aim at; 0.25 until then); path: their last 0.3 s.
  const men = new Map();
  const P = { first: null, t: 0, zoneT: 0, zone: -1, tag: 0 };
  const runs = () => !R.party || !ctx.party.mine || ctx.party.isHost;   // this browser decides for the crews, the zones and the clock
  const openRounds = () => (ctx.party?.list || []).filter((p) => p.game === 'dining' && p.live && p.state === 'play' && !p.ending && (p !== ctx.party.mine || !ctx.party.playing));   // the own one too after quitting it

  const OPTS = [true, false].flatMap((quick) => LEVELS.map((l, level) => ({ quick, level, label: `${quick ? 'Quick 2:30' : 'Full 5:00'} · ${l.name}` })));
  G.party({
    id: 'dining', title: `${TEAMS[0].name} vs ${TEAMS[1].name}`, live: true, teams: TEAMS.map((T) => T.name), unit: 'hits',
    options: OPTS.map((o, value) => ({ label: o.label, value })),
    async start({ team, opts, late }) {
      const o = OPTS[opts] || OPTS[0], mine = ctx.party.mine;
      // someone who joins late waits for the state the server sends after its go
      let st = late ? await new Promise((ok) => { P.first = ok; setTimeout(ok, 1500); }) : null;
      P.first = null;
      if (!ctx.party.playing || ctx.party.mine?.id !== mine.id) return;
      st = check(st, o);
      if (st && st[0] >= ROUND[o.quick ? 1 : 0]) { toast('That round just ended.'); return; }
      if (!(await claim(o))) return;
      const host = mine.members.find((m) => m.id === mine.host);
      start(team === WV ? WV : NAV, o, { half: st ? st[1] : host?.team === WV ? WV : NAV, st });
    },
  });
  // start() in a party: your place, the other players, the crews.
  function enter({ st }) {
    R.time = -START;
    P.t = P.zoneT = 0; P.zone = -1; P.tag = 0;
    net.send('look', { ...A.look, ...OUTFIT(R.side) });   // the others see your colours; end() puts them back
    roll(true);
    if (st) applyState(st, true); else crews();
    const [x, z] = base(R.side);
    let to = QUICK[R.side].from;   // from a hall: the way out; else the nearest zone in play
    if (base(R.side) !== doors[R.side]) to = [zones[nearestZone(x, z, 1e5)].x, zones[nearestZone(x, z, 1e5)].z];
    const yaw = Math.atan2(to[0] - x, z - to[1]);
    if (!st || Math.hypot(A.pos.x - x, A.pos.z - z) > 30) { const at = G.spot(x, z, yaw); G.teleport(at.x, at.z, yaw); if (!st) R.at = at; }
    if (!st) G.countdown(START, null, `You're ${TEAMS[R.side].name}. Hold the most zones.`);
  }
  // Who is in: names and sides from the server's list.
  function roll(quiet) {
    const list = ctx.party.others();
    for (const o of list) {
      let m = men.get(o.id);
      if (!m) {
        men.set(o.id, m = { id: o.id, pos: { x: 0, y: 0, z: 0, isPlayer: true }, vx: 0, vz: 0, lag: 0.25, pingT: 0, pongT: 0, pongs: 0, walk: false, up: false, stunT: 0, s: null, path: [], zone: -1, zoneT: 0, near: -1, food: 4, bots: 4 });
        if (!quiet) ctx.ui.banner(o.name, `joined ${TEAMS[o.team].name}`, 2400);
      }
      m.team = o.team; m.name = o.name;
    }
    for (const m of men.values()) if (!list.some((o) => o.id === m.id)) { men.delete(m.id); toast(`${m.name} left ${TEAMS[m.team].name}.`); }
  }
  // Every frame: where they are. Poses come 15 times a second and are drawn 170 ms late (multiplayer.js): aim at what is drawn.
  function track(dt) {
    const now = performance.now();
    for (const m of men.values()) {
      const s = net.posOf(m.id), old = m.s, path = m.path;
      m.food = Math.min(4, m.food + dt * 3.5); m.bots = Math.min(4, m.bots + dt * 3.5);
      m.walk = s?.mode === 'walk'; m.up = m.walk && now > m.stunT;
      if (!s) continue;
      if (s !== old) {
        if (!old || s.teleport || s.time - old.time > 500) path.length = 0;
        path.push(s);
        while (path.length > 2 && s.time - path[1].time >= 300) path.shift();
        // they arrive 33 to 100 ms apart, or in a bunch: several at once for the speed, and they were sent at least 1/15 s apart
        const d = Math.max((s.time - path[0].time) / 1000, (s.seq - path[0].seq) / 15), vx = (s.x - path[0].x) / d, vz = (s.z - path[0].z) / d;
        if (d > 0.01 && Math.hypot(vx, vz) < 15) { m.vx = vx; m.vz = vz; } else m.vx = m.vz = 0;
        m.s = s;
      } else if (now - s.time > 250) m.vx = m.vz = 0;   // standing still sends nothing
      const back = Math.max(0, 0.17 - (now - s.time) / 1000);
      m.pos.x = s.x - m.vx * back; m.pos.y = s.y; m.pos.z = s.z - m.vz * back;
      m.near = m.walk ? nearestZone(s.x, s.z, 70) : -1;
    }
  }
  // Students fill both sides up to the same number, players included (with players on one side only: as when playing alone).
  // Every browser makes the same crews at the start (same tags); after that only the host adds and removes.
  function crews() {
    const n = [0, 0], [own, rival] = LEVELS[R.level].army;
    n[R.side]++;
    for (const m of men.values()) n[m.team]++;
    const most = Math.max(own + 1, n[0], n[1]), all = n[0] && n[1] ? [Math.max(most, rival), Math.max(most, rival)] : n[0] ? [most, most - own - 1 + rival] : [most - own - 1 + rival, most];
    for (let t = NAV; t <= WV; t++) {
      const crew = R.agents.filter((a) => a.team === t), want = Math.min(CREW, all[t] - n[t]), [x, z] = base(t);
      for (let i = crew.length; i < want; i++) R.agents.push(agent(t, x + rnd(-6, 6), z + rnd(-6, 6), R.time < 0 ? i * 1.4 + rnd(0, 0.8) : 0, P.tag++));
      for (let i = crew.length; i > want; i--) {   // one nobody sees, if there is one
        const k = crew.findLastIndex((a) => !a.npc), a = crew.splice(k < 0 ? crew.length - 1 : k, 1)[0];
        disembody(a); R.agents.splice(R.agents.indexOf(a), 1);
      }
    }
  }
  const HEAD = 24, PER = 7, r1 = (v) => Math.round(v * 10) / 10;
  function sendState() {
    const out = [Math.round(R.time * 100) / 100, R.half, r1(R.hold[0]), r1(R.hold[1])];
    for (const Z of zones) out.push(Math.round(Z.ctl * 1000) / 1000, Z.owner, Z.n[0], Z.n[1]);
    for (const a of R.agents) out.push(a.tag * 2 + a.team, a.zone, r1(a.ox), r1(a.oz), r1(a.x), r1(a.z), r1(Math.max(0, a.stun)));
    ctx.party.send('state', out);
  }
  // A state as received, or null when anything in it is out of range.
  function check(n, { quick } = R) {
    const is = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, to = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, len = ROUND[quick ? 1 : 0] + 30;
    if (!Array.isArray(n) || n.length < HEAD || (n.length - HEAD) % PER || n.length > HEAD + PER * CREW * 2) return null;
    if (!to(n[0], -START - 1, len) || !is(n[1], 0, 1) || !to(n[2], 0, len * 5) || !to(n[3], 0, len * 5)) return null;
    for (let i = 4; i < HEAD; i += 4) if (!to(n[i], -1, 1) || !is(n[i + 1], -1, 1) || !is(n[i + 2], 0, 99) || !is(n[i + 3], 0, 99)) return null;
    for (let i = HEAD; i < n.length; i += PER) {
      if (!is(n[i], 0, 1e6) || !is(n[i + 1], -1, zones.length - 1) || !to(n[i + 2], -15, 15) || !to(n[i + 3], -15, 15) || !to(n[i + 4], -2000, 2000) || !to(n[i + 5], -2000, 2000) || !to(n[i + 6], 0, 6)) return null;
    }
    return n;
  }
  function applyState(n, quiet = false) {
    const off = n[0] - R.time;
    R.time = Math.abs(off) > 0.6 ? n[0] : R.time + off * 0.3;
    if (n[1] !== R.half) setHalf(n[1]);
    R.hold = [n[2], n[3]];
    zones.forEach((Z, i) => {
      const k = 4 + i * 4;
      Z.ctl = n[k]; Z.n[0] = n[k + 2]; Z.n[1] = n[k + 3];
      if (Z.owner !== n[k + 1]) { if (quiet) Z.owner = n[k + 1]; else flip(Z, n[k + 1]); }
    });
    const was = R.agents;
    R.agents = [];
    for (let i = HEAD; i < n.length; i += PER) {
      const tag = n[i] >> 1, team = n[i] & 1, x = n[i + 4], z = n[i + 5], stun = n[i + 6];
      let a = was.find((b) => b.tag === tag && b.team === team);
      if (!a) a = agent(team, x, z, 1, tag);
      P.tag = Math.max(P.tag, tag + 1);
      R.agents.push(a);
      if (n[i + 1] !== a.zone) { if (n[i + 1] >= 0) sendTo(a, n[i + 1], n[i + 2], n[i + 3]); }
      else { a.ox = n[i + 2]; a.oz = n[i + 3]; }
      if (stun > 1 && a.stun <= 0) {   // hit somewhere else: show it
        if (a.npc?.visible) burst(a.x, a.npc.pos.y + 1.3, a.z, CRUMB[tag % 4], 8, 2.4, 2.4);
        stunAgent(a, zones[a.zone]?.x ?? x, zones[a.zone]?.z ?? z);
      }
      if (stun > 0 && a.stun > 0) a.stun = stun;   // a hit of yours the host has not heard of yet stays
      if (a.npc && !a.npc.visible && Math.hypot(x - a.x, z - a.z) > 40) disembody(a);
      if (a.npc) { a.ex = x - a.x; a.ez = z - a.z; } else { a.x = x; a.z = z; a.ex = a.ez = 0; }
    }
    for (const b of was) if (!R.agents.includes(b)) disembody(b);
  }
  function together(dt) {
    track(dt);
    G.progress(R.hits);
    const z = playerZone();
    P.zoneT += dt;
    if (P.zoneT > 1 || (z !== P.zone && P.zoneT > 0.15)) { P.zoneT = 0; P.zone = z; ctx.party.send('zone', [z]); }   // to all: anyone may be the host next
    if ((P.t -= dt) > 0) return;
    P.t = 0.2;
    roll(false);
    const L = lockTarget(), now = Math.round(performance.now());
    if (L?.id && now - L.pingT > 1500) ctx.party.send('ping', [L.pingT = now], L.id);
    if (runs()) { crews(); sendState(); }
  }
  // Only numbers, only from players in this round; everything else in them is checked here.
  const hear = (type, fn) => ctx.party?.on(type, (from, n) => { const m = men.get(from); if (R.on && R.party && m && Array.isArray(n)) fn(m, n); });
  ctx.party?.on('state', (from, n) => {
    if (P.first) { P.first(n); return; }
    if (!R.on || !R.party || runs() || !check(n)) return;
    applyState(n);
    if (n[0] >= R.round) end(false);   // the host's last word
  });
  hear('zone', (m, [z]) => { if (Number.isInteger(z) && z >= -1 && z < zones.length) { m.zone = z; m.zoneT = performance.now(); } });
  hear('throw', (m, [x, y, z, vx, vy, vz, type]) => {
    if (m.food < 1 || !m.s || !(Math.hypot(x - m.s.x, y - m.s.y, z - m.s.z) < 9) || !(Math.hypot(vx, vy, vz) < 22) || !Number.isInteger(type) || type < 0 || type > 3) return;
    m.food--;
    _v.set(vx, vy, vz);
    launch(x, y, z, _v, m.team, m.id, type);
    sfx.throw(near(x, z, 0.8));
  });
  hear('hit', (m, [type]) => {
    if (m.team === R.side || R.hits >= R.thrown || !(type in LINES.hit)) return;
    R.hits++; sfx.bonk();
    R.quip = `${LINES.hit[type]} ${esc(m.name)}`; R.quipT = ctx.time + 1.8; slowT = 0;
  });
  hear('splat', (m) => { m.stunT = performance.now() + (SPLAT + GRACE) * 1000; });
  hear('ping', (m, [t]) => { const now = performance.now(); if (now - m.pongT > 1000) { m.pongT = now; ctx.party.send('pong', [t], m.id); } });
  hear('pong', (m, [t]) => {   // 0.2: drawn 170 ms late, and the waits in between
    if (t !== m.pingT) return;
    const lag = clamp(0.2 + (performance.now() - t) / 1000, 0.2, 0.8);
    m.lag += (lag - m.lag) * (lag < m.lag || !m.pongs++ ? 1 : 0.2);   // a slow answer is mostly a busy browser, not the way there
  });
  hear('bot', (m, [tag]) => {
    const a = R.agents.find((b) => b.tag === tag);
    if (!a || a.team === m.team || a.stun > 0 || m.bots < 1) return;
    m.bots--;
    stunAgent(a, m.pos.x, m.pos.z);
  });

  // ---------------------------------------------------------------- what the world shows: rings, beacons, pips
  const lerp3 = (out, a, b, t) => out.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
  const _w = new THREE.Vector3();
  function paintSites() {
    for (let i = 0; i < zones.length; i++) {
      const Z = zones[i];
      const cap = Z.ctl >= 0 ? NAV : WV, f = Math.abs(Z.ctl);
      const arc = f > 0.001 ? glow[cap] : neutralV, base = Z.owner >= 0 ? glow[Z.owner] : neutralV;
      const contested = R.on && Z.n[0] > 0 && Z.n[1] > 0 ? 0.5 + 0.5 * Math.sin(ctx.time * 9) : 0;
      uA[i].set(arc.x, arc.y, arc.z, Z.owner >= 0 && Z.ctl * (Z.owner === NAV ? 1 : -1) >= 0.999 ? 1 : f);
      lerp3(_w, base, neutralV, Z.owner >= 0 ? 0 : 0.2);
      uB[i].set(_w.x * 0.8, _w.y * 0.8, _w.z * 0.8, contested);
      uC[i].set(R.on && !Z.off ? 1 : 0, Z.owner >= 0 ? 0.95 : f > 0.01 ? 0.7 : 0.45, Z.flash, 0);
    }
    // hall pads: join before a round; your own hall restocks during one. Supply table pad during a round.
    for (let t = NAV; t <= WV; t++) {
      const s = 5 + t, show = !R.on || t === R.side;
      uA[s].set(glow[t].x, glow[t].y, glow[t].z, 1); uB[s].set(glow[t].x, glow[t].y, glow[t].z, 0.3 + 0.3 * Math.sin(ctx.time * 2.5));
      uC[s].set(show ? 1 : 0, R.on ? 0.35 : 0.9, 0, 0);
    }
    uA[7].set(0.47, 0.37, 0.15, 1); uB[7].set(0.47, 0.37, 0.15, 0.4 + 0.3 * Math.sin(ctx.time * 3));
    uC[7].set(R.on ? 1 : 0, 0.6, R.ammo <= 3 && R.on ? 0.3 + 0.3 * Math.sin(ctx.time * 5) : 0, 0);
    // the zone's progress again, at your feet, where you are looking
    const fz = zoneHere();
    if (fz >= 0) { uA[8].copy(uA[fz]); uB[8].copy(uB[fz]); uC[8].set(R.splat > 0 ? 0.45 : 1, 0, uC[fz].z, 0); uP[8].set(A.pos.x, A.pos.y, A.pos.z, 0); } else uC[8].x = 0;
    // a white ring under the rival F would hit
    const L = R.on && A.mode === 'walk' && ctx.state === 'play' && R.ammo > 0 ? lockTarget() : null;
    if (L) { const n = L; uA[9].set(1, 1, 1, 1); uB[9].set(1, 1, 1, 0); uC[9].set(1, 0, 0.5, 0); uP[9].set(n.pos.x, n.pos.y, n.pos.z, 0); } else uC[9].x = 0;
    // pips over the team students you can see
    let k = 0;
    if (R.on) for (const a of R.agents) {
      if (!a.npc || !a.npc.visible || k >= NPIP) continue;
      const n = a.npc;
      uH[k++].set(n.pos.x, n.pos.y + n.hy + 2.25, n.pos.z, a.stun > 0 ? 3 : a.team + 1);
    }
    for (const m of men.values()) if (m.walk && k < NPIP) uH[k++].set(m.pos.x, m.pos.y + 2.75, m.pos.z, performance.now() < m.stunT ? 3 : m.team + 1);   // over the name
    for (; k < NPIP; k++) uH[k].w = 0;
  }

  // ---------------------------------------------------------------- HUD panel and map markers
  const css = { nav: TEAMS[0].glow, wv: TEAMS[1].glow };
  function chip(Z, i, pzone) {
    const col0 = Z.owner === NAV ? 'rgba(0,48,87,.95)' : Z.owner === WV ? 'rgba(234,170,0,.88)' : 'rgba(255,255,255,.08)';
    const edge = Z.owner === NAV ? css.nav : Z.owner === WV ? css.wv : 'rgba(255,255,255,.25)';
    const f = Math.round(Math.abs(Z.ctl) * 100), barC = Z.ctl >= 0 ? css.nav : css.wv;
    const fight = Z.n[0] && Z.n[1] ? ';outline:1px solid #fff' : '';
    return `<span style="flex:1;position:relative;padding:3px 0 5px;text-align:center;font-size:12px;font-weight:700;letter-spacing:.02em;background:${col0};box-shadow:inset 0 0 0 1px ${edge}${fight};opacity:${i === pzone ? 1 : 0.86}">${Z.short}<i style="position:absolute;left:0;bottom:0;height:2px;width:${f}%;background:${barC}"></i></span>`;
  }
  function hud() {
    if (!R.on) return;
    const [n0, n1] = score(), left = Math.min(R.round, R.round - R.time), pzone = playerZone();
    const T = TEAMS[R.side];
    let status = '';
    if (ctx.time < R.quipT) status = R.quip;
    else if (R.splat > 0) status = 'Splatted!';
    else if (pzone >= 0) {
      const Z = zones[pzone], me = R.side === NAV ? 1 : -1, p = Math.round(Math.max(0, Z.ctl * me) * 100);
      status = Z.n[0] && Z.n[1] ? `${Z.name} contested!` : Z.owner === R.side && p >= 100 ? `Holding ${Z.name}` : Z.ctl * me < 0 ? `Taking back ${Z.name} · ${Math.round(Math.abs(Z.ctl) * 100)}%` : `Capturing ${Z.name} · ${p}%`;
    } else if (A.mode !== 'walk') status = 'On foot to capture';
    else if (R.ammo === 0) status = 'Out of food: stand in a zone';
    const ni = pzone < 0 ? nearestZone(A.pos.x, A.pos.z, 1e5, R.side) : -1, N = zones[ni];   // the way to the nearest zone you do not hold
    const way = N ? `<div style="margin-top:3px;font-size:12px;font-weight:700">${G.way(N.name, N.x, N.z, css.wv)}</div>` : '';
    const names = (t) => [...men.values()].filter((m) => m.team === t).map((m) => esc(m.name)).join(', '), us = names(R.side), them = names(1 - R.side);
    const tall = innerHeight > innerWidth;   // upright phone: one line for the head, no names, the fight needs the room
    const who = !tall && (us || them) ? `<div style="margin-top:3px;font-size:12px;opacity:.8;max-width:250px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${[us && `With ${us}`, them && `against ${them}`].filter(Boolean).join(' · ')}</div>` : '';
    const sq = (c) => `<i style="display:inline-block;width:8px;height:8px;margin-right:5px;background:${c};vertical-align:0"></i>`;
    const ammo = `<span style="letter-spacing:1px">${'▮'.repeat(R.ammo)}<span style="opacity:.3">${'▮'.repeat(AMMO - R.ammo)}</span></span>`;
    const clock = `<b style="margin-left:auto;font-size:${tall ? 13 : 15}px;${left < 30 ? `color:${css.wv}` : ''}">${mmss(left)}</b>`, up = (t) => (tall && t !== R.side ? '' : TEAMS[t].up);
    ctx.ui.panel('dining', `${tall ? '' : `<div style="display:flex;align-items:baseline;gap:8px"><span class="rb-k"><i class="rb-hexi"></i>Dining Wars · ${T.name}</span>${clock}</div>
`}<div style="display:flex;align-items:baseline;gap:${tall ? 4 : 8}px;margin:2px 0 6px;font-size:${tall ? 13 : 14}px;font-weight:700;white-space:nowrap"><span>${sq(css.nav)}${`${up(NAV)} ${n0}`.trim()}</span><span style="opacity:.45">–</span><span>${`${n1} ${up(WV)}`.trim()}${sq(css.wv).replace('margin-right', 'margin-left')}</span>${tall ? clock : ''}</div>
${!tall && n0 === n1 && n0 > 0 ? `<div style="margin:-3px 0 5px;font-size:12px;opacity:.8">Tied · ${Math.abs(R.hold[0] - R.hold[1]) <= 1 ? 'hold time even' : `${TEAMS[R.hold[0] > R.hold[1] ? NAV : WV].name} held longer`}</div>` : ''}<div style="display:flex;gap:3px">${zones.map((Z, i) => (Z.off ? '' : chip(Z, i, pzone))).join('')}</div>
<div style="display:flex;justify-content:space-between;gap:8px;margin-top:6px;font-size:12px"><span><span class="rb-k">Ammo</span> ${ammo}</span></div>
${who}${way}
${status ? `<div style="margin-top:3px;font-size:12px;font-weight:600">${status}</div>` : ''}`);
  }
  function setMarkers() {
    clearMarkers();
    if (!R.on) return;
    zones.forEach((Z) => !Z.off && ctx.markers.set(`dining:${Z.key}`, { x: Z.x, z: Z.z, y: Z.y, label: Z.name, color: Z.owner === NAV ? css.nav : Z.owner === WV ? css.wv : NEUTRAL, kind: 'zone' }));
    const want = restockMarker();   // only the nearer restock point, so two far pins never stack on the screen edge
    if (want === 'dining:supply') ctx.markers.set(want, { x: table.x, z: table.z, y: table.y, label: 'Brittain · restock', color: '#B3A369', kind: 'pin' });
    else if (want) ctx.markers.set(want, { x: doors[R.side][0], z: doors[R.side][1], label: `${TEAMS[R.side].name} · restock`, color: TEAMS[R.side].glow, kind: 'pin' });
  }
  function restockMarker() {
    if (!R.on || R.ammo > 4 || zoneHere() >= 0) return null;   // a zone feeds you: no pin while you stand in one
    const [hx, hz] = doors[R.side];
    return Math.hypot(A.pos.x - table.x, A.pos.z - table.z) <= Math.hypot(A.pos.x - hx, A.pos.z - hz) ? 'dining:supply' : 'dining:home';
  }
  function clearMarkers() { for (const k of [...ctx.markers.keys()]) if (k.startsWith('dining:')) ctx.markers.delete(k); }
  const JOIN_IDS = TEAMS.map((T) => `dining:join-${T.key}`);
  function joinMarkers() {   // before a round, a waypoint to each hall when you are in its neighbourhood
    for (let t = NAV; t <= WV; t++) {
      const id = JOIN_IDS[t], x = doors[t][0], z = doors[t][1], on = !R.on && !ctx.activity && Math.hypot(A.pos.x - x, A.pos.z - z) < 300;
      if (on && !ctx.markers.has(id)) ctx.markers.set(id, { x, z, label: `Join ${TEAMS[t].name}`, color: TEAMS[t].glow, kind: 'pin' });
      else if (!on && ctx.markers.has(id)) ctx.markers.delete(id);
    }
  }
  function buttons() {
    ctx.emit('ui:buttons', { owner: 'dining', buttons: R.on && A.mode === 'walk' ? [{ action: 'fire', label: 'THROW' }] : [] });
  }
  ctx.on('modeChange', () => { if (R.on) buttons(); });

  // ---------------------------------------------------------------- interactions
  const walking = () => A.mode === 'walk';
  const joinLabel = (t) => { const [p, more] = openRounds(); return p ? `Join ${more ? 'a' : `${net.nameOf(p.host)}'s`} round for ${TEAMS[t].name}` : `Join ${TEAMS[t].name}`; };
  ctx.interact.add({ id: 'dining:join-nav', pos: doorV[NAV], r: 3.2, get label() { return joinLabel(NAV); }, when: () => !ctx.activity && walking(), use: () => join(NAV) });
  ctx.interact.add({ id: 'dining:join-willage', pos: doorV[WV], r: 3.2, get label() { return joinLabel(WV); }, when: () => !ctx.activity && walking(), use: () => join(WV) });
  ctx.interact.add({ id: 'dining:home-nav', pos: doorV[NAV], r: 3.2, label: 'Restock', when: () => R.on && R.side === NAV && R.ammo < AMMO && walking(), use: restock });
  ctx.interact.add({ id: 'dining:home-willage', pos: doorV[WV], r: 3.2, label: 'Restock', when: () => R.on && R.side === WV && R.ammo < AMMO && walking(), use: restock });
  ctx.interact.add({ id: 'dining:supply', pos: tableV, r: 3.0, label: 'Restock', when: () => R.on && R.ammo < AMMO && walking(), use: restock });
  ctx.interact.add({ id: 'dining:menu', pos: tableV, r: 3.0, label: 'Read the sign', when: () => !R.on && walking(), use: () => toast(pick(LINES.brittain), 3600) });

  // The bike during a round, by prompt: the hotbar refuses while an activity runs unless it reads activity.allow (touch has
  // its BIKE button). 30 m off, so every real prompt wins.
  const OFF = new THREE.Vector3(), offPos = () => OFF.set(A.pos.x + 30, A.pos.y, A.pos.z), keys = () => !(ctx.isTouch || input.state.touch);
  ctx.interact.add({ id: 'dining:bike', get pos() { return offPos(); }, r: 31, label: 'Rocket bike to the next zone', when: () => R.on && walking() && keys() && nearestZone(A.pos.x, A.pos.z, 45) < 0, use: () => A.setMode('rocket-bike') });
  ctx.interact.add({ id: 'dining:off', get pos() { return offPos(); }, r: 31, label: 'Get off the bike', when: () => R.on && A.mode === 'rocket-bike' && keys(), use: () => A.setMode('walk') });
  G.register({
    id: 'dining', title: NAME, pin: `${NAME} · Nav`, x: doors[NAV][0], z: doors[NAV][1], pins: [{ x: doors[WV][0], z: doors[WV][1], pin: `${NAME} · Willage` }], unit: 'hits',
    hint: 'Join at the North Avenue or West Village door',
  });

  // ---------------------------------------------------------------- per frame
  let wasWalking = false;   // last frame: GET OFF is the same button
  function update(dt) {
    const play = ctx.state === 'play';
    if (G.live && R.on) {   // a party's round goes on under your pause menu
      if (G.counting > 0 && R.at) { A.pos.x = R.at.x; A.pos.z = R.at.z; A.vel.set(0, 0, 0); }
      if (play && wasWalking && walking() && input.pressed('slot1')) A.setMode('rocket-bike');
      wasWalking = walking();
      if (play && input.pressed('fire')) throwFood();
      if (R.party) together(dt);
      step(dt);
    }
    if (G.live) physics(dt);
    npcs.update(dt);
    writeInstances();
    paintSites();
    slowT -= dt;
    if (slowT <= 0) {
      slowT = 0.2;
      hud();
      if (play) joinMarkers();
      if (R.on) {
        const want = restockMarker();
        if (want ? !ctx.markers.has(want) : ctx.markers.has('dining:supply') || ctx.markers.has('dining:home')) setMarkers();
      }
    }
  }

  // ---------------------------------------------------------------- API (also for scripted tests)
  ctx.dining = {
    get active() { return R.on; }, get side() { return R.on ? TEAMS[R.side].key : null; }, get timeLeft() { return R.on ? R.round - R.time : 0; },
    get ammo() { return R.ammo; }, zones, teams: TEAMS, table, doors,
    score: () => { const [nav, willage] = score(); return { nav, willage }; },
    join: (s, o) => join(s === 'willage' || s === WV ? WV : NAV, o),
    start: (s, o) => { claim(o); start(s === 'willage' || s === WV ? WV : NAV, o); },
    stop: () => end(true), restock, throwFood,
    // fast-forward the round's simulation (tests); the crowd and the frame are left alone
    sim(seconds, dt = 1 / 30) { for (let t = 0; t < seconds && R.on; t += dt) { step(dt); physics(dt); } return this.stats(); },
    stats: () => ({ on: R.on, side: TEAMS[R.side].key, time: +R.time.toFixed(2), ammo: R.ammo, hits: R.hits, hurt: R.hurt, thrown: R.thrown,
      hold: R.hold.map((h) => +h.toFixed(1)), zones: zones.map((Z) => ({ k: Z.key, ctl: +Z.ctl.toFixed(3), owner: Z.owner, n: Z.n.slice() })),
      agents: R.agents.map((a) => ({ t: a.team, zone: a.zone, x: +a.x.toFixed(1), z: +a.z.toFixed(1), stun: +Math.max(0, a.stun).toFixed(2), npc: !!a.npc })),
      flying: proj.filter((p) => p.on).length, crumbs: crumbs.filter((c) => c.on).length, record: { ...record }, final: R.final, party: R.party, boss: R.on && runs(), half: R.half,
      men: [...men.values()].map((m) => ({ name: m.name, t: m.team, zone: m.zone, x: +m.pos.x.toFixed(1), z: +m.pos.z.toFixed(1), v: +Math.hypot(m.vx, m.vz).toFixed(1), lag: +m.lag.toFixed(2) })) }),
  };
  return { update };
}
