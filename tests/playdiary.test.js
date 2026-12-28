// The play diary (#204, src/core/playdiary.js): its lines, what it never holds, the stops and the touches
// with no effect, the page of the parent, the limits of the device, and the tool that reads a diary
// (tools/robot/diary.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlayDiary, changedNothing, readDiary, checkDiary, sumDiary, keepDiaries, hearTouch, errorFields, planText, wayOf, HEAD, MAX_BYTES } from '../src/core/playdiary.js';
import { wayOfPlay, lawsOf } from '../tools/robot/diary.mjs';
import { runHeadless } from './story-run.js';
import { playEra } from './era.js';
import { STEP } from './restless.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const texts = new Set(Object.keys(JSON.parse(read('i18n/vi.json'))));
// A diary with a clock of the test.
function diaryAt(meta = { grade: 0, lang: 'vi', screen: '390x844', touch: true, version: 'dev', date: '2026-09-29' }, opts = {}) {
  let now = 0;
  const d = createPlayDiary(meta, { clock: () => now, isKey: (k) => texts.has(k), ...opts });
  return { d, go: (s) => { now += s; d.step(); }, get now() { return now; } };
}
const kinds = (d, kind) => d.records.filter((r) => r.kind === kind);

test('each entry of a diary is one line, and the reader gives it back', () => {
  const { d, go } = diaryAt();
  d.state({ goal: 'quest.horse.iron', map: 'phu-dong', x: 10.4, y: 20.6, near: 'smith', task: 'trial-share', plan: { form: 'share', n: 59, k: 5, sizes: [1, 2] } });
  go(3);
  const r = d.touch('tap', { on: 'person', who: 'smith' });
  d.did('talk', r);
  d.touch('press', { act: 'put', on: 'sack' }, 7);
  d.answer({ id: 7, act: 'put', done: true });
  d.result('attempt', { task: 'trial-share', skill: 'math.div.share', ok: false, off: 2 });
  go(1);
  d.end();
  const back = readDiary(d.text());
  assert.equal(d.text().split('\n')[0], HEAD);
  assert.deepEqual(back.filter((x) => x.bad), []);
  assert.deepEqual(back[0], { t: 0, kind: 'start', grade: 0, lang: 'vi', screen: '390x844', touch: '1', version: 'dev', date: '2026-09-29' });
  assert.deepEqual(back.find((x) => x.kind === 'task'), { t: 0, kind: 'task', id: 'trial-share', plan: 'form:share,n:59,k:5,sizes:1+2' });
  assert.deepEqual(back.find((x) => x.kind === 'tap'), { t: 3, kind: 'tap', on: 'person', who: 'smith', did: 'talk' });
  assert.deepEqual(back.find((x) => x.kind === 'press'), { t: 3, kind: 'press', act: 'put', on: 'sack', did: 'put' });
  assert.equal(back.find((x) => x.kind === 'result').off, 2);
  assert.deepEqual(checkDiary(d.text(), { texts }), []);
});

test('a name, a typed text, and the text of an error have no place in a diary', () => {
  const { d } = diaryAt({ grade: 1, lang: 'vi', name: 'Bống Bang', screen: 'Bống', version: 'Su', date: '1' });
  d.say('Con chào bà ạ');
  d.say(null);
  d.state({ goal: 'Bống Bang', map: 'phu-dong', x: 1, y: 1, near: 'Nguyễn Bống', plan: { who: 'Bống Bang' }, task: 'trial-share' });
  d.touch('tap', { on: 'Bống', who: 'chị Bống' });
  d.touch('button', { what: 'Mít Ướt' });
  d.result('quiz', { skill: 'câu hỏi của mẹ', ok: true, answer: 'mười hai', name: 'Bống' });
  d.error(new TypeError('Bống Bang is not a function'));
  const text = d.text();
  assert.doesNotMatch(text, /B[ốo]ng|M[íi]t|Su\b|chào|mười/i);
  assert.deepEqual(checkDiary(text, { texts, names: ['Bống Bang', 'Bống', 'Mít Ướt', 'Su'] }), []);
  assert.equal(kinds(d, 'line').every((r) => r.key === 'text'), true);
});

test('the check finds a name, a typed text, and a sentence in a diary', () => {
  const good = `${HEAD}\n0 start grade=1 lang=vi\n3 line key=quest.horse.iron\n`;
  assert.deepEqual(checkDiary(good, { texts, names: ['Su', 'Mít'] }), []);
  for (const [bad, names] of [
    [`${good}4 tap on=person who=Su\n`, ['Su']],
    [`${good}4 tap on=person who=chị Su\n`, []],
    [`${good}4 line key=chao.ba.a\n`, []],
    [`${good}4 name Su\n`, []],
    [`${good}4 line key=quest.horse.iron text=Mít\n`, []],
    [`${good}Mẹ hỏi con: 3 + 4 = ?\n`, []],
  ]) assert.ok(checkDiary(bad, { texts, names }).length > 0, bad);
});

test('a diary of real plays of the game holds only keys and names of the code', async () => {
  for (const name of ['raid-soldiers', 'mentor-share', 'event-duck', 'nghe', 'trial-healer', 'practice-xom-ruong']) {
    const story = JSON.parse(read(`tests/stories/${name}.json`));
    const hero = 'Tí Sún Răng';
    const calf = 'Bánh Đa Kê';
    story.profile = { ...story.profile, hero: { ...(story.profile?.hero ?? {}), name: hero }, friendNames: { nghe: calf } };
    const { d, go } = diaryAt();
    let touched = 0;
    await runHeadless(story, { onSession: (s) => {
      s.listen((e) => {
        go(0.5);
        if (e.type === 'open') d.say(e.textKey ?? null, 2);
        const r = d.touch('press', { act: e.act ?? 'talk', on: e.id }, 1);
        hearTouch(d, r, [e]);
        touched += 1;
        const p = s.state.entities.find((x) => x.id === 'hero')?.position;
        const work = s.taskHere();
        if (p) d.state({ goal: s.workGoal(), map: s.map.id, x: p.x / 2, y: p.z / 2, near: s.persons()[0]?.ref, task: work, plan: s.state.entities.find((x) => x.id === `zone:${work}`)?.zone.plan });
      });
    } });
    d.end();
    assert.ok(touched > 5, name);
    assert.deepEqual(checkDiary(d.text(), { texts, names: [hero, calf] }), [], name);
  }
});

test('a stop is more than 15 seconds with no touch, with the goal, the person, and the last line', () => {
  const { d, go } = diaryAt();
  d.state({ goal: 'quest.horse.iron', map: 'phu-dong', x: 1, y: 1, near: 'smith' });
  d.say('quest.horse.iron');
  go(14);
  d.touch('tap', { on: 'ground', did: 'walk' });
  assert.equal(kinds(d, 'stop').length, 0);
  go(22);
  d.touch('tap', { on: 'ground', did: 'walk' });
  const [stop] = kinds(d, 'stop');
  assert.deepEqual([stop.s, stop.goal, stop.near, stop.said], [22, 'quest.horse.iron', 'smith', 'quest.horse.iron']);
  // A finger that stays on the screen, a scene of the legend, and a time away from the game are no stop.
  go(10); d.active(); go(10); d.active();
  d.away(); go(300); d.back(300); go(5);
  d.touch('tap', { on: 'ground', did: 'walk' });
  assert.equal(kinds(d, 'stop').length, 1);
  // A stop at the end of the play counts.
  go(40);
  d.end();
  assert.equal(kinds(d, 'stop').length, 2);
});

test('three touches one after the other that change nothing are a run; a change ends the run', () => {
  const { d, go } = diaryAt();
  for (let i = 0; i < 4; i++) { d.touch('press', { act: 'put' }, i); go(1); }
  go(3);
  d.touch('tap', { on: 'person', who: 'smith' });
  d.did('talk');
  go(1);
  assert.deepEqual(kinds(d, 'dead').map((r) => [r.n, r.what]), [[4, 'press:put']]);
  for (let i = 0; i < 2; i++) { d.touch('tap', { on: 'miss' }); go(3); }
  d.touch('tap', { on: 'ground', did: 'walk' });
  go(3);
  assert.equal(kinds(d, 'dead').length, 1);
  // A press that waits for a walk is not a dead press when its act comes.
  d.touch('press', { act: 'take' }, 9);
  d.answer({ id: 9, wait: true });
  go(5);
  d.answer({ id: 9, act: 'take', done: true });
  assert.equal(kinds(d, 'press').at(-1).did, 'take');
});

test('a tap whose answer comes some steps later is no dead tap: the walk, the act of the hands, and a line (#209)', () => {
  const { d, go } = diaryAt();
  const tap = (fields, route = null) => d.touch('tap', fields, null, route);
  // The hero starts one step after the tap; a new tap turns the way that the hero walks.
  const way = {};
  const star = tap({ on: 'star', who: 'teacher' });
  d.walks(null); go(0.05); d.walks(way);
  assert.equal(star.did, 'walk');
  const again = tap({ on: 'ground' }, way);
  d.walks(way); go(0.05);
  assert.equal(again.did, undefined, 'the old way is no answer');
  d.walks({});
  assert.equal(again.did, 'walk');
  // The hands take the rod after the tap on it.
  const rod = tap({ on: 'thing', who: 'rod' }, null);
  go(0.2);
  d.answer({ id: null, act: 'take', done: true });
  assert.equal(rod.did, 'take');
  // A line at once is an answer; a line that comes much later is not.
  const said = tap({ on: 'person', who: 'healer' });
  go(0.1); d.say('quest.horse.iron'); go(3);
  assert.equal(said.did, 'say');
  const late = tap({ on: 'place' });
  go(1.5); d.say('quest.horse.iron'); go(3);
  assert.equal(late.did, 'none');
  // The hero does not take the answer of the world for a tap beside it.
  const miss = d.touch('tap', { on: 'miss' });
  d.walks({}); go(3);
  assert.equal(miss.did, 'none');
  assert.equal(kinds(d, 'dead').length, 0);
});

test('in a play of a child, no tap that moves the hero or the hands goes into the diary as a tap that changes nothing (#209)', async () => {
  let now = 0;
  let session = null;
  const d = createPlayDiary({ grade: 1, lang: 'vi', version: 'dev' }, { clock: () => now });
  const hero = () => session.state.entities.find((e) => e.id === 'hero');
  const taps = [];
  await playEra({ grade: 1, turns: 40, finger: true, mistakes: true,
    onSend: (cmd, s) => {
      session = s;
      if (cmd.type !== 'tap') return;
      const { x, z } = hero().position;
      taps.push({ r: d.touch('tap', { on: cmd.target.person ? 'person' : cmd.target.thing ? 'thing' : 'ground' }, null, hero().route ?? null), t: now, x, z, target: JSON.stringify(cmd.target) });
    },
    hear: (e) => {
      if (e.type !== 'press') return;
      d.answer(e);
      const last = taps.at(-1);
      if (last && e.done && now - last.t < 1) last.acted = e.act;
    },
    onStep: () => {
      if (!session) return;
      now += STEP;
      d.step();
      d.walks(hero().route);
      const last = taps.at(-1);
      if (last && now - last.t < 1 && Math.hypot(hero().position.x - last.x, hero().position.z - last.z) > 1) last.moved = true;
    } });
  now += 5;
  d.step();
  assert.ok(taps.length > 25, `${taps.length} taps`);
  assert.deepEqual(taps.filter((x) => (x.moved || x.acted) && changedNothing(x.r)).map((x) => `${x.t.toFixed(1)} ${x.target} ${x.acted ?? 'walk'}`), []);
});

test('a line that the next line or a touch cuts has a mark; a line that ends has none', () => {
  const { d, go } = diaryAt();
  const end = d.say('quest.horse.iron', 5);
  go(2);
  end();
  d.say('quest.horse.forge', 5);
  go(1);
  d.cut();
  d.say('quest.horse.rice', 5);
  go(1);
  d.touch('tap', { on: 'ground' });
  d.cut();
  // A device with no voice sends no end: the time of the line ends it.
  d.say('quest.free', 2);
  go(4);
  d.cut();
  assert.deepEqual(kinds(d, 'line').map((r) => r.cut ?? null), [null, 'line', 'touch', null]);
});

test('the frames: one line for each ten seconds, with the mean and the lowest second', () => {
  const { d, go } = diaryAt();
  for (let i = 0; i < 30 * 8; i++) { go(1 / 30); d.frame(); }
  for (let i = 0; i < 10 * 3; i++) { go(1 / 10); d.frame(); }
  const [f] = kinds(d, 'fps');
  assert.ok(f.mean > 20 && f.mean < 30, String(f.mean));
  assert.ok(f.low >= 9 && f.low <= 11, String(f.low));
});

test('the place of an error goes in, and its text does not', () => {
  const err = new TypeError('x of Su');
  err.stack = 'TypeError: x of Su\n    at frameBody (http://a.test/src/ui/village.js:1234:5)';
  assert.deepEqual(errorFields(err), { type: 'TypeError', at: 'village.js:1234' });
  assert.deepEqual(errorFields('Su'), { type: 'Error', at: null });
});

test('the numbers of a task and the way of the stick are short words', () => {
  assert.equal(planText({ form: 'share', n: 59, x: { key: 'a' }, list: [1, 2], text: 'a b' }), 'form:share,n:59,list:1+2');
  assert.equal(planText(null), null);
  assert.deepEqual([[1, 0], [0, 1], [-1, -1]].map(([x, y]) => wayOf(x, y)), ['e', 's', 'nw']);
});

test('the page of the parent: how long, what is done, the three longest stops, and what came again', () => {
  const { d, go } = diaryAt();
  d.state({ goal: 'quest.horse.iron', map: 'phu-dong', x: 1, y: 1, near: 'smith' });
  for (const s of [20, 60, 30, 16]) { go(s); d.touch('tap', { on: 'ground', did: 'walk' }); }
  d.state({ goal: 'quest.horse.forge', part: true });
  d.state({ goal: 'quest.horse.rice', part: false });
  for (let i = 0; i < 5; i++) { go(4); d.touch('press', { act: 'put' }); }
  go(4);
  d.result('raid', { raid: 'soldiers', won: true });
  d.away(); go(100); d.back(100);
  d.end();
  const s = sumDiary(d.text());
  assert.equal(s.seconds, 20 + 60 + 30 + 16 + 24);
  assert.deepEqual(s.finished, ['quest.horse.iron']);
  assert.equal(s.raids, 1);
  assert.deepEqual(s.stops.map((x) => x.s), [60, 30, 20]);
  assert.deepEqual(s.again.map((a) => [a.what, a.n, a.nothing]), [['press:put', 5, 5], ['tap:ground', 4, 0]]);
  assert.equal(s.errors, 0);
});

test('the device keeps the diaries of seven days, at most 1 MB, and one diary has an end', () => {
  const day = 24 * 60 * 60 * 1000;
  const now = 100 * day;
  const list = [0, 1, 6, 8, 30].map((n) => ({ id: `d${n}`, at: now - n * day, bytes: 1000 }));
  assert.deepEqual(keepDiaries(list, now).keep.map((d) => d.id), ['d0', 'd1', 'd6']);
  const big = [0, 1, 2].map((n) => ({ id: `b${n}`, at: now - n * day, bytes: MAX_BYTES * 0.4 }));
  assert.deepEqual(keepDiaries(big, now).drop.map((d) => d.id), ['b2']);
  const { d } = diaryAt(undefined, { most: 2000 });
  for (let i = 0; i < 500; i++) d.touch('tap', { on: 'ground', did: 'walk' });
  assert.equal(d.full, true);
  assert.equal(d.records.at(-1).kind, 'full');
  assert.ok(d.text().length <= 2100);
});

test('the tool finds each planned stop, run, cut line, slow place, and law', () => {
  const { d, go } = diaryAt();
  d.state({ goal: 'quest.horse.iron', map: 'phu-dong', x: 1, y: 1, near: 'smith' });
  const planned = [18, 25, 40];
  for (const s of planned) { go(s); d.touch('tap', { on: 'ground', did: 'walk' }); }
  for (let i = 0; i < 3; i++) { go(3); d.touch('press', { act: 'put' }); }
  go(3);
  d.touch('tap', { on: 'ground', did: 'walk' });
  d.say('quest.horse.iron', 5);
  go(1);
  d.cut();
  for (let i = 0; i < 90; i++) { go(1 / 8); d.frame(); }
  d.end();
  const records = readDiary(d.text());
  const way = wayOfPlay(records);
  assert.deepEqual(way.filter((x) => x.mark === 'STOP').map((x) => Number(/^(\d+) s/.exec(x.text)[1])), planned);
  assert.deepEqual(['DEAD', 'CUT', 'SLOW'].map((m) => way.filter((x) => x.mark === m).length), [1, 1, 1]);
  assert.deepEqual(lawsOf(records).map((x) => x.law), ['deadPress']);
});

test('sixty touches that lead nowhere are a law of the diary; an act of the button starts the count again (#209)', () => {
  const { d, go } = diaryAt();
  const touches = (n) => { for (let i = 0; i < n; i++) { go(2); d.touch('tap', { on: 'ground', did: 'walk' }); } };
  touches(40);
  go(1);
  d.touch('press', { act: 'take', did: 'take' });
  touches(40);
  assert.deepEqual(lawsOf(readDiary(d.text())).map((x) => x.law), []);
  go(1);
  d.touch('press', { act: 'look', did: 'look' });
  touches(20);
  assert.deepEqual(lawsOf(readDiary(d.text())).map((x) => x.law), ['noWay']);
});

test('the game writes the diary only through ctx.diary, which is null with the switch off', () => {
  for (const f of ['village', 'app', 'quiz']) {
    for (const m of read(`src/ui/${f}.js`).matchAll(/ctx\.diary(\?\.|\b)[^\n]*/g)) assert.match(m[0], /^ctx\.diary\?\./, m[0]);
  }
  // The diary of the device never reads the text of a button, and it goes to no network.
  assert.doesNotMatch(read('src/ui/playdiary.js'), /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|\.textContent|\.innerText|\.value\b/);
});

test('a tap on an animal has the answer of the animal (#209)', () => {
  const { d, go } = diaryAt();
  d.touch('tap', { on: 'pet' });
  d.did('pet');
  go(3);
  d.touch('tap', { on: 'pet' });
  go(3);
  assert.deepEqual(d.records.filter((r) => r.kind === 'tap').map((r) => r.did), ['pet', 'none']);
  assert.match(read('src/ui/village.js'), /'petted' \|\| ev\.type === 'answer'\) ctx\.diary\?\.did\('pet'\)/);
});
