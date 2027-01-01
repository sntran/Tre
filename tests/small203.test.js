// The small things of the first release (#203): the glow of a work ends with the work, the voice of the
// other language does not come back over the next line, the goals at Trâu Sơn, the words of the teacher,
// the figures from grade 3, and the words of Era 1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { load } from './helpers.js';
import { runHeadless, data } from './story-run.js';
import { getEntity } from '../src/core/world/state.js';
import { createI18n, otherLine } from '../src/core/i18n.js';
import { decimalWords } from '../src/core/mentoring.js';

const viDict = load('i18n/vi.json');
const enDict = load('i18n/en.json');
const vi = createI18n(viDict, 'vi', enDict);
const en = createI18n(enDict, 'en', viDict);

test('the glow around the things of the teacher ends with his thanks', async () => {
  const story = load('tests/stories/trial-scholar.json');
  let session = null;
  let cue = [];
  await runHeadless(story, {
    onSession: (s) => {
      session = s;
      s.listen((e) => { if (e.type === 'cue') cue = [...e.ids, ...e.spots]; });
    },
  });
  const zone = getEntity(session.state, 'zone:trial-scholar');
  assert.ok(session.profile.flags['trial.teacher.done'] || zone?.zone.done, 'the work is done');
  // Glow a rod by a help, as when the child waits, and end the work: no glow stays.
  while (session.screen) session.command({ type: 'next' });
  for (let i = 0; i < 30 * 12; i++) {
    session.step();
    if (session.screen) session.command({ type: 'next' });
  }
  assert.deepEqual(cue, [], 'no circle stays around the rods');
});

test('after the EN button and the arrow, the old line does not come back', async () => {
  const spoken = [];
  const said = [];
  globalThis.window = { addEventListener() {}, speechSynthesis: { speak: (u) => { spoken.push(u.text); said.push(u); }, cancel: () => { for (const u of said.splice(0)) u.onend?.(); }, getVoices: () => [{ name: 'Linh', lang: 'vi-VN', localService: true }, { name: 'Samantha', lang: 'en-US', localService: true }], speaking: false, pending: false } };
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  const real = globalThis.setTimeout;
  const clock = performance.now;
  let ms = 0;
  performance.now = () => ms;
  const timers = [];
  globalThis.setTimeout = (f) => { timers.push(f); return 0; };
  try {
    const { otherOnce } = await import('../src/ui/dialogue.js');
    const line = () => ({ dataset: {}, isConnected: true, textContent: 'câu một', lang: '', removeAttribute() { this.lang = ''; } });
    // The child stays on the page: the line comes back, and the voice says it.
    const stays = line();
    otherOnce({}, stays, 'num.1', {}, 'narrator');
    ms += 3000; // the voice says the line to its end
    window.speechSynthesis.cancel();
    for (const f of timers.splice(0)) f();
    assert.equal(stays.textContent, 'câu một');
    const count = spoken.length;
    // The child goes on to the next page: the line is gone, and the voice stays with the new page.
    const gone = line();
    otherOnce({}, gone, 'num.1', {}, 'narrator');
    gone.isConnected = false;
    const after = spoken.length;
    ms += 3000; // the voice says the line to its end
    window.speechSynthesis.cancel();
    for (const f of timers.splice(0)) f();
    assert.ok(count >= 2, 'the line that comes back is spoken');
    assert.equal(spoken.length, after, 'no voice of the old page');
  } finally {
    globalThis.setTimeout = real;
    performance.now = clock;
    delete globalThis.window;
    delete globalThis.SpeechSynthesisUtterance;
  }
});

test('the goals at Trâu Sơn: the fight, and then the bamboo', async () => {
  assert.equal(viDict['quest.defend.fight'], 'Cùng Gióng đánh giặc Ân.');
  assert.equal(viDict['quest.defend.bamboo'], 'Tìm một cây tre thật chắc cho Gióng.');
  const story = load('tests/stories/raid-boss.json');
  const goals = [];
  await runHeadless(story, {
    onSession: (s) => s.listen((e) => {
      if (e.type === 'hud' && goals.at(-1) !== s.workGoal()) goals.push(s.workGoal());
    }),
  });
  const seen = goals.filter(Boolean);
  assert.deepEqual(seen.slice(0, 2), ['quest.defend.fight', 'quest.defend.bamboo'], seen.join(', '));
});

test('the teacher says "con" in each of his lines, and he tells who puts the rest in the box', () => {
  const lines = data.mentors.addressLines.con;
  assert.equal(data.npcs.npcs.teacher.address, 'con');
  assert.deepEqual(lines, data.mentors.addressLines.em, 'the same lines as for the woodcutter');
  for (const key of lines) {
    assert.match(viDict[`${key}.con`], /\bcon\b|\bCon\b/, key);
    assert.ok(enDict[`${key}.con`], key);
  }
  for (const [key, text] of Object.entries(viDict)) if (/^(dlg\.teacher|teacher|scholar|mentor\.scholar|calling\.scholar)\./.test(key) || key.endsWith('.con')) assert.ok(!/cháu/i.test(text), `${key}: ${text}`);
  assert.match(viDict['dlg.teacher.trial.n3.share'], /Que thừa thì con bỏ vào hộp\./);
});

test('from grade 3, the box shows figures, and the voice reads the words', () => {
  const need = { x: decimalWords(128) };
  assert.equal(vi.t('mentor.scholar.need', need), 'Thầy cần một phẩy hai mươi tám bó lớn.');
  assert.equal(vi.t('mentor.scholar.need', need, { figures: true }), 'Thầy cần 1,28 bó lớn.');
  assert.equal(en.t('mentor.scholar.need', need, { figures: true }), 'I need 1.28 big bundles.');
  assert.equal(vi.t('mentor.scholar.need', { x: decimalWords(105) }, { figures: true }), 'Thầy cần 1,05 bó lớn.');
  assert.equal(vi.t('mentor.scholar.need', { x: decimalWords(200) }, { figures: true }), 'Thầy cần 2 bó lớn.');
  assert.equal(vi.t('horse.lump.enough', { n: { key: 'num.6' } }, { figures: true }).slice(0, 7), '6 miếng');
  // A word of a count, and a fraction, keep their words.
  assert.equal(vi.t('num.5', {}, { figures: true }), viDict['num.5']);
  assert.equal(vi.t('scholar.part.value', { x: { key: 'frac.say', params: { n: { key: 'num.2' }, d: { key: 'num.3' } } } }, { figures: true }), 'Thành hai phần ba.');
  // The other language has figures on the screen and words for the voice.
  assert.equal(otherLine(vi, en, 'mentor.scholar.need', need, null, false, true), 'I need 1.28 big bundles.');
  assert.ok(!/\d/.test(otherLine(vi, en, 'mentor.scholar.need', need, null, true, true)));
});

test('the words of Era 1: the village hall is "nhà làng", and the calling is "Học trò"', () => {
  for (const key of ['dlg.woodcutter.staffs.n2', 'share.rest', 'gift.thanks.elder', 'exam.place.dinh', 'hamlet.point.drum']) {
    assert.match(viDict[key], /nhà làng/i, key);
    assert.ok(!/đình/i.test(viDict[key]), key);
  }
  assert.equal(vi.plain(vi.t('dlg.giong.farewell.drum')), 'Tùng! Tùng! Tùng! Từ xa vọng lại tiếng trống ở nhà làng Phù Đổng: sứ giả của nhà vua đã trở về làng.');
  assert.equal(viDict['calling.scholar.name'], 'Học trò');
  assert.match(viDict['dlg.teacher.trial.done.n1'], /Con đếm que giỏi lắm!$/);
  for (const [key, text] of Object.entries(viDict)) assert.ok(!/nho sinh/i.test(text), `${key}: ${text}`);
});

test('each file of the screens imports the words of src/ui/i18n.js that it calls', () => {
  const names = [...readFileSync(new URL('../src/ui/i18n.js', import.meta.url), 'utf8').matchAll(/^export (?:function|const) (\w+)/gm)].map((m) => m[1]).filter((n) => n.length > 3);
  assert.ok(names.includes('setFigures'));
  for (const file of readdirSync(new URL('../src/ui/', import.meta.url)).filter((f) => f.endsWith('.js') && f !== 'i18n.js')) {
    const text = readFileSync(new URL(`../src/ui/${file}`, import.meta.url), 'utf8');
    for (const n of names) if (new RegExp(`(?<![\\w.])${n}\\(`).test(text)) assert.match(text, new RegExp(`(import|function|const)[^;]*\\b${n}\\b`), `${file}: ${n}`);
  }
});
