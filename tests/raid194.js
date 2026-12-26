// The measure of the counts of a raid (#194), for tests/raid194*.test.js.
// A right count always hits (#194). The measure: at a random moment of a raid, a child counts the post
// nearest to an enemy, and presses that many times: a fast child at once, and a slow child after a look of
// LOOK seconds (the enemy can walk past the middle to the next post in that time).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHeadless } from './story-run.js';
import { load } from './helpers.js';
import { ioOf } from './era.js';
import { playStory, STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { along, postOf } from '../src/core/world/raids.js';
import { createRng } from '../src/core/rng.js';

const ALL = ['sling', 'gate', 'traps', 'helpers', 'nghe', 'water', 'fire', 'lightning'];
// A raid that runs: name (a story), grade, seed, and later (true: each tool was used before; false:
// the first raids of the slingshot and the traps).
export async function raidAt(name, { grade, seed, later }) {
  const raw = load(`tests/stories/${name}.json`);
  const flags = Object.fromEntries(Object.entries(raw.profile.flags).filter(([k]) => !k.startsWith('raid.used.')));
  for (const t of ALL) flags[`raid.used.${t}`] = later ? 6 : 1;
  let session = null;
  const lines = [];
  await runHeadless({ ...raw, profile: { ...raw.profile, grade, seed, flags }, steps: [raw.steps[0], { until: { event: 'open', with: { screen: 'say' }, timeout: 30 } }, { read: true }] }, { onSession: (x) => {
    session = x;
    x.listen((e) => { if (e.type === 'open' && e.textKey) lines.push(e); });
  } });
  const io = ioOf(() => session);
  const raid = () => getEntity(session.state, 'raid')?.raid ?? null;
  const events = [];
  session.listen((e) => events.push(e));
  const run = (sec, until = () => false) => {
    for (let i = 0; i < sec / STEP && !until(); i++) {
      if (session.screen) session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'closed' });
      session.step();
      session.events();
    }
  };
  const press = () => session.command({ type: 'hands', id: session.action()?.id });
  // The trap that the villager asks for: from the pile to its post, with the presses of a count.
  const trap = async () => {
    const r = raid();
    if (!r || r.trapPost === null || r.trapDone) return;
    await playStory({ name: 'trap', steps: [{ press: { item: 'trap' } }, { wait: 1 }] }, io);
    const n = r.posts.findIndex((q) => q.d === r.trapPost) + 1;
    for (let i = 0; i < n; i++) {
      press();
      run(0.6);
    }
    run(8, () => r.trapDone);
  };
  return { session, raid, events, lines, run, press, trap };
}

const onRoad = (r) => r.enemies.filter((e) => ['walk', 'wait', 'back', 'sit'].includes(e.state));

// The hits of `counts` right counts at one pace, over as many raids as they need.
const LOOK = Number(process.env.RAID_LOOK ?? 1.5); // seconds from the look of a slow child to the first press
async function measure(name, { grade, later, pace, look, counts }) {
  let hits = 0;
  let tries = 0;
  const missed = [];
  for (let seed = 1; tries < counts; seed++) {
    const h = await raidAt(name, { grade, seed, later });
    const rng = createRng(seed * 31 + grade);
    await h.trap();
    for (let k = 0; k < 40 && tries < counts; k++) {
      const r = h.raid();
      if (!r || r.result || r.bamboo) break;
      h.run(0.3 + rng.next() * 4);
      h.run(40, () => !h.raid() || r.result || r.bamboo || (h.session.action()?.act === 'sling' && onRoad(r).length > 0 && !r.stones.length && r.reload <= 0 && !r.demo && !r.hold));
      if (!h.raid() || r.result || r.bamboo || !onRoad(r).length) break;
      const foe = onRoad(r).sort((a, b) => along(r, a) - along(r, b))[0];
      const n = r.posts.findIndex((q) => q.d === postOf(r, foe)) + 1;
      const where = along(r, foe).toFixed(1);
      const from = h.events.length;
      h.run(look);
      for (let i = 0; i < n; i++) {
        h.press();
        h.run(pace);
      }
      const landed = () => h.events.slice(from).find((e) => e.type === 'land' && !e.demo);
      h.run(8, () => Boolean(landed()));
      tries += 1;
      if (landed()?.hit) hits += 1;
      else missed.push(`${name} grade ${grade} seed ${seed}: ${n} for ${foe.id} at ${where} (${foe.state}), ${JSON.stringify(landed() ?? null)}`);
    }
  }
  return { hits, tries, missed };
}

const COUNTS = Number(process.env.RAID_COUNTS ?? 50);
export function measureTest(name) {
  test(`${name}: the nearest post at the look of the child hits at least 97 of 100 counts, at K to grade 3, in the first and the later raids, at a fast and a slow pace`, async () => {
    for (const grade of [0, 1, 2, 3]) {
      const row = { hits: 0, tries: 0, missed: [] };
      for (const later of [false, true]) {
        for (const [pace, look] of [[0.3, 0], [1.2, LOOK]]) {
          const m = await measure(name, { grade, later, pace, look, counts: COUNTS });
          if (process.env.RAID_COUNTS) console.log(`${name} grade ${grade} ${later ? 'later' : 'first'} ${pace}: ${m.hits}/${m.tries}`);
          row.hits += m.hits;
          row.tries += m.tries;
          row.missed.push(...m.missed);
        }
      }
      assert.ok(row.tries >= 4 * COUNTS && row.hits / row.tries >= 0.97, `grade ${grade}: ${row.hits}/${row.tries}\n${row.missed.join('\n')}`);
    }
  });
}
