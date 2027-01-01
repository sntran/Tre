// A new story leaves the old places alone (#233). In each step of the second and of each later story, nothing and nobody
// of it stands in a place where a child works in another story, or covers it in one of the four turns of the camera. The
// camera has no perspective, so what covers a place on a phone covers it on a tablet too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STORIES } from '../src/stories/index.js';
import { isPresent } from '../src/core/game.js';
import { getEntity, query } from '../src/core/world/state.js';
import { STEP } from '../src/core/story.js';
import { seeThrough, FIGURES } from '../src/core/world/sight.js';
import { VIEW } from '../src/world/view.js';
import { nearSlot, evenSlots, tightSlot, stakeResult } from '../src/core/world/trials.js';
import { storyFlags } from './days.js';
import { createRng } from '../src/core/rng.js';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const vi = read('i18n/vi.json');
const FAR = 10; // cells: the landing of a story from each old work
const IN = 3; // cells: a thing in a place
const MAP = 'phu-dong';
const TURNS = [0, 1, 2, 3].map((k) => Math.PI / 4 + (k * Math.PI) / 2);
// The size of a thing that is not a person: a boat is long and low.
const SIZES = { ferry: { r: 2.5, h: 1.6 } };
const LOW = { r: 0.6, h: 0.5 }; // seedlings, and a strip of sand

// Each place of the village where a child works, in cells of its frame: the posts, the rings, the targets, the piles, and the
// guests of the trials, the raids, the riddles, the small events, and the practices.
function workPlaces() {
  const out = [];
  const add = (id, x, y) => out.push({ id, x, y });
  const { layers, npcs } = read(`data/maps/${MAP}.json`);
  for (const [id, p] of Object.entries(layers.places)) add(`place ${id}`, p.x, p.y);
  const row = layers.places['fisher-line'];
  for (let k = 0; k <= 12; k++) add(`post ${k} of the fence`, row.x + k, row.y);
  for (const r of [...layers.zones, ...layers.triggers.filter((t) => t.action?.pickup || /^ore/.test(t.id))]) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) add(`zone ${r.id}`, r.x + r.w * i, r.y + r.h * j);
  for (const [kind, list] of Object.entries(layers.spots)) for (const [x, y] of list) add(`event ${kind}`, x, y);
  for (const n of npcs) add(`person ${n.id}`, n.x, n.y);
  const { raids, posts } = read('data/raids.json');
  for (const [id, r] of Object.entries(raids)) {
    if (r.map !== MAP || !r.wall) continue;
    add(`raid ${id}`, ...r.wall);
    for (const d of posts) add(`raid ${id}, post ${d}`, r.wall[0] + (r.dir[0] * d) / 2, r.wall[1] + (r.dir[1] * d) / 2);
  }
  const { ferry } = read('data/world/puzzles.json');
  const boat = layers.objects.find((o) => o.id === ferry.anchor);
  for (const k of ['a', 'b', 'landA', 'landB', 'at']) add(`ferry ${k}`, boat.x + ferry[k][0], boat.y + ferry[k][1]);
  for (const a of read('data/world/practice.json').activities) if (a.at?.[0] === MAP) add(`practice ${a.id}`, a.at[1], a.at[2]);
  return out;
}
// The flags of a child at each step of a story, one after the other.
function steps(story) {
  const flags = Object.fromEntries(STORIES[0].over ? [['chapter1.end', true], ['calling.chosen', true]] : []);
  const out = [];
  for (const q of story.quests) for (const s of q.steps) {
    for (const f of q.when?.flags ?? []) flags[f] = true;
    out.push({ id: `${q.id}/${s.id}`, flags: { ...flags } });
    for (const f of s.done?.flags ?? []) flags[f] = true;
  }
  return [...out, { id: 'over', flags: { ...flags } }];
}

test('in each step of a later story, nothing of it stands in or covers a place of another story', () => {
  const places = workPlaces();
  assert.ok(places.length > 60, `${places.length} places`);
  let seen = 0;
  for (const story of STORIES.slice(1)) for (const step of steps(story)) {
    const profile = { flags: step.flags, world: { place: { map: 'giong' } } };
    const there = [
      ...story.places.filter((p) => p.map === MAP && isPresent(story.people[p.id] ?? {}, { ...profile, flags: step.flags })).map((p) => ({ id: p.id, x: p.x, y: p.y, size: FIGURES.person })),
      ...story.things.filter((t) => t.map === MAP && isPresent(t, profile)).map((t) => ({ id: t.id, x: t.x, y: t.y, size: SIZES[t.look] ?? LOW })),
    ];
    for (const e of there) {
      seen += 1;
      const near = places.map((p) => ({ ...p, d: Math.hypot(p.x - e.x, p.y - e.y) })).sort((a, b) => a.d - b.d)[0];
      assert.ok(near.d >= (e.size === LOW ? IN : FAR), `${step.id}: ${e.id} is ${near.d.toFixed(1)} cells from ${near.id}`);
      for (const az of TURNS) {
        const hid = places.filter((p) => seeThrough([{ id: e.id, position: { x: e.x * 2, y: 0, z: e.y * 2 }, size: e.size }], [{ x: p.x * 2, y: 0, z: p.y * 2 }], az, VIEW.elevation).size);
        assert.deepEqual(hid.map((p) => p.id), [], `${step.id}: ${e.id} covers a place`);
      }
    }
  }
  assert.ok(seen > 20, 'the people and the things of the steps');
});

const start = async (o) => {
  let session = null;
  const said = [];
  const failures = await runHeadless({ name: 'clear', profile: { name: 'An', lang: 'vi', seed: 7, grade: 2, ...o.profile, flags: { 'intro.seen': true, 'prologue.started': true, ...o.flags } }, clock: o.clock ?? 540, ...(o.practice ? { practice: o.practice } : { at: o.at }), steps: [{ wait: 1 }] }, { onSession: (s) => { session = s; s.listen((e) => e.type === 'open' && said.push(e)); } });
  assert.deepEqual(failures, []);
  return { session, said, run: (sec, until = () => false) => { for (let i = 0; i < sec / STEP; i++) { if (session.screen && i % 15 === 0) session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'close' }); session.step(); session.events(); if (until()) return true; } return false; } };
};

test('Sóng swims around the boat of the story, and never through it', async () => {
  const flags = { ...storyFlags(), 'river.calmed': true, 'calling.chosen': true, 'lang.drum': true, 'lang.king': true, 'lang.guest': true };
  for (const x of [66, 72, 78]) {
    const { session, run } = await start({ at: [MAP, x, 64], flags });
    const boat = getEntity(session.state, 'lang:boat').position;
    assert.ok(boat, 'the boat is there');
    let met = false;
    run(90, () => {
      const s = getEntity(session.state, 'friend:song')?.position;
      if (!s) return false;
      met = true;
      // The boat lies along x: 10 half blocks long, and 4 wide.
      assert.ok(Math.abs(s.x - boat.x) > 6.4 || Math.abs(s.z - boat.z) > 3.4, `Sóng at ${(s.x - boat.x).toFixed(1)}, ${(s.z - boat.z).toFixed(1)} from the boat`);
      return false;
    });
    assert.ok(met, `Sóng comes at ${x}`);
  }
});

test('a post beside the right place goes to the right place, and each other post stays where the child chose it', () => {
  // The space is 4, and the row is 16 long.
  for (const [row, at, want] of [[[4], 7, 8], [[4], 9, 8], [[4], 8, 8], [[4], 11, 11], [[4, 8, 12], 15, 16], [[4, 10], 6, 7], [[4, 10], 8, 7], [[4], 3, 3], [[4], 1, 1]]) assert.equal(nearSlot([0, ...row], at, 4, 16), want, `row ${row}, post at ${at}`);
  // A child who only presses stands at the last post: the next point is still too near.
  for (const space of [3, 4]) assert.ok(tightSlot([0, space], nearSlot([0, space], space + 1, space, space * 4), space, space * 4), 'a press alone does not show the space');
});

test('the row that the fisher praises has equal gaps for the eye, and the try of the child stays what it was', async () => {
  for (const [length, space] of [[16, 4], [18, 3], [15, 3]]) for (let seed = 1; seed < 30; seed++) {
    const rng = createRng(seed);
    const row = [0, space];
    while (row.at(-1) < length) row.push(Math.min(length, row.at(-1) + rng.int(Math.ceil(space / 2), space)));
    const even = [...evenSlots(row, length).values()];
    const gaps = even.slice(1).map((x, i) => x - even[i]);
    assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.05 && stakeResult(even, length, space).solved, `${row} -> ${even}`);
  }
  const { session, said, run } = await start({ practice: 'cam-coc' });
  const line = getEntity(session.state, 'zone:line').zone;
  const posts = () => query(session.state, 'item').filter((e) => e.item.zone === 'line').sort((a, b) => a.item.slot - b.item.slot);
  const proto = posts()[0];
  // A row with unequal gaps, as a child made it: none is too wide.
  let at = posts().at(-1).item.slot;
  for (let i = 0; at < line.length; i++) {
    at = Math.min(line.length, at + (i % 2 ? line.space - 1 : line.space));
    session.state.entities.push({ ...proto, id: `stake:fisher:t${i}`, item: { ...proto.item, slot: at, set: false }, position: { ...proto.position, x: line.x + at } });
  }
  getEntity(session.state, 'zone:trial-fisher').zone.tide.started = true;
  assert.ok(run(30, () => said.some((e) => e.textKey === 'fisher.full')), said.map((e) => e.textKey).join(', '));
  run(1.5);
  const seen = posts().map((e) => e.position.x - line.x);
  const gaps = seen.slice(1).map((x, i) => x - seen[i]);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.1, `the posts in the picture: ${seen.map((x) => x.toFixed(2))}`);
  for (const e of posts()) assert.ok(Math.abs(e.item.slot - (e.position.x - line.x)) < 0.05, 'the post stands where the state has it');
});

test('a gap that is too wide: the fisher walks to it, the gap blinks, a small fish swims through, and nobody covers it', async () => {
  const { session, said, run } = await start({ practice: 'cam-coc' });
  const line = getEntity(session.state, 'zone:line').zone;
  const row = query(session.state, 'item').filter((e) => e.item.zone === 'line');
  for (let at = line.length, i = 0; at > line.space * 3; at -= line.space, i++) session.state.entities.push({ ...row[0], id: `stake:fisher:t${i}`, item: { ...row[0].item, slot: at, set: false }, position: { ...row[0].position, x: line.x + at } });
  getEntity(session.state, 'zone:trial-fisher').zone.tide.started = true;
  assert.ok(run(30, () => said.some((e) => e.textKey === 'mentor.fisher.wide')), said.map((e) => e.textKey).join(', '));
  const frame = getEntity(session.state, 'why:fisher:wide');
  const n = Number(/gap-frame-(\d+)/.exec(frame.look)[1]);
  const mid = { x: frame.position.x + n / 2, z: line.z };
  const fisher = getEntity(session.state, 'npc:fisher');
  assert.ok(Math.hypot(fisher.position.x - mid.x, fisher.position.z - mid.z) < 6, 'he stands at the gap when he says it');
  assert.ok(Math.hypot(fisher.gesture.x - mid.x, fisher.gesture.z - mid.z) < 0.5, 'and points at it');
  assert.ok(session.work().points.some((p) => Math.hypot(p.x - frame.position.x, p.z - frame.position.z) < 0.1), 'the picture holds the gap');
  const looks = new Set();
  const fish = [];
  run(3, () => { looks.add(getEntity(session.state, 'why:fisher:wide').look); const f = getEntity(session.state, 'fish:gap'); if (f) fish.push(f.position.z - line.z); return false; });
  assert.equal(looks.size, 2, 'the gap blinks');
  assert.ok(Math.min(...fish) < -1 && Math.max(...fish) > 2, 'the fish swims from the trap to the river');
  const people = query(session.state, 'person', 'position').filter((e) => !e.hidden).map((e) => ({ id: e.id, position: e.position, size: FIGURES.person }));
  assert.deepEqual([...seeThrough(people, [{ ...mid, y: frame.position.y }], Math.PI / 4, VIEW.elevation)], [], 'nobody covers the gap');
});

test('while a story waits, bà names only it, and its face is the large one', async () => {
  const flags = { ...storyFlags(), 'calling.chosen': true, 'lang.drum': true, 'lang.king': true, 'lang.guest': true };
  const { session, said, run } = await start({ at: [MAP, 11.5, 28], clock: 5 * 1440 + 400, profile: { calling: 'fisher', days: { n: 4, day: 4, jobs: ['healer', 'smith'], done: [], last: {}, count: {}, gifts: {} } }, flags });
  assert.ok(run(20, () => said.some((e) => e.textKey === 'lang.wait.boat')), said.map((e) => e.textKey).join(', '));
  assert.ok(!said.some((e) => /^day\.(morning|today)/.test(e.textKey ?? '')), 'nobody else calls');
  assert.equal(said.find((e) => e.textKey === 'lang.wait.boat').speaker, 'grandma');
  assert.equal(vi['lang.wait.boat'], 'Chàng Liêu đang đợi cháu ở bến sông đấy.');
  const { storyStars } = await import('../src/core/stars.js');
  const { data } = await import('./story-run.js');
  const stars = storyStars({ data, profile: session.profile, state: session.state, session, mapData: session.map, groundY: () => 0, top: (id) => (getEntity(session.state, id) ? 3 : null) });
  assert.ok(stars.length > 1, 'the jobs of the day keep their faces');
  assert.ok(stars[0].big && stars[0].who === 'lang-lieu-boat', JSON.stringify(stars[0]));
  assert.ok(stars.slice(1).every((m) => m.small && !m.big), 'the faces far away are small');
});
