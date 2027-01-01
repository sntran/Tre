// The screens that open over the village: practice with the teacher, and more. (The Five Trials and the
// rice for Gióng are work in the village: src/core/world/systems/work.js.)
import { registerModal } from './registry.js';
import { runQuiz, showMessage } from './quiz.js';
import { h, button } from './dom.js';
import { portraitCanvas } from './portraits.js';
import { speak, speakText, stop } from './speak.js';
import { renderVisual, shapeSvg } from './visuals.js';
import { voiceOf } from '../core/voices.js';
import { t, setChosenNames } from './i18n.js';
import { setFriendName, chosenGlossNames, setFlag } from '../core/profile.js';
import { eraExam, practiceChoices, practiceSkill } from '../core/exam.js';
import { helpPictureOf } from '../core/generators.js';

// The card for the parents after the morning of Tết (#223): what the child did, and one thing for the real table.
registerModal('tetNote', (ctx, cmd = {}) => new Promise((resolve) => {
  const layer = h('div', { class: 'modal-layer' });
  const close = () => { layer.remove(); resolve(); };
  // Bà says to the child what the card is for (#229). The card is also on the parent page.
  const { line, speaker } = cmd;
  const voice = speaker ? voiceOf(speaker.replace(/^npc:/, ''), { npcs: ctx.data.npcs?.npcs, friends: ctx.data.friends?.friends, voices: ctx.data.game?.voices }, ctx.profile) : null;
  const say = () => speak(line, null, { voice, force: true });
  layer.append(h('div', { class: 'panel tet-note' }, [
    // The title is the top of the page (#236: under the line of bà it lay over her box).
    h('div', { class: 'panel-head' }, [h('h2', { text: t('parent.tet.title') })]),
    line ? h('button', { class: 'tet-note-line', type: 'button', onclick: say }, [portraitCanvas(ctx, ctx.data.figures.figures.grandma, { size: 64 }), h('span', { text: t(line) })]) : null,
    ...tetLines(ctx.profile, cmd.cakes).map((text) => h('p', { text })),
    button(t('ui.ok'), close, { cls: 'btn big red' }),
  ]));
  ctx.ui.append(layer);
  if (line) say();
}));
export const tetLines = (profile, cakes = 3) => [t('parent.tet.did', { name: profile.hero.name, cakes: { key: `num.${cakes}` } }), t('parent.tet.table')];

// Practice with the teacher (#205): the questions are the set of the last test of the grade of the child,
// each with its picture, four in a round. A wrong answer gets the same sum again with its picture, never
// another sum ("He told me! 8!"). kind 'exam': the short practice of one thing after the last test (#198).
registerModal('practice', async (ctx, cmd = {}) => {
  const cfg = ctx.data.learning.exam.era1;
  const { ladder, params } = eraExam(ctx.graph, cfg, ctx.profile.grade, ctx.data.learning.rating);
  const exam = cmd.kind === 'exam';
  const make = (skill) => {
    const p = ctx.learner.problem(skill, { level: 1, exam: true, params: params[skill] });
    p.visual = helpPictureOf(p);
    return p;
  };
  const choices = practiceChoices(ladder, ctx.profile.grade, (id) => ctx.profile.learning?.skills?.[id]?.p ?? 0);
  const skill = exam ? practiceSkill(ctx.profile) ?? ladder[0].skill : await chooseSkill(ctx, choices.map((id) => ({ id, visual: make(id).visual })));
  if (skill === undefined) return;
  // null: the teacher chooses; the questions go through the choices in turn.
  let k = 0;
  const next = () => make(skill ?? choices[k++ % choices.length]);
  const out = await runQuiz(ctx, { title: t('practice.title'), speaker: 'teacher', count: exam ? cfg.practice : PRACTICE_ROUND, most: exam ? cfg.mostPractice : PRACTICE_MOST, pips: true, stoppable: true, next, similar: (p) => make(p.skill) });
  if (exam) {
    // It is done also when the child stops it: it never closes the way back to the messenger.
    setFlag(ctx.profile, 'exam.practiced');
    await ctx.save('practice');
  } else if (out.stopped || !out.total) return;
  await showMessage(ctx, { title: t('practice.title'), textKey: exam ? 'practice.exam.end' : 'practice.end', params: { total: { key: `num.${out.total}` } }, speaker: 'teacher' });
});
export const PRACTICE_ROUND = 4;
const PRACTICE_MOST = 6; // with the new tries after a wrong answer

// The child picks a picture (up to grade 2: big pictures and no words), or a picture with its name. The
// voice says each one in turn. Return a skill, null for the choice of the teacher, or undefined to close.
function chooseSkill(ctx, list) {
  return new Promise((resolve) => {
    const layer = h('div', { class: 'modal-layer' });
    let open = true;
    const done = (v) => {
      open = false;
      stop();
      layer.remove();
      resolve(v);
    };
    const voice = voiceOf('teacher', { npcs: ctx.data.npcs?.npcs, friends: ctx.data.friends?.friends, voices: ctx.data.game?.voices }, ctx.profile);
    const words = Number(ctx.profile.grade ?? 0) >= PRACTICE_WORDS;
    const cards = list.map(({ id, visual }) => {
      const name = `practice.do.${id}`;
      const card = h('button', { class: 'btn practice-card', type: 'button', 'aria-label': t(name) }, [
        renderVisual(visual) ?? shapeSvg('triangle'),
        words ? h('span', { text: t(name) }) : null,
      ]);
      card.addEventListener('click', () => done(id));
      return card;
    });
    layer.append(h('div', { class: 'panel' }, [
      h('div', { class: 'panel-head' }, [h('h2', { text: t('practice.title') }), button(null, () => done(undefined), { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') })]),
      h('p', { class: 'prompt', text: t('practice.read') }),
      h('div', { class: 'choice-grid practice-cards' }, cards),
      words ? h('div', { class: 'row' }, [button(t('practice.mixed'), () => done(null), { cls: 'btn red' })]) : null,
    ]));
    ctx.ui.append(layer);
    const say = (i) => {
      cards.forEach((c, k) => c.classList.toggle('reading', open && k === i));
      if (open && i < cards.length) speak(`practice.do.${list[i].id}`, null, { voice, queue: true, onEnd: () => say(i + 1) });
    };
    speak('practice.read', null, { voice, onEnd: () => say(0) });
  });
}
const PRACTICE_WORDS = 3; // the grade that reads the names of the pictures

// The player gives a name to a new friend. The usual name is ready in the box.
registerModal('nameFriend', (ctx, cmd) => new Promise((resolve) => {
  const f = ctx.data.friends.friends[cmd.id];
  const usual = ctx.profile.friendNames?.[cmd.id] ?? t(f.nameKey);
  const max = ctx.data.hero.nameMax;
  const layer = h('div', { class: 'modal-layer' });
  const input = h('input', { class: 'name-input', type: 'text', maxlength: String(max), autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', 'aria-label': t('friend.name.title') });
  input.value = usual;
  // Names to touch, for a child who cannot type yet: the voice says each one (#197).
  const names = [t(f.nameKey), ...(ctx.data.hero.friendNames?.[cmd.id] ?? [])];
  const choices = h('div', { class: 'choice-row name-choices' }, names.map((n) => button(n, () => {
    input.value = n;
    speakText(n);
  }, { cls: 'btn small paper' })));
  const done = async () => {
    setFriendName(ctx.profile, cmd.id, input.value || usual, max);
    setChosenNames(chosenGlossNames(ctx.profile, ctx.data.friends.friends));
    await ctx.save('friend-name');
    layer.remove();
    resolve();
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); });
  layer.append(h('div', { class: 'panel', style: { width: 'min(520px, 100%)' } }, [
    h('div', { class: 'panel-head' }, [h('h2', { text: t('friend.name.title') })]),
    h('div', { class: 'col', style: { alignItems: 'center' } }, [
      portraitCanvas(ctx, ctx.data.figures.figures[cmd.id], { framing: 'bust', size: 120, cls: 'friend-name-art' }),
      h('p', { class: 'center', text: t('friend.name.note', { usual: t(f.nameKey) }) }),
      input,
      choices,
      button(t('ui.ok'), done, { cls: 'btn big red' }),
    ]),
  ]));
  ctx.ui.append(layer);
  speak('friend.name.title');
  speak('friend.name.note', { usual: t(f.nameKey) }, { queue: true });
  input.focus();
  input.select();
}));
