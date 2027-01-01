// The speed of the picture (#240): on an old tablet the picture gets simpler by itself, before a child sees it stop. Pure logic: the
// village gives the time of each frame, and the renderer draws what the level says. A simple picture has fewer points, fewer shadows,
// and fewer plants, and never fewer things of a work (docs/ART.md).
export const PACE = Object.freeze({
  top: 2, // the simplest level
  window: 4, // seconds of frames for one look
  few: 20, // frames: with fewer, the look waits
  slow: 1000 / 25, // ms: a frame of 25 in a second is fast enough
  fast: 1000 / 50, // ms: so fast that the full picture can come back,
  long: 60, // after so many seconds, one time in a visit
  pause: 1000, // ms: a longer frame is a load or a page that was away, not a slow picture
});

// start: the level that this device needed the last time.
export function createPace(start = 0) {
  let level = Math.max(0, Math.min(PACE.top, Math.trunc(Number(start)) || 0));
  let sum = 0;
  let n = 0;
  let quick = 0;
  let back = false;
  const again = () => { sum = 0; n = 0; };
  return {
    get level() { return level; },
    // A frame that took so many ms. Return the new level when it changes, or null.
    frame(ms) {
      if (!(ms > 0)) return null;
      if (ms > PACE.pause) { again(); return null; }
      sum += ms;
      n += 1;
      if (sum < PACE.window * 1000 || n < PACE.few) return null;
      const mean = sum / n;
      const took = sum / 1000;
      again();
      quick = mean < PACE.fast ? quick + took : 0;
      if (mean > PACE.slow && level < PACE.top) level += 1;
      else if (level && !back && quick >= PACE.long) { level -= 1; back = true; quick = 0; } else return null;
      return level;
    },
  };
}

// What a level draws: dots (the most points of the screen for one point of the page), plants (the share of the small plants of the
// fields), shadows (of everybody, or of the child and the work only), flies (the fireflies of the night).
export const PICTURES = Object.freeze([
  Object.freeze({ dots: 2, plants: 1, shadows: true, flies: true }),
  Object.freeze({ dots: 1.25, plants: 0.5, shadows: true, flies: false }),
  Object.freeze({ dots: 1, plants: 0.25, shadows: false, flies: false }),
]);
