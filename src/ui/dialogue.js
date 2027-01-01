// The dialogue box. It shows one line at a time, with the portrait (with the mood of the line) and the name
// of the speaker, the voice, and the choices.
import { createDialogue } from '../core/dialogue.js';
import { applyEffects, conditionState } from '../core/game.js';
import { h, img, button, putText, shownText } from './dom.js';
import { t, tg, lang, regionalWords, tOther, otherLang, wordsNow } from './i18n.js';
import { speak, speakText, stop, speakOther } from './speak.js';
import { voiceOf, spokenOf } from '../core/voices.js';
import { namesOf, talkGloss } from '../core/naming.js';
import { newGlosses } from '../core/speech.js';
import { capitalize } from '../core/i18n.js';
import { freshWords, wordsOfLine } from '../core/words.js';

// The data for the voice of a speaker.
function voiceData(ctx) {
  return { npcs: ctx.data.npcs.npcs, friends: ctx.data.friends.friends, voices: ctx.data.game.voices };
}

// True while the player selects text: then a tap does not go to the next line.
function selecting() {
  return String(window.getSelection?.() ?? '').length > 0;
}
import { portraitCanvas, speakerLookOf } from './portraits.js';

// The portrait of a speaker: the rendered figure of its look (src/ui/portraits.js), with a mood
// (calm, happy, worried, surprised). Null for the narrator.
export function portrait(ctx, speaker, mood = 'calm') {
  const look = speakerLookOf(ctx, speaker);
  if (!look) return null;
  return h('div', { class: 'portrait' }, [portraitCanvas(ctx, look, { framing: 'bust', mood: mood ?? 'calm', size: 96 })]);
}

// The small gloss under a line, the first time that the child meets a word of a region ("mô = đâu",
// #39) or, in English, the name of the person who talks with the child ("Ông Dương: an old man is
// called by the name of his first child, Dương.", #41): one time for each (profile.seenGloss). The
// gloss of a name is the gloss of the speaker, with the first line of that person to the child, one
// name at a time (talkGloss, #42). params: the parameters of the line; speaker: the person who says
// it; region: false for the narrator (no words of a region). Null when there is none.
export function glossLine(ctx, textKey, { params = {}, speaker = null, region = true } = {}) {
  const seen = (ctx.profile.seenGloss ??= []);
  const words = region ? newGlosses(regionalWords(textKey), seen).map((g) => t('speech.gloss', { local: g.local, word: g.word })) : [];
  const name = talkGloss({ speaker, params }, personOf(ctx, speaker), seen, { lang: lang(), t });
  const all = [...(name ? [name] : []), ...words, ...wordGloss(ctx, t(textKey, params), textKey)];
  return all.length ? all.join('\n') : null;
}

// The lines of the words of a text that the child hears the first time (#139): [text]. The words
// are then heard (the flags word.<id>).
// The word whose line is this key is heard (the flag word.<id>).
export function markWordLine(ctx, key) {
  const flags = (ctx.profile.flags ??= {});
  for (const id of wordsOfLine(wordsNow(), key)) flags[`word.${id}`] = true;
}
// One word for a line, and no word in a ceremony or between a press and its answer (#236): such a word waits for a later
// line.
export function wordGloss(ctx, text, key = null) {
  if (ctx.activeVillage?.session?.quietWords?.()) return [];
  const flags = (ctx.profile.flags ??= {});
  const { say, seen } = freshWords(text, wordsNow(), flags, key);
  const later = say.slice(1).map((w) => w.id);
  for (const id of seen) if (!later.includes(id)) flags[`word.${id}`] = true;
  return say.slice(0, 1).map((w) => t(w.line));
}

export function speakerName(ctx, speaker) {
  if (!speaker || speaker === 'narrator') return '';
  if (speaker === 'hero') return ctx.profile.hero.name;
  // A friend with a name that the player chose.
  if (ctx.profile.friendNames?.[speaker]) return ctx.profile.friendNames[speaker];
  const name = personOf(ctx, speaker);
  if (name) return capitalize(t(name.key, name.params));
  return t(ctx.data.npcs?.npcs[speaker]?.nameKey ?? `npc.${speaker}.name`);
}

// The name of a person of a village as a text parameter: a word of kinship and a word after it, by
// the way of naming of the region of the map (src/core/naming.js, #38, #41). Null for a person with
// no word of kinship.
function personOf(ctx, speaker) {
  if (!speaker || !ctx.data?.npcs?.npcs?.[speaker]?.kin || !ctx.data.naming) return null;
  const region = ctx.activeVillage?.session?.map?.region ?? ctx.data.regions?.start?.region;
  return namesOf(ctx.data, region)[speaker] ?? null;
}

// The card of a word that a child may not know, next to the talk box (#89: "quặng sắt"): the
// word and what it is. word: { nameKey, textKey }, or null.
function wordCard(word) {
  if (!word) return null;
  return h('div', { class: 'calling-card talk-calling word-card', 'aria-hidden': 'true' }, [
    h('span', { class: 'calling-words' }, [h('strong', { text: t(word.nameKey) }), h('small', { text: t(word.textKey) })]),
  ]);
}

// The card of a calling next to the talk box, when a line names the calling (#62): the picture of
// its mentor, as at Văn Miếu, and its name. Null when the line names none.
function callingCard(ctx, id) {
  const c = id ? ctx.data.callings?.callings.find((x) => x.id === id) : null;
  if (!c) return null;
  return h('div', { class: 'calling-card talk-calling', 'aria-hidden': 'true' }, [
    portraitCanvas(ctx, ctx.data.figures.figures[c.wordLook ?? c.look], { framing: 'full', size: 64 }),
    // Who they were, for a name that a child does not know (#81: "Nho sinh").
    h('span', { class: 'calling-words' }, [h('strong', { text: t(c.nameKey) }), c.whoKey ? h('small', { text: t(c.whoKey) }) : null]),
  ]);
}

// The faces of the people that a line names, over the talk box, one after the other, as the
// speaker names them (#67: "thầy giáo, bác thợ rèn, chú đánh cá, …"). The first face comes after
// FACE_FIRST seconds, and each next face FACE_PACE seconds later (about one name of the voice).
// Null when the line names none.
export const FACE_FIRST = 1.2;
export const FACE_PACE = 1.1;
// tap(who): a tap on a face (#208: the five faces look like buttons).
// The line of a face (#236: a touch on the man with the cart said "face.carter"): the line of the person whose name it
// has, so that one person with two bodies has one line.
export const faceKey = (data, who) => `face.${/^npc\.([a-z-]+)\.name$/.exec(data.npcs?.npcs?.[who]?.nameKey ?? '')?.[1] ?? who}`;
function facesRow(ctx, list = [], tap = () => {}) {
  if (!list.length) return null;
  // Each face comes, and then pulses at its name (#89: the children did not know "bà lang" and
  // "tiều phu").
  const at = (i) => FACE_FIRST + i * FACE_PACE;
  return h('div', { class: 'talk-faces' }, list.map((who, i) => h('button', { type: 'button', class: 'talk-face', style: { animationDelay: `${at(i)}s, ${at(i) + 0.4}s` }, onclick: () => tap(who) }, [
    portraitCanvas(ctx, speakerLookOf(ctx, who), { framing: 'bust', size: 44 }),
    h('small', { text: speakerName(ctx, who) }),
  ])));
}

// A dialogue box that shows the lines that come from elsewhere (the session of the village, or
// runDialogue). line: { speaker, textKey, params, choices (text keys), mark }. next(): the child
// goes on; choose(i): the child picks a choice.
// One line in the other language (#82): the line shows and is said in the other language, and then
// it is said again in the language of the game, which stays. The parent can turn the button off
// (settings.otherLine).
export const otherLineOn = (ctx) => ctx.profile?.settings?.otherLine !== false;
// The line in the other language shows for at least this time, and for a long line longer (a
// device with no voice ends the voice at once).
const OTHER_SHOW_MS = 3500;
const OTHER_CHAR_MS = 60;
export function otherOnce(ctx, el, key, params, voice, fit = null) {
  // A second tap while the other line shows does nothing.
  if (el.dataset.other) return;
  el.dataset.other = '1';
  const original = shownText(el);
  putText(el, tOther(key, params));
  el.lang = otherLang();
  fit?.(); // the two lines do not have the same length
  ctx.log?.('lang', { what: 'line', to: otherLang() });
  let spoken = false;
  let shown = false;
  const back = () => {
    if (!spoken || !shown) return;
    delete el.dataset.other;
    const ask = Boolean(ctx.langAsk?.line());
    if (ask) ctx.askLanguage();
    // The line is not on the screen any more: its voice does not come back over the next line (#203).
    if (!el.isConnected) return;
    putText(el, original);
    el.removeAttribute('lang');
    fit?.();
    if (!ask) speak(key, params, { force: true, voice });
  };
  setTimeout(() => {
    shown = true;
    back();
  }, Math.max(OTHER_SHOW_MS, el.textContent.length * OTHER_CHAR_MS));
  speakOther(key, params, {
    voice,
    onEnd: () => {
      spoken = true;
      back();
    },
  });
}

export const KEEP_BOX = 800; // ms: so long a touch at the place of a closed box does nothing

// The box goes, and its place stays closed for a moment (#232): a child still taps at the place of the arrow, and the tap
// went to the world under it, and the child walked away from the mat or off the road.
function leave(layer) {
  // The buttons of the box stand higher than the box, and a finger is wide.
  const all = [layer, ...layer.querySelectorAll('.dialogue, .dialogue-tools')].map((e) => e.getBoundingClientRect());
  layer.style.height = `${Math.round(all[0].bottom - Math.min(...all.map((r) => r.top)) + 16)}px`;
  layer.replaceChildren();
  layer.className = 'closed-box';
  setTimeout(() => layer.remove(), KEEP_BOX);
}

// voice(items, params): the voice of the village says the lines of the box in its queue, after the
// lines that wait there (#106: the line of a result came before the last numbers of a count). With
// no voice, the box says its lines at once.
const AGAIN = 25; // seconds
export function createDialogueBox(ctx, { next, choose, voice: say = null }) {
  const layer = h('div', { class: 'dialogue-layer' });
  const box = h('div', { class: 'dialogue', role: 'dialog', 'aria-live': 'polite' });
  layer.append(box);
  ctx.ui.append(layer);
  // The tap that opened the box (or a line) can also send a click to the box, and that click can
  // come late (a long press, a slow phone). A click goes on only when its finger went down on the
  // box after the line showed, and not in the first moment (#42: the tap of the big button that
  // opened a talk also closed it, before the child could read it). The box is made one time and
  // shows many lines, so both go again with each line.
  let again = null; // the timer of the answers that the voice says one more time
  let openedAt = performance.now();
  let downOnLine = false;
  let faceEnd = null; // the end of the words about a face
  const early = () => !downOnLine || performance.now() - openedAt < 400;
  layer.addEventListener('pointerdown', () => { downOnLine = true; }, true);

  function show(line) {
    openedAt = performance.now();
    downOnLine = false;
    box.replaceChildren();
    layer.querySelector('.talk-calling')?.remove();
    layer.querySelector('.talk-faces')?.remove();
    const card = callingCard(ctx, line.calling) ?? wordCard(line.word);
    if (card) layer.prepend(card);
    const params = { ...ctx.textParams(), ...(line.params ?? {}) };
    const text = tg(line.textKey, params);
    const narrator = !line.speaker || line.speaker === 'narrator';
    const voice = voiceOf(line.speaker, voiceData(ctx), ctx.profile);
    // The tag of the line (Truyền thuyết) stands beside the name of the speaker, never on it (#45).
    const mark = line.mark ? h('div', { class: `mark mark-${line.mark}`, text: t(`mark.${line.mark}`) }) : null;
    const face = portrait(ctx, line.speaker, line.mood);
    if (face) box.append(face);
    // The word of the card is said with the line (spokenOf): it is heard, and the gloss does not
    // say it again (#163: "Quặng sắt là đá có sắt bên trong." came two times in a row).
    if (line.word?.textKey) markWordLine(ctx, line.word.textKey);
    const gloss = glossLine(ctx, line.textKey, { params: line.params, speaker: narrator ? null : line.speaker, region: !narrator });
    const head = narrator && !mark ? null : h('div', { class: 'dialogue-head' }, [
      narrator ? null : h('div', { class: 'speaker', text: speakerName(ctx, line.speaker) }),
      mark,
    ]);
    const lineEl = h('p', { class: narrator ? 'line narrator' : 'line', text });
    // A tap on a face says who it is, in the place of the line for a moment.
    const faces = facesRow(ctx, line.faces, (who) => {
      const key = faceKey(ctx.data, who);
      lineEl.textContent = t(key);
      speak(key, {}, { force: true, voice });
      clearTimeout(faceEnd);
      faceEnd = setTimeout(() => { putText(lineEl, text); }, OTHER_SHOW_MS);
    });
    if (faces) layer.prepend(faces);
    const body = h('div', { class: 'dialogue-body' }, [
      head,
      lineEl,
      gloss ? h('p', { class: 'speech-gloss', text: gloss }) : null,
    ]);
    box.append(body);
    const tools = h('div', { class: 'dialogue-tools' }, [
      otherLineOn(ctx) ? button(otherLang().toUpperCase(), () => otherOnce(ctx, lineEl, line.textKey, params, voice), { cls: 'icon-btn other-lang', aria: t('ui.otherLine') }) : null,
      button(null, () => sayAll(), { cls: 'icon-btn', icon: 'ui/speak', aria: t('ui.listen') }),
    ]);
    box.append(tools);
    const choices = line.choices ?? [];
    if (choices.length) {
      box.onclick = null;
      const list = h('div', { class: 'choices' });
      // Each choice has a small picture of what it does, so that two choices never look the same
      // (#139).
      choices.forEach((key, i) => list.append(button(tg(key, params), () => choose(i), { cls: 'btn choice', icon: line.choiceIcons?.[i] ? `ui/${line.choiceIcons[i]}` : null })));
      body.append(list);
    } else {
      tools.append(button(null, () => { if (!early()) next(); }, { cls: 'icon-btn next', icon: 'ui/back', aria: t('ui.next') }));
      box.onclick = (e) => {
        if (e.target.closest('button') || early() || selecting()) return;
        next();
      };
    }
    const spoken = spokenOf(line, voiceData(ctx), ctx.profile, { gloss });
    // The line and each answer. The button of the voice says all of them again too, for a child who cannot read must
    // hear each answer (#236: a touch on it said the line only, and the answers that waited were lost).
    function sayAll() {
      if (say) {
        say(spoken, params);
        return;
      }
      // The choice that the voice says lights up: at the end of the item before it (#139).
      spoken.forEach((x, i) => {
        const nextChoice = spoken[i + 1]?.choice;
        const onEnd = () => light(nextChoice ?? null);
        if (x.text) speakText(x.text, undefined, { voice: x.voice, queue: true, onEnd });
        else speak(x.key, params, { voice: x.voice, queue: i > 0, onEnd });
      });
    }
    sayAll();
    // A child who waits hears the answers one more time.
    clearTimeout(again);
    if (choices.length) again = setTimeout(sayAll, AGAIN * 1000);
  }

  // The choice that the voice says now has a light (null: none).
  function light(i) {
    box.querySelectorAll('.choice').forEach((el, k) => el.classList.toggle('speaking', k === i));
  }

  function close() {
    clearTimeout(again);
    stop();
    leave(layer);
  }

  return { show, close, light };
}

// Show a dialogue. Return the list of commands ("open ...") from its effects.
export function runDialogue(ctx, id) {
  const def = ctx.data.dialogues.get(id);
  if (!def) {
    console.warn(`Unknown dialogue ${id}`);
    return Promise.resolve([]);
  }
  const runner = createDialogue(def, conditionState(ctx.profile));
  const commands = [];

  return new Promise((resolve) => {
    const apply = () => {
      const { commands: cmds, changes } = applyEffects(ctx.profile, runner.takeEffects(), { maxParty: ctx.data.game.party.max });
      for (const c of cmds) {
        if (c.sound) ctx.bus.emit('sound', c.sound);
        if (c.open) commands.push(c);
      }
      if (changes.flags.length || Object.keys(changes.items).length || changes.friends.length) ctx.save('dialogue');
    };
    let box = null;
    const show = (view) => {
      apply();
      if (!view) {
        box?.close();
        resolve(commands);
        return;
      }
      box ??= createDialogueBox(ctx, { next: () => show(runner.next()), choose: (i) => show(runner.next(i)) });
      box.show({ speaker: view.speaker, textKey: view.textKey, choices: view.choices.map((c) => c.textKey), choiceIcons: view.choices.map((c) => c.icon ?? null), mark: runner.mark });
    };
    show(runner.view());
  });
}

// Show one line of text (for example from a map sign).
export function say(ctx, textKey, params = {}, speaker = 'narrator') {
  return new Promise((resolve) => {
    const layer = h('div', { class: 'dialogue-layer' });
    const box = h('div', { class: 'dialogue' });
    const all = { ...ctx.textParams(), ...params };
    const face = portrait(ctx, speaker);
    if (face) box.append(face);
    box.append(h('div', { class: 'dialogue-body' }, [
      speaker && speaker !== 'narrator' ? h('div', { class: 'speaker', text: speakerName(ctx, speaker) }) : null,
      h('p', { class: speaker === 'narrator' ? 'line narrator' : 'line', text: tg(textKey, all) }),
    ]));
    const openedAt = performance.now();
    const close = () => {
      // The tap that opened the box can also send a click to the box. Ignore that click.
      if (performance.now() - openedAt < 400) return;
      stop();
      leave(layer);
      resolve();
    };
    box.append(h('div', { class: 'dialogue-tools' }, [
      button(null, () => speak(textKey, all, { force: true, voice: voiceOf(speaker, voiceData(ctx), ctx.profile) }), { cls: 'icon-btn', icon: 'ui/speak', aria: t('ui.listen') }),
      button(null, close, { cls: 'icon-btn next', icon: 'ui/back', aria: t('ui.next') }),
    ]));
    box.onclick = (e) => { if (!e.target.closest('button') && !selecting()) close(); };
    layer.append(box);
    ctx.ui.append(layer);
    speak(textKey, all, { voice: voiceOf(speaker, voiceData(ctx), ctx.profile) });
  });
}
