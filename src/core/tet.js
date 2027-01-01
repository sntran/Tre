// Tết in the yard of bà (#223): when bà asks the child to wrap the cakes with her. Pure functions, no DOM.
// def: data/world/tet.json.

// The day of the calendar of the child: "2027-01-30".
export function dateOf(ms) {
  const d = new Date(ms);
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

// The Tết of a date, or null.
export const seasonOf = (def, date) => def?.seasons.find((s) => date >= s.from && date <= s.to) ?? null;

// Does bà offer the evening now? 'season': the days of Tết, for each child, until the child has done it one time in
// these days; 'day': each so many days of the game, for a child who did the work of the five helpers, and on the day after
// the child cut the rice of the own bed (rice: that day, #235). A part that is
// done waits for the next one: 'go-on' one time after the days of Tết, and then 'come', when the child comes to her
// (the waits of the profile say that she called, #230). Else null.
// profile: { flags, tet }; day: the day of the game.
export function offerOf(def, profile, { date, day }) {
  if (!def) return null;
  const mine = profile.tet?.tet ?? {};
  const season = seasonOf(def, date);
  if (season && !(mine.done >= season.from)) return 'season';
  if (mine.part) return mine.waits ? 'come' : 'go-on';
  const helped = def.needs.every((f) => profile.flags?.[f]);
  const rice = Number.isFinite(mine.rice) && day > mine.rice;
  return helped && day > 0 && (rice || day % def.every === 0) && mine.day !== day ? 'day' : null;
}

// The words of the invitation: the start, or the part that waits.
export const callOf = (profile) => `grandma.tet.call.${profile.tet?.tet?.part ?? 0}`;
