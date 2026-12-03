# Mercedes-Benz Stadium: research notes

Research brief for replacing the generic 93 m windowed drum (OSM w536744534) with a skyline landmark. Researched
2 December 2026. Facts, measurements and game coordinates only, no code.

Conventions:

- Game metres follow DESIGN.md: `x = (lon + 84.39733) * 92530.6` (+x east), `z = -(lat - 33.77466) * 110574`
  (+z south). `world.json` stores rings in decimetres.
- Heights are metres above the stadium pad. Pad = median DEM ground under the footprint = **+24.9 m** (game y).
- Photos are not in the project. They are in
  `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/mbs/`.
  Every image listed under "Photos viewed" was opened and viewed.
- Trademark rule: **no three-pointed star** (it appears on the north wing, the NE wing and painted across the
  closed roof petals), **no Mercedes serif wordmark**, no Falcons or Atlanta United marks, and no falcon
  sculpture (described below only as a large bird sculpture; recommend skipping it). A plain block-letter
  `MERCEDES-BENZ STADIUM` is allowed where the real building shows its name.

---

## What the game shows today

- `w536744534`: `building=stadium`, `height=93`, `layer=1`, no parts, no roof tags. It is an outer building
  (`o:1`) at 2.1 km from Tech Green, inside `outer` and outside `core`.
- The procedural pass draws it as a 93 m, 19-sided drum with office-window bands. From the east it reads as
  a giant apartment block, and from campus as a grey gas-holder tank (see `agents/mbs/now_east.png` and
  `now_far.png` in the scratchpad).
- Outer-zone ground is plain lawn: no roads, plazas or MARTA trench are drawn here. So the landmark only has to
  read at skyline distance (1-2.5 km from campus) and from the air (Buzz flight). Model the silhouette and big
  facets. A street-level plaza is optional.

No other landmark claims w536744534 or any id listed in this file. I checked every `src/landmarks/*.js` meta.

---

## Identity and facts

- **Name:** Mercedes-Benz Stadium. During the 2026 FIFA World Cup it was listed as "Atlanta Stadium".
- **Address:** 1 AMB Drive NW. OSM gives 1414 Andrew Young International Blvd. Downtown Atlanta, on the old
  Georgia Dome site's southern neighbour, between Northside Drive (west) and Centennial Olympic Park Drive and
  the Gulch rail yards (east).
- **Opened:** 26 August 2017, after three delays caused by the roof. Groundbreaking was 19 May 2014.
- **Architect:** HOK (360 Architecture), with tvsdesign, Goode Van Slyke and Stanley Beaman & Sears. Structure
  by BuroHappold with Hoberman.
- **Owner and operator:** owned by the Georgia World Congress Center Authority, operated by AMB Sports &
  Entertainment.
- **Tenants:** home of the Atlanta Falcons (NFL) and Atlanta United (MLS). Plain team names are fine as text.
- **Size:**
  - Floor area is about 2 million sq ft.
  - Capacity is 71,000 for football (expandable to 75,000) and 42,500 for soccer (expandable to 71,000).
  - 305 ft (93 m) tall (ENR, Stadiums of Pro Football). This agrees with OSM `height=93`.
- **Events:** Super Bowl LIII (February 2019). Eight 2026 FIFA World Cup matches, ending with the semi-final on
  15 July 2026 (Argentina 2-1 England, 68,239 fans). Atlanta's 8 matches drew 544,516 fans in total.
- **Firsts:** the first LEED Platinum professional sports venue in North America. It has more than 4,000 PV
  panels.

Suggested `meta.facts` (2-4 lines):

1. `Opened 2017; home of the Falcons and Atlanta United`
2. `Eight ETFE roof petals open like a camera aperture`
3. `Halo video board: 58 ft tall, 1,100 ft around`
4. `Hosted Super Bowl LIII and a 2026 World Cup semi-final`

Suggested `meta.anchor`: `[-326, 2128]` (footprint centroid).

---

## Footprint (OSM w536744534, game metres)

19 vertices. The outline is counter-clockwise in screen terms and has positive area, as world.json requires.

```
(-345.9,2000.2) (-284.2,2002.9) (-281.2,2005.5) (-230.0,2019.1) (-192.7,2062.7) (-175.5,2102.7)
(-182.7,2154.4) (-198.9,2189.2) (-202.7,2200.2) (-250.5,2234.4) (-305.2,2255.7) (-367.0,2253.9)
(-419.1,2237.6) (-457.0,2193.9) (-457.7,2189.1) (-476.2,2153.9) (-468.1,2101.0) (-448.2,2055.8)
(-401.6,2021.8)
```

- Bounding box: x -476.2..-175.5 (301 m), z 2000.2..2255.7 (256 m).
- Area: 59,574 m².
- Centroid: **(-325.5, 2128.0)**.
- I checked it against Esri World Imagery z18 (`REFS/sat18_grid.png`, with the OSM ring and a 50 m game grid
  drawn on). The ring matches the base of the building. The image is slightly off-nadir, so the roof appears
  shifted about 5-15 m to the north-west of its true position.
- The plan is a rounded octagon. Its long axis runs roughly ENE-WSW.

### Ground under it (DEM, game y)

| Where | y |
|---|---|
| Footprint min / median / max | 22.3 / **24.9** / 34.9 |
| North edge (z ~2000), Backyard side | 24.4-25.2 |
| NE corner (-230, 2019) | 23.6 |
| East point (-175.5, 2102.7) | 24.7 |
| SE (-202.7, 2200.2) | 28.5 |
| South edge (-250..-305, 2234..2256) | 32-33 |
| SW (-367, 2254) | 30.2 |
| West (-468..-476, 2100..2154) | 27.4-29.1 |
| Interior bump (DEM smear, x -440..-380, z 2080..2200) | up to 31.7 |

Ground rises about 8 m from the north (Backyard) side to the south (MLK Jr Dr / Mitchell St) side. That matches
the real site: the south side sits on higher ground with a podium and garage entries. Put the pad at 24.9 and
let the base skirt go down to y0 = 22.3. On the south side, the facade simply starts at the higher grade.

---

## Massing (from photos and imagery; heights in metres above the pad)

The stadium has three layers:

1. A glazed **base**, a drum about 10-14 m tall.
2. **Eight huge tilted planar "wings"**: silver metal facade panels arranged in a pinwheel, with faceted glass
   and ETFE walls between them.
3. The central **eight-petal ETFE roof**, raised above the wings.

### 1. Base and concourse (0-14 m)

- Around most of the ring the ground floor is a continuous storefront. Tall glass sits between slim grey columns
  at about 9-10 m centres, under a deep soffit (p2, p11, p12).
- Glass is grey-blue and reflective. Mullions are white or light grey.

### 2. The eight wings and the facets between them (14 m up to about 70 m at the eave)

- Each wing is a single flat silver metal plane, roughly a long parallelogram or triangle. It leans outward and
  rises diagonally from a low point near the base (about 10-15 m) to a sharp high tip at the eave (about
  55-72 m).
- The eight wings overlap in a pinwheel (rotational, not mirrored). Seen from any side, the silhouette shows
  sharp sloped edges crossing each other, with spiky points at the top edge (p1, p2, p5, p6, p7, p11).
- Between the wings are faceted walls of ETFE and glass (light grey-blue with a fine white grid). Behind the
  wings is a set-back **dark grey upper box** of metal panels (p1, p6, p11). This box is the upper bowl
  enclosure and reads as a darker band near the top.
- From the air (sat18_grid.png) the outer roof is about 8 large flat facets in near-white to light grey.
  Straight creases run tangent to the central petal cluster, which makes a pinwheel pattern. On the north-west
  and south-east facets the roof shows painted "Mercedes-Benz" lettering and a star. Leave the facets plain.

### 3. Retractable roof (petal cluster)

- **Eight petals**, triangular ETFE cushion panels on steel frames. Each petal is about 220 ft × 75 ft (67 m ×
  23 m) and weighs about 500 t (Guinness). The membrane is three-layer ETFE pillows, more than 143,500 sq ft.
- **Movement:** each petal slides on its own straight rail, stabilised by a second parallel rail. The petals
  open with a pinwheel, camera-aperture motion in 8-12 minutes. Opening is a little slower than closing.
- **Opening:** an oval up to 342 ft 4 in (104 m) across at its widest, inspired by the Pantheon oculus. It runs
  the length of the field past each end zone, so the long axis of the oval is the field axis.
- **Size in the imagery:**
  - The closed petal cluster is a scalloped disc about 150 × 130 m across, centred about **(-327, 2116)** in
    the off-nadir image. Use the footprint centroid **(-326, 2126)** as the true centre.
  - A dark circular rail ring about 90 m in diameter sits inside it (`REFS/roofzoom.png`).
  - The closed edge shows about 12 shallow lobes, where the 8 petals overlap a fixed ring.
- **Heights:**
  - Top of the petal cluster is **93 m** (305 ft). A separate AJC trip-to-the-roof report gives about 340 ft
    above the field; the field is below grade.
  - The petals rise from the wing roof at about 72-78 m to 93 m at the centre, a low cone.
  - Two or three thin lightning or antenna masts stick up about 8-12 m above the roof (visible in p5, p6, p7).
- **Colour:** petals are white to pale silver (closed ETFE). There are many fine radial seams, and dark lines
  where the petals overlap.
- **Retract motion in game (optional):** see the Motion section below.

### Orientation

- The **"window to the city"** is on the **north-east / east-north-east face**. Wikipedia, BuroHappold and
  Stadiums of Pro Football all say the east end. HOK's page says west, which conflicts with every photo.
- At the window, the middle concourse and upper bowl are left out, so seats look out to the downtown skyline.
  Downtown and Midtown lie to the NE and N, so this matches.
- Photo p6 was taken from the GWCC / SEC District MARTA bridge, about (-40, 1980), looking WSW. It shows the
  window square-on.
- On the OSM ring the window sits on the two facade segments **(-230.0, 2019.1) → (-192.7, 2062.7) →
  (-175.5, 2102.7)**. Their outward normals point to compass bearings 49° and 67°.
- **Field axis:** about **bearing 58° / 238° (ENE-WSW)**, pointing through the window. This is inferred, because
  imagery with the roof open was not found. If an aerial with the roof open is available, check it. Either way
  it only matters for the oval shape of an open roof.

---

## The window to the city (east-north-east face)

Photos p5, p6 and p12. Re-view p6 at full size first.

- **Shape:** a giant **inverted triangle** of glass. The top edge is wide and nearly horizontal; the point at
  the bottom sits close to the plaza.
- **Plane:** the glass leans outward. The top edge projects over the plaza and the bottom tip is tucked in (p12
  shows this clearly from below).
- **Grid:** a rectangular grid of white steel mullions, about 6 columns × 8-9 rows of large panes across the
  top. The grid is set parallel to the top edge.
- **Size estimate** (from the photos and the ring segment lengths, 57 m + 43.5 m):
  - Top edge about 85-95 m wide, at about 58-62 m above the pad.
  - Bottom tip at about 8-12 m above the pad, roughly at **(-205, 2060)**.
  - The top edge leans about 10-12 m outward (towards bearing 58°).
- **Flanking panels:**
  - Left (south-east) of the window: a sloped silver wing.
  - Right (north-west): another wing that rises to the north-east corner. On it, the real building shows the
    name `Mercedes-Benz STADIUM` in the brand serif. Use plain block capitals instead, `MERCEDES-BENZ STADIUM`,
    dark grey on silver, on two lines with letters about 4 m high on the top line. This is optional.
- **Above the window:** a light-grey metal soffit or wing (the "roof flap") whose edge runs along the top of the
  glass. Behind it sit the darker upper box and the petal crown.
- **Through the window:** a bright interior. At night the halo board and the bowl lights glow through it. This
  is the single best night read.

---

## Halo video board (interior)

- A continuous ring of LED around the edge of the oculus, **58 ft tall (17.7 m)** and about **1,075-1,100 ft
  around (328-335 m)**. That gives a diameter of about 105 m, so it matches the roof opening. Area 62,350 sq ft.
- It hangs below the roof at about 45-65 m above the field. The field is roughly 10 m below the pad
  (inferred), so the ring sits at about 35-55 m above the pad.
- From outside it is only visible through the window and from the air when the roof is open. In the game,
  show it only as an emissive ring visible through the window. Its content is video, so use a soft animated
  gradient (cool white and red-orange), with no logos.

---

## Colours (sRGB, sunlit albedo; check them in a snapshot)

| Part | Hex | Notes |
|---|---|---|
| Wing panels (silver metal) | `#B8BEC4` | sunlit faces close to `#D0D4D7`; fine horizontal panel joints |
| Upper box (dark metal) | `#6C737B` | set back behind the wings |
| Glass / ETFE facets | `#8FA3B3` | grey-blue; reflects sky; white grid lines |
| Mullion grid | `#E4E7EA` | thin, paint in shader |
| Ground storefront glass | `#4F6170` | darker, under the soffit |
| Columns, soffit | `#9EA4A9` | |
| Outer roof facets (from air) | `#D9DCDD` | near-white |
| Petals (closed ETFE) | `#E8EBEC` | radial seams `#BFC5C9` |
| Rail ring, petal frames | `#4A5056` | |
| Plaza paving | `#C8C2B4` | |

### Night

- The stadium uses colour-changing LED washes on the facade, and Acclaim floods light the roof petals.
  Ordinary nights read as cool white, with a soft glow through all the ETFE and glass facets.
- On game days the colours are often team colours. The exact palette was not confirmed, so use red only as an
  optional accent.
- Recommended game look:
  - Glass and ETFE facets emit a dim cool white (`#CFE3F2` × low).
  - The window glows brightest, with the warm interior and halo seen through it.
  - The petals are washed a faint white from below.
  - The wings stay dark silhouettes against the facets, which keeps the pinwheel readable at night.
- The real star and wordmark are lit at night. Omit both.

---

## Surroundings (only if useful)

- **The Home Depot Backyard** (OSM area w25312496, `leisure=park`, ele 302; already in `world.areas` as
  grass):
  - This is the former **Georgia Dome** site, imploded 20 November 2017. It is an 11-acre lawn for tailgating
    and events, with a three-tier shaded deck pavilion (exact position not verified).
  - Ring bbox: x -462.8..-235.0, z 1847.5..1986.1, directly **north** of the stadium.
  - Two lawn rectangles w800491486 (x -388..-302, z 1847..1948) and w800491487 (x -442..-403, z 1846..1951)
    lie inside it.
  - Concrete promenades:
    - w667730439, between the lawn and the stadium's north face, z about 1984-2021.
    - w667730432, along the west edge, x about -486..-461.
  - Walks inside: w667730446 (an east-west walk at z 1958.8), w667730447 and w667730448 (north-south walks at
    x -397 and -293), and w1213283246 (z 1992.7, the north-face walk).
- **East plaza (elevated):**
  - w870838410 is a `highway=pedestrian` area on a bridge, layer 1, running from (-222.7, 1979.7) to
    (-133, 2077) to (-145.7, 2193.6).
  - It is the deck over the MARTA and Gulch tracks in front of the window, and the main game-day approach from
    the SEC District station (stop at about (-24, 2040)). The window looks out over it.
  - The large bird sculpture stands on this side near the window (p12, right edge). It is trademark-adjacent,
    so **skip it**.
- **West pedestrian bridge over Northside Drive:** about $33 M. Covered tube w1340149524 runs from
  (-531.4, 1978.8) to (-479.3, 1976.7). It joins a spiral ramp loop w667730443 (centre about (-545, 1997),
  radius about 15 m) and a curved ramp w667730442 down to (-444.8, 2000.6). From photo p10: a long, low,
  curving tube of grey perforated metal with a diamond pattern on a concrete deck. It links Vine City MARTA
  (about (-616, 2002)) to the Backyard.
- **Silver Deck** parking (w870838411, outer building, 19 m) sits east of the stadium on the deck. Keep it
  procedural.
- **State Farm Arena** (w25312494, about (93, 1934), `stadium`, baked at 19 m) is NE across the Gulch. Its real
  height is a little over 40 m. It is not part of this track; leave it to whoever handles downtown.
- **GWCC:** the Georgia World Congress Center's huge halls lie north of the Backyard. They are not in
  world.json near here; the outer pass keeps only large and tall buildings.
- **Flagpoles:** three, at (-485, 2198) to (-485, 2206), at the west gate.

Nearby OSM ids for reference only (claimed by nobody): Silver Deck w870838411, Friendship Tower w270883891,
Vine City Station w270883921, The Mitchell w1458151700, w1458151701, REVERB hotel w853099018.

---

## Builder recommendations

- **Claim:** `osmIds: ['w536744534']`. Nothing else is needed. The Backyard and plaza are areas or roads, not
  buildings.
- **Budget:** 20k triangles and 3 calls.
  1. Call 1: an opaque lit mesh for the base, wings, upper box, roof facets and petals, with the panel joints
     and petal seams painted in the shader.
  2. Call 2: the glass and ETFE facets plus the window, with the mullion grid painted in the shader and the
     night emissive.
  3. Call 3 (optional): the halo ring and name plate.
- **Silhouette first.** From campus (1.1-2.5 km) the read is:
  - a low, wide, faceted silver mass, about 60-72 m at the eave, with spiky wing tips;
  - a pale shallow crown of petals rising to 93 m;
  - the big inverted-triangle window catching light on the ENE side.
  Avoid a cylinder: the top edge has to zig-zag where the 8 wings tilt.
- **Simple wing recipe:**
  1. Take the roof centre C = (-326, 2126) and eight wing bearings at 45° steps. Start one wing so the window
     sits between two of them, centred at bearing 58°.
  2. Make each wing a planar quad. Its inner edge is tangent to a circle of radius about 75 m around C
     (pinwheel offset of about 20° from radial). Its outer edge follows the OSM ring.
  3. Drop each wing's leading corner to about 12-20 m. Raise its trailing corner to a 62-72 m tip, so
     neighbouring wings overlap like turbine blades.
  4. Fill the gaps between the wings and the ring with glass and ETFE facets, and the gaps between the wings and
     the petal ring with dark upper box and flat roof facets at about 70-76 m.
- **Petals:** 8 thin triangular plates whose tips meet at C. Each is tilted slightly, rising from 76 m at
  radius 70 m to 93 m at the centre, and twisted about 10° in a pinwheel.
- **Motion (optional, cheap):** keep the roof closed by default. To open it, slide each petal outward along
  its own straight rail, which runs along the petal's long axis offset from radial, by about 30-40 m over
  8-10 s (game-time compressed). That gives the camera-aperture pinwheel. Open on game day or by Tech Scan only
  if gameplay wants it; otherwise skip.
- **Name plate:** optional block capitals `MERCEDES-BENZ STADIUM` on the NE wing, right of the window, and on
  the north wing facing the Backyard, where the real star is. Leave off the star, the serif script and the roof
  paint.
- **Collision:** `addPolygon` with the OSM ring, `top` pad + 70.
- **Snapshot viewpoints:**
  - East, window square-on: `cam=-40,40,1975,-260,45,2090`.
  - North over the Backyard: `cam=-330,30,1880,-326,45,2128`.
  - From campus, skyline read: `cam=-250,70,1000,-325,50,2128`.
  - Air: `cam=-120,260,1900,-326,60,2128`.
  - Night: add `&hour=21`.

---

## Photos viewed

All files are in `REFS`. Commons photos were viewed at 1280 px (contact sheets `sheet0-2.jpg`, and p6 at full
size).

- **p1** Mercedes-Benz Stadium, December 2024 (from the Backyard, north face): wings, glass, dark upper box,
  star (omit).
- **p2** July 2018: north-west face with the name in serif. Silver triangle wing over glass facets, the
  storefront base, plaza.
- **p3** Jan 2018, from a pedestrian bridge: glass facets with white grid, the star wing (omit).
- **p4** From Mitchell Street, looking NW: the low profile at street level, the wing tips.
- **p5 and p6** From Centennial Olympic Park Drive / the GWCC MARTA bridge, looking WSW: **the window to the
  city** square-on, the name wing to its right, the star wing at far left (omit), petals visible above, masts.
- **p7** With the Georgia Dome rubble (late 2017), from the north-east.
- **p8** Black and white, from the Northside Drive bridge: star wing (omit).
- **p9** From Centennial Yards South: a distant view under a skybridge.
- **p10** The west pedestrian bridge: a curving perforated metal tube.
- **p11** Wings over the glazed base, north-west side.
- **p12** The window from below: the outward lean of the glass, the base columns, and the bird sculpture (skip).
- **sat18_grid.png** Esri World Imagery z18, with the OSM ring and game grid drawn on.
- **roofzoom.png** The petal cluster and rail ring, measured.

## Sources

- Wikipedia, "Mercedes-Benz Stadium": architects, opening, roof, halo 58 × 1,100 ft, the east end-zone skyline
  view, the Backyard, the Northside Drive pedestrian bridge, Dome implosion.
- Guinness World Records, "Largest aperture-style retractable stadium roof": petal size and weight, opening
  342 ft 4 in.
- BuroHappold project page: the eastern facade single-skin ETFE "window to the city", eight wing facade panels,
  ETFE petals.
- HOK project page: more than 143,500 sq ft of ETFE.
- ENR and Stadiums of Pro Football: 305 ft tall.
- AJC: about 340 ft above the field at the roof; halo board installation.
- Acclaim Lighting and Cooper Lighting case studies: colour-changing LED facade lighting and petal floods.
- AJC, Axios, OPB: the 15 July 2026 World Cup semi-final (Argentina 2-1 England, 68,239 fans) and Atlanta's 8
  matches.
- OpenStreetMap (API, 2 December 2026): w536744534 tags, the Backyard, plazas, bridges, flagpoles.
- Esri World Imagery: roof plan.
