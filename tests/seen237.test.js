// A question is seen before it is answered (#237). A child of seven pressed the big button to talk with the man of the boat.
// The box opened with an answer under his finger, and the end of the same touch pressed it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameData } from './helpers.js';
import { createProfile } from '../src/core/profile.js';
import { openPage, El } from './page.js';

let now = 1000;
const { page, down, up } = openPage(() => now);
const { createDialogueBox } = await import('../src/ui/dialogue.js');
const data = await loadGameData();
const profile = createProfile({ id: 'an', name: 'An' });

// The big button opens a box at the touch, as the button of the village does.
function village(line) {
  page.replaceChildren();
  const ui = new El('div');
  const act = new El('button');
  page.append(ui);
  ui.append(act);
  const got = [];
  const box = { it: null };
  act.addEventListener('pointerdown', () => {
    box.it = createDialogueBox({ ui, profile, data, textParams: () => ({}) }, { next: () => got.push('next'), choose: (i) => got.push(i), voice() {} });
    box.it.show(line);
  });
  return { ui, act, got, box };
}
const ASK = { speaker: null, textKey: 'ui.help.tap', choices: ['ui.ok', 'ui.cancel', 'ui.close'] };
const TELL = { speaker: null, textKey: 'ui.help.tap' };

test('the touch that opens a box answers nothing, at each place of the screen where the finger goes up', () => {
  for (const line of [ASK, TELL]) {
    for (let i = 0; ; i++) {
      const v = village(line);
      now += 5000;
      down(v.act);
      now += 120;
      const places = [v.ui, ...v.ui.all()];
      if (i >= places.length) break;
      up(places[i]);
      assert.deepEqual(v.got, [], `the finger goes up on ${places[i].tag} ${places[i].className}`);
    }
  }
});

test('a touch on an answer counts 0.4 seconds after the box opened, and only when it goes down on this answer', () => {
  const v = village(ASK);
  now += 5000;
  down(v.act);
  up(v.act);
  const [a, b] = v.ui.querySelectorAll('.choice');
  now += 200;
  down(b);
  now += 900; // a long touch that began before the child could see the answers
  up(b);
  assert.deepEqual(v.got, []);
  down(a);
  now += 80;
  up(b);
  assert.deepEqual(v.got, [], 'down on one answer and up on another one');
  down(b);
  now += 80;
  up(b);
  assert.deepEqual(v.got, [1]);
});

test('each new line of one box is new for the finger: two fast touches do not go over a line', () => {
  const v = village(TELL);
  now += 5000;
  down(v.act);
  up(v.act);
  now += 600;
  const body = () => v.ui.querySelector('.line');
  down(body());
  up(body());
  assert.deepEqual(v.got, ['next']);
  v.box.it.show(TELL);
  now += 100;
  down(body());
  up(body());
  assert.deepEqual(v.got, ['next']);
  now += 400;
  down(body());
  up(body());
  assert.deepEqual(v.got, ['next', 'next']);
});

test('each button of the pages is under the one guard: no page makes a click rule of its own', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  for (const f of readdirSync(new URL('../src/ui/', import.meta.url))) {
    const code = readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(code, /openedAt|document\.createElement\('button'\)/, f);
  }
});
