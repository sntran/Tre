// Five days after the story with another seed (#209, tests/days-after.js): other plots, other ducks, other
// squares. With the first seed alone, no play met a wide plot that lay under the heap of seedlings.
import { test } from 'node:test';
import { fiveDays } from './days-after.js';

for (const grade of [2, 5]) test(`grade ${grade}: five days after the story, with other numbers`, () => fiveDays(grade, 11));
