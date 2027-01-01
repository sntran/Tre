// The recording page (#239): its lines are the lines of the game, and its zip has the names that the game reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { recordLines, fileText, FILE } from '../tools/record-lines.mjs';
import { load } from './helpers.js';

const vi = load('i18n/vi.json');
const page = (f) => readFileSync(new URL(`../docs/reference/${f}`, import.meta.url), 'utf8');

test('150 lines, the most important first: no name of a child and no number that changes', () => {
  const lines = recordLines();
  assert.equal(readFileSync(FILE, 'utf8'), fileText(), 'run node tools/record-lines.mjs');
  assert.equal(lines.length, 150);
  assert.equal(new Set(lines.map((l) => l.key)).size, 150);
  for (const l of lines) {
    assert.ok(l.text && l.who && l.moment, l.key);
    assert.doesNotMatch(l.text, /[{\d]|\[\[/, l.key);
  }
  const place = (key) => lines.findIndex((l) => l.key === key);
  for (let n = 1; n <= 20; n++) assert.ok(place(`num.${n}`) >= 0 && place(`num.${n}`) < 30, `${vi[`num.${n}`]} is early`);
  assert.ok(lines.slice(0, 5).every((l) => l.who === 'Bà'));
  assert.ok(vi['quiz.try.again'].toLowerCase().includes('thử lại nhé') && place('quiz.try.again') < 50);
});

test('the page asks for no server, no library, and no other site', () => {
  const html = page('record.html');
  assert.doesNotMatch(html + page('record.js'), /https?:|import |type="module"/);
  for (const id of page('record.js').match(/el\('([a-z]+)'\)/g)) assert.ok(html.includes(`id="${id.slice(4, -2)}"`), id);
});

test('the zip has each sound under the key of its line, and index.json', () => {
  const root = vm.createContext({ TextEncoder, Uint8Array, RECORD_LINES: [] });
  vm.runInContext(page('record.js'), root);
  const { zip, pack, crc } = root.RecordZip;
  assert.equal(crc(new TextEncoder().encode('123456789')), 0xcbf43926);
  const sounds = [{ key: 'num.1', type: 'audio/mp4;codecs=mp4a.40.2', data: new Uint8Array([1, 2, 3]) }, { key: 'praise.1', type: 'audio/webm;codecs=opus', data: new Uint8Array(300).fill(7) }];
  const bytes = Buffer.from(zip(pack(sounds)));
  // Read it from its end, as a program does.
  const end = bytes.length - 22;
  assert.equal(bytes.readUInt32LE(end), 0x06054b50);
  let at = bytes.readUInt32LE(end + 16);
  const files = {};
  for (let k = 0; k < bytes.readUInt16LE(end + 10); k++) {
    assert.equal(bytes.readUInt32LE(at), 0x02014b50);
    const [sum, size, length, from] = [bytes.readUInt32LE(at + 16), bytes.readUInt32LE(at + 24), bytes.readUInt16LE(at + 28), bytes.readUInt32LE(at + 42)];
    const name = bytes.toString('utf8', at + 46, at + 46 + length);
    assert.equal(bytes.readUInt32LE(from), 0x04034b50);
    files[name] = bytes.subarray(from + 30 + length, from + 30 + length + size);
    assert.equal(crc(files[name]), sum);
    at += 46 + length;
  }
  assert.deepEqual(Object.keys(files), ['num.1.m4a', 'praise.1.webm', 'index.json']);
  assert.deepEqual([...files['num.1.m4a']], [1, 2, 3]);
  assert.deepEqual(JSON.parse(files['index.json']), { files: { 'num.1': 'num.1.m4a', 'praise.1': 'praise.1.webm' } });
  // The game reads the same form.
  for (const l of ['vi', 'en']) assert.ok(load(`audio/${l}/index.json`).files);
});
