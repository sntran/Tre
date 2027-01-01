// The night after the monkeys (#237): "Giờ ngủ thôi", and there is a bed. It is the room and the button of the first night
// (dream.js), with no dream: the night goes over the house, and the two wake up. No DOM.
import { createTable } from '../../works/table.js';
import { matWork } from '../../works/mat.js';
import { LIEU } from './host.js';
import { NIGHT, MORNING, ROOM, VIEW, toBed, getUp } from './dream.js';

export const SLEEP = 'ngu-lai';
const DARK = 24; // the hour of the middle of the night
const WAKE = 2.6; // seconds: the two are awake, and then they get up
export const LINE = 'lang.sleep.morning';

// sun(from, to, seconds, then): the sun of the story goes (src/stories/lang-lieu/index.js).
export function createSleep(ctx) {
  let run = null;
  const table = createTable(ctx, { id: SLEEP, ...ROOM, view: () => VIEW });
  function end() {
    table.close();
    ctx.clock(null);
    run = null;
  }
  function morning() {
    getUp(table);
    table.sound('win');
    table.say(LINE);
    table.after(WAKE, () => { const { done } = run; end(); done?.(); });
  }
  return matWork(table, {
    open({ done = null, sun }) {
      if (table.on()) return table.again();
      run = { done };
      ctx.clock(NIGHT * 60);
      table.open();
      toBed(table, () => sun(DARK, 2, () => sun(MORNING, 3, morning)));
      return true;
    },
    tick: (dt) => table.tick(dt),
    end(why) { if (why === 'away') table.stand(); else if (run) end(); },
    state: () => (run ? { key: table.step()?.key ?? null, sits: table.sits(), chosen: table.chosen(), helped: Boolean(table.step()?.helped) } : null),
  });
}
