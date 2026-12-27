// The days after the story (#205), grades K-2: tests/days-after.js.
import test from 'node:test';
import { fiveDays } from './days-after.js';

test('grade K: five days after the story, each with marks that lead to a finished work, and no two the same', () => fiveDays(0));
test('grade 1: five days after the story, each with marks that lead to a finished work, and no two the same', () => fiveDays(1));
test('grade 2: five days after the story, each with marks that lead to a finished work, and no two the same', () => fiveDays(2));
