# Square on Fifth (SQ5)

Research for the request "add sq5 as well and most of the common apartments". This file covers only SQ5, the 25-storey student tower at 848 Spring St NW, on the north edge of Tech Square. It holds facts and photo observations only. It contains no code. Stub: `src/landmarks/sq5.js` (`osmIds: []`, anchor `[753, -366]`).

## How to read this file

- **Local metres:** `x = (lon + 84.39733) * 92530.6` and `z = -(lat - 33.77466) * 110574`. +x is east, +z is south, and north is negative z. y is height above the Tech Green origin.
- **Data:**
  - OSM geometry and tags come from `data/world.json`, read with `python3 -I`.
  - Ground heights come from `data/terrain.bin.gz` (bilinear).
  - Sightlines were ray-cast against every OSM building in world.json. Trees are ignored. Scripts are in the scratchpad, not the project.
- **Photo IDs** (p01, c02, o_hires001 ...) map to a URL and a local file under "Photos viewed". Every photo listed there was opened and looked at.
  - Local files live in `REFS` = `/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/sq5/`.
  - No photos are in the project.
- **Satellite imagery** (Esri World Imagery, z19) gave plan and height only. Every finish and colour comes from ground-level or near-level photos.
- **Colours** are hex values chosen by eye from sunlit areas, made slightly cleaner and more saturated. Each was cross-checked against Pillow medians of the same areas; the raw medians are quoted as "sampled".
- **Inferred** marks anything that does not come straight from a source or a photo.

## Quick answers

- **Model one building:** OSM `way/536884432` ("Square on 5th", `building=apartments`, `building:levels=25`, `height=98`). No building parts are mapped, and nothing else in OSM belongs to SQ5.
- **The OSM height of 98 m is too tall.**
  - The main roof (the tops of the brick bays) is about **82 m** above the low north/west grade.
  - The canopy top is about **91.5 m**. The pier caps, the highest architectural point, are about **92 m**.
  - Wikipedia gives 91.7 m (lowest ground to highest architectural point), and my photogrammetry on p03 agrees.
  - A small antenna mast with a dish adds a few metres more (c02; inferred 3-6 m).
- **Look:**
  - A 60 x 21-25 m slab with a convex, slightly curved south face.
  - Orange-red brick end bays and podium, with white spandrel panels.
  - A light warm-grey concrete frame with stacked aluminium-railed balconies, and teal-green glass.
  - On top, a thin flat "hat" canopy carried on four tall square piers over a two-storey glass sky lounge.
- **Signage:** there is no "SQ5" or "Square on Fifth" sign on the exterior in any photo from 2015 to 2025. Ground-floor tenants (Möge Tee, Tiff's Treats) are on Spring St.
- **Best views:**
  - Up Spring St from 5th St: the east face.
  - From the 5th Street Bridge: the top 40 m over TSRB and Centergy One.
  - Along Abercrombie Pl from W Peachtree: the east face closes the street.
  - From the upper west deck of Bobby Dodd Stadium: the crown and upper half, about 690 m away.
  - The 2015 views from the Biltmore (p06, p07) are now blocked by George Tower, which opened in 2026.

## Square on Fifth (SQ5)

- **Identity**
  - Official name: **Square on Fifth**. OSM, Midtown Alliance and some press write "Square on 5th". Listings also use "Square on Fifth at Tech Square".
  - "SQ5" is the user's name for it and common shorthand. No source shows it as branding.
  - The architect's project name during design was **"Centergy North"**: the Preston Partnership page `/project/centergy-north/`, archived 2014-10-03.
  - Address: 848 Spring St NW, Atlanta, GA 30308. The Garage / TSQATL clubhouse also appears as 858 Spring St.
  - Programme: purpose-built student housing for Georgia Tech, not owned by GT.
    - About 325,000 sf, 230 units and 628 beds, in 8 floor plans (A1, A2, B1, C1-C3, D1, D2). Official site.
    - Managed today by BHOM Student Living (official site).
  - Developers: South City Partners with Gateway Ventures / Gateway Development.
  - Architect of record: **The Preston Partnership**. General contractor: **JE Dunn**.
  - Timeline:
    - Construction began March 2014.
    - Topped out late January 2015 (Bisnow, 6 Feb 2015; Student Housing Business, 10 Feb 2015).
    - Completed and opened August 2015.
    - Cost about $49-50M (press, 2015).
  - Architect's description (Preston, paraphrased):
    - A 25-storey tower with student housing on the upper 22 floors.
    - Two levels of office and retail along Spring St, plus an extension of Centergy Plaza.
    - Above the base: glass window wall, brick veneer and architectural concrete. The lower levels are brick veneer.
    - A rooftop amenity level with a sky lounge and pool deck.
  - Bisnow (2015) adds:
    - A craft coffee bar in the lobby and two floors of offices.
    - Garage parking with gated entry and exit.
    - Views of the Bobby Dodd 50-yard line and of Russ Chandler Stadium.
  - **OSM ids:**
    - Building `w536884432`. Website tag: squareonfifth.com.
    - POI Möge Tea `node/12979289587`. The brand spells it "Möge Tee & Korean Style Chicken"; it is open late, to about 3 am.
    - POI Tiff's Treats `node/12979291332`, opened 27 Aug 2016.
    - Bicycle repair station noted "The Garage", in the west alley at (699.2, -371.1).
    - The streets and paths around it are listed under "Neighbours and ids not claimed".
  - **Position:**
    - Area centroid **lat 33.778015, lon -84.389224 = x 750.0, z -371.0**.
    - The vertex mean is (752.7, -365.5). The stub anchor `[753, -366]` is within 6 m.
    - Wikipedia's coordinate is 33.77800, -84.38922.
  - **Context:**
    - SQ5 is the north end of the Tech Square blocks west of Spring St. To its south, across the short 6th St stub, are TSRB, Centergy One and the Centergy glass slab. To its north is NCR's HQ, with NCR's garage only 10 m away.
    - It is about 120-145 m north of 5th St, about 80-95 m east of Williams St, and about 180 m north-east of the middle of the 5th Street Bridge over the Downtown Connector.
    - Directly across Spring St stand the 25-storey Rive Spring St (2023, ex Whistler; see student_apts.md) and Midcity Lofts.

- **Size**
  - **Footprint** (OSM ring, 8 vertices, 1,385 m²):

    | v | x | z | lat | lon | ground y | edge to next |
    |---|---|---|---|---|---|---|
    | 0 (NW) | 720.1 | -383.0 | 33.778124 | -84.389548 | 5.20 | 59.7 m E (north face) |
    | 1 (NE) | 779.8 | -382.2 | 33.778117 | -84.388903 | 7.24 | 20.6 m S (east face, Spring St) |
    | 2 (SE) | 779.9 | -361.6 | 33.777930 | -84.388901 | 8.19 | 9.0 m |
    | 3 | 771.1 | -359.5 | 33.777911 | -84.388997 | 7.10 | 10.4 m |
    | 4 | 760.8 | -358.1 | 33.777899 | -84.389108 | 6.30 | 10.5 m |
    | 5 | 750.3 | -358.1 | 33.777899 | -84.389221 | 5.95 | 10.6 m |
    | 6 | 739.7 | -359.0 | 33.777907 | -84.389336 | 5.84 | 20.4 m |
    | 7 (SW) | 719.6 | -362.5 | 33.777938 | -84.389553 | 5.95 | 20.5 m N (west face) |

    - The south face (v2 to v7, 60.9 m) bows out about 4 m. The depth is 20.5-20.6 m at the ends and 24.9 m in the middle.
    - Grade falls about 3 m from Spring St (SE, y 8.2) to the north-west corner (y 5.2).
  - **Heights** (above the low north/west grade, about y 5.2-6.2):

    | Element | Height (m) | World y (inferred) | Source |
    |---|---|---|---|
    | Podium cornice (projecting slab at level 3) | about 10.5-12 | about 17.5 | p03 photogrammetry |
    | Main roof / brick-bay parapets | **about 82** (81-83) | about 88 | p03 |
    | Sky lounge (2 storeys, main roof to canopy soffit) | 82 to about 90.5 | 88 to 96.6 | p03 |
    | Canopy top | **about 91.5** | about 97.7 | p03 |
    | Pier caps (highest architectural point) | **about 92.4** | about 98.6 | p03; Wikipedia 91.7 |
    | Antenna mast with dish | +3-6 above the canopy (inferred) | about 101-104 | c02 |

  - **Floors:** **25 storeys**: about 3 podium levels (a lower level on the alley grade, then 2 office/retail levels on Spring St) plus 22 residential floors. The rooftop sky lounge makes the 26 floors that SkyscraperPage and Wikipedia count.
    - Residential floor-to-floor is about 3.2 m: 610 px over 22 floors in p03, at 8.6 px/m.
  - **Height sources compared:**
    - OSM: 98 m and 25 levels. The source is unknown, and 98 m is not the levels x 4.666 pattern seen elsewhere in this OSM area.
    - SkyscraperPage b102933: 334 ft = 101.8 m, marked "Unconfirmed", 26 floors.
    - Wikipedia, List of tallest buildings in Atlanta: **91.7 m (301 ft)**, measured in Google Earth from the lowest ground to the highest architectural point, 26 floors, rank 123.
  - **Photogrammetry (p03, 2015):**
    - p03 is a near-frontal golden-hour view of the 59.7 m north face, about 10° oblique.
    - The width scale is 503 px / 58.8 m projected = **8.6 px/m**. The north base is at image y 890.
    - Measured heights: cornice about 90-100 px; brick-bay parapet 700-705 px = 81.4-82 m; canopy top 785 px = 91.3 m; pier caps 795 px = 92.4 m.
  - **Verdict:**
    - **OSM 98 m is wrong**: about 6 m too tall for the architectural top and about 16 m too tall for the main roof.
    - It may include the antenna (inferred). Model the main roof at 82 m and the canopy and pier caps at 91.5-92.4 m, with an optional thin mast above.

- **Massing and roof**
  - **Overall:** one slab tower on the whole footprint. There is no setback above the podium; the tower faces rise flush from the podium walls. A light-grey cornice slab projects about 1-2 m at level 3 (about y 17.5). On the south it follows the curve as a bright white band (p08, c02). The tower sits on a 2-3 storey brick base.
  - **North face** (59.7 m; p02, p03, p04), in plan from east to west:
    - East brick bay, about 18 m. It wraps the NE corner onto the east face.
    - Central zone, about 24 m. Four full-height light warm-grey concrete **piers** form three bays of about 7 m. A narrow balcony slot sits at each side. All of it is filled with stacked balconies and green glass.
    - West brick bay, about 18 m.
    - Each brick bay has a recessed central strip, 2-3 windows wide, of balconies and green glass (lit strips in p04). This strip is flanked by narrow columns of punched windows.
    - Thin light cast-stone bands cross the brick about every 3 floors (p03 crop).
  - **East face** (Spring St, 20.6 m; c01, p08), from south to north:
    - A flush **teal-green glass prism**, about 7 m, wrapping the SE corner.
    - A balcony stack with one concrete fin, about 6-7 m.
    - The NE brick bay, about 7 m, with 2 narrow punched-window columns.
  - **South face** (curved, 60.9 m; c02, p05, p06, p07, p08), from west to east:
    - A green-glass bay at the west end, about 10 m.
    - A light-grey **concrete frame** of full-height fins with deep stacked balconies, about 30 m, with green glass behind.
    - The big flush green **glass prism** at the SE corner, about 15-20 m, wrapping onto the east face.
    - The face reads as a gently curved green wall striped by grey fins and white balcony slabs.
  - **West face** (20.5 m; c02): all brick, with 2 narrow columns of punched windows and white spandrels.
    - At the top is the west roof terrace, with wood-slat pergola boxes behind a glass rail.
    - At the base, on the lower alley level, is The Garage: the TSQATL clubhouse, 9,000 sf with a 1,200 sf stage.
      - It is a double-height hall with a mezzanine (t01, t02).
      - Its west wall is entirely glass and steel, with **5 glass overhead garage doors** opening onto the pedestrian alley. Source: What Now Atlanta, 13 Aug 2015; not photographed from outside.
  - **Main roof** (about 82 m):
    - The two brick bays and the SE prism stop here, with glass railings and planters of small trees.
    - **West terrace:** black-steel and cedar-slat pergola boxes, concrete planters and benches, and turf (o_hires001, o_hires003).
    - **East end:** the pool deck.
      - A turquoise pool with chamfered corners, about 4 x 7.5 m in plan from satellite.
      - Beige porcelain pavers, turf strips, blue loungers, round topiary planters, glass rails with dark bronze posts.
      - Photos: o_hero_poster, o_hires016, o_hires017; satellite.
    - **Centre:** red-brick grill counters under a curved black-steel pergola with cedar slats, pendant lamps and string lights (o_hires005).
      - A lounge with a fire table, and a fireplace/TV wall clad in large grey stone-look tiles (o_hires008, o_gal25).
      - Raw board-formed concrete core boxes about 2 storeys tall.
    - Condenser arrays and stair/elevator overruns sit on the central roof (c01, satellite).
  - **Crown:**
    - The central piers continue **2 storeys above the main roof**. They frame a recessed **sky lounge** of clear and green glass with grey panel bands, plus one brick-clad box (p03 crop, p05, c02).
      - The lounge spans about x 735-772 (inferred from p03).
    - The piers carry a **wide, thin, flat canopy** with a light warm-grey fascia, about 0.9 m deep (inferred).
      - It is about 46 m long east-west, about x 730-776 (p03 width).
      - Its west end cantilevers about 9 m past the last pier (p03 crop).
      - It overhangs the north and south faces by a few metres (p08, c02; depth inferred about 26 m).
      - Its middle bays are an **open concrete trellis** over the terraces (o_gal25, o_hires001). The part over the lounge is roofed.
    - The **pier tops rise about 1 m above the canopy as square caps**: 4 on the north face (p03); 3-4 seen on the south (p05, p07).
    - The canopy echoes the white roof sunshades of Centergy One next door (c03) (inferred design intent).
  - **Build notes (inferred, for `src/landmarks/sq5.js`):**
    - Base at y 5.2, with walls run down to the terrain.
    - Podium to y 17.5 plus the cornice slab.
    - Shaft to y 88, with face segments as above.
    - Sky-lounge box 37 x 18 m to y 96.6.
    - Canopy slab 46 x 26 m, top y 97.7.
    - 4 pairs of piers about 1.2 m square, to y 98.6.
    - Optional mast to about y 103.
    - The balconies can be one repeated slab-and-rail strip per bay and floor.

- **Materials and colours (hex)**

  | Material | Where | Hex: shade side / main / sunlit | Evidence (sampled raw) |
  |---|---|---|---|
  | Brick, orange-red modular | End bays, podium, west face, sky-lounge box | `#9A4A2E` / `#B05A38` / `#C9764B` | p03 golden hour `#9F5135`, bright `#BE673C`; c01 hard sun `#D39863`; c02 November haze `#A38064`; p08 shade `#92634A` |
  | Spandrel panels and cast-stone bands | Under each punched window; thin bands every 3 floors | `#D9D6CC` / `#E6E3DA` | p03 crop, c01 (by eye; the shaded sample `#7C8799` was not used) |
  | Architectural concrete | Piers, fins, south frame | `#A8A499` / `#BDB8AC` / `#CBC7BC` | p08 bright `#C5C1B8`; c02 bright `#C8CABF`; p03 warm `#C7A276` |
  | Canopy | Fascia; top surface; soffit | fascia `#BEB9AD` / top `#D3CEC2`; soffit `#A7A296` | c02 edge `#9E9B8E`, bright `#C6C2B6`; c01 top `#D6CDB8` |
  | Glass, teal-green | Window wall, SE prism, balcony doors | `#2A4E48` / `#3E7A6E` / `#6EA89C` (sky-reflecting) | c01 `#124B4B` to `#4C7F82`; c02 `#314F4D` to `#859D9F`; p08 `#233E40` |
  | Mullions and window frames | All glazing | `#C9CCCB` / `#E2E4E2` | p03 crop, p08 (by eye) |
  | Balcony rails | Aluminium pickets; some frosted glass panels | pickets `#B9BCBC`; frosted `#D6DCDA` | p03, o_gal13 |
  | Podium cornice slab | Level 3 band, curved on the south | `#D3D0C8` / `#E4E2DA` | p08, c02 (by eye) |
  | Storefront frames | Podium glazing | `#2F2F2D` / `#3C3B38` | p03, p08 (by eye) |
  | Awnings (2015) | Spring St storefronts | `#2A3440` / `#3A4552` | p08 (sampled `#4A443A` mixed with brick) |
  | Roof deck pavers | Main roof | `#CDB79B` / `#D9C7AD` | o_hero_poster, o_hires003 |
  | Pool water | East pool deck | `#3FC4D0` / `#6AD3DC` | o_hero_poster, o_hires017 |
  | Cedar slats | Pergolas | `#A0703F` / `#B7834E` | o_hires001, o_hires005 |
  | Black steel | Pergola frames, rail posts | `#2B2B2B` / `#3A3734` | o_hires005 |
  | Board-formed concrete | Roof cores, balcony soffits | `#9E9B94` / `#B3AFA7` | o_gal13, o_gal25 |
  | Turf | Roof deck strips | `#4F8A3A` / `#5E9A45` | o_hires016 |

  - Compared with the DESIGN.md GT brick (`#7E3A2A` / `#9A4B36` / `#A85A41`), SQ5's brick is more orange and lighter.
  - The glass is greener than the Midtown curtain-wall range (`#6E8899`-`#9DB2C0`).

- **Openings**
  - **Brick bays:**
    - Vertical columns of punched windows: green-tinted glass in white frames, about 1.5 x 2.2 m (inferred).
    - Each window has a white spandrel panel below it, so the column reads window, panel, window, panel.
    - Each bay has about 4 openings per floor on the north face: 2 narrow columns plus the recessed central balcony strip, 2-3 windows wide.
    - The west face has 2 punched columns. The NE bay on the east face has 2.
  - **Pier zone (north) and concrete frame (south):**
    - Floor-to-ceiling green glass with sliding doors.
    - Projecting or recessed balconies on every floor, with white slab edges and aluminium picket rails. Some rails have frosted glass (o_gal13).
    - Balcony soffits and columns are exposed board-formed concrete (o_gal13).
  - **SE glass prism:** flush window wall with a silver mullion grid of about 1.5 m x 1 floor, and no balconies.
  - **Residential floor-to-floor:** about 3.2 m, 22 floors. Above them, the 2-storey sky lounge is clear glass between the piers.
  - **Base:**
    - **Spring St:** tall, dark-framed 2-storey storefronts between brick piers. The SE corner is fully glazed for 2 storeys under the curved cornice. In 2015 there were plain navy awnings (p08).
    - **North:** brick with a row of large dark-framed windows (p03). This side now faces NCR's garage, 10 m away.
    - **South:** a monumental stair with brick cheek walls runs down along the south face from Spring St, about 2.3 m of fall (p08). OSM steps `w1268388998`; footway `w1268388997`.
    - **West:** The Garage's glass-and-steel wall with 5 overhead glass doors (text source only).
  - **Parking:** Bisnow (2015) mentions garage parking with gated entry and exit. No SQ5 parking entrance was identified in photos or OSM.
    - The OSM private parking entrance node `13329701317` at (703.7, -393.1) belongs to NCR Parking.
    - The entry may be off the west service lane at x 704 (inferred).

- **Signage**
  - **Building name:** none seen. No "SQ5", "Square on Fifth" or "848" appears in any photo:
    - Tower and crown: 2015 p01-p09; 2023 c01; 2025 c02 and c05.
    - Podium: only the 2015 base views (p05, p08, p03) and the SW base in c02. No 2024-2026 street-level photo of the Spring St frontage was found.
    - Night: p01, p04, p09.
    - Inferred: if there is a name, it is a small plaque or door lettering at the lobby.
  - **Tenants (Spring St frontage), from OSM POIs:**
    - **Möge Tee** at the NE part: (775.6, -379.2), lat 33.778089, lon -84.388948.
    - **Tiff's Treats** at the south-middle: (776.7, -367.0), lat 33.777979, lon -84.388936.
    - Their exact sign text and placement were not photographed.
    - Revelator Coffee was announced for the lobby coffee bar in 2016 (What Now Atlanta, 17 Mar 2016). Its current status is unknown.
  - **Signs nearby that are not SQ5's:**
    - The navy blade sign **"LA FITNESS"** in front of the base in p07 belongs to **Centergy One, 75 5th St NW**. That club closes on 28 Dec 2026 (Atlanta News First, 10 Nov 2026).
    - Other signs seen from or around SQ5:
      - "NCR" on the NCR tower (c05, ANCRHQMT2511-0888).
      - "RENAISSANCE" on the Renaissance Midtown hotel (p01, p02, c05).
      - "accenture" on Centergy One (c05).
      - The GT logo on George Tower (c05; coda_phase3.md says not to copy it).
      - The red neon BILTMORE (tech_square.md).
    - A neon "no bad days" sign is on the pool deck and faces inward; it is not visible from the street (official photos).

- **Signature features** (ranked by what reads from 20-200 m)
  1. **The floating flat canopy:** a thin, wide light-grey "hat" on four tall square piers over a two-storey glass sky lounge, with the pier caps poking through. It reads from 700 m and is lit underneath at night.
  2. **Brick bookends around a grey balcony frame:** the orange-red brick end bays with white-panelled punched windows. Between them, the light-grey pier zone with stacked white balcony slabs and green glass (north face).
  3. **The teal-green glass prism at the SE corner** (Spring St and 6th St) and the curved green south face striped by grey fins.
  4. **The curved white cornice band** at level 3, wrapping the base above the 2-storey glazed retail corner on Spring St.
  5. **The monumental stair** with brick cheek walls stepping down along the south side (the extension of Centergy Plaza).
  6. **The rooftop terraces on the brick bays:** glass rails, small trees in planters, and wood-slat pergola boxes on the west terrace, visible from the bridge and from the air.
  7. **The square pier caps** standing about 1 m above the canopy line: four stubs against the sky.
  8. **The west-alley glass garage doors** of The Garage (ground level only, text source).

- **Viewpoints** (eye 1.7 m above the local ground unless stated; visibility from OSM ray-casts, trees ignored)
  - **VP1: Spring St at 5th St, looking N up Spring St.**
    - Position: west side of Spring St at the 5th St crosswalk (SW corner, in front of the GT Hotel; the 5th St centreline is at z -241), **x 782, z -236, lat 33.77679, lon -84.38888**. Ground y 11.9, eye y 13.6.
    - Heading **359°**. Pitch up about 20-30°: the crown is about 31° above the horizon at 126-147 m.
    - Shows the whole east face, from the SE glass prism and east balconies to the NE brick bay, with the canopy oversailing it. It is seen in steep perspective at the end of the Centergy street wall. The south face is hidden by Centergy's low wing `w792229255` and glass slab `w792229254`.
    - Matching photo: **p05** (2015). It was taken about 95 m further south on Spring St by the GT Hotel (x 798, z -140; lat 33.77593, lon -84.38871), heading about 349°, telephoto. It shows the crown and upper SE prism above the GT Hotel and the Centergy glass slab.
    - c06 (2026) shows the 5th and Spring intersection itself, looking E. SQ5 is out of frame.
  - **VP2: 5th Street Bridge, north walk, looking ENE.**
    - Position: **x 550, z -262, lat 33.77703, lon -84.39139**.
    - The DEM gives 6.3 here but falls to about 0 under mid-bridge, where it samples the Connector trench. Use deck level about y 6.8, so eye y about 8.5.
    - Heading **about 57°** to the west face, about 200 m away.
    - Shows the brick west face and the west end of the curved south face from about y 48 up: the upper about 12 floors, the west terrace pergolas, the sky lounge, the canopy and the pier caps. They rise behind TSRB (5 storeys) and Centergy One (14 storeys) on the right, with the Centergy Parking Deck in front on the left.
    - From mid-bridge (x 603) only the part above about y 60 shows.
    - Matching photo: **c02** (2025-11-15), the same faces from an elevated drone position to the WSW. No ground-level bridge photo was found.
  - **VP3: W Peachtree St at Abercrombie Pl, looking W along Abercrombie Pl (Tech Square district).**
    - Position: **x 928, z -373, lat 33.77803, lon -84.38730**. Ground y 10.4, eye y 12.1.
    - Heading **270°**, about 147 m.
    - Abercrombie Pl frames SQ5's east face end-on: the NE brick bay and the east balconies from street level up, with the canopy on top.
    - Midcity Lofts (7 storeys, left) hides the lower SE corner. The 25-storey Rive Spring St (2023) rises on the right.
    - The ray-cast was rerun with the Rive at its real height of about 80 m: the east face from z -366 to -382 stays fully visible.
    - Matching photo: **c04** (2019) is the reverse view, from SQ5's Spring St frontage at Abercrombie looking E.
    - The 2015 views from the Biltmore at W Peachtree and 5th (**p06**, **p07**, heading about 300°, eye about 18 m) no longer exist. George Tower (2026, roof about 82 m) now stands in that sightline. This comes from a ray-cast with the coda_phase3.md block estimate. c05, taken from the SSE, already shows George Tower hiding much of SQ5's lower east side.
  - **VP4: Campus, Bobby Dodd Stadium west upper deck, top rows, looking NNE.**
    - Position: **x 345, z 200, lat 33.77285, lon -84.39360**. Eye y about 39; the deck rim is about +40 (athletics.md).
    - Heading **about 33°**, about 690 m.
    - The west face is visible from about y 32 up and the south face from about y 72 up, over TSRB, Centergy One and the GLC. This is the reverse of Bisnow's "50-yard line" view.
    - Matching photo: none found.
    - **Ground-level alternative:** Techwood Dr NW at the 6th St line, **x 486, z -372, lat 33.77802, lon -84.39208**, ground y 2.5, eye y 4.2. Heading **about 90°**, about 233 m across the Connector. The brick west face shows from about y 28 up, over the Centergy Parking Deck.
    - SQ5 is **not** visible (blocked by OSM buildings) from Tech Green, the front of Klaus, Fowler St at 5th, the Tech Tower lawn, North Ave at Techwood, or Techwood at Bobby Dodd Way.
  - **Optional VP5: Spring St at Abercrombie Pl, looking W at the base.**
    - Position: x 796, z -372, lat 33.77802, lon -84.38873. Ground y 8.1, eye y 9.8.
    - Heading **about 270°** (square to the east face), 44 m to the centroid, about 15 m to the facade.
    - Close-up of the Spring St storefronts (Möge Tee, Tiff's Treats) and the NE brick bay. Fully visible.
    - Matching photo: c04 (reverse direction).

- **Night** (p01, p04, p09; 2015 blue hour)
  - Almost every window and balcony door glows warm amber. The central balcony bays become a lantern grid: windows `#F2B65E`, brightest `#FFD58A` (by eye; p04).
  - **Canopy soffit:** a row of warm-white downlights (`#FFF2DC` spots, soffit wash `#E9C9A0`). The "hat" floats lit over the bright glass sky lounge (`#FFE4B5`).
  - The pier caps are not lit and read dark against the sky.
  - Brick reads dark red-brown. The concrete frame reads cool grey in the sky light.
  - **Podium:** lit storefronts, wall-washers and uplights at the base. No lit name sign.
  - **Roof deck (only from the air or as Buzz):** string lights, copper pendant lamps in the pergolas, fire tables and the pink-white neon "no bad days" (official photos).
  - Inferred: no aviation light was seen in p01, p04 or p09.

- **Photos viewed** (URL - local path - what it showed). `REFS` is defined at the top. 46 source images were opened: 45 photographs plus 1 satellite mosaic. The crops are listed separately.
  - **The Preston Partnership, 2015** (Wayback copies, archived 2015-12-29; the live URLs return 404). Base `http://web.archive.org/web/<ts>id_/http://www.theprestonpartnership.com/wp-content/uploads/2015/08/SouthCityPartners-SquareOnFifth-NN.jpg`:
    - 01, ts 20151229141910 - REFS/p01.jpg - Blue hour from the north, elevated. SQ5 with lit windows and canopy, the RENAISSANCE hotel sign at left, the Downtown skyline. Night look.
    - 02, ts 20151229144214 - REFS/p02.jpg - Sunset, elevated from the north looking S. North face with two brick bays, the pier zone, the canopy and the rooftop planters. RENAISSANCE sign, Downtown, Bobby Dodd at right. Massing.
    - 03, ts 20151229144730 - REFS/p03.jpg - Golden hour, near-frontal north face about 10° oblique from the NNE, with the 2015 lawn. **Photogrammetry source.** Brick colour, the pier count (4), the canopy cantilever, the east-face edge with brick and a balcony stack.
    - 04, ts 20151229144852 - REFS/p04.jpg - Same view as p03 at blue hour. Night colours, the canopy downlights, the lit balcony strips inside the brick bays.
    - 05, ts 20151229144248 - REFS/p05.jpg - Ground level on Spring St south of the GT Hotel, looking N, telephoto. Crown from the south: pier caps, canopy, brick box, SE prism with topiary planters. GT Hotel banner and the "Tech Square" pylon. VP1 match.
    - 06, ts 20151229141621 - REFS/p06.jpg - From a Biltmore window (about 5th floor), looking WNW. The south face over the GT Hotel and the Centergy slab. The view is now blocked.
    - 07, ts 20151229140416 - REFS/p07.jpg - Telephoto from the ESE, elevated. South face (west glass bay, concrete frame, SE prism), brick east face, 3 pier caps. "LA FITNESS" blade sign (Centergy One's).
    - 08, ts 20151229142015 - REFS/p08.jpg - From the SE, elevated about 20 m. The SE glass prism, the curved white cornice, the 2-storey glazed corner, the monumental stair, navy awnings, 6th St with its yellow centre line. Base and materials.
    - 09, ts 20151229140036 - REFS/p09.jpg - Blue hour from the north at lawn level (2015 lawn), with a pink neon at the far left (inferred: the Biltmore sign). Lit tower and crown. Night.
  - **Wikimedia Commons, SQ5:**
    - https://upload.wikimedia.org/wikipedia/commons/3/32/ASquareOnFifth202310-0422.jpg (AtlChampion, 2023-09-09, CC BY-SA 4.0) - REFS/c01_sq5_2023.jpg - Drone from the ESE looking WNW toward Russ Chandler and the CRC. East face (SE prism, balconies, NE brick bay), the pool deck, the sky lounge, the canopy top with condensers and caps. Centergy at left, a dark glass tower at right (inferred: NCR's), and a mid-rise with a rooftop pool in the foreground across Spring St. Current east face and colours.
    - https://upload.wikimedia.org/wikipedia/commons/1/12/ASquareOnFifth202511-0306.jpg (2025-11-15) - REFS/c02_sq5_2025.jpg - Drone from the WSW looking ENE over the Centergy Parking Deck. Brick west face with 2 window columns, the curved green south face with grey fins, the curved base cornice, the canopy, the antenna mast. VP2 match.
  - **Wikimedia Commons, context:**
    - https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Accenture%2C_Georgia_Tech.jpg/1280px-Accenture%2C_Georgia_Tech.jpg (2019) - REFS/c03_accenture_2019.jpg - Centergy One from Spring St with its white roof sunshade. The source of the canopy echo.
    - https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Tech_Square_Labs.jpg/1280px-Tech_Square_Labs.jpg (2019) - REFS/c04_techsqlabs_2019.jpg - The 1-storey Tech Square Labs (859 Spring St), seen from SQ5's frontage looking E. It was replaced in 2023 by the 25-storey Rive Spring St. VP3 and VP5 reverse; the view is out of date.
    - https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Tech_square_phase_3.jpg/1280px-Tech_square_phase_3.jpg (2025) - REFS/c05_phase3_aerial_2025.jpg - From a high floor to the SSE looking NNW. SQ5's crown and upper balconies between the NCR tower and George Tower (GT logo); "accenture" and RENAISSANCE signs. Proof that George Tower now hides SQ5 from the SE.
    - https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/DECA_conference_shuttle_bus%2C_Atlanta_2026.jpg/1280px-DECA_conference_shuttle_bus%2C_Atlanta_2026.jpg (2026) - REFS/c06_deca_2026.jpg - The 5th and Spring intersection looking E: Barnes & Noble, the Biltmore, green bike-lane boxes. SQ5 out of frame.
    - https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Downtown_Connector_sb_Exit_249D_exit_only.jpg/1280px-Downtown_Connector_sb_Exit_249D_exit_only.jpg (2020) - REFS/c07_connector_sb_2020.jpg - The Connector southbound at exit 249D. SQ5 not visible.
    - https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/NCR_World_Headquarters_Midtown_Georgia.jpg/1280px-NCR_World_Headquarters_Midtown_Georgia.jpg (2018) - REFS/c08_ncr_2018.jpg - The NCR tower from its garage-roof plaza (turf, pergolas, red chairs). Brick reflected at the right edge. SQ5 itself not in frame.
  - **Official site** (squareonfifth.com, Webflow CDN; Dec 2024 shoot):
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41878/6aea2217866e1e2b7d7c023c_Square-On-Fifth-hero-video-poster-p-1080.jpg - REFS/o_hero_poster.jpg - The pool deck: chamfered turquoise pool, loungers, turf, glass rails, a dark pier, Downtown beyond.
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41878/6aea2217e13451a7cab0c3a1_Square-On-Fifth-tour-video-poster-p-1080.jpg - REFS/o_tour_poster.jpg - Drone view S along the Connector over Tech Square to Downtown. SQ5 not in frame.
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41874/6aebd9db1e99fd66ca1bede3_6ae78a6e468fdc7379e211a8_SquareonFifthApartments-Dec2024-1541-HiRes-001.jpeg - REFS/o_hires001.jpg - West terrace: two black-steel and cedar pergola boxes, round tables, turf; a concrete pier and the canopy trellis edge overhead.
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41874/6aebd9db1e99fd66ca1bede7_6ae78a6efa9aa907201a14a8_SquareonFifthApartments-Dec2024-1541-HiRes-003.jpeg - REFS/o_hires003.jpg - Pergola with grills and dining tables, pavers, turf.
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41878/6ae9e721a86d7ddc147d3130_square-on-fifth-gallery-23-p-1080.webp (HiRes-005) - REFS/o_hires005.jpg - Red-brick grill counters with stainless grills under a curved black-steel and cedar pergola with pendant lamps.
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41874/6aebd9db1e99fd66ca1bedf8_6ae78a6ec464653d0947af4b_SquareonFifthApartments-Dec2024-1541-HiRes-008.jpeg - REFS/o_hires008.jpg - Lounge with blue sofas, a fireplace/TV wall in large grey tiles, and the tower wall above in teal glass with grey panels.
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41874/6aebd9da1e99fd66ca1bedbe_6ae78a6d074e037875adbed7_SquareonFifthApartments-Dec2024-1541-HiRes-016.jpeg - REFS/o_hires016.jpg - Pool edge, a cedar-slat wall, built-in benches, turf, string lights.
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41878/6ae9e7215c48b21c32ef1542_square-on-fifth-gallery-20-p-1080.webp (HiRes-017) - REFS/o_hires017.jpg - The pool with blue loungers, topiary planters, the Midtown and Downtown skyline.
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41874/6ae9ea08d711908ba9283d1d_6ae9e72211525fbdf48947f2_square-on-fifth-gallery-25.webp - REFS/o_gal25.jpg - Fire-table lounge and curved pergola. The canopy's open concrete trellis and a board-formed column overhead.
    - https://cdn.prod.website-files.com/6ae66cc16173848ccea41874/6ae9ea09d711908ba9283d24_6ae9e7208e73b3394038e514_square-on-fifth-gallery-13.webp - REFS/o_gal13.jpg - A balcony: board-formed concrete soffit and column, brick between full-height glass, frosted-glass rail with aluminium frame.
  - **GT off-campus housing listing** (5 photos, seen on one contact sheet REFS/g_contact.jpg, files g01-g05.jpg):
    - https://imagedelivery.net/q-zdnSIvArtjd8Ml8nh9Xg/0ce6b579-e4fa-43e5-ca52-caaedadfea00/public
    - https://imagedelivery.net/q-zdnSIvArtjd8Ml8nh9Xg/a9f5b119-c47b-4997-7818-4b1cbb504000/public
    - https://imagedelivery.net/q-zdnSIvArtjd8Ml8nh9Xg/c8224df9-9eab-4287-371a-ebc0ccbe3400/public
    - https://imagedelivery.net/q-zdnSIvArtjd8Ml8nh9Xg/d44deb4e-2c82-4371-9d4c-e7a4e6860400/public
    - https://imagedelivery.net/q-zdnSIvArtjd8Ml8nh9Xg/d64634c5-a87e-4bff-f947-9ba0394bff00/public
    - What they showed: interior kitchens only (dark wood-grain cabinets, white subway tile, LVP floors), plus an exposed board-formed concrete column and ceiling. No exterior.
  - **Tech Square ATL and Hypepotamus (The Garage):**
    - https://images.squarespace-cdn.com/content/v1/547c8400e4b04456c82aade5/1c1f313f-cf2e-45aa-9566-3c91f0998a34/IMG_7006+%281%29.jpg?format=1000w - REFS/t01_clubhouse.jpg - The Garage interior: a double-height industrial hall, mezzanine rail, stage, glazed wall.
    - https://images.squarespace-cdn.com/content/v1/547c8400e4b04456c82aade5/d87eaa2d-da6a-4080-b6df-ab58537ce42d/GarageFloorPlan_Blank+%281%29.jpg?format=1500w - REFS/t02_floorplan.jpg - The Garage floor plan: column grid, a diagonal core wall, loading dock, elevator.
    - https://storage.ghost.io/c/0e/1c/0e1cd5da-c2b4-4538-b685-0c15f20207a2/content/images/size/w1200/2026/01/the_garage_header-1.jpg - REFS/h01_garage_header.jpg - The Garage interior with people. Interior only.
  - **Satellite:**
    - Esri World Imagery z19 tiles x 139241-139244, y 209824-209827 (`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/{y}/{x}`) - REFS/sat/*.jpg, mosaic REFS/sat_z19_mosaic.jpg, OSM overlay REFS/sat_overlay.jpg.
    - Plan only: the roof spans about 58 m; west terrace; central condensers; the pool at the east end; relief displacement about 11 m to the north.
  - **AtlChampion 2025-2026 triage** (Commons 960 px thumbnails, URLs in REFS/triage/urls.txt):
    - All 10 were seen on the contact sheet REFS/triage_sheet.jpg. Five were opened full size:
      - ANCRHQ202511-0302.jpg - The NCR HQ podium and green roof from the west over Williams St. SQ5 not in frame.
      - ANCRHQMT2511-0888.jpg - The NCR tower and garage, teal glass with "NCR" signs. SQ5 out of frame to the right.
      - AtL_Midtown_Downtown_2026.jpg and ATL2026-DowntownMidtown.jpg - Drone views S over the Connector from near 17th St. SQ5 not identifiable at 960 px.
      - AMidtownATL202511-0126.jpg - Midtown east of Peachtree looking S. SQ5 not in frame.
    - Seen only as thumbnails: AAnthemTechCentr740WPMT2510-0489, ACoda202511-0309, AModeraMidtown202511-0303, ATheConnector202511-0296, ATheConnector2511-0880. SQ5 not identified.
  - **Crops and working images** (derived; not counted):
    - c01_crop_top.jpg, c02_crop_top.jpg, c02_crop_westbay.jpg.
    - p03_ruler.jpg, p03_top.jpg, p03_base.jpg, p03_eastedge_crop.jpg.
    - p07_base_sign.jpg: read "LA FITNE[SS]".
    - sample_check.jpg (colour sample boxes) and sq5_sheet2.jpg (contact sheet), all in REFS.

- **Inferred / Open questions**
  - **Inferred:**
    - The world-y heights (from about y 6.2 at the north grade).
    - The sky-lounge extent (x 735-772) and the canopy plan (46 x about 26 m, x 730-776).
    - The pier section (about 1.2 m) and the canopy fascia depth (about 0.9 m).
    - The mast height (3-6 m).
    - Window sizes.
    - The split of the south face (west glass bay, about 30 m frame, about 15-20 m prism).
    - The split of the east face into thirds.
    - The parking entry off the west lane.
    - That OSM's 98 m includes the mast.
    - The design intent of the canopy echoing Centergy One.
    - The deck level on the 5th Street Bridge (about y 6.8).
    - That George Tower blocks the Biltmore view: this uses coda_phase3.md's estimated block, and c05 supports it.
  - **Open:**
    - Where SQ5's own garage entry is, and which levels it occupies. Bisnow mentions gated garage parking, but no entrance was seen.
    - Where the residential lobby door is: on the Spring St frontage, or on the 6th St / south plaza side? Bisnow's wording puts a front door toward Fifth.
    - The current Spring St tenant signs (Möge Tee, Tiff's Treats, any coffee bar): exact text and placement. No 2024-2026 street-level photo of the frontage was found.
    - Whether any exterior "Square on Fifth" or "SQ5" sign or plaque exists at street level.
    - The exact canopy plan, its overhangs, and which bays are open trellis.
    - The exact antenna mast height.
    - The Garage's west elevation (5 glass doors, text source only), and whether the TSQATL clubhouse still operates in 2026.
    - No ground-level photo was found from the 5th Street Bridge or from campus. VP2 and VP4 rest on ray-casts (trees ignored) and on the elevated c02.

## Neighbours and ids not claimed

These are mapped in OSM next to SQ5 but are **not** part of it. Do not put them in `sq5.js` `osmIds`.

| Name | OSM id | Relation to SQ5 | Notes |
|---|---|---|---|
| NCR Parking | `w1453493453` | 10 m north (x 700-779, z -393..-457) | NCR's private multi-storey garage. Its roof is NCR's landscaped plaza (c08). No height tag; procedural default 16.7 m. Parking entrance node `13329701317` at (703.7, -393.1). |
| NCR Global Headquarters | `w26795281` | North of NCR Parking | 19 levels, 72.8 m (OSM). Teal glass, "NCR" signs. |
| Centergy glass slab | `w792229254` | South, across the 6th St stub (x 733-780, z -341..-303) | 12 levels, 56 m (OSM). Claimed by `tsrb_centergy.js`. Hides SQ5's south face from 5th and Spring. |
| Centergy low wing | `w792229255` | NW corner of 5th and Spring (x 741-779, z -303..-258) | Claimed by `tsrb_centergy.js`. |
| Centergy One | `w42706826` | SW (x 706-733, z -341..-303) | 14 levels, 65.3 m (OSM). Claimed by `tsrb_centergy.js`. LA Fitness closes 28 Dec 2026. |
| TSRB | `w42706824` | SW (x 641-698, z -341..-259) | Claimed by `tsrb_centergy.js`. |
| Centergy Parking Deck | `w42792919` | West, across the service lane (x 636-693, z -452..-359) | 19 m. In the foreground of c02. |
| Midcity Lofts | `w26795287` | East, across Spring St (x 804-912, z -366..-333) | 7 levels, 32 m. Frames VP3 on the left. |
| the Rive Spring St (opened 2023 as Whistler, 859 Spring) | `w1300589921` | East, across Spring St, just north of Abercrombie (x 802-856, z -406..-380) | 25 storeys, main roof about 80 m (student_apts.md). The OSM 14.9 m is a default. It replaced the 1-storey Tech Square Labs seen in c04 (2019). It directly faces SQ5's NE part and frames VP3 on the right. |
| George Tower and Scheller Tower | `w1355836113` | SE, across Spring and 5th | See coda_phase3.md. George Tower now blocks the Biltmore view. |

- **Streets and paths around SQ5:**
  - Spring St NW `w234013260`: x about 790-792, one-way southbound. Signal at Abercrombie (790.9, -374.7).
  - 6th St NW stub `w42792916`: z about -350, x 705-791, two-way with a yellow centre line (p08).
  - Abercrombie Pl NW `w9248393`: z -372..-375, east of Spring.
  - Biltmore Pl NW `w9253622`: z -320..-324.
  - Steps along the south side `w1268388998`: (766, -356) to (779, -356).
  - South footway `w1268388997`: x 695-766.
  - West service lane / alley `w1453493450`-`w1453493452`: x about 704, z -350..-393.
  - West footways `w1453493458` and `w1453493459`.
- **Ground y:**
  - 5th and Spring 12.0.
  - 6th and Spring 8.8.
  - Abercrombie and Spring 8.0.
  - 6th St west end 6.2.
  - 5th and Williams 6.0.
  - 5th and Techwood 3.2.

## Text sources

- The Preston Partnership, project "Centergy North" (Wayback, 2014-10-03) and project images (2015-08, archived 2015-12-29).
- Bisnow, 6 Feb 2015, "25-story Square on Fifth student housing project tops out" (https://www.bisnow.com/news/national/student-housing/25-story-square-on-fifth-student-housing-project-tops-out-42746).
- Student Housing Business, 10 Feb 2015 (https://studenthousingbusiness.com/?p=1809).
- SkyscraperPage, building 102933 (https://skyscraperpage.com/b102933), and forum thread showthread.php?p=7139697.
- Wikipedia, "List of tallest buildings in Atlanta" (raw wikitext).
- Midtown Alliance, "Square on 5th" (https://www.midtownatl.com/view/square-on-5th).
- Official site, squareonfifth.com: home, amenities, gallery.
- What Now Atlanta: The Garage (13 Aug 2015), Revelator Coffee (17 Mar 2016), Tiff's Treats (26 Apr 2016).
- Hypepotamus, The Garage (Feb 2016).
- Tech Square ATL, "The Clubhouse" (https://www.techsquareatl.com/the-clubhouse).
- ATL tea guide (Möge Tee hours).
- Atlanta News First, 10 Nov 2026, "LA Fitness closing its Midtown Atlanta location" (https://www.atlantanewsfirst.com/2026/11/10/la-fitness-closing-its-midtown-atlanta-location/).
- Project files: `data/world.json`, `data/terrain.bin.gz`, `research/tech_square.md`, `research/coda_phase3.md`, `research/athletics.md`.

## Summary

| Name | OSM ids | Height m (OSM vs real) | Floors | One-line look |
|---|---|---|---|---|
| Square on Fifth (SQ5) | `w536884432` | OSM 98 vs real about 92 to the pier caps and canopy (main roof about 82; Wikipedia 91.7) | 25 (+ rooftop sky lounge; 26 per SkyscraperPage and Wikipedia) | Orange-red brick end bays and podium around a light-grey concrete balcony frame and teal-green glass, under a thin flat canopy "hat" on four tall piers over a glass sky lounge |
