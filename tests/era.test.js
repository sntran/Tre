// The whole of Era 1 in one profile (#9), and the three places where a child could not go on: a raid
// that waited for ever for a new tool, a task left open far away that took every talk and the sleep
// from the button, and the bamboo at the end of the raid of the general.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playEra } from './era.js';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { load } from './helpers.js';

const PATH = ['trials/meet', 'trials/five', 'trials/back', 'giong/messenger', 'giong/speak', 'horse/iron', 'horse/forge', 'horse/rice', 'defend/soldiers', 'defend/staffs', 'defend/boss', 'farewell/go', 'exam/exam', 'home/teacher'];
for (const [grade, seed] of [[1, 7], [2, 7]]) {
  test(`a child of grade ${grade} plays Era 1 from grandma to the way home, with the stars, taps, and presses`, async () => {
    const lines = [];
    const r = await playEra({ grade, seed, log: (x) => lines.push(x) });
    assert.ok(r.ok, `stopped: ${lines.slice(-6).join('\n')}`);
    const goals = r.parts.map((p) => p.goal);
    assert.deepEqual(goals.filter((g) => PATH.includes(g)), PATH);
    assert.ok(r.session.profile.titles.length >= 1, 'the title');
  });
}

async function at(name, steps = [], over = {}) {
  const raw = load(`tests/stories/${name}.json`);
  let session = null;
  const events = [];
  const bad = await runHeadless({ ...raw, ...over, profile: { ...raw.profile, ...(over.profile ?? {}), flags: { ...raw.profile.flags, ...(over.profile?.flags ?? {}) } }, steps }, { onSession: (x) => { session = x; x.listen((e) => events.push(e)); } });
  assert.deepEqual(bad, []);
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i++) {
      if (session.screen) session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'closed' });
      session.step();
      session.events();
    }
  };
  return { session, events, run };
}

test('a raid that waits for a new tool says its line again, and then goes on without the tool', async () => {
  const raw = load('tests/stories/raid-soldiers.json');
  const h = await at('raid-soldiers', raw.steps.slice(0, 3));
  const raid = () => getEntity(h.session.state, 'raid').raid;
  h.run(1);
  // The trap of the villager is down, and the raid waits for the helpers.
  raid().trapDone = true;
  raid().hold = { tool: 'helpers' };
  const from = h.events.length;
  const lines = () => h.events.slice(from).filter((e) => e.type === 'open' && e.textKey === 'raid.tool.helpers').length;
  h.run(14);
  assert.equal(lines(), 1, 'the line comes again');
  assert.ok(raid().hold, 'the raid still waits');
  h.run(20);
  assert.equal(raid().hold, null, 'the raid goes on');
});

test('a task that is open far away takes no talk and no sleep from the button', async () => {
  const h = await at('staffs-star');
  const s = h.session;
  // The plots of Xóm Ruộng stay open, far from the woodcutter.
  s.state.entities.push({ id: 'zone:trial-plant', keep: true, zone: { id: 'trial-plant', rule: 'trial', task: 'trial-plant', done: false, items: [] }, position: { x: 100, y: 2, z: 100 } });
  const w = getEntity(s.state, 'npc:woodcutter');
  const hero = getEntity(s.state, 'hero');
  Object.assign(hero.position, { x: w.position.x - 2, z: w.position.z + 1 });
  h.run(1);
  assert.equal(s.action()?.act, 'talk');
  s.state.clock.minutes = Math.floor(s.state.clock.minutes / 1440) * 1440 + 21 * 60;
  h.run(1);
  Object.assign(hero.position, { x: w.position.x - 60, z: w.position.z + 30 });
  h.run(1);
  assert.equal(s.action()?.act, 'sleep', 'at night the sleep is on the button');
});

test('the bamboo of the general: the clump glows, the big button takes it, and Gióng calls again', async () => {
  const raw = load('tests/stories/raid-boss.json');
  const i = raw.steps.findIndex((x) => x.tap?.raid === 'bamboo');
  const h = await at('raid-boss', raw.steps.slice(0, i));
  h.run(0.5);
  assert.equal(h.session.action()?.target, 'bamboo:raid');
  assert.ok(h.events.some((e) => e.type === 'glowSeq' && e.ids.includes('bamboo:raid')), 'the clump glows');
  h.run(12);
  assert.ok(h.events.some((e) => e.textKey === 'raid.bamboo.again'), 'Gióng calls again');
  h.session.command({ type: 'hands', id: h.session.action().id });
  h.run(10, () => h.session.profile.flags['era1.boss.won']);
  assert.equal(h.session.profile.flags['era1.boss.won'], true);
});

test('a tap on the star of a person goes to that person, also with another person beside', async () => {
  const h = await at('giong-speaks');
  const s = h.session;
  h.run(1);
  const mother = getEntity(s.state, 'npc:mother');
  const other = s.state.entities.find((e) => e.person?.kind === 'npc' && !['mother', 'giong-boy'].includes(e.person.ref) && e.position && !e.hidden);
  Object.assign(other.position, { x: mother.position.x + 1.5, z: mother.position.z + 1.5 });
  const hero = getEntity(s.state, 'hero');
  Object.assign(hero.position, { x: mother.position.x + 14, z: mother.position.z + 4 });
  const seen = h.events.length;
  s.command({ type: 'tap', target: { ground: { x: mother.position.x / 2, y: mother.position.z / 2, h: 3, thing: false, object: null, goal: true } } });
  h.run(0.2);
  h.run(12, () => !hero.route);
  s.command({ type: 'hands', id: s.action()?.id });
  h.run(6, () => h.events.slice(seen).some((e) => e.textKey === 'dlg.giong.speaks.n1'));
  assert.ok(h.events.slice(seen).some((e) => e.textKey === 'dlg.giong.speaks.n1'), h.events.slice(seen).filter((e) => e.textKey).map((e) => e.textKey).join(', '));
});
