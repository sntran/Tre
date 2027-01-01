// Which click of a finger counts (#237). The big button acts when a finger goes down. Then a box can open under this
// finger, and the browser gives the end of the same touch to the button that is there now: a child of seven answered a
// question that he had not seen, and left the story. So one law holds for each button of each page: a click counts only
// when the finger went down on this button, and the button was there for SEEN ms before.
// Pure logic, no DOM: an element is any object with contains(other) and parentNode.

export const SEEN = 400; // ms: a child sees a new question

export function createPresses() {
  const shown = new WeakMap(); // an element → the time when it came
  let down = null; // the last touch: { on, at }
  return {
    // The element shows something new from now on.
    shows(el, at) { shown.set(el, at); },
    touch(on, at) { down = { on, at }; },
    // Did the finger go down on this element, and was the element (and the box around it) there before?
    counts(el) {
      if (!down?.on || !el.contains(down.on)) return false;
      for (let x = el; x; x = x.parentNode) if (down.at - (shown.get(x) ?? -Infinity) < SEEN) return false;
      return true;
    },
  };
}
