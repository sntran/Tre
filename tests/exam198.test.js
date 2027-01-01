// The last test and the end of the story (#198): questions of the grade of the child, a pass mark for
// each grade from the simulation, a short practice in place of "chưa qua", and one scene in the village.
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { createSkillGraph } from '../src/core/skills.js';
import { gradeBase } from '../src/core/rating.js';
import { createExam, eraExam, eraSettings, bestKnown, againExam, passMarkFor, simulateExams, strengths, practiceSkill } from '../src/core/exam.js';
import { generate, helpPictureOf } from '../src/core/generators.js';
import { createI18n } from '../src/core/i18n.js';
import { heroLook } from '../src/world/figures.js';
import { tableOf } from '../src/core/table.js';
import { currentGoal } from '../src/core/quests.js';
import { conditionState } from '../src/core/game.js';
import { validate } from '../src/core/save.js';
import { getEntity } from '../src/core/world/state.js';
import { runHeadless } from './story-run.js';
import { STEP } from './restless.js';
import { skillsData, learningConfig as cfg, load } from './helpers.js';

const graph = createSkillGraph(skillsData);
const era1 = cfg.exam.era1;
const settings = eraSettings(cfg.exam);
const GRADES = Object.keys(era1.grades).map(Number);
const examOf = (grade) => eraExam(graph, era1, grade, cfg.rating);
const vi = createI18n(load('i18n/vi.json'), 'vi');
const en = createI18n(load('i18n/en.json'), 'en');
const quests = load('data/quests.json').quests;

test('the pass mark of each grade comes from the simulation, and at the base rating of the grade 90 of 100 children pass the first test', () => {
  for (const grade of GRADES) {
    const { ladder, pass } = examOf(grade);
    const ability = gradeBase(grade, cfg.rating);
    const run = (seed, runs) => simulateExams({ ladder, settings, ability, start: ability, runs, seed, rngOf: createRng });
    const mark = passMarkFor(run(era1.simulationSeed, era1.simulationRuns), era1.passShare, ladder[0].rating - 200);
    assert.equal(pass, mark, `grade ${grade}: run node tools/pass-marks.mjs, and copy the marks`);
    // Pre-K has the questions of K, one year too hard: the mark cannot go lower than all answers wrong.
    if (grade < 0) continue;
    const r = run('fresh', 3000);
    const share = r.filter((x) => x >= pass).length / r.length;
    assert.ok(share >= 0.9, `grade ${grade}: ${(share * 100).toFixed(1)} of 100 pass the first test`);
  }
});

test('all answers right pass, and all answers wrong do not, at each grade', () => {
  for (const grade of GRADES) {
    const { ladder, pass } = examOf(grade);
    for (const ok of [true, false]) {
      const exam = createExam({ ladder, settings, rng: createRng(`all${grade}`), start: gradeBase(grade, cfg.rating) });
      while (!exam.done) {
        exam.next();
        exam.answer(ok);
      }
      assert.equal(exam.result().ability >= pass, ok, `grade ${grade}, all ${ok ? 'right' : 'wrong'}: ${exam.result().ability}, mark ${pass}`);
    }
  }
});

test('the questions are of the grade of the child and of the grade below it, and K counts to 10', () => {
  for (const grade of GRADES) {
    const { ladder, params } = examOf(grade);
    assert.ok(ladder.length >= 5, `grade ${grade}: five kinds or more`);
    for (const it of ladder) {
      const own = graph.get(it.skill).grade;
      // Grade 1 has one kind of grade 2: to go over ten with the sticks (#241: each grade has its own five kinds or more).
      const top = grade === 1 ? 2 : Math.max(1, grade);
      assert.ok(own <= top, `grade ${grade}: ${it.skill} is of grade ${own}`);
      // From grade 3, no "1 + 3 = ?" (a share with a rest is of grade 3 by its own numbers).
      if (grade >= 3) assert.ok(own >= grade - 1 || params[it.skill]?.rest, `grade ${grade}: ${it.skill} is of grade ${own}`);
      const rng = createRng(`q${grade}:${it.skill}`);
      const skill = params[it.skill] ? { ...graph.get(it.skill), exam: params[it.skill] } : graph.get(it.skill);
      for (let i = 0; i < 60; i++) {
        const p = generate(skill, 1, rng, { exam: true });
        if (grade > 0) continue;
        const numbers = Object.values(p.expr).flat().filter((x) => typeof x === 'number');
        assert.ok(numbers.every((x) => x <= 10) && !(p.kind === 'numeric' && p.answer > 10), `K: ${it.skill} ${JSON.stringify(p.expr)} = ${p.answer}`);
      }
    }
  }
});

test('after a miss the messenger names one good thing and one thing to practice in words of a task, and three questions with a picture end the test', () => {
  for (const grade of GRADES) {
    const { ladder, params } = examOf(grade);
    for (const it of ladder) for (const i of [vi, en]) assert.ok(i.has(`exam.do.${it.skill}`), `exam.do.${it.skill}`);
    // Four wrong answers and some right ones.
    const exam = createExam({ ladder, settings, rng: createRng(`four${grade}`), start: gradeBase(grade, cfg.rating) });
    for (let n = 0; !exam.done; n++) {
      exam.next();
      exam.answer(n % 2 === 1);
    }
    const s = strengths(exam.result(), ladder);
    assert.ok(s.good && s.next && s.good !== s.next, `grade ${grade}: ${s.good}, ${s.next}`);
    const again = againExam({ ladder, skill: s.next, count: era1.again });
    let asked = 0;
    while (!again.done) {
      const item = again.next();
      assert.equal(item.skill, s.next);
      asked += 1;
      again.answer(false);
    }
    assert.equal(asked, 3);
    assert.equal(again.next(), null);
    // The picture that helps: a picture for each kind of the test, and never the answer in figures.
    for (const it of ladder) {
      const rng = createRng(`pic${grade}:${it.skill}`);
      const skill = params[it.skill] ? { ...graph.get(it.skill), exam: params[it.skill] } : graph.get(it.skill);
      let seen = 0;
      for (let i = 0; i < 20; i++) {
        const p = generate(skill, 1, rng, { exam: true });
        const pic = helpPictureOf(p);
        if (pic || p.choices?.some((c) => c.shape) || tableOf(p)) seen += 1;
        if (pic?.type === 'row' && ['next', 'prev', 'plus10'].includes(p.expr.op)) assert.ok(!pic.items.includes(String(p.answer)), `${it.skill}: ${pic.items}`);
      }
      if (grade <= 2) assert.ok(seen >= 10, `grade ${grade}: ${it.skill} has a picture in ${seen} of 20`);
    }
  }
  assert.equal(practiceSkill({ learning: { exams: [{ practice: 'math.add.10' }, { kind: 'era1' }] } }), 'math.add.10');
  assert.equal(practiceSkill({ learning: {} }), null);
});

test('after a miss the star goes to the teacher for one short practice, and then back to the messenger', () => {
  const flags = {};
  const each = (d) => {
    for (const f of d?.flags ?? []) flags[f] = true;
    each2(d);
  };
  const each2 = (d) => (d?.any ?? []).slice(0, 1).forEach(each);
  for (const q of quests) {
    if (q.id === 'exam') break;
    each(q.when);
    for (const s of q.steps) each(s.done);
  }
  flags['giong.farewell'] = true;
  const goal = () => currentGoal(quests, conditionState({ flags, grade: 0, inventory: {}, calling: null }))?.step;
  assert.equal(goal().target, 'messenger');
  flags['exam.practice'] = true;
  assert.equal(goal().target, 'teacher');
  flags['exam.practiced'] = true;
  assert.equal(goal().target, 'messenger');
  flags['exam.era1.passed'] = true;
  assert.equal(goal().id, 'calling');
  flags['calling.chosen'] = true;
  // The story is over: the days after it lead on (#205, src/core/daywork.js).
  assert.equal(goal(), undefined);
});

test('one press more next to the messenger after a miss is not the second test: he sends the child to the teacher first', () => {
  const messenger = load('data/npcs.json').npcs.messenger;
  const says = (...flags) => messenger.talk.find((t) => (t.when?.flags ?? []).every((f) => flags.includes(f)) && !(t.when?.notFlags ?? []).some((f) => flags.includes(f)))?.dialogue;
  assert.equal(says('giong.farewell'), 'messenger.thanks');
  assert.equal(says('giong.farewell', 'exam.practice'), 'messenger.practice');
  assert.equal(says('giong.farewell', 'exam.practice', 'exam.practiced'), 'messenger.again');
  const opens = JSON.stringify(load('data/dialogue/giong.json').dialogues.find((d) => d.id === 'messenger.practice'));
  assert.ok(!opens.includes('exam"'), 'his line opens no test');
});

// The flags of a child who passed the last test.
function passedFlags() {
  const flags = { 'intro.seen': true, 'exam.era1.passed': true };
  const each = (d) => {
    for (const f of d?.flags ?? []) flags[f] = true;
    (d?.any ?? []).slice(0, 1).forEach(each);
  };
  for (const q of quests) {
    if (q.id === 'home') break;
    each(q.when);
    for (const s of q.steps) each(s.done);
  }
  return flags;
}
async function theEnd({ grade = 0, clock = 600 } = {}) {
  let session = null;
  const events = [];
  await runHeadless({ name: 'end-198', profile: { name: 'An', grade, lang: 'vi', seed: 7, flags: passedFlags() }, clock, at: ['phu-dong', 36, 28], steps: [{ wait: 0.1 }] }, {
    onSession: (s) => {
      session = s;
      s.listen((e) => events.push(e));
    },
  });
  const run = (sec, each = null) => {
    for (let i = 0; i < sec / STEP; i++) {
      session.step();
      session.events();
      if (each?.()) return true;
    }
    return false;
  };
  return { session, events, run };
}
const PEOPLE = ['grandma', 'teacher', 'healer', 'smith', 'fisher', 'woodcutter', 'elder'];

test('the end is one scene: all come to the messenger, he names the hero and ties his yellow band, and then one card and the morning at home', async () => {
  const { session, events, run } = await theEnd();
  const e = (id) => getEntity(session.state, id);
  assert.ok(run(3, () => Boolean(session.legend())), 'the scene starts by itself');
  assert.ok(run(14, () => session.legend()?.line === 'title.scene.joy'), 'the people cheer');
  run(1);
  const hero = e('hero').position;
  const near = (id) => {
    const q = e(id) ?? e(id.replace('npc:', 'title:'));
    return q && !q.hidden && Math.hypot(q.position.x - hero.x, q.position.z - hero.z) < 11;
  };
  for (const ref of PEOPLE) assert.ok(near(`npc:${ref}`), `${ref} is beside the hero`);
  assert.ok(near('npc:messenger') && near('friend:nghe'), 'the messenger and Nghé');
  assert.equal(session.profile.hero.band, true);
  assert.ok(run(8, () => session.screen === 'chapter'), 'the card');
  assert.equal(events.filter((x) => x.type === 'open' && !['callout'].includes(x.screen)).length, 1, 'one card and no other box');
  assert.ok(!session.state.entities.some((x) => /^title:/.test(x.id)), 'no figure of the scene stays');
  const day = Math.floor(session.state.clock.minutes / 1440);
  session.command({ type: 'closed' });
  run(1);
  assert.ok(Math.floor(session.state.clock.minutes / 1440) > day || session.state.clock.minutes % 1440 < 600, 'the next morning');
  assert.ok(session.profile.flags['chapter1.end']);
  // The look of the hero has the yellow band, and the save keeps it.
  const look = heroLook(session.profile.hero, load('data/figures.json').hero);
  assert.equal(look.hat, 'band');
  assert.equal(look.band, 'yellow');
  validate(JSON.parse(JSON.stringify(session.profile)));
});

// A child who presses the big button right after the last test: the talk of the teacher does not come
// before the end of the story, and does not take its place.
test('a press in the first moment after the last test does not take the end of the story away', async () => {
  const { session, events, run } = await theEnd();
  delete session.profile.flags['exam.era1.passed'];
  run(1);
  const teacher = getEntity(session.state, 'npc:teacher');
  Object.assign(getEntity(session.state, 'hero').position, { x: teacher.position.x + 2, y: teacher.position.y, z: teacher.position.z });
  run(0.5);
  session.profile.flags['exam.era1.passed'] = true;
  const from = events.length;
  for (let i = 0; i < 5; i++) {
    session.command({ type: 'hands', id: session.action()?.id });
    session.command({ type: 'tap', target: { person: 'npc:teacher' } });
    run(0.1);
  }
  assert.ok(session.legend(), 'the scene started');
  assert.ok(!events.slice(from).some((x) => /teacher\.home/.test(x.textKey ?? '')), 'the teacher waits');
  assert.ok(run(40, () => session.screen === 'chapter'), 'the card');
  assert.ok(session.profile.hero.band && session.profile.flags['chapter1.end'], 'the band and the end');
});

test('a child who taps again and again still sees each moment of the scene', async () => {
  const { session, events, run } = await theEnd({ grade: 5 });
  assert.ok(run(3, () => Boolean(session.legend())));
  run(16, () => {
    session.command({ type: 'tap', target: {} });
    return session.screen === 'chapter';
  });
  assert.deepEqual(events.filter((x) => x.type === 'legendLine').map((x) => x.textKey), ['title.scene.drum', 'title.scene.name', 'title.scene.band', 'title.scene.joy']);
  assert.equal(events.filter((x) => x.type === 'heroBand').length, 1);
  assert.equal(session.screen, 'chapter');
});

test('the next morning the five helpers stand in a row by the teacher: a tap says the line of the person, and the big button chooses', async () => {
  const { session, events, run } = await theEnd({ grade: 2 });
  run(30, () => session.screen === 'chapter');
  session.command({ type: 'closed' });
  run(2);
  const e = (id) => getEntity(session.state, id);
  const callings = load('data/callings.json').callings;
  const row = callings.map((c) => e(`npc:${c.person}`));
  assert.ok(row.every((x) => x && !x.hidden), 'all five are there');
  // To the teacher, and one line of what to do.
  session.command({ type: 'tap', target: { person: 'npc:teacher' } });
  run(90, () => session.screen === 'say');
  assert.ok(events.some((x) => x.type === 'open' && x.textKey === 'calling.row'), 'the teacher says what the row is');
  session.command({ type: 'next' });
  run(20);
  const places = row.map((x) => x.position);
  for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 3, 'side by side');
  for (const a of places) assert.ok(places.some((b) => b !== a && Math.hypot(a.x - b.x, a.z - b.z) < 6), 'in one row');
  for (const c of callings) {
    session.command({ type: 'tap', target: { person: `npc:${c.person}` } });
    run(0.2);
    assert.ok(events.some((x) => x.type === 'open' && x.id === `npc:${c.person}` && x.textKey === `calling.${c.id}.say`), c.id);
    run(6);
    assert.equal(session.action()?.act, 'calling', c.id);
    assert.equal(session.action().target, `npc:${c.person}`);
    // A second touch on the same person says the line one time, and the button stays (#237).
    const said = () => events.filter((x) => x.type === 'open' && x.textKey === `calling.${c.id}.say`).length;
    const before = said();
    session.command({ type: 'tap', target: { person: `npc:${c.person}` } });
    run(2);
    assert.equal(said(), before + 1, `${c.id}: one line for one touch`);
    assert.equal(session.action()?.act, 'calling', c.id);
  }
  session.command({ type: 'tap', target: { person: 'npc:healer' } });
  run(6);
  session.command({ type: 'hands', id: session.action().id });
  assert.equal(session.profile.calling, 'healer');
  assert.ok(session.profile.flags['calling.chosen']);
  for (let i = 0; i < 12 && !session.profile.flags['chapter1.home']; i++) {
    session.command({ type: 'next' });
    run(0.5);
  }
  assert.ok(session.profile.flags['chapter1.home'], 'the teacher says the last lines');
});

// At night the scene started again and again (#198): the event of a person who goes home had the name of
// the event that starts the village again for a child who wakes at home (#196).
test('only the session starts the village again: no system of the world sends an event with that name', () => {
  const dir = new URL('../src/', import.meta.url);
  const files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js'));
  const text = Object.fromEntries(files.map((f) => [f, readFileSync(new URL(f, dir), 'utf8')]));
  const village = text['ui/village.js'];
  const starts = village.split(/\n      case '/).slice(1).filter((c) => /ctx\.go\('village'/.test(c.split('\n        return;')[0])).map((c) => c.slice(0, c.indexOf("'")));
  assert.ok(starts.includes('wakeHome') && starts.includes('goBack'), starts.join(' '));
  for (const type of starts) {
    const from = files.filter((f) => text[f].includes(`type: '${type}'`));
    assert.deepEqual(from, ['core/session.js'], type);
  }
});
