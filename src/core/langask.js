// The language of the whole game after a child asks for the other language again and again (#230: a child pressed EN
// eight times). After ASK_AFTER lines in one visit, the game asks one time: "Tiếng Việt / English". Never at a mat, in an
// evening with bà, or in a ceremony (#236): then the question waits for the next such line. Pure logic, no DOM.
export const ASK_AFTER = 3;
export const ASKED = 'lang.asked'; // the flag of the profile: the game asks one time only

// profile(): the profile of now, or null. calm(): can the game ask now? The parent can turn the choice off (settings.langSwitch).
export function createLangAsk(profile, calm = () => true) {
  let lines = 0;
  return {
    // The child asked for one line in the other language. Returns true when the game asks now.
    line() {
      const p = profile();
      if (!p || p.settings?.langSwitch === false || p.flags?.[ASKED]) return false;
      lines += 1;
      if (lines < ASK_AFTER || !calm()) return false;
      (p.flags ??= {})[ASKED] = true;
      return true;
    },
    // A new visit.
    start() { lines = 0; },
  };
}
