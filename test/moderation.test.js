import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanText, moderate, nameAllowed } from '../server/moderation.js';

const rot13 = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c.charCodeAt(0) & 31) + 12 > 25 ? c.charCodeAt(0) - 13 : c.charCodeAt(0) + 13));
const same = (text) => assert.equal(moderate(text), text);

test('stars swearing, also when disguised', () => {
  assert.equal(moderate('what the fuck'), 'what the ****');
  assert.equal(moderate('FUCKING shit!'), '****ING ****!');
  for (const text of ['sh1t', 'f.u.c.k', 'f u c k', 'f _ u _ c _ k', 'f$u$c$k', '$h!t', 'fuuuuck', 'fvck', 'ｆｕｃｋ', 'fúck', 'fuсk', '@sshole']) assert.doesNotMatch(moderate(text), /[a-z0-9ｆｕｃｋúс$@]{2}/i, text);
  assert.equal(moderate('🐝 shit 🐝'), '🐝 **** 🐝');
});

test('leaves ordinary and campus talk alone', () => {
  ['To hell with georgia', "I'm a hell of an engineer", 'damn good', 'my ass', 'dick move', 'this class sucks', 'pissed off', 'wtf', 'crap', 'class in Klaus 1455', 'assignment due, pass it on', 'this hit hard', 'push it',
    'as soon as I can', 'magna cum laude', 'Gamecocks, peacock, cocktail', 'Scunthorpe', 'Nigeria and Niger', 'he snickered, snigger', 'shiitake ramen',
    'room a55 or 455', '33.77466, -84.39733', 'grapes, drapes, therapist', 'Dickinson', 'José at Café', 'meet at 7.30', 'v1.2.3', 'score 10-7-3', 'see you at 10:30 on 12/09/2026',
    'Essex, Sussex', 'skype me', 'analysis of the title', 'ok.cool', 'cs 2340 2050 1332'].forEach(same);
});

test('refuses slurs and self-harm taunts', () => {
  for (const coded of ['avttre', 'a1ttref', 'A V T T N', 'l0hsnttbg', 'xlf', 'Xvyy lbhefrys', 'xvyy   lbhe-frys']) assert.equal(moderate(rot13(coded)), null, coded);
});

test('hides links, e-mail and long numbers', () => {
  assert.equal(moderate('join discord.gg/abc now'), 'join [link] now');
  assert.equal(moderate('https://evil.example/x?y=1'), '[link]');
  assert.equal(moderate('mail a.b@gatech.edu ok'), 'mail [email] ok');
  assert.equal(moderate('call (404) 555-0123'), 'call [number]');
  for (const n of ['903123456', '404-555-0123', '+1 404 555 0123', '4045550123', '123-45-6789']) assert.equal(moderate('it is ' + n + ' ok'), 'it is [number] ok');
});

test('cleans text', () => {
  assert.equal(cleanText(' a​b‮c\n\nd ', 240), 'abc d');
  assert.equal(cleanText('a' + '́'.repeat(30), 240).length <= 3, true);
  assert.equal([...cleanText('🐝'.repeat(30), 20)].length, 20);
  assert.equal(cleanText(7, 10), '');
});

test('names: no swearing, links or staff names', () => {
  for (const name of ['Jacket 1234', 'Buzz Fan', 'José', 'Modesto', 'Badminton', 'Youssef', 'Dr. Who']) assert.ok(nameAllowed(name), name);
  for (const name of ['Admin', 'M0derator x moderator', 'shithead', 'GTPD', 'You', 'x.com']) assert.ok(!nameAllowed(name), name);
});

test('stays fast on hostile text', () => {
  const start = process.cpuUsage();   // CPU time: wall time fails on a busy machine
  for (const c of ['a', 's', 'n1', 'f.', 'k ', '1', '1 ', 'a.', '-a.', '$', '$s', '+', '!|']) moderate(c.repeat(240).slice(0, 240));
  const ms = process.cpuUsage(start).user / 1000;
  assert.ok(ms < 80, `${ms} ms`);
});
