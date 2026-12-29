// The child who only presses (#215): it never touches a thing or a circle, it never counts, and it presses the
// big button again and again, one press each 1.7 seconds or slower. The button offers the kind of the thing, and
// the child chooses which one: so this robot is not right at the first try in a work with a number or a choice.
// The help brings it to the end of each work, and the help is no success of the child. Only where a touch is the work
// itself and the button has no picture (the choice of one of two plots), it touches one of the two circles.
//
// right: the first skill event of the play is solved, and the game says that it is a first try of the child. The
// ferry has no skill event: it is right when no pair was alone and no help came.
//   node tools/robot/masher.mjs [--works bridge,ferry] [--grades 0,1,2] [--seeds 1,2,3,4,5,6] [--minutes 20] [--log]
import { fileURLToPath } from 'node:url';
import { playSigns, WORKS } from './signs.mjs';

export const SEEDS = [1, 2, 3, 4, 5, 6];
export { WORKS };

export function firstTry(heard, work = '') {
  if (work === 'ferry') {
    const end = heard.findIndex((e) => e.type === 'riddle' && e.id === 'ferry');
    const last = end < 0 ? heard.findIndex((e) => /^puzzle\.ferry\.(easy\.)?done$/.test(e.textKey ?? '')) : end;
    if (last < 0) return null;
    const pair = heard.slice(0, last).some((e) => /^puzzle\.ferry\.(chase|peck)$/.test(e.textKey ?? ''));
    return { right: !pair && heard[last].first !== false, solved: true, first: !pair, mashing: false, hint: 0, skill: 'puzzle', parts: [], target: 'river' };
  }
  const at = heard.findIndex((e) => e.type === 'skill' && !e.predict);
  if (at < 0) return null;
  const e = heard[at];
  return { right: Boolean(e.solved ?? e.correct) && e.first !== false, solved: Boolean(e.solved ?? e.correct), first: e.first !== false, mashing: Boolean(e.mashing), hint: e.hint ?? 0, skill: e.skill, parts: e.parts, target: e.target };
}

export async function playMasher(work, grade, opts = {}) {
  const r = await playSigns(work, grade, { ...opts, touch: false });
  return { ...r, try: firstTry(r.heard, work) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (name, value) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : value);
  const works = opt('works', Object.keys(WORKS).join()).split(',');
  const grades = opt('grades', '0,1,2,3,4,5').split(',').map(Number);
  const seeds = opt('seeds', SEEDS.join()).split(',').map(Number);
  for (const work of works) for (const grade of grades) {
    let right = 0;
    let done = 0;
    let none = 0;
    const notes = [];
    for (const seed of seeds) {
      const r = await playMasher(work, grade, { seed, minutes: Number(opt('minutes', 20)), log: args.includes('--log') ? console.log : null }).catch((e) => ({ done: false, try: null, crash: e.stack?.slice(0, 300) }));
      right += r.try?.right ? 1 : 0;
      none += r.try ? 0 : 1;
      done += r.done ? 1 : 0;
      notes.push(r.crash ?? `${r.try ? `${r.try.right ? 'RIGHT' : r.try.solved ? 'helped' : 'wrong'}${r.try.mashing ? ' mash' : ''} ${JSON.stringify(r.try.parts)}/${JSON.stringify(r.try.target)}` : 'no event'} ${r.done ? '' : 'OPEN '}${r.presses}p ${r.seconds}s`);
    }
    console.log(`${work.padEnd(11)} grade ${grade || 'K'}  right ${right}/${seeds.length}  no event ${none}  done ${done}/${seeds.length}  | ${notes.join(' | ')}`);
  }
}
