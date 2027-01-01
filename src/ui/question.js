// One question on the screen: the prompt, a picture, and the answer input
// (a number pad or choice buttons).
import { h, img, button } from './dom.js';
import { t, tg, lang, otherLang, tOther, shownNumber, pointKey } from './i18n.js';
import { speak, speakText, stop, whenQuiet } from './speak.js';
import { otherOnce, otherLineOn } from './dialogue.js';
import { renderVisual, shapeSvg } from './visuals.js';
import { renderTable } from './table.js';
import { formatNumber } from '../core/i18n.js';
import { helpPictureOf } from '../core/generators.js';

// The text of a problem prompt, hint, or example.
export function textOf(part, extra = {}) {
  if (!part) return '';
  if (part.text) return part.text;
  return tg(part.key, { ...part.params, ...extra });
}

export function speakPart(part, force = false, onEnd = null) {
  if (!part) return onEnd?.();
  if (part.key) speak(part.key, part.params, { force, onEnd });
  else if (part.text) speakText(part.text, lang(), { force, onEnd });
  else onEnd?.();
}

// The text of the correct answer.
export function answerText(problem) {
  if (problem.kind === 'choice') return choiceText(problem.choices[problem.answer]);
  if (problem.rest !== undefined) return t('prob.share.answer', { n: shownNumber(problem.answer), r: shownNumber(problem.rest) });
  return shownNumber(problem.answer);
}

// The text of a choice in the other language (#163: the EN button turned the question, and the
// answers stayed in Vietnamese).
export function choiceOther(c) {
  if (!c) return '';
  if (c.value !== undefined) return shownNumber(c.value, otherLang());
  if (c.fraction) return `${c.fraction[0]}/${c.fraction[1]}`;
  if (c.shape) return tOther(`shape.${c.shape}`);
  if (c.label?.key) return tOther(c.label.key, c.label.params);
  return choiceText(c);
}
const OTHER_CHOICES_MS = 4000;
// voice: the text is for the voice, which reads the number in the language of the game.
export function choiceText(c, voice = false) {
  if (!c) return '';
  if (c.value !== undefined) return voice ? formatNumber(c.value, lang()) : shownNumber(c.value);
  if (c.fraction) return `${c.fraction[0]}/${c.fraction[1]}`;
  if (c.shape) return t(`shape.${c.shape}`);
  if (c.label) return textOf(c.label);
  return '';
}

// Show a problem. onAnswer(response) gets a number (as text) or a choice index. ctx: with it, the
// button of the other language shows by the prompt, as in a talk (#112).
const LONG_ANSWER = 7; // letters: more is a text and not a number
const LONG_PROMPT = 36; // letters: more than two lines of 22 px on a phone, beside the buttons of the voice
// fixedVisual: the place of the picture is there also with no picture (#143: in an exam the keypad
// moved from one question to the next).
export function renderQuestion(problem, { onAnswer, autoSpeak = true, ctx = null, fixedVisual = false, onMove = () => {} } = {}) {
  // A button under the question must not keep the keyboard focus.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  const el = h('div', { class: 'question' });
  const promptText = textOf(problem.prompt);
  // A long prompt in a fixed place is a little smaller, so that it keeps to two lines (#143).
  const promptEl = h('p', { class: fixedVisual && promptText.length > LONG_PROMPT ? 'prompt long' : 'prompt', text: promptText });
  // The button of the other language turns the question and the answers, for a moment.
  const otherAll = () => {
    otherOnce(ctx, promptEl, problem.prompt.key, problem.prompt.params);
    buttons.forEach((b, i) => {
      const span = b.querySelector('span');
      if (!span || b.dataset.other) return;
      b.dataset.other = '1';
      const original = span.textContent;
      span.textContent = choiceOther(problem.choices?.[i]);
      setTimeout(() => {
        span.textContent = original;
        delete b.dataset.other;
      }, OTHER_CHOICES_MS);
    });
  };
  const other = ctx && problem.prompt?.key && otherLineOn(ctx) ? button(otherLang().toUpperCase(), otherAll, { cls: 'icon-btn other-lang', aria: t('ui.otherLine') }) : null;
  const promptRow = h('div', { class: 'prompt-row' }, [
    promptEl,
    button(null, () => readAll(true), { cls: 'icon-btn', icon: 'ui/speak', aria: t('ui.listen') }),
    other,
  ]);
  el.append(promptRow);
  const visual = problem.table ? renderTable(problem.table, { onMove }) : renderVisual(problem.visual);
  if (visual || fixedVisual) el.append(h('div', { class: visual ? 'visual' : 'visual empty' }, visual ? [visual] : []));
  let locked = false;
  let cleanup = () => {};

  // The prompt, and then each answer in turn while its button glows (#112: the answers were said
  // only after the choice, and a child who reads slowly chose by the shape of the text). A new
  // reading, or a choice, stops the last one.
  let reading = 0;
  let buttons = [];
  const glow = (i) => buttons.forEach((b, k) => b.classList.toggle('reading', k === i));
  function readAll(force) {
    const token = ++reading;
    const sayChoice = (i) => {
      if (token !== reading || locked || !el.isConnected || i >= buttons.length) return glow(-1);
      glow(i);
      speakText(choiceText(problem.choices[i], true), lang(), { queue: true, force, onEnd: () => setTimeout(() => sayChoice(i + 1), 200) });
    };
    speakPart(problem.prompt, force, problem.kind === 'choice' ? () => sayChoice(0) : null);
  }

  // The person who asks (the portrait of a test) reads the question again after a touch (#208).
  const askAgain = () => { if (!locked) readAll(true); };
  if (problem.kind === 'choice') {
    const grid = h('div', { class: 'choice-grid' });
    problem.choices.forEach((c, i) => {
      const cls = c.shape ? 'btn shape' : 'btn';
      const b = h('button', { class: cls, type: 'button', 'aria-label': choiceText(c) });
      if (c.shape) b.append(shapeSvg(c.shape));
      else b.append(h('span', { text: choiceText(c) }));
      b.addEventListener('click', () => {
        if (locked) return;
        // Say the answer that the player chose. The feedback comes after it.
        reading += 1;
        glow(-1);
        stop();
        speakText(choiceText(c));
        onAnswer(i, b);
      });
      grid.append(b);
      buttons.push(b);
    });
    el.append(grid);
  } else {
    // One number; or two, for a share with something left over (#241): the share of each, and the rest. The key of the
    // answer goes to the second box first.
    const two = problem.rest !== undefined;
    const values = two ? ['', ''] : [''];
    let on = 0;
    // Each part that looks like a button does something (#208): the box of the answer reads the question
    // again, and the two keys for an answer are pale and still while there is no answer.
    const boxes = values.map((_, i) => {
      const box = h('div', { class: 'answer-box', 'aria-live': 'polite', text: '?' });
      box.addEventListener('click', () => {
        if (locked) return;
        if (!two || on === i) return askAgain();
        on = i;
        update();
      });
      return box;
    });
    const later = [];
    const update = () => {
      boxes.forEach((box, i) => {
        box.textContent = values[i] === '' ? '?' : values[i];
        box.classList.toggle('on', two && i === on);
      });
      for (const b of later) b.disabled = values[on] === '';
    };
    const press = (k) => {
      if (locked) return;
      let value = values[on];
      if (k === 'del') value = value.slice(0, -1);
      else if (k === 'ok') {
        if (value === '') return;
        speakText(value);
        const empty = values.indexOf('');
        if (empty < 0) return onAnswer(two ? [...values] : value);
        on = empty;
        return update();
      } else if (k === 'point') {
        if (!value.includes(pointKey())) value = (value || '0') + pointKey();
      } else if (value.length < 7) value = value === '0' ? k : value + k;
      values[on] = value;
      update();
    };
    const pad = h('div', { class: 'numpad' });
    const keys = ['7', '8', '9', 'ok', '4', '5', '6', '1', '2', '3', 'del', problem.decimals ? 'point' : null, '0'];
    for (const k of keys) {
      if (k === null) {
        pad.append(h('span'));
        continue;
      }
      if (k === 'ok') later.push(button(null, () => press('ok'), { cls: 'btn ok', icon: 'ui/check', aria: t('quiz.ok') }));
      else if (k === 'del') later.push(button(null, () => press('del'), { cls: 'btn paper', icon: 'ui/clear', aria: t('quiz.clear') }));
      else if (k === 'point') pad.append(button(pointKey(), () => press('point'), { cls: 'btn paper' }));
      else pad.append(button(k, () => press(k), { cls: 'btn paper' }));
      if (k === 'ok' || k === 'del') pad.append(later.at(-1));
    }
    update();
    el.append(two ? h('div', { class: 'answer-two' }, boxes.map((box, i) => h('div', {}, [h('span', { text: t(i ? 'prob.share.box.rest' : 'prob.share.box.each') }), box]))) : boxes[0], pad);
    // The keyboard of a laptop also works.
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      let handled = true;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Enter') press('ok');
      else if ((e.key === '.' || e.key === ',') && problem.decimals) press('point');
      else handled = false;
      // Stop the key from also pressing a button that has the focus.
      if (handled) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    cleanup = () => window.removeEventListener('keydown', onKey);
    el.clearValue = () => { values.fill(''); on = 0; update(); };
  }

  if (autoSpeak) readAll(false);

  return {
    el,
    // A new picture in the place of the picture (#154: the reason of "not learned yet" shows the
    // bar of 1/4 cut into twelfths).
    showVisual(v) {
      const pic = v ? renderVisual(v) : null;
      if (!pic) return;
      let slot = el.querySelector('.visual');
      if (!slot) {
        slot = h('div', { class: 'visual' });
        promptRow.after(slot);
      }
      slot.className = 'visual';
      slot.replaceChildren(pic);
    },
    lock() { locked = true; },
    askAgain,
    // The right answer stands big in the place of the keys, with its picture and one arrow (#208: the
    // keys stayed after a wrong answer, and four presses did nothing). go(): the child goes on.
    answer(go) {
      locked = true;
      cleanup();
      this.showVisual(problem.visualNew ?? problem.visual ?? helpPictureOf(problem));
      const c = problem.kind === 'choice' ? problem.choices[problem.answer] : null;
      const text = answerText(problem);
      const big = h('div', { class: text.length > LONG_ANSWER ? 'answer-big long' : 'answer-big' }, [c?.shape ? shapeSvg(c.shape) : h('span', { text })]);
      const next = button(null, go, { cls: 'btn red answer-next', icon: 'ui/back', aria: t('ui.next') });
      el.querySelectorAll('.answer-two, .answer-box, .numpad, .choice-grid').forEach((x) => x.remove());
      el.append(big, next);
    },
    unlock() { locked = false; if (el.clearValue) el.clearValue(); },
    destroy() { reading += 1; cleanup(); el.remove(); },
  };
}

// The feedback line under a question.
export function feedbackLine() {
  const el = h('div', { class: 'feedback', 'aria-live': 'polite' });
  return {
    el,
    // more: the next part that the voice says (the reason of an answer).
    show(kind, text, speakKey = null, more = null) {
      el.className = `feedback ${kind}`;
      el.replaceChildren(img(kind === 'good' ? 'ui/star' : kind === 'example' ? 'ui/quest' : 'ui/hint'), h('span', { text }));
      // The feedback waits for the voice (for example the answer that the player chose).
      if (speakKey) speak(speakKey.key, speakKey.params, { queue: true });
      if (more?.key) speak(more.key, more.params, { queue: true });
      else if (more?.text) speakText(more.text, lang(), { queue: true });
    },
    clear() {
      el.className = 'feedback';
      el.replaceChildren();
    },
  };
}

// After a wrong answer: the right answer with its picture, the voice says it with its reason, and the
// child goes on at the arrow, or with a tap anywhere on the sheet when the voice is done. sheet: the
// layer of the question. Return a promise that ends when the child goes on.
const ANSWER_VOICE = 15000; // milliseconds: the longest wait for the voice before a tap on the sheet counts
export function showAnswer({ q, sheet, feedback, problem, key, why = null }) {
  const answer = answerText(problem);
  feedback.show('example', t(key, { answer }) + (why ? ` ${textOf(why)}` : ''), { key, params: { answer: problem.kind === 'choice' ? choiceText(problem.choices[problem.answer], true) : problem.answer } }, why);
  return new Promise((resolve) => {
    let open = true;
    const go = () => {
      if (!open) return;
      open = false;
      sheet.removeEventListener('click', go);
      resolve();
    };
    q.answer(go);
    whenQuiet(ANSWER_VOICE).then(() => { if (open) sheet.addEventListener('click', go); });
  });
}
