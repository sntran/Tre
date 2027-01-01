// The parent area: the gate, the progress page, the settings, the question
// editor, and the export code. The area opens only after a parent holds a
// button for 3 seconds and answers a question for adults.
import { VIEW_CHOICES } from '../core/viewband.js';
import { notebookGrid } from './notebook.js';
import { drawPlayDiary } from './playdiary.js';
import { makeGateQuestion, checkGateAnswer, holdProgress } from '../core/parentgate.js';
import { drawLearning } from './research.js';
import { exportCode, importCode, SaveError } from '../core/save.js';
import { gradeIds, gradeName } from '../core/grades.js';
import { placedGrade } from '../core/exam.js';
import { extendTime, remainingMs } from '../core/timelimit.js';
import { registerModal } from './registry.js';
import { tetLines } from './modals.js';
import { saveProfile, deleteProfile, listProfiles, loadProfile, listRestorePoints, restoreProfile } from './storage.js';
import { gameDay, restoreLabel } from '../core/restore.js';
import { h, img, button } from './dom.js';
import { factTable } from '../core/planting.js';
import { currentRollups, weekOf } from '../core/learnlog.js';
import { weeklyNote, actSentences, checkSentence } from '../core/weekly.js';
import { namesOf } from '../core/naming.js';
import { portraitCanvas, heroLookOf } from './portraits.js';
import { t, lang, setFigures, setNumbers, shownNumber } from './i18n.js';
import { NUMBER_STYLES, numberStyle } from '../core/numberstyle.js';
import { practiceLinks } from '../core/practice.js';
import { storyLines, mathGroup, MATH_GROUPS } from '../core/storylines.js';
import { conditionState } from '../core/game.js';
import { STORIES } from '../stories/index.js';
import { C } from '../render/palette.js';
import { setVoiceEnabled, speak } from './speak.js';
import { openVoiceCheck } from './voicecheck.js';

// The gate. Return true when the parent passes it.
function gate(ctx) {
  const cfg = ctx.data.game.parentGate;
  return new Promise((resolve) => {
    const layer = h('div', { class: 'modal-layer over-talk' });
    const panel = h('div', { class: 'panel parent', style: { width: 'min(560px, 100%)' } });
    const close = (ok) => { layer.remove(); resolve(ok); };
    layer.append(panel);
    ctx.ui.append(layer);

    const header = () => h('div', { class: 'panel-head' }, [h('h2', { text: t('parent.gate.title') }), button(null, () => close(false), { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') })]);

    function holdStep() {
      const NS = 'http://www.w3.org/2000/svg';
      const ring = document.createElementNS(NS, 'svg');
      ring.setAttribute('viewBox', '0 0 100 100');
      ring.setAttribute('class', 'hold-ring');
      ring.innerHTML = `<circle cx="50" cy="50" r="42" fill="${C.diep}" stroke="${C.ink}" stroke-width="3"/><circle class="arc" cx="50" cy="50" r="42" fill="none" stroke="${C.vermilion}" stroke-width="10" stroke-dasharray="0 264" transform="rotate(-90 50 50)"/>`;
      const lock = img('ui/lock');
      lock.style.cssText = 'position:absolute;inset:0;margin:auto;width:56px;height:56px;pointer-events:none';
      const holder = h('button', { class: 'btn paper', type: 'button', style: { position: 'relative', width: '170px', height: '170px', borderRadius: '50%', padding: '0' }, 'aria-label': t('parent.gate.hold') }, [ring, lock]);
      const arc = ring.querySelector('.arc');
      let start = null;
      let raf = 0;
      const tick = () => {
        const p = holdProgress(start, performance.now(), cfg.holdMs);
        arc.setAttribute('stroke-dasharray', `${(p * 264).toFixed(1)} 264`);
        if (p >= 1) {
          start = null;
          questionStep();
          return;
        }
        if (start !== null) raf = requestAnimationFrame(tick);
      };
      const down = (e) => {
        e.preventDefault();
        start = performance.now();
        holder.setPointerCapture?.(e.pointerId);
        raf = requestAnimationFrame(tick);
      };
      const up = () => {
        // A short press: the voice says what to do (#208).
        if (start !== null) speak('parent.gate.hold', null, { force: true });
        start = null;
        cancelAnimationFrame(raf);
        arc.setAttribute('stroke-dasharray', '0 264');
      };
      holder.addEventListener('pointerdown', down);
      holder.addEventListener('pointerup', up);
      holder.addEventListener('pointercancel', up);
      holder.addEventListener('contextmenu', (e) => e.preventDefault());
      panel.replaceChildren(header(), h('p', { class: 'center', text: t('parent.gate.hold') }), h('div', { class: 'row' }, [holder]));
    }

    // wrong: the answer before was wrong. The new question comes with a line that says so, and the
    // line stays on it (#52: a new question with no word told the parent nothing).
    function questionStep(wrong = false) {
      const q = makeGateQuestion(ctx.rng, cfg);
      const input = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': t('parent.gate.answer'), style: { fontSize: '28px', textAlign: 'center', width: '160px' } });
      const msg = h('p', { class: 'center gate-wrong', role: 'alert', text: wrong ? t('parent.gate.wrong') : '' });
      const ok = button(t('ui.ok'), () => {
        if (checkGateAnswer(q, input.value)) {
          layer.remove();
          resolve(true);
        } else questionStep(true);
      }, { cls: 'btn red' });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); });
      panel.replaceChildren(header(),
        msg,
        h('p', { class: 'center', text: t('parent.gate.question') }),
        h('p', { class: 'center gate-question', text: `${q.a} × ${q.b} = ?` }),
        h('div', { class: 'row field' }, [input, ok]));
      input.focus();
    }

    holdStep();
  });
}

function toggleRow(label, value, onChange) {
  const box = h('input', { type: 'checkbox', 'aria-label': label });
  box.checked = value;
  box.style.cssText = 'width:28px;height:28px';
  box.addEventListener('change', () => onChange(box.checked));
  return h('label', { class: 'switch-row' }, [h('span', { text: label }), box]);
}

function selectField(label, options, value, onChange) {
  const sel = h('select', { 'aria-label': label });
  for (const [v, text] of options) {
    const o = h('option', { value: String(v), text });
    if (String(v) === String(value)) o.selected = true;
    sel.append(o);
  }
  sel.addEventListener('change', () => onChange(sel.value));
  return h('div', { class: 'field' }, [h('label', { text: label }), sel]);
}

// The real date of a time (and the hour and minute with time: true).
function formatDate(ms, time = false) {
  try {
    const d = new Date(ms);
    const locale = lang() === 'vi' ? 'vi-VN' : 'en-US';
    const date = d.toLocaleDateString(locale);
    return time ? `${date}, ${d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}` : date;
  } catch {
    return '';
  }
}

// The link to the diary of the making of Tre (diary.html, #40), under every tab. It opens in a new
// tab, in the language of the game, so that the game stays where it is.
function diaryLink() {
  return h('p', { class: 'parent-diary' }, [
    h('a', { href: `diary.html?lang=${lang()}`, target: '_blank', rel: 'noopener', text: t('diary.title') }),
    h('span', { class: 'muted', text: ` · ${t('parent.diary.about')}` }),
  ]);
}

// opts: { tab, profile, action }: open a tab, and an action (rename, export, delete) on a profile.
async function parentArea(ctx, opts = {}) {
  const { data } = ctx;
  await new Promise((resolve) => {
    const layer = h('div', { class: 'modal-layer over-talk' });
    const panel = h('div', { class: 'panel parent' });
    const body = h('div');
    const close = () => { layer.remove(); resolve(); };
    const tabs = ctx.profile ? ['week', 'progress', 'notebook', 'learning', 'settings', 'questions', 'games', 'links', 'code', 'playdiary'] : ['games', 'links', 'code', 'playdiary'];
    let tab = tabs.includes(opts.tab) ? opts.tab : tabs[0];
    // Leave the parent area and go on with a profile (after a restore or an import), or to the title.
    const leave = async (profile) => {
      ctx.profile = null;
      layer.remove();
      resolve();
      if (profile) await ctx.startProfile(profile);
      else ctx.go('title');
    };
    const tabBar = h('div', { class: 'tabs' });
    const head = h('div', { class: 'panel-head' });
    const foot = h('div');
    // The head, the tabs, and the link under them, in the language of now: a change of the language
    // in the settings draws them again (#58).
    const drawTabs = () => {
      head.replaceChildren(h('h2', { text: t('parent.title') }), button(null, close, { cls: 'icon-btn', icon: 'ui/close', aria: t('ui.close') }));
      foot.replaceChildren(diaryLink());
      tabBar.replaceChildren(...tabs.map((id) => {
        const b = button(t(`parent.tab.${id}`), () => { tab = id; drawTabs(); draw(); }, { cls: 'btn small paper' });
        b.setAttribute('aria-pressed', String(id === tab));
        return b;
      }));
    };
    panel.append(head, tabBar, body, foot);
    layer.append(panel);
    ctx.ui.append(layer);

    const draw = () => {
      body.replaceChildren();
      if (tab === 'week') drawWeek();
      if (tab === 'progress') drawProgress();
      // The same notebook as the child sees (#8).
      if (tab === 'notebook') body.append(h('p', { class: 'parent-about', text: t('parent.notebook.about') }), notebookGrid(ctx, ctx.profile, { speakOnTap: false, curriculum: true }));
      if (tab === 'learning') drawLearning(body, ctx);
      if (tab === 'settings') drawSettings();
      if (tab === 'questions') drawQuestions();
      if (tab === 'code') drawCode();
      if (tab === 'games') drawGames();
      if (tab === 'links') drawLinks();
      if (tab === 'playdiary') drawPlayDiary(body, ctx, toggleRow);
    };

    // The card for the parents of the yard of bà at Tết (#229). A parent has read it when it is on the page: then the
    // small red flag on the lock of the title screen goes.
    function tetCard(p) {
      const { tet } = p.tet ?? {};
      if (!tet?.done) return null;
      const fresh = tet.card === 'new';
      if (fresh) {
        tet.card = 'read';
        if (ctx.profile?.id === p.id) ctx.save('tet');
        else saveProfile(p);
      }
      return h('div', { class: fresh ? 'game-box tet-card new' : 'game-box tet-card' }, [h('h3', { text: t('practiceLink.tet.title') }), ...tetLines(p, p.tet['goi-banh']?.cakes?.length).map((text) => h('p', { text }))]);
    }

    // The practice links (data/world/practice.json): each activity with its title, its line, its
    // skills, and a button to copy the link and a button to share it (where the device can share).
    // All activities are there, whatever the era of the child: the parent decides.
    function drawLinks() {
      body.append(h('p', { text: t('parent.links.about') }));
      const base = new URL('./', location.href).toString();
      for (const r of practiceLinks(data.practice, base)) {
        const title = t(r.titleKey);
        const url = h('code', { class: 'practice-url', text: r.link });
        const copy = button(t('parent.links.copy'), async () => {
          try {
            await navigator.clipboard.writeText(r.link);
            ctx.toast('parent.links.copied');
          } catch {
            // No clipboard: the link is selected, for a copy by hand.
            const range = document.createRange();
            range.selectNodeContents(url);
            getSelection()?.removeAllRanges();
            getSelection()?.addRange(range);
          }
        }, { cls: 'btn small' });
        const share = navigator.share ? button(t('parent.links.share'), () => navigator.share({ title, text: t(r.lineKey), url: r.link }).catch(() => {}), { cls: 'btn small paper' }) : null;
        body.append(h('div', { class: 'game-box practice-link', dataset: { practice: r.id } }, [
          h('h3', { text: title }),
          h('p', { text: t(r.lineKey) }),
          h('p', { class: 'muted', text: t('parent.links.skills', { list: r.skills.map((id) => t(`skill.${id}`)).join(t('ui.list.sep')) }) }),
          url,
          h('div', { class: 'row', style: { justifyContent: 'flex-start', flexWrap: 'wrap' } }, [copy, share]),
        ]));
      }
    }

    // The code of a profile, with a copy button.
    function codeBox(profile) {
      const code = exportCode(profile, Date.now());
      const area = h('textarea', { readonly: true, 'aria-label': t('parent.code.export') });
      area.value = code;
      return h('div', { class: 'field' }, [area, h('div', { class: 'row', style: { justifyContent: 'flex-start' } }, [
        button(t('parent.code.copy'), async () => {
          try {
            await navigator.clipboard.writeText(code);
            ctx.toast('parent.code.copied');
          } catch {
            area.select();
          }
        }, { cls: 'btn small' }),
        button(t('parent.code.file'), () => {
          const blob = new Blob([code], { type: 'text/plain' });
          const url = URL.createObjectURL(blob);
          const a = h('a', { href: url, download: `tre-${profile.hero.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.txt` });
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }, { cls: 'btn small paper' }),
      ])]);
    }

    // The adventures on this device: for each one, the restore points (the last dawns), rename,
    // export, and delete (a second press deletes; the export code comes first).
    async function drawGames() {
      const list = (await listProfiles()).filter((x) => !x.damaged);
      if (tab !== 'games') return;
      if (!list.length) body.append(h('p', { class: 'muted', text: t('parent.games.none') }));
      for (const item of list) {
        const current = ctx.profile?.id === item.id ? ctx.profile : item.profile;
        const card = tetCard(current);
        if (card) body.append(card);
        const today = gameDay(current);
        const box = h('div', { class: 'game-box' });
        const extra = h('div');
        box.append(h('div', { class: 'game-head' }, [
          portraitCanvas(ctx, heroLookOf(ctx, current.hero), { size: 48 }),
          h('h3', { text: t('parent.games.head', { name: current.hero.name, era: t(ctx.data.world.eraOf(current.world?.map)), day: today + 1, date: formatDate(item.updatedAt) }) }),
        ]));
        // Restore points.
        const points = await listRestorePoints(item.id);
        box.append(h('h4', { text: t('parent.restore') }));
        if (!points.length) box.append(h('p', { class: 'muted', text: t('parent.restore.none') }));
        const row = h('div', { class: 'row', style: { justifyContent: 'flex-start', flexWrap: 'wrap' } });
        points.forEach((pt, i) => {
          const name = restoreLabel(pt, today);
          row.append(button(`${t(name.key, name.params)} · ${t(ctx.data.world.eraOf(pt.map))} · ${formatDate(pt.at, true)}`, async () => {
            if (!window.confirm(t('parent.restore.confirm', { name: current.hero.name }))) return;
            // The open game saves first, so that its state becomes the restore point in its place.
            if (ctx.profile?.id === item.id) await ctx.save('restore');
            await restoreProfile(item.id, i);
            ctx.toast('parent.restore.done');
            if (ctx.profile?.id === item.id) await leave(await loadProfile(item.id));
            else draw();
          }, { cls: 'btn small paper' }));
        });
        box.append(row);
        // Rename, export, delete.
        const rename = () => {
          const input = h('input', { type: 'text', maxlength: String(data.hero.nameMax), 'aria-label': t('parent.rename') });
          input.value = current.hero.name;
          extra.replaceChildren(h('div', { class: 'row field', style: { justifyContent: 'flex-start' } }, [input, button(t('parent.rename.save'), async () => {
            const name = input.value.trim();
            if (!name) return;
            const p = ctx.profile?.id === item.id ? ctx.profile : await loadProfile(item.id);
            p.hero.name = name;
            if (ctx.profile?.id === item.id) await ctx.save('rename');
            else await saveProfile(p);
            draw();
          }, { cls: 'btn small red' })]));
          input.focus();
        };
        const exportIt = async () => {
          const p = ctx.profile?.id === item.id ? ctx.profile : await loadProfile(item.id);
          extra.replaceChildren(h('p', { text: t('parent.code.export.note') }), codeBox(p));
        };
        let armed = false;
        const del = button(t('parent.discard', { name: current.hero.name }), async () => {
          if (!armed) {
            // The first press: the export code first, then the second press deletes.
            armed = true;
            await exportIt();
            extra.prepend(h('p', { class: 'warn', text: t('parent.discard.first', { name: current.hero.name }) }));
            del.querySelector('.btn-label').textContent = t('parent.discard.again', { name: current.hero.name });
            del.classList.replace('paper', 'red');
            return;
          }
          await deleteProfile(item.id);
          ctx.toast('parent.discard.done');
          if (ctx.profile?.id === item.id) await leave(null);
          else draw();
        }, { cls: 'btn small paper' });
        box.append(h('div', { class: 'row', style: { justifyContent: 'flex-start', flexWrap: 'wrap' } }, [
          button(t('parent.rename'), rename, { cls: 'btn small paper' }),
          button(t('parent.code.export'), exportIt, { cls: 'btn small paper' }),
          del,
        ]), extra);
        body.append(box);
        if (opts.profile === item.id && opts.action) {
          const action = opts.action;
          opts.action = null;
          if (action === 'rename') rename();
          if (action === 'export') await exportIt();
          if (action === 'delete') del.click();
          box.scrollIntoView?.({ block: 'center' });
        }
      }
    }

    function drawProgress() {
      const p = ctx.profile;
      const learner = ctx.learner;
      const calling = data.callings.callings.find((c) => c.id === p.calling);
      const left = remainingMs(p.time, p.settings.timeLimit, Date.now());
      body.append(
        h('p', { text: t('parent.summary', {
          name: p.hero.name, grade: gradeName(p.grade, data.game.grades),
          calling: calling ? t(calling.nameKey) : t('ui.none'),
          titles: p.titles.map((id) => t(`title.${id}.name`)).join(t('ui.list.sep')) || t('ui.none'),
          minutes: Math.round((p.time.usedMs ?? 0) / 60000),
        }) }),
        // Element.append writes null as the text "null": no line when there is no time limit (#52).
        ...(p.settings.timeLimit ? [h('p', { text: t('parent.time.left', { minutes: Math.max(0, Math.round(left / 60000)) }) })] : []),
      );
      // Each story in one line: what the child did, what is strong, what is next (#226).
      const stories = storyLines({ stories: STORIES, quests: data.quests.quests, state: conditionState(p), profile: p, summary: learner.summary(), activities: data.practice.activities });
      if (stories.length) {
        const names = (ids) => ids.map((id) => t(`skill.${id}`)).join(t('ui.list.sep'));
        body.append(h('h3', { text: t('parent.story.title') }), ...stories.map((s) => h('p', { class: 'story-line' }, [
          h('b', { text: t(s.titleKey) }),
          ` ${[
            t(s.did, { name: p.hero.name, ...(s.goalKey ? { goal: { key: s.goalKey } } : {}) }),
            ...(s.strong.length ? [t('parent.story.strong', { list: names(s.strong) })] : []),
            ...(s.next ? [t('parent.story.next', { skill: { key: `skill.${s.next.skill}` }, work: { key: `practiceLink.${s.next.practice}.title` } })] : []),
          ].join(' ')}`,
        ])));
      }
      const practice = learner.toPractice();
      body.append(h('h3', { text: t('parent.practice') }), h('p', { text: practice.length ? practice.map((id) => t(`skill.${id}`)).join(t('ui.list.sep')) : t('parent.practice.none') }));
      drawFacts(p);
      // The grade of a placement shows here only, never above the top grade that has tasks (#136).
      const placedName = (e) => {
        const g = e.grade !== undefined ? { grade: e.grade, above: e.above } : placedGrade(e.ability, gradeIds(data.game.grades), data.learning.rating, data.learning.exam.placement.topGrade);
        const name = gradeName(g.grade, data.game.grades);
        return g.above ? { key: 'parent.grade.above', params: { grade: name } } : name;
      };
      body.append(h('h3', { text: t('parent.exams') }));
      if (!p.learning.exams.length) body.append(h('p', { class: 'muted', text: t('parent.exams.none') }));
      else {
        const table = h('table', { class: 'table' });
        table.append(h('tr', {}, [h('th', { text: t('parent.col.date') }), h('th', { text: t('parent.col.exam') }), h('th', { text: t('parent.col.result') })]));
        for (const e of p.learning.exams.slice().reverse()) {
          table.append(h('tr', {}, [
            h('td', { text: formatDate(e.at) }),
            h('td', { text: t(data.titles.exams[e.kind].titleKey) }),
            h('td', { text: t(e.kind === 'placement' ? 'parent.exam.placed' : e.passed ? 'parent.exam.passed' : 'parent.exam.notyet', { correct: e.correct, total: e.asked, ...(e.kind === 'placement' ? { grade: placedName(e) } : {}) }) }),
          ]));
        }
        body.append(table);
      }
      // Math has a table for each group: numbers, shapes and measures, time, fractions (#226).
      const seen = (s) => s.grade <= Math.max(2, p.grade + 1);
      const groups = ctx.graph.subjects.flatMap((subject) => (subject === 'math'
        ? MATH_GROUPS.map((g) => ({ titleKey: `subject.math.${g}`, rows: learner.summary((s) => s.subject === 'math' && mathGroup(s) === g && seen(s)) }))
        : [{ titleKey: `subject.${subject}`, rows: learner.summary((s) => s.subject === subject && seen(s)) }]));
      for (const { titleKey, rows } of groups) {
        if (!rows.length) continue;
        body.append(h('h3', { text: t(titleKey) }));
        const table = h('table', { class: 'table' });
        table.append(h('tr', {}, [h('th', { text: t('parent.col.skill') }), h('th', { text: t('parent.col.grade') }), h('th', { text: t('parent.col.state') }), h('th', { text: t('parent.col.answers') })]));
        for (const r of rows) {
          table.append(h('tr', {}, [
            h('td', { text: t(`skill.${r.id}`) }),
            h('td', { text: String(r.grade) }),
            h('td', {}, [h('span', { class: `chip ${r.status}`, text: t(`mastery.${r.status}`) })]),
            h('td', { text: r.answers ? `${r.correct}/${r.answers}` : t('ui.none') }),
          ]));
        }
        body.append(table);
      }
    }

    // The note of the week (#25; src/core/weekly.js): whether the practice works and whether the
    // child likes it, in plain words, from what the child does; the table of the facts with last week
    // beside it; a line for each activity; and the outside check (the questions of the teacher).
    function drawWeek() {
      const p = ctx.profile;
      const name = p.hero.name;
      const rollups = p.log ? currentRollups(p.log, data.learnlog) : {};
      // The names of the people, so that the note says who helped (the region of the hamlet).
      const names = namesOf(data, data.world?.map?.('xom-ruong')?.region ?? data.regions?.start?.region);
      const note = weeklyNote(rollups, p, weekOf(Date.now(), p.log?.tz ?? 0), { ...data, names });
      // A line is a sentence, or a few sentences (#42).
      const say = (l) => (l.parts ? l.parts.map(say).join(' ') : t(l.key, l.params));
      body.append(
        h('h3', { text: t('parent.week.title') }),
        // The line of the taps that miss has a button to the setting of the view (#84).
        h('ul', { class: 'week-note' }, note.lines.map((l) => h('li', {}, [
          h('span', { text: say(l) }),
          l.key === 'parent.week.taps' ? button(t('parent.week.taps.open'), () => { tab = 'settings'; drawTabs(); draw(); }, { cls: 'btn small paper week-view' }) : null,
        ]))),
        h('p', { class: 'muted', text: t('parent.week.about', { name }) }),
      );
      // The yard of bà at Tết (#223): what the child did there, and one thing for the real table.
      const card = tetCard(p);
      if (card) body.append(card);
      // The table of this week and of last week, side by side.
      body.append(h('h3', { text: t('parent.week.facts.title') }));
      const grid = (str) => {
        const table = h('table', { class: 'facts small' });
        table.append(h('tr', {}, [h('th', { text: '×' }), ...Array.from({ length: 10 }, (_, j) => h('th', { text: String(j + 1) }))]));
        for (let i = 0; i < 10; i++) {
          const cells = Array.from({ length: 10 }, (_, j) => {
            const c = str[i * 10 + j];
            const state = { e: 'exploring', g: 'getting', c: 'confident' }[c] ?? null;
            return h('td', { class: `fact ${state ?? 'none'}`, title: `${i + 1} × ${j + 1}: ${t(`parent.facts.${state ?? 'none.cell'}`)}` });
          });
          table.append(h('tr', {}, [h('th', { text: String(i + 1) }), ...cells]));
        }
        return table;
      };
      if (!note.facts.cur) body.append(h('p', { class: 'muted', text: t('parent.facts.none', { name }) }));
      else {
        body.append(h('div', { class: 'facts-pair' }, [
          h('div', {}, [h('h4', { text: t('parent.week.thisWeek') }), grid(note.facts.cur)]),
          h('div', {}, [h('h4', { text: t('parent.week.lastWeek') }), note.facts.prev ? grid(note.facts.prev) : h('p', { class: 'muted', text: t('parent.week.lastWeek.none') })]),
        ]), h('p', { class: 'facts-key' }, ['exploring', 'getting', 'confident'].map((k) => h('span', { class: `chip fact-${k}`, text: t(`parent.facts.${k}`) }))));
      }
      // A line for each activity.
      if (note.acts.length) {
        body.append(h('h3', { text: t('parent.week.acts.title') }));
        for (const a of note.acts) {
          body.append(h('div', { class: 'week-act', dataset: { act: a.id } }, [
            h('h4', { text: t(a.titleKey) }),
            h('p', { text: actSentences(a, name).map(say).join(' ') }),
          ]));
        }
      }
      // The outside check: the short questions of the teacher on the facts (rule 26).
      body.append(h('h3', { text: t('parent.week.check.title') }), h('p', { text: say(checkSentence(note.check, name)) }));
      body.append(h('p', { class: 'muted', text: t('parent.week.research') }));
    }

    // The table of the facts of multiplication (one memory for all the activities of the skill,
    // src/core/planting.js), in three states (rule 27): exploring, getting there, confident.
    function drawFacts(p) {
      const skill = data.planting?.skill ?? 'math.mul.10';
      const grid = factTable(p.facts?.[skill] ?? {});
      body.append(h('h3', { text: t('parent.facts') }));
      if (!grid.flat().some(Boolean)) {
        // The answers of the skill out of the table (at the healer, in a quiz) are in the row of the
        // skill below: the line says how many, and that they are too few to tell (#52).
        const answers = ctx.learner.summary((s) => s.id === skill)[0]?.answers ?? 0;
        body.append(h('p', { class: 'muted', text: answers ? t('parent.facts.few', { name: p.hero?.name ?? '', n: answers }) : t('parent.facts.none', { name: p.hero?.name ?? '' }) }));
        return;
      }
      const table = h('table', { class: 'facts' });
      table.append(h('tr', {}, [h('th', { text: '×' }), ...grid.map((_, j) => h('th', { text: String(j + 1) }))]));
      grid.forEach((row, i) => {
        table.append(h('tr', {}, [h('th', { text: String(i + 1) }), ...row.map((state, j) => h('td', { class: `fact ${state ?? 'none'}`, title: `${i + 1} × ${j + 1}: ${t(`parent.facts.${state ?? 'none.cell'}`)}` }))]));
      });
      body.append(table, h('p', { class: 'facts-key' }, ['exploring', 'getting', 'confident'].map((k) => h('span', { class: `chip fact-${k}`, text: t(`parent.facts.${k}`) }))));
    }

    function drawSettings() {
      const p = ctx.profile;
      const s = p.settings;
      const save = () => ctx.save('settings');
      body.append(
        selectField(t('parent.lang'), [['vi', t('lang.vi')], ['en', t('lang.en')]], s.lang, async (v) => {
          await ctx.setLanguage(v);
          ctx.makeLearner();
          await save();
          drawTabs();
          draw();
        }),
        selectField(t('parent.grade'), gradeIds(data.game.grades).map((g) => [g, capital(t(gradeName(g, data.game.grades).key, gradeName(g, data.game.grades).params))]), p.grade, (v) => {
          p.grade = Number(v);
          setFigures(p.grade);
          ctx.makeLearner();
          save();
        }),
        // The numbers as in the school of the child (#217): "1,5" and "6 : 2", or "1.5" and "6 ÷ 2".
        selectField(t('parent.numbers'), NUMBER_STYLES.map((v) => [v, t(`parent.numbers.${v}`)]), numberStyle(s.numbers, navigator.language, data.game.numbers.point), (v) => {
          s.numbers = v;
          setNumbers(v);
          save();
        }),
        // The near view of the child (#84): by grade, or a band. The view takes it when the child
        // comes back to the game, never during play.
        selectField(t('parent.view'), VIEW_CHOICES.map((v) => [v, t(`parent.view.${v}`)]), s.view ?? 'grade', (v) => { s.view = v; save(); }),
        selectField(t('parent.time'), data.game.time.choices.map((m) => [m, m ? t('parent.minutes', { n: m }) : t('parent.time.none')]), s.timeLimit, (v) => {
          s.timeLimit = Number(v);
          save();
        }),
        h('p', { class: 'muted', text: t('parent.time.note', { n: data.game.time.taskGraceMin }) }),
        h('p', { class: 'muted', text: t('parent.time.end', { n: data.game.time.storyGraceMin }) }),
        h('div', { class: 'row', style: { justifyContent: 'flex-start' } }, [
          button(t('parent.time.extend', { n: data.game.time.extendMin }), () => {
            extendTime(p.time, data.game.time.extendMin, Date.now());
            save();
            ctx.toast('parent.time.extended', { n: data.game.time.extendMin });
          }, { cls: 'btn small' }),
        ]),
        toggleRow(t('parent.sound'), s.sound, (v) => { s.sound = v; ctx.bus.emit('settings', s); save(); }),
        toggleRow(t('parent.music'), s.music, (v) => { s.music = v; ctx.bus.emit('settings', s); save(); }),
        toggleRow(t('parent.voice'), s.voice, (v) => { s.voice = v; setVoiceEnabled(v); save(); }),
        h('div', { class: 'row', style: { justifyContent: 'flex-start' } }, [button(t('voice.try'), () => openVoiceCheck(ctx), { cls: 'btn small', icon: 'ui/speak' })]),
        // The language in the game for the child (#82): the switch in the menu, and one line in the
        // other language. On when the save has no choice.
        toggleRow(t('parent.langSwitch'), s.langSwitch !== false, (v) => { s.langSwitch = v; save(); }),
        toggleRow(t('parent.otherLine'), s.otherLine !== false, (v) => { s.otherLine = v; save(); }),
        selectField(t('parent.loss'), ['auto', 'none', 'small', 'normal'].map((v) => [v, t(`parent.loss.${v}`)]), s.loss, (v) => { s.loss = v; save(); }),
        h('p', { class: 'muted', text: t('parent.loss.note') }),
      );
    }

    function drawQuestions() {
      const p = ctx.profile;
      const list = p.settings.questions;
      body.append(h('p', { text: t('parent.q.note') }));
      for (const q of list) {
        body.append(h('div', { class: 'switch-row' }, [
          h('span', { text: t('parent.q.row', {
            text: q.text,
            answer: q.type === 'numeric' ? shownNumber(q.answer) : q.choices[0],
            skill: { key: `skill.${q.skill}` },
            lang: { key: `lang.${q.lang}` },
          }) }),
          button(t('parent.q.delete'), () => {
            p.settings.questions = list.filter((x) => x !== q);
            ctx.makeLearner();
            ctx.save('questions');
            draw();
          }, { cls: 'btn small paper' }),
        ]));
      }
      const skillSel = h('select', { 'aria-label': t('parent.q.skill') }, ctx.graph.all().map((s) => h('option', { value: s.id, text: t(`skill.${s.id}`) })));
      const langSel = h('select', { 'aria-label': t('parent.lang') }, ['vi', 'en'].map((v) => h('option', { value: v, text: t(`lang.${v}`) })));
      langSel.value = lang();
      const typeSel = h('select', { 'aria-label': t('parent.q.type') }, [h('option', { value: 'numeric', text: t('parent.q.numeric') }), h('option', { value: 'choice', text: t('parent.q.choice') })]);
      const text = h('input', { type: 'text', maxlength: '200', 'aria-label': t('parent.q.text') });
      const answer = h('input', { type: 'text', maxlength: '80', 'aria-label': t('parent.q.answer') });
      const wrong1 = h('input', { type: 'text', maxlength: '80', 'aria-label': t('parent.q.wrong') });
      const wrong2 = h('input', { type: 'text', maxlength: '80', 'aria-label': t('parent.q.wrong') });
      const wrongBox = h('div', { class: 'field', hidden: true }, [h('label', { text: t('parent.q.wrong') }), wrong1, wrong2]);
      typeSel.addEventListener('change', () => { wrongBox.hidden = typeSel.value !== 'choice'; });
      const msg = h('p');
      body.append(
        h('h3', { text: t('parent.q.add') }),
        h('div', { class: 'field' }, [h('label', { text: t('parent.q.skill') }), skillSel]),
        h('div', { class: 'field' }, [h('label', { text: t('parent.lang') }), langSel]),
        h('div', { class: 'field' }, [h('label', { text: t('parent.q.type') }), typeSel]),
        h('div', { class: 'field' }, [h('label', { text: t('parent.q.text') }), text]),
        h('div', { class: 'field' }, [h('label', { text: t('parent.q.answer') }), answer]),
        wrongBox,
        msg,
        button(t('parent.q.save'), () => {
          const q = { id: `parent-${Date.now().toString(36)}`, skill: skillSel.value, lang: langSel.value, type: typeSel.value, text: text.value.trim() };
          if (!q.text || !answer.value.trim()) { msg.textContent = t('parent.q.missing'); return; }
          if (q.type === 'numeric') {
            const n = Number(answer.value.trim().replace(',', '.'));
            if (!Number.isFinite(n)) { msg.textContent = t('parent.q.number'); return; }
            q.answer = n;
          } else {
            const wrong = [wrong1.value.trim(), wrong2.value.trim()].filter(Boolean);
            if (!wrong.length) { msg.textContent = t('parent.q.missing'); return; }
            q.choices = [answer.value.trim(), ...wrong];
            q.answer = 0;
          }
          p.settings.questions.push(q);
          ctx.makeLearner();
          ctx.save('questions');
          draw();
        }, { cls: 'btn red' }),
      );
    }

    function drawCode() {
      const p = ctx.profile;
      if (p) body.append(h('h3', { text: t('parent.code.export') }), h('p', { text: t('parent.code.export.note') }), codeBox(p));
      const input = h('textarea', { 'aria-label': t('parent.code.import') });
      const file = h('input', { type: 'file', accept: '.txt,text/plain', 'aria-label': t('parent.code.file.pick') });
      file.addEventListener('change', async () => {
        const f = file.files?.[0];
        if (f) input.value = (await f.text()).trim();
      });
      const msg = h('p');
      const choices = h('div', { class: 'menu-list' });
      body.append(
        h('h3', { text: t('parent.code.import') }),
        h('p', { text: t('parent.code.import.note') }),
        h('div', { class: 'field' }, [input, file]),
        msg,
        button(t('parent.code.load'), async () => {
          choices.replaceChildren();
          let profile;
          try {
            profile = importCode(input.value, { grades: data.game.grades });
          } catch (e) {
            msg.textContent = t(e instanceof SaveError ? `parent.code.error.${e.reason}` : 'parent.code.error.data');
            return;
          }
          // The code goes in as a new adventure, or in the place of one on this device.
          const list = (await listProfiles()).filter((x) => !x.damaged);
          msg.textContent = t('parent.code.choose', { name: profile.hero.name });
          const full = list.length >= data.game.maxProfiles;
          const asNew = button(t('parent.code.as.new'), async () => {
            if (list.some((x) => x.id === profile.id)) profile.id = `p${Date.now().toString(36)}`;
            await saveProfile(profile);
            await leave(profile);
          }, { cls: 'btn red' });
          asNew.disabled = full;
          choices.append(asNew);
          if (full) choices.append(h('p', { class: 'muted', text: t('title.full', { max: data.game.maxProfiles }) }));
          for (const old of list) {
            choices.append(button(t('parent.code.as.replace', { name: old.name }), async () => {
              if (!window.confirm(t('parent.code.replace.confirm', { old: old.name, name: profile.hero.name }))) return;
              await deleteProfile(old.id);
              profile.id = old.id;
              await saveProfile(profile);
              await leave(profile);
            }, { cls: 'btn paper' }));
          }
        }, { cls: 'btn red' }),
        choices,
      );
    }

    drawTabs();
    draw();
  });
}

registerModal('parent', async (ctx, opts = {}) => {
  if (await gate(ctx)) await parentArea(ctx, opts);
});

// The text with a capital first letter, for a list of choices.
function capital(text) {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}
