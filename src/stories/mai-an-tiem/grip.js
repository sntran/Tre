// The finger on a thing that one pulls longer (#246): the edge of a bed, or the top of a culm. What counts is how far the finger
// went since it took the thing, so that a finger on the foot of a post does not make the bed jump. No DOM.
// drag(id, at, now): the finger is at the place at now, or null at its end; now() gives the size. The answer is { from (the
// size at the start), a, b (the first and the last place) }, or null. pull(id, a, b, now) is the same at the end of the pull;
// it can come after the drags, or alone (a quick finger).
export function createGrip() {
  let g = null; // { id, a, from, over }
  return {
    drag(id, at, now) {
      if (!at) { if (g) g.over = true; return null; }
      if (!g || g.over || g.id !== id) g = { id, a: at, from: now(), over: false };
      return { from: g.from, a: g.a, b: at };
    },
    pull(id, a, b, now) {
      const from = g?.id === id ? g.from : now();
      const first = g?.id === id ? g.a : a;
      g = null;
      return { from, a: first, b };
    },
  };
}
