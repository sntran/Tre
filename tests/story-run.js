// Play a story headless on a session of the village, as tests/stories.test.js does. The laws of
// the world run on every step (src/core/story.js).
import { createSession } from '../src/core/session.js';
import { storyProfile, storyOnPlane, playStory, createLaws, STORY_EPOCH, STEP } from '../src/core/story.js';
import { createSkillGraph } from '../src/core/skills.js';
import { createLearner } from '../src/core/learner.js';
import { createLogger } from '../src/core/logger.js';
import { checkEvent } from '../src/core/learnlog.js';
import { createRng } from '../src/core/rng.js';
import { serialize, deserialize } from '../src/core/save.js';
import { saveWorld } from '../src/core/world/save.js';
import { addPoint, restorePoint, whereOf } from '../src/core/restore.js';
import { createTerrain } from '../src/world/terrain.js';
import { figureOf, heroLook, thingLook } from '../src/world/figures.js';
import { getEntity } from '../src/core/world/state.js';
import { sizeOf } from '../src/core/world/sight.js';
import { insideOf } from '../src/core/faces.js';
import { activityOf, practiceStart } from '../src/core/practice.js';
import { loadGameData, load } from './helpers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const data = await loadGameData();
const graph = createSkillGraph(data.skills);
const laws = createLaws({ texts: { vi: load('i18n/vi.json'), en: load('i18n/en.json') }, limits: load('data/config/limits.json') });
// A law of the hands (#43): on every step where the hero carries a thing, the figure of the hero
// (fine and far) draws that thing. No empty hands.
const handsChecked = new Map();
export function handsShow(hero, carry) {
  const key = `${JSON.stringify(hero)}|${carry}`;
  if (!handsChecked.has(key)) {
    const look = { ...heroLook(hero, data.figures.hero), item: carry, carried: data.figures.figures[carry] ?? thingLook(carry) ?? {}, carryRules: data.figures.carry };
    handsChecked.set(key, ['fine', 'coarse'].every((d) => figureOf(look, d).parts.some((p) => p.name.startsWith('carry'))));
  }
  return handsChecked.get(key);
}
const terrains = new Map();
// One terrain for each map and seed (its pages are pure; a new session loads its own changes).
const terrainOf = (map, tileMap) => {
  const key = map.key ?? map.id;
  if (!terrains.has(key)) terrains.set(key, createTerrain(map, data.tiles.types, tileMap, data.blocks));
  return terrains.get(key);
};

// Play a story headless. Return the failures of the steps and of the laws. log: true keeps the
// learning log (a story drops it, as a scripted play does). onEnd({ profile, learner, logger }):
// a look at the end, after the save.
// profile: go on with this profile (its log, its facts) in place of the profile of the story;
// epoch: the time of the start (milliseconds); sent: false makes the session of a practice one
// that the child started (tools/week-profile.mjs, the week of a test profile, #25); endedBy: who
// ends the session in the log at the end (child, parent for the time limit, or device; #58).
export async function runHeadless(raw, { onSession = null, log: keepLog = false, onEnd = null, profile: given = null, epoch = STORY_EPOCH, sent = true, endedBy = 'child' } = {}) {
  const story = storyOnPlane(raw, data.world);
  let elapsed = 0;
  const now = () => epoch + elapsed * 1000;
  let profile = given ?? storyProfile(story);
  let learner = null;
  let logger = null;
  let session = null;
  // The record of the profile in the store of the device (src/ui/storage.js): the current save and
  // the restore points of the dawns.
  let record = { id: profile.id, text: '', points: [] };
  const store = (reason) => {
    session.syncSave();
    const text = serialize(profile, now());
    record = { ...record, text };
    if (reason === 'dawn') record = addPoint(record, { text, ...whereOf(profile), at: now() });
  };
  const broken = new Map(); // a law message -> the first step where it broke
  let current = -1;
  const breakLaw = (message) => {
    if (!broken.has(message)) broken.set(message, current);
  };
  const textParams = () => ({ name: profile.hero.name, trials: 0, iron: profile.inventory.iron ?? 0 });

  // The start of a story: on the map of the save, or (practice: the id of an activity) as a visit
  // from a practice link (src/core/practice.js).
  const firstStart = () => {
    if (!story.practice) return [null, {}];
    const s = practiceStart(data, profile, activityOf(data.practice, story.practice));
    return [s.map, { at: s.at, clock: s.clock, practice: s.practice }];
  };
  // "Go back" at the end of a practice: the village starts again at the place before the visit.
  let back = null;
  // fresh: a new learner and a new log (false after "go back": the same play goes on).
  function begin([map, params] = [null, {}], fresh = true) {
    const bank = data.questions.questions;
    if (fresh) {
      learner = createLearner({ graph, config: data.learning, learning: profile.learning, grade: profile.grade, rng: createRng(`${profile.seed}:story`), bank, lang: profile.settings.lang, clock: now });
      logger = createLogger({ profile, schema: data.learnlog, quests: data.quests.quests, now, drop: !keepLog });
    }
    const log = (kind, fields = {}) => {
      if (kind === 'attempt') return logger.attempt(fields);
      if (kind === 'action') return logger.action(fields.kind);
      if (kind === 'questStep') return logger.questStep();
      // A story drops its log, so the logger does not check it: an event that the schema does not know stops the story (#214).
      if (!keepLog) checkEvent({ type: kind, t: now(), variant: 'base', ...fields }, data.learnlog);
      return logger.record(kind, fields);
    };
    session = createSession({ data, profile, learner: () => learner, log, save: store, now, terrainOf });
    session.listen((ev) => {
      for (const p of laws.text(ev, textParams())) breakLaw(`a text of the world: ${p}`);
    });
    session.listen((ev) => {
      if (ev.type === 'goBack' || ev.type === 'goLand') back = ev; // goLand: the boat of a story (#224)
    });
    session.start(map, params);
    logger.startSession({ practice: sent ? params.practice?.id ?? null : null });
    onSession?.(session);
  }
  begin(firstStart());
  const goBack = () => {
    const to = back?.to;
    back = null;
    begin(to ? [to.map, { at: { x: to.x, y: to.y } }] : [null, {}], false);
  };

  const io = {
    session: () => session,
    learner: () => learner,
    data,
    onStep: (i) => {
      current = i;
    },
    async advance(seconds, until) {
      const n = Math.ceil(seconds / STEP);
      for (let k = 0; k < n; k++) {
        session.step();
        elapsed += STEP;
        session.events();
        for (const p of laws.step(session)) breakLaw(p);
        const carry = getEntity(session.state, 'hero')?.carry;
        if (carry && !handsShow(profile.hero, carry)) breakLaw(`the hands of the hero do not show ${carry}`);
        if (back) goBack();
        if (until?.()) return true;
      }
      return !until;
    },
    async send(cmd) {
      session.command(cmd);
      session.events();
      if (back) goBack();
    },
    async restore(index) {
      // The parent area saves the open game first; its save becomes a point in place of the chosen one.
      store('restore');
      if (!record.points[index]) return `no restore point ${index}`;
      record = restorePoint(record, index, whereOf(profile), now());
      profile = deserialize(record.text);
      begin();
      return null;
    },
    points: () => record.points.map(({ day, era, at, before = false }) => ({ day, era, at, before })),
    async reload() {
      session.syncSave();
      // The save keeps the kept entities by chunk: the order of the entities is not part of it.
      const sorted = (w) => JSON.stringify({ ...w, entities: [...w.entities].sort((a, b) => String(a.id).localeCompare(String(b.id))) });
      const before = saveWorld(session.state);
      profile = deserialize(serialize(profile, now()));
      begin();
      const after = saveWorld(session.state);
      return sorted(after) === sorted(before) ? null : 'the loaded world is not the same as the saved world';
    },
  };
  const failures = await playStory(story, io);
  // At the end: the whole profile saves and loads back.
  session.syncSave();
  const again = deserialize(serialize(profile, now()));
  if (JSON.stringify(again.world) !== JSON.stringify(profile.world)) breakLaw('the save of the profile does not load back to the same world');
  for (const [message, step] of broken) failures.push({ step, message: `law: ${message}` });
  if (keepLog && logger.open) logger.endSession(endedBy, profile.world?.map ?? null);
  onEnd?.({ profile, learner, logger, session });
  return failures;
}

export { data };

// The tests of one part of the stories in tests/stories/: the stories in name order, dealt into
// the parts one by one, as cards.
// The pairs of figures that are inside each other now: the hero, Nghé, and the people near the hero (#216).
function insidePairs(session) {
  const S = session.state;
  const hero = getEntity(S, 'hero');
  const figs = S.entities.filter((e) => (e === hero || e.person || e.follow) && e.position && !e.hidden && !e.riding && e.id !== hero.riding && !String(e.id).startsWith('mount:') && sizeOf(e) && Math.hypot(e.position.x - hero.position.x, e.position.z - hero.position.z) <= 7)
    .map((e) => ({ id: e.id, ...e.position, size: sizeOf(e), long: Boolean(e.follow) }));
  const out = [];
  for (const [i, a] of figs.entries()) for (const b of figs.slice(i + 1)) if (insideOf(a, b)) out.push(`${a.id} in ${b.id}`);
  return out;
}
// One second after a box of a talk opens, and then each second to its end, no figure is inside another one. bad gets
// each pair that is.
function watchPairs(session, bad) {
  let open = null;
  session.listen((e) => {
    if (e.type === 'open' && e.screen === 'dialogue') open = { key: e.textKey, at: session.state.tick };
    if (e.type === 'close') open = null;
  });
  const step = session.step;
  session.step = (...a) => {
    const r = step(...a);
    if (open && (session.state.tick - open.at) * STEP >= 1) {
      for (const p of insidePairs(session)) bad.add(`${open.key}: ${p}`);
      open.at = session.state.tick;
    }
    return r;
  };
}

export function storyTests(part, parts) {
  const dir = new URL('./stories/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  for (const [i, f] of files.entries()) {
    if (i % parts !== part) continue;
    const story = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
    test(`story ${story.name}: ${story.about?.en ?? ''}`, async () => {
      const inside = new Set();
      const failures = await runHeadless(story, { onSession: (x) => watchPairs(x, inside) });
      assert.deepEqual(failures.map((f) => `step ${f.step}: ${f.message}`), []);
      assert.deepEqual([...inside], [], 'at each box of a talk, no figure is inside another one (#216)');
    });
  }
}
