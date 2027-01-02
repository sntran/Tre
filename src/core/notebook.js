// The notebook (Sổ tay, #8): a collection of prints that fills in as the child plays. Each skill,
// legend, creature, and place gets a print when the child meets it; a mastered skill gets a red
// seal. The child sees the gaps; the parent page shows the same notebook. Pure: no DOM.
// def: data/notebook.json; skills: the list of data/skills.json.

// The things that the child met: profile.notebook.seen = { key: game minute } (keys: talk:<dialogue>,
// creature:<kind>, map:<id>).
export function seenOf(profile) {
  profile.notebook ??= { seen: {} };
  profile.notebook.seen ??= {};
  return profile.notebook.seen;
}

// Note a thing that the child met. Return true when it is new.
export function noteSeen(profile, key, minute = 0) {
  const seen = seenOf(profile);
  if (key in seen) return false;
  seen[key] = Math.max(0, Math.floor(minute));
  return true;
}

// Is a rule of an entry met? met: talk:/creature:/map: (a key of seen) or flag:<flag>.
export function isMet(rule, profile) {
  if (!rule) return false;
  if (rule.startsWith('flag:')) return Boolean(profile.flags?.[rule.slice(5)]);
  return rule in (profile.notebook?.seen ?? {});
}

// The skills of the notebook: the skills of the era of the story (def.skillEra) up to the grade of
// the child, and a skill of a higher grade that the child met (learned: profile.learning.skills).
// A skill of a later era that a task of this era sends (sent: a set of skill ids), or that the child
// met, has a print in this era too (#67: the bundle of a child of grade 2 sends math.place.1000).
export function notebookSkills(def, skills, grade = 1, learned = {}, sent = new Set()) {
  // A skill of a later story (chapter, #218) has a print only when the child met it: no gap that no work can fill now.
  return skills.filter((s) => ((!s.chapter && (s.era ?? 1) <= (def.skillEra ?? 1)) || sent.has(s.id) || learned[s.id]?.n > 0) && (s.grade <= grade || learned[s.id]?.n > 0));
}

// The skills that the tasks of the trials send: every "skill" value in data/trials.json.
export function sentSkills(trials) {
  const out = new Set();
  const walk = (v) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) (k === 'skill' && typeof x === 'string' ? out.add(x) : walk(x));
  };
  walk(trials);
  return out;
}

// The person who holds the thing of a print: the one who got the last cake of Tết (#223), as a look, or null.
export const holderOf = (profile) => profile.tet?.tet?.last?.replace(/^(npc|friend):/, '') ?? null;

// All the prints of the notebook, in the order of the pages: [{ id, kind, titleKey, look, met,
// sealed }]. A skill is met after its first skill event (n > 0), and it is sealed when it is
// mastered. The page with the most met prints comes first (#67: a first page of one print and
// fifteen gaps hid the page of six animals), and on a page the met prints come first. A skill that
// starts as mastered (below the grade of the child) is not met until the child does it. sent: the
// skills that the tasks of this era send (sentSkills).
export function notebookOf(def, skills, profile, sent = new Set()) {
  const learned = profile.learning?.skills ?? {};
  const out = [];
  for (const s of notebookSkills(def, skills, profile.grade ?? 1, learned, sent)) {
    const e = learned[s.id];
    const met = Boolean(e && e.n > 0);
    out.push({ ...skillPrint(def, s, profile.notebook?.from?.[s.id] ?? null, profile.notebook?.from ?? null), met, sealed: met && Boolean(e.mastered) });
  }
  for (const e of def.entries) out.push({ id: e.id, kind: e.kind, titleKey: e.titleKey, look: e.look ?? null, ...(e.holder ? { holder: holderOf(profile) } : {}), met: isMet(e.met, profile), sealed: false });
  // The pages with the most met prints first, then in their order; on a page, the met prints come
  // first. So the child sees the prints before the gaps.
  const kinds = def.kinds ?? ['skill', 'legend', 'creature', 'place', 'tet', 'lang', 'mai'];
  const have = {};
  for (const e of out) if (e.met) have[e.kind] = (have[e.kind] ?? 0) + 1;
  const rank = (a, b) => (have[b] ?? 0) - (have[a] ?? 0) || kinds.indexOf(a) - kinds.indexOf(b);
  return out.map((e, i) => ({ e, i })).sort((a, b) => rank(a.e.kind, b.e.kind) || Number(b.e.met) - Number(a.e.met) || a.i - b.i).map(({ e }) => e);
}

// The print of a skill (#77): the name that a child knows and the picture of the task where the
// child used the skill (def.skills), never the name of the curriculum, which has a digit or the
// name of an operation ("Cộng trong phạm vi 20"). skillKey: the name of the curriculum, for the
// parent area. A skill with no print in def.skills has the name of the curriculum and the picture
// of its subject.
// from: the task where the child earned the skill first (a skill event task: trial-woodcutter,
// folk-loco, bridge): the print of that task when the skill has one (#81: the print of the stakes
// of the fisher came at the first cut of the woodcutter and at the hopscotch). A place with no
// print of the skill has the print of the place (def.sources, #154: "Tranh mới: Que tính." at the
// cart in the mud, where the child saw no stick).
// fromMap: the task where the child earned each skill first, in the order of the skills
// (profile.notebook.from). The print of a place is the print of one skill only (#162: "Quặng nung"
// showed two times for two skills of the forge): a later skill of the same place, with no print of
// its own there, has its own print.
export function skillPrint(def, skill, from = null, fromMap = null) {
  const p = def.skills?.[skill.id];
  const own = from ? p?.from?.[from] : null;
  let v = own ?? (from ? def.sources?.[from] : null);
  if (v && !own && fromMap) {
    const order = Object.keys(fromMap);
    const at = order.indexOf(skill.id);
    const before = at < 0 ? order : order.slice(0, at);
    if (before.some((id) => id !== skill.id && fromMap[id] === from && !def.skills?.[id]?.from?.[from])) v = null;
  }
  return { id: `skill:${skill.id}`, kind: 'skill', skill: skill.id, subject: skill.subject, titleKey: v?.titleKey ?? p?.titleKey ?? `skill.${skill.id}`, skillKey: `skill.${skill.id}`, look: v?.look ?? p?.look ?? null };
}

// The entries that a new key fills in (the entries whose rule is the key).
export const entriesOfKey = (def, key) => def.entries.filter((e) => e.met === key);

// The count of the prints: { have, all, sealed }.
export function notebookCount(list) {
  return { have: list.filter((e) => e.met).length, all: list.length, sealed: list.filter((e) => e.sealed).length };
}

// The picture of a print that has no figure (an art key, art/<key>.svg): a place shows the map, and
// a skill shows the picture of its subject (the subject names of data/skills.json).
export const SUBJECT_ART = { math: 'ui/chalk', physical: 'ui/water', lifeEarth: 'ui/seedling', historyGeo: 'ui/quest' };
export function printArt(entry) {
  if (entry.kind === 'place') return 'ui/map';
  return SUBJECT_ART[entry.subject] ?? 'ui/hint';
}
