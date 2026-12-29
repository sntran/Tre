// The rules of the cart in the mud: stones of some sizes fill the hole in front of the wheel, and their sum is the
// need of the day. Pure.
import { eventTask } from '../../core/world/days.js';

export const task = (def, level, rng) => eventTask(def, level, rng);

// What the man says after a put: the sum until now. With the help on, he also says that it is enough, or too much.
export function putLine(lines, sum, need, helped) {
  if (!helped || sum < need) return lines.put;
  return sum === need ? `${lines.put}.enough` : `${lines.put}.over`;
}
