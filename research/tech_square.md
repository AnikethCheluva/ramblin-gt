# Tech Square and the Midtown Taco Bell

Research for landmark 15 (Tech Square, the district) and landmark 16 (the Midtown Taco Bell). This file holds facts and ground-level photo observations only. It contains no code.

## How to read this file

- **Local coordinates** follow DESIGN.md: `x = (lon + 84.39733) * 92530.6` and `z = -(lat - 33.77466) * 110574`. +x is east and +z is south, so north is negative z.
- **OSM data** comes from `data/raw/osm_core.json` (Overpass, 2026-12-02), read-only. Some OSM heights are 18.66, 23.33 or 65.33 m. Those values equal `levels x 4.666`, so a mapper computed them; nobody measured them. Treat them as estimates.
- **Photo IDs** (c01, s01, t_N20, m01, tb03 ...) map to a URL and a local file in the [Photo index](#photo-index) at the end. Every photo described here was opened and looked at. Aerial and satellite views were used for plan and height only.
- **Colours** are sampled from the photos with Pillow (scripts in the scratchpad), as follows:
  - Pixels are filtered by material class (brick, glass, light, and so on).
  - The filtered pixels are split into luminance thirds, and the median of each third gives **base / main / top**.
  - "Raw" is the sampled value. "Use" is the cleaned value: saturation is raised by x1.15 to x1.4, and overcast shots are also lifted about 15% in value.
  - Most source photos are 2005-2011 compact-camera shots, which read greyer than the real materials.
- **Inferred** marks anything that does not come straight from a source or a photo.
- CODA, the Crum & Forster facade and **George Tower | Scheller Tower** (Tech Square Phase III) belong to `research/coda_phase3.md`. They appear here only for placement.
- **Signs:** DESIGN.md says "No official seals or logos". Model the text of GT signs in a neutral font. Leave out the GT seal and the GT wordmark lockups on the Tech Square sign and on the wayfinding pylons. Brand logos on shops raise the same question; see the open questions.

## Quick answers

| Query | Resolved | Anchor | Local x, z | Confidence |
|---|---|---|---|---|
| "tech square" | **Technology Square (Tech Square)**: Georgia Tech's mixed-use district on 5th St NW, east of the Downtown Connector, between the 5th Street Bridge / Williams St and West Peachtree St, in Midtown Atlanta | 5th St & Spring St intersection, 33.776840, -84.388803 | 789, -241 | high |
| "the midtown taco bell" | **Taco Bell, 930 Spring St NW** (Suite 4 per Taco Bell; Suite 5 per Midtown Alliance), Atlanta GA 30309. It is on the ground floor of **University House Midtown**, a 19-storey student apartment tower on Spring St between 8th St and Peachtree Pl | OSM node/13186821357, 33.7803099, -84.3891880 | 753, -625 | high |

The Taco Bell is 385 m (0.24 mi) north of 5th & Spring along Spring St, and about 980 m from Tech Green. No other Taco Bell is within 1.5 km.

---

## District overview

### What Tech Square is

- **Origins:** Georgia Tech's eastward expansion across the Downtown Connector into Midtown. GT announced it in 2000.
  - Groundbreaking: September 2001.
  - Grand opening: October 2003 (GT Real Estate).
  - Master plan and GT buildings: tvsdesign (Thompson, Ventulett, Stainback & Associates).
  - Structural engineer: Walter P. Moore.
  - Contractor: Holder/Hardin joint venture (CRSI).
- **District figures by source.** The figures differ because each source counts a different scope.
  - GT Real Estate: 1.4 million sf on 8 blocks, $380M, structured parking for 3,000 cars.
  - tvsdesign: three blocks, 13 acres, 1.1 million sf, $122M, a 1,500-car deck, completed 2005.
  - CRSI: $140M and 617,000 sf for the GT-built part. Cast-in-place concrete frames; the parking deck is precast.
  - GT News ("Tech Square Celebrates a Decade"): a private entity spent $200M on Centergy One and TSRB north of 5th St; GT spent $150M south of 5th.
- **Bounds:** Wikipedia gives 8th St (north), 3rd St (south), West Peachtree St (east) and Williams St (west). In practice "Tech Square" means the 5th St frontage from the bridge to West Peachtree. This file details that core: three blocks south of 5th and the Centergy block north of 5th.
- **tvsdesign design notes:** "Cantilevered lanterns signal the district to passersby on the interstate and street" and "Brightly painted courtyards". Both are visible in photos: the corner lanterns (c01, c05, c04) and the yellow Scheller courtyard (c16).
- **Growth since 2003:**
  - GT bought the Crum & Forster building in 2007; its facade was kept for CODA (completed May 2019, 21 storeys).
  - GT acquired the Academy of Medicine (2008) and the Biltmore (2016).
  - Phase III (George Tower | Scheller Tower): groundbreaking 21 Oct 2022, first floors open January 2026 (see `coda_phase3.md`).
- **Original retailers (GT News):** Barnes & Noble, Starbucks, Chuck's Famous, Tin Drum, Ray's/Cedar's. Later additions: Waffle House, "the world's smallest Walmart" and GameStop. Wikipedia's shop list: Moe's, Tin Drum, Gyro Brothers, Subway, Starbucks, Ray's NY Pizza, Waffle House and T-Mobile.

### Building list

Positions are OSM vertex-mean centroids; extents are OSM footprint bounding boxes in local metres. The "OSM floors / height" column gives OSM tags; real storey counts from photos are noted in each building's section.

| # | Building | OSM | OSM floors / height | Centroid x, z | Extents x; z | Section |
|---|---|---|---|---|---|---|
| 1 | Georgia Tech Hotel and Conference Center | relation/3321072 (outer way/42706836) | 8 / 34 m | 739, -195 | 705..775; -229..-147 | [Hotel](#georgia-tech-hotel-and-conference-center) |
| 2 | Global Learning Center (OSM name "Global Learning & Conference Center") | relation/3321073 (main way/245699025) | 4 / 18.66 m | 672, -189 | 649..706; -229..-141 | [GLC](#global-learning-center-glc) |
| 3 | Barnes & Noble @ Georgia Tech | way/179047236 | 3 / 18.66 m | 826, -187 | 802..836; -225..-154 | [B&N](#barnes--noble--georgia-tech) |
| 4 | Scheller College of Business (2003 building) | way/42706834 | 4 / 18.66 m | 843, -178 | 802..912; -225..-143 | [Scheller](#scheller-college-of-business-2003-building) |
| 5 | Economic Development Building | way/42706863 | 4 / 18.66 m | 766, -96 | 753..774; -129..-61 | [EDB](#economic-development-building-edb) |
| 6 | Technology Square Parking Deck | relation/3321074 (way/245699024) | 5 / 18 m | 714, -96 | 684..755; -147..-61 | [Deck](#technology-square-parking-deck-and-hotel-motor-court) |
| 7 | Technology Square Research Building (TSRB) | way/42706824 | 5 / 23.33 m | 673, -298 | 641..698; -342..-259 | [TSRB](#technology-square-research-building-tsrb) |
| 8a | Centergy One (tower) | way/42706826 | 14 / 65.33 m | 720, -311 | 706..733; -341..-303 | [Centergy](#centergy-one-tower-glass-slab-low-wing-and-plaza) |
| 8b | Centergy glass slab (no name in OSM) | way/792229254 | 12 / 56 m | 753, -318 | 733..780; -341..-303 | same |
| 8c | Centergy low wing (no name in OSM) | way/792229255 | 10 (doubtful) / 23 m | 756, -283 | 741..779; -303..-258 | same |
| 8d | Centergy plaza (benches, for example node/536845252) | none | none | 720, -281 | 698..741; -303..-258 | same |
| 9 | Centergy Parking Deck, 815 Williams St | way/42792919 | none | 679, -386 | 636..693; -452..-359 | [Centergy deck](#centergy-parking-deck) |
| 10 | Georgia Tech 5th St. Lawn | way/1283658073 | none | 903, -198 | 882..920; -235..-173 | [Scheller](#scheller-college-of-business-2003-building) |
| 11 | George Tower \| Scheller Tower (Phase III) | way/1355836113 | 3 (outdated) | 858, -285 | 801..914; -321..-250 | `coda_phase3.md` |
| 12 | CODA | way/714119667 | 21 / 118.9 m | 872, -90 | 802..911; -127..-60 | `coda_phase3.md` |
| 13 | Crum and Forster Building, 771 Spring St | way/42792936 | none | 816, -116 | 805..821; -128..-104 | `coda_phase3.md` |
| 14 | High Performance Computing Center (CODA data block) | way/791413998 | 5 / 23.33 m | 858, -115 | 828..889; -127..-103 | `coda_phase3.md` |
| 15+ | Extended district: Biltmore, Academy of Medicine, Square on 5th, NCR HQ, Midcity Lofts, the Rive, Renaissance, Elevance, The Standard, 759 W Peachtree deck | see below | | | | [Extended district](#extended-district-placement-only) |

### Street frame

- **5th St NW:** two-way, 2 traffic lanes plus parallel parking, with a protected cycle track (delineator posts, green paint) on the north side. The c15 photo (2026) shows the green bike paint.
  - Williams to Spring: way/233974204, centreline z about -242, x 642..790.
  - Spring to W Peachtree: way/9269465, x 790..928.
  - Building face to building face is about 29-30 m between Williams and Spring (z -259 to -229) and about 25 m east of Spring (z -250 to -225).
- **Spring St NW:** one-way southbound, 4 lanes, cycle track on the west side. Centreline x is about 786-790 at 5th. Faces are about 27 m apart (hotel x 775, B&N x 802).
- **West Peachtree St NW:** one-way northbound, 4 lanes, bike lane on the east side. Centreline x is about 927. The Scheller lawn edge is x 920; the Biltmore face is x 939.
- **Williams St NW:** one-way northbound north of 5th. It runs along the east side of the Connector.
- **Intersections:**
  - 5th & Williams: x 642, z -244.
  - 5th & Spring: x 789, z -241 (33.776840, -84.388803).
  - 5th & W Peachtree: x 928, z -238.
- **Scramble crossing:** 5th & Spring allows diagonal crossing. A "DIAGONAL CROSSING OK" sign appears in t_N371.

| Corner of 5th & Spring | What stands there |
|---|---|
| NW | Centergy low wing (PNC Bank at the corner) |
| NE | George Tower \| Scheller Tower (2026). It was a surface lot in 2007 (c22, plan only) and the tan-brick "828 West Peachtree" building in 2012 (c21). |
| SW | Hotel NE corner lantern, "800 Spring Street NW" |
| SE | Barnes & Noble corner lantern (the NW corner of the Scheller block) |

---

## Shared materials (Tech Square 2003 brick family)

tvsdesign designed the hotel, GLC, B&N/Scheller and EDB as one set. They share one orange-red modular brick, thin cream cast-stone bands, a light top floor and white steel pergolas or thin cantilevered roofs. Per-building samples follow. They agree in hue (13-22 degrees); differences come mostly from camera and weather.

| Sample | Photo, light | Raw base / main / top | Use base / main / top |
|---|---|---|---|
| Hotel, Spring face | c01, sun | #805749 / #A17468 / #B1867A | #804936 / #A16251 / #B17564 |
| B&N, 5th face | c05, overcast | #643F2A / #815842 / #8F6752 | #73472E / #945F43 / #A46E52 |
| EDB, Spring face | t_N20, sun (professional photo) | #826252 / #957665 / #A48570 | #825741 / #956A52 / #A47960 |
| GLC, west face | c04, overcast, dark | #4C2C1A / #734A32 / #7E543C | main lifted to #956142 |
| **Recommended single family** | | | **#7C4A36 / #9C6148 / #B0735A** |

This brick is lighter and more orange than DESIGN.md's Hill red brick (#7E3A2A / #9A4B36 / #A85A41). Keep the two families distinct.

Shared trim:

| Element | Sampled from | Use |
|---|---|---|
| Cast-stone bands and light top-floor panels | c01: raw pergola zone #CCC6C1, precast #D2C9C9 | #C4BDB5 / #DAD4CB / #EEEBE5 |
| White steel pergolas and cantilever roof edges | c01 top third #F2F4F4; c18 roof #D9E1EA / #E0E8F1 (sky-lit) | #F0F2F1, with soffit shade #A0A2A6 |
| Aluminium storefront frames | not sampled | silver, by eye: #B9BDBF |

---

## Georgia Tech Hotel and Conference Center

### Identity
- **Official name:** Georgia Tech Hotel and Conference Center, 800 Spring St NW. The motor court and parking entry are at 770 Spring St NW. No nickname found.
- **Built:** opened with the district in 2003 (one hotel directory says 2004). tvsdesign completed a renovation in 2025.
- **Architect:** tvsdesign. Engineer Walter P. Moore; contractor Holder/Hardin JV.
- **OSM:** relation/3321072 (outer way/42706836). The tourism node is node/466951535 at 33.7764427, -84.3890072.
- **Position:** centroid 33.776420, -84.389344, local x 739, z -195.

### Size
- **Storeys:** 8 (OSM and photos c01, c02).
- **Height:** 34 m to the main roof (OSM; not a levels x 4.666 value). The highest point is the top of the NE corner lantern's raked roof, about 38-40 m (inferred: in c01 the lantern rises roughly one storey above the pergola line).
- **Program:** 252 rooms (151 single-bed rooms, 101 double-bed rooms, 4-5 suites) and 252,000 sf (tvsdesign).
- **Footprint:** U/L plan within x 705..775, z -229..-147 (about 70 x 82 m):
  - North bar along 5th: x 706..775, z -229..-208.
  - East bar along Spring: x 756..775, z -226..-175.
  - South block: x 705..755, z -185..-147.
  - Inner notch or courtyard: x 706..736, z -208..-185.

### Massing and roof
- Flat-roofed 8-storey brick bars hold the street edges of 5th and Spring.
- The top floor is a light panel band set under a **white steel pergola**: a row of cantilevered white outrigger beams that runs the full length of both street faces (c01).
- At the NE corner, a **full-height glass lantern** stands proud of the brick. It has a raked top and a light grey precast frame and base (c01, c02).
- The ground floor is tall (about 5-6 m, inferred) and fully glazed for retail.

### Materials and colours
- **Brick:** Tech Square family. Hotel sample use: #804936 / #A16251 / #B17564.
- **Thin white cast-stone bands:** #DAD4CB.
- **Pergola:** white steel, #F0F2F1.
- **Lantern glass:** white-fritted, with horizontal fins. The colour depends on the light:
  - Sun (c01): raw #3C484B / #5A6267 / #8E999F.
  - Overcast (c02): main #939EA4.
  - Use: base #4A5860, main #7E8C94, top #A9B8BF. The main value is inferred as a blend of the two lights.
- **Lantern precast frame:** raw #CAC2C0 / #D2C9C9 / #DED8DB (c01); use #D2CBC6. In c02 the frame reads #99A3AC under overcast sky.
- **Awnings:** cream in 2007 (c01); navy in 2019 (c02, raw #202B42, use #1F2B45).

### Openings
- Punched windows sit in a regular grid. The ground floor is a continuous aluminium storefront with awnings.
- Waffle House (node/780970479, 24/7, x 730) and other shops line the 5th St frontage.
- The hotel entrance is at the corner under a canopy sign reading "GEORGIA TECH Hotel and Conference Center" (white with a gold stripe). Model it as text only.
- A vertical blade sign hangs on the Spring face (c01).

### Signature features (ranked by what reads from 20-60 m)
1. NE corner glass lantern with raked top and fins, lettered "800 Spring Street NW".
2. White steel pergola of outrigger beams along the whole roof edge.
3. Orange-red brick with thin white bands and a light top floor.
4. Tall glazed ground floor with awnings (navy in 2019) and the Waffle House frontage on 5th.
5. Corner entrance canopy sign, plus the vertical blade sign on Spring.
6. Motor court on Spring with a large white curved steel-truss canopy (see the parking deck section).
7. Gold wayfinding pylon and black shepherd's-crook lamp at the 5th & Spring corner (t_N371).

### Viewpoints (eye height 1.7 m)
| View | x, z | lat, lon | Heading | Photo |
|---|---|---|---|---|
| V1: NE corner of 5th & Spring | 800, -252 | 33.776939, -84.388684 | 225 (SW) | c01, c02, t_N371 |
| V2: east side of Spring, facing the motor court | 800, -160 | 33.776107, -84.388684 | 270 (W) | c14, t_N36 |
| V3: north sidewalk of 5th, facing the Waffle House frontage | 720, -250 | 33.776921, -84.389549 | 180 (S) | none |

### Night
- The lantern glows white from inside (c11 night 2005; t_N371 dusk).
- Storefronts are warm, and the Waffle House sign is lit all night.
- Lantern glow: about #F4E9CF (inferred).

### Photos viewed
- c01: hotel from 5th & Spring in sun (2007). It showed the long Spring facade, the white bands, the full pergola, the lantern lettering and the vertical blade sign. It set the massing and the brick sample.
- c02: lantern corner in overcast light (2019). It showed navy awnings and a white top-floor panel, which changed the awning colour from cream to navy.
- c11: lanterns lit at night (2005). It set the night look.
- t_N6: frit-glass detail with the hotel pergola. It confirmed the dot-frit and fins.
- t_N371: corner at dusk, with the wayfinding pylon and the "DIAGONAL CROSSING OK" sign. It confirmed the scramble crossing.
- c14 and t_N36: the motor-court canopy (see the parking deck section).

### Inferred
Lantern top height, ground-floor height, lantern glow colour, and the main lantern glass value.

### Open questions
Did the 2025 renovation change the awning colour, the lantern lettering or the canopy sign?

---

## Global Learning Center (GLC)

### Identity
- **Official name:** Global Learning Center (OSM: "Global Learning & Conference Center"). No nickname found other than "GLC".
- **Built:** opened with the district in 2003. Architect tvsdesign, 113,000 sf.
- **OSM:** relation/3321073 (main way/245699025).
- **Position:** centroid 33.776371, -84.390067, local x 672, z -189.
- **Location:** SE corner of 5th & Williams, at the east end of the 5th Street Bridge.

### Size
- **OSM:** 4 levels, 18.66 m (computed).
- **Photos** (c04, zoomed): the 5th St face reads as a tall ground floor, about 3 brick storeys and a light top floor, matching the B&N wing. That suggests 4-5 storeys and a main roof of about 19-23 m.
- **Glass sail:** rises about 1.5-2 storeys above the roof, so its tip is about 27-30 m (inferred from c04 and s01).
- **Footprint:** about 57 x 88 m (x 649..706, z -229..-141).

### Massing and roof
- Brick block with a flat roof and a light top floor.
- At the NW corner, facing the bridge and the interstate, a **glass "sail"**: a full-height glazed prow with horizontal fins, topped by a **sharp cantilevered wedge-blade roof** that points up and out to the north-west (c04, s01, s07).
- The west face (Williams side) has a tall vertical glazed bay and brick piers (c04).

### Materials and colours
- **Brick:** Tech Square family (#7C4A36 / #9C6148 / #B0735A), with cream bands #DAD4CB.
- **Sail glass:** green-grey dot-frit. Raw (c04, overcast) #4F4C39 / #7D7F6D / #A0A393. Use #4F4C38 / #7D806B / #A0A492. It reads lighter and greener than the hotel lantern.
- **Wedge roof:** white or light grey metal, #E6E8E6 (by eye).
- **2008 ground-floor awning:** cream, with café tables and silver chairs on the 5th St sidewalk (c04).

### Openings
- Punched windows in brick, plus a multi-storey vertical window bay on the 5th St face.
- The ground floor is retail with awnings. In OSM, Amazon@GeorgiaTech (86 5th St, x 690), AT&T (x 695), Great Clips (x 712) and Tin Drum (x 674) sit on the south side of 5th between the bridge and Spring.

### Signature features
1. Glass sail with fins and wedge-blade top, facing the bridge and interstate.
2. Brick block with a light top floor and cream bands.
3. Café-table sidewalk with an awning on 5th.
4. Gold wayfinding pylon with a navy panel at the corner (c04).
5. It frames the east gateway of the bridge, together with TSRB opposite.

### Viewpoints
| View | x, z | lat, lon | Heading | Photo |
|---|---|---|---|---|
| V1: bridge east end, looking along 5th | 625, -232 | 33.776758, -84.390575 | 100 (E) | c04 |
| V2: bridge south sidewalk under the trellis | 600, -228 | 33.776722, -84.390846 | 90 (E) | s01, s07, t_N31 |

### Night
At dusk the sail glows from inside and reads as a lit glass blade (t_N31). The Biltmore's red neon sign tower shows behind it.

### Photos viewed
- c04: looking east along 5th (2008). It showed the sail form, the brick, the awning and the pylon. It set the sail shape and the storey count.
- s01: golden-hour bridge view with the sail on the right. Its brick sample (#B18532) is warm-cast, so it was rejected for colour.
- s07: vertical view of the sail and trellis. It confirmed the blade top.
- t_N31: sail at dusk. It set the night look.
- t_N6: dot-frit detail.

### Inferred
Storey count beyond OSM, sail tip height, wedge-roof colour.

### Open questions
What is the exact storey count? Is the GLC 4 storeys (OSM) or 5 tiers (photo reading)?

---

## Barnes & Noble @ Georgia Tech

### Identity
- **Official name:** Barnes & Noble @ Georgia Tech, Georgia Tech's official bookstore. Starbucks inside is at 48 5th St NW.
- **Built:** 2003, by tvsdesign, 50,000 sf. It forms the NW corner of the Scheller block.
- **OSM:** way/179047236.
- **Position:** centroid 33.776349, -84.388404, local x 826, z -187. The corner of 5th & Spring is at about x 802, z -225.

### Size
- **OSM:** 3 levels, 18.66 m. The two tags disagree: 18.66 m is the 4-level value.
- **Photos** (c05, zoomed): **5 storeys** on 5th St (ground retail, 3 brick storeys, light top floor under the pergola). Main roof about 22-24 m (inferred). The corner lantern rises about 4 m above the roof (inferred), to about 27 m.
- **Footprint:** x 802..836, z -225..-154.

### Massing and roof
- A 5-storey brick wing along 5th, with a white steel pergola along the roof edge. The pergola is the same type as the hotel's.
- At the 5th & Spring corner, a **tall glass lantern** set in a light precast frame. It has its own raked top and rises above the roof (c05, c15).

### Materials and colours
- **Brick:** use #73472E / #945F43 / #A46E52 (c05 sample, lifted).
- **Lantern glass** (overcast c05): raw #817D69 / #B0AE9A / #CFCDBC. It reflects the sky. In sun, use the hotel lantern values.
- **Green awnings** (2008): raw #22412E / #264935 / #2A4D3A; use #1D412B / #214A33 / #264E38.
- **Corner letters:** "BARNES & NOBLE @GeorgiaTech" in white on the precast band above the entrance.

### Openings
- Corner entrance under the lantern.
- Continuous storefronts along 5th with green awnings: Starbucks (x 831), Ray's NY Pizza / Cedar's (x 854) and Boho Taco (22 5th St, x 872). These are OSM POIs.

### Signature features
1. Glass corner lantern facing the hotel lantern across Spring.
2. "BARNES & NOBLE @GeorgiaTech" corner letters.
3. Long brick 5th St wing with green awnings.
4. White pergola beams along the roof.
5. Golf carts and bikes at the corner (c05; incidental).

### Viewpoints
| View | x, z | lat, lon | Heading | Photo |
|---|---|---|---|---|
| V1: NW corner of 5th & Spring | 778, -252 | 33.776939, -84.388922 | 135 (SE) | c05, c15 |
| V2: north sidewalk of 5th, east of Spring | 860, -255 | 33.776966, -84.388036 | 200 (SSW) | none |

### Night
The lantern glows (c11). Storefronts are warm.

### Photos viewed
- c05 (2008): the corner, 5 storeys, the green awnings and the lettering. It set the storey count and the awning colour.
- c15 (2026): a DECA conference shuttle at the B&N corner, the Spring St sign, green bike paint and the Biltmore behind. It confirmed that the corner is unchanged in 2026 and that the green bike paint exists.

### Inferred
Lantern height, roof height.

### Open questions
Are the awnings still green in 2026? (c15 is a street photo; awning colour was not checked.) Should the brand lettering be modelled? See the global open questions.

---

## Scheller College of Business (2003 building)

### Identity
- **Official name:** Scheller College of Business, 2003 building, formerly the DuPree College of Management. Photos from 2005-2008 call it "College of Management". The 2026 Scheller Tower in Phase III is a separate building (`coda_phase3.md`).
- **Built:** 2003, by tvsdesign. 189,000 sf, LEED Silver.
- **OSM:** way/42706834. The lawn is way/1283658073 ("Georgia Tech 5th St. Lawn").
- **Position:** centroid 33.776274, -84.388219, local x 843, z -178.

### Size
- **OSM:** 4 levels, 18.66 m (computed).
- **Photos:** 5 storeys (c05 5th St wing; c18 atrium wall about 4-5 glazed storeys). Main roof about 22-24 m (inferred).
- **Footprint** (the B&N wing is a separate OSM way inside it):
  - 5th St wing: x 840..879, z -225..-197.
  - Courtyard: about x 841..871, z -197..-167.
  - South bar: z -167..-143.
  - SE block: x 872..912, z -173..-143.
  - The glass atrium wall faces east onto the lawn at about x 880.
  - Lawn: x 882..920, z -235..-173.

### Massing and roof
- A brick U around an inner courtyard.
- On the east (West Peachtree) side, a **4-5 storey glass atrium curtain wall** sits under a **thin, deep, white cantilevered roof** that projects well past the glass (c18, c06).
- The building opens east onto a lawn plaza at the corner of 5th & West Peachtree.

### Materials and colours
- **Brick:** Tech Square family.
- **Atrium glass** (c18, sun): raw #1F2C22 / #4B6166 / #7C9998; use #1F2E26 / #48626A / #799A9A. It is grey-green and reflects trees.
- **Cantilever roof:** white, #DCE2E8 main. Soffit shade #A0A2A6.
- **Courtyard walls:** painted **pale golden yellow** (c16, overcast). Raw #BFA476 / #D0B685 / #DCC594; use #BE9D66 / #D4B57C / #E2C892.
- **Courtyard paving:** red brick. Raw #815742 / #9C6C59 / #A47664; use #81513A / #9C6550 / #A46F5B.
- **Lawn** (c18, summer sun): raw #5D713F / #717E4D / #7F895A; use #587438 / #6E8A47 / #83A056.
- **Tech Square sign:** brushed stainless (t_N64, sunlit face). Raw #A4A19F / #B3B1AF / #E4E3E1; use #A3A2A0 / #B6B5B2 / #E2E2DF.
- **Café umbrellas** white #F2F2EE; **benches** dark green (c18; the sample #3C453B is mixed with shadow).

### Openings
- The atrium is fully glazed on the east.
- Brick faces have punched windows.
- The courtyard's inner faces mix glass and yellow walls. The courtyard has a large multi-storey glass wall, trees, café tables and steps (c16).

### Signature features
1. **"Technology Square" sign on the lawn:** a long, low, brushed-stainless wedge (an angled V in plan). On the "Technology Square" face, "Tech" and "Square" are dark and "nology" is light grey, so from a distance it reads "Tech Square" (t_N64, c18, c10). The other face carries the GT name and seal; **do not model the seal**.
2. Glass atrium wall under the thin white cantilevered roof, facing the lawn.
3. Lawn plaza with white café umbrellas and green benches.
4. Black shepherd's-crook lamp posts with pendant lanterns at the lawn edge (c18).
5. Hidden yellow courtyard with red brick paving and trees. The first Chihuly installation was there in 2008 (c16).

### Viewpoints
| View | x, z | lat, lon | Heading | Photo |
|---|---|---|---|---|
| V1: east sidewalk of W Peachtree at 5th | 940, -245 | 33.776876, -84.387171 | 225 (SW) | c18 |
| V2: W Peachtree, opposite the atrium | 935, -190 | 33.776378, -84.387225 | 270 (W) | c06 |
| V3: courtyard floor | 856, -182 | 33.776306, -84.388079 | not verified | c16 (elevated about 15 m, from an upper floor) |

### Night
- The atrium glass glows warm from inside (inferred).
- The stainless sign is lit at night (c10, 2005).

### Photos viewed
- c18 (2011): lawn, sign, glass wall, roof, umbrellas, benches and lamp. It set the lawn layout and the glass colour.
- c06 (2008): the glass east face from W Peachtree.
- c16 (2008): yellow courtyard. It set the courtyard colours.
- c17 (2005): atrium interior; nothing for the exterior.
- t_N64: sign close-up, which set the "Tech / nology / Square" lettering.
- c10 (2005): sign at night.
- t_N74: atrium interior; nothing for the exterior.

### Inferred
Roof height, atrium glow.

### Open questions
- Courtyard orientation in c16.
- Whether the lawn layout changed when Phase III opened across 5th.

---

## Economic Development Building (EDB)

### Identity
- **Official name:** Economic Development Building, 760 Spring St NW. Built 2003 by tvsdesign, 36,000 sf.
- **OSM:** way/42706863.
- **Position:** centroid 33.775531, -84.389054, local x 766, z -96. It stands on the west side of Spring, south of the hotel and in front of the parking deck.

### Size
- **Storeys:** 4 (OSM and t_N20). Height 18.66 m (OSM, computed); about 19 m.
- **Footprint:** x 753..774, z -129..-61, a long thin bar along Spring (about 21 x 68 m).

### Massing and roof
- Three brick storeys over a tall base, with a white or light top floor.
- A **thin cantilevered roof slab** projects past the top floor.
- At the south corner, a **3-storey glass bay** in a white frame (t_N20).

### Materials and colours
- **Brick:** use #825741 / #956A52 / #A47960 (t_N20).
- **Cream window surrounds and top floor:** raw #AEB1B7 / #B8BBC0 / #C6C8CB (partly shaded). Use #DAD4CB, the family trim value (inferred lift).
- **Glass bay:** dark. Raw #0E141F / #252F40 / #64717E; use #1A2433 / #2C3A4F / #64717E.

### Openings
Regular punched windows with cream surrounds, plus a glazed corner bay. The ground floor faces Spring.

### Signature features
1. Long brick bar on Spring with cream window surrounds.
2. Thin cantilevered roof.
3. 3-storey glass corner bay.
4. Gold wayfinding pylon on the sidewalk in front (t_N20).
5. Low and quiet next to CODA, which rises just to the east across Spring.

### Viewpoints
| View | x, z | lat, lon | Heading | Photo |
|---|---|---|---|---|
| V1: east side of Spring, south-east of the EDB | 800, -60 | 33.775203, -84.388684 | 315 (NW) | t_N20 |
| V2: east side of Spring, opposite the motor court | 790, -140 | 33.775926, -84.388792 | 225 (SW) | none |

### Night
Not documented; use warm windows.

### Photos viewed
t_N20: EDB on Spring St in sun. It set the massing, the colours and the glass bay.

### Inferred
Top-floor colour lift; night look.

### Open questions
None.

---

## Technology Square Parking Deck and hotel motor court

### Identity
- **Name:** Technology Square Parking Deck, built 2003. Precast concrete (CRSI); 1,500 cars (tvsdesign).
- **OSM:** relation/3321074 (way/245699024).
- **Position:** centroid 33.775530, -84.389610, local x 714, z -96.
- **Motor court:** the hotel motor court and canopy are on Spring at 770 Spring St NW. Its position is inferred at about x 755..775, z -175..-130, between the hotel's east bar and the EDB.

### Size
5 levels, 18 m (OSM). Footprint x 684..755, z -147..-61 (about 71 x 86 m).

### Massing and roof
- A plain precast deck, mostly hidden behind the hotel, the GLC and the EDB.
- The motor court has a **large white curved steel-truss canopy** over a brick-paved drop-off, with grey bollards and flagpoles. The deck face behind it is grey precast with louvers (c14, t_N36).

### Materials and colours
- **Precast:** about #BDBBB3 (by eye, close to DESIGN.md concrete #B9B4A8).
- **Canopy:** white steel, #F0F2F1.
- **Court paving:** red brick, #9C6652.

### Signature features
1. White curved truss canopy over the motor court.
2. Brick-paved court with bollards and flagpoles.
3. Grey louvered deck face.

### Viewpoints
V1 is hotel V2 (800, -160, heading 270), matching c14 and t_N36.

### Night
The canopy is lit underneath (inferred).

### Photos viewed
- c14 (2007): motor court and deck, "770 Spring". It set the canopy and the court.
- t_N36: canopy, professional view. It confirmed the curved truss.

### Inferred
Motor-court extent; precast colour.

### Open questions
None.

---

## Technology Square Research Building (TSRB)

### Identity
- **Official name:** Technology Square Research Building (TSRB), 85 5th St NW. GT building number 175 (OSM). It was built as the Georgia Electronic Design Center building (Yamacraw program).
- **Built:** completed 2003, by Smallwood, Reynolds, Stewart, Stewart & Associates, as part of Centergy at Technology Square (developer Kim King Associates, from a search result). 210,000 sf.
- **Occupants:** GVU, GEDC, IMTC, Digital Media, GT's Research Network Operations Center and the School of Interactive Computing (GT News).
- **OSM:** way/42706824.
- **Position:** centroid 33.777355, -84.390056, local x 673, z -298. It stands at the NE corner of 5th & Williams, opposite the GLC.

### Size
- **Sources disagree:** Smallwood says five storeys; OSM says 5 levels / 23.33 m (computed).
- **Photo c03:** the brick wing reads as 5 window storeys plus a set-back grey panel top floor (6 tiers). The glass wing reads as about 6 storeys plus a top box.
- **Estimate:** main roof about 24-27 m (inferred).
- **Footprint:** x 641..698, z -342..-259 (about 57 x 83 m).

### Massing and roof
Two volumes:
- **Brick wing:** red-brown, on the west/5th St side, with regular punched windows and a grey panel top floor.
- **Green glass curtain-wall wing:** on the east, with horizontal spandrel bands.
- They are joined at a **tall white stone pier** that carries the number **"85"** at the base (c03).
- Dark canopies run over the ground floor.
- From 2006 to 2011 an "RBC Centura Bank" sign stood on the roof (c03, s01), and a T-Mobile store was on the ground floor.

### Materials and colours
- **Brick** (c03, sun): raw #6C5246 / #865E51 / #926A5E; use #6C4939 / #86503E / #925C4C. Darker and browner than the GT-block brick.
- **Stone pier:** raw #DDD9D5 / #F9F4ED / #FAF8F2; use #D8D3CC / #F2EDE4 / #FAF8F2.
- **Glass wing:** raw #232E2E / #424F4B / #787A7D; use #213030 / #3E554F / #6F8480.
- **Top-floor panel band:** the sample includes windows (raw main #656D76). Panel use: #5E666F / #8D949B / #A7ADB3.
- **Sidewalk pavers in front** (c03): raw #866F5B / #AD8B78 / #B3917D.

### Openings
- Brick wing: punched windows in pairs.
- Glass wing: ribbon glazing.
- Ground floor: retail along 5th. OSM places Sankranti (85 5th St, x 654), Gyro Bros (x 669), Moe's (x 689) and Subway (x 694) on the north side of 5th.

### Signature features
1. White stone pier with "85".
2. Two-material split: red-brown brick wing and green glass wing.
3. Grey panel top floor.
4. Street trees and brick sidewalk along 5th, with blue light-pole banners (c03).
5. Seen from the bridge, it is the north-side gateway building (s01, s03).
6. Covered walkway canopy (white) toward the Centergy plaza (c03).

### Viewpoints
| View | x, z | lat, lon | Heading | Photo |
|---|---|---|---|---|
| V1: south side of 5th, opposite TSRB | 670, -233 | 33.776767, -84.390089 | 0 (N) | c03 (taken from about 15-20 m up, inferred from the GLC side) |
| V2: bridge north lawn | 600, -270 | 33.777102, -84.390846 | 45 (NE) | s03, s06 |

### Night
Glass wing floors lit (inferred). No night photo was viewed.

### Photos viewed
- c03 (2006): elevated view. It showed the massing, the "85" pier, the colours and the old bank sign. It set the 6-tier reading.
- s01: TSRB at golden hour from the bridge, with the RBC Centura sign.
- s03: Homecoming tents with TSRB and Centergy behind.

### Inferred
Height, night look.

### Open questions
- Is it 5 or 6 storeys?
- Which rooftop signage exists today (none is assumed)?

---

## Centergy One (tower, glass slab, low wing and plaza)

### Identity
- **Official name:** Centergy One, 75 5th St NW. GT building number 176 (OSM). It is part of "Centergy at Technology Square".
- **Built:** about 2003. Architect Smallwood, Reynolds, Stewart, Stewart & Associates. Awards: ARC 2003, AUDC 2004, ULI Atlanta Development of the Year 2004.
- **Size and tenants:** 520,000 sf. ATDC is the major tenant. Others: IPaT, Tennenbaum, GTRI ICL, EI2, Panasonic, ThyssenKrupp and the AT&T Foundry (GT News). An Accenture sign was at the top in 2019 (c12).
- **OSM:** tower way/42706826; glass slab way/792229254; low wing way/792229255; Centergy Management node/535031273.
- **Position:** tower centroid 33.777476, -84.389549, local x 720, z -311.

### Size
- **Tower:** Smallwood says 13 storeys; OSM says 14 levels / 65.33 m (computed). Use about 62-66 m to the main roof. The parasol roofs add about 3-4 m, so the top is about 68 m (inferred).
- **Glass slab:** 12 levels, 56 m (OSM).
- **Low wing:** OSM says 10 levels and 23 m, which conflict. Photos (c09) show a 6-7 storey brick block, so use 6 storeys / 23 m.
- **Footprints:**
  - Tower: x 706..733, z -341..-303.
  - Slab: x 733..780, z -341..-303.
  - Low wing: x 741..779, z -303..-258.
  - Plaza: x 698..741, z -303..-258.

### Massing and roof
- The tower is a **tripartite front**: two **tan/salmon brick piers** with stone bands at every floor and green ribbon windows, flanking a **central green-glass slot**.
- Each brick pier carries a **white parasol sunshade roof**, a thin flat canopy on posts that is open below. There are two at the front and one at the side (c09).
- East of the tower, an **all-glass green slab** of 12 storeys.
- On 5th St, a **low brick wing** with green awnings and PNC Bank at the Spring corner.
- Between TSRB and the low wing, the **tree-lined plaza** runs north from 5th to the tower entrance. It has a covered walkway canopy (c03, c09).

### Materials and colours
- **Brick** (c09, sun): raw #9E8474 / #B39482 / #C0A08F; use #9E7C67 / #B38A73 / #C0977F. The left and right piers agree.
- **Stone bands:** #E6E1D6 (by eye).
- **Slot glass:** teal. Raw #154147 / #285B6D / #599CA0; use #0F4047 / #22596B / #4E9BA0.
- **Slab glass:** raw #0C303B / #204D56 / #477C8A; use #082E3B / #1B4C57 / #3E7A8A.
- **Low-wing brick:** more tan. Raw #977C63 / #A88B72 / #B79A82; use #977458 / #A88465 / #B7957A.
- **Parasols:** raw #B3BDBF / #DDE9E4 / #F5FDFF; use #B3BDBF (underside) / #DFE8E5 / #F5FAFA.
- **Plaza pavers:** patterned buff and red. All-pixel thirds #746B60 / #A79C90 / #C6BCAD (shade, mid, sun); red pavers about #8E6A58 (inferred from the mix).
- **Green awnings** on the low wing: #214A33 (by analogy with c05).

### Openings
- Brick piers: square punched windows in pairs, with a stone band at each floor.
- Slot and slab: continuous green ribbon and curtain wall.
- Ground floor: two-storey glazed entrance at the plaza head.
- Low wing: storefronts on 5th. OSM lists Asian Fusion and Tea Leaf & Creamery (75 5th St, x 747) and PNC Bank (x 774-778).

### Signature features
1. White parasol roofs floating over the brick piers (they read from the bridge and the interstate).
2. Tan brick piers with banded floors and the green glass slot.
3. Big green glass slab beside it.
4. Plaza axis from 5th to the entrance, with trees, lamps and benches.
5. Low brick wing with green awnings on 5th.
6. Rooftop tenant sign (Accenture in 2019, c12). It may have changed.

### Viewpoints
| View | x, z | lat, lon | Heading | Photo |
|---|---|---|---|---|
| V1: south side of 5th, on the plaza axis | 720, -252 | 33.776939, -84.389549 | 0 (N) | c09 (elevated), s08 |
| V2: Spring St, north-east of the low wing | 795, -300 | 33.777373, -84.388738 | 290 (WNW) | none |
| V3: bridge north lawn | 600, -270 | 33.777102, -84.390846 | 45 (NE) | s03 |

### Night
Office floors lit (inferred). The parasols may be underlit (not documented).

### Photos viewed
- c09 (2014): elevated view of the tower, slab, wing and plaza. It set the whole massing and the colours.
- s08: Smallwood thumbnail of the complex and plaza. It confirmed the plaza layout.
- c12 (2019): Accenture sign. It added the rooftop sign.
- s03: Centergy seen from the bridge.

### Inferred
Parasol height, low-wing storeys, paver red, night look.

### Open questions
- Current rooftop sign.
- Whether Centergy now carries GT naming.

---

## Centergy Parking Deck

- **Identity:** Centergy Parking Deck, 815 Williams St NW (OSM way/42792919). Built about 2003, by Smallwood. Smallwood describes "an 8-storey garage".
- **Position:** centroid 33.778155, -84.389996, local x 679, z -386. Extents x 636..693, z -452..-359, on the east side of Williams, north of TSRB.
- **Size:** 8 levels (Smallwood). Height is not in OSM; about 24 m at 3 m per parking level (inferred).
- **Look:** not photographed. Model a plain precast deck in DESIGN.md concrete (#B9B4A8) with brick end panels to match TSRB (inferred).
- **Viewpoint:** Williams St at x 625, z -405 (33.778323, -84.390575), heading 90. No photo.
- **Open questions:** facade treatment (no photo viewed).

---

## Extended district (placement only)

Positions are OSM vertex-mean centroids. None of these were researched in detail. Beyond what is listed, use plain massing.

| Building | OSM | Floors / height | x, z | Notes |
|---|---|---|---|---|
| The Biltmore, 817 W Peachtree | way/42792956 (also way/886034004; "Biltmore Innovation Center" way/886034013: 14 / 65 m, building=hotel) | 12 / 56 m | 959, -251 | 1924 brick hotel, GT-owned since 2016. Its **red neon "BILTMORE" lattice sign tower** on the roof is visible all over Tech Square (c04, c05, t_N31). It is a strong night landmark. |
| The Historic Academy of Medicine, 875 W Peachtree | way/42725820 | 2 | 985, -410 | GT-owned since 2008; events venue |
| Biltmore at Midtown Apartments, 855 W Peachtree | way/42792929 | n/a | 987, -343 | |
| Square on 5th, 848 Spring | way/536884432 | 25 / 98 m | 750, -365 | Student apartments north of Centergy |
| NCR Global Headquarters, 858/864 Spring | way/26795281 | 19 | 726, -483 | Large footprint: x 636..779, z -531..-419 |
| Midcity Lofts, 845 Spring | way/26795287 | 7 / 32 m | 854, -346 | Directly north of Phase III |
| the Rive Spring St, 859 Spring | way/1300589921 | n/a | 837, -396 | Tech Square Labs was at 859 Spring in 2019 (c13) |
| Renaissance Atlanta Midtown Hotel, 866 W Peachtree | way/234888045 | 21 / 64 m | 873, -408 | |
| 759 West Peachtree deck | way/42792939 | 7 / 21.77 m | 987, -112 | Built 2001 |
| Elevance Health Technology Center, 740 W Peachtree | way/996610148 | 15 | 890, -14 | |
| The Standard, 708 Spring | way/779716217 | 19 | 756, 6 | South end of the district |
| Coda Linear Plaza | way/1283686802 | n/a | 856, -94 | see `coda_phase3.md` |

---

## 5th Street Bridge

### Identity
- **Official name:** Fifth Street Pedestrian Plaza Bridge, generally called the 5th Street Bridge. Owners: GDOT and Georgia Tech.
- **History:** it replaced a mid-1980s bridge of 228 ft 4 in x 70 ft 5 in. It opened to traffic in December 2006; Wikipedia says "reconstructed in 2007". Cost $10.12M.
- **Team:**
  - Engineer: ARCADIS.
  - Architect and landscape: Smallwood (SRSS), with planting design by Ecos.
  - Contractor: Sunbelt Structures.
- **Awards:** 2007 PCI Best Non-Highway Bridge (and co-winner, Best Sustainable Design); AUDC Award of Excellence 2010.
- **Sources:** *Aspire*, Winter 2008; *Roads & Bridges*; GT Real Estate ("park-like, vehicular and pedestrian 5th Street bridge").
- **OSM:** roadway way/26800206 (3 lanes, lit, two-way bike lane on the south side). Below it, the Connector is tagged tunnel=yes for about 70 m (ways 560940890 and 560940891). The Connector runs at about x 581..625.
- **Position:** centre 33.776900, -84.390810, local x 603, z -247.

### Size
- **Deck:** 256 ft 6 in long x 223 ft 3 in wide (about 78 x 68 m), on two spans of 137 ft and 119 ft 6 in using 74-inch bulb tees.
- **Extent:** about x 564..642 (east end at Williams), z -281..-213 (inferred from the centre and the size).
- **Cross-section, south to north:**
  - About 25 ft (7.6 m) sidewalk plus the trellis.
  - Roadway: 2 lanes, a turn lane and 2 bike lanes (*Roads & Bridges*). OSM shows a two-way cycle track on the south side.
  - North side: lawns and raised planters.
- **Green space:** about 3/4 acre.

### Layout and landscape
- **South side:** a wide brick-and-concrete sidewalk under a **long white steel trellis** on square posts, covered in vines. It doubles as the **shaded trolley stop**.
  - The vines showed yellow flowers in s05; the species was not identified.
  - Narrow lawn strips and light grey precast seat walls and planters line the walk (s01, s04, s05).
- **North side:**
  - **Planting areas up to 9 ft high** with trees screen the interstate.
  - **Ribbed, terraced precast walls** step down.
  - A **curved precast planter** holds low shrubs and perennials.
  - A **black iron fence** runs along the edge.
  - Open **lawns** are used for game-day and Homecoming tents (navy GT and Scheller tents in s03 and s06).
- **Lighting:**
  - Tall black gooseneck/shepherd's-crook lamps and short post-top lanterns (s04, c18).
  - **Blue-light emergency call poles**, labelled "EMERGENCY" vertically (c07, s06).
  - Gold trash bins.
- **Trees:** young trees in the north planters and along the walks. Species not confirmed.

### Materials and colours
- **Trellis:** white painted steel, #EDEFEA (inferred; the s01 sample is a golden-hour highlight, #FEFEEA).
- **Precast walls and planters** (c07, sun): curb raw #BBB4A3 / #C3C1C0 / #CECAC9; terraced walls #A2A8A6 / #B6BDBB / #D8DFDF. Use #A5A9A6 / #BEC0BC / #D6D9D6.
- **Lawn** (c07, sun): raw #61743F / #71814C / #7E8D57; use #5C7437 / #6E8544 / #7D9050.
- **Brick walk:** use the street paver values below (#7E5A4A / #9C6652 / #B48671).
- **Iron fence and lamp posts:** #1E1F20.

### Signature features
1. White vine-covered trellis running the length of the south sidewalk.
2. Lawns and planters where an interstate bridge would normally be bare concrete.
3. Terraced ribbed precast walls and the black fence on the north side.
4. Gateway framing: the GLC sail to the SE and TSRB to the NE.
5. Views down onto the multi-lane Downtown Connector through the fence (inferred from the bridge's location; not photographed).
6. Game-day tents on the north lawn (seasonal).

### Viewpoints
| View | x, z | lat, lon | Heading | Photo |
|---|---|---|---|---|
| V1: south walk, under the trellis | 600, -228 | 33.776722, -84.390846 | 90 (E) | s01, s07 |
| V2: north lawn | 600, -270 | 33.777102, -84.390846 | 0-45 (N-NE) | s06, s03, c07 |
| V3: south walk, looking back west toward campus | 630, -235 | 33.776785, -84.390521 | 270 (W) | s04 |

### Night
- The lamps are lit (warm).
- The blue-light poles glow blue (inferred; GT blue-light standard).
- The GLC sail is lit at the east end (t_N31).

### Photos viewed
- s01: trellis, lawn, TSRB and GLC. It set the trellis form.
- s02: game-day crowd under the trellis. It confirmed the trellis is the main shaded walk.
- s03 and s06: north-lawn tents, emergency pole, TSRB and Centergy. They set the north-side use.
- s04: sidewalk lamps looking west. It set the lamp types.
- s05: vines with yellow flowers. It set the trellis greenery.
- s07: sail and trellis.
- c07 (2007): north side in sun. It set the lawn, planter, walls, fence and emergency pole, and the colour samples.

### Inferred
Trellis colour value, deck extent, blue-light glow.

### Open questions
Vine and tree species.

---

## Street character (all of Tech Square)

- **Paving:** red brick pavers in running bond with concrete bands and curbs. Pavers read greyer and more faded than the building brick.
  - c05 (overcast): #856D5B. c03 (sun): #AD8B78. t_N64: sun #AF9989, shade #7D6758. s01 (golden): #906158.
  - Use **#7E5A4A / #9C6652 / #B48671**. This is close to DESIGN.md brick paving #9C5B45 but less red.
- **Street trees:** small-leaved trees in tree grates along 5th and Spring (c03, c08, c18). Species not confirmed; willow oak is plausible (inferred).
- **Lamps:** black Atlanta-style posts with a **shepherd's-crook arm and pendant acorn lantern** (c18, t_N371), plus short post-top lanterns on the bridge. Colour #1E1F20.
- **Banners:** blue light-pole banners, including a "Centergy" banner (c03).
- **Wayfinding pylons:** tall **gold** pylons with navy arrows and text, plus a secondary **navy panel** listing buildings (c08, c04, t_N20, t_N371). The base carries a GT wordmark; do not model it.
  - Gold (c08, sun): raw #CC8D2D / #D19133 / #D59640; use #C47F1E / #D18A22 / #D99A38. The pole's shaded side is #B0791C.
  - Navy: raw #273B5F / #2C4167 / #31476F; use #22385F / #283E67 / #2E446F.
  - The pylon gold is more orange than GT Buzz Gold #EAAA00.
- **Storefronts:** silver aluminium frames, full-height glass, and awnings: green on the B&N/Scheller side (2008), cream (hotel, 2007) or navy (hotel, 2019). There are café tables on the sidewalks (c04, c16, c19).
- **Bike facilities** (2026): protected cycle track with green paint on the north side of 5th, a cycle track on the west side of Spring, a bike lane on the east side of W Peachtree, and bike racks at z -230 and z -250 on 5th.
- **Crossing:** diagonal scramble at 5th & Spring.
- **Tech Trolley** (2007, c20): an old-gold and white rubber-tyred trolley bus with a vintage look. Per GT News it had a clanging bell. It stopped under the bridge trellis. Its current service status is unknown.
- **Retail on 5th (OSM, 2026 extract; may be stale):**
  - South side, west to east: Tin Drum (x 674), Amazon@GeorgiaTech (x 690), AT&T (x 695), Great Clips (x 712), Waffle House (x 730) | Spring | Starbucks (x 831), Ray's NY Pizza / Cedar's (x 854), Boho Taco (x 872).
  - North side: Sankranti (x 654), Gyro Bros (x 669), Moe's (x 689), Subway (x 694), Asian Fusion / Tea Leaf & Creamery (x 747), PNC Bank (x 774-778).

## Night (district)

- The hotel and B&N corner lanterns glow white across Spring (c11, t_N371).
- The GLC sail glows at the bridge (t_N31).
- The stainless Tech Square sign is lit (c10).
- The Biltmore's **red neon "BILTMORE"** sign tower and the **Bank of America Plaza gold spire** (Downtown/Midtown skyline) are visible from 5th St (c05, t_N31).
- Storefronts are warm. Waffle House is open 24/7.
- In the game, the district should feel awake at night, compared with the darker Hill.

---

## The Midtown Taco Bell

### Identification

| Candidate | OSM | lat, lon | x, z | Distance from 5th & Spring | Distance from Tech Green | Notes |
|---|---|---|---|---|---|---|
| **930 Spring St NW** (University House) | node/13186821357 | 33.7803099, -84.3891880 | 753, -625 | **385 m (0.24 mi)** | 980 m | Walk-up, no drive-through (OSM `drive_through=no`). Late hours. The only Taco Bell in Midtown proper. |
| 429 Ponce de Leon Ave NE | node/1573466991 | 33.772675, -84.373001 | 2251, 220 | 1.53 km | 2.26 km | Drive-through, 08:00-01:00 (OSM). Old Fourth Ward / Ponce corridor, not Midtown. |
| 1761 Howell Mill Rd NW | way/269238094 | 33.802070, -84.414731 | -1610, -3031 | 3.68 km | 3.43 km | Drive-through, west Midtown / Berkeley Park |
| 545 Lee St SW (West End) | way/271023840 | 33.740035, -84.414415 | -1581, 3829 | 4.71 km | 4.14 km | Drive-through |
| Former Student Center food-court Taco Bell | none (closed) | inside the Student Center, 350 Ferst Dr | about -300, 50 | about 1.1 km | about 0.3 km | **Closed early May 2018**; see the lore below |

- **Verdict:** 930 Spring St NW. It is the only Taco Bell in Midtown and the nearest by far, both to Tech Square (a 5-minute walk up Spring) and to campus. It sits under a student tower. Its 2016 opening was covered as Atlanta's first Taco Bell Cantina. GT's own police alerts use it as a landmark.
- **Confidence:** high.
- The candidate list comes from a bounded Nominatim search (-84.45..-84.35, 33.73..33.81) plus earlier searches.

### Address and position
- **Address:** 930 Spring St NW, Atlanta GA 30309. Suite 4 (Taco Bell site) or Suite 5 (Midtown Alliance). Store #032152. Phone 404-733-9000 (OSM).
- **OSM node:** 33.7803099, -84.3891880, local x 753, z -625. Tags:
  - level 0;1, addr:floor G;1
  - delivery yes; vegetarian yes
  - opening_hours 09:00-05:00 (check_date 2025-10-01)
- **Block:** the University House block is bounded by **Spring St** (east), **8th St NW** (south, z about -542) and **Peachtree Pl NW** (north, z about -650).
- **Storefront position:** the node is near the block's **north-east** end, about 25 m from Peachtree Pl and about 85 m from 8th St.
  - The storefront line on Spring is at about x 760 at this point; the sidewalk centreline (way/609569724) is at x about 763.
  - Inferred: the shop faces **east onto Spring**, set back under the tower's overhang, between Spring St Parklets (outdoor seating, way/1079807183, x 765..776, z -625..-572) and the Peachtree Pl corner.
- **GT police alert:** an armed robbery on 15 July 2024, about 12:15 AM, at "Spring Street at 8th Street outside of Taco Bell". That wording is looser than the OSM position.
- **Neighbours:**
  - Insomnia Cookies is in the same podium (node/13186821358, x 758, z -596). Hours: Th-Sa until 03:00.
  - Publix ("The Plaza Midtown") is across Spring (node/9244488380, x 793, z -640), at the base of the 18-storey Plaza Midtown tower (way/235009103).
  - Traffic signals at Spring & Peachtree Pl (x 771, z -653) and Spring & 8th (x 787, z -542).

### Host building: University House Midtown
- **Identity:** University House Midtown (OSM "University House Apartments"), 930 Spring St NW.
  - A 19-storey student apartment tower: 268 units, 706 beds, about 10,500 sf of street retail.
  - Developer: Inland American Communities Group. Opened about 2016 (inferred from the 2016 retail announcements).
  - First retail tenants: Supercuts, Insomnia Cookies, Twisted Kitchen and Taco Bell. Tropical Smoothie came later.
- **OSM:**
  - way/886034002: apartments, 19 levels, **80 m**, flat roof. Extents x 708..771, z -638..-557; centroid 33.780056, -84.389292 (x 744, z -597).
  - Parts:
    - way/609565488: tower, 19 levels / 80 m.
    - way/791848360: parking deck, 3 levels / 8.5 m, x 708..744, z -612..-557.
    - way/791848359: 2-level / 8.5 m retail podium along Spring, x 751..771, z -613..-558.
  - A pool (way/1451201944) sits on the podium deck at about x 713..731, z -597..-573.
  - A Greg Mike mural, "Bird's Eye View" (2017), is at level 4 on the west side (node/14210436966).
  - An unnamed 28-level / 117.6 m tower part (way/791850320) stands directly west, at x 671..694.
- **Look (m01, sun):**
  - A slab tower in **light grey and off-white panels**, with **charcoal volumes**: the tall NE block and the crown.
  - Rows of balconies.
  - Two tall **mustard-yellow balcony bands**.
  - A podium parking deck, and an amenity deck with yellow umbrellas.
- **Colours** (m01, sampled; raw base / main / top):

  | Element | Raw | Use |
  |---|---|---|
  | Mustard | #DEB56D / #EABE78 / #EFC47C | #DEAF5C / #EAB767 / #EFBE6B |
  | Light grey | #A2A1A0 / #C5C1BB / #D8D6D1 | same |
  | Mid grey | #A8A7A4 / #B5B5B2 / #C9C6C1 | same |
  | Charcoal | #353A42 / #40444C / #484B54 | same |

### The storefront (tb03)
- **Soffit:** a deep **charcoal soffit with round downlights** overhangs the shop (the tower or upper-floor overhang).
- **Storefront:** a **continuous aluminium-framed glass storefront** with a **magenta/purple LED strip** along the window head.
- **Sign:** white 3D **"TACO BELL" letters** on a charcoal band, set in a **light grey panel fascia**, with the purple/magenta bell logo above.
- **Inside:** colourful; there is a neon bell in the window. A red-and-white comic-style graphic for the neighbouring Twisted Kitchen sits next door.
- **Steps:** wide **light grey concrete seat-steps** at one end of the frontage. Grey concrete sidewalk.
- **Colours** (tb03, sampled):

  | Element | Raw base / main / top | Use |
  |---|---|---|
  | Soffit | #28292D / #2E2F34 / #313236 | #27282D / #2E2F35 / #34353A |
  | Fascia | #BCC1C4 / #C5C7C9 / #D4D9D6 | #BCC1C4 / #C6C9CB / #D6DAD8 |
  | Letters | top #EAF1E7 | #F2F5F0 |
  | Letter band | #262623 / #393A37 / #52554F | #262623 / #393A37 / #52554F |
  | Bell | #7E3A6C (purple) / #E13B6C (magenta) / #DB568B (pink) | same |
  | LED strip (only about 1% of pixels) | #5D3460 / #956695 / #D5A1CF | emissive #C46BD6 (inferred) |
  | Steps | #767774 / #B5B4AC / #C7C7BE | same |
  | Sidewalk | main #A3A3A3 | same |
  | Tower panels above | #9EA19B / #AAB1AB / #D9DED3 (in shade) | — |

### Signature features (ranked by what reads from 20-60 m)
1. Purple LED strip and neon bell glowing under the dark soffit. At night it reads from a block away.
2. White "TACO BELL" letters on the grey fascia (brand question below).
3. Deep charcoal overhang with downlights, under a 19-storey grey, white and charcoal tower.
4. Mustard-yellow balcony bands on the tower. They read from Tech Square and are the way to find it from 5th St.
5. Concrete seat-steps and parklet seating on the Spring sidewalk.

### Viewpoints
| View | x, z | lat, lon | Heading | Photo |
|---|---|---|---|---|
| V1: east sidewalk of Spring, opposite the shop | 785, -625 | 33.780312, -84.388846 | 270 (W) | none |
| V2: west sidewalk of Spring, south of the shop | 769, -590 | 33.779996, -84.389019 | 340 (NNW) | tb03 (match inferred) |
| V3: 5th & Spring, looking up Spring | 789, -250 | 33.776921, -84.388803 | 0 (N) | none; the tower is the visual target |

### Hours
- OSM: 09:00-05:00 (checked 2025-10-01).
- The Taco Bell store page shows "Open 24 Hours" and "Open Late" badges.
- Other listings say it closes at 3 am or 5 am.
- Either way it is open after midnight, which fits DESIGN.md mechanic 5: a late-night taco gives a short speed boost.

### Student lore
- **The Student Center Taco Bell funeral (May 2018).** When the food-court Taco Bell in the GT Student Center closed in early May 2018, students held a mock military-style send-off, with taps on a bugle, filmed by student William Schertzer. UPI (7 May 2018), Fox, Bustle, The Takeout, GMA and Brobible covered it. After that, the nearest Taco Bell to campus was the Midtown one on Spring.
- **Taco Bell Cantina (2016).** Eater Atlanta, WhatNow Atlanta, the AJC and Patch reported the University House store as **Atlanta's first Taco Bell Cantina**: an urban format with alcohol and shareable plates (tb02). Whether it still runs as a Cantina is not confirmed.
- **Late-night cluster.** Taco Bell and Insomnia Cookies share the University House podium, under a tower of student beds. The block is busy after midnight. GT's police alert of July 2024 named the corner by the Taco Bell.

### Game notes (from the facts above, not design decisions)
- **Beacon:** the purple strip and bell glow are the night beacon, and the mustard balcony bands are the day beacon.
- **Route:** the pickup point is the storefront on Spring, about 385 m straight up Spring from 5th & Spring.
- **Opening hours:** OSM gives 09:00-05:00, which covers the game's default night.
- **Easter egg:** a bugle playing taps at the old Student Center food court would nod to the 2018 send-off.

### Photos viewed
- tb03: the actual storefront (Midtown Alliance). It set the storefront look and the colours.
- tb02 (2016): University House with the Cantina logo overlay. It confirmed the building and the Cantina announcement. The logo overlay is not a real feature.
- m01: University House exterior in sun. It set the host-building look and the colours.
- tb01: a generic Taco Bell careers image, not this store. Rejected; nothing changed.

### Inferred
Storefront orientation (east onto Spring), the tb03 viewpoint, the University House opening year, the LED emissive value.

### Open questions
- Confirm the storefront faces Spring rather than Peachtree Pl. tb03 alone does not prove it.
- Is it still a Cantina, and is it 24-hour?
- Brand use: "TACO BELL" letters and the bell logo are trademarks. Use them, or use a generic purple "TACOS" sign with a bell-shaped glow?

---

## Inferred (global)
- Roof and lantern heights beyond OSM.
- Cleaned colour values (sampled values are always listed next to them).
- The motor-court extent.
- Bridge extents.
- The Taco Bell frontage orientation.
- Night glow colours.
- Street-tree species.
- The Centergy deck's look.

## Open questions (global)
1. **Era:** model 2026 (Phase III open, green bike lanes, navy hotel awnings) or the classic 2003-2019 look? This file assumes 2026 where it can, and 2008-2014 photos elsewhere.
2. **Extent:** model only the 5th St core (bridge to W Peachtree, Centergy to the EDB), or the full 3rd-8th St district? The Taco Bell at 8th/Peachtree Pl needs Spring St filled in up to it.
3. **Signs:** confirm the Tech Square sign shows text only ("Tech" dark, "nology" light, "Square" dark), with no seal or GT wordmark, and that the wayfinding pylons get plain text.
4. **Brands:** use real shop names and logos (Barnes & Noble, Waffle House, Starbucks, Taco Bell), or generic signs?
5. **Tech Trolley:** is it still running in 2026? If not, keep it as a historical easter egg only.
6. **859 Spring:** was the 2019 "Tech Square Labs" building (c13) replaced by "the Rive Spring St" apartments? OSM now names the Rive at 859 Spring.
7. **Storey counts:** GLC (4 vs 5), TSRB (5 vs 6) and the Centergy low wing (OSM 10 vs photo 6-7). A current street-level survey or a dated aerial would settle them.

---

## Photo index

All files are in
`/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/tech_square/`
(referred to below as REFS).

Downloads came from thumbnails of about 1280 px or less (about 19 MB in all). In total, 44 photos were opened and viewed.

The colour-sampling grid overlays and zoom crops in `scratchpad/work/ts_crops/` are derived from photos listed here. They are not extra photos.

Commons file pages are `https://commons.wikimedia.org/wiki/File:<name>`, and the image URL given is the thumbnail that was downloaded.

| ID | Local file (REFS/...) | Source URL | Date | What it showed | What it changed |
|---|---|---|---|---|---|
| c01 | c01_hotel_2007.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Georgia_Tech_Hotel_and_Conference_Center.jpg/1280px-Georgia_Tech_Hotel_and_Conference_Center.jpg | 2007 | Hotel from the NE corner of 5th & Spring in sun: Spring facade, bands, pergola, lantern lettering, blade sign, signal mast | Hotel massing and features; brick sample |
| c02 | c02_hotel_2019.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Georgia_Tech_Hotel_and_Conference_Center%2C_Technology_Square.jpg/960px-Georgia_Tech_Hotel_and_Conference_Center%2C_Technology_Square.jpg | 2019 | Lantern corner, overcast; navy awnings; white top floor | Awnings navy (not cream) |
| c03 | c03_tsrb_2006.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Technology-Square-RB.jpg/1280px-Technology-Square-RB.jpg | 2006 | TSRB from above: brick and glass wings, "85" pier, bank roof sign, street trees, banners, walkway canopy | TSRB massing, 6-tier reading, colours |
| c04 | c04_5th_side_2008.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Technology_Square_6260c.jpg/1280px-Technology_Square_6260c.jpg | 2008 | East along 5th from the bridge end: GLC sail and wedge top, brick, awning, café tables, pylon, Biltmore neon | GLC form and storey reading |
| c05 | c05_com_nw_corner_2008.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/College_of_Management_%28NW_corner%29_6256c.jpg/1280px-College_of_Management_%28NW_corner%29_6256c.jpg | 2008 | B&N corner lantern, lettering, 5 storeys, pergola, green awnings, Biltmore sign, BofA spire | B&N/Scheller 5th wing; awning colour |
| c06 | c06_com_wpeachtree_2008.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/GT_College_of_Management_6392c.jpg/1280px-GT_College_of_Management_6392c.jpg | 2008 | Scheller glass east face from W Peachtree | East facade reading |
| c07 | c07_5th_bridge_north_2007.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/North_5th_Street_Bridge_Georgia_Tech.jpg/1280px-North_5th_Street_Bridge_Georgia_Tech.jpg | 2007 | Bridge north side in sun: lawn, curved planter, terraced ribbed walls, iron fence, "EMERGENCY" pole, brick walk | North-side layout; precast and lawn colours |
| c08 | c08_signage_2007.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Tech_Square_Signage_Georgia_Tech.jpg/960px-Tech_Square_Signage_Georgia_Tech.jpg | 2007 | Gold wayfinding pylon with navy arrows, navy building-list panel, wordmark at the base, brick sidewalk, street trees | Wayfinding colours and content |
| c09 | c09_techsquare_2014.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/Technology_Square_-_Georgia_Institute_of_Technology_-_DSC00814.JPG/960px-Technology_Square_-_Georgia_Institute_of_Technology_-_DSC00814.JPG | 2014 | Centergy One from the south, elevated: piers, slot, parasols, glass slab, low wing with green awnings, plaza paving | Centergy massing and colours |
| c10 | c10_atltechsquare1_2005.jpg | https://upload.wikimedia.org/wikipedia/commons/1/19/Atltechsquare1.jpg | 2005 | Stainless Tech Square sign at night | Sign is lit at night |
| c11 | c11_atltechsquare2_2005.jpg | https://upload.wikimedia.org/wikipedia/commons/a/a9/Atltechsquare2.jpg | 2005 | Corner lanterns glowing at night | Night look of the lanterns |
| c12 | c12_accenture_2019.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Accenture%2C_Georgia_Tech.jpg/960px-Accenture%2C_Georgia_Tech.jpg | 2019 | Centergy with an "accenture" sign at the top | Rooftop tenant sign |
| c13 | c13_techsquarelabs_2019.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/Tech_Square_Labs.jpg/1280px-Tech_Square_Labs.jpg | 2019 | Tech Square Labs building, 859 Spring | Raised the 859 Spring identity question |
| c14 | c14_hotel_deck_2007.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Georiga_Tech_Conference_Center_Parking_Deck.jpg/1280px-Georiga_Tech_Conference_Center_Parking_Deck.jpg | 2007 | Hotel motor court: white curved truss canopy, brick court, bollards, flagpoles, louvered deck, "770 Spring" | Motor court and canopy |
| c15 | c15_deca_bus_2026.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/DECA_conference_shuttle_bus%2C_Atlanta_2026.jpg/1280px-DECA_conference_shuttle_bus%2C_Atlanta_2026.jpg | 2026 | Shuttle bus at the B&N corner; Spring St sign; green bike paint; Biltmore | Confirmed the 2026 corner and bike paint |
| c16 | c16_mgmt_courtyard_2008.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Management_courtyard_%28first_Chihuly_installation%29_6241.jpg/1280px-Management_courtyard_%28first_Chihuly_installation%29_6241.jpg | 2008 | Scheller courtyard from above: pale golden-yellow walls, big glass wall, red brick paving, trees, café tables | Courtyard colours |
| c17 | c17_com_eastwing_2005.jpg | https://upload.wikimedia.org/wikipedia/commons/c/c8/Georgia_Tech_College_of_Management_East_Wing.jpg | 2005 | Atrium interior | Nothing for the exterior |
| c18 | c18_school_mgmt_2011.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Georgia_Tech_School_of_Management.JPG/1280px-Georgia_Tech_School_of_Management.JPG | 2011 | Lawn, stainless wedge sign, glass atrium under the white cantilever, umbrellas, green benches, shepherd's-crook lamp | Lawn and sign layout; glass and lawn colours |
| c19 | c19_marble_slab_2007.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Tech_Square_Marble_Slab.jpg/960px-Tech_Square_Marble_Slab.jpg | 2007 | Storefront with green awning | Storefront detail |
| c20 | c20_trolley_2007.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Tech_Trolley_Georgia_Tech.jpg/1280px-Tech_Trolley_Georgia_Tech.jpg | 2007 | Tech Trolley, old gold and white | Trolley look |
| c21 | c21_atlanta_2012.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Atlanta_%288216218404%29.jpg/1280px-Atlanta_%288216218404%29.jpg | 2012 | W Peachtree with the "828 West Peachtree" building at the NE corner, Renaissance, green bike lane | Pre-Phase III state of the NE corner |
| c22 | c22_flexcar_2007.jpg | https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Flexcars_in_Atlanta_GA_-_overhead_view.jpg/1280px-Flexcars_in_Atlanta_GA_-_overhead_view.jpg | 2007 | Overhead view of the NE-corner surface lot (plan only) | NE corner was a lot in 2007 |
| s01 | s01_bridge_wide1.jpg | https://smallwood-us.com/wp-content/uploads/2026/01/fifth_street_pedestrian_bridge_wide1.jpg | n/a | Bridge south walk at golden hour: trellis, lawn, TSRB with RBC Centura sign, GLC sail | Trellis form; lawn strip |
| s02 | s02_bridge_srss2.jpg | https://smallwood-us.com/wp-content/uploads/2026/01/fifth_street_bridge_atlanta_landscape_architecture_by_srss_2_h-1.jpg | n/a | Game-day crowd under the trellis | Trellis is the main shaded walk |
| s03 | s03_bridge_land2.jpg | https://smallwood-us.com/wp-content/uploads/2026/01/fifth_street_pedestrian_bridge_-_landscape2-1.jpg | n/a | Homecoming tents on the north lawn; TSRB and Centergy behind | North-lawn use |
| s04 | s04_bridge_land3.jpg | https://smallwood-us.com/wp-content/uploads/2026/01/fifth_street_pedestrian_bridge_-_landscape3-1.jpg | n/a | Sidewalk and lamps looking west | Lamp types |
| s05 | s05_bridge_land4.jpg | https://smallwood-us.com/wp-content/uploads/2026/01/fifth_street_pedestrian_bridge_-_landscape4-1.jpg | n/a | Trellis vines with yellow flowers | Trellis greenery |
| s06 | s06_bridge_land6.jpg | https://smallwood-us.com/wp-content/uploads/2026/01/fifth_street_pedestrian_bridge_-_landscape6-1.jpg | n/a | North-lawn tents; emergency pole | North-lawn use; emergency pole |
| s07 | s07_bridge_vertical.jpg | https://smallwood-us.com/wp-content/uploads/2026/01/fifth_street_pedestrian_bridge_vertical-2.jpg | n/a | GLC sail and trellis | Confirmed the blade top |
| s08 | s08_centergy_thumb.jpg | https://smallwood-us.com/wp-content/uploads/2026/01/centergy_at_technology_thumbnail-700x700-1.jpg | n/a | Centergy complex and plaza | Plaza layout |
| t_N6 | t_N6.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N6_medium.jpg | n/a | Frit-glass detail and hotel pergola | Dot-frit and fins |
| t_N20 | t_N20.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N20_medium.jpg | n/a | EDB on Spring St in sun | EDB massing and colours |
| t_N31 | t_N31.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N31_medium.jpg | n/a | GLC sail at dusk; Biltmore neon | Night look |
| t_N36 | t_N36.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N36_medium.jpg | n/a | Hotel motor-court canopy | Curved truss confirmed |
| t_N64 | t_N64.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N64_medium.jpg | n/a | Stainless sign close-up: GT name with seal on one face; "Tech[nology] Square" on the other; brick pavers | Sign lettering; stainless and paver colours |
| t_N74 | t_N74.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N74_medium.jpg | n/a | Scheller atrium interior | Nothing |
| t_N79 | t_N79.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N79_medium.jpg | n/a | Classroom interior | Nothing |
| t_N85 | t_N85.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N85_medium.jpg | n/a | Lounge interior | Nothing |
| t_N89 | t_N89.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N89_medium.jpg | n/a | Lounge interior | Nothing |
| t_N371 | t_N371.jpg | https://www.tvsdesign.com/wp-content/uploads/2026/11/0KK63_000_N371_medium.jpg | n/a | Hotel corner at dusk; wayfinding pylon; "DIAGONAL CROSSING OK" sign | Scramble crossing; night corner |
| m01 | m01_university_house.jpg | https://img.ctykit.com/cdn/ga-midtown/images/tr:w-1200/university-house.jpg | n/a | University House in sun: grey, white and charcoal tower, mustard bands, podium deck, amenity deck | Host-building look and colours |
| tb01 | tb01_locpage.jpg | http://a.mktgcdn.com/p/tMAz1k_gZPvyYqRyOlpOplOEX7UE3Mj4uU7yvpteTCA/400x293.jpg | n/a | Generic Taco Bell careers image, not this store | Nothing (rejected) |
| tb02 | tb02_whatnow_2016.png | https://whatnow.com/wp-content/uploads/2016/05/Taco-Bell-Cantina-University-House-Midtown-Atlanta.png | 2016 | University House with a Cantina logo overlay | Confirmed the building and the Cantina announcement |
| tb03 | tb03_midtown_alliance.jpg | https://img.ctykit.com/cdn/ga-midtown/images/tr:w-1200/taco-bell-midtown.jpg | n/a | The actual storefront: soffit, LED strip, letters, bell, steps | Storefront look and colours |

**Text sources used:**
- Wikipedia, "Technology Square (Atlanta)".
- GT Real Estate, Tech Square pages.
- tvsdesign project page (https://www.tvsdesign.com/projects/project-detail/technology-square/).
- CRSI project profile.
- Smallwood project pages: Centergy at Technology Square, and Fifth Street Pedestrian Bridge (https://smallwood-us.com/projects/fifth-street-pedestrian-bridge/).
- GT News, "Tech Square Celebrates a Decade".
- *Aspire*, Winter 2008 (Fifth Street bridge), and *Roads & Bridges*.
- Midtown Alliance listings for University House and Taco Bell.
- Taco Bell store locator page.
- 2016 coverage of the Cantina: Eater Atlanta, WhatNow Atlanta, AJC, Patch.
- 2018 coverage of the Student Center Taco Bell send-off: UPI (7 May 2018), Fox, Bustle, The Takeout, GMA, Brobible.
- GT Police alert, 15 July 2024.
- OSM via `data/raw/osm_core.json` and Nominatim (8 requests in total).
