// The small things of the check after #203, and the answers to questions 136 to 138 (#209).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { morningAfter, storyFlags } from './days.js';
import { playEra } from './era.js';
import { load } from './helpers.js';
import { getEntity } from '../src/core/world/state.js';
import { createI18n, FRAC_BAR } from '../src/core/i18n.js';
import { FIGURES, HERO_HEIGHTS, clearOf, clearSpot, ringSpots, seeThrough } from '../src/core/world/sight.js';
import { VIEW } from '../src/world/view.js';
import { fracWord } from '../src/core/fracword.js';

const vi = load('i18n/vi.json');
const en = load('i18n/en.json');
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// The start of the talk of the messenger at the village hall, at a grade.
async function atMessenger(grade) {
  const flags = Object.fromEntries(Object.entries(storyFlags()).filter(([k]) => /^(intro|prologue|trial|hamlet|bridge|sword|call)/.test(k)));
  let session = null;
  const failures = await runHeadless({ name: 'messenger', profile: { name: 'An', grade, lang: 'vi', flags }, clock: 3 * 1440 + 540, at: ['phu-dong', 33.4, 24.5], steps: [{ wait: 0.5 }] }, { onSession: (s) => { session = s; } });
  assert.deepEqual(failures, []);
  return session;
}

test('at the call of the messenger, each person who speaks is on the screen, and no person stands in the stairs, in another person, or in front of the messenger while he speaks (#203 item 3, #209)', async () => {
  for (const grade of [0, 3, 5]) {
    const session = await atMessenger(grade);
    const hall = session.map.layers.objects.find((o) => o.prop === 'dinh');
    const lines = [];
    session.listen((e) => {
      if (e.type !== 'open' || !String(e.textKey ?? '').startsWith('dlg.messenger.call.')) return;
      const people = ['messenger', 'elder', 'grandma', 'teacher', 'healer', 'smith'].map((ref) => getEntity(session.state, `npc:${ref}`));
      const hero = getEntity(session.state, 'hero');
      lines.push({ az: session.viewAz(), key: e.textKey, speaker: e.speaker, at: (e.speaker ?? 'narrator') === 'narrator' ? null : { ...getEntity(session.state, `npc:${e.speaker}`).position }, hero: { ...hero.position }, people: people.map((p) => ({ id: p.id, hidden: Boolean(p.hidden), ...p.position })) });
    });
    session.command({ type: 'press', entity: 'npc:messenger' });
    session.command({ type: 'tap', target: { person: 'npc:messenger' } });
    for (let i = 0; i < 40 / STEP && !session.profile.flags['giong.messenger']; i++) {
      if (session.screen === 'dialogue' || session.screen === 'say') { if (i % 30 === 0) session.command({ type: 'next' }); } else if (session.screen) session.command({ type: 'close' });
      else if (i % 60 === 59) session.command({ type: 'hands' });
      session.step();
      session.events();
    }
    assert.ok(lines.length >= 4, `grade ${grade}: ${lines.map((l) => l.key)}`);
    for (const l of lines) {
      const name = `grade ${grade}, ${l.key}`;
      if (l.at) assert.ok(Math.hypot(l.at.x - l.hero.x, l.at.z - l.hero.z) <= 14, `${name}: ${l.speaker} is near the child`);
      for (const p of l.people) {
        assert.ok(!p.hidden, `${name}: ${p.id} came`);
        const [x, z] = [p.x / 2, p.z / 2];
        assert.ok(!(Math.abs(x - hall.x - hall.w / 2) < 1 && z > hall.y + hall.h - 0.5 && z < hall.y + hall.h + 2), `${name}: ${p.id} stands in the stairs`);
        if (l.speaker === 'messenger' && p.id !== 'npc:messenger') for (const turn of [0, 1, 2, 3].map((k) => (k * Math.PI) / 2)) assert.equal(seeThrough([{ id: p.id, position: p, size: FIGURES.person }], [{ ...l.at, heights: HERO_HEIGHTS }], l.az + turn, VIEW.elevation).size, 0, `${name}: ${p.id} stands in front of him`);
        for (const q of l.people) if (q.id !== p.id) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 1.5, `${name}: ${p.id} stands in ${q.id}`);
      }
    }
  }
});

test('the morning after the title, each person of the village says one line about the yellow band, one time', async () => {
  const said = [];
  const out = await playEra({ grade: 1, seed: 7, from: await morningAfter({ grade: 1 }), days: 4, turns: 700, hear: (e) => { if (e.type === 'open' && e.textKey) said.push(e.textKey); } });
  assert.ok(out.ok);
  const band = said.filter((k) => k.startsWith('band.'));
  assert.ok(band.includes('band.grandma'), band.join(' '));
  assert.ok(said.indexOf('band.grandma') < said.findIndex((k) => /^day\.morning/.test(k)), 'before she says the work of the day');
  assert.ok(band.length >= 3, band.join(' '));
  assert.equal(new Set(band).size, band.length, `one time each: ${band}`);
  for (const dict of [vi, en]) for (const who of ['grandma', 'elder', 'teacher', 'smith', 'fisher', 'healer', 'woodcutter']) assert.ok(dict[`band.${who}`], who);
});

test('the bar of the smith turns red in the fire: it lies in the hearth, comes out for the water, and then lies on the anvil', async () => {
  const story = load('tests/stories/trial-smith.json');
  const first = story.steps.findIndex((s) => s.read === true);
  let session = null;
  await runHeadless({ ...story, steps: story.steps.slice(0, first + 1) }, { onSession: (s) => { session = s; } });
  const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const E = (id) => getEntity(session.state, id);
  let hot = 0;
  let bent = 0;
  let dipped = false;
  for (let i = 0; i < 90 / STEP && !(hot && bent); i++) {
    if (session.screen) session.command({ type: ['dialogue', 'say'].includes(session.screen) ? 'next' : 'close' });
    session.step();
    session.events();
    const iron = E('iron:smith');
    if (!iron) continue;
    if (/^iron-(warm|hot|dark|cherry)$/.test(iron.look)) {
      assert.ok(near(iron.position, E('hearth:smith').position) < 0.5, `${iron.look} in the hearth`);
      hot += 1;
      // One early dip: the bar bends.
      if (iron.look === 'iron-warm' && !dipped) {
        dipped = true;
        session.command({ type: 'tap', target: { thing: 'iron:smith' } });
        session.command({ type: 'hands' });
      }
    }
    if (iron.look === 'iron-bent') {
      assert.ok(near(iron.position, E('anvil:smith').position) < 0.5, 'the bent bar on the anvil');
      bent += 1;
    }
  }
  assert.ok(hot > 0, 'the bar turns red');
  assert.ok(bent > 0, 'the early dip bends it');
  assert.match(vi['dlg.smith.trial.colors'], /^Sắt trong lửa đổi màu/);
});

test('after a right answer of the test, the next question waits for the end of the voice', () => {
  for (const file of ['src/ui/vanmieu.js', 'src/ui/quiz.js']) assert.match(read(file), /await whenQuiet\((LINE_MOST|12000)\)/, file);
});

test('fractions on the screen: figures from grade 4, words and figures the first time in a task at grade 3, words before; the voice always has the words', () => {
  const t = createI18n(vi, 'vi');
  const line = { part: fracWord(1, 3) };
  const as = (how) => t.t('woodcutter.part', line, { figures: true, fractions: how && (() => how) });
  assert.equal(as('figure'), `1${FRAC_BAR}3 cây tre.`);
  assert.equal(as('both'), `Một phần ba (1${FRAC_BAR}3) cây tre.`);
  assert.equal(as('words'), 'Một phần ba cây tre.');
  assert.equal(as(null), 'Một phần ba cây tre.');
  // A fraction in the text itself.
  assert.match(t.t('dlg.woodcutter.trial.n1.unlike'), /^Một phần ba cây tre .*, một phần tư cho/);
  assert.match(t.t('dlg.woodcutter.trial.n1.unlike', {}, { fractions: () => 'figure' }), new RegExp(`^1${FRAC_BAR}3 cây tre .*, 1${FRAC_BAR}4 cho`));
  assert.match(createI18n(en, 'en').t('dlg.woodcutter.trial.n1.unlike'), /^One third of the bamboo .*, one fourth for/);
  // The figures stand one over the other.
  assert.match(read('styles/main.css'), /\.frac \{[^}]*flex-direction: column/);
});

// A figure that steps aside on a hill stands clear of the point too: the height of the ground counts.
test('on ground above the height zero, the free spot of a figure does not hide the point', () => {
  for (const y of [0, 6]) {
    const thing = { x: 0, y, z: 0 };
    const nghe = { x: 1.5, y, z: 1 };
    const spot = clearSpot(ringSpots(nghe, [2.5, 4, 5.5]), FIGURES.nghe, [thing], Math.PI / 4, VIEW.elevation, () => true, nghe);
    assert.ok(spot, `height ${y}`);
    assert.ok(clearOf({ x: spot.x, y, z: spot.z }, FIGURES.nghe, [thing], Math.PI / 4, VIEW.elevation), `height ${y}: ${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}`);
  }
});
