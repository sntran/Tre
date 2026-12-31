// The voice of a device with no sound (#229): the lines of the bubbles and of the talks go through the real queue
// (src/core/bubblevoice.js) as the village does it, and each line takes the time that a voice takes. So a test sees
// which line is late after its picture, and which line of a choice comes after the choice.
import { readFileSync } from 'node:fs';
import { STEP } from '../../src/core/story.js';
import { bubbleLine, createVoiceQueue } from '../../src/core/bubblevoice.js';

const vi = JSON.parse(readFileSync(new URL('../../i18n/vi.json', import.meta.url), 'utf8'));
// The words of a line, with its params.
export const textOf = (key, params = {}) => (vi[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => (params[k]?.key ? textOf(params[k].key, params[k].params) : String(params[k] ?? 'An')));
const secondsOf = (text) => 0.6 + text.length * 0.085;

// said: the lines that the voice said: { key, id, at (its picture), start, end, talk, choice }.
export function createVoice(s) {
  const queue = createVoiceQueue();
  const said = [];
  let now = 0;
  let spoken = null;
  const cut = () => { if (spoken) { spoken.end = now; spoken.cut = true; } spoken = null; };
  return {
    said,
    now: () => now,
    // An event of the session, as the village takes it.
    hear(e) {
      if (e.type === 'open' && e.screen === 'callout') {
        const line = bubbleLine(e);
        if (line && queue.offer({ ...line, at: now }, Boolean(spoken), now) === 'cut') cut();
      } else if (e.type === 'open' && (e.screen === 'dialogue' || e.screen === 'say')) {
        queue.forget((l) => l.talk);
        if (spoken?.talk) cut();
        const items = [{ key: e.textKey }, ...(e.choices ?? []).map((c, i) => ({ key: c.textKey, choice: i }))];
        for (const x of items) queue.offer({ id: 'talk', talk: true, params: e.params ?? {}, kind: 'world', at: now, choice: null, ...x }, Boolean(spoken), now);
      } else if (e.type === 'close' && (e.screen === 'dialogue' || e.screen === 'say')) {
        queue.forget((l) => l.talk);
        if (spoken?.talk) cut();
      } else if (e.type === 'open') {
        // A card: the queue of the screen before is empty.
        queue.clear();
        cut();
      }
    },
    // One step of the world later.
    step() {
      now += STEP;
      s.voiceIs(Boolean(spoken) || queue.size() > 0);
      if (spoken && now >= spoken.end) spoken = null;
      const line = queue.next(Boolean(spoken), now);
      if (!line) return;
      spoken = { key: line.key, id: line.id, at: line.at, start: now, end: now + secondsOf(textOf(line.key, line.params)), talk: Boolean(line.talk), choice: line.choice ?? null };
      said.push(spoken);
    },
  };
}
