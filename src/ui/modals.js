// The screens that open over the village: practice with the teacher, and more. (The Five Trials and the
// rice for Gióng are work in the village: src/core/world/systems/work.js.)
import { registerModal } from './registry.js';
import { runQuiz, showMessage } from './quiz.js';
import { h, button } from './dom.js';
import { portraitCanvas } from './portraits.js';
import { speak, speakText } from './speak.js';
import { voiceOf } from '../core/voices.js';
import { t, setChosenNames } from './i18n.js';
import { setFriendName, chosenGlossNames, setFlag } from '../core/profile.js';
import { eraExam, practiceSkill } from '../core/exam.js';
import { helpPictureOf } from '../core/generators.js';

function similar(ctx) {
  return (p) => ctx.learner.problem(p.skill, { level: p.level });
}

// Practice with the teacher: no health loss. A round has PRACTICE_ROUND questions, with a pip for
// each, and the teacher says a line at the end (#112: the practice never ended).
export const PRACTICE_ROUND = 8;
registerModal('practice', async (ctx, cmd = {}) => {
  // The short practice of one thing after the last test (#198), with the picture that helps. It is done
  // also when the child stops it: it never closes the way back to the messenger.
  if (cmd.kind === 'exam') {
    const cfg = ctx.data.learning.exam.era1;
    const { ladder, params } = eraExam(ctx.graph, cfg, ctx.profile.grade, ctx.data.learning.rating);
    const skill = practiceSkill(ctx.profile) ?? ladder[0].skill;
    const make = () => {
      const p = ctx.learner.problem(skill, { level: 1, exam: true, params: params[skill] });
      p.visual = helpPictureOf(p);
      return p;
    };
    await runQuiz(ctx, { title: t('practice.title'), speaker: 'teacher', count: cfg.practice, most: cfg.mostPractice, pips: true, stoppable: true, next: make, similar: make });
    setFlag(ctx.profile, 'exam.practiced');
    await ctx.save('practice');
    await showMessage(ctx, { title: t('practice.title'), textKey: 'practice.exam.end', speaker: 'teacher' });
    return;
  }
  const skillId = await chooseSkill(ctx);
  if (skillId === undefined) return;
  const out = await runQuiz(ctx, {
    title: t('practice.title'),
    speaker: 'teacher',
    count: PRACTICE_ROUND,
    pips: true,
    stoppable: true,
    next: () => (skillId ? ctx.learner.problem(skillId) : ctx.learner.next()),
    similar: similar(ctx),
  });
  if (out.stopped || !out.total) return;
  await showMessage(ctx, { title: t('practice.title'), textKey: 'practice.end', params: { total: { key: `num.${out.total}` } }, speaker: 'teacher' });
});

// Let the player pick a skill. Return null for the teacher's choice, or undefined to close.
function chooseSkill(ctx) {
  return new Promise((resolve) => {
    const layer = h('div', { class: 'modal-layer' });
    const done = (v) => { layer.remove(); resolve(v); };
    const learner = ctx.learner;
    const open = ctx.graph.all().filter((s) => learner.unlocked(s.id) && (s.grade <= ctx.profile.grade + 1));
    const practice = new Set(learner.toPractice());
    open.sort((a, b) => (practice.has(b.id) - practice.has(a.id)) || a.grade - b.grade);
    const list = h('div', { class: 'choice-grid' });
    for (const s of open.slice(0, 12)) {
      list.append(button(t(`skill.${s.id}`), () => done(s.id), { cls: `btn ${practice.has(s.id) ? '' : 'paper'}` }));
    }
    layer.append(h('div', { class: 'panel' }, [
      h('div', { class: 'panel-head' }, [h('h2', { text: t('practice.title') }), button(null, () => done(undefined), { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') })]),
      h('p', { class: 'center', text: t('practice.note') }),
      h('p', { class: 'prompt', text: t('practice.choose') }),
      h('div', { class: 'row' }, [button(t('practice.mixed'), () => done(null), { cls: 'btn red big' })]),
      list,
    ]));
    ctx.ui.append(layer);
    // The list is read aloud (#89: "So many words! No voice reads them.").
    speak('practice.read', null, { voice: voiceOf('teacher', { npcs: ctx.data.npcs?.npcs, friends: ctx.data.friends?.friends, voices: ctx.data.game?.voices }, ctx.profile) });
  });
}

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
