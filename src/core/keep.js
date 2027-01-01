// A file to keep (#240): the whole adventure of one child as a JSON file with its name and the day, and the same text in again on
// another device. Pure logic, no DOM: src/ui/keep.js gives the file to the parent and takes one.
import { serialize, deserialize, importCode, CODE_PREFIX } from './save.js';

const two = (n) => String(n).padStart(2, '0');
// "Tre-Lan-2027-01-31.json": the letters and the numbers of the name stay, also the Vietnamese ones.
export function fileName(name, now) {
  const d = new Date(now);
  const safe = String(name).normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'em';
  return `Tre-${safe}-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
}
export const fileText = (profile, now) => serialize(profile, now);

// A file, or a code of today (TRE1-…). Throws a SaveError with a reason, as the save does.
export function readKept(text, options) {
  const clean = String(text).replace(/^\uFEFF/, '').trim();
  return clean.startsWith(CODE_PREFIX) ? importCode(clean, options) : deserialize(clean, options);
}

// Where a save goes: 'new' (a new adventure), 'same' (the same child is here: the parent chooses), or 'full' (no place).
export function placeOf(profile, list, max) {
  if (list.some((x) => x.id === profile.id)) return 'same';
  return list.length >= max ? 'full' : 'new';
}

// The names of the children that were here, when there is no save any more: the device knows that something is gone. A child that a
// parent took away is not gone.
export const goneNames = (had, list) => (list.length ? [] : [...new Set(Object.values(had ?? {}))].filter(Boolean));
