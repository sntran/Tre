// The stars of the story (#174): the quest markers of the view, as world points { x, y (map cells),
// h (height), who, thing, key, main, rest, target }. The view (src/ui/village.js) draws them, and the
// robot child (tools/robot/) taps them, so that both use the same stars. In a practice of a whole
// place, the star of a task is over the person of each station (#37).
// ctx: { data, profile, state, session, mapData, groundY(x, y), top(id) (the top of a figure, or
// null), objectTop(id, o) (the top of a thing of the map, or null) }.
import { getEntity, query } from './world/state.js';
import { liveTargets, placeMark, starOf } from './quests.js';
import { goalOfNow } from './daywork.js';
import { questMark } from './clues.js';
import { conditionState } from './game.js';
import { sideMarks } from '../world/marks.js';

// A side thing (a riddle) has its own small sign, the face or the picture of it, with no star and no arrow
// (#207: Su of K tapped the star of a riddle at Trâu Sơn, and Nghé galloped back through the whole land).
// It shows only when the child is near, not while the share goes on, and not from the raid at Trâu Sơn to
// the title: there, the story is the only way.
export const SIGN_FAR = 40; // map cells
export function lastPart(goal) {
  const q = goal?.quest?.id;
  return (q === 'defend' && goal.step?.id === 'boss') || q === 'farewell' || q === 'exam';
}
export function sideSigns({ data, profile, state, session }) {
  if (session.stations().length || session.practice || session.mentorTask) return [];
  if (query(state, 'zone').some((z) => z.id === 'zone:trial-share' && !z.zone.done)) return [];
  if (lastPart(goalOfNow(data, conditionState(profile)))) return [];
  const h = getEntity(state, 'hero').position;
  return sideMarks(state.entities).filter((m) => Math.hypot(m.x - h.x / 2, m.y - h.z / 2) < SIGN_FAR);
}

// While a story waits for the child beside the jobs of the day (#233: "There are three faces. Who first?"), its face is
// large, and each other one is small until the child is near.
const SMALL_FAR = 14; // map cells
const calls = (goal, i, m, h) => (!goal.quest.beside ? {} : i === 0 ? { big: true } : Math.hypot(m.x - h.x / 2, m.y - h.z / 2) > SMALL_FAR ? { small: true } : {});

const LEAD_FAR = 90; // half blocks: from the woodcutter to the clump, and a little more

export function storyStars({ data, profile, state, session, mapData, groundY, top, objectTop = () => null }) {
  const persons = () => session.persons();
  const hero = () => getEntity(state, 'hero');
  // A thing with no height (the bed of the seed rice) has no top: its star stands over its place (#236: the star had no
  // place, and the arrow lay under the picture of the child).
  const figureTop = (id) => { const y = top(id); return Number.isFinite(y) ? y : null; };

  // The plots of the planter that are out of the view (#209).
  const plot = session.farPlot?.();
  if (plot) return [{ x: plot.x, y: plot.y, h: groundY(plot.x, plot.y) + 3, who: null, thing: 'bundle-10', key: 'star.go.to', name: 'star.thing.plot', main: true }];

  // The mat that the child left: its star leads back to it. In a practice it is the only star; in the village it shows
  // while the child is not far (SIGN_FAR), and then the stars of the story come back.
  const seat = session.seatLeft?.();
  if (seat && (session.practice || Math.hypot(seat.x - hero().position.x / 2, seat.y - hero().position.z / 2) <= SIGN_FAR)) {
    return [{ x: seat.x, y: seat.y, h: groundY(seat.x, seat.y) + 3, who: null, thing: 'banh-chung-cake', key: 'star.go.to', name: 'star.thing.cakes', main: true }];
  }

  // While the child sits at a mat, the mat is the step: a star over a person would call the child away from it (#224).
  if (!session.practice && session.workSits?.()) return [];

  const stationIds = session.stations();
  if (stationIds.length) {
    return persons().filter((p) => p.kind === 'npc' && stationIds.includes(p.ref)).map((p) => ({ p, top: figureTop(p.entity) }))
      .filter((m) => m.top !== null).map(({ p, top }) => ({ x: p.x, y: p.y, h: top, id: p.entity, who: p.ref, key: 'star.go.person', main: false }));
  }
  // A practice has no star of the story (#51): the work of the practice has its own outlines.
  if (session.practice) return [];
  const goal = goalOfNow(data, conditionState(profile));
  if (!goal) return [];
  // A path of a story: the star stands at its next turn, so that the arrow goes along the path (#237).
  const turn = session.ahead?.();
  if (turn) return [{ x: turn.x, y: turn.y, h: groundY(turn.x, turn.y) + 3, who: goal.step.target ?? null, thing: null, key: 'star.go.person', main: true, target: 'path' }];
  const stepGoal = goal.step;
  const out = [];
  const flags = profile.flags;
  // The targets that are there now (#50): not a done one, and not the enemies of a won or a
  // lost raid (they come back at the next dawn).
  const raidOf = (id) => mapData.encounters.find((e) => e.id === id)?.raid ?? null;
  // With the sacks of the rest in the hands, the star is on the person who takes them, and the
  // next raid has no star until the child gives them (#141).
  // While the share after a raid goes on, no star of the story (#151: three things at once).
  const share = getEntity(state, 'zone:trial-share');
  if (share && !share.zone.done) return [];
  const gift = session.giftTo();
  // When every target waits for the dawn (a lost raid), or at night before a raid, the star is on
  // the place of rest, with the picture of a mat (#155: "I looked everywhere, there is none!").
  // A work that leads the child to its place goes first at dusk too, while the child is not far from
  // the place (#9: the woodcutter said "Em theo anh ra bụi tre nhé.", and no star showed).
  const clump = session.workLead?.() ? getEntity(state, 'zone:trial-staffs')?.zone.clump : null;
  const leads = clump && Math.hypot(clump.x - hero().position.x, clump.z - hero().position.z) < LEAD_FAR;
  const rest = gift || leads ? null : session.restNow();
  if (rest) {
    const spot = session.restSpot();
    return [{ x: spot.x, y: spot.y, h: groundY(spot.x, spot.y) + 3, who: null, thing: 'mat', key: session.restLine(), main: true, rest: true }];
  }
  // A person of a small event who waits for the child: the star is over that person until the work is
  // done, because no other trial starts before (#197). It does not go back to the story on the way (a
  // child went to the carter and back to the village again and again), or at the work (#203: the star
  // showed the smith, who sent the child back to the farmer, again and again).
  const waits = gift ? null : session.waitingEvent?.();
  if (waits) {
    const p = waits.entity.position;
    return [{ x: p.x / 2, y: p.z / 2, h: figureTop(waits.entity.id) ?? p.y + 4, id: waits.entity.id, who: waits.ref, key: 'star.go.person', main: true }];
  }
  // A work that leads the child to its place keeps the star of that place wherever the child is (#197:
  // "Em theo anh ra bụi tre nhé.", and the big star was over the teacher).
  const list = gift ? [{ npc: gift }] : session.workLead?.() ? [{ trial: 'staffs' }] : liveTargets(stepGoal, flags, { raidOf, raids: data.raids?.raids ?? {}, minutes: state.clock.minutes });
  const here = persons();
  // A person of the quest away from the live chunks: the marker is at the place of the person on
  // the map (the arrow at the edge of the screen shows the way).
  const away = (kind, id) => {
    const item = (kind === 'npc' ? mapData.npcs : mapData.encounters).find((x) => x.id === id);
    if (item) out.push({ x: item.x, y: item.y, h: groundY(item.x, item.y) + 3 });
  };
  for (const [i, tg] of list.entries()) {
    // The face and the line of the star, and the bigger star of the next step (#62).
    const face = starOf(tg, i, data.trials?.trials ?? [], { raids: data.raids, raidOf });
    const from = out.length;
    // The farmer of the hamlet who takes the rest of the share, by the mats (#151).
    const taker = tg.npc ? here.find((x) => x.kind === 'rest' && x.ref === tg.npc) : null;
    if (taker) {
      const top = figureTop(taker.entity);
      if (top !== null) out.push({ x: taker.x, y: taker.y, h: top });
      continue;
    }
    for (const kind of ['npc', 'encounter']) {
      if (!tg[kind]) continue;
      // The star of a raid is on the place where the child stands (the wall, the crossroads), and
      // the enemies are in the field (#150: "a man in a black helmet with a gold star!").
      const wall = kind === 'encounter' ? data.raids?.raids?.[raidOf(tg[kind])]?.wall : null;
      if (wall) {
        out.push({ x: wall[0], y: wall[1], h: groundY(wall[0], wall[1]) + 3 });
        continue;
      }
      const p = here.find((x) => x.kind === kind && x.ref === tg[kind]);
      const top = p ? figureTop(p.entity) : null;
      if (top !== null) out.push({ x: p.x, y: p.y, h: top });
      else if (!p) away(kind, tg[kind]);
    }
    // A person who comes for a job of the day (#205): the farmer of the ducks, a child, a traveler. Out
    // of the live chunks, the star is on the place where the person waits.
    if (tg.entity) {
      const e = getEntity(state, tg.entity);
      const work = session.puzzles?.placeOfJob(tg.entity) ?? null;
      if (work) out.push({ ...work, h: groundY(work.x, work.y) + 3 });
      else if (e?.position && !e.hidden) out.push({ x: e.position.x / 2, y: e.position.z / 2, h: figureTop(tg.entity) ?? e.position.y + 4, id: tg.entity });
      else {
        const spot = session.jobSpot(tg.entity);
        if (spot) out.push({ x: spot.x, y: spot.y, h: groundY(spot.x, spot.y) + 3 });
      }
    }
    // The place of a trial that is open (the bamboo clump of the staffs, #56): after the talk
    // that opens it, the star is on the work, not on the person.
    if (tg.trial) {
      const z = getEntity(state, `zone:trial-${tg.trial}`);
      if (z && !z.zone.done) out.push({ x: z.position.x / 2, y: z.position.z / 2, h: groundY(z.position.x / 2, z.position.z / 2) + 3, work: true });
    }
    if (tg.object) {
      const o = mapData.layers.objects.find((x) => x.id === tg.object);
      if (o) out.push({ x: o.x + o.w / 2, y: o.y + o.h / 2, h: (objectTop(tg.object, o) ?? groundY(o.x, o.y) + 2) + 0.8 });
    }
    for (let k = from; k < out.length; k++) Object.assign(out[k], face, calls(goal, i, out[k], hero().position));
  }
  if (!gift && stepGoal.place && (stepGoal.place.map ?? mapData.id) === mapData.id) out.push({ ...placeMark(stepGoal.place), h: groundY(stepGoal.place.x, stepGoal.place.y) + 3 });
  // A place that the hero did not find yet (Trâu Sơn, #27): the mark shows only the way.
  if (!data.clues || !data.world?.at) return out;
  const h = hero().position;
  // Before the find, the star is at the next person of the way, then at the end of the road (#142).
  const spotOf = (id) => {
    const e = getEntity(state, `way:${id}`);
    return e ? { x: e.position.x / 2, y: e.position.z / 2 } : null;
  };
  return out.map((m) => questMark(data.clues, data.world.at, flags, m, { x: h.x / 2, y: h.z / 2 }, spotOf));
}
