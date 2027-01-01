import { getEntity } from '../src/core/world/state.js';
import { village, flagsTo } from './lang-child.js';
for (const [hour, last] of [[16.9,'back'],[16.5,'seed'],[17.5,'seed'],[10,'seed']]) {
const g = village({ grade: 0, n: 4, clock: 4 * 1440 + hour * 60, flags: { ...flagsTo(last) }, at: ['phu-dong', 12, 29] });
const e = getEntity(g.s.state, 'npc:grandma');
console.log(hour, last, JSON.stringify(e.schedule.plan));
for (let i=0;i<8;i++){ if (g.box) g.read(); g.run(6); console.log((g.s.state.clock.minutes%1440/60).toFixed(2), e.position.x.toFixed(1), e.position.z.toFixed(1), e.schedule.waits, g.s.state.tick, e.schedule.hold, JSON.stringify(e.steer.goal), g.s.restNow()?.raid ?? g.s.restNow(), JSON.stringify(e.schedule.scene), e.hidden, g.box?.textKey, JSON.stringify(getEntity(g.s.state,'hero').position)); }
}
