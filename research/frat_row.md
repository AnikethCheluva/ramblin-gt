# Frat row: the Georgia Tech Greek Sector

Reference research for RAMBLIN' landmark 17, "Frat row, every fraternity house, with Greek letters". The user asked
to "add frat row and all the frats". Slug `frat_row`. Researched 2026-12-02. Reference only, no code.

Contents: Conventions · Summary · Extent and clusters · Streets and street character · House tables · one section per
house (30 fraternities, then 8 sororities and Alpha Delta Chi) · Other buildings in the sector · Night · Traditions and
events · Build notes · Data notes · Photo log · Sources · Inferred (global) · Open questions.

## Conventions

- **Local coordinates** (metres): `x = (lon + 84.39733) * 92530.6`, `z = -(lat - 33.77466) * 110574`. +x is east, +z is
  south, and the origin is the centre of Tech Green. Inverse: `lat = 33.77466 - z/110574`, `lon = -84.39733 + x/92530.6`.
- **Footprints** are the OpenStreetMap outlines in `data/raw/osm_core.json`. Most carry Georgia Tech CGIS tags such as
  `gatech:BLDG_NUM` ("GT bldg" below). *Area* is the polygon area. *MBR* is the minimum bounding rectangle, long side x
  short side, with the long axis given as a compass bearing.
- **Faces** is the compass bearing from the footprint centroid to the nearest point of the address street's centreline.
  It was checked against every photo that shows a front. *Setback* is centroid to street centreline, not wall to kerb.
- **Heights.** No measured height exists for any Greek house. OSM has `building:levels=2` only for Phi Delt and Pike.
  `data/world.json` holds procedural defaults (about 11-14 m; 7.2 m for Pike and Phi Delt). Every height below is
  **inferred**: from the storey count in a photo (about 3.4 m per storey plus the roof), or a default where there is no
  photo.
- **Colours** are by-eye samples from sunlit areas of the photos, nudged slightly cleaner and more saturated than the
  photo. Where only one sample was taken, the 2nd and 3rd values are *derived* shade (x0.84) and light (+14 % toward
  white) variants and are marked "derived".
- **Viewpoints** are at ground level with eye height 1.7 m. V1 for every house is computed: 8 m beyond the address
  street's centreline, on the line from the house centroid, so it stands on the far sidewalk. No viewpoint falls inside a
  building outline. Other viewpoints are Commons photo geotags, or are estimated from a photo's composition (marked).
- **Inferred** marks anything with no photo or written source. Only the photos listed in "Photo log" were opened.
  Satellite imagery was not used for appearance.
- **Chapter names and founding years** come from GT Fraternity & Sorority Life (FSL) and the Wikipedia list of GT
  chapters. They were not cross-checked chapter by chapter.
- **Photos** are thumbnails (1280 px or smaller) kept outside the project (folder in "Photo log"). They are reference
  only. None may be copied into the game as a texture.

## Summary

- **"Frat row" is not an official name.** Georgia Tech calls the area the **Greek Sector** (FSL "Greek Sector Map"
  page). An FSL facilities document calls it the **Greek & Religious Neighborhood**. Wikipedia: "East Campus houses all
  of the fraternities and sororities", generally on or near Fifth Street, Ferst, Fowler Street or Techwood Drive.
- **39 houses.** FSL: 39 houses in the Greek Sector for 53 chapters, on a mix of private land and Board of Regents land.
  OSM has exactly 39 named Greek houses: **30 fraternity (IFC) houses**, **8 sorority (CPC) houses** and **Alpha Delta
  Chi** (a Christian sorority, associate CPC member). The other chapters have no house, so there is nothing to model
  for them.
- **Where.** One compact block on the east side of campus, about 370 m east-west by 440 m north-south:
  - South: Bobby Dodd Way and the north end of Bobby Dodd Stadium.
  - North: 6th St.
  - West: Fowler St, with short spurs west along 4th St and Ferst Dr.
  - East: Techwood Dr, with the Downtown Connector just beyond.
  - Inside: 4th St, 5th St and Brittain Dr.
  - Centre about **33.7760, -84.3934** (x 360, z -150). Footprint bounds lat 33.77403-33.77801, lon -84.39542 to
    -84.39146 (x 177 to 543, z -370 to +70).
- **Look.** Mostly 2-3 storey red-brick Revival houses (Georgian, Greek Revival, Collegiate Tudor). They sit raised on
  lawns behind granite or brick retaining walls, with white columns, porticos or porches, dark hipped or gabled roofs,
  and big Greek letters on the front. The exceptions make the row readable: Sigma Chi's round brick rotunda, Delta Sig's
  flat-roofed mid-century box, AEPi's buff-brick and glass 2018 building, Pi Kapp's off-white stucco temple, Alpha
  Delta Chi's grey Cape Cod, FIJI's stucco top floor and round tower.
- **The middle is a parking deck.** Peters Parking Deck (GT bldg 8) fills the block between Fowler and Brittain south of
  4th St. Fowler's four oldest houses face it from the west and the three Brittain sorority houses face it from the
  east.
- **Photos.** 19 of the 39 houses have an exterior photo. The other 20 are described from OSM plus "inferred".

## Extent and clusters

| Cluster | Street segment | Houses (address; side of street) | Faces | Character |
|---|---|---|---|---|
| Fowler Row | Fowler St, Bobby Dodd Way to 4th St | Chi Phi 720, Phi Delt 734, Sigma Nu 750, Beta 764 (west side) | E (75-77°) | Oldest-looking stretch: Tudor and Georgian Revival, slate roofs, granite walls and steps, big oaks. Peters Parking Deck across the street. |
| Fourth Street West | 4th St at and west of the Fowler jog | ATO 205, SAE 221, Delts 227 (north side) | S (157-172°) | ATO's four Tudor gables, SAE's white temple front, chain fences, magnolias |
| Fourth Street East | 4th St curve, Fowler to Techwood | North: Delta Sig 165, Phi Kappa Tau 175. South: Chi Psi 150, Alpha Delta Chi 162, Catholic Center 172 | SSW / NE | Mixed: mid-century Delta Sig, Tudor PKT, small Cape Cod ADChi |
| Techwood Row | Techwood Dr, Bobby Dodd Way to 6th St | East (odd): Theta Xi 777, Phi Kappa Sigma 783, KA 801, PSK 825, Psi U 831, AXiD 847. West (even): AEPi 714, Sigma Chi 770, LXA 782, Theta Chi 840 | W / E | Longest continuous run of houses, the closest thing to a classic "row". Utility poles and wires. Sigma Chi's rotunda marks the 4th St corner. |
| Fifth Street Row | 5th St, Fowler to Techwood (Theta just east) | North (odd): ZTA 189, AGD 177, Alpha Sigma Phi 171, TKE 159, Theta 129. South (even): SigEp 190, Delta Chi 176, DU 154 (Grace House 182) | S / N | Busiest street: 3 lanes, leads east over the Fifth Street Bridge to Tech Square. SigEp's porch, Delta Chi's columns. |
| Ferst Drive | Ferst Dr west of Fowler (5th St's continuation) | South side: Pi Kapp 220, Phi Mu 240, Pike 260. Phi Kappa Theta 800 Fowler at the corner | N; Phi Kappa Theta E | Three temple fronts in a row: stucco Ionic, Tuscan with balcony, fluted Ionic |
| North end | Fowler/6th corner and 6th St | FIJI 841 Fowler (faces W); Kappa Sigma 182 6th, ZBT 160 6th (face N) | W / N | The newest large houses (FIJI, Kappa Sigma) |
| Brittain Drive | Brittain Dr, one-way south from 4th St to Bobby Dodd Way | East side: AXO 735/741, ADPi 729, Alpha Phi 713 | W | Sorority stretch facing the parking deck. GT double-lantern lamp posts. |

## Streets and street character

### Geometry (local x, z of OSM centrelines)

- **Fowler St NW.** South part runs north-north-west from Bobby Dodd Way (333, 83) through (327.7, 51), (312.8, -10) and
  (294.3, -81) to 4th St at (281.1, -134.7). It jogs east along 4th St. The north part runs due north at x 341-344
  from 4th St (340.6, -140) through 5th St/Ferst Dr (341.9, -250.9) to 6th St (343.6, -389). Street parking (OSM).
- **Techwood Dr NW.** x 494-496 from Bobby Dodd Way (494.6, 83) to 4th St (495, -83). It then bends slightly west:
  (494, -131), (488.9, -180), 5th St (483.8, -247.8), 6th St (486, -385.7). OSM: tertiary, 2 lanes, 25 mph, parallel
  parking.
- **4th St NW.** Leaves Techwood near (495, -83) and (465.8, -71.5), curves north-west through (443.5, -95), (424, -111)
  and (413.6, -117), then runs west through (310, -139.5) to Fowler (281, -134.7) and on past ATO, SAE and Delts. OSM
  maps a short one-way pair where it meets Techwood.
- **5th St NW.** z -245 to -251 from Fowler east to Techwood, then on to the Fifth Street Bridge over the Connector
  (x 575-636). OSM: tertiary, 3 lanes, 25 mph. West of Fowler it continues as **Ferst Dr NW**: (280, -251.8),
  (205.8, -254), (174, -276).
- **6th St NW.** z -385 to -389, x 343-536.
- **Brittain Dr NW.** One-way southbound: (372.8, -134) at 4th St, (381.9, -92), (390.5, -45), (391, -13.5),
  (393.5, 7), (398.6, 26), (412.6, 66), (413.9, 83.7) at Bobby Dodd Way. Parallel parking (OSM).
- **Bobby Dodd Way NW.** z 82-84, x 171-617, along the stadium's north edge.
- **Downtown Connector** (I-75/85). x 575-636, the eastern edge.

### What the streets look like (from the photos in "Photo log")

- **Roadway:** two-lane asphalt `#4A4B4D` with double yellow centre lines `#E2B634` (Techwood, Ferst). Parallel
  parking on both sides.
- **Sidewalks:** concrete `#C9C4B8`. Newer stretches have a red-brick paver band `#A4513F` along the kerb (Techwood by
  the BCM site, Delta Chi, Pike, FIJI, Kappa Sigma). Granite kerbs `#9E9B94` (Brittain).
- **Lawns and stairs:** houses sit 1-3 m above the sidewalk on sloping lawns, reached by long straight stairs with black
  pipe rails.
- **Retaining walls:** rough granite blocks `#B4B0A6` (Beta, PKT, FIJI); brick with cast-stone caps and black scroll
  railing (Theta Xi); stone with flower beds (Chi Phi); stacked railroad ties (Delta Sig).
- **Fences and walls:** black post-and-chain lawn fences (ATO, SAE). Low brick monument walls with the chapter name
  (Kappa Sigma).
- **Lighting:** wooden utility poles `#6B5A48` with transformers, overhead wires and cobra-head street lights on
  Techwood, 4th and 5th. GT black double-lantern posts `#1C1E20` on Brittain. Single black lantern posts at the newer
  houses (Kappa Sigma, FIJI, Phi Mu, Pi Kapp, Theta).
- **Street furniture:**
  - Green street-name blades (FOURTH, TECHWOOD, FOWLER ST), stop signs and hydrants.
  - A round concrete planter island at 4th/Techwood.
  - "PERMIT" parking signs and in-street pedestrian-crossing signs (6th St).
  - A bike-share dock near SigEp.
- **Trees:** big oaks in front lawns (Beta), magnolias (SAE, ADChi), maples with fall colour (Fowler/4th), hedges and
  flower beds. Crape myrtles are inferred.
- **Flags:** US flags on poles (ATO, Beta, Delta Sig) and chapter flags (SigEp, SAE).
- **Long views:**
  - Midtown and Downtown towers to the east and south-east: Bank of America Plaza's gold spire from Ferst and 5th,
    Truist Plaza from Brittain.
  - The stadium's light towers and upper deck to the south.

## House tables

Letters as used on the houses. "Photo": yes = exterior photo opened; glimpse = seen only at the edge of another photo.

### Fraternities (IFC), 30 houses

| Chapter (GT chapter, year) | Letters | Address | OSM | Lat, lon | x, z | Area m²; MBR m | Faces | Look | Photo |
|---|---|---|---|---|---|---|---|---|---|
| Alpha Epsilon Pi (Zeta, 1920) | ΑΕΠ | 714 Techwood Dr | way/42706799 | 33.774149, -84.392281 | 467.2, 56.5 | 505; 28.7x20.4 | E 91° | 3-storey contemporary, buff brick, glass corner bay (2018) | yes |
| Alpha Sigma Phi (Zeta Eta, 2012) | ΑΣΦ | 171 5th St | way/42725972 | 33.777131, -84.392849 | 414.6, -273.2 | 141; 13.9x13.9 | S 181° | smallest house in the sector | no |
| Alpha Tau Omega (Beta Iota, 1888) | ΑΤΩ | 205 4th St | way/42706611 | 33.776273, -84.394133 | 295.8, -178.4 | 352; 27.5x17.7 | S 172° | 2½-storey Tudor, 4 front gables, slate | yes |
| Beta Theta Pi (Gamma Eta) | ΒΘΠ | 764 Fowler St | way/42706636 | 33.775497, -84.39451 | 260.9, -92.6 | 537; 37.6x20.0 | E 77° | 3-storey Georgian, 2-column giant portico, blue shutters | yes |
| Chi Phi (Omega, 1904) | ΧΦ | 720 Fowler St | way/42706669 | 33.774366, -84.394154 | 293.9, 32.6 | 366; 24.1x21.9 | E 76° | 1929 Tudor/Colonial Revival, slate, 3 dormers, National Register | yes |
| Chi Psi (Iota Delta, 1923) | ΧΨ | 150 4th St | way/42706815 | 33.775182, -84.39249 | 447.8, -57.7 | 425; 32.5x14.1 | NE 46° | 2-storey brick, white oculus gable, half-round sunroom | yes |
| Delta Chi (1991) | ΔΧ | 176 5th St | way/42725945 | 33.776661, -84.392883 | 411.5, -221.3 | 666; 31.9x27.0 | N 1° | 2½-storey Colonial Revival, 4 Tuscan columns, side porches | yes |
| Delta Sigma Phi (Alpha Gamma) | ΔΣΦ | 165 4th St | relation/302113 | 33.775865, -84.392522 | 444.9, -133.2 | 509; 22.7x22.5 | SSW 216° | mid-century, flat roof, cream stucco band, brick piers | yes (c. 2010) |
| Delta Tau Delta (Gamma Psi, 1921) | ΔΤΔ | 227 4th St | way/42830020 | 33.775962, -84.394804 | 233.7, -144.0 | 338; 25.3x20.9 | SSE 157° | no photo | no |
| Delta Upsilon (1957) | ΔΥ | 154 5th St | way/42725899 | 33.776707, -84.392317 | 463.9, -226.4 | 473; 27.1x26.9 | N 1° | no photo | no |
| Kappa Alpha Order (Alpha Sigma, 1899) | ΚΑ | 801 Techwood Dr | way/42725860 | 33.776525, -84.391728 | 518.3, -206.3 | 837; 37.9x31.0 | W 263° | largest footprint in the sector | no |
| Kappa Sigma (Alpha Tau, 1895) | ΚΣ | 182 6th St | way/42726152 | 33.777901, -84.393238 | 378.6, -358.4 | 721; 42.3x19.6 | N 1° | 3-storey Collegiate Tudor, end gables, stone arcade | yes |
| Lambda Chi Alpha (1942; rechartered 2024) | ΛΧΑ | 782 (or 792) Techwood Dr | way/42706787 | 33.776227, -84.392385 | 457.6, -173.2 | 634; 29.1x27.5 | E 84° | "Georgian mansion" retrofit (contractor's words) | interiors only |
| Phi Delta Theta (Georgia Delta, 1902) | ΦΔΘ | 734 Fowler St | way/42706665 | 33.774636, -84.394208 | 288.9, 2.6 | 545; 29.9x25.0 | E 76° | 2 storeys (OSM) | no |
| Phi Gamma Delta "FIJI" (Gamma Tau, 1921) | ΦΓΔ | 841 Fowler St | way/42726143 | 33.777634, -84.39323 | 379.4, -328.9 | 773; 28.7x27.7 | W 271° | 3 storeys, brick with stucco top floor, white column bay, round tower | yes |
| Phi Kappa Sigma (Alpha Nu, 1904) | ΦΚΣ | 783 Techwood Dr | way/42706781 | 33.776121, -84.391681 | 522.7, -161.6 | 366; 25.8x19.7 | W 264° | brick (glimpse) | glimpse |
| Phi Kappa Tau (Alpha Rho) | ΦΚΤ | 175 4th St | way/42706786 | 33.776092, -84.392954 | 405.0, -158.3 | 544; 31.1x21.5 | SSW 202° | 3-storey Collegiate Tudor, salmon brick, oriel, big chimney | yes |
| Phi Kappa Theta (Gamma Tau, 1969) | ΦΚΘ | 800 Fowler St | way/42706610 | 33.776646, -84.3939 | 317.3, -219.6 | 451; 27.8x23.7 | E 90° | no photo | no |
| Phi Sigma Kappa (Kappa Deuteron, 1923) | ΦΣΚ | 825 Techwood Dr | way/60980695 | 33.777143, -84.391903 | 502.2, -274.6 | 536; 27.8x22.8 | W 271° | no photo | no |
| Pi Kappa Alpha "Pike" (Alpha Delta, 1904) | ΠΚΑ | 260 Ferst Dr | way/42830320 | 33.776714, -84.395274 | 190.2, -227.2 | 640; 28.1x25.5 | NNE 24° | 2-storey Greek Revival, 4 fluted Ionic columns | yes |
| Pi Kappa Phi (Iota, 1913) | ΠΚΦ | 220 Ferst Dr | way/42706609 | 33.776672, -84.394298 | 280.5, -222.5 | 471; 32.2x23.4 | N 1° | off-white stucco Neoclassical, Ionic portico | yes |
| Psi Upsilon (Gamma Tau, 1970) | ΨΥ | 831 Techwood Dr | way/42726125 | 33.777556, -84.391819 | 510.0, -320.2 | 289; 28.3x10.9 | W 271° | narrow; no photo | no |
| Sigma Alpha Epsilon (Georgia Phi, 1890) | ΣΑΕ | 221 4th St | way/42830080 | 33.776058, -84.394526 | 259.4, -154.6 | 395; 24.5x21.6 | SSE 162° | 2-storey Greek Revival, white Ionic temple front | yes |
| Sigma Chi (Beta Psi, 1922) | ΣΧ | 770 Techwood Dr | way/42706784 | 33.775628, -84.392225 | 472.4, -107.1 | 504; 28.4x24.1 | E 88° | round brick rotunda with white columns, plus 3-storey wing | yes |
| Sigma Nu (Gamma Alpha, 1896) | ΣΝ | 750 Fowler St | way/42706662 | 33.775066, -84.394303 | 280.1, -44.8 | 708; 34.5x25.8 | E 75° | white columns (glimpse) | glimpse |
| Sigma Phi Epsilon (Georgia Alpha, 1907) | ΣΦΕ | 190 5th St | way/42725913 | 33.776638, -84.393314 | 371.6, -218.8 | 535; 26.9x22.1 | N 1° | 2-storey orange-red brick, big white porch, red doors | yes |
| Tau Kappa Epsilon (Beta Pi, 1948) | ΤΚΕ | 159 5th St | way/42726021 | 33.777166, -84.392376 | 458.4, -277.1 | 826; 38.1x27.4 | S 181° | no photo | no |
| Theta Chi (Alpha Nu, 1923) | ΘΧ | 840 Techwood Dr | way/42726049 | 33.777638, -84.392323 | 463.3, -329.3 | 610; 29.0x21.1 | E 91° | no photo | no |
| Theta Xi (Beta Alpha, 1951) | ΘΞ | 777 Techwood Dr | way/42706780 | 33.775865, -84.391671 | 523.7, -133.2 | 566; 31.8x23.5 | W 266° | Tudor, half-timbered gables (colour-tinted photo) | partial |
| Zeta Beta Tau (Xi) | ΖΒΤ | 160 6th St | way/42726048 | 33.777875, -84.39244 | 452.5, -355.6 | 621; 33.7x22.3 | N 1° | no photo | no |

### Sororities (CPC), 8 houses, plus Alpha Delta Chi

| Chapter (GT chapter, year) | Letters | Address | OSM | Lat, lon | x, z | Area m²; MBR m | Faces | Look | Photo |
|---|---|---|---|---|---|---|---|---|---|
| Alpha Chi Omega (Epsilon Phi, 1975) | ΑΧΩ | 735 Brittain Dr (OSM) / 741 (Engage) | way/42706816 | 33.774868, -84.392844 | 415.1, -23.0 | 532; 32.0x30.4 | W 269° | possibly a white house with a white portico (distant, unconfirmed) | distant |
| Alpha Delta Pi (Zeta Omicron, 1977) | ΑΔΠ | 729 Brittain Dr | way/42706808 | 33.774524, -84.392829 | 416.5, 15.0 | 461; 33.8x16.6 | W 256° | no photo | no |
| Alpha Gamma Delta (Gamma Phi, 1972) | ΑΓΔ | 177 5th St | way/42725969 | 33.777177, -84.393038 | 397.1, -278.3 | 541; 31.8x17.0 | S 181° | no photo | no |
| Alpha Phi (Iota Mu, 2008) | ΑΦ | 713 Brittain Dr | way/951519945 | 33.774151, -84.392723 | 426.3, 56.3 | 498; 33.6x17.5 | WSW 251° | no photo | no |
| Alpha Xi Delta (Gamma Eta, 1954) | ΑΞΔ | 847 Techwood Dr | way/42726110 | 33.777848, -84.391846 | 507.4, -352.5 | 511; 35.6x21.5 | W 271° | no photo | no |
| Kappa Alpha Theta (Theta Nu, 2016) | ΚΑΘ | 129 5th St | way/977375254 | 33.777142, -84.391623 | 528.1, -274.5 | 518; 34.9x17.8 | S 181° | 3-storey tumbled brick, arched arcade, steep hipped roof (2019) | yes |
| Phi Mu (Theta Zeta, 1989) | ΦΜ | 240 Ferst Dr | way/42830212 | 33.776721, -84.394785 | 235.5, -227.9 | 497; 30.3x28.2 | N 1° | 3-storey Georgian, 2-storey Tuscan portico | yes |
| Zeta Tau Alpha (Iota Theta, 1984) | ΖΤΑ | 189 5th St | way/42725968 | 33.777193, -84.393304 | 372.6, -280.1 | 412; 22.4x22.0 | S 181° | no photo | no |
| Alpha Delta Chi (Sigma, 2003; associate CPC) | ΑΔΧ | 162 4th St | way/42706814 | 33.775389, -84.39269 | 429.4, -80.7 | 153; 17.7x9.3 | NE 47° | 1½-storey grey Cape Cod, red shutters | yes |

### Chapters with no house

From the FSL "Chapters & Councils" and "Greek Sector Map" pages:

- **IFC:** Phi Kappa Psi (ΦΚΨ, Georgia Beta, 2000).
- **CPC:** Alpha Omega Epsilon (ΑΩΕ). Its Engage address is 351 Ferst Dr, a campus building.
- **NPHC (8):** ΑΦΑ, ΑΚΑ, ΚΑΨ, ΩΨΦ, ΔΣΘ, ΦΒΣ, ΖΦΒ, ΣΓΡ. FSL has a "Divine Nine Plaza" page; its location was not
  found.
- **Multicultural (MPC):** Delta Epsilon Psi, Delta Phi Lambda, Sigma Beta Rho, Sigma Sigma Rho, Lambda Theta Phi.
  Associate members: La Unidad Latina, Lambda Theta Alpha.
- The map page also lists Xi Kappa without a house. It lists 15 houseless chapters, not 53 - 39 = 14; the two pages
  were probably updated at different times.

## Alpha Epsilon Pi
- **Identity:**
  - Alpha Epsilon Pi ("AEPi"), Zeta chapter (1920). Letters ΑΕΠ.
  - 714 Techwood Dr NW, at the north-west corner of Techwood and Bobby Dodd Way, opposite the stadium's north end.
  - History: on this corner since 1956; a fire in 1973.
  - The current house was rebuilt and rededicated at Homecoming in October 2018. Architect: Warren Epstein & Associates
    (Atlanta Jewish Times).
  - OSM way/42706799, GT bldg 300. 33.774149, -84.392281; x 467.2, z 56.5.
- **Size:**
  - 505 m²; MBR 28.7 x 20.4 m, long axis north-south (the long side faces Techwood). About 12,500 sq ft, 40 beds plus
    an RA suite, dining for 80 (AJT).
  - 3 storeys (photo). Flat main roof about 11-12 m; the corner bay and parapet reach about 13 m (inferred).
- **Massing and roof:** 3-storey contemporary block with flat roofs and deep dark-bronze fascias. A full-height glazed
  corner bay with black horizontal louvres. A balcony.
- **Materials and colours:**
  - Buff brick `#E2CE9C` / derived `#BEAD83` / `#E6D5AA`.
  - Tan panels (EIFS look) `#CDB58C`.
  - Brown accents `#8A7158`.
  - Black frames and louvres `#1E2022`.
  - Fascia `#4A3E34`.
  - Glass dark (palette `#3E4F5C`, inferred).
- **Openings:** black-framed windows. The corner bay is glazed full height behind horizontal louvres. The entrance
  position was not seen.
- **Signature features (20-60 m):**
  1. Full-height glazed corner bay with black horizontal louvres.
  2. Buff brick and tan-panel block with a deep dark flat-roof fascia. It reads as modern among red-brick neighbours.
  3. White ΑΕΠ mounted vertically.
  4. Balcony.
  5. Corner site facing the stadium's north end.
  6. Homecoming display board on the lawn (seasonal; seen in the 2018 photo).
- **Viewpoints:**
  - V1 across Techwood: 33.774146, -84.391897 (x 502.7, z 56.8), eye 1.7 m, heading 271°. Front view; the camera spot
    of AJT photo 3 is unknown, so the match is inferred.
  - V2 on Bobby Dodd Way: 33.773846, -84.392283 (x 467.0, z 90.0), eye 1.7 m, heading 0°. Inferred; no photo.
- **Night:** no night photo. A lit glazed corner bay is inferred.
- **Photos viewed:**
  - https://static.timesofisrael.com/atlantajewishtimes/uploads/2018/10/NEWS_AEPi-Dedication_10-26-18-Photo-3.jpg —
    `AEPi_AJT_2018_photo3_1280.jpg` (downscaled from 3264 px).
    - Showed: the 2018 house — buff brick, tan panels, black glazed corner bay with louvres, vertical white ΑΕΠ, a
      balcony, a Homecoming board, and a red-brick neighbour at the left.
    - Changed: everything above. Without it, AEPi would have been modelled as red brick.
  - https://static.timesofisrael.com/atlantajewishtidev/uploads/2018/10/NEWS_AEPi-Dedication_10-26-18-Photo-1-1024x640.jpg
    — `AEPi_AJT_2018_photo1.jpg`.
    - Showed: the stadium's north side (Edge Center, steel upper deck) from AEPi's patio on game day.
    - Changed: confirms that the house and the stadium are in direct view of each other.
- **Inferred:** heights, rear massing, roof plan, which corner holds the glazed bay.
- **Open questions:** none that block modelling.

## Alpha Sigma Phi
- **Identity:**
  - Alpha Sigma Phi, Zeta Eta chapter (2012). Letters ΑΣΦ. 171 5th St NW (GT Engage).
  - OSM way/42725972. OSM wrongly copies Alpha Gamma Delta's `short_name` (ΑΓΔ) and GT bldg 333 onto this outline.
  - 33.777131, -84.392849; x 414.6, z -273.2.
- **Size:** 141 m²; MBR 13.9 x 13.9 m, the smallest Greek footprint in the sector. Height: no source; a house this small
  is probably 2 storeys, about 8-9 m (inferred).
- **Massing and roof:** no photo. Inferred: a small house-scale building with a pitched roof.
- **Materials and colours:** inferred: sector default kit (see "Build notes").
- **Openings:** unknown.
- **Signature features:** inferred only: small size between larger houses; ΑΣΦ letters.
- **Viewpoints:** V1 across 5th St: 33.776842, -84.392855 (x 414.1, z -241.2), eye 1.7 m, heading 1°. No photo.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Alpha Tau Omega
- **Identity:**
  - Alpha Tau Omega, Beta Iota chapter, chartered 18 September 1888: the first fraternity at Georgia Tech (FSL
    history). Letters ΑΤΩ.
  - 205 4th St NW. Build date and architect not found.
  - OSM way/42706611, GT bldg 302. 33.776273, -84.394133; x 295.8, z -178.4.
- **Size:** 352 m²; MBR 27.5 x 17.7 m, long axis 77°/257° (along 4th St). 2½ storeys (photo). Eaves about 7.5 m, ridge
  about 13 m (inferred).
- **Massing and roof:** a long block parallel to 4th St with a steep slate roof. Four steep front gables in a row along
  the façade, dormers and a chimney. A green steel fire-stair tower at the east end.
- **Materials and colours:**
  - Brick `#8E4A3B` / derived `#773E32` / `#9E6356`.
  - Trim `#D8D0BE`.
  - Variegated slate, two samples: `#6E7470` and `#7B7279` (purple-grey).
  - Stair tower `#2F4A3A`.
- **Openings:** arched stone entry. Window details were not recorded.
- **Signature features (20-60 m):**
  1. Four steep front gables in a row (the most distinctive roofline on 4th St).
  2. Dark ΑΤΩ on the central gable.
  3. Slate roof with dormers and a chimney.
  4. Arched stone entry.
  5. Green steel fire-stair tower at the east end.
  6. US flag.
  7. Black post-and-chain lawn fence.
- **Viewpoints:**
  - V1 across 4th St: 33.775839, -84.394059 (x 302.6, z -130.4), eye 1.7 m, heading 352°. The house is set back about
    40 m, so this view is about 48 m from the house. Front view, close to the Delso photo (inferred).
  - V2 at the Commons panoramio geotag: 33.775941, -84.393872 (x 320.0, z -141.6), eye 1.7 m, heading 327°. Matches
    `Alpha_Tau_Omega_-_panoramio.jpg`.
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Alpha_Tau_Omega,_Georgia_Tech_fraternity,_Atlanta,_USA.jpg (Diego Delso,
    2005-02-13) — `Alpha_Tau_Omega_Georgia_Tech_fraternity_Atlanta_USA.jpg`.
    - Showed: 4 gables, slate, dormers, chimney, letters, arched entry, flag, chain fence, fire stair.
    - Changed: set the massing and colours.
  - https://commons.wikimedia.org/wiki/File:Alpha_Tau_Omega_-_panoramio.jpg — `Alpha_Tau_Omega_-_panoramio.jpg`.
    - Showed: the same house about 5 years later, unchanged (dormers, 4 gables, chain fence).
    - Changed: confirmed the 2005 photo is still representative.
- **Inferred:** heights, rear.
- **Open questions:** both photos are 2005-2010. A current photo would confirm nothing has changed.

## Beta Theta Pi
- **Identity:** Beta Theta Pi, Gamma Eta chapter. Letters ΒΘΠ. 764 Fowler St NW. Build date and architect not found.
  OSM way/42706636, GT bldg 303. 33.775497, -84.39451; x 260.9, z -92.6.
- **Size:** 537 m²; MBR 37.6 x 20.0 m, long axis 162° (parallel to Fowler; the long side is the front). 3 storeys
  (photo). Eaves about 10 m, ridge about 13 m (inferred).
- **Massing and roof:**
  - Symmetric Georgian Revival with a grey shingle roof.
  - Central 3-storey block with a full-height portico of 2 square white columns.
  - Three roof dormers with Β, Θ and Π in their pediments.
  - Flanking gable-fronted wings with arched windows.
- **Materials and colours:**
  - Brick `#9A4B3B` / derived `#813F32` / `#A86456`.
  - White columns and trim `#F4F2EC`.
  - Slate-blue shutters `#4F6E86`.
  - Roof `#6A6D70`.
  - Keystones `#D9CDB4`.
- **Openings:** shuttered double-hung windows with keystone lintels. French doors under the portico. Brick steps.
  House number "764" on a column.
- **Signature features (20-60 m):**
  1. Full-height portico with 2 square white columns.
  2. Three dormers, each with one Greek letter (Β Θ Π) in its pediment.
  3. White ΒΘΠ under the portico.
  4. Slate-blue shutters on red brick.
  5. Gable-fronted wings with arched windows.
  6. Granite retaining wall and steps, a big oak, a US flag, lawn uplights.
- **Viewpoints:**
  - V1 across Fowler: 33.775575, -84.394114 (x 297.5, z -101.2), eye 1.7 m, heading 257°. Front view, close to the
    Delso photo (inferred).
  - V2 at the panoramio geotag: 33.775723, -84.394446 (x 266.9, z -117.5), eye 1.7 m, heading 193°. Matches
    `Beta_Theta_Phi_-_panoramio.jpg`: a side view down the row, with Sigma Nu's white columns beyond.
- **Night:** lawn uplights were seen (unlit). An uplit façade is inferred.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Beta_Theta_Pi,_Georgia_Tech_fraternity,_Atlanta,_USA.jpg (Delso, 2005) —
    `Beta_Theta_Pi_Georgia_Tech_fraternity_Atlanta_USA.jpg`.
    - Showed: the front.
    - Changed: set the portico, dormer letters, shutters and colours.
  - https://commons.wikimedia.org/wiki/File:Beta_Theta_Phi_-_panoramio.jpg — `Beta_Theta_Phi_-_panoramio.jpg`.
    - Showed: the side with columns and shutters, a big oak trunk, a granite wall and steps, a flag, lawn uplights,
      and the next house south with white columns.
    - Changed: added the street-level details and the Sigma Nu glimpse.
- **Inferred:** heights, rear.
- **Open questions:** none.

## Chi Phi
- **Identity:**
  - Chi Phi, Omega chapter (1904). Letters ΧΦ. 720 Fowler St NW.
  - Built June 1928 to fall 1929. Listed on the National Register of Historic Places on 17 June 1982 (ref 82002419).
    A rear extension and interior rebuild in 2017. Architect not found.
  - Lore (chapter history): the basement "Zebra Lounge" was a Prohibition-era speakeasy. The original spiral staircase
    survives. Half-court basketball.
  - OSM way/42706669, GT bldg 304. 33.774366, -84.394154; x 293.9, z 32.6.
- **Size:**
  - 366 m²; MBR 24.1 x 21.9 m, long axis 167° (the long side faces Fowler). The OSM outline may predate the 2017
    extension (inferred).
  - 2½ storeys on a raised basement (photo). Eaves about 7.5 m, ridge about 12.5 m, chimney tops about 14 m
    (inferred).
- **Massing and roof:**
  - A side-gabled main block parallel to Fowler with a steep slate roof (about 40-45°, inferred from the photo).
  - A central front-facing gable carrying the letters, 3 gabled dormers and 2 end chimneys.
  - A newer brick addition at the north end with an arched window.
- **Materials and colours:**
  - Brick, three samples (a varied blend): `#9C4A3A`, `#84392C`, `#A85A44`.
  - Slate `#5F6468`.
  - Cast-stone surrounds `#DCCFB2`.
  - White sash `#F2F1EC`.
  - Gold letters `#C9A54A`.
  - Stone retaining wall `#C8C3B8`.
  - Door wood `#A9733F`.
- **Openings:** white 6/6 double-hung windows in cast-stone surrounds. An arched wooden front door with "720". A long
  stair with black handrails up from the sidewalk.
- **Signature features (20-60 m):**
  1. Steep slate side-gabled roof with 3 dormers and 2 end chimneys.
  2. Central front gable with gold ΧΦ.
  3. Arched wooden door in a cast-stone surround.
  4. Long front stair with black rails over a stone retaining wall.
  5. Flower beds and hedges along the wall.
  6. Newer brick addition with an arched window at the north end.
- **Viewpoints:**
  - V1 across Fowler: 33.774443, -84.393771 (x 329.3, z 24.0), eye 1.7 m, heading 256°.
  - V2 at the Commons geotag: 33.774377, -84.393792 (x 327.4, z 31.3), eye 1.7 m, heading 268°. Matches
    `Chi_Phi_Fraternity_Georgia_Tech_Atlanta_20160717_1.jpg`.
- **Night:** no photo. An entry lantern is inferred.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Chi_Phi_Fraternity,_Georgia_Tech,_Atlanta_20160717_1.jpg (DXR,
    2016-07-17) — `Chi_Phi_Fraternity_Georgia_Tech_Atlanta_20160717_1.jpg`.
    - Showed: the full front.
    - Changed: set the roof, letters, colours and stair.
- **Inferred:** heights, roof pitch, the form of the 2017 extension.
- **Open questions:** none.

## Chi Psi
- **Identity:** Chi Psi, Iota Delta chapter (1923). Letters ΧΨ. 150 4th St NW. The current house looks 1990s-2000s
  (inferred from style). OSM way/42706815, GT bldg 305. 33.775182, -84.39249; x 447.8, z -57.7.
- **Size:** 425 m²; MBR 32.5 x 14.1 m (long and thin), long axis 138°. The long side faces north-east, toward 4th St and
  the 4th/Techwood corner. 2 storeys (photo). Ridge about 10.5 m (inferred).
- **Massing and roof:** a 2-storey block with a dark roof. A front-facing gable has white ΧΨ either side of a round
  oculus crest. A half-round, white-framed glazed sunroom has a curved white parapet.
- **Materials and colours:**
  - Brick `#A04A3A` / derived `#863E31` / `#AD6356`.
  - White trim `#F3F1EB`.
  - Roof `#3C3F45`.
  - Base course `#CDBFA6`.
- **Openings:** white frieze bands and cornice returns. A cast-stone arched entry with a wood door. Sunroom glazing.
- **Signature features (20-60 m):**
  1. White ΧΨ flanking a round oculus in the front gable.
  2. Half-round glazed sunroom with a curved white parapet.
  3. White frieze bands.
  4. Arched cast-stone entry.
  5. Stamped patio with picnic tables.
  6. Rivalry-week banners (seasonal).
- **Viewpoints:**
  - V1 from 4th St: 33.775373, -84.392252 (x 469.8, z -78.8), eye 1.7 m, heading 226°.
  - V2 at the panoramio geotag: 33.77521, -84.392284 (x 466.9, z -60.8), eye 1.7 m, heading 261°. Matches
    `Chi_Psi_on_Rivalry_weekend_-_panoramio.jpg`.
  - V3 at the panoramio geotag: 33.775281, -84.39237 (x 459.0, z -68.7), eye 1.7 m, heading 225-250°. Matches
    `Chi_Psi_house_on_Rivalry_weekend_-_panoramio.jpg`.
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Chi_Psi_(on_Rivalry_weekend)_-_panoramio.jpg —
    `Chi_Psi_on_Rivalry_weekend_-_panoramio.jpg`.
  - https://commons.wikimedia.org/wiki/File:Chi_Psi_house_(on_Rivalry_weekend)_-_panoramio.jpg —
    `Chi_Psi_house_on_Rivalry_weekend_-_panoramio.jpg`.
  - Both showed the front, the sunroom, the patio and a long rivalry banner (GT chant; its last line is crude).
  - Both set the whole description and the rivalry-week dressing idea. Panoramio era, about 2010 (inferred).
- **Inferred:** date, heights, rear.
- **Open questions:** none.

## Delta Chi
- **Identity:** Delta Chi, Georgia Tech chapter (1991). Letters ΔΧ. 176 5th St NW, on Georgia Tech land. Build date and
  architect not found. OSM way/42725945, GT bldg 335. 33.776661, -84.392883; x 411.5, z -221.3.
- **Size:** 666 m²; MBR 31.9 x 27.0 m, long axis north-south. 2½ storeys on a raised basement (photo). Ridge about
  12-13 m (inferred).
- **Massing and roof:**
  - Colonial Revival.
  - A central portico with 4 round Tuscan columns and a frieze reading "DELTA CHI".
  - A front gable with white ΔΧ.
  - Wide side porches.
  - Roof colour not recorded.
- **Materials and colours:**
  - Brick `#A3513E` / derived `#894434` / `#B06959`.
  - White `#F5F5F2`.
  - Brick sidewalk band `#A4513F`.
  - Roof inferred, palette slate `#4B5157`.
- **Openings:** side porches with white Chinese-Chippendale railings and ceiling fans. Window details not recorded.
- **Signature features (20-60 m):**
  1. 4 white Tuscan columns under a "DELTA CHI" frieze.
  2. White ΔΧ in the gable.
  3. Wide side porches with Chinese-Chippendale rails.
  4. Raised basement and sloping lawn.
  5. Concrete sidewalk with a red-brick band.
- **Viewpoints:** V1 across 5th St: 33.776987, -84.392876 (x 412.1, z -257.3), eye 1.7 m, heading 181°. Close to the
  Commons photo (inferred).
- **Night:** no photo. Porch lights are inferred.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Delta_Chi_chapter_house_at_Georgia_Tech.jpg (2021-07-26) —
    `Delta_Chi_chapter_house_at_Georgia_Tech.jpg`.
    - Showed: the front and the porches.
    - Changed: set everything above.
- **Inferred:** heights, roof colour, rear.
- **Open questions:** none.

## Delta Sigma Phi
- **Identity:**
  - Delta Sigma Phi, Alpha Gamma chapter ("Delta Sig"). Letters ΔΣΦ.
  - Address 165 4th St NW (GT Engage, and "165" by the door in a photo); OSM says 163.
  - OSM relation/302113, GT bldg 307. 33.775865, -84.392522; x 444.9, z -133.2.
- **Size:** 509 m²; MBR 22.7 x 22.5 m (square). 2 storeys, flat roof at about 7.5 m (inferred).
- **Massing and roof:** a mid-century modern 2-storey box with a flat roof and a thin white fascia. An open carport at
  the right. Two tiers of railroad-tie retaining walls in front.
- **Materials and colours:**
  - Cream stucco band `#EDE3C8` / derived `#C7BFA8` / `#F0E7D0`.
  - Dark brick piers `#7A3A2E` / derived `#663127` / `#8D564B`.
  - Brown window frames `#5B3A2A`.
  - Bronze letters `#B08A55`.
- **Openings:** brown-framed ribbon windows in the stucco band. Recessed double wood doors with leaded sidelights.
  Bronze ΔΣΦ and "165" by the door.
- **Signature features (20-60 m):**
  1. Flat roof and a cream stucco band with ribbon windows: the only mid-century modern house on the row.
  2. Dark brick piers.
  3. Recessed wood double doors with leaded sidelights.
  4. Bronze ΔΣΦ.
  5. Railroad-tie terraces.
  6. Carport.
  7. US flag.
- **Viewpoints:**
  - V1 across 4th St: 33.775583, -84.392766 (x 422.3, z -102.1), eye 1.7 m, heading 36°.
  - V2 at the panoramio geotag: 33.775569, -84.392574 (x 440.1, z -100.5), eye 1.7 m, heading 8°. Matches
    `Delta_Sigma_Phi_-_panoramio_-_Idawriter.jpg`.
  - V3 at the panoramio geotag: 33.775652, -84.392622 (x 435.6, z -109.7), eye 1.7 m, heading 21°. Matches
    `Delta_Sigma_Phi_-_panoramio.jpg` (door detail).
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Delta_Sigma_Phi_-_panoramio_-_Idawriter.jpg —
    `Delta_Sigma_Phi_-_panoramio_-_Idawriter.jpg`.
    - Showed: the whole front, flag, utility pole and a "Permit ER51" sign.
    - Changed: set the massing and colours.
  - https://commons.wikimedia.org/wiki/File:Delta_Sigma_Phi_-_panoramio.jpg — `Delta_Sigma_Phi_-_panoramio.jpg`.
    - Showed: the door, sidelights, bronze letters, "165" and "To Hell with Georgia!" signs.
    - Changed: settled the address.
- **Inferred:** both photos are from about 2010 (Panoramio era). The current state is unverified.
- **Open questions:** is this mid-century house still standing as photographed?

## Delta Tau Delta
- **Identity:** Delta Tau Delta ("Delts"), Gamma Psi chapter (1921). Letters ΔΤΔ. 227 4th St NW (GT Engage). OSM
  way/42830020, GT bldg 308. 33.775962, -84.394804; x 233.7, z -144.0.
- **Size:** 338 m²; MBR 25.3 x 20.9 m, long axis 153° (the short side faces 4th St). Height: no source. 2-3 storeys and
  a ridge about 11-12 m are inferred.
- **Massing and roof:** no photo. Inferred: red-brick Revival house with a pitched dark roof, facing 4th St (157°,
  centroid setback 24 m).
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: ΔΤΔ letters on the front; front lawn to 4th St.
- **Viewpoints:** V1 across 4th St: 33.775694, -84.394671 (x 246.1, z -114.4), eye 1.7 m, heading 337°. No photo.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Delta Upsilon
- **Identity:**
  - Delta Upsilon ("DU"), Georgia Tech chapter (1957). Letters ΔΥ.
  - 154 5th St NW (OSM and GT Engage). An FSL list gives "801 Techwood", which is KA's address and probably an error.
  - OSM way/42725899, GT bldg 309. 33.776707, -84.392317; x 463.9, z -226.4. At the south-west corner of 5th and
    Techwood.
- **Size:** 473 m²; MBR 27.1 x 26.9 m. Height: no source. A ridge of about 11-12 m is inferred.
- **Massing and roof:** no photo. Inferred: sector default kit.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: corner site at 5th/Techwood; ΔΥ letters facing 5th St.
- **Viewpoints:** V1 across 5th St: 33.776977, -84.39231 (x 464.5, z -256.2), eye 1.7 m, heading 181°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Kappa Alpha Order
- **Identity:** Kappa Alpha Order, Alpha Sigma chapter (1899). Letters ΚΑ. 801 Techwood Dr NW (GT Engage), on the east
  side just south of 5th St. OSM way/42725860, GT bldg 310. 33.776525, -84.391728; x 518.3, z -206.3.
- **Size:** 837 m², the largest Greek footprint in the sector. MBR 37.9 x 31.0 m, long axis east-west (the 31 m side
  faces Techwood). Height: no source. 3 storeys and about 13 m are inferred from the footprint size.
- **Massing and roof:** no photo. Inferred: sector default kit, large.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: the biggest house on Techwood; ΚΑ letters.
- **Viewpoints:** V1 across Techwood: 33.776482, -84.392155 (x 478.8, z -201.5), eye 1.7 m, heading 83°.
- **Night:** inferred porch light.
- **Photos viewed:**
  - https://www.kappaalphaorder.org/wp-content/uploads/2011/08/Georgia_Tech-2-300x300.jpg — `KA_org_GT_300.jpg`.
    - Showed: a university logo only, not the house.
    - Changed: nothing.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Kappa Sigma
- **Identity:** Kappa Sigma, Alpha Tau chapter (1895). Letters ΚΣ. 182 6th St NW. Build date and architect not found;
  the style suggests the 2000s-2010s (inferred). OSM way/42726152, GT bldg 311. 33.777901, -84.393238; x 378.6,
  z -358.4.
- **Size:** 721 m²; MBR 42.3 x 19.6 m, long axis east-west, so the 42 m long façade faces north to 6th St. 3 storeys
  plus attic rooms in the end gables (photo). Eaves about 11 m, gable apex and ridge about 17 m (inferred).
- **Massing and roof:**
  - A long 3-storey block under a steep side-gabled roof.
  - A front-facing gable at each end; the west gable carries a round crest medallion.
  - Small white-railed balconies high in both end gables.
  - A central-right 3-arch cast-stone arcade at ground level carrying a brick balcony with black iron rail panels.
- **Materials and colours:**
  - Brick `#9C5040` / derived `#834336` / `#AA685B`.
  - Buff cast-stone bands and arches `#D6C7A6` / derived `#B4A78B` / `#DCCFB2`.
  - Roof `#4E5257`.
  - White window frames (`#F2F1EC`, inferred to match others).
- **Openings:** tall white-framed multi-pane windows, some with transoms, about 9 bays along the façade (counted). The
  3-arch arcade with the entrance behind it. Wide concrete steps with black rails up from the sidewalk.
- **Signature features (20-60 m):**
  1. Long steep grey roof between two brick end gables (reads as a college hall).
  2. 3-arch cast-stone arcade with a balcony above.
  3. Dark ΚΣ letters high on the façade, at the upper left.
  4. Round crest medallion in the west gable. Use a plain disc; do not copy the crest.
  5. Buff cast-stone string courses.
  6. Low brick monument wall reading "KAPPA SIGMA" beside the steps.
  7. White-painted boulder on the lawn.
  8. Black lamp post at the steps.
- **Viewpoints:**
  - V1 across 6th St: 33.778243, -84.393228 (x 379.5, z -396.2), eye 1.7 m, heading 181°. Front view.
  - V2 near the 6th/Fowler corner: about 33.77823, -84.39368 (x 338, z -395), eye 1.7 m, heading about 140°. Matches
    `Kappa_Sigma_Georgia_Tech.jpg`: an oblique view of the north façade, with FIJI's west front visible to the right.
    The position is estimated from the photo's composition.
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Kappa_Sigma,_Georgia_Tech.jpg (2019-12-14) — `Kappa_Sigma_Georgia_Tech.jpg`.
    Opened twice.
    - Showed: the north façade and everything listed above, bare winter trees, a stop sign and an in-street crossing
      sign. A "PERMIT" sign and a red-brick building behind a black iron fence at the far left (probably ZBT,
      inferred). FIJI at the right.
    - Changed: set the massing and colours. With the OSM outline, it fixes the front as north (6th St), not Fowler.
- **Inferred:** heights, rear (south) side.
- **Open questions:** none.

## Lambda Chi Alpha
- **Identity:**
  - Lambda Chi Alpha (began as Beta Kappa, 1927; Lambda Chi Alpha from 1942). Letters ΛΧΑ. Suspended February 2019,
    rechartered 2024.
  - Address: OSM says 782 Techwood Dr. GT FSL 2023-24 documents list "792 Techwood Dr." in its place.
  - Hodges & Hicks describe a full retrofit that turned a 1960s contemporary house into a Georgian-style mansion. No
    date found.
  - OSM way/42706787, GT bldg 312. 33.776227, -84.392385; x 457.6, z -173.2.
- **Size:** 634 m²; MBR 29.1 x 27.5 m. Height: no source. 2-3 storeys and about 12 m are inferred.
- **Massing and roof:** no exterior photo. Inferred from "Georgian": a symmetric red-brick block with a central entrance
  and a hipped roof.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** interior photos show tall round-top windows with white mullions on the ground floor. The exterior
  pattern is inferred to match.
- **Signature features:** inferred only: Georgian symmetry, tall round-top ground-floor windows, ΛΧΑ letters.
- **Viewpoints:** V1 across Techwood: 33.776264, -84.391956 (x 497.3, z -177.3), eye 1.7 m, heading 264°.
- **Night:** inferred porch light.
- **Photos viewed:**
  - https://www.hodgesandhicks.com/wp-content/uploads/2-71.jpg — `LXA_hh_2.jpg`.
    - Showed: an interior with tall round-top white-mullioned windows.
    - Changed: the window type only.
  - https://www.hodgesandhicks.com/wp-content/uploads/3-68.jpg — `LXA_hh_3.jpg`.
    - Showed: another interior with the same windows.
    - Changed: nothing new.
- **Inferred:** the whole exterior.
- **Open questions:** 782 or 792 Techwood? This only matters for a house-number sign.

## Phi Delta Theta
- **Identity:** Phi Delta Theta ("Phi Delt"), Georgia Delta chapter (1902). Letters ΦΔΘ. 734 Fowler St NW (OSM and a
  2014 IFC guide). OSM way/42706665 (`building:levels=2`), GT bldg 314. 33.774636, -84.394208; x 288.9, z 2.6.
- **Size:** 545 m²; MBR 29.9 x 25.0 m, long axis 168° (the long side faces Fowler). 2 storeys (OSM). A ridge of about
  11 m is inferred.
- **Massing and roof:** no photo. Inferred: a 2-storey red-brick house with a pitched roof, front to Fowler, between
  Chi Phi and Sigma Nu.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: ΦΔΘ letters facing Fowler and the parking deck.
- **Viewpoints:** V1 across Fowler: 33.774709, -84.393848 (x 322.2, z -5.4), eye 1.7 m, heading 256°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Phi Gamma Delta (FIJI)
- **Identity:**
  - Phi Gamma Delta ("FIJI"), Gamma Tau chapter (1921). Letters ΦΓΔ. 841 Fowler St NW.
  - New house: 3 storeys, 22,000 sq ft, 46 beds. General contractor Hodges & Hicks. Date not found.
  - OSM way/42726143, GT bldg 315. 33.777634, -84.39323; x 379.4, z -328.9.
  - "Fiji Lot", a surface car park (OSM way/43087831), lies east of the house.
- **Size:** 773 m²; MBR 28.7 x 27.7 m. 3 storeys (photo). Eaves about 10.5 m, highest point about 15 m (inferred).
- **Massing and roof:**
  - Brick lower two floors, beige stucco top floor, hipped roofs with deep eaves.
  - A 2-storey white columned balcony bay.
  - A round stucco tower.
  - A long raised terrace with dark rails on a rough granite-block retaining wall along Fowler.
- **Materials and colours:**
  - Brick `#A2533E` / derived `#884634` / `#AF6B59`.
  - Stucco `#D3BE9E` / derived `#B1A085` / `#D9C7AC`.
  - Trim `#F1ECE0`.
  - Roof `#6E6A66`.
  - Gutters `#4A3A30`.
  - Granite `#A9A59C`.
- **Openings:** white-framed windows. Detail not recorded beyond the column bay.
- **Signature features (20-60 m):**
  1. Two-tone walls: red brick base, beige stucco top floor under a hipped roof.
  2. 2-storey white columned balcony bay with ΦΓΔ on the balcony fascia.
  3. Round stucco tower.
  4. Raised terrace with dark rails on a granite wall.
  5. Brick-banded sidewalk and a lamp post.
- **Viewpoints:** V1 across Fowler: 33.777639, -84.393711 (x 334.9, z -329.4), eye 1.7 m, heading 91°. Close to
  `FIJI_hh_1.jpg`, which shows Kappa Sigma at the left (inferred).
- **Night:** no photo.
- **Photos viewed:**
  - https://www.hodgesandhicks.com/wp-content/uploads/1-76.jpg — `FIJI_hh_1.jpg`.
    - Showed: the west front as described, with Kappa Sigma at the left.
    - Changed: set everything above.
  - https://www.hodgesandhicks.com/wp-content/uploads/2-73.jpg — `FIJI_hh_2.jpg`.
    - Showed: an interior rotunda lobby with columns.
    - Changed: nothing exterior.
  - https://www.hodgesandhicks.com/wp-content/uploads/3-70.jpg — `FIJI_hh_3.jpg`.
    - Showed: an interior lounge.
    - Changed: nothing exterior.
- **Inferred:** heights, the north and east sides.
- **Open questions:** none.

## Phi Kappa Sigma
- **Identity:** Phi Kappa Sigma ("Skulls"), Alpha Nu chapter (1904). Letters ΦΚΣ. 783 Techwood Dr NW. OSM way/42706781,
  GT bldg 316. 33.776121, -84.391681; x 522.7, z -161.6. Beware: OSM's `gatech:BLDG_NAME` on Phi Sigma Kappa's outline
  also says "Phi Kappa Sigma".
- **Size:** 366 m²; MBR 25.8 x 19.7 m, long axis east-west (the 19.7 m end faces Techwood). Height: no source. A ridge
  of about 11-12 m is inferred.
- **Massing and roof:** not seen.
- **Materials and colours:** red brick (glimpse). Otherwise inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** brick wall with Greek letters beginning "ΦΚ" (glimpse); ΦΚΣ is the only "ΦΚ" chapter on the
  east side of Techwood.
- **Viewpoints:** V1 across Techwood: 33.776085, -84.392107 (x 483.3, z -157.5), eye 1.7 m, heading 84°.
- **Night:** inferred porch light.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Georgia_Tech,_Atlanta,_GA,_USA_-_panoramio.jpg —
    `Georgia_Tech_Atlanta_GA_USA_-_panoramio.jpg`.
    - Showed: "ΦΚ…" letters on a brick building at the right edge, looking north up Techwood.
    - Changed: confirmed red brick and letters on the front.
- **Inferred:** almost all appearance.
- **Open questions:** appearance unknown.

## Phi Kappa Tau
- **Identity:** Phi Kappa Tau, Alpha Rho chapter. Letters ΦΚΤ. Address 175 4th St NW (GT Engage); OSM says 171. OSM
  way/42706786, GT bldg 317. 33.776092, -84.392954; x 405.0, z -158.3.
- **Size:** 544 m²; MBR 31.1 x 21.5 m, long axis 21°/201° (the short side faces 4th St). 3 storeys (photo). Ridge about
  15 m, chimney about 17 m (inferred).
- **Massing and roof:** Collegiate Tudor. A steep roof with gabled dormers. A big chimney with a copper cap. A 2-storey
  glazed oriel. A balcony.
- **Materials and colours:**
  - Salmon-tan brick `#B88068` / derived `#9B6C57` / `#C2927D`.
  - Cast stone `#D9CDB6`.
  - Variegated slate-look roof, two samples: `#6C6670` and `#7A7E84`.
  - Granite `#B3B0A8`.
- **Openings:** a cast-stone arched entry with ΦΚΤ carved above. The 2-storey glazed oriel. A balcony.
- **Signature features (20-60 m):**
  1. Tall chimney with a copper cap.
  2. 2-storey glazed oriel.
  3. Arched cast-stone entry with carved ΦΚΤ.
  4. Granite rubble wall and a multi-flight granite stair.
  5. Steep variegated roof with gabled dormers.
  6. Crest plaque. Do not copy it.
- **Viewpoints:**
  - V1 from 4th St: 33.775744, -84.393122 (x 389.3, z -119.9), eye 1.7 m, heading 22°.
  - V2 at the panoramio geotag: 33.775774, -84.392952 (x 405.1, z -123.2), eye 1.7 m, heading 0°. Matches
    `Phi_Kappa_Tau_-_panoramio.jpg`.
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Phi_Kappa_Tau_-_panoramio.jpg — `Phi_Kappa_Tau_-_panoramio.jpg`.
    - Showed: the front as described, plus light towers in the distance (not identified).
    - Changed: set everything above.
- **Inferred:** heights, rear. About 2010 photo.
- **Open questions:** none.

## Phi Kappa Theta
- **Identity:** Phi Kappa Theta, Gamma Tau chapter (1969). Letters ΦΚΘ. 800 Fowler St NW, on Georgia Tech land, at the
  south-west corner of Fowler and 5th/Ferst. OSM way/42706610, GT bldg 318. 33.776646, -84.3939; x 317.3, z -219.6.
- **Size:** 451 m²; MBR 27.8 x 23.7 m, long axis north-south (the long side faces Fowler). Height: no source. A ridge of
  about 11-12 m is inferred.
- **Massing and roof:** no photo. Inferred: sector default kit.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: ΦΚΘ letters facing Fowler.
- **Viewpoints:** V1 across Fowler: 33.776644, -84.393552 (x 349.6, z -219.4), eye 1.7 m, heading 270°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Phi Sigma Kappa
- **Identity:** Phi Sigma Kappa, Kappa Deuteron chapter (1923). Letters ΦΣΚ. 825 Techwood Dr NW, at the north-east
  corner of 5th and Techwood. OSM way/60980695, GT bldg 319. Its `gatech:BLDG_NAME` wrongly reads "Phi Kappa Sigma".
  33.777143, -84.391903; x 502.2, z -274.6.
- **Size:** 536 m²; MBR 27.8 x 22.8 m, long axis north-south (the long side faces Techwood). Height: no source. A ridge
  of about 11-12 m is inferred.
- **Massing and roof:** no photo. Inferred: sector default kit.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: corner site at 5th/Techwood; ΦΣΚ letters.
- **Viewpoints:** V1 across Techwood: 33.777146, -84.392182 (x 476.3, z -274.9), eye 1.7 m, heading 91°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Pi Kappa Alpha (Pike)
- **Identity:**
  - Pi Kappa Alpha ("Pike"), Alpha Delta chapter (1904). Letters ΠΚΑ. On Georgia Tech land.
  - Address 260 Ferst Dr NW: the door number reads "260" in a crop of the photo. OSM gives 260 to Phi Mu, which is
    wrong.
  - The basketball court "The Court at Pi Kappa Alpha" (OSM way/42793718) belongs to it.
  - OSM way/42830320 (`building:levels=2`), GT bldg 320. 33.776714, -84.395274; x 190.2, z -227.2.
- **Size:** 640 m²; MBR 28.1 x 25.5 m. 2 storeys (OSM and photo). Eaves about 7.5 m, ridge or pediment apex about
  11 m (inferred).
- **Massing and roof:** Greek Revival. A full-height temple portico with 4 fluted Ionic columns. A pediment with a
  round louvred vent. ΠΚΑ on the frieze.
- **Materials and colours:**
  - Brick `#A04F3C` / derived `#864232` / `#AD6857`.
  - White `#F4F3EF`.
  - Roof `#3D4045`.
- **Openings:** a white door with a transom. French doors. Round brick-framed oculi. Brick steps.
- **Signature features (20-60 m):**
  1. 4 full-height fluted Ionic columns.
  2. Pediment with a round louvred vent.
  3. ΠΚΑ on the frieze.
  4. Round oculi.
  5. White rocking chairs on the porch.
  6. Brick-banded sidewalk.
- **Viewpoints:** V1 across Ferst: 33.777026, -84.395108 (x 205.6, z -261.6), eye 1.7 m, heading 204°. Close to the
  Commons photo (inferred).
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Pi_Kappa_Alpha,_Georgia_Institute_of_Technology.jpg (2020-01-05) —
    `Pi_Kappa_Alpha_Georgia_Institute_of_Technology.jpg`, plus a crop of its door made in the scratchpad.
    - Showed: the front as described; the crop shows "260".
    - Changed: set everything above and settled the Pike/Phi Mu address conflict.
- **Inferred:** heights, rear.
- **Open questions:** none.

## Pi Kappa Phi
- **Identity:** Pi Kappa Phi, Iota chapter (1913). Letters ΠΚΦ. 220 Ferst Dr NW, on Georgia Tech land. OSM
  way/42706609, GT bldg 336. 33.776672, -84.394298; x 280.5, z -222.5.
- **Size:** 471 m²; MBR 32.2 x 23.4 m, long axis 125° (set at an angle to Ferst). 2 storeys over a raised basement
  (photo). Eaves about 9 m, ridge about 13 m (inferred).
- **Massing and roof:** Neoclassical. A tetrastyle (4-column) Ionic portico with a pediment holding an oval window. A
  dark hipped roof. A string course.
- **Materials and colours:**
  - Warm off-white stucco `#E6DFD2` / derived `#C1BBB0` / `#EAE3D8`.
  - Roof `#3B3E44`.
  - White columns (`#F4F3EF`, inferred).
- **Openings:** an arched fanlight door. A double stair with black iron rails.
- **Signature features (20-60 m):**
  1. Off-white stucco walls: the only light-walled temple front on Ferst.
  2. 4 Ionic columns and a pediment with an oval window.
  3. ΠΚΦ on the frieze.
  4. Double stair with black iron rails.
  5. Arched fanlight door.
  6. Lamp post.
- **Viewpoints:** V1 across Ferst: 33.777009, -84.394292 (x 281.1, z -259.7), eye 1.7 m, heading 181°. Close to the
  Commons photo (inferred).
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Pi_Kappa_Phi,_Georgia_Institute_of_Technology.jpg (2020-01-05) —
    `Pi_Kappa_Phi_Georgia_Institute_of_Technology.jpg`.
    - Showed: the front.
    - Changed: set everything above.
- **Inferred:** heights, rear.
- **Open questions:** none.

## Psi Upsilon
- **Identity:** Psi Upsilon, Gamma Tau chapter (1970), a co-ed chapter. Letters ΨΥ. 831 Techwood Dr NW (GT Engage).
  OSM way/42726125, GT bldg 321. 33.777556, -84.391819; x 510.0, z -320.2.
- **Size:** 289 m²; MBR 28.3 x 10.9 m, long axis east-west. Only the narrow 10.9 m end faces Techwood. Height: no
  source. 2-3 storeys and about 10-11 m are inferred.
- **Massing and roof:** no photo. Inferred: a narrow deep house.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: narrow gable end to the street; ΨΥ letters.
- **Viewpoints:** V1 across Techwood: 33.777559, -84.392174 (x 477.1, z -320.6), eye 1.7 m, heading 91°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Sigma Alpha Epsilon
- **Identity:** Sigma Alpha Epsilon, Georgia Phi chapter (1890). Letters ΣΑΕ. 221 4th St NW. OSM way/42830080, GT bldg
  323. 33.776058, -84.394526; x 259.4, z -154.6.
- **Size:** 395 m²; MBR 24.5 x 21.6 m. 2 storeys (photo). Pediment apex about 11 m (inferred).
- **Massing and roof:** Greek Revival. A white stucco temple front with 4 Ionic columns and a dentiled pediment, flanked
  by dark red-brick wings.
- **Materials and colours:**
  - Brick `#8C4A3E` / derived `#763E34` / `#9C6359`.
  - White stucco `#F1EFEA`.
  - Black shutters `#23262A`.
- **Openings:** black-shuttered windows on the brick wings. A fanlight door. A hanging lantern in the portico.
- **Signature features (20-60 m):**
  1. White temple front with 4 Ionic columns wrapped in string lights.
  2. Dentiled pediment.
  3. ΣΑΕ on the frieze.
  4. Black shutters on dark brick.
  5. Flags.
  6. Rocking chairs.
  7. Post-and-chain fence.
  8. Magnolia.
- **Viewpoints:**
  - V1 across 4th St: 33.775774, -84.394416 (x 269.7, z -123.2), eye 1.7 m, heading 342°.
  - V2 at the panoramio geotag: 33.775888, -84.394438 (x 267.6, z -135.8), eye 1.7 m, heading 337°. Matches
    `Sigma_Alpha_Epsilon_-_panoramio.jpg`.
- **Night:** the string lights on the columns and the hanging lantern were seen unlit. Lit at night is inferred.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Sigma_Alpha_Epsilon_-_panoramio.jpg —
    `Sigma_Alpha_Epsilon_-_panoramio.jpg`.
    - Showed: the front as described.
    - Changed: set everything above.
- **Inferred:** heights, rear. About 2010 photo.
- **Open questions:** none.

## Sigma Chi
- **Identity:** Sigma Chi, Beta Psi chapter (1922), styled the "Bill George Beta Psi Chapter". Letters ΣΧ. 770 Techwood
  Dr NW, at the north-west corner of 4th and Techwood. OSM way/42706784, GT bldg 324. 33.775628, -84.392225; x 472.4,
  z -107.1.
- **Size:** 504 m²; MBR 28.4 x 24.1 m, long axis 128°. Rotunda drum about 11 m (3 storeys), cone apex about 15 m; rear
  wing 3 storeys, about 13 m (inferred).
- **Massing and roof:**
  - A round 3-storey brick drum (rotunda) at the south-east corner, facing the 4th/Techwood corner.
  - Around its base, a ring of about 8 white Tuscan columns under a white entablature ring.
  - A low conical standing-seam grey metal roof.
  - A 3-storey rear wing with stacked recessed balconies between brick piers and a hipped standing-seam roof.
- **Materials and colours:**
  - Brick `#B06A50` / derived `#945943` / `#BB7F68`.
  - Columns `#F0EDE4`.
  - Metal roof `#A8ADB0`.
- **Openings:** recessed brick panels on the drum. Stacked balconies with black rails. Lettering on the patio wall: "The
  VanLandingham Patio".
- **Signature features (20-60 m):**
  1. Round brick rotunda ringed by white columns: unique in the sector, the landmark of the 4th/Techwood corner.
  2. Low conical light-grey metal roof.
  3. Dark ΣΧ on the drum.
  4. Stacked recessed balconies on the wing.
  5. Adirondack chairs on the patio.
- **Viewpoints:**
  - V1 across Techwood: 33.775639, -84.391893 (x 503.1, z -108.3), eye 1.7 m, heading 268°.
  - V2 at the panoramio geotag: 33.775268, -84.39207 (x 486.7, z -67.2), eye 1.7 m, heading 340°. Matches
    `Sigma_Chi_-_panoramio.jpg`.
  - V3 at the panoramio geotag on 4th St: 33.775455, -84.392467 (x 450.0, z -87.9), eye 1.7 m, heading 49°. Matches
    `Sigma_Chi_House_-_panoramio.jpg`.
  - Also seen from Techwood further south: `Georgia_Tech_Atlanta_GA_USA_-_panoramio.jpg` (x 487.1, z -36.7, heading
    348°).
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Sigma_Chi_-_panoramio.jpg — `Sigma_Chi_-_panoramio.jpg`.
    - Showed: the rotunda and the column ring.
    - Changed: set the rotunda.
  - https://commons.wikimedia.org/wiki/File:Sigma_Chi_House_-_panoramio.jpg — `Sigma_Chi_House_-_panoramio.jpg`.
    - Showed: the wing, the balconies, the patio lettering and the Adirondack chairs.
    - Changed: set the wing.
- **Inferred:** heights, roof pitch.
- **Open questions:** none.

## Sigma Nu
- **Identity:**
  - Sigma Nu ("Snu"), Gamma Alpha chapter (1896). Letters ΣΝ. 750 Fowler St NW.
  - A sigmanu.org search snippet says the chapter built a new house in 2007 at the "highest point on campus" and
    re-installed "the Rock". The page has moved, so this is unverified.
  - OSM also maps a "Sigma Nu Pool" (way/985574740).
  - OSM way/42706662, GT bldg 325. 33.775066, -84.394303; x 280.1, z -44.8.
- **Size:** 708 m²; MBR 34.5 x 25.8 m, long axis 165° (the long side faces Fowler). Height: no source. 3 storeys and
  about 13 m are inferred for a 2007 house of this size.
- **Massing and roof:** white columns seen at the edge of the Beta side photo ("probably Sigma Nu"). Otherwise
  inferred: a columned Revival front to Fowler.
- **Materials and colours:** red brick and white columns (glimpse). Otherwise inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** white columns (glimpse); "the Rock" (unverified); ΣΝ letters (inferred).
- **Viewpoints:** V1 across Fowler: 33.775136, -84.39398 (x 310.0, z -52.7), eye 1.7 m, heading 255°. The Beta V2 spot
  (x 266.9, z -117.5, heading 193°) also looks along the row toward it.
- **Night:** inferred porch light.
- **Photos viewed:** glimpse in `Beta_Theta_Phi_-_panoramio.jpg` (entry under Beta Theta Pi).
- **Inferred:** almost all appearance.
- **Open questions:** appearance unknown. Does "the Rock" exist and where is it?

## Sigma Phi Epsilon
- **Identity:** Sigma Phi Epsilon ("SigEp"), Georgia Alpha chapter (1907). Letters ΣΦΕ. 190 5th St NW. OSM
  way/42725913, GT bldg 326. 33.776638, -84.393314; x 371.6, z -218.8.
- **Size:** 535 m²; MBR 26.9 x 22.1 m, long axis north-south (the 22 m side faces 5th St). 2 storeys plus dormers
  (photo). Eaves about 7 m, ridge about 11.5 m (inferred).
- **Massing and roof:** Craftsman/Prairie-influenced. A hipped grey roof with 3 white gabled dormers. A large front
  porch with white square columns on brick piers and a white balustrade.
- **Materials and colours:**
  - Orange-red brick `#B5563E` / derived `#984834` / `#BF6E59`.
  - Roof `#6B6E70`.
  - Red doors `#C0303A`.
  - White trim (`#F4F3EF`, inferred).
- **Openings:** red front doors (SigEp's "red door"). White trim.
- **Signature features (20-60 m):**
  1. Big white porch: square columns on brick piers, white balustrade.
  2. Hipped roof with 3 white gabled dormers.
  3. White ΣΦΕ on a brick gable (night photo).
  4. Red doors.
  5. Low brick retaining wall.
  6. Purple-red flag.
- **Viewpoints:** V1 across 5th St: 33.776994, -84.393303 (x 372.6, z -258.1), eye 1.7 m, heading 181°. Close to both
  daytime Commons photos (inferred). Bank of America Plaza and a white tower appear behind the house.
- **Night:** the Halloween 2025 photo shows a lit white porch with railings, a sodium-orange street light, a crowd in
  the street and an EMS tent.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Sigma_Phi_Epsilon,_GA_Tech.jpg (2019-12-14) —
    `Sigma_Phi_Epsilon_GA_Tech.jpg`.
    - Showed: the front and porch.
    - Changed: set the massing and colours.
  - https://commons.wikimedia.org/wiki/File:Sigma_Phi_Epsilon,_Georgia_Institute_of_Technology.jpg (2020-01-05) —
    `Sigma_Phi_Epsilon_Georgia_Institute_of_Technology.jpg`.
    - Showed: the front, the bike-share dock and the skyline behind.
    - Changed: confirmed the details.
  - https://commons.wikimedia.org/wiki/File:Georgia_Tech_Halloween_event_2025.jpg — `Georgia_Tech_Halloween_event_2025.jpg`.
    - Showed: the night scene above.
    - Changed: set the night look.
- **Inferred:** heights, rear.
- **Open questions:** none.

## Tau Kappa Epsilon
- **Identity:** Tau Kappa Epsilon ("TKE"), Beta Pi chapter (1948). Letters ΤΚΕ. 159 5th St NW, at the north-west corner
  of 5th and Techwood. OSM way/42726021, GT bldg 327. 33.777166, -84.392376; x 458.4, z -277.1.
- **Size:** 826 m² (second-largest fraternity footprint); MBR 38.1 x 27.4 m, long axis north-south. Height: no source.
  3 storeys and about 13 m are inferred.
- **Massing and roof:** no photo. Inferred: sector default kit.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: big corner house; ΤΚΕ letters facing 5th St.
- **Viewpoints:** V1 across 5th St: 33.776834, -84.392384 (x 457.7, z -240.4), eye 1.7 m, heading 1°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Theta Chi
- **Identity:** Theta Chi, Alpha Nu chapter (1923). Letters ΘΧ. 840 Techwood Dr NW (GT Engage), west side, near 6th
  St. OSM way/42726049, GT bldg 328. 33.777638, -84.392323; x 463.3, z -329.3.
- **Size:** 610 m²; MBR 29.0 x 21.1 m, long axis east-west (the 21 m end faces Techwood). Height: no source. A ridge of
  about 11-12 m is inferred.
- **Massing and roof:** no photo. Inferred: sector default kit.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: ΘΧ letters facing Techwood.
- **Viewpoints:** V1 across Techwood: 33.777635, -84.392 (x 493.2, z -328.9), eye 1.7 m, heading 271°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Theta Xi
- **Identity:** Theta Xi, Beta Alpha chapter (1951), "The Taxi". A Christian chapter with a unicorn mascot (gttx.org).
  Letters ΘΞ. 777 Techwood Dr NW, east side; the Christian Campus Fellowship (763 Techwood) is next door to the south.
  OSM way/42706780, GT bldg 329A. 33.775865, -84.391671; x 523.7, z -133.2.
- **Size:** 566 m²; MBR 31.8 x 23.5 m, long axis east-west (the 23.5 m end faces Techwood). 2½ storeys (inferred from the
  tinted photo). Ridge about 12 m (inferred).
- **Massing and roof:** Tudor Revival. Steep front gables with half-timbering. An arched stone entry. A hipped porch at
  the right.
- **Materials and colours:** the only current exterior photo is blue-tinted, so no colours can be sampled. Inferred:
  brick or stone walls, light infill with dark timbers in the gables, dark roof. Photo 3 shows a brick wall with a
  cast-stone cap and black scroll railing.
- **Openings:** arched stone entry. Others not readable.
- **Signature features (20-60 m):**
  1. Steep half-timbered front gables.
  2. Arched stone entry.
  3. Hipped side porch.
  4. Brick front wall with a cast-stone cap and black scroll railing.
  5. Midtown towers behind the house when seen from Techwood looking east.
- **Viewpoints:** V1 across Techwood: 33.775841, -84.392077 (x 486.0, z -130.6), eye 1.7 m, heading 86°. Close to
  `ThetaXi_share.jpg` (inferred).
- **Night:** the chapter runs a Haunted House fundraiser on 29-31 October (gttx.org banner, "5th Annual", year not
  shown).
- **Photos viewed:**
  - http://static1.squarespace.com/static/59076e40440243b90107c0a6/t/63929ac6dfac69690eeb2c1e/1670552262477/Theta+Xi+Social+Share+Image.jpg?format=1000w
    — `ThetaXi_share.jpg`.
    - Showed: the Tudor front, blue-tinted, with Midtown towers behind.
    - Changed: set the massing; gave no colours.
  - https://images.squarespace-cdn.com/content/v1/59076e40440243b90107c0a6/1498692685453-VH5A8BFVKUKI9PC6MIZ9/image-asset.jpeg?format=1000w
    — `ThetaXi_about_2.jpg`.
    - Showed: a black-and-white 1960s view of an older brick house with a porch and "777".
    - Changed: history only.
  - https://images.squarespace-cdn.com/content/v1/59076e40440243b90107c0a6/ec32f12e-de56-4a9b-8d90-036a63d8f582/DSC03940.jpeg?format=1000w
    — `ThetaXi_about_3.jpg`.
    - Showed: two people on a cast-stone-capped brick wall with a black scroll railing.
    - Changed: added the front wall.
  - https://images.squarespace-cdn.com/content/v1/59076e40440243b90107c0a6/1498692568784-S90ALUVFKW4MNEYH1Z0P/image-asset.jpeg?format=1000w
    — `ThetaXi_about_1.jpg`.
    - Showed: an awards banquet.
    - Changed: nothing.
- **Inferred:** all colours, heights, rear.
- **Open questions:** wall and roof colours unknown; an untinted photo is needed.

## Zeta Beta Tau
- **Identity:** Zeta Beta Tau ("ZBT"), Xi chapter. Letters ΖΒΤ. 160 6th St NW. OSM way/42726048, GT bldg 330.
  33.777875, -84.39244; x 452.5, z -355.6.
- **Size:** 621 m²; MBR 33.7 x 22.3 m, long axis east-west (the long side faces 6th St). Height: no source. A ridge of
  about 11-12 m is inferred.
- **Massing and roof:** no photo. A red-brick building behind a black iron fence at the far left of the Kappa Sigma
  photo is probably ZBT (inferred from its position).
- **Materials and colours:** red brick (probable glimpse). Otherwise inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: ΖΒΤ letters facing 6th St; black iron fence (probable).
- **Viewpoints:** V1 across 6th St: 33.778227, -84.39243 (x 453.4, z -394.4), eye 1.7 m, heading 181°.
- **Night:** inferred porch light.
- **Photos viewed:** probable glimpse in `Kappa_Sigma_Georgia_Tech.jpg` (entry under Kappa Sigma).
- **Inferred:** almost all appearance.
- **Open questions:** appearance unknown.

## Alpha Chi Omega
- **Identity:**
  - Alpha Chi Omega, Epsilon Phi chapter (1975). Letters ΑΧΩ. On Georgia Tech land.
  - Address: OSM 735 Brittain Dr. GT Engage gives "741 Brittian Drive"; a 41 m² shed (OSM way/269885883, x 413.7,
    z -60) carries addr 741.
  - OSM way/42706816, GT bldg 331. 33.774868, -84.392844; x 415.1, z -23.0.
- **Size:** 532 m²; MBR 32.0 x 30.4 m. Height: no source. A ridge of about 12 m is inferred.
- **Massing and roof:** a distant view down Brittain shows a white 2½-storey house with a white portico on the east
  side. It may be AXO (unconfirmed).
- **Materials and colours:** possibly white-painted walls (unconfirmed). Otherwise inferred.
- **Openings:** unknown.
- **Signature features:** possibly a white portico (unconfirmed); ΑΧΩ letters (inferred).
- **Viewpoints:** V1 on the west sidewalk of Brittain, against Peters deck: 33.774861, -84.393191 (x 383.0, z -22.2),
  eye 1.7 m, heading 89°.
- **Night:** inferred porch light.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Georgia_Institute_of_Technology_-_panoramio.jpg —
    `Georgia_Institute_of_Technology_-_panoramio.jpg`, looking down Brittain from 33.77575, -84.393309 (x 372.1,
    z -120.5), heading about 166-170°.
    - Showed: the possible AXO house, plus the street details listed under "Streets".
    - Changed: nothing certain for AXO.
- **Inferred:** almost all appearance.
- **Open questions:** 735 or 741 Brittain? Is the white portico house AXO?

## Alpha Delta Pi
- **Identity:** Alpha Delta Pi, Zeta Omicron chapter (1977). Letters ΑΔΠ. 729 Brittain Dr NW (Foursquare, user-made;
  unconfirmed by GT). On Georgia Tech land. OSM way/42706808, GT bldg 334. 33.774524, -84.392829; x 416.5, z 15.0.
- **Size:** 461 m²; MBR 33.8 x 16.6 m, long axis 162° (the long side faces Brittain). Height: no source. A ridge of
  about 11-12 m is inferred.
- **Massing and roof:** no photo. Inferred: sector default kit.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: ΑΔΠ letters facing Brittain and the deck.
- **Viewpoints:** V1 on the west sidewalk of Brittain: 33.774461, -84.393124 (x 389.2, z 22.0), eye 1.7 m, heading 76°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Alpha Gamma Delta
- **Identity:** Alpha Gamma Delta, Gamma Phi chapter (1972). Letters ΑΓΔ. 177 5th St NW (GT Engage); OSM says 171. OSM
  way/42725969, GT bldg 333. 33.777177, -84.393038; x 397.1, z -278.3.
- **Size:** 541 m²; MBR 31.8 x 17.0 m, long axis north-south (the narrow 17 m end faces 5th St). Height: no source. A
  ridge of about 11-12 m is inferred.
- **Massing and roof:** no photo. Inferred: sector default kit.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: ΑΓΔ letters facing 5th St.
- **Viewpoints:** V1 across 5th St: 33.776844, -84.393048 (x 396.2, z -241.5), eye 1.7 m, heading 1°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Alpha Phi
- **Identity:** Alpha Phi, Iota Mu chapter (2008). Letters ΑΦ. 713 Brittain Dr NW (GT Engage), next to AEPi at the south
  end of Brittain. OSM way/951519945 (a recent outline; no GT bldg number). 33.774151, -84.392723; x 426.3, z 56.3.
- **Size:** 498 m²; MBR 33.6 x 17.5 m, long axis north-south (the long side faces Brittain). Height: no source. A ridge
  of about 11-12 m is inferred.
- **Massing and roof:** no photo. Inferred: sector default kit. The house is probably recent, given its 2008 chapter
  founding and new OSM outline (inferred).
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: ΑΦ letters facing Brittain.
- **Viewpoints:** V1 on the west side of Brittain: 33.774078, -84.39297 (x 403.5, z 64.4), eye 1.7 m, heading 71°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Alpha Xi Delta
- **Identity:** Alpha Xi Delta, Gamma Eta chapter (1954), the first sorority at Georgia Tech (it grew out of the local
  Tau Sigma, FSL history). Letters ΑΞΔ. Address: GT Engage 847 Techwood Dr NW; OSM says 140 6th St. On Georgia Tech
  land, at the south-east corner of Techwood and 6th. OSM way/42726110, GT bldg 322. 33.777848, -84.391846; x 507.4,
  z -352.5.
- **Size:** 511 m²; MBR 35.6 x 21.5 m, long axis north-south (the long side faces Techwood). Height: no source. A ridge
  of about 11-12 m is inferred.
- **Massing and roof:** no photo. Inferred: sector default kit.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: corner site; ΑΞΔ letters.
- **Viewpoints:** V1 across Techwood: 33.777852, -84.392169 (x 477.5, z -352.9), eye 1.7 m, heading 91°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown; which street is the front on?

## Kappa Alpha Theta
- **Identity:**
  - Kappa Alpha Theta ("Theta"), Theta Nu chapter (2016). Letters ΚΑΘ. 129 5th St NW, just east of Techwood on the
    way to the Fifth Street Bridge.
  - The house opened in summer 2019 (Kappa Alpha Theta blog, "Welcome home, Theta Nu"). The blog says it overlooks the
    Midtown skyline, is visible from the highway and the Fifth Street Bridge, and has kite motifs hidden inside.
  - OSM way/977375254 (no GT bldg number). 33.777142, -84.391623; x 528.1, z -274.5.
- **Size:** 518 m²; MBR 34.9 x 17.8 m, long axis north-south, so the narrow end faces 5th St (the blog calls it
  "shotgun-style"). 3 storeys, 14,400 sq ft (blog). Highest point about 16 m with the steep roof (inferred).
- **Massing and roof:** 3 storeys under a steep hipped dark roof. A ground-floor round-arch brick arcade under a
  terrace with dark rails. A dark metal glazed corner bay.
- **Materials and colours:**
  - Tumbled multicolour brick, three samples: `#A36A52`, `#8C5A47`, `#B98C72`.
  - Dark green shutters and frames `#3E4A36`.
  - Roof `#4A4D52`.
  - Dark bronze metal canopies and corner bay `#4A4440`.
- **Openings:** dark green shutters and window frames. Dark bronze shed canopies. A glazed metal corner bay.
- **Signature features (20-60 m):**
  1. Tall narrow 3-storey block under a steep dark hipped roof.
  2. Round-arch brick arcade under a railed terrace.
  3. Tumbled multicolour brick, browner and lighter than the red-brick houses.
  4. Dark green shutters.
  5. Dark metal glazed corner bay.
  6. Lamp post.
- **Viewpoints:**
  - V1 across 5th St: 33.77682, -84.39163 (x 527.4, z -238.8), eye 1.7 m, heading 1°.
  - V2 on the Fifth Street Bridge approach: 33.776921, -84.390846 (x 600, z -250), eye 1.7 m, heading about 289°.
    Inferred from the blog's "visible from the bridge"; no photo.
- **Night:** no photo.
- **Photos viewed:**
  - https://d1j8dcgobb3n6i.cloudfront.net/blog/Images/_680x365_crop_center-center_none/12430/blog-Theta-Nu-exterior.webp
    — `Theta_blog_exterior.jpg` (converted from WebP).
    - Showed: the exterior as described.
    - Changed: set everything above.
  - https://d1j8dcgobb3n6i.cloudfront.net/blog/Images/blog-Theta-Nu-1.jpg — `Theta_blog_1.jpg`.
    - Showed: an interior with kite-shaped mirror panels.
    - Changed: nothing exterior.
- **Inferred:** heights, which corner holds the glazed bay.
- **Open questions:** none.

## Phi Mu
- **Identity:** Phi Mu, Theta Zeta chapter (1989). Letters ΦΜ. 240 Ferst Dr NW (GT Engage); OSM's 260 is wrong, since
  Pike's door reads 260. On Georgia Tech land. OSM way/42830212, GT bldg 362. 33.776721, -84.394785; x 235.5, z -227.9.
- **Size:** 497 m²; MBR 30.3 x 28.2 m. 3 storeys (photo). Eaves about 10.5 m, ridge about 14 m (inferred).
- **Massing and roof:** Georgian with a hipped dark roof. A 2-storey portico with 4 Tuscan columns, ΦΜ on the
  entablature and a balcony with a black railing on top.
- **Materials and colours:**
  - Brick `#A2533F` / derived `#884635` / `#AF6B5A`.
  - White `#F3F2EE`.
  - Shutters `#2E3236`.
  - Roof `#3E4146`.
- **Openings:** dark shutters. An oculus. White French doors.
- **Signature features (20-60 m):**
  1. 2-storey white Tuscan portico.
  2. ΦΜ on the entablature.
  3. Balcony with a black rail over the portico.
  4. Dark shutters on red brick.
  5. Stone lions at the steps.
  6. Lamp post.
  7. Bank of America Plaza's gold spire visible behind, from Ferst.
- **Viewpoints:** V1 across Ferst: 33.777017, -84.394778 (x 236.1, z -260.6), eye 1.7 m, heading 181°. Matches the
  Commons photo, taken from Ferst looking about south.
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Phi_Mu,_Georgia_Institute_of_Technology..jpg (2020-01-05) —
    `Phi_Mu_Georgia_Institute_of_Technology.jpg`.
    - Showed: the front.
    - Changed: set everything above.
- **Inferred:** heights, rear.
- **Open questions:** none.

## Zeta Tau Alpha
- **Identity:** Zeta Tau Alpha, Iota Theta chapter (1984). Letters ΖΤΑ. 189 5th St NW, at the north-east corner of
  Fowler and 5th. OSM way/42725968, GT bldg 338. 33.777193, -84.393304; x 372.6, z -280.1.
- **Size:** 412 m²; MBR 22.4 x 22.0 m. Height: no source. A ridge of about 11-12 m is inferred.
- **Massing and roof:** no photo. Inferred: sector default kit.
- **Materials and colours:** inferred: sector default kit.
- **Openings:** unknown.
- **Signature features:** inferred only: corner site; ΖΤΑ letters facing 5th St.
- **Viewpoints:** V1 across 5th St: 33.77685, -84.393314 (x 371.6, z -242.1), eye 1.7 m, heading 1°.
- **Night:** inferred porch light.
- **Photos viewed:** none.
- **Inferred:** all appearance.
- **Open questions:** appearance unknown.

## Alpha Delta Chi
- **Identity:** Alpha Delta Chi, Sigma chapter (2003), a Christian sorority and associate member of the Collegiate
  Panhellenic Council. Letters ΑΔΧ. 162 4th St NW, on Georgia Tech land. OSM way/42706814, GT bldg 337. 33.775389,
  -84.39269; x 429.4, z -80.7.
- **Size:** 153 m²; MBR 17.7 x 9.3 m, long axis 39°/219° (roughly at right angles to 4th St). 1½ storeys (photo). Ridge
  about 7.5 m (inferred).
- **Massing and roof:** a Cape Cod: side-gabled, 1½ storeys, a white gabled entry portico, a white chimney, a brick
  foundation.
- **Materials and colours:**
  - Grey siding `#CACACE` / derived `#AAAAAD` / `#D1D1D5`.
  - Charcoal roof `#3A3E48`.
  - Red shutters and door `#B5262E`.
  - White trim `#F5F5F2`.
- **Openings:** shuttered windows. A red door. House number "162".
- **Signature features (20-60 m):**
  1. A small grey Cape Cod among big brick houses.
  2. Red shutters and door.
  3. White gabled portico with red ΑΔΧ.
  4. White porch rail and rocking chairs.
  5. Magnolias.
- **Viewpoints:**
  - V1 from 4th St: 33.775563, -84.392467 (x 449.9, z -99.9), eye 1.7 m, heading 227°.
  - V2 at the panoramio geotag: 33.77546, -84.39255 (x 442.3, z -88.5), eye 1.7 m, heading 239°. Matches
    `Alpha_Delta_Chi_House_-_panoramio.jpg`.
- **Night:** no photo.
- **Photos viewed:**
  - https://commons.wikimedia.org/wiki/File:Alpha_Delta_Chi_House_-_panoramio.jpg —
    `Alpha_Delta_Chi_House_-_panoramio.jpg`.
    - Showed: the house as described.
    - Changed: set everything above.
- **Inferred:** heights; whether the photographed side is the long side (the footprint is set end-on to the street).
  About 2010 photo.
- **Open questions:** none.

## Other buildings in the sector

These are not Greek houses, but they fill gaps in the rows.

| Building | OSM | Address | x, z | Area | Notes |
|---|---|---|---|---|---|
| Peters Parking Deck (GT bldg 8, permit area E52) | way/42706659 | between Fowler and Brittain | bbox x 306-393, z -128 to +65 | 8,333 m² | Concrete deck about 87 x 193 m. `world.json` height 19.0 m (not checked against a source). The Fowler Row and Brittain houses face it. |
| Christian Campus Fellowship | way/42706778 | 763 Techwood | 524.7, -105 | 657 m² | East side of Techwood, south of Theta Xi |
| Methodist Center (Wesley Foundation) | way/42706791 | not tagged | 363.6, -162.3 | 260 m² | Cross-and-flame sign seen in the Fowler/4th photo |
| Westminster Christian Fellowship | way/42706800 | 724 Techwood | 459.1, 23.8 | 415 m² | West side of Techwood, next to AEPi |
| Catholic Center | way/42706813 | 172 4th St | 399.1, -88.6 | 752 m² | South side of the 4th St curve |
| Grace House | way/42725942 | 182 5th St | 388.8, -222.8 | 261 m² | Between SigEp and Delta Chi |

- **Baptist Collegiate Ministries site, 740 Techwood** (west side, between Westminster and 4th St, about x 465,
  z -15). Not in OSM.
  - Demolished in September 2025 (Commons photos dated 2025-09-26).
  - Being replaced by a 5-storey, about 64,000 sq ft mixed-use student building on a half-acre site: 55 residences, a
    coffee shop and about 12,000 sq ft of ground-floor retail, for the 2027 school year (Yahoo News, 2025).
  - The demolition banner names CCI Real Estate and the Georgia Baptist Mission Board.
- **Small outlines (20-83 m²: sheds, annexes):** ways 269885859 (165 5th St), 269885861 (175 4th St), 269885883
  (741 Brittain), 269885904, 269885905, 269885921, 269885928, 42830503 (1 m²).
- **Surface car parks** sit behind most houses on 5th, 6th and Techwood, including the "Fiji Lot" (way/43087831). OSM
  parking ways: 43087817, 43087823, 43087834, 43087848, 43087849, 43087852, 43087891, 43075005, 43075681.
- **Private amenities:** "The Court at Pi Kappa Alpha" basketball court (way/42793718) and "Sigma Nu Pool"
  (way/985574740).

## Night

- **Seen in a photo** (Halloween 2025, outside SigEp): warm porch light on a white porch, a sodium-orange street lamp, a
  crowd in the street, an EMS tent.
- **Seen unlit in day photos:**
  - String lights wrapped round SAE's columns and a hanging lantern in its portico.
  - Lawn uplights at Beta.
  - Black lantern posts at Kappa Sigma, FIJI, Phi Mu, Pi Kapp and Theta.
  - GT double-lantern posts on Brittain.
  - Cobra-head lights on wooden poles on Techwood, 4th and 5th.
- **Inferred:**
  - Warm lit windows and porch lights on every house.
  - Greek letters are applied lettering, not illuminated signs, so they read at night only where a porch light or
    uplight reaches them.
  - Peters Parking Deck lit with cool white light.
  - No colour samples were taken at night.

## Traditions and events

### Sourced facts

- **Rivalry week (Georgia Tech vs Georgia).** Houses hang hand-painted banners and signs with the GT chant "What's the
  Good Word? To hell with Georgia!".
  - Seen on Chi Psi (two photos with a long white banner) and on Delta Sig's doors (both about 2010).
  - One Chi Psi banner continues into a crude line that should not be reproduced.
- **Homecoming.** Lawn display boards: one at AEPi in October 2018, when the house was rededicated at Homecoming
  (AJT).
- **Game day.** AEPi's patio faces the stadium's north side (photo). The southern houses are 30-60 m from the stadium
  across Bobby Dodd Way.
- **Greek Week.** Held since the 1960s (FSL history). Content not researched.
- **Halloween.**
  - A Commons photo "Georgia Tech Halloween event 2025" shows a night crowd on 5th St outside SigEp, with an EMS tent.
  - Theta Xi runs a Haunted House fundraiser on 29-31 October (gttx.org).
- **Chi Phi's "Zebra Lounge".** The basement was a Prohibition-era speakeasy (chapter history).
- **Rocks.** Kappa Sigma has a white-painted boulder on its lawn (photo). Sigma Nu's "the Rock" is unverified (search
  snippet only).
- **History, for Tech Scan text** (FSL history):
  - ATO chartered 18 September 1888, the first fraternity at Tech.
  - Alpha Xi Delta grew out of Tau Sigma, the first sorority (1954).
  - Omega Psi Phi chartered 20 November 1976, the first NPHC chapter.
  - Houses were rebuilt around the 1996 Olympics, when campus housed the Olympic Village.
  - Chi Phi's house is on the National Register.
- **Mini 500.** DESIGN.md puts this trike race at Peters Parking Deck, which sits inside the Greek Sector (OSM). Not
  re-verified here.
- **Oozeball.** Commons photos tagged with this mud-volleyball event are geotagged near x 509, z -155 (Techwood by
  Theta Xi). Not verified; do not rely on it.

### Game hooks (design suggestions, not facts)

- **Nav vs Willage zones.** The row offers natural capture zones: "Fowler Row lawns", "5th & Techwood", "Ferst temple
  fronts", "Peters deck roof". Its streets connect Bobby Dodd Stadium to Tech Square over the Fifth Street Bridge.
- **Rivalry week dressing,** switched on for the week of the Georgia game: banners on porches, using only the first two
  lines of the chant.
- **Homecoming lawn displays** as photo spots or collectibles.
- **Halloween:** porch lights turn orange, and a haunted-house scare event at Theta Xi.
- **Tech Scan labels:** chapter, letters, GT chapter name and year. For example "ΑΤΩ, first fraternity at Tech, 1888";
  "ΧΦ, house of 1929, National Register".
- **A George P. Burdell signature** hidden on a porch (DESIGN.md mechanic).

## Build notes (suggestions)

- **Budget:** AGENTS.md gives frat row 60k triangles and 6 draw calls. With 39 houses that is about 1,500 triangles per
  house on average. Spend more on the photographed signature houses and less on the default ones.
- **Six buckets fit 6 calls:**
  1. Walls, with vertex colour per house.
  2. Roofs.
  3. White trim, columns, rails and porches.
  4. Windows as dark glass quads.
  5. Greek letters from one glyph atlas (24 capitals cover every chapter).
  6. Props: lamp posts, fences, flags, poles.
- **Archetypes:**
  - **A, temple front:** Pike, SAE, Pi Kapp, Phi Mu, Delta Chi, Beta. 2-4 columns with a pediment or flat entablature
    carrying the letters.
  - **B, gabled Tudor/Collegiate:** Chi Phi, ATO, Kappa Sigma, PKT, Theta Xi.
  - **C, porch house:** SigEp.
  - **D, one-offs:**
    - Sigma Chi: cylinder, cone and a column ring.
    - AEPi: flat boxes and a glass corner.
    - Delta Sig: a flat box with a stucco band.
    - FIJI: two-tone walls and a round tower.
    - Theta: a tall hipped block with an arcade.
    - Chi Psi: a gable with an oculus and a half-round sunroom.
    - ADChi: a Cape Cod.
- **Sector default kit** (inferred, for the 20 houses with no photo; the median of the photographed red-brick houses):
  - Brick `#A04F3C` / `#864232` / `#AD6857`.
  - White trim `#F4F2EC`.
  - Dark roof `#3E4146`, or slate-grey `#5F6468`.
  - Black rails `#1E2022`.
  - Use archetype A or B, front to the address street, raised lawn, letters on the front.
- **Letters** are the most important identity cue. They sit in the front gable, on the portico frieze or on the wall
  by the door: white on brick, dark or gold on white and stucco. A height of 0.6-1.2 m is inferred; it was not
  measured.

## Data notes

- **Wrong OSM tags:**
  - Phi Sigma Kappa's outline (way/60980695) has `gatech:BLDG_NAME` "Phi Kappa Sigma".
  - Alpha Sigma Phi's outline (way/42725972) copies AGD's `short_name` ΑΓΔ and GT bldg 333.
- **Address conflicts and how they were resolved** (OSM, then the value used):
  - Phi Mu: OSM 260 Ferst, use 240 (Engage; Pike's door shows 260).
  - AGD: OSM 171 5th, use 177 (Engage).
  - PKT: OSM 171 4th, use 175 (Engage).
  - Delta Sig: OSM 163 4th, use 165 (Engage and door photo).
  - AXiD: OSM 140 6th St, use 847 Techwood (Engage).
  - DU: an FSL list says "801 Techwood", use 154 5th St (OSM and Engage).
  - Still open: LXA 782 vs 792 Techwood; AXO 735 vs 741 Brittain. ADPi's 729 Brittain rests on one user-made
    listing.
- **Heights:** `world.json` heights for these houses are procedural defaults, not measurements.
- **Chi Phi:** the OSM outline may predate the 2017 rear extension (inferred).
- **Kappa Sigma:** the long façade faces 6th St. A first reading of its photo assumed it faced Fowler; the OSM outline
  (long axis east-west) and a second look at the photo settle it as the north side.

## Photo log

The photos are in
`/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/frat_row/`.
That is a session scratch folder and may be cleared; re-download from the URLs if needed. The Pike door crop is
`scratchpad/crops/pike_door.jpg`.

40 photos were opened. Entries for house photos are in the house sections; the street and other photos are described
here.

| # | File | Source | Described in |
|---|---|---|---|
| 1 | Chi_Phi_Fraternity_Georgia_Tech_Atlanta_20160717_1.jpg | Commons (DXR 2016) | Chi Phi |
| 2 | Alpha_Tau_Omega_Georgia_Tech_fraternity_Atlanta_USA.jpg | Commons (Delso 2005) | Alpha Tau Omega |
| 3 | Alpha_Tau_Omega_-_panoramio.jpg | Commons (panoramio) | Alpha Tau Omega |
| 4 | Beta_Theta_Pi_Georgia_Tech_fraternity_Atlanta_USA.jpg | Commons (Delso 2005) | Beta Theta Pi |
| 5 | Beta_Theta_Phi_-_panoramio.jpg | Commons (panoramio) | Beta Theta Pi, Sigma Nu |
| 6 | Chi_Psi_on_Rivalry_weekend_-_panoramio.jpg | Commons (panoramio) | Chi Psi |
| 7 | Chi_Psi_house_on_Rivalry_weekend_-_panoramio.jpg | Commons (panoramio) | Chi Psi |
| 8 | Delta_Chi_chapter_house_at_Georgia_Tech.jpg | Commons (2021) | Delta Chi |
| 9 | Delta_Sigma_Phi_-_panoramio.jpg | Commons (panoramio) | Delta Sigma Phi |
| 10 | Delta_Sigma_Phi_-_panoramio_-_Idawriter.jpg | Commons (panoramio) | Delta Sigma Phi |
| 11 | Georgia_Tech_Atlanta_GA_USA_-_panoramio.jpg | Commons (panoramio) | Phi Kappa Sigma, Sigma Chi, below |
| 12 | Georgia_Tech_Atlanta_GA_USA_-_panoramio_-_Idawriter_2.jpg | Commons (panoramio) | below |
| 13 | Georgia_Institute_of_Technology_-_panoramio.jpg | Commons (panoramio) | Alpha Chi Omega, below |
| 14 | Georgia_Tech_Halloween_event_2025.jpg | Commons (2025) | Sigma Phi Epsilon, Night |
| 15 | Kappa_Sigma_Georgia_Tech.jpg | Commons (2019) | Kappa Sigma, Zeta Beta Tau |
| 16 | Phi_Mu_Georgia_Institute_of_Technology.jpg | Commons (2020) | Phi Mu |
| 17 | Pi_Kappa_Alpha_Georgia_Institute_of_Technology.jpg | Commons (2020) | Pi Kappa Alpha |
| 18 | Pi_Kappa_Phi_Georgia_Institute_of_Technology.jpg | Commons (2020) | Pi Kappa Phi |
| 19 | Sigma_Phi_Epsilon_GA_Tech.jpg | Commons (2019) | Sigma Phi Epsilon |
| 20 | Sigma_Phi_Epsilon_Georgia_Institute_of_Technology.jpg | Commons (2020) | Sigma Phi Epsilon |
| 21 | Sigma_Chi_-_panoramio.jpg | Commons (panoramio) | Sigma Chi |
| 22 | Sigma_Chi_House_-_panoramio.jpg | Commons (panoramio) | Sigma Chi |
| 23 | Alpha_Delta_Chi_House_-_panoramio.jpg | Commons (panoramio) | Alpha Delta Chi |
| 24 | Phi_Kappa_Tau_-_panoramio.jpg | Commons (panoramio) | Phi Kappa Tau |
| 25 | Sigma_Alpha_Epsilon_-_panoramio.jpg | Commons (panoramio) | Sigma Alpha Epsilon |
| 26 | BCM_at_Georgia_Tech_demolition_1.jpg | Commons (2025) | below |
| 27 | FIJI_hh_1.jpg | hodgesandhicks.com | Phi Gamma Delta |
| 28 | FIJI_hh_2.jpg | hodgesandhicks.com | Phi Gamma Delta |
| 29 | FIJI_hh_3.jpg | hodgesandhicks.com | Phi Gamma Delta |
| 30 | LXA_hh_2.jpg | hodgesandhicks.com | Lambda Chi Alpha |
| 31 | LXA_hh_3.jpg | hodgesandhicks.com | Lambda Chi Alpha |
| 32 | Theta_blog_exterior.jpg | kappaalphatheta.org blog (CDN) | Kappa Alpha Theta |
| 33 | Theta_blog_1.jpg | kappaalphatheta.org blog (CDN) | Kappa Alpha Theta |
| 34 | AEPi_AJT_2018_photo3_1280.jpg | Atlanta Jewish Times | Alpha Epsilon Pi |
| 35 | AEPi_AJT_2018_photo1.jpg | Atlanta Jewish Times | Alpha Epsilon Pi |
| 36 | KA_org_GT_300.jpg | kappaalphaorder.org | Kappa Alpha Order |
| 37 | ThetaXi_share.jpg | gttx.org (Squarespace) | Theta Xi |
| 38 | ThetaXi_about_1.jpg | gttx.org (Squarespace) | Theta Xi |
| 39 | ThetaXi_about_2.jpg | gttx.org (Squarespace) | Theta Xi |
| 40 | ThetaXi_about_3.jpg | gttx.org (Squarespace) | Theta Xi |

### Street and other photos

- **#11** https://commons.wikimedia.org/wiki/File:Georgia_Tech,_Atlanta,_GA,_USA_-_panoramio.jpg — taken on Techwood
  just south of 4th St, 33.774992, -84.392066 (x 487.1, z -36.7), heading about 348°.
  - Showed: Sigma Chi's rotunda at the left; Techwood with parallel parking; wooden poles with cobra-head lights and
    overhead wires; the round concrete planter island; FOURTH/TECHWOOD blades, a stop sign and a hydrant; fall trees;
    "ΦΚ…" letters at the right.
  - Changed: set the Techwood street kit.
- **#12** https://commons.wikimedia.org/wiki/File:Georgia_Tech,_Atlanta,_GA,_USA_-_panoramio_-_Idawriter_(2).jpg —
  taken at Fowler/4th, 33.775812, -84.394301 (x 280.3, z -127.4), heading about east (inferred).
  - Showed: fall maples, a crosswalk, a "FOWLER ST" blade, a concrete parking structure at the right (Peters Parking
    Deck by bearing, inferred), and the Methodist cross-and-flame sign at the left.
  - Changed: added maples and the deck's presence on Fowler.
- **#13** https://commons.wikimedia.org/wiki/File:Georgia_Institute_of_Technology_-_panoramio.jpg — taken at the north
  end of Brittain, 33.77575, -84.393309 (x 372.1, z -120.5), heading about 166-170°.
  - Showed: GT black double-lantern posts, brick-banded sidewalks, granite kerbs, a white 2½-storey house with a white
    portico on the east side, the stadium's upper deck, the Truist Plaza tower, and an unidentified round brick tower
    at the left.
  - Changed: set the Brittain street kit.
- **#26** https://commons.wikimedia.org/wiki/File:BCM_at_Georgia_Tech_demolition_1.jpg (2025-09-26) — taken on the
  east side of Techwood, 33.775033, -84.39175 (x 516.3, z -41.2), heading about 245°.
  - Showed: Techwood's double yellow line, a sidewalk with a red-brick paver strip, wooden poles with transformers,
    black and gold reserved-parking signs, and a demolition fence and banner.
  - Changed: confirmed the BCM demolition and the street kit.
  - A second photo, `BCM_at_Georgia_Tech_demolition_2.jpg`, was downloaded but never opened; it was deleted and is not
    counted.
- **#36** https://www.kappaalphaorder.org/wp-content/uploads/2011/08/Georgia_Tech-2-300x300.jpg — a logo, not a house.
  It changed nothing.

## Sources

- **OpenStreetMap** via the project's Overpass extract `data/raw/osm_core.json` (© OpenStreetMap contributors, ODbL),
  including Georgia Tech CGIS tags.
- **Georgia Tech Fraternity & Sorority Life** (greek.gatech.edu): "Chapters & Councils" (node/26), "Greek Sector Map"
  (node/29), "History" (node/24), and the 125-years feature ("beautiful homes lining East campus").
- **GT FSL 2023-24 neighbourhood document** listing dumpster groups for the "Greek & Religious Neighborhood" (used for
  adjacency and the LXA "792 Techwood" entry).
- **GT Engage organization pages** (address field) for chapter street addresses.
- **Wikipedia:** the list of Georgia Tech fraternities and sororities (chapter names and years; "generally on or near
  Fifth Street, Ferst …, Fowler Street, or Techwood Drive, in the area known as the Greek Sector") and "Main campus of
  the Georgia Institute of Technology" ("East Campus houses all of the fraternities and sororities").
- **National Register of Historic Places:** Chi Phi house, ref 82002419, listed 1982-06-17.
- **Chi Phi Omega chapter history** (build dates, 2017 extension, Zebra Lounge, staircase).
- **Hodges & Hicks project pages** (FIJI new house; LXA retrofit).
- **Kappa Alpha Theta blog**, "Welcome home, Theta Nu" (kappaalphatheta.org/blog/housing/welcome-home-theta-nu).
- **Atlanta Jewish Times**, October 2018, AEPi rededication (history, size, architect, photos).
- **gttx.org** (Theta Xi): about and brotherhood pages, Haunted House banner.
- **sigmanu.org** search snippet (Sigma Nu 2007 house and "the Rock"). Unverified; the page has moved.
- **Yahoo News, 2025:** BCM site redevelopment.
- **Foursquare** (ADPi address; user-generated).
- **Wikimedia Commons** photos as listed in "Photo log".

## Inferred (global)

- Every height in this file.
- The appearance of the 20 houses without an exterior photo (sector default kit).
- Roof pitches; rear and side elevations of every house.
- Night lighting, except what the Halloween photo shows.
- The derived 2nd and 3rd colour variants (marked "derived").
- The camera positions of non-geotagged photos (marked "inferred" or "estimated").
- The size of the Greek letters.

## Open questions

1. **Scope.** Model all 39 houses (the 8 sororities and Alpha Delta Chi included) or only the 30 fraternity houses?
   The sorority houses sit between the fraternities, so leaving them out leaves gaps in the rows.
2. **Religious centres.** Model the five religious centres in the sector as plain houses?
3. **BCM site.** Model the 740 Techwood site as the 2027 five-storey building, a construction site, or an empty lot?
   This depends on which year the game shows.
4. **No-photo houses.** For the 20 houses without photos, are generic archetypes acceptable? Or can the user describe
   or photograph any of them (Phi Delt and Sigma Nu on Fowler, KA and TKE on Techwood, the Brittain sororities)?
5. **Letters, not crests.** Use Greek letters only and no national crests or coats of arms? DESIGN.md already bans
   official seals and logos.
6. **Rivalry chant.** Is the "To hell with Georgia" chant acceptable on rivalry-week banners?
7. **House numbers.** Lambda Chi Alpha at 782 or 792 Techwood; Alpha Chi Omega at 735 or 741 Brittain. This matters
   only for house-number signs.
