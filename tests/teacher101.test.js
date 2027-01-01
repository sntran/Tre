// The teacher by grade (#101): equal bundles of g with one band for each bundle (grade 3), a
// number of rods shared among desks with a rest in a box (grade 4), and tenths and hundredths
// (grade 5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { ioOf } from './era.js';
import { playStory } from '../src/core/story.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { rodsPlan } from '../src/core/world/trials.js';
import { createRng } from '../src/core/rng.js';

const scholar = load('data/trials.json').trials.find((t) => t.id === 'scholar');
const s0 = load('tests/stories/trial-scholar.json');
const first = s0.steps.findIndex((x) => x.read === true) + 1;
const start = [...s0.steps.slice(0, first), { until: { event: 'call', with: { key: 'mentor.first.you' }, timeout: 40 } }];
const press = (item, n) => ({ repeat: n, steps: [{ press: { item } }, { until: { event: 'put', with: { id: 'hero' }, timeout: 15 } }] });
const tie = [{ press: { entity: 'npc:teacher' } }, { until: { event: 'tie', timeout: 15 } }, { wait: 2 }];
// After the first bundle, one press brings and ties a whole bundle (#206).
const again = [{ press: { entity: 'zone:mat' } }, { wait: 2.5 }];
async function play(grade, steps = []) {
  let session = null;
  const said = [];
  const failures = await runHeadless({ ...s0, profile: { ...s0.profile, grade }, steps: [...start, ...steps] }, {
    onSession: (x) => {
      session = x;
      x.listen((e) => {
        if (e.type === 'open' && e.textKey) said.push(e.textKey);
        if (e.type === 'skill') said.push(`skill:${e.skill}:${e.solved}`);
      });
    },
  });
  return { session, said, failures, plan: getEntity(session.state, 'zone:trial-scholar').zone.plan };
}

test('the plans: equal bundles of 3 to 9 with at most 60 rods, two digits for 3 to 5 desks, and hundredths from 1,05 to 2,99', () => {
  for (let seed = 1; seed < 50; seed++) {
    const g = rodsPlan(scholar.levels[2], createRng(seed));
    assert.ok(g.g >= 3 && g.g <= 9 && g.bundles >= 3 && g.bundles <= 6 && g.n <= 60 && g.n === g.g * g.bundles);
    const sh = rodsPlan(scholar.levels[3], createRng(seed));
    assert.ok(sh.n >= 40 && sh.n <= 99 && sh.k >= 3 && sh.k <= 5 && sh.each * sh.k + sh.rest === sh.n);
    const d = rodsPlan(scholar.levels[4], createRng(seed));
    assert.ok(d.x >= 105 && d.x <= 299 && d.bundles * 10 + d.rods >= d.x);
  }
});

test('grade 3: the bands are the prediction; when they run out the teacher counts the bundles by g, and more bands finish the work', async () => {
  const { plan } = await play(3);
  assert.equal(plan.form, 'groups');
  const { session, said, failures } = await play(3, [
    press('band', plan.bundles - 1),
    press('rod', plan.g), ...tie, ...Array.from({ length: plan.bundles - 2 }, () => again).flat(),
    { wait: 14 }, press('band', 1), ...again, { until: { event: 'trial', timeout: 20 } },
  ]);
  assert.deepEqual(failures.map((f) => `${f.step}: ${f.message}`), [], said.join(' '));
  assert.ok(said.includes('dlg.teacher.trial.n1.groups'));
  assert.ok(said.includes('skill:math.div.10:false'), 'the prediction of the bands');
  const g = plan.g;
  const nums = said.filter((k) => /^num\./.test(k)).map((k) => Number(k.slice(4)));
  assert.ok(nums.includes(g) && nums.includes(2 * g) && !nums.includes(1), `by g: ${nums.join(',')}`);
  assert.ok(said.includes('mentor.scholar.loose') && said.includes('mentor.scholar.bandMore'));
  assert.ok(getEntity(session.state, 'zone:trial-scholar').zone.done);
});

test('grade 3: a tie with no band ties nothing, and the teacher says where the bands are', async () => {
  const { plan } = await play(3);
  const { session, said } = await play(3, [press('rod', plan.g), { press: { entity: 'npc:teacher' } }, { wait: 3 }]);
  assert.ok(said.includes('scholar.band.none'), said.join(' '));
  assert.equal(getEntity(session.state, 'zone:mat').zone.items.length, plan.g, 'the rods stay on the mat');
});

// The hands of a child, step by step (a tap on a thing or a place, and a press).
function hands(session) {
  const run = (sec) => {
    for (let i = 0; i < sec * 30; i++) {
      if (session.screen) session.command({ type: session.screen === 'dialogue' || session.screen === 'say' ? 'next' : 'close' });
      session.step();
      session.events();
    }
  };
  const press = () => { session.command({ type: 'hands', id: session.action()?.id }); run(1.5); };
  // A tap as the child does it: a person, a thing, or the middle of a place.
  const tapAt = (id) => {
    const e = getEntity(session.state, id);
    const target = e.person ? { person: id } : e.zone ? session.targetAt(e.zone.x / 2, e.zone.z / 2) : { thing: id };
    session.command({ type: 'tap', target });
    run(4);
  };
  const held = () => getEntity(session.state, 'hero').hands?.holds ?? null;
  // Take a thing of a zone (a heap or the mat), and put it into a place.
  const move = (from, kind, to) => {
    const z = getEntity(session.state, `zone:${from}`).zone;
    const id = z.items.find((i) => getEntity(session.state, i)?.item.kind === kind);
    if (!id) return false;
    // A thing on a place: first a walk next to it (a tap on a thing on a place is a check, #64).
    if (z.rule !== 'heap') {
      const p = getEntity(session.state, id).position;
      session.command({ type: 'tap', target: { ground: { x: p.x / 2, y: p.z / 2 - 2.2, h: 0, thing: false, object: null, goal: true } } });
      run(4);
    }
    const before = getEntity(session.state, `zone:${to}`).zone.items.length;
    tapAt(id);
    press();
    // One press can do the take and the put (#206).
    if (held() !== id) return getEntity(session.state, `zone:${to}`).zone.items.length > before;
    tapAt(`zone:${to}`);
    press();
    // A press far from the tapped desk walks there first (#116).
    for (let i = 0; i < 4 && held() !== null; i++) run(1.5);
    return held() === null;
  };
  return { run, press, tapAt, move };
}

test('grade 4: the bundles and rods are shared among the desks, a bundle opens on the mat, the rods are dealt, the rest goes into the box, and the check counts each desk', async () => {
  const { session, said, plan } = await play(4);
  assert.equal(plan.form, 'share');
  assert.ok(said.includes('dlg.teacher.trial.n1.share'));
  const h = hands(session);
  const heard = [];
  const eachDesk = [];
  session.listen((e) => {
    if (e.type === 'open' && e.textKey) heard.push(e.textKey);
    if (e.type === 'open' && e.textKey === 'scholar.each') eachDesk.push(e.params?.n?.key ?? e.params?.n);
  });
  const z = (id) => getEntity(session.state, `zone:${id}`).zone;
  const kind = (id) => getEntity(session.state, id)?.item.kind;
  const sum = (id) => z(id).items.reduce((a, i) => a + (getEntity(session.state, i)?.item.value ?? getEntity(session.state, i)?.item.size ?? 0), 0);
  const looseIn = (id) => z(id).items.filter((i) => kind(i) === 'rod');
  const each = plan.each;
  // The bundles: as many as each desk takes.
  let bundles = plan.tens;
  for (let i = 0; i < plan.k; i++) {
    for (let need = each; need >= 10 && bundles > 0; need -= 10) {
      assert.ok(h.move('rods', 'rodbundle', `desk-${i}`), `a bundle to desk ${i}`);
      bundles -= 1;
    }
  }
  // The loose rods (#116): a press takes one rod for each desk, and a press at a desk deals them,
  // one to each desk in turn.
  for (let n = 0; sum('desk-0') < each && n < 40; n++) {
    if (looseIn('rods').length < plan.k && looseIn('mat').length < plan.k) {
      assert.ok(h.move('rods', 'rodbundle', 'mat'), 'a bundle opens on the mat');
      bundles -= 1;
    }
    const from = looseIn('rods').length >= plan.k ? 'rods' : 'mat';
    assert.ok(h.move(from, 'rod', 'desk-0'), 'a handful to the desks');
  }
  for (let i = 0; i < plan.k; i++) assert.equal(sum(`desk-${i}`), each, `desk ${i}`);
  // After a round of the fast hands, the teacher says the count of each desk in one line (#206).
  assert.equal(eachDesk.at(-1), `num.${each}`, `the count of each desk after the last deal: ${heard.join(' ')}`);
  // The rest into the box.
  const loose = () => [...z('rods').items, ...z('mat').items].filter((id) => kind(id) === 'rod');
  while (loose().length + z('rods').items.length > 0) {
    if (!loose().length) assert.ok(h.move('rods', 'rodbundle', 'mat'));
    const from = z('rods').items.some((id) => kind(id) === 'rod') ? 'rods' : 'mat';
    assert.ok(h.move(from, 'rod', 'box'));
  }
  h.tapAt('npc:teacher');
  h.press();
  h.run(20);
  assert.ok(getEntity(session.state, 'zone:trial-scholar').zone.done, `done: ${heard.join(' ')}`);
});

test('grade 4: a bundle opens on the mat next to a rod that is left there, and a mat with no room for ten rods is not on the button (#9)', async () => {
  const { session } = await play(4);
  const h = hands(session);
  const mat = () => getEntity(session.state, 'zone:mat').zone.items;
  assert.ok(h.move('rods', 'rod', 'mat'), 'one rod on the mat');
  const left = mat().length;
  assert.ok(left >= 1 && left <= 4, `${left} rods on the mat`);
  assert.ok(h.move('rods', 'rodbundle', 'mat'), 'the bundle leaves the hands');
  assert.equal(mat().length, left + 10);
  // Now the mat has no room: a bundle in the hands goes to another place, and never to the mat.
  h.tapAt(getEntity(session.state, 'zone:rods').zone.items.find((id) => /bundle/.test(id)));
  h.press();
  h.run(2);
  assert.match(getEntity(session.state, 'hero').hands.holds ?? '', /bundle/);
  h.tapAt('zone:mat');
  assert.notEqual(session.action()?.target, 'zone:mat');
});

test('grade 4: desks that are not equal: the teacher counts each desk and says so', async () => {
  const { session } = await play(4);
  const h = hands(session);
  const heard = [];
  session.listen((e) => { if (e.type === 'open' && e.textKey) heard.push(e.textKey); });
  assert.ok(h.move('rods', 'rodbundle', 'desk-0'));
  h.tapAt('npc:teacher');
  h.press();
  h.run(14);
  assert.ok(heard.includes('num.10') && heard.includes('num.0'), heard.join(' '));
  // The box is empty: its own line, not "Hộp: thừa không.".
  assert.ok(heard.includes('mentor.scholar.boxNone') && !heard.includes('mentor.scholar.box'), heard.join(' '));
  // The next step from the desks as they are (#116): the desk with fewer rods, and its count.
  assert.ok(heard.includes('mentor.scholar.fewer'), heard.join(' '));
});

test('grade 5: ten bundles tie into a big bundle; the table makes the number, and a wrong table is counted in parts and in words', async () => {
  const { session, said, plan } = await play(5);
  assert.equal(plan.form, 'decimal');
  assert.ok(said.includes('dlg.teacher.trial.n1.decimal'));
  const h = hands(session);
  const heard = [];
  session.listen((e) => { if (e.type === 'open' && e.textKey) heard.push(e.textKey); });
  const z = (id) => getEntity(session.state, `zone:${id}`).zone;
  const big = Math.floor(plan.x / 100);
  for (let b = 0; b < big; b++) {
    // The child ties the first big bundle; then one press makes a whole one (#206).
    if (b === 0) for (let i = 0; i < 10; i++) assert.ok(h.move('rods', 'rodbundle', 'mat'), 'a bundle to the mat');
    h.tapAt(b === 0 ? 'npc:teacher' : 'zone:mat');
    h.press();
    h.run(3);
  }
  assert.equal(z('rods').items.filter((id) => getEntity(session.state, id)?.item.kind === 'bigbundle').length, big, 'the big bundles');
  for (let b = 0; b < big; b++) assert.ok(h.move('rods', 'bigbundle', 'table'));
  // One bundle too few: the count of the parts and the number in words.
  const tens = Math.floor((plan.x % 100) / 10);
  for (let i = 0; i < Math.max(0, tens - 1); i++) assert.ok(h.move('rods', 'rodbundle', 'table'));
  for (let i = 0; i < plan.x % 10; i++) assert.ok(h.move('rods', 'rod', 'table'));
  h.tapAt('npc:teacher');
  h.press();
  h.run(16);
  assert.ok(heard.includes('scholar.part.big') && heard.includes('scholar.part.value') && heard.includes('mentor.scholar.need'), heard.join(' '));
  if (tens) assert.ok(h.move('rods', 'rodbundle', 'table'));
  else for (let i = 0; i < 10; i++) assert.ok(h.move('rods', 'rod', 'table'));
  h.tapAt('npc:teacher');
  h.press();
  h.run(6);
  assert.ok(z('trial-scholar').done, heard.join(' '));
});

test('grade 5: the hero never stands on the table or in front of it, and each thing there has its own place (#9)', async () => {
  const { session } = await play(5);
  const h = hands(session);
  const t = getEntity(session.state, 'zone:table').zone;
  const hero = getEntity(session.state, 'hero');
  const clear = (when) => {
    const { x, z } = { x: hero.position.x - t.x, z: hero.position.z - t.z };
    const on = hero.position.x > t.rect.x0 && hero.position.x < t.rect.x1 && hero.position.z > t.rect.z0 && hero.position.z < t.rect.z1;
    const half = (t.rect.x1 - t.rect.x0 + t.rect.z1 - t.rect.z0) / 2 / Math.SQRT2;
    assert.ok(!on && (x + z <= 0 || Math.abs(x - z) / Math.SQRT2 >= half), `${when}: ${x.toFixed(1)}, ${z.toFixed(1)}`);
  };
  h.run(2);
  delete hero.route;
  // In front of the middle of the table, as the first view sees it; then on it.
  for (const at of [{ x: t.rect.x1 + 0.5, z: t.rect.z1 + 0.5 }, { x: t.x + 0.2, z: t.z }]) {
    Object.assign(hero.position, at);
    h.run(4);
    clear('after a stop');
  }
  // From there, the bundles and the rods go to the table with taps and presses.
  for (let i = 0; i < 7; i++) assert.ok(h.move('rods', 'rodbundle', 'table'), `bundle ${i}`);
  for (let i = 0; i < 2; i++) assert.ok(h.move('rods', 'rod', 'table'), `rod ${i}`);
  clear('after the puts');
  const SIZE = { rodbundle: [0.8, 1.5], rod: [0.25, 1.1] };
  const things = t.items.map((id) => getEntity(session.state, id)).map((e) => ({ id: e.id, p: e.position, s: SIZE[e.item.kind] }));
  assert.equal(things.length, 9);
  for (const a of things) {
    assert.ok(a.p.x - a.s[0] / 2 >= t.rect.x0 && a.p.x + a.s[0] / 2 <= t.rect.x1 && a.p.z - a.s[1] / 2 >= t.rect.z0 && a.p.z + a.s[1] / 2 <= t.rect.z1, `${a.id} is on the table`);
    for (const b of things) if (a !== b) assert.ok(Math.abs(a.p.x - b.p.x) >= (a.s[0] + b.s[0]) / 2 || Math.abs(a.p.z - b.p.z) >= (a.s[1] + b.s[1]) / 2, `${a.id} and ${b.id} are apart`);
  }
});

// #192: a tie too many is the usual mistake of the prediction. The teacher counts the bundles and
// the ties that are left, then he says thanks, and the trial is done.
for (const over of [1, 2]) {
  test(`grade 3: with ${over} ${over === 1 ? 'tie' : 'ties'} too many, the teacher counts what is left, and the trial ends`, async () => {
    for (let seed = 1; seed <= 8; seed++) {
      let session = null;
      const said = [];
      await runHeadless({ ...s0, profile: { ...s0.profile, grade: 3, seed }, steps: start }, { onSession: (x) => {
        session = x;
        x.listen((e) => { if (e.type === 'open' && e.textKey) said.push(e.textKey); });
      } });
      const { plan } = getEntity(session.state, 'zone:trial-scholar').zone;
      const failures = await playStory({ name: 'ties', steps: [
        press('band', plan.bundles + over),
        press('rod', plan.g), ...tie, ...Array.from({ length: plan.bundles - 1 }, () => again).flat(),
        { wait: 16 }, { read: true }, { wait: 1 },
      ] }, ioOf(() => session));
      const at = `seed ${seed}: ${said.slice(-14).join(' ')}`;
      assert.deepEqual(failures.map((f) => `${f.step}: ${f.message}`), [], at);
      const [all, left, thanks] = [`num.${plan.n}`, 'mentor.scholar.bandLeft', 'dlg.teacher.trial.done.n1'].map((k) => said.lastIndexOf(k));
      assert.ok(all >= 0, `the count of all bundles, ${at}`);
      assert.ok(left > all, `the ties that are left, ${at}`);
      assert.ok(thanks > left, `the thanks after the count, ${at}`);
      assert.ok(session.profile.flags['trial.scholar.done'], `the trial is done, ${at}`);
    }
  });
}
