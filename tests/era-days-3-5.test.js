// The days after the story (#205), grades 3-5: tests/days-after.js.
import test from 'node:test';
import { fiveDays } from './days-after.js';

test('grade 3: five days after the story, each with marks that lead to a finished work, and no two the same', () => fiveDays(3));
test('grade 4: five days after the story, each with marks that lead to a finished work, and no two the same', () => fiveDays(4));
test('grade 5: five days after the story, each with marks that lead to a finished work, and no two the same', () => fiveDays(5));
