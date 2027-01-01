# The tasks of the world

This file has two parts: how every task plays (the moves, the one action button, and the next step), and the work of the story in Era 1.

## How a task plays

Every task in the world must be clear to a child of six. Young children need large touch targets, a precise drag is hard for them, and a thing in the world is only a few millimeters on a phone (see issue #34). So one rule is the same for all tasks: **a tap goes there, the button does it.**

### The controls

- **Move:** the stick, the arrow keys (or W A S D), or a tap on the ground: the hero walks there.
- **The action button** (E or Enter on a keyboard): it does every step of every task.
- **The jump** (Space, or J) and **the wave** (ask for help, `docs/MENTOR.md`).
- **The view** turns with the buttons at the bottom right, or with Z and C (`src/core/keys.js`).
- **A tap on a thing or a person** walks the hero to it and makes it the target. A tap never does a step of a task, and a tap on a person never starts a talk: the button does. Out of a task, a tap on Nghé pets her; in a task, a tap on Nghé is a tap on what is under or behind her, and Nghé never stands on a place of the work (#47).
- **What a tap hits** (`src/world/hit.js`, the same for the village and the tests): a place of a task under the finger comes before a thing that only touches the finger with its margin, and before a person who stands in front of it. A tap on water stops at its surface. A long press that does not move is a tap too.

### The target

- The target is the thing in reach that the button acts on now (`action()` in `src/core/session.js`). The thing in front of the hero comes first; a thing behind the hero comes last; the thing of the last tap comes before the others.
- **The next press never undoes the last one** (#47, #54). After the act on the target of a tap, the tap is used up. A thing comes back from a place, a plank comes back from a span, and a thing goes back on its own heap only after a tap on it (with the heap in reach or not). A chalk mark goes away only after a tap on it. With a heap of the work in reach, the finish at the person (a try) comes after a tap on the person, or when the press has no other work in the task, near or far. With no heap in reach, a press does the finish. The give of the basket of the healer always needs a tap on the healer (#63): a give is a try, and a press never knows that the basket has enough. A finish with no tap comes only after a put of the child in the task: the first step that the mentor shows is not a try.
- **The work comes first** (#54). While the task of a person is open, a talk to that person is a call for help, and it needs a tap on the person. A press with no tap does the nearest work. In a task, when no work is in reach (only a talk, a look, or Nghé), a press walks the hero to the nearest work of the task (the heap, the place for the thing in the hands, the anvil, the culms; at most 40 cells away), and the act comes at the end of the walk. An act that goes on while the button is down (a slash) does not start at the end of a walk: the button is up. The walk goes only to the work of the task whose area the hero is in (its pool of light, #65, or next to the person who gives the task), never to another task or back across the village (#66). A thing of a task in the hands flies back to its heap when the hero leaves the area of the task, and the hands are free.
- **A press during a walk does the act of the picture at the press** (#66). At the end of the walk, the press does that act on that target when it can, or the act of the button on the work of the same task (a press walked to the heap of rods, and at the mat the button puts a rod on the mat); if not, nothing, and the button pulses. It never chooses a talk or a ride in place of the work. During the walk to a tapped person, place, or thing, the button shows the act at the end of the walk at once (#68): the rope at the teacher, the basket at the healer, the pick at the plank pile. A press during that walk does that act at the end of the walk, one act for each press. When the walk ends `stuck` or that act is not there, the press does nothing and the button pulses: it never does the ride or another act.
- **A tap on a thing that the open line names goes on with the talk** (#66). Grandma says "Chạm vào Bông, rồi bấm nút lớn để cưỡi." as the last line of her first talk, and a tap on the calf closes the box and chooses the calf.
- **A walk to a person goes to where the person is** (#66). A person who walks (to the station, home) is followed to the end. On Nghé, next to a person or the enemies of an encounter, one press gets the hero down and opens the talk.
- **One press, one thing** (#61). At the mat of the teacher and the basket of the healer, when the heap and the place are both in reach, a press with empty hands takes one thing from the heap and puts it on the place in one move: a child who counts the presses counts the things. When the place is out of reach, the press only picks. A tap on any thing of a heap chooses that heap. A tap on a thing on the place still takes it back (#47). The thing of an example (the first step of a person) is the person's until the person takes it back: a press never takes it, and the example never takes a thing that the child put.
- **Things that a child can count** (#61). The rods on the mat lie in rows of five, with a space between two rods: a full row is five, and two full rows are ten. A rod is more than 4 pixels wide on a phone at the zoom of the start. The place of the mat, where the hero works, is on the far side of the mat from the camera of the start, so the hero does not hide the rods. At the start of the task of the teacher, the pips of the goal bar light up one at a time while he says how many bundles he needs ("Thầy cần hai bó."); a tied bundle flies from the mat to its pip, and the pip fills when it lands. Each bed of the healer has a small sign with a picture of its herb and no word; the healer says the name of the herb when the child takes a bunch and after a tap on a bed. The animals stay out of each place of an open task (the mat, the basket, the beds, the line, the hearth), with a margin of 2 half blocks (`taskPlaces` in `src/core/world/systems/steer.js`).
- **The button never knows the answer** (#63). A press never reads a number that the child must find: the count of each kind of the healer (`each`), the space of the row of the fisher (`space`), the count of the teacher (`bundle`), the bowls of Gióng (`heads`), the ore of the iron horse (`ore`), the parts of the stem (`parts`), the middle of a stem, the gap of the bridge, or the count of a raid. A press does the same again. The choice that carries the math comes from the child: a tap, a walk, or the count of the presses. So presses alone never finish a task that needs a number; a child who counts right still finishes with few touches.
- **The same again** (#54, #63). With empty hands, a press takes the same kind of thing as the last pick of the child (the mentor sets it only before the child's first act in the task). At the healer, a press takes the same kind with no limit, and only a tap on another bed changes the kind; when that bed is empty, a press takes nothing. At the other tasks, a press takes another kind when the heap has no more. A tap on a thing chooses it.
- **The next stake** (#63). With a stake in the hands and no tap, a press puts it at the point of the row nearest to the hero, and the ghost shows it. When that point has a stake, the stake goes at the next free point after it (one half block). A tap on a point of the row chooses that point. The heap has only a few extra stakes (`extra`), so a row that is too close does not reach the float.
- **Never on the ground** (#54). In a task, the button never puts a thing of the task on the ground: it goes to its place, or the button does nothing. A place of a done task is never a target (the forge of the smith and the hearth of the iron horse are at the same place). The button and the world measure the reach of a place to the same point: the point of its rect nearest to the hero (`nearestPoint` in `src/core/world/zones.js`).
- The point of each place of a task is the middle of its rect; the hero stands at its edge to work there. No thing of a heap lies in the rect of a place.
- A press while the hero still walks to the target of a tap comes at the end of the walk (a child presses at once).
- **A full place takes no more** (#68). At 14 rods on the mat (`MAT_MAX`, `hasRoom` in `src/core/world/systems/work.js`), the one move does not take a rod, and the button does not show the put on the mat. With a thing in the hands that no place of its task takes, the button shows the way back to its heap.
- The target has a thicker ink outline and a soft light on the ground under it (`mark()` in `src/render/figure3d.js`). The button shows the picture of the act. With no target, the button is dim and has no picture.
- **Places on a line** (a stake on the line of the fisher, a chalk mark on the stem, a plank at the gap of the bridge, a trap in the stream): a pale ghost of the thing shows at the spot in front of the hero, on the half-block grid. A press puts the thing at the ghost. A tap on the line chooses the spot.
- When the button acts, the target pulses once.
- On Nghé, the only target is the way down.

### What the button does, the same in every task

| Where the hero is | The act | The picture |
| --- | --- | --- |
| Empty hands at a thing that can be carried | Pick it up. One press, one thing. | A hand that holds a thing (`hand-pick`) |
| A thing in the hands at a place that takes it | Put it there. One press, one thing. | A hand that sets a thing down (`hand-put`) |
| Empty hands at a heap, with its place in reach (the rods and the mat, the herbs and the basket) | Take one thing and put it on the place, in one move (#61). At the healer, the line says the put: "Ngải cứu vào giỏ rồi." | A thing that goes from the heap to the place (`hand-move`, #64) |
| A thing in the hands, anywhere else | Put it down on the ground. | `hand-put` |
| Empty hands at a place with things in it | Take one back: the last thing put (on a line or in the stream, the thing in front). | `hand-pick` |
| At the person of the task, during the task | The person checks the work (the finish). | The picture of the finish (below) |
| The glowing iron on the anvil | Quench. | A drop of water (`water`) |
| The bellows, with lumps in the hearth | Blow. | Fire (`fire`) |
| A bronze drum | A beat. | The drum (`drum`) |
| The jar of feed | One scoop for each press; the pour ends one second after the last press (#55). | The jar (`jar`) |
| A standing culm of the staffs | While the button is down, the mark goes up the culm; when it goes up, the slash is at the mark. | A knife (`knife`) |
| A stake of a plot in a choose round | Choose that plot. | A tick (`check`) |
| A plank outline of the guess at the bridge (the outline in front of the hero) | Choose it: the bridge takes that many planks. | A tick (`check`) |
| The stem of the woodcutter | A chalk mark at the ghost; at a mark, the mark comes away. | Chalk (`chalk`), or the clear sign (`clear`) |
| A gift in the hands, at a person who takes the rest of the loot | Give it. | A hand that holds a thing out (`hand-give`) |
| A person with no task for the child | Talk. | The speech bubble (`talk`; the loudspeaker `speak` is only for the voice: it reads a line aloud) |
| Nghé | Get on. | `ride` |
| On Nghé | Get off. | `ride-off` |

The raised hand is only the wave button, and the jump has its own picture: no two buttons on the screen have the same picture.

### The picture is the act (#60)

A press does the act of the picture that the child saw. When the picture of the button changes for a reason that the child did not make (a person or Nghé comes into reach or goes, the hero stops at the end of a walk, the hero turns), the new act starts 0.6 seconds after the new picture shows: a child of five or six presses about half a second after the child sees a picture. In that time a press does the act of the old picture when it is still possible; if not, the press does nothing and the button pulses once. A change that comes from a press or a tap of the child is the act at once (after a pick, the next press puts), also when the press waited for the end of a walk and did its act there (#68).

### One act for the picture and the press (#68)

The session keeps the act of the button (`session.action()`): its kind, its target, and an id. The view draws that act and sends its id with the press (`{ type: 'hands', id }`, and `{ type: 'hold', id }`). The session does that act, or nothing (the button pulses); no other path chooses an act at the press. The act of an older picture (up to two seconds old) is done only when it is still in reach. During the walk to a tapped thing, the same act on a like thing (the same kind and size, in the same place) is the same picture with the same id, and a press on it does that act on a like thing at the end of the walk (on the way to a plank of five, the act goes from one plank of five to the next). Each press tells its act in the event `press` (`id`, `act`, `target`, `done`). Two presses in one step do two acts on two things: the second press waits one step, until the world took the first act (the first put a bunch in the basket, and the second press put the same bunch there again). The buttons of a talk box (listen, next) sit on its top edge, away from the big button, and after a talk box closes the big button takes no press for 0.6 seconds: a child taps the next arrow one more time after the box closes.

### The bridge: one task, marks, and the plank of the child (#71)

The bridge is a task of the fisher, and a person gives one task at a time: the bridge opens when the trial of the fisher is done, or while the fisher is not at work and his trial is not open (at night Nghé helps there). While it is closed, its planks for the guess do not show, its planks do not move, and it has no light. An open gap has the marks of a ruler beside the planks, one tick for each unit and a long tick for each fifth, and each plank has a thin line between two units. After a try the person counts the units one by one from the near end, "một, hai, ba, bốn", and each mark lights up at its word (`unitSteps` in `src/core/mentoring.js`); the planks of the try stay for the count (`countTime` in `src/core/world/zones.js`). A plank that is too long stops the count at the far bank: its part over the far bank glows, and the fisher says "Tấm này dài quá.". A press at the pile takes a plank of the length of the last pick; a tap on a plank of the pile chooses its length. At dusk and at night the open bridge has its own pool of light (`taskPools` in `src/world/light.js`). When Nghé says the line of the guess (the fisher is at home), the view turns and leads to the planks for the guess, so that all of them are on the screen with the hero (the event `workView`, key `bridge`). After the guess, the line of the next step leads the view to the pile and to both ends of the gap in the same way.

### Walks to a star and to a person (#72)

A tap on the star of a person (or on its arrow at the edge of the screen) walks to the person where the person is now, not to where the person stood at the tap. Near the person, the walk to the person takes over: it ends on a free cell beside the person, on the shortest way (never around a mat or a wall to the far side), with the hero turned to the person. At the end of a walk to a star, the view shows the person and the hero near its middle. When a leg of the walk stops (the event `stuck`), the next plan goes around the cells where it stopped for 20 seconds. Each star at the edge of the screen has its own arrow with its face; arrows in about the same direction stand side by side along the edge. Nghé never stands in the body of a person: it steps out to the side.

### A tap always walks (#95)

A plan of a walk counts the people near the hero and the narrow gaps between a person and a wall (#44, #56). When no cell next to the hero is open with these rules, the first steps of the plan (2 cells around the hero) go without them, so that the hero walks out the way that it came in (`pathMap` in the session). A point where the game moves the hero by itself (the side of the mat or of the basket, `besideWork` and `stepFromFront`) must have a way back: from it, a walk reaches each place of the task and each of its heaps and piles (`wayBack`); else the other side, else the hero stays. A walk that ends, or stops with `stuck`, in a cell with no open cell next to it takes one step back along its way (`stepBackIfShut`). `tests/walk95.test.js` checks the five people, the bridge, the cart, and the ducks at the four angles of the view.

### A tap next to a person always walks (#117)

**The cause.** Next to the teacher, two open cells between a wall and the body of the teacher had no way out, and the cell of the hero had one open cell next to it, so the escape of #95 did not come; another point was a cell between a wall and the pad of the solid mat. Now the escape comes when the open cells that the hero reaches with the people are a small pocket (at most 12 cells, `pocket` in the session) with no way out. In a pocket, the cells near the hero count a solid box (the mat, a heap) with no pad, and no people.

**A tap never ends with no move.** A walk to a thing with no way around the people takes a way through them; with no way at all, the hero walks straight toward the point as far as it can go (`edgeStop`). A tap near enough to the target only turns the hero, but when the button still shows a walk (the act of the target needs a step nearer), the tap walks. The press of a walk uses the same way.

**Tests.** For the teacher, the healer, the fisher, the woodcutter, and the smith, after the first demonstration, from points all around the person at 1 to 3 half blocks (every 30 degrees), a tap on the heap or the place of the task moves the hero more than one half block, or the work is in reach (`tests/walk117.test.js`).

### Help that fits the work as it is (#96)

A help is the next step of the work as it is now. At the mat of the teacher, with a bundle of rods or more, the hint is the count and the tie: "Con đếm số que trên chiếu, rồi đến chỗ thầy và bấm nút lớn.", the rods glow one by one, and then the teacher. After each bundle, when more bundles are needed, he says it at once ("Thầy cần thêm một bó.", `scholar.more`), and the heap glows. After an escape at the fisher, the hint is the hole ("Cắm một cọc vào chỗ hở này nhé.", the free point in the middle of the space glows) until a stake stands in it, and a row that did not change gets no new tide. Each event of a day has its own line of the next step (`show` of `event-cart`, `event-flood`, `event-market`, and `event-duck`); at the ducks, the nearest lost duck glows, and then the pen. After a short count at the ducks, a wave points at the nearest lost duck of her flock and the view shows it ("Kia, một con vịt trắng của cô."), never the count of the pen again and never a duck that she brings herself; from grade 3 she counts the ducks of the pen by twos (by fives for more than twelve), and from grade 4 she says the total at once and what is lacking ("Mười con. Còn thiếu hai con.", #113). No hint comes after the end of a task: a move other than the count does nothing, and a line of the next step (`ready`) that waits in a script does not come.

### The help comes from the work as it is (#105)

**After a load, the person goes on from the world.** The memory of a mentor is not in the save. A task that is under way when its mentor starts (a commit, a thing on its place, a mark, or the hole of an escape: `underwayOf` in `src/core/mentoring.js`) gets no start demonstration and no "Cháu thử trước đã" again; the first help reads the work. At the fisher: with an empty pile and a hole, the stake to take back glows first ("Chạm vào cái cọc này …"), then, with the stake in the hands, the hole ("Cắm một cọc vào chỗ hở này nhé."). "Đủ hàng rồi. Xem nước lên nào!" comes only when a tide comes after it: the row changed since the last tide (`rowChanged`); else the hole again. The save of a tester (`docs/reference/saves/ti-save.json`) plays to the end of the fisher in `tests/help105.test.js`.

**A press or a tap at the work that does nothing is a try.** A press of a dim button, a press that waits and does nothing, or a tap on a thing or a place of a task makes the task acted for its mentor (`touched`), so a wave after it shows where to stand and what to tap (`show`), never "Cháu thử trước đã, để xem nào." (#105: a child of K pressed three times and heard it: "But I DID try!").

**A wave is never silent.** A wave always gets a spoken line: when the mentor has no new move, the person says the last help again and points (`docs/MENTOR.md`).

### The teacher at grade 4 after the play test (#107)

**A thing comes back from each place.** A tap on a thing on a desk, in the box, on a leaf of the healer, or in the row of bands chooses it, and a press takes it back (`TAKE_BACK` in `src/core/session.js`): no place of a task keeps a thing that the child cannot take back (rule 5).

**The help of each form.** At the share of grade 4 and the big bundle of grade 5, the moves of the mat of grade 1 do not come. The mark is the count of the desks and of the box, or of the table, with its line ("Thầy đếm từng bàn nhé."). A demonstration, a smaller task, or a share is a demonstration of the form on another instance at a free place next to the child: the teacher deals seven rods onto three small mats, one to each in turn, and puts the rest in a small box ("một, hai, ba … Mỗi chiếu hai que, thừa một que bỏ vào hộp."), or five rods onto two mats for a smaller task; at grade 5 he counts ten bundles and ties one big bundle ("Mười bó là một bó lớn."). The show points at the heap and at each desk. A full mat at the share is never "a mat to tie"; at grade 5 the line of a full mat names the bundles (`formDemoSteps` and `formAct` in `src/core/mentoring.js`). The level of grade 3 (the bands) keeps the help of the mat: its frame has a place for each rod of a bundle.

**A desk tells what it has.** A tap on a desk or on the box with empty hands (or on a thing on it) makes the teacher say what is there: "Bàn này: hai bó, hai que.", "Hộp: một que." (`deskSay` in `src/core/session.js`). It is a check of the child, never a commit.

**The desks stand near the heap.** Each desk stands at most 3 cells from the heap, with a lane of about two cells between it and the heap: a column of three west of the heap, then a row south and a row north (`deskSpots` in `src/core/world/systems/work.js`). Each desk has a mat of its own color: red, blue, yellow, green, and white. Tests: `tests/teacher107.test.js`.

### The teacher at grade 4: the last rod, the help after a check, and the deal (#116)

**The last rod comes with a tap near it.** With empty hands, a tap within a finger of a rod on the mat of the share chooses it (`nearTake` in `src/world/hit.js`): the mat takes nothing from empty hands, and a rod that lies flat has almost no body on the screen. The care of #79 (a tap near the basket took a bunch out) holds at the other places, and at the mat while the hands hold a thing. After the untie of a bundle the mat is a heap of the work: a press with empty hands takes the loose rod nearest to the hero, also with no tap.

**The check needs a tap on the teacher.** While a rod lies on the mat, the press near the teacher takes a rod; the check comes after a tap on the teacher, as the talk says.

**The help after a check reads the work.** After the count of the desks and the box, the teacher says the next step from the work as it is: when the desks differ, he points at the desk with the fewest rods and says its count ("Bàn đỏ ít que hơn: mười hai que."); when the desks are equal and fewer rods than desks are left, they glow, he points at them and at the box ("Còn một que thừa: bỏ vào hộp nhé."); else the rods not shared yet, or the box with enough rods for one more on each desk. The share on another instance ("Xem thầy chia năm que cho hai chiếu nhỏ nhé.") comes at most one time in a task, and only after a wave (`SHARE_SHOWS` in `src/core/mentoring.js`).

**A put on a desk is seen.** A tap on a desk with a thing in the hands walks the hero next to it; a press puts there only from at most 4 half blocks of the edge of a desk (`DESK_REACH`), and after a tap on a desk the put goes to that desk only. The desks stand close together near the heap, with no open cell between two of them, so the step out of the view (#94) does not move the hero at a desk. For the first three puts on a desk, the teacher names the desk by its color and says what it has ("Bàn vàng: một bó, năm que."); after that, one time, "Chạm vào một bàn thì thầy nói bàn có gì."

**The deal.** With empty hands, a press at the heap or at the mat takes one loose rod for each desk, when the place has that many (a handful, `rod-hand-3`); a press at a desk deals them, one to each desk in turn from the first desk, and the teacher says the count of each desk ("mười ba, mười ba, mười ba"). Young children share by dealing one to each in turn (Frydman and Bryant 1988): the deal is the division, and a trip for each rod does not add to it. A handful put on the mat, the box, or the heap goes there whole. The check counts the rods of a handful in the hands as not shared yet.

### The healer at grade 4 and the beds after the play test (#108)

**The model basket is a thing of its own.** At grade 4 the model basket stands on a mat of its own (pale, with red edges), with its two leaves in a row, on free ground away from the beds and the basket of the healer (`modelSpot` in `src/core/world/systems/work.js`: no part of the group is near a thing of the task, so the hero can stand at each bed). The small basket has a red band. The talk names it ("Còn đây là giỏ mẫu: hai thang, mỗi lá là một thang."), and a tap on it makes the healer count it by kinds ("Giỏ mẫu: bốn bó ngải cứu, hai bó tía tô và sáu bó rau má.", `modelSay` in `src/core/session.js`). That is the model, not the need.

**The first step of the model deals the model.** The healer deals the model onto the two leaves, one bunch at a time, says "Một lá là một thang.", and puts the bunches back into the model. She never puts a bunch into the basket of the child, also not for a moment: the deal shows the take and the put, and she points at the beds and at the basket.

**No help puts part of the work at a level with a structure.** At the levels of doses, model, and fractions, the moves that put things show the step of the level in their place: at doses she points at the leaf of one dose and at the basket ("Một thang như lá này."); at the model she deals the model onto the leaves and says how many doses she needs; at fractions she points at the rows of six (`healerFormSteps` in `src/core/mentoring.js`).

**The check by doses.** After a wrong basket at the levels of doses and model, the healer lays the bunches of the child onto leaves beside the basket, one dose on each leaf as far as they go, and says what the last dose lacks or what is left over ("Thang thứ ba còn thiếu tía tô.", "Thừa hai bó rau má."). Then the bunches go back into the basket (`doseSteps`). A basket is right at these levels only when it has the number of each kind that she needs.

**The bunch in the hands.** The big button shows the picture of the bunch in the hands, or of the bunch that a press moves in one move (`buttonThing` in `src/core/session.js`). A tap on another bed with a bunch in the hands: the hero puts the bunch back on its own bed on the way, and the healer says "Bó tía tô về luống tía tô.". A press takes from the bed of the last tap, never from another bed near the hero.

**Beds that a child can tell apart.** Ngải cứu is tall and grey-green, tía tô has indigo leaves with a red top (the palette has no purple), and rau má is low with bright round leaves. The sign of each bed has the picture of its leaf on four faces, so that a picture faces the camera at each turn of the view. A line of the talk that names a bed makes its sign glow too, and a roof in front of the things that a talk names fades, also before the task opens.

### The place of a press at the fisher and the woodcutter (#109)

**Both sides of the rule.** The talk of the fisher says both sides of his gap: "Mỗi khe bằng khe này nhé: rộng quá thì cá chui ra, hẹp quá thì không đủ cọc."

**No stake into a space that is already too narrow.** A stake of the child does not go into a space narrower than half of the gap of the fisher (`tightSlot` in `src/core/world/trials.js`). The fisher points at the last stake of the row, it glows and bobs, and he says "Chỗ này chật rồi. Cắm tiếp từ cọc cuối nhé." At the second such press in a row, a ring shows his gap from the last stake ("Đi tới vòng tròn này, rồi cắm nhé."). A stake into a hole (a space wider than his gap) always goes in. The press never walks to the ring by itself: a press never reads a number that the child must find (#63), and a tap at the ring chooses the place. With all the stakes of the pile, the narrowest row that the rule lets a child make reaches the float, so the pile runs out only after a take-back or at another length of the row.

**What the see-through things are.** The first time that the hero comes to the row with a stake, the fisher says once "Cái cọc mờ là chỗ cháu sẽ cắm." Before the first mark of the woodcutter, the ghost of the chalk is a see-through band on the stem at the feet of the hero, and it moves when the hero walks along the stem; at the first mark, the woodcutter says once "Phấn mờ là chỗ cháu sẽ vạch." After the first mark, the ghost is the bright chalk of #80.

**After a take-back, the ring goes to the hole.** With a hole of an escape open, the ring and the line after a take-back go to the middle of the hole ("Cắm vào chỗ hở này nhé."). With no hole, they go toward the float (#97).

**Only the stake to take back is bright.** The frames of the narrow gaps are thin and grey. The stake to take back glows and bobs, and the fisher points at it.

### A row that a child can always finish (#115)

**The float always takes the last stake.** The rule of narrow places never refuses a stake at the float: the float is the end of the row, and a short last space is the way of the fisher to close a row (`tightSlot` with the length of the row). In a play test, the rule refused the float after a last stake one point short of it, and the row of a boy of grade 2 had no allowed point at all. Of the two ways that the issue gave, this one keeps the tide at the float (`atFloat`), so that the water comes when the child sees the row reach the float.

**A ready row takes no more stake** (#209). When no gap of the row is too wide, the fisher says "Hàng đủ cọc rồi. Bỏ cọc này lại đống nhé.", and the press puts the stake in the hands back on the pile. Only a tap on the free float still puts it there. Before, the press put the stake in the row, and the fisher sent the child to a ring that helped nothing.

**A ring is never at a refused point.** The ring of the second refused press goes to the next point of the fisher (one gap after the last stake) when the rule allows it, else to the free point that the rule allows nearest to the hero (`allowedSlots`; in a play, the nearest point was between the two first stakes of the fisher, half his gap). After the ring shows, a refused press says the line of the ring again ("Đi tới vòng tròn này, rồi cắm nhé."), and the fisher points at it: a child who only pressed heard "Chỗ này chật quá." ten times. When no free point is allowed, the fisher points at the stake to take back (`takeBackSlot`: a stake of the child whose take-back opens a point, nearest to the hero), it glows and bobs, and he says "Nhổ cái cọc này lên, rồi cắm lại nhé." A row that holds the fish already takes no more stakes: the fisher points at the pile, "Hàng đủ cọc rồi. Bỏ cọc này lại đống nhé.", and the button puts the stake back on the pile.

**Never a dead end.** On load and after each put, a stake in the hands with no allowed point gets the same line at once (one time for each state of the row), and a wave gives it too, never "Cắm cái cọc này lên hàng nhé." With the float rule, a row that does not hold the fish always has an allowed point (the float, or a point in a hole); a test puts random allowed stakes into rows of 4 to 20 points.

**A tap on the ring chooses its point.** A finger takes a point of the row on its upright line from the bed of the river to the surface of the water, where the ring floats, and up to the top of a stake that stands there (`rowUnder` in `src/world/hit.js`). With a stake in the hands, a tap on the water within one gap of the row chooses the point there. The hero walks along the bank to that point, and the next press puts the stake there.

**One rule in the words, and the see-through stake stays near.** A refused press says both sides of the rule: "Chỗ này chật quá. Mỗi khe bằng khe của chú: rộng quá thì cá ra, hẹp quá thì thiếu cọc." The see-through stake is at the point under the hero; when a stake stands there, at the free point next to it that the rule allows (at most one gap away), never in the middle of the row.

**A line said once is said.** "Cái cọc mờ là chỗ cháu sẽ cắm.", "Phấn mờ là chỗ cháu sẽ vạch.", and "Giờ đến lượt cháu." keep their place in the voice as a line of the goal does (#106): a hint that comes in the same step waits behind them.

### Every line is heard (#73)

A line that says what happened to the work of the child (the iron bent, the piece is too short, the fish swam out, the count of the work and its extras or empty places) has the mark `happened` in its event `call` and `open` (`src/core/world/systems/work.js`, the move `count` in `src/core/mentoring.js`). In the voice of the bubbles it is the kind `world` (`src/core/bubblevoice.js`): it never goes, and no later line of the same person takes its place; a later line of that person waits until the voice said it, and its bubble waits too (`src/ui/village.js`). A word of a count never goes either, also when the same number of the row before still waits. After a wrong row of the fisher, the fish swim out at the widest space, the space glows (`why:fisher:space`), and the fisher (or Nghé, while the fisher is away) says "Chỗ này hở quá, cá chui ra mất." (`fisher.escape`) at each level of help; the handover of the checking changes only the moves of the mentor. The move `picture` (another station) does not come in the first visit of the child to a task (`visits` in the memory of the mentor), and a wave never gives a break or a picture: it gives the next help of the ladder. After a late quench the smith says "Sắt nguội mất rồi, nên cong. Sắt vào lò, lát nữa lại đỏ."

### When the work is right, the person says it (#74)

After a wrong tie or give, the person counts the work of the child; the healer names each row before its count ("Ngải cứu: một, hai, ba."), and says the extra bunches of each kind ("Thừa một bó ngải cứu, bà để lại luống."). When the extra things are back on their heap or bed, the work is right: the person says the count of the work now ("Giờ chiếu có mười que.", "Giờ mỗi loại có hai bó."), no help of the mentor comes (no demonstration, no smaller, no share, no offer; the record keeps the try as a try with help), and the next press finishes the task: the tie or the give comes before the one move of the heap (`readyFinish` in `src/core/session.js`), until the child puts or takes a thing. The world and the count share their times (`springEnd`, `layEnd` in `src/core/world/zones.js`). A right bundle that does not end the task has its line ("Thầy buộc được một bó."). A help that puts things puts each one in view, counts it aloud, and says what was put ("Bà bỏ hai bó rau má.", or "Đặt hai cái rồi."); no line comes before the puts, and a help with nothing to put is the count of the work. The fourth put of the same herb in a row says "Lại một bó ngải cứu vào giỏ rồi.", never an order. While the child works in the area of a task, its person stays at the spot of the work (`schedule.hold`): the plan of the day waits until the child leaves. The basket is given only at the basket. When the hero stops next to a heap of another kind than the last pick (the beds of the healer), that heap is chosen, as a tap on it chooses it. Next to the basket, the view comes closer, as next to the mat (the frame of the work, #83).

### The woodcutter: the pieces, the marks, and the bamboo (#75)

After a cut that is not right, the pieces lie side by side, and the woodcutter counts the rings of each piece, "Khúc này: một, hai, ba.", and each ring lights up at its number (`pieceSteps` in `src/core/mentoring.js`). When the number of pieces is not the number that he asked for, he says it ("Có hai khúc. Anh cần ba khúc."); the button still cuts after one mark, because the number of marks is the math. Then the short piece glows, he points at it and says "Khúc này ngắn quá.", and it breaks; equal pieces do not break. The pieces stay a little, and then the stem is whole again. The world and the count share their times (`cutCount` in `src/core/world/zones.js`); the time of the line of the number of pieces is in each count, said or not, so that the button stays blind to the number of the task. A tap on the ground beside the stem is a tap on its nearest ring: the hero walks beside that ring, and the chalk shows there. The stem is solid, and the hero stands beside it on the side away from the camera (the view tells the session its angle with the command `view`). After the child turns the view, no work turns the view by itself for five minutes (`HAND_KEEP` in `src/world/turns.js`). The first lines bring one new word each with its thing: the bamboo, the chalk (a stick of chalk at the start of the stem), and "Anh cần ba khúc dài bằng nhau, như thế này." with a sample of equal short pieces. The mark of the mentor lights the pieces between the chalk marks one at a time and counts their rings.

### The fisher after #88 (#92)

**The marks show.** Each narrow gap of the row has a bright yellow frame on the water around it (`gap-frame-<n>`), as clear as the ring of a cue, and the stake at its end glows and bobs (the `bobs` of the event `cue`) while the fisher points at it with "Chạm vào cái cọc này, …".

**A hint never asks for a thing that is not there.** With an empty pile, the hint of a wave (`show`) is the take-back of a marked stake (`tight`), also after the first time; never "Lấy một cái cọc ở đống, …".

**The stakes for the rest at once.** After the demonstration, the fisher brings in one go the stakes that the row still needs at his gap: one for each part of a gap that is too wide, and the rest to the float (`stakesNeeded` in `src/core/world/systems/work.js`). The pile moves next to the end of the row (`NEAR_ROW`), so that the child does not walk far for each stake. A row that needs no stake (a stake stands at the float) gets no stakes, and the water rises after `FLOAT_WAIT`.

### The woodcutter after the play test of #85 to #89 (#91)

**One mark for a tap and two presses.** A press that marks the ring of a tap also walks the hero to that ring, so that the next press is the knife, not a second mark at the feet. A second press in the first second after a mark (`MARK_AGAIN`), with no new tap, does nothing: not a second mark, and not a cut.

**After too few pieces, how to add a mark.** When the new stem comes after a cut with too few pieces, the woodcutter says "Cháu đi đến chỗ khác trên cây tre, rồi bấm nút để vạch thêm một dấu." (`woodcutter.addMark`), and a thin yellow band (`mark-glow`) glows at each ring where a mark can go, until the hero walks or makes a mark (`addMark` of the zone).

**The example shows.** The sample of equal pieces lies by the far end of the stem, on the side of the talk, away from the woodcutter and from the hero who talks to him (before, it lay under them). The line "Anh cần hai khúc dài bằng nhau, như thế này." names the sample and the stem, so that the frame shows both.

**Help sooner for the youngest.** For a child of grade K or 1 (grade 1 or below), after two cuts that are not equal, the woodcutter shows the halving when the new stem comes, before a third try: a short stem of 6 next to the child, a chalk mark in its middle, and he counts the rings of each half ("Mỗi khúc ba đốt: hai khúc dài bằng nhau."; the `demo` of `trial-woodcutter` in `data/world/mentors.json`, `woodCut` in the session).

### The woodcutter: which way to move the chalk, and the marks of grade 5 (#118)

**The two pieces side by side, and the difference glows.** After a wrong cut, the pieces lie side by side with their ends together (as before). At the levels of grades 1 and 2, when the cut has the right number of pieces, the part of the long piece that sticks out past the short one glows, and the woodcutter points at it: "Khúc này dài hơn." Then the stem comes back whole, the chalk of the last try stays on it, thin and grey (`chalk-old`), and with two pieces he points from it toward the long piece: "Vạch dịch về phía này một chút." The first time, he says "Chạm vào cây tre là chọn chỗ vạch."

**A short count.** At the level of K and grade 1, the count of a piece is one number ("Khúc này bảy đốt."), while the piece glows (`cutCount` with quick in `src/core/world/zones.js`); the count ring by ring comes after a wave.

**The demonstration beside the child.** The short stem of the halving lies toward the camera from the hero, across the view, on free ground (`stemBeside` in `src/core/mentoring.js`), and the view frames it until it ends (#85).

**The knife when the marks are enough.** At a level of more than two pieces, the button stays the chalk until the stem has as many marks as the cuts that the level needs (`marksFor`); at the first mark the woodcutter says once "Anh cần ba khúc: vạch hai dấu rồi mới chặt." A tap on the woodcutter still cuts at any time.

**The rest in words.** At grade 5 the end says the rest with its fraction and the whole: "Phần còn lại năm đốt: năm phần mười hai cây tre. Ba phần cộng lại là cả cây tre."

**The stem in view.** A tap within a finger of the stem chooses the ring nearest to the tap (#80, #109), and the frame of the work holds the whole stem while the hero marks. The hero keeps its side of the stem (#80: a walk around an end to the far side took a long way, and the marks of a tap landed late); the chalk under the hero shows over the body of the hero (#80).

### The boat of the fisher: a load that a child can count, and the reason (#119)

**The load stands up and is counted.** The stakes in the boat stand upright in a row along the boat (`stake-rack`), at most 0.9 half blocks apart; the boat is 6 half blocks long, so that a load of nine stakes stands at least 9 pixels apart on a phone of 390 × 844 in the view of the task. In a play test the stakes lay flat in two layers, and on a phone they were one grey thing. At each load the fisher says the count ("Thuyền có bốn cọc."), and the picture of the button to send the boat is the boat with one small stake for each stake on it (`boat-load-N`).

**The demonstration takes its stake back.** After his first load, the fisher takes his stake off the boat, back to the pile, and says so ("Chú cất cọc này lại.").

**The result with its reason.** At the row, the stakes go in one at a time with the count ("một, hai, …"). After a right load, before the tide, the fisher says the reason in the words of the level (`whyLine`): grade 3 "Sáu sào, mỗi sào một cọc: sáu cọc."; grade 4 "Năm khe thì sáu cọc: cọc ở hai đầu."; grade 5 "Bảy sào rưỡi, mỗi khe một sào rưỡi: năm khe, sáu cọc." A wrong load says what is missing ("Còn một khe nữa.", "Đầu này cũng cần một cọc.") or what is left over ("Thừa hai cọc."), as since #102.

### The smith: colors of the village, a word after each bar, and the fair test in view (#120)

**Colors named by things of the village.** The colors of the heat are "đỏ sẫm như hòn than", "đỏ tươi như quả gấc" (the time to quench), "cam như quả quýt chín", and "vàng như củ nghệ"; no line says "đỏ anh đào" (cherries are not a thing of the village, and two children did not know which red it is). From grade 3 a gấc lies on the bench of the smith; at his first quench he holds it up next to the hot iron: "Sắt đỏ như quả gấc này thì nhúng." The words are in `docs/REVIEW.md`.

**One word after each bar.** A right quench gets "Vừa đẹp!" (information about the task, not praise); a wrong one gets the color that it had. From grade 3 the bars that are done show as pips of the task (`pip-bar`), apart from the iron on the counter.

**The gift after the count.** After the last bar, the iron of the gift flies to the counter with its line: "Bác cho cháu hai thanh sắt."

**The fair test in view, with its reason.** At grade 5 the view frames the two bars and the smith (`smith-bend`); he bends them one after the other, points at each, and says what it did ("Thanh nhúng nước: không cong.", "Thanh để trên giá: cong rồi."), and then why: "Nhúng nước lạnh thì sắt nguội thật nhanh; nguội nhanh thì sắt cứng lại." Question 118 in `docs/QUESTIONS.md` asks if a line should say "thép".

**The help after the fair test.** After "Giờ cháu làm các thanh còn lại theo cách làm sắt cứng nhé.", the help of a wave is the step of the rest ("Đợi sắt đỏ như quả gấc rồi nhúng nhé."), never the fair test again.

### The raids: a word for a hit, only the posts look like posts, and how many are left (#121)

**A hit says it.** A hit gets a short line of the coach (or Nghé), in the words of the raid: "Trúng rồi!" at the gate, "Nó ăn rồi!" at the river. In a play test, a girl of grade 1 hit five scouts with only a sound, and asked each time if she had hit.

**The posts are the only posts.** Near the road of a raid, from the wall to past the farthest post, and six cells on each side of the road (a tall tree some cells beside the road still stands over the posts in the view from above) (`raidClear` in `src/core/world/raids.js`), a plant that stands tall (bamboo, a tree, an areca, a banana) grows as a low bush of one cell, and a bush there has no young culm (`src/world/terrain.js`; in a play, a bush on the place of a tree was as tall as the tree, and the thin green culm of a bush stood by the road like a post). The gate is a frame: two posts and a beam, with the bar down across the way or up under the beam, never a tall yellow post.

**The count of what is left.** Over the wall, one pip for each enemy of the raid (all the waves), filled when it went back (`raidTally`); the coach says the last one ("Còn một người nữa.", at the river "Còn một con nữa."), and at the end "Xong rồi! Cổng làng an toàn." (at the river "Xong rồi! Hai con thuồng luồng no bụng rồi.").

**The gate glows when it is named.** At the line of the gate, and at each torch of a scout, the gate glows and the coach points at it, until the child taps it one time in the raid.

**No snore at a raid.** A sleeper within 80 half blocks of the wall of a raid that goes on does not snore.

### The tests of the messenger in Era 1 (#134)

**The place of an exam belongs to its time** ("Exams and titles" in `docs/DESIGN.md`). Văn Miếu was built in 1070 and Thăng Long has its name from 1010, so in Era 1 the messenger of the Hùng King gives the tests at the village hall of Phù Đổng.

**The placement test by the messenger.** After the Five Trials the drum of the village hall sounds at every grade, and the quest of Gióng starts from `prologue.done` at every grade (no quest `placement`, no step on the road over the Red River). At the village hall, after the line of the elder in the talk of the messenger, a child of grade 3 or more hears "Nhà vua cần người tài. Ta thử tài cháu một chút nhé." and takes the placement exam there: the screen `exam` opens over the village in the middle of the talk (an effect with `now`, `src/core/session.js`), with the same exam (`createExam`, the same ladder, the same start near the grade). Then the choice of a calling, with "Giờ cháu đã biết mình là ai." said by the messenger, then "Ta sẽ tâu với nhà vua về cháu.", then the mother of Gióng (`dlg.messenger.call.n4`). A child of grade 1 or 2 goes from the line of the elder to the mother, as before.

**The exam of the era by the messenger.** At the end of the farewell of Gióng the drum sounds again, and a line says that the messenger is back in the village. He stands at the village hall until the exam of the era is passed; his talk thanks the village for the king and opens the exam (`exam.era1`) at its end. The step of the quest `exam` points at him, and the elder sends the child to him.

**The title of Era 1 is a word of its time.** The exam of the era gives "Người tài" (`nguoi-tai` in `data/titles.json`, with `print`): the messenger says "Cháu là người tài của làng Phù Đổng.", the title has no row on the board of Văn Miếu, and the notebook has its print, with the messenger (`legend:talent`). The scholar titles come with the exams of Văn Miếu.

**The exam screen takes its place from the chapter.** `src/ui/vanmieu.js` is the screen of the exams: the person, the place, and the lines come from the chapter of the hero (`examiners` in `data/titles.json`, `src/core/examiners.js`): from chapter 1 the messenger, the village hall, and the lines `exam.messenger.*`; from chapter 7 Văn Miếu, its teacher, and the lines `exam.*`. The scene `vanmieu`, with the gate, the board, the stele, and `vanmieu.note`, stays for chapter 7; Era 1 never opens it.

**No Văn Miếu and no Thăng Long in Era 1.** The map of the road over the Red River has no gate of Văn Miếu, no stele, no trigger `vanmieu`, and no sign to it (`tools/maps/era1.py`; the land, the ferry, and the Red River stay); its name is "Đường qua sông Hồng"; the signs of Phù Đổng and of the road say the ferry and the village. On the country map, Văn Miếu is a place of the region of Thăng Long (chapter 7), and that region has no name before its chapter (`nameFrom` in `data/world/regions.json`, `chapter` of the places in `data/geo/vietnam.json`, `mapNames` in `src/world/geo.js`). The lines `map.sign.vanmieu`, `map.road.early`, and the gloss `[[vanmieu]]` are not used in Era 1. Chapter 7 has no map yet; the gate and its story come back with it.

### The rice of Gióng and the lost ducks (#129)

**The pot says its count.** After each tray the mother at the pot says the bowls in it, while the pot glows: "Nồi có tám bát." At ten, Gióng eats and grows, as before, and the line says the ten: "Đủ mười bát! Gióng cao thêm một đầu.", with "Trong nồi còn {n} bát." when bowls are left over (`potCount` in `src/core/session.js`; the events `bowls` and `grow` of `feed` in `src/core/world/systems/work.js` give the bowls in the pot). With the mother away, Nghé says it, else the narrator.

**One goal at a place.** While a task of the story is open (a trial of the kind `task`: the rice), a person of an event of the day within 40 half blocks of its places does not start her talk: she says one short line ("Lát nữa cháu giúp cô tìm vịt nhé.", `lines.wait` in `data/world/events.json`) and waits. A wave within 30 half blocks of the pot or the trays gives the help of the rice: the count of the pot and the next step, with the trays (empty hands) or the pot (a tray in the hands) glowing (`riceWave`); the wave button shows there (`riceNear`). The people of the events stand at least 8 half blocks from the way between the trays and the pot (`clearWay`, when the events come and when the task opens).

**The help of the ducks reads the hands.** With a duck of her flock in the hands, a wave says "Bế vịt về chuồng này nhé." while she points at the pen and the pen glows; with a brown duck of another farm, "Vịt này lông nâu, không phải vịt của cô." (`lines.carry` and `lines.stray` of `event-duck` in `data/world/mentors.json`).

**The place of the trays.** The line of the trays names the trays and the pot (they glow, and the view of the talk shows both), and the task opens at that line. At grades K to 2, the first time, the narrator says "Bờ ruộng là đường đất nhỏ bên ruộng lúa." after it, while the trays glow.

### The view and the world after the play test of #115 to #122 (#133)

**The ride buttons.** The buttons to ride and to get off show the slate calf of #122 with a child on its back, and with the child next to it, with no arrow (`art/ui/ride.svg`, `art/ui/ride-off.svg`). The old picture, a light grey animal with long horns and an up arrow, read as "pick up a goat".

**The view turns by itself less.** The turn of a work comes one time for a task (the key of the open task), the turn for a hero under a roof does not come during a task, and no two turns by themselves come within 30 seconds (`TURN_GAP` in `src/world/turns.js`).

**The light of the night from the first frame.** The light of the hour (`state.sky`) is set when the world loads (`sky` in `src/core/world/systems/sky.js`, called at the load in `src/core/session.js`), so that the first frames after a load have the light of the hour. Before, the world had no sky until its first step, and a frame drew the light of the day. I did not find another cause in the code; the plays at night check each frame.

**The pots can be found.** On a day of the pots the healer stays at the well from 9:00 to 15:00, and while the hero is within 20 half blocks of the well (`keepHealer` in `src/core/puzzles.js`), with her mark over her. While no task is open, the mark of a side puzzle is a star on the screen too, with the face of its person (`markers` in `src/ui/village.js`).

### The hopscotch for the youngest children (#132)

**A step between the courts.** The courts of `math.count.120` have three levels, one for each level of the skill: from 1, from 11 to 31 (starts 11, 15, 20, 25, and 31), and from 36 to 101 (`data/world/folkgames.json`). A child of K who counts to ten counts on from the teens before the forties.

**Walking away ends the game.** A child who walks more than 16 half blocks from the middle of the court leaves the game, in each phase, with "Thôi, lúc khác chơi tiếp nhé." (a child who joins from farther away leaves only after being near). The phase of the walk puts the hero at the start line only when the hero is near it, and the big button throws only near the start line (`src/core/folk-session.js`). In the play test the shard flew from the buffaloes, and the game put the child back at the start line.

**Quick presses wait.** At grades K to 2, a press of the jump that comes before the hop before it ends waits, and acts when the hop ends (rule 22: mashing is no evidence, not an error); from grade 3 it is a press on the line, as before.

**The rounds that are left, and the shard.** After each round a child says how many rounds are left ("Còn một lượt nữa là xong."). At the square before the shard the hero picks it up, and the line says what happened: "Nhặt được mảnh sành rồi! Giờ nhảy qua ô đó."

### The help and the taps after the play test of #115 to #122 (#131)

**No take-back help when the row holds.** A row at the float with no space wider than the gap of the fisher needs no take-back: a wave says that the water comes ("Đủ hàng rồi. Xem nước lên nào!"), also with narrow places in the row (`tightStake` in `src/core/mentoring.js`).

**A press ends the demonstration.** The fisher says what he does: "Chú bấm nút ở đống cọc: một cọc lên thuyền." A press of a work during the first step that a person shows ends it at once: its things go back to their heap, the person says "Giờ đến lượt cháu.", and the press is the first act of the child (`press` in `src/core/session.js`). So the boat is empty when the child starts, and the load counts from the first stake of the child. The deal of the model of the healer goes on (its bunches stay on the leaves).

**The help reads the hands and the desks.** At the share of grade 4, with the desks equal and fewer rods left than desks (in the hands, on the mat, or on the heap), each help is the count of the desks with the box ("Còn một que thừa: bỏ vào hộp nhé."), and the rods glow, also a rod in the hands (`boxOnly`). No share on another instance then.

**A tap on a person.** A tap on the body of a person who stands in front of a heap chooses the person (`tapTarget` in `src/world/hit.js`). The help of the give ("Cháu đến chỗ bà và bấm nút lớn: bà nhận giỏ.") makes the healer the place of the next press: she glows, and a press out of reach walks to her and gives the basket.

### What the people and the voice say after the play test of #115 to #122 (#130)

**A short plank says it.** A plank that is too short tips, the empty part glows, and the fisher says "Tấm này ngắn quá: chưa tới bờ bên kia." (`outcomes.short.call` in `data/world/zones.json`), as a long plank says "Tấm này dài quá.". The count of the deck after it ends with what is missing, at the empty part: "Còn thiếu bốn ô nữa." (`unitSteps` in `src/core/mentoring.js`).

**The river and the bridge.** While the bridge is open and the child neither stands at it nor tried it, the river says only "Sông Đuống chảy về phía đông." (`openText`); at the bridge, or after a try, it says the bridge; after the bridge, its third text. The line of the river is in `tools/maps/era1.py` too.

**The words when they are used.** The start talk of the fisher is four lines; at grades K to 2, "khe" has its line at the first stake of the child and "đăng" at the second, and the tide says itself while it rises the first time ("Thủy triều lên rồi: nước sông dâng cao."). The talks of the elder and of the messenger have the lines of "tiều phu", "kinh thành", "sứ giả", "bờ cõi", and "quân Ân" after the line that first says each, and the first raid at the river the line of "chỗ lội".

**A count is said whole.** In the browser, a talk box waits while the voice still says the words of a count or a line of what happened (`heldScreen` in `src/ui/village.js`), so that the end talk never cuts "sáu, bảy" and the line of the reason. The wait has a limit of six seconds, so that a voice that does not end never holds the game.

**The ring at the first refused press.** At the row of the fisher the first refused press shows the ring with "Đi tới vòng tròn này, rồi cắm nhé." (`TIGHT_RING`); the two sides of the rule come once, after the first stake at that ring.

**The need in the words of the task.** "Thầy cần … bó." is said only at the task of the teacher; the talk of the smith says his bars. The woodcutter says "em" in all his lines.

### The smith after the play test (#127)

**The pips at once.** A right quench sends `hud`, so that the pip of each bar lights in the step of the hiss.

**Three bars at grade 1.** The level of grade 1 has four lumps and three bars for the child after the bar of the smith (`ore: 4`, `pieces: 3`), each with its "Vừa đẹp!" and its pip, and the talk says "Bác cần ba thanh, từng thanh một." A level of more than one bar works as the levels of the colors (`hardPiece`).

**The hero beside the anvil.** At the anvil of the smith and of the iron horse, a hero who stands still on the side of the camera for some seconds, with no tap and no press of the child, walks to the side of the anvil away from the camera (`stepAnvilSide` in `src/core/session.js`), with the angle of the view of now, also after the view turns by itself and during the demonstration. In the play test the hero stood between the camera and the fire and covered the iron while it changed color.

**A guess before the fair test.** At grade 5, with one bar in the water and one on the rack, the smith says "Cháu đoán thử: chạm vào thanh sẽ không cong, rồi bấm nút lớn để đặt một viên sỏi bên nó." and waits. A tap on a bar and a press put a pebble by it; then he bends both bars, and the pebble shows the guess: "Viên sỏi nằm bên thanh không cong: cháu đoán đúng rồi!" or "… lần này cháu đoán chưa đúng.", before the line of why. The record of the test keeps the guess (`guess` in the event `skill`). No question shows: the guess is a thing that the child puts.

**The right color is said.** The line of the rest names the gấc ("Giờ cháu làm các thanh thép còn lại: đỏ như quả gấc thì nhúng nhé."), and after a wrong color the smith says the color that the bar had and the right one, and holds the gấc up next to the iron again ("Lúc nãy sắt mới đỏ sẫm như hòn than. Đỏ như quả gấc này thì nhúng."). Dark red is now a coal: a dark bar with a thin red-brown ember (`IRON_COLORS` in `src/world/figures.js`), clearly different from the gấc red by day and at night.

**"Thép" for what gets hard.** The lines of what gets hard in cold water say "thép"; "sắt" stays for the things of the legend and the talk of the village. The first line that says "thép" comes with its word line, "Thép là sắt nung lâu trong lửa than.", at each grade (a node of the talk before the line, or the same bubble for a line in the world, while the bars glow).

### The forge of the iron horse after the play test (#126)

**One step at a time.** The talk says the goal and the first step: "Lò cần sáu miếng sắt. Cháu mang từng miếng sắt vào lò nhé.", while the hearth and the heap glow. After the first lump in the hearth, the smith says the step of the bellows and points at them ("Đủ sắt thì cháu đứng bên ống bễ và bấm nút lớn."); with the fire, the wait ("Sắt vào lò rồi! Chờ sắt đỏ rực như quả gấc nhé."). The bar turns red in the hearth. Then it lies on the anvil, two smiths hit it three times ("Sắt lên đe rồi! Các bác đập nào!"), and the child dips it in the trough (#214) (`horseStep` in `src/core/session.js`). At grades K to 2 a new word has its short line the first time, in the same bubble: "Ống bễ thổi gió cho lửa to lên.", "Đe là một cục sắt to và nặng, để đặt sắt nóng lên." A tap on the smith during the task says the step of now (the lumps until the hearth has the lumps of the level), never the talk again.

**The hearth is a thing that a child sees.** The lumps lay on nothing, next to the bellows, and the children took the big oven of the forge for the place. Now a low clay hearth with a fire mouth stands at the place (`hearth` in `src/world/figures.js`), it glows while the child holds a lump, and a tap on the oven of the forge is a tap on the hearth: the hero walks to the hearth, not behind the posts of the oven.

**A wrong blow says the count.** A blow with too few lumps puffs, the lumps glow, and the smith says the count and the need: "Trong lò có một miếng. Lò cần sáu miếng." With too many he says the same, and the extra lumps roll back to the heap (`hearthCount` in `src/core/world/systems/work.js`).

**The lumps lie apart.** On the hearth the lumps lie in rows of three, one half block apart (`HEARTH_ROW`), so that each lump is a thing of its own on the screen.

**The first iron waits for the child.** After the first fire the iron starts to glow only when the hero stands at the anvil (`waitHero`). While the iron is on the anvil, a press at the hearth with a lump in the hands makes the smith point at the iron: "Sắt ở trên đe kia rồi."

### The healer at grade 4 after the play test (#125)

**The talk shows its things.** A talk that starts a trial of a calling far from the place of its work (more than 24 half blocks from the middle of its places) waits: the person says one line ("Cháu theo bà ra vườn thuốc nhé.", `dlg.<npc>.trial.come`) and walks to a free cell beside the place, the hero walks after, and the talk opens when both stand there (`comeFirst` and `stepComeTalk` in `src/core/session.js`). A child who walks away ends the wait after 60 seconds. A task of the story (the staffs, the iron horse) keeps its talk where the person stands. In the play test the healer talked at the well, and her beds and baskets lay behind a house while she named them.

**The model is not a thing of the child.** No press takes a bunch of the model, and the hands of the hero never pick one (`pick` in `src/core/world/systems/place.js`); only the healer moves it. A tap on a bunch of the model, on a leaf of it, or on the model basket makes her count it, and nothing else.

**The count of the model is the whole model.** "Giỏ mẫu có hai thang. Mỗi thang: ba bó ngải cứu, hai bó tía tô và hai bó rau má." (`modelSay`): each kind of all the bunches of the model, wherever they lie, by doses, while the bunches of the first leaf glow.

**The model dealt one time.** At the first step the healer deals the model onto its two leaves, and the leaves keep it, so that the child can look at one dose at any time. After a wrong basket the help is the check by doses and a point at the leaf of one dose ("Một thang như lá này.", then "Bà cần ba thang."); she never deals the model again (`dealSteps`, `leafSteps`, and `healerFormSteps` in `src/core/mentoring.js`).

**Big enough to see.** A leaf of the model is 3.8 by 3 half blocks (`LEAF` in `src/core/world/systems/work.js`), about 55 by 45 pixels in the frame of the task on a phone, and its bunches lie one half block apart, so that a child can count one dose. The first bunch that the child takes makes the basket of the healer glow, and she points at it, one time in a task (`basketOnce`).

### A right count always hits (#124)

**The enemy stands while the child aims.** From the first press of a pull until the stone lands, the enemy nearest to the count stands where it is (`raid.aim`, set by `aimAt` in `src/core/session.js`). While the child counts, all the enemies in reach of the longest pull stand, because the child can count any of them; while the stone flies, only the aimed one stands. An enemy past the longest pull walks on into reach. The aimed enemy is hit within half a post of the count (`POST_STEP / 2`), so a count of the post where it stands always hits. This is so at grades K to 3 at every raid, and from grade 4 in the first four raids of the slingshot. In a later raid from grade 4 the enemies walk on, and at the first pull the coach says "Lính đang đi: ném hòn đá vào cột phía trước nó."; the ring of the pull shows where the stone lands. In a play test the third raid had no stops, and in the time of the presses, the wait, and the flight, a serpent or a scout walked nearly one post: a boy who counted right missed again and again and lost.

**The end at the last hit.** The end line comes when the last enemy retreats, at once (`nextPhase` in `src/core/world/raids.js`); the enemies walk back to their start after the line, in view (`walkAway`). Before, the line came when the last enemy was back at its start: 20 seconds after the last hit in the play, with all the pips dark and no word.

**A take has its line.** "Ôi, lính lấy một ít gạo rồi." (at the river "Thuồng luồng tới chỗ lội rồi.", `takeKey` in `data/raids.json`), also at a level with no loss; the enemy carries a sack back.

**Posts that change.** In a raid where the enemies stop, each enemy stops at all the posts but one. The post that it skips comes from the seed of the raid and is not the post that the enemy before it skipped, so that each throw is a new count.

A story step `count` presses the button as many times as the bands of the post nearest to the enemy (`tests/stories/raid-first-sling.json`), because the posts where an enemy stops change with the seed.
- **The look and the press (#194).** A child looks at a soldier, counts the posts to him, and presses a moment later. In that moment he can walk past the middle to the next post. So the post where he was up to 2.5 seconds before the first press is right too: at the shot he steps back to it, when no enemy stands at the count (`stepBack` in `src/core/world/raids.js`). The measure in `tests/raid194.js` has a fast child (no wait) and a slow child (a look of 1.5 seconds and 1.2 seconds between the presses).

### The stem of each length has a look (#123)

The figure of the stem of the woodcutter comes from its key (`stem-N` in `thingLook`, `src/world/figures.js`), as the figure of a cut piece does, so that each length that a level gives has a look; `data/figures.json` has no fixed stem. In a play test, the stems of 16 and 24 (grades 3 to 5) had no figure: a girl of grade 5 marked the grass and cut four times in the dark. A test plays each task at each grade with two seeds and checks that each thing that the task makes has a look with a figure (`lookOfKey`), and that a stem of 16 or 24 is whole in the frame of the task on a phone.

### Small things after the play test of #105 to #114 (#122)

**The river after the bridge.** A tap area of the map has a third text for the time after a task (`doneText`): after the bridge, the river says "Sông Đuống chảy về phía đông. Cây cầu tre cháu sửa đã vững rồi." The text of the river before the task (`map.river`) does not say that the bridge is broken.

**The guess of the bridge with its answer.** When the gap is solid, the line says the count that the gap needed, then the guess and its answer: "Chỗ gãy cần ba tấm. Cháu đoán hai tấm: gần đúng rồi." ("đúng rồi!" for a right guess; for a guess two or more off, "Lần sau cháu nhìn kỹ chỗ gãy rồi đoán nhé."). The row of the guess shows again next to the gap for 8 seconds and glows with the planks of the deck.

**The half circle of the hopscotch.** At the half circle a child says "Nghỉ chân ở đây. Giờ nhảy về: đến ô trước mảnh sành thì nhặt nó lên." and the shard glows. The numbers on the way back are said as on the way up. The children stand where no body covers a square of the court in the view: a body covers the ground behind it (away from the camera) as far as its height over the slope of the view. Nghé stays off the court during a game, as out of the places of a task (in a play at night, Nghé lay down on the squares next to the shard).

**No face or star over a work.** The faces and the stars of the story hide at every open work of the view, as at a task of the trials (#76): a task of the trials, a folk game, a puzzle, the open bridge, and the task of a person (`workHere` in `src/core/session.js`).

**Nghé is a buffalo calf.** Dark slate (`ash`) with `ink` legs, thick legs, a broad flat muzzle, and short buds of horns that curve back. The grown buffalo keeps its long horns.

**One name of the calf.** "Hai con [[thuongluong]] nhỏ đã hiền lại, rồi bơi về với dòng sông." The two thuồng luồng go from the world at the end of the raid, so the line does not tell of an act that is not in view.

**The hint of the ferry from the banks.** The middle hint of a wave is the next right crossing from the banks as they are (`nextCrossing` in `src/core/puzzles.js`, the shortest way): "Con gà đi trước." only when no thing has crossed; with the chicken and the dog over, "Mang con gà quay lại."; and the traveler points at the thing to take. The demonstration stays the last hint.

**A short line for a new word.** After the done line of each calling, a line says what it is ("Ngư dân là người đánh cá.", "Tiều phu là người đốn củi."). At grade K to 2, the first time a child hears a word of a task, a short line of the narrator says it, and its thing glows: "Đăng là hàng cọc giữ cá.", "Thủy triều lên là nước sông dâng cao.", "Khe là chỗ hở giữa hai cọc.", "Ván mờ là chỗ cháu sẽ đặt ván.", and at the first raid of the scouts "Lính trinh sát là lính đi xem đường." The flag `word.<id>` keeps it.

### The fisher after #92 (#97)

**The hole of the escape shows.** After an escape, the frame of the widest space lies on the surface of the water (`why:fisher:space`, at `WATER_UP`), the fisher points at it while he says "Chỗ này hở quá, cá chui ra mất.", and it stays until a stake stands in the space. Then the hint is the hole ("Cắm một cọc vào chỗ hở này nhé."). With an empty pile, the hint is the take-back of the stake to take back; with no such stake, the fisher brings one stake (rule 12).

**One stake to take back.** Only the last stake of the child that the row does not need (`spareStake`) glows and bobs; the frames of the narrow gaps next to it are bright, and the others are dim (`gap-frame-<n>-dim`) until that stake is up. The hint of the take-back names the same stake.

**A stake that comes back goes to a new place.** After a take-back, the fisher says "Đi về phía phao, rồi cắm.", and a ring on the water glows at his gap from the last stake (`why:fisher:next`) until the child puts the stake. A put from the point where the stake came from, with no walk, in the first second, does nothing (`BACK_AGAIN`).

**The float in the frame.** A thing that a line names has a margin of 2.5 half blocks in the frame of the talk (`NAME_PAD`), so that the float is not cut at the edge of the screen.

### The tasks grow with the grade (#101)

**A level for each grade.** `data/trials.json` maps the grades 1 to 5 to the levels 1 to 5 (Pre-K and K use the first). A task with five levels (the teacher and the healer; the fisher, the woodcutter, and the smith after #102) starts at the level of the grade, and `trialLevel` (`src/core/world/trials.js`) moves it one step up when P(L) of the skill of that level is over `up` (0.8) and one step down when it is under `down` (0.3), only when the skill has at least `evidence` (3) commits of tasks of the world (`world` in the entry of the skill, #112: three answers of the practice moved the smith one grade up). Answers in the practice and the exams update P(L), but they alone never move a level. A commit of the world counts with `pGuess` (0.1, in the bounds of the design), and an answer to a question of k answers with a guess of at least 1 / k. A round of a practice moves by P(L) first, else by its commits. The era of a skill never stops a level. A level can have its own lines of the talk (`talk`: a line of the talk and the line for the level) and its own line of a move of the mentor (`<move>.<form>` in `data/world/mentors.json`).

**The teacher.** Grade 3 (`groups`): "Thầy cần {n} que, mỗi bó {g} que." with g from 3 to 9 and at most 60 rods; the mat has a frame of g places, a basket of bands stands by the mat, and a press there takes one band to the row of bands (one press, one band). The bands before the first tie are the prediction of the child (a skill event of `math.div.10`, `predict`). A tie takes a band; with no band it ties nothing, and the teacher says where the bands are. When the bands run out and rods are left, he counts the bundles by g ("sáu, mười hai, mười tám") and the rods that are left, and says to take more bands; a band left at the end is counted too. Grade 4 (`share`): "Thầy có {n} que, chia đều cho {k} bàn học trò. Que thừa thầy cất vào hộp." The rods lie as bundles of ten and loose rods; the desks stand in a column west of the heap, and the box by the heap. A bundle put on the mat opens into ten rods. The press at the teacher checks: he counts each desk, the box ("Hộp: thừa hai.", or "Hộp: không có que nào." when it is empty), and the whole, and says what the count shows. Grade 5 (`decimal`): a big bundle is ten bundles and is one; "Thầy cần {x} bó lớn." (x from 1,05 to 2,99, in words). Ten bundles tie into a big bundle on the mat; the check of the table says the parts and the number: "Một bó lớn, hai bó, năm que: thành một phẩy hai mươi lăm." At grades 4 and 5 the mat takes a thing only by a put at the mat, so that a bundle can also go to a desk or to the table. A bundle has a value (10, or 100 for a big bundle) and the size of one thing.

**The healer.** Grade 3 (`doses`): a recipe of 1 to 3 bunches of each kind (not all the same) and 2 to 5 doses; one dose lies on a leaf beside the basket. Grade 4 (`model`): a small model basket of two doses and two empty leaves; its bunches go only onto the leaves and back (a press at a leaf puts one), never into the basket. Grade 5 (`fraction`): 12, 18, or 24 bunches, one half rau má, one third tía tô, and the rest ngải cứu; the basket has a place for each bunch in rows of six.

**Counts by groups.** From grade 3 the count after a try is by groups: by doses at the healer ("Một thang. Hai thang."), by g at the teacher. From grade 4 the person says the total of each group, and then the whole ("Cả giỏ hai mươi tám bó.", "Cả thảy bốn mươi tư que.").

**The first step fades.** The demonstration of the first step ("Xem thầy làm …") comes to each child who has not done the gesture of the task in Tre before, at each grade (#105). The gestures have one flag each in the profile: `gesture.carry` (a put of the child into the place of a task), `gesture.cut` (a commit at the woodcutter), `gesture.quench` (a commit at the smith), and `gesture.load` (a commit of the boat of the fisher, from grade 3). The gesture of a task is `gesture` in `data/world/mentors.json`, or `gestures.<form>` for a level, else carry. A child who did the gesture gets only the point at the heap and at the place, the line of the task, and the first try. A new form of a level shows its new part one time, also to a child who knows the gesture (rule 11; `forms.<form>` in `data/world/mentors.json`, and the flag `form.<task>.<form>`): the teacher puts a band into the row of bands (grade 3), a bundle onto a desk and a rod into the box (grade 4), and points at the mat and the table (grade 5); the healer points at the leaf of one dose (grade 3) and puts a bunch of the model onto a leaf (grade 4); the fisher puts a stake into the boat and points at the pole (grades 3 to 5, in place of a stake into the row: the boat is a new gesture); the smith points at the jar (grade 4) and at the rack (grade 5).

### The tasks grow with the grade: the fisher, the woodcutter, and the smith (#102)

Levels 1 and 2 of these tasks did not change. Each form below is the level of a grade (`form` in `data/trials.json`), with its own lines of the talk and of the mentor.

**The fisher: a boat from grade 3.** The stakes go into a small boat by the pile: a press at the pile puts one stake into the boat (a tap on a stake in the boat takes it back). A tap on the boat (or on the fisher) sends it: the load is the commit, and the boat brings the stakes in one trip and sets them one at a time at the gap of a pole from the last stake (`rowPlan` and `boatResult` in `src/core/world/trials.js`, `tickBoat` in `src/core/world/systems/work.js`). Stakes over the float go back to the pile: "Thừa hai cọc." A row that stops short: the open part glows on the water, the fisher points at it and says the gaps that are left ("Còn hai khe nữa."), the water comes a step nearer, and the boat comes back for the rest. The pole of the fisher lies on the bank at the start of the row: a tap on the pole (or on the row) lays it one length further along the row, with a red knot at each length, so that the child can measure the row. Grade 3 (`measure`): one stake of the fisher at the start, "Mỗi khe dài một sào. Từ cọc này tới phao dài {k} sào." (k from 3 to 6), k stakes. Grade 4 (`trees`): no stake at the start, "Từ bờ tới phao dài {k} sào.", k + 1 stakes; a load of k leaves the gap at the float open, and the fisher points at the float: "Đầu này cũng cần một cọc." Grade 5 (`half`): "Mỗi khe dài một sào rưỡi. Từ bờ tới phao dài {x}." (x is 6, 7,5, 9, or 10,5 poles, in words; the pole has a red band at its half), x ÷ 1,5 + 1 stakes. The tide comes in when the row is at the float.

**The woodcutter: parts of the stem from grade 3.** `stemPlan` gives the stem and the lengths that the task asks for. Grade 3 (`unit`): "Anh cần {part} cây tre này để làm cầu." (a stem of 8, 12, or 16 rings, and one half, one third, one fourth, or one sixth as the rings allow); one mark. Grade 4 (`equiv`): "Anh cần {part} cây tre để làm cầu, phần còn lại làm cọc." (three fourths or two thirds). Grade 5 (`unlike`): "Một phần ba cây tre cho cái cầu, một phần tư cho hàng rào, phần còn lại cho bếp." (12 or 24 rings); two marks. The piece for the bridge goes to the wood pile, and the rest stays by the stem. **The rule of the right piece:** `fracCut` compares each piece with a length that the task asks for (the pieces and the lengths in order of size), never only with the other pieces, so that a piece of the right length is never named. **The check lays a piece along another** (`layPlan`, `layCount` in `src/core/world/zones.js`, `laySteps` in `src/core/mentoring.js`): one fourth along the rest ("một, hai, ba, bốn"), the short piece three times along three fourths, and at grade 5 the third and the fourth along an outline of the whole stem; an outline with red ends shows each lay. When the lays fit, he says the part ("Một phần tư cây tre."); then the piece that is not its length glows, and he says that it is long or short. So a mark at the middle of a stem for one fourth gives "một, hai" and "Một nửa cây tre.", and then "Khúc này dài quá."

**The smith: the colors of the fire from grade 3.** The iron goes from dark red to cherry red, orange, and yellow, and then the smith takes it out to cool, again and again (`colorAt`, `colors` in the data). No sound and no cue says when: a quench at cherry red is right. A piece that bends: the smith says the color that it had ("Lúc nãy sắt mới đỏ sẫm.", "Lúc nãy sắt đã vàng rồi."). The task has pieces of a number, one at a time; a hard piece goes to the row beside the anvil. Grade 3 (`color`): three pieces. Grade 4 (`water`): five pieces; the steam over the trough grows with each piece, and after three pieces a piece in the warm water stays soft: "Nước ấm rồi, sắt nguội chậm. Cháu lấy nước lạnh ở chum đổ vào máng nhé." A pail from the jar (a press) poured into the trough (a press at the trough) makes the water cold again; the trough takes a pail only when its water is warm. Grade 5 (`fair`): the smith takes two pieces from the same fire at the same time and lays them on the anvil, cherry red. A press puts one into the water, and a tap on the rack puts the other in the air. He bends both: "Thanh nhúng nước không cong. Thanh để trên giá thì cong." The skill event has `compare` (the two ways are not the same) and `fair` (and the two moves came within `FAIR_TIME` seconds, so only one thing changed). Two pieces the same way are no test: he says so, and a new pair comes. Then the rest of the pieces, "theo cách làm sắt cứng".

### Lines that are true (#100)

**The elder before any task.** Before the first of the five tasks, the elder says "Năm người tài giỏi đang chờ cháu. Hình tròn có mặt người sẽ chỉ đường." (`elder.trials.start`); "Cháu đã giúp được vài người ..." (`elder.trials.wait`) comes only after one task or more.

**The people of the events.** The name, the figure, the words of the lines, and the voice of each person of an event agree: the farmer is "Cô nông dân", with a skirt and long hair under her nón, and the voice of a woman; the carter is "Bác đánh xe", with the voice of a man; the seller is "Cô bán hàng" (`voices.speakers` in `data/config/game.json`). A test checks each person.

**The count, and then what it shows.** The line of a small event after a wrong try (`short`, `over`) waits until the person has counted the things on the place (the script of the mentor), and the line of the ducks starts with the count: "Mười một con. Chưa đủ đàn, vẫn còn con lạc."

**A duck at the pen.** A duck that goes into the pen quacks and walks from the hands of the hero to the others (`walkFrom`, a slide with the time of a walk). A duck put down outside the pen quacks, and after a few seconds it walks back to where it was.

**The map.** The + of the map of the country zooms toward the point of the hero.

### Counts that a child can follow (#98)

**Each rod of the mat alone.** The places of the frame of ten are 1 half block apart (`MAT_GAP`), and the rows 1.8 apart (`MAT_ROW_GAP`): between two rods there is a space wider than a rod with its ink. The rods over ten lie outside the frame, beside it, in two columns (`matSlot`), and the coil of rope lies past them. The mat is 7.9 by 3.6 half blocks.

**No animal on the mat.** The places of an open task can touch (the heap and the mat of the teacher). An animal in a place goes out by the shortest way out of all of them (`wayOut` in `src/core/world/systems/steer.js`). Before, a chicken on the line between the heap and the mat went from one place into the other and back, and stayed on the mat.

**The woodcutter never calls a right piece short.** The piece that he names comes from `badPiece` (`src/core/world/zones.js`): with the right number of pieces that are not equal, the shortest is short ("Khúc này ngắn quá."); with a wrong number, a piece longer than a right piece glows and breaks, and he says "Khúc này dài quá." (`woodcutter.long`). After too few pieces, the line of the number comes first, then the long piece, then the line of the added mark (#91).

**The example in the frame.** A long thing that a line names (a stem, a piece: the looks `stem-<n>` and `piece-<n>`) has both of its ends in the frame of the talk, each with the margin `NAME_PAD`.

**"Lần sau" at the end.** The move `raise` keeps its line until the end of the task (`endRaise` in `src/core/mentoring.js`): the session says it before the end talk of a trial or an event. The lift of the next task comes at once, as before.

### The bridge after the play test of #85 to #89 (#90)

**No dead end.** When a put leaves a rest of the gap that no plank of the pile fits (the gap of 12 after 5 and 5, or after 3, 4, and 4, with planks of 3, 4, and 5), the world sends `stuck` at once, and the person says "Chỗ còn lại ngắn quá, không tấm nào vừa. Cháu nhấc tấm cuối lên, rồi thay tấm khác." (`mentor.bridge.stuck`; Nghé when the fisher is not at work). The last plank on the gap glows, and while it is the plank to take back (`zone.stuck`), a press with empty hands at the edge takes it back with no tap. After a plank that is too long, only the planks of the pile that fit the rest of the gap glow; when none fits, the line of the take-back comes in place of `shorter`, and the plank before the long one glows.

**A count that counts on.** The first count of a gap counts all its units. A later count of the same gap (the same round) starts at the end of the planks that stayed from the last count: their units glow at once, the person says the last of them, and counts on ("… mười một, mười hai"; `counted` in `src/core/mentoring.js`).

**Planks on the gap look like planks.** The ruler of a gap lies under the top of the planks (`RULER_DOWN` in `src/core/world/systems/place.js`), so that a plank on the gap covers its ticks and shows as the planks of the pile: a board with its units, its dots, and its sides. Before, the ticks lay over the planks, and a plank on the gap looked as a pale ladder.

**The rows of the guess lie next to the gap.** Row n has n plank outlines of 4 units end to end (`plank-row-<n>`), and each row lies parallel to the gap from the level of its near end, side by side with a space between two rows (`ROW_SIDE`, `ROW_STEP` in `src/core/world/systems/place.js`), so that a child compares each row with the gap. There are no more rows than the gap can take planks (the gap over the shortest plank: 4 rows for a gap of 12). The foot of each row is on the bank. A tap on a row walks the hero to its foot; there the row glows, and the person says it: "Hàng này dài ba tấm." (`mentor.bridge.row`); then the check of the big button chooses it. The talk of the guess frames the gap and each row from end to end.

**The demonstration has a gap.** The demonstration of the bridge puts its planks across a small gap of its own length: a strip of water between two stones (`demo-gap-<n>`, the `target` of `bridge.demo` in `data/world/mentors.json`), on a free piece of land next to the child with room for all of it (`demoSpot` with a length). The view frames it until it ends.

### Help and looks after the play test of #85 to #89 (#94)

**A break is a real break.** The move `break` sits the person and the hero down; a rice ball comes into the hands of the hero, the hero eats it (about four seconds; the pose `eat`, on the heels), and Nghé comes for a bite. The rice ball lies on its leaf at the feet of the hero, on the side of the camera, and a person in the body of the hero sits a little apart. Then the next help comes at once: the demonstration (one time in a task), else a smaller task, else the mark (`restSteps` and `nextHelp` in `src/core/mentoring.js`; the steps `sit` and `gone` of `src/core/world/systems/mentor.js`). Only the frustration has a break: misses in a row with the signs of haste (fast, mashing, or resets), or leaving after a miss, never slow, careful tries (`isHasty` in `src/core/mentor.js`). The picture of a station where the child has nothing more to do is the next help, with no line of a break.

**No praise after a mistake.** The line of `raise` says only what comes next ("Lần sau có việc lớn hơn cho cháu."), and the move never comes right after a try that was not right (the person fixed it).

**The line of the hero is read aloud.** In a talk with one choice (a line of the hero as a button), the voice says the line and then the choice, in the voice of the hero (`spokenOf` in `src/core/voices.js`).

**The hero and Nghé stand beside the work.** A stand point of a place that is between the camera and the place (the mat of the teacher, the basket of the healer) goes to a side of the place, as the camera sees it (`besideWork` in the session), and a hero who stops in front of the place steps to that side one time (`stepFromFront`). Nghé stays off the heaps of a task that goes on (the box of their things), and out of a band in front of each place of a task that goes on, toward the camera (`frontBand` in `src/core/world/systems/follow.js`; the angle of the view comes from `env.view`). A row of the fisher, a gap of the bridge, and a place where the hero works inside keep their stand points.

**No large dotted roof.** A building never fades for the hero alone: the outline of the hero shows through it (#87). It fades only for a point of the work of an open task or its person, and only near the lines of sight of those points (`fadeFor` and `SIGHT_R` in `src/world/fade.js`; the blue of the fade texture and `nearSight` in `src/render/voxel.js`), so that the rest of the roof is drawn whole.

**One card at a time, with its voice.** A card waits while the voice speaks, 3 seconds after its last line, and while a person does a move (a script of a mentor or of an example), so that the voice of a card comes with its card and never between two lines of a person.

### The smaller problems of the play test of #85 (#89)

1. **The practice of grade 1:** "n thêm 10" of `math.count.120` uses n from 10 to 89 (`tens` of the level in `data/skills.json`; 1.NBT.C.5). The check of the top level near mastery waits for `almostAfter` answers (4, `data/config/learning.json`), so that two right answers do not take a new skill to its top level. The hint names the bundles of the teacher: "Thêm 10 là thêm một bó mười que." and "Ví dụ: 3 bó và 4 que là 34. Thêm một bó là 44."
2. **The practice list is read aloud** in the voice of the teacher: "Con muốn luyện gì? Bấm nút đỏ, thầy chọn giúp con." (`practice.read`).
3. **The healer says the next step after her count:** after "Giờ mỗi loại có bốn bó.", she says "Cháu đưa giỏ cho bà nhé." (`next` of her lines), and the big button glows (the event `actGlow` after a line that makes the work ready).
4. **Cards one at a time:** a card of the notebook waits 3 seconds after the last card, and never comes while a person speaks or a line waits for the voice.
5. **The card says what the voice says:** "Tranh mới: …" (`note.newName`); the key `note.new` is gone.
6. **The faces at the names:** while a line names people with their faces (`faces` of a node), each face over the talk box pulses at its name, and so does the star of each person, also at the edge of the screen, when it shows.
7. **The words of the iron:** "bụi tre" in place of "rặng tre", and the line of Gióng shows the card of the word "quặng sắt": "Quặng sắt là đá có sắt bên trong." (`word` of a node of a talk).
8. **The woodcutter:** with a mark on the stem and no cut, the hint is "Cháu đếm đốt từng khúc, rồi bấm nút lớn để chặt." (`cut`).
9. **The line in the other language** translates the whole sentence (see "The language in the game").
10. **The log keeps every help:** the moves `first`, `fix`, `count`, and `erase` are in the schema of `help` and `ask`, and the weekly note has a line for each (`tests/helpmoves.test.js`).
11. **The basket of the healer** is a round woven basket on the ground, with three parts inside, a weave, and a rim (`BASKET_FLOOR` is 0.15).

Tests: `tests/small89.test.js`, `tests/helpmoves.test.js`, and new tests in `tests/healer.test.js` and `tests/stem.test.js`.

### The fisher: presses alone do not finish the row (#88)

The pile keeps the stakes of the level: at level 1 (space 4, gaps 4) the row needs 3 stakes at the gap of the fisher, and the pile has 3 more (`extra`). When the pile is empty, no stake is in the hands, and the row does not reach the float (`emptyPile` in `src/core/world/systems/work.js`):

1. The first time, the fisher says "Hết cọc rồi. Có khe hẹp hơn khe của chú." (`fisher.empty`), the gaps of the row that are narrower than his gap glow for 12 seconds or until the child takes a stake back, and then the hint of the take back comes (`tight`, #78).
2. When the pile is empty again after that, or after 20 seconds, the fisher shows his gap on a short row of four stakes next to the child (a demonstration on another instance, in view, #85) and says "Khe rộng bằng khe của chú là vừa." (`mentor.fisher.fit`). After it, he brings the stakes that the rest of the row needs at his gap ("Chú mang thêm cọc."). Later empty piles bring the stakes again with no demonstration, so that the task is never impossible (rule 12). Each bring of stakes also makes the narrow gaps glow again, so that the new stakes come with a pointer to the gap.

The learning log has the kind `stakes` (`help`: `demo` or `stakes`, and the count of the stakes). The tide still waits for the float (`FLOAT_WAIT`). This changes item 1 of #78. Tests: `tests/fisher88.test.js`.

### People and work in view (#87)

A tap on Nghé pets her when no thing and no place of an open task is under the finger, also during a task and after it (`openThing` of the session; #87: after the task of the teacher, Nghé stood on the rods of the done task, and each tap on her was a walk). A person under the finger still comes first. The view of a task, the outline of a covered hero, and the rods of the mat are in `docs/ART.md` (section 20). Tests: `tests/view87.test.js`.

### The bridge after the play test of #84 (#85)

After a plank that is too long, the count of its units ends with "Cháu lấy một tấm ngắn hơn nhé." (`shorter` in the lines of the bridge), and all the planks of the pile that are shorter than that plank glow until the child takes a plank (the event `glowThings`). A press still takes a plank of the length of the last pick (#71): only a tap chooses another length. The pile has a space of 2 half blocks between the planks of a row and of 4 half blocks between the rows (`PILE_GAP`, `PILE_ROW` in `src/core/world/zones.js`), and the line between two units of a plank is a clear ink mark. A press with a plank in the hands at the pile walks to the gap and puts the plank at the ghost: a drop on the ground is no work of the task, and the put on a gap of an open bridge is work. Only a tap on the pile puts a plank back on the pile. When the planks fill the gap to the far bank, a press with empty hands walks out on them (the act `cross`, with the picture of the check), and the step on the last plank tries the bridge. A demonstration on another instance starts at the hero (`demoSpot` in `src/core/mentoring.js`), and the frame of the work holds the things of the demonstration until it ends (`workFrame` in `src/ui/village.js`). The guess has the lines "Đây là những hàng ván mờ." and "Cháu tìm hàng ván mờ dài bằng chỗ gãy, rồi chạm vào hàng đó." During the second line the person points at the near end of the gap and then at the far end (a gesture with `then`; a name of a line with the act `ends`), and the rows glow one after another, two rounds (the act `seq`, and the event `glowSeq` for the line of Nghé). When the gap is solid, the person says the guess against the planks in words: "Cháu đoán ba tấm. Cháu đặt ba tấm: đoán đúng rồi!" or "Cháu đoán hai tấm. Cháu đặt ba tấm." (`guessCheck` in `src/core/session.js`; no digit). At the place of a task the eye is never the act of the button, also after a tap; and while the bridge is broken and open, the line of the river is `map.river.bridge` (`taskText` of a thing of the map), with no word about the ford. Tests: `tests/bridge85.test.js`.

### The near view by grade (#84)

The near view depends on the grade: the bands are in `data/config/game.json` (`view.bands`): Pre-K and K 16 world units (the hero about 13 mm high on the glass of a phone), grades 1 and 2 18 (11 mm), grades 3 to 5 21 (10 mm), and from grade 6 24 (8.5 mm). Each grade id has a band, and the size on the glass holds on other screens (#83). The parent area has the setting "Tầm nhìn" (`settings.view`: by grade, the default, or one of the four bands, `VIEW_CHOICES` in `src/core/viewband.js`). The near view changes only at the start of a game and when the child comes back from the parent area (`applyView` in `src/ui/app.js`), never during a walk, a talk, a task, or a raid: back from the parent area during a task, a raid, or a talk, the new view waits for its end (`viewPending`). During play only a pinch of the child changes the view. The taps of the world are counted (`createTapCount` in `src/core/taps.js`): a miss is a tap that chooses no person, no face, no thing, and no place of a task, when a second tap less than 15 mm away chooses one within 1.5 s. The counts go into the learning log (the event `taps`) every 50 taps and when the village ends, and roll up by week. When more than 1 in 5 of at least 50 taps of a week miss, the weekly page has the line "Con hay chạm trượt. Có thể thử tầm nhìn gần hơn." with a button to the setting. Nothing shows in the world, and the view does not change by itself. Tests: `tests/viewband.test.js`.

### A closer view on a phone (#83)

The near view is 18 world units high on a phone of 390 × 844 (`VIEW.zooms` in `src/world/view.js`), so the hero is about 69 points (11 mm) high, as Link in the Zelda games with a view from above. On another screen the view keeps the size on the glass (`viewSize` with `mmOf`: about 0.164 mm a point on a phone, 0.2 on a tablet or a computer), so the hero is about 11 mm high on a small phone and on an iPad too. The near view is one value (`nearView`, `setNearView`) that the grade sets (#84). A pinch out shows the far view for a look around; a walk (a tap, the stick), a tap on a face, or the start of a work brings the near view back (`nearAgain` in `src/ui/village.js`). At a task the view frames the whole work with the hero and the person as big as it can, in the safe part of the screen (`frameWork`): the mat and the heap, the anvil and the trough, the whole row with the float, the beds and the basket, the stem with its pieces, and the bridge. It takes the place of the fixed close views (`CLOSE_WORK`) and of the zoom steps of the lead to the work (`leadFocus`). The points of a work are the corners of its places and both ends of the row and of the stem (`workPoints` in `src/core/mentoring.js`), and the frame reads the work of the open task in each frame, so it comes back after a walk away and back. In a raid the frame shows the posts, the enemies, the end of the road, the sources, and the pile of the traps. A frame is never closer than 0.8 of the near view and never farther than the far view. Each small thing of a task takes a tap in an area of at least 60 points, about 10 mm (`TAP_AREA` in `src/world/hit.js`): the things, and each point of the row. The places of a task already take a tap with a pad of one block, and the nearest place wins. The camera of the headless tests (`sessionCamera`) frames the work as the village does. Tests: `tests/closeview.test.js`.

### The language in the game (#82)

Each talk box and each spoken bubble (not a word of a count) has a small button with the other language ("EN" in Vietnamese, "VI" in English). A tap shows and says that one line in the other language, and then says it again in the language of the game, which stays (`otherLine` in `src/core/i18n.js`, `otherOnce` in `src/ui/dialogue.js`). The whole sentence is in the other language, also a number in it (#89: "Hai pieces of the same length." mixed two languages); the words of a count, said one by one, have no button, and the names stay as they are. The menu has a row "Ngôn ngữ / Language" with Tiếng Việt and English: a tap changes the whole game at once (the open line of a talk shows again in the new language) and saves; the save, the names, and the place in the story stay. The parent area has two choices, both on in a new save: `settings.langSwitch` (the row of the menu) and `settings.otherLine` (the button of a line); when a choice is off, its button does not show. The log has the event `lang` (`what`: `line` or `switch`), and the weekly note of the parent says how many lines the child heard in the other language and how often the child changed the language. Tests: `tests/otherlang.test.js`.

### The smaller problems of the play test of #78 (#81)

When the people near the hero close every way, a walk is planned again with only the walls and the solid things with a box (`findWay` in `src/core/session.js`; the route steps around the people on the way). A press never takes a thing from the heap of a done task, and a thing of a done task in the hands goes back to its heap with a press. During the line about the round marks with a face, a tap on a face goes on to the next line. A tap on a face during a folk game ends the game with the line of the children, and the hero walks to the person. The print of a skill is the print of the task where the child earned it first (`from` of a skill in `data/notebook.json`, kept in `profile.notebook.from`). The card of a print stays between the edges of the screen. The done talk of the teacher says who the Nho sinh were, and the card of the calling shows it (`whoKey`). The smith gives 2 iron and the woodcutter 3 bamboo. "Sổ tay" is said one time: at the first card, grandma says what the notebook is and the menu button glows (`profile.notebook.told`); each card then says "Tranh mới: …". The map of the child shows the name of the era, with no number of a chapter. The press of the jump and the hold of the big button are timed by the events of the touch (`event.timeStamp`), and a slash takes the height of its mark from the time of the hold. Tests: `tests/smallthings.test.js`.

### The woodcutter: the chalk goes where the child chose (#80)

The chalk goes at the ring of the tap, or else at the ring at the feet of the hero (not one ring in front of it). Its ghost is as bright as a mark (`bright` of a ghost, `src/render/figure3d.js`), and the red pointer of the view shows over it, also over the bodies of the hero and of Nghé. A tap on the stem walks the hero to that ring on its own side of the stem, never around an end (`besideStem`). A tap on a mark takes it off at once; after a cut with too many pieces, when the child marks too many again, the woodcutter shows it one time on a mark ("Chạm vào vạch phấn này là xóa."). Nghé stays off the stem and its pieces (`workRects` in `src/core/world/systems/follow.js`). A right cut is counted too: the pieces lie side by side, he counts the rings of each, says "Hai khúc dài bằng nhau.", and then the sticks come (`CUT_STAY_RIGHT`). A wave while the person counts gives no second count. Tests: `tests/stem.test.js`.

### The healer: the right number after a wave, and a give that always works (#79)

The basket keeps the number of the task (`each` of the zone of the basket): the count of the healer, its extras, and a help use it, also after a wave with no try (before, a wave used two of each, the number of grade 1). The button and the world have one rule for the give (`giveReady` in `src/core/world/systems/work.js`): the basket has bunches and no count lies in rows, and the hero is next to the basket, or next to the healer while she is at her beds. With bunches of each kind in the basket, the hint of the healer is the give (`give`), never another bunch. A thing on a place of a task (a bunch in the basket, a rod on the mat) is chosen only by a tap on its body (`PLACED` in `src/world/hit.js`). The first lines of the healer show the tap on a bed, with the beds glowing. After a count, a wave with no act of the child since then never gets the same count again; and after a count that made the work right (the extras went back), a wave gets the next step (the give). Tests: `tests/healer.test.js`.

### The fisher: a row that a child can always finish (#78)

The pile of the fisher never runs out while the row needs a stake: when the pile is empty, no stake is in the hands, and the row is not at the float, the fisher brings `MORE_STAKES` more and says "Chú mang thêm cọc." (`bringStakes` in `src/core/world/systems/work.js`). A stake of the row stands up for a tap (`STAKE_TALL` in `src/world/hit.js`): a tap on it and a press take it back; with a stake in the hands, a tap on it is a tap on its point of the row. A put on a point with a stake goes to the free point nearest to the tap. When the row has a stake at the float and the child puts or takes no stake for `FLOAT_WAIT` seconds, the water rises and the fisher says "Đủ hàng rồi. Xem nước lên nào!". While the row is at the float, the hint is to wait for the water (`full`), and one time in the task a row that is too tight gets the line of the take back on a stake (`tight`). A family with no share in its ladders (the fisher, the smith, the woodcutter, the bridge) never puts things into the work of the child: a second demonstration is a mark. Each line of a help that puts things says who put them (`putDone` of each person, and `mentor.nghe.putDone`). The tide and the lines of the fisher wait while the hero is at another place (`env.here`). A press can name a picture of the button for `KEEP_ACTS` seconds after the picture went, also after a long walk with it on the button; and a press on the act that an earlier press did a moment before (the phone showed the picture a frame late) is a part of that press (`again`), not a refused press. The picture of the button follows the real time, so it does not lag behind the world on a phone with slow frames. Tests: `tests/fisher.test.js`.

### The smaller problems (#77)

The card of a new print and the page of the skills in the notebook show each skill with the name that a child knows and its own picture (`skills` in `data/notebook.json`, `skillPrint` in `src/core/notebook.js`); the names of the curriculum show only in the parent area. The law of the stories checks the card of a print (the event `notebook`) as it checks a line (`text` in `src/core/story.js`). The notebook shows the name that the child gave to the calf. The close button of the notebook stays at the top while the child scrolls. A bubble lives in seconds (the time of the frame), and a hint goes when the child does what it says (`doneBy` in `src/core/bubblevoice.js`: the line "Cắm cái cọc này lên hàng nhé." goes at the put). The right quench plays the sound `sizzle`. A line of a talk with `marks: true` (the lines about "hình tròn có mặt người") shows the round marks with a face over the talk, and they pulse while the line shows. After a tap on a person the view does not turn: what stands between the camera and the person fades while the hero is near the person. Tests: `tests/small.test.js`.

### The places of the tasks (#76)

While the hero is at the place of an open task (`taskHere` of the session), the faces of other people do not show on the screen; they come back when the child leaves the place. Nghé stays out of the places of a task with all of its body (`NGHE_BODY` in `src/core/world/systems/follow.js`), also when it lies down at night: a step of the follow into a place is taken back. At the anvil the hero stands on the side away from the camera, as the view is on the screen (`anvilStand` in `src/core/session.js`, from the angle that the view sends with the command `view`). A hero who stands still in the body of a person steps out to a free side. The row of the fisher has room while it has a free point: after a wrong row with a stake at the float, a press at the pile takes a stake, and a press at the row puts it at the free point nearest to the hero. While the child carries a stake, the tide does not come. Next to the row of the fisher and the stem of the woodcutter the view comes closer (the frame of the work, #83), and at the basket the view keeps the healer on the screen too. At 16:30 the clock waits while the hero is at the place of an open task of a person (`EVENING`): the evening and the walks home wait until the task is done or the child leaves its place. A task that starts later goes on into the evening (#57: a child who only waits next to the work does not hold the light), and the tasks of the hamlet do not hold the clock (the feast comes at dusk).

### In a task, the button is for the task (#60)

While the task of a person is open, a look or a talk is the act of a press only when the child tapped that one (a tap on a thing of the map with a text chooses it). A tap on another thing of the task (a stake of the row) never makes the look at the river the act. With no work in reach, the press walks the hero to the work (#54).

### On Nghé, one press talks (#60)

On Nghé, when a person who can talk is in reach, the button shows the talk: one press gets the hero down and opens the talk. With no person in reach, the press gets the hero down, as before.

### The ride is easy to find (#60)

A tap on Nghé (with a heart) chooses her: next to the hero, the button shows the ride, also when other things are in reach (not in a task, a raid, or a folk game). After the child names the calf, grandma says how to ride: a touch on the calf, then the big button.

### The table of the tasks

| Task | The targets, and the act at each one | The finish at the person (its picture) | The cue |
| --- | --- | --- | --- |
| The teacher (rods) | A rod of the heap: pick up; with the mat in reach too, one press puts it on the mat. The mat: put; with empty hands, take one back. The heap: put a rod back. For grade 1 and below the mat shows a frame of ten (two rows of five places, `matSlot`); a rod over ten lies in a row outside the frame (#69). The mat is solid: the hero stands beside it. Next to the mat the view comes closer (the frame of the work, #83), so that a rod is at least 8 pixels wide on a phone. | The teacher ties the rods on the mat (`rope`). | The heap, while the mat is empty. |
| The smith (forge) | The fire burns when the child comes: the ore is in the forge and the water is in the trough. The smith quenches his own piece first, then the iron of the child comes on the anvil. The anvil while the iron glows: quench. The iron is bright red with a glow and sparks for the whole hot time (`iron-hot`, `ironLook` in `src/core/world/systems/work.js`), dark red-brown under it, and grey when cold; never yellow (#70). At the start of the work the smith stands beside the forge, and the hero walks to the side of the anvil away from the view. After a miss the smith says why: "Sắt chưa đủ nóng, nên cong." or "Sắt nguội mất rồi, nên cong." | The quench is the commit. | The iron while it glows. |
| The fisher (stakes) | A stake: pick up. The line in the river: put at the ghost (the point nearest to the hero, or the point of a tap, #63); with empty hands at a stake, take it back (at low tide). With a stake in the hands, a hint names the row ("Cắm cái cọc này lên hàng nhé."), or, while the tide is in, says to wait (#70). | The tide comes by time. | The stakes, while the line is empty. |
| The healer (herbs) | A bunch of a bed: pick up; with the basket in reach too, one press puts it in the basket. The basket: put; with empty hands, take one back. Each put has its line, also the fourth of a kind (#70). The healer stands beside her beds, never on one, and a tap on her body chooses her, also over a thing under her feet. | The healer takes the basket (`basket`), after a tap on her (#63). | A bed, while the basket is empty. |
| The woodcutter (stem) | The stem: a chalk mark at the ghost; at a mark, the mark comes away. | The woodcutter cuts at the marks (`knife`). | The stem, before the first mark. |
| The iron horse (story) | A lump: pick up. The hearth: put; with empty hands, take one back. The bellows: blow. The anvil while the iron glows: quench. | The fire and the quench are the commits. | The heap, while the hearth is empty; the iron while it glows. |
| Rice for Gióng (story) | A tray: pick up. The pot: put. | Each ten bowls in the pot: Gióng eats. | The trays, while the pot is empty. |
| Bamboo staffs (story) | A standing culm: hold the button, let go at the height. | The pieces tie when all are cut and each is as long as the sample staff at the head of the row (#54). | None. |
| The loot (story) | A sack: pick up. A mat: put; with empty hands, take one back. The rest of the loot: give it to a person. | All sacks on the mats. | The sacks, while the mats are empty. |
| The bridge | Before the first plank, a plank outline on the bank: the guess. A plank of a pile: pick up, a plank of the length of the last pick (#71); a tap on a plank of the pile chooses its length. The gap: put at the ghost; with empty hands at the edge, take the last plank back. | The gap is full. | Nghé shows the gap (the mentor). |
| The small events of the day | A thing of the pile: pick up. The place: put; with empty hands, take one back. | The person of the event checks the place (`check`). | The pile, while the place is empty. |
| The planting | A bundle of the seedbed: pick up. The edge of a plot: put; with empty hands, take one back. A stake of a plot in a choose round: choose. | The planter looks at the plots (`seedling`). | The seedbed, while the edges are empty. |
| Feeding the ducks | The jar: one press for each scoop, as many presses as the total. | The ducks eat. | The jar, before a pour. |
| The fish traps | A trap: pick up. A spot in the stream: put at the ghost; with empty hands, take the trap in front back. | The fisher uncle opens the weir (`weir`). | The pile of traps, while the stream is empty. |
| The drum dance | The bronze drum: a beat. | The dance ends. | The drum, before the dance. |

### The places of a task

- The heap and the place of a task stand close, one or two steps apart, so that the trips are short. Two targets that the child moves between (the heap and the place, two beds, the person and the place) stand at least two blocks apart, so that the target in front is never in doubt (a test in `tests/tasks.test.js`; the places are in `tools/maps/era1.py`).
- The work of each trial is in the open: from the first angle of the camera, no house or roof covers a place of a trial, and nothing at all covers the forge, the anvil, and the trough of the smith.
- The things of the trials are solid (#32): the forge and the well block their cells on the map; the trough, the anvil (with the iron on it), and each heap of a trial have a solid box (`solid.rect`), so that the hero stands next to them, never in them. The walks of the hero go around these boxes.

### The next step shows itself

- **The first step, one time.** At the start of a task, the person shows the first step on the real things and says it (the move `first` in `src/core/mentoring.js`). The teacher puts one rod on the mat, the healer puts one bunch into the basket, and the fisher puts one stake on the line; then the person says "Như thế này nhé." and takes the thing back to its heap, so that the place is empty when the child starts. The first step never leaves a part of the answer (rule 25 of `docs/DESIGN.md`). The smith shows the quench on his own piece ("Đỏ rực thì nhúng ngay!"), and the iron of the child comes on the anvil after it. A task with no heap (the woodcutter, the ducks, the drum): the person points at the place and says what to do. A task of exact rounds (the planting, the fish traps): the person only points at the heap and at the place. The person shows the first step one time in a visit; the later rounds of a practice start with no demonstration.
- **A small example first, at a station of Xóm Ruộng.** Before the first round of a visit, the person of a station does the whole work one time on a smaller instance of its own, with other numbers, and with the button picture of each act over the person; then the round of the child starts, and the example goes (`docs/HAMLET.md`, "A small example first"). The pointing of the first step comes after it, on the real things.
- **The cue.** When the child does nothing for six seconds in a task, the thing to touch next glows softly: a thin warm ring on the ground at its edge, and a small breath of the thing (the event `cue`; `glow()` in `src/render/figure3d.js`). The ring never covers the thing or the hero: the things of a heap breathe, and one rim goes around the heap; a thing at the feet of the hero has no ring (#44). Any action of the child stops it. The cue shows how to go on, never how many: it never glows on a commit that counts.
- After the cue, the mentor goes on as before (`docs/MENTOR.md`).
- **A count of the person goes to its end (#69).** While the person shows a move with a count of the person's own things (the demonstration `demo`, the person's things first `smaller`, the share `share`; not such a move that is only a line), the button does not offer the finish of the task (the tie, the give). The child watches the count to its end, and then finishes. This is one time in a task, and while the person puts things (`watch` in `src/core/mentoring.js`, #203); at each later show, a press on the person finishes the task.
- **A practice is quiet (#51).** In a visit from a practice link, only the people of the practice talk: the person of the task, the person who greets at a whole place, and the people of the stations. Another person only greets the child after a tap and a press, and the button does not choose that person without a tap. No talk of the story opens, no raid starts, and no star of the story shows. The story `practice-story-quiet` checks it.

### The work in sight, and one voice at a time (#38)

- **The view turns to the work.** When a task or a small example starts, the session sends the points of the work (the event `workView`: its places, and its person when the person stands at the work; for an example, its things). The view turns in its steps of 90 degrees to the first angle where no house or roof covers these points, and where the person and the example stay on the screen, also on a phone held upright (`workTurn` in `src/world/fade.js`). When the angle now shows the work, the view stays. Each trial and each station has such an angle from each of the four angles (`tests/workview.test.js`); in Xóm Ruộng the houses of the duck girl and of the planter moved out of the stations for this. The view also counts the other tall things near the work (within ten cells, two blocks tall or more: a gate post, a wall, a tall tree, a stack, bamboo; `TALL` in `src/world/fade.js`), as they fade into large dotted shapes over the work (#42). It turns first to an angle free of all of them, else to an angle free of houses. A tall thing right at the work (within a cell and a half: the bamboo of the grove where the woodcutter works) is the place of the work and does not count. The court of nhảy lò cò and the rope of nhảy dây have an angle free of all tall things, with nothing tall on them; for this the court moved away from the east gate of Phù Đổng.
- **One turn, and the hero in sight (#111).** A work turns the view one time, at its start: one turn for each key of `workView` (a task, an example, a puzzle) until the hero walks away from the work. A line of a talk that names things leads and zooms the view, but never turns it (`src/world/turns.js`). When the hero stands still (0.4 seconds after a walk, by the place of the hero: a hero who stands gets small pushes, so its motion is never exactly zero) or a talk opens, and a building covers most of the hero (two of the three heights of the line of sight: the feet, the body, and the head), the view turns one time, in its steps, to a side where nothing covers the hero and the person of the talk (`heroCovered` and `stillTurn` in `src/world/fade.js`). While the hero walks, the outline of #87 stays. No turn comes within `HAND_KEEP` of a turn of the child. From each of the four angles, at the elder, at the healer, and at the teacher, the hero shows when the talk opens (`tests/view111.test.js`).
- **The frame of a talk ends with the walk (#214).** A talk that names things frames them with the hero. After the talk or the end of a work, the frame holds only while the hero comes nearer to the things. It ends after 2 seconds with no step nearer, or when the hero walks 3 cells away (`leadHolds` in `src/world/view.js`). Before this, it held for 16 cells: after bà named the gift beside the mat, the hero walked at the edge of the screen in the morning, and the child did not see the way. The long play fails now when the hero stays at the edge for 5 seconds with no open work.
- **One person talks at a time.** A new line of a person near the hero takes away the lines of the other people over their heads, and a line in the box of a talk does too (`src/core/lines.js`). When the child starts a station while the head of the hamlet greets, the greeting ends at once, with its marks.
- **No small talk during the work.** The person of an example, a first step, a move of a mentor, the greeting of a place, or a task that goes on says only the lines of the work. While such a person is near the hero, the small talk of every person near the hero waits too (a villager who passes, another person of a station): a line of small talk never takes away a line of the work (`quietForWork` in `src/core/session.js`).
- **The picture of talk** is a speech bubble (`art/ui/talk.svg`). The loudspeaker (`speak`) only reads a line aloud.

### Tests and stories

- `tests/presses.test.js` (#54, #63): the trials of the story from the end of the talk of each mentor, with presses only, then one tap: presses alone take one kind of herb and never give the basket, presses alone put the stakes next to each other and the fish swim out, the hearth takes the ore, the smith quenches, and the staffs at the lowest ring break. A child who taps each bed and counts the presses gives the right basket, and a child who taps each point of the row at the space of the fisher keeps the fish. The laws of `playPresses` in `tests/restless.js`: no press asks for help, takes back what it just put, or puts a thing of a task on the ground. The law `blindPresses` (#63): the same presses at a different number (`each`, `space`, `parts`, `heads`, `ore`) make the same puts; a play ends sooner only when its task is done.
- `tests/button.test.js` (#68): each press with the id of the picture does that act, and at a full mat the button never shows a put that the world refuses. The plays `tools/plays/button-68-phone.json` and `button-68-night-phone.json` record the picture before each press and the act of the press in the browser; `tools/phone-play.mjs` fails when they differ.
- `tests/tasks.test.js`: for the teacher, the smith, the healer, the woodcutter, and the fisher, the act and the picture of the button at each target, one press for one thing, the take back with empty hands, and the finish at the person; a tap on a rod, the mat, the basket, the stem, or the iron only walks; Nghé on and off; the places close and apart.
- Every story of a task plays with moves and the action button only (the step `press` in `src/core/story.js`: a walk to the target, then the button); no story taps a thing of a task. A press at a place taps it through the hit test of the screen (`{ "press": { "screenOf": "mat" } }`), as a child taps.
- `tests/screen.test.js`: a tap at the middle of each place of each trial and station, on a phone held upright, from the four angles of the view, chooses that place.
- Stories: `trial-teacher-button` (pick, put, take back, and the tie at the teacher), `trial-smith-button` (the whole smith trial with the button, and its pictures), `trial-smith-taps` (taps on the smith during the task open the start talk zero times), and `trial-smith-cue` (the quench of the smith, the glow of the iron of the child, and the end of the glow).

## The work of the story in Era 1

After the Five Trials, the story of Gióng has four more tasks with the hands. They are work in the village, on the same system as the trials (`docs/TRIALS.md`): the things lie in the world, the child carries them or acts on them with the button, and the world answers each commit. No question, no answer field, and no numeral show. A person says a number as a word.

| Part | File |
| --- | --- |
| The numbers of each task, by level, and the skill of each level | `data/trials.json` (the entries with `"kind": "task"`) |
| The pure rules (the bowls in the pot, the lumps in the hearth, the equal pieces, the share) | `src/core/world/trials.js` |
| The things of the tasks in the world, the puts, the timed parts, and the commits | `src/core/world/systems/work.js` |
| The start from a talk (or from the end of a raid), the action button, the flag, and the done talk | `src/core/session.js` |
| The places on the map | `tools/maps/era1.py` (`rice-trays`, `giong-pot`, `horse-ore`, `staffs-clump`) |
| The loot of each raid | `loot` in `data/raids.json` |
| The figures | `workThing` in `src/world/figures.js`; the looks in `data/figures.json` |
| The stories | `tests/stories/rice-giong.json`, `forge-horse.json`, `staffs-bamboo.json`, and the share in `raid-soldiers.json` and `raid-boss.json` |

### The order in the story

1. The iron horse (the quest "The iron horse", after the child finds six pieces of iron).
2. Rice for Gióng (after the horse; Gióng grows up).
3. The loot after each soldier raid.
4. The bamboo staffs (after the two soldier raids; the general comes only after the staffs).
5. The loot after the boss, and then the farewell of Gióng.

### The four tasks

| Task | The work | The commit | The world answers | Skill by level (1, 2, 3) |
| --- | --- | --- | --- | --- |
| The iron horse (the smith) | The smith takes the six pieces of iron that the child found and puts them on a heap by the forge, with three lumps of old iron. The child carries lumps into the hearth and can take a lump out again. | The button at the bellows. | Six lumps: the fire burns high, and the iron lies on the anvil. Too few: the fire puffs and dies. Too many: the fire chokes, and the extra lumps roll back to the heap. Then the iron glows and dims as in the trial of the smith (a sound when it turns hot); the button at the anvil drops it into the water: at the right moment it becomes the iron horse; too early or too late, it bends and goes back into the fire. | The bellows: count to 120 (levels 1, 1, 2). The water: states of matter (levels 1, 2, 2). |
| Rice for Gióng (the mother) | Trays of three bowls and of five bowls lie at the edge of the paddies. The child carries one tray at a time to the pot in front of the house of Gióng. A tray that goes into the pot comes back full to the path. | Each full ten in the pot. | Each ten bowls, Gióng eats and grows one head taller; the rest stays in the pot, and the pot shows it as bowls. The count shows on his height, not as a number. Two heads at level 1, three at level 2, four at level 3. | add to 10; add to 20; place value. Solved: the pot came to exactly ten. Efficient: with the fewest trays. |
| The bamboo staffs (the woodcutter) | A clump of standing bamboo grows by the big road in front of the đình: a culm for each staff, with a ring at each half block. The child walks to a culm and slashes it at the height of the hand (up to the reach of the hand), one culm at a time, at once: no chalk, and no taking back. The top falls away, and the piece from the ground to the cut (a staff, as long as the height of the cut) stands where the culm stood, so that the heights of the pieces stand side by side. | The last culm is cut. | Equal pieces tie into a bundle of staffs for the men of the village. If not, the pieces that are not equal to the others break, and their culms grow again. Two culms at level 1, four at level 2, six at level 3. The woodcutter's own trial (a stem on the ground, with chalk) stays as it is. | shapes (equal parts); shapes; unit fractions |
| The loot (after a won raid) | A pile of small sacks of rice lies behind the wall (Era 1 has no coins, #26), and three mats: the basket of the hero, Nghé, and Gióng. The child carries sacks from the pile to the mats, and from a mat back. | The hands are empty, and the pile has too few sacks to even out the mats. | Equal mats, with fewer sacks in the pile than friends: all are happy, and the sacks of the hero go to the basket as bowls of rice. The rest becomes a small red cloth with the sacks in the hands of the hero; the child carries it to the village, to the elder at the đình, the smith, or the mother of Gióng, and that person says one line of thanks (nothing is scored; the cloth goes with the hero to other maps). If not, Nghé turns away and shakes her head until the share is fair. Seven sacks after the first soldiers, ten after the second, twelve after the boss. | fair sharing, level 1; fair sharing, level 2; division, level 1 (`math.share.equal`, then `math.div.10`) |

The level comes from the grade that the player gave, as for the trials.

### Notes

- The crafting screen of the iron horse is gone: its recipe, its element rules, and its texts are removed. The forge work replaces it.
- The soldier raids and the boss give no rice as a gift: their sacks are the loot. The scouts give iron (for the horse) and rice.
- Gióng stands at the side of the hero in the soldier raids too, so that he is there for the share.
- A share is judged only when the pile cannot even out the mats any more. So a child who fills one mat after the other (four, four, then two with two sacks left) is not judged before the last sacks go down.

## A finish that a child sees (#62)

At each success in a task (a tied bundle, a quench, a full basket, the row of stakes that keeps the fish, equal staffs, the rice of Gióng), the work system sends the event `success` with the place of the thing. The person of the task jumps one time, and a small burst of leaves in green, yellow, and red comes from the thing. The leaves and a warm light under them show also at night. At the end of the task, the person jumps two times and waves, and a small red seal flies from the person to the pip that the task fills on the goal bar (or to the picture of the goal bar); the pip glows when the seal lands. All this takes less than 2 seconds and has no text. The jump goes on while the done talk is open: the session moves it, not the world.

## The legend in front of the child (#137)

In the play test of #123 to #134, two boys fed Gióng to the end and waited to see him big. The game told it in a box and did not show it, and Gióng went away after "Có!": "And Gióng went away and I never saw him on his iron horse."

- **The horse comes out of the forge.** When the last piece of the forge is done, the iron horse at full size (`iron-steed`, the entity `steed:giong`) stands by the forge (`forge-steed` in the places of `data/maps/phu-dong.json`), with a sound of iron, and the view shows it with the smith while he says "Ngựa sắt đã xong!" (`steedOut` in `src/core/session.js`). While the child is away (40 half blocks from the forge and from the house), the smith leads it to the yard of the house of Gióng (`giong-yard`, the flag `horse.yard`). The pieces of the forge stay bars on the anvil: the small model is only the print of the notebook.
- **Gióng grows in front of the child.** At the end of the rice (`doneScene: "grow"` in `data/trials.json`), the boy stands up and grows in three steps (`giong-grow-1`, `giong-grow-2`, then `giong-hero` with the armor and the staff), walks to the horse in the yard, and gets on it (`startGrow`, `stepGrow`); the view shows the house and the yard. Then the box of the legend comes, and he speaks from the horse. One Gióng is on the map at a time: the boy goes when the scene starts, and the grown Gióng of the story comes when it ends, in the yard (`giong.place`).
- **After "Có!", Gióng rides behind the child** (the flag `giong.follow`, set by the last line of `giong.grown`): his place is a point behind the hero, and he jumps there when he is far (`stepRider`). Trâu Sơn is on the same map of the land, so he jumps behind the child there too. In a raid he waits out of sight: the raid has its own companion.
- **The grown Gióng is on his horse** whenever he is out of the house (`mount` in `data/npcs.json`, `stepMounts`): the entity `mount:giong-hero` stands under him.
- **The line after "Có!" comes.** The choice "Có! Mình đi cùng bạn." had no next line, so the last line of the talk ("Hai người lính [[an]] đang ở cánh đồng phía đông …") never came. The choice now goes to it.
- **Tests:** `tests/legend137.test.js` (the horse by the forge and then in the yard; one Gióng at a time while he grows, in the steps of the looks; the grown Gióng in the yard on his horse when the box shows; after "Có!" he is near the hero after a walk; the armor, the staff, the horse, and his size), and the story `forge-horse` (the big horse at the end).

## Counts and places in the small tasks (#138)

In the play test of #123 to #134, six small tasks left the child alone with a thing that she could not see, a count that nobody said, or a place that the line gave wrong. We changed them so:

- **The teacher (grade 1).** When the hero puts a rod, the teacher steps aside, but never onto a place of a task (`onWork` in `stepFromBehind`, `src/core/session.js`). Each rod lies in a place of its own, and a rod is a little longer (1.0 half block, and still thin as a que tính). The tie has its own place: the ring beside the teacher, on his side away from the heap and the mat (`tieRingAt` in `src/core/mentoring.js`). With rods on the mat and the hero away from the ring, the help of the tie says "Đứng ở vòng tròn bên thầy, rồi bấm nút lớn để buộc." while the ring glows and the teacher points at it. A tap on the ring is a tap on the teacher: the hero walks next to him, and the big button ties. No count comes while the child puts.
- **The fisher (grade 1).** With a stake at the float and a space wider than the space of the fisher, the fisher points at the space, the space glows (`why:fisher:wide`), and he says "Chỗ này còn rộng, cá chui qua được." The water does not come early then (`src/core/world/systems/work.js`), and "Đủ hàng rồi" does not come. A wave says the same, or "Hàng phải tới cái phao đỏ." when the float has no stake (`rowMiss` in `src/core/mentoring.js`). A row that passes with more stakes than it needs ends with "Hàng có tám cọc. Các khe đều nhau thì năm cọc cũng đủ." (`fisher.extra`), as information. After an escape, the hole keeps its own help (#96).
- **The rice (grade 2).** The lines name the true place of the trays: "Khay cơm ở cạnh nồi, trong vòng tròn" (`rice.help.tray`, `dlg.giong.rice.n2`). "Bờ ruộng" and its word line are gone.
- **The share of the sacks (grade 1).** The owners stand beside their mats, never on them (`SHARE_GAP`, `SHARE_BACK` in `src/core/world/systems/work.js`). At the start, the line "Chiếu này của cháu, chiếu này của Nghé, chiếu này của Gióng." comes while the mats glow one by one. A tap on a mat, or on its place, says its count ("Nghé có hai bao."). A share that is not equal says which mat has more ("Chiếu của Gióng nhiều hơn."), and the child fixes it. At the end the line says the result: "Mỗi người bốn bao. Còn hai bao lẻ cho làng."
- **The guess of the smith (grade 5).** A tap on the trough, on the water, or on the bar in it chooses the bar in the water; a tap on the rack, or on the bar on it, chooses the bar in the air. Then the big button puts the pebble.
- **The lays of the woodcutter (grade 5).** Each lay is a copy of the piece along the stem, as before, and the line after the lays on the stem says what was counted: "Khúc này đặt vừa ba lần dọc cây tre: mỗi khúc là một phần ba cây tre." (`woodcutter.part.lays`). The rings of the stem are thicker (0.16 half blocks), so that a child can count the sections on a phone.
- **Tests:** `tests/count138.test.js`.

## Words and markers (#139)

In the play test of #123 to #134, the children met lines that say what to do but not how, buttons that nobody read, new words before their line, and markers that said the wrong thing or covered the world. We changed them so:

- **The riddle says how.** The first riddle ends with "Cháu đoán ra thì đi tìm con vật đó, rồi chạm vào nó nhé." (a tree: "cây đó", the haystack: "thứ đó"; `how` in `data/world/riddles.json`). The next riddles say it until the child finds one alone (docs/RIDDLES.md).
- **The ferry says how.** The last line of the offer: "Cháu đứng cạnh một thứ, rồi bấm nút lớn để đưa nó lên đò. Bấm nút có hình con đò để qua sông." (`puzzle.ferry.how`). While the hero stands next to a thing, the big button shows that thing.
- **The voice says every choice.** After the line, the voice says each choice in the voice of the hero, and the choice that it says lights up (`spokenOf` in `src/core/voices.js`, `light` in `src/ui/dialogue.js`). Each choice has a small picture of what it does (`icon` on a choice of a dialogue: the rods for "Con muốn luyện tập ạ.", the arrow back for "Để lúc khác ạ."), so two choices never look the same.
- **A word comes with its line the first time.** A word that has a line of its own (`word.<id>.forms` and `word.<id>` in `i18n/*.json`: tiều phu, đe, khiên, quặng sắt, sứ giả, and the others; not "thủy triều", whose line of the fisher says what it is) gets its line right after the first line that has it, in any kind of line: a marker, a goal, a talk, a raid (`src/core/words.js`; `wordGloss` in `src/ui/dialogue.js`). A line that says what the word is ("đe là …") is the line of the word. The flag `word.<id>` keeps the word as heard, as the word lines of the raids and the talks do. At the level of the colors, the line of the bar says the anvil: "Sắt nằm trên cái đe: đe là một cục sắt to và nặng." The shield of the soldiers has its line: "Khiên là tấm chắn mà lính cầm để đỡ đòn."
- **A side star says its own line.** The star of the pots at the well says "Bà lang ở giếng có một câu đố." (`star.side.pots`), and it has no face of a person of the story (`sideMarks` in `src/world/marks.js`).
- **At most three markers on the edge.** The step of the story first, then the nearest (`edgeFew` in `src/world/marks.js`). The arrows are smaller, and only the face takes a tap: a tap beside it goes to the world.
- **The map of the village.** A tap on the minimap opens the map of the village: the ground around the hero with north up, the faces of the people out of their houses, the stars, and the hero (`villageMapItems` in `src/world/minimap.js`, `openVillageMap` in `src/ui/village.js`). A tap on a face walks to that person, and a tap on a star walks to it, as a marker does. The map button keeps the map of the country.
- **The court shows where it starts.** On a court that does not start at one, the first square has red lines and its number in dark chalk (on the pale earth a light chalk did not show) (`first` of the entity `folk:court`, the numeral of seven parts in `src/render/folk3d.js`); the other squares have no number. After "Hôm nay sân bắt đầu từ mười một nhé.", the child points at it and says "Ô đầu tiên này là ô mười một." (`loco.first`), also when the hero is at the start already.
- **Tests:** `tests/words139.test.js`.

## The forge of the horse: the lump and the goal (#140)

In the play test of #135 to #139, a boy of grade K took one more lump from the pile after the iron went onto the anvil. For about 35 touches he could not put it down and could not quench the iron, and nobody said a word. We changed the forge so:

- **While the iron glows on the anvil, a press takes no lump from the pile** (`horsePart` in `src/core/session.js`). A press near the pile shows the water and walks the hero to the anvil for the quench. Only a tap on a lump or on the pile takes one.
- **A lump in the hands always has a way out.** While the iron glows, no place takes a lump: at each place of the forge (the hearth, the anvil, the trough, the pile, and next to the smith), the big button shows the lump that goes down. A press walks the hero to the pile and puts the lump back, and the smith says "Đủ sắt rồi. Cháu để cục này lại đống nhé." (`horse.back`). Then the button shows the water. The act `look` of #126 at the hearth is gone.
- **The goal follows the work** (`goals` of the task `horse` in `data/trials.json`, `workGoal` in the session): "Mang sắt đến lò rèn." until the hearth has all the lumps, "Thổi lửa cho sắt đỏ." for the bellows, and "Nhúng sắt đỏ vào nước." while the iron glows. The goal bar changes when the part changes, and a tap on the goal reads the goal of now.
- **Tests:** `tests/forge140.test.js`.

## The raids: posts, tools, and true numbers (#141)

In the play test of #135 to #139, a soldier stood past the last post and no count hit him, each lost try brought a new tool, and the lines said numbers that were not true. We changed the raids so:

- **No enemy stands past the last post** (grades K to 3, and the first raids of the slingshot: `aimHold`). An enemy comes in at most `ENTER` (2) half blocks past the last post and walks to it at once; the next wave waits off the road while an enemy is near the last post (`spawn` in `src/core/world/raids.js`). A trap goes only up to the last post.
- **A count with no enemy at a post throws no stone.** The coach says "Lính chưa tới cột nào. Chờ lính đứng ở cột, rồi đếm nhé." (`raid.nopost`, one time in a raid), and the post where the next enemy will stand glows (`noPost` in `src/core/session.js`).
- **One enemy at a post.** While an enemy stands at the post in front, the next one stands at the post behind, or waits at the side of the road (`ASIDE`, 3 half blocks) between two posts. So the red dots of each enemy are over its own head only.
- **A tool is known when the child uses it.** The flag `raid.tool.<tool>` and the count `raid.used.<tool>` come with the use (a stone, the bar of the gate, a trap on the road, a villager at a flag, the charge of Nghé, water, fire, lightning) or with a win (`toolUsed`), not with the line. A lost or left try brings the same new tool again, with its line.
- **The lines say true numbers.** Gióng says "Lính quân Ân đang ở chân núi Trâu, xa làng mình. Mình cùng đi nhé!" (no count). The second share starts with its own line, "Toán lính thứ hai cũng bỏ lại gạo: mười bao. Lại chia đều nhé." (`shareKey` of the raid in `data/raids.json`).
- **Every post in sight.** In a raid, the posts and the enemies are points of the work: a line of a person goes above them (`workMarks` in `src/ui/village.js`), and a thing in front of them fades fully, by day and at night. The frame of the view is the road (the posts and the place where the enemies come in, `framePoints`), not the enemies, so the view does not move between two throws.
- **The sack that is left goes to one person.** `share.rest` says the number and the elder: "Còn một bao gạo lẻ. Cháu mang về cho cụ già làng ở đình nhé." While the child holds the sack, the star of the elder is the only star (`giftTo` in the session), so the next raid has no star until the sack is given.
- **Tests:** `tests/raid141.test.js`. The stories `raid-scouts`, `raid-lost`, `raid-patrol`, and `raid-soldiers` follow the new times and the elder.

## The way to Trâu Sơn (#142)

In the play test of #135 to #139, two children walked from Phù Đổng to the first soldiers. Each tap on the star walked 40 cells and stopped on an empty road, the maps showed no star, clues came from people that the child did not see, and Gióng was out of sight. We changed the way so:

- **The line says the true place.** Gióng says "Lính quân Ân đang ở chân núi Trâu, xa làng mình. Mình cùng đi nhé!" (#141), and the line before the raid says the same place.
- **A tap on the star never stops on an empty road.** Before the find, the star is at the next person of the way, and after the people at the end of the road in the area (`questMark` in `src/core/clues.js`). A tap walks all the way to it: the walk ends next to the person (a person of the way is a person of a star, also when she comes with the land after the tap). From the east gate a child comes to the first soldiers with four taps, and each stop has a person and a line, or the area.
- **Gióng leads.** After "Có!", Gióng is there wherever the hero is. On the way he rides in front of the hero toward the next person, at the pace of the hero, and stands when the hero stops (`stepRider`, `leadPoint`). At the start of a raid of the soldiers he says "Gióng đi trước đánh tướng giặc. Cháu giữ ngã tư này nhé." (`giong.raid.ahead`, `leaveKey` of the raid) and rides away along the road on his horse (`rideAway` in `src/core/world/systems/raid.js`).
- **The map shows the goal.** On the map of the village, a star out of the map stands on its edge, with an arrow to it (`villageMapItems` in `src/world/minimap.js`). A tap on it walks there.
- **The clue comes from a person that the child sees.** A person of the way greets the hero only within 6 half blocks (on the screen of a phone), holds a lantern at night, and points along the road while the clue comes. At night the clue of the sunrise says the road: "Cứ theo con đường này, về phía mặt trời mọc. Núi Trâu ở đó." (`nightKey` in `data/world/clues.json`). "Phía đông" has a word line the first time (`word.phiadong`).
- **Tests:** `tests/way142.test.js` (grades K and 2, by day and at night: at most four taps, no stop with no person and no line, each clue from a person on the screen, Gióng in the view for most of the walk, the star on the edge of the map of the village; the ride away of Gióng). `tests/clues.test.js` follows the new star.

## The test of the messenger and the calling (#143)

In the play test of #135 to #139, three children did the test of the messenger and chose a calling. #136 worked, but some things were still not right. We changed them so:

- **"Done well" is true** (`strengths` in `src/core/exam.js`). The skill done well has all its answers right, and at least two of them. With no such skill, the result says the count of the right answers of the skill with the most of them: "Cháu làm đúng ba bài nhân." (`exam.messenger.placement.count`). The line names only the part that the test asked: "bài cộng số thập phân" when the test had no subtraction (`what` of each question, `skill.<id>.<part>`).
- **A reason after every answer.** Each question of the generators has `explain`, one line in the words of the child (`explainOf` in `src/core/generators.js`, the keys `why.*`), for example "1/2 là 2/4. 2/4 + 3/4 = 5/4." and "3,7 + 2,5: 7 + 5 = 12 phần mười, viết 2, nhớ 1. 3 + 2 + 1 = 6." It shows after a wrong answer and after "Cháu chưa học bài này", after the line of the answer ("Chưa đúng. Đáp án là 6,2."), so it does not say the answer again.
- **No question needs paper.** A question of an exam uses the numbers of `exam` of its skill when it has them (`data/skills.json`): a product of the fluent multiplication has one round factor (54 × 30). The other skills already need no paper at their first level.
- **The keypad stays in one place.** In an exam, the prompt has room for two lines, and the picture has its place also with no picture (`fixedVisual` of `renderQuestion`). The rule under the dots keeps its place after the first question, and the line of the answer has room for three lines, so that the panel does not grow after an answer. `tools/exam-fit.mjs` checks that the first key is at the same screen place for each kind of question.
- **The choice of a calling in Era 1** is now in the world, with the five helpers in a row (#198, `docs/EXAMS.md`). The cards stay for the change of a calling at home.
- **The card shows the person that the child met.** Each card shows the figure of the person of the village (`person` in `data/callings.json`: the teacher, the smith, the fisher, bà lang, the woodcutter) next to the hero of the child.
- **Tests:** `tests/exam143.test.js`.

## Bà lang at grade 4: the model and the packets (#144)

In the play test of #135 to #139, a girl of grade 4 did the trial of the healer at the level of the model basket. She finished it, but she did not learn the doubling. We changed the trial so:

- **The word comes with its line.** "Thang" has its word line the first time: "Một thang thuốc là một gói lá thuốc, đủ cho một lần sắc." (`word.thang`). The dose of the model is a packet ("gói"), never "lá": "Giỏ mẫu có hai gói. Mỗi gói là một thang.", "Một thang như gói này.", "Một gói là một thang.".
- **The packet that a line names is big enough to count.** At the levels of doses and of the model, the view of the work frames the model and the basket (not the beds). While a line names a packet, the packet glows, and the view comes close to it for 3 seconds (`PACKET_CLOSE` 0.6 of the near view, `close` of a workView): one bunch is at least 4 mm on a phone of 390 × 844.
- **A put line is never lost.** The help of the healer is a quiet script: it waits while the child presses (`QUIET`, 2.5 seconds after the last press, in `src/core/world/systems/mentor.js`), so that no help line comes between two puts and takes the place of "… vào giỏ rồi". Her count always comes.
- **Next to her, the button gives.** While her trial is open, a press next to her never talks (the wave is the help), and with the basket the press gives it, also with a bed in reach (`HEALER_NEAR`); a tap on a bed takes from it. So no press takes back the doses that she laid out.
- **No "come to me" next to her.** `mentor.healer.give` comes only when the hero is farther than 8 half blocks from her; next to her, she glows.
- **No rest one step before the end.** The break does not come within 8 seconds of a press, or when the basket is short by one dose or less (`nearlyDone`).
- **Tests:** `tests/healer144.test.js`; `tests/healer.test.js` follows the line of the give.

## What the child hears and sees (#145)

In the play test of #135 to #139, the children of all grades met the same small problems: a line that they did not hear, a hero that they did not see, a new picture of an animal that was not there, a friend that looked like another animal, and a line with no pointer. We changed them so:

- **The riddle comes first.** The riddle and its "how" are one line (`riddle.ask.<who>.how`, `src/core/riddles.js`), and a line that asks is never put out by a newer line of the person (`asks` in `src/core/bubblevoice.js`).
- **The child always sees the hero.** When a building covers most of the hero for more than one second (`heroWindow`, `WINDOW_WAIT` in `src/world/fade.js`), the hero is a point of the work for the fade: the roof opens a small see-through window around the hero and the ground at the feet (the local fade of #94), and the rest of the roof stays whole. The window closes when the hero comes out.
- **A new picture of an animal only when the child sees it.** The picture comes when the animal is on the screen, with no talk panel open, and with no house or roof between it and the camera (`covered` in `checkNotebook`, with `workCovers` of `src/world/fade.js`). As the picture comes, the animal hops, and a red ring shows under it for 4 seconds.
- **Nghé is a buffalo calf, and an old woman wears the khăn vấn.** See docs/ART.md, "Nghé, the dog, and the old women".
- **The piece that the line names stays in view.** At the check of a cut, the glow of the named piece stays until the next press of the child (`stay` of a spawn step, `untilPress`); for a long piece, the part that is too long glows. The line says what is compared: "Khúc này dài hơn hai khúc kia." (`woodcutter.longer.many`), "Khúc này dài hơn khúc kia.", "Khúc này dài quá, dài hơn các khúc kia.".
- **One person, one way to call the child.** A line that all the mentors use takes the address of its person: the woodcutter (`address: em` in `data/npcs.json`) says "Giờ đến lượt em." (`addressLines` in `data/world/mentors.json`, `addressed` in the session).
- **Tests:** `tests/see145.test.js`; `tests/count98.test.js` and `tests/wood118.test.js` follow the new glow and line.

## The robot child (#174)

The robot child (`tools/robot/`) plays the scenes of `tests/stories/` headless and checks the laws of progress (`LAWS` in `tools/robot/robot.mjs`). `tests/robot.test.js` plays six scenes by day and at night, 120 commands each. The long sweep plays all the scenes: `node tools/robot/sweep.mjs --commands 120 --kinds star,presser --workers 4`.

The long sweep at the end of #174 (440 plays, 536 s) found 30 things that are still open:

- **The same line again** (7). At the bridge, a presser hears "Chỗ còn lại ngắn quá…" again and again (`bridge-mashing`, `mentor-bridge`, `time-limit`). At bà lang at night, a presser hears "Bó tía tô đây." again and again. At the stakes, "Đi tới vòng tròn này, rồi cắm nhé." again and again (`practice-cam-coc`). In the full ferry riddle, the fail line and the "again" line come in turn (the robot does not plan the moves).
- **A talk with no line** (10). The smith, Gióng the hero, bé Gióng, and the woodcutter in some scenes, by day and at night (`calling`, `giong-cart`, `placement-girl`, `staffs-grade1`, `stars-iron`, `staffs-star`, `way-trau-son`). At the way to Trâu Sơn, Gióng says the same long line three times.
- **No progress in an open work** (13). The stakes of the fisher (`trial-fisher`, `ferry-k`, `puzzle-ferry` at night): the robot does not reach the ring. The drum (`practice-mua-trong`, `practice-xom-ruong`): the robot does not keep the beat. The event of the cart opens in the ferry scenes, and the robot stays at the ferry.

Some of these are limits of the robot (the beat, the plan of the riddle), and some are true dead ends for a child. Each one needs a look in a play before a change.

### The laws of the dead ends of the children (#183)

The children of the plays after #182 found dead ends that the laws of #174 did not look for. Five new laws (`LAWS` in `tools/robot/robot.mjs`), each with a test in `tests/robot.test.js`:

- **lostPress:** a press while the button shows an act, and the act does not come. One press is enough. The session says why in its answer to a press (`why` of the event `press`): `settle` (the picture is younger than 0.6 s), `gone` (the act of the picture is not in reach), or `walk` (a press during a walk, and no act at the end of the walk). A "not now" of the button (`nope`) is an answer, not a lost press.
- **otherWork:** while a work is open where the hero is (`taskHere()` of the session), the button offers the start of a raid, or a work of another task (`task` of the act of the button).
- **failLoop:** the same line of a fail of a work three times in a row with no tap between.
- **lineBeforeAct:** a line says to press or hold the big button now ("giữ nút", "bấm nút"), and 1 s after the line the button has no act of that kind. A sentence of a rule ("thì", "khi", "mỗi lần") or of a walk first ("…, rồi bấm nút") does not count.
- **unseenThing:** a thing of an open riddle or work near the hero that the view does not draw (`drawable` in `src/world/figures.js`, the same rule as `src/render/figure3d.js`).

Two new kinds of child: the `walker` presses one to three times during each walk after a tap, and the `slow` child counts as the counter but waits 3 s between the presses of a count.

The short sweep plays the share after the raid of the soldiers (the dealer), the bridge (the presser), the forge at grade 3 (the presser), the full ferry riddle at grade 2, bà lang and the staffs with the walker, and the raid of the soldiers with the slow child. A case that breaks a law before its fix is a `todo` with the number of its issue (#184 to #191), and that issue turns the case on.

`node tools/robot/scene.mjs <save>` also prints the goal of the quest strip and the work on the button at the start.

## A press is never lost (#184)

In the short plays after #182, presses were lost in four places, with no sound and no line. Now:

- **A press during a walk does its act at the end of the walk,** one act for each press. When the act of the picture is not there at the end of the walk, the press does the act of the button when it is a work of the same task.
- **"Not now".** A press that cannot do its act gives a short sound and a small shake of the button (the event `nope`), never silence. While the person of the work shows the first step, the person also says to watch first ("Chờ anh chặt xong nhé.", `mentor.wait.show`).
- **A commit is never the end of a walk from away.** A press with no tap walks to the place of a dip, a give, or a crossing (`COMMITS` in `src/core/session.js`) and stops there; the next press does the act. A tap on the thing first (a tap on bà lang) is the choice of the child, and the press after it does the act at the end of the walk.
- **The button does not change under the finger.** For 0.6 s after a change that the child did not make, a press does the act that the button showed before the change, while it is in reach.
- The fisher says "Đi tới vòng tròn này, rồi cắm nhé." at most one time in 4 s; a press between gets "not now", the glow of the ring, and his point.
- **Tests:** `tests/press184.test.js`; the robot child has no lost press in the short sweep.

## The share stays the share (#185)

- **One work at a time on the button.** While a work is open where the hero is (`workHere()`), the button never offers the start of a raid, an event, or the work of another task (`candidates()` in `src/core/session.js`).
- **The share comes soon.** After a win, the things of the raid go 1.5 s after the last line (`OVER_WON` in `src/core/world/systems/raid.js`), and the first line of the share comes then: no press of an empty button.
- **The soldiers wait for the trap up to grade 2** at every raid with a trap ask (`TRAP_WAIT_GRADE`), not only at the first raid of the traps.
- **A loss names only a true cause:** soldiers who came while the child had no trap ("Lính tới khi cháu chưa cầm bẫy.", `raid.lost.notool`), a trap at another post, or the count only after a miss.
- **Faces that a child can read:** the face of the owner on each mat is 44 points wide.
- **Two touches for each sack up to grade 1:** with empty hands, a tap on a mat walks to the pile, takes a sack, and walks to that mat; a press puts it.
- **Tests:** `tests/share185.test.js`; the robot dealer at the share after the raid of the soldiers.

## The soldiers on the road (#186)

- **A soldier never draws pale.** A child of five reads a see-through soldier as a ghost. The post behind a soldier shows through him as an outline, as the hero does behind a house (`showThrough()` of the session, `see(ids, throughIds)` of `src/render/figure3d.js`).
- **A soldier who retreats leaves the road in 2 s** (`RETREAT_TIME` in `src/core/world/raids.js`).
- **One rule for "at a post".** A soldier within the reach of a hit of the ring of the count (`sling.hit`, 1.5 half blocks) is there: the stone flies, and "Lính chưa tới cột nào" comes only when no soldier is at a post or on the ring.
- **No line of the rules during a count,** or while the stone flies.
- **A soldier waits at a post at most 4 s**, also after a loss (`RAID_STOP`).
- **A slow count adds up.** Up to grade 2 the stone flies 3.5 s after the last press (`FIRE_WAIT`), so that a child who says each number aloud and waits 3 s between presses still gets the count. The stone lands at most 1.5 s after the throw, and the hero stays while it flies.
- **Tests:** `tests/raid186.test.js`; the robot slow child at the raid of the soldiers.

## The bamboo staffs: follow, watch, and know the number (#187)

- **Follow the woodcutter.** The talk ends with "Em theo anh ra bụi tre nhé.", and no line of the talk names the button. The knife is on the button only near the clump (`CLUMP_NEAR`, 16 half blocks): at the house of the woodcutter a press does not walk to the clump; the child follows his star.
- **The show in view.** The show frames the woodcutter, his culm, and the sample (a view step of the script), so that the people there step aside.
- **The number before the first try.** After the show: "Giờ đến lượt em.", the sample glows, and "Gậy mẫu có bốn đốt. Em giữ nút lớn, vạch tới đốt bốn thì buông tay." (`staffs.turn`). The show ends at the first word of that line, so the knife is on the button then.
- **A word after each cut,** at once: "Bốn đốt, bằng gậy mẫu!" or "Khúc này có sáu đốt. Gậy mẫu có bốn đốt: khúc này dài hơn." (`staffs.cut.*`).
- **The break names its piece:** "Khúc trước có sáu đốt, dài hơn gậy mẫu, nên gãy." (`staffs.broke.*`), and the culm that grows again: "Cây tre mọc lại, em chặt lại nhé."
- **Tests:** `tests/staffs187.test.js`; the robot walker at `staffs-grade1` with no `lineBeforeAct`.

## The dip of the iron horse: a window of seconds (#188)

- **The window starts after the line.** The full red holds 3.2 s at every level (`hold` of the horse in `data/trials.json`): the bar is hot from about 1 s before the full red to about 1 s after it, so it stays hot for 1 s after the last word of "Đỏ rồi! Nhúng ngay!" (about 1.2 s) and 3 s more.
- **No loop of bends.** While the bar goes back into the fire after a bend, the button has no dip, and a press never bends the cold bar again.
- **The water glows only at the red.** At the fire only the bar glows; at the red the bar and the water glow.
- **The bar in view.** A hero who rides in on Nghé gets down near the anvil, so that Nghé goes behind it; a hero on the anvil steps to its side.
- **The anvil calls.** When the bar waits for the hero at the anvil and the hero is away, the smith says "Cháu lại đây, đứng cạnh đe nhé." and the bar glows.
- **The count of the lumps.** Each lump in the hearth says its count ("Một miếng." … "Sáu miếng. Đủ rồi!"), and with the heap and the hearth in reach one press takes a lump and puts it in (the hearth is a place of one move, `ONE_MOVE`).
- **The iron horse after the win.** A tap on it says "Ngựa sắt của Gióng." and the hero does not walk into it.
- **Tests:** `tests/forge188.test.js`; the story `forge-horse` puts each lump with one press.

## The leaves of bà lang: the recipe first (#189)

- **The recipe before the first put.** After she deals the model, the first pack glows and she says the recipe of one pack: "Mỗi thang: hai bó ngải cứu, một bó tía tô và ba bó rau má." (`healer.recipe`), before "Giờ đến lượt cháu.".
- **The give says where the child is and the whole pack:** "Có một thang rồi. Bà cần năm thang: còn bốn thang nữa." (`healer.dose.done`, or `healer.dose.none` with no full pack), then the recipe. A pack with a missing herb names every herb that it lacks at once: "Thang thứ hai còn thiếu hai bó ngải cứu và một bó tía tô." (`healer.dose.lack.all`).
- **A tap on a bed chooses its herb** (a tap on the place or its ground too): the button shows the leaf of that herb. The tap does not put a bunch in the hands (the rule of the touch; question 123 in `docs/QUESTIONS.md`).
- **No close view during the task.** The help that names a pack glows the pack in the view of the work; a pack of the model is at least 60 points wide there.
- **The word "thang"** in one short line: "Thang là một gói thuốc."
- **Tests:** `tests/healer189.test.js`.

## The ferry: both banks in view (#190)

- **The things on both banks in the view.** At each landing and at the start, the view frames the things on both banks, the boat, the landings, the traveler, and the hero (`lookBoth` in `src/core/puzzles.js`).
- **The next move at the landing.** The boat of the riddle crosses at 8 half blocks a second (`RIDDLE_BOAT`), about 2 s, and the line of the next move comes when the boat touches the bank.
- **The first line when the river is on the screen:** the view frames the river 1.5 s before the first line of the riddle (`OFFER_VIEW`).
- **The hero in view:** the traveler steps aside also when he stands next to the hero.
- **The button stays at the riddle:** during a riddle the button offers no walk to the work of a task and no work of a task.
- **The end of the riddle:** at the win the traveler comes over to the bank of the hero, his star goes, and he gives the eggs there.
- **The hand gives a next move,** the same line as after a crossing; the demonstration stays the last hint. The line of the rule says the boat as the next step: "Rồi bấm nút có hình con đò để qua sông."
- **Tests:** `tests/ferry190.test.js`; the robot at `ferry` and `puzzle-ferry` by day.

## Lines and loops (#191)

- **The bridge loop.** After the take-back of the plank that glows, the next press puts it on the pile, and the press after that takes a plank of a length that did not go at that place yet: the longest shorter plank, or else the shortest longer plank (`wantSize`, `otherSize` and `triedAt` in `src/core/session.js`). When each length went there, the plank before glows with the same line, and a press takes it back. So presses alone fill the gap, and the robot finds no `sameLine` at `bridge-mashing`.
- **The farmer counts by ones up to grade 1:** "Một, hai, ba, bốn. Đủ đàn rồi!" (`COUNT_ONES_GRADE`), one word for each duck (Gelman and Gallistel 1978). From grade 2 by twos, and an odd flock ends "…bốn, và một nữa là năm" (`count.oddLast`). Each duck hops at its word: the line carries the groups of ducks (`hops`), and the screen makes each group hop in turn (`figures.hop`).
- **A card of the notebook only for a thing on the screen.** A card waits while a work, the share, a talk, a riddle, a count, or a raid is open, and for 2 s of calm after it (`CARD_CALM`). It shows only while its thing is on the screen: the animal, the soldiers of the raid, the things of the task of a skill, or the person of a legend (`cardSeen`). A place fills in when its point (the đình of Phù Đổng, the top of the hills of Trâu Sơn: `frames` of the land) is on the screen. A card that waits 90 s goes (`CARD_KEEP`); its print stays in the notebook. The first card of all is a big open page of the notebook under the goal bar, above the hero (`.print-card.first`).
- **The morning is light.** A sleep ends at 7:00, the end of the dawn, when the sky is the sky of the day; at 6:00 it was still half dark. The enemies of a lost raid still come back at 6:00.
- **Gióng on the screen.** The line of the boss raid no longer says that Gióng comes. The first time grown Gióng on his horse is on the screen (in the village or on the iron steed of a raid), Nghé says "Gióng đây! Gióng cưỡi ngựa sắt đi cùng em." (`giong.seen.horse`), and Gióng glows.
- **The title.** With a save, the card of the last save is the big yellow button, and "Cuộc phiêu lưu mới" is a small paper button below it.
- **The stones of the cart** go into one long hole across the view, with a pit for each stone at the places of the stones (`mud-hole-<n>`; `HOLE_ROW` in `src/world/figures.js` is `ROW_STEP` and `ROW_LONG` of `src/core/world/systems/work.js`). Each stone has its count from the carter: "Một hòn." … "Năm hòn. Đủ rồi!".
- **The buckets of the flood** pour into the ditch with a splash, the water rises with each bucket (`ditch-0` to `ditch-4`), and each bucket has its count: "… thùng. Đủ rồi!". At the count, a press takes no more from the pile, and the next press asks the person to check (`eventFull`).
- **Rules in short lines up to grade 2** (`SHORT_RULE_GRADE`): a rule of a raid tool with more sentences comes as short lines, one sentence for each line, each in its own box (`toolLines.<tool>.short` in `data/raids.json`): "Bẫy ở đống này." (the pile glows), "Cháu lấy một cái.", "Bấm một lần, bẫy đi một cột.". From grade 3 the long line stays.
- **Tests:** `tests/loops191.test.js`, and the cards in `tests/cards175.test.js`, `tests/notebook.test.js`, and `tests/small.test.js`; the robot at `bridge-mashing` by day.

## What the sweep left open (#9)

I played each open finding of the robot child again, and I looked at what the child sees and hears there. The tests are in `tests/sweep9.test.js`.

- **Gióng says no line (`silentTalk` at `giong-cart` and `way-trau-son`): fixed.** Gióng rides with the hero. When he moved on during the walk to him, the walk started again, and the press of the child was lost with no line. Now the press waits for the end of the last walk (`meetPerson`), and a person who moved a little on still talks (`talkFar` in `stepPending`). One more finding was a limit of the robot: for 0.6 s after a change of the button, a press does the act before the change (#184), here the ride on Nghé, and the robot expected a talk.
- **The same fail again and again (`failLoop` at `staffs-star`): a limit of the robot.** The robot let go of the button at a random ring. Each cut has its own answer with the number of the sample, the voice counts each ring aloud, and a right staff stays. Now the robot listens to the count after the same answer two times, and it makes all the staffs, by day and at night. The time of one ring stays 0.45 s: a slower mark for a child who misses two times is an idea for later (a child must let go before the next count word). After two misses at K and grade 1, one ring is 0.8 s (#197).
- **The trap at the wrong post (`trapPost` at `raid-boss`): fixed.** The scene is grade 3, where a count ended 1.8 s after the last press. A child who waits 3 s between two presses put the trap at post one in place of post four, and each press threw its own stone. Now the trap that a villager asks for waits 3.5 s at every grade, and after a slow count the slingshot waits 3.5 s too (`SLOW_WAIT`). At the longest pull, more presses do not stop the stone.
- **The brown duck: fixed.** A press never takes a duck of another farm. Only a tap on it does; then the farmer says why it goes home, and the event still ends well. So a child who only presses hears the count of the farmer at each duck.
- **No progress at the drum and in Xóm Ruộng: one fix, and a limit of the robot.** Each miss made the beat 15 percent slower with no end: after twenty fast presses one beat took 18 s, and the drum was silent. Now a beat takes at most 2 s (`slowest` in `data/world/hamlet.json`), also for the jump rope (`data/world/folkgames.json`). The robot does not hear the beat, so it does not finish a dance, and the law `noProgress` still finds the drum.
- **No progress at the fisher (`trial-fisher`): a limit of the robot.** The robot tapped the ring of the fisher again and again and never pressed there. Now it presses at the ring, and it brings the row to the float. With presses only, the stake does not go to the ring: this is the rule of #63 (a press never reads a number that the child must find), and the ring, the glow, and the line ask for the walk.
- **The ferry again and again (`sameLine` at `event-flood` and `road-west`): fixed.** In the full riddle, a press on the first bank crossed with an empty boat, so the two lines of the next move came in turn with no end. The thing of the next move also lost its glow in the same second. Now such a press does not cross: the traveler says "Cháu chạm vào con chó, rồi bấm nút nhé." (`puzzle.ferry.tap`), and the dog glows until the child takes it. A tap on the boat still crosses with nothing.
- **The cart at `road-west`: fixed.** With seven stones in a hole for six, the carter said "Hố cần thêm đá.": his answer to an old check came after his count. Now an answer comes only when the place did not change during the count. A put over the count says "Bảy hòn. Thừa rồi!" (`event.cart.put.over`, `event.flood.put.over`).

### The long sweep on the last code of Era 1 (#9)

I ran the long sweep again after #192 to #197: 880 plays, no error, no key in a text, and no lost press. I looked at each kind of finding:

- **A work open for 120 commands (646), the same fail (16), the same line (14): limits of the robot.** It presses and taps with no count. The child of `tests/era-child.js` counts, and it ends each work of Era 1 at K and at grades 1 to 5.
- **No progress at the duck farmer: a limit of the robot.** At the edge of her work it followed the stars of the village and went back to bà lang. The game draws no star at a work.
- **No progress and no morning at the ferry: a limit of the robot.** It waited for a thing that glows, and it did not touch the dog or the sack that the voice names.
- **A talk with no line (3): no silent press.** The fisher greets again with a wave, the button shakes when the way to him is closed, and bà lang speaks when she comes to her garden.
- **A line before its button at the woodcutter (1): a real fault, now fixed.** The child went to the herbs of bà lang, and the woodcutter still said "Em giữ nút lớn". A tap on a thing of one work now stops the help of the work next to it.
- **Open: the fish pots behind the bank (`practice-dat-lo`).** At two of the four turns of the view, the bank hides the pots in the stream. The first view shows them. It is a practice in Xóm Ruộng, not a part of Era 1.

The long plays in the browser found more, and each has a test:

- **One press puts a bunch or a lump from each side of the heap** (`putReach` in `src/core/world/zones.js`). So the child hears more counts in a row: after three, bà lang also says the whole basket when it holds more than one kind ("Một bó rau má, ba bó tía tô.").
- **The bed that bà lang names is in the view** with all its bunches (`healerView`), and the view goes back to the trays of rice 3 seconds after Gióng grows (`stepRiceView`).
- **A tap on a stem of the open staffs finds the stem** when a person walks past in front of it. The woodcutter keeps the taps on his body (`helper` in `src/world/hit.js`).

## A tap chooses what the finger touches (#199)

- **The drawn body wins.** `src/world/body.js` gives the boxes of the drawn body of a figure or a thing (the same parts as the renderer). `bodyUnder` in `src/world/hit.js` sends the line of the finger through them, and the nearest body is the target: Nghé, a person, an animal, or a fixed thing of the open work (the boat, the bellows, the trough, the rack, the iron). A thing or a place of the open work under the finger still comes before Nghé, because she steps out of the way of a work.
- **The boat of the fisher** takes a tap on each part, with stakes in it or not. With no stake in it, the fisher says "Thuyền chưa có cọc. Cháu lấy cọc ở đống này trước nhé."
- **The star of rest:** a tap on it, when the hero stands at it, starts the sleep.
- **The mat of the teacher:** with a bundle in the hands and rods still on the mat, a tap on the mat gives a line ("Trên chiếu còn que. Con chia hết các que đó đã nhé."). The test child who makes mistakes found this one.
- **The law** (`tools/robot/taps.mjs`): a tap on the middle of the drawn body of each thing that a line names with "chạm vào", or that a work asks for, chooses that thing, on the phone and on the iPad, at the four turns of the view. The robot child checks it in each work, and the child of the whole era checks it at each turn, at K and at grades 1 to 5. The law found these other places: the flags of the helpers at the crossroads, the bars of the smith at grade 5, the stakes in the row with the fisher beside them, an animal in front of a person, and bà lang in front of her beds.

## The child who makes mistakes (#198 to #203)

`tests/era-slips.js` is a child who counts wrong, gives wrong answers, presses one time too many, presses the big button again and again, and taps the thing that the voice names. `tests/era-slips-*.test.js` play the whole era with this child at K and at grades 1 to 5. She does not pass the first last test, and she comes to the end of the story too.

- She found that one press more next to the messenger after a miss started the second test at once, with no practice. Now the messenger sends the child to the teacher first.
- In the browser she found two more faults. After a tap that took a mark off the bamboo, the next press made the same mark again at her feet, again and again. Now the woodcutter says how to choose another ring. After a tap on the star of a person, the camera stayed at the person, and the work went off the phone. Now the view of an open task stays.
- At the share, the face of the owner covered the sacks on each mat when the view was far. Now the face is under the mat, off the sacks and off the hero (`ownerSpot` in `src/world/marks.js`).
- At K, a press on the way opened the puzzle of the pots of bà lang. Then no star of the story showed, and each press said the puzzle again, until the night. Now a puzzle that a person only offers hides no star. After her line, the presses do what she says: the big pot, the well, and her jar. After 40 seconds with no tap at a side work, the star shows again. On Nghé, her offer does not stop the ride (`tests/away203.test.js`).
- The child at K with mistakes at each work came to the 30 minutes of the time limit after the practice, three questions before the title, and the game sent the child to the rest. Now the end of the story is a work that the rest waits for, for at most 5 minutes, as the note for the parents says. In the play in the browser, when the rest comes before the end, the child comes back the next day.
- At K, with the ten right rods on the mat, the child pressed at the teacher while he counted them. The press gave one more count, and the tie waited for the end of each count, so the child did not go on for 146 turns. Now the teacher shows his own ten rods one time, and after that the first press ties (`tests/tie203.test.js`).
- At the fisher, some rows of stakes had no way out: the heap was empty, and a space of the row was still too wide; or the row was ready, and a stake was left in the hands. Now the fisher brings stakes for a space that is too wide, says that the stake goes back to the pile, and the water comes when the row is ready (`emptyPile` and `noRoomLine` in `src/core/world/systems/work.js`, `rowAtFloat` in `src/core/world/trials.js`). `tests/row203.test.js` plays such rows.
- `tests/era-pauses.test.js` plays the era with this child and with small random waits after each tap and press. Each seed is another way: another event of the day, another hour, another thing in reach. No step of the story holds the child for more than 45 turns.
- These plays found the small events of the day. With all the ducks in the pen, the big button was empty until a tap on the farmer, so the star went back and forth between the farmer and the smith. The open work of the ducks also reached the house, and the child could not sleep there at night. At the market, the button was empty with all the rice on the mat. Now the press goes to the person when all the things are there, also from far away (`eventFull`). At the market, the press asks the seller when no rice is left to bring. The seller gives the extra rice back, and the next press is the trade. The star stays with the person of the event until the work is done (`src/core/stars.js`). At night, a child at the place of rest sleeps (`eventLets`). `tests/events203.test.js` plays the ducks and the market with presses only.
- At the iron ore, the hero stood in front of the rock while the voice said that iron was found. Now the hero steps to the side first, on foot and on Nghé, and then the line comes (`stepOff` in `src/core/session.js`, `tests/find203.test.js`).
- In the long play at K, the child turned the view at the share of Trâu Sơn, and Gióng took a place in front of the mat of Nghé: each tap on the mat chose him. The rule of his place now has his true size (`FIGURES.grown`), a mat under the finger comes first while a sack is in the hands, and a tap on Gióng or on Nghé is a tap on their mat (`tests/share203.test.js`).
- `tests/era-views.test.js` plays the era with a child who turns the view again and again. It found the corner between the trough and the jar of the smith: the hero pushed against the jar, and the button "put into the fire" did nothing (`slide` in `src/core/world/systems/route.js`, `tests/corner203.test.js`).
- `tests/era-finger.test.js` plays the era and the days after it (two days at grades 1 and 3, five days at grades 4 and 5), and each tap goes through the camera of the phone (`tools/robot/finger.mjs`). So the child gets the thing that the finger touches, and not the thing that the test means. The plays in the browser found two loops that exact taps never showed: the chicken in the boat of the ferry, and the last stake of the fisher.
- The same plays found the farmer of the ducks between the woodcutter and the stems: a tap on the one chose the other. The person of a small event now stands clear of the row of the stems (`workWay` in `src/core/session.js`, `tests/aside203.test.js`). In the plays, the child at the teacher (grade 4) now shares the rods on the mat first, as the teacher says.
- At the crossroads, Gióng came to the star of the soldiers with the hero, and each tap on the star was a talk with him. The star of a raid is now never the star of a person beside it, and the big button is the raid (`starOfRaid` in `src/core/session.js`, `tests/star203.test.js`). These plays also check that no step holds the child for more than 60 turns.
- At the end of the long play at K, the child turned the view, and the five helpers stood one behind the other: the tap on the teacher chose the woodcutter. The row now lines up again after each turn of the view, beside the child and across the picture (`rowSpots` in `src/core/session.js`, `tests/helpers203.test.js`). The era plays also check that the child gets the calling of the person that the child touched.
- At the raid with the traps, a child on the back of Nghé saw an empty screen for about 20 seconds: the focus added the place of the pile in half blocks to the place of the hero in blocks. The frames of the long play at grade 4 showed it; the headless plays have their own camera. The focus is right now, a raid has its frame also on the back of Nghé (`src/ui/raid.js`, `src/ui/village.js`, `tests/raidview203.test.js`, and each era play in `tests/era-whole.js`), and a play in the browser fails when the hero is off the screen for 5 seconds (`tools/era/hands.js`).
- In the practice at K, the picture of "Số nào đứng ngay sau 0?" was "-1, 0, ?". The row starts at 0 now, and a test looks at each question to grade 5 (`helpPictureOf` in `src/core/generators.js`, `tests/generators.test.js`).
- At the share after the raid, Nghé walked to her seat in a straight line, and stopped at a paddy or at a post. In a play at K with mistakes she stood in front of the pile, so a tap there chose her, and the play stood still with the extra sack in the hands (the big button did put it back). She now goes around on a path (`goTo` in `src/core/world/systems/follow.js`), and in each view a tap on the middle of the empty pile chooses the pile (`tests/share203.test.js`).
- At the teacher at K, with the view turned and ten rods on the mat, a tap on the teacher brought the hero to the teacher, and then the hero went to the far side of the mat, to be out of the picture. There the button was the put again, and never the tie. The person that the child touched now stays in reach (`stepFromFront` in `src/core/session.js`, `tests/teacher203.test.js`).

## The forge: "đủ rồi" means that the button goes on (#200)

- **At K and at grade 1**, the smith says at the last piece: "Sáu miếng. Đủ rồi! Giờ cháu thổi ống bễ nhé." The bellows glow, the smith points at them, and the big button is the next step. A press never brings one piece more; only a tap on the ore does.
- **From grade 2**, the child finds the number, so the smith says only the count. After a stop of 6 seconds he asks "Đủ sắt chưa cháu?", also when the count is wrong, and the bellows glow.
- **After a piece too many**, the smith takes it out, says "Bác lấy bớt sắt ra rồi. Giờ cháu thổi ống bễ nhé.", and the button blows the bellows.
- **The same rule at the other counts:** after a line that says "enough", the button is the next step: the basket of bà lang ("Giỏ đủ rồi"), the ducks ("Đủ … con rồi"), the stones of the cart, and the buckets of the flood.
- **The show of the smith** (`forgeScene` in `src/core/legend.js`): while he says how iron becomes steel, the child sees it. A dark bar lies in the high fire and glows red, he hits it with sparks and it bends, and in the water it hisses with steam.
- **The fisher:** when the row is full and he says so, a press takes no stake more, until the row changes or the water comes.

## The ride on Nghé (#201)

- **A press never gets the child off on a long way.** While a long way of the story is open (more than 180 cells), the big button makes Nghé moo and run faster for 2 seconds. A tap on Nghé changes the button to "get off" for 6 seconds. In the village, away from a long way, the button gets the child off as before.
- **Back on Nghé after a talk.** A child who was on Nghé before a talk is on Nghé after it, when no work starts there. The child talks with a person of the way from the back of Nghé.
- **The stick gets the same help as the star.** After a push of 3 seconds toward the star, Nghé comes, the lines come, and she gallops (a little slower than with the star). A push to the side turns her.
- **Around a thing.** The hero slides around a tree, a rock, or a post that is less than 3 blocks wide. On a long way, a push against a house or a pond finds the way around it (`stepDetour` in `src/core/session.js`).
- **Something answers every 16 seconds:** a white egret goes up and flies beside the hero, Gióng says a line when he rides near, the hero is glad of the ride, and near the end a line names the place.
- **The times** (`tests/ride201.test.js`, the same at K and at grade 2): from the east gate to Trâu Sơn in 33 seconds with the star and 35 seconds with the stick, and to Sóc Sơn in 27 seconds and 70 seconds. The longest silence is 16 seconds and the longest stop is 1 second.

## What the voice names is on the screen (#202)

- **Sóng, the youngest thuồng luồng,** swims to the child and looks at the child while the voice says that it stays. After that, it comes along the bank of the river near the village. A tap gives a jump and a heart, and at night it has a soft light.
- **The ore** lies on its rock from the start. After the press, the lump flies off the rock into the bag, and the line comes half a second later, never between the lines of a person. The bare rock stays.
- **The iron horse** stands at the forge with its head in the view, and nobody moves it or makes it pale. A tap gives "keng" and a nod, the hero goes to its side, and the smith says "Ngựa của Gióng đấy!". There the big button puts the child on the horse for 6 seconds. The card shows the horse, the whip, and the armor.
- **The fish** jump behind the stakes while the fisher says "Nhìn kìa, cá ở lại trong đăng rồi!".
- **The law** (`tools/robot/named.mjs`): when a line names a thing, the thing is there, on the screen, over the talk box, and not behind another figure or the land, on the phone and on the iPad. The robot child checks it in each work, and the child of the whole era checks it at each line, at K and at grades 1 to 5. `tests/named202.test.js` keeps the list whole: a new line with "nhìn kìa", "xem này", or "đây là" needs its thing or a reason.
- **The other places that the check found:**
  - The old man of Sóc Sơn showed "bụi tre vàng óng", and no golden bamboo stood there. Now two clumps of golden bamboo stand at the road after the farewell, and he points at them.
  - Grandma named the calf at the gate, and the view did not show the calf by a glow. Now it does.
  - The duck girl said "Gà kéo đến ăn kìa!", and no hen came. Her line now says that the feed stays for the hens.
  - A look at the ore during the riddle of the ferry said its line with the ore out of the view. Now the view shows it.
- **The same sweep of all the scenes found more for the law of the finger (#199):** the drum and the jar of feed took the taps on the drummer and on Nghé beside them, and a thin stem took the taps on the woodcutter. The drawn body under the finger now wins there too.

## The end of the story comes before any press (#198)

The child who makes mistakes pressed the big button in the first half second after the last test. That press opened the talk of the teacher, and the talk ended the story with no scene and no band. Now the scene starts at once, and the teacher waits for it (`stepTitle` in `src/core/session.js`).

## The small things of the first release (#203)

- **The glow of a work ends with the work.** A thing that a help made glow kept its red circle after the thanks. Now the glow goes at the end of each work and each raid. The law of `tools/robot/named.mjs` finds a glow that stays, and the child of the whole era checks it at each step.
- **The other language:** when the line is not on the screen any more, its voice does not come back over the next line (`otherOnce` in `src/ui/dialogue.js`).
- **The person of a talk is in sight.** A post, a bamboo, or a tree in front of the person who talks, or whom the button talks to, draws see-through, as a roof did (`stepHeroWindow` in `src/ui/village.js`).
- **The goal at Trâu Sơn:** "Cùng Gióng đánh giặc Ân.", and after the whip breaks "Tìm một cây tre thật chắc cho Gióng." (`workGoal` in `src/core/session.js`).
- **The teacher says "con"** in the lines that all the mentors share (`addressLines` in `data/world/mentors.json`).
- **Figures from grade 3:** the text on the screen shows a number of a line as figures, and the voice reads the words (`figures` in `src/core/i18n.js`, `setFigures` in `src/ui/i18n.js`).
- **"Trời tối dần":** the light goes to dusk in 2.5 seconds with the line (`startDusk` in `src/core/session.js`).
- **Lò cò:** see `docs/FOLKGAMES.md`.
- **Found by the browser play with mistakes and by the law of the line:** next to bà lang, the press that takes an extra bunch out goes to the basket first (`takeAct` in `src/core/session.js`), because the basket was off the screen of the phone. "Đây là luống ngải cứu." comes when the bed is near the hero (`nameBed`). On a long way Gióng is never in the way of Nghé (`passes`): his horse pushed her off the road, and she stopped five times on one way. The line of the place in front ("Núi Sóc ở phía trước rồi!") comes when the place is near.
- **The plays in the browser** take `--mistakes` now (`tools/era/play.mjs`): the mistakes of `tests/era-slips.js` at each work, with a finger.

## The days after the story (#205)

After the choice of a helper, the game had no mark, no person, and no goal but "Luyện tập với thầy giáo.". Now the days go on (`src/core/daywork.js`, `data/world/daywork.json`). Nothing here is a new work: a job of a day is a work that the game has already.

1. **The first job comes at once.** The chosen helper says yes, walks to the work, and says one new thing ("Hôm nay chú làm hàng cọc dài hơn, để bắt nhiều cá hơn."). The job is the trial of the helper again. Its numbers come from the list `again` of its level (`data/trials.json`), or from the range of the level. The child knows the things of the work, so the talk starts at the line of the work (`from`).
2. **A gift that shows.** At the end of the first job, the helper gives a thing: a box of rods, a fish trap, a pot of herbs, or a bamboo bench by the house of bà, or a hammer on the belt.
3. **A new day.** In the morning, bà says who needs the child, with the faces. When the child is far from bà, the voice of the game says it. A day has two jobs, and three from grade 2: the chosen helper, one other person or game of the village, and one person of Xóm Ruộng. The learner chooses: the job of the skill that the child knows least comes first. A job of the village rests for five days and a job of Xóm Ruộng for two days, so no two days of five are the same. A set of Xóm Ruộng is two rounds when it is a job of the day (#209: with three, the same press came up to 52 times in one job).
4. **The goal names the person** ("Giúp chú đánh cá ở bờ sông."). `goalOfNow` gives the goal of the story, and after the story the goal of the day, in the same form. So the goal bar, the stars, the map, and the rest at night are the same as in the story.
5. **The end of the day.** When all jobs are done, bà cooks: the pot stands by the house, the goal is "Về nhà ăn cơm với bà.", the light goes to dusk, and the child sleeps. A child who sleeps before that gets a new day too.
6. **The check** (`tests/era-days-*.test.js`): a test child plays five days after the story at K and at grades 1 to 5. Each day has its jobs, each job comes to its end, and no two days are the same.
7. **A skill that is due** (#226): when the child knew the skill of a job, and the time to do it again has come (`src/core/review.js`), this job comes before the others. A child who comes back after a week or more hears where the story was, and gets new jobs when none of the old ones is done (`tests/back226.test.js`).
7. **The practice is a choice** (`src/ui/modals.js`). Up to grade 2 it shows four big pictures with no words, and the voice says each one. From grade 3 it shows six pictures with names. The questions are the set of the last test of the grade, each with its picture, four in a round. After a second wrong answer, the voice asks the child to look at the picture of the same sum. The help never shows another sum.
8. **The mark of the reading** is a small speaker and a small move, the same in each talk, practice, and test. It is not a light, because a child took the light for the right answer.

## The fast hands (#206)

One law: the child shows the idea one time, and then one press does one whole group. A boy of grade 3 knew that forty rods are five bundles of eight, and then put forty rods on the mat, one press each.

- **The rule:** `groupOf` in `src/core/world/systems/work.js` gives the group that the hands can do now, or null. The big button and the press use this one rule. It never reads the number that the child must find: one bundle, one round, or one dose too many still shows in the world.
- **The teacher, K to grade 3:** the first bundle is rod by rod, and the child ties it. Then a press brings the rods of a whole bundle and ties them, and the teacher says the sum ("Mười sáu que."). At grade 3 each bundle still takes a band that the child brought. The child ties each bundle; no bundle ties itself.
- **The teacher, grade 4:** the child puts the first round of bundles on the desks. Then a press gives one bundle to each desk, and later one rod to each desk ("Mỗi bàn mười ba que."). The rest, which is not enough for a round, goes to the box in one handful.
- **The teacher, grade 5:** the first ten bundles are one by one. Then a press makes a whole big bundle.
- **The share of the rice:** the child deals the first round. When the mats are equal, a press puts one sack on each mat ("Mỗi chiếu hai bao."). When the pile has fewer sacks than mats, the button takes one sack again: that is the question of the rest. A sack in the hands goes to the mat with the fewest; a tap on another mat still chooses that mat.
- **Bà lang, grades 3 and 4:** with one whole dose in the basket, a press brings one dose more. A tap on a bed still takes one bunch.
- **The next thing of the heap is not a way back** (#209). A child who taps the next rod and presses wants the next rod. So one press takes a rod and puts it on the mat also when the mat is a short walk away, and a tap on the next rod during that walk does not send the first one back. At a heap where the child chooses the place (the stakes), a tap on the heap puts the thing back one time, and the next press goes on to the place. After "Con lấy một sợi dây ở rổ kia đã" (grade 3) the button is a band, and not one more rod. `tests/quick209.test.js` keeps it.
- **A job is all its rounds (#209).** The law of the presses (`tests/presses.js`) counted each round of a job alone, so the traps (40 presses) and the ducks (up to 52) passed it. Now the rounds of a job together take at most 40 presses. The drum is not in this law: at each beat the child decides.
- **The heap of seedlings is off the dike (#209).** The heap lay in the row of the edges of the plots. At a wide plot, a finger on the edge took a bundle of the heap, and the bundles went to another plot, so the job had no end. The heap lies on the grass beside the seedbed now, where the child sees it. The bundles follow the law of the hands: after the first bundle at a plot, one press takes a bundle of the same size and puts it there. At a new plot the child starts by hand, because the child chooses the plot. `tests/plot209.test.js` keeps this, and `tests/era-days-seed.test.js` plays the five days with other numbers.
- **A person goes home after each scene (#209).** A scene borrows a person with `borrow(e, scene, spot)`, and gives the person back with `giveBack(e, scene)` (`src/core/world/systems/schedule.js`). Two scenes can hold a person at the same time: the last place counts, and the own place comes back when no scene is left. Before, the second scene kept the place of the first one as the home, and bà lang then lived so far from her basket that no press gave it to her. The whole play (`tests/era.js`) checks the own place of each person at each turn.
- **The same carry again:** after the first pick and put to the table or the box of the teacher, one press does both. The hole of the cart keeps two presses: it needs few stones, and a child who taps the hole by habit must not take a stone back.
- **After a mistake at the desks:** a handful goes to the desks with the fewest rods. The desk of the child's tap gets the first rod.
- **A fast child:** a bundle of one press is no new try for the learner, but the teacher sees how fast it came. Three fast right bundles in a row still bring a bigger task the next time.
- **The numbers:** at most 25 presses for each work, and at most 10 times the same act on the same kind of thing in a row (`PRESS_MOST` and `ROW_MOST` in `src/core/world/trials.js`). A raid is not in the law, because each count there is a new question.
- **The button:** the thing is the big picture, and the act is small in the corner.
- **Tests:** `tests/hands206.test.js`; the plays of the era and of the days count each work at each grade (`tests/presses.js`).

## One sign for the story, and the end of the day (#207)

- **The star is only for the story.** One star shows where the story goes on. A side thing (a riddle, the work of Xóm Ruộng, a small event) has a small round sign with the face of its person or its picture: no star, no arrow, and no light. Where the star stands, no side sign stands.
- **No bed in a work.** While the hero holds a thing, or is at an open work, the big button is never the sleep. A thing in the hands goes down first. In a work of a person, the light of the evening waits: from 16:30 for a work of the day, and after the first press for a work that starts later (`atEvening` in `src/core/session.js`). A child who only waits does not hold the light.
- **The share of the rice:** the hero walks to the side of the pile that looks to the mats, and then the lines come. So the pile and all the mats are in the view.
- **Nghé comes over the river.** A tap on Nghé on the other bank calls her. She walks to the bank, swims, and comes to the hero (`src/core/world/systems/follow.js`). When the hero walks on without her, she comes by herself too.
- **A card waits.** The card of a new picture of the notebook comes when no work is open and the hands are empty. A tap closes it. The small button on it opens the notebook.
- **Tests:** `tests/night207.test.js`, `tests/era-signs.test.js`, and the law of the signs in `tests/era-whole.js`.

## Each thing that looks like a button does something (#208)

- **What a line names, a finger can touch.** While a line is open, a tap on a thing that this line or a line before it names closes the line (`touches` in `src/core/session.js`). On the last line, the act of that thing starts at once. On a line before it, the next line shows, and the act comes at the end of the talk, so that the child still hears the work. The line that asks for a touch is the last line of its talk.
- **The answer sheet of a test:** after an answer, the right answer stands big in the place of the keys, with its picture and one arrow. The box of the answer and the portrait of the messenger read the question again. While the box is empty, the keys "delete" and "ready" look pale.
- **The five faces** of the helpers say who the person is and what he or she does.
- **The animals answer.** The dog of the ferry, the ducks, and Nghé make their sound at a tap. After two taps, a heart shows. The tap is still a tap on the work.
- **The jump on Nghé** is a real jump: she hops with the hero on her back, and the land stays the same.
- **The checks:** `node tools/robot/buttons.mjs` presses each button of each screen in the browser and lists the ones that do nothing; `tests/touch208.test.js` and the law of the touches in `tests/era-whole.js` touch each thing that a line names in a whole era.

## The small things after #203 (#209)

- **The bar of the smith lies in the fire.** A small hearth stands behind the anvil. The bar turns red in the hearth. After the water, it lies on the anvil. A bent bar shows on the anvil, and then goes back into the fire. A hero between the bar and the camera steps aside.
- **The woodcutter** says which part is too long or too short, with a chalk line at the right place. The wrong piece stays next to it.
- **The messenger** and the people of his talk each take one place on open ground in front of the hall: not in the stairs, not in another person, not in front of a person who speaks. Bà comes near for her line (`gatherSpot` and `comeToTalk` in `src/core/session.js`).
- **The yellow band:** the morning after the title, each person of the village says one line about it, one time.
- **The test waits for the voice** before the next question (`whenQuiet`).
- **Nobody stands in front of the work, from each side.** The child can turn the view in a work. While the hero stands still, the person of the open work and Nghé leave the line between the camera and the things of the work (`stepClearWork` in `src/core/session.js`). The person steps to the nearest free spot. Nghé walks to hers and waits there, so that the follow does not bring her back. Bà lang stays near her basket (`CLEAR_GIVE`), because the child gives it to her: a step aside never takes her out of the reach of the give. A person beside the hero steps away from the hero. After "Giỏ đủ rồi", the big button is the give, also from the far side of the basket. `tests/turned209.test.js` looks at the five trials from the four sides, at K and at grades 1 to 5. The works of the legend with no trial of a person have their people in `TASK_PEOPLE`: the smith at the iron horse, and the mother and Gióng at the bowls and the pot.
- **A press walks when the act needs it.** When the act of the button is of the thing that the child tapped, and it still needs a walk, the hero walks to the stand point itself (`goTo` in `src/core/session.js`). Before, the hero could stand "near enough" and only turn, and at bà lang no press took a bunch out in one of the four views.
- **A second tap on a person answers.** When the hero is beside the person already, a tap on the person or on the star makes the big button glow (`meetPerson` in `src/core/session.js`): the next step is a press.
- **The plot that fits (Xóm Ruộng).** The seedlings lie at the edge, and the child looks for the plot of them. The planter says so (`plant.choose.ask`, and `plant.divide.ask` for the row stakes). The view shows all the stakes of the plots. A finger on a stake, or in a plot, chooses the whole plot. The big button offers a plot only when the child stands at it, or after a tap on it. When the plots are out of the view, the star shows the way (`farPlot` in `src/core/session.js`). When a round starts while the child is far from it, the view frames the plots at the moment when the child comes (`showWork` in `src/core/mentoring.js`). When there are too many rows, the child takes a stake out of the rows, and the next press puts it on the spare stakes. After a tap on the rows, the press puts it back in the rows. `tests/plot209.test.js` keeps this.
- **The diary hears a late answer.** The hero starts one step after a tap, and the hands act some steps later. The diary now waits for that, and for a line of the voice, before it writes that a tap changed nothing. A long play in the browser found this: 290 of 784 touches stood there as "nothing", and most of them had an answer.

## The signs are always true (#210)

A child at grade 2 followed each red circle at the bridge, and each circle marked a plank that did not fit. The robots of the tests pressed only what the big button offered, so no test found it.

- **The robot of the signs** (`tools/robot/signs.mjs`, `tests/signs210.test.js`): a child who touches the thing in the red circle first, and then presses the big button. Its laws: no circle marks a thing that failed at this place; a circle and the button are for the same thing; a child who only follows the signs ends each work. It plays the bridge, the ferry, the pots, the cart, the ducks, the flood, lò cò, the rope, the traps, the planting, the drum, and each trial, at K to grade 5: `node tools/robot/signs.mjs [--works bridge,ferry] [--grades 0,1,2] [--log]`.
- **One rule for the next plank** (`nextPlank` in `src/core/world/zones.js`): after a plank that does not go, the red circle, the voice, and the big button take the same plank: a length that the child did not try at this place, and a plank after which the pile can still fill the gap. With no such plank, the last plank comes off (from grade 2 only; at K and grade 1 the pile also has planks of one and two).
- **Gold and the count are only for a row that fits.** A plank that is too long shows its part over the bank in red at once, the voice says "Tấm này dài quá. Chỗ trống còn dài ba.", and the plank goes back to the pile.
- **Each length has its own color of wood** (`PLANK_TONES` in `src/world/parts.js`), and the empty part of the gap has the same bands as the planks. The picture on the big button shows the plank with its bands.
- **One work at a time.** The bridge is closed while the fisher has an open work. No talk starts by itself while a work is open or while a thing is in the hands (`quietHands`).
- **The guess.** A touch on a row of the guess works during the talk and with a thing in the hands. The fisher answers "Cháu đoán bốn tấm nhé." and says the guess and the count at the end.
- **The way of a work** (`src/core/guide.js`): after two tries that did not fit (`GUIDE_FAILS`), or 12 presses that bring nothing new (`GUIDE_PRESSES`, #215), the red circle marks the next right thing, and the big button does the same act. Before that no sign says a number that the child must find (#63). At the forge an early press then waits for the red; the drum, the rope, and the knife of the staffs wait for the right moment in the same way.
- **A name is no red circle.** The stakes of the word "khe" bob while the fisher says it; they have no circle, because they are nothing to touch then.
- **The market.** For more than six bowls, the pile of the child has trays of five and loose bowls (`barterTask` in `src/core/world/days.js`), so a trade of twelve bowls has no more than 25 presses. The seller gives back bowls that are too many, never a tray that is larger than the extra.
- **A press on the new planks goes on over the bridge**, and never back to the bank.

## No dead touch (#211)

A child touched things from the boat, from the stones of the ford, and from the back of Nghé, and the hero did not move, or the button offered something else.

- **From each place a walk starts.** In the boat or in the water, the hero first jumps to the nearest ground with a route, also on Nghé, and then does what the child touched (`stepOut` in `src/core/session.js`). Nghé never rests in the boat or in deep water.
- **The touched thing decides.** During a walk, the button shows the act at the end of the walk, not the ride. When the button shows the ride, one press always gets on. On Nghé beside a touched thing of a work, one press gets off and does the act. Beside two people, the talk is with the person that the child touched.
- **The box of the teacher is one target**, like a desk. A touch on it with empty hands takes the rods out, one for each desk when one more round is possible.
- **The planks of the bridge lie on the bank.** The small planks of K and grade 1 lie in the first row, away from the river.
- **The law of the touch** (`tools/robot/touch.mjs`): the robot plays each work with the signs, stops at the touches of the play, puts the hero at each strange place (the boat, the stones, the shallow water, the stairs, the sand, the rock, the dike, the bridge, between two people; on foot and on Nghé), and touches the thing. The walk must end at the thing, with its act on the button. A touch on each face must end with a talk with that person: `node tools/robot/touch.mjs [--works bridge] [--grades 0,1] [--faces]`.

## The dinner, and two faces in each talk (#213)

- The day ends in one scene (`dinnerScene` in `src/core/legend.js`, `supper` in `src/core/session.js`). It has two parts: the meal (8.4 s) and the sleep (7 s). A press ends the meal, and one more press ends the sleep. The clock goes from the evening to the morning in the scene, so there is no cut and no new load of the place.
- The view shows the mat with the lamp, bà and the child on two sides, and Nghé behind the child. The lamp gives a warm light (`light` of the scene). In the night the stars turn (`stars`), bà moves her fan, and the rooster calls.
- The food comes from the work of the day (`meals` in `data/world/daywork.json`, `mealOf` in `src/core/daywork.js`): fish from the fisher, the traps, or the trap in the yard; eggs from the ferry and the ducks; greens from the healer. Rice is always there. Bà names one thing. After a day with the teacher, the smith, or the woodcutter, the gift of that person stands beside the mat.
- The gifts in the yard answer a touch (`giftDo`): the trap has a fish each day, the box opens and shows ten rods, the anvil rings, the pot of perilla smells good, and the hero sits on the bench. A touch on the pot of bà in the evening starts the dinner.
- In the morning bà speaks first. No person greets the child before her line. The name of the place shows only when the child comes from another place.
- A day has the chosen helper on each second day, and never a job of the day before (`planDay`).
- Each talk shows two faces (`src/core/faces.js`). When the hero and the person share more than 8 % of one of them on the screen, the hero takes a short step (0.45 s at most) to a free place beside the person. Then both look at each other and 35° to the camera. `tests/faces213.test.js` checks each person of the village and of Xóm Ruộng from eight sides.

## The small things and the answers (#214)

- **A line that says "xem" has something to see.** The smith shows the quench on his own piece on the first day only. On a later day he says "Cháu nhớ không? Sắt đỏ thì nhúng ngay." (`again` in `data/world/mentors.json`). `tests/small214.test.js` plays each helper on the first day and on a later day, and looks for a change on the screen after each such line.
- **The teacher at grade 3** asks for the first bundle only: "Bó đầu tiên: năm que." When the child ties it, he says how many bundles he needs (`scholar.bundles`).
- **The person of a small event** stays while the work is open, also after dark. For a heap with two sizes, the person says both numbers (`show.sizes`: "Chồng này hai hòn, chồng kia năm hòn."), and the first press after the talk takes the first thing.
- **A small event at the place of rest** (answer 145): the button is the sleep there. A touch on the person, on the thing, or on the ground beside them goes there and opens the event (`eventAtRest` in `src/core/session.js`).
- **One new thing with the chosen helper** (answer 139, `fresh` in `data/world/daywork.json`): a new pupil, a person who is ill, a hoe on the wall, a basket of crabs, a ladder. The helper says it at the start. The thing stands beside the work, and it answers a touch with one line. Each helper has three, and they come in turn.
- **The bar of the iron horse** (answer 147) turns red in the hearth, goes to the anvil, gets three blows of two smiths, and waits for the water. Without a dip it goes back into the hearth.
- **A third round in Xóm Ruộng** (answer 148): a job of the day has two rounds. The person then says that the child can ask for more, and each talk after that gives one more round. `tests/rounds214.test.js` counts at most 25 presses in each round. In a trough with five scoops too many the pour stops, and the ducks eat.
- **A new card of the notebook** (`src/core/printcard.js`) stays on the screen for two seconds while the voice says it.
- **The baby thuồng luồng** comes to another post for each rice ball (`roam` in `data/raids.json`), from the first post to the last. **Nghé** never stands in a thing that the hero cannot walk through (`src/core/world/systems/follow.js`).

## The button never knows the number (#215)

A child who only pressed the big button was right at the first try in five works. The button took the plank that fits and stopped at the right count, so the game wrote "the child can do this" for a child who chose nothing.

- **The masher** (`tools/robot/masher.mjs`, `tests/masher215.test.js`): a child who presses the big button and touches nothing. It plays all 19 works at K to grade 5 with six seeds: `node tools/robot/masher.mjs [--works bridge,ferry] [--grades 0,1] [--seeds 1,2] [--log]`. The law: in a work with a number or a choice, it is right at the first try in at most one of six plays, and it still comes to the end of each work, because the help brings it there. Each new work must keep this law.
- **The button offers a kind, and the child chooses which one.** With no touch, a press takes the nearest thing (a plank, a tray, a duck, a sack), whatever its size. The button does not stop at the right count. "Enough" is a decision of the child: a touch on the bridge, or a touch on the person. The voice tells this one time.
- **Help is help.** After two tries that did not fit (`GUIDE_FAILS`), or twelve presses that bring nothing new to the place (`GUIDE_PRESSES`), the red circle, the voice, and the big button show the way (`guideOn` in `src/core/session.js`, `src/core/guide.js`). From that moment the event of the skill has `first: false` and a level of help (`GUIDE_HINT`). The parent area reads this.
- **The river keeps its secret.** The traveler says the rules, and after each crossing only what is on each side (`sayBanks` in `src/core/puzzles.js`). When a pair is alone, the child sees the chase. The next move comes after two tries that did not fit (a bad pair, or a trip that brings all things back), or after a wave of the hand.
- **The child chooses the plank that goes back** (answer 150). The fisher says only how long the empty part is. The other planks close up.

## The first ten minutes (#216)

- **No figure stands inside another one in a talk.** `makeRoom` in `src/core/session.js` looks at all persons and at Nghé near the talk (`FACES.room`). The two faces of the talk stay. Each other figure that is inside one of them, or hides more than a small part of one, goes to the nearest free place (`spaceFor` in `src/core/faces.js`). The persons of a gathering stay in the gathering, and in a raid only Nghé moves. A line of the narrator in a talk is about the person of the talk, so this person is in view too. Bé Gióng, who lies on the mat, keeps the face to the child at the screen. `tests/apart216.test.js` plays each scene of the stories and looks at each open box.
- **The last line of the elder** tells the child to touch a circle, and a touch on a circle ends the talk: the hero walks there at once.
- **At most two boxes before the first act.** The smith, the healer, the woodcutter, and the fisher say what they need, and then the child works. The other lines come during the work (`during` in `data/dialogue/village.json`): `put` (after the second thing), `hold` (the child holds a thing), or `skill` (after a result). A line that the child does not need any more does not come.
- **The card of a new print** is small. It takes a place that is not on the hero, the speaker, the box, or the small map (`cardSpot` in `src/core/printcard.js`). After two seconds it slides into the button of the notebook.
- **Small joys of the first minutes:** a touch on a chicken, on the red flower of the banana plant, or on the big fish that jumps gives a sound and a small motion (`joy` in `src/world/hit.js`). On Nghé, the jump gives a small hop on land.

## The small things (#217)

- **A full mat** (`matTen` in `src/core/session.js`): with ten rods, or ten bundles, on the mat, the button ties them at the mat, and the teacher speaks. The tie of the button is help (`first: false`).
- **The desk of the share**: the button puts the thing on the desk beside the hero (`DESK_BESIDE`). When fewer bundles than desks are left, the teacher asks the child to open one on the mat (`scholar.open`).
- **A walk to a person** never takes a thing of another work, and a thing that leaves its work goes back to its pile (the command `stow`, `LEFT_WORK`).
- **A new screen** empties the queue of the voice at its start and at its end (`hushVoice`, `registerModal`). The lines of the new prints stay.
- **The numbers of the school** (`src/core/numberstyle.js`, `settings.numbers`): 1,5 and 6 : 2, or 1.5 and 6 ÷ 2. The voice always reads the line of the language.
- **The bridge from grade 3**: the fisher counts by the planks (`BY_PLANKS`), and the deck of the child keeps the colors of the planks (`deck-N-planks`).
- **The hand** is never a guess: a finger on the body of a person is a touch on the person, and the place of the wave button keeps the finger for a moment after the button goes.
- **The fish traps**: the camera shows the traps, and the fisher says the fish until now after each trap.
- **The cart** rolls out of the hole and away (`rollAway`), and the man waves.
- **The dinner**: a press ends the line; the bowl gets empty first (`whole` in `src/core/legend.js`). A sleeper has closed eyes (`asleep`).
- **The bamboo**: a hero who comes to the stem goes to the side away from the camera. After a cut off the middle a hand goes along the bamboo from the old chalk toward the long piece.
- **The good word first**: "Đủ hàng rồi!", and then a remark about a stake too many.
- **The children of the games**: beside them the talk wins over the ride, and Nghé waits outside their group.
- **The third round** of a job in Xóm Ruộng is the last one of the day (`days.more`, `days.enough`).

## The ground for the second story (#218)

- **A work lives in its own folder** (`src/works/<id>/`: `rules.js`, `data.js`, `view.js`, `index.js`), and not in `src/core/session.js`. `src/works/index.js` tells the interface in its comment: arrive, open, active, act (the button), targets and touch (the finger), commit, event, help, tick, view, end, save, load. The session has one list of works and does not name a work. The cart is the first one; the older works stay where they are.
- **The things of Tết** (`src/world/tetthings.js`): a leaf (lá dong), a string (lạt), the sack and the bowls, the open frame with its leaves, the cake with its strings, the long bánh tét, the pot with its fire, the torch with notches, a piece of a cake from the side, and the white round cake. Each has a key with its numbers (`tetKey`, `pieceKey`), so a work can ask for any size. They are on `docs/reference/figures.html`.
- **A light of a work**: a thing with `lamp: { y, size }` lights the night around it (`src/ui/village.js`).
- **The skills of the second story** (`chapter: 3` in `data/skills.json`): sort in rows, picture graph, put shapes together, equal shares, rows and columns, perimeter, volume, the hour, time that goes by, common multiples, and a fraction as a division. A child shows them with the hands. No exam asks them until the exam of that story, and the notebook shows them only when the child met them. Three questions for each are ready in `data/questions/science.json`.
- **The order of the chapters**: the land of Thánh Gióng is chapter 2, and Văn Lang (the peace of the Hùng Kings) is chapter 3. A save knows its place by the name of the land, so an old save stays where it was.

## Gói bánh, the wrap of the cakes (#219)

- **The link**: `?practice=goi-banh`. The work is `src/works/goi-banh/`. Bà and the child sit at a mat in the yard of bà, in the village of Phù Đổng.
- **The mat** (`src/works/table.js`) is the shared part of the works where a child sits: the places on the mat as the child sees them, the things that fly in an arc, the hand of the child (see below), the help after two tries that do not fit, and the light at night. A turn of the view turns the mat, so no person hides it. No animal and no other person walks over the mat. A push of the stick stands up, and the things stay; a press beside the mat, or a touch on one of its things, goes on.
- **One cake**: the find of the grade, five layers (gạo, đậu, thịt, đậu, gạo), two strings along, two across, and one pull. There are two cakes with other numbers. On the button alone, a child who finds each thing at once has 18 presses at K, and at grades 2 to 5, and 24 at grade 1.
- **The find of each grade**, before the first leaf: K: which frame is a square. Grade 1: leaves that cover the frame. A leaf goes to the first free place where it fits, and a leaf with no place stays on the mat. Each cover with no gap is right (#227): two large leaves, two triangles, four small ones, or a large one and two small ones. Grade 2: the tray with the rows and the squares of the frame. Grade 3: how many squares of leaf cover the bottom. Grade 4: the string that goes once around the cake, with two marks for the knot (after the layers, because it goes around the cake). Grade 5: the tray of rice blocks that fills the frame.
- **The world shows what does not fit**: the long frame does not close and rice runs out; a tray leaves a row open, or hangs over the side; blocks stand over the rim; a string ends before the knot, and red points show the part that is missing. Bà puts it back, and the child tries again. After two such tries bà points at the right one, and the red circle marks it. Then it is no first try.
- **Bà shows it** at both cakes on her own small frame beside the child. It is open at the side of the child, so that one sees each layer.
- **The look of a cake** stays: neat, or leaning to the side of the pull, when the child leaves it so (`profile.tet`, #232). Bà likes the two.
- **The lines** follow docs/BANHCHUNG.md. Bà asks a real question where the act of the child is the answer ("Khay lá nào vừa khít cái khung?", #230); the other lines ask the child to choose.

## The hand decides at a mat (#227)

One rule for all works where a child sits (`src/works/table.js`):

- **A touch chooses**, and one sees and hears it at once: the thing makes a small hop, a pale ring lies around it, and bà says its name ("Đậu xanh.").
- **A second touch does it**, and the big button, a touch on the place of the thing, and a finger that pulls the thing there do it too. A pull that ends more than half of the way to the place is enough. "Kéo một cái": a pull from the cake in any direction is enough.
- **A pull is never a walk** (`matFinger` in `src/world/hit.js`): while the child sits, only the drawn round stick makes the child stand up. Beside it, in the lower left part of the screen, a pull does nothing.
- **"Này" is in the picture**: `tell` says a line and puts the red circle on its thing for a moment, and the circle of a help is always on a thing or on a mark at the place (`marks`).
- **The robots of the hand** (`tools/robot/hand.mjs`, `tests/hand227.test.js`): a child who knows the answer plays each work with the button, with a second touch, with a touch on the place, and with pulls; it is right at the first try and never stands up. With `--wrong 2` it does each part wrong two times first, and each line that points must have its circle. A new work says in `hand()` what a child who knows does now.

## The picture is the judge (#231)

- **A thing lies where the child let it go.** `letGo` in `src/works/table.js` sends a thing back only when nothing took it. Five grains lay on the mat while the work had them in their rows, and each robot said "done", because each robot read only the state.
- **The eye** (`tools/robot/picture.mjs`) compares the picture with the state while a robot plays. Each work says in its state where its things lie (`lies`) and what is not there any more (`gone`). A thing that is 0.3 half blocks or more from its place for 1.5 seconds is a fault. `playHand` has the eye in each play (`picture` in its result).
- **The finger** (`fingerPull` in `tools/robot/taps.mjs`) pulls on the screen, as a child does, and it can go up 20 pixels beside its target in each direction (`off`). `tests/true231.test.js` plays each work with it.
- **What takes a thing is what one sees.** A work names its takers (`takers`), and `dropOver` in `src/world/hit.js` looks at the drawn body under the finger: the whole pot with its steam, and a person from the head to the feet. The body in front is first.
- **The angle of the camera** is one number (`LOW` in `table.js`, from `VIEW` in `src/world/view.js`): a place one half block over the mat is two half blocks lower on the mat. The old number was 1.7, so the string lay 8 to 13 pixels beside the finger.

## Nothing chooses for the child (#232)

- **A part of a work says what there is to choose.** `choices()` are the things, and `question` is the short line that asks for one. Before a choice nothing has a ring or a light, and the button is the bubble of speech (`ask` in `src/works/table.js`). A press then asks again, all the things hop one after the other, and nothing is done.
- **The help** (`help()`) comes after three presses with no choice (two at K) or after two wrong tries. The pale hand and the circle show the right thing, and then the touch and the button both do it. It is no find of the child.
- **`one`**: there is only one thing to do. It glows with no circle (`glows()`), and the first touch or the first press does it.
- **`now()`**: the child chose a piece or a grain before, and the button gives one more of the same.
- **No trick finds the right thing.** `trays` in `src/works/goi-banh/rules.js` gives the right thing a random rank in size and a random place. For the leaves of grade 1, `leavesOf` takes only heaps in which at most one simple rule ("always the largest") covers the frame. `tests/choose232.test.js` tries the simple rules over 300 seeds for each work and grade.
- **The cake leans from the pull** (`tight(side)` in `src/works/goi-banh/index.js`): to the left, to the right, or not at all. A pull to the other side or a touch makes it straight, and the button keeps it. A wrong layer leaves no mark.
- **Only the round stick stands the child up.** At a mat each other touch with no work makes a small sign (`touchSign` in `src/core/session.js`).
- **A box that closes keeps its place** for 0.8 seconds, with the place of its buttons (`leave` in `src/ui/dialogue.js`), so the next touch on the arrow does not go to the world.

## The view at a mat (#228)

- **The frame** (`matFrame` in `src/world/view.js`): while the child sits, the camera shows only the points that the work names (`VIEW` in its `data.js`), as near as they fit. The work takes at least 60 % of the short side of a phone and of a tablet.
- **Nothing stands in front** (`beforeMat` in `src/world/fade.js`): each building that is nearer to the camera than the mat goes away fully, and so does each thing that covers a thing of the mat or a person.
- **The bubble** of a line takes a free place: not on a person and not on a thing of the work (`matBoxes` in `src/ui/village.js`).
- **Dry**: no rain falls in the days of Tết and at a mat (`dry` in `src/core/world/systems/sky.js`).
- **The hours go only forward.** The first picture of K is the pot at three in the afternoon, so the guests of K come before it (the fourth hour in `data/world/tet.json`).
- **Tools.** `tests/look228.test.js` plays four evenings, each from another side of the view, and looks at the picture at each line and in each second.

## Nồi bánh, the night by the pot (#220)

- **The link**: `?practice=noi-banh`. The work is `src/works/noi-banh/`, at the same mat in the yard of bà. One night is 60 to 90 seconds of play.
- **The start**: four presses put four cakes in the pot (the cakes that the child wrapped, when there are some), and one press lights the fire.
- **The torch** lies on two forks in front of the pot and burns from the left to the right, one notch in one hour. The child ties a red string at a notch, and a press lets the time run to it, with the stars. With no mark the button makes no check: bà asks again, and after some presses the help comes (#227).
- **The need of each grade**: K: four pictures (the sun is high, the sun goes down, the sky is full of stars, the rooster crows), and the words of bà are the words of the pictures. Grade 1: the hour of the next water, two to four hours from the flame. Grade 2: all the hours of a torch, each two and each three hours. Grade 3: an hour of the evening, an hour after midnight, and ten hours from six in the evening. Grade 4: the first time that wood and water come together. Grade 5: an hour and a half, or two and a half, some times.
- **The world answers**: at the right mark the pot sings, and bà adds water. At an early mark the water is still high, and bà says what is missing. At a late mark the water is under the red line, the steam is thin, and the pot hisses; bà adds water, and no cake is lost. After each of the two a new torch comes with the flame at its start, and bà asks for the same time again, so that "count from the flame" is always true (#231); the hours of the world only go on. The water goes down inside the pot with each hour.
- **Between two needs** one small thing happens: the fisher sits down with wood, an owl calls, bà tells of her mother, or Nghé lies down beside the child. Two in a night, and none of the last night (`profile.tet`). Each night a star falls before the second one, and bà says why there is no moon (#228).
- **The sleep**: after the first need a mat lies beside the child. A touch on it and a press: the child sleeps, bà keeps the fire, and the morning comes.
- **The sky** of a work (`sky` in `src/works/index.js`) gives the stars and the star that falls. There is no moon: it is the last night of the moon year (#228). The hour of the game goes with the torch and comes back after the night.

## Cắt bánh, the cut with strings (#221)

- **The link**: `?practice=cat-banh`. The work is `src/works/cat-banh/`, at the same mat in the yard of bà. The child opens the leaves with one press. A child who is right needs 7 to 20 touches.
- **The strings** (#236): nothing turns. A touch at a side of the cake lays the string that starts at the nearest notch there and goes straight over. A touch at a corner lays the one to the corner across. A touch on the end of a string takes it up. In the middle the cake only hops, and after three such touches (two at K) the help comes. With no string on the cake the button lays nothing, and bà says where to touch. A pull of a finger from one side to another lays a string at once, and a pull from its end moves this end. A pull off the cake takes it away. While the finger pulls, a pale string shows where the string will lie (#231). The button cuts when strings lie; where the help shows its pale string, the button lays this one first. `touchAt` and `pullLine` in `rules.js` decide what a finger means.
- **The cut**: `rules.js` cuts the true shape of the cake along each string and measures the area of each piece. The world hands out the pieces, one by one, to the bowls, and it looks for the most equal way. It is fair when each person has the same area; the shapes can be different.
- **The need of each grade**: K: one string for bà and the child, and then for two guests. Grade 1: two persons, and then four. Grade 2: three, four, and four in another way (a square and a triangle are both one fourth). Grade 3: eight pieces, one for bà and some for the fisher, and the voice says the part after the act. Grade 4: eight pieces, and a leaf with the form of the portion of bà: two of eight are one of four, and four of eight are one half. When the leaf is full, she holds out both hands and asks for it, and the pieces go to her as one thing (#231). Grade 5: three cakes for four persons, and then for eight; the child does one cake, and bà does the other two in the same way, in view. A cake that the child changes goes its own way.
- **The world answers**: with parts that are not the same, the small piece lies on the large one for a moment ("Miếng này to hơn miếng kia"), and the next cake is there at once. With too few pieces a bowl stays empty, and the person holds it out. With too many a piece is left, and Nghé looks at it. When fair bowls have pieces of different forms, two bowls put their pieces on two leaves, and both make the same block (#231). Nobody says "wrong".
- **The guests**: a person who is far away comes as a guest of the mat and goes at the end. Bà sits behind the cake, and no person sits in front of a face.

## Tết in the yard of bà (#223)

The three works of the cakes are one line now: the wrap in the afternoon, the pot at night, and the cut in the morning. The code is in `src/works/tet/`, the dates and the rule of the invitation are in `data/world/tet.json` and `src/core/tet.js`.

- **The way in.** Bà asks in the morning (`offerOf`), the pot on the title screen goes there with one touch, and the link is `?practice=tet`. The child comes back to the place of before.
- **One work opens the others.** The interface of the works (`src/works/index.js`) lets a work open another one (`open`), and `after(id)` says that this one is done. So the wrap, the pot, and the cut do not know that they are parts of an evening, and their practice links stay as they are.
- **The save** is `profile.tet.tet`: `{ part, sets, last, done, day, call }`. `part` is the part that waits (0 to 3). The cakes of the child are in `profile.tet['goi-banh']`, so they hang in the row, go in the pot, and lie on the leaf with their own look.
- **The guests.** In the evening the fisher brings wood and bà lang brings leaves. In the morning the five helpers, chị Hến, and two children of the lò cò come, each with a small thing. A touch or a press greets one of them. They sit in three rows with gaps, and `tests/tet223.test.js` checks that no face is behind another person.
- **The last cake.** Only a touch says for whom it is. The picture goes into the notebook with that person and the cake (`holder` in `data/notebook.json`).
- **The parents** see one card after the morning, and the same two lines on the page of the week.
- **Tools.** `node --test tests/tet223.test.js` plays the evening at K, grade 2, and grade 4.
- **The guests stay** (#229). Each guest who comes in the morning stays to the end: they eat at the cut, sit or stand in the yard, and play in the free play. Each gift lies in the yard at its place, and a touch says what it is for. `holds(id)` of a work says which persons are its persons, so that two works do not pull one person.
- **The free play** (#229) comes after the last cake: the child goes to the children of the lò cò, rides Nghé, touches the gifts, or wraps again. The view stays on the yard while the child is near it (`frames()` of a work).
- **The parents** get a flag beside the lock and one card behind the lock (#229). The child hears "Tối nay cháu khoe với bố mẹ nhé!".

## The small things of the evening (#230)

- **The place of an event** (`src/core/eventground.js`). The work of an event, its person, and its heap look for open and level ground near the spot: the heap is as high as the feet of its person, on the side of the view, with nothing in front of it, and each tray gets its height from the ground below it (`ys` of a heap zone). An event with no such ground takes the next spot. `tests/ground230.test.js` looks at all spots of all events.
- **A right work is the end** (`stepEnough` in `src/core/session.js`). When the helper says "Đủ rồi!", the person comes, looks, and the work is done, with no example after it.
- **A put far from the hole** puts the tray back on its heap (`awayFromHole`).
- **The hedge.** Each cell of a hedge that stops the hero has a bush or a bamboo beside it.
- **The pale ghost** was the smoke of a kitchen with its roof hidden. The smoke goes with its roof, and it is thin: when its puffs touched, they were one gray body with a head.
- **At a mat** the buttons for the jump and for the turn of the view go away.
- **What happened comes first.** A step of a mat that follows a result waits until the voice is at the end of the line (`after` in `src/works/table.js`).
- **A line of a place** (an event, a side work) ends when the child is more than 44 half blocks away (`placeLine`, `inEarshot` in `src/core/bubblevoice.js`).
- **The other language.** After three lines with the EN button in one visit, two big buttons ask for the language of the game, one time for each child (`src/core/langask.js`).

## The second story: the way to Lang Liêu (#224)

- **A story lives in its own folder** (`src/stories/<id>/`), as a work does. `src/stories/index.js` has the interface: `over`, `mend`, `people`, `places`, `quests`, `dialogues`, `mats`, `works`, and `create(ctx)`. The session asks the stories and knows none of their names. The story of Gióng is behind the same interface (`src/stories/giong/`), and its data stays where it was. The days of the village start when the first story is over.
- **The land** `van-lang` has two maps: `du-lau` (the landing, the field, the small house, and three rivers that meet) and `nghia-linh` (the hill with the hall of the king, and a path that turns up to it). `tools/maps/langlieu.py` makes them, with the real heights and the real rivers of `data/geo`. The land fades into the mist at its edges, as the first one.
- **The steps** (flags): `lang.drum` (the messenger, on the third morning of the days), `lang.king` (the word of the king), `lang.guest` (the evening at the mat), `lang.way` (the boat), `lang.house`, `lang.rice` (the chosen sack), `lang.home`.
- **The guest** (`guest.js`) is a work at the mat of bà with no score: the child gives water and a bowl to each person, and one bowl to Nghé. A story takes the evening with `supper(done)`.
- **The boat** (`src/core/voyage.js` and `src/ui/voyage.js`): a small boat goes along the river of the country map. It stops at an event until the voice is at the end of the line, and a touch goes on. The way home is open at each time, with the boatman at the landing. The save goes to the other land at once.
- **Chọn gạo** (`?practice=chon-gao`, `src/stories/lang-lieu/chon-gao/`), at the mat in front of the house:

| Grade | What the child does |
| --- | --- |
| K | Puts ten grains of each of two sacks in two rows (whole and broken), counts them, and chooses |
| 1 | The same with one row for each sack, and puts the grains that the longer row has more into a bowl |
| 2 | Three sacks side by side, and the difference of the longest and the shortest row |
| 3 to 5 | One grain in the row is five, ten, or twenty grains of the sack; from grade 4 also half a grain |

- **The world answers.** Lang Liêu makes a small cake from the chosen sack. The cake from a poor sack falls apart, nobody says "wrong", and the child chooses again. The button never chooses a sack.
- **Tools.** `node --test tests/lang-lieu.test.js` plays the story at grade 2 from the drum to the chosen sack and home again. `tools/robot/hand.mjs`, `signs.mjs`, and `touch.mjs` know the work `chon-gao`.

## The second story: the dream and the day of the offering (#225)

- **The steps** (flags): `lang.dream`, `lang.first`, `lang.wrap`, `lang.pot`, `lang.round`, `lang.monkeys`, `lang.carry`, `lang.hill`, `lang.choice` (in the land of the king), then `lang.back`, `lang.given`, `lang.seed`, and, for the morning of Tết (#235), `lang.eve`, `lang.night`, and `lang.end` (in the village).
- **The files** are in `src/stories/lang-lieu/`: `dream.js`, `first.js`, `pound.js`, `carry.js`, `offer.js`, `seed.js` (the bed of rice), and `tet.js` (the morning at home, #235). `host.js` has the people and the places at the mat for the works of part 1.
- **A work of part 1 has a host.** `goi-banh`, `noi-banh`, and `cat-banh` take `host` when they open: the person beside the child, the words of that person, the place, and the guests. The work itself is the same code. With Lang Liêu the need is one step harder than with bà (`harder` in `host.js`), and no higher than the grade of the child.
- **The test of the king** is four short looks at what the child can do: the grains, the leaves in the frame, the marks on the torch, and the cut for the whole hall. They are the works themselves with one round. A child who does not know gets the same help as before, so the test opens the door and does not close it.
- **The raid of the monkeys** is a raid with its own words (`lines` in `data/raids.json`): the ball is soft fruit, the shield is a flag of straw, and a monkey that comes through takes one handful of rice.
- **The day goes on beside the boat.** While the boat waits at the landing, the jobs of the day keep their stars (`beside` of a quest, `goalOfNow` in `src/core/daywork.js`).
- **The evening of Tết belongs to one story at a time.** Bà does not offer her own evening while the story has one (`tet()` of a story).
- **Good stops.** The save keeps each step, and the offering also keeps its part. A child can stop after the dream (the morning), after the pot (the morning), after the monkeys (the night), and after the choice.
- **Tools.** The tests `lang-tet*.test.js` play this half at each grade with taps, `robots225*.test.js` let the robots play it, and the scenes `lang-dream`, `lang-first`, `lang-pound`, `lang-monkeys`, `lang-carry`, `lang-offer`, `lang-seed`, and `lang-tet` start at each step.

## The boat of a story and the old works (#233)

- **A landing of its own.** The boat to Dữu Lâu, its bench, and its people stand at cell 70 to 76 of the river, more than ten cells from each work of the village. `tests/clear233.test.js` collects each place where a child works (the posts, the zones, the events, the raids, the ferry, the practices), and looks at each step of each later story: nothing of the story is there, and nothing covers it in the four turns of the view. A new story needs no new test.
- **The gap that is too wide** (`showGap` in `src/core/world/systems/work.js`). The fisherman walks to it first, and he says "Chỗ này còn rộng" when he is there. The frame of the gap blinks, and a red fish swims through it four times.
- **The right place.** `nearSlot` moves a post that is one half step beside the right place. `evenSlots` makes the gaps of the praised row equal. Both are in `src/core/world/trials.js`.
- **The signs of a work** (`why:<work>:…`) are points of the view and of the people: the view holds them, and a person who covers one steps aside.
- **The thing of the work first.** While a work goes on, a person who is not of the work has no first place on the big button.
- **The story that waits.** A step of a story can have `wait`, the line of the morning. Then bà says only this line, and a step with `beside` has the large face at the edge (`src/core/stars.js`).
- **A person who comes.** `ctx.come(id, seconds)` of a story brings a person to the child from far away.

## The dream and the yard of the king (#234)

- **The stage.** A work can have `dream()`: `{ k, cast, sun, feet }`. `k` is how far the world went away (0 to 1), `cast(id)` says who is in the picture. The view then draws only the cast (`stage` in `src/render/voxel.js`). `veil(k)` in `src/world/dreamsky.js` says when the paper covers the change.
- **The king eats first.** A host of a cut can have `first` (the guest of honour), `two` (the persons of the first cake), and `offer` (the line). Then the child gives the first piece, with a touch or with the button, and the rest of the pieces goes around by itself. In the cake for two, the part of the child goes into two halves, and one half is for Lang Liêu.
- **The drum of the long talk** (`drumming` in `offer.js`). After each word of the king, of Lang Liêu, or of a brother, a press is one beat. The first beat after a word brings one answer of all the people ("Đúng rồi!", "Hay quá!", "Hoan hô!"). The next word waits for the end of this answer, and it comes also when nobody beats the drum. The drum gives no help and no score.
- **One voice at a time.** The king waits until the box of the narrator is closed. A talk box speaks when it opens: the words of the bubbles that went do not hold its line (`yieldsToTalk` in `src/core/bubblevoice.js`).
- **The place beside a person.** `src/world/stand.js` gives the cost of each place around a person: the steps to it, and how much one body covers another one in the picture. So a walk ends one step beside the person, in the whole game.
- **With the pole nobody rides.** `afoot()` of a story takes the ride away (the button, the star walk, and the way home).
- **Tools.** `tests/king234.test.js`; the scenes `lang-dream` and `lang-offer`.

## The second story ends on the morning of Tết (#235)

- **One Tết, and one work.** The story opens the work `tet` with `story` (`src/stories/lang-lieu/tet.js`). The evening has one cake, the night is the next level of `noi-banh` (`nextNight`), and the morning is the yard with all the people. Each of the three parts ends with a flag, so a child can stop after each one.
- **Lang Liêu comes** after the guests are on the mat. He goes from the landing to his place, holds the red paper in two hands, and the child takes it. He gets a piece too.
- **The short end.** When `tet.done` of the profile is a day of the season of today, the child already had the morning with bà (the flag `lang.short`). Then there is no evening and no night: Lang Liêu comes, they eat, and the page opens. The days come from `data/world/tet.json`.
- **The page of the end.** `src/world/endpages.js` has the persons and the things of each page, `src/ui/storyend.js` shows it, and `src/render/portrait.js` draws it with the figures of the game. The cake in the middle has the crooked string of the cake of this child. The page is in the notebook ("Những truyện đã hết"), and in the parent area it goes into an image file.
- **The seed rice lives.** The bed is in the real paddy (`src/stories/lang-lieu/seed.js`). The child sows three furrows with the finger, with touches, or with the button, and each place shows its grains. The rice is one step taller on each morning that the child plays. On the fifth one it is gold and has a star. The child cuts it, and bà asks for an evening on the next day.
- **The day waits** while the yard is open (`ending()` of a story). A friend brings the child to the true court of lò cò (the event `visit`), and a touch on bà begins the day.
- **The goal bar keeps its promise.** `planDay` takes the first open job of the evening before as the first job of the morning.
- **Tools.** `tests/morning235.test.js`; the scenes `lang-seed` and `lang-tet`.

## Small things after the second story (#236)

- **The cart** sinks with the load and rises with each stone. At the right sum it rolls by itself (`full` of a work, `src/works/cart/`).
- **The monkeys** (grades 3 to 5): posts of two and of five stand behind the road with small pegs between them. One press is one peg.
- **The healer** counts first, and 2 seconds later the next step comes, when a second kind is in the basket or five bunches of one kind (`kindAt` in `src/core/session.js`).
- **The night** is for the family: only bà, the child, and Nghé are in view while the child sleeps (`supper`).
- **The pictures of the notebook**: one card in the evening shows all the new ones of the day. A page that is open holds the world.
- **The voice** says all the answers of a question, and again after 25 seconds (`src/ui/dialogue.js`).
- **Trees and haystacks** go away before the two people of a talk; before the hero alone they are dots (`src/world/fade.js`).
- **The way with the pole**: a press of the button is one "Dô ta!" in step with the walk (`src/stories/lang-lieu/carry.js`). Nothing depends on it.
- **A child who comes back**: after two real days the drum of the second story comes at once, and after three days the narrator says where the story was. The works that are due come first then, and no promise of the goal bar waits.
- **The language question** waits while the child is at a mat, in an evening with bà, or in a ceremony (`calmAsk`).
- **The free play of Tết** at night: bà calls one time, and the guests walk home. The child may stay (`goHome` in `src/works/tet/index.js`).
- **Tools.** `tests/small236.test.js`; the scene `lang-carry`.
