// Characters made of parts (head, body, arms, legs) that rotate. Pure data, no WebGL: the
// renderer makes one box for each part (the parts: src/world/parts.js). Units: the figure before
// `scale`, on its `grid` (in blocks); the front of a figure is +z. This file has the coarse
// figures (a grid of half blocks), which the renderer also draws for the people and animals far
// from the hero; the fine people and animals (a grid of quarter blocks) are in src/world/fine.js.
import { P, PLANK_TONES, heldItem, TOOLS } from './parts.js';
// The arm of a bent bar of the smith that rises (#153): BENT_STEPS steps of BENT_STEP units.
const BENT_STEPS = 5;
const BENT_STEP = 0.22;
import { carriedParts } from './carry.js';
import { BASKET_FLOOR, MAT_BIG } from '../core/world/zones.js';
import { tetLook, tetThing } from './tetthings.js';

const BASKET_WALL = 1; // blocks: the back wall of the basket of the healer (#89)
import { personFine, ngheFine, buffaloFine, dogFine, chickenFine, duckFine, fishFine, coatOf, hairStyleOf, TALL } from './fine.js';

export { PLANK_TONES };

// Does the view draw an entity as a figure (src/render/figure3d.js)? The robot child uses the same
// rule with no DOM (#183: a thing of a puzzle that the view does not draw).
export function drawable(e) {
  return Boolean(e?.position && e.look && !e.hidden);
}

// The look of the hero from the hero of the profile. options: the choices of hero creation
// (hero in data/figures.json); the profile keeps the number of each choice (1 is the first).
// The colors of a small mat: [the mat, its edges] (#107: the desks of the share).
const MAT_COLORS = { red: ['vermilionPale', 'vermilion'], blue: ['indigoPale', 'indigo'], yellow: ['yellowPale', 'ochre'], green: ['greenPale', 'greenDeep'], white: ['paper', 'ash'] };

export function heroLook(hero, options) {
  const pick = (list, n) => list[(n ?? 1) - 1] ?? list[0];
  const c = pick(options.clothes, hero.clothes);
  const g = options.genders[hero.gender] ?? Object.values(options.genders)[0];
  return {
    child: true,
    skin: pick(options.skins, hero.skin ?? hero.face ?? 2),
    top: c.top,
    bottom: c.bottom,
    sash: c.sash,
    bottomKind: g.bottomKind,
    // The bare chest is one of the clothes that a child can choose for a boy (#230); each hero starts with a shirt.
    topKind: g.tops?.[hero.clothes] ?? g.topKind,
    hair: pick(options.hairs, hero.hair),
    face: pick(options.faces, hero.face),
    // The yellow band of the messenger, from the end of the story of Thánh Gióng (#198).
    ...(hero.band ? { hat: 'band', band: 'yellow' } : {}),
    // The small hammer of the smith on the belt (#205).
    ...(hero.belt ? { belt: hero.belt } : {}),
  };
}

// A person, the far level of the fine person (src/world/fine.js): the same proportions (a large
// head with a flat face, a short neck in shadow, a body with depth) and the outline of each hair
// style (long hair, braids, a topknot, a bun, the tuft of a child). look: { child, skin, top,
// bottom, sash, bottomKind (shorts, skirt, trousers, robe), topKind (shirt, yem, bare), hair,
// hairStyle, hairColor, beard, hat (non, band, helmet, plume), item, face, scale }.
export function person(look) {
  const child = Boolean(look.child);
  const skin = look.skin ?? 'skin2';
  const hairColor = look.hairColor ?? 'ink';
  const legH = child ? 2.1 : 2.6;
  const bodyH = child ? 2 : 2.4;
  const bodyW = child ? 2.2 : 2.3;
  const bodyD = child ? 1.5 : 1.6;
  const hip = legH;
  const shoulder = hip + bodyH + 0.1;
  const headW = child ? 2.7 : 2.5;
  const headH = child ? 2.4 : 2.5;
  const headD = 2.5;
  const headY = shoulder + headH / 2 + 0.35;
  const parts = [];
  // Legs hang from the hips.
  const legColor = look.bottomKind === 'trousers' ? look.bottom : skin;
  parts.push(P('legL', [0.9, legH, 0.9], legColor, [-0.5, hip, 0], { pivotTop: true }));
  parts.push(P('legR', [0.9, legH, 0.9], legColor, [0.5, hip, 0], { pivotTop: true }));
  if (look.bottomKind === 'shorts') {
    parts.push(P('shortsL', [1, 0.9, 1], look.bottom, [0, 0, 0], { parent: 'legL', pivotTop: true }));
    parts.push(P('shortsR', [1, 0.9, 1], look.bottom, [0, 0, 0], { parent: 'legR', pivotTop: true }));
  } else if (look.bottomKind === 'skirt' || look.bottomKind === 'robe') {
    const h = look.bottomKind === 'robe' ? legH + bodyH * 0.6 : legH * 0.8;
    parts.push(P('skirt', [bodyW, h, bodyD + 0.4], look.bottom, [0, hip - h / 2 + (look.bottomKind === 'robe' ? bodyH * 0.6 : 0) + 0.1, 0]));
  }
  // The body, and a short neck in the next darker tone of the skin.
  const topColor = look.topKind === 'bare' ? skin : look.top;
  parts.push(P('torso', [bodyW, bodyH, bodyD], topColor, [0, hip + bodyH / 2, 0]));
  if (look.topKind === 'yem') parts.push(P('yem', [1.4, 1.4, 0.2], look.sash ?? 'vermilion', [0, hip + bodyH * 0.55, bodyD / 2 + 0.07]));
  if (look.sash) parts.push(P('sash', [bodyW + 0.1, 0.45, bodyD + 0.1], look.sash, [0, hip + 0.2, 0]));
  // Armor of iron (#137: the grown Gióng): plates over the chest and the back, with two dark bands.
  if (look.armor) {
    parts.push(P('armor', [bodyW + 0.2, bodyH * 0.72, bodyD + 0.2], look.armor, [0, hip + bodyH * 0.6, 0]));
    for (const k of [0, 1]) parts.push(P(`armorBand${k}`, [bodyW + 0.25, 0.16, bodyD + 0.25], 'ink', [0, hip + bodyH * (0.42 + k * 0.3), 0]));
  }
  parts.push(P('neck', [0.8, 0.5, 0.8], SHADE[skin] ?? skin, [0, shoulder + 0.2, -0.1]));
  // Arms hang from the shoulders.
  const armH = child ? 1.9 : 2.3;
  const armSkin = look.topKind === 'robe' ? look.top : skin;
  parts.push(P('armL', [0.75, armH, 0.75], armSkin, [-(bodyW / 2 + 0.4), shoulder, 0], { pivotTop: true }));
  parts.push(P('armR', [0.75, armH, 0.75], armSkin, [bodyW / 2 + 0.4, shoulder, 0], { pivotTop: true }));
  if (look.topKind === 'shirt') {
    parts.push(P('sleeveL', [0.85, 0.8, 0.85], look.top, [0, 0, 0], { parent: 'armL', pivotTop: true }));
    parts.push(P('sleeveR', [0.85, 0.8, 0.85], look.top, [0, 0, 0], { parent: 'armR', pivotTop: true }));
  }
  if (look.armor) {
    parts.push(P('padL', [1, 0.55, 1], look.armor, [0, 0, 0], { parent: 'armL', pivotTop: true }));
    parts.push(P('padR', [1, 0.55, 1], look.armor, [0, 0, 0], { parent: 'armR', pivotTop: true }));
  }
  // The head, with hair, a hat, and a face.
  const onHead = { parent: 'head' };
  parts.push(P('head', [0.01, 0.01, 0.01], null, [0, headY, 0]));
  parts.push(P('skull', [headW, headH, headD], skin, [0, 0, 0], onHead));
  const hair = look.hair ?? 'short';
  const style = hairStyleOf(look);
  const covered = look.hat === 'non' || look.hat === 'helmet' || look.hat === 'plume' || look.hat === 'khan';
  const capTop = headH / 2 + 0.3;
  if (hair !== 'bald') {
    const hc = hair === 'grey' ? 'ashLight' : hairColor;
    const H = (n, size, at) => parts.push(P(n, size, hc, at, onHead));
    H('hair', [headW + 0.15, 0.6, headD + 0.15], [0, headH / 2, 0]);
    H('hairBack', [headW + 0.15, headH * 0.8, 0.4], [0, 0.1, -headD / 2 - 0.05]);
    if (style === 'short') H('fringe', [headW * 0.8, 0.4, 0.2], [0.15, headH / 2 - 0.4, headD / 2 + 0.05]);
    if (style === 'topknot' && !covered) {
      H('knot', [0.9, 0.9, 0.9], [0, capTop + 0.45, -0.1]);
      parts.push(P('knotTie', [0.95, 0.2, 0.95], 'vermilion', [0, capTop + 0.05, -0.1], onHead));
    }
    if (style === 'long' || style === 'braids') {
      H('curtainL', [0.35, 1.7, 1], [-headW / 2 - 0.1, -0.1, 0.6]);
      H('curtainR', [0.35, 1.7, 1], [headW / 2 + 0.1, -0.1, 0.6]);
    }
    if (style === 'long') H('tail', [headW + 0.1, 2.2, 0.45], [0, -1.3, -headD / 2 - 0.15]);
    if (style === 'braids') {
      for (const s of [-1, 1]) {
        H(`braid${s}`, [0.45, 1.8, 0.45], [s * (headW / 2 - 0.1), -1.4, 0.55]);
        parts.push(P(`braidTie${s}`, [0.5, 0.2, 0.5], 'vermilion', [s * (headW / 2 - 0.1), -2.2, 0.55], onHead));
      }
    }
    if (style === 'bun') H('knot', [1.1, 1, 0.9], [0, -0.1, -headD / 2 - 0.5]);
    if (style === 'tufts' && !covered) H('tuft', [0.7, 0.7, 0.7], [0, capTop + 0.3, 0.5]);
  }
  if (look.beard) {
    const c = look.beard === true ? 'ashLight' : look.beard;
    parts.push(P('beard', [1.1, 1.1, 0.45], c, [0, -headH / 2 - 0.3, headD / 2 - 0.1], onHead), P('beardSides', [headW + 0.16, 0.9, 0.9], c, [0, -headH / 2 + 0.3, 0.3], onHead));
  }
  if (look.hat === 'non') parts.push(P('hat', [3.6, 0.4, 3.6], 'yellowPale', [0, capTop - 0.15, 0], onHead), P('hatTop', [1.4, 0.4, 1.4], 'yellowPale', [0, capTop + 0.2, 0], onHead));
  if (look.belt === 'hammer') parts.push(P('beltStick', [0.2, 1.1, 0.2], 'wood', [bodyW / 2 + 0.1, hip - 0.1, 0.2]), P('beltHead', [0.6, 0.4, 0.7], 'ash', [bodyW / 2 + 0.15, hip + 0.5, 0.2]));
  if (look.hat === 'band') parts.push(P('band', [headW + 0.2, 0.3, headD + 0.2], look.band ?? look.sash ?? 'vermilion', [0, 0.4, 0], onHead));
  if (look.hat === 'khan') parts.push(P('khan', [headW + 0.3, 0.8, headD + 0.3], look.khan ?? 'indigo', [0, capTop - 0.35, 0], onHead));
  if (look.hat === 'helmet' || look.hat === 'plume') {
    parts.push(P('helmet', [headW + 0.35, 1.1, headD + 0.35], 'ash', [0, headH / 2, 0], onHead));
    if (look.hat === 'plume') parts.push(P('plume', [0.4, 1.2, 1.2], 'vermilion', [0, headH / 2 + 1.15, -0.2], onHead));
  }
  // A child has the eyes lower on the head and larger.
  const eyeY = child ? (look.face === 3 ? -0.15 : -0.3) : look.face === 3 ? 0.2 : 0.05;
  const eye = child ? [0.32, 0.4] : [0.26, 0.32];
  for (const ex of [-0.5, 0.5]) parts.push(P(`eye${ex > 0 ? 'R' : 'L'}`, [eye[0], eye[1], 0.05], 'ink', [ex, eyeY, headD / 2 + 0.03], { ...onHead, mark: true }));
  if (look.face === 2 || look.face === 4) parts.push(P('mouth', [0.5, 0.12, 0.05], 'vermilion', [0, eyeY - 0.55, headD / 2 + 0.03], { ...onHead, mark: true }));
  // The size: the same height as the fine person (src/world/fine.js) to the top of the hair.
  const scale = (child ? TALL.child : TALL.adult) / (0.5 * (headY + capTop)) * (look.scale ? look.scale / (child ? 0.6 : 0.66) : 1);
  // A thing in the hands (src/world/carry.js), or a tool of a person (a staff, a net, a torch).
  const carried = carriedParts(look.carriedFigure, 1 / scale, {
    hand: { parent: 'armR', at: [0, -armH, 0.3] },
    front: { parent: 'body', at: [0, hip + bodyH * 0.25, bodyD / 2 + 0.3] },
    shoulder: { parent: 'body', at: [bodyW / 2 - 0.2, shoulder + 0.1, 0] },
    yoke: { parent: 'body', at: [bodyW / 2 + 0.2, shoulder + 0.4, 0] },
  }, look.carryRules);
  parts.push(...(carried.hold ? carried.parts : heldItem(look.item, (dx, dy, dz) => [dx, -armH + dy, dz], 1)));
  const knot = hair === 'bald' || covered ? 0 : style === 'topknot' ? 0.9 : style === 'tufts' ? 0.65 : 0;
  const top = headY + capTop + (look.hat === 'non' ? 0.4 : look.hat === 'plume' ? 1.45 : look.hat === 'helmet' || look.hat === 'khan' ? 0.25 : knot);
  return { kind: 'biped', parts, scale, height: top, shadow: 1.3, hold: carried.hold };
}

// The next darker tone of a skin (the neck, in the shadow under the chin).
const SHADE = { skin1: 'skin2', skin2: 'skin3', skin3: 'skin4', skin4: 'wood' };

// Nghé, the buffalo calf: dark slate, thick legs, a broad flat muzzle, and wide horns that curve
// back (#122: a light grey calf with white horns was a goat to the children; #145: a calf with buds
// of horns was a dog). The diagonal
// legs move together. horns: 'bud' (a calf) or 'long' (a grown buffalo).
export function nghe(horns = 'bud') {
  const body = 'ash';
  const leg = 'ink';
  const parts = [P('trunk', [2.2, 1.9, 3.6], body, [0, 2.6, 0])];
  const legs = [['legFL', -0.7, 1.2], ['legFR', 0.7, 1.2], ['legBL', -0.7, -1.2], ['legBR', 0.7, -1.2]];
  for (const [name, x, z] of legs) parts.push(P(name, [0.8, 1.7, 0.8], leg, [x, 1.8, z], { pivotTop: true }));
  parts.push(P('head', [0.01, 0.01, 0.01], null, [0, 3.1, 1.8]));
  parts.push(P('skull', [1.5, 1.4, 1.6], body, [0, 0, 0.8], { parent: 'head' }));
  parts.push(P('muzzle', [1.5, 0.7, 0.6], 'ashLight', [0, -0.35, 1.7], { parent: 'head' }));
  if (horns === 'bud') {
    // Wide horns that curve back (#145: the calf was a dog to some children).
    parts.push(P('hornL', [0.7, 0.3, 0.35], 'ashLight', [-0.95, 0.75, 0.4], { parent: 'head' }));
    parts.push(P('hornR', [0.7, 0.3, 0.35], 'ashLight', [0.95, 0.75, 0.4], { parent: 'head' }));
    parts.push(P('hornLb', [0.3, 0.3, 0.5], 'ashLight', [-1.2, 0.8, -0.05], { parent: 'head' }));
    parts.push(P('hornRb', [0.3, 0.3, 0.5], 'ashLight', [1.2, 0.8, -0.05], { parent: 'head' }));
  } else {
    parts.push(P('hornL', [0.9, 0.3, 0.3], 'paperDeep', [-0.75, 0.75, 0.6], { parent: 'head' }));
    parts.push(P('hornR', [0.9, 0.3, 0.3], 'paperDeep', [0.75, 0.75, 0.6], { parent: 'head' }));
  }
  parts.push(P('earL', [0.6, 0.25, 0.35], body, [-1, 0.35, 0.4], { parent: 'head' }));
  parts.push(P('earR', [0.6, 0.25, 0.35], body, [1, 0.35, 0.4], { parent: 'head' }));
  for (const ex of [-0.5, 0.5]) parts.push(P(`eye${ex > 0 ? 'R' : 'L'}`, [0.18, 0.22, 0.05], 'ink', [ex, 0.2, 1.63], { parent: 'head', mark: true }));
  parts.push(P('tail', [0.2, 1.2, 0.2], leg, [0, 3.2, -1.85], { pivotTop: true }));
  return { kind: 'quadruped', parts, scale: 0.58, height: 4.2, shadow: 1.9 };
}

// A duck (coat: see coatOf in fine.js).
export function duck(coat) {
  const c = coatOf(coat);
  const parts = [
    P('trunk', [1, 0.7, 1.5], c.body, [0, 0.2, 0]),
    P('head', [0.6, 0.6, 0.6], c.head, [0, 0.8, 0.6]),
    P('beak', [0.3, 0.15, 0.4], 'yellow', [0, 0.7, 1]),
  ];
  return { kind: 'float', parts, scale: 0.6, height: 1.2, shadow: 0 };
}

// Sóng, the young thuồng luồng who stays with the child (#202): the head and the neck are high over the
// water, two humps of the back and the tip of the tail come out behind, and the face is glad.
const SONG_WATER = 2.1; // the surface of the river over the feet of the figure
function youngSerpent(look) {
  const w = SONG_WATER;
  const parts = [
    P('seg0', [1.5, 1.5, 1.6], 'indigo', [0, w - 0.1, 0]),
    P('seg1', [1.3, 1.4, 1.5], 'indigoPale', [0, w + 0.05, -2.2]),
    P('seg2', [1.1, 1.2, 1.3], 'indigo', [0, w - 0.1, -4.2]),
    P('seg3', [0.5, 1.7, 0.9], 'vermilion', [0, w + 0.4, -5.8]),
    P('neck', [1.15, 2.4, 1.15], 'indigo', [0, w + 1.1, 0.7]),
    P('throat', [0.85, 2.2, 0.2], look.belly ?? 'yellowPale', [0, w + 1, 1.32]),
    P('head', [0.01, 0.01, 0.01], null, [0, w + 2.3, 0.8]),
    P('skull', [1.9, 1.5, 2], 'indigo', [0, 0.4, 0.35], { parent: 'head' }),
    P('jaw', [1.7, 0.45, 1.8], look.belly ?? 'yellowPale', [0, -0.4, 0.45], { parent: 'head' }),
    P('smile', [1.1, 0.14, 0.06], 'ink', [0, -0.12, 1.37], { parent: 'head', mark: true }),
    P('fin', [0.3, 1, 1.3], 'vermilion', [0, 1.5, -0.1], { parent: 'head' }),
    P('ears', [3.1, 0.5, 0.3], 'vermilion', [0, 0.7, -0.2], { parent: 'head' }),
  ];
  // Each eye is a block at the corner of the face, so that it shows from the front and from the side.
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'R' : 'L';
    parts.push(P(`eye${side}`, [0.62, 0.62, 0.7], 'paper', [s * 0.68, 0.55, 1.04], { parent: 'head', mark: true }));
    parts.push(P(`pupil${side}`, [0.36, 0.38, 0.4], 'ink', [s * 0.84, 0.5, 1.24], { parent: 'head', mark: true }));
  }
  return { kind: 'serpent', parts, scale: look.scale ?? 0.6, height: w + 4.2, shadow: 0 };
}

// A thuồng luồng of the river: a long body of segments, a head with a fin. look: { scale, belly, friend }:
// Sóng, the friend of the water, is a small one with a pale belly.
export function serpent(look = {}) {
  if (look.friend) return youngSerpent(look);
  const parts = [];
  for (let i = 0; i < 5; i++) parts.push(P(`seg${i}`, [1.4 - i * 0.15, 1.2 - i * 0.12, 1.3], i % 2 ? 'indigoPale' : 'indigo', [0, 1.1, -i * 1.25]));
  if (look.belly) for (let i = 0; i < 5; i++) parts.push(P(`belly${i}`, [1.2 - i * 0.15, 0.3, 1.2], look.belly, [0, 0.55 - i * 0.06, -i * 1.25]));
  parts.push(P('head', [0.01, 0.01, 0.01], null, [0, 1.8, 1.1]));
  parts.push(P('skull', [1.6, 1.3, 1.8], 'indigo', [0, 0, 0.3], { parent: 'head' }));
  parts.push(P('fin', [0.3, 1, 1.2], 'vermilion', [0, 0.9, -0.1], { parent: 'head' }));
  for (const ex of [-0.55, 0.55]) parts.push(P(`eye${ex > 0 ? 'R' : 'L'}`, [0.25, 0.25, 0.05], 'yellow', [ex, 0.2, 1.23], { parent: 'head', mark: true }));
  return { kind: 'serpent', parts, scale: look.scale ?? 0.8, height: 3.2, shadow: 0 };
}

// A chicken: legs that swing, wings that flap when it runs, and a head that pecks.
export function chicken(look = {}) {
  const c = look.color ?? 'diep';
  const parts = [
    P('legL', [0.25, 0.8, 0.25], 'yellow', [-0.3, 0.8, 0], { pivotTop: true }),
    P('legR', [0.25, 0.8, 0.25], 'yellow', [0.3, 0.8, 0], { pivotTop: true }),
    P('trunk', [1.1, 0.9, 1.4], c, [0, 1.2, 0]),
    P('tailF', [0.7, 0.8, 0.4], c === 'diep' ? 'ashLight' : 'wood', [0, 1.6, -0.7]),
    P('wingL', [0.2, 0.6, 1], c, [-0.62, 1.3, 0], { pivotTop: true }),
    P('wingR', [0.2, 0.6, 1], c, [0.62, 1.3, 0], { pivotTop: true }),
    P('head', [0.01, 0.01, 0.01], null, [0, 1.8, 0.6]),
    P('skull', [0.6, 0.7, 0.6], c, [0, 0.1, 0], { parent: 'head' }),
    P('comb', [0.15, 0.3, 0.4], 'vermilion', [0, 0.55, 0], { parent: 'head' }),
    P('beak', [0.25, 0.2, 0.3], 'yellow', [0, 0, 0.4], { parent: 'head' }),
  ];
  for (const ex of [-0.31, 0.31]) parts.push(P(`eye${ex > 0 ? 'R' : 'L'}`, [0.05, 0.14, 0.14], 'ink', [ex, 0.15, 0.12], { parent: 'head', mark: true }));
  return { kind: 'fowl', parts, scale: 0.7, height: 2.4, shadow: 0.8 };
}

// A fish at the ford: a body and a tail that wiggles, under the water.
export function fish() {
  const parts = [
    P('trunk', [0.4, 0.5, 1.2], 'ash', [0, 0, 0]),
    P('belly', [0.42, 0.16, 1], 'diep', [0, -0.18, 0.05]),
    P('tail', [0.1, 0.6, 0.35], 'vermilionPale', [0, 0, -0.8]),
    P('fin', [0.08, 0.25, 0.4], 'vermilionPale', [0, 0.35, 0]),
  ];
  return { kind: 'fish', parts, scale: 0.8, height: 0.5, shadow: 0 };
}

// A buffalo of another family: like Nghé, but grown up, with long horns.
export function buffalo() {
  const calf = nghe('long');
  return { ...calf, scale: 0.85, height: 4.2 };
}

// A dog of the village: like a small buffalo calf with no horns, ochre, with a tail up.
export function dog() {
  const parts = [P('trunk', [1.2, 1.1, 2.4], 'ochre', [0, 1.9, 0])];
  const legs = [['legFL', -0.4, 0.8], ['legFR', 0.4, 0.8], ['legBL', -0.4, -0.8], ['legBR', 0.4, -0.8]];
  for (const [name, x, z] of legs) parts.push(P(name, [0.4, 1.4, 0.4], 'wood', [x, 1.4, z], { pivotTop: true }));
  parts.push(P('head', [0.01, 0.01, 0.01], null, [0, 2.4, 1.2]));
  parts.push(P('skull', [1, 0.9, 1], 'ochre', [0, 0.1, 0.4], { parent: 'head' }));
  parts.push(P('muzzle', [0.6, 0.5, 0.6], 'yellowPale', [0, -0.15, 1.1], { parent: 'head' }));
  parts.push(P('earL', [0.25, 0.5, 0.3], 'wood', [-0.4, 0.7, 0.2], { parent: 'head' }));
  parts.push(P('earR', [0.25, 0.5, 0.3], 'wood', [0.4, 0.7, 0.2], { parent: 'head' }));
  for (const ex of [-0.3, 0.3]) parts.push(P(`eye${ex > 0 ? 'R' : 'L'}`, [0.14, 0.16, 0.05], 'ink', [ex, 0.25, 0.92], { parent: 'head', mark: true }));
  parts.push(P('tail', [0.2, 1, 0.2], 'wood', [0, 2.4, -1.2], { pivotTop: true }));
  return { kind: 'quadruped', parts, scale: 0.55, height: 3.2, shadow: 1.2 };
}

// A clay pot of the yard, and the pieces of a broken pot.
export function pot(broken = false) {
  if (broken) {
    return {
      kind: 'still',
      parts: [
        P('shard1', [0.9, 0.4, 0.7], 'vermilionPale', [-0.5, 0.2, 0.2]),
        P('shard2', [0.7, 0.3, 0.8], 'vermilionPale', [0.5, 0.15, -0.3]),
        P('shard3', [0.5, 0.5, 0.5], 'ochre', [0.1, 0.25, 0.6]),
      ],
      scale: 0.9,
      height: 0.6,
      shadow: 0,
    };
  }
  return {
    kind: 'still',
    parts: [
      P('trunk', [1.8, 1.6, 1.8], 'vermilionPale', [0, 1, 0]),
      P('foot', [1.2, 0.3, 1.2], 'ochre', [0, 0.15, 0]),
      P('neck', [1.1, 0.4, 1.1], 'vermilionPale', [0, 2, 0]),
      P('rim', [1.4, 0.2, 1.4], 'ochre', [0, 2.25, 0]),
    ],
    scale: 0.9,
    height: 2.4,
    shadow: 0.9,
  };
}

// A tuft of tall grass: three blades that bend away from the hero.
export function grass() {
  const parts = [];
  for (let b = 0; b < 3; b++) parts.push(P(`blade${b}`, [0.28, 2 + (b % 2) * 0.6, 0.28], b === 1 ? 'green' : 'greenDeep', [(b - 1) * 0.36, (2 + (b % 2) * 0.6) / 2, (b - 1) * 0.12]));
  return { kind: 'still', parts, scale: 0.9, height: 2.6, shadow: 0 };
}

// The owl in the banyan at night.
export function owl() {
  const parts = [
    P('trunk', [1.4, 1.8, 1.2], 'ash', [0, 0.9, 0]),
    P('belly', [1, 1.2, 0.1], 'ashLight', [0, 0.8, 0.62]),
    P('head', [0.01, 0.01, 0.01], null, [0, 2.1, 0]),
    P('skull', [1.3, 1, 1.1], 'ash', [0, 0, 0], { parent: 'head' }),
    P('earL', [0.3, 0.4, 0.3], 'ash', [-0.45, 0.6, 0], { parent: 'head' }),
    P('earR', [0.3, 0.4, 0.3], 'ash', [0.45, 0.6, 0], { parent: 'head' }),
    P('eyeL', [0.35, 0.35, 0.05], 'yellow', [-0.3, 0.05, 0.57], { parent: 'head', mark: true }),
    P('eyeR', [0.35, 0.35, 0.05], 'yellow', [0.3, 0.05, 0.57], { parent: 'head', mark: true }),
  ];
  return { kind: 'still', parts, scale: 0.8, height: 2.8, shadow: 0 };
}

// A small bird of the dusk: a body and two wings that beat.
export function bird() {
  const parts = [
    P('trunk', [0.5, 0.4, 1], 'ink', [0, 0, 0]),
    P('wingL', [1, 0.1, 0.5], 'ink', [-0.25, 0.1, 0], { pivotTop: false }),
    P('wingR', [1, 0.1, 0.5], 'ink', [0.25, 0.1, 0], { pivotTop: false }),
  ];
  parts[1].at = [-0.7, 0.1, 0];
  parts[2].at = [0.7, 0.1, 0];
  return { kind: 'flyer', parts, scale: 0.7, height: 0.5, shadow: 0 };
}

// A white egret (con cò trắng) that flies along a long way (#201): a long neck, legs behind, and wide wings.
export function egret() {
  const parts = [
    P('trunk', [0.6, 0.5, 1.3], 'paper', [0, 0, 0]),
    P('neck', [0.25, 0.3, 0.7], 'paper', [0, 0.2, 0.9]),
    P('beak', [0.15, 0.15, 0.5], 'yellow', [0, 0.25, 1.4]),
    P('legs', [0.2, 0.12, 0.9], 'ink', [0, -0.05, -1]),
    P('wingL', [1.7, 0.12, 0.8], 'paper', [-1.1, 0.15, 0], { pivotTop: false }),
    P('wingR', [1.7, 0.12, 0.8], 'paper', [1.1, 0.15, 0], { pivotTop: false }),
  ];
  return { kind: 'flyer', parts, scale: 0.9, height: 0.6, shadow: 0 };
}

// The lantern of a house: dark by day; at night, when the family is in, the lamp is lit and the
// door is dark. The figure stands at the door.
export function lantern(lit = false) {
  const parts = [
    P('hook', [0.15, 0.8, 0.15], 'wood', [1.6, 2.8, 0.2]),
    P('lamp', [0.8, 1, 0.8], lit ? 'yellowPale' : 'vermilion', [1.6, 2, 0.2]),
    P('cap', [1, 0.2, 1], 'wood', [1.6, 2.6, 0.2]),
  ];
  if (lit) parts.push(P('door', [1.9, 2.9, 0.1], 'ink', [0, 1.45, 0.08]));
  return { kind: 'still', parts, scale: 1, height: 3, shadow: 0 };
}

// The small joys (docs/WORLD.md, "The world at rest"): small things that the child finds or does
// not. A duckling walks with quick steps; the others stand still, and the systems move them.

// A duckling: a small yellow ball with a beak, on two legs.
export function duckling() {
  const parts = [
    P('legL', [0.3, 0.6, 0.3], 'ochre', [-0.3, 0.6, 0], { pivotTop: true }),
    P('legR', [0.3, 0.6, 0.3], 'ochre', [0.3, 0.6, 0], { pivotTop: true }),
    P('trunk', [1.3, 1, 1.6], 'yellowPale', [0, 1.05, 0]),
    P('tailF', [0.6, 0.5, 0.4], 'yellowPale', [0, 1.4, -0.85]),
    P('wingL', [0.2, 0.6, 1], 'yellow', [-0.7, 1.2, 0], { pivotTop: true }),
    P('wingR', [0.2, 0.6, 1], 'yellow', [0.7, 1.2, 0], { pivotTop: true }),
    P('head', [0.01, 0.01, 0.01], null, [0, 1.8, 0.6]),
    P('skull', [0.9, 0.9, 0.9], 'yellowPale', [0, 0.1, 0], { parent: 'head' }),
    P('beak', [0.5, 0.25, 0.5], 'ochre', [0, 0, 0.6], { parent: 'head' }),
  ];
  for (const ex of [-0.46, 0.46]) parts.push(P(`eye${ex > 0 ? 'R' : 'L'}`, [0.05, 0.18, 0.18], 'ink', [ex, 0.2, 0.2], { parent: 'head', mark: true }));
  return { kind: 'fowl', parts, scale: 0.45, height: 2.4, shadow: 0.6 };
}

// A frog of the river: a flat green body, two eyes on top, and the back legs folded.
export function frog() {
  const parts = [
    P('trunk', [2.2, 1, 2.6], 'green', [0, 0.5, 0]),
    P('belly', [1.8, 0.3, 2.2], 'yellowPale', [0, 0.1, 0.1]),
    P('legL', [0.7, 0.6, 1.6], 'greenDeep', [-1.2, 0.3, -0.6]),
    P('legR', [0.7, 0.6, 1.6], 'greenDeep', [1.2, 0.3, -0.6]),
  ];
  for (const ex of [-0.6, 0.6]) {
    const n = ex > 0 ? 'R' : 'L';
    parts.push(P(`bump${n}`, [0.7, 0.6, 0.7], 'green', [ex, 1.2, 0.8]));
    parts.push(P(`eye${n}`, [0.35, 0.35, 0.05], 'ink', [ex, 1.25, 1.16], { mark: true }));
  }
  return { kind: 'still', parts, scale: 0.32, height: 1.6, shadow: 0 };
}

// A lily pad on the water, with a notch and one pale bud.
export function lilyPad() {
  const parts = [
    P('pad', [6, 0.3, 4.4], 'green', [0, 0, 0]),
    P('padB', [4.4, 0.3, 6], 'green', [0, 0, 0]),
    P('notch', [0.6, 0.32, 2.4], 'greenDeep', [0, 0.01, 1.8], { mark: true }),
    P('bud', [0.8, 1, 0.8], 'vermilionPale', [1.8, 0.6, -1.4]),
  ];
  return { kind: 'still', parts, scale: 0.32, height: 0.4, shadow: 0 };
}

// A kingfisher on a stake by the ford: a blue back, a rust belly, and a long dark beak.
export function kingfisher() {
  const parts = [
    P('stake', [0.6, 4, 0.6], 'wood', [0, 2, 0]),
    P('trunk', [1.2, 1.3, 1.8], 'indigo', [0, 4.65, 0]),
    P('belly', [1, 0.9, 1.4], 'ochre', [0, 4.35, 0.25]),
    P('tail', [0.6, 0.3, 1.2], 'indigoPale', [0, 4.4, -1.3]),
    P('head', [1.1, 1, 1.1], 'indigo', [0, 5.6, 0.7]),
    P('cheek', [1.15, 0.35, 0.5], 'ochre', [0, 5.35, 0.9]),
    P('beak', [0.3, 0.3, 1.3], 'ink', [0, 5.5, 1.8]),
  ];
  for (const ex of [-0.56, 0.56]) parts.push(P(`eye${ex > 0 ? 'R' : 'L'}`, [0.05, 0.25, 0.25], 'ink', [ex, 5.7, 0.9], { mark: true }));
  return { kind: 'still', parts, scale: 0.34, height: 6.2, shadow: 0 };
}

// A golden bamboo shoot in the hedge: rings that get narrow to the tip.
export function goldenShoot() {
  const parts = [];
  const rings = [[1.6, 1.4], [1.3, 1.3], [1, 1.2], [0.7, 1], [0.4, 0.8]];
  let y = 0;
  rings.forEach(([w, h], i) => {
    parts.push(P(`ring${i}`, [w, h, w], i % 2 ? 'yellowPale' : 'yellow', [0, y + h / 2, 0]));
    y += h;
  });
  parts.push(P('sheath', [0.2, 1.2, 0.7], 'ochre', [0.75, 1, 0]));
  return { kind: 'still', parts, scale: 0.5, height: y, shadow: 0 };
}

// A piece of the board of the figures (docs/reference/figures.html): a flat round base of quarter
// blocks in wood under a figure, as a piece of a board game, with the ink outline. rx, rz: the
// radii in blocks (a long figure has an oval base; 0 for a square with no base). square: the side
// (blocks) of a square of dó paper under the base on the board (0 for none); dark: the darker paper
// of every second square.
export function pieceBase(rx, rz = rx, square = 0, dark = false) {
  const qx = Math.max(2, Math.round(rx * 4));
  const qz = Math.max(2, Math.round(rz * 4));
  const parts = [];
  if (square) parts.push(P('square', [square * 4, 0.5, square * 4], dark ? 'paperDeep' : 'paper', [0, -0.25, 0]));
  // One row of quarter blocks for each quarter along z: a stepped disc (or oval); none for a square
  // alone (rx 0).
  for (let z = -qz; z < qz && rx > 0; z++) {
    const t = (z + 0.5) / qz;
    const half = Math.round(qx * Math.sqrt(Math.max(0, 1 - t * t)));
    if (half > 0) parts.push(P(`row${z}`, [half * 2, 1, 1], 'wood', [0, 0.5, z + 0.5]));
  }
  return { kind: 'still', parts, scale: 1, grid: 0.25, height: 0.25, shadow: 0 };
}

// A puddle on the road after the rain: a flat pool of sky.
export function puddle() {
  const parts = [
    P('pool', [7, 0.12, 4.4], 'indigoPale', [0, 0.06, 0]),
    P('poolB', [5, 0.12, 6], 'indigoPale', [0.4, 0.06, 0.2]),
    P('glint', [1.6, 0.14, 0.4], 'diep', [-1.2, 0.07, -0.8], { mark: true }),
  ];
  return { kind: 'still', parts, scale: 0.3, height: 0.2, shadow: 0 };
}

// The pot of bánh chưng at Tết: a big pot on three stones over a small fire, and square cakes
// wrapped in leaves beside it.
export function banhChung() {
  const parts = [];
  for (const [i, a] of [0, 2.1, 4.2].entries()) parts.push(P(`stone${i}`, [1, 0.8, 1], 'ashLight', [Math.cos(a) * 1.4, 0.4, Math.sin(a) * 1.4]));
  parts.push(P('flame', [1.2, 0.9, 1.2], 'vermilion', [0, 0.5, 0]), P('core', [0.6, 0.6, 0.6], 'yellow', [0, 0.6, 0]));
  parts.push(P('pot', [3.4, 2.6, 3.4], 'ash', [0, 2.1, 0]), P('potB', [2.8, 2.9, 2.8], 'ash', [0, 2.1, 0]));
  parts.push(P('lid', [3, 0.3, 3], 'wood', [0, 3.55, 0]));
  for (const [i, [x, z]] of [[3, 0.6], [3, -0.9], [3.1, -0.15]].entries()) {
    const y = i === 2 ? 1.25 : 0.45;
    parts.push(P(`cake${i}`, [1.4, 0.9, 1.4], 'green', [x, y, z]));
    parts.push(P(`tie${i}`, [1.45, 0.92, 0.2], 'paperDeep', [x, y, z], { mark: true }));
  }
  return { kind: 'still', parts, scale: 0.55, height: 3.8, shadow: 1.6 };
}

// A wooden cart with two wheels and two shafts. The shafts point to the front (+z).
export function cart() {
  const parts = [
    P('bed', [3, 0.4, 4], 'wood', [0, 1.9, 0]),
    P('sideL', [0.3, 0.9, 4], 'ochre', [-1.35, 2.5, 0]),
    P('sideR', [0.3, 0.9, 4], 'ochre', [1.35, 2.5, 0]),
    P('back', [3, 0.9, 0.3], 'ochre', [0, 2.5, -1.85]),
    P('load', [2.2, 0.8, 2.6], 'yellow', [0, 2.5, -0.3]),
    P('wheelL', [0.4, 2.2, 2.2], 'wood', [-1.75, 1.1, 0]),
    P('wheelR', [0.4, 2.2, 2.2], 'wood', [1.75, 1.1, 0]),
    P('hubL', [0.5, 0.6, 0.6], 'ink', [-1.8, 1.1, 0]),
    P('hubR', [0.5, 0.6, 0.6], 'ink', [1.8, 1.1, 0]),
    P('shaftL', [0.25, 0.25, 3], 'wood', [-0.9, 1.9, 3.3]),
    P('shaftR', [0.25, 0.25, 3], 'wood', [0.9, 1.9, 3.3]),
  ];
  return { kind: 'still', parts, scale: 0.7, height: 3, shadow: 1.8 };
}

// The boat of a ferry: a long dugout with a deck, a rim, and a bird-head prow (as the boats on the
// bronze drums). The ferryman stands at the stern with his pole (an entity of its own). It lies
// along +z; the deck is at 0.6 units (the riders stand there), and the hull goes under the water.
export function ferryBoat() {
  const parts = [
    P('hull', [4, 1, 10], 'wood', [0, -0.1, 0]),
    P('deck', [3.4, 0.2, 8.6], 'ochre', [0, 0.5, 0]),
    P('rimL', [0.4, 0.6, 9.4], 'yellow', [-1.9, 0.7, 0]),
    P('rimR', [0.4, 0.6, 9.4], 'yellow', [1.9, 0.7, 0]),
    P('stern', [3.2, 0.8, 0.5], 'wood', [0, 0.7, -4.9]),
    P('prow', [0.7, 2.2, 0.7], 'ochre', [0, 1.2, 5.1]),
    P('head', [0.7, 0.7, 1.2], 'vermilion', [0, 2.3, 5.5]),
  ];
  return { kind: 'still', parts, scale: 1, height: 2, shadow: 0 };
}

// A new plank for the bridge, n units long (one unit is one half block). The units have the two tones
// of the wood of this length in turn (#210), with a red dot painted on each and a thin ink line between two units, as the
// marks of a ruler (#71), so that the child sees the length and can count it. The plank lies along
// +z from its position; its top is at 0.8.
export function plank(n) {
  const parts = [];
  const tones = PLANK_TONES[n] ?? PLANK_TONES[5];
  for (let i = 0; i < n; i++) {
    parts.push(P(`unit${i}`, [2, 0.8, 1], tones[i % 2], [0, 0.4, i + 0.5]));
    parts.push(P(`dot${i}`, [0.45, 0.04, 0.45], 'vermilion', [0, 0.82, i + 0.5], { mark: true }));
    // A thick ink line between two units, so that each unit is one block on a phone (#85).
    if (i > 0) parts.push(P(`tick${i}`, [2, 0.06, 0.18], 'ink', [0, 0.82, i], { mark: true }));
  }
  // A plank of one unit has no line inside: a line at its end shows its edge beside the next plank (#210).
  if (n === 1) parts.push(P('end', [2, 0.06, 0.18], 'ink', [0, 0.82, 0.91], { mark: true }));
  return { kind: 'still', parts, scale: 1, height: 0.8, shadow: 0 };
}

// A part of the deck of the bridge, n units long and w units wide: boards across, dark and
// ochre in turn, as the deck of the map, on two beams. It lies along +z from its position; its
// top is at 1.
export function deck(n, w = 8, planks = false) {
  const parts = [];
  // The planks that the child chose keep the two tones of their length (#217).
  const tones = planks ? PLANK_TONES[n] ?? PLANK_TONES[5] : ['ochre', 'wood'];
  for (let i = 0; i < n; i++) parts.push(P(`board${i}`, [w, 1, 1], tones[i % 2], [0, 0.5, i + 0.5]));
  // Two beams under the boards, near the sides.
  for (const s of [-1, 1]) parts.push(P(`beam${s}`, [0.6, 0.6, n], 'wood', [s * (w / 2 - 0.8), -0.3, n / 2]));
  return { kind: 'still', parts, scale: 1, height: 1, shadow: 0 };
}

// The outline of a plank for the prediction (a frame of four thin bars, 2 by 4 units), or the same
// plank filled with pale wood when the child chose it. It shows no numeral.
export function plankGhost(on = false) {
  const parts = on
    ? [0, 1, 2, 3].map((i) => P(`unit${i}`, [2, 0.5, 1], 'yellowPale', [0, 0.25, i + 0.5]))
    : [
      P('sideL', [0.25, 0.3, 4], 'diep', [-0.9, 0.15, 2]),
      P('sideR', [0.25, 0.3, 4], 'diep', [0.9, 0.15, 2]),
      P('endN', [2, 0.3, 0.25], 'diep', [0, 0.15, 0.12]),
      P('endS', [2, 0.3, 0.25], 'diep', [0, 0.15, 3.88]),
    ];
  return { kind: 'still', parts, scale: 1, height: 0.5, shadow: 0 };
}

// A row of n plank outlines end to end for the guess at the bridge (#90), or the same row filled
// when the child chose it. Each outline is 4 units long and narrower than a plank (1.2), so that
// two rows side by side have a clear space between them. It lies along +z from its position and
// shows no numeral.
export function plankRow(n, on = false) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const z = i * 4;
    if (on) {
      for (let u = 0; u < 4; u++) parts.push(P(`unit${i}_${u}`, [1.2, 0.5, 1], 'yellowPale', [0, 0.25, z + u + 0.5]));
      continue;
    }
    parts.push(P(`sideL${i}`, [0.22, 0.3, 4], 'diep', [-0.5, 0.15, z + 2]));
    parts.push(P(`sideR${i}`, [0.22, 0.3, 4], 'diep', [0.5, 0.15, z + 2]));
    parts.push(P(`endN${i}`, [1.2, 0.3, 0.22], 'diep', [0, 0.15, z + 0.12]));
    parts.push(P(`endS${i}`, [1.2, 0.3, 0.22], 'diep', [0, 0.15, z + 3.88]));
  }
  return { kind: 'still', parts, scale: 1, height: 0.5, shadow: 0 };
}

// The mark of a narrow gap of the row of the fisher (#92): a bright yellow frame on the water around
// the gap, n units long along +z, wider than a stake, so that it shows from the close view.
// dim: a frame of a narrow gap next to a stake that is not the stake to take back (#97): thin and
// pale, so that the bright frame stands out.
export function gapFrame(n, dim = false, thin = false) {
  // A thin frame is grey: a narrow gap, never like the glow of a thing (#109).
  const c = thin ? 'ash' : dim ? 'yellowPale' : 'yellow';
  const w = thin ? 0.1 : dim ? 0.15 : 0.3;
  return still([
    P('sideL', [w, 0.25, n + w], c, [-1.3, 0.12, n / 2]),
    P('sideR', [w, 0.25, n + w], c, [1.3, 0.12, n / 2]),
    P('endN', [2.6 + w, 0.25, w], c, [0, 0.12, 0]),
    P('endS', [2.6 + w, 0.25, w], c, [0, 0.12, n]),
  ], 0.25);
}

// The small gap of a demonstration at the bridge (#90): a strip of water n units long between two
// stones, on the ground, so that the planks of the demonstration fill a gap that the child sees. It
// lies along +z from its position.
export function demoGap(n) {
  return {
    kind: 'still',
    parts: [
      P('water', [2.4, 0.05, n], 'indigo', [0, 0.03, n / 2]),
      P('stoneN', [2.6, 0.8, 1], 'ash', [0, 0.4, -0.5]),
      P('stoneS', [2.6, 0.8, 1], 'ash', [0, 0.4, n + 0.5]),
    ],
    scale: 1,
    height: 0.8,
    shadow: 0,
  };
}

// The marks of the empty part of a gap after a fall: n red frames of one unit each (the red of
// the dots on the planks), over the water at the height of the deck, so that the child sees how
// many units were missing.
export function gapMarks(n) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    parts.push(P(`l${i}`, [0.25, 0.3, 0.8], 'vermilion', [-0.8, 0, i + 0.5]));
    parts.push(P(`r${i}`, [0.25, 0.3, 0.8], 'vermilion', [0.8, 0, i + 0.5]));
    parts.push(P(`e${i}`, [1.85, 0.3, 0.25], 'vermilion', [0, 0, i + 0.88]));
  }
  return { kind: 'still', parts, scale: 1, height: 0.2, shadow: 0 };
}

// The marks of a ruler along an open gap of the bridge, n units long (#71): a pale line on each
// side of the lane of the planks, and a pale tick across for each unit, a long tick for each fifth.
// They lie under the top of the planks, so that a plank on the gap covers its ticks and the lines
// stay beside it (#90). The empty part has the same bands as a plank, one for each unit in two tones (#210), so
// that the child compares it with a plank.
export function rulerMarks(n) {
  const parts = [];
  for (let i = 0; i < n; i++) parts.push(P(`band${i}`, [2, 0.08, 0.92], i % 2 ? 'indigoPale' : 'ashLight', [0, -0.06, i + 0.5]));
  for (const s of [-1, 1]) parts.push(P(`side${s}`, [0.2, 0.15, n], 'yellowPale', [s * 1.25, 0, n / 2]));
  for (let i = 0; i <= n; i++) {
    const long = i % 5 === 0;
    parts.push(P(`t${i}`, [long ? 3.2 : 2.7, 0.15, long ? 0.25 : 0.15], 'yellowPale', [0, 0, i]));
  }
  return { kind: 'still', parts, scale: 1, height: 0.15, shadow: 0 };
}

// The part of a plank over the far bank (#71): n units, red (#210), over the top and the sides of the plank.
export function overGlow(n) {
  const parts = [];
  for (let i = 0; i < n; i++) parts.push(P(`u${i}`, [2.3, 0.6, 0.94], 'vermilion', [0, -0.18, i + 0.5]));
  return { kind: 'still', parts, scale: 1, height: 0.12, shadow: 0 };
}

// The glow of one unit of a plank at its word in a count (#71).
export function unitGlow() {
  return { kind: 'still', parts: [P('u', [2.2, 0.12, 0.9], 'yellow', [0, 0.06, 0])], scale: 1, height: 0.12, shadow: 0 };
}

// The things of the Five Trials (src/core/world/systems/work.js). Plain things with flat colors
// (rule 9 of the design: the content object is plain; the village is rich). Units: half blocks.
// The same thing, k times as large (k: on the ground, h: up).
const larger = (parts, k = 1, h = 1) => (k === 1 && h === 1 ? parts : parts.map((p) => ({ ...p, size: [p.size[0] * k, p.size[1] * h, p.size[2] * k], at: [p.at[0] * k, p.at[1] * h, p.at[2] * k] })));
const still = (parts, height, shadow = 0) => ({ kind: 'still', parts, scale: 1, height, shadow });
const catchBasket = () => [P('basket', [2.2, 0.9, 1.9], 'ochre', [0, 0.45, 0]), P('rim', [2.4, 0.2, 2.1], 'yellow', [0, 0.9, 0])];
// The row of the stones in the hole of a cart, in blocks: ROW_STEP and ROW_LONG of
// src/core/world/systems/work.js (tests/loops191.test.js keeps them equal).
export const HOLE_ROW = Object.freeze({ step: 0.8, long: 6 });
// The tones of the herbs: [below, top]. Perilla (tía tô) is purple below and green on top: the
// palette of the prints has no purple, so its leaves are indigo below (#61).
// The tones of the herbs (#108): ngải cứu grey-green, tía tô purple (indigo leaves with a red top:
// the palette has no purple), rau má bright green.
const HERBS = { ngai: ['greenPale', 'ashLight'], tiato: ['indigo', 'vermilionPale'], rauma: ['green', 'yellowPale'] };
// The iron of the smith (#70): cold (grey), warm (dark red-brown), and hot (bright red). No yellow.
const IRON = ['ash', 'wood', 'vermilion'];
// The colors of the iron in the fire from grade 3 (#102): [the bar, the glow].
// The colors of the bar in the fire: [bar, glow, ember]. Dark red is a coal (#127: "the dark red and
// the right red look almost the same on the phone"): a dark bar with a thin red-brown ember on top.
export const IRON_COLORS = Object.freeze({ dark: ['ink', null, 'wood'], cherry: ['vermilion', 'vermilionPale'], orange: ['ochre', 'yellow'], yellow: ['yellow', 'yellowPale'] });
// The looks of the planting of Xóm Ruộng that come from their key (docs/PLANTING.md): a row of n
// seedlings at a stage of growth (seedlings-<n>-<stage>), a bundle of n seedlings tied with straw
// (bundle-<n>), a loose bunch (bunch-<n>), and a bamboo stake of a plot (plot-stake). Null for
// another key.
// The look of a key of the world: a look of data/figures.json, a look made from the key
// (thingLook), or a look of the map (the villagers of a generated hamlet). {} when none.
export function lookOfKey(key, looks = {}, mapLooks = {}) {
  return looks[key] ?? thingLook(key) ?? mapLooks?.[key] ?? {};
}

export function thingLook(key) {
  const k = String(key);
  // The things of the second story (#218).
  const tet = tetLook(k);
  if (tet) return tet;
  let m = /^seedlings-(\d+)-([a-z]+)$/.exec(k);
  if (m) return { kind: 'seedlings', n: Number(m[1]), stage: m[2] };
  m = /^(bundle|bunch)-(\d+)$/.exec(k);
  if (m) return { kind: `seed-${m[1]}`, n: Number(m[2]) };
  if (k === 'fish-sign') return { kind: 'fish', sign: true };
  if (k === 'plot-stake') return { kind: 'plot-stake' };
  // The hole of a cart with a pit for each stone (#191), and a ditch with its water at a level of 0
  // to 4.
  m = /^mud-hole-(\d+)$/.exec(k);
  if (m) return { kind: 'mud', n: Number(m[1]) };
  m = /^ditch-([0-4])$/.exec(k);
  if (m) return { kind: 'ditch', level: Number(m[1]) };
  // The mat of the teacher with the places of a frame of ten (grade 1 and below, #69), and the glow
  // of an empty place after a count.
  if (k === 'mat-frame') return { kind: 'mat', frame: true, big: MAT_BIG };
  if (k === 'place-glow-big') return { kind: 'place-glow', big: MAT_BIG };
  if (k === 'rod-big') return { kind: 'rod', big: MAT_BIG };
  // A frame of g places for equal bundles of g (grade 3, #101).
  m = /^mat-frame-(\d+)$/.exec(k);
  if (m) return { kind: 'mat', frame: true, n: Number(m[1]) };
  // The healer from grade 3 (#101): a leaf for a dose, a small model basket, and a basket with a
  // place for each bunch in rows of six.
  if (k === 'herb-leaf') return { kind: 'herb-leaf' };
  // One whole dose on its leaf, for the picture of the button (#206): the bunches of each kind.
  m = /^herb-dose-(\d)-(\d)-(\d)$/.exec(k);
  if (m) return { kind: 'herb-dose', n: m.slice(1).map(Number) };
  if (k === 'hearth') return { kind: 'hearth' };
  if (k === 'herb-pot' || k === 'bamboo-bench' || k === 'cook-pot') return { kind: k };
  if (k === 'rod-bigbundle' || /^rod-box(-full|-shut)?$/.test(k) || k === 'rod-table' || k === 'pile-logs') return { kind: k };
  // The mats of the desks of the share, each of its own color (#107).
  m = /^share-mat-(red|blue|yellow|green|white)$/.exec(k);
  if (m) return { kind: 'share-mat', color: m[1] };
  if (k === 'basket-small') return { kind: 'basket-small' };
  if (k === 'model-mat') return { kind: 'model-mat' };
  if (k === 'sleep-mat') return { kind: 'sleep-mat' };
  m = /^basket-grid-(\d+)$/.exec(k);
  if (m) return { kind: 'basket-grid', n: Number(m[1]) };
  if (k === 'place-glow') return { kind: 'place-glow' };
  // The mat of bà in the evening (#213): the food on the tray (f: a fish, e: eggs, g: greens, r: only rice), and how much
  // rice is in the bowls (3: full, 0: empty); at night only the mat.
  m = /^meal-([fegr]+)-(\d)$/.exec(k);
  if (m) return { kind: 'meal', food: m[1], bowl: Number(m[2]) };
  if (k === 'meal-night') return { kind: 'meal', food: null, bowl: 0 };
  if (k === 'little-anvil' || /^(made|catch)-[a-z]+$/.test(k)) return { kind: k };
  // A handful of loose rods for the deal of the share (#116): one rod for each desk.
  const hand = /^rod-hand-(\d)$/.exec(k);
  if (hand) return { kind: 'rod-hand', n: Number(hand[1]) };
  // The fisher from grade 3 (#102): the small boat of the stakes, a stake that lies in it, the pole
  // of the fisher (n half blocks, with a mark at its half at grade 5), and the knot at the end of a
  // length of the pole on the row.
  if (k === 'skiff' || k === 'skiff-long' || k === 'stake-lie' || k === 'stake-rack' || k === 'pole-knot') return { kind: k };
  // The boat of the fisher with its load, for the picture of the button (#119).
  const load = /^boat-load-(\d+)$/.exec(k);
  if (load) return { kind: 'boat-load', n: Number(load[1]) };
  // The puzzles of the day (#104): the boat of the ferry with its middle at its point, the mark of a
  // side quest over a person, a pot of n bowls with its water, the jar of the healer, the drain at
  // the well, and a little rice on the ground.
  if (k === 'skiff-mid' || k === 'mark-side' || k === 'drain' || k === 'rice-spill') return { kind: k };
  m = /^pzpot-(\d+)-(\d+)$/.exec(k);
  if (m) return { kind: 'pzpot', n: Number(m[1]), level: Number(m[2]) };
  m = /^pzjar-(\d+)-(\d+)(-over)?$/.exec(k);
  if (m) return { kind: 'pzjar', n: Number(m[1]), level: Number(m[2]), over: Boolean(m[3]) };
  // The smith from grade 3 (#102): the colors of the iron in the fire, a bar off the anvil (in the
  // water or on the rack), the anvil alone, the steam of a warm trough, and the rack in the air.
  m = /^iron-(dark|cherry|orange|yellow)$/.exec(k);
  if (m) return { kind: 'iron', color: m[1] };
  m = /^bar-(0|dark|cherry|bent|bend30|spring|hard|straight)$/.exec(k);
  if (m) return { kind: 'iron', bare: true, ...({ bent: { arm: 1.6 }, bend30: { arm: 0.8 }, spring: { arm: 0.3 }, straight: { arm: 0 }, hard: { blade: true }, 0: { glow: 0 } }[m[1]] ?? { color: m[1] }) };
  // The bar of the show of the smith (#200): gray, dark red, or red, and flat or bent, with no anvil.
  m = /^forge-bar-(0|dark|cherry)-(0|30|60)$/.exec(k);
  if (m) return { kind: 'forge-bar', color: m[1] === '0' ? null : m[1], deg: Number(m[2]) };
  m = /^forge-fire-([01])$/.exec(k);
  if (m) return { kind: 'forge-fire', phase: Number(m[1]) };
  if (k === 'anvil') return { kind: 'iron', anvilOnly: true };
  m = /^trough-steam-(\d)$/.exec(k);
  if (m) return { kind: 'trough', full: true, steam: Number(m[1]) };
  // The steam of a line of the smith (#170): puffs that rise over the thing.
  if (k === 'steam-puff') return { kind: 'steam-puff' };
  if (k === 'iron-rack') return { kind: 'iron-rack' };
  m = /^pole-(\d+)(-half)?$/.exec(k);
  if (m) return { kind: 'fisher-pole', n: Number(m[1]), half: Boolean(m[2]) };
  // The marks of a ruler on a gap of the bridge, the glow over the far bank, and the glow of a
  // counted unit (#71).
  m = /^(ruler|over)-(\d+)$/.exec(k);
  if (m) return { kind: m[1], n: Number(m[2]) };
  // A row of n plank outlines for the guess at the bridge, or the same row filled (#90).
  m = /^gap-frame-(\d+)(-dim|-thin)?$/.exec(k);
  if (m) return { kind: 'gap-frame', n: Number(m[1]), dim: m[2] === '-dim', thin: m[2] === '-thin' };
  m = /^demo-gap-(\d+)$/.exec(k);
  if (m) return { kind: 'demo-gap', n: Number(m[1]) };
  m = /^deck-(\d+)-planks$/.exec(k);
  if (m) return { kind: 'deck', n: Number(m[1]), planks: true };
  m = /^plank-row-(\d+)(-on)?$/.exec(k);
  if (m) return { kind: 'plank-row', n: Number(m[1]), on: Boolean(m[2]) };
  if (k === 'unit-glow') return { kind: 'unit-glow' };
  // The small sign at a bed of the healer, with a picture of its herb and no word (#61).
  m = /^herb-(sign|tag)-(ngai|tiato|rauma)$/.exec(k);
  if (m) return { kind: 'herb-sign', herb: m[2], tag: m[1] === 'tag' };
  // A chalk mark on the stem of the woodcutter: a band around the stem (#48); a cut piece of the
  // stem (green), n half blocks long.
  if (k === 'chalk-band') return { kind: 'chalk-band' };
  if (k === 'chalk-old' || k === 'way-hand') return { kind: k };
  m = /^chalk-line-(\d+)$/.exec(k);
  if (m) return { kind: 'chalk-line', n: Number(m[1]) };
  if (k === 'gac') return { kind: 'gac' };
  m = /^piece-(\d+)$/.exec(k);
  if (m) return { kind: 'stem', n: Number(m[1]), green: true };
  // The stem of the woodcutter, n half blocks long: each length that a level gives has a look
  // (#123: the stems of 16 and 24 had no figure, and the stem of grade 5 was not drawn).
  m = /^stem-(\d+)$/.exec(k);
  if (m) return { kind: 'stem', n: Number(m[1]) };
  // The glow of a ring of a piece at its number, and the glow of the short piece (#75).
  if (k === 'ring-glow') return { kind: 'ring-glow' };
  // A place on the stem where a chalk mark can go: a thin yellow band (#91).
  if (k === 'mark-glow') return { kind: 'mark-glow' };
  // The stick of chalk of the woodcutter (#75).
  if (k === 'chalk-stick') return { kind: 'chalk-stick' };
  m = /^piece-glow-(\d+)$/.exec(k);
  if (m) return { kind: 'piece-glow', n: Number(m[1]) };
  // The outline of a piece that the woodcutter lays along another piece (#102).
  m = /^lay-(\d+)$/.exec(k);
  if (m) return { kind: 'lay', n: Number(m[1]) };
  // The things of the ducks, the fish traps, and the drum dance (docs/HAMLET.md).
  m = /^duck-trough-(\d+)$/.exec(k);
  if (m) return { kind: 'duck-trough', n: Number(m[1]) };
  m = /^trough-feed-(\d+)$/.exec(k);
  if (m) return { kind: 'trough-feed', n: Number(m[1]) };
  m = /^lo-(\d+)(-full)?$/.exec(k);
  if (m) return { kind: 'lo', n: Number(m[1]), full: Boolean(m[2]) };
  if (k === 'feed-jar' || k === 'trap-spot' || k === 'bronze-drum') return { kind: k };
  m = /^feast-table-(\d+)-(\d+)-(\d+)$/.exec(k);
  if (m) return { kind: 'feast-table', eggs: Number(m[1]), fish: Number(m[2]), sheaves: Number(m[3]) };
  if (k === 'weir-shut' || k === 'weir-open') return { kind: 'weir', open: k === 'weir-open' };
  // The shard of a broken pot of nhảy lò cò (docs/FOLKGAMES.md).
  if (k === 'shard') return { kind: 'shard' };
  // The goods of a seller on a market day (barter, #26): fish, eggs, or pots on a tray.
  m = /^wares-([a-z]+)-(\d+)$/.exec(k);
  if (m) return { kind: 'wares', goods: m[1], n: Number(m[2]) };
  return null;
}
// The feed of one scoop takes this length of the trough (half blocks): a notch on the side of the
// trough for each fifth scoop, and a bigger notch for each tenth.
export const SCOOP_LENGTH = 0.2;
// The size of the chalk band around the stem (half blocks): the stem is 1 x 1.
export const CHALK_BAND = 1.8;
// The fish of the trap of the fisher jump at this height over the bed of the line (the ducks swim
// at about 1.1).
export const FISH_JUMP = 1.3;
// The seat of the iron horse of Gióng over the ground (half blocks): the height of the hips of
// grown Gióng (#50), so that his feet hang at the sides of the horse.
export const STEED_SEAT = 4;
const RINGS = { 2: 1.6, 5: 2.4, 10: 3.4 }; // the length of a fish trap (half blocks) for its rings
const STAGES = { planted: ['greenPale', 0.8], green: ['green', 1.2], tall: ['greenDeep', 1.7], gold: ['yellow', 1.9] };
// The water of a paddy stands over the ground (WATER.paddy in src/world/terrain.js): a seedling
// rises from under the water.
const PADDY_WATER = 1.1;

const MEAL_BIG = 1.45; // the food of the dinner (#213)
export function workThing(look) {
  switch (look.kind) {
    // A row of seedlings, one on each half block along +x from the first one: young and pale,
    // then green, then tall, then gold.
    case 'seedlings': {
      const [color, h] = STAGES[look.stage] ?? STAGES.planted;
      const parts = [];
      for (let i = 0; i < Math.max(1, Math.min(14, look.n ?? 1)); i++) {
        parts.push(P(`s${i}`, [0.34, h + 0.3, 0.34], color, [i, PADDY_WATER - 0.3 + (h + 0.3) / 2, 0]));
        parts.push(P(`l${i}`, [0.62, 0.16, 0.2], color, [i, PADDY_WATER + h * 0.8, 0]));
      }
      return still(parts, PADDY_WATER + h);
    }
    // A bundle of seedlings (bó mạ): green blades tied with straw, wider for more seedlings.
    case 'seed-bundle': {
      const w = Math.min(0.9, 0.3 + (look.n ?? 1) * 0.06);
      // A bundle is for two hands, so that its size is seen (src/world/carry.js).
      return { ...still([P('blades', [w, 0.9, w], 'green', [0, 0.45, 0]), P('roots', [w * 0.9, 0.15, w * 0.9], 'ochre', [0, 0.07, 0]), P('band', [w + 0.06, 0.12, w + 0.06], 'yellowPale', [0, 0.35, 0])], 0.9), hold: 'front' };
    }
    // A loose bunch of seedlings: a few blades.
    case 'seed-bunch': {
      const w = Math.min(0.6, 0.18 + (look.n ?? 1) * 0.04);
      return still([P('blades', [w, 0.6, w], 'greenPale', [0, 0.3, 0]), P('roots', [w, 0.1, w], 'ochre', [0, 0.05, 0])], 0.6);
    }
    // The long wooden trough of the ducks along +x (a duck for each two half blocks), with a notch
    // on its south side for each fifth scoop of feed and a bigger notch for each tenth.
    case 'duck-trough': {
      const len = Math.max(3, (look.n ?? 1) * 2 + 1);
      const parts = [P('floor', [len, 0.2, 1], 'wood', [len / 2, 0.1, 0]), P('sideN', [len, 0.5, 0.15], 'ochre', [len / 2, 0.25, -0.45]), P('sideS', [len, 0.5, 0.15], 'ochre', [len / 2, 0.25, 0.45]), P('endW', [0.15, 0.5, 1], 'ochre', [0, 0.25, 0]), P('endE', [0.15, 0.5, 1], 'ochre', [len, 0.25, 0])];
      for (let k = 5; k * SCOOP_LENGTH < len - 0.4 && parts.length < 60; k += 5) parts.push(P(`notch${k}`, [0.06, k % 10 ? 0.25 : 0.45, 0.04], 'ink', [0.4 + k * SCOOP_LENGTH, k % 10 ? 0.37 : 0.28, 0.53]));
      return still(parts, 0.5);
    }
    // The feed in the trough: one strip that grows one scoop at a time from the head of the trough.
    case 'trough-feed': {
      const n = look.n ?? 0;
      if (!n) return still([P('none', [0.01, 0.01, 0.01], 'wood', [0, 0, 0])], 0.01);
      const len = n * SCOOP_LENGTH;
      return still([P('feed', [len, 0.18, 0.7], 'yellowPale', [0.4 + len / 2, 0.29, 0]), P('grain', [len, 0.06, 0.4], 'ochre', [0.4 + len / 2, 0.4, 0])], 0.45);
    }
    // The shard of a broken pot: a flat piece of fired clay.
    case 'shard': return still([P('shard', [0.8, 0.12, 0.6], 'vermilionPale', [0, 0.06, 0]), P('edge', [0.5, 0.1, 0.2], 'ochre', [0.1, 0.1, 0.3])], 0.2);
    // The goods of a seller on a flat tray of woven bamboo, in rows of five, so that the child
    // sees how many there are: fish, eggs, or small clay pots.
    case 'wares': {
      const n = Math.max(1, Math.min(20, look.n ?? 1));
      const rows = Math.ceil(n / 5);
      const parts = [P('tray', [3, 0.12, rows * 0.6 + 0.4], 'yellow', [0, 0.06, 0])];
      for (let i = 0; i < n; i++) {
        const at = [-1.2 + (i % 5) * 0.6, 0, -(rows - 1) * 0.3 + Math.floor(i / 5) * 0.6];
        if (look.goods === 'fish') parts.push(P(`fish${i}`, [0.22, 0.18, 0.5], 'ash', [at[0], 0.21, at[2]]));
        else if (look.goods === 'egg') parts.push(P(`egg${i}`, [0.26, 0.32, 0.26], 'paper', [at[0], 0.28, at[2]]));
        else parts.push(P(`pot${i}`, [0.4, 0.4, 0.4], 'vermilionPale', [at[0], 0.32, at[2]]), P(`neck${i}`, [0.24, 0.1, 0.24], 'ochre', [at[0], 0.56, at[2]]));
      }
      return still(parts, 0.6);
    }
    // The clay jar of feed (a vại) by the head of the trough: the child holds it to pour.
    case 'feed-jar': return still([P('body', [1.2, 1.1, 1.2], 'wood', [0, 0.55, 0]), P('belly', [1.35, 0.5, 1.35], 'wood', [0, 0.6, 0]), P('neck', [0.9, 0.2, 0.9], 'ochre', [0, 1.2, 0]), P('feed', [0.7, 0.08, 0.7], 'yellowPale', [0, 1.3, 0])], 1.35);
    // A fish trap (a lờ) of bamboo, lying along +z: a cone with a ring for each fish that it holds.
    case 'lo': {
      const len = RINGS[look.n] ?? 1.2 + look.n * 0.14;
      const parts = [P('cone', [1, 1, len], 'yellow', [0, 0.5, 0]), P('mouth', [1.3, 1.3, 0.2], 'ochre', [0, 0.6, len / 2])];
      for (let i = 0; i < look.n; i++) parts.push(P(`ring${i}`, [1.08, 1.08, 0.08], 'wood', [0, 0.5, -len / 2 + (len * (i + 0.5)) / look.n]));
      if (look.full) parts.push(P('fish', [0.5, 0.35, len * 0.7], 'ashLight', [0, 1.1, 0]), P('fishB', [0.4, 0.3, len * 0.5], 'ash', [0.25, 1.2, -0.1]));
      // A fish trap is held in front, in two hands, so that its rings are seen (src/world/carry.js).
      return { ...still(parts, 1.3), hold: 'front' };
    }
    // A stake in the stream: a spot for a trap.
    case 'trap-spot': return still([P('pole', [0.2, 2.6, 0.2], 'wood', [-0.8, 0.6, 0]), P('top', [0.28, 0.12, 0.28], 'ochre', [-0.8, 1.95, 0])], 2);
    // The small weir of bamboo across the stream: shut, or with its gate open.
    case 'weir': {
      const parts = [P('beam', [8, 0.25, 0.25], 'wood', [0, 1.2, 0])];
      for (let i = 0; i < 9; i++) if (!look.open || i < 3 || i > 5) parts.push(P(`slat${i}`, [0.7, 1.4, 0.2], 'yellow', [-4 + i * 1, 0.5, 0]));
      return still(parts, 1.4);
    }
    // The feast table in the yard: a low table of wood with a tray of eggs, dried fish on a rack, and
    // sheaves of the new rice (each up to a few, so that the table shows what the activities gave).
    case 'feast-table': {
      const parts = [P('top', [5, 0.25, 2.6], 'wood', [0, 0.9, 0]), P('legA', [0.3, 0.8, 0.3], 'ochre', [-2.2, 0.4, -1]), P('legB', [0.3, 0.8, 0.3], 'ochre', [2.2, 0.4, -1]), P('legC', [0.3, 0.8, 0.3], 'ochre', [-2.2, 0.4, 1]), P('legD', [0.3, 0.8, 0.3], 'ochre', [2.2, 0.4, 1])];
      for (let i = 0; i < (look.eggs ?? 0); i++) parts.push(P(`egg${i}`, [0.32, 0.4, 0.32], 'paper', [-2 + (i % 3) * 0.42, 1.23, -0.8 + Math.floor(i / 3) * 0.42]));
      for (let i = 0; i < (look.fish ?? 0); i++) parts.push(P(`fish${i}`, [0.3, 0.2, 1], 'ash', [-0.4 + (i % 5) * 0.4, 1.13, -0.6 + Math.floor(i / 5) * 1.2]));
      for (let i = 0; i < (look.sheaves ?? 0); i++) parts.push(P(`sheaf${i}`, [0.4, 1.1, 0.4], 'yellow', [1.6 + (i % 2) * 0.5, 1.58, -0.9 + Math.floor(i / 2) * 0.6]), P(`band${i}`, [0.44, 0.12, 0.44], 'vermilion', [1.6 + (i % 2) * 0.5, 1.4, -0.9 + Math.floor(i / 2) * 0.6]));
      return still(parts, 2.2);
    }
    // The bronze drum (trống đồng) of the dance: a low wide drum with a star on its face.
    case 'bronze-drum': return still([P('body', [1.6, 0.8, 1.6], 'ochre', [0, 0.4, 0]), P('waist', [1.3, 0.3, 1.3], 'wood', [0, 0.15, 0]), P('face', [1.7, 0.1, 1.7], 'yellow', [0, 0.85, 0]), P('star', [0.5, 0.04, 0.5], 'vermilion', [0, 0.92, 0])], 0.95);
    // A thin bamboo stake at the edge of a plot: one for each row, one for each column.
    case 'plot-stake': return still([P('pole', [0.18, 1.6, 0.18], 'yellow', [0, 0.8, 0]), P('top', [0.24, 0.12, 0.24], 'ochre', [0, 1.62, 0])], 1.7);
    // A counting rod: a stick of bamboo, thick enough to see on a phone at the zoom of the start
    // (more than 4 pixels wide, #61).
    // Thin, as que tính are (#87: the thick rods looked like blocks, and a child could not count
    // them on the mat).
    // A handful of n counting rods side by side, a finger apart, so that a child counts them in the
    // hands (#116).
    case 'rod-hand': {
      const n = Math.max(1, Math.min(9, look.n ?? 1));
      const parts = [];
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.34;
        parts.push(P(`stick${i}`, [0.22, 0.16, 0.9], 'yellow', [x, 0.08, 0]), P(`end${i}`, [0.22, 0.16, 0.08], 'ochre', [x, 0.08, 0.49]));
      }
      return still(parts, 0.18);
    }
    // A counting rod: thin as a que tính, and long enough to count on a phone (#138).
    case 'rod': return still(larger([P('stick', [0.25, 0.2, 1.0], 'yellow', [0, 0.1, 0]), P('endA', [0.25, 0.2, 0.1], 'ochre', [0, 0.1, 0.55]), P('endB', [0.25, 0.2, 0.1], 'ochre', [0, 0.1, -0.55])], look.big, look.big), 0.22 * (look.big ?? 1));
    // Ten rods tied with a red band.
    // A big bundle of ten bundles (grade 5, #101), a box for the rods that are left, and the low
    // table of the teacher.
    case 'rod-bigbundle': return still([P('rods', [1.6, 1.4, 1.6], 'yellow', [0, 0.7, 0]), P('ends', [1.5, 1.3, 1.62], 'ochre', [0, 0.7, 0]), P('band1', [1.7, 1.5, 0.25], 'vermilion', [0, 0.7, -0.4]), P('band2', [1.7, 1.5, 0.25], 'vermilion', [0, 0.7, 0.4])], 1.5);
    // The gifts of the helpers by the house of bà (#205), and her pot at the end of the day.
    case 'herb-pot': {
      const parts = [P('pot', [1.5, 1.1, 1.5], 'vermilion', [0, 0.55, 0]), P('rim', [1.8, 0.25, 1.8], 'ochre', [0, 1.2, 0]), P('soil', [1.3, 0.1, 1.3], 'ink', [0, 1.35, 0])];
      [[-0.4, -0.3, 1.1], [0.4, 0.2, 1.4], [0, 0.45, 0.9], [0.35, -0.4, 1]].forEach(([x, z, h], i) => parts.push(P(`stem${i}`, [0.15, h, 0.15], 'green', [x, 1.35 + h / 2, z]), P(`leafA${i}`, [0.7, 0.2, 0.45], i % 2 ? 'green' : 'greenPale', [x + 0.15, 1.3 + h, z]), P(`leafB${i}`, [0.45, 0.2, 0.6], i % 2 ? 'greenPale' : 'green', [x - 0.15, 1.05 + h, z])));
      return still(parts, 2.8);
    }
    case 'bamboo-bench': {
      const parts = [];
      for (let i = 0; i < 5; i++) parts.push(P(`slat${i}`, [3, 0.25, 0.3], i % 2 ? 'yellow' : 'ochre', [0, 1.1, -0.7 + i * 0.35]));
      for (const x of [-1.2, 1.2]) for (const z of [-0.6, 0.6]) parts.push(P(`leg${x}${z}`, [0.3, 1, 0.3], 'green', [x, 0.5, z]));
      return still(parts, 1.3);
    }
    case 'cook-pot': {
      const parts = [P('fireA', [1.4, 0.25, 0.3], 'wood', [0, 0.15, 0]), P('fireB', [0.3, 0.25, 1.4], 'wood', [0, 0.15, 0]), P('flame', [0.9, 0.6, 0.9], 'vermilion', [0, 0.5, 0]), P('core', [0.5, 0.5, 0.5], 'yellow', [0, 0.5, 0.25])];
      for (const [i, a] of [0, 2.1, 4.2].entries()) parts.push(P(`stone${i}`, [0.7, 0.8, 0.7], 'ash', [Math.cos(a) * 1.05, 0.4, Math.sin(a) * 1.05]));
      parts.push(P('pot', [2.2, 1.3, 2.2], 'ink', [0, 1.45, 0]), P('rim', [2.4, 0.2, 2.4], 'ash', [0, 2.15, 0]), P('rice', [1.8, 0.2, 1.8], 'paper', [0, 2.25, 0]));
      [0, 1, 2].forEach((i) => parts.push(P(`puff${i}`, [0.7 + i * 0.25, 0.5, 0.7 + i * 0.25], 'paper', [i % 2 ? 0.35 : -0.25, 2.9 + i * 0.8, 0])));
      return still(parts, 5);
    }
    case 'rod-box': return still([P('floor', [2.2, 0.1, 2.2], 'wood', [0, 0.05, 0]), P('wallN', [2.2, 0.6, 0.15], 'wood', [0, 0.3, -1.05]), P('wallS', [2.2, 0.35, 0.15], 'wood', [0, 0.18, 1.05]), P('wallW', [0.15, 0.6, 2.2], 'wood', [-1.05, 0.3, 0]), P('wallE', [0.15, 0.6, 2.2], 'wood', [1.05, 0.3, 0])], 0.6);
    // The table of the teacher at grade 5 (TABLE in src/core/world/systems/work.js): a line between the
    // big bundles, the bundles, and the rods.
    // Four low logs across the three rows of the planks at the bridge; each plank lies on one or two.
    case 'pile-logs': return still([1.5, 7.6, 12.6, 15.2].map((x, i) => P(`log${i}`, [0.7, 0.6, 10.4], 'wood', [x, 0.3, 4])), 0.6);
    case 'rod-table': return still([P('top', [4.8, 0.15, 6.6], 'wood', [0, 0.05, 0]), P('rim', [4.9, 0.1, 0.15], 'ochre', [0, 0.1, -3.25]), P('line1', [4.6, 0.04, 0.1], 'ochre', [0, 0.14, -1.4]), P('line2', [4.6, 0.04, 0.1], 'ochre', [0, 0.14, 1.9])], 0.2);
    case 'rod-bundle': return still([P('rods', [0.8, 0.8, 1.5], 'yellow', [0, 0.4, 0]), P('ends', [0.7, 0.7, 1.52], 'ochre', [0, 0.4, 0]), P('band', [0.9, 0.9, 0.3], 'vermilion', [0, 0.4, 0])], 0.9);
    // A reed mat on the ground.
    case 'mat': {
      // The mat (#98): the frame of ten is 5 half blocks long (a rod in the middle of each place,
      // MAT_GAP in src/core/world/systems/work.js), and the rods over ten lie beside it, at x 5.9 and
      // 6.9.
      // The large mat (K and grade 1, #241) has one column over ten, where the sticks lie across.
      const [wide, mid] = look.big ? [6.6, 2.9] : [7.9, 3.55];
      const parts = [P('mat', [wide, 0.08, 3.6], 'yellowPale', [mid, 0.04, 1.5]), P('edgeN', [wide, 0.1, 0.2], 'ochre', [mid, 0.05, -0.3]), P('edgeS', [wide, 0.1, 0.2], 'ochre', [mid, 0.05, 3.3])];
      // A frame of ten (#69): two rows of five places (matSlot in src/core/world/systems/work.js),
      // so that a child sees the empty places and the full rows. A rod over ten lies outside it.
      if (look.frame && look.n) {
        // g places (#101): the outline of each place, five in the first row and the rest in the
        // second, as the rods lie (matSlot).
        for (let i = 0; i < look.n; i++) {
          const x = (i % 5) + 0.5;
          const z = i < 5 ? 0.7 : 2.5;
          parts.push(P(`n${i}`, [0.9, 0.1, 0.08], 'ochre', [x, 0.09, z - 0.8]), P(`s${i}`, [0.9, 0.1, 0.08], 'ochre', [x, 0.09, z + 0.8]), P(`w${i}`, [0.08, 0.1, 1.6], 'ochre', [x - 0.45, 0.09, z]), P(`e${i}`, [0.08, 0.1, 1.6], 'ochre', [x + 0.45, 0.09, z]));
        }
      } else if (look.frame) {
        for (let c = 0; c <= 5; c++) parts.push(P(`col${c}`, [0.1, 0.1, 3.2], 'ochre', [c, 0.09, 1.5]));
        parts.push(P('mid', [5, 0.1, 0.1], 'ochre', [2.5, 0.09, 1.5]));
        parts.push(P('top', [5, 0.1, 0.1], 'ochre', [2.5, 0.09, -0.1]), P('bottom', [5, 0.1, 0.1], 'ochre', [2.5, 0.09, 3.1]));
      }
      return still(larger(parts, look.big), 0.1);
    }
    // The glow of an empty place of the mat after a count (#69): a ring of light around the place.
    case 'place-glow': return still(larger([P('n', [0.9, 0.12, 0.1], 'vermilion', [0, 0.12, -0.75]), P('s', [0.9, 0.12, 0.1], 'vermilion', [0, 0.12, 0.75]), P('w', [0.1, 0.12, 1.6], 'vermilion', [-0.42, 0.12, 0]), P('e', [0.1, 0.12, 1.6], 'vermilion', [0.42, 0.12, 0])], look.big), 0.15);
    // A coil of straw rope.
    case 'band': return still([P('coil', [0.9, 0.3, 0.9], 'ochre', [0, 0.15, 0]), P('hole', [0.4, 0.32, 0.4], 'wood', [0, 0.16, 0]), P('end', [0.2, 0.2, 0.6], 'ochre', [0.5, 0.1, 0.4])], 0.35);
    // A lump of iron ore; red hot in the forge.
    // The ore on its rock (#202): a dark rock, and on it a lump with red and orange spots. bare: the rock
    // after the child took the lump; lump: the lump that flies to its counter.
    case 'ore-rock': return still([
      ...(look.lump ? [] : [P('rock', [3, 1.3, 2.6], 'ash', [0, 0.65, 0]), P('rock2', [1.6, 0.9, 1.6], 'ash', [-1.7, 0.45, 0.8]), P('rock3', [1.2, 0.7, 1.3], 'ashLight', [1.6, 0.35, -0.9])]),
      ...(look.bare ? [] : [
        P('lump', [1.8, 1.4, 1.6], 'wood', [0.1, 1.95, 0]),
        P('spotA', [0.6, 0.55, 1.7], 'vermilion', [-0.3, 2.1, 0]), P('spotB', [1.9, 0.5, 0.5], 'ochre', [0.1, 1.75, 0.35]), P('spotC', [0.6, 1.5, 0.6], 'vermilion', [0.55, 1.97, -0.3]),
        P('spotD', [0.5, 0.5, 1.7], 'yellow', [0.6, 2.2, 0]), P('spotE', [1.9, 0.4, 0.5], 'vermilion', [0.1, 2.3, -0.35]),
      ]),
    ], look.bare ? 1.3 : 2.7, 1.6);
    case 'ore': return still([P('lump', [0.8, 0.55, 0.7], look.hot ? 'vermilion' : 'ash', [0, 0.28, 0]), P('grain', [0.4, 0.3, 0.4], look.hot ? 'yellow' : 'ink', [0.15, 0.5, 0.1]), P('chip', [0.3, 0.25, 0.3], look.hot ? 'vermilionPale' : 'ashLight', [-0.3, 0.15, -0.2])], 0.7);
    // The hearth of the iron horse (#126): a low clay hearth with a grate on top for the lumps, and a
    // fire mouth on each long side, so that the fire shows from each turn of the view.
    case 'hearth': return still([P('base', [3.4, 0.9, 2.4], 'vermilionPale', [0, 0.45, 0]), P('grate', [3.2, 0.1, 2.2], 'ink', [0, 0.92, 0]), P('mouthS', [1.4, 0.5, 0.1], 'vermilion', [0, 0.4, 1.22]), P('fireS', [0.7, 0.3, 0.1], 'yellow', [0, 0.32, 1.24]), P('mouthN', [1.4, 0.5, 0.1], 'vermilion', [0, 0.4, -1.22]), P('fireN', [0.7, 0.3, 0.1], 'yellow', [0, 0.32, -1.24])], 1);
    // The bellows of the forge: a box of wood with a pole to push.
    case 'bellows': return still([P('box', [1, 0.8, 1.4], 'wood', [0, 0.4, 0]), P('lid', [1.05, 0.12, 1.45], 'ochre', [0, 0.84, 0]), P('pole', [0.15, 0.15, 1.2], 'ink', [0, 0.95, -0.9]), P('grip', [0.5, 0.15, 0.15], 'wood', [0, 0.95, -1.5]), P('nozzle', [0.25, 0.25, 0.5], 'ink', [0, 0.3, 0.9])], 1);
    // A wooden bucket of water.
    case 'bucket': return still([P('pail', [0.9, 0.9, 0.9], 'wood', [0, 0.45, 0]), P('water', [0.7, 0.05, 0.7], 'indigoPale', [0, 0.9, 0]), P('handle', [0.1, 0.5, 0.9], 'ink', [0, 1.1, 0])], 1.2);
    // A wooden trough, empty or with water.
    case 'trough': {
      const parts = [P('floor', [3.2, 0.3, 1.6], 'wood', [1.6, 0.15, 1]), P('sideN', [3.2, 0.9, 0.3], 'ochre', [1.6, 0.45, 0.2]), P('sideS', [3.2, 0.9, 0.3], 'ochre', [1.6, 0.45, 1.8]), P('endW', [0.3, 0.9, 1.6], 'ochre', [0, 0.45, 1]), P('endE', [0.3, 0.9, 1.6], 'ochre', [3.2, 0.45, 1])];
      if (look.full) parts.push(P('water', [2.8, 0.05, 1.2], 'indigoPale', [1.6, 0.8, 1]));
      // The steam of warm water (#102): more puffs over the trough after each piece.
      for (let i = 0; i < (look.steam ?? 0); i++) parts.push(P(`steam${i}`, [0.7, 0.5 + i * 0.25, 0.7], 'paper', [0.8 + i * 0.8, 1.4 + i * 0.35, 1 + (i % 2 ? 0.3 : -0.3)]));
      return still(parts, 1 + (look.steam ?? 0) * 0.6);
    }
    // The high fire of the hearth: five flames, and a second picture for the flicker.
    case 'forge-fire': return still([-1, -0.5, 0, 0.5, 1].flatMap((x, i) => {
      const tall = (i + look.phase) % 2 ? 1.5 : 1;
      return [P(`flame${i}`, [0.5, tall, 0.5], 'vermilion', [x, tall / 2, 0]), P(`core${i}`, [0.3, tall * 0.6, 0.3], 'yellow', [x, tall * 0.3, 0.15])];
    }), 1.5);
    case 'forge-bar': {
      const [bar, glow] = look.color ? IRON_COLORS[look.color] : ['ash', null];
      const a = (look.deg * Math.PI) / 180;
      // One arm lies flat, and the other arm goes up at the angle of the bend, in small steps.
      const arm = Array.from({ length: BENT_STEPS }, (_, i) => {
        const d = (i + 0.5) * BENT_STEP;
        return P(`up${i}`, [0.44, 0.34, BENT_STEP + 0.06], bar, [0, 0.17 + Math.sin(a) * d, Math.cos(a) * d]);
      });
      const parts = [P('flat', [0.44, 0.34, 1.3], bar, [0, 0.17, -0.6]), ...arm];
      if (glow) parts.push(P('ember', [0.24, 0.04, 1.1], glow, [0, 0.36, -0.6]));
      return still(parts, 0.4 + Math.sin(a) * BENT_STEPS * BENT_STEP);
    }
    // The iron bar: cold, warm, or hot (bright red, with a glow under it and sparks, #70), with no anvil
    // (it lies in the fire or on the anvil of the world, #209); on the anvil: bent, or a hard blade.
    case 'iron': {
      const anvil = look.bare ? [] : [P('anvil', [1.4, 1, 1.2], 'ink', [0, -0.5, 0]), P('horn', [0.6, 0.3, 0.5], 'ink', [0, -0.15, 0.8])];
      if (look.anvilOnly) return still(anvil, 0.1);
      // The colors of the fire (#102): dark red, cherry red (with the glow and the sparks), orange,
      // and yellow, each brighter than the one before.
      if (look.color) {
        const [bar, glow, ember] = IRON_COLORS[look.color];
        const parts = [P('bar', [0.4, 0.3, 2], bar, [0, 0.15, 0])];
        if (ember) parts.push(P('ember', [0.24, 0.04, 1.6], ember, [0, 0.31, 0]));
        if (glow) parts.push(P('glow', [1, 0.04, 2.4], glow, [0, 0.01, 0]), ...[[0.3, 0.7, -0.5], [-0.25, 0.9, 0.2], [0.15, 1.1, 0.7]].map(([x, y, z], i) => P(`spark${i}`, [0.12, 0.12, 0.12], glow, [x, y, z])));
        return still(parts, glow ? 1.2 : 0.4);
      }
      // A bar of the fair test on a plank of light wood (#159: "the bent bar was a small stack of
      // steps on the dark anvil"): a flat arm, and an arm straight up of `arm` units at its end; the
      // renderer draws boxes with no rotation, so the bend is an L, the clearest bend that boxes can
      // draw. The bar is light grey with the ink outline, on the light plank.
      if (look.arm !== undefined) {
        const flat = 1.6;
        const parts = [P('plank', [1, 0.12, 2.2], 'diep', [0, 0.06, 0]), P('barA', [0.4, 0.3, flat], 'ashLight', [0, 0.27, 0])];
        if (look.arm > 0) parts.push(P('barB', [0.4, look.arm, 0.3], 'ashLight', [0, 0.42 + look.arm / 2, flat / 2 - 0.15]));
        return still(parts, 0.42 + look.arm);
      }
      // A bent bar (#153): one arm flat on the anvil, and the other arm up at the angle of the bend.
      if (look.bent) {
        const deg = look.bent === true ? 60 : look.bent;
        const a = (deg * Math.PI) / 180;
        const steps = Array.from({ length: BENT_STEPS }, (_, i) => {
          const d = (i + 0.5) * BENT_STEP;
          return P(`barB${i}`, [0.4, 0.3, BENT_STEP + 0.06], 'ash', [0, 0.15 + Math.sin(a) * d, Math.cos(a) * d]);
        });
        return still([...anvil, P('barA', [0.4, 0.3, 1.1], 'ash', [0, 0.15, -0.55]), ...steps], 0.3 + Math.sin(a) * BENT_STEPS * BENT_STEP);
      }
      if (look.blade) return still([...anvil, P('blade', [0.5, 0.2, 2.2], 'ashLight', [0, 0.1, 0]), P('grip', [0.35, 0.3, 0.6], 'wood', [0, 0.15, -1.3])], 0.4);
      if (look.horse) {
        // The iron horse for Gióng: a body, a neck and a head, four legs, and a tail.
        const legs = [[-0.25, -0.5], [0.25, -0.5], [-0.25, 0.5], [0.25, 0.5]].map(([x, z], i) => P(`leg${i}`, [0.18, 0.6, 0.18], 'ink', [x, 0.3, z]));
        return still([...anvil, ...legs, P('body', [0.6, 0.45, 1.4], 'ash', [0, 0.8, 0]), P('neck', [0.35, 0.6, 0.35], 'ash', [0, 1.2, 0.6]), P('head', [0.35, 0.3, 0.7], 'ash', [0, 1.55, 0.85]), P('mane', [0.12, 0.5, 0.4], 'vermilion', [0, 1.4, 0.45]), P('tail', [0.15, 0.5, 0.15], 'ink', [0, 0.8, -0.8])], 1.8);
      }
      const g = Math.max(0, Math.min(2, look.glow ?? 0));
      const bar = P('bar', [0.4, 0.3, 2], IRON[g], [0, 0.15, 0]);
      // A cold bar has two dark ends, so that it reads as a bar on the dark hearth too.
      if (g < 2) return still([bar, ...[-0.92, 0.92].map((z, i) => P(`end${i}`, [0.44, 0.34, 0.16], 'ink', [0, 0.15, z]))], 0.4);
      const glow = P('glow', [1, 0.04, 2.4], 'vermilionPale', [0, 0.01, 0]);
      const sparks = [[0.3, 0.7, -0.5], [-0.25, 0.9, 0.2], [0.15, 1.1, 0.7]].map(([x, y, z], i) => P(`spark${i}`, [0.12, 0.12, 0.12], 'vermilionPale', [x, y, z]));
      return still([glow, bar, ...sparks], 1.2);
    }
    // The tool of a calling, standing by itself and big enough to see next to the hero (#136: the
    // child's own hero with the tool of the calling): a hammer, an axe, a net, a scroll, a basket.
    case 'tool': {
      const t = {
        hammer: [P('handle', [0.4, 3.2, 0.4], 'wood', [0, 1.6, 0]), P('head', [1.7, 1, 1], 'ash', [0, 3.4, 0])],
        axe: [P('handle', [0.4, 3.6, 0.4], 'wood', [0, 1.8, 0]), P('blade', [0.3, 1.2, 1.4], 'ashLight', [0, 3.2, 0.6])],
        net: [P('frame', [2.6, 2.6, 0.3], 'paperDeep', [0, 1.6, 0]), P('rim', [2.8, 0.3, 0.35], 'wood', [0, 2.9, 0]), P('handle', [0.3, 1.4, 0.3], 'wood', [0, 3.6, 0])],
        scroll: [P('paper', [0.9, 2.8, 0.9], 'paper', [0, 1.4, 0]), P('tie', [1, 0.3, 1], 'vermilion', [0, 1.4, 0]), P('endA', [1.1, 0.3, 1.1], 'ochre', [0, 0.1, 0]), P('endB', [1.1, 0.3, 1.1], 'ochre', [0, 2.8, 0])],
        basket: [P('body', [2.2, 1.5, 2.2], 'ochre', [0, 0.75, 0]), P('rim', [2.4, 0.25, 2.4], 'wood', [0, 1.45, 0])],
      }[look.item] ?? [];
      return still(t, 4);
    }
    // The iron horse that Gióng rides (#50): a horse of iron as big as grown Gióng, with a red
    // mane. The seat (the top of the back) is at STEED_SEAT over the ground; k: the size of the
    // horse against a horse with its seat at 1.65.
    case 'steed': {
      // The iron horse of Gióng (#180: "a gray table"): a horse of dark iron with lighter edges, a
      // neck that rises to a head with ears and a mane, four legs apart, and a tail. It faces +z, and
      // the seat (STEED_SEAT) is the top of its back.
      const k = STEED_SEAT / 1.7;
      const at = (x, y, z) => [x * k, y * k, z * k];
      const sz = (x, y, z) => [x * k, y * k, z * k];
      const legs = [[-0.3, -0.75], [0.3, -0.75], [-0.3, 0.75], [0.3, 0.75]].flatMap(([x, z], i) => [
        P(`leg${i}`, sz(0.26, 1.0, 0.26), 'ash', at(x, 0.55, z)),
        P(`hoof${i}`, sz(0.32, 0.14, 0.34), 'ink', at(x, 0.07, z)),
      ]);
      return still([
        ...legs,
        P('trunk', sz(0.84, 0.66, 1.9), 'ash', at(0, 1.37, 0)),
        P('back', sz(0.86, 0.06, 1.92), 'ashLight', at(0, 1.71, 0), { mark: true }),
        P('chest', sz(0.74, 0.6, 0.36), 'ash', at(0, 1.42, 1.08)),
        P('neck1', sz(0.5, 0.62, 0.46), 'ash', at(0, 1.92, 1.2)),
        P('neck2', sz(0.44, 0.6, 0.42), 'ash', at(0, 2.38, 1.42)),
        // The head turns at the top of the neck (a nod, #202).
        P('head', [0.01, 0.01, 0.01], null, at(0, 2.6, 1.5)),
        P('skull', sz(0.42, 0.4, 0.86), 'ash', at(0, 0.06, 0.36), { parent: 'head' }),
        P('muzzle', sz(0.36, 0.3, 0.3), 'ink', at(0, -0.04, 0.86), { parent: 'head' }),
        P('eyeL', sz(0.04, 0.1, 0.1), 'ink', at(-0.22, 0.14, 0.36), { mark: true, parent: 'head' }),
        P('eyeR', sz(0.04, 0.1, 0.1), 'ink', at(0.22, 0.14, 0.36), { mark: true, parent: 'head' }),
        P('earL', sz(0.11, 0.32, 0.12), 'ash', at(-0.13, 0.42, 0.06), { parent: 'head' }),
        P('earR', sz(0.11, 0.32, 0.12), 'ash', at(0.13, 0.42, 0.06), { parent: 'head' }),
        P('mane', sz(0.14, 0.72, 0.36), 'ink', at(0, 2.3, 1.18)),
        P('edgeL', sz(0.04, 0.06, 1.9), 'ashLight', at(-0.43, 1.05, 0), { mark: true }),
        P('edgeR', sz(0.04, 0.06, 1.9), 'ashLight', at(0.43, 1.05, 0), { mark: true }),
        P('tailTop', sz(0.18, 0.2, 0.3), 'ink', at(0, 1.6, -1.05)),
        P('tail', sz(0.16, 0.9, 0.2), 'ink', at(0, 1.1, -1.18)),
        // The picture of the notebook (#202: "Ngựa sắt, roi sắt, áo giáp sắt" showed the smith): the
        // whip stands beside the horse, and the armor stands on a pole.
        ...(look.gear ? [
          P('whip', [0.6, 6, 0.6], 'ashLight', [0, 3.6, 8]), P('grip', [0.8, 1.5, 0.8], 'vermilion', [0, 0.75, 8]), P('whipTop', [0.8, 0.7, 0.8], 'ink', [0, 6.9, 8]),
          P('armorPole', [0.4, 2, 0.4], 'wood', [0, 1, -6]), P('armor', [1.4, 3, 2.6], 'ashLight', [0, 3.4, -6]), P('armorNeck', [1.1, 0.5, 1.1], 'ink', [0, 5.1, -6]),
          P('armorBelt', [1.6, 0.5, 2.8], 'vermilion', [0, 2.4, -6]), P('armorL', [1.5, 1.3, 1], 'ash', [0, 4.2, -7.7]), P('armorR', [1.5, 1.3, 1], 'ash', [0, 4.2, -4.3]),
        ] : []),
      ], STEED_SEAT + 1.4 * k);
    }
    // A stake of the fish trap, half in the water.
    // The boat of the ferry puzzle (#104): the skiff with its middle at its point. It is longer than
    // the hero, with room for the hero and one thing (#110: "a tiny boat").
    case 'skiff-mid': return still([P('hull', [2.4, 0.8, 6.4], 'wood', [0, -0.15, 0]), P('rimL', [0.25, 0.35, 6.2], 'ochre', [-1.15, 0.35, 0]), P('rimR', [0.25, 0.35, 6.2], 'ochre', [1.15, 0.35, 0]), P('bow', [1.4, 0.6, 0.5], 'ochre', [0, 0.4, 3.1]), P('stern', [1.6, 0.5, 0.5], 'wood', [0, 0.35, -3.1]), P('seat', [2.1, 0.15, 0.6], 'ochre', [0, 0.3, -1.6])], 0.8);
    // The mark of a side quest: a small paper scroll with a red tie, over the person.
    case 'mark-side': return still([P('scroll', [0.9, 0.5, 0.25], 'paper', [0, 0.25, 0]), P('tie', [0.2, 0.55, 0.3], 'vermilion', [0, 0.25, 0]), P('endA', [0.15, 0.6, 0.3], 'ochre', [-0.48, 0.25, 0]), P('endB', [0.15, 0.6, 0.3], 'ochre', [0.48, 0.25, 0])], 0.6);
    // A clay pot of n bowls: a ring on its side for each bowl, and the water to its level, blue,
    // through the side (no numeral).
    case 'pzpot': {
      const h = 0.28 * look.n;
      const parts = [P('body', [1.1, h, 1.1], 'ochre', [0, h / 2, 0]), P('rim', [1.25, 0.12, 1.25], 'wood', [0, h + 0.06, 0])];
      for (let i = 0; i < look.n; i++) parts.push(P(`bowl${i}`, [1.16, 0.2, 1.16], i < look.level ? 'indigoPale' : 'ochre', [0, 0.14 + i * 0.28, 0]), P(`line${i}`, [1.18, 0.04, 1.18], 'ink', [0, 0.28 * (i + 1), 0], { mark: true }));
      return still(parts, h + 0.2);
    }
    // The jar of the healer: n bowls, the water to its level, and water on the ground when it ran over.
    case 'pzjar': {
      const h = 0.3 * look.n + 0.3;
      const parts = [P('body', [1.3, h, 1.3], 'wood', [0, h / 2, 0]), P('neck', [0.9, 0.2, 0.9], 'ochre', [0, h + 0.1, 0])];
      for (let i = 0; i < look.n; i++) parts.push(P(`bowl${i}`, [1.36, 0.22, 1.36], i < look.level ? 'indigoPale' : 'wood', [0, 0.3 + i * 0.3, 0]), P(`line${i}`, [1.38, 0.04, 1.38], 'ink', [0, 0.3 + 0.3 * (i + 1) - 0.08, 0], { mark: true }));
      if (look.over) parts.push(P('spill', [2.6, 0.04, 2.2], 'indigoPale', [0.4, 0.02, 0.4]), P('top', [0.95, 0.1, 0.95], 'indigoPale', [0, h + 0.2, 0]));
      return still(parts, h + 0.3);
    }
    // The drain at the well: a short channel of stones.
    case 'drain': return still([P('bed', [0.8, 0.1, 2], 'ink', [0, 0.05, 0]), P('sideA', [0.25, 0.25, 2], 'ash', [-0.5, 0.12, 0]), P('sideB', [0.25, 0.25, 2], 'ash', [0.5, 0.12, 0])], 0.3);
    case 'rice-spill': return still([0, 1, 2, 3, 4, 5].map((i) => P(`grain${i}`, [0.12, 0.06, 0.12], 'paper', [Math.cos(i * 1.7) * 0.5, 0.03, Math.sin(i * 2.3) * 0.5])), 0.1);
    // The rack of the smith (#102): two posts and a bar, where a piece cools in the air.
    case 'iron-rack': return still([P('postA', [0.25, 1.4, 0.25], 'wood', [0, 0.7, 0.2]), P('postB', [0.25, 1.4, 0.25], 'wood', [0, 0.7, 2.2]), P('bar', [0.3, 0.2, 2.4], 'ochre', [0, 1.3, 1.2]), P('foot', [1, 0.15, 2.6], 'wood', [0, 0.08, 1.2])], 1.5);
    // The boat of the stakes (#102): a small dugout along +z, low in the water.
    case 'skiff': return still([P('hull', [1.8, 0.7, 4], 'wood', [0, -0.15, 2]), P('rimL', [0.25, 0.3, 3.8], 'ochre', [-0.85, 0.3, 2]), P('rimR', [0.25, 0.3, 3.8], 'ochre', [0.85, 0.3, 2]), P('bow', [1, 0.5, 0.4], 'ochre', [0, 0.35, 3.9]), P('stern', [1.2, 0.4, 0.4], 'wood', [0, 0.3, 0.1])], 0.7);
    // A stake that stands upright in the boat (#119): thin, so that a child counts the stakes.
    case 'stake-rack': return still([P('pole', [0.32, 2.6, 0.32], 'ochre', [0, 1.3, 0]), P('top', [0.38, 0.2, 0.38], 'yellowPale', [0, 2.65, 0])], 2.75);
    // The boat with one small upright stake for each stake on it (the picture of the button).
    case 'boat-load': {
      const n = Math.max(0, Math.min(12, look.n ?? 0));
      const parts = [P('hull', [1.8, 0.7, 4], 'wood', [0, -0.15, 2]), P('rimL', [0.25, 0.3, 3.8], 'ochre', [-0.85, 0.3, 2]), P('rimR', [0.25, 0.3, 3.8], 'ochre', [0.85, 0.3, 2])];
      const step = n > 1 ? Math.min(0.9, 3.4 / (n - 1)) : 0;
      for (let i = 0; i < n; i++) parts.push(P(`s${i}`, [0.3, 2, 0.3], 'ochre', [0, 1.1, 2 - (step * (n - 1)) / 2 + i * step]));
      return still(parts, 2.1);
    }
    // The boat of the fisher (#119): 6 half blocks long, so that a load of stakes stands apart.
    case 'skiff-long': return still([P('hull', [1.8, 0.7, 6], 'wood', [0, -0.15, 3]), P('rimL', [0.25, 0.3, 5.8], 'ochre', [-0.85, 0.3, 3]), P('rimR', [0.25, 0.3, 5.8], 'ochre', [0.85, 0.3, 3]), P('bow', [1, 0.5, 0.4], 'ochre', [0, 0.35, 5.9]), P('stern', [1.2, 0.4, 0.4], 'wood', [0, 0.3, 0.1])], 0.7);
    // A stake that lies in the boat, along +x.
    case 'stake-lie': return still([P('pole', [3.2, 0.32, 0.32], 'ochre', [1.6, 0.16, 0]), P('tip', [0.3, 0.34, 0.34], 'yellowPale', [3.1, 0.17, 0])], 0.4);
    // The pole of the fisher (sào): a long thin bamboo along +z, with a dark band at each end, and a
    // red band at its half at grade 5.
    case 'fisher-pole': {
      const parts = [P('pole', [0.3, 0.3, look.n], 'yellow', [0, 0.15, look.n / 2]), P('endA', [0.36, 0.36, 0.14], 'ink', [0, 0.15, 0.07]), P('endB', [0.36, 0.36, 0.14], 'ink', [0, 0.15, look.n - 0.07])];
      if (look.half) parts.push(P('half', [0.38, 0.38, 0.18], 'vermilion', [0, 0.15, look.n / 2], { mark: true }));
      return still(parts, 0.4);
    }
    // The knot at the end of a length of the pole on the row: a small red float.
    case 'pole-knot': return still([P('knot', [0.5, 0.35, 0.5], 'vermilion', [0, 0.18, 0]), P('stick', [0.1, 0.7, 0.1], 'ink', [0, 0.6, 0])], 1);
    case 'stake': return still([P('pole', [0.55, 4, 0.55], look.set ? 'wood' : 'ochre', [0, 1.2, 0]), P('top', [0.6, 0.2, 0.6], 'yellowPale', [0, 3.25, 0]), P('tie', [0.62, 0.2, 0.62], 'ink', [0, 2.4, 0])], 3.3);
    // The red float at the end of the line of the trap.
    case 'float': return still([P('buoy', [0.8, 0.6, 0.8], 'vermilion', [0, 0.1, 0]), P('flag', [0.12, 1.4, 0.12], 'wood', [0, 0.9, 0]), P('cloth', [0.1, 0.5, 0.6], 'vermilion', [0, 1.4, 0.3])], 1.7);
    // The water of the tide over the line of the trap (n: how high).
    case 'tide': {
      const n = look.n ?? 0;
      const h = 0.08 + n * 0.5;
      return still([P('water', [20, h, 3], n ? 'indigoPale' : 'indigo', [10, h / 2, 0]), P('lineN', [20, h + 0.02, 0.15], 'indigo', [10, h / 2, -1.5]), P('lineS', [20, h + 0.02, 0.15], 'indigo', [10, h / 2, 1.5])], h);
    }
    // Fish in the trap, or fish that swim out through a space and away into the river. They jump at the top of the water
    // (FISH_JUMP over the bed of the line, where the ducks swim), light on the dark water, so that
    // the child sees the catch and the escape (#48).
    // Three big fish jump over the water, one after another (#202: "I don't see fish, only white
    // sticks"): each fish turns around a point under the water, in an arc along the row. They have a
    // blue back, a pale belly, a red tail and fin, and an eye.
    case 'fish-trap': {
      const parts = [];
      for (let i = 0; i < 3; i++) {
        const z = look.in ? 0.9 * (i - 1) : 1 + 1.2 * i;
        const to = { parent: `jump${i}` };
        parts.push(
          P(`jump${i}`, [0.01, 0.01, 0.01], null, [(i - 1) * 3, FISH_JUMP - 1.4, z]),
          P(`back${i}`, [1.9, 0.5, 0.75], 'indigo', [0, 2.75, 0], to),
          P(`belly${i}`, [1.7, 0.45, 0.65], 'paper', [0, 2.35, 0], to),
          P(`nose${i}`, [0.5, 0.6, 0.6], 'indigoPale', [1.1, 2.55, 0], to),
          P(`eyeN${i}`, [0.2, 0.2, 0.86], 'ink', [0.95, 2.75, 0], { ...to, mark: true }),
          P(`tailT${i}`, [0.5, 0.6, 0.2], 'vermilion', [-1.25, 2.95, 0], to),
          P(`tailB${i}`, [0.5, 0.6, 0.2], 'vermilion', [-1.25, 2.3, 0], to),
          P(`fin${i}`, [0.7, 0.4, 0.15], 'vermilion', [0, 3.15, 0], to),
        );
      }
      return { kind: 'jumpers', parts, scale: 1, height: FISH_JUMP + 1, shadow: 0 };
    }
    // A bunch of healing leaves. Each kind has its own shape, so that a child tells them apart also
    // in a dim light (#48): mugwort (ngải) tall and thin, grey-green; perilla (tía tô) wide and
    // flat, red; pennywort (rau má) low round leaves near the ground, green.
    case 'herb': {
      const [a, b] = HERBS[look.herb] ?? HERBS.ngai;
      if (look.herb === 'tiato') return still([P('stem', [0.2, 0.5, 0.2], 'greenDeep', [0, 0.25, 0]), P('leaves', [1.2, 0.2, 1.2], a, [0, 0.55, 0]), P('top', [0.9, 0.2, 0.9], b, [0, 0.75, 0])], 0.85);
      if (look.herb === 'rauma') return still([P('leafA', [0.5, 0.18, 0.5], a, [-0.3, 0.12, -0.2]), P('leafB', [0.5, 0.18, 0.5], b, [0.3, 0.14, -0.1]), P('leafC', [0.5, 0.18, 0.5], a, [0, 0.16, 0.3])], 0.3);
      return still([P('stem', [0.18, 1.5, 0.18], 'greenDeep', [0, 0.75, 0]), P('leafA', [0.5, 0.35, 0.18], a, [0.2, 0.6, 0]), P('leafB', [0.18, 0.35, 0.5], a, [0, 1, 0.2]), P('tip', [0.3, 0.4, 0.3], b, [0, 1.5, 0])], 1.7);
    }
    // A sign at a bed: a post with a board, and on the board the shape of the herb in its tones.
    case 'herb-sign': {
      const [a, b] = HERBS[look.herb] ?? HERBS.ngai;
      // A tag on the back wall of a part of the basket: the board only, on the top of the wall
      // (#61, #64: the basket stands on a stand).
      const y = look.tag ? BASKET_FLOOR + BASKET_WALL - 1 : 0;
      const parts = look.tag ? [P('board', [1.1, 0.9, 0.12], 'paper', [0, 1.45 + y, 0])] : [P('post', [0.2, 1.2, 0.2], 'wood', [0, 0.6, 0]), P('board', [1.1, 0.9, 0.12], 'paper', [0, 1.45, 0]), P('boardX', [0.12, 0.9, 1.1], 'paper', [0, 1.45, 0])];
      // The picture of the leaf: on both faces of the board, and on the cross board of a sign at a
      // bed, so that the picture faces the camera at each turn of the view (#108).
      const faces = look.tag ? [[0, 0.08]] : [[0, 0.08], [0, -0.08], [0.08, 0], [-0.08, 0]];
      faces.forEach(([fx, fz], i) => {
        const across = fx !== 0;
        const box = (w, h) => (across ? [0.04, h, w] : [w, h, 0.04]);
        const at = (u, v) => (across ? [fx, v, u] : [u, v, fz]);
        if (look.herb === 'ngai') parts.push(P(`pic${i}`, box(0.16, 0.7), a, at(0, 1.45 + y)), P(`picTip${i}`, box(0.3, 0.2), b, at(0, 1.75 + y)));
        else if (look.herb === 'tiato') parts.push(P(`pic${i}`, box(0.8, 0.22), a, at(0, 1.3 + y)), P(`picTop${i}`, box(0.55, 0.2), b, at(0, 1.52 + y)));
        else parts.push(P(`picA${i}`, box(0.25, 0.25), a, at(-0.25, 1.25 + y)), P(`picB${i}`, box(0.25, 0.25), b, at(0.05, 1.3 + y)), P(`picC${i}`, box(0.25, 0.25), a, at(0.3, 1.24 + y)));
      });
      return still(parts, 1.9 + y);
    }
    // The basket of the healer, with three parts; full when the healer takes it.
    case 'basket': {
      // Three parts, 1.6 half blocks wide each (#61: a basket where the child sees the count). The
      // front wall is low, so that the bunches that stand in the parts show.
      if (look.low) {
        // The low basket of the hero at the share of the loot: on the ground.
        const parts = [P('floor', [4.8, 0.2, 1.8], 'ochre', [2.4, 0.1, 0.8]), P('wallN', [4.8, 0.7, 0.2], 'ochre', [2.4, 0.35, 0]), P('wallS', [4.8, 0.35, 0.2], 'ochre', [2.4, 0.18, 1.7]), P('wallW', [0.2, 0.7, 1.8], 'ochre', [0, 0.35, 0.8]), P('wallE', [0.2, 0.7, 1.8], 'ochre', [4.8, 0.35, 0.8]), P('div1', [0.15, 0.6, 1.6], 'wood', [1.6, 0.3, 0.8]), P('div2', [0.15, 0.6, 1.6], 'wood', [3.2, 0.3, 0.8])];
        return still(parts, 0.9);
      }
      // The basket of the healer is big (#64: no child found the small one), and it is a giỏ (#89: "it
      // looks like a wood table"): a round woven basket on the ground, with three parts inside, and
      // its own lamp on a pole at the east end, which lights at dusk and at night
      // (src/ui/village.js). The bunches stand on its floor (BASKET_FLOOR, src/core/world/zones.js).
      // The front is lower, so that the bunches that stand in the parts show.
      const f = BASKET_FLOOR;
      const H = BASKET_WALL;
      const low = H * 0.55;
      const parts = [
        P('floor', [4.4, f, 1.6], 'ochre', [2.4, f / 2, 0.8]),
        // The round wall: long sides, short ends, and cut corners.
        P('wallN', [3.6, H, 0.2], 'ochre', [2.4, H / 2, -0.1]), P('wallS', [3.6, low, 0.2], 'ochre', [2.4, low / 2, 1.7]),
        P('wallW', [0.2, H, 0.9], 'ochre', [-0.1, H / 2, 0.8]), P('wallE', [0.2, H, 0.9], 'ochre', [4.9, H / 2, 0.8]),
        P('cornerNW', [0.5, H, 0.45], 'ochre', [0.3, H / 2, 0.1]), P('cornerNE', [0.5, H, 0.45], 'ochre', [4.5, H / 2, 0.1]),
        P('cornerSW', [0.5, low, 0.45], 'ochre', [0.3, low / 2, 1.5]), P('cornerSE', [0.5, low, 0.45], 'ochre', [4.5, low / 2, 1.5]),
        // The weave: bands of a darker strip around the wall, and the rim on the top.
        ...[0.3, 0.65].map((y, k) => P(`bandN${k}`, [3.62, 0.08, 0.24], 'wood', [2.4, y, -0.1], { mark: true })),
        P('bandS', [3.62, 0.08, 0.24], 'wood', [2.4, 0.3, 1.7], { mark: true }),
        P('rimN', [3.7, 0.12, 0.28], 'wood', [2.4, H, -0.1]), P('rimS', [3.7, 0.12, 0.28], 'wood', [2.4, low, 1.7]),
        P('rimW', [0.28, 0.12, 0.95], 'wood', [-0.1, H, 0.8]), P('rimE', [0.28, 0.12, 0.95], 'wood', [4.9, H, 0.8]),
        P('div1', [0.12, low, 1.5], 'wood', [1.6, low / 2, 0.8]), P('div2', [0.12, low, 1.5], 'wood', [3.2, low / 2, 0.8]),
        P('pole', [0.2, 2.6, 0.2], 'wood', [5.35, 1.3, 0]), P('lamp', [0.7, 0.8, 0.7], 'yellowPale', [5.35, 2.9, 0]), P('lampCap', [0.9, 0.15, 0.9], 'wood', [5.35, 3.35, 0]),
      ];
      if (look.full) parts.push(P('leaves', [4.2, 0.4, 1.4], 'green', [2.4, f + 0.3, 0.8]));
      return still(parts, 3.4);
    }
    // A banana leaf on the ground: one dose of the healer lies on it (#101).
    case 'herb-dose': {
      const parts = [P('leaf', [4.2, 0.1, 3.4], 'green', [0, 0.05, 0])];
      Object.keys(HERBS).forEach((herb, row) => {
        for (let i = 0; i < look.n[row]; i++) {
          const x = -1.2 + i * 1.2;
          const z = (row - 1) * 1.05;
          parts.push(P(`low${row}${i}`, [0.8, 0.4, 0.8], HERBS[herb][0], [x, 0.3, z]), P(`top${row}${i}`, [0.45, 0.4, 0.45], HERBS[herb][1], [x, 0.7, z]));
        }
      });
      return still(parts, 1);
    }
    case 'herb-leaf': return still([P('leaf', [5.2, 0.06, 3.8], 'green', [0, 0.03, 0]), P('rib', [5.0, 0.08, 0.12], 'greenPale', [0, 0.05, 0], { mark: true })], 0.1);
    // A small basket of the model of two doses (#101), with a red band so that it is never taken
    // for the basket of the healer (#108).
    case 'basket-small': return still([P('floor', [3.2, 0.12, 1.4], 'ochre', [1.4, 0.06, 0.6]), P('wallN', [3.2, 0.5, 0.15], 'ochre', [1.4, 0.25, -0.1]), P('wallS', [3.2, 0.25, 0.15], 'ochre', [1.4, 0.12, 1.3]), P('wallW', [0.15, 0.5, 1.4], 'ochre', [-0.2, 0.25, 0.6]), P('wallE', [0.15, 0.5, 1.4], 'ochre', [3.0, 0.25, 0.6]), P('band', [3.35, 0.14, 0.2], 'vermilion', [1.4, 0.32, -0.12]), P('bandS', [3.35, 0.1, 0.2], 'vermilion', [1.4, 0.2, 1.32]), P('rim', [3.3, 0.08, 0.2], 'wood', [1.4, 0.5, -0.1])], 0.6);
    // The mat of bà (#213): a reed mat with red edges, and on it the tray (cái mâm) with the food of the day, a
    // bowl of rice at each side, the pot of rice with its steam, and a small oil lamp.
    case 'meal': {
      const parts = [P('mat', [6.6, 0.06, 3.8], 'yellowPale', [0, 0.03, 0]), P('edgeN', [6.6, 0.08, 0.16], 'vermilion', [0, 0.04, -1.82]), P('edgeS', [6.6, 0.08, 0.16], 'vermilion', [0, 0.04, 1.82]), P('stand', [0.35, 0.3, 0.35], 'wood', [-1.1, 0.2, -1.3]), P('dish', [0.5, 0.12, 0.5], 'ochre', [-1.1, 0.4, -1.3])];
      if (!look.food) return still(parts, 0.5);
      parts.push(P('flame', [0.22, 0.4, 0.22], 'yellow', [-1.1, 0.66, -1.3]), P('tray', [2, 0.12, 2], 'ochre', [0, 0.14, 0.1]), P('trayX', [2.3, 0.1, 1.3], 'ochre', [0, 0.14, 0.1]), P('trayZ', [1.3, 0.1, 2.3], 'ochre', [0, 0.14, 0.1]));
      parts.push(P('pot', [1.1, 0.75, 1.1], 'ink', [0.5, 0.45, -1.35]), P('rim', [1.25, 0.12, 1.25], 'ash', [0.5, 0.82, -1.35]), P('potTop', [0.95, 0.14, 0.95], 'paper', [0.5, 0.9, -1.35]));
      [0, 1, 2].forEach((i) => parts.push(P(`puff${i}`, [0.4 + i * 0.16, 0.3, 0.4 + i * 0.16], 'paper', [0.5 + (i % 2 ? 0.2 : -0.12), 1.35 + i * 0.5, -1.35])));
      if (look.food.includes('f')) parts.push(P('plate', [1.15, 0.08, 0.6], 'diep', [0, 0.24, 0.6]), P('fish', [0.75, 0.2, 0.3], 'ochre', [-0.05, 0.36, 0.6]), P('fishBack', [0.55, 0.08, 0.2], 'wood', [-0.05, 0.48, 0.6]), P('tail', [0.2, 0.18, 0.42], 'ochre', [0.45, 0.36, 0.6]), P('eye', [0.08, 0.1, 0.1], 'ink', [-0.36, 0.42, 0.72]));
      if (look.food.includes('e')) parts.push(P('eggDish', [0.75, 0.1, 0.65], 'indigoPale', [-0.45, 0.25, -0.2]), P('eggA', [0.28, 0.32, 0.28], 'paper', [-0.6, 0.42, -0.2]), P('eggB', [0.28, 0.32, 0.28], 'paper', [-0.28, 0.42, -0.2]));
      if (look.food.includes('g')) parts.push(P('dishOfGreens', [0.75, 0.2, 0.7], 'diep', [0.5, 0.3, -0.2]), P('greens', [0.6, 0.16, 0.55], 'green', [0.5, 0.46, -0.2]), P('leaf', [0.3, 0.14, 0.25], 'greenPale', [0.42, 0.58, -0.15]));
      for (const x of [-1.35, 1.35]) {
        parts.push(P(`foot${x}`, [0.34, 0.1, 0.34], 'ashLight', [x, 0.11, 0.55]), P(`bowl${x}`, [0.66, 0.28, 0.66], 'diep', [x, 0.28, 0.55]), P(`band${x}`, [0.7, 0.07, 0.7], 'indigo', [x, 0.36, 0.55]));
        if (look.bowl) parts.push(P(`rice${x}`, [0.52, 0.06 + look.bowl * 0.07, 0.52], 'paper', [x, 0.42 + look.bowl * 0.03, 0.55]));
        else parts.push(P(`in${x}`, [0.5, 0.03, 0.5], 'ash', [x, 0.43, 0.55]));
      }
      // The food is large beside the people, so that a child of six names it on a small screen.
      const [mat, food] = [parts.slice(0, 5), parts.slice(5)];
      const big = food.map((q) => ({ ...q, size: q.size.map((x) => x * MEAL_BIG), at: [q.at[0] * MEAL_BIG, q.at[1] * MEAL_BIG, q.at[2] * (q.at[2] < 0 ? 1.1 : MEAL_BIG)] }));
      return still([...mat, ...big], 3.6);
    }
    // The gift of the teacher in the yard (#213): shut with its lid, and open with ten rods in two rows of five.
    case 'rod-box-shut': return still([P('box', [2.2, 0.6, 2.2], 'wood', [0, 0.3, 0]), P('lid', [2.4, 0.14, 2.4], 'ochre', [0, 0.66, 0]), P('knob', [0.4, 0.16, 0.4], 'vermilion', [0, 0.8, 0])], 0.9);
    case 'rod-box-full': {
      const parts = [P('floor', [2.2, 0.1, 2.2], 'wood', [0, 0.05, 0]), P('wallN', [2.2, 0.5, 0.15], 'wood', [0, 0.25, -1.05]), P('wallS', [2.2, 0.35, 0.15], 'wood', [0, 0.18, 1.05]), P('wallW', [0.15, 0.5, 2.2], 'wood', [-1.05, 0.25, 0]), P('wallE', [0.15, 0.5, 2.2], 'wood', [1.05, 0.25, 0])];
      for (let i = 0; i < 10; i++) parts.push(P(`rod${i}`, [0.13, 0.14, 0.85], i < 5 ? 'vermilion' : 'yellow', [-0.72 + (i % 5) * 0.36, 0.3, i < 5 ? -0.5 : 0.5]));
      return still(parts, 0.7);
    }
    // The small anvil that the smith gives (#213): the hero hits it with the hammer of the belt.
    case 'little-anvil': return still([P('block', [1, 0.8, 1], 'wood', [0, 0.4, 0]), P('foot', [0.5, 0.25, 0.5], 'ink', [0, 0.92, 0]), P('top', [1.2, 0.3, 0.6], 'ash', [0, 1.18, 0]), P('horn', [0.4, 0.18, 0.3], 'ash', [0.75, 1.2, 0])], 1.4);
    // The things that the child helped to make in the days after the story (#214; fresh in data/world/daywork.json).
    case 'made-hoe': return still([P('stick', [3.4, 0.25, 0.25], 'wood', [0, 0.3, 0]), P('neck', [0.4, 0.4, 0.5], 'ink', [1.7, 0.35, 0]), P('blade', [0.3, 0.25, 1.5], 'ash', [1.8, 0.3, 0.9]), P('edge', [0.32, 0.15, 0.2], 'paper', [1.8, 0.3, 1.7])], 0.7);
    case 'made-sickle': return still([P('grip', [1.2, 0.3, 0.3], 'wood', [-1.2, 0.25, 0]), P('a', [0.9, 0.2, 0.35], 'ash', [-0.2, 0.25, 0.1]), P('b', [0.8, 0.2, 0.35], 'ash', [0.55, 0.25, 0.4]), P('c', [0.4, 0.2, 0.8], 'ash', [1.05, 0.25, 0.9]), P('d', [0.3, 0.2, 0.6], 'paper', [0.95, 0.25, 1.5])], 0.6);
    case 'made-plow': return still([P('beam', [4, 0.3, 0.3], 'wood', [0.5, 1.1, 0]), P('post', [0.35, 2.2, 0.35], 'wood', [-1.4, 1.1, 0]), P('hand', [0.9, 0.25, 0.3], 'ochre', [-1.8, 2.2, 0]), P('sole', [1.8, 0.35, 0.5], 'wood', [-0.8, 0.2, 0]), P('share', [0.9, 0.5, 0.8], 'ash', [0.4, 0.3, 0]), P('tip', [0.5, 0.3, 0.4], 'paper', [1, 0.2, 0])], 2.4);
    case 'made-ladder': return still([P('left', [4.6, 0.3, 0.3], 'yellow', [0, 0.25, -0.7]), P('right', [4.6, 0.3, 0.3], 'yellow', [0, 0.25, 0.7]), ...[-1.8, -0.9, 0, 0.9, 1.8].map((x, i) => P(`rung${i}`, [0.25, 0.25, 1.6], 'green', [x, 0.4, 0]))], 0.6);
    case 'made-fence': return still([...[-1.8, -1.08, -0.36, 0.36, 1.08, 1.8].map((x, i) => P(`post${i}`, [0.35, i % 2 ? 2 : 2.3, 0.35], i % 2 ? 'yellow' : 'green', [x, 1.1, 0])), P('low', [4.2, 0.25, 0.25], 'ochre', [0, 0.7, 0.25]), P('high', [4.2, 0.25, 0.25], 'ochre', [0, 1.5, 0.25])], 2.3);
    case 'made-bed': return still([...[0, 1, 2, 3, 4, 5].map((i) => P(`slat${i}`, [4.4, 0.2, 0.34], i % 2 ? 'yellow' : 'ochre', [0, 1, -0.95 + i * 0.38])), ...[[-1.9, -0.8], [1.9, -0.8], [-1.9, 0.8], [1.9, 0.8]].map(([x, z], i) => P(`leg${i}`, [0.35, 0.9, 0.35], 'green', [x, 0.45, z]))], 1.2);
    // A basket with the fish, the crabs, or the shrimps of the row of stakes.
    case 'catch-fish': return still([...catchBasket(), ...[-0.5, 0, 0.5].flatMap((z, i) => [P(`fish${i}`, [1.5, 0.4, 0.4], i % 2 ? 'ash' : 'indigoPale', [i % 2 ? 0.1 : -0.1, 1.05 + i * 0.05, z]), P(`tail${i}`, [0.3, 0.55, 0.2], 'indigo', [i % 2 ? 1 : -1, 1.05 + i * 0.05, z])])], 1.4);
    case 'catch-crab': return still([...catchBasket(), ...[[-0.45, -0.35], [0.45, -0.3], [0, 0.45]].flatMap(([x, z], i) => [P(`crab${i}`, [0.7, 0.35, 0.5], 'wood', [x, 1.05, z]), P(`clawA${i}`, [0.22, 0.3, 0.3], 'vermilion', [x - 0.4, 1.15, z + 0.25]), P(`clawB${i}`, [0.22, 0.3, 0.3], 'vermilion', [x + 0.4, 1.15, z + 0.25])])], 1.4);
    case 'catch-shrimp': return still([...catchBasket(), ...[-0.55, -0.18, 0.18, 0.55].flatMap((z, i) => [P(`shrimp${i}`, [0.8, 0.28, 0.24], 'vermilionPale', [i % 2 ? 0.3 : -0.3, 1.05, z]), P(`tail${i}`, [0.25, 0.4, 0.2], 'vermilion', [i % 2 ? 0.8 : -0.8, 1, z])])], 1.3);
    // A reed mat (chiếu) to lie on (#113: Gióng lies by the house of his mother): long along x.
    case 'sleep-mat': return still([P('mat', [3.6, 0.06, 2], 'yellowPale', [0, 0.03, 0]), P('edgeW', [0.2, 0.08, 2], 'ochre', [-1.7, 0.04, 0]), P('edgeE', [0.2, 0.08, 2], 'ochre', [1.7, 0.04, 0])], 0.08);
    // The mat of the model basket and its two leaves (#108): pale, with red edges.
    case 'model-mat': return still([P('mat', [14.8, 0.05, 4.6], 'paper', [0, 0.025, 0]), P('edgeN', [14.8, 0.08, 0.2], 'vermilion', [0, 0.04, -2.2]), P('edgeS', [14.8, 0.08, 0.2], 'vermilion', [0, 0.04, 2.2])], 0.08);
    // A basket with a place for each bunch, in rows of six (GRID_ROW in src/core/world/systems/work.js),
    // so that one half and one third of the bunches are rows (#101).
    case 'basket-grid': {
      const rows = Math.ceil(look.n / 6);
      const d = rows * 0.8;
      const parts = [P('floor', [5.2, BASKET_FLOOR, d + 0.4], 'ochre', [2.4, BASKET_FLOOR / 2, d / 2 + 0.2]), P('wallN', [5.2, BASKET_WALL, 0.2], 'ochre', [2.4, BASKET_WALL / 2, -0.1]), P('wallS', [5.2, BASKET_WALL * 0.5, 0.2], 'ochre', [2.4, BASKET_WALL * 0.25, d + 0.5]), P('wallW', [0.2, BASKET_WALL, d + 0.6], 'ochre', [-0.2, BASKET_WALL / 2, d / 2 + 0.2]), P('wallE', [0.2, BASKET_WALL, d + 0.6], 'ochre', [5.0, BASKET_WALL / 2, d / 2 + 0.2])];
      for (let i = 0; i < look.n; i++) parts.push(P(`place${i}`, [0.6, 0.04, 0.6], 'yellowPale', [0.4 + (i % 6) * 0.8, BASKET_FLOOR + 0.02, 0.4 + Math.floor(i / 6) * 0.8], { mark: true }));
      return still(parts, 1.2);
    }
    // The wood pile of the woodcutter (#57): two rows of logs on a low rack, so that the place
    // where the sticks go has a picture, not only the light of the cue.
    // The lights of the work at dusk and at night (#65): a lantern on a post (the woodcutter and
    // the other tasks), an oil lamp on a low stand (the teacher), and a torch on the bank (the
    // fisher). The flame is pale, so that it shows in the day too; the view lights it at night.
    case 'work-lamp': return still([P('post', [0.25, 2.6, 0.25], 'wood', [0, 1.3, 0]), P('arm', [0.8, 0.15, 0.15], 'wood', [0.35, 2.5, 0]), P('lamp', [0.6, 0.7, 0.6], 'yellowPale', [0.7, 2.05, 0]), P('cap', [0.75, 0.12, 0.75], 'wood', [0.7, 2.45, 0])], 2.7);
    case 'oil-lamp': return still([P('stand', [0.3, 0.9, 0.3], 'wood', [0, 0.45, 0]), P('dish', [0.8, 0.15, 0.8], 'ochre', [0, 0.95, 0]), P('flame', [0.25, 0.4, 0.25], 'yellowPale', [0, 1.2, 0])], 1.4);
    case 'work-torch': return still([P('pole', [0.25, 2.8, 0.25], 'wood', [0, 1.4, 0]), P('wrap', [0.4, 0.4, 0.4], 'ochre', [0, 2.9, 0]), P('flame', [0.5, 0.6, 0.5], 'yellow', [0, 3.35, 0]), P('core', [0.25, 0.35, 0.25], 'yellowPale', [0, 3.4, 0])], 3.7);
    case 'woodpile': return still([
      P('rack', [3.2, 0.2, 2], 'ink', [1.5, 0.1, 1]),
      P('log1', [3, 0.55, 0.55], 'wood', [1.5, 0.45, 0.4]), P('log2', [3, 0.55, 0.55], 'ochre', [1.5, 0.45, 1]), P('log3', [3, 0.55, 0.55], 'wood', [1.5, 0.45, 1.6]),
      P('log4', [3, 0.55, 0.55], 'ochre', [1.5, 0.95, 0.7]), P('log5', [3, 0.55, 0.55], 'wood', [1.5, 0.95, 1.3]),
      P('ends', [0.08, 0.9, 1.6], 'yellowPale', [0, 0.7, 1]),
    ], 1.25);
    // A fallen bamboo stem, n half blocks long, along +z, with a node at each unit.
    case 'stem': {
      const parts = [];
      // A fallen stem dries yellow, so that it stands out on the grass; a cut stem is green, with
      // a dark ring at each half block.
      const [a, b, ring] = look.green ? ['green', 'greenPale', 'greenDeep'] : ['yellow', 'yellowPale', 'ochre'];
      // The nodes are close to the stem and dark, so that they do not look like chalk marks (#48),
      // and thick enough to count on a phone on a long stem (#138: "the little sections were really
      // hard to count").
      for (let i = 0; i < look.n; i++) parts.push(P(`seg${i}`, [1, 1, 1], i % 2 ? a : b, [0, 0.5, i + 0.5]), P(`node${i}`, [1.08, 1.08, 0.16], ring, [0, 0.5, i + 1]));
      parts.push(P('end', [0.8, 0.8, 0.1], 'yellowPale', [0, 0.5, 0]));
      return still(parts, 0.8);
    }
    // A standing culm of the bamboo clump of the staffs, n half blocks tall, with a dark ring at
    // each half block (the rings are the heights where the hand can slash) and leaves at the top;
    // or a cut piece (cut) that stands where its culm stood.
    case 'culm': {
      const parts = [];
      for (let i = 0; i < look.n; i++) parts.push(P(`seg${i}`, [0.8, 1, 0.8], i % 2 ? 'green' : 'greenPale', [0, i + 0.5, 0]), P(`ring${i}`, [0.9, 0.14, 0.9], 'greenDeep', [0, i + 1, 0]));
      // A cut piece (the staff, where the culm stood) has a pale cut at the top and no leaves.
      if (look.cut) {
        parts.push(P('cut', [0.7, 0.1, 0.7], 'yellowPale', [0, look.n + 0.05, 0]));
        return still(parts, look.n + 0.1);
      }
      parts.push(P('leaves', [2.6, 1.4, 2.6], 'greenPale', [0, look.n + 0.4, 0]), P('leavesTop', [1.4, 1, 1.4], 'green', [0, look.n + 1.4, 0]));
      return still(parts, look.n + 1.9);
    }
    // A small sack of rice tied at the top (the loot of a raid; Era 1 has no coins, #26).
    // A sack of rice of the share is big enough to count from the view of a phone (#167: "small
    // sacks").
    case 'sack': return still([P('sack', [0.95, 0.8, 0.8], 'yellowPale', [0, 0.4, 0]), P('neck', [0.45, 0.25, 0.4], 'yellowPale', [0, 0.9, 0]), P('tie', [0.5, 0.1, 0.45], 'ochre', [0, 0.82, 0])], 1.05);
    // The rest of the loot on a red cloth, when the child puts it down on the way.
    case 'gift': {
      const parts = [P('cloth', [1.4, 0.08, 1.1], 'vermilion', [0, 0.04, 0]), P('knot', [0.3, 0.2, 0.3], 'vermilionPale', [0.6, 0.1, -0.45])];
      for (let i = 0; i < look.n; i++) parts.push(P(`sack${i}`, [0.45, 0.45, 0.4], 'yellowPale', [(i - (look.n - 1) / 2) * 0.55, 0.3, 0]));
      return still(parts, 0.55);
    }
    case 'steam-puff': return still([0, 1, 2, 3].map((i) => P(`puff${i}`, [0.8 + i * 0.2, 0.6, 0.8 + i * 0.2], 'paper', [(i % 2 ? 0.35 : -0.35), 1.2 + i * 0.7, (i % 2 ? -0.2 : 0.2)])), 3.5);
    // A small reed mat for a share of the loot.
    case 'share-mat': {
      const [mat, edge] = MAT_COLORS[look.color] ?? MAT_COLORS.yellow;
      return still([P('mat', [3.4, 0.08, 3.4], mat, [0, 0.04, 0]), P('edgeN', [3.4, 0.1, 0.2], edge, [0, 0.05, -1.65]), P('edgeS', [3.4, 0.1, 0.2], edge, [0, 0.05, 1.65])], 0.1);
    }
    // The things of the small events of the day: each shows its units, so that its size is seen
    // and never written. Stones in a net (one, two, or five), pails of water on a carrying pole,
    // and bowls of rice.
    case 'stones': {
      const n = look.n ?? 1;
      const parts = [];
      for (let i = 0; i < n; i++) {
        const at = [(i % 3 - 1) * 0.55, 0.22 + Math.floor(i / 3) * 0.4, (Math.floor(i / 3) % 2) * 0.3];
        parts.push(P(`stone${i}`, [0.55, 0.45, 0.55], 'ash', at), P(`top${i}`, [0.3, 0.1, 0.3], 'ashLight', [at[0] + 0.05, at[1] + 0.25, at[2]]));
      }
      parts.push(P('net', [Math.min(3, n) * 0.6, 0.08, 0.9], 'ochre', [0, 0.04, 0]));
      // Stones in a net are heavy: two hands (src/world/carry.js).
      return { ...still(parts, 0.6 + Math.floor((n - 1) / 3) * 0.4), hold: 'front' };
    }
    // A bundle of cloth at each end of a carrying pole (quang gánh, #110): the things of a man on the
    // road, across the shoulder.
    case 'bundle-pole': return { ...still([P('pole', [2.2, 0.12, 0.12], 'wood', [0, 1.1, 0]), P('bundleA', [0.7, 0.7, 0.7], 'indigoPale', [-0.9, 0.6, 0]), P('bundleB', [0.7, 0.7, 0.7], 'ochre', [0.9, 0.6, 0])], 1.2), hold: 'yoke' };
    case 'pails': {
      const n = look.n ?? 1;
      const parts = [P('pole', [Math.max(1, n) * 0.8 + 0.4, 0.12, 0.12], 'wood', [0, 1.1, 0])];
      for (let i = 0; i < n; i++) parts.push(P(`pail${i}`, [0.55, 0.6, 0.55], 'wood', [(i - (n - 1) / 2) * 0.8, 0.3, 0]), P(`water${i}`, [0.45, 0.05, 0.45], 'indigoPale', [(i - (n - 1) / 2) * 0.8, 0.62, 0]));
      // Pails go on the carrying pole across the shoulder (đòn gánh, src/world/carry.js).
      return { ...still(parts, 1.2), hold: 'yoke' };
    }
    // A bowl of rice (bát gạo, #26, #42): the measure that every kitchen uses, a bowl of glazed clay
    // on a small foot, full of rice in a low mound.
    // A rice ball (nắm cơm, #94) on a piece of banana leaf: whole, half eaten by the hero, and the
    // last bit after the bite of Nghé.
    case 'rice-ball': return still([P('leaf', [0.7, 0.06, 0.7], 'green', [0, 0.03, 0]), P('rice', [0.5, 0.42, 0.45], 'paper', [0, 0.27, 0])], 0.4);
    case 'rice-ball-half': return still([P('leaf', [0.7, 0.06, 0.7], 'green', [0, 0.03, 0]), P('rice', [0.5, 0.26, 0.45], 'paper', [0, 0.19, 0])], 0.4);
    case 'rice-ball-bit': return still([P('leaf', [0.7, 0.06, 0.7], 'green', [0, 0.03, 0]), P('rice', [0.22, 0.14, 0.2], 'paper', [0.1, 0.13, 0])], 0.4);
    // Five bowls of rice in a row on a wooden tray (#210: sixteen bowls one by one were too many walks).
    case 'rice-tray': {
      const parts = [P('tray', [3.1, 0.1, 0.9], 'wood', [0, 0.05, 0])];
      for (let i = 0; i < look.n; i++) parts.push(P(`bowl${i}`, [0.5, 0.26, 0.5], 'diep', [(i - (look.n - 1) / 2) * 0.6, 0.22, 0]), P(`rice${i}`, [0.38, 0.1, 0.38], 'paper', [(i - (look.n - 1) / 2) * 0.6, 0.38, 0]));
      return { ...still(parts, 0.45), hold: 'front' };
    }
    case 'rice-bowl': return still([P('foot', [0.4, 0.1, 0.4], 'ashLight', [0, 0.05, 0]), P('bowl', [0.7, 0.24, 0.7], 'diep', [0, 0.22, 0]), P('band', [0.74, 0.06, 0.74], 'indigoPale', [0, 0.31, 0]), P('rice', [0.56, 0.1, 0.56], 'paper', [0, 0.38, 0])], 0.44);
    // The mud under the wheel of a stuck cart.
    // With n: one long hole across the view, with a dark pit for each stone in rows of six, at the
    // places of the stones (HOLE_ROW in src/core/world/systems/work.js; #191: the stones fell on
    // the road beside the hole).
    case 'mud': {
      if (!look.n) return still([P('mud', [2.6, 0.06, 2], 'wood', [0, 0.03, 0]), P('wet', [1.6, 0.07, 1.2], 'ink', [0.2, 0.04, 0.1]), P('rut', [0.5, 0.08, 2.2], 'ochre', [-0.8, 0.05, 0])], 0.1);
      const across = Math.min(look.n, HOLE_ROW.long);
      const rows = Math.ceil(look.n / HOLE_ROW.long);
      const x0 = -HOLE_ROW.step * (HOLE_ROW.long - 1) / 2;
      const x1 = x0 + HOLE_ROW.step * (across - 1);
      const z1 = -HOLE_ROW.step * (rows - 1);
      const parts = [P('mud', [x1 - x0 + 1.1, 0.06, -z1 + 1.1], 'wood', [(x0 + x1) / 2, 0.03, z1 / 2])];
      for (let i = 0; i < look.n; i++) parts.push(P(`pit${i}`, [0.62, 0.07, 0.62], 'ink', [x0 + (i % HOLE_ROW.long) * HOLE_ROW.step, 0.04, -Math.floor(i / HOLE_ROW.long) * HOLE_ROW.step]));
      return still(parts, 0.1);
    }
    // A small ditch at the side of a paddy, where the water goes. Its water rises with each bucket
    // (level 0 to 4, #191).
    case 'ditch': {
      const level = look.level ?? 1;
      const water = level ? [P('water', [2.4, 0.07 + level * 0.06, 0.7], 'indigoPale', [0, 0.05 + level * 0.03, 0])] : [];
      return still([P('bed', [2.8, 0.06, 1.2], 'ochre', [0, 0.03, 0]), ...water, P('lip', [2.8, 0.12 + level * 0.05, 0.15], 'wood', [0, 0.06, -0.6])], 0.1);
    }
    // A low pen of woven bamboo for the ducks.
    case 'pen': {
      const parts = [];
      for (const [x, z, w, d] of [[0, -2, 4.4, 0.2], [0, 2, 4.4, 0.2], [-2.2, 0, 0.2, 4], [2.2, 0.8, 0.2, 2.4]]) parts.push(P(`side${x}${z}`, [w, 0.6, d], 'yellow', [x, 0.3, z]));
      return still(parts, 0.6);
    }
    // The mark of a mentor: a red ring on the ground and a small red flag on a stick, where the
    // person points (what matters, the heap, the place).
    case 'mentor-mark': return still([P('ring', [1.4, 0.06, 1.4], 'vermilion', [0, 0.03, 0]), P('hole', [0.9, 0.07, 0.9], 'paper', [0, 0.035, 0]), P('stick', [0.15, 1.6, 0.15], 'wood', [0, 0.8, 0]), P('flag', [0.6, 0.4, 0.08], 'vermilion', [0.3, 1.4, 0])], 1.6);
    // A chalk mark on the stem: a red band around the stem, much larger than the stem, so that it
    // shows on the top and on the sides (#48).
    case 'chalk-stick': return still([P('stick', [0.3, 0.3, 1.1], 'ashLight', [0, 0.15, 0]), P('tip', [0.3, 0.3, 0.2], 'vermilion', [0, 0.15, 0.6])], 0.3);
    case 'ring-glow': return still([P('glow', [1.12, 1.12, 0.92], 'yellow', [0, 0.5, 0])], 1.1);
    case 'mark-glow': return still([P('glow', [0.25, CHALK_BAND + 0.1, CHALK_BAND + 0.1], 'yellow', [0, CHALK_BAND / 2 - 0.1, 0])], CHALK_BAND);
    // The outline of a laid piece: an ink frame over a piece of n rings, with a red post at each end.
    case 'lay': return still([P('w', [0.14, 0.14, look.n], 'vermilion', [-0.66, 1.5, look.n / 2]), P('e', [0.14, 0.14, look.n], 'vermilion', [0.66, 1.5, look.n / 2]), P('a', [1.46, 1.6, 0.16], 'vermilion', [0, 0.8, 0.08]), P('b', [1.46, 1.6, 0.16], 'vermilion', [0, 0.8, look.n - 0.08]), P('top', [1.46, 0.08, look.n], 'vermilionPale', [0, 1.62, look.n / 2])], 1.7);
    case 'piece-glow': return still([P('glow', [1.14, 1.14, look.n], 'yellow', [0, 0.5, look.n / 2])], 1.1);
    // A gấc on the bench of the smith (#120): a round red fruit with a bumpy skin and a green stem.
    case 'gac': return still([P('fruit', [0.8, 0.7, 0.8], 'vermilion', [0, 0.4, 0]), P('fruitB', [0.62, 0.9, 0.62], 'vermilion', [0, 0.4, 0]), P('bumpA', [0.16, 0.16, 0.16], 'vermilionPale', [0.38, 0.5, 0.1]), P('bumpB', [0.16, 0.16, 0.16], 'vermilionPale', [-0.2, 0.62, 0.36]), P('bumpC', [0.16, 0.16, 0.16], 'vermilionPale', [0.1, 0.3, -0.4]), P('stem', [0.14, 0.2, 0.14], 'greenDeep', [0, 0.92, 0])], 1);
    case 'chalk-band': return still([P('band', [0.4, CHALK_BAND, CHALK_BAND], 'vermilion', [0, CHALK_BAND / 2 - 0.1, 0])], CHALK_BAND);
    // The chalk of the last try on a new stem (#118): thin and grey, so that the child sees where the
    // last mark was and which way to move it.
    // A hand that goes over the ground beside the bamboo and points along it (+z), as the hand of a person who shows a way (#217).
    case 'way-hand': return still([P('palm', [1.5, 0.6, 1.5], 'diep', [0, 0.9, -0.2]), P('finger', [0.5, 0.5, 1.8], 'diep', [0.4, 0.9, 1.4]), P('fist', [0.9, 0.55, 0.5], 'diep', [-0.3, 0.9, 0.7]), P('thumb', [0.45, 0.45, 1], 'diep', [0.95, 0.95, -0.1]), P('cuff', [1.7, 0.8, 0.9], 'vermilion', [0, 0.9, -1.4])], 1.6);
    case 'chalk-old': return still([P('band', [0.16, CHALK_BAND, CHALK_BAND], 'ash', [0, CHALK_BAND / 2 - 0.1, 0])], CHALK_BAND);
    // A chalk mark across a culm (the height of a slash).
    case 'chalk-line': return still([P('line', [0.3, 0.12, look.n], 'vermilion', [0, 0.1, look.n / 2]), P('a', [0.9, 0.12, 0.2], 'vermilion', [0, 0.1, 0.1]), P('b', [0.9, 0.12, 0.2], 'vermilion', [0, 0.1, look.n - 0.1])], 0.3);
    case 'chalk': return still([P('mark', [1.3, 0.08, 0.25], 'vermilion', [0, 0.45, 0]), P('dotA', [0.25, 0.4, 0.25], 'vermilion', [-0.65, 0.25, 0]), P('dotB', [0.25, 0.4, 0.25], 'vermilion', [0.65, 0.25, 0])], 0.5);
    // Equal bamboo sticks (or staffs) tied into a bundle.
    case 'sticks': {
      const parts = [];
      // Staffs for the men of the village are longer than sticks.
      const long = look.long ? 3.6 : 2.4;
      for (let i = 0; i < look.n; i++) parts.push(P(`stick${i}`, [0.45, 0.45, long], 'green', [(i - (look.n - 1) / 2) * 0.5, 0.25 + (i % 2) * 0.1, 0]));
      // One stick has no band: the rings of its nodes show it as bamboo.
      if (look.n === 1) for (const k of [-1, 1]) parts.push(P(`node${k}`, [0.55, 0.55, 0.12], 'green-deep', [0, 0.25, (k * long) / 4]));
      else parts.push(P('band', [look.n * 0.5 + 0.2, 0.6, 0.3], 'vermilion', [0, 0.3, 0]));
      return still(parts, 0.7);
    }
    default: return null;
  }
}

// The things of a raid (src/core/world/systems/raid.js). Units: half blocks.
export function raidThing(look) {
  switch (look.kind) {
    // A tray of bowls of rice (3 or 5 bowls in a row on a flat tray).
    case 'bowls': {
      const n = look.n ?? 3;
      const parts = [P('tray', [n * 0.9 + 0.3, 0.2, 1.2], 'wood', [0, 0.1, 0]), P('rim', [n * 0.9 + 0.4, 0.12, 0.2], 'ochre', [0, 0.25, 0.55])];
      for (let i = 0; i < n; i++) parts.push(P(`bowl${i}`, [0.7, 0.4, 0.7], 'diep', [(i - (n - 1) / 2) * 0.9, 0.4, 0]), P(`rice${i}`, [0.5, 0.15, 0.5], 'paper', [(i - (n - 1) / 2) * 0.9, 0.65, 0]));
      // A tray of bowls is held in front, in two hands (src/world/carry.js).
      return { ...still(parts, 0.8), hold: 'front' };
    }
    // The pot of Gióng, with the bowls of the ten that is not full yet beside it (the ones).
    case 'rice-pot': {
      const n = look.n ?? 0;
      const parts = [P('pot', [2, 1.6, 2], 'ink', [1, 0.8, 1]), P('rim', [2.2, 0.25, 2.2], 'ash', [1, 1.65, 1]), P('rice', [1.6, 0.2, 1.6], 'paper', [1, 1.75, 1])];
      for (let i = 0; i < n; i++) parts.push(P(`bowl${i}`, [0.6, 0.35, 0.6], 'diep', [2.6 + (i % 5) * 0.75, 0.18 + Math.floor(i / 5) * 0.4, 0.3 + Math.floor(i / 5) * 0.2]));
      return still(parts, 2);
    }
    // A stone of the slingshot, and a rice ball for the creatures of the river.
    case 'riceball': return still([P('ball', [0.6, 0.55, 0.6], 'diep', [0, 0.28, 0]), P('top', [0.4, 0.15, 0.4], 'paper', [0, 0.58, 0]), P('leaf', [0.62, 0.2, 0.3], 'green', [0, 0.1, 0])], 0.6);
    case 'stone': return still([P('stone', [0.5, 0.45, 0.5], 'ash', [0, 0.22, 0]), P('top', [0.3, 0.12, 0.3], 'ashLight', [0.05, 0.47, 0.05]), P('chip', [0.2, 0.2, 0.2], 'ink', [-0.2, 0.15, 0.15])], 0.5);
    // A torch in the air.
    case 'torch': return still([P('stick', [0.25, 0.25, 1.4], 'wood', [0, 0.2, 0]), P('flame', [0.7, 0.7, 0.7], 'vermilion', [0, 0.3, 0.8]), P('core', [0.4, 0.4, 0.4], 'yellow', [0, 0.35, 0.95])], 0.8);
    // A torch that burns on the road.
    case 'fire': return still([P('stick', [0.25, 0.25, 1.4], 'wood', [0, 0.12, 0]), P('flame', [1, 1.2, 1], 'vermilion', [0, 0.7, 0.2]), P('core', [0.5, 0.8, 0.5], 'yellow', [0, 0.8, 0.2])], 1.4);
    // Wet ground: a flat pool of water.
    case 'puddle': {
      const r = look.r ?? 3;
      return still([P('a', [r * 2, 0.06, r * 1.2], 'indigoPale', [0, 0.03, 0], { mark: true }), P('b', [r * 1.2, 0.06, r * 2], 'indigoPale', [0, 0.03, 0], { mark: true }), P('shine', [r * 0.6, 0.08, r * 0.3], 'diep', [r * 0.2, 0.04, -r * 0.3], { mark: true })], 0.1);
    }
    // A distance post by the road: its count as bands, no numeral.
    case 'post': {
      const n = look.n ?? 1;
      // A post that waits for a tap (the prediction before the first shot) has a yellow cap.
      // A post up to the pull of the slingshot (on, #55) is bright: a pale pole and a yellow cap,
      // also at night (a light of the dusk, src/ui/village.js).
      const parts = [P('pole', [0.6, 4.5, 0.6], look.on ? 'diep' : 'wood', [0, 2.25, 0]), P('cap', [0.9, look.lit || look.on ? 0.6 : 0.3, 0.9], look.lit || look.on ? 'yellow' : 'ink', [0, look.lit || look.on ? 4.75 : 4.6, 0])];
      for (let i = 0; i < n; i++) parts.push(P(`band${i}`, [0.7, 0.35, 0.7], 'vermilion', [0, 3.9 - i * 0.6, 0]));
      return still(parts, 4.8);
    }
    // The count of the pull on the road: a ring (#55). It is not the arc. It is wide and bright,
    // with ink, so that a ring at the second or third post shows in the frame of a raid on a phone
    // (#93: a child did not see the ring move between the posts).
    case 'pull-ring': {
      const parts = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        parts.push(P(`m${i}`, [0.75, 0.22, 0.75], 'yellow', [Math.cos(a) * 1.8, 0.11, Math.sin(a) * 1.8]));
      }
      return still(parts, 0.22);
    }
    // A bamboo trap on the road: a frame with a spring; closed after it snaps.
    case 'trap': {
      if (look.sprung) return still([P('frame', [1.4, 0.3, 1.4], 'ochre', [0, 0.15, 0]), P('jawA', [1.4, 0.7, 0.2], 'yellow', [0, 0.4, -0.1]), P('jawB', [1.4, 0.7, 0.2], 'yellow', [0, 0.4, 0.1])], 0.8);
      return still([P('frame', [1.4, 0.2, 1.4], 'ochre', [0, 0.1, 0]), P('jawA', [1.4, 0.2, 0.2], 'yellow', [0, 0.25, -0.6]), P('jawB', [1.4, 0.2, 0.2], 'yellow', [0, 0.25, 0.6]), P('spring', [0.25, 0.4, 0.25], 'vermilion', [0, 0.3, 0])], 0.5);
    }
    // The bar of the gate: up by the gate, or down across the way.
    case 'bar': {
      // A frame: two posts and a beam over them. The bar down closes the gate; the bar up rests under
      // the beam, so that the gate never looks like a tall post (#121: a girl counted it as a post).
      const posts = [P('postA', [0.6, 3.4, 0.6], 'wood', [0, 1.7, -2.4]), P('postB', [0.6, 3.4, 0.6], 'wood', [0, 1.7, 2.4]), P('beam', [0.6, 0.5, 5.6], 'wood', [0, 3.6, 0])];
      if (look.down) return still([...posts, P('bar', [0.7, 0.7, 5.6], 'yellow', [0, 2, 0]), P('tie', [0.8, 0.8, 0.3], 'vermilion', [0, 2, 0])], 3.9);
      return still([...posts, P('bar', [0.7, 0.5, 4.6], 'yellow', [0, 3.05, 0]), P('tie', [0.8, 0.6, 0.3], 'vermilion', [0, 3.05, 0])], 3.9);
    }
    // A spot for a villager: a small straw flag.
    // The line of a post across the road (#151: "he walks between them, hard to tell when he is AT
    // a post"): a row of flat stones; an enemy who stands at the post stands on it. The same at
    // each post, with no number.
    case 'post-line': return still([-1.6, -0.8, 0, 0.8, 1.6].map((x, i) => P(`stone${i}`, [0.55, 0.14, 0.4], i % 2 ? 'ash' : 'paperDeep', [x, 0.07, 0])), 0.14);
    case 'spot': return still([P('pole', [0.2, 2.6, 0.2], 'wood', [0, 1.3, 0]), P('flag', [0.1, 0.8, 1.1], 'yellowPale', [0, 2.2, 0.55]), P('base', [0.8, 0.15, 0.8], 'ochre', [0, 0.07, 0])], 2.6);
    // The cloud that comes down over Gióng at his farewell (#51): round puffs of light paper.
    // The head band of the messenger, in his hands (#198).
    case 'head-band': return { ...still([P('front', [2.4, 0.5, 0.3], 'yellow', [0, 0.4, 1]), P('backSide', [2.4, 0.5, 0.3], 'yellow', [0, 0.4, -1]), P('left', [0.3, 0.5, 2], 'yellow', [-1.05, 0.4, 0]), P('right', [0.3, 0.5, 2], 'yellow', [1.05, 0.4, 0]), P('end', [0.4, 1, 0.3], 'ochre', [0.6, 0, -1.2])], 0.7), hold: 'front' };
    case 'cloud': return still([
      P('mid', [7, 3, 5], 'diep', [0, 1.5, 0]),
      P('left', [4, 2.4, 4], 'diep', [-4.4, 1.1, 0.4]),
      P('right', [4.4, 2.6, 4], 'diep', [4.2, 1.2, -0.4]),
      P('top', [4, 2, 3.4], 'diep', [0.6, 3.6, 0]),
      P('under', [9, 0.6, 4], 'ashLight', [0, 0.1, 0]),
    ], 4.6);
    // The half of the iron whip that falls on the road (#195).
    case 'whip-piece': return still([P('rod', [0.6, 0.6, 5], 'ash', [0, 0.35, 0]), P('ring', [0.85, 0.7, 0.4], 'ashLight', [0, 0.35, 0.2]), P('tip', [0.8, 0.75, 0.6], 'ashLight', [0, 0.35, -2.6]), P('broken', [0.85, 0.75, 0.45], 'yellow', [0, 0.35, 2.6])], 0.6);
    // A jar of water, a brazier of fire, and the small forge (lightning).
    case 'jar': return still([P('body', [1.4, 1.5, 1.4], 'ochre', [0, 0.75, 0]), P('neck', [0.9, 0.3, 0.9], 'wood', [0, 1.6, 0]), P('water', [0.7, 0.05, 0.7], 'indigoPale', [0, 1.76, 0])], 1.8);
    case 'brazier': return still([P('bowl', [1.4, 0.6, 1.4], 'ink', [0, 0.9, 0]), P('leg', [0.3, 0.7, 0.3], 'ink', [0, 0.35, 0]), P('flame', [0.9, 0.9, 0.9], 'vermilion', [0, 1.6, 0]), P('core', [0.5, 0.6, 0.5], 'yellow', [0, 1.7, 0])], 2.1);
    case 'forge': return still([P('base', [2, 1.2, 1.6], 'ash', [0, 0.6, 0]), P('mouth', [0.8, 0.5, 0.1], 'vermilion', [0, 0.7, 0.8]), P('rod', [0.2, 3, 0.2], 'ink', [0.6, 2.7, 0]), P('tip', [0.5, 0.3, 0.5], 'yellow', [0.6, 4.2, 0])], 4.4);
    // The bamboo that Gióng pulls up: a clump, or the pulled stem that lies on the ground.
    case 'bamboo': {
      if (look.hole) return still([P('hole', [2.2, 0.1, 2.2], 'wood', [0, 0.05, 0]), P('earthA', [0.8, 0.4, 0.7], 'wood', [1.4, 0.2, 0.5]), P('earthB', [0.6, 0.35, 0.8], 'ochre', [-1.3, 0.18, -0.6]), P('earthC', [0.7, 0.3, 0.5], 'wood', [0.2, 0.15, 1.4])], 0.5);
      if (look.pulled) return still([P('hole', [1.6, 0.1, 1.6], 'wood', [0, 0.05, 0]), P('stem', [0.6, 0.6, 7], 'green', [0, 0.3, 3.5]), P('leaves', [1.4, 0.6, 1.6], 'greenPale', [0, 0.4, 7.2])], 0.7);
      // The golden bamboo of Sóc Sơn (#202): four stems with joints, and leaves on the way up.
      if (look.gold) {
        const gold = [[-0.9, 7.4, 0.3], [0, 9, -0.3], [0.8, 8.2, 0.5], [0.3, 6, 1.1]].flatMap(([x, h, z], i) => [
          P(`stem${i}`, [0.42, h, 0.42], i % 2 ? 'yellow' : 'yellowPale', [x, h / 2, z]),
          ...[0.22, 0.44, 0.66].map((k, n) => P(`joint${i}${n}`, [0.54, 0.16, 0.54], 'ochre', [x, h * k, z])),
          P(`top${i}`, [1.5, 0.7, 1.3], i % 2 ? 'greenPale' : 'yellowPale', [x + (i % 2 ? 0.4 : -0.4), h - 0.3, z]),
          P(`leaf${i}`, [1.2, 0.35, 0.7], 'greenPale', [x + (i % 2 ? 0.7 : -0.7), h * 0.72, z + 0.2]),
        ]);
        return still(gold, 9);
      }
      const parts = [];
      for (let i = 0; i < 3; i++) parts.push(P(`stem${i}`, [0.5, 7 + i, 0.5], i === 1 ? 'green' : 'greenDeep', [(i - 1) * 0.6, (7 + i) / 2, (i % 2) * 0.4]));
      parts.push(P('leaves', [2.4, 1.2, 2.4], 'greenPale', [0, 8, 0.2]));
      // The roots under the clump, for the moment when it comes out of the ground (#195).
      if (look.roots) parts.push(P('roots', [2, 1.4, 1.6], 'wood', [0, -0.7, 0.2]), P('rootTips', [1.2, 0.8, 1], 'ochre', [0, -1.7, 0.2]));
      return still(parts, 8.6);
    }
    default: return null;
  }
}

// The framing of the picture of a print of the notebook (#113: the print of the rods showed an
// empty white picture): a figure with a head shows its head and shoulders (bust), and a thing
// shows whole (full).
// A person has the head and the shoulders; an animal or a thing is whole, from its usual side
// (#162: the dog and the frog were the close part of a head, src/world/portraits.js printView).
export function printFraming(look) {
  const f = figureOf(look ?? {}, 'coarse');
  return f.kind === 'biped' && (f.parts ?? []).some((p) => p.name === 'head' || p.name === 'skull') ? 'bust' : 'print';
}

// The small ribbon of Tết (#223): a band around the neck, and a bow on top of the head, where the camera sees it.
const RIBBONS = {
  nghe: { fine: [[6.3, 0.9, 0.9], [0, 6.2, 3.9], [0, 2.9, 0.4], 1.2], coarse: [[2.3, 1.95, 0.35], [0, 2.6, 1.45], [0, 0.95, 0.5], 0.5] },
  duck: { fine: [[1.7, 0.6, 1.7], [0, 2, 1.6], [0, 4.75, 1.8], 0.8], coarse: [[0.75, 0.2, 0.75], [0, 0.55, 0.5], [0, 1.2, 0.6], 0.25], flat: true },
  duckling: { fine: [[0.8, 0.22, 0.8], [0, 1.55, 0.55], [0, 0.7, 0], 0.32], coarse: [[0.8, 0.22, 0.8], [0, 1.55, 0.55], [0, 0.7, 0], 0.32] },
};
// The hat of feathers of a king and of his people, as on the old bronze drums (#225): a ring, and tall feathers behind it.
function withFeathers(f, color, fine) {
  const k = fine ? 1 : 0.31; // the fine person is on a grid of quarter blocks
  const at = { parent: 'head' };
  const list = [-3, -1.5, 0, 1.5, 3].map((x, i) => P(`feather${i}`, [1.1 * k, (6 - Math.abs(x) * 0.7) * k, 0.6 * k], i % 2 ? 'vermilion' : 'diep', [x * k, (6.6 - Math.abs(x) * 0.35) * k, -1.6 * k], at));
  const under = f.grid === 0.25 ? ['hairline', 'skullTop'] : []; // nobody can see these parts under the ring
  return { ...f, parts: [...f.parts.filter((p) => !under.includes(p.name)), P('featherRing', [9.2 * k, 1.2 * k, 9.2 * k], color, [0, 2.9 * k, 0], at), ...list], height: f.height + 4 * k };
}
// A monkey (#225) is a small person in brown fur, with round ears and a long tail.
const FUR = { skin: 'yellowPale', top: 'ochre', bottom: 'ochre', topKind: 'robe', bottomKind: 'trousers', hair: 'short', hairColor: 'ochre', face: 2, child: true, scale: 0.5 };
function monkey(look, detail) {
  const fine = detail !== 'coarse';
  const f = figureOf({ ...FUR, item: look.item, carried: look.carried }, detail);
  const k = fine ? 1 : 0.31;
  const at = { parent: 'head' };
  const ears = [-1, 1].flatMap((s) => [P(`ear${s}`, [1.6 * k, 2.4 * k, 1.2 * k], 'ochre', [s * 6.2 * k, 0.6 * k, 0], at), P(`earIn${s}`, [0.4 * k, 1.4 * k, 1.3 * k], 'yellowPale', [s * 7 * k, 0.6 * k, 0], at)]);
  const hip = (fine ? 6 : 2.1);
  return { ...f, parts: [...f.parts, ...ears, P('tail', [0.9 * k, 0.9 * k, 4.6 * k], 'ochre', [0, hip + 0.6 * k, -4 * k]), P('tailUp', [0.9 * k, 4.4 * k, 0.9 * k], 'ochre', [0, hip + 2.6 * k, -6 * k])] };
}
function withRibbon(f, kind, fine) {
  const r = RIBBONS[kind];
  if (!r) return f;
  const [size, at, bow, s] = fine ? r.fine : r.coarse;
  const on = r.flat ? {} : { parent: 'head' };
  return { ...f, parts: [...f.parts, P('ribbon', size, 'vermilion', at), ...[-1, 1].map((k) => P(`bow${k}`, [s, s * 0.8, s * 0.7], 'vermilion', [bow[0] + k * s * 0.75, bow[1], bow[2]], on)), P('bowKnot', [s * 0.6, s * 0.6, s * 0.8], 'yellow', bow, on)] };
}

// The figure of a look from data/figures.json. detail: 'fine' (the people and animals on a grid of
// quarter blocks, src/world/fine.js) or 'coarse' (the parts of this file, for far figures). Things
// have one level.
export function figureOf(look, detail = 'fine') {
  const fine = detail !== 'coarse';
  if (look.feathers) return withFeathers(figureOf({ ...look, feathers: null }, detail), look.feathers, fine);
  if (look.kind === 'monkey') return monkey(look, detail);
  if (look.ribbon) return withRibbon(figureOf({ ...look, ribbon: false }, detail), look.kind, fine);
  // A thing in the hands of a person: the figure of the thing itself (src/world/carry.js).
  if (look.carried && !look.carriedFigure && !TOOLS.has(look.item)) {
    const thing = figureOf(look.carried, 'coarse');
    if (thing.kind !== 'biped') look = { ...look, carriedFigure: thing };
  }
  const thing = workThing(look) ?? raidThing(look) ?? tetThing(look);
  if (thing) return thing;
  if (look.kind === 'plank') return plank(look.n);
  if (look.kind === 'plank-ghost') return plankGhost(Boolean(look.on));
  if (look.kind === 'plank-row') return plankRow(look.n, Boolean(look.on));
  if (look.kind === 'demo-gap') return demoGap(look.n);
  if (look.kind === 'gap-frame') return gapFrame(look.n, look.dim, look.thin);
  if (look.kind === 'gap') return gapMarks(look.n);
  if (look.kind === 'ruler') return rulerMarks(look.n);
  if (look.kind === 'over') return overGlow(look.n);
  if (look.kind === 'unit-glow') return unitGlow();
  if (look.kind === 'deck') return deck(look.n, look.w, Boolean(look.planks));
  if (look.kind === 'nghe') return fine ? ngheFine() : nghe();
  if (look.kind === 'duck') {
    // A duck of the feeding stands out a little (size); a big duck (it eats twice the share of a
    // small duck) is half as big again.
    const f = fine ? duckFine(look.coat) : duck(look.coat);
    const k = (look.size ?? 1) * (look.big ? 1.5 : 1);
    // A duck in the arms is held with two hands (src/world/carry.js).
    return { ...f, hold: 'front', ...(k === 1 ? {} : { scale: f.scale * k }) };
  }
  if (look.kind === 'serpent') return serpent(look);
  if (look.kind === 'chicken') return fine ? chickenFine(look) : chicken(look);
  if (look.kind === 'fish') {
    const f = fine ? fishFine() : fish();
    // The fish of a sign is large and red, so that a child sees it on a phone (#233).
    return look.sign ? { ...f, scale: f.scale * 2, parts: f.parts.map((q) => (/^ash/.test(q.color) ? { ...q, color: 'vermilion' } : q)) } : f;
  }
  if (look.kind === 'buffalo') return fine ? buffaloFine() : buffalo();
  if (look.kind === 'dog') return fine ? dogFine() : dog();
  if (look.kind === 'pot') return pot(Boolean(look.broken));
  if (look.kind === 'grass') return grass();
  if (look.kind === 'owl') return owl();
  if (look.kind === 'cart') return cart();
  if (look.kind === 'ferry') return ferryBoat();
  if (look.kind === 'bird') return bird();
  if (look.kind === 'egret') return egret();
  if (look.kind === 'lantern') return lantern(Boolean(look.lit));
  if (look.kind === 'duckling') return duckling();
  if (look.kind === 'frog') return frog();
  if (look.kind === 'lily-pad') return lilyPad();
  if (look.kind === 'kingfisher') return kingfisher();
  if (look.kind === 'golden-shoot') return goldenShoot();
  if (look.kind === 'puddle') return puddle();
  if (look.kind === 'piece') return pieceBase(look.rx, look.rz, look.square, look.dark);
  if (look.kind === 'banh-chung') return banhChung();
  return fine ? personFine(look) : person(look);
}
