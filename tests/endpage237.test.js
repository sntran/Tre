// The page of the end is read to its last word (#237): nobody speaks over it, and its button comes when the voice ended, or
// after a touch. A voice of a device is slow here: each line takes some hundred milliseconds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openPage, El } from './page.js';
import { load } from './helpers.js';
import { END_PAGES } from '../src/world/endpages.js';
import { DRAW_WAITS } from '../src/ui/retry.js';

const SLOW = 400;
// There is no renderer here: the tries of the picture do not keep the test open.
const { setTimeout: later } = globalThis;
globalThis.setTimeout = (fn, ms, ...a) => { const id = later(fn, ms, ...a); if (DRAW_WAITS.includes(ms)) id.unref(); return id; };
const { page, down } = openPage(() => Date.now());
const said = [];
Object.assign(window.speechSynthesis, {
  speaking: false,
  speak(u) { this.speaking = true; said.push({ text: u.text, cut: false }); this.end = setTimeout(() => { this.speaking = false; u.onend?.(); }, SLOW); },
  cancel() { if (this.speaking) said.at(-1).cut = true; clearTimeout(this.end); this.speaking = false; },
});
El.prototype.getContext = () => new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 1 }) : () => {}), set: () => true });
const { openEnd } = await import('../src/ui/storyend.js');
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const ctx = () => ({ ui: page, profile: { hero: { name: 'Na', look: {} }, flags: {} }, data: { figures: load('data/figures.json') } });
const buttons = () => page.querySelectorAll('button');
// The button of the child first, and then, one time for each story, the file to keep for the parents (#240).
const isEnd = (list) => { assert.equal(list.length, 2); assert.ok(list[0].classList.contains('end-ok')); assert.ok(!list[1].classList.contains('end-ok')); assert.ok(list[1].closest('.end-keep')); };

for (const id of Object.keys(END_PAGES)) {
  test(`the page of the end of ${id}: the voice says each line to its end, and then the button comes`, async () => {
    said.length = 0;
    openEnd(ctx(), id, { bamboo: true });
    await wait(SLOW * 2);
    assert.equal(buttons().length, 0, 'no button while the voice speaks');
    for (let i = 0; i < 60 && !buttons().length; i++) await wait(100);
    assert.equal(said.length, END_PAGES[id].truth ? 5 : 4); // the third story has a true line too (#249)
    assert.ok(said.every((l) => !l.cut), 'no line was cut');
    isEnd(buttons());
    page.replaceChildren();
  });
}
test('a touch on the page brings the button at once', async () => {
  openEnd(ctx(), 'lang-lieu', { bamboo: true });
  await wait(50);
  assert.equal(buttons().length, 0);
  down(page.querySelector('.end-page'));
  isEnd(buttons());
  page.replaceChildren();
  // Again from the notebook: no word for the parents.
  openEnd(ctx(), 'lang-lieu');
  await wait(50);
  down(page.querySelector('.end-page'));
  assert.equal(buttons().length, 1);
  page.replaceChildren();
});
test('the village is silent while a page lies over it, and its lines wait', async () => {
  const src = readFileSync(new URL('../src/ui/village.js', import.meta.url), 'utf8');
  assert.match(src, /if \(spoken \|\| paged\(\)\) return;\s*const line = voiceQueue\.next/);
  assert.match(src, /function endLine\(\) \{\s*if \(!paged\(\)\) stopVoice\(\);/);
  const { modals, registerModal } = await import('../src/ui/registry.js');
  const log = [];
  registerModal('test-237', async () => log.push('page'));
  await modals['test-237']({ activeVillage: { hushVoice: (o) => log.push(o?.page ? 'the voice of the page ends' : 'the old lines go') } });
  assert.deepEqual(log, ['the old lines go', 'page', 'the voice of the page ends']);
  delete modals['test-237'];
});
