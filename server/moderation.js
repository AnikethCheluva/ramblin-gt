// Chat and name moderation, on the mild side. Strong swearing becomes stars, slurs and self-harm taunts are refused, and links, e-mail addresses
// and long numbers (phones, student IDs) are hidden. Everyday ones (ass, damn, dick, piss) stay,
// and 'hell' is in the fight song.
//
// Word lists: 'word' matches anywhere, '^word' at the start of a word, '=word' as a whole word; a space matches any gap. After a
// slash comes a regular expression for what must follow. The slurs are ROT13 so that nobody meets them in a search or a diff.
const rot13 = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const STAR = ['fuck', 'bitch', 'asshole', 'cunt', 'blowjob', 'handjob', 'jizz', '^cocksuck', '^dickhead', '^pussy', '^pussies', '^slut',
  '^shit/(?=[tyhpfbm]|l(?!a|eshw)|e(?![ns])|s(?!u)|ass|[^a-z]|$)',   // not Ishita, Harshit, Shital, Shitla or Shitong
  'bullshit', '=dipshit', '=horseshit', '=batshit', '=apeshit', '=dogshit', '=holyshit', '=ohshit', '=jackshit',
  '=porn', '=porno', '^pornhub', '^pornstar', '=cock', '=cocks', '=whore', '=whores', '=rape', '=raped', '=rapist', '=raping', '=twat', '=fuking',
  '=fck', '=fcking', '=fuq', '=fcuk', '=phuck', '=phucking', '^fu ck', '^f uck', '^fuc k', '=ass hole', '=btch', '=biatch',
  '=dyke', '=dykes', '=coon', '=coons', '=chink', '=chinks', '=retard', '=retards', '=retarded',
  ...['=genaal', '=genaavrf', '=fcvp', '=fcvpf', '=xvxr', '=xvxrf', '=cnxv', '=cnxvf'].map(rot13)];   // also a gearbox, a cleaning phrase, a baseball player: no strike
const REFUSE = ['avttre', 'avttn', '=avtt', '=avttf', '=avtn', '=avtnf', 'snttbg', '=snt', '=sntf', '=snttl', '=tbbx', '=tbbxf', 'jrgonpx', '=ornare', '=ornaref',
  '=enturnq', '=enturnqf', '=gbjryurnq', '=gbjryurnqf', '^tnf gur wrjf', '^urvy uvgyre', '^fvrt urvy', '=puvyq cbea'].map(rot13);
// Self-harm taunts are commands: "go ..." and "just ...", not "don't ..." or "you'll ... on that bike".
const HARM = ['xvyy', 'unat', 'arpx'].flatMap((v) => ['lbhefrys', 'hefrys', 'lbhe frys', 'he frys', 'lb frys', 'lbfrys'].map((y) => rot13(`^${v} ${y}`)));
const COMMAND = '(?<=^[^a-z0-9]*|[.,!?;:] *|(?<![a-z])(?:go|(?<!did (?:you|u) )just|pls|plz|please|should|and)[^a-z0-9]+)';
const NOT = "(?<!(?<![a-z])(?:don.?t|not|never|to|gonna|wanna)[^a-z0-9]+)";
const ALLOW = /snigger|niggard|shii?take|scunthorpe|cuntz|masshole|van dyke|chink in the|5-hit/g;   // words that contain one of the above

// Look-alikes, after fold(): digits and symbols used as letters.
const LOOK = { a: 'a4@', b: 'b8', e: 'e3', g: 'g9', i: 'i1!|', l: 'l1|', o: 'o0', s: 's5$', t: 't7+', u: 'uv' };
const HOMOGLYPH = Object.fromEntries([...'аaеeіiоoрpсcуyхxкkмmтtһhѕsјjԁdӏlαaοoρpνvιiκkτtυuıiɡgøo'].reduce((all, c, i, s) => (i % 2 ? all : [...all, [c, s[i + 1]]]), []));
const symbols = (c) => (LOOK[c] || '').replace(/[a-z0-9]/g, '');
const EDGE = ['(?<![a-z0-9])', '(?![a-z0-9])'];
function compile(entry, more = {}) {
  const whole = entry[0] === '=', [word, tail = ''] = entry.replace(/^[=^]/, '').split('/'), short = word.length < 4;
  const letters = [...word].map((c) => (c === ' ' ? ' ' : `[${(short ? c + symbols(c) : LOOK[c] || c) + (more[c] || '')}]+`));
  // A gap never holds a symbol that also counts as one of the letters beside it: otherwise a row of $ takes seconds.
  const join = (gap, n) => letters.map((l, i) => (l === ' ' ? '[^a-z0-9]+' : l + (gap && i < letters.length - 1 && letters[i + 1] !== ' ' ? `[^a-z0-9${gap}${symbols(word[i])}${symbols(word[i + 1])}]${n}` : ''))).join('');
  const end = (whole ? EDGE[1] : '') + tail;
  if (short) return EDGE[0] + join('') + end;   // three letters apart are chords, or an F-4G
  return [
    (/^[=^]/.test(entry) ? EDGE[0] : '') + join('') + end,       // plain, with repeated letters
    EDGE[0] + join('\\s', '*') + end,                            // f.u.c.k
    EDGE[0] + join('a', '+') + EDGE[1],                          // f u c k
  ].join('|');
}
const any = (list, more) => `(?:${list.map((entry) => compile(entry, more)).join('|')})`;
const starRe = new RegExp(any(STAR), 'g');
const refuseRe = new RegExp([any(REFUSE, { i: 'l' }), COMMAND + any(HARM), NOT + any([rot13('=xlf')])].join('|'), 'g');

// One lower-case ASCII letter per character where there is one; `at` maps each back to its character in `chars`.
function fold(chars) {
  let s = '';
  const at = [];
  chars.forEach((ch, i) => {
    for (const c of ch.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')) { s += HOMOGLYPH[c] || (c.length > 1 ? '~' : c); at.push(i); }
  });
  return { s: s.replace(ALLOW, (w) => ' '.repeat(w.length)), at };
}
// A match made mostly of digits is a number (a room, a score), not a word.
const isWord = (m) => m.replace(/[^0-9]/g, '').length * 2 <= m.replace(/[^a-z0-9]/g, '').length || !/[0-9]/.test(m);
const hits = (re, s) => [...s.matchAll(re)].filter((m) => isWord(m[0]));

// Links: well-known endings, others only before a slash ('socket.io', 'react.dev' and a missing space after a full stop are no links).
// Numbers: plain student IDs and phones, phones with their separators, SSNs; not scores ('750 750 1500') or decimals.
const TLD = 'com|net|org|gg|edu|xyz|tv|ru|shop', TLD2 = 'io|app|dev|co|ly|info|link|site|online|me';
const HIDE = [
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]'],
  [/(?:https?:\/\/|www\.)\S+/gi, '[link]'],
  [new RegExp(`(?<![\\w.-])(?:[A-Za-z0-9-]+\\.)+(?:(?:${TLD}|${TLD.toUpperCase()})(?![\\w(-])(?:/\\S*)?|(?:${TLD2}|${TLD2.toUpperCase()})/\\S*)`, 'g'), '[link]'],
  [/(?<!\d|\d\.)(?:\+\d{1,3}[ .-]?(?:\d[ .-]?){7,11}\d|\d{9}|(?:1[ .-]?)?(?:[2-9]\d{2}[2-9]\d{6}|\(\d{3}\) ?\d{3}[ .-]?\d{4}|\d{3}[ .-]\d{3}[.-]\d{4}|[2-9]\d{2} [2-9]\d{2} \d{2}(?!00)\d{2})|\d{3}-\d{2}-\d{4})(?!\d)/g, '[number]'],
];

/** Removes control, invisible and direction characters and stacked accents, and limits the length (in characters). */
export function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  const text = value.slice(0, 4096).normalize('NFC').replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}ᅟᅠㅤﾠ]/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1');
  return [...text.replace(/ +/g, ' ').trim()].slice(0, max).join('').trim();
}

/** The text to show for clean `text`, or null when it must not be sent at all. */
export function moderate(text) {
  if (hits(refuseRe, fold([...text]).s).length) return null;
  for (const [re, label] of HIDE) text = text.replace(re, label);
  const chars = [...text], { s, at } = fold(chars);
  for (const m of hits(starRe, s)) for (let i = at[m.index]; i <= at[m.index + m[0].length - 1]; i++) chars[i] = '*';
  return chars.join('');
}

// Names that pretend to be staff or the game: these words anywhere in a name, or as the whole name.
const STAFF = new RegExp(`${any(['=admin', '=admins', '=administrator', '=moderator', '=moderators', '=gtpd', '=owner', '=gt police', '=campus police', '=gt staff'])}|^[^a-z0-9]*${any(['=mod', '=mods', '=staff', '=official', '=police', '=server', '=system', '=you'], { o: '0' })}[^a-z0-9]*$`);
/** Whether a clean name may be shown to others: no word the chat hides, and no pretending to be staff. */
export const nameAllowed = (name) => moderate(name) === name && !STAFF.test(fold([...name]).s);
