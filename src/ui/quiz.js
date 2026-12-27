// A sequence of questions with feedback after mistakes: first a hint,
// then the same sum with its picture, then the answer and a similar problem. It has no health loss.
// Trials, practice, lessons, and the rice counting use it.
import { h, img, button, wait } from './dom.js';
import { t, tg } from './i18n.js';
import { speak, whenQuiet } from './speak.js';
import { renderQuestion, feedbackLine, textOf, answerText } from './question.js';
import { factKey, factState } from '../core/planting.js';
import { portrait } from './dialogue.js';
import { portraitCanvas } from './portraits.js';
import { checkAnswer } from '../core/solver.js';
import { feedbackFor } from '../core/learner.js';
import { createSeen, otherLevels } from '../core/fresh.js';

// opts: { title, speaker, count (null = no end), pips (a pip for each question of the count),
//         most (no more than this many questions, with the new tries after a wrong one),
//         stoppable (a stop button also with a count),
//         next(): problem, similar(problem): problem,
//         alternatives(): [makers] (other ways to make a problem, for example other skills of a trial),
//         record: true, header: element, onEach(result) }
// A quiz never shows the same question twice. When the usual way gives no new question,
// the quiz uses the alternatives, and then other levels of the skill.
// Return a Promise of { correct, total, stopped, skills } (skills: the skills of the questions shown).
export function runQuiz(ctx, opts) {
  return new Promise((resolve) => {
    const layer = h('div', { class: 'modal-layer' });
    const panel = h('div', { class: 'panel quiz' });
    const progress = h('span', { style: { width: '0%' } });
    const counter = h('div', { class: 'muted' });
    const head = h('div', { class: 'panel-head' }, [
      h('h2', { text: opts.title }),
      opts.count === null || opts.stoppable ? button(t('quiz.stop'), () => finish(true), { cls: 'btn small paper' }) : null,
    ]);
    // The questions that are left, as pips (#112: "It still says 9, and it never ends.").
    const pips = opts.pips && opts.count ? h('div', { class: 'quiz-pips', 'aria-hidden': 'true' }, Array.from({ length: opts.count }, () => h('span'))) : null;
    const top = h('div', { class: 'quiz-top' }, [
      opts.speaker ? portrait(ctx, opts.speaker) : null,
      h('div', { class: 'quiz-progress' }, [counter, pips ?? (opts.count ? h('div', { class: 'progress-bar' }, [progress]) : null), opts.header ?? null]),
    ]);
    const slot = h('div');
    const feedback = feedbackLine();
    panel.append(head, top, slot, feedback.el);
    layer.append(panel);
    ctx.ui.append(layer);

    let correct = 0;
    let asked = 0;
    let shown = 0;
    let closed = false;
    let current = null;
    let problem = null;
    let mistakes = 0;
    let recorded = false;
    const seen = createSeen(ctx.seen);

    // A new problem: the first maker, then the alternatives, then other levels of the skill.
    function fresh(make) {
      // The skill and the level of the usual problem give the other levels to try.
      const sample = make();
      const skill = sample && ctx.graph.get(sample.skill);
      const levels = skill ? otherLevels(ctx.learner, skill, sample.level) : [];
      let used = false;
      const first = () => {
        if (!used) {
          used = true;
          return sample;
        }
        return make();
      };
      return seen.fresh([first, ...(opts.alternatives?.() ?? []), ...levels]);
    }

    function show(p) {
      if (!p) {
        finish(false);
        return;
      }
      problem = p;
      shown += 1;
      // The current problem, for automatic tests of the whole game.
      ctx.activeProblem = p;
      mistakes = 0;
      recorded = false;
      feedback.clear();
      current?.destroy();
      current = renderQuestion(problem, { onAnswer, ctx });
      slot.replaceChildren(current.el);
      counter.textContent = opts.count ? t('quiz.of', { n: asked + 1, total: opts.count }) : t('practice.count', { correct });
      if (opts.count) progress.style.width = `${(asked / opts.count) * 100}%`;
      pips?.querySelectorAll('span').forEach((x, i) => x.classList.toggle('on', i < asked));
    }

    function record(ok) {
      if (recorded || opts.record === false) return;
      recorded = true;
      ctx.diary?.result('quiz', { skill: problem.skill, ok });
      const change = ctx.learner.record(problem, ok, { choices: problem.kind === 'choice' ? problem.choices?.length ?? 0 : 0 });
      ctx.profile.stats[ok ? 'correct' : 'mistakes'] += 1;
      // The outside check of the facts of the table (#25, rule 26): the fact, and whether the child
      // knows it in the world (confident in the memory of the facts).
      if (/^math\.mul\./.test(problem.skill) && problem.expr?.op === 'mul') {
        const { a, b } = problem.expr;
        const fact = a >= 1 && a <= 10 && b >= 1 && b <= 10 ? factKey(a, b) : null;
        const known = Boolean(fact && Object.values(ctx.profile.facts ?? {}).some((mem) => factState(mem[fact]) === 'confident'));
        ctx.log?.('quiz', { skill: problem.skill, fact, known, correct: ok });
      }
      opts.onEach?.({ problem, ok, change });
    }

    async function onAnswer(response, btn) {
      const ok = checkAnswer(problem, response);
      if (ok) {
        record(true);
        current.lock();
        if (mistakes === 0) correct += 1;
        asked += 1;
        ctx.bus.emit('sound', 'correct');
        btn?.classList.add('pop');
        const praise = `praise.${1 + Math.floor(Math.random() * 5)}`;
        feedback.show('good', t(praise), { key: praise });
        await wait(1100);
        // Let the voice finish the answer and the praise before the next question.
        await whenQuiet(3000);
        if (!closed) next();
        return;
      }
      record(false);
      mistakes += 1;
      ctx.bus.emit('sound', 'wrong');
      current.el.classList.add('shake');
      setTimeout(() => current?.el.classList.remove('shake'), 350);
      const step = feedbackFor(mistakes, ctx.data.learning.feedback);
      if (step === 'hint') {
        feedback.show('hint', textOf(problem.hint), problem.hint.key ? problem.hint : null);
        current.unlock();
      } else if (step === 'picture') {
        // The same sum with its picture, never another sum (#205).
        const key = problem.visual?.type === 'dots' ? 'quiz.count.dots' : problem.visual ? 'quiz.look.picture' : null;
        feedback.show('example', key ? t(key) : textOf(problem.hint), key ? { key } : problem.hint.key ? problem.hint : null);
        current.el.querySelector('.visual')?.classList.add('look');
        current.unlock();
      } else {
        // Show the answer, then give a similar problem.
        current.lock();
        const answer = answerText(problem);
        // The explanation of a hand-written question tells the answer, so it comes only now.
        const explain = problem.explain ? ` ${textOf(problem.explain)}` : '';
        if (problem.visualNew) current.showVisual(problem.visualNew);
        feedback.show('example', t('quiz.answer.is', { answer }) + explain, { key: 'quiz.answer.is', params: { answer } });
        asked += 1;
        await wait(explain ? 4000 : 2600);
        if (closed) return;
        if ((opts.count && asked >= opts.count) || (opts.most && shown >= opts.most)) {
          finish(false);
          return;
        }
        asked -= 1;
        show(fresh(opts.similar ? () => opts.similar(problem) : opts.next));
      }
    }

    function next() {
      if ((opts.count && asked >= opts.count) || (opts.most && shown >= opts.most)) {
        finish(false);
        return;
      }
      show(fresh(opts.next));
    }

    function finish(stopped) {
      if (closed) return;
      closed = true;
      current?.destroy();
      layer.remove();
      ctx.save('quiz');
      resolve({ correct, total: asked, stopped, skills: seen.skills() });
    }

    show(fresh(opts.next));
  });
}

// A short panel that shows a message, an optional picture (art: an SVG of the UI; look: a rendered
// figure or view of data/figures.json, src/ui/portraits.js), and rewards.
// lines: several lines in one message ([{ key, params }]), spoken one after the other (#136: the
// result of a placement).
export function showMessage(ctx, { title, textKey, params: own = {}, lines = null, art = null, look = null, rewards = null, speaker = null, rewardsKey = 'trial.reward', noteKey = null, looks = null }) {
  const params = { ...ctx.textParams(), ...own };
  return new Promise((resolve) => {
    const layer = h('div', { class: 'modal-layer' });
    const close = () => { layer.remove(); resolve(); };
    const body = h('div', { class: 'col center', style: { alignItems: 'center' } }, [
      speaker ? portrait(ctx, speaker) : null,
      art ? img(art, '', '') : null,
      look ? portraitCanvas(ctx, look, { framing: 'full', size: 160 }) : null,
      looks ? h('div', { class: 'row', style: { justifyContent: 'center' } }, looks.map((l) => portraitCanvas(ctx, l, { framing: 'full', size: 140 }))) : null,
      h('p', { class: 'prompt', text: lines ? lines.map((l) => tg(l.key, { ...params, ...l.params })).join(' ') : tg(textKey, params) }),
      rewards && Object.keys(rewards).length ? h('div', { class: 'col', style: { alignItems: 'center' } }, [
        h('p', { text: t(rewardsKey) }),
        h('div', { class: 'reward' }, Object.entries(rewards).map(([item, n]) => h('span', { class: 'count' }, [
          img(ctx.data.items.items[item]?.art ?? 'ui/star', 'count-icon'), h('span', { text: n > 0 ? `+${n}` : `${n}` }),
        ]))),
      ]) : null,
      noteKey ? h('p', { text: t(noteKey) }) : null,
      button(t('ui.ok'), close, { cls: 'btn big red main-btn' }),
    ]);
    if (art) body.querySelector('img:not(.layer)')?.setAttribute('style', 'width:min(30vmin,160px)');
    const panel = h('div', { class: 'panel', style: { width: 'min(640px, 100%)' } }, [
      title ? h('div', { class: 'panel-head' }, [h('h2', { text: title })]) : null,
      body,
    ]);
    layer.append(panel);
    ctx.ui.append(layer);
    if (lines) lines.forEach((l, i) => speak(l.key, { ...params, ...l.params }, { queue: i > 0 }));
    else speak(textKey, params);
  });
}
