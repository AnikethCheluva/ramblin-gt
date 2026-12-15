// All controls, once. The line at the bottom of the screen shows the rows of what you do now, the Controls sheet shows every
// row (ui.js). The keys are read from KEYMAP: move one there and both follow.
import { CARDS, HANDS, KEYMAP } from '../core/input.js';

export const CHUTE_MAX = 600;   // m above the ground: higher up the rockets' parachute stays in (it would hang for half an hour)

// A row: [actions of KEYMAP or key codes (or a text, where it is no key of it; SLOT is the hotbar number that puts you back on foot), its
// word on the line, its words on the sheet, actions whose keys the sheet shows beside]. The sheet shows a row once, where it comes first.
const SLOT = 'walk', WASD = ['forward', 'left', 'back', 'right'];
const LOOK = ['Mouse', 'look', 'Look'], MOVE = [WASD, 'move', 'Move'], RUN = [['sprint'], 'run', 'Run'], JUMP = [['jump'], 'jump', 'Jump'], USE = [['interact'], 'use', 'Use doors, cars and signs'];
const DRIVE = [WASD, 'drive', 'Drive'], FAST = [['sprint'], 'fast', 'Fast'], DRIFT = [['jump'], 'drift', 'Drift'], PEDAL = [WASD, 'pedal', 'Pedal and steer'], OFF = [['interact'], 'get off', 'Get off'];
const CHAT = [['chat'], 'chat', 'Chat'], MAP = [['map'], 'map', 'Campus map'], GARAGE = [['inventory'], 'garage', 'Garage: all your vehicles'], PAUSE = [['menu'], 'pause', 'Pause. Also to quit a minigame'];
const BACK = [['reset'], 'back on course', 'Autocross, Baja, Parade: back on course'];
const CAR = [DRIVE, FAST, [['interact'], 'get out', 'Get out'], CHAT, DRIFT, [['horn'], 'horn', 'Horn']];
// The team sports: the right hand's keys on the line (HANDS, CARDS), the old ones beside them on the sheet
const hand = (...a) => a.flatMap((x) => Object.keys(HANDS).filter((c) => HANDS[c] === x)), THROW = ['slot1', 'slot2', 'slot3'];

// mode -> [its heading on the sheet, its rows, the most needed first: a narrow window shows fewer]
export const CONTROLS = {
  any: ['Everywhere', [LOOK, USE, MAP, [['scan'], '', 'Tech Scan: names the buildings'], GARAGE, ['1 to 0', '', 'Hotbar: pick a vehicle'], [['logbook'], '', 'Logbook'],
    CHAT, [['party'], '', 'Party: play a game together'], [['reset'], '', 'Hold: back to Tech Green'], PAUSE]],   // on the sheet only
  walk: ['On foot', [MOVE, RUN, JUMP, USE, CHAT, GARAGE, MAP]],
  room: ['', [MOVE, RUN, JUMP, USE, CHAT, MAP]],
  train: ['', [MOVE, OFF, LOOK, CHAT, MAP]],
  buzz: ['Buzz', [[WASD, 'fly', 'Fly'], [['jump'], 'up', 'Up'], [['down'], 'down', 'Down'], FAST, CHAT, [SLOT, 'walk', 'Land and walk'], [['fire'], 'sting', 'Sting'], [['ability'], 'swarm', 'Swarm']]],
  bike: ['Rocket bike', [[WASD, 'ride', 'Ride'], [['sprint'], 'boost', 'Rocket boost'], [SLOT, 'get off', 'Get off'], CHAT, MAP]],
  trike: ['Trike', [PEDAL, [['sprint'], 'stand up', 'Stand up, for speed'], OFF, CHAT, [['horn'], 'bell', 'Bell'], MAP]],
  drive: ['Cars', [...CAR, [['reset'], 'home', 'Back to its garage'], MAP]],
  away: ['', [...CAR, MAP]],   // at the airport (src/airport/area.js): R takes no car home from there
  ride: ['Passenger', [LOOK, [['interact'], 'get out', 'Get in at another player\'s Wreck, LYRIQ, solar car or Conquest, and out again'], CHAT, MAP]],
  transit: ['', [LOOK, OFF, CHAT, MAP]],
  pad: ['YJSP rockets', [[['jump'], 'launch', 'Launch: burns the engine'], [['left', 'right'], 'turn', 'Turn'], [['interact'], 'get out', 'Get out, on the ground'], CHAT, MAP]],
  flight: ['', [[['jump'], 'burn', 'Burn'], [WASD, 'steer', 'W noses over, S pulls up'], [['down'], 'parachute', 'Parachute. It also opens by itself near the ground'], CHAT]],
  high: ['', [[['jump'], 'burn', 'Burn'], [WASD, 'steer', 'W noses over, S pulls up'], CHAT, PAUSE]],   // too high for the parachute
  chute: ['', [[['left', 'right'], 'turn', 'Parachute: turn'], [['forward'], 'faster', 'Parachute: glide faster'], [['back'], 'brake', 'Parachute: brake, and flare near the ground'], CHAT, LOOK, MAP]],
  caps: ['', [[['left', 'right'], 'drift', 'SR22 parachute: drift'], CHAT, LOOK, MAP]],
  plane: ['Flying club', [[['forward', 'back'], 'pitch', 'W nose down, S nose up'], [['left', 'right'], 'roll', 'Bank: the rudder follows'], [['sprint'], 'power', 'More power'], CHAT,
    [['down'], 'less power', 'Less power'], [['jump'], 'brakes', 'Wheel brakes'], [['ability'], 'flaps', 'Flaps, a notch at a time (the Cub has none; the Baron\'s gear is automatic)'], [SLOT, 'get out', 'Get out, stopped on the ground']]],   // ui.js shows it on the sheet once one is owned
  // minigames where a key means something else
  race: ['Minigames', [MOVE, [['sprint'], 'sprint', 'Races on foot: sprint'], JUMP, CHAT, PAUSE]],
  food: ['', [MOVE, RUN, [['fire'], 'throw', 'Dining Wars: throw food'], USE, CHAT, PAUSE, JUMP]],
  kick: ['', [[['jump'], 'aim, then kick', 'Eighteen Straight: aim, then kick'], CHAT, PAUSE]],
  shoot: ['', [[['jump'], 'hold, let go on green', 'Rooftop hoops: hold, let go on green'], CHAT, PAUSE]],
  ball: ['', [MOVE, RUN, [hand('jump'), 'act', 'Football: snap, kick, dive at the runner', ['jump']], CHAT, [hand(...THROW), 'throw', 'Football: throw to that player. A play: the key on its card', THROW],
    [hand('interact'), 'switch', 'Football: switch player', ['interact']], PAUSE]],
  court: ['', [MOVE, RUN, [hand('jump'), 'shoot', 'Basketball: hold, let go on green. Without the ball: jump and block', ['jump']], CHAT, [hand('interact'), 'pass', 'Basketball: pass. Without the ball: switch player', ['interact']],
    [hand('fire'), 'steal', 'Basketball: reach for the ball', ['fire']], PAUSE, [hand('slot1', 'slot2'), 'pass to', 'Basketball: pass to that player', ['slot1', 'slot2']]]],
  bat: ['', [[WASD, 'aim', 'Baseball: aim. The mouse does it, too'], [hand('jump'), 'swing, throw, dive', 'Baseball: swing, throw, dive for the ball. Or click', ['jump']], CHAT,
    [CARDS.slice(0, 4), 'pitch', 'Baseball: throw that pitch (the key on its card). 1 to 4 only pick it'], PAUSE]],
  heist: ['', [[WASD, 'fly', 'Fly'], [['interact'], 'pass', 'Steal the T together: pass the T to the teammate nearest the middle of the view'],
    [['fire'], 'distract', 'Steal the T together: wave, and the searchlights near you turn to you'], CHAT, [['jump'], 'up', 'Up'], [['down'], 'down', 'Down'], [['sprint'], 'fast', 'Fast, but not with the T']]],
  mini: ['', [PEDAL, [['sprint'], 'stand up', 'Mini 500: stand up, 1.5 s at most'], [['interact'], 'pit stop', 'Mini 500: hold in the pit box'], CHAT, [['reset'], 'last gate', 'Mini 500: back to the last gate'], PAUSE]],
  course: ['', [DRIVE, FAST, CHAT, BACK, DRIFT, PAUSE]],
  parade: ['', [DRIVE, [['horn'], 'klaxon', 'Wreck Parade: klaxon at the crowds'], BACK, CHAT, PAUSE]],
};

// The running game (ctx.activity.name) to its rows, by what it is played in. A game that is not here keeps those of its mode.
export const GAMES = {
  walk: { 'Late for Class': 'race', 'Pi Mile': 'race', 'Freshman Cake Race': 'race', 'Dining Wars': 'food', 'Eighteen Straight': 'kick', 'Rooftop hoops': 'shoot', Football: 'ball', Basketball: 'court', Baseball: 'bat' },
  trike: { 'Mini 500': 'mini' },
  buzz: { 'Steal the T together': 'heist' },
  drive: { Autocross: 'course', 'Baja course': 'course', 'Wreck Parade': 'parade' },
};
const MODES = { walk: 'walk', buzz: 'buzz', 'rocket-bike': 'bike', trike: 'trike', wreck: 'drive', ride: 'ride', stinger: 'transit', streetcar: 'transit', 'veh:skyview': 'transit' };
const PHASES = { pad: 'pad', fly: 'flight', chute: 'chute' };   // rockets.js
// An activity's controls(mode) where R takes no car home (src/airport/area.js): the car rows without it, else those of the mode.
export const noHome = (mode) => ((MODES[mode] || (mode.startsWith('veh:') ? 'drive' : '')) === 'drive' ? 'away' : '');

export function controlsNow({ avatar: { mode }, activity, inside, marta, rockets, planes }) {   // -> a key of CONTROLS, '' for none
  const own = activity?.controls?.(mode);   // a game with rows of its own (paint.js adds them to CONTROLS)
  if (own) return own;
  const m = MODES[mode] || (mode.startsWith('veh:') ? 'drive' : ''), game = GAMES[m]?.[activity?.name];
  if (game) return game;
  if (mode === 'walk' && inside) return inside.key === 'marta' && marta?.train != null ? 'train' : 'room';
  if (mode.startsWith('plane:')) { const q = planes?.state(); return q?.chute ? 'chute' : q?.caps ? 'caps' : 'plane'; }
  if (mode.startsWith('rocket:')) { const r = rockets?.state(mode.slice(7)); return r?.phase === 'fly' && r.agl >= CHUTE_MAX ? 'high' : PHASES[r?.phase] || ''; }
  return m;
}

const NAMES = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: 'Left', ArrowRight: 'Right', ShiftLeft: 'Shift', ShiftRight: 'Shift', NumpadEnter: 'Enter', Escape: 'Esc', Semicolon: ';', Quote: "'" };
// The game reads keys by their place, so a letter is named as it is printed there (AZERTY: ZQSD), where the browser tells.
try { globalThis.navigator?.keyboard?.getLayoutMap?.().then((m) => { for (const c of [...Object.keys(KEYMAP), ...Object.keys(HANDS), ...CARDS]) if (/^(Key|Semicolon|Quote)/.test(c) && /^[!-~]$/.test(m.get(c) || '')) NAMES[c] = m.get(c).toUpperCase(); }, () => {}); } catch {}
const codes = (a) => (/^[A-Z]/.test(a) ? [a] : Object.keys(KEYMAP).filter((c) => KEYMAP[c] === a)), name = (code) => NAMES[code] || code.replace(/^(Key|Digit)/, '');   // a: an action or a code
export const keyName = name;
// The keys of a row: all of them for the sheet (not the arrows beside WASD: a setting), the first of each action for the line.
export const keysOf = ([what, , , old = []], slot) => (Array.isArray(what) ? [...new Set([...what, ...old].flatMap((a) => codes(a).filter((c) => !c.startsWith('Arrow')).map(name)))] : [what === SLOT ? slot : what]);
export const capOf = ([what], slot) => (Array.isArray(what) ? what.map((a) => name(codes(a)[0])).join(/^[A-Z]/.test(what[0]) ? ' ' : '') : keysOf([what], slot)[0]);   // WASD, but U I O
