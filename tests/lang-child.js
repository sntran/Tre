// A child in the second story, with no screen (#224, #225): the tests and the tools play it with taps only.
import assert from 'node:assert/strict';
import { createSession } from '../src/core/session.js';
import { createTerrain } from '../src/world/terrain.js';
import { langLieu } from '../src/stories/lang-lieu/index.js';
import { storyProfile, storyOnPlane, STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { fingerPull, SCREENS } from '../tools/robot/taps.mjs';
import { matFinger, matPoint, fingerWay, sessionCamera } from '../src/world/hit.js';
import { storyFlags } from './days.js';
import { load, loadGameData } from './helpers.js';

const data = await loadGameData();
const VI = load('i18n/vi.json');
const terrainOf = (map, tiles) => createTerrain(map, data.tiles.types, tiles, data.blocks);

// A tap on the ground, on the way to a person who is still far away.
function ahead(s, id) {
  const p = langLieu.places.find((q) => `npc:${q.id}` === id);
  // A person of the village stands where the days of the village put them.
  const [x, y] = p ? data.world.at(p.map, p.x, p.y) : data.world.at('phu-dong', 11, 27);
  const h = getEntity(s.state, 'hero').position;
  const [dx, dy] = [x - h.x / 2, y - h.z / 2];
  const k = Math.min(1, 14 / Math.hypot(dx, dy));
  return s.targetAt(h.x / 2 + dx * k, h.z / 2 + dy * k);
}

// A child in the days of the village, on the morning of day n. now: the time of the device. gone: days of the device since the last play. The boat starts a new session, as the view does.
export function village({ grade = 2, n = 3, clock = 3 * 1440 + 420, flags = {}, at = ['phu-dong', 11.5, 28], tet = null, gone = 0, learner = () => null, now = 0 } = {}) {
  const days = { day: Math.floor(clock / 1440), n, jobs: ['fisher', 'ferry'], done: [], last: {}, count: {}, gifts: {} };
  const profile = storyProfile(storyOnPlane({ name: 'lang', profile: { name: 'An', lang: 'vi', seed: 7, grade, calling: 'fisher', days, flags: { ...storyFlags(), 'calling.chosen': true, ...flags } }, at, clock, steps: [] }, data.world));
  if (tet) profile.tet = structuredClone(tet);
  profile.updatedAt = now - gone * 24 * 3600 * 1000; // the child was away for so many days of the device
  const g = {
    s: null, heard: [], box: null, profile, lands: 0, data,
    start(...where) {
      g.s = createSession({ data, profile, terrainOf, save: () => g.s.syncSave(), now: () => now, learner });
      g.box = null;
      g.s.start(...where);
      g.run(0.5);
    },
    run(sec, until = () => false) {
      for (let i = 0; i < sec / STEP && !until(); i++) {
        g.s.step();
        for (const e of g.s.events()) {
          g.heard.push(e);
          assert.ok(e.type !== 'open' || e.screen !== 'callout' || e.icon || VI[e.textKey], `a bubble with no text: ${e.textKey}`);
          if (e.type === 'open' && e.screen !== 'callout') g.box = e;
          if (e.type === 'close') g.box = null;
          if (e.type === 'wakeHome') { g.start(null, {}); return until(); }
          if (e.type === 'goLand') { g.lands += 1; g.start(e.to.map, { at: { x: e.to.x, y: e.to.y } }); return true; }
        }
      }
      return until();
    },
    done: (flag) => Boolean(profile.flags[`lang.${flag}`]),
    said: (key) => g.heard.filter((e) => (e.type === 'open' || e.type === 'callout') && e.textKey === key).length,
    // Read what is open: the next line, or a choice.
    read(choose = {}) {
      const e = g.box;
      g.run(0.3);
      if (g.box !== e) return;
      if (e.choices?.length) g.s.command({ type: 'choose', n: choose[e.textKey] ?? 0 });
      else g.s.command({ type: ['say', 'dialogue'].includes(e.screen) ? 'next' : 'closed' });
      g.run(0.3);
    },
    // A tap on a person: the hero walks there, and the button talks.
    meet(id, stop, { choose = {}, sec = 120 } = {}) {
      for (let t = 0; t < sec && !stop(); t += 0.5) {
        if (g.box) { g.read(choose); continue; }
        const a = g.s.action();
        if ((a?.act === 'sleep' || (a?.act === 'talk' && a.target === id)) && !getEntity(g.s.state, 'hero').route) g.s.command({ type: 'hands' });
        else if (!getEntity(g.s.state, 'hero').route) g.s.command({ type: 'tap', target: getEntity(g.s.state, id) ? { person: id } : ahead(g.s, id) });
        g.run(0.5);
      }
      assert.ok(stop(), `${id} ${g.box?.textKey ?? ''} ${JSON.stringify(g.s.action())} ${JSON.stringify(getEntity(g.s.state, 'hero').position)} ${JSON.stringify(getEntity(g.s.state, id)?.position)}`);
    },
    // The hand of the work: a touch on the right thing, and then a touch on its place.
    work(id, stop, { sec = 300 } = {}) {
      for (let t = 0; t < sec && !stop(); t += 0.5) {
        if (g.box) { g.read(); continue; }
        const h = g.s.workState(id) && g.s.workHand();
        if (h?.press) g.s.command({ type: 'hands' });
        // The string of the cut: the finger pulls it over the cake.
        else if (h?.from && h.drop) g.s.command({ type: 'tap', target: fingerPull(g.s, h) ?? { work: 'none', at: { ...h.from }, drop: { ...h.drop } } });
        else if (h) {
          g.s.command({ type: 'tap', target: { work: h.id } });
          g.run(0.2);
          if (h.drop && g.s.workHand()?.chosen) g.s.command({ type: 'hands' });
        }
        g.run(0.5);
      }
      assert.ok(stop(), `${id} ${JSON.stringify(g.s.workState(id))}`);
    },
    // Works that open each other: the child plays each one that sits at the mat, until the flag.
    works(ids, flag) {
      for (let i = 0; i < 40 && !g.done(flag); i++) {
        if (g.box) { g.read(); continue; } // bà asks: go on, or another day
        const id = ids.find((w) => g.s.workState(w)?.sits) ?? ids.at(-1);
        g.work(id, () => g.done(flag) || !g.s.workState(id)?.sits, { sec: 700 });
        g.run(1);
      }
    },
  };
  g.start(null, {});
  return g;
}

// The flags of the story in their order: a child who came so far has them all.
export const FLAGS = Object.freeze(['drum', 'king', 'guest', 'way', 'house', 'rice', 'dream', 'first', 'wrap', 'pot', 'round', 'monkeys', 'slept', 'carry', 'hill', 'choice', 'back', 'given', 'seed', 'eve', 'night', 'end']);
export const flagsTo = (last) => Object.fromEntries(FLAGS.slice(0, FLAGS.indexOf(last) + 1).map((f) => [`lang.${f}`, true]));
// A child who came so far, in the place of the next step.
export function childAfter(last, { grade = 2, tet = null, now = 0 } = {}) {
  const i = FLAGS.indexOf(last);
  const at = i >= FLAGS.indexOf('back') ? ['phu-dong', 12, 29] : i >= FLAGS.indexOf('hill') ? ['nghia-linh', 29, 38] : ['du-lau', 18, 30];
  return village({ grade, n: 4, clock: 4 * 1440 + (i >= FLAGS.indexOf('back') ? 800 : 480), flags: flagsTo(last), at, tet, now });
}
const LIEU = 'npc:lang-lieu';
const HILL = 'npc:lang-lieu-hill';
// One step of the second half: from one flag to the next one, with taps and the button.
const NEXT = {
  dream: (g) => sit(g, LIEU, 'giac-mo', 'dream'),
  first: (g) => sit(g, LIEU, 'banh-dau', 'first'),
  wrap: (g) => sit(g, LIEU, 'goi-banh', 'wrap'),
  pot: (g) => sit(g, LIEU, 'noi-banh', 'pot'),
  round: (g) => sit(g, LIEU, 'gia-banh', 'round'),
  monkeys(g) {
    g.meet(LIEU, () => g.s.raiding(), { sec: 120 });
    // The child looks at which post the monkey is, and presses so many times.
    for (let i = 0; i < 400 && !g.done('monkeys'); i++) {
      if (g.box) { g.read(); continue; }
      const r = getEntity(g.s.state, 'raid')?.raid;
      const foe = r?.enemies.find((e) => !['retreat', 'gone'].includes(e.state));
      const post = foe && r.posts.map((p, n) => [n + 1, Math.abs(p.d - Math.abs(foe.x - r.wall.x))]).sort((a, b) => a[1] - b[1])[0];
      if (post && post[1] < 2.5 && i % 10 === 0) for (let n = 0; n < post[0] * r.per; n++) { g.s.command({ type: 'hands' }); g.run(0.2); }
      g.run(0.5);
    }
  },
  slept: (g) => sit(g, LIEU, 'ngu-lai', 'slept'),
  carry(g) { g.run(8); g.meet(LIEU, () => g.done('carry'), { sec: 120 }); },
  hill: (g) => g.meet('npc:hung-king', () => g.done('hill'), { sec: 400 }),
  choice(g) {
    g.meet('npc:hung-king', () => g.s.workState('dang-banh'), { sec: 120 });
    g.works(['chon-gao', 'goi-banh', 'noi-banh', 'cat-banh', 'dang-banh'], 'choice');
  },
  back: (g) => g.meet(HILL, () => g.done('back'), { sec: 120 }),
  given: (g) => g.meet('npc:grandma', () => g.done('given'), { sec: 200 }),
  seed(g) {
    for (let i = 0; i < 240 && !g.done('seed'); i++) {
      if (g.box) { g.read(); continue; }
      const field = getEntity(g.s.state, 'lang:lua')?.position;
      if (g.s.workState('gieo-thoc')) { g.work('gieo-thoc', () => g.done('seed')); continue; }
      if (g.s.action()?.act === 'sow') g.s.command({ type: 'hands' });
      else if (field && !getEntity(g.s.state, 'hero').route) g.s.command({ type: 'tap', target: g.s.targetAt(field.x / 2, field.z / 2) });
      g.run(0.5);
    }
  },
  eve: (g) => home(g, 'eve'),
  night: (g) => home(g, 'night'),
  end: (g) => home(g, 'end'),
};
// One part of Tết at home: the evening, the night, or the morning.
function home(g, flag) {
  if (!g.s.workState('tet')) g.meet('npc:grandma', () => g.s.workState('tet'), { sec: 200 });
  g.works(['goi-banh', 'noi-banh', 'cat-banh', 'tet'], flag);
}
function sit(g, who, work, flag) {
  g.meet(who, () => g.s.workState(work), { sec: 200 });
  g.work(work, () => g.done(flag), { sec: 700 });
}
// Play from where the child is to the flag `last`.
export function playTo(g, last) {
  for (const f of FLAGS.slice(FLAGS.indexOf('dream'), FLAGS.indexOf(last) + 1)) {
    if (g.done(f)) continue;
    NEXT[f](g);
    assert.ok(g.done(f), `the step ${f}: ${g.box?.textKey ?? ''} ${JSON.stringify(g.s.action())}`);
  }
  return g;
}

// A finger goes along furrow r of the seed bed, on the furrow that one sees in the picture. off: so many pixels beside it.
export function alongFurrow(g, r, { size = SCREENS[0], off = [0, 0], quick = false } = {}) {
  const cam = sessionCamera(g.s, { az: g.s.viewAngle(), ...size });
  const spots = g.s.workTargets();
  const px = (id) => { const { at } = spots.find((t) => t.id === id); const p = cam.project(at.x / 2, at.y / 2, at.z / 2); return { x: p.x + off[0], y: p.y + off[1] }; };
  const [a, b] = [px(`p${r}0`), px(`p${r}2`)];
  const { pull } = matFinger(a, cam, spots, null);
  assert.ok(pull, 'the finger takes the furrow');
  // quick: the screen sends only the first and the last place.
  const way = quick ? [a, ...fingerWay(a, b)] : Array.from({ length: 13 }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / 12, y: a.y + ((b.y - a.y) * k) / 12 }));
  for (const q of way) { g.s.workPull(pull, matPoint(q, cam, spots[0].floor)); if (!quick) g.run(0.05); }
  g.s.workPull(pull, null);
}
