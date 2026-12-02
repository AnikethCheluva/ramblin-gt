# Klaus Advanced Computing Building + "the ECE building" (Van Leer) (slug: klaus_ece)

Reference research for the RAMBLIN' landmark builder (DESIGN.md landmarks 12 and 13). Researched 2026-12-02.

What the brief's names resolve to:
- "kalus building": the Christopher W. Klaus Advanced Computing Building ("Klaus"), opened 2006. This file also
  covers its Binary Bridge and the courtyard west of it.
- "the ECE building": the Blake R. Van Leer Electrical and Computer Engineering Building ("Van Leer"), 1961. Its
  south drum was renovated in 2016-18. The reasons and the alternatives are in the next section.

Conventions
- Local metres: x = (lon + 84.39733) * 92530.6 (east), z = -(lat - 33.77466) * 110574 (south). Negative z is
  north. The origin is Tech Green; terrain h0 = 284.1 m.
- Photo IDs, all listed with URL and local path in "Photo index" at the end:
  - C1-C12: Wikimedia Commons
  - N1-N8: GT News "Hidden Georgia Tech: architectural details" features (photos by Rob Felt)
  - A1-A5: Archinect images. A1 and A2 are the two pages of the Perkins+Will project sheet. A3-A5 turned out to
    show other projects and were discarded.
  - B1-B5: BLDGS (architect of the 2018 drum renovation) project page
  - H1: GT Hypergrid; M1: MIT Dome thumbnail
  - PP52, PP188: pages of the 2009 Georgia Tech Historic Preservation Plan PDF
  - AER: Esri World Imagery z19 mosaic with OSM outlines and a 50 m grid drawn on it
- Labels used below:
  - "measured": OSM footprints, the aerial, or pixel measurement.
  - "estimated": photo scaling with the assumptions stated, typically +-2-3 m.
  - "inferred": no photo or source shows it directly.
- Ground: the project terrain grid (data/terrain.bin.gz; a smooth DEM, +-1-2 m).
  - Klaus east plaza at the foot of the grand stair (x 150-170, z -253): ~277.5 m.
  - Klaus portal mouth (143, -253.5): ~280 m.
  - Klaus courtyard and the Binary Bridge's east landing: ~283.5-284 m.
  - Ferst Drive around Klaus: ~286 m at (83, -386), ~282.5 m at (124, -360), ~278.7 m at (155, -311), ~277 m
    at (174, -276).
  - So the Klaus site falls about 6 m from the courtyard (west) to Ferst Drive (east). That is why the east
    facade shows one more storey than the courtyard side.
  - Van Leer: south lawn ~282.5-283 m; SE and NE corners ~283.3 m; drum ~285.7 m. The DEM rises to ~288-291 m
    on the Atlantic Drive (west) side. The BLDGS section (B4) draws level ground on the south side, so treat the
    DEM's west-side rise with caution.

## Which building is "the ECE building"

- Answer: Van Leer, 777 Atlantic Drive NW. Confidence: high.
- Evidence:
  - The School of ECE's "ECE buildings" page describes Van Leer as the school's administrative home, with
    classrooms, teaching and research labs, and offices.
  - 777 Atlantic Drive NW is the school's main mailing address.
  - OSM tags it loc_name "Van Leer Building (Electrical and Computer Engineering)".
  - It was built for Electrical Engineering, which moved in during January 1962 (GT bulletin, via search).
- Strong alternatives (short notes at the end of the Van Leer section):
  - Klaus. It holds much of ECE's computer-engineering faculty and is the school's shipping address. A
    computer-engineering student might mean Klaus.
  - Pettit MiRC, joined to Van Leer by a skywalk.
  - TSRB and Centergy One in Tech Square.
  - ECE uses 10-11 buildings in all (ECE buildings page).
- Nothing new is planned. The Feb 2026 GT News roundup of campus construction lists no new ECE building and no
  project at Van Leer or Klaus.

## Site plan (measured from OSM)

```
 North is up (negative z). Schematic, not to scale. Numbers are local metres.

                                        north tip (92,-359)
                                     .--------------.
   CCB (College of Computing)       /  NORTH WING    `.          Ferst Dr wraps the
   x -28..39, z -335..-268         /   (arc bar)       \         north and east sides
                       NW lot --> '----.                \
                                        \  FAN BLOCK     |
   BINARY BRIDGE =====================> |  atrium at     |       EAST PLAZA ~277.5 m
   x -3..63, z ~ -268                   |  west end      |
                                        '---. notch .----+  <==  grand stair + portal
   Pettit MiRC   Caddell    COURTYARD       |  SOUTH     |       on the axis z ~ -253.5
   x -32..28     x 37..52   x 60..100       |  WING      /
   z -256..-180  z -246..   z -255..-200    '-----------'  south tip (129,-197)
        |                   (open to the south; Architecture West beyond, x 90..147, z -177..-140)
        | skywalk (way/42706131) x -5..22, z -181..-174
   VAN LEER main block x -11.6..46.5, z -174.3..-118.2 (58 x 56 m)
   connector x -9.3..0.3, z -118.4..-105; drum centre (-4.8,-92.6), diameter ~25 m
   south lawn + gravel cafe strip (x 13..57, z -111..-101)
   Atlantic Drive (brick walk) at x ~ -45, west of Van Leer
```

Neighbours: Emerson (x -23..46, z -376..-348) north of the CCB; Pi Kappa Alpha's house (way/42830320, centre
about (190, -228)) east of Klaus across Ferst Drive; Architecture East (x 144..219, z -172..-115).

## Klaus Advanced Computing Building

- Identity:
  - Official name: Christopher W. Klaus Advanced Computing Building (OSM name; short_name "Klaus"). Students say
    "Klaus" or "the Klaus building". The brief's "kalus" is a misspelling of it.
  - Nickname: one Commons description (C3) says students call it the "Colisseum of Computing". Single source;
    unverified.
  - Dates:
    - Chris Klaus, a former GT student and internet-security entrepreneur, gave $15M in 2000.
    - The contractor, WG Yates & Sons, took over the site in Feb 2004. A "virtual ground breaking" was held on
      1 Apr 2004. Rock had to be blasted, and the building was closed in by summer 2005.
    - Official opening 26 Oct 2006. The Perkins+Will sheet (A1) gives completion as 2007; the 2009
      preservation plan says 2006.
  - Architect: Perkins+Will (Atlanta). Lead architect Manuel Cadrecha (search snippet only).
  - Cost and size: $39M; 210,000 sq ft (A1). Wikipedia and the campus computing site give 414,000 sq ft. That
    figure probably includes the parking deck (inferred). LEED Gold.
  - Program (A2): research labs for the College of Computing and ECE (70 labs), 8 computer class labs, 5 large
    classrooms, study lounges, offices and a 200-seat auditorium.
  - OSM way/42706123: gatech BLDG_NUM 153, building:levels 3, 266 Ferst Dr NW, wikidata Q6419835.
  - Position: outline centroid lat 33.777151, lon -84.396146 = x 109.6, z -275.4. Wikipedia's point (lat
    33.777524, lon -84.396128 = x 111.2, z -316.7) lies in the north part.
- Size:
  - Footprint (measured, OSM): 6,601 m2. Bounding box 80.8 m E-W (x 62.6-143.4) by 161.3 m N-S (z -358.7 to
    -197.4). The east edge of the outline is the outer edge of the visor (AER), so the enclosed floor plate is a
    little smaller.
  - Floors: 3 above the courtyard (OSM; A1 calls the atrium three-storey). On the east, the falling ground
    exposes a fourth, lower storey: the red-brick base under L1 (C2, C3). What that base holds (a deck level or
    services) is inferred.
  - Heights (estimated from C2, scaled by the doors in the portal at ~2.1-2.4 m; +-2 m):

    | Part | Above the east plaza (~277.5 m) | Above the courtyard (~283.5 m) | Absolute |
    |---|---|---|---|
    | Bottom of the sign band | 8.6 m | ~2.6 m | ~286 m |
    | Sign band | 1.25 m tall | | |
    | Top of the visor = main roof | ~20 m (19-22) | ~14-16 m | ~297.5 m |
    | Atrium fins = highest point | ~22-24 m | ~16-18 m | ~300 m |

    - From the sign band to the visor top measures 10.4-11.4 m (L2, L3 and the parapet and visor zone).
    - The atrium fins rise 2-3 m above the atrium roof (N3, A1).
  - Sources: OSM (footprint, levels), C2 (heights), A1 and N3 (atrium), the DEM (grades).
- Massing and roof:
  - Plan (measured): a fan of three blocks behind one curved east facade.
    - East facade: one circular arc that follows Ferst Drive.
      - Centre (15.3, -255.9) = lat 33.776974, lon -84.397165. Radius 128.2 m (fit residual <= 0.11 m).
      - It runs from bearing 36.7° (north tip at (91.8, -358.7)) to bearing 117.1° (south tip at (129.4,
        -197.4)). That is about 180 m of arc.
      - Both end faces are radial cuts (they point at the centre).
    - That arc is the visor's outer edge. The glass line sits about 3.5-4.5 m inside it, at a radius of about
      124 m (AER, estimated).
    - North wing: an arc-shaped bar between radius ~108 and 128 m, so about 20 m deep.
    - Central fan block: west face at x 62.7-71 (radius ~48 m); NW diagonal face from (66.7, -296.2) to (103.9,
      -317.9); south face at z -258.8 to -264.
    - South wing: an arc bar with its inner (west) edge at radius 84-92 m, i.e. from about (103, -248) to (94,
      -216).
    - The triangle between the north wing and the fan block on the NW side is outside the building. It is a
      small accessible parking lot.
  - Through-route (measured):
    - An open-air notch at x 99-123.5, z -248.1 to -258.8. Footway way/43613895 runs through it at z ~ -253.5.
    - East of it, a covered portal under the arc bar runs from x 123.5 to ~143.
    - The grand stair rises west from the plaza into the portal. The axis is due east-west and almost radial
      to the arc; it meets the arc about 26° from the south tip, not at the arc's midpoint.
  - Atrium: a glazed volume at the west end of the central block, where the Binary Bridge lands at (62.8,
    -267.9). It has a pale-aqua glass grid, and paired white fins rise 2-3 m above its roof (A1, N3). AER shows
    the fin structure at about x 70-80, z -270 to -258. The exact position is inferred from AER and the bridge.
  - Roofs (AER): flat.
    - Radial roof planes on the fan block.
    - A sawtooth skylight strip on the south wing at x 106-117, z -236 to -215.
    - A raised roof at x 117-134, z -230 to -210.
    - A dark rectangle at x 90-110, z -320 to -308 (equipment or a skylight; inferred).
  - Visor: a white steel frame along the whole arc, cantilevered ~3.5-4.5 m from the top of the curtain wall.
    It has radial ribs and a light grille infill (A2, C1-C4). It is the building's skyline.
  - Under the building: a three-level parking deck, 550 spaces per A2 (Wikipedia: 534).
    - OSM way/179235505: layer -1, x 81.5-136.1, z -317.5 to -210, permit E40.
    - The two one-way service roads off Ferst Drive at (135, -324) and (139, -316) are probably its ramps
      (inferred).
- Materials and colours (hex; cleaned and slightly saturated from sunlit samples; raw samples in brackets):

  | Material | base | main | top | Notes |
  |---|---|---|---|---|
  | Brick (base storey, end piers, wing faces) | #6E3D35 | #8E4F42 | #A86857 | [#73453F, #AB7668; overcast #8F6D5F] (N5, C2, C4). Close to the world palette's GT red brick, slightly pinker. |
  | Curtain-wall glass | #4F6B7D | #6E8FA5 | #AFC8D0 | Pale aqua-blue. Use top for light spandrels and sky reflections. [#577488, #7B9BB3, #BED2D6] (N3, N5, C2) |
  | White steel: visor, louvers, fins, mullions | shade #BFC3C8 | #E6E6E2 | | (N3, N4, C2) |
  | Cream round columns (L1) | shade #C9C6BE | #E2DFD6 | | (C2, C3) |
  | Sign band | | #E4E6E6 | | Dark grey or black capitals (C2) |
  | Plaza concrete | | #DDD3C4 | | (C2) |
  | Plaza brick bands | | #A8604C | #BC7A64 | [#BA8674] (C2, C4) |

- Openings:
  - East arc, bottom to top (C2, C3, A2):
    - A red-brick base storey with tall, narrow, white-framed slot windows.
    - L1: large gridded windows in white frames, set back behind a row of cream cylindrical columns (~0.8-0.9 m
      diameter).
    - A white fascia band. Above the portal it carries the sign "KLAUS ADVANCED COMPUTING BUILDING" in dark
      capitals.
    - L2-L3: a continuous pale-aqua curtain wall with thin white mullions. Dense horizontal grey-white sun
      louvers run along each floor: several blades per floor, projecting ~1 m (N5, A2).
    - The visor on top.
  - Portal: about 8.5 m clear above the plaza, with three white cylindrical columns and the wide concrete
    stair. You can see through it to the open notch and the sky (C2, C3).
  - End faces and wing ends: brick. A2 shows a tall brick end pier at the north end; N5 shows brick beside a
    louvered glass bay.
  - Courtyard side (A1): brick volumes with gridded window bands and a two-storey glazed entrance at the end of
    the walk. The louvered curtain wall and the visor show above them.
  - Atrium: a full-height glass grid behind white fins (N3, A1).
  - Column and window spacing were not measured. Take them from C2.
- Signature features, ranked by what reads from 20-60 m:
  1. The ~180 m curved east facade topped by the continuous white cantilevered visor (C1-C4, A2).
  2. The pale-aqua curtain wall striped with horizontal white sun louvers (N5, A2).
  3. The central portal and grand stair under the white sign band (C2, C3).
  4. The Binary Bridge: white X-braced steel frames, a translucent canopy, and aqua glass printed with 0/1
     digits that spell KLAUS (C5, N1, N2, N4, H1).
  5. The colonnade of cream round columns along L1, over the red-brick base (C2, C3).
  6. The glass atrium with paired white fins above the roofline, seen from the courtyard (A1, N3).
  7. The rain garden along Ferst Drive: fieldstone walls with weep holes, river rock, birches (C1, A2).
  8. The plaza: concrete with red-brick bands; black lantern lamp posts (2014, C2) or silver conical-cap posts
     (2007, C4); redbuds and purple phlox in spring (C2).
- Viewpoints (eye height 1.6 m; ground from the DEM; positions about +-10 m, headings about +-10°):
  - K-V1, east plaza, front-on: x 180, z -252 (lat 33.776939, lon -84.395385), ground ~277 m, heading 270°.
    Matches C2.
  - K-V2, SE plaza looking NW along the arc: x 165, z -235 (lat 33.776785, lon -84.395547), ground ~278 m,
    heading ~320°. Matches C3 and C4; C1 is a similar view.
  - K-V3, courtyard looking east: x 45, z -246 (lat 33.776885, lon -84.396844), ground ~284 m, heading ~85°.
    Matches A1. Check: AT&T Midtown Center (bearing ~107°) and Bank of America Plaza (~123°) sit on the skyline.
  - K-V4, under the Binary Bridge looking NW: x 70, z -245 (lat 33.776876, lon -84.396573), ground ~284 m,
    heading ~308°. Matches C5.
- Night:
  - No night photo of Klaus was seen. A2's exterior photo is late-afternoon sun, not dusk.
  - Inferred: the curtain wall glows warm white floor by floor, with the louvers as dark lines across it. The
    visor and the portal are probably lit from below. The plaza lamp posts give pools of warm light.
  - Binary Bridge: spotlights on brackets under the canopy are visible, unlit, in N1 and H1. OSM tags the
    bridge lit=yes. The lights probably wash the binary glass at night (inferred).

### Binary Bridge

- Identity: OSM way/42105298 (bridge=yes, highway=footway, layer 1, lit=yes). Name "Binary Bridge";
  official_name "Cooley Bridge" (OSM tag only, not confirmed by any other source seen). GT Hypergrid says it is
  commonly called "The Binary Bridge" and that the binary spells K-L-A-U-S. GT News also ties it to the
  binary-code theme of the building.
- Position (measured):
  - East end at the Klaus atrium: (62.8, -267.9) = lat 33.777083, lon -84.396651.
  - West end at the College of Computing Building (CCB, way/42706125, 1989): (-2.8, -268.7) = lat 33.777090,
    lon -84.397360.
  - Length 65.6 m, running due west over Plum Street.
- Level: it links Klaus's third floor to the CCB (Wikipedia caption; a 2000 article calls it a third-storey
  breezeway). Near Klaus the deck is about 6-7 m above the plaza (estimated, C5; +-2 m).
  - Whether Klaus counts the courtyard level as L1 was not confirmed.
  - The DEM rises ~6 m from the Klaus end (~284 m) to the CCB end (~290.5 m). C5 still shows the bridge well
    above grade toward the CCB, so the deck may slope or the DEM is off there (inferred).
- Structure (N1, N2, N4, C5, H1):
  - White steel portal frames at a regular spacing: paired columns with X tension-rod bracing on round clevis
    plates (N4).
  - The deck has a translucent white canopy above it on white steel beams, with spotlights on brackets (N1, H1).
  - North side: a full-height pale-aqua glass wall with white binary-digit frit. Rows of 0s and 1s, with a few
    digits boxed (N2, H1).
  - South side: open above a translucent or grey perforated guard ~1.1-1.5 m high (N1).
- Colours:
  - Binary glass: main #9DBDB8, shade #4A5E66, digits #F2F4F2 [lit sample #90ACA7].
  - Canopy: #D8D7D2, translucent.
  - Steel: as Klaus white steel above.
- Game note: the digits are legible from the deck and from below. Decoding them (KLAUS) suits a Tech Scan or
  puzzle target.

### Courtyard (the Computer Science and Engineering Quadrangle)

- Perkins+Will (A1) presents Klaus as the gateway into the shared Computer Science and Engineering Quadrangle.
  That is the courtyard west of the south wing.
- Extent (measured): roughly x 60-100, z -200 to -255. OSM has grass areas there (ways 1451383516-1451383521
  and 1453423688-1453423689) and bike racks (way 1451383522 at (93, -246)).
- Edges:
  - North: the central block and atrium, with the Binary Bridge overhead at z ~ -268.
  - East: the south wing.
  - West: the Caddell Building (way/42706130, x 37-52, z -246 to -206; sawtooth roof in AER) and Plum Street, a
    pedestrian street at x ~53-61.
  - South: open toward Architecture West (x 90-147, z -177 to -140).
- Ground: ~283.5-284 m, level, and 4-6 m above the east plaza.
- Look (A1): lawn with benches, concrete walks with red-brick bands, young street trees, and silver conical-cap
  lamp posts.
- Site (A2 and GT sources): over half of the 6-acre site is kept as green space. A site stormwater system
  collects and filters water for irrigation. GT's sustainability office says Klaus brought the first
  significant rain garden to campus.

### Klaus: inferred

- What the red-brick base storey on the east holds.
- The exact glass line inside the visor (3.5-4.5 m).
- The atrium's exact position (from AER and the bridge end) and its fin height.
- What the dark rectangle on the north roof is.
- The parking-deck ramp locations.
- The whole night look.
- The bridge deck level at the CCB end.

## Van Leer Building

- Identity:
  - Official name: Blake R. Van Leer Electrical and Computer Engineering Building. Everyone says "Van Leer".
    OSM name "Van Leer Building"; loc_name "Van Leer Building (Electrical and Computer Engineering)".
  - Named for Blake Ragsdale Van Leer, Georgia Tech's 5th president (1944-56).
  - Built (PP188): architect Robert & Company, builder ABCO Builders, completed 1961, 162,230 gross sq ft.
    Electrical Engineering moved in during Jan 1962; the building was dedicated in 1962.
  - Style (PP188): Modernism, Formalist. The preservation plan's character list includes punched windows, a
    concrete screen and a circular auditorium.
  - Drum renovation (2016-18):
    - BLDGS describes the drum as a 1961 auditorium with no windows under a concrete dome.
    - It became the Interdisciplinary Design Commons, home of the Hive makerspace.
    - Design by BLDGS; landscape by Perkins and Will; contractor Gilbane; about $11M.
    - Groundbreaking Nov 2016; opened Sept 2018; 2020 AIA South Atlantic Honor Award.
  - Radio: W4AQL, the Georgia Tech Amateur Radio Club, has its room in Van Leer (E496-A). Its antennas are on
    the roof.
  - OSM way/42706132: gatech BLDG_NUM 85, building:levels 4, layer 1, 777 Atlantic Dr NW. The outline includes
    the drum and the connector.
  - Position: outline centroid lat 33.775912, lon -84.397182 = x 13.7, z -138.4. Main-block centre (17.45,
    -146.25) = lat 33.775983, lon -84.397141.
- Size:
  - Footprint (measured, OSM): 3,851 m2 in total.
    - Main block: x -11.6 to 46.5 (58.1 m) by z -174.3 to -118.2 (56.1 m). Axis-aligned and solid (no
      courtyard).
    - Connector and main entrance: x -9.3 to 0.3, z -118.4 to -105.
    - Drum: centre (-4.8, -92.6) = lat 33.775497, lon -84.397382. Diameter ~25 m (x -17.3 to 7.7).
  - Floors: 4 (OSM). The south face shows the ground-floor colonnade plus three screened floors. The radio
    club's history calls it five-storey. That may count a basement or the penthouse (unknown).
  - Heights (estimated from the BLDGS section B4, scaled by its human figures at ~17 px/m; above the south
    grade, ~283-285 m):

    | Part | Height | Absolute (approx.) |
    |---|---|---|
    | Main block roof = main roof | ~17.5 m (4 floors of 4.0-4.4 m) | ~301 m |
    | Main block parapet | ~18 m | |
    | Penthouse in the north half (AER) | +3-4 m above the roof (inferred) | ~305 m |
    | Connector roof | ~8.5 m | |
    | Drum coping | ~11-11.5 m | |
    | Dome apex (behind the parapet) | ~12.5 m | |
    | Guyed antenna mast top = highest point | ~10-20 m above the roof, so ~28-38 m above grade | ~315 m |

  - The mast height is estimated from C8 by perspective, assuming the mast stands 30-50 m behind the south
    face. W4AQL's antenna page (marked as archival) lists a 90 ft VHF/UHF tower. Its history mentions a 50 ft
    tower on the roof. Which mast is which was not confirmed.
- Massing and roof:
  - Overall: a plain four-storey box (58 x 56 m) with a recessed ground floor; a low two-storey glass connector
    at its SW corner; and the brick drum south of the connector.
  - The drum is at the south end. GT News (2017) places the rotunda on the south side of the building. B5, the
    BLDGS site plan, is drawn with north to the left.
  - Roof (AER, C7, C8): flat, with a parapet.
    - A raised penthouse in the north half (AER; ~3-4 m, inferred).
    - A white satellite dish ~5-6 m across, near the middle-west of the roof. AER places it at about x 11-17,
      z -140 to -132. Roof objects lean in the imagery, so allow +-6 m.
    - A tall, thin, guyed mast with crossed VHF/UHF antennas near the middle of the roof (C7, C8).
    - At the SE corner: a steel frame of vertical pipe masts, topped by a large HF beam (Yagi) (C8).
    - A small structure and a whip antenna near the NE end (C8).
  - Skywalk (N8): way/42706131, x -5.3 to 21.7, z -180.7 to -174.1. A dark bronze metal box with a 3 x 3 glazed
    face. It spans ~8 m from Van Leer's north face to Pettit at about L3.
  - Ground-floor colonnade along the south side: footway way/43613864 (tunnel=building_passage) at z ~ -119.5.
  - Drum (B1, B2, C7):
    - A brick cylinder divided by dark steel joint strips.
    - Light-grey concrete coping at the top. A thick light-grey concrete ring beam (~1.2 m) at the base of the
      brick, over a recessed charcoal-and-glass ground floor.
    - A shallow concrete dome hidden behind the parapet (B4).
- Materials and colours (hex; cleaned from sunlit samples where possible; raw samples in brackets):

  | Material | base | main | top | Notes |
  |---|---|---|---|---|
  | Cream precast concrete: screen, piers, floor bands, window boxes | shade #A8A398 | #DDD6C8 | #EEE9DE | Screen openings read #33322E. From 50 m the screen averages ~#8A857A (C7, C8, N7) |
  | Main-block brick (east and north faces) | #6E4A42 | #8C5A4C | #A36D5C | [overcast #735A55] (C8, N8) |
  | Drum brick | #74483B | #95604B | #B07A60 | Estimated from B2 and C7 |
  | Ring beam and coping | shade #A59F92 | #C9C3B6 | | [overcast #A49C8B] (C7) |
  | Drum fins (2018) | shade #8A3524 | #B0452F | lit #C9643F | Estimated from B2 (dusk) and C7 (overcast) |
  | Glass block, clear | | #B9C7C3 | | Estimated (N6) |
  | Glass block, orange accent | | #F2601A | | [#FE6307] (N6). There are also yellow, teal and red accents. |
  | Skywalk metal | | #2E2A2A | | [#1B1419] (N8) |
  | Satellite dish | | #E8EAEA | | (C7, C8) |
  | Atlantic Drive pavers | | #B8735C | | (C10) |

- Openings:
  - South face (C7, C8, C9, N7): no ordinary windows.
    - Precast breeze-block screen panels with rounded-square openings fill the bays between thin cream piers.
      Cream floor bands cross them.
    - Three narrow bays carry stacks of projecting cream window boxes, one per floor on floors 2-4. Each box is
      a hood, a sill and side fins around a window.
  - Ground floor (C7, C8, N6): recessed behind a colonnade of ~0.6 m square cream columns under a thick fascia.
    The walls behind are glass block: clear wavy blocks with scattered orange, yellow, teal and red blocks.
  - East face (C8, C11):
    - Red-brown brick with narrow vertical slit windows, about 10-12 per floor on three floors, and cream floor
      bands.
    - The screen wraps the SE corner for one bay (estimated from C8).
    - The colonnade continues along this side.
  - North face: brick (N8; only partly seen).
  - West face: screen at least in the SW corner bay. The rest is hidden by trees in every photo (inferred).
  - Connector and main entrance (C12): a glass lobby with a flat white canopy facing west to Atlantic Drive, a
    two-storey glazed link and a clerestory band.
  - Drum (B2, B3, C7): two curved window bands added in 2018 behind vertical rust or orange-red fins; a
    recessed glazed ground floor; a "COMMONS" sign; and a concrete wing wall with a stair on the west side.
- Signature features, ranked by what reads from 20-60 m:
  1. The south face: a wall of cream concrete screen block with rounded-square openings (C7, C8, N7).
  2. The roof hardware: the big white dish and the antenna masts (C7, C8).
  3. The brick drum with its rust-red fin bands and pale concrete ring (C7, B2).
  4. The three stacks of projecting window boxes on the screen (C7, C8, C9).
  5. The recessed colonnade with coloured glass-block walls (C8, N6).
  6. The plain brick east face with slit windows (C8).
  7. The dark skywalk to Pettit on the north (N8).
  8. The south lawn with the gravel cafe strip (x 13-57, z -111 to -101), bistro chairs and black lantern lamp
     posts (C7, C8).
- Viewpoints (eye height 1.6 m; positions about +-10 m, headings about +-10°):
  - VL-V1, south lawn looking NW: x 35, z -70 (lat 33.775293, lon -84.396952), ground ~282.5 m, heading ~320°.
    Matches C7.
  - VL-V2, SE walk looking NNW: x 60, z -80 (lat 33.775383, lon -84.396682), ground ~283 m, heading ~327°.
    Matches C8. The camera was fitted from four landmarks (SW, SE and NE corners, and the dish).
  - VL-V3, Atlantic Drive looking NE toward the west entrance: x -45, z -75 (lat 33.775338, lon -84.397816),
    ground ~285 m, heading ~44°. Matches C12.
  - N8 was taken under the skywalk from about x -12, z -177 (lat 33.776261, lon -84.397460), heading ~90°.
- Night:
  - Seen: B2 (dusk) shows the drum's fin bands glowing warm orange and its glazed ground floor lit.
  - Inferred: the colonnade's glass blocks glow, with coloured accents. The screen openings show a dim interior
    grid. The dish stays dark. Any aircraft-warning lights on the masts are unknown.

### Other ECE buildings (short notes)

- Klaus: see above. It holds much of ECE's computer-engineering faculty and is the school's shipping address.
- Pettit MiRC (Joseph M. Pettit Microelectronics Research Center):
  - OSM way/42706129, 791 Atlantic Dr; built 1988; red brick.
  - x -32.5 to 27.5, z -256 to -179.8: directly north of Van Leer and joined to it by the skywalk (N8).
- TSRB (way/42706824; 5 levels, OSM height 23.3 m) and Centergy One (way/42706826; 14 levels, OSM height
  65.3 m): in Tech Square, about 600 m east. Both hold ECE research groups.

### Van Leer: inferred

- The penthouse's height and plan.
- The dish and mast positions (+-6 m) and the mast height.
- The west face beyond the SW bay.
- The night look, except the drum.
- What "five-storey" counts.

## Game hooks (optional)

- Binary Bridge: a decode-the-binary puzzle (the answer is KLAUS) or a Tech Scan target.
- Van Leer roof: the radio club's antenna farm suits a "find the signal" or radio mini-game.
- The Hive in the drum: an enterable makerspace for crafting or upgrades.
- For the frat-row work: Pi Kappa Alpha's house (way/42830320) stands just east of Klaus across Ferst Drive.

## Open questions (for the user)

1. "The ECE building": Van Leer is assumed. Do you mean Klaus instead, for example as a computer-engineering
   student?
2. Van Leer roof: should the antenna masts (~10-20 m tall) and the dish be modelled? Should they be interactive?
3. Binary Bridge: should it be walkable at its upper level (which needs a way up at each end) and interactive?
4. The Hive (the drum): an enterable game location, or exterior only?
5. Klaus visor and louvers: real geometry or a texture? It is ~180 m of repetitive detail.

## Text sources

- Wikipedia, "Klaus Advanced Computing Building": gift, contractor, dates, 414,000 sq ft, 534 deck spaces, the
  bridge to the CCB's third floor.
- Perkins+Will project sheet via Archinect
  (https://archinect.com/people/project/18930975/georgia-institute-of-technology-klaus-advanced-computing-building/84834626):
  completion, cost, size, LEED, program, atrium, bridge, deck, site (A1, A2).
- GT News, "Hidden Georgia Tech: architectural details" part two
  (https://news.gatech.edu/archive/features/hidden-georgia-tech-architectural-details-two.shtml) and part III
  (https://news.gatech.edu/archive/features/hidden-georgia-tech-architectural-details-iii.shtml): captions for
  N1-N8.
- GT Hypergrid, "Grammable Places at Georgia Tech" (https://hg.gatech.edu/node/621134): the binary spells
  K-L-A-U-S.
- School of ECE, "ECE buildings" (https://ece.gatech.edu/about/ece-buildings): Van Leer's role, building list,
  addresses.
- Wikipedia, "Georgia Institute of Technology - School of Electrical and Computer Engineering".
- BLDGS, "Interdisciplinary Design Commons" (https://bldgs.org/work/interdisciplinary-design-commons): drum
  history and renovation (B1-B5).
- Georgia Tech Historic Preservation Plan, 2009
  (https://facilities.gatech.edu/sites/default/files/2023-05/histpresplan.pdf), PDF pages 52 and 188.
- https://www.roadarch.com/modarch/gaedu.html (Van Leer listing).
- W4AQL (https://w4aql.gtorg.gatech.edu/antennas and https://w4aql.gtorg.gatech.edu/about): radio club room,
  antenna list, roof tower.
- GT News, 24 Feb 2026, "Campus construction projects driving Georgia Tech's future"
  (https://news.gatech.edu/news/2026/02/24/campus-construction-projects-driving-georgia-techs-future).
- Georgia Tech Archives subject file "Electrical Engineering Building (Van Leer Building), ca. 1961-2008"
  (https://finding-aids.library.gatech.edu/repositories/2/archival_objects/49482).
- MIT Dome record (https://dome.mit.edu/handle/1721.3/81369).
- Web search snippets: Manuel Cadrecha as lead architect; the 2017 GT News note on the rotunda renovation; GT's
  sustainability office on the rain garden; the GT bulletin on the Jan 1962 move-in.
- OSM: data/raw/osm_core.json (the project's Overpass cache). Terrain: data/terrain.bin.gz.

## Photo index

Local folder:
/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/klaus_ece/

In the entries below, `refs/<file>` means that folder. Commons pages are
https://commons.wikimedia.org/wiki/File:<title>. All 35 images below were opened with Read; the aerial mosaic
counts as one image and each PDF page as one.

Wikimedia Commons:

- C1 — "Klaus Building Front.jpg" (2007-05-27, Disavian, CC BY 2.5), `refs/c_klaus_front.jpg`
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/Klaus_Building_Front.jpg/1280px-Klaus_Building_Front.jpg
  - Shows: the east arc from the south, looking north. Brick base, L1 behind cream columns, louvered curtain
    wall, visor; the rain garden with fieldstone walls in front; towers to the east on the right.
  - Changed: placed the rain garden along the east side; confirmed the visor runs the whole arc.
- C2 — "Klaus Advanced Computing Building - Georgia Institute of Technology - DSC00333.JPG" (2014-03-20,
  Daderot, CC0), `refs/c_klaus_daderot.jpg`
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/0/02/Klaus_Advanced_Computing_Building_-_Georgia_Institute_of_Technology_-_DSC00333.JPG/1280px-Klaus_Advanced_Computing_Building_-_Georgia_Institute_of_Technology_-_DSC00333.JPG
  - Shows: the east entrance front-on. Grand stair, portal with three white columns, the sign band, the arc to
    both sides, redbuds and phlox, plaza with brick bands, black lantern posts.
  - Changed: all Klaus heights (door scale); portal size; brick, glass and paving colours; K-V1.
- C3 — "Klaus Advanced Computing Building.JPG" (2010-12-27, Jsimms3), `refs/c_klaus_jsimms.jpg`
  - URL: https://upload.wikimedia.org/wikipedia/commons/8/81/Klaus_Advanced_Computing_Building.JPG
  - Shows: the arc from the SE in winter, with the entrance stair, snow patches and lamp posts. Its description
    gives the "Colisseum of Computing" nickname.
  - Changed: curvature and storey reading from an oblique; the nickname (unverified); K-V2.
- C4 — "Klausoutside.jpg" (2007-09-21), `refs/c_klausoutside.jpg`
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Klausoutside.jpg/1280px-Klausoutside.jpg
  - Shows: from the SE plaza, the stair at left and the arc sweeping north; silver conical-cap lamp posts; the
    plaza's red-brick bands; young planting.
  - Changed: plaza paving pattern; 2007-era lamp posts; overcast brick sample.
- C5 — "Binary Bridge.jpg" (2007), `refs/c_binary_bridge.jpg`
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/Binary_Bridge.jpg/1280px-Binary_Bridge.jpg
  - Shows: the bridge from the plaza below, running west from the Klaus atrium (glass at the right edge) toward
    the CCB. White X-braced frames, canopy, aqua glass; brick buildings behind.
  - Changed: frame rhythm; deck height near Klaus (~6-7 m); K-V4.
- C6 — "Georgia Tech Campus.JPG" (Jsimms3), `refs/c_gt_campus_jsimms.jpg`
  - URL: https://upload.wikimedia.org/wikipedia/commons/e/ec/Georgia_Tech_Campus.JPG
  - Shows: a distant, elevated winter view over campus roofs with antenna towers far off. Neither building can
    be identified with certainty.
  - Changed: nothing.
- C7 — "Van Leer Building, Georgia Tech.jpg" (2019-12-07), `refs/c_vanleer_gt.jpg`
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Van_Leer_Building%2C_Georgia_Tech.jpg/1280px-Van_Leer_Building%2C_Georgia_Tech.jpg
  - Shows: from the south lawn: the drum at left (brick, rust-red fin band, concrete ring, dark recessed base),
    the glass connector, the main block's screen with window-box stacks, the dish and a mast on the roof, the
    cafe strip, black lanterns.
  - Changed: how the drum, connector and main block fit together; drum materials and colours; south-face
    layout; VL-V1.
- C8 — "Van Leer Building, Georgia Institute of Technology.jpg" (2019-12-07), `refs/c_vanleer_gatech.jpg`
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Van_Leer_Building%2C_Georgia_Institute_of_Technology.jpg/1280px-Van_Leer_Building%2C_Georgia_Institute_of_Technology.jpg
  - Shows: the SE corner. The south screen with three window-box stacks; the east brick face with slit windows;
    the colonnade with coloured glass-block walls; the dish; a guyed mast with crossed antennas; a pipe-mast
    frame and HF beam at the SE corner; the gravel cafe strip with chairs.
  - Changed: the rooftop antenna layout and mast-height estimate; east-face treatment; screen and brick
    colours; VL-V2 (camera fitted).
- C9 — "Blake R. Van Leer Building, circa 1967.png" (public domain), `refs/c_vanleer_1967.png`
  - URL: https://upload.wikimedia.org/wikipedia/commons/a/ab/Blake_R._Van_Leer_Building%2C_circa_1967.png
  - Shows: the screen face and window boxes about 1967, with a brick end wall, over a parking lot with cars and
    people.
  - Changed: confirmed the screen and window boxes are original; the south side was then a parking lot.
- C10 — "Atlantic Drive, Georgia Tech.jpg" (2018), `refs/c_atlantic_dr.jpg`
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Atlantic_Drive%2C_Georgia_Tech.jpg/1280px-Atlantic_Drive%2C_Georgia_Tech.jpg
  - Shows: Atlantic Drive as a brick herringbone walk with pale edges, a brick retaining wall at left and young
    trees. Van Leer is hidden.
  - Changed: Atlantic Drive surface and paver colour.
- C11 — "Van Lear Construction.jpg" (2007-05-27), `refs/c_vanlear_construction.jpg`
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/Van_Lear_Construction.jpg/1280px-Van_Lear_Construction.jpg
  - Shows: Van Leer behind a 2007 construction site on its south side: the screen, the brick east face and the
    colonnade.
  - Changed: confirmed the brick east face and the colonnade; the south lawn dates from after 2007.
- C12 — "Van Leer Building entrance.jpg" (2019-01-29), `refs/c_vanleer_entrance.jpg`
  - URL: https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Van_Leer_Building_entrance.jpg/1280px-Van_Leer_Building_entrance.jpg
  - Shows: from Atlantic Drive, a path curving down between pines and grasses toward the west entrance; brick
    wall, the lobby, the screen behind, the dish above.
  - Changed: the west approach and its planting; VL-V3.

GT News (image URLs are https://news.gatech.edu/archive/sites/default/files/uploads/images/<path>):

- N1 — `hidden_gt_arch_pt3/N18C10302-P27-012.jpg`, `refs/gtnews_N18C10302-P27-012.jpg`
  - Shows: the Binary Bridge from below: canopy beams, translucent canopy, perforated guard, a person, binary
    glass beyond, spotlights.
  - Changed: canopy, guard and lighting details; canopy colour.
- N2 — `hidden_gt_arch_pt3/N18C10302-P27-014.jpg`, `refs/gtnews_N18C10302-P27-014.jpg`
  - Shows: the binary glass against the sky, with some digits boxed.
  - Changed: binary frit pattern and glass colours.
- N3 — `hidden_gt_arch_pt3/N18C10302-P27-016.jpg`, `refs/gtnews_N18C10302-P27-016.jpg`
  - Shows: the top of the Klaus atrium: a pale glass grid with white fins rising above the roofline.
  - Changed: the atrium fins (highest point); glass and white colours.
- N4 — `hidden_gt_arch_pt3/N18C10302-P27-017.jpg`, `refs/gtnews_N18C10302-P27-017.jpg`
  - Shows: a bridge support: X tension rods on a clevis plate between white steel members, with a curtain-wall
    entrance and a walking person behind.
  - Changed: the bridge's X-bracing detail.
- N5 — `hidden_gt_arch_pt3/N18C10302-P27-018.jpg`, `refs/gtnews_N18C10302-P27-018.jpg`
  - Shows: a brick pier beside a curtain-wall bay with horizontal sunshade blades.
  - Changed: louver form; brick and glass samples.
- N6 — `gallery_images/18c10302-p8-004.jpg`, `refs/gtnews_18c10302-p8-004.jpg`
  - Shows: clear wavy glass blocks with a 2 x 2 group of orange blocks (Van Leer's ground floor).
  - Changed: glass-block walls and the orange accent colour.
- N7 — `gallery_images/18c10302-p8-005.jpg`, `refs/gtnews_18c10302-p8-005.jpg`
  - Shows: Van Leer's screen-block panels in warm sun, looking up.
  - Changed: the opening shape (rounded squares) and the concrete colour.
- N8 — `gallery_images/18c10302-p8-007.jpg`, `refs/gtnews_18c10302-p8-007.jpg`
  - Shows: the Van Leer-Pettit skywalk: a dark metal box with glazing between two brick walls, a lattice tower
    in the distance below it.
  - Changed: the skywalk's form and colour; north-face brick.

Archinect (image URLs are https://archinect.gumlet.io/uploads/<id>.jpg?w=1200):

- A1 — `4v/4vfp8wkt4w32k5we`, `refs/arch_4vfp8wkt4w32k5we.jpg`
  - Shows: Perkins+Will sheet page 1. A courtyard photo looking east: the atrium with white fins at left;
    brick-and-glass blocks with the louvered curtain wall and visor beyond; lawn and benches; AT&T Midtown
    Center and Bank of America Plaza on the skyline. Plus project facts.
  - Changed: courtyard look; atrium position; K-V3; dates, cost, size.
- A2 — `4c/4cbp2kj49n1ejkwd`, `refs/arch_4cbp2kj49n1ejkwd.jpg`
  - Shows: Perkins+Will sheet page 2. The atrium interior with its grand stair; the curved east facade in
    late-afternoon sun (visor ribs, louvers, a brick end pier, the rain garden, Bank of America Plaza); a
    classroom. Plus program facts.
  - Changed: visor and louver detail; program; deck size; rain garden.
- A3 — `ku/kutfi48y2h6g8md8`, `refs/arch_kutfi48y2h6g8md8.jpg`
  - Shows: a hospital construction photo from another project. Discarded; changed nothing.
- A4 — `sy/sy5z63d8btytgwh4`, `refs/arch_sy5z63d8btytgwh4.jpg`
  - Shows: a rendering of an unidentified other project. Discarded; changed nothing.
- A5 — `hf/hfwwjy8wh2upt5a7`, `refs/arch_hfwwjy8wh2upt5a7.jpg`
  - Shows: a Perkins+Will sheet for another project (a high school). Discarded; changed nothing.
- Downloaded but never opened, so not seen: dnb27u8kv5md1d82, kuoacaebeyje73h4, ofb71tdwmmhmvw24,
  tj39kr1x78vqpu7w, yio7oxg7w6ecrkdf, zjp3sxrdwi4aypmz (files `refs/arch_<id>.jpg`).

BLDGS (image URLs are https://images.squarespace-cdn.com/content/v1/64c2e1672933e8612fa246dc/<path>?format=1500w):

- B1 — `e7295279-9c09-4b33-8462-b2ecf84306aa/BLDGS_Interdisciplinary+Design+Commons_01.jpg`, `refs/bldgs_idc_01.jpg`
  - Shows: a historic black-and-white photo of the windowless drum with its ring beam and recessed base; the
    main block's screen beyond.
  - Changed: the drum's original form; the ring beam and the recessed base.
- B2 — `c5377b38-326e-443d-8ba2-441063e790ab/BLDGS_Interdisciplinary+Design+Commons_02.jpg`, `refs/bldgs_idc_02.jpg`
  - Shows: the renovated drum at dusk: glowing fin bands, pale coping, lit glazed ground floor, a concrete
    wing wall at left.
  - Changed: drum openings, fin colour and the night look.
- B3 — `21c57a4e-7e48-4508-9ce0-eddd04e01ef8/BLDGS_Interdisciplinary+Design+Commons_03.jpg`, `refs/bldgs_idc_03.jpg`
  - Shows: inside a fin band: curved glass, rust-red vertical fins, people seated.
  - Changed: fin spacing and colour.
- B4 — `ec1d2d6a-d739-4f48-b574-b9bf28c2ab06/BLDGS_Interdisciplinary+Design+Commons_14_Section.jpg`,
  `refs/bldgs_idc_14_section.jpg`
  - Shows: a section through the connector and the drum, with the main block's four-storey elevation at left
    and human figures for scale.
  - Changed: all Van Leer heights (main block, connector, drum, dome).
- B5 — `a1f34eb7-7a50-43d2-bace-268e5afc1eea/BLDGS_Interdisciplinary+Design+Commons_10_Site+Plan.jpg`,
  `refs/bldgs_idc_10_site.jpg`
  - Shows: the site plan, drawn with north to the left: the drum circle, main block and paths.
  - Changed: confirmed the drum is at the south end (after correcting for the plan's rotation).

Other images:

- H1 — GT Hypergrid,
  https://hg.gatech.edu/sites/default/files/styles/large/public/images/Georgia%20Tech%2C%20Binary%20Bridge%20%281%29.jpg,
  `refs/hg_binary_bridge.jpg`
  - Shows: a close-up of the binary glass under the canopy, with spotlights on brackets.
  - Changed: binary glass colour (lit sample); the lighting fixtures.
- M1 — MIT Dome (2003), https://dome.mit.edu/bitstreams/082bc285-c797-473e-9e80-b225f66d23c4/download,
  `refs/mitdome_vanleer_2003.jpg` (220 x 165 thumbnail only)
  - Shows: the screen face with window boxes over a parking lot.
  - Changed: nothing new.
- PP188 and PP52 — 2009 Historic Preservation Plan,
  https://facilities.gatech.edu/sites/default/files/2023-05/histpresplan.pdf. The PDF was saved in the
  scratchpad at klaus_ece_pdf/histpresplan2009.pdf and deleted after use to save disk.
  - PP188 shows the Van Leer inventory sheet, with a photo looking NW. Changed: architect, builder, date, size,
    style and character list.
  - PP52 (Figure 86) shows a 1960s view of the Van Leer entrance. Changed: nothing new beyond the original
    appearance.
- AER — Esri World Imagery z19 tiles,
  https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/{y}/{x} with x
  139231-139234 and y 209825-209830 (24 tiles in `refs/aerial/`), stitched with OSM outlines and a 50 m grid
  into `refs/aerial_mosaic.jpg`.
  - Shows: roofs and plan for both buildings.
  - Changed: the visor edge, roof features (sawtooth strip, fin structure, penthouse, dish) and the courtyard
    extent. Plan and height only; no finishes were taken from it.

Derived views (crops, colour-patch sheets and contact sheets of the images above; not separate photos):
`refs/aerial_klaus_crop.jpg`, `refs/aerial_vanleer_crop.jpg`, `refs/crop_vanleer_gatech_facade.jpg`,
`refs/crop_klaus_daderot_center.jpg`, `refs/crop_vanleer_entrance_center.jpg`,
`refs/crop_vanlear_construction.jpg`, `refs/crop_pw_dusk.jpg` (from A2), `refs/sheet_klaus.jpg`,
`refs/sheet_vl.jpg`, `refs/cs_klaus.jpg`, `refs/cs_vl.jpg`. `refs/sheet_vl2.jpg` was generated but never
opened.

## Corrections from the builders (photo-checked)
- Van Leer viewpoint VL-V1 is about 30 m off. C7 and C8 were taken from the same spot: camera (63.5, -84), eye 2.7 m, heading 298 (C7) or 323.6 (C8).
- Van Leer viewpoint VL-V3: camera (-50, -68), heading 42-44.
