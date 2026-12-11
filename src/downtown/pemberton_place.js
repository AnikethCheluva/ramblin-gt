// World of Coca-Cola and Pemberton Place as they stand in December 2026. Plan from the county's 2024 aerial (about 0.3 m),
// heights from USGS lidar (about 0.5 m), colours and facades from photographs of 2016 to 2026; E marks an estimate by eye.
// The museum (The Jerde Partnership, opened 24 May 2007) is a rectangular tower of frosted glass with a bottle in it, not a
// drum; the curved wall is silver, not red. No trademark: a generic bottle, plain red discs, plain type, wide plain sweeps.
// The paths of OpenStreetMap inside the block are left out of the ground (WAYS): the paving here replaces them.
import { K, writer, lerp, at, rect, circle, turned, curve, offset, orient } from './pemberton_kit.js';

const WAYS = '193177959 193177961 193177963 193177964 193177965 193177967 193177969 193177970 193177971 193177975 193177979 193177982 193178105 193178735 345699617 345699618 345699619 345699620 345699622 345699623 345699624 345699625 345699626 345699627 345699628 345699629 345699630 345699631 345699632 345699633 345699634 345699635 345699636 345699638 345699642 345699643 345699644 345699645 345699646 907149336 907149337 907149338 1047515145 1361006698 1361006701 1361234915 1361234916';
export const meta = {
  key: 'dt_pemberton_place', name: 'World of Coca-Cola', anchor: [376, 1299], keepNames: true,
  osmIds: [...'270358205 810387778 1361006702 1361006711 1361006712 193133919 193134238 1303916364 1450797264 40817462'.split(' '), ...WAYS.split(' ')].map((i) => 'w' + i),
  facts: ['Opened on 24 May 2007; about a block of museum at Pemberton Place', 'The glass tower is 27.6 m high with a 10 m bottle hanging inside', 'Pemberton Place is named for John Pemberton, who mixed the first Coca-Cola in 1886'],
};

const C = {
  cream: '#e6d3ae', stone: '#e3d4b6', rib: '#b9c8cd', roof: '#efede6', edge: '#dfd9cd', soffit: '#8a7c6c', scrim: '#d6d4d0', brick: '#86503f', red: '#c4121c', glass: '#5d7a80', frost: '#dfe8e4', dark: '#1c1e21',
  wall: '#e8cf9f', conc: '#c7c0b5', path: '#cbc6bd', sand: '#b9a58a', herring: '#b98476', mulch: '#5c4038', hedge: '#3f5a2c', box: '#8d9440', lorop: '#6a3443', green: '#57743a', steel: '#a9adb2', precast: '#c4beb3', iron: '#1c2a26',
};

export async function build(ctx) {
  const W = writer(ctx, 'dt_pemberton_place'), trees = [], HARD = [], sheet = W.sheet;
  W.sheet = (R, ...a) => { HARD.push(R); sheet(R, ...a); };   // no tufts of grass on what is paved or planted
  await museum(W); await W.breathe();
  starPlaza(W); await W.breathe();
  await paving(W); await W.breathe();
  await garden(W, trees); await W.breathe();
  eastGarden(W, trees); await W.breathe();
  houses(W); await W.breathe();
  deck(W); await W.breathe();
  things(W, ctx);
  (ctx.anchors.regionTrees ||= []).push(...trees);
  // Nothing random grows in the block; the lawns keep their grass.
  const R = (r, grass) => { const a = Float32Array.from(r.flat()); if (grass) a.grassOk = true; ctx.treeless.push(a); };
  R([[285, 1130], [329, 1130], [329, 1160], [352, 1152], [352, 1195], [412, 1195], [430, 1210], [481, 1210], [480, 1352], [316, 1356], [311, 1352], [309.6, 1334], [317, 1320], [308, 1297], [297, 1292], [297, 1228], [285, 1227]], true);
  for (const r of HARD) R(r);
  return W.finish();
}

// ================================================================ World of Coca-Cola
async function museum(W) {
  const { foot } = W;
  // ---- the tower: 7 x 5.5 m, y 17.4 to 45.0
  const T = rect(373, 1296.5, 380, 1302);
  W.wall([T[0], T[1]], foot, 45, C.frost, K.FROST, { p: 2.333 }); W.wall([T[1], T[2]], foot, 45, C.frost, K.FROST, { p: 2.75 }); W.wall([T[2], T[3]], foot, 45, C.frost, K.FROST, { p: 2.333 }); W.wall([T[3], T[0]], foot, 45, C.frost, K.FROST, { p: 2.75 });
  W.cap(T, 44.9, '#cfd9d6', K.ROOF); W.solid(T, 45, 12);

  // ---- the sweeping canopy over the west front: an edge 1.1 m thick that falls to the south
  const OUT = curve([[375.6, 1276.2, 28.3], [371.2, 1281.4, 27.6], [369.4, 1291, 27], [368.7, 1300, 26.1], [369.6, 1310, 24.9], [372.4, 1319, 23.9], [377.4, 1328, 23.2]], 2.2), IN = [[383.5, 1326, 23.6], [380.6, 1319, 24.4], [379.2, 1312, 25.2], [379.2, 1303, 26.4], [381.4, 1295, 27.2], [386.5, 1287.4, 28.2]];
  const ring = [...OUT.slice().reverse(), ...IN.slice().reverse()], y = ring.map((p) => p[2]), yd = y.map((v) => v - 1.1);
  W.cap(ring, y, C.roof, K.ROOF); W.cap(ring, yd, C.soffit, K.SOFFIT, { up: false });
  const o = OUT.slice().reverse(); W.wall(o, o.map((p) => p[2] - 1.1), o.map((p) => p[2]), C.edge, K.PLAIN, { round: true });
  W.wall([OUT[0], IN[IN.length - 1]].reverse().map((p) => p.slice(0, 2)), [27.1, 27.2], [28.2, 28.3], C.edge); W.wall([[383.5, 1326], [377.4, 1328]], [22.5, 22.1], [23.6, 23.2], C.edge);
  for (let i = 0; i + 1 < OUT.length; i++) { const a = OUT[i], b = OUT[i + 1], j = (t) => IN[Math.min(5, Math.round((1 - t) * 5))]; W.solid([a, b, j((i + 1) / OUT.length), j(i / OUT.length)].map((p) => p.slice(0, 2)), a[2], a[2] - 1.1); }

  // ---- under it: glass beside the tower, silver wall to the ground further south; white curved wall and entrance north
  const G = curve([[378.4, 1302], [378.6, 1308], [379.8, 1313.6], [381.8, 1319.4]], 1.5), low = [[381.8, 1319.4], [386.2, 1328.6], [390.6, 1336], [395.4, 1342.4]], rev = (L) => L.slice().reverse();
  const back = (R) => rev(R);   // the west side is outside: walk north
  W.wall(back(G), foot, (x, z) => at([[1302, 25.4], [1320, 23.4]], z), '#49575c', K.GLASS, { p: 1.5, v0: 17.6 });
  const S1 = curve([[375.4, 1302], [376.1, 1308], [377.6, 1314], [379.9, 1319.8]], 1.6), S2 = curve([[379.9, 1319.8], [384.2, 1329], [388.8, 1337.2], [394.6, 1345.6]], 1.6);
  W.wall(back(S1), (x, z) => at([[1302, 25.8], [1320, 23.6]], z), 32, C.scrim, K.SCRIM, { u0: 30, round: true }); W.wall(S1, 25, 32, '#8f8a82', K.PLAIN);
  W.wall(back(S2), (x, z) => (z < 1328 ? 23 : foot(x, z)), (x, z) => lerp(30, 27.2, (z - 1319.8) / 25.8), C.scrim, K.SCRIM, { round: true }); W.wall(S2, 25, (x, z) => lerp(30, 27.2, (z - 1319.8) / 25.8), '#8f8a82', K.PLAIN);
  W.wall(back(low), foot, 24, C.scrim, K.SCRIM, { u0: 4 });
  W.box([[376.6, 1303], [382, 1303], [382.4, 1317], [380.4, 1318.5]], 24.5, 30.5, '#c9c6bf', 0, { lidK: K.ROOF, lid: C.roof });
  W.wall([[373.4, 1296.5], [376.2, 1290.8]], 25, 32, C.scrim, K.SCRIM, { u0: 3 }); W.wall([[376.2, 1290.8], [373.4, 1296.5]], 25, 32, '#8f8a82'); W.quad([376.2, 32, 1290.8], [373.4, 32, 1296.5], [380, 32, 1296.5], [381, 32, 1291.5], C.scrim);
  W.wall([[381, 1291.5], [376.2, 1290.8]], 25, 32, C.scrim, K.SCRIM); W.wall([[380, 1296.5], [381, 1291.5]], 26, 32, '#8f8a82');
  W.wall([[373.6, 1296.5], [374.6, 1294]], foot, 26, C.scrim, K.SCRIM);
  const D = curve([[374.6, 1294], [376.2, 1290.2], [379.6, 1288], [383, 1287.6]], 1); W.wall(D, foot, 26.8, '#d8d4cb', K.PLAIN, { round: true }); W.sign('World of Coca-Cola', [377.5, 20.2, 1288.5], [-.84, .53], .34, 2, '#d8d4cb');
  W.wall([[383, 1287.6], [387, 1287.4]], foot, 27.4, '#49575c', K.GLASS, { p: 1.1, v0: 17.6 });
  // queue rails before the glass
  for (const L of [curve([[371, 1287], [370.6, 1295], [370.9, 1303], [372.4, 1311], [375, 1318]], 3)]) for (let i = 0; i < L.length; i++) { const p = L[i], g = W.H(p[0], p[1]); W.post(p[0], p[1], .05, g, g + 1.05, C.steel); const q = L[i + 1]; if (q && i % 4 !== 3) for (const h of [.35, .7, 1.03]) W.bar([p, q], .035, W.H(...p) + h, W.H(...p) + h + .035, C.steel); }

  // ---- the two cream blades
  const B1 = [[376, 1277], [392, 1292], [408, 1307], [425, 1323.5], [442, 1340]], t1 = [28.6, 30.3, 32, 32, 32];
  W.bar(B1, .7, (x, z) => (x < 380 ? 17 : foot(x, z)), t1, C.stone, K.STONE, { p: .62 });
  const B2a = [[410, 1253], [415.5, 1264.5], [421, 1276]], B2 = [[421, 1276], [431, 1295], [441, 1314], [450.5, 1332]];
  W.bar(B2a, .7, foot, 28, C.stone, K.STONE, { p: .62 }); W.bar(B2, .7, foot, 36.2, C.stone, K.STONE, { p: .62 });
  W.solidBar(B1, .7, (x, z, i) => t1[i], 12); W.solidBar(B2a, .7, 28, 12); W.solidBar(B2, .7, 36.2, 12);

  // ---- half-oval drum: glass between stone piers, a thin flat roof that stands out over it
  const DR = [[422.5, 1282], [414, 1287.5], [410, 1296], [408.5, 1306], [410.5, 1314], [415, 1321.5], [423, 1327], [430, 1328.5], [440, 1328], [446, 1326]], arc = curve(DR, 2), LID = [...offset(arc, -.9), [449.6, 1330.5], [421.6, 1277]];
  W.cap(orient(LID), 34.3, C.roof, K.ROOF); W.cap(orient(LID), 33.7, '#b9b2a6', K.SOFFIT, { up: false }); { const R = orient(LID); W.wall([...R, R[0]], 33.7, 34.3, C.edge); }
  W.wall(rev(arc), (x, z) => (z > 1324 ? foot(x, z) : 25.2), 33.7, C.glass, K.GLASS, { p: 1.5, v0: 25.3 }); W.wall(rev(arc), foot, (x, z) => (z > 1324 ? foot(x, z) : 25.2), C.stone, K.STONE, { p: .62 });
  W.wall([[448.6, 1329.6], [442.4, 1335.4]].reverse(), foot, 31.95, C.glass, K.GLASS, { p: 1.5, v0: 18.6 });   // the glass front to the star plaza, between the blades
  W.cap([[431, 1328.5], [446, 1326], [449, 1329.3], [442, 1336.2], [438.5, 1337]], 31.9, C.roof, K.ROOF);
  W.wall([[441.8, 1336.1], [445, 1333.1]].map((p) => [p[0] + .35, p[1] + .35]), 18.6, 21.3, '#2c3236', K.GLASS, { p: 1.07, v0: 18.6 });   // its doors
  W.solid([...DR, [449.6, 1330.5], [442.6, 1336.4], [421.6, 1277]], 34.3, 12);

  await W.breathe();
  // ---- ribbed wings either side of that glass
  const SE = [[412.5, 1322], [406.5, 1330], [426.5, 1349], [438.5, 1337], [431, 1329.5]], R1 = orient(SE); W.wall([...R1, R1[0]], foot, 29.7, C.rib, K.RIB); W.cap(SE, 28.5, C.roof, K.ROOF); W.bar([...R1, R1[0]], .3, 28.4, 29.75, '#cdd2cf', 0, { open: true }); W.solid(SE, 29.7, 12);
  { const c = [429.1, 1346.4], d = [.707, -.707], n = [.707, .707], e = (s, h, f = .12) => [c[0] + d[0] * s + n[0] * f, h, c[1] + d[1] * s + n[1] * f]; for (let i = 0; i < 20; i++) { const a = i * .31416, b = a + .31416; W.tri(e(-1.9, 26.6), e(-1.9 + 1.1 * Math.cos(a), 26.6 + 1.1 * Math.sin(a)), e(-1.9 + 1.1 * Math.cos(b), 26.6 + 1.1 * Math.sin(b)), C.red, K.GLOW); } W.sign('World of Coca-Cola', e(4.6, 26.2), d, .85, 2, '#b4c3c8'); }
  const SW = [[380, 1317], [383, 1326], [388.4, 1336], [394.4, 1345.8], [407, 1331], [412.5, 1321.5], [408.5, 1308]]; W.cap(SW, 25.8, C.roof, K.ROOF); W.wall([[407, 1330.6], [394.4, 1345.8]].reverse().map((p) => p), foot, 27, C.rib, K.RIB); W.wall([[394.4, 1345.8], [407, 1330.6]].map((p) => [p[0] - .2, p[1] - .2]), 25.6, 27, C.rib, K.RIB); W.solid(SW, 27, 12);
  W.bar([[407, 1330.6], [394.4, 1345.8]], .3, foot, 27, C.rib, K.RIB);
  const SP = [[449.6, 1312], [468, 1312], [468, 1331.2], [450.6, 1331.2]]; W.box(SP, foot, 31.4, C.rib, K.RIB, { lid: C.roof, lidK: K.ROOF }); W.solid(SP, 31.4, 12);

  // ---- north-east block of red brick with tall red windows on Centennial Olympic Park Drive, its glass corner
  const NE = [[423, 1277.5], [431, 1274.2], [439.5, 1272], [439.5, 1264.5], [467.5, 1264.5], [467.5, 1275.8], [478, 1275.8], [478, 1301], [434.5, 1301]], Rn = orient(NE); W.wall([...Rn, Rn[0]], foot, 25.6, C.brick, K.BRICK, { p: 22.6 }); W.cap(NE, 25.2, C.roof, K.ROOF); W.bar([...Rn.slice(0)], .35, 25, 25.9, '#b9a88c', 0, { open: true }); W.solid(NE, 25.8, 8);
  for (const z of [1279.5, 1285.2, 1290.9, 1296.6]) { const g = W.H(479, z); W.wall([[478.08, z + 1.5], [478.08, z - 1.5]].reverse(), g + 1, 20.4, '#7d1218', K.GLASS, { p: 1.5, v0: g + 1 }); W.box(rect(478, z - 1.9, 478.35, z + 1.9), 20.4, 20.8, '#cfc3a8'); W.box(rect(478, z - 1.9, 478.35, z + 1.9), g + .7, g + 1, '#cfc3a8'); }
  for (let x = 443; x < 466; x += 5.6) W.wall([[x, 1264.42], [x + 3, 1264.42]], 18.5, 21.5, '#39474c', K.GLASS, { p: 1.5, v0: 18.5 });
  const cy = [473, 1270]; W.lathe(...cy, [[6, 9], [6, 24.2]], 24, '#8fa7ac', K.GLASS, { p: 1.57 }); W.lathe(...cy, [[6.4, 24.2], [6.4, 25.1], [0, 25.15]], 24, C.edge); W.lathe(...cy, [[6.2, 9], [6.2, 12.4], [6, 12.4]], 24, C.precast, K.STONE, { p: 1.2 }); W.solid(circle(...cy, 6.2, 16), 25.1, 8);
  for (let i = 0; i < 20; i++) { const a = i * .31416, b = a + .31416, e = (r, t) => [cy[0] + 6.15 * Math.cos(-.25) - Math.sin(-.25) * r * Math.cos(t) * -1, 18.6 + r * Math.sin(t), cy[1] + 6.15 * Math.sin(-.25) - Math.cos(-.25) * r * Math.cos(t)]; W.tri(e(0, 0), e(1.75, a), e(1.75, b), C.red, K.GLOW); }
  const CB = rect(448.5, 1301, 469, 1312); W.box(CB, 25, 32.2, '#d8d5cc', K.STONE, { p: 2.4, lid: C.roof, lidK: K.ROOF }); W.solid(CB, 32.2, 12);
  // ---- loading strip on the avenue
  const ES = rect(468, 1301, 478, 1331), Re = orient(ES); W.wall([...Re, Re[0]], foot, 20.2, C.brick, K.BRICK, { p: 19.2 }); W.cap(ES, 20, C.roof, K.ROOF); W.solid(ES, 20.2, 8);
  for (const [z0, z1, c, h] of [[1302, 1307.6, '#9a9da0', 4.4], [1310, 1318, '#c8c3b6', 3.6], [1320, 1328.5, '#c8c3b6', 3.6]]) { const g = W.H(479, (z0 + z1) / 2); W.wall([[478.07, z0], [478.07, z1]], g - .4, g + h, c, K.SHUTTER); W.box(rect(478, z0 - .2, 478.3, z1 + .2), g + h, g + h + .3, '#b9a88c'); }
  const rt = [[434.5, 1300], [448.5, 1300], [448.5, 1312], [449.6, 1329], [441, 1314]]; W.cap(rt, 25.6, C.roof, K.ROOF); W.solid(rt, 25.6, 12);
  for (const x of [455.6, 459]) { W.box(rect(x - 1.6, 1314, x + 1.6, 1325), 31.4, 33, '#8f9294', K.SHUTTER); for (const z of [1317, 1322]) W.lathe(x, z, [[1.35, 33], [1.35, 33.5], [0, 33.45]], 12, '#35393c'); }
  const SQ = [[388, 1302.5], [396, 1294], [403.5, 1301.5], [394.5, 1309.5]]; W.box(SQ, 25, 32.1, C.stone, K.STONE, { p: 1.2, lid: C.roof, lidK: K.ROOF }); W.solid(SQ, 32.1, 12);
  const MID = [[381.4, 1294.5], [386.6, 1287.6], [397, 1297], [408.3, 1306.6], [412.5, 1322], [382.8, 1319], [380.4, 1311], [380, 1302]]; W.cap(MID, 25.9, C.roof, K.ROOF); W.solid(MID, 25.9, 12); W.solid([[373.4, 1296.5], [374.6, 1294], [376.2, 1290.2], [379.6, 1288], [383, 1287.6], [387, 1287.4], [382, 1302], [380, 1302], [380, 1296.5]], 26, 12); W.solid([[378.4, 1302], [383, 1302], [385, 1319.4], [381.8, 1319.4], [379.8, 1313.6], [378.6, 1308]], 26, 12);

  // ---- ticket wing: cream stone and dark bays under a thin curved roof on white posts
  const CO = curve([[396.4, 1253.2], [391.2, 1247.4], [384.6, 1250.6], [379, 1255], [374.6, 1260], [371.8, 1265], [370.2, 1270.4], [375.2, 1275]], 1.6).slice(0), CI = [[375.4, 1274.6], [380, 1268.6], [384, 1264], [388.6, 1259.6], [396.4, 1253.8]], CR = [...CO, ...CI];
  W.cap(CR, 22.1, C.roof, K.ROOF); W.cap(CR, 21.55, '#6f675c', K.SOFFIT, { up: false }); { const R = orient(CR); W.wall([...R, R[0]], 21.55, 22.1, C.edge); } W.solid(CR, 22.1, 21.5);
  const TB = [[396.4, 1254.6], [405.5, 1266.5], [387, 1287], [376.2, 1276.4], [381, 1268.8], [386.6, 1262.6]]; W.cap(TB, 23.2, C.roof, K.ROOF); { const R = orient(TB); W.wall([...R, R[0]], foot, 23.2, C.stone, K.STONE, { p: .62 }); } W.solid(TB, 23.2, 12);
  {
    const a = [396.4, 1254.6], b = [386.6, 1262.6], c = [381, 1268.8], d = [376.2, 1276.4], put = (p, q, s0, s1, y0, y1, col, k, n = .08, pp = 1.2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = (s) => [lerp(p[0], q[0], s / l), lerp(p[1], q[1], s / l)]; W.wall([e(s1), e(s0)], y0, y1, col, k, { out: n, p: pp, v0: y0 }); return e((s0 + s1) / 2); }, g = 17.5, nrm = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(p[0] - q[0]) / l, (p[1] - q[1]) / l]; };
    put(a, b, .8, 5.2, g - .4, 21.4, '#2a3237', K.GLASS); put(a, b, 6, 12.2, g - .4, 21.4, '#2a3237', K.GLASS); put(b, c, .6, 7.8, g - .4, 21.4, '#1d1f22', K.GLASS, .06, 1.8);
    for (const [s0, s1, y0, y1] of [[2.3, 2.45, g, 20], [4.13, 4.27, g, 20], [5.95, 6.1, g, 20], [2.3, 6.1, 19.86, 20.02], [3.86, 3.93, 18.2, 19.3], [4.47, 4.54, 18.2, 19.3]]) put(b, c, s0, s1, y0, y1, '#c4c8ca', K.PLAIN, s1 - s0 < .1 ? .18 : .12);   // the double door with its two pulls put(c, d, .6, 3.4, g - .4, 21.4, '#2a3237', K.GLASS);
    const s = (p, q, u, text, h, fg, bg, y0, plate) => { const r = nrm(q, p), n = [-r[1], r[0]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = (t, yy, o) => [lerp(p[0], q[0], u / l) + r[0] * t + n[0] * o, yy, lerp(p[1], q[1], u / l) + r[1] * t + n[1] * o]; if (plate) W.quad(e(-plate[0], plate[1], .13), e(plate[0], plate[1], .13), e(plate[0], plate[2], .13), e(-plate[0], plate[2], .13), bg); W.sign(text, e(0, y0, .16), r, h, fg, bg); };   // r: to the right for a reader outside
    s(a, b, 3, 'TICKETS', .42, 0, '#23282b', 20.2); s(a, b, 9, 'TICKETS', .42, 0, '#23282b', 20.2); s(b, c, 4.2, 'ENTRANCE', .46, 0, C.red, 20.35, [3.5, 20, 21.4]); s(c, d, 2, 'TICKETS', .36, 0, '#23282b', 20.2);
    { const r = nrm(d, c), m = [lerp(c[0], d[0], .66), lerp(c[1], d[1], .66)], n = [-r[1], r[0]]; plainBottle(W, (x, yy) => [m[0] + r[0] * x + n[0] * .14, 18 + yy, m[1] + r[1] * x + n[1] * .14], 3.1, C.red); }
    for (const [x, z] of [[392.6, 1251.6], [388.2, 1253.8], [383.4, 1257.2], [379.2, 1261.4], [376, 1266.2], [373.8, 1271]]) { const h = W.H(x, z); W.lathe(x, z, [[.16, h - .2], [.16, 21.6]], 8, '#dedbd3'); W.solid(circle(x, z, .2, 6), 21.5, 16, { walkable: false }); }
    // the winding rope posts of the queue, open before the door
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const x = 388.6 - j * 2 - i * .9, z = 1256.4 + j * 2.1 - i * .9, h = W.H(x, z); W.post(x, z, .06, h, h + 1, '#2a2b2d'); if (j < 3) W.bar([[x, z], [x - 2, z + 2.1]], .03, h + .86, h + .91, C.red); }
  }

  // ---- courtyard: curved seat steps toward the drum on flagstones, a bed and a tree under the blade, a bed outside it (aerial)
  for (const [r, n] of [[11, 8], [14.5, 9], [18, 10]]) W.bar(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(2.72, 3.92, i / n); return [421 + r * Math.cos(a) * 1.05, 1297 + r * Math.sin(a)]; }).filter((p) => p[1] > 1276 && (p[0] - 376) * 63 - (p[1] - 1277) * 66 > 130), .5, foot, (x, z) => W.H(x, z) + .45, C.cream, K.STONE, { p: .5 });
  W.sheet([[388.6, 1287.4], [397, 1277.6], [404, 1270.6], [409.4, 1271], [418.6, 1275.4], [422, 1282], [414, 1287.5], [410, 1296], [408.5, 1306]], '#b3a894', K.PAVE, .06, { p: 1.1 });
  for (const R of [[[389.6, 1287.8], [394, 1282], [399.6, 1284], [400.6, 1292], [398.4, 1295.6]], [[404.4, 1252.6], [409.6, 1254.6], [419.4, 1274.4], [408, 1270], [405.4, 1266.6], [401, 1260.4]]]) W.sheet(R, C.mulch, K.MULCH, .09);
  for (const [x, z, r] of [[406.4, 1256.6, 1], [408, 1261, 1.1], [411, 1264.6, 1], [406.6, 1264, .9], [413.6, 1269.4, 1], [392.6, 1286.4, .9], [398, 1288.4, 1], [397.4, 1292.4, .9]]) W.shrub(x, z, r, .95, C.green);
}

// A flat plain bottle h high drawn on a wall: straight body, shoulder, neck, cap.
function plainBottle(W, e, h, colour) {
  const P = [[.17, 0], [.17, .52], [.075, .74], [.06, .92], [.08, .92], [.08, 1]];
  for (let i = 0; i + 1 < P.length; i++) W.quad(e(-P[i][0] * h, P[i][1] * h), e(P[i][0] * h, P[i][1] * h), e(P[i + 1][0] * h, P[i + 1][1] * h), e(-P[i + 1][0] * h, P[i + 1][1] * h), colour);
}

// ================================================================ star plaza on Baker Street
function starPlaza(W) {
  const { H, foot } = W, star = (r, q, a0 = -Math.PI / 2) => Array.from({ length: 16 }, (_, i) => { const a = a0 + i * Math.PI / 8, d = i % 2 ? q : r; return [449 + d * Math.cos(a), 1340 + d * Math.sin(a)]; }), south = (R) => R.filter((p) => p[1] > 1331.5);
  const A = south(star(13.2, 8.4)), B = south(star(8.9, 6));   // points every 45 degrees, half of them under the building
  const Y = 18.6, plate = [[442.8, 1335.9], [448.8, 1329.9], [453.6, 1332.6], [454.6, 1344.6], [449, 1346.6], [443.2, 1344.6]];
  W.bar([...A], .35, foot, (x, z) => Math.max(H(x, z) + .55, 17.3), C.cream, K.STONE, { p: .5 }); W.solidBar(A, .35, (x, z) => Math.max(H(x, z) + .55, 17.3), 12);
  W.sheet(A, C.mulch, K.MULCH, .05, { y: 17.35 }); W.solid(A, 17.3, 12);
  W.bar(B, .3, 17, (x, z) => Math.max(H(x, z) + .2, 18.15), C.cream, K.STONE, { p: .5 }); W.sheet(B, C.lorop, K.LEAF, .07, { y: 18.05 }); W.solid(B, 18.05, 12);
  { const R = orient(plate); W.wall([...R, R[0]], 15, Y, C.cream, K.STONE, { p: .5 }); } W.sheet(plate, C.path, K.PAVE, .13, { p: 1.6, y: Y }); W.solid(plate, Y, 12);
  const g = [[453.8, 1335], plate[3], plate[4], plate[5], plate[0]].map((p) => [449 + (p[0] - 449) * .97, 1340 + (p[1] - 1340) * .97]);   // rail; open in the north-east so that whoever lands here gets down over the beds
  for (const [h, t] of [[.2, .03], [.45, .03], [.7, .03], [1, .07]]) W.bar(g, t, Y + h, Y + h + t, C.steel); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) W.post(lerp(g[i][0], g[i + 1][0], k / 4), lerp(g[i][1], g[i + 1][1], k / 4), .05, Y, Y + 1, C.steel); W.solidBar(g, .1, Y + 1.06, Y - 1);
  // hedge rows in the points of the star
  for (const r of [10, 11.4]) { const S = south(star(r * 1.09, r * .72)); for (let i = 0; i + 1 < S.length; i++) W.bar([S[i], S[i + 1]], .55, (x, z) => Math.max(H(x, z), 17.3) - .3, (x, z) => Math.max(H(x, z), 17.3) + .65, i % 3 ? C.hedge : C.box, K.LEAF, { lidK: K.LEAF }); }
  // the figure of green glass, about 4 m high (E): a plain bottle
  W.lathe(448, 1339.3, [[.75, Y], [.8, Y + .3], [.8, Y + 2.1], [.36, Y + 3.2], [.3, Y + 3.6], [.36, Y + 3.62], [.36, Y + 4], [0, Y + 4.02]], 12, '#1f5a48', K.LEAF); W.solid(circle(448, 1339.3, .85, 8), Y + 4, 15, { walkable: false });
  // low red brick wall beside the pavement (the aerial shows no way through it: the plaza is reached from the museum)
  for (const L of [[[418, 1351.2], [428, 1351.3], [436.8, 1352.2], [446, 1353.6], [455, 1354.9], [463.5, 1356.4], [471, 1358]]]) { const T = curve(L, 2.5); W.bar(T, .4, foot, (x, z) => H(x, z) + .75, C.brick, K.BRICK, { lid: '#a05a48' }); W.solidBar(T, .4, (x, z) => H(x, z) + .75, (x, z) => H(x, z) - 1); }
  for (const [x, z] of [[456, 1346], [461, 1344], [430.5, 1346.6], [433.6, 1343.6], [441, 1351.4], [465, 1337.5], [470, 1337]]) W.shrub(x, z, 1.1, 1.5, C.green);
  W.bar([[459.5, 1333.2], [477.4, 1333.2]], .3, foot, (x, z) => H(x, z) + 2.2, C.precast, K.STONE, { p: 1.1 }); W.solidBar([[459.5, 1333.2], [477.4, 1333.2]], .3, 20, 10);
}

// ================================================================ the ground: paths, plazas, lawns left to the terrain
async function paving(W) {
  const lay = W.sheet;
  // walk past the aquarium and the cafe; garden plaza down to Baker Street; promenade before the museum; walk round the oval lawn
  const west = [...curve([[309.2, 1226], [309.2, 1262], [311.4, 1276], [311.6, 1287], [314, 1294], [319.4, 1301.6], [324, 1306.4], [330.8, 1309.6]], 4), ...curve([[337, 1307], [330.4, 1302.8], [325, 1297.4], [321.9, 1291.8], [322.9, 1285.4], [321, 1278], [317.2, 1272.4], [316, 1263], [316.4, 1254], [319.8, 1247], [322.4, 1240.6], [328.6, 1230.6], [330.6, 1226]], 2.5)];
  lay(west, C.path, K.PAVE, .05, { p: 3.2 });
  const g = [[308.4, 1297.4], [314, 1294], [324, 1306.4], [330.8, 1309.6], [337, 1307], [343, 1309.8], [348, 1311.8], [352, 1310.4], [356, 1309.6], [360.4, 1312.6], [363, 1312.4], [368.8, 1312.4], [371, 1318.6], [377, 1329.6], [383.6, 1340], [390.6, 1347.4], [396.6, 1352.6], [396.6, 1353.8], [310, 1353.8], [309.7, 1335], [311.4, 1330.4], [315, 1324.2], [317, 1320.6], [315.4, 1313], [312, 1303.5]];
  lay(g, C.path, K.PAVE, .045, { p: -2.4 });
  const east = [[363, 1312.4], [362.7, 1300], [363.7, 1288.4], [366.6, 1284], [366.8, 1276], [366.4, 1268], [367.4, 1263.4], [362.9, 1261.2], [362.9, 1259.8], [364.1, 1258.3], [366.8, 1257.4], [366.2, 1253.4], [363.9, 1249.2], [367.2, 1245.3], [373.3, 1250.8], [377.3, 1251.6], [388.6, 1246], [394.7, 1244], [403, 1244.6], [404, 1252], [397.4, 1254], [397, 1256], [388, 1264], [381, 1277], [386, 1288], [382, 1296], [381.6, 1319.4], [377, 1329.6], [371, 1318.6], [368.8, 1312.4]];
  lay(east, C.path, K.PAVE, .05, { p: 2.4 });
  const ringw = [...curve([[328, 1226.6], [331.4, 1219.6], [336.6, 1214.6], [344, 1208.6], [353, 1203.6], [362, 1200], [372, 1197.6], [385, 1197], [395, 1198.6], [404, 1202], [412, 1207.6], [417, 1214.6], [419.4, 1222], [419.6, 1229], [417, 1236], [411.6, 1241.4], [404.4, 1246]], 4), ...curve([[399, 1246.6], [405.4, 1238.4], [410.6, 1230], [411.4, 1222], [408.4, 1214.4], [403, 1209.8], [393.9, 1206.1], [380.8, 1204.1], [368.4, 1205], [353.7, 1209.4], [342.1, 1216.9], [338.2, 1220], [337.4, 1227]], 4)];
  lay(ringw, C.conc, K.PAVE, .05, { p: 3.4 });
  W.path(curve([[335, 1213.6], [344.6, 1205.8], [357, 1200.4], [370, 1198.6], [385, 1198.4], [397, 1201]], 4), 2.4, C.sand, K.PAVE, .075, {});   // its band of exposed stones
  W.path(curve([[327, 1226.6], [331.4, 1230.6], [337, 1234.6], [343.4, 1237.8], [350.6, 1239.8], [357.6, 1242], [363, 1245], [367, 1248.6], [371, 1253.4]], 2.5), 6, C.path, K.PAVE, .055, { p: 3 });
  for (const [x, z, r] of [[334.4, 1233.6, 1.4], [341.8, 1234.2, 1.1], [369.8, 1251.8, 1.4], [417.8, 1226.6, 2.6], [414.6, 1239, 1.5]]) W.sheet(circle(x, z, r, 14), C.sand, K.PAVE, .085);
  await W.breathe();
  // red herringbone brick in an S, with a darker edge course
  const S = curve([[315.4, 1252.6], [320.6, 1258.9], [325.4, 1263.5], [330.4, 1266.5], [335.4, 1268.5], [341.2, 1269.5], [348.4, 1270.2], [355, 1271.8], [361, 1275], [367, 1279.6]], 2.5);
  W.path(S, 5.6, '#946a5e', K.HERRING, .07); W.path(S, 4.9, C.herring, K.HERRING, .085);
  W.sheet([[361.4, 1271.6], [366.6, 1268.4], [371, 1276], [370.4, 1283], [366.4, 1287.6], [363, 1281]], C.herring, K.HERRING, .08); W.sheet([[313.6, 1251.4], [318.4, 1248.2], [322.6, 1257], [319.6, 1263.6], [316.4, 1262], [316, 1256]], C.herring, K.HERRING, .08);
  // gate plaza
  W.sheet(circle(350.1, 1348, 7.1, 28), '#c9a8a2', K.GATE, .085, { x: 350.1, z: 1348 });
  // service yard by the Pemberton Place deck, the walks to the Center and down to the gardens
  lay([[331.5, 1166], [337.5, 1161.4], [347, 1160], [352.6, 1152.6], [356, 1156], [350.4, 1164], [348.4, 1170], [347.6, 1190], [350, 1196.4], [357, 1199.4], [350, 1205.6], [338, 1214.6], [329, 1222], [328.2, 1212], [333.4, 1212], [338, 1204], [337.6, 1190], [333, 1180]], C.conc, K.PAVE, .05, { p: 4 });
  lay([[355.5, 1199], [366, 1197.4], [371, 1192.6], [373, 1190.6], [389, 1194], [400, 1192], [409, 1189.6], [411, 1196], [405.6, 1198.6], [404.6, 1203], [395, 1199], [385, 1197.2], [372, 1197.8], [362, 1200.2]], C.path, K.PAVE, .065, { p: 2.2 });
  W.path(curve([[418, 1233], [427, 1237.4], [436.4, 1238.6]], 3), 3.4, C.path, K.PAVE, .055, { p: 1.6 }); W.path(curve([[412, 1241], [416, 1248], [419, 1254.4], [421.6, 1260], [425.6, 1263], [434, 1264.2]], 2.5), 3.6, C.path, K.PAVE, .055, { p: 1.8 }); W.sheet(circle(433.4, 1262.6, 5.2, 16), C.path, K.PAVE, .07, { p: 1.8 });
  W.path(curve([[480.6, 1262], [475.6, 1258.6], [473.2, 1252.6], [474.6, 1244.4], [480.4, 1238.6]], 2.5), 3.6, C.path, K.PAVE, .055, { p: 1.8 });
  W.sheet([[400.6, 1349.6], [418, 1349.4], [421, 1353.8], [397, 1353.8]], C.path, K.PAVE, .055, { p: 2 });
}

// ================================================================ walls, rings, planting south of the lawn
function seat(W, L, h = .5, w = .45) { const T = curve(L, 1.1); W.bar(T, w, W.foot, (x, z) => W.H(x, z) + h, C.wall, 0, { lid: '#f0dcb4' }); W.solidBar(T, w, (x, z) => W.H(x, z) + h, (x, z) => W.H(x, z) - 1); }
function seatRing(W, x, z, r, h = .5, w = .45, n = 22) { const R = circle(x, z, r, n); W.ringBar(R, w, W.foot, (a, b) => W.H(a, b) + h, C.wall, 0, { lid: '#f0dcb4' }); W.solidBar([...R, R[0]], w, (a, b) => W.H(a, b) + h, (a, b) => W.H(a, b) - 1); }

async function garden(W, trees) {
  const { H } = W, bed = (R, up = .09) => W.sheet(R, C.mulch, K.MULCH, up);
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // plants strewn over a bed: spacing, height, colours
  const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  const strew = (R, gap, h, cols, keep = () => true) => { const xs = R.map((p) => p[0]), zs = R.map((p) => p[1]); for (let x = Math.min(...xs) + gap * .5; x < Math.max(...xs); x += gap) for (let z = Math.min(...zs) + gap * .5; z < Math.max(...zs); z += gap) { const a = x + (rnd() - .5) * gap * .6, b = z + (rnd() - .5) * gap * .6; if (inside(R, a, b) && keep(a, b)) W.shrub(a, b, gap * (.42 + .16 * rnd()), h * (.75 + .5 * rnd()), cols[(rnd() * cols.length) | 0]); } };
  // the seat walls (traced on the aerial)
  const drop = [[348, 1311.8], [350, 1310.4], [353, 1309.4], [356, 1309.8], [358.5, 1311], [360.3, 1312.7], [360.2, 1314.2], [359.3, 1315.5], [357.8, 1315.9], [356.3, 1315], [355.5, 1313.3], [354, 1311.5], [352, 1310.6]];
  const eight = [[336.5, 1312.5], [339, 1313], [340.5, 1315], [340.9, 1317.5], [340, 1319.8], [338.8, 1321], [338.2, 1323], [339.3, 1325], [341.5, 1326.6], [342.3, 1329], [341.5, 1331], [339.5, 1331.9], [337.3, 1331.2], [335.5, 1328.5], [335.1, 1325.1], [335.9, 1324.3]], loop = [[336.6, 1313.1], [332.5, 1315.4], [331.8, 1318.3], [328.8, 1319.9], [326.1, 1321.8], [326.5, 1324.8], [329.5, 1325.9], [333.3, 1324], [334.4, 1321], [333.9, 1318.4]];
  bed([[348, 1311.6], ...drop.slice(1, 11), [354.4, 1310.2]]); bed(eight, .095); bed([...loop, [336.6, 1316]], .1);
  for (const L of [[[327, 1299], [333, 1303.5], [340, 1307.8], [345, 1310.3], [348, 1311.8]], drop, [[360.3, 1312.8], [363, 1312.6]], [[363, 1312.6], [362.3, 1300], [363.5, 1288.5]], eight, loop, [[347.5, 1332], [345, 1333.2], [342, 1333.9], [338.5, 1333.8]], [[348, 1333], [345, 1334.6], [342, 1335.2], [338.5, 1335.3]]]) seat(W, L);
  bed([[338.5, 1333.8], [342, 1333.9], [345, 1333.2], [347.5, 1332], [348, 1333], [345, 1334.6], [342, 1335.2], [338.5, 1335.3]], .1);
  strew(drop, 1.1, .5, [C.lorop, C.green]); strew(eight.slice(5), 1.1, .4, ['#8a2f2c', '#b9bdb0', C.green]); strew(loop, 1.6, .9, [C.hedge, C.green]); strew(eight.slice(0, 5).concat([[336, 1320]]), 1.4, .9, [C.green, C.box]);
  // yellow-green clipped shrubs along the foot of the lawn, dark hedge behind the drop
  const hb = [[330.6, 1300.2], [336, 1304.2], [342, 1307.2], [347.6, 1309.4]]; W.path(curve(hb, 2.5), 3.2, C.mulch, K.MULCH, .08); for (const o of [-.9, .1, 1]) for (const p of curve(offset(hb, o), 1.25)) W.shrub(p[0], p[1], .72, .8 + .2 * rnd(), rnd() < .8 ? C.box : '#a89a3c');
  W.hedge(curve([[350, 1308.6], [354.4, 1307.6], [358.4, 1309], [361.2, 1310.8]], 1.6), .9, .95, C.hedge);
  const strip = [[360.5, 1289.2], [363, 1288.8], [362, 1300], [362.5, 1312], [360.4, 1311.6], [360.6, 1300]]; bed(strip); strew(strip, 1.5, .75, [C.hedge, C.green, C.lorop]);
  const p1 = [[357.6, 1277.6], [361.6, 1275.4], [364.6, 1279.6], [366.2, 1284.4], [363.4, 1288.4], [359, 1283]]; bed(p1); strew(p1, 1.5, .8, [C.lorop, C.green]); trees.push(360.6, 1278.8, 2, .75, 363.4, 1283.4, 2, .7);
  await W.breathe();
  // ring planter with flowers on the axis of the gate, its dark stone band, the raised flagstone disc and the statue (E: where it stands now is not known)
  seatRing(W, 350.1, 1329, 3.6, .62); bed(circle(350.1, 1329, 3.4, 18), .12); W.ringBar(circle(350.1, 1329, 2.9, 22), .5, H, (x, z) => H(x, z) + .5, '#3a3d3f', K.SWIRL); strew(circle(350.1, 1329, 2.5, 12), .95, .42, ['#a3201e', '#c9ccc2', C.green, '#a3201e']);
  statue(W, 348.2, 1331.4);
  // big ring, figure-of-eight path rings, small planters; mulch between them, clipped shrubs and trees
  const G = [[311.2, 1327.6], [317, 1329.6], [320, 1333.4], [316.6, 1337], [315, 1343], [317.6, 1348.4], [323, 1350.4], [329, 1348.4], [331.6, 1343.4], [338, 1342.6], [343.4, 1341.6], [343, 1347], [341.6, 1350.8], [330, 1353], [313, 1353], [310.4, 1343]];
  bed(G); strew(G, 2.15, 1, [C.hedge, C.green, C.lorop, C.box], (x, z) => Math.hypot(x - 322.9, z - 1342) > 8.2);
  seatRing(W, 322.9, 1342, 7.4, .5, .5, 30); W.sheet(circle(322.9, 1342, 7.1, 20), C.path, K.PAVE, .1, { p: 1.6 }); bed(circle(322.4, 1342, 5, 16), .13); strew(circle(322.4, 1342, 4.6, 14), 1.5, 1, [C.hedge, C.green, C.hedge]);
  seatRing(W, 318.6, 1326.7, 3.1); bed(circle(318.6, 1326.7, 2.9, 14), .1); strew(circle(318.6, 1326.7, 2.6, 10), 1.2, .6, [C.lorop, C.green]);
  // all small crape myrtles (2.5 m): the photographs show the aquarium's whole front over them
  for (const [x, z, r] of [[324, 1329.5, 2.6], [329, 1335.5, 2.1], [336, 1338.5, 2.7], [341.8, 1338, 1.6], [346.2, 1337, .95], [353.7, 1319.8, 2.7], [344.6, 1321.9, 1.75], [358.4, 1326, 1.6]]) { bed(circle(x, z, r, 14), .1); strew(circle(x, z, r - .3, 10), 1.1, .45, [C.green, C.hedge, C.lorop], (a, b) => Math.hypot(a - x, b - z) > .7); trees.push(x, z, 2, r < 1 ? .28 : .37); }
  seatRing(W, 336, 1338.5, 3); W.lathe(346.2, 1337, [[.8, H(346.2, 1337) - .2], [1.05, H(346.2, 1337) + .5], [1.35, H(346.2, 1337) + .55], [1.35, H(346.2, 1337) + .75], [.95, H(346.2, 1337) + .75]], 16, C.wall); W.solid(circle(346.2, 1337, 1.3, 10), H(346.2, 1337) + .75, 14, { walkable: false });
  // planted strips between the curved ways down from the aquarium
  for (const R of [[[311.6, 1301], [314, 1300.2], [318, 1305.4], [318.6, 1309], [316, 1311.4], [313.2, 1305.8]], [[315.8, 1293.4], [319, 1297], [323.4, 1303], [324.4, 1307.4], [322, 1309.2], [319.4, 1303]], [[310.8, 1306.4], [313.4, 1310], [317, 1316], [317.2, 1318.4], [315.8, 1319.4], [315.6, 1313]]]) { bed(R, .1); strew(R, 1.15, .75, [C.box, '#a89a3c', C.box, C.green]); }
  // round place, bowl fountain with its quarter rings of steps
  W.sheet(circle(320.5, 1315.5, 3.1, 18), '#d3cec5', K.PAVE, .085, { p: 1.4 });
  { const x = 326.9, z = 1311.6, y = H(x, z); W.sheet(circle(x, z, 4.2, 22), '#c9c4ba', K.PAVE, .08, { p: 1.1 }); W.ringBar(circle(x, z, 4.1, 24), .4, W.foot, (a, b) => H(a, b) + .45, C.wall, 0, { lid: '#f0dcb4' }); for (let k = 0; k < 3; k++) { const r = 3.6 - k * .55, A = Array.from({ length: 9 }, (_, i) => [x + r * Math.cos(1.75 + i * .24), z + r * Math.sin(1.75 + i * .24)]); W.bar(A, .5, y - .5, y + .42 - k * .12, '#b9b4aa'); }
    W.lathe(x, z, [[1.7, y - .2], [1.7, y + .42], [1.5, y + .45], [1.35, y + .3]], 18, '#4a4642'); W.lathe(x, z, [[1.4, y + .32], [0, y + .33]], 14, '#39444a', K.WATER); W.lathe(x, z, [[.28, y + .3], [.5, y + .75], [.42, y + .78], [0, y + .7]], 12, '#3c3835'); W.solid(circle(x, z, 1.75, 10), y + .5, y - 1, { walkable: false }); W.solidBar(Array.from({ length: 13 }, (_, i) => [x + 4.1 * Math.cos(1.6 + i * .25), z + 4.1 * Math.sin(1.6 + i * .25)]), .4, y + .5, y - 1); }
  await W.breathe();
  // east of the gate and beside the museum
  const E = [[359.6, 1321], [362.2, 1322], [364, 1328], [368, 1335.4], [374.4, 1341.6], [378.2, 1346.4], [376, 1350.6], [368, 1352], [359.6, 1350.4], [358.4, 1342], [356, 1338.6], [357.2, 1334], [361, 1331]]; bed(E); strew(E, 2.15, 1.05, [C.hedge, C.green, C.lorop, C.hedge]);
  const M = [[376, 1329.8], [379, 1328.6], [383.4, 1336], [390, 1344], [396.4, 1348.6], [398.6, 1351.4], [394.6, 1350.4], [388, 1345.8], [382, 1339.4]]; bed(M); strew(M, 1.45, .6, [C.lorop, C.hedge]);
  const N = [[405.8, 1213], [408.5, 1214], [411, 1220], [410.5, 1230], [405.5, 1238], [398.5, 1243.5], [394, 1242.5], [400, 1236], [404.5, 1228]]; bed(N); strew(N, 2.15, .9, [C.hedge, C.green, C.lorop]);
  const O = [[337.4, 1220.6], [339.8, 1221], [340.2, 1224], [338.4, 1228], [336.4, 1226], [336, 1222]]; bed(O); strew(O, 1.2, .9, [C.box, C.green]);
  for (const [x, z, r, t, s] of [[317, 1236.6, 2, 0, .5], [312.8, 1243.4, 2.1, 0, .5], [323.6, 1244, 1.9, 2, .7], [324.6, 1256, 2, 0, .55], [318, 1270.4, 1.5, 2, .7], [328, 1296, 2.2, 2, .4], [328, 1233.4, 3, 0, .6]]) { bed(circle(x, z, r, 12), .1); trees.push(x, z, t, s); if (r > 1.95) strew(circle(x, z, r - .3, 8), 1.1, .5, [C.box, C.green], (a, b) => Math.hypot(a - x, b - z) > .7); }
  trees.push(394.8, 1286, 2, .9, 404.6, 1256, 2, .8, 408.6, 1266.4, 2, .9, 318, 1254.6, 2, .85, 318, 1260.6, 2, .85, 320.4, 1349, 0, .5, 331, 1350.6, 2, .8, 326, 1337.6, 2, .4, 312.4, 1337, 2, .4, 362, 1347, 0, .75, 368.6, 1346.2, 0, .55, 372.8, 1346, 2, .8, 364.6, 1337, 2, .45,  406.4, 1219.6, 2, .85, 407.4, 1226.4, 2, .85, 404, 1234.6, 2, .8, 395.8, 1240.6, 1, .65, 399.4, 1240.4, 1, .55, 340.4, 1216.6, 2, .7, 341.5, 1350.6, 2, .6);
  W.shrub(341.4, 1266.8, 1.15, 1.05, C.hedge); W.shrub(320.8, 1248.4, .8, .95, C.hedge);
  // piers and fence of Baker Street with the gate at (350, 1340) open
  const pier = (x, z, w = 1.05, h = 1.75) => { const y = H(x, z); W.post(x, z, w, y - .5, y + h, C.wall, K.STONE); W.post(x, z, w + .2, y + h, y + h + .16, '#f0dcb4'); W.solid(rect(x - w / 2, z - w / 2, x + w / 2, z + w / 2), y + h, y - 1, { walkable: false }); };
  for (const p of [[347, 1340, .9, 2.4], [353.2, 1340, .9, 2.4], [312.4, 1346.8], [315.8, 1351.6], [323.5, 1351.8], [329.8, 1349.3], [336.6, 1346.4], [363.6, 1345.7], [369.8, 1349], [377.9, 1347], [384.5, 1342]]) pier(...p);
  W.fence([[309.9, 1337.5], [312.4, 1346.8], [315.8, 1351.6], [323.5, 1351.8], [329.8, 1349.3], [336.6, 1346.4], [343, 1342.4], [347, 1340]], 1.5); W.fence([[353.2, 1340], [357.4, 1342.6], [363.6, 1345.7], [369.8, 1349], [377.9, 1347]], 1.5); W.fence([[384.5, 1342], [388.6, 1338.8]], 1.5); W.fence([[347, 1340], [345.2, 1342.7]], 1.6); W.fence([[353.2, 1340], [355, 1342.7]], 1.6);
}

// John Stith Pemberton (Russ Faxon, 2007): 1.93 m of bronze, a long coat, one hand on a small round table, the other lifting a glass; a cream block with the plaque.
function statue(W, x, z) {
  const y = W.H(x, z) + .3, B = '#4d3a28', t = (a, b, r, n = 6) => W.tube([x + a[0], y + a[1], z + a[2]], [x + b[0], y + b[1], z + b[2]], r, n, B);
  W.lathe(x, z, [[1.3, y - .8], [1.25, y], [0, y + .01]], 18, '#ba8b63', K.PAVE); W.solid(circle(x, z, 1.25, 10), y, y - 1);
  W.lathe(x, z, [[.17, y], [.17, y + .5], [.27, y + .52], [.2, y + 1.05], [.25, y + 1.42], [.19, y + 1.58], [.07, y + 1.62], [.07, y + 1.68]], 10, B);   // coat and shoulders
  W.lathe(x, z, [[.05, y + 1.66], [.1, y + 1.72], [.12, y + 1.82], [.09, y + 1.91], [0, y + 1.93]], 8, B); W.lathe(x, z + .07, [[.02, y + 1.58], [.08, y + 1.68], [.07, y + 1.76]], 6, B);   // head, beard
  t([-.22, 1.48, 0], [-.36, 1.2, .1], .055); t([-.36, 1.2, .1], [-.22, 1.36, .32], .045); t([-.22, 1.34, .33], [-.22, 1.48, .33], .035);   // right arm with the glass
  t([.22, 1.48, 0], [.38, 1.2, .04], .055); t([.38, 1.2, .04], [.56, 1.02, .14], .045);
  W.lathe(x + .62, z + .16, [[.2, y], [.05, y + .1], [.04, y + .9], [.22, y + .94], [.22, y + 1], [0, y + 1.01]], 10, B);
  W.solid(circle(x + .1, z + .05, .4, 8), y + 1.9, y - .5, { walkable: false });
  const q = [348.5, 1334.6], g = W.H(...q); W.box(rect(q[0] - .55, q[1] - .35, q[0] + .55, q[1] + .35), g - .3, g + .95, C.wall, K.STONE, { p: .95 }); W.solid(rect(q[0] - .55, q[1] - .35, q[0] + .55, q[1] + .35), g + .95, g - 1, { walkable: false });
  W.quad([q[0] - .45, g + .98, q[1] + .3], [q[0] + .45, g + .98, q[1] + .3], [q[0] + .45, g + 1.14, q[1] - .3], [q[0] - .45, g + 1.14, q[1] - .3], '#2b2622'); W.sign('JOHN STITH PEMBERTON', [q[0], g + .55, q[1] + .37], [1, 0], .08, 1, C.wall);
}

// ================================================================ the gardens east of the lawn, down to Centennial Olympic Park Drive
function eastGarden(W, trees) {
  const { H, foot } = W;
  // tall dark hedge along the edge of the slope; three clipped bands beside the stairs
  W.hedge(curve([[414.6, 1199.8], [414.2, 1202.6], [415.6, 1206.4], [420, 1208.8], [423.6, 1212.6], [425.6, 1217.6], [427.6, 1223.4], [430.4, 1228.6]], 2.4), 2.6, 1.7, C.hedge);
  for (const o of [0, 1.7, 3.4]) W.hedge(curve(offset([[439, 1228], [446, 1229.4], [453, 1232], [460.6, 1235.4], [469.6, 1239.6]], -o), 3), .9, .8, C.hedge);
  // four flights of stairs with landings between them (aerial), from the ring walk to the avenue
  const L = [[[432, 1239], [436.2, 1239]], [[439.6, 1239], [441.6, 1240.6], [444, 1241.7]], [[447.2, 1241.7], [449, 1243.4], [451, 1245.2]], [[454.3, 1245.2], [456.6, 1247], [459, 1248.8]], [[464, 1248.8], [472.6, 1249.4]]], lev = L.map((P) => Math.max(...[-1.75, 1.75].map((o) => H(P[0][0], P[0][1] + o))) + .07);   // each landing starts level with the slope and stands out of it to the east
  W.path(L.pop(), 3.5, C.path, K.PAVE, .07, { p: 1.7 });
  L.forEach((P, i) => { const a = offset(P, 1.75), b = offset(P, -1.75), R = [...a, ...b.slice().reverse()]; W.box(R, (x, z) => Math.min(H(x, z), lev[i]) - .6, lev[i], C.precast, K.STONE, { p: .5, lid: C.path, lidK: K.PAVE, lidP: 1.7 }); W.solid(R, lev[i], lev[i] - 3); {
    const p = P[P.length - 1], q = L[i + 1]?.[0] || [464, 1248.8], n = 9, r = (lev[i] - lev[i + 1]) / n, zc = p[1], x0 = p[0], w = (q[0] - x0) / (n - 1);
    for (let k = 1; k < n; k++) { const T = rect(x0 + (k - 1) * w, zc - 1.65, x0 + k * w, zc + 1.65), y = lev[i] - k * r; W.cap(T, y, '#c9c4ba', K.PAVE); W.wall([[T[1][0], T[1][1]], [T[2][0], T[2][1]]], y - r - .02, y, '#a8a298'); W.solid(T, y, y - 3); }
    W.wall([[x0 + (n - 1) * w, zc - 1.65], [x0 + (n - 1) * w, zc + 1.65]], lev[i + 1], lev[i + 1] + r, '#a8a298');
    for (const s of [-1.75, 1.75]) { const B = [[x0 - .2, zc + s], [q[0] + .2, zc + s]]; W.bar(B, .3, (x, z) => Math.min(H(x, z), lev[i + 1]) - .6, [lev[i] + .25, lev[i + 1] + .25], C.precast, K.STONE, { p: .5 }); W.bar(B, .05, [lev[i] + .95, lev[i + 1] + .95], [lev[i] + 1, lev[i + 1] + 1], C.steel); for (const e of [0, 1]) W.post(B[e][0], B[e][1], .05, lev[i + e] + .2, lev[i + e] + 1, C.steel); W.solidBar(B, .3, lev[i] + .95, lev[i + 1] - 1); }
  } });
  const beds = [[[420, 1240], [428, 1241.6], [436, 1242], [441, 1244], [444, 1249], [440, 1257], [432, 1258], [425, 1253]], [[444, 1245], [452, 1249], [460, 1252.4], [466, 1253], [466, 1262], [446, 1262]], [[455, 1237], [466, 1241.6], [470, 1246], [458, 1245.4], [449, 1240]]];
  beds.forEach((R) => W.sheet(R, C.mulch, K.MULCH, .07));
  let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (const [x0, z0, x1, z1, n] of [[421, 1242, 440, 1256, 20], [446, 1252, 465, 1261, 17], [452, 1238.6, 466, 1244, 12]]) for (let i = 0; i < n; i++) { const x = lerp(x0, x1, rnd()), z = lerp(z0, z1, rnd()); W.shrub(x, z, .8 + .5 * rnd(), .7 + .7 * rnd(), [C.hedge, C.green, C.lorop][(rnd() * 3) | 0]); }
  trees.push(424, 1245, 2, .95, 430, 1249, 2, .95, 427, 1254, 2, .85, 436, 1254, 1, .6, 441, 1250, 1, .55, 447, 1256, 2, .9, 454, 1257, 2, 1, 460, 1256, 2, .9, 434, 1230.6, 1, .75, 449, 1238.6, 2, .8, 456, 1241.4, 2, .8, 464, 1243.6, 2, .9, 477.6, 1245, 1, .4, 478.4, 1253, 1, .4,
    ...[[458, 1207], [461.6, 1213], [461.4, 1220], [462, 1227], [468.6, 1208], [474, 1207], [479, 1212], [479.6, 1219], [466, 1222], [472, 1226]].flatMap(([x, z], i) => [x, z, i % 3 ? 1 : 3, i % 3 ? .75 : .5]), 449, 1225.4, 0, .55, 456.6, 1228.6, 0, .55, 459.4, 1199, 2, .9, 421.6, 1206, 2, .85, 423.6, 1220, 2, .9, 426, 1233, 2, .8);
  // round seat on the way to the museum's garden door
  W.ringBar(circle(433.4, 1262, 1.7, 14), .4, foot, (x, z) => H(x, z) + .5, C.wall, 0, { lid: '#f0dcb4' }); W.solid(circle(433.4, 1262, 1.9, 10), H(433.4, 1262) + .5, 10, { walkable: false }); W.sheet(circle(433.4, 1262, 1.5, 10), C.mulch, K.MULCH, .3); trees.push(433.4, 1262, 2, .6);
}

// ================================================================ the small houses west of the lawn
function houses(W) {
  const { H, foot } = W;
  // Bottle Cap Cafe: three red saw-tooth roofs, glass between, a terrace with a black rail and red umbrellas
  const cx0 = 300.8, cx1 = 308.1, base = '#d8cfbd'; W.wall([...rect(cx0, 1273.7, cx1, 1291), [cx0, 1273.7]], foot, 20.9, base, K.STONE, { p: .8 });
  for (const [z0, z1, y0, y1] of [[1273.7, 1277.6, 24.3, 21.9], [1279, 1283, 23.6, 21.6], [1284.6, 1291, 23.6, 21.3]]) {   // falls to the south
    W.quad([cx0 - .3, y1, z1], [cx1 + .5, y1, z1], [cx1 + .5, y0, z0], [cx0 - .3, y0, z0], '#b23a3e', K.AWNING); W.quad([cx0 - .3, y0 - .12, z0], [cx1 + .5, y0 - .12, z0], [cx1 + .5, y1 - .12, z1], [cx0 - .3, y1 - .12, z1], '#7d2a2c');
    W.quad([cx1 + .5, y0 - .12, z0], [cx0 - .3, y0 - .12, z0], [cx0 - .3, y0, z0], [cx1 + .5, y0, z0], '#b23a3e'); W.quad([cx1, 20.9, z0 + .1], [cx0, 20.9, z0 + .1], [cx0, y0 - .1, z0 + .1], [cx1, y0 - .1, z0 + .1], '#55686c', K.GLASS, { p: 1.5 });
    for (const x of [cx0, cx1]) W.tri(...(x === cx1 ? [[x, 20.9, z1], [x, 20.9, z0], [x, y0 - .1, z0]] : [[x, 20.9, z0], [x, 20.9, z1], [x, y0 - .1, z0]]), '#b23a3e'); for (const x of [cx0, cx1]) W.tri(...(x === cx1 ? [[x, 20.9, z1], [x, y0 - .1, z0], [x, y1 - .1, z1]] : [[x, 20.9, z1], [x, y1 - .1, z1], [x, y0 - .1, z0]]), '#b23a3e');
  }
  W.cap(rect(cx0, 1273.7, cx1, 1291), 20.9, '#8d8a84'); W.solid(rect(cx0, 1273.7, cx1, 1291), 22.6, 14);
  { const g = H(308.5, 1282); W.wall([[cx1 + .06, 1274.4], [cx1 + .06, 1278.2]], g, g + 2.6, '#3a4246', K.GLASS, { p: 1.25, v0: g }); W.wall([[cx1 + .06, 1279.2], [cx1 + .06, 1284.4]], g, g + 2.6, '#2a2c2e', K.GLASS, { p: 1.3, v0: g }); W.wall([[cx1 + .06, 1285.6], [cx1 + .06, 1290.4]], g, g + 2.6, '#3a4246', K.GLASS, { p: 1.2, v0: g });
    W.quad([cx1 + 2.8, g + 2.6, 1284.6], [cx1 + 2.8, g + 2.6, 1279], [cx1, g + 3.3, 1279], [cx1, g + 3.3, 1284.6], '#b8242b', K.AWNING); W.quad([cx1, g + 3.25, 1284.6], [cx1, g + 3.25, 1279], [cx1 + 2.8, g + 2.55, 1279], [cx1 + 2.8, g + 2.55, 1284.6], '#7d2a2c'); W.sign('BOTTLE CAP CAFE', [cx1 + .12, g + 3.5, 1281.8], [0, -1], .42, 0, C.red);
    W.fence([[cx1, 1272.2], [311.6, 1272.2], [311.6, 1278.6]], 1); W.fence([[311.6, 1285], [311.6, 1292], [308.1, 1292]], 1);
    for (const [x, z] of [[309.9, 1274.6], [309.9, 1277.4], [309.9, 1286.4], [309.9, 1289.8]]) { const y = H(x, z); W.post(x, z, .06, y, y + 2.5, '#d9d6cf'); W.lathe(x, z, [[1.35, y + 2.1], [0, y + 2.65]], 8, '#c01f27'); W.lathe(x, z, [[0, y + 2.6], [1.35, y + 2.08]], 8, '#8a1a20'); W.lathe(x, z, [[.42, y + .7], [.42, y + .74], [0, y + .74]], 8, '#3a3b3d'); W.solid(circle(x, z, .4, 6), y + .74, y - .5, { walkable: false }); } }
  // Restrooms: white flat roof, red round awnings at both ends
  const r = rect(299.4, 1248.5, 308.7, 1261.5); W.box(r, foot, 21.3, '#e2dccb', K.STONE, { p: .8, lid: C.roof, lidK: K.ROOF }); W.box(rect(299, 1248.1, 309.1, 1261.9), 21.3, 21.9, '#e9e6dd', 0, { lid: C.roof, lidK: K.ROOF }); W.cap(rect(299, 1248.1, 309.1, 1261.9), 21.3, '#b9b4aa', 0, { up: false }); W.solid(r, 21.9, 14); W.box(rect(303.2, 1250, 306.2, 1253.6), 21.9, 22.9, '#9a9da0', K.SHUTTER);
  for (const [z, s] of [[1248.5, -1], [1261.5, 1]]) { const y = H(304, z + s); W.lathe(304, z, [[2.3, y + 2.5], [2.3, y + 2.65], [.4, y + 3.3]], 18, '#b8242b', K.AWNING); for (const x of [302.8, 305.2]) W.wall(s > 0 ? [[x + .5, z + .06], [x - .5, z + .06]].reverse().reverse() : [[x - .5, z - .06], [x + .5, z - .06]], y - .1, y + 2.15, '#5c6468'); W.sign('RESTROOMS', [304, y + 2.42, z + s * 2.36], [s, 0], .18, 0, '#b8242b'); }
  W.sign('RESTROOMS', [308.78, H(309, 1255) + 2.6, 1255], [0, -1], .34, 3, '#e2dccb');
  // red tent, polished steel figure (its shape is not known), dark green kiosks on Baker Street
  { const y = H(309, 1242.7); for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) W.post(309 + a, 1242.7 + b, .07, y, y + 2.3, '#d9d9d9'); const q = [[307.4, y + 2.2, 1241.1], [310.6, y + 2.2, 1241.1], [310.6, y + 2.2, 1244.3], [307.4, y + 2.2, 1244.3]], t = [309, y + 3.3, 1242.7]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; W.tri(b, a, t, '#c5303a'); W.tri(a, b, t, '#8a2028'); } }
  { const x = 294.3, z = 1243.7, y = H(x, z) + .12; W.box(rect(x - .7, z - .7, x + .7, z + .7), y - .5, y + .3, '#77797b'); W.lathe(x, z, [[.16, y + .3], [.5, y + .9], [.42, y + 1.5], [.14, y + 1.9], [.3, y + 2.3], [.2, y + 2.6], [0, y + 2.7]], 14, '#d5dadd', K.GLASS, { p: 99 }); W.solid(rect(x - .7, z - .7, x + .7, z + .7), y + 2.6, y - 1, { walkable: false }); }
  for (const [x, z, w, d] of [[462, 1359, 1.9, 1.3], [315, 1358.4, 1.7, 1.3]]) { const y = H(x, z) + .1; W.box(rect(x - w, z - d, x + w, z + d), y - .4, y + 2.6, C.iron, 0); W.box(rect(x - w - .35, z - d - .35, x + w + .35, z + d + .35), y + 2.6, y + 2.75, '#24342f'); W.lathe(x, z, [[w * 1.05, y + 2.75], [.5, y + 3.35], [0, y + 3.4]], 4, '#24342f'); W.wall([[x + w - .25, z + d + .05], [x - w + .25, z + d + .05]].reverse().reverse(), y + .5, y + 2.2, '#3c4a58', K.GLOW); W.solid(rect(x - w, z - d, x + w, z + d), y + 3, y - 1, { walkable: false }); }
}

// ================================================================ Pemberton Place deck: cream precast, the west half a ramp
function deck(W) {
  const { foot } = W, x0 = 285.1, x1 = 324.5, z0 = 1131, z1 = 1224, R = rect(x0, z0, x1, z1), Y = (x, z) => (x < 306.5 ? at([[1131, 24.9], [1140, 24.9], [1207, 21.5], [1209.9, 21.5], [1210, 21.9], [1224, 21.9]], z) : at([[1131, 24.9], [1205, 24.9], [1212, 24.5], [1224, 23.9]], z));
  for (const [a, b] of [[x0, 306.5], [306.5, x1]]) for (let z = z0; z < z1; z += 7.75) { const q = Math.min(z + 7.75, z1); W.cap(rect(a, z, b, q), (x, zz) => Y(a + 1, zz), C.precast, K.STALLS); W.solid(rect(a, z, b, q), Y(a + 1, (z + q) / 2), 8); }
  for (const [a, b, s] of [[[x0, z0], [x1, z0], 1], [[x1, z0], [x1, z1], 1], [[x1, z1], [x0, z1], 1], [[x0, z1], [x0, z0], 1]]) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 13)), L = Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]), in_ = (p) => [Math.min(Math.max(p[0], x0 + 1), x1 - 1), p[1]], top = (x, z) => Y(...in_([x, z])) + 1.05;
    W.wall(L, foot, (x, z) => Math.max(top(x, z), x < 300 && x > x0 ? 22.6 : 0), C.precast, K.DECK, { p: 25.95 }); const I = offset(L, -.25); W.wall(I.slice().reverse(), 20, (x, z) => top(x, z), C.precast); for (let i = 0; i < n; i++) W.quad([L[i][0], top(...L[i]), L[i][1]], [I[i][0], top(...L[i]), I[i][1]], [I[i + 1][0], top(...L[i + 1]), I[i + 1][1]], [L[i + 1][0], top(...L[i + 1]), L[i + 1][1]], C.precast); W.solidBar(I, .3, (x, z) => top(x, z), 18);
  }
  W.bar([[306.5, 1142], [306.5, 1209.5]], .25, 20, (x, z) => (z < 1190 ? 25.9 : 25.9), C.precast, 0); W.solidBar([[306.5, 1142], [306.5, 1209.5]], .3, 25.9, 18);
  // buttress fins along the long sides
  for (let z = 1138; z < 1222; z += 11.8) for (const [x, s] of [[x0, -1], [x1, 1]]) W.box(orient([[x, z - .45], [x + s * .55, z - .45], [x + s * .55, z + .45], [x, z + .45]]), foot, (a, b) => Math.min(Y(x + (s < 0 ? 1 : -1), b) + .7, 25.6), C.precast, K.STONE, { p: 3 });
  // towers: stairs in the north (red panel, red blade with a P), lifts and the way to the garden in the south-east
  const N = rect(321.5, 1129, 326.6, 1136.6), S = rect(319.6, 1212.2, 327.8, 1226.2); W.box(N, foot, 28.4, '#d3cdc0', K.STONE, { p: 2.2, lid: C.roof, lidK: K.ROOF }); W.box(S, foot, 29.5, '#cfcbc2', K.STONE, { p: 2.2, lid: C.roof, lidK: K.ROOF }); W.solid(N, 28.4, 8); W.solid(S, 29.5, 8);
  W.wall([[321.9, 1128.94], [326.2, 1128.94]], 20.4, 27.4, C.red, K.PLAIN); W.box(rect(326.6, 1131.6, 328.6, 1131.9), 19.4, 24.6, C.red, 0); W.sign('P', [327.6, 22.6, 1131.54], [-1, 0], .95, 0, C.red); W.sign('P', [327.6, 22.6, 1131.96], [1, 0], .95, 0, C.red);
  W.sign('PEMBERTON PLACE', [305, 23.5, 1130.9], [-1, 0], .8, 1, '#c4beb3'); W.sign('PARKING', [305, 21.6, 1130.9], [-1, 0], .8, 1, '#c4beb3');
  const g = W.H(328, 1219); W.wall([[327.88, 1214], [327.88, 1222.6]], g + 4.2, 28.6, '#3f5156', K.GLASS, { p: 1.43 }); W.wall([[327.9, 1215.6], [327.9, 1220.8]], g - .2, g + 3, '#15171a', K.PLAIN); W.box(rect(327.8, 1215, 329.4, 1221.4), g + 3, g + 3.25, '#d8d4ca'); W.wall([[326.6, 1226.28], [321, 1226.28]], g + 4.2, 28.6, '#3f5156', K.GLASS, { p: 1.4 }); W.sign('PARKING', [327.96, g + 3.6, 1218.2], [0, -1], .42, 1, '#cfcbc2');
  // lamps on the top
  for (let z = 1150; z < 1205; z += 9) { const y = 25.9; W.post(306.5, z, .12, y, y + 5.4, '#2a2c30'); W.box(rect(305.4, z - .18, 307.6, z + .18), y + 5.4, y + 5.55, '#2a2c30'); W.cap(rect(305.45, z - .14, 307.55, z + .14), y + 5.39, '#fff0d0', K.GLOW, { up: false }); }
}

// ================================================================ cap kiosk, tent, benches, lamps, bins
function things(W, ctx) {
  const { H } = W;
  { // a grey slab 4 m high, wider at the top, with a notch; a red fluted cap tilted out to the lawn; a white curved counter
    const x = 366.6, z = 1260.3, y = H(x, z), f = (dz, dy, dx) => [x + dx, y + dy, z + dz], o = [[-1.75, 0], [1.75, 0], [2.5, 3.85], [1.3, 4.12], [0, 4.2], [-1.3, 4.12], [-2.5, 3.85]], h = [[-1.75, 2.05], [1.75, 2.05], [2.12, 3.5], [1.2, 3.72], [0, 3.8], [-1.2, 3.72], [-2.12, 3.5]];
    for (const [dx, s] of [[-.2, 1], [.2, -1]]) for (let i = 0; i < 7; i++) { const a = o[i], b = o[(i + 1) % 7], c = h[(i + 1) % 7], d = h[i], q = [f(a[0], a[1], dx), f(b[0], b[1], dx), f(c[0], c[1], dx), f(d[0], d[1], dx)]; W.quad(...(s > 0 ? q : q.reverse()), '#a9b1bc'); }
    for (let i = 0; i < 7; i++) { const a = o[i], b = o[(i + 1) % 7], c = h[i], d = h[(i + 1) % 7]; W.quad(f(b[0], b[1], -.2), f(a[0], a[1], -.2), f(a[0], a[1], .2), f(b[0], b[1], .2), '#a9b1bc'); W.quad(f(c[0], c[1], -.2), f(d[0], d[1], -.2), f(d[0], d[1], .2), f(c[0], c[1], .2), '#929aa6'); }
    // the cap: 4 m across, a deep fluted skirt, a low dome; its top looks down to the lawn in the west (photographs), its middle is east of the slab (aerial)
    const n = 42, T = .26, P = (r, t, u) => { const a = t * 2 * Math.PI / n, dx = r * Math.cos(a); return [x + 1 + dx * Math.cos(T) - u * Math.sin(T), y + 3.02 + dx * Math.sin(T) + u * Math.cos(T), z + r * Math.sin(a)]; }, e = (t) => (t % 2 ? 2.08 : 1.9);
    for (let i = 0; i < n; i++) { const a = P(e(i), i, -.55), b = P(e(i + 1), i + 1, -.55), c = P(1.78, i + 1, .22), d = P(1.78, i, .22), f1 = P(1.45, i + 1, .4), f0 = P(1.45, i, .4); W.quad(b, a, d, c, '#c01822'); W.quad(c, d, f0, f1, '#d0202a'); W.tri(f1, f0, P(0, 0, .48), '#d0202a'); W.tri(P(1.9, i, -.5), P(1.9, i + 1, -.5), P(0, 0, -.4), '#8d9196'); }
    W.box(rect(x + .2, z - .75, x + .9, z + .75), y - .2, y + 2.5, '#a9b1bc'); const ct = [[x + 1.4, z - 1.7], [x + 2.1, z - 1], [x + 2.4, z], [x + 2.1, z + 1], [x + 1.4, z + 1.7]]; W.bar(curve(ct, .7).reverse(), .5, y - .2, y + 1.1, '#eceeee', 0, { lid: '#4a4d50' });
    W.solid(rect(x - .25, z - 1.8, x + .25, z + 1.8), y + 4, y - 1, { walkable: false }); W.solidBar(ct, .6, y + 1.1, y - 1);
    W.sheet(circle(x + .8, z, 3.4, 18), '#8f8f8e', K.PAVE, .09); W.sheet(circle(x - 3.4, z + .4, 3, 16), '#a9a6a0', K.PAVE, .08); W.sheet(circle(x - 5.6, z - .6, 2, 14), '#9c9890', K.PAVE, .075); }
  { // the stretched sail on Baker Street
    const A = [[405.3, 1342, 24.6], [413.1, 1342.1, 24.6], [417, 1349.2, 23.2], [409.4, 1353.9, 21.6], [401.5, 1349.2, 23.2]], c = [409.4, 25, 1346.6], E = []; A.forEach((a, i) => { const b = A[(i + 1) % 5]; for (let k = 0; k < 4; k++) { const t = k / 4, s = Math.sin(Math.PI * t) * .16; E.push([lerp(lerp(a[0], b[0], t), c[0], s), lerp(lerp(a[2], b[2], t), c[1], s * .4) - s * .8, lerp(lerp(a[1], b[1], t), c[2], s)]); } });
    for (let i = 0; i < E.length; i++) { const a = E[i], b = E[(i + 1) % E.length], m = (p) => [lerp(c[0], p[0], .5), lerp(c[1], p[1], .5) - .5, lerp(c[2], p[2], .5)]; W.tri(c, m(b), m(a), '#e3dfd6'); W.quad(m(a), m(b), b, a, '#e3dfd6'); W.tri(c, m(a), m(b), '#bdb8ad'); W.quad(a, b, m(b), m(a), '#bdb8ad'); }
    for (const [x, z, y] of A) { W.tube([x, H(x, z) - .2, z], [x, y + .2, z], .09, 6, '#d8d8d6'); W.solid(circle(x, z, .14, 6), y, H(x, z) - 1, { walkable: false }); }
    W.hedge([[404.6, 1340.6], [407, 1339], [411.4, 1339], [414.4, 1340.6]], 1.1, 1.1, C.hedge); W.hedge([[399.6, 1343], [400.2, 1346.8]], .9, .9, C.hedge); W.hedge([[419, 1344.4], [419.6, 1348.6]], .9, .9, C.hedge); }
  // the pickets and lamps: black fluted posts with lantern heads, 4.5 m (places E)
  for (const [x, z] of [[325.8, 1299], [320.8, 1245], [335.4, 1238.8], [357.6, 1238.6], [369.5, 1266.4], [366.4, 1300], [366.8, 1322], [372.6, 1337], [339, 1345], [361, 1343.6], [315.4, 1291], [317.6, 1268], [352.4, 1203], [385, 1199], [409, 1211], [420.6, 1230], [415.6, 1246], [448.2, 1239.4], [466, 1247], [342.6, 1192], [349, 1168], [329.4, 1225.4]]) {
    const y = H(x, z); W.lathe(x, z, [[.17, y - .2], [.17, y + .5], [.07, y + .7], [.055, y + 3.6], [.14, y + 3.7]], 8, '#17191b'); W.lathe(x, z, [[.13, y + 3.7], [.2, y + 4.15]], 8, '#ffe3b0', K.GLOW); W.lathe(x, z, [[.26, y + 4.15], [.08, y + 4.42], [0, y + 4.55]], 8, '#17191b'); W.solid(circle(x, z, .16, 6), y + 4.4, y - 1, { walkable: false });
  }
  // grey slatted benches, bins of perforated steel
  for (const [x, z, a] of [[319.4, 1248, 1.2], [316.3, 1263.3, 1.57], [367.3, 1271.9, 1.57], [367.8, 1269.5, 1.57], [327.8, 1228.4, .9], [420.1, 1250.6, 1.1], [421.5, 1253.4, 1.1], [407.2, 1226.2, 1.57], [407, 1230, 1.7], [408.2, 1219.6, 1.3], [395, 1244.8, -.5], [367.6, 1306, 1.57], [366.8, 1318, 1.2]]) { const y = H(x, z) + .05, s = Math.sin(a), c = Math.cos(a), d = [c, s], n = [-s, c]; const q = (u, v, h) => [x + d[0] * u + n[0] * v, y + h, z + d[1] * u + n[1] * v]; W.box(turned(x, z, .9, .24, a), y + .4, y + .46, '#9a9da0'); W.box(turned(x + n[0] * .24, z + n[1] * .24, .9, .03, a), y + .5, y + .86, '#9a9da0'); for (const u of [-.75, .75]) W.box(turned(x + d[0] * u, z + d[1] * u, .04, .24, a), y - .1, y + .4, '#808386'); W.solid(turned(x, z, .9, .28, a), y + .46, y - .5); q; }
  for (const [x, z] of [[367.4, 1270.6], [397, 1244.4], [412.4, 1249.6], [421.3, 1224.4], [405.9, 1198], [414.7, 1350], [343.4, 1343.4]]) { const y = H(x, z); W.lathe(x, z, [[.28, y], [.3, y + .9], [.24, y + 1], [0, y + 1.02]], 10, '#8d9194'); W.solid(circle(x, z, .3, 6), y + 1, y - .5, { walkable: false }); }
  for (const p of ctx.world?.props || []) if ((p.k === 'bench' || p.k === 'bin') && p.x > 310 && p.x < 424 && p.z > 1196 && p.z < 1354) p.k = 'none';   // ours stand there
}
