// The sheets of paper for the people who look at the game (#242, docs/play/), the same words behind the button of the parents, and
// the page that reads a play diary for me (docs/reference/diary.html).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { markdownToHtml } from '../src/core/markdown.js';
import { lookDiary, checkDiary } from '../src/core/playdiary.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const vi = JSON.parse(read('i18n/vi.json'));
const en = JSON.parse(read('i18n/en.json'));
const DIR = 'docs/play/';
const pictures = readdirSync(new URL(`../${DIR}pictures`, import.meta.url));

test('the sheet of a teacher and of a person who knows history: at most 15 questions, each with a picture, three boxes, and a true line of the game', () => {
  // A number or a part in a line ({n}, {p}) stands on the paper as the word that the child hears.
  const plain = (s) => s.normalize('NFC');
  const lines = Object.values(vi).filter((v) => typeof v === 'string').map((v) => plain(v).split(/\{\w+\}/));
  const said = (text) => lines.some((parts) => {
    const at = parts.map((p) => plain(text).indexOf(p));
    return at.every((x) => x >= 0) && parts.join('').length > 5;
  }) || lines.some((parts) => parts.length === 1 && parts[0].includes(plain(text)));
  for (const name of ['TEACHER.vi.md', 'TEACHER3.vi.md', 'HISTORY.vi.md', 'HISTORY3.vi.md']) {
    const md = read(DIR + name);
    const rows = md.split('\n').filter((l) => /^\| \d+ \|/.test(l));
    assert.ok(rows.length >= 10 && rows.length <= 15, `${name}: ${rows.length}`);
    for (const row of rows) {
      const pic = /pictures\/([\w-]+\.jpg)/.exec(row)?.[1];
      assert.ok(pictures.includes(pic), `${name}: ${pic}`);
      assert.match(row, /☐ Được ☐ Nên sửa ☐ Sai/, name);
      const line = /\*\*“(.+)”\*\*/.exec(row)?.[1];
      assert.ok(line && said(line), `${name}: a line of the game: ${line}`);
      assert.doesNotMatch(row, /\{\w+\}/, name);
    }
  }
});

test('the paper of the parents and the page behind the button say the same words, in both languages', () => {
  for (const [file, texts] of [['PARENTS.vi.md', vi], ['PARENTS.md', en]]) {
    const md = read(DIR + file);
    const keys = Object.keys(texts).filter((k) => k.startsWith('help.'));
    assert.ok(keys.length >= 16, file);
    for (const k of keys) assert.ok(md.includes(texts[k]), `${file}: ${k}`);
    for (const [, pic] of md.matchAll(/pictures\/([\w-]+\.jpg)/g)) assert.ok(pictures.includes(pic), `${file}: ${pic}`);
  }
  // The names of the buttons on the paper are the names on the screen.
  for (const [texts, lines] of [[vi, ['help.before.2', 'help.send.1']], [en, ['help.before.2', 'help.send.1']]]) {
    const all = lines.map((k) => texts[k]).join(' ');
    for (const k of ['about.open', 'parent.tab.playdiary', 'playdiary.switch', 'playdiary.save']) assert.ok(all.includes(texts[k]), `${k}: ${texts[k]}`);
  }
});

test('each picture of a sheet is used, and small', () => {
  const all = ['TEACHER.vi.md', 'TEACHER3.vi.md', 'HISTORY.vi.md', 'HISTORY3.vi.md', 'PARENTS.vi.md', 'PARENTS.md'].map((f) => read(DIR + f)).join('\n');
  for (const p of pictures) {
    assert.ok(all.includes(`pictures/${p}`), `${p} is on a sheet`);
    assert.ok(statSync(new URL(`../${DIR}pictures/${p}`, import.meta.url)).size < 80 * 1024, p);
  }
});

test('the reader of Markdown draws a picture and a new line in a cell, and lets no other mark through', () => {
  const html = markdownToHtml('| a | b |\n|---|---|\n| ![Hình 1](pictures/x.jpg) | một<br>**hai** <b>ba</b> |');
  assert.match(html, /<img src="pictures\/x\.jpg" alt="Hình 1">/);
  assert.match(html, /một<br><strong>hai<\/strong> &lt;b&gt;ba/);
});

test('I see in the diary of a play how long it was, where it stopped, the rows of dead touches, each work, and the last ten touches', () => {
  const text = `tre-diary 1
0 start grade=1 lang=vi screen=390x844 touch=1 version=dev date=2026-12-30
1 goal key=quest.trials.meet
2 place map=phu-dong x=10 y=20 near=grandma
3 tap on=person who=grandma did=talk
4 line key=dlg.grandma.intro.nghe
30 stop s=26 goal=quest.trials.meet near=grandma said=dlg.grandma.intro.nghe
31 goal key=quest.trials.five
33 place map=phu-dong x=40 y=22 near=teacher
34 task id=trial-scholar plan=n:20
40 result of=attempt task=trial-scholar skill=math.count.120 ok=0 first=1
50 result of=attempt task=trial-scholar skill=math.count.120 ok=1 first=0
60 press act=put did=none
61 press act=put did=none
62 press act=put did=none
62 dead n=3 what=press:put
70 away
170 back s=100
180 tap on=ground did=walk
`;
  assert.deepEqual(checkDiary(text), []);
  const d = lookDiary(text);
  assert.equal(d.seconds, 80, 'the time away does not count');
  assert.deepEqual([d.touches, d.nothing, d.ended], [5, 3, false]);
  assert.deepEqual(d.last, { t: 180, goal: 'quest.trials.five', task: 'trial-scholar', map: 'phu-dong', x: 40, y: 22, near: 'teacher', said: 'dlg.grandma.intro.nghe' });
  assert.deepEqual(d.dead.map((x) => [x.n, x.what, x.near, x.goal]), [[3, 'press:put', 'teacher', 'quest.trials.five']]);
  assert.deepEqual(d.works.map((w) => [w.id, w.tries, w.right, w.first]), [['trial-scholar', 2, 1, false]]);
  assert.deepEqual(d.stops.map((s) => [s.s, s.near]), [[26, 'grandma']]);
  assert.deepEqual(d.ten.map((r) => r.kind), ['tap', 'press', 'press', 'press', 'tap']);
});
