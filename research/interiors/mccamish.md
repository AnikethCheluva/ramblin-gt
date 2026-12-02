# McCamish Pavilion interiors research

Research for Deployment 2 ("the insides of the major buildings"). There is no exterior research note yet;
`src/landmarks/mccamish.js` is a stub. Local coordinates use x = (lon + 84.39733) * 92530.6,
z = -(lat - 33.77466) * 110574; +x east, +z south. Colours are hex values sampled from the photos below, then
cleaned up slightly.

## Hank McCamish Pavilion: inside

965 Fowler St NW. Basketball (men's and women's) and volleyball. Rebuilt inside the dome of Alexander Memorial
Coliseum (1956); reopened 9 November 2012. Cost $50M per ramblinwreck ($45M per Wikipedia). Architect Populous;
contractor Whiting-Turner. Capacity 8,600: 6,935 lower bowl and 1,665 balcony.

The original 270 ft (82 m) Schwedler steel dome was kept. It has 32 ribs, is about 50 ft tall, and sits on the old
bowl, which was dug 25 ft into the ground. Inside it, Populous built a new octagonal bowl cast at grade, with a
balcony on raker beams and curved struts. The ribs and ceiling were repainted dark charcoal (STRUCTURE magazine;
Populous). Pieces of the old AMC court floor are inlaid around the concourses (ramblinwreck).

Plan anchors:
- Dome (OSM w884952820): x 385..458, z -703..-631, centre ≈ (421, -668), radius ≈ 41 m.
- 2012 building edge from the aerial: the roof reaches x ≈ 362 on the west and z ≈ -729 on the north, with a large
  curved canopy at the NW corner. OSM w42726641 is out of date ("fixme: Update to current configuration").
- Streets: 10th Street NW at z ≈ -757..-762; Fowler St at x ≈ 343..348; the corner of 10th and Fowler is at
  ≈ (348, -758), NW of the building.

### Entrances

**Main door (used most): the Grand Entrance at the NW, facing the corner of 10th and Fowler.**
- Door line estimated at ≈ (382, -716) to (385, -722), mid ≈ (383, -719). It faces north-west (heading ≈ 320°).
  Estimated from the aerial canopy, the "faces the corner of 10th and Fowler" text, and photos m03, m06 and m19-m21.
  It is not surveyed.
- Approach: a brick plaza at the bottom, then a wide radial outdoor stair of about 16-20 concrete steps
  (≈ 3 m rise) with stainless handrails.
- Above: a two-storey curved glass lobby under a large cantilevered silver canopy. The canopy is metal `#B8BCBF` with
  a white soffit and downlights. Round concrete columns `#C9C4B8`.
- Doors: about 5 pairs of aluminium-framed glass doors in the curved curtain wall.
- Over the doors, white letters "McCAMISH PAVILION" on a dark band `#2B2E33`.
- To the right (SW) of the doors: a GT logo on a grey/dark panel. At night it becomes a lit gold honeycomb "GT"
  (`#EAAA00`).
- There is a "TICKET OFFICE" sign in red brick; where it sits relative to the doors is not resolved.
- Inside the doors: a lobby at plaza-plus-stair level, then an internal grand stair of about 9 steps (≈ 1.5 m) up to
  the concourse ring.

**Other entrances**
- West Entrance off Fowler St (students and media): "WEST ENTRANCE" lettering. It opens onto the William Alexander
  Courtyard, which has a red brick wall and plaque, and a curved silver canopy ring on concrete columns. There is a
  "TICKETS" window. Inferred position ≈ (364, -675), facing west.
- East entrance from the main parking lot (Callaway Club and premium patrons). Inferred position ≈ (475, -665),
  facing east.
- The Wreck Parade on homecoming morning starts from the McCamish lot (buzz_traditions).

### Plan

Levels (relative; absolute y not measured):
- Plaza at the 10th/Fowler corner: about 0.
- Main lobby: about +3.
- Concourse ring, the top of the lower bowl: about +4.5.
- Court: about 6-7 m below the concourse. The lower bowl steps down to the court; the court sits in the old
  25 ft bowl (inferred).
- Balcony concourse: steel stairs up to about +10.
- Dome apex: about 22-24 m above the court (inferred from the 50 ft rise of the dome over its rim plus the bowl depth).

Public spaces (w x d x ceiling, metres):
- Grand lobby (NW): ≈ 35 x 18 x 9 (two storeys). Wedge-shaped between the curved glass front and the dome. Inferred
  from the aerial and photos.
- Grand stair inside the lobby: ≈ 10 wide, about 9 steps.
- Welcome wall area at the top of the stair, where the concourse meets the lobby: ≈ 12 x 6, framed by the charcoal
  rib arches.
- Concourse ring: ≈ 6-8 wide, around the octagon bowl, ≈ 230 m around (inferred). Ceiling about 4-5 m under the
  balcony and about 9 m in open stretches. It is open to the bowl, with a 270° court view.
- Bowl: about 82 m across, inside the dome.
  - Court: 28.65 x 15.24 m (NCAA), Cremins Court, at centre ≈ (421, -668).
  - Lower sections 100-115 around the octagon. Balcony sections 200-216, with a media gap between 210 and 212.
- West Entrance and Alexander Courtyard: ≈ 20 x 12, open air, with a canopy ring overhead.

Connections:
1. From 10th and Fowler, the outdoor stair leads up to the main doors and into the lobby.
2. The grand stair leads up to the welcome wall and the concourse ring.
3. From the concourse, vomitories lead down into the lower bowl. Steel stairs (13 staircases in total) lead to the
   balcony.
4. The West Entrance leads through the courtyard straight onto the concourse on the west side.

Seating chart (RateYourSeats), with the chart top taken as north:
- Bench side (sections 100-102) is north.
- Floor-seat side (108-110) is south.
- Ends: 105 east, 113 west.
- The main lobby is near sections 100, 115 and 216, which places it at the NW.
- So the court runs east-west. This is inferred.

Entry-level plan (concourse level, north up, main door `>>`). Not to scale.

```
                    10th Street NW  (z ~ -760)
   (348,-758)
   Fowler/10th corner
      \   brick plaza + outdoor stair
       \>> MAIN DOOR (383,-719), faces NW
        +--------------------+------------------------------+
        | GRAND LOBBY        | concourse: concessions, MEN, |
        | jersey columns     |  WOMEN (outer ring)          |
        | grand stair ^      |   .------------------.       |
 Fowler | WELCOME wall + LED |  / 216   200 balcony  \      |
 St     +----+               | | 115 100 101 102  103 |     |
 x~345  |WEST|   concourse   | |113  [ CREMINS COURT ] 105| EAST ENTRANCE
        |ENTR|<- Alexander   | |   GT  centre (421,-668) |  (club, lot)
        +----+   Courtyard   | | 110  109  108  floor   |     |
        |                    |  \  balcony 2xx (MEDIA) /      |
        |                    |   '------------------'       |
        +--------------------+------------------------------+
               Zelnak practice facility / Luck Building to the SE
```

### Walkable set (ranked by how recognisable)

**1. The bowl and Cremins Court under the dome**
- Size: dome 82 m across; court 28.65 x 15.24 m; dome ceiling about 22-24 m above the court.
- Materials and colours:
  - Court: maple `#D9AE74`. At centre, a big gold interlocking "GT" `#B3A369` (a honeycomb-textured version in
    2023-25). Navy painted lanes `#003057`. Navy baseline bands with "GEORGIA TECH" and "YELLOW JACKETS" in white.
  - Seats: dark charcoal `#2E3034`. Railings: black.
  - Dome ribs and ceiling: charcoal `#33363B`.
- Light: theatrical. The court is very bright and the stands are dark. The 360° LED ribbon on the balcony fascia
  glows (navy and gold graphics).
- Fixtures:
  - A centre-hung scoreboard: 4 video screens, "McCAMISH PAVILION" on top, and a honeycomb ring with a GT below.
  - Banners hung from the dome ribs:
    - White with navy text: ACC titles, and retired numbers 15, 20, 21, 25, 30 and 40.
    - Gold "1992" and "2012" with the GT.
    - "Final Four San Antonio 2004".
  - A US flag.
  - Team benches on the north side (inferred); scorer's table; padded baskets.
- Signage: "McCAMISH PAVILION" (scoreboard), "GEORGIA TECH", "YELLOW JACKETS", section numbers 100-115 and 200-216.
- What people do: watch games; the GT Band plays in the stands; whiteout games; Buzz at centre court; Jacket Jam.

**2. Grand lobby and stair, with the welcome wall**
- Size: about 35 x 18 x 9 m; the stair is about 10 m wide.
- Materials and colours:
  - Floor: polished concrete in warm tan `#C7B79C`. Steps: light concrete `#D2CCC0`.
  - Ceiling: honey-wood panels `#C08A4E` with linear slot lights.
  - Columns: square, charcoal/navy-grey `#3A4048`, with gold vertical strips `#B3A369` and gold-framed
    retired-jersey graphics.
  - Walls: red brick `#8E4634`.
  - Welcome wall: cream `#EEE6D2`, with a faint Atlanta street-map pattern and navy 3D letters.
  - Above it, a big LED wall showing a white GT over a sepia Atlanta skyline.
- Light: daylight through the curved glass front; warm slot lights; the LED wall glows.
- Fixtures: tall blue player banners `#1E4C8C`; the jersey graphic columns; the welcome desk.
- Signage (plain lettering):
  - "WELCOME TO McCAMISH PAVILION".
  - A gold block "GEORGIA TECH" T-shaped sign with navy letters, on the brick wall.
  - Banners: "YELLOW JACKETS" and "GEORGIA TECH".
  - Jersey names and numbers: Kaiser; Yunkus 40; Price 25; Salley; Hammonds 20; Harpring 15; Hyder; Cremins; Ciraldo.
  - "FINAL FOUR 1990" and "FINAL FOUR 2004".
- What people do: enter, show tickets, take photos with the jersey columns and the T sign, meet before the game.

**3. Concourse ring**
- Size: about 6-8 m wide and about 230 m around (inferred). Ceiling 4-5 m.
- Materials and colours:
  - Floor: charcoal carpet `#3A3C40` with thin gold herringbone lines `#A4925A`.
  - Walls: light grey `#C9CACB`.
  - Rib bases: charcoal `#33363B`, with pieces of the old AMC court floor inlaid.
  - Wayfinding posts: wood-faced, in honey `#C08A4E`.
- Light: warm downlights; open on the bowl side, with the court glowing beyond.
- Fixtures:
  - Concession stands and restrooms on the outer wall; about 50 TVs.
  - A sepia "GT @GTATHLETICS RAMBLINWRECK.COM" graphic.
  - A court-photo mural.
  - Steel stairs to the balcony.
- Signage: gold-header "CONCESSIONS" and "MEN" signs. Section posts read "200 & 216", "115" and "100".
- What people do: buy food at halftime, walk the ring, watch the court over the rail.

**4. West Entrance and William Alexander Courtyard**
- Size: about 20 x 12 m, open air.
- Materials and colours: red brick wall `#8E4634`; a curved silver canopy ring `#B8BCBF` on concrete columns
  `#C9C4B8`; concrete paving `#C8C2B4`.
- Light: open sky; the canopy is lit at night.
- Fixtures: a plaque to William Alexander (Tech's coach and AD, after whom the Coliseum was named); a "TICKETS"
  window.
- Signage: "WEST ENTRANCE"; "TICKETS".
- What people do: students and media line up and enter here for student-section games.

### Signature details (ranked)

1. The giant charcoal steel rib dome (32 ribs, 82 m) arching over everything.
2. The gold interlocking "GT" at centre court on Cremins Court.
3. The centre-hung scoreboard with the honeycomb ring.
4. The retired-number and title banners hung from the ribs.
5. The jersey-graphic columns in the lobby, and the "WELCOME TO McCAMISH PAVILION" wall under the LED skyline.
6. The 360° LED ribbon on the balcony fascia.
7. The lit gold honeycomb GT outside at night, by the curved glass front.
8. Old AMC court pieces inlaid along the concourse.

### Mood

Dark, loud and intimate: the "Thrillerdome". A bright court under a black dome, gold and navy light, the band
blasting, and the student section on its feet. On non-game days it is quiet and echoing, with sun in the lobby glass.

### Gameplay hooks and traditions

- **The Thrillerdome:** the old AMC nickname. Crowd noise rises with your score.
- **Whiteout games:** a toggle that turns the crowd white.
- **Free throw or half-court shot minigame** on Cremins Court; Buzz can dunk from the rafters.
- **Banner hunt:** fly as Buzz between the ribs to touch each retired banner.
- **Band in the stands;** Jacket Jam (the preseason event).
- **Record crowd:** 10,125 against Duke in 1993 (old AMC). Use it as a trivia or Tech Scan fact.
- **History:** the 1996 Olympic boxing venue (as AMC). The Atlanta Hawks played here.
- **Wreck Parade:** starts from the McCamish lot. Could be the start point for a driving event.
- **Nav vs Willage:** the court as a capture zone.

### Photos viewed

All local paths are under
`/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/interiors/mccamish/`.

- m01, https://populous.com/uploads/2018/01/GATECHARENA_0043_Radecic.jpg, `m01_populous_0043.jpg`: at night from
  the plaza looking SE at the curved glass entrance. The honeycomb GT glows gold; a "TICKET OFFICE" sign.
- m02, Commons McCamish_Pavilion_Interior.JPG (2012), `m02_commons_interior_2012.jpg`: from the end concourse
  looking across the bowl at the court and the ribs.
- m03, Commons McCamish_Pavilion.jpg (2019), `m03_commons_main_entrance_2019.jpg`: from near 10th and Fowler looking
  SE up the main stairs at the glass front and canopy.
- m04, Commons McCamish_Pavilion_west_entrance.jpg, `m04_commons_west_entrance_2019.jpg`: from Fowler St looking E
  at the "WEST ENTRANCE" lettering, the courtyard and the canopy ring.
- m05, Commons McCamish_Pavilion_dome.jpg (2020), `m05_commons_dome_2020.jpg`: from the stands looking up at the
  charcoal ribs and the hanging banners.
- m06, Commons Hank_McCamish_Pavilion_-_Georgia_Tech.jpg (2014), `m06_commons_north_entrance_2014.jpg`: the
  "north entrance" (the NW grand stair) from the 10th St side looking S/SE.
- m10, storage.googleapis.com/ramblinwreck-com-prod/2018/06/mcp-updates-022725_MCP_0022_ERL.jpg (2025),
  `m10_rw_mcp-updates-022725_MCP_0022_ERL.jpg`: from the lobby looking up at the welcome desk and the LED wall,
  framed by the charcoal ribs.
- m11, the same series MCP_0032, `m11_..._0032_ERL.jpg`: the gold "GEORGIA TECH" T sign on red brick, viewed
  straight on.
- m12, MCP_0035, `m12_..._0035_ERL.jpg`: the lobby stair from the side. Wood ceiling with slot lights; blue banners.
- m13, MCP_0041, `m13_..._0041_ERL.jpg`: the lobby columns with jersey graphics and a "GEORGIA TECH" banner,
  looking along the column row.
- m14, MCP_0050, `m14_..._0050_ERL.jpg`: from just inside the doors looking up the grand stair toward the welcome
  wall.
- m15, MCP_0055, `m15_..._0055_ERL.jpg`: a close-up of the welcome wall (street-map pattern, navy letters) and the
  concourse carpet.
- m16, MCP_0063, `m16_..._0063_ERL.jpg`: along the concourse. Gold-header "CONCESSIONS" and "MEN" signs; section
  posts.
- m17, MCP_0071, `m17_..._0071_ERL.jpg`: on the concourse looking at the court-photo mural and a barricade.
- m18, MCP_0078 (e1746583009874), `m18_..._0078_ERL-e1746583009874.jpg`: a crop of the mural.
- m19, ramblinwreck MG_0849_gt2.jpg, `m19_rw_MG_0849_gt2.jpg`: the entrance by day from the plaza.
- m20, MG_0956_gt2, `m20_rw_MG_0956_gt2.jpg`: the entrance at dusk with the stairs.
- m21, MG_0959_gt2-3, `m21_rw_MG_0959_gt2-3.jpg`: a close-up of the door bank and the "McCAMISH PAVILION" letters.
- m22, MG_0968_gt2, `m22_rw_MG_0968_gt2.jpg`: the lit honeycomb GT panel.
- m23, MG_0970_gt2, `m23_rw_MG_0970_gt2.jpg`: the stairs and canopy at dusk, looking SE.
- m24, MG_0973_gt2, `m24_rw_MG_0973_gt2.jpg`: the West Entrance at night.
- m30, Commons McCamishWhiteout.jpg (2024), `m30_commons_whiteout_2024.jpg`: from the upper stands. A whiteout crowd.
- m31, Commons GTvsCal.jpg (2025), `m31_commons_gtvscal_2025.jpg`: from the lower bowl looking at the court and the
  honeycomb GT.
- m32 and m33, Commons Notre Dame 2020, `m32_commons_nd2020_crowd.jpg` and `m33_commons_nd2020.jpg`: the student
  crowd; game action from the baseline.
- m34, Commons GTvsUNC2024general.jpg, `m34_commons_unc2024.jpg`: from the balcony. The full dome, the scoreboard and
  the LED ribbon.
- m35, Commons GTvsLOU2023.jpg, `m35_commons_lou2023.jpg`: a wide view from the corner with Buzz on the court.
- m36, Commons GT_Band_at_Tech_vs_Duke_Basketball.jpg, `m36_commons_band_duke.jpg`: the pre-2012 AMC ceiling with
  the band. Used for the tradition only.
- m40, RateYourSeats McCamish seating chart, `m40_rys_seating_chart.jpg`: section numbering 100-115 and 200-216,
  and the media gap.
- a01 and a02, Esri World Imagery z19, `a01_esri_z19_mccamish.jpg` and `a02_esri_osm_overlay.jpg`: the roof plan, the
  canopy at the NW, and the out-of-date OSM outline.

Text sources: ramblinwreck facility page (/sports/genrel/facilities/mccamish-pavilion/); Populous project page;
STRUCTURE magazine (the dome retrofit); Wikipedia "Hank McCamish Pavilion"; buzz_traditions.md.

### Inferred / Open questions

Inferred:
- Exact door coordinates and the heading of the grand entrance.
- West and east entrance positions.
- Court orientation (E-W, benches north), from reading the seating chart with north at the top.
- Level heights; lobby and concourse dimensions; dome apex height above the court.

Open:
- Where the "TICKET OFFICE" sits relative to the main doors, and where the GT panel sits relative to the glass.
- The confirmed court orientation. An aerial photo of the court through a skylight, or a game-broadcast angle, would
  settle it.
- The OSM building outline is out of date (pre-2012). The real NW edge and canopy need tracing from the aerial.
- The east (club) entrance and the Callaway Club interior: no photos found.
- The courtyard plaque text.

### Summary table

| space | size m | ceiling m | floor | walls | one-line look |
|---|---|---|---|---|---|
| Bowl + Cremins Court | 82 dia (court 28.65 x 15.24) | 22-24 (dome apex) | maple `#D9AE74`, gold GT `#B3A369` | charcoal seats `#2E3034`, LED ribbon | bright court under a black 32-rib steel dome hung with banners |
| Grand lobby + stair | 35 x 18 | 9 | polished tan concrete `#C7B79C` | red brick `#8E4634`, charcoal jersey columns `#3A4048` | two-storey glass lobby with a wood ceiling and a grand stair to the welcome wall |
| Welcome wall | 12 x 6 | 9 | concrete / carpet | cream map wall `#EEE6D2`, LED skyline above | "WELCOME TO McCAMISH PAVILION" under a glowing GT skyline, framed by ribs |
| Concourse ring | 7 x ~230 loop | 4.5 | charcoal carpet with gold lines `#3A3C40` | light grey `#C9CACB`, wood posts | carpeted ring open to the court, gold concession signs |
| West Entrance courtyard | 20 x 12 | open | concrete `#C8C2B4` | red brick, silver canopy ring `#B8BCBF` | brick courtyard with a curved silver canopy and a tickets window |
