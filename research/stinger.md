# Stinger campus buses: research notes

Research for adding the Georgia Tech Stinger buses (and the Kendeda Building stop) to the game. Researched
4 December 2026. Facts only, no code.

Conventions:

- **Local metres** follow DESIGN.md: +x is east, +z is south, origin = centre of Tech Green. Stop and path
  coordinates were projected with the same formula as `src/core/geo.js` `proj()`.
- **Marking.** Facts carry a source key in brackets; sources are listed at the end. **(inferred)** marks my own
  estimate.
- **Logos.** Real buses carry the interlocking GT mark, a Buzz decal and a "Georgia Tech" wordmark. Do not model
  any of them. The big "Stinger" side script is a stylised brush script: in game, use plain block letters
  "STINGER" in white instead.
- **Machine-readable data:** `research/stinger_routes.json` (31 KB) holds every route's colour, loop length,
  ordered stops (name, x, z, nearest OSM street, seconds to next stop) and the simplified driven path
  (Douglas-Peucker 0.8 m) in game metres. It comes from the official live tracker [TRK].
- **Photos** are not in the project. Viewing copies are in
  `/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/ks/stinger/img/`
  (`sm_Stinger-Photo.png` hybrid trio, `sm_hy1.png` / `sm_hy2.png` / `sm_hy3.jpg` hybrid side, rear and front,
  `sm_Group-67-1080x638.png` diesel bus 2201, `sm_Stinger-Routes-Weekday-Combined-2026.png` and
  `sm_Stinger-Combined-Weekend.png` official maps, `sm_trolley.jpg` retired trolley). All were opened.

## Service overview (2026-27 academic year)

The Stinger is Georgia Tech's free fixed-route campus bus, run by Parking and Transportation Services (PTS). It is
open to students, staff and the public; no fare or ID is needed [PTS]. Since July 2022 GT runs it itself (own
drivers, own buses); before that a contractor operated it [HG-PTS][HG-APP]. Live tracking is the TransLoc app and
bus.gatech.edu (a RideSystems tracker) [PTS][TRK]. No service on Institute holidays [PTS].

- **7 weekday routes:** Gold, Clough, Red, Blue, Green, Northside Dr.–Atlantic Station, Emory [PTS][MAP-WD].
- **Weekend:** Weekend Atlantic Station and Weekend Midtown (afternoons), plus one-bus evening versions of Gold,
  Red and Blue [PTS][MAP-WE].
- The official weekday map is dated "Updated on Aug. 1, 2026" [MAP-WD].

### History that matters for the game

- **Tech Trolley:** retired. Introduced August 2003 on the campus–Tech Square–MARTA route (today's Gold Route);
  the 2010 trolley fleet was pulled in 2020 for COVID distancing and never returned. Bright yellow, bell, wooden
  benches, seated 35 (Stinger buses then seated 45) [HG-TROL]. Do not model it as an in-service vehicle.
- **Midnight Rambler:** gone. In August 2025 Gold, Red and Blue were extended to 3:15 a.m. "replacing the
  Midnight Rambler" [PTS-AUG25]. The 2026 schedule has since cut late service back (Gold and Clough to midnight,
  Red and Blue to 10 p.m.) [PTS]; late night is now the on-demand Stingerette van, not a bus route.
- **Clough/Tech Square → Clough Route:** discontinued in August 2025, recreated as the "Clough Route" on
  6 October 2025 when the old Gold Route was reinstated [PTS-OCT25].
- **NARA/Science Square and Circulator:** both appeared in 2025; neither is on the 2026 map or the live tracker
  [MAP-WD][TRK]. Treat as not running.

## Routes

Colours are the live tracker's line colours [TRK]; the printed map uses the same hues except Clough, which it
draws light lavender (by eye, not sampled) [MAP-WD] while the tracker uses dark purple `#391B69`.
Loop length is the driven polyline length.

| Route | Tracker colour | Loop | Stops | Core streets (from the path) |
|---|---|---|---|---|
| Gold | `#E0C43A` | 6.5 km | 21 | Weber loop → Ferst Dr west/north → Cherry Emerson → Klaus → 5th St bridge → Tech Square (5th St) → W Peachtree → 10th St → Midtown MARTA → Peachtree Pl → Publix → Spring St → 5th St → Ferst Dr back west via Kendeda, Couch Park, CRC → Student Center |
| Clough | `#391B69` | 3.5 km | 11 | Clough Commons turnaround (4th St) → Fowler St NB → 5th St bridge → Tech Square → W Peachtree → MARTA → Publix → Spring St → 5th St → Fowler St SB |
| Red | `#FF0000` | 4.7 km | 18 | North Ave Apts turnaround → Techwood Dr north → 5th St → Ferst Dr north side (Klaus, Nanotech, Kendeda) → Hemphill → 9th St / Paper Tricentennial → West Village (8th St) → back east on Ferst → Techwood south → COP & North Ave |
| Blue | `#0000CF` | 5.0 km | 13 | Fitten Hall (McMillan St) → West Village → 8th & Hemphill → Couch Park → Ferst Dr south side (CRC, Exhibition Hall, Student Center, Weber) → North Ave → COP → North Ave Apts → Cherry St → Ferst Dr back west |
| Green | `#4AB335` | 4.3 km | 10 | Baker (State St) → Kendeda (Ferst Dr) → Hemphill north → GTPD → Curran St → SCC on 14th St → 14th & State → GTRI Conference Center → Techwood → 10th St (McCamish, Graduate Living Center) |
| Northside Dr.–Atlantic Station | `#C962E0` | 6.2 km | 9 | Exhibition Hall → Hemphill → GTPD → 10th St → Northside Dr → 16th/17th St loop through Atlantic Station → Northside Dr → Tech Pkwy → Regents Dr → Ferst Dr |
| Emory | `#E35BE3` | 21.6 km | 11 | Cherry Emerson → Ferst → Fowler → 10th St → Midtown MARTA → Piedmont → Emory (Clifton Rd, HSRB, Woodruff Circle); far end is off the game terrain, path clipped in the JSON |
| Weekend Atlantic Station | `#68CAF7` | 8.0 km | 15 | West campus (Fitten, West Village, Couch Park, Kendeda, Baker/Krone on State St) → Hemphill → Northside → Atlantic Station |
| Weekend Midtown | `#3056BF` | 6.7 km | 18 | North Ave Apts → Techwood → Ferst north side → State St → 10th St → MARTA / Publix and back |

### Stops on or near campus (merged, from [TRK])

Route keys: Au Gold, C Clough, R Red, B Blue, G Green, N Northside–Atlantic, E Emory, wA Weekend Atlantic,
wM Weekend Midtown. Coordinates are the tracker's stop pin; it sits on the kerb side of the named street,
typically 2–8 m from the OSM centreline.

| Stop | x | z | Street | Routes |
|---|---|---|---|---|
| GT Competition Center (575 14th St) | -739 | -1295 | 14th St | G |
| 14th St & State St | -136 | -1268 | State St | G |
| GTRI Conference Center | 161 | -1285 | 14th St | G |
| Hemphill Ave & Curran St | -799 | -1105 | Hemphill Ave | G wA |
| Graduate Living Center | 103 | -760 | 10th St | G wM |
| McCamish & 10th St | 437 | -769 | 10th St | G |
| 10th St & Hemphill Ave | -625 | -770 | 10th St | wA |
| Georgia Tech Police Department | -592 | -712 | Hemphill Ave | G N |
| Paper Tricentennial | -678 | -657 | 9th St | R |
| Baker Building (State St) | -176 | -629 | State St | G E wA wM |
| Krone EBB (State St) | -155 | -614 | State St | wA wM |
| Center St Apartments & Hemphill | -471 | -558 | Hemphill Ave | R G N |
| 8th St & Hemphill Ave | -501 | -550 | 8th St | R B wA |
| West Village | -683 | -548 | 8th St | R B wA |
| Ferst Dr & Hemphill Ave | -323 | -419 | Ferst Dr | R Au wA |
| **Kendeda Building** | **-206** | **-409** | **Ferst Dr** | **R G Au wA** |
| Nanotechnology (Marcus) | -70 | -405 | Ferst Dr | R Au wM |
| Fitten Hall | -635 | -400 | McMillan St | B wA |
| Cherry Emerson | 0 | -389 | Ferst Dr | R E Au wM |
| Couch Park | -433 | -365 | Ferst Dr | B Au wA |
| Klaus Building WB | 162 | -312 | Ferst Dr | R Au wM |
| Klaus Building EB | 171 | -269 | Ferst Dr | R E Au wM |
| Russ Chandler Stadium | 304 | -258 | Ferst Dr | R Au wM |
| 5th Street Bridge EB / WB | 491 / 520 | -240 / -252 | 5th St | Au C |
| Techwood & 5th North / South | 488 / 484 | -232 / -199 | Techwood Dr | R wM |
| Fowler Street NB / SB | 347 / 336 | -208 | Fowler St | C |
| Technology Square EB / WB | 701 / 699 | -237 / -250 | 5th St | Au C |
| College of Business | 886 | -233 | 5th St | Au C |
| Academy of Medicine | 934 | -429 | W Peachtree St | Au C |
| Publix at the Plaza | 801 | -665 | Peachtree Pl | Au C wM |
| MARTA Midtown Station | 1011 | -681 | Peachtree Pl | Au C wM |
| Clough Commons (turnaround) | 110 | -68 | 4th St | C |
| CRC & Stamps Health | -492 | -49 | Ferst Dr | B Au |
| Exhibition Hall | -482 | -29 | Ferst Dr | B Au N |
| Techwood Dr & Bobby Dodd Way | 494 | 34 | Techwood Dr | R wM |
| Techwood Dr & Field Residence Hall | 501 | 66 | Techwood Dr | R wM |
| Student Center / Ferst Dr & Student Center | -171 / -208 | 136 / 139 | Ferst Dr | B Au |
| Weber Building Loop (turnaround) | 29 | 167 | loop off Ferst Dr | B Au |
| Ferst Dr & Weber Building (shelter) | 34 | 208 | Ferst Dr | B |
| Ferst Dr & Cherry St | 171 | 263 | Cherry St | B |
| Brown Residence Hall | 501 | 310 | Techwood Dr | R wM |
| COP & North Ave | 476 | 442 | Centennial Olympic Park Dr | R B wM |
| North Avenue Apts (to East / West campus) | 515 / 516 | 492 / 524 | North Ave turnaround | B / R wM |

Off-campus stops (Atlantic Station 17th St stops, Northside Dr @ 10th St, Piedmont Rd, Emory) are in the JSON.

**Kendeda Building.** OSM `w977377065`, centroid about (-199, -455), 16 m tall. Its Stinger stop is on Ferst Drive
about 45 m south of the centroid at (-206, -409), served by Red, Gold, Green and Weekend Atlantic Station. The
October 2025 PTS notice names Kendeda among the places the seven Midtown/Tech Square buses connect [PTS-OCT25].

**Run times.** Tracker "seconds to next stop" values are typically 30–90 s on campus and 3–4 minutes on the long
legs (e.g. North Ave Apts → Brown 172 s, Publix → Tech Square WB 216 s) [TRK]. Over a loop that implies an average
of roughly 15–20 km/h including dwell (inferred).

## Frequencies and hours (fall and spring semester)

From the current Stinger page [PTS]. Frequency is the published "estimated" headway.

| Route | Weekday hours | Peak buses / headway | Off-peak |
|---|---|---|---|
| Gold | 5:15 a.m.–midnight | 4 buses, every 10 min (8 a.m.–5:30 p.m.) | 3 / 14 min (7–8 a.m., 5:30–7 p.m.); 2 / 20 min (6:30–7 a.m., 7–10 p.m.); 1 / 40 min (5:15–6:30 a.m., 10 p.m.–midnight) |
| Clough | 7:30 a.m.–midnight | 3 buses, every 8 min (10 a.m.–5:30 p.m.) | 2 / 12 min (7:45–10 a.m., 5:30–10 p.m.); 1 / 22 min (7:30–7:45 a.m., 10 p.m.–midnight) |
| Red | 7 a.m.–10 p.m. | 3 buses, every 10 min (7:30 a.m.–5 p.m.) | 2 / 14 min (7:15–7:30 a.m., 5–8 p.m.); 1 / 28 min (7–7:15 a.m., 8–10 p.m.) |
| Blue | 7 a.m.–10 p.m. | same as Red | same as Red |
| Green | 6:45 a.m.–7 p.m. | 2 buses, every 12 min (8:15 a.m.–7 p.m.) | 1 / 25 min (6:45–8:15 a.m.) |
| Northside–Atlantic Station | 7:15 a.m.–7 p.m. | 1 bus, every 20 min off-peak traffic, 30 min peak traffic | |
| Emory | 7:15 a.m.–7:15 p.m. | fixed timetable, about 15 trips each way | |
| Weekend Atlantic Station | Sat–Sun noon–4:30 p.m. | 1 bus, every 45 min | |
| Weekend Midtown | Sat–Sun noon–4:30 p.m. | 1 bus, every 45 min | |
| Weekend Gold / Red / Blue | Sat–Sun 8 p.m.–midnight (map says "starts at 7 p.m.") | 1 bus each, every 25 min | |

Summer: Gold 5:15 a.m.–10:30 p.m. (max 2 buses, 20 min); Red, Blue, Clough 1 bus 7 a.m.–10:30 p.m.
(28 / 28 / 22 min); Green 6:45 a.m.–10:15 p.m. [PTS].

**Peak weekday buses in service:** Gold 4 + Clough 3 + Red 3 + Blue 3 + Green 2 + Northside 1 + Emory 1 = about
**17** of a 25-bus fleet (Emory count inferred). For the game, a midday weekday campus view should have roughly
13–15 buses on the campus loops; nights after 10 p.m. only Gold and Clough (1 bus each); after midnight none.

Note: the live tracker's per-bus shift text (e.g. "Gold 4: 8:00am–12:00am", "Clough 3: 10:00am–12:00am") agrees
with these tables [TRK]. The October 2025 notice's 3:15 a.m. late service [PTS-OCT25] is superseded.

## Fleet

PTS: "nine hybrid buses" (low floors, boarding ramps) and "sixteen diesel buses" (wheelchair lifts), all with
automatic stop announcements and priority seating — **25 buses** [PTS].

### Hybrid: ENC (ElDorado National-California) E-Z Rider II, 35 ft — 9 buses (fleet nos. 2301–2309)

- Delivered from January 2023, first on the Gold Route; 35 ft, BAE Systems hybrid-electric drive; GPS geofence
  switches the bus to battery-only inside a "green zone" in the centre of campus (about 20% of a route) [MTM][HG-HYB].
- Low-floor heavy-duty transit bus: front door ahead of the front axle, rear (centre) door just ahead of the rear
  axle, flat front with large one-piece windscreen, two-bike rack on the front bumper, amber LED destination sign
  ("GOLD ROUTE"), long roof pod (batteries/HVAC) running about 80% of the roof, louvred engine/cooling grilles at
  the rear [photos].
- ENC spec for the 35 ft E-Z Rider II: body length 426.5 in (**10.83 m**), width 102 in (**2.59 m**), height
  with roof HVAC 128 in (**3.25 m**), wheelbase 220 in (**5.59 m**) [ENC].
- Fleet number visible: 2305 (white numerals by the front door, top) [photos].

### Diesel: StarTrans Senator II HD on International chassis — 16 buses (2201–2214 seen, PTS says 16)

- Launched July 2022 with GT's self-operation [HG-PTS]. The 2022 batch is listed as 2201–2214, StarTrans
  Senator II HD IC [CPTDB via search snippet; the page itself is behind a bot check and was not opened].
  Photo of bus **2201** in front of McCamish confirms the type: a body-on-chassis bus with a conventional
  International truck hood and grille (engine out front), one front-right door just behind the front wheel,
  high floor with a side wheelchair lift, square box body, 8 side windows per side [photos].
- Brochure: lengths 32 / 36 / 40 ft (wheelbase 234 / 276 / 305 in), width 96 in (**2.44 m**), height 128 in
  (**3.25 m**), Cummins ISB 300 hp, up to 45 passengers on the 40 ft [STB]. From the photo's proportions GT's are
  about **11–12 m** long, i.e. the 36 or 40 ft version (inferred; use 11.5 m).

### Livery (both types, same scheme)

Sampled from [photos] in shade and sun; snap to GT brand colours where close.

| Part | Photo | Use |
|---|---|---|
| Upper body and window surround band | `#DFE6E6` | white `#F2F2EE` |
| Waist band (below windows, full length; covers hood on the diesel) | `#B0A245`–`#B9A848` | Tech Gold `#B3A369` |
| Lower skirt (below the gold, about the lower third) | `#013063`–`#013266` | Navy `#003057` |
| Roof pod (hybrid) | `#B9A94D`–`#C8BD7D` | gold, same as band |
| Windows | `#151A1F` | near-black tinted glass |
| Destination sign | amber LED on black | `#FFB000` text, emissive at night |

- Gold/navy split rises in a diagonal step behind the rear door on the hybrid (gold band widens towards the rear).
- Large white "Stinger" script across the windows and gold band, mid-side; small "Georgia Tech" wordmark with GT
  logo on the white band near the rear; green "HYBRID" leaf mark on the navy skirt of hybrids. In game: block
  letters "STINGER" only, no logo, no Buzz [rules above].
- Route colour is not painted on the bus: only the destination sign changes ("GOLD ROUTE", "SPECIAL") [photos].
- Black front bumper and bike rack; aluminium wheels, black tyres.

## Stops (street furniture)

Main stops have small open-front bus shelters (e.g. the Ferst Dr shelter beside the Weber Building, the Weber and
Clough turnarounds) [PTS-OCT25]; most others are a pole sign at the kerb (inferred, not photographed for this note).
Turnarounds (Weber loop, Clough Commons, North Avenue Apartments) are short one-way loops off the main street;
their paths are in the JSON.

## Sources

- [PTS] Georgia Tech PTS, "Campus Bus – Stinger", https://www.pts.gatech.edu/parking-transportation/shuttles/stinger
  (fetched 4 Dec 2026; schedules, fleet sentence, holidays).
- [TRK] Georgia Tech live tracker (RideSystems), https://bus.gatech.edu/routes; route/stop JSON from
  `https://bus.gatech.edu/Services/JSONPRelay.svc/GetRoutesForMap` and `.../GetRoutesForMapWithScheduleWithEncodedLine`
  (fetched 4 Dec 2026).
- [MAP-WD] PTS, "Stinger Weekday Routes" map, updated 1 Aug 2026,
  https://www.pts.gatech.edu/files/2026/08/Stinger-Routes-Weekday-Combined-2026.png
- [MAP-WE] PTS, "Stinger Weekend Routes" map, https://www.pts.gatech.edu/files/2026/08/Stinger-Combined-Weekend.png
- [PTS-AUG25] PTS, "New Stinger and Stingerette Routes 2025", https://www.pts.gatech.edu/?p=6295
- [PTS-OCT25] PTS, "Stinger Route Update (Oct. 6, 2025)", https://www.pts.gatech.edu/2025/09/29/stinger-route-update-oct-6-2025
- [HG-HYB] GT Student Engagement, "Parking and Transportation Services launches new hybrid bus", 23 Jan 2023,
  https://students.gatech.edu/news/parking-and-transportation-services-launches-new-hybrid-bus (photos: hg.gatech.edu node 665019)
- [MTM] Mass Transit, "ElDorado National-California begins delivering E-Z Rider II buses to Georgia Institute of
  Technology", 6 Jan 2023, https://masstransitmag.com/home/press-release/21291748/
- [HG-TROL] GT, "Goodbye to an Icon" (Tech Trolley), 2021, https://hg.gatech.edu/node/645706
- [HG-PTS] GT, PTS moves to Infrastructure and Sustainability (mentions 2022 self-operation), 2023, https://hg.gatech.edu/node/668874
- [HG-APP] GT, TransLoc app introduced with the new bus fleet, Aug 2022, https://hg.gatech.edu/node/659430
- [photos] PTS "New Stinger Bus" (diesel 2201 at McCamish), https://www.pts.gatech.edu/group-67/ ; PTS
  `files/2025/08/Stinger-Photo.png` (hybrids 2305 + two more); hybrid photos from [HG-HYB].
- [ENC] ENC E-Z Rider II specification table as quoted by search (eldorado-ca.com/e-z-rider-ii, Wikipedia
  "ENC E-Z Rider"); length, width, height, wheelbase.
- [STB] Forest River, "StarTrans Senator II HD IC" brochure,
  https://forestriverbus.com/brochures/StarTrans-Senator-II-HD-IC-Brochure.pdf
- [CPTDB] cptdb.ca wiki "Georgia Tech Stinger Shuttle" (seen only as a search snippet).
