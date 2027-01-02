// The stories for the parent page (#226): one line for each story that the child began. It says what the child did,
// what is strong, and what is next. Pure: the result is text keys and ids, and the page says them in the language of
// the parent. It never judges the child and never compares.
import { questState } from './quests.js';

const STRONG = 0.8; // so many of the tries right
const TRIES = 2; // at least so many tries before a skill is named as strong
const MOST = 2; // names of strong skills in a line

// The evening of Tết is no story of src/stories, but a parent sees it as one.
const TET = { id: 'tet', parent: { practice: ['goi-banh', 'noi-banh', 'cat-banh'], after: 'giong' } };

// The stories in the order of the page.
export function parentStories(stories) {
  const out = stories.filter((s) => s.parent).map((s) => ({ ...s }));
  out.splice(out.findIndex((s) => s.id === TET.parent.after) + 1, 0, TET);
  return out;
}

// state: the state of the conditions (flags, …). summary: rows of learner.summary(). activities: data.practice.activities.
// A story with no practice names its skills itself (parent.skills), and can have more lines for the end: a thing for the table at home, and what the game does not tell (parent.more).
// Return [{ id, titleKey, did: key, goalKey (the step of now, or null), strong: [skill ids], next: { skill, practice } | null, moreKeys }].
export function storyLines({ stories, quests, state, profile, summary, activities }) {
  const rows = new Map(summary.map((r) => [r.id, r]));
  const share = (r) => (r.answers ? r.correct / r.answers : 0);
  const isStrong = (r) => r.status === 'mastered' || r.status === 'almost' || (r.answers >= TRIES && share(r) >= STRONG);
  const lines = [];
  for (const s of parentStories(stories)) {
    const over = s.id === 'tet' ? Boolean(profile.tet?.tet?.done) : s.over(state.flags);
    const steps = s.quests ?? quests.filter((q) => s.parent.quests?.includes(q.id));
    const goal = over ? null : steps.map((q) => questState(q, state)).find((q) => q.open && !q.done)?.step ?? null;
    if (!over && !goal) continue;
    const works = activities.filter((a) => s.parent.practice.includes(a.id));
    const skills = [...new Set(s.parent.skills ?? works.flatMap((a) => a.skills))].map((id) => rows.get(id)).filter(Boolean);
    const strong = skills.filter(isStrong).sort((a, b) => b.p - a.p || b.answers - a.answers).slice(0, MOST).map((r) => r.id);
    // Next: the skill that the child tried and does not hold yet, the weakest first; then a new one near the grade.
    const grade = Number(profile.grade ?? 0);
    const open = skills.filter((r) => !isStrong(r));
    const tried = open.filter((r) => r.answers).sort((a, b) => a.p - b.p);
    const fresh = open.filter((r) => !r.answers && r.grade <= Math.max(1, grade) + 1).sort((a, b) => Math.abs(a.grade - grade) - Math.abs(b.grade - grade));
    const next = tried[0] ?? fresh[0] ?? null;
    lines.push({
      id: s.id, titleKey: `parent.story.${s.id}`, did: over ? `parent.story.${s.id}.done` : 'parent.story.now', goalKey: goal?.goalKey ?? null,
      strong, moreKeys: over ? s.parent.more ?? [] : [], next: next && works.length ? { skill: next.id, practice: works.find((a) => a.skills.includes(next.id)).id } : null,
    });
  }
  return lines;
}

// The groups of the skills of math for the page: numbers, shapes and measures, time, and fractions.
const GROUPS = { number: 'number', shape: 'shape', measure: 'shape', time: 'time', fraction: 'fraction', decimal: 'fraction' };
export const MATH_GROUPS = ['number', 'shape', 'time', 'fraction'];
export const mathGroup = (skill) => GROUPS[skill.area] ?? 'number';
