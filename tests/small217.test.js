// The small things of #217: what four children found in the play of the days.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity, query } from '../src/core/world/state.js';

import { createI18n, formatNumber } from '../src/core/i18n.js';
import { numberStyle, styleOfRegion } from '../src/core/numberstyle.js';
import { modals, registerModal } from '../src/ui/registry.js';
import { tapTarget, sessionScreen, sessionCamera } from '../src/world/hit.js';

const flags = { 'intro.seen': true, 'prologue.started': true };
const vi = load('i18n/vi.json');

// A session with a hand that taps and presses. said: the keys of the lines, heard: all the events.
async function play(story, { grade = 2, steps = story.steps, more = {}, practice } = {}) {
  let session = null;
  const said = [];
  const heard = [];
  const failures = await runHeadless({ ...story, profile: { name: 'An', lang: 'vi', seed: 7, ...story.profile, grade, flags: { ...flags, ...story.profile?.flags, ...more } }, steps, ...(practice ? { practice } : {}) }, {
    onSession: (x) => {
      session = x;
      x.listen((e) => { heard.push(e); if (e.type === 'open' && e.textKey) said.push(e.textKey); });
    },
  });
  assert.deepEqual(failures, []);
  const run = (sec, until = null) => {
    for (let i = 0; i < sec / STEP; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
      if (until?.()) return true;
    }
    return false;
  };
  const press = (sec = 1.5) => { const a = session.action(); session.command({ type: 'hands', id: a?.id }); run(sec); return a; };
  const tapAt = (id, sec = 4) => {
    const e = getEntity(session.state, id);
    session.command({ type: 'tap', target: e.person ? { person: id } : e.zone ? session.targetAt(e.zone.x / 2, e.zone.z / 2) : { thing: id } });
    run(sec);
  };
  const ent = (id) => getEntity(session.state, id);
  const zone = (id) => ent(`zone:${id}`)?.zone;
  const held = () => ent(ent('hero').hands?.holds ?? null);
  return { session, said, heard, run, press, tapAt, ent, zone, held };
}
const teacher = load('tests/stories/trial-scholar.json');
const toWork = [...teacher.steps.slice(0, teacher.steps.findIndex((x) => x.read === true) + 1), { until: { event: 'call', with: { key: 'mentor.first.you' }, timeout: 80 } }, { wait: 2 }];

for (const [grade, line] of [[0, 'scholar.ten'], [5, 'scholar.ten.bundles']]) {
  test(`grade ${grade || 'K'}: with ten things on the mat the teacher speaks, and the button ties them at the mat; a tie of the button is no first try`, async () => {
    const h = await play(teacher, { grade, steps: toWork });
    let ten = null;
    h.heard.length = 0; // the show of the teacher has a tie too
    for (let i = 0; i < 60 && !h.heard.some((e) => e.type === 'tie'); i++) {
      if (grade === 5 && !h.held() && h.zone('mat').items.length < 10) h.tapAt(h.zone('rods').items.filter((x) => h.ent(x).item.kind === 'rodbundle').at(-1), 2);
      if (grade === 5 && h.held()) h.tapAt('zone:mat', 2);
      if (h.zone('mat').items.length === 10 && !h.held()) ten ??= h.session.action();
      h.press();
    }
    assert.equal(ten?.act, 'tie');
    assert.ok(h.said.includes(line), h.said.join(', '));
    if (grade === 5) return assert.ok(query(h.session.state, 'item').some((e) => e.item.kind === 'bigbundle'), 'a big bundle');
    const e = h.heard.find((x) => x.type === 'skill' && !x.predict);
    assert.ok(e.solved && e.first === false && e.hint >= 1, JSON.stringify(e));
  });
}

test('the share: the next bundle goes to the desk beside the hero, and the teacher says how to open a bundle when too few are left', async () => {
  const h = await play(teacher, { grade: 4, steps: toWork });
  const desk = (i) => h.zone(`desk-${i}`);
  const k = h.zone('trial-scholar').plan.k;
  const hero = h.ent('hero');
  const on = (i) => desk(i).items.length;
  let opened = null;
  for (const i of [...Array(k).keys()].reverse()) {
    Object.assign(hero.position, { x: desk(i).x - 1.8, z: desk(i).z });
    h.run(0.3);
    if (!h.held()) h.tapAt(h.zone('rods').items.find((x) => h.ent(x).item.kind === 'rodbundle'), 0.2);
    h.press(4);
    assert.equal(h.held()?.item.kind, 'rodbundle', `a bundle for the desk ${i}`);
    assert.equal(h.session.action()?.target, `zone:desk-${i}`, `the put goes to the desk ${i} beside the hero`);
    h.press(3);
    assert.equal(on(i), 1, `the bundle lies on the desk ${i}`);
    opened = h.said.includes('scholar.open');
    if (i > 0) assert.ok(!opened, 'not before each desk has one');
  }
  assert.ok(opened, h.said.join(', '));
});

const bridge = { at: ['phu-dong', 46, 61], clock: 540, profile: { flags: { 'trial.fisher.done': true } }, steps: [{ until: { event: 'open', with: { screen: 'dialogue' }, timeout: 5 } }, { read: true }, { wait: 1 }] };

test('on the way to a person the button takes no plank, and a plank that leaves the bridge goes back to its pile', async () => {
  const h = await play({ name: 'plank', ...bridge });
  const from = h.ent('hero').position;
  const far = (e) => Math.hypot(e.position.x - from.x, e.position.z - from.z);
  const to = query(h.session.state, 'person').filter((e) => e.person.kind === 'npc' && e.id !== 'npc:fisher' && !e.hidden && far(e) > 20).sort((a, b) => far(a) - far(b))[0].position;
  h.session.command({ type: 'tap', target: { ground: { x: to.x / 2, y: to.z / 2, h: 0, thing: false, object: null, goal: true } } });
  let steps = 0;
  h.run(20, () => {
    const a = h.session.action();
    steps += Boolean(h.ent('hero').route);
    assert.ok(a?.act !== 'pick', `the button takes ${a?.target} on the way`);
    return steps > 30 && !h.ent('hero').route;
  });
  assert.ok(steps > 30, 'the hero walks');
  const again = await play({ name: 'plank', ...bridge });
  for (let i = 0; i < 6 && !again.held(); i++) again.press(3);
  const id = again.held()?.id;
  assert.match(id ?? '', /^plank/);
  Object.assign(again.ent('hero').position, { x: again.ent('hero').position.x, z: again.ent('hero').position.z - 60 });
  again.run(1);
  assert.equal(again.held() ?? null, null);
  assert.equal(again.zone(again.ent(id).item.zone)?.rule, 'pile');
});

test('a new screen empties the queue of the old one, at its start and at its end', async () => {
  const log = [];
  registerModal('test-217', async (ctx, cmd) => { log.push(`open ${cmd.x}`); return 7; });
  assert.equal(await modals['test-217']({ activeVillage: { hushVoice: () => log.push('hush') } }, { x: 1 }), 7);
  assert.deepEqual(log, ['hush', 'open 1', 'hush']);
  await modals['test-217']({ activeVillage: null }, { x: 2 }); // the title screen has no village
  delete modals['test-217'];
});

test('the numbers on the screen are as in the school of the child, the first value follows the region of the device, and the voice says "phẩy" and "chia"', () => {
  const { point } = load('data/config/game.json').numbers;
  assert.equal(styleOfRegion('vi-VN', point), 'comma');
  assert.equal(styleOfRegion('vi', point), 'comma');
  assert.equal(styleOfRegion('vi-US', point), 'point', 'the region, not the language');
  assert.equal(styleOfRegion('en-US', point), 'point');
  assert.equal(styleOfRegion('de-DE', point), 'comma');
  assert.equal(styleOfRegion('no locale!', point), 'comma');
  assert.equal(numberStyle('comma', 'en-US', point), 'comma', 'the parent chose');
  assert.equal(numberStyle('auto', 'en-US', point), 'point');
  for (const [lang, dict] of [['vi', vi], ['en', load('i18n/en.json')]]) {
    const i = createI18n(dict, lang);
    const say = (key, params) => i.t(i.has(`${key}.say`) ? `${key}.say` : key, params, { voice: true });
    const spoken = say('prob.div', { a: 6, b: 2 });
    i.setNumbers('point');
    assert.match(i.t('prob.div', { a: 6, b: 2 }), /6 ÷ 2/);
    assert.match(i.t('why.div', { a: 6, b: 2, z: 3 }), /6 ÷ 2 = 3/);
    assert.equal(formatNumber(1.5, lang, 'point'), '1.5');
    assert.equal(say('prob.div', { a: 6, b: 2 }), spoken);
    i.setNumbers('comma');
    assert.match(i.t('prob.div', { a: 6, b: 2 }), /6 : 2/);
    assert.equal(formatNumber(1.5, lang, 'comma'), '1,5');
    assert.match(i.t('ex.div', { p: 6, y: 2, x: 3 }), /6 : 2 = 3/);
  }
  assert.match(vi['prob.div.say'], /chia/);
  const i = createI18n(vi, 'vi');
  i.setNumbers('point');
  const line = { x: { key: 'decimal.words', params: { a: { key: 'num.1' }, b: { key: 'num.28' } } } };
  const key = Object.keys(vi).find((k) => vi[k].includes('{x}') && !k.endsWith('.say'));
  assert.match(i.t(key, line, { figures: true }), /1\.28/);
  assert.match(i.t(key, line, { voice: true }), /một phẩy/i);
});

const cartStory = load('tests/stories/event-cart.json');
test('after "Xe lên rồi!" the cart rolls away over the stones in view, and the man turns to the child and waves', async () => {
  const h = await play({ ...cartStory }, { grade: 1, steps: cartStory.steps.slice(0, cartStory.steps.findIndex((x) => x.read) + 1) });
  const place = () => h.zone('event-cart-place');
  const { need } = h.zone('trial-event-cart');
  for (let i = 0; i < 40 && !h.said.includes('event.cart.done'); i++) {
    if (!h.held() && place().items.reduce((n, id) => n + h.ent(id).item.size, 0) >= need) h.tapAt('event:cart', 2);
    if (h.said.includes('event.cart.done')) break;
    h.press();
  }
  assert.ok(h.said.includes('event.cart.done'), h.said.join(' '));
  let from = null;
  let far = 0;
  let waved = false;
  h.run(8, () => {
    const cart = h.ent('event:cart:cart');
    const man = h.ent('event:cart');
    if (!cart) return true;
    from ??= { ...cart.position };
    far = Math.max(far, Math.hypot(cart.position.x - from.x, cart.position.z - from.z));
    const p = h.ent('hero').position;
    if (man.gesture?.act === 'wave') {
      waved = true;
      assert.ok(Math.cos(man.position.facing - Math.atan2(p.x - man.position.x, p.z - man.position.z)) > 0.99, 'he looks at the child');
    }
    return false;
  });
  assert.ok(far >= 6, `the cart went ${far.toFixed(1)} half blocks`);
  assert.ok(waved);
  assert.ok(h.heard.some((e) => e.type === 'workView' && e.key === 'cart-goes'), 'the view shows it');
  assert.ok(!h.ent('event:cart'), 'and then they are gone');
});

// The bridge with three planks on the gap, five, four, and three units, and the child on the last one.
const plank = (size) => [{ press: { plank: size } }, { until: { event: 'pick', timeout: 20 } }, { press: { screenOf: 'bridge-gap' } }, { until: { event: 'put', timeout: 20 } }, { wait: 1.5 }];
const atBridge = { name: 'bridge', profile: { flags: { 'trial.fisher.done': true } }, clock: 540, at: ['phu-dong', 46, 61] };
const toBridge = [{ until: { event: 'open', with: { screen: 'dialogue' }, timeout: 5 } }, { read: true }, { wait: 1 }];
for (const [grade, want] of [[2, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]], [4, null]]) {
  test(`grade ${grade}: the count of the right row is ${want ? 'by the units' : 'by the planks'}, and the colors of the planks stay on the bridge`, async () => {
    const h = await play(atBridge, { grade, steps: toBridge });
    const gap = h.zone('bridge-gap').gap;
    // The planks of the pile that fill the gap, the long ones first.
    const sizes = h.zone('bridge-pile')?.items.map((id) => h.ent(id).item.size) ?? query(h.session.state, 'item').filter((e) => e.item.kind === 'plank' && !e.hidden).map((e) => e.item.size);
    const pick = (left, from) => {
      if (!left) return [];
      for (let i = from; i < all.length; i++) {
        const rest = all[i] <= left ? pick(left - all[i], i + 1) : null;
        if (rest) return [all[i], ...rest];
      }
      return null;
    };
    const all = sizes.sort((a, b) => b - a);
    const row = pick(gap, 0);
    assert.ok(row, `${gap} from ${all}`);
    for (const size of row) {
      h.session.command({ type: 'tap', target: { thing: query(h.session.state, 'item').find((e) => e.item.kind === 'plank' && e.item.size === size && !e.item.held && !e.hidden && e.item.zone !== 'bridge-gap').id } });
      h.run(12, () => h.session.action()?.act === 'pick' && !h.ent('hero').route);
      h.press(1);
      assert.equal(h.held()?.item.size, size);
      h.tapAt('zone:bridge-gap', 0.2);
      h.run(12, () => h.session.action()?.act === 'put' && !h.ent('hero').route);
      h.press(2);
    }
    assert.deepEqual(h.zone('bridge-gap').items.map((id) => h.ent(id).item.size), row);
    const from = h.said.length;
    h.session.command({ type: 'tap', target: { thing: h.zone('bridge-gap').items[0] } });
    for (let k = 0; k < 12 && !h.heard.some((e) => e.type === 'solid'); k++) { if (h.session.action()?.act === 'cross') h.press(1); else h.run(1); }
    assert.ok(h.heard.some((e) => e.type === 'solid'));
    const colors = h.zone('bridge-gap').items.map((id) => h.ent(id).look);
    assert.deepEqual(colors, row.map((n) => `deck-${n}-planks`));
    h.run(16);
    const sums = row.map((_, i) => row.slice(0, i + 1).reduce((a, b) => a + b, 0));
    const count = h.said.slice(from).filter((k) => /^num\.\d+$/.test(k)).map((k) => Number(k.slice(4)));
    assert.deepEqual(count, want ? want.slice(0, gap) : sums);
  });
}

test('the hand is never a guess: a finger on the body of the fisher says hello, also over the pale planks', async () => {
  const h = await play(atBridge, { grade: 2, steps: toBridge });
  const row = query(h.session.state, 'guess', 'position').find((g) => !g.hidden);
  assert.ok(row, 'the pale planks lie there');
  const cam = sessionCamera(h.session);
  const at = cam.project(row.position.x / 2, row.position.y / 2 + 0.1, row.position.z / 2 + 1);
  assert.ok(tapTarget(at, sessionScreen(h.session, cam)).guess, 'a finger on the planks is a guess');
  // The fisher stands in front of the planks.
  const fisher = h.ent('npc:fisher');
  Object.assign(fisher.position, { x: row.position.x + 1, y: row.position.y, z: row.position.z + 3 });
  const hand = cam.project(fisher.position.x / 2, fisher.position.y / 2 + 0.6, fisher.position.z / 2);
  assert.equal(tapTarget(hand, sessionScreen(h.session, cam)).person, 'npc:fisher');
});

test('the fish traps: the fisher says the fish until now after each trap, the view shows the traps, and each trap has its fish', async () => {
  const h = await play({ name: 'traps' }, { grade: 2, steps: [], practice: 'dat-lo' });
  h.run(30, () => h.zone('traps-pile'));
  for (let i = 0; i < 40 && !h.heard.some((e) => e.type === 'caught'); i++) h.press(1.6);
  h.run(12, () => h.heard.some((e) => e.type === 'caught'));
  const fills = h.heard.filter((e) => e.type === 'fill');
  assert.ok(fills.length, 'the traps fill');
  let sum = 0;
  for (const f of fills) {
    sum += f.n;
    const at = h.heard.indexOf(f);
    assert.ok(h.heard.slice(at, at + 4).some((e) => e.type === 'open' && e.textKey === `num.${sum}`), `${sum} fish`);
    assert.match(h.ent(f.trap)?.look ?? 'lo-0-full', /-full$/);
  }
  const weir = h.heard.findIndex((e) => e.type === 'weir');
  assert.ok(h.heard.slice(weir, weir + 4).some((e) => e.type === 'workView' && e.key === 'trial-traps' && e.points.length === fills.length), 'the camera shows the traps');
});

test('K: after a cut off the middle, a hand goes along the new bamboo toward the long piece, and the line names the long piece', async () => {
  assert.match(vi['woodcutter.move'], /khúc dài/);
  const wood = load('tests/stories/trial-woodcutter.json');
  const h = await play(wood, { grade: 0, steps: [...wood.steps.slice(0, wood.steps.findIndex((x) => x.read) + 1), { press: { stem: 2 } }, { until: { event: 'mark', timeout: 10 } }, { press: { entity: 'npc:woodcutter' } }, { until: { event: 'snap', timeout: 10 } }] });
  h.run(30, () => h.ent('why:woodcutter:hand'));
  const hand = h.ent('why:woodcutter:hand');
  assert.ok(hand, 'the hand');
  const x = hand.position.x;
  const s = h.zone('trial-woodcutter').stem;
  assert.equal(x - s.x < s.length / 2, true, 'from the old chalk');
  h.run(1);
  assert.ok(hand.position.x > x + 1, 'toward the long piece');
  assert.ok(h.heard.some((e) => e.type === 'call' && e.key === 'woodcutter.move'));
  h.run(6);
  assert.ok(!h.ent('why:woodcutter:hand'), 'the hand goes');
});

test('beside the children of lò cò the talk wins over Nghé, and Nghé waits outside their group', async () => {
  const h = await play({ name: 'kids', at: ['phu-dong', 30, 30] }, { grade: 1, steps: [] });
  const kids = () => query(h.session.state, 'folkChild', 'position').filter((e) => e.folkChild === 'loco' && !e.hidden);
  assert.ok(kids().length > 1, 'the children stand at the court');
  const kid = h.ent('npc:loco-child').position;
  // The hero walks to them with Nghé behind.
  Object.assign(h.ent('hero').position, { x: kid.x + 4, z: kid.z + 16 });
  const nghe = h.ent('friend:nghe');
  Object.assign(nghe.position, { x: kid.x + 4, z: kid.z + 19 });
  h.run(1);
  h.session.command({ type: 'tap', target: { person: 'npc:loco-child' } });
  h.run(8);
  assert.ok(nghe.motion.speed < 0.2, 'and stands still');
  for (const k of kids()) assert.ok(Math.hypot(k.position.x - nghe.position.x, k.position.z - nghe.position.z) > 1.5, `Nghé at ${k.id}`);
  assert.equal(h.session.action()?.act, 'play');
});
