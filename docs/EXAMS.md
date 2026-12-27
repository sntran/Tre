# The exams: the test of the messenger and the exams of Văn Miếu

In Era 1 the messenger of the Hùng King gives the tests at the village hall of Phù Đổng (#134): the placement test after the Five Trials (grade 3 and up), and the exam of the era after the farewell of Gióng. From chapter 7 (the Lý) the exams are at Văn Miếu. The person, the place, and the lines come from `examiners` in `data/titles.json` (`src/core/examiners.js`).

| Part | Where |
| --- | --- |
| The adaptive exam, the ladder, the result | `src/core/exam.js` |
| The numbers of the exam | `exam` in `data/config/learning.json` |
| The screen of the exam, the result, and the choice of a calling | `src/ui/vanmieu.js` |
| The pass marks of the last test of Era 1, from a simulation | `tools/pass-marks.mjs` |
| The callings, their mentors, and the line of each level | `data/callings.json` |
| The fit of the screen on a phone | `tools/exam-fit.mjs` |
| The tests | `tests/learning.test.js`, `tests/exam136.test.js`, and `tests/exam198.test.js` |

## A short test that a child can win (#136)

In a play test, a girl of grade 4 got 15 of 15 right, among them five big multiplications in the head ("I need paper for this", "Is this a game or a worksheet?"), and heard "about grade 6": "now will everything be lớp 6 hard?". A boy of grade 3 heard no answer after a question ("I feel a bit dumb"), guessed two of his six right answers, and was placed at grade 4.

- **At most 10 questions** (`min` 6, `max` 10, `maxMistakes` 3).
- **About seven right in ten.** The next question is the one that the player gets right with the chance `target` (0.7): its rating is under the estimate of the player by 400 × log10(0.7 / 0.3), about 147. A study of adaptive tests found more fear of failure and a lower sense of success at half right (Ortner, Weißkopf and Koch 2014), and a target of 70 percent costs about one question against the best target (Eggen and Verschoor 2004). A simulated child of grade 3 gets 60 to 80 percent right in the placement of grade 3 or 4 (`tests/exam136.test.js`).
- **The smallest numbers.** The ladder of an exam has the first level of each skill only (`examLadder`): 23 × 14, not 826 × 74. No question needs paper. With 21 skills, the ladder is coarse: the error of the estimate of a simulated player is under 190 rating points (it was under 170 with 15 questions and all the levels).
- **Never two of one kind in a row** (`kindOf`: math.add.10 and math.add.20 are one kind).
- **The answer after each question** (rule 26): "Đúng rồi!", or "Chưa đúng. Đáp án là 42." with the one line of the reason of the problem (`explain`) when it has one. A right answer goes on by itself after 1.5 seconds; after a wrong answer (or "not learned yet") the child reads the right answer and taps "Câu tiếp theo" in the place of the button, at the pace of the child. The dots over the question show how many are left. The rule shows on the first question only.
- **"Cháu chưa học bài này."** A button in the free row of the keypad, next to the zero (under the choices for a question with choices). On the first question the messenger says it: "Bài nào cháu chưa học thì cháu bấm nút này, không sao cả." It counts as not known, with no guess (`answer(false, { skipped: true })`), and the next question is easier. In a study, many children of grade 5 thought that it is wrong to skip a question, because it can look like "not trying" (Childs, Elgie, Brijmohan and Yang 2019): so the choice comes from the messenger.
- **The result names no grade.** The child hears one thing done well and one thing to learn next, with the names of the skills (`strengths`): "Cháu làm rất tốt bài nhân số có nhiều chữ số. Bài cộng phân số khác mẫu thì mình sẽ học thêm. Từ nay các bài sẽ hợp với cháu." The grade goes to the parent page only (`placedGrade`), and never above the top grade that has tasks (`placement.topGrade`, 5): above it, the parent page says "lớp 5 trở lên".
- **The screen fits a phone.** At 390 × 844, with the tallest picture of each kind (dots, an array, a shape, a rectangle, fractions), the question, all the keys, and the button are on the screen with no scroll (`tools/exam-fit.mjs`; a phone of 360 × 740 scrolls a little on the first question, with the rule).
- **A rectangle is never shorter than it is wide.** `area()` in `src/core/generators.js` gives the longer side as the length ("dài 2, rộng 5" before).

## The calling matches the child (#136)

- **The line of each card is the task of the mentor at the level of the child** (`lines` in `data/callings.json`, by `levelFor` in `src/core/world/trials.js`): at grade 4 the scholar is "Học với thầy giáo: chia que đều cho các bàn.", not the counting of grade 1. A line for each of the five levels of each calling.
- **The card shows the hero of the child next to the mentor**, with the mentor of the village under the name ("Người thầy: bác thợ rèn", `guideKey`). After the choice, the message shows the child's own hero with the tool of the calling, not the mentor. In the play test a girl took the picture of the smith for her new look: "Is that supposed to be me? I'm a girl with long hair."
- In Era 1 the choice is now in the world, not on cards (see #198 below).

## The last test of Era 1: a child who came to the end hears the end (#198)

A play test of #198 showed that a child of K who did the whole story could miss the last test and never hear the end. The old test had one pass mark for every grade. So we changed the test, what comes after a miss, and the end.

- **Questions of the grade.** The test has a set of kinds for each grade (`exam.era1.sets` in `data/config/learning.json`, `eraExam` in `src/core/exam.js`). A question of a child of K has small numbers and a picture.
- **The pass mark comes from a simulation.** `tools/pass-marks.mjs` plays 4,000 tests for each grade, with a child whose rating is the base rating of the grade. The answers have the chance of the rating model. The pass mark is the highest rating that lets at least 93 of 100 children pass at the first try. A test keeps the rate at 90 or more (`tests/exam198.test.js`). Run the tool again after a change of the ratings, of the sets, or of the rules of the test.

| Grade | First tests that pass, base rating | Pass mark |
| --- | --- | --- |
| K | 97 % | 392 |
| 1 | 96 % | 611 |
| 2 | 99 % | 733 |
| 3 | 96 % | 1000 |
| 4 | 96 % | 1200 |
| 5 | 97 % | 1400 |

  A new profile starts with a rating above the base rating. At that rating, all the simulated children of K to grade 5 pass.
- **A miss is one thing to practice.** The messenger says one thing that went well and one thing to practice, never a list. The goal and the star go to the teacher. The practice has three questions of that thing (at most five, with the tries after a wrong answer), each with a picture that helps (`helpPictureOf` in `src/core/generators.js`). Then the child goes back to the messenger, who asks three questions with a picture. This second test has no pass mark (`againExam`): the child did the work, so the title comes, in the same sitting.
- **The end is a scene in the village** (`titleScene` in `src/core/legend.js`). The drum sounds, and the whole village comes. The messenger names the child "người tài", and ties a yellow band around the head of the child. All the people cheer. The scene takes 16 seconds. A tap goes to its next part. The hero keeps the band (`profile.hero.band`). The place is the nearest open ground, with no house in front of the people for the camera (`openPlace` in `src/core/session.js`).
- **One card closes the story.** Each line has a picture. The voice reads the lines one after the other, and the line that it reads is lit.
- **The calling is in the world.** The next morning the five helpers stand in a row at the place of the teacher (`gather … row` in `data/quests.json`). A tap on a person says the line of that person, and the big button (a heart) chooses the person. The cards of the callings stay at Văn Miếu and for the change of the calling at home.
- **Tests:** `tests/exam198.test.js`, and the whole era in `tests/era-whole.js`. The browser child can make wrong answers at the last test: `tools/era/play.mjs --wrong 4`.
- **Fractions as figures (#209).** From grade 4, a fraction in a line shows as figures, one number over the other. At grade 3, the first time in each task shows both: "một phần ba (1/3)". The voice always says the words. A line marks a fraction with `{f:1/3}` (`src/core/i18n.js`, `src/core/fracword.js`).
