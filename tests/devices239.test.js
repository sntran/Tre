// A child of grade 1 plays the whole first story, and four devices say its lines (#239): a good voice, no voice at all, a voice in
// the list that says nothing, and a voice that never ends. The session waits for the slowest of the four. No line waits for ever, no
// English voice reads a line, and on a device with no voice each bubble stays long enough for a child who reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playEra } from './era.js';
import { lab } from './mouth-lab.js';
import { spokenText } from './voice-run.js';
import { createVoiceQueue, bubbleLine } from '../src/core/bubblevoice.js';
import { heldTime, readTime, TOUCH_FROM } from '../src/core/mouth.js';
import { STEP } from '../src/core/story.js';

const EN = { name: 'Samantha', lang: 'en-US', localService: true };
const VI = { name: 'Linh', lang: 'vi-VN', localService: true };
const DEVICES = { good: { voices: [EN, VI] }, none: { voices: [EN] }, empty: { voices: [EN, VI], how: 'empty' }, endless: { voices: [EN, VI], how: 'endless' } };
const MOST_WAIT = 25; // seconds: the longest line, or the longest stay of a line that is read

// A device with the queue of the bubbles, as in src/ui/village.js.
function deviceOf(name) {
  const l = lab(DEVICES[name]);
  const queue = createVoiceQueue();
  const turns = [];
  let now = null;
  const end = () => { now = null; l.mouth.stop(); };
  return {
    name, turns, said: l.said, mouth: l.mouth,
    offer(line) { if (queue.offer(line, Boolean(now) || l.mouth.busy(), l.now() / 1000, now?.line ?? null) === 'cut') end(); },
    deed: (n) => queue.deed(n),
    touch: () => l.mouth.touch(),
    busy: () => Boolean(now) || queue.size() > 0,
    step() {
      l.run(STEP * 1000);
      if (now || l.mouth.busy()) return;
      const line = queue.next(false, l.now() / 1000);
      if (!line) return;
      const turn = { line, from: l.now(), to: null, text: spokenText(line.key, line.params) };
      turns.push(turn);
      now = turn;
      l.mouth.say({ text: turn.text, code: 'vi', hold: !line.talk, onEnd: () => { turn.to ??= l.now(); if (now === turn) now = null; } });
    },
  };
}

test('a child comes through the first story on four devices, and nothing waits for ever', async () => {
  const devices = Object.keys(DEVICES).map(deviceOf);
  let session = null;
  const r = await playEra({
    grade: 1, seed: 7,
    hear(e, s) {
      session = s;
      if (e.type === 'deed') for (const d of devices) d.deed(e.n);
      const line = e.type === 'open' && e.screen === 'callout' ? bubbleLine(e) : null;
      if (line) for (const d of devices) d.offer({ ...line });
    },
    onSend: () => { for (const d of devices) d.touch(); },
    onStep() {
      for (const d of devices) d.step();
      session?.voiceIs(devices.some((d) => d.busy()));
    },
  });
  assert.ok(r.ok, 'the end of the story');
  assert.ok(r.session.profile.flags['chapter1.end']);
  for (const d of devices) {
    for (let i = 0; i < 120 / STEP && d.busy(); i++) d.step();
    assert.equal(d.busy(), false, `${d.name}: the queue is empty at the end`);
    assert.ok(d.turns.length > 100, `${d.name}: ${d.turns.length} lines`);
    const slow = d.turns.filter((t) => t.to === null || t.to - t.from > MOST_WAIT * 1000).map((t) => `${t.line.key} ${t.to - t.from}`);
    assert.deepEqual(slow, [], `${d.name}: a line that holds the others`);
    assert.ok(d.said.every((x) => x.voice.name === 'Linh'), `${d.name}: only a Vietnamese voice`);
  }
  const by = Object.fromEntries(devices.map((d) => [d.name, d]));
  assert.deepEqual(Object.values(by).map((d) => d.mouth.hears('vi')), ['yes', 'no', 'no', 'yes']);
  assert.equal(by.none.said.length, 0);
  assert.equal(by.empty.said.length, 2, 'after two silent lines the game reads');
  for (const t of by.none.turns) assert.ok(t.to - t.from <= heldTime(t.text) + 100, t.line.key);
  assert.ok(by.none.turns.some((t) => t.to - t.from >= readTime(t.text) * TOUCH_FROM));
});
