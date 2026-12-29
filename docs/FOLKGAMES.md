# The folk games of the village children

The children of the villages play folk games, and the hero can join (#30): nhảy lò cò (hopscotch) on a court in an open yard by the road, a few cells east of the east gate of Phù Đổng, and nhảy dây (jump rope) at the feast of Xóm Ruộng. These are folk games that children played in the villages or along the way, in every era. The narrator says nothing about their age (no history note).

The math is inside the play. The child never reads a numeral or a question: the children say the numbers as words.

## Why

- **The court of nhảy lò cò is a number line.** The Vietnamese court has ten squares: 1 to 5 up one side and 6 to 10 back down the other, with a half circle to rest at the top ([Du lịch Việt Nam](https://www.dulichvn.org.vn/index.php/item/14698)). A linear number board game improves the number knowledge of young children, and a circular board does not ([Laski & Siegler 2014](https://siegler.tc.columbia.edu/wp-content/uploads/2019/02/2014-Laski-Siegler.pdf)).
- **Count on, not from one.** Children who counted on from the square of their piece improved; children who counted from one at each move did not (same source). So the children say the number of each square where the hero lands, never "one, two, three" of the hops.
- **The real body moves the most.** First graders who walked a number line on the floor learned more than with the same training with no whole-body movement ([Link et al. 2013](https://www.sciencedirect.com/science/article/abs/pii/S2211949313000197)). A tap on a tablet is not that, so the weekly note of the parent page suggests the real game.
- **Counting by groups** (2s, 5s, 10s, then 3s and 4s) is a strategy on the way to the facts of multiplication (`docs/research/learning-by-doing.md`).

## Nhảy lò cò

- **The court** (`hopscotch` and `hopscotch-to` in the places of `phu-dong`, `tools/maps/era1.py`): ten squares of one cell, drawn with a stick in the packed earth (the ink lines of `src/render/folk3d.js`), and the half circle at the top. No numeral is on the court, but one: on a court that does not start at one, the first square has red lines and its number in dark chalk ("11"), and a child says "Ô đầu tiên này là ô mười một." while he points at it; the child counts on from it (#139: "Eleven what? I don't see numbers on the squares."). Three children of the village (`npc:loco-child`, Tí, and two friends) stand by it. The court is in the open yard of packed earth by the road, a few cells east of the gate, with nothing tall on it, so that a turn of the view always shows it whole: right at the gate, the gate posts and a tree covered it from every angle (#42; `tests/workview.test.js`). The yard is in the stamp of the map, so that it is the same in every world.
- **Join:** when the hero comes near, Tí asks in words ("Vào chơi lò cò với tụi mình đi!"). The action button (the picture of the talk) joins the game. A tap on a child of the game answers with the same ask; from the back of Nghé, the hero gets off first, and the button on Nghé joins the game (#114).
- **The start:** "Hay quá! Đứng ở vạch đầu này nhé, bọn mình gọi ô cho." The start line glows, and the child points at it. When the hero stands at the start line, or stands still near it for a moment (`NEAR_START`, `STILL_START` in `src/core/folk-session.js`), the call comes with no press (#114: a child stood by the court and found the start only by a guess). The shard lies at the feet of the hero. The first time, a child shows it: "Mảnh sành đây: một mảnh của cái chum vỡ."
- **The words with the things:** when a line of a child says "vạch đầu", the start line glows; when it says "mảnh sành", the shard glows and the child points at it (`START_WORDS`, `SHARD_WORDS`).
- **The call:** a child calls a square ("Ô bảy mươi bảy!"), or, at the levels of addition, a square as a number more than another one ("Ô năm, rồi thêm hai ô nữa!"). The first call of a child who did not play before is the second or the third square (`FIRST_REACH`); after each throw in the called square, the calls can go two squares farther (`REACH_MORE`; `profile.folk.reach`). #114: a child of grade 1 got far calls, missed five times, and never got to hop.
- **The throw:** the child holds the action button (the picture of the shard) and lets go. While the button is held, a see-through shard shows on the first square and steps along the court one square at a time, in the order of the squares (`rate` in `data/world/folkgames.json`: the seconds of one step; `aimSquare` in `src/core/folkgames.js`). When the button goes up, the shard lands in the middle of the square of the see-through shard, never on a line; after the last square it is out. So the child finds the called square by counting along the court, and the hold is never a blind guess of time (#114: a child of grade 1 threw five times and never hit the called square). After the throw, the view frames the whole court, the start line, and the shard. In the called square: the hero goes. A miss shows why: the shard lies in its square in the view, and a child points at it and then at the called square, and says both ("Rơi vào ô ba. Ô bảy còn xa hơn.", or "gần hơn"; past the last square: "Mảnh sành bay qua cả ô cuối rồi."). Then the turn goes to the next child. Nothing is lost, and no line laughs at the hero (a line: "Ối, trúng vạch rồi! Suýt nữa thôi.").
- **The first turn** (#212): before the first call, a child of the village throws and hops one time around the court, also over the shard (`showTurn`): "Xem bọn mình nhảy trước nhé: lên bên này, về bên kia."
- **The hops** (#212): one turn is one way around the court: up one side, a rest in the half circle at the top, and down the other side to the start line, where the hero gets the shard. The hero never goes from one end of the court to the other. From the good throw to the end of the turn the big button hops: one press, one square. In front of the shard the button shows the long hop: a see-through hero (`folk:leap`) stands on the square past the shard, where a longer press (`long`) lands, and a child says "Giữ nút lâu hơn để nhảy qua." there, not before. A long press at another square is one hop.
- **A slip costs one square, never the turn** (#212): a press before the hero stands (`settle`: a foot on a line) or a short press at the shard. The friends say it at once, the hero goes back to the last good square (`slip` seconds), and the presses of that time do nothing. Three fast presses cost at most one square.
- **The start place:** after "Vào chơi" the hero walks to the start line, and Nghé stands beside the court (`friendAside`). Away from the start line, the big button walks back to it.
- **The numbers:** the children say the number of each square where the hero lands: "bảy mươi sáu, bảy mươi tám, bảy mươi chín" (count on past the shard).
- **A game:** one turn around the court is a full game with its prize (#203, #212: two children left before the end): the leaves and the seal, one step of growth, and an egg from the children at the first game of each day (`prize`). Then the children ask "Chơi nữa không?", and the big button is the next game for 15 seconds. In a practice, Tí thanks the child, and the child chooses to stay or go back.
- **A court with a step:** a child says the step at the start: "Hôm nay sân bắt đầu từ 4 nhé. Mỗi ô thêm 4 nhé." (`loco.step`).

### By level

The skill of the game is the first skill of the game (in the order of the grades) that the child can learn now and does not know yet (`skillOf` in `src/core/folk-session.js`). Each skill has its courts (`levels`):

| Skill | Courts |
| --- | --- |
| `math.count.120` | a court of ten from one, or from a larger number that the children choose ("Hôm nay sân bắt đầu từ ba mươi sáu nhé."), so that the child counts on past a ten |
| `math.add.10`, `math.add.20` | the call is a number more than another one ("Ô năm, rồi thêm hai ô nữa!") |
| `math.addsub.100`, `math.place.1000` | a court that counts by tens, by fives, or by twos |
| `math.mul.10` | a court of ten that counts by threes or by fours |

Other children, other courts, other starting numbers, and other calls make each set new. The numbers of a court go to 150 at most (the words `num.*` of the language files).

### The children as peers

The turn of another child is in view and short (#114: "I didn't see their turn"): the child throws the shard to a near square from the start line and hops up the court over it, in about four seconds, and the hero throws again. After the second miss of a throw in a row, a child stands beside the hero at the start line and says "Xem tớ ném nhé.": the see-through shard steps along the court, and the child lets go at the called square; then the hero gets the same call again (`throwDemo` in `src/core/folk-session.js`, rule 34: show the action).

The children are peers, not tutors: they say what happened ("Ối, chạm vạch rồi! Lùi lại một ô nhé.") and what helps ("Giữ nút lâu hơn nhé.").

### After the play test of #95 (#99)

- **The level chooses the court.** The courts of a skill in `data/world/folkgames.json` are in the order of the levels, and the level of the child chooses one (`courtPlan`). For counting to 120, the court from 1 is the first level; the courts from 36 to 101 are the second.
- **Where to start.** The children always say "Hay quá! Ra vạch đầu đi, bọn mình gọi ô cho.", also after "Hôm nay sân bắt đầu từ {n} nhé." on a court that does not start at 1. The start line glows (`folk:start`) until the hero stands on it.
- **The court in view.** When the child joins, the three children stand beside the court on the side away from the camera (the angle of the view), so that they never cover the squares.
- **The wave.** The wave button shows in a folk game. A wave gets the next step from a child: where to start, the call of the square and how to throw (a hold of the big button), how to hop, or the goal of the rope.

## Nhảy dây

- **The rope** (`rope` and `rope-to` in the places of `xom-ruong`): two children (`npc:rope-child`, Cò, and a friend) turn a long rope at the feast of the new rice (#23), and in a practice of the rope. The rope touches the ground at each beat.
- **The goal:** the children name the number to reach ("Nhảy đến năm mươi nhé!").
- **The jumps:** a press of the jump on the beat (when the rope is at the bottom, within `window` seconds) is one group more, and the children chant it: "năm, mười, mười lăm, …". A jump between two beats, or no jump at a beat while the hero is in the rope, is a miss: the rope stops on the feet, then turns again a little slower (`slower`), and the chant goes on from the last good jump ("Đếm tiếp từ mười lăm nhé."). Nothing is lost.
- **By level:** twos (`math.count.120`, `math.add.10`), twos or fives (`math.add.20`), fives or tens (`math.addsub.100`, `math.place.1000`), threes or fours (`math.mul.10`), and six to nine (`math.mul.fluent`), ten jumps to a round. A clean round makes the next one a little faster.
- **The big button** jumps too (#210). After two misses, an early press waits for the beat, and the jump comes with the rope (`ROPE_HELP`).
- **Mashing:** two jumps off the beat in a row: the children turn the rope slower and say "Dây chạm đất thì nhảy."
- **A set:** two rounds.

## The learning log and the parent page

- Each throw and each turn of the court, and each round of the rope, is one event of the skill of its level (`skillEvent` in `src/core/session.js`: the learner and the learning log, as the other tasks).
- The profile keeps the day when the child last played each game (`profile.folk`). The weekly note of the parent page (#25) says so, with one line from the practice activity (`real`: `folk.real.nhay-lo-co`, `folk.real.nhay-day`): draw the same court with chalk and play it for real, and say the numbers aloud; jump rope for real, and count aloud by groups.

## Practice links

`?practice=nhay-lo-co` and `?practice=nhay-day` (`data/world/practice.json`) open each game at once, with the child who talks there.

## The parts

| Part | File |
| --- | --- |
| The rules (court, throw, hops, rope) | `src/core/folkgames.js`, `data/world/folkgames.json` |
| The games in the session (children, join, calls, mentor loop, log) | `src/core/folk-session.js` |
| The court lines and the rope | `src/render/folk3d.js` |
| The looks of the children and of the shard | `data/figures.json`, `thingLook` in `src/world/figures.js` |
| The hop of the big button, and the jump button (`jumpUp`) | `src/core/folk-session.js`, `src/ui/village.js` |

## Tests

- `tests/loco212.test.js` (#212): at each grade the big button alone ends one turn with at most 14 presses; three fast presses cost at most one square; the see-through hero stands where the hero lands.
- `tests/loco114.test.js` (#114): the see-through shard steps along the court one square at a time and the shard lands on its square, in the frame of the view; the call comes with no press at the start line, with the glow and the point of a child; the line of the shard the first time; the first call is a near square; a miss shows why, with no child on a square; the turn of another child in view; the demonstration of a throw after two misses; no line laughs at the hero; a tap on a child from the back of Nghé.
- `tests/folkgames.test.js`: the court in the Vietnamese order and the courts of the levels; the throw; the numbers said are the squares where the hero lands (count on); one way around the court; a slip costs one square; the rope counts a group for a jump on the beat, and a miss keeps the count.
- Stories: `practice-nhay-lo-co` (a throw, a press too soon on a line, and one way around over the shard) and `practice-nhay-day` (jumps on the beat by fives to fifty, one miss, two rounds). The laws of the stories check that no numeral shows in the world.
