// The law of the asked touch (#208): when a line in the box asks the child to touch a thing, one touch on
// that thing closes the line. The child of the whole era (tests/era.js) touches it at once, as the four
// children did ("He said touch, I touch, touch, touch, and nothing! Why?").
// tests/touch208.test.js keeps the lists whole: each line that asks for a touch has its things in its data.
import { readFileSync } from 'node:fs';
import { tapTarget, sessionScreen, viewCamera, LIFT } from '../../src/world/hit.js';
import { getEntity } from '../../src/core/world/state.js';

const vi = JSON.parse(readFileSync(new URL('../../i18n/vi.json', import.meta.url), 'utf8'));
// The words that ask for a touch, in the two languages.
export const ASKS = { vi: /chạm vào|\bchọn\b/i, en: /\b(tap|touch)\b/i };
// Lines with "chọn" that praise, and ask for nothing.
export const PRAISE = ['dlg.healer.trial.done.n1', 'dlg.healer.trial.done.doses', 'dlg.healer.trial.done.fraction'];
// A line about a later touch ("Xong thì cháu chạm vào bà", "Khi lính giơ đuốc, cháu chạm vào cổng").
export const LATER = /^(Xong|Đủ|Khi) |\. (Xong|Đủ|Khi) /;

// The lines that are not in the data of a talk. world: a line in a bubble, while the world goes on, so
// that a touch acts at once. box: a line in the box; the session gives its things (say in
// src/core/session.js). page: a line on a page or a sheet of its own, where the things to touch are.
export const TOUCH = {
  'calling.row': 'box',
  'raid.tool.gate': 'box',
  'raid.tool.gate.s1': 'box',
  'raid.tool.helpers': 'box',
  'raid.tool.nghe': 'box',
  'raid.tool.nghe.s1': 'box',
  'horse.step.bellows': 'world',
  'horse.step.bellows.word': 'world',
  'raid.bamboo.again': 'world',
  'raid.gate.burn': 'world',
  'event.duck.all': 'world',
  'smith.guess.ask': 'world',
  'mentor.woodcutter.erase': 'world',
  'woodcutter.tap': 'world',
  'scholar.desk.tap': 'world',
  'mentor.fisher.tight': 'world',
  'mentor.healer.give': 'world',
  'mentor.healer.next': 'world',
  'mentor.nghe.bridge.guess': 'world',
  'riddle.how.animal': 'world',
  'riddle.how.tree': 'world',
  'riddle.how.thing': 'world',
  'puzzle.ferry.how': 'world',
  'hint.shape.sides': 'page',
  'practice.read': 'page',
  'practice.mixed': 'page',
  'prob.cards': 'page',
  'hint.cards.add': 'page',
  'calling.title': 'page',
  'calling.note': 'page',
  'calling.choose': 'page',
  'ui.help.star': 'page',
  'ui.help.tap': 'page',
};

// Does this line of the box ask for a touch?
export const asksTouch = (key) => ASKS.vi.test(vi[key] ?? '') && !PRAISE.includes(key);

// A tap of a finger on a thing that the box names: the command, or null when no thing takes the finger.
// ids: the things of the last event "names"; marks: the line is about the stars and the ground.
export function touchOf(session, ids, { marks = false, az = Math.PI / 4 } = {}) {
  const hero = getEntity(session.state, 'hero');
  const list = marks ? [hero] : ids.map((id) => getEntity(session.state, id)).filter((e) => e?.position);
  for (const e of list) {
    const r = e.zone?.rect;
    const at = r ? { x: (r.x0 + r.x1) / 4, y: (e.zone.y ?? e.position.y ?? 0) / 2, z: (r.z0 + r.z1) / 4 } : { x: e.position.x / 2, y: (e.position.y ?? 0) / 2, z: e.position.z / 2 };
    const cam = viewCamera({ focus: { ...at, y: at.y + LIFT }, az, width: 390, height: 844 });
    const w = sessionScreen(session, cam);
    // The finger comes down a little over the foot of the thing, and then around it.
    for (const [dx, dy, dz] of [[0, 0.5, 0], [0, 0.1, 0], [0, 1.2, 0], [0.5, 0.1, 0], [-0.5, 0.1, 0], [0, 0.1, 0.5], [0, 0.1, -0.5], [1.5, 0, 1.5]]) {
      const target = tapTarget(cam.project(at.x + dx, at.y + dy, at.z + dz), w);
      if (target && session.touches(target)) return target.pet ? { type: 'pet', id: target.pet } : { type: 'tap', target };
    }
  }
  return null;
}
