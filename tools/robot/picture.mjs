// The picture is the judge (#231): the things that a work counts lie where the work says. Five grains lay on the mat
// while the state had them in their rows, and each robot said "done", because each robot read only the state.
//   const eye = pictureEye(); eye.look(session) at each step; eye.wrong is the list of what stayed wrong.
// A work says in its state where its things lie (lies: [{ id, u, v, look }]) and what is not there any more (gone: [id]).
// The places are on the mat (src/works/table.js). A thing that flies has some time to come down.
import { getEntity } from '../../src/core/world/state.js';
import { STEP } from '../../src/core/story.js';
import { PLACES as RICE, rowV } from '../../src/stories/lang-lieu/chon-gao/data.js';

const NEAR = 0.3; // half blocks from the place
const LATE = 1.5; // seconds: each flight is over
const EVERY = 5; // steps between two looks
const HALF = Math.SQRT1_2;

// The place of an entity on the mat, from a thing of the work that never moves: { id, at: [u, v] }.
function placeOf(s, e, from) {
  const o = getEntity(s.state, from.id)?.position;
  if (!o || !e?.position) return null;
  const a = Math.round((s.viewAngle() - Math.PI / 4) / (Math.PI / 2)) * (Math.PI / 2);
  const [dx, dz] = [e.position.x - o.x, e.position.z - o.z];
  const [x, z] = [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)];
  return [from.at[0] + (x - z) * HALF, from.at[1] + (x + z) * HALF];
}
// The choice of the rice: the grains that one can count in each row, and the ones that are still loose.
function rice(s, st) {
  const out = [];
  const from = { id: 'chon-gao:cloth0', at: [RICE.row + 4.5 * RICE.cell, rowV(st.rows.length, 0)] };
  const grains = s.state.entities.filter((e) => /^tet:hat:/.test(e.look ?? '') && !e.hidden).map((e) => ({ id: e.id, at: placeOf(s, e, from) })).filter((g) => g.at);
  for (const [i, n] of st.rows.entries()) {
    const v = rowV(st.rows.length, i);
    for (let k = 0; k < 10; k++) {
      const u = RICE.row + k * RICE.cell;
      const there = grains.some((g) => Math.abs(g.at[1] - v) < NEAR && Math.abs(g.at[0] - u) < NEAR);
      if (there !== k < n) out.push(`row ${i}, cell ${k}: ${there ? 'a grain that nobody counted' : 'no grain'}`);
    }
  }
  const sorted = st.rows.length === 4 ? st.rows[0] + st.rows[1] : st.rows[0];
  const loose = grains.filter((g) => /:h\d/.test(g.id) && g.at[1] > rowV(st.rows.length, st.rows.length - 1) + 1.2).length;
  if (st.key === 'sort' && loose !== 10 - sorted) out.push(`${loose} loose grains, and the work counts ${10 - sorted}`);
  return out;
}
// What is wrong in the picture now.
export function wrongNow(s, work) {
  const st = s.workState(work);
  if (!st) return [];
  if (work === 'chon-gao') return rice(s, st);
  const out = [];
  for (const t of st.lies ?? []) {
    const e = getEntity(s.state, `${work}:${t.id}`);
    if (!e || e.hidden) { out.push(`${t.id}: not in the picture`); continue; }
    const p = s.workPlace(work, e.position);
    if (Math.hypot(p[0] - t.u, p[1] - t.v) > NEAR) out.push(`${t.id}: at ${p.map((k) => k.toFixed(1))} and not at ${[t.u, t.v].map((k) => k.toFixed(1))}`);
    if (t.look && e.look !== t.look) out.push(`${t.id}: looks like ${e.look} and not like ${t.look}`);
  }
  for (const id of st.gone ?? []) if (getEntity(s.state, `${work}:${id}`)) out.push(`${id}: the work took it, and it still lies there`);
  return out;
}
export function pictureEye(works) {
  const since = new Map(); // what is wrong -> seconds
  const eye = { wrong: [], looks: 0 };
  eye.look = (s) => {
    if (s.state.tick % EVERY) return;
    const now = new Set();
    for (const w of works) {
      if (!s.workState(w)?.sits) continue;
      eye.looks += 1;
      for (const x of wrongNow(s, w)) now.add(`${w}: ${x}`);
    }
    for (const k of [...since.keys()]) if (!now.has(k)) since.delete(k);
    for (const k of now) {
      const t = (since.get(k) ?? 0) + EVERY * STEP;
      since.set(k, t);
      if (t >= LATE && !eye.wrong.includes(k)) eye.wrong.push(k);
    }
  };
  return eye;
}
