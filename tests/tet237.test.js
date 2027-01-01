// The morning of Tết at the end of the second story (issue 237, faults 14 to 16): everybody has cake, the red paper opens, and
// the cut has other numbers than before the king.
import test from 'node:test';
import assert from 'node:assert/strict';
import { childAfter, playTo } from './lang-child.js';
import { getEntity } from '../src/core/world/state.js';
import { createRng } from '../src/core/rng.js';
import { roundsOf, tetRounds, waysOf, piecesOf, shareOut } from '../src/works/cat-banh/rules.js';
import { harder } from '../src/stories/lang-lieu/host.js';
import { LETTERS, pageOf, pagesOf } from '../src/world/endpages.js';
import { tetLook } from '../src/world/tetthings.js';
import { load } from './helpers.js';

const [vi, en] = [load('i18n/vi.json'), load('i18n/en.json')];

test('the cut of Tết has other numbers of cakes and people than the cut before the king, and the strings of the help are fair', () => {
  for (let grade = 0; grade <= 5; grade++) {
    const id = (r) => (r.kind === 'share' ? `${r.cakes}/${r.people}` : r.kind);
    const king = roundsOf(harder(grade).grade, createRng('king')).map(id);
    for (const r of tetRounds(grade)) {
      assert.ok(!king.includes(id(r)), `grade ${grade}: ${id(r)} was before the king`);
      const pieces = Array.from({ length: r.cakes }, () => piecesOf(waysOf(r.parts))).flat();
      const s = shareOut(pieces, r.people);
      assert.ok(s.fair && !s.left.length, `grade ${grade}: ${id(r)}`);
      for (const t of [vi, en]) assert.ok(t[`tet.cat.ask.${r.cakes}${r.people}`]);
    }
  }
});

for (const grade of [0, 3, 5]) test(`grade ${grade}: each person in the yard has a piece in the hands, and the red paper opens`, async () => {
  const g = childAfter('night', { grade });
  const fed = new Set();
  const had = new Set();
  let all = [];
  let pages = 0;
  const step = g.s.step;
  g.s.step = () => {
    step();
    const tet = g.s.workState('tet');
    if (!tet) return;
    if (tet.guests.length >= 9) all = ['hero', 'npc:grandma', ...tet.guests];
    for (const e of g.s.state.entities) if (/^tet:bit\d/.test(e.id) && tet.fed === all.length) {
      // The picture is the judge: the piece is at the hands of this person.
      const who = all.map((id) => ({ id, p: getEntity(g.s.state, id).position })).sort((a, b) => Math.hypot(a.p.x - e.position.x, a.p.z - e.position.z) - Math.hypot(b.p.x - e.position.x, b.p.z - e.position.z))[0];
      if (Math.hypot(who.p.x - e.position.x, who.p.z - e.position.z) < 1.6 && e.position.y - who.p.y > 1 && getEntity(g.s.state, who.id).arm) had.add(who.id);
    }
    if (tet.fed) fed.add(tet.fed);
  };
  playTo(g, 'end');
  assert.equal(all.length, 11, 'the child, bà, eight guests, and Lang Liêu');
  assert.ok(fed.has(all.length));
  assert.deepEqual([...had].sort(), [...all].sort(), 'a piece in each hand');
  assert.equal(g.said('tet.day.more'), 1);
  pages = g.heard.filter((e) => e.type === 'open' && e.screen === 'storyEnd' && e.cmd?.story === 'li-xi').length;
  assert.equal(pages, 1, 'the red paper opened');
  assert.ok(g.done('red') && pagesOf(g.profile).includes('li-xi'), 'it is in the notebook');
  // It lies there, and a touch opens it again.
  g.run(3);
  for (let i = 0; i < 10 && g.box; i++) g.read();
  g.run(2);
  g.s.command({ type: 'tap', target: { work: 'red' } });
  g.run(1);
  assert.equal(g.box?.cmd?.story, 'li-xi', 'a touch opens it again');
});

test('the picture in the red paper: Lang Liêu and the cake of this child, and a short wish', () => {
  const { figures } = load('data/figures.json');
  for (const [id, page] of Object.entries(LETTERS)) {
    assert.equal(pageOf(id), page);
    const items = page.items({ tet: { 'goi-banh': { cakes: [{ n: 3, crook: 2 }] } } });
    for (const i of items) assert.ok(i.thing ? tetLook(i.thing) : figures[i.look], i.look ?? i.thing);
    assert.ok(items.some((i) => i.look === 'lang-lieu-king'));
    assert.match(items.find((i) => /^tet:goi/.test(i.thing ?? '')).thing, /:3:4:2$/, 'the cake of this child');
    for (const k of [page.top, page.title, page.line]) assert.ok(vi[k] && en[k] && vi[k].split(/(?<=[.!?])\s+/).every((s) => s.split(/\s+/).length <= 14), k);
  }
});
