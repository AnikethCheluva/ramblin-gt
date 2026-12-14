"""Where the airliners at Hartsfield-Jackson may go: assets/airport/paths.json.gz (data only) for src/airport/sim.js.
   python3 tools/airport_paths.py [data/raw/airport/layout.json]
layout.json is the airport research step's file (OSM taxiways, gates and parking positions; FAA runway ends), game frame.
Writes, coordinates in metres to 0.1:
  rw     runways [{ref, a: [x, z, y] west end, b: east end, inner: 1 for the departure runways 8R/26L and 9L/27R,
         thr: [m, m] landing thresholds displaced from the ends, na, nb: the graph nodes at the ends}]
  nodes  the taxi graph's nodes [x0, z0, x1, z1, ...]: line ends, junctions and crossings, points closer than 3 m are one
  edges  [i, j, kind, ...], kind 0 taxiway, 1 runway; only the biggest connected piece is kept
  stands [[noseX, noseZ, yaw, room, node, footX, footZ, fit], ...]: where a parked aircraft's nose is, which way it faces (yaw:
         compass heading, 0 north, pi/2 east, as AGENTS.md), room to the next stand (m), the point on the taxilane straight
         behind the nose (foot, a graph node: push back to it, taxi from it), and fit: bit c set when class c parks there
         (sim.js LEN) with its wings clear of the neighbours, its tail clear of the taxilane and nothing inside a building
  holds  [[x, z, runway, end (0 west, 1 east), node], ...]: holding points beside the runways
Python 3.9, standard library only."""
import gzip, json, math, sys
from collections import defaultdict

SNAP = 3.0
L = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "data/raw/airport/layout.json"))
pairs = lambda f: list(zip(f[0::2], f[1::2]))
r1 = lambda v: round(v, 1)

lines = [(0, pairs(t["line"])) for t in L["taxiways"] if len(t["line"]) >= 4]
lines += [(1, [tuple(r["west_end"]), tuple(r["east_end"])]) for r in L["runways"]]
segs = [(li, i, p[i], p[i + 1]) for li, (k, p) in enumerate(lines) for i in range(len(p) - 1)]
cuts = defaultdict(list)                 # segment index -> [t along it]

# segments by 100 m cells
cells = defaultdict(list)
for s, (_, _, a, b) in enumerate(segs):
    for cx in range(int(min(a[0], b[0]) // 100), int(max(a[0], b[0]) // 100) + 1):
        for cz in range(int(min(a[1], b[1]) // 100), int(max(a[1], b[1]) // 100) + 1):
            cells[(cx, cz)].append(s)


def near(p, r):
    out = set()
    for cx in range(int((p[0] - r) // 100), int((p[0] + r) // 100) + 1):
        for cz in range(int((p[1] - r) // 100), int((p[1] + r) // 100) + 1):
            out.update(cells.get((cx, cz), ()))
    return out


def foot(p, a, b):
    """-> (t, distance) of p's nearest point on a-b."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    n = dx * dx + dz * dz
    t = 0 if n == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / n))
    return t, math.hypot(a[0] + t * dx - p[0], a[1] + t * dz - p[1])


# stands: gates with their jet bridge, then the parking positions that are not at a gate. Their feet are cut into the taxilanes
# below, so that the graph has a node straight behind every nose.
LONG = {li for li, (k, p) in enumerate(lines) if k == 0 and sum(math.hypot(q[0] - o[0], q[1] - o[1]) for o, q in zip(p, p[1:])) > 150}


def lane(p):
    """The nearest point on a long taxiway at least 15 m away -> (x, z, distance, segment, t)."""
    best = None
    for n, (li, _, a, b) in enumerate(segs):
        if li in LONG:
            t, d = foot(p, a, b)
            if d >= 15 and (best is None or d < best[2]):
                best = (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), d, n, t)
    return best


def behind(p, dx, dz):
    """The first long taxiway at least 15 m straight behind p, facing (dx, dz) -> (x, z, distance, segment, t)."""
    best = None
    for n, (li, _, a, b) in enumerate(segs):
        if li not in LONG:
            continue
        ex, ez = b[0] - a[0], b[1] - a[1]
        den = -dx * ez + dz * ex                                 # p + s * (-dx, -dz) = a + t * (b - a)
        if abs(den) < 1e-9:
            continue
        s = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den
        t = ((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / den
        if 0 <= t <= 1 and s >= 15 and (best is None or s < best[2]):
            best = (p[0] - dx * s, p[1] - dz * s, s, n, t)
    return best


# What a class needs (src/airport/airliners.js DIMS): length, span, wing root middle behind the nose, sweep (deg)
LEN, SPAN = [38.0, 46.0, 62.0, 36.2], [35.8, 37.0, 60.0, 24.9]
WING = [(0.39 * 38.0 + 3.05, 25), (0.38 * 46.0 + 3.5, 25), (0.38 * 62.0 + 5.75, 31), (0.42 * 36.2 + 2.1, 26.9)]
# buildings (and the flying club's hangar with its door apron) that no parked airliner may touch, by 100 m cells
keep_out = [pairs(b["ring"]) for b in L["buildings"] if b["bbox"][2] > -5200 and b["bbox"][0] < -300 and b["bbox"][3] > 12800 and b["bbox"][1] < 17600]
keep_out.append([(-3041, 13396), (-2917, 13396), (-2917, 13500), (-3041, 13500)])
bcells = defaultdict(list)
for ring in keep_out:
    xs, zs = [q[0] for q in ring], [q[1] for q in ring]
    for cx in range(int(min(xs) // 100), int(max(xs) // 100) + 1):
        for cz in range(int(min(zs) // 100), int(max(zs) // 100) + 1):
            bcells[(cx, cz)].append(ring)


def inside(p):
    for ring in bcells.get((int(p[0] // 100), int(p[1] // 100)), ()):
        c, j = False, len(ring) - 1
        for i in range(len(ring)):
            (xi, zi), (xj, zj) = ring[i], ring[j]
            if (zi > p[1]) != (zj > p[1]) and p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi:
                c = not c
            j = i
        if c:
            return True
    return False


def clear(nose, fx, fz, c):
    """Nothing of a class c airliner parked with its nose here, facing (fx, fz), inside a building."""
    pts = [(nose[0] - fx * d, nose[1] - fz * d) for d in range(0, int(LEN[c]) + 1, 2)]
    back, sweep = WING[c]
    for k in range(1, 11):
        w = SPAN[c] / 2 * k / 10
        b = back + math.tan(math.radians(sweep)) * w
        pts += [(nose[0] - fx * b - fz * w * sg, nose[1] - fz * b + fx * w * sg) for sg in (-1, 1)]
    return not any(inside(q) for q in pts)


cand = []
gates = [(g["x"], g["z"]) for g in L["gates"]]
for g in L["gates"]:
    jb = pairs(g.get("jet_bridge") or [])
    out = max(jb, key=lambda q: math.hypot(q[0] - g["x"], q[1] - g["z"])) if jb else None
    cand.append(((g["x"], g["z"]), out))
for x, z, _ in L["parking_positions"]:
    if min(math.hypot(x - a, z - b) for a, b in gates) > 30:
        cand.append(((x, z), None))
stands = []
for p, out in cand:
    f = lane(p)
    if not f:
        continue
    dx, dz = (p[0] - f[0]) / f[2], (p[1] - f[1]) / f[2]          # from the taxilane to the building: the nose's way
    nose = (out[0] + dx * 6 - dz * 2, out[1] + dz * 6 + dx * 2) if out and math.hypot(out[0] - p[0], out[1] - p[1]) > 4 else p
    f = behind(nose, dx, dz)                                     # the foot: on the taxilane straight behind the nose
    if not f or f[2] > 150 or not all(math.hypot(nose[0] - o[0][0], nose[1] - o[0][1]) > 25 for o in stands):   # (some gates are mapped twice)
        continue
    fit = [c for c in range(4) if f[2] >= LEN[c] + 20 and clear(nose, dx, dz, c)]   # (the tail 20 m clear of the taxilane)
    if fit:
        stands.append([nose, math.atan2(dx, -dz), f, fit])
for s in stands:
    s.append(min(math.hypot(s[0][0] - o[0][0], s[0][1] - o[0][1]) for o in stands if o is not s))
    s[3] = [c for c in s[3] if s[4] >= SPAN[c] + 3]          # side by side, the wings clear


def shape(s, c, back=0.0):
    """A class c airliner at stand s, `back` metres out of it towards the taxilane: [body, left wing, right wing] as segments."""
    fx, fz = math.sin(s[1]), -math.cos(s[1])
    n = (s[0][0] - fx * back, s[0][1] - fz * back)
    rb, sweep = WING[c]
    w, tb = SPAN[c] / 2, rb + math.tan(math.radians(sweep)) * SPAN[c] / 2
    root = (n[0] - fx * rb, n[1] - fz * rb)
    return [(n, (n[0] - fx * LEN[c], n[1] - fz * LEN[c]))] + [(root, (n[0] - fx * tb - fz * w * g, n[1] - fz * tb + fx * w * g)) for g in (-1, 1)]


def seg_gap(p, q):
    (a, b), (c, d) = p, q
    o = lambda u, v, w: (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])
    if o(a, b, c) * o(a, b, d) < 0 and o(c, d, a) * o(c, d, b) < 0:
        return 0
    return min(foot(a, c, d)[1], foot(b, c, d)[1], foot(c, a, b)[1], foot(d, a, b)[1])


def meets(s, c, o, oc):
    """A class c airliner taxiing into stand s (from its foot) comes within 3 m of a class oc one parked at stand o."""
    parked = shape(o, oc)
    for k in range(0, int(s[2][2] - LEN[c]) + 7, 6):
        if min(seg_gap(p, q) for p in shape(s, c, max(0, s[2][2] - LEN[c] - k)) for q in parked) < 3:
            return True
    return False


# Neighbours at an angle, or one in another's lead-in line: the bigger class goes, until no two can meet.
near_pairs = [(a, b) for i, a in enumerate(stands) for b in stands[i + 1:] if math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]) < a[2][2] + b[2][2] + 70]
changed = True
while changed:
    changed = False
    for a, b in near_pairs:
        for ca, cb in [(ca, cb) for ca in a[3] for cb in b[3]]:
            if meets(a, ca, b, cb) or meets(b, cb, a, ca):
                (a[3].remove(ca) if SPAN[ca] >= SPAN[cb] else b[3].remove(cb))
                changed = True
                break
stands = [s for s in stands if s[3]]
for s in stands:
    cuts[s[2][3]].append(s[2][4])
    s[3:] = [s[4], sum(1 << c for c in s[3])]

# crossings
seen = set()
for group in cells.values():
    for i in group:
        for j in group:
            if j <= i or (i, j) in seen:
                continue
            seen.add((i, j))
            li, si, a, b = segs[i]
            lj, sj, c, d = segs[j]
            if li == lj and abs(si - sj) <= 1:
                continue
            r = (b[0] - a[0], b[1] - a[1]); q = (d[0] - c[0], d[1] - c[1])
            den = r[0] * q[1] - r[1] * q[0]
            if abs(den) < 1e-9:
                continue
            t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den
            u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den
            if 0 <= t <= 1 and 0 <= u <= 1:
                cuts[i].append(t); cuts[j].append(u)
# line ends that stop on another line (T junctions)
for li, (k, p) in enumerate(lines):
    for e in (p[0], p[-1]):
        for s in near(e, SNAP):
            if segs[s][0] == li:
                continue
            t, dist = foot(e, segs[s][2], segs[s][3])
            if dist < SNAP:
                cuts[s].append(t)

# every point, then points closer than SNAP become one node
pts, chain = [], [None] * len(lines)     # chain[line] = point indices in order
by_line = defaultdict(list)
for s, (li, si, a, b) in enumerate(segs):
    by_line[li].append((si, s))
for li, (k, p) in enumerate(lines):
    seq = []
    for si, s in sorted(by_line[li]):
        a, b = segs[s][2], segs[s][3]
        for t in [0] + sorted(cuts[s]) + ([1] if si == len(p) - 2 else []):
            seq.append(len(pts)); pts.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
    chain[li] = seq
parent = list(range(len(pts)))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]; i = parent[i]
    return i


grid = defaultdict(list)
for i, p in enumerate(pts):
    grid[(int(p[0] // SNAP), int(p[1] // SNAP))].append(i)
for (gx, gz), group in grid.items():
    for i in group:
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for j in grid.get((gx + dx, gz + dz), ()):
                    if j > i and math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < SNAP:
                        parent[find(j)] = find(i)
members = defaultdict(list)
for i in range(len(pts)):
    members[find(i)].append(i)
edges = {}
for li, (k, p) in enumerate(lines):
    ids = [find(i) for i in chain[li]]
    for a, b in zip(ids, ids[1:]):
        if a != b:
            key = (min(a, b), max(a, b))
            edges[key] = min(edges.get(key, k), k)
# the biggest connected piece
adj = defaultdict(set)
for a, b in edges:
    adj[a].add(b); adj[b].add(a)
best, done = set(), set()
for start in adj:
    if start in done:
        continue
    piece, todo = {start}, [start]
    while todo:
        for n in adj[todo.pop()]:
            if n not in piece:
                piece.add(n); todo.append(n)
    done |= piece
    if len(piece) > len(best):
        best = piece
order = sorted(best)
index = {r: n for n, r in enumerate(order)}
node_xz = []
for r in order:
    m = members[r]
    node_xz.append((sum(pts[i][0] for i in m) / len(m), sum(pts[i][1] for i in m) / len(m)))
edge_list = sorted((index[a], index[b], k) for (a, b), k in edges.items() if a in index and b in index)


TAXI = {i for e in edge_list if e[2] == 0 for i in e[:2]}


def nearest_node(p, taxi_only=False):
    return min((i for i in range(len(node_xz)) if not taxi_only or i in TAXI), key=lambda i: math.hypot(node_xz[i][0] - p[0], node_xz[i][1] - p[1]))


# runways
ENDS = {t["ref"]: (t["x"], t["z"]) for t in L["thresholds_osm"]}
rw = []
for r in L["runways"]:
    a, b = r["west_end"], r["east_end"]
    ln = math.hypot(b[0] - a[0], b[1] - a[1])
    thr = []
    for e in (a, b):
        d = min((math.hypot(x - e[0], z - e[1]) for x, z in ENDS.values() if foot((x, z), a, b)[1] < 10), default=0)
        thr.append(r1(d) if 20 < d < 400 else 0)
    rw.append({"ref": r["ref"], "a": [r1(a[0]), r1(a[1]), r["west_end_gameY"]], "b": [r1(b[0]), r1(b[1]), r["east_end_gameY"]],
               "inner": 1 if r["ref"] in ("8R/26L", "9L/27R") else 0, "thr": thr, "na": nearest_node(a), "nb": nearest_node(b)})

stands = [[r1(s[0][0]), r1(s[0][1]), round(s[1], 4), r1(s[3]), nearest_node(s[2][:2], True), r1(s[2][0]), r1(s[2][1]), s[4]] for s in stands]

holds = []
for x, z in L["holding_positions"]:
    for n, r in enumerate(rw):
        a, b = r["a"], r["b"]
        ln = math.hypot(b[0] - a[0], b[1] - a[1])
        ux, uz = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
        s, d = (x - a[0]) * ux + (z - a[1]) * uz, abs(-(x - a[0]) * uz + (z - a[1]) * ux)
        if 20 < d < 150 and -100 < s < ln + 100:
            holds.append([r1(x), r1(z), n, 0 if s < ln / 2 else 1, nearest_node((x, z), True)])

out = {"rw": rw, "nodes": [r1(v) for p in node_xz for v in p], "edges": [v for e in edge_list for v in e], "stands": stands, "holds": holds}
text = json.dumps(out, separators=(",", ":"))
with gzip.open("assets/airport/paths.json.gz", "wb", 9) as f:
    f.write(text.encode())
print(f"nodes {len(node_xz)} of {len(members)}, edges {len(edge_list)}, stands {len(stands)}, holds {len(holds)}, "
      f"{len(text)} B, {len(gzip.compress(text.encode(), 9))} B gzip")
