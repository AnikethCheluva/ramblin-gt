#!/usr/bin/env python3
"""Bake Hartsfield-Jackson for the game: data/raw/airport/layout.json -> assets/airport/airport.bin.gz (gzipped JSON, data only).

    python3 tools/airport.py

layout.json is the research step's file (OpenStreetMap (c) contributors, ODbL; FAA runway ends; USGS 3DEP heights), already in the
game frame (+x east, +z south, metres from Tech Green; y = NAVD88 - 284.1). This keeps what src/airport/*.js draws and nothing else:
- ground: a 50 m grid over the airport and 500 m round it, from the 3DEP 500 m points; each runway level across its width and straight
  between its FAA end heights; flat pads at the MARTA door (y 26.2) and the flying club hangar door (y 18.9); fading to one height at
  the rim, where the far ground starts; Taxiway Victor in a trench where it passes under 8R/26L's west approach (73 m of floor
  9.1 m under the runway's west end, sides of 1:4);
- runways (ends, landing thresholds, stopways), taxiway lines with refs and widths, holding positions with their direction, aprons,
  roads, parking lots, gates with their jet-bridge lines;
- buildings inside the airport rectangle as rings with a kind, a base and a top (heights: tags, else the estimates of layout.md);
  round outlines are storage tanks (13 m on a 1.5 m berm); Concourse F and the International Terminal get a cambered roof;
  no names (nothing with a company name is drawn); the three small OSM hangars under the club hangar are dropped;
- the MARTA viaduct and tail tracks (rail heights) and the SkyTrain guideway;
- the curbs: every service road in the rectangle (not parking aisles); raised ones (layer >= 1 or a bridge) as decks with a top
  height per point, 6.5 m over the ground for layer 1 and 13 m for layer 3, ramping at 6.5 % to an end that meets a road on the
  ground; the Domestic Terminal's two curbs, which OpenStreetMap maps only as stubs, laid under their canopies (HOK: 8 lanes);
  the glazed footbridges from the terminals to their decks.
- the scenery round the fence (src/airport/scenery.js), 3 km out: woods, towns and main roads (layout.json's land, from an Overpass
  pull of natural=wood, landuse=forest|residential and motorway..primary roads); up to 8,000 trees on a jittered grid in the woods
  and yards, never on a road, a building, the aerodrome or under an approach; the buildings outside the rectangle as rectangles
  (oriented boxes with a height from tags, else by kind and size); the 40 tallest towers of the game's own downtown (data/world.json,
  data/downtown.json) for the skyline to the north.
- the field's lights by runway end from AirNav (FAA 5010): the approach-light system (ALSF-2, MALSR or MALS) and its length, the
  PAPI's side and place, touchdown-zone lights by runway; the ramp's light masts, 90 m off the concourses where the apron is.
- ramp paint from the stands of assets/airport/paths.json.gz (tools/airport_paths.py): lead-in lines, a stop bar per class, the red
  box round the nose; white service lanes 18-25 m off the concourses; signs with plain text: a runway holding sign on the pilot's left
  at each runway's holds, taxiway location signs where lettered taxiways meet.
Rings are flat [x0, z0, x1, z1, ...], not closed, positive signed area (AGENTS.md). Numbers are rounded to 0.1 m.
"""
import gzip, json, math, os, random, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'data/raw/airport/layout.json')
OUT = os.path.join(ROOT, 'assets/airport/airport.bin.gz')

RECT = [-5000, 12950, -500, 17450]                 # AIR_RECT (SPEC section 4)
G0X, G0Z, DX, N = -5500, 12450, 50, 111            # ground grid: 500 m past the rectangle on every side
FAR_Y = 20.0                                       # the far ground's height (the rim of the grid fades to it)
DOOR = (-4535.2, 14811, 26.2)                      # the MARTA station door
CLUB = (-3011, 13416, -2947, 13455)                # the flying club hangar footprint; its door (-2979, 13454.4) at y 18.9
CLUB_Y = 18.9
DECK_H = {1: 6.5, 2: 9.75, 3: 13.0}               # a raised road's top over the ground by its layer
RAMP = 0.065                                       # ... and the grade of its ramp down to the road on the ground
SKY_Y = 25.0                                       # downtown and Midtown stand about this high (1,000-1,050 ft)
CURBS = [   # the Domestic Terminal's curbs: [x0, x1, inner roadway z, outer roadway z, roadway width, walk from z, to z] (canopies
    # w737702225/6 over them; the South deck's face is at z 14912.5, so its lanes are a little narrower)
    (-4545, -4215, 14709.8, 14692.4, 14.4, 14724, 14681),
    (-4545, -4215, 14889.3, 14904.9, 13.6, 14879, 14912),
]
FOOT = [   # footbridges [x, z0, z1, floor over the ground]: North and South Terminal to the decks, the International Terminal to its deck
    (-4400, 14679, 14726, 7.0), (-4340, 14679, 14726, 7.0), (-4280, 14679, 14726, 7.0),
    (-4400, 14877, 14915, 7.0), (-4340, 14877, 14915, 7.0), (-4280, 14877, 14915, 7.0),
    (-1995, 14789, 14834, 13.0), (-1895, 14789, 14834, 13.0),
]


def r1(v):
    return round(v, 1)


def flat(pts):
    return [r1(v) for v in pts]


def area(ring):
    n = len(ring) // 2
    return 0.5 * sum(ring[2 * i] * ring[2 * ((i + 1) % n) + 1] - ring[2 * ((i + 1) % n)] * ring[2 * i + 1] for i in range(n))


def ccw(ring):
    """Positive signed area, not closed, at least three corners; None for a sliver."""
    ring = list(ring)
    if len(ring) >= 4 and ring[0] == ring[-2] and ring[1] == ring[-1]:
        ring = ring[:-2]
    if len(ring) < 6 or abs(area(ring)) < 1:
        return None
    if area(ring) < 0:
        pts = [ring[i:i + 2] for i in range(0, len(ring), 2)][::-1]
        ring = [v for p in pts for v in p]
    return flat(ring)


def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# Taxiway Victor (OSM w211772865), the end-around taxiway: in a trench where it crosses under 8R/26L's west approach, 73 m of floor
# 9.1 m under the runway's west end, sides of 1:4, the floor rising 1.5 % each way from 100 m off the crossing until it meets the ground
VICTOR = [-4005, 14312, -4079, 14262, -4090, 14256, -4100, 14254, -4188, 14254, -4201, 14251, -4215, 14242, -4222, 14233, -4252, 14182,
          -4258, 14168, -4260, 14152, -4259, 14117, -4256, 14103, -4252, 14092, -4213, 14040, -4199, 14030, -4184, 14024, -4169, 14022,
          -3907, 14021, -3884, 14015, -3870, 14007, -3856, 13996, -3837, 13978, -3824, 13968]
VICTOR_CROSS = (-4259, 14139.0)
VICTOR_DEPTH, VICTOR_HALF, VICTOR_GRADE = 9.1, 36.5, 0.015
# Storage tanks: round outlines (12 corners or more, radius 5-20 m, within 15 %) become 13 m tanks with a cone cap on a 1.5 m berm
TANK_H, TANK_BERM = 13.0, 1.5


def ground(L):
    """Heights on the 50 m grid, row by row (z), as the game's makeTerrain reads them."""
    pts = L['ground']['elev_3dep_grid']['pts']
    xs = sorted({p[0] for p in pts}); zs = sorted({p[1] for p in pts})
    E = {(p[0], p[1]): p[2] for p in pts}
    for k, v in list(E.items()):   # gaps: the mean of the neighbours that have one
        if v is None or (isinstance(v, str)):
            try:
                E[k] = float(v)
                continue
            except (TypeError, ValueError):
                pass
            near = [E.get((k[0] + a, k[1] + b)) for a, b in ((500, 0), (-500, 0), (0, 500), (0, -500))]
            near = [float(n) for n in near if n is not None and not isinstance(n, str)]
            E[k] = sum(near) / len(near)
    E = {k: float(v) - 284.1 for k, v in E.items()}

    def base(x, z):   # bilinear over the 500 m points, held at the edges
        x = min(max(x, xs[0]), xs[-1]); z = min(max(z, zs[0]), zs[-1])
        i = min(len(xs) - 2, int((x - xs[0]) // 500)); j = min(len(zs) - 2, int((z - zs[0]) // 500))
        u = (x - xs[i]) / 500; v = (z - zs[j]) / 500
        a, b, c, d = E[(xs[i], zs[j])], E[(xs[i + 1], zs[j])], E[(xs[i], zs[j + 1])], E[(xs[i + 1], zs[j + 1])]
        return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v

    H = [[base(G0X + i * DX, G0Z + j * DX) for i in range(N)] for j in range(N)]
    # runways: level across, straight between the end heights, stopways at the end heights; 73 m to each side (whole cells), then 100 m of blend
    for r in L['runways']:
        (xw, zw), (xe, ze) = r['west_end'], r['east_end']
        yw, ye, zc = r['west_end_gameY'], r['east_end_gameY'], (zw + ze) / 2
        s = [p for st in r.get('stopways_osm') or [] for p in st[0::2]]
        x0, x1 = min([xw] + s), max([xe] + s)
        prof = lambda x: yw + (ye - yw) * min(1.0, max(0.0, (x - xw) / (xe - xw)))
        for j in range(N):
            for i in range(N):
                x, z = G0X + i * DX, G0Z + j * DX
                d = max(abs(z - zc) - 73, x0 - 60 - x, x - x1 - 60, 0)
                if d < 100:
                    w = 1 - smooth(0, 100, d)
                    H[j][i] += (prof(x) - H[j][i]) * w
    # the two pads (whole cells flat round them, then 100 m of blend)
    for j in range(N):
        for i in range(N):
            x, z = G0X + i * DX, G0Z + j * DX
            d = math.hypot(x - DOOR[0], z - DOOR[1]) - 90
            if d < 100:
                H[j][i] += (DOOR[2] - H[j][i]) * (1 - smooth(0, 100, d))
            d = max(CLUB[0] - x, x - CLUB[2], CLUB[1] - z, z - (CLUB[3] + 30), 0) - 50
            if d < 100:
                H[j][i] += (CLUB_Y - H[j][i]) * (1 - smooth(0, 100, d))
    # Victor's trench
    pts = [(VICTOR[i], VICTOR[i + 1]) for i in range(0, len(VICTOR), 2)]
    acc = [0.0]
    for a, b in zip(pts, pts[1:]):
        acc.append(acc[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    def along(x, z):   # (distance to the line, arc length at the nearest point)
        best = (1e18, 0.0)
        for k, (a, b) in enumerate(zip(pts, pts[1:])):
            dx, dz = b[0] - a[0], b[1] - a[1]
            l2 = dx * dx + dz * dz
            u = min(1, max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / l2))
            d = math.hypot(a[0] + u * dx - x, a[1] + u * dz - z)
            if d < best[0]:
                best = (d, acc[k] + u * math.sqrt(l2))
        return best
    sc = along(*VICTOR_CROSS)[1]
    y8r = next(r['west_end_gameY'] for r in L['runways'] if r['ref'] == '8R/26L')
    for j in range(N):
        for i in range(N):
            x, z = G0X + i * DX, G0Z + j * DX
            if not (-4500 < x < -3700 and 13850 < z < 14450):
                continue
            d, s = along(x, z)
            floor = y8r - VICTOR_DEPTH + max(0.0, abs(s - sc) - 100) * VICTOR_GRADE
            H[j][i] = min(H[j][i], floor + max(0.0, d - VICTOR_HALF) / 4)
    # the rim: from the rectangle out to the grid's edge the ground fades to FAR_Y
    for j in range(N):
        for i in range(N):
            x, z = G0X + i * DX, G0Z + j * DX
            d = max(RECT[0] - x, x - RECT[2], RECT[1] - z, z - RECT[3], 0)
            H[j][i] += (FAR_Y - H[j][i]) * smooth(0, 450, d)
    return H


def height_at(H, x, z):
    """The game's heightAt (core/terrain.js): cell split into (a, c, b) and (b, c, d)."""
    fx = min(max((x - G0X) / DX, 0), N - 1.0001); fz = min(max((z - G0Z) / DX, 0), N - 1.0001)
    i, j = int(fx), int(fz); u, v = fx - i, fz - j
    h00, h10, h01, h11 = H[j][i], H[j][i + 1], H[j + 1][i], H[j + 1][i + 1]
    if u + v <= 1:
        return h00 + (h10 - h00) * u + (h01 - h00) * v
    return h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v)


def inside(x, z, m=0):
    return RECT[0] - m <= x <= RECT[2] + m and RECT[1] - m <= z <= RECT[3] + m


# Kinds (src/airport/build.js reads the same numbers): 0 plain, 1 concourse, 2 Concourse E, 3 glass hall, 4 hangar, 5 parking deck,
# 6 cargo / warehouse, 7 house, 8 the tower, 9 canopy roof, 10 the club hangar, 18 precast (the Domestic Terminal), 19 storage tank
HEIGHTS = {  # OSM id -> (kind, height above the pad); layout.md estimates (no height tags in OSM but the tower's)
    'w24445333': (1, 14), 'w24445165': (1, 14), 'w24445168': (1, 14), 'w24445167': (1, 14), 'w24445166': (1, 14),
    'w1375871784': (1, 14), 'w1375871788': (1, 14), 'w24445175': (2, 20), 'w169784353': (3, 20), 'w328278997': (3, 28),
    'r10189710': (18, 25), 'w44488347': (18, 20), 'w44488346': (18, 20), 'w277644650': (4, 30),
}
HUBS = {  # concourse -> z range of the hub, 3 m over the arm with a clerestory (layout.md)
    'w24445333': (14770, 14850), 'w24445165': (14780, 14830), 'w24445168': (14790, 14840), 'w24445167': (14785, 14845),
    'w24445166': (14790, 14840),
}
VAULTS = {'w169784353': 5.0, 'w328278997': 6.0}   # cambered roofs (their rise, m): Concourse F and the International Terminal
CANOPIES = {'w737702225': (16.5, 22.5), 'w737702226': (15.5, 21.5)}   # (bottom, top) above the pad: the two curb canopies
SKIP = {'w264678569', 'w865161773', 'w279206949'}   # a duplicate of the Domestic Terminal, the underground mall, College Park station (below ground)


def building(b, H):
    t = b.get('tags') or {}
    oid, ring = b['osm'], ccw(b['ring'])
    if ring is None or oid in SKIP or t.get('building') == 'bridge' or t.get('tunnel') == 'yes':
        return None
    cx = sum(ring[0::2]) / (len(ring) // 2); cz = sum(ring[1::2]) / (len(ring) // 2)
    if not inside(cx, cz):
        return None
    if CLUB[0] - 1 <= cx <= CLUB[2] + 1 and CLUB[1] - 1 <= cz <= CLUB[3] + 1:
        return None   # the three small hangars: the club hangar stands there
    a = abs(area(ring))
    lv = t.get('building:levels')
    try:
        lv = float(lv) if lv else None
    except ValueError:
        lv = None
    bottom = 0
    if oid in HEIGHTS:
        kind, h = HEIGHTS[oid]
    elif oid in CANOPIES:
        kind, (bottom, h) = 9, CANOPIES[oid]
    elif t.get('aeroway') == 'tower':
        kind, h = 8, float(t.get('height', 121))
    elif t.get('building') == 'roof':
        kind, bottom, h = 9, 5, 6
    elif t.get('amenity') == 'parking' or t.get('building') == 'parking':
        kind, h = 5, (lv or 4) * 3.2 + 1.2
    elif t.get('aeroway') == 'hangar':
        kind, h = 4, 32 if a > 10000 else 14
    elif t.get('aeroway') == 'terminal' or t.get('building') in ('warehouse', 'industrial'):
        kind, h = 6, 14 if a > 3000 else 9
    elif t.get('building') in ('house', 'terrace', 'static_caravan', 'apartments', 'residential'):
        kind, h = 7, 11 if t.get('building') == 'apartments' else 7
    else:
        kind, h = 0, lv * 3.6 + 1 if lv else 12 if a > 5000 else 9 if a > 1000 else 6
    n = len(ring) // 2
    tank = None
    if kind in (0, 6) and n >= 12:   # a storage tank: a round outline
        cx2, cz2 = sum(ring[0::2]) / n, sum(ring[1::2]) / n
        rs = [math.hypot(ring[2 * i] - cx2, ring[2 * i + 1] - cz2) for i in range(n)]
        if 5 <= min(rs) and max(rs) <= 20 and max(rs) < min(rs) * 1.15:
            kind, h, tank = 19, TANK_H, [r1(cx2), r1(cz2), r1(sum(rs) / n)]
    ys = sorted([height_at(H, ring[2 * i], ring[2 * i + 1]) for i in range(n)]
                + [height_at(H, (ring[2 * i] + ring[2 * ((i + 1) % n)]) / 2, (ring[2 * i + 1] + ring[2 * ((i + 1) % n) + 1]) / 2) for i in range(n)])
    pad = ys[len(ys) // 2]
    out = {'k': kind, 'y0': r1(ys[0] - 0.4 if bottom == 0 else pad + bottom), 'y1': r1(pad + h), 'r': ring}
    if tank:
        out['tank'] = tank
        out['y1'] = r1(pad + TANK_BERM + h)
    if oid in VAULTS:   # the smallest rectangle round it, for a roof arched across its short way
        cx, cz, w, d, yaw = obox(ring)
        ux, uz, vx, vz = math.sin(yaw), -math.cos(yaw), math.cos(yaw), math.sin(yaw)
        out['vault'] = [r1(cx + su * ux * w / 2 + sv * vx * d / 2) if k == 0 else r1(cz + su * uz * w / 2 + sv * vz * d / 2)
                        for su, sv in ((1, 1), (-1, 1), (-1, -1), (1, -1)) for k in (0, 1)] + [VAULTS[oid]]
    if oid in HUBS:
        z0, z1 = HUBS[oid]
        xs = [ring[2 * i] for i in range(n) if z0 <= ring[2 * i + 1] <= z1]
        out['hub'] = [r1(min(xs)), z0, r1(max(xs)), z1, r1(pad + h + 3)]
    return out


# ---------------------------------------------------------------- the scenery round the fence (src/airport/scenery.js)
SCEN = [RECT[0] - 3000, RECT[1] - 3000, RECT[2] + 3000, RECT[3] + 3000]   # trees and boxes stay in here: 3 km round the rectangle
TREES = 8000                                       # at most this many trees, thinning out to 3 km from the fence
SKY_N = 40                                         # towers in the skyline
SKY_AT = (-2750, 14000, 17000)                     # downtown and Midtown, 12.6-16 km from the north airfield (scenery.js
                                                   # draws the ones past 14 km closer, inside the camera's 15 km)


def dp(p, eps):
    """Douglas-Peucker on [(x, z), ...]."""
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    dx, dz = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dz) or 1e-9
    d = [abs(dz * (q[0] - a[0]) - dx * (q[1] - a[1])) / n for q in p[1:-1]]
    i = max(range(len(d)), key=d.__getitem__)
    if d[i] <= eps:
        return [a, b]
    return dp(p[:i + 2], eps)[:-1] + dp(p[i + 1:], eps)


def pip(x, z, r):
    """Point in a flat ring."""
    c, n = False, len(r) // 2
    for i in range(n):
        ax, az, bx, bz = r[2 * i], r[2 * i + 1], r[2 * ((i + 1) % n)], r[2 * ((i + 1) % n) + 1]
        if (az > z) != (bz > z) and x < ax + (z - az) * (bx - ax) / (bz - az):
            c = not c
    return c


def obox(r):
    """The smallest rectangle round a flat ring: [cx, cz, along, across, yaw] (yaw: compass heading of its long side)."""
    pts = sorted({(r[i], r[i + 1]) for i in range(0, len(r), 2)})
    if len(pts) < 3:
        return None
    def half(ps):
        h = []
        for p in ps:
            while len(h) >= 2 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0:
                h.pop()
            h.append(p)
        return h
    hull = half(pts)[:-1] + half(pts[::-1])[:-1]
    best = None
    for i in range(len(hull)):
        (ax, az), (bx, bz) = hull[i], hull[(i + 1) % len(hull)]
        l = math.hypot(bx - ax, bz - az)
        if l < 1e-6:
            continue
        ux, uz = (bx - ax) / l, (bz - az) / l
        us = [p[0] * ux + p[1] * uz for p in hull]; vs = [-p[0] * uz + p[1] * ux for p in hull]
        a = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or a < best[0]:
            mu, mv = (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2
            best = (a, mu * ux - mv * uz, mu * uz + mv * ux, max(us) - min(us), max(vs) - min(vs), math.atan2(ux, -uz))
    _, cx, cz, w, d, yaw = best
    if d > w:
        w, d, yaw = d, w, yaw + math.pi / 2
    return [r1(cx), r1(cz), r1(w), r1(d), round(yaw, 3)]


def scenery(L, H, roads, decks, runways):
    """Woods and towns, main roads, trees, the buildings outside the rectangle as boxes, and the skyline."""
    land, hwy = [], []
    for e in L.get('land', []):
        if 'line' in e:
            if e.get('layer') and int(e['layer']) < 0:
                continue
            k = e['k']
            w = {'motorway': 16, 'trunk': 14, 'primary': 12}.get(k, 7)
            p = dp([(e['line'][i], e['line'][i + 1]) for i in range(0, len(e['line']), 2)], 4)
            hwy.append([w, [round(v) for q in p for v in q]])
            continue
        r = ccw([round(v) for v in e['ring']])   # (lay.py simplified it to 4 m)
        if r:
            land.append([1 if e['k'] == 'wood' else 0, r])
    # Where nothing grows: the aerodrome, roads (main ones and the airport's), and the buildings
    aero = L['aerodrome']['ring']
    C = 60
    block = {}
    def mark(x0, z0, x1, z1, item):
        for i in range(int(x0 // C), int(x1 // C) + 1):
            for j in range(int(z0 // C), int(z1 // C) + 1):
                block.setdefault((i, j), []).append(item)
    for w, p in hwy + [[r[0], r[1]] for r in roads] + [[d[0], [v for i in range(0, len(d[2]), 3) for v in d[2][i:i + 2]]] for d in decks]:
        for i in range(0, len(p) - 2, 2):
            ax, az, bx, bz = p[i], p[i + 1], p[i + 2], p[i + 3]
            m = w / 2 + 6
            mark(min(ax, bx) - m, min(az, bz) - m, max(ax, bx) + m, max(az, bz) + m, ('s', ax, az, bx, bz, m))
    boxes = []
    for b in L.get('out_buildings', []):
        r = ccw(b['ring'])
        if not r:
            continue
        o = obox(r)
        if not o or not (SCEN[0] < o[0] < SCEN[2] and SCEN[1] < o[1] < SCEN[3]):
            continue
        t = b['tags']; a = abs(area(r)); bt = t.get('building')
        try:
            h = float(str(t.get('height', '')).split()[0])
        except (ValueError, IndexError):
            h = None
        try:
            lv = float(t.get('building:levels') or 0)
        except ValueError:
            lv = 0
        house = bt in ('house', 'detached', 'residential', 'semidetached_house', 'terrace', 'bungalow') or (bt == 'yes' and a < 260)
        k = 0 if house else 3 if bt == 'parking' or t.get('amenity') == 'parking' else 2 if bt in ('warehouse', 'industrial', 'hangar') else 1
        h = h or (lv * 3.3 + 1.5 if lv else 7 if house else 14 if a > 8000 else 10 if a > 1500 else 7)
        boxes += o + [r1(height_at(H, o[0], o[1]) - 0.3), r1(h), k]
        xs, zs = r[0::2], r[1::2]
        mark(min(xs) - 3, min(zs) - 3, max(xs) + 3, max(zs) + 3, ('b', min(xs) - 3, min(zs) - 3, max(xs) + 3, max(zs) + 3))
    def free(x, z):
        if inside(x, z) and pip(x, z, aero):
            return False
        for r in runways:   # the runway protection zones: no trees under the approaches
            if abs(z - r['z']) < 200 and r['s0'] - 800 < x < r['s1'] + 800:
                return False
        for it in block.get((int(x // C), int(z // C)), ()):
            if it[0] == 'b':
                if it[1] <= x <= it[3] and it[2] <= z <= it[4]:
                    return False
            else:
                _, ax, az, bx, bz, m = it
                dx, dz = bx - ax, bz - az
                l2 = dx * dx + dz * dz or 1
                u = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / l2))
                if (ax + u * dx - x) ** 2 + (az + u * dz - z) ** 2 < m * m:
                    return False
        return True
    # Trees: on a jittered grid, 16 m in the woods and 32 m (half of them) in the towns' yards; TREES of them
    rnd = random.Random(1014)
    cand = []
    for wood, r in land:
        s = 16 if wood else 32
        xs, zs = r[0::2], r[1::2]
        x0, z0, x1, z1 = max(min(xs), SCEN[0]), max(min(zs), SCEN[1]), min(max(xs), SCEN[2]), min(max(zs), SCEN[3])
        x = x0
        while x < x1:
            z = z0
            while z < z1:
                px, pz = x + rnd.uniform(0, s), z + rnd.uniform(0, s)
                if (wood or rnd.random() < 0.5) and pip(px, pz, r) and free(px, pz):
                    d = max(RECT[0] - px, px - RECT[2], RECT[1] - pz, pz - RECT[3], 0)
                    if d <= 3000:   # the jitter may step past SCEN
                        cand.append((d, round(px), round(pz), rnd.randrange(8)))
                z += s
            x += s
    pick = random.Random(1015)   # keep odds about 1 / (d + 300): thick by the fence, thinning out to the ring's 3 km edge
    cand.sort(key=lambda c: pick.random() * (c[0] + 300))
    trees = [v for c in cand[:TREES] for v in c[1:]]
    # the skyline: the tallest towers of the game's own downtown and Midtown, at their true places (rings and heights in dm)
    seen, tall = set(), []
    for f in ('data/world.json', 'data/downtown.json'):
        for b in json.load(open(os.path.join(ROOT, f)))['buildings']:
            if b['id'] in seen or b.get('h', 0) < 900:
                continue
            seen.add(b['id'])
            o = obox([v / 10 for v in b['r']])
            if o and math.hypot(o[0] - SKY_AT[0], o[1] - SKY_AT[1]) < SKY_AT[2]:
                tall.append((b['h'] / 10, o))
    tall.sort(key=lambda t: -t[0])
    sky = [v for h, o in tall[:SKY_N] for v in o + [SKY_Y, r1(h)]]
    print(f'scenery: {len(land)} land rings, {len(hwy)} roads, {len(trees) // 3} trees of {len(cand)}, {len(boxes) // 8} boxes, '
          f'{len(sky) // 7} towers (tallest {tall[0][0]:.0f} m)')
    return {'box': SCEN, 'land': land, 'hwy': hwy, 'trees': trees, 'boxes': boxes, 'sky': sky}


# ---------------------------------------------------------------- the field's lights (AirNav KATL, from the FAA's 5010 data)
# Approach lights by landing end: 3 ALSF-2 (2,400 ft, sequenced flashers), 2 MALSR (1,400 ft of bars, RAIL flashers to 2,400 ft),
# 1 MALS (1,400 ft); PAPI: four boxes at 3.00 deg on the pilot's left (-1) or right (+1); touchdown-zone lights by runway.
ALS = {'8L': 3, '26R': 3, '9R': 3, '27L': 3, '10': 3, '28': 3, '8R': 2, '26L': 2, '9L': 1, '27R': 1}
ALS_LEN = {1: 426.7, 2: 731.5, 3: 731.5}
PAPI = {'8L': -1, '26R': -1, '8R': -1, '26L': -1, '9R': -1, '9L': 1, '27R': 1, '27L': 1, '10': 1, '28': 1}
PAPI_AT = 330.0                                    # from the landing threshold, by the aiming point
TDZ = {'8L/26R', '9R/27L', '10/28'}


def field_lights(H, runways, blds, aprons):
    """[threshold x, z, outward direction (-1 west, +1 east), type, length, y] for each end's approach lights; [first box x, z,
    side (z direction from the centre line), y, landing direction] for each PAPI; the ramp's light masts [x, z, y]."""
    als, papi = [], []
    for r in runways:
        a, b = r['ref'].split('/')
        r['tdz'] = 1 if r['ref'] in TDZ else 0
        for ref, t, out, y in ((a, r['t0'], -1, r['y0']), (b, r['t1'], 1, r['y1'])):
            k = ALS.get(ref, 0)
            if k:
                als.append([t, r['z'], out, k, ALS_LEN[k], r1(height_at(H, t, r['z']))])
            if ref in PAPI:
                land = -out                                # the landing direction along x
                side = PAPI[ref] * land                    # landing east (+x) the pilot's right is south (+z)
                x = t + land * PAPI_AT
                z = r['z'] + side * (r['w'] / 2 + 15)
                papi.append([r1(x), r1(z), side, r1(height_at(H, x, z)), land])
    # masts: 90 m off the concourses' long sides, every 150 m, where the apron is
    masts = []
    for bd in blds:
        if bd['k'] not in (1, 2):
            continue
        r = bd['r']
        for i in range(0, len(r), 2):
            ax, az, bx, bz = r[i], r[i + 1], r[(i + 2) % len(r)], r[(i + 3) % len(r)]
            l = math.hypot(bx - ax, bz - az)
            if l < 200:
                continue
            nx, nz = (bz - az) / l, -(bx - ax) / l       # outward for a counter-clockwise ring (x east, z south)
            for s in range(75, int(l) - 50, 150):
                x, z = ax + (bx - ax) * s / l + nx * 90, az + (bz - az) * s / l + nz * 90
                if any(pip(x, z, ap) for ap in aprons) and not any(pip(x, z, o['r']) for o in blds) \
                        and all(math.hypot(x - m[0], z - m[1]) > 100 for m in masts):
                    masts.append([r1(x), r1(z), r1(height_at(H, x, z))])
    print(f'lights: {len(als)} approach-light systems, {len(papi)} PAPIs, {len(masts)} masts')
    return als, papi, masts


# ---------------------------------------------------------------- ramp paint and signs
PATHS = os.path.join(ROOT, 'assets/airport/paths.json.gz')   # tools/airport_paths.py: the stands
STAND_LEN = [38.0, 46.0, 62.0, 36.2]               # the classes' lengths (sim.js LEN), largest stops at the nose


def ramp(runways, taxi, holds, blds, aprons):
    """Paint: [colour (0 yellow, 1 white, 2 red), half width, [x, z, ...]] lines: each stand's yellow lead-in from its taxilane,
    a white stop bar per class that parks there, a red box round the nose (the equipment restraint line); a white service lane
    along the concourses 18-25 m off their walls. Signs: [x, z, yaw (compass, the way the face looks), kind (0 runway holding,
    red; 1 taxiway location, black and yellow), text]."""
    P = json.loads(gzip.decompress(open(PATHS, 'rb').read()))
    paint = []
    for nx, nz, yaw, room, node, fx, fz, fit in P['stands']:
        ux, uz = math.sin(yaw), -math.cos(yaw)           # the way the aircraft faces (compass yaw: 0 north = -z)
        l = math.hypot(nx - fx, nz - fz)
        if l < 5:
            continue
        paint.append([0, 0.15, [r1(fx), r1(fz), r1(nx), r1(nz)]])
        px, pz = -uz, ux
        cls = sorted((c for c in range(4) if fit >> c & 1), key=lambda c: -STAND_LEN[c])
        for k, c in enumerate(cls):                     # bars across the lead-in, 2 m apart back from the nose
            bx, bz = nx - ux * 2 * k, nz - uz * 2 * k
            paint.append([1, 0.2, [r1(bx - px * 2.5), r1(bz - pz * 2.5), r1(bx + px * 2.5), r1(bz + pz * 2.5)]])
        box = [(-6, -5), (6, -5), (6, 5), (-6, 5), (-6, -5)]   # (across, along) from the nose
        paint.append([2, 0.15, [r1(v) for a, b in box for v in (nx + px * a + ux * b, nz + pz * a + uz * b)]])
    # the service lane: solid edges at 18 and 25 m off each long concourse wall, a dashed line between, only on the apron
    def on_apron(x, z):
        return any(pip(x, z, ap) for ap in aprons) and not any(pip(x, z, o['r']) for o in blds)
    for bd in blds:
        if bd['k'] not in (1, 2):
            continue
        r = bd['r']
        for i in range(0, len(r), 2):
            ax, az, bx, bz = r[i], r[i + 1], r[(i + 2) % len(r)], r[(i + 3) % len(r)]
            l = math.hypot(bx - ax, bz - az)
            if l < 150:
                continue
            ex, ez, ox, oz = (bx - ax) / l, (bz - az) / l, (bz - az) / l, -(bx - ax) / l
            for off, dash in ((18, 0), (21.5, 1), (25, 0)):
                run = []
                for s in range(10, int(l) - 10, 6):
                    x, z = ax + ex * s + ox * off, az + ez * s + oz * off
                    if dash:
                        if (s // 6) % 2 == 0 and on_apron(x, z):
                            paint.append([1, 0.12, [r1(x), r1(z), r1(x + ex * 3), r1(z + ez * 3)]])
                        continue
                    if on_apron(x, z):
                        run += [r1(x), r1(z)]
                        continue
                    if len(run) >= 4:
                        paint.append([1, 0.15, run])
                    run = []
                if len(run) >= 4:
                    paint.append([1, 0.15, run])
    # signs: a red holding sign on the pilot's left at each runway holding position (75-130 m off the centre line; OSM's other
    # holds are apron and ILS holds, which carry no runway sign), and taxiway location signs where lettered taxiways meet. Each
    # stands on the grass: the first spot along the hold line (or across the taxiway) clear of every runway, taxiway and apron.
    tsegs = [(w / 2, p[i], p[i + 1], p[i + 2], p[i + 3]) for _, w, p in taxi for i in range(0, len(p) - 2, 2)]

    def segd(x, z, ax, az, bx, bz):
        dx, dz = bx - ax, bz - az
        l2 = dx * dx + dz * dz or 1
        u = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / l2))
        return math.hypot(ax + u * dx - x, az + u * dz - z)

    def clear(x, z):
        return (inside(x, z)
                and not any(r['s0'] - 30 < x < r['s1'] + 30 and abs(z - r['z']) < r['w'] / 2 + 30 for r in runways)
                and not any(segd(x, z, ax, az, bx, bz) < hw + 11 for hw, ax, az, bx, bz in tsegs)   # off the 7.5 m shoulders
                and not any(pip(x, z, ap) for ap in aprons))

    def spot(x, z, lx, lz, offs):   # the first clear spot at these offsets to the left, else to the right
        for side in (1, -1):
            for o in offs:
                if clear(x + lx * o * side, z + lz * o * side):
                    return x + lx * o * side, z + lz * o * side
        return None
    signs = []
    for x, z, a in holds:
        r = min(runways, key=lambda q: abs(q['z'] - z))
        if not (75 <= abs(r['z'] - z) <= 130 and r['s0'] - 60 < x < r['s1'] + 60):
            continue
        mx, mz = math.cos(a), math.sin(a)                # along the taxiway, turned toward the runway
        if mz * (r['z'] - z) < 0:
            mx, mz = -mx, -mz
        if abs(mz) < 0.3:                                # a hold on a bend along the runway: face straight at it
            mx, mz = 0, (1 if r['z'] > z else -1)
        lx, lz = mz, -mx                                 # the pilot's left
        w, e = r['ref'].split('/')
        text = f'{w}-{e}' if r['z'] < z else f'{e}-{w}'  # heading north the west end is on the left
        if any(s[4] == text and math.hypot(s[0] - x, s[1] - z) < 60 for s in signs):   # holds mapped twice, or side by side
            continue
        at = spot(x - mx * 3, z - mz * 3, lx, lz, range(18, 65, 4))
        if at:
            signs.append([r1(at[0]), r1(at[1]), round(math.atan2(-mx, mz), 3), 0, text])
    # location signs on the lettered taxiways, 40-120 m from where another one meets them, at most one per letter in 250 m
    C = 60
    grid = {}
    for ref, w, p in taxi:
        for i in range(0, len(p), 2):
            grid.setdefault((int(p[i] // C), int(p[i + 1] // C)), []).append((p[i], p[i + 1], ref))
    for ref, w, p in taxi:
        if not re.fullmatch(r'[A-Z][0-9]{0,2}', ref or '') or len(p) < 4:   # a letter and up to two digits (not 'West' ramps)
            continue
        for end in (0, len(p) - 2):
            x, z = p[end], p[end + 1]
            meet = any(o[2] and o[2] != ref and math.hypot(o[0] - x, o[1] - z) < 3
                       for i in (-1, 0, 1) for j in (-1, 0, 1) for o in grid.get((int(x // C) + i, int(z // C) + j), ()))
            if not meet:
                continue
            nx2, nz2 = (p[2], p[3]) if end == 0 else (p[-4], p[-3])   # into the taxiway
            l = math.hypot(nx2 - x, nz2 - z)
            if l < 30:
                continue
            mx, mz = (nx2 - x) / l, (nz2 - z) / l
            lx, lz = mz, -mx
            at = None
            for d in sorted({min(v, l - 5) for v in (40, 80, 120)}):
                if not at:
                    at = spot(x + mx * d, z + mz * d, lx, lz, range(int(w / 2 + 12), int(w / 2 + 44), 4))
            if not at or any((s[4] == ref and math.hypot(s[0] - at[0], s[1] - at[1]) < 250) or math.hypot(s[0] - at[0], s[1] - at[1]) < 20 for s in signs):
                continue
            signs.append([r1(at[0]), r1(at[1]), round(math.atan2(-mx, mz), 3), 1, ref])
    print(f'ramp: {len(paint)} painted lines, {sum(1 for s in signs if s[3] == 0)} holding signs, {sum(1 for s in signs if s[3] == 1)} location signs')
    return paint, signs


def main():
    L = json.load(open(SRC))
    H = ground(L)
    runways = []
    th = {t['ref']: t for t in L['thresholds_osm']}
    for r in L['runways']:
        (xw, zw), (xe, ze) = r['west_end'], r['east_end']
        a, b = r['ref'].split('/')
        s = [p for st in r.get('stopways_osm') or [] for p in st[0::2]]
        land_e = th[b]['x'] if b in th and th[b]['x'] < xe - 20 else xe   # 27R: landing threshold displaced 500 ft
        runways.append({'ref': r['ref'], 'x0': r1(xw), 'x1': r1(xe), 'z': r1((zw + ze) / 2), 'y0': r['west_end_gameY'], 'y1': r['east_end_gameY'],
                        'w': r['width_m'], 't0': r1(xw), 't1': r1(land_e), 's0': r1(min([xw] + s)), 's1': r1(max([xe] + s))})
    taxi = [[t['ref'] or '', 15 if t['kind'] == 'taxilane' else 23, flat(t['line'])] for t in L['taxiways']
            if any(inside(t['line'][i], t['line'][i + 1]) for i in range(0, len(t['line']), 2))]
    segs = [(t[2][i], t[2][i + 1], t[2][i + 2], t[2][i + 3]) for t in taxi for i in range(0, len(t[2]) - 2, 2)]

    def heading(x, z):   # direction of the nearest taxiway segment
        best, ang = 1e18, 0.0
        for ax, az, bx, bz in segs:
            dx, dz = bx - ax, bz - az
            l2 = dx * dx + dz * dz or 1
            u = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / l2))
            d = (ax + u * dx - x) ** 2 + (az + u * dz - z) ** 2
            if d < best:
                best, ang = d, math.atan2(dz, dx)
        return round(ang, 3)
    holds = [[r1(x), r1(z), heading(x, z)] for x, z in L['holding_positions'] if inside(x, z)]
    gates = [[g['ref'], r1(g['x']), r1(g['z']), flat(g['jet_bridge'] or [])] for g in L['gates']]
    blds = [o for o in (building(b, H) for b in L['buildings']) if o]
    blds.append({'k': 10, 'y0': CLUB_Y - 0.4, 'y1': CLUB_Y + 9, 'r': ccw([CLUB[0], CLUB[1], CLUB[2], CLUB[1], CLUB[2], CLUB[3], CLUB[0], CLUB[3]])})

    def rail_y(x, z):   # MARTA rail top: up out of the ground north of z 13960, on the viaduct at 34 m from z 14250
        g = height_at(H, x, z)
        return r1(g + (34 - g) * smooth(13960, 14250, z))
    marta = []
    for t in L['marta']['tracks_main']:
        tg = t['tags']
        if tg.get('bridge') != 'yes':
            continue
        p = t['line']
        marta.append([v for i in range(0, len(p), 2) for v in (r1(p[i]), r1(p[i + 1]), rail_y(p[i], p[i + 1]))])
    sky = []
    for t in L['skytrain']['lines']:
        p = t['line']
        if not any(p[i] > RECT[0] - 300 for i in range(0, len(p), 2)):
            continue
        sky.append([v for i in range(0, len(p), 2) for v in (r1(p[i]), r1(p[i + 1]), r1(max(height_at(H, p[i], p[i + 1]) + 11, 36 if p[i] > -4720 else 0)))])

    def width(r):
        try:
            n = int(str(r.get('lanes') or '').split(';')[0])
        except ValueError:
            n = 0
        k = r['kind']
        if n:
            return round(n * 3.6 + (3 if k.startswith('motorway') or k.startswith('primary') else 1.5), 1)
        return {'motorway': 15, 'motorway_link': 7, 'primary': 13, 'primary_link': 7, 'secondary': 11, 'secondary_link': 6,
                'tertiary': 9, 'tertiary_link': 6}.get(k, 6)
    def lanes(r):
        try:
            return int(str(r.get('lanes') or '').split(';')[0])
        except ValueError:
            return 0
    # Roads on the ground: [width, line, lanes]. Raised ones (layer >= 1 or a bridge) are decks: [width, layer, [x, z, top y, ...]],
    # the top DECK_H over the ground under it, ramping at 6.5 % down to an end that meets a road on the ground (lay.py 'ends').
    roads, decks = [], []
    for r in L['roads']:
        p = r['line']
        lay = int(r.get('layer') or 0)
        if r.get('tunnel') == 'yes' or lay < 0 or not any(inside(p[i], p[i + 1], 300) for i in range(0, len(p), 2)):
            continue
        if 'ends' not in r:
            roads.append([width(r), flat(p), lanes(r)])
            continue
        hd = DECK_H.get(min(max(lay, 1), 3))
        pts = [(p[i], p[i + 1]) for i in range(0, len(p), 2)]
        s = [0.0]
        for a, b in zip(pts, pts[1:]):
            s.append(s[-1] + math.dist(a, b))
        L0 = s[-1]
        out = []
        for (x, z), si in zip(pts, s):
            h = hd
            if r['ends'][0]:
                h = min(h, RAMP * si)
            if r['ends'][1]:
                h = min(h, RAMP * (L0 - si))
            out += [r1(x), r1(z), r1(height_at(H, x, z) + max(h, 0.3))]
        decks.append([width(r), max(lay, 1), out])
    # The Domestic Terminal's curbs under the canopies (OSM has stubs only): two four-lane roadways with an island between, on a
    # concrete walk from the terminal's face to the deck. [x0, x1, inner roadway z, outer roadway z, walk z0, walk z1]
    # walks: the concrete round them; kerbs [x0, z0, x1, z1]: both edges of each roadway; curbs [x0, x1, z, width, side]: the
    # roadways, side the way to their kerb lane (towards the terminal), where cars stop
    walks, kerbs, curbs = [], [], []
    for x0, x1, zi, zo, rw, w0, w1 in CURBS:
        side = 1 if w0 > w1 else -1
        for zc in (zi, zo):
            roads.append([rw, [x0, zc, x1, zc], 4])
            kerbs += [[x0 + 15, r1(zc + s * rw / 2), x1 - 15, r1(zc + s * rw / 2)] for s in (-1, 1)]
            curbs.append([x0, x1, zc, rw, side])
        walks.append([x0, min(w0, w1), x1, min(w0, w1), x1, max(w0, w1), x0, max(w0, w1)])
    # glazed footbridges [x, z0, z1, floor y]: from the terminals' upper floors over the curb to the decks
    foot = [[x, z0, z1, r1(height_at(H, x, (z0 + z1) / 2) + up)] for x, z0, z1, up in FOOT]
    lots = [x for x in (ccw(p['ring']) for p in L['parking'] if p.get('parking') != 'underground') if x and inside(x[0], x[1], 300)]
    aprons = [x for x in (ccw(a['ring']) for a in L['aprons']) if x]
    socks = [[r1(x), r1(z)] for x, z in L['windsocks'] if inside(x, z)]
    als, papi, masts = field_lights(H, runways, blds, aprons)
    paint, signs = ramp(runways, taxi, holds, blds, aprons)
    out = {
        'v': 1, 'src': 'OpenStreetMap contributors (ODbL), FAA runway data, USGS 3DEP',
        'rect': RECT, 'door': list(DOOR), 'club': {'rect': list(CLUB), 'door': [-2979, 13454.4, CLUB_Y]},
        'ground': {'x0': G0X, 'z0': G0Z, 'dx': DX, 'nx': N, 'nz': N, 'far': FAR_Y, 'h': [round(v, 2) for row in H for v in row]},
        'runways': runways, 'taxi': taxi, 'holds': holds, 'aprons': aprons, 'gates': gates, 'buildings': blds,
        'marta': marta, 'sky': sky, 'roads': roads, 'decks': decks, 'walks': walks, 'kerbs': kerbs, 'curbs': curbs, 'foot': foot, 'lots': lots, 'socks': socks, 'als': als, 'papi': papi, 'masts': masts, 'paint': paint, 'signs': signs, 'scenery': scenery(L, H, roads, decks, runways),
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    raw = json.dumps(out, separators=(',', ':')).encode()
    with open(OUT, 'wb') as f:
        f.write(gzip.compress(raw, 9, mtime=0))
    print(f'{OUT}: {len(raw)} bytes JSON, {os.path.getsize(OUT)} gzip; {len(blds)} buildings, {len(taxi)} taxiways, {len(gates)} gates, '
          f'{len(roads)} roads, {len(decks)} decks, {len(lots)} lots, {len(marta)} MARTA, {len(sky)} SkyTrain lines')


if __name__ == '__main__':
    main()
