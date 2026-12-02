# Peters Parking Deck: research (courts on the roof)

Slug `peters_deck`. Exterior only. Projection: x = (lon + 84.39733) * 92530.6, z = -(lat - 33.77466) * 110574
(+x east, +z south). Game ground y = absolute elevation - 284.1 m, the same datum as `data/terrain.bin.gz`. Headings
are compass degrees (0 = north).

**Orientation correction.** The brief puts 4th Street on the south and Bobby Dodd Way on the north. That is reversed.
**4th Street NW is the north edge** (z ≈ -130) and **Bobby Dodd Way is the south edge** (z ≈ +78). Bobby Dodd Stadium
is south of BDW. Fowler St is the west edge (x ≈ 300-325) and Brittain Dr (one-way southbound) is the east edge
(x ≈ 392-400). McCamish Pavilion is not a neighbour: it is about 600 m north (z ≈ -650). The "Bobby Dodd side" is the
south strip facing BDW and the stadium's north plaza.

**User request.** "fix peters parking deck to have the basketball courts and pickleball courts on the top" and "make
peters more accurate". Answer: the roof has **two raised court slabs**. The north slab has **4 tennis courts with 8
pickleball courts lined over them**. The south slab has **2 full basketball courts**, and the roller-derby practice
track shares that slab. Open-air parking sits one level lower and wraps the court slabs on the north, east, middle and
south.

---

## Peters Parking Deck

### Identity
- Official: **Peters Parking Deck**, GT building 8, PTS zone **E52**. GT lists it as gated faculty/staff parking. OSM
  `short_name` is "Peters Parking". Students say "Peters Deck" or "Peters". Address: 741 Fowler St NW (Mercury event
  pages, Foursquare). PTS also lists 661 Fowler St NW.
- Year and architect: **not found**. The deck is cast-in-place or precast concrete with wide spandrels, a 1970s-80s
  look (inferred).
- OSM: **w42706659** (building=yes, amenity=parking, layer=1, no height tag). `world.json` gives it h = 190 dm.
  Court pitches on its roof: **w304530486, w304530487, w106446328, w304530485** (tagged "tennis", concrete) and
  **w106446325, w304530488** (basketball). The brief listed only one basketball pitch. There are two.
- **Not part of the deck:** w43074354 (x 300-338, z -71..+64) is a strip about 4 m wide along Fowler. Its geometry
  matches Fowler's east-side parallel-parking lane (Fowler is tagged `parking:right=parallel`, zone E44). w43074775
  (x 289-296, z -116..-99) is a 2.5 m strip on Fowler's west side. Neither is deck parking.
- Centre: 33.774931, -84.393547 → **x 350, z -30**. Footprint ring: x 306..393, z -128..+65, about 87 x 193 m. The
  ring's long axis runs at bearing **164°** (NNW-SSE), parallel to Fowler.

### Size and levels
Grade from the DEM (game y): the deck floor reads flat at **-8.9** under the whole footprint, which is the bare-earth
fill at the lowest level. Other grades: 4th St at the north-west corner -7.4 to -8.8. Brittain Dr about -8.0 for its
whole length. BDW at the south-east -3.8 to -4.6. Fowler rises south: -7.4 at 4th St, -5.2 at z -90, -3.3 at z -35,
+1.3 at z 0, +2.3 at z +60.

Shadow lengths in three aerials give the stepping (shadows were measured against parked cars):

| Level | What is there | Game y (top of slab) | Above Brittain/4th grade | Evidence |
|---|---|---|---|---|
| L1 | covered parking at grade, open sides | -8.9 | 0 | photos c02 and c03 show an open ground storey on columns; DEM floor |
| L2 | covered parking under the court slabs; **open-air roof parking** on the north strip, east strip, middle lot and south strip | **≈ -5.6** | ≈ 3.3 m | court-slab shadows on these strips are 4-5 m long, about one storey plus parapet; Fowler car entrance at z ≈ -90 where Fowler is at -5.2 to -6.1 |
| L3 | **court roof**: tennis/pickleball slab (north) and basketball slab (south) | **≈ -2.6** (±1) | ≈ 6.3 m | "top level … accessible off of Fowler St" (GT Event Services); Fowler is at -3.3 next to the tennis slab's south-west corner; Wikimapia: "courts on the upper level with parking on two levels below" |

- Parapet or spandrel: 1.1-1.5 m above each slab. Court fence: about 3 m above L3.
- **Main roof (court surface): about 6.3 m above Brittain/4th grade. Highest point (top of court fence): about
  9.5 m.** Light poles, if present, may be higher (open question).
- **The OSM / world.json height of 19 m is wrong.** It would make a 6-storey deck. Real: 2 storeys of parking plus a
  court roof, standing about 6 m above Brittain and level with Fowler or below it. South of z ≈ 0 the Fowler side sits
  above the court roof, behind a wooded bank.
- Model one flat L3 for both court slabs (inferred). No step between them was measurable; they were only compared
  against the middle lot.

### Massing and roof plan (from aerials s01, s03, s04, s05)
Corners were picked on Google z20 (s04 with a local grid overlay) and checked against the OSM pitches. They are good
to about ±2 m. Both court slabs are rectangles aligned to the 164° axis.

1. **North strip, L2 open parking.** Between the ring's north edge (306,-113)→(359,-128) and the tennis slab. It is
   7-14 m deep, with one row of cars along the slab and a parking aisle (w42105304) running north to 4th St at
   (323,-140).
2. **Tennis/pickleball slab, L3.** Corners **NW (309.5,-106.6), NE (344.0,-114.0), SE (364.8,-41.8),
   SW (330.6,-32.0)**: about 35 m wide by 75 m long. An E-W fence line or slab joint crosses it from (320,-69) to
   (352,-76) and splits the north pair of courts from the south pair.
3. **East strip, L2 open parking.** From the slab's east edge to the ring's east edge (359,-128)→(381.8,-55), about
   17 m wide. It holds two angled stalls and a one-way aisle with painted arrows, and ends at z ≈ -55, where the ring
   steps west to (364,-50). A narrow **planted strip** (green in s05a, earthy in s03a) runs along the slab's east wall
   from (351,-85) to (357,-68).
4. **Middle lot, L2 open parking.** Between the tennis slab (south edge (330.6,-32)→(364.8,-41.8)) and the basketball
   slab (north edge (340.6,-2.5)→(372.8,-11.2)). It is about 30 m deep, with two to three rows of cars and **one
   light pole** at about (351,-21). The shadow gives roughly 6-7 m (s05d).
5. **Basketball slab, L3.** Corners **NW (340.6,-2.5), NE (372.8,-11.2), SE (390.2,43.7), SW (356.1,53.6)**: about
   33.5 m wide by 57.5 m long. The west side faces a wooded bank up to Fowler. OSM notches the ring at
   (345.6-351.5, 28.7-41.2), and a small structure sits at about (343,28) on the west edge: probably a stair from the
   bank (inferred). A long narrow roofed element runs along the east edge from (383,20) to (388,31). It meets OSM
   steps w1279366457, which run (396.7,36.0)→(390.6,37.8)→(388.7,31.8) down to the Brittain sidewalk. Read this as
   the slab's east stair (inferred).
6. **South strip, L2 open parking.** Between the basketball slab and the ring's south edge (358.8,65.4)→(393,54.1),
   about 11 m deep, with one row of cars plus an aisle. It faces BDW across a band of trees about 12 m deep. A small
   box stands on the BDW sidewalk at about (376,76) (inferred: gate or booth).

### Court layout (the user's ask)
Sources: Mercury event 673167 (2024-02-26). The reopening added "eight pickleball courts" and re-striped "the tennis
and basketball courts", plus "a practice track for Yellow Jacket Roller Derby". CRC Locations page: the deck "has
outdoor basketball, tennis, and pickleball courts", resurfaced January 2024 "to add pickleball lines and a roller
derby track". A Yellow Jacket Roller Derby event page lists practice "in the basketball courts".

**Tennis: 4 courts, in 2 pairs, on the north slab.** OSM pitches are 23.7-24.3 m x 10.5-11.4 m, matching
regulation doubles (23.77 x 10.97 m). The long axis runs at **164°** (along the deck) and the nets run at 74°/254°.
Centres:
- North pair: w304530486 (325.8,-87.1) and w304530487 (339.4,-91.2)
- South pair: w106446328 (336.2,-51.8) and w304530485 (349.8,-56.1)
- Nets: dark mesh on green posts (p01), 0.91 m at the centre and 1.07 m at the posts (standard).

**Pickleball: 8 courts, lined over the tennis courts, with portable nets.**
- 8 courts = 2 per tennis court. In the post-2024 Esri image (s01c) each blue tennis box shows a denser grid of
  extra lines. Fainter lines also run 5-6 m **past each tennis baseline** onto the grey run-off, one court wide and
  centred on the tennis centre line. In p01 a yellow line runs out onto the grey margin.
- Best reading: each tennis court carries **one pickleball court straddling each baseline**. Each is 13.41 x 6.10 m,
  long axis at 164°, centred on the tennis court's axis. The centre of each lies about 11.9 m from the tennis centre
  along the axis, at offset ±(3.3, 11.4) in (x,z) from the tennis centres above. This is medium confidence. A
  ground-level shot of a whole court would settle it.
- Lines are **yellow** (p01) over the white tennis lines. Nets are portable: black steel frame on wheeled feet, black
  mesh with a white top band and a printed brand on the band (p01). They stand parallel to the tennis nets.

**Basketball: 2 full courts on the south slab.** OSM pitches are 28.4 x 13.4-13.9 m. Painted courts are about 28 x
15 m (FIBA-size). The long axis runs at **74°** (across the deck, WSW-ENE).
- Court 1: w106446325, centre (359.9,5.8), near the middle lot
- Court 2: w304530488, centre (369.7,38.3), near BDW
- Between them is a grey zone about 18 m deep. The derby track most likely sits here, overlapping the courts
  (inferred; not visible in any aerial).
- Markings (s01d): white lines; centre circle and halfway line; three-point arcs; keys with free-throw circles.
- Hoops: single-post, goose-neck, set just beyond each baseline. Dark dots at both ends in s01d and s03b. Backboard
  type not seen. Inferred: rectangular acrylic or steel with an orange rim, the usual outdoor GT installation.

**Surfaces (post-2024; the aerials s02, s03 and s05 predate the restripe):**
- Tennis boxes and basketball courts: **blue**.
- Run-off and the rest of both court slabs: **light grey-green**.
- Parking strips: bare light concrete with white stall lines.

**Fences:** p01 shows black chain-link along the slab edge behind the far courts, about 3 m high (estimated against
the players). An E-W fence line or joint divides the two tennis pairs. Full perimeter fencing of both slabs is
inferred. Fence shadows are faint in the aerials.

**Seating:** none seen. Other roof items: a pop-up tent and a parachute appear in s03 during an event. They are
temporary and not to be modelled.

**Getting up there:** pedestrians enter the court level **from Fowler St** (GT Event Services). Fowler's east sidewalk
(OSM w560944335) runs at about the L3 level beside the tennis slab's south-west corner, at about (316-330, -40..-32).
- Inferred: a short level walk or bridge from the sidewalk onto L3 there.
- Brittain side: OSM steps w955769505 at (395.7→398.6, -29.5) lead from the Brittain sidewalk into the deck by the
  middle lot. Steps w1279366457 lead to the basketball slab's east side.
- No elevator tower or stair tower rising above the roof shows in any aerial. Do not add tall towers.

**Cars:**
- **4th St** into L1 at the north-west corner (aisle w42105304 to ring node (328.3,-119.6)). A yellow pipe
  clearance-bar frame marks this entrance in c02.
- **Fowler St** into L2 at z ≈ -88..-92: a one-way pair, w43074850 entering at (313.4,-88.3) and w43074883 leaving
  at (312.2,-92.1).
- BDW access to the south strip is possible: grade -4.6 against L2 at -5.6 (inferred).
- New PARCS gate equipment went in at Peters in August 2025 (PTS). Gate arms at the entrances are reasonable.

### Materials and colours (hex)
Sampled by eye from sunlit areas and cleaned up:

| Material | Values | Source |
|---|---|---|
| Court blue (tennis boxes, basketball courts) | `#3F6EA8` `#4A74A6` `#355F96` | p01 sunlit; s01 |
| Run-off and slab surround, grey-green acrylic | `#8E978C` `#9AA59D` | p01 bottom-left; s01b |
| Tennis and basketball lines, white | `#F2F2EE` | p01, s01d |
| Pickleball lines, yellow | `#E8C531` `#F0CF3A` | p01 |
| Net mesh, black; tennis posts, green | `#1E2226`; `#2F6B3A` | p01 |
| Fence, black vinyl chain-link | `#202323` | p01 |
| Precast spandrel and parapet, light warm grey | `#B9B3A8` `#A89F93` `#8F857A` (shaded face) | c02 (north face, sun), c03 (east face) |
| Columns, soffit, open-level interior (dark) | `#4A4741` `#2C2A27` | c02, c03 |
| Roof parking concrete | `#CACBC2` `#BDBDB4` | s01, s03 |
| Clearance-bar frame, yellow | `#E2B52A` | c02 |

### Openings
- **North face (4th St, c02).** A deep, smooth concrete spandrel (upturned beam) about 1.5 m tall with one horizontal
  reveal. Below it is an open storey about 2.4 m clear on square columns about 0.6 m wide. The ground in front slopes
  up to the slab edge. A second spandrel band, set back, shows above: the next tier.
- **East face (Brittain, c03).** A long, taller spandrel band about 2.2-2.5 m high with two horizontal reveal lines,
  over square concrete columns at about 7-8 m spacing (inferred from the photo). Behind them the L1 opening is dark.
  The east face runs almost unbroken for about 180 m. Bare earth and leaf litter slope up to its base.
- No glazing anywhere. Spandrels are continuous; the openings are the dark gaps under each band.

### Signage
- **None seen** in the three photos that show the deck.
- Inferred, for the game, in plain lettering: "PETERS PARKING DECK" plus "E52" on a small post sign at the 4th St
  and Fowler entrances, and a "CLEARANCE" plate on the yellow bar. Mark these as inferred if used.

### Surroundings
- **West, Fowler St.** Across Fowler stand the Fowler Row houses: Chi Phi 720, Phi Delt 734, **Sigma Nu 750**, and
  Beta further north (frat_row.md). The **Sigma Nu pool** (w985574740) is at (282-293, -25..-18) on Sigma Nu's side
  at grade ≈ +1. It is about 40 m west of the tennis slab's south-west corner, across Fowler, with no direct link to
  the deck.
- Between Fowler's east curb and the deck is a 10-30 m bank of large oaks and maples, densest along the basketball
  slab, where it hides the deck from Fowler.
- **East, Brittain Dr.** The deck's long spandrel wall faces the sorority row across the street: AXO 735/741,
  ADPi 729, Alpha Phi 713. Also a planted verge with red-clay mulch, GT double-lantern posts and a tree line.
- **North, 4th St.** A lawn bank with maples (c02). The Wesley Foundation (cross-and-flame sign) and Phi Kappa Tau
  are across 4th.
- **South, BDW.** A tree band about 12 m deep, then BDW, the Freshman Hill grade, and Bobby Dodd Stadium's north
  plaza beyond. Hall Building (Navy ROTC) is at the south-west corner across Fowler.

### Signature features (what reads from 20-200 m)
1. Two flat **blue court fields on grey-green**, raised one level above open parking. Seen from the roof and from any
   higher ground (Freshman Hill, stadium upper stands).
2. The **long, low, unbroken concrete spandrel wall** on Brittain, about 180 m long and 4-6 m tall, on dark columns.
3. **Black chain-link fences** around the courts, with the Midtown skyline beyond (p01).
4. Yellow pickleball lines and wheeled black portable nets inside the tennis courts.
5. Two full basketball courts with goose-neck hoops at both ends.
6. Open-air parking rows wrapping the court slabs: cars visible from above.
7. The yellow clearance frame at the 4th St and Fowler corner.
8. The wooded bank on Fowler, which makes the deck almost invisible from Fowler south of z 0.

### Viewpoints
| # | Spot | lat, lon | x, z | eye y | heading | Photo |
|---|---|---|---|---|---|---|
| V1 | On the roof, tennis slab, west side between the pairs | 33.775203, -84.393807 | 326, -60 | -1.0 (L3 -2.6 + 1.6) | 100° (ESE across the courts to Midtown) | p01 (approximate) |
| V2 | 4th St at Fowler, south-west corner | 33.775863, -84.394131 | 296, -133 | -5.8 | 110° (along 4th, deck to the right) | c02 |
| V3 | 4th St at Brittain, looking down Brittain | 33.775750, -84.393309 | 372, -121 | -6.0 | 165° (deck spandrel on the right) | c03 (Commons geotag) |
| V4 | BDW north sidewalk (Freshman Hill) | 33.773955, -84.393310 | 372, 78 | -3.0 | 345° (south strip, basketball slab behind the trees) | none; inferred |
| V2b | Fowler east sidewalk, mid-block | 33.774841, -84.393893 | 318, -20 | -0.6 | 75° (onto the court roof, roughly at eye level) | none; inferred |

### Night
- Seen: one pole light over the middle lot (aerial shadow).
- Inferred: cool-white LED (`#E8F0FF`) under each L1/L2 soffit, which makes the open levels glow through the
  spandrel gaps, and pole lights on the open roof strips.
- Court lighting is **not confirmed**. Leave the courts dim or light them from the parking poles until a night photo
  is found.

### Photos viewed
Ground level:
- **p01** https://hg.gatech.edu/sites/default/files/styles/large/public/2024/02/26/IMG_2143.jpg
  (`refs/peters_deck/p01_hg_img2143.jpg`). Players on the courts after the 2024 reopening. Blue courts, grey margin,
  white tennis and yellow pickleball lines, a portable black pickleball net in front, green-post tennis nets behind,
  black chain-link fence, the Midtown skyline (looking roughly east).
- **c01** Commons "Georgia Tech, Atlanta, GA, USA - panoramio - Idawriter (15).jpg" (`c01.jpg`). From the stadium's
  north-west across BDW: oaks, lamp posts, flagpoles, Midtown towers, a brick building. The deck itself is **not
  clearly visible** (hidden by trees).
- **c02** Commons "… Idawriter (2).jpg" (`c02.jpg`). The 4th St/Fowler corner looking east: the deck's north face
  (spandrel, open storey on columns, yellow clearance frame), a FOWLER ST blade sign, the Wesley cross-and-flame,
  maples.
- **c03** Commons "Georgia Institute of Technology - panoramio.jpg" (`c03.jpg`). Looking south down Brittain: the
  deck's long east spandrel on columns at right, GT double-lantern posts, a white sorority house, the stadium stands
  beyond.
- **c02c03_zoom.jpg**: my crop of c02 and c03 at the deck faces.
- **c04** "Jelly Glow (46345668).jpeg": jellyfish. Mis-geotagged and irrelevant.
- **c05** Chi Phi 720 front, 2016. Shows the Fowler Row house style, not the deck.
- **c06** Wesley Foundation, 185 4th St. Not the deck.
- **c07** Phi Kappa Tau. Not the deck.

Aerials (plan only; colours from p01):
- **s01 / s01b / s01c / s01d**: Esri World Imagery z19 mosaic and upscaled crops. A post-2024 winter image: blue
  courts on grey-green, the pickleball grid, two blue basketball courts, the stepped slabs.
- **s02a / s02b**: Esri z20 crops, pre-2024 (dark courts, tennis lines only). Show the plan and the parking strips.
- **s03a / s03b / s03c**: Google z20 crops. Teal surface, an event (parachute, tent), a worn basketball surface,
  construction east of the deck.
- **s04a / s04b**: Google z20 with a local 10 m grid and the OSM ring overlaid, used for every corner coordinate.
- **s05a / s05c / s05d**: Bing z20, autumn, pre-2024. Shadow steps (court slabs above the parking strips), the
  planted strip, the middle-lot pole.
- Not opened: s02 (full mosaic) and s05b.

### Inferred / open questions
- Exact pickleball placement (one straddling each tennis baseline): medium confidence.
- Hoop and backboard type.
- Whether the courts are lit.
- Roller-derby track position and markings.
- Exact level elevations (±1 m) and whether the two court slabs share one level.
- Stair locations on the Fowler side.
- A BDW car entrance.
- Year built and architect.
- Signage text.
- The Campus Recreation homepage said the courts were "closed through December for enhancements … reopen Spring
  2026". There may be newer changes than the 2024 restripe.

---

## Summary table: everything to model

| Name | OSM ids | Height m (OSM vs real) | One-line look |
|---|---|---|---|
| Peters Parking Deck (structure, L1-L2) | w42706659 | 19.0 vs about 3.3 to the L2 roof, 4.4 to its parapet (above Brittain/4th grade -8.9) | Low concrete deck, smooth light warm-grey spandrels on square columns, dark open storeys, no glass |
| Tennis/pickleball court slab (L3, north) | w42706659 (part); pitches w304530486, w304530487, w106446328, w304530485 | 19.0 vs about 6.3 to the court surface, about 9.5 to the fence top | 35 x 75 m raised slab: 4 blue tennis courts in 2 pairs, 8 yellow-lined pickleball courts, black chain-link |
| Basketball court slab (L3, south) | w42706659 (part); pitches w106446325, w304530488 | 19.0 vs about 6.3, about 9.5 to the fence top | 33.5 x 57.5 m slab: 2 blue full courts across the deck at 74°, goose-neck hoops, derby track between |
| Open roof parking strips (north, east, middle, south; L2) | w42706659 (part) | 19.0 vs about 3.3 (+1.1 parapet) | Bare light concrete, white stalls, parked cars, one pole light in the middle lot |
| Planted strip along the tennis slab's east wall | none | ground cover | Narrow green or mulch strip between the court slab and the east parking |
| Brittain-side steps | w955769505, w1279366457 | n/a | Short concrete stairs from the sidewalk into the deck and up to the basketball slab |
| Car entrances | w42105304 (4th St), w43074850 / w43074883 (Fowler) | n/a | Yellow pipe clearance frame at 4th St; gate arms (PARCS 2025) |
| Not deck: Fowler parallel-parking lanes | w43074354, w43074775 | n/a | Leave as street parking, not deck |
