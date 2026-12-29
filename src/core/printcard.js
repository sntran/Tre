// The card of a new print (#214): the voice says "Tranh mới: …" and "Sổ tay của cháu đây" only while the card
// with the picture is on the screen, and the picture stays two seconds after the voice. Pure logic, no DOM.
//
// step({ shown, quiet, first, unsaid, saying, screen, line }): what to do with the card on the screen.
//   shown   the milliseconds since the card came
//   quiet   the milliseconds since the voice said the last word of the card (or since the card came)
//   first   the first card of all: it stays longer, because the voice says also what the notebook is
//   unsaid  a line of the card waits in the queue of the voice
//   saying  the voice says a line of the card now
//   screen  a screen opened over the card
//   line    a person says a line in a bubble
// Returns 'stay', 'go' (the card goes, and its lines stop with it), or 'back' (the same, and the card comes again
// later, because the voice did not say it to the end).
export const PRINT_STAY = 2000;
export const PRINT_LEAST = 5000;
export const FIRST_LEAST = 8000;

export function cardStep({ shown = 0, quiet = 0, first = false, unsaid = false, saying = false, screen = false, line = false }) {
  const open = unsaid || saying;
  if (screen) return open ? 'back' : 'go';
  // The line of a person takes the place of a card that the voice said, and of a card that it did not begin.
  if (line) return saying ? 'stay' : unsaid ? 'back' : quiet >= PRINT_STAY ? 'go' : 'stay';
  if (open) return 'stay';
  return quiet >= PRINT_STAY && shown >= (first ? FIRST_LEAST : PRINT_LEAST) ? 'go' : 'stay';
}

// Where the card is on the screen (#216: the card lay over the hero and over the person who spoke, and three of
// four children said that it was in the way).
//   card    { w, h } the size of the card (points)
//   frame   { x0, y0, x1, y1 } the free part of the screen: under the goal bar and over the big button
//   bodies  the boxes that the card never covers: { x0, y0, x1, y1 } of the hero, the person who speaks, and the
//           animal of the card, and the small map
//   last    { x, y } the place of the card now: it stays there while that place is free
// Returns { x, y }, the top left corner: the first free place from the top. With no free place, the one that
// covers the least.
export const CARD_PAD = 8;
const CARD_STEP = 12;
export function cardSpot(card, frame, bodies, last = null) {
  const covers = (x, y) => bodies.reduce((a, b) => a
    + Math.max(0, Math.min(x + card.w + CARD_PAD, b.x1) - Math.max(x - CARD_PAD, b.x0))
    * Math.max(0, Math.min(y + card.h + CARD_PAD, b.y1) - Math.max(y - CARD_PAD, b.y0)), 0);
  if (last && !covers(last.x, last.y)) return last;
  const right = Math.max(frame.x0, frame.x1 - card.w);
  const bottom = Math.max(frame.y0, frame.y1 - card.h);
  let best = null;
  for (let y = frame.y0; y <= bottom; y += CARD_STEP) {
    for (const x of [frame.x0, (frame.x0 + right) / 2, right]) {
      const over = covers(x, y);
      if (!over) return { x, y };
      if (!best || over < best.over) best = { x, y, over };
    }
  }
  return { x: best.x, y: best.y };
}
