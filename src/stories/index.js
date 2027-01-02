// The stories of the game (#224): each one has its own folder, as a work has (src/works/): src/stories/<id>/ has the
// steps, the flags, the people, the lines, the scenes, and the works of one story, and the session knows none of their
// names. The stories are in their order: the days of the village start when the first one is over. No DOM, no WebGL.
//
// A folder has index.js with one object, the story. Each part is optional but id and create:
//   id              the name of the folder
//   over(flags)     is the story over?
//   on(flags)       is the child in the story now? Then the evenings are for it, and bà has no riddle
//   mend(profile)   a save from an older game becomes a save of this one
//   people          { <id>: a person as in data/npcs.json }; for a person who is there already: `when` is one more time
//                   when the person is on the map, and the rules of `talk` come first
//   places          [{ map, id, x, y, face }]: where the people of the story stand (cells of the frame of a place)
//   quests          the steps, as in data/quests.json
//   dialogues       the talks, as in data/dialogue/
//   parent          { practice, quests }: the story as one line of the parent page (src/core/storylines.js): the ids of
//                   its works in data/world/practice.json, and of its steps when they are in data/quests.json
//   mats            [{ frame, at, bed }]: the places of the mats, where no grass grows; bed: no seedlings of a paddy grow
//                   so far from it (cells); when: only then is the place there
//   works           { <id>: create }: the works of the story, as in src/works/index.js
//   create(ctx)     the story while the game goes on. ctx is what a work can use, and more (storyContext in
//                   src/core/session.js). It gives an object with these methods; each one is optional:
//     drum()        the drum of the village hall calls now: { flag, key (the line), person (who came), wait }, or null
//     title()       the title from the king comes now: the flag that the end of the scene sets, or null
//     ending()      is this one of the great moments? Then the rest of the day waits for its end
//     waits()       does the story show something for a moment? Then no talk and no act of the button starts
//     skyGoes()     does the story take the sun through an evening or a night now? Then nobody sleeps
//     afoot()       does the child go on foot now? Then nobody gets on Nghé
//     ahead()       the next turn of a path of the story: { x, y (cells), rest (the points to its end) }: the star stands
//                   there, and a touch on it goes to the end of the path
//     goes(p)       the child touches the ground at p (half blocks): true when a boat of the story takes the child there
//     view()        the points that the screen shows while the story moves the child (a boat on the sea), or null
//     sunset()      how much of the evening gold lies over the picture (0 to 1)
//     lights()      the lights of its things: { x, z, r, clear, flat }, as of a work
//     tet(why)      does the story come to its own evening of Tết at bà? Then she asks for no other one. why: what her
//                   invitation is for (src/core/tet.js)
//     supper(done)  the story has the evening of this day at the mat of bà: true when it takes it. done(): the night
//     talk(id)      a person of the map wants to talk: { dialogue }, or null
//     open(cmd)     a choice of a talk ({ open: 'story', ... }); true when the story took it
//     event(ev)     something happened
//     tick(dt)      one step of the world
//     act(add)      acts of the big button, as in a work
import { giong } from './giong/index.js';
import { langLieu } from './lang-lieu/index.js';
import { maiAnTiem } from './mai-an-tiem/index.js';

export const STORIES = Object.freeze([giong, langLieu, maiAnTiem]);

// The days of the village start when the first story is over.
export const daysOpen = (flags = {}) => STORIES[0].over(flags);

// Is the child in a story that takes the evenings?
export const storyOn = (flags = {}) => STORIES.some((s) => Boolean(s.on?.(flags)));

// Put the people, the steps, and the talks of the stories into the data of the game, before the world is made.
export function joinStories(data, stories = STORIES) {
  for (const s of stories) {
    for (const [id, p] of Object.entries(s.people ?? {})) {
      const old = data.npcs.npcs[id];
      if (!old) data.npcs.npcs[id] = structuredClone(p);
      else {
        // A person with no condition is always there.
        if (old.when && p.when) old.when = { any: [old.when, p.when] };
        old.talk = [...p.talk ?? [], ...old.talk ?? []];
      }
    }
    for (const { map, ...at } of s.places ?? []) {
      const def = data.maps.get(map);
      if (def) (def.npcs ??= []).push({ ...at });
    }
    data.quests?.quests.push(...structuredClone(s.quests ?? []));
  }
  return data;
}
export const storyTalks = (stories = STORIES) => stories.flatMap((s) => s.dialogues ?? []);
export const storyMats = (stories = STORIES) => stories.flatMap((s) => s.mats ?? []);
export const storyWorks = (stories = STORIES) => Object.assign({}, ...stories.map((s) => s.works ?? {}));

export function createStories(ctx, stories = STORIES) {
  const list = stories.map((s) => ({ id: s.id, ...s.create?.(ctx) }));
  const first = (name, ...args) => { for (const s of list) { const v = s[name]?.(...args); if (v) return v; } return null; };
  return {
    drum: () => first('drum'),
    title: () => first('title'),
    ending: () => Boolean(first('ending')),
    waits: () => Boolean(first('waits')),
    afoot: () => Boolean(first('afoot')),
    skyGoes: () => Boolean(first('skyGoes')),
    ahead: () => first('ahead'),
    goes: (p) => Boolean(first('goes', p)),
    view: () => first('view'),
    sunset: () => first('sunset') ?? 0,
    lights: () => list.flatMap((s) => s.lights?.() ?? []),
    tet: (why) => Boolean(first('tet', why)),
    supper: (done) => Boolean(first('supper', done)),
    talk: (id) => first('talk', id),
    open: (cmd) => Boolean(first('open', cmd)),
    event: (ev) => { for (const s of list) s.event?.(ev); },
    tick: (dt) => { for (const s of list) s.tick?.(dt); },
    act: (add, reach) => { for (const s of list) s.act?.(add, reach); },
  };
}
