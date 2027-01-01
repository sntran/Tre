// "Con có nghe bà nói không?" (#239): one question to the parent when a new child starts, and again from the settings. Only a
// person can hear whether a device speaks Vietnamese well. Without a voice the page tells what to do on this device, in steps
// with pictures (the official pages of the makers: docs/VOICE.md), and the game goes on without a voice too.
import { h, button, img } from './dom.js';
import { t, lang } from './i18n.js';
import { speakText, stop, voiceHears, voiceAnswer, keepVoiceTold, forgetVoice, onVoice } from './speak.js';
import { deviceOf } from '../core/mouth.js';
import { voiceOf } from '../core/voices.js';
import { portraitCanvas } from './portraits.js';

// The pictures of the steps of each device; the texts are voice.help.<device>.<n>.
export const HELP = Object.freeze({
  android: ['ui/help-gear', 'ui/help-person', 'ui/help-mouth', 'ui/help-down'],
  ipad: ['ui/help-gear', 'ui/help-person', 'ui/help-mouth', 'ui/help-down'],
  mac: ['ui/help-gear', 'ui/help-person', 'ui/help-mouth', 'ui/help-down'],
  windows: ['ui/help-gear', 'ui/help-globe', 'ui/help-mouth', 'ui/help-down'],
  chromebook: ['ui/help-gear', 'ui/help-person', 'ui/help-mouth', 'ui/help-down'],
  other: ['ui/help-gear', 'ui/help-mouth', 'ui/help-down'],
});

// Ask one time for each device and language. The answer is 'yes', 'no' (the parent heard it, and it was bad: this voice stays
// silent), or 'none' (there was no voice: when the parent adds one later, it speaks, and the game asks again).
export async function voiceNeedsAsk() {
  const answer = await voiceAnswer();
  return !answer || (answer === 'none' && voiceHears() !== 'no');
}

// grade: the grade of the child (for a child who cannot read, the page says that a voice helps). Resolve with the answer.
export function openVoiceCheck(ctx, { grade = ctx.profile?.grade } = {}) {
  return new Promise((resolve) => {
    const code = lang();
    const data = { npcs: ctx.data.npcs?.npcs, friends: ctx.data.friends?.friends, voices: ctx.data.game?.voices };
    // The voice of the device, never a recorded file: the question is about the device.
    const say = () => speakText(t('voice.ask'), code, { voice: voiceOf('grandma', data), force: true });
    const panel = h('div', { class: 'panel voice-check', role: 'dialog', 'aria-label': t('ui.parents') });
    const layer = h('div', { class: 'modal-layer' }, [panel]);
    let page = null;
    const off = onVoice(() => { if (page === 'ask' && voiceHears(code) === 'no') help(); });
    async function done(answer) {
      off();
      stop();
      await keepVoiceTold(code, answer);
      layer.remove();
      resolve(answer);
    }
    const head = () => h('div', { class: 'panel-head' }, [h('h2', { text: t('ui.parents') })]);
    function ask() {
      page = 'ask';
      panel.replaceChildren(
        head(),
        h('div', { class: 'voice-ask' }, [
          portraitCanvas(ctx, ctx.data.figures.figures.grandma, { framing: 'bust', mood: 'happy', size: 96 }),
          h('p', { class: 'line', text: t('voice.ask') }),
          button(null, say, { cls: 'icon-btn', icon: 'ui/speak', aria: t('ui.listen') }),
        ]),
        h('div', { class: 'voice-answers' }, [
          button(t('voice.yes'), () => done('yes'), { cls: 'btn red big' }),
          button(t('voice.no'), () => help(), { cls: 'btn paper' }),
        ]),
      );
      say();
    }
    function help() {
      page = 'help';
      stop();
      const device = deviceOf(navigator);
      const none = voiceHears(code) === 'no';
      panel.replaceChildren(
        head(),
        h('p', { class: 'voice-none', text: t(none ? 'voice.none' : 'voice.odd') }),
        h('p', { class: 'option-label', text: t(`voice.help.${device}`) }),
        h('ol', { class: 'voice-steps' }, HELP[device].map((pic, i) => h('li', {}, [img(pic, 'voice-step'), h('span', { text: t(`voice.help.${device}.${i + 1}`) })]))),
        ...(grade <= 0 ? [h('p', { class: 'voice-small', text: t('voice.small') })] : []),
        h('div', { class: 'voice-answers' }, [
          button(t('voice.again'), () => { forgetVoice(code); if (voiceHears(code) === 'no') help(); else ask(); }, { cls: 'btn red big' }),
          button(t('voice.without'), () => done(none ? 'none' : 'no'), { cls: 'btn paper' }),
        ]),
      );
    }
    ctx.ui.append(layer);
    if (voiceHears(code) === 'no') help(); else ask();
  });
}
