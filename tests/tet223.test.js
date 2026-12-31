// Tết in the yard of bà (#223): when bà asks, one evening from the first leaf to the last cake, the parts that wait for
// another day, the guests with their small things, and the last picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { dateOf, seasonOf, offerOf, callOf } from '../src/core/tet.js';
import { MORNING, PAIRS, EVENING, LINES, HOST, CHILD, BESIDE, PARTS, LAST, giftAt } from '../src/works/tet/data.js';
import { partOf, nextOf, workOf, TAKERS, adviceOf } from '../src/works/tet/rules.js';
import { ribbon } from '../src/works/tet/view.js';
import { figureOf, lookOfKey } from '../src/world/figures.js';
import { notebookOf } from '../src/core/notebook.js';

const load = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const def = load('data/world/tet.json');
const vi = load('i18n/vi.json');
const en = load('i18n/en.json');
const HELPED = Object.fromEntries(def.needs.map((f) => [f, true]));

// The session of a visit, or of the village (practice: null).
async function open({ grade = 1, tet = null, flags = {}, practice = 'tet', at = null, clock = null } = {}) {
  let s;
  const heard = [];
  const profile = { name: 'An', lang: 'vi', seed: 7, grade, flags: { 'intro.seen': true, 'prologue.started': true, ...flags }, ...(tet ? { tet } : {})};
  assert.deepEqual(await runHeadless({ name: 'tet', profile, ...(practice ? { practice } : {}), ...(at ? { at } : {}), ...(clock === null ? {} : { clock }), steps: [] }, { onSession: (x) => { s = x; } }), []);
  const g = {
    s, heard, box: null, presses: 0,
    run(sec) {
      for (let i = 0; i < sec / STEP; i++) {
        s.step();
        for (const e of s.events()) {
          heard.push(e);
          if (e.type === 'open' && e.screen !== 'callout') g.box = e;
          if (e.type === 'close') g.box = null;
        }
      }
    },
    press() { s.command({ type: 'hands' }); g.presses += 1; g.run(0.5); },
    tap(id) { s.command({ type: 'tap', target: { work: id } }); g.run(0.2); },
    st: () => s.workState('tet'),
    said: (key) => heard.filter((e) => e.type === 'open' && e.textKey === key).length,
    // A child who presses only: the button, the first choice of a talk, and the next line. choose: { text key of a talk: n }.
    play(stop, { choose = {}, max = 900 } = {}) {
      for (let i = 0; i < max && !stop(); i++) {
        if (g.box) {
          const e = g.box;
          g.run(0.3);
          if (e.choices?.length) s.command({ type: 'choose', n: choose[e.textKey] ?? 0 });
          else s.command({ type: e.screen === 'say' || e.screen === 'dialogue' ? 'next' : 'closed' });
          g.run(0.3);
        } else if (s.action()) g.press();
        else g.run(0.3);
      }
      assert.ok(stop(), `${JSON.stringify(g.st())} ${g.box?.textKey ?? ''}`);
    },
  };
  return g;
}

test('the days of Tết: each one starts on the 23rd day of the last moon and ends on the fourth of the new year', () => {
  assert.deepEqual(def.seasons[0], { from: '2027-01-30', to: '2027-02-09' });
  let last = '';
  for (const s of def.seasons) {
    assert.match(s.from, /^\d{4}-\d\d-\d\d$/);
    const days = (Date.parse(s.to) - Date.parse(s.from)) / 86400000;
    assert.ok(s.from > last && days >= 9 && days <= 11, JSON.stringify(s));
    last = s.to;
  }
  assert.ok(def.seasons.length >= 8, 'the next years are in the data');
  assert.ok(seasonOf(def, '2027-01-30') && seasonOf(def, '2027-02-09') && !seasonOf(def, '2027-01-29') && !seasonOf(def, '2027-02-10'));
  assert.equal(dateOf(new Date(2027, 0, 30, 0, 5).getTime()), '2027-01-30');
});

test('who hears the invitation: in the days of Tết each child, one time; later a helper of the village on each fifth day', () => {
  const at = (date, day, flags = {}, tet = undefined) => offerOf(def, { flags, ...(tet ? { tet: { tet } } : {}) }, { date, day });
  assert.equal(at('2027-02-01', 1), 'season', 'a new child');
  assert.equal(at('2027-02-01', 4, { 'giong.speaks': true }), 'season', 'a child in the middle of the story');
  assert.equal(at('2027-02-01', 4, HELPED, { done: '2027-01-31', day: 3 }), null, 'it is done in these days');
  assert.equal(at('2028-01-20', 4, HELPED, { done: '2027-01-31', day: 3 }), 'season', 'the next Tết');
  assert.equal(at('2026-12-31', 5), null, 'not before the five helpers');
  assert.equal(at('2026-12-31', 5, HELPED), 'day');
  assert.equal(at('2026-12-31', 6, HELPED), null);
  assert.equal(at('2026-12-31', 10, HELPED, { done: '2026-12-30', day: 10 }), null, 'one time in a day');
  assert.equal(at('2026-12-31', 6, {}, { part: 1 }), 'go-on', 'a part waits');
  assert.equal(at('2026-12-31', 7, {}, { part: 1, waits: true }), 'come', 'after one call she waits until the child comes (#230)');
  assert.equal(at('2027-02-03', 7, {}, { part: 1, waits: true }), 'season', 'in the days of Tết she calls each morning');
  assert.equal(offerOf(null, { flags: HELPED }, { date: '2027-02-01', day: 5 }), null);
  assert.equal(callOf({}), 'grandma.tet.call.0');
  assert.equal(callOf({ tet: { tet: { part: 2 } } }), 'grandma.tet.call.2');
});

test('one line from the first leaf to the last cake, with the cakes of the child, in less than twenty minutes', async () => {
  for (const grade of [0, 2, 4]) {
    const g = await open({ grade });
    g.play(() => g.heard.some((e) => e.type === 'goBack'), { choose: { 'dlg.grandma.tet.end': 2 } });
    const minutes = (g.heard.length && g.s.state.tick * STEP) / 60;
    assert.ok(minutes < 10, `grade ${grade}: ${minutes} minutes with no reading`);
    const { tet, notebook } = g.s.profile;
    assert.equal(tet['goi-banh'].cakes.length, 2);
    assert.equal(tet.tet.part, 0);
    assert.equal(tet.tet.sets, 1);
    assert.ok(TAKERS.includes(tet.tet.last));
    for (const key of ['tet:banh-chung', 'tet:night', 'tet:banh-tet', 'tet:last']) assert.ok(key in notebook.seen, key);
    // The day goes on: the afternoon, the evening, the night, and the morning.
    const order = ['tet.goi.start', LINES.evening, LINES.gift.evening['npc:fisher'], 'tet.noi.start', 'tet.noi.morning', LINES.morning, ...PAIRS.map(([first]) => LINES.gift.morning[MORNING[first].id]), LINES.cut, 'tet.cat.open', LINES.who, LINES.tetLong];
    let from = -1;
    for (const key of order) {
      const i = g.heard.findIndex((e, k) => k > from && e.type === 'open' && e.textKey === key);
      assert.ok(i > from, `${key} comes in its turn (grade ${grade})`);
      from = i;
    }
    const note = g.heard.find((e) => e.type === 'open' && e.screen === 'tetNote');
    assert.equal(note.cmd.cakes, 2, 'the line for the parents says how many cakes');
  }
});

test('the child stops after a part, and the next visit goes on there with the same cakes', async () => {
  const g = await open();
  g.play(() => g.heard.some((e) => e.type === 'goBack'), { choose: { 'dlg.grandma.tet.next.1': 1 } });
  const kept = JSON.parse(JSON.stringify(g.s.profile.tet));
  assert.equal(kept.tet.part, 1);
  const h = await open({ tet: kept });
  h.run(1);
  assert.equal(h.st().part, 1);
  assert.equal(h.said('tet.goi.start'), 0, 'no second wrap');
  assert.equal(h.said(LINES.evening), 1);
  h.play(() => h.heard.some((e) => e.type === 'goBack'), { choose: { 'dlg.grandma.tet.next.2': 1 } });
  assert.equal(h.s.profile.tet.tet.part, 2);
  assert.deepEqual(h.s.profile.tet['goi-banh'].cakes, kept['goi-banh'].cakes);
});

test('a part that waits: bà asks in the morning, also when the child is far away; the fifth day waits until the child is near her', async () => {
  const day5 = 5 * 1440 + 8 * 60;
  const far = ['phu-dong', 57.5, 85.5];
  const flags = { ...HELPED, 'calling.chosen': true };
  const g = await open({ practice: null, at: far, clock: day5 + 1440, flags, tet: { tet: { part: 1, sets: 1 }, 'goi-banh': { sets: 1, cakes: [{ n: 4, crook: 0 }] } } });
  g.run(12);
  assert.equal(g.said('dlg.grandma.tet.call.1'), 1, JSON.stringify(g.heard.filter((e) => e.type === 'open').map((e) => e.textKey)));
  const h = await open({ practice: null, at: far, clock: day5, flags });
  h.run(12);
  assert.equal(h.said('dlg.grandma.tet.call.0'), 0);
  const near = await open({ practice: null, at: ['phu-dong', 10.5, 31], clock: day5, flags });
  near.run(12);
  assert.equal(near.said('dlg.grandma.tet.call.0'), 1);
});

test('only a touch says for whom the last cake is; a child who does not know gets a name after three presses', async () => {
  const last = { part: 3, sets: 4 };
  const g = await open({ tet: { tet: last } });
  g.run(1);
  g.press();
  g.press();
  assert.equal(g.st().last, null, 'a press gives it to nobody');
  g.tap('npc:duck-girl');
  assert.ok(g.heard.some((e) => e.type === 'chose' && e.id === 'npc:duck-girl'), 'the play diary hears the touch');
  g.press();
  g.run(2);
  assert.equal(g.st().last, 'npc:duck-girl');
  assert.equal(g.said(LINES.thanks['npc:duck-girl']), 1);
  const h = await open({ tet: { tet: last } });
  h.run(1);
  for (let i = 0; i < 4; i++) h.press();
  h.run(1);
  assert.equal(h.st().last, adviceOf(4));
  assert.notEqual(adviceOf(1), adviceOf(2));
  // The print of the last cake shows that person with the cake in the hands.
  const print = (last2) => notebookOf(load('data/notebook.json'), [], { grade: 1, flags: {}, notebook: { seen: last2 ? { 'tet:last': 1 } : {} }, tet: { tet: { last: last2 } } }).find((e) => e.id === 'tet:last');
  assert.equal(print('npc:smith').holder, 'smith');
  assert.equal(print('npc:smith').met, true);
  assert.equal(print(null).met, false);
});

test('each guest has a small thing and one short line, and no face is behind another', () => {
  const figures = load('data/figures.json').figures;
  assert.equal(new Set(MORNING.map((g) => g.id)).size, 8, 'the five helpers, chị Hến, and two children of the lò cò');
  assert.equal(new Set(MORNING.map((g) => g.gift)).size, 8, 'each thing is another one');
  const words = (v) => (typeof v === 'string' ? [v] : Object.values(v).flatMap(words));
  for (const key of words(LINES)) {
    for (const s of vi[key].split(/[.!?…]+/)) assert.ok(s.trim().split(/\s+/).length <= 14, vi[key]);
    assert.ok(en[key], key);
    assert.doesNotMatch(vi[key], /\d/);
  }
  for (const g of [...MORNING, ...EVENING]) {
    assert.ok(figures[g.look], g.look);
    assert.ok(figureOf(lookOfKey(g.gift, figures)).parts.length, g.gift);
  }
  // On the screen: 26 points for a half block to the right, 12 down, 20 up. A head is 3 half blocks wide and 2.6 high,
  // at 2.6 to 5.2 over the ground of a person who sits.
  const rows = [[CHILD, HOST, ...MORNING.map((g) => g.at)], [BESIDE.child, BESIDE.host, ...EVENING.map((g) => g.at)]];
  const head = ([u, v]) => ({ x0: (u - 1.4) * 26, x1: (u + 1.4) * 26, y0: v * 12 - 5.2 * 20, y1: v * 12 - 2.6 * 20 });
  const body = ([u, v]) => ({ x0: (u - 1.4) * 26, x1: (u + 1.4) * 26, y0: v * 12 - 5.2 * 20, y1: v * 12 });
  const over = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)) / ((a.x1 - a.x0) * (a.y1 - a.y0));
  for (const persons of rows) for (const a of persons) for (const b of persons) if (a !== b && b[1] > a[1]) assert.ok(over(head(a), body(b)) < 0.15, `${a} behind ${b}: ${over(head(a), body(b)).toFixed(2)}`);
  // No two things of the mat are on each other.
  const gifts = MORNING.map((_, i) => giftAt(i));
  for (const a of gifts) for (const b of gifts) if (a !== b) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 2.2);
});

test('each person of the four works has a place on open ground, never in the house', async () => {
  const works = await Promise.all(['goi-banh', 'noi-banh', 'cat-banh'].map((id) => import(`../src/works/${id}/data.js`)));
  const { s } = await open({ grade: 2, tet: { 'goi-banh': { sets: 1, cakes: [{ n: 4, crook: 0 }] }, tet: { part: LAST, sets: 1 } } });
  const half = Math.SQRT1_2; // the mat stands across the picture: a turn of 45 degrees
  const on = ([u, v]) => ({ x: (u + v) * half, z: (v - u) * half });
  const [hero, seat] = [getEntity(s.state, 'hero').position, on(CHILD)];
  const centre = { x: hero.x - seat.x, z: hero.z - seat.z };
  const bad = [];
  const check = (name, at) => {
    const q = on(at);
    const [x, y] = [Math.floor((centre.x + q.x) / 2), Math.floor((centre.z + q.z) / 2)];
    if (s.tileMap.isBlocked(x, y)) bad.push(`${name} ${at}`);
  };
  for (const [name, at] of Object.entries({ CHILD, HOST, ...BESIDE })) check(name, at);
  for (const g of [...MORNING, ...EVENING]) check(g.id, g.at);
  for (const [i, w] of works.entries()) for (const [name, at] of Object.entries(w)) {
    if (['CHILD', 'HOST'].includes(name)) check(`${PARTS[i]} ${name}`, at);
    if (['SEATS', 'MANY', 'EIGHT'].includes(name)) for (const x of at) check(`${PARTS[i]} ${name}`, x.at);
  }
  assert.deepEqual(bad, []);
});

test('the parts in their order, and the ribbons of the ducks and of Nghé', () => {
  assert.deepEqual([0, 1, 2, 3].map(workOf), [...PARTS, null]);
  assert.equal(partOf(null), 0);
  assert.equal(partOf({ part: 9 }), LAST);
  assert.equal(partOf({ part: 'x' }), 0, 'a broken save starts again');
  assert.equal(nextOf(LAST), LAST);
  const figures = load('data/figures.json').figures;
  for (const look of ['nghe', 'duck', 'duck-brown', 'duckling']) {
    assert.equal(ribbon(ribbon(look, true), true), `${look}-tet`);
    assert.equal(ribbon(`${look}-tet`, false), look);
    for (const detail of ['fine', 'coarse']) assert.ok(figureOf(figures[`${look}-tet`], detail).parts.length > figureOf(figures[look], detail).parts.length);
  }
  assert.equal(ribbon('buffalo', true), 'buffalo');
  assert.equal(ribbon({ kind: 'duck' }, true).kind, 'duck');
});
