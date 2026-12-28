// The presses of each work (#206): a test child who is never bored cannot find boredom, so I count. A
// work is one open task of the world (a trial, a share, the horse, …), or else one step of the quests. A
// press is one press (or one hold) of the big button. A row is the same act on the same kind of thing, with no other act between.
//   const p = pressCounter(); await playEra({ …, onSend: p.send, onPart: p.part }); p.works
const kindOf = (target) => String(target ?? '').replace(/^(npc|zone|friend|enemy):.*$/, '$1').replace(/:.*$/, '');

export function pressCounter() {
  const works = {};
  let goal = 'start';
  let key = 'start';
  let last = null;
  const work = () => (works[key] ??= { presses: 0, taps: 0, row: 0, act: '', acts: {} });
  let row = 0;
  // The same task comes again on a later day: each is a work of its own ("#2").
  const seen = new Map();
  const nth = (zone) => {
    const list = seen.get(`${goal} ${zone.trial}`) ?? [];
    if (!list.includes(zone)) seen.set(`${goal} ${zone.trial}`, [...list, zone]);
    const n = seen.get(`${goal} ${zone.trial}`).indexOf(zone) + 1;
    return n > 1 ? `#${n}` : '';
  };
  return {
    works,
    part(p) {
      goal = p.goal ?? 'none';
    },
    send(cmd, session) {
      const open = session.state.entities.find((e) => e.zone?.rule === 'trial' && !e.zone.done)?.zone;
      const raid = session.state.entities.some((e) => e.raid && !e.raid.result);
      const now = raid ? `${goal} raid` : open ? `${goal} ${open.trial}${nth(open)}` : goal;
      if (now !== key) last = null;
      key = now;
      const w = work();
      if (cmd.type === 'tap') w.taps += 1;
      if (cmd.type !== 'hands' && !(cmd.type === 'hold' && cmd.on)) return;
      const a = session.action();
      const act = `${a?.act ?? 'none'} ${(session.buttonThing() ?? kindOf(a?.target)).replace(/-\d.*$/, '')}`;
      row = act === last ? row + 1 : 1;
      last = act;
      w.presses += 1;
      w.acts[act] = (w.acts[act] ?? 0) + 1;
      if (row > w.row) Object.assign(w, { row, act });
    },
  };
}

// The rows of a table: one line for each work with more than `least` presses.
export const pressLines = (works, least = 8) => Object.entries(works).filter(([, w]) => w.presses >= least)
  .map(([k, w]) => `${k.padEnd(24)} presses ${String(w.presses).padStart(3)}  taps ${String(w.taps).padStart(3)}  row ${String(w.row).padStart(2)} (${w.act})  ${Object.entries(w.acts).map(([a, n]) => `${a} ${n}`).join(', ')}`);

// One law for the hands (#206): a work of the story, or a job of a day after it, takes at most WORK_MOST
// presses when the child makes no mistake, and at most ROW_MOST times the same act on the same kind of
// thing in a row. A raid is not in the law: there, each count is a new question. The row of the drum of Xóm
// Ruộng is not in it too: at each beat the child decides, now or not yet, and a press at a wrong beat stops
// the dance.
export const WORK_MOST = 25;
export const ROW_MOST = 10;
// A job of a day can have some rounds, each with new numbers. For the child it is one job, so its rounds together
// take at most JOB_MOST presses (#209: each round of the ducks was fine, and the job had 52 presses).
export const JOB_MOST = 40;
const DRUM = 'drum hamlet';
export function boring(works) {
  const bad = Object.entries(works).filter(([k, w]) => !k.endsWith(' raid') && (w.presses > WORK_MOST || (w.row > ROW_MOST && w.act !== DRUM)))
    .map(([k, w]) => `${k}: ${w.presses} presses, ${w.row} times "${w.act}" in a row`);
  const jobs = {};
  for (const [k, w] of Object.entries(works)) if (!k.endsWith(' raid') && !w.acts[DRUM]) (jobs[k.replace(/#\d+$/, '')] ??= []).push(w.presses);
  for (const [k, n] of Object.entries(jobs)) if (n.length > 1 && n.reduce((a, b) => a + b) > JOB_MOST) bad.push(`${k}: ${n.join(' + ')} presses in one job`);
  return bad;
}
