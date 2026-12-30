import { unlockSpeech } from './speak.js';

// Sound with the Web Audio API: short sound effects and simple music.
// The sounds are made in code, so the game needs no sound files.
// The music uses a five-note scale, like the sáo trúc (bamboo flute) and the trống (drum).

let ac = null;
let master = null;
let musicGain = null;
let soundOn = true;
let musicOn = true;
let musicTimer = null;
let musicStep = 0;
let musicMode = null;
// The output of the sound that plays now: a gain for a soft sound of a far thing (#49), else null.
let out = null;

function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
    musicGain = ac.createGain();
    musicGain.gain.value = 0.18;
    musicGain.connect(master);
  }
  return ac;
}

// Browsers start sound only after a tap.
export function unlockAudio() {
  const a = audio();
  // Safari can also be in the state 'interrupted' after the app was in the background.
  if (a && a.state !== 'running') a.resume().catch(() => {});
}

function tone(freq, start, length, { type = 'sine', volume = 0.3, glide = null, dest = null } = {}) {
  const a = audio();
  if (!a) return;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (glide) osc.frequency.exponentialRampToValueAtTime(glide, start + length);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(volume, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(g).connect(dest ?? out ?? master);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

function noise(start, length, { volume = 0.3, filter = 1200, q = 1, sweep = null, dest = null } = {}) {
  const a = audio();
  if (!a) return;
  const size = Math.floor(a.sampleRate * length);
  const buffer = a.createBuffer(1, size, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buffer;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(filter, start);
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, start + length);
  f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(volume, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  src.connect(f).connect(g).connect(dest ?? out ?? master);
  src.start(start);
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

const SOUNDS = {
  tap: (t) => tone(880, t, 0.05, { volume: 0.08 }),
  // "Not now" (#184): two soft low notes, a press that cannot do its act yet.
  nope: (t) => { tone(330, t, 0.07, { type: 'triangle', volume: 0.1 }); tone(262, t + 0.09, 0.09, { type: 'triangle', volume: 0.1 }); },
  correct: (t) => { tone(PENTA[0], t, 0.12); tone(PENTA[3], t + 0.1, 0.25); },
  wrong: (t) => tone(220, t, 0.3, { type: 'triangle', volume: 0.2, glide: 170 }),
  hit: (t) => { noise(t, 0.12, { volume: 0.4, filter: 900 }); tone(120, t, 0.18, { volume: 0.4, glide: 60 }); },
  shield: (t) => { tone(1200, t, 0.08, { type: 'square', volume: 0.08 }); noise(t, 0.2, { volume: 0.25, filter: 3000 }); },
  fire: (t) => noise(t, 0.5, { volume: 0.4, filter: 400, sweep: 2400, q: 0.7 }),
  water: (t) => { for (let i = 0; i < 4; i++) tone(500 + i * 120, t + i * 0.06, 0.08, { volume: 0.15, glide: 900 + i * 100 }); },
  steam: (t) => noise(t, 0.8, { volume: 0.25, filter: 5000, sweep: 1500, q: 0.5 }),
  drum: (t) => { for (let i = 0; i < 3; i++) tone(90, t + i * 0.45, 0.4, { volume: 0.6, glide: 45 }); },
  pickup: (t) => { tone(PENTA[2], t, 0.1); tone(PENTA[4], t + 0.08, 0.2); },
  win: (t) => PENTA.forEach((f, i) => tone(f, t + i * 0.12, 0.3, { volume: 0.25 })),
  lose: (t) => [PENTA[3], PENTA[2], PENTA[0]].forEach((f, i) => tone(f / 2, t + i * 0.2, 0.35, { type: 'triangle', volume: 0.2 })),
  hurt: (t) => tone(300, t, 0.2, { type: 'sawtooth', volume: 0.1, glide: 150 }),
  retreat: (t) => [4, 3, 2].forEach((n, i) => tone(PENTA[n], t + i * 0.1, 0.15, { volume: 0.15 })),
  title: (t) => { tone(PENTA[0], t, 0.3); tone(PENTA[3], t + 0.2, 0.5); },
  // The world.
  'step-grass': (t) => noise(t, 0.07, { volume: 0.07, filter: 1400, q: 0.8 }),
  'step-wood': (t) => { tone(180, t, 0.06, { type: 'triangle', volume: 0.1, glide: 140 }); noise(t, 0.04, { volume: 0.05, filter: 900 }); },
  'step-water': (t) => noise(t, 0.16, { volume: 0.1, filter: 700, sweep: 2200, q: 1.5 }),
  cluck: (t) => { for (let i = 0; i < 3; i++) tone(620 + i * 40, t + i * 0.09, 0.06, { type: 'square', volume: 0.05, glide: 420 }); },
  quack: (t) => { tone(330, t, 0.12, { type: 'sawtooth', volume: 0.06, glide: 260 }); tone(330, t + 0.18, 0.1, { type: 'sawtooth', volume: 0.05, glide: 250 }); },
  bark: (t) => { tone(260, t, 0.09, { type: 'sawtooth', volume: 0.08, glide: 180 }); tone(260, t + 0.16, 0.09, { type: 'sawtooth', volume: 0.08, glide: 170 }); },
  moo: (t) => tone(140, t, 0.6, { type: 'triangle', volume: 0.18, glide: 110 }),
  pot: (t) => { noise(t, 0.25, { volume: 0.35, filter: 2500, q: 0.6 }); tone(700, t, 0.08, { type: 'triangle', volume: 0.12, glide: 300 }); },
  rustle: (t) => noise(t, 0.3, { volume: 0.08, filter: 3500, sweep: 2000, q: 0.5 }),
  greet: (t) => { tone(PENTA[1], t, 0.12, { volume: 0.08 }); tone(PENTA[3], t + 0.12, 0.16, { volume: 0.08 }); },
  // Soft sounds from inside a house at night, and a sigh for a new pot.
  cough: (t) => { noise(t, 0.12, { volume: 0.12, filter: 500, q: 1.2 }); noise(t + 0.2, 0.1, { volume: 0.09, filter: 450, q: 1.2 }); },
  baby: (t) => tone(520, t, 0.5, { type: 'triangle', volume: 0.05, glide: 640 }),
  // The happy voice of Sóng (#202): two quick rising notes.
  happy: (t) => { tone(PENTA[3], t + 0.25, 0.14, { volume: 0.14, glide: PENTA[4] }); tone(PENTA[4], t + 0.42, 0.24, { volume: 0.14, glide: PENTA[4] * 1.35 }); },
  // A hammer on iron (#200).
  keng: (t) => { tone(1720, t, 0.45, { type: 'triangle', volume: 0.12, glide: 1640 }); tone(2590, t, 0.25, { volume: 0.05 }); noise(t, 0.05, { volume: 0.18, filter: 4200 }); },
  clatter: (t) => { for (let i = 0; i < 3; i++) tone(900 - i * 120, t + i * 0.07, 0.06, { type: 'triangle', volume: 0.06 }); },
  sigh: (t) => noise(t, 0.7, { volume: 0.1, filter: 700, sweep: 350, q: 0.7 }),
  lantern: (t) => [3, 4, 5].forEach((n, i) => tone(PENTA[n] * 2, t + i * 0.15, 0.5, { volume: 0.05 })),
  // The planks of the bridge: a knock of wood when the hero takes one or puts one down, a creak
  // when a plank wobbles or tips, a splash in the river, and a crack when the rain breaks the bridge.
  'plank-up': (t) => tone(300, t, 0.06, { type: 'triangle', volume: 0.12, glide: 360 }),
  'plank-down': (t) => { tone(180, t, 0.08, { type: 'triangle', volume: 0.2, glide: 120 }); noise(t, 0.06, { volume: 0.12, filter: 900 }); },
  creak: (t) => tone(210, t, 0.5, { type: 'sawtooth', volume: 0.05, glide: 150 }),
  // The world at rest: a snore, a cock crow at dawn, a far temple bell at dusk, and a frog.
  snore: (t) => { noise(t, 0.9, { volume: 0.06, filter: 300, q: 2 }); tone(70, t, 0.9, { type: 'triangle', volume: 0.05, glide: 60 }); },
  crow: (t) => { tone(500, t, 0.18, { type: 'sawtooth', volume: 0.05, glide: 700 }); tone(700, t + 0.2, 0.5, { type: 'sawtooth', volume: 0.05, glide: 450 }); },
  bell: (t) => { tone(196, t, 3, { volume: 0.12 }); tone(392.4, t, 2.2, { volume: 0.05 }); tone(588, t, 1.4, { volume: 0.03 }); },
  // The small joys: a duckling peeps, a buffalo huffs at a tap, and the drum of the lion dance.
  hoot: (t) => { tone(330, t, 0.3, { type: 'triangle', volume: 0.07, glide: 300 }); tone(330, t + 0.4, 0.45, { type: 'triangle', volume: 0.07, glide: 290 }); },
  peep: (t) => { tone(1800, t, 0.06, { type: 'triangle', volume: 0.04, glide: 2200 }); tone(1900, t + 0.1, 0.06, { type: 'triangle', volume: 0.04, glide: 2300 }); },
  huff: (t) => noise(t, 0.35, { volume: 0.08, filter: 500, q: 1 }),
  tom: (t) => tone(110, t, 0.3, { volume: 0.4, glide: 60 }),
  frog: (t) => { tone(180, t, 0.08, { type: 'square', volume: 0.04, glide: 120 }); tone(200, t + 0.12, 0.08, { type: 'square', volume: 0.04, glide: 130 }); },
  splash: (t) => { noise(t, 0.45, { volume: 0.35, filter: 1800, sweep: 500, q: 0.6 }); tone(420, t, 0.12, { volume: 0.08, glide: 900 }); },
  // Hot iron in the water (#77: the smith says "Nghe tiếng xèo kìa!"): a short plop, then a long
  // high hiss that goes down, with small crackles in it.
  sizzle: (t) => {
    noise(t, 0.12, { volume: 0.18, filter: 700, q: 0.8 });
    noise(t + 0.03, 1.5, { volume: 0.3, filter: 7000, sweep: 2600, q: 0.35 });
    for (const k of [0.1, 0.22, 0.31, 0.47, 0.6, 0.82]) noise(t + k, 0.03, { volume: 0.12, filter: 4200, q: 2 });
  },
  // The pot that sings when the water comes in time (#220): a soft bubble song in the five notes.
  'pot-song': (t) => { for (const [i, n] of [0, 2, 1, 3].entries()) tone(PENTA[n], t + i * 0.16, 0.32, { type: 'sine', volume: 0.1, glide: PENTA[n] * 1.06 }); noise(t, 0.9, { volume: 0.05, filter: 420, q: 2 }); },
  crack: (t) => { noise(t, 0.12, { volume: 0.4, filter: 2500, q: 0.8 }); tone(160, t + 0.05, 0.3, { type: 'sawtooth', volume: 0.08, glide: 80 }); },
  // The raid (#86: the shot and the landing of a stone were silent). The band of the slingshot
  // twangs, the stone hisses through the air, and it lands with a dull knock.
  sling: (t) => { tone(240, t, 0.18, { type: 'triangle', volume: 0.25, glide: 520 }); noise(t, 0.06, { volume: 0.15, filter: 1500 }); },
  whoosh: (t) => noise(t, 0.4, { volume: 0.2, filter: 600, sweep: 3200, q: 0.8 }),
  // The roots of the bamboo come out of the earth (#195): two dry pulls and the soil that falls.
  dig: (t) => { noise(t, 0.16, { volume: 0.3, filter: 500, q: 0.7 }); noise(t + 0.22, 0.2, { volume: 0.35, filter: 380, q: 0.7 }); tone(70, t + 0.22, 0.24, { volume: 0.35, glide: 45 }); },
  thud: (t) => { tone(90, t, 0.22, { volume: 0.5, glide: 50 }); noise(t, 0.1, { volume: 0.3, filter: 400, q: 0.8 }); },
  snap: (t) => { noise(t, 0.05, { volume: 0.4, filter: 3500, q: 1 }); tone(1400, t, 0.04, { type: 'square', volume: 0.06, glide: 700 }); },
  thunder: (t) => { noise(t, 1.8, { volume: 0.5, filter: 220, sweep: 80, q: 0.5 }); noise(t + 0.05, 0.3, { volume: 0.3, filter: 900, sweep: 300, q: 0.6 }); },
  // The hamlet and the fields: a bronze drum, a small drum, the laugh of a drummer, a peck of a
  // duck, the pour of water, and a seed that drops into the mud.
  bronze: (t) => { tone(147, t, 2.2, { volume: 0.3 }); tone(294.7, t, 1.4, { volume: 0.1 }); tone(441, t, 0.8, { volume: 0.05 }); noise(t, 0.08, { volume: 0.2, filter: 500 }); },
  'drum-small': (t) => tone(160, t, 0.18, { volume: 0.35, glide: 90 }),
  laugh: (t) => [0, 0.14, 0.28].forEach((k, i) => tone(420 - i * 30, t + k, 0.1, { type: 'triangle', volume: 0.08, glide: 360 - i * 30 })),
  peck: (t) => { tone(1100, t, 0.03, { type: 'square', volume: 0.05 }); noise(t, 0.03, { volume: 0.08, filter: 3000 }); },
  pour: (t) => { noise(t, 0.8, { volume: 0.2, filter: 1600, sweep: 900, q: 0.7 }); for (let i = 0; i < 4; i++) tone(600 + i * 90, t + 0.1 + i * 0.15, 0.06, { volume: 0.05, glide: 800 + i * 90 }); },
  seed: (t) => tone(700, t, 0.05, { type: 'triangle', volume: 0.07, glide: 500 }),
  // The trough of the ducks: a scoop of water, a notch at each five, and a bigger notch at ten.
  scoop: (t) => noise(t, 0.18, { volume: 0.15, filter: 1400, sweep: 700, q: 0.8 }),
  notch: (t) => tone(660, t, 0.08, { type: 'triangle', volume: 0.12 }),
  'notch-big': (t) => { tone(660, t, 0.1, { type: 'triangle', volume: 0.14 }); tone(990, t + 0.08, 0.16, { type: 'triangle', volume: 0.12 }); },
};

// The names of the sounds, for the test that each sound of the world plays (#86).
export const SOUND_NAMES = Object.keys(SOUNDS);

// The sound of the place: insects by day, frogs by night, the rain, and the wind. Quiet loops.
let amb = null;
function ambience() {
  const a = audio();
  if (!a) return null;
  if (amb) return amb;
  const loop = (filterType, freq, q) => {
    const size = a.sampleRate * 2;
    const buffer = a.createBuffer(1, size, a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const f = a.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = a.createGain();
    g.gain.value = 0;
    src.connect(f).connect(g).connect(master);
    src.start();
    return g;
  };
  const insects = loop('bandpass', 4800, 6);
  // Insects sing in pulses.
  const lfo = a.createOscillator();
  const depth = a.createGain();
  lfo.frequency.value = 7;
  depth.gain.value = 0.5;
  const pulse = a.createGain();
  pulse.gain.value = 0.5;
  lfo.connect(depth).connect(pulse.gain);
  lfo.start();
  insects.disconnect();
  insects.connect(pulse).connect(master);
  amb = { insects, rain: loop('lowpass', 900, 0.5), wind: loop('bandpass', 420, 0.7), frogs: 0, timer: null, level: { day: 0, night: 0, rain: 0 } };
  return amb;
}

// level: { day, night, rain, wind } from 0 to 1, or null for silence (away from the world).
export function setAmbience(level) {
  const a = audio();
  if (!a || a.state !== 'running') return;
  const x = ambience();
  if (!x) return;
  const on = soundOn && level;
  const t = a.currentTime;
  x.insects.gain.setTargetAtTime(on ? 0.03 * level.day : 0, t, 0.5);
  x.rain.gain.setTargetAtTime(on ? 0.12 * level.rain : 0, t, 0.5);
  x.wind.gain.setTargetAtTime(on ? 0.015 + 0.07 * (level.wind ?? 0) : 0, t, 0.8);
  x.level = on ? level : { day: 0, night: 0, rain: 0 };
  // Frogs croak now and then at night.
  if (on && level.night > 0.5 && !x.timer) {
    const croak = () => {
      x.timer = null;
      if (x.level.night <= 0.5) return;
      const c = audio().currentTime + 0.02;
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) tone(110 + Math.random() * 40, c + i * 0.18, 0.12, { type: 'square', volume: 0.04 * x.level.night, glide: 80 });
      x.timer = setTimeout(croak, 700 + Math.random() * 1800);
    };
    x.timer = setTimeout(croak, 300);
  }
}

// sound: a name, or { name, volume } for a sound of the world at a distance (src/core/hearing.js).
export function play(sound) {
  if (!soundOn) return;
  const a = audio();
  if (!a || a.state !== 'running') return;
  const name = typeof sound === 'string' ? sound : sound?.name;
  const volume = typeof sound === 'string' ? 1 : (sound?.volume ?? 1);
  if (volume < 1) {
    out = a.createGain();
    out.gain.value = volume;
    out.connect(master);
  }
  try {
    SOUNDS[name]?.(a.currentTime + 0.01);
  } finally {
    out = null;
  }
}

// Simple music: a flute line and a drum. mode: 'village' or 'raid' (faster).
const MELODY = {
  village: [0, 2, 3, 2, 4, 3, 2, 0, 1, 2, 0, -1, 0, 2, 3, 4, 3, 2, 1, 0, -1, -1, 0, -1],
  raid: [0, 0, 3, 3, 4, 3, 2, 0, 0, 0, 3, 4, 5, 4, 3, 2],
};

function musicTick() {
  const a = audio();
  if (!musicOn || !musicMode) return;
  const beat = musicMode === 'raid' ? 0.22 : 0.42;
  if (!a || a.state !== 'running') {
    // Wait until a tap starts the sound.
    clearTimeout(musicTimer);
    musicTimer = setTimeout(musicTick, 500);
    return;
  }
  const line = MELODY[musicMode];
  const t = a.currentTime + 0.05;
  const note = line[musicStep % line.length];
  if (note >= 0) {
    // A soft flute tone with a little vibrato.
    const osc = a.createOscillator();
    const lfo = a.createOscillator();
    const lfoGain = a.createGain();
    const g = a.createGain();
    osc.type = 'sine';
    osc.frequency.value = PENTA[note];
    lfo.frequency.value = 5;
    lfoGain.gain.value = 6;
    lfo.connect(lfoGain).connect(osc.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + beat * 1.8);
    osc.connect(g).connect(musicGain);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + beat * 2);
    lfo.stop(t + beat * 2);
  }
  if (musicStep % 4 === 0) tone(80, t, 0.3, { volume: 0.5, glide: 50, dest: musicGain });
  musicStep += 1;
  clearTimeout(musicTimer);
  musicTimer = setTimeout(musicTick, beat * 1000);
}

export function setMusic(mode) {
  if (mode === musicMode) return;
  musicMode = mode;
  musicStep = 0;
  clearTimeout(musicTimer);
  if (mode && musicOn) musicTimer = setTimeout(musicTick, 200);
}

export function setSoundOptions({ sound, music }) {
  soundOn = sound;
  musicOn = music;
  if (!musicOn) clearTimeout(musicTimer);
  else if (musicMode) {
    clearTimeout(musicTimer);
    musicTimer = setTimeout(musicTick, 200);
  }
}

// Connect sounds to the event bus.
export function connectAudio(bus) {
  bus.on('sound', play);
  bus.on('settings', (s) => setSoundOptions(s));
  bus.on('scene', (name) => {
    setMusic(name === 'village' ? 'village' : null);
    if (name !== 'village') setAmbience(null);
  });
  bus.on('ambience', setAmbience);
  // A raid in the village: the faster music while it goes on.
  bus.on('raid', (on) => setMusic(on ? 'raid' : 'village'));
  // iOS starts sound only in a tap that ends (touchend, pointerup, or click).
  const unlock = () => {
    unlockAudio();
    unlockSpeech();
  };
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
    window.addEventListener(type, unlock, { passive: true });
  }
}
