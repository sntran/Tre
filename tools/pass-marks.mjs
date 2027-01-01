// The pass marks of the test at the end of Era 1 (#198): for each grade, the simulation of
// src/core/exam.js at the base rating of the grade. It prints the mark, and the share of the first
// tests that a child passes at the base rating, at the start rating of the game, and 100 under the
// base. Copy the marks to exam.era1.grades in data/config/learning.json.
//   node tools/pass-marks.mjs
import { readFileSync } from 'node:fs';
import { createRng } from '../src/core/rng.js';
import { createSkillGraph } from '../src/core/skills.js';
import { gradeBase, playerStartRating } from '../src/core/rating.js';
import { eraExam, eraSettings, passMarkFor, simulateExams } from '../src/core/exam.js';

const load = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const graph = createSkillGraph(load('data/skills.json'));
const cfg = load('data/config/learning.json');
const era1 = cfg.exam.era1;
const percent = (x) => `${(x * 100).toFixed(0)}%`;

for (const grade of Object.keys(era1.grades).map(Number).sort((a, b) => a - b)) {
  const { ladder, pass } = eraExam(graph, era1, grade, cfg.rating);
  const run = (ability, runs, seed) => simulateExams({ ladder, settings: eraSettings(cfg.exam), ability, start: gradeBase(grade, cfg.rating), runs, seed, rngOf: createRng });
  const mark = passMarkFor(run(gradeBase(grade, cfg.rating), era1.simulationRuns, era1.simulationSeed), era1.passShare, ladder[0].rating - 200);
  const share = (ability) => {
    const r = run(ability, 4000, 'check');
    return r.filter((x) => x >= mark).length / r.length;
  };
  const base = gradeBase(grade, cfg.rating);
  console.log(`grade ${grade}: mark ${mark}${mark === pass ? '' : ` (the file has ${pass})`}; first tests passed: ${percent(share(base))} at the base rating ${base}, ${percent(share(playerStartRating(grade, cfg.rating)))} at the start rating, ${percent(share(base - 100))} at 100 under the base`);
}
