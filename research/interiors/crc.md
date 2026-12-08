# CRC interiors research (Campus Recreation Center + McAuley Aquatic Center)

Research for Deployment 2 ("the insides of the major buildings"). Exterior, footprint and grades: `research/athletics.md`
and `src/landmarks/crc.js`. Local coordinates use x = (lon + 84.39733) * 92530.6, z = -(lat - 33.77466) * 110574;
+x east, +z south. Colours are hex values sampled from the photos below, then cleaned up slightly.

## Campus Recreation Center (CRC): inside

750 Ferst Drive. About 300,659 sq ft on 5 levels (crc.gatech.edu, Wikipedia). The 1996 Olympic aquatic venue was
open-air. Between 2001 and 2004 it was enclosed, and a recreation building was added on its east side and on top of
it. The courts sit on a suspended slab spanning 175 ft over the natatorium; Wikipedia and Campus Rec Magazine call
it the world's longest prestressed span. Opened in 2004. The natatorium was renamed the McAuley Aquatic Center.

### Entrances

**Main door (used most): east front on Ferst Drive, Level 2.**
- Door line ≈ (-535.0, -92.7) to (-535.5, -84.9); mid ≈ (-535.3, -88.8). It faces east (heading ≈ 94°, because the
  building is rotated 3.8° clockwise). Source: crc.js vestibule frame plus the OSM footprint notch at
  x -538..-535, z -93..-85.
- Floor level y ≈ +17.5 (Ferst Drive grade, from athletics.md).
- Outside, a steel canopy (masts and tie rods) carries "CAMPUS RECREATION CENTER". Its outer edge is ≈ (-525, -90).
  The red glass spike sculpture stands at ≈ (-525.4, -101.6). The Pi Mile route starts on this sidewalk.
- Doors: two banks of aluminium-framed glass doors, about 4 to 6 leaves in total, set in a glass vestibule about
  8 m wide x 3 m deep (crc.js; brochure p1; schooldesigns photo a). Automatic or push doors: unknown.
- Inside the vestibule: the BuzzCard access gates. Students tap on the right reader, then pass waist-high turnstile
  gates. The Member Services desk is in the lobby (crc.gatech.edu).

**Other entrances**
- McAuley Aquatic Center, 333 Tech Parkway (west/south side, Level 1): spectator and meet entrance on deck level.
  Its door position is not sourced. Inferred: the south block, near x ≈ -600, z ≈ -45, facing south.
- North side (field side) at deck level, y ≈ +10. Service doors, plus the Wilderness Outpost (ORGT gear rental)
  at the rear by the deck (photo c3 web9). Not a public entrance.
- Crawford leisure pool patio: an outdoor sun patio off the leisure pool (2004 GT news; crc.gatech.edu). Members only;
  not an entrance.

### Plan

Levels. Level 2 is entered from Ferst; the field side is one storey lower. Inferred from "first floor lobby" (Main
Issue 1, Level 1) and the main entrance hallway on Level 2.

| Level | y (inferred) | Public spaces |
|---|---|---|
| 1 | ≈ +11 | Fitness floor (15,000 sq ft), climbing wall base, Main Issue 1 desk, locker rooms, 4 racquetball/squash courts, Crawford leisure pool, McAuley natatorium deck, Olympic trophy case |
| 2 | ≈ +17.5 | Entry lobby on a balcony over the fitness floor, Member Services, main entrance hallway, activity rooms 240/249/251, admin offices, Gaming & Esports Lounge plus physical therapy (2026, the old café "The Dive" and conference room 231), door to the natatorium spectator seating |
| 3 | ≈ +22 | Studios and offices in the east wing (sources are thin) |
| 4 | ≈ +29 | Gym: 6 maple courts on the slab over the pool, auxiliary gym (sport-court floor, overlooks Stamps Field), studios, cycling studio, Main Issue 4 |
| 5 | ≈ +34 | Indoor track (balcony ring above the gym), cardio and rowing machines at the windows with a Downtown view |

Sizes (w x d x ceiling, metres). Footprints come from athletics.md. Room sizes are scaled from the published areas
and photos (inferred where marked).

- Entry lobby (L2): ≈ 30 x 15, open to a skylight about 12 m up. Inferred from schooldesigns photo c.
- Fitness floor (L1): ≈ 1,400 m², about 50 x 28 (proportions inferred), 2 storeys open to the lobby (≈ 9 m).
- Climbing wall: 12 m tall (39 ft), 2,000 sq ft of climbing area. It rises through 3 storeys beside the fitness floor.
- McAuley natatorium (L1): the big hall, x ≈ -692..-590, z ≈ -150..-85, about 100 x 62 x 18. The ceiling is the
  underside of the court slab, 59 ft above the deck.
  - Competition pool: 50 x 25, 10 lanes.
  - Dive well: about 25 x 23 (inferred), in line with the comp pool along the E-W axis (inferred from c22 and c47).
  - Stands: about 1,950 seats.
- Crawford leisure pool (L1): about 40 x 28 x 9 (inferred), under the east-wing curved roof.
- Gym (L4): about 60,000 sq ft of gym and multipurpose space in total. The main court hall is ≈ 95 x 58 x 10
  (inferred); 6 courts in two rows of three.
- Indoor track (L5): about 248 m per lap (6.5 laps per mile), 4 lanes (Edwards quote), balcony about 3.5 m wide.

Connections:
1. The main door leads into the L2 lobby. You stand on a balcony and look down into the fitness floor, with the
   climbing wall to one side. Beyond the fitness floor, a glass wall shows the natatorium (crc.gatech.edu quote;
   Edwards quote).
2. A grand stair and elevators lead from the lobby down to L1 (Main Issue 1, fitness floor, lockers, courts, pools).
3. The L2 main hallway runs west past activity rooms 240/249/251 to the door to the competition-pool spectator
   seating.
4. Elevators and stairs go up to L4 (gym) and L5 (track).

Entry-level plan (L2, north up, main door `>>`). Not to scale. Room positions are inferred, except the door, the
footprint and the big hall.

```
 N                         Stamps Field (lower, y~+10)
 ^
 x=-694                              x=-590                 x=-532
 +-----------------------------------+------------------------+
 |  McAULEY NATATORIUM (below, L1)   | climbing wall (3 storey)|
 |  dive well  |  50 m comp pool     |------------------------|
 |  [GT]       |  10 lanes  E-W      |  FITNESS FLOOR (L1)    |
 |  stands / spectator seating       |  seen from lobby rail  |
 |  ................................ |========================|
 |  wall (doors, square windows)     |  L2 LOBBY  [desk]      |>> MAIN DOOR
 |                                   |  BuzzCard gates  [stair]|   (-535,-89)
 +---------+----hallway: 240 249 251-+------------------------+   faces E
           | spectator door          |  Crawford leisure pool  |   Ferst Dr
           |                         |  slide, lazy river (L1) |
           +--- south block ---------+------------------------+
 z=-150 top ... z=-40 bottom
```

### Walkable set (ranked by how recognisable)

**1. McAuley Aquatic Center natatorium (L1 deck, plus the L2 spectator stands)**
- Size: about 100 x 62 x 18 m. Competition pool 50 x 25 m, 10 lanes, two movable bulkheads, a movable floor from
  0 to 7 ft 8 in. The dive well has 1 m and 3 m springboards and a 10 m tower with 1, 3, 5, 7.5 and 10 m platforms.
- Materials and colours:
  - Pool water `#3C93C4`; lane-line tiles `#16325A`.
  - Dive well water `#1F4C7A` over a deep navy tile `#1B3A66`, with a big light-blue "GT" on the bottom (`#8EC6E6`).
  - Deck tile `#E4E2DA`.
  - Lane ropes navy and gold (`#003057`, `#EAAA00`).
  - Walls: buff/cream panels `#D8CBA8`.
  - Structure: white raked/V columns and white slab soffit `#EEEFEC`.
  - Seats: teal `#2E8A88`.
  - Olympic wall panel gold `#C9A84B`.
- Light: daylight from tall grid windows between white columns, plus rows of high-bay lamps on the white soffit.
  The water throws bright reflections.
- Furniture and fixtures:
  - Starting blocks at both ends of the comp pool; backstroke flags.
  - Blue retractable bleachers on the deck as well as the fixed stands.
  - Lap clocks; a large scoreboard and video board.
  - A white 10 m tower with "Georgia Tech" on its edges, and a US flag.
  - Navy and gold pennants overhead; NCAA championship pennants (photo c20); a "Yellow Jackets" record board.
- Signage (plain lettering):
  - "McAULEY AQUATIC CENTER" over the scoreboard.
  - Olympic rings and "SITE OF THE 1996 SUMMER OLYMPIC GAMES" on the gold wall panel.
  - "GEORGIA TECH SWIM CLUB".
- What people do: lap swim, varsity and club practice, meets (NCAA 2006, 2016, 2022), diving, water polo, and
  spectators in the stands. Rec-swim lap lanes are open to students.

**2. Entry lobby atrium (L2), overlooking the fitness floor and climbing wall**
- Size: about 30 x 15 m, open to a skylight about 12 m up (inferred).
- Materials and colours:
  - Floor: beige stone or terrazzo `#D6CBB2`.
  - Structure: white steel trusses and frames `#F0F0EC`.
  - Railings: glass with steel caps.
  - Directory pylon and desk fascia: navy `#0F2A4C`.
  - Wall accents: Tech Gold `#B3A369`.
- Light: bright and multi-level. A skylight and a glass front, plus the glow from the fitness floor below.
- Furniture: Member Services desk, BuzzCard gates (tap on the right), a navy directory pylon, a grand stair down,
  elevators, benches.
- Signage (plain): "Fitness Center · Climbing Wall" wayfinding (brochure); "MEMBER SERVICES" (inferred wording).
- What people do: tap in, ask at the desk, look down at the fitness floor, meet friends.

**3. Level 4 gym courts with the Level 5 track balcony**
- Size: main court hall about 95 x 58 x 10 m (inferred). Six courts. The track balcony rings it at about +5 m.
- Materials and colours:
  - Court floor: maple `#D8A86A`, with navy/gold game lines and GT logos at centre court.
  - Wall pads: navy `#1D3150`. Column pads: yellow `#EAAA00`.
  - Overhead: the white Olympic steel roof trusses `#ECEDEA`.
  - Track: royal-blue lanes `#2F5EA6` with white lines; white rail with mesh infill.
- Light: high-bay lights in the trusses, plus daylight from the high glazing.
- Furniture: retractable hoops, volleyball standards, divider curtains, a lap clock on the track wall, and cardio and
  rowers at the L5 windows.
- Signage: the track direction for the day (it changes daily); "6.5 LAPS = 1 MILE" (wording inferred).
- What people do: pickup basketball, intramurals, volleyball, badminton; jogging upstairs with the Downtown Atlanta
  skyline in the east/south-east windows.

**4. Crawford Leisure Pool (Vernon D. & Helen D. Crawford), L1**
- Size: about 40 x 28 x 9 m (inferred).
- What's in it: six 25-yard lanes; a 184 ft water slide; a current channel (lazy river); a free-play area; a
  16-person spa; an outdoor sun patio.
- Materials and colours:
  - Pool edge tile: blue-violet `#5662A8`; water `#58A9CF`.
  - Slide: a navy enclosed spiral tube `#1F3566` on white columns.
  - Ceiling: white steel joists `#F2F2EE` under a curved roof with clerestory windows.
  - Walls: white.
- Light: daylight through the clerestories; bright and airy.
- Fixtures: the slide stair tower; lifeguard chairs; depth markers (3 ft 6 in at the slide exit); a "riders must be
  48 in" sign; lounge chairs on the patio. Upper-level windows (the old café, now esports/PT) look down on it.
- What people do: the slide, floating in the current channel, the spa, lounging.

**5. Fitness floor (L1) and climbing wall**
- Size: about 1,400 m², about 50 x 28 m (inferred), 2 storeys open. About 55 cardio and 75 strength pieces.
  - Climbing wall: 12 m (39 ft) of grey sculpted faux rock `#8F9193`, with multicoloured holds.
  - A 12 x 12 ft Kilter Board; bouldering below the 13.5 ft line; blue/grey crash pads `#2E4A6E`.
- Materials and colours: floor black rubber `#2A2B2D`; racks black and grey; mirrors; navy accent walls `#003057`.
- Light: daylight from the glazing plus linear fluorescent/LED.
- Signage: "CRC CLIMBING WALL" (staff shirts); the "Fitness Center · Climbing Wall" sign; Main Issue 1 desk.
- What people do: lifting and cardio (busiest 4 to 9 pm), climbing and bouldering, shoe and harness rental.

### Signature details (ranked)

1. The big light-blue "GT" on the bottom of the dive well, seen from the stands or the 10 m tower.
2. The gold "SITE OF THE 1996 SUMMER OLYMPIC GAMES" wall with the Olympic rings.
3. The white 10 m dive tower with "Georgia Tech" on it and a US flag.
4. A basketball gym floating 18 m above an Olympic pool: the slab that spans 175 ft.
5. The 12 m grey rock climbing wall, seen from the lobby balcony.
6. The navy spiral water slide in the leisure pool.
7. The royal-blue 5th-floor track ringing the courts, with the Downtown skyline.
8. The Olympic trophy case.

### Mood

Bright, loud and busy. Echoing splashes and whistles in the natatorium. Clanking weights and music on the fitness
floor. Squeaking sneakers upstairs. Clean white structure and blue water everywhere, with GT navy and gold as accents.
Proud of its Olympic history. Peak hours are late afternoon and evening (4 to 9 pm).

### Gameplay hooks and traditions

- **Olympic dive:** climb the 10 m tower and dive. Score by the splash. Land on the "GT" for a bonus.
- **Lap race:** 50 m lane sprint against a ghost; the record board shows the times. A G. P. Burdell entry hides on the
  record board (buzz_traditions).
- **Climb the wall:** reach the top of the 12 m wall; a stopwatch run up it.
- **Track mile:** 6.5 laps on the 5th-floor track; the direction flips every in-game day.
- **Slide run:** ride the 184 ft slide (48 in height check).
- **Pi Mile:** a run that starts on the sidewalk outside the front door.
- **Buzz:** Buzz can fly across the natatorium but cannot pass the glass walls (fun collision).
- **Nav vs Willage:** the CRC could be a capture zone (gym courts as the arena).
- History plaques: the 1996 Olympic swimming and diving venue; the 2016 US Olympic team (with Phelps) trained here.

### Photos viewed

All local paths are under
`/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/interiors/crc/`.

- https://crc.gatech.edu/files/2024/12/FacilityOverviewTour_CRC_092324_ad_Digital.pdf, `pdf/tour.pdf` (24 MB;
  pages 1-4 read with the Read tool):
  - The entrance canopy with "CAMPUS RECREATION CENTER" / "McAULEY AQUATIC CENTER".
  - The fitness floor, lockers, a squash court.
  - The Crawford pool with the slide and pennants.
  - The gym with the track balcony.
  - The McAuley scoreboard; the trophy case.
  - The aux gym; the track.
  - The climbing wall with the "Fitness Center · Climbing Wall" sign; the Kilter board.
  - Mostly staff photos from inside each room, looking across it.
- c10, crc.gatech.edu/files/2024/07/Frame-301957 (aquatic banner), `c10_crcweb_aquatic_banner.png`: from the deck
  looking along the pool at the far wall with the Olympic rings.
- c11 (courts banner), `c11_crcweb_courts_banner.png`: from the court floor looking up at the track balcony and trusses.
- c12, crc.gatech.edu/files/2023/11 (squash), `c12_crcweb_squash.jpg`: inside a court, looking at the front wall.
  White walls, maple floor, red lines.
- c13 (studio), `c13_crcweb_studio.jpg`: from the studio corner. Maple floor, mirrors, barres on navy posts.
- c14 (fitness banner), `c14_crcweb_fitness_banner.png`: across the fitness floor. Black rubber floor, racks.
- c15 (indoor track 2022), `c15_crcweb_indoor_track_2022.jpg`: on the L5 track looking along the lanes at the
  windows and the Downtown skyline (looking E/SE).
- c16 (climbing banner), `c16_crcweb_climbing_banner.png`: at the base of the wall, looking up the grey rock.
- c20, storage.googleapis.com/ramblinwreck-com-prod/2018/06/12618093.jpg, `c20_rw_mcauley_12618093.jpg`: from the
  stands looking across the comp pool. NCAA pennants overhead.
- c21, ramblinwreck Georgia-Tech-venue-TB1_0890-.jpg, `c21_rw_mcauley_venue_TB1_0890.jpg`: a fisheye at water level
  looking toward the tall windows and the white raked columns.
- c22, ramblinwreck 2022/07/McAuley_NCAA_032422_DK-404.jpg, `c22_rw_mcauley_ncaa_2022_DK-404.jpg`: from high in the
  stands looking along the hall. Comp pool in front, dive well beyond with the "GT" on the bottom.
- c23, ramblinwreck Swimming_Emory DK-485, `c23_rw_swim_emory_2018_DK-485.jpg`: a fisheye over the dive well.
  Teal seats.
- c24, Commons JO_Atlanta_1996_-_Piscine.jpg, `c24_commons_JO_1996_piscine.jpg`: the 1996 open-air venue from
  the stands (history only).
- c3_crm_*, campusrecmag.com 2016/01 article "An Olympic Cathedral", viewed as contact sheets `s1_crm_sheet.jpg` and
  `s2_crm_sheet.jpg`:
  - featured1: the exterior from the field.
  - web51: dive well with the GT, from the deck.
  - web81: a staff photo.
  - web71: the comp pool with the rings and the "SITE OF THE 1996..." wall.
  - web8: the cardio area.
  - web10: the skyline through the L5 windows.
  - web111: the gym.
  - web9: the ORGT outpost, a chain-link cage.
  - web41: the pool deck with a lap clock and the balcony.
  - web22: the entrance exterior.
  - web11: the challenge course tower (outdoors, not used).
- c40, hg.gatech.edu ClimbingWall_July18(9).jpg, `c40_hg_climbingwall_2018.jpg`: a close-up of the wall. Grey
  sculpted panels, holds.
- c41, `c41_hg_tyler_climbing.jpg`: outdoor climbing, not the CRC. Not used.
- c42, hg.gatech.edu/sites/default/files/styles/740xx_scale/public/images/5thFloor_Fisheye_0.jpg,
  `c42_hg_5thfloor_fisheye.jpg`: from the track rail looking down onto the courts.
- c43, hg Leisure_Pool_1.png, `c43_hg_leisure_pool_2017.png`: from the leisure-pool deck. The navy slide tube and the
  curved white roof.
- c44, hg 15c7004-p1-007_0.jpg, `c44_hg_15c7004.jpg`: from above (the tower), looking down at the "GT" on the pool
  bottom.
- c45, hg 27924034043_2933c4d357_k.jpg, `c45_hg_flickr_27924034043.jpg`: the 10 m tower from the deck.
- c46, hg aquatic_center_rendering_1.jpg, `c46_hg_aquatic_rendering.jpg`: a 1996 rendering (history).
- c47, hg 16C10724-P1-009.jpg, `c47_hg_16C10724.jpg`: from the deck looking across the dive well to the teal stands.
- c5_sd_*, schooldesigns.com/wp-content/uploads/2019/09/511as175{a,c,d,e}-1.jpg, contact sheet `s3_sd_sheet.jpg`:
  - a: the dusk entrance from Ferst, looking west.
  - c: the LOBBY, from the entry level looking in and down. A multi-level atrium; a stair down; a glass wall to the
    pool; a navy directory pylon; a beige stone floor; white trusses and a skylight.
  - d: the 2004 natatorium with teal stands.
  - e: a 1996 aerial.
- `s4_hg_sheet.jpg`: a contact sheet of c40-c47 (same images as above).
- a01 and a02, Esri World Imagery z19, `a01_esri_z19_crc.jpg` and `a02_esri_osm_overlay.jpg`: the roof plan with the
  OSM footprint overlaid. Used for positions only.

Text sources (no photo): crc.gatech.edu facility pages; GT news 2004 (opening); Campus Rec Magazine "An Olympic
Cathedral" (Edwards interview); ramblinwreck McAuley facility page; Wikipedia "McAuley Aquatic Center"; schooldesigns.com
project page. hastingschivetta.com (architect) has a broken TLS certificate chain and was not read.

### Inferred / Open questions

Inferred:
- Level y values; L2 = Ferst grade.
- Room positions inside the east wing: lobby on the east front, fitness floor behind it, climbing wall at its north
  side. The leisure pool is in the south part of the east wing or the south block.
- The dive well's position (west end of the big hall) and the E-W axis.
- Which side the stands are on. Inferred: the south side, with the windows to the north toward the field.
- Lobby, leisure-pool and gym dimensions; the 4 track lanes; the wording of the track sign.

Open:
- Is the leisure pool in the east wing (north half, under the curved roofs) or in the south block?
- Are the natatorium stands on the north or south long side?
- Height conflict. Schooldesigns says the roof is 120 ft above the natatorium floor. crc.gatech.edu says the climbing
  wall is under a 100 ft ceiling. The exterior study measured 26-30 m above the field. The exterior figure is the most
  trustworthy.
- The 2026 renovation (esports lounge and PT on L2): exact layout and look.
- The exact lobby layout (desk on the left or right of the gates).

### Summary table

| space | size m | ceiling m | floor | walls | one-line look |
|---|---|---|---|---|---|
| McAuley natatorium | 100 x 62 (pool 50 x 25) | 18 | white deck tile `#E4E2DA`, blue water `#3C93C4` | buff panels `#D8CBA8`, tall windows, white V columns | Olympic pool and dive well with a giant "GT" under a white slab, teal stands |
| Entry lobby (L2) | 30 x 15 | 12 (skylight) | beige stone `#D6CBB2` | glass, white trusses, navy pylon `#0F2A4C` | bright balcony atrium looking down on the gym floor and rock wall |
| Gym courts + track (L4/L5) | 95 x 58 | 10 | maple `#D8A86A`, blue track `#2F5EA6` | navy pads `#1D3150`, yellow column pads | six courts under white Olympic trusses, ringed by a blue running track |
| Crawford leisure pool | 40 x 28 | 9 | blue-violet tile `#5662A8` | white, clerestories | lazy river, spa and a navy spiral slide under a curved white roof |
| Fitness floor + climbing wall | 50 x 28 | 9 (wall 12) | black rubber `#2A2B2D` | glass, navy accent `#003057`, grey rock `#8F9193` | packed weight room beside a 3-storey grey climbing wall |

### Walk-in interior as built (src/interiors/crc.js)

Door: the storefront of the vestibule in src/landmarks/crc.js (u 87, v 12.6..20.4), door point 1 m outside it at
world (-534.29, -88.7), heading out 93.8 deg (east, toward Ferst Drive), ground y 18.7. Room-local frame: -z = west,
+x = north, y 0 = the Ferst entry level, the field level (fitness floor, pool deck) at y -6.6.

| Space | Built size (m) | Photo it follows |
|---|---|---|
| Vestibule | 8.4 x 3.1 x 3.4, glass on three sides, two door banks | schooldesigns a, tour.pdf p1 |
| Entry balcony (L2) | 44 x 11 band + 6 m walkway north, glass rails, BuzzCard gates, navy desk and directory pylon | schooldesigns c (`t_511as175c.jpg`) |
| Atrium over fitness floor | 50 x 45.5, 19 m from the floor to the roof, white trusses every 6 m, skylight strip, white columns | schooldesigns c |
| Grand stair | 3 m wide, 37 risers, balcony to the fitness floor | schooldesigns c |
| Climbing wall | 29 m long x 12.6 m, sculpted grey, about 150 holds, crash pads, Kilter board | c16, c40, tour.pdf p4 |
| Fitness floor | black rubber, cardio rows facing the natatorium wall, racks, dumbbells | c14, web8 |
| Natatorium | 59 x 98 x 18 (deck to soffit), raked white V columns between tall windows, deep white beams, pennants | 511as175d, c21, c22, web71 |
| Pools | 50 x 25 comp pool (10 lanes, ropes, bulkhead), 23 x 25 dive well with "GT" on the floor | web71, c22, c44, web51 |
| Dive tower | 1/3/5/7.5/10 m platforms, springboards, "GEORGIA TECH" on the 10 m edge | c45, c22 |
| Stands | 12 rows of teal seats on the north side, 7 aisles, concourse behind | 511as175d, c47, c23 |
| East wall | gold panel, scoreboard, "SITE OF THE 1996 SUMMER OLYMPIC GAMES" | web71, c10 |

Simplified: the gym (L4) and track (L5) above the slab, the leisure pool and lockers are not built. Which long side
the stands are on is still inferred (north, with the windows to the south as in 511as175d).

Review fixes (interior-fix-crc):
- Stands: the front rail now has a 1.4 m gap at every aisle (it used to run across all 7), so the deck is reachable
  from the concourse. Walked concourse to deck and back at aisles z -60, -84, -120 and -132.
- Dive-well "GT": turned 180 degrees. It now reads upright from the dive end / tower, looking east at the gold wall,
  as in web51 and c44.
- East (gold) wall: web71 and web51 both show solid cream beside the gold panel, with rows of small square windows
  and doors at deck level, and no tall glazing. The two 8.4 m glass openings into the atrium are removed. The quoted
  "glass wall shows the natatorium" is unplaced (it may be elsewhere, e.g. toward the leisure pool); not modelled.
- The Kilter board moved fully into the atrium (it poked 0.7 m through the shared wall).
- "SPECTATOR SEATING" is on the atrium side of the walkway door; "McAULEY AQUATIC CENTER" is over the same door on
  the natatorium side.
- The blue deck bleachers sit between two V columns (z -70..-62).
