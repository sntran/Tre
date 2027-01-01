// The first ten minutes of a new child (#216): the order of the first lines, the short talks before the first
// act of each helper, the lines that come during the work, the small card, the look of a girl, the touches
// that have an answer, and the hop on Nghé. The room between the figures: tests/apart216.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProfile } from '../src/core/profile.js';
import { createSession } from '../src/core/session.js';
import { createTerrain } from '../src/world/terrain.js';
import { load, loadGameData } from './helpers.js';
import { runHeadless } from './story-run.js';
import { getEntity } from '../src/core/world/state.js';
import { cardSpot, CARD_PAD } from '../src/core/printcard.js';
import { heroLook } from '../src/world/figures.js';
import { viewCamera, tapTarget } from '../src/world/hit.js';
import { printView } from '../src/world/portraits.js';

const data = await loadGameData();
const STEP = 1 / 30;
const opens = (events) => events.filter((e) => e.type === 'open');

test('the first talk: Nghé first, and the circle with the face last; a touch on the circle ends the talk, and the hero walks', () => {
  const profile = createProfile({ id: 'p', name: 'Su', seed: 7 });
  const session = createSession({ data, profile, terrainOf: (map, tiles) => createTerrain(map, data.tiles.types, tiles), save: () => {} });
  session.start();
  const seen = [];
  for (let i = 0; i < 30; i++) {
    const last = opens(session.events()).at(-1);
    if (last?.textKey) seen.push(last.textKey);
    if (seen.at(-1) === 'dlg.grandma.intro.go') break;
    if (session.screen === 'nameFriend') session.command({ type: 'closed' });
    else session.command(last?.choices?.length ? { type: 'choose', n: 0 } : { type: 'next' });
  }
  assert.equal(seen.at(-1), 'dlg.grandma.intro.go');
  assert.equal(seen.at(-2), 'dlg.grandma.intro.nghe');
  const from = { ...getEntity(session.state, 'hero').position };
  const star = { type: 'tap', target: { person: 'npc:elder' } };
  assert.ok(session.touches(star.target), 'the talk takes the touch on the circle');
  session.command(star);
  assert.equal(session.screen, null, 'the talk ended');
  for (let i = 0; i < 45; i++) session.step();
  const to = getEntity(session.state, 'hero').position;
  assert.ok(Math.hypot(to.x - from.x, to.z - from.z) > 3, 'the hero walks to the elder');
});

test('the view sends the touch on the circle itself, so that one touch ends the talk and starts the walk (#241)', () => {
  const src = readFileSync(new URL('../src/ui/village.js', import.meta.url), 'utf8');
  const tap = src.slice(src.indexOf('const starTap = '), src.indexOf('const tappable = '));
  assert.match(tap, /marksLine && session\.touches\(/);
  assert.ok(!/type: 'next'/.test(tap), 'not only the next line');
});

test('the elder says at the end that each of them can be first', () => {
  const vi = load('i18n/vi.json');
  const d = load('data/dialogue/prologue.json').dialogues.find((x) => x.id === 'elder.intro');
  let at = d.nodes[d.start ?? 'n1'];
  const ends = (x) => /(^|\. )Cháu đến với ai trước cũng được\.$/.test(x);
  while (at.next || at.else) at = d.nodes[at.next ?? at.else];
  assert.equal(at.speaker, 'elder');
  assert.ok(at.marks, 'a touch on a circle ends it');
  assert.ok(ends(vi[at.textKey]), vi[at.textKey]);
  assert.equal(at.faces.length, 5, 'the five faces show');
});

// The big button alone from the talk to the first act (as a child who does each thing that it shows), and on for
// a while: the boxes before the first act, and each line that came later.
const ACTS = new Set(['put', 'pick', 'hiss', 'mark', 'cut']);
async function helper(kind, grade, npc = kind) {
  const raw = load(`tests/stories/trial-${kind}.json`);
  let s;
  let boxes = 0;
  let acted = false;
  const lines = [];
  await runHeadless({ ...raw, profile: { ...raw.profile, grade }, steps: [{ wait: 0.5 }] }, {
    onSession: (x) => {
      s = x;
      s.listen((e) => {
        if (e.type === 'open' && e.screen === 'dialogue' && !acted) boxes += 1;
        if (e.type === 'open' && e.textKey) lines.push({ key: e.textKey, acted });
        if (ACTS.has(e.type) && (e.id === 'hero' || e.type === 'mark' || (e.type === 'hiss' && !getEntity(s.state, e.id)?.demo))) acted = true;
      });
    },
  });
  const run = (t) => {
    for (let i = 0; i < t / STEP; i++) {
      s.step();
      s.events();
    }
  };
  s.command({ type: 'tap', target: { person: `npc:${npc}` } });
  run(4);
  for (let i = 0, after = 0; i < 40 && after < 12; i++) {
    if (acted) after += 1;
    if (s.screen) s.command({ type: 'next' });
    else if (s.action()) s.command({ type: 'hands', id: s.action().id });
    run(1.6);
  }
  return { boxes, acted, lines };
}

for (const kind of ['smith', 'healer', 'woodcutter', 'fisher']) {
  test(`${kind}: one box comes before the first act, at each grade (#241)`, async () => {
    for (const grade of [0, 1, 2, 3, 4, 5]) {
      const h = await helper(kind, grade);
      assert.ok(h.acted, `grade ${grade}: an act`);
      assert.ok(h.boxes === 1, `grade ${grade}: ${h.boxes} boxes`);
    }
  });
}

test('the other lines come during the work, one time each, at the moment when they help', async () => {
  // The healer: how to give the basket, when each part of it has leaves (#237: it came after two of three kinds). Here the
  // button alone takes only one kind: she says which part is empty, one time, and never "done". tests/small236.test.js has
  // the basket with each kind.
  const healer = (await helper('healer', 0)).lines;
  assert.deepEqual(healer.filter((l) => l.key === 'healer.empty'), [{ key: 'healer.empty', acted: true }]);
  assert.ok(!healer.some((l) => l.key === 'dlg.healer.trial.n5'), 'the basket is not done');
  // The fisher from grade 3: the trip of the boat, when a stake lies in it.
  const fisher = (await helper('fisher', 3)).lines.filter((l) => l.key.startsWith('dlg.fisher.trial.n5'));
  assert.deepEqual(fisher, [{ key: 'dlg.fisher.trial.n5.boat', acted: true }]);
});

test('the card of a new print never lies over the hero, over the person who speaks, or over the small map', () => {
  const card = { w: 200, h: 62 };
  const free = (at, b) => at.x + card.w + CARD_PAD <= b.x1 - (b.x1 - b.x0) || at.x - CARD_PAD >= b.x1 || at.y + card.h + CARD_PAD <= b.y0 || at.y - CARD_PAD >= b.y1;
  for (const [w, h] of [[390, 844], [820, 1180], [1180, 820]]) {
    const frame = { x0: 12, y0: 132, x1: w - 12, y1: h * 0.62 };
    const map = { x0: w - 84, y0: 128, x1: w - 8, y1: 204 };
    // The hero in the middle, and a person at each place around the hero.
    for (let a = 0; a < 360; a += 15) {
      const at = { x: w / 2, y: h * 0.45 };
      const hero = { x0: at.x - 35, x1: at.x + 35, y0: at.y - 90, y1: at.y + 10 };
      const q = { x: at.x + Math.cos((a * Math.PI) / 180) * 80, y: at.y + Math.sin((a * Math.PI) / 180) * 80 };
      const who = { x0: q.x - 40, x1: q.x + 40, y0: q.y - 110, y1: q.y + 10 };
      const spot = cardSpot(card, frame, [hero, who, map]);
      for (const b of [hero, who, map]) assert.ok(free(spot, b), `${w}x${h}, ${a}: ${JSON.stringify([spot, b])}`);
      assert.ok(spot.x >= 12 && spot.x + card.w <= w - 12 && spot.y >= 132, 'on the screen');
      assert.deepEqual(cardSpot(card, frame, [hero, who, map], spot), spot, 'the card stays while its place is free');
    }
  }
});

test('"Bạn gái" starts with long hair and a shirt, and the child can change both', () => {
  const o = data.figures.hero;
  const first = o.genders.girl.first;
  const look = heroLook({ gender: 'girl', skin: 1, face: 1, ...first }, o);
  assert.equal(look.topKind, 'shirt');
  assert.equal(look.hair, o.hairs[2]);
  assert.match(JSON.stringify(look.hair), /long/);
  for (let hair = 1; hair <= o.hairs.length; hair++) assert.equal(heroLook({ gender: 'girl', hair }, o).hair, o.hairs[hair - 1]);
});

test('the fish of the notebook shows from its side', () => {
  const size = { x: 0.3, y: 1, z: 2.6 };
  assert.equal(printView(size, true, true).turn, Math.PI / 2);
  assert.notEqual(printView(size, true).turn, Math.PI / 2, 'the frame alone turned it to the camera, as a stone');
});

test('the fish that jumps and the red flower take a finger, and never from a person or a work', () => {
  const cam = viewCamera({ focus: { x: 10, y: 0, z: 10 }, width: 390, height: 844 });
  const w = (extra) => ({ cam, things: [], persons: [], friends: [], animals: [], joys: [{ id: 'fish', x: 12, y: 0, z: 10, height: 1 }], placeAt: () => null, pick: () => ({ x: 12, y: 10, h: 0 }), ...extra });
  const p = cam.project(12, 0.5, 10);
  assert.deepEqual(tapTarget(p, w({})), { joy: 'fish' });
  assert.ok(!tapTarget(p, w({ carrying: true }))?.joy, 'with a thing in the hands');
  assert.ok(!tapTarget(p, w({ placeAt: () => 'zone:basket' }))?.joy, 'on the place of a work');
  assert.ok(!tapTarget(p, w({ persons: [{ id: 'npc:fisher', x: 12, y: 0, z: 10 }] }))?.joy, 'at a person');
});

test('on Nghé the button of the jump gives a hop, and quick presses do not hold her on the ground', async () => {
  const raw = load('tests/stories/nghe.json');
  let s;
  await runHeadless({ ...raw, steps: [{ wait: 0.5 }] }, { onSession: (x) => { s = x; } });
  s.command({ type: 'ride', id: 'hero', mount: 'friend:nghe' });
  for (let i = 0; i < 60; i++) s.step();
  const hero = getEntity(s.state, 'hero');
  assert.equal(hero.riding, 'friend:nghe');
  let most = 0;
  for (let i = 0; i < 30; i++) {
    if (i % 3 === 0) s.command({ type: 'jump' });
    s.step();
    most = Math.max(most, getEntity(s.state, 'friend:nghe').hop?.t ?? 0);
  }
  assert.ok(most >= 0.45, `the hop comes to its end (${most.toFixed(2)} s)`);
});

// "Con đi theo thầy ra chỗ chiếu nhé": the teacher stood still for the seconds of a talk, and a child who touched him again
// and again never came to the mat (#241, the robot child found it).
test('the person who says "come with me" leads at once, also when the child touches the person each second', async () => {
  const raw = load('tests/stories/trial-scholar.json');
  let s;
  const lines = [];
  await runHeadless({ ...raw, at: ['phu-dong', 30, 30], steps: [{ wait: 0.5 }] }, { onSession: (x) => { s = x; x.listen((e) => { if (e.textKey) lines.push(e.textKey); }); } });
  const teacher = getEntity(s.state, 'npc:teacher');
  const hero = getEntity(s.state, 'hero');
  // The teacher is away from his mat, next to the child.
  teacher.schedule.scene = { x: hero.position.x + 3, z: hero.position.z, until: s.state.tick + 90 };
  Object.assign(teacher.position, { x: hero.position.x + 3, z: hero.position.z });
  const run = (t) => { for (let i = 0; i < t / STEP; i++) { s.step(); s.events(); } };
  s.command({ type: 'tap', target: { person: 'npc:teacher' } });
  run(0.5);
  s.command({ type: 'hands' });
  run(0.5);
  assert.ok(lines.includes('dlg.teacher.trial.come'), lines.join(' '));
  const from = { ...teacher.position };
  for (let k = 0; k < 30 && !s.screen; k++) {
    s.command({ type: 'tap', target: { person: 'npc:teacher' } });
    s.command({ type: 'hands' });
    run(1);
    if (k === 2) assert.ok(Math.hypot(teacher.position.x - from.x, teacher.position.z - from.z) > 3, 'he walks');
  }
  assert.equal(s.screen, 'dialogue', 'the talk opens');
  const mat = getEntity(s.state, 'zone:mat');
  assert.ok(mat, 'the mat is there');
  const off = Math.hypot(hero.position.x - mat.position.x, hero.position.z - mat.position.z);
  assert.ok(off < 20, `${off.toFixed(1)} half blocks from the mat`);
});
