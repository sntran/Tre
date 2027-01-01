// The animation of characters made of parts: a small state machine and the pose of each state.
// Pure, no WebGL. The renderer puts the pose on the parts.
//
// States: idle, walk, run, graze (four legs, after some idle time), rest (sit or lie down),
// wave (a person waves an arm), swim (a float or a serpent in the water). want 'shake': Nghé
// shakes its head (no); 'stretch': Nghé stretches its neck toward something; 'horns': Nghé
// lowers its horns; 'lift': a person lifts the right arm high; 'point': a person points to the
// front (a mentor); 'crouch' and 'jump': the hero before a jump and in the air; 'pole': a
// ferryman pushes his pole; 'eat': a person sits and eats. The fine figures (src/world/fine.js)
// have knees and feet: a knee bends while its leg swings through, the heel lifts behind, and the
// head bobs a little with each step. The coarse figures have no shins and no feet, so these
// rotations change nothing on them.

export const GAIT = Object.freeze({ walk: 0.4, run: 5.5, graze: 1.6 });

export function createAnimator(kind) {
  return { kind, state: 'idle', phase: 0, idle: 0, rest: 0, graze: 0, wave: 0, time: 0 };
}

// input: { speed (units a second), dt, want: 'rest' | 'wave' | 'reach' | null, lookAt (radians, head turn),
// hold: the way a biped holds a thing in the hands (src/world/carry.js) or null }.
// Return the pose: { state, rot: { part: [x, y, z] }, lift, lean, sink }.
export function animate(a, input) {
  const dt = input.dt ?? 0;
  const speed = input.speed ?? 0;
  a.time += dt;
  const moving = speed > GAIT.walk;
  a.idle = moving ? 0 : a.idle + dt;
  const k = (t) => Math.min(1, dt * t);
  const wantRest = (input.want === 'rest' || input.want === 'eat') && !moving;
  const riding = input.want === 'ride';
  const happy = input.want === 'happy';
  a.rest += ((wantRest ? 1 : 0) - a.rest) * k(wantRest ? 1.5 : 4);
  a.wave += ((input.want === 'wave' && !moving ? 1 : 0) - a.wave) * k(6);
  const grazing = a.kind === 'quadruped' && !moving && a.idle > GAIT.graze && !wantRest;
  a.graze += ((grazing ? 1 : 0) - a.graze) * k(3);
  if (a.rest > 0.5) a.state = 'rest';
  else if (moving) a.state = speed > GAIT.run ? 'run' : 'walk';
  else if (a.graze > 0.5) a.state = 'graze';
  else if (a.wave > 0.5) a.state = 'wave';
  else a.state = a.kind === 'float' || a.kind === 'serpent' ? 'swim' : 'idle';
  const s = Math.min(1, speed / 4.5);
  a.phase += dt * speed * 1.9;
  const rot = {};
  let lift = 0;
  let lean = 0;
  let sink = 0;
  if (a.kind === 'biped') {
    const sw = Math.sin(a.phase) * 0.55 * s;
    // On the back of Nghé the legs go to the sides and stay still.
    rot.legL = riding ? [-0.6, 0, -0.5] : [sw - a.rest * 1.4, 0, 0];
    rot.legR = riding ? [-0.6, 0, 0.5] : [-sw - a.rest * 1.4, 0, 0];
    // The knee of a leg behind bends as it swings through (a leg behind has a positive angle), and
    // its heel lifts; the knees bend to sit and to ride.
    const knee = (leg) => Math.max(0, leg) * 0.8 + a.rest * 1.4 + (riding ? 0.9 : 0);
    rot.shinL = [knee(sw), 0, 0];
    rot.shinR = [knee(-sw), 0, 0];
    rot.footL = [-Math.max(0, sw) * 0.35, 0, 0];
    rot.footR = [-Math.max(0, -sw) * 0.35, 0, 0];
    rot.armL = [-sw * 0.8, 0, 0];
    rot.armR = [sw * 0.8 - a.wave * 0.2, 0, -a.wave * (1.9 + Math.sin(a.time * 8) * 0.35)];
    // A thing in the hands (src/world/carry.js): both arms forward for a thing in front of the
    // chest, the right hand up at the shoulder for a long thing or the carrying pole. The walk keeps
    // the arms there; a thing in one hand swings with the arm.
    if (input.hold === 'front') {
      rot.armL = [-1.15, 0, -0.3];
      rot.armR = [-1.15, 0, 0.3];
    } else if (input.hold === 'shoulder' || input.hold === 'yoke') rot.armR = [-2.5, 0, 0.35];
    // A thing in one hand: the arm a little to the front, so that the thing is seen.
    else if (input.hold === 'hand') rot.armR = [-0.55 + sw * 0.3, 0, 0.15];
    // A pick-up or a put-down: the person bends a little toward the thing, and the arms reach.
    if (input.want === 'reach') {
      rot.armL = [-0.9, 0, -0.2];
      rot.armR = [-0.9, 0, 0.2];
    }
    // Point: the right arm goes out to the front, a little down, toward what matters (a mentor).
    if (input.want === 'point') {
      rot.armR = [-1.35, 0, 0.1];
      rot.head = [0.12, 0, 0];
    }
    // Eat: sitting, the right hand goes up to the mouth and down again (a rice ball in a break, #94).
    if (input.want === 'eat') {
      rot.armR = [-1.6 + Math.sin(a.time * 4) * 0.35, 0, 0.35];
      rot.armL = [-0.9, 0, -0.2];
    }
    // Lift: the arm with the staff goes up high (the general before a big blow).
    if (input.want === 'lift') rot.armR = [-2.9 + Math.sin(a.time * 6) * 0.08, 0, 0];
    // Pole: the ferryman pushes his pole down and back in time with the boat, with both hands.
    if (input.want === 'pole') {
      const push = Math.sin(a.time * 2.4);
      rot.armR = [-1.1 + push * 0.45, 0, 0.15];
      rot.armL = [-1.3 + push * 0.45, 0, -0.35];
      // The pole leans back from the hands, so that its foot pushes on the bed behind the boat.
      rot.item = [1.1 - push * 0.45 + 0.4, 0, 0];
      lean = 0.15 + Math.max(0, push) * 0.15;
    }
    lift = Math.abs(Math.cos(a.phase)) * 0.18 * s;
    lean = input.want === 'pole' ? lean : input.want === 'reach' ? 0.35 : 0.08 * s;
    // A person who eats sits on the heels, higher than a rest on the ground, so that the body stays
    // over a deck or a mat (the play of #94: the hero sank into the end of the bridge).
    sink = a.rest * (input.want === 'eat' ? 0.5 : 1.2);
    const look = moving ? 0 : (input.lookAt ?? Math.sin(a.idle * 0.8) * 0.35 * Math.min(1, a.idle / 2));
    // The head bobs a little with each step.
    rot.head = [Math.sin(a.phase * 2) * 0.05 * s, look, 0];
    // Up: the head looks up, to the one who speaks in the dream (#234).
    if (input.want === 'up') rot.head = [-0.32, 0, 0];
    // Crouch: the knees bend and the arms swing back, before a jump.
    if (input.want === 'crouch') {
      rot.legL = [-0.6, 0, 0];
      rot.legR = [-0.6, 0, 0];
      rot.shinL = [1.2, 0, 0];
      rot.shinR = [1.2, 0, 0];
      rot.armL = [0.9, 0, 0];
      rot.armR = [0.9, 0, 0];
      lean = 0.3;
      sink = 0.4;
    }
    // Jump: the arms swing up and out, and the legs come up under the body.
    if (input.want === 'jump') {
      rot.legL = [-0.8, 0, 0];
      rot.legR = [-0.5, 0, 0];
      rot.shinL = [1.3, 0, 0];
      rot.shinR = [1, 0, 0];
      rot.armL = [-0.9, 0, -1.9];
      rot.armR = [-0.9, 0, 1.9];
      lift = 0;
      lean = 0.1;
    }
    // The arm of a scene of the legend (#195): the scene gives the turn of the right arm (a blow), and
    // both arms when the hands hold the clump.
    if (input.arm) {
      rot.armR = [input.arm.right, 0, 0.1];
      // The thing in the hand: its turn in the world (0: it stands up; more: it leans forward).
      if (Number.isFinite(input.arm.tool)) rot.item = [input.arm.tool - input.arm.right, 0, 0];
      if (input.arm.both) rot.armL = [input.arm.right, 0, -0.1];
      lean = Math.max(lean, input.arm.right > -1.3 && input.arm.right < -0.6 ? 0.2 : 0);
    }
  } else if (a.kind === 'quadruped') {
    // Diagonal legs move together: front left with back right, front right with back left.
    const sw = Math.sin(a.phase) * 0.6 * s;
    const bend = a.rest * 1.45;
    rot.legFL = [sw + bend, 0, 0];
    rot.legBR = [sw + bend, 0, 0];
    rot.legFR = [-sw + bend, 0, 0];
    rot.legBL = [-sw + bend, 0, 0];
    // The knee of a leg that swings forward bends; lying down, the shins fold under.
    for (const n of ['FL', 'FR', 'BL', 'BR']) rot[`shin${n}`] = [Math.max(0, -rot[`leg${n}`][0] + bend) * 0.9 - a.rest * 2.4, 0, 0];
    rot.head = [a.graze * 0.75 + a.rest * 0.35 + Math.sin(a.time * 2.2) * 0.04, 0, 0];
    // Happy (after a pet): the tail wags fast, the head goes up, and a small hop.
    rot.tail = [0.3, 0, Math.sin(a.time * (happy ? 16 : 3.1)) * (happy ? 0.7 : 0.35)];
    if (happy) rot.head = [-0.3 + Math.sin(a.time * 8) * 0.1, 0, 0];
    if (input.want === 'shake') rot.head = [0.15, Math.sin(a.time * 14) * 0.45, 0];
    // Horns: the head goes low, the horns to the front (Nghé when the hero is hurt, and in a charge).
    if (input.want === 'horns') rot.head = [0.8, 0, 0];
    // Stretch: the neck goes long and low toward something (the gap of the bridge, as a hint).
    if (input.want === 'stretch') {
      rot.head = [0.55 + Math.sin(a.time * 3) * 0.05, 0, 0];
      lean = 0.12;
    }
    lift = Math.abs(Math.sin(a.phase)) * 0.12 * s + (happy ? Math.abs(Math.sin(a.time * 7)) * 0.3 : 0);
    sink = a.rest * 1.15;
  } else if (a.kind === 'fowl') {
    // Quick small steps; the wings flap when it runs; it pecks at the ground when it stands.
    const sw = Math.sin(a.phase * 2.2) * 0.7 * Math.min(1, speed / 2);
    rot.legL = [sw, 0, 0];
    rot.legR = [-sw, 0, 0];
    const flap = speed > 6 ? Math.sin(a.time * 40) * 0.9 : 0;
    rot.wingL = [0, 0, -0.2 - flap];
    rot.wingR = [0, 0, 0.2 + flap];
    rot.head = [moving ? 0 : Math.max(0, Math.sin(a.time * 2 + a.idle)) * 0.9, 0, 0];
    lift = speed > 6 ? Math.abs(Math.sin(a.time * 14)) * 0.8 : 0;
    sink = a.rest * 0.6;
  } else if (a.kind === 'flyer') {
    const beat = Math.sin(a.time * 12) * 0.7;
    rot.wingL = [0, 0, beat];
    rot.wingR = [0, 0, -beat];
    lift = Math.sin(a.time * 2) * 0.3;
  } else if (a.kind === 'fish') {
    rot.tail = [0, Math.sin(a.time * (moving ? 14 : 5)) * 0.5, 0];
  } else if (a.kind === 'jumpers') {
    // Each fish goes up out of the water, over, and down again, one after another.
    for (let i = 0; i < 3; i++) rot[`jump${i}`] = [0, 0, 2.6 - (((a.time / 1.5 + 1 - i / 3) % 1) * 5.2)];
  } else if (a.kind === 'still' && input.want === 'nod') {
    // The iron horse moves its head down and up (#202).
    a.nod = (a.nod ?? 0) + dt;
    rot.head = [Math.sin(Math.min(1, a.nod / 1.2) * Math.PI * 2) * 0.35 + 0.1, Math.sin(a.nod * 5) * 0.12, 0];
  } else if (a.kind === 'serpent') {
    for (let i = 0; i < 5; i++) rot[`seg${i}`] = [0, Math.sin(a.time * 2 - i * 0.8) * 0.25, 0];
    rot.head = [Math.sin(a.time * 1.5) * 0.1, Math.sin(a.time * 2 + 0.8) * 0.2, 0];
    lift = Math.sin(a.time * 2) * 0.1;
  } else if (a.kind !== 'still') {
    lift = Math.sin(a.time * 2) * 0.06;
  }
  return { state: a.state, rot, lift, lean, sink };
}
