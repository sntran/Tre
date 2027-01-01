// The part of a work that each work at one mat has in common (#225): the button, the finger, the lights, and the help all
// go to its table (src/works/table.js). A work gives its own open, tick, and state, and what is different. No DOM.
export const matWork = (table, own = {}) => ({
  person: () => table.person(),
  active: () => table.on(),
  sits: () => table.sits(),
  act: (add, reach) => table.act(add, reach),
  targets: () => table.targets(),
  marks: () => table.marks(),
  glows: () => table.glows(),
  lights: () => table.lights(),
  touch: (id, o) => table.touch(id, o),
  drag: (from, to) => table.drag(from, to),
  takers: (id) => table.takers(id),
  place: (p) => table.place(p),
  hand: () => table.hand(),
  help: () => table.wave(),
  tick: (dt) => table.tick(dt),
  view: () => table.view(),
  covers: (p) => table.covers(p),
  holds: (id) => table.holds(id),
  seatLeft: () => table.seatLeft(),
  ...own,
});
