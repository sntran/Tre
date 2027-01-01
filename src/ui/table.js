// The table of a task (src/core/table.js) as a picture with things that follow the finger. A pull puts a thing on a place, and a
// touch sends it on its way.
import { C } from '../render/palette.js';
import { TABLE, layout, put, spotAt, thingAt, wayOf } from '../core/table.js';

const NS = 'http://www.w3.org/2000/svg';
const INK = C.ink;
const PULL = 6; // units of the table: a longer way of the finger is a pull

const rect = (w, h, fill, extra = '') => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="${fill}" stroke="${INK}" stroke-width="1.6" ${extra}/>`;
const stick = (x, w, h, fill) => `<rect x="${x - w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="2" fill="${fill}" stroke="${INK}" stroke-width="1.2"/>`;
const DRAW = {
  fruit: (q) => `<circle r="${q.w / 2 - 1}" fill="${C.vermilion}" stroke="${INK}" stroke-width="1.6"/><path d="M0 ${-q.h / 2 + 2} q5 -5 8 -2" fill="none" stroke="${C.green}" stroke-width="2.4"/>`,
  stick: (q) => stick(0, 7 * q.k, q.h - 2, C.yellow),
  // Ten sticks with a band.
  bundle: (q) => [0, 1, 2, 3, 4].map((i) => stick((i - 2) * 5.4 * q.k, 5.6 * q.k, q.h - 2, C.yellow)).join('') + `<rect x="${-q.w / 2}" y="-4" width="${q.w}" height="8" fill="${C.vermilion}" stroke="${INK}" stroke-width="1.2"/>`,
  slice: (q) => stick(0, 8 * q.k, q.h - 2, C.greenPale),
  // A whole tube with the marks of its ten slices.
  tube: (q) => rect(q.w - 3, q.h - 2, C.greenPale, 'rx="3"') + Array.from({ length: 9 }, (_, i) => `<line x1="${-q.w / 2 + 2}" x2="${q.w / 2 - 2}" y1="${-q.h / 2 + 1 + ((i + 1) * (q.h - 2)) / 10}" y2="${-q.h / 2 + 1 + ((i + 1) * (q.h - 2)) / 10}" stroke="${INK}" stroke-width="0.8"/>`).join(''),
  piece: (q, t) => rect(q.w, q.h, t.row ? C.yellow : C.greenPale, 'rx="3"'),
};
function ground(s) {
  if (s.marks) {
    const line = (i) => `<line x1="${s.x + (i * s.w) / s.marks}" x2="${s.x + (i * s.w) / s.marks}" y1="${s.y}" y2="${s.y + s.h}" stroke="${INK}" stroke-width="1.2"/>`;
    return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${C.diep}" stroke="${INK}" stroke-width="2"/>${Array.from({ length: s.marks - 1 }, (_, i) => line(i + 1)).join('')}${s.wholes === 2 ? `<line x1="${s.x + s.w / 2}" x2="${s.x + s.w / 2}" y1="${s.y - 8}" y2="${s.y + s.h + 8}" stroke="${INK}" stroke-width="3.5"/>` : ''}`;
  }
  if (s.plate) return `<ellipse cx="${s.x + s.w / 2}" cy="${s.y + s.h / 2}" rx="${s.w / 2}" ry="${s.h / 2}" fill="${C.diep}" stroke="${C.indigo}" stroke-width="2.4"/>`;
  return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="5" fill="${s.pile ? C.paperDeep : C.riceGreen}" stroke="${INK}" stroke-width="${s.pile ? 1.2 : 2}" ${s.pile ? 'stroke-dasharray="5 4"' : ''}/>`;
}

// table: from tableOf. onMove: after each thing that changed its place. Return the SVG element; its table is el.table.
export function renderTable(table, { onMove = () => {} } = {}) {
  const el = document.createElementNS(NS, 'svg');
  el.setAttribute('viewBox', `0 0 ${TABLE.w} ${TABLE.h}`);
  el.setAttribute('class', 'task-table');
  el.table = table;
  let pull = null; // { id, x0, y0, x, y, far }
  const draw = () => {
    const at = layout(table);
    const held = pull?.far ? pull.id : null;
    const list = [...table.things].sort((a, b) => (a.id === held) - (b.id === held));
    el.innerHTML = table.spots.map(ground).join('') + list.map((t) => {
      const q = at[t.id];
      const p = t.id === held ? pull : q;
      return `<g data-thing="${t.id}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})">${DRAW[t.kind](q, t)}</g>`;
    }).join('');
  };
  const point = (e) => {
    const r = el.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * TABLE.w) / r.width, y: ((e.clientY - r.top) * TABLE.h) / r.height };
  };
  el.addEventListener('pointerdown', (e) => {
    const p = point(e);
    const id = thingAt(table, p.x, p.y);
    if (!id) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    pull = { id, x0: p.x, y0: p.y, ...p, far: false };
  });
  el.addEventListener('pointermove', (e) => {
    if (!pull) return;
    Object.assign(pull, point(e));
    if (Math.hypot(pull.x - pull.x0, pull.y - pull.y0) > PULL) pull.far = true;
    if (pull.far) draw();
  });
  const end = (e) => {
    if (!pull) return;
    const { id, far } = pull;
    const to = e.type !== 'pointerup' ? null : far ? spotAt(table, pull.x, pull.y)?.id : wayOf(table, id);
    pull = null;
    if (to && put(table, id, to)) onMove();
    draw();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  draw();
  return el;
}
