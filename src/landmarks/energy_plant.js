// The Holland Plant (Holland Building, building 26, 680 Power Plant Drive): Georgia Tech's central heating and cooling
// plant, behind the A. French Building at the top of Freshman Hill. Steam since 1917 (coal until 1952, natural gas
// since), chilled water since 1972, home of the steam whistle (the traditions module builds the whistle itself).
// Sources (viewed): GT News "Hidden Georgia Tech: Holland Plant" (2016, photos by Rob Felt: the round brick stack on a
// square brick plinth with a cast-stone cap, steam drifting past it, rounded grey cooling-tower fan stacks), Wikimedia
// Commons "Georgia Tech smokestack.jpg" (2019: tapered radial-brick shaft with about 17 iron bands, a corbelled ribbed
// crown, sooty top; slate-roofed brick hall with buff cast-stone parapets and cowl ventilators in front), GT News
// "Whistle While You Work" (2018, views from French), and two Esri aerials (zoom 19 and 20) for the layout.
// Layout (game metres, aerials registered on the OSM outline w42706690): flat-roofed boiler house x 225-257.5,
// z 140-156.5; slate gable-roofed hall x 257.5-270, z 140-171.7 (vents in two rows by the ridge); flat-roofed east bay
// x 270-282 with roof units; three-fan cooling tower (OSM w269885911) and a two-fan cell north of the plant; the stack
// in the upper yard at OSM node 3761375472 (x 240.8, z 163.8); a galvanised breeching runs from the stack north-west
// across the boiler-house roof (a diagonal strip in both aerials).
// The plant is cut into the hill: boiler floor at the north (Bobby Dodd Way side) grade, upper yard 10 m higher.
// Stack height is estimated (no published figure): about 53 m above the yard, from the aerial lean against the
// cooling-tower fans and from the shaft's height-to-width ratio in the Commons photo. No aviation light in any photo.
// One merged lit mesh (per-vertex kind picks the shader treatment) + one steam-plume billboard mesh.

export const meta = {
  key: 'energy_plant',
  name: 'Holland Plant',
  osmIds: ['w42706690', 'w269885911'],
  anchor: [253.5, 152],
  facts: [
    'Central heating & cooling plant: steam since 1917',
    'Burned coal until 1952; natural gas since',
    'Chilled water for campus since 1972',
    'Home of the GT steam whistle',
  ],
};

// Kinds (aK)
const K = { PLAIN: 0, BRICK: 1, STONE: 2, SLATE: 3, METAL: 4, FRP: 5, LOUVRE: 6, STACK: 7, FAN: 8, LAMP: 9, MEMBRANE: 10, DOOR: 11, DARK: 12, CROWN: 13, PAVE: 14 };
const SX = 240.8, SZ = 163.8;   // stack centre (OSM node; the base in the aerials agrees within a metre)

let plumeU = null;   // uniforms of the plume (strengths set by hour in update)

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = (x, z) => ctx.heightAt(x, z);
  const det = ctx.quality?.detail ?? 1;
  const parts = [];

  // ---- grades
  let gN = 1e9;                                  // north (boiler floor) grade: lowest ground along the north wall
  for (let x = 226; x <= 281; x += 5) gN = Math.min(gN, H(x, 139));
  const gS = H(SX, SZ);                          // upper yard at the stack
  const minUnder = (x0, x1, z0, z1) => {
    let m = 1e9;
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4) for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 4) m = Math.min(m, H(x, z));
    return m;
  };
  const maxUnder = (x0, x1, z0, z1) => {
    let m = -1e9;
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4) for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 4) m = Math.max(m, H(x, z));
    return m;
  };
  const FOOT = minUnder(225, 282, 140, 171.7) - 0.6;

  // ---- geometry helpers: every part gets colour, kind and a 4-float parameter (window bay / fan centre)
  const add = (geo, hex, kind, w = [0, 0, 0, 0]) => {
    if (geo.attributes.uv) geo.deleteAttribute('uv');
    if (!geo.index) {
      const n = geo.attributes.position.count, idx = [];
      for (let i = 0; i < n; i++) idx.push(i);
      geo.setIndex(idx);
    }
    const n = geo.attributes.position.count, c = look.linV(hex);
    const col = new Float32Array(n * 3), k = new Float32Array(n).fill(kind), ww = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      col[i * 3] = c.x; col[i * 3 + 1] = c.y; col[i * 3 + 2] = c.z;
      ww[i * 4] = w[0]; ww[i * 4 + 1] = w[1]; ww[i * 4 + 2] = w[2]; ww[i * 4 + 3] = w[3];
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aK', new THREE.BufferAttribute(k, 1));
    geo.setAttribute('aW', new THREE.BufferAttribute(ww, 4));
    parts.push(geo);
    return geo;
  };
  // axis box; `faces` optionally gives per-face window params in BoxGeometry order (+x, -x, +y, -y, +z, -z)
  const box = (x0, x1, y0, y1, z0, z1, hex, kind, faces) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    add(g, hex, kind);
    if (faces) {
      const a = g.attributes.aW.array;
      for (let f = 0; f < 6; f++) if (faces[f]) for (let v = 0; v < 4; v++) a.set(faces[f], (f * 4 + v) * 4);
    }
    return g;
  };
  // box of size (w, h, d) centred at (x, y, z), turned to compass yaw
  const obox = (x, y, z, w, h, d, yaw, hex, kind) =>
    add(new THREE.BoxGeometry(w, h, d).rotateY(-yaw).translate(x, y, z), hex, kind);
  // parapet walls 0.3 m thick on the chosen sides [north, south, west, east] of a rectangle, metal coping on top
  const parapet = (x0, x1, z0, z1, y, h, hex, [nS, sS, wS, eS]) => {
    const t = 0.3, cy0 = y + h, cy1 = y + h + 0.12;
    if (nS) { box(x0, x1, y - 0.02, y + h, z0, z0 + t, hex, K.BRICK); box(x0 - 0.05, x1 + 0.05, cy0, cy1, z0 - 0.05, z0 + t + 0.05, COPING, K.METAL); }
    if (sS) { box(x0, x1, y - 0.02, y + h, z1 - t, z1, hex, K.BRICK); box(x0 - 0.05, x1 + 0.05, cy0, cy1, z1 - t - 0.05, z1 + 0.05, COPING, K.METAL); }
    if (wS) { box(x0, x0 + t, y - 0.02, y + h, z0 + t, z1 - t, hex, K.BRICK); box(x0 - 0.05, x0 + t + 0.05, cy0, cy1, z0 + t + 0.05, z1 - t - 0.05, COPING, K.METAL); }
    if (eS) { box(x1 - t, x1, y - 0.02, y + h, z0 + t, z1 - t, hex, K.BRICK); box(x1 - t - 0.05, x1 + 0.05, cy0, cy1, z0 + t + 0.05, z1 - t - 0.05, COPING, K.METAL); }
  };
  // closed solid of revolution from an (r, y) outline; each edge its own strip so corners stay sharp
  const lathe = (cx, cz, pts, seg, hex, kind, w) => {
    const pos = [], nor = [], idx = [];
    for (let e = 0; e + 1 < pts.length; e++) {
      const [r0, y0] = pts[e], [r1, y1] = pts[e + 1];
      let nr = y1 - y0, ny = r0 - r1;
      const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      const b = pos.length / 3;
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        pos.push(cx + r0 * c, y0, cz + r0 * s, cx + r1 * c, y1, cz + r1 * s);
        nor.push(nr * c, ny, nr * s, nr * c, ny, nr * s);
      }
      for (let i = 0; i < seg; i++) { const v = b + i * 2; idx.push(v, v + 1, v + 3, v, v + 3, v + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return add(g, hex, kind, w);
  };
  // flat-shaded convex polygons, each turned to face away from the point `inside`
  const faces = (list, hex, kind, inside) => {
    const pos = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), I = new THREE.Vector3(...inside);
    const nor = [], idx = [];
    for (let f of list) {
      A.set(...f[0]); B.set(...f[1]); C.set(...f[2]);
      let nn = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
      if (nn.dot(A.clone().sub(I)) < 0) { f = f.slice().reverse(); nn.negate(); }
      const b = pos.length / 3;
      for (const p of f) { pos.push(...p); nor.push(nn.x, nn.y, nn.z); }
      for (let i = 1; i + 1 < f.length; i++) idx.push(b, b + i, b + i + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return add(g, hex, kind);
  };

  const BRICK = '#8F4733', BRICK2 = '#7E3D2C', STONE = '#D6C9A6', SLATE = '#555B61', MEMB = '#C9C8C2', GALV = '#A9ADAE';
  const FRP = '#A9AFB1', DARK = '#26292B', COPING = '#4A4C4E';

  // ================================================================ boiler house (flat roof), x 225.3-257.5, z 140-156.5
  const WR = gN + 15.0;                                   // roof surface
  const winN = [4.0, gN + 3.2, gN + 12.6, 0.62];          // north wall: tall steel sash in 4 m bays (inside photos)
  const winHi = [4.0, gN + 11.0, gN + 13.9, 0.62];        // west and south walls face higher ground: a clerestory band
  box(225.3, 257.6, FOOT, WR, 139.9, 156.5, BRICK, K.BRICK, [null, winHi, null, null, winHi, winN]);
  box(225.6, 257.6, WR - 0.05, WR + 0.03, 140.2, 156.2, MEMB, K.MEMBRANE);                  // membrane inside the parapet
  parapet(225.3, 257.5, 139.9, 156.5, WR, 0.7, BRICK, [1, 1, 1, 0]);                         // north, south, west (east meets the hall)
  box(225.2, 257.6, gN + 2.7, gN + 3.0, 139.8, 139.95, STONE, K.STONE);                    // north sill band
  // service door bay on the north yard: roll-up door and a wall pack over it
  box(244.0, 248.0, gN - 0.2, gN + 4.4, 139.82, 139.9, '#8C9294', K.DOOR);
  box(245.6, 246.4, gN + 4.8, gN + 5.1, 139.6, 139.9, '#E9E4D6', K.LAMP);
  box(232.4, 233.6, H(233, 139.6) - 0.1, gN + 2.7, 139.82, 139.9, '#4B4F52', K.DOOR);       // personnel door, up to the sill band
  box(232.7, 233.3, gN + 2.7, gN + 2.95, 139.6, 139.9, '#E9E4D6', K.LAMP);
  // roof: hatch penthouse, exhaust fans, mushroom vents (aerial positions)
  box(242.3, 244.8, WR, WR + 1.7, 148.2, 150.7, '#BFBDB6', K.METAL);
  for (const [x, z] of [[231.5, 146.5], [236.0, 150.5], [249.5, 152.5], [253.5, 145.5], [228.5, 152.5], [252.0, 149.0]]) {
    lathe(x, z, [[0, WR], [0.45, WR], [0.45, WR + 0.9], [0.75, WR + 0.95], [0.75, WR + 1.15], [0, WR + 1.4]], 10, GALV, K.METAL);
  }
  box(255.4, 257.4, WR, WR + 1.4, 146.3, 149.2, '#E4E3DE', K.METAL);                       // the white unit by the hall
  // the breeching: a galvanised flue duct from the boilers across the roof to the stack (aerial diagonal)
  {
    const ax = 229.3, az = 141.6, bx = 239.6, bz = 156.0;
    const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, -(bz - az));
    obox((ax + bx) / 2, WR + 1.25, (az + bz) / 2, 2.3, 1.7, L, yaw, GALV, K.METAL);
    // addBox turns like three.js rotation.y, obox by rotateY(-yaw), hence -yaw
    ctx.collide.addBox((ax + bx) / 2, (az + bz) / 2, 1.15, L / 2, -yaw, { top: WR + 2.1, bottom: WR, id: 'energy_plant:roofduct' });
    for (let i = 0; i <= 4; i++) {           // low steel saddles under it
      const t = i / 4, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      obox(x, WR + 0.2, z, 2.6, 0.4, 0.25, yaw, '#5D6163', K.METAL);
    }
    // over the yard into the stack's north face; one steel bent carries it
    const DY0 = WR + 0.4, DY1 = WR + 2.1;
    box(SX - 1.2, SX + 1.2, DY0, DY1, 155.4, SZ - 1.2, GALV, K.METAL);                         // ends inside the shaft
    box(SX - 0.3, SX + 0.3, H(SX, 159.4) - 0.3, DY0, 159.1, 159.7, '#5D6163', K.METAL);
  }

  // ================================================================ slate hall (gable roof, parapet ends), x 257.5-270
  const hx0 = 257.5, hx1 = 270.0, hz0 = 139.9, hz1 = 171.7, hxc = (hx0 + hx1) / 2;
  const EV = gN + 16.2, RG = EV + 3.6;                    // eave and ridge
  const winHall = [3.3, gN + 12.4, gN + 15.4, 0.5];
  const winHallE = [3.3, gN + 14.5, gN + 15.2, 0.5];      // east face: only the strip above the east bay's parapet
  box(hx0, hx1, FOOT, EV, hz0, hz1, BRICK, K.BRICK, [winHallE, null, null, null, winHall, winHall]);
  box(hx0 - 0.12, hx1 + 0.12, EV - 0.9, EV - 0.3, hz0 - 0.12, hz1 + 0.12, STONE, K.STONE);   // cast-stone cornice band
  box(hx0 - 0.06, hx1 + 0.06, gN + 11.9, gN + 12.15, hz0 - 0.06, hz1 + 0.06, STONE, K.STONE); // sill course
  // roof slopes, with a 0.35 m eave overhang on the long sides
  const ov = 0.35, dropO = ov * (RG - EV) / (hxc - hx0);
  const yF = EV - dropO - 0.18, mz = (hz0 + hz1) / 2;
  faces([
    [[hx0 - ov, EV - dropO, hz1], [hx0 - ov, EV - dropO, hz0], [hxc, RG, hz0], [hxc, RG, hz1]],
    [[hx1 + ov, EV - dropO, hz0], [hx1 + ov, EV - dropO, hz1], [hxc, RG, hz1], [hxc, RG, hz0]],
    [[hx0 - ov, yF, hz0], [hx0 - ov, yF, hz1], [hx0 - ov, EV - dropO, hz1], [hx0 - ov, EV - dropO, hz0]],   // fascias
    [[hx1 + ov, yF, hz1], [hx1 + ov, yF, hz0], [hx1 + ov, EV - dropO, hz0], [hx1 + ov, EV - dropO, hz1]],
  ], SLATE, K.SLATE, [hxc, EV, mz]);
  faces([                                                                                           // soffits
    [[hx0 - ov, yF, hz0], [hx0 - ov, yF, hz1], [hx0, yF, hz1], [hx0, yF, hz0]],
    [[hx1 + ov, yF, hz1], [hx1 + ov, yF, hz0], [hx1, yF, hz0], [hx1, yF, hz1]],
  ], '#6E6A62', K.PLAIN, [hxc, EV + 5, mz]);
  // gable ends: brick triangles rising 0.45 m above the slates, coped in cast stone (the Commons photo's parapet)
  for (const [z, s] of [[hz0, -1], [hz1, 1]]) {
    const zo = z + s * 0.01, zi = z - s * 0.45, pe = 0.45;
    const tri = [[hx0, EV, zo], [hx1, EV, zo], [hx1, EV + pe, zo], [hxc, RG + pe, zo], [hx0, EV + pe, zo]];
    faces([tri, tri.map(([x, y]) => [x, y, zi])], BRICK, K.BRICK, [hxc, EV + 1, (zo + zi) / 2]);
    const rake = Math.hypot(hxc - hx0, RG - EV), ang = Math.atan2(RG - EV, hxc - hx0);
    for (const side of [-1, 1]) {
      const g = new THREE.BoxGeometry(rake + 0.3, 0.22, 0.62).rotateZ(side < 0 ? ang : -ang)
        .translate((hx0 + hxc) / 2 + (side > 0 ? hxc - hx0 : 0), (EV + RG) / 2 + pe + 0.06, (zo + zi) / 2);
      add(g, STONE, K.STONE);
    }
    box(hx0 - 0.15, hx0 + 0.75, EV - 0.3, EV + pe + 0.5, Math.min(zo, zi) - 0.05, Math.max(zo, zi) + 0.05, STONE, K.STONE);   // kneelers
    box(hx1 - 0.75, hx1 + 0.15, EV - 0.3, EV + pe + 0.5, Math.min(zo, zi) - 0.05, Math.max(zo, zi) + 0.05, STONE, K.STONE);
  }
  box(hxc - 2.4, hxc + 2.4, gN + 13.0, gN + 13.9, hz1 + 0.01, hz1 + 0.07, STONE, K.STONE);    // name panel on the south end
  // cowl ventilators on both slopes by the ridge (aerial: two rows)
  const slopeY = (x) => RG - Math.abs(x - hxc) * (RG - EV) / (hxc - hx0);
  for (const z of [146.5, 153.5, 160.5, 167.0]) for (const x of [hxc - 1.5, hxc + 1.5]) {
    const y = slopeY(x) - 0.25;
    lathe(x, z, [[0, y], [0.42, y], [0.42, y + 1.5], [0.62, y + 1.55], [0.62, y + 1.8], [0.3, y + 2.15], [0, y + 2.2]], 10, '#D8D9D6', K.METAL);
  }

  // ================================================================ east bay (flat roof, roof units), x 270-282
  const ER = gN + 13.6;
  const winE = [3.5, gN + 6.6, gN + 11.4, 0.55];
  const winES = [3.5, gN + 8.0, gN + 11.4, 0.55];         // south wall: the drive rises here, so sills sit higher
  box(270.0, 282.1, FOOT, ER, 140.2, 171.7, BRICK2, K.BRICK, [winE, null, null, null, winES, winE]);
  box(270.0, 281.8, ER - 0.05, ER + 0.03, 140.5, 171.4, MEMB, K.MEMBRANE);
  parapet(270.0, 282.1, 140.2, 171.7, ER, 0.6, BRICK2, [1, 1, 0, 1]);
  for (const [z0, z1] of [[141.5, 145.5], [147.0, 151.0], [152.5, 157.0], [159.0, 163.0], [164.5, 168.5]]) {
    box(276.0, 280.6, ER, ER + 1.9, z0, z1, '#E2E1DC', K.METAL);                                   // air handlers
    box(276.4, 280.2, ER + 1.9, ER + 2.0, z0 + 0.4, z1 - 0.4, '#9FA3A4', K.METAL);
    ctx.collide.addBox(278.3, (z0 + z1) / 2, 2.3, (z1 - z0) / 2, 0, { top: ER + 2.0, bottom: ER, id: 'energy_plant:ahu' + z0 });
  }
  box(271.0, 272.0, gN + 0.4, gN + 4.6, 140.12, 140.2, '#4B4F52', K.DOOR);
  box(271.1, 271.9, gN + 4.9, gN + 5.15, 139.9, 140.2, '#E9E4D6', K.LAMP);

  // ================================================================ cooling towers (north yard)
  // Three-cell tower (OSM w269885911): FRP casing with air-inlet louvres on the long faces, fan deck, rounded stacks.
  const ctx0 = 254.5, ctx1 = 282.2, ctz0 = 127.5, ctz1 = 137.2;
  const cfoot = minUnder(ctx0, ctx1, ctz0, ctz1) - 0.5, cb = maxUnder(ctx0, ctx1, ctz0, ctz1) + 0.15, CD = cb + 8.4;
  box(ctx0, ctx1, cb, CD, ctz0, ctz1, FRP, K.FRP);
  box(ctx0 - 0.04, ctx1 + 0.04, cb + 0.1, cb + 3.9, ctz0 - 0.05, ctz1 + 0.05, '#7E8486', K.LOUVRE);
  box(ctx0 - 0.15, ctx1 + 0.15, CD, CD + 1.1, ctz0 - 0.15, ctz1 + 0.15, '#C4C8C8', K.FRP);       // fan deck screen
  box(ctx0 - 0.3, ctx1 + 0.3, cfoot, cb, ctz0 - 0.3, ctz1 + 0.3, '#B4AFA4', K.PLAIN);           // concrete basin
  const fanSeg = det > 0.8 ? 28 : 18;
  for (const fx of [259.1, 268.35, 277.6]) {
    const fz = 132.35, r0 = 3.55, r1 = 3.95, y0 = CD + 1.1, y1 = CD + 3.6;
    lathe(fx, fz, [[r0 - 0.12, y1], [r0 - 0.12, y0], [r0 + 0.2, y0], [r0 + 0.02, y0 + 0.9], [r1, y1], [r0 - 0.12, y1]], fanSeg, FRP, K.FRP);
    lathe(fx, fz, [[r0 - 0.1, y0 + 0.9], [0, y0 + 0.9]], fanSeg, '#1C1E20', K.FAN, [fx, fz, r0, 0]);
  }
  // Two-fan cell west of it (aerial; the ribbed silver fan stacks in the GT News whistle photo)
  const sx0 = 237.6, sx1 = 249.8, sz0 = 127.8, sz1 = 136.4;
  const sfoot = minUnder(sx0, sx1, sz0, sz1) - 0.5, sb = maxUnder(sx0, sx1, sz0, sz1) + 0.15, SD = sb + 4.6;
  box(sx0 - 0.25, sx1 + 0.25, sfoot, sb, sz0 - 0.25, sz1 + 0.25, '#B4AFA4', K.PLAIN);
  box(sx0, sx1, sb, SD, sz0, sz1, '#A9AEB0', K.FRP);
  box(sx0 - 0.04, sx1 + 0.04, sb + 0.1, sb + 2.7, sz0 - 0.05, sz1 + 0.05, '#7A8082', K.LOUVRE);
  for (const fx of [240.9, 246.5]) {
    const fz = 132.1, r = 2.0, y0 = SD, y1 = SD + 1.5;
    lathe(fx, fz, [[r - 0.08, y1], [r - 0.08, y0], [r + 0.05, y0], [r + 0.05, y1], [r - 0.08, y1]], 20, '#C6CACC', K.FRP);
    lathe(fx, fz, [[r - 0.07, y1 - 0.5], [0, y1 - 0.5]], 20, '#1C1E20', K.FAN, [fx, fz, r, 1]);
  }

  // ================================================================ upper yard equipment (aerial white boxes)
  for (const [x0, x1, z0, z1, h] of [[227.6, 234.4, 157.6, 163.2, 2.4], [246.4, 252.6, 157.4, 162.6, 2.2], [250.2, 256.4, 164.0, 169.6, 2.6], [234.4, 236.8, 166.4, 170.6, 1.8]]) {
    const g = minUnder(x0, x1, z0, z1), gm = H((x0 + x1) / 2, (z0 + z1) / 2);
    box(x0, x1, g - 0.3, Math.max(gm, g) + h, z0, z1, '#DCDBD5', K.METAL);
    ctx.collide.addBox((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, { top: Math.max(gm, g) + h, bottom: g - 0.3, id: 'energy_plant:yard' + x0 });
  }

  // ================================================================ paved service yards (concrete in the aerials)
  // x 225-280, z 120-170 on the terrain grid itself, 6 cm up; stops short of Power Plant Drive on every side.
  {
    const T = ctx.terrain, i0 = Math.round((225 - T.x0) / 5), i1 = Math.round((280 - T.x0) / 5);
    const j0 = Math.round((120 - T.z0) / 5), j1 = Math.round((170 - T.z0) / 5);
    const g = T.gridGeometry(i0, j0, i1, j1, 1).translate(0, 0.06, 0);
    add(g, '#ABA79E', K.PAVE);
  }

  // ================================================================ the stack
  const P0 = gS + 3.6;                   // top of the square plinth
  const TOP = gS + 53.0;                 // shaft top under the crown
  const seg = det > 0.8 ? 32 : 20;
  const sfootS = minUnder(SX - 3, SX + 3, SZ - 3, SZ + 3) - 0.5;
  box(SX - 2.85, SX + 2.85, sfootS, P0, SZ - 2.85, SZ + 2.85, BRICK, K.BRICK);
  box(SX - 3.0, SX + 3.0, P0, P0 + 0.35, SZ - 3.0, SZ + 3.0, STONE, K.STONE);               // cast-stone cap (GT News photo)
  const rB = 2.45, rT = 1.62;
  lathe(SX, SZ, [[rB + 0.06, P0 + 0.35], [rB, P0 + 0.55], [rT, TOP]], seg, '#8E4B37', K.STACK);
  // corbelled crown: flares out, ribbed band, top rim; then the flue opening and a dark throat
  lathe(SX, SZ, [[rT, TOP], [rT + 0.32, TOP + 1.3], [rT + 0.32, TOP + 2.2], [rT + 0.4, TOP + 2.35], [rT + 0.4, TOP + 2.55],
    [rT - 0.25, TOP + 2.55], [rT - 0.25, TOP - 1.5]], seg, '#7A402F', K.CROWN);
  lathe(SX, SZ, [[rT - 0.24, TOP - 1.5], [0, TOP - 1.5]], seg, '#101112', K.DARK);
  // lightning rod at the rim
  box(SX + rT, SX + rT + 0.05, TOP + 2.55, TOP + 4.0, SZ - 0.025, SZ + 0.025, '#3B3D3F', K.METAL);

  // ---- merge, material
  const geo = ctx.utils.mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  geo.computeBoundingSphere();
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute float aK; attribute vec4 aW; varying float vK; varying vec4 vW;',
    vertexMain: 'vK = aK; vW = aW;',
    fragmentPars: 'varying float vK; varying vec4 vW; uniform vec3 uS; uniform vec3 uGlass; uniform vec3 uMull; uniform vec3 uStone;',
    fragmentMain: FRAG,
    uniforms: {
      uS: { value: new THREE.Vector3(SX, gS, SZ) }, uGlass: { value: look.linV('#2F3B43') },
      uMull: { value: look.linV('#5E6366') }, uStone: { value: look.linV(STONE) },
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'energy_plant';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.name = 'landmark:energy_plant';
  group.add(mesh);
  ctx.castShadow(mesh);

  // ---- steam plume: billboards rising from the stack, and drift over the tower fans
  group.add(plume(ctx, TOP + 2.6, CD + 3.6, det));

  // ---- colliders
  const c = ctx.collide;
  c.addBox((225.3 + 257.6) / 2, (139.9 + 156.5) / 2, (257.6 - 225.3) / 2, (156.5 - 139.9) / 2, 0, { top: WR, bottom: FOOT, id: 'energy_plant:boiler' });
  c.addBox((270 + 282.1) / 2, (140.2 + 171.7) / 2, (282.1 - 270) / 2, (171.7 - 140.2) / 2, 0, { top: ER, bottom: FOOT, id: 'energy_plant:east' });
  // the slate roof as nested strips (a walkable approximation of the slopes; the whistle stands on it)
  for (let i = 0; i < 5; i++) {
    const s = (i + 0.5) * (hxc - hx0) / 5, hw = (hxc - hx0) - i * (hxc - hx0) / 5;
    c.addBox(hxc, (hz0 + hz1) / 2, hw, (hz1 - hz0) / 2, 0, { top: EV + s * (RG - EV) / (hxc - hx0), bottom: FOOT, id: 'energy_plant:hall' + i });
  }
  c.addBox((ctx0 + ctx1) / 2, (ctz0 + ctz1) / 2, (ctx1 - ctx0) / 2 + 0.15, (ctz1 - ctz0) / 2 + 0.15, 0, { top: CD + 1.1, bottom: cfoot, id: 'energy_plant:tower' });
  c.addBox((sx0 + sx1) / 2, (sz0 + sz1) / 2, (sx1 - sx0) / 2, (sz1 - sz0) / 2, 0, { top: SD, bottom: sfoot, id: 'energy_plant:cell' });
  c.addBox(SX, SZ, 2.85, 2.85, 0, { top: P0 + 0.35, bottom: sfootS, id: 'energy_plant:plinth' });
  // the shaft tapers, so a wide circle for the lower half and the crown's width above it
  c.addCircle(SX, SZ, rB + 0.06, { top: P0 + 25, bottom: P0, id: 'energy_plant:stackLo' }, 16);
  c.addCircle(SX, SZ, rT + 0.4, { top: TOP + 2.55, bottom: P0 + 25, id: 'energy_plant:stack' }, 14);
  c.addBox(SX, (155.4 + SZ - 1.2) / 2, 1.2, (SZ - 1.2 - 155.4) / 2, 0, { top: WR + 2.1, bottom: WR + 0.4, id: 'energy_plant:duct' });
  // keep trees and street furniture off the plant, its towers and the yard
  ctx.treeless.push(new Float32Array([224, 119, 284, 119, 284, 172.5, 224, 172.5]));
  return group;
}

export function update(dt, ctx) {
  if (!plumeU) return;
  // Vapour shows most in the cold small hours (stack) and under the afternoon cooling load (tower fans).
  const h = ctx.clock.hour, w = (x) => 0.5 + 0.5 * Math.cos((x / 24) * Math.PI * 2);
  plumeU.uK.value.set(0.35 + 0.55 * w(h - 5), 0.12 + 0.3 * w(h - 15));
}

function plume(ctx, yStack, yFan, det) {
  const { THREE, look } = ctx;
  const src = [];   // [x, y, z, group]
  const nS = det > 0.8 ? 14 : 8;
  for (let i = 0; i < nS; i++) src.push([SX, yStack, SZ, 0]);
  for (const fx of [259.1, 268.35, 277.6]) for (let i = 0; i < (det > 0.8 ? 4 : 2); i++) src.push([fx, yFan, 132.35, 1]);
  const n = src.length, pos = new Float32Array(n * 12), cor = new Float32Array(n * 8), sd = new Float32Array(n * 8), idx = [];
  src.forEach(([x, y, z, g], i) => {
    const seed = (i * 0.618034) % 1;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], v) => {
      pos.set([x, y, z], (i * 4 + v) * 3);
      cor.set([a, b], (i * 4 + v) * 2);
      sd.set([seed, g], (i * 4 + v) * 2);
    });
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 12).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setAttribute('aC', new THREE.BufferAttribute(cor, 2));
  geo.setAttribute('aS', new THREE.BufferAttribute(sd, 2));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(SX + 15, yStack, SZ), 90);
  plumeU = { uK: { value: new THREE.Vector2(0.6, 0.3) } };
  const mat = look.litMaterial({
    transparent: true, depthWrite: false,
    uniforms: plumeU,
    vertexPars: 'attribute vec2 aC; attribute vec2 aS; uniform vec2 uK; varying vec3 vP;',
    // each puff loops: rises, grows, drifts downwind; stack puffs live 11 s, tower drift 6 s
    vertexWorld: /* glsl */ `
      float tower = aS.y;
      float life = mix(11.0, 6.0, tower);
      float t = fract(uTime / life + aS.x);
      vec2 wd = length(uWind) > 0.01 ? normalize(uWind) : vec2(1.0, 0.0);
      float ws = mix(3.2, 1.6, tower);
      float rise = mix(0.6 + 13.0 * t, 0.6 + 5.0 * t, tower);
      vec3 jit = vec3(sin(aS.x * 41.0), 0.0, cos(aS.x * 29.0)) * mix(0.8, 1.6, tower) * t;
      wp.xyz += vec3(wd.x, 0.0, wd.y) * ws * life * t * mix(0.55, 0.25, tower) + vec3(0.0, rise, 0.0) + jit;
      float size = mix(1.3 + 6.0 * t, 2.4 + 3.0 * t, tower);
      vec3 cr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
      vec3 cu = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      wp.xyz += (cr * aC.x + cu * aC.y) * size;
      float k = mix(uK.x, uK.y, tower);
      vP = vec3(aC, smoothstep(0.0, 0.04, t) * (1.0 - t) * (1.0 - t) * k);`,
    fragmentPars: 'varying vec3 vP;',
    fragmentMain: /* glsl */ `
      float r = length(vP.xy);
      float puff = vnoise(vP.xy * 3.0 + vWorld.y * 0.35 + uTime * 0.15);
      alpha = smoothstep(1.0, 0.25, r) * (0.55 + 0.6 * puff) * vP.z;
      if (alpha < 0.01) discard;
      n = normalize(vec3(0.0, 1.0, 0.0) + normalize(uCamPos - vWorld) * 0.6);
      albedo = vec3(0.86, 0.88, 0.9);
      shadeK = 0.9 + 0.15 * puff;`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.name = 'energy_plant_steam';
  m.renderOrder = 2;
  m.matrixAutoUpdate = false;
  return m;
}

const FRAG = /* glsl */ `
  int k = int(vK + 0.5);
  albedo = vColor;
  bool wall = abs(n.y) < 0.3;
  if (k == 1) {                                           // brick: running bond, mortar fades with distance, windows
    vec2 t2 = vec2(-n.z, n.x);
    float u = dot(vWorld.xz, t2);
    float c = floor(vWorld.y / 0.076);
    vec2 cell = vec2(floor(u / 0.23 + 0.5 * mod(c, 2.0)), c);
    albedo *= 0.86 + 0.22 * hash2(cell) + 0.06 * vnoise(vWorld.xz * 0.7 + vWorld.y * 0.5);
    float fy = fract(vWorld.y / 0.076), fu = fract(u / 0.23 + 0.5 * mod(c, 2.0));
    float aw = max(fwidth(vWorld.y / 0.076), fwidth(u / 0.23));
    float mortar = (1.0 - smoothstep(0.0, aw * 1.5 + 0.02, min(fy, 1.0 - fy) - 0.08)) * (1.0 - smoothstep(0.25, 0.6, aw));
    albedo = mix(albedo, vec3(0.42, 0.38, 0.33), mortar * 0.25 * float(wall));
    if (wall && vW.x > 0.0) {
      float bu = u / vW.x;
      float wu = abs(fract(bu) - 0.5) * 2.0;
      float inW = step(wu, vW.w) * step(vW.y, vWorld.y) * step(vWorld.y, vW.z);
      if (inW > 0.5) {
        float px = fract(bu) * vW.x, py = vWorld.y - vW.y;
        float mul = max(step(abs(fract(px / 0.62) - 0.5), 0.08), step(abs(fract(py / 0.55) - 0.5), 0.07));   // steel sash
        float lit = step(0.18, hash2(vec2(floor(bu), floor(py / 3.0) + 7.0)));
        albedo = mix(uGlass * (0.85 + 0.3 * vnoise(vWorld.xz * 2.0 + vWorld.y)), uMull, mul);
        emissive += vec3(1.0, 0.9, 0.72) * 0.5 * lit * (1.0 - mul * 0.8) * uNight;   // the plant runs all night
        shadeK = 1.0;
      } else {
        // header and sill in cast stone just above and below each opening
        float hd = step(wu, vW.w + 0.06) * (step(vW.z, vWorld.y) * step(vWorld.y, vW.z + 0.35) + step(vW.y - 0.25, vWorld.y) * step(vWorld.y, vW.y));
        albedo = mix(albedo, uStone, hd);
      }
    }
  } else if (k == 2) {                                    // cast stone
    albedo *= 0.92 + 0.12 * vnoise(vWorld.xz * 1.3 + vWorld.y * 2.0);
  } else if (k == 3) {                                    // slate: courses down the slope, staggered tiles
    float c = floor(vWorld.y / 0.14);
    float u = floor(vWorld.z / 0.32 + 0.5 * mod(c, 2.0));
    albedo *= 0.8 + 0.3 * hash2(vec2(u, c)) + 0.06 * vnoise(vWorld.xz * 0.4);
    float fy = fract(vWorld.y / 0.14);
    albedo *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.12, fy)) * (1.0 - smoothstep(0.2, 0.5, fwidth(vWorld.y / 0.14)));
  } else if (k == 4) {                                    // galvanised / painted metal
    albedo *= 0.9 + 0.12 * vnoise(vWorld.xz * 0.9 + vWorld.y * 1.7);
  } else if (k == 5) {                                    // FRP panels: ribs every 0.6 m
    float u = wall ? dot(vWorld.xz, vec2(-n.z, n.x)) : atan(vWorld.z, vWorld.x) * 20.0;
    albedo *= 0.93 + 0.08 * step(0.82, fract(u / 0.6)) + 0.04 * vnoise(vWorld.xz * 0.5);
  } else if (k == 6) {                                    // inlet louvres
    float f = fract(vWorld.y / 0.22);
    albedo *= mix(0.45, 1.05, smoothstep(0.1, 0.8, f));
  } else if (k == 7 || k == 13) {                         // the stack: brick, iron bands, soot toward the top
    vec3 lp = vWorld - uS;
    float ang = atan(lp.z, lp.x);
    float c = floor(lp.y / 0.076);
    float u = ang * 2.2 / 0.23 + 0.5 * mod(c, 2.0);
    albedo *= 0.86 + 0.2 * hash2(vec2(floor(u), c)) + 0.07 * vnoise(vec2(ang * 9.0, lp.y * 0.8));
    float soot = smoothstep(36.0, 54.0, lp.y) * (0.75 + 0.25 * vnoise(vec2(ang * 5.0, lp.y * 0.3)));
    albedo *= 1.0 - 0.42 * soot;
    if (k == 7) {
      // iron bands only on the upper half, closely spaced (Commons photo); plain brick below
      float d = abs(fract(lp.y / 1.7) - 0.5) * 1.7;
      float band = (1.0 - smoothstep(0.05, 0.05 + fwidth(lp.y) * 1.5, d)) * step(27.0, lp.y) * step(lp.y, 52.0);
      albedo = mix(albedo, vec3(0.05, 0.045, 0.04), band * 0.85);
    } else {
      float rib = step(0.55, fract(ang * 48.0 / 6.28318)) * step(53.6, lp.y) * step(lp.y, 55.0);
      albedo *= 1.0 - 0.35 * rib;
    }
  } else if (k == 8) {                                    // fan: dark well, grey blades turning
    vec2 d = vWorld.xz - vW.xy;
    float r = length(d) / vW.z;
    float a = atan(d.y, d.x) + uTime * mix(5.0, 8.0, vW.w);
    float blade = step(0.62, fract(a * (vW.w > 0.5 ? 4.0 : 6.0) / 6.28318)) * step(0.18, r) * step(r, 0.95);
    albedo = mix(vec3(0.02), vec3(0.32, 0.33, 0.34), max(blade, step(r, 0.16)));
  } else if (k == 9) {                                    // wall packs
    emissive += vec3(1.0, 0.9, 0.72) * 2.2 * uNight;
  } else if (k == 10) {                                   // roof membrane: weathered, ponding stains
    albedo *= 0.88 + 0.12 * vnoise(vWorld.xz * 0.35) - 0.08 * smoothstep(0.6, 0.9, vnoise(vWorld.xz * 0.12 + 40.0));
  } else if (k == 11) {                                   // roll-up / steel doors: horizontal ribs
    albedo *= 0.88 + 0.12 * step(0.5, fract(vWorld.y / 0.16));
  } else if (k == 12) {
    shadeK = 0.4;
  } else if (k == 14) {                                   // yard concrete: slab joints every 5 m, stains
    vec2 f = abs(fract(vWorld.xz / 5.0) - 0.5) * 5.0;
    float j = 1.0 - smoothstep(0.03, 0.03 + fwidth(vWorld.x) * 1.5, 2.5 - max(f.x, f.y));
    albedo *= (0.9 + 0.12 * vnoise(vWorld.xz * 0.6)) * (1.0 - 0.18 * smoothstep(0.62, 0.85, vnoise(vWorld.xz * 0.15 + 9.0))) * (1.0 - 0.3 * j);
  }`;
