# The flying club's four aircraft: numbers for flight.js and models.js

Scope: the three aircraft added next to the Skyhawk (N885GT, club.md): a Piper J-3 Cub, a Cirrus SR22 and a Beechcraft
Baron G58. One of each kind: a tailwheel trainer with no flaps, a low-wing single with a castering nose wheel and a
parachute, and a twin with retractable gear. They are flying club aircraft in the game, not aircraft the real club owns.

Labels: **published** = a manual, specification sheet or type certificate data sheet; **secondary** = a reference book or
magazine figure; **estimated** = scaled from a drawing or photo, or reasoned. All speeds are knots (KCAS for the stall),
at maximum weight, sea level, standard day, unless said otherwise.

## Tail numbers

The FAA registry (N-number inquiry, 15 Dec 2026) lists these as not assigned: **N365GT** (the Cub), **N922GT** (the SR22),
**N558GT** (the Baron). Rechecked the same day at
`https://registry.faa.gov/AircraftInquiry/Search/NNumberResult?nNumberTxt=<number>` (a plain HTTP GET, no sign-in): the
result page reads "N365GT is Not Assigned/Reserved", and the same for N922GT and N558GT; the control N885GT reads "is
Assigned" (Cessna 172S, serial 172S9601). Spares, also not assigned then: N465GT, N238GT, N258GT, N965GT. Many nearby numbers are taken or
reserved (for example N22GT, N58GT, N65GT, N222GT, N550GT, N658GT), so these were checked one by one. The game paints
them as plain registration letters only: no maker names, logos or paint schemes of a real operator.

## flight.js rows (`TYPES`)

| | J3 | SR22 | G58 |
|---|---|---|---|
| mass kg (max) | 553 (1,220 lb) published | 1,633 (3,600 lb) published | 2,495 (5,500 lb) published |
| power hp | 65 published | 310 published | 2 x 300 published |
| wing area m2 / span m | 16.58 / 10.74 published | 13.46 / 11.65 published | 18.51 / 11.53 published |
| stall vs [clean, full flaps] | [33, 33] (no flaps) published 38 mph | [73, 61] published | [84, 73] clean estimated, flaps published |
| cruise [% power, ft, KTAS] | [77, 1000, 65] (2,150 rpm, 75 mph) published | [75, 8000, 180] published | [75, 6000, 202] published |
| best glide / Vy | 48 / 48 estimated / published | 88 / 108 published | 105 estimated / 105 published |
| climb ft/min | 450 published | 1,251 published | 1,700 published |
| ceiling ft | 11,500 published | 17,500 published | 20,688 published |
| take-off / landing ground roll ft | 370 / 290 secondary | 1,082 / 1,178 published | 1,373 / 1,440 published |
| rotate | 34 (39 mph lift-off) published | 73 estimated (see below) | 85 published |
| flaps deg | none | 32 (settings up, 50%, full) | 30 (up, approach, full) |

Game choices, not from a source:
- The Cub's top speed (published 87 mph, 76 kt) comes out at 74 kt from the cruise fit, within 5%.
- The Cub is trimmed hands off for 1.9 Vs (63 kt, near its cruise); the others for 1.6 Vs, as the Skyhawk.
- The Cub stands on its tailwheel at 12 degrees nose up and the tail lifts between about 11 and 18 kt; it rotates on
  the mains.
- The SR22's rotate speed: the POH's normal take-off is with 50% flaps, rotating at about 65-70 KIAS (secondary: pilot
  guides quoting the POH; not re-read in the POH itself). The game's take-off is flaps up, for which no rotate speed is
  published, so 73 kt (the clean stall at maximum weight) is an estimate; flight.js lifts off at about 77 kt with it.
- The SR22's nose wheel casters: it steers by braking one wheel, so a turn on the ground costs a little speed. Its
  approach speed shown with full flaps is 78 kt.
- The Baron's gear comes up and goes down by itself (`gearAuto`): up once 30 m up and climbing, down under 120 m when
  not climbing, with full flaps, or under 10 m. It takes 6 s each way and adds drag while down.

## models.js rows (`DIMS`)

| | J3 | SR22 | G58 |
|---|---|---|---|
| span / length / height m | 10.74 / 6.83 / 2.03 published | 11.65 / 7.90 / 2.70 published | 11.53 / 9.09 / 2.97 published |
| tailplane span m | 3.0 estimated | 4.01 published | 4.85 published |
| track / wheelbase m | 1.8 / 4.9 estimated | 2.77 / 2.21 published | 2.92 / 2.72 published |
| propeller m, blades | 1.83, 2 (wood, 72 in) published | 1.98, 3 published | 1.95, 3 published |
| tyre radius m | 0.22 estimated | 0.20 estimated | 0.26 (6.50-8 mains) published |

## Checks

- `test/flight.test.js`: each type's take-off and landing rolls, rotate speed, stall, cruise and climb within about 10%
  of the table, the Cub's stance and tail-up roll, the Baron's gear, the SR22's castering turn.
- `test/planes.test.js`: each model's span, length, height, track and propeller against the table; triangles and draw
  calls no more than the 182T it replaced (2,132 triangles, two draw calls).
