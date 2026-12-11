"""The city south of the map (z 2640 to 4500), seen from downtown's roofs and from the air: src/regions/south.data.js.
   python3 tools/south.py osm.json     osm.json: Overpass `out geom tags` of building ways and main roads in that box.
Buildings become upright boxes (8 bytes each), roads polylines. Heights: the OSM tags, else by size (an estimate)."""
import base64, json, math, struct, sys
import shapely
from shapely.geometry import LineString, Polygon

LAT0, LON0 = 33.77466, -84.39733
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574
X0, Z0 = -1600, 2600                                  # origin of the packed numbers, 0.1 m steps
E = json.load(open(sys.argv[1]))["elements"]
pt = lambda g: ((g["lon"] - LON0) * KX, (LAT0 - g["lat"]) * KZ)


def num(t):
    try:
        return float(str(t).split()[0].split(";")[0])
    except (ValueError, IndexError):
        return 0


boxes, roads, dome = [], [], None
for e in E:
    t, p = e.get("tags", {}), [pt(g) for g in e["geometry"]]
    if "highway" in t:
        if t.get("tunnel") not in (None, "no"):
            continue
        l = LineString(p).simplify(3)
        w = {"motorway": 16, "trunk": 14, "primary": 13, "secondary": 12, "tertiary": 10}[t["highway"]]
        roads.append((w, [q for q in l.coords if q[1] > 2630]))
        continue
    if len(p) < 4:
        continue
    a = Polygon(p).buffer(0)
    if a.is_empty or a.centroid.y < 2645:
        continue
    r = a.minimum_rotated_rectangle
    c = list(r.exterior.coords)
    u, v = (c[1][0] - c[0][0], c[1][1] - c[0][1]), (c[2][0] - c[1][0], c[2][1] - c[1][1])
    lu, lv = math.hypot(*u), math.hypot(*v)
    h = num(t.get("height", "")) or (num(t.get("building:levels", "")) * 3.6 + 1.5 if "building:levels" in t else 0)
    h = h or (6.5 if a.area < 300 else 8 if a.area < 1500 else 10)
    k = math.sqrt(min(1, a.area / r.area))            # an L or a U: a smaller box of the same area
    if a.area < 130:
        continue
    if "Georgia State Capitol" in t.get("name", ""):
        dome = (r.centroid.x, r.centroid.y, lu, lv, math.atan2(u[1], u[0]))
        continue
    boxes.append((a.centroid.x, a.centroid.y, lu / 2 * k, lv / 2 * k, math.atan2(u[1], u[0]) % math.pi, h))
out = struct.pack("<H", len(boxes))
for x, z, a, b, y, h in sorted(boxes, key=lambda q: (round(q[1] / 100), q[0])):
    out += struct.pack("<HHBBBB", round((x - X0) * 10), round((z - Z0) * 10), min(255, round(a * 2)), min(255, round(b * 2)), int(y / math.pi * 256) & 255, min(255, round(h * 2)))
for w, p in roads:
    if len(p) > 1:
        out += struct.pack("<BB", len(p), w) + b"".join(struct.pack("<HH", min(65535, max(0, round((x - X0) * 10))), min(65535, round((z - Z0) * 10))) for x, z in p)
js = f"// Made by tools/south.py from OpenStreetMap (ODbL): the city south of the map.\nexport const DOME = {json.dumps([round(v, 2) for v in dome])};\nexport const DATA = '{base64.b64encode(out).decode()}';\n"
open("src/regions/south.data.js", "w").write(js)
print(len(boxes), "boxes", len(roads), "roads", len(js), "bytes", "highest", sorted((round(b[5]), round(b[0]), round(b[1])) for b in boxes)[-12:])
