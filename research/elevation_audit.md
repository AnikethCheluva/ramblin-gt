# Terrain elevation audit (track elev, 2026-12-02)

Scope: the game terrain over the core (x -1180..1330, z -1260..960), compared with the USGS 3DEP 1 m bare-earth
lidar DEM. Research only. No project code was changed.

## Verdict

- **The datum is right.** Across the core the mean error is -0.06 m. h0 = 284.1 is 0.29 m below the lidar at the
  exact origin vertex (284.39), because the origin sits on a slope and the terrain is shifted (next point).
- **The terrain is shifted horizontally.** The baked DEM sits about **5.5 m east and 1 m south** of the real ground.
  The shift is the same in every part of the core (fits per third: dx -5.0 to -6.5, dz -0.5 to -1.0). It accounts
  for most of the error on slopes: diagonal red/blue streak pairs along every bank and street grade.
- Once the shift is removed, what is left is local. Errors of 3 to 13 m are grade changes between the old source
  DEM and the 2019 lidar (Marcus Nanotech, Novel Midtown, the downtown edge), DEM smoothing at walls and building
  pads, and the deliberate trench deepening. It is **not** general smoothing: blurring the lidar to 10 m only
  moves the RMS from 0.85 to 0.81 m.
- **Recommendation:** re-bake the terrain from 3DEP 1 m. The code is below and was tested in scratch: 0.086 m RMS
  against 608 EPQS points, and 0.09 m or better at every named spot. Keep h0 = 284.1 as the datum. Smallest
  fallback: sample the Terrarium tiles at (x + 5.5, z + 1.0) in bake.py (open-ground RMS 0.75 -> 0.57 m).

## Method

1. **Source of the game terrain.** tools/fetch.py downloads AWS/Mapzen Terrarium PNG tiles at zoom 15 (about 3.95 m
   pixels, upsampled from older NED/3DEP 1/3" and 1/9" data). tools/bake.py samples them bilinearly
   (pixel-centre convention, `gx = fx*256 - 0.5`, which is correct) at the 5 m grid vertices (x0 = z0 = -2400,
   961 x 961). It stores Int16 decimetres relative to h0 = elev(origin) = 284.1 and overrides 9 vertices with
   DEM_FIX (the Student Center terrace foot). At load, src/core/data.js `fixTerrain` sets the Bobby Dodd field
   to -4.8, flattens the Klaus east plaza ring and the Van Leer south front (only ever lowering), and
   src/core/trench.js `carveTrench` lowers the Downtown Connector to a smoothed profile taken from lidar.
2. **Reference.** USGS 3DEP bare-earth lidar, 1 m, flown 3 March 2019. EPQS reports resolution 1 and that date
   for all 608 points.
   - EPQS points (`https://epqs.nationalmap.gov/v1/json?x=LON&y=LAT&wkid=4326&units=Meters`): 575 on a 100 m grid
     (x -1150..1250, z -1250..950), plus 33 named spots. Each request takes about 5 s, so 6 ran in parallel
     (about 1 request per second).
   - Dense raster: the 3DEPElevation ImageServer `exportImage`, 2 m pixels over the core (F32 TIFF, bilinear).
     A 3x3 tent over ±2 m gives a 5 m footprint at each game vertex. Checked against EPQS: mean -0.002 m, RMS
     0.061 m, max 0.55 m.
   - **Gotcha:** exportImage keeps pixels square in the output SR and silently widens the bbox when the
     requested size has another aspect ratio. Always use the `extent` returned by `f=json`. The first pass, which
     used the requested bbox, was off by about 1.2 m at the origin.
3. **Game values.** `node tools/snap.mjs "...?snap&play&only=ground" --eval` dumped `rb.ctx.heightAt` on the 5 m
   grid over the core (223,835 vertices) and at the 608 audit points. The raw baked grid, before fixTerrain and
   the trench, was decoded from data/terrain.bin.gz to separate the hand fixes from the source error.
4. **Masks.** OSM building footprints (core, not outer, not parts), road corridors at their width (bridges
   apart), a 16 m buffer around buildings, the campus polygon, and the cells that fixTerrain or the trench
   changed.
5. **Shift fit.** A grid search of lidar offsets (0.5 m steps) minimised the RMS of (baked - lidar) on open
   ground outside the fixes.

## Numbers

Absolute values: game ground = y + 284.1 (m, NAVD88).

| Set (5 m grid, core) | n | mean | RMS | p95 \|e\| | max + / - |
|---|---|---|---|---|---|
| Game, all | 223,835 | -0.11 | 0.94 | 1.96 | +10.2 / -13.8 |
| Game, inside building footprints | 61,534 | -0.02 | 1.08 | 2.23 | |
| Game, open ground (>16 m from buildings) | 109,862 | -0.18 | 0.92 | 2.02 | +7.9 / -11.5 |
| Game, roads (not bridges) | 58,339 | -0.20 | 0.88 | 1.78 | |
| Baked (no fixes), roads >16 m from buildings | 42,555 | -0.08 | 0.57 | 0.95 | |
| Campus polygon, game, open ground | | -0.04 | 0.72 | 1.51 | +9.2 / -7.9 |
| Campus, baked vs lidar shifted 5.5 m E / 1 m S, open ground | | -0.06 | 0.50 | 0.95 | |
| Campus, same, roads | | -0.07 | 0.38 | 0.65 | |
| EPQS 100 m grid, all 575 (game heightAt) | 575 | -0.09 | 0.97 | 1.85 | +8.5 / -4.1 |
| EPQS 100 m grid, open ground | 433 | -0.11 | 0.87 | 1.67 | +6.8 / -4.1 |
| **Proposed 3DEP re-bake vs EPQS** | 608 | -0.002 | **0.086** | 0.17 | 0.68 |

- The error grows with slope: RMS 0.52 m on slopes under 3 %, 0.95 m at 8-20 %, 1.79 m at 20-50 %, and 3.5 m
  steeper than that. This is the signature of a horizontal shift.
- The hand fixes against lidar:
  - Bobby Dodd field: -4.8 against lidar -4.83. Exact.
  - Student Center DEM_FIX: 7.0-7.3 against lidar 6.25-7.9 at the wall foot. Within 0.7 m.
  - Van Leer front: -0.8 against -0.75 at (15, -100). At its west ease, (-15, -120), it sits 4.4 m below the
    lidar bank.
  - Klaus east plaza: 0.7-1.5 m below lidar, for example (140, -250) game -6.56, lidar -5.11. Part of the "ramp"
    it removes came from the shift.
  - Trench: game 2-3.9 m below lidar at z -1250..-850 and z -150..+250 (deliberate, research/connector.md:
    deepened for real bridge clearances). Within 1 m elsewhere.

### Named spots (EPQS vs game heightAt, absolute m)

| Spot | x, z | lidar | game | game - lidar |
|---|---|---|---|---|
| Tech Green (origin) | 0, 0 | 284.39 | 284.10 | -0.29 |
| Tech Green N | 0, -40 | 283.16 | 283.10 | -0.06 |
| Tech Tower lawn | 230, 200 | 299.97 | 300.00 | +0.03 |
| Tech Tower front steps (in footprint) | 244, 225 | 300.10 | 300.46 | +0.36 |
| Bobby Dodd field, 50 yd | 416, 240 | 279.26 | 279.30 | +0.04 |
| Bobby Dodd field, N end | 416, 190 | 279.27 | 279.20 | -0.07 |
| CRC front | -620, -60 | 298.46 | 298.20 | -0.26 |
| Klaus east plaza | 150, -240 | 277.28 | 277.86 | +0.58 |
| Klaus west | 30, -290 | 285.14 | 286.40 | +1.26 |
| North Ave @ Cherry | 170, 372 | 297.00 | 297.22 | +0.22 |
| North Ave @ Techwood | 495, 372 | 289.47 | 289.10 | -0.37 |
| North Ave, W of Connector | 600, 372 | 295.03 | 294.50 | -0.53 |
| West Village | -680, -470 | 293.31 | 292.20 | **-1.11** |
| Peters deck N / S (footprint) | 358, -50 / 30 | 275.22 / 275.82 | 275.20 / 276.52 | -0.02 / +0.70 |
| Freshman Hill @ Cherry / Fowler | 171.5, 81.5 / 333, 84 | 297.13 / 283.30 | 297.20 / 283.58 | +0.07 / +0.28 |
| BDW low point / @ Techwood | 424, 86 / 494.6, 88 | 278.63 / 280.68 | 278.68 / 280.38 | +0.05 / -0.30 |
| Tech Square 5th @ Spring / @ Techwood | 781, -215 / 496, -215 | 295.65 / 287.52 | 295.78 / 287.24 | +0.13 / -0.28 |
| Spring St @ North Ave / 10th / 14th | 790, 372 / 770, -760 / 760, -1250 | 301.81 / 293.87 / 281.19 | 301.50 / 293.80 / 281.00 | -0.31 / -0.07 / -0.19 |
| Ferst @ State (footprint) | -160, -40 | 291.92 | 291.70 | -0.22 |
| Student Center (footprint) | -150, 40 | 294.07 | 294.30 | +0.23 |
| Van Leer front | 15, -100 | 283.36 | 283.30 | -0.06 |
| McCamish (footprint) | 421, -610 | 278.10 | 278.00 | -0.10 |
| 10th @ Hemphill | -560, -760 | 293.19 | 293.10 | -0.09 |
| Burger Bowl | -500, -260 | 294.23 | 294.30 | +0.07 |
| Atlantic @ 10th | -36, -757 | 278.58 | 278.38 | -0.20 |

## Worst regions (open ground, campus +30 m; sign = game - lidar)

| Centre (x, z) | Area | Mean / peak | After removing the shift | Where | Cause |
|---|---|---|---|---|---|
| (642, -193), (620, 23) | 13,000 m² | -2.2 to -3.2 / -7.3 | same | Connector trench by 5th St, Hanson/Perry | deliberate trench deepening (bridge clearance) |
| (-79, -494), (-86, -421) | 4,250 m² | -3.7 to -4.5 / -7.9 | -3.5 to -4.2 | Marcus Nanotech, Ferst / Atlantic Dr side | **real**: grade changed since the source DEM (site built up) |
| (-57, -591) | 3,200 m² | -2.0 / -2.7 | -2.0 | North Campus Parking Deck, Atlantic Dr | real grade change |
| (-17, -108) | 450 m² | -3.2 / -4.4 | -3.2 | Van Leer west ease | fixTerrain lowered past the lidar bank |
| (572, -250) | 1,150 m² | -3.1 / -5.2 | -4.1 | 5th St at the Connector (west bank) | trench carve / ramp blend |
| (-529, -705) | 2,875 m² | +2.3 / +3.2 | +2.2 | Center St by GT Police | real grade change (graded lower) |
| (234, 119) | 1,150 m² | +3.6 / +9.2 | +1.9 | D. M. Smith / OIT, Cherry St wall | wall step smoothed plus shift |
| (285, -638), (317, -681) | 3,475 m² | +1.8 / -2.0 | same | Ken Byers Tennis (terraced courts) | courts cut and fill, older DEM |
| (330, -14), (330, -551), (360, -457) | 4,700 m² | ±2.1-2.3 | 0.25-0.5 | Fowler St banks (Peters deck, Mewborn Field) | **shift only** |
| (-663, 6) | 1,150 m² | +2.7 / +5.0 | +1.9 | EHS building, Hemphill | building pad / grade |
| (332, 413) | 800 m² | +3.5 / +6.8 | +2.6 | Burge deck, Fowler @ North Ave | pad edge, retaining wall |
| (-917, -704), (122, -956), (26, -911) | | ±2.1-2.7 | ≤0.7 | Northside Dr, 10th & Home | shift only |

Off campus, at the core edge (skyline only): game below lidar by 9-13 m at (905, 900) (Peachtree Summit / 25
Pine St, the downtown Connector edge); below by 6-11 m at (-1140, -1016) (The Rive / Star Metals railway cut);
above by 5-10 m at (786, 714) (Baltimore Block) and (650, -1250) (Novel Midtown / 14th St ramps). The 2019 lidar also predates
Science Square (-274..-370, 445..508; ±3-5 m), Stella and Novel Midtown, so neither DEM has those grades. The
building pads cover most of that.

Building pads: the error inside footprints (RMS 1.08 m) is expected. Bare-earth lidar interpolates under
buildings, the old DEM smears them, and pads use the median ground.

## Recommendation

**1. Re-bake from 3DEP 1 m (recommended).** Tested in scratch against all 608 EPQS points: RMS 0.086 m, max
0.68 m, no nodata over the whole OUTER square. The download is one TIFF of about 18 MB (2304 x 1928) into
data/raw. Pure Python, no numpy, PIL only (bake already imports it).

tools/fetch.py: add the function, and `if "dem3dep" in what: dem3dep()` (also in the default list):
```python
def dem3dep():
    """USGS 3DEP bare-earth DEM (1 m lidar over Atlanta, flown 2019-03-03) over OUTER + 10 m, about 2.5 m pixels.
    The server keeps pixels square in degrees and widens the bbox to fit, so the real extent is saved beside it."""
    out = os.path.join(RAW, "dem3dep.tif")
    if os.path.exists(out):
        print("cached", out); return
    KZ = 110574.0
    S, W, N, E = LAT0 - 2410 / KZ, LON0 - 2410 / _KX, LAT0 + 2410 / KZ, LON0 + 2410 / _KX
    d = 2.5 / KZ                                              # degrees per pixel (2.5 m N-S, 2.09 m E-W)
    q = dict(bbox="%.9f,%.9f,%.9f,%.9f" % (W, S, E, N), bboxSR=4326, imageSR=4326,
             size="%d,%d" % (math.ceil((E - W) / d), math.ceil((N - S) / d)), format="tiff", pixelType="F32",
             noData=-9999, interpolation="RSP_BilinearInterpolation", compression="None", f="json")
    url = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?"
    with urllib.request.urlopen(urllib.request.Request(url + urllib.parse.urlencode(q), headers=UA), timeout=300) as r:
        j = json.loads(r.read())
    with urllib.request.urlopen(urllib.request.Request(j["href"], headers=UA), timeout=300) as r:
        body = r.read()
    if body[:4] != b"II*\x00":
        sys.exit("3dep: not a tiff")
    with open(out, "wb") as f:
        f.write(body)
    with open(os.path.join(RAW, "dem3dep.json"), "w") as f:
        json.dump(j["extent"], f)
    print("3dep dem", len(body) // 1024, "KB", j["width"], "x", j["height"])
```
tools/bake.py: add `elev3`, then in the grid loop replace `elev(lat, lon) - h0` with `elev3(lat, lon) - h0`, and
set `h0 = 284.1` (a fixed datum, see below) instead of `elev(LAT0, LON0)`:
```python
dem3 = None
def elev3(lat, lon):
    """3DEP ground (m, NAVD88) at lat/lon: bilinear, tent-averaged over a 5 m footprint (the grid spacing)."""
    global dem3
    if dem3 is None:
        im = Image.open(os.path.join(RAW, "dem3dep.tif"))
        e = json.load(open(os.path.join(RAW, "dem3dep.json")))
        dem3 = (im.load(), im.size, e)
    px, (w, h), e = dem3
    def at(la, lo):
        fx = (lo - e["xmin"]) / (e["xmax"] - e["xmin"]) * w - 0.5
        fy = (e["ymax"] - la) / (e["ymax"] - e["ymin"]) * h - 0.5
        x0, y0 = min(max(int(math.floor(fx)), 0), w - 2), min(max(int(math.floor(fy)), 0), h - 2)
        u, v = fx - x0, fy - y0
        return (px[x0, y0] * (1 - u) * (1 - v) + px[x0 + 1, y0] * u * (1 - v)
                + px[x0, y0 + 1] * (1 - u) * v + px[x0 + 1, y0 + 1] * u * v)
    s = 0.0
    for a, wa in ((-2.5, 1), (0, 2), (2.5, 1)):
        for b, wb in ((-2.5, 1), (0, 2), (2.5, 1)):
            s += at(lat - b / KZ, lon + a / KX) * wa * wb
    return s / 16
```
- **Datum:** keep `h0 = 284.1` hard-coded. research/connector.md (the trench PROFILE), research/freshman_hill.md
  and the landmark notes all use game y = NAVD88 - 284.1, so none of their numbers move. The origin vertex then
  reads +0.27 instead of 0. AGENTS.md's "ground there y = 0" becomes "about 0.3". If y = 0 must hold exactly, use
  h0 = 284.37 and lower the trench PROFILE by 0.27 m. I do not recommend it.
- **After re-baking, re-check:**
  - DEM_FIX (Student Center): lidar is already 6.25-7.9 there, so the entries may be dropped or kept.
  - fixTerrain Klaus block: it sits 0.7-1.5 m below lidar now. With the shift gone, check whether it is still
    needed.
  - fixTerrain Van Leer block: narrow its west ease (lidar bank at x < -10).
  - Bobby Dodd: no change.
  - Trench: unchanged. It only lowers, and its profile is already lidar.
- Landmarks with hard-coded absolute y must be re-snapshotted: crc, klaus, culc, peters_deck, mccamish,
  stamps_field, sq5 (plus any that measured "+N above h0"). Expected change in ground under each landmark's own
  OSM footprint (+10 m), new minus old, median [p10, p90]:
  - Small: tech_tower -0.34 [-0.70, -0.07], bobby_dodd -0.38 [-2.61, +1.37] (field fixed by fixTerrain),
    crc +0.24 [-0.06, +1.61], culc +0.74 [-0.81, +1.80], sq5 +0.56 [+0.11, +1.01],
    brittain +0.41 [-0.61, +1.36], west_village +0.19 [-0.69, +1.21].
  - Everything else is within ±0.2 m median.
- Bridges: bare-earth lidar removes bridge decks and interpolates the gap. carveTrench already handles the
  Connector. No other campus bridge depends on the DEM.

**2. Minimal fallback (two lines, Terrarium kept):** in the bake.py grid loop, sample the Terrarium tiles 5.5 m
east and 1 m south of each vertex. The tiles show each real feature 5.5 m east and 1 m south of where it is, so
this pulls it back into place. The sign was checked numerically: +5.5/+1 gives RMS 0.53, the opposite sign 1.07,
none 0.74.
```python
    lat = LAT0 - (z + 1.0) / KZ          # was: LAT0 - z / KZ
        lon = LON0 + (x + 5.5) / KX      # was: LON0 + x / KX
```
Keep h0 = elev(LAT0, LON0) unchanged in this option, or hard-code 284.1. Campus open-ground RMS 0.69 -> 0.50 m,
roads 0.55 -> 0.38 m. It does not fix the grade changes (Nanotech etc.).

**3. Doing nothing** is defensible for gameplay. Named spots are within ±0.4 m except Klaus west (+1.3) and West
Village (-1.1). But the shift visibly misplaces banks against OSM streets and walls by 5 m on every slope.

## Files

- Scratch only. The analysis scripts are in the agent scratchpad (agents/elev). The TIFFs were deleted after use;
  re-fetch them with the code above.
