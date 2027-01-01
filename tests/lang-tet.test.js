// The second half of the story of Lang Liêu (#225): the dream, the cakes, the monkeys, the way up the hill, the day of
// the offering, and home for Tết. A child plays all of it with taps and the big button; no file here opens a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { getEntity } from '../src/core/world/state.js';
import { bambooSections } from '../src/core/bamboo.js';
import { tuneFor } from '../src/core/music.js';
import { createRng } from '../src/core/rng.js';
import { foodsOf } from '../src/stories/lang-lieu/dream.js';
import { SHOWS } from '../src/stories/lang-lieu/offer.js';
import { behind } from '../src/stories/lang-lieu/carry.js';
import { FEAST_PLACES, harder } from '../src/stories/lang-lieu/host.js';
import { childAfter, playTo } from './lang-child.js';
import { load } from './helpers.js';

const vi = load('i18n/vi.json');
const keysOf = (g) => g.heard.filter((e) => e.type === 'open' && e.textKey).map((e) => e.textKey);

test('one play of grade 2 from the rice to the morning of Tết, with each great moment in the world', () => {
  const g = playTo(childAfter('rice'), 'end');
  for (const k of ['lang.dream.riddle.ask', 'lang.dream.narrator', 'lang.first.found', 'raid.monkeys.note', 'lang.carry.2', 'lang.king.tell.dream', 'lang.choice.s2', 'lang.choice.end', 'lang.seed.done', 'tet.story.learn', 'tet.day.night', 'tet.day.morning', 'lang.guest.wish', 'tet.day.cut', 'tet.story.year']) assert.ok(g.said(k), k);
  assert.equal(g.lands, 1, 'one boat, home');
  assert.ok(g.heard.some((e) => e.screen === 'voyage' && e.cmd.way.leaves), 'the boat is full of leaves');
  // The words of Lang Liêu are for a younger friend: the works at his mats say no line of bà.
  const until = keysOf(g).indexOf('dlg.lang.hill.home');
  const wrong = [...new Set(keysOf(g).slice(0, until))].filter((k) => vi[k] && /\bbà\b/i.test(vi[k]) && !k.startsWith('dlg.lang.') && !k.startsWith('lang.'));
  assert.deepEqual(wrong, []);
});

test('the dream: the world goes away, and it is the world again in the morning', () => {
  const g = childAfter('rice');
  assert.equal(g.s.workDream(), null);
  g.meet('npc:lang-lieu', () => g.s.workState('giac-mo'));
  g.work('giac-mo', () => g.s.workDream()?.k === 1);
  assert.equal(g.s.workSounds().tune, 'pot');
  assert.ok(getEntity(g.s.state, 'giac-mo:person-of-light'));
  g.work('giac-mo', () => g.done('dream'));
  g.run(0.5);
  assert.equal(g.s.workDream(), null);
  assert.ok(!getEntity(g.s.state, 'giac-mo:person-of-light'));
  assert.equal(Math.floor(g.s.state.clock.minutes / 1440), 5, 'the next morning');
});

test('the riddle of the dream: a press with no look never finds the rice', () => {
  for (let seed = 1; seed < 40; seed++) assert.deepEqual([...foodsOf(createRng(seed))].sort(), ['fish', 'gold', 'meat', 'rice']);
  // The order is free, for a press with no choice asks the question again (#232), also when the rice is the first one.
  const g = childAfter('rice');
  g.meet('npc:lang-lieu', () => g.s.workState('giac-mo'));
  g.work('giac-mo', () => g.s.workState('giac-mo')?.key === 'riddle');
  const before = g.said('lang.dream.riddle.ask');
  for (let i = 0; i < 2; i++) { g.s.command({ type: 'hands' }); g.run(1); }
  assert.equal(g.s.workState('giac-mo').key, 'riddle');
  assert.equal(g.s.workState('giac-mo').chosen, null);
  assert.ok(g.said('lang.dream.riddle.ask') > before, 'the one of the dream asks again');
  assert.equal(g.said('lang.dream.rice'), 0);
});

test('the monkeys: their own words, no lost raid, and a potato for the way home', () => {
  const g = childAfter('round');
  g.meet('npc:lang-lieu', () => g.s.raiding(), { sec: 120 });
  // The child looks for a long time and does nothing: the monkeys eat, and nobody loses.
  g.run(60);
  assert.ok(g.s.raiding(), 'the raid still goes on');
  let gift = false;
  const run = g.run;
  g.run = (sec, until) => { const r = run(sec, until); gift ||= g.s.state.entities.some((e) => /tet:khoai/.test(JSON.stringify([e.look, e.item, e.carry]))); return r; };
  playTo(g, 'monkeys');
  assert.ok(gift, 'a monkey goes home with a potato');
  for (const k of keysOf(g).filter((x) => x.startsWith('raid.'))) assert.doesNotMatch(vi[k], /\bcháu\b/i, k);
  g.run(8, () => (g.box ? (g.read(), false) : g.said('raid.monkeys.note') > 0));
  assert.ok(g.said('raid.monkeys.note'), 'the narrator says that the monkeys are ours');
});

test('the monkeys: a child who knows the slingshot hears of the flag from Lang Liêu, and no line of the village gate', () => {
  const g = childAfter('round');
  g.s.profile.flags['raid.tool.sling'] = true;
  delete g.s.profile.flags['raid.tool.gate'];
  g.meet('npc:lang-lieu', () => g.s.raiding(), { sec: 120 });
  g.run(45, () => (g.box ? (g.read(), false) : false));
  assert.ok(g.said('raid.monkeys.flag'), 'Lang Liêu tells of the flag');
  assert.deepEqual(keysOf(g).filter((k) => k.startsWith('raid.tool.')), []);
});

test('the monkeys: a child who knows the slingshot and throws one step each time sees the count, and then Nghé helps', () => {
  for (const grade of [0, 3, 5]) {
    const g = childAfter('round', { grade });
    for (const k of ['raid.tool.sling', 'raid.tool.gate']) g.s.profile.flags[k] = true;
    g.s.profile.flags['raid.used.sling'] = 6;
    g.meet('npc:lang-lieu', () => g.s.raiding(), { sec: 120 });
    for (let i = 0; i < 60 && !g.done('monkeys'); i++) {
      if (g.box) { g.read(); continue; }
      g.s.command({ type: 'hands' });
      g.run(6);
    }
    assert.ok(g.said('raid.monkeys.look') || g.done('monkeys'), `grade ${grade}: Lang Liêu shows the count`);
    assert.ok(g.done('monkeys'), `grade ${grade}: the story goes on`);
  }
});

test('while the sun goes down, no talk starts again', () => {
  const g = childAfter('round');
  g.meet('npc:lang-lieu', () => g.said('dlg.lang.monkey.n2') > 0);
  g.run(20, () => g.s.raiding() || (g.box ? (g.read(), false) : (g.s.command({ type: 'hands' }), false)));
  assert.equal(g.said('dlg.lang.monkey.n1'), 1);
});

test('the way up the hill: he walks where the child went, and the pole is between the two', () => {
  assert.deepEqual(behind([{ x: 0, z: 0 }, { x: 0, z: 10 }, { x: 5, z: 10 }], 7), { x: 0, z: 8 });
  const g = childAfter('monkeys');
  playTo(g, 'carry');
  g.meet('npc:hung-king', () => getEntity(g.s.state, 'lang:walker') && g.said('lang.carry.0'), { sec: 60 });
  g.run(3);
  const [h, w, p] = ['hero', 'lang:walker', 'lang:pole'].map((id) => getEntity(g.s.state, id).position);
  const far = Math.hypot(h.x - w.x, h.z - w.z);
  assert.ok(far > 4 && far < 8, `${far}`);
  assert.ok(Math.hypot(p.x - (h.x + w.x) / 2, p.z - (h.z + w.z) / 2) < 0.1);
  // A child who stops here finds him again after a load.
  g.s.syncSave();
  g.start(null, {});
  g.run(1);
  assert.ok(getEntity(g.s.state, 'lang:walker'));
});

test('the king tastes: no music and no word; a child who stops in the middle goes on with the next work', () => {
  const g = childAfter('hill');
  g.meet('npc:hung-king', () => g.s.workState('dang-banh'));
  let hush = 0;
  const run = g.run;
  g.run = (sec, until) => run(sec, () => { if (g.s.workSounds()?.hush) hush += 1; return until?.() ?? false; });
  g.work('dang-banh', () => g.s.workState('dang-banh')?.part === 1);
  assert.ok(hush > 90, `the quiet moment is ${hush} steps`);
  // The choice of the rice is done, and then the child closes the game.
  g.work('dang-banh', () => g.s.workState('chon-gao'));
  g.work('chon-gao', () => g.s.workState('dang-banh')?.part === 2);
  g.s.syncSave();
  g.start(null, {});
  g.meet('npc:hung-king', () => g.s.workState('dang-banh'));
  assert.equal(g.s.workState('dang-banh').part, 2);
  g.work('dang-banh', () => g.s.workState('goi-banh'));
});

test('the four things for the king are the four works, and each person of the feast has a place', () => {
  assert.deepEqual(SHOWS.map((s) => s.id), ['chon-gao', 'goi-banh', 'noi-banh', 'cat-banh']);
  assert.equal(Object.keys(FEAST_PLACES).length, 9);
  assert.deepEqual(harder(2), { grade: 3, hard: false });
  assert.deepEqual(harder(5), { grade: 5, hard: true });
});

test('at the choice nobody stands before the king, and Lang Liêu wears the feathers after it', () => {
  const g = childAfter('hill', { tet: { 'lang.offer': { part: 5 } } });
  g.meet('npc:hung-king', () => g.s.workState('dang-banh'));
  g.work('dang-banh', () => g.said('lang.choice.s1') > 0);
  const king = getEntity(g.s.state, 'npc:hung-king').position;
  const heir = getEntity(g.s.state, 'npc:lang-lieu-hill').position;
  for (const e of g.s.state.entities.filter((x) => x.person && !['npc:hung-king', 'npc:lang-lieu-hill'].includes(x.id))) {
    const [dx, dz] = [e.position.x - king.x, e.position.z - king.z];
    assert.ok(!(dx + dz > 1 && dx + dz < 14 && Math.abs(dx - dz) < 2.4), `${e.id} stands before the king`);
  }
  assert.ok(heir);
  g.work('dang-banh', () => g.done('choice'));
  g.run(2);
  assert.equal(getEntity(g.s.state, 'npc:lang-lieu-hill').look, 'lang-lieu-king');
});

test('home for Tết: bà asks for no second evening, the rice grows in its bed, and the bamboo of the title grows', () => {
  const g = childAfter('back');
  playTo(g, 'seed');
  assert.ok(!keysOf(g).some((k) => k.startsWith('grandma.tet.call')), 'one evening of Tết');
  g.run(2);
  assert.match(getEntity(g.s.state, 'lang:lua').look, /lua/);
  const before = bambooSections(g.profile);
  playTo(g, 'end');
  assert.equal(bambooSections(g.profile), before + 1);
  assert.ok(g.said('tet.story.learn') && !g.said('tet.story.teach'));
  // A child who made the cakes with bà before is the teacher now.
  const old = playTo(childAfter('seed', { tet: { tet: { done: '2027-02-05' } } }), 'end');
  assert.ok(old.said('tet.story.teach') && !old.said('tet.story.learn'));
});

test('a scene can choose its tune, and a raid and a quiet moment come first', () => {
  assert.equal(tuneFor({ tune: 'pot', hour: 9 }), 'pot');
  assert.equal(tuneFor({ tune: 'tet', hush: true }), null);
  assert.equal(tuneFor({ tune: 'tet', raid: true }), 'raid');
});
