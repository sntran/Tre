// The card of a new print (#214): the voice says "Tranh mới: …" and "Sổ tay của cháu đây" only while the card
// with the picture is on the screen, and the picture stays two seconds after the voice. Pure logic, no DOM.
//
// step({ shown, quiet, first, unsaid, saying, screen, line }): what to do with the card on the screen.
//   shown   the milliseconds since the card came
//   quiet   the milliseconds since the voice said the last word of the card (or since the card came)
//   first   the first card of all: the big page of the notebook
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
