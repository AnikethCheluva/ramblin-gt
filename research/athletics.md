# Athletics: Bobby Dodd Stadium, CRC and Roe Stamps Field (slug: athletics)

Reference research for the RAMBLIN' landmark builders: DESIGN.md landmark 14 (Bobby Dodd Stadium), 10 (Campus
Recreation Center) and 11 (Roe Stamps Field). Researched 2026-12-02. Reference only; no code.

Model the current state (December 2026) unless the user decides otherwise (see Open questions):
- Bobby Dodd Stadium after the 2024 removal of the north-east corner seats, with the Fanning Center open
  (ribbon cutting 14 May 2026), and before the $70M renovation that starts right after the 2026 season. That
  means aluminium bleachers, the 2009 videoboard on the Wardlaw Center, and the FieldTurf surface laid in 2025.
- The CRC as enclosed and expanded in 2001-04. The current aerial shows no solar array on the roof.
- Roe Stamps Field after its 2025-26 turf renovation.

Conventions
- Local metres: x = (lon + 84.39733) * 92530.6 (east), z = -(lat - 33.77466) * 110574 (south). The origin is
  Tech Green, ground 284.1 m above sea level. "y" below is height relative to that origin.
- Ground y values come from the project terrain (data/terrain.bin.gz: USGS NED via terrarium tiles, 5 m grid).
  It is smooth: +-1-2 m, and steep banks are blurred.
- Labels:
  - "measured": OSM footprints, DEM values, or published dimensions.
  - "estimated": photo geometry with the stated assumptions and tolerance.
  - "inferred": no photo or source shows it directly.
- Photo IDs (URL and local path for each are in "Photo index" at the end):
  - D01-D22: Bobby Dodd Stadium (Wikimedia Commons; D15 from FieldTurf).
  - F01-F02: Fanning Center (architect's site). F02 is a rendering, not a photo.
  - C01-C06: CRC (Commons).
  - S01-S03: CRC website images.
  - A01-A02: Esri World Imagery mosaics. Used for plan only, never for heights.
- Logos and sponsor marks (Hyundai, Coca-Cola, ACC, Delta, the interlocking GT) are described here, never to
  be copied. Per AGENTS.md, GT names and colours are fine; no seal and no official logos.
- OSM building heights baked into data/world.json for these features are defaults, not measurements. Use the
  heights below.

## Site plan: Bobby Dodd Stadium (measured from OSM unless noted)

```
                     Brittain Dr (x 413)  frat houses: Alpha Phi x 419-436, AEPi x 458-478 (z 37-71)
 ------------------------------ Bobby Dodd Way NW  (z ~82-84) ------------------------------+ Techwood/BDW
   Callaway Plaza (pedestrian) x 365-438, z 86-112;  Bobby Dodd statue (372, 97)            | corner (492, 88)
        /---------------- NORTH STANDS: back z 114, front z 180, x 332-437 ---+  FANNING   |
       / diagonal NW wing (342,125)-(332,135)-(370,173)                       |  CENTER    |
      /                                                                       |  (2026, not|
 +----------+  +--------------- FIELD x 389-439, z 183-295 ------------+      |  in OSM)   |  Techwood
 |  WEST    |  |  north end zone                                        |      | x~436-484  |  Drive NW
 |  STANDS  |  |                                                        |  +---+ z~106-165  |  x ~492-495
 | x 324-378|  |                midfield (414, 239)                     |  | EAST STANDS    |  2 lanes +
 | z 173-308|  |                                                        |  | x 448-485      |  bike lane
 |          |  |  south end zone                                        |  | z 161-302      |
 +----------+  +--------------------------------------------------------+  +----------------+
  Moore SSC      SOUTH STANDS x 377-448, z 298-317        SE corner ramp + arched gate
  x 302-322      WARDLAW CENTER x 371-460, z 318-345: flat north face, curved south face (apex z ~345)
 ------------------------------ North Avenue NW  (z ~370-373, 4-5 lanes) ---------------------------------
   Burge Parking Deck x 298-329   Alumni House x 339-362          North Avenue Apartments West x 499-518
```
- The field's long axis is at bearing 0.2 deg, so it is true north-south. All stand polygons are grid-aligned.
- Field to stand fronts (OSM): west 11 m, east 9 m, north and south ends about 3 m.
- Neighbours:
  - East, across Techwood: the East Campus dorms Glenn (x 513-545, z 96-179), Cloudman (z 187-218) and Harris
    (z 271-299). Brittain Dining Hall is at x 541-576, z 222-268. The Downtown Connector is at x ~612-642.
  - West, up the slope: Bill Moore Student Success Center (x 302-322, z 213-278) and William Emerson Building
    (x 300-324, z 155-187). Lyman Hall, Carnegie and Bradley are behind them. Power Plant Drive is at x 283-289.
  - Fowler Street does not run beside the stadium. It ends at Bobby Dodd Way and resumes south of North Avenue.
  - OSM tags a parking entrance at the Wardlaw Center's south-west corner, (380, 344.5). Not seen in photos.

## Bobby Dodd Stadium at Hyundai Field

- Identity:
  - Official name: Bobby Dodd Stadium at Hyundai Field. The Hyundai naming deal was announced 8 Aug 2023, and the
    playing surface became Hyundai Field.
    - Former names: Grant Field (1913-1988); Bobby Dodd Stadium at Historic Grant Field (1988-2023).
    - Nickname: "The Flats".
    - Address: 155 North Avenue NW.
  - Opened 27 Sep 1913, groundbreaking April 1913. GT calls it "the oldest on-campus stadium in major college
    football".
  - Capacity:
    - 51,913 for 2024-25, after part of section 217 and all of 218 and 219 were removed for the Fanning Center.
    - The Wikipedia infobox lists 52,113 for 2026-present.
    - 55,000 from 2003 to 2023. Record crowd 60,316 (1973, vs Georgia). About 50,000 after the 2027 renovation.
  - Architects and builders:
    - Original: Charles Wellford Leavitt. The 1913 west grandstand was built by students.
    - 2003 expansion: HOK Sport, $75.3M, with Carter/Turner as program manager.
    - 2009 videoboard: Icon Architects. Panasonic boards, erected by Memphis Sign.
    - Fanning Center (2026): The S/L/A/M Collaborative, built by DPR Construction, $90M (AJC).
    - 2027 renovation: EwingCole. Seen only in a search-result title; unconfirmed.
  - History:

    | Year | Change |
    |---|---|
    | 1913 | West grandstand |
    | 1924-25 | East and south stands: a horseshoe open to the north |
    | 1947 | West stands rebuilt with a large press box |
    | 1958 | Steel north stands (4,105 seats) |
    | 1962 | East upper deck |
    | 1968 | West upper deck |
    | 1985 | South stands razed for the William C. Wardlaw Jr. Center |
    | 1998 | Lights replaced |
    | 2002-03 | HOK expansion, rededicated 2 Sep 2003. Details below. |
    | 2009 | Panasonic videoboard, 40 x 60 ft, plus ribbon boards |
    | 2020 | Shaw synthetic turf, LED lights, sound system, new signs, a back-lit "Georgia Institute of Technology" sign on Wardlaw |
    | 2024 | North-east corner seats removed |
    | Aug 2025 | FieldTurf Vertex CORE surface |
    | May 2026 | Fanning Center opens in the north-east corner |
    | After the 2026 season | $70M renovation, done before the 2027 season |

    - The 2002-03 HOK expansion:
      - New north end-zone structure: 15,678 seats on two levels with a free-standing upper deck, 10 suites,
        the Howard Ector Letterwinners' Lounge, a 7,000 sq ft locker room and coaches' offices.
      - New lower east structure: 20 suites and 2,040 gold club chairbacks between the 25-yard lines.
      - 2,970 seats in front of Wardlaw at the south end.
      - The field moved about 30 ft north and 15 ft west.
    - The 2027 renovation (GT, 22 Jun 2026): 12,500 mesh chairbacks; a new south-end videoboard (a north-west
      board was dropped from the plan); a new sound system; a 165-seat Founders Club on the west side; an East
      Club overhaul; a VIP Members Club; remodelled suites.
  - OSM:
    - Stadium: way/618966004 (leisure=stadium, Q2907951).
    - Field: way/42793716, "Hyundai Field (Historic Grant Field)".
    - Grandstands: way/42706712 (west) and way/245699027 (north, east and south as one polygon).
    - Wardlaw Center: way/42706714.
  - Location:
    - Outline centroid: lat 33.772306, lon -84.392722; x 426.4, z 260.3.
    - Field centre: lat 33.772499, lon -84.392856; x 414, z 239.
    - Wikipedia point: 33.77250, -84.39278 (x 421, z 239).
    - Landmark stub anchor [422.5, 253.2]: inside the bowl, near midfield.
- Size:
  - Outline (OSM, including Wardlaw): x 324-485, z 114-353, about 161 x 239 m.
  - Field: 50.9 x 111.3 m (OSM pitch). A football field with end zones is 48.8 x 109.7 m, so the polygon
    includes part of the 6 ft white border.
  - The field is at y -4.8 (279.3 m above sea level). It is level with Bobby Dodd Way and 8-9.5 m below North
    Avenue. See "Field level versus the surrounding streets".
  - Heights are "estimated" from photo geometry and given above the field. The 40 x 60 ft (12.2 x 18.3 m) board
    was used as the scale in D02.

    | Element | Above field (m) | y | Source |
    |---|---|---|---|
    | Field wall (brick) | 1.5-2 | ~-3 | D21 |
    | East upper deck, top rail | ~28 (25-30) | ~+23 | D21, D04 |
    | East light frames, top | ~33-36 | ~+29..+31 | D21 |
    | West upper deck, rim (main roof of the stadium) | ~45 (40-50) | ~+40 | D03 |
    | West light frames on the rim, top (highest point) | ~51-53 | ~+47 | D03; frame height inferred |
    | North upper deck, rim | ~42 (38-46) | ~+37 | D04, D05 |
    | Videoboard, bottom / top | ~18 / ~31 | ~+13 / ~+26 | D02 |
    | Red sponsor sign on top of the board | ~35 | ~+30 | D02 |
    | Wardlaw parapet (11-12 m above North Avenue) | ~20 | ~+15 | D16, D17 |
    | Fanning Center main roof / glass lantern roof | ~22 / ~25-26 | ~+17 / ~+21 | F01 |

  - Seating rows (RateYourSeats, search result): upper west 26 rows, upper east 30 rows.
  - Tread depths (GT renovation FAQ): lower west 26.5-27 in; lower east and lower north 27 in; upper east
    25.75 in.
- Massing and roof:
  - A grid-aligned bowl of four stands with no roof over any seats.
    - North, east and south are one continuous U-shaped structure (OSM way/245699027).
    - The west grandstand is separate and meets the U at narrow joints in the north-west and south-west
      corners.
    - Both ends are closed: north by the 2003 two-level stands, south by low stands backed by Wardlaw and the
      videoboard.
    - The low south end is where the sky opens up: the Downtown skyline rises over Wardlaw (D07).
  - West stands (x 324-378, z 173-308; 135 x 54 m):
    - The tallest side. It is the press-box side and backs onto the Hill, whose ground is 13-17 m above the
      field.
    - Lower bowl of gold/tan seats with white portals.
    - Above it, two continuous glass bands for suites and press, each with a blue LED ribbon below.
    - Then the 1968 upper deck, 26 rows, open to the sky.
    - Three white lattice light frames stand on its rim. A tall single light pole is at the south-west corner.
    - From the west side outside, the stand rises only ~25-28 m above the ground (estimated).
  - North stands (back z 114, front z 180, x 332-437):
    - The 2003 structure: a lower bowl, with a free-standing upper deck carried on navy/slate steel. The steel
      is raking girders, diagonal columns and X-bracing, all exposed on the Callaway Plaza side.
    - The underside shows cream/light-grey precast risers with downlights.
    - Red-brick stair towers with dark grey caps and louvres, and dark steel stairs, stand at the back.
    - The west end is a diagonal wing whose back face looks south-west. Its corners are at (342, 125),
      (332, 135) and (370, 173).
    - A tall light pole stands at the north-west corner. The pole in D05 is at the north-east corner and
      predates the Fanning Center.
  - East stands (x 448-485, z 161-302):
    - Lower east (2003): aluminium bleachers with a central block of gold chairbacks between the 25s.
    - Behind the lower seats is a dark-glass club and suite band. Its fascia carries the Ring of Honor names
      (Joe Guyon, Billy Shaw, Peter Pund, Everett Strupper, Bill Fincher and others), with a blue LED ribbon.
    - Upper east (1962): aluminium seats in 30 rows with white vomitory boxes, on a white-painted steel frame.
    - The steel frame is exposed toward Techwood: trusses, raker beams, and a cantilevered walkway with white
      railings.
    - Three or four white lattice light frames stand on the back rim.
  - South stands (x 377-448, z 298-317): about 20-25 rows of aluminium bleachers.
    - They stand directly in front of the Wardlaw Center's field face.
    - The videoboard is centred on the field axis on top of Wardlaw (see the videoboard section).
  - North-east corner: the old Edge Center (1982) and seats 217-219 are gone. The Fanning Center fills
    x ~436-484, z ~106-165, with its top-floor dining overlook facing the field. It has its own section below.
  - South-east corner: the east stands wrap into the south stands. On Techwood there is a concrete ramp with an
    arched gate and banded brick and block (D09).
- Materials and colours (hex, sunlit, slightly cleaned; base / main / top):
  - Red brick (east base on Techwood, Wardlaw): #8E4632 / #A0533A / #B2654A. Sampled #9D533B on D16.
  - Light cast stone and concrete (pilasters, Wardlaw bands): #BDB9AD / #D2CFC3 / #E4E1D8. Sampled #D0CEC2 and
    #D2D2C7 on D16.
  - Dark glass (club bands, suites, Wardlaw): #1F2833 / #2A3340 / #3B4A5A. Sampled #2A3340 on D16.
  - North-deck steel (navy/slate paint): #1E2A3E / #2F3D55 / #4A5A72.
    - Sampled #434F63 on a sunlit face of D05; shaded faces read #131C31-#242F44.
  - East upper-deck steel and railings (white paint): #C9CDD0 / #E4E6E6 / #F4F5F3. Inferred: no clean sample.
  - Precast underside of the north deck: #93989F / #B4B6B8 / #C8CACC. D05 and D11.
  - Aluminium bleachers: #A9ADB0 / #C9CCCC / #E6E6E2. Sampled #F1ECE6 sunlit on D15 and #BCB6B1 on D21.
  - Gold chairbacks: #A89458 / #BFA96B / #D8C489. Sampled #BBA669 on D21, bright parts #E0CA8F.
  - Field wall brick: #966657 (D21).
  - Accents: GT Navy #003057; Tech Gold #B3A369. The LED ribbons are blue, about #1E5BD8 (inferred).
- Openings:
  - West: white portals into the lower bowl. The two suite and press levels are continuous dark glass bands.
    Gate 3, the Thomas and Mabel Reeder Gate, has a dark-brown frame, cream serif lettering and mesh gates
    (D12).
  - North (Callaway Plaza):
    - The football entrance: a glass front with a navy panel and white "GEORGIA TECH FOOTBALL" letters (D13).
    - Brick stair towers and open steel stairs.
    - The ground floor holds the locker rooms and is at plaza level, which is field level.
  - East on Techwood (D09, D10):
    - Red-brick piers and panels between white/light-grey concrete pilasters, with tall white-framed windows.
      There are some arches.
    - Above that, the open white steel and the cantilevered walkway.
  - South: Wardlaw's field face has 2-3 levels of dark glass bands between white/light-grey panels. The
    street entrance is on North Avenue (see the Wardlaw section).
- Signature features ranked by what reads from 20-60 m away:
  1. The free-standing north upper deck on exposed navy steel, with raking girders and X-bracing. It is the
     whole north face along Bobby Dodd Way and Callaway Plaza.
  2. The white steel upper decks with white lattice light frames on their rims (east and west). From outside,
     they read above the brick base and over the dorms.
  3. The south-end videoboard on top of Wardlaw, with the red sponsor sign above it and "WELCOME TO BOBBY DODD
     STADIUM" / "AT HYUNDAI FIELD" bands on its wings.
  4. The field sunk below North Avenue and the Hill: from the south and west you look down into the bowl.
  5. The brick-and-white-pilaster base along Techwood, ending at the Fanning Center's glass corner lantern.
  6. Wardlaw's curved brick-and-cast-stone front on North Avenue, with its wide stair.
  7. Inside the bowl: the gold chairback block at midfield on the east side, with the dark club band and blue
     ribbon above it.
  8. The statues: Bobby Dodd on Callaway Plaza; Heisman (with megaphone) and Homer Rice on a granite ashlar wall
     on the west side (D18).
- Viewpoints (eye 1.6 m above local ground unless noted):
  - Techwood Drive / Bobby Dodd Way corner: x 492, z 88; lat 33.773864, lon -84.392013; ground y -3.8; heading
    ~205 deg. Shows the Fanning lantern corner with the north upper deck behind it. Matches F01.
  - Callaway Plaza on Bobby Dodd Way: x 400, z 80; lat 33.773937, lon -84.393007; y ~-5.0; heading 180 deg.
    Shows the north upper deck. Matches D11 and D05.
  - Techwood Drive at the south end of the east stands: x 497, z 300; lat 33.771947, lon -84.391959; y ~+2.6;
    heading 0 deg. Shows the east facade running north. Matches D09.
  - North Avenue at the Wardlaw entrance: x 416, z 362; lat 33.771386, lon -84.392834; y +2.8; heading 0 deg.
    Matches D17 and D16.
  - Inside, not at ground level:
    - West lower bowl at the 50: x 370, z 240; lat 33.772490, lon -84.393331. Eye ~10 m above the field
      (y ~+5); heading 90-105 deg. Shows the skyline over the east deck. Matches D21.
    - North upper deck, top: x 414, z 125; lat 33.773530, lon -84.392856. Eye ~42 m above the field (y ~+37);
      heading 180 deg. Matches D07.
- Night:
  - LED floodlights (2020) on the lattice frames and corner poles.
  - Blue LED ribbons along the club and suite fascias.
  - The back-lit "GEORGIA INSTITUTE OF TECHNOLOGY" band on Wardlaw's field face.
  - The videoboard and its header, with the red sponsor sign.
  - Downlights under the north deck (D05, D11).
  - On the streets: warm sconces on the Fanning facade and its glowing lantern (F01); bronze lantern posts at
    the Wardlaw stair (D17).
- Tech Scan facts (suggested, all from sources above):
  - Opened 1913: the oldest on-campus stadium in major college football.
  - Capacity 51,913 (2024-25). Record crowd 60,316 vs Georgia (1973).
  - The field sits about 9 m below North Avenue.
  - Named for coach Bobby Dodd in 1988; the field was Grant Field until 2023.
- Photos viewed: D01-D22, F01, F02 (rendering), A02. Details in the Photo index.
- Inferred (no photo or source):
  - Exact cross-sections (rows, rise per row) of each stand. The stand profiles above are generalised from
    photos.
  - Turf and LED colour values; the white steel colour.
  - Height of the corner light poles. They look about as tall as the upper decks.
  - Height of the west light frames above the rim.
  - Whether the "TECH" letters on Wardlaw's North Avenue front survived the 2020 sign rebrand. They were last
    seen in 2019.
  - Where the two 2013 LED displays (46 x 6 ft) and two ribbons (75.6 x 3 ft) are mounted.
- Open questions:
  - Model the stadium as it is now, or as it will be after the 2027 renovation (chairbacks, new south board)?
  - How to show sponsor text and the midfield logo (see the field section).

## The field (Hyundai Field playing surface)

- Surface history: Bermuda grass 1913-1970 and 1995-2019; AstroTurf 1971-1994; Shaw Legion NXT synthetic
  2020-2025; FieldTurf Vertex CORE since Aug 2025. The first game on it was 6 Sep 2025.
- Current design (D15, FieldTurf drone photo, Aug 2025):
  - Dark green turf with a wide white border, about 6 ft.
  - Both end zones are navy, with "GEORGIA TECH" in one line of gold block letters outlined in white.
  - Midfield: the interlocking GT logo in gold with a white outline. Describe only; do not copy. See Open
    questions.
  - ACC logos at the 25-yard lines. Hyundai emblem and wordmark in white near the 30/35-yard lines.
  - White yard numbers and hash marks. Gold gooseneck goalposts on both end lines.
- Earlier designs, not current:
  - 2020 (GT announcement): a Tech Gold north end zone and a navy south end zone; "ATL" at the 30s; "404" on
    the sidelines; four trophies under each goalpost.
  - D07 (Oct 2020) shows green end zones with gold letters, so the paint changed during that season.
  - 2019 photos (D01) show natural grass.
- Size and place: OSM pitch x 388.5-439.4, z 183.2-294.5; centre x 414, z 239; level at y -4.8.
- Colours:
  - Turf: #2E4F27 / #3B6331 / #4C7740. Inferred: D07 is overcast (#405535) and D15 is dark (#192814).
  - End-zone navy: about #1B2A4A, close to GT Navy #003057. D15 read #0D0E19 at a dark exposure.
  - Letters: Tech Gold #B3A369.
  - Lines and border: #E8E8E4 in sun. D15 read #AFB0AA.
- Photos viewed: D15, D07, D01, A02.

## Videoboard and south-end signs

- Videoboard: Panasonic, 2009, 40 ft tall x 60 ft wide (12.2 x 18.3 m). It replaced a 24 x 32 ft board.
  - It sits on top of the Wardlaw Center, centred on the field axis at about x 414, on Wardlaw's field face
    (z ~319).
  - Bottom ~18 m and top ~31 m above the field (estimated, D02).
- Around the board (D02, D06, D14):
  - Header: "GEORGIA TECH [sponsor mark] YELLOW JACKETS", with a red sponsor sign on top. The top of that sign
    is ~35 m above the field.
  - Left and right wings: "WELCOME TO BOBBY DODD STADIUM" and "AT [Hyundai emblem] HYUNDAI FIELD". Before 2023
    the right wing read "AT HISTORIC GRANT FIELD" (D06).
  - Under the board: "1917 1928 NATIONAL CHAMPIONS 1952 1990".
  - Back-lit band "GEORGIA INSTITUTE OF TECHNOLOGY" on Wardlaw's field face (2020).
  - In 2020 the side panels carried airline ads.
- Ribbon boards (2009): in front of Wardlaw and along the sides, the blue LED bands on the east and west
  fascias.
- Future: the 2027 renovation adds a new south-end videoboard.
- Colours: board frame and wings near black, about #1C1F24 (inferred). The lettering is white.
- Photos viewed: D02, D06, D07, D14, D19 (old board, about 2009).

## Light towers

- LED fixtures since 2020. Earlier lights were replaced in 1998.
- White lattice frames, each about 6-8 m tall (estimated), stand on the back rims of the upper decks: 3 on the
  west (D03) and 3-4 on the east (D09, D10, D21).
- Tall single poles with multi-fixture heads stand at the south-west (D03), north-west and north-east (D05)
  corners. The north-east pole predates the Fanning Center; whether it remains is inferred.
- From the Downtown Connector, the east frames and the upper deck are what shows above the East Campus dorms
  (D08).
- Photos viewed: D03, D05, D08, D09, D10, D21.

## Field level versus the surrounding streets

DEM values (y relative to the Tech Green origin; +-1-2 m):

| Point | x, z | y | Relative to field |
|---|---|---|---|
| Field centre | 414, 239 | -4.8 | 0 |
| Callaway Plaza | 400, 95 | -4.5 | +0.3 |
| Bobby Dodd Way at Brittain Dr | 413, 83 | -5.2 | -0.4 |
| Techwood / Bobby Dodd Way corner | 492, 88 | -3.8 | +1.0 |
| Techwood at midfield | 493, 240 | +0.4 | +5.2 |
| Techwood at Wardlaw | 492, 340 | +4.1 | +8.9 |
| North Avenue at the Wardlaw entrance | 416, 372 | +3.2 | +8.0 |
| Wardlaw entrance sidewalk | 416, 362 | +2.8 | +7.6 |
| West: Bill Moore Student Success Center | 312, 245 | +12.6 | +17.4 |
| West: Emerson Building | 312, 170 | +8.1 | +12.9 |

- The field and Bobby Dodd Way share one level. The north end is entered at grade, and the locker rooms in
  the north building open onto the plaza.
- Techwood climbs about 8 m from Bobby Dodd Way to North Avenue, so the east base gets taller toward the
  north.
- North Avenue is 8-9.5 m above the field. Wardlaw's North Avenue front is two storeys plus a brick box over a
  wide stair of about 12 steps (~2.5 m). Its field face is about twice as tall.
- The west side is 13-21 m above the field. The west stands are dug into the slope below the Hill.
- Wikipedia agrees: the field sits partly below street level, and the grade rises from north to south.
- The DEM blurs the banks. Model a level field platform at y -4.8 with retaining walls under the west and
  south stands (inferred).

## The Midtown skyline view

The skyline is not part of this landmark. It comes from the outer-ring tall buildings, but these particular
towers must exist at these heights because they are the stadium's backdrop. OSM heights; headings and distances
are from the west stands at (350, 240).

| Building | Height (m) | Heading (deg) | Distance |
|---|---|---|---|
| Bank of America Plaza (way/39449840) | 311.8 | 104.6 | 708 m |
| Tower Square / AT&T Midtown Center (way/26800371) | 206 | 87.1 | 645 m |
| CODA | 118.9 | 57.6 | 621 m |
| ViewPoint | 150 | 56.5 | 1061 m |
| One Atlantic Center | 250 | 19.5 | 1712 m |
| 1180 Peachtree | 200 | 28 | 1.8 km |
| Promenade | 211 | 24 | 1.9 km |
| Four Seasons | 186 | 27 | 1.7 km |
| Truist Plaza | 265 | 149 | 1263 m |
| 191 Peachtree | 234.7 | 158 | 1610 m |
| Peachtree Summit | 125 | 143 | - |
| State of Georgia Building | 169 | 172 | - |
| Centennial Tower | 164 | 176 | - |
| One Coca-Cola Plaza | 122.8 | 238 | 336 m |

- The classic view (D21, D01): from the west stands, look east over the east upper deck. Tower Square and Bank
  of America Plaza stand right behind the deck, and Bank of America Plaza rises about 12 deg above its rim.
- The Midtown cluster (One Atlantic Center, 1180 Peachtree, Promenade, Four Seasons) lies to the north-north-
  east, over the north end and the Fanning corner (D04, D20).
- Downtown lies to the south-south-east, behind the Wardlaw board (D07).
- The Westin Peachtree Plaza cylinder shows in D07 but has no OSM height. Its height, about 220 m, is from
  general knowledge and unverified.
- The Fanning Center's top-floor "Dining Overlook" is designed around the field and skyline view (S/L/A/M).
- Photos viewed: D01, D04, D07, D20, D21.

## Street facades: North Avenue and Techwood Drive

- North Avenue (z ~372, 4-5 lanes): the Wardlaw Center's curved brick front. See its own section.
- Techwood Drive (x ~492-495; 2 lanes plus a bike lane, 3 lanes near North Avenue):
  - The east stand's base runs from the Fanning Center (z ~165) to the south-east ramp (z ~302). It is red
    brick piers and panels between white/light-grey concrete pilasters, with tall white-framed windows and some
    arches.
  - Above the base is the white steel upper-deck frame with its walkway and light frames (D09, D10).
  - North end: the Fanning Center (2026), with deep red brick, cast stone, tall windows and the glass corner
    lantern (F01).
  - The building line sits 7-10 m from the kerb. Across the street: benches and picnic tables at x ~504-512
    (OSM), then the dorms.
- Before 2024, the north end of Techwood had the Edge Center in grey precast and the navy steel "Gate 8 /
  Beech Family Gate" stair (D10, D20). Both are gone.
- Photos viewed: D09, D10, D16, D17, D20, F01.

## William C. Wardlaw Jr. Center (south end of the stadium)

- Identity:
  - Athletic offices and field house, built on the site of the south stands, which were razed in 1985. It
    replaced Heisman Gym. Year of completion and architect not found.
  - OSM way/42706714. Centroid about x 416.8, z 333.5; lat 33.771644, lon -84.392825.
- Size:
  - Footprint: a "D" shape 89 m wide (x 371-460) and 27 m deep. The north (field) face is straight at
    z ~318-319. The south face bulges toward North Avenue to an apex at z ~345.
  - Parapet ~11-12 m above North Avenue (~20 m above the field, y ~+15; estimated).
  - On the street side: two storeys plus a brick box. On the field side: about 4 levels (inferred from the
    grade).
- Massing and roof: a flat roof. The videoboard stands on its field edge.
- Materials and colours:
  - Street face (D16, D17): red-orange brick bands alternating with light-grey cast-stone bands.
    - Brick: #8E4632 / #A0533A / #B2654A.
    - Bands: #D2CFC3.
    - Dark bronze window frames, about #3A3430 (inferred).
    - Glass: #2A3340.
  - Field face (D06): white/light-grey panels with dark glass bands, about #C9CDD0 (overcast samples read
    #6F7A83). A red-brick block sits at the east end.
- Openings:
  - Windows: dark bronze, with 2 x 2 lights.
  - Entrance: centred in the curved front. A recessed dark-glass entry at the top of a wide concrete stair of
    about 12 steps.
  - Over the entrance, a large triangular brick "arrow" carries dark pewter "TECH" letters (about #4F5257,
    inferred) and small white relief tiles.
  - The engraved band reads "WILLIAM C. WARDLAW JR. CENTER".
- Signature features ranked:
  1. The curved banded brick front facing North Avenue.
  2. The triangular brick "arrow" with "TECH" over the entrance.
  3. The wide stair with bronze lantern lamp posts.
  4. Seen from inside the stadium: the videoboard on its roof edge.
- Viewpoints: North Avenue at the entrance (see above). Also Techwood / North Avenue corner, x 488, z 368;
  lat 33.771332, lon -84.392056; heading ~285 deg (inferred view, no photo).
- Night: the bronze lanterns at the stair; the back-lit GIT band on the field face.
- Photos viewed: D06, D16, D17, D19.
- Inferred: completion year, interior levels, roof colour.

## Thomas A. Fanning Student-Athlete Performance Center (north-east corner)

- Identity:
  - Opened with a ribbon cutting on 14 May 2026.
  - The S/L/A/M Collaborative; DPR Construction; $90M (AJC).
  - Over 100,000 sq ft. Other sources say 108,000 and 115,000.
  - It stands on the footprint of the Edge/Rice Center (1982) and the removed seats 217-219.
  - Cross-laminated timber throughout. It reuses steel from the demolished part of the stadium.
  - Not in OSM. Footprint from the Esri aerial (A02): x ~436-484, z ~106-165, about 48 x 59 m.
  - Centre about x 460, z 135; lat 33.773439, lon -84.392359.
- Size:
  - Four storeys (AJC; F02 shows four levels above Callaway Plaza).
  - Main roof ~22 m above the plaza (y ~+17); the glass lantern ~25-26 m (y ~+21). Estimated from F01, +-4 m.
  - The football locker rooms, lobby and recruiting rooms are at field level below and around it (F02).
- Massing and roof:
  - A brick block with a flat roof and a deep flat overhang with a warm timber (CLT) soffit.
  - At the Techwood / Bobby Dodd Way corner, a tall glass box (the lantern) rises above the brick.
  - On the field side: an "Athletes Patio" terrace and, on the top level, athletic dining with a "Dining
    Overlook" facing the field.
  - The north upper deck looms behind it to the west (F01).
- Levels (F02 rendering):
  - Level 1: lobby on Callaway Plaza; sports science.
  - Level 2: sports medicine and analytics.
  - Level 3: hydrotherapy, strength and conditioning, meeting rooms, and the Athletes Patio.
  - Level 4: athletic dining, the dining overlook, offices.
  - A field access tunnel leads to the field.
- Materials and colours (F01 was taken at dusk, so all values are corrected by eye; low confidence):
  - Deep red brick: #6E3A30 / #82443A / #9A5546. Sampled #774641 under warm dusk light.
  - Limestone-coloured cast stone (window surrounds, cornices, base): about #D9CDB4 (inferred).
  - Window frames dark, about #2B2E30; spandrels dark green-grey, about #3C4640 (inferred).
  - Soffit: warm timber, about #C08A55 (inferred).
  - Lantern glass: clear, glowing warm at night.
- Openings:
  - Tall windows, about 2 storeys high, in cast-stone surrounds along Techwood, with up/down wall sconces
    between them.
  - Lobby entrance on Callaway Plaza. The paving is light concrete with red brick bands.
- Signature features ranked:
  1. The glass corner lantern with white "GEORGIA TECH" letters, under the deep timber-soffit overhang.
  2. The large gold 3-D "GT" letter sculpture on the corner plaza at Techwood / Bobby Dodd Way. It is a logo
     shape: see Open questions.
  3. The tall brick-and-cast-stone bays with sconces along Techwood.
  4. The navy north upper deck rising behind it.
- Viewpoints: Techwood / Bobby Dodd Way corner, x 492, z 88, heading ~205 deg. Matches F01.
- Night: warm sconces washing the brick; the lantern glowing; white letters.
- Photos viewed: F01; F02 (rendering); A02. F03 was downloaded but never opened; nothing is claimed from it.
- Inferred: exact heights; colours (dusk photo only); the field-side elevation, seen only in the F02
  rendering.

## Site plan: CRC and Roe Stamps Field (measured from OSM)

```
           6th Street NW (z ~-288..-290)                                       Ferst Drive NW
  Zbar Hall (x -726..-658, z -336..-294)                                        (x ~-484..-470)
        +---------------- ROE STAMPS FIELD: turf x -688..-491, z -281..-193 ---------------+
 sand   |   rotated 3.8 deg clockwise; ~183 x 67 m; running lane all round (track way)     |
 volley |   (aerial: soccer markings on the east half, lacrosse on the west half)          |
 x -709 +-----------------------------------------------------------------------------------+
  ..-698   CRC PARKING DECK x -688..-532, z -194..-145 (car entrance on the west at (-686,-182))
 ORGT      +---------------- CAMPUS RECREATION CENTER (x -694..-532, z -153..-40) --------+
 storage   |  BIG HALL (natatorium, courts above)       | lattice mast at NE corner (-590,-147)
 x -736    |  x ~-692..-590, z ~-150..-85               | EAST WING (2004) x ~-590..-532       |  lawn
 ..-703    |  stepped south-west edge along Tech Pkwy   | curved wing roofs, entrance ~(-540,-100)
           +------ south block x ~-614..-573, z ~-72..-40 -----------------------------------+
   Tech Parkway NW runs diagonally to the south-west        Whitehead Student Health Center
                                                            (x -564..-506, z -37..1)
```
- The CRC, the deck and the field are all rotated about 3.8-3.9 deg clockwise from the grid. Their long edges
  are at bearing 93.8-94.1 deg.
- Ground falls from Ferst Drive (y ~+18.5) to the field (y ~+10.4) and on to 6th Street (y ~+6.3).

## Campus Recreation Center (CRC) and McAuley Aquatic Center

- Identity:
  - Campus Recreation Center (CRC), 750 Ferst Drive. GT building 160.
  - Inside it is the Coach Herb McAuley Aquatic Center, named in 2016 (announced 2015).
  - History:
    - 1977: built as the Student Athletic Center (SAC).
    - 1996 Olympics: rebuilt as the Georgia Tech Aquatic Center for swimming, diving, synchronised swimming,
      water polo and the pentathlon swim.
      - Architect Stanley, Love-Stanley; completed 1995; $16.8M.
      - Olympic seating 14,600. A sweeping roof on sloping trusses, with open sides. A temporary 4,000-seat
        water polo venue stood next to it.
      - A GTRI solar array on the roof: up to 340 kW, about 400 MWh a year, also heating pool water.
    - 2001-04: renovated and expanded by Skanska (design-build) with Hastings + Chivetta. Occupied Aug 2004;
      $37-45M.
      - The natatorium was enclosed and its seating cut to 1,950.
      - A court floor was hung from the roof above the pool.
      - The roof was kept because of a 25-year solar research project.
      - About 300,000 sq ft in total (CRC site: 300,659 sq ft).
    - 2021: a project titled "CRC Roof Investigation & Solar Panel Removal", $600k (search result only). The
      current aerial (A01) shows a plain roof.
    - 2026: physical therapy space and an esports suite (due May 2026).
  - OSM way/179224195: building=sports_centre, building:levels=5, Q5547831.
  - Location:
    - Centroid lat 33.775662, lon -84.404041; x -621.0, z -110.8; ground y ~+12.2.
    - The entrance side is at y ~+17, the field-side grade at y ~+10.
- Size:
  - Footprint (OSM): x -694..-532 (162 m east-west), z -153..-40 (113 m north-south); 12,080 m2.
  - Levels: 5 (OSM). Pool on the lowest level. Six courts on the 4th floor. An indoor track on the 5th floor
    (6.5 laps per mile) with Downtown views. The CRC site also mentions the track with the 4th-floor courts.
  - Climbing wall: 39 ft under a 100-ft (30.5 m) ceiling.
  - Height of the big hall's roof top: ~32 m above the north (field-side) grade, y ~+42. Estimated; range 26-35
    m; medium-low confidence. The evidence:
    - S01 geometry gives 26-30 m above field level.
    - The 100-ft ceiling implies at least 31 m plus roof build-up.
    - On the winter aerial A01, the hall casts a shadow about 33 m long onto the deck top. At a winter sun of
      30-40 deg, that is 19-28 m above the deck top. Consistent.
  - Relative to the east entrance grade, the roof is ~25 m up. The lattice mast rises roughly 8-10 m above the
    roof edge (estimated, low confidence).
- Massing and roof:
  1. Big hall (the 1996 natatorium, with the courts hung above the pool): x ~-692..-590, z ~-150..-85, about
     100 x 65 m. The tallest mass.
     - Silver-grey metal walls.
     - Light grey standing-seam metal roof; the ribs run north-south on A01.
     - The top is nearly flat, and its east end rolls down in a large-radius curved eave (C01, S01).
     - In 2010 the top carried solar panels on both sides of a central walkway (C01, C04).
  2. A dark steel lattice mast at the hall's north-east corner, about (-590, -147). It shows on the roof edge
     in C01, C02 and S01 and as a dark diagonal on A01. Its function is not found.
  3. East wing (2004 addition), x ~-590..-532:
     - Three stacked, convex white/silver "wing" roofs stepping down, each with a curved clerestory glass band
       under it (C02).
     - A tall silver box with a 4 x 4 window grid rises behind them (C02, C03).
     - Red brick wainscot at the base.
  4. North block, facing the deck and the field (C01, S01):
     - A three-storey red-brick block with white cast-stone bands and big grid windows.
     - Two sloped metal "wing" canopies over its top windows.
     - The metal hall rises above it.
  5. South block, x ~-614..-573, z ~-72..-40: a lower flat-roofed block. Its use is not found.
  6. The south-west edge steps in a sawtooth along Tech Parkway, from (-614, -72) to (-693, -101). There is a
     row of rooftop units along it (A01).
- Materials and colours:
  - Metal wall panels, silver-grey with horizontal reveals: #8E99A6 / #A9B3BE / #C3CBD3. Sampled #98A5B5 on
    C02, sunlit; #6F7A85 on C01, overcast.
  - Curved wing roofs, white/silver: #D4D3CB / #E9E8E0 / #F6F5EF. C02 read #FBF9EE, overexposed.
  - Big hall roof: light grey, about #B9BCBC (inferred from A01).
  - Clerestory glass: #26324A / #334360 / #4A5C7A (C02).
  - Lattice mast: #4A4F5F, highlight #818A99 (C02).
  - Entrance canopy and masts: white, about #E2E3DC. C02 read #C6C7BC.
  - Red brick (wainscot, north block): #7A3A2C / #8A3F2E / #9C4D38. Inferred: the C01 sample was in shade.
  - Cast-stone bands: #D2CFC3 (inferred, same family as Wardlaw).
- Openings:
  - Curved clerestory bands under each wing roof.
  - A 4 x 4 window grid on the tall box. Big multi-pane grid windows in the brick block.
  - Main entrance (C03): a row of aluminium-framed glass doors under a long white cantilevered canopy.
    - The canopy is held by white masts with diagonal tie rods and carries a dark sign band, "CAMPUS
      RECREATION CENTER".
    - A red glass spike sculpture stands beside it.
  - Which side the entrance faces is not shown by any photo. East toward Ferst Drive at about (-540, -100) is
    inferred: OSM puts bike racks and a repair station at (-530, -104..-110), and A01 shows a projecting
    element there.
- Signature features ranked by what reads from 20-60 m away:
  1. The huge silver-grey metal hall with its curved eave. It reads from Stamps Field, Tech Parkway and the
     upper floors of West Campus.
  2. The stack of curved white wing roofs with glass clerestory bands on the east front.
  3. The dark lattice mast at the hall's north-east corner.
  4. The white cable-stayed entrance canopy with the "CAMPUS RECREATION CENTER" band.
  5. The red-brick north block with white bands and sloped canopies, seen over the parking deck.
  6. The tall silver box with its 4 x 4 window grid.
  7. The red glass sculpture at the entrance.
- Viewpoints (eye 1.6 m):
  - Stamps Field centre: x -600, z -230; lat 33.776740, lon -84.403814; ground y ~+10.4; heading ~185 deg. Looks
    over the deck at the north elevation. Matches C01 and S01.
  - Lawn east of the entrance: x -505, z -100; lat 33.775564, lon -84.402788; y ~+18.7; heading ~270 deg.
    Matches C02 and C03 if the entrance does face east (inferred).
  - Ferst Drive sidewalk: x -492, z -110; lat 33.775655, lon -84.402647; y ~+18.5; heading ~255 deg (no photo).
- Night: interior light through the clerestories and grid windows; the lit canopy; the Stamps Field poles in
  front (S02). All inferred, except that S02 shows the deck lit at dusk.
- Campus Recreation Parking Deck (way/42872520):
  - x -688..-532, z -194..-145, about 156 x 44 m.
  - Grey concrete spandrels with horizontal openings and red brick piers, and a striped red-brick stair tower
    (C01).
  - The top deck is open parking (A01). The car entrance is on the west, at (-686, -182) (OSM).
  - About two levels show above the field. The top deck is roughly 6-7 m above the turf (estimated, +-2 m).
  - Concrete: #9E9B93 / #B9B4A8 / #CFCBC1 (inferred).
- Tech Scan facts (suggested):
  - 1996 Olympic venue for swimming, diving, synchronised swimming and water polo.
  - Enclosed and expanded in 2001-04 to about 300,000 sq ft.
  - Home of the Coach Herb McAuley Aquatic Center.
  - 5th-floor indoor track: 6.5 laps to the mile.
  - Climbing wall 39 ft tall under a 100 ft ceiling.
- Photos viewed: C01-C06, S01, S02, S03 (not useful), A01. Details in the Photo index.
- Inferred (no photo or source):
  - Which side the entrance faces.
  - The roof profile, and whether the hall's curve is one eave or a full barrel.
  - The function and height of the lattice mast.
  - The brick colour.
  - All heights (estimates).
  - The use of the south block.
- Open questions: which side is the main entrance? Is the solar roof wanted?

## Roe Stamps Field

- Identity:
  - Roe Stamps Field, also "SAC Field" (OSM alt_name, after the old Student Athletic Center).
  - Presumably named for alumnus and donor E. Roe Stamps IV. Inferred; no source read here confirms it.
  - OSM:
    - Field: way/42877981. leisure=pitch, sport=athletics;soccer, surface=artificial_turf, lit=yes,
      access=private, GT building number 348.
    - Track: way/924973441 (leisure=track, sport=running).
    - Fence along the south edge: way/1453230977.
  - Centroid: lat 33.776630, lon -84.403632; x -583.1, z -217.8.
  - The CRC site lists "Roe Stamps Recreation Fields and Track".
- What it is: a lit synthetic-turf recreation field for general recreation, sport clubs and intramurals, with a
  running lane around it.
  - A video board for viewing parties had its ribbon cutting in 2020. Its position on the field is unknown.
  - The turf was renovated in 2013 and again in 2025-26. GT News (Feb 2026) reported the work complete:
    - New padding and a multi-layer synthetic surface.
    - Lines for soccer, lacrosse, flag football, rugby and softball.
    - New windscreens, gates and hydration stations.
    - Stormwater detention beneath the field.
  - OSM water taps at the four corners, (-565.5, -192.8), (-495.7, -191.1), (-488.0, -270.9) and
    (-685.4, -283.7), are probably those hydration stations.
- Size:
  - Turf polygon: long edges 179 and 186 m, short edges 65 and 69 m (about 183 x 67 m); 14,581 m2.
  - Rotated 3.8 deg clockwise: the long axis runs at bearing 93.8 deg.
  - Track polygon: x -690..-488, z -284..-192; 15,927 m2. That leaves a lane about 2.5 m wide all round the
    turf.
  - Level: y ~+10.4 (DEM) at the centre and the south-west corner. The ground falls to y +6.3-6.7 at 6th Street
    and rises to y ~+18.5 at Ferst Drive.
  - Model a level platform at y ~+10, with a bank or retaining wall up to Ferst Drive on the east and a drop
    toward 6th Street on the north-east (inferred).
- Layout and features:
  - Esri aerial (A01): soccer markings on the east half, lacrosse markings on the west half, and a dark band
    around the perimeter. The aerial may predate the 2025-26 relining.
  - Tall light poles with multi-fixture heads on the south side (S01, C01). Count and height are inferred:
    about 4-6 poles, 20-25 m tall.
  - Black chain-link fence (S02) and windscreens.
  - Sand volleyball courts in Alumni Park to the west: pitches way/42877995 and way/42877997 at x -709..-698.
- Surroundings:
  - South: the CRC parking deck directly abuts the field, with the CRC behind it.
  - East: Ferst Drive and trees.
  - North: 6th Street NW, then the dorms.
  - West: Alumni Park.
  - Dorms to the west and north: Maulding (way/42872533), Zbar (way/42825900, x -726..-658, z -336..-294),
    Freeman (way/42872604), Montag (way/42872589).
- Materials and colours:
  - Turf: #2E5A2A / #3B6E34 / #4C8243. Inferred: A01 and S01 show a mid green, brighter than the stadium turf.
  - Lines: white #E8E8E4.
  - Perimeter lane: dark, about #3E4245. Inferred from A01; the material is unknown.
  - Fence: black #1E1F20.
  - Light poles: galvanised grey #9DA2A5 (inferred).
- Signature features ranked:
  1. The big flat green field with the CRC's metal hall rising behind the parking deck.
  2. The tall light poles along the south side.
  3. The black fence and windscreens.
  4. The sand courts and trees on the west side.
- Viewpoints:
  - North-east corner at Ferst Drive / 6th Street: x -490, z -285; lat 33.777237, lon -84.402626; y ~+6.7;
    heading ~225 deg. No matching photo.
  - Alumni Park sand courts: x -700, z -245; lat 33.776876, lon -84.404895; y ~+10.5; heading ~110 deg.
    Matches S02.
  - Field centre looking south at the CRC: x -600, z -230; heading ~185 deg. Matches S01 and C01.
- Night: the field lights; the lit parking deck behind (S02); the CRC windows.
- Tech Scan facts (suggested): a lit multi-sport turf field with a running loop; renovated in 2025-26 with
  stormwater storage under the turf; also called SAC Field.
- Photos viewed: S01, S02, C01, A01. The second Commons search for field photos was rate-limited (HTTP 429)
  and was not retried.
- Inferred: turf, lane and pole colours; pole count and height; the video board position; the current line
  layout.

## Colour summary

| Material | base | main | top | Basis |
|---|---|---|---|---|
| Stadium and Wardlaw red brick | #8E4632 | #A0533A | #B2654A | D16 sunlit #9D533B |
| Fanning deep red brick | #6E3A30 | #82443A | #9A5546 | F01 dusk #774641; low confidence |
| Cast stone / light concrete bands | #BDB9AD | #D2CFC3 | #E4E1D8 | D16 #D0CEC2 |
| Fanning cast stone (warmer) | | #D9CDB4 | | inferred |
| Dark glass (stadium, Wardlaw) | #1F2833 | #2A3340 | #3B4A5A | D16 |
| North-deck steel (navy/slate) | #1E2A3E | #2F3D55 | #4A5A72 | D05 #434F63 sunlit, #131C31-#242F44 shade |
| East deck steel and railings (white) | #C9CDD0 | #E4E6E6 | #F4F5F3 | inferred |
| Precast deck underside | #93989F | #B4B6B8 | #C8CACC | D05, D11 |
| Aluminium bleachers | #A9ADB0 | #C9CCCC | #E6E6E2 | D15, D21 |
| Gold chairbacks | #A89458 | #BFA96B | #D8C489 | D21 #BBA669 |
| Field wall brick | | #966657 | | D21 |
| Stadium turf | #2E4F27 | #3B6331 | #4C7740 | inferred (D07 overcast, D15 dark) |
| End-zone navy | | #1B2A4A | | D15, adjusted |
| End-zone letters, goalposts | | #B3A369 | | Tech Gold |
| Field lines and border | | #E8E8E4 | | D15, adjusted |
| LED ribbon (night) | | #1E5BD8 | | inferred |
| CRC metal panels | #8E99A6 | #A9B3BE | #C3CBD3 | C02 #98A5B5 |
| CRC curved wing roofs | #D4D3CB | #E9E8E0 | #F6F5EF | C02 |
| CRC big hall roof | | #B9BCBC | | inferred from A01 |
| CRC clerestory glass | #26324A | #334360 | #4A5C7A | C02 |
| CRC lattice mast | | #4A4F5F | #818A99 | C02 |
| CRC brick | #7A3A2C | #8A3F2E | #9C4D38 | inferred |
| Parking deck concrete | #9E9B93 | #B9B4A8 | #CFCBC1 | inferred |
| Stamps Field turf | #2E5A2A | #3B6E34 | #4C8243 | inferred |

Rejected samples: D09, D10 and D11 have a magenta or blue cast. S01 is darkened by its overlay. The C01 brick
and the C02 brick are in shade. D15 is a dark exposure. D06 is overcast. The F01 cast-stone box hit brick.

## Text sources

| Source | Used for |
|---|---|
| en.wikipedia.org/wiki/Bobby_Dodd_Stadium | Names, dates, capacities, record crowd, surfaces, 2003 expansion, field below street level, "Full Steam Ahead" (~$500M, 15 May 2025) |
| ramblinwreck.com, Bobby Dodd Stadium renovation FAQ | Tread depths, 2027 scope, ~50,000 capacity after |
| ramblinwreck.com, "Design for Bobby Dodd Stadium at Hyundai Field renovation is complete" (22 Jun 2026) | $70M, 12,500 chairbacks, new south board, Founders Club, East Club, timing |
| ramblinwreck.com, "Fanning Center officially opens" (14 May 2026) | Opening, uses, dining overlook |
| slamcoll.com, Georgia Tech Student-Athlete Performance Center | Architect, CLT, reused steel, F01 and F02 |
| fieldturf.com, Georgia Tech article (18 Aug 2025) | Vertex CORE, first game, D15 |
| ramblinwreck.com, "Georgia Tech unveils Bobby Dodd Stadium refresh" (3 Sep 2020) | Shaw turf, LED lights, 2020 field design, GIT sign |
| ramblinwreck.com, new football video board (Jul-Aug 2009) | 40 x 60 ft board, Icon Architects, ribbons |
| sportsvideo.org (12 Dec 2013), Panasonic | 2013 displays and ribbons |
| ramblinwreck.com, "Expanded Bobby Dodd Stadium culminates ambitious building project" | 2003 HOK scope |
| news.gatech.edu, campus construction articles of 22 Aug 2022 and 24 Feb 2026 | Stamps Field renovation scope and completion (2026 article); project timing |
| en.wikipedia.org/wiki/Georgia_Tech_Campus_Recreation_Center | SAC 1977, Olympic use, renovation, PV |
| architectmagazine.com/?p=271308 | 2004 renovation: enclosure, suspended courts, kept roof |
| crc.gatech.edu facilities pages | Pool, courts, track laps, climbing wall, 300,659 sq ft, S01-S03 |
| Search results only | AJC ($90M, four storeys); Skanska + Hastings + Chivetta; 2021 solar-removal project; McAuley naming 2016; RateYourSeats rows; EwingCole |
| OSM cache (data/raw/osm_core.json) and project DEM (data/terrain.bin.gz) | All footprints, streets, neighbours, ground levels |
| Not read | Hastings + Chivetta page (TLS error; not bypassed); athleticbusiness.com and tradelineinc.com (HTTP 403) |

## Photo index

Local folder:
/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/athletics/

In the entries below, `refs/<file>` means that folder.
- Commons URLs start with https://upload.wikimedia.org/wikipedia/commons/; written as `cw/...` below. The file
  pages are https://commons.wikimedia.org/wiki/File:<name>.
- Every file listed was opened with Read, except F03.
- Nothing was copied into the project.

Bobby Dodd Stadium:

- D01: `cw/thumb/a/ac/Bobby_Dodd_Stadium%2C_GT.jpg/1280px-Bobby_Dodd_Stadium%2C_GT.jpg`, `refs/D01_sw_corner_2019.jpg`
  - Shows: from the south-west corner, upper level. East and north stands, the 2019 grass field, the Midtown
    skyline.
  - Changed: confirmed the U-shaped north-east-south bowl plus a separate west stand.
- D02: `cw/thumb/b/bd/Bobby_Dodd_Stadium_at_night.jpg/1280px-Bobby_Dodd_Stadium_at_night.jpg`, `refs/D02_night_east_south_2019.jpg`
  - Shows: night, from the north-east looking south. East stands, the Wardlaw board, signs.
  - Changed: board height calibration (bottom ~18 m, top ~31 m, sign ~35 m above the field).
- D03: `cw/thumb/7/7c/Bobby_Dodd_Stadium_west_stands.jpg/1280px-Bobby_Dodd_Stadium_west_stands.jpg`, `refs/D03_west_stands_night_2019.jpg`
  - Shows: night, from the south-east. West stands, 3 light frames, the south-west pole.
  - Changed: west rim ~45 m; three frames on the west.
- D04: `cw/thumb/6/63/Bobby_Dodd_Stadium%2C_Atlanta_skyline.jpg/1280px-Bobby_Dodd_Stadium%2C_Atlanta_skyline.jpg`, `refs/D04_from_crosland_2019.jpg`
  - Shows: elevated, from Crosland Tower. The north upper-deck steel from behind; the skyline.
  - Changed: north rim 38-46 m; skyline directions.
- D05: `cw/thumb/3/32/Bobby_Dodd_Stadium%2C_upper_north_stands.jpg/960px-Bobby_Dodd_Stadium%2C_upper_north_stands.jpg`, `refs/D05_upper_north_2019.jpg`
  - Shows: the north upper deck from the north lot. Navy steel, precast underside, brick stair towers, the
    north-east pole, the AT&T tower.
  - Changed: steel and underside colours; the stair towers.
- D06: `cw/thumb/4/4d/South_endzone_stands%2C_Bobby_Dodd_Stadium.jpg/1280px-South_endzone_stands%2C_Bobby_Dodd_Stadium.jpg`, `refs/D06_south_endzone_2019.jpg`
  - Shows: south stands, Wardlaw's field face, the board, the red brick block, "AT HISTORIC GRANT FIELD".
  - Changed: Wardlaw field-face materials.
- D07: `cw/thumb/0/0c/GT1-ND2020.jpg/1280px-GT1-ND2020.jpg`, `refs/D07_turf_ND_2020.jpg`
  - Shows: Oct 2020, from the north upper deck. Green end zones with gold letters, the Wardlaw board, east
    stands, the Downtown skyline.
  - Changed: the 2020 paint was not permanent; the Downtown view lies south.
- D08: `cw/thumb/7/79/Bobby_Dodd_Stadium%2C_Georgia_Tech_Yellow_Jackets%2C_Atlanta%2C_Georgia_%286120625696%29.jpg/1280px-Bobby_Dodd_Stadium%2C_Georgia_Tech_Yellow_Jackets%2C_Atlanta%2C_Georgia_%286120625696%29.jpg`, `refs/D08_corner_northave_techwood_2011.jpg`
  - Shows: 2011, from the Downtown Connector. Dorms in front; the upper deck and light frames, the Tech Tower
    turret and the power-plant smokestack above them.
  - Changed: what reads from the Connector.
- D09: `cw/thumb/2/2b/East_Stands_of_Bobby_Dodd_Stadium.jpg/1280px-East_Stands_of_Bobby_Dodd_Stadium.jpg`, `refs/D09_east_exterior_2013.jpg`
  - Shows: 2013, Techwood looking north. The brick-and-pilaster base, the white steel deck, the south-east ramp
    gate.
  - Changed: the Techwood facade.
- D10: `cw/thumb/8/8d/Picture_of_East_stands_of_Bobby_Dodd_stadium.jpg/1280px-Picture_of_East_stands_of_Bobby_Dodd_stadium.jpg`, `refs/D10_east_from_techwood_2012.jpg`
  - Shows: 2012, Techwood looking south. The facade rhythm; the Edge Center and Gate 8, both since replaced.
  - Changed: the facade rhythm; what the Fanning Center replaced.
- D11: `cw/thumb/a/a1/Picture_of_North_stands_of_Bobby_Dodd_stadium.jpg/1280px-Picture_of_North_stands_of_Bobby_Dodd_stadium.jpg`, `refs/D11_north_from_bdway_2012.jpg`
  - Shows: 2012, the north upper deck from Bobby Dodd Way.
  - Changed: the free-standing deck structure at plaza level.
- D12: `cw/thumb/d/de/Thomas_and_Mabel_Reeder_Gate.jpg/1280px-Thomas_and_Mabel_Reeder_Gate.jpg`, `refs/D12_reeder_gate_west.jpg`
  - Shows: Gate 3 on the west side.
  - Changed: the gate design.
- D13: `cw/0/08/Georgia_Tech_Football.jpg`, `refs/D13_entry_2019.jpg`
  - Shows: 2019, the north football entrance.
  - Changed: the glass entrance with a navy panel and white letters.
- D14: `cw/9/9e/Tech_Enters_The_Field_2023.jpg`, `refs/D14_enters_field_2023.jpg`
  - Shows: night, 2023. The board wing reads "AT HYUNDAI FIELD".
  - Changed: the current wing text.
- D15: https://fieldturf.com/image/1/1280/720/uploads/articles/georgia-tech_2-en-1755558528.jpeg, `refs/D15_fieldturf_2025.jpg`
  - Shows: drone photo, Aug 2025. The current field design.
  - Changed: the whole field section.
- D16: `cw/thumb/c/c8/William_C._Wardlaw_Jr._Center_facade.jpg/1280px-William_C._Wardlaw_Jr._Center_facade.jpg`, `refs/D16_wardlaw_facade_2019.jpg`
  - Shows: 2019, Wardlaw facade detail.
  - Changed: the brick and cast-stone colours (best sunlit sample); window type; the "TECH" arrow.
- D17: `cw/thumb/a/a4/Wardlaw_Center_entrance.jpg/1280px-Wardlaw_Center_entrance.jpg`, `refs/D17_wardlaw_entrance_2019.jpg`
  - Shows: 2019, the entrance and stair.
  - Changed: about 12 steps; lamp posts; recessed entry.
- D18: `cw/thumb/9/9f/Georgia_Tech_statues.jpg/1280px-Georgia_Tech_statues.jpg`, `refs/D18_statues_west_2025.jpg`
  - Shows: 2025, the Heisman and Rice statues on a granite ashlar wall.
  - Changed: statue placement on the west side.
- D19: `cw/thumb/3/32/Bobby_Dodd_Stadium_-_panoramio.jpg/960px-Bobby_Dodd_Stadium_-_panoramio.jpg`, `refs/D19_panoramio_a.jpg`
  - Shows: about 2009, Wardlaw with the old board.
  - Changed: history only.
- D20: `cw/thumb/3/30/Bobby_Dodd_Stadium_-_panoramio_-_Idawriter.jpg/960px-Bobby_Dodd_Stadium_-_panoramio_-_Idawriter.jpg`, `refs/D20_panoramio_idaw.jpg`
  - Shows: the north-east corner with the Edge Center; north and east stands; the Midtown towers.
  - Changed: the pre-Fanning corner; the Midtown direction.
- D21: `cw/thumb/1/15/Bobby_Dodd_Stadium_-_panoramio_-_Idawriter_%281%29.jpg/960px-Bobby_Dodd_Stadium_-_panoramio_-_Idawriter_%281%29.jpg`, `refs/D21_panoramio_idaw1.jpg`
  - Shows: the east stands with Tower Square and Bank of America Plaza behind them.
  - Changed: the classic skyline view; chairback, bleacher and wall colours; east deck height.
- D22: `cw/thumb/6/67/Bobby_Dodd_Stadium%2C_west_stands.jpg/960px-Bobby_Dodd_Stadium%2C_west_stands.jpg`, `refs/D22_west_stands_ne_night_2019.jpg`
  - Shows: night, 2019, the west stands from the north-east.
  - Changed: the two glass levels with blue ribbons.

Fanning Center (copyright The S/L/A/M Collaborative; reference only):

- F01: https://slamcoll.com/wp-content/uploads/2026/05/georgia-tech-student-performance-hero.jpg, `refs/F01_slam_hero.jpg`
  - Shows: dusk, from the north-east of the Techwood / Bobby Dodd Way corner looking south-south-west. The
    lantern, the overhang, the brick bays along Techwood, the gold letter sculpture, the north upper deck
    behind.
  - Changed: the whole Fanning section.
- F02 (rendering, not a photo): https://slamcoll.com/wp-content/uploads/2026/05/georgia-tech-student-performance-section2.jpg, `refs/F02_slam_section2.jpg`
  - Shows: a cut-away section. Four levels above Callaway Plaza, the Athletes Patio, the dining overlook, the
    field access tunnel, football rooms at field level.
  - Changed: the level stack.
- F03: https://slamcoll.com/wp-content/uploads/2026/05/georgia-tech-student-performance-dining-624x356.jpg,
  `refs/F03_slam_dining.jpg`. Downloaded, never opened, not used.

CRC (Commons unless noted):

- C01: `cw/c/cb/Georgia_Tech_Campus_Recreation_Center.JPG`, `refs/C01_crc_2010.jpg`
  - Shows: 2010, snow, from the field looking south. The deck, the brick block with canopies, the metal hall
    with its curved east eave, solar panels on top, the lattice mast at the east end, light poles.
  - Changed: the north elevation stack; the mast position.
- C02: `cw/thumb/3/3c/Georgia_Tech_CRC_Front.jpg/1280px-Georgia_Tech_CRC_Front.jpg`, `refs/C02_crc_front_2007.jpg`
  - Shows: 2007. The curved wing roofs with clerestories, the tall silver box, the mast, the red brick base,
    the lawn with a worn path.
  - Changed: east-front massing; the metal and glass colours.
- C03: https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/GT_Campus_Rec_Center.jpg/1280px-GT_Campus_Rec_Center.jpg, `refs/C03_crc_2013.jpg`
  - Shows: 2013. The entrance canopy with masts and tie rods, the "CAMPUS RECREATION CENTER" band, glass doors,
    the red glass sculpture.
  - Changed: the entrance design.
- C04: `cw/thumb/8/84/Georgia_Tech_Aquatic_Center_Solar_Panels.jpg/1280px-Georgia_Tech_Aquatic_Center_Solar_Panels.jpg`, `refs/C04_solar_roof.jpg`
  - Shows: fisheye view on the roof. Solar arrays either side of a central walkway; Downtown beyond.
  - Changed: the roof history.
- C05: `cw/thumb/d/da/Georgia_Tech_Aquatic_Center_%281996%29.JPEG/1280px-Georgia_Tech_Aquatic_Center_%281996%29.JPEG`, `refs/C05_aerial_1996.jpg`
  - Shows: 1996 aerial. The open-sided venue under the big roof, temporary graphics, crowds.
  - Changed: confirmed the big hall roof is the 1996 roof.
- C06: `cw/d/d0/JO_Atlanta_1996_-_Piscine.jpg`, `refs/C06_pool_1996.jpg`
  - Shows: the 1996 pool interior.
  - Changed: nothing for the exterior.
- S01: https://crc.gatech.edu/files/2024/07/Frame-301957-2.png, `refs/S01_crc_outdoor_frame.png`
  - Shows: the field, the deck, the CRC, light poles, dorms; "OUTDOOR SPACES" overlay.
  - Changed: CRC height 26-30 m above the field; light poles on the south side.
- S02: https://crc.gatech.edu/files/2023/11/Alumni-Park-CRC.jpg, `refs/S02_alumni_park.jpg`
  - Shows: dusk. Sand courts, the field, the lit deck, the CRC, Bank of America Plaza.
  - Changed: the Alumni Park viewpoint; the fence.
- S03: https://crc.gatech.edu/files/2024/07/WildernessOutbanner.jpg, `refs/S03_wilderness_banner.jpg`
  - Shows: the gear room interior.
  - Changed: nothing.

Aerial imagery (Esri World Imagery, zoom 18, ~0.5 m/px; plan only). Tiles come from
https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/{y}/{x}; the raw tiles are
in `refs/tiles/`.

- A01: tiles x 69609-69613, y 104913-104915; `refs/A01_esri_crc_stamps_z18.jpg`
  - Changed: the field markings, the perimeter band, no solar on the roof, the projection on the east side, the
    hall's shadow on the deck, the mast.
- A02: tiles x 69617-69620, y 104916-104919; `refs/A02_esri_stadium_z18.jpg`
  - Changed: the Fanning footprint; navy end zones.

Count of distinct reference images opened: 35. That is 34 photographs (including the 2 Esri mosaics and the 2
aerial photos C05 and D15) and 1 rendering (F02). Derived crops, plans and colour sheets in the scratchpad are
not counted. Downloads total about 10 MB.

## Corrections from the builders (photo-checked)
- Bobby Dodd: the Wardlaw brick block is at the west end (x 371-388), not the east end (D06, D07).
- Bobby Dodd: the light poles stand NW, SW and SE (D02, D06, D07, D21). There is no NE pole.
- Bobby Dodd: the board wing bands are light grey with dark lettering (D02, D06, D07), not near black with white lettering.
