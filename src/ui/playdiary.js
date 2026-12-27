// The play diary on the device (#204): the switch of the parent, the diary of the play that goes on
// (ctx.diary, or null when it is off), the diaries that the device keeps, and the page of the parent.
// src/core/playdiary.js writes the lines. Nothing leaves the device from here: the parent saves a diary
// as a file.
import { createPlayDiary, keepDiaries, sumDiary } from '../core/playdiary.js';
import { VERSION } from '../core/version.js';
import { getMeta, setMeta, deleteMeta } from './storage.js';
import { watchSpeech } from './speak.js';
import { has, t, tn, lang } from './i18n.js';
import { h, button } from './dom.js';
import { namesOf } from '../core/naming.js';

const SWITCH = 'playdiary'; // is the switch of the parent on?
const LIST = 'playdiary.list'; // the diaries of the device: [{ id, at, bytes }]
const SAVE = 20; // seconds between two saves of the diary of a play
const STATE = 0.5; // seconds between two looks at the goal and the place
const LETTER = 0.085; // seconds of the voice for one letter

const idOf = (id) => `playdiary.${id}`;
const listOf = async () => (await getMeta(LIST).catch(() => null)) ?? [];
const pad = (n) => String(n).padStart(2, '0');
const dayOf = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// One change of the list at a time: read the list, change it, and drop what is too old or too much.
let last = Promise.resolve();
function change(fn) {
  last = last.then(async () => {
    const { keep, drop } = keepDiaries(fn(await listOf()), Date.now());
    for (const d of drop) await deleteMeta(idOf(d.id));
    await setMeta(LIST, keep);
  }).catch((e) => console.error('The play diary is not saved', e));
  return last;
}
async function put(id, at, text) {
  await setMeta(idOf(id), text);
  return change((list) => [...list.filter((d) => d.id !== id), { id, at, bytes: text.length }]);
}

// A short name of a button of the screen, for the diary: its place, its picture, or its class. Never its
// text, because a button can hold a name.
function nameOf(el) {
  for (const [sel, name] of [['.numpad', 'question.key'], ['.choice-grid', 'question.choice'], ['.name-choices', 'name.choice'], ['.choices', 'talk.choice']]) if (el.closest(sel)) return name;
  const pic = /art\/([\w-]+\/[\w-]+)\.svg/.exec(el.querySelector('img')?.getAttribute('src') ?? '')?.[1];
  if (pic) return pic;
  return [...el.classList].filter((c) => /^[a-z][a-z-]*$/.test(c)).join('.') || 'button';
}

export function startPlayDiary(ctx) {
  const once = new URLSearchParams(location.search).has('diary');
  let on = false;
  let live = null; // { id, at, saved, off }

  function start(profile) {
    end();
    if (!(on || once) || ctx.storybook) return;
    const at = Date.now();
    const from = performance.now();
    const diary = createPlayDiary(
      { grade: profile.grade ?? 1, lang: lang(), screen: `${window.innerWidth}x${window.innerHeight}`, touch: matchMedia('(pointer: coarse)').matches, version: VERSION, date: dayOf(at) },
      { clock: () => (performance.now() - from) / 1000, isKey: has },
    );
    live = { id: `${at.toString(36)}`, at, saved: 0, state: 0, hidden: null };
    ctx.diary = diary;
    watchSpeech({
      line: (key, text) => diary.say(key, 0.6 + text.length * LETTER),
      cut: () => diary.cut(),
    });
    save();
  }
  function save() {
    if (!live || !ctx.diary) return last;
    live.saved = ctx.diary.seconds;
    return put(live.id, live.at, ctx.diary.text());
  }
  function end() {
    if (!live) return;
    ctx.diary.end();
    save();
    watchSpeech(null);
    ctx.diary = null;
    live = null;
  }

  // The touches of the screen that are not touches of the world: the buttons, the boxes, the screens.
  // The village tells the touches of the world, of the marks, and of the big button (src/ui/village.js).
  const parentOf = () => ctx.ui.querySelector('.modal-layer .parent, .modal-layer .gate');
  const layers = () => ctx.ui.querySelectorAll('.modal-layer, .dialogue-layer').length;
  window.addEventListener('pointerdown', (e) => {
    const { diary } = ctx;
    const el = e.target instanceof Element ? e.target : null;
    if (!diary || !el || !ctx.ui.contains(el) || parentOf()) return;
    if (el.closest('canvas, .act-btn, .world-star, .world-sign, .edge-arrow')) return;
    const layer = el.closest('.modal-layer, .dialogue-layer');
    const btn = el.closest('button, a, input');
    const r = btn ? diary.touch('button', { what: nameOf(btn) }) : diary.touch('tap', { on: layer?.matches('.dialogue-layer') ? 'talk' : 'miss' });
    if (!r) return;
    const said = diary.records.length;
    const before = [layers(), ctx.scene, layer?.innerHTML];
    setTimeout(() => {
      if (r.did || ctx.diary !== diary) return;
      if (layer && !layer.isConnected) diary.did('close', r);
      else if (layers() > before[0]) diary.did('open', r);
      else if (ctx.scene !== before[1]) diary.did('scene', r);
      else if (layer && layer.innerHTML !== before[2]) diary.did('next', r);
      else if (diary.records.slice(said).some((x) => x.kind === 'line')) diary.did('line', r);
    }, 900);
  }, true);

  window.addEventListener('error', (e) => ctx.diary?.error(e.error ?? { name: 'Error', stack: `${e.filename}:${e.lineno}` }));
  window.addEventListener('unhandledrejection', (e) => ctx.diary?.error(e.reason));
  document.addEventListener('visibilitychange', () => {
    if (!live) return;
    if (document.visibilityState === 'hidden') {
      live.hidden = performance.now();
      ctx.diary.away();
      save();
    } else if (live.hidden !== null) {
      ctx.diary.back((performance.now() - live.hidden) / 1000);
      live.hidden = null;
    }
  });
  // The goal, the place, and the screen; and a save now and then.
  setInterval(() => {
    const { diary } = ctx;
    if (!diary || document.visibilityState === 'hidden') return;
    diary.step();
    // The parent is on the parent page: the child does not stop there.
    if (parentOf()) {
      diary.active();
      diary.state({ screen: 'parent' });
    } else {
      const modal = [...ctx.ui.querySelectorAll('.modal-layer')].at(-1);
      const now = ctx.activeVillage?.now?.() ?? {};
      if (now.scene) diary.active();
      diary.state({ ...now, screen: modal ? (modal.querySelector('.quiz.exam') ? 'exam' : modal.querySelector('.quiz') ? 'quiz' : 'sheet') : ctx.scene !== 'village' ? ctx.scene : now.scene ? 'legend' : now.screen ?? null });
    }
    if (diary.seconds - live.saved >= SAVE) save();
  }, STATE * 1000);

  return {
    start,
    end,
    save,
    // Is the diary on: by the switch, by the address (?diary), or not?
    get on() { return on; },
    get once() { return once; },
    async load() { on = Boolean(await getMeta(SWITCH).catch(() => false)); },
    async turn(value) {
      on = value;
      await setMeta(SWITCH, value);
      if (!on && !once) end();
      else if (!live && ctx.profile) start(ctx.profile);
    },
    // The diaries of the device, the newest first: [{ id, at, text }].
    async list() {
      await save();
      const out = [];
      for (const d of (await listOf()).sort((a, b) => b.at - a.at)) {
        const text = await getMeta(idOf(d.id));
        if (text) out.push({ ...d, text });
      }
      return out;
    },
    async remove(id) {
      if (live?.id === id) {
        // The diary of the play that goes on starts again with no lines.
        watchSpeech(null);
        ctx.diary = null;
        live = null;
      }
      await deleteMeta(idOf(id));
      await change((list) => list.filter((d) => d.id !== id));
    },
  };
}

// The page of the parent -----------------------------------------------------

const timeText = (s) => (s < 90 ? t('playdiary.seconds', { n: Math.round(s) }) : t('playdiary.minutes', { n: Math.round(s / 60) }));

// The words for a person, a place, and a touch.
function wordsOf(ctx) {
  const people = (ref) => {
    const r = String(ref).replace(/^npc:/, '');
    if (/^friend/.test(r)) return t('playdiary.calf');
    const name = namesOf(ctx.data, null)[r] ?? { key: ctx.data.npcs.npcs[r]?.nameKey ?? `npc.${r}.name` };
    return has(name.key) ? t(name.key, name.params) : null;
  };
  const lower = (s) => s.charAt(0).toLocaleLowerCase(lang()) + s.slice(1);
  return {
    near: (ref) => (ref ? people(ref) : null),
    goal: (key) => (key && has(key) ? tn(key, { have: 0, need: 0 }).replace(/[.\s]+$/, '') : null),
    touched(a) {
      if (a.kind === 'press' || a.kind === 'hold') return t('playdiary.touch.press');
      if (a.kind === 'button') return t(/jump/.test(a.what) ? 'playdiary.touch.jump' : 'playdiary.touch.button');
      const name = a.on === 'person' && a.who ? people(a.who) : null;
      return name ? lower(name) : t(`playdiary.touch.${['pet', 'thing', 'animal', 'star', 'talk', 'miss', 'raid'].includes(a.on) ? a.on : a.on === 'person' || a.on === 'child' ? 'person' : 'ground'}`);
    },
  };
}

// One diary in plain words.
function page(ctx, d, redraw) {
  const s = sumDiary(d.text);
  const w = wordsOf(ctx);
  const line = (text, cls = '') => h('p', { class: cls, text });
  const list = (items) => h('ul', { class: 'playdiary-list' }, items.map((text) => h('li', { text })));
  const time = new Date(d.at).toLocaleTimeString(lang() === 'vi' ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' });
  const day = new Date(d.at).toLocaleDateString(lang() === 'vi' ? 'vi-VN' : 'en-US');
  const stops = s.stops.map((x) => {
    const near = w.near(x.near);
    const goal = w.goal(x.goal);
    const at = near ? t('playdiary.stop.near', { time: timeText(x.s), near: near.charAt(0).toLocaleLowerCase(lang()) + near.slice(1) }) : t('playdiary.stop.at', { time: timeText(x.s) });
    return goal ? `${at} ${t('playdiary.stop.goal', { goal })}` : at;
  });
  const fps = s.fps && (s.fps.mean >= 24 && s.fps.low >= 12 ? 'good' : s.fps.mean >= 16 ? 'some' : 'slow');
  const done = [...s.finished.map(w.goal).filter(Boolean).map((goal) => `${goal}.`), ...(s.raids ? [t('playdiary.raids', { n: s.raids })] : [])];
  return h('section', { class: 'game-box playdiary', dataset: { diary: d.id } }, [
    h('h3', { text: `${day}, ${time}` }),
    line(t('playdiary.long', { time: timeText(s.seconds) })),
    h('h4', { text: t('playdiary.done') }),
    done.length ? list(done) : line(t('playdiary.done.none'), 'muted'),
    h('h4', { text: t('playdiary.stops') }),
    stops.length ? list(stops) : line(t('playdiary.stops.none'), 'muted'),
    h('h4', { text: t('playdiary.again') }),
    s.again.length ? list(s.again.map((a) => t(a.nothing >= 3 ? 'playdiary.again.nothing' : 'playdiary.again.line', { what: w.touched(a), n: a.n }))) : line(t('playdiary.again.none'), 'muted'),
    h('h4', { text: t('playdiary.speed') }),
    line(fps ? t(`playdiary.speed.${fps}`, { n: Math.round(s.fps.mean) }) : t('playdiary.speed.none')),
    s.errors ? line(t('playdiary.errors', { n: s.errors }), 'warn') : null,
    h('div', { class: 'row', style: { justifyContent: 'flex-start', flexWrap: 'wrap' } }, [
      button(t('playdiary.save'), () => {
        const url = URL.createObjectURL(new Blob([d.text], { type: 'text/plain' }));
        const a = h('a', { href: url, download: `tre-diary-${s.date ?? dayOf(d.at)}.txt` });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, { cls: 'btn small' }),
      button(t('playdiary.delete'), async () => {
        if (!window.confirm(t('playdiary.delete.sure'))) return;
        await ctx.playDiary.remove(d.id);
        redraw();
      }, { cls: 'btn small paper' }),
    ]),
  ]);
}

// The tab of the parent area. toggleRow: the row of a switch (src/ui/parent.js).
export async function drawPlayDiary(body, ctx, toggleRow) {
  const redraw = () => {
    if (box.isConnected) drawPlayDiary(body, ctx, toggleRow);
  };
  const keeper = ctx.playDiary;
  const box = h('div');
  body.replaceChildren(box);
  box.append(
    toggleRow(t('playdiary.switch'), keeper.on, async (v) => {
      await keeper.turn(v);
      redraw();
    }),
    h('p', { class: keeper.on || keeper.once ? 'playdiary-on' : 'muted', text: t(keeper.on ? 'playdiary.on' : keeper.once ? 'playdiary.once' : 'playdiary.off') }),
    h('p', { class: 'muted', text: t('playdiary.about') }),
  );
  const list = await keeper.list();
  if (!box.isConnected) return;
  if (!list.length) box.append(h('p', { class: 'muted', text: t('playdiary.none') }));
  for (const d of list) box.append(page(ctx, d, redraw));
}
