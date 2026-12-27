// The law of the line (#202): "Nhìn kìa" and "Đây là" say only what the child sees. The runs are in
// tests/era-whole.js (the whole era) and tests/robot.test.js (the scenes); here the lists of
// tools/robot/named.mjs are whole, and the law finds a thing that is not there, not in the view, or covered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { createEye, thingsOf, placeOf, NONE, PAPER, POINTS_AT, NAMES_PLACE, THINGS } from '../tools/robot/named.mjs';

const load = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const vi = load('i18n/vi.json');

// The lines whose data give the names of their things.
function namedLines() {
  const out = new Set();
  const nodes = (o) => {
    if (!o || typeof o !== 'object') return;
    if (o.names?.length && o.textKey) out.add(o.textKey);
    Object.values(o).forEach(nodes);
  };
  for (const f of readdirSync(new URL('../data/dialogue/', import.meta.url))) nodes(load(`data/dialogue/${f}`));
  // The line of a level of a work takes the names of the line that it stands for.
  const levels = (o) => {
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o.talk ?? {})) if (v?.names?.length || out.has(k)) out.add(v?.key ?? v);
    Object.values(o).forEach(levels);
  };
  levels(load('data/trials.json'));
  return out;
}

test('each line that points at a thing is in a list with its thing', () => {
  const named = namedLines();
  const left = Object.entries(vi).filter(([k, text]) => POINTS_AT.test(text) && !PAPER.test(k) && !named.has(k) && !thingsOf(k) && !NONE[k]).map(([k, text]) => `${k}: ${text}`);
  assert.deepEqual(left, []);
  for (const k of [...Object.keys(THINGS), ...Object.keys(NONE)]) assert.ok(vi[k], `${k} is a line`);
});

// The first list did not have the lines of the share (#207): a line of the share, of a mentor, or of the fast
// hands that names a mat, a sack, or a pile is in a list too.
test('each line of a work that names a mat, a sack, or a pile is in a list with its thing', () => {
  const left = Object.entries(vi).filter(([k, text]) => /^(share|mentor|hands|scholar|fisher)\./.test(k) && NAMES_PLACE.test(text) && !placeOf(k) && !NONE[k]).map(([k, text]) => `${k}: ${text}`);
  assert.deepEqual(left, []);
});

test('the law finds a thing that is not there, not in the view, hidden, or behind another figure', async () => {
  let session = null;
  await runHeadless(load('tests/stories/ore-found.json'), { onSession: (s) => { session = s; } });
  const run = (sec) => { for (let i = 0; i < sec / STEP; i++) { session.step(); session.events(); } };
  run(1);
  const hero = getEntity(session.state, 'hero');
  const why = [];
  const eye = createEye(session, { found: (x) => why.push(x) });
  const say = (screen = 'callout') => {
    why.length = 0;
    eye.hear({ type: 'open', screen, id: 'hero', textKey: 'way.ride.egret' });
    eye.hear({ type: 'close' });
    return why.join(' ');
  };
  assert.match(say(), /is not there/);
  const at = (dx, dz) => ({ x: hero.position.x + dx, y: hero.position.y, z: hero.position.z + dz, facing: 0 });
  const egret = { id: 'along:egret', look: 'egret', position: at(3, -3) };
  session.state.entities.push(egret);
  assert.equal(say(), '');
  egret.hidden = true;
  assert.match(say(), /is hidden/);
  delete egret.hidden;
  egret.position = at(90, 90);
  assert.match(say(), /is out of the view/);
  egret.look = 'ore-lump';
  egret.position = at(-0.6, -0.6);
  assert.match(say('say'), /is behind hero/, 'a box does not turn the view');
  assert.equal(say(), '', 'at a bubble the view turns');
});
