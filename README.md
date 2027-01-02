# Tre

[![The friends of the child in Tre, before the sun of the bronze drum](art/card.jpg)](https://sntran.github.io/Tre/)

In Tre, an ordinary child walks through the old stories of Vietnam, helps the heroes, and grows into one with the mind and the hands.

## **[Play Tre](https://sntran.github.io/Tre/)**

For children from kindergarten to grade 5. In Vietnamese and in English.

<table>
  <tr>
    <td align="center"><img src="art/story/village.jpg" width="300" alt="The child and Nghé in the village"><br>The village of the child</td>
    <td align="center"><img src="art/story/giong.jpg" width="300" alt="Thánh Gióng and the iron horse in the battle"><br>The battle of Thánh Gióng</td>
  </tr>
  <tr>
    <td align="center"><img src="art/story/dream.jpg" width="300" alt="Lang Liêu and the old woman of his dream"><br>The dream of Lang Liêu</td>
    <td align="center"><img src="art/story/crown.jpg" width="300" alt="King Hùng gave his crown to Lang Liêu"><br>The crown of King Hùng</td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="art/story/tet.jpg" width="300" alt="The morning of Tết in the yard of bà"><br>The morning of Tết</td>
  </tr>
</table>

The game has no ads, no accounts, no cookies, and no analytics. All data stays on the device.

---

## For developers

To play from a local copy, start a static web server in the root folder. Then open the address in a browser. For example:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000/>.

## Test

The tests use the built-in Node test runner. Use Node 22 or a later version.

```sh
npm test
```

## Folders

| Folder | Contents |
| --- | --- |
| `src/core/` | All game logic. This code does not use the DOM or Canvas. |
| `src/render/` | Canvas code for the isometric world and the battles. |
| `src/iso/`, `src/world/` | The isometric grid, depth order, and camera; movement, regions and maps, the game clock, and travel. No DOM. |
| `src/ui/` | DOM code for dialogue, menus, exams, settings, and the parent page. |
| `tools/geo/` | The script that makes the map data of the country map from open data. |
| `tools/maps/` | The scripts that make the region maps in `data/maps/`. |
| `data/` | Skill graph, the regions of the world and their maps, enemies, items, quests, dialogue, and questions as JSON. |
| `data/config/learning.json` | All values of the learning model. |
| `i18n/` | All text by key, in Vietnamese (`vi.json`) and English (`en.json`). |
| `art/` | Original SVG art in the style of Đông Hồ woodblock prints. All art is a placeholder. |
| `vendor/` | three.js, in our own files, with its license. |
| `fonts/` | The two fonts (Alegreya and Be Vietnam Pro), under the SIL Open Font License. |
| `audio/` | Recorded voice files by language (optional). |
| `tests/` | Unit tests. |
| `docs/` | Design, open questions, and review lists. |

## Documents

- [Game design](docs/DESIGN.md) ([tiếng Việt](docs/DESIGN.vi.md))
- [Research: learning by doing in games](docs/research/learning-by-doing.md) ([tiếng Việt](docs/research/learning-by-doing.vi.md))
- [The making of Tre: what we found and why](docs/devlog/README.md) ([tiếng Việt](docs/devlog/README.vi.md))
- [Art and UI style guide](docs/ART.md)
- [How Tre keeps an adventure](docs/SAVES.md)
- [Open questions](docs/QUESTIONS.md)
- [Text and history review](docs/REVIEW.md)
- Three sheets of paper for three people: [a parent who plays with a child](docs/play/PARENTS.vi.md) ([English](docs/play/PARENTS.md)), [a teacher of the first grades](docs/play/TEACHER.vi.md), and [a person who knows the old stories](docs/play/HISTORY.vi.md). The third story has a second sheet for [the teacher](docs/play/TEACHER3.vi.md) and for [the person who knows the old stories](docs/play/HISTORY3.vi.md)
- [How to contribute](CONTRIBUTING.md)

## Licenses

- Code: [AGPL-3.0](LICENSE).
- Stories, art, music, and text: [CC BY-NC-SA 4.0](content/README.md).
- three.js: MIT. Refer to [vendor/README.md](vendor/README.md).
- Fonts: SIL Open Font License 1.1. Refer to [fonts/README.md](fonts/README.md).
- Map data: Natural Earth and NASA SRTM (public domain), and our own traced rivers and places. Refer to [data/geo/README.md](data/geo/README.md).
- The name "Tre" and its logo: reserved. Refer to [TRADEMARK.md](TRADEMARK.md).
