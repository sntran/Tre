// The whole of Era 1 in one profile, from grandma to the way home, as a test for each grade (#9, #192).
// An error of the game in any step stops the play, and the test fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playEra } from './era.js';
import { load } from './helpers.js';
import { MOST } from './era-child.js';
import { pressCounter, boring } from './presses.js';
import { raidViewFar } from './raid-eye.js';
import { wrongTaps } from '../tools/robot/taps.mjs';
import { createEye } from '../tools/robot/named.mjs';

const { callings } = load('data/callings.json');
const PATH = ['trials/meet', 'trials/five', 'trials/back', 'giong/messenger', 'giong/speak', 'horse/iron', 'horse/forge', 'horse/rice', 'defend/soldiers', 'defend/staffs', 'defend/boss', 'farewell/go', 'exam/exam', 'home/calling'];
// plays: [[grade, seed]] (K is grade 0).
// mistakes: the child of tests/era-slips.js, who counts wrong, presses again and again, and does not pass
// the first last test: she comes to the end of the story too, in at most twice the turns.
export function wholeEra(plays, { mistakes = false } = {}) {
  for (const [grade, seed] of plays) {
    test(`a child of ${grade ? `grade ${grade}` : 'K'} plays Era 1 from grandma to the way home, with the stars, taps, and presses${mistakes ? ', and with mistakes at each work' : ''}`, async () => {
      const lines = [];
      // The law of the finger at each turn of the play (#199): a tap on the middle of a thing chooses it.
      const wrong = new Set();
      const onTurn = ({ session }) => { for (const t of wrongTaps(session)) wrong.add(`${t.id} gives ${t.got.replace(/[\d.]+/g, '#')} at ${t.screen}, turn ${t.turn}`); };
      // The law of the line (#202): a line that names a thing says it while the child sees the thing.
      const unshown = new Set();
      const nopes = new Set();
      let eye = null;
      let seenBy = null;
      const hear = (e, session) => {
        // A press on what the button shows never gives the sound of a mistake (#207). A press in the moment
        // of a new picture (settle, #60), or while the person shows the work (show, #184), is too early:
        // the soft "not now" is its answer.
        if (e.type === 'press' && e.nope && !mistakes && !['settle', 'show'].includes(e.why)) nopes.add(`${e.why} at ${session.workHere() ?? 'no work'} ${Math.round(session.state.clock.minutes % 1440 / 60)}:00`);
        if (seenBy !== session) [seenBy, eye] = [session, createEye(session, { found: (why) => unshown.add(why) })];
        eye.hear(e);
      };
      // The camera of each raid looks at the raid (#203).
      const far = new Set();
      const onStep = () => {
        eye?.step();
        const why = seenBy && raidViewFar(seenBy);
        if (why) far.add(why);
      };
      // One touch on the thing of a line that asks for a touch goes on (#208).
      const touches = new Map();
      const onTouch = (key, why) => touches.set(key, why ?? touches.get(key) ?? null);
      const presses = pressCounter();
      const r = await playEra({ onTouch, onSend: presses.send, onPart: presses.part, hear, onStep, grade, seed, mistakes, ...(mistakes ? { turns: MOST * 2 } : {}), onTurn, log: (x) => lines.push(x) });
      assert.ok(r.ok, `stopped: ${lines.slice(-6).join('\n')}`);
      assert.deepEqual([...wrong], [], 'each thing that the child is asked to touch takes the finger');
      assert.deepEqual([...unshown], [], 'each thing that a line names is on the screen');
      assert.deepEqual([...touches].filter(([, why]) => why), [], 'one touch on what a line asks for goes on');
      // The boxes that ask for a touch in each play. The other lines of this kind are callouts beside the work now (#241: at most
      // five boxes before the first act), so the box does not hold the child.
      for (const key of ['dlg.grandma.intro.nghe', 'dlg.grandma.intro.go', 'calling.row']) assert.ok(touches.has(key), `${key}: the lines that ask for a touch: ${[...touches.keys()].join(', ')}`);
      assert.deepEqual([...nopes], [], 'no press gives the sound of a mistake');
      assert.deepEqual([...far], [], 'the view of a raid shows the raid');
      // The law of the hands (#206), for the child who makes no mistake.
      if (!mistakes) assert.deepEqual(boring(presses.works), [], 'no work has the same press again and again');
      const goals = r.parts.map((p) => p.goal);
      // A child who does not pass goes to the teacher, and then back to the messenger (#198).
      const path = mistakes ? PATH.toSpliced(PATH.indexOf('exam/exam') + 1, 0, 'exam/practice', 'exam/again') : PATH;
      assert.deepEqual(goals.filter((g) => path.includes(g)), path);
      if (mistakes) assert.ok(r.slips.length >= 20, `the mistakes: ${r.slips.length}`);
      const p = r.session.profile;
      assert.ok(p.titles.length >= 1, 'the title');
      assert.equal(p.calling, callings[grade % callings.length].id, 'the calling of the person that the child touched');
      // The band of the messenger, the end of the story, and the helper of the row (#198).
      assert.ok(p.hero.band && p.flags['chapter1.end'] && p.calling, 'the end of the story');
    });
  }
}
