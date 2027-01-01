// The page that reads a play diary for me (#242): how long the child played, where it stopped, each place with three touches and
// no answer, each work with its tries, and the last ten touches. src/core/playdiary.js reads the file; this file only draws.
import { readDiary, lookDiary, changedNothing, whatOf } from '../../src/core/playdiary.js';

const vi = await fetch('../../i18n/vi.json').then((r) => r.json());
const h = (tag, attrs = {}, kids = []) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'text' ? (el.textContent = v) : el.setAttribute(k, v);
  el.append(...kids.filter((x) => x !== null && x !== undefined));
  return el;
};
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const long = (s) => (s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);
// A key of a text with the words that the child saw or heard.
const words = (key) => (key ? [vi[key] ? `“${String(vi[key]).split('\n')[0]}” ` : '', h('code', { text: key })] : ['-']);
const row = (cells, tag = 'td') => h('tr', {}, cells.map((c, i) => h(tag, i === 0 && tag === 'td' ? { class: 'n' } : {}, [c].flat())));
const table = (head, rows, none) => (rows.length ? h('div', { class: 'scroll' }, [h('table', {}, [row(head, 'th'), ...rows.map((r) => row(r))])]) : h('p', { text: none }));
const placeOf = (r) => [r.map ? `${r.map} ${r.x},${r.y}` : '-', r.near ? `near ${r.near}` : null].filter(Boolean).join(', ');
const yes = (ok, text) => h('span', { class: ok ? 'yes' : 'no', text });

// The play from left to right: a step of the story (blue), a stop (gold, as long as it was), and a row of dead touches (red).
function line(d) {
  const w = 1000;
  const x = (t) => (t / Math.max(1, d.last.t)) * w;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} 64`);
  svg.setAttribute('preserveAspectRatio', 'none');
  const rect = (at, y, wide, high, fill, title) => {
    const r = document.createElementNS(NS, 'rect');
    for (const [k, v] of Object.entries({ x: at, y, width: Math.max(2, wide), height: high, fill })) r.setAttribute(k, v);
    const t = document.createElementNS(NS, 'title');
    t.textContent = title;
    r.append(t);
    svg.append(r);
  };
  rect(0, 30, w, 4, '#1f1b17', 'the play');
  for (const g of d.steps) rect(x(g.t), 4, 2, 26, '#2f4668', `${clock(g.t)} ${vi[g.key] ?? g.key}`);
  for (const s of d.stops) rect(x(s.t - s.s), 24, x(s.s), 16, '#deae3c', `${clock(s.t - s.s)} no touch for ${long(s.s)}`);
  for (const r of d.dead) rect(x(r.t), 36, 4, 24, '#b3412a', `${clock(r.t)} ${r.what}, ${r.n} times with no answer`);
  return svg;
}

export function draw(name, text) {
  const bad = readDiary(text).filter((r) => r.bad !== undefined);
  const d = lookDiary(text);
  if (!d.start) return h('section', { class: 'play' }, [h('h2', { text: name }), h('p', { class: 'no', text: 'This file is not a play diary.' })]);
  const grade = Number(d.start.grade) ? `Grade ${d.start.grade}` : 'K';
  const box = (value, label, cls = '') => h('div', { class: cls }, [h('b', { text: String(value) }), label]);
  return h('section', { class: 'play' }, [
    h('h2', { text: `${grade}, ${d.start.date ?? ''}` }),
    h('p', { text: `${name} · ${d.start.lang === 'en' ? 'English' : 'Vietnamese'} · ${d.start.screen} · ${d.start.touch === '1' ? 'touch' : 'mouse'} · version ${d.start.version}` }),
    h('div', { class: 'top' }, [
      box(long(d.seconds), 'played'),
      box(d.touches, 'touches'),
      box(d.nothing, `with no answer (${Math.round((100 * d.nothing) / Math.max(1, d.touches))} %)`),
      box(d.dead.length, 'rows of three with no answer', d.dead.length ? 'bad' : ''),
      box(d.errors.length, 'faults of the program', d.errors.length ? 'bad' : ''),
    ]),
    line(d),
    h('h2', { text: 'Where the play stopped' }),
    h('div', { class: 'last' }, [
      h('p', {}, ['The child had to do: ', ...words(d.last.goal)]),
      h('p', { text: `The place: ${placeOf(d.last)}${d.last.task ? `. The work: ${d.last.task}` : ''}` }),
      h('p', {}, ['The last line: ', ...words(d.last.said)]),
      h('p', { text: d.ended ? 'The child left the game (the play was closed).' : 'The file has no end: the play was cut, or the file was saved while the child played.' }),
    ]),
    h('h2', { text: 'The last ten touches' }),
    table(['Time', 'Touch', 'What happened'], d.ten.map((r) => [clock(r.t), h('code', { text: whatOf(r) }), yes(!changedNothing(r), changedNothing(r) ? 'nothing' : r.did ?? '-')]), 'No touch.'),
    h('h2', { text: 'Three touches and no answer' }),
    table(['Time', 'Times', 'Touch', 'Place', 'The child had to do'], d.dead.map((r) => [clock(r.t), String(r.n), h('code', { text: r.what }), placeOf(r), words(r.goal)]), 'No such place. Each touch had an answer, or the next one had.'),
    h('h2', { text: 'The works' }),
    table(['First try', 'Work', 'Tries', 'Right', 'Right at once'], d.works.map((w) => [clock(w.t), w.id + (w.won === undefined ? '' : w.won ? ' (won)' : ' (lost)'), String(w.tries), String(w.right), w.first === null ? '-' : yes(w.first, w.first ? 'yes' : 'no')]), 'No work.'),
    h('h2', { text: 'The longest stops' }),
    table(['Time', 'Long', 'Place', 'The last line'], d.stops.slice(0, 5).map((s) => [clock(s.t - s.s), long(s.s), placeOf(s), words(s.said)]), 'No stop over 15 seconds.'),
    h('h2', { text: 'The steps of the story' }),
    table(['Time', 'Long', 'Step'], d.steps.map((g) => [clock(g.t), long(g.s), words(g.key)]), 'No step.'),
    d.slow ? h('p', { class: 'no', text: `The picture was slow for ${long(d.slow)}.` }) : null,
    d.errors.length ? h('p', { class: 'no', text: `Faults: ${d.errors.map((e) => `${clock(e.t)} ${e.type} ${e.at ?? ''}`).join('; ')}` }) : null,
    bad.length ? h('p', { class: 'no', text: `${bad.length} lines of the file are not lines of a diary.` }) : null,
  ]);
}

const out = document.getElementById('out');
async function open(files) {
  out.replaceChildren();
  for (const f of files) out.append(draw(f.name, await f.text()));
}
document.getElementById('files').addEventListener('change', (e) => open(e.target.files));
const drop = document.getElementById('drop');
for (const [type, on] of [['dragover', true], ['dragleave', false], ['drop', false]]) {
  drop.addEventListener(type, (e) => {
    e.preventDefault();
    drop.classList.toggle('over', on);
    if (type === 'drop') open(e.dataTransfer.files);
  });
}
