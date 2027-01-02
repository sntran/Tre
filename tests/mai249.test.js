// Hai người kể, the way home, and the page of the end (issue 249).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPEN } from '../src/stories/mai-an-tiem/data.js';
import { maiAfter, GRADES } from './mai-child.js';
import { KINGS, picturesOf, rightOrder } from '../src/stories/mai-an-tiem/king.js';
import { SEEDS_BA, BA_BED, RIPE, bedLook } from '../src/stories/mai-an-tiem/home.js';
import { ISLAND } from '../src/stories/mai-an-tiem/places.js';
import { TOLD_KINDS } from '../src/world/toldthings.js';
import { END_PAGES, pagesOf } from '../src/world/endpages.js';
import { friendsOf } from '../src/world/titlescene.js';
import { bambooSections } from '../src/core/bamboo.js';
import { ABOUT_STORIES } from '../src/ui/about.js';
import { STORIES } from '../src/stories/index.js';
import { starSign } from '../src/core/sign.js';

const key = (g) => g.s.workState(KINGS)?.key;
const upTo = (g, k, sec = 60) => { for (let t = 0; t < sec && key(g) !== k; t += 0.25) { if (k !== 'page' && key(g) === 'page') g.work(KINGS, () => key(g) !== 'page', { sec: 10 }); g.run(0.25); } assert.equal(key(g), k); };
function open(grade) {
  const g = maiAfter('trade', { grade, at: [ISLAND, 60, 66], hour: 9 });
  g.meet('npc:so', () => g.s.workState(KINGS));
  g.run(0.5);
  return g;
}
// The finger pulls picture k to place i of the mat.
function lay(g, k, i) {
  const a = g.thing(`${KINGS}:pic${k}`).position;
  const mat = g.thing(`${KINGS}:mat`).position;
  const n = rightOrder(g.profile.grade).length;
  const d = (i - (n - 1) / 2) * (g.profile.grade < 2 ? 4.7 : 3.5) * Math.SQRT1_2;
  g.s.command({ type: 'tap', target: { work: `pic${k}`, at: { x: a.x, z: a.z }, drop: { x: mat.x + d, z: mat.z - d } } });
  g.run(1);
}

test('up to grade 1 three pictures, and above it five, of which one never happened', () => {
  for (const grade of GRADES) {
    const all = picturesOf(grade);
    assert.equal(all.length, grade < 2 ? 3 : 5);
    assert.equal(all.length - rightOrder(grade).length, grade < 2 ? 0 : 1);
    assert.notDeepEqual(all.filter((k) => rightOrder(grade).includes(k)), rightOrder(grade), 'they do not lie in their order');
  }
  assert.deepEqual(rightOrder(0).map((k) => TOLD_KINDS[k]), ['tube', 'seeds', 'field']);
});

test('the king tells what he heard, both pages open, and An Tiêm says nothing', () => {
  const g = open(1);
  upTo(g, 'page');
  assert.ok(g.said('mai.king.sad') > 0);
  assert.equal(g.thing(`${KINGS}:ours`).look, 'tet:trang-so:1:0');
  g.work(KINGS, () => key(g) !== 'page', { sec: 10 });
  assert.equal(g.thing(`${KINGS}:ours`).look, 'tet:trang-so:1:1', 'the page of An Tiêm is open beside the page of the court');
  upTo(g, 'lay');
  for (const page of ['mai:court', 'mai:an-tiem']) assert.ok(page in g.profile.notebook.seen);
});

test('the child tells each picture, in any order, and what is not in its place goes back with no word of blame', () => {
  const g = open(1);
  upTo(g, 'lay');
  // The last one first: the king does not see it yet.
  const [a, b, c] = rightOrder(1);
  lay(g, c, 0);
  assert.ok(g.said('mai.king.pic.field') > 0);
  lay(g, b, 1);
  lay(g, a, 2);
  g.run(4);
  assert.ok(g.said('mai.king.mixed') > 0);
  assert.deepEqual(g.s.workState(KINGS).slots, [null, b, null], 'the picture in its right place stays');
  upTo(g, 'lay');
  lay(g, a, 0);
  lay(g, c, 2);
  upTo(g, 'still');
  assert.ok(g.said('mai.king.sees') > 0);
});

test('the picture that never happened goes back, and nobody says that the child was wrong', () => {
  const g = open(3);
  upTo(g, 'lay');
  lay(g, TOLD_KINDS.indexOf('gift'), 0);
  g.run(5);
  assert.ok(g.said('mai.king.never') > 0);
  assert.deepEqual(g.s.workState(KINGS).slots, [null, null, null, null]);
  assert.ok(!g.thing(`${KINGS}:pic${TOLD_KINDS.indexOf('gift')}`), 'it does not come again');
  assert.equal(g.s.workState(KINGS).tries, 0);
});

test('the king is silent, says sorry, and bows; then all eat, also the man who told it', () => {
  for (const grade of [0, 3, 5]) {
    const g = open(grade);
    upTo(g, 'lay');
    g.work(KINGS, () => key(g) === 'still', { sec: 60 });
    assert.equal(g.s.workState(KINGS).hush, true, 'one hears nothing');
    assert.equal(g.said('mai.king.sorry.1'), 0);
    g.run(5);
    assert.equal(g.said('mai.king.sorry.1'), 1);
    let bowed = false;
    for (let t = 0; t < 8; t += 0.25) { g.run(0.25); bowed ||= Boolean(g.s.state.entities.find((e) => e.look === 'lang-lieu-sad')?.nod); }
    assert.ok(bowed, 'he bows to An Tiêm');
    assert.equal(g.said('mai.king.sorry.2'), 1);
    g.work(KINGS, () => g.is('king'), { sec: 120 });
    assert.ok(g.said('mai.king.thanks') > 0, 'the man has a piece too');
    assert.ok(g.said('mai.king.beard') > 0);
    assert.ok(g.said('mai.king.legend') > 0, 'the book does not say which king it was');
  }
});

test('with the big button only, the king hears the story at each grade', () => {
  for (const grade of GRADES) { const g = open(grade); g.button(KINGS, () => g.is('king'), { sec: 300 }); assert.ok(g.is('king')); }
});

test('bà gets the seeds, the page of the end comes, and on the sixth day there is a ripe fruit', () => {
  for (const way of ['work', 'button']) {
    const g = maiAfter('back', { grade: 1, at: ['phu-dong', 11, 28.6], hour: 9 });
    g.meet('npc:grandma', () => g.s.workState(SEEDS_BA));
    g[way](SEEDS_BA, () => g.is('end'), { sec: 90 });
    g.run(2);
    assert.ok(g.is('end'));
    assert.equal(g.thing(BA_BED).look, bedLook(0, 0));
    g.profile.tet.dua.day -= RIPE;
    g.run(2);
    assert.equal(g.thing(BA_BED).look, bedLook(0, RIPE));
    assert.ok(g.is('grown'), 'bà knocks on it');
  }
  const looks = Array.from({ length: RIPE + 1 }, (_, d) => bedLook(0, d));
  assert.equal(new Set(looks).size, RIPE + 1, 'each morning it looks different');
});

test('the seeds come first: on a day when bà asks for Tết too, she takes them at the first touch', () => {
  const g = maiAfter('back', { at: ['phu-dong', 11.5, 28], hour: 8 });
  // The land of the seeds is ready, and the calendar gives her a question about Tết.
  g.profile.tet = { ...g.profile.tet, tet: { rice: 0 } };
  // The rice of the second story is ripe too, and waits beside.
  g.profile.flags['lang.gold'] = true;
  delete g.profile.flags['lang.cut'];
  for (let i = 0; i < 60 && !g.s.workState(SEEDS_BA); i += 1) {
    if (g.box) { assert.ok(!/tet\.call/.test(g.box.textKey), g.box.textKey); g.read(); } else if (i % 4 === 0) g.s.command({ type: 'tap', target: { person: 'npc:grandma' } });
    g.run(0.5);
  }
  assert.ok(g.s.workState(SEEDS_BA), 'the seeds go into the earth');
  assert.equal(g.said('dlg.grandma.tet.call.0'), 0);
});

test('the end: a page with the sign of the child, two friends on the first page, and one more section of bamboo', () => {
  const sign = starSign();
  const page = END_PAGES['mai-an-tiem'];
  assert.ok(page.items({ flags: {}, mai: { sign } }).some((i) => i.thing === `tet:thuyen-dau:${sign}`), 'the sign is on the sail');
  for (const look of ['an-tiem', 'so', 'mai-co', 'lang-lieu-king']) assert.ok(page.items({ flags: {} }).some((i) => i.look === look));
  assert.deepEqual(pagesOf({ flags: { 'mai.end': true } }), ['mai-an-tiem']);
  assert.ok(['an-tiem', 'so'].every((id) => friendsOf({ 'mai.end': true }).some((f) => f.id === id) && !friendsOf({}).some((f) => f.id === id)));
  assert.equal(bambooSections({ flags: { 'lang.end': true, 'mai.end': true } }), 2);
  assert.ok(STORIES.at(-1).over({ 'mai.end': true }));
  assert.equal(ABOUT_STORIES.includes('mai-an-tiem'), OPEN, 'the page for the parents names the story when a player can open it');
});

test('in the days of Tết the red fruits stand in the yard of bà, and on no other day', () => {
  const fruits = (date) => { const g = maiAfter('end', { at: ['phu-dong', 11.5, 28], now: new Date(`${date}T10:00:00`).getTime() }); g.run(2); return Boolean(g.thing('mai:tet')); };
  assert.equal(fruits('2027-02-06'), true);
  assert.equal(fruits('2026-07-01'), false);
});
