// The rules of Tết in the yard (#223): which part comes, and who gets the last cake. No DOM, no state.
import { PARTS, LAST, PERSON, NGHE, MORNING } from './data.js';

// The part of a save: 0 (the wrap) to LAST (the last cake).
export const partOf = (kept) => Math.max(0, Math.min(LAST, Math.floor(kept?.part ?? 0) || 0));
export const nextOf = (part) => Math.min(LAST, part + 1);
export const workOf = (part) => PARTS[part] ?? null;
// Who can get the last cake: bà, all the guests of the morning, and Nghé (#229).
export const TAKERS = Object.freeze([PERSON, NGHE, ...MORNING.map((g) => g.id)]);
// The person whom bà names for a child who does not know: another one each time.
export const adviceOf = (sets) => MORNING[Math.max(0, sets - 1) % MORNING.length].id;
