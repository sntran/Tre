// The end of a count (#200, #215): the child finds it alone at each grade. The smith says the number at each lump, and
// he asks after a stop. After the smith takes the extra lumps out, the button is the bellows. With the help on (two
// tries that did not fit, or twelve presses with nothing new) he says "Đủ rồi!" at the last lump: the big button never
// gives one lump more, the bellows light up, and a press walks there and blows. The same rule at each work with a count.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load, talkSteps } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';

const story = load('tests/stories/forge-horse.json');
async function atForge(grade = 1) {
  let session = null;
  const failures = await runHeadless({ ...story, profile: { ...story.profile, grade }, steps: story.steps.slice(0, talkSteps(story)) }, { onSession: (s) => { session = s; } });
  assert.deepEqual(failures, []);
  const said = [];
  const events = [];
  session.listen((e) => {
    if (e.type === 'open' && e.textKey) said.push({ key: e.textKey, params: e.params, screen: e.screen });
    events.push(e);
  });
  const run = (sec) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const zone = (id) => getEntity(session.state, `zone:${id}`)?.zone;
  const press = () => { session.command({ type: 'hands', id: session.action()?.id }); run(2); };
  const tap = (target) => { session.command({ type: 'tap', target }); run(4); };
  // One lump from the heap into the hearth: one press takes it and puts it in when the heap and the
  // hearth are in reach (#188); else a tap on the hearth and a second press.
  const lump = () => {
    const id = zone('horse-ore').items.find((x) => !getEntity(session.state, x)?.item.held);
    tap({ thing: id });
    press();
    if (session.carried()) {
      tap({ thing: 'hearth:horse' });
      press();
    }
  };
  return { session, said, events, run, zone, press, tap, lump };
}

const full = (h) => { while (h.zone('hearth').items.length < 6) h.lump(); };
// The lumps never go over the count while the child only presses.
const mash = (h, n) => {
  let most = h.zone('hearth').items.length;
  let presses = 0;
  for (; presses < n && h.zone('hearth') && h.zone('trial-horse').heat === null; presses++) {
    h.press();
    most = Math.max(most, h.zone('hearth')?.items.length ?? 0);
  }
  return { most, presses };
};

test('at K with the help on, from the sixth lump to the dip in at most six touches, with the big button alone, and never a seventh lump', async () => {
  const h = await atForge(0);
  h.zone('trial-horse').fails = 2;
  full(h);
  h.run(1);
  assert.match(h.said.at(-1).key, /^horse\.lump\.enough/);
  const cue = h.events.findLast((e) => e.type === 'cue');
  assert.ok(cue.ids.includes('bellows:horse'), `the bellows light up: ${JSON.stringify(cue.ids)}`);
  assert.equal(h.session.action()?.act, 'blow');
  const { most, presses } = mash(h, 6);
  assert.equal(most, 6, 'no seventh lump');
  assert.notEqual(h.zone('trial-horse').heat, null, 'the iron is on the anvil');
  // The dip: a tap on the iron, and a press when it is red.
  const iron = getEntity(h.session.state, h.zone('trial-horse').iron);
  h.session.command({ type: 'tap', target: { thing: iron.id } });
  for (let i = 0; i < 40 / STEP && (iron.glow ?? 0) < 0.9; i++) { h.session.step(); h.session.events(); }
  h.press();
  assert.ok(h.events.some((e) => e.type === 'hiss'), 'the dip');
  assert.ok(presses + 2 <= 6, `${presses + 2} touches`);
});

for (const grade of [0, 1, 3]) test(`grade ${grade || 'K'}: the put stays after the count; after a stop of six seconds the smith asks, and the button is the bellows`, async () => {
  const h = await atForge(grade);
  full(h);
  assert.ok(!h.said.some((x) => x.key.startsWith('horse.lump.enough')), 'no "Đủ rồi!"');
  assert.equal(h.session.action()?.act, 'put', 'the child finds the end alone');
  h.run(3);
  assert.ok(!h.said.some((x) => x.key === 'horse.enough.ask'));
  h.run(6);
  assert.ok(h.said.some((x) => x.key === 'horse.enough.ask'), h.said.map((x) => x.key).slice(-4).join(' '));
  assert.equal(h.session.action()?.act, 'blow');
  assert.ok(h.events.findLast((e) => e.type === 'cue').ids.includes('bellows:horse'));
});

test('after the smith takes the extra lumps out, the button is the bellows, not one more lump', async () => {
  for (const grade of [0, 3]) {
    const h = await atForge(grade);
    full(h);
    for (let i = 0; i < 2 && h.zone('horse-ore').items.length; i++) h.lump();
    assert.ok(h.zone('hearth').items.length > 6, `K taps on the heap: ${h.zone('hearth').items.length}`);
    h.tap({ thing: 'bellows:horse' });
    h.press();
    assert.equal(h.zone('hearth').items.length, 6, 'the smith took them out');
    assert.equal(h.session.action()?.act, 'blow', `grade ${grade}`);
    h.run(5);
    assert.ok(h.said.some((x) => x.key === 'horse.blow'));
    assert.equal(mash(h, 4).most, 6);
    assert.notEqual(h.zone('trial-horse').heat, null);
  }
});

test('the fisher: after "Đủ hàng rồi" the big button takes no stake more, until the water comes and goes', async () => {
  const fisher = load('tests/stories/trial-fisher.json');
  let full = 0;
  const offers = [];
  await runHeadless(fisher, {
    onSession: (x) => {
      let left = 0;
      x.listen((e) => { if (e.type === 'open' && /^fisher\.(full|pile)$/.test(e.textKey ?? '')) { full += 1; left = Math.round(2 / STEP); } });
      const step = x.step.bind(x);
      x.step = (...a) => {
        const r = step(...a);
        if (left > 0 && left-- && !x.carried()) offers.push(x.action()?.act === 'pick' ? x.action().target : null);
        return r;
      };
    },
  });
  assert.ok(full > 0 && offers.length > 0, 'the fisher said it');
  assert.deepEqual(offers.filter((o) => String(o).startsWith('stake:')), []);
});
