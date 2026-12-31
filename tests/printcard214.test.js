// "Tranh mới" and "Sổ tay của cháu đây" come only with the picture on the screen (#214): the picture stays while
// the voice says it and two seconds more, and a card that goes takes its lines with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardStep, PRINT_STAY, PRINT_LEAST, FIRST_LEAST } from '../src/core/printcard.js';
import { ofCard } from '../src/core/bubblevoice.js';

// Play a card: say(t) → is its line waiting or spoken at t. Returns the time when it goes.
function play({ first = false, waits = 0, says = 2000, line = null }) {
  let quietAt = 0;
  for (let t = 0; t < 60000; t += 16) {
    const unsaid = t < waits;
    const saying = t >= waits && t < waits + says;
    if (unsaid || saying) quietAt = t;
    const does = cardStep({ shown: t, quiet: t - quietAt, first, unsaid, saying, line: line !== null && t >= line });
    if (does !== 'stay') return { t, does, unsaid, saying };
  }
  return null;
}

test('the picture stays until the voice said it, and two seconds more', () => {
  assert.ok(PRINT_STAY >= 2000);
  for (const first of [false, true]) for (const waits of [0, 1000, 4000, 9000]) for (const says of [0, 1500, 6000]) {
    const end = play({ first, waits, says });
    assert.equal(end.does, 'go');
    assert.ok(end.t >= waits + says + PRINT_STAY - 20, `${first} ${waits} ${says}: ${end.t}`);
    assert.ok(end.t >= (first ? FIRST_LEAST : PRINT_LEAST), `${end.t}`);
    assert.ok(end.t < Math.max(waits + says, first ? FIRST_LEAST : PRINT_LEAST) + PRINT_STAY + 50, 'it does not stay for a long time');
  }
});

test('a line of a person never leaves the voice of a card with no card', () => {
  // The voice did not begin: the card comes again later. It speaks: the card stays to the end of the line.
  assert.equal(play({ waits: 4000, line: 1000 }).does, 'back');
  const end = play({ waits: 0, says: 3000, line: 1000 });
  assert.equal(end.does, 'go');
  assert.ok(end.t >= 3000 + PRINT_STAY - 20);
});

test('each way to close the card takes its lines out of the voice', () => {
  const src = readFileSync(new URL('../src/ui/village.js', import.meta.url), 'utf8');
  const drop = src.slice(src.indexOf('const dropPrint'), src.indexOf('function stepPrint'));
  assert.match(drop, /voiceQueue\.forget\(ofCard\)/);
  // The function has a name that both the card and the queue use (#229), and it knows the lines of a card only.
  assert.ok(ofCard({ id: 'print' }) && ofCard({ id: 'print-first' }) && !ofCard({ id: 'npc:grandma' }) && !ofCard(null));
  assert.match(drop, /stopVoice\(\)/);
  assert.equal([...src.matchAll(/printCard\??\.remove\(\)/g)].length, 1, 'one place takes the card away');
  assert.match(src, /if \(!icon && printCard\) stepPrint\(\{ line: true \}\)/);
});
