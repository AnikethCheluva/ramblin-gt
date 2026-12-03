# Student Competition Center (SCC): research notes

These notes cover the user's request: "add the competition center where we can also collect the hytech formula car and
the motor sports car, the solar car and all the vehicles related all the teams at gatech that are at the student
competition center". Researched 2 December 2026. They are facts and a placement plan only, no code.

Conventions follow AGENTS.md. Units are metres. The origin is Tech Green, +x east, +z south. Yaw is a compass heading:
0 = north (-z), 90 = east, 180 = south. **(inferred)** marks my own estimate where no photo or source shows it.

## 1. Identity

- **Name:** Student Competition Center (SCC). It is Georgia Tech building **850** (`gatech:BLDG_NUM`), OSM **w43329453**.
- **Address:** 575 14th Street NW, Atlanta GA 30318. It is on the north side of 14th Street, between the end of
  Hemphill Avenue and Northside Drive. It is just outside the campus outline, next to the Noonan Golf Facility.
- **Operator:** the George W. Woodruff School of Mechanical Engineering. [scc, wiki]
- **Size:** the SCC has about 17,000 sq ft (about 1,580 m²) of team build bays, offices and a shared Common Machining
  Area. [hg] The OSM outline covers the whole host building, about 10,300 m². RoboJackets calls it the
  "14th St Engineering Building", which "also houses several other research facilities". [rj] So the SCC is one tenant
  of a larger single-storey industrial building.
- **History:**
  - The SCC began in 2001 in the "Tin Building", behind the Coon Building. Wikipedia says that building was made in
    Savannah in 1941, where it built Sherman tanks, and was moved to campus in 1947. [wiki, rj]
  - In 2010 President Bud Peterson announced that the Tin Building would be razed. The teams moved to 14th Street in
    December 2010. [rj] Wikipedia gives the official opening as January 2011. [wiki]
  - The new space has more than five times the Tin Building's build and office space. The move cost over $1 million.
    [wiki]
- **Teams (seven).** The SCC site and the 2018 Hidden Georgia Tech feature agree on this list. [scc, hg]

  | Team | Competition | Vehicle |
  |---|---|---|
  | HyTech Racing | Formula SAE Electric | open-wheel electric formula car |
  | GT Motorsports (GTMS) | Formula SAE | open-wheel combustion formula car, a new one every year |
  | GT Solar Racing (formerly SolarJackets) | American Solar Challenge / FSGP | solar car "Sunrider" |
  | GT Off-Road (GTOR) | Baja SAE | off-road buggy |
  | Wreck Racing | Grassroots Motorsports $2000 Challenge | budget-built road/track car |
  | EcoCAR | EcoCAR EV Challenge (GM / DOE) | converted production EV crossover |
  | RoboJackets | BattleBots, RoboNav (IGVC), RoboCup, RoboRacing, RoboWrestling | robots |

## 2. Footprint and site (from data/world.json and data/raw/osm_outer.json)

The outline is CCW in game metres and is not closed:

```
(-744.1,-1377.4) (-744.1,-1312.3) (-790.0,-1312.3) (-790.0,-1300.2) (-839.6,-1300.2)
(-839.6,-1312.3) (-884.8,-1312.3) (-884.7,-1355.8) (-908.9,-1355.8) (-908.9,-1377.4)
```

- **Bounding box:** x from -908.9 to -744.1 (164.8 m). z from -1377.4 to -1300.2 (77.2 m). The walls are axis-aligned
  to within 0.1 m, so the building is square to the game grid.
- **Parts of the outline:**
  - Main high bay: x from -884.8 to -744.1, z from -1377.4 to -1312.3.
  - Front office block, projecting south toward 14th Street: x from -839.6 to -790.0, z from -1312.3 to -1300.2.
  - West wing along the north side: x from -908.9 to -884.7, z from -1377.4 to -1355.8.
  - The notch at x from -909 to -885, z from -1356 to -1312 is a strip of trees in the aerial photo.
- **OSM tags:** `building=industrial`, `height=13`, `building:levels=1`, `website=https://scc.gatech.edu/`.
- **Ground (project DEM):**
  - pad -7.7, lowest point -8.2.
  - Front lot about -6.8 to -7.1. 14th Street curb about -6.8.
  - North yard -8.0 to -8.6. The east drive is about -8.0.
  - The site is nearly flat and falls about 1.5 m from south to north.
- **Data coverage:**
  - The site is outside the detailed `core` box, whose north edge is z = -1253.9, so world.json has no parking areas,
    service roads, trees or props here.
  - Only 14th Street (`w371435845`, `w1534518937`, `w1466674243`, about 14.2 m wide, centreline z ≈ -1278.5) and
    Northside Drive (x ≈ -930 to -944) are drawn.
  - The ground module's fine terrain mesh reaches z = -1420 (the core's north edge minus 150 m, snapped). Anything the
    landmark builds must stay south of about z = -1418.
- **Nearby OSM buildings that are not in world.json** (raw `osm_outer.json` only):

  | OSM id | What | Extent (x; z) |
  |---|---|---|
  | w269845839 | yard shed | -847.4..-841.0; -1387.4..-1383.6 |
  | w269845670 | yard shed | -844.2..-835.5; -1409.1..-1401.2 |
  | w269845732 | yard shed | -897.2..-890.0; -1389.4..-1382.3 |
  | w269845800 | yard shed | -903.7..-899.8; -1399.9..-1393.5 |
  | w269845832 | yard shed | -903.8..-898.4; -1409.0..-1401.1 |
  | w1564726323 | 6 m industrial shed east of the drive | -705.5..-694.0; -1328.8..-1302.1 |

- **Approach from campus:**
  - Hemphill Avenue runs north-west from campus and ends at 14th Street at (-892.6, -1279.5).
  - Curran Street ends at (-807.8, -1278.6).
  - A player driving up Hemphill looks straight at the west half of the SCC's south front. A player walking or driving
    west on 14th Street passes the whole front.
  - The site is about 1.6 km from the Tech Green spawn.

## 3. What it looks like

**Photos viewed:**

- [P1] RoboJackets, "Student Competition Center entrance", January 2020.
- [P2] RoboJackets, "Shop" (inside).
- [P3] Hidden GT 19C10302-P36-064 (inside, mirror view).
- [P4] Hidden GT -001 (Wreck Racing bay).
- [P5] scc.gatech.edu IMG_0940 (all the teams' vehicles lined up on campus).
- [P6] Esri World Imagery z18 aerial, stitched with the game grid overlaid.
- [P7] Team photos: HyTech #210, GTMS #70, Solar #49, GTOR, Wreck Racing #818, EcoCAR.

### Outside

- **The form [P1, P6]:** a plain light-grey industrial high bay with a lower office block in front of it.
  - **The high bay** is 13 m tall. Its lower 4 to 5 m is painted brick or CMU in horizontal courses. Above a horizontal
    reveal are smooth tilt-up concrete panels about 6 to 7 m wide, with vertical joints. A thin flat parapet sits on
    top. There are no windows on the high walls [P1]. The current game draws rows of windows there, which is wrong.
  - **The office block** is about 4.5 to 5 m tall **(inferred from the coursing in P1)**. It is painted grey brick with
    a flat roof and a thin parapet. A band of tall, dark, aluminium-framed windows runs east of the entrance.
- **The main entrance [P1]:**
  - It has double glass doors in a clear-aluminium frame between two light piers, with a glass transom.
  - Three or four steps and a ramp lead up to it, with light-grey steel pipe handrails.
  - There is a small plaque beside the door and wall-pack lights above it.
  - Two ADA parking stalls (blue) are in front of it. Curbs are painted yellow and bordered by low clipped hedges.
  - Small round-topped street trees stand in front, with taller oaks to the east.
- **Signage:** no large building sign shows in P1. Keep any sign to plain block letters, for example
  "STUDENT COMPETITION CENTER" on the office parapet **(inferred, game licence)**. No GT logos.
- **The roof [P6]:** a white membrane, very bright in the aerial. Two long east-west roof seams sit at about z = -1338
  and z = -1365, and there are a few small rooftop units. The office block's roof is a separate, lower plane.
- **Bay and roll-up doors:** none shows in P1. The aerial [P6] shows the **north side is the service yard**. A dark
  band (dock and shadow) runs along the north wall. Four white semi-trailers (team transport) stand in the yard at
  x ≈ -898..-880, z ≈ -1392..-1406, with small sheds beside them. That points to loading or roll-up doors on the north
  wall, at least toward the west end **(inferred)**.

### Inside [P2-P4]

- One long central aisle runs the length of the building. The sealed concrete floor has yellow safety striping and
  yellow hatched crosswalks.
- The walls are white-painted CMU. Each team has a bay along the sides, behind yellow or amber welding curtains.
  RoboJackets has a mezzanine.
- Exposed open-web steel joists, silver ducts and pendant high-bay lights hang overhead.
- Team banners hang from the joists.

### Colours, sRGB starting values

| Surface | Hex |
|---|---|
| Tilt-up panels, upper high bay | `#C6C8C6` |
| Painted brick, lower band and office block | `#CDD0CF` |
| Reveal or parapet cap | `#B3B6B5` |
| Roof membrane | `#E6E6E0` |
| Window and door glass | `#3E4F5C` |
| Aluminium frames and rails | `#B8BCBE` |
| Painted curb | `#E2A21B` |
| ADA stall | `#2F6FB5` |
| Asphalt (from the DESIGN palette) | `#4A4B4D` |
| Stall paint | `#E9E9E4` |
| Hedges | `#3F5F2E` |
| Roll-up door, galvanised **(inferred)** | `#A9ADAE` |
| Shop floor | `#A9A49A` |
| Floor striping | `#E8B21F` |

## 4. Key points mapped to game coordinates

| Thing | x, z | Facing (yaw) | Notes |
|---|---|---|---|
| Main entrance door | (-828, -1300.2) | 180 (south) | West part of the office block's south face, about 11 m from its west corner [P1]. Steps rise about 0.6 m. |
| ADA stalls | (-834, -1294) and (-831, -1294) | - | In front of the entrance. |
| Office window band | x -824..-792 on z = -1300.2 | 180 | Tall, dark glass. |
| Front lot west | x -884..-842, z -1286..-1311 | - | Faces the end of Hemphill Avenue. Trees on its west edge. |
| Front lot east | x -788..-746, z -1286..-1311 | - | Parking in the aerial. |
| East drive | x -742..-734, z -1286..-1418 | - | Asphalt drive from 14th Street to the north yard. Parking along x -734..-706. |
| North yard | x -905..-736, z -1380..-1416 | - | Asphalt. Two east-west rows of stalls at x -800..-746 (z ≈ -1386 and -1410). |
| Team trailers | x -898..-880, z -1392..-1406 | 0 or 180 | Four white 16 m semi-trailers parked north-south. |
| North bay doors | z = -1377.4, centres x ≈ -900, -880, -860, -840 **(inferred)** | 0 (north) | Roll-up doors about 4.3 m wide and 4.9 m tall. The first one, at x -900, is in the west wing. |

## 5. Where the vehicles go (placement plan)

The goal is that the vehicles are visible from the approach and each one can be collected.

- **Primary: "Team Row" in the west front lot.**
  - Seven parking spots in one row along x -880..-846, z ≈ -1300, noses facing south (yaw 180) toward 14th Street and
    the end of Hemphill.
  - Spacing: 5 m for the formula cars and the Baja, 6.5 m for the solar car and the EcoCAR.
  - Every vehicle can be seen from Hemphill Avenue and from 14th Street.
  - Alternative: put them inside three or four **open** roll-up doors cut into the high bay's south wall (z = -1312.3,
    x -880..-845), with warm interior light behind. This is game licence; the real doors are on the north side.
- **Secondary, true to life:** open north bay doors with a lit bay interior behind them, plus the trailers and sheds in
  the north yard. This is good for anyone who walks around, but it cannot be seen from 14th Street.
- **Suggested row order (west to east), x at z = -1300:**
  - Solar car at -879
  - HyTech at -872
  - GT Motorsports at -867
  - GT Off-Road at -862
  - Wreck Racing at -856
  - EcoCAR at -849
  - RoboJackets bot on a low cart at -844
  - Check the numbers against the final spacing. The row must stay at least 1 m clear of the trees and of the office
    block's west wall at x = -839.6.

### Liveries

Colour blocks only. Plain block numbers and team names are allowed. No sponsor logos and no GT logo.

| Vehicle | Size L x W x H (m) | Colour blocking |
|---|---|---|
| HyTech Racing, FSAE EV (2024 car, #210) [P7] | 2.9 x 1.45 x 1.2 (wing top) | Black tub. Tech Gold stripe along the sidepods and nose. Silver-white lower nose and front wing. Tall black rear wing with gold endplates. White number panel "210". Black wheels. |
| GT Motorsports, FSAE (#70) [P7] | 2.8 x 1.45 x 1.1 | Black tub. Metallic gold nose cone and sidepod lower panels. Gold rim accents. Black number panel "70" behind the roll hoop. Exposed engine and frame at the back. |
| GT Solar Racing, "Sunrider" cruiser (#49) [P7, P5] | 5.0 x 1.8 x 1.2 | White teardrop body. Gold and navy hexagon tiles on the nose and tail. Long gold side swoosh. Dark blue-black solar array across the whole top. Small canopy windows outlined in black. "49" on a white roundel. Half-covered wheels. |
| GT Off-Road, Baja SAE | 2.0 x 1.5 x 1.5 | Black or dark tube frame and panels. Large knobby black tyres. Long-travel suspension. A small old-gold flag on a whip **(inferred)**. Optional brown mud on the lower half. |
| Wreck Racing, $2000 Challenge car (#818) [P7, P5] | 4.4 x 1.75 x 1.3 | Black two-door coupe. Gold lower doors and rear quarters. Black wheels. "818" in white. Plain "WRECK RACING" on the side. Alternative: their white E30 BMW training car "Doris", white with navy and gold stripes [P5]. |
| EcoCAR, EV Challenge crossover [P7] | 5.0 x 1.98 x 1.62 | Silver-grey body. Teal-to-blue wrap band along the lower half. Black roof and glass. No maker badge. |
| RoboJackets | about 1.2 x 1.0 x 0.4 | Low flat black wedge combat robot. Gold armour stripe. Sits on a navy cart. |

### For gameplay

- Add one `ctx.interact.add` per vehicle at its centre, with r about 3, and labels like "Collect: HyTech Racing".
- Add one map marker at about (-860, -1292), labelled "Student Competition Center".
- The building itself needs about 20k triangles and 3 draw calls or fewer. The vehicles can be one merged or instanced
  mesh, or each is a separate small mesh once it becomes drivable. That is the builder's choice.

## 6. What the current game shows (snapshots, 16:30, ground + buildings + trees)

- The building is the generic procedural box. It has the right outline and the right 13 m height. It has rows of
  square windows along every wall, which the real building does not.
- The whole site around it is bare beige ground. There is no front lot, no yard, no drive, no curbs and no trees.
- 14th Street and Northside Drive are drawn, and the Noonan golf grass shows to the east.
- **So the landmark must build the following:**
  - the front lots, the east drive and the north yard, as asphalt with stall lines and curbs;
  - hedges and a few trees at the entrance;
  - the yard sheds and trailers, which are optional;
  - pushes of its lots and yard into `ctx.treeless`.

## Sources

- [scc] https://scc.gatech.edu/ — the team list, the address and the gallery photos.
- [hg] Hidden Georgia Tech: Student Competition Center (2018),
  https://news.gatech.edu/archive/features/hidden-georgia-tech-student-competition-center.shtml — 17,000 sq ft,
  seven teams, the Common Machining Area and the inside photos.
- [wiki] https://en.wikipedia.org/wiki/Student_Competition_Center — the Tin Building history, the January 2011 opening
  and the cost.
- [rj] RoboJackets, "Moving the Student Competition Center" (2021),
  https://robojackets.org/2021/03/03/moving-the-student-competition-center/ — the December 2010 move, the "14th St
  Engineering Building" name and photos P1 and P2.
- OSM w43329453 and its neighbours (c) OpenStreetMap contributors, ODbL.
- Esri World Imagery tiles, used only for viewing; nothing was copied into the project.
