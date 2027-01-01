// The voice of the bubbles (#60): each line of a person in a bubble is spoken in the voice of that
// person, so that a child who cannot read yet hears the hints and the counts of a task. Pure logic,
// no DOM: which key, which voice, and whether a line speaks now, waits for its turn, or goes.
//
// A line: { id (the entity that says it), key (the text key), params, voice (a voice profile),
// kind, asked }. kind: 'count' (a word of a count: num.1, num.2, ...), 'greet' (a greeting of a
// person who walks by), 'world' (a line that says what happened: the iron bent, the piece is too
// short, the extra rods go back; the event has happened, #73), 'goal' (the goal of a task, or what
// is left of it, #106), or 'line' (a hint, a wait, and every other line of a person). asked: the
// line answers a wave of the child (#105). now: the line answers a touch or a press at a mat (#229): it is said at once, and
// the lines before it end. hand: a count that goes with a thing that the hand of the child moved now (#236: the boat said
// "four" when six posts were in it): the newest one is said, and the older ones go. happened: the line says what the child
// just did ("Vừa đẹp!"). act: the number of the last act of the child when the line came (session.js, deed).

const COUNT = /^num\./;
const GREET = /^world\.greet\./;
// The lines of a goal and of what is left (#106: "Thầy cần hai bó." went for the first help, and
// a child who cannot read never heard the goal), the thing that a demonstration names ("Bó rau
// má đây."), and a line that comes one time only (#115: "Cái cọc mờ là chỗ cháu sẽ cắm." came in
// the same step as a hint, and the hint took its place).
const GOAL = /^(fisher\.ghost$|woodcutter\.ghost$|mentor\.first\.you$|teacher\.need\.|mentor\.scholar\.need$|woodcutter\.pieces$|mentor\.nghe\.pieces$|scholar\.more$|fisher\.gaps|event\.[a-z]+\.start|traps\.need|loco\.start$|loco\.rest$|rope\.goal$|puzzle\.[a-z]+\.start|healer\.herb\.)/;

// The kind of a line by its key.
export function kindOf(key) {
  if (COUNT.test(key)) return 'count';
  if (GREET.test(key)) return 'greet';
  if (GOAL.test(key)) return 'goal';
  return 'line';
}

// The lines of the way: a riddle, the talk of Nghé on the road, the news of the village, the name of a place. When
// a work or a game starts, they stop, and the line of the work comes at once (#212: the children said the rule
// of the court while the voice still spoke of Nghé and of a riddle).
const WAY_LINE = /^(riddle|trick|world|way|place|road|clue|region)\./;
export const wayLine = (line) => Boolean(line) && !line.talk && (WAY_LINE.test(line.key ?? '') || (line.id === 'friend:nghe' && !/^mentor\./.test(line.key ?? '')));

// The lines of a place (a side work, an event): they end when the child is not there (#230: in the yard of bà the voice
// told the rules of the ferry). EARSHOT: half blocks, a little more than a wide river.
export const EARSHOT = 44;
export const placeLine = (id, key) => /^(pz|event):/.test(String(id ?? '')) || /^(puzzle|event)\./.test(String(key ?? ''));
export const inEarshot = (hero, at) => !hero || !at || Math.hypot(at.x - hero.x, at.z - hero.z) <= EARSHOT;

// The speaker of a bubble: an NPC id (npc:fisher → fisher), a friend id (friend:nghe → nghe), or
// the entity id.
export function speakerOf(id) {
  const s = String(id ?? '');
  const i = s.indexOf(':');
  return i >= 0 ? s.slice(i + 1) : s;
}

// The line to speak for an event open of the screen callout (a bubble with text), or null.
// voice(speaker): the voice profile of a speaker (src/core/voices.js, voiceOf).
export function bubbleLine(ev, voice = () => 'narrator') {
  if (!ev || ev.screen !== 'callout' || !ev.textKey) return null;
  const kind = kindOf(ev.textKey);
  return { id: ev.id ?? null, key: ev.textKey, params: ev.params ?? {}, voice: voice(speakerOf(ev.id)), kind: kind === 'line' && ev.happened ? 'world' : kind, ...(ev.asked ? { asked: true } : {}), ...(ev.now ? { now: true } : {}), ...(ev.hand ? { hand: true } : {}), ...(ev.happened ? { happened: true } : {}), ...(ev.act === undefined ? {} : { act: ev.act }) };
}

// A hint goes when the child does what it says (#77: "Cắm cái cọc này lên hàng nhé." stayed over the
// fisher after the put, and the child thought that the put did not count). The key of the hint and
// the events of the world that do it.
const DONE_BY = [{ key: /^mentor\.carry\./, by: ['put'] }];
export const doneBy = (key, type) => DONE_BY.some((d) => d.key.test(String(key ?? '')) && d.by.includes(type));

// The lines of the card of a new print.
export const ofCard = (l) => /^print(-|$)/.test(String(l?.id ?? ''));

const same = (a, b) => a.id === b.id && a.key === b.key && JSON.stringify(a.params) === JSON.stringify(b.params);
// The same words, from any person: two children who greet the hero at once ("Chào Tí! Chào Tí!"),
// or two villagers who say the same news (#67).
const sameWords = (a, b) => a.key === b.key && JSON.stringify(a.params) === JSON.stringify(b.params);
// Seconds: a line with the same words as a line that the voice said this short time ago goes (#67:
// each line of a bubble is spoken one time). The words of a count are never dropped.
export const SAID_AGAIN = 12;
// A line that asks the child (a riddle, a question of a person): it never goes for a newer line.
export const asks = (line) => Boolean(line.asks) || /^riddle\.ask\./.test(line.key ?? '');

// The bubbles of the people go when a talk box opens, and so do their voices (#234: the box of the king opened without a
// word, for its line waited behind the word of a bubble, and the child was ready first). What happened, a count, a goal,
// a riddle, and a card keep their voice: the box waits for them, or they are short.
export const yieldsToTalk = (l) => !l.talk && !ofCard(l) && !asks(l) && (l.kind === 'line' || l.kind === 'greet');

// A count of the hand ends the number before it, a hint, and a greeting (#236); a new line of a riddle of the way ends the
// older line of the same person (the boatman said the sentence before). It never ends a talk, a goal, or a question.
export const handCuts = (line, current) => Boolean(current) && !current.talk && !ofCard(current) && !asks(current)
  && (line.hand ? Boolean(current.hand) || current.kind === 'line' || current.kind === 'greet' : /^pz:/.test(String(line.id ?? '')) && current.id === line.id && current.kind === 'line');

// A judgment is never late (#237: "Vừa đẹp!" came one turn late, for a bent bar, and a child who cannot read hears only
// this). This is one rule for all works and raids, by the number of the act of the child (act):
//   a new act drops each judgment, count, and hint that still waits (deed);
//   the judgment of a new act ends the judgment, the count, the hint, or the greeting of an act before;
//   a judgment that cannot start in LATE seconds stays silent (a goal or a question is said to its end), but a second line
//   of the same act waits for the first one, and the last number is always heard: it is still true.
export const LATE = 0.5;
const NUM = /^num\./;
// What a stone, a trap, or the gate did in a raid: these lines have no mark happened.
const RAID = /^raid\.(monkeys\.)?(hit|miss|short|long|take|last|stopped|gate\.(stopped|burn)|trap\.(wrong|right|snap))(\.|$)/;
export const judges = (l) => Boolean(l?.key) && !l.talk && !ofCard(l) && !asks(l) && (l.kind === 'count' || l.kind === 'world' || Boolean(l.happened) || RAID.test(l.key));
const numbers = (l) => NUM.test(l.key) || Object.values(l.params ?? {}).some((p) => NUM.test(p?.key ?? ''));
const older = (a, b) => a.act !== undefined && b.act !== undefined && a.act < b.act;
const passes = (l) => judges(l) || (!l.talk && !ofCard(l) && !asks(l) && (l.kind === 'line' || l.kind === 'greet'));
const judgeCuts = (line, current) => Boolean(current) && judges(line) && older(current, line) && passes(current);

// The queue of the lines of the bubbles. offer(line, speaking, now, current): speaking is true while the voice
// says something (a line of the talk box or of a bubble); current: that line, or null. Returns:
//   'now'  the line is the next to speak, at once;
//   'cut'  the line is the next to speak, and the line that the voice says now ends (now: the answer to a touch);
//   'wait' the line waits for its turn (a hint, a wait, or a count while the voice is busy; the
//          words of a count keep their order, so that one number never cuts the last one);
//   'drop' a greeting while the voice is busy, or the same line that already waits.
//   A line with the same words as a line that waits, or as a line that the voice said in the last
//   SAID_AGAIN seconds, also goes. A word of a count, a line of what happened, and a line of a goal
//   never go (#73: the "hai" of a row went because the "hai" of the row before still waited; #106:
//   the goal of the teacher went for the first help), and a later line of the person waits behind
//   them, and so does a line that asks (asks). A line that the child asked for with a wave is said
//   also when the voice said the same words a short time ago (#106).
// next(speaking): the line to speak now, or null while the voice is busy or nothing waits.
// now: the time in seconds (null: no memory of the lines that the voice said).
export function createVoiceQueue() {
  const queue = [];
  const said = []; // { line, at }: the lines that the voice said
  let last = null; // the last line that the voice said
  const late = (q, now) => judges(q) && !numbers(q) && q.act !== undefined && q.at != null && now - q.at > LATE && last?.act !== q.act;
  return {
    // The child did something at a work: this is the act n.
    deed(n) {
      for (let i = queue.length - 1; i >= 0; i--) if (older(queue[i], { act: n }) && passes(queue[i])) queue.splice(i, 1);
    },
    offer(line, speaking = false, now = null, current = null) {
      if (!line) return 'drop';
      // The answer to a touch (#229): the voice still named the ducks when the flowers came. The lines of a card stay.
      if (line.now) {
        for (let i = queue.length - 1; i >= 0; i--) if (!ofCard(queue[i])) queue.splice(i, 1);
        queue.unshift(line);
        return speaking ? 'cut' : 'now';
      }
      if (line.hand) {
        for (let i = queue.length - 1; i >= 0; i--) if (queue[i].hand) queue.splice(i, 1);
        const first = { ...line, at: now };
        // Before the hints that wait; after a goal and after what happened.
        const k = queue.findIndex((q) => !q.talk && (q.kind === 'line' || q.kind === 'greet'));
        queue.splice(k < 0 ? queue.length : k, 0, first);
        return !speaking && queue[0] === first ? 'now' : (handCuts(line, current) || judgeCuts(line, current)) && queue[0] === first ? 'cut' : 'wait';
      }
      if (line.kind === 'greet' && (speaking || queue.length)) return 'drop';
      const keep = line.kind === 'count' || line.kind === 'world' || line.kind === 'goal';
      if (!keep && queue.some((q) => same(q, line))) return 'drop';
      if (!keep) {
        if (queue.some((q) => sameWords(q, line))) return 'drop';
        if (now !== null && !line.asked && said.some((x) => sameWords(x.line, line) && now - x.at < SAID_AGAIN)) return 'drop';
      }
      // A newer hint of the same person takes the place of an older hint that still waits (never of
      // a line of what happened, nor of a word of a count, nor of a line that asks: #145, a riddle
      // went, and only its "how" came).
      if (line.kind === 'line') {
        for (let i = queue.length - 1; i >= 0; i--) if (queue[i].id === line.id && queue[i].kind === 'line' && !asks(queue[i])) queue.splice(i, 1);
      }
      queue.push({ ...line, at: now });
      return !speaking && queue.length === 1 ? 'now' : queue.length === 1 && (handCuts(line, current) || judgeCuts(line, current)) ? 'cut' : 'wait';
    },
    next(speaking = false, now = null) {
      if (!speaking && now !== null) while (queue.length && late(queue[0], now)) queue.shift();
      const line = speaking ? null : queue.shift() ?? null;
      if (line) last = line;
      if (line && now !== null) {
        said.push({ line, at: now });
        while (said.length && now - said[0].at >= SAID_AGAIN) said.shift();
      }
      return line;
    },
    waiting: (id, key) => queue.some((q) => q.id === id && (key === undefined || q.key === key)),
    // Is a line that test(line) is true for waiting?
    has: (test) => queue.some(test),
    // Take away the lines that wait and that test(line) is true for.
    forget(test) {
      for (let i = queue.length - 1; i >= 0; i--) if (test(queue[i])) queue.splice(i, 1);
    },
    size: () => queue.length,
    clear: () => { queue.length = 0; },
  };
}
