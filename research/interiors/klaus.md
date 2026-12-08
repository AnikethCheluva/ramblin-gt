## Klaus Advanced Computing Building: inside

OSM w42706123, anchor (112, -270). Local coordinates: x = (lon + 84.39733) * 92530.6, z = -(lat - 33.77466) * 110574; +x east, +z south. Exterior geometry and datums are in `research/klaus_ece.md` and `src/landmarks/klaus.js`; this file only adds the inside.

Photo folder (not in the project): `scratchpad/refs/interiors/klaus/` (see "Photos viewed").

---

### Entrances

**How students arrive.** Most students come from Ferst Drive on the east. They climb the Progress Pride "rainbow stairs" (36 risers, already modelled in `klaus.js`) west through the portal under the sign band "KLAUS ADVANCED COMPUTING BUILDING". The stairs end in the open-air east-west walkway that passes through the middle of the building (portal axis z ≈ -253.45, walkway between z ≈ -248.1 and -258.8, x 99 to 143). This walkway is outdoors and has a red-brick paver floor near the doors. Two entrances face each other across it.

1. **Main door: Research Wing / Atrium entrance.** This is the door students use most. Sources: lpsummer25 says "main entrance on your right" (the Research Wing); CRNCH says "courtyard entrance to the Klaus Atrium (doors labeled Research Wing)".
   - Position: projecting glazed bay, x 71.1 to 80.2. The door line is on the south face at z ≈ -258.7, so the centre is about **(75.6, -258.7)**. It faces **south**, onto the walkway and courtyard. From the top of the rainbow stairs you walk west about 45 m and the doors are on your right.
   - Door type: four single full-glass doors in white aluminium frames, side by side, with LEED decals. Above them is a white louvered metal canopy about 1 m deep. Paired white vertical fins rise the full height of the bay on both sides.
   - Sign: white panel on the canopy fascia, dark letters. Small first line "KLAUS ADVANCED COMPUTING BUILDING", large letter-spaced second line "RESEARCH WING".
   - Vestibule: yes. The cc.gatech atrium plan shows a vestibule about 9 x 5 m with a walk-off grille, two big round columns and two sets of doors (outer and inner). The inner doors open north into the SW corner of the atrium.
   - Forecourt: red-brick pavers, `#9C5B45`.
2. **Classroom Wing entrance.** At the NW corner of the south (classroom) wing, about **(99, -246)**, facing **west** beside the walkway. Three glass doors plus one fixed glazed panel, a louvered canopy, and the sign "KLAUS ADVANCED COMPUTING BUILDING / CLASSROOM WING". Inside you can see a stair. Outside are a lamp post, wave-shaped bike racks and a concrete apron. It leads to 1443, 1447 and 1456.
3. **Atrium south storefront.** The atrium's south glass wall (z ≈ -264, x 80 to 105) has three "Exit Only" doors. They are not used to enter.
4. **Parking deck / Ferst Drive side.** CRNCH 2026 shows a "parking lot entrance" on the north part of the east facade, by the deck (534 to 550 cars). It is a secondary entrance.
5. **Binary Bridge (L3).** The Cooley Binary Bridge from CCB lands at about (62.8, -267.9) on the west face at level 3. This is how people arrive from the College of Computing Building.
6. **Side Entrance (west).** The atrium plan labels a "Side Entrance" on the west side, next to "To Catering Kitchen". Its exact position is not confirmed. It is inferred to be on the west face near x 63 to 67.

Level datums from `klaus.js`: courtyard y -0.2, L1 floor y 2.0, bridge deck y 7.2, atrium roof y 14.8. **Open:** photos show the Research Wing doors at walkway grade, so 2.2 m between the courtyard and L1 is too much at this door. Either the walkway rises toward the doors or L1 is lower. Check this before modelling the threshold.

---

### Plan

**Entry level (L1) public spaces**
- **Klaus Atrium (room 1101).** This is the building's living room. It is about 25 m E-W (x 80 to 105) by about 26 m N-S (z -264 to about -290) and three storeys tall. The clear height is about 12.5 to 13 m, from L1 y 2.0 to the roof at y 14.8. The edges are irregular: the south edge follows the stepped OSM face, and the NW edge runs on a diagonal parallel to the NW facade. Event capacity is 277 standing or 100 seated.
- **Research Wing vestibule.** About 9 x 5 m, 3.5 m ceiling (inferred). It sits between the walkway and the SW corner of the atrium.
- **Rooms 1116 East / West.** Two 100-seat rooms with a movable wall between them. Their doors are in the NW diagonal wall of the atrium.
- **Room 1123.** Opens off the atrium (purpose not confirmed; seminar or meeting room, inferred).
- **Mailroom recess and wood double doors.** These are under the big atrium sign on the north/NW side.
- **Doors** marked "To Restrooms, Labs and Offices" (NW), "Side Entrance" and "To Catering Kitchen" (west).
- **Classroom wing ground floor** (south of the walkway, reached through its own door): **1443**, the 200 to 210-seat auditorium, plus **1447** (75 seats), **1456** (100 seats), restrooms, and a stair and elevator. There is no indoor link to the atrium on L1 that I could confirm. You cross the open-air walkway.

**Famous spaces on other levels**
- **"Cinderella staircase"** (L1 to L2). Wide frosted sea-green glass treads along the NW wall of the atrium. It rises toward the NE.
- **White L2 to L3 stair** above it, ending at a projecting L3 balcony on a white round column.
- **L2 and L3 galleries** on the south and east sides, open to the atrium, with stainless mesh guards. On the L2 landing there is a study lounge with maroon carpet.
- **L3 Binary Bridge door** on the west side.
- **Classroom wing L2:** 2443 (100 seats), 2447, 2456. These are tiered rooms the same as 1443.
- The Compiler (2006) mentions a "commons area" and study lounges on L2 and L3. I found no photos of them.

**How the spaces connect.** Walkway → Research Wing vestibule (heading north) → SW corner of the atrium. From there, the Cinderella stair runs up the NW diagonal wall to L2, and the white stair continues to L3. The galleries ring the void. The L3 west door leads to the Binary Bridge, then CCB. The classroom wing is separate, through its own west door off the walkway.

**ASCII plan, entry level (north up, about 5 m per character column, not exact)**

```
            N
            ^           z
  x: 60    70    80    90    100   110   120   130   140
     |     |     |     |     |     |     |     |     |
-300 .   . NW face (diagonal, toward (103.9,-317.9))
-290 +--+  \ 1116E/W 1123  "To Restrooms, Labs, Offices"
     |W |   \  [Cinderella stair rises NE along this wall]
-280 |side   \ ________________________________
     |ent|    |                                 |   offices / labs
-275 +--+ kit |      KLAUS ATRIUM  #1101         |   (fan block)
     | Bridge>|   cafe tables     pixel-mosaic   ) east curved wall
-268 | L3 *   |   o  o  o          wall          )
-264 +--------+===|=====|=====|=========+  <- south glass, 3 "Exit Only"
     |  vestib|   col   col   col       |
-258.7 +[DOOR]+-------------------------+---------+  portal
     |  ^^^^  |  MAIN = Research Wing doors face S |  |
-253.5 .. open-air walkway (brick pavers) ........  <== RAINBOW STAIRS (up W)
     |                         +--[CW door faces W] |  |
-248 |                         | Classroom wing      +--+
-240 |                         | 1443 aud. (curved    |
-230 |                         |  back wall on E arc) |
     |                         | 1447  1456  wc  stair|
```

`[DOOR]` = main door at about (75.6, -258.7), facing south. `*` = Binary Bridge landing (L3, not L1). The atrium edges follow the OSM ring; the room positions inside are approximate.

---

### The walkable set (ranked by how much students recognise them)

#### 1. Klaus Atrium (1101): the big room
- **Size:** about 25 x 26 m, clear height about 12.5 to 13 m (three storeys). The L1 floor-to-floor height under the galleries is about 4.5 m (inferred).
- **Floor:** polished cream/beige terrazzo `#D9CFBD`, with darker grey terrazzo bands `#8E8C88` and dark-grey carpet insets under seating areas `#4A4D52`. It reflects light strongly in photos.
- **Walls:**
  - East: curved "pixel mosaic" wall of square panels about 1.2 m on a side, in a random checker of white `#EDEDEA`, light grey `#C9C8C3`, greige `#BDB5A6`, taupe `#A69C8E` and dark grey `#6E7074`. It has small punched interior windows and tall white pilasters `#F2F2EE`.
  - North/NW: white painted drywall `#F2F2EE`, and a white soffit band carrying the sign.
  - Doors: cherry/maple wood double doors `#A0673F`.
- **Ceiling:** white acoustic tile and painted steel at the roof. The underside of each gallery is a white soffit with recessed downlights.
- **Windows and light:** the south wall is the light source. L1 has a clear storefront `#3E4F5C` between three big round white columns (about 0.6 m diameter). L2 and L3 have pale aqua glass `#A9C9C4` with horizontal white louvers outside. The galleries cast striped shadows on the floor in the afternoon. On a sunny day it is bright and even, never dark.
- **Furniture:** round café tables with royal-blue chairs `#2E4FA3` (P+W photo). High bar tables with blue-grey stools `#6C7A8C` (2007). Freestanding poster easels during events. During the career fair, booth tables with coloured skirts fill the whole floor.
- **Signage (exact text):** brushed-metal serif letters on the white soffit, two lines: "CHRISTOPHER W. KLAUS" / "ADVANCED COMPUTING BUILDING". Door labels: "Exit Only" (south storefront), "To Restrooms, Labs and Offices", "Side Entrance", "To Catering Kitchen" (wording from the cc.gatech plan; the physical signs were not seen in a photo).
- **What people do:** walk through to labs and the bridge, study at café tables, attend the ECE Career Fair and GT Computing Career Fair, hackathons (HackGT 11 in 2024, Ramblin' Hacks 2026), poster sessions and receptions. The 2006 opening gala had a jazz band on a stage and round banquet tables here.

#### 2. The Cinderella staircase (L1 to L2)
- **Size:** about 2.5 to 3 m wide, about 11 m of run (about 24 risers at 0.18 m, inferred from about 4.5 m floor-to-floor), along the NW wall and rising toward the NE.
- **Materials:** frosted pale sea-green glass treads `#B9D6CC`, slightly translucent with a lit edge. Clear glass balustrades with stainless round handrails `#B8BCC0`, plus a centre handrail. White steel stringers `#F2F2EE`.
- **Light:** daylight from the south glass. Treads glow green-white.
- **Above:** a white L2 to L3 stair with white solid guards rises to the projecting L3 balcony, held by one white round column.
- **What people do:** the main vertical route. At the 2006 gala, guests in black tie walked down it. It is the photo staircase.

#### 3. Research Wing entrance and vestibule
- **Size:** bay about 9 m wide, vestibule about 9 x 5 m, about 3.5 m ceiling (inferred).
- **Outside:** brick pavers `#9C5B45`, four glass doors in white frames `#F2F2EE`, white louvered canopy, white fins, sign panel "KLAUS ADVANCED COMPUTING BUILDING / RESEARCH WING".
- **Inside:** walk-off grille (dark grey `#3A3C3F`), terrazzo, two big round white columns, second set of glass doors.
- **What people do:** enter, wait for friends, leave bikes at the racks outside.

#### 4. Auditorium 1443 (classroom wing)
- **Size:** about 20 m wide x 18 m deep (inferred from 200 to 210 seats); ceiling 4.5 m at the back to 6 m at the front (inferred).
- **Floor:** stepped tiers with charcoal patterned carpet `#3E4045`.
- **Walls:** checker acoustic panels `#6E7378`, `#B5B5B3`, `#59667A`. The back wall is curved and follows the east arc of the building, with three white round columns set into it.
- **Ceiling:** white acoustic tile with long linear lights and three ceiling projectors.
- **Furniture:** raked fixed seats in grey fabric `#8A8C90` with maple end panels `#D9B27C`, and a curved maple front table.
- **Signage:** screens show "KLAUS 1456" in the 1456 photo. Room numbers are on small plaques (text not read).
- **What people do:** large CS and ECE lectures, info sessions, club general meetings.

#### 5. Tiered classrooms 1447 / 1456 / 2443 / 2447 / 2456
- **Size:** 2443 is about 18 x 14 m with about a 3.6 m ceiling. 1456 is about 15 x 12 m (inferred).
- **Materials:** long curved maple-laminate tables `#D9B27C` on black perforated modesty panels `#1E1F22` with pop-up power and data boxes. Black mesh task chairs. Checker wall panels in white and sage/taupe (`#E8E6E1`, `#B7B39E`). White round columns built into the walls. Grey-blue carpet `#5A6170`.
- **Light:** fluorescent lay-in troffers. Some rooms have windows with blinds.
- **What people do:** recitations and lectures. The Nique 2014 photo shows a club meeting with popcorn bowls on a side table.

#### 6. L2 study lounge and galleries
- **Size:** galleries about 3 m deep. The lounge at the top of the stair is about 8 x 6 m (inferred).
- **Materials:** maroon carpet `#6B2E35` in the lounge, terrazzo on the gallery walkways (inferred), perforated stainless mesh guards `#A9ADB1` with a maple cap rail `#C99A5E`.
- **What people do:** study with a view down into the atrium, and watch events from above.

---

### Signature details (ranked)

1. **Green glass "Cinderella" stair** climbing the NW wall, with the white L3 stair and the column-held balcony above it.
2. **The pixel-mosaic east wall**: a random grey/taupe/white square checker at three-storey scale.
3. **Brushed-metal serif sign** "CHRISTOPHER W. KLAUS / ADVANCED COMPUTING BUILDING" on the white soffit above the wood doors.
4. **Rainbow stairs view**: from inside the vestibule and the walkway you look back east at the Progress Pride stairs.
5. **Cream terrazzo with grey bands**, polished like a mirror, with three big round white columns along the south glass.
6. **Stainless mesh gallery guards with a maple cap rail**, stacked on L2 and L3.
7. **The Binary Bridge door at L3**, with 1s and 0s on the bridge (the opening ceremony used binary banners).
8. **Blue café chairs** scattered on the terrazzo.

---

### Mood

Bright, clean and corporate-tech: a 2006 LEED building that still looks new. White, grey and pale green with warm maple accents. It feels quiet and echoing in the afternoon, with the sound of rolling backpacks on terrazzo. During a career fair it is loud and packed shoulder to shoulder, with booths in Tech Gold and navy. Daylight comes from the south glass; there is no dark corner.

---

### Gameplay hooks

- **Career Fair mode:** fill the atrium with booth tables and NPC recruiters; hand out resumes for points.
- **Hackathon night:** HackGT-style, with laptops on café tables, pizza boxes and a 24-hour clock on the HUD.
- **Cinderella stair:** leave something (a shoe?) on the green glass stair as a George P. Burdell easter egg.
- **"The Accountant" set:** the movie was filmed here in March 2015 (Ferst Drive stair, atrium, Binary Bridge). Add a hidden film clapperboard.
- **Rainbow stairs to bridge run:** a timed route from Ferst Drive up the rainbow stairs, through the atrium, up the stairs, across the Binary Bridge to CCB.
- **"Reclaim Klaus":** a 2014 student campaign about room reservations. Use it as a flavour poster on an easel.
- **Nav vs Willage:** the atrium is a natural capture zone, with three entrances to defend (vestibule, side, bridge).
- **Lecture in 1443:** sit down and the screen shows a fake "CS 1331" slide; Tech Scan label.

---

### Photos viewed

All local paths are under `/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/interiors/klaus/`. Where the exact image URL was not recorded, the source page is given instead.

| # | File | Source | What it showed | Photographer position / view |
|---|---|---|---|---|
| 1 | cc_klausatrium_lg.jpg | GT College of Computing event-space page for the Klaus Atrium (cc.gatech.edu, "Klaus event spaces") | Floor plan of Atrium 1101: vestibule, 3 round columns, "Exit Only" doors, 1116 E/W, 1123, "Side Entrance", "To Catering Kitchen", "To Restrooms, Labs and Offices", capacity | Plan, not a photo |
| 2 | cc_klaus_1116e_layout.jpg | https://prod-cc.cc.gatech.edu/klaus-event-spaces-klaus-1116-ew | Layout of 1116 East/West, 100 seats, movable wall | Plan |
| 3 | cc_fl_pl_1443.jpg | cc.gatech event-space page for 1443 | Floor plan of 1443 auditorium with curved back wall | Plan |
| 4 | precond24_floorplan.png | https://math.emory.edu/~yxi26/Precond24/static/images/floorplan.png | Hand sketch of Klaus L1 (rotated 180 degrees): atrium, classroom wing, 1443/1447/1456, entrances | Sketch |
| 5 | pw_A2_sheet2.jpg | Perkins+Will Klaus project page (sheet image) | Atrium interior photo plus drawings | Sheet |
| 6 | crop_pw_atrium.jpg | crop of #5 | Atrium from L3: green glass stair at left, pixel-mosaic wall, mesh-guard galleries, terrazzo, blue café chairs, striped sun from the south | At the L3 gallery/balcony on the north side, looking down and SE |
| 7 | pw_A1_sheet1.jpg | Perkins+Will Klaus project page | Exterior and drawings sheet | Sheet |
| 8 | compiler06_1.jpg | https://sites.cc.gatech.edu/compiler/images/1.jpg | Exterior at dusk: glass fins and bridge, lit interior | From Ferst Drive area, looking W/NW |
| 9 | compiler06_4495.jpg | https://sites.cc.gatech.edu/compiler/images/4495.jpg | Dedication: speakers at a podium under a tent | Outdoors, facing the podium |
| 10 | compiler06_4522.jpg | https://sites.cc.gatech.edu/compiler/images/4522.jpg | Officials holding 0/1 binary banners (ribbon-cutting) in front of glass doors | Facing the entrance glass |
| 11 | compiler06_4699.jpg | https://sites.cc.gatech.edu/compiler/images/4699.jpg | Easel sign: orange disc "7", "Research Lab", text panel; grey carpet, glass wall | Inside a corridor, facing the easel |
| 12 | compiler06_4780.jpg | https://sites.cc.gatech.edu/compiler/images/4780.jpg | Guests walking down the green glass "Cinderella" stair, glass guards, steel rails, white column, grey carpet at the landing | At the stair foot on L1, looking up |
| 13 | compiler06_gala1.jpg | https://sites.cc.gatech.edu/compiler/images/gala1.jpg | Jazz band on a black stage, dancers on terrazzo | On the atrium floor, facing the stage |
| 14 | compiler06_gala2.jpg | https://sites.cc.gatech.edu/compiler/images/gala2.jpg | Round banquet tables on terrazzo with grey bands | From a gallery, looking down |
| 15 | compiler06_gala3.jpg | https://sites.cc.gatech.edu/compiler/images/gala3.jpg | Close-up of catering hors d'oeuvres | Close-up, no architecture |
| 16 | compiler06_gala4.jpg | https://sites.cc.gatech.edu/compiler/images/gala4.jpg | Crowded reception, white columns | On the atrium floor |
| 17 | c_klausinside.jpg | https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Klausinside.jpg/1280px-Klausinside.jpg | Atrium L1 north side: mosaic wall, stair, mesh galleries, "CHRISTOPHER W. KLAUS / ADVANCED COMPUTING BUILDING" sign, wood doors, bar tables with blue-grey stools, polished terrazzo | Near the south glass, looking N |
| 18 | c_klauslecture.jpg | https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Klauslecture.jpg/1280px-Klauslecture.jpg | Tiered classroom: long maple tables on black panels, checker wall panels | At the side of a front row, looking diagonally across |
| 19 | c_deskamenities.jpg | https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/Deskamenities.jpg/960px-Deskamenities.jpg | Close-up of a maple desk with a pop-up power/data box and a black mesh chair | Seated, looking down at the desk |
| 20 | precond24_research.jpg | Precond24 workshop site (math.emory.edu/~yxi26/Precond24), file mislabelled | Actually the **Classroom Wing** door: "CLASSROOM WING" sign, 3 glass doors, canopy, lamp post, wave bike racks, concrete apron | In the walkway, looking E/SE at the west-facing door |
| 21 | precond24_class.jpg | same site, file mislabelled | Actually the **Research Wing** door: "RESEARCH WING" sign, 4 glass doors, louvered canopy, white fins, brick pavers | In the walkway, looking N/NW at the south-facing bay |
| 22 | crnch_2026_image1.jpg | https://crnch.gatech.edu/files/2026/01/image-1.jpg | Exterior: Research Wing glass bay with white fins, courtyard lawn, fall trees | From the courtyard, looking N/NW |
| 23 | crnch_2026_image2.png | https://crnch.gatech.edu/files/2026/01/image-2-1024x451.png | Two panels captioned "(rainbow stairs)" and "(parking lot entrance)" | Left: Ferst Drive looking W at the portal; right: east side near the deck |
| 24 | crnch_2026_klaus_image.jpg | https://crnch.gatech.edu/files/2026/01/klaus-image-1024x768.jpg | Research Wing door and sign close-up, brick pavers | In the walkway, looking NW |
| 25 | precond24_floor.jpg | Precond24 workshop site | Rainbow stairs and portal from the east plaza, sign band | On the Ferst Drive plaza, looking W |
| 26 | sc_1443_D.jpg | https://www.studentcenter.gatech.edu/sites/default/files/classroom_images/D1443_Klaus%20-%20Copy2.jpeg | 1443: grey raked seats, maple ends, curved front table, checker panels, 3 projectors, charcoal carpet | At the front side, looking back and up the rake |
| 27 | sc_2443_D.jpg | https://www.studentcenter.gatech.edu/sites/default/files/classroom_images/D2443_Klaus.jpg | 2443: curved maple tables, mesh chairs, checker wall | At the side front, looking diagonally back |
| 28 | sc_2443_B.jpg | https://www.studentcenter.gatech.edu/sites/default/files/classroom_images/B2443_Klaus.jpg | 2443 from the back: rows of tables, front whiteboards, screens | From the back row, looking toward the front |
| 29 | av_1456.jpg | https://avservices.gatech.edu/media/thumbnails/room/977/1/ce47edd3ef1cd9bf64bd46332e92773fa946acb5f5002f3834ddaceedba969d0/room/image_SoRGEK0.jpg.640x480_q95ss0_crop-smart_progressive_resample-LANCZOS.jpg | 1456: two screens reading "KLAUS 1456", tiered maple tables, warm lighting | From the back, looking toward the front |
| 30 | nique_2014-09-09_c7d_JohnNakano_Klaus_2_Online_Edit.jpg | https://media.nique.net/2014/09/2014-09-09_c7d_JohnNakano_Klaus_2_Online_Edit.jpg | Exterior courtyard view of the glass fins and lawn | From the courtyard lawn, looking N |
| 31 | nique_IMG_7474_Online_Edit.jpg | https://media.nique.net/2014/09/IMG_7474_Online_Edit.jpg | Tiered classroom during a club meeting, popcorn bowls, student at a side table | At the room side, looking across |
| 32 | nique_Klaus_Online_Edit.jpg | https://media.nique.net/2014/09/Klaus_Online_Edit.jpg | Same courtyard exterior as #30 (variant) | Same as #30 |
| 33 | nique_klaus.jpg | https://media.nique.net/2014/09/klaus.jpg | Exterior monument sign "Klaus Advanced Computing Building / College of Computing / Electrical and Computer Engineering", curved glass facade | Low angle at the sign, looking NE |
| 34 | ece_cf_fall2024_klaus_atrium.jpg | https://ece.gatech.edu/sites/default/files/styles/gtcoe_wide/public/2024-11/Wide_DSC04005.jpg | ECE Career Fair Fall 2024 filling the atrium: booths, balloons, crowd | From the L2 gallery, looking down |
| 35 | ece_cf_collage.png | https://ece.gatech.edu/sites/default/files/styles/gtcoe_wide/public/2025-10/ECE%20Career%20Fair%203%20photo%20collage.png | Collage: students at booths, white columns, "JOIN US" banner | Floor level, various |
| 36 | ece_cf_banner.jpg | https://ece.gatech.edu/sites/default/files/styles/gtcoe_wide/public/2025-06/ECE%20Career%20Fair%20Banner.jpg | Four students posing; behind them the green glass stair and the mosaic wall | Atrium floor, looking toward the stair (NW) |

Photos viewed in total: 36 (including 4 plans and drawing sheets).

---

### Inferred / Open questions

**Inferred (no photo or source):**
- All room sizes except the atrium footprint (which comes from the OSM ring), and all ceiling heights except the atrium roof datum.
- The vestibule ceiling height, the Cinderella stair riser count, and the L2 lounge size.
- Hex colours are estimates from photos under mixed light.
- That there is no café or food service in Klaus.
- The position of the "Side Entrance".

**Open questions:**
- L1 floor datum (y 2.0) versus the walkway at the doors (y about -0.2). How does the threshold work?
- Exact positions of 1116 and 1123 on the NW wall, and whether the "Cinderella stair" starts at the west end or the east end of that wall.
- What the L2/L3 "commons" and study lounges look like (no photos found).
- Is there an indoor link between the atrium and the classroom wing (for example over the walkway at L2/L3)?
- Exact wording of the physical door signs (only plan labels were seen).
- Whether the café chairs are still royal blue today (2007 photos show different furniture).

---

### Summary table

| space | size m | ceiling m | floor | walls | one-line look |
|---|---|---|---|---|---|
| Klaus Atrium 1101 | 25 x 26 | 12.5-13 | cream terrazzo `#D9CFBD`, grey bands `#8E8C88` | pixel mosaic `#EDEDEA`/`#C9C8C3`/`#A69C8E`/`#6E7074`, white `#F2F2EE` | Bright three-storey hall, south glass, mesh galleries, blue café chairs |
| Cinderella stair | 2.8 x 11 | open to atrium | frosted green glass `#B9D6CC` | glass guards, steel rails `#B8BCC0` | Glowing green glass treads up the NW wall |
| Research Wing vestibule | 9 x 5 | 3.5 (inferred) | walk-off grille `#3A3C3F`, terrazzo | glass, white frames `#F2F2EE` | Double glass doors, two round columns |
| Auditorium 1443 | 20 x 18 | 4.5-6 (inferred) | charcoal carpet `#3E4045` | checker `#6E7378`/`#B5B5B3`/`#59667A` | 200-seat rake, curved maple table, curved back wall |
| Tiered classrooms 2443/1456 | 18 x 14 | 3.6 | grey-blue carpet `#5A6170` | white/sage checker `#E8E6E1`/`#B7B39E` | Curved maple desks on black panels |
| L2 lounge and galleries | 8 x 6, galleries 3 deep | 4.5 | maroon carpet `#6B2E35` | stainless mesh guard `#A9ADB1`, maple rail `#C99A5E` | Study spot overlooking the atrium |

---

### What `src/interiors/klaus.js` builds (and the calls made)

- **Door:** world (75.7, -258.7), yaw π (faces south onto the walkway), the Research Wing bay of the exterior model (glass bay x 71.2 to 80.2 on z -258.7, see `ATR` in `src/landmarks/klaus.js`). Local origin = that door; local x = world x - 75.7, local z = world z + 258.7.
- **Vestibule:** 9 x 5 m, 3.6 m ceiling, walk-off grille, two round white columns, glass outer wall (the door you came in by) and an inner glass wall with an open pair of doors.
- **Atrium:** local x -4.5..24, z -5..-30 (28.5 x 25 m), roof 12.8 m; L2 floor at 4.8, L3 at 9.0 (inferred floor-to-floor). Placement compromise: the cc.gatech plan has the vestibule opening into the SW corner of the atrium, while the OSM/exterior footprint puts most of the atrium east of x 80. The room starts at the vestibule and runs east, so the walk-in sequence and proportions match the photos (#6, #17, #36) and the room stays over the real building on the minimap.
- **South glass** on three levels (L1 storefront with three "Exit Only" pairs, aqua L2/L3 bands with white louver blades), three full-height round white columns.
- **Pixel-mosaic** north and east walls (random checker of the five sampled colours, a few lit punched windows), white pilasters on the east.
- **Green glass stair** (27 risers of 0.178 m, 2.8 m wide) up the west wall to the L2 maroon-carpet lounge; **white stair** (24 risers) along the north gallery from L2 to the L3 balcony on its white column. Clear glass stair guards with steel rails; galleries with stainless-mesh guards and a maple cap rail.
- **Sign band** "CHRISTOPHER W. KLAUS / ADVANCED COMPUTING BUILDING" (serif, grey letters on white) under the north gallery above the wood double doors and the mailroom opening; wayfinding signs from the plan labels.
- **Furniture:** six café tables with royal-blue chairs on a dark carpet inset, three bar tables with blue-grey stools by the sign band, lounge tables and armchairs on L2, armchairs on the L3 balcony, bins, a planter.
- Not built: the classroom wing, 1116/1123, the Binary Bridge door (signed only). The NW diagonal wall is squared off.
