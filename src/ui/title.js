// The first page (#238): the friends of this child before the sun of the drum, and the large button to play. It works with the few
// files of src/ui/first.js; what needs the whole game waits in ctx.
import { h, button } from './dom.js';
import { t, lang } from './i18n.js';
import { listProfiles, hadNames, forgetHad, getMeta } from './storage.js';
import { onVoice, speak, voiceAnswer, voiceHears } from './speak.js';
import { LIST_WAIT } from '../core/mouth.js';
import { gameDay, newAdventure } from '../core/restore.js';
import { dateOf, seasonOf } from '../core/tet.js';
import { activityOf } from '../core/practice.js';
import { eraOf } from '../core/eras.js';
import { titlePicture } from './titlepic.js';
import { atHome } from './install.js';
import { goneNames } from '../core/keep.js';
import { bambooSections } from '../core/bamboo.js';

const LONG_PRESS = 600; // milliseconds: a long press on a profile card opens its sheet

// The face of a hero on a card. The code of the figures comes after the page.
function face(ctx, hero) {
  const box = h('span', { class: 'mini-face' });
  Promise.all([import('./portraits.js'), ctx.figuresReady]).then(([m]) => box.append(m.portraitCanvas(ctx, m.heroLookOf(ctx, hero), { size: 56 })));
  return box;
}

// A card of a profile: the hero, the name, and where the child is (the era and the bamboo). A tap
// plays; a long press opens a small sheet (rename, export, delete), each behind the parent gate.
// main: the card of the last save, the big yellow button of the screen (#191: a boy pressed the
// big yellow "Cuộc phiêu lưu mới" first, and the game asked his name again).
function profileCard(ctx, p, main = false) {
  const sections = bambooSections(p.profile);
  const card = h('button', { class: main ? 'profile-card main' : 'profile-card', type: 'button' }, [
    h('span', { class: 'mini-portrait' }, [face(ctx, p.hero)]),
    h('span', { class: 'profile-text' }, [
      h('span', { text: t('title.play', { name: p.name }) }),
      h('span', { class: 'profile-where' }, [
        h('span', { class: 'mini-bamboo', 'aria-hidden': 'true' }, Array.from({ length: sections + 1 }, (_, i) => h('i', { class: i === sections ? 'shoot' : '' }))),
        h('span', { text: t(eraOf(ctx.data.regions, p.profile.world?.map)) }),
      ]),
    ]),
  ]);
  let timer = 0;
  let long = false;
  card.addEventListener('pointerdown', () => {
    long = false;
    timer = setTimeout(() => { long = true; openSheet(ctx, p); }, LONG_PRESS);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) card.addEventListener(type, () => clearTimeout(timer));
  card.addEventListener('contextmenu', (e) => e.preventDefault());
  card.addEventListener('click', () => { if (!long) ctx.playProfile(p.id); });
  return card;
}

// The sheet of a profile card. Each action is behind the parent gate.
function openSheet(ctx, p) {
  const layer = h('div', { class: 'modal-layer' });
  const close = () => layer.remove();
  const act = (action) => { close(); ctx.openParent({ tab: 'games', profile: p.id, action }); };
  layer.append(h('div', { class: 'panel sheet', style: { width: 'min(420px, 100%)' } }, [
    h('div', { class: 'panel-head' }, [h('h2', { text: p.name }), button(null, close, { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') })]),
    h('div', { class: 'menu-list' }, [
      button(t('title.sheet.rename'), () => act('rename'), { cls: 'btn paper', icon: 'ui/lock' }),
      button(t('title.sheet.export'), () => act('export'), { cls: 'btn paper', icon: 'ui/lock' }),
      button(t('title.sheet.delete'), () => act('delete'), { cls: 'btn paper', icon: 'ui/lock' }),
    ]),
  ]));
  layer.addEventListener('click', (e) => { if (e.target === layer) close(); });
  ctx.ui.append(layer);
}

// In the days of Tết (#223) the pot of bà stands on the land, and a button names it. A press goes to her yard: with one player at
// once, with more players after the choice of who plays, and with none after a short start.
function openTet(ctx, good) {
  ctx.practiceLink = activityOf(ctx.data.practice, 'tet');
  if (good.length === 1) return ctx.playProfile(good[0].id);
  if (!good.length) return ctx.go('create');
  ctx.practiceNote = { key: 'practiceLink.pick', params: { title: { key: ctx.practiceLink.titleKey } } };
  return ctx.go('title');
}

export async function mountTitle(ctx) {
  const profiles = await listProfiles();
  const good = profiles.filter((p) => !p.damaged);
  const latest = good[0]?.profile ?? null;
  const screen = h('div', { class: 'screen title-screen' });
  const wrap = h('div', { class: 'title-wrap' });
  const text = h('div', { class: 'title-text' });

  const langSwitch = h('div', { class: 'lang-switch' }, ['vi', 'en'].map((code) => {
    const b = button(t(`lang.${code}`), async () => {
      // The language of now: the button reads its name (#208: a press did nothing), and the touch is a choice too (#230).
      const same = lang() === code;
      await ctx.chooseLanguage(code);
      if (same) return speak(`lang.${code}`, null, { force: true });
      ctx.go('title');
    }, { cls: 'btn small paper' });
    b.setAttribute('aria-pressed', String(lang() === code));
    return b;
  }));

  text.append(
    h('h1', { class: 'game-name', text: t('app.name') }),
    h('p', { class: 'tagline', text: t('app.tagline') }),
  );
  text.querySelector('.tagline').addEventListener('click', () => speak('app.tagline', null, { force: true }));

  // The line of a practice link: who plays, or an unknown link (once).
  const note = ctx.practiceNote;
  if (note) {
    text.append(h('p', { class: 'practice-note', role: 'status', text: t(note.key, note.params) }));
    if (!ctx.practiceLink) ctx.practiceNote = null;
  }
  const tet = Boolean(seasonOf(ctx.data.tet, dateOf(Date.now())));
  // The saves are gone, and this device knows that there was one (#240): a kind word, and the file.
  const gone = goneNames(hadNames(), profiles);
  // The home screen of an iPad starts with an empty storage: the file of the play in Safari goes in here (src/ui/homecard.js).
  if (gone.length || (atHome() && !profiles.length)) {
    text.append(h('div', { class: 'title-gone', role: 'status' }, [
      h('p', { text: gone.length ? t('title.gone', { name: gone.join(', ') }) : t('title.home') }),
      (await import('./keep.js')).openFile(ctx, (p) => ctx.playProfile(p.id), { cls: 'btn small' }),
    ]));
  }
  if (good.length) {
    const list = h('div', { class: 'profiles' });
    good.forEach((p, i) => list.append(profileCard(ctx, p, i === 0)));
    text.append(list);
  }
  const pot = tet && !ctx.practiceLink ? () => openTet(ctx, good) : null;
  // A new adventure is always there. With the profiles full, one line says so, and the parent gate
  // opens: a parent can remove one there.
  const fresh = newAdventure(good.length, ctx.data.game.maxProfiles);
  const line = h('p', { class: 'title-full', hidden: true, text: t('title.full', { max: ctx.data.game.maxProfiles }) });
  text.append(button(t('title.new'), () => {
    if (!fresh.full) {
      forgetHad(); // the parents saw the word about the lost save
      ctx.go('create');
      return;
    }
    line.hidden = false;
    ctx.openParent({ tab: 'games' });
  }, { cls: good.length ? 'btn small paper' : 'btn big red' }), line);
  if (pot) text.append(button(t('title.tet'), pot, { cls: 'btn small title-tet' }));
  text.append(langSwitch);
  // A device with no voice in this language says so on the first page, and the button opens the help (#239).
  const voiceNote = button(t('title.voice'), async () => { await (await import('./voicecheck.js')).openVoiceCheck(ctx); tellVoice(); }, { cls: 'btn small paper title-voice', icon: 'ui/speak' });
  voiceNote.hidden = true;
  let alive = true;
  async function tellVoice() {
    const answer = await voiceAnswer();
    if (alive) voiceNote.hidden = Boolean(answer) || voiceHears() !== 'no';
  }
  const offVoice = onVoice(tellVoice);
  const listTime = setTimeout(tellVoice, LIST_WAIT + 100);
  text.append(voiceNote);

  const picture = titlePicture(ctx, { flags: latest?.flags, hero: latest?.hero, sections: bambooSections(latest), tet, onPot: pot });
  wrap.append(picture.el, text);
  screen.append(wrap);
  // The page for the parents needs no lock (#238); its button opens the locked part. A small red flag: a card for the parents
  // waits in that part (#229).
  const waits = (list) => list.some((p) => !p.damaged && p.profile.tet?.tet?.card === 'new');
  const lock = button(null, async () => {
    await (await import('./about.js')).openAbout(ctx, { card: waits(good) });
    lock.classList.toggle('has-card', waits(await listProfiles()));
  }, { cls: waits(good) ? 'icon-btn has-card' : 'icon-btn', icon: 'ui/lock', aria: t('ui.parents') });
  screen.append(h('div', { class: 'corner' }, [lock]));
  ctx.ui.append(screen);
  // One card for the parents after the first day of play (#240), when the child comes back to this page.
  const cardTime = setTimeout(async () => {
    if (!latest || gameDay(latest) < 1 || atHome() || await getMeta('home-card').catch(() => true)) return;
    const { openHomeCard } = await import('./homecard.js');
    if (alive && !ctx.ui.querySelector('.modal-layer')) openHomeCard(ctx, latest);
  }, 800);
  return { unmount() { alive = false; offVoice(); clearTimeout(listTime); clearTimeout(cardTime); picture.stop(); screen.remove(); } };
}
