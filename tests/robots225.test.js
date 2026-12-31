// The robots in the second half of the story of Lang Liêu (#225): the robot child plays each new scene, by day and at
// night, as a child who follows the star, who presses fast, or who walks and presses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playScene, scenes, report } from '../tools/robot/robot.mjs';

const all = new Map(scenes().map((s) => [s.name, s.story]));
// The scene, the kind of child, and the flag that the child reaches.
const PLAYS = [
  ['lang-dream', 'star', 'lang.dream'], ['lang-dream', 'presser', 'lang.dream'], ['lang-first', 'star', 'lang.first'], ['lang-first', 'walker', 'lang.first'],
  ['lang-pound', 'presser', 'lang.round'], ['lang-pound', 'star', 'lang.round'], ['lang-monkeys', 'counter', 'lang.monkeys'], ['lang-monkeys', 'star', null],
  ['lang-carry', 'walker', 'lang.hill'], ['lang-offer', 'star', null], ['lang-offer', 'presser', null], ['lang-seed', 'star', 'lang.seed'], ['lang-tet', 'star', null],
];
const only = process.env.SCENE;
for (const [name, kind, flag] of PLAYS.filter(([n]) => !only || n === only)) {
  for (const night of [false, true]) {
    test(`the robot child in ${name}, the ${kind} child, ${night ? 'at night' : 'by day'}: no law breaks`, async () => {
      const story = all.get(name);
      const out = await playScene(story, { scene: name, kind, night, commands: 160, steps: story.steps });
      assert.deepEqual(out.stats.failed, []);
      assert.equal(out.findings.length, 0, report(out.findings));
      if (flag) assert.ok(out.session.profile.flags[flag], `the child comes to ${flag}`);
    });
  }
}
