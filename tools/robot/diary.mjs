// Read a play diary that a parent saved (#204; docs/LEARNLOG.md): the way of the play as a short list,
// with a mark at each stop, each touch with no effect, each cut line, and each slow place; and the laws
// of the robot child (robot.mjs) that a diary can show.
//   node tools/robot/diary.mjs <file> [--all]
// --all: each line of the diary. The tool only reads.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readDiary, checkDiary, isTouch, changedNothing, whatOf, sumDiary, DEAD } from '../../src/core/playdiary.js';
import { LAWS, failStep, sayNow } from './robot.mjs';
import { createI18n } from '../../src/core/i18n.js';

const vi = createI18n(JSON.parse(readFileSync(new URL('../../i18n/vi.json', import.meta.url), 'utf8')), 'vi');
const SLOW = 15; // frames each second: under it, the place is slow
const LOST = 60; // touches one after the other that lead nowhere
const clock = (t) => `${String(Math.floor(t / 60)).padStart(2, ' ')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const textOf = (key) => (key && vi.has(key) ? `${key} (${vi.raw?.(key) ?? vi.t(key)})` : key ?? '-');

// The laws of the robot child in a diary: [{ t, law, detail }].
export function lawsOf(records) {
  const found = [];
  let dead = 0;
  let lost = 0;
  let fail = null;
  let tappedAt = -1;
  const lines = [];
  records.forEach((r, i) => {
    if (r.kind === 'tap') tappedAt = i;
    if (r.kind === 'press') {
      dead = changedNothing(r) ? dead + 1 : 0;
      if (dead === DEAD) found.push({ t: r.t, law: 'deadPress', detail: whatOf(r) });
    }
    // A child who finds no way (#209: at the ferry on the wrong bank, 263 touches, and no tool said it): the look
    // and the talk of the button lead nowhere. The longest row of a good play is 34.
    if (['goal', 'task', 'result'].includes(r.kind) || (r.kind === 'press' && !changedNothing(r) && !['look', 'talk'].includes(r.act))) lost = 0;
    else if (isTouch(r) && ++lost === LOST) found.push({ t: r.t, law: 'noWay', detail: whatOf(r) });
    if (r.kind !== 'line' || r.key === 'text') return;
    lines.push(r.key);
    if (lines.length > 12) lines.shift();
    if (lines.filter((k) => k === r.key).length === 5) found.push({ t: r.t, law: 'sameLine', detail: r.key });
    fail = failStep(fail, r.key, tappedAt, i);
    if (fail?.n === 3 && fail.command === i) found.push({ t: r.t, law: 'failLoop', detail: r.key });
    // A line names the button: the next press does something.
    if (vi.has(r.key) && sayNow(vi.t(r.key))) {
      const next = records.slice(i + 1).find(isTouch);
      if (next?.kind === 'press' && changedNothing(next)) found.push({ t: next.t, law: 'lineBeforeAct', detail: r.key });
    }
  });
  return found;
}

// The way of the play: [{ t, mark, text }]. mark: STOP, DEAD, CUT, SLOW, ERROR, LAW, or '' (a step of
// the way). The touches between two steps are one entry.
export function wayOfPlay(records) {
  const out = [];
  let touches = [];
  const flush = () => {
    if (!touches.length) return;
    const count = new Map();
    for (const r of touches) count.set(whatOf(r), (count.get(whatOf(r)) ?? 0) + 1);
    out.push({ t: touches[0].t, mark: '', text: `${touches.length} touches: ${[...count].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ')}` });
    touches = [];
  };
  const put = (r, mark, text) => {
    flush();
    out.push({ t: r.t, mark, text });
  };
  for (const r of records) {
    if (isTouch(r)) touches.push(r);
    else if (r.kind === 'start') put(r, '', `grade ${r.grade}, ${r.lang}, ${r.screen}, version ${r.version}, ${r.date}`);
    else if (r.kind === 'goal') put(r, '', `${r.part ? 'part' : 'goal'}: ${textOf(r.key)}`);
    else if (r.kind === 'task') put(r, '', `work: ${r.id} ${r.plan ?? ''}`);
    else if (r.kind === 'place') put(r, '', `at ${r.map} ${r.x},${r.y}${r.near ? `, near ${r.near}` : ''}`);
    else if (r.kind === 'screen') put(r, '', `screen: ${r.what}`);
    else if (r.kind === 'result') put(r, '', `result: ${r.raid ? `raid ${r.raid} ${r.won === '1' ? 'won' : 'lost'}` : `${r.task ?? r.of} ${r.skill ?? ''} ${r.ok === '1' ? 'right' : 'wrong'}${r.off ? `, off by ${r.off}` : ''}`}`);
    else if (r.kind === 'stop') put(r, 'STOP', `${Math.round(r.s)} s with no touch; near ${r.near ?? 'nobody'}; ${r.goal ?? '-'}; the last line: ${textOf(r.said)}`);
    else if (r.kind === 'dead') put(r, 'DEAD', `${r.n} touches one after the other changed nothing; the last: ${r.what}`);
    else if (r.kind === 'line' && r.cut) put(r, 'CUT', `${textOf(r.key)}, cut by ${r.cut === 'touch' ? 'a touch' : 'the next line'}`);
    else if (r.kind === 'fps' && r.low < SLOW) put(r, 'SLOW', `${r.mean} frames each second, the lowest ${r.low}`);
    else if (r.kind === 'error') put(r, 'ERROR', `${r.type} at ${r.at ?? '?'}`);
    else if (r.kind === 'away' || r.kind === 'back' || r.kind === 'end' || r.kind === 'full') put(r, '', r.kind === 'back' ? `back after ${Math.round(r.s)} s` : r.kind);
  }
  flush();
  for (const f of lawsOf(records)) out.push({ t: f.t, mark: 'LAW', text: `${LAWS[f.law]}: ${f.detail}` });
  return out.sort((a, b) => a.t - b.t);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv.slice(2).find((x) => !x.startsWith('--'));
  if (!file) {
    console.error('node tools/robot/diary.mjs <file> [--all]');
    process.exit(2);
  }
  const text = readFileSync(file, 'utf8');
  if (process.argv.includes('--all')) process.stdout.write(text);
  const records = readDiary(text);
  for (const p of checkDiary(text, { texts: { has: vi.has } })) console.log(`NOT GOOD ${p}`);
  const good = records.filter((r) => r.bad === undefined);
  const way = wayOfPlay(good);
  for (const x of way) console.log(`${clock(x.t)} ${x.mark.padEnd(5)} ${x.text}`);
  const s = sumDiary(text);
  const n = (mark) => way.filter((x) => x.mark === mark).length;
  const nothing = good.filter(changedNothing).length;
  console.log(`\n${clock(s.seconds)} of play, ${s.touches} touches, ${nothing} of them changed nothing, ${n('STOP')} stops, ${n('DEAD')} runs with no effect, ${n('CUT')} cut lines, ${n('SLOW')} slow places, ${n('ERROR')} errors, ${n('LAW')} laws`);
  const kinds = new Map();
  for (const r of good.filter(changedNothing)) kinds.set(whatOf(r), (kinds.get(whatOf(r)) ?? 0) + 1);
  if (nothing) console.log(`changed nothing: ${[...kinds].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, c]) => `${k} ×${c}`).join(', ')}`);
}
