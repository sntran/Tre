// The voice on each kind of device (#239): a good voice, no voice, a list with a Vietnamese voice that says nothing, and a voice
// that never ends. The browser is a small copy with a clock of the test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lab } from './mouth-lab.js';
import { deviceOf, readTime, heldTime, LIST_WAIT } from '../src/core/mouth.js';

const LINE = 'Cháu đấy à? Vào đây với bà, bà kể cho cháu nghe.';
const VI = { name: 'Linh', lang: 'vi-VN', localService: true };
const EN = { name: 'Samantha', lang: 'en-US', localService: true };

const ends = (l, line = {}) => { const out = { at: null }; l.mouth.say({ text: LINE, code: 'vi', onEnd: () => { out.at ??= l.now(); }, ...line }); return out; };

test('a good voice says each line to its end, one after the other', () => {
  const l = lab({ voices: [EN, VI] });
  const [a, b] = [ends(l), ends(l)];
  l.run(60000);
  assert.deepEqual(l.said.map((x) => x.voice.name), ['Linh', 'Linh']);
  assert.ok(a.at < b.at && b.at < 15000);
  assert.equal(l.mouth.hears('vi'), 'yes');
  assert.equal(l.mouth.busy(), false);
});

test('an English voice never reads a Vietnamese line, and a Vietnamese voice never reads an English one', () => {
  const l = lab({ voices: [EN] });
  const a = ends(l);
  l.run(30000);
  assert.equal(l.said.length, 0);
  assert.ok(a.at);
  assert.equal(l.mouth.hears('vi'), 'no');
  ends(l, { code: 'en' });
  l.run(1000);
  assert.equal(l.said[0].voice.name, 'Samantha');
  const v = lab({ voices: [VI] });
  ends(v, { code: 'en' });
  v.run(30000);
  assert.equal(v.said.length, 0);
});

test('with no voice, a bubble stays until a touch, the first quick touch does not take it away, and nothing waits for ever', () => {
  const l = lab();
  assert.equal(l.mouth.hears('vi'), 'wait');
  l.run(LIST_WAIT + 1);
  assert.equal(l.mouth.hears('vi'), 'no');
  const a = ends(l, { hold: true });
  l.run(300);
  l.mouth.touch();
  assert.equal(a.at, null, 'the child has not read it yet');
  l.run(readTime(LINE));
  assert.equal(a.at, null, 'it stays');
  l.mouth.touch();
  assert.ok(a.at, 'a touch ends it');
  const from = l.now();
  const b = ends(l, { hold: true });
  l.run(60000);
  assert.ok(b.at - from <= heldTime(LINE) && heldTime(LINE) <= 20000);
  // A line of a talk box needs no touch here: the arrow of the box ends it.
  const c = ends(l);
  const at = l.now();
  l.run(60000);
  assert.ok(c.at - at <= readTime(LINE) + 1);
});

test('a voice that is in the list and says nothing: the line is read, and after two lines the game knows it', () => {
  for (const how of ['empty', 'hang']) {
    const l = lab({ voices: [VI], how });
    let news = 0;
    l.mouth.onChange(() => { news += 1; });
    const a = ends(l, { hold: true });
    l.run(4000);
    assert.equal(a.at, null, `${how}: the line stays for a child who reads`);
    l.mouth.touch();
    ends(l, { hold: true });
    l.run(60000);
    assert.equal(l.mouth.hears('vi'), 'no', how);
    assert.equal(news, 1, 'the page hears it one time');
    const n = l.said.length;
    ends(l);
    l.run(60000);
    assert.equal(l.said.length, n, 'the silent voice gets no more lines');
    // The parent installed the voice: the list changes, and the voice has a new chance.
    l.mouth.listed();
    assert.equal(l.mouth.hears('vi'), 'yes');
  }
});

test('a voice that never ends holds nobody for ever', () => {
  const l = lab({ voices: [VI], how: 'endless' });
  const [a, b] = [ends(l), ends(l)];
  l.run(60000);
  assert.ok(a.at && b.at && b.at < 40000, `${a.at} ${b.at}`);
  assert.equal(l.mouth.hears('vi'), 'yes', 'it made a sound');
});

test('a browser that holds the voice back before the first touch does not make the voice silent', () => {
  const l = lab({ voices: [VI], how: 'held' });
  ends(l);
  ends(l);
  ends(l);
  l.run(60000);
  assert.equal(l.said.length, 3);
  assert.equal(l.mouth.hears('vi'), 'yes');
});

test('a list that comes late: the first line waits for it, and the voice says it', () => {
  const l = lab({ voices: [VI], late: 700 });
  ends(l);
  l.run(700);
  l.mouth.listed();
  l.run(100);
  assert.equal(l.said.length, 1);
  assert.ok(l.said[0].t <= 701);
});

test('the parent says "no": the device says no Vietnamese line, until the parent says "yes"', () => {
  const l = lab({ voices: [VI] });
  l.mouth.told('vi', 'no');
  ends(l);
  l.run(30000);
  assert.equal(l.said.length, 0);
  l.mouth.told('vi', 'yes');
  ends(l);
  l.run(30000);
  assert.equal(l.said.length, 1);
});

test('a recorded line always wins, also in the queue and also when the parent heard no voice; a file that is gone leaves the line to the device', () => {
  const l = lab({ voices: [VI] });
  ends(l);
  ends(l, { file: 'audio/vi/a.mp3' });
  ends(l, { file: 'audio/vi/gone.mp3' });
  l.run(60000);
  assert.deepEqual(l.played, ['audio/vi/a.mp3', 'audio/vi/gone.mp3']);
  assert.equal(l.said.length, 2);
  l.mouth.told('vi', 'no');
  ends(l, { file: 'audio/vi/a.mp3' });
  assert.equal(l.played.length, 3);
});

test('a stop ends all lines, and each one still tells its end one time', () => {
  for (const how of ['good', 'endless', 'empty']) {
    const l = lab({ voices: [VI], how });
    let n = 0;
    for (let i = 0; i < 3; i++) l.mouth.say({ text: LINE, code: 'vi', onEnd: () => { n += 1; } });
    l.run(1);
    l.mouth.stop();
    assert.equal(l.mouth.busy(), false);
    l.run(60000);
    assert.equal(n, 3, how);
  }
});

test('the help fits the device', () => {
  const ua = {
    android: 'Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 Chrome/130.0 Safari/537.36',
    chromebook: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 Chrome/130.0 Safari/537.36',
    windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36',
    mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
    other: 'Mozilla/5.0 (X11; Linux x86_64) Firefox/130.0',
  };
  for (const [k, userAgent] of Object.entries(ua)) assert.equal(deviceOf({ userAgent }), k);
  assert.equal(deviceOf({ userAgent: ua.mac, maxTouchPoints: 5 }), 'ipad', 'an iPad says that it is a Mac');
});
