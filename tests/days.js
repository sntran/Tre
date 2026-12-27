// The save of a child at the morning after the story of Thánh Gióng (#205), at the row of the five
// helpers, and a play of the days after it.
import { runHeadless } from './story-run.js';
import { serialize } from '../src/core/save.js';
import { playEra } from './era.js';
import { load } from './helpers.js';

// Each flag that the story sets, but the choice of the helper.
export function storyFlags() {
  const flags = { 'chapter1.end': true, 'intro.seen': true };
  for (const q of load('data/quests.json').quests) {
    for (const s of q.steps) for (const f of [...(s.done?.flags ?? []), ...(s.progress ?? [])]) flags[f] = true;
  }
  delete flags['calling.chosen'];
  return flags;
}

export async function morningAfter({ grade, seed = 7, name = 'An' }) {
  let session = null;
  await runHeadless({ name: 'morning-after', profile: { name, grade, lang: 'vi', seed, flags: storyFlags() }, clock: 9 * 1440 + 420, at: ['phu-dong', 50, 27], steps: [] }, { onSession: (s) => { session = s; } });
  session.profile.hero.band = true;
  session.syncSave();
  return serialize(session.profile, 0);
}

export async function playDays({ grade, days = 5, seed = 7, ...rest }) {
  return playEra({ grade, seed, from: await morningAfter({ grade, seed }), days, turns: 900, ...rest });
}
