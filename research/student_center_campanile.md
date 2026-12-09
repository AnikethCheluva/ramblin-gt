# Student Center and Campanile: reference research

Brief: "the student center" and "the campinile" (DESIGN.md landmarks 6 and 7), with the Ferst Drive side,
the 2022 renovation, the fountain, plaza and amphitheatre, and the night look. Researched 2026-12-02.

**Frame.** Local metres, origin at Tech Green (33.77466, -84.39733), +x east, +z south, y up.
x = (lon + 84.39733) * 92530.6, z = -(lat - 33.77466) * 110574.
Ground at the origin is 284.1 m (project terrarium DEM, z15). Ground heights below come from that DEM, which
is accurate only to about 1-2 m and does not show terraces or walls. "y" means height above the origin ground.

**Marking.** Facts carry their source in brackets (source list at the end) or the photo name. Anything marked
**(inferred)** is my estimate with no direct source. Aerial imagery was used for plan and heights only.

| | Student Center | Kessler Campanile |
|---|---|---|
| Resolved name | John Lewis Student Center (renovated Wenn Student Center + Penny and Roe Stamps Student Center Commons) | Kessler Campanile, with the 2022 fountain, plaza and amphitheatre |
| OSM | relation/3178621 | node/11698623873 |
| lat, lon | 33.7741957, -84.3988236 (footprint centroid) | 33.7743044, -84.3981828 |
| x, z | -138.2, 51.3 | -78.9, 39.3 (aerial base centre -79.5, 38.8) |
| Height | parapet about 15.5 m above the east plaza (estimate, +-2 m) | 24.4 m (80 ft) [W][OL][AL] |
| Ground | east doors 290.9 m (y +6.8); north and west sides 294.2-294.8 m (y +10.1..+10.7) | base 286.4 m (y +2.3) |

---

## 1. John Lewis Student Center

### Identity
- Name: **John Lewis Student Center** (JLSC). OSM short_name "Student Center", loc_name "Wenn Student Center".
  350 Ferst Drive NW. GT building number 104 (OSM tag gatech:BLDG_NUM). Named for Rep. John Lewis; formal
  dedication 29 Sept 2022 [NS].
- One building in two parts, one OSM outline (relation/3178621, building=university, building:levels=3):
  - **Wenn Student Center**: the original block, opened in the 1970s, fully reworked [UC][CC].
  - **Penny and Roe Stamps Student Center Commons** ("Stamps Commons"): a new 3-storey addition on the
    south-east corner, built in place of the old Stamps Commons [NC]. A 4-inch expansion joint separates it
    from Wenn, but all three floors line up [UC].
- Campus Center Project, Phase II. Architects Cooper Carry with Workshop Architects (OSM architect tag, [CC]);
  landscape OLIN [OS]; structure Uzun+Case [UC]; MEP and lighting Newcomb & Boyd [NB]. Opened the week of
  1 Aug 2022 [NC]. 2025 AIA Atlanta Merit Award [AIA][CC].
- Do not confuse with Phase I (2020) to the west: the Exhibition Hall (white vertical fins, cc_arch1, AIA photo 8),
  the Pavilion and the cafe [CC].
- Neighbours: Ferst Center for the Arts to the north-west (x -195..-154, z -84..-13), Smithgall to the west,
  Bunger-Henry to the north, Tech Green to the east, the Campanile plaza to the north-east, the Reck Garage
  to the south-east, Ferst Drive to the south.
- Tech Scan facts (inside): food court with about eight outlets, a post office, Dancing Goats Coffee (SE of Wenn,
  level 1) (all OSM), a 300-seat multipurpose theatre and the WREK student radio station [NB], bowling lanes
  (AIA photo 7), and a large John Lewis mural with one of his quotes (AIA photo 6, hg interior 1).

### Size
- Footprint 5,015 m2 (OSM). Both blocks are aligned to the local axes (within 0.5 deg).
  - Wenn: x -159.4..-117.2, z 19.8..101.3, about 42 x 81 m, long axis north-south.
  - Stamps: x -122.4..-65.6, z 81.0..112.0, about 57 x 31 m, hooked onto the SE corner of Wenn.
- Outline (x, z), simplified from OSM, clockwise from the NW corner:
  (-158.7, 19.8) (-117.2, 20.1) (-117.6, 72.2) (-117.7, 82.6) (-114.3, 82.6) (-114.3, 81.0) (-65.6, 81.5)
  (-65.9, 112.0) (-122.4, 111.5) (-122.3, 101.6) (-159.4, 101.3).
- Floor area: 154,800 sf for the renovation plus addition [CC]. [UC] gives 100,000 sf for the three-storey
  facility, and [NB] gives 130,000 sf expansion + 167,000 sf renovation for the whole contract. The sources do not agree; the
  model does not depend on it.
- Height: 3 storeys plus a parapet on both parts.
  - Wenn parapet about **15-15.5 m above the east plaza / 1st floor** (top about 306 m, y about +22), which is
    about 11-12 m above the higher ground on the north and west sides. Estimate +-2 m: storey count from photos,
    floor-to-floor about 4.8 m and parapet about 1.2 m (inferred from people and door scale), checked against
    aerial shadow length.
  - Rooftop mechanical penthouses about 3 m higher (inferred height; positions from aia_4 and z19 aerial).
  - Stamps: 3 storeys, parapet about level with Wenn or up to 1.5 m higher **(inferred)**.

### Ground and levels
| Point | x, z | Ground (m) | y |
|---|---|---|---|
| Main east doors (OSM entrance=main, node 553497014) | -117.6, 72.2 | 290.9 | +6.8 |
| Plaza north of Stamps | -90, 75 | 289.8 | +5.7 |
| Stamps NE corner | -66, 81 | 288.5 | +4.4 |
| North side of Wenn | -140, 12 | 294.2 | +10.1 |
| West side of Wenn | -168, 60 | 294.8 | +10.7 |
| South side (yard) | -140, 108 / -95, 118 | 289.4 / 289.8 | +5.3 / +5.7 |
| Ferst Drive south of Stamps / of Wenn | -90, 155 / -150, 145 | 291.3 / 293.3 | +7.2 / +9.2 |

The 1st floor opens east onto the Campanile plaza. On the north and west the ground is about one storey higher,
so entrances there are near 2nd-floor level **(inferred from DEM and photos)**.

### Massing and roof
- Two flat-roofed boxes in an L: the long brick Wenn slab (north-south) and the grey metal Stamps bar (east-west)
  on its SE corner. Together they close the Campanile plaza on its west and south sides.
- Roofs are flat, white to light-grey membrane (aia_4, z19 aerial). Wenn has a brick parapet and two light-grey
  rooftop penthouses (aia_4, olin03 crop). Stamps has one central penthouse and L-shaped solar arrays (z19_sc_south).
- Wenn east facade: the upper floors cantilever over a recessed, fully glazed 1st floor. The four original
  exterior stair towers were removed and new stairs placed at cantilevered floor framing [UC]. A light warm-grey
  metal band wraps the cantilever edge at the 2nd-floor slab (gtnews).
- Wenn NE corner: a full-height glass box wraps the corner at the upper level (gtnews).
- Stamps NE corner, the strongest move: the 2nd and 3rd floors cantilever out over exposed concrete columns,
  with two stacked recessed glass loggias (balconies) and a charcoal steel exterior stair zig-zagging between
  them (uzun1, newcomb_ext, aia_1, olin03). [UC] confirms exposed concrete columns.
- Raised terrace along the north part of the Wenn east facade: edged by a rough light-grey granite retaining
  wall about 2.5 m high, with a stainless cable-rail guard and a straight stair along the wall (gtnews).
  OSM steps way/1222367307 run north-south at x -115.7, z 17-37, and the terrace walk continues at x -115.7
  to the main doors at z 72. The exact level of the terrace against the 1st floor is unclear **(inferred: model
  it 2.5 m above the amphitheatre walk)**.

### Materials and colours
Sunlit values, slightly cleaned and saturated. Raw photo samples in brackets.

| Element | base | main | top | Notes |
|---|---|---|---|---|
| Wenn brick, orange-red, running bond, recessed band courses near the parapet | `#94604E` | `#B47A62` | `#C48E74` | gtnews, olin03 (raw #B38C7B, #C28F73). Lighter and more orange than DESIGN's GT red brick `#9A4B36`; use this one here. |
| Cantilever band and light bands on Wenn (warm light-grey metal) | `#B4ADA5` | `#D2CEC6` | | gtnews, olin03 (raw #BEB8B2, #B8B4B0) |
| Stamps cladding, vertical-rib metal panels, cool mid grey | `#6E737E` | `#8C919C` | `#A3A8B2` | olin04 sunlit (raw #8A8C9A), uzun1 overcast (raw #949DAA). Dusk photos make it look navy: that is sky reflection, keep it grey. |
| Glass in daylight (reflects sky) | `#6C90A9` | `#859FB2` | `#A1B2BE` | gtnews glass box. Stamps curtain wall frames are dark charcoal; Wenn frames silver (photos). |
| Granite retaining wall (rough split face) | `#8A8F8E` | `#A9ADAD` | `#C6CACC` | gtnews (raw #A6AAAB) |
| Exposed concrete columns (Stamps) | `#B9B4A8` | | | DESIGN concrete (inferred; samples were in shade) |
| Exterior stair and rails | `#3A3D40` | | | charcoal steel (inferred value); cable rails stainless |
| Roof membrane | `#D8D8D4` | | | inferred value; white in aia_4 |
| Red brick at the Stamps ground floor (east end: the recessed wall at x -69.7 behind the stair under the NE cantilever, and the east wall south of it) | use Wenn brick | | | aia_1, newcomb_ext, uzun1 |

### Openings
- Wenn:
  - Long horizontal ribbon windows (6-10 tall panes) on the upper floors.
  - Groups of three narrow vertical slot windows punched in the brick (about 0.45 x 2.4 m each, inferred).
  - Recessed, fully glazed 1st floor along the east side, behind the terrace.
  - Glass box at the NE corner (upper level).
  - Main east doors at the plaza level (x -117.6, z 72.2): two pairs of glass doors under the light-grey canopy
    band, with a sign band "JOHN LEWIS STUDENT CENTER" (small in olin03). Above them: a recessed, glazed 2nd floor
    with a rail at its edge and lime-green chairs inside, then a light-grey band and an 8-pane ribbon window on the
    3rd floor (wenn_east_entry crop).
- Stamps:
  - Tall narrow slot windows in the metal, spanning about two storeys, in pairs.
  - Full-glass loggias at the NE corner; dark-framed full-height curtain wall on the 1st floor.
  - North doors at about x -76.2, z 81.4 (OSM entrance node 11698599951) with the sign "PENNY AND ROE STAMPS
    STUDENT CENTER COMMONS" (uzun1).
- Other OSM entrances: x -116.3, z 82.6 (inside corner where Wenn meets Stamps); x -159.1, z 70.0 (west, step-free).

### Signature features (ranked, read from 20-60 m)
1. Stamps NE corner: cantilevered upper floors with two stacked glass loggias and the charcoal zig-zag stair,
   on exposed concrete columns.
2. Two-material contrast: orange-red brick Wenn against cool grey ribbed-metal Stamps, meeting at one line.
3. The light-grey band wrapping the cantilevered 2nd floor of Wenn, with recessed glazing below it.
4. The glass box wrapping the Wenn NE corner.
5. Rough light-grey granite retaining wall with the stainless cable-rail terrace and stair facing the amphitheatre.
6. The plaza: light concrete with thin red brick bands, granite seat walls, black lantern posts with GT banners,
   dark gravel patios with white umbrellas.
7. Signs over the Wenn east doors and the Stamps north doors.
8. Rooftop penthouses and solar arrays (seen when flying as Buzz).

### Viewpoints
| VP | Where | lat, lon | x, z | Eye | Heading | Matching photo |
|---|---|---|---|---|---|---|
| SC-1 | Plaza north of Stamps, looking west at the main east doors | 33.774009, -84.397957 | -58, 72 | 1.6 m (ground about 288 m) | 270 | uzun1. olin03 is from a raised point near here; cc_ext1, aia_1 and newcomb_ext from a few metres further north-east (inferred) |
| SC-2 | Walk east of Stamps, looking north-west | 33.773756, -84.397816 | -45, 100 | 1.6 m | 300 | olin04 (Stamps east patio at left, campanile tip at the right edge) |
| SC-3 | Lower walk north-east of Wenn, looking south-west along the east facade | 33.774524, -84.398411 | -100, 15 (+-8 m) | 1.6 m, pitch up about 15 deg | 235 | gtnews_jlsc_ext |

### Night
- Stamps: warm-white interiors glow through the loggias and the curtain wall; rows of small round downlights in
  the cantilever soffits (aia_1, newcomb_ext, cc_ext1). Yellow and royal-blue interior accents show through the
  glass (uzun3, AIA photos 5-6, hg interiors). At dusk the metal reads navy-blue.
- Wenn: the ribbon windows and the glazed 1st floor glow warm (cc_ext1, aia_4).
- Plaza: black lantern lamp posts with warm light; trees in planters uplit (olin08).

### Photos viewed (Student Center)
Local paths are relative to
`/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/student_center_campanile/`.

1. `gtnews_jlsc_ext.jpg`, https://news.gatech.edu/sites/default/files/hg_media/MicrosoftTeams-image%20%2827%29.png
   (JPEG data, renamed). Showed: Wenn east facade from the north-east, low angle, summer 2022, with the construction
   fence at left: brick, the light-grey cantilever band, the NE glass box, ribbon and slot windows, recessed glazing
   behind a terrace, the 2.5 m granite wall with a cable-rail stair, Stamps grey metal at the far end. Changed: the
   Wenn facade vocabulary, the brick/band/granite/glass colours, and viewpoint SC-3. On a re-check in this pass it
   moved SC-3 from (x -100, z 70) to (x -100, z 15), because the near corner in the photo is the NE corner.
2. `olin01.jpg`, https://theolinstudio.com/wp-content/uploads/1740_01-768x512.jpg. Showed: OLIN site plan with
   labels (Exhibition Hall, Wenn, Stamps addition, Ferst Center, Smithgall, Tech Green, Ferst Drive). Changed:
   confirmed which block is Wenn and which is Stamps, and matched the walks and plaza to OSM.
3. `olin02.jpg`, https://theolinstudio.com/wp-content/uploads/1740_02-768x512.jpg. Showed: axonometric diagram of
   the stormwater and planting strategy (bio-retention basins, canopy). Changed: nothing geometric; the mulched beds
   around the plaza are low bio-retention beds.
4. `olin03.jpg`, https://theolinstudio.com/wp-content/uploads/1740_03-768x512.jpg. Showed: raised view of the plaza
   north of Stamps during an event, looking south-west: Stamps NE corner at left, the Wenn east facade with the
   main doors at right. Changed: the east-door composition, the sign band, and a Wenn penthouse over the parapet.
5. `olin04.jpg`, https://theolinstudio.com/wp-content/uploads/1740_04-768x512.jpg. Showed: ground view along the
   Stamps east side looking north-west: patio with white umbrellas and dark chairs on dark gravel, rough granite
   seat wall, black lantern post, young trees, the campanile tip at right. Changed: patio materials, sunlit Stamps
   metal sample, viewpoint SC-2.
6. `olin05.jpg`, https://theolinstudio.com/wp-content/uploads/1740_05-768x512.jpg. Showed: raised view from a Stamps
   exterior stair landing (charcoal steel, stainless cable rail, people at a balcony table) over a red-brick-paved
   area and a concrete walk, Midtown towers on the skyline. Changed: stair and rail detail; brick paving beside the walk.
7. `olin08.png`, https://theolinstudio.com/wp-content/uploads/1740_08-768x512.png. Showed: raised dusk view: Stamps
   metal facade (navy at dusk) with warm-lit interiors and yellow accents, planted plaza with uplit trees, the
   campanile, the amphitheatre lawn and Tech Green beyond. Changed: the night look of Stamps and the plaza.
8. `olin09.png`, https://theolinstudio.com/wp-content/uploads/1740_09-768x512.png. Showed: night drone view looking
   down on the fountain and amphitheatre, with the Wenn roof edge and terrace at the top (so roughly west-up): the
   D-shaped basin washed magenta-pink and white, curved lawn tiers, the walkway along the flat side. Changed:
   confirmed the D-shape and the post-2022 night colour (see section 2).
9. `uzun1.jpg`, https://uzuncase.com/wp-content/uploads/2023/04/GT-Campus-Center-Phase-II-Story-1.jpg. Showed:
   ground view from the plaza north of Stamps looking west (caption: brick Wenn in the background, Stamps
   addition in the foreground): the Stamps NE cantilever with two loggia levels, exposed concrete column, grey
   vertical-rib metal, tall slot windows, the Stamps sign over the doors, plaza pavers with red brick bands, a
   granite seat wall, and the Wenn main east doors beyond. Changed: viewpoint SC-1, the Stamps facade, the plaza paving.
10. `uzun2.jpg`, https://uzuncase.com/wp-content/uploads/2023/04/GT-Campus-Center-Phase-II-Story-2.jpg. Showed:
    interior, the new egress stair in Wenn (caption). Changed: nothing exterior.
11. `uzun3.jpg`, https://uzuncase.com/wp-content/uploads/2023/04/GT-Campus-Center-Phase-II-Story-3.jpg. Showed:
    interior of Stamps, exposed concrete framing, polished floor, yellow column accents. Changed: interior colours
    for lit windows only.
12. `newcomb_ext.jpg`, https://www.newcomb-boyd.com/wp-content/uploads/2024/03/GT-Campus-Center-Exterior-743x868.jpg.
    Showed: Stamps NE corner in late light (portrait): blue-grey metal, rows of soffit downlights, people on the
    loggias, the exterior stair, Wenn brick beyond. Changed: soffit lighting; confirmed the loggia and stair layout.
13. `cc_ext1.jpg` (converted from `cc_ext1.webp`),
    https://www.coopercarry.com/wp-content/uploads/2019/05/georgia-tech-campus-center-cooper-carry-architecture-1-exterior-view.webp.
    Showed: twilight view of the Stamps NE corner and the plaza from the north-east; lantern posts lit; Wenn
    windows lit. Changed: night look and lamp posts.
14. `cc_night1.jpg` (from .webp),
    https://www.coopercarry.com/wp-content/uploads/2019/05/georgia-tech-campus-center-cooper-carry-architecture-exterior-night-view-1024x512.webp.
    Showed: a similar twilight view from further back. Changed: confirmed the night palette only.
15. `cc_night2.jpg` (from .webp),
    https://www.coopercarry.com/wp-content/uploads/2019/05/georgia-tech-campus-center-cooper-carry-architecture-exterior-night-view-2-1024x512.webp.
    Showed: dusk from a raised terrace with a stainless cable rail and a black lantern post, looking past a brick
    volume with a lit glazed storey (Wenn, inferred) toward Midtown towers. Changed: terrace rail and lamp detail.
16. `cc_arch1.jpg`, https://www.coopercarry.com/wp-content/uploads/2019/05/georgia-tech-campus-center-architecture-1-2000x1440.jpg.
    Showed: the Exhibition Hall (white vertical fins on a glass box), not the Student Center. Changed: nothing;
    noted so the two are not mixed up.
17. `cc_arch2.jpg`, https://www.coopercarry.com/wp-content/uploads/2019/05/georgia-tech-campus-center-architecture-2-1536x768.jpg.
    Showed: the Exhibition Hall at dusk with a steel canopy porch. Changed: nothing.
18. `cc_arch4.jpg`, https://www.coopercarry.com/wp-content/uploads/2019/05/georgia-tech-campus-center-architecture-4-1536x768.jpg.
    Showed: covered outdoor seating under a steel canopy with fans (Phase I). Changed: nothing.
19. `crops/aia_sheet.jpg`, a contact sheet I made of the eight AIA Atlanta photos
    https://aiaatl.org/wp-content/uploads/2026/06/Georgia-Tech-Campus-Center-1-768x512.jpg to `-8-768x512.jpg`
    (CMYK files, converted to RGB as `aia_N_rgb.jpg`). Showed: 1 Stamps NE corner at dusk with red brick at the
    ground floor of its east end, behind the stair under the NE cantilever; 2 a covered porch (Phase I); 3 Exhibition Hall at dusk; 4 the raised view below;
    5 Stamps interior with a skyline view; 6 interior with the John Lewis mural; 7 bowling lanes; 8 Exhibition Hall
    fins. Changed: brick at the Stamps ground floor; interior palette.
20. `aia_4_rgb.jpg`, https://aiaatl.org/wp-content/uploads/2026/06/Georgia-Tech-Campus-Center-4-768x512.jpg.
    Showed: raised dusk view looking south (the Coca-Cola tower on the skyline): Stamps (grey-blue metal) at left,
    Wenn (red brick) at right, both with white flat roofs and light-grey penthouses (two on Wenn, one on Stamps); in
    front the D-shaped fountain, curving concrete walks, granite steps, mulched beds with young trees, lantern posts
    with banners; the campanile is a thin dark line. Changed: roof colour and penthouses; the dusk look of the campanile.
21. `crops/hg_sheet.jpg`, a sheet I made of five GT news interior photos
    https://hg.gatech.edu/sites/default/files/images/IMG_2703.jpg, `IMG_0558.HEIC_.jpg`, `IMG_2704.jpg`,
    `IMG_0506.jpg`, `IMG_2702.jpg` (local `hg_IMG_*.jpg`). Showed: the John Lewis mural with blue booths, an event
    room, a lounge, a billiards room with a royal-blue wall, the WREK radio room with a green wall. Changed: interior
    colours for window glow only.

### Inferred
- Floor-to-floor about 4.8 m and parapet about 1.2 m, so the Wenn parapet is about 15.5 m above the east plaza (+-2 m).
- Stamps parapet height against Wenn's.
- **The Ferst Drive (south) side has no ground photo.** From OSM and the aerial: a walk runs along the Stamps
  south facade at z about 114.5, with steps at x -96..-90; service road way/43390382 leads from Ferst Drive into a
  loading yard between the south facades and the road (about x -125..-100, z 112..135). Assume the Wenn south
  facade is the same brick with ribbon windows and service doors, and the Stamps south facade is the same grey
  ribbed metal with slot windows.
- The Wenn west facade (toward Smithgall) has no photo either; assume the same brick vocabulary.
- Window sizes, the steel stair colour, the roof colour, the concrete column colour.
- The terrace level on the Wenn east side, and the floor levels of the north and west entrances.

### Open questions
- A photo of the Ferst Drive side (south facades and loading yard) would replace the inferred south elevation.
- Should any interior be modelled (mural, bowling lanes, WREK), or only lit windows?

---

### December 2026 accuracy pass (audit against 30 photos, the Esri aerial and the Cooper Carry master plan)
- Wenn roof: the light-grey metal-clad raised volumes over the middle and south (aia4, aerial, master plan) replace
  the two 3 m louvre boxes: a N-S spine x -140.5..-128.5, z 60.5..80, +5 m; a south bar x -153..-118.5, z 80..97.5,
  +3.5 m; a small penthouse x -150..-144, z 56..65, +2.5 m. Plan positions come from the inner edges of each volume's
  L-shaped shadow on the z20 tiles; the roof edges there match the OSM footprints to about 1.5 m, so no lean shift is
  applied. Heights from shadow widths, +-1.5 m. The Stamps penthouse is x -100.5..-80.5, z 87..104, 4 m tall, just
  behind the north parapet (aia4).
- NE corner: the recessed glazing under the band is an L that wraps the corner glass to glass (gtnews). The north leg
  stops at u 33.5 of the north face, where the grade starts to bury it.
- NE terrace: about 2.6 m of glazing over it (gtnews), so its target level is band underside - 2.6 (8.16). The 5 m DEM
  still holds ground up to about 8.4 under it, so the model uses the higher of the two until the DEM is lowered.
  The stair has risers of at most 0.16 m on 0.35 m treads, its foot on the lowest ground across it. Once the recess
  ground is below the terrace, the terrace runs west to the glazing, as in gtnews; until then the recess is mulch.
- Stamps north porch (olin03, uzun1): concrete deck 0.6 m over the plaza along the north face, a handrail flight just
  west of the doors (x -85..-81, where the plaza is level) and another at x -104..-100; risers at most 0.18 m. Stamps
  L1 (FS) is the porch top, about level with Wenn L1. In the photos the doors open at plaza level; the 5 m DEM falls
  1.7 m across the door bay there, so the porch keeps the doors until the plaza is flattened.
- South side (aerial, master plan "above grade cistern"): concrete service yard, a round grey tank about 6.5 m across
  and 5 m tall, a low white loading canopy on the Stamps south wall. Inferred: no ground photo of this side was found.
- Night: the Stamps L1 curtain wall and the loggia back walls are fully lit (aia1, cc_ext1).

## 2. Kessler Campanile

### Identity
- **Kessler Campanile**, built for the 1996 Olympic Games; it was the centrepiece for the athletes of the Olympic
  Village [N22] and the backdrop for NBC's Today Show broadcasts during the Games [OL].
- Artist Richard Hill (UGA graduate); CAD drawings by GT alumnus Vic Williams; structural engineering by GT alumnus
  Jim O'Kon [W][A]. Donor Richard C. Kessler (IE 1968, MS IE 1970; former head of Days Inns); the classes of 1943 and
  1953 funded the plaza [OL][AL][W].
- Nicknames "The Campanile" and "The Shaft" [W]. Its peaks recall Tech Tower, and the peak design was taken into
  GT branding after 1996 [W]. Model the physical tower only; do not use the logo (DESIGN.md).
- Sound: speakers reproduce a carillon chime and can play songs including "Ramblin' Wreck from Georgia Tech". It
  used to play the Westminster Quarters but has been silent since 2009 [W].
- History: amphitheatre and campanile reopened in 2011 after a two-year reconstruction during the CULC works [W];
  plaza, fountain and amphitheatre reconfigured again in 2022 with the Campus Center project [N22].
- OSM node/11698623873 (historic=monument).

### Size
- Height **24.4 m (80 ft)** to the top of the central needle [W][OL][AL].
- Parts, estimated from photos **(inferred)**:
  - Granite base: about 2.5-3 m tall, about 4.3-4.5 m wide at the bottom.
  - Steel collar: about 0.8-1 m tall, about 2 m wide.
  - Louvred shaft: about 17 m tall, tapering from about 1.7 m to about 0.5 m wide.
  - Crown: polished spikes about 2.5-3 m tall, the central needle reaching 24.4 m.
- Base ground 286.4 m (y +2.3). The base sits inside the fountain basin, about 5-6 m in from the west curb.

### Massing and roof (form)
- Square in plan at every height. It is built from **244 stainless steel plates, each rotated slightly** from the
  one below, so it reads as a twisted obelisk that tapers to a pyramidal cap [W].
- The total twist is not documented. The photos show only a subtle spiral **(inferred: start at 20 deg over the
  shaft and compare with c_dsc00762)**.
- Base: a stepped ziggurat of about 13 stacked square slabs of polished granite, each turned slightly like the
  plates, so the base twists too. Names are engraved on the faces ("...AMPANILE", "...C KESSLER..." partly legible
  in c_bottom2007). No text source mentions the granite; it is photo-observed.
- Collar: a brushed stainless band with visible fasteners between base and shaft.
- Shaft: a louvred stack of thin plates with dark gaps, so it reads as horizontal stripes.
- Crown: a cap of polished faceted pieces: a tall central needle with four lower corner spikes, recalling the
  pinnacles of Tech Tower [W].

### Materials and colours
| Element | base | main | top | Notes |
|---|---|---|---|---|
| Granite base, polished, mahogany to mauve-brown | `#574746` | `#7A625E` | `#9A8682` | raw sunlit #766766 (c_dsc00771), #5C534F (c_2017); cleaned toward the brown seen in c_bottom2007 |
| Collar, brushed stainless | `#8A8680` | | | raw #7C7771..#8C847C |
| Shaft, stainless plates (gaps / plate / sunlit edges) | `#2B2C2E` | `#4A4B4D` | `#8D8A84` | the shaded gaps win, so from 20-60 m it reads dark graphite (raw #464645 c_2017, #4B4A48 hg_campanile2022). Use a horizontal stripe texture or normal map, metalness about 0.8, roughness about 0.35 (inferred). |
| Crown, mirror-polished | `#C8CDD2` | | | in photos it reads sky-blue (#5684C1..#6486BE) because it mirrors the sky; use an environment map, not blue paint |

### Openings
None. It is a solid sculpture; the speakers are concealed (location not found).

### Signature features (ranked, read from 20-60 m)
1. Silhouette: a thin, dark, tapering square needle, 24.4 m tall, visible over Tech Green.
2. The crown: bright polished spikes (central needle plus four corners) that flash in the sun.
3. Horizontal louvre stripes with a subtle spiral twist.
4. The stepped, twisted granite base with its steel collar.
5. The fountain at its feet: a zero-entry D-shaped basin with 12 jets (section 3).
6. The amphitheatre: light granite seat steps and grass tiers curving round the west side (section 3).

### Viewpoints
| VP | Where | lat, lon | x, z | Eye | Heading | Distance to tower | Matching photo |
|---|---|---|---|---|---|---|---|
| C-A | Stamps upper floor, north windows, looking north | 33.773918, -84.398195 | -80, 82 | about 9 m above the plaza (floor not confirmed) | 001 | 42.7 m | hg_campanile2022 |
| C-B | Wenn east terrace, top of the amphitheatre, looking east | 33.774253, -84.398540 | -112, 45 | 1.6 m (ground about 290-291 m) | 080 | 33.6 m | c_from_sc_2019 (pre-2022 pool, same framing) |
| C-C | Walk east of the fountain, looking west | 33.774316, -84.397924 | -55, 38 | 1.6 m (ground about 286.2 m) | 267 | 23.9 m | c_bottom2007 (taken lower and closer, at the old pool edge) |

### Night
- Before 2022: the shaft uplit pale silver-white from the base (c_night_wiki); at other times the pool rim and jets
  lit warm orange-gold and the shaft lit red and green by colour LEDs (c_fountain_night_old).
- Since 2022: the 12 jets are LED-lit [N22]. A drone photo shows the basin washed magenta-pink and white (olin09).
  At dusk the shaft reads as a dark line with no strong floodlight (aia_4).
- Game suggestion (not a fact): cool-white uplight on the lower shaft fading upward, the crown catching the sky,
  white jets by default, and gold or navy jets for events.

### Photos viewed (Campanile)
Same folder as above. Wikimedia Commons images were downloaded as the 1280 px thumbnails linked from the file pages.

22. `hg_campanile2022.jpg`, https://hg.gatech.edu/sites/default/files/images/campanile.jpg (image of the Nov 2022
    GT news story [N22]). Showed: raised view north from Stamps in Nov 2022: the new D-shaped basin with blue-grey
    "pixel" pavers and no water yet, light granite seat steps curving round the west side with a stainless
    handrail, a light concrete walk ring, mulched beds with young trees, curving walks, the tower in the west half
    of the basin, Tech Green trees beyond. Changed: the 2022 layout, nearly all fountain and plaza colours, viewpoint C-A.
23. `c_dsc00757.jpg`, https://commons.wikimedia.org/wiki/File:Kessler_Campanile-_Georgia_Institute_of_Technology_-_DSC00757.JPG.
    Showed: winter, before 2022: the whole tower over the old round raised pool (white rim, jets), salmon
    brick-pattern pavers. Changed: overall proportions (base, collar, shaft, crown).
24. `c_dsc00762.jpg`, https://commons.wikimedia.org/wiki/File:Kessler_Campanile_-_Georgia_Institute_of_Technology_-_DSC00762.JPG.
    Showed: winter, a closer full-height view of the louvred shaft and crown, with jets. Changed: taper and crown
    (with crop 33).
25. `c_dsc00765.jpg`, https://commons.wikimedia.org/wiki/File:Kessler_Campanile_-_Georgia_Institute_of_Technology_-_DSC00765.JPG.
    Showed: winter, wide view with the old stone amphitheatre steps and the round pool. Changed: only the note on
    the pre-2022 layout.
26. `c_dsc00771.jpg`, https://commons.wikimedia.org/wiki/File:Kessler_Campanile_-_Georgia_Institute_of_Technology_-_DSC00771.JPG.
    Showed: winter, full view with the base in sun. Changed: base slab count and granite colour (with crop 34).
27. `c_top2007.jpg`, https://commons.wikimedia.org/wiki/File:Kessler_Campanile_Top.jpg. Showed: looking up at the
    crown against cloud: the louvre stripes and the faceted top with spikes. Changed: the crown spike arrangement.
28. `c_bottom2007.jpg`, https://commons.wikimedia.org/wiki/File:Kessler_Campanile_Bottom.jpg. Showed: the base close
    up from the old pool edge, looking west: stacked dark polished granite steps with engraved text, the old stone
    amphitheatre steps and the pre-renovation Wenn behind, reflected in the water. Changed: the base is polished
    granite (no text source says so); viewpoint C-C.
29. `c_2017.jpg`, https://commons.wikimedia.org/wiki/File:Kessler_Campanile,_Georgia_Tech.jpg. Showed: summer 2017:
    the tower over the round pool, lawn and the big oaks of Tech Green. Changed: the shaft reads dark graphite in
    daylight; the spires read sky-blue (mirror).
30. `c_from_sc_2019.jpg`, https://commons.wikimedia.org/wiki/File:Kessler_Campanile_and_fountain.jpg (original file
    from upload.wikimedia.org). Showed: 2019, from the Student Center side looking east: steps with a stainless
    handrail down to the round pool, the tower, Tech Green trees. Changed: viewpoint C-B framing.
31. `c_night_wiki.jpg`, https://commons.wikimedia.org/wiki/File:Kessler_Campanile.jpg. Showed: night, before 2022:
    the shaft uplit pale silver from the base, jets lit pink and white. Changed: the night look.
32. `c_fountain_night_old.jpg`, https://commons.wikimedia.org/wiki/File:Fountain_@_Night.JPG. Showed: night, before
    2022: the pool rim and jets lit orange-gold, the shaft lit red and green. Changed: the colour-LED history.
33. `crops/dsc00762_top.jpg`, my crop of photo 24 at the crown. Showed: the central needle with four lower corner
    spikes. Changed: the crown model.
34. `crops/dsc00771_base.jpg`, my crop of photo 26 at the base. Showed: about 13 stepped, slightly rotated granite
    slabs and the brushed steel collar with fasteners. Changed: the base and collar model.

### Inferred
- Part heights and widths (base, collar, shaft, crown) and the total twist.
- The base material (granite) comes from photos only.
- The zero-entry side is the flat east side along the walkway (hg_campanile2022 shows the pavers running flush
  toward the walk there; the news story does not say which side).
- The night lighting of the shaft since 2022 (beyond the LED-lit jets).
- Water colour and depth look (section 3).

### Open questions
- Night look since 2022: is the shaft still uplit, and in what colour? A current night photo would settle it.
- Default state of the fountain: full (6-8 in of water) or drained for tradition events?

---

## 3. Campanile plaza, fountain and amphitheatre (2022 layout)

Sources: [N22], OLIN photos, OSM, the z20 and z19 aerial (plan only), hg_campanile2022, olin09, aia_4.

- **Basin.** A D-shape: a circle with centre (x -72.5, z 34.5) and radius about 13.3 m, fitted to the curb in the
  aerial, cut off on the east by the NNW-SSE walkway (flat side near x -59). The tower stands in the west half,
  about 8 m from the circle centre and 5-6 m in from the west curb.
- **Zero-entry.** On one side the paving runs down into the water, which rises gradually to 6-8 in (15-20 cm). The
  fountain is a place to walk barefoot and cool off, and operators can drain it for events, because this space has
  long hosted campus traditions [N22]. In the Nov 2022 photo it is still dry.
- **Pavers.** Square "pixel" mix of blue-greys `#6F7882` / `#939CA6` / `#B3BBC3` (raw #959FA9); light granite curb
  `#CACDCF`. With water, show the paver pattern through shallow clear water lightly tinted toward DESIGN water
  `#4C7F95` (inferred).
- **Jets.** 12, LED-lit [N22]; OSM fountain=splash_pad nodes 13327002639-13327002650. They form two radial bands,
  each two lines of three jets, 6.3-9.9 m from the tower:
  - NNE band (bearing 7-47 deg from the tower): (-77.8, 29.9) (-76.4, 31.9) (-75.8, 30.1) (-75.3, 34.1) (-74.8, 32.4) (-73.5, 34.2)
  - E band (bearing 76-115 deg): (-72.4, 39.3) (-71.9, 37.6) (-71.2, 41.5) (-70.6, 39.6) (-70.0, 43.5) (-69.3, 41.9)
- **Seat steps.** Three tiers of light granite blocks curving round the west side of the basin, tops `#C5CCD3`, faces
  `#CBCBC9`, with a stainless handrail; between curb and steps a light concrete walk ring `#D4D7D8` (hg_campanile2022).
- **Amphitheatre.** Wider grass tiers and gentler grading since 2022 [N22]; Wikipedia gives 300 seats [W].
  Grass (OSM way/1453498883) fills the bowl from the seat steps out to about 34 m west of the basin centre, rising
  toward the Wenn terrace. Low stone retaining walls (OSM barrier=retaining_wall, height 0.5) hold the tiers:
  ways 1453498871 and 1453498874 at about 27 m and 34 m to the west; 1453498872, 1453498873 and 1453498875 at
  about 27, 30 and 41 m to the south-west. Ground rises from 286.4 m at the base to about 290.2 m 25 m west (DEM).
- **Around it.** Mulched planting beds (`#795C4A`) with young trees, OSM natural=wood patches to the north and west,
  curving concrete walks, granite steps, black lantern posts with GT banners (aia_4).
- **Before 2022** (for reading older photos): a round raised pool with a white concrete rim and a stepped ring,
  salmon and tan brick-pattern pavers, and stone amphitheatre steps (c_dsc00757, c_dsc00765, c_dsc00771, c_2017).
- **Game hooks (suggestions, not facts).** The plaza is the traditional gathering place and the fountain can be
  drained for events, so it suits a rally point for Nav vs Willage rounds. The campanile chime and the fight song
  could mark the start and end of a round.

## 4. Plaza and streets around the Student Center

- **Paving.** Light concrete in large rectangles `#A9A49D` / `#C2BEB8` / `#D3CFC8` (raw #BAB4B3, #BBBBBA), crossed by
  thin red brick bands `#955C49` / `#B0705A` / `#C48A6E` (raw #B17D65).
- **Seat walls.** Rough granite blocks with smooth tops `#78716B` / `#948E88` / `#ADA8A2` (raw #8B837D, #94908C).
- **Patios.** Dark gravel `#6E6E74` with white umbrellas and dark metal chairs. OSM outdoor_seating areas:
  x -60..-47, z 77..94 (east of Stamps); x -112.7..-100.8, z 42.5..59.7 and x -96.9..-88.0, z 60.1..65.2 (below the
  Wenn terrace). [UC] also lists a fireplace lounge and terraced seating at the foot of Stamps.
- **Lamp posts.** Black lantern-head posts, some with GT banner arms (about 4 m tall, inferred).
- **Other.** Bicycle parking east of Stamps (x -61..-49, z 96..112); drinking-water tap at (-60.7, 111.0); east-west
  walk at z 72 from the main doors toward Tech Walkway (OSM way/370316383).
- **Ferst Drive.** Ferst Drive NW runs WNW-ESE south of the building: (-177.6, 139.6) to (-97.7, 154.9) to
  (-53.9, 166.1) (OSM ways 525768628 and 314113138), with a sidewalk on its north side and a cycleway at
  z 140-146 east of x -96. "Student Center" bus stops at about (-176, 147) and (-166, 132), with shelters.

## 5. Context: the Reck Garage (cross-reference for landmark 8)

The "new building that houses the rambling wreck" is the **Reck Garage**, south-east of Stamps: OSM way/1280334945
(building, 1 level), x -66.5..-50.5, z 128.8..138.4 (about 16 x 9.6 m), ground about 289.9 m. Unveiled by early
March 2023, next to the Student Center [RG]. Designed by Square Foot Studio, built by Gilbane [GB]. A
nearly all-glass pavilion with showroom lighting and a rooftop solar array [NC]: thirty 400 W panels [GB]. Glass
doors at both ends so the Wreck (1930 Ford Model A Sport Coupe, mascot since 1961) can drive through; a lift, a
display turntable, a tool bench and an outdoor wash station [GB][RG]. In rd_reck_02 it is a glass box under a thin
white overhanging flat roof, on concrete paving with red brick bands. Height about 4.5-5 m (inferred). Detailed
research belongs to landmark 8.

## 6. Other images viewed

Same folder as above.

35. `aerial/mosaic_overlay.jpg`: my mosaic of Esri World Imagery z19 tiles x 139228-139231, y 209831-209833
    (https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/{y}/{x}, saved as
    `aerial/t_{x}_{y}.jpg`) with the OSM outlines drawn on. Showed: the building, plaza and basin from above.
    Changed: confirmed the OSM outline includes the 2022 Stamps addition; located the basin.
36. `aerial/z20_campanile_grid.jpg`: Esri z20 tiles x 278459-278461, y 419664-419665 (same service, level 20) with a
    local-metre grid. Showed: the tower base, its shadow and the basin curb. Changed: base position (-79.5, 38.8),
    the basin circle fit, the D-cut along the walkway.
37. `aerial/z19_campanile_grid.jpg`: z19 crop over the plaza and amphitheatre with a grid. Changed: amphitheatre and
    walk geometry.
38. `aerial/z19_sc_north.jpg`: z19 crop over Wenn with a grid. Changed: white roof, penthouse positions, the terrace
    strip on the east side.
39. `aerial/z19_sc_south.jpg`: z19 crop over Stamps, the yard and Ferst Drive. Changed: the Stamps penthouse and
    L-shaped solar arrays, the loading yard, the Reck Garage position.
40. `crops/sample_gtnews.jpg`: photo 1 with my colour-sample boxes drawn on. Changed: confirmed the boxes sat on brick,
    band and granite.
41. `crops/sample_hg.jpg`: photo 22 with my first sample boxes. They were misplaced (wrong scale). Changed: those
    numbers were discarded.
42. `crops/sample_hg2.jpg`: photo 22 with corrected boxes. Changed: the fountain, seat step, walk, curb and mulch colours.
43. `rd_reck_02.jpg`,
    https://i0.wp.com/roughdraftatlanta.com/wp-content/uploads/2024/07/SFS_RamblinReckGarage-02-Photo-by-Garey-Gomez.jpg?resize=1024%2C682&ssl=1.
    Showed: the Reck Garage exterior (glass box, thin white roof, the Wreck inside, paving with brick bands).
    Changed: the cross-reference in section 5.
44. `rd_reck_04.jpg`, same URL pattern with `-04-`. Showed: the garage interior with the Wreck, a service pit,
    cabinets and glass walls. Changed: nothing for this brief.
45. `rd_reck_05.jpg`, same URL pattern with `-05-`. Showed: the Wreck on the lift, wall displays. Changed: nothing
    for this brief.
46. `crops/review_sc.jpg`: a sheet I made in this pass of 16 photos already listed (olin03/05/08/09, uzun1-3,
    newcomb_ext, cc_ext1, cc_arch1/2/4, cc_night1/2, rd_reck_04/05), to re-check my notes. Changed: the wording of
    this list only.
47. `crops/review_camp.jpg`: the same for 16 photos already listed (the Commons set, hg_campanile2022, gtnews, olin01,
    olin02, olin04, rd_reck_02). Changed: the wording of this list only.
48. `crops/wenn_east_entry.jpg`: 2x crops of uzun1 and olin03 at the Wenn main east doors. Changed: confirmed the
    three-level door composition and the sign band.

In this pass I also re-opened `crops/aia_sheet.jpg`, `crops/hg_sheet.jpg`, `aia_4_rgb.jpg` and `gtnews_jlsc_ext.jpg`
(already counted above). Not opened, so not described: olin06, olin07, the Cooper Carry master-plan image, the
Reck Garage images 034 and 001 from GT, and Gilbane's Reck-Garage-020. Total downloaded: about 17.9 MB of images
and 2.1 MB of pages.

## Sources

- [W] Wikipedia, Kessler Campanile: https://en.wikipedia.org/wiki/Kessler_Campanile
- [A] Georgia Tech Arts, public art, Kessler Campanile: https://arts.gatech.edu/public-art/kessler-campanile
- [N22] GT news, "Improvements to Kessler Campanile energize core campus", 16 Nov 2022:
  https://www.gatech.edu/news/2022/11/16/improvements-kessler-campanile-energize-core-campus
  (text read from https://tlwarc.hg.gatech.edu/node/663262/xml)
- [OL] GT news, Georgia Tech's Olympic legacy: https://news.gatech.edu/features/2016/07/georgia-techs-olympic-legacy
- [AL] GT Alumni, Our Olympic legacy: https://www.gtalumni.org/news/2016/our-olympic-legacy.html
- [NS] GT news, new Student Center, 31 Aug 2022:
  https://news.gatech.edu/news/2022/08/31/new-georgia-tech-student-center-place-students-reset-restore-and-refuel
- [NC] GT news, what's happening in campus construction, 22 Aug 2022:
  https://news.gatech.edu/news/2022/08/22/whats-happening-campus-construction
- [CC] Cooper Carry, Georgia Tech Campus Center: https://www.coopercarry.com/projects/georgia-tech-campus-center/
- [UC] Uzun+Case, Georgia Tech Campus Center Phase II: https://uzuncase.com/stories/georgia-tech-campus-center-phase-ii/
- [NB] Newcomb & Boyd, John Lewis Student Center:
  https://www.newcomb-boyd.com/project/georgia-institute-of-technology-john-lewis-student-center-expansion-and-renovation/
- [OS] OLIN, Georgia Tech: https://theolinstudio.com/projects/georgia-tech/
- [AIA] AIA Atlanta design award: https://aiaatl.org/design-award/georgia-tech-campus-center/
- [RG] GT news, Reck Garage, 9 Mar 2023: https://tlwarc.hg.gatech.edu/node/666560/xml
- [GB] Gilbane, Reck Garage:
  https://www.gilbaneco.com/about/whats-new/news/gilbane-completes-georgia-techs-reck-garage-serving-as-home-to-the-institutes-iconic-mascot/
- Rough Draft Atlanta, Reck Garage (photos 43-45):
  https://roughdraftatlanta.com/2024/07/07/perspectives-in-architecture-georgia-techs-ramblin-reck-showcased-in-net-zero-garage/
- GT news interior photos (photo 21): https://hg.gatech.edu/node/660756/xml and https://hg.gatech.edu/node/640694/xml
- OSM: API 0.6 map, bbox -84.4000,33.7728,-84.3970,33.7754, and 2 Nominatim lookups. Map data (c) OpenStreetMap
  contributors, ODbL.
- Elevation: project tiles `data/raw/tiles/15_*.png` (AWS Terrain Tiles, terrarium).
- Imagery: Esri World Imagery tiles (plan and heights only).
