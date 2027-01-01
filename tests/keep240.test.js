// A save that nobody loses (#240): the file to keep, the way in, and the note of a save that is gone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileName, fileText, readKept, placeOf, goneNames } from '../src/core/keep.js';
import { exportCode, SaveError } from '../src/core/save.js';
import { storyProfile } from '../src/core/story.js';
import { load } from './helpers.js';

const grades = load('data/config/game.json').grades;
const NOW = new Date(2027, 0, 31, 20).getTime();
const child = () => ({ ...storyProfile({ name: 'x', profile: { name: 'Lan', lang: 'vi', seed: 7, grade: 2, flags: { 'chapter1.end': true, 'lang.round': true } }, steps: [] }) });
const reason = (fn) => { try { fn(); return null; } catch (e) { assert.ok(e instanceof SaveError); return e.reason; } };

test('the name of the file says the game, the child, and the day, in letters that each device takes', () => {
  assert.equal(fileName('Lan', NOW), 'Tre-Lan-2027-01-31.json');
  assert.equal(fileName('Bé Na', NOW), 'Tre-Bé-Na-2027-01-31.json');
  assert.equal(fileName('../a:b*?"', NOW), 'Tre-a-b-2027-01-31.json');
  assert.equal(fileName('🙂', NOW), 'Tre-em-2027-01-31.json');
});

test('the file brings the whole adventure back after the browser was cleaned, and the code of today still works', () => {
  const p = child();
  const back = readKept(fileText(p, NOW), { grades });
  assert.deepEqual(back, JSON.parse(JSON.stringify(p)));
  assert.deepEqual(readKept(`\uFEFF${fileText(p, NOW)}\n`, { grades }), back, 'a program of Windows adds a mark at the start');
  assert.deepEqual(readKept(exportCode(p, NOW), { grades }), back);
});

test('a file that is not ours says why, and never goes in', () => {
  assert.equal(reason(() => readKept('hello', { grades })), 'json');
  assert.equal(reason(() => readKept('{"a":1}', { grades })), 'format');
  assert.equal(reason(() => readKept(fileText(child(), NOW).slice(0, -40), { grades })), 'json');
  const bad = JSON.parse(fileText(child(), NOW));
  bad.profile.hero.name = 'x'.repeat(5000);
  assert.equal(reason(() => readKept(JSON.stringify(bad), { grades })), 'shape');
  const vi = load('i18n/vi.json');
  for (const r of ['json', 'format', 'shape', 'size', 'newer', 'prefix', 'checksum', 'characters', 'version', 'migration', 'data']) assert.ok(vi[`parent.code.error.${r}`], r);
});

test('on another device one touch is enough; the parent chooses only when the same child is there or no place is left', () => {
  const p = child();
  assert.equal(placeOf(p, [], 4), 'new');
  assert.equal(placeOf(p, [{ id: 'other' }], 4), 'new');
  assert.equal(placeOf(p, [{ id: p.id }], 4), 'same');
  assert.equal(placeOf(p, [{ id: 'a' }, { id: 'b' }], 2), 'full');
});

test('the first page speaks about a lost save only when no child is left on the device', () => {
  assert.deepEqual(goneNames({ a: 'Lan' }, []), ['Lan']);
  assert.deepEqual(goneNames({ a: 'Lan', b: 'Lan', c: 'Minh' }, []), ['Lan', 'Minh']);
  assert.deepEqual(goneNames({ a: 'Lan' }, [{ id: 'b' }]), []);
  assert.deepEqual(goneNames({}, []), []);
  assert.deepEqual(goneNames(undefined, []), []);
});

test('the browser is asked to keep the storage after a finished work, never at the first touch', () => {
  const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  assert.match(src('ui/village.js'), /case 'growth':\s*askToStay\(\);/);
  for (const f of ['start.js', 'main.js', 'ui/first.js', 'ui/title.js', 'ui/app.js']) assert.doesNotMatch(src(f), /askToStay|storage\.persist/);
});

// On an iPad the page on the home screen has its own empty storage: a card that only says "add Tre to the home screen" loses the adventure.
test('on an iPad the file comes before the home screen, and the first page there opens it', () => {
  for (const code of ['vi', 'en']) {
    const words = load(`i18n/${code}.json`);
    assert.match(words['home.step.apple.1'], /tệp|file/);
    assert.match(words['home.step.apple.4'], /tệp|file/);
  }
  const title = readFileSync(new URL('../src/ui/title.js', import.meta.url), 'utf8');
  assert.match(title, /gone\.length \|\| \(atHome\(\) && !profiles\.length\)/);
});
