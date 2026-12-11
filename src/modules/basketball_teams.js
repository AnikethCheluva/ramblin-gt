// The teams of the basketball game: plain names and plain colours, no logos. test/basketball_teams.test.js checks the contrast.
// short name | full name | shirt and shorts | number | edges. Visitors of Atlanta play in their dark colour, or in white if that is red.
const NBA = `BOS|Boston Celtics|007A33|FFFFFF
BKN|Brooklyn Nets|1A1A1A|FFFFFF
CHA|Charlotte Hornets|006F85|FFFFFF
CHI|Chicago Bulls|F2F2EE|B10E30|1A1A1A
CLE|Cleveland Cavaliers|6F263D|FFB81C
DAL|Dallas Mavericks|00538C|FFFFFF
DEN|Denver Nuggets|0E2240|FEC524
DET|Detroit Pistons|1D42BA|FFFFFF
GSW|Golden State Warriors|1D428A|FFC72C
HOU|Houston Rockets|F2F2EE|B10E30
IND|Indiana Pacers|002D62|FDBB30
LAC|Los Angeles Clippers|12173F|FFFFFF
LAL|Los Angeles Lakers|552583|FDB927
MEM|Memphis Grizzlies|12173F|7AA5D8
MIA|Miami Heat|1A1A1A|F2F2EE|98002E
MIL|Milwaukee Bucks|00471B|EEE1C6
MIN|Minnesota Timberwolves|0C2340|78BE20
NOP|New Orleans Pelicans|0C2340|C8A96A
NYK|New York Knicks|00569A|FFFFFF|F58426
OKC|Oklahoma City Thunder|006AA7|FFFFFF|EF6A3A
ORL|Orlando Magic|0068AB|FFFFFF
PHI|Philadelphia 76ers|00559C|FFFFFF
PHX|Phoenix Suns|1D1160|FFFFFF|E56020
POR|Portland Trail Blazers|1A1A1A|F2F2EE|E03A3E
SAC|Sacramento Kings|5A2D81|FFFFFF
SAS|San Antonio Spurs|1A1A1A|C4CED4
TOR|Toronto Raptors|1A1A1A|F2F2EE|CE1141
UTA|Utah Jazz|002B5C|F9A01B
WAS|Washington Wizards|002B5C|FFFFFF|E31837`;
const kit = (row) => { const [short, name, shirt, number, trim = number] = row.split('|'); return { short, name, shirt: `#${shirt}`, number: `#${number}`, trim: `#${trim}` }; };
export const VISITORS = NBA.split('\n').map(kit);
// Tech plays in white at home, as it does, so Georgia keeps its red.
export const TECH = kit('GT|Georgia Tech|F2F2EE|003057|B3A369'), GEORGIA = kit('UGA|Georgia|BA0C2F|FFFFFF|1A1A1A'), ATLANTA = kit('ATL|Atlanta Hawks|C8102E|FFFFFF');
/** [home, visitors] of a place, for a match's random number: everybody in a party meets the same team. */
export const matchTeams = (place, seed) => (place === 'sf' ? [ATLANTA, VISITORS[(seed >>> 0) % VISITORS.length]] : [TECH, GEORGIA]);
/** The colour that stands for a team on a dark ground (score line, boards): the first of its colours that is neither white nor nearly black. */
export const banner = (t) => [t.shirt, t.trim, t.number].find((c) => lum(c) > 0.035 && lum(c) < 0.7) ?? t.number;
export const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
