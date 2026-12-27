// The signs of the side things (#207): a small star of a riddle led a child of K back through the whole land,
// away from Gióng. The child taps each mark that is not the story at each step of the era: she never goes
// more than 40 blocks away from her place, no such mark is on the way when it is farther than that, and
// from the raid at Trâu Sơn to the title there is none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playEra } from './era.js';
import { load } from './helpers.js';
import { data } from './story-run.js';
import { sideSigns, SIGN_FAR } from '../src/core/stars.js';
import { getEntity } from '../src/core/world/state.js';

const { quests } = load('data/quests.json');
const LAST = new Set(['defend/boss', ...quests.filter((q) => q.id === 'farewell' || q.id === 'exam').flatMap((q) => q.steps.map((s) => `${q.id}/${s.id}`))]);

for (const grade of [0, 2]) {
  test(`a child of ${grade ? `grade ${grade}` : 'K'} who taps each side sign stays near the way of the story`, async () => {
    let goal = 'start';
    let tapped = '';
    let taps = 0;
    const wrong = new Set();
    const lines = [];
    const r = await playEra({
      grade, log: (x) => lines.push(x), onPart: (p) => { goal = p.goal ?? 'none'; },
      onTurn: async ({ session, io, raid }) => {
        const signs = sideSigns({ data, profile: session.profile, state: session.state, session });
        const at = () => { const p = getEntity(session.state, 'hero').position; return { x: p.x / 2, y: p.z / 2 }; };
        const from = at();
        for (const m of signs) {
          if (Math.hypot(m.x - from.x, m.y - from.y) >= SIGN_FAR) wrong.add(`${m.id} is far at ${goal}`);
          if (LAST.has(goal)) wrong.add(`${m.id} shows at ${goal}`);
          if (session.state.entities.some((e) => e.id === 'zone:trial-share' && !e.zone.done)) wrong.add(`${m.id} shows at the share`);
        }
        const m = signs.find((x) => tapped !== `${goal} ${x.id}`);
        if (!m || raid || session.screen) return;
        tapped = `${goal} ${m.id}`;
        taps += 1;
        await io.send({ type: 'tap', target: { person: m.person } });
        let most = 0;
        await io.advance(20, () => {
          most = Math.max(most, Math.hypot(at().x - from.x, at().y - from.y));
          return Boolean(session.screen);
        });
        if (most > SIGN_FAR) wrong.add(`${m.id} at ${goal} led ${Math.round(most)} blocks away`);
      },
    });
    assert.ok(r.ok, `stopped: ${lines.slice(-6).join('\n')}`);
    assert.ok(taps >= 2, `${taps} taps on a sign`);
    assert.deepEqual([...wrong], []);
  });
}
