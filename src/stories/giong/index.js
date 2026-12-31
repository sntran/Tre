// The first story, Thánh Gióng (docs/STORY.md), behind the interface of the stories (#224). Its people, its steps, and
// its talks stay where they are: data/npcs.json, data/quests.json, data/dialogue/. Its scenes are in src/core/legend.js.
export const giong = Object.freeze({
  id: 'giong',
  over: (flags) => Boolean(flags['chapter1.end'] && flags['calling.chosen']),
  // For the parent page (src/core/storylines.js): the steps in data/quests.json, and the works with the skills.
  parent: { quests: ['trials', 'giong', 'horse', 'defend', 'farewell', 'exam', 'home'], practice: ['bo-que', 'ren-sat', 'cam-coc', 'hai-thuoc', 'chat-tre'] },
  // A save from before the scene of the end (#198): a story that is over stays over.
  mend(profile) {
    if (profile.flags?.['exam.era1.passed'] && (profile.flags['chapter1.home'] || profile.calling)) profile.flags['chapter1.end'] = true;
  },
  create: (ctx) => ({
    // The messenger of the king is back, for the test of the era (#134).
    drum: () => (ctx.flag('giong.farewell') && !ctx.flag('farewell.drum') && !ctx.flag('exam.era1.passed') ? { flag: 'farewell.drum', key: 'dlg.giong.farewell.drum', person: 'messenger' } : null),
    title: () => (ctx.flag('exam.era1.passed') && !ctx.flag('chapter1.end') ? 'chapter1.end' : null),
    // The last test and its card are one great moment: from the farewell to the title.
    ending: () => ctx.flag('giong.farewell') && !ctx.flag('chapter1.end'),
    // The farewell on the top of Sóc Sơn (#51).
    open: (cmd) => cmd.open === 'farewell' && (ctx.farewell(), true),
  }),
});
