// Graphics settings: presets, rows set by hand, and Auto's decisions from frame times (src/core/quality.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { presets, resolve, ladder, pixelRatio, startPreset, createAuto, saved, STEPS } from '../src/core/quality.js';

const P = presets(false), rungs = ladder(P, {}, 'high');
const run = (a, ms, seconds) => { const seen = []; for (let t = 0; t < seconds * 1000; t += ms) if (a.frame(ms)) seen.push(a.step); return seen; };
const step = (s) => STEPS.findIndex((x) => JSON.stringify(x) === JSON.stringify(s));

test('untouched settings are High, the same numbers as ever', () => {
  const q = resolve(P, {}, 'high');
  assert.deepEqual([q.name, q.auto, q.dpr, q.maxPixels, q.shadowSize, q.shadowHalf, q.shadowEvery, q.detail, q.trees, q.people, q.traffic], ['high', true, 2, 3.7e6, 4096, 230, 1, 1, 'full', true, true]);
  assert.equal(pixelRatio(q, 1280, 720, 1), 1);
  assert.equal(pixelRatio(q, 1440, 900, 2), Math.sqrt(3.7e6 / (1440 * 900)));
});

test('a row set by hand wins over the preset and over Auto', () => {
  const q = resolve(P, { trees: 'full', people: 'off', shadows: 'off', sharp: '0.5' }, 'high', 8);
  assert.deepEqual([q.name, q.trees, q.people, q.traffic, q.shadowSize], ['low', 'full', false, false, 0]);
  assert.equal(pixelRatio(q, 1280, 720, 2), 0.5);
  for (const quality of ['low', 'medium', 'high']) for (const [w, h, d] of [[1440, 900, 2], [1920, 1080, 1], [3840, 2160, 1]]) {
    const [all, three, half] = [undefined, '0.75', '0.5'].map((sharp) => pixelRatio(resolve(P, { quality, sharp }, 'high'), w, h, d));
    assert.ok(all >= three && three >= half, 'less sharpness is never more pixels');
    assert.equal(pixelRatio(resolve(P, { quality, sharp: '1' }, 'high'), w, h, d), pixelRatio(resolve(P, {}, 'high'), w, h, d));
  }
  assert.deepEqual(ladder(P, { quality: 'high' }, 'high'), [0]);
  assert.ok(!ladder(P, { trees: 'full' }, 'high').includes(step({ trees: 'simple' })));
  const m = resolve(P, { quality: 'medium', traffic: 'on' }, 'high', 8);
  assert.deepEqual([m.name, m.auto, m.traffic, m.trees], ['medium', false, true, 'full']);
});

test('no step ever draws more pixels than the one before', () => {
  for (const touch of [false, true]) for (const start of ['high', 'medium']) for (const [w, h, d] of [[1280, 720, 1], [1440, 900, 2], [3840, 2160, 1], [390, 844, 3]]) {
    const pr = ladder(presets(touch), {}, start).map((s) => pixelRatio(resolve(presets(touch), {}, start, s), w, h, d));
    for (let i = 1; i < pr.length; i++) assert.ok(pr[i] <= pr[i - 1]);
  }
});

test('Auto starts full on every computer, and phones by what they can hold', () => {
  assert.equal(startPreset({ touch: false, memory: 2, texture: 4096 }), 'high');
  assert.equal(startPreset({ touch: true, memory: 8, screen: [412, 915] }), 'high');
  assert.equal(startPreset({ touch: true, memory: 4, screen: [412, 915] }), 'medium');
  assert.equal(startPreset({ touch: true, screen: [390, 844] }), 'high');
  assert.equal(startPreset({ touch: true, screen: [375, 667] }), 'medium');
  assert.equal(startPreset({ touch: true, memory: 2 }), 'low');
});

test('60, 45, 30 frames a second and single hitches change nothing', () => {
  for (const ms of [16.7, 22.2, 33.4]) assert.deepEqual(run(createAuto(rungs), ms, 120), []);
  const a = createAuto(rungs);
  for (let i = 0; i < 20; i++) { assert.deepEqual(run(a, 16.7, 3), []); assert.equal(a.frame(3000), false); }
});

test('well under 30 goes down in order: resolution, shadows, trees, preset, traffic, people', () => {
  const a = createAuto(rungs);
  assert.deepEqual(run(a, 45, 7.5), [], 'not in the first seconds');
  assert.deepEqual(run(a, 45, 90), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(run(createAuto(rungs), 120, 30), [2, 4, 6, 8], 'two at a time under 12 a second');
});

test('a rest (loading, another tab) is not counted', () => {
  const a = createAuto(rungs);
  for (let i = 0; i < 60; i++) { a.rest(); assert.deepEqual(run(a, 60, 3), []); }
});

test('up again after 20 s with room; where the step up is too much it tries ever less often', () => {
  const a = createAuto(rungs), ups = [];
  for (let t = 0, was = 0; t < 3600e3;) { const ms = a.step < 2 ? 50 : 16.7; t += ms; if (a.frame(ms)) { if (a.step < was) ups.push(Math.round(t / 1000)); was = a.step; } }
  const gaps = ups.map((t, i) => t - (ups[i - 1] || 0));
  assert.ok(gaps[1] > 60 && gaps[2] > 180 && gaps.at(-1) < 200, String(gaps));
  const b = createAuto(rungs);
  run(b, 50, 16); assert.ok(b.step > 0);
  run(b, 16.7, 120); assert.equal(b.step, 0);
});

test('slow spells, however many, leave nothing behind, at 60 frames a second as at 45 or 30', () => {
  for (const [ms, back] of [[16.7, 250], [22.3, 450], [33.4, 450]]) {
    const a = createAuto(rungs);
    run(a, ms, 60);
    for (let i = 0; i < 4; i++) {
      run(a, 66, 60); assert.equal(a.step, 8);
      run(a, ms, back); assert.equal(a.step, 0, `${ms} ms, spell ${i + 1}`);
    }
    run(a, 66, 60); run(a, ms, 25); run(a, 66, 60);   // the second one while it is still on its way up
    run(a, ms, 2 * back); assert.equal(a.step, 0);
  }
});

test('a device without a step takes the one before it: a weak phone keeps its traffic', () => {
  for (const start of ['low', 'medium', 'high']) for (const o of [{ begin: 'low' }, { begin: 'medium' }, { fails: 2 }]) {
    const p = presets(true), q = resolve(p, {}, start, createAuto(ladder(p, {}, start), o).step);
    assert.deepEqual([q.people, q.traffic], [true, true]);
  }
});

test('two visits that fail in their first minute start the third lower; a good minute there gives full graphics back', () => {
  let fails = 0;
  const visit = (ms) => { const a = createAuto(rungs, { fails, tell: (n) => { fails = n; } }), first = a.step; run(a, ms, 100); return first; };
  assert.deepEqual([visit(100), visit(16.7), visit(100), visit(100)], [0, 0, 0, 0]);
  assert.equal(fails, 2);
  assert.equal(visit(16.7), step({ quality: 'medium' }));
  assert.equal(visit(16.7), 0);
  assert.equal(fails, 0);
});

test('after lost graphics it starts where it is told and does not climb over it', () => {
  const a = createAuto(rungs, { begin: 'low' });
  assert.equal(a.step, step({ quality: 'low' }));
  assert.deepEqual(run(a, 16.7, 100), []);
});

test('setting a row keeps the steps already taken', () => {
  const a = createAuto(rungs);
  run(a, 45, 30);
  const s = a.step;
  a.rungs = ladder(P, { people: 'off' }, 'high');
  assert.equal(a.step, s);
  a.rungs = ladder(P, { quality: 'high' }, 'high');
  assert.equal(a.step, 0);
});

test('what earlier releases saved', () => {
  const open = (o) => { const save = { get: (k, d) => o[k] ?? d, set: (k, v) => { o[k] = v; } }; return saved(save); };
  assert.deepEqual(open({}), { hand: {}, begin: null });
  assert.deepEqual(open({ quality: 'medium', autoQuality: true }), { hand: {}, begin: null });
  assert.deepEqual(open({ quality: 'medium', autoQuality: false }), { hand: { quality: 'medium' }, begin: null });
  const o = { graphics: { trees: 'simple' }, quality: 'medium' };
  assert.deepEqual(open(o), { hand: { trees: 'simple' }, begin: 'medium' });
  assert.deepEqual(open(o), { hand: { trees: 'simple' }, begin: null }, 'for one run only');
  assert.deepEqual(open({ graphics: { quality: 'high' }, quality: 'medium' }), { hand: { quality: 'high' }, begin: 'medium' }, 'what the player chose stays');
});

test('a phone that died starts every visit on Low until a preset is picked by hand', () => {
  const o = { graphics: { quality: 'high' }, died: 1 }, save = { get: (k, d) => o[k] ?? d, set: (k, v) => { o[k] = v; } };
  for (let i = 0; i < 3; i++) assert.deepEqual(saved(save), { hand: { quality: 'high' }, begin: 'low' });
  save.set('died', null);   // main.js setQuality('quality', ...)
  assert.deepEqual(saved(save), { hand: { quality: 'high' }, begin: null });
});
