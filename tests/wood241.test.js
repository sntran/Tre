// The woodcutter of #241: "All the bamboo is in one big mess! Which one is mine?", and after a wrong cut the button was empty for
// twelve seconds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { getEntity } from '../src/core/world/state.js';

const profile = (grade = 1) => ({ name: 'An', grade, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } });
const start = [
  { press: { entity: 'npc:woodcutter' } },
  { until: { event: 'open', with: { screen: 'dialogue' }, timeout: 20 } },
  { read: true },
  { until: { event: 'call', with: { key: 'mentor.woodcutter.first' }, timeout: 15 } },
];
async function atStem(grade = 1, hook = () => {}) {
  let session = null;
  const keys = [];
  const failures = await runHeadless({ name: 'wood-241', profile: profile(grade), clock: 540, at: ['phu-dong', 51, 8.5], steps: start }, {
    onSession: (s) => {
      session = s;
      s.listen((ev) => { if (ev.type === 'open' && ev.textKey) keys.push(ev.textKey); });
      hook(s);
    },
  });
  assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
  return { session, keys };
}
function run(session, seconds, until = () => false) {
  for (let i = 0; i < seconds / STEP && !until(); i++) {
    if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
    session.step();
    session.events();
  }
}
const send = (session, cmd) => {
  session.command(cmd);
  session.events();
};
const wood = (session) => getEntity(session.state, 'zone:trial-woodcutter').zone;
// A mark at a ring with a tap and a press, from beside the stem.
function mark(session, at) {
  const stem = getEntity(session.state, 'stem:woodcutter');
  const hero = getEntity(session.state, 'hero');
  Object.assign(hero.position, { x: stem.position.x + at, z: stem.position.z + 2.5 });
  delete hero.route;
  run(session, 0.5);
  send(session, { type: 'tap', target: { thing: stem.id, along: at } });
  run(session, 0.3);
  send(session, { type: 'hands' });
  run(session, 1.5);
}
// A cut with a tap on the woodcutter and a press.
function cut(session) {
  send(session, { type: 'tap', target: { person: 'npc:woodcutter' } });
  run(session, 3);
  send(session, { type: 'hands' });
  run(session, 1);
}


// A wrong cut: a mark three rings from the end, and the knife.
function wrongCut(session) {
  mark(session, 3);
  cut(session);
}
// From the line of a thing that lies along x to a point (half blocks).
const toLine = (from, len, p) => Math.hypot(Math.max(from.x - p.x, 0, p.x - from.x - len), p.z - from.z);

test('after a wrong cut the button works again in three seconds, and a press brings the new bamboo at once', async () => {
  const { session } = await atStem(1);
  wrongCut(session);
  const z = wood(session);
  for (let i = 0; i < 10 / STEP && !(z.cut && !z.cutSolved); i++) run(session, STEP);
  assert.ok(z.cut && !z.cutSolved, 'a wrong cut');
  run(session, Math.max(0, 3.1 - z.cutAt));
  assert.equal(session.action()?.act, 'restem', 'the picture comes after three seconds');
  run(session, 0.8); // the child looks at it
  const act = session.action();
  assert.equal(act?.act, 'restem', `the button: ${act?.act}`);
  send(session, { type: 'hands', id: act.id });
  run(session, 0.3);
  assert.equal(z.cut, undefined, 'the count ends');
  const stem = getEntity(session.state, 'stem:woodcutter');
  assert.ok(stem && !stem.hidden, 'the new bamboo lies there');
  assert.ok(!session.state.entities.some((e) => String(e.id).startsWith('piece:woodcutter:')), 'the pieces are gone');
  const talks = [];
  session.listen((e) => { if (e.type === 'open' && /^(num\.|woodcutter\.piece)/.test(e.textKey ?? '')) talks.push(e.textKey); });
  run(session, 1);
  assert.deepEqual(talks, [], 'the voice does not go on with the count of the pieces that are gone');
  mark(session, 4);
  assert.deepEqual(z.marks, [4], 'the child marks the new bamboo');
});

for (const az of [Math.PI / 4, (5 * Math.PI) / 4]) {
  test(`the example of the woodcutter lies beside the bamboo of the child, never on it (view ${az.toFixed(2)})`, async () => {
    const { session, keys } = await atStem(0);
    session.command({ type: 'view', az });
    const seen = new Map();
    const look = () => { for (const e of session.state.entities) if (e.demo && e.position && /^(stem-|chalk-band)/.test(e.look ?? '')) seen.set(e.look, { ...e.position, look: e.look, hero: { ...getEntity(session.state, 'hero').position } }); };
    session.listen(look);
    for (let k = 0; k < 2; k++) {
      wrongCut(session);
      for (let i = 0; i < 25 / STEP && !(seen.size >= 2); i++) { run(session, STEP); look(); }
    }
    assert.ok(keys.includes('mentor.woodcutter.demo'), keys.join(', '));
    const ex = [...seen.values()].find((e) => e.look.startsWith('stem-'));
    assert.ok(ex, [...seen.keys()].join(', '));
    const len = Number(ex.look.slice(5));
    const s = wood(session).stem;
    const mine = [{ x: s.x, z: s.z }, ...session.state.entities.filter((e) => /^(old|sample|tool):woodcutter:/.test(e.id)).map((e) => e.position)];
    for (let k = 0; k <= len; k++) {
      const p = { x: ex.x + Math.sin(ex.facing) * k, z: ex.z + Math.cos(ex.facing) * k };
      assert.ok(toLine(s, s.length, p) >= 4, `${toLine(s, s.length, p).toFixed(1)} half blocks from the bamboo of the child`);
      for (const m of mine.slice(1)) assert.ok(Math.hypot(m.x - p.x, m.z - p.z) >= 1.5, 'not on the old piece');
    }
  });
}
