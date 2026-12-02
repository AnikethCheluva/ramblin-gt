## West Village Dining Commons ("Willage"): inside

Researched 2026-12-02. Frame: local metres, +x east, +z south, y up. Exterior and dining notes:
`research/dining.md` (West Village section). OSM way w516716115, anchor (-684, -520). Photo files are in the
agent scratchpad under `.../scratchpad/refs/interiors/west_village/` (abbreviated `WV/` below). No photos are
in the project.

Footprint (world.json, w516716115):
- Main block: x -715.1..-676.3, z -541.2..-493.0. That is about 39 m (E-W) x 48 m (N-S), 12.8 m tall,
  3 levels.
- Music annex (separate way): x -674.4..-644.5, z -509..-491.4, a long low wing east of the main block.
- Courtyard lawn: between them, about x -676..-645, z -541..-510 (inferred from the photos).
- The ground rises from y about 4.0 at the NE corner to y about 9.6 at the SW corner. So Level 1 is at grade
  only on the north and east, and Level 2 meets grade on the south and west via bridges.

Facts from the architects (AIA Georgia 2018 Honor Award text; Lake|Flato and Cooper Carry pages):
- About 50,000 sq ft. Seats "over 600". Seven food venues, back-of-house kitchens, four classrooms, offices,
  two large meeting rooms, and dining and study rooms.
- "Long exterior terraces create indoor/outdoor eating and studying areas at all three levels."
- "Pedestrian bridges at the second and third floor connect the building to the campus at all levels."
- "All the structural steel is expressed architecturally."
- Other reported counts (search summaries, not checked against a primary source): 520 indoor seats plus 90 on
  the covered patio; about 300 outdoor seats; 25% of dining seats can open to the outside. Tech Dining lists it
  as all-you-care-to-eat, Mon-Fri 7-23 and Sat-Sun 9-21.

### Entrances
- **Main door: north-east corner, Level 1, under the "WEST VILLAGE" letters.** Local position about
  (-681, -541), on the north facade, facing **north** (compass 0).
  - The Stinger campus bus stops at the curb right in front (enr_1).
  - It is two pairs of full-height glass doors in silver aluminium frames. They are set back under the
    cantilevered porch decks of Levels 2 and 3 and the big flat roof canopy (uc_3, enr_1, dn_wv_main).
  - Inside the glass you see wood-lined walls (#B07A4A) and warm glass globe pendants. That is the vestibule.
    It is about 4 m deep, with an inner set of doors (inferred).
  - Brushed-steel capital letters **"WEST VILLAGE"** stand on the beam over the open walk-through just east
    of the doors. That walk-through leads to the courtyard.
  - West of the doors is the **translucent corrugated polycarbonate stair tower** (#C9D0D3). It is about
    6 m wide; at night it glows warm, and a wood-lined stair shows through a tall slot window.
  - Floor y is about 4.3.
- **East courtyard doors, Level 1.** Several pairs of glass doors in the X-braced curtain wall, at about
  x -676, z -535..-515, facing **east**. They open onto a concrete terrace with lime-green rocking chairs, two
  big umbrellas and black mesh chairs, then broad concrete steps down to the lawn (uc_2, uc_6).
- **Level 2 and Level 3 bridges** on the south and west, where the ground is higher. They are at grade with
  the residence-hall side and the Eco-Commons. A "Bioswale bridge" is named in the AIA text. Exact positions
  were not found (inferred: south face about z -493, and west face about x -715).
- **Music annex doors.** Glass doors along the annex's north face, onto the courtyard (uc_4, uc_5).

### Plan
Three levels, stacked. Floor-to-floor is about 4.3 m (12.8 m / 3).

| level (floor y) | what is there (sources) | size used |
|---|---|---|
| L1 (~4.3) | Entry vestibule, grab-and-go / bakery retail (formerly Panera "near the 1st floor main entrance"), lounge and study seating along the east glass, the painted feature stair, east courtyard terrace. After the 2025 refresh: an expanded salad bar and a dessert station with soft serve (search summary, unverified). | main block 39 x 48 |
| L2 (~8.6) | Main all-you-care-to-eat dining: the servery stations, kitchens, and dining along the east glass with OSB booth "porches". Reading room / quiet study (photo shows a blue carpet and glass wall). Bridge to the south/west. | 39 x 48 |
| L3 (~12.9) | Coffee bar (Starbucks in 2018-2023), event room with the ATLANTA mural, 3rd-floor terrace with a skyline view, group rooms. Bridge. | 39 x 48 + terraces |
| Music annex | Four music classrooms; reservable Ensemble Room; outdoor stage onto the lawn. | 30 x 18 |

How the spaces connect:
- From the main door, go south along the east glass on L1. The **painted feature stair** rises from L1 to L2
  near the south-east (it shows through the glass in uc_2 and uc_6, close to the music annex). At the top is
  the servery.
- A second flight with "COFFEE / CAPPUCCINO / REFRESH" painted risers goes on up to L3 (lf_N23).
- The polycarbonate stair tower by the main door is a second, enclosed stair (inferred: egress, but open to
  use).
- The swipe / check-in point for the all-you-care-to-eat area was not found. Put a host stand at the top of
  the feature stair on L2 (inferred).

ASCII, Level 1 (entry), north up. One character is about 1.5 m east-west; one row is about 3 m north-south.

```
            x: -715                         -676      -660        -645
 z -541     +----------[poly stair]=[MAIN]==+..WEST VILLAGE letters..      N
            |  back of house /      |vest.| :  walk-through to          ^
            |  service (inferred)   +-----+ :  courtyard                |
 z -533     |                             |=]  terrace, rockers,
            |   grab-and-go / bakery      |=]  umbrellas  ~~~~~~~~
            |   + dessert (L1 retail)     |=]  steps   LAWN  (ping-
 z -524     |                             |=]          pong table)
            |   lounge / study seating    |=]                  basin,
            |   along X-braced east glass |=]                  fire pits
 z -515     |                         //  |=]  terrace
            |       painted feature  //   |   +-----------------------+
 z -509     |       stair up to L2  //    |   |  MUSIC ANNEX           |
            |  (into the hill: L2 at      |   |  4 classrooms,         |
 z -500     |   grade on S and W)         |   |  Ensemble Room, stage  |
 z -493     +-----------------------------+   +-----------------------+
                 ^ L2/L3 bridges on the S and W sides (higher ground)

 MAIN = main door about (-681, -541), facing north
 |=]  = glass doors to the east courtyard terrace
 //   = painted feature stair (position inferred from exterior photos)
```

ASCII, Level 2 (dining), north up, same scale. The zoning is inferred: the kitchens go into the hill on the
west, and the dining sits on the bright east glass, as the photos show.

```
            x: -715                         -676
 z -541     +-----------------------------+=== porch deck (cantilever, NE)
            |  KITCHENS / back of house   |
            |   (inferred)                |  dining tables, yellow / plum /
 z -530     |-----------------------------|  lime chairs, OSB booth porches,
            | SERVERY: LOCAL CHEF | grill |  X-braced glass, skyline E
            | FARMHOUSE | SPICE TRAIL ... |
 z -518     |  (station row, open kitchens)  |
            |                     [host?] //  <- top of feature stair
            |  reading room (quiet wall)  |
 z -500     |                             |=== terrace
 z -493     +-------------[bridge]--------+
```

### Walkable set (ranked by how much students would recognise them)

**1. Servery stations (L2).** A row of open-kitchen counters about 30 m long and 8 m deep, ceiling about
3.6 m to the exposed deck. Photos are from 2018 (lf_N30, cc_5, cc dining-2).
- Floor: polished grey concrete, #A8A49C. Painted footprints in yellow (#E3C23B), blue (#4F7FB5) and grey
  (#8E8E8E) lead between stations.
- Station fronts, each different:
  - **"LOCAL CHEF"**: gold capital letters (#D7A63A) on an OSB sign band (#C9A267). Under it, yellow
    (#E2C531) and yellow-green (#B5C43A) mosaic tile, an open kitchen and a stainless hood.
  - **"FARMHOUSE"**: white letters on a reclaimed wood wall (#8A5A3C) inside an orange frame (#E07A2E).
  - **"Spice Trail"**: blue-grey glazed brick (#7F98A6), with open shelves of glass jars in teal (#2A9D8F),
    red (#C8423A), yellow (#E3C23B) and green (#7BB04A).
  - A chalkboard mural of a bicycle with the words **"Fresh Bread baked daily"**.
- The station names have changed since 2018. Tech Dining's current list: Ginger & Spice, The Leaning Tower
  of Tech, Tech Taqueria, White & Gold Grill, Mindful Bytes, Ramblin' Coffee and Sweets (and possibly Wreck
  Stop). I have no photos of the current signs. Keep the 2018 sign styles (OSB band, gold or white capitals,
  coloured tile) and use the current names.
- Fixtures: white industrial dome pendants (#F2F2EE) over the counters, stainless sneeze guards, white
  exposed ducts and cable trays, big silver HVLS ceiling fans.
- What people do: line up, swipe in, fill plates, argue about which station is best.

**2. Main dining by the X-braced glass (L2 and L3).** About 39 x 14 m along the east wall, ceiling about
4 m to the white steel deck (lf_N27, cc_4, uc_4).
- Floor: polished concrete, #A8A49C.
- East wall: a full-height glass curtain wall with white X-bracing (#F2F2EE). Beyond it: the courtyard, the
  brick halls and the Midtown skyline to the east.
- Structure: white exposed steel beams and deck, silver spiral ducts (#C7CACC), dome pendants and large
  ceiling fans.
- Booth "porches": little open pavilions made of OSB panels (#C9A267) with slatted tops. Inside are brown
  leather (#6B4430) or plaid banquettes.
- Tables: light maple-look tops (#D9BF94). Chairs in yellow (#D8C62A), plum (#7A2F4E), lime (#9CC93A)
  and orange (#E07A2E). Some tall tables with lime and green stools.
- Signs: none inside the dining area itself (photos). Outside on the facade, vertical black banners
  (#1E1E1E) with gold text (#D4A52A): "WEST VILLAGE".
- What people do: eat, study for hours with laptops, meet friends after the gym or practice.

**3. Painted feature stair (L1 to L2, then L2 to L3).** About 2.2 m wide; open white steel stringers and
rails (cc stairs, lf_N23).
- Risers are painted white (#F4F1EA), with big stencil words in orange (#E8832A) and yellow (#E3C23B):
  **"FOOD", "YUMMY", "DELICIOUS", "HEALTHY", "SAVORY", "THIS WAY"** with an arrow. The lowest steps have
  diagonal stripes.
- The upper flight has OSB treads (#C9A267) and the risers **"COFFEE", "CAPPUCCINO", "ESPRESSO",
  "REFRESH"**.
- Light: daylight from the east glass.
- What people do: walk up into the servery. The words read only as you climb, which makes a good
  first-person moment.

**4. Third-floor terrace and coffee bar (L3).** Terrace about 25 x 5 m under the roof canopy, at about
y 12.9 (hg_dsc1728, lf_013, lf_N21, uc_6).
- Floor: concrete (#B5B1A8). Guards: perforated white metal panels (#E9E9E6) topped with a wood bench rail
  (#A97C50).
- White round steel columns (#F2F2EE). The underside of the canopy is light wood-look slats (#D8C3A0), with
  ceiling fans.
- Seating: long tables, galvanised Tolix-style chairs (#9EA3A6) and bar stools along the rail.
- View: south-east to the Downtown towers, including the Bank of America Plaza.
- Inside next to it: the event room. It has a large grey-green chalkboard-style mural (#4B5A55, white lines)
  of the Atlanta skyline with the word **"ATLANTA"** and landmark labels, and glass doors to the terrace
  (hg_dsc1784).
- What people do: sunset coffee, study groups, events, photos of the skyline.

**5. Level 1 grab-and-go / dessert area and the courtyard doors.** About 30 x 12 m inside the east glass,
ceiling about 4 m (uc_2, uc_6, lf_N21; interior layout not photographed).
- The same concrete floor, white steel and dome pendants. Glass doors to the terrace.
- Terrace furniture: lime-green rocking chairs (#9CC93A), black mesh chairs, umbrellas.
- What people do: grab a coffee or soft serve, wait for the Stinger, go out to the lawn.
- Interior detail is inferred from the architects' text and the exterior photos.

**6. Reading room with the "quiet" wall (L2).** About 10 x 8 m, ceiling about 3.4 m, with acoustic slats
(lf_N32, cc revised, cc EGD wall).
- Floor: blue carpet (#3A4E7A) with a lighter stripe (#C97A4A).
- Walls: white (#F2F0EA). Floating wood bookshelves (#B88A5A) full of books.
- One glass wall onto a lounge with yellow and plum chairs.
- Feature wall (black #1E1E1E and yellow #E3C23B graphic type): "shhh...", "SHHH...", "TICHO",
  "quiet as a mouse", "read more", "TIME to READ", "lire souvent", "silencio", "You got this",
  "Bienvenue mon ami! à la bibliothèque", "BOOKWORMS UNITE!", "HIT the books".
- Furniture: long wood tables and white shell chairs (#F4F4F2).
- What people do: quiet study. The room is open for study 6-9 pm (Unplugged Reading Room, reservable).

### Signature details (ranked)
1. **The glowing glass box at dusk**: three floors of warm light behind white X-bracing, under one huge
   flat roof canopy (uc_2, uc_4, uc_6).
2. **The painted stair risers**: "FOOD / YUMMY / DELICIOUS ... THIS WAY" and "COFFEE / CAPPUCCINO".
3. **OSB everywhere**: sign bands, booth "porches" with slatted tops, stair treads. It is the building's warm
   material.
4. **Colourful chairs**: yellow, plum, lime and orange on grey concrete.
5. **The translucent corrugated stair tower** at the main door, glowing at night.
6. **The 3rd-floor skyline terrace** with the perforated white guard and wood rail.
7. **The "ATLANTA" chalkboard skyline mural** in the 3rd-floor event room.
8. **Vertical black "WEST VILLAGE" banners** with gold text on the courtyard columns.

### Mood
Bright, loud and young. A big glass barn of concrete, white steel and plywood, full of colour and people.
Daylight pours in from the east. At night the whole building glows gold over the lawn. It feels newer and
more relaxed than Nav: a place to stay for hours, not just to eat.

### Gameplay hooks and traditions
- **Nav vs Willage (DESIGN.md).** West Village is the Willage team's base, Buzz Gold #EAAA00. Put a gold team
  banner or scoreboard at the top of the painted stair. Joining the team happens at the host stand.
- **"THIS WAY" stair.** The words on the risers point players up to the servery; use them as the tutorial
  path from the main door.
- **Station hop.** A small quest: visit each station sign and collect a plate item. Use the current station
  names, not logos. Do not copy Tech Dining logos.
- **Sunset terrace.** A timed bonus for being on the L3 terrace at in-game sunset, looking at the skyline.
- **Courtyard.** Rocking chairs, a lawn ping-pong table (uc_4 shows one), fire pits and the water basin, and
  impromptu music from the annex stage.
- **Stinger stop.** The bus stops at the main door: a fast-travel point.
- **Quiet room.** NPCs say "shhh..." if the player runs or jumps in the reading room.
- Do not reference the October 2025 West Village staff incident. Do not use real staff names or real meme
  accounts.

### Photos viewed
Every file below was opened with the Read tool. Positions are local; headings are compass directions.

- lakeflato.b-cdn.net/wp-content/uploads/2024/12/LakeFlato-GTechCommons-013-1440x960.jpg - WV/lf_013.jpg -
  golden hour on the upper east terrace, with the skyline - on the L3 terrace, looking north-east.
- lakeflato.b-cdn.net/wp-content/uploads/2024/12/15009_P_N21_board-720x480.jpg - WV/lf_N21.jpg - L2 terrace
  along the X-braced glass, with the music annex and lawn below - on the terrace near its north end, looking
  south.
- .../15009_P_N23_board-576x720.jpg - WV/lf_N23.jpg - stair risers "COFFEE", "CAPPUCCINO", "REFRESH" on OSB
  treads - at the foot of the upper flight, looking up.
- .../15009_P_N27_board-720x480.jpg - WV/lf_N27.jpg - dining by the X-braced glass: OSB booth porch, yellow
  and plum chairs, HVLS fan - in the dining area, looking north-east.
- .../15009_P_N30_board-720x480.jpg - WV/lf_N30.jpg - "LOCAL CHEF" station with yellow tile, Farmhouse at
  right, jar shelves, green stools - in the servery seating, facing the stations (heading unknown).
- .../15009_P_N32_board-720x482.jpg - WV/lf_N32.jpg - reading room: bookshelves, blue carpet, glass wall to a
  lounge - in the room, looking towards the glass.
- hg.gatech.edu/sites/default/files/images/_DSC1784%20%281%29.jpg - WV/hg_dsc1784.jpg - L3 event room with the
  "ATLANTA" chalkboard skyline mural, 2018 event - in the room, facing the mural.
- hg.gatech.edu/sites/default/files/images/_DSC1728_retouched.jpg - WV/hg_dsc1728.jpg - L3 terrace: perforated
  guard, wood rail, white columns, fans, Downtown towers - on the terrace, looking south-east.
- hg.gatech.edu/sites/default/files/images/_DSC1698.jpg - WV/hg_dsc1698.jpg - OSB wall and plaid banquette -
  in the dining area, facing the booth.
- coopercarry.com/wp-content/uploads/2018/04/Georgia-Tech-Dining-Commons-4-1.jpg - WV/cc_4.jpg - upper dining
  area with coloured chairs and white structure - inside, looking along the glass.
- coopercarry.com/wp-content/uploads/2018/04/Georgia-Tech-Dining-Commons-5-1.jpg - WV/cc_5.jpg - "LOCAL CHEF"
  and "FARMHOUSE" servery - in front of the stations.
- coopercarry.com/wp-content/uploads/2018/04/georgia-tech_west-village-dining-2.webp - WV/cc_georgia-tech_west-village-dining-2.jpg -
  "Spice Trail" counter, jar shelves, "Fresh Bread baked daily" bicycle mural, floor footprints - in the
  servery aisle.
- coopercarry.com/wp-content/uploads/2018/04/georgia-tech_west-village-dining-stairs.webp - WV/cc_georgia-tech_west-village-dining-stairs.jpg -
  painted feature stair with "FOOD / YUMMY / DELICIOUS / THIS WAY", booths beside it - at the foot of the
  stair, looking up.
- coopercarry.com/wp-content/uploads/2018/04/georgia-tech_west-village-dining-revised.webp - WV/cc_georgia-tech_west-village-dining-revised.jpg -
  study area and reading room - inside, looking towards the glass.
- coopercarry.com/wp-content/uploads/2018/04/ga-tech-west-vilage_EGD-wall.webp - WV/cc_ga-tech-west-vilage_EGD-wall.jpg -
  the multilingual "quiet" graphic wall - facing the wall.
- dining.gatech.edu/sites/default/files/styles/main_image_/public/main_image/2023-08/51746329430_608cbce266_o_0.jpg -
  WV/dn_wv_main.jpg - north facade: canopy, polycarbonate stair tower, "WEST VILLAGE" letters, people at the
  main door - on the north sidewalk, west of the door, looking south-east.
- uzuncase.com/wp-content/uploads/2020/10/Georgia-Tech-West-Village-Dining-Commons-1.jpg - WV/uc_1.jpg -
  north facade and courtyard edge at dusk, the music annex at left - on the street north-east of the
  building, looking south-west.
- ...Dining-Commons-2.jpg - WV/uc_2.jpg - east glass at dusk: three lit floors, "WEST VILLAGE" banners,
  terrace with lime rocking chairs; the feature stair shows through the L1 glass at the near (south) end -
  on the lawn near the south-east, looking north.
- ...Dining-Commons-3.jpg - WV/uc_3.jpg - full north facade: main door under the porch decks, letters, glowing
  polycarbonate stair tower west of the door - across the north street, looking south.
- ...Dining-Commons-4.jpg - WV/uc_4.jpg - courtyard lawn, east glass with X-bracing, music annex at left,
  ping-pong table on the lawn - at the east end of the lawn, looking west.
- ...Dining-Commons-5.jpg - WV/uc_5.jpg - wide view of the music annex and main block at sunset - at the
  south-east lawn corner, looking north-west.
- ...Dining-Commons-6.jpg - WV/uc_6.jpg - east glass close up at dusk; terrace, steps and banners - at the
  annex corner, looking north-east along the facade.
- enr.com/ext/resources/Issues/Southeast_Issues/2018/10-October/29-October/HigherEd_Best_GaTechWest-Village_1_Photo-C.jpg -
  WV/enr_1.jpg - main door close up: two pairs of glass doors, letters, porch decks, polycarbonate stair, a
  Stinger bus at the curb - on the north curb, looking south.
- Also opened, not counted: a Cooper Carry staff portrait (StephenCarlin-011_web-1.jpg). It was irrelevant
  and was deleted; it is not described here. The AIA Georgia image link returned XML and was deleted
  unopened.
- Crops made from the files above (not counted again): cc stairs left, cc servery left.

Total distinct images opened: 23. No interior photos of West Village exist on Wikimedia Commons (checked).

### Inferred / Open questions
- Inferred: which level holds which function, except where a source states it (L1 retail near the main
  entrance; L3 coffee; servery on L2, per the dining notes). No floor plan was found.
- Inferred: the feature stair position (from exterior dusk photos), the kitchens on the west, and all
  ceiling heights (from 12.8 m over 3 levels).
- Open: the current (post-2025) station signs and layout. All servery photos are from 2018.
- Open: where the swipe / check-in point is.
- Open: the exact positions of the L2 and L3 bridges.
- Open: the inside of the polycarbonate stair tower and the vestibule finishes (only seen through glass).

| space | size m | ceiling m | floor | walls | one-line look |
|---|---|---|---|---|---|
| Servery (L2) | 30 x 8 | 3.6 | concrete #A8A49C, painted footprints | OSB band #C9A267, tile #E2C531 / #B5C43A, glazed brick #7F98A6 | open kitchens with gold-lettered OSB sign bands |
| Dining by the glass (L2/L3) | 39 x 14 | 4.0 | concrete #A8A49C | glass, white X-bracing #F2F2EE, OSB booths | colourful chairs, white steel, skyline through braced glass |
| Feature stair | 2.2 wide, 2 flights | n/a | white steel / OSB treads | risers #F4F1EA with orange #E8832A words | "FOOD ... THIS WAY" painted risers |
| L3 terrace + coffee | 25 x 5 | ~4 (canopy) | concrete #B5B1A8 | perforated guard #E9E9E6, wood rail #A97C50 | skyline sunset deck under a slatted canopy |
| L1 grab-and-go + courtyard doors | 30 x 12 | 4.0 | concrete #A8A49C | glass, white steel | quick food by doors onto the lime-rocker terrace |
| Reading room | 10 x 8 | 3.4 | blue carpet #3A4E7A | white #F2F0EA, black/yellow type wall | bookshelves and a multilingual "shhh..." wall |
