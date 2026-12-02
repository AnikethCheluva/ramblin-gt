# Crosland Tower + Price Gilbert Memorial Library (slug: crosland_pg)

Reference research for the RAMBLIN' landmark builder (DESIGN.md landmark 5). Researched 2026-12-02.

Model the current state: after the "Library Next" renewal. Crosland reopened in Jan 2019; Price Gilbert was
fully open in fall 2020.

Conventions
- Local metres: x = (lon + 84.39733) * 92530.6 (east), z = -(lat - 33.77466) * 110574 (south). The origin is
  Tech Green.
- Photo IDs, all listed with URL and local path in "Photo index" at the end:
  - P1-P11: Wikimedia Commons
  - AM01-AM19: Architect magazine gallery
  - F2, F3, F7, F8, F9, F11, F12: figures in a student paper PDF
- Labels used below:
  - "measured": from OSM footprints or pixel measurement.
  - "estimated": photo scaling with the assumptions stated, typically +-3 m.
  - "inferred": no photo or source shows it directly.
- Ground: terrain from the project's terrarium tiles (USGS NED, smooth, +-1-2 m).
  - South plaza: ~297 m.
  - North lawn ("the Grove"): ~290.5-292 m.
  - Street at Crosland's SE corner: ~293 m.
  - Tech Green origin: 284 m.
  - The site therefore steps down about 5 m from the south plaza to the Grove, and that explains most of the
    section below.

## Site plan (shared, measured from OSM)

```
              4th St NW loop (x 113..149, z -60..-82)
                    THE GROVE (lawn, mature trees, gravel beds)                 z ~ -60 .. 16
  +------------------ PRICE GILBERT (main block) -----------------+    +-- CROSLAND (3x3 bays) --+
  |  x 116.3 .. 171.1  (54.8 m E-W)                               |    |  core x 183.2 .. 217.4   |
  |  z  16.6 ..  49.2  (32.6 m N-S)                               |====|  core z  34.1 ..  68.5   |
  |  north face = glass box; south face = brick + framed windows  |brdg|  arms reach x 180.8 /    |
  +---------------------------------------------------------------+    |  220.0, z 31.7 / 70.8    |
                                    bridge x 171.1..183.9, z 36.2..49.1 +--------------------------+
        SOUTH PLAZA (x ~110..183, z ~49..95)                     Bobby Dodd Way along the south (z ~72..80)
  grand stair down (west) to Skiles Walkway        Cherry St meets the plaza edge ~ (156, 98)
```
- Both footprints are aligned to the local grid within 0.6-0.9 degrees.
- Price Gilbert's centroid is about 146 m east and 34 m south of the Tech Green centre. Crosland's centroid is
  55 m further east and 18 m further south.
- Between the two buildings is a 10-12 m wide north-south gap on the old Cherry Street line (x ~ 171-183).
  - The glass bridge spans this gap.
  - Under the bridge is a pedestrian passage. A wide stair in it climbs about 5 m from the Grove (north) to the
    plaza (south).

## Crosland Tower

- Identity: Dorothy M. Crosland Tower ("Crosland"), part of the Georgia Tech Library.
  - Built as the "Graduate Addition" to Price Gilbert: completed 1968, dedicated 1969.
  - Renamed in 1985 for Dorothy M. Crosland: GT librarian from 1927, director of libraries 1953-71.
  - Architect of the 1968 tower: not found.
  - Closed Jan 2016 for the renewal. Reopened 6 Jan 2019 (Library Next phase 1).
  - Renewal team:
    - BNIM, design lead (Kansas City)
    - Praxis3 (Atlanta)
    - LP3, associate architect
    - Newcomb & Boyd, MEP
    - Brasfield & Gorrie, contractor (per the B&G project page and their site signs in 2019)
  - OSM relation/3178620; gatech BLDG_NUM 100.
  - Nominatim point: lat 33.7741963, lon -84.3951646, x 200.4, z 51.3. Footprint centroid: x 200.4, z 51.2.
- Size:
  - Footprint (measured, OSM):
    - A 3 x 3 grid of 10.3 m square bays separated by 1.6-1.7 m joints. The core square is 34.2 x 34.4 m.
    - The four middle-edge bays (the arms of a plus) project 2.3-3.1 m. Overall extent 39.2 x 39.1 m; area
      1,258 m2.
    - The joints appear on the facade as slots recessed 0.6-0.8 m.
  - Levels:
    - Sources: GT News gives "eight stories". Newcomb & Boyd gives "ten story" and about 130,000 sq ft. The
      library calls the lowest level the "Grove Level".
    - Photos read as:
      - Grove Level at grade on the north and east (the low side).
      - Level 1 at grade on the south plaza (the high side).
      - Levels 2-7 above.
    - Central cross (four arms plus the centre) and the NW corner bay: Grove + 1-7 = 8 storeys.
    - NE, SE and SW corner bays: Grove + 1-6 = 7 storeys.
    - "Ten story" probably also counts the penthouse and/or a sub-level (unconfirmed).
  - Floor-to-floor: about 4.2 m (4.0-4.4).
    - Measured on P3 as about 4.3 m per louvred floor against the 10.3 m bay width.
    - Cross-check: on AM18, about 7 floors of the west slit window between the plaza and the roof.
  - Heights (estimated, +-3 m), above the Grove grade (~292 m):

    | Part | Height |
    |---|---|
    | Corner-bay roofs | ~29 m |
    | Central-cross roof (main roof) | ~34 m |
    | Top of the white terrace frames | ~35 m |
    | Brick penthouse top (highest point) | ~39-40 m |

    The penthouse top is about 331 m absolute. Measured from the south plaza, subtract about 5 m, giving a
    main roof about 29-30 m above the plaza.
  - Height evidence:
    - P2: stadium telephoto, giving the storey ratios of corner : cross : penthouse.
    - P3: floor heights.
    - AM18: floor count from the plaza.
    - AM19: roofscape.
    - AM04: floor count on the north face.
- Massing and roof:
  - Overall: a squat, square brick-and-glass tower with a plus-shaped plan. The four arms project 2.3-3.1 m,
    and dark recessed joints separate all nine bays.
  - The central cross is one storey taller than three of the four corners.
  - Penthouse: a tall, plain brick box on top of the centre, about 5 m high and the highest point.
    - One grey louvre vent panel on its south face (AM19).
    - Plan size about one central bay (inferred).
  - SW and SE corner roofs (at the level-7 roof plane) are open roof terraces under a white steel frame:
    - Square-section posts continue the louvre-screen frames about 6 m up.
    - The posts are joined by top rails.
    - Raked members run back over the terrace.
    - Sources: AM18, P3, AM19. BNIM mentions rooftop terraces overlooking the skyline.
  - NW corner bay: a fully glazed 8th level that reads as a glass room on top (AM04; also seen from behind in
    AM19). Medium confidence.
  - NE corner bay: plain, one storey lower (AM04).
  - All roofs are flat with thin pale copings and no overhangs.
  - The radio mast on the penthouse in 2007 (P5) is gone in AM19.
- Materials and colours: hex values are cleaned and saturated from sunlit samples. Raw samples are in
  [brackets].

  | Material | base | main | top | Raw samples / notes |
  |---|---|---|---|---|
  | Brick (original 1968, kept on the east and west faces) | #855A48 | #AD765A | #C48D6E | [shade #876557 #916D5E; sun #B08469 #B4886C]. An orange-salmon red, lighter and more orange than the campus default "GT red brick". |
  | Mortar | | #CFC9BE | | Light grey; inferred from the AM18 close-up. |
  | White louvre blades and white steel frames | #A9B1B8 (shaded side) | #E3E7EB | #F4F6F7 | [bright blades #D6DBE2] |
  | Louvre screen as a flat material, read from 40 m or more | | #A3AAB0 | | [screen average #848B8F]. Better: a stripe texture, about 50% blade #E3E7EB over dark glass #2E3A44. |
  | Dark green-tinted glass (central south arm's side returns and the joints) | #1C2D31 | #29434A | #557379 (sky reflection) | [#232E33] |
  | North/south curtain-wall glass (clear, high-performance, low-iron per BNIM) | | #3E4F5C (day) | #465875 (sky-reflecting) | |
  | North-face spandrel bands | | #2F3B47 | | |
  | Mullions | | #3A3F44 | | Dark charcoal; from dusk photos, day value inferred. |
  | Metal panels in the east/west joints and slits | #555E68 | #6E7884 | | [#7A8595, #5F6264] |
  | Cast-stone ground-storey surround and sign band | #A8A196 (shade) | #E2DACB | #EFE9DE | [sun #ECE4D9, shade #969593] |
  | Lettering | | #2B2D2F | | Dark charcoal. |
  | Roofs | | #D0CEC7 | | Not seen; inferred light membrane. |
- Openings:
  - South face, all three bays (new, 2016-18):
    - Floor-to-ceiling glass behind exterior white aluminium sunshade screens that stand slightly off the
      glass.
    - Each 10.3 m bay screen has 5 white vertical frames, about 2.5 m apart, making 4 columns.
    - Horizontal blades at roughly 0.3-0.4 m pitch, about 10-12 per floor (estimated).
    - The screens run from the top of the stone-framed base to the roof. The central arm's screen goes one
      storey higher.
    - The central arm's side returns are full-height dark green glass.
  - North face, all three bays (new):
    - An unshaded glass curtain wall.
    - A dark horizontal spandrel band at every floor.
    - Vertical mullions about 1.5 m apart (estimated). No louvres.
  - East and west faces (1968 brick, kept), almost blind:
    - Each central arm has one narrow full-height slit window, about 1 m wide, with grey-green spandrels at
      each floor, set near one edge.
    - Each arm also has a frieze of about 14-16 vertical recessed slots in the brick, about 0.3 m wide and
      2-3 m tall, just below the parapet. It is visible in 2007 (P5) and in 2020 (AM18, AM19).
    - The corner bays' east/west faces are solid brick.
    - The joints are dark metal panels with thin glazing.
  - Ground storey:
    - Glazed, set in a pale cast-stone frame of piers and fascia.
    - Double height (Grove + level 1) on the low north and south-east sides.
    - Tiered seating shows behind the south glass (P3; interiors in the AM05-AM16 thumbnails).
  - Entrances:
    1. West (plaza) entrance, level 1: at the base of the SW corner bay's west face. "CROSLAND TOWER" in
       capitals on the cast-stone fascia (P4, AM18).
    2. "Bobby Dodd entrance", Grove Level (library news, Jul 2025): at the SE corner, facing the west end of
       Bobby Dodd Way, with a "CROSLAND TOWER" band over the doors (P1). Which face it is on (east vs south)
       is inferred.
    3. The bridge to Price Gilbert, on the west face.
- Signature features ranked by what reads from 20-60 m:
  1. White horizontal-louvre screens covering the south face: tall pale panels gridded by white posts.
  2. White steel "goalpost" frames rising about 6 m above the SW and SE corner roofs, against the sky.
  3. Blind east and west brick faces: plus-shaped massing, dark recessed joints, one slit window per arm,
     and a vertical-slot frieze at the top.
  4. The brick penthouse box crowning the centre (highest point).
  5. Dark green glass returns and slots between the white screens.
  6. North face: stacked glass curtain wall with dark floor bands (seen from the Grove), plus the NW glass
     room.
  7. Glazed, stone-framed base with "CROSLAND TOWER" over the doors.
  8. The glass bridge plugging into the west face (see "Connection").
- Viewpoints (camera positions estimated from the photo geometry):

  | ID | Location | lat | lon | x, z | Eye | Heading | Matches |
  |---|---|---|---|---|---|---|---|
  | V-CT1 | Bobby Dodd Way, SE of the tower | 33.773801 | -84.394682 | 245, 95 | 1.6 m | 314 deg (NW) | P1 |
  | V-CT2 | South face close-up, from Bobby Dodd Way | 33.773864 | -84.395006 | 215, 88 | 1.6 m | ~345 deg | P3, approximately (dusk) |
  | V-CT3 | South plaza / Cherry St edge | 33.773710 | -84.395709 | 150, 105 | 1.6 m | 25-40 deg (NNE-NE) | AM18 |

  What each matching photo shows:
  - P1: south louvres on the left, SE brick and entrance in the middle, the Old Civil Engineering gable on
    the right.
  - AM18: Price Gilbert's south face on the left, the bridge in the centre, Crosland's west brick and SW
    louvres on the right.
- Night:
  - Interiors are cool white (about 4000 K), with linear ceiling fixtures on every floor (P3, AM04).
  - The south louvre screens glow pale blue-white: backlit, with the blades readable (P3).
  - The north curtain wall reads as a lantern of stacked lit floors with dark spandrels (AM04).
  - The base glows. The white rooftop frames stay faintly visible against the sky.
  - No facade floodlights or illuminated signs were seen (inferred).
  - Black post-top campus lanterns (warm white) line the plaza and the street.
- Photos viewed: P1-P5, P7, P9, P11, AM03, AM04, AM17, AM18, AM19, F7. Details in the Photo index.
- Inferred (no photo or source):
  - Roof colours and mortar colour.
  - Louvre blade count and pitch.
  - NE corner roof treatment and the exact penthouse extent.
  - Which face carries the Bobby Dodd entrance doors.
  - Frame and louvre materials (painted steel, aluminium).
- Open questions:
  - Architect of the 1968 Graduate Addition: not found. The 2013 Historic Structure Report was not
    accessible (HTTP 403).
  - "Ten story" vs "eight stories": is there a basement or sub-level?
  - Contractor: Brasfield & Gorrie, or Rau Construction as Architect magazine lists?

## Price Gilbert Memorial Library

- Identity: S. Price Gilbert Memorial Library ("Price Gilbert", "PG"), part of the Georgia Tech Library.
  - Named for Judge Sterling Price Gilbert, whose gift of Coca-Cola stock funded it.
  - Ground broken 5 Jul 1951; dedicated 21 Nov 1953.
  - International Style. Lead designer: Paul M. Heffernan of Bush-Brown, Gailey & Heffernan (Atlanta). The
    building was widely published as a model of modern library design.
  - Renewal (Library Next phase 2): BNIM with Praxis3, completed spring 2020, fully open fall 2020.
    - The 1953 curtain walls were rehabilitated with high-performance glazing "keeping the original look"
      (Praxis3).
    - The 1968 rotunda and connector were removed (see Connection).
    - Awards: Georgia Trust 2021 Excellence in Sustainable Preservation; AIA Georgia 2021 Honor Award.
    - Whole project: $64-75M, 217,652-230,000 sq ft.
  - OSM relation/3178630; gatech BLDG_NUM 77. The relation's polygon also includes the bridge.
  - Address: 704 Cherry St NW. The library also uses 260 4th St NW.
  - Nominatim point: lat 33.7743977, lon -84.3957785, x 143.6, z 29.0. Main-block centroid: x 145.6, z 33.6.
- Size:
  - Main block (measured, OSM): x 116.3-171.1, z 16.6-49.2, i.e. 54.8 m E-W by 32.6 m N-S.
  - Newcomb & Boyd: "four story", about 100,000 sq ft. The library uses Grove Level + floors 1-4.
  - Section (from the student paper and photos):
    - The north glass wall has two tall bands, each holding a main floor plus a set-back mezzanine: floors
      1+2 and 3+4.
    - A recessed glazed Grove Level storey sits under the bands.
    - The south plaza meets the building at level 1.
  - Heights (estimated, +-2.5 m):
    - Main roof / top of the stone frame: ~20.5 m above the Grove lawn, ~15.5 m above the plaza (about
      311-312 m absolute).
    - Rooftop brick penthouse: about +3 m more (~23.5 m above the Grove).
    - Each glass band ~7-8.5 m tall; Grove storey ~4-4.5 m.
  - Height evidence:
    - AM18: PG scaled against Crosland's 7 floors at an estimated distance ratio.
    - AM02: door scale.
    - AM03, AM04: cross-checks against the bridge and people.
- Massing and roof: a long, low, flat-roofed slab.
  - North: a crisp rectangular glass box set in a pale stone/concrete "picture frame" (top, middle and
    bottom bands plus end jambs). It cantilevers about 2-3 m over a recessed, fully glazed ground storey
    (the Grove Level).
  - East and west ends: solid red-brick walls. They were windowless in 1953 by design, for glare control.
  - South: brick wall with window bays.
    - A thin flat roof slab with about 1.5 m overhang and a white soffit.
    - A continuous pale concrete canopy/ledge with a thin railing runs the full length at about mid-height.
  - Roof:
    - Flat, membrane, near-white in 2019 (P8).
    - A long, low brick penthouse block is set back on the roof over roughly the middle three-quarters of the
      length (P6, P7, AM18; rendering AM01), with grey mechanical louvres (P7).
- Materials and colours: hex values are cleaned and saturated from sunlit samples. Raw samples are in
  [brackets].

  | Material | base | main | top | Raw samples / notes |
  |---|---|---|---|---|
  | Brick (1953) | #8A604D | #B57F63 | #C78F73 | [sun #B68B76; phone #CC9C79 #C29371]. A hair pinker and lighter than Crosland's brick in the same photo; one shared brick is acceptable. |
  | Pale concrete / cast stone (north frame, south canopy, window fins, eave fascia) | #A39686 (shade, underside) | #E6E1D7 | #F3EFE8 | Cool fins #D5D8DC. [canopy face #F1ECE4, fins #D3D6DC, underside #A29485]. Only dusk photos of the north frame; it looks like the same warm pale material (material type inferred). |
  | North curtain-wall glass | | #3E4F5C (day) | | Very transparent, interior visible. |
  | Mullions | | #3B3E40 | | Charcoal; from dusk photos, day value inferred. |
  | South window glass | | #45494B | | Darker. [#4A4B48] |
  | Roof membrane | | #DAD7CF | | [#EDEAE1, 2019] |
  | Soffits | | #EEEBE4 | | Inferred. |
- Openings:
  - North face (the 1953 signature; curtain wall renewed 2020):
    - About 26 vertical panes (about 2.1 m each), grouped in pairs, along each glass band.
    - Each band reads as 2 tiers, with the mezzanine line showing about 40% up behind the glass.
    - Ground storey: a continuous glass storefront set back under the cantilever.
    - "PRICE GILBERT LIBRARY" sign panel (dark capitals on a pale panel) over two pairs of doors at the east
      end of the north face (AM02, AM03, AM04). This is the Grove Level entrance beside the stair under the
      bridge.
  - South face (P4, P6, P7, AM18; F2 = 1953 photo):
    - Six tall window bays, each about 3.5-4 m wide and 2 panes wide, in thin projecting pale concrete
      surrounds, alternating with plain brick panels.
    - Two rows of windows: level 1, and above the canopy.
    - South entrance (level 1, plaza): in the second window bay from the east end, with a "PRICE GILBERT
      LIBRARY" panel over the doors. This is probably the library's "Cherry Street entrance", next to the
      first-floor exhibit gallery (inferred).
    - History: the 1953 main entrance was at the west end of the south face. The student paper says it was
      replaced (apparently with the 1968 addition) by a round entrance rotunda in the corner by Crosland: a
      drum clad in travertine-like stone, with a green copper roof and "PRICE GILBERT MEMORIAL LIBRARY" on its
      fascia (P5, P7). It was gone by 2020 (P4, AM18).
  - East end: blind brick. The bridge attaches here.
  - West end: blind brick.
    - In 1953 it had a ground-floor entrance and the library name in widely spaced capitals (student paper).
      F3 shows that lettering style on the original entrance.
    - Current state not photographed.
- Signature features ranked by what reads from 20-60 m:
  1. North: a full-length two-band glass box in a pale frame, floating over a recessed glass ground storey.
     It glows at night.
  2. Solid red-brick end walls bracketing the glass box.
  3. South: rhythm of tall framed windows and brick panels, the long white canopy band, and the thin
     overhanging roof slab.
  4. A low brick penthouse riding on the roof.
  5. The glass bridge to Crosland at the east end.
  6. "PRICE GILBERT LIBRARY" panels over the north and south doors.
  7. Dark gravel beds and big trees along the north side.
- Viewpoints (camera positions estimated from the photo geometry):

  | ID | Location | lat | lon | x, z | Eye | Heading | Matches |
  |---|---|---|---|---|---|---|---|
  | V-PG1 | The Grove | 33.774796 | -84.395709 | 150, -15 | 1.6 m | 150 deg (SSE) | AM04 |
  | V-PG2 | Plaza, west edge | 33.773982 | -84.395979 | 125, 75 | 1.6 m | 60 deg | P4 (GoPro fisheye, distorted) |
  | V-PG3 | Skiles Walkway, looking east | 33.774009 | -84.396898 | 40, 72 | 1.6 m | 85 deg | AM17 and P9 |

  What each matching photo shows:
  - AM04: PG north face on the right, the bridge and stair in the centre, Crosland's north glass on the
    left.
  - AM17: Clough Commons on the left, PG's south face, Crosland behind, the grand stair ahead.
- Night:
  - The north curtain wall reads as a warm lantern: amber to warm white, with wood ceilings and linear LED
    strips visible (AM02, AM03, AM04).
  - The pale frame is lit only by spill light.
  - The south windows and the ground storey glow.
  - Sign panels are not illuminated (inferred).
- Photos viewed: P4-P8, P11, AM01 (rendering), AM02, AM03, AM04, AM17, AM18, F2, F3, F7, F8. Details in the
  Photo index.
- Inferred (no photo or source):
  - North-frame material.
  - Mullion day colour.
  - Current roof membrane colour (P8 shows it mid-renovation).
  - Current west elevation and its lettering.
  - Exact penthouse length.
- Open questions:
  - Does the west end still carry the original spaced "PRICE GILBERT LIBRARY" letters?
  - Where is the "screened-in porch next to the Grove" mentioned by Architect magazine? It is not seen in
    any photo.

## Connection: the glass bridge and the passage under it

- Before:
  - A heavy 1968 brick-and-concrete connector joined PG floors 2-4 to the tower. It had ribbon windows and
    white spandrels (F8, pre-renewal north elevation).
  - A copper-roofed rotunda sat in the plaza corner (P5).
- Now:
  - The architect describes the link as lifted off the ground so people can walk from the south end of
    campus to the north.
  - Two fully glazed storeys: clear glass, dark charcoal mullions, thin vertical LED lines inside.
  - It probably houses the library's "Media Bridge" (the service is named on the Library Next page; its
    location in the bridge is inferred).
  - Below the glass box: a thinner open deck level with a light railing (AM03). The student paper mentions
    an open-air section at the 2nd-floor level.
  - Passage underneath: 10-12 m wide.
    - From the plaza it is about one storey of clear height.
    - It continues north as a wide concrete stair down about 5 m to the Grove: two flights with a landing,
      metal handrails, lamp posts (AM03, AM04).
- Footprint (OSM, part of PG's relation): x 171.1-183.9, z 36.2-49.1, about 12.8 x 12.9 m.
- Underside height (estimated):
  - About 4.5-5 m above the plaza (AM18).
  - About 10 m above the Grove at the north end (AM03).
- Colours:
  - Glass in daylight: #44566F [#465875].
  - Frame: #33383D (inferred from dusk photos).
  - Deck soffit: #4A4E52 (inferred).
- Night: bright white glow with vertical light lines. The stair is lit (AM03, AM04).
- Point of interest: Nominatim places "Blue Donkey Coffee" (704 Cherry St) at x 186, z 40.5, at the foot of
  the bridge / Crosland's west side. Whether it is still operating is unverified.

## The south plaza (between PG's south face and Crosland's west face)

- No official name found.
- Extent: about x 110-183, z 49-95 (inferred from photos and the street nodes).
- Level: about 297 m, which is level 1 of both buildings.
- Paving:
  - Light concrete in large square panels about 1.5-2 m: base #A8A49B, main #C7C3BA, top #D6D3CB
    [#BDBBB8, #CFCCC5].
  - A grid of red brick paver bands about 0.4-0.6 m wide: main #9C5B45 (campus default; the photo samples
    were washed out), base #7E4535.
- Furniture (AM18, P4):
  - Round grey granite drum seats, about 1 m in diameter and about 0.45 m high: main #C9CBCC, shade #8E9196
    [sunlit top #D7D9DC].
  - Black campus post-top lanterns.
  - Young street trees.
  - Low planting beds along Crosland's west face.
- Edges:
  - South: the road.
    - Cherry St meets the plaza edge (an OSM node on Cherry St NW at x 156, z 98).
    - Bobby Dodd Way runs east along Crosland's south face (node at x 230, z 74, at the SE corner; the 2018
      map in F7 labels it there).
    - The road is asphalt, with red brick paver patches at the crossings.
  - West: the grand stair, wide and terraced with concrete planter walls, descends west to the Skiles
    Walkway, about 6-7 m lower by Clough Commons (P9, AM17).
  - North-east corner: the passage under the bridge.
- Removed (2007, P5):
  - A dark rectangular reflecting pool with a large white carved marble block sculpture (a pierced,
    wave-cut cube), on pinkish exposed-aggregate paving in front of the rotunda.
  - Current whereabouts of the sculpture: unknown.

## The Grove (north lawn) and surroundings

- The Grove:
  - Lawn with mature trees north of PG, up to the 4th St NW loop (z about -60 to -82, x 113-149).
  - Dark grey gravel beds along PG's north face. Day colour inferred about #4A4D52 [dusk #3E4252].
  - Paths of concrete squares with brick bands.
  - Grade about 290.5-292 m.
  - The BNIM rendering (AM01) shows a café terrace with steps down to the lawn. Whether it was built as
    drawn is unverified.
- Neighbours:
  - West / south-west: Clough Undergraduate Learning Commons. Glass, grey corrugated metal panels, white
    steel sunshade canopies (AM17, P9). The Skiles Walkway runs east-west south of Clough and PG.
  - South-west: Skiles Classroom Building, a long flat-roofed brick slab with ribbon windows (P8, P11).
  - South, across the road: a tall Collegiate Gothic block (red brick, stone trim, gables, dormers; AM19
    left). It is probably the D. M. Smith Building, inferred from its Commons caption "seen from Crosland
    Tower" and its Cherry St address.
  - East: Old Civil Engineering Building.
    - Collegiate Gothic: red brick, pale stone trim, gables, grey slate-look roof #8F8A80.
    - A Commons photo of its south side was taken at x 283, z 81 with Crosland behind.
    - It is the gabled building right of Crosland in P1, P2 and AM19.
  - North-east: Hinman Research Building (labelled in F7; not photographed here).
- Views from Crosland's upper floors: the Downtown and Midtown skylines (interiors AM11, AM12, thumbnails).

## Colour summary

| Material | base | main | top |
|---|---|---|---|
| Library brick (both buildings; PG slightly pinker) | #855A48 | #AD765A (PG #B57F63) | #C48D6E |
| Pale concrete / cast stone (PG frame and canopy; Crosland base) | #A39686 | #E6E1D7 | #F3EFE8 |
| Crosland white louvres and frames | #A9B1B8 | #E3E7EB | #F4F6F7 |
| Louvre screen read as a flat material | | #A3AAB0 | |
| Crosland dark green glass | #1C2D31 | #29434A | #557379 |
| Curtain-wall glass, day (base = Crosland north spandrel) | #2F3B47 | #3E4F5C | #465875 (sky reflection) |
| Mullions / bridge frame | | #3A3F44 | |
| Joint metal panels | #555E68 | #6E7884 | |
| Plaza concrete | #A8A49B | #C7C3BA | #D6D3CB |
| Brick paver bands | #7E4535 | #9C5B45 | |
| Granite drum seats | #8E9196 | #C9CBCC | |
| Roof membrane | | #D0CEC7 (Crosland, inferred) / #DAD7CF (PG) | |

## Text sources

| Source | Used for |
|---|---|
| Wikipedia, Georgia Tech Library | Dates, Heffernan, the 1985 renaming, renovation sequence. |
| Architect magazine (https://www.architectmagazine.com/?p=305941) | BNIM team, 230,000 sq ft, bridge lifted for south-north passage, rooftop terraces, screened porch by the Grove, 19 photos (Jonathan Hillyer / David Hamilton). |
| Praxis3 project page | North and south brick walls replaced by curtain walls with external sunshades; PG glazing rehabilitated keeping the original look; 217,652 sq ft; about $75M; 2021 awards. |
| BNIM project material (via search) | Low-iron glass for the tower's north and south faces. |
| Newcomb & Boyd | PG "four story", 100,000 sq ft; Crosland "ten story", 130,000 sq ft; LP3 as associate. |
| Brasfield & Gorrie (via search) | Crosland skin rework; saw-cut slabs for atria. |
| GT News, 11 Jan 2019 | Reopened 6 Jan 2019; closed since Jan 2016; eight stories; original brick facade removed. |
| library.gatech.edu | Bobby Dodd entrance on the Grove Level (news, Jul 2025); Grove Level of PG entrance and INFODesk (visitors page). |
| Emory ARTHIST 275 student paper "Bauhaus to Brutalism" (unreviewed; read in full) | See the list below. |
| Nominatim / OSM (10 requests used) | Relation ids, footprints, Cherry St, 4th St NW, Bobby Dodd Way, POIs. |
| Not read: 2013 Historic Structure Report (GT repository, HTTP 403) | It is the best source for exact dimensions. |

The student paper covers:
- The 1953 facade logic: a glass north face whose bands hold mezzanines, a brick-and-window south face, and
  blind east and west ends.
- The original entrance, and the rotunda that replaced it.
- The 1968 link to PG floors 2-4.
- The renewal's glass bridge with an open-air section.
- A 2018 map labelling Bobby Dodd Way NW.

## Photo index

Local folder:
/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/crosland_pg/

In the entries below, `refs/<file>` means that folder.
- Commons pages are https://commons.wikimedia.org/wiki/File:<name>.
- Architect magazine images are https://www.architectmagazine.com/wp-content/uploads/sites/5/<path>.
- All files were opened with Read.

Commons (CC BY / CC BY-SA):

- P1 — "Crosland Tower.jpg" (2019, JJonahJackalope), `refs/c_Crosland_Tower.jpg`
  - Shows: from Bobby Dodd Way, SE. South louvres and the glass slot on the left; the brick mass; the
    "CROSLAND TOWER" entrance band; the Old CE Gothic gable on the right; brick-edged sidewalks; black
    lanterns.
  - Changed: placed the SE (Bobby Dodd) entrance; confirmed the louvred face is the south face.
- P2 — "Crosland Tower, Georgia Tech.jpg" (16 Nov 2019, from Bobby Dodd Stadium),
  `refs/c_Crosland_Tower_Georgia_Tech.jpg`
  - Shows: telephoto of the south and east sides, the penthouse box, the glass room and terrace frames, the
    Old CE roof.
  - Changed: storey ratios (corner : cross : penthouse); the penthouse vent.
- P3 — "Crosland Tower at night.jpg" (25 Jun 2019, Jwright322), `refs/c_Crosland_Tower_at_night.jpg`
  - Shows: the south face at dusk. Three louvred bays with white frames above; dark joints; a double-height
    glazed base with tiered seating; the sloping street with a cable railing.
  - Changed: floor-to-floor of about 4.3 m; louvre and frame detail; the night look.
- P4 — "The Georgia Tech Library.jpg" (7 Aug 2020, fisheye), `refs/c_The_Georgia_Tech_Library.jpg`
  - Shows: the plaza. PG's south face with its canopy and the "PRICE GILBERT LIBRARY" door panel; the bridge
    over the passage; Crosland's west brick with the slit window and the "CROSLAND TOWER" entrance; concrete
    and brick-band paving.
  - Changed: plaza layout and entrances; the rotunda is gone.
- P5 — "Georgia Tech Library Front.jpg" (13 Aug 2007), `refs/c_Georgia_Tech_Library_Front.jpg`
  - Shows: the pre-renewal state. The copper-roofed rotunda; the reflecting pool and marble sculpture; the
    old tower with its slot frieze and mast.
  - Changed: history notes; showed that the slot frieze is original.
- P6 — "Price Gilbert Memorial Library renovations.jpg" (27 Sep 2019),
  `refs/c_Price_Gilbert_Memorial_Library_renovations.jpg`
  - Shows: PG's south face wrapped for renovation; the new bridge on the right; the roof penthouse block; the
    brick-paver plaza.
  - Changed: confirmed the penthouse block and the south-face rhythm.
- P7 — "Price Gilbert Memorial Library under renovation.jpg" (2019),
  `refs/c_Price_Gilbert_Memorial_Library_under_renovation.jpg`
  - Shows: the rotunda still standing, with "...GILBERT MEMORIAL LIBRA..." on its fascia; the bridge's steel
    frame; Crosland's SW louvres and stone base.
  - Changed: rotunda position, and that it was removed 2019-20.
- P8 — "Skiles Walkway, GA Tech.jpg" (Nov 2019, from Crosland), `refs/c_Skiles_Walkway_GA_Tech.jpg`
  - Shows: looking west over PG's white roof membrane; Clough's solar panels; Skiles' flat roof.
  - Changed: roof colour; the neighbours.
- P9 — "Skiles walkway.jpg" (2019), `refs/c_Skiles_walkway.jpg`
  - Shows: the walkway looking east. Concrete with twin brick bands; the grand stair rising to the library;
    Crosland's brick boxes and white frame.
  - Changed: the grade step; paving.
- P10 — "Georgia Tech Library.jpg" (2008), `refs/c_Georgia_Tech_Library.jpg`
  - Shows: an interior of computer desks.
  - Changed: nothing.
- P11 — "Skiles Walkway, Georgia Tech.jpg" (Nov 2019, from Crosland), `refs/c_Skiles_Walkway_Georgia_Tech.jpg`
  - Shows: looking down on the plaza under construction; PG's south face with tall pale fins and the canopy;
    Clough; Skiles.
  - Changed: confirmed the plaza is south of PG.

Architect magazine gallery (photos by Jonathan Hillyer, first image credited David Hamilton / Praxis3):
- All 19 were viewed together on a contact sheet. Exteriors were then opened at full size.
- AM05-AM16 (`refs/am05_*` .. `refs/am16_*`) are interiors seen only as thumbnails: atria, tiered seating, and
  reading rooms with Downtown/Midtown views. They changed nothing exterior except confirming the tiered
  seating and the skyline views.

- AM01 — `refs/am01_0409f6a0.jpg` (2021/0409f6a0f7194767847f3ca6afc5efd8.jpg)
  - This is a RENDERING (BNIM; the same image is the student paper's cover), not a photo.
  - Shows: PG's north face with a café terrace and the set-back penthouse.
  - Changed: design intent only.
- AM02 — `refs/am02_de2c655b.jpg` (2025/06/de2c655b1a6f4785a475a1b322b80d81.jpg)
  - Shows: PG's north face at dusk from the NE. Two glass bands in a pale frame; cantilever over the glass
    ground storey; brick east end; sign panel.
  - Changed: north-face composition; the ~26 panes; warm night glow; the PG height estimate.
- AM03 — `refs/am03_e80719ad.jpg` (2025/06/e80719ad2a7142728607abc30b3f1f40.jpg)
  - Shows: PG's NE corner; the bridge (two glass storeys over an open deck) above the stair; Crosland's north
    glass; a gravel bed; paver paths.
  - Changed: the bridge section; the PG height cross-check.
- AM04 — `refs/am04_f4af4e19.jpg` (2025/06/f4af4e1937f9401cae1941dda977cfc6.jpg)
  - Shows: from the Grove at dusk. Crosland's north face (glass, dark spandrels; NE corner one storey lower;
    NW bay full height); the bridge; the stair; PG north.
  - Changed: the north-face design; the floor count (Grove + 1 double-height base, then 6 glazed floors);
    corner heights.
- AM17 — `refs/am17_44e14e23.jpg` (2025/06/44e14e2302044576a4be9a727e87b217.jpg)
  - Shows: the Skiles Walkway looking east. Clough Commons; PG's south face; Crosland; the grand stair with
    terraced planters.
  - Changed: the walkway and stair relationship.
- AM18 — `refs/am18_4dfa50e4.jpg` (2025/06/4dfa50e4b63d43a184445c0ba08bf1b1.jpg)
  - Shows: from the south plaza in daylight. PG's south face (brick, framed windows, canopy, eave,
    penthouse); the bridge over the passage; Crosland's west brick (slit window, slot frieze); the SW louvres;
    the white rooftop frames; the green glass return; the "CROSLAND TOWER" entrance; granite drums.
  - Changed: most of Crosland's facade logic, and the main colour samples.
- AM19 — `refs/am19_7f73c731.jpg` (2025/06/7f73c731dbe047c8b909c9b3e29f1be7.jpg)
  - Shows: an elevated view from the SE. South louvre bays; green glass; brick east face with the frieze and
    the slit window; the penthouse with its vent; the NW glass room behind; the Gothic neighbours.
  - Changed: roofscape; penthouse; corner treatments; neighbours.

Student paper PDF:
- Source: https://ats.emory.edu/_includes/documents/ARTHIST_InDesign%20Final%20Paper_example%205.pdf
- Local copy:
  /Users/anikethcheluva/.claude/projects/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/tool-results/webfetch-1796196541008-79opn8.pdf
- All 11 pages were read with Read.

- F2 — 1953 south facade, black and white.
  - Changed: confirmed that the window/brick rhythm, the canopy and the penthouse are original.
- F3 — The original entrance, with spaced capitals "PRICE GILBERT LIBRARY" on brick above a wide stair.
  - Changed: the lettering style note.
- F7 — A 2018 map screenshot (not a photo).
  - Changed: the rotunda location; the Bobby Dodd Way label south of Crosland; Hinman to the north-east.
- F8 — The pre-renewal north elevation of the 1968 connector.
  - Changed: the "before" note.
- F9 — A concept rendering, "Proposed Academic Center" (never built).
  - Changed: nothing.
- F11, F12 — Interiors.
  - Changed: nothing.
- The PDF also contains Bauhaus photos (irrelevant).

Count of distinct photographs of the subject actually viewed: 34.

| Group | Count | Notes |
|---|---|---|
| Commons | 11 | P10 is an interior. |
| Architect magazine photos | 18 | 6 exteriors at full size; 12 interiors as thumbnails only. |
| PDF photos | 5 | F2, F3, F8, F11, F12. |

Renderings (AM01, F9) and the map (F7) are not counted.

- Derived zoom crops and colour-sample tiles are in
  /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/work/
- Downloads total about 14 MB, plus the 6 MB PDF fetched by WebFetch.
