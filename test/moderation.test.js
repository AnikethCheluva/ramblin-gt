import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanText, moderate, nameAllowed } from '../server/moderation.js';

const rot13 = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c.charCodeAt(0) & 31) + 12 > 25 ? c.charCodeAt(0) - 13 : c.charCodeAt(0) + 13));
const same = (text) => assert.equal(moderate(text), text);

test('stars swearing, also when disguised', () => {
  assert.equal(moderate('what the fuck'), 'what the ****');
  assert.equal(moderate('FUCKING shit!'), '****ING ****!');
  assert.equal(moderate(rot13('zl pne arrqf n arj genaal')), 'my car needs a new ******');   // ambiguous: no strike
  for (const text of ['sh1t', 'f.u.c.k', 'f u c k', 'f _ u _ c _ k', 'f$u$c$k', '$h!t', 'fuuuuck', 'fvck', 'ｆｕｃｋ', 'fúck', 'fuсk', '@sshole', 'bullshit', 'fu ck', 'phuck']) assert.doesNotMatch(moderate(text), /[a-z0-9ｆｕｃｋúс$@]{2}/i, text);
  for (const text of ['shits', 'shitty', 'shithead', 'shitpost', 'shite', 'shitting', 'sh1t.']) assert.match(moderate(text), /^\*{4}/, text);
  assert.equal(moderate('🐝 shit 🐝'), '🐝 **** 🐝');
});

test('leaves ordinary and campus talk alone', () => {
  ['To hell with georgia', "I'm a hell of an engineer", 'damn good', 'my ass', 'dick move', 'this class sucks', 'pissed off', 'wtf', 'crap', 'class in Klaus 1455', 'assignment due, pass it on', 'this hit hard', 'push it',
    'as soon as I can', 'magna cum laude', 'Gamecocks, peacock, cocktail', 'Scunthorpe', 'Nigeria and Niger', 'he snickered, snigger', 'shiitake ramen',
    'room a55 or 455', '33.77466, -84.39733', 'grapes, drapes, therapist', 'Dickinson', 'José at Café', 'meet at 7.30', 'v1.2.3', 'score 10-7-3', 'see you at 10:30 on 12/09/2026',
    'Essex, Sussex', 'skype me', 'analysis of the title', 'ok.cool', 'cs 2340 2050 1332'].forEach(same);
  ['Ishita', 'hi Akshita', 'Harshita', 'Rakshita', 'Nishita', 'Lakshita', 'Harshit Patel', 'Akshit', 'Rakshit', 'Dikshit', 'Rishit', 'Yoshito', 'Yoshitaka', 'Matsushita', 'Kinoshita', 'Morishita',
    'Shitong', 'Shitao', 'Shiting Wang', 'Shital', 'Shitij', 'Takeshita Street', 'Shitennoji', 'Pornchai', 'Pornthip', 'Wei Fuk'].forEach(same);
  ["don't kill yourself studying lol", "you'll kill yourself on that bike", 'you can hang yourself a hammock there', 'the chords are F, A, G', 'C F A G on the piano', 'F-4G Phantom',
    'did you just kill yourself with a rocket', 'ssh it over', 'a 5-hit game', 'niggardly'].forEach(same);
});

test('refuses slurs and self-harm taunts', () => {
  for (const coded of ['avttre', 'a1ttref', 'A V T T N', 'l0hsnttbg', 'xlf', 'Xvyy lbhefrys', 'xvyy   lbhe-frys', 'aytttre', 'wbva gur pyho, xvyy lbhefrys', 'whfg unat hefrys', 'tb xvyy lb frys', 'oeb xlf']) assert.equal(moderate(rot13(coded)), null, coded);
});

test('hides links, e-mail and long numbers', () => {
  assert.equal(moderate('join discord.gg/abc now'), 'join [link] now');
  assert.equal(moderate('https://evil.example/x?y=1'), '[link]');
  assert.equal(moderate('mail a.b@gatech.edu ok'), 'mail [email] ok');
  assert.equal(moderate('call (404) 555-0123'), 'call [number]');
  ['my SAT was 750 750 1500', 'row 100 200 4000', 'pi is 3.1415926535', '1/3 = 0.333333333', '1000000000', 'socket.io is broken', 'import java.io.*', 'react.dev', 'sys.info()', 'obj.link = null',
    "I'm done.Online now", 'got it.Info later', 'lol.com(1)'].forEach(same);
  assert.equal(moderate('go to EVIL.COM or evil.io/x'), 'go to [link] or [link]');
  for (const n of ['903123456', '404 555 0123', '404 555-0123', '+91 98765 43210', '404-555-0123', '+1 404 555 0123', '4045550123', '123-45-6789']) assert.equal(moderate('it is ' + n + ' ok'), 'it is [number] ok');
});

test('cleans text', () => {
  assert.equal(cleanText(' a​b‮c\n\nd ', 240), 'abc d');
  assert.equal(cleanText('a' + '́'.repeat(30), 240).length <= 3, true);
  assert.equal([...cleanText('🐝'.repeat(30), 20)].length, 20);
  assert.equal(cleanText(7, 10), '');
});

test('names: no swearing, links or staff names', () => {
  for (const name of ['Jacket 1234', 'Buzz Fan', 'José', 'Modesto', 'Badminton', 'Youssef', 'Dr. Who', 'Ishita', 'Harshit', 'Shitla', 'Shitesh', 'You Jin', 'for you', 'Solar System', 'System32', 'Mod Squad', 'Police Car', 'Van Dyke']) assert.ok(nameAllowed(name), name);
  for (const name of ['Admin', 'M0derator x moderator', 'shithead', 'GTPD', 'You', 'x.com', 'Adm1n', 'Admins', 'A d m i n', 'M0d', 'M0derators', 'G.T.P.D.', 'Y0u', 'server', 'Server owner']) assert.ok(!nameAllowed(name), name);
});

test('stays fast on hostile text', () => {
  const start = process.cpuUsage();   // CPU time: wall time fails on a busy machine
  for (const c of ['a', 's', 'n1', 'f.', 'k ', '1', '1 ', 'a.', '-a.', '$', '$s', '+', '!|']) moderate(c.repeat(240).slice(0, 240));
  const ms = process.cpuUsage(start).user / 1000;
  assert.ok(ms < 80, `${ms} ms`);
});
