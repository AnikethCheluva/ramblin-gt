#!/usr/bin/env python3
"""Bake Hartsfield-Jackson for the game: data/raw/airport/layout.json -> assets/airport/airport.bin.gz (gzipped JSON, data only).

    python3 tools/airport.py

layout.json is the research step's file (OpenStreetMap (c) contributors, ODbL; FAA runway ends; USGS 3DEP heights), already in the
game frame (+x east, +z south, metres from Tech Green; y = NAVD88 - 284.1). This keeps what src/airport/*.js draws and nothing else:
- ground: a 50 m grid over the airport and 500 m round it, from the 3DEP 500 m points; each runway level across its width and straight
  between its FAA end heights; flat pads at the MARTA door (y 26.2) and the flying club hangar door (y 18.9); fading to one height at
  the rim, where the far ground starts;
- runways (ends, landing thresholds, stopways), taxiway lines with refs and widths, holding positions with their direction, aprons,
  roads, parking lots, gates with their jet-bridge lines;
- buildings inside the airport rectangle as rings with a kind, a base and a top (heights: tags, else the estimates of layout.md);
  no names (nothing with a company name is drawn); the three small OSM hangars under the club hangar are dropped;
- the MARTA viaduct and tail tracks (rail heights) and the SkyTrain guideway;
- the curbs: every service road in the rectangle (not parking aisles); raised ones (layer >= 1 or a bridge) as decks with a top
  height per point, 6.5 m over the ground for layer 1 and 13 m for layer 3, ramping at 6.5 % to an end that meets a road on the
  ground; the Domestic Terminal's two curbs, which OpenStreetMap maps only as stubs, laid under their canopies (HOK: 8 lanes);
  the glazed footbridges from the terminals to their decks.
Rings are flat [x0, z0, x1, z1, ...], not closed, positive signed area (AGENTS.md). Numbers are rounded to 0.1 m.
"""
import gzip, json, math, os, sys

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
# 6 cargo / warehouse, 7 house, 8 the tower, 9 canopy roof, 10 the club hangar
HEIGHTS = {  # OSM id -> (kind, height above the pad); layout.md estimates (no height tags in OSM but the tower's)
    'w24445333': (1, 14), 'w24445165': (1, 14), 'w24445168': (1, 14), 'w24445167': (1, 14), 'w24445166': (1, 14),
    'w1375871784': (1, 14), 'w1375871788': (1, 14), 'w24445175': (2, 20), 'w169784353': (3, 20), 'w328278997': (3, 28),
    'r10189710': (3, 25), 'w44488347': (3, 20), 'w44488346': (3, 20), 'w277644650': (4, 30),
}
HUBS = {  # concourse -> z range of the hub, 3 m over the arm with a clerestory (layout.md)
    'w24445333': (14770, 14850), 'w24445165': (14780, 14830), 'w24445168': (14790, 14840), 'w24445167': (14785, 14845),
    'w24445166': (14790, 14840),
}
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
    ys = sorted([height_at(H, ring[2 * i], ring[2 * i + 1]) for i in range(n)]
                + [height_at(H, (ring[2 * i] + ring[2 * ((i + 1) % n)]) / 2, (ring[2 * i + 1] + ring[2 * ((i + 1) % n) + 1]) / 2) for i in range(n)])
    pad = ys[len(ys) // 2]
    out = {'k': kind, 'y0': r1(ys[0] - 0.4 if bottom == 0 else pad + bottom), 'y1': r1(pad + h), 'r': ring}
    if oid in HUBS:
        z0, z1 = HUBS[oid]
        xs = [ring[2 * i] for i in range(n) if z0 <= ring[2 * i + 1] <= z1]
        out['hub'] = [r1(min(xs)), z0, r1(max(xs)), z1, r1(pad + h + 3)]
    return out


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
    out = {
        'v': 1, 'src': 'OpenStreetMap contributors (ODbL), FAA runway data, USGS 3DEP',
        'rect': RECT, 'door': list(DOOR), 'club': {'rect': list(CLUB), 'door': [-2979, 13454.4, CLUB_Y]},
        'ground': {'x0': G0X, 'z0': G0Z, 'dx': DX, 'nx': N, 'nz': N, 'far': FAR_Y, 'h': [round(v, 2) for row in H for v in row]},
        'runways': runways, 'taxi': taxi, 'holds': holds, 'aprons': aprons, 'gates': gates, 'buildings': blds,
        'marta': marta, 'sky': sky, 'roads': roads, 'decks': decks, 'walks': walks, 'kerbs': kerbs, 'curbs': curbs, 'foot': foot, 'lots': lots, 'socks': socks,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    raw = json.dumps(out, separators=(',', ':')).encode()
    with open(OUT, 'wb') as f:
        f.write(gzip.compress(raw, 9, mtime=0))
    print(f'{OUT}: {len(raw)} bytes JSON, {os.path.getsize(OUT)} gzip; {len(blds)} buildings, {len(taxi)} taxiways, {len(gates)} gates, '
          f'{len(roads)} roads, {len(decks)} decks, {len(lots)} lots, {len(marta)} MARTA, {len(sky)} SkyTrain lines')


if __name__ == '__main__':
    main()
