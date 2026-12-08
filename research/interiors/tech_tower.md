## Tech Tower (Lettie Pate Whitehead Evans Administration Building): inside

Researched 2026-12-02. Frame: local metres, +x east, +z south, y up. Exterior notes: `research/tech_tower.md`.
OSM way w42706709, anchor (243.55, 253.9). Photo files are in the agent scratchpad under
`.../scratchpad/refs/interiors/tech_tower/` (abbreviated `TT/` below). No photos are in the project.

Exterior facts reused here (from `research/tech_tower.md` and world.json):
- The front terrace is at about y 17.5. The porch floor is about +1.5 m higher, so y is about 19. Main storeys
  average 4.6 m floor to floor. The garden level is about 3 m below the terrace.
- Tower base x 239.6..247.5, z 249.4..257.1. Portico front about z 258.9.
- Chapel wing (now the Registrar) x 236.3..251.0, z 218.4..231.5, with an octagonal bay on the north end.
- West wall x about 226 (z 245..257) and x about 228 (z 231..245). East polygonal bay reaches x 266.4
  (z 243.5..250.4). The Bradley Building is attached at the north-east.

Main plan sources:
- **1889 plan** by G.G. Crawford, from the 1888-89 annual (TT/h_gtanno188889-32b.jpg). It labels the
  first-floor rooms. The 1888 text says: "Entering, you look across the hall through the double door into
  the chapel."
- **1955 first-floor plan**, sheet A-2, and **2011 photos** (Figs. 3-123..3-134), both from the GT Historic
  Structure Report (HSR). I read the HSR PDF (repository.gatech.edu) with HTTP byte-range requests and a
  small parser of my own. That parser pulled the embedded JPEG streams out as image files. The PDF was never
  opened, rendered or executed. I looked only at the extracted JPEGs, with the Read tool.
- **GT News "Renovating Tech Tower" (2017)** and **SSOE project photos** show the 2016-17 renovation finishes.
  **GT News "Hidden Georgia Tech: Tech Tower" (2016)** shows the tower rooms.

### Entrances
- **Main door: south portico, first floor.** Local position about (243.6, 254.5). It is in the south face of
  the tower base and opens south (compass 180) onto the granite steps and Tech Green side.
  - You climb about 9 granite steps to a porch inside the tower arches, about 3.3 m deep, with a variegated
    marble tile floor and a pink marble centre column (exterior notes).
  - The door is a pair of glass doors in dark bronze/black aluminium frames, round-arched, with a glazed
    fanlight above. There is a small square window on each side (hsr_3-123, hsr_3-127).
  - It opens into the **vestibule** in the tower base, about 5.8 m (E-W) x 7.5 m (N-S). A black entry mat lies
    inside the door. Floor y is about 19.
  - The north end of the vestibule has the **original 1888 double doors**: about 3 m tall, 6-panel, honey
    stained. They stand open, and the lobby is behind them (hsr_3-125, hsr_3-126).
  - This is the ceremonial door, and the one in every photo. It is probably not the busiest door (see the next
    item).
- **North garden-level door, on Uncle Heinie Way.** It is next to Highland Bakery, about 3 m below the terrace.
  This is the everyday step-free route: in through a marble corridor, then up by elevator (inferred from the
  r01 sign "Highland Bakery / Conference Room HB1" and the 2017 feature text). No exact position was found;
  it is roughly x 236..250 on the north side of the chapel wing, z about 216 (inferred).
- **West arched door, first floor.** About (226.5, 245.8), facing west (270). It is a single arched glass
  door at the west end of the cross corridor, the same pattern as the main door. It is visible straight down
  the corridor in hsr_3-130.
- **East exit stair (1965) door.** A wood door on the east side of the vestibule (hsr_3-124) opens to the
  1965 exit stair in the old SE "Office" room. It is an exit, not an entry.

### Plan
First floor (entry level). Room names follow the 1889 plan, with present use after the slash.

| space | local extent (x, z) | w x d x ceiling (m) | notes |
|---|---|---|---|
| Portico | 240..247.5, 254.5..258.9 | 7 x 3.3 x ~5 (arch) | outside, behind the tower arches |
| Vestibule | 240.6..246.4, 247..254.5 | 5.8 x 7.5 x ~4.2 | tower base; tray ceiling |
| Lobby (old double-stair hall) + cross corridor | 236.5..250.8, 238.5..247.5 | 14 x 9 x 4.0 flat / ~4.3 coffers | the twin stairs were removed in 1964 |
| West corridor | 226.5..236.5, ~244.5..247.5 | 10 x 2.8 x ~3.6 | ends at the west arched door |
| East offices / polygonal bay | 250.8..266.4, 238..251 | ~15 x 12 | old Physics rooms; now offices (not public) |
| Registrar / Public Hall (former chapel) | ~237..250.5, 218.4..238.5 | ~14 x 17 (+ octagonal bay) x ~6 | Room 104, Mon-Fri 9-4 |

How the spaces connect, south to north on one axis: portico, main door, vestibule, the 1888 double doors,
the lobby, the "REGISTRAR" double doors (door 104), the Registrar hall, and finally the octagonal bay. The
cross corridor runs west from the lobby to the west door, and east to the offices. The elevator is on the
east side of the lobby; the 2017 car is in a small alcove under a lower soffit (r03). The public stair is the
2016 fire stair; its position is not pinned down (inferred north-east of the lobby). Upper floors are dean
suites and are not public.

ASCII, first floor, north up. One character is about 1 m east-west; one row is about 2 m north-south.

```
                 x: 226       237     243.6     251             266
                               _.-'''''-._                              N
 z 218                        /  octagonal \                            ^
                             |     bay      |                           |
 z 222                       |              |
                             |  REGISTRAR   |
                             |  hall, Rm104 |
                             |  (former     |
                             |   chapel)    |
 z 236                       |              |
 z 238.5    +--------+-------+===[ 104 ]====+--------------.
            | W room |    LOBBY  (old double-  |  EL  | E offices  \
            | (coats,|    stair hall)  []   [] | (old Physics)     \  bay
 z 244    W(=================== cross corridor ===================)   > x 266
  door ->   +--------+-------+==[1888 dbl dr]=+-------+           /
 z 247.5                     |                |exit   |----------'
                             |   VESTIBULE    |stair  |
                             |  (tower base)  |(1965) |
 z 254.5                     +=====[MAIN]=====+-------+
                             |  portico/arches|
 z 258.9                     +--granite steps-+
                                    v  S  (Tech Green side)

 []  = free-standing square columns about 0.45 m, cased white
 EL  = elevator: old car (2011) faced the lobby centre; 2017 car is in an alcove
 W(  = west arched door about (226.5, 245.8)    MAIN = main door about (243.6, 254.5)
```

Other levels (only the public or famous parts):
- **Garden level, y about 14.5.** A long public corridor from the north door, about 2.4 m wide and 3.2 m high.
  Floor: grey-veined white marble tiles in running bond. Walls: cream. It has white cased openings, shallow
  display niches and track lights (r01). Off it is conference room HB1, which has an exposed granite rubble
  wall from the old foundation (r11). In 2015 the same corridor had a black-and-white diamond tile floor with
  framed photos (r02).
- **2nd floor.** College of Sciences dean, Room 233. Grey carpet, a Persian rug, a TV screen, and the
  re-exposed round arch of the original library (r06, r07). Not public.
- **3rd floor.** College of Engineering dean suite. A glass wall, an original timber post, maple panels with
  "COLLEGE OF ENGINEERING" letters, and a Buzz statue in white shutter shades (s_465x500_2). Not public.
- **4th floor.** Conference room with a long wood table and glass walls (s_465x500, s_835x500_2).
- **Tower, above the 4th floor (Hidden GT 2016).** No public access. Three rooms, one above the other:
  1. A windowless brick room, reached by stair and hatch (hgt_019).
  2. A wooden ladder leads up to a brick room with windows on three sides, yellow conduit, spare neon tubes,
     and a mousetrap chained to the floor (hgt_020, hgt_021, hgt_022).
  3. The top room has round-arched windows on four sides and a dark plank pyramid roof with a ladder up into
     the finial. ANAK seniors' signatures are chalked on the boards. A Technique from 13 April 1990 is tacked
     to a beam (hgt_028, hgt_036, hgt_042, r09).
  The windows look out through the yellow returns of the "TECH" letters to Midtown, Downtown and Bobby Dodd
  stadium (hgt_027, hgt_033, hgt_034, hgt_040).

### Walkable set (ranked by how much students would recognise them)

**1. Main lobby (old double-stair hall) with the REGISTRAR doors.** About 14 x 9 m, ceiling 4.0 m (flat
soffit) and about 4.3 m in the coffers.
- Floor: light white-oak strip floor, #B9875A, since 2017 (r03, s_835x500). In 2011 it was a red-brown
  cherry-like floor, #7A3524 (hsr_3-127..130).
- Walls: warm tan, #C8A982 (2017; 2011 was cream, #E9E4BC). White beadboard wainscot about 1.1 m high
  (#F3F0E6) with a cap rail. White crown moulding.
- Ceiling: tray coffers lined with acoustic tile (#ECEAE3), recessed downlights, and big alabaster bowl
  pendants about 1 m across (#F1E6D2), hung on chains.
- Columns: free-standing square columns about 0.45 m, cased white with beadboard bases.
- Doors: oak 3-panel office doors (#A86A3A) in wide white casings. On the north wall, tall wood double doors
  under brass-look letters **"REGISTRAR"** (a serif face, about 0.2 m high). Through the open doors you see a
  service counter in front of an orange woven feature wall (#D9773A) (s_835x500).
- Furniture (2017): a lounge group. Dark grey sofa (#4A4A4C) with an orange pillow, two beige armchairs
  (#CDB894), black side chairs, a glass coffee table and a striped beige rug. A row of four framed
  black-and-white campus history photos in black frames.
- Display: a long black console table (#1E1A18) with an acrylic case. Inside is a dark iron artefact; I could
  not read its label (r03).
- Elevator: in an alcove on the east side with a lower soffit; brushed steel doors. The 2011 car had an
  antique semicircular floor dial above the door (hsr_3-129).
- Light: no windows of its own; light comes in through the vestibule door and the corridor end doors.
  Warm, even, office light.
- What people do: queue for the Registrar, wait on the sofa, give campus tour groups a look, and cut through
  between Tech Green and the west side.

**2. Entrance vestibule (tower base) and portico.** Vestibule about 5.8 x 7.5 x 4.2 m.
- The same floor, wainscot and wall colours as the lobby. Tray ceiling with one alabaster pendant.
- The arched glass main door is centred on the south wall, with a small square window on each side
  (hsr_3-123).
- West wall: a gilt-framed portrait (#B08A3E frame) under a brass picture light. The sitter is not identified;
  model a generic dark portrait.
- East wall: the wood door to the exit stair, a stainless wall drinking fountain and a restroom sign
  (hsr_3-124). An exit sign hangs over the door.
- North wall: the open 1888 double doors, honey-stained 6-panel, #A8622E.
- Portico outside: marble tile floor (variegated grey/white, #CFCAC0), red brick arches (#8B3F2C) with
  granite trim (#B9B4A8). Pink marble centre column (#C99A8E).
- What people do: photos on the steps, and the first step inside on campus tours.

**3. Registrar hall (former chapel / Public Hall, Room 104).** About 14 x 17 m plus the octagonal bay;
ceiling about 6 m (inferred, from the window heights).
- Very tall round-arched windows with fanlight transoms on the east, west and north. White blinds.
- Original beaded wainscot from 1888, painted white (hsr_3-134).
- 2011: grey cubicles, a dropped grid ceiling (#EFEDE6), brown carpet (#5E5248) and a walk-in vault door
  with a keypad on one wall (hsr_3-131..133). The 2017 layout behind the counter was not photographed;
  I only saw the counter and the orange feature wall (s_835x500).
- Walls: pale yellow, #EADFA6 (2011).
- Game: model the counter zone as the public part, about 14 x 4 m, just inside door 104. Put a glass counter
  front in front of the orange woven wall. Block the rest behind it (inferred).
- What people do: transcripts, enrolment questions, forms.

**4. West cross corridor and west arched door.** About 10 x 2.8 x 3.6 m.
- The same wainscot and floor as the lobby. A white tray ceiling with a row of downlights.
- A small console table with a lamp against the wall (hsr_3-130). The arched glass door at the far end makes
  a bright vanishing point.
- What people do: walk through between Tech Green and the Savant / Carnegie side (inferred).

**5. Garden-level marble corridor (north door, Highland Bakery side).** About 30 x 2.4 x 3.2 m (length
inferred).
- Floor: white marble rectangles in running bond (#E6E3DD) with grey veins (#9C9C98).
- Walls: cream, #F1EBDD. White casings. Recessed display niches. Linear slot diffusers and track lights in
  a white ceiling.
- Doors: dark wood doors with a frosted glass panel (#5A3424).
- Signs: a small wall plaque, "Highland Bakery / Conference Room HB1" (r01 crop).
- Conference room HB1: a rough granite rubble wall (#8E8A84), a wood table and black mesh chairs (r11).
- What people do: come in from Uncle Heinie Way, pick up a bakery coffee, go to the elevator.

**6. Tower top room (secret / T-steal).** About 6 x 6 m at the floor (inside the 7.9 m tower), with a
pyramid roof about 8 m high.
- Walls: old red-brown brick (#7B3B2A). A worn plank floor (#9C8F7A). Dark wood roof boards (#5A3B26)
  with white chalk signatures.
- Small round-arched windows on all four sides, painted frames.
- A ladder up into the finial. Yellow sign returns (#E8C12A) right outside the windows. Bundled cables,
  dust, and a mousetrap on a chain.
- Not public. Use it as a locked, earned secret (see hooks).

### Signature details (ranked)
1. **The REGISTRAR double doors** at the end of the lobby, with the orange woven wall glowing behind them.
2. **The 1888 double doors**, honey-stained, about 3 m tall, found in the 2010 renovation. They frame the axis
   main door, vestibule, lobby, Registrar.
3. **The arched glass main door with its fanlight**, seen from inside: a bright arch of green trees in a
   cream room.
4. **White beadboard wainscot everywhere**, with tan walls and big alabaster bowl pendants.
5. **The old elevator floor dial** (2011 only). It is a nice optional prop: a brass semicircle with an arrow.
6. **The garden-level granite rubble wall**: the building's foundation, shown off.
7. **The tower top**: chalk signatures, the 1990 Technique, the mousetrap and the yellow letter returns.
8. **The black console with the acrylic display case** in the lobby.

### Mood
Quiet, warm and formal. An 1888 building dressed as a polished front office: cream and tan walls, white
trim, honey wood, soft bowl light. Voices drop. You can see straight through it, from the green outside, past
two sets of doors, to the Registrar. Above it all is the opposite: a dusty brick and plank attic that
generations of students have climbed in secret.

### Gameplay hooks and traditions
- **Steal the T (traditional prank, now banned).** Hide the T-steal as a secret quest. Find the way up
  (locked fire stair, hatch, ladder), reach the top room, read the chalk signatures and the 1990 Technique, and
  look out through the yellow letter returns. Reward: a gold "T" collectible. Do not reward or show damaging
  the real letters; the game version can be "touch the T" only. Do not use real people's names from the
  signatures.
- **Registrar queue.** An NPC queue at door 104. Interact for a "transcript" flavour item or a timed
  "get your form stamped before 4 pm" errand.
- **First-day photo.** A photo spot on the portico steps facing south.
- **Through-line.** Line the axis up so that a player at the main door sees through the 1888 doors to the
  REGISTRAR doors. That reads well at low poly.
- **Elevator dial easter egg.** A brass floor dial that moves when the elevator runs.
- **Garden-level shortcut** to Highland Bakery: a coffee pick-up.
- **Buzz statue** in the 3rd-floor dean suite. It is not public, so show it only as a glimpse through glass,
  if at all.

### Photos viewed
Every file below was opened with the Read tool. Positions are local; headings are compass directions.
GT News feature = news.gatech.edu/archive "Renovating Tech Tower" (2017). Files are under
`news.gatech.edu/archive/sites/default/files/` with the file names shown (r10 under `pictures/feature_images/`).

- GT News feature, 18c10302-p1-015.jpg - TT/r01_garden_after.jpg - garden-level corridor after renovation:
  marble running-bond floor, cream walls, niche, dark wood door - standing at the north end of the corridor,
  looking south.
- GT News feature, 18c10302-p1-016_0.jpg - TT/r02_garden_before.jpg - a hand holding an iPad that shows the 2015
  corridor (diamond tile, framed photos) - the same spot as r01, looking south.
- GT News feature, 18c10302-p1-002.jpg - TT/r03_lobby_after.jpg - 2017 lobby: oak floor, tan walls, black
  console with an acrylic case, oak door, elevator alcove - in the lobby, looking north-east (inferred).
- GT News feature, 16c10303-p14-013.jpg - TT/r04_lobby_before.jpg - the same view in 2015: cherry floor - same
  spot, looking north-east.
- GT News feature, 18c10302-p1-006.jpg - TT/r05_newstair.jpg - the 2016 fire stair from above: white walls,
  khaki rails - at a landing, looking down.
- GT News feature, sciencesentrance-after.jpg - TT/r06_cos_entrance.jpg - 2nd-floor College of Sciences door:
  wood 3-panel door, Persian rug, TV - in the 2nd-floor corridor, facing the door.
- GT News feature, 18c10302-p1-010.jpg - TT/r07_cos_arch.jpg - re-exposed library arch into an office - in an
  office, looking through the arch.
- GT News feature, 16c10303-p14-029.jpg - TT/r09_inside_tower.jpg - tower top: plank pyramid, chalk names,
  arched windows - near the floor, looking up.
- GT News feature, techtowerbanner3.jpg - TT/r10_banner.jpg - aerial of the spire with the gold "TECH" letters
  and the feature title - from a drone south-west of the tower, looking down.
- GT News feature, 18c10302-p1-017.jpg - TT/r11_garden_conf.jpg - conference room HB1 with the granite rubble
  wall - at the room door, looking in.
- (r08, img_2812.jpg, came back as HTML. It was deleted unopened and is not counted.)
- ssoe.com/wp-content/uploads/ssoe-sw-georgia-tech-tech-tower-renovation_1300x615.png - TT/s_1300x615.jpg -
  exterior, west side and tower - on the ground south-west, looking up north-east.
- ...renovation_835x500.png - TT/s_835x500.jpg - lobby lounge with the "REGISTRAR" doors open and the orange
  woven wall - in the lobby south half, looking north.
- ...renovation_835x500_2.png - TT/s_835x500_2.jpg - conference room: long wood table, grey chairs, TV -
  at the table end, looking along it.
- ...renovation_465x500.png - TT/s_465x500.jpg - glass-walled conference room - in the corridor, looking
  through the glass.
- ...renovation_465x500_2.png - TT/s_465x500_2.jpg - College of Engineering reception: Buzz statue, glass
  wall, timber post, "COLLEGE OF ENGINEERING" letters - outside the glass door, looking in.
- ...renovation_570x435-1.png - TT/s_570x435-1.jpg - exterior west side, looking up - on the ground
  south-west.
- news.gatech.edu/archive/sites/default/files/uploads/images/gallery_images/16c10303-p14-019.jpg -
  TT/hgt_019.jpg - windowless brick room above the 4th floor: hatch, stair, ladder - in the room, looking at
  the hatch.
- ...16c10303-p14-020.jpg - TT/hgt_020.jpg - wooden ladder up to the next room - at the foot, looking up.
- ...16c10303-p14-021.jpg - TT/hgt_021.jpg - middle tower room: windows on three sides, floor hatch with a wood
  rail, yellow conduit - in a corner, looking across.
- ...16c10303-p14-022.jpg - TT/hgt_022.jpg - mousetrap chained to the floor - close up, at floor level.
- ...16c10303-p14-027.jpg - TT/hgt_027.jpg - twin sash windows framing Downtown towers - inside, looking out
  (about south-east).
- ...16c10303-p14-028.jpg - TT/hgt_028.jpg - top room: arched windows, plank pyramid, chalk names, a wood
  frame - in the room, looking across.
- ...16c10303-p14-033.jpg - TT/hgt_033.jpg - view out through a yellow letter return: a brick smokestack,
  Midtown, Bobby Dodd stadium - at a window, looking about east/north-east.
- ...16c10303-p14-034.jpg - TT/hgt_034.jpg - view through the letter returns: Bobby Dodd and Downtown - at a
  window, looking about south-east.
- ...16c10303-p14-035.jpg - TT/hgt_035.jpg - a person leaning out of a window between the yellow letters
  (person not named here) - outside the window, looking back in.
- ...16c10303-p14-036.jpg - TT/hgt_036.jpg - the inside of the plank pyramid with the finial ladder - on the
  floor, looking straight up.
- ...16c10303-p14-040.jpg - TT/hgt_040.jpg - a sign lamp housing and conduit outside a window - looking out
  and down.
- ...16c10303-p14-042.jpg - TT/hgt_042.jpg - a yellowed Technique, Friday 13 April 1990, tacked to a beam -
  close up.
- exhibit-archive.library.gatech.edu/gtbuildings/images/buildings/gtanno188889-32b.jpg -
  TT/h_gtanno188889-32b.jpg - 1889 floor plans with room labels - plan drawing.
- exhibit-archive.library.gatech.edu/gtbuildings/images/buildings/gtanno189899-139.jpg -
  TT/h_gtanno189899-139.jpg - 1899 plan - plan drawing.
- repository.gatech.edu HSR (bitstream e61a98bf-44c4-4434-bd5d-9b7c6106d150), extracted images:
  - TT/hsr_3-123_vestibule.jpg - vestibule with the arched main door, portrait, pendant - at the north end of
    the vestibule, looking south.
  - TT/hsr_3-124_vestibule_exitdoor.jpg - east wall: exit-stair door and drinking fountain - in the vestibule,
    looking east.
  - TT/hsr_3-125_vestibule_to_lobby.jpg - the open 1888 doors into the lobby - in the vestibule, looking north.
  - TT/hsr_3-126_orig_door.jpg - one 1888 door leaf; lobby beyond - in the vestibule doorway, looking north.
  - TT/hsr_3-127_lobby_to_vestibule.jpg - lobby, tray ceiling, 1888 doors, main door beyond - in the lobby,
    looking south.
  - TT/hsr_3-128_lobby_to_east.jpg - columns and doors to the east offices - in the lobby, looking east.
  - TT/hsr_3-129_lobby.jpg - old elevator with the semicircular floor dial - in the lobby, facing the elevator
    (east side).
  - TT/hsr_3-130_lobby_to_west.jpg - cross corridor to the arched west door - at the lobby's west edge,
    looking west.
  - TT/hsr_3-131_chapel.jpg, hsr_3-132_chapel.jpg, hsr_3-133_chapel.jpg - the former chapel as Registrar
    offices: cubicles, drop ceiling, tall arched windows, a vault door - inside, looking north, south and
    north-west.
  - TT/hsr_3-134_chapel_wainscot.jpg - original beaded wainscot under a window - close up.
  - TT/hsr_A-2_first_floor_1955.png - 1955 first-floor plan, drawn with north at the bottom - plan.
- Crops made from the files above (not counted again): r01 sign, r03 display case, 1889 first floor,
  A-2 north arrow, A-2 stair hall.

Total distinct images opened: 43 (10 GT News feature, 6 SSOE, 12 Hidden GT, 2 historic plans, 12 HSR photos
and 1 HSR plan). No interior photos of Tech Tower exist on Wikimedia Commons (checked).

### Inferred / Open questions
- Inferred: all ceiling heights except the 4.6 m floor-to-floor average. The Registrar ceiling (about 6 m) is
  from the window heights.
- Inferred: the extents in the plan table. They are scaled from the 1955 plan (a stretched scan, about 26.7
  px/m in x and 30.6 px/m in z) and fitted to the OSM footprint, so allow +-1.5 m.
- Inferred: the garden-level door position and corridor length, and which door gets the most daily use.
- Open: the current (2026) lobby furniture. The photos are from 2017.
- Open: the Registrar counter layout after 2017. Only the view through the doors was found.
- Open: the label text of the lobby display case.
- Open: the identity of the vestibule portrait.
- Open: where the public stair between floors is. The twin stairs were removed in 1964; the 1965 and 2016
  stairs are egress stairs.

| space | size m | ceiling m | floor | walls | one-line look |
|---|---|---|---|---|---|
| Portico | 7 x 3.3 | ~5 | marble tile #CFCAC0 | brick #8B3F2C, granite trim #B9B4A8 | arched porch behind granite steps, pink marble column |
| Vestibule | 5.8 x 7.5 | 4.2 | oak #B9875A (2011: cherry #7A3524) | tan #C8A982, beadboard #F3F0E6 | arched glass door, portrait, 1888 doors ahead |
| Main lobby | 14 x 9 | 4.0 / 4.3 | oak #B9875A | tan #C8A982, beadboard #F3F0E6 | bowl pendants, white columns, REGISTRAR doors |
| Registrar hall | 14 x 17 + bay | ~6 | carpet #5E5248 (2011) | pale yellow #EADFA6, beaded wainscot | tall arched windows, counter before orange woven wall #D9773A |
| West corridor | 10 x 2.8 | 3.6 | oak #B9875A | tan, beadboard | straight run to a bright arched door |
| Garden corridor | ~30 x 2.4 | 3.2 | marble #E6E3DD, veins #9C9C98 | cream #F1EBDD | long white marble hall, niches, granite room off it |
| Tower top room | ~6 x 6 | ~8 (pyramid) | planks #9C8F7A | brick #7B3B2A, boards #5A3B26 | dusty attic, chalk names, yellow letters outside |

### Game model (src/interiors/tech_tower.js), checked 2026-12-07
Photos re-viewed for this pass: s_835x500 (lobby looking north to REGISTRAR), r03 (lobby looking north-east: console,
elevator alcove, oak door), r05 (the 2016 stair from a landing).
- Built: portico doors (two arched glass doors, x 242.2 / 244.9), vestibule 5.8 x 7.1 x 4.2 m with the portrait, exit
  door and fountain; the open 1888 doors; lobby 14.3 x 8.9 m, beams at 4.0 m, coffers at 4.3 m, two cased columns, six
  bowl pendants, lounge, four framed photos, console with acrylic case, elevator alcove; REGISTRAR doors on the axis
  with the counter zone behind; west corridor 10 x 2.85 x 3.6 m to the arched west door; the 2016 stair up 2.3 m to its
  half landing and on to a closed second-floor door at 4.6 m.
- Corrected against the photos in this pass: REGISTRAR letters dark bronze (not gold); Registrar counter greige panels
  with a black top over a grey floor in front of the woven orange wall (no sign text there); open-frame black console
  with a lower shelf; dark elevator doors; wainscot wraps the alcove wings and runs either side of the vestibule
  opening; stair treads light grey with dark nosings and khaki balusters round an open well (was a solid wall).
- Still inferred: the stair's position (north-east of the lobby) and its 13 + 13 risers of 0.177 m.

### Review fixes, 2026-12-07
- Every open door leaf (the 1888 pair, the REGISTRAR pair, the stair door) now has a thin blocking collider, so the
  player and the camera stop at it. The paths stay clear: 2.4 m between the 1888 leaves, 2.2 m between the REGISTRAR
  leaves, and the stair door is reached along z ~242.9 (between the leaf end and the elevator alcove wing).
- The REGISTRAR doors stand open out into the lobby (s_835x500: the leaves cover the casing jambs on the lobby side and
  stand on the oak floor; the closers are on the lobby side, and the counter sits too close behind the doorway for an
  inward swing).
- The REGISTRAR letters sit straight on the wall, with no plate (s_835x500). The sign background is the tan wall with
  its AO at that height (#C0A37D), and the sign is laid out in the atlas so no dark sign is next to it.
- Footprint check: every room, the stair included (x 247.3..250.8, z 234..241.5), lies inside the Tech Tower outline
  (w42706709). Bradley (w42706705) only starts at x 250.9 and z 233.7 and below. When the position panel shows
  "W.C. & Sarah Bradley" on the stair landing, that comes from the UI's nearby-place heuristic, not from the footprint.
