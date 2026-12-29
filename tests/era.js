// A child plays the whole of Era 1 in one profile (#9): from grandma in the morning of the first day
// to the title of the messenger and the way home to the teacher. The child follows the stars, reads
// each line, and does each work right, with taps and presses only (the steps of src/core/story.js);
// the answer of a work comes from its own plan, so that each grade and each seed works. onPart: the
// save of the profile at each new step of the quests. from: the text of a save to go on from.
import { runHeadless, data } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { deserialize } from '../src/core/save.js';
import { TURNS } from '../src/world/sight.js';
import { asksTouch, touchOf } from '../tools/robot/touch.mjs';
import { fingerOn } from '../tools/robot/finger.mjs';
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

// pauses: the seed of small random waits (0 to 2.5 seconds) after each tap and press of the child, so that
// each play goes another way (#203: these plays found works where the button was empty). The numbers stay
// as they are here: the ways of tests/era-pauses.test.js are the ways that stood still.
function pausing(io, seed) {
  let r = seed * 7919 + 17;
  const next = () => {
    r = (r * 1103515245 + 12345) % 2147483648;
    return r / 2147483648;
  };
  const { send } = io;
  io.send = async (cmd, point) => {
    await send(cmd, point);
    if (cmd.type !== 'hold' && !io.session().screen) await io.advance(next() * 2.5);
  };
  return io;
}

// The law of the own place (#209: two scenes borrowed bà lang at the same time, and the place of the first scene
// became her home, far from her basket): a person whom no scene holds has the place of the first day.
function ownSpots(session, homes) {
  for (const e of session.state.entities) {
    const sc = e.person ? e.schedule : null;
    // Bé Gióng stands up beside his mother in the story, and the grown Gióng goes with the child.
    if (!sc?.spot || sc.hold || e.id.startsWith('npc:giong')) continue;
    const at = `${sc.spot.x.toFixed(1)},${sc.spot.z.toFixed(1)}`;
    if (!homes.has(e.id)) homes.set(e.id, at);
    else if (homes.get(e.id) !== at) throw new Error(`${e.id} has a new home: ${at}, not ${homes.get(e.id)}`);
  }
}

// hear(event), onStep(): a test that watches each line and each step (the law of the line, #202).
export async function playEra({ onTouch = null, hear = null, onStep = null, grade = 1, seed = 7, name = 'An', onPart = null, log = () => {}, turns = MOST, from = null, onTurn = null, mistakes = false, pauses = null, views = 0, days = 0, onDay = null, onSend = null, finger = false, calling = null, sides = [] } = {}) {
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
  const io = ioOf(() => session, onStep);
  // finger: each tap goes through the camera of the phone (#209).
  if (finger) {
    const { send } = io;
    io.send = (cmd, point) => send(cmd.type === 'tap' ? { ...cmd, target: fingerOn(session, cmd.target, point) } : cmd, point);
  }
  // onSend(command, session): a test that counts the presses (#206), before the world acts.
  if (onSend) {
    const { send } = io;
    io.send = (cmd, point) => {
      onSend(cmd, session);
      return send(cmd, point);
    };
  }
  // The law of the asked touch (#208): one touch on the thing of the line closes the line. onTouch(key,
  // why): why is null when the touch went on, or what was wrong.
  const touched = new Set();
  io.touch = async (line) => {
    if (!line || touched.has(line) || line.choices?.length || !asksTouch(line.textKey)) return false;
    touched.add(line);
    const at = events.indexOf(line);
    const names = events.slice(at).findLast((e) => e.type === 'names');
    const cmd = touchOf(session, [...(names?.things ?? []), ...(/^raid\.tool\./.test(line.textKey) ? session.state.entities.filter((e) => e.raidTap || e.id === 'friend:nghe').map((e) => e.id) : [])], line);
    if (!cmd) {
      onTouch?.(line.textKey, 'no place on the screen takes the touch');
      return false;
    }
    const open = events.length;
    await io.send(cmd);
    const gone = !session.screen || events.slice(open).some((e) => e.type === 'open' && e.screen !== 'callout');
    onTouch?.(line.textKey, gone ? null : `the touch ${JSON.stringify(cmd).slice(0, 80)} does nothing`);
    return gone;
  };
  // views: the child turns the view after so many turns of the play (#203: Gióng stood in front of a mat).
  let k = 0;
  const homes = new Map();
  const watch = async (o) => {
    ownSpots(o.session, homes);
    await onTurn?.({ ...o, io });
    if (views && o.turn % views === 0) o.session.command({ type: 'view', az: TURNS[(k += 1) % TURNS.length] });
  };
  return eraChild({ io: pauses === null ? io : pausing(io, pauses), data, events, said, onPart, log, turns, onTurn: watch, mistakes, days, onDay, sides });
}
