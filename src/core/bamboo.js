// The bamboo of the first page: one section for each story that is over (#225, #238), and one for each later era that the child
// ends in Văn Miếu. The first era is the one of Gióng, and its story has the section. No DOM.
const ENDS = [/^chapter1\.end$/, /^lang\.end$/, /^mai\.end$/, /^vvst\.era([2-9]|\d\d+)$/];
export const bambooSections = (profile) => Object.entries(profile?.flags ?? {}).filter(([f, on]) => on && ENDS.some((re) => re.test(f))).length;
