// A copy of a browser with a clock of the test, for the mouth of the game (#239). how: 'good', 'empty' (the voice is in the list
// and says nothing), 'hang' (it never begins), 'held' (the browser holds it back), 'endless' (it never ends).
import { createMouth } from '../src/core/mouth.js';

export function lab({ voices = [], how = 'good', late = 0 } = {}) {
  let t = 0;
  let n = 0;
  const jobs = new Map();
  const said = [];
  const played = [];
  const clock = { now: () => t, later: (ms, fn) => { jobs.set(++n, { at: t + Math.max(0, ms), fn }); return n; }, forget: (id) => jobs.delete(id) };
  let talk = null;
  const synth = {
    voices: () => (t >= late ? voices : []),
    say(x) {
      said.push({ ...x, t });
      talk = x;
      if (how === 'hang') return;
      if (how === 'held') { clock.later(1, () => x.ended(true)); return; }
      if (how === 'empty') { clock.later(5, () => x.ended()); return; }
      x.began();
      if (how === 'endless') return;
      clock.later(x.text.length * 70, () => { if (talk === x) x.ended(); });
    },
    cancel() { const x = talk; talk = null; if (x) clock.later(1, () => x.ended()); },
  };
  const file = { play: (url, ended, failed) => { played.push(url); clock.later(900, /gone/.test(url) ? failed : ended); }, stop() {} };
  const run = (ms) => {
    const to = t + ms;
    for (;;) {
      const first = [...jobs].filter(([, j]) => j.at <= to).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!first) break;
      jobs.delete(first[0]);
      t = Math.max(t, first[1].at);
      first[1].fn();
    }
    t = to;
  };
  return { mouth: createMouth({ clock, synth, file }), said, played, run, now: () => t };
}
