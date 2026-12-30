// Cắt bánh, the cut of the cake with strings (#221): true shapes with true areas, a string that a finger lays and takes
// up again, shares that the world hands out, and a next cake when they are not the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { createRng } from '../src/core/rng.js';
import { WHOLE, HALVES, CORNERS, THIRDS, EIGHTHS, pegsOf, cuts, piecesOf, areaOf, shapeOf, shareOut, blockOf, roundsOf, waysOf } from '../src/works/cat-banh/rules.js';
import { LINES, SEATS, MANY, EIGHT, ONE, THREE } from '../src/works/cat-banh/data.js';
import { pieceOf, pegAt, bowlKey, stringOf, BOARD } from '../src/works/cat-banh/view.js';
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
    tap: (id, to = null) => { s.command({ type: 'tap', target: { work: id, ...(to ? { to } : {}) } }); g.n += 1; g.run(0.2); },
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
const layAll = (g, ways, c = 0) => { for (const [a, b] of ways) { g.tap(`c${c}p${a}`); g.tap(`c${c}p${b}`); } };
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

test('the rounds of each grade: the string of a press with no touch is never fair, and the help is', () => {
  for (let grade = 0; grade <= 5; grade++) for (let seed = 1; seed <= 30; seed++) {
    for (const r of roundsOf(grade, createRng(seed))) {
      const where = `grade ${grade}, seed ${seed}`;
      const [a, b] = r.start;
      assert.ok(cuts(a, b) && pegsOf(r.step).includes(a) && pegsOf(r.step).includes(b), where);
      const all = (strings) => Array(r.cakes).fill(strings).flatMap(piecesOf);
      const fair = (strings) => (r.kind === 'share' ? shareOut(all(strings), r.people).fair : piecesOf(strings).length === 8 && new Set(piecesOf(strings).map((p) => Math.round(areaOf(p)))).size === 1);
      assert.ok(!fair([r.start]), where);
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
        while (g.st().count < g.st().need) g.press();
        g.tap(g.st().goal);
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
  g.until(() => g.said(LINES.uneven) === 1);
  assert.ok(!/sai|wrong/i.test(vi[LINES.uneven] + en[LINES.uneven]));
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

test('a string is laid with two touches or one pull of the finger, and a touch on its end takes it up again', async () => {
  const g = await open(1);
  g.tap('c0p6', 'c0p66');
  assert.deepEqual(g.st().strings, [[[6, 66]]]);
  g.tap('c0p6'); // the end at peg 6 is free, and the hand holds it at 66
  assert.deepEqual(g.st().strings, [[]]);
  g.tap('c0p12');
  assert.deepEqual(g.st().strings, [[[66, 12]]]);
  g.tap('c0p66', 'c0p60'); // a pull moves the other end
  assert.deepEqual(g.st().strings, [[[12, 60]]]);
  g.tap('c0p12');
  g.tap('c0p60'); // the same peg two times: the string is away
  assert.deepEqual(g.st().strings, [[]]);
  g.tap('c0p6', 'c0p18');
  assert.deepEqual(g.st().strings, [[]], 'two pegs of one side');
  // The finger shows the loose string, and it goes when the finger is up.
  assert.ok(g.s.workPull('c0p6', getEntity(g.s.state, 'cat-banh:board0').position));
  g.run(0.1);
  assert.ok(getEntity(g.s.state, 'cat-banh:loose'));
  g.s.workPull('c0p6', null);
  g.run(0.1);
  assert.ok(!getEntity(g.s.state, 'cat-banh:loose'));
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
  g.press();
  assert.equal(g.said(LINES.part), 0);
  g.tap(g.st().goal);
  assert.equal(g.said(LINES.over), 1);
  g.until(() => g.st().count === 0);
  g.run(2);
  g.press();
  g.tap(g.st().goal);
  const e = g.heard.find((x) => x.textKey === LINES.part);
  assert.equal(e.params.p.key, 'tet.frac.up.1');
});

test('the looks: pieces, pegs, strings, and bowls, and no person sits in front of another face', () => {
  const [p] = piecesOf(EIGHTHS);
  const piece = pieceOf(p, [0, 0], 0.35);
  for (const key of [piece.look, bowlKey(piece.points, 0.42), BOARD(ONE, 6), BOARD(THREE, 4), 'tet:nut', stringOf([0, 0], [3, 4]).look]) assert.ok(tetThing(tetLook(key)).parts.length, key);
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

test('the lines: warm and short, both languages, no digit, no question', () => {
  for (const key of [...words(LINES), ...Object.keys(vi).filter((k) => k.startsWith('tet.frac.'))]) {
    for (const t of [vi, en]) assert.ok(t[key] && !/\d|[?]/.test(t[key].replace(/\{\w+\}/g, '')), key);
    for (const sentence of vi[key].split(/[.!:]/)) assert.ok(sentence.trim().split(/\s+/).length <= 14, vi[key]);
  }
});
