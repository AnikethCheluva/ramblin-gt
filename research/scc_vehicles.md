# Student Competition Center vehicles: research notes

Research for the Student Competition Center (SCC) landmark and its collectable or drivable team vehicles. Researched
2 December 2026. Facts only, no code.

Conventions:

- **Local metres** follow DESIGN.md: +x is east, +z is south, and the origin is the centre of Tech Green.
- **Marking.** Facts carry a source key in brackets; the source list is at the end. **(inferred)** marks my own
  estimate. Where no published dimension exists, sizes come from the class rules or from photo scaling against people.
- **Logos.** Every car is covered in sponsor decals and most carry the interlocking GT mark. Do not model any of
  them. Use colour blocks, and put the team name and car number in plain block lettering only.
- **Photos** are not in the project. They are in
  `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/scc/`.
  Viewing copies, 900 px wide, are in `REFS/sm/` and crops are in `REFS/crops/`. Every photo listed was opened.

## The building

- **Name and identity:** Georgia Tech Student Competition Center, 575 14th Street NW. It is north-west of the main
  campus, near Hemphill Avenue [SCC][WP].
  - It opened in January 2011. It replaced the "Tin Building" and has more than five times the build and office
    space [WP].
  - It covers about 17,000 ft² (about 1,580 m²) [GTN].
- **In game:** OSM w43329453. It is about (-744, -1377) and 13 m tall.
- **Look (inferred):** a single-storey, high-bay light-industrial shed with several roll-up bay doors.
  - Do not model a large GT logo. I found no exterior photo, so the facade is inferred from the building type.
  - Inside, teams use machine shops and per-team bays. The EcoCAR photo shows a typical bay with white walls, a blue
    roll-up door and overhead hoists, but it was taken at GM's facility, not at the SCC (photo 13).
- **Teams in the building** (official SCC site, 2024–25) [SCC]:
  1. EcoCAR
  2. GT Motorsports
  3. GT Off-Road
  4. GT Solar Racing
  5. HyTech Racing
  6. RoboJackets
  7. Wreck Racing

  The 2018 Georgia Tech news feature lists the same seven teams [GTN].

### Checked and excluded

- **HyperJackets (Hyperloop):** the team site shows only a CAD render of its pod. It gives no SCC location and no
  evidence of a built pod or of 2025–26 activity [HJ].
- **Design Build Fly / SAE Aero:** an Aerospace Engineering team, based in AE spaces. It is not on the SCC team list.
  There is therefore no flying vehicle.
- **Human Powered Vehicle and Lunabotics:** I found no Georgia Tech team at the SCC.
- **RoboJackets:** at the SCC [RJ]. Only RoboRacing builds a vehicle (see vehicle 8). Its other subteams build
  combat or soccer robots, not vehicles.

### Aerial lineup reference

Photo 17 is the SCC drone shot of an October 2024 car show, held on a campus plaza with fountains. It shows the whole
fleet lined up, from back to front:

1. Wreck Racing's white car
2. Wreck Racing's black-and-gold 818
3. The solar car
4. HyTech
5. GT Motorsports
6. The Baja car
7. The grey Cadillac LYRIQ

This photo is the best single reference for relative sizes.

---

## Vehicles

### 1. HyTech Racing: HT09 (2025), Formula SAE Electric

- **Competition:** Formula SAE Electric (FSAE EV) at Michigan International Speedway. HT09 placed **3rd overall in
  2025** and 2nd in design, which ties the team's best result [HY][ME-HY].
- **Shape:** open-wheel, single-seat formula car.
  - It has a tall rear wing on two struts and a multi-element front wing with endplates.
  - Its tub has a full undertray and diffuser, and its sidepods are compound-curved carbon.
  - The driver's helmet shows above the cockpit, and a roll hoop sits behind the head.
- **Size:**
  - Wheelbase 1535 mm; track 1200 mm [HY].
  - Length about 2.9 m, width about 1.45 m, and height at the top of the wing about 1.25 m (inferred from FSAE
    norms and photos 1–2).
  - Mass 188 kg [HY].
- **Seats:** 1.
- **Power:** four AMK in-wheel motors of 33 kW peak each, limited to 80 kW from the accumulator. The accumulator is
  530 V and 6.3 kWh [HY].
  - Simulated top speed is 77 mph (34 m/s).
  - Measured acceleration is 1.15 g longitudinal and 1.8 g lateral [HY].
  - It is silent apart from an electric whine.
- **Number:** 204 in 2025; HT08 ran as 210 in 2024.
- **Livery** (photos 1, 2, 4):
  - Body: glossy black.
  - Stripe: a broad old-gold stripe sweeps from the nose back along the cockpit side, edged by a thinner white
    stripe.
  - Rear wing: black, with endplates in black, gold and white sweeps. The number is in black on a white panel.
  - Front wing endplates: black with gold text.
  - Wheels: black or bronze rims on black Goodyear slicks.
  - Ear-cue: a high-voltage indicator light on the roll hoop (inferred, from FSAE EV rules).
- **Distinctive:** the tallest wing in the lineup and the cleanest glossy black and gold.

### 2. GT Motorsports: 2025 car #38, Formula SAE (combustion)

- **Competition:** Formula SAE Michigan, with about 120 international teams. It placed **3rd overall in 2025**, a
  historic podium for the team [ME-MS][ASME].
  - The team does not publish a car name, so call it "GTMS car 38".
- **Shape:** an open-wheel single-seater like HyTech's, with a large multi-element rear wing on end plates and a
  wide front wing.
  - Its old-gold main roll hoop is very visible, rising in a gold arch above the helmet (photo 18).
- **Size (inferred):** FSAE class. Length about 2.9 m, width about 1.45 m, wheelbase about 1.55 m, height at the wing
  about 1.25 m.
- **Seats:** 1.
- **Power:**
  - Engine: a high-revving four-cylinder motorcycle engine of about 600 cc. It makes about 120 hp in the bike and
    about 80 hp in the car because of the FSAE intake restrictor [GTMS-PT].
  - Top speed: about 70 mph (31 m/s) (inferred, from the class).
  - Sound: a loud, screaming inline-four.
- **Livery** (photos 18, 19):
  - Body: exposed black carbon check weave, painted as a dark grey and black two-tone in the shader.
  - Trim: metallic old-gold on wing element edges, nose sides, sidepod tops and the roll hoop.
  - Number: 38 in black inside a white roundel on the engine cover.
  - Wheels: black.
- **Distinctive:** use the gold roll hoop and bare carbon to tell it from HyTech's glossy striped body.
- **Older car:** a 2018-era GTMS car ran as #70 in matte black with a gold body flank and a gold front wing
  (photo 3). That was the old look.

### 3. GT Solar Racing: SR-4 "Aurora" #49, solar multi-occupant vehicle

- **Competition:**
  - American Solar Challenge (ASC) and Formula Sun Grand Prix (FSGP), Cruiser/MOV class.
  - It placed 3rd at FSGP 2025 with 170 miles [ECE].
  - Per the team site it **won FSGP 2026** and then placed 3rd at ASC 2026 over 1,622 miles. It was retired after
    the 2026 season [GTSR].
  - Its successor, SR-5 "Halo", is a single-seat carbon monohull in design and fabrication for FSGP 2027 [GTSR5].
  - For 2025–26, Aurora is the car to build.
- **Shape:** a long, low, white teardrop "pod" on four wheels.
  - The nose and tail are rounded, and the front wheels sit in bulbous fairings blended into the nose.
  - The canopy is a dark glass bubble at the front.
  - Two large side doors have black outlines and black-framed windows.
  - The roof is a flat, slightly domed deck covered by the solar array, which shows as dark blue-black cells in the
    aerial view (photo 17).
- **Size:**
  - Not published. Estimated at about 5.0 m long, 1.8 m wide and 1.15 m tall, with a wheelbase of about 3.0 m
    (inferred, from the ASC MOV 5 m limit and photo 7 against people).
  - Its wheels are small, narrow and white-rimmed, with low-profile tyres.
- **Seats:** 4, as a multi-occupant vehicle [GTSR4].
- **Power:**
  - Custom in-hub radial-flux motors and a 1.2 kW solar array.
  - A 14 kWh lithium-ion pack, charged in 3 hours [GTSR4].
  - Top speed 65+ mph [GTSR4]. In races it cruises at about 40–50 mph.
- **Livery** (photos 7, 8, 17):
  - Body: gloss white overall.
  - Nose and tail: old gold and navy-blue **hexagon honeycomb** blocking. The front wheel pods are navy, ringed by
    gold hexes.
  - Number: navy "49" on a white hexagon near the tail.
  - Lettering: a small "AURORA" in navy along the lower rear sill.
  - There is a bee-mascot decal, but do not copy it; the honeycomb already reads as Yellow Jackets.
- **Distinctive:** the solar roof (dark cells in a grid), the honeycomb nose and the four-seat pod. It is the most
  unusual silhouette in the lineup.

### 4. Wreck Racing: "Conquest TS4" #42, $2000 Challenge

- **Competition:** the Grassroots Motorsports $2000 Challenge, which combines autocross, drag racing and a concours
  for cars built for under $2000.
  - Wreck Racing's ninth car debuted in March 2025 and placed **4th** [WR][WR-TS4].
- **Shape:** a 1987 Chrysler Conquest TSi, a wedge-nosed 1980s hatchback coupe.
  - It has square pop-up-style headlight pods on the bonnet corners and a large flat front splitter.
  - The rear hatch has a fixed rear wing lip.
  - An intake pipe pokes out of the bonnet, and the box flares are wide.
- **Underneath:** a custom chassis, subframes and double-wishbone suspension around an Audi S4 4.2 L V8 with a
  6-speed manual and AWD [WR-TS4].
  - The stock B6 S4 makes about 340 hp (inferred, from the stock spec).
- **Size:** a Conquest TSi is about 4.32 m long, 1.74 m wide and 1.29 m tall, with a 2.44 m wheelbase (stock
  figures, inferred from the model spec).
- **Seats:** 2.
- **Livery** (photos 9, 10):
  - Upper body and roof: white.
  - Lower half: navy, with a thin old-gold stripe on the swage line between them.
  - Front: a black splitter and black lower bumper.
  - Number: "42" with "GTUS" (the class) on a white door panel.
  - Wheels: white multi-spoke.
  - Lettering: "WRECK RACING" in white on the navy lower door.
- **Older car:** Wreck Racing also keeps the **"818 ZX"**, a black car with a gold lower body (photo 16, ran as
  #818). It is the black-and-gold car in photo 17. That was the previous build, so use it as an optional extra.

### 5. GT Off-Road: 2025 Baja SAE car #149

- **Competition:** Baja SAE, an off-road endurance race over jumps, rocks, mud and hill climbs.
  - The team placed 7th of 107 at Baja SAE Williamsport in 2024 [GTOR]. Its 2026 events include Baja SAE Oregon.
- **Shape:** an exposed tube-frame dune buggy.
  - The front is a tall triangular roll cage with a raked nose and a flat front skid box.
  - It has double A-arm front suspension and three-link trailing-arm rear suspension, with long coil-over shocks
    [GTOR].
  - Its four big knobbly tyres stick out wide of the frame, and the firewall panel behind the seat carries the
    number.
- **Size:**
  - Baja class: about 2.1 m long, 1.6 m wide (the rule maximum is 162 cm) and 1.5 m tall at the cage.
  - Wheelbase about 1.5 m; ground clearance about 0.3 m (inferred, from class norms and photos).
  - Suspension travel is large, about 0.25–0.3 m at the wheel (inferred).
- **Seats:** 1.
- **Power:** a "competition standard" Rehlko (Kohler) 15 hp single [GTOR], with a custom gearbox and an
  electronically controlled CVT.
  - Real top speed is about 35–40 mph (inferred, from the class).
- **Livery** (photos 5, 6, 14, 15):
  - Frame: raw grey or bronze steel tube.
  - Panels: dark navy or black side and nose panels and a black firewall plate with a white "149".
  - Mud: in every photo it is coated in brown mud. Paint a mud gradient on the lower half.
- **Distinctive:** jumps with all four wheels in the air (photos 5, 6). This is the off-road toy.

### 6. EcoCAR (Georgia Tech): re-engineered 2023 Cadillac LYRIQ, EcoCAR EV Challenge

- **Competition:** the EcoCAR EV Challenge (DOE, GM and MathWorks), run from 2022 to 2026.
  - Georgia Tech **won Year Four (the final year) in May 2026** with 867 of 1000 points [AVTC][ECE-ECO].
  - The team added a front motor and a clutch-enabled rear motor for AWD, plus automated driving and one-pedal
    driving [ECE-ECO].
  - It runs as a Georgia Tech VIP class [SCC].
- **Shape:** a large, sleek electric crossover SUV.
  - The roof is long and slopes down to a steep hatch.
  - Its tall, flat nose carries a full-width black "grille" panel, with vertical light blades at the corners.
- **Size:** LYRIQ stock is about 5.00 m long, 1.98 m wide and 1.62 m tall, with a 3.09 m wheelbase (inferred, from
  the stock spec).
- **Seats:** 5.
- **Power:**
  - Stock it has a single rear motor of about 255 kW. The Georgia Tech car adds a front motor.
  - It is limited to road-car speeds, about 120 mph (inferred, from the stock spec).
- **Livery** (photos 13, 17):
  - Body: satin grey with a black roof and black glass.
  - Doors: a teal-to-aqua wrap panel along the doors, with competition-name lettering. Do not copy the competition
    or sponsor marks; a plain aqua door band is enough.
- **Distinctive:** the only "normal" road car in the lineup, and the biggest.

### 7. Wreck Racing extra: the 818 ZX (optional)

See vehicle 4. It is a black coupe with a gold lower half and black wheels, numbered 818 (photo 16).

### 8. RoboJackets RoboRacing: autonomous go-kart (optional, low priority)

- **Team:** RoboRacing meets at the SCC [RJ].
- **Competition:** since 2021 it builds a **self-driving electric go-kart** for the EV Grand Prix autonomous division,
  now called the Autonomous Karting Series. It also builds 1/10-scale autonomous cars for RoboRacer [RJ].
  - In 2014 it built a fully autonomous Ramblin' Wreck replica for the Homecoming parade [RJ].
- **Look (inferred, no current kart photo was found):**
  - A standard EVGP kart with a black frame and a seat.
  - A sensor mast on top with a lidar puck and a camera box. A gold seat or bodywork works as GT colour.
  - Size about 1.8 × 1.2 × 1.0 m (with the mast).
- **Seats:** 0–1. It drives itself; the EVGP kart has a seat but is raced autonomously.
- **Speed:** about 20–30 mph.

---

## Photos viewed

All of these are in `REFS`. The viewing copies are in `REFS/sm/`.

1. `endurance.png`: HyTech HT09 #204 at FSAE EV 2025, side view [HY]
2. `210.jpg`: HyTech HT08 #210 at 2024 FSAE EV [HY]
3. `IMG_0451-1.jpg`: GT Motorsports team with car #70, black and gold, at an older Michigan event [SCC]
4. `IMG_0596.jpg`: HyTech team with #210 at Michigan International Speedway [SCC]
5. `even_more_epic_car_shot.jpg`: GTOR #149 airborne [GTOR]
6. `gallery_1.jpg`: GTOR #149 jump, front view [GTOR]
7. `sr4-1-1536x864.jpg`: SR-4 Aurora #49 side view with the team [GTSR4]
8. `sr4-2-1536x864.jpg`: Aurora at 3/4 front, showing the canopy and wheel pods [GTSR4]
9. `DSC_1157-scaled.jpg`: Conquest TS4 front, showing the white body, splitter and bonnet intake [WR-TS4]
10. `IMG_9959-1.jpg`: Conquest TS4 #42 side, showing the white, navy and gold blocking [WR-TS4]
11. (unused number)
12. (unused number)
13. `53723861756_2ee98b56d3_o.jpg`: EcoCAR team with the LYRIQ in a GM bay, showing the grey body and aqua wrap [SCC]
14. `GTOR.jpg`: GTOR team on a muddy car #106 [SCC]
15. `gallery_2.jpg`: GTOR #104 during a tow event [GTOR]
16. `DSC07530.jpg`: Wreck Racing team with the black and gold 818 ZX [SCC]
17. `dji_fly_…-1024x576.jpg` and `crops/aerial_lineup.jpg`: drone shot of the SCC fleet lineup [SCC]
18. `gtms5.jpg`: GTMS 2025 car head-on, showing the gold hoop and carbon wings [ME-MS]
19. `gtms3.jpg`: GTMS #38 engine cover, showing the white roundel and gold edges [ME-MS]
20. `IMG_2060-1024x723.jpg`: RoboJackets with combat robots, no vehicle [SCC]

`2024-race-team-gtsr-1.jpg` is also in `REFS` but was not opened, so it is not a listed source.

## Sources

- [SCC] https://scc.gatech.edu/
- [WP] https://en.wikipedia.org/wiki/Student_Competition_Center
- [GTN] https://www.news.gatech.edu/features/hidden-georgia-tech-student-competition-center (via search summary)
- [HY] https://hytechracing.gatech.edu/cars
- [ME-HY] https://www.me.gatech.edu/news/hytech-racing-finishes-third-formula-sae-ev-2025
- [ME-MS] https://www.me.gatech.edu/news/georgia-tech-motorsports-races-historic-podium-finish-formula-sae-michigan
- [ASME] https://www.asme.org/topics-resources/content/driven-engineering-advances-gt-motorsports
- [GTMS-PT] https://www.gtms.gatech.edu/powertrain (via search summary)
- [GTSR] https://gtsolar.org/
- [GTSR4] https://gtsolar.org/cars/sr-4.html
- [GTSR5] https://gtsolar.org/cars/sr-5.html
- [ECE] https://ece.gatech.edu/news/2025/07/sun-powered-and-speed-obsessed-georgia-tech-solar-racing-team-clinches-podium-finish
- [WR] https://wreckracing.gatech.edu/uncategorized/wreck-racings-conquest-ts4-takes-fourth-at-2025-2000-challenge
- [WR-TS4] https://wreckracing.gatech.edu/competition-cars/conquest-ts4/
- [GTOR] https://gtor.gatech.edu/
- [AVTC] https://avtcseries.org/news-media/georgia-tech-wins-the-final-year-of-ecocar-challenge/
- [ECE-ECO] https://ece.gatech.edu/news/2025/07/strong-year-three-finish-sets-ecocar-team-final-push
- [RJ] https://robojackets.org/ and https://wiki.robojackets.org/IARRC (via search summary)
- [HJ] https://hyperjackets.gatech.edu/
