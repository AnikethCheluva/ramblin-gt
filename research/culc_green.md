# CULC and Tech Green: reference research

Reference notes for RAMBLIN' (stylised 1:1 walkable three.js Georgia Tech). Covers DESIGN.md landmarks #2 (CULC) and #9 (Tech Green). Research only, no code. Compiled 2 December 2026.

## Conventions

- Local metres: `x = (lon - (-84.39733)) * 92530.6`, `z = -(lat - 33.77466) * 110574`. +x is east, +z is south. The origin is the centre of Tech Green (the OSM lawn centroid 33.774662, -84.397329 lands at x 0.1, z -0.2).
- `y` is height above the DEM ground at the origin (284.1 m). Building heights are also given above the local grade where that reads more clearly.
- Plan geometry comes from the project's OSM cache (`data/raw/osm_core.json`, read only). OSM has no `height` tags for these buildings, so heights come from photos and are ±2 m.
- Colours: "sampled" means picked by script from sunlit areas of the named photos, then made slightly cleaner and more saturated. "By eye" means judged from the photo without sampling. Each material gives base / main / top.
- "Inferred" marks anything that no source states and no photo shows directly.
- Photo IDs (b01, c03, g08, ...) point to the "Photos viewed" lists. The local copies are outside the project, in
  `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/culc_green/`.
  That folder can be cleared after the session.

## Plan at a glance

```
                 north path z -61 (x -43 .. 113) ....................... 4th St NW ends at x 113
  Einstein (-48,-48)
           NW (-38,-58) +--------------------------+ NE (40,-57)
                        |                          |   east           CULC north porch x 64-76, z -52..-42
  west path x -43       |  TECH GREEN              |   promenade      +--------------------------+
  stone wall x -49      |  open turf ~78 x ~104 m  |   x 42.5         | CULC main block x 64-109 |
  big oaks, Campanile   |  round cistern hatches   |   stone wall     | west gallery face x 64   |
  landscape (W / SW)    |  tree row inside E edge  |   x 50           | bays at z -24, +1, +28   |
                        +- - - - - - - - - - - - - + z ~45 (inferred) | SE link to Price Gilbert |
           SW (-40,56)  |  south tree grove,       | SE (38,57)       +-- SW glass box x 64-79 --+ z 48-51
                        |  terraces, hammocks      |                    south plaza: bikes, cafe
                        walls z 67-68
                 Skiles Walkway z 72-74 (x -43 .. 90), then 5 flights of steps up to x 113
```

## Key coordinates

| Feature | x | z | Source |
|---|---|---|---|
| Tech Green lawn polygon, NW / NE / SE / SW corners | -38.0 / 39.9 / 38.2 / -39.8 | -57.6 / -56.5 / 57.1 / 55.9 | OSM way/178721865 |
| South edge of the open turf (tree grove beyond) | -39 .. 38 | about 45 | m02 proportions, inferred, ±5 m |
| West path (centreline, about 7 m wide) | -43 | -62 .. 72 | OSM way/43735098 |
| North path (about 6.5 m wide) | -43 .. 113 | -61 | OSM way/178721866 |
| East promenade (about 7 m wide) | 42.5 | -60 .. 73 | OSM way/179980954 |
| Skiles Walkway (about 6 m wide) | -43 .. 90 | 72 .. 74 | OSM ways 233974186, 1453230958, 1453230957 |
| Skiles Walkway steps, 5 flights of 5-6 risers | 90.5 .. 112.5 | 74 | OSM steps ways 233974187/193/195/191, 43674693 |
| Stone walls, OSM height 1 m: west / east / south segments | -50..-48 / 49..51 / -40..38 | -41..45 / -56..60 / 66.6..68.1 | OSM ways 977895971-977895978 |
| Albert Einstein Monument | -48.5 | -48.3 | OSM node/5182239001 |
| Kessler Campanile (separate landmark) | -78.9 | 39.3 | OSM |
| Drinking water / waste basket (NE corner) | 35.5 / 35.3 | -64.8 / -63.6 | OSM |
| CULC bounding box | 60.4 .. 116.4 | -52.8 .. 51.5 | OSM relation/3178622 |
| CULC west face (gallery line) | about 64 | -42 .. 48 | OSM |
| CULC west bays A / B / C (project to x about 61) | 61 .. 64 | -26.4..-20.6 / -1.4..3.8 / 23.4..33.2 | OSM |
| CULC SW glass entrance box | 63.6 .. 78.7 | 48 .. 51.4 | OSM |
| CULC north entrance, inside the NW porch | 71 | -43 | OSM footway 303454562 |
| CULC main south entrance | 70.5 | 51.4 | OSM footway 303454555 |
| CULC south-east doors | 87 .. 97 | 48.6 | OSM footways 1038387019, 43734726 |
| CULC SE link wing, party wall with Price Gilbert at x 116 | 108 .. 116 | 21.8 .. 47.4 | OSM |
| Kaldi's Coffee (OSM node, outdoor seating) | 75.0 | 47.9 | OSM node/9848845383 |
| Bike racks, capacity 22 | 72.7 .. 76.6 | 55.5 .. 67.7 | OSM way/1453497421 |
| Bike repair station (Dero) | 83.8 | 56.3 | OSM node/3516596820 |
| Bike stands, capacity 100, north of CULC | 98.6 | -56.5 | OSM node/3342844155 |
| Service drive along CULC's east side | 113 | -61 .. -22 | OSM way/1292812512 |

## Terrain (shared)

Sampled from the project DEM (`data/raw/tiles`, Terrarium z15, bilinear, about 4 m pixels). Values are y in metres relative to 284.1 m. Accuracy is about ±1-2 m, and the DEM smooths walls, terraces and steps. Inside CULC's footprint (x 64-109) the values are interpolated ground, not floor levels.

| z \ x | -45 | -20 | 0 | 20 | 45 | 62 | 75 | 90 | 109 | 125 |
|---|---|---|---|---|---|---|---|---|---|---|
| -75 | 0.8 | 0.5 | -0.4 | -1.2 | -1.5 | -1.3 | -1.2 | -1.3 | -1.2 | -1.1 |
| -60 | 0.6 | -0.7 | -1.3 | -1.8 | -1.6 | -1.4 | -1.1 | -1.0 | -0.3 | 0.5 |
| -30 | 0.6 | -0.2 | -0.8 | -1.7 | -1.7 | -1.6 | -1.2 | -0.4 | 2.2 | 3.9 |
| 0 | 0.9 | 0.5 | 0.0 | -0.7 | -0.8 | 0.3 | 1.5 | 3.4 | 6.5 | 7.7 |
| 30 | 1.6 | 2.1 | 2.1 | 1.1 | 0.8 | 2.1 | 2.5 | 3.9 | 5.8 | 9.3 |
| 50 | 2.3 | 2.6 | 2.3 | 2.1 | 1.9 | 2.9 | 3.8 | 4.9 | 6.2 | 9.8 |
| 60 | 2.9 | 2.8 | 2.9 | 3.0 | 2.5 | 3.3 | 4.2 | 5.4 | 6.8 | 11.1 |
| 73 | 3.3 | 3.1 | 3.4 | 3.7 | 3.8 | 4.6 | 5.2 | 6.0 | 7.0 | 10.1 |
| 85 | 3.6 | 3.4 | 3.9 | 3.9 | 4.4 | 6.4 | 6.6 | 7.2 | 8.1 | 10.5 |

- Tech Green falls about 4 m from south (y about +2.5 at z 57) to north (y about -1.5 at z -57), roughly 3.5 %. The north half also tilts slightly down to the east.
- CULC sits on a slope that rises to the south-east. Wikipedia also places it on a slope between Tech Green and the Library. Along the west face the grade runs from y about -1.6 (z -30) to +3.3 (z 60). Along x 109 it runs from y about -0.3 (z -60) to +6.8 (z 60). The south plaza is about y +4.
- Skiles Walkway climbs east by 26 risers in 5 flights between x 90 and x 113, about 3.9 m at 0.15 m per riser (inferred). That is more than the smoothed DEM shows.

---

## G. Wayne Clough Undergraduate Learning Commons (CULC)

### Identity

- **Official name:** G. Wayne Clough Undergraduate Learning Commons, named for President Emeritus G. Wayne Clough.
- **Nicknames:** "CULC" (Wikipedia says the acronym is the common name; OSM alt_name and short_name), "Clough Commons", "Clough".
- **GT building number:** 166. **Address:** 266 Fourth St NW.
- **Built:**
  - Groundbreaking 5 April 2010.
  - Completed August 2011 by Turner Construction; opened 20 August 2011 (Wikipedia).
  - SAH Archipedia dates the project 2002-2011.
  - The roof terrace plaque was dedicated 24 September 2011 (c12).
- **Renovated:** none found.
- **Design team:**
  - Architect: Bohlin Cywinski Jackson, Philadelphia, with Facility Design Group (SAH).
  - Landscape architect: AECOM (SAH, AECOM).
  - Programming: Perry Dean Rogers Architects and Houser Walker Architecture (Wikipedia).
- **Certification:** LEED Platinum (BCJ, SAH).
- **Cost:** the sources disagree.
  - Wikipedia's lead gives $85 million.
  - Wikipedia's body gives $93.7 million to build and outfit, $60 million of it from the State of Georgia.
  - SAH gives $78 million.
- **Site history:** the site was a parking lot (Wikipedia) and Paul Heffernan's Textile Engineering Building (1946-1949), which was demolished (SAH).
- **OSM:** relation/3178622, with building=university, building:levels=5, wikidata Q5135804 and no height tag. Outer ways are 42706136 and 236241736.
- **Position** (use the OSM centroid):
  - OSM area centroid: 33.774648, -84.396386, which is x 87.4, z 1.4.
  - Nominatim point: 33.7746495, -84.3964166 (x 84.5, z 1.2).
  - Wikipedia point: 33.774358, -84.396463 (x 80.2, z 33.4), about 30 m south of the centroid.
- **Programme:**
  - 220,000 sq ft over five storeys.
  - 41 classrooms and two auditoriums of 300+ seats.
  - First-year science labs.
  - 2,100 seats in common areas and a central glass atrium.
  - Kaldi's Coffee, which Wikipedia places on the second floor.
  - An 18,000 sq ft rooftop garden with native plants and benches (Wikipedia).
- **Hours and links:**
  - Open around the clock on almost every day of the year (Wikipedia).
  - Physically connected to the Library on two levels (Wikipedia).
  - Used as a set for the film "The Internship" in August 2012 (Wikipedia, c07).
- **Sustainability features you can see** (SAH, Wikipedia, AECOM, GT News):
  - 347 PV panels on the roof, about 85 kW, made by Suniva.
  - Evacuated-tube solar hot-water collectors.
  - North-facing light pods.
  - A 1.4 million gallon cistern under Tech Green. BCJ's LEED page says 1 million.

### Size

- **Height** (photo estimates, ±2 m, measured above the Tech Green-side grade, which is about y +0.3 at mid-facade):

  | Element | Height above grade |
  |---|---|
  | Glazed ground gallery, to the underside of the brick bar | about 6 m |
  | Brick bar parapet (main roof) | about 16 m |
  | Set-back upper volume | about 22.5-23.5 m |
  | Highest points: light pods and folded roof planes | about 24-25 m |

- **South glass box** (measured in b07 at 33.6 px/m, using the 15.1 m OSM width of the box):
  - Clear entrance height: about 4.3 m.
  - Glass above the entrance: about 10.6 m.
  - Box top: about 14.9 m above the south plaza (plaza at about y +4).
- **Floors:** 5 (OSM, Wikipedia, AECOM). The gross floor area of 20,440 m² divided by the 4,665 m² footprint is about 4.4. That fits four full floors plus a partial fifth.
- **Footprint:**
  - OSM area: 4,665 m². Bounding box: 56 m east-west by 104 m north-south.
  - Main block: about 45 m (x 64 to 109) by 101 m (z -52.5 to 48.5).
  - SE link wing: 8 m by 26 m.
  - SW glass box: 15 m wide, projecting about 3 m south of the main south face.
- **OSM outline** (x, z) in ring order:
  ```
  (60.4,33.2) (64.2,33.2) (63.6,51.5) (70.5,51.4) (78.7,51.3) (78.8,48.4) (92.2,48.6)
  (95.4,48.7) (107.9,48.8) (107.7,47.3) (115.8,47.4) (116.4,21.8) (107.9,21.7) (109.1,-52.6)
  (94.7,-52.8) (94.5,-52.1) (76.5,-52.3) (76.3,-41.8) (74.1,-41.8) (74.1,-42.9) (71.0,-42.9)
  (68.0,-43.0) (68.1,-41.8) (64.4,-41.8) (64.5,-28.1) (61.4,-26.4) (61.0,-20.7) (64.2,-20.6)
  (64.2,-1.2) (61.2,-1.4) (60.4,3.6) (64.0,3.8) (63.7,23.4) (61.8,23.6)
  ```
- **Sources:** OSM relation/3178622; Wikipedia; AECOM; SAH; photo measurements from b07, b01, c03 and g08.

### Massing and roof

Read from the west (Tech Green), CULC is a long horizontal brick bar floating over a glass ground floor, with a light metal upper volume and folded roofs set back behind it. SAH describes the same effect: the horizontal lines anchor the building yet let it seem to hover.

1. **Ground gallery (L1, partly double-height).**
   - BCJ describes a multi-storey gallery along the entire west facade at grade.
   - Full-length glazing at x about 64, about 6 m to the underside of the bar.
   - Round concrete columns about 0.9-1.0 m across stand inside and under the overhang (b04, c06).
   - The bar overhangs the glass by about 2-3 m (inferred from the shadow depth in b01).
2. **Brick bar.**
   - Two storeys, y about 6 to 16, running the whole west front (z about -52 to 48, about 100 m).
   - Depth is unknown; about 16-18 m is inferred.
   - It has two window rows (see Openings).
3. **West bays.** SAH describes room volumes projecting from the west front, with planar sunscreens.
   - Bays A (z -26.4 to -20.6) and B (z -1.4 to 3.8) project about 3 m to x 61 and span the bar's two storeys.
   - From the north-west they read as glass boxes with a light-grey grid of about 2 x 3 panes (g08). From the south-west their faces read as silver vertical-ribbed or perforated screens (b02, c05).
   - Bay C (z 23.4 to 33.2, about 10 m wide) is a larger glass bay rising from the gallery through the bar.
4. **Upper volume (L5).** A set-back box on the east part of the roof, clad in light warm-grey metal panels with horizontal seams. Its top is about 23 m. On top are rows of solar panels (c08, c10) and small white round vents (g08).
5. **Roof objects** (c13 model, g08, c01, c03):
   - Two smaller north-facing light pods with V (butterfly) roofs.
   - One large glass roof pavilion under big upturned, folded, cantilevered roof planes (SAH also singles these out).
   - Tops are about 24-25 m.
6. **SW roof terrace** (b06, c02, c05):
   - A flat cantilevered steel roof plane, dark grey underneath, on round steel posts.
   - Beside it, a large horizontal-blade louvre canopy, also on round posts.
   - From the south-west it reads as a thin white plane jutting past the corner.
7. **Roof garden** on the brick bar's roof, overlooking Tech Green (BCJ describes it as heavily landscaped and one of the school's most popular spots).
   - Trees, tan fountain grasses, sedum and grey pavers (b06, c16).
   - White and silver railing posts with horizontal cables and a sloped top rail (c11).
8. **NW porch.** At x 64-76, z -52 to -42 the ground floor steps back. The upper floors and a glazed north face sit above on round columns (c08). The north entrance is at the back of this porch.
9. **South face.**
   - The SW glass box (x 63.6-78.7) has a very large louvre canopy on about 9 steel outriggers, cantilevering about 4-5 m. SAH also notes a large sunscreen cantilevered over the glazed part of the south face.
   - East of the box is a tall wall of vertical-ribbed silver metal with a second, higher canopy.
10. **SE link wing** (x 108-116, z 21.8-47.4). It abuts Price Gilbert Library (relation/3178630) at x 116. BCJ says a monumental stair at the south end of the gallery climbs east into Price Gilbert. Crosland Tower (relation/3178620) joins Price Gilbert, not CULC.

### Materials and colours (hex)

| Material | Base | Main | Top | How |
|---|---|---|---|---|
| CULC brick: orange-red, light mortar; lighter and more orange than DESIGN.md's #9A4B36 | #93573D | #B5704A | #C98A62 | sampled (b01, g08, c06, c02). Low sun reads about #CF9F61 (c01, c03); do not use that as the base. |
| Mortar | | #CFC8BA | | by eye |
| Glass, daytime | #26323A | #3F5663 | #6F8794 | sampled |
| Sunshade blades, louvres, aluminium frames | #7D868E | #A9B1B8 | #C9D0D6 | sampled |
| Silver ribbed or perforated metal | #7D868E | #A9B1B8 | #C8CED3 | sampled |
| Upper volume metal panels | #9A9993 | #B9B7B0 | #D2D0C9 | sampled |
| Spandrel band under the south sign | #A3AFB1 | #B9C3C4 | | sampled (2 values) |
| Sign letters, south band | | #3A3D40 | | by eye |
| Concrete columns | #9E9C95 | #B8B6AE | #CFCDC6 | sampled |
| South plaza concrete | #B3AEA2 | #C9C4B8 | #DAD6CC | sampled |
| Roof pavers and plaque panels | #A9A69E | #C2BFB6 | #D9D2C3 | by eye (b06, c12) |
| Sedum on the roof | #5A7A38 | #759249 | #A4CB62 | main and top sampled (c16); base by eye |
| Roof grasses, tan plumes | #A8915F | #C4AE7E | #DCCB9F | by eye (b06) |
| Roof trees in late-fall colour | #9E3A22 | #C2502E | #D9713F | by eye (c01, c03, November). Green in summer. |
| Railing | #B9BEC2 | #D9DDE0 | | by eye |
| Solar panels | #1E2633 | #2B3646 | | by eye (c10) |
| Flat roof membrane | #CFCFC9 | #DEDED8 | | by eye (c10) |
| Cafe umbrellas | | | | by eye: orange #E07A2E (2011, south, b07); green #2F7D4A (2018, south, c02); mixed red, blue, green and yellow (2012, north porch, c08) |
| Trash and recycling bins | | #2E4A35 | | by eye (c02, c05) |

### Openings

- **West gallery:**
  - Floor to bar-underside glazing, with tight vertical mullions (about 1.5 m, inferred).
  - A horizontal exterior louvre band across the upper panes (b08, g08).
  - Round columns sit behind the glass and under the overhang.
  - No photo or OSM path shows a public door on the west face.
- **Brick bar, lower row:** a continuous ribbon window, with 2-3 layered light-grey horizontal sunshade blades on outriggers (c02, b02).
- **Brick bar, upper row:** punched windows about 1.2 m wide in a regular rhythm, with light-grey frames and small vertical fins (c03, b01).
- **West bays:** glazed west and north faces in light grid frames; silver screens on the south-facing sides.
- **South glass box** (b07, c04):
  - 15.1 m wide in 8 mullion bays of about 1.9 m, about 10.6 m of glass.
  - Mid-height outrigger sunshades.
  - The big louvre canopy on top.
  - A light metal sign band reading "G. WAYNE CLOUGH UNDERGRADUATE LEARNING COMMONS" in dark capitals.
  - Below the band, a recessed entrance with about 5 pairs of glass doors and 2 round columns.
- **South face, east of the box:** a ribbed silver metal wall. Doors at x about 87-97 (OSM paths).
- **North face:** a glazed curtain wall (SAH lists glazing on the north facade; c08) above the NW porch. The north entrance is at (71, -43).
- **East face:** SAH says narrow windows dominate the east and west elevations. Not photographed here.
- **Roof:** north-facing glass on the light pods and the pavilion. SAH says the pods bring cool north light into the centre of the building.

### Signature features (ranked by what reads from 20-60 m)

1. The roughly 100 m long, two-storey orange-red brick bar floating over a dark glazed gallery. Strong horizontal stripes come from the ribbon windows and the light-grey blades.
2. Three projecting bays punctuating the bar: glass boxes with silver screens, the southern one taller.
3. Roof skyline: upturned folded roof planes, V-roofed light pods and the set-back light-grey metal upper volume.
4. Roof-garden trees and the light cable railing along the parapet.
5. The south glass entrance box with its huge louvre canopy and name band, seen from Skiles Walkway.
6. Thin light-grey sunshade blades over the ribbon windows.
7. Silver vertical-ribbed metal walls: the south face east of the box and the bay sides.
8. Round concrete columns (gallery, NW porch, south entrance) and solar rows. The solar rows read only from height.

### Viewpoints (eye height 1.6 m)

| ID | x, z | lat, lon | Heading | Matches |
|---|---|---|---|---|
| VP1 | -30, 0 (lawn, west half) | 33.774660, -84.397654 | 85-90° | c01, c03. b01 was taken from about (-47, 0), 33.774660, -84.397838, heading about 95°, under a big oak by the west path. |
| VP2 | 40, 80 (Skiles Walkway near the green's SE corner) | 33.773937, -84.396898 | about 50° | b02, c05; c02 is a closer variant |
| VP3 | 71, 70 (Skiles Walkway on the south entrance axis) | 33.774027, -84.396563 | 0° | b07; c04 looks up from about (71, 58) |

The elevated views are not ground-level: g03 and g07 look west from high on CULC, c08 looks south past CULC's north end, and c10 looks west from a tall building to the east.

### Night

- No night photo of CULC was found. The GT News "24 Hours at Clough Commons" images all returned 404.
- Inferred:
  - The building is open 24 hours, so the west gallery reads as a long lit glass strip under the dark brick bar.
  - The interiors use linear LED strips on exposed concrete ceilings (b05, c07), so cool-to-neutral white (about 4000 K, inferred).
  - The south glass box glows above the entrance.
  - The black lantern posts on the paths are lit.

### Photos viewed

URL - local path - what it showed - what it changed. Commons thumbnails are 1280 px from `thumb.wikimedia.org`. BCJ images are from the project page; b01's file name credits P. Warchol, and the others carry no credit in their names.

- **b01**
  - URL: https://www.bcj.com/wp-content/uploads/2015/02/CloughCommons_PWarchol_Main-1024x681.jpg
  - Local: REFS/b01_bcj_warchol.jpg
  - Showed: the whole west facade, frontal, from under an oak at the green's west edge. Lawn and brick-banded paving in front; Bank of America Plaza spire behind.
  - Changed: main reference for the west elevation (bar, bays, gallery, roof profile, height ratios); brick sample.
- **b02**
  - URL: https://www.bcj.com/wp-content/uploads/2015/02/5c-11-40-2-10A_SA3-without-middle-tree-Last-Final-Potoshopping_medium-1224x640.jpg
  - Local: REFS/b02_bcj_warchol.jpg
  - Showed: the view from the SW on the Skiles Walkway plaza looking NE. The SW glass corner, the cantilevered roof plane and silver-screened bays recede north. Price Gilbert and Crosland brick are on the right.
  - Changed: SW corner massing; screens on the bays' south faces; VP2.
- **b03**
  - URL: https://www.bcj.com/wp-content/uploads/2015/02/11-40-03-02A_SH-Last-Final-Potoshopping_medium-807x1024.jpg
  - Local: REFS/b03_bcj_warchol.jpg
  - Showed: interior atrium with bridges, cable rails, round concrete columns, a big stair and a wood-clad desk.
  - Changed: interior palette only.
- **b04**
  - URL: https://www.bcj.com/wp-content/uploads/2015/02/11-40-23A_SA3_SH-Last-Final-Potoshopping_medium-1024x877.jpg
  - Local: REFS/b04_bcj_warchol.jpg
  - Showed: inside the west gallery. A multi-storey glass wall, round columns about 1 m across, mezzanine balconies and wood bleacher steps.
  - Changed: confirmed the double-height gallery and the column size.
- **b05**
  - URL: https://www.bcj.com/wp-content/uploads/2015/02/11-40-28-02A_SA3_SH2-Last-Final-Potoshopping_medium-666x1024.jpg
  - Local: REFS/b05_bcj_warchol.jpg
  - Showed: a study corner with floor-to-ceiling glass on two sides, exterior horizontal blades and linear LED ceiling strips.
  - Changed: night lighting inference.
- **b06**
  - URL: https://www.bcj.com/wp-content/uploads/2015/02/11-40-46A-dup-copy_SH-Last-Final-Potoshopping_medium-1024x881.jpg
  - Local: REFS/b06_bcj_warchol.jpg
  - Showed: the roof terrace. A flat cantilevered steel roof and a horizontal-blade louvre canopy on round posts; grey pavers; tan fountain grasses in low planters; small trees; bistro furniture; the glass wall of the pavilion.
  - Changed: defined the SW roof terrace and the roof-garden materials.
- **b07**
  - URL: https://www.bcj.com/wp-content/uploads/2015/02/6a-11-40-2-56A-second-shoot_medium-e1630012554908-1024x781.jpg
  - Local: REFS/b07_bcj_warchol.jpg
  - Showed: the south glass box straight on, with 8 bays, outrigger shades, the louvre canopy, the name band, recessed doors with 2 columns, a ribbed metal wall to the right, orange umbrellas and bikes.
  - Changed: south face dimensions (33.6 px/m); VP3.
- **b08**
  - URL: https://www.bcj.com/wp-content/uploads/2015/02/J2C2848_SA3-Last-Final-Potoshopping_medium-1024x822.jpg
  - Local: REFS/b08_bcj_warchol.jpg
  - Showed: wood bleacher stair in the gallery, glazing with exterior horizontal louvres, a round column and trees outside.
  - Changed: confirmed the exterior louvres on the gallery glass.
- **c01**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/CULC%2C_Ga_Tech.jpg/1280px-CULC%2C_Ga_Tech.jpg
  - Local: REFS/c01_culc_pano_east.jpg
  - Showed: 2019 fall panorama from the lawn facing east. The whole west facade in low sun, red roof trees, upturned roofs, and yellow and orange trees along the east edge.
  - Changed: roof profile; positions of the pods and pavilion; fall colours.
- **c02**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/CULC%2C_Georgia_Tech.jpg/1280px-CULC%2C_Georgia_Tech.jpg
  - Local: REFS/c02_culc_sw_corner.jpg
  - Showed: the SW corner in 2018. The glass corner and cantilevered roof, layered blades over the ribbon windows, ribbed metal, a roof tree, green cafe umbrellas, dark green bins and a black lantern.
  - Changed: blade layering, umbrella and bin colours; brick sample #A6806D.
- **c03**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/CULC.jpg/1280px-CULC.jpg
  - Local: REFS/c03_culc_east.jpg
  - Showed: late fall 2019, from the lawn facing east. The full facade, punched upper windows, red roof trees and the Bank of America Plaza spire.
  - Changed: window rows; VP1; low-sun colour warning.
- **c04**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/G._Wayne_Clough_Undergraduate_Learning_Commons.jpg/1280px-G._Wayne_Clough_Undergraduate_Learning_Commons.jpg
  - Local: REFS/c04_culc_2011.jpg
  - Showed: 2011, looking up at the south box. The name band, a round column, outrigger shades, the louvre canopy and perforated screens.
  - Changed: confirmed the sign band text and the shade details.
- **c05**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/G._Wayne_Clough_Undergraduate_Learning_Commons_-_Georgia_Institute_of_Technology_-_DSC00776.JPG/1280px-G._Wayne_Clough_Undergraduate_Learning_Commons_-_Georgia_Institute_of_Technology_-_DSC00776.JPG
  - Local: REFS/c05_culc_daderot2014.jpg
  - Showed: early spring 2014 from the SW. The SW glass corner, the cantilevered roof, silver ribbed screens, bike racks, black lanterns, and Price Gilbert brick to the right.
  - Changed: screens, lantern type, bike rack spot; VP2.
- **c06**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Georgia_Tech_Police_John_Deere_1592.jpg/1280px-Georgia_Tech_Police_John_Deere_1592.jpg
  - Local: REFS/c06_culc_gator2025.jpg
  - Showed: 2025, GPS x 61.2, z 55.5. Brick above a glass storefront, a round concrete column about 1 m across, a small glass canopy and a police utility vehicle.
  - Changed: brick sample #BF866B; column size; storefront frames.
- **c07**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/The_Internship_-_panoramio.jpg/1280px-The_Internship_-_panoramio.jpg
  - Local: REFS/c07_culc_internship2012.jpg
  - Showed: 2012, inside the west gallery with film set dressing (large coloured letters on the glass). Wood bleachers, round columns, LED strips, and the lawn outside.
  - Changed: the gallery looks straight onto the lawn; what shows through the glass.
- **c08**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Coca-Cola_Building_as_seen_from_Campus_of_Georgia_Tech..JPG/1280px-Coca-Cola_Building_as_seen_from_Campus_of_Georgia_Tech..JPG
  - Local: REFS/c08_culc_south_coke.jpg
  - Showed: 2012, an elevated view south from north of CULC. The glazed north face, the grey upper volume with solar panels, roof planting at the north end, a round corner column, mixed-colour umbrellas at the NW porch, grey disc-hat poles and black lanterns along the walk, and the Coca-Cola tower.
  - Changed: north face, NW porch, north-side lamp types. The 2012 umbrellas are at the north end, not the south plaza.
- **c09**
  - URL: https://upload.wikimedia.org/wikipedia/commons/e/e4/Skiles_walkway.jpg
  - Local: REFS/c09_skiles_walkway.jpg
  - Showed: Skiles Walkway looking east (heading inferred). A wide concrete walk with an offset red brick band, a tree row and lawn, CULC's grey cladding on the left and steps at the far end.
  - Changed: walkway paving pattern.
- **c10**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Skiles_Walkway%2C_GA_Tech.jpg/1280px-Skiles_Walkway%2C_GA_Tech.jpg
  - Local: REFS/c10_skiles_walkway_crosland.jpg
  - Showed: an elevated view west along Skiles Walkway from a tall building to the east (probably Crosland, inferred). Price Gilbert's white roof, CULC's solar rows and white membrane, and red and orange trees along the walk.
  - Changed: CULC roof surfaces; walkway trees.
- **c11**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/Panorama_of_the_midtown_Atlanta_skyline_from_the_rooftop_garden_of_the_Clough_Undergraduate_Learning_Commons_at_Georgia_Tech%2C_October_2015.jpg/1280px-Panorama_of_the_midtown_Atlanta_skyline_from_the_rooftop_garden_of_the_Clough_Undergraduate_Learning_Commons_at_Georgia_Tech%2C_October_2015.jpg
  - Local: REFS/c11_roof_pano.jpg
  - Showed: October 2015 panorama from the roof garden to the Midtown skyline, with the cable railing at right. GPS x 89.8, z -13.6.
  - Changed: railing design; the roof as a vantage point.
- **c12**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/4/43/Roof_Terrace_plaque%2C_CULC.jpg/1280px-Roof_Terrace_plaque%2C_CULC.jpg
  - Local: REFS/c12_roof_plaque.jpg
  - Showed: a bronze plaque, "Class of 1960 Roof Terrace", dedicated 24 September 2011, set in buff precast panels.
  - Changed: terrace name and date; paver colour.
- **c13**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/CULC_Model.jpg/1280px-CULC_Model.jpg
  - Local: REFS/c13_culc_model.jpg
  - Showed: a white sectional architect's model at the April 2010 groundbreaking tent. Floor plates, upturned roof planes, the glass roof pavilion and a light pod.
  - Changed: confirmed the roof elements and the stepped section.
- **c14**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Campus_under_Construction_-_panoramio.jpg/1280px-Campus_under_Construction_-_panoramio.jpg
  - Local: REFS/c14_culc_construction.jpg
  - Showed: the 2010 excavation with trucks and fencing, and downtown towers behind.
  - Changed: history only.
- **c15**
  - URL: https://news.gatech.edu/archive/sites/default/files/uploads/images/gallery_images/18c10302-p6-008.jpg
  - Local: REFS/c15_gtnews_culc_ground_008.jpg
  - Showed: 2018 fisheye from inside an open lawn hatch looking up, with CULC across the lawn.
  - Changed: the round lawn hatches are cistern access.
- **c16**
  - URL: https://news.gatech.edu/archive/sites/default/files/uploads/images/gallery_images/18c10302-p6-020.jpg
  - Local: REFS/c16_gtnews_roofgarden_020.jpg
  - Showed: 2018 close-up of sedum on the CULC roof, with an irrigation head and a grey paver edge.
  - Changed: sedum colours.

### Inferred

- **Level stack** (not confirmed):
  - L1 at the west and north grade (y about 0 to +1).
  - L2 at about y +4. This matches the south plaza; Wikipedia puts Kaldi's on the second floor, and the OSM Kaldi's node is at the south entrance.
  - L3 and L4 in the brick bar (y about 7 to 16).
  - L5 in the upper volume at roof-garden level (y about 16 to 23).
  - Floor-to-floor is about 4-4.5 m.
- The brick bar is about 16-18 m deep. The upper volume fills the east part of the roof (x about 82-109).
- **Roof garden:** a strip on the bar's roof, about 17-20 m deep over about 90-95 m. That gives about 1,700 m², which matches the 18,000 sq ft figure. The "Class of 1960 Roof Terrace" probably names this garden; the plaque's position is unknown.
- **Roof object positions,** from c01 proportions along the facade:
  - The two light pods at about z -27 to -7.
  - The large pavilion at about z 10 to 20.
- **Bay screens:** silver screens on the bays' south faces, glazed west and north faces.
- **No public west doors:**
  - No OSM path reaches the west face, and no door shows in b01, c01, c03 or g08.
  - The 1 m stone wall at x 50 and a planting strip run in front of the gallery.
  - BCJ does mention pedestrian crossings and east-west view lines through the building.
- **Height comparison:** the glass box top (about 14.9 m above the plaza at y +4) and the bar parapet (about 16 m above the lawn side) put both near y 16-19. The difference is within the ±2 m error.
- **Night look:** see Night.

### Open questions

For the user:
- Should the roof garden be reachable on foot, a landing spot, or only seen from below?
- Should the gallery show a simple interior through the glass (round columns, wood bleachers, LED strips), or use emissive or reflective glass only?
- DESIGN.md fixes the date at 10 October. Should the roof and east-edge trees be green (likely accurate then) or the November reds of c01 and c03?

Not resolved by research:
- Exact floor elevations.
- Whether any west-gallery doors exist.
- Exact pod and pavilion footprints.
- The east elevation (not photographed).
- Current umbrella colours.
- Whether Kaldi's still operates. The OSM hours are Mo-Fr 09:00-15:00.

---

## Tech Green

### Identity

- **Name:** Tech Green, GT space number 358. The Student Center calls it the campus quad.
- **OSM:** way/178721865, with landuse=grass, name "Tech Green" and gatech:BLDG_TYPE "Green Space".
- **Position:** centroid 33.774662, -84.397329, which is the project origin.
- **Built:** with CULC in 2010-2011 (c14, g05). The plaque (g04) gives the dedication year as 2011 and credits the Class of 1960, at its fortieth reunion, with part of the initial funding.
- **Landscape architect:** Richard Burck Associates; total cost $1,750,000 (schooldesigns.com).
- **Context:**
  - SAH ties the enlargement of the green, including open space over the cistern, to the CULC project.
  - schooldesigns.com calls it the largest open space on campus.
- **Before:** a parking lot (Wikipedia on CULC's site) and lawn. A Commons caption calls the earlier space "Yellow Jacket Park" (not verified elsewhere).
- **Current notice:** the Student Center page says a campus utility construction project affects part of Tech Green and all of Tech Walkway West from 28 October 2026 through February 2027. This is ongoing as of this date. "Tech Walkway West" is probably the west part of Skiles Walkway (inferred).

### Outline and size

- **OSM lawn polygon:**
  - A rectangle rotated about 1°: about 78 m east-west by 114 m north-south.
  - Area 8,858 m² (2.19 acres).
  - Corners: NW (-38.0, -57.6), NE (39.9, -56.5), SE (38.2, 57.1), SW (-39.8, 55.9).
- **Open turf:** the official layout aerial (m02) shows open turf only to about z +45. South of that, the polygon is a tree grove (inferred, ±5 m).
- **Quoted sizes:** GT News gives 3.2 acres, which includes the promenades and edges. A search snippet (not verified) gives over 100,000 sq ft.
- **Capacity:** 10,000 as-is (Student Center page).
- **Surface:**
  - No paths cross the interior.
  - Several round steel hatch lids, about 1 m across and flush with the turf, are scattered over the north half (g01; at least 6 visible). These are cistern access (c15).
- **Edge detail** (g01): turf, then a steel trench grate about 0.4-0.5 m wide, then a red brick band, then concrete paving.

### Paths and paving

- **The four sides.** All are concrete and lit, and OSM tags them as shared foot and cycle paths (highway=cycleway, lit=yes):
  - West path: x -43, about 7 m wide.
  - North path: z -61, about 6.5 m wide. It continues east past CULC's north side to 4th St NW, which has a sett surface.
  - East promenade: x 42.5, about 7 m wide.
  - Skiles Walkway: z 72-74, about 6 m wide. The Student Center calls it "Tech Walkway". East of x 90 it climbs 5 flights of steps toward Price Gilbert and Crosland.
- **Connections:**
  - Atlantic Drive leaves the NW corner northward (OSM cycleway). It is red brick herringbone with light granite bands (g09).
  - Plum Street (pedestrian, concrete) leaves near the NE corner northward (x about 53-66).
  - Diagonal paths run off to the west at the corners (OSM ways 367446202, 1026024006).
  - The CULC south entrance path (x 70) leaves Skiles Walkway northward.
- **Paving:**
  - Concrete in panels of about 1.5 m (saw-cut joints), framed by red brick bands about 0.3 m wide roughly every 3 m. These are by-eye estimates from g02 and g07, scaled against the food trucks in g07.
  - Skiles Walkway (c09) has one wide offset brick band along its length.
- **Walls:** low stone walls, tagged height 1 m in OSM:
  - Along the west path (x about -49, z -41 to 45).
  - Along the east promenade's CULC side (x about 50, z -56 to 60).
  - In segments along the south edge (z about 67-68), with gaps for access.
  - Whether they work as seat walls (about 0.45-0.6 m on the path side) is inferred.
- **South edge:** stepped terraces with tables under a grid of trees (g03).

### Edges: which buildings on which side

- **East:** CULC's whole 100 m west facade, about 25 m from the turf edge. In between: the east promenade, the stone wall at x 50 and a planting strip with a second tree row (m02). Food trucks park on the east promenade (g07).
- **North:**
  - Beyond the north path: small lawns, bike parking (capacity 22 at x 0-13, z -76 to -68) and a plaza of diagonal paths with power outlets.
  - Then the Van Leer Building (ECE, way/42706132, x -17 to 47, z -174 to -81). It has a white precast grid facade over a brick plinth wall (p02, g02), and a round drum building sits directly north of the lawn's west half (m02).
  - A second grid-facade building with a white satellite dish on its roof shows to the NNE in g02 (not identified).
  - Bunger-Henry is to the NW (way/43332735).
- **West:**
  - The west path, a tree row and the stone wall.
  - Then a wooded slope of large old oaks and magnolias.
  - Einstein sits at the NW corner. The Kessler Campanile and its fountain plaza (a separate landmark) are to the SW.
  - Further west are the Ferst Center and DramaTech (not researched here).
- **South-west:** the John Lewis Student Center (relation/3178621, x -159 to -66, z 20 to 112; OSM credits Cooper Carry and Workshop Architects). SAH describes FABRAP's original Student Center as a broad red brick block that answers CULC across the green.
- **South:**
  - The tree grove and Skiles Walkway.
  - Beyond the walkway: lawns, bike racks (capacity 32 at x 39-49, z 78-84), and the Skiles Building to the SE (relation/302115, x 57 to 142, z 88 to 145, architect A. Thomas Bradbury).
  - OSM also has a small building tagged "Reck Garage" at about (-60, 133); not researched.

### Stage and plaza

- **No permanent stage** is visible in any photo or the official layout. The Student Center provides the space as is, and staging costs extra.
- **Event staging is temporary.** For example, Couchella 2024 used a low black deck with a white aluminium truss tower, speakers and LED par lights (g13).
- **The permanent plaza** nearby is the Campanile fountain plaza and amphitheatre at the SW, outside the lawn. It has radial tan pavers around a round pool (p04, g14).
- **The south grove** has stepped terraces with tables (g03).

### Trees and planting

- **Interior:** the open turf has no trees.
- **East edge:** about 10 young trees in mulch rings just inside the turf edge, about 10 m apart (m02, g07, g02). They were about 6-9 m tall in 2018. Fall colour runs yellow to orange to red in November (c01, c03). A second tree row stands between the promenade and CULC.
- **West edge:** a tree row of about 10-12 trees between the turf and the west path (m02). Behind it are big old oaks (b01's foreground oak, p01) and a group of southern magnolias (p01, p02).
- **South:** a grove about 25 m deep from z about 45 to the walkway, with trees in rows, mulch beds, hammocks (g02) and terraces (g03).
- **North:** open; trees only at the NE and NW corners. A grid of trees north of the north path at x 15-54, z -110 to -104.
- **Species:** a search snippet of the GT arboretum tour (page not reachable) lists bay magnolia, northern red oak, willow oak, Princeton elm, winged elm, bald cypress and cherrybark oak. No species is confirmed for any specific tree.
- **Lawn:** striped mown turf (g08), with worn brown patches by late summer (g07).

### Lamps, banners, benches, hammocks, other furniture

- **Lamps:** black GT lantern posts along all promenades (g02, g07, g09, c05). Each has a fluted bell base, a round shaft and a lantern head with tapered glass and a finial. About 4 m tall (inferred), spaced about 15-20 m.
- **Other lamp type:** north of the green, light-grey poles with disc "hats" (c08, p07).
- **Banners:** none seen in any photo, and no banner arms on the lanterns.
- **Seating:**
  - The stone walls.
  - Movable white metal chairs on the lawn (g02).
  - Terrace tables in the south grove (g03).
  - Bistro sets at the CULC cafe plazas.
- **Hammocks:** hammocks hung between black steel posts in the mulch bed at the SE part of the grove (g02, two visible). A 2018 Plainsman report, seen only as a search snippet, mentions nine hammocks. Current status unknown.
- **Utilities** (official layout, m02):
  - GTPD emergency phones at the NW, NE and SW corners.
  - Water access at the NE corner. OSM drinking water is at (35.5, -64.8), with a waste basket next to it.
  - Single outlets and power boxes north of the green, in the south grove and around the Campanile.
- **Cameras:** OSM has "Raven" surveillance points at (41.9, -55.8) and (-54.7, 82.4).
- **Bins:** dark green trash and recycling bins (c02, c05, c08).

### Sculptures and plaques

- **Albert Einstein Monument** (OSM node/5182239001, (-48.5, -48.3), 33.775097, -84.397854). GT Arts places it at the top of Tech Green.
  - Robert Berks (1922-2011), bronze; cast in 2002 and installed at GT in 2015 (GT Arts).
  - The plaque (g10) calls it one of three such sculptures, dedicated 2015.
  - A seated, rough-textured figure holding a sheet of equations, on a curved three-step light-grey granite bench with a dark round dais (g11, g12).
  - Dedication on 23 October 2015, and its being the last of three casts, come from search snippets only.
  - Figure height is about 3.7 m (12 ft) if it matches the Washington figure (inferred).
- **Tech Green plaque** (g04): a dark bronze disc with raised light lettering, in a radial red-brick ring set into concrete paving, with brick bands leaving in four directions. Its location is not known; probably a path junction (inferred).
- **Nearby, off the green:**
  - The Kessler Campanile, a stainless-steel stepped obelisk (p04, g14), at the SW.
  - The Koan statue (Portman, fiberglass, OSM) at (74.7, -93.6), north of CULC.

### Under the lawn: the cistern

GT News, "Hidden Georgia Tech: The Cistern System at Tech Green":
- The system is a series of 30,000-gallon containers feeding one 750,000-gallon container, under 3-4 ft of soil.
- Total storage is 1.4 million gallons, and the vault has a 2 ft thick concrete ceiling.
- It supplies CULC's toilets and urinals, irrigation of the green and the CULC roof garden, and the Kessler Campanile fountain.
- It can keep supplying water for up to 28 days without rain.

AECOM adds that it collects all site stormwater with an 89 % reuse rate. schooldesigns.com says it harvests a 22-acre watershed.

What shows at the surface: the round flush hatches (g01, c15). The monitoring station mentioned by GT News was not seen.

### Typical use

- **Booked events:** the Student Center lists graduation ceremonies, festivals, fairs, exhibits and displays, receptions and parties, athletic events, luncheons, outreach events, games and concerts. Reservations are for GT departments and student organisations, made 3 weeks to 1 year ahead.
- **Couchella**, the Georgia Tech Musician's Network music festival:
  - 20 September 2024 was its 10th anniversary, held on Tech Green (hg.gatech.edu node 677215, g13).
  - A listing for 17 October 2026 was seen only as a search snippet.
- **1000 Couches:** 28 March 2025 (search snippet only).
- **Everyday use:**
  - Students sitting and lying on the lawn (g06, g07).
  - Hammocks (g02).
  - Food trucks on the east promenade at lunchtime (g07).
  - Through traffic on all four paths.

### Materials and colours (hex)

| Material | Base | Main | Top | How |
|---|---|---|---|---|
| Lawn (close to DESIGN.md #6B9A45) | #5E7F2E | #6F9136 | #88A846 | sampled |
| Concrete paving (matches DESIGN.md sidewalk #C8C2B4) | #B3AEA2 | #C9C4B8 | #DAD6CC | sampled |
| Brick bands (matches DESIGN.md #9C5B45) | #6E4038 | #9C5642 | #B8674A | sampled |
| Stone walls | #A9A498 | #C4BFB3 | #D9D5CB | by eye |
| Lantern posts | #1F1F1E | #2A2A28 | #3A3A37 | by eye |
| Disc-hat poles, north | #8F9191 | #A9ABAB | #C2C4C4 | by eye |
| Mulch | #5E3826 | #7A4A33 | #8F5B40 | by eye |
| Trench grate and hatch lids | #3A3A38 | #4A4A48 | | by eye |
| Atlantic Drive granite bands | #B3B5B1 | #C6C8C4 | #D6D8D4 | by eye (g09); the brick matches the bands above |
| Einstein bronze | #6E6253 | #8A7A66 | #B5A58E | sampled |
| Einstein granite bench | #A9AAA8 | #B9BAB8 | #CFCFCC | sampled |
| Einstein dais | | #3A3A3A | | sampled |
| East-edge trees, November | #B8452A | #D9772C | #D8A93A | by eye: red / orange / yellow (c01, c03). Use DESIGN.md oak foliage #4F7A33 for green season. |

### What reads from 20-60 m

1. One big open, slightly sloping lawn with crisp edges, dominated by CULC's long brick-and-glass front on the east.
2. Straight wide concrete promenades with red brick banding and rows of black lanterns.
3. A single row of young trees inside the east edge; a dense grove to the south; big old oaks to the west and south-west.
4. Einstein on his granite bench at the NW corner.
5. Event clutter when present: food trucks, tents, a truss stage, chairs.

### Viewpoints (eye height 1.6 m)

| ID | x, z | lat, lon | Heading | Matches |
|---|---|---|---|---|
| TG1 | 38, -62 (NE corner) | 33.775221, -84.396919 | about 225° | g01 |
| TG2 | 43, 55 (east promenade near the SE corner) | 33.774163, -84.396865 | about 345° | g02 |
| TG3 | -30, -45 (NW part of the lawn) | 33.775067, -84.397654 | about 140° | g08 (position inferred from the facade receding south and the Coca-Cola tower at the right edge) |

### Night

- **g14** (December 2011, Campanile fountain at the green's SW):
  - The pool rim is lit amber from under the coping, and the jets are lit warm.
  - The Campanile shaft carries red and green LED stripes, possibly seasonal.
  - Area lights look orange, like sodium.
  - Building windows are lit.
- No current night photo of the lawn was found.
- Inferred: warm-white lantern heads along all four paths, a dark lawn interior, and CULC's lit gallery as the brightest edge.

### Photos viewed

- **g01**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Tech_Green%2C_Georgia_Tech.jpg/1280px-Tech_Green%2C_Georgia_Tech.jpg
  - Local: REFS/g01_green_sw.jpg
  - Showed: from the NE corner looking SW. Open turf with round flush hatches, the trench-grate and brick-band edge, and a line of oaks.
  - Changed: edge detail, hatches, open interior; TG1.
- **g02**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/0/02/Tech_Green.jpg/1280px-Tech_Green.jpg
  - Local: REFS/g02_green.jpg
  - Showed: from the east promenade looking NNW. A mulch bed with trees and two hammocks on black posts, a black GT lantern, banded paving, a white chair, east-edge trees in mulch rings, Van Leer, and a building with a white dish.
  - Changed: lamp, hammock and paving details; north-edge buildings; TG2.
- **g03**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/4/46/Tech_Green_-_Georgia_Institute_of_Technology.jpg/1280px-Tech_Green_-_Georgia_Institute_of_Technology.jpg
  - Local: REFS/g03_green_from_culc.jpg
  - Showed: 2014, from high on CULC looking west. The lawn, stepped terraces under a tree grid at the south edge, the Campanile and Student Center beyond, and big oaks.
  - Changed: south and SW edges.
- **g04**
  - URL: https://upload.wikimedia.org/wikipedia/commons/2/25/Tech_Green_plaque.jpg
  - Local: REFS/g04_green_plaque.jpg
  - Showed: the bronze Tech Green disc in a radial brick ring, with brick bands crossing concrete. Dedicated 2011; Class of 1960 funding at their 40th reunion.
  - Changed: dedication facts; plaque design.
- **g05**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Campus_under_construction_-_panoramio.jpg/1280px-Campus_under_construction_-_panoramio.jpg
  - Local: REFS/g05_construction2.jpg
  - Showed: 2010 construction fencing across the site, seen from a lawn to the north, with the Coca-Cola tower.
  - Changed: history only.
- **g06**
  - URL: https://news.gatech.edu/archive/sites/default/files/pictures/feature_images/hidden_ga_tech_story_cistern.jpg
  - Local: REFS/g06_gtnews_cistern_feature.jpg
  - Showed: the GT News banner. Tech Green with CULC behind, students on the lawn, and a graphic door showing the cistern interior.
  - Changed: lawn use; the cistern feature.
- **g07**
  - URL: https://news.gatech.edu/archive/sites/default/files/uploads/images/gallery_images/18c10302-p6-021.jpg
  - Local: REFS/g07_gtnews_green_021.jpg
  - Showed: 2018, from the CULC roof near its NW end looking WSW (position inferred). Two food trucks on the east promenade, young trees in mulch rings about 10 m apart inside the edge, lanterns, banded paving, worn turf, and the Student Center.
  - Changed: food-truck spot, tree spacing, paving scale.
- **g08**
  - URL: https://www.studentcenter.gatech.edu/sites/default/files/space_alt_images/20C10006-P15-002-Web%20Use%20-%201%2C000px%20Wide.jpg
  - Local: REFS/g08_studentcenter_20C10006.jpg
  - Showed: spring, from the NW part of the lawn looking SE. CULC's facade receding south, glass bays with light grid frames, light pods and upturned roofs, white roof vents, striped turf, and Skiles and the Coca-Cola tower at right.
  - Changed: the bays' glazed faces; roof elements; brick samples #AA7E60 and #C29773; TG3.
- **g09**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Atlantic_Drive%2C_Georgia_Tech.jpg/1280px-Atlantic_Drive%2C_Georgia_Tech.jpg
  - Local: REFS/g09_atlantic_drive_from_green.jpg
  - Showed: August 2018, Atlantic Drive north from the NW corner. Brick herringbone with granite bands, black lanterns, a grassy bioswale, a brick wall with bike racks, and "share the path" signs.
  - Changed: Atlantic Drive surface.
- **g10**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Albert_Einstein_Monument_at_the_Georgia_Institute_of_Technology.jpg/1280px-Albert_Einstein_Monument_at_the_Georgia_Institute_of_Technology.jpg
  - Local: REFS/g10_einstein_plaque.jpg
  - Showed: November 2019, the bronze donor plaque on a grey granite block: Berks, one of three sculptures, dedicated 2015.
  - Changed: Einstein facts.
- **g11**
  - URL: https://arts.gatech.edu/sites/default/files/2025-10/einstein_1.jpg
  - Local: REFS/g11_einstein_arts1.jpg
  - Showed: the seated rough bronze on a curved, stepped light-grey granite bench, with lawn and trees behind.
  - Changed: statue form; bronze and granite colours.
- **g12**
  - URL: https://arts.gatech.edu/sites/default/files/pub_art/einstein_2.jpg
  - Local: REFS/g12_einstein_arts2.jpg
  - Showed: a close-up of the bronze sheet of equations.
  - Changed: bronze highlight colour.
- **g13**
  - URL: https://hg.gatech.edu/sites/default/files/styles/740xx_scale/public/2024/10/01/Screenshot%202024-10-01%20at%209.57.38%E2%80%AFAM.png
  - Local: REFS/g13_couchella2024.png
  - Showed: Couchella 2024. A band on a low temporary stage with a white truss tower, speakers and LED pars, and trees behind.
  - Changed: event staging is temporary.
- **g14**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Fountain_%40_Night.JPG/1280px-Fountain_%40_Night.JPG
  - Local: REFS/g14_campanile_fountain_night2011.jpg
  - Showed: December 2011 at night. The Campanile fountain with an amber-lit rim and warm jets, the Campanile with red and green LED stripes, and orange area lights. The photo's geotag is wrong.
  - Changed: night palette at the SW edge.
- **m02**
  - URL: https://www.studentcenter.gatech.edu/sites/default/files/space_alt_images/Tech%20Green%20Layout.png
  - Local: REFS/m02_techgreen_layout_official.png
  - Showed: the official annotated aerial. The turf rectangle, tree rows, south grove, Campanile Fountain, the round drum to the north, and icons for outlets, power boxes, emergency phones and water.
  - Changed: open-turf extent; tree layout; utility positions.
- **p01**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/Georgia_Tech%2C_Atlanta%2C_GA%2C_USA_-_panoramio_-_Idawriter_%283%29.jpg/1280px-Georgia_Tech%2C_Atlanta%2C_GA%2C_USA_-_panoramio_-_Idawriter_%283%29.jpg
  - Local: REFS/p01_idawriter3_nw.jpg
  - Showed: GPS x -29.5, z -52.4. A pre-construction lawn with a bench, a big oak, a magnolia group, orange safety fencing and the Coca-Cola tower.
  - Changed: history; west-side tree types.
- **p02**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Georgia_Tech%2C_Atlanta%2C_GA%2C_USA_-_panoramio_-_Idawriter_%285%29.jpg/1280px-Georgia_Tech%2C_Atlanta%2C_GA%2C_USA_-_panoramio_-_Idawriter_%285%29.jpg
  - Local: REFS/p02_idawriter5_n.jpg
  - Showed: GPS x -26.5, z -66.8. The Van Leer Building's white precast grid over a brick plinth wall, its sign, and a southern magnolia.
  - Changed: north-edge building look.
- **p03**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Georgia_Institute_of_Technology_-_panoramio_-_Idawriter_%283%29.jpg/1280px-Georgia_Institute_of_Technology_-_panoramio_-_Idawriter_%283%29.jpg
  - Local: REFS/p03_git_idawriter3_se.jpg
  - Showed: GPS x 43.9, z 74.7. An unidentified brick building with narrow windows, a big bare tree and the Coca-Cola tower.
  - Changed: not used.
- **p04**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Georgia_Institute_of_Technology_-_panoramio_-_Idawriter_%282%29.jpg/1280px-Georgia_Institute_of_Technology_-_panoramio_-_Idawriter_%282%29.jpg
  - Local: REFS/p04_git_idawriter2_sw.jpg
  - Showed: GPS x -68.2, z 46.7. The Kessler Campanile, stainless with stacked plates, at its round pool, with radial pavers and steps.
  - Changed: SW-edge context only.
- **p05**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/1/10/Georgia_Tech%2C_Atlanta%2C_GA%2C_USA_-_panoramio_-_Idawriter_%284%29.jpg/1280px-Georgia_Tech%2C_Atlanta%2C_GA%2C_USA_-_panoramio_-_Idawriter_%284%29.jpg
  - Local: REFS/p05_idawriter4_sw.jpg
  - Showed: GPS x -69.2, z 64.5. A red brick building with a round window and a stair (the Student Center's east side, inferred from the GPS), and trees.
  - Changed: SW-edge context.
- **p06**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Ramblingphoto.jpg/1280px-Ramblingphoto.jpg
  - Local: REFS/p06_ramblingphoto2018.jpg
  - Showed: sheet music; irrelevant.
  - Changed: nothing.
- **p07**
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/6/69/Georgia_Institute_of_Technology_-_panoramio_-_Idawriter_%281%29.jpg/1280px-Georgia_Institute_of_Technology_-_panoramio_-_Idawriter_%281%29.jpg
  - Local: REFS/p07_git_idawriter1_north.jpg
  - Showed: GPS x 73.7, z -115.1. Unidentified buildings north of CULC and disc-hat lamp poles.
  - Changed: only confirms the disc-hat poles north of CULC.

Not counted as photos:
- `REFS/m01_osm_map_grid.png`: stitched OSM standard tiles with a 50 m grid, used for plan checks; © OpenStreetMap contributors.
- `REFS/aerial_tiles/test_16.jpg`: a USGS tile that was downloaded but never opened.

### Inferred

- The open turf ends at about z +45, and the polygon south of that is grove (from m02 proportions).
- The low walls work as seats.
- The lantern height is about 4 m. The lantern colour temperature at night is warm white.
- The plaque sits at a path junction.
- "Tech Walkway West" equals the west part of Skiles Walkway.
- TG3's camera position.
- The Einstein figure height.

### Open questions

For the user:
- Model Tech Green in its normal state, or with the 28 October 2026 to February 2027 utility construction on part of the green and Tech Walkway West?
- Include hammocks and food trucks as ambient props? The hammocks' current status is unconfirmed.
- Is Tech Green a Dining Wars capture zone? If so, does CULC's Kaldi's count as a food spot?

Not resolved by research:
- The exact turf and grove boundary.
- Tree species per position.
- The plaque location.
- Present-day night lighting.

---

## Game-relevant facts (short, factual)

- **Capacity and use:** Tech Green is the official Campus Quad, with a capacity of 10,000. It hosts graduation ceremonies, festivals, concerts (Couchella) and food trucks.
- **Open arena:** the turf is about 78 m by 104 m, with no paths or trees inside. The only surface objects are flush hatches.
- **Shared paths:** all four edge paths are tagged for bikes, so bikes and scooters belong there. Skiles Walkway turns into 5 flights of steps east of x 90.
- **Always open:** CULC is open about 24 hours a day, so its gallery is lit at all hours.
- **Coffee:** Kaldi's Coffee sits at the south entrance (OSM hours Mo-Fr 09:00-15:00).
- **Roof garden:** about 1,700 m² on the brick bar at about y 16, overlooking the whole green. It is a natural vantage or landing point.
- **Cistern:** under the turf is a 1.4 million gallon cistern. The round hatches are real, a possible hidden-place hook.
- **Einstein:** the statue at the NW corner is a recognisable meeting point.

## Sources

- Wikipedia, "Clough Undergraduate Learning Commons": https://en.wikipedia.org/wiki/Clough_Undergraduate_Learning_Commons
- Robert M. Craig, "Wayne Clough Undergraduate Learning Commons", SAH Archipedia: https://sah-archipedia.org/buildings/GA-01-121-0100 (node 81153)
- Bohlin Cywinski Jackson project page: https://www.bcj.com/projects/academic/georgia-institute-of-technology-g-wayne-clough-learning-commons/
- BCJ news, LEED Platinum: https://www.bcj.com/news/clough-undergraduate-learning-commons-achieves-leed-platinum/
- AECOM project page: https://aecom.com/benelux/projects/clough-undergraduate-learning-center/
- GT News, "Hidden Georgia Tech: The Cistern System at Tech Green": originally news.gatech.edu/features/hidden-georgia-tech-cistern-system-tech-green, read via the news.gatech.edu archive `.shtml` copy.
- schooldesigns.com, "Georgia Institute of Technology, Tech Green": https://schooldesigns.com/Projects/georgia-institute-of-technology-tech-green/
- Student and Campus Event Centers, Tech Green: https://www.studentcenter.gatech.edu/outdoor-spaces/space/tech-green
- GT Arts, Albert Einstein: https://arts.gatech.edu/public-art/albert-einstein
- GT news hub (hg.gatech.edu), node 677215, "Couchella Celebrates 10th Anniversary".
- OpenStreetMap via the project cache (`data/raw/osm_core.json`), plus Nominatim (6 lookups).
- Project DEM tiles (`data/raw/tiles`).
- Search snippets only, not verified on the page:
  - The Plainsman (2018) on hammocks.
  - GT arboretum tour species.
  - The Einstein dedication date and cast number.
  - 1000 Couches (2025).
  - Couchella 2026 listing.
  - "Over 100,000 sq ft".

---

## Rebuild 2026-12-08 (CULC model): new sources and the numbers `src/landmarks/culc.js` now follows

New photos viewed (local copies outside the project, in the session scratchpad `wf16/web/`; can be cleared):
- **h_aerial**: https://hg.gatech.edu/sites/default/files/images/gt_clough_commons_aerial_photo_aug_2011_0.jpg. An August 2011 aerial from the NW. Changed: whole roof layout (see below). Main source for the rebuild.
- **b01 full**: https://www.bcj.com/wp-content/uploads/2015/02/CloughCommons_PWarchol_Main.jpg. Measured at about 10 px/m: the bar is about 10 m tall; both window rows are runs of ~1.5 m windows; the L5 front behind the rail is brick with punched windows.
- **12e7010**: https://hg.gatech.edu/sites/default/files/images/12e7010-p1-002_0.jpg (south face) and **cloughroof-3**: https://hg.gatech.edu/sites/default/files/images/cloughroof-3_0.jpg (PV rows).

Corrections to the notes above:
- The user's in-game view at 33.77435, -84.39667 is x 61, z 34: the **south-west** corner over bay C, not the south-east.
- One flat parapet line all round; only the ground slopes. Bays A and B rise 0.4 m above the coping with white caps; bay C is flush with it and runs from the bar underside.
- The glass corner box (x 63.6-78.7, z 44.5-51.4) is flush with the parapet. Its top is a paved terrace with planters, railed on the W, S and E edges, under the louvre canopy. The canopy stands on posts on that terrace (two cross beams, eleven outriggers): it cantilevers about 5 m south, 3 m west and past the box to the east.
- There is no free-standing roof plate west of the bar. The "Class of 1960 Roof Terrace" is the paved SW terrace: over the brick block (z 33-44.5) and the box top, beside a louvre pergola over a grass bed south of the pavilion.
- L5 (y 16-20.6) is a brick storey set back to x about 80. The light-grey volume (x 85-108, z -45..10, top about 23.5) sits behind it, with a louvred penthouse at its north end and PV over most of its roof. A taller SE box (x 88-108, z 10-42, top about 25.5) carries 7 steep solar hot-water racks. South of it: an L5 glass room with five round columns under a flat white roof at y 21, cantilevered about 3 m past the screens.
- Pods: z -24..-12 and -4..8, glass fronts on the L5 line. Pavilion: z 12-34, west glass at x 73, V roof (valley 22, tips 25 / 23.6) cantilevered 6 m west to x 67 on a valley beam, with square steel columns in the glass.
- South face east of the box: storefront about 4.5 m tall at L1; above it brick with narrow windows and four silver screens (5.5 m wide, 0.6 m off the wall). In the game the plaza rises about 4.5 m along this face, so the storefront steps with the grade.
- Entrance soffit: 4.3 m over the plaza (b07).

Still open: the real plaza is about level (y +4) and the in-game terrain is not; the game grade under the west gallery's south end leaves only about 2.3 m under the bar (ground owner).

## Fixes 2026-12-09 (from the wf16 review)
- Paving: `culc.js` lifts the plaza, porch and colonnade paving 0.2 m over the terrain (to cover the ground's footway ribbons). The player walked on the terrain, so feet sank 0.2 m. Each paved rectangle now also adds walkable colliders (`culc:pave`) in small cells at the paving height (cells per 5 m grid square, sized so neighbouring tops differ by about 0.1 m). Measured: feet within 0.03 m of the paving on average.
- Plaza level in front of the glass box (x 59-66, z 44-60): the in-game terrain there is already 3.9-4.2, level within 0.3 m, which matches the photo measurements above (south plaza about y +4, entrance soffit 4.3 m over it). It was not lowered to 2.5-3. The plaza east of the box still rises about 4.5 m along the south face (open, ground owner).
