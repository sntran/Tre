// The way of a boat on the country map (#224): where it is, and what happens on the way. Pure functions, no DOM.
export const SAIL = 9; // seconds for the whole way, with no line
export const HOLD = 3.2; // the boat waits so long at each line, and longer while the voice says it
const lengths = (line) => line.slice(1).map((p, i) => Math.hypot(p.x - line[i].x, p.y - line[i].y));

// The point of a line ([{ x, y }]) at a part of its length (0 to 1), and the way that it goes there: { x, y, dx }.
export function pointOn(line, k) {
  const len = lengths(line);
  let left = Math.max(0, Math.min(1, k)) * len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < len.length; i++) {
    if (left <= len[i] || i === len.length - 1) {
      const t = len[i] ? Math.min(1, left / len[i]) : 0;
      const [a, b] = [line[i], line[i + 1]];
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x };
    }
    left -= len[i];
  }
  return { ...line[0], dx: 0 };
}

// way: { events: [{ at, ... }] }. A voyage goes on in steps: step(dt, voice) moves the boat, or waits at an event until
// its line is over. voice: the voice says the line now. tap() ends the line. Return the state { k, event (or null), done }.
export function createVoyage(way) {
  const list = [...way.events].sort((a, b) => a.at - b.at);
  let k = 0;
  let next = 0;
  let hold = 0;
  let event = null;
  return {
    step(dt, voice = false) {
      if (event) {
        hold += dt;
        if (hold < HOLD || voice) return this.state();
        event = null;
      }
      const to = list[next]?.at ?? 1;
      k = Math.min(to, k + dt / SAIL);
      if (k >= to && next < list.length) { event = list[next++]; hold = 0; }
      return this.state();
    },
    tap() { event = null; },
    state: () => ({ k, event, last: list[next - 1] ?? null, done: k >= 1 && !event }),
  };
}
