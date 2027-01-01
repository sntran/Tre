// Issue 236: the small things that the whole play of the second story showed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, loadGameData } from './helpers.js';
import { createI18n } from '../src/core/i18n.js';
import { faceKey } from '../src/ui/dialogue.js';
import { starLine } from '../src/core/quests.js';
import { namesOf } from '../src/core/naming.js';
import { bubbleLine, createVoiceQueue } from '../src/core/bubblevoice.js';
import { wordList, freshWords } from '../src/core/words.js';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { getEntity } from '../src/core/world/state.js';
import { STEP } from '../src/core/story.js';
import { fadeFor } from '../src/world/fade.js';
import { dogFine } from '../src/world/fine.js';
import { storyOn } from '../src/stories/index.js';
import { village, childAfter, playTo } from './lang-child.js';
import { storyStars } from '../src/core/stars.js';
import { playHand } from '../tools/robot/hand.mjs';
import { inSafe, figureBox, viewSize } from '../src/world/view.js';

const dict = { vi: load('i18n/vi.json'), en: load('i18n/en.json') };
const i18n = { vi: createI18n(dict.vi, 'vi'), en: createI18n(dict.en, 'en', dict.vi) };
const data = await loadGameData();
const people = Object.keys(data.npcs.npcs);

test('a touch on the face of each person of all stories says who it is, in both languages', () => {
  const jobs = Object.values(load('data/world/daywork.json').jobs).map((j) => j.npc ?? j.who);
  const inTalks = [...data.dialogues.values()].flatMap((d) => Object.values(d.nodes)).flatMap((n) => n.faces ?? []);
  const inSteps = data.quests.quests.flatMap((q) => q.steps).flatMap((s) => [s.target, ...(s.targets ?? []).map((x) => x.npc ?? x.who)]).filter((id) => data.npcs.npcs[id]);
  const all = [...new Set([...people, ...jobs, ...inTalks, ...inSteps])];
  assert.ok(all.includes('carter') && all.includes('hung-king') && all.length > 30, `${all.length} faces`);
  for (const id of all) {
    const key = faceKey(data, id);
    for (const [lang, d] of Object.entries(dict)) {
      assert.ok(d[key], `${id}: the line ${key} in ${lang}`);
      assert.ok(d[key].split(/[.!?]/).every((s) => s.trim().split(/\s+/).length <= 14), `${key} is short`);
    }
  }
});

// Two articles in a row, or an article before a name of one's own.
const BAD = /\b(the|a|an|this) (the|a|an|this)\b|\bthe (gióng|sóng|nghé|liêu|tí|cò|grandma)\b|\{\w+\}/i;
test('in English each line with the name of a person, an enemy, or a thing has one article at most', () => {
  let lines = 0;
  const read = (key, params) => {
    lines += 1;
    const text = i18n.en.plain(i18n.en.t(key, params));
    assert.doesNotMatch(text, BAD, `${key}: ${text}`);
    return text;
  };
  for (const region of ['giong', 'van-lang']) {
    const names = namesOf(data, region);
    for (const id of people) {
      const name = names[id] ?? { key: data.npcs.npcs[id].nameKey ?? `npc.${id}.name` };
      for (const [key, side] of [['star.go.person', false], ['star.side.pots', true]]) {
        const star = starLine(key, { key: name.key, text: i18n.en.t(name.key, name.params) }, { side, lang: 'en' });
        read(star.key, { who: star.who });
        const vi = starLine(key, { key: name.key, text: i18n.vi.t(name.key, name.params) }, { side, lang: 'vi' });
        assert.doesNotMatch(i18n.vi.t(vi.key, { who: vi.who }), /\{|npc\./);
      }
    }
  }
  assert.match('Go and find the the Hùng King.', BAD);
  assert.match('Look, the the young serpent', BAD);
  const star = (id) => starLine('star.go.person', { key: `npc.${id}.name`, text: dict.en[`npc.${id}.name`] }, { lang: 'en' });
  assert.equal(i18n.en.t(star('hung-king').key, { who: star('hung-king').who }), 'Go and find the Hùng King.');
  assert.equal(i18n.en.t(star('smith').key, { who: star('smith').who }), 'Go and find the smith.');
  assert.equal(i18n.en.t(star('mother').key, { who: star('mother').who }), "Go and find Gióng's mother.");
  for (const key of Object.keys(dict.en).filter((k) => /^star\./.test(k) && /\{thing\}/.test(dict.en[k]))) {
    for (const thing of Object.keys(dict.en).filter((k) => k.startsWith('star.thing.'))) read(key, { thing: { key: thing } });
  }
  // The lines of each raid with the words of each raid.
  const ofRaid = Object.values(data.raids.raids).map((r) => ({ who: 'raid.who.soldier', ball: 'raid.ball.stone', wall: 'raid.wall.gate', ...r.words }));
  for (const key of Object.keys(dict.en).filter((k) => k.startsWith('raid.') && /\{(who|ball|wall)\}/.test(dict.en[k]))) {
    for (const w of ofRaid) read(key, { ...Object.fromEntries(Object.entries(w).map(([k, v]) => [k, { key: v }])), n: { key: 'num.2' }, m: { key: 'num.3' }, post: { key: 'num.2' } });
  }
  assert.ok(lines > 200, `${lines} lines`);
});

test('a word of the fence or of the tray is explained only where it has that meaning; a line explains one word', () => {
  for (const [lang, d] of Object.entries(dict)) {
    const list = wordList(d);
    for (const [id, own, other] of [['khe', 'dlg.fisher', 'lang.goi'], ['khay', 'tet.goi', 'lang.king'], ['khay', 'tet.goi', 'dlg.lang.king']]) {
      const word = list.find((w) => w.id === id);
      const text = `${word.forms[0]} x`;
      assert.ok(freshWords(text, list, {}, `${own}.n1`).say.some((w) => w.id === id), `${lang}: ${id} at ${own}`);
      assert.ok(!freshWords(text, list, {}, `${other}.n1`).say.some((w) => w.id === id), `${lang}: ${id} at ${other}`);
    }
  }
});

test('the voice goes with the hand: the newest number is said at once, and the count of a person keeps its order', () => {
  const say = (n, more = {}) => bubbleLine({ screen: 'callout', id: 'hero', textKey: `num.${n}`, params: {}, ...more });
  const q = createVoiceQueue();
  const hint = bubbleLine({ screen: 'callout', id: 'npc:fisher', textKey: 'mentor.carry.fisher', params: {} });
  assert.equal(q.offer(hint, false, 0), 'now');
  const now = q.next(false, 0);
  // Six presses in the time of one word: the first number ends the hint, and then only the last one is left.
  assert.equal(q.offer(say(1, { hand: true }), true, 0.1, now), 'cut');
  const one = q.next(false, 0.1);
  assert.equal(one.key, 'num.1');
  for (const n of [2, 3, 4, 5, 6]) assert.equal(q.offer(say(n, { hand: true }), true, 0.1 + n / 10, one), 'cut');
  assert.equal(q.next(false, 0.8).key, 'num.6');
  assert.equal(q.next(false, 0.9), null, 'one number, one time');
  // A goal is said to its end, and a count that waited too long goes: its thing is an old one.
  const goal = { id: 'npc:fisher', key: 'fisher.gaps', params: {}, voice: 'man', kind: 'goal' };
  assert.equal(q.next(false, 9), null);
  // A person who counts: each number in its order.
  for (const n of [1, 2, 3]) q.offer(say(n), true, 10);
  assert.deepEqual([q.next(false, 10.1).key, q.next(false, 10.2).key, q.next(false, 10.3).key], ['num.1', 'num.2', 'num.3']);
});

test('the slingshot says each number one time, and nothing at the longest pull', async () => {
  const { runHeadless } = await import('./story-run.js');
  const s = load('tests/stories/raid-first-sling.json');
  let session = null;
  await runHeadless({ ...s, steps: s.steps.slice(0, s.steps.findIndex((x) => x.read === true) + 1) }, { onSession: (x) => { session = x; } });
  const said = [];
  session.listen((e) => { if (/^num\./.test(e.textKey ?? '')) said.push([e.textKey, Boolean(e.hand)]); });
  for (let i = 0; i < 30 && session.screen; i++) { session.command({ type: 'next' }); session.step(); session.events(); }
  for (let i = 0; i < 9; i++) { session.command({ type: 'hands' }); for (let k = 0; k < 6; k++) { session.step(); session.events(); } }
  assert.ok(said.length >= 3 && said.every(([, hand]) => hand), JSON.stringify(said));
  assert.equal(new Set(said.map(([k]) => k)).size, said.length, `each number one time: ${said.map(([k]) => k)}`);
});

test('the three monkeys come to three posts; from grade 2 a post stands for two, from grade 3 for five, and one press is one post (#237)', async () => {
  const { createRaid, stepRaid, raidLevel, shoot, along, POST_STEP } = await import('../src/core/world/raids.js');
  for (const [grade, per] of [[0, 1], [1, 1], [2, 2], [3, 5], [5, 5]]) {
    for (let seed = 1; seed <= 12; seed++) {
      const raid = createRaid(data.raids, 'monkeys', raidLevel(data.raids, grade), null, [], { stop: 6, every: true, aimHold: true, seed });
      assert.equal(raid.per, per, `grade ${grade}`);
      const at = [];
      // A child who counts right: the monkey goes home, and the next one sits at another post.
      for (let i = 0; i < 90 * 30 && at.length < 3; i++) {
        stepRaid(raid, 1 / 30, {});
        const e = raid.enemies.find((x) => x.state === 'walk' && x.on === x.goal && x.goal > 0 && !at.some((y) => y.id === x.id));
        if (!e) continue;
        at.push({ id: e.id, post: e.goal });
        // The answer to question 234: fifteen presses are too many. Three at most, where a post stands for two or five.
        const presses = e.goal / POST_STEP;
        assert.equal(presses, Math.round(presses));
        assert.ok(presses <= (per > 1 ? 3 : 4) && Math.abs(along(raid, e) - presses * POST_STEP) < 0.1);
        raid.reload = 0;
        shoot(raid, presses * POST_STEP, POST_STEP);
      }
      assert.equal(at.length, 3, `three monkeys at grade ${grade}, seed ${seed}`);
      assert.equal(new Set(at.map((x) => x.post)).size, 3, `three posts: ${at.map((x) => x.post)}`);
    }
  }
});

// A scene with these steps done, and the events of the world.
async function play(story, steps = []) {
  let session = null;
  const events = [];
  const failures = await runHeadless({ ...story, steps }, { onSession: (x) => { session = x; x.listen((e) => events.push({ ...e, tick: x.state.tick })); } });
  assert.deepEqual(failures, []);
  return { s: session, events, run: (sec, until = () => false) => { for (let i = 0; i < sec / STEP && !until(); i++) session.step(); }, get: (id) => getEntity(session.state, id) };
}

test('the cart: each stone lifts the wheel; with the last one the man comes at once, and his words come when the cart rolls', async () => {
  const story = load('tests/stories/event-cart.json');
  const from = story.steps.findIndex((x) => x.repeat);
  const one = story.steps[from].steps;
  const g = await play(story, story.steps.slice(0, from));
  const height = () => g.get('event:cart:cart').position.y;
  const heights = [height()];
  const need = g.get('zone:trial-event-cart').zone.need;
  const w = await play(story, [...story.steps.slice(0, from), { repeat: need - 1, steps: one }, { wait: 1 }]);
  heights.push(w.get('event:cart:cart').position.y);
  assert.ok(heights[1] > heights[0] + 0.3, `the wheel is higher: ${heights.join(', ')}`);
  assert.ok(!w.events.some((e) => e.textKey === 'event.cart.done'), 'the cart is not up yet');
  const all = await play(story, [...story.steps.slice(0, from), { repeat: need, steps: one }]);
  const put = all.events.findLast((e) => e.type === 'put').tick;
  all.run(8, () => all.events.some((e) => e.type === 'cartGoes'));
  const goes = all.events.find((e) => e.type === 'cartGoes');
  const words = all.events.find((e) => e.textKey === 'event.cart.done');
  assert.ok(goes && (goes.tick - put) * STEP < 4, 'the cart rolls a moment after the last stone, with no touch on the man');
  assert.ok(Math.abs(words.tick - goes.tick) * STEP < 0.2, 'the words come with the roll');
});

test('Sóng swims where a finger finds it: its whole body is clear of the edges of a phone and of the buttons', async () => {
  const g = await play({ name: 'song', profile: { name: 'An', grade: 0, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.done': true, 'giong.spoke': true, 'river.calmed': true } }, clock: 600, at: ['phu-dong', 30, 64] });
  const unit = (p) => ({ x: p.x / 2, y: (p.y ?? 0) / 2, z: p.z / 2 });
  let seen = 0;
  for (let i = 0; i < 40; i++) {
    g.run(0.5);
    const e = g.get('friend:song');
    if (!e || e.song.to) continue;
    seen += 1;
    assert.ok(inSafe(figureBox(unit(e.position)), unit(g.get('hero').position), { az: Math.PI / 4, size: viewSize(390, 844, 0) }), `second ${i / 2}`);
  }
  assert.ok(seen > 5, `${seen} looks`);
});

test('before the two people of a talk a tree goes fully, and a building waits for its window', () => {
  const who = [{ x: 0, y: 0, z: 0, bush: true }];
  assert.deepEqual(fadeFor(false, who, () => true), { hit: true, full: true, local: false });
  assert.deepEqual(fadeFor(true, who, () => true), { hit: false, full: false, local: false });
  assert.equal(fadeFor(false, [{ x: 0, y: 0, z: 0 }], () => true).full, false, 'for the hero alone a tree keeps its dots');
});

test('the dog has ears that hang and a tail that stands, so it is no goat', () => {
  const part = (n) => dogFine().parts.find((p) => p.name === n);
  for (const n of ['earL', 'earR']) assert.ok(part(n).pivotTop, `${n} hangs`);
  assert.ok(part('tail').pivotBottom && part('tailTip'), 'the tail stands and curls');
});

test('the notebook promises a riddle only on the evenings when bà has one, and no talk opens over an open page', () => {
  assert.equal(storyOn({}), false);
  assert.equal(storyOn({ 'lang.drum': true }), true);
  assert.equal(storyOn({ 'lang.drum': true, 'lang.end': true }), false);
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(read('src/ui/notebook.js'), /storyOn\(profile\.flags\) \? null/);
  assert.match(read('src/ui/village.js'), /const paged = \(\) => Boolean\(ctx\.ui\.querySelector\('\.modal-layer'\)\)/);
  assert.match(read('src/ui/village.js'), /!session\.screen && paged\(\)\) acc = 0/);
  // The title of the page of the parents is its first thing.
  const page = read('src/ui/modals.js').split("registerModal('tetNote'")[1];
  assert.ok(page.indexOf('panel-head') < page.indexOf('tet-note-line'));
  // The button of the voice says the line and each answer.
  assert.match(read('src/ui/dialogue.js'), /button\(null, \(\) => sayAll\(\)/);
});

test('the healer: first the count, then the next step, and not in the middle of the first kind', async () => {
  const story = load('tests/stories/trial-healer.json');
  const g = await play({ ...story, profile: { ...story.profile, grade: 0 } });
  const { s } = g;
  s.command({ type: 'tap', target: { person: 'npc:healer' } });
  g.run(4);
  for (let i = 0; i < 20 && (s.screen || !getEntity(s.state, 'zone:basket')); i++) { s.command(s.screen ? { type: 'next' } : { type: 'hands', id: s.action()?.id }); g.run(1); }
  const bunch = (kind) => {
    const n = g.events.filter((e) => e.type === 'put').length;
    const it = s.state.entities.find((e) => e.item?.kind === `herb-${kind}` && e.item.zone && e.item.zone !== 'basket');
    s.command({ type: 'tap', target: { thing: it.id } });
    for (let i = 0; i < 14 && g.events.filter((e) => e.type === 'put').length === n; i++) { g.run(1); s.command({ type: 'hands', id: s.action()?.id }); }
    assert.equal(g.events.filter((e) => e.type === 'put').length, n + 1, `a bunch of ${kind} is in the basket`);
  };
  const told = () => g.events.find((e) => e.textKey === 'dlg.healer.trial.n5');
  bunch('ngai');
  bunch('ngai');
  g.run(3);
  assert.ok(!told(), 'no next step in the middle of the first kind');
  bunch('ngai');
  bunch('tiato');
  g.run(3);
  // Since #237 also not after the second kind of three: a child gave the basket, and one part was empty.
  assert.ok(!told(), 'no next step while one kind is missing');
  bunch('rauma');
  g.run(3);
  const count = g.events.filter((e) => /^healer\.count\.kind/.test(e.textKey ?? '')).at(-1);
  assert.ok(told() && told().tick > count.tick, 'the count comes first');
});

test('no question of the language at a mat, in an evening with bà, or in a ceremony', () => {
  const g = village({ n: 1 });
  assert.equal(g.s.calmAsk(), true, 'a morning in the village');
  g.s.state.clock.minutes = 3 * 1440 + 19 * 60;
  const [h, ba] = ['hero', 'npc:grandma'].map((id) => getEntity(g.s.state, id).position);
  Object.assign(h, { x: ba.x + 4, z: ba.z + 4 });
  g.run(0.1);
  assert.equal(g.s.calmAsk(), false, 'the evening with bà');
  const m = childAfter('dream');
  m.meet('npc:lang-lieu', () => m.s.workSits());
  assert.equal(m.s.calmAsk(), false, 'at a mat');
});

test('on the way with the pole, each press of the big button is one call of the two, in step, and the walk goes on', () => {
  // The way is 15 seconds since #237, and one touch on the king, on the star, or on the path ahead goes along it.
  const g = childAfter('slept');
  playTo(g, 'carry');
  const hero = () => getEntity(g.s.state, 'hero');
  for (let i = 0; i < 20 && g.box; i++) g.read();
  const turn = g.s.ahead();
  g.s.command({ type: 'tap', target: { ground: { x: turn.x, y: turn.y, h: 0, thing: false, object: null, goal: true } } });
  g.run(3.2);
  const calls = () => g.said('lang.carry.call');
  const p = { ...hero().position };
  assert.ok(hero().route, 'the two walk');
  assert.equal(g.s.action()?.act, 'call');
  for (let i = 1; i <= 3; i++) { g.s.command({ type: 'hands' }); g.run(3, () => calls() === i); assert.equal(calls(), i, `press ${i}`); g.run(0.3); assert.equal(calls(), i, 'one press is one call'); assert.ok(hero().route, 'the walk goes on'); }
  assert.ok(Math.hypot(hero().position.x - p.x, hero().position.z - p.z) > 10, 'the walk went on');
  // Presses as fast as a finger can are no storm of calls, and the arrival needs none of them.
  for (let i = 0; i < 12; i++) { g.s.command({ type: 'hands' }); g.run(0.1); }
  g.run(12, () => g.done('hill'));
  assert.ok(calls() > 3 && calls() <= 12, `${calls()} calls`);
  assert.ok(g.done('hill'));
});

test('at the rice of Gióng the child stands beside the pot, and the mother steps aside one time and stays', async () => {
  const story = load('tests/stories/rice-giong.json');
  let s = null;
  await runHeadless({ ...story, steps: story.steps.slice(0, 4) }, { onSession: (x) => { s = x; } });
  const at = (id) => getEntity(s.state, id).position;
  const { rect } = getEntity(s.state, 'zone:pot').zone;
  const h = at('hero');
  assert.ok(h.x < rect.x0 || h.x > rect.x1 || h.z < rect.z0 || h.z > rect.z1, `${JSON.stringify(h)} is in the pot`);
  let way = 0;
  let was = { ...at('npc:mother') };
  for (let i = 0; i < 10 / STEP; i++) {
    if (s.screen) s.command({ type: 'next' });
    s.step();
    s.events();
    const p = at('npc:mother');
    way += Math.hypot(p.x - was.x, p.z - was.z);
    was = { ...p };
  }
  assert.ok(way < 6, `${way} half blocks in ten seconds`);
});

test('"Sáng rồi!" comes with the light, after the dark screen of the sleep', () => {
  const view = readFileSync(new URL('../src/ui/village.js', import.meta.url), 'utf8');
  assert.match(view, /if \(ev\.textKey === 'rest\.morning'\) setTimeout\(\(\) => openScreen\(ev\), SLEEP_DARK \+ \d+\);/);
  assert.match(view, /setTimeout\(\(\) => veil\.classList\.add\('gone'\), SLEEP_DARK\)/);
});

test('in the night of the story after the monkeys nobody sleeps a second time, also with many presses', () => {
  const h = childAfter('round', { grade: 0 });
  const heard = [];
  h.s.listen((e) => heard.push(e));
  h.meet('npc:lang-lieu', () => h.s.raiding(), { sec: 120 });
  let dark = 0;
  // Since #237 the night has its bed: the presses of the child are the press for the bed too, and no other sleep starts.
  for (let i = 0; i < 3000 && !(h.done('slept') && h.s.state.sky.night < 0.3); i++) {
    if (h.box) { h.read(); continue; }
    if (!h.done('monkeys') || i % 3 === 0) h.s.command({ type: 'hands' });
    h.run(h.done('monkeys') ? 0.1 : 4);
    if (h.done('monkeys') && h.s.state.sky.night > 0.9) {
      dark += 1;
      assert.notEqual(h.s.action()?.act, 'sleep');
      if (h.s.workState('ngu-lai')?.sits === false || !h.s.workState('ngu-lai')) assert.equal(h.s.restNow(), null, 'no star of rest');
    }
  }
  assert.ok(h.done('slept') && dark > 10, `the night came: ${dark}`);
  assert.ok(!heard.some((e) => e.type === 'sleep'), 'one night');
});

test('the star of the seed bed has a place on the screen, also when the picture of the bed has no height', () => {
  const g = childAfter('given', { grade: 3 });
  for (const none of [NaN, undefined, null]) {
    const [star] = storyStars({ data, profile: g.s.profile, state: g.s.state, session: g.s, mapData: g.s.map, groundY: () => 0, top: () => none });
    assert.equal(star?.id, 'lang:lua');
    for (const k of ['x', 'y', 'h']) assert.ok(Number.isFinite(star[k]), `${none}: ${k} is ${star[k]}`);
  }
});

test('the bowl of the person who asks for a portion stands before the cake, and the person takes the piece too', async () => {
  const seen = { bowl: 0, hidden: 0 };
  for (const way of ['press', 'touch', 'place', 'pull']) {
    const r = await playHand('cat-banh', 3, { way, look: (s, e) => {
      if (e || s.workState('cat-banh')?.part !== 'give') return;
      const all = Object.values(s.state.entities);
      const bowl = all.find((x) => /^cat-banh:bowl\d/.test(x.id) && s.workTargets().some((t) => x.id.endsWith(`:${t.id}`)));
      if (!bowl) return;
      // The pieces of the cake that still lie on the mat, seen from the camera.
      const near = (q) => q.position.x * Math.sin(Math.PI / 4) + q.position.z * Math.cos(Math.PI / 4);
      const cake = all.filter((x) => /^cat-banh:piece\d/.test(x.id) && Math.hypot(x.position.x - bowl.position.x, x.position.z - bowl.position.z) > 2);
      seen.bowl += 1;
      if (cake.some((x) => near(x) > near(bowl))) seen.hidden += 1;
    } });
    assert.ok(r.done, way);
  }
  assert.ok(seen.bowl > 8, JSON.stringify(seen));
  assert.ok(seen.hidden <= seen.bowl / 4, `only while it comes: ${JSON.stringify(seen)}`);
});

test('the line of the evening card goes under its pictures when there is no room beside them', () => {
  const css = readFileSync('styles/main.css', 'utf8');
  assert.match(css, /\.print-card \{ flex-wrap: wrap; \}/);
});
