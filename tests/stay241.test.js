// Nobody goes away (#241): the mats, Gióng, and the sacks stay while the voice says the result of the share; and Gióng and
// his iron horse stay with the child from the battle to the goodbye on Sóc Sơn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless, data } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { createI18n } from '../src/core/i18n.js';

const boss = load('tests/stories/raid-boss.json').profile.flags;
const WON = { ...boss, 'giong.follow': true, 'era1.boss.won': true, 'giong.messenger': true, 'giong.spoke': true, 'prologue.done': true };
const sky = load('data/maps/soc-son.json').npcs.find((n) => n.id === 'giong-sky');
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

async function start(at, flags = WON) {
  let session = null;
  await runHeadless({ name: 'stay-241', profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, flags }, clock: 600, at, steps: [{ wait: 0.5 }] }, { onSession: (x) => { session = x; } });
  const e = (id) => getEntity(session.state, id);
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i++) {
      if (session.screen) session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  return { session, e, run };
}
const giongs = (session) => session.state.entities.filter((x) => /^giong-(hero|sky)$/.test(x.look ?? '') && x.position && !x.hidden);
const steeds = (session) => session.state.entities.filter((x) => x.look === 'iron-steed' && x.position && !x.hidden);

test('the mats, the sacks, and Gióng stay until the line of the result is closed', async () => {
  let session = null;
  const s0 = load('tests/stories/raid-soldiers.json');
  const last = s0.steps.findLastIndex((x) => x.expect?.some?.((f) => /^share\.result/.test(f.text?.shown ?? '')));
  assert.ok(last > 0, 'the story says the result');
  let seen = null;
  await runHeadless({ ...s0, steps: s0.steps.slice(0, last + 1) }, { onSession: (x) => {
    session = x;
    x.listen((ev) => {
      if (ev.type !== 'open' || !/^share\.result/.test(ev.textKey ?? '')) return;
      seen = ['hero', 'nghe', 'giong'].map((w) => getEntity(x.state, `zone:share-${w}`)?.zone.items.length ?? 0);
    });
  } });
  assert.ok(seen && seen.every((n) => n > 0 && n === seen[0]), `the mats at the line of the result: ${seen}`);
  assert.ok(session.screen, 'the line is open');
  for (let i = 0; i < 3 / STEP; i++) { session.step(); session.events(); }
  assert.ok(getEntity(session.state, 'mat:share-giong'), 'the mat is there after three seconds too');
  assert.ok(giongs(session).length === 1, 'one Gióng');
  session.command({ type: 'next' });
  session.step();
  assert.ok(!getEntity(session.state, 'mat:share-giong'), 'the mats go when the child goes on');
});

test('after the battle Gióng rides with the child on his iron horse, and on the hill he waits with his horse beside him', async () => {
  const w = data.world.at('soc-son', sky.x, sky.y);
  const { session, e, run } = await start(['phu-dong', 32, 30]);
  run(3);
  const hero = () => e('hero').position;
  assert.equal(giongs(session).length, 1, 'one Gióng');
  assert.ok(far(giongs(session)[0].position, hero()) < 24, 'near the child');
  assert.equal(steeds(session).length, 1, 'one horse');
  assert.ok(giongs(session)[0].riding, 'he rides it');
  // On the hill.
  const h = await start(['soc-son', sky.x, sky.y + 16]);
  h.run(1);
  const wrong = new Set();
  const top = { x: w[0] * 2, z: w[1] * 2 };
  h.session.command({ type: 'tap', target: { ground: { x: w[0], y: w[1] + 2, h: 3, thing: false, object: null, goal: true } } });
  h.run(25, () => {
    if (giongs(h.session).length !== 1 || steeds(h.session).length !== 1) wrong.add([...giongs(h.session), ...steeds(h.session)].map((x) => x.id).join(' '));
    return Boolean(h.e('npc:giong-sky')) && far(h.e('hero').position, top) < 8;
  });
  assert.deepEqual([...wrong], [], 'one Gióng and one horse in each moment of the way');
  assert.ok(h.e('npc:giong-sky') && !h.e('npc:giong-hero'), 'he is at his place on the hill');
  const d = far(h.e('steed:sky').position, h.e('npc:giong-sky').position);
  assert.ok(d > 2 && d < 8, `the horse stands beside him: ${d}`);
});

test('a person says "Your mat", and never "the mat of you"', () => {
  const i = createI18n(load('i18n/en.json'), 'en');
  const say = i.tg ?? i.t;
  assert.equal(say('share.put', { mat: { key: 'share.mat.hero' }, n: { key: 'num.2' } }), 'Your mat: two sacks.');
  for (const [k, text] of Object.entries(load('i18n/en.json'))) assert.ok(!/mat of \{?(you|who|to)\b/i.test(text), `${k}: ${text}`);
});

test('between the goodbye and the drum of the messenger there is one evening with bà, one night, and a new day', async () => {
  const { session, e, run } = await start(['soc-son', sky.x, sky.y + 2]);
  const lines = [];
  let drum = null;
  session.listen((ev) => {
    if (ev.type === 'legendLine') lines.push(ev.textKey);
    if (ev.textKey === 'dlg.giong.farewell.drum') drum = session.state.clock.minutes;
  });
  run(2);
  const from = session.state.clock.minutes;
  session.command({ type: 'tap', target: { person: 'npc:giong-sky' } });
  run(8, () => session.action()?.act === 'talk');
  session.command({ type: 'hands', id: session.action()?.id });
  run(90, () => drum !== null);
  assert.ok(session.profile.flags['giong.farewell'] && drum !== null, lines.join(' '));
  assert.deepEqual(lines.slice(-3), ['day.supper.1', 'day.meal.giong', 'day.supper.2'], 'the evening comes before the drum');
  assert.ok(Math.floor(drum / 1440) > Math.floor(from / 1440), 'the next day');
  assert.ok(drum % 1440 > 300 && drum % 1440 < 660, `in the morning: ${drum % 1440}`);
  assert.ok(!e('npc:grandma').hidden);
});
