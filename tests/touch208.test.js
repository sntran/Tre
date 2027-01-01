// The touches of issue 208: a line that asks for a touch has its things in its data, one touch on them
// goes on, each animal answers, and the jump works on the back of Nghé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { ANIMAL_SOUNDS, animalOf } from '../src/world/hit.js';
import { storyTalks } from '../src/stories/index.js';
import { ASKS, LATER, PRAISE, TOUCH } from '../tools/robot/touch.mjs';

const vi = load('i18n/vi.json');
const en = load('i18n/en.json');
const PAGES = /^(help|parent|about|voice|keep|playdiary|practiceLink|research|home|create|quest)\./; // pages for the parent, and signs
const asks = (key) => !PRAISE.includes(key) && (ASKS.vi.test(vi[key] ?? '') || ASKS.en.test(en[key] ?? ''));
const dialogues = ['prologue', 'village', 'giong'].flatMap((f) => load(`data/dialogue/${f}.json`).dialogues).concat(storyTalks());

test('each line of a talk that asks for a touch names its things, and it is the last line of its talk', () => {
  const wrong = [];
  let found = 0;
  for (const d of dialogues) {
    for (const [id, n] of Object.entries(d.nodes)) {
      if (!n.textKey || !asks(n.textKey) || n.choices?.length) continue;
      found += 1;
      if (!(n.names?.length || n.marks)) wrong.push(`${d.id} ${id}: no names`);
      // After it, only a line that asks for the next touch.
      const next = n.next ? d.nodes[n.next] : null;
      if (next && !LATER.test(vi[n.textKey]) && !asks(next.textKey)) wrong.push(`${d.id} ${id}: the line ${n.next} comes between the ask and the touch`);
    }
  }
  // The lines that come during the work name their things too (#241).
  for (const d of dialogues) {
    for (const x of d.during ?? []) {
      if (!asks(x.textKey)) continue;
      found += 1;
      if (!x.names?.length) wrong.push(`${d.id} during ${x.textKey}: no names`);
    }
  }
  assert.ok(found >= 5, `${found} lines`);
  assert.deepEqual(wrong, []);
});

test('each line of a level that asks for a touch names its things, and each other line is in the list TOUCH', () => {
  const talks = load('data/trials.json').trials.flatMap((t) => t.levels ?? []).flatMap((l) => Object.values(l.talk ?? {}));
  const levels = new Map(talks.filter((x) => typeof x === 'object').map((x) => [x.key, x]));
  const inTalk = new Set(dialogues.flatMap((d) => Object.values(d.nodes).flatMap((n) => [n.textKey, ...(n.choices ?? []).map((c) => c.textKey)]).concat((d.during ?? []).map((x) => x.textKey))));
  const wrong = [];
  for (const key of new Set([...Object.keys(vi), ...Object.keys(en)])) {
    if (!asks(key) || PAGES.test(key) || inTalk.has(key) || TOUCH[key]) continue;
    if (levels.get(key)?.names?.length) continue;
    wrong.push(`${key}: ${vi[key]} / ${en[key]}`);
  }
  assert.deepEqual(wrong, []);
  for (const key of Object.keys(TOUCH)) assert.ok(asks(key), `${key} asks for a touch`);
});

// A session of the village at a story start, with its events.
async function village(name, steps = null) {
  let session = null;
  const events = [];
  const s = load(`tests/stories/${name}.json`);
  const failures = await runHeadless({ ...s, steps: steps ?? s.steps }, { onSession: (x) => {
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
  return { session, events, run };
}

test('each animal of the land answers a tap: its sound and a hop, and a heart after two taps', async () => {
  const h = await village('day', []);
  h.run(1);
  const kinds = new Map();
  for (const e of h.session.state.entities) {
    const kind = animalOf(e);
    if (kind && e.position && !e.hidden && e.act !== 'sleep' && !kinds.has(kind)) kinds.set(kind, e.id);
  }
  assert.ok(kinds.size >= 3, `the animals: ${[...kinds.keys()].join(', ')}`);
  for (const [kind, id] of kinds) {
    h.events.length = 0;
    h.session.command({ type: 'tap', target: { animal: id } });
    const answer = h.events.find((e) => e.type === 'answer' && e.id === id);
    assert.equal(answer?.sound, ANIMAL_SOUNDS[kind], `${kind} answers`);
    if (kind === 'song') continue;
    assert.ok(getEntity(h.session.state, id).hop, `${kind} hops`);
    h.run(0.6);
    h.session.command({ type: 'tap', target: { animal: id } });
    assert.ok(h.events.some((e) => e.type === 'petted' && e.id === id), `${kind}: a heart after two taps`);
  }
});

test('the dog of the ferry answers each tap: at the first line of the traveler, in the puzzle, and after it', async () => {
  const h = await village('puzzle-ferry', load('tests/stories/puzzle-ferry.json').steps.slice(0, 1));
  const dog = () => getEntity(h.session.state, 'pz:dog');
  h.run(1);
  assert.ok(dog(), 'the dog waits at the river');
  for (const when of ['at once', 'later']) {
    h.events.length = 0;
    h.session.command({ type: 'tap', target: { thing: 'pz:dog' } });
    assert.ok(h.events.some((e) => e.type === 'answer' && e.id === 'pz:dog' && e.sound === 'bark'), `gâu gâu ${when}`);
    h.run(5);
  }
});

test('the button of the jump works on the back of Nghé and with a thing in the hands: a hop on the spot', async () => {
  const h = await village('nghe', []);
  h.run(1);
  const S = h.session.state;
  const hero = getEntity(S, 'hero');
  hero.riding = 'friend:nghe';
  h.session.command({ type: 'jump' });
  assert.ok(hero.hop && getEntity(S, 'friend:nghe').hop, 'Nghé hops with the child on her back');
  assert.equal(hero.riding, 'friend:nghe', 'the child stays on her back');
  h.run(1);
  assert.ok(!hero.hop, 'the hop ends');
});

test('each face over a line of the talk says who it is, in the two languages', () => {
  const faces = new Set(dialogues.flatMap((d) => Object.values(d.nodes).flatMap((n) => n.faces ?? [])));
  assert.ok(faces.size >= 5);
  for (const who of faces) for (const text of [vi, en]) assert.ok(text[`face.${who}`], `face.${who}`);
});

// Until #237 the second tap only made the big button glow. A child of K touched bà seven times and never the button, so the
// second tap is the talk now; the button still glows for each other act with that person.
test('a second tap on a person beside the hero answers: the talk opens, or the big button glows and is the act with that person', async () => {
  const h = await village('trial-scholar', []);
  const bad = [];
  for (const id of ['npc:teacher', 'npc:smith', 'npc:healer', 'npc:mother', 'npc:elder', 'npc:fisher', 'npc:woodcutter']) {
    const e = getEntity(h.session.state, id);
    if (!e?.position || e.hidden) continue;
    h.session.command({ type: 'tap', target: { person: id } });
    for (let i = 0; i < 40 && (getEntity(h.session.state, 'hero').route || i < 2); i++) h.run(1);
    h.events.length = 0;
    h.session.command({ type: 'tap', target: { person: id } });
    const talks = h.events.find((x) => x.type === 'open' && x.screen === 'dialogue') ?? null;
    h.run(0.1);
    if (talks) { assert.equal(`npc:${talks.speaker ?? talks.id.split('.')[0]}`.replace(/^npc:npc:/, 'npc:'), id, `${id}: this person talks`); h.run(2); continue; }
    // A person who waits beside another place asks the child to come, and the talk opens there.
    if (h.events.some((x) => x.type === 'open' && x.id === id && /\.trial\.come$/.test(x.textKey))) {
      for (let i = 0; i < 20 && !h.events.some((x) => x.type === 'open' && x.screen === 'dialogue'); i++) h.run(0.1);
      assert.equal(`npc:${h.events.find((x) => x.type === 'open' && x.screen === 'dialogue')?.id?.split('.')[0]}`, id, `${id}: the talk opens after the walk`);
      h.run(2);
      continue;
    }
    const act = h.session.action();
    if (act?.target !== id || !h.events.some((x) => x.type === 'actGlow')) bad.push(`${id}: ${act?.act} ${act?.target}, glow ${h.events.some((x) => x.type === 'actGlow')}`);
  }
  assert.deepEqual(bad, []);
});

test('a touch on a thing that the child can reach already makes the big button glow with its act (#241)', async () => {
  const h = await village('trial-scholar', []);
  h.session.command({ type: 'tap', target: { person: 'npc:teacher' } });
  for (let i = 0; i < 40 && h.session.action()?.act !== 'put'; i++) {
    if (h.session.screen) h.session.command({ type: 'next' });
    else if (h.session.action()?.act === 'talk') h.session.command({ type: 'hands' });
    h.run(0.5);
  }
  assert.equal(h.session.action()?.act, 'put');
  h.run(3);
  const id = getEntity(h.session.state, 'zone:rods').zone.items[0];
  h.events.length = 0;
  h.session.command({ type: 'tap', target: { thing: id } });
  h.run(0.2);
  assert.ok(!getEntity(h.session.state, 'hero').route, 'the child stands there already');
  assert.ok(h.events.some((e) => e.type === 'actGlow'));
});
