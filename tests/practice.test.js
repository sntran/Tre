import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { linkIdOf, activityOf, linkOf, visitClock, nextLevel, practiceStart, practiceLinks } from '../src/core/practice.js';
import { createProfile } from '../src/core/profile.js';
import { createSession } from '../src/core/session.js';
import { heroPlace } from '../src/core/world/save.js';
import { serialize, deserialize } from '../src/core/save.js';
import { runHeadless, data } from './story-run.js';
import { load } from './helpers.js';
import { createRng } from '../src/core/rng.js';
import { taskOf as goiTask } from '../src/works/goi-banh/rules.js';
import { nightOf } from '../src/works/noi-banh/rules.js';
import { roundsOf } from '../src/works/cat-banh/rules.js';
import { roundOf as riceOf, skillOf as riceSkill } from '../src/stories/lang-lieu/chon-gao/rules.js';
import { PARTS as TET_PARTS } from '../src/works/tet/data.js';

const practice = load('data/world/practice.json');
// The works of the second story, and the skills of their grades (K to 5).
const skillsOf = (taskOf) => new Set([0, 1, 2, 3, 4, 5].map((g) => taskOf(g, 0, createRng(1)).skill));
const WORKS = new Map([['goi-banh', skillsOf(goiTask)], ['noi-banh', skillsOf((g) => nightOf(g, createRng(1))[0])], ['cat-banh', skillsOf((g) => roundsOf(g, createRng(1))[0])],
  ['chon-gao', new Set([0, 1, 2, 3, 4, 5].flatMap((g) => { const r = riceOf(g, createRng(1)); return r.parts.map((q) => riceSkill(r, q.kind).id); }))]]);
const trials = load('data/trials.json').trials;
const vi = load('i18n/vi.json');
const en = load('i18n/en.json');
const story = (name) => load(`tests/stories/${name}.json`);

test('the link holds only the id: a known id, an unknown id, and more parameters', () => {
  assert.equal(linkIdOf('?practice=bo-que'), 'bo-que');
  assert.ok(activityOf(practice, linkIdOf('?practice=bo-que')));
  // An unknown id is no activity (the title screen opens with a short line).
  assert.equal(linkIdOf('?practice=cay-lua-xyz'), 'cay-lua-xyz');
  assert.equal(activityOf(practice, 'cay-lua-xyz'), null);
  // Only the parameter "practice" is read.
  assert.equal(linkIdOf('?name=An&practice=ren-sat&grade=2&story=bridge'), 'ren-sat');
  // A bad id, or no id, is null.
  for (const bad of ['', '?practice=', '?practice=Bo%20Que', '?practice=%3Cb%3E', `?practice=${'a'.repeat(41)}`, '?story=bridge']) assert.equal(linkIdOf(bad), null, bad);
  // The link of an activity has the address of the game and the id, and nothing else.
  assert.equal(linkOf('https://sntran.github.io/Tre/?story=bridge&play#x', 'bo-que'), 'https://sntran.github.io/Tre/?practice=bo-que');
});

test('each activity has its texts, its trial, its skills, its place, and its story', () => {
  const ids = new Set();
  for (const a of practice.activities) {
    assert.match(a.id, /^[a-z0-9][a-z0-9-]{0,39}$/);
    assert.ok(!ids.has(a.id), `${a.id} twice`);
    ids.add(a.id);
    for (const key of [a.titleKey, a.lineKey]) assert.ok(vi[key] && en[key], `${a.id}: ${key}`);
    if (a.task === 'planting') {
      // The planting of Xóm Ruộng (docs/PLANTING.md): the planter, or no person for the whole hamlet.
      assert.ok(a.person === 'planter' || a.person === null, `${a.id}: the person of the planting`);
      assert.deepEqual([...a.skills].sort(), [data.planting.skill, data.planting.divide].sort(), `${a.id}: the skills of the planting`);
    } else if (a.task === 'loco' || a.task === 'rope') {
      // A folk game of the children (docs/FOLKGAMES.md): the child who talks, the skills of the
      // levels of the game, and the line of the weekly note that says to play it for real.
      const def = a.task === 'loco' ? data.folkgames.loCo : data.folkgames.rope;
      assert.equal(a.person, `${a.task}-child`, `${a.id}: the child of the game`);
      assert.deepEqual([...a.skills].sort(), Object.keys(def.levels).sort(), `${a.id}: the skills of the game`);
      assert.ok(vi[a.real] && en[a.real], `${a.id}: the line of the real game`);
    } else if (['ducks', 'traps', 'drum'].includes(a.task)) {
      // An activity of the hamlet (docs/HAMLET.md): the person of its station, and the skill of
      // the memory of the facts.
      assert.equal(a.person, data.hamlet.stations[a.task], `${a.id}: the person of the activity`);
      assert.ok(a.skills.includes(data.planting.skill), `${a.id}: the skills of the activity`);
    } else if (WORKS.has(a.task)) {
      // A work in its own folder (#219): bà of the yard, and the skills of its grades.
      assert.equal(a.person, a.id === 'chon-gao' ? 'lang-lieu' : 'grandma', `${a.id}: the person of the work`);
      assert.deepEqual([...a.skills].sort(), [...WORKS.get(a.task)].sort(), `${a.id}: the skills of the grades`);
    } else if (a.task === 'tet') {
      // The whole evening of Tết (#223): the parts are the works before it, and each skill is one of them.
      assert.equal(a.person, 'grandma', `${a.id}: the person of the evening`);
      for (const part of TET_PARTS) assert.ok(a.skills.some((s) => WORKS.get(part).has(s)), `${a.id}: a skill of ${part}`);
      assert.ok(a.skills.every((s) => TET_PARTS.some((part) => WORKS.get(part).has(s))), `${a.id}: only skills of its parts`);
    } else {
      const def = trials.find((t) => t.id === a.trial);
      assert.ok(def, `${a.id}: trial ${a.trial}`);
      assert.equal(a.person, def.npc, `${a.id}: the person of the trial`);
      assert.deepEqual([...a.skills].sort(), [...new Set(def.levels.map((l) => l.skill))].sort(), `${a.id}: the skills of the trial`);
    }
    assert.ok(Number.isInteger(a.set) && a.set >= 1, `${a.id}: set`);
    assert.equal(a.story, `practice-${a.id}`);
    assert.ok(existsSync(new URL(`./stories/${a.story}.json`, import.meta.url)), `${a.id}: story`);
    assert.equal(story(a.story).practice, a.id);
    // The place is on the plane of a region with a map, near the things of the trial.
    const [frame, x, y] = a.at;
    const [px, py] = data.world.at(frame, x, y);
    assert.ok(data.world.regionOf(frame), `${a.id}: frame ${frame}`);
    assert.ok(Number.isFinite(px) && Number.isFinite(py));
  }
});

test('a visit always starts at the first hour of the morning, so that the child works in daylight', () => {
  const [from] = practice.hours;
  assert.equal(visitClock(540, practice.hours), 1440 + from * 60, 'nine in the morning: the next morning, at the first hour');
  assert.equal(visitClock(from * 60, practice.hours), from * 60, 'the first hour: now');
  assert.equal(visitClock(16 * 60 + 59, practice.hours), 1440 + from * 60, 'a minute before five in the evening: the next morning');
  assert.equal(visitClock(1440 + 22 * 60, practice.hours), 2 * 1440 + from * 60, 'ten at night: the next morning');
  assert.equal(visitClock(1440 + 3 * 60, practice.hours), 1440 + from * 60, 'three at night: the morning of the same day');
  assert.equal(visitClock(18 * 60, practice.hours), 1440 + from * 60, 'the dusk, when the people go home');
});

test('the level of the next round goes up with no fail and down with many fails', () => {
  assert.equal(nextLevel(0, { commits: 2, fails: 0 }), 1);
  assert.equal(nextLevel(2, { commits: 3, fails: 0 }), 2, 'the top level stays');
  assert.equal(nextLevel(1, { commits: 2, fails: 1 }), 1, 'one fail in two: the level stays');
  assert.equal(nextLevel(1, { commits: 3, fails: 2 }), 0);
  assert.equal(nextLevel(0, { commits: 4, fails: 4 }), 0, 'the lowest level stays');
});

test('the start of a visit: the place, the place before the visit, and the level of the last visit', () => {
  const a = activityOf(practice, 'bo-que');
  const p = createProfile({ id: 'p', name: 'An', grade: 2, seed: 7 });
  let s = practiceStart(data, p, a);
  assert.equal(s.map, 'giong');
  assert.equal(s.practice.back, null, 'a new profile has no place before the visit');
  assert.equal(s.practice.level, 1, 'the level of the grade');
  p.world.entities.push({ id: 'hero', keep: true, control: true, position: { x: 80, y: 0, z: 60, facing: 0 }, motion: { vx: 0, vz: 0, speed: 0 }, hands: { holds: null }, look: 'hero' });
  p.practice = { 'bo-que': { level: 2, sets: 3 } };
  s = practiceStart(data, p, a);
  assert.deepEqual(s.practice.back, { map: p.world.map, x: 40, y: 30 });
  assert.equal(s.practice.level, 2, 'the level of the last visit');
  // The save keeps the practice, and a bad one does not load.
  assert.deepEqual(deserialize(serialize(p, 0)).practice, p.practice);
  const bad = structuredClone(p);
  bad.practice['bo-que'].level = 'hard';
  assert.throws(() => deserialize(serialize(bad, 0)));
});

test('a device with no profile: the activity at once, with no prologue; "go back" goes to the start of the game', () => {
  const a = activityOf(practice, 'bo-que');
  const profile = createProfile({ id: 'new', name: 'An', grade: 1, seed: 7, now: 0 });
  const session = createSession({ data, profile, now: () => 0 });
  const s = practiceStart(data, profile, a);
  session.start(s.map, { at: s.at, clock: s.clock, practice: s.practice });
  const talks = session.opening().filter((ev) => ev.type === 'open' && ev.screen === 'dialogue');
  assert.equal(talks[0]?.id, 'teacher.trial', 'the person of the activity speaks first');
  assert.ok(!talks.some((ev) => String(ev.id).startsWith('grandma.')), 'no prologue');
  const h = session.heroCell();
  assert.ok(Math.hypot(h.x - s.at.x, h.y - s.at.y) < 3, 'the hero is at the place of the activity');
  assert.ok(session.state.entities.some((e) => e.id === 'friend:nghe'), 'Nghé is there too');
  // The save of a visit keeps no place (the profile had none).
  session.syncSave();
  assert.equal(heroPlace(profile.world).x, null);
});

test('after a set and "go back": the hero is back; P(L), the log with the practice id, and the earnings are saved', async () => {
  let end = null;
  const raw = story('practice-bo-que');
  const failures = await runHeadless(raw, { log: true, onEnd: (x) => { end = x; } });
  assert.deepEqual(failures, []);
  const { profile, logger } = end;
  // The hero is at the place before the visit, in the save too.
  const [bx, by] = data.world.at(...raw.at);
  const place = heroPlace(profile.world);
  assert.ok(Math.hypot(place.x - bx, place.y - by) < 2, `the hero of the save is at ${place.x}, ${place.y}`);
  assert.equal(profile.inventory.rice, 10 + 3, 'the rice of a new household and the reward of the set');
  assert.deepEqual(profile.practice['bo-que'], { level: 2, sets: 1 });
  assert.equal(profile.flags['trial.scholar.done'], undefined, 'the trial of the story stays as it is');
  assert.ok(profile.learning.skills['math.count.120'].p > 0.2, 'P(L) of the skill of the task');
  logger.endSession('child', 'giong');
  const events = profile.log.events;
  assert.ok(events.some((ev) => ev.type === 'attempt' && ev.task === 'trial-scholar'), 'the commits are in the log');
  assert.ok(events.some((ev) => ev.type === 'session' && ev.practice === 'bo-que'), 'the session has the practice id');
});

test('the parent page lists every activity, and each link opens its activity', () => {
  const rows = practiceLinks(practice, 'https://sntran.github.io/Tre/');
  assert.deepEqual(rows.map((r) => r.id), practice.activities.map((a) => a.id));
  for (const r of rows) {
    const a = activityOf(practice, linkIdOf(new URL(r.link).search));
    assert.equal(a?.id, r.id);
    assert.deepEqual(r.skills, a.skills);
  }
});

test('a rod taken back from the mat in a practice is no "go back": the visit goes on', async () => {
  // The world event of a rod back to the heap had the same name as the end of a visit, and the
  // village started again. Now the rod comes back with a tap on it and the action button.
  const sessions = new Set();
  const story = {
    name: 'rod-back', profile: { name: 'An', grade: 1, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: 'bo-que',
    steps: [
      { until: { event: 'open', with: { screen: 'dialogue' }, timeout: 5 } }, { read: true },
      { until: { event: 'call', with: { key: 'mentor.first.you' }, timeout: 15 } },
      { press: { thing: 'rod:scholar:0' } }, { until: { event: 'pick', timeout: 10 } },
      { press: { zone: 'mat' } }, { until: { event: 'put', timeout: 10 } },
      { press: { on: 'mat' } }, { until: { event: 'pick', timeout: 10 } },
      { press: { screenOf: 'rods' } }, { until: { event: 'put', with: { zone: 'rods' }, timeout: 10 } },
      { wait: 2 },
      { expect: [{ zone: 'trial-scholar', state: 'open' }, { hero: { near: 'npc:teacher', within: 12 } }] },
    ],
  };
  const failures = await runHeadless(story, { onSession: (s) => sessions.add(s) });
  assert.deepEqual(failures, []);
  assert.equal(sessions.size, 1, 'one session: the village did not start again');
});

test('a practice of the whole hamlet: no prologue; the head of the hamlet greets the child and points at the four stations; a star over each station; the nearest station glows when the child waits', async () => {
  const events = [];
  let session = null;
  const story = {
    name: 'greet', practice: 'xom-ruong',
    // A new profile: no intro was seen.
    profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, flags: {} },
    steps: [
      { until: { event: 'call', with: { key: 'hamlet.greet' }, timeout: 5 } },
      { wait: 9 },
      { expect: [{ flag: 'intro.seen', is: false }, { event: 'open', with: { screen: 'dialogue' }, not: true }] },
    ],
  };
  let script = null;
  const failures = await runHeadless(story, { onSession: (s) => { session = s; script = structuredClone(s.state.entities.find((e) => e.id === 'script:greet')?.script ?? null); s.listen((ev) => events.push(ev)); } });
  assert.deepEqual(failures, []);
  assert.equal(events.find((e) => e.type === 'call')?.id, 'npc:hamlet-head');
  // The head of the hamlet pointed at each station, in its order, and a mark lay at each one.
  const stations = load('data/world/practice.json').activities.find((a) => a.id === 'xom-ruong').stations;
  assert.deepEqual(stations, ['planter', 'duck-girl', 'fisher-uncle', 'drummer']);
  assert.deepEqual(session.stations(), stations);
  const npc = (id) => session.state.entities.find((e) => e.id === `npc:${id}`).position;
  const points = script.steps.filter((st) => st.point);
  assert.deepEqual(points.map((st) => [st.point.x, st.point.z]), stations.map((id) => [npc(id).x, npc(id).z]), 'the head points at each station, in order');
  assert.equal(script.steps.filter((st) => st.mark).length, stations.length);
  // The child waited: the person of the nearest station glows (the cue).
  const cue = events.filter((e) => e.type === 'cue' && e.ids.length).at(-1);
  assert.ok(cue && stations.some((id) => cue.ids.includes(`npc:${id}`)), JSON.stringify(cue));
});

test('the light holds while a set of a practice is open: the clock does not pass five in the evening', async () => {
  let session = null;
  const story = { name: 'light', practice: 'bo-que', clock: 16 * 60 + 59, profile: { name: 'An', grade: 1, lang: 'vi', seed: 7, flags: { 'intro.seen': true, 'prologue.started': true } }, steps: [] };
  const failures = await runHeadless(story, { onSession: (s) => { session = s; } });
  assert.deepEqual(failures, []);
  const start = session.state.clock.minutes % 1440;
  assert.equal(start, 7 * 60, 'the visit starts at seven');
  for (let k = 0; k < 30 * 60 * 10; k++) {
    if (session.screen === 'dialogue' || session.screen === 'say') session.command({ type: 'next' });
    session.step();
    session.events();
  }
  assert.equal(session.state.clock.minutes % 1440, start, 'ten minutes of play: the light holds');
});

test('a new household has a little rice for the market, and a practice has no market and no small talk (#45)', async () => {
  const { createProfile } = await import('../src/core/profile.js');
  assert.ok(createProfile({ name: 'An' }).inventory.rice >= 10, 'rice for a market at its highest level');
  let session = null;
  const said = [];
  const story = { name: 'quiet', practice: 'xom-ruong', profile: { name: 'An', grade: 2, lang: 'vi', seed: 7, flags: {} }, steps: [] };
  await runHeadless(story, { onSession: (s) => { session = s; s.listen((ev) => ev.type === 'open' && ev.screen === 'callout' && said.push(ev.textKey)); } });
  for (let k = 0; k < 30 * 90; k++) {
    session.step();
    session.events();
  }
  assert.ok(!said.some((k) => k.startsWith('world.market') || k.startsWith('world.greet')), JSON.stringify(said));
  assert.ok(!session.state.entities.some((e) => e.dayEvent?.id === 'market'), 'no market in the practice');
  // The greeting: one line for each station, after the greeting itself.
  const points = said.filter((k) => k.startsWith('hamlet.point.'));
  assert.deepEqual(points, ['hamlet.point.planting', 'hamlet.point.ducks', 'hamlet.point.traps', 'hamlet.point.drum']);
});
