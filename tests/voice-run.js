// A mouth for a headless session (#237): it says the lines of the bubbles as the village does (src/ui/village.js,
// openScreen and stepVoice), with the same queue. slow: a voice that is so many times slower than a person, which is the
// same as hands that are so many times faster.
import { bubbleLine, createVoiceQueue } from '../src/core/bubblevoice.js';
import { STEP } from '../src/core/story.js';
import { load } from './helpers.js';

const texts = load('i18n/vi.json');
export const spokenText = (key, params = {}) => String(texts[key] ?? '').replace(/\{(\w+)\}/g, (_, k) => (params[k]?.key ? texts[params[k].key] ?? '' : String(params[k] ?? '')));
const NOT_WORK = new Set(['talk', 'look', 'ride', 'ride-off', 'sleep', 'call', 'gallop']);

// heard: the lines that the voice started, each one { key, params, judges (a judgment, a count), act (the act of the child that made it), last
// (the last act of the child at the start), wait (seconds from the line to its start), t }.
export function mouthOf(session, { slow = 3 } = {}) {
  const queue = createVoiceQueue();
  const heard = [];
  let [act, t, spoken, events] = [0, 0, null, []];
  const length = (line) => (0.6 + spokenText(line.key, line.params).length * 0.085) * slow;
  session.listen((ev) => events.push(ev));
  const listen = () => {
      t += STEP;
      const now = events;
      events = [];
      // The lines of one step belong to the act of this step.
      if (now.some((ev) => ev.type === 'press' && ev.done && !NOT_WORK.has(ev.act))) act += 1;
      for (const ev of now) {
        if (ev.type === 'deed') queue.deed?.(ev.n);
        if (ev.type !== 'open') continue;
        if (ev.screen !== 'callout') { queue.forget((l) => l.kind === 'line'); continue; }
        const line = bubbleLine(ev);
        if (!line) continue;
        line.made = { act, t };
        if (queue.offer(line, Boolean(spoken), t, spoken?.line ?? null) === 'cut') spoken = null;
      }
      if (spoken && t >= spoken.end) spoken = null;
      if (spoken) return;
      const line = queue.next(false, t);
      if (!line) return;
      spoken = { line, end: t + length(line) };
      const judges = line.happened || line.kind === 'world' || line.kind === 'count' || /^raid\.(monkeys\.)?(hit|miss|short|long|take|last|stopped|trap\.(wrong|right|snap))/.test(line.key);
      const { act: from, t: at } = line.made;
      heard.push({ key: line.key, params: line.params, judges: Boolean(judges), act: from, last: act, wait: t - at, t });
  };
  const { step } = session;
  session.step = (...a) => { const r = step(...a); listen(); return r; };
  return { heard };
}
