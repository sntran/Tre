// Where the hero stands at a person (#234: children stood in a brother, in a table, and in bà): one step before the
// person, and in the picture beside the person, so that no body covers another one. Pure logic, no WebGL.
// Units: half blocks. az: the angle of the view around the up axis.
import { VIEW } from './view.js';

const WIDE = 2.6; // a body on the screen
const TALL = 4.4;
const FLAT = Math.sin(VIEW.elevation); // how much shorter a step to the camera is on the screen

// The part of the body at a that the body at b covers in the picture (or the other way), from 0 to 1.
export function covered(a, b, az) {
  const [x, z] = [a.x - b.x, a.z - b.z];
  const u = Math.abs(x * Math.cos(az) - z * Math.sin(az));
  const v = Math.abs(x * Math.sin(az) + z * Math.cos(az)) * FLAT;
  return Math.max(0, 1 - u / WIDE) * Math.max(0, 1 - v / TALL);
}

// How good a place is for the hero (less is better): the steps to it, and the bodies that cover each other there.
// person: the one whom the hero meets; others: the other bodies near it; steps: map cells.
const PERSON = 9; // so many steps more are better than a place in the person
const OTHER = 5;
export function costOf(at, { person, others = [], steps, az }) {
  return steps + PERSON * covered(at, person, az) + OTHER * Math.min(1.5, others.reduce((a, o) => a + covered(at, o, az), 0));
}
