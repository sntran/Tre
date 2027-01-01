// The dream and the yard of the king (#234): the picture is the judge. What the state says is compared with what the
// camera has to draw and with the places of the things. No file here opens a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { getEntity } from '../src/core/world/state.js';
import { RAYS, SUN, starOf, CLOUDS, PUFFS, CURLS, WIDE, driftOf, veil } from '../src/world/dreamsky.js';
import { covered } from '../src/world/stand.js';
import { createVoiceQueue, yieldsToTalk } from '../src/core/bubblevoice.js';
import { speakerLook } from '../src/world/portraits.js';
import { tetLook, tetThing } from '../src/world/tetthings.js';
import { FEAST_PLACES, DISHES } from '../src/stories/lang-lieu/host.js';
import { childAfter, village, flagsTo, playTo } from './lang-child.js';
import { load } from './helpers.js';

const AZ = Math.PI / 4;
const HALF = Math.SQRT1_2;
const LIEU = ['npc:lang-lieu', 'npc:lang-lieu-hill', 'lang:walker'];
const hero = (g) => getEntity(g.s.state, 'hero');
const shown = (g) => g.s.state.entities.filter((e) => e.position && !e.hidden);
// How much a person looks at the camera: 1 is the whole face, 0 is the side, -1 the back.
const face = (e) => Math.cos(e.position.facing - AZ);
// A session with the work of the yard open at one of its parts.
function yard(part, grade = 2) {
  const g = village({ grade, n: 4, clock: 4 * 1440 + 480, flags: flagsTo('hill'), at: ['nghia-linh', 29, 38], tet: part ? { 'lang.offer': { part } } : null });
  g.meet('npc:hung-king', () => g.s.workState('dang-banh'));
  return g;
}
const king = (g) => getEntity(g.s.state, 'npc:hung-king');

test('the sun of the dream has the 14 rays of the bronze drum, and the clouds are round', () => {
  assert.equal(RAYS, 14);
  const star = starOf();
  assert.equal(star.length, 28);
  assert.equal(star.filter((p) => Math.abs(Math.hypot(...p) - SUN.tip) < 1e-9).length, 14);
  assert.ok(SUN.tip > SUN.foot && SUN.foot > SUN.ring && SUN.ring > SUN.core);
  assert.ok(PUFFS.length >= 4 && CURLS.length >= 4);
  // The clouds drift, and each one comes back.
  for (const [x] of CLOUDS) for (const t of [0, 10, 500, 5000]) assert.ok(Math.abs(driftOf(x, t)) <= WIDE);
  assert.ok(driftOf(0, 10) > driftOf(0, 0));
});

test('the paper covers the picture when the world changes to the dream, and nothing of the village is in the dream', () => {
  assert.deepEqual(veil(0), { paper: 0, dream: false });
  assert.deepEqual([veil(0.499).dream, veil(0.5).dream, veil(1).dream], [false, true, true]);
  assert.ok(veil(0.499).paper === 1 && veil(0.5).paper === 1, 'nobody sees the change');
  assert.equal(veil(1).paper, 0);
  const g = childAfter('rice');
  assert.equal(g.s.workDream(), null);
  g.meet('npc:lang-lieu', () => g.s.workState('giac-mo'));
  let most = 0;
  const run = g.run;
  // At each step: the things of the dream are on the mat only when the paper covers the world, or the dream is the picture.
  g.run = (sec, until) => run(sec, () => {
    const d = g.s.workDream();
    if (d) {
      const cast = shown(g).filter((e) => d.cast(e.id));
      if (veil(d.k).dream) most = Math.max(most, cast.length);
      for (const e of cast) assert.ok(e.id === 'hero' || e.id === 'npc:lang-lieu' || e.id.startsWith('giac-mo:'), e.id);
      assert.ok(!veil(d.k).dream || [d.sun.x, d.sun.y, d.sun.z].every(Number.isFinite));
    }
    const has = (id) => shown(g).some((e) => e.id === `giac-mo:${id}`);
    if (has('person-of-light') || has('fish') || has('troi')) assert.ok(d && (veil(d.k).dream || veil(d.k).paper > 0.9), 'a thing of the dream in the village');
    return until?.() ?? false;
  });
  g.work('giac-mo', () => g.s.workState('giac-mo')?.key === 'riddle');
  // The button is the bubble of the one who asks.
  assert.deepEqual([g.s.action()?.act, g.s.action()?.target], ['ask', 'giac-mo:person-of-light']);
  // Both stand, look up, and show their faces.
  for (const id of ['hero', 'npc:lang-lieu']) {
    const e = getEntity(g.s.state, id);
    assert.equal(e.pose, 'up', id);
    assert.ok(!e.sits && face(e) > 0.35, `${id} ${face(e)}`);
  }
  // The four dishes are four pictures, and they lie side by side before the child, each one with its own colors.
  const foods = ['fish', 'meat', 'rice', 'gold'].map((id) => getEntity(g.s.state, `giac-mo:${id}`));
  assert.equal(new Set(foods.map((e) => e.look)).size, 4);
  const colors = foods.map((e) => new Set(tetThing(tetLook(e.look)).parts.map((p) => p.color)));
  assert.ok(colors[0].has('vermilion') && colors[1].has('pork') && colors[2].has('diep') && colors[3].has('gold'));
  const us = foods.map((e) => (e.position.x - e.position.z) * HALF).sort((a, b) => a - b);
  for (let i = 1; i < 4; i++) assert.ok(us[i] - us[i - 1] > 3, 'one dish beside another');
  g.work('giac-mo', () => g.done('dream'));
  g.run(0.5);
  assert.equal(g.s.workDream(), null);
  assert.ok(most >= 8, 'the two, the one who speaks, the mat, and the dishes');
});

test('nobody stands in a dish, in a table, or in another person in the yard of the king', () => {
  const at = Object.entries(FEAST_PLACES);
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const [i, [a, p]] of at.entries()) {
    for (const [b, q] of at.slice(i + 1)) assert.ok(far(p, q) > 3, `${a} and ${b}`);
    for (const d of DISHES) assert.ok(far(p, d) > 5, `${a} and a dish`);
  }
  // The child never comes into a dish or a person on the way to each one of them, also with the stick.
  const g = childAfter('hill');
  const bodies = () => shown(g).filter((e) => e.id !== 'hero' && (/^lang:dish/.test(e.id) || e.person));
  assert.equal(bodies().filter((e) => /^lang:dish/.test(e.id)).length, 3);
  let near = Infinity;
  const look = () => { for (const e of bodies()) near = Math.min(near, Math.hypot(e.position.x - hero(g).position.x, e.position.z - hero(g).position.z)); return false; };
  for (const id of Object.keys(FEAST_PLACES)) {
    if (g.box) g.read();
    g.s.command({ type: 'tap', target: { person: `npc:${id}` } });
    g.run(4, look);
  }
  assert.ok(near > 1.5, `the nearest body: ${near}`);
});

test('a walk to a person ends one step beside the person in the picture, in the whole game', () => {
  for (const [o, ids] of [[{ at: ['phu-dong', 11.5, 28] }, ['npc:grandma', 'npc:healer', 'npc:woodcutter']], [{ flags: flagsTo('hill'), at: ['nghia-linh', 29, 38] }, ['npc:lang-lieu-hill', 'npc:brother-hill', 'npc:king-guard']]]) {
    const g = village({ grade: 1, n: 4, clock: 4 * 1440 + 480, ...o });
    for (const id of ids) {
      for (let k = 0; k < 4; k++) {
        while (g.box) g.read();
        g.s.command({ type: 'tap', target: { person: id } });
        g.run(0.2);
        g.run(14, () => !hero(g).route);
        const e = getEntity(g.s.state, id).position;
        if (Math.hypot(e.x - hero(g).position.x, e.z - hero(g).position.z) < 7) break;
      }
      const e = getEntity(g.s.state, id).position;
      const d = Math.hypot(e.x - hero(g).position.x, e.z - hero(g).position.z);
      assert.ok(d > 2.8 && d < 7, `${id} ${d}`);
      assert.ok(covered(hero(g).position, e, AZ) < 0.3, `${id} is covered: ${covered(hero(g).position, e, AZ)}`);
    }
  }
});

test('the king is whole in each picture of the yard, and the two friends show their faces', () => {
  for (const part of [0, 5]) {
    const g = yard(part);
    for (let t = 0; t < 30; t += 0.5) {
      if (g.box) g.read();
      const view = g.s.matView();
      if (view && g.s.workState('dang-banh')) {
        const p = king(g).position;
        // The highest point of the view is over the head and the feathers of the king (an adult with them: 7 half blocks).
        const high = Math.max(...view.map((q) => q.y * Math.cos(Math.asin(Math.sqrt(0.2))) - (q.x + q.z) * HALF * Math.sqrt(0.2)));
        const head = (p.y + 7) * Math.cos(Math.asin(Math.sqrt(0.2))) - (p.x + p.z) * HALF * Math.sqrt(0.2);
        assert.ok(high >= head, `part ${part}: ${high} ${head}`);
        for (const id of ['hero', 'npc:lang-lieu-hill']) assert.ok(face(getEntity(g.s.state, id)) > 0.3, `${id} shows the back`);
      }
      g.run(0.5);
    }
  }
});

test('before grade 1 the king gets a piece of the first cake from the child, and he eats first', () => {
  const g = yard(4, 0);
  g.run(8, () => g.s.workState('cat-banh'));
  let eats = null;
  const run = g.run;
  g.run = (sec, until) => run(sec, () => { eats ??= shown(g).find((e) => e.act === 'eat')?.id ?? null; return until?.() ?? false; });
  g.work('cat-banh', () => g.said('lang.cat.first'), { sec: 60 });
  assert.ok(g.said('lang.cat.ask.2') && g.said('lang.cat.first'));
  // A press with no touch gives it too: there is only one thing to do.
  const bowl = () => getEntity(g.s.state, 'cat-banh:bowl2');
  const pieces = () => shown(g).filter((e) => /^cat-banh:piece/.test(e.id) && Math.hypot(e.position.x - bowl().position.x, e.position.z - bowl().position.z) < 1).length;
  assert.equal(pieces(), 0);
  g.s.command({ type: 'hands' });
  g.run(3);
  assert.equal(pieces(), 1, 'the piece is in the bowl of the king');
  g.run(8, () => eats);
  assert.equal(eats, 'npc:hung-king');
  // The other part is for the two friends: it goes into two halves of one size.
  const mine = shown(g).find((e) => /^cat-banh:piece/.test(e.id) && Math.hypot(e.position.x - hero(g).position.x, e.position.z - hero(g).position.z) < 6);
  assert.equal(getEntity(g.s.state, 'cat-banh:in1').look, mine.look);
});

test('the crown: one voice at a time, seven people, and the small picture wears it too', () => {
  const g = yard(5);
  const mid = { x: (king(g).position.x + hero(g).position.x) / 2, z: (king(g).position.z + hero(g).position.z) / 2 };
  let most = 0;
  let crowned = false;
  const run = g.run;
  g.run = (sec, until) => run(sec, () => {
    const s = g.s.workState('dang-banh');
    if (s?.sits && !g.box) most = Math.max(most, shown(g).filter((e) => (e.person || e.id === 'hero') && Math.hypot(e.position.x - mid.x, e.position.z - mid.z) < 24).length);
    crowned ||= Boolean(s?.crowned);
    return until?.() ?? false;
  });
  // The box of the narrator is open for a long time: the king waits for its end.
  g.run(4);
  assert.equal(g.box?.textKey, 'lang.choice.silent');
  assert.equal(g.said('lang.choice.s1'), 0);
  g.read();
  g.run(40, () => crowned);
  assert.equal(getEntity(g.s.state, 'npc:lang-lieu-hill').look, 'lang-lieu-king');
  assert.equal(most, 7);
  const { figures } = load('data/figures.json');
  assert.equal(speakerLook('lang-lieu-hill', { figures }), figures['lang-lieu-hill']);
  assert.equal(speakerLook('lang-lieu-hill', { figures, flags: { 'lang.choice': true } }), figures['lang-lieu-king']);
  g.work('dang-banh', () => g.done('choice'), { sec: 80 });
  // All the others stand there again.
  g.run(1);
  for (const id of Object.keys(FEAST_PLACES)) assert.ok(getEntity(g.s.state, `npc:${id}`) && !getEntity(g.s.state, `npc:${id}`).hidden, id);
});

test('the drum of the long talk: each press is a beat, all answer one time to each word, and nothing waits for it', () => {
  const answers = (g) => [0, 1, 2].reduce((a, i) => a + g.said(`lang.king.shout.${i}`), 0);
  const WORDS = ['lang.choice.s1', 'lang.choice.s2', 'lang.choice.lieu', 'lang.choice.brothers', 'lang.choice.sea', 'lang.choice.hill', 'lang.choice.east'];
  const play = (press) => {
    const g = yard(5);
    let n = 0;
    for (let t = 0; t < 90 && g.s.workState('dang-banh')?.key !== 'gift'; t += 0.5) {
      if (g.box) { g.read(); continue; }
      if (press && g.s.workState('dang-banh')?.key === 'drum') { const was = g.s.workState('dang-banh').beats; g.s.command({ type: 'hands' }); assert.equal(g.s.workState('dang-banh').beats, was + 1); n += 1; }
      g.run(0.5);
    }
    assert.equal(g.s.workState('dang-banh').key, 'gift');
    for (const k of WORDS) assert.equal(g.said(k), 1, k);
    assert.ok(!getEntity(g.s.state, 'dang-banh:drum') && !hero(g).arm, 'the drum goes');
    return { g, n };
  };
  const quiet = play(false);
  assert.equal(answers(quiet.g), 0);
  const loud = play(true);
  assert.ok(loud.n > WORDS.length * 2);
  assert.equal(answers(loud.g), WORDS.length);
});

test('there is one Lang Liêu, he says whose son he is, and with the pole nobody rides', () => {
  const g = childAfter('slept'); // the second night has its own bed since #237
  const nghe = () => getEntity(g.s.state, 'friend:nghe');
  const run = g.run;
  g.run = (sec, until) => run(sec, () => {
    const two = shown(g).filter((e) => LIEU.includes(e.id));
    assert.ok(two.length <= 1, two.map((e) => e.id).join(' '));
    if (g.s.profile.flags['lang.carry'] && !g.s.profile.flags['lang.hill'] && !g.box) assert.ok(!hero(g).riding, 'the child rides with the pole');
    return until?.() ?? false;
  });
  g.meet('npc:lang-lieu', () => g.done('carry'), { sec: 60 });
  g.run(1);
  // Nghé stands beside the child, and a touch on her is no ride.
  Object.assign(nghe().position, { x: hero(g).position.x + 2, z: hero(g).position.z });
  g.s.command({ type: 'tap', target: { person: 'friend:nghe', pet: 'friend:nghe' } });
  g.run(1);
  assert.notEqual(g.s.action()?.act, 'ride');
  playTo(g, 'hill');
  assert.equal(g.said('lang.carry.king'), 1);
  const vi = load('i18n/vi.json');
  assert.match(vi['dlg.lang.house.father'], /^Cha ta là vua Hùng/);
  assert.equal(vi['lang.carry.king'], 'Cha ta đang đợi trên kia.');
});

test('a talk box speaks when it opens: the words of the bubbles that went do not hold its line', () => {
  const line = (key, kind, more = {}) => ({ id: 'npc:lang-lieu', key, params: {}, voice: 'man', kind, ...more });
  const q = createVoiceQueue();
  q.offer(line('lang.carry.king', 'line'));
  q.offer(line('world.greet.1', 'line'));
  q.forget(yieldsToTalk);
  q.offer(line('dlg.lang.court.king', 'world', { talk: true }));
  assert.equal(q.next(false).key, 'dlg.lang.court.king');
  // A count, what happened, a riddle, and the card of a print keep their voice.
  for (const l of [line('num.2', 'count'), line('a', 'world'), line('b', 'goal'), line('riddle.ask.1', 'line'), { ...line('c', 'line'), id: 'print' }, line('d', 'line', { talk: true })]) assert.ok(!yieldsToTalk(l), l.key);
});
