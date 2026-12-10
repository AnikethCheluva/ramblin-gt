// Chat and name moderation, on the mild side. Strong swearing becomes stars, slurs and self-harm taunts are refused, and links, e-mail addresses
// and long numbers (phones, student IDs) are hidden. Everyday ones (ass, damn, dick, piss) stay,
// and 'hell' is in the fight song.
//
// Word lists: 'word' matches anywhere, '^word' at the start of a word, '=word' as a whole word; a space matches any gap.
// The refused words are ROT13 so that nobody meets them in a search or a diff.
const rot13 = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const STAR = ['fuck', 'shit', 'bitch', 'asshole', 'cunt', 'blowjob', 'handjob', 'jizz', '^cocksuck', '^dickhead', '^pussy', '^pussies', '^slut', '^porn',
  '=cock', '=cocks', '=whore', '=whores', '=rape', '=raped', '=rapist', '=raping', '=twat', '=fuk', '=fuking', '=fck', '=fcking', '=fuq',
  '=dyke', '=dykes', '=coon', '=coons', '=chink', '=chinks', '=retard', '=retards', '=retarded'];
const REFUSE = ['avttre', 'avttn', '=avtt', '=avttf', '=avtn', '=avtnf', 'snttbg', '=snt', '=sntf', '=snttl', '=xvxr', '=xvxrf', '=fcvp', '=fcvpf',
  '=tbbx', '=tbbxf', 'jrgonpx', '=genaal', '=genaavrf', '=cnxv', '=cnxvf', '=ornare', '=ornaref', '=enturnq', '=enturnqf', '=gbjryurnq', '=gbjryurnqf',
  '=xlf', '^xvyy lbhefrys', '^xvyy hefrys', '^xvyy lbhe frys', '^xvyy he frys', '^unat lbhefrys', '^arpx lbhefrys', '^tnf gur wrjf', '^urvy uvgyre',
  '^fvrt urvy', '=puvyq cbea'].map(rot13);
const ALLOW = /snigger|shii?take|scunthorpe/g;   // words that contain one of the above

// Look-alikes, after fold(): digits and symbols used as letters.
const LOOK = { a: 'a4@', b: 'b8', e: 'e3', g: 'g9', i: 'i1!|', l: 'l1|', o: 'o0', s: 's5$', t: 't7+', u: 'uv' };
const HOMOGLYPH = Object.fromEntries([...'аaеeіiоoрpсcуyхxкkмmтtһhѕsјjԁdӏlαaοoρpνvιiκkτtυuıiɡgøo'].reduce((all, c, i, s) => (i % 2 ? all : [...all, [c, s[i + 1]]]), []));
const symbols = (c) => (LOOK[c] || '').replace(/[a-z0-9]/g, '');
const EDGE = ['(?<![a-z0-9])', '(?![a-z0-9])'];
function compile(entry) {
  const whole = entry[0] === '=', word = entry.replace(/^[=^]/, '');
  const letters = [...word].map((c) => (c === ' ' ? ' ' : `[${LOOK[c] || c}]+`));
  // A gap never holds a symbol that also counts as one of the letters beside it: otherwise a row of $ takes seconds.
  const join = (gap, n) => letters.map((l, i) => (l === ' ' ? '[^a-z0-9]+' : l + (gap && i < letters.length - 1 && letters[i + 1] !== ' ' ? `[^a-z0-9${gap}${symbols(word[i])}${symbols(word[i + 1])}]${n}` : ''))).join('');
  const end = whole ? EDGE[1] : '';
  return [
    (/^[=^]/.test(entry) ? EDGE[0] : '') + join('') + end,       // plain, with repeated letters
    EDGE[0] + join('\\s', '*') + end,                            // f.u.c.k
    EDGE[0] + join('a', '+') + EDGE[1],                          // f u c k
  ].join('|');
}
const starRe = new RegExp(STAR.map(compile).join('|'), 'g'), refuseRe = new RegExp(REFUSE.map(compile).join('|'), 'g');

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

const HIDE = [
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]'],
  [/(?:https?:\/\/|www\.)\S+|(?<![\w.-])(?:[a-z0-9-]+\.)+(?:com|net|org|gg|io|edu|app|dev|xyz|co|tv|ly|info|ru|link|site|online|shop|me(?=\/))(?![\w-])(?:\/\S*)?/gi, '[link]'],
  [/(?<!\d)(?:\d{9,}|(?:\+?\d{1,3}[ .-]{0,2})?\(?\d{3}\)?[ .-]{0,2}\d{3}[ .-]{0,2}\d{4}|\d{3}[ -]\d{2}[ -]\d{4})(?!\d)/g, '[number]'],   // student ID, phone, SSN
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

const RESERVED = /(?<![a-z0-9])(?:admin|administrator|moderator|mod|staff|official|gtpd|police|server|system|you)(?![a-z])/;
/** Whether a clean name may be shown to others: no word the chat hides, and no pretending to be staff. */
export const nameAllowed = (name) => moderate(name) === name && !RESERVED.test(fold([...name]).s);
