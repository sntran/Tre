// The parts of a figure (src/world/figures.js and src/world/fine.js). Pure data, no WebGL. A part:
// { name, size: [w, h, d], color, at: [x, y, z], parent, pivotTop, mark }. `at` is the place of the
// part in its parent. A part with pivotTop hangs from its top (legs, arms), so a rotation swings it.
// A mark is a flat mark with no ink outline (eyes, a mouth, a dot). noInk: a part with no ink
// outline that is not flat (the small nose of a grown-up). hang: a kind of src/world/sway.js for a part that moves with the
// walk and the wind (hair, cloth, a tail); it turns about its top (pivotTop) or, for a part that
// stands up (a topknot, the tail of a rooster), about its bottom (pivotBottom).

// Three more words, for the things that have no straight corners (#228): turn: the part turns about the up axis (radians);
// tri: the part is a slice with three corners, [[x, z], [x, z], [x, z]] from the middle of the part (size is the box
// around it), with no ink outline of its own.
export const P = (name, size, color, at, extra = {}) => ({ name, size, color, at, parent: extra.parent ?? 'body', pivotTop: Boolean(extra.pivotTop), pivotBottom: Boolean(extra.pivotBottom), mark: Boolean(extra.mark), noInk: Boolean(extra.noInk), hang: extra.hang ?? null, ...(extra.turn ? { turn: extra.turn } : {}), ...(extra.tri ? { tri: extra.tri } : {}) });

// Each length of plank of the bridge has its own wood, in two tones for its units (#210: "Which one is shorter?
// They are so small on my phone."): grey, green, pale, orange, and dark brown. No plank is yellow or red: gold is
// for a right row, and red is for the part that is too long.
export const PLANK_TONES = Object.freeze({ 1: ['ash', 'ashLight'], 2: ['green', 'greenPale'], 3: ['yellowPale', 'paper'], 4: ['ochre', 'yellowPale'], 5: ['wood', 'ochre'] });

// The tools of the people: a person holds one in the hand, and it has no look of its own on the
// ground. A thing that the hero picks up has its own look: the hands draw that look
// (src/world/carry.js).
export const TOOLS = new Set(['staff', 'pole', 'hammer', 'sledge', 'axe', 'net', 'fish', 'basket', 'scroll', 'fan', 'lantern', 'drum', 'torch', 'shield', 'whip', 'whip-half', 'bamboo', 'rods']);

// A tool in the hands. at(dx, dy, dz): the place in the part that holds it, from the hand; k: the
// size of one unit of the list below in the units of the figure (1 for a coarse figure, 2 for a
// fine one). hand, off: the parts that hold it (the right hand, and the left for a shield). No
// sharp points or blades (docs/ART.md): soldiers carry blunt staffs.
export function heldItem(item, at, k, hand = 'armR', off = 'armL') {
  const s = (v) => v.map((x) => x * k);
  const R = (name, size, color, dx, dy, dz) => P(name, s(size), color, at(dx, dy, dz), { parent: hand });
  const L = (name, size, color, dx, dy, dz) => P(name, s(size), color, at(dx, dy, dz), { parent: off });
  const out = [];
  if (!item) return out;
  if (item === 'staff') out.push(R('item', [0.3, 6, 0.3], 'wood', 0, 1.5, 0.2));
  // The long pole of a ferryman, held at its middle: it turns about the hand (animate: 'pole').
  if (item === 'pole') out.push(R('item', [0.25, 10, 0.25], 'wood', 0, 0, 0.3));
  if (item === 'hammer') out.push(R('item', [0.25, 1.8, 0.25], 'wood', 0, -0.4, 0.3), R('head2', [0.9, 0.6, 0.6], 'ash', 0, -1.3, 0.3));
  // The big hammer of the smith, for the show at the anvil (#200).
  if (item === 'sledge') out.push(R('item', [0.3, 2.2, 0.3], 'wood', 0, -0.6, 0.3), R('head2', [0.9, 0.9, 1.5], 'ash', 0, -1.7, 0.3));
  if (item === 'axe') out.push(R('item', [0.25, 2.2, 0.25], 'wood', 0, -0.5, 0.3), R('blade', [0.2, 0.8, 0.8], 'ashLight', 0, -1.4, 0.7));
  if (item === 'net') out.push(R('item', [1.4, 1.4, 0.2], 'paperDeep', 0, -0.6, 0.4));
  // A fish from the net of the fisher, held up by the tail.
  if (item === 'fish') out.push(R('item', [0.4, 1.6, 0.7], 'ashLight', 0, -0.9, 0.4), R('tail2', [0.2, 0.4, 0.8], 'ash', 0, -0.05, 0.4));
  if (item === 'basket') out.push(R('item', [1.3, 1, 1.3], 'ochre', 0, -0.4, 0.4));
  if (item === 'scroll') out.push(R('item', [0.4, 1.4, 0.4], 'paper', 0, -0.3, 0.4));
  if (item === 'fan') out.push(R('item', [1.2, 1.2, 0.15], 'yellowPale', 0, -0.5, 0.4));
  if (item === 'lantern') out.push(R('item', [0.15, 1, 0.15], 'wood', 0, -0.2, 0.3), R('lamp', [0.8, 0.9, 0.8], 'yellow', 0, -1.1, 0.3));
  if (item === 'drum') out.push(R('item', [1.4, 1, 1.4], 'vermilion', 0, -0.2, 0.6));
  // A raid: the lit torch of a scout (the tell before the throw), and the wet shield of a soldier
  // on the left arm.
  if (item === 'torch') out.push(R('item', [0.25, 1.6, 0.25], 'wood', 0, -0.2, 0.3), R('flame', [0.7, 0.8, 0.7], 'vermilion', 0, -1.3, 0.3), R('core', [0.4, 0.5, 0.4], 'yellow', 0, -1.5, 0.3));
  // The iron whip (roi sắt) of Gióng, whole and broken, and the bamboo with its roots that he pulls out
  // of the ground (#195). Their parts hang on the grip, which turns about the hand (animate: arm.tool).
  const G = (name, size, color, dx, dy, dz) => P(name, s(size), color, s([dx, dy, dz]), { parent: 'item' });
  if (item === 'whip' || item === 'whip-half') out.push(R('item', [0.75, 1.1, 0.75], 'vermilion', 0, 0, 0.2));
  if (item === 'whip') out.push(G('rod', [0.55, 7.6, 0.55], 'ash', 0, 4.2, 0), ...[1.6, 3.4, 5.2].map((y, i) => G(`ring${i}`, [0.8, 0.35, 0.8], 'ashLight', 0, y, 0)), G('tip', [0.75, 0.6, 0.75], 'ashLight', 0, 8, 0));
  if (item === 'whip-half') out.push(G('rod', [0.55, 2.6, 0.55], 'ash', 0, 1.7, 0), G('ring0', [0.8, 0.35, 0.8], 'ashLight', 0, 1.6, 0), G('broken', [0.8, 0.45, 0.8], 'yellow', 0, 3.1, 0));
  if (item === 'bamboo') {
    out.push(R('item', [0.5, 1, 0.5], 'green', 0, 0, 0.2));
    for (const [i, dx, h] of [[0, -0.5, 9], [1, 0, 10.5], [2, 0.5, 8]]) out.push(G(`stem${i}`, [0.5, h, 0.5], i === 1 ? 'green' : 'greenDeep', dx, h / 2 - 2.6, (i % 2) * 0.4));
    out.push(G('leaves', [2.8, 1.8, 2.8], 'greenPale', 0, 7.6, 0.1), G('leavesLow', [2.1, 1, 2.1], 'green', 0, 5.4, 0.1), G('roots', [1.9, 1.2, 1.9], 'wood', 0, -3, 0.1), G('rootTips', [1.2, 0.8, 1.2], 'ochre', 0, -3.9, 0.1));
  }
  // A bundle of counting rods with its red band (#214: the pupil on the card of the word).
  if (item === 'rods') out.push(R('item', [1.2, 2.4, 1.2], 'yellow', 0, 0.2, 0.5), R('rodA', [0.35, 2.9, 0.35], 'ochre', -0.35, 0.3, 0.75), R('rodB', [0.35, 2.7, 0.35], 'yellowPale', 0.35, 0.3, 0.85), R('bandRed', [1.4, 0.45, 1.4], 'vermilion', 0, 0.1, 0.5));
  if (item === 'shield') out.push(L('item', [0.3, 2.2, 2.2], 'indigo', -0.3, 0.4, 0.5), L('boss', [0.35, 0.6, 0.6], 'indigoPale', -0.5, 0.4, 0.5));
  return out;
}
