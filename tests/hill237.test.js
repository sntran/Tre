// The way up the hill (#237): short, on a path that one sees, with the star at its next turn. At the top nothing is gone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getEntity } from '../src/core/world/state.js';
import { storyStars } from '../src/core/stars.js';
import { STEP } from '../src/core/story.js';
import { PATH, along } from '../src/stories/lang-lieu/carry.js';
import { childAfter, playTo, village, flagsTo } from './lang-child.js';

const ent = (g, id) => getEntity(g.s.state, id);
const starsOf = (g) => storyStars({ data: g.data, profile: g.profile, state: g.s.state, session: g.s, mapData: g.s.map, groundY: () => 0, top: (id) => (ent(g, id) ? 3 : null) });
const touch = (g, m) => g.s.command({ type: 'tap', target: { ground: { x: m.x, y: m.y, h: 0, thing: false, object: null, goal: true } } });
const pathOf = (g) => PATH.map(([x, y]) => { const [a, b] = g.data.world.at('nghia-linh', x, y); return { x: a, y: b }; });
function start(grade) {
  const g = childAfter('slept', { grade });
  playTo(g, 'carry');
  for (let i = 0; i < 20 && g.box; i++) g.read();
  g.run(0.5);
  return g;
}
for (const grade of [0, 5]) test(`grade ${grade}: one touch on the star, and the two are there in 15 seconds, always on the path`, () => {
  const g = start(grade);
  const way = pathOf(g);
  const cell = (id) => { const p = ent(g, id).position; return { x: p.x / 2, y: p.z / 2 }; };
  assert.ok(along(way, cell('hero')).d < 1, 'the child stands on the path');
  assert.ok(ent(g, 'lang:walker') && ent(g, 'lang:pole'));
  const [star, ...others] = starsOf(g);
  assert.ok(star?.main && !others.length);
  touch(g, star);
  const t0 = g.s.state.tick;
  g.run(20, () => {
    const c = cell('hero');
    const { s, d } = along(way, c);
    assert.ok(d < 2.5, `${d} cells from the path`);
    // The star is in front of the child on the path, never behind and never beside it.
    const [m] = starsOf(g);
    if (m && !g.done('hill') && Math.hypot(c.x - way.at(-1).x, c.y - way.at(-1).y) > 8) { assert.ok(along(way, m).d < 0.1, 'the star is on the path'); assert.ok(along(way, m).s > s, 'the star is ahead'); }
    return g.done('hill');
  });
  const sec = (g.s.state.tick - t0) * STEP;
  assert.ok(g.done('hill') && sec <= 17.5, `${sec} s`);
  for (const k of ['lang.carry.0', 'lang.carry.1', 'lang.carry.king', 'lang.carry.2']) assert.equal(g.said(k), 1, k);
});
test('no tree and no house stands before the two on the way', () => {
  const g = start(2);
  const way = pathOf(g);
  const az = g.s.viewAngle();
  // From the eye to the two: the ground that a thing of ten half blocks would cover.
  for (const o of g.s.map.layers.objects) {
    const box = { x: o.x + (o.w ?? 2) / 2, y: o.y + (o.h ?? 2) / 2 };
    if (Math.abs(box.x - way[0].x) > 60 || Math.abs(box.y - way[0].y) > 60) continue;
    for (let d = 0; d <= 8; d += 1) {
      const p = { x: box.x - Math.sin(az) * d, y: box.y - Math.cos(az) * d };
      assert.ok(along(way, p).d > 1.5, `${o.id} covers the path`);
    }
  }
});
test('at the top Lang Liêu lays the pole down, and the tray stands beside him until the king asks for it', () => {
  const g = start(2);
  touch(g, starsOf(g)[0]);
  const gaps = [];
  let last = null;
  const at = () => ['lang:walker', 'npc:lang-lieu-hill'].map((id) => ent(g, id)).find((e) => e && !e.hidden)?.position;
  g.run(25, () => {
    const p = at();
    if (!p) gaps.push('nobody');
    else if (last) gaps.push(Math.hypot(p.x - last.x, p.z - last.z));
    last = p && { ...p };
    return g.done('hill');
  });
  g.run(0.5);
  const now = at();
  assert.ok(Math.hypot(now.x - last.x, now.z - last.z) < 0.6, 'he stands where he went');
  assert.ok(gaps.every((d) => d < 1.5), 'he never jumps and never goes');
  const [tray, load, man] = ['lang:tray', 'lang:load', 'npc:lang-lieu-hill'].map((id) => ent(g, id));
  assert.ok(tray && load, 'the cakes are here');
  for (const e of [tray, load]) assert.ok(Math.hypot(e.position.x - man.position.x, e.position.z - man.position.z) < 9);
  g.meet('npc:hung-king', () => g.s.workState('dang-banh'));
  g.run(0.3);
  const tray2 = ent(g, 'dang-banh:tray');
  assert.ok(tray2 && !ent(g, 'lang:tray'), 'one tray');
  assert.ok(Math.hypot(tray2.position.x - tray.position.x, tray2.position.z - tray.position.z) < 1, 'it is still beside him');
});
test('a save from the long way, far from the hill, begins at the foot of the hill', () => {
  const g = village({ n: 4, clock: 4 * 1440 + 480, flags: flagsTo('carry'), at: ['du-lau', 18, 30] });
  g.run(1);
  const p = ent(g, 'hero').position;
  assert.ok(along(pathOf(g), { x: p.x / 2, y: p.z / 2 }).d < 1);
});
