// A child plays the whole of Era 1 in one profile (#9): from grandma in the morning of the first day
// to the title of the messenger and the way home to the teacher. The child follows the stars, reads
// each line, and does each work right, with taps and presses only (the steps of src/core/story.js);
// the answer of a work comes from its own plan, so that each grade and each seed works. onPart: the
// save of the profile at each new step of the quests. from: the text of a save to go on from.
import { runHeadless, data } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { deserialize } from '../src/core/save.js';
import { eraChild, MOST } from './era-child.js';

// The hands of a story (src/core/story.js) on a session that runs already: a test goes on from it with
// steps that it makes from the state (the plan of a task). An error of a step is an error of the test.
export function ioOf(session, onStep = null) {
  return {
    session,
    data,
    onStep: () => {},
    async advance(seconds, until) {
      for (let k = 0; k < Math.ceil(seconds / STEP); k++) {
        session().step();
        session().events();
        onStep?.();
        if (until?.()) return true;
      }
      return !until;
    },
    async send(cmd) {
      session().command(cmd);
      session().events();
    },
  };
}

// hear(event), onStep(): a test that watches each line and each step (the law of the line, #202).
export async function playEra({ hear = null, onStep = null, grade = 1, seed = 7, name = 'An', onPart = null, log = () => {}, turns = MOST, from = null, onTurn = null, mistakes = false } = {}) {
  let session = null;
  const said = [];
  const events = [];
  await runHeadless({ name: 'era', profile: { name, grade, lang: 'vi', seed }, steps: [] }, { profile: from ? deserialize(from) : null, onSession: (x) => {
    session = x;
    x.listen((e) => {
      hear?.(e, session);
      events.push(e);
      if (e.type === 'open' && e.textKey) said.push(e.textKey);
    });
  } });
  return eraChild({ io: ioOf(() => session, onStep), data, events, said, onPart, log, turns, onTurn, mistakes });
}
