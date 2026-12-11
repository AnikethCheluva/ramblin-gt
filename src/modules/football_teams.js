// The teams of the football game: plain names and plain colours, no logos. test/football_teams.test.js checks the contrast.
// [short name, full name, helmet, trousers, numbers and sleeve bands]. Visitors of Atlanta all play in a white shirt.
const WHITE = '#F2F2EE';
const NFL = `ARI|Arizona Cardinals|F2F2EE|97233F|97233F
BAL|Baltimore Ravens|17151F|17151F|241773
BUF|Buffalo Bills|F2F2EE|00338D|00338D
CAR|Carolina Panthers|BFC0BF|BFC0BF|0071AE
CHI|Chicago Bears|0B162A|0B162A|0B162A
CIN|Cincinnati Bengals|FB4F14|1A1A1A|1A1A1A
CLE|Cleveland Browns|FF3C00|311D00|311D00
DAL|Dallas Cowboys|B0B7BC|B0B7BC|003594
DEN|Denver Broncos|0A2343|0A2343|C03C0A
DET|Detroit Lions|B0B7BC|0070AD|0070AD
GB|Green Bay Packers|FFB612|FFB612|203731
HOU|Houston Texans|03202F|03202F|A71930
IND|Indianapolis Colts|F2F2EE|F2F2EE|002C5F
JAX|Jacksonville Jaguars|101820|006778|006778
KC|Kansas City Chiefs|E31837|E31837|C8102E
LV|Las Vegas Raiders|A5ACAF|A5ACAF|101010
LAC|Los Angeles Chargers|F2F2EE|FFC20E|0072B0
LAR|Los Angeles Rams|003594|FFD100|003594
MIA|Miami Dolphins|F2F2EE|00787F|00787F
MIN|Minnesota Vikings|4F2683|4F2683|4F2683
NE|New England Patriots|B0B7BC|0A2343|0A2343
NO|New Orleans Saints|D3BC8D|D3BC8D|101820
NYG|New York Giants|0B2265|A5ACAF|0B2265
NYJ|New York Jets|125740|125740|125740
PHI|Philadelphia Eagles|004C54|101820|004C54
PIT|Pittsburgh Steelers|101820|FFB612|101820
SF|San Francisco 49ers|B3995D|B3995D|AA0000
SEA|Seattle Seahawks|0A2343|0A2343|2F7D1F
TB|Tampa Bay Buccaneers|5B5048|5B5048|C30A0A
TEN|Tennessee Titans|0C2340|4B92DB|0C2340
WAS|Washington Commanders|5A1414|FFB612|5A1414`;
const kit = (short, name, helmet, shirt, trousers, number, trim = number) => ({ short, name, helmet, shirt, trousers, number, trim });
export const VISITORS = NFL.split('\n').map((row) => { const [s, n, h, t, c] = row.split('|'); return kit(s, n, `#${h}`, WHITE, `#${t}`, `#${c}`); });
// Tech plays in white at home, as it does, so Georgia keeps its red.
export const TECH = kit('GT', 'Georgia Tech', '#B3A369', WHITE, '#B3A369', '#003057'), GEORGIA = kit('UGA', 'Georgia', '#BA0C2F', '#BA0C2F', '#C4C7C9', WHITE, '#1A1A1A');
export const ATLANTA = kit('ATL', 'Atlanta Falcons', '#17171A', '#1B1B1F', '#F2F2EE', WHITE, '#C8102E');
/** [home, away] of a place, for a match's random number: everybody in a party gets the same visitors. */
export const matchTeams = (place, seed) => (place === 'mb' ? [ATLANTA, VISITORS[(seed >>> 0) % VISITORS.length]] : [TECH, GEORGIA]);
