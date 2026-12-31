// The marks on the screen over the world (#53): the stars of the goals, the arrows at the edge of
// the screen, and the bubbles of the lines of the people. What is on the screen must not hide what
// the child needs: a mark never sits on a control (the stick, the buttons), a star never sits on
// the hero, and a bubble never covers the hero or a star (#56). Pure: screen pixels in, screen
// pixels out; the village (src/ui/village.js) draws them.

// A box on the screen: { x0, y0, x1, y1 } (pixels, y down).
export const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

// Move a box up until it overlaps none of the boxes (the controls are at the bottom of the screen,
// so up is always free). Return the new box.
export function upOutOf(box, boxes, gap = 4) {
  let b = { ...box };
  for (let n = 0; n < boxes.length + 1; n++) {
    const hit = boxes.find((o) => overlaps(b, o));
    if (!hit) break;
    const dy = b.y1 - (hit.y0 - gap);
    b = { x0: b.x0, x1: b.x1, y0: b.y0 - dy, y1: b.y1 - dy };
  }
  return b;
}

// The box of a star over a target at the screen point p (the star stands on the point): 34 x 34,
// with the small face of its person in its disc (#62).
export const STAR = 34;
export const starBox = (p) => ({ x0: p.x - STAR / 2, y0: p.y - STAR, x1: p.x + STAR / 2, y1: p.y });

// Where a star goes: over its point, but off the controls, and over the head of the hero when the
// point is on the hero (a person next to the hero). hero: the box of the hero, or null. A star under the small map
// goes to the left of it (#225: nobody saw the star of Lang Liêu there, and a touch opened the map). corner: the box
// of the small map, or null.
export function placeStar(p, { controls = [], hero = null, corner = null } = {}) {
  let b = starBox(p);
  if (hero && overlaps(b, hero)) {
    const dy = b.y1 - (hero.y0 - 2);
    b = { ...b, y0: b.y0 - dy, y1: b.y1 - dy };
  }
  b = upOutOf(b, controls);
  if (corner && overlaps(b, corner)) b = { ...b, x0: corner.x0 - 2 - STAR, x1: corner.x0 - 2 };
  return { x: (b.x0 + b.x1) / 2, y: b.y1 };
}

// The middle of the face of the owner of a mat (#203): under the lowest corner of the mat, so that the face
// never covers a sack on the mat. With the hero there, it is beside the right or the left corner. corners: the
// corners of the mat on the screen; size: the width of the face; hero: the box of the hero, or null.
export function ownerSpot(corners, size, hero = null) {
  const most = (key, sign) => corners.reduce((a, b) => (sign * b[key] > sign * a[key] ? b : a));
  const half = size / 2;
  const spots = [
    { x: most('y', 1).x, y: most('y', 1).y + half },
    { x: most('x', 1).x + half, y: most('x', 1).y },
    { x: most('x', -1).x - half, y: most('x', -1).y },
  ];
  const free = (p) => !hero || !overlaps({ x0: p.x - half, x1: p.x + half, y0: p.y - half, y1: p.y + half }, hero);
  return spots.find(free) ?? spots[0];
}

// The box of an arrow at the edge of the screen, turned any way: its tip is at the edge, and its
// star with the face lies inside of it, on the side away from the tip.
export function arrowBox(p) {
  const x = p.x - 24 * Math.cos(p.angle ?? 0);
  const y = p.y - 24 * Math.sin(p.angle ?? 0);
  return { x0: x - 24, y0: y - 24, x1: x + 24, y1: y + 24 };
}

// Arrows at the edge for targets in about the same direction (#72: the arrow of the healer was
// under the arrow of the smith, and the child did not find her face): the arrow slides along its
// edge, one arrow wide at a time, to a place where no other arrow is. edge: { x, y, angle } on the
// edge of the box { left, right, top, bottom }; placed: the arrows before it. Return the edge point.
// The stars of the side puzzles (the marks 'mark-side' of the world): a side star says its own line,
// and has no face of a person of the story (#139: "But I already helped the healer! I want someone
// NEW."). by: the person of the puzzle, for the line. Map cells, as the stars of the story.
export function sideMarks(entities) {
  return entities.filter((e) => e.look === 'mark-side' && e.position && !e.hidden).map((e) => {
    const pots = e.id === 'pz:mark:pots';
    // person: the person of the puzzle; a tap on the star is a tap on that person, so that the
    // riddle starts (#181: "Ở đây có một câu đố.", and then nothing started).
    return { x: e.position.x / 2, y: e.position.z / 2, h: e.position.y / 2 + 0.6, id: e.id, who: null, thing: pots ? 'pot' : null, face: pots ? null : 'traveler', by: pots ? 'healer' : null, person: pots ? 'npc:healer' : 'pz:traveler', key: pots ? 'star.side.pots' : 'star.side', main: false, side: true };
  });
}

// The markers on the edge of the screen (#139: six faces on the left edge, and the chickens under
// them): at most max, the step of the story first, then the nearest to the hero (map cells). The
// others are on the map of the village. items: [{ m: { x, y, main }, ... }].
export const EDGE_MAX = 3;
export function edgeFew(items, hero, max = EDGE_MAX) {
  const far = (m) => Math.hypot(m.x - hero.x, m.y - hero.y);
  return [...items].sort((a, b) => Number(Boolean(b.m.main)) - Number(Boolean(a.m.main)) || far(a.m) - far(b.m)).slice(0, max);
}

export const ARROW_GAP = 48; // pixels between the middles of two arrows
const SLIDE = 4; // pixels of one step along the edge
// keep: the boxes that an arrow never goes under (the small map, the buttons, the stick; #196: a tap
// on the arrow opened the map). The arrow slides along the edge of the box, also around a corner, to
// the nearest place that is free.
export function spreadArrow(edge, placed, box, keep = []) {
  const free = (q) => placed.every((o) => Math.hypot(o.x - q.x, o.y - q.y) >= ARROW_GAP)
    && !keep.some((o) => overlaps(arrowBox(q), o));
  if (free(edge)) return edge;
  const w = box.right - box.left;
  const h = box.bottom - box.top;
  const all = 2 * (w + h);
  // The way along the edge, clockwise from the top left corner, and back to a point.
  const along = Math.abs(edge.y - box.top) < 1 ? edge.x - box.left
    : Math.abs(edge.x - box.right) < 1 ? w + edge.y - box.top
      : Math.abs(edge.y - box.bottom) < 1 ? w + h + box.right - edge.x
        : 2 * w + h + box.bottom - edge.y;
  const at = (s) => {
    const d = ((s % all) + all) % all;
    if (d <= w) return { x: box.left + d, y: box.top };
    if (d <= w + h) return { x: box.right, y: box.top + d - w };
    if (d <= 2 * w + h) return { x: box.right - (d - w - h), y: box.bottom };
    return { x: box.left, y: box.bottom - (d - 2 * w - h) };
  };
  for (let d = SLIDE; d <= all / 2; d += SLIDE) {
    for (const s of [along + d, along - d]) {
      const q = { ...edge, ...at(s) };
      if (free(q)) return q;
    }
  }
  return edge;
}

// The longest time of a line of a person who is not on the screen (seconds): the bubble waits at
// the edge only a short time.
export const AWAY_LIFE = 3;

// Where a bubble goes in a raid (#194: the lines covered the posts and the soldier while the child
// counted them). keep: the boxes that it never covers (the road, the posts, the enemies). Of all the
// places on the screen that are free of them, of the hero, the controls, the stars, and the minimap:
// the place where it was before (last), else the one nearest to the head of the person. With no free
// place it goes to the top of the screen, over the goal bar. Return as placeBubble.
export function placeClear(head, w, h, { screen, hero = null, controls = [], stars = [], corner = null, keep = [], last = null }) {
  const margin = 8;
  const step = 8;
  const top = (screen.top ?? 0) + margin;
  const bottom = (screen.bottom ?? screen.h) - margin;
  const away = head.x < 0 || head.x > screen.w || head.y < (screen.top ?? 0) || head.y > screen.h;
  const taken = [...keep, ...controls, ...stars, ...(hero ? [hero] : []), ...(corner ? [corner] : [])];
  const free = (b) => b.x0 >= margin - 1 && b.x1 <= screen.w - margin + 1 && b.y0 >= top - 1 && b.y1 <= bottom + 1 && !taken.some((o) => overlaps(b, o));
  const box = (x, y0) => ({ x0: x - w / 2, x1: x + w / 2, y0, y1: y0 + h });
  const end = (b) => ({ ...b, away, tail: away ? { x: head.x, y: head.y } : null });
  if (last) {
    const b = { x0: last.x0, y0: last.y0, x1: last.x0 + w, y1: last.y0 + h };
    if (free(b)) return end(b);
  }
  const lo = margin + w / 2;
  const hi = screen.w - margin - w / 2;
  let best = null;
  for (let y0 = top; y0 + h <= bottom; y0 += step) {
    for (let x = lo; x <= hi + 0.5; x += Math.max(step, Math.min(24, hi - lo || step))) {
      const b = box(x, y0);
      const far = Math.hypot(x - head.x, y0 + h / 2 - head.y);
      if ((!best || far < best.far) && free(b)) best = { b, far };
    }
  }
  return end(best?.b ?? box(Math.max(lo, Math.min(hi, head.x)), margin));
}

// Where a bubble goes. head: the screen point over the head of the person; w, h: the size of the
// bubble; screen: { w, h, top (the bottom of the HUD), bottom (the top of the controls) }; hero: the
// box of the hero, or null; controls: the boxes of the controls. The bubble stands over the head,
// and stays on the screen: a person off the screen talks from the edge nearest to the person, with
// a tail toward the person. A bubble never covers the hero: it goes over the hero, or under the
// hero when there is no room over it. A bubble never covers a star (#56): it goes to the other side
// of its person (the side away from the star, or under the feet). stars: the boxes of the stars and
// the arrows; foot: the screen point of the feet of the person, or null. A bubble never covers the
// work of an open task (#64: the hint of the woodcutter lay over the stem, and a tap on the stem hit
// the bubble): it goes higher, over the work, or to the other side of its person. work: the boxes of
// the work. A bubble never goes under the minimap in the top corner (#98: it covered the end of
// "Khúc này dài quá"): it goes to the left of it, or under it. corner: the box of the minimap, or
// null. Return { x0, y0, x1, y1, away, tail } (tail: the screen point of the person when away, else
// null).
export function placeBubble(head, w, h, { screen, hero = null, controls = [], stars = [], foot = null, work = [], corner = null }) {
  const margin = 8;
  const top = screen.top ?? 0;
  const bottom = screen.bottom ?? screen.h;
  const away = head.x < 0 || head.x > screen.w || head.y < top || head.y > bottom + h;
  const clampX = (x) => Math.max(margin + w / 2, Math.min(screen.w - margin - w / 2, x));
  const clampY = (y1) => Math.max(top + margin + h, Math.min(bottom - margin, y1));
  const x = clampX(head.x);
  let b = { x0: x - w / 2, x1: x + w / 2, y1: clampY(head.y) };
  b.y0 = b.y1 - h;
  if (hero && overlaps(b, hero)) {
    // Over the hero, or under the hero when the top of the screen is too near.
    const over = hero.y0 - 4;
    const y1 = over - h >= top + margin ? over : hero.y1 + 4 + h;
    b = { ...b, y0: y1 - h, y1 };
  }
  b = upOutOf(b, controls);
  const star = stars.find((o) => overlaps(b, o));
  if (star && !away) {
    // The other side of the person: beside the head, away from the star, then under the feet.
    const gap = 6;
    const low = (foot?.y ?? head.y + h) + gap;
    const lx = Math.min(head.x, star.x0) - gap;
    const rx = Math.max(head.x, star.x1) + gap;
    const left = { x0: lx - w, x1: lx, y0: head.y - h, y1: head.y };
    const right = { x0: rx, x1: rx + w, y0: head.y - h, y1: head.y };
    const under = { x0: x - w / 2, x1: x + w / 2, y0: low, y1: low + h };
    const sides = (star.x0 + star.x1) / 2 > head.x ? [left, right, under] : [right, left, under];
    const fits = (c) => c.x0 >= margin && c.x1 <= screen.w - margin && c.y0 >= top + margin && c.y1 <= bottom - margin;
    const free = (c) => fits(c) && !stars.some((o) => overlaps(c, o)) && !(hero && overlaps(c, hero)) && !controls.some((o) => overlaps(c, o));
    // No side is free (#201: the wide clue of a person of the way lay over the star at the edge, and the taps
    // on the star hit the bubble): beside the star, or over it.
    const covered = stars.filter((o) => overlaps(b, o));
    const x1 = Math.min(...covered.map((o) => o.x0)) - gap;
    const y1 = Math.min(...covered.map((o) => o.y0)) - gap;
    const beside = { ...b, x0: x1 - w, x1 };
    const higher = { ...b, y0: y1 - h, y1 };
    const other = [...sides, beside, higher].find((c) => free(c) && !(corner && overlaps(c, corner)));
    if (other) b = other;
  }
  const busy = away ? null : work.find((o) => overlaps(b, o));
  if (busy) {
    const gap = 6;
    const fits = (c) => c.x0 >= margin && c.x1 <= screen.w - margin && c.y0 >= top + margin && c.y1 <= bottom - margin;
    const free = (c) => fits(c) && !work.some((o) => overlaps(c, o)) && !stars.some((o) => overlaps(c, o)) && !(hero && overlaps(c, hero)) && !controls.some((o) => overlaps(c, o));
    // Higher: over the top of all the work under the bubble, at its place or over the head.
    const over = Math.min(...work.filter((o) => o.x1 > b.x0 && o.x0 < b.x1).map((o) => o.y0)) - gap;
    const higher = { ...b, y0: over - h, y1: over };
    const overHead = { x0: head.x - w / 2, x1: head.x + w / 2, y0: over - h, y1: over };
    // The other side of the person: beside the head, away from the work.
    const lx = Math.min(head.x, busy.x0) - gap;
    const rx = Math.max(head.x, busy.x1) + gap;
    const left = { x0: lx - w, x1: lx, y0: head.y - h, y1: head.y };
    const right = { x0: rx, x1: rx + w, y0: head.y - h, y1: head.y };
    const sides = (busy.x0 + busy.x1) / 2 > head.x ? [left, right] : [right, left];
    const other = [higher, overHead, ...sides].find(free);
    if (other) b = other;
  }
  if (corner && overlaps(b, corner)) {
    const gap = 4;
    const left = { ...b, x0: corner.x0 - gap - w, x1: corner.x0 - gap };
    const y0 = corner.y1 + gap;
    b = left.x0 >= margin ? left : { ...b, y0, y1: y0 + h };
  }
  return { ...b, away, tail: away ? { x: head.x, y: head.y } : null };
}
