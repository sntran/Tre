// The small things of #197: the star of the clump, the button after a person changes it, the hero
// beside the anvil, the ring and the line of the smith, the end of a raid, a fact one time each day,
// a person who waits in an event, the slower mark of the staffs, and the names of the calf.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';
import { storyStars } from '../src/core/stars.js';
import { aimAt, aimRise, AIM_RISE, AIM_SLOW } from '../src/core/world/systems/work.js';
import { counterShows } from '../src/core/items.js';
import { gradeIds, gradeName } from '../src/core/grades.js';

const vi = load('i18n/vi.json');

// A story up to a step, with its tools. upto(steps): the number of steps to play.
async function at(name, upto, { grade = null, before = [] } = {}) {
  const story = load(`tests/stories/${name}.json`);
  grade ??= story.profile.grade;
  let session = null;
  const events = [];
  const failures = await runHeadless({ ...story, profile: { ...story.profile, grade }, steps: [...before, ...story.steps.slice(0, upto(story.steps))] }, { onSession: (x) => {
    session = x;
    x.listen((e) => events.push(e));
  } });
  assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
  const step = () => {
    if (session.screen) session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'close' });
    session.step();
    session.events();
  };
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) step(); };
  const until = (is, sec, what) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (is()) return;
      step();
    }
    assert.fail(`${what} did not come in ${sec} seconds`);
  };
  const press = (id = session.action()?.id) => session.command({ type: 'hands', id });
  const tap = (target, sec = 6) => { session.command({ type: 'tap', target }); run(sec); };
  const said = (key) => events.some((e) => (e.textKey ?? e.key) === key);
  const hero = () => getEntity(session.state, 'hero');
  const zone = (id) => getEntity(session.state, `zone:${id}`)?.zone;
  const stars = () => storyStars({ data: session.data, profile: session.profile, state: session.state, session, mapData: session.map, groundY: () => 0, top: () => 4 });
  return { session, events, run, until, press, tap, said, hero, zone, stars };
}
const read = (steps) => steps.findIndex((s) => s.read === true) + 1;
const cellFree = (h, x, y) => h.session.tileMap.walkable(Math.floor(x), Math.floor(y));
// The hero stands at a free cell near a place (map cells).
function put(h, x, y) {
  for (let r = 0; r < 12; r++) for (let a = 0; a < 16; a++) {
    const q = { x: x + r * Math.cos(a * Math.PI / 8), y: y + r * Math.sin(a * Math.PI / 8) };
    if (!cellFree(h, q.x, q.y)) continue;
    delete h.hero().route;
    Object.assign(h.hero().position, { x: q.x * 2, z: q.y * 2 });
    return;
  }
}

for (const grade of [0, 3]) {
  test(`grade ${grade || 'K'}: the clump keeps its star when the woodcutter and the child are far from it`, async () => {
    const h = await at('staffs-bamboo', read, { grade });
    const c = h.zone('trial-staffs').clump;
    for (const far of [12, 30, 60]) {
      put(h, c.x / 2 + far, c.z / 2);
      h.run(0.2);
      const main = h.stars().find((s) => s.main);
      assert.ok(main, `${far} cells away: a star`);
      assert.ok(Math.hypot(main.x - c.x / 2, main.y - c.z / 2) < 6, `${far} cells away: the star is at the clump, not at ${main.who}`);
    }
  });

  test(`grade ${grade || 'K'}: at dusk the star is over the clump near the work, not over the place of rest`, async () => {
    const h = await at('staffs-bamboo', read, { grade });
    const c = h.zone('trial-staffs').clump;
    h.session.state.clock.minutes = 17.7 * 60;
    put(h, c.x / 2 + 12, c.z / 2);
    h.run(0.2);
    assert.ok(h.session.restNow(), 'at the hour of rest');
    const main = h.stars().find((s) => s.main);
    assert.ok(main?.work && Math.hypot(main.x - c.x / 2, main.y - c.z / 2) < 6, JSON.stringify(main));
  });
}

test('grade K: after the teacher takes the stick over ten back, a press at once puts no new stick', async () => {
  // Up to "Giờ đến lượt cháu."
  const h = await at('trial-scholar', (s) => read(s) + 1, { grade: 0 });
  const count = () => h.zone('mat').items.length;
  const rod = () => query(h.session.state, 'item').find((e) => e.item.kind === 'rod' && e.item.zone === 'rods' && !e.item.held);
  h.tap({ thing: rod().id });
  // With ten sticks on the mat the button is the tie (#217): the child touches a stick for one more.
  for (let i = 0; i < 40 && count() < 11; i++) {
    if (count() >= 10 && !h.session.carried()) h.tap({ thing: rod().id });
    h.press();
    h.run(1.2);
  }
  assert.equal(count(), 11, 'eleven sticks are on the mat');
  // The child presses again and again, one press each 0.3 seconds: more sticks go on the mat, the
  // teacher counts, he takes the extra ones back, and a press ties the bundle of ten.
  let back = false;
  let after = 0;
  for (let i = 0; i < 200 && !h.events.some((e) => e.type === 'tie' && back); i++) {
    if (h.said('mentor.scholar.extra')) back = true;
    const was = count();
    h.press();
    h.run(0.3);
    if (back && count() > was) after += 1;
  }
  assert.ok(back, 'the teacher took the extra sticks back');
  assert.equal(after, 0, 'no stick came back to the mat');
  assert.ok(getEntity(h.session.state, 'bundle:scholar:0'), 'the press after the count ties the bundle');
});

for (const grade of [0, 3]) {
  test(`grade ${grade || 'K'}: a hero on the anvil of the trial of the smith steps to its side, also right after a press`, async () => {
    const h = await at('trial-smith', read, { grade });
    h.run(20);
    const a = h.zone('trial-smith').anvil;
    delete h.hero().route;
    Object.assign(h.hero().position, { x: a.x + 0.2, z: a.z });
    h.run(1.5);
    const p = h.hero().position;
    assert.ok(Math.hypot(p.x - a.x, p.z - a.z) > 1.6, 'the hero is off the anvil');
    // Beside it on the screen, not behind it: there his feet show on the iron through the pale anvil.
    const across = ((p.x - a.x) - (p.z - a.z)) / Math.SQRT2;
    assert.ok(Math.abs(across) >= 2, `${across.toFixed(1)} half blocks to the side on the screen`);
    // And not on a thing that lies there: the gấc that shows the color (grade 3), the blades.
    for (const e of h.session.state.entities.filter((x) => /^(gac|blade):smith/.test(x.id) && !x.hidden)) {
      const d = Math.hypot(p.x - e.position.x, p.z - e.position.z);
      assert.ok(d >= 1.5, `${e.id} is ${d.toFixed(1)} half blocks from him`);
    }
  });
}

// The two boxes before the first act (#216) and the lines that come later: each thing that a line names has its ring, and
// the ring of the trough is only at a line that names the trough.
test('each line of the smith has its ring on the thing that it names: the anvil, the iron, or the trough', () => {
  const d = load('data/dialogue/village.json').dialogues.find((x) => x.id === 'smith.trial');
  const lines = [...Object.values(d.nodes), ...d.during];
  assert.ok(lines.some((n) => /(?<!\p{L})đe(?!\p{L})/u.test(vi[n.textKey])), 'a line names the anvil');
  assert.ok(lines.some((n) => /máng/.test(vi[n.textKey])), 'a line names the trough');
  for (const n of lines) {
    const text = vi[n.textKey];
    assert.ok(n.names?.length, `${n.textKey}: the line has its ring`);
    if (/(?<!\p{L})đe(?!\p{L})/u.test(text)) assert.ok(n.names.some((id) => /anvil/.test(id)), `${n.textKey}: ${n.names.join(', ')}`);
    if (/(?<!\p{L})sắt(?!\p{L})/iu.test(text)) assert.ok(n.names.some((id) => /iron|anvil/.test(id)), `${n.textKey}: ${n.names.join(', ')}`);
    assert.equal(n.names.some((id) => /trough/.test(id)), /máng/.test(text), `${n.textKey}: ${n.names.join(', ')}`);
  }
});

for (const name of ['raid-soldiers', 'raid-boss']) {
  test(`${name}: every enemy is off the road before the first line after the win`, async () => {
    const story = load(`tests/stories/${name}.json`);
    const upto = story.steps.findIndex((x) => x.expect?.some?.((f) => f.text?.shown === 'share.start'));
    let raid = null;
    let states = null;
    const failures = await runHeadless({ ...story, steps: story.steps.slice(0, upto) }, { onSession: (session) => session.listen((e) => {
      raid = getEntity(session.state, 'raid')?.raid ?? raid;
      const def = raid && session.data.raids.raids[raid.id];
      if (def && e.textKey && [def.noteKey, def.historyKey, def.historyShortKey].includes(e.textKey)) states ??= raid.enemies.map((x) => x.state);
    }) });
    assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
    assert.ok(states, 'the line after the win');
    assert.ok(states.every((x) => x === 'gone'), states.join(', '));
  });
}

test('the next group of the enemy is not on the road during a raid and its share, and comes back after the share', async () => {
  const story = load('tests/stories/raid-soldiers.json');
  const upto = story.steps.findIndex((x) => x.expect?.some?.((f) => f.text?.shown === 'share.start'));
  let session = null;
  const failures = await runHeadless({ ...story, steps: [...story.steps.slice(0, upto + 1), { read: true }, { wait: 2 }] }, { onSession: (x) => { session = x; } });
  assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
  const groups = () => session.persons().filter((p) => p.kind === 'encounter').map((p) => p.ref);
  assert.deepEqual(groups(), [], 'no enemy at the share');
  getEntity(session.state, 'zone:trial-share').zone.done = true;
  for (let i = 0; i < 60; i++) {
    session.step();
    session.events();
  }
  assert.ok(groups().length > 0, 'the next group is there after the share');
});

test('a look says its fact one time each day', async () => {
  const h = await at('staffs-bamboo', () => 0);
  h.run(1);
  const z = h.session.triggers.list.find((t) => t.on === 'tap' && t.action?.textKey && Object.keys(t.action).length === 1 && !t.when && !t.once);
  assert.ok(z, 'a thing with a fact');
  const key = z.action.textKey;
  put(h, z.x - 1, z.y - 1);
  h.run(1);
  const looks = () => h.session.action()?.target === `look:${z.id}`;
  assert.ok(looks(), `the button looks at ${z.id}: ${JSON.stringify(h.session.action())}`);
  h.press();
  h.run(8);
  assert.ok(h.said(key));
  assert.ok(!looks(), 'the fact does not come again today');
  h.session.state.clock.minutes += 24 * 60;
  h.run(1);
  assert.ok(looks(), 'the next day, the look is there again');
});

for (const grade of [0, 3]) {
  test(`grade ${grade || 'K'}: while the farmer waits for her ducks, the trial of bà lang does not start, and far away the star is over the farmer`, async () => {
    // The trials are open, and the child said yes to the farmer.
    const duck = load('tests/stories/event-duck.json').steps;
    const h = await at('trial-healer', () => 0, { grade, before: duck.slice(0, read(duck)) });
    const farmer = getEntity(h.session.state, 'event:duck');
    assert.ok(h.session.waitingEvent(), 'the farmer waits');
    const healer = getEntity(h.session.state, 'npc:healer');
    put(h, healer.position.x / 2 + 1, healer.position.z / 2 + 1);
    h.run(0.5);
    const from = h.events.length;
    h.tap({ person: 'npc:healer' }, 4);
    h.press();
    h.run(5);
    assert.ok(h.events.slice(from).some((e) => e.textKey === 'event.duck.others' && e.id === 'npc:healer'), h.events.slice(from).filter((e) => e.textKey).map((e) => e.textKey).join(', '));
    assert.equal(vi['event.duck.others'], 'Cô nuôi vịt đang chờ cháu đấy.');
    assert.ok(!getEntity(h.session.state, 'zone:trial-healer'), 'the trial did not start');
    put(h, farmer.position.x / 2 + 30, farmer.position.z / 2);
    h.run(0.2);
    assert.deepEqual(h.stars().map((s) => s.id), ['event:duck']);
    // On the whole way back to her, the star stays over her.
    const far = { x: h.hero().position.x / 2, y: h.hero().position.z / 2 };
    for (let k = 0; k <= 10; k++) {
      put(h, far.x + ((farmer.position.x / 2 - far.x) * k) / 10, far.y + ((farmer.position.z / 2 - far.y) * k) / 10);
      assert.deepEqual(h.stars().map((s) => s.id), ['event:duck'], `${k * 10}% of the way`);
    }
    put(h, far.x, far.y);
    // After the event, the trial starts again.
    for (const e of query(h.session.state, 'zone')) if (e.id === 'zone:trial-event-duck') e.zone.done = true;
    assert.equal(h.session.waitingEvent(), null);
  });
}

test('after two misses at K and grade 1, the mark of the slash goes up one ring each 0.8 seconds', () => {
  assert.equal(aimRise({ level: 0, fails: 1 }), AIM_RISE);
  assert.equal(aimRise({ level: 0, fails: 2 }), AIM_SLOW);
  assert.equal(aimRise({ level: 1, fails: 5 }), AIM_RISE);
  assert.equal(AIM_SLOW, 0.8);
  assert.equal(aimAt(AIM_RISE + 0.79, 6, AIM_SLOW), 1);
  assert.equal(aimAt(AIM_RISE + 0.81, 6, AIM_SLOW), 2);
  assert.equal(aimAt(AIM_RISE + 1.61, 6, AIM_SLOW), 3);
});

test('a child who cannot type has names to touch, for the hero and for the calf', () => {
  const hero = load('data/hero.json');
  for (const list of [hero.names.boy, hero.names.girl, hero.friendNames.nghe]) {
    assert.ok(list.length >= 3);
    assert.ok(list.every((n) => n.length <= hero.nameMax));
  }
});

test('a gift of eggs flies to its own small place under the rice, and the big number is always the rice (#197, #209)', () => {
  const items = load('data/items.json');
  const see = (egg, flying) => counterShows(items, 'rice', { rice: 10, egg }, { flying: { egg: flying } });
  assert.deepEqual(see(0, 0), { n: 10, others: [] });
  assert.deepEqual(see(2, 2), { n: 10, others: [{ id: 'egg', n: 0 }] }, 'the place is there before the first egg lands');
  assert.deepEqual(see(2, 1), { n: 10, others: [{ id: 'egg', n: 1 }] });
  assert.deepEqual(see(2, 0), { n: 10, others: [{ id: 'egg', n: 2 }] });
});

test('each choice of the hero creation has its words for the voice, in Vietnamese and in English', () => {
  const { grades } = load('data/config/game.json');
  assert.ok(gradeIds(grades).length >= 6);
  for (const dict of [load('i18n/vi.json'), load('i18n/en.json')]) {
    for (const key of ['create.girl', 'create.boy', ...gradeIds(grades).map((g) => gradeName(g, grades).key)]) assert.ok(dict[key], key);
  }
});
