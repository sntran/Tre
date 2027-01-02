# Art and UI style guide

This guide is for all art and all screens of Tre. The game is for players from Pre-K to grade 12 (about age 4 to 18). The art must be clear for a 4-year-old and serious enough for a 16-year-old.

The style comes from **Đông Hồ woodblock prints**. Study the prints and follow their rules closely. Do not copy a real print. Make original art only.

The game has two kinds of art, and both follow the same print style:

- **The world** has no picture files. The code builds it from blocks and draws it with three.js: the land, the houses, the plants, the things, and all the people and animals (sections 11 to 20). The portraits in the talks and on the cards are drawn from the same figures.
- **The screens** use the SVG files in `art/`: the icons, the paper, the patterns, the bamboo of the title, and the goods. They are placeholders: an artist will replace them. A test (`tests/artused.test.js`) fails when no code and no data asks for a file in `art/`.

**The voxel print style in short:**

| Part of the style | The rule | Where |
| --- | --- | --- |
| Two block sizes | Full blocks for the ground and for all that a child counts; half blocks for houses, plants, and things. The figures and the small things in the hands use quarter blocks | Section 11 |
| Three tones | The top face in the full color, the front-left faces lit, the back-right faces dark. No gradient and no light in the shader | Section 11 |
| The ink rule | A line goes only where the color changes, at an open edge, or at a fold. A round shape has ink at its silhouette only | Section 11 |
| Roofs | Smooth thatch slopes with a ridge that sweeps up like a boat | Section 11 |
| Shadows | One light from the front-left: flat shadows to the back-right; a soft round shadow under a person | Section 11 |
| Dusk and night | An indigo wash over the frame, softer ink, and warm pools at the lanterns and at the work | Section 11 |
| Parts | People, animals, and things are made of parts that turn at their joints | Section 15 |

New art must follow this guide.

## 1. Palette

Use only the colors below. They are the flat colors of natural pigments. The palette is in three files with the same values:

- `art/palette.json` (for artists and tests)
- `styles/palette.css` (CSS custom properties, for example `var(--vermilion)`)
- `src/render/palette.js` (for the Canvas code)

A test fails when an SVG file or the CSS uses a color that is not in the palette.

| Name | Value | Pigment and use |
| --- | --- | --- |
| `ink` | `#1f1b17` | Charcoal black (from burned bamboo leaves). All keylines, hair, text. |
| `ash` | `#6f685d` | Thin charcoal. Iron, stone shadows, far lines. |
| `ash-light` | `#a79f90` | Very thin charcoal. Stone, iron faces. |
| `paper` | `#efe3c8` | Warm dó paper. Backgrounds and panels. |
| `paper-deep` | `#dfcca6` | Old paper. Paths, soil, panel headers. |
| `diep` | `#f7f0df` | Điệp shell white. Highlights, clouds, the shimmer of the paper. |
| `vermilion` | `#b3412a` | Son (vermilion) red. Important marks, seals, clothes. |
| `vermilion-pale` | `#d4826a` | Thin vermilion. Flowers, fire, clothes. |
| `ochre` | `#a97835` | Earth ochre. Wood, bronze, straw. |
| `wood` | `#6e4a2c` | Dark ochre. Wood, bark, soil. |
| `yellow` | `#deae3c` | Hoa hòe (sophora) yellow. Straw, sun, fire, gold. |
| `yellow-pale` | `#ecd08a` | Thin hoa hòe. Light areas, sand. |
| `green` | `#56793f` | Leaf green. Plants, clothes. |
| `green-deep` | `#3b5a2e` | Deep leaf green. Shadows of plants, bamboo. |
| `green-pale` | `#98ad6b` | Thin leaf green. Grass, rice. |
| `indigo` | `#2f4668` | Chàm (indigo). Water, clothes, night. |
| `indigo-pale` | `#7d93ad` | Thin indigo. Water, sky, ice. |
| `skin-1` to `skin-4` | `#f0d6b0`, `#deb68a`, `#b98859`, `#8a5f3d` | Four earth tones for skin. |

Rules:

- Use flat fills only. Do not use gradients, soft shading, blur, glow, or transparency effects. Transparency is permitted only for ice, water bubbles, and steam in effects.
- Use few colors in one picture. A person has 3 or 4 colors plus ink.
- Leave areas of paper color visible, as in a print.

## 2. Line

- Draw black keylines (`ink`) like the cut lines of a woodblock.
- Line width in a 100-unit picture: 1.6 to 2.4 units. Use a small natural variation: outer contours are a little thicker (about 2.2), inner details are thinner (about 1.4 to 1.8).
- Use `stroke-linecap="round"` and `stroke-linejoin="round"`.
- Lines are firm and simple, with few details. Do not draw many small lines.
- Do not draw a second, offset outline. Do not draw soft shadows. A flat `ash` or darker color area can show a shadow side.

## 3. Paper

- The paper is dó paper: warm, with thin fibers (`art/paper.svg`).
- Điệp shimmer: a few small flecks of `diep` color on the paper. It must be subtle.
- Backgrounds and panels use the paper texture.

## 4. Patterns

Use the traditional patterns of the prints:

| Pattern | File | Use |
| --- | --- | --- |
| Water waves (sóng nước): rows of round wave scales | `art/pattern/waves.svg` | Water on the country map, water borders |
| Flowers (hoa): a small repeat of four-petal flowers | `art/pattern/flowers.svg` | Borders of panels and titles |

Pattern files are square tiles that repeat with no seams.

## 5. People

- Proportions: a child is about 4.5 heads tall. An adult is about 6 heads tall. Do not draw large "chibi" heads.
- Faces: small and simple features, as in the prints. Eyes are short curved or almond strokes. The nose is a small stroke. The mouth is a short line. No blush circles. No big round cartoon eyes.
- Expressions: give each person their own expression: calm, serious, surprised, happy, tired. Not all people smile.
- Dignity: the hero, the villagers, the legends, and the soldiers are people with dignity. Do not draw them as toys.
- Hands and feet: simple forms. Feet are often bare in Era 1.
- Enemy soldiers are ordinary people who follow orders. Never draw a caricature of any group. All faces use the same simple style.
- No blood. No weapons with sharp points or blades. Poles, shields, and staffs are blunt.

### People in the code

The people of the world are figures of parts, not pictures (section 15). The choices of the hero creation (skin, face, hair, clothes, girl or boy) are in `data/figures.json`. The skin tone and the face are two choices. The old picture layers of the hero (`art/hero/`) and the old pictures of the people (`art/npc/`) are gone.

## 6. Creatures

Animals and creatures (for example the nghé buffalo calf, the thuồng luồng, birds, and fish) can be rounder and softer, as the animals of the prints are. They use the same keylines and flat colors, and simple eyes.

## 7. Time and place

Clothes, hair, buildings, boats, and tools must be correct for the time of each chapter. Era 1 is the time of the Hùng Kings and the Đông Sơn culture (the first millennium BCE):

- **Clothes:** men and boys wear a loincloth (khố) and sometimes a short sleeveless top. Women and girls wear a skirt (váy) and a short top or a yếm-like cloth. Belts and sashes. Bare feet.
- **Hair:** short hair, a top knot (búi tó), long hair tied at the back, braids around the head. Children can have small tufts.
- **Special people:** people of the court wear feather headdresses, as on Đông Sơn bronze drums.
- **Buildings:** houses on stilts (nhà sàn) with long, curved, boat-shaped roofs of thatch. The village hall is a large house on stilts. There are no tiled roofs, no đình buildings, and no village gates with tiled roofs in Era 1.
- **Boats:** long wooden boats and dugout canoes, some with a bird-head prow.
- **Tools:** bronze and stone tools, clay jars, bamboo baskets. Iron is new and rare.
- **Plants:** bamboo, banana plants, reeds, rice, lotus, banyan trees. Do not draw palm trees in the villages of the Red River delta.

Văn Miếu scenes are from later times (the Lý to Lê dynasties, 11th to 18th century): tiled roofs, stone steles on turtles, scholar robes and caps.

### Bamboo

Bamboo is the symbol of the game. Draw it correctly:

- Straight stems with clear joints (a ring at each node) at regular distances.
- Narrow, pointed leaves in small groups on thin side branches.
- A clump has several stems of different heights.

## 8. UI

- **Panels:** thin woodblock borders, like the frame of a print: an outer `ink` line of 2 px and an inner line of 1 px, with small corners (3 to 4 px). The panel has the paper texture. No soft bubbles and no soft shadows.
- **Buttons:** flat color, `ink` border of 2 px, small corners. The pressed state moves down 2 px. Primary buttons use `vermilion` with `diep` text. Other buttons use `yellow` or `paper`.
- **Seal stamps (triện):** important markers use a red seal: a `vermilion` square with a thin inner line and `diep` text. Use seals for the "Legend" and "History" labels, for titles (Tú tài and more), and for the name of the game.
- **Icons:** simple woodblock marks with `ink` lines and one or two flat colors. No round bubble behind an icon.
- **Fonts:** two fonts, both in `fonts/`, both with all Vietnamese marks:
  - Display (titles and names): **Alegreya** Bold, a serif.
  - Body (all other text): **Be Vietnam Pro**, a sans-serif made for Vietnamese.
  A test checks that the two fonts have each character of `i18n/vi.json` and `i18n/en.json`.
- **Touch targets:** 48 × 48 px or more, 56 px or more for the main actions.
- **Măng non stage (Pre-K and K):** the same art style, with larger buttons and simpler panels. Add the attribute `data-stage="mang-non"` to the `<html>` element to use the larger sizes.

## 9. Do and do not

| Do | Do not |
| --- | --- |
| Flat colors from the palette | Gradients, soft shading, glow |
| Thin keylines with a small variation | Thick, even cartoon outlines |
| People about 4.5 (child) or 6 (adult) heads tall | Big chibi heads |
| Small, simple faces with different expressions | Blush circles, big round eyes, a smile on every face |
| Clothes and buildings of the time of the chapter | Tiled roofs, đình, or khăn đóng in Era 1 |
| Straight jointed bamboo with narrow leaves | Palm trees in a Vietnamese village |
| Wave and flower patterns | Realistic water or sky |
| Seals (triện) for important labels | Soft rounded bubble labels |
| Dignity for all people, also enemies | Toy-like people, caricatures of any group |
| Original art in the style of the prints | Copies of real Đông Hồ prints |
| Rocks, stones, and other things in irregular shapes: lumps of different sizes, a top off the middle | A thing of the world in the shape of a digit or of the sign of an operation (+, −, ×, ÷, =): the child reads it as math |
| Decoration that is part of the ground: small smooth flowers (a short stem and a flat head of petals, about a quarter block, no outline) in patches of three to seven | Decoration that looks like a thing that the child can carry (a block with an outline, as the stones of the cart) |

## 10. Files

- Keep the file names and the `viewBox` of each file. The code uses them.
- Use SVG with a `viewBox` and no `width` or `height`.
- Do not use `<text>`, `<script>`, `<image>`, links to other files, filters, or gradients.
- Keep files small (most files under 6 KB).

## 11. The voxel world

The world is made of blocks and drawn with three.js (`src/render/voxel.js`). There are no image files for the world: every house, plant, and prop is a function in `src/world/props/` that sets blocks, with parameters and a seed. `docs/reference/voxel-village.html` shows the target look.

- **Two grids:** the ground has full blocks, one column for each map cell. Buildings, plants, props, and people use half blocks (the fine grid): 2 × 2 × 2 fine blocks fill one ground block. The top of a column is the height digit of the map + 1.
- **Map units:** one map cell is one ground block. A house of the village stands on about 6 × 6 cells. A person is about as tall as the posts of a house on stilts.
- **Three flat tones:** each block face uses the color of the block from `art/palette.json`: the top face in the full color, the faces to the front-left in the lit tone, the faces to the back-right in the dark tone (see `shades`). The bottom face is darker. No gradients and no lighting in the shader.
- **Four tiers of the look: blocks where the child counts, curves where the world flows.**
  - **Full blocks:** the ground, the dikes, the walls, the planks, the stakes: anything that is placed or counted. The grid is the math, and it stays.
  - **Half blocks:** houses, fences, furniture, and the things of the village.
  - **Quarter blocks:** the figures (section 15), and the small props that the child handles.
  - **Smooth meshes** in the flat tones of the palette, with ink at the silhouette only: everything living and round (`src/world/smooth.js`). A tree crown is three or four overlapping low blobs; a bamboo culm is a thin segmented cylinder with a dark ring at each joint and fans of narrow leaves; banana leaves are curved planes that arch out and droop; a haystack is a cone of straw in bands; a bush is two blobs; the banyan has hanging roots as curves; the roofs are smooth slopes. The tone of a smooth face comes from its normal, as the tone of a face of a block (the top lit, the sides lit or dark). Rocks stay blocky: rocks are blocky. The water is one plane (below).
- **Ink:** one ink mesh for each chunk (16 × 16 columns). A line goes only where a face meets a face of another color, where a face has an open edge, or where the surface folds. So a wall of one color has no lines between its blocks. The lines are thinner on the half blocks than on the ground. A smooth look has ink at its silhouette (a hull a little out from it, drawn from the back), and a leaf has ink at its edges. The edge lines of a leaf are inner lines: when the look fades, they fade with it, and only the hull stays as its outline (on a thin leaf, the edge lines are most of the leaf).
- **Roofs:** thatch roofs are smooth slopes, not blocks (`src/world/roofs.js`). The ridge sweeps up at the ends like a boat, and ink lines show the thatch. The đình has a vermilion ridge and bird-head finials, as on the bronze drums. Some houses of the hamlets have a round roof: a low oval shell of thatch, long along the house, about half as tall as the house is wide, with its eaves below the top of the walls (`roundShell`).
- **Water:** the river is one plane with the wave pattern of the prints, and it moves slowly. Where the water meets the bank, a narrow strip of the pale tone shows (the soft edge of a mask of the water cells; no new geometry). The paddies are still, pale water with rows of seedlings.
- **One light** from the front-left. Houses, trees, and bamboo make flat shadows to the back-right on the ground; the ground under the floor of a house is in shadow too. People have a soft round shadow.
- **Paper:** grain and a soft vignette go over the whole frame.
- **Ghosting:** a thing between the camera and the hero fades as one whole object (its box), not in parts. It fades as a stipple (an ordered dither, as the dots of a print), so that the world stays one opaque mesh for each chunk. There is no stipple under a fade of 0.3, so that a thing that only touches the line of sight gets no light scatter of dots, and a fade goes back to exactly 0 when the line leaves the thing. Its ink outline stays fully drawn, so that it still reads as a shape; the lines inside it go. The rules are in `src/world/fade.js`.
- **People and animals** are figures of parts (`src/world/fine.js`, and `src/world/figures.js` for the far level; see section 15): legs and arms hang from their tops and swing when the figure walks. Nghé moves its diagonal legs together. The looks of the people are in `data/figures.json`. The choices of hero creation (skin, face, hair, clothes, girl or boy) give the colors and the shapes of the parts of the hero. The portraits in the dialogues, the top bar, and the cards are rendered from the same figures (section 17).
- **Heights:** water is 0, the river bank and the paddies are 1, and the ground is 2. The dikes between the paddies are one step higher than the paddies. The đình stands on a mound (3). A person can step up or down one step. A higher step is a cliff. The land has no map edges: it goes on (`docs/WORLD.md`, "One continuous world").
- **The day and the night:** a day is about 14 minutes of play: 10 minutes of light (5:00 to 19:00, with dawn and dusk) and 4 minutes of night (#65). At dusk an indigo wash covers the frame (a multiply layer), the ink goes softer, and each lit lantern cuts a warm pool of light in the wash. The work of each open task is in the light (#65): at dusk and at night, a pool around its places, its things, and its person clears the wash and the blue tint, so that the work shows in its day colors (`taskPools`, `src/world/light.js`). Each task has its lamp at the edge of the work: an oil lamp at the mat of the teacher, a torch on the bank of the fisher, a lantern on a post at the stem of the woodcutter and at the other tasks; the healer has the lamp of her basket, and the smith the fire of his forge. The hero has a thin light edge (a pale outline) and a small soft light, so that the hero never looks like a black shape. The phone tool measures the light of the work at night against the day (`light` and `lightRatio` steps): at least 80%. Fireflies blink over the water at night. The doors of the houses go dark when the families are in. On some days it rains: lines of rain in the indigo of the prints fall, the light is a little grey, and the river rises one block.
- **Things to place (the planks of the bridge):** a new plank is one half block wide in units of one half block. The units are `yellow-pale` and `ochre` in turn, each with an ink outline and a small `vermilion` dot painted on top, so that the child sees the length and can count it without a number. The hero carries a plank on the right shoulder, with the same units and dots. When the bridge takes solid form, the planks turn into deck boards (`wood` and `ochre` in turn, across the whole bridge, on two beams), with a puff of dust. A plank that dips under the hero stays on its place for two seconds, and red frames over the water (the red of the dots) show each missing unit of the gap. A plank that falls into the water makes a splash of white drops. The prediction row is six plank outlines in pale bars on the sand; the chosen ones fill with pale wood. Nghé gives a hint from the bank: it stretches its neck long and low toward the gap. No number and no text is written on a thing in the world.
- **The river in the rain:** when the river is high, the stones of the ford are under the water, and the ford is closed until the river is down again (about one game hour after the rain).
- **Animals and people in motion:** animals move in short runs with stops; people walk at a steady pace; nothing slides. The numbers are in `data/world/life.json` and `data/world/people.json`, not in code.
- **The generated land** (`docs/WORLD.md`, "One continuous world"): the same blocks and tones as the story places. Rice paddies in blocks of five cells with dikes; near a hamlet on a gentle slope they step down as terraces. The hills are real (SRTM): they rise in steps of one block where they are gentle, and where they are steep the higher block is a rock face of stone in two tones (`ash` and `ash-light`), so that the ink draws the cracks between them. Forest grows on the hills: trees close together, bamboo, and rocks. A path up a hill turns back and forth where a straight path is too steep. A hamlet has houses on stilts from parts (walls of woven bamboo, lime, or earth; thatch in ochre, yellow, or wood; a door of wood, indigo, or green), with firewood under the floor, corn under the eaves, or baskets on the veranda. The areca palm (cây cau) has a thin ringed trunk and a tuft of fronds. A boat can have a curved cover of woven bamboo (mui).
- **The hill forest:** the forest of the hills has clearings, and the trees have three sizes of crown (one, two, or four blobs; a taller trunk for a larger crown). A crown is at least about 2.5 times as wide as its trunk: a small crown has a trunk of one fine block, so that a small tree is not a lollipop. Bamboo grows in groves, rocks lie on the slopes, and the tops of the hills stay open, so the shape of a hill reads from far.
- **The far land and the paper:** the view draws 9 × 9 chunks around the hero. The 5 × 5 near chunks have the full look. The far chunks have a coarse look: the tops of a row of the ground merge into one quad (a step is one quad), a crown is one blob, and they have no ink and no flowers. From about 2.6 chunks out to about 4.2 chunks, the land fades into the paper (`uFar` in `src/render/voxel.js`), so the camera never shows the end of the drawn land.
- **The mist:** beyond the land of the era, the land goes to the dó paper of the panels over 12 cells, as an old map that stops where the mapmaker did not go, in three stages: first the colors go pale, then only the ink lines stay (the faces are paper), then the paper with its grain of short fibers and specks. Things in the mist go through the same stages with the ground under them, so a thing in the mist is never a solid shape.
- **The ferry:** a dugout with a bird-head prow, as the boats on the bronze drums. The ferryman stands at the stern in a nón with a long pole; while the boat moves, he pushes the pole down and back with both hands.
- **The sea:** the same wave plane as the river, over a bed that goes down in steps: the surf (three cells, to the knee) and then the deep sea. The surf and a ford are lighter than deep water. In the surf the legs of a figure go under the water line. A line of foam lies on the sand at the edge of the water and moves up and back in held steps (`foam` in `src/render/voxel.js`). The beach is sand.
- **The things of the small events:** each thing shows its units, so that its size is seen and never written: stones in a net (one, two, or five), pails of water on a carrying pole (one, two, three, or five), and bowls of rice (bát gạo, #42: a bowl of glazed clay on a small foot with a blue band, full of rice; one rice to a bowl). The goods of a seller lie on a flat tray of woven bamboo in rows of five (fish, eggs, or small clay pots), so that the child sees how many she has. The mud under a stuck cart, a small ditch, a reed mat, and a low pen of woven bamboo show where the things go.
- **Camera:** orthographic, from the front-left and above. It turns in steps of 90° (the buttons at the bottom right, or Z and C), and it has two zoom levels (pinch, or the wheel). It follows the hero with a soft lag.

## 12. The country map

The country map is drawn by the code from real map data (`data/geo/vietnam.json`, made by `tools/geo/build.mjs`), in the style of an old map on dó paper:

- **Sea:** the wave pattern (`art/pattern/waves.svg`) on `indigo-pale`.
- **Land:** the land around Vietnam is `paper-deep`. The land of Vietnam in the era of the story has the areas of the regions in `green-pale`, `yellow-pale`, `paper`, and `vermilion-pale`, with ink borders. The land to the south of the era is faint (`diep`, with `ash-light` borders), and it has no names.
- **Mountains:** three flat bands of ink at 7 % each (so 7, 14, and 21 % where they stack) for the heights above 300, 800, and 1500 m, with smooth edges, and small ink hill marks on high land. No gradients.
- **Water:** rivers are `indigo` lines (the Hồng and the Mê Kông are wider). Lakes are `indigo-pale`.
- **Islands:** each small island of Hoàng Sa and Trường Sa is a small dot with an ink line, so that it shows at every size. The names Hoàng Sa and Trường Sa are on the map.
- **Seals:** each region has a seal at its center place: the face of the hero on the region of the hero, the chapter number on an open region, and a red square seal with a lock on a region that is not open yet. Seals that are near each other move apart, and a thin ink line goes to the real place. Locked regions near each other share one seal, at the place of the first of them; each seal stays on the land of its region, so that a tap lights the land under the seal (`placeSeals` in `src/world/geo.js`, #113: a lock between two lands lit a land at another place). A place just off the coast has its seal on the land near it.
- **The goal:** the place of the step of the current goal (Văn Miếu, while the goal bar names it) has a ring of vermilion with its name over the seals, and a dashed vermilion line goes from the hero to it along the road of data/world/routes.json (`goalMark` and `goalWay` in `src/world/geo.js`, #113: the map had no mark of Văn Miếu).
- **Names:** the names of the places of the open regions, in the display font, with a thin paper edge.
- **Roads and river ways of travel:** roads are dashes in `wood`, river ways are short dashes in `indigo`. The way to the chosen region is a thick `vermilion` line.
- **The hero:** a small `vermilion` diamond at the real place of the map of the hero.
- **Lines** keep the same width on the screen at every zoom.

## 13. The raids

The things of a raid are plain voxel figures (`raidThing` in `src/world/figures.js`, looks in `data/figures.json`), with flat colors of the palette:

- **Distance posts:** a `wood` pole with an `ink` cap and one to four `vermilion` bands (5, 10, 15, 20 half blocks). No numeral.
- **Traps:** a frame of `ochre` bamboo with `yellow` jaws and a `vermilion` spring; the jaws close when it snaps.
- **The gate bar:** a `yellow` bamboo bar with a `vermilion` tie, up at the side or down across the way.
- **Sources:** the jar (`ochre`, with `indigo-pale` water), the brazier (`ink`, with a `vermilion` and `yellow` flame), and the small forge (`ash`, with a rod and a `yellow` tip).
- **Fire, stones, torches, wet ground:** a torch that burns on the road, a small `ash` stone, and wet ground as a flat `indigo-pale` pool.
- **Poses and things in the hand:** a scout holds up a lit torch (the tell), a soldier raises an `indigo` shield, the general lifts his staff (no blades), an enemy on a trap sits, and Nghé lowers her horns.
- **Marks over the world:** a row of dots over each enemy (`vermilion` for a hit that it can still take, `paper` for a hit taken), red dots that pop up at a hit, the band of the slingshot in `wood` with an `ink` tick at each step and a `vermilion` band at every fifth step (the marks of the posts), and no arc before the shot. A post that waits for the prediction has a `yellow` cap. A rice ball for the river serpents is `diep` white with a `green` leaf. An element on its way is a thick line in its color (`indigo` water, `vermilion` fire, dashed `yellow` lightning).


## 14. The work of the story

The things of the four tasks of the story (`docs/TASKS.md`) are plain voxel figures too (`workThing` in `src/world/figures.js`, looks in `data/figures.json`):

- **Rice for Gióng:** a tray of three or five `diep` bowls with `yellow` rice; the pot shows the bowls in it (none to nine) beside it. Gióng as a boy grows one step for each ten (`giong-boy-1` to `giong-boy-5`, a larger scale each step). The count shows on his height, not as a number.
- **The iron horse:** the bellows (a `wood` box with an `ochre` lid, an `ink` pole and nozzle), lumps of `ash` ore in the hearth, and the iron horse on the anvil: an `ash` body, neck, and head, `ink` legs and tail, and a `vermilion` mane.
- **The bamboo staffs:** a green stem (`green` and `green-pale` parts, with a `green-deep` ring at each half block, and a pale cut end); a bundle of long `green` staffs with a `vermilion` band.
- **The loot:** a small sack of rice tied at the top (`yellowPale`, with an `ochre` tie; Era 1 has no coins, #26), and a small reed mat for each friend. The hero's mat has the basket of the hero; Gióng stands behind his mat, and Nghé walks to hers. Nghé turns away and shakes her head at an unfair share.

The SVG art of the old crafting screen and the old battle (`art/thing/anvil.svg`, `bamboo-stalk.svg`, `forge-fire.svg`, `iron-horse.svg`, `iron-staff.svg`, `iron-staff-broken.svg`) is removed.

## 15. The figures

The people and the animals are finer than the land: they are built on a grid of quarter blocks (`src/world/fine.js`, `FIGURE_UNIT` 0.25), and each keeps its size in the world. `docs/reference/figures.html` is the review of the figures, drawn by the code of the game: every figure of `data/figures.json` (and the hero of each gender, the hair choices, and each hat on a grown-up) is a piece of a board game, on a round base of quarter blocks in wood with the ink outline, on a square of dó paper, with its name under the rim (`src/world/pieces.js`, `pieceBase` in `src/world/figures.js`). A tap lifts a piece up close: a drag turns it all the way around and tilts the view from the height of the eyes to the view from above, a pinch or the wheel zooms, two taps go back to the first view, and the piece turns slowly when nobody touches it. The switches show the walk, the wind (none, a breeze, full), each mood, the night, and the far level, and two buttons put the camera at the angle and the size of the view of the game at the near and the far zoom. The address keeps the piece and the switches (`figures.html?look=grandma&mood=happy&pose=walk&wind=full`), so that an issue can link one figure. `node tools/figures-check.mjs` opens the page headless and checks that it draws with no error.

- **A head with a large flat face.** A head is a rounded box: the front of the face is about 6 units wide and 5 to 6 tall, the vertical edges are cut by half a unit, the top is round under the hair, and there are ears. There are no steps under the chin. One short neck in the next darker tone of the skin (`skin1` → `skin2` ... `skin4` → `wood`), set back a little, reads as the shadow under the chin. The torso has hips as wide as the sash, a waist over the sash, and a chest one unit narrower up to the sloping shoulders; it is 4 units deep for a child and 4.5 for a grown-up, so that the turning preview of hero creation is not a flat board from the side. Grown-ups have a wider torso than children, and about the same head (a print convention). The barrel of Nghé and the body of a chicken or a dog have their long edges cut by one unit. Nghé is a calf of a water buffalo, not a goat (#122): a dark slate body (`ash`) with `ink` legs, thick legs, a broad flat muzzle in `ash-light`, and short buds of horns in `ash-light` that curve back in three small steps. The horns of a grown buffalo curve out, up, and back in three steps. The nón lá is a stepped cone.
- **Two faces by age** (`look.child`: the hero, Gióng as a boy, and the children of the hamlets are children). Both have eyes with a white, a dark dot, and a small white highlight, brows, and a mouth line. A grown-up has the eyes at the middle of the head, a jaw that is narrower at the sides, a small nose with no ink (the part flag `noInk`), the brows over the eyes, and cheeks in the pale tone of the skin. A child has the eyes lower on the head under a large forehead, larger and darker and a little wider apart; thin short brows; a small mouth close to the eyes (soft brown, or vermilion for a smile and the open mouth); a short round lower face with a soft chin; rosy cheeks (`vermilionPale`); and no nose. The four faces of `data/figures.json` keep their differences (a smile, eyes set higher, a small open mouth), and the four moods of the portraits keep their meaning.
- **The things of Tết** (`src/world/tetthings.js`, #218 and #219): made of blocks as all things, with a small list of colors: leaf green in two tones for lá dong, pale yellow for lạt, white for gạo nếp, yellow for đậu xanh, and pink for the meat. The two walls of a frame, of the pot, and of a tray that are near the camera are low, so that the child sees what is inside. A thing that a child must count lies on a tray with its long side across the screen, in rows of ten with a gap after five, and it is deeper than wide because the camera is low. A work at a mat has a pool of light at night (`light` in `src/works/table.js`). The night by the pot (#220) has only three lights: the fire, the torch, and the faces. A flame is a red block with a yellow heart. The torch and the pictures of the time stand across the screen, and nothing of the mat hides a face. The bowls are low, so that the piece in them is seen.
- **The mat of Tết** (#228): all works of Tết lie on one woven mat (`chieu-lon`): straw yellow with thin lines of the weave and a red edge. At the cut the mat and the cake have a corner to the child; at the wrap and the pot the mat is straight to the picture. The place is `src/works/place.js`: open ground, where no grass grows. Food never lies on the ground.
- **The open cake** (#228): pale green rice (`rice-green`, much lighter than the grass) with some white grains, and five layers at its sides. It lies on its dark leaves, which are larger than the cake. The notches are small flat marks on the edge of the leaf. A string is thin and pale, and the string that is not laid yet is a row of white dashes. A cut is a straight line at each angle: a part of a figure can have three corners (`tri` in `src/world/parts.js`), and the ink lies along its sides as thin bars.
- **The pot** (#228) has eight sides, dark bronze (`bronze`) with soot below, a rim, and two rings. The title screen and the notebook have the same one.
- **A crooked cake** (#228) leans to one side as a whole (`skew`), its strings are not parallel, and one leaf is loose. It leans to the left or to the right, as the child pulled (#232); the left one is the mirror of the right one.
- **The last night of the year** (#228) has no moon. There are many stars that turn slowly, and one star falls through the middle of the picture. The fire, the torch, and the lamps give the light.
- **Hair that differs from the front.** The hair is a cap over the top, the back, and the sides to the ears, with its front edge in front of the skull, so that no strip of scalp shows. Each style adds its own parts: `short` a fringe parted on the left, in locks of different lengths, over the brows but never over the eyes; `topknot` the hair pulled back to a knot on the crown with a red tie; `long` a part in the middle and the hair on both sides of the face, down to the shoulders and over the back; `braids` a part in the middle and two braids in front of the shoulders with red ties; `bun` the hair pulled back over the temples to a low bun with a pin; `tufts` the tuft of a child (trái đào) on a short crop. Grey hair keeps the grey color with the shape in `hairStyle` (`data/figures.json`: a bun for grandma and the healer, short for the elders with a beard; an old villager takes the shape of the body). The hats (the nón, the band, the khăn, the helmet, the plume) sit on the top of each style, and a hat that covers the top hides a knot or a tuft: no hair goes through a hat. The khăn is a cloth wound around the head with a darker ring (`khan`: its color): the black khăn đóng of the elder, and the brown khăn of the traveler at the ferry, who also carries a bundle on a pole (quang gánh), so that a child does not take him for the fisher in his nón (#110). The elder wears a dark brown robe (áo the), and his white beard has a part under the chin and parts on the cheeks a little out of the sides of the head, so that it shows from the front, the side, and the back at the size of a phone (#113: he looked like an old woman in pink).
- **Clothes.** The áo has sleeves that hang over the hands and a collar line; the sash has a tail; trousers, shorts, and skirts have a hem. Feet are bare, with two toes.
- **Hands.** A hand is a small block, and the things in the hands (a staff, a hammer, a lantern, a tray of bowls, a plank on the shoulder) hang on the hand (`src/world/parts.js`, the same list for both levels).
- **Animals.** Nghé, the buffalo, the dog, the chickens, the ducks, and the fish get the same pass: a rounded body, a head with eyes and a muzzle or a beak, and legs that bend at one joint.
- **The walk.** A knee bends while its leg swings through, the heel lifts behind, and the head bobs a little with each step (`src/world/animate.js`).
- **The ink.** The outline around each part has the same thickness in the world at both levels (`HULL` in `src/render/figure3d.js`), so the fine figures are not darker than the coarse ones. The marks of a face have no outline.
- **The far level.** A figure far from the hero draws its coarse version (`person` in `src/world/figures.js`: the same proportions, a large head with the eyes of its age, the short neck, and the outline of each hair style: long hair, braids, a topknot, a bun, a tuft), at the same height in the world, and a figure out of the view draws nothing (`src/world/lod.js`). The line follows the zoom of the camera: 30 blocks at the near zoom and 45 at the far zoom, each with a small hysteresis (one block to each side), so that nothing pops at the edge.
- **Hair, cloth, and tails move.** The parts that hang have one pivot each and a kind (`hang` in `src/world/parts.js`): a tail of hair, the braids, the tail of the sash, and the strings of the nón hang and swing; the skirt and the sleeves swing a little; the fringe lifts in the air from the front; a topknot, a bun, and tufts bob; the ears and the tail of Nghé, the tail of the dog, and the tail feathers of the rooster move too. Their angle follows the air that the figure feels (the wind of the world minus its own velocity) with a lag: a step swings them, a stop lets them settle, and a run streams them back (`src/world/sway.js`). The target snaps to a few positions and the angle eases to it, so that the motion reads as a print, with no jiggle. Until the weather of #12, the wind is a soft breeze with a slow swell (`breezeAt` in `src/core/world/systems/sky.js`). The figures page has a column "in the wind", with the breeze at full strength.
- **The portraits.** A portrait frames the head by the cap of the hair or the hat, with the lower half of a knot or a tuft, so that a tall knot does not make the face small (`crown` of a figure, `faceFrame` in `src/world/portraits.js`). The hair choices of hero creation show the head turned about 30 degrees, so that a bun and long hair show.
- **The cost.** All the parts of all the figures are one instanced mesh, their outlines one more, and their shadows one more. The part count of each kind of figure stays under a limit in `data/config/limits.json` (a person has about 50 parts, Nghé 37).


## 16. The world at rest

The world moves when the child does nothing (`docs/WORLD.md`, "The world at rest"). The motion is slow and in steps that read as a print, never smooth like a video: a sway is two or three held positions with a soft ease between them.

- **Leaves.** The crowns, the bushes, the tops of the bamboo, and the banana leaves sway in the vertex shader of the world mesh (`swayOf` in `src/render/voxel.js`), each with its own phase from its position. The weight of the sway is 0 at the foot of a look and grows to its top, so a trunk does not move. A gust is a wave: first the seedlings of the paddies bend in a row, then the hedges, then the trees, a few seconds apart.
- **Water.** The waves of the river move downstream slowly. The ford has rings around its stones, and a boat has a wake. The paddies are still, with a slow shimmer of light rows.
- **Smoke and steam.** At the meal times smoke rises from the ridge of each kitchen roof as a thin column of small boxes that grow, drift with the wind, and go: gray (`ash-light`) when young, then white (`diep`). There is air between the boxes, so that the smoke is never a gray body (#230). The rice pot steams in `diep`, and a thin thread of incense rises at the đình all day. All the puffs are a function of the time only, so they look the same at any frame rate (`src/render/ambient3d.js`).
- **Things in the wind.** A flag on a pole at the đình, laundry on a line by some huts, and a kite over the school on windy days. They are smooth sheets that the wind moves.
- **Sky life.** Birds cross the sky at dawn and dusk. Butterflies (`yellow-pale` and `diep`) loop over the flowers by day, a dragonfly (`indigo`) darts from paddy to paddy and hangs still, and a fish jumps at the ford now and then.
- **The small joys** are small figures of the same print: a duckling is a yellow ball on two legs; the frog is green and flat on a lily pad with one pale bud; the kingfisher is `indigo` with an `ochre` belly on a stake; the golden shoot is rings of `yellow` and `yellow-pale`; a puddle is a flat pool of `indigo-pale` with one glint; the pot of bánh chưng is a dark pot on three stones over a small fire, with square cakes in green leaves tied with pale strings; the lion of the dance has a `vermilion` head with wide eyes and a horn, a `yellow` body of cloth with red stripes, and four legs in `indigo` trousers. At Tết the trees have peach blossoms (`vermilion-pale` and `diep` dots on the crowns), and each door has two `vermilion` couplets with no writing. A shooting star is a short pale line over the top of the night frame, in steps. A firefly on the horn of Nghé blinks in two steps.
- **No text and no count.** A joy never has a label, a number, or a mark over it.

## 17. The portraits

One look for each person: the portraits are rendered from the voxel figures, not drawn. A new villager or a new creature gets its portrait from its look in `data/figures.json`, with no new art.

- **The renderer** (`src/render/portrait.js`) draws one figure (the fine level, section 15) into a render target of the one renderer of the game (`src/render/gl.js`), off the screen, and copies the image to a small canvas. No second WebGL context. The same three flat tones, the same ink outline, and the same light from the front-left as in the world, on a clear background: the box around a portrait gives the paper.
- **Framings:** `head` (the head and the neck: the head fills about 80 percent of the height; the skin, face, and hair buttons of hero creation), `bust` (the head fills about 60 percent of the height, cut at the collarbone: the dialogue box, the corner of the HUD, the cards of the title, the list of the parent area, the seal of the hero on the country map), and `full` (the whole figure: the callings, the clothes buttons and the turning hero of hero creation, the notebook). A face turns a little from the front (20 degrees for `bust`, 15 for `head`; a head of blocks shows much of its side, so this reads as about 30), and the camera is only a little over the eyes, so that the face and its mood read at small sizes. The numbers are `FACE_FRAMES` in `src/world/portraits.js`.
- **The buttons of hero creation** fit their words (#37): the choices that are pictures (skin, face, hair, clothes) are square tiles, and the choices that are words (boy or girl, the grade) are word buttons, as wide as the word needs, on one line (`.tile-btn.word` in `styles/main.css`). `node tools/fit-check.mjs` opens each screen of hero creation (a new adventure and the short creation of a practice link) at a width of 360 px, in Vietnamese and in English, and fails when a label is wider or taller than its button, a button goes past the screen, a word breaks between two lines, or a tile shows its word on two lines. At 360 × 740 and 390 × 844 it also opens Văn Miếu, the choice of a calling, and fails when the main button of a screen (`.main-btn`, or a button in `.main-actions`) is not fully on the screen (#51). The main buttons stay at the bottom edge when the screen scrolls (`position: sticky`), and the seal of a panel (Legend, History) has its own line above the text.
- **Moods:** `calm`, `happy`, `worried`, and `surprised`, made from the brows and the mouth of the face (`src/world/fine.js`). A line of the dialogue data can name a mood (`mood`); without one, the face is calm.
- **Props as views:** a prop of the world can also be a view (`views` in `data/figures.json`): the gate of Văn Miếu and the stele on its turtle are blocks, as in the world (`src/world/props/things.js`), with their ink lines drawn a little wider.
- **Cache:** the key is the look, the framing, the mood, the size, the pixel ratio, and the turn (`src/world/portraits.js`). The same key gives the same image. At most 64 images stay (the one that was used last goes out first). At most one portrait renders in a frame; the village renders the hero, Nghé, and the people of the map when the map opens, so that a dialogue never waits.
- **Hero creation:** the preview is the voxel hero, at 16 turns, that steps around slowly (a drag turns it), and each choice button shows the hero with that choice (`head` for the skin, the face, and the hair; `full` for the clothes). The choices are in `data/figures.json` (`hero`).
- **The notebook of #8** draws its prints of people, creatures, and places with this renderer (`portraitCanvas` in `src/ui/portraits.js`; a view of a place is a prop look `{ prop, w, h, seed }`). It makes no new pictures.
- **What stays SVG:** the small UI icons (`art/ui/`), the items (`art/item/`), the logo and the app icons, the paper, the patterns of frames, and the bamboo of the title screen. These are graphic design, not pictures of things in the world.

## 18. The ground

The ground is printed, not a flat color. The texture is in the shader (`GROUND_GLSL` in `src/render/voxel.js`) and costs no geometry. Each top face of the ground gets its kind and the direction of its road as attributes (`surface` and `soil`, from `surface` in `src/world/terrain.js`), and the strip of a road over it (`strip`), and a chunk gives the same values alone and in a ring.

- **The rules of the print.** All patterns are fixed on the land (world units), so they do not slide when the camera moves. They change only the flat tone of the top face: the side faces keep the three flat tones, and the patterns go to the paper with the face in the far land and in the mist. They are thin and quiet, so that the things of the world stay on top.
- **Grass:** two greens in large soft patches, darker near water and lighter on dry high land, with short printed strokes (a V of ink). A village lawn has fewer strokes, and the edge of a field has more. The forest floor is darker, with fallen leaves; a dike top has few strokes.
- **A road of the land is one smooth strip** along the smooth middle line of the road (`docs/WORLD.md`), as the water is one plane: blocks where the child counts, curves where the world flows. The strip lies on the tops of the ground at their heights: each top on or beside the road keeps the direction of the line, its distance from it, and the half width of the road, and the shader draws the road where a point is within the half width (`strip` in `src/world/terrain.js`). So a road at an angle has the same width all along and a straight edge, with no step from cell to cell. The cells under the road keep their types and their heights for movement, and have the color of the ground under the road, so that no ink line follows the cells.
- **The print of the road:** grain, small dark stones, pale specks, worn patches, two wheel ruts along the line, and a lighter line in the middle where people walk. The edge is soft: a narrow band of dots of the print where the road goes into the grass, with no ink line. The tufts along the road cover the seam.
- **The paths and the yards of a village are packed earth:** lighter and smoother than a road, swept in long soft arcs, with footprints and a few small stones. Bricks are later than the time of the Hùng Kings (the brick tombs of the Red River region are of the Han time); the brick pattern stays for a later era (`village` of the type `path` in `data/tiles.json`: `packed` or `paved`).
- **Sand:** soft ripples and a few specks. **Rock:** grain and a few short cracks.
- **Roads in the low land** run on low banks, one step over the paddies, with a shoulder of grass two cells wide on each side, so that the steps of the side of the bank (whole blocks) stand back from the strip. **Roads on dry land** lie a little lower than the grass: the strip shows a thin darker band along its edges (a shadow line). The height for movement does not change.
- **Tufts:** small smooth tufts of grass along the edges of roads and the banks of the fields, and reeds at the water (`tuft` in `src/world/smooth.js`; a tuft belongs to its ground block, so a dig takes it). Along a road, a tuft stands just out of the edge of the strip. There is no tuft on the strip of a road, on a dike top, or on water. Tufts show at the near level only.
- **The low land is not a table:** mounds (gò) of one step with a clump of bamboo or a tree stand among the paddies, and short ditches (mương) of still water run along some blocks of paddies (drawn as the water of a paddy, with no seedlings).
- **Puddles:** from the start of a rain until a game day after its end, some cells of a road have a flat puddle in a rut: pale water with one glint and a thin ink rim (`puddlesAt` in `src/core/world/ambient.js`).

## 19. The thing in the hands

A person shows the thing in the hands from the pick-up to the put-down (#43). The hands draw the thing itself: the same look and parts as on the ground (`src/world/carry.js`), at 0.8 of its size. A new thing of a task needs no new code for the hands. Only the tools of the people (a staff, a pole, a net, a torch, a lantern, a shield) have their own parts in the hand (`TOOLS` in `src/world/parts.js`).

How a person holds a thing follows its size (`carry` in `data/figures.json`), or the look says it:

- **One hand:** a small thing (a rod, a shard, a bowl of rice, a herb, a lump of ore) stands up in the right hand, a little to the front.
- **Two hands:** a thing in front of the chest, with both arms forward (a bundle of seedlings, a fish trap, stones in a net, a tray of bowls, a duck). The bigger bundle is bigger in the hands, so that the child sees the size.
- **Shoulder:** a long thing (a stake, a plank, staffs) on the right shoulder, along the way the person looks.
- **Yoke:** pails on a carrying pole (đòn gánh) across the right shoulder.

A pick-up and a put-down show the move: the thing flies in a short arc (about 0.3 seconds) from the ground to the hands, or from the hands to its place, and the person bends a little. The big button shows a small picture of the thing in its corner while the hands hold it. A law of the stories checks that the figure of the hero draws the thing at every step where the hero carries one.

## 20. People and work in view (#87)

- **People and animals keep their colors.** A person or an animal in front of the hero is never tinted toward the paper. Where a person, an animal, a roof, or a tree covers the hero, the hero shows through as a pale yellow outline, the color of the light edge of the hero at night (`src/render/figure3d.js`; an ink line did not show on dark clothes): a mask of the parts of the hero where something is in front of them (stencil bit 2, with a depth test that passes only behind something), and then the pale line around the mask, only where the hero does not show (stencil bit 4 marks the pixels of the hero first, so that an arm behind the body draws no line over the hero). The copy for the outline comes half a block toward the camera, so that a part of the hero never draws an outline over the hero. At a trial, when the hero stands still behind the person, as the camera sees it, the person steps to the side and stays there while the child works (`stepFromBehind` in `src/core/session.js`, `schedule.aside`); the hero stays at the work.
- **The work in sight.** The turn at the start of a task counts the person of the task as a point of the work. The points of the work and the person of the open task are seen points: a house, a roof, or a tree in front of them fades fully, with no dots and no ink (the green of the fade texture in `src/render/voxel.js`), while a thing in front of the hero only fades to dots, as before.
- **The rods of the teacher.** A rod is thin, as que tính are (0.22 by 0.16 by 0.9 blocks), so that each rod is one shape on the screen. The places of the mat make a frame of ten: two rows of five, 0.8 half blocks apart and with a space of 0.5 half blocks between the rows. A rod over ten lies beside the frame, never on it, and the mat is wider for it.

## The country map on dó paper (#8)

The country map (`src/ui/worldmap.js`, `drawBase`) is drawn in the three flat tones of the regions with ink lines for the coast, the borders, the rivers, and the roads. Over the whole sheet lies the grain of the dó paper (`art/paper.svg`, a tile of 48 map units, multiplied at 0.6), so that the flat tones look printed on paper, and a soft vignette in the tone of wood darkens the edges of the sheet. The seals, the names, and the way of a travel come over the grain, so that they stay sharp. The loading screen uses the same base with the grain and no vignette.

## The ride buttons (#133)

The button to ride shows the slate calf of #122 (`ash` body, `ink` legs, an `ashLight` muzzle, and two short buds of horns) with the child on its back (a `vermilion` shirt, `indigo` trousers); the button to get off shows the child standing next to the calf, on a line of ground. No arrow: an arrow up or down read as a pick or a put ("Can I pick up the goat??").

## The legend in front of the child (#137)

- **The grown Gióng** (`giong-hero` in `data/figures.json`) wears armor of iron over an indigo shirt: plates over the chest and the back in the color of iron (`ash`) with two dark bands, and a plate on each shoulder (`armor` in `person`, `src/world/figures.js`). He holds the iron staff, and he is on the iron horse (`iron-steed`) whenever he is out of the house (`mount` in `data/npcs.json`). The fine figure (`src/world/fine.js`) draws the same plates (#195). He is about two times as tall as the hero (scale 1.0), clearly bigger than the boy of the last step of the rice.
- **The growth** has two steps between the boy and the grown Gióng: `giong-grow-1` and `giong-grow-2`, a young man with bare arms and shorts, each one a little taller.
- **The iron horse** is the big horse at the forge and in the yard; the small model of the horse (`iron-horse`) stays only as the print of the notebook.

## Nghé, the dog, and the old women (#145)

In the play test of #135 to #139, four children took Nghé for a dog ("a gray doggy … It has little horns"), and a girl took bà lang for a grandpa ("She looked like a grandpa to me with short grey hair"). We changed the looks so (`src/world/fine.js`, `src/world/figures.js`):

- **Nghé is a buffalo calf at first look.** The reference is a calf of a water buffalo (nghé) of the Red River delta: a wide, heavy, dark grey body low on short thick legs, a broad flat head with a wide nose, ears that stand out to the side, and horns that go out to the sides and curve back in a crescent. Nghé now has a trunk 6 units wide (the dog: 3), legs of 3.25 units for a body of 5 (the dog: 4 for 2.75), and four steps of horn on each side that reach 1.2 units past the head. The dog keeps its ochre body, its tall legs, its standing ears, and no horns. Side by side at the size of the walking view, they are not the same kind of animal.
- **An old woman wears the khăn vấn.** An old woman of the north winds a dark band around her head over the hair, and her bun is big, so that it shows past the head. Bà lang and the grandma wear it, and the old women of the hamlets wear it when they have no nón (`oldHat` of the woman in `data/figures.json`).
- **The khăn vấn is a roll, not a cap (#152).** In the play test of #140 to #145, a girl of grade 1 took bà lang for a man at the first look ("A man said Chào cháu."): the two flat bands of #145 looked like a flat cap from the camera. The khăn vấn is now a round roll of dark cloth (black, with one side in dark brown where it winds over) around the head, with no top: the grey hair shows inside the ring, and the bun shows under it at the back. The reference is the khăn vấn (khăn vấn tóc) of an old woman of the Red River delta in the old photographs: a thick roll that frames the face, never a flat hat. At the size of the walking view on a phone of 390 × 844, next to the elder (a khăn đóng, a beard) and the smith (short hair, bare arms), she reads as a grandmother.

## The gifts by the house of bà (#205)

At the first job after the story, each helper gives a thing. It stands in a row by the house of bà, so that the child sees it each morning: a box of rods, a fish trap (lờ), a pot of tía tô (`herb-pot`), and a bench of bamboo (`bamboo-bench`). The hammer of the smith hangs on the belt (`hero.belt`, `src/world/fine.js`). In the evening the pot of bà (`cook-pot`) stands on three stones over a small fire. The places are in `data/world/daywork.json`.

## The dinner of bà (#213)

The mat is a reed mat with red edges. On it are a round tray, two bowls with a blue band, the pot of rice with steam, and an oil lamp on a stand. The food is 1.45 times as large as beside a real person, so that a child of six names it on a small screen. The rice in the bowls goes down in three steps. At night the food is gone, and the hero sleeps on the mat. The small anvil and the box of rods are gifts in the yard; the box has a shut and an open figure.

## The first ten minutes (#216)

- **The fish** of the notebook and of the baskets (`fishFine` in `src/world/fine.js`) is drawn from its side: one long body with a pale belly, a fork of a tail, two fins, and one eye. A fish from the front is a spot that no child can read.
- **The card of a new print** is 320 px wide at most and shows the print at 48 px. It never covers a face.
- **"Bạn gái"** starts with long hair and a shirt. The picture of the choice and the first look are the same look (`first` in `data/figures.json`).

## The sound (#222)

- **The page to hear it**: `docs/reference/sounds.html` plays each instrument, each tune, each phrase, each sound of the place, and each act alone. The button "A person speaks" shows how the rest goes back under a voice.
- **No files**: all sounds are made in code with the Web Audio API. `src/sound/instruments.js`: sáo trúc (breath first, then the tone, and a slow shake on a long note), đàn bầu (one string that slides into its note and bends to the next one), đàn tranh (a plucked string, made one time for each note and kept), and trống (a deep skin and a rim). `src/sound/places.js`: the place. `src/ui/audio.js`: the acts.
- **The tunes** (`src/core/music.js`) are our own, in the five notes hò, xự, xang, xê, cống. Six tunes with four phrases each: morning (a flute), day (a plucked string), night (one string with rests of 14 to 24 seconds), the pot at night (warm and slow), Tết (a flute over the drum), and the raid (the drums first). A hand chooses the next phrase, its instrument, and its low string. A row of four phrases does not come again within three minutes.
- **What the music hears** (`tuneFor`): the hour, the pot, Tết, a raid. At a great moment (a scene of the legend, Gióng who grows, his first words) it stops in a third of a second. A change of the hour takes some seconds.
- **The voice is over all**: when a line is spoken, the music goes down to one seventh, the place to one third, and the acts to one fifth. They come back slowly.
- **The place** (`src/core/soundplaces.js`): the river, the frogs of the paddies and the crickets at night, the cicadas by day, the wind in the bamboo hedge, the kitchen fires at the meals, the pot of bà, children far away, and a rooster at dawn. Each one has a point in the village, gets louder when the hero comes near, and comes from the left or the right.
- **A new sound** starts and ends softly (at least 3 thousandths of a second), because a wave that jumps is a click. A saw and a square go through a filter.
- **The check**: `node tools/era/play.mjs --sound` writes the log of a play, and `node tools/sound-log.mjs --check sound.json` makes the recording from it, sample by sample, and looks for clicks, for a loud sound under a voice line, and for a row of phrases that comes again.

## Tết in the yard (#223)

- **The things** (`src/world/tetthings.js`): the cakes in a row on a pole (`day`), the iron stand (`kieng`), the cup of bamboo (`ong`), the flowers (`hoa`), the broom (`choi`), and the yard of the title screen (`yard`).
- **The ribbon** (`withRibbon` in `src/world/figures.js`) is a red band at the neck and a bow with a yellow knot on the head, because the camera looks from above. The looks `nghe-tet`, `duck-tet`, `duck-brown-tet`, and `duckling-tet` have it. `src/works/tet/view.js` changes the look while it is Tết and gives the old look back.
- **The title screen.** The picture is one figure, and the light of the fire is a warm spot behind it that moves in steps. With "reduce motion" it stands still.
- **The last picture.** The child and the person stand in front with the cake between them, and all the others stay in their rows behind them.

## The way to Lang Liêu (#224)

- **The things** are in `src/world/lieuthings.js`: the carrying pole with two baskets (`ganh`), the taro (`khoai`), the grains (`hat`), the cloth of a row (`hang-gao`), the sacks (`bao-gao`), and the small cake of the try (`banh-gao`).
- **A grain** lies across its cell, long away from the eye, because the eye is low over a mat. A whole grain has two points and a bright side; a broken one is two bits with a gap, in a darker paper. A grain has six parts at most, so that a mat with thirty of them stays cheap.
- **The boat on the map** (`src/ui/voyage.js`) goes along the real river of `data/world/routes.json`. The big boat of a brother has two white tusks and a heap of shells, and its people wave.
- **The hill of the kings** is hand-made on the real land, because the height tiles have one value each 550 m and make a low back of it. The road turns three times, and each step up is one that a child can walk.

## The dream and the day of the offering (#225)

- **The dream is a picture on light paper** (#234; before, one dark gold color covered the land, and nobody saw the faces or the dishes). Light paper comes over the land, and the dream comes out of the paper: the sun of the bronze drum with 14 rays, round light clouds with the double curl, and a straw mat with a red edge. Nothing of the village is there. The numbers are in `src/world/dreamsky.js`, the sheets in `src/render/dreamsky3d.js`. The camera draws only the cast of the dream (the layer `STAGE`), with full light and no shadow. The sun turns one time in about two minutes. No flash.
- **The person of light** stands on a cloud before the sun, with long black hair and a pale robe, and no feathers, so that nobody takes this person for the king.
- **The four dishes of the riddle** each have a color of their own: a red fish, a white and red piece of meat with its bone, a white bowl of rice with steam, and gold that shines. The two friends look up, and one sees their faces.
- **The light of a lamp** never makes the picture darker than the light around it (the lamp was a dark disk in the evening before the dream).
- **The things** are in `src/world/kingthings.js`: the first cake (closed, open, its leaf, its short string), the mortar and the pestles, the round cakes, the dishes of the brothers on white cloths (the large fish with shells, the peacock with its open fan and its eyes, and the boar of the forest), the small bronze drum and its stick, the hat of the king, the seed rice, the flag of straw, the small paddy, the bamboo, and the bronze drum. The drum has a sun with eight rays, because a star with four rays looked like a cross.
- **The monkeys** are light brown with a pale face, small, and round. They hop, they never bite, and each one goes away with one potato in its arms.
- **The hall is full.** The feast has a place for each guest, and at the choice of the king everybody goes back to it, so that nobody stands in front of the king. The king is whole in each picture of the yard, from his feathers to his feet, with the one he speaks to (`TALK` and `GREAT` in `offer.js`). Nobody stands in a dish or behind another person. The music stops for the moment in which nobody speaks. At the crown seven people are in the picture, and the others come back after it.
- **The bamboo** of the title screen grows one section for each story that is over (`src/core/bamboo.js`). The page of the end says it (#235).
- **The boat home** has a heap of green leaves.

## The page of the end and the rice of the child (#235)

- **The page is a picture of the game.** The same figures and things stand on one flat stage before a light sun, with a culm of bamboo on each side. The child is in the middle with its own clothes, and the cake is the largest thing. The picture has one light and no moving part, so it can become an image file.
- **The rice** (`lua` in `src/world/kingthings.js`) has six looks: the grains on the mud, and then one look for each morning. It is taller each time, and on the fifth morning it is gold and bends. The bed lies a little over the water, so that one sees the grains.
- **The red paper** lies on both hands of Lang Liêu, and then beside the child.

## The first page (#238)

- `src/world/titlescene.js` has the whole picture as data: the land, the sun of the drum with 14 rays, the bamboo, and the place of each friend. The land, the sun, and the bamboo are SVG, so they come with the page. The friends are small pictures of the voxel figures, and they come when the renderer is ready.
- A new story adds its friend with one line in `TITLE_FRIENDS` (`when`: the flag of the end of the story) and its section in `src/core/bamboo.js`.
- `src/main.js` loads only the first page (fewer than 40 small files). Then it loads the game behind the page (`src/start.js`). A touch on the large button before the game is ready waits for it.
- A phone that stands has the picture over the buttons. A tablet or a computer that lies has the picture at the left and the buttons at the right. The large button is never under the picture.
- `art/card.jpg` (1200 × 630) is the card of a link to the game: the same scene with all friends, and the word "Tre". `art/story/*.jpg` are frames of the game with no buttons, for the README and for the page for the parents. Make them again when the look of these scenes changes.

## The simple picture (#240)

The game measures the time of its own pictures (`src/core/pace.js`). When fewer than 25 pictures come in a second for four seconds, the picture gets one step simpler. When it is fast again for one minute, one step comes back, one time in a visit.

| Step | Points of the screen | Small plants | Shadows | Fireflies |
| --- | --- | --- | --- | --- |
| Full | up to 2 for each point of the page | all | of everybody | yes |
| 1 | up to 1.25 | half | of everybody | no |
| 2 | 1 | a quarter | of the child and the work | no |

A thing that a child counts, pulls, or reads never goes away, and no person goes away.

## The third story (#243 to #249)

- **The island** (`data/maps/nga-son.json`, `tools/maps/antiem.py`): the yellow sand of the river banks, the mountain of rock with its cave at the back, a stream at one side, and the sea with waves of lines. Shells, drift wood, and palms of the coast stand where no work is.
- **The fruit** (`src/world/melonthings.js`) is the hero of the pictures. Green with dark stripes outside, and one large area of `red` inside with a white rim and black seeds. No other thing on the island is red and large, so that the eye goes to the first cut.
- **The plants** (`src/world/gardenthings.js`, `src/world/fieldthings.js`): a small plant with light is short, green, and has wide leaves. In the shade it is long, thin, and pale. A flower with a small green ball behind it is the one that becomes a fruit.
- **The sign of the child** is a picture of 48 by 21 points (`src/core/sign.js`). It is drawn in white on the fruit, in the hands of the sailor, on the sail, and on the page of the end, from the same numbers.
- **The ships** have a hull of wood and a sail of woven strips.
- **The king** is Liêu with the crown of feathers and a brown robe (`lang-lieu-sad`, `lang-lieu-king`, and `lang-lieu-juice` with two red hairs of juice at the chin). When he says sorry, the view goes near, and no thing moves for three seconds.
- **The view of a mat** counts from its lowest point (`matFrame` in `src/world/view.js`). A work can give a point over the ground as the top of its picture, and the bars never cover a face.
