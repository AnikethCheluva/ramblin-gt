// What stands round Hartsfield-Jackson, from the bake's `scenery` (tools/airport.py; OpenStreetMap contributors, ODbL): built by
// build.js, so it loads and goes with the airport. Nothing here is in the boot.
// - land(ctx, S, due, rest): a canvas over the woods and towns 3 km round the fence (red woods, green towns, blue the motorways and main
//   roads) that the ground shader paints with; { tex, box: Vector4(x0, z0, 1 / width, 1 / depth) }.
// - build(ctx, S, hAt): three instanced meshes: low trees (8 triangles each) in the woods and yards, the buildings outside the
//   airport as boxes, and the 40 tallest towers of downtown and Midtown at their true places 13-19 km north (drawn no further than
//   14 km, inside the far plane, see below). The skyline draws its own haze (a lighter one than the fog's, as on a clear day
//   from the airport), so it reads at that distance.
import * as THREE from 'three';

export async function land(ctx, S, due, rest) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [, r] of S.land) for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
  const N = ctx.lean ? 512 : 1024, kx = N / (x1 - x0), kz = N / (z1 - z0), cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  g.setTransform(kx, 0, 0, kz, -x0 * kx, -z0 * kz);
  g.globalCompositeOperation = 'lighter';   // woods and towns may overlap: both channels stay
  const path = (p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
  for (const [wood, r] of S.land) { g.fillStyle = wood ? '#ff0000' : '#00ff00'; path(r); g.closePath(); g.fill(); if (due()) await rest(); }
  g.strokeStyle = '#0000ff'; g.lineCap = g.lineJoin = 'round';
  for (const [w, p] of S.hwy) { g.lineWidth = Math.max(w, 1.4 / kx); path(p); g.stroke(); if (due()) await rest(); }
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = false;
  return { tex, box: new THREE.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) };
}

export async function build(ctx, S, hAt, due, rest) {
  const { look } = ctx, meshes = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();

  // ---------------------------------------------------------------- trees: a crown of eight faces, from the ground up
  {
    const r = 0.5, k = 0.42, P = [0, 0, 0, r, k, 0, 0, k, r, -r, k, 0, 0, k, -r, 0, 1, 0];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setIndex([0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1]);
    const ng = geo.toNonIndexed(); geo.dispose(); ng.computeVertexNormals();
    const T = S.trees, n = T.length / 3, greens = ['#4F7A33', '#39582D', '#56703A', '#3F5F2C', '#3B5230', '#5D7B3B', '#46663A', '#34502B'].map((h) => look.lin(h));
    const mesh = new THREE.InstancedMesh(ng, look.litMaterial({
      fragmentMain: 'albedo = vColor * (0.78 + 0.4 * vnoise(vWorld.xz * 0.45 + vWorld.y * 0.7));',
    }), n);
    for (let i = 0; i < n; i++) {
      const x = T[3 * i], z = T[3 * i + 1], v = T[3 * i + 2], h = 10 + (v % 4) * 2.2 + ((i * 7919) % 10) * 0.3, w = h * (0.5 + (v >> 2) * 0.12);
      q.setFromAxisAngle(up, (i * 2.399) % 6.283);
      m4.compose(p.set(x, hAt(x, z) - 0.3, z), q, s.set(w, h, w));
      mesh.setMatrixAt(i, m4);
      mesh.setColorAt(i, greens[(v + i) % greens.length]);
      if ((i & 1023) === 0 && due()) await rest();
    }
    mesh.name = 'airport:trees';
    meshes.push(mesh);
  }
  if (due()) await rest();

  // ---------------------------------------------------------------- boxes: the buildings outside, and the skyline
  const box = () => {   // a 1 m box standing on y 0, no bottom
    const b = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), idx = b.index.array, keep = [];
    for (let i = 0; i < idx.length; i += 6) if (i !== 18) for (let j = 0; j < 6; j++) keep.push(idx[i + j]);   // faces +x -x +y -y +z -z
    b.setIndex(keep);
    return b;
  };
  const place = (mesh, A, i, at) => {   // [cx, cz, along, across, yaw, y0, h] at A[at]
    const [cx, cz, w, d, yaw, y0, h] = A.slice(at, at + 7);
    q.setFromAxisAngle(up, Math.PI / 2 - yaw);
    m4.compose(p.set(cx, y0, cz), q, s.set(w, h, d));
    mesh.setMatrixAt(i, m4);
  };
  {
    // houses (brick, siding), shops and offices, warehouses and hangars, parking decks
    const B = S.boxes, n = B.length / 8, cols = [['#B9A48C', '#A8705A', '#C9BEA8', '#9C8A78'], ['#BDB6A8', '#C8C2B4', '#A9A49A'], ['#C4C0B6', '#B5B8BA', '#D0CCC2'], ['#B8B2A6']];
    const geo = box(), kind = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    geo.setAttribute('aK', kind);
    const mesh = new THREE.InstancedMesh(geo, look.litMaterial({
      vertexPars: 'attribute float aK; varying float vK; varying float vY0;',
      vertexMain: 'vK = aK; vY0 = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).y;',
      fragmentPars: 'varying float vK; varying float vY0;',
      fragmentMain: `{
  float h = vWorld.y - vY0, fh = max(fwidth(h), 0.01);
  vec2 xz = vWorld.xz;
  float along = abs(n.x) > abs(n.z) ? xz.y : xz.x;
  if (n.y > 0.6) albedo = vK < 0.5 ? vec3(0.17, 0.15, 0.14) : vK > 2.5 ? albedo * 0.55 : vec3(0.52, 0.52, 0.5);
  else {
    float fl = vK < 0.5 ? 2.9 : 3.6, win = step(0.9, h) * smoothstep(0.32, 0.36, fract(h / fl)) * (1.0 - smoothstep(0.72, 0.76, fract(h / fl)))
      * smoothstep(0.2, 0.26, fract(along / 3.0)) * (1.0 - smoothstep(0.74, 0.8, fract(along / 3.0)));
    if (vK > 2.5) albedo *= 1.0 - 0.75 * step(0.4, fract(h / 3.2)) * step(fract(h / 3.2), 0.85);   // open deck floors
    else {
      albedo = mix(albedo, vec3(0.05, 0.06, 0.07), win * (vK > 1.5 ? 0.0 : 0.7));
      emissive = vec3(1.0, 0.72, 0.42) * win * (vK > 1.5 ? 0.0 : 0.55) * uNight * step(0.45, hash2(floor(vec2(along / 3.0, h / fl)) + floor(xz / 40.0)));
    }
  }
  }`,
    }), n);
    for (let i = 0; i < n; i++) {
      place(mesh, B, i, 8 * i);
      const k = B[8 * i + 7], set = cols[k];
      kind.array[i] = k;
      mesh.setColorAt(i, c.copy(look.lin(set[i % set.length])));
      if ((i & 511) === 0 && due()) await rest();
    }
    mesh.name = 'airport:boxes';
    meshes.push(mesh);
  }
  {
    const K = S.sky, n = K.length / 7, glass = ['#7D8E9C', '#8A97A0', '#6F7F8C', '#A3A9AA', '#93A0A6'].map((h) => look.lin(h));
    // Towers beyond the camera's 15 km far plane are drawn scaled about the eye to 14 km: the same picture, but not clipped
    // (from the south runways downtown is 15.1-15.5 km off, Midtown 17-19 km). Windows read the true place, so they hold still.
    const mesh = new THREE.InstancedMesh(box(), look.unlitMaterial({
      fog: false,
      vertexPars: 'varying vec3 vTrue;',
      vertexWorld: `vTrue = wp.xyz;
  { vec3 o = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    wp.xyz = cameraPosition + (wp.xyz - cameraPosition) * min(1.0, 14000.0 / max(length(o.xz - cameraPosition.xz), 1.0)); }`,
      fragmentPars: 'varying vec3 vTrue;',
      fragmentMain: `{
  float sun = n.y > 0.6 ? 1.0 : 0.62 + 0.38 * max(dot(n, uSunDir), 0.0);
  vec3 lit = albedo * sun * mix(uSunTint * 0.85, vec3(0.06, 0.08, 0.14), uNight);
  float win = step(0.6, hash2(floor(vTrue.xz / 6.0) + floor(vTrue.y / 4.0))) * (n.y > 0.6 ? 0.0 : 1.0);
  albedo = mix(lit, uHorizon, 0.56) + vec3(1.0, 0.78, 0.5) * win * 0.35 * uNight;
  }`,
    }), n);
    for (let i = 0; i < n; i++) { place(mesh, K, i, 7 * i); mesh.setColorAt(i, glass[i % glass.length]); }
    mesh.name = 'airport:skyline';
    mesh.userData.unculled = true;
    meshes.push(mesh);
  }
  for (const m of meshes) { m.computeBoundingSphere(); m.frustumCulled = !m.userData.unculled; }   // the skyline's true sphere lies past the far plane
  return meshes;
}
