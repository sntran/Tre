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
  assert.equal(q.offer(say(4, { hand: true }), true, 2, goal), 'wait');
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

test('the three monkeys come to three posts; from grade 2 a post stands for two presses, from grade 3 for five, with a peg for each press', async () => {
  const { createRaid, stepRaid, raidLevel, shoot, pressStep, along } = await import('../src/core/world/raids.js');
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
        const presses = e.goal / pressStep(raid);
        assert.equal(presses, Math.round(presses));
        assert.ok(presses <= 15 && Math.abs(along(raid, e) - presses * pressStep(raid)) < 0.1);
        raid.reload = 0;
        shoot(raid, presses * pressStep(raid), pressStep(raid));
      }
      assert.equal(at.length, 3, `three monkeys at grade ${grade}, seed ${seed}`);
      assert.equal(new Set(at.map((x) => x.post)).size, 3, `three posts: ${at.map((x) => x.post)}`);
    }
  }
});
