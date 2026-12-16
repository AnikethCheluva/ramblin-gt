// What is new: the pages of the update card, in the shape of the welcome pages ([title, picture, extra, ...lines]). welcome.js
// shows them after Play (save 'news' = its NEWS; first: only the newest page) and loads this file only then, with the pictures: none of it is in the boot.
// Pictures: assets/news, 640x360 WebP taken in the game. The last line of a page is its waypoint button (welcome.js, data-wl="pin").
// use: how to start a thing where you stand ("press Q" or "tap the gold button").
const PAGES = (use) => [
  ['The Airport', 'airport', 'Airliners parked at a concourse of Hartsfield-Jackson, the control tower behind', [475.2, 2258.4, 'Five Points Station'],
    'Ride the Red or Gold Line south from Five Points to Hartsfield-Jackson, the world\'s busiest airport. MARTA is the only way there.',
    'Walk the terminal and the concourses and watch the planes land, taxi and take off: real flights from live data when it is available.',
    'Then walk out to the hangar on Ramp 20 and look inside.'],
  ['Basketball', 'basketball', 'Georgia Tech players work the ball inside against Georgia defenders on the court of McCamish Pavilion', [383, -726, 'McCamish Pavilion'],
    'Georgia Tech against Georgia: a whole game on the court of McCamish Pavilion.',
    `Walk to its door and ${use}. Pick Freshman, Sophomore or Senior, and play alone or in a party.`],
  ['Football', 'football', 'Georgia Tech and Georgia players in the middle of a play on the field of Bobby Dodd Stadium', [413.95, 238.85, 'Bobby Dodd Stadium'],
    'Georgia Tech against Georgia on the field of Bobby Dodd Stadium: run, pass and tackle.',
    `On foot, go to the middle of the field and ${use}.`],
  ['Baseball', 'baseball', 'The pitcher throws, and the ball is on its way to the batter at Russ Chandler Stadium', [174.5, -340, 'Russ Chandler Stadium'],
    'Georgia Tech against Georgia at Russ Chandler Stadium: pitch, swing and run the bases.',
    `On foot at the main gate on Cherry Street, or on the field, ${use}.`],
  ['Last Jacket Standing', 'paint', 'A jacket glides down into the round over downtown, the wall of paint closing in behind', [-36, -30, 'Last Jacket Standing'],
    'A paintball battle over the whole map. 32 jackets drop from the Hive, the paint closes in, and the last squad up wins.',
    `On foot on Tech Green, at the pink beam, ${use}. Solo, Duos or Squads.`],
  ['Krog Street', 'krog', 'The painted walls of the Krog Street Tunnel, under the rail bridge', [3076, 1990, 'Krog Street Market'],
    'The Krog Street Tunnel with its painted walls, the food hall of Krog Street Market and the BeltLine beside them.',
    'Walk in: the hall is open. It is east of downtown, a ride on the rocket bike.'],
  ['Ponce', 'ponce', 'Ponce City Market and its tower on Ponce de Leon Avenue, downtown behind', [2915, 150, 'Ponce City Market'],
    'Ponce City Market and its food hall, Ponce de Leon Avenue and the Plaza Theatre.',
    'Walk in at its doors: the food hall is open. It is east of Midtown, by the BeltLine.'],
  ['Ride the MARTA', 'marta', 'A train on the raised track over a street east of downtown', [973, 107.6, 'North Avenue Station'],
    'Nine stations to ride between, and the trains run on the clock: one comes every two minutes.',
    `Go to a green station pin on the map and ${use} at the door. On the platform, walk in at an open train door or ${use}. Do the same to get off.`],
];

export const pages = (use, first) => PAGES(use).slice(0, first ? 1 : undefined).map(([title, pic, alt, [x, z, l], ...lines]) => [title,
  `<img src="./assets/news/${pic}.webp" alt="${alt}" width="640" height="360" decoding="async">`, '', ...lines,
  `<button type="button" class="rb-btn" data-wl="pin" data-x="${x}" data-z="${z}" data-l="${l}">Waypoint to ${l}</button>`]);
