// The second story (#224): from the drum to the chosen sack, with taps only, and home again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../src/core/session.js';
import { createTerrain } from '../src/world/terrain.js';
import { STORIES, storyTalks, joinStories } from '../src/stories/index.js';
import { langLieu } from '../src/stories/lang-lieu/index.js';
import { WAY, LAND } from '../src/stories/lang-lieu/data.js';
import { createVoyage, pointOn, SAIL, HOLD } from '../src/core/voyage.js';
import { roundOf, moreOf, piecesOf } from '../src/stories/lang-lieu/chon-gao/rules.js';
import { storyProfile, storyOnPlane, STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { createRng } from '../src/core/rng.js';
import { WAYS, playHand } from '../tools/robot/hand.mjs';
import { runHeadless } from './story-run.js';
import { storyFlags } from './days.js';
import { loadGameData, load } from './helpers.js';

const data = await loadGameData();
const vi = load('i18n/vi.json');
const en = load('i18n/en.json');
const terrainOf = (map, tiles) => createTerrain(map, data.tiles.types, tiles, data.blocks);

// A tap on the ground, on the way to a person who is still far away.
function ahead(s, id) {
  const p = langLieu.places.find((q) => `npc:${q.id}` === id);
  const [x, y] = data.world.at(p.map, p.x, p.y);
  const h = getEntity(s.state, 'hero').position;
  const [dx, dy] = [x - h.x / 2, y - h.z / 2];
  const k = Math.min(1, 14 / Math.hypot(dx, dy));
  return s.targetAt(h.x / 2 + dx * k, h.z / 2 + dy * k);
}

// A child in the days of the village, on the morning of day n. The boat starts a new session, as the view does.
export function village({ grade = 2, n = 3, clock = 3 * 1440 + 420, flags = {}, at = ['phu-dong', 11.5, 28] } = {}) {
  const days = { day: Math.floor(clock / 1440), n, jobs: ['fisher', 'ferry'], done: [], last: {}, count: {}, gifts: {} };
  const profile = storyProfile(storyOnPlane({ name: 'lang', profile: { name: 'An', lang: 'vi', seed: 7, grade, calling: 'fisher', days, flags: { ...storyFlags(), 'calling.chosen': true, ...flags } }, at, clock, steps: [] }, data.world));
  const g = {
    s: null, heard: [], box: null, profile, lands: 0,
    start(...where) {
      g.s = createSession({ data, profile, terrainOf, save: () => g.s.syncSave(), now: () => 0 });
      g.box = null;
      g.s.start(...where);
      g.run(0.5);
    },
    run(sec, until = () => false) {
      for (let i = 0; i < sec / STEP && !until(); i++) {
        g.s.step();
        for (const e of g.s.events()) {
          g.heard.push(e);
          if (e.type === 'open' && e.screen !== 'callout') g.box = e;
          if (e.type === 'close') g.box = null;
          if (e.type === 'wakeHome') { g.start(null, {}); return until(); }
          if (e.type === 'goLand') { g.lands += 1; g.start(e.to.map, { at: { x: e.to.x, y: e.to.y } }); return true; }
        }
      }
      return until();
    },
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
        else if (h) {
          g.s.command({ type: 'tap', target: { work: h.id } });
          g.run(0.2);
          if (h.drop && g.s.workHand()?.chosen) g.s.command({ type: 'hands' });
        }
        g.run(0.5);
      }
      assert.ok(stop(), `${id} ${JSON.stringify(g.s.workState(id))}`);
    },
  };
  g.start(null, {});
  return g;
}

// The visit of the practice link: { s, heard (the keys of the lines), run }.
async function practice(grade) {
  const g = { s: null, heard: [], run(sec) { for (let i = 0; i < sec / STEP; i++) { g.s.step(); for (const e of g.s.events()) if (e.type === 'open') g.heard.push(e.textKey); } } };
  await runHeadless({ name: 'chon-gao', profile: { name: 'An', lang: 'vi', seed: 7, grade, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: 'chon-gao', steps: [] }, { onSession: (x) => { g.s = x; } });
  g.run(1);
  return g;
}

test('one play of grade 2 from the drum to the chosen sack, and home with the boat', () => {
  const g = village();
  assert.ok(g.run(60, () => g.said('lang.drum') > 0), 'the drum calls on the third day');
  g.meet('npc:messenger', () => g.profile.flags['lang.king']);
  assert.ok(g.said('dlg.lang.king.n2') && g.said('dlg.lang.king.n3'));
  // The evening: bà offers the supper, and the guest comes.
  g.s.state.clock.minutes = Math.floor(g.s.state.clock.minutes / 1440) * 1440 + 1110;
  g.meet('npc:grandma', () => g.s.workState('lang-khach'));
  g.work('lang-khach', () => g.profile.flags['lang.guest']);
  for (const k of ['name', 'king', 'brothers', 'only', 'taro', 'ask', 'yes']) assert.ok(g.said(`lang.guest.${k}`), k);
  assert.ok(g.s.state.clock.minutes % 1440 < 480 && Math.floor(g.s.state.clock.minutes / 1440) === 4, 'the next morning');
  // The boat.
  g.meet('npc:lang-lieu-boat', () => g.lands === 1, { sec: 200 });
  assert.equal(g.profile.away, LAND);
  assert.ok(g.heard.some((e) => e.type === 'open' && e.screen === 'voyage'), 'the boat on the map');
  // His house, and the choice of the rice.
  g.meet('npc:lang-lieu', () => g.s.workState('chon-gao'), { sec: 200 });
  g.work('chon-gao', () => g.profile.flags['lang.rice']);
  // The way home is open.
  g.meet('npc:boatman-lieu', () => g.lands === 2, { sec: 200 });
  assert.ok(!g.profile.away && g.profile.flags['lang.home']);
});

test('the boat takes the child home at any time, and the days of the village go on there', () => {
  const g = village({ n: 4, clock: 4 * 1440 + 430, flags: { 'lang.drum': true, 'lang.king': true, 'lang.guest': true } });
  const jobs = [...g.profile.days.jobs];
  g.meet('npc:lang-lieu-boat', () => g.lands === 1);
  assert.equal(g.profile.away, LAND);
  // A child who closes the game here comes back here.
  g.run(3);
  g.s.syncSave();
  const was = { ...getEntity(g.s.state, 'hero').position };
  g.start(null, {});
  const now = getEntity(g.s.state, 'hero').position;
  assert.ok(g.profile.away === LAND && Math.hypot(now.x - was.x, now.z - was.z) < 6, 'the save keeps the land');
  // No job of the day, no drum, and no supper of bà in the other land.
  g.run(5);
  assert.ok(!g.s.state.entities.some((e) => /^(gift|home):/.test(e.id)));
  g.meet('npc:boatman-lieu', () => g.lands === 2);
  assert.ok(!g.profile.away && !g.profile.flags['lang.home'], 'the story waits for the rice');
  assert.deepEqual(g.profile.days.jobs, jobs);
  // The boat is there again, and his house waits.
  g.meet('npc:boatman', () => g.lands === 3, { sec: 90 });
  g.meet('npc:lang-lieu', () => g.s.workState('chon-gao'));
});

test('the drum of the story waits for the third day, for the first story, and for the end of the first word of the king', () => {
  const early = village({ n: 2, clock: 2 * 1440 + 420 });
  assert.ok(!early.run(40, () => early.said('lang.drum') > 0));
  // With no word of the king the evening is the evening of bà.
  const g = village({ n: 3, clock: 3 * 1440 + 1110, flags: { 'lang.drum': true } });
  g.meet('npc:grandma', () => g.s.legend()?.id === 'dinner');
  assert.equal(g.s.workState('lang-khach'), null);
});

test('the evening guest: a finger gives each bowl to the person that the child chooses', () => {
  const g = village({ n: 3, clock: 3 * 1440 + 1110, flags: { 'lang.drum': true, 'lang.king': true } });
  g.meet('npc:grandma', () => g.s.workState('lang-khach'));
  g.work('lang-khach', () => g.s.workState('lang-khach')?.key === 'rice');
  const bowl = (i) => getEntity(g.s.state, `lang-khach:bowl${i}`).position;
  const ba = getEntity(g.s.state, 'npc:grandma').position;
  const pull = (i, to) => { g.s.command({ type: 'tap', target: { work: `bowl${i}`, at: { ...bowl(i) }, drop: { x: to.x, z: to.z } } }); g.run(0.8); };
  pull(1, ba);
  assert.ok(Math.hypot(bowl(1).x - ba.x, bowl(1).z - ba.z) < 3.4, 'the bowl is by bà');
  assert.equal(g.s.workState('lang-khach').given, 1);
});

test('the grains of the sacks: no two rows are the same, a half grain only from grade 4, and one grain is five, ten, or twenty', () => {
  for (let grade = 0; grade <= 5; grade++) for (let seed = 1; seed <= 40; seed++) {
    const r = roundOf(grade, createRng(seed));
    const cells = r.sacks.map((s) => s.cells);
    assert.equal(r.sacks.length, grade < 2 ? 2 : 3);
    assert.equal(new Set(cells).size, cells.length, `${grade} ${seed}: ${cells}`);
    assert.ok(cells.every((c) => c >= 3 && c <= 9), `${grade} ${seed}: ${cells}`);
    assert.equal(r.scale, [1, 1, 1, 5, 10, 20][grade]);
    if (grade < 4) assert.ok(cells.every(Number.isInteger));
    assert.ok(cells.every((c) => Number.isInteger(c * 2)) && r.sacks.every((s) => Number.isInteger(s.good) && s.good <= 200));
    // "How many more" is a whole number of grains, and the bowl holds them.
    if (grade) assert.ok(Number.isInteger(moreOf(r)) && moreOf(r) >= 2 && moreOf(r) <= 5, `${grade} ${seed}: ${cells}`);
    assert.equal(r.best, cells.indexOf(Math.max(...cells)));
    assert.equal(r.parts.at(-1).kind, 'choose');
    assert.ok(cells.every((c) => piecesOf(c).reduce((a, b) => a + b, 0) === c));
  }
});

for (const way of WAYS) {
  test(`chon-gao, the hand that knows (${way}): right at the first try at each grade, and the child never stands up`, async () => {
    for (const grade of [0, 1, 2, 3, 4, 5]) {
      const r = await playHand('chon-gao', grade, { way });
      const where = `${way} grade ${grade}`;
      assert.ok(r.done, `${where}: ${JSON.stringify(r.parts)}`);
      assert.equal(r.stood, 0, where);
      assert.ok(r.skills.length >= (grade ? 2 : 1) && r.skills.every((e) => e.solved && e.first), where);
      assert.deepEqual(r.blind, [], `${where}: a line points at nothing`);
      assert.ok(r.seconds < 90, `${where}: ${r.seconds} s`);
    }
  });
}
test('chon-gao, two wrong tries in each part: a kind line, a red circle, a cake that falls apart, and a new choice', async () => {
  const lines = new Set();
  for (const grade of [0, 1, 2, 3, 4, 5]) {
    const r = await playHand('chon-gao', grade, { wrong: 2 });
    assert.ok(r.done, `grade ${grade}`);
    assert.deepEqual(r.blind, [], `grade ${grade}`);
    assert.ok(r.skills.some((e) => !e.first || !e.solved), `grade ${grade}: a wrong try is in the log`);
    for (const k of r.lines) lines.add(k);
  }
  for (const k of ['sort.broken', 'lay.short', 'more.short', 'choose.bad', 'choose.again', 'choose.good']) assert.ok(lines.has(`lang.rice.${k}`), k);
});

test('a press alone never chooses the sack, and never names the answer', async () => {
  for (const grade of [0, 2, 4]) {
    const g = await practice(grade);
    let t = 0;
    for (; t < 400 && g.s.workState('chon-gao')?.key !== 'choose'; t++) { const h = g.s.workHand(); if (h && !h.press) { g.s.command({ type: 'tap', target: { work: h.id } }); } g.s.command({ type: 'hands' }); g.run(0.4); }
    const { best, fails } = g.s.workState('chon-gao');
    g.run(1);
    g.s.command({ type: 'hands' });
    g.run(1);
    assert.equal(g.s.workState('chon-gao').made, null, `grade ${grade}: a press chose sack ${best} (${fails})`);
    assert.ok(g.heard.includes('lang.rice.choose.touch'));
  }
});

test('the boat on the map: it stops at each event until the voice ends, a tap goes on, and it comes to the end', () => {
  const line = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 4 }];
  assert.deepEqual([pointOn(line, 0).x, pointOn(line, 1).y], [0, 4]);
  assert.ok(Math.abs(pointOn(line, 0.5).y - 0.5) < 1e-9);
  for (const way of Object.values(WAY)) {
    assert.ok(way.events.every((e) => vi[e.key] && en[e.key] && e.at > 0 && e.at < 1));
    assert.ok(data.routes.routes.some((r) => r.mode === 'river' && [r.from, r.to].sort().join() === [way.from, way.to].sort().join()));
    const v = createVoyage(way);
    const seen = [];
    let t = 0;
    for (; t < 200 && !v.state().done; t += 0.1) { const { event } = v.step(0.1, false); if (event && seen.at(-1) !== event) seen.push(event); }
    assert.deepEqual(seen.map((e) => e.key), way.events.map((e) => e.key));
    assert.ok(t <= SAIL + way.events.length * (HOLD + 0.3) + 0.5, `${t} seconds`);
    // The voice is still at it: the boat waits. A tap goes on.
    const w = createVoyage(way);
    for (let i = 0; i < 600; i++) w.step(0.1, true);
    assert.equal(w.state().event.key, way.events[0].key);
    w.tap();
    assert.ok(w.step(0.1).k > way.events[0].at - 1e-9 && !w.state().event);
  }
});

test('each story has its parts, and a save of the first story goes on in the days', () => {
  assert.deepEqual(STORIES.map((s) => s.id), ['giong', 'lang-lieu']);
  const talks = new Set([...data.dialogues.keys()]);
  for (const s of STORIES) {
    for (const [id, p] of Object.entries(s.people ?? {})) for (const r of p.talk ?? []) assert.ok(talks.has(r.dialogue), `${id}: ${r.dialogue}`);
    for (const d of s.dialogues ?? []) for (const n of Object.values(d.nodes)) for (const k of [n.textKey, `npc.${n.speaker}.name`, ...(n.choices ?? []).map((c) => c.textKey)]) assert.ok(vi[k] && en[k], `${d.id}: ${k}`);
    for (const q of s.quests ?? []) for (const st of q.steps) assert.ok(vi[st.goalKey] && data.npcs.npcs[st.target], st.id);
    for (const p of [...s.places ?? [], ...s.things ?? []]) assert.ok(data.world.at(p.map, p.x, p.y), p.id);
  }
  assert.equal(storyTalks().length, STORIES.flatMap((s) => s.dialogues ?? []).length);
  // The person of an old story keeps the old talks after the new ones.
  const npcs = { npcs: { messenger: { when: { flags: ['a'] }, talk: [{ dialogue: 'old' }] } } };
  joinStories({ npcs, maps: new Map(), quests: { quests: [] } });
  assert.deepEqual(npcs.npcs.messenger.when.any[0], { flags: ['a'] });
  assert.equal(npcs.npcs.messenger.talk.at(-1).dialogue, 'old');
});
