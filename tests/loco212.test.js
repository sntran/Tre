// Lò cò (#212): one way around the court, the big button hops, a slip costs one square, and a child of the
// village plays the first turn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getEntity } from '../src/core/world/state.js';
import { runHeadless, data } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { load } from './helpers.js';

const L = data.folkgames.loCo;
const vi = load('i18n/vi.json');

async function game(grade) {
  const t = { session: null, events: [], presses: 0 };
  const failures = await runHeadless({ name: 'loco212', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: 'nhay-lo-co', steps: [] }, {
    onSession: (x) => { t.session = x; x.listen((e) => t.events.push(e)); },
  });
  assert.deepEqual(failures, []);
  t.run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i++) { t.session.step(); t.session.events(); }
    return until();
  };
  t.folk = () => t.session.folk();
  t.hero = () => getEntity(t.session.state, 'hero').position;
  t.press = (held = 0.1) => {
    const a = t.session.action();
    assert.ok(a, 'the big button has an act');
    t.presses += 1;
    if (a.hold) {
      t.session.command({ type: 'hold', on: true, id: a.id });
      t.run(held);
      t.session.command({ type: 'hold', on: false });
    } else t.session.command({ type: 'hands', id: a.id });
    return a.act;
  };
  assert.ok(t.run(30, () => t.folk()?.phase === 'throw'), 'the call');
  return t;
}
// The throw into the called square.
function goodThrow(t) {
  assert.equal(t.press(L.rate * (t.folk().call + 0.5)), 'throw');
  assert.ok(t.run(4, () => t.folk()?.phase === 'hop'), 'the hops');
  t.run(1);
}
const said = (t, key) => t.events.some((e) => e.type === 'open' && e.textKey === key);
const home = (t) => t.events.some((e) => e.type === 'round' && e.game === 'loco');

for (const grade of [0, 1, 2, 3, 4, 5]) {
  test(`grade ${grade || 'K'}: the big button alone ends one turn, with at most 14 presses; it shows the long hop only in front of the shard`, async () => {
    const t = await game(grade);
    assert.ok(t.events.some((e) => e.type === 'showTurn'), 'a child of the village plays the first turn');
    goodThrow(t);
    t.presses = 0;
    const acts = [];
    let last = { ...t.hero() };
    while (!home(t) && t.presses < 30) {
      const ghost = getEntity(t.session.state, 'folk:leap');
      const leap = !ghost.hidden;
      const to = { ...ghost.position };
      const act = t.press(leap ? L.long + 0.2 : 0.1);
      acts.push(act);
      assert.equal(act === 'leap', leap, `${act}: the see-through hero stands past the shard with the long hop`);
      t.run(1.2);
      if (leap) assert.ok(Math.hypot(t.hero().x - to.x, t.hero().z - to.z) < 0.6, 'the hero lands where the see-through hero stood');
      const p = t.hero();
      assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 6, 'no hop from one end of the court to the other');
      last = { ...p };
      t.run(1);
    }
    assert.ok(home(t), 'the end of the turn');
    assert.ok(t.presses <= 14, `${t.presses} presses`);
    assert.equal(acts.filter((a) => a === 'leap').length, 1);
    assert.ok(said(t, 'loco.far') && said(t, 'loco.rest') && said(t, 'loco.pick'));
  });

  test(`grade ${grade || 'K'}: three fast presses cost at most one square, and a short press at the shard is no end`, async () => {
    const t = await game(grade);
    goodThrow(t);
    while (t.folk().hops.pos + 1 !== t.folk().hops.shard) { t.press(); t.run(1.2); }
    const { pos } = t.folk().hops;
    t.press(0.05);
    t.run(2);
    assert.equal(t.folk()?.phase, 'hop', 'the turn goes on');
    assert.equal(t.folk().hops.pos, pos, 'from the last good square');
    assert.ok(said(t, 'loco.fail.shard'));
    t.press(L.long + 0.2);
    t.run(1.2);
    const from = t.folk().hops.pos;
    for (let i = 0; i < 3; i++) { t.press(0.03); t.run(0.1); }
    t.run(2.5);
    assert.equal(t.folk()?.phase, 'hop');
    assert.ok(t.folk().hops.pos >= from, `from ${from} to ${t.folk().hops.pos}: one hop and one square back at most`);
  });
}

test('away from the start line the big button walks to it, and the lines say what to do at that moment', async () => {
  const t = await game(3);
  const start = { ...t.hero() };
  Object.assign(t.hero(), { x: start.x + 7, z: start.z });
  t.run(0.3);
  if (t.folk() && Math.hypot(t.hero().x - start.x, t.hero().z - start.z) > 6) {
    assert.equal(t.press(), 'start');
    t.run(6);
    assert.equal(t.session.action()?.act, 'throw', 'at the start line, the button is the throw');
  }
  assert.equal(vi['loco.far'], 'Giữ nút lâu hơn để nhảy qua.');
  assert.ok(!/nhảy qua ô/.test(vi['loco.in']), 'the line of the long hop comes in front of the shard, not before');
});
