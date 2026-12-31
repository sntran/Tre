# Stories: the use paths of the game as data

`docs/DESIGN.md` ("Stories") is the source of truth. This file tells how the parts work and how to write a story.

## The session of the village

`src/core/session.js` is the story logic of the village, with no DOM and no WebGL. It owns the profile, the world state of the map of the region (one continuous land, `docs/WORLD.md`), the live chunks, the trigger zones, the people, the walks of the taps, the talks and their effects, the edges of the world, the time limit, and what the commits at the placements give to the learner and to the learning log.

| Function | What it does |
| --- | --- |
| `start(mapId, params)` | Starts on a map (or the map of the save). `params`: `at` (the hero cell on the plane), `facing`, `after` (talks after the start), `clock` (the minute of the game clock), `practice` (a visit from a practice link: `practiceStart` in `src/core/practice.js`). |
| `startPlace(mapId, params)` | The map and the hero cell of a start, before the start (the view loads the height tiles there first). |
| `command(cmd)` | A command (see below). |
| `step()` | One step of the world (1/30 second), then the events of the step, the live chunks (they wake and sleep), the edges, and the trigger zones. |
| `events()` | The events since the last call (the view takes them). |
| `listen(fn)` | Also sends each event to `fn` (the runner of a story). |
| `opening()` | The events of the last start. |
| `snapshot()` | The state as plain data. |
| `targetAt(x, y)` | The target of a tap at a map cell, as the scene finds it under a finger. |

**Commands:** the world commands `move`, `stop`, `pet`, `ride`, `aim`, `pick`, `put`, `drop`, `guess`, and `face`; `tap { target }`; `hands` (the action button, or the E key); `talkTo { id }`; `talk { dialogue }`; `travel` (the country map); `refresh`; `next` and `choose { n }` (the open talk); `wave` (the child calls the person of the task); `jump` (the key J or the jump button; `docs/WORLD.md`, "The jump"); `closed` (the view closed a screen). In a raid: `shoot { count }` (the slingshot at the wall), `pour { source, x, y }` (an element to a map point), and `pet` (Nghé charges, when Nghé is a tool of the raid). See `docs/RAIDS.md`.

**Events:** the events of the world, and `open { screen, ... }` (a talk line, a line of text, a callout over a head, the rest, or a screen of a story effect such as `worldmap`, `exam`, `vanmieu`, or `nameFriend`), `close`, `map` (the hero went to another map), `gift` (things fly to their counter), `practice` (a set of a practice is done), `mentor` (a move of the mentor of a task: key, diagnosis, move, level; `docs/MENTOR.md`), `check` and `selfFix` (a check of the child, and a change after it), `plantRow` and `planted` (a row of the planting, and the end of a planting: result, empty, extra, full; `docs/PLANTING.md`), `jump { kind }`, `land`, and `splash` (a jump of the hero), `goBack` ("go back" at the end of a practice: the view opens the village at `to`, the place before the visit, or at the start of the game; the world event `back` is a rod back on the heap), `scoop`, `eat`, and `fed` (a scoop of the pour, a duck that eats, and the end of a feeding: result, hungry, extra, full; `docs/HAMLET.md`), `fill` and `caught` (a trap that fills, and the end of a catch), `dance`, `beat`, `jump`, `miss`, and `danced` (the drum dance), `eggs` (the eggs at dawn), `feast { on }` (the feast of the new rice starts or ends), `lose` (goods that leave the basket fly from the counter: the rice that an enemy took, or the rice of a barter), `raid` (a raid starts or ends), `clue` (a person says a clue to find a place: id, textKey) and `found` (the hero first stands at a place to find: id; `docs/WORLD.md`, "Finding Trâu Sơn"), `tapfx`, `sound`, `busy`, `hud`, and `halt`.

The screens are events, not calls. The world waits while a screen is open, and the view sends `closed` when the child closes it. A talk is one `open` event for each line; the view sends `next` or `choose`.

The village scene (`src/ui/village.js`) is a thin view over the session. It finds the target of a tap under the finger, sends the commands, steps the session in its frames, draws the state, and reacts to the events.

The person of the next step of the goal (the target of the step of `data/quests.json`), near the hero, takes the talk: the big button talks to that person, and the talks of the other people near, which send the child to find that person, wait for a tap (#113). A step can have a gathering (`gather: { at, people }`): while it is the step of the goal, those people walk to spots on an arc in front of its person and stay there, so that the line "Dân làng kéo đến nghe." is true in the view; after the step they go back to their days (`gatherFor` in `src/core/session.js`).

A person can lie on a mat until a flag (`lie: { unless }` in `data/npcs.json`): Gióng lies on his side on a reed mat by the house of his mother, the eyes to the hero, until he speaks, as the legend tells ("đặt đâu thì nằm đấy"). A talk can have a scene (`scene: { up, beside }` in the dialogue): when it opens, that person gets up and stands beside the other, facing the hero, and the view shows them both (the talk `giong.speaks`; #113: Gióng spoke from off the screen). A scene can be a gathering (`scene: { gather: { at, people } }`): when the talk opens, those people stand on the arc in front of the person at once, and after the talk they walk back to their day (the talk `messenger.call`: "Dân làng kéo đến nghe."; #113: in a play the people stood far away while the line said that they came).

## The story files

A story is a JSON file in `tests/stories/`. The name of the file is the name of the story.

| Field | What it holds |
| --- | --- |
| `name` | The name (the name of the file). |
| `about` | `{ vi, en }`: one line in each language. |
| `profile` | `name`, `grade`, `lang`, `seed`, `flags`, `items`, `party`, `timeLimit`, `played` (minutes of play today), `skills` (P(L) of some skills at the start: `{ "math.add.20": 0.4 }`). |
| `map` | The map of the start (the map of the region of `at`, when it is not there). |
| `clock` | The game clock in minutes (day 0 starts at 0; 540 is 9:00). |
| `practice` | The id of an activity of `data/world/practice.json`: the story opens its practice link with the profile of the story. The hero starts at the place of the activity; `at` is then the place before the visit (where "go back" goes). |
| `at` | The hero cell: `[place, x, y]` (a cell in the frame of a place, as in `data/maps/<place>.json`), or `[x, y]` (a cell of the plane). With `[place, x, y]`, the cells `[x, y]` of the steps and the facts are cells of that place too; a cell of another place is `[place, x, y]`. With `[x, y]`, they are cells of the plane. Or `state`: a saved world. |
| `steps` | The steps. |

### Steps

| Step | What it does |
| --- | --- |
| `{ "do": <command> }` | Sends a command to the session. The tools of a later era are commands too: `{ "type": "fell", "id": "tree8" }` takes away an object of the map (a tree and its crown), and `{ "type": "dig", "at": [8, 29] }` takes the top block of a column (`docs/WORLD.md`, "Mining and taking apart"). `{ "type": "event", "id": "cart" }` brings a small event of the day today, at the nearest spot of its kind (`docs/WORLD.md`, "The small events of each day"). |
| `{ "wait": 2 }` | The world goes on for two seconds. |
| `{ "until": { "event": "put", "with": {...}, "timeout": 20 } }` | The world goes on until the event comes (after the last command). |
| `{ "at": { "hour": 18.5 } }` | The world goes on until the next 18:30. |
| `{ "walk": { "to": [place, x, y], "leg": 20 } }` | A walk to a far cell, as a child taps ahead again and again: the way on the tile map, and a tap each `leg` cells on it. A line of a trigger zone on the way is read. The walk fails when the hero stops before the cell. |
| `{ "tap": ... }` | A tap, as the scene sends it: `{ "cell": [x, y] }`, `{ "entity": id }`, `{ "thing": id }`, `{ "item": "rod" }` (the first thing of a kind in a heap or a pile; `"size"` and `"stray"` choose among them: a duck of another farm is a stray), `{ "plank": 4 }` (a plank of this size on a pile), `{ "guess": 3 }` (a plank outline), `{ "zone": id }` (the middle of the zone of a task, or the gap of a span), `{ "span": id }` (the last plank on a span), `{ "stem": 4 }` (a place along the stem of the woodcutter), `{ "culm": 0, "at": 5 }` (a standing culm of the bamboo clump of the staffs, at a height in half blocks), `{ "line": 8 }` (a place on the line of the fish trap), `{ "raid": "gate" }` (the gate bar, the bamboo, or a spot such as `spot:1` in a raid), or `{ "post": 20 }` (a post before the first shot: the prediction). A tap only walks and chooses the target (`docs/TASKS.md`). |
| `{ "press": ... }` | The action button, as a child uses it: a tap on the target (the same forms as `tap`), the end of the walk, and then the button. `{ "press": true }` is the button only. With `{ "culm": 0, "at": 5 }`, the button stays down until the mark of the slash comes to that height. A story of a task uses `press`, never a `tap` on a thing of the task. |
| `{ "shoot": { "count": 16 } }` or `{ "shoot": { "at": "first", "kind", "off", "lead", "wait" } }` | The slingshot: a pull of this count (half blocks along the road), or the count for an enemy of the raid (`first`: the nearest one to the gate; `kind`: only enemies of this kind): its distance where it will be after `lead` seconds, and `off` more. With `wait`, no enemy in reach is no failure (the world goes on for a second). |
| `{ "pour": { "from": "brazier", "at": "first" } }` | The drag of an element from a source of the raid to an enemy (or to a cell `[x, y]`). |
| `{ "repeat": 10, "steps": [...] }` | The steps, ten times. |
| `{ "read": true }` | Reads the open talk to its end (the first choice at each choice, or the choices in a list: `{ "read": [1, 0] }`). |
| `{ "reload": true }` | Saves the profile, loads it, and goes on with a new session. The loaded world must be the same. |
| `{ "restore": 1 }` | A parent goes back to the restore point 1 (the newest is 0; `docs/WORLD.md`), and the game goes on from it with a new session. |
| `{ "expect": [...] }` | Checks facts. |

### Facts

| Fact | True when |
| --- | --- |
| `{ "hero": { "in": "water", "map", "near": id, "within", "cell": [x, y], "holding", "falls", "riding", "mist" } }` | The hero is so (`mist`: in the mist of the land of a later era). |
| `{ "entity": id, "near": id, "within", "act", "look", "hidden", "keep", "gone", "in", "notIn": [...], "mist" }` | The entity is so (`gone`: it is not in the world; `in` and `notIn`: the ground under it; `mist`: in the mist). |
| `{ "event": type, "with": {...}, "not": true }` | The event came (or did not come) since the last expect. |
| `{ "flag": name, "is": false }` | The flag is set (or not). |
| `{ "item": "rice", "count": ">= 1" }` | The count of a thing. |
| `{ "learner": { "skill", "pL": ">= 0.5" } }` | P(L) of a skill. |
| `{ "clock": { "between": [18, 19] } }` | The hour of the game clock. |
| `{ "day": 2 }` | The game day (day 0 is the first). |
| `{ "practice": { "id": "bo-que", "sets": 1, "level": 2 } }` | The record of an activity of the practice links in the profile: its sets and the level of its next round. |
| `{ "points": 3, "before": 1 }` | The number of restore points, and of the points that were the current save before a restore. |
| `{ "zone": id, "state": "solid", "round", "planks", "gap" }` | A placement zone. |
| `{ "action": { "act", "icon", "ghost" } }` or `{ "action": null }` | The action button: what it does now, its picture, and a ghost at a place on a line (`null`: the button is dim). |
| `{ "ford": "closed" }` | The fords of the map. |
| `{ "text": { "shown": key } }` | The text showed since the last expect. |
| `{ "screen": "dialogue" }` | The open screen (`null`: none). |
| `{ "count": { "entities": "chicken", "min", "max" } }` | The count of entities of a kind or a look. |
| `{ "all": { "of": "people", "plan", "home", "near": "spot", "within", "hidden" } }` | All of a group are near a place of their day. |
| `{ "raid": { "on": true, "phase": "general", "enemies": ">= 1", "losses": 0 } }` | The raid now: it goes on, its phase, the enemies that did not retreat, and the losses. |
| `{ "edits": { "chunks": 1, "felled": 1, "dug": 0 } }` | The changes of the land that the save keeps: the changed chunks, the felled things, and the digs. |

Numbers in `count`, `pL`, `planks`, `enemies`, `losses`, and `edits` can be a comparison such as `">= 3"`.

## The laws of the world

The runner checks the laws on every step of every story (`createLaws` in `src/core/story.js`):

- No `NaN`, and no entity outside the map.
- The hero and the people never stand in a blocked cell or in deep water (a river or the deep sea). A thing that falls, a thing that swims, and a person on the ladder of a house are the exceptions.
- **The rule of the world:** no text that the session shows in the village or a raid (a talk line, a choice, a line of text, a callout) has a digit, an operator (`+ − × ÷ =`), or a question mark, in Vietnamese or in English, with its values. The practice with the teacher and Văn Miếu are other screens, so the rule does not check them. A riddle can end with a question mark, and so can a real question of bà at the mat (`REAL_ASK` in `src/core/story.js`, #230): the act of the child is its answer ("Cái nào vuông?", "Sợi nào vừa đủ?"), and never a word or a choice of a list. The rule is about the math of the task: a fact of history (a key `history.*`, with its year) and a place name (`place.*`, `region.*`) are not checked.
- The count of the entities stays under the limit in `data/config/limits.json`, and the count of the live chunks under `liveChunks`.
- The save of the world loads back to the same world. At the end of a story, the save of the whole profile loads back to the same world.

## The storybook in the browser

- `?story=<name>` opens the game in the start state of a story. With `&play`, the story plays: a finger shows each tap, the bar at the bottom shows the step, and the game waits one second at each `expect` and shows the result. `&speed=4` plays the world faster (for the day). `&debug=1` also shows the step in the debug panel.
- Screens that are not in the village (the exam of the messenger, Văn Miếu of chapter 7, the country map) show as a card with their name until the story closes them. A raid plays in the village.
- Nothing of a story is saved, and a story run never feeds the learning log: its logger drops every event (headless and in the browser; `?harness` in the address does the same for a scripted play).
- `docs/reference/stories.html` lists the stories with a link to each one. `tools/stories.py` makes it from the story files.

## The stories now

| Story | The use path |
| --- | --- |
| `new-profile` | A new profile to the village, the intro, a name for Nghé (the screen of the name opens before the next line of grandma), and the first talk with the elder. |
| `bridge` | The prediction, then a short, a long, and an exact bridge; the flags of each commit. |
| `bridge-mashing` | Three sizes in a sweep, fast: no evidence, and Nghé shows the gap. |
| `day` | A whole day: the spots at 10:00, the well at noon, home at night, out in the morning; the chickens in the coop. |
| `rain` | The river rises, the ford closes, Nghé shakes its head, the ford opens one game hour after the rain. |
| `bridge-save` | Save in the middle of the bridge, load, and go on. |
| `road-west` | The ferry over the Red River, to the west end of the road: no gate of Văn Miếu and no screen in Era 1 (#134). |
| `time-limit` | The time is over, but the rest waits until the hero leaves the bridge. |
| `reactions` | A chicken flees, a villager greets, a pot breaks and gives nothing, and the chickens near it come to peck the grains. |
| `nghe` | Pet and ride Nghé; push the cart. |
| `trial-scholar` | Rods on the mat, ten tie into a bundle, nine snap the band; the reward. |
| `trial-smith` | Ore to the forge, water to the trough; the iron too early bends, while it glows it hardens. |
| `trial-fisher` | Stakes in a row; a space too wide and the fish swim out; the full row keeps them. |
| `trial-healer` | Three kinds of herbs; one too many and the basket comes back; the right number of each. |
| `trial-woodcutter` | Chalk marks off the middle break the short stick; equal sticks go to the wood pile. |
| `calling` | After the five trials, the elder hears the drum of the village hall: the messenger of the king has come (#134). |
| `placement-messenger` | Grade 3: the messenger at the village hall tests the child with the placement exam there; after it, the mother of Gióng runs up (#134). |
| `placement-girl` | The placement of the messenger for a girl of grade 4 with long hair (#136): in the browser, the cards of the callings show her own hero next to each mentor, with the lines of grade 4. |
| `exam-messenger` | After the farewell of Gióng, the messenger is back at the village hall and tests the child with the exam of the era (#134). |
| `raid-scouts` | The first raid: the lines of the slingshot and the gate, a tap on the post nearest the scout, a short pull and its correction by count, and the gate bar before a torch lands (no skill event). |
| `raid-patrol` | The traps: the elder names the third post; a trap there is counting, a trap one post on is play. |
| `raid-soldiers` | The first soldiers, for a child who knows the traps and the straw flag: the one new tool is Nghé (#135), and the first soldier waits at the last post until Nghé charges. A villager at a straw flag, a trap at the post that the smith names. Then the loot: three, one, and two sacks make Nghé sulk; a sack from the basket of the hero to Nghé makes it fair. |
| `raid-soldiers-traps` | The first soldiers at grade 1, for a child who has not used the traps: the one new tool is the traps (no straw flag, no Nghé), and no enemy comes before a trap is in the hands. With a trap in the hands, the smith says the place and the posts up to it glow; a trap at the third post is right (#135). |
| `raid-soldiers-flag` | The second soldiers at grade 1, after the traps: the one new tool is the straw flag (no water, no fire, no Nghé), and no enemy comes before a villager is at the flag (#135). |
| `raid-boss` | The forge of the smith: fire makes the soldiers raise wet shields, lightning into the wet ground shocks them; the general and his blow, the iron whip breaks, and Gióng pulls up the bamboo. The fact of history keeps its year. Then twelve sacks, four on each mat, and the farewell of Gióng. |
| `raid-lost` | The map only pauses the raid, with one line; nobody stops the soldiers; at grade 1 they take nothing, and they come again at the next dawn. |
| `raid-river` | Rice balls from the same pull: two little river serpents eat two each and swim away calm; the talks of Sóng. |
| `restore-point` | A point at each dawn, only the last three; a parent goes back to yesterday morning (before the talk with the elder), and then back to where the game was. |
| `forge-horse` | The iron horse: five lumps and the fire dies, seven and one rolls back, six and the fire burns high; the child waits by the anvil for the sound of the glow, and the glowing iron in the water becomes the horse. |
| `rice-giong` | Rice for Gióng: two trays of five make a ten, and Gióng grows; three trays of three and one more make twelve: he grows again, two bowls stay in the pot. |
| `staffs-bamboo` | Bamboo staffs: slashes at three, six, and eight break the short piece, and a new stem comes; slashes at three, six, and nine make four equal staffs. |
| `fell-dig` | A tree is felled and a block is dug; after a save and a load, the tree stays felled. |
| `event-cart` | A cart stuck on the road: three stones are too few, five roll one back, four lift the cart. |
| `event-flood` | A flooded field: five pails of water to the ditch. |
| `market-barter` | Market day is barter: three eggs for four bowls of rice, and the seller has nine eggs. Eleven bowls are not enough; twelve are. The rice leaves the basket only then, and the eggs go to it. |
| `event-duck` | Lost ducks: one is not enough; with the second, the flock is whole. |
| `walk-trau-son` | From the gate of Phù Đổng on the east road, through the generated land, to the fields at the foot of the low hills of Trâu Sơn, with no change of scene. |
| `walk-red-river` | From Phù Đổng over the ford and the west road, through the generated land, over the Red River on the ferry (the story waits for `ferried`), to the west end of the road. |
| `climb-nui-trau` | From the yard at the foot of the low hills of Trâu Sơn up the path to the highest top (a real hill from the fine heights). |
| `find-trau-son` | The hero walks east to find Trâu Sơn; the arrow shows only the way toward the sunrise. Two villagers on the way say the two clues; the old man on the top of Núi Dạm, the tall hill, says that the hills of Trâu are farther on. At the foot of the low hills the place is found, with the same rice in the basket, and the battle starts as before. |
| `walk-soc-son` | From the đình of Phù Đổng on the north road to the top of the hill of Sóc Sơn, with no change of scene; Nghé comes along. The live chunks stay under the limit on the whole walk. |
| `sea-edge` | At the coast in the east: the hero wades to the knee, then stops, turns, and takes two steps back: "Biển sâu quá". Nghé stays on the sand. The line shows once in a day. |
| `mist-edge` | At the south end of the land of the era: the hero walks into the mist and slows; Nghé stops and lows; the hero turns back two steps: "Phía nam còn mù sương". |
| `save-chunks` | Fell a tree, walk four chunks away and back, save and load: the tree is still gone, and nothing else changed. |
| `ferry` | At the landing on the Red River: the boat takes the hero and Nghé across with no cut (the event `ferried`), both step onto the other bank, and the boat takes the hero back. |
| `market-crier` | On the market day of the hamlet to the east, grandma in Phù Đổng says that there is a market; the hero walks east to the yard of the hamlet, and the seller waits there. |
| `practice-bo-que` | The practice link of the bundles: the teacher at once, with no prologue; two rounds (the second one a level higher, with more rods); the teacher says thank you, the reward, and "go back" takes the hero to the place before the visit. |
| `practice-ren-sat` | The practice link of the forge at night: the night goes by, and the visit starts at seven in the morning; two rounds; go back. |
| `practice-cam-coc` | The practice link of the fish trap: two rounds; go back. |
| `practice-hai-thuoc` | The practice link of the herbs: two rounds; the child stays, and a new round starts there. |
| `practice-chat-tre` | The practice link of the bamboo: two rounds of equal sticks; go back. |
| `mentor-bridge` | A missing plank: the fisher counts the planks aloud and marks the empty part; the next try is right, and the help level goes down to only watching. |
| `mentor-cart` | Three nets of five in the mud, one net rolls out, and the child calls the carter while some stones are missing; the carter shows it on another cart, counting on, stone by stone; two nets of two more, and the cart rolls on. |
| `mentor-bored` | Three bundles in a row, fast and right (the last two with one press each, #206); the teacher says that next time there is a bigger task, and the heap of this time stays the same. |
| `mentor-share` | Three misses in a row at the cart; the carter shares the task and puts about half of what is missing. |
| `jump-puddles` | On a day of rain at the ford of Phù Đổng: a jump on the path, then from stone to stone across the ford; when the river rises, the ford closes, and a jump at its edge is only a hop. |
| `jump-bridge-gap` | A grade twelve hero jumps at a repair of the bridge with a run: the jump ends in the water, Nghé pulls the hero out at the near end, and the planks are still the way across. |
| `walk-xom-ruong` | From the north gate of Phù Đổng on the small road to Xóm Ruộng; Nghé comes along. In the yard, each person of a station is at the station: the planter on the dike, the duck girl at the pond, the fisher uncle at the stream, and the old drummer in the đình yard. |
| `practice-xom-ruong` | The practice link of the hamlet with a new profile: no prologue; the head of the hamlet greets An and points at the four stations; An walks to the planter, she plants a small example plot, and then she starts a set of the planting. |
| `practice-cay-lua` | The practice link of the planting: one set of six plots. One plot gets too few seedlings (the empty cells stay, and An brings the rest), one gets too many (the extra lies on the dike), and the others are just right; the last one is a choose plot. The planter says thank you, and An goes back. |
| `practice-cho-vit-an` | The practice link of the ducks: one set of four troughs. One gets too little feed (the last ducks look at An, and the next pour goes on from where it stopped), one gets too much (the chickens come), and the others are just right. The duck girl says thank you, and An goes back. |
| `practice-dat-lo` | The practice link of the fish traps: one set of four catches. One has too few traps (the full traps stay, and An puts one more), one has too many (the extra fish swim on), and the others are just right. The fisher uncle says thank you, and An goes back. |
| `practice-mua-trong` | The practice link of the drum dance: one set of three dances. In one An taps one beat early: the dancers stop with a laugh, and the drummer starts again from the last good jump, slower. The other two dances have no missed beat. The drummer says thank you, and An goes back. |
| `xom-ruong-feast` | The feast of the new rice: An feeds the ducks on the first morning, and that dusk there is no feast (no eggs yet). At the next dawn the eggs come; An puts traps, plants a plot, and taps the drum; at dusk the table has eggs, fish, and new rice, the feast begins with the dance, and after it the table is empty. |
| `plant-grow` | One plot planted; the next morning it is green; after a save and a load it is still there; two days later the rice is tall. |
| `pot-far` | The hero breaks a pot and walks far away; in the night the pot is new, also while its chunk sleeps; the next morning the hero sees the new pot. |
