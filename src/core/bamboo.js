// The bamboo of the title screen: one section for each story that the child ended (#225: the second story has its own
// flag). No DOM.
const ENDS = [/^vvst\.era\d+$/, /^lang\.end$/];
export const bambooSections = (profile) => Object.entries(profile?.flags ?? {}).filter(([f, on]) => on && ENDS.some((re) => re.test(f))).length;
