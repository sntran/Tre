// The village stays (#229): from the first guest of the morning to the free play the guests and their gifts are there,
// everybody eats, the voice and the picture are together, and no line of a choice comes after the choice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runHeadless } from './story-run.js';
import { STEP } from '../src/core/story.js';
import { getEntity } from '../src/core/world/state.js';
import { createVoice } from '../tools/robot/voice.mjs';
import { MORNING, PAIRS, EATERS, LINES, NGHE, giftAt } from '../src/works/tet/data.js';

const load = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const [vi, en] = [load('i18n/vi.json'), load('i18n/en.json')];
const CAKES = { 'goi-banh': { sets: 1, cakes: [{ n: 4, crook: 0 }, { n: 4, crook: 1 }] } };
const END = 'dlg.grandma.tet.end';
const LATE = 0.5; // seconds: a voice is not later than this after its picture

async function visit({ grade = 1, part = 2, practice = 'tet', tet = { ...CAKES, tet: { part, sets: 1 } } } = {}) {
  let s;
  const heard = [];
  const profile = { name: 'An', lang: 'vi', seed: 7, grade, flags: { 'intro.seen': true, 'prologue.started': true }, tet };
  assert.deepEqual(await runHeadless({ name: 'village', profile, practice, steps: [] }, { onSession: (x) => { s = x; } }), []);
  const voice = createVoice(s);
  const g = {
    s, heard, voice, box: null, each: null,
    step() {
      s.step();
      for (const e of s.events()) {
        heard.push(e);
        voice.hear(e);
        if (e.type === 'open' && e.screen !== 'callout') g.box = e;
        if (e.type === 'close') g.box = null;
      }
      voice.step();
      g.each?.();
    },
    run(sec) { for (let i = 0; i < sec / STEP; i++) g.step(); },
    st: () => s.workState('tet'),
    ent: (id) => getEntity(s.state, id),
    tap(id) { s.command({ type: 'tap', target: { work: id } }); g.step(); },
    press() { s.command({ type: 'hands' }); g.step(); },
    said: (key) => heard.filter((e) => e.type === 'open' && e.textKey === key).length,
    // A child who presses as fast as a finger can: the button, the first choice, and the next line.
    play(stop, { choose = {}, seconds = 400, every = 0.3 } = {}) {
      for (let t = 0; t < seconds && !stop(); t += every) {
        const { box } = g;
        if (box?.choices?.length) s.command({ type: 'choose', n: choose[box.textKey] ?? 0 });
        else if (box) s.command({ type: box.screen === 'say' || box.screen === 'dialogue' ? 'next' : 'closed' });
        else if (s.action()) s.command({ type: 'hands' });
        g.run(every);
      }
      assert.ok(stop(), JSON.stringify(g.st()));
    },
  };
  return g;
}
const whoOf = (g, id) => (g.ent(`tet:${id}`) ? `tet:${id}` : id);

test('the guests and the gifts are there from the greeting to the free play, and the people who eat are people of this group', async () => {
  for (const grade of [0, 3, 5]) {
    const g = await visit({ grade });
    g.play(() => g.st()?.greeted > 0);
    let gifts = false;
    let n = 0;
    const lost = new Set();
    g.each = () => {
      const st = g.st();
      n += 1;
      const mat = g.ent('tet:mat')?.position;
      if (!mat) { lost.add('mat'); return; }
      for (const { id } of MORNING) {
        const e = g.ent(whoOf(g, id));
        if (!e?.position || e.hidden) lost.add(id);
        else if (Math.hypot(e.position.x - mat.x, e.position.z - mat.z) > 22) lost.add(`${id} is far`);
      }
      gifts ||= st.greeted === PAIRS.length;
      if (gifts) for (let i = 0; i < 8; i++) if (!g.ent(`tet:gift${i}`)) lost.add(`gift${i}`);
      // No second fisher, no second smith: each person is there one time.
      for (const { id } of MORNING) if (g.s.state.entities.filter((e) => e.look === id.slice(4) && !e.hidden && mat && e.position && Math.hypot(e.position.x - mat.x, e.position.z - mat.z) < 22).length > 1) lost.add(`two of ${id}`);
    };
    g.play(() => g.st()?.free);
    g.run(8);
    assert.deepEqual([...lost], [], `grade ${grade}, ${n} steps`);
    // The names of the cut are names of the group.
    const cut = g.heard.filter((e) => e.type === 'open' && /^tet\.cat\.thanks/.test(e.textKey ?? '')).map((e) => e.id);
    assert.ok(cut.length > 0);
    for (const id of cut) assert.ok(id === 'npc:grandma' || EATERS.some((x) => whoOf(g, x) === id), id);
  }
});

test('a child who presses as fast as a finger can: no line starts more than half a second after its picture', async () => {
  const runs = [['tet', 0, 0], ['tet', 2, 0], ['tet', 5, 0], ['tet', 3, 2], ['cat-banh', 1], ['noi-banh', 1], ['goi-banh', 1]];
  for (const [practice, grade, part] of runs) {
    const g = await visit({ grade, practice, part, ...(practice === 'tet' ? {} : { tet: CAKES }) });
    g.play(() => (practice === 'tet' ? g.st()?.free : g.heard.some((e) => e.type === 'practice')), { seconds: 700 });
    const late = g.voice.said.filter((l) => !l.talk && l.start - l.at > LATE).map((l) => `${l.key}: ${(l.start - l.at).toFixed(1)} s`);
    assert.deepEqual(late, [], `${practice}, grade ${grade}`);
    assert.ok(g.voice.said.length > 10);
  }
});

test('after a choice the voice is silent about the choices', async () => {
  // The child presses at once, or while the voice says the first of the choices.
  for (const waits of [false, true]) {
    const g = await visit({ part: 0, tet: undefined });
    const choices = [];
    let [last, opened] = [null, 0];
    g.each = () => {
      if (last && last !== g.box) choices.push({ from: opened - 2 * STEP, t: g.voice.now(), keys: last.choices ?? [] });
      if (g.box !== last) opened = g.voice.now();
      last = g.box;
    };
    const first = () => g.voice.said.some((l) => l.choice === 0 && l.start >= opened);
    for (let n = 0; n < 3000 && !g.st()?.free; n++) {
      if (waits && g.box?.choices?.length && !first()) g.step();
      else {
        let k = 0;
        g.play(() => k++ > 0, { seconds: 1 });
      }
    }
    assert.ok(g.st().free);
    assert.ok(choices.filter((c) => c.keys.length).length >= 3, 'two talks between the parts, and the last one');
    if (waits) assert.ok(g.voice.said.filter((l) => l.choice === 0).length >= 3, 'the voice said a choice of each talk');
    for (const l of g.voice.said.filter((x) => x.talk)) {
      const after = choices.filter((c) => c.from <= l.at).at(-1)?.t;
      assert.ok(l.start <= after && l.end <= after + STEP, `${l.key} at ${l.start.toFixed(1)}, the choice at ${after?.toFixed(1)}`);
    }
  }
});

test('four pairs of guests: four presses, one voice for each, and the other one speaks at a touch', async () => {
  const g = await visit();
  g.run(2.2);
  const [first, second] = PAIRS[0].map((i) => MORNING[i]);
  // A gift that its guest still holds takes no touch from the guest.
  assert.deepEqual(g.s.workTargets().map((t) => t.id).filter((id) => id.startsWith('gift')), []);
  g.press();
  assert.equal(g.st().greeted, 1);
  assert.equal(g.said(LINES.gift.morning[first.id]), 1);
  assert.equal(g.said(LINES.gift.morning[second.id]), 0);
  // The two gifts, the two waves, and the voice start together.
  for (const m of [first, second]) assert.ok(g.ent(whoOf(g, m.id)).cheer?.wave, m.id);
  g.run(1);
  for (const i of PAIRS[0]) {
    const [u, v] = giftAt(i);
    const near = MORNING.every((_, k) => k === i || Math.hypot(giftAt(k)[0] - u, giftAt(k)[1] - v) >= 2.2);
    assert.ok(near, 'no gift lands on another one');
  }
  g.tap(`g${PAIRS[0][1]}`);
  g.run(0.5);
  assert.equal(g.said(LINES.gift.morning[second.id]), 1);
  assert.equal(g.st().greeted, 1, 'this touch greets no new pair');
  for (let k = 0; k < 3; k++) { g.press(); g.run(0.6); }
  assert.equal(g.st().greeted, 4);
});

test('a touch on a gift: it moves and the voice says what it is, also while the cake is cut and in the free play; the duckling shakes its ribbon', async () => {
  const g = await visit();
  g.play(() => g.st()?.greeted === 4);
  g.run(1);
  const touchAll = (when) => {
    for (const [i, m] of MORNING.entries()) {
      const before = g.heard.length;
      g.tap(`gift${i}`);
      const turns = new Set();
      for (let k = 0; k < 14; k++) { g.step(); turns.add(Math.round((g.ent(`tet:gift${i}`).position.facing ?? 0) * 20)); }
      const events = g.heard.slice(before);
      assert.ok(events.some((e) => e.textKey === LINES.thing[m.id]), `${m.id} ${when}`);
      if (m.gift.startsWith('duckling')) {
        assert.ok(turns.size >= 3, 'it shakes');
        assert.ok(events.some((e) => e.type === 'sound' && e.sound === 'peep'));
      }
      g.run(1);
    }
  };
  g.play(() => g.s.workState('cat-banh')?.sits);
  touchAll('at the cut');
  g.play(() => g.st()?.free);
  touchAll('in the free play');
});

test('everybody eats: the child tastes the first cake, and after a fair cut each person takes the bowl and the pieces go', async () => {
  const g = await visit({ practice: 'noi-banh', tet: CAKES });
  g.play(() => g.s.workState('noi-banh')?.part === 'taste');
  assert.equal(g.said('tet.noi.taste'), 1);
  g.press();
  g.run(0.8);
  assert.equal(g.ent('hero').act, 'eat');
  assert.ok(!g.ent('hero').sits, 'the body shows the bite');
  g.run(2);
  assert.ok(!g.ent('noi-banh:bite') && g.ent('hero').act !== 'eat');
  for (const grade of [0, 2, 5]) {
    const m = await visit({ grade });
    const ate = new Set();
    m.each = () => { for (const e of m.s.state.entities) if (e.act === 'eat') ate.add(e.id); };
    m.play(() => m.st()?.free);
    for (const id of ['hero', 'npc:grandma', whoOf(m, EATERS[0]), whoOf(m, EATERS[1])]) assert.ok(ate.has(id), `${id}, grade ${grade}`);
    assert.ok(m.s.state.entities.every((e) => !/^(cat-banh|noi-banh):/.test(e.id)), 'nothing of the cut is left');
  }
});

test('night comes in the free play: bà calls one time, the guests walk home, and the child can stay (#236)', async () => {
  const g = await visit({ part: 3 });
  g.play(() => g.box?.textKey === END);
  g.s.command({ type: 'choose', n: 0 });
  g.run(6);
  const guests = g.st().guests.filter((id) => !['npc:grandma', NGHE].includes(id));
  const seen = () => guests.filter((id) => g.ent(id)?.position && !g.ent(id).hidden && Math.hypot(g.ent(id).position.x - g.ent('hero').position.x, g.ent(id).position.z - g.ent('hero').position.z) < 24);
  assert.equal(seen().length, guests.length, 'all the guests play by day');
  assert.equal(g.said(LINES.late), 0);
  g.s.state.clock.minutes = Math.floor(g.s.state.clock.minutes / 1440) * 1440 + 20 * 60 + 5;
  g.run(3);
  assert.equal(g.said(LINES.late), 1);
  const at = guests.map((id) => ({ ...g.ent(id)?.position }));
  g.run(0.3);
  const steps = guests.map((id, i) => (g.ent(id) ? Math.hypot(g.ent(id).position.x - at[i].x, g.ent(id).position.z - at[i].z) : 0));
  assert.ok(steps.filter((d) => d > 0.2 && d < 4).length >= 3, `one sees them walk: ${steps}`);
  g.run(8);
  assert.deepEqual(seen(), [], 'the guests are at home');
  assert.ok(g.ent('npc:grandma') && g.st().free, 'bà and the child are there, and the yard is open');
  g.run(30);
  assert.equal(g.said(LINES.late), 1, 'one time');
  const from = { ...g.ent('hero').position };
  g.s.command({ type: 'move', dx: 1, dz: 0 });
  g.run(1.5);
  g.s.command({ type: 'move', dx: 0, dz: 0 });
  assert.ok(Math.hypot(g.ent('hero').position.x - from.x, g.ent('hero').position.z - from.z) > 1, 'the child still walks');
});

test('free play: the guests stay, no work starts by itself, the child can walk and ride, the two children hop, and bà has three choices', async () => {
  const g = await visit({ part: 3 });
  g.play(() => g.box?.textKey === END);
  assert.equal(g.box.choices.length, 3);
  g.s.command({ type: 'choose', n: 0 });
  g.run(1);
  assert.ok(g.st().free && !g.st().sits);
  assert.ok(g.s.matView()?.length, 'the view stays on the yard with all the guests');
  const kids = ['npc:loco-child', 'npc:loco-child-2'].map((id) => whoOf(g, id));
  const hops = Object.fromEntries(kids.map((id) => [id, 0]));
  const place = Object.fromEntries(kids.map((id) => [id, { ...g.ent(id).position }]));
  const was = {};
  // Each child hops at the place beside the mat (#235: the squares on the mat were only a picture), and waves.
  g.each = () => { for (const id of kids) { const { cheer, position: p } = g.ent(id); if (cheer && cheer !== was[id] && cheer.hops > 1 && cheer.wave) hops[id] += 1; was[id] = cheer; assert.ok(Math.hypot(p.x - place[id].x, p.z - place[id].z) < 0.2, `${id} stays`); } };
  g.run(30);
  g.each = null;
  for (const id of kids) assert.ok(hops[id] > 5, `${id} plays`);
  for (const w of ['goi-banh', 'noi-banh', 'cat-banh']) assert.equal(g.s.workState(w), null, w);
  assert.equal(g.box, null);
  // The child rides Nghé over the yard.
  const from = { ...g.ent('hero').position };
  g.s.command({ type: 'tap', target: { pet: NGHE } });
  g.run(6);
  if (!g.ent('hero').riding) {
    assert.equal(g.s.action()?.act, 'ride', JSON.stringify(g.s.action()));
    g.press();
    g.run(1);
  }
  assert.equal(g.ent('hero').riding, NGHE);
  g.s.command({ type: 'move', dx: 1, dz: 0 });
  g.run(1.5);
  g.s.command({ type: 'move', dx: 0, dz: 0 });
  assert.ok(Math.hypot(g.ent('hero').position.x - from.x, g.ent('hero').position.z - from.z) > 3);
  g.s.command({ type: 'move', dx: 1, dz: 0 });
  g.run(5);
  g.s.command({ type: 'move', dx: 0, dz: 0 });
  assert.equal(g.s.matView(), null, 'far from the yard the view goes with the child');
  // A touch on bà brings the choices again: a new evening, or the way home.
  g.tap('host');
  g.run(0.5);
  assert.equal(g.box?.textKey, END);
  g.s.command({ type: 'choose', n: 1 });
  g.run(1);
  assert.ok(g.s.workState('goi-banh')?.sits, '"Gói nữa bà ơi!" starts the wrap');
});

test('the last cake for Nghé, the card for the parents with a line of bà, and each new line in both languages', async () => {
  const g = await visit({ part: 3 });
  g.run(1);
  g.tap(NGHE);
  g.press();
  g.run(3);
  assert.equal(g.st().last, NGHE);
  assert.equal(g.said(LINES.thanks[NGHE]), 1);
  g.play(() => g.box?.screen === 'tetNote', { every: 0.1 });
  assert.equal(g.box.cmd.line, LINES.parents);
  assert.equal(g.s.profile.tet.tet.card, 'new', 'the flag on the lock waits for a parent');
  for (const key of [...Object.values(LINES.thing), LINES.free, LINES.play, LINES.parents, LINES.thanks[NGHE], END, 'dlg.grandma.tet.again', 'tet.noi.taste']) assert.ok(vi[key] && en[key], key);
});
