// The rows of rice before the king have words (issue 237, fault 11): "Nothing says that each row is ten grains from one
// sack." The child hears what a row is, sees the rows, and then hears the question.
import test from 'node:test';
import assert from 'node:assert/strict';
import { childAfter } from './lang-child.js';
import { LINES } from '../src/stories/lang-lieu/chon-gao/data.js';

for (const grade of [0, 2, 3, 5]) test(`grade ${grade}: what a row is, and then the question`, async () => {
  const g = childAfter('hill', { grade });
  g.meet('npc:hung-king', () => g.s.workState('dang-banh'), { sec: 200 });
  g.work('dang-banh', () => g.s.workState('chon-gao')?.key === 'choose');
  g.run(4);
  const rows = g.s.workState('chon-gao').rows;
  assert.ok(rows.every((n) => n > 0), 'the rows lie there');
  const said = g.heard.filter((e) => e.type === 'open' && e.textKey?.startsWith('lang.rice.')).map((e) => e.textKey);
  const how = LINES.choose.how[g.s.workState('chon-gao').scale > 1 ? 1 : 0];
  assert.ok(said.includes(how), said.join());
  assert.ok(said.indexOf(how) < said.indexOf(LINES.choose.ask), said.join());
});
