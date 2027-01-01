// The data of the cart: its lines, and the way that it rolls. When it comes, its levels, and its other lines are in
// data/world/events.json, with the other events of the days.
export const LINES = Object.freeze({ put: 'event.cart.put', done: 'event.cart.done' });
export const ROLL = Object.freeze({
  far: 20, // half blocks
  time: 4.5, // seconds
  wave: 2.4, // seconds from the start: the man turns to the child and waves
});
