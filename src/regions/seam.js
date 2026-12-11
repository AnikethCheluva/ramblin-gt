// Streets over a region's edge. outer_roads.js lays their outer part after the campus pack, which has them simpler than the
// region's own: another line by a metre or two, another width. So the region takes the campus' version IN metres in, and
// goes over to its own there: the widths come together as at any other joint (joinEnds in streets.js), the line over RUN m.
import { cutLine, lengthOf } from '../modules/streets.js';
import { inside } from './rects.js';

const IN = 25, RUN = 30, CAR = /^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|living_street)(_link)?$/;
const turned = (p) => { const o = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; };
// p starts outside R and ends in it: where it comes in for the last time, metres along.
function entry(p, R) {
  for (let i = p.length - 4, l = lengthOf(p); i >= 0; i -= 2) {
    const [ax, az, bx, bz] = p.slice(i, i + 4), d = Math.hypot(bx - ax, bz - az);
    l -= d;
    if (inside(R, ax, az)) continue;
    let a = 0, b = 1;
    for (let k = 0; k < 20; k++) { const m = (a + b) / 2; if (inside(R, ax + (bx - ax) * m, az + (bz - az) * m)) b = m; else a = m; }
    return l + d * b;
  }
}
// metres along p of its point nearest to (x, z)
function nearest(p, x, z) {
  let l = 0, best = Infinity, at = 0;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], d = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (d * d || 1))), e = Math.hypot(p[i] + dx * t - x, p[i + 1] + dz * t - z);
    if (e < best) { best = e; at = l + d * t; }
    l += d;
  }
  return at;
}

// roads: the region's, campus: the campus pack's, R: the region's rectangle.
// -> { roads, over: id -> the way that crosses the edge, for what drives on the map of both }
export function meetCampus(roads, campus, R) {
  const twin = new Map(campus.map((r) => [r.id, r])), over = new Map(), all = [];
  for (const r of roads) {
    const c = twin.get(r.id), ends = (p) => [inside(R, p[0], p[1]), inside(R, p[p.length - 2], p[p.length - 1])], [a, b] = ends(r.pts);
    if (!c || !CAR.test(r.kind)) { all.push(r); continue; }
    const [ca, cb] = ends(c.pts);
    if (a === b || ca !== a || cb !== b) {
      if (a || b || ca === cb) { all.push(r); continue; }
      const p = [...c.pts], i = ca ? 0 : p.length - 2, j = ca ? 0 : r.pts.length - 2;   // one that ends right on the edge: where the campus has it, from its own junction on
      p[i] = r.pts[j]; p[i + 1] = r.pts[j + 1]; all.push({ ...c, pts: p }); continue;
    }
    const way = a ? turned : (p) => [...p], P = way(r.pts), Q = way(c.pts), n = P.length, s = entry(P, R), t = entry(Q, R);
    const off = (d) => { const u = cutLine(P, s + d)[0].slice(-2), v = cutLine(Q, t + d)[0].slice(-2); return Math.hypot(u[0] - v[0], u[1] - v[1]); };
    if (c.width === r.width && c.lanes === r.lanes && off(0) < 0.5 && off(IN) < 0.5) { all.push(r); over.set(r.id, r); continue; }   // one and the same
    const whole = lengthOf(P) - s < IN + RUN / 2, line = cutLine(Q, whole ? nearest(Q, P[n - 2], P[n - 1]) : t + IN)[0], end = line.length - 2;
    if (whole) { line[end] = P[n - 2]; line[end + 1] = P[n - 1]; } else {
      const [near, far] = cutLine(cutLine(P, s + IN)[1], RUN), dx = line[end] - near[0], dz = line[end + 1] - near[1], rest = [];
      for (let i = 0, l = 0; i < near.length; i += 2) {
        if (i) l += Math.hypot(near[i] - near[i - 2], near[i + 1] - near[i - 1]);
        const f = Math.max(0, 1 - l / RUN);
        rest.push(near[i] + dx * f, near[i + 1] + dz * f);
      }
      all.push({ ...r, pts: way(rest.concat(far.slice(2))) });
    }
    const o = { ...c, id: `${r.id}~`, pts: way(line) };
    all.push(o); over.set(r.id, o);
  }
  return { roads: all, over };
}
