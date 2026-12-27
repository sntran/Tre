// Each color name that a figure uses is a color of the palette (#205: one wrong name in a gift of bà lang
// stopped the drawing of the world, and only the play in the browser saw it).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { COLOR_NAMES } from '../src/world/voxel.js';

const FAMILY = [...new Set(COLOR_NAMES.map((n) => n.replace(/[A-Z0-9].*$/, '')))].join('|');

test('each color name in the figures and the drawing is in the palette', () => {
  const bad = [];
  for (const dir of ['../src/world/', '../src/render/']) {
    for (const file of readdirSync(new URL(dir, import.meta.url)).filter((f) => f.endsWith('.js'))) {
      const text = readFileSync(new URL(dir + file, import.meta.url), 'utf8');
      for (const [, name] of text.matchAll(new RegExp(`'((?:${FAMILY})(?:[A-Z]\\w*|\\d))'`, 'g'))) if (!COLOR_NAMES.includes(name)) bad.push(`${file}: ${name}`);
    }
  }
  assert.deepEqual(bad, []);
});
