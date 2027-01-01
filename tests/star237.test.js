// A star that the child touches starts its work, also from the back of Nghé (#237).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getEntity } from '../src/core/world/state.js';
import { storyStars } from '../src/core/stars.js';
import { childAfter } from './lang-child.js';

const stars = (g) => storyStars({ data: g.data, profile: g.profile, state: g.s.state, session: g.s, mapData: g.s.map, groundY: () => 0, top: (id) => (getEntity(g.s.state, id) ? 3 : null) });
for (const [flag, name, more] of [['given', 'the seeds', {}], ['end', 'the cut', { tet: { lua: { day: -2 } } }]]) for (const rides of [false, true]) {
  test(`the star of ${name}: one touch ${rides ? 'on the back of Nghé' : 'on foot'} starts the work`, () => {
    const g = childAfter(flag, more);
    g.run(3);
    const hero = () => getEntity(g.s.state, 'hero');
    if (rides) {
      const n = getEntity(g.s.state, 'friend:nghe');
      Object.assign(n.position, { x: hero().position.x + 2, z: hero().position.z });
      g.s.command({ type: 'pet', id: 'friend:nghe' });
      g.run(0.3);
      for (let i = 0; i < 20 && !hero().riding; i++) { g.s.command({ type: 'ride', id: 'hero', mount: 'friend:nghe' }); g.run(0.5); }
      assert.ok(hero().riding);
    }
    const star = stars(g).find((m) => m.target === 'lang:lua');
    assert.ok(star, JSON.stringify(stars(g)));
    g.s.command({ type: 'tap', target: { ground: { x: star.x, y: star.y, h: 0, thing: false, object: null, goal: true } } });
    g.run(40, () => g.s.workState('gieo-thoc')?.sits);
    assert.ok(g.s.workState('gieo-thoc')?.sits, `${JSON.stringify(hero().position)} ${JSON.stringify(star)} ${JSON.stringify(g.s.action())}`);
    assert.ok(!hero().riding, 'the child stands beside the bed');
  });
}
