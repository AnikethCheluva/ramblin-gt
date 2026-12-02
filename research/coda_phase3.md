# CODA and "the new george and scheller tower" (Tech Square Phase III)

Research for RAMBLIN' landmarks 3 and 4. Researched 2 Dec 2026.
Local metres: x = (lon + 84.39733) * 92530.6, z = -(lat - 33.77466) * 110574 (+x east, +z south).
OSM facts come from `data/raw/osm_core.json` (cached Overpass) and Nominatim (7 requests).
"Seen" means I opened the photo with Read. "Inferred" means no photo or text source backs it.

## Quick answers

- **"coda building in midtown"** is **CODA** (also called Coda Tech Square or Coda at Tech Square), 756 West Peachtree St NW, opened 2019. Its OSM building is `way/714119667`, with 21 levels and height 118.9 m.
- **"the new george and scheller tower"** is **George Tower | Scheller Tower**. That is the official name of Tech Square Phase 3. It is two linked towers: George Tower (18 floors) and Scheller Tower (14 floors). Opening history: the first three floors opened on 12 Jan 2026, and the building was formally dedicated on 18 Sep 2026. "George" is **Bill (William) and Penny George**. Bill George studied industrial engineering at Georgia Tech (IE 1964) and later was chair and CEO of Medtronic. The OSM building is `way/1355836113`, mapped only as a 113 x 70 m site rectangle with an outdated `building:levels=3`.
- Both are one block apart on the same strip between Spring St (west) and West Peachtree St (east). CODA sits between 4th St and Armstead Pl. Phase III sits between 5th St and Biltmore Pl. The Scheller College of Business building (1 block) separates them.

## Signs and logos vs. the DESIGN.md rule

DESIGN.md says "No official seals or logos." Several signs on these buildings fall under that rule or are third-party trademarks. Suggested handling (the user decides; see open questions):
- **George Tower, GT logo** near the top of the south face: an official Georgia Tech logo. Do not copy it. Put a plain white panel with a thin Tech Gold (`#B3A369`) edge at the same place and size, or leave the glass plain.
- **CODA drum top, white "Georgia Tech" letters:** the school's name, not a seal, but set like the official wordmark. Safer: plain white sans-serif letters reading "TECH SQUARE", or leave it blank.
- **Tenant trademarks:** "cisco" (east wing roof), the DataBank mark, "wework", SunTrust. Replace each with a blank sign box of the same size, or leave it out.
- **Plain building names are fine:** "GEORGE" and "SCHELLER" on the soffits, and the orange lowercase "coda" plaza letters. Use a generic rounded sans-serif for "coda", not a copy of the brand typeface.

## Street frame (from OSM, for placing everything)

| Street | OSM | Local position |
|---|---|---|
| Spring St NW (one-way, 4 lanes) | way/234013259, way/1103152009 | centreline x ~ 787-790 |
| West Peachtree St NW (one-way, 4 lanes) | way/311764308, way/234013261 | centreline x ~ 923-929 |
| 4th St NW | way/9257613 | z ~ -48..-50 |
| Armstead Pl NW | way/9257938 | z ~ -135.5 |
| 5th St NW | way/9269465 | z ~ -238..-241 |
| Biltmore Pl NW (becomes 6th St NE east of W Peachtree) | way/9253622 | z ~ -320..-324 |

Neighbours, from OSM: Scheller College of Business `way/42706834` (4 levels, 18.66 m), between Armstead and 5th. The Biltmore `way/886034013` (1924, 14 levels; OSM parts 56 m and 65 m), across W Peachtree from Phase III. Elevance Health Technology Center `way/996610148`, south of 4th St. Midcity Lofts `way/26795287`, north of Biltmore Pl.

---

## CODA (tower, plaza and lower block)

### Identity
- **Name and nicknames:** official name "Coda at Tech Square" (CTBUH). Also called "Coda Tech Square", "Coda", and "756 West Peachtree". Before opening, the project was called the "High Performance Computing Center"; that is still the OSM name of its data-centre block.
- **Dates:** officially opened 23 May 2019 (Wikipedia, citing GT News). Tenants moved in from March 2019 (Portman Architects press release).
- **Team:** Portman Architects (formerly John Portman & Associates), design director Pierluca (Luca) Maffey. Developer Portman Holdings with Georgia Tech. Main contractor DPR Construction. Landscape SWA/Balsley. Interiors Ai3. Cost about $375M.
- **Programme:** 770,000 sq ft in total. That includes about 645,000-650,000 sq ft of offices, an 80,000 sq ft DataBank data centre (9.6 MW), about 25-40k sq ft of retail including The Collective Food Hall, and a 20,000 sq ft plaza. Georgia Tech leases about half the office space. Cisco has had offices there since April 2023, including the 20th floor (AJC/Bisnow search-result summaries; the "cisco" roof sign is visible in photo c13).
- **OSM:** tower `way/714119667` (building=university, building:levels=21, height=118.9). Plaza `way/1283686802` "Coda Linear Plaza". Data centre `way/791413998`. Food hall node `node/13317513787`.
- **Position:** Nominatim centroid 33.775497, -84.387677, which is **x 893.2, z -92.5**. Wikipedia gives 33.775278, -84.387639 (x 896.7, z -68.3).

### Size
- **Tower:** 21 floors. **118.9 m / 390 ft** to the architectural top and to the tip (CTBUH building page; the same value is in OSM). Note that 21 floors at 118.9 m is about 5.7 m per floor. Treat 118.9 m as the top of the glass, and use taller lower floors to make up the difference. CTBUH's Tech Square complex page calls 390 ft an estimate based on 20 floors.
- **Footprint:** an L shape (OSM vertices, local metres):
  `(802.5,-83.0) (802.6,-61.9) (867.8,-60.7) (910.6,-59.9) (910.5,-126.4) (889.1,-126.7) (889.0,-102.6) (888.7,-96.0) (881.0,-95.6) (877.1,-94.7) (874.7,-90.4) (874.8,-82.9)`
  - South wing: along 4th St, x 802.5-910.6 by z -60..-83, which is **108 x 22.5 m**.
  - East wing: along W Peachtree, x 889-910.6 by z -60..-126.5, which is **21.5 x 66.5 m**.
  - The rounded inner corner around (875-889, -83..-96) is where the glass drum stands.
- **Plaza (`way/1283686802`):** x 800-913 by z -83..-102, so about **112 x 19 m**. It runs straight through the block from Spring St to W Peachtree. It passes under the east wing, whose soffit is "four to six stories" up (Jack Portman, quoted by Portman Architects). That puts the soffit at about 20-26 m (estimate).
- **Lower block, the DataBank data centre ("High Performance Computing Center", `way/791413998`):** x 828-889 by z -102.6..-126.8, so **61 x 24 m**. OSM gives building:levels=5 and **height 23.33 m**. Rooftop plant sits behind a ribbed metal screen; the top of the screen is at about 27-28 m (inferred from c13).
- **Underground:** 5-level, 615-space parking deck (Portman Architects).
- **Drum ("Collaboration Core"):** a rounded glass volume about 13-15 m across. It covers 16-17 floors, from about level 5 to the roof, and holds six 3-storey atria plus the 17-storey white helical stair (photos c09, c16; Portman Holdings). Its top is a little below the wing roofs (c04, c06).

### Massing and roof
- Two 21-floor glass wings meet in an L. They have flat roofs with no crown, and a short parapet line with small roof davits (c04).
- The rounded glass drum fills the inner corner of the L. It is lifted over the plaza at about level 5 on a single **white "martini glass" column**: a round shaft that flares into a wide dish carrying the drum's curved base (c05, c06, c10). Architect's Newspaper also uses the term "martini glass".
- At the west (Spring St) end, the south wing is not one plain slab. It is built from **offset stacked glass boxes**:
  - L1-L4 form a white-framed base.
  - A middle box projects slightly.
  - A recessed, clearer 3-storey band sits near the top.
  - The top box (about the last 3-4 floors) cantilevers past the face below. This is the "box" at the top right corner in photos c02 and c03.
  - Overhangs are about 2-4 m (inferred from c02, c03, c13).
- **Clearer glass bands about 3 floors tall** cross the wings at mid and upper height (c01, c04, c13). These are the 3-storey atria/lounges. On a model they read as lighter aqua stripes.
- The east wing bridges the plaza. From the plaza you see a tall white soffit and portal at its underside (c05, c08).
- **Data centre:** a plain box set behind the Crum & Forster building. It has a smooth white lower wall, a horizontal ribbed metal band about 5-6 m tall on top (screening equipment), and a roof crowded with cooling units (c13). On the plaza side, the lower wall is dark charcoal ribbed metal with a large LED video screen (c05, c08).
- **Terraces:** I found no big landscaped roof terraces in any photo. What reads as terraces:
  - a glass-railed balcony/walkway at L2-L3 along the plaza face of the south wing (c05, c08, c11);
  - setback ledges where the stacked boxes overhang (c13).
  - Roof terraces are not confirmed.

### Materials and colours
| Material | Base (shade) | Main | Top (lit or reflection) | Seen in |
|---|---|---|---|---|
| Curtain-wall glass, sunny day | `#22344A` | `#2F5A80` | `#6F97BC` | c03, c07, c13 |
| Curtain-wall glass, overcast | `#1E2632` | `#26303E` | `#53606E` | c04 |
| Clear atrium bands | `#6E8795` | `#93AEBC` | `#B9CDD6` | c01, c04 |
| Vertical mullion "pinstripes" (silver) | `#9DA4AA` | `#C3C9CE` | `#E2E6E9` | c01, c02 |
| White metal base frame, soffits, martini column | `#C7CCD0` | `#EEF0F1` | `#FAFBFB` | c05, c06, c10 |
| Drum glass (bluer and clearer, white fin strip) | `#3E4C57` | `#5D7486` | `#9DB6C8` | c04, c06 |
| DataBank smooth white wall | `#CDD3DA` | `#ECEFF3` | `#FAFBFD` | c07, c13 |
| DataBank ribbed crown band (silver) | `#7D828C` | `#A9ADB5` | `#C9CCD2` | c13 |
| DataBank ribbed wall on the plaza side | `#2E2D32` | `#3E3D42` | `#5A585E` | c05 |
| Plaza pavers, light / mid / dark bands | `#A39C96` | `#C9C1B8` | `#DCD5CC` (dark band `#6A6D6E`) | c05 |
| Composite decking | `#3C3C40` | `#4E4E52` | `#6A6A6E` | c05 |
| Long timber bench | `#6B4630` | `#8C5E40` | `#A87650` | c05 |
| Orange "coda" letters | `#C96F1F` | `#EE8A2C` | `#F6A647` | c05 |
| Plaza chairs (yellow) | `#D9AE1E` | `#F4CD2E` | `#F8DE6A` | c05 |
| DataBank logo mark (orange) | | `#E8622A` | | c04, c13 |

### Openings
- The facade is full-height glass curtain wall. It has a strong vertical **pinstripe**: thin silver mullions at about a 1.5-1.7 m module (about 13 bays on the 21.5 m end face in c01). Floor lines are faint. Architect's Newspaper calls the design "pinstriped, calm, and elegant".
- On the lower half, Maffey describes the cladding as having "small folds of silver metal" that play with the light. In photos this reads as slightly faceted vertical fins (c06, c10). The effect is subtle.
- **Ground floor (L1-L4):** white metal-panel frame with storefront glazing.
  - The plaza front has full-height folding glass doors and a black lowercase "coda" logo on a white panel (c05, c08).
  - The Spring St corner of the south wing holds The Collective Food Hall (OSM node at x 817, z -73) and a vertical "wework" / "Georgia Tech" blade sign (2019, c07). That sign may have changed since (inferred).
  - The NE corner on W Peachtree had a SunTrust bank sign in 2019 (c01). It is probably Truist now (inferred).
- **Entrances:**
  - plaza mouths at Spring St (wide steps going up from the sidewalk, with LED strips under the step nosings, c11) and at W Peachtree (under the east-wing portal);
  - lobby doors off the plaza;
  - parking entrance off 4th St (OSM `node/9805627563` at x 868, z -61).

### Signature features, ranked by what reads from 20-60 m away
1. **Dark blue glass L-tower with silver vertical pinstripes**, flat-topped, 21 floors. It is the biggest glass mass in Tech Square.
2. **Rounded glass drum perched on the white "martini glass" column** at the inner corner, with **"Georgia Tech"** in white letters at its top facing west (c03, c04, c11).
3. **Linear plaza tunnel** cut through the block, with a 4-6 storey white portal under the east wing. Inside: hanging clear glass globe lights, yellow chairs, a timber bench, and a giant LED screen on the data-centre wall.
4. **Big orange lowercase "coda" letters**, about 1.5-2 m tall, standing at the W Peachtree mouth of the plaza and reading toward W Peachtree (c05). These are "the CODA sign".
5. **Lighter 3-storey atrium bands** and the **offset stacked boxes / top cantilever** at the Spring St end of the south wing.
6. **White and silver DataBank block** with a ribbed crown band and the orange DataBank mark, set behind the brick Crum & Forster.
7. **Crum & Forster Building** at Spring & Armstead (see next section).
8. Rooftop tenant sign: white **"cisco"** logo at the top of the east wing's west face (c13, 2025).

### Viewpoints (eye height 1.7 m)
- **VP1, Spring St west sidewalk at Armstead Pl:** 33.775935, -84.388868; x 783, z -141; heading about 125 deg (SE). Shows the C&F west front with its arched loggia, DataBank behind, and the drum and wings above. Matches c07 (taken "from the intersection of Spring Street and Armstead"), c02 and c04 (from the Spring St sidewalk closer to C&F).
- **VP2, plaza mouth at Spring St, top of the steps:** 33.775492, -84.388717; x 797, z -92; heading 90 deg (E). Looks down the plaza to the martini column, drum and Georgia Tech sign, with DataBank on the left and the south wing on the right. Matches c11 (night). c05 and c08 were taken from about 30-50 m further east, inside the plaza.
- **VP3, W Peachtree at Armstead Pl, west sidewalk (approximate):** 33.775944, -84.387420; x 917, z -142; heading about 195 deg (SSW). Shows the NE corner of the east wing, with the Scheller College brick-and-sunshade building in the right foreground. Matches c01 ("northeast edge of the Coda Building").

### Night
- **Seen (c11, 2019 Portman night photo):**
  - The drum glows warm white from inside, with the dark floor bands of its 3-storey atria showing.
  - The "Georgia Tech" letters on top are lit white.
  - Wings: dark blue glass with scattered lit floors.
  - Plaza: LED strip lights under every step nosing; hanging globes; trees lit from below.
- **Seen (c10):** a ring of black spotlights on the rim at the drum's base, aimed up the drum.
- **Seen (c05, c08):** the LED video screen on the DataBank plaza wall (daytime photos, screen on).
- **Inferred:** "cisco" and DataBank signs lit at night; warm glow of the food hall storefronts.

---

## Crum & Forster Building (the historic building at CODA's base)

### Identity
- 771 Spring St NW, at the SE corner of Spring and Armstead. OSM `way/42792936` (historic=yes, wikidata Q5190019).
- 33.775707, -84.388547; **x 812.7, z -115.8**.
- Designed in 1926 by Ivey & Crook. Ed Ivey and Lewis Crook were Georgia Tech graduates who helped start its architecture programme. It opened in 1927-28 as the regional office of an insurance firm.
- It was made an Atlanta landmark in 2009. In September 2013 the Georgia Tech Foundation demolished the rear two-thirds, keeping the front part (Wikipedia). The surviving block now stands between the CODA plaza and the data centre. In 2019 it held a contractor's site office (c07); its later use is a restaurant/events plan (Wikipedia, 2017 plan; current tenant unconfirmed).

### Size
- Footprint (OSM): x 804.7-820.6 by z -103.5..-127.9, so **16 m (E-W) x 24.4 m (N-S)**. The long side faces Spring St.
- 3 storeys (Wikipedia; seen in c07): a tall ground floor, a second floor, and a shorter third floor above a belt course.
- Height: about 13-14 m to the eaves and about 17 m to the hip ridge (**inferred** from storey count; no measured source).

### Massing and roof
- A simple 3-storey box with a **low hipped roof of terracotta clay tile** and deep projecting eaves over a moulded cornice (c03, c13, c14). One brick chimney on the roof (c14).
- The south-west corner (Spring St front, next to the plaza) has a **3-bay arched loggia**, two storeys tall, with columns, recessed under the main wall line. A flight of steps leads up to it (c07, c13, c14).

### Materials and colours
| Material | Base | Main | Top | Seen in |
|---|---|---|---|---|
| Red-brown brick | `#6A4235` | `#8E5846` | `#A86C58` | c07, c13 |
| Cream limestone / cast-stone trim (belt course, cornice, window surrounds, columns) | `#B4AB9C` | `#D9D0C0` | `#ECE5D8` | c07, c14 |
| Terracotta roof tile | `#6E4036` | `#9A5D4A` | `#B8735A` | c13, c14 |
| White window sash | | `#F1EFE8` | | c07 |

### Openings
- About 7 bays on the long Spring St front.
- Ground floor: tall multi-pane windows with triangular or segmental pediment hoods.
- Second floor: 6-over-6 double-hung windows.
- Third floor: smaller square windows above the stone belt course.
- The arched loggia holds the main door: a dark arched glazed door with a fanlight (c07).

### Signature features
1. Hipped terracotta roof with deep eaves.
2. Arched 3-bay loggia on columns.
3. Warm red brick with cream stone belt courses.
4. Pedimented ground-floor windows.
5. White sash windows.

### Viewpoints
- Same as CODA VP1 (c07).
- Also from the plaza steps looking north-west at the loggia (c14 view, from above).

### Night
- No night photo of it. Warm window glow and soft uplighting are **inferred**.

---

## Identification: "the new george and scheller tower"

**Answer: George Tower | Scheller Tower (Tech Square Phase 3 / Technology Square Phase III), 828 W Peachtree St NW.** High confidence.

- The official name is "George Tower | Scheller Tower" (GT Infrastructure and Sustainability news, 7 Jan 2026; Scheller College page).
- **George Tower:** 18 storeys. Home of the H. Milton Stewart School of Industrial and Systems Engineering (ISyE). Named for **Penny and William "Bill" George** (Bill George: IE 1964, Hon. PhD 2008; former Medtronic chair and CEO; Harvard Business School). The gift was announced in Feb 2020.
- **Scheller Tower:** 14 storeys. Graduate and executive programmes of the Scheller College of Business. Named for Ernest "Ernie" Scheller Jr. (IM 1952) and Roberta Scheller. The gift was announced in 2019.
- The towers are "unified by a single, efficient core" (EDR) and "connected by a shared elevator" (ISyE).
- **Timeline:**
  - The first three floors opened to campus on 12 Jan 2026.
  - Full use from fall 2026.
  - The ribbon-cutting and dedication were on Fri 18 Sep 2026 (AJC; Scheller page).
- **Other "George" candidates and why they lose:**
  - George P. Burdell is GT's fictional student. No new building or statue bears his name; he is already in the design as a hidden-signature tradition.
  - George W. Woodruff (School of Mechanical Engineering; Woodruff Residence Halls N/S, OSM `way/178717766` and `way/178717765`) names older buildings, not new ones.
  - A "George F. Baker III" Midtown mural (OSM `node/13362650116`) is unrelated.
  - No source I found uses "the George" as student slang. The pairing with "scheller tower" makes George Tower the only fit.

## George Tower | Scheller Tower (whole complex)

### Identity
- **Team:** design architect EskewDumezRipple (principal architect Jack Sawyer, a GT M.Arch 2005), with Rule Joy Trammell + Rubio (RJTR). General contractor Turner Construction. Development manager JLL. Landscape Design Workshop. Lighting Clanton & Associates. Structure Uzun + Case. Enclosure subcontractor Crown Corr.
- **Size:** 416,500 sq ft. LEED Platinum and Georgia Peach "4 Peach" ratings (Scheller page). Underground parking.
- **OSM:** `way/1355836113`, name "George Tower | Scheller Tower". It is only the **site rectangle**: x 801-914 by z -250..-321 (**113 x 70 m**). Its `building:levels=3` is outdated (check_date 2026-01-12). No building parts are mapped.
- **Position:** centroid 33.777240, -84.388061, which is **x 857.7, z -285.2**.
- **Block:** bounded by 5th St (S), Spring St (W), W Peachtree (E), Biltmore Pl (N). It replaced a surface lot and a 1960 3-storey office at 828 W Peachtree.

### Plan layout (photo-derived; check against a current aerial before building)
- **Inferred**, from photos a01-a05, p01-p03 and the architect's plan diagram e03:
  - **Scheller Tower** sits on the **south** side, over 5th St, and is shifted **east**.
  - **George Tower** sits **north** of it and is shifted about 20 m **west**, toward Spring St.
  - A narrow **shared core** links the two between them.
  - The diagram's plan inset shows two similar long rectangles (about 2.9:1), offset like stair steps.
- **Estimates (inferred, about +-5 m):**
  - Scheller about x 820-877 by z -250..-270 (about 57 x 20 m).
  - Shared core about x 835-866 by z -270..-276.
  - George about x 801-859 by z -276..-296 (about 58 x 20 m).
- **Podium (L1-L3)** fills the site except a **courtyard in the SE corner** on W Peachtree and 5th, estimated at x 876-914 by z -250..-285 (inferred from a03 and p02). The courtyard has gravel, bistro seating, shade trees and a "bosque", and is described as an "urban oasis".
- **"The Porch":** the ground-floor gathering hall along 5th St, with large kinetic doors that open completely.
- **Level 4** is recessed. It holds a green-roof terrace / "rooftop courtyard" on top of the podium (GT news; EDR; CoE magazine).

### Heights (no published height in metres or feet; all estimates are inferred)
- Floor counts are sourced: 18 and 14.
- The podium is about 17-18 m (L1-L3) and the recessed L4 band reaches about 22 m. This comes from proportions in the EDR street elevation (e04), which is a rendering.
- Tower floors measure about 4.2 m. Check: in the near-level aerial a05, Scheller's south face above the podium has a width-to-height ratio of about 1.35, which gives about 42 m for 10 floors on a 57 m face.
- **Scheller Tower roof: about 65 m. George Tower roof: about 82 m** (each including about 1.5 m of parapet).

### Night (whole complex, seen in e02, a dusk photo by the architect)
- A continuous cool-white LED line runs along the edge of the inverted-V corner canopy.
- The glazed Commons corner glows warm, with pendant lights.
- The podium's vertical glass slots glow warm.
- The "GEORGE" letters are lit white.
- George's facade shows a staggered pattern of lit windows.
- A linear LED strip runs along the "SCHELLER" soffit (seen in day photo p04).
- **Inferred:** the GT logo is lit at night.

### Viewpoints (eye height 1.7 m)
- **VP1, SW corner of 5th & Spring:** 33.776767, -84.388868; x 783, z -233; heading about 55 deg (NE). Shows the glazed corner Commons under the inverted-V canopy and the white-fin podium, with Scheller's stacked white boxes at right and George's glass prism with the GT logo at left. Matches e01 and p01, and e02 (dusk; heading about 80 deg, looking east along 5th). a04 was taken from the SE corner, by Barnes & Noble (about x 797, z -233).
- **VP2, SE corner of 5th & W Peachtree:** 33.776767, -84.387268; x 931, z -233; heading about 285 deg (WNW, along 5th St). Shows Scheller's south face with the "SCHELLER" soffit sign, and courtyard chairs and trees on the right. Matches p02.
- **VP3, W Peachtree at Biltmore Pl / 6th St:** 33.777617, -84.387236; x 934, z -327; heading about 225 deg (SW). Shows the podium's north-east side (charcoal brick plinth, white panels), George's glass prism behind, Scheller at left, and CODA's drum far off. Matches p03.

### George Tower
- **Size:** 18 floors; roof about 82 m (**estimate**); plate about 58 x 20 m (**estimate**). It is the taller tower, in the NW of the site.
- **Massing:**
  - A crisp, flat-topped **glass prism** with no fins. It rises from a soffit band at about L5, where it cantilevers slightly over the recessed L4.
  - The south face has a **narrow full-height dark slot/reveal** near one edge (p03).
  - Its west part sticks out past Scheller, so part of George's south face is visible from 5th & Spring (e01, e02).
- **Materials:** a reflective glass curtain wall on an approximately square **1.5 m-ish panel grid**. Vision and spandrel panels are mixed in a staggered "pixel" pattern, which shows clearly when the windows are lit at dusk (e02, e01).
  - The glass reads silvery blue-grey in sun.
  - It reads near-black teal on overcast days (a01, a02).

  | Material | Base | Main | Top |
  |---|---|---|---|
  | George glass | `#1F2E36` | `#5A7389` | `#A6BED4` |
  | Spandrel panels (slightly darker) | | `#3B4A57` | |
- **Signs:**
  - The **interlocking "GT" logo** near the top of the south face, at its west corner. White faces with gold returns (e01 crop; also p01, a05), about 6-8 m tall (**estimate**).
  - **"GEORGE"** in white capitals on the soffit band above the podium, at the west end of the exposed south face (e01, e02).
- **Ranked features:**
  1. Tallest dark glass prism in the group.
  2. GT logo at the top.
  3. Pixel-pattern grid.
  4. GEORGE soffit sign.
  5. Full-height dark slot.

### Scheller Tower
- **Size:** 14 floors; roof about 65 m (**estimate**); south face about 57 m wide, about 20 m deep (**estimate**). It is on the 5th St side.
- **Massing:**
  - A box made of **stacked bands about 3 floors tall**, each slightly offset, with horizontal reveal lines between them (p01, p02, e01, a03).
  - The whole tower **cantilevers several metres** over the recessed, dark-glazed L4. A deep soffit sits under its first band.
- **Materials:**
  - Dense **white vertical metal fins and panels** of mixed widths, with narrow vertical vision glass between them.
  - **Champagne/bronze metal soffits**: tan in sun (p05), grey in shade (p04).
  - **Bird-safe fine-line striped glass** on floors 1-4 (seen in p04 and p05; also stated in GT news).

  | Material | Base | Main | Top |
  |---|---|---|---|
  | White fins | `#C2C9D1` | `#E2E6EA` | `#F3F5F7` |
  | Vision glass | `#2B3E4D` | `#4E7088` | `#86AECB` |
  | Soffit metal | `#6E5A4B` | `#9C8370` | `#B9A28E` |
- **Signs:** **"SCHELLER"** in big white 3D capitals on the soffit fascia facing 5th St, with a linear LED strip above (p02, p04).
- **Ranked features:**
  1. Bright white finned stack.
  2. Big cantilever over a dark recessed band.
  3. SCHELLER sign.
  4. Offset 3-floor bands.
  5. Bronze soffits.

### Podium and shared core (both towers)
- **Podium L1-L3:**
  - White vertical fins of varying width over glass (same white as Scheller), with narrow vertical glass slots.
  - On the north and east sides, the base is a **charcoal brick plinth**: `#33373F` / `#3E434D` / `#545A64` (p03, e01).
  - At **5th & Spring** the corner is fully glazed under a huge **inverted-V (pinched) canopy**. Its soffit slopes up from the corner and follows the monumental cantilevered stair inside (p01, e01, e02, a04, e04).
  - The 5th St ground floor is a tall glass wall: The Porch, with kinetic doors and Kaldi's Coffee.
- **Shared core:** a recessed slot of **green-tinted reflective glass** between the towers (`#4F5E58` / `#6B7A73` / `#9AA7A0`, e01). It holds the multi-storey lobby and stacked terraces.
- **Night:** see the complex section.

### Inferred (Phase III)
- Tower footprints and positions, courtyard extent, all heights in metres, GT-logo size, and night lighting of the GT logo.
- Courtyard gravel colour `#C8B89A` and the green bistro chairs (chairs seen small in p02; gravel not seen up close).

### Open questions (Phase III)
- Exact tower plates. Could be measured from a 2026 aerial or satellite image.
- Whether the visitor parking (31 spaces) is underground or a small surface lot at the NE corner. p03 shows a surface lot in the foreground, but I could not tell whether it is on the site.

---

## Inferred (CODA, overall)
- Height split between floors; drum diameter and top height.
- How far the stacked boxes at the west end overhang; screen height on the DataBank roof.
- Current storefront tenants and signs (SunTrust/Truist, wework), and night lighting of the cisco/DataBank signs.
- The large mural planned in 2019 for the data centre's north face (Maffey). It does not appear in any photo I saw; status unknown.

## Open questions (CODA)
- Whether the data-centre north face (on Armstead Pl) has the planned mural. No photo of that face.

---

## Photos viewed (all opened with Read; stored outside the project)
Folder: `/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/coda_phase3/`.
Commons thumbnails were fetched via `Special:FilePath/<file>?width=1280`.

**CODA and Crum & Forster**
- **c01** `c01_coda_building.jpg`. Source: https://commons.wikimedia.org/wiki/File:Coda_Building,_Atlanta.jpg (JJonahJackalope, CC BY-SA 4.0, Oct 2019).
  - Showed: the NE edge of CODA from W Peachtree near Armstead. Glass slab with silver pinstripe mullions; a clear 3-floor atrium band; a white-framed base portal; a SunTrust sign; the Scheller College building at right.
  - Changed: mullion module, the atrium band, the base frame colour, and VP3.
- **c02** `c02_coda_and_cf.jpg`. Source: https://commons.wikimedia.org/wiki/File:Coda_Building_and_Crum_%26_Forster.jpg (Feb 2019).
  - Showed: from Spring St, C&F (with Portman/DPR signs) in front of the white/ribbed DataBank, the drum, both wings, and the top cantilevered box.
  - Changed: the stacked-box massing and the data-centre cladding.
- **c03** `c03_cf_and_coda.jpg`. Source: https://commons.wikimedia.org/wiki/File:Crum_%26_Forster_and_Coda_Building.jpg (Sep 2019, clear evening).
  - Showed: the C&F hipped tile roof and loggia; the blue glass tower with its top cantilever; the "Georgia Tech" letters on the drum top (confirmed with a zoomed crop).
  - Changed: sunny glass colours and the drum sign.
- **c04** `c04_756wp_2021.jpg`. Source: https://commons.wikimedia.org/wiki/File:756_W_Peachtree_St_NW,_Atlanta,_GA_May_2021.jpg (Thomson200, CC0).
  - Showed: an overcast view up from Spring St. C&F cornice and sash windows; DataBank white wall with a ribbed band and the orange "DB DATABANK" mark; drum with the Georgia Tech sign; the atrium band.
  - Changed: overcast glass colours and the DataBank sign.
- **c05** `c05_756wp_2021_2.jpg`. Same author, May 2021.
  - Showed: the plaza looking east. Martini column; LED screen on the dark ribbed DataBank wall; yellow chairs; white tables; pavers and decking; the black "coda" logo; **orange "coda" letters at the W Peachtree end** (zoomed crop).
  - Changed: the plaza materials and identified "the CODA sign".
- **c06** `c06_756wp_2021_3.jpg`. Same author, May 2021.
  - Showed: looking up from the plaza at the martini column, drum and wings; hanging glass globes.
  - Changed: drum and column form.
- **c07** `c07_cf_building.jpg`. Source: https://commons.wikimedia.org/wiki/File:Crum_%26_Forster_Building.jpg (Sep 2019, from Spring & Armstead).
  - Showed: the full C&F west front: 3 storeys, pedimented windows, the loggia, a JE Dunn site-office sign; the "wework / Georgia Tech" blade sign on CODA.
  - Changed: C&F details, brick and trim colours, and VP1.
- **c08** `c08_commons_coc2025.jpg`. Source: https://commons.wikimedia.org/wiki/File:Georgia_Tech_College_of_Computing_2025.jpg (Jack145945, CC0, Apr 2025).
  - Showed: the CODA plaza (despite its file name) with the LED screen, drum, martini column, south-wing storefronts and balconies.
  - Changed: confirmed the 2025 state of the plaza and the L2 balcony.
- **c09** `c09_ph_01.jpg`. Source: https://www.portmanholdings.com/app/uploads/2023/07/01_coda-768x1017.jpg.
  - Showed: interior. White helical stair in a 3-storey atrium, exposed concrete column.
  - Changed: the night-glow description only.
- **c10** `c10_ph_03.jpg`. Source: Portman Holdings 03_coda.
  - Showed: looking up at the martini dish, with a ring of spotlights on the drum rim and the ribbed DataBank wall.
  - Changed: night lighting (uplights).
- **c11** `c11_ph_04.jpg`. Source: Portman Holdings 04_coda (2019 night photo, Portman Archives).
  - Showed: the plaza at night. Lit drum; lit Georgia Tech letters; LED step lights; globes; the C&F eave at left.
  - Changed: the Night section and VP2.
- **c12** `c12_ph_05.jpg`. Source: Portman Holdings 05_coda.
  - Showed: an interior atrium lounge.
  - Changed: nothing for the exterior.
- **c13** `c13_ph_2025_1280.jpg`. Source: https://www.portmanholdings.com/app/uploads/2023/07/20250606160251_0003-1920x1080.jpg (drone, about Jun 2025; downscaled locally to 1280).
  - Showed: the west elevation of the whole block from above Spring St. C&F roof; DataBank roof plant and crown band; the plaza; the drum; the stacked boxes; the **"cisco" roof sign**.
  - Changed: lower-block massing, the stacked boxes, and the Cisco sign.
- **c14** `c14_pa_1.jpg`. Source: https://portmanarchitects.com/wp-content/uploads/2019/03/190311_Coda-Opens-Flaunting-new-plaza-and-worlds-tallest-spiral-staircase_In_Post_702x526_1.jpg (David Naughton, 2019).
  - Showed: the plaza under construction, the C&F loggia, chimney and tile roof in sun, the drum, the white soffit.
  - Changed: roof tile colour and the chimney.
- **c15** `c15_pa_3.jpg`. Source: same series, _3.
  - Showed: an elevated view south over Tech Square. The CODA L and drum against the downtown skyline.
  - Changed: confirmed both wings are about equal height with flat tops.
- **c16** `c16_pa_4.jpg`. Source: same series, _4.
  - Showed: interior, the stair under construction.
  - Changed: nothing for the exterior.

**Phase III**
- **p01** `p01_5th_spring.jpg` (converted from .webp). Source: https://www.scheller.gatech.edu/_files/images/tech-square/xscheller_tower_5th_spring1.webp.pagespeed.ic.OcyHtKfu2F.webp (2026).
  - Showed: from 5th & Spring, the white-fin podium with the inverted-V corner canopy, Scheller's stacked boxes, George's glass with the GT logo, and the Biltmore behind.
  - Changed: overall massing and VP1.
- **p02** `p02_5th_peachtree.jpg`. Source: Scheller page carousel, xscheller_tower_5th_peachtree1 (2026).
  - Showed: Scheller's south face with the SCHELLER sign, the cantilever over the dark L4 band, courtyard chairs and trees, the Renaissance hotel.
  - Changed: which tower is which, where the courtyard is, and VP2.
- **p03** `p03_6th_peachtree.jpg`. Source: Scheller page carousel, xscheller_tower_6th_peachtree (2026).
  - Showed: from the NE, George's blue glass prism with its dark slot, Scheller's fins at left, the podium with a charcoal brick plinth, a parking lot, and the CODA drum far off.
  - Changed: north-side materials and VP3.
- **p04** `p04_scheller_sign.jpg`. Source: https://www.scheller.gatech.edu/_files/images/tech-square/scheller_tower_scheller_sign.webp.pagespeed.ce.QADxnqFdxV.webp.
  - Showed: a close-up of the SCHELLER letters on the soffit fascia, the LED strip, the recessed dark band, podium fins, and bird-safe striped glass.
  - Changed: sign and fin details.
- **p05** `p05_scheller_sky.jpg`. Source: https://www.scheller.gatech.edu/_files/images/tech-square/scheller_sky.webp.pagespeed.ce.WYKcWuQU56.webp.
  - Showed: looking up at a soffit corner. Bronze/champagne panels, white fins, striped glass.
  - Changed: soffit colour.
- **a01** `a01_urb_jun2025_9.jpg`. Source: https://atlanta.urbanize.city/sites/default/files/styles/2018_article_image_1140x538/public/background/2025-06/Tech%20Square%20June%202025%209.jpg?itok=GO73JYvq (drone, Jun 2025).
  - Showed: from beside the Biltmore looking west. The podium's east face, the courtyard dirt, Scheller (finned) left and George (dark glass) right.
  - Changed: north/south placement of the towers and the overcast George colour.
- **a02** `a02_urb_jun2025_8.jpg`. Source: Urbanize, Tech Square June 2025 8.jpg.
  - Showed: an aerial of the finned and glass towers, podium roof and crane.
  - Changed: podium roof and tower-relationship hints.
- **a03** `a03_urb_jun2025_6.jpg`. Source: Urbanize, Tech Square June 2025 6.jpg.
  - Showed: an aerial looking north. Scheller over the podium, the courtyard (SE), George behind, the Renaissance and NCR.
  - Changed: courtyard position and the plan layout (zoomed crop also viewed).
- **a04** `a04_urb_biltmore014.jpg`. Source: Urbanize, Biltmore Innovation Center-014.jpg (about Jun 2025, ground level at 5th & Spring).
  - Showed: George left (NW), Scheller right, the corner canopy, the Barnes & Noble storefront at right.
  - Changed: confirmed George is NW and Scheller SE.
- **a05** `a05_commons_ts3_aerial.jpg`. Source: https://commons.wikimedia.org/wiki/File:Tech_square_phase_3.jpg (Jack145945, CC BY-SA 4.0, 2025).
  - Showed: an elevated view north. Scheller's finned south face in front, George with the GT logo behind.
  - Changed: the Scheller width-to-height ratio and the location of the GT logo.
- **e01** `e01_edr_251210.jpg`. Source: https://tff-edr.imgix.net/assets/images/thumbnails/assets/uploads/462/25_12_10_01_1.jpg?w=1280&q=70&fm=jpg (EskewDumezRipple; photo, apparently Dec 2025).
  - Showed: from 5th & Spring, the full composition. GT logo (white face, gold returns, crop viewed), GEORGE soffit sign (crop viewed), the green-glass shared core, the charcoal plinth.
  - Changed: George glass colour, the signs, and the shared core.
- **e02** `e02_edr_complete_1280.jpg`. Source: https://www.eskewdumezripple.com/assets/images/thumbnails/assets/uploads/462/21067_thumb_Complete.jpg (dusk photo; the 2500 px original was downscaled to 1280 and deleted).
  - Showed: the canopy LED line, the lit Commons, the GEORGE sign, George's pixel-pattern lit windows, the Biltmore.
  - Changed: the Night section.
- **e03** `e03_edr_program_diagram.jpg`. Source: EDR TS3_ProgramDiagram_2.jpg. **Diagram, not a photo.**
  - Showed: George (back, west-offset) and Scheller (front, east-offset) linked by a shared core; L1 retail and Commons; L2-L3 learning spaces; recessed L4.
  - Changed: the plan layout.
- **e04** `e04_edr_street_s.jpg`. Source: EDR Street_S.jpg. **Rendering, not a photo.**
  - Showed: the 5th St elevation. Podium with the diagonal stair band, the recessed L4, the Scheller cantilever, George behind at left.
  - Changed: podium height estimate and Scheller width proportion. Used for proportions only, not finishes.

Count: 28 photos plus 2 non-photo images (e03, e04). I also opened 8 crops of those same images (zooms of c03, c05, c07 x2, c13, a03, e01 x2).

## Text sources
- Wikipedia, CODA: https://en.wikipedia.org/wiki/CODA_(mixed-use_development)
- Wikipedia, Crum & Forster Building: https://en.wikipedia.org/wiki/Crum_%26_Forster_Building
- Portman Architects, opening release (Mar 2019): https://portmanarchitects.com/coda-opens-flaunting-new-plaza-and-worlds-tallest-spiral-staircase/
- Portman Holdings, CODA: https://www.portmanholdings.com/portfolio/coda/
- The Architect's Newspaper (Jun 2019): https://www.archpaper.com/2019/06/portman-architects-new-era-atlanta-coda-tech-square/
- CTBUH, Coda at Tech Square: https://www.skyscrapercenter.com/building/coda-at-tech-square/28108
- EskewDumezRipple project page: https://www.eskewdumezripple.com/george-and-scheller-towers.html
- e-architect: https://www.e-architect.com/atlanta/tech-square-3-georgia-institute-of-technology-atlanta-usa
- Scheller College, Tech Square Phase 3: https://scheller.gatech.edu/about-scheller/tech-square/tech-square-phase-3.html
- GT Sustainability news, 7 Jan 2026: https://sustainability.gatech.edu/index.php/hg/news/2026/01/07/tech-square-3-reaches-major-milestone
- GT groundbreaking story: https://hg.gatech.edu/node/662403
- ISyE, "George Tower: The New Home of ISyE": https://www.isye.gatech.edu/node/13009
- CoE Helluva Engineer, Spring 2026: https://coe.gatech.edu/magazine/2026/spring/new-address-nations-top-ranked-isye-program
- Urbanize Atlanta (Jun 2025): https://atlanta.urbanize.city/post/georgia-tech-tower-photos-fit-midtown-skyline-streets
- AJC, 18 Sep 2026 ribbon-cutting: https://www.ajc.com/business/2026/09/tech-squares-third-phase-is-complete-adding-new-academic-towers-to-atlanta/ (page partly paywall-scrambled; only the unscrambled lines were used)
- Cisco at CODA (Apr 2023): AJC and Bisnow, via search-result summaries only (pages not opened)
