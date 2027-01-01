// Cắt bánh, the cut of the cake with strings (#221): true shapes with true areas, a string that a finger lays and takes
// up again, shares that the world hands out, and a next cake when they are not the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP, REAL_ASK } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { createRng } from '../src/core/rng.js';
import { WHOLE, SIDE, HALVES, CORNERS, THIRDS, EIGHTHS, pegsOf, cuts, piecesOf, areaOf, shapeOf, shareOut, blockOf, roundsOf, waysOf, pullLine, pointOf, touchAt } from '../src/works/cat-banh/rules.js';
import { LINES, SEATS, MANY, EIGHT, ONE, THREE } from '../src/works/cat-banh/data.js';
import { pieceOf, pegAt, bowlKey, stringOf, onMat, onCake, BOARD, TOP } from '../src/works/cat-banh/view.js';
import { flat, LOW } from '../src/works/table.js';
import { tetLook, tetThing } from '../src/world/tetthings.js';

const vi = JSON.parse(readFileSync(new URL('../i18n/vi.json', import.meta.url), 'utf8'));
const en = JSON.parse(readFileSync(new URL('../i18n/en.json', import.meta.url), 'utf8'));
const words = (v) => (typeof v === 'string' ? [v] : Object.values(v).flatMap(words));
const sum = (list) => list.reduce((a, b) => a + b, 0);

async function open(grade, seed = 7) {
  let s;
  const heard = [];
  assert.deepEqual(await runHeadless({ name: 'cat', profile: { name: 'An', lang: 'vi', seed, grade, flags: { 'intro.seen': true, 'prologue.started': true } }, practice: 'cat-banh', steps: [] }, { onSession: (x) => { s = x; } }), []);
  const g = {
    s, heard, n: 0,
    run: (sec) => { for (let i = 0; i < sec / STEP; i++) { s.step(); heard.push(...s.events()); } },
    st: () => s.workState('cat-banh'),
    tap: (id, more = {}) => { s.command({ type: 'tap', target: { work: id, ...more } }); g.n += 1; g.run(0.2); },
    // The ground point under a finger on a place [x, z] of the top of a cake.
    ground(c, q) {
      const set = g.st().task.cakes > 1 ? THREE : ONE;
      const [u, v] = onMat([0, 0], set.unit, q);
      const p = flat(u, v - LOW * TOP);
      const e = getEntity(s.state, `cat-banh:cake${c}`).position;
      return { x: e.x + p.x, z: e.z + p.z };
    },
    finger: (q, c = 0) => g.tap(`cake${c}`, { at: g.ground(c, q) }),
    pullOver: (a, b, c = 0) => g.tap(`cake${c}`, { at: g.ground(c, pointOf(a)), drop: g.ground(c, pointOf(b)) }),
    press: () => { s.command({ type: 'hands' }); g.n += 1; g.run(0.5); },
    until: (ok, sec = 25) => { for (let t = 0; t < sec && !ok(); t += 0.2) g.run(0.2); assert.ok(ok(), `in ${sec} s: ${JSON.stringify(g.st())}`); },
    said: (key) => heard.filter((e) => e.type === 'open' && e.textKey === key).length,
    skills: () => heard.filter((e) => e.type === 'skill'),
  };
  g.run(1);
  g.press();
  g.until(() => g.st().part === 'strings');
  return g;
}
const layAll = (g, ways, c = 0) => { for (const [a, b] of ways) g.pullOver(a, b, c); };
const pull = (g) => { while (g.st().part === 'strings') g.press(); };

test('the pieces have true areas: they make one cake, and the strings over the middle make the same parts', () => {
  assert.equal(areaOf(piecesOf([])[0]), WHOLE);
  for (const [ways, n] of [[[HALVES[0]], 2], [[CORNERS[0]], 2], [HALVES, 4], [CORNERS, 4], [THIRDS, 3], [EIGHTHS, 8]]) {
    const pieces = piecesOf(ways);
    assert.equal(pieces.length, n);
    for (const p of pieces) assert.ok(Math.abs(areaOf(p) - WHOLE / n) < 0.01, `${n} parts: ${areaOf(p)}`);
  }
  // Any strings: no part of the cake is lost, and it is never cut two times.
  const rng = createRng(5);
  for (let i = 0; i < 200; i++) {
    const pegs = pegsOf(rng.pick([4, 6]));
    const strings = Array.from({ length: 1 + (i % 5) }, () => [rng.pick(pegs), rng.pick(pegs)]).filter(([a, b]) => cuts(a, b));
    assert.ok(Math.abs(sum(piecesOf(strings).map(areaOf)) - WHOLE) < 0.1);
  }
  assert.ok(!cuts(0, 12) && !cuts(0, 84) && !cuts(24, 12) && !cuts(6, 6) && cuts(0, 48) && cuts(6, 30), 'two pegs of one side make no cut');
  // A square and a triangle are both one fourth, and they are not the same shape.
  assert.notEqual(shapeOf(piecesOf(HALVES)[0]), shapeOf(piecesOf(CORNERS)[0]));
  assert.equal(shapeOf(piecesOf(EIGHTHS)[0]), shapeOf(piecesOf(EIGHTHS)[5]));
});

test('the shares: fair is the same area for each person, not only the same number of pieces', () => {
  const share = (cakes, people) => shareOut(cakes.flatMap(piecesOf), people);
  assert.ok(share([HALVES], 4).fair && share([CORNERS], 2).fair && share([EIGHTHS], 8).fair && share([THIRDS], 3).fair);
  const off = share([[[6, 66]]], 2);
  assert.ok(!off.fair && !off.left.length && off.shares.every((x) => x.length === 1), 'one piece for each, and not the same');
  assert.ok(share([[[12, 60]]], 4).shares.filter((x) => !x.length).length === 2, 'too few: two bowls stay empty');
  assert.equal(share([HALVES], 3).left.length, 1, 'too many: one piece is left');
  // Three cakes: in eight each, or two in four and one in eight.
  for (const cakes of [[EIGHTHS, EIGHTHS, EIGHTHS], [HALVES, CORNERS, EIGHTHS]]) assert.ok(share(cakes, 8).fair);
  assert.ok(share([HALVES, HALVES, HALVES], 4).fair && !share([HALVES, HALVES, HALVES], 8).fair);
});

test('the rounds of each grade: the strings of the help are fair, and each one has its notches', () => {
  for (let grade = 0; grade <= 5; grade++) for (let seed = 1; seed <= 30; seed++) {
    for (const r of roundsOf(grade, createRng(seed))) {
      const where = `grade ${grade}, seed ${seed}`;
      const all = (strings) => Array(r.cakes).fill(strings).flatMap(piecesOf);
      const fair = (strings) => (r.kind === 'share' ? shareOut(all(strings), r.people).fair : piecesOf(strings).length === 8 && new Set(piecesOf(strings).map((p) => Math.round(areaOf(p)))).size === 1);
      for (const last of [null, shapeOf(piecesOf(HALVES)[0]), shapeOf(piecesOf(CORNERS)[0])]) assert.ok(fair(waysOf(r.parts, r.other ? last : null)), where);
      assert.ok(waysOf(r.parts).flat().every((p) => pegsOf(r.step).includes(p)), where);
    }
  }
  assert.ok(roundsOf(2, createRng(1)).some((r) => r.other), 'grade 2: one fourth in two ways');
  assert.deepEqual(roundsOf(5, createRng(1)).map((r) => [r.cakes, r.people]), [[3, 4], [3, 8]]);
  // Grade 4: the piece of bà is one whole shape that so many pieces cover.
  for (const n of [2, 4]) {
    const b = blockOf(piecesOf(EIGHTHS), n);
    assert.ok(b.set.length === n && Math.abs(areaOf(b.poly) - (WHOLE * n) / 8) < 0.1);
  }
});

// The child chooses a piece by a touch, and then each press gives one more (#232: a press with no choice gives nothing).
const takePiece = (g) => g.tap(g.s.workTargets().find((q) => /^piece/.test(q.id)).id);

test('each grade with fingers only: first tries, and at most 25 touches', async () => {
  for (let grade = 0; grade <= 5; grade++) {
    const g = await open(grade);
    for (const [i, r] of roundsOf(grade, createRng(1)).entries()) {
      g.until(() => g.st().round === i && g.st().part === 'strings');
      layAll(g, g.st().ways);
      pull(g);
      if (r.kind === 'share') continue;
      for (let k = 0; k < 2; k++) {
        g.until(() => ['give', 'lay'].includes(g.st().part) && g.st().count === 0);
        const leaf = g.st().part === 'lay';
        takePiece(g);
        while (g.st().count < g.st().need) g.press();
        // The bowl goes to the person by a touch. The leaf that is full is asked for, and one press gives it (#231).
        if (leaf) { g.until(() => g.st().part === 'portion'); g.press(); } else g.tap(g.st().goal);
      }
    }
    g.until(() => g.heard.some((e) => e.type === 'practice'));
    assert.ok(g.n <= 25, `grade ${grade}: ${g.n} touches`);
    assert.ok(g.skills().length >= 2 && g.skills().every((e) => e.solved && e.first), `grade ${grade}: ${JSON.stringify(g.skills())}`);
    // "I stay": a new set. The guests and the pieces of the old one go, and none of them is there two times.
    const guests = () => g.s.state.entities.filter((e) => e.id.startsWith('cat-banh:npc:') || /^cat-banh:(fisher|healer|smith|woodcutter|teacher|elder)$/.test(e.id)).length;
    const many = guests();
    if (grade === 5) assert.ok(many > 0, `${g.s.state.entities.filter((e) => e.id.startsWith('cat-banh')).map((e) => e.id)}`);
    g.s.command({ type: 'choose', n: 0 });
    g.until(() => g.st()?.part === 'open');
    assert.ok(guests() <= many && (grade < 5 || guests() < many), `grade ${grade}: ${guests()} of ${many} guests`);
    assert.ok(!g.s.state.entities.some((e) => e.id.startsWith('cat-banh:piece')), 'the pieces go');
  }
});

test('a string that is not in the middle: everybody sees it, nobody says "wrong", and the next cake is there at once', async () => {
  const g = await open(1);
  layAll(g, [[6, 66]]);
  g.press();
  g.until(() => g.said(LINES.bigger) === 1);
  assert.ok(!/sai|wrong/i.test(vi[LINES.bigger] + en[LINES.bigger]));
  // One sees it: the small piece lies on the large one, and the red circle is there (#227).
  const at = (id) => getEntity(g.s.state, `cat-banh:${id}`).position;
  const [small, large] = g.st().pieces[0] < g.st().pieces[1] ? ['piece0', 'piece1'] : ['piece1', 'piece0'];
  assert.ok(Math.hypot(at(small).x - at(large).x, at(small).z - at(large).z) < 0.1 && at(small).y > at(large).y);
  assert.deepEqual(g.heard.findLast((e) => e.type === 'cue' && e.ids.length)?.ids, [`cat-banh:${large}`]);
  g.until(() => g.st().part === 'strings');
  assert.deepEqual([g.st().round, g.st().strings, g.st().pieces], [0, [[]], []]);
  layAll(g, [HALVES[0]]);
  g.press();
  g.until(() => g.said(LINES.good) === 1);
  assert.deepEqual(g.skills().map((e) => [e.solved, e.first]), [[false, false], [true, false]]);
  // Four people and one string: a bowl stays empty. Then five parts: a piece is left, and Nghé looks at it.
  g.until(() => g.st().round === 1 && g.st().part === 'strings');
  layAll(g, [HALVES[0]]);
  g.press();
  g.until(() => g.said(LINES.empty) === 1);
  g.until(() => g.st().part === 'strings');
  layAll(g, [[6, 66], [12, 60], [18, 54]]);
  layAll(g, [[36, 84]]);
  g.press();
  assert.equal(g.st().pieces.length, 8);
  g.until(() => g.said(LINES.good) === 2);
});

test('what a finger on the cake means: at a side the string straight over, at a corner the string to the corner across, and in the middle nothing (#236)', () => {
  assert.deepEqual(touchAt([0, -10], 6), { line: [12, 60] }, 'from the back to the front');
  assert.deepEqual(touchAt([10, 0], 6), { line: [36, 84] }, 'from side to side');
  assert.deepEqual(touchAt([6.8, -11], 6), { line: [18, 54] }, 'the notch beside the middle');
  assert.deepEqual(touchAt([-11, -11], 6), { line: [0, 48] }, 'the corner at the back and the corner in front');
  assert.deepEqual(touchAt([11, -11.5], 6), { line: [24, 72] });
  for (const q of [[0, 0], [3, 2], [-4.5, 4.5]]) assert.equal(touchAt(q, 6), null, 'the middle');
  // The same touch means the same string each time, whatever lies there. A slanted string comes only at a corner, and it
  // starts there.
  const slanted = ([a, b]) => { const [p, q] = [pointOf(a), pointOf(b)]; return Math.abs(p[0] - q[0]) > 0.1 && Math.abs(p[1] - q[1]) > 0.1; };
  for (const step of [4, 6]) for (let x = -12; x <= 12; x += 1.5) for (let z = -12; z <= 12; z += 1.5) {
    const does = touchAt([x, z], step);
    if (!does) { assert.ok(Math.abs(x) < 6 && Math.abs(z) < 6, `${x} ${z}`); continue; }
    const [a, b] = does.line;
    assert.ok(cuts(a, b) && pegsOf(step).includes(a) && pegsOf(step).includes(b), `${x} ${z}`);
    assert.equal(slanted(does.line), Math.abs(x) > 8 && Math.abs(z) > 8, `${x} ${z}`);
    const near = Math.min(...[a, b].map((p) => Math.hypot(pointOf(p)[0] - x, pointOf(p)[1] - z)));
    assert.ok(near < 12 - 5 + step / 2, `${x} ${z}: the string starts under the finger`);
    // The same touch again takes this string up, and another string that crosses it changes nothing.
    assert.deepEqual(touchAt([x, z], step, [does.line]), { up: 0 });
  }
  assert.deepEqual(touchAt([6, 11], 6, [[12, 60], [18, 54]]), { up: 1 }, 'the end of a string');
  assert.deepEqual(touchAt([10, 1], 6, [[12, 60]]), { line: [36, 84] });
  // A pull goes on to the edges, and a hand that shakes a little pulls a straight string.
  assert.deepEqual(pullLine([1, -9], [-0.8, 7], 6), [12, 60]);
  assert.deepEqual(pullLine([-10, -10], [9, 10], 6), [0, 48]);
  assert.equal(pullLine([0, 0], [0.3, 0.2], 6), null);
  assert.deepEqual(pullLine([0, 12], [0, -11], 6, 66), [66, 12], 'the other end stays');
});

test('a touch lays one string and it never turns; a touch on its end takes it up; in the middle the cake only hops (#236)', async () => {
  const g = await open(1);
  assert.equal(g.st().pale, null);
  // With no string on the cake, the button lays nothing.
  g.press();
  assert.deepEqual([g.st().part, g.st().strings, g.said(LINES.touch)], ['strings', [[]], 1]);
  const lies = () => g.s.state.entities.filter((e) => /^cat-banh:s\d/.test(e.id)).length;
  g.finger([6, -10]);
  assert.deepEqual([g.st().strings, lies()], [[[[18, 54]]], 1], 'one touch, one string, and it lies there in the picture');
  g.finger([6, -10]);
  assert.deepEqual([g.st().strings, lies()], [[[]], 0], 'the touch on its end takes it up');
  g.finger([-11, -11]);
  assert.deepEqual(g.st().strings, [[[0, 48]]], 'from corner to corner');
  g.finger([11, 11]);
  assert.deepEqual(g.st().strings, [[]], 'also at its other end');
  const before = g.heard.length;
  g.finger([1, 1]);
  assert.deepEqual([g.st().strings, g.st().pale], [[[]], null], 'the middle');
  assert.deepEqual(g.heard.slice(before).filter((e) => e.type === 'open'), [], 'nobody speaks');
  // A pull lays a string at once, and a pull from its end moves this end.
  g.pullOver(6, 66);
  assert.deepEqual(g.st().strings, [[[6, 66]]]);
  g.pullOver(6, 12);
  assert.deepEqual(g.st().strings, [[[66, 12]]]);
  g.pullOver(66, 60);
  assert.deepEqual(g.st().strings, [[[12, 60]]]);
  g.pullOver(30, 42);
  assert.deepEqual(g.st().strings, [[[12, 60]]], 'two notches of one side');
  // The finger shows the loose string, and it goes when the finger is up.
  g.s.workPull('cake0', g.ground(0, [-12, 0]));
  assert.ok(g.s.workPull('cake0', g.ground(0, [5, 0])));
  g.run(0.1);
  assert.ok(getEntity(g.s.state, 'cat-banh:loose'));
  g.s.workPull('cake0', null);
  g.run(0.1);
  assert.ok(!getEntity(g.s.state, 'cat-banh:loose'));
  // The next string lies there at the touch, and the button cuts.
  g.finger([10, 0]);
  assert.deepEqual([g.st().part, g.st().strings], ['strings', [[[12, 60], [36, 84]]]]);
  g.press();
  assert.equal(g.st().part, 'wait');
});

// A touch in the middle means no string, and each touch set the clock of the help back (#226).
test('a finger that touches only the middle of the cake: after three touches, two in K, the help comes, and the same finger ends the cut', async () => {
  for (const grade of [0, 1, 2, 3, 4]) {
    const g = await open(grade);
    let n = 0;
    while (g.st().part === 'strings' && n < 40) { g.finger([0, 0]); g.run(0.6); n += 1; }
    assert.notEqual(g.st().part, 'strings', `grade ${grade}: ${JSON.stringify(g.st())}`);
    assert.ok(n <= 14, `grade ${grade}: ${n} touches`);
    if (grade === 2) {
      assert.ok(words(LINES.help[3]).some((k) => g.said(k)), 'the voice of the help');
      assert.ok(!g.skills()[0].first, 'a help is no find of the child');
    }
  }
});

test('three cakes: the child does one, bà does the other two in the same way, and a touch makes one of them another way (#227)', async () => {
  const g = await open(5);
  g.finger([0, -9], 1);
  assert.deepEqual(g.st().strings, [[], [[12, 60]], []]);
  g.run(2);
  assert.deepEqual(g.st().strings, [[[12, 60]], [[12, 60]], [[12, 60]]]);
  g.finger([9, 0], 2);
  g.run(2);
  // Until #237 bà stayed with the cake of the first touch. Now she follows the cake of this touch.
  assert.deepEqual(g.st().strings, [[[12, 60], [36, 84]], [[12, 60]], [[12, 60], [36, 84]]], 'the cake of this touch goes its own way, and bà goes on with it');
  g.finger([9, 0], 1);
  g.run(2);
  assert.deepEqual(g.st().strings, Array(3).fill([[12, 60], [36, 84]]), 'the one of the child is the same now');
  g.press();
  g.until(() => g.said(LINES.each) === 1);
  assert.ok(g.said(LINES.follow[3]) <= 1);
  // A press before bà is ready cuts her cakes too.
  g.until(() => g.st().round === 1 && g.st().part === 'strings');
  for (const w of EIGHTHS) g.pullOver(...w);
  g.press();
  g.until(() => g.said(LINES.each) === 2);
});

test('three cakes: a bad string, repaired on any cake, is on no cake at the cut (#237)', async () => {
  // "My cake was cut right, but the other two were cut with the OLD bad string. That's not fair, I fixed it!"
  for (const [first, repair] of [[0, 0], [0, 1], [2, 1]]) {
    for (const wait of [0, 3]) { // bà was ready with the old string, or not yet
      const g = await open(5);
      const before = JSON.stringify(g.st().strings);
      g.pullOver(3, 69, first); // beside the middle
      g.run(wait);
      assert.notEqual(JSON.stringify(g.st().strings), before);
      const [a, b] = g.st().strings[first][0];
      const near = (p, q) => pointOf(p).map((v, i) => v + (pointOf(q)[i] - v) * 0.02);
      g.finger(near(a, b), repair); // takes it up
      assert.deepEqual(g.st().strings[repair], [], `${first} ${repair} ${wait}: the old string is up`);
      for (const w of [[12, 60], [36, 84]]) g.pullOver(...w, repair);
      g.run(2.5);
      assert.deepEqual(g.st().strings, Array(3).fill([[12, 60], [36, 84]]), `${first} ${repair} ${wait}: before the cut all cakes look the same`);
      g.press();
      g.until(() => g.st().cut);
      assert.equal(g.st().cut.fair, true);
      assert.equal(g.st().pieces.length, 12);
    }
  }
});

test('grade 2: the same way two times is no mistake, and bà asks for another way', async () => {
  const g = await open(2);
  layAll(g, THIRDS);
  pull(g);
  for (const [i, ways] of [[1, CORNERS], [2, CORNERS], [2, HALVES]]) {
    g.until(() => g.st().round === i && g.st().part === 'strings' && !g.st().strings[0].length);
    layAll(g, ways);
    pull(g);
  }
  g.until(() => g.said(LINES.both) === 1);
  assert.equal(g.said(LINES.same), 1);
  assert.ok(g.skills().every((e) => e.solved));
});

test('grade 3: the person who gets too many gives them back, and the voice says the fraction after the act', async () => {
  const g = await open(3);
  layAll(g, EIGHTHS);
  pull(g);
  g.until(() => g.st().part === 'give');
  g.press();
  assert.equal(g.st().count, 0, 'a press with no choice gives no piece (#232)');
  takePiece(g);
  g.press();
  g.press();
  assert.equal(g.said(LINES.part), 0);
  g.tap(g.st().goal);
  assert.equal(g.said(LINES.over), 1);
  g.until(() => g.st().count === 0);
  g.run(2);
  takePiece(g);
  g.press();
  g.tap(g.st().goal);
  const e = g.heard.find((x) => x.textKey === LINES.part);
  assert.equal(e.params.p.key, 'tet.frac.up.1');
});

test('the looks: pieces, pegs, strings, and bowls, and no person sits in front of another face', () => {
  const [p] = piecesOf(EIGHTHS);
  const piece = pieceOf(p, [0, 0], 0.35);
  for (const key of [piece.look, bowlKey(piece.points, 0.42), BOARD(ONE, 6), BOARD(THREE, 4), stringOf([0, 0], [3, 4]).look, stringOf([0, 0], [3, 4], true).look]) assert.ok(tetThing(tetLook(key)).parts.length, key);
  const back = onCake([1, 2], 0.35, onMat([1, 2], 0.35, [5, -7]));
  assert.ok(Math.abs(back[0] - 5) < 1e-9 && Math.abs(back[1] + 7) < 1e-9 && SIDE === 24);
  // The pegs of one cake are far enough from each other for a finger.
  for (const set of [ONE, THREE]) {
    const [a, b] = [pegAt([0, 0], set.unit, 6), pegAt([0, 0], set.unit, 12)];
    assert.ok(Math.hypot((b[0] - a[0]) * 26, (b[1] - a[1]) * 12) >= 20);
  }
  for (const seats of [SEATS, MANY, EIGHT]) for (const [i, a] of seats.entries()) for (const b of seats.slice(i + 1)) {
    const [du, dv] = [Math.abs(a.at[0] - b.at[0]), Math.abs(a.at[1] - b.at[1])];
    assert.ok(du >= 2.4 || dv >= 4, `${a.at} and ${b.at}`);
  }
});

test('the lines: warm and short, both languages, no digit, and a question only where the act of the child is the answer', () => {
  for (const key of [...words(LINES), ...Object.keys(vi).filter((k) => k.startsWith('tet.frac.'))]) {
    for (const t of [vi, en]) assert.ok(t[key] && !(REAL_ASK.test(key) ? /\d/ : /\d|[?]/).test(t[key].replace(/\{\w+\}/g, '')), key);
    assert.equal(vi[key].includes('?'), en[key].includes('?'), key);
    for (const sentence of vi[key].split(/[.!:?]/)) assert.ok(sentence.trim().split(/\s+/).length <= 14, vi[key]);
  }
});
