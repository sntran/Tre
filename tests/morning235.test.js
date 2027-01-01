// The second story ends on the morning of Tết (#235): the seed rice that grows, the evening, the night, and the morning in
// the yard, Lang Liêu as one more guest, the page of the end, and the day after it. The picture is the judge: the tests
// look at where the things and the persons are, and not only at the state.
import test from 'node:test';
import assert from 'node:assert/strict';
import { getEntity } from '../src/core/world/state.js';
import { planDay, openJobs, goalOfNow } from '../src/core/daywork.js';
import { offerOf } from '../src/core/tet.js';
import { createRng } from '../src/core/rng.js';
import { nextNight, nightOf } from '../src/works/noi-banh/rules.js';
import { BED, GOLD, PLANT, tallOf } from '../src/stories/lang-lieu/seed.js';
import { BED_TOP } from '../src/world/kingthings.js';
import { END_PAGES, FRAME, pagesOf } from '../src/world/endpages.js';
import { tetLook, tetThing } from '../src/world/tetthings.js';
import { childAfter, playTo } from './lang-child.js';
import { load, loadGameData } from './helpers.js';

const data = await loadGameData();
const figures = load('data/figures.json').figures;
const at = (g, id) => getEntity(g.s.state, id)?.position ?? null;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const TET = Date.UTC(2027, 1, 6, 5); // mùng Một Tết of 2027, at noon in Việt Nam
const openTet = (g) => g.meet('npc:grandma', () => g.s.workState('tet'), { sec: 200 });
// From the evening or the night to the next part, with what bà asks between them.
const reads = (g, stop) => { for (let i = 0; i < 60 && !stop(); i++) { if (g.box) g.read(); else g.run(0.5); } };

test('the seed rice: the grains fall into the furrows of the real paddy, and the two stand on the dry ground beside it', () => {
  const g = childAfter('given');
  const [x, y] = data.world.at(BED.frame, ...BED.at);
  // The bed is in the paddy, and each side of it is a dike or a path.
  for (const d of [-1, 0, 1]) assert.equal(g.s.tileMap.type(Math.floor(x + d), Math.floor(y + d)), 'field');
  for (let i = 0; i < 80 && !g.s.workState('gieo-thoc'); i++) {
    if (g.box) g.read();
    else if (g.s.action()?.act === 'sow') g.s.command({ type: 'hands' });
    else if (!getEntity(g.s.state, 'hero').route) g.s.command({ type: 'tap', target: g.s.targetAt(x, y) });
    g.run(0.5);
  }
  assert.ok(g.s.workState('gieo-thoc').sits);
  g.run(0.5);
  for (const id of ['hero', 'npc:grandma']) {
    const p = at(g, id);
    const cell = [Math.floor(p.x / 2), Math.floor(p.z / 2)];
    assert.notEqual(g.s.tileMap.type(...cell), 'field', `${id} stands in no water`);
    assert.ok(Math.abs(p.y - (g.s.tileMap.heightAt(...cell) + 1) * 2) < 0.3, `${id} stands on the ground and not in it: ${p.y}`);
  }
  // The finger goes along the first furrow: three places, and no other one.
  const [a, , b] = ['p00', 'p01', 'p02'].map((id) => g.s.workTargets().find((t) => t.id === id).at);
  for (let k = 0; k <= 12; k++) { g.s.workPull('p00', { x: a.x + ((b.x - a.x) * k) / 12, z: a.z + ((b.z - a.z) * k) / 12 }); g.run(0.05); }
  g.run(1);
  assert.deepEqual(g.s.workState('gieo-thoc').left, ['p10', 'p11', 'p12', 'p20', 'p21', 'p22']);
  const ground = (g.s.tileMap.heightAt(Math.floor(x), Math.floor(y)) + 1) * 2;
  for (const id of ['p00', 'p01', 'p02']) {
    const e = getEntity(g.s.state, `gieo-thoc:${id}`);
    assert.match(e.look, /hat-giong/);
    assert.ok(Math.abs(e.position.y - ground - BED_TOP) < 0.2, `${id} lies on the mud, over the water: ${e.position.y}`);
  }
  assert.ok(!getEntity(g.s.state, 'gieo-thoc:p10'), 'no grain in the next furrow');
  g.work('gieo-thoc', () => g.done('seed'));
});

test('the rice is one step taller on each morning, gold on the fifth, and the child cuts it for the next cake', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map((n) => tallOf(4, 4 + n)), [0, 1, 2, 3, 4, 5, 5]);
  const highs = [0, 1, 2, 3, 4, 5].map((n) => tetThing(tetLook(`tet:lua:${n}`)).height);
  for (let n = 1; n < 6; n++) assert.ok(highs[n] > highs[n - 1], `morning ${n}`);
  const g = childAfter('end', { tet: { lua: { day: 4 } } });
  for (let n = 0; n <= GOLD; n++) {
    g.profile.tet.lua.day = 4 - n;
    g.run(1.5);
    assert.equal(getEntity(g.s.state, PLANT).look, `tet:lua:${n}`);
    assert.equal(g.done('gold'), n === GOLD);
  }
  for (let i = 0; i < 200 && !g.done('cut'); i++) {
    const p = at(g, PLANT);
    if (g.box) g.read();
    else if (g.s.workState('gieo-thoc')) g.work('gieo-thoc', () => g.done('cut'));
    else if (g.s.action()?.act === 'cut') g.s.command({ type: 'hands' });
    else if (!getEntity(g.s.state, 'hero').route) g.s.command({ type: 'tap', target: g.s.targetAt(p.x / 2, p.z / 2) });
    g.run(0.5);
  }
  assert.ok(g.done('cut'));
  g.run(1.5);
  assert.equal(getEntity(g.s.state, PLANT), null, 'the rice is home');
  // Bà has rice for the next cake: she asks on the next day, and not on the day of the cut.
  const day = g.profile.tet.tet.rice;
  const rest = { ...g.profile, tet: { tet: { done: '2027-02-06', rice: day } } };
  assert.equal(offerOf(data.tet, rest, { date: '2027-03-01', day }), day % data.tet.every ? null : 'day');
  assert.equal(offerOf(data.tet, rest, { date: '2027-03-01', day: day + 1 }), 'day');
});

test('the evening has one cake, the night is the next level of the torch, and the save keeps each part', () => {
  const g = childAfter('seed');
  openTet(g);
  g.works(['goi-banh', 'tet'], 'eve');
  assert.equal(g.profile.tet['goi-banh'].cakes.length, 1);
  reads(g, () => g.box?.choices);
  assert.ok(!g.done('night') && !g.done('end'));
  // Another day: the child closes the game, and the next time it is the night.
  g.read({ [g.box.textKey]: 1 });
  g.run(1);
  assert.equal(g.s.workState('tet'), null);
  g.s.syncSave();
  g.start(null, {});
  openTet(g);
  assert.equal(g.s.workState('tet').part, 1);
  for (let grade = 1; grade <= 5; grade++) for (let seed = 1; seed < 20; seed++) {
    const [now, old] = [nextNight(grade, createRng(seed)), nightOf(grade, createRng(seed))];
    assert.ok(now.length >= 1 && now.length <= 2, 'a short night');
    assert.ok(now.every((r) => r.level >= old[0].level && Math.max(...r.need) <= r.n), `grade ${grade}: ${JSON.stringify(now)}`);
  }
});

test('the morning: Lang Liêu comes with the crown, the red paper goes from his two hands to the child, and he gets a piece', () => {
  const g = childAfter('night');
  openTet(g);
  const him = () => g.s.state.entities.find((e) => e.look === 'lang-lieu-king') ?? null;
  assert.equal(him(), null);
  g.work('tet', () => g.s.workState('tet')?.key === 'red');
  g.run(0.3);
  const red = () => getEntity(g.s.state, 'tet:red').position;
  assert.ok(far(red(), him().position) < 2.5, 'he holds it');
  assert.ok(far(red(), at(g, 'hero')) > 6);
  g.work('tet', () => g.s.workState('tet')?.key !== 'red');
  g.run(3);
  assert.ok(far(red(), at(g, 'hero')) < 5, 'it lies beside the child');
  assert.ok(g.said('lang.guest.wish'));
  // All the guests are there, each one at an own place, and nobody is under the ground.
  const { guests } = g.s.workState('tet');
  assert.equal(guests.length, 9);
  const all = [...guests, 'hero', 'npc:grandma'].map((id) => ({ id, ...at(g, id) }));
  for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) assert.ok(far(a, b) > 2, `${a.id} and ${b.id} sit in one place`);
  g.works(['cat-banh', 'tet'], 'end');
  assert.ok(g.said('lang.guest.tet') || g.said('tet.cat.thanks.grandma'));
  assert.ok(g.heard.some((e) => e.screen === 'storyEnd' && (e.cmd?.story ?? e.story) === 'lang-lieu'), 'the page of the end');
});

test('a child who had the morning with bà in these days of Tết has a short end, and never a second Tết', () => {
  const g = childAfter('seed', { now: TET, tet: { tet: { done: '2027-02-05', day: 3 }, 'goi-banh': { cakes: [{ n: 4, crook: 0 }] } } });
  g.run(1.5);
  assert.equal(goalOfNow(data, { flags: g.profile.flags, days: g.profile.days }).step.goalKey, 'quest.lang.morning', 'the goal is the morning, and no evening');
  // A new picture of the day stays in the notebook until the evening (#236): no flag of it stands through the mat.
  g.profile.notebook = { seen: {}, wait: ['creature:dog'], shown: 0 };
  openTet(g);
  g.run(0.2);
  assert.deepEqual(g.s.state.entities.filter((e) => String(e.id).startsWith('mark:note')), []);
  assert.ok(!g.heard.some((e) => e.type === 'notebook'), 'no card at the mat');
  g.works(['tet'], 'end');
  assert.ok(g.said('tet.story.again') && g.said('lang.guest.wish'));
  for (const k of ['tet.goi.start', 'tet.noi.start', 'tet.cat.open']) assert.equal(g.said(k), 0, k);
  assert.equal(offerOf(data.tet, g.profile, { date: '2027-02-06', day: 9 }), null, 'bà asks for no second one in these days');
  // The morning of another year is an old one: the whole Tết again.
  const old = childAfter('seed', { now: TET, tet: { tet: { done: '2026-02-17', day: 3 } } });
  openTet(old);
  old.work('goi-banh', () => old.s.workState('goi-banh'));
});

test('after the page the yard stays: the friend brings the child to the true lò cò, and bà begins the day', () => {
  const end = () => { const g = playTo(childAfter('night'), 'end'); reads(g, () => g.s.workState('tet')?.free && !g.box); g.run(3); return g; };
  const g = end();
  assert.equal(g.heard.filter((e) => /^day\./.test(e.textKey ?? '')).length, 0, 'the day waits while the yard is open');
  assert.ok(!g.s.state.entities.some((e) => /o-lo-co/.test(e.look ?? '')), 'no false court on the mat');
  g.s.command({ type: 'tap', target: { work: g.s.workTargets().find((t) => t.id.startsWith('kid:')).id } });
  g.run(1);
  assert.deepEqual(g.heard.filter((e) => e.type === 'visit').map((e) => e.id), ['nhay-lo-co']);
  const h = end();
  h.s.command({ type: 'tap', target: { work: 'host' } });
  h.run(6);
  assert.equal(h.s.workState('tet'), null);
  assert.ok(h.heard.some((e) => /^day\.today/.test(e.textKey ?? '')), 'and now it begins');
});

test('the goal bar keeps its promise: the open job of the evening is the first one of the morning', () => {
  const defs = data.daywork;
  for (let seed = 1; seed < 30; seed++) {
    const one = planDay(defs, { seed, day: 5, grade: 3, calling: 'smith' });
    const two = planDay(defs, { seed, day: 6, grade: 3, calling: 'smith', days: { ...one, done: [one.jobs[0]] } });
    const open = openJobs({ ...one, done: [one.jobs[0]] })[0];
    if (defs.jobs[open].where === 'village') assert.equal(two.jobs[0], open);
    assert.equal(new Set(two.jobs).size, two.jobs.length);
  }
});

test('the page of the end: each person and thing has its look, the child and its own cake are in the middle', () => {
  const cake = { n: 3, crook: 2 };
  for (const [id, page] of Object.entries(END_PAGES)) {
    const items = page.items({ tet: { 'goi-banh': { cakes: [cake] } } });
    for (const i of items) {
      assert.ok(i.hero || (i.thing ? tetLook(i.thing) : figures[i.look]), `${id}: ${i.look ?? i.thing}`);
      assert.ok(Math.abs(i.u) <= FRAME.half, `${id}: ${i.look ?? i.thing} is in the picture`);
    }
    assert.equal(items.filter((i) => i.hero).length, 1, `${id}: this child is there`);
    for (const k of [page.top, page.title, page.line]) assert.ok(load('i18n/vi.json')[k] && load('i18n/en.json')[k], k);
  }
  const own = END_PAGES['lang-lieu'].items({ tet: { 'goi-banh': { cakes: [cake] } } }).find((i) => /^tet:goi/.test(i.thing ?? ''));
  assert.ok(Math.abs(own.u) < 0.5 && own.size > 1.5, 'the cake is large and in the middle');
  assert.match(own.thing, /:3:4:2$/, 'and it is the cake of this child');
  assert.deepEqual(pagesOf({ flags: {} }), []);
  assert.deepEqual(pagesOf({ flags: { 'chapter1.end': true, 'lang.end': true } }), ['giong', 'lang-lieu']);
});

test('a child who is home for Tết hears no second invitation of bà, also in the real days of Tết', () => {
  const calls = (g) => { g.run(12, () => (g.box && !/tet\.call/.test(g.box.textKey ?? '') ? (g.read(), false) : g.heard.some((e) => /tet\.call/.test(e.textKey ?? '')))); return g.heard.some((e) => /tet\.call/.test(e.textKey ?? '')); };
  for (const now of [0, TET]) {
    const g = childAfter('back', { now });
    assert.equal(calls(g), false, 'home for Tết: the evening of the story is the one');
  }
});
