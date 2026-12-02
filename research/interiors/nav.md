# North Avenue Dining Hall: inside

OSM relation 4041026. World anchor (552, 394). Footprint from world.json: x 525.0–592.7, z 386.7–413.6
(+x east, +z south, metres). "Nav" occupies the ground floor and a 2011 glass addition of the North Avenue
Apartments North dorm (r4041025, 10 levels above). Design by Hanbury (formerly HEWV), opened 2011.

Size facts:
- Hanbury: 310 seats, 13,780 sf renovated plus a 5,500 sf addition, LEED Gold.
- In 2024, 150 seats were added, including ADA and outdoor seating.

It was GT's first 24-hour dining hall. In 2024–25 it was open 24 hours Mon–Thu. The Dec 2026 Nutrislice hours are
Mon–Fri 07:00–23:00 and Sat–Sun 09:00–21:00, with an "Overnight" menu type still listed.

DESIGN.md makes Nav the **navy team's** home. The real interior already leans blue, teal and purple, so the team
colour comes for free.

## Entrances

| # | Where (world x, z) | Faces | Use | Source |
|---|---|---|---|---|
| E1 main | (525.5, 409.1), west face near the SW corner | west | The patrons' door. OSM entrance node. | OSM, hg_nav_udc, fl_5616394711 |
| Stairs A | x 518–523, z 390–393, from the NW corner plaza | climb east | Main stair up from the North Ave / corner plaza. Concrete with stainless cable rails. | OSM steps, hg_nav_udc, ju_06 |
| Stairs B | x 524–526, z 396–406, along the west face | climb south | Run north to south beside the glass box to E1 | OSM steps |
| Ramp | along the brick plinth on the west face | — | Accessible route to E1 (inferred to follow stairs B) | hg_nav_udc |
| Courtyard path | from E1 SE to (528, 418) and on to (550, 426) | — | Footpath w241193248, the apartments' "main thoroughfare", to the upper plaza on top of the parking deck (x 516–588, z 411–464) | OSM, Hanbury |
| Terrace | south side, on the upper plaza | — | Hanbury: a "50-seat outdoor dining terrace enhances the upper plaza". Doors from the dining room to the terrace are inferred. | Hanbury, naa_courtyard |

Hanbury says the design "merges the complex's main thoroughfare with the dining commons". Players walking between
the North Ave plaza and the apartment courtyard pass right by the door.

## Plan

Source: the Housing floor-1 plan (`nan-01.gif`, Wayback 2024).
- The drawing is rotated: north is to the right and west is up. Labels are illegible, so the room uses below are
  read from shapes and photos.
- The dining hall fills floor 1 of the north wing.
- Along the north (North Ave) side: dining zones with three projecting glass bays.
- Middle: raised platforms linked by stairs and ramps.
- South side: the servery, with circular and curved stations and back-of-house along the south wall.
- West end: terraces and stairs up from the corner.

**Sizes** (estimated):
- Long dining room: about 56 m (x ≈528–585) × 9 m (z ≈388.5–397).
- The bays project to z ≈386.7:
  - Bay 1: x 541.9–550.5
  - Bay 2: x 555.6–564.1
  - Bay 3: x 569.1–577.9
- The bays are double height (about 8 m) with a glass clerestory box on top. The links between them are about 4.5 m.
- The floor is terraced and steps up toward the east. The total rise is about 1.5 m (inferred), in about 3 levels.
- Ramp and glass wall: a ramp runs along the south edge of the dining room beside a backlit translucent glass wall.
  It is about 2 m wide.
- Servery: about 40 × 9 m (x ≈535–575, z ≈397–406).
- Back of house: z ≈406–413.6.
- Entry hall and stair: x ≈525–535, z ≈397–411.

**ASCII plan** (north up, 1 character ≈ 1.5 m horizontally; rows are not to scale):

```
                          NORTH AVENUE                          N ^
corner
plaza    x525      541.9  550.5  555.6 564.1  569.1 577.9      592.7
 [##]               +------+      +-----+      +------+
 [##]  Stairs A     | BAY1 |      | BAY2|      | BAY3 |   (double height, clerestory)
z388.5 +--==--------+      +------+     +------+      +----------+
 W     | (low)  LONG GLASS DINING ROOM  ~56 x 9  steps up  -->   |
 face  |  white columns, wood-slat ceiling, striped carpet       |
z397   |~~~~~~~ ramp + backlit blue/teal glass wall ~~~~~~~~~~~~~|
Stairs | ENTRY |  SERVERY ~40 x 9: curved purple band,     | BOH |
  B    | HALL  |  pizza/pasta drum, beverage island        |     |
  ||   | stair |                                           |     |
z406   | bench |---------- back of house / kitchen ----------------|
>>E1==>|       |                                                 |
z413.6 +-------+-------------------------------------------------+
   path to courtyard  \   UPPER PLAZA / 50-seat terrace (on the parking deck)
 >> = main door (525.5, 409.1), faces W, reached by stairs A/B and the ramp
```

**Heights** (estimated from photos):

| Element | Height |
|---|---|
| Hall floor above the corner plaza | about 1.5–2 m (from the stair count in hg_nav_udc; inferred) |
| Low dining zones | about 4.5 m |
| Bays | about 8 m |
| Glazing | two tiers, the lower about 3 m, with a white transom band |
| White lid fascia outside | about 1 m deep |
| Servery ceiling (white radiating baffles) | about 3.5–4 m |

## Walkable set

### 1. Entry hall and stair (inside E1)

- **Size.** About 10 × 14 m. The ceiling is about 4.5 m, with a stair rising about 1.5 m to the dining levels.
- **Materials.**
  - Floor and treads: polished cream-grey terrazzo `#CFCBC0`.
  - Wall: bamboo panelling `#C99A5A` with a long built-in bench.
  - Ceiling: wood slats `#B98049`.
  - Rails: stainless steel `#C8CCCF`.
- **Light.** White cone pendants `#F4F2EC`. Daylight from the west glass box.
- **Furniture.** Long bench along the bamboo wall. Card-swipe point (position inferred).
- **Signage** (plain text): "NORTH AVE DINING HALL", hours board, TV menu screens.
- **Activities.** Swipe in, wait on the bench, climb to dining. This is the navy team's spawn and lobby.

### 2. Long glass dining room (along North Ave)

- **Size.** About 56 × 9 m. The links are about 4.5 m high, the three bays about 8 m.
- **Materials.**
  - Curtain wall: two-tier glazing, white mullions inside `#F2F2EE`, glass tinted `#587578`.
  - White round columns about 0.6 m across, just inside the glass.
  - Ceiling: honey wood slats `#B98049` with linear LED strips.
  - Carpet: stripes of blue `#1F4E9E`, teal `#1D8E9C` and purple `#4A3A8E`.
- **Light.** Daylight from the north (no harsh sun). Clerestory light in the bays. At night it glows warm from
  outside, with teal, green and magenta LED accents at the base.
- **Furniture.** Bamboo-top tables `#C99A5A`, 2- to 6-tops. Perforated beige shell chairs `#D9CDB5` on black
  frames. Bar-height counters along the glass (inferred).
- **Signage.** None beyond menu screens.
- **Activities.** Eat and watch North Ave traffic and Bobby Dodd Stadium game-day crowds across the street. The
  terraced levels give natural cover and sightlines.

### 3. Ramp and backlit glass wall (spine)

- **Size.** About 2 m wide × 40 m long. It rises about 1.5 m eastward in runs.
- **Materials.**
  - Backlit translucent glass wall on the servery side, glowing blue `#3E8EF0` to teal `#3FD0C0`.
  - Stainless rails and a stainless cable rail at the upper-level edge.
  - Terrazzo or carpet floor.
- **Light.** Self-lit glass, the signature glow.
- **Furniture.** None.
- **Activities.** The main circulation route between dining and servery. Good for a "follow the glowing wall"
  guide line, and for chase gameplay.

### 4. Servery (food hall)

- **Size.** About 40 × 9 m, ceiling about 3.5–4 m with an oval soffit.
- **Materials.**
  - A curved counter under a purple glass-mosaic band `#6A2C8E`.
  - A blue mosaic drum `#2F6FC8` over Pizza/Pasta, with a stainless pizza oven and black dome pendants.
  - Bamboo counter fronts `#C99A5A` with black granite tops `#1E1E1E`.
  - Grey subway tile `#9EA3A6`, stainless hoods, glass sneeze guards, a purple-blue tile base.
  - Floor: polished cream/grey terrazzo `#D4D0C6`.
  - Ceiling: white radiating baffles `#F1F1EF`.
- **Light.** Bright and even. Accent pendants at the stations.
- **Furniture.** A round beverage island in the middle. Tray and utensil points.
- **Signage** (plain text station names on the band):
  - 2011: "Chef's Station", "WOK", "WORLD FARE", "PIZZA / PASTA".
  - 2021 names: New York Pi, Techwich, Vega-Byte, Firewall Grill, International Import, Action Expo, Fresh Cuts
    salad bar, HTML Eats, CADfections Bakery, WreckStop store, Burdell's Brew coffee.
  - Dec 2026 Nutrislice headers: Comfort Station, Grill Station, International Station, Mindful Bytes, Pizza
    Station, Salad Bar, Vegan/Vegetarian, Soup, Pasta, Deli Bar, Wok.
- **Activities.** The navy team's supply and refill point. Late-night food runs.

### 5. Upper plaza terrace (outside, south)

- **Size.** The 50-seat terrace is about 15 × 8 m (inferred), part of the upper plaza on the North Avenue
  Apartments North parking deck (x 516–588, z 411–464).
- **Materials.** Concrete and brick pavers, planters, metal café tables.
- **Light.** Open sky. At night an "ever-changing LED light display, reminiscent of fireflies" (Hanbury).
- **Furniture.** Café tables and chairs, benches.
- **Activities.** Outdoor eating. It links the dining hall to the apartment courtyard, the main thoroughfare.

## Signature details (ranked)

1. **The backlit blue-to-teal glass wall** along the ramp: the one thing everyone remembers.
2. **The long glass front on North Ave** with white columns and three double-height bays.
3. **The purple mosaic band** over the curved servery counter.
4. **The blue mosaic drum** over the Pizza/Pasta station.
5. **The striped blue, teal and purple carpet** under bamboo-top tables.
6. **The honey wood-slat ceiling** with linear LEDs.
7. **The terrazzo stair, bamboo wall and long bench** at the entry.
8. **The green sedum roof** with teal clerestory boxes (seen from the dorm above, ju_05).

## Mood

Bright, modern and cool-toned, with a mid-2010s "tech campus" feel. Noisy and busy at peak, with views of North
Ave and the stadium. At night it becomes a glowing blue-teal lantern under the dorm, the home base for night owls.
Compared with Brittain it is the opposite: glass and light instead of timber and stained glass.

## Gameplay hooks and traditions

- **Navy team home** (DESIGN.md). The blue/teal/purple palette already matches. Use the glowing glass wall as the
  team-colour beacon.
- **First 24-hour dining hall.** Late-night "Overnight" menu. A night-only event or a bonus for visiting after
  midnight in game time.
- **Game day.** It sits across North Ave from Bobby Dodd Stadium. Crowds stream past the glass on game days.
- **Tech-pun station names.** Firewall Grill, HTML Eats, CADfections, Vega-Byte, Techwich and New York Pi make good
  plain-text signage and quest names.
- **Fireflies on the plaza.** The LED firefly display at night is a natural collectible or ambient effect.
- **Freshman and apartment traffic.** The "main thoroughfare" through the courtyard passes the door, so Nav is a
  busy crossroads for NPCs.

## Photos viewed

All local paths are under
`/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/interiors/nav/`
(called `REFS_I/nav/` below).

1. https://hanbury-design.imgix.net/i/09025_00_GT_dining_medium.jpg
   - Local: `REFS_I/nav/hb01.jpg` (`hb02.jpg` is an identical copy)
   - Showed: the glass front at dusk, warm inside, lit lid soffit, coloured base accents.
   - Photographer: across North Ave, facing south.
2. https://hg.gatech.edu/sites/default/files/images/11e3001-p1-023_0.jpg
   - Local: `REFS_I/nav/hg_nav_udc.jpg`
   - Showed: the west glass box, stairs A, the ramp on the brick plinth, the corner plaza and the dorm above.
   - Photographer: at the corner plaza (NW), facing east/southeast.
3. https://juneaucc.com/wp-content/uploads/922_06_GT--e1580401078658-800x600.jpg
   - Local: `REFS_I/nav/ju_06.jpg`
   - Showed: the west box corner, two-tier glazing, the white lid cantilever and cable-rail stairs.
   - Photographer: at the foot of the stairs, facing east.
4. https://juneaucc.com/wp-content/uploads/922_08a_GT_sans_window-1-1-e1580401364328-800x600.jpg
   - Local: `REFS_I/nav/ju_08a.jpg`
   - Showed: blue hour with the long glass front glowing and coloured accents.
   - Photographer: on North Ave, facing south.
5. https://juneaucc.com/wp-content/uploads/922_09_GT-Copy-800x600.jpg
   - Local: `REFS_I/nav/ju_09.jpg`
   - Showed: the servery: curved purple band, signs, bamboo counters, terrazzo and white baffle ceiling.
   - Photographer: in the servery, facing the curved counter (probably south or east).
6. https://juneaucc.com/wp-content/uploads/922_11_GT-800x600.jpg
   - Local: `REFS_I/nav/ju_11.jpg`
   - Showed: the Pizza/Pasta station under the blue mosaic drum, the stainless oven and dome pendants.
   - Photographer: in front of the counter, facing it.
7. https://juneaucc.com/wp-content/uploads/922_12_GT-1-768x576.jpg
   - Local: `REFS_I/nav/ju_12.jpg`
   - Showed: the lower dining level along the glass, columns, slat ceiling, carpet and the blue-to-teal glass wall
     at the ramp.
   - Photographer: at the lower (west) level, facing east.
8. https://juneaucc.com/wp-content/uploads/922_13_GT-copy-800x600.jpg
   - Local: `REFS_I/nav/ju_13.jpg`
   - Showed: the long narrow room from the upper level, with North Ave outside.
   - Photographer: on the upper (east) level, facing west.
9. https://juneaucc.com/wp-content/uploads/922_16_GT-768x576.jpg
   - Local: `REFS_I/nav/ju_16.jpg`
   - Showed: the interior stair: terrazzo, stainless rails, bamboo wall with a long bench and cone pendants.
   - Photographer: at the bottom of the stair, facing up (direction unknown).
10. https://juneaucc.com/wp-content/uploads/922_05_GT-768x576.jpg
    - Local: `REFS_I/nav/ju_05.jpg`
    - Showed: the green sedum roof over the dining addition, white coping, a teal-glass clerestory box, North Ave
      below and the Midtown towers ahead.
    - Photographer: on the roof, facing east.
11. https://hg.gatech.edu/sites/default/files/images/dininghall-1_0.jpg
    - Local: `REFS_I/nav/hg_nav_1.jpg`
    - Showed: a cook at a station: grey subway tile, stainless, sneeze guard, purple-blue tile base.
    - Photographer: across the counter, facing the cook.
12. https://hg.gatech.edu/sites/default/files/images/dininghall_-_4_0.jpg
    - Local: `REFS_I/nav/hg_nav_4.jpg`
    - Showed: diners by the full-height glass with white mullions, and striped carpet.
    - Photographer: inside, facing north toward North Ave.
13. https://hg.gatech.edu/sites/default/files/images/dininghall-6_0.jpg
    - Local: `REFS_I/nav/hg_nav_6.jpg`
    - Showed: the wood-slat ceiling, cone pendants, the split level with stainless rails and the blue backlit glass.
    - Photographer: on the lower level, facing the upper level.
14. https://live.staticflickr.com/5309/5616394711_88656981f4_b.jpg (GT Flickr, 2011)
    - Local: `REFS_I/nav/fl_5616394711.jpg`
    - Showed: the west box and stairs just after opening.
    - Photographer: on the corner plaza, facing east.
15. https://web.archive.org/web/20240817160414if_/https://housing.gatech.edu/sites/default/files/documents/Housing-Options/NAA/North/nan-01.gif
    - Local: `REFS_I/nav/nan_plan_01.png` (plus `.gif`), crops `crops/nan01_northwing.png` and
      `crops/nan01_westend_x6.png`
    - Showed: the floor-1 plan with dining zones, bays, platforms, servery stations and back of house. Labels are
      illegible.
    - Photographer: drawing (north is to the right in the drawing).
16. https://conference.gatech.edu/files/2023/01/naa-courtyard.jpeg
    - Local: `REFS_I/nav/naa_courtyard.jpg`
    - Showed: the North Ave Apartments courtyard and upper plaza: pavers, planters, brick dorms.
    - Photographer: in the courtyard, facing toward the buildings (direction unknown).
17. https://conference.gatech.edu/files/2023/01/building-at-night.jpeg
    - Local: `REFS_I/nav/naa_night.jpg`
    - Showed: the apartments at night with lit windows and plaza lighting.
    - Photographer: outside, at night.

Not viewed in this pass: `sat_nav_ov.jpg` (exterior plan; covered in dining.md).

**Text sources used**:
- Hanbury project page: t2-north-avenue-apartments-dining-commons
- Tech Dining station lists (2021, 2024 seat additions)
- Nutrislice API (`techdining.api.nutrislice.com`) for Dec 2026 station headers and hours
- OSM relation 4041026, the entrance node, steps and footpath w241193248

## Inferred / Open questions

**Inferred:**
- All room sizes and positions are fitted from the illegible floor plan plus photos, ±2 m.
- The floor-to-plaza height.
- The number of terrace levels and the ramp length.
- Terrace size and the doors to it.
- Where the card swipe is.
- Bar counters along the glass.
- That the 2011 finishes (purple band, blue drum, carpet) survive in 2026. No interior photo newer than about 2020
  was found.

**Open questions:**
- Has the 2024 seating expansion (150 seats) changed the layout or the finishes? Where were the new seats added?
- Exact station order around the curved counter in 2026.
- Is there still an interior entrance from the dorm lobby (r4041025) into the dining hall?
- Does the main door at (525.5, 409.1) open into the entry hall at plaza level or after the stairs (i.e. is the
  door at the top of stairs B)?
- The colour and pattern of the carpet now (it may have been replaced).

## Summary table

| space | size m | ceiling m | floor | walls | one-line look |
|---|---|---|---|---|---|
| Entry hall and stair | 10 × 14 | 4.5 | cream-grey terrazzo | bamboo panels, glass west wall | Terrazzo stair beside a bamboo wall with a long bench and cone pendants |
| Long glass dining room | 56 × 9 | 4.5 (links) / 8 (bays) | striped blue/teal/purple carpet | full-height glass, white columns | Long terraced glass room on North Ave under a honey slat ceiling |
| Ramp and glowing wall | 2 × 40 | 4.5 | terrazzo / carpet | backlit blue-to-teal glass | Ramp beside a wall that glows blue to teal |
| Servery | 40 × 9 | 3.5–4 | polished terrazzo | purple mosaic band, grey subway tile, bamboo | Curved purple-banded food court with a blue mosaic pizza drum |
| Upper plaza terrace | 15 × 8 | open sky | concrete and brick pavers | planters, dorm brick | 50-seat outdoor terrace with firefly lights at night |
