// The whole of Era 1 by a child who turns the view again and again (#203). Before, these ways stood still:
// at the share, Gióng took a place in front of a mat (K); at the forge, the hero did not come out of the
// corner between the trough and the jar (grade 4); and at the crossroads, each tap on the star of the
// soldiers was a talk with Gióng (grade 3, 2 turns).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playEra } from './era.js';
import { load } from './helpers.js';
import { MOST } from './era-child.js';
import { wrongTaps } from '../tools/robot/taps.mjs';

const { callings } = load('data/callings.json');
const LONG = 60; // turns: the longest work, 36 rods in bundles of nine (grade 3), takes 46 with no lost turn
for (const [grade, views, mistakes] of [[0, 3, true], [3, 2, false], [3, 5, false], [4, 4, false]]) {
  test(`${grade ? `grade ${grade}` : 'K'}: a child who turns the view each ${views} turns comes to the end, no step holds the child, and each tap chooses its thing`, async () => {
    const lines = [];
    const kinds = [];
    const wrong = new Set();
    const onTurn = ({ session }) => { for (const t of wrongTaps(session)) wrong.add(`${t.id} gives ${t.got.replace(/[\d.]+/g, '#')} at ${t.screen}, turn ${t.turn}`); };
    const r = await playEra({ grade, seed: 7, views, mistakes, turns: MOST * 2, onTurn, log: (x) => {
      lines.push(x);
      const kind = /^ +\d+ (\S+) hero/.exec(x)?.[1];
      if (kind) kinds.push(kind);
    } });
    assert.ok(r.ok, `stopped: ${lines.slice(-6).join('\n')}`);
    let run = 0;
    kinds.forEach((k, i) => {
      run = k === kinds[i - 1] ? run + 1 : 1;
      assert.ok(run <= LONG, `${run} turns of ${k}, to turn ${i}`);
    });
    assert.deepEqual([...wrong], []);
    assert.ok(r.session.profile.flags['chapter1.end'], 'the end of the story');
    assert.equal(r.session.profile.calling, callings[grade % callings.length].id, 'the calling of the person that the child touched');
  });
}
