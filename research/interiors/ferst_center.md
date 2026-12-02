## Robert H. Ferst Center for the Arts: inside

Researched 2026-12-02. Frame: local metres, +x east, +z south. Footprint (OSM w43332730 / world.json):
x -194.8..-153.6, z -84.3..-13.1 (about 41 x 71 m, long axis N-S), height 17.8 m (the fly tower). Opened 1992.
Lobby renovated 2016 (two walls removed, open study lobby) [HG16]; house renovated 2018 (all new seats,
accessible seating, paint, aisle lighting, carpet) [HG18, ARTS]. Photo files are under
`/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/interiors/ferst_center/`
(abbreviated `FC/` below).

Key sources: the 2024 Ferst Center Technical Specifications PDF (Wayback copy, contains the stage diagram, the
lobby diagram of Sept 2019 and the seating chart) and arts.gatech.edu photos. The building runs south (lobby) to
north (stage, loading); the audience faces **north**.

### Entrances
- **Main door (player entry): south doors**, local (-173.8, -14.4) (OSM entrance=main), on the south facade,
  facing **south** toward Smithgall / the Student Center across Ferst Drive. They sit in a door recess about
  3.9 m wide x 1.1 m deep in a red-brick gabled entry pavilion with cast-stone coping and a tall round-arched
  gridded window over the entry (arts_exterior_0). Sign: "FERST CENTER FOR THE ARTS" in white capitals on a
  black band over **two pairs of glass doors in navy frames**. Vestibule: the lobby diagram draws the doors
  straight into the lobby between two angled offices (FOH Manager on the west, Box Office Manager on the east);
  no separate airlock shown, so model a shallow 1.1 m recess and the doors only (inferred).
  Most-used: this one; it faces the student flow from the Student Center and the bus stops (inferred).
- **East Lobby doors**: double glass doors in the east wall of the East Lobby wing, about (-153.6, -22), face
  east onto the path at x about -151 (lobby diagram).
- **West Lobby exit**: stair + vestibule at about (-194, -26.7), face west (lobby diagram; position inferred
  from the footprint).
- Back of house: loading door on the west side of the stage (stage diagram "To Loading Dock"), about
  (-195, -62) (inferred). DramaTech Theatre is a separate venue at the NE of the block, POI (-164.3, -70.8);
  not modelled here.

### Plan
- **Lobby** (entry level, about y +0.3 above the plaza): a wide, shallow hall about **38 m E-W**, about **10 m
  deep** in front of the box office and **16-18 m deep** in the West Lobby and East Lobby wings (z -14..-30).
  Ceiling about 3.5-4 m (inferred). Centre: the main doors with the two angled offices; facing them across the
  lobby, a **curved rear wall bulging south** holding (west to east) the Women's Room, storage, the curved
  **Box Office** counter in the middle facing south, custodial, the Men's Room. NW and NE corners: "To Theatre"
  double doors into the house side aisles. Drapery lines can split the lobby into rooms for events.
- **Auditorium house** (about z -30..-55): 889 seats. Rows A-Q = 557 seats in three blocks with two aisles
  (since 2018); a **cross-aisle** with 10 wheelchair spaces; rows R-Y = 312 seats on a raised rear tier. The
  rear (cross-aisle) is at lobby level; the front rows step down to the stage (inferred from the lobby-level
  entry). House about 29 m wide at the rear, narrowing to about 18-22 m at the proscenium, about 25 m deep from
  the apron to the rear wall. Side corridors with stairs and an ADA chair lift between lobby and the front.
  Control booth at the rear centre ("125' to Projector" from the plaster line).
- **Orchestra pit**: hydraulic lift for about 45 players; curved lip; apron 15'3" (4.6 m) from plaster line to
  the pit-lift line at the centre (stage diagram).
- **Stage** (about z -55..-67): proscenium **51'5" W x 19'6" H (15.7 x 5.9 m)**; stage depth 34'0" (10.4 m)
  plaster line to back wall; wall to wall about 80' (24.4 m); fly tower 60' (18.3 m). Sequence from the
  front: fire curtain, smoke pocket, main curtain + valance, #1 electric, shell cloud, projection screen,
  black legs 1-4, mid-stage traveller, cyc, black backdrop. Stage left (west): loading door and loading-dock
  door. Stage right (east): door "To Green Room & Dressing Rooms". Storage behind the NW of the stage.
- Back of house to z -84: dressing rooms, green room, shops, loading (inferred from the footprint).

Lobby level, north up, M = main door (about 1 char = 1.5 m; the house is shown only in outline):
```
 x -195                                                         -154
z -84 +-------------------------------------------------------------+
      | loading  | storage |      back of house / dressing rooms    |
z -67 |  door    +===================== STAGE =====================+|
      |         |  (10.4 deep, proscenium 15.7 wide)               ||
z -55 |         +---\_____________ pit (curved lip) ____________/--+|
      | side     \   rows A-Q: three blocks, two aisles          /   |
      | corridor  \__________ cross-aisle (wheelchair) ________/  side
      |            |   rows R-Y raised rear tier   [booth]     |  corridor
z -30 +--[To Theatre]------------------------------------[To Theatre]--+
      | WEST LOBBY  [Women's]  ( curved BOX OFFICE )  [Men's] EAST LOBBY[D]
      [D]stair/vest     \_________________________/          (sofas)   |
z -14 +-----------------[FOH]----[M]----[BOM]---------------------------+
                                  ^ main south doors (-173.8, -14.4), face south
```

### The walkable set (ranked by how much students would recognise them)
1. **Main lobby with the box office** (about 38 x 10-18 m, ceiling about 3.7 m, inferred).
   - Floor: light grey-beige wood-look plank `#C9C4B8` (raw #B2B09C), laid long-way E-W (inferred).
   - Walls: white / off-white paint `#E6E2DA` (raw #ACA499); square white columns about 0.5 m; wood doors to the
     theatre `#A0764E` (inferred colour).
   - Ceiling: white 2 x 2 ft acoustic tile with square flat LED panels; a curved white drywall soffit following
     the box-office curve; thin black linear pendants over seating.
   - Box office: curved counter in warm wood veneer `#9A7A62` (raw #745B55) with a grey solid top and glass
     windows above; fascia band in near-black `#202120` with "BOX OFFICE" in white capitals.
   - Furniture: round and curved sofas in navy blue `#265276` and grey-teal `#98ACB1`, white shell stools with
     walnut legs at high study tables, low round tables; power outlets (study lobby, open Mon-Fri) [HG16].
   - Art: a large abstract swirl panel in purple `#5B3A7A`, gold `#C9A24A` and teal `#3F8F8C` (colours inferred
     from the photo); event posters on easels.
   - Light: daylight through the south glass doors and the tall arched window over the entry; warm-white
     downlight otherwise.
   - Activities: students studying by day; ticket pickup and crowds before shows; RATS Hunt start.
2. **Auditorium house** (about 29 x 25 m, height to the dark ceiling about 15 m, inferred).
   - Seats: charcoal upholstered seats `#2E2F33` with wood armrests `#8A6A4A`; aisle step lights; patterned
     dark carpet in the aisles `#3A3340` (inferred colour).
   - Walls: grey painted concrete block `#8C8A7A` (raw #7F7D6C) with scallops of wall-wash light from sconces;
     cream split-face stone piers near the stage `#D8CDB4` (inferred; my sample hit shadow).
   - Ceiling: dark charcoal `#1E1E22` with lighting catwalks (front-of-house electrics) and white curved
     acoustic clouds `#E8E6E0`.
   - Rails: stainless cable rails along the cross-aisle.
   - Signs: row letters on seat ends "A" ... "Y", exit signs "EXIT" in red over the side doors.
   - Light: dark house; follow-spot positions in the rear corners.
3. **Stage and proscenium** (opening 15.7 x 5.9 m, stage 24.4 x 10.4 m, fly tower 18.3 m).
   - Floor: black-painted wood stage `#1C1C1C`; black legs and borders `#0E0E10`; white cyc at the back.
   - Grand drape and valance: "Deep Bermuda Blue Velour", a deep blue `#1F3A6B` (colour inferred from the name).
   - Fire curtain line, curved pit lip in front.
   - Activities: concerts, dance, Broadway tours (the 2026-27 "IMAGINE MORE" season), FASET orientation talks,
     convocation and guest speakers.
4. (Optional) **West / East Lobby side galleries**: same finishes as item 1; one side room has big painted murals
   of a jazz trumpeter and dancers, a lighting truss with LED fixtures and a bright patterned rug
   (arts_panel_0; exact room not confirmed).

### Signature details (ranked)
1. The curved box office with "BOX OFFICE" in white on a black fascia, centred opposite the doors.
2. The arched brick entry pavilion and the black "FERST CENTER FOR THE ARTS" band over navy-framed doors.
3. The wide shallow lobby with navy and teal round sofas and white shell stools (study lobby).
4. The 889-seat fan of charcoal seats in three blocks, with the cross-aisle and the raised rear tier.
5. The wide low proscenium (15.7 x 5.9 m) with the Deep Bermuda Blue grand drape and the curved pit lip.
6. Grey block walls with scallops of wall-wash light, and cream stone piers by the stage.
7. Dark ceiling with catwalks and white acoustic clouds.

### Mood
- Day: quiet bright lobby, students studying, soft daylight from the south glass; the house is dark and locked.
- Show night: the lobby fills, lines at the box office, posters and the season banner; the house goes from warm
  amber pre-show light to black with the stage lit.

### Gameplay hooks and traditions
- **RATS Hunt**: the orientation puzzle game to find George P. Burdell starts in the Ferst Center lobby (GT
  traditions). Good quest start: an NPC at the box office.
- **FASET**: new-student orientation sessions are held in the theatre; a "take your seat" moment.
- Buy a ticket at the Box Office window; find your seat by row letter; trigger a short show (curtain rises).
- Backstage hook: stage-right door "To Green Room & Dressing Rooms", stage-left loading door (out of bounds).

### Photos viewed
(photographer position is inferred from the image unless stated)
1. https://arts.gatech.edu/sites/default/files/2025-08/exterior_0.jpg - FC/arts_exterior_0.jpg - south entry
   pavilion: arched window, sign band, navy-framed doors, banners, brick paving; camera on the plaza looking
   north.
2. https://arts.gatech.edu/sites/default/files/2025-08/ferst_lobby.jpg - FC/arts_ferst_lobby.jpg - lobby with
   the curved box office, "BOX OFFICE" fascia, plank floor, acoustic ceiling, sofas; camera near the main doors
   looking north.
3. https://hg.gatech.edu/sites/default/files/images/ferstlobby16.jpg - FC/hg_ferstlobby16.jpg - the 2016
   renovated lobby: white columns, shell stools, high tables, navy and teal sofas, swirl art panel; camera in a
   lobby wing looking along the lobby (E-W, direction not certain).
4. https://arts.gatech.edu/sites/default/files/2025-08/panel_0.jpg - FC/arts_panel_0.jpg - side room with
   trumpeter and dancer murals, LED truss, colourful rug, panel-discussion chairs.
5. https://arts.gatech.edu/sites/default/files/2025-08/theatre_0.jpg - FC/arts_theatre_0.jpg - house from the
   rear tier looking north to the stage: charcoal seats, cable rails, block walls, dark ceiling with clouds.
6. https://arts.gatech.edu/sites/default/files/2025-08/ferst_speaker.jpg - FC/arts_ferst_speaker.jpg - speaker
   at a lectern on stage, full house; camera in the house looking north.
7. https://arts.gatech.edu/sites/default/files/2025-08/ferst_rental.jpg - FC/arts_ferst_rental.jpg - stage
   with black legs, step lights, side stone piers; camera in the front rows looking north.
8. https://arts.gatech.edu/sites/default/files/2026-08/ferst_banner_fall26.jpg - FC/arts_banner_fall26.jpg -
   season graphic "IMAGINE MORE / 2026-2027 PRESENTING SEASON" (navy and gold); no interior information.
9. https://web.archive.org/web/20250807043726id_/https://arts.gatech.edu/sites/default/files/2024-08/2024%20Ferst%20Center%20Technical%20Specifications%202.pdf
   - FC/pages/techspec_2024.pdf (read text with the Read tool) - stage and house specs, drape colour, seat
   counts.
10. FC/pdfimg/img_21.png (extracted from item 9) - "Stage Diagram w/ Dimensions": proscenium 51'5", depth
    34'0", 15'3" apron, line of pit lift, loading door stage left, green room stage right. Plan view, stage up.
11. FC/pdfimg/img_26.png (from item 9) - lobby diagram (Sept 2019): doors, offices, curved box office,
    restrooms, "To Theatre" doors, sofas, curtain lines. Plan view.
12. FC/pdfimg/img_31.png (from item 9) - seating chart: rows A-Y, three blocks, cross-aisle, wheelchair spaces.
Also read (text pages, not photos): FC/pages/ferst.html, rent.html, hg_566721.xml [HG16], hg_610371.xml
[HG18], osm_way.xml. FC/pages/rentals_packet_2022.pdf was downloaded but not used.

### Inferred / Open questions
- Lobby floor level vs. the house: I assume the cross-aisle is at lobby level and the front rows step down;
  the sections are not in the sources.
- Exact z of the proscenium line and the stage (scaled from the diagrams against the 71 m footprint).
- Lobby ceiling height and the true colour of the stone piers and wood doors.
- Whether the West Lobby exit is a stair to grade or a level door.
- Which side room holds the mural panel (item 4).
- The current lobby furniture may have changed since the 2016-2019 photos.

Sources: [ARTS] arts.gatech.edu/ferst-center and /rent-ferst-center; [HG16] hg.gatech.edu/node/566721;
[HG18] hg.gatech.edu/node/610371; 2024 Technical Specifications PDF (Wayback); OSM w43332730 and its entrance
nodes.

| space | size m | ceiling m | floor | walls | one-line look |
|---|---|---|---|---|---|
| Main lobby + box office | 38 x 10-18 | 3.7 (inferred) | grey-beige plank `#C9C4B8` | white `#E6E2DA`, black fascia `#202120` | wide bright study lobby facing a curved wood box office |
| Auditorium house | 29 x 25 | about 15 | dark carpet, charcoal seats `#2E2F33` | grey block `#8C8A7A`, cream stone piers | 889-seat fan under a dark ceiling with white clouds |
| Stage + proscenium | 24.4 x 10.4, opening 15.7 x 5.9 | 18.3 fly tower | black stage `#1C1C1C` | black legs, blue drape `#1F3A6B` | wide low proscenium with a curved pit lip |
| Side gallery / panel room | about 12 x 10 (inferred) | 3.7 | colourful rug | painted jazz and dance murals | event room with an LED truss |
