// The works of the game that live in their own folders (#218): src/works/<id>/ has the rules, the lines, the help,
// the view, and the data of one work, and the session knows none of their names. No DOM, no WebGL.
//
// A folder has index.js with one function: create(ctx) -> work. The work is an object with these methods. Each one
// is optional but open:
//   arrive(o)       the things that the work puts in the world before the child comes (the cart on the road)
//   open(o)         the work starts; true when it did
//   active()        is the work open?
//   sits()          does the work have the child at its place now? Then the button and the finger are only of this work,
//                   as in a folk game
//   act(add, reach) the acts of the big button: add({ act, icon, target, at, rank, run }, reach), as for the
//                   other acts of the session
//   targets()       the things that a finger can touch or pull: [{ id, at: { x, y, z } (half blocks), r (half blocks) }]
//   touch(id, o)    the child touched a target; true when the work took it. o.at: the point under the finger, o.drop:
//                   where the finger let go after a pull ({ x, z }, half blocks)
//   hand()          what the hand of a child who knows does now, for the robots: { press } or { id, at, drop, chosen }
//   lights()        the light of the mat at night: [{ x, y, z, r (half blocks), clear (0 to 1), flat (0 to 1) }]
//   sky()           the sky of the work: { on (the stars, 0 to 1), turn, fall (a
//                   star that falls, 0 to 1, or null), rain (what one hears), drops (what one sees), flash (the slow
//                   light of a storm): 0 to 1 }, or null
//   sounds()        what sounds at the work (#222): { pot, fire (points, half blocks), tet (the music of Tết), tune (the
//                   name of a tune, src/core/music.js), hush (no music now, #225) }, or null
//   dream()         the world goes away, and the picture is a dream (#234): { k (how far, 0 to 1), cast(id) (is this figure in
//                   it?), sun, feet (half blocks: the middle of the sun, and the feet of the one who speaks, or null) }
//   marks()         the entities in the red circle of the help
//   glows()         the entities that glow with no circle: the only thing that there is to do now (#232)
//   takers(id)      what can take the thing that a finger pulls: [{ id, at, r, body (an entity, or null), high }]
//   place(p)        the place of the mat at a point (half blocks), for the tests: [u, v]
//   drag(from, to)  the finger pulls a target and is at a point now: { x, z } (half blocks), or null at the end
//   commit()        the child says "enough": the act that asks the person to look, or null
//   event(ev)       something happened in the world (a put, a take)
//   person()        the entity of the person who sits with the child; a touch on that person asks for the line again
//   help(by)        the child asks for help ('hand'), or needs it ('time'); true when the person helps
//   tick(dt)        one step of the world
//   view()          the points that the camera shows (half blocks), or null
//   covers(p)       is the point p (half blocks) on the mat? A touch on the ground beside it ends the sitting
//   frames()        does the view stay on the mat, also when the child does not sit there (the free play, #229)?
//   holds(id)       is this person at the mat of the work now? A touch on this person does not end the sitting (#229)
//   stay()          the child plays on in the yard after the end of the work: true when the work goes on by itself
//   seatLeft()      the place of the child at the mat while the child stands away from it (its star is there), or null
//   after(id)       another work is done, and this work opened it: true when this work goes on from there (#223)
//   festive()       is it Tết in the village now? Then no rain falls (#228)
//   full()          is the thing right now, so that the person comes at once (#236)?
//   end(why)        the end: 'done', 'away', or 'stop'
//   state()         where the work is now, for the tests and the robots; it changes nothing
//   save()          what a save keeps of the open work, or null; load(saved) brings it back
//
// ctx is what a work can use of the game: { world, env, hero, data, profile, emit, say, queue, ... } (see worksContext
// in src/core/session.js). A work never reads the session.
import { createCart } from './cart/index.js';
import { createGoi } from './goi-banh/index.js';
import { createNoi } from './noi-banh/index.js';
import { createCat } from './cat-banh/index.js';
import { createTet } from './tet/index.js';

export const FOLDERS = Object.freeze({ cart: createCart, 'goi-banh': createGoi, 'noi-banh': createNoi, 'cat-banh': createCat, tet: createTet });

export function createWorks(ctx, folders = FOLDERS) {
  // A work can open another one (Tết in the yard has three of them, #223). When that one is done, the work that opened
  // it goes on; else the session hears of it.
  const own = {
    ...ctx,
    open: (id, o) => Boolean(works.get(id)?.open(o)),
    end: (id, why = 'done') => works.get(id)?.end?.(why),
    done: (id) => { if (!list.some((w) => w.after?.(id))) ctx.done(id); },
    finish: (id, o) => ctx.done(id, o),
  };
  const works = new Map(Object.entries(folders).map(([id, create]) => [id, create(own)]));
  const list = [...works.values()];
  // The work that has the child comes first.
  const now = () => [...works].find(([, w]) => w.sits?.()) ?? [...works].find(([, w]) => w.active?.()) ?? null;
  return {
    has: (id) => works.has(id),
    of: (id) => works.get(id) ?? null,
    // The id of the open work, or null.
    active: () => now()?.[0] ?? null,
    sits: () => list.some((w) => w.sits?.()),
    frames: () => list.some((w) => w.sits?.() || w.frames?.()),
    state: (id) => works.get(id)?.state?.() ?? null,
    open: (id, o) => Boolean(works.get(id)?.open(o)),
    // The child stood up from a mat, and talks to the person who sits there: the child sits down again (#224).
    back: (person) => { const w = list.find((x) => x.seatLeft?.() && x.person?.() === person); return Boolean(w) && w.open() !== false; },
    arrive: (id, o) => works.get(id)?.arrive?.(o),
    act: (add, reach) => { for (const w of list) if (w.active?.()) w.act?.(add, reach); },
    targets: () => list.flatMap((w) => (w.active?.() ? w.targets?.() ?? [] : [])),
    touch: (id, o = {}) => list.some((w) => w.active?.() && Boolean(w.touch?.(id, o))),
    sky: () => list.find((w) => w.active?.() && w.sky)?.sky() ?? null,
    festive: () => list.some((w) => w.festive?.()),
    sounds: () => list.find((w) => w.active?.() && w.sounds)?.sounds() ?? null,
    dream: () => list.map((w) => w.dream?.()).find(Boolean) ?? null,
    lights: () => list.flatMap((w) => (w.active?.() ? w.lights?.() ?? [] : [])),
    marks: () => list.flatMap((w) => (w.sits?.() ? w.marks?.() ?? [] : [])),
    glows: () => list.flatMap((w) => (w.sits?.() ? w.glows?.() ?? [] : [])),
    hand: () => now()?.[1].hand?.() ?? null,
    takers: (id) => list.flatMap((w) => (w.sits?.() ? w.takers?.(id) ?? [] : [])),
    place: (id, p) => works.get(id)?.place?.(p) ?? null,
    drag: (from, to) => list.some((w) => w.sits?.() && Boolean(w.drag?.(from, to))),
    full: (id) => Boolean(works.get(id)?.full?.()),
    commit: (id) => works.get(id)?.commit?.() ?? null,
    event: (ev) => { for (const w of list) w.event?.(ev); },
    help: (by = 'hand') => Boolean(now()?.[1].help?.(by)),
    tick: (dt) => { for (const w of list) w.tick?.(dt); },
    view: () => now()?.[1].view?.() ?? null,
    person: () => now()?.[1].person?.() ?? null,
    holds: (id) => list.some((w) => w.active?.() && Boolean(w.holds?.(id))),
    // Does an entity belong to an open work?
    owns: (id) => [...works].some(([key, w]) => w.active?.() && String(id).startsWith(`${key}:`)),
    stay: (id) => Boolean(works.get(id)?.stay?.()),
    seatLeft: () => { for (const w of list) { const p = w.active?.() && !w.sits?.() ? w.seatLeft?.() : null; if (p) return p; } return null; },
    covers: (p) => Boolean(now()?.[1].covers?.(p) ?? true),
    end: (id, why = 'done') => works.get(id)?.end?.(why),
    save: () => Object.fromEntries([...works].map(([id, w]) => [id, w.save?.() ?? null]).filter(([, s]) => s !== null)),
    load: (saved) => { for (const [id, s] of Object.entries(saved ?? {})) works.get(id)?.load?.(s); },
  };
}
