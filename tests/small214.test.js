// The small things of the fourth check (#214): a line that says "xem" has something to see, the card of the pupil, the
// first bundle of the teacher, the man with the cart, and the small event at the place of rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { load } from './helpers.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { storyFlags } from './days.js';
import { WORKS, playSigns } from '../tools/robot/signs.mjs';

const vi = load('i18n/vi.json');
const PLACE = { scholar: ['phu-dong', 54, 27], smith: ['phu-dong', 53, 45], fisher: ['phu-dong', 46, 57], healer: ['phu-dong', 42, 28], woodcutter: ['phu-dong', 48, 8] };

// What a child can see: the look and the place of each thing and each person, and a pointing arm.
const picture = (s) => new Map(s.state.entities.filter((e) => e.position && !e.hidden && e.id !== 'hero' && !e.follow && !/^(life|fresh):/.test(e.id))
  .map((e) => [e.id, `${e.look ?? ''} ${e.carry ?? ''} ${e.gesture?.act ?? ''} ${e.position.x.toFixed(1)} ${(e.position.y ?? 0).toFixed(1)} ${e.position.z.toFixed(1)} ${e.script ? 1 : ''}`]));

for (const id of Object.keys(PLACE)) for (const later of [false, true]) for (const grade of [0, 3]) {
  test(`${id}, grade ${grade || 'K'}, ${later ? 'a later day' : 'the first day'}: after each line with "xem" something changes on the screen`, { timeout: 120000 }, async () => {
    const def = load('data/trials.json').trials.find((t) => t.id === id);
    const story = { ...storyFlags(), 'calling.chosen': true };
    const profile = later
      ? { flags: story, calling: id, days: { day: 9, n: 5, jobs: [id], done: [], last: {}, count: { [id]: 1 }, gifts: { [id]: true } } }
      : { flags: { 'intro.seen': true, 'prologue.started': true } };
    let s = null;
    await runHeadless({ name: 'xem', profile: { name: 'An', grade, lang: 'vi', seed: 7, ...profile }, clock: (later ? 9 * 1440 : 0) + 540, at: PLACE[id], steps: [{ press: { entity: `npc:${def.npc}` } }] }, { onSession: (x) => { s = x; } });
    const heard = [];
    const step = () => {
      if (['say', 'dialogue'].includes(s.screen)) s.command({ type: 'next' });
      s.step();
      const out = s.events();
      heard.push(...out.filter((e) => e.type === 'open').map((e) => e.textKey));
      return out;
    };
    const waits = [];
    for (let i = 0; i < 40 / STEP; i += 1) {
      for (const e of step()) {
        if (e.type === 'open' && /(^|[\s"])xem([\s,.!]|$)/i.test(vi[e.textKey] ?? '')) waits.push({ key: e.textKey, from: picture(s), until: i + 5 / STEP });
      }
      const now = waits.length ? picture(s) : null;
      for (const w of waits) {
        if (w.ok) continue;
        w.ok = [...now].some(([k, v]) => w.from.get(k) !== v);
        assert.ok(w.ok || i < w.until, `${w.key}: "${vi[w.key]}", and nothing changes for 5 s`);
      }
    }
    if (id === 'smith') assert.equal(heard.includes('smith.quench.watch'), !later && grade < 3 ? true : heard.includes('smith.quench.watch') && !later, heard.join(' '));
    if (id === 'smith' && later) assert.ok(heard.includes('smith.quench.again'), heard.join(' '));
  });
}

test('the card of the word "Học trò" shows a child', () => {
  const c = load('data/callings.json').callings.find((x) => x.id === 'scholar');
  const look = load('data/figures.json').figures[c.wordLook];
  assert.equal(look.child, true);
  assert.equal(look.item, 'rods');
});

test('grade 3: the teacher asks for the first bundle, and says the number of the bundles only after it is tied', { timeout: 200000 }, async () => {
  const r = await playSigns('scholar', 3, { seed: 7 });
  assert.ok(r.done);
  const lines = r.lines;
  // #241: the one box before the first act has the first bundle as its first short sentence, and never the number of bundles.
  assert.ok(vi['dlg.teacher.trial.n1.groups'].split(/(?<=\.) /)[0].length < 40 && !/\{n\}/.test(vi['dlg.teacher.trial.n1.groups']));
  assert.equal(load('data/trials.json').trials.find((t) => t.id === 'scholar').levels[2].talk['dlg.teacher.trial.n1'], 'dlg.teacher.trial.n1.groups');
  const more = lines.indexOf('scholar.bundles');
  assert.ok(more > 0, lines.join(' '));
  const first = r.heard.findIndex((e) => e.type === 'tie' || e.type === 'tied' || (e.type === 'solid' && /mat/.test(e.id ?? '')));
  const at = r.heard.findIndex((e) => e.textKey === 'scholar.bundles');
  assert.ok(first < at, 'the bundle first');
});

for (const work of ['cart', 'flood']) {
  test(`${work}: the voice says how many one press takes, the first press works, and the hero never stands in the person`, { timeout: 120000 }, async () => {
    for (const grade of [0, 3, 5]) for (const seed of [1, 7]) {
      const r = await playSigns(work, grade, { seed, probe: ({ s }) => {
        const h = getEntity(s.state, 'hero').position;
        const p = getEntity(s.state, `event:${work}`)?.position;
        if (p) assert.ok(Math.hypot(h.x - p.x, h.z - p.z) >= 2, `grade ${grade}: ${Math.hypot(h.x - p.x, h.z - p.z).toFixed(1)} half blocks`);
        return false;
      } });
      assert.ok(r.done);
      const sizes = new Set(r.heard.filter((e) => e.type === 'pick' && e.id === 'hero').map((e) => e.size).filter(Boolean));
      const show = r.heard.find((e) => e.type === 'open' && e.textKey?.startsWith(`mentor.${work}.show`));
      if (show && sizes.size > 1) assert.equal(show.textKey, `mentor.${work}.show.sizes`);
      assert.ok(!r.lines.includes('mentor.cart.show') || grade < 2, 'no "một hòn" for a pile of five');
    }
  });
  test(`${work}: a press just after the talk takes the first thing`, { timeout: 60000 }, async () => {
    let s = null;
    const def = WORKS[work];
    await runHeadless({ name: 'first', profile: { name: 'An', grade: 3, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 540, at: def.at, steps: def.steps }, { onSession: (x) => { s = x; } });
    const out = [];
    const run = (sec) => { for (let i = 0; i < sec / STEP; i += 1) { s.step(); out.push(...s.events()); } };
    run(1);
    while (['say', 'dialogue'].includes(s.screen)) { s.command({ type: 'next' }); run(0.1); }
    for (let i = 0; i < 40 && !['pick'].includes(s.action()?.act); i += 1) run(0.1);
    out.length = 0;
    s.command({ type: 'hands', id: s.action().id });
    run(4);
    assert.ok(!out.some((e) => e.type === 'nope'), 'no "not now"');
    assert.ok(getEntity(s.state, 'hero').hands.holds || out.some((e) => e.type === 'pick'), 'the first press takes the first thing');
  });
}

test('a touch on a small event at the place of rest opens it, on the person and on the ground beside (answer 145)', { timeout: 200000 }, async () => {
  for (const work of ['cart', 'flood', 'duck']) for (const how of ['person', 'ground']) {
    let s = null;
    const def = WORKS[work];
    await runHeadless({ name: 'rest', profile: { name: 'An', grade: 1, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, clock: 21 * 60, at: def.at, steps: [def.steps[0], { wait: 0.5 }] }, { onSession: (x) => { s = x; } });
    const run = (sec) => { for (let i = 0; i < sec / STEP; i += 1) { if (['say', 'dialogue'].includes(s.screen)) s.command({ type: 'next' }); s.step(); s.events(); } };
    run(2);
    assert.equal(s.action()?.act, 'sleep', `${work}: the button is the sleep`);
    const e = getEntity(s.state, `event:${work}`);
    s.command({ type: 'tap', target: how === 'person' ? { person: e.id } : { ground: { x: e.position.x / 2, y: e.position.z / 2, h: 0, thing: false, object: null } } });
    run(10);
    assert.ok(getEntity(s.state, `zone:trial-event-${work}`), `${work}, a touch on the ${how}: the event is open`);
  }
});

test('the voice at the ferry and the man say "chú"', () => {
  for (const [k, v] of Object.entries(vi)) if (/ferry|traveler|day\..*ferry/.test(k)) assert.doesNotMatch(v, /bác (qua sông|khách)/i, k);
});
