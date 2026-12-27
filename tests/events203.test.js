// The small events of the day (#203). The ducks: with all the ducks in the pen, presses of the big button alone
// bring the count of the farmer (the button was empty until a tap on the farmer, and the star went back and
// forth between the farmer and the smith), also from far away; and the open work of the ducks does not
// keep a child awake who stands at the place of rest at night. At the market of the same kind: with all the
// rice on the mat, the button asks the seller.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';

const ducks = (grade) => event('duck', grade);
async function event(id, grade) {
  // The story of the ducks up to the yes of the child, with the person of this event.
  const story = JSON.parse(JSON.stringify(load('tests/stories/event-duck.json')).replaceAll('"duck"', `"${id}"`).replaceAll('event:duck', `event:${id}`));
  const steps = story.steps.slice(0, story.steps.findIndex((x) => x.read) + 1);
  let session = null;
  const events = [];
  const failures = await runHeadless({ ...story, profile: { ...story.profile, grade, items: { rice: 30 } }, steps }, { onSession: (x) => {
    session = x;
    x.listen((e) => events.push(e));
  } });
  assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
  const run = (sec) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const said = (key) => events.some((e) => e.type === 'open' && e.textKey === key);
  return {
    session, run, said, events,
    hero: () => getEntity(session.state, 'hero'),
    press() {
      session.command({ type: 'hands', id: session.action()?.id ?? null });
      run(4);
    },
  };
}

for (const grade of [0, 1, 3, 5]) {
  test(`${grade ? `grade ${grade}` : 'K'}: presses alone bring all the ducks and the count of the farmer`, async () => {
    const h = await ducks(grade);
    let empty = 0;
    for (let k = 0; k < 60 && !h.said('event.duck.counted'); k++) {
      empty = h.session.action() ? 0 : empty + 1;
      assert.ok(empty < 5, `the button is empty ${empty} times, at press ${k}`);
      h.press();
    }
    assert.ok(h.said('event.duck.all'), 'all the ducks are in');
    assert.ok(h.said('event.duck.counted'), 'the farmer counts them');
  });
}

test('with all the ducks in, a press from far away goes to the farmer', async () => {
  const h = await ducks(1);
  for (let k = 0; k < 60 && !h.said('event.duck.all'); k++) h.press();
  assert.ok(!h.said('event.duck.counted'));
  const farmer = getEntity(h.session.state, 'event:duck').position;
  Object.assign(h.hero().position, { x: farmer.x - 24, z: farmer.z + 2 });
  h.session.command({ type: 'tap', target: { ground: { x: farmer.x / 2 - 12, y: farmer.z / 2 + 1, h: 0, thing: false, object: null } } });
  h.run(1);
  for (let k = 0; k < 8 && !h.said('event.duck.counted'); k++) h.press();
  assert.ok(h.said('event.duck.counted'), 'the farmer counts them');
});

test('at night, a child at the place of rest sleeps, also with the work of the ducks open; the next morning the work is over', async () => {
  const h = await ducks(0);
  const spot = h.session.restSpot();
  h.session.state.clock.minutes = 21 * 60;
  Object.assign(h.hero().position, { x: spot.x * 2, z: spot.y * 2 });
  // The last tap of the child is on the ground there, and not on the farmer.
  h.session.command({ type: 'tap', target: { ground: { x: spot.x, y: spot.y, h: 0, thing: false, object: null } } });
  h.run(1);
  assert.ok(query(h.session.state, 'zone').some((z) => z.id === 'zone:trial-event-duck' && !z.zone.done), 'the work is open');
  assert.equal(h.session.action()?.act, 'sleep');
  h.press();
  assert.ok(h.events.some((e) => e.type === 'sleep'), 'the hero sleeps');
  h.run(2);
  assert.ok(!h.session.waitingEvent(), 'nobody waits for the child with the old work');
});

for (const grade of [0, 2, 4]) {
  test(`${grade ? `grade ${grade}` : 'K'}: the market: with all the rice on the mat, the presses ask the seller, she gives the extra rice back, and the next press is the trade`, async () => {
    const h = await event('market', grade);
    const zone = (id) => getEntity(h.session.state, `zone:${id}`)?.zone;
    let empty = 0;
    let asked = 0;
    for (let k = 0; k < 60 && zone('trial-event-market') && !zone('trial-event-market').done; k++) {
      empty = h.session.action() ? 0 : empty + 1;
      assert.ok(empty < 5, `the button is empty ${empty} times, at press ${k}`);
      const from = h.events.length;
      const left = zone('event-market-pile').items.length + (h.hero().hands?.holds ? 1 : 0);
      h.press();
      // The answer of the seller: the try (the event skill), and her line or the count of a mentor.
      if (!h.events.slice(from).some((e) => e.type === 'skill')) continue;
      // The first time, presses alone ask the seller only when no rice is left to bring. Then she gives the
      // extra rice back, and the next press is the trade.
      if (!asked) assert.equal(left, 0, 'the first question');
      asked += 1;
    }
    assert.ok(asked <= 2, `the seller answers ${asked} times`);
    assert.ok(h.said('event.market.done'), 'the trade');
  });
}
