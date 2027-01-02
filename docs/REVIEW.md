# Review list

A person must check these texts before a release. Two kinds of review are necessary:

1. **History review.** A person who knows Vietnamese history checks each history note, each legend text, and each fact. Follow the section "History and sensitivity rules" in `DESIGN.md`.
2. **Language review.** A native speaker checks all Vietnamese text in `i18n/vi.json` (the text is for children aged 6 to 11), and a teacher checks the science questions.

All text is in `i18n/vi.json` and `i18n/en.json`. This list gives the key of each text, so the reviewer can find it. After a change, run `npm test`.

## If you have one hour (#226)

These two lists are the most important questions of the first two stories. Each question comes first, and the text of the game comes after it. All other lines are in the sections below. An answer of one word ("yes", "no") helps already.

### For the person who knows the history

1. **May a legend and a true thing stand side by side in this way?** Each talk of a legend has the seal "Truyền thuyết", and each true note has the seal "Lịch sử". The narrator says after the dream: "Người xưa nghĩ trời tròn, đất vuông. Ngày nay ta biết Trái Đất tròn."
2. **Is the end of the second story honest?** "Truyện này kể từ đời xưa. Không ai biết chiếc bánh chưng đầu tiên có từ bao giờ." I say this because some researchers think that the cake is much younger than the kings Hùng.
3. **Who follows the king?** "Lang Liêu, con sẽ thay cha." The king gives Lang Liêu a hat with feathers like his own, keeps his own hat, and stays and eats with the others. The old text has no hat.
4. **Where do the brothers go?** "Còn các con, hãy đi xa, dựng làng mới khắp nơi." One goes to the sea, one to the mountains, and one to the east. The old text says that they guard the borders. The game does not say it.
5. **Is the eighteenth son right?** "Ta là con của vua Hùng, người con thứ mười tám." Some books tell it with another number.
6. **May the house of Lang Liêu stand at Dữu Lâu?** People of Việt Trì show his field there. The hall of the king stands on the hill Nghĩa Lĩnh.
7. **Is this sentence of the boatman right for that time?** "Ngã ba sông đây rồi! Sông Thao, sông Lô, sông Đà gặp nhau." Today the Đà comes in some kilometers above the Lô.
8. **What did a hall and a yard of that time look like?** The hall has a roof like a boat, stands on posts, and has a bronze drum with a sun before it. The king and his sons have feathers on their heads, as on the drums of Đông Sơn.
9. **Is ivory a good gift to show?** "Thuyền của anh ta kìa! Ngà voi với vỏ ốc đẹp quá." The old text says only "rare things of the mountains and of the sea".
10. **Is the torch with notches too much?** The child marks the hours on a torch, and people say "sáu giờ tối". I have no source for such a clock. The old word is "canh".
11. **Which things of Tết are too young for this time?** The game has no paper with writing, no lion, and no money envelopes. It has green leaves at the doors, a drum dance, peach blossom, and a bath with leaves of mùi.
12. **May bà tell the child about the long cake of the south?** "Người miền Nam gói bánh tét, tròn và dài." It is a word of today in a yard of the past.
13. **Is the part that we made clear enough?** The child, the evening at the mat of bà, the boat, the first cake that opens, and the monkeys are ours. The note in the game says only of the monkeys: "Trong truyện cổ không có lũ khỉ này. Mình thêm vào cho vui."
14. **Thánh Gióng: is each of these three things told as it must be?** The iron whip breaks, and Gióng takes the bamboo: "Theo truyền thuyết, Gióng nhổ những bụi tre bên đường." The whole village gives rice: "Theo truyền thuyết, cả làng góp gạo nuôi Gióng lớn lên để bảo vệ làng." The battle has soft balls, and nobody is hurt.
15. **Is the war shown with care for the children?** The soldiers of the Ân run away, and no soldier dies. No line speaks badly of a people of today.

### For the teacher of Vietnamese

1. **"Ta" and "em": is a young prince warm in this way?** "Ta chỉ có lúa với khoai. Ta chưa biết dâng món gì." "Em nhanh tay, lại tốt bụng. Em giúp ta được không?" Is "anh" and "em" better?
2. **Does each person speak in one way?** Bà says "bà" and "cháu". The boatman says "ông" and "cháu". The king says "ta" and "cháu" to the child, and Lang Liêu says "con" and "cha" to the king.
3. **Is this line of the king simple enough for a child of six?** "Món quý thì nhiều, mà món này nuôi được cả dân."
4. **Is this beautiful, or is it too much?** "Để nhân ở giữa, lá ôm bên ngoài." "Như cha mẹ ôm con vậy."
5. **Is the riddle of the dream good?** "Thứ gì nuôi cả mọi người, ăn mãi không chán?" The answers that do not fit get: "Hôm nay cá, mai lại cá. Ăn mãi thì chán!" and "Vàng đẹp thật, mà có ăn được đâu."
6. **Do the three points sound natural at a great moment?** "Con... con cảm ơn cha."
7. **Is the word "chày" clear with the picture?** "Xôi còn nóng. Em giã một chày, ta giã một chày!" The song is "Hò dô ta nào!" Is it right for this work?
8. **Are the words of the cut right?** "Mình cắt bằng lạt, không dùng dao. Em đặt lạt chia cho hai anh em nhé." "Vẫn bốn người ăn, mà giờ cắt kiểu khác. Cắt thế nào hả em?"
9. **Is the fraction said as in the school?** "Mỗi miếng là một phần tám. Em đếm cho đủ {p} nhé." The place {p} becomes for example "ba phần tám".
10. **Is the time said as in the school and at home?** "Luộc từ sáu giờ tối, đủ mười giờ thì bánh chín. Chỗ nào trên đuốc hả em?" "Cứ {n} thêm nước một lần." The place {n} becomes for example "hai tiếng".
11. **Is the comparison clear for grade 2?** "Hàng dài nhất hơn hàng ngắn nhất mấy hạt? Em nhặt phần hơn ra bát."
12. **Is the scale clear for grade 3?** "Gạo nhiều quá, xếp không hết. Một hạt trên khăn là {n} hạt trong bao nhé."
13. **Are the small words right?** "Suỵt! Có gì sột soạt ngoài kia..." "Tròn vo!" "Nhẹ hều! Có hai người có khác." "Mịn như mây rồi!"
14. **Do the lines after a wrong try stay kind?** "Ơ, gạo chảy ra chỗ hở kìa. Ta hốt lại nhé." "Kiểu này mình vừa cắt rồi. Em thử kiểu khác nhé." "Nhiều quá, ăn không hết đâu. Em lấy lại nhé."
15. **May a child teach the old woman?** "Lần này đến lượt cháu dạy bà nhé." Is this right, or must it be "chỉ cho bà"?
16. **Is one of these words only of one region?** The people of the north say "sợi lạt", "khay", "hốt", "bưng", and "quang". Which one does a child of the south not know?

## 1. Facts to check

- The legend of Thánh Gióng: the time of the sixth Hùng King (Hùng Vương thứ sáu), the village of Phù Đổng, the Ân army (quân Ân), the land of Văn Lang, the battle at the foot of Trâu Sơn mountain, Gióng rides to Sóc Sơn and rises to the sky, the golden bamboo (tre đằng ngà).
- In 2010, UNESCO listed the Gióng festival of Phù Đổng and Sóc temples as intangible cultural heritage (key `battle.boss.history`, with the History seal).
- Văn Miếu was built in 1070. Quốc Tử Giám opened in 1076. The stone steles of the doctors (tiến sĩ) are from 1484 (key `vanmieu.note`).
- The mentors of the callings: Chu Văn An (teacher, 14th century), Yết Kiêu (diver, 13th century), Tuệ Tĩnh (physician, 14th century), Thạch Sanh (folk tale). They are from later times than Era 1; they only show on the calling cards.
- The titles and their meanings (keys `title.*`). The order of the five titles in the game is not the historical order. See `QUESTIONS.md`, question 5.
- Science facts in the hand-written questions (keys `q.*`), for example: a spider has 8 legs, the Moon pulls the tides, most fresh water is ice.

- Names for Era 1: the text says "nhà làng" (village hall) and "thầy giáo" (teacher), because đình and thầy đồ are from much later times. Check these names (see `QUESTIONS.md`, question 24).
- The art must be correct for the time of each chapter (see `docs/ART.md`, section 7). A history reviewer checks the clothes, the hair, the houses on stilts, the boats, and the tools of Era 1.
- The looks of the people in the voxel world (`data/figures.json`, see `QUESTIONS.md`, question 39). A history reviewer checks each look for the time of the Hùng Kings:
  - The elder, the elder of Sóc Sơn, and the teacher wear long robes. The elder carries a staff, and the teacher a scroll.
  - The grandmother, the mother, and the healer wear a skirt; the mother wears a yếm. The grandmother carries a fan, and the healer a basket.
  - The smith has a bare top and a hammer. The woodcutter has an axe. The fisher has a nón and a net. The messenger has a head band and a drum.
  - Gióng as a hero wears grey armor with a head band and carries a staff.
  - The scouts and the soldiers of Ân wear helmets and carry blunt staffs. The general has a plume, a beard, and a staff.
  - The houses on stilts have thatch roofs with a ridge that curves up at the ends. The đình (nhà làng) has a vermilion ridge and bird-head finials, as on the Đông Sơn bronze drums.

- Tết in the world of Era 1 (the small joys of #12, `docs/WORLD.md`, "The world at rest"). The game shows Tết on two days of each game year, with no text. A history reviewer decides what stays for the time of the Hùng Kings:
  - Bánh chưng in a big pot over a fire in the yard of the đình (nhà làng). The legend of Lang Liêu puts bánh chưng in the time of the sixth Hùng King, so it can stay.
  - The red couplets (câu đối đỏ) on the door posts went (#223): they are from a much later time. A green leaf (lá dong) is on each post now.
  - Peach blossoms (hoa đào) on the trees. Is the peach blossom of Tết in the north from this time?
  - The lion dance (múa lân) went (#223): it came later. At noon a dancer goes around in steps to a drum, as the people on the bronze drums.
  - The other joys have no history question: a frog, ducklings, a kingfisher, a golden bamboo shoot (the golden bamboo of the legend of Gióng), a rainbow, puddles, footprints, a shooting star, and a firefly.

## 2. Sensitivity checks

- The game names "quân Ân" (the Ân army) and "tướng quân Ân" (the Ân general) as the legend does. It never names a people of today. Check each text in section 4.
- The word "giặc" (enemy, invader) is not used. Check that the texts stay fair.
- Defeated soldiers retreat. Creatures become calm. There is no blood and no death in the text.
- A note says that the soldiers followed orders and wanted to go home (keys `battle.soldier.note`, `dlg.giong.farewell.n1`).
- Check the art too: the enemy soldiers must not look like a caricature of any group (see `art/README.md`).

## 3. History notes (mark: History or Legend)

| Key | Vietnamese | English |
| --- | --- | --- |
| `battle.river.note` | Thuồng luồng là loài vật sống dưới sông trong truyện dân gian Việt Nam. | The thuồng luồng is a river creature in Vietnamese folk tales. |
| `battle.scouts.note` | Vào đời Hùng Vương thứ sáu, quân Ân kéo đến nước Văn Lang. Lính trinh sát đi trước để dò đường. | In the time of the sixth Hùng King, the Ân army came to the land of Văn Lang. Scouts went first to look at the roads. |
| `battle.soldier.note` | Lính quân Ân làm theo lệnh của vua và tướng. Nhiều người lính cũng nhớ nhà. | The Ân soldiers followed the orders of their king and generals. Many soldiers also missed their homes. |
| `battle.boss.note` (Legend) | Trận đánh ở chân núi Trâu Sơn. Ngày nay, hội Gióng ở Phù Đổng và Sóc Sơn nhớ ơn Thánh Gióng. | The battle was at the foot of Trâu Sơn mountain. Today, the Gióng festival at Phù Đổng and Sóc Sơn remembers Thánh Gióng. |
| `battle.boss.history` (History) | Năm 2010, UNESCO ghi danh hội Gióng là di sản văn hóa phi vật thể. | In 2010, UNESCO listed the Gióng festival as intangible cultural heritage. |
| `vanmieu.note` | Văn Miếu ở Thăng Long được xây năm 1070. Năm 1076, Quốc Tử Giám, trường đại học đầu tiên của Việt Nam, mở ở đây. Từ năm 1484, tên các tiến sĩ được khắc trên bia đá đặt trên lưng rùa. Trong trò chơi, em đi đến Văn Miếu để thi, dù truyện Thánh Gióng xảy ra từ rất lâu trước đó. | Văn Miếu in Thăng Long was built in 1070. In 1076, Quốc Tử Giám, the first university of Vietnam, opened here. From 1484, the names of the doctors were carved on stone steles on the backs of stone turtles. In the game, you travel to Văn Miếu for exams, but the story of Thánh Gióng is from much earlier. |

## 4. Enemies and battle texts

| Key | Vietnamese | English |
| --- | --- | --- |
| `enemy.river.name` | Thuồng luồng con | Little river serpent |
| `enemy.scout.name` | Lính trinh sát quân Ân | Ân army scout |
| `enemy.soldier.name` | Lính quân Ân | Ân army soldier |
| `enemy.general.name` | Tướng quân Ân | Ân army general |
| `battle.won.retreat` | [[an]] rút lui. Làng được bình yên. | The Ân soldiers retreat. The village is safe. |
| `battle.retreat` | {name} rút lui. | {name} retreats. |
| `battle.calm` | {name} đã bình tĩnh lại. | {name} is calm now. |
| `battle.river.intro` | Hai con [[thuongluong]] con đang quậy phá bờ sông. Hãy làm chúng bình tĩnh lại! | Two little [[thuongluong]] make trouble on the river bank. Help them calm down! |
| `battle.scouts.intro` | Hai người lính trinh sát [[an]] cầm đuốc đứng ngoài cổng làng. | Two Ân scouts with torches stand outside the village gate. |
| `battle.soldier.intro` | Một người lính [[an]] chặn đường ở cánh đồng. | A soldier of the Ân army blocks the path in the field. |
| `battle.boss.intro` | Tướng [[an]] đứng ở chân núi Trâu Sơn. Gióng cưỡi ngựa sắt đến bên em. | The Ân general stands at the foot of Trâu Sơn mountain. Gióng rides the iron horse to your side. |
| `battle.patrol.intro` | Một người lính trinh sát [[an]] quay lại dò đường. | An Ân scout came back to look around. |

## 5. Legend dialogues (mark: Legend)

| Key | Vietnamese | English |
| --- | --- | --- |
| `dlg.grandma.intro.n1` | Ngày xưa, vào đời [[hungvuong]] thứ sáu, ở làng [[phudong]] có một em bé tên là {name}. | Long ago, in the time of the sixth [[hungvuong]], a child named {name} lived in the village of [[phudong]]. |
| `dlg.messenger.call.n1` | Một sứ giả của nhà vua đứng trước [[dinh]]. Dân làng kéo đến nghe. | A messenger of the king stands in front of the [[dinh]]. The villagers come to listen. |
| `dlg.messenger.call.n2` | Hỡi dân làng! [[an]] đang kéo đến bờ cõi nước ta. Nhà vua tìm người tài giỏi để giúp nước! | People of the village! [[an]] is coming to our land. The king is looking for able people to help the country! |
| `dlg.messenger.call.n3` | Làng ta chỉ có dân thường. Chúng ta làm ruộng, rèn sắt, đánh cá. Ai giúp được đây? | We are ordinary people. We farm, we work iron, and we fish. Who can help? |
| `dlg.messenger.call.n4` | Mọi người ơi! Bé Gióng nhà tôi vừa nói câu đầu tiên! {name}, cháu đến nhà bác ngay nhé! | Everyone! My little Gióng just spoke for the first time! {name}, please come to our house now! |
| `dlg.giong.speaks.n1` | Gióng đã ba tuổi mà chưa biết nói, chưa biết cười. Nhưng hôm nay, khi nghe tiếng sứ giả, Gióng bỗng cất tiếng nói. | Gióng was three years old. He could not speak or laugh. But today, when he heard the messenger, he spoke. |
| `dlg.giong.speaks.n2` | Mẹ ơi, mẹ mời sứ giả vào đây. Con sẽ đi giúp nước, giữ làng. | Mother, please ask the messenger to come in. I will go and help the country and protect our village. |
| `dlg.giong.speaks.n3` | Xin nhà vua làm cho con một con ngựa sắt, một bộ áo giáp sắt và một cây roi sắt. | Ask the king to make me an iron horse, an iron armor, and an iron whip. |
| `dlg.giong.speaks.n4` | Con ta nói được rồi! Nhưng ngựa sắt thì ai làm được đây? | My son can speak! But who can make an iron horse? |
| `dlg.giong.speaks.n5` | {name} ơi, bạn giúp các bác thợ rèn nhé. Mình sẽ kể cho bạn nghe về sắt và lửa. | {name}, please help the smiths. I will tell you about iron and fire. |
| `dlg.giong.speaks.n6` | Sắt rất cứng. Nhưng trong lửa thật nóng, sắt mềm ra, và thợ rèn uốn được nó. | Iron is very hard. But in a very hot fire, iron gets soft, and the smith can shape it. |
| `dlg.giong.speaks.n7` | Rồi thợ rèn nhúng sắt nóng vào nước. Xèo! Hơi nước bay lên, và sắt cứng lại. | Then the smith puts the hot iron into water. Hiss! Steam goes up, and the iron gets hard again. |
| `dlg.giong.speaks.n8` | Hãy nhớ: lửa làm tan băng, nước dập tắt lửa, lửa gặp nước thì thành hơi nước. Phép lửa và phép nước sẽ giúp bạn. | Remember: fire melts ice, water puts out fire, and fire and water make steam. Fire magic and water magic will help you. |
| `dlg.giong.speaks.n9` | Bác thợ rèn cần 6 miếng sắt. Có quặng sắt trong rặng tre và bên bờ sông. Bạn trả lời thử hai câu này nhé! | The smith needs 6 pieces of iron. There is iron ore in the bamboo and by the river. Now try these two questions! |
| `dlg.giong.rice.n1` | Từ hôm đó, Gióng lớn nhanh như thổi. Cơm ăn mấy cũng không no, áo vừa mặc đã chật. | From that day, Gióng grew very fast. He was always hungry, and new clothes were soon too small. |
| `dlg.giong.rice.n2` | Nhà bác không đủ gạo. Cả làng góp gạo nấu cơm cho Gióng. Cháu giúp bác đếm các nia cơm nhé! | We do not have enough rice. The whole village shares rice for Gióng. Please help me count the baskets of rice! |
| `dlg.giong.grown.n1` | Gióng vươn vai một cái, bỗng thành một chàng trai cao lớn. Gióng mặc áo giáp sắt, cầm roi sắt, nhảy lên ngựa sắt. | Gióng stretched, and suddenly he was a tall young man. He put on the iron armor, took the iron whip, and jumped onto the iron horse. |
| `dlg.giong.grown.n2` | Cảm ơn {name} và cả làng! Giờ mình đi giữ làng. Bạn đi cùng mình chứ? | Thank you, {name}, and thank you, everyone! Now I go to protect the village. Will you come with me? |
| `dlg.giong.grown.n2.c1` | Có! Mình đi cùng bạn. | Yes! I will come with you. |
| `dlg.giong.grown.n3` | Hai người lính [[an]] đang ở cánh đồng phía đông, ngoài cổng làng. Ta cùng đẩy lùi họ nhé. | Two soldiers of [[an]] are in the fields to the east, outside the village gate. Let us push them back together. |
| `dlg.giong.ready.n1` | Hai người lính [[an]] ở ngoài cánh đồng phía đông. Chạm vào họ để bắt đầu. Mình đi cùng bạn! | Two soldiers of [[an]] are in the fields to the east. Tap them to start. I am with you! |
| `dlg.giong.boss.n1` | Tướng [[an]] đang ở chân núi Trâu Sơn, phía đông bắc. Ta cùng đến đó! | The general of [[an]] is at the foot of Trâu Sơn mountain, to the northeast. Let us go there together! |
| `dlg.staff.breaks.n1` | Rắc! Cái roi sắt gãy làm đôi! | Crack! The iron whip breaks in two! |
| `dlg.staff.breaks.n2` | {name} ơi, tìm cho mình một cây tre thật chắc! | {name}, find me a strong bamboo! |
| `dlg.bamboo.found.n1` | Gióng nhổ bụi tre bên đường. Cây tre dẻo dai, không gãy! | Gióng pulls up the bamboo by the road. The bamboo bends, but it does not break! |
| `dlg.giong.farewell.n1` | Tướng [[an]] và quân lính rút về nước. Họ cũng mong được về nhà với gia đình. | The Ân general and his soldiers went back to their own land. They also wanted to go home to their families. |
| `dlg.giong.farewell.n2` | Cảm ơn {name}. Bạn đã giúp mình bằng cả trí óc và sức mạnh. | Thank you, {name}. You helped me with your mind and your strength. |
| `dlg.giong.farewell.n3` | Gióng cưỡi ngựa sắt lên đỉnh núi Sóc Sơn, rồi bay lên trời. Dân làng nhớ ơn, gọi Gióng là [[giong]]. | Gióng rode the iron horse to the top of Sóc Sơn mountain, and then he rose into the sky. The people remembered him and called him [[giong]]. |
| `dlg.giong.farewell.n4` | Truyền thuyết kể rằng lửa từ miệng ngựa sắt làm vàng những bụi tre bên đường. Đó là tre đằng ngà. | The legend says that the fire of the iron horse turned the bamboo by the road yellow. People call it tre đằng ngà, golden bamboo. |
| `dlg.giong.farewell.n5` | Làng ta bình yên rồi. Giờ cháu hãy đến [[vanmieu]] để thi. Đi về phía nam, qua cầu. | Our village is safe now. Now go to [[vanmieu]] for the exam. Go south, over the bridge. |

## 6. Mentors, titles, and meanings of names

| Key | Vietnamese | English |
| --- | --- | --- |
| `calling.scholar.mentor` | Người thầy: Chu Văn An | Mentor: Chu Văn An |
| `calling.smith.mentor` | Người thầy: những thợ rèn làm ngựa sắt | Mentor: the smiths of the iron horse |
| `calling.fisher.mentor` | Người thầy: Yết Kiêu | Mentor: Yết Kiêu |
| `calling.healer.mentor` | Người thầy: Tuệ Tĩnh | Mentor: Tuệ Tĩnh |
| `calling.woodcutter.mentor` | Người thầy: Thạch Sanh | Mentor: Thạch Sanh |
| `title.play` | Chơi tiếp: {name} | Play: {name} |
| `title.new` | Tạo anh hùng mới | Make a new hero |
| `title.nguoi-tai.name` | Người tài | Person of talent |
| `title.tu-tai.name` | Tú tài | Tú tài |
| `title.cu-nhan.name` | Cử nhân | Cử nhân |
| `title.tien-si.name` | Tiến sĩ | Tiến sĩ |
| `title.bang-nhan.name` | Bảng nhãn | Bảng nhãn |
| `title.trang-nguyen.name` | Trạng nguyên | Trạng nguyên |
| `title.nguoi-tai.about` | Người được sứ giả của nhà vua thử tài và gọi là người tài. | A person whom the messenger of the king tested and named a person of talent. |
| `title.tu-tai.about` | Danh hiệu đầu tiên của người học. | The first title of a scholar. |
| `title.cu-nhan.about` | Người đỗ kỳ thi Hương. | A person who passed the regional exam (thi Hương). |
| `title.tien-si.about` | Người đỗ kỳ thi Hội và thi Đình. | A person who passed the national exams (thi Hội and thi Đình). |
| `title.bang-nhan.about` | Người đỗ thứ hai ở kỳ thi Đình. | The person in second place at the palace exam (thi Đình). |
| `title.trang-nguyen.about` | Người đỗ đầu kỳ thi Đình. Cần đỗ cả năm thời đại. | The person in first place at the palace exam (thi Đình). It needs a pass in all five eras. |

Short meanings of names in English mode (the first time a name shows):

| Key | Vietnamese | English |
| --- | --- | --- |
| `gloss.vanmieu.meaning` | Văn Miếu | the Temple of Literature |
| `gloss.phudong.meaning` | Phù Đổng | Gióng's village |
| `gloss.giong.meaning` | Thánh Gióng | Saint Gióng, a hero of legend |
| `gloss.hungvuong.meaning` | Hùng Vương | a Hùng King, one of the first kings of Vietnam in legend |
| `gloss.thanglong.meaning` | Thăng Long | the old name of Hà Nội |
| `gloss.dinh.meaning` | nhà làng | the big house on stilts where the village meets |
| `gloss.tutai.meaning` | Tú tài | the first scholar title |
| `gloss.song.meaning` | Sóng | Wave |
| `gloss.tre.meaning` | tre | bamboo |
| `gloss.vanvo.meaning` | văn võ song toàn | complete in both learning and strength |
| `gloss.nghe.meaning` | nghề | a calling, the work of your life |
| `gloss.an.meaning` | quân Ân | the army of the Ân kingdom in the legend |
| `gloss.thuongluong.meaning` | thuồng luồng | a river serpent of Vietnamese folk tales |
| `gloss.nghecalf.meaning` | Nghé | a young water buffalo |

## 7. Questions about the legend

| Key | Vietnamese | English |
| --- | --- | --- |
| `q.legend.bamboo.prompt` | Khi roi sắt gãy, Thánh Gióng dùng gì? | When the iron whip broke, what did Thánh Gióng use? |
| `q.legend.bamboo.hint` | Cây này mọc quanh mọi làng Việt. | This plant grows around every Vietnamese village. |
| `q.legend.bamboo.explain` | Theo truyền thuyết, Gióng nhổ những bụi tre bên đường. | In the legend, Gióng pulled up bamboo by the road. |
| `q.legend.bamboo.c1` | Những bụi tre | Bamboo |
| `q.legend.bamboo.c2` | Cái lưới đánh cá | A fishing net |
| `q.legend.bamboo.c3` | Nồi cơm | A rice pot |
| `q.legend.smiths.prompt` | Ai làm ngựa sắt cho Gióng? | Who made the iron horse for Gióng? |
| `q.legend.smiths.hint` | Họ làm việc bên lò lửa và cái đe. | They work with fire and an anvil. |
| `q.legend.smiths.explain` | Thợ rèn nung sắt và làm ngựa sắt, áo giáp sắt và roi sắt. | The smiths heated iron and made the horse, the armor, and the staff. |
| `q.legend.smiths.c1` | Những người thợ rèn | The smiths |
| `q.legend.smiths.c2` | Những người đánh cá | The fishers |
| `q.legend.smiths.c3` | Đàn chim | The birds |
| `q.legend.village.prompt` | Làng của Gióng tên là gì? | What was the name of Gióng's village? |
| `q.legend.village.hint` | Em đang ở làng này. | You are in this village now. |
| `q.legend.village.explain` | Gióng ở làng Phù Đổng. Ngày nay làng thuộc Hà Nội. | Gióng lived in the village of Phù Đổng. Today it is part of Hà Nội. |
| `q.legend.village.c1` | Phù Đổng | Phù Đổng |
| `q.legend.village.c2` | Bạch Đằng | Bạch Đằng |
| `q.legend.village.c3` | Hồ Gươm | Hồ Gươm |
| `q.legend.storm.prompt` | Cây tre làm gì khi có bão? | What does bamboo do in a storm? |
| `q.legend.storm.hint` | Tên của trò chơi này nghĩa là cây tre. | The name of this game means bamboo. |
| `q.legend.storm.explain` | Tre dẻo. Tre uốn cong trong bão rồi đứng thẳng lại. | Bamboo bends in a storm. Then it stands up again. |
| `q.legend.storm.c1` | Uốn cong nhưng không gãy | It bends and does not break |
| `q.legend.storm.c2` | Bay đi mất | It flies away |
| `q.legend.storm.c3` | Biến thành sắt | It turns into iron |
| `q.legend.rice.prompt` | Cả làng nấu cơm cho Gióng ăn. Vì sao? | The whole village cooked rice for Gióng. Why? |
| `q.legend.rice.hint` | Mọi người cùng góp sức. | Everyone helped together. |
| `q.legend.rice.explain` | Theo truyền thuyết, cả làng góp gạo nuôi Gióng lớn lên để bảo vệ làng. | In the legend, all the people shared their rice, so Gióng grew up fast to protect the land. |
| `q.legend.rice.c1` | Để Gióng lớn nhanh, bảo vệ làng | So he could grow strong and protect the village |
| `q.legend.rice.c2` | Chỉ để ăn Tết | Only for a festival |
| `q.legend.rice.c3` | Để bán lấy tiền | To sell it |

## 8. All other Vietnamese text

All other keys in `i18n/vi.json` also need a language review. The table shows the groups of keys and the number of texts in each group.

| Group | Texts | What it is |
| --- | --- | --- |
| `app.*` | 2 | Game name and tagline |
| `calling.*` | 30 | Callings |
| `create.*` | 15 | Hero creation |
| `dlg.*` | 98 | Dialogues |
| `ex.*` | 25 | Worked examples |
| `exam.*` | 14 | Văn Miếu exams |
| `friend.*` | 4 | Creature friend |
| `gloss.*` | 28 | Names and short meanings |
| `hint.*` | 33 | Hints after a mistake |
| `home.*` | 12 | The home of the hero |
| `item.*` | 4 | Items |
| `lang.*` | 2 | Language names |
| `lesson.*` | 1 | Lesson title |
| `map.*` | 11 | Signs and places on the map |
| `mark.*` | 2 | Legend and History marks |
| `mastery.*` | 4 | Mastery states |
| `npc.*` | 17 | Names of people |
| `parent.*` | 82 | Parent area |
| `place.*` | 7 | Place value names |
| `practice.*` | 5 | Practice with the teacher |
| `praise.*` | 5 | Praise |
| `prob.*` | 30 | Math problem prompts |
| `q.*` | 408 | Hand-written questions (science, legend): prompt, choices, hint, explanation |
| `quest.*` | 22 | Quest goals |
| `share.*` | 1 | The share of the loot after a raid |
| `quiz.*` | 9 | Question screens |
| `shape.*` | 6 | Shape names |
| `skill.*` | 39 | Skill names (parent page) |
| `state.*` | 3 | Element states |
| `subject.*` | 4 | Subject names |
| `time.*` | 6 | Time limit |
| `title.*` | 12 | Scholar titles |
| `trial.*` | 1 | The Five Trials |
| `ui.*` | 21 | Buttons and messages |
| `vanmieu.*` | 6 | Văn Miếu |

Total: 996 texts in each language.

## 8. Texts changed after the audit of the first slice

- `dlg.elder.intro.n1`: "năm người tài giỏi" in place of "năm người thợ giỏi", because the teacher is not a worker (thợ).
- `trial.*.done`: the end text of each trial names the topics of the questions that the player answered (param `{topics}`, the names of the skills).
- `dlg.river.friends.*`: the young buffalo Nghé comes with the hero after the river battle. Sóng can come too, or stay with the river.
- `quest.*`: shorter quest texts for the quest bar.
- `grade.*`: the names of the grades, with "lớp Chồi" (Pre-K) and "lớp Lá" (K).
- `battle.won.retreat`, `battle.boss.intro`, `dlg.giong.boss.n1`, `dlg.giong.farewell.n1`: the glossary name of `[[an]]` is "quân Ân", so the text says "Tướng [[an]]" ("Tướng quân Ân") and "[[an]] rút lui" ("Quân Ân rút lui"), with no word two times.
- `title.new`, `create.look`, `dlg.grandma.intro.n1`, `dlg.grandma.intro.n2`, `dlg.giong.silent.n1`, `dlg.river.friends.n3`, `dlg.river.friends.n4`, `dlg.river.friends.n6`: the player is the hero. The narrator speaks to the player as "em" (English: "you").
- `friend.name.title`, `friend.name.note`, `dlg.river.friends.n2.c1`, `dlg.river.friends.n5.c1`: the player gives a name to Nghé and Sóng.
- `battle.guard.shield`: the line that tells that an enemy raises a number shield.
- `parent.tab.learning` and `research.*`: the learning tab of the parent area (the researcher view and the shared summary), for parents. The texts must be plain, and they must not judge the child.
- `world.bridge.long`: the fisher calls out when a plank is too long and sticks out past the far end of the bridge. The line must not name a number or a math operation.

- The rule of the world (checked by the stories, `docs/STORIES.md`): no text in the village or a raid has a digit, an operator, or a question mark. These texts changed: `dlg.grandma.intro.n3`, `dlg.elder.trials.wait.n1`, `dlg.fisher.trial.n1`, `dlg.teacher.practice.n1`, `dlg.smith.need.iron.n1`, `dlg.smith.forge.n1`, `dlg.woodcutter.ore.n1`, `dlg.grandma.home.n1`, `dlg.giong.wait.n1`, `dlg.messenger.call.n3`, `dlg.giong.speaks.n4`, `dlg.giong.speaks.n9`, `dlg.giong.grown.n2`, `dlg.scouts.won.n1`, and `map.ore.found`. A question became a statement, and a number became a word ("sáu", "six"). The found ore does not say its number: the iron flies to its counter in the HUD. Please check that the Vietnamese lines still sound natural.

## 9. Found by the stories

- A long tap walk through the village (for example from the north road to the west road of Phù Đổng) stops with the event `stuck` when a person stands on the way, and the hero waits there. The child can tap again. This was so before the stories; see question 60.
- The Five Trials as work (#4): `dlg.teacher.trial.n1`, `dlg.smith.trial.n1`, `dlg.fisher.trial.n1`, `dlg.healer.trial.n1`, and `dlg.woodcutter.trial.n1` now say the work in words; the new `dlg.*.trial.done.n1` lines name the calling; `num.2` to `num.10` are the number words that the talks use. The old texts of the trial screens (`trial.title`, `trial.*.done`) are gone. Please check the names of the herbs (ngải cứu, tía tô, rau má) and the words đăng (a fish trap of stakes), phao, and lạt (a straw band).

## 10. The raids

The battle screen is gone, and its texts too (`battle.*` and `enemy.*`). New and changed texts for the raids (#5), in `i18n/vi.json` and `i18n/en.json`:

- `raid.scouts.intro`, `raid.patrol.intro`, `raid.river.intro`, `raid.soldier.intro`, `raid.boss.intro`: the line before each raid. It tells where the enemies come from, with no rule and no numeral.
- `raid.lost`: after a lost raid ("Quân giặc lấy một ít đồ rồi đi. Chúng có thể quay lại.").
- `history.giong.festival`: the fact of history after the boss, with its year (question 74: the digit law does not check `history.*` keys and place names).
- `raid.river.note`, `raid.scouts.note`, `raid.soldier.note`, `raid.boss.note`: the notes of the old battles, with the same text and a new name.

Please check the words ngã tư (the crossroads), đuốc (a torch), bẫy (a trap), and cái ná (the slingshot), and whether "thuồng luồng con" reads well for a small river creature.

### The raids after the review (#5)

- `raid.tool.sling`, `raid.tool.gate`, `raid.tool.traps` (the elder), and `raid.tool.helpers`, `raid.tool.nghe`, `raid.tool.water`, `raid.tool.fire`, `raid.tool.lightning` (the smith): one line the first time that a tool comes. The elder and the smith call the child "cháu".
- `raid.trap.ask` ("Đặt một cái bẫy ở cột {post}.") with `ord.1` to `ord.4` ("thứ nhất" to "thứ tư"; "first" to "fourth").
- `raid.scouts.pause`, `raid.river.pause`, `raid.soldier.pause`, `raid.boss.pause`: the line of the map in a raid.
- `raid.river.intro` now says that the serpents are hungry and that the child throws rice balls ("nắm cơm").

## 11. The work of the story (#6)

The crafting screen of the iron horse is gone, and its texts too (`craft.*` and `element.*`). New and changed texts, in `i18n/vi.json` and `i18n/en.json`:

- `dlg.giong.rice.n2`: the mother says the work: carry the trays to the pot; each ten bowls, Gióng grows one head taller.
- `dlg.smith.forge.n1` and `dlg.smith.forge.n2`: the smith takes the iron, adds old iron, and says the work: "exactly {lumps} lumps" in the forge, then the bellows, then the water. `dlg.smith.horse.n1`: the iron horse is ready (the old text of `craft.horse.done`).
- `dlg.woodcutter.staffs.n1`, `dlg.woodcutter.staffs.n2`, and `dlg.woodcutter.staffs.done.n1`: the bamboo staffs for the men of the village; the rings of the stem are the same distance apart ("có đốt cách đều nhau"; a half block is a unit of the engine, not a word for a child, #51), and each slash cuts at once. `quest.defend.staffs`: the goal in the quest bar.
- `share.start`: the line before the share of the loot ("Hãy chia đều cho cháu, Nghé và Gióng.").

Please check the words ống bễ (the bellows), đốt (a ring of the bamboo), and whether "chia đều" reads well for a child of 6.

## 12. The generated land and the small events (#7)

New texts, in `i18n/vi.json` and `i18n/en.json`:

- `num.1` to `num.30`: the number words that the people of the events say ("một" to "ba mươi"; "one" to "thirty"). Please check "hai mươi mốt", "hai mươi lăm", and "mười lăm".
- The cart stuck on the road: `event.cart.start` ("Bánh xe bò của bác sa xuống bùn rồi. Cái hố cần {need} hòn đá. ..."), `event.cart.short`, `event.cart.over`, `event.cart.done`. The carter calls the child "cháu".
- The flood on a field: `event.flood.start` ("... Phải tát {need} thùng nước ra mương. ..."), `event.flood.short`, `event.flood.over`, `event.flood.done`. Please check "tát nước" (to bail water) and "mương" (a ditch).
- The market day: `event.market.start` ("Hôm nay có phiên chợ. Một nắm cơm giá {need} đồng. ..."), `event.market.short`, `event.market.over`, `event.market.done`, `event.market.poor`. See `QUESTIONS.md`, question 91: coins and the market in the time of the Hùng Kings.
- The lost ducks: `event.duck.start` ("Đàn vịt của cô có {need} con, mà vài con lạc mất rồi. ..."), `event.duck.short`, `event.duck.over`, `event.duck.done`.

Facts and looks to check:

- The generated hamlets (`docs/WORLD.md`, "One continuous world") have no names and are not historical places. A history reviewer checks their houses on stilts, the areca palms (cây cau), the boats with a cover (mui), and the clothes of the villagers from parts (`villagers` in `data/figures.json`): shirts and trousers or skirts, a nón or a head band.
- The real directions of the story places of Era 1 on the plane of the region (`data/world/land-giong.json`): Núi Trâu to the east-northeast, Sóc Sơn to the north-northwest, and Văn Miếu to the west-southwest of Phù Đổng, over the Đuống and the Hồng. The Đuống flows west from Phù Đổng and joins the Hồng north of the ferry.
- The real hills (`docs/WORLD.md`, "One continuous world"): Núi Trâu is the line of low hills near Châu Cầu in Quế Võ (#27; the highest top in the SRTM tiles at 106.230 E, 21.140 N, about 71 m), with the fields at its foot (before #27 it was Núi Dạm, at 106.100 E, 21.145 N, about 130 m); the hill of Sóc Sơn is núi Vệ Linh with Đền Sóc (the top at 105.825 E, 21.290 N, about 262 m). Please check that these are the right hills.
- After the review: the suggested lines are in: `event.cart.start` ("Bánh xe bò của bác lún xuống bùn rồi. Phải chèn {need} hòn đá vào hố mới được. ..."), `event.flood.start` ("Mưa to quá, ruộng của cô ngập rồi. Phải đổ {need} thùng nước ra mương. Cháu xách nước ra mương, rồi gọi cô nhé.") and `event.flood.short`. New: `event.duck.start` ("Đàn vịt của cô có {need} con, con nào cũng lông trắng, đầu xanh. Vài con lạc mất rồi. Vịt lông nâu là vịt nhà khác đấy. ...") and `event.duck.over` ("Vịt lông nâu là vịt nhà khác, cháu ạ. Cô thả nó về nhà nó nhé."). The story `event-duck` has a new about line.
- The round roof of the hamlets (a low dome of thatch, from the houses on the bronze drums) and the big jar of water by a pond: please check the look.
- The story `climb-nui-trau` (new text in `tests/stories/climb-nui-trau.json`): "Từ sân dưới chân núi Trâu, đi theo đường mòn lên đỉnh núi: đường mòn lượn theo sườn núi, qua rừng và vách đá." Please check "đường mòn" (a path) and "vách đá" (a rock face).


## 13. The continuous world (#18)

New texts, in `i18n/vi.json` and `i18n/en.json`. The hero says them at an edge of the world, once in a game day for each edge:

- `edge.sea`: "Biển sâu quá." ("The sea is too deep."), at the deep sea, after the hero wades to the knee and takes two steps back.
- `edge.mist`: "Phía nam còn mù sương." ("The south is still in the mist."), at the south end of the land of the era (18° N in Era 1).
- `edge.mist.far`: "Phía trước còn mù sương." ("The land ahead is still in the mist."), at the land of another country.

New about lines of the stories (in `tests/stories/`):

- `walk-soc-son`: "Đi bộ từ đình Phù Đổng lên đỉnh núi Sóc Sơn, theo con đường về phía bắc, không qua cửa chuyển cảnh nào; Nghé đi theo suốt đường." Please check "cửa chuyển cảnh" (a change of scene).
- `sea-edge`: "Ở bờ biển phía đông: em lội ra chỗ nước ngang gối, rồi dừng lại, quay lại hai bước: biển sâu quá. Nghé đứng lại trên bờ. Câu nói chỉ hiện một lần trong ngày."
- `mist-edge`: "Ở cuối phía nam của vùng đất thời này: em đi vào màn sương, bước chậm lại; Nghé dừng lại và kêu; em quay lại hai bước: phía nam còn mù sương."
- `save-chunks`: "Bản lưu giữ những gì đã thay đổi ở từng vùng: chặt một cây, đi xa bốn vùng rồi quay lại, lưu và mở lại. Cây vẫn không còn, và không có gì khác thay đổi." Please check "vùng" for a chunk of the world.

New texts after the review of #18:

- `world.market.north`, `.south`, `.east`, `.west`: "Hôm nay xóm phía bắc có phiên chợ đấy." ("There is a market today in the hamlet to the north."), and the same for the south, the east, and the west. A person in Phù Đổng says it on a market day, one time in a day.
- `map.ferry.river`: "Bác lái đò chở em và [[nghecalf]] qua sông." ("The ferryman takes you and the calf across the river in his boat."), at a ferry where a road of the land crosses a big river.

New about lines of the stories after the review:

- `ferry`: "Ở bến sông Hồng: chiếc đò chở em và Nghé sang sông, không qua cảnh chuyển nào; đò đi trên mặt nước, rồi cả hai bước lên bờ bên kia. Em quay lại bến, và đò chở em về."
- `market-crier`: "Hôm nay là phiên chợ của xóm phía đông: bà ở làng chào em và nói có chợ. Em đi về phía đông, tới sân của xóm, và người bán hàng đang đợi ở đó."
- `pot-far`: "Em làm vỡ một cái vò, rồi đi xa. Trong đêm, vò được thay mới, cả khi em ở xa; sáng hôm sau em quay lại và thấy vò mới."

Facts to check:

- The south edge of Era 1 follows the crest of the Hoành Sơn range (Đèo Ngang), near 18° N, between Hà Tĩnh and Quảng Bình. See `QUESTIONS.md`, question 99.
- The rivers of Era 1 on the plane: the Hồng, the Đuống, the Thái Bình, the Bạch Đằng, the Mã, and the Cả, each with a width from its size. The Hồng has ferries, and a smaller river has a ford or a bamboo bridge. See `QUESTIONS.md`, question 103.
- The line of the land of Era 1 at 18° N (near Hà Tĩnh and Quảng Bình): the land of Văn Lang in the legends reaches about there. See `QUESTIONS.md`, question 99.
- The scale: one cell is 45 m of real land, and the story places stand at their real places (the đình of Phù Đổng, núi Vệ Linh, Núi Trâu, Văn Miếu). See `docs/WORLD.md`, "The scale".

## 14. The faces and the hair (#19)

No new texts. Please check the hair styles of the people for the time of the Hùng Kings (`docs/ART.md`, section 15): a fringe parted on the side (`short`), the hair pulled back to a knot on the crown with a red tie (`topknot`), long hair with a part in the middle, two braids with red ties, a low bun with a pin, and the tuft of a child (trái đào) on a short crop. The grey hair of grandma and the healer is a bun; the elders with a beard have short grey hair.

## 15. The ground (#20)

No new texts. Please check the ground of the Red River delta for the time of the Hùng Kings (`docs/ART.md`, section 18): earth roads with wheel ruts on low banks through the paddies, village paths and yards of packed earth, mounds (gò) with bamboo or a tree among the paddies, and short ditches (mương) of still water. The paths were of brick first; bricks are later than the time (the brick tombs of the Red River region are of the Han time), so the paths are packed earth now. I keep the carts and their ruts.

## 16. Xóm Ruộng and the planting (#22)

New texts to check (keys in `i18n/vi.json` and `i18n/en.json`):

- The place and the people: `place.xomruong`, the names of the people (now by the region and the era, section on #38), and the one line of each person who is not ready yet (`dlg.duck-girl.idle.n1`, `dlg.fisher-uncle.idle.n1`, `dlg.drummer.idle.n1`).
- The planter: `dlg.planter.trial.n1` (the start), `plant.wait`, `plant.exact` (the total as a word: "{n} cây, vừa đủ!"), `plant.turned`, `plant.few`, `plant.many`, `plant.choose.no`, `plant.divide.few`, `plant.divide.many`, the ends of a set (`dlg.planter.set.field.n1`, `dlg.planter.set.noon.n1`, `dlg.planter.set.rain.n1`, `dlg.planter.practice.end.n1`), the small events (`plant.event.*`), and the picture of the mentor (`mentor.picture.planter`).
- The number words from 31 to 150 (`num.31` to `num.150`): "mốt" after twenty, "lăm" for five after ten, "lẻ" after a hundred ("một trăm lẻ năm").
- The practice links: `practiceLink.cay-lua.*` and `practiceLink.xom-ruong.*`; the parent page: `parent.facts*`.

Facts to check:

- Xóm Ruộng is not a historical place, and its people are not real people. Rice planting by hand from bundles of seedlings (bó mạ) from a seedbed (ruộng mạ), and the planting song (hò cấy), are old customs of the Red River delta; please check the clothes and the tools of the planter for the time of the Hùng Kings (`docs/ART.md`).
- The bronze drum (trống đồng) in the đình yard: the drums of the Đông Sơn culture are from the time of the Hùng Kings; the đình itself is a later building (see question 24 in `QUESTIONS.md`).


## 17. The ducks, the fish traps, the drum dance, and the feast (#23)

New texts to check (keys in `i18n/vi.json` and `i18n/en.json`):

- The duck girl: `dlg.duck-girl.trial.n1`, `ducks.show.groups`, `ducks.show.double`, `ducks.show.mixed`, `ducks.exact`, `ducks.few`, `ducks.many`, the ends of a set (`dlg.duck-girl.set.done.n1`, `dlg.duck-girl.set.stop.n1`, `dlg.duck-girl.practice.end.n1`). She says "chị" and the child is "em".
- The fisher uncle: `dlg.fisher-uncle.trial.n1`, `traps.need`, `traps.need.given`, `traps.exact`, `traps.few`, `traps.many`, `traps.wait`, the ends of a set (`dlg.fisher-uncle.set.*`, `dlg.fisher-uncle.practice.end.n1`).
- The old drummer: `dlg.drummer.trial.n1`, `drum.show.one`, `drum.show.middle`, `drum.show.two`, `drum.clean`, `drum.done`, `drum.wait`, the ends of a set (`dlg.drummer.set.*`, `dlg.drummer.practice.end.n1`).
- The small events (`hamlet.event.duck-runs`, `hamlet.event.kingfisher`, `hamlet.event.child-joins`), the lines that point to another station (`hamlet.point.*`), the feast (`hamlet.feast`), and the lines of the mentors (`mentor.ducks.mark`, `mentor.traps.*`, `mentor.drum.mark`, `mentor.picture.duck-girl`, `mentor.picture.fisher-uncle`, `mentor.picture.drummer`).
- The practice links: `practiceLink.cho-vit-an.*`, `practiceLink.dat-lo.*`, `practiceLink.mua-trong.*`.
- Removed: the one line of each person who was not ready (`dlg.duck-girl.idle.n1`, `dlg.fisher-uncle.idle.n1`, `dlg.drummer.idle.n1`).

Facts to check:

- The fish trap (lờ) of bamboo, the small weir of bamboo across a stream, and feeding ducks from a trough are old customs of the Red River delta. The sizes of the traps (two, five, and ten fish, shown by rings) are a picture for the game, not a real measure.
- The feast of the new rice (lễ cơm mới) is an old custom after the harvest; in the game it comes when the table has eggs, fish, and the new rice, on any day of the year.
- The bronze drum (trống đồng) and a dance to it: the drums of the Đông Sơn culture show dancers with feathers. The dancers of the game wear the clothes of the hamlet; please check them for the time of the Hùng Kings (`docs/ART.md`).

## 18. Taps, the action button, and the next step (#31)

New texts to check (keys in `i18n/vi.json` and `i18n/en.json`):

- The action button: `ui.action` (its name for a screen reader; the button itself has a picture and no words) and the help of the keys `ui.keys` (E does the hands, as the action button; Space jumps).
- The first step that a person shows at the start of a task: `mentor.first` ("Watch: take one from the heap there, and put it here."), `mentor.first.back` ("Như thế này nhé.", when the person takes the thing back), `mentor.first.you` (after it), and the lines of the tasks with no heap: `mentor.woodcutter.first`, `mentor.ducks.first`, `mentor.drum.first`. These lines are common to many people: check that they fit the teacher, the smith, the healer, and the fisher, who say "cháu" to the child elsewhere.

## The names of the people by the region and the era (#38)

People of a village are called by a word of kinship to the child and the order of birth in the family, never by a nickname from the work. The word for the order follows the way of naming of the region of the map (`data/world/naming.json`, `naming` in `data/world/regions.json`, `src/core/naming.js`).

- **The ways of naming:** north (1 Cả, 2 Hai, 3 Ba, 4 Tư, 5 Năm, 6 Sáu, 7 Bảy, 8 Tám, 9 Chín, 10 Mười, the youngest Út) and south (1 Hai, 2 Ba, 3 Tư, 4 Năm, 5 Sáu, 6 Bảy, 7 Tám, 8 Chín, 9 Mười, the youngest Út). The regions of chapters 1 to 11 use north; Tây Sơn (chapter 12) and Gia Định (chapter 13) use south. Please check Thuận Quảng (chapter 11, the center before the 18th century): it uses north now.
  - **My answer:** Keep north. Chapter 11 is 1460 to 1497. Thuận Hóa became land of Đại Việt in 1306 and Quảng Nam in 1471, and its Việt families came from the north. The first evidence of "Hai" for the first child in the center is from the 18th century (Nguyễn Nhạc was "anh Hai Trầu" before 1771), and nobody knows when the custom began. So the rule "north in all regions before the 18th century" holds for chapter 11. The Cham people of the center in that time need their own way of naming later (`docs/QUESTIONS.md`, question 106).
- **Xóm Ruộng** (north, the time of the Hùng Kings): the planter is Cô Năm (cô, order 5), the duck girl Chị Hến (#41; she was Chị Ba), the fisher uncle Chú Tư (chú, 4), and the old drummer Ông Dương (#41; he was Ông Cả). The head of the hamlet stays Bà trưởng xóm. In a region of the south, the same people are Cô Sáu, Chị Tư, Chú Năm, and Ông Hai.
- **The words of kinship:** `kin.co` (cô), `kin.chu` (chú), `kin.bac` (bác), `kin.ong` (ông), `kin.ba` (bà), `kin.anh` (anh), `kin.chi` (chị), `kin.cau` (cậu), `kin.di` (dì), each with the word after it (`{word}`: an order, the name of a child, or the own name; #41). In English the name is the same, with a capital word of kinship ("Cô Năm").
- **Lines that name them** (the name is the parameter `{who}`, or the four names in the greeting): `hamlet.greet`, `hamlet.point.planting`, `hamlet.point.ducks`, `hamlet.point.traps`, `hamlet.point.drum`, `mentor.picture.planter`, `mentor.picture.duck-girl`, `mentor.picture.fisher-uncle`, `mentor.picture.drummer`. In English each of these lines says the work with the name ("Cô Năm, the planter").

## The names of the people by their age (#41)

In the north, a village names a person by the age: an old person by the name of the first child ("ông Dương"), a grown-up by the order of birth with Cả ("cô Năm"), and a child or a young person by the own small name ("chị Hến"). The south keeps the order from Hai for every age (#38). Please check the names and the glosses.

- **The sources are popular writings, not studies:** Mien Cao 2018 (https://dothogiadinh.vn/cach-xung-ho-ten-cua-nguoi-viet.html, the same text as the Vietnamese Wikipedia page "Gia đình Việt Nam"), Cao Thu Cúc (https://caothucuc.wordpress.com/2014/06/16/cach-xung-ho-cua-nguoi-viet-nam/), Soha (https://soha.vn/vi-sao-nguoi-xua-hay-dat-ten-xau-cho-tre-198260905160854986.htm), and Toan Ánh, *Nếp cũ*, in Znews (https://znews.vn/tuc-kieng-goi-ten-to-tien-cua-nguoi-viet-post1648087.html). Nobody wrote down how villagers spoke in the time of the Hùng Kings. All eras speak today's Vietnamese (#39), so the rule follows the customs written down for the last centuries.
- **Xóm Ruộng** (north): Cô Năm (the planter, grown, order 5), Chị Hến (the duck girl, young, the own name Hến), Chú Tư (the fisher uncle, grown, order 4), Ông Dương (the old drummer, elder, the first child Dương). The greeting of the hamlet: "cô Năm, chị Hến, chú Tư và ông Dương". In a region of the south: Cô Sáu, Chị Tư, Chú Năm, Ông Hai.
- **Two people with the same name** in one place: the south adds the name of the first child after the order ("chị Hai Tùng"); the north uses the name of the first child ("chị Tùng"). No two people of the game have the same name now.
- **The glosses** (English only, one time for each name; `name.gloss.<rule>.<he|she|they>` in `i18n/en.json`):
  - order: "Cô Năm: the fifth child of her family." (the words `ord.1` to `ord.10` and `ord.youngest`);
  - elder: "Ông Dương: an old man is called by the name of his first child, Dương.";
  - child (a person who is not old, named by a child when two have the same name): "Chị Tùng: a woman is called by the name of her first child, Tùng.";
  - own: "Chị Hến: a young person is called by her own small name, Hến.";
  - order and child (south): "Chị Hai Tùng: the first child of her family; her first child is Tùng."
  - The Vietnamese texts of these keys are not shown (Vietnamese has no glosses of names); they are there so that both files have the same keys.
- **Please check:** "Hến" and "Dương" as names for the time of the Hùng Kings; "chị" for a young girl who feeds the ducks (she is older than the child).

## The words of a region and the things of a time (#39)

The people of the center and the south say the words of their region; the people of the north, the narrator, and the math keep the words of the whole country. Please check the words and the marked lines.

- **The words** (`data/world/speech.json`):
  - center: đâu → mô, gì → chi, sao → răng, thế → rứa, kia → tê, này → ni, mẹ → mạ, cô → o.
  - south: mẹ → má, bố → ba, hoa → bông, lợn → heo, quả → trái, tôi → tui, ngô → bắp.
  - north: no change. The issue asks about "u" (mẹ) and "thầy" (bố) in the speech of the old villages of the north: they are not in the table. Do you want them?
    - **My answer:** No, keep the words of the whole country. I grew up in the south and cannot check the speech of the old northern villages, and our sources for it are thin. Also, the first words of Gióng in the school books are "Mẹ ra mời sứ giả vào đây", and every Vietnamese child knows them; a line of Gióng with "u" would break that line.
- **The marked lines** (21 words): `dlg.grandma.intro.nghe1` (đâu), `event.market.short` (đâu), `dlg.smith.idle.n1` (gì), `ducks.few` (gì), `dlg.woodcutter.trial.n1`, `dlg.giong.speaks.n9`, `dlg.socson.elder.wait.n1` (two), `gift.thanks.elder`, `mentor.mark`, `hamlet.greet`, `plant.turned`, `plant.choose.no` (này), `mentor.first`, `mentor.show`, `plant.choose.no`, `plant.few`, `traps.many` (kia), `dlg.messenger.call.n4` (tôi), `dlg.giong.speaks.n2` (mẹ, two). Not marked on purpose: "xem sao" and "như thế này" (a word for a word would not be natural: the center says "như ri"), "Xem này" as a call to look, and "cô" (the planter calls herself "cô"; "o" is the sister of a father in the center).
- **The gloss:** "“mô” = “đâu”", one time for each word.
- **The things of a time** (`data/world/origins.json`): maize from 1597 (the earlier year of the two sources). No corn on the houses of Era 1: sheaves of rice or gourds in its place. Chili, sweet potato, cassava, pineapple, papaya, peanut, tobacco, and pumpkin are not in the game, and have no year yet: each needs a year with a source before it comes into the world.
- **The year of each region** (`year` in `data/world/regions.json`): the last year of the time of its chapter; the legend chapters have 258 BC, the end of the Hùng Kings as the old books put it.


## The folk games of the children (#30)

Nhảy lò cò by the road outside the east gate of Phù Đổng, and nhảy dây at the feast of Xóm Ruộng (`docs/FOLKGAMES.md`). Please check the words of the children (keys in `i18n/vi.json` and `i18n/en.json`):

- **The names:** `npc.loco-child.name` (Tí, a boy of Phù Đổng) and `npc.rope-child.name` (Cò, a girl of Xóm Ruộng): small names of village children (tên tục, #41). The children call the hero "bạn" and say "tụi mình".
- **Nhảy lò cò:** `loco.invite`, `loco.join`, `loco.start` ("Hôm nay sân bắt đầu từ {n} nhé."), `loco.call` ("Ô {n}!"), `loco.call.near` ("Ô {base}, rồi thêm {more} ô nữa!"), `loco.in`, `loco.other`, `loco.line`, `loco.out`, `loco.pick`, `loco.fail.shard`, `loco.fail.line`, `loco.fail.skip`, `loco.demo`, `loco.slow`, `loco.good`, `loco.done`, `loco.leave`. The numbers of the squares are the words `num.*`.
- **Nhảy dây:** `rope.invite`, `rope.goal` ("Nhảy đến {n} nhé! Dây chạm đất thì nhảy."), `rope.miss`, `rope.miss.from`, `rope.slow`, `rope.good`, `rope.done`, `rope.leave`.
- **The end of a practice:** `dlg.loco-child.practice.end.n1`, `dlg.rope-child.practice.end.n1`; the links `practiceLink.nhay-lo-co.*` and `practiceLink.nhay-day.*`.
- **The line for the parents** (the weekly note of #25): `folk.real.nhay-lo-co`, `folk.real.nhay-day`.
- **Please check:** "mảnh sành" for the tile of the game (some places say "mảnh ngói" or "hòn cuội"); the half circle to rest at the top of the court; "Ô năm, rồi thêm hai ô nữa!" as the way a child says "two more than five".

## Barter and the goods of the household (#26)

Era 1 trades by barter, with no coins (question 91; `docs/WORLD.md`, "Barter"). New and changed texts, in `i18n/vi.json` and `i18n/en.json`:

- **The basket of the HUD:** `basket.title` ("Giỏ của nhà"), and the names of the goods `item.riceball.name` ("Nắm cơm"), `item.fish.name` ("Cá"), `item.egg.name` ("Trứng"), `item.pot.name` ("Nồi đất"). `item.coin.name` stays for the Đinh, a later era; no text of Era 1 shows it.
- **The market day:** `event.market.start.<goods>.<form>` for the goods `fish`, `egg`, and `pot`, and the forms `same` (one for one), `one` (one good for more measures), and `many` (more goods for more measures), for example "Hôm nay có phiên chợ. Cô đổi trứng lấy gạo: {b} quả trứng lấy {a} đấu gạo. Cô có {k} quả trứng. Cô đổi hết. Cháu mang gạo đặt lên chiếu cho đủ, rồi gọi cô nhé." Also `event.market.short` ("Chưa đủ gạo {w:đâu} cháu."), `event.market.done` ("Đủ rồi! Hàng của cháu đây, cháu bỏ vào giỏ nhé."), and `event.market.poor` ("Giỏ của cháu chưa đủ gạo để đổi. Hôm khác quay lại nhé."). `event.market.start` is the line with no rate.
- **The loot and its rest:** `share.start` ("Quân giặc bỏ lại một đống bao gạo. ..."), `share.rest` ("Còn mấy bao gạo lẻ. ..."), `gift.thanks.elder` ("Gạo {w:này} để đổi lấy tranh lợp mái đình."), `gift.thanks.smith` ("Bác sẽ đổi gạo lấy thêm than cho lò.").
- **Other lines:** `road.cart` ("... Bác cho em một đấu gạo."), `mentor.picture.flood` ("Ra chợ xem người ta đổi hàng một lát, ..."), `q.legend.rice.c3` ("Để đổi lấy cá").
- **Please check:** "đấu" as the measure of rice (a small square box of wood; some places say "bơ" or "lon" for a smaller measure); "Cô đổi hết." for "I trade them all"; the classifiers "con cá", "quả trứng", "cái nồi"; and the rates of the higher levels ("hai quả trứng lấy năm đấu gạo"). A history reviewer checks that rice, fish, eggs, and clay pots are fair goods of a market of the Hùng Kings.

## Trâu Sơn and its clues (#27)

New and changed texts, in `i18n/vi.json` and `i18n/en.json` (`docs/WORLD.md`, "Finding Trâu Sơn"):

- **The note of the battle** (the mark Legend): `raid.boss.note` ("Chuyện xưa kể trận đánh này ở chân núi Trâu. Ngày nay, người ta cho rằng núi Trâu là dải đồi thấp gần làng Châu Cầu, Quế Võ. Không ai biết chắc đó là ngọn đồi nào."). It no longer names the festival: `history.giong.festival` still comes after it.
- **The two clues on the way:** `clue.trau.sunrise` ("Núi Trâu ở phía mặt trời mọc."), `clue.trau.line` ("Không phải một ngọn núi cao đâu. Là những ngọn đồi thấp, nối nhau thành một dải dài.").
- **The old man on Núi Dạm** (`dam-elder`, "bác Sẻ" by the naming of the north): `clue.trau.dam` ("Ngọn này cao mà đứng một mình. Đồi Trâu thì nối nhau từng ngọn, xa hơn về phía mặt trời mọc."), and after the hero finds the hills, `dlg.dam-elder.found.n1` ("Cháu thấy đồi Trâu rồi à. Cháu đi đường cẩn thận nhé.").
- **Please check:** "núi Trâu" and "đồi Trâu" in the lines of the people (the narrator says "núi Trâu"); "bác" for an old man who gathers wood; and that a person of a hamlet on the way would say "phía mặt trời mọc" for east.

## The weekly note of the parents (#25)

New texts, in `i18n/vi.json` and `i18n/en.json` (`docs/LEARNLOG.md`, "The weekly note"). They are for parents: plain, and they must not judge the child.

- **The tab:** `parent.tab.week` ("Tuần này"), `parent.week.title`, `parent.week.about`, and `parent.week.research`.
- **The lines of the note:** `parent.week.*`, for example `parent.week.played` ("Số lần {name} chơi tuần này: {n}, mỗi lần khoảng {minutes} phút."), `parent.week.frustrated` ("{act}: {name} dừng ngay sau khi sai ({n} lần). Sau những lần như vậy, người ở đó cho việc nhỏ hơn."), and `parent.week.together.*` (a thing to play at home with beans or a drum).
- **The tables:** `parent.week.facts.title`, `parent.week.thisWeek`, `parent.week.lastWeek`, `parent.week.acts.title`, `parent.week.act.line`, `parent.week.learned`, `parent.week.sign.*`, and `parent.week.check*`.
- **The names of the activities and of the moves of the people:** `parent.act.*` ("Cây cầu", "Việc nhỏ trong ngày", "Giữ làng") and `parent.move.*` (for example "thử trước rồi mới giúp").
- **Please check:** "đã chắc" for a confident fact; "có lúc chán" and "có lúc nản" for restless and frustrated; "say mê" for keen; and that no line sounds like a grade or a judgment of the child.


## The words of the whole country (#45)

- **The words of numbers:** `num.101` to `num.109` now say "một trăm linh một" … "một trăm linh chín" (they said "lẻ"), as in the school books. A test checks that no `num.*` key has "lẻ" or "ngàn".
- **"Bọn mình", not "tụi mình":** the children of the folk games say "bọn mình" in `loco.invite`, `loco.join`, `loco.other`, `loco.line`, `loco.out`, `loco.slow`, `rope.invite`, and `rope.slow`. The word is marked (`{w:bọn}`), so the children of the south say "tụi mình", with a gloss the first time ("tụi" = "bọn"; `data/world/speech.json`). The lines `loco.*` and `rope.*` are now lines of people in that file.
- The other lines of people have no other word of the south. "ba" (three) and "rau má" (a plant) are words of the whole country.
- **Please check:** "bọn mình" in the mouth of a small child of the north, and the gloss for the south.
- **The other new lines of #45:** the help for the name, `create.name.need` ("Em viết tên mình nhé. Hoặc chọn một tên ở dưới."); the bar of the practice of the hamlet, `practiceLink.xom-ruong.goal` ("Giúp người ở Xóm Ruộng"); "một bạn nhỏ" in place of "một em bé" in `dlg.grandma.intro.n1` and `n2`; and the move "show" of each station, `mentor.show.scholar`, `.smith`, `.fisher`, `.healer`, `.woodcutter`, `.plant`, `.ducks`, `.traps`, `.drum`, and `.bridge` (for example "Nhìn thanh sắt nhé. Đỏ rực thì nhúng vào nước.").
- **Please check:** the names to choose in `data/hero.json` (An, Bình, Nam, Minh; Mai, Lan, Hoa, Linh).

## The help of the touch screen (#53)

- **The menu on a touch screen** shows only the touch help, with a picture of each control: `ui.help.tap` ("Chạm vào một chỗ: em đi đến đó."), `ui.help.star` ("Chạm vào ngôi sao: em đi đến chỗ cần đến."), `ui.help.stick` ("Giữ ngón tay trên vòng tròn ở góc dưới: em đi theo ngón tay."), `ui.help.act` ("Nút lớn: làm việc với thứ có viền đậm. Hình trên nút cho biết nút sẽ làm gì."), `ui.help.jump` ("Nút nhảy: em nhảy qua vũng nước hay khe nhỏ."), and `ui.help.turn` ("Hai nút xoay: xoay góc nhìn.").
- **The keys** (`ui.keys`) show only with a mouse and a keyboard; the line has no touch part now.
- **Please check:** "vòng tròn ở góc dưới" for the stick, and "nút lớn" for the action button.

## What the work shows (#48)

- **The woodcutter at a cut that is not equal:** `woodcutter.short` ("Khúc này ngắn quá nên gãy rồi. Các khúc phải dài bằng nhau.").
- **The fisher at a tide with no new stake:** `fisher.tide.more` ("Cắm thêm cọc trước đã, rồi nước lên sẽ thử hàng cọc.").
- **The own lines of each person (#48):** each person of a task now has own lines for the moves that name the things of the work, in place of the lines about a heap: `mentor.<person>.first`, `.mark`, `.demo`, `.smaller`, and `.share` for the bridge, the teacher (`scholar`), the smith, the fisher, the healer, the woodcutter, the planting (`plant`), and the fish traps (`traps`). For example `mentor.scholar.smaller` ("Thầy đặt giúp con mấy que trước, con đặt nốt nhé.") and `mentor.fisher.mark` ("Cháu nhìn khe này nhé: không khe nào được rộng hơn khe của chú.").
- **Please check:** the voice of each person (thầy and con; bà, chú, cô, and cháu; anh and em), and that no line is a question (the rule of the world).

## The greetings of the people (#49)

- **The words of a greeting by the age of the person** (`greet` in `data/npcs.json`): an old person says one of `world.greet.1` ("Chào {name}!") and `world.greet.2` ("Chào cháu!"), and never praises (#113: "Cháu ngoan quá!" for a walk was praise for nothing); a grown person says `world.greet.1` or `world.greet.2`; a big sister (the duck girl) says `world.greet.1` or `world.greet.young` ("Chào em!"); a child of a folk game says `world.greet.1` or `world.greet.child` ("Chào bạn!"). Gióng and the enemies do not greet.
- A person greets one time when the child comes near, and not again for some minutes; never during the work of the people near the child.
- **Please check:** "Chào em!" from the duck girl, and "Chào bạn!" from a child to a child.

## The words of the raids (#50)

- **A lost raid says who left and when they come back:** `raid.lost` ("Quân giặc lấy một ít đồ rồi đi. Sáng mai chúng quay lại."), `raid.river.lost` ("Hai con thuồng luồng nhỏ bơi đi rồi. Sáng mai chúng quay lại chỗ lội."), and `raid.scouts.lost` ("Bọn lính trinh sát lấy một ít đồ rồi chạy đi. Sáng mai chúng quay lại.").
- **The lines that say what the raid does:** `dlg.scouts.won.n1` (four scouts, not two); `dlg.fisher.river.n1` and `dlg.river.friends.n5` (the serpents are hungry and eat the rice balls; no shell of ice); `dlg.river.friends.n6` ("[[song]] cũng trở thành bạn của em.").
- **No hearts:** `practice.note` ("Ở đây làm sai thì làm lại. Không mất gì cả.") and `dlg.teacher.practice.n1`. The lines of the old battle screen are gone: `friend.*.help` and `calling.*.van` and `calling.*.vo`.
- **Please check:** "Sáng mai chúng quay lại" for a lost raid, and "làm sai thì làm lại" for the practice with the teacher.

## The road of the story (#51)

- **The board at the gate, not the stele:** `exam.stele` ("Tên của em được viết lên bảng ở cổng [[vanmieu]]. Chỉ tên các tiến sĩ mới được khắc lên bia đá trên lưng rùa. Em học tiếp, một ngày nào đó tên em cũng có thể ở đó."), `vanmieu.hello.done` ("Tên em đã ở trên bảng ở cổng."), and `vanmieu.board` ("Bảng ở cổng"). Only the doctors (tiến sĩ) had their names on the steles of Văn Miếu.
- **The rule of the exam says the truth:** `exam.rule` ("Bài thi có {min} đến {max} câu, nhiều loại khác nhau. Em làm đúng thì câu sau khó hơn, em làm sai thì câu sau dễ hơn. Cứ bình tĩnh làm hết sức mình."). The exam mixes the kinds of questions: never more than three of one kind in a row.
- **The cards of the callings say what the child learns with each person:** `calling.<id>.line`, for example `calling.smith.line` ("Học với bác thợ rèn: lửa, nước và sắt.") and `calling.healer.line` ("Học với bà lang: các loại cây thuốc, mỗi loại đủ số."); `calling.note` ("Chọn người thầy em thích nhất. Em vẫn học được tất cả các môn, và em có thể đổi nghề ở nhà bất cứ lúc nào."). A calling gives no bonus in the game now, so no line promises one.
- **The end of chapter one:** `chapter.end.title` ("Hết chương một: Thánh Gióng"), `chapter.end.trials`, `.horse`, `.raids`, `.farewell`, `.exam` ("Em đỗ kỳ thi ở [[vanmieu]] và có danh hiệu {title}."), and `chapter.end.next` ("Em đi theo ngôi sao, hoặc mở bản đồ, để về làng Phù Đổng. Thầy giáo đang chờ em.").
- **The way home:** `quest.home.title` ("Về làng"), `quest.home.teacher` ("Về làng, đến gặp thầy giáo."), and the talk of the teacher `dlg.teacher.home.n1` ("Thầy nghe tin rồi: con đỗ kỳ thi ở [[vanmieu]]! Thầy mừng lắm.") and `dlg.teacher.home.n2`.
- **Gióng speaks in three lines:** `dlg.giong.speaks.n2` ("{w:Mẹ} ơi, {w:mẹ} mời sứ giả vào đây. Con xin nhà vua một con ngựa sắt, một cái roi sắt và một bộ áo giáp sắt. Con sẽ đi đánh giặc, giữ làng.") and `dlg.giong.speaks.n3` ("{name} ơi, bạn giúp các bác thợ rèn làm ngựa sắt nhé. …"). The lines `dlg.giong.speaks.n4` to `.n9` and the two questions after them are gone: the smith says the lines of fire and water at the forge, where the fire and the water are (`dlg.smith.forge.iron`: "Cháu xem này: sắt rất cứng. Nhưng trong lửa thật nóng, sắt mềm ra, và bác uốn được nó."; `dlg.smith.forge.water`).
- **Roi sắt, as in the books of school:** ngựa sắt, roi sắt, áo giáp sắt (`dlg.giong.speaks.n2`, `dlg.smith.horse.n1`, `dlg.giong.grown.n1`, `dlg.staff.breaks.n1` "Rắc! Cái roi sắt gãy làm đôi!", `q.legend.bamboo.prompt`, `q.legend.smiths.explain`); "iron whip" in English.
- **The farewell speaks one way:** `dlg.giong.farewell.care` ("Bạn hãy giữ gìn làng, và chăm sóc [[nghecalf]] nhé."): Gióng says bạn and mình to the child in the whole talk. After the talk, a short scene: Gióng on his iron horse rides up the hill, a cloud comes down over him, and he is gone (by day and at night).
- **The bridge at night:** when the fisher is at home, Nghé says the lines of the bridge, as a friend: the general lines (`mentor.mark` "Nhìn chỗ {w:này} xem nào.") and `mentor.nghe.smaller`, `.share`, `.raise`, `.tryFirst`, `.first.you` (bạn, not cháu). The first time that the plank outlines of the guess lie on the bank, a line says what they are: `mentor.bridge.guess` ("Trước hết, cháu chạm vào một hàng ván mờ trên bờ: đó là số ván cháu đoán cho chỗ gãy.") from the fisher, or `mentor.nghe.bridge.guess` from Nghé.
- **Please check:** "bảng ở cổng" for the list of the names of the titles, the five lines of the callings, the page of the end of the chapter, "cái roi sắt", "Bạn hãy giữ gìn làng", and "hàng ván mờ".
- **The parent area (#52):** `parent.facts.few` ("Con mới trả lời phép nhân {n} lần, ở bên ngoài ruộng lúa. Như thế còn quá ít để biết. Bảng sẽ hiện khi con cấy lúa ở Xóm Ruộng."): the line under the table of the facts when the child answered the skill out of the table (at the healer), so that it does not say the opposite of the row of the skill.
- **The restore points (#52):** `parent.restore.day` ("Quay lại buổi sáng ngày {d} trong trò chơi") and `parent.restore.dayLater` ("Đến buổi sáng ngày {d} trong trò chơi, sau chỗ đang chơi"): a point names the game day of its morning, with the real date and time beside it, in place of "sáng {n} ngày trước" (a game day is a few real minutes).
- **The parent gate (#52):** `parent.gate.wrong` ("Chưa đúng. Thử câu này nhé."): the line stays over the new question after a wrong answer.

## The weekly note in plain words (#42)

The note of the week (`docs/LEARNLOG.md`, "The weekly note") is now a few sentences, with the counts inside the words. A count is a phrase of its own (`parent.count.times` "{n} lần", `parent.count.minutes`, `.seconds`, `.facts` "{n} phép nhân", `.sets` "{n} lượt", and `parent.count.underMinute` "chưa tới 1 phút"). English has a second text for the count 1 (a key with `.one`); Vietnamese has one form.

- **How much:** `parent.week.played` ("{name} chơi {times} tuần này, mỗi lần khoảng {minutes}."), `parent.week.sent` ("{self} {name} tự mở game, {sent} mở từ đường dẫn bố mẹ gửi."), `parent.week.sentOnly`, and `parent.week.few` ("Như thế còn ít, chưa đủ để kết luận.").
- **Liked most:** `parent.week.likes` ("{name} thích {act} nhất: {name} chọn nó trước tiên, và tự quay lại chơi."), `parent.week.first`, and `parent.week.back`.
- **The facts:** `parent.week.facts` ("{name} đã chắc {facts}, tuần trước là {before}."), `parent.week.factsFirst`, `parent.week.stillNew` ("Các phép nhân với {list} vẫn còn mới."), and `parent.week.recall` ("{name} cần khoảng {secs} để làm đúng một phép nhân của bảng, tuần trước là {before}.") with `parent.week.recallFirst`.
- **The signs and what the game did:** `parent.week.frustrated`, `.restless`, `.stay`, `.hops`, `.shorter`; after a miss, `parent.week.afterMiss` ("Khi sai, {name} thường {how}, và có {left} bỏ đi.") and `parent.week.afterMissStay`, with `parent.week.miss.changed` ("đổi cách làm rồi thử lại ({times})") and `parent.week.miss.again`.
- **Learning to learn:** `parent.week.checks`, `.checksOnly`, `.handover`, `.asks`, `.asksAfter`, `.asksBefore`, `.predict`, and `.predictFirst`.
- **What helped, as an act of a person:** `parent.week.helped` ("Điều giúp {name} nhiều nhất là {move}.") with a move `parent.week.move.*` (for example `parent.week.move.mark` "khi {person} chỉ vào chỗ còn thiếu ở {thing}"), the person by the names of #41, or `parent.week.person` ("người ở đó"), and the thing of each activity `parent.week.thing.*` (for example "hàng mạ", "máng ăn của vịt", "cái lờ", "nhóm tiếng trống"). The old `parent.move.*` texts are gone.
- **The line of each activity:** `parent.week.act.time` ("{minutes}, {sets}."), `parent.week.act.timeOnly`, `parent.week.act.how` with `parent.week.act.first` ("chọn nó trước tiên {times}"), `.self`, `.stops`; `parent.week.act.signs`; `parent.week.learned.all` ("{facts} {name} làm đúng lần đầu ở đây tuần trước, tuần này {name} vẫn nhớ cả {n}.") and `parent.week.learned`.
- **The outside check:** `parent.week.check` ("Thầy ở làng hỏi nhanh {name} {facts} của bảng, và {name} làm đúng {ok}.") and `parent.week.check.known` ("Với những phép nhân đã chắc trong game, {name} đúng {ok} trong {n}.").
- **The name, never "con":** `folk.real.nhay-lo-co` and `folk.real.nhay-day` ("Tuần này {name} đã chơi nhảy dây. …"), `parent.facts.none`, and `parent.facts.few` ("{name} mới trả lời phép nhân {n} lần, …").
- **Please check:** "đã chắc {n} phép nhân" for confident facts; "đổi cách làm rồi thử lại"; "người ở đó" when the name of the person is not known; the things of the activities; and that each line reads as a sentence that a parent says.

## The market in bowls of rice (#42)

- **Bát gạo, not đấu:** a đấu is about one litre of rice, so "hai quả trứng lấy năm đấu gạo" was kilograms of rice for two eggs. The measure of rice is now the bowl that every kitchen uses: `event.market.start.<goods>.<form>` ("Cô đổi trứng lấy gạo: ba quả trứng lấy bốn bát gạo. Cô có chín quả trứng. …"), and `road.cart` ("… Bác cho em một bát gạo."). In English, "a bowl of rice". The rice of the basket looks like a bowl of rice. The lines above under #26 still say "đấu"; the texts do not.
- **Fair rates:** a dearer good takes more rice for each one (a pot more than a fish, a fish more than an egg), and the level of counting has eggs only, one egg for one bowl.
- **Please check:** "bát gạo" as the measure at a market, and the rates: an egg for two bowls, a fish for three, a pot for four; four bowls for three eggs, three bowls for two fish, five bowls for two pots.

## The big button at work in the story (#54)

- **The sample staff:** `dlg.woodcutter.staffs.n2` ("… Bác dựng một cây gậy mẫu ở đầu hàng tre. Cháu chặt {staffs} cây gậy dài bằng cây gậy mẫu: … nên đếm các đốt trước khi chặt."). Each staff must be as long as the sample, so that two quick taps (the lowest ring) do not finish the task.
- **Please check:** "cây gậy mẫu" for the sample staff, and "đếm các đốt" in place of "nhìn các đốt".

## Raids that a child can win (#55)

- **The count of the button:** `raid.tool.sling` ("Bấm nút lớn một lần là một cột, như các vạch đỏ trên cột. Kẻ địch đứng ở cột thứ mấy thì cháu bấm mấy lần, rồi viên đạn bay. …"). One press of the big button is one post (five half blocks), the same unit as the red bands on the posts. The stone flies one second after the last press.
- **Please check:** "bấm mấy lần" for "press as many times", and "kẻ địch" for the scouts, the soldiers, and the serpents of the river.
- **The jar of the ducks counts presses:** `mentor.ducks.first` ("Đứng bên cái vại nhé. Bấm nút lớn một lần là một gáo cám vào máng.") and `mentor.show.ducks` ("Bấm nút một lần là một gáo vào máng nhé."). They take the place of the lines that said to hold the button and let go.
- **Please check:** "gáo cám" (a scoop of bran) in the first line, where the old line of the show said "thóc".

## Time, people, and lines in the story (#57)

- **The note of the time limit:** `parent.time.note` ("Khi hết giờ, trò chơi chờ em làm xong việc đang làm với một người, nhiều nhất thêm {n} phút. Một trận giữ làng cũng chờ đến hết trận.").
- **Please check:** "trận giữ làng" for a raid, and "việc đang làm với một người" for the task of a person.
- **The help line of grandma, for a touch screen:** `dlg.grandma.intro.n4` ("Chạm vào chỗ muốn đến, hoặc chạm vào ngôi sao vàng."), with no seal: a line about the controls is not a legend (a node of a talk can have its own `mark`).
- **The woodcutter is "anh" everywhere:** `dlg.woodcutter.staffs.n2` ("… Anh dựng một cây gậy mẫu … Em chặt …"), `dlg.woodcutter.practice.end.n1` ("… Anh cảm ơn em. Giờ em chọn nhé …"), and `practiceLink.chat-tre.line` ("… cho anh tiều phu …"), as in `npc.woodcutter.name` ("Anh tiều phu").
- **The wood pile is next to the stem:** `dlg.woodcutter.trial.n1` ends "Mang các khúc tre ra đống gỗ bên cạnh nhé.", and the help with the sticks in the hands is `mentor.carry.woodcutter` ("Mang các khúc tre ra đống gỗ nhé.").
- **The names of the people of the small events:** `npc.carter.name` ("Bác đánh xe"), `npc.farmer.name` ("Chú nông dân"), and `npc.seller.name` ("Cô bán hàng"). Before, the box of the talk showed the key.
- **The end of the chapter:** `chapter.end.title` ("Hết chương {n}: Thánh Gióng", with the number of the region on the map of the country, 3) and `chapter.end.next` ("Em đi theo ngôi sao để về làng Phù Đổng. Thầy giáo đang chờ em.": the map has no travel, so the line names only the star).
- **Please check:** "chương 3" for the first chapter that a child plays: the chapters of the map follow the order of history, and the first two regions are not open yet.

## The parent area: Vietnamese words, real names, and true reasons (#58)

- **The names of the work of the story:** `parent.act.trial-horse` ("Ngựa sắt"), `parent.act.trial-rice` ("Cơm cho Gióng"), `parent.act.trial-staffs` ("Gậy tre"), and `parent.act.trial-share` ("Chia bao gạo"). Before, the parent area showed the keys.
- **What happened in the raids:** `parent.week.act.raids` ("{name} thắng {won}, thua {lost}.") with `parent.count.raids` ("{n} trận"), for example "Mai thắng 0 trận, thua 5 trận." The line of the raids gives this in place of the signs ("có lúc chán", "say mê"): a miss in a raid comes from the time of the shot, so the note gives no reason for it.

## Hints that a child hears, and a big button that does what its picture shows (#60)

- **How to ride:** after the child names the calf, grandma says `dlg.grandma.intro.ride` ("Chạm vào [[nghecalf]], rồi bấm nút lớn để cưỡi."), with the name that the child chose.

## Counts that a child can see (#61)

- **The names of the herbs, in the voice of the healer:** when the child takes a bunch, `healer.herb.ngai` ("Bó ngải cứu đây."), `healer.herb.tiato` ("Bó tía tô đây."), and `healer.herb.rauma` ("Bó rau má đây."). After a tap on a bed, `healer.bed.ngai` ("Đây là luống ngải cứu."), `healer.bed.tiato` ("Đây là luống tía tô."), and `healer.bed.rauma` ("Đây là luống rau má.").
- **Please check:** the colors of perilla (tía tô): the palette of the prints has no purple, so its leaves are indigo below and green on top.
- **How many bundles the teacher needs:** `teacher.need.1` to `teacher.need.4` ("Thầy cần một bó." to "Thầy cần bốn bó."), at the start of the task, while the pips of the goal bar light up.

## The first time of a word, a calling card, and stars a child can read (#62)

- **The fisher names each thing of the task while it glows:** `dlg.fisher.trial.n1` ("Giúp chú bắt cá ở sông nhé."), then `dlg.fisher.trial.n2` ("Đây là hàng cọc giữ cá của chú. Chú cắm hai cọc đầu rồi."), `dlg.fisher.trial.n3` ("Lát nữa thủy triều lên: nước sông dâng cao."), and `dlg.fisher.trial.n4` ("Cháu cắm tiếp cọc tới cái phao đỏ này, đừng để khe nào rộng hơn khe của chú."). While a line shows, the fisher points at its thing, the thing glows, and the view shows it above the talk box.
- **Please check:** "cái đăng" for the fish trap of stakes, and "thủy triều lên" for a river near the sea.
- **The name of a calling comes after what the child did, with the card of the calling over the talk box:** `dlg.teacher.trial.done.n1` ("… Con đếm que giỏi lắm!"), `dlg.smith.trial.done.n1` ("… Cháu nhúng sắt khéo như một Thợ rèn."), `dlg.fisher.trial.done.n1` ("… Cháu cắm cọc giỏi như một Ngư dân."), `dlg.healer.trial.done.n1` ("… Cháu chọn lá giỏi như một Thầy thuốc."), and `dlg.woodcutter.trial.done.n1` ("… Em chặt tre giỏi như một Tiều phu.").
- **Please check:** "nhúng sắt" for the quench.
- **A tap on a star says where it goes, in the voice of the hero:** `star.go.person` ("Đi tìm {who}.", for example "Đi tìm bà lang.", with the name of the person in small letters) and `star.go.place` ("Đi tới chỗ ngôi sao.", for a star on a place or a thing). Each star shows the small face of its person in its disc, and the star of the next step of the story is bigger than the others.
- **The counters say what they are:** a tap on a counter says `count.say` ("{name}, {n}.", for example "Gạo, mười ba.") or `count.none` ("{name}, chưa có.", for example "Sắt, chưa có."). The basket opens and says `basket.title` ("Giỏ của nhà").

## The notebook, the bamboo of the hero, and the minimap (#8)

- **The notebook (Sổ tay):** `note.title` ("Sổ tay"), the pages `note.skill` ("Việc em làm được"), `note.legend` ("Truyền thuyết"), `note.creature` ("Con vật và con người"), `note.place` ("Nơi em đã đến"), a gap `note.unknown` ("Chưa gặp"), and the card of a new print `note.new` ("Sổ tay có một tranh mới: {name}.").
- **The titles of the legends:** "Sứ giả tìm người tài", "Cậu bé ba tuổi cất tiếng nói", "Cả làng góp gạo nuôi Gióng", "Gióng vươn vai thành tráng sĩ", "Ngựa sắt, roi sắt, áo giáp sắt", "Nhổ tre làm gậy đánh giặc", "Gióng bay về trời", and "Chuyện ở núi Sóc" (`note.legend.*`).
- **The creatures:** "Nghé, bạn của em", "Con trâu", "Con vịt", "Con gà", "Con chó", "Con cá", "Con ếch", "Chim bói cá", "Con cú", "Lính do thám của giặc Ân", "Lính giặc Ân", "Thuồng luồng dưới sông", and "Tướng giặc Ân" (`note.creature.*`).
- **The parent area:** the tab `parent.tab.notebook` ("Sổ tay"), `parent.notebook.about`, and `parent.notebook.count` ("{have} trên {all} tranh").
- **Please check:** "Thuồng luồng" for the serpent of the river raid, and "Tướng giặc Ân" for the general.

## The count after a wrong try, a wave that always helps, and a basket a child can find (#64)

- **A press at the healer says the put:** a press that takes a bunch from its bed and puts it in the basket in one move says `healer.put.ngai` ("Ngải cứu vào giỏ rồi."), `healer.put.tiato` ("Tía tô vào giỏ rồi."), or `healer.put.rauma` ("Rau má vào giỏ rồi."), not only "Bó ngải cứu đây.".
- **A wave always helps:** "Cháu thử trước đã, để xem nào." comes only before any act of the child in the task. After an act, a wave gives the line of the next step, for example `mentor.show.smith`. A wave never gets "Cần giúp thì vẫy tay nhé." or a nod.
- **Please check:** "vào giỏ rồi" for a bunch that the child put in the basket.

## The bridge starts with a short talk (#66)

- **The start talk of the bridge, by the fisher:** `dlg.bridge.start.n1` ("Cây cầu gãy rồi. Đây là chỗ gãy."), with the gap glowing; `dlg.bridge.start.n2` ("Đây là ván. Ván nằm trên bờ."), with the planks glowing; `dlg.bridge.start.n3` ("Đây là những hàng ván mờ."), with the pale planks glowing; and `dlg.bridge.start.n4` ("Cháu chạm vào hàng ván mờ dài bằng chỗ gãy."). After the guess: `mentor.bridge.next` ("Giờ cháu lấy ván ở đống, đặt lên chỗ gãy."), and the pile of planks glows. The old line `mentor.bridge.guess` is gone.
- **Grandma's first talk:** the line of the touch screen (`dlg.grandma.intro.n4`) comes before the ride line now, so that the ride line is the last line and a tap on the calf closes the box.
- **Please check:** "ván mờ" for the pale outlines of the guess, and "dài bằng chỗ gãy".

## Short start lines, a true first raid, one voice, and a true note (#67)

- **The start talks have short lines, one new word in each, with its thing shown:**
  - The teacher: `dlg.teacher.trial.n1` to `n4` ("À, một học trò mới! Các bạn trong lớp cần que tính." / "Đây là que tính, trên đống này." / "Đây là cái chiếu. Con đặt từng que lên chiếu, đủ {bundle} que." / "Rồi con đến chỗ thầy và bấm nút lớn. Thầy buộc chúng thành một bó.").
  - The smith: `dlg.smith.trial.n1` to `n4` ("Cháu đến đúng lúc! Đây là lò rèn. Lửa đang cháy." / "Đây là cái máng. Trong máng có nước." / "Đây là thanh sắt. Sắt nằm trên cái đe, cạnh lò." / "Khi sắt đỏ rực, cháu đứng bên đe và bấm nút lớn để thả sắt vào nước."). The ore ("quặng") is not in the talk now.
  - The healer: `dlg.healer.trial.n1` to `n5` ("Bà cần lá thuốc. Đây là ngải cứu, trên luống này." / "Đây là tía tô." / "Đây là rau má." / "Đây là giỏ của bà. Cháu bỏ vào giỏ mỗi loại {each} bó." / "Rồi cháu đến chỗ bà và bấm nút lớn: bà nhận giỏ.").
  - The woodcutter: `dlg.woodcutter.trial.n1` to `n3` ("Cây tre này đổ vì gió." / "Em vạch phấn lên cây tre để chia nó thành {parts} khúc bằng nhau, rồi bảo anh chặt." / "Mang các khúc tre ra đống gỗ này nhé.").
  - The fisher: `dlg.fisher.trial.n4` ("Cháu cắm tiếp cọc tới cái phao đỏ này.") and `n5` ("Đây là khe giữa hai cọc của chú. Đừng để khe nào rộng hơn khe này."), with his two stakes glowing.
- **The elder names the five people with their faces:** `dlg.elder.intro.n1` ("Chào cháu {name}. Làng ta có năm người tài giỏi.") and `dlg.elder.intro.five` ("Đó là thầy giáo, bác thợ rèn, chú đánh cá, bà lang và anh tiều phu."). The face of each person shows over the talk box as the elder names them.
- **The first raid:** `raid.scouts.intro.first` ("Lính trinh sát [[an]] đi trên đường về cổng làng. Em đứng ở cổng với cái ná."), with no torch; `raid.tool.sling` ("Lính đứng ở cột thứ mấy, cháu bấm nút lớn mấy lần."); the drag comes in a later raid: `raid.tool.drag` ("Cháu cũng có thể đặt ngón tay lên cháu rồi kéo về phía sau, xa con đường.").
- **Grandma in the morning:** `dlg.grandma.morning.n1` ("Cụ già làng đang chờ cháu ở nhà làng đấy."), until the talk of the elder is done.
- **The note of the parents:** `parent.week.stopAfter` ("{name} dừng ở {act} ngay sau {tries} liền nhau.", with `parent.count.tries` "{n} lần làm chưa đúng"), and the sign `parent.week.sign.hard` ("có lúc gặp khó") in place of "phần lớn đều đặn" after misses in a row or a wave.
- **Hero creation and the notebook:** `grade.kinder` ("Mẫu giáo") over the bud of "Chồi" and the leaf of "Lá"; `note.pageCount` ("{have} trên {all}") on each page of the notebook.
- **Please check:** "cái máng" and "cái đe" for a child of six; "lần làm chưa đúng" in the note.

## The teacher after a count (#69)

- **After a wrong bundle, the teacher says what happens next:** with too many rods, `mentor.scholar.extra` ("Thừa {n} que, thầy để lại đống.", for example "Thừa hai que, thầy để lại đống."), while the extra rods roll back one at a time; with too few, `mentor.scholar.room` ("Chiếu còn chỗ trống."), while the empty places of the mat glow.
- **The demonstration comes one time, and it ends in words that a child knows:** `mentor.scholar.demoDone` ("Đủ {n} que, thầy buộc được.", "Đủ mười que, thầy buộc được.") in place of "Đấy, vừa khít.".
- **The teacher counts his own rods:** `mentor.scholar.smallerPut` ("Thầy đặt {n} que. Con đặt tiếp nhé.") after he puts his rods one at a time and counts them aloud, in place of "Thầy đặt giúp con mấy que trước, con đặt nốt nhé."; and `mentor.scholar.sharePut` ("Thầy đặt {n} que, con đặt {m} que nhé.", for example "Thầy đặt năm que, con đặt năm que nhé.") in place of "Thầy với con cùng đếm nhé: thầy một nửa, con một nửa.".
- **Please check:** "con đặt tiếp" in place of "con đặt nốt", and "Thừa hai que".

## The smith, the healer, and the fisher (#70)

- **The smith says why the iron bent:** `smith.bend.early` ("Sắt chưa đủ nóng, nên cong.") and `smith.bend.late` ("Sắt nguội mất rồi, nên cong."). The line `mentor.picture.smith` ("Ra sông xem chú đánh cá một lát, rồi quay lại cũng được.") now comes only after the iron of the child was hot one time.
- **An empty row of the basket has a word:** `mentor.healer.none.ngai` ("Ngải cứu: chưa có bó nào."), `mentor.healer.none.tiato` ("Tía tô: chưa có bó nào."), and `mentor.healer.none.rauma` ("Rau má: chưa có bó nào."). Each put of the healer in a shared task says `healer.put.*` ("Rau má vào giỏ rồi.").
- **The fisher, with a stake in the hands:** `mentor.carry.fisher` ("Cắm cái cọc này lên hàng nhé."), or `fisher.tide.wait` while the tide is in. After a wrong row: `mentor.fisher.mark` is now "Chỗ này hở quá, cá chui ra mất." in place of "Cháu nhìn khe này nhé: không khe nào được rộng hơn khe của chú.".
- **The same put again and again:** each fourth put of the same herb in a row says `healer.more.ngai`, `.tiato`, `.rauma` ("Thêm một bó ngải cứu nữa.", "Thêm một bó tía tô nữa.", "Thêm một bó rau má nữa.") in place of "… vào giỏ rồi.", so that no line comes more than three times in a row.
- **Please check:** "hở quá" and "cá chui ra mất". Also "Thêm một bó … nữa".

## The bridge: one task, marks, and the plank of the child (#71)

- **A plank that is too long:** `world.bridge.long` is now "Tấm này dài quá." ("This plank is too long."), in place of "Dài quá rồi, cháu ơi! Thừa ra đằng kia kìa.". The part of the plank over the far bank glows while the line shows.
- **The count after a try goes unit by unit:** the fisher (or Nghé at night) counts the marks of the planks with `num.1`, `num.2`, `num.3`, … from the near end, and each mark lights up at its word. The count stops at the far bank. It never says the length plank by plank ("ba, tám, mười ba").
- **The planks for the guess:** `dlg.bridge.start.n3` ("Đây là những tấm ván giả.") and `dlg.bridge.start.n4` ("Cháu chạm vào hàng dài bằng chỗ gãy."), with the planks for the guess glowing; at night, Nghé says `mentor.nghe.bridge.guess` ("Đây là những tấm ván giả. Bạn chạm vào hàng dài bằng chỗ gãy."). The word "mờ" is gone.
- **Please check:** "tấm ván giả" for the outlines of the guess, and "Tấm này dài quá." for a child of six.

## Small lines and screens (#72)

- **The line of the star names what the child sees:** the star of a person shows the face of that person in a round picture, and at the edge of the screen it is a round picture with a red arrow. `dlg.grandma.intro.n4` is now "Chạm vào chỗ muốn đến, hoặc chạm vào hình tròn có mặt người." in place of "… hoặc chạm vào ngôi sao vàng.". `dlg.elder.trials.wait.n1` now ends with "Hình tròn có mặt người sẽ chỉ đường." in place of "Ngôi sao vàng sẽ chỉ đường.". `dlg.elder.busy.n1` is now "Gióng cần cháu giúp. Hãy chạm vào hình tròn có mặt người, hoặc ngôi sao vàng nhé." in place of "… Hãy làm theo ngôi sao vàng nhé.": at that time, a star goes to a person (with a face) or to a thing or the enemies of a raid (a yellow star with no face).
- **Please check:** "hình tròn có mặt người" for a child of six.
- **The card of a new print is spoken:** `note.new` is now "Sổ tay có tranh mới: {name}." (for example "Sổ tay có tranh mới: Con vịt."), in place of "Sổ tay có một tranh mới: {name}.". The voice says the card in its turn, and the card shows a small picture of the notebook (`art/ui/notebook.svg`). The card of a print of a math skill (for example "Cộng trong phạm vi 10") shows with no voice: the village has no math operation word.
- **Please check:** "Sổ tay có tranh mới" for a child of six. The card of a math skill still shows the name of the skill as text in the village: is that good, or should that card not show in the village?

## Every line is heard (#73)

- **The escape of the fish has a line of the world:** `fisher.escape` ("Chỗ này hở quá, cá chui ra mất."), the same words as `mentor.fisher.mark`. It comes each time the fish swim out, at each level of help.
- **A late quench says what the iron does next:** `smith.bend.late` is now "Sắt nguội mất rồi, nên cong. Sắt vào lò, lát nữa lại đỏ." ("The iron got cold, so it bent. The iron goes into the fire, and soon it is red again."), in place of "Sắt nguội mất rồi, nên cong.".
- **Please check:** "Sắt vào lò, lát nữa lại đỏ." for a child of six.

## When the work is right, the person says it (#74)

- **The count of the work now:** `mentor.scholar.now` ("Giờ chiếu có {n} que.", for example "Giờ chiếu có mười que.") and `mentor.healer.now` ("Giờ mỗi loại có {n} bó.").
- **The rows of the healer:** `mentor.healer.row.ngai`, `.tiato`, `.rauma` ("Ngải cứu:", "Tía tô:", "Rau má:") before the count of each row; `mentor.healer.extra.ngai`, `.tiato`, `.rauma` ("Thừa {n} bó ngải cứu, bà để lại luống.").
- **A right bundle:** `scholar.tied` ("Thầy buộc được {n} bó.").
- **A help says what it put:** `mentor.healer.putKind.ngai`, `.tiato`, `.rauma` ("Bà bỏ {n} bó ngải cứu."), for Nghé `mentor.nghe.putKind.*` ("Mình bỏ {n} bó ngải cứu."), and for the other people `mentor.putDone` ("Đặt {n} cái rồi."). The old lines are gone: `mentor.smaller`, `mentor.share`, `mentor.nghe.smaller`, `mentor.nghe.share`, `mentor.healer.smaller`, `mentor.healer.share`, `mentor.plant.smaller`, `mentor.plant.share`, `mentor.traps.smaller`, `mentor.traps.share` ("nốt", "một nửa").
- **The fourth put:** `healer.more.*` is now "Lại một bó ngải cứu vào giỏ rồi." in place of "Thêm một bó ngải cứu nữa.".
- **Please check:** "Đặt {n} cái rồi." for the people of the small events, the planting, and the fish traps; "Giờ mỗi loại có hai bó."; and "bà để lại luống".

## The woodcutter: the pieces, the marks, and the bamboo (#75)

- **The count of the pieces:** `woodcutter.piece` ("Khúc này:") before the count of each piece; `woodcutter.pieces` ("Có {n} khúc. Anh cần {m} khúc.", for Nghé `mentor.nghe.pieces`: "Có {n} khúc. Mình cần {m} khúc."); `woodcutter.short` is now "Khúc này ngắn quá." in place of "Khúc này ngắn quá nên gãy rồi. Các khúc phải dài bằng nhau.".
- **The first lines:** `dlg.woodcutter.trial.n1` "Đây là cây tre. Gió làm nó đổ.", `.n2` "Đây là phấn. Em vạch phấn ở chỗ cần chặt.", `.n3` "Anh cần {parts} khúc dài bằng nhau, như thế này.", and `.n4` "Mang các khúc tre ra đống gỗ này nhé." (the old n3), in place of "Cây tre này đổ vì gió." and "Em vạch phấn lên cây tre để chia nó thành {parts} khúc bằng nhau, rồi bảo anh chặt.".
- **Please check:** "Gió làm nó đổ.", "ở chỗ cần chặt", and "Có hai khúc." for a child of six.

## The smaller problems (#77)

- **The answer about the card of a skill print:** no name of a skill shows in the village. The card and the page "Việc em làm được" show each skill with a name that a child knows, with no digit and no name of an operation, and with its own picture (`print.<skill>` and `skills` in `data/notebook.json`). The voice says the card, as for the other cards: for example "Sổ tay có tranh mới: Cái đăng." and "Sổ tay có tranh mới: Bó que tính.". The names of the curriculum (`skill.*`, for example "Cộng trong phạm vi 20") show only in the parent area, under the name that a child knows.
- **The names of the prints:** `math.count.120` "Que tính"; `math.place.1000` "Bó que tính"; `math.share.equal` "Phần quà"; `math.div.10` "Chiếu quà"; `math.compare.100` "Đống sỏi"; `math.add.10` "Nồi cơm"; `math.sub.10` "Bát cơm"; `math.shapes` "Gậy tre"; `math.add.20` "Cái đăng"; `math.sub.20` "Thùng nước"; `math.addsub.100` "Bao gạo"; `math.addsub.1000` "Xe bò"; `math.mul.10` "Giỏ rau thuốc"; `math.frac.unit` "Gậy ngắn"; `math.area` "Chuồng gà"; `math.mul.multi` "Mâm cơm"; `math.frac.equiv` "Bánh chưng"; `math.frac.add` "Đống củi"; `math.decimal` "Chum nước"; `math.frac.unlike` "Tấm ván"; `math.mul.fluent` "Nắm cơm"; `sci.matter.states` "Sắt nung đỏ"; `sci.matter.materials` "Quặng sắt"; `sci.forces` "Gàu nước"; `sci.energy` "Đèn lồng"; `sci.matter.particles` "Vũng nước"; `sci.water.flow` "Mương nước"; `sci.water.float` "Chiếc đò"; `sci.water.earth` "Nước lên"; `sci.life.needs` "Cây tía tô"; `sci.life.animals` "Vịt con"; `sci.life.habitat` "Lá sen"; `sci.life.body` "Bụi tre"; `sci.life.foodchain` "Con chim"; `sci.earth.weather` "Đám mây"; `sci.earth.land` "Hòn đá"; `sci.earth.climate` "Đống lửa"; `sci.earth.erosion` "Bùn đất"; `sci.earth.space` "Đèn dầu"; `hist.era1.legends` "Ngựa sắt".
- **The calf in the notebook:** `note.creature.nghe` is now "[[nghecalf]], bạn của em": it shows the name that the child gave (for example "Mít, bạn của em").
- **The answers that stay:** "Thừa một que" and "Thừa ba que" stay; "Chỗ này hở quá, cá chui ra mất." stays (#73 shows the space); "Thêm một bó … nữa" is gone (#74); "Sổ tay có tranh mới" stays.
- **Please check:** the names of the prints for a child of six, most of all "Cái đăng" (the stakes of the fisher), "Chiếu quà" (the mat of the share), and "Gậy ngắn" (the staffs of six pieces).

## The fisher: a row that a child can always finish (#78)

- **New lines of the fisher:** `fisher.more` ("Chú mang thêm cọc."), `fisher.full` ("Đủ hàng rồi. Xem nước lên nào!"), and `mentor.fisher.tight` ("Chạm vào cái cọc này, rồi bấm nút lớn để nhổ lên.").
- **Each help says who put the things:** `mentor.putDone` ("Đặt {n} cái rồi.") is gone. In its place: `mentor.cart.putDone` ("Bác chèn {n} hòn đá."), `mentor.flood.putDone` ("Cô đổ {n} thùng nước."), `mentor.market.putDone` ("Cô đặt {n} phần gạo."), `mentor.duck.putDone` ("Cô mang {n} con vịt về."), `mentor.plant.putDone` ("Cô cắm {n} bó mạ."), `mentor.traps.putDone` ("Chú đặt {n} cái lờ."), and for Nghé `mentor.nghe.putDone` ("Mình đặt {n} cái."). The fisher no longer puts stakes, so he has no such line.
- **Please check:** "phần gạo" for the help at the market, and "nhổ lên" for a stake of the row.

## The healer: the right number after a wave, and a give that always works (#79)

- **A new first line:** `dlg.healer.trial.tap` ("Chạm vào luống nào, cháu lấy lá luống đó."), after the names of the three beds, with the beds glowing.
- **The hint with a full basket:** `mentor.healer.give` ("Cháu đến chỗ bà và bấm nút lớn: bà nhận giỏ."), the same words as the last first line.
- **Please check:** "Chạm vào luống nào, cháu lấy lá luống đó." for a child of six.

## The woodcutter: the chalk goes where the child chose (#80)

- **A right cut has its line:** `woodcutter.equal` ("{n} khúc dài bằng nhau.", for example "Hai khúc dài bằng nhau."), after the count of the rings of each piece.
- **The erase of a mark:** `mentor.woodcutter.erase` ("Chạm vào vạch phấn này là xóa."), one time on a mark, when the child marks too many again after a cut with too many pieces.
- **Please check:** "là xóa" for a child of six.

## The smaller problems of the play test of #78 (#81)

- **The notebook is said one time:** `note.first` ("Sổ tay của cháu đây. Mỗi khi gặp một điều mới, cháu có thêm một tranh.", in the voice of grandma) at the first card; then each card says `note.newName` ("Tranh mới: {name}.").
- **The print of the task where the child earned the skill:** `print.math.add.20.trial-woodcutter` "Bó tre", `.folk-loco` "Lò cò", `.trial-healer` "Giỏ lá", `.bridge` "Cầu tre"; `print.math.count.120.trial-healer` "Bó ngải cứu", `.trial-horse` "Quặng nung".
- **The iron of the smith:** the smith gives 2 iron and the woodcutter 3 bamboo, in place of rice. The iron horse still needs 6 iron, so the child still finds the lumps of ore; the pips of that step start at the iron that the child has.
- **The map:** the number of a chapter is gone (`world.chapter`); the card of a region shows the name of its era ("Thời Hùng Vương").
- **Please check:** "Tranh mới: Con gà." for a child of six, and "Lò cò" as the print of the hopscotch.

## The language in the game (#82)

- **The parent area:** `parent.langSwitch` ("Con được đổi ngôn ngữ trong game") and `parent.otherLine` ("Con được nghe một câu bằng ngôn ngữ kia").
- **The menu:** `ui.lang.title` ("Ngôn ngữ / Language"); the button of a line says `ui.otherLine` ("Nghe câu này bằng tiếng Anh") to a screen reader.
- **The weekly note:** `parent.week.lang` ("{name} nghe {lines} bằng ngôn ngữ kia, và đổi ngôn ngữ của game {times}."), `parent.week.langLines`, `parent.week.langSwitch`, and `parent.count.lines` ("{n} câu").
- **Please check:** "ngôn ngữ kia" for a parent, and "game" in the words of the parent area.

## The near view by grade (#84)

- **The setting of the parent area:** `parent.view` ("Tầm nhìn") with `parent.view.grade` ("Theo lớp"), `parent.view.very-near` ("Rất gần"), `parent.view.near` ("Gần"), `parent.view.middle` ("Vừa"), and `parent.view.far` ("Xa").
- **The weekly page:** `parent.week.taps` ("Con hay chạm trượt. Có thể thử tầm nhìn gần hơn.") and its button `parent.week.taps.open` ("Đổi tầm nhìn").
- **Please check:** the bands (16, 18, 21, and 24 world units) are a first guess for the play tests; and "chạm trượt" for a parent.

## The bridge (#85)

- **After a plank that is too long:** `mentor.bridge.shorter` ("Cháu lấy một tấm ngắn hơn nhé.") and, for Nghé, `mentor.nghe.bridge.shorter` ("Bạn lấy một tấm ngắn hơn nhé.").
- **The guess:** `dlg.bridge.start.n3` ("Đây là những hàng ván mờ."), `dlg.bridge.start.n4` ("Cháu tìm hàng ván mờ dài bằng chỗ gãy, rồi chạm vào hàng đó."), and the line of Nghé `mentor.nghe.bridge.guess`.
- **The check of the guess:** `mentor.bridge.guessRight` ("Cháu đoán {n} tấm. Cháu đặt {m} tấm: đoán đúng rồi!"), `mentor.bridge.guessOff` ("Cháu đoán {n} tấm. Cháu đặt {m} tấm."), and the lines of Nghé with "Bạn".
- **The river while the bridge is broken:** `map.river.bridge` ("Sông Đuống chảy ra biển. Chỗ này nước sâu. Cầu đã gãy. Chú đánh cá cần cháu sửa cầu.").
- **Please check:** "hàng ván mờ" for a child of six, and "đoán đúng rồi" after a right guess.

## The first raid (#86)

- **After a miss:** `raid.miss.short` ("Hòn đá rơi trước lính rồi.") and `raid.miss.long` ("Hòn đá bay qua lính rồi.").
- **Away from the gate:** `raid.away` ("Cháu ơi, quay lại cổng làng!").
- **Please check:** "lính" for the scouts of the first raid, and the new sounds (`sling`, `thud`, and the others), which are made in code.

## The fisher (#88)

- **The empty pile:** `fisher.empty` ("Hết cọc rồi. Có khe hẹp hơn khe của chú.").
- **The demonstration:** `mentor.fisher.fit` ("Khe rộng bằng khe của chú là vừa.").
- **Please check:** "khe" for a child of six (the space between two stakes).

## The smaller problems (#89)

- **The practice:** `practice.read` ("Con muốn luyện gì? Bấm nút đỏ, thầy chọn giúp con."), `hint.count.plus10` ("Thêm 10 là thêm một bó mười que."), and `ex.count.ten` ("Ví dụ: {t} bó và {o} que là {m}. Thêm một bó là {m10}.").
- **The healer:** `mentor.healer.next` ("Cháu đưa giỏ cho bà nhé.").
- **The woodcutter:** `mentor.woodcutter.cut` ("Cháu đếm đốt từng khúc, rồi bấm nút lớn để chặt.").
- **The iron:** "bụi tre" in `dlg.giong.speaks.n3`, `dlg.smith.need.iron.n1`, and `dlg.woodcutter.ore.n1`; the card `word.ore` ("Quặng sắt") and `word.ore.what` ("Quặng sắt là đá có sắt bên trong.").
- **The weekly note:** `parent.week.move.first`, `.fix`, `.count`, and `.erase`.
- **Please check:** "bó" and "que" in the hint of the practice, and "đốt" for the rings of the bamboo.

## The smith: the colors of the village (#120)

- **The colors of the heat:** `dlg.smith.trial.n4.color` ("đỏ sẫm như hòn than, đỏ tươi như quả gấc, cam như quả quýt chín, rồi vàng như củ nghệ"), `smith.color.dark`, `smith.color.orange`, `smith.color.yellow`, `smith.quench.show.color`, `mentor.show.smith.color`, `mentor.show.smith.rest`.
- **The gấc:** `smith.gac` ("Sắt đỏ như quả gấc này thì nhúng."). A gấc lies on the bench of the smith; "đỏ anh đào" (cherry red, the word of the smiths of Europe) is not a thing of the village, and two children did not know which red it is.
- **A word after each bar:** `smith.good` ("Vừa đẹp!"), and the gift `smith.gift` ("Bác cho cháu hai thanh sắt.").
- **The fair test:** `smith.fair.bar.water` ("Thanh nhúng nước: không cong."), `smith.fair.bar.rack` ("Thanh để trên giá: cong rồi."), `smith.fair.why` ("Nhúng nước lạnh thì sắt nguội thật nhanh; nguội nhanh thì sắt cứng lại.").
- **Please check:** "đỏ tươi như quả gấc" for the red of hot iron to quench (the red of the aril of a ripe gấc), "cam như quả quýt chín", and "vàng như củ nghệ"; and whether a smith of the north says "nhúng" or "tôi" for the quench.

## Small things after the play test of #105 to #114 (#122)

- **The river:** `map.river` ("Sông Đuống chảy ra biển. Chỗ này nước sâu. Hãy lội qua chỗ cạn, nơi có đá kê chân.") and `map.river.fixed` ("Sông Đuống chảy ra biển. Cây cầu tre cháu sửa đã vững rồi.").
- **The guess of the bridge:** `mentor.bridge.guessRight` ("Chỗ gãy cần {m} tấm. Cháu đoán {n} tấm: đúng rồi!"), `mentor.bridge.guessOff` ("… gần đúng rồi."), `mentor.bridge.guessFar` ("… Lần sau cháu nhìn kỹ chỗ gãy rồi đoán nhé."), and the same lines of Nghé with "Bạn".
- **The hopscotch:** `loco.rest` ("Nghỉ chân ở đây. Giờ nhảy về: đến ô trước mảnh sành thì nhặt nó lên.").
- **The river end:** `dlg.river.friends.n1` ("Hai con [[thuongluong]] nhỏ đã hiền lại, rồi bơi về với dòng sông.").
- **The ferry:** `puzzle.ferry.next.back` ("Mang {thing} quay lại."), `puzzle.ferry.next.over` ("Giờ chở {thing} sang bờ bên kia."), `puzzle.ferry.next.empty` ("Giờ cháu đi đò về, không chở gì.").
- **The callings:** `calling.smith.who` ("Thợ rèn là người làm đồ bằng sắt."), `calling.fisher.who` ("Ngư dân là người đánh cá."), `calling.healer.who` ("Thầy thuốc là người chữa bệnh."), `calling.woodcutter.who` ("Tiều phu là người đốn củi."), and the same lines after the done line of each trial (`dlg.<calling>.trial.done.who`).
- **The words of the tasks (K to grade 2, the first time):** `word.dang` ("Đăng là hàng cọc giữ cá."), `word.tide` ("Thủy triều lên là nước sông dâng cao."), `word.khe` ("Khe là chỗ hở giữa hai cọc."), `word.vanmo` ("Ván mờ là chỗ sẽ đặt ván."), `word.scout` ("Lính trinh sát là lính đi xem đường.").
- **Please check:** whether "cái đăng" is the word of the north for the row of stakes, "thủy triều lên" for the rise of the river, "chữa bệnh" for the work of a healer of long ago, and "đốn củi" for the work of a tiều phu. Other words that the children did not know and that have no line yet: "cọc", "thử thách", "do thám", and "quân Ân".

## The new lines after the play tests of #115 to #122 (#124 to #133)

- **The raids (#124):** `raid.walking` ("{who} đang đi: ném {ball} vào cột phía trước nó."), `raid.take` ("Ôi, lính lấy một ít gạo rồi."), and `raid.take.river` ("Thuồng luồng tới chỗ lội rồi.").
- **The walk before a talk (#125):** `dlg.healer.trial.come` ("Cháu theo bà ra vườn thuốc nhé."), `dlg.teacher.trial.come` ("Con đi theo thầy ra chỗ chiếu nhé."), `dlg.smith.trial.come` ("Cháu theo bác ra lò rèn nhé."), `dlg.fisher.trial.come` ("Cháu theo chú ra sông nhé."), and `dlg.woodcutter.trial.come` ("Em theo anh ra chỗ cây tre nhé.").
- **The model of the healer (#125):** `healer.model.count` ("Giỏ mẫu có {k} thang. Mỗi thang: {list}.").
- **The iron horse (#126):** `dlg.smith.forge.n2` ("Lò cần {lumps} miếng sắt. Cháu mang từng miếng sắt vào lò nhé."), `horse.step.lumps` ("Cháu mang từng miếng sắt từ đống vào lò nhé."), `horse.step.bellows` ("Đủ sắt thì cháu đứng bên ống bễ và bấm nút lớn."), `horse.step.anvil` ("Sắt lên đe rồi! Đỏ rực thì nhúng ngay nhé."), `horse.step.there` ("Sắt ở trên đe kia rồi."), `horse.count` ("Trong lò có {n} miếng. Lò cần {need} miếng."), and the words (K to grade 2, the first time, after the line of the step): "Ống bễ thổi gió cho lửa to lên." and "Đe là một cục sắt to và nặng, để đặt sắt nóng lên."
- **"Thép" (#127):** `dlg.smith.forge.water` ("Rồi bác nhúng thép nóng vào nước. Xèo! Hơi nước bay lên, và thép cứng lại."), `dlg.smith.trial.done.n1` ("Nghe tiếng xèo kìa! Thép nóng gặp nước lạnh thì cứng lại. …"), `smith.fair.why` ("Nhúng nước lạnh thì thép nguội thật nhanh; nguội nhanh thì thép cứng lại."), `smith.fair.rest` ("Giờ cháu làm các thanh thép còn lại: đỏ như quả gấc thì nhúng nhé."), and the word line `word.thep` ("Thép là sắt nung lâu trong lửa than."), at all grades, the first time that a line says "thép". "Sắt" stays for the things of the legend (ngựa sắt, roi sắt) and for the talk of the village.
- **The right color after a wrong bar (#127):** `smith.color.dark.gac` ("Lúc nãy sắt mới đỏ sẫm như hòn than. Đỏ như quả gấc này thì nhúng."), and the same for `cool`, `orange`, and `yellow`.
- **Please check:** "ống bễ" and "đe" in the words of a child of six; "Thép là sắt nung lâu trong lửa than." as a first line about steel.
- **What the people say (#130):** `world.bridge.short` ("Tấm này ngắn quá: chưa tới bờ bên kia."), `mentor.bridge.missing` ("Còn thiếu {n} ô nữa."), `mentor.bridge.missing.one` ("Còn thiếu một ô nữa."), `map.river.plain` ("Sông Đuống chảy ra biển."), `fisher.tide.up` ("Thủy triều lên rồi: nước sông dâng cao."), `fisher.tight.rule` ("Mỗi khe bằng khe của chú: rộng quá thì cá chui ra."), and `woodcutter.ghost` ("Phấn mờ là chỗ em sẽ vạch.").
- **The words when they are used (#130, K to grade 2, the first time):** `word.khe` at the first stake of the child, `word.dang` at the second; `word.sugia` ("Sứ giả là người nhà vua sai đi báo tin."), `word.bocoi` ("Bờ cõi là chỗ đất của nước ta giáp với bên ngoài."), `word.quanan` ("Quân Ân là quân giặc đến đánh nước ta."), `word.tieuphu` ("Tiều phu là người đốn củi."), `word.kinhthanh` ("Kinh thành là nơi nhà vua ở."), and `word.choloi` ("Chỗ lội là chỗ nước nông, lội qua được."), each after the line that first says the word.
- **Please check:** "Bờ cõi là chỗ đất của nước ta giáp với bên ngoài." for a child of six, and whether "quân Ân" needs more than one line.
- **The demonstration of the boat (#131):** `mentor.show.fisher.boat` ("Chú bấm nút ở đống cọc: một cọc lên thuyền."): the fisher says what he does, not what the child must do.
- **The hopscotch (#132):** `loco.pick` ("Nhặt được mảnh sành rồi! Giờ nhảy qua ô đó."), `loco.good` ("Về đến nơi rồi!"), `loco.left` ("Còn {n} lượt nữa là xong."), and `loco.left.one` ("Còn một lượt nữa là xong.").
- **The rice of Gióng (#129):** `rice.pot` ("Nồi có {n} bát."), `rice.grow` ("Đủ mười bát! Gióng cao thêm một đầu."), `rice.grow.rest` ("… Trong nồi còn {n} bát."), `rice.help.tray` ("Nồi có {n} bát. Cháu lấy một khay cơm ở bờ ruộng, mang đến nồi nhé."), `rice.help.pot` ("Nồi có {n} bát. Cháu mang khay này đến nồi nhé."), each with `.one` (and `.zero` for a help: "Nồi chưa có bát nào."), and `word.boruong` ("Bờ ruộng là đường đất nhỏ bên ruộng lúa."), K to grade 2, the first time.
- **One goal at a place (#129):** `event.duck.wait` ("Lát nữa cháu giúp cô tìm vịt nhé."), `event.cart.wait` ("Lát nữa cháu giúp bác đẩy xe nhé."), `event.flood.wait` ("Lát nữa cháu giúp cô tháo nước nhé."), and `event.market.wait` ("Lát nữa cháu ghé đổi gạo với cô nhé."); the help of the ducks with a duck in the hands: `mentor.duck.carry` ("Bế vịt về chuồng này nhé.") and `mentor.duck.stray` ("Vịt này lông nâu, không phải vịt của cô.").
- **Please check:** "Bờ ruộng là đường đất nhỏ bên ruộng lúa." for a child of six.

## The tests of the messenger in Era 1 (#134)

Văn Miếu was built in 1070, and Thăng Long has its name from 1010: in Era 1 the messenger of the Hùng King gives the tests at the village hall of Phù Đổng. The scholar titles, the stele, the board, and `vanmieu.*` wait for chapter 7.

- **The drum and the elder:** the drum at every grade after `dlg.elder.trials.done.n1`; `dlg.elder.messenger.back.n1` ("Sứ giả của nhà vua về làng rồi. Ông ấy đợi cháu ở [[dinh]]."). Gone: `dlg.elder.trials.done.placement`, `dlg.elder.placement.wait.n1`, `dlg.elder.go.exam.n1`, `quest.placement.title`, and `quest.placement.exam`.
- **The placement test (grade 3 and up):** `dlg.messenger.call.test` ("Nhà vua cần người tài. Ta thử tài cháu một chút nhé."), then the exam, then `dlg.messenger.call.tested` ("Ta sẽ tâu với nhà vua về cháu."), then `dlg.messenger.call.n4` (Gióng speaks).
- **The exam of the era:** `dlg.giong.farewell.drum` ("Tùng! Tùng! Tùng! Từ xa vọng lại tiếng trống ở [[dinh]] làng Phù Đổng: sứ giả của nhà vua đã trở về làng."), `dlg.messenger.thanks.n1` ("Nhà vua cảm ơn làng Phù Đổng. Nhờ có Gióng và dân làng, giặc Ân đã chạy về nước."), and `dlg.messenger.thanks.n2` ("Nhà vua tìm người tài giỏi để giúp nước! Ta thử tài cháu nhé.").
- **The lines of the messenger at the exam** (`exam.messenger.*`, "ta" and "cháu"): `exam.messenger.era1.title` ("Sứ giả thử tài: môn Toán"), `exam.messenger.placement.title`, `exam.messenger.rule` ("Bài thử có {min} đến {max} câu … Cháu làm đúng thì câu sau khó hơn …"), `exam.messenger.passed` ("Cháu là người tài của làng Phù Đổng. Ta sẽ tâu với nhà vua."), `exam.messenger.print` ("Tên của em và lời của sứ giả được in vào Sổ tay."), `exam.messenger.not.yet`, `exam.messenger.placement.done`, `exam.messenger.who`, `exam.messenger.calling`, and the place `exam.place.dinh` ("Đình làng Phù Đổng").
- **The title and its print:** `title.nguoi-tai.name` ("Người tài"), `title.nguoi-tai.about`, and the print `note.legend.talent` ("Người tài của làng Phù Đổng").
- **The road and its signs:** `place.roadthanglong` ("Đường qua sông Hồng"), `map.sign.west` (in Phù Đổng: "Tấm biển chỉ đường: về phía tây nam, lội qua sông Đuống ở chỗ cạn, là bến đò sông Hồng."), and `map.sign.road` (on the road: "… về phía đông, qua bến đò sông Hồng, là làng Phù Đổng.").
- **Changed:** `quest.exam.title` ("Sứ giả thử tài"), `quest.exam.go` ("Ra [[dinh]] gặp sứ giả của nhà vua."), `chapter.end.exam` ("Sứ giả của nhà vua thử tài em và gọi em là {title}."), `dlg.teacher.home.n1` ("Thầy nghe tin rồi: sứ giả của nhà vua gọi con là người tài! Thầy mừng lắm."), and `home.calling.none` ("Em sẽ chọn [[nghe]] sau lần thử tài đầu tiên.").
- **Please check:** "tâu" in the words of the messenger, and "người tài" as the first title of a child of six.

## The raids after the play test of #123 to #134 (#135)

- **The side to count from:** `raid.rule` ("Đếm cột từ chỗ cháu đứng: cột này là một."), after `raid.tool.sling`.
- **A take after a hit:** `raid.take.more` ("Ôi, lính lấy một ít gạo rồi: lính này cần trúng {n} lần.") and `raid.take.river.more` ("Thuồng luồng tới chỗ lội rồi: con này cần ăn {n} nắm cơm.").
- **A lost raid:** `raid.lost.why` ("{n} {who} tới {wall}.", for example "Hai lính tới cổng làng.") and `raid.lost.torch` ("Đuốc rơi vào trong {wall} {n} lần.").
- **The trap:** `raid.trap.where` ("Bẫy đặt ở cột {post} nhé.") and `raid.trap.right` ("Bẫy đặt đúng chỗ rồi!").
- **Please check:** "cần trúng hai lần" for a child of six, and the English of `raid.lost.why` ("{who}: {n} came to the {wall}."), which keeps the parameters of the Vietnamese line.

## The test of the messenger and the calling (#136)

- **The answer after each question:** `exam.messenger.right` ("Đúng rồi!"), `exam.messenger.wrong` ("Chưa đúng. Đáp án là {answer}."), and the same for Văn Miếu (`exam.right`, `exam.wrong`).
- **Not learned yet:** `exam.messenger.skip.button` ("Cháu chưa học bài này."), `exam.messenger.skip.tell` ("Bài nào cháu chưa học thì cháu bấm nút này, không sao cả."), `exam.messenger.skip.done` ("Không sao cả. Đáp án là {answer}."), and `exam.skip.*` with "em".
- **The rule:** `exam.messenger.rule` ("Bài thử có nhiều nhất {max} câu. Sau mỗi câu, ta nói cho cháu biết đúng hay chưa.") and `exam.rule`.
- **The result, with no grade:** `exam.messenger.placement.good` ("Cháu làm rất tốt bài {skill}."), `exam.messenger.placement.next` ("Bài {skill} thì mình sẽ học thêm."), `exam.messenger.placement.done` ("Từ nay các bài sẽ hợp với cháu."), and `exam.placement.*` with "em". The name of the skill comes from `skill.*` with a small first letter.
- **The parent page:** `parent.exam.placed` ("Xếp lớp: {grade} ({correct}/{total})") and `parent.grade.above` ("{grade} trở lên").
- **The calling:** `exam.messenger.who` ("Cháu đã giúp năm người tài trong làng. Cháu muốn học với ai?"), `exam.who`, `exam.messenger.calling.note`, the mentors of the village `calling.*.guide` ("Người thầy: bác thợ rèn"), and the lines of the levels `calling.*.line.2` to `calling.*.line.5`.
- **Please check:** the lines of the levels of the callings, for a child of each grade (for example `calling.woodcutter.line.4`, "các phần bằng nhau trên cây tre", for equal fractions).

## Counts and places in the small tasks (#138)

- **The teacher:** `mentor.scholar.tieRing` ("Đứng ở vòng tròn bên thầy, rồi bấm nút lớn để buộc.").
- **The fisher:** `mentor.fisher.wide` ("Chỗ này còn rộng, cá chui qua được."), `mentor.fisher.toFloat` ("Hàng phải tới cái phao đỏ."), and `fisher.extra` ("Hàng có {n} cọc. Các khe đều nhau thì {k} cọc cũng đủ.").
- **The rice:** `rice.help.tray` ("Nồi có {n} bát. Khay cơm ở cạnh nồi, trong vòng tròn: cháu mang một khay vào nồi nhé.") and `dlg.giong.rice.n2`.
- **The share:** `share.mats`, `share.count` ("{who} có {n} bao."), `share.count.none`, `share.more` ("Chiếu của {who} nhiều hơn."), `share.result` ("Mỗi người {n} bao. Còn {rest} bao lẻ cho làng."), and `share.result.none`.
- **The woodcutter:** `woodcutter.part.lays` ("Khúc này đặt vừa {n} lần dọc cây tre: mỗi khúc là {part} cây tre.").
- **Please check:** "bao lẻ" for the sacks that are left over, and "đặt vừa {n} lần dọc cây tre" for a child of grade 5.

## Words and markers (#139)

- **The riddle:** `riddle.how.animal` ("Cháu đoán ra thì đi tìm con vật đó, rồi chạm vào nó nhé."), `riddle.how.tree`, and `riddle.how.thing`.
- **The ferry:** `puzzle.ferry.how` ("Cháu đứng cạnh một thứ, rồi bấm nút lớn để đưa nó lên đò. Bấm nút có hình con đò để qua sông.").
- **The words:** `word.de` ("Đe là một cục sắt to và nặng: bác thợ rèn đặt sắt lên đó để rèn."), `word.khien` ("Khiên là tấm chắn mà lính cầm để đỡ đòn."), the forms `word.<id>.forms` of each language, and `dlg.smith.trial.n3.color` with the anvil.
- **The side star:** `star.side.pots` ("{who} ở giếng có một câu đố.") and `star.side`.
- **The court:** `loco.first` ("Ô đầu tiên này là ô {n}.").
- **The map of the village:** `ui.villageMap` ("Bản đồ làng").
- **Please check:** the English forms of the words (`word.khe.forms` is "gap|gaps", a common word in English), and whether "khe" and "đăng" in Vietnamese should get a line at any first use.

## The forge of the horse (#140)

- **The lump back on the pile:** `horse.back` ("Đủ sắt rồi. Cháu để cục này lại đống nhé.").
- **The goals of the forge:** `quest.horse.forge` ("Mang sắt đến lò rèn."), `quest.horse.blow` ("Thổi lửa cho sắt đỏ."), and `quest.horse.quench` ("Nhúng sắt đỏ vào nước.").
- **Gone:** `horse.step.there` ("Sắt ở trên đe kia rồi.").

## The raids (#141)

- **No enemy at a post:** `raid.nopost` ("{who} chưa tới cột nào. Chờ {who} đứng ở cột, rồi đếm nhé.").
- **Gióng:** `dlg.giong.grown.n3` ("Lính [[an]] đang ở chân núi Trâu, xa làng mình. Mình cùng đi nhé!").
- **The second share:** `share.start.again` ("Toán lính thứ hai cũng bỏ lại gạo: {n} bao. Lại chia đều nhé.").
- **The sack that is left:** `share.rest` ("Còn {n} bao gạo lẻ. Cháu mang về cho cụ già làng ở đình nhé.").
- **Gone:** `gift.thanks.smith` and `gift.thanks.mother` (the sack goes only to the elder now).

## The way to Trâu Sơn (#142)

- **Gióng before the raid:** `dlg.giong.ready.n1` ("Lính [[an]] ở chân núi Trâu, xa làng mình, về phía đông. …") and `giong.raid.ahead` ("Gióng đi trước đánh tướng giặc. Cháu giữ ngã tư này nhé.").
- **The clue at night:** `clue.trau.sunrise.night` ("Cứ theo con đường này, về phía mặt trời mọc. Núi Trâu ở đó.").
- **The word:** `word.phiadong` ("Phía đông là phía mặt trời mọc buổi sáng.") with the forms "phía đông" (English: "to the east").
- **Please check:** the English form "to the east" of the word line.

## The test of the messenger (#143)

- **The count of right answers:** `exam.messenger.placement.count` ("Cháu làm đúng {n} bài {skill}.") and `exam.placement.count` (with "em").
- **The parts of a skill:** `skill.math.addsub.100.add` ("Cộng trong phạm vi 100"), `.sub`, the same for 1000, `skill.math.area.area` ("Diện tích"), `skill.math.area.perimeter` ("Chu vi"), `skill.math.decimal.add` ("Cộng số thập phân"), and `skill.math.decimal.sub`.
- **The reasons:** the keys `why.*`, for example `why.decimal.carry` ("{x} + {y}: {ta} + {tb} = {ts} phần mười, viết {tr}, nhớ 1. {wa} + {wb} + 1 = {ws}."), `why.frac.unlike.first` ("{a}/{d1} là {a2}/{D}. {a2}/{D} + {b}/{D} = {z}/{D}."), and `why.mul.round` ("{o} × {r1} = {p}, thêm một chữ số 0: {a} × {b} = {z}.").
- **Please check:** the words of the reasons for a child of grades 3 to 5, and `why.decimal.borrow` ("… không trừ được …, mượn 1 …").

## Bà lang at grade 4 (#144)

- **The word:** `word.thang` ("Một thang thuốc là một gói lá thuốc, đủ cho một lần sắc.") with the form "thang" (English: "dose|doses").
- **The packet:** `dlg.healer.trial.n4.model` ("… Giỏ mẫu có hai gói. Mỗi gói là một thang. Bà cần {k} thang."), `dlg.healer.trial.n4.doses` ("… như gói này. …"), `healer.model.leaf` ("Một gói là một thang."), and `healer.dose.like` ("Một thang như gói này.").
- **Please check:** "gói" for the packet of herbs on its leaf, and the English forms "dose|doses" of the word line.

## What the child hears and sees (#145)

- **The riddle with its "how":** `riddle.ask.grandma.how` ("Bà đố cháu nhé: {riddle} {how}") and `riddle.ask.elder.how`.
- **The woodcutter:** `woodcutter.longer` ("Khúc này dài hơn khúc kia."), `woodcutter.longer.many` ("Khúc này dài hơn {n} khúc kia."), `woodcutter.long` ("Khúc này dài quá, dài hơn các khúc kia."), and the lines with "em": `mentor.first.you.em` ("Giờ đến lượt em."), `mentor.raise.em`, `mentor.tryFirst.em`, and `mentor.again.*.em`.
- **Please check:** "Em thử trước đã, để xem nào." from the woodcutter, who calls himself "anh".

## The new lines of #146 to #191 and #9

These lines are new or changed since the section above. The key comes first, then the Vietnamese line. I have not checked them with a teacher or with a reader from the north, so each one needs a look: is it short, warm, and natural for a child?

### The reasons of an answer

- `why.count.plus10.new`: {n} thêm mười là {z}.
- `why.add.new`: {a} thêm {b10} được {m}, thêm tiếp {b1} được {z}.
- `why.sub.new`: {a} bớt {b10} còn {m}, bớt tiếp {b1} còn {z}.
- `why.add.tens.new`: {a} thêm {b10} được {z}.
- `why.sub.tens.new`: {a} bớt {b10} còn {z}.
- `why.frac.unlike.new.first`: Chia nhỏ cho các phần bằng nhau: {a} là {a2}. {a2} thêm {b} là {c}.
- `why.frac.unlike.new.second`: Chia nhỏ cho các phần bằng nhau: {b} là {b2}. {a} thêm {b2} là {c}.
- `why.frac.unlike.new.both`: Chia nhỏ cho các phần bằng nhau: {a} là {a2}, {b} là {b2}. {a2} thêm {b2} là {c}.
- `why.mul.new`: {b} nhóm, mỗi nhóm {a}: {seq} = {z}.
- `why.mul.split.new`: {b} nhóm {big} là {p1}, {b} nhóm {rest} là {p2}. Gộp lại: {z}.
- `why.div.new`: Chia {a} thành {b} nhóm bằng nhau: mỗi nhóm {z}.
- `why.share.each.new`: Chia đều {n} cho {k} bạn: mỗi bạn {z}.
- `why.digit.new3`: Tách {n} thành {h} + {t} + {o}. Ở chỗ hỏi là số {z}.
- `why.digit.new2`: Tách {n} thành {t} + {o}. Ở chỗ hỏi là số {z}.
- `why.sum.new`: Gộp {h}, {t} và {o}: được {z}.
- `why.frac.unit.new`: Cắt thành {small} phần thì mỗi phần to hơn cắt thành {large} phần.
- `why.frac.equiv.new`: Chia mỗi phần thành {fw} phần nhỏ: {a} là {b}.
- `why.frac.add.new`: {a} thêm {b} là {c}.
- `why.area.new`: Đếm các ô: {h} hàng, mỗi hàng {w} ô, được {z} ô.
- `why.perimeter.new`: Đi một vòng quanh hình: {w} + {h} + {w} + {h} = {z}.
- `why.decimal.add.new`: Coi 1 là {unit} miếng nhỏ: {x} là {a} miếng, {y} là {b} miếng. {a} + {b} = {s} miếng, là {z}.
- `why.decimal.sub.new`: Coi 1 là {unit} miếng nhỏ: {x} là {a} miếng, {y} là {b} miếng. {a} − {b} = {s} miếng, là {z}.
- `why.sides.new`: Đếm từng đường thẳng quanh hình: {z}.
- `why.shape.new`: Hình có {n} đường thẳng quanh nó: đây là {shape}.
- `why.shape.round.new`: Hình không có đường thẳng nào, chỉ có một đường cong: đây là hình tròn.
- `frac.say`: {n} phần {d}
- `num.4.part`: tư
- `ord.2`: thứ hai
- `ord.3`: thứ ba
- `ord.5`: thứ năm
- `ord.6`: thứ sáu
- `count.oddLast`: {a}, và một nữa là {n}
- `count.next`: {a}, {b}

### The talks and the words

- `dlg.healer.trial.n5`: Xong thì cháu chạm vào bà, rồi bấm nút để đưa giỏ.
- `dlg.woodcutter.staffs.k1`: Trai làng cần gậy. Em chặt cây tre giúp anh nhé.
- `dlg.woodcutter.staffs.k2`: Anh chặt một cây cho em xem trước.
- `dlg.woodcutter.staffs.k3`: Em theo anh ra bụi tre nhé.
- `dlg.grandma.day.n1`: Cháu đi giúp mọi người đi. Tối về bà nấu cơm cho.
- `dlg.mother.iron.n1`: Bác thợ rèn còn cần sắt đấy cháu. Cháu tìm quặng sắt giúp bác ấy nhé.
- `address.older.boy`: anh
- `address.older.girl`: chị
- `dlg.giong.here.n1`: Lính [[an]] ở đây rồi, ngoài cánh đồng kia. Bạn đứng ở ngã tư và bấm nút lớn để bắt đầu.
- `dlg.giong.rest.n1`: Lính [[an]] rút rồi. Sáng mai họ quay lại đây. Bạn nghỉ cạnh [[nghecalf]] đến sáng nhé, mình canh cho.
- `dlg.giong.night.n1`: Trời tối rồi. Sáng mai mình đi, mặt trời mọc ở phía núi Trâu.
- `dlg.giong.north.n1`: [[an]] đã rút đi rồi, {name} ạ. Mình sẽ phi ngựa lên phía bắc, đến núi Sóc Sơn. Bạn hãy đến gặp mình ở đó.
- `word.thuongluong`: Thuồng luồng là con vật sống dưới sông trong truyện xưa.
- `word.chen`: Chèn là nhét đá vào chỗ hở cho chặt, để bánh xe không lún.
- `word.bay`: Bẫy là đồ để bắt hay giữ con vật hoặc người.
- `word.khay`: Khay là cái mâm nhỏ, nông, để bưng đồ.
- `word.giap`: Áo giáp là áo cứng che thân người lính.
- `word.roi`: Roi là cây gậy dài cầm ở tay.
- `word.ongbe`: Ống bễ thổi gió vào lửa cho lửa to lên.
- `word.dot`: Đốt tre là một đoạn của cây tre, giữa hai mắt tre.
- `word.thuthach`: Thử thách là một việc khó, để xem mình làm được không.
- `word.sac`: Sắc thuốc là nấu lá thuốc với nước thật lâu.
- `word.tau`: Tâu là nói với nhà vua.
- `word.thang.name`: thang
- `giong.seen.horse`: Gióng đây! Gióng cưỡi ngựa sắt đi cùng em.
- `history.giong.festival.short`: Ngày nay, làng Phù Đổng vẫn mở hội Gióng mỗi năm.
- `dlg.woodcutter.trial.done.who`: Tiều phu là người chặt cây trong rừng.

### The forge and the smith

- `steed.name`: Ngựa sắt của Gióng.
- `horse.lump`: {n} miếng.
- `horse.come`: Cháu lại đây, đứng cạnh đe nhé.
- `horse.red`: Đỏ rồi! Nhúng ngay!
- `horse.step.wait`: Chờ sắt đỏ rực như quả gấc nhé.
- `horse.again`: Mình nung lại nhé.
- `horse.bend.early`: Sắt mới đỏ sẫm như hòn than, chưa đủ nóng. Chờ đỏ như quả gấc.
- `horse.bend.late`: Sắt nguội mất rồi, nên cong. Lần sau nhúng lúc sắt đỏ như quả gấc.
- `horse.step.bellows.word`: Đủ sắt thì cháu chạm vào ống bễ, rồi bấm nút lớn. Ống bễ thổi gió cho lửa to lên.
- `horse.step.anvil.word`: Sắt vào lò rồi! Chờ sắt đỏ rực như quả gấc nhé. Rồi bác đặt sắt nóng lên đe. Đe là một cục sắt to và nặng.
- `smith.gift.steel`: Thép cũng là sắt. Bác cho cháu {n} thanh sắt để làm ngựa sắt.

### The staffs

- `mentor.staffs.first`: Anh chặt cho em xem một cây nhé.
- `mentor.staffs.show`: Em giữ nút lớn, vạch đi lên từng đốt. Buông tay là chặt.
- `mentor.staffs.mark`: Em đếm các đốt của gậy mẫu nhé.
- `woodcutter.staffs.hold`: Giữ nút lâu hơn nhé, vạch sẽ đi lên.
- `staffs.turn`: Gậy mẫu có {n} đốt. Em giữ nút lớn, vạch tới đốt {n} thì buông tay.
- `staffs.cut.right`: {n} đốt, bằng gậy mẫu!
- `staffs.cut.long`: Khúc này có {n} đốt. Gậy mẫu có {k} đốt: khúc này dài hơn.
- `staffs.cut.short`: Khúc này có {n} đốt. Gậy mẫu có {k} đốt: khúc này ngắn hơn.
- `staffs.broke.long`: Khúc trước có {n} đốt, dài hơn gậy mẫu, nên gãy.
- `staffs.broke.short`: Khúc trước có {n} đốt, ngắn hơn gậy mẫu, nên gãy.
- `staffs.regrow`: Cây tre mọc lại, em chặt lại nhé.
- `staffs.piece`: Khúc này có {n} đốt.
- `staffs.piece.one`: Khúc này có một đốt.
- `staffs.sample`: Gậy mẫu có {n} đốt.
- `staffs.letgo`: Em giữ nút lớn, đếm các đốt. Vạch tới đốt {n} thì buông tay.
- `mentor.wait.show`: Cháu xem trước đã nhé.
- `mentor.wait.show.em`: Chờ anh chặt xong nhé.
- `mentor.bridge.stuck.again`: Chưa vừa. Cháu thay tấm khác nhé.
- `mentor.healer.extra.tiato`: Thừa {n} bó tía tô.
- `mentor.healer.extra.rauma`: Thừa {n} bó rau má.
- `mentor.nghe.bridge.stuck.again`: Chưa vừa. Bạn thay tấm khác nhé.

### The healer

- `healer.recipe`: Mỗi thang: {list}.
- `healer.dose.done`: Có {d} thang rồi. Bà cần {k} thang: còn {r} thang nữa.
- `healer.dose.none`: Chưa có thang nào. Bà cần {k} thang.
- `healer.dose.lack.all`: Thang {n} còn thiếu {list}.
- `healer.model.pack`: Gói này: {list}.
- `healer.dose.lack`: Thang {n} còn thiếu {herb}.
- `healer.count.kind`: {n} bó {herb}.
- `healer.count.one`: {n} bó {herb}
- `healer.count.all`: {list}.
- `healer.take.ask`: Cháu ra bên giỏ, lấy bớt ra {n} bó {herb} nhé.
- `healer.take.out`: Lấy ra một bó {herb}. Còn {n} bó.
- `healer.count.kind.one`: Một bó {herb}.
- `healer.count.one.one`: một bó {herb}
- `healer.take.ask.one`: Cháu ra bên giỏ, lấy bớt ra một bó {herb} nhé.
- `healer.take.out.one`: Lấy ra một bó {herb}. Còn một bó.

### The raids

- `raid.night`: Trời tối rồi, cháu không thấy đường. Cháu nghỉ đến sáng rồi hãy giữ làng nhé.
- `raid.bamboo.again`: Bụi tre kìa! Bạn chạm vào bụi tre nhé.
- `raid.lost.count`: Lần sau, {who} đứng ở cột nào, cháu bấm nút lớn bấy nhiêu lần nhé.
- `raid.posts.count`: Cháu đếm cột từ chỗ cháu đứng: một, hai, ba, bốn.
- `raid.lost.notool`: {who} tới khi cháu chưa cầm bẫy.
- `raid.lost.notrap`: Chưa có bẫy nào trên đường.
- `raid.lost.trappost`: Bẫy chưa ở cột {post}.
- `raid.trap.wrong`: Bẫy này ở cột {at}. Bẫy đặt ở cột {post} nhé.
- `raid.gate.stopped`: Chặn được rồi!
- `raid.gate.burn`: Đuốc bay qua cổng rồi. Khi {who} giơ đuốc, cháu chạm vào cổng nhé.
- `raid.trap.snap`: Bẫy giữ được {who} rồi! Đếm cột rồi bắn nhé.
- `raid.trap.where.one`: Bẫy đặt ở cột một: cháu bấm nút lớn một lần.
- `raid.demo.at`: {who} đứng ở cột {post}.
- `raid.miss.short.at`: Cháu đếm tới {n}: {ball} rơi ở cột {n}, trước {who}. Cột của {who} xa hơn.
- `raid.miss.long.at`: Cháu đếm tới {n}: {ball} bay tới cột {n}, qua {who}. Cột của {who} gần hơn.
- `raid.hit.took`: Trúng rồi! {who} này cầm gạo: còn {n} {ball} nữa.
- `raid.hit.more`: Trúng rồi! Thêm {n} {ball} nữa, {who} sẽ lui.
- `raid.hit.rice.more`: Nó ăn rồi! Thêm {n} {ball} nữa, nó sẽ no.
- `raid.tool.gate.s1`: Khi lính trinh sát giơ đuốc, cháu chạm vào cổng.
- `raid.tool.gate.s2`: Then cổng sẽ hạ xuống.
- `raid.tool.traps.s1`: Bẫy ở đống này.
- `raid.tool.traps.s2`: Cháu lấy một cái.
- `raid.tool.traps.s3`: Bấm một lần, bẫy đi một cột.
- `raid.tool.nghe.s1`: Cháu chạm vào Nghé.
- `raid.tool.nghe.s2`: Nghé sẽ lao vào người lính đầu tiên.
- `raid.tool.nghe.s3`: Chỉ một lần thôi.
- `raid.tool.water.s1`: Đây là chum nước.
- `raid.tool.water.s2`: Cháu kéo nước tới chỗ cháu muốn.
- `raid.tool.fire.s1`: Cháu kéo lửa từ lò than.
- `raid.tool.fire.s2`: Lính Ân giơ khiên ướt khi có lửa.
- `raid.tool.lightning.s1`: Bác mang lò rèn ra ngã tư rồi.
- `raid.tool.lightning.s2`: Cháu kéo sét vào chỗ đất ướt.

### The share of the rice

- `quest.share`: Chia đều gạo cho cháu, Nghé và Gióng.
- `share.put`: Chiếu của {who}: {n} bao.
- `share.put.one`: Chiếu của {who}: một bao.
- `share.rest.rule`: Mỗi chiếu phải bằng nhau. Bao nào thừa thì để lại trên đống.
- `share.more.back`: Chiếu của {who} nhiều hơn. Cháu lấy một bao ở chiếu của {who}, để lại trên đống nhé.
- `share.more.move`: Chiếu của {who} nhiều hơn. Cháu lấy một bao ở chiếu của {who}, đặt sang chiếu của {to} nhé.
- `share.rest.hamlet`: Còn {n} bao gạo lẻ. Cháu đưa cho bác nông dân của xóm này nhé.
- `gift.thanks.hamlet`: Cảm ơn cháu! Gạo này để cho cả xóm.
- `share.rest.ask`: Cháu đưa bao gạo lẻ cho bác nhé.

### The stars, the way, and the rest

- `star.rest.scouts`: Lính trinh sát rút rồi. Sáng mai chúng quay lại. Mình nghỉ đến sáng.
- `star.rest.patrol`: Lính trinh sát rút rồi. Sáng mai chúng quay lại. Mình nghỉ đến sáng.
- `star.rest.river`: Thuồng luồng bơi đi rồi. Sáng mai chúng quay lại. Mình nghỉ đến sáng.
- `star.rest.soldier1`: Lính quân Ân rút rồi. Sáng mai chúng quay lại. Mình nghỉ đến sáng.
- `star.rest.soldier2`: Lính quân Ân rút rồi. Sáng mai chúng quay lại. Mình nghỉ đến sáng.
- `star.rest.boss`: Lính quân Ân rút rồi. Sáng mai chúng quay lại. Mình nghỉ đến sáng.
- `star.rest.night`: Trời tối rồi. Mình nghỉ đến sáng.
- `rest.morning`: Sáng rồi!
- `way.again`: Cháu cứ đi theo đường này nhé.
- `star.go.find`: Đi tìm {thing}.
- `star.go.to`: Đi tới chỗ {thing}.
- `star.thing.ore`: quặng sắt
- `star.thing.soldier`: lính quân Ân
- `star.thing.scout`: lính trinh sát
- `star.thing.serpent`: thuồng luồng
- `star.thing.cakes`: chiếu bánh

### The small events and the ferry

- `event.cart.put`: {n} hòn.
- `event.cart.put.enough`: {n} hòn. Đủ rồi!
- `event.cart.put.over`: {n} hòn. Thừa rồi!
- `event.flood.put`: {n} thùng.
- `event.flood.put.enough`: {n} thùng. Đủ rồi!
- `event.flood.put.over`: {n} thùng. Thừa rồi!
- `event.duck.count`: {n} con rồi. Còn {m} con.
- `event.duck.count.one`: Một con rồi. Còn {m} con.
- `event.duck.all`: Đủ {n} con rồi. Xong thì cháu chạm vào cô, cô đếm cho.
- `event.duck.counted`: {list}. Đủ đàn rồi!
- `puzzle.ferry.look`: Đò chở các thứ sang sông. Mỗi chuyến chỉ chở được một thứ.
- `puzzle.ferry.easy.2`: Cháu chở giúp chú con chó và bao gạo sang bờ bên kia nhé.
- `puzzle.ferry.easy.hint.1`: Chở con chó sang trước nhé.
- `puzzle.ferry.easy.hint.2`: Rồi cháu đi đò về, không chở gì, và chở bao gạo sang.
- `puzzle.ferry.thanks`: Cảm ơn cháu đã chở giúp chú!
- `puzzle.ferry.easy.done`: Cả hai thứ sang sông rồi! Cảm ơn cháu.
- `puzzle.ferry.tap`: Cháu chạm vào {thing}, rồi bấm nút nhé.

### The notebook

- `ui.notebook`: Sổ tay
- `print.sci.life.body`: Cây tre
- `print.math.count.120.trial-horse`: Đống quặng sắt
- `print.from.trial-scholar`: Bó que tính
- `print.from.trial-smith`: Sắt nung đỏ
- `print.from.trial-fisher`: Cọc tre
- `print.from.trial-healer`: Giỏ lá
- `print.from.trial-woodcutter`: Bó tre
- `print.from.trial-horse`: Quặng nung
- `print.from.trial-staffs`: Gậy tre
- `print.from.trial-share`: Phần quà
- `print.from.trial-rice`: Bát cơm
- `print.from.trial-ducks`: Cho vịt ăn
- `print.from.trial-traps`: Con cá
- `print.from.trial-drum`: Tiếng trống
- `print.from.trial-plant`: Cây non
- `print.from.trial-event-cart`: Đá chèn xe
- `print.from.trial-event-duck`: Con vịt
- `print.from.trial-event-flood`: Thùng nước
- `print.from.trial-event-market`: Bao gạo
- `print.from.raid-sling`: Đá của cái ná
- `print.from.raid-river`: Nắm cơm
- `print.from.raid-traps`: Bẫy tre
- `print.from.folk-loco`: Lò cò
- `print.from.folk-rope`: Nhảy dây
- `print.from.puzzle-pots`: Chum nước
- `print.from.puzzle-ferry`: Chiếc đò
- `print.from.bridge`: Cầu tre

### The end of the chapter

- `chapter.end.next`: Em đi theo ngôi sao đến chỗ thầy giáo nhé. Thầy đang chờ em. (Before: "để về làng Phù Đổng", but the exam is in the village now.)
- `quest.home.title`: Gặp lại thầy giáo
- `quest.home.teacher`: Đến gặp thầy giáo.

**Please check first:**

- `star.rest.soldier1` and the others: "chúng" for the soldiers. A softer word is "họ", which Gióng uses in `dlg.giong.rest.n1`.
- `raid.bamboo.again`: Gióng says "bạn" to the child, as in his other lines.
- `healer.dose.done`: two uses of "thang" in one line.

## The new lines of #192 to #197

These lines are new or changed since the section above. I have not checked them with a teacher or with a reader from the north.

### The legend

- `dlg.bamboo.found.n1`: Gióng nhổ bụi tre bên đường. (Before: "Gióng nhổ bụi tre bên đường. Cây tre dẻo dai, không gãy!")
- `dlg.bamboo.found.n2`: Cây tre dẻo dai, không gãy!
- `dlg.giong.farewell.turn`: Gióng quay ngựa sắt.
- `dlg.giong.farewell.up`: Gióng phi lên đỉnh núi.
- `dlg.giong.farewell.cloud`: Mây kéo xuống, và em không còn thấy Gióng nữa.
- `dlg.giong.farewell.home`: Trời tối dần. [[nghecalf]] đưa {name} về nhà ngủ.
- `chapter.end.title`: Hết truyện: Thánh Gióng (Before: "Hết chương {n}: Thánh Gióng")

### The raids and the share

- `raid.won.boss`: Xong rồi! Quân giặc chạy rồi.
- `raid.won.cross`: Xong rồi! Ngã tư an toàn rồi.
- `raid.miss.short.at`: Cháu đếm tới {n}: {ball} rơi ở cột {n}, trước {who}. Cột của {who} là cột {m}. (Before: "Cháu đếm tới {n}: {ball} rơi ở cột {n}, trước {who}. Cột của {who} xa hơn.")
- `raid.miss.long.at`: Cháu đếm tới {n}: {ball} bay tới cột {n}, qua {who}. Cột của {who} là cột {m}. (Before: "Cháu đếm tới {n}: {ball} bay tới cột {n}, qua {who}. Cột của {who} gần hơn.")

### The rides on Nghé

- `way.ride.come`: [[nghecalf]] đến rồi! Lên lưng [[nghecalf]] nào!
- `way.ride.go`: [[nghecalf]] phi nhanh như gió!
- `way.ride.trauson`: Núi Trâu Sơn ở phía trước rồi!
- `way.ride.socson`: Núi Sóc ở phía trước rồi!
- `way.ride.phudong`: Sắp về tới làng Phù Đổng rồi!

### The small events and the ferry

- `event.cart.others`: Bác đánh xe đang chờ cháu đấy.
- `event.flood.others`: Cô nông dân đang chờ cháu đấy.
- `event.market.others`: Cô bán hàng đang chờ cháu đấy.
- `event.duck.others`: Cô nuôi vịt đang chờ cháu đấy.
- `puzzle.ferry.how`: Cháu chạm vào một thứ, rồi bấm nút lớn để đưa nó lên đò. Rồi bấm nút có hình con đò để qua sông. (Before: "Cháu đứng cạnh một thứ, rồi bấm nút lớn để đưa nó lên đò. Rồi bấm nút có hình con đò để qua sông.")

**Please check first:**

- `dlg.giong.farewell.turn`, `.up`, and `.cloud`: one short line for each picture of the farewell. The old text said all in one card.
- `raid.miss.short.at`: the word "cột" comes four times in one line.
- `way.ride.come`: the name of the calf comes two times, so that a child knows who comes.

## The new lines of #198 to #203

### The last test and the end of the story (#198)

- `chapter.end.next`: Sáng mai, em đến chỗ thầy giáo nhé. Năm người tài chờ em ở đó.
- `quest.exam.practice`: Luyện với thầy giáo một chút.
- `quest.exam.again`: Quay lại gặp sứ giả của nhà vua.
- `quest.home.calling`: Gặp năm người tài ở chỗ thầy giáo.
- `title.scene.drum`: Tùng! Tùng! Tùng! Cả làng kéo đến.
- `title.scene.name`: Cháu là người tài của làng Phù Đổng!
- `title.scene.band`: Sứ giả buộc lên đầu em dải khăn vàng, giống khăn của sứ giả.
- `title.scene.joy`: Cả làng reo mừng!
- `exam.messenger.rule.again`: Ta hỏi cháu {n} câu thôi. Có hình giúp cháu đấy.
- `exam.messenger.good`: Ta thấy cháu biết {skill} rồi đấy!
- `exam.messenger.tried`: Cháu đã cố gắng làm hết bài. Ta khen cháu!
- `exam.messenger.practice`: Giờ cháu luyện thêm {skill} nhé.
- `exam.messenger.practice.go`: Cháu đến chỗ thầy giáo, rồi quay lại đây với ta.
- `practice.exam.end`: Con chịu khó luyện lắm! Giờ con quay lại gặp sứ giả nhé.
- `calling.row`: Năm người tài đang chờ con. Con chạm vào người con muốn học cùng nhé.
- `calling.scholar.say`: Con học với thầy nhé! Thầy trò mình đếm que, chia que.
- `calling.smith.say`: Cháu học với bác nhé! Bác cháu mình nung sắt cho đỏ.
- `calling.fisher.say`: Cháu học với chú nhé! Chú cháu mình xem nước lên, nước xuống.
- `calling.healer.say`: Cháu học với bà nhé! Bà cháu mình hái lá thuốc cho đủ.
- `calling.woodcutter.say`: Em học với anh nhé! Anh em mình đo tre, chặt tre cho đều.
- `calling.scholar.yes`: Hay quá! Từ nay con là học trò của thầy.
- `calling.smith.yes`: Hay quá! Từ nay cháu rèn sắt với bác.
- `calling.fisher.yes`: Hay quá! Từ nay cháu đi sông với chú.
- `calling.healer.yes`: Hay quá! Từ nay cháu hái lá thuốc với bà.
- `calling.woodcutter.yes`: Hay quá! Từ nay em lên rừng với anh.
- `chapter.end.print`: Sổ tay của em có bức tranh này, và cây tre lớn thêm một đốt.
- `exam.do.math.count.120`: đếm số
- `exam.do.math.shapes`: nhận ra các hình
- `exam.do.math.share.equal`: chia đều
- `exam.do.math.compare.100`: so sánh hai số
- `exam.do.math.add.10`: làm tính cộng
- `exam.do.math.add.20`: làm tính cộng
- `exam.do.math.sub.10`: làm tính trừ
- `exam.do.math.sub.20`: làm tính trừ
- `exam.do.math.place.1000`: tìm hàng trăm, hàng chục, hàng đơn vị
- `exam.do.math.mul.10`: làm tính nhân
- `exam.do.math.div.10`: làm tính chia
- `exam.do.math.frac.unit`: so sánh phân số
- `exam.do.math.mul.multi`: nhân số lớn
- `exam.do.math.frac.equiv`: tìm hai phân số bằng nhau
- `exam.do.math.decimal`: tính với số thập phân
- `exam.do.math.frac.unlike`: cộng phân số
- `dlg.teacher.exam.n1`: Sứ giả nhờ thầy giúp con. Thầy trò mình luyện ba câu thôi nhé.
- `dlg.messenger.practice.n1`: Cháu sang chỗ thầy giáo luyện một chút nhé. Ta chờ cháu ở đây.
- `dlg.messenger.again.n1`: Cháu quay lại rồi! Ta chỉ hỏi thêm ba câu nữa thôi.

### The touches (#199)

- `dlg.fisher.trial.n5.boat`: Mỗi lần cháu bấm nút ở đống cọc, một cọc lên thuyền. Đủ cọc thì cháu chạm vào thuyền, rồi bấm nút lớn: thuyền chở hết cọc đi một chuyến.
- `fisher.boat.empty`: Thuyền chưa có cọc. Cháu lấy cọc ở đống này trước nhé.
- `scholar.mat.full`: Trên chiếu còn que. Con chia hết các que đó đã nhé.

### The forge at K and at grade 1, and the show of the smith (#200)

- `horse.lump.enough`: {n} miếng. Đủ rồi! Giờ cháu thổi ống bễ nhé.
- `horse.lump.enough.word`: {n} miếng. Đủ rồi! Giờ cháu thổi ống bễ nhé. Ống bễ thổi gió cho lửa to lên.
- `horse.enough.ask`: Đủ sắt chưa cháu?
- `horse.blow`: Bác lấy bớt sắt ra rồi. Giờ cháu thổi ống bễ nhé.
- `dlg.smith.forge.iron`: Cháu xem này: sắt rất cứng.
- `dlg.smith.forge.fire`: Nhưng trong lửa thật nóng, sắt đỏ rực lên.
- `dlg.smith.forge.soft`: Sắt mềm ra, và bác uốn được nó.
- `dlg.smith.forge.water`: Rồi bác nhúng thép nóng vào nước. Xèo! Hơi nước bay lên, và thép cứng lại.

### The ride on Nghé (#201)

- `way.ride.egret`: Nhìn kìa, một con cò trắng bay cùng mình!
- `way.ride.giong1`: Phi nhanh lên nào, {name}! Mình phi cùng bạn đây!
- `way.ride.giong2`: Gió mát quá, {name} nhỉ?
- `way.walk.go`: Đi tiếp nào! Ngôi sao ở phía trước.

### What the voice names (#202)

- `steed.smith`: Ngựa của Gióng đấy!
- `steed.sit`: Oa, ngựa sắt cao quá!
- `map.gold`: Tre vàng óng! Lửa của ngựa sắt làm tre vàng.
- `ducks.many`: Con nào cũng no rồi. Cuối máng còn thừa cám, để dành cho gà nhé.

### The small things (#203)

- `quest.defend.fight`: Cùng Gióng đánh giặc Ân.
- `quest.defend.bamboo`: Tìm một cây tre thật chắc cho Gióng.
- `dlg.teacher.trial.n3.share`: … Que thừa thì con bỏ vào hộp.
- The lines of all the mentors, from the teacher (`.con`): Giờ đến lượt con. / Con xem trước đã nhé. / Lần sau có việc lớn hơn cho con. / Con thử trước đã, để xem nào. / Hôm trước … là con làm được.
- `loco.step`: Mỗi ô thêm {n} nhé.
- `loco.prize`: Vui quá! Bọn mình tặng bạn quả trứng này.
- `loco.again`: Chơi nữa không?
- "Nhà làng" in the place of "đình": `dlg.woodcutter.staffs.n2`, `share.rest`, `gift.thanks.elder`, `exam.place.dinh`, `hamlet.point.drum`, `dlg.giong.farewell.drum`.
- `calling.scholar.name`: Học trò. `calling.scholar.who`: Học trò là người đi học với thầy. `dlg.teacher.trial.done.n1`: … Con đếm que giỏi lắm!

### The days after the story (#205)

- The person of a job, inside a sentence: thầy giáo, bác thợ rèn, chú đánh cá, bà lang, anh tiều phu, cô nông dân, bác đánh xe, Tí, chú qua sông.
- `day.title`: Một ngày ở làng
- `day.go.scholar`: Giúp thầy giáo xếp que tính.
- `day.go.smith`: Giúp bác thợ rèn ở lò rèn.
- `day.go.fisher`: Giúp chú đánh cá ở bờ sông.
- `day.go.healer`: Giúp bà lang hái lá thuốc.
- `day.go.woodcutter`: Giúp anh tiều phu chặt tre.
- `day.go.duck`: Giúp cô nông dân tìm vịt.
- `day.go.cart`: Giúp bác đánh xe đẩy xe.
- `day.go.loco`: Chơi nhảy lò cò với Tí.
- `day.go.ferry`: Giúp chú khách qua sông.
- `day.go.planting`: Cấy lúa ở Xóm Ruộng.
- `day.go.ducks`: Cho vịt ăn ở Xóm Ruộng.
- `day.go.traps`: Đặt lờ bắt cá ở Xóm Ruộng.
- `day.go.drum`: Đánh trống ở Xóm Ruộng.
- `day.go.home`: Về nhà ăn cơm với bà.
- `day.morning.2`: {name} ơi, hôm nay {a} cần cháu. {b} cũng tìm cháu đấy.
- `day.morning.3`: {name} ơi, hôm nay {a} cần cháu. {b} và {c} cũng tìm cháu đấy.
- `day.today.2`: Hôm nay {a} cần em. {b} cũng tìm em đấy.
- `day.today.3`: Hôm nay {a} cần em. {b} và {c} cũng tìm em đấy.
- `day.supper.1`: Cháu về rồi! Bà nấu cơm xong rồi, nóng hổi đây này.
- `day.supper.2`: Hôm nay cháu giúp được nhiều người quá. Ăn no rồi ngủ ngon nhé.
- `day.scholar.more`: Hôm nay thầy cần nhiều que hơn hôm trước.
- `day.scholar.done`: Cảm ơn con! Cả lớp có que để học rồi.
- `day.scholar.gift`: Thầy tặng con hộp que này, để cạnh nhà bà nhé.
- `day.smith.more`: Hôm nay bác rèn nhiều hơn hôm trước.
- `day.smith.done`: Cảm ơn cháu! Sắt cứng lắm rồi.
- `day.smith.gift`: Bác tặng cháu cái búa nhỏ này. Cháu đeo ở thắt lưng nhé.
- `day.fisher.more`: Hàng cọc hôm nay dài hơn hôm trước.
- `day.fisher.done`: Cảm ơn cháu! Hôm nay nhà nào cũng có cá.
- `day.fisher.gift`: Chú tặng cháu cái lờ bắt cá này, để cạnh nhà bà nhé.
- `day.healer.more`: Hôm nay bà cần nhiều lá hơn hôm trước.
- `day.healer.done`: Cảm ơn cháu! Người ốm sắp khỏe rồi.
- `day.healer.gift`: Bà tặng cháu chậu tía tô này, để cạnh nhà bà cháu nhé.
- `day.woodcutter.more`: Hôm nay anh cần nhiều tre hơn hôm trước.
- `day.woodcutter.done`: Cảm ơn em! Tre này đẹp lắm.
- `day.woodcutter.gift`: Anh tặng em cái ghế tre này, để cạnh nhà bà nhé.
- `practice.read`: Con muốn luyện gì? Con chạm vào một hình nhé.
- The pictures of the practice: Đếm số liền trước, liền sau, Tìm hình, Gộp lại, Bớt đi, Chia đều, Bên nào nhiều hơn, Gộp nhiều hơn, Bớt nhiều hơn, Hàng trăm, chục, đơn vị, Bảng nhân, Bảng chia, So sánh phân số, Nhân số có nhiều chữ số, Phân số bằng nhau, Cộng và trừ số thập phân, Cộng phân số khác mẫu.
- `quiz.count.dots`: Con đếm các chấm trong tranh nhé. `quiz.look.picture`: Con nhìn tranh này nhé.

### The fast hands (#206)

- `scholar.sum`: {n} que.
- `scholar.each`: Mỗi bàn {n} que.
- `share.each`: Mỗi chiếu {n} bao.
- `hands.tie.rod-bundle`: Đúng một bó rồi. Giờ con bấm một cái là được cả bó.
- `hands.tie.rod-bigbundle`: Đúng mười bó rồi. Giờ con bấm một cái là được cả bó to.
- `hands.round.rod-bundle`: Bàn nào cũng có một bó. Giờ con bấm một cái là mỗi bàn thêm một bó.
- `hands.round.rod-hand`: Bàn nào cũng bằng nhau. Giờ con bấm một cái là mỗi bàn thêm một que.
- `hands.dose.herb-dose`: Đủ một thang rồi. Giờ cháu bấm một cái là được cả thang.
- `hands.round.sack`: Bằng nhau rồi! Giờ mỗi lần bấm, mỗi chiếu thêm một bao.

### The touches (#208)

- `face.teacher`: Thầy giáo. Thầy dạy đếm que, bó que. `face.smith`: Bác thợ rèn. Bác làm đồ bằng sắt. `face.fisher`: Chú đánh cá. Chú cắm cọc để giữ cá. `face.healer`: Bà lang. Bà hái lá làm thuốc. `face.woodcutter`: Anh tiều phu. Anh chặt tre, chặt củi.

### The small things (#209)

- `dlg.smith.trial.n3`: Đây là thanh sắt. Sắt nằm trong lửa, cạnh cái đe.
- `woodcutter.long.part`: Khúc này dài hơn {part} cây tre. `woodcutter.short.part`: Khúc này ngắn hơn {part} cây tre.
- `band.grandma`: Ôi, cháu bà đeo khăn vàng! Đẹp quá! `band.elder`: Khăn vàng của sứ giả đây mà! Cả làng tự hào về cháu. `band.teacher`: Con đeo khăn vàng rồi! Thầy vui lắm. `band.smith`: Khăn vàng sáng như lửa lò của bác! Cháu giỏi quá. `band.fisher`: Ồ, khăn vàng của sứ giả! Chú đứng xa đã thấy rồi. `band.healer`: Cháu đeo khăn vàng đẹp quá. Bà mừng cho cháu. `band.woodcutter`: Khăn vàng đẹp quá! Em là người tài của làng mình rồi.
- `parent.time.end`: Ở cuối truyện Thánh Gióng, trò chơi chờ đến tấm thẻ cuối cùng, nhiều nhất thêm {n} phút.

### The signs of the bridge (#210)

- `world.bridge.long`: Tấm này dài quá. Chỗ trống còn dài {n}.
- `mentor.bridge.guessed`: Cháu đoán {n} tấm nhé. `mentor.nghe.bridge.guessed`: Bạn đoán {n} tấm nhé.

### One way around the court (#212)

- `loco.demo`: Xem bọn mình nhảy trước nhé: lên bên này, về bên kia. `loco.in`: Trúng rồi! Bấm nút lớn để nhảy lò cò nhé. `loco.far`: Giữ nút lâu hơn để nhảy qua.
- `loco.rest`: Nghỉ chân ở đây một chút. Rồi nhảy xuống bên kia nhé. `loco.pick`: Mảnh sành của bạn đây!
- `loco.fail.line`: Ối, chạm vạch rồi! Lùi lại một ô nhé. `loco.fail.shard`: Ối, giẫm vào ô có mảnh sành rồi! Giữ nút lâu hơn nhé.
- `loco.how.hop`: Bấm nút lớn để nhảy từng ô. Trước ô có mảnh sành, giữ nút lâu hơn để nhảy qua.

### The dinner of bà (#213)

- `day.meal.rice`: Cơm mới ngon quá! Cháu ăn nhiều vào nhé. `day.meal.fish`: Cá cháu mang về đây. Ngon quá! `day.meal.eggs`: Trứng cháu mang về đây. Ngon tuyệt! `day.meal.greens`: Rau của bà lang cho cháu đây. Canh ngọt quá! `day.meal.box`: Hộp que của thầy giáo đẹp quá! Cháu ăn cơm đi nào. `day.meal.anvil`: Cái đe của bác thợ rèn đẹp quá! Cháu ăn cơm đi nào. `day.meal.bench`: Cái ghế của anh tiều phu đẹp quá! Cháu ăn cơm đi nào. `day.meal.planting`: Cháu cấy lúa giúp mọi người đấy. Mai này lại có cơm ngon!
- `day.touch.fisher`: Lờ có cá rồi! Tối nay bà nướng cá nhé. `day.touch.fisher.none`: Lờ chưa có cá. Sáng mai cháu lại xem nhé. `day.touch.scholar`: Trong hộp có mười que tính. `day.touch.smith`: Keng! Cái đe con kêu hay quá. `day.touch.healer`: Tía tô tốt quá! Bà nấu canh cho cháu nhé. `day.touch.woodcutter`: Cháu ngồi nghỉ một lúc nhé.
- `day.smith.gift`: Bác tặng cháu cái búa nhỏ và cái đe con này. Cháu đeo búa ở thắt lưng nhé.
- The dinner: a family sits on a reed mat (chiếu) around a round tray (mâm), with the pot of rice beside the person who serves. The lamp is an oil lamp on a stand. This is right for the old Red River village; please check the shape of the tray and the lamp.

### The small things and the answers (#214)

- The new thing with the chosen helper: `day.scholar.more`: Hôm nay thầy cần nhiều que hơn hôm trước. `day.scholar.fresh.0`: Hôm nay lớp thầy có thêm bạn mới. Con xếp que giúp thầy nhé. `day.scholar.fresh.0.it`: Bạn ấy mới đến lớp thầy hôm nay. `day.scholar.fresh.1`: Hôm nay một bạn ở Xóm Ruộng đến học. Con xếp que giúp thầy nhé. `day.scholar.fresh.1.it`: Bạn ấy ở Xóm Ruộng đến đây học đấy. `day.scholar.fresh.2`: Hôm nay một em bé đến lớp học đếm. Con xếp que giúp thầy nhé. `day.scholar.fresh.2.it`: Em bé này thích đếm que lắm. `day.smith.more`: Hôm nay bác rèn nhiều hơn hôm trước. `day.smith.fresh.0`: Hôm nay bác rèn cái cuốc. Cháu giúp bác nhé. `day.smith.fresh.0.it`: Cái cuốc này cháu giúp bác rèn đấy. `day.smith.fresh.1`: Hôm nay bác rèn cái liềm gặt lúa. Cháu giúp bác nhé. `day.smith.fresh.1.it`: Cái liềm này cháu giúp bác rèn đấy. `day.smith.fresh.2`: Hôm nay bác rèn cái cày cho con trâu kéo. Cháu giúp bác nhé. `day.smith.fresh.2.it`: Cái cày này cháu giúp bác rèn đấy. `day.fisher.more`: Hàng cọc hôm nay dài hơn hôm trước. `day.fisher.fresh.0`: Hôm nay chú bắt cá to. Cháu giúp chú nhé. `day.fisher.fresh.0.it`: Giỏ cá to này là nhờ cháu đấy. `day.fisher.fresh.1`: Hôm nay chú bắt cua. Cháu giúp chú nhé. `day.fisher.fresh.1.it`: Giỏ cua này là nhờ cháu đấy. `day.fisher.fresh.2`: Hôm nay chú bắt tôm. Cháu giúp chú nhé. `day.fisher.fresh.2.it`: Giỏ tôm này là nhờ cháu đấy. `day.healer.more`: Hôm nay bà cần nhiều lá hơn hôm trước. `day.healer.fresh.0`: Hôm nay bác này bị ho. Cháu hái lá thuốc giúp bà nhé. `day.healer.fresh.0.it`: Bác này uống thuốc là hết ho thôi. `day.healer.fresh.1`: Hôm nay em bé này đau bụng. Cháu hái lá thuốc giúp bà nhé. `day.healer.fresh.1.it`: Em bé uống thuốc là hết đau bụng thôi. `day.healer.fresh.2`: Hôm nay cô này bị cảm. Cháu hái lá thuốc giúp bà nhé. `day.healer.fresh.2.it`: Cô này uống thuốc là khỏe thôi. `day.woodcutter.more`: Hôm nay anh cần nhiều tre hơn hôm trước. `day.woodcutter.fresh.0`: Hôm nay anh làm cái thang. Em chặt tre giúp anh nhé. `day.woodcutter.fresh.0.it`: Cái thang này em giúp anh làm đấy. `day.woodcutter.fresh.1`: Hôm nay anh làm cái hàng rào. Em chặt tre giúp anh nhé. `day.woodcutter.fresh.1.it`: Cái hàng rào này em giúp anh làm đấy. `day.woodcutter.fresh.2`: Hôm nay anh làm cái chõng tre. Em chặt tre giúp anh nhé. `day.woodcutter.fresh.2.it`: Cái chõng tre này em giúp anh làm đấy.
- The third round: `day.go.ferry`: Giúp chú khách qua sông. `day.who.ferry`: chú qua sông `day.planting.third`: Hết ô rồi. Cảm ơn cháu! Cháu muốn cấy thêm thì gọi cô nhé. `day.ducks.third`: Đàn vịt no rồi. Cảm ơn em! Em muốn cho ăn nữa thì gọi chị nhé. `day.traps.third`: Hôm nay đủ cá rồi. Cảm ơn cháu! Cháu muốn đặt lờ nữa thì gọi chú nhé. `day.drum.third`: Cháu đánh trống hay lắm! Cháu muốn đánh nữa thì gọi ông nhé.
- The bar of the iron horse: `horse.step.hammer`: Sắt lên đe rồi! Các bác đập nào! `horse.step.anvil`: Sắt vào lò rồi! Chờ sắt đỏ rực như quả gấc nhé. `horse.step.anvil.word`: Sắt vào lò rồi! Chờ sắt đỏ rực như quả gấc nhé. Rồi bác đặt sắt nóng lên đe. Đe là một cục sắt to và nặng.
- The man with the cart, and the farmer: `mentor.cart.show.sizes`: Chồng này {a} hòn, chồng kia {b} hòn. Mỗi lần cháu lấy một chồng, rồi chèn vào hố nhé. `mentor.flood.show.sizes`: Chỗ này {a} thùng, chỗ kia {b} thùng. Mỗi lần cháu xách một chỗ, rồi đổ ra mương nhé.
- The teacher and the smith: `dlg.teacher.trial.n3.groups`: Bó đầu tiên: {g} que. `dlg.teacher.trial.n4.groups`: Con lấy một sợi dây ở rổ kia, rồi đặt que lên chiếu. Đủ rồi thì con đến chỗ thầy và bấm nút lớn. `smith.quench.again`: Cháu nhớ không? Sắt đỏ thì nhúng ngay. `scholar.bundles`: Được một bó rồi! Thầy cần {n} bó. Mỗi bó một sợi dây.
- The other changed lines: `map.river`: Sông Đuống chảy ra biển. Chỗ này nước sâu. Hãy lội qua chỗ cạn, nơi có đá kê chân. `map.river.fixed`: Sông Đuống chảy ra biển. Cây cầu tre cháu sửa đã vững rồi. `map.river.plain`: Sông Đuống chảy ra biển. `map.river.bridge`: Sông Đuống chảy ra biển. Chỗ này nước sâu. Cầu đã gãy. Chú đánh cá cần cháu sửa cầu. `dlg.fisher.trial.n2`: Đây là hàng cọc giữ cá của chú. Chú cắm hai cọc đầu rồi. `dlg.fisher.trial.n5`: Mỗi khe bằng khe này nhé. `dlg.fisher.trial.n2.measure`: Đây là hàng cọc giữ cá của chú. Chú cắm một cọc ở đầu hàng rồi. `dlg.fisher.trial.n2.bank`: Đây là hàng cọc giữ cá của chú, từ bờ tới cái phao đỏ. `dlg.fisher.trial.n4.measure`: Mỗi khe dài bằng cây gậy này. Từ cọc này tới phao dài {k} gậy. `dlg.fisher.trial.n4.trees`: Mỗi khe dài bằng cây gậy này. Từ bờ tới phao dài {k} gậy. `dlg.fisher.trial.n4.half`: Mỗi khe dài một gậy rưỡi. Từ bờ tới phao dài {x}. `dlg.giong.boss.n1`: Tướng giặc [[an]] đang ở chân núi Trâu Sơn. Chúng ta cùng đến đó nào! `npc.traveler.name`: Chú qua sông `world.market.east`: Hôm nay xóm bên có phiên chợ đấy. Cháu đi về phía mặt trời mọc nhé. `calling.fisher.line.3`: Học với chú đánh cá: đo bằng cây gậy xem hàng cần bao nhiêu cọc. `calling.fisher.line.5`: Học với chú đánh cá: đo bằng nửa cây gậy. `dlg.fisher.trial.done.n1`: Nhìn kìa, cá ở lại hết rồi! Cháu cắm cọc giỏi như một Ngư dân. `dlg.fisher.practice.end.n1`: Cá ở lại hết rồi, {name}! Chú cảm ơn con. Giờ con chọn nhé: ở lại chơi tiếp, hoặc về chỗ cũ. `practiceLink.cam-coc.title`: Cắm cọc giữ cá `fisher.why.measure`: {k} gậy, mỗi gậy một cọc: {n} cọc. `fisher.why.half`: {x} gậy rưỡi, mỗi khe một gậy rưỡi: {g} khe, {n} cọc. `fisher.why.halfWhole`: {x} gậy, mỗi khe một gậy rưỡi: {g} khe, {n} cọc. `fisher.poles.12`: sáu gậy `fisher.poles.15`: bảy gậy rưỡi `fisher.poles.18`: chín gậy `fisher.poles.21`: mười gậy rưỡi `fisher.tight.here`: Chỗ này chật quá. Mỗi khe bằng khe của chú nhé. `fisher.tight.rule`: Mỗi khe bằng khe của chú: rộng quá thì cá chui ra.
- The things of the days: the pupil from Xóm Ruộng, the hoe (cuốc), the sickle (liềm), the plow (cày), the bamboo bed (chõng tre), the ladder, the fence, and the baskets of fish, crabs, and shrimps are things of an old Red River village. The iron horse: the bar turns red in the hearth, two smiths hit it on the anvil, and then it goes into the water. Two strikers with one smith is how a village forge worked. Is that right for the time of Hùng kings, or is it too late a picture?

### The child chooses, and the button does not know the number (#215)

- The bridge: `mentor.bridge.enough`: Cháu thấy đủ dài rồi thì chạm vào cầu nhé. `mentor.bridge.rest`: Chỗ trống còn dài {n}. Cháu muốn đổi tấm nào thì chạm vào tấm đó. (Nghé says the same two lines with "bạn".) `world.bridge.full`: Chỗ gãy kín ván rồi. Tấm này thừa.
- The ducks: `event.duck.put`: {n} con rồi. `event.duck.put.one`: Một con rồi.
- The river: `puzzle.ferry.sides`: Bên này có {here}. Bên kia còn {there}. `puzzle.ferry.all`: Cả ba thứ còn ở bên này. `puzzle.ferry.all.two`: Cả hai thứ còn ở bên này. `puzzle.ferry.light`: Đò không chở gì cũng qua sông được. Cháu chạm vào con đò nhé.

### The first ten minutes (#216)

- The elder: `dlg.elder.intro.any`: Cháu đến với ai trước cũng được.
- The smith (two boxes; the colors and the anvil come during the work): `dlg.smith.trial.n1`: Cháu đến đúng lúc! Thanh sắt đang nung trong lửa. `dlg.smith.trial.n1.pieces`: Cháu đến đúng lúc! Bác cần {pieces} thanh sắt, từng thanh một. `dlg.smith.trial.n1.fair`: Hôm nay mình thử một việc: bác lấy hai thanh nóng như nhau ra khỏi lò. `dlg.smith.trial.n4`: Sắt đỏ rực thì cháu bấm nút lớn để thả vào máng nước. `dlg.smith.trial.n4.color`: Khi sắt đỏ như quả gấc, cháu bấm nút lớn để thả sắt vào máng nước. `dlg.smith.trial.colors`: Sắt trong lửa đổi màu: đỏ sẫm như hòn than, đỏ tươi như quả gấc, cam như quả quýt chín, rồi vàng như củ nghệ. `dlg.smith.trial.anvil`: Đây là cái đe: đe là một cục sắt to và nặng.
- The fisher: `dlg.fisher.trial.n1`: Giúp chú bắt cá nhé. Đây là hàng cọc giữ cá của chú. `dlg.fisher.trial.n1.measure`: Giúp chú bắt cá nhé. Chú cắm một cọc ở đầu hàng rồi. `dlg.fisher.trial.n1.bank`: Giúp chú bắt cá nhé. Hàng cọc giữ cá đi từ bờ tới cái phao đỏ. `dlg.fisher.trial.n5.boat`: Đủ cọc thì cháu chạm vào thuyền, rồi bấm nút lớn: thuyền chở hết cọc đi một chuyến.
- The healer: `dlg.healer.trial.n1`: Bà cần lá thuốc. Cháu bỏ vào giỏ mỗi loại {each} bó nhé. `dlg.healer.trial.n1.doses`: Bà cần {k} thang thuốc. Một thang có {a} bó ngải cứu, {b} bó tía tô, {c} bó rau má, như gói này. `dlg.healer.trial.n1.model`: Bà cần {k} thang thuốc. Đây là giỏ mẫu. Giỏ mẫu có hai gói. Mỗi gói là một thang. `dlg.healer.trial.n1.fraction`: Bà cần {n} bó lá: {f:1/2} là rau má, {f:1/3} là tía tô, còn lại là ngải cứu.
- The woodcutter: `dlg.woodcutter.trial.n1`: Cây tre này đổ rồi. Anh cần {parts} khúc dài bằng nhau. `dlg.woodcutter.trial.n1.unit`: Cây tre này đổ rồi. Anh cần {part} cây tre để làm cầu. `dlg.woodcutter.trial.n1.equiv`: Cây tre này đổ rồi. Anh cần {part} cây tre để làm cầu, phần còn lại làm cọc. `dlg.woodcutter.trial.n1.unlike`: {f:1/3} cây tre cho cái cầu, {f:1/4} cho hàng rào, phần còn lại cho bếp.
- "Bạn gái" starts with long hair and a shirt (áo) in indigo. The child can change both on the next page. Is this good for a girl of the time of the Hùng kings?

### The small things (#217)

- The teacher: `scholar.ten`: Đầy khung rồi. Con buộc lại nhé. `scholar.ten.bundles`: Đủ mười bó rồi. Con buộc thành một bó lớn nhé. `scholar.open`: Mở một bó ra trên chiếu nhé.
- The result of the test names one thing that went well and one thing to practice: `exam.placement.good`: Em {skill} giỏi lắm. `exam.placement.next`: Còn {skill} thì mình sẽ học thêm. `exam.messenger.placement.good`: Cháu {skill} giỏi lắm. The words for the skills are the words of a child: tính cộng, tính trừ, tính nhân, tính chia, cộng và trừ, cộng và trừ số lớn, nhân nhanh, đo mảnh vườn, so sánh các phần bánh, tìm hai phần bánh bằng nhau, cộng các phần bánh, cộng hai phần bánh khác nhau, tính số có dấu phẩy.
- The fisher at a row that holds, before each remark: `fisher.held`: Đủ hàng rồi!
- The woodcutter after a cut off the middle: `woodcutter.move`: Vạch dịch về phía khúc dài nhé.
- The person of Xóm Ruộng after the third round: `day.enough`: Hôm nay thế là đủ rồi. Mai nhé!
- For parents: `parent.numbers`: Cách viết số ở trường của con. `parent.numbers.comma`: 1,5 và 6 : 2. `parent.numbers.point`: 1.5 và 6 ÷ 2.
- **For the person who knows the history: the two smiths of the iron horse.** Two strikers with one smith is how a village forge worked in later times. We do not know it for the time of the Hùng kings. I keep them, because the friends of the smith hammer the iron horse in our story. Is this possible for that time, and if it is not, who helps the smith?

### The words of the second story (#218)

- The names of the new skills in the notebook, and the three questions of each one, are in `data/skills.json` and `data/questions/science.json` (skills with `chapter: 3`). The prints have short names from the work: "Lá ghép vuông", "Khung đầy gạo", and so on (`print.math.*` in `i18n/vi.json`).
- The order of the chapters: Thánh Gióng is chapter 2, and Văn Lang is chapter 3.

### Gói bánh (#219)

- The start, the layers, and the strings: `tet.goi.start`: Gói bánh với bà nhé. `tet.goi.order`: Gạo, đậu, thịt, đậu, gạo. `tet.goi.order.help`: Đến lượt cái này. Cháu nhìn bánh của bà nhé. `tet.goi.wait`: Chưa đến lượt nó đâu. Cháu nhìn bánh của bà nhé. `tet.goi.word.rice`: Gạo nếp. `tet.goi.word.bean`: Đậu xanh. `tet.goi.word.meat`: Thịt. `tet.goi.ties`: Buộc lạt: hai sợi dọc, hai sợi ngang. `tet.goi.pull`: Kéo một cái cho chặt nào! `tet.goi.neat`: Cái bánh này vuông vức quá! `tet.goi.crooked`: Cái này hơi lệch một tí, bà vẫn thích lắm. `tet.goi.next`: Bà cháu mình gói một cái nữa nhé.
- K: `tet.goi.square.ask`: Cái nào vuông? `tet.goi.square.miss`: Ơ, gạo chảy ra chỗ hở kìa. Bà hốt lại nhé. `tet.goi.square.help`: Bốn cạnh bằng nhau thì mới vuông. Cái này này. `tet.goi.square.good`: Vuông rồi! Gạo không chảy ra đâu.
- Grade 1: `tet.goi.parts.ask.0`: Cháu xếp lá cho kín đáy khung nhé. `tet.goi.parts.ask.1`: Lần này cháu xếp kiểu khác nhé. `tet.goi.parts.miss`: Còn hở một chỗ, gạo chảy ra kìa. `tet.goi.parts.help`: Lá này vừa chỗ đấy. `tet.goi.parts.full`: Hết chỗ rồi. `tet.goi.parts.fit`: Lá này không vừa chỗ còn hở đâu. `tet.goi.parts.out`: Lấy bớt lá trong khung ra, rồi mình xếp lại. `tet.goi.parts.good`: Kín khung rồi, vuông quá!
- Grade 2: `tet.goi.rows.ask`: Cháu đếm hàng, đếm ô của khung, rồi chọn khay lá vừa khít nhé. `tet.goi.rows.short`: Còn hở một hàng kìa. `tet.goi.rows.over`: Dư lá rồi, thò cả ra ngoài. `tet.goi.rows.help`: Khay này có số hàng và số ô bằng cái khung. `tet.goi.rows.good`: Vừa khít! {n} hàng, mỗi hàng {n} ô.
- Grade 3: `tet.goi.cover.ask`: Cháu chọn khay vừa đủ ô lá để kín đáy khung nhé. `tet.goi.cover.short`: Còn hở mấy ô kìa.
- Grade 4: `tet.goi.string.ask`: Lạt đi một vòng quanh bánh, thêm hai gang để buộc nút. Cháu chọn sợi vừa đủ nhé. `tet.goi.string.short`: Hai đầu lạt chưa gặp nhau. Còn thiếu chừng kia kìa. `tet.goi.string.over`: Dài quá, thừa cả một khúc! `tet.goi.string.help`: Bốn cạnh bánh, rồi thêm hai gang cho cái nút. Sợi này này. `tet.goi.string.good`: Hai đầu lạt gặp nhau rồi, vừa đủ để buộc nút!
- Grade 5: `tet.goi.blocks.ask`: Khung dài {n} gang, rộng {n} gang, cao {h} gang. Cháu chọn khay gạo vừa đầy khung nhé. `tet.goi.blocks.short`: Gạo chưa đầy khung. Còn thiếu cả một lớp kìa. `tet.goi.blocks.over`: Gạo cao hơn khung rồi, tràn mất thôi. `tet.goi.blocks.help`: Đếm một lớp trước, rồi xem khung cao mấy lớp. Khay này này. `tet.goi.blocks.good`: Đầy vừa khung! {h} lớp, lớp nào cũng như nhau.
- The end of the practice: `dlg.grandma.practice.end.n1`: Bánh cháu làm đẹp lắm, {name}! Cháu ở lại chơi tiếp, hay về thì chọn nhé.
- **For the person who knows the food: the marks of the string.** A string has a mark at each hand span (gang) only so that a child can count; a real lạt has no marks. The five layers and the four strings are the usual ones. Is the word "gang" right for the bà of a village?

### Nồi bánh (#220)

- The start and the end: `tet.noi.start`: Bánh vào nồi nào. Cháu xếp với bà nhé. `tet.noi.fire`: Nhóm lửa thôi cháu. `tet.noi.torch`: Đuốc cháy hết một nấc là một giờ. `tet.noi.torch.six`: Bây giờ là sáu giờ tối. Đuốc cháy hết một nấc là một giờ. `tet.noi.sleep`: Buồn ngủ thì cháu nằm xuống chiếu này. Bà canh cho. `tet.noi.sleeps`: Ngủ đi cháu, bà canh cho. `tet.noi.morning`: Sáng rồi! Mình vớt một cái ra xem nào. `tet.noi.open`: Cháu bóc lá ra đi. `tet.noi.rice`: Gạo chín rồi thì không thành gạo sống lại được nữa. `tet.noi.iron`: Sắt của bác thợ rèn thì khác: nguội rồi, nung lại là mềm.
- K, with the four pictures: `tet.noi.ask.evening`: Mặt trời lặn thì thêm nước. Cháu chỉ cho bà lúc đó nhé. `tet.noi.ask.night`: Trời đầy sao thì thêm nước nữa. Cháu chỉ lúc đó nhé. `tet.noi.ask.morning`: Gà gáy thì vớt bánh. Cháu chỉ lúc đó nhé. `tet.noi.help.card`: Lúc này này. Cháu nhìn bầu trời trong tranh nhé.
- Grades 1 and 2: `tet.noi.ask.water`: {n} giờ nữa thì thêm nước. Cháu đánh dấu lên đuốc nhé. `tet.noi.ask.done`: {n} giờ nữa thì bánh chín. Cháu đánh dấu lên đuốc nhé. `tet.noi.ask.each`: Cứ {n} giờ thêm nước một lần. Cháu đánh dấu hết cây đuốc nhé. `tet.noi.help.notch`: Đếm từ ngọn lửa, mỗi nấc một giờ. Chỗ này này. `tet.noi.help.all`: Đếm từ ngọn lửa rồi đánh dấu, xong lại đếm tiếp. Chỗ này này.
- Grades 3 to 5: `tet.noi.ask.hour`: {h} thì thêm nước. Cháu đánh dấu lên đuốc nhé. `tet.noi.ask.ten`: Luộc từ sáu giờ tối, đủ mười giờ thì bánh chín. Cháu đánh dấu nhé. `tet.noi.ask.both`: Cứ {a} giờ thêm củi, cứ {b} giờ thêm nước. Cháu đánh dấu lần đầu cả hai cùng đến nhé. `tet.noi.ask.half`: Cứ {n} giờ rưỡi thêm nước một lần. Cháu đánh dấu lúc bà thêm đủ {k} lần nhé. The hours: tám giờ tối, chín giờ tối, mười giờ đêm, mười hai giờ đêm, một giờ sáng, hai giờ sáng.
- The mark in time, too early, and too late: `tet.noi.good.water`: Đúng lúc quá! Nồi bánh reo lên kìa. `tet.noi.good.both`: Củi với nước đến cùng một lúc. Đúng quá! `tet.noi.good.done`: Đúng giờ rồi, bánh chín! `tet.noi.good.all`: Lần nào cũng đúng lúc. Bà nhờ cháu canh nồi được đấy! `tet.noi.early.water`: Nước còn đầy mà, chưa cần thêm đâu cháu. `tet.noi.early.both`: Chưa đủ cả hai đâu cháu. Mình chờ thêm nhé. `tet.noi.early.done`: Bánh chưa chín đâu, luộc thêm nhé. `tet.noi.late.water`: Ơ, nước cạn rồi! Bà thêm ngay đây. Bánh không sao đâu. `tet.noi.late.done`: Quá giờ một tí rồi, bánh vẫn ngon cháu ạ. `tet.noi.past`: Lúc đó qua rồi cháu ạ.
- Between two marks: `tet.noi.small.fisher`: Chú mang ít củi sang đây. Cho chú ngồi với nhé. `tet.noi.small.owl`: Cú kêu đấy. Nó cũng thức như bà cháu mình. `tet.noi.small.mother.s1`: Hồi bà còn bé, mẹ bà cũng ngồi canh nồi thế này. `tet.noi.small.mother.s2`: Mẹ kể chuyện, kể đến lúc bà ngủ gục. `tet.noi.small.mother.s3`: Sáng ra, cái bánh bé nhất là của bà. `tet.noi.small.nghe`: Nghé gối đầu bên chân cháu rồi kìa. `tet.noi.small.star`: Kìa, sao băng!
- **For the person who knows the food: the hours.** The pot boils for ten hours at grade 3 ("đủ mười giờ"), and water comes in each two, three, or four hours. Real pots need ten to twelve hours and water more often. Is this good for a story?
- **For the person who knows the history: the torch as a clock.** A torch with notches is my idea from the issue; I have no source that people at that time did this. The word "giờ" is the hour of today. The old people had "canh" (five in a night). Is a note for parents necessary?

### Cắt bánh (#221)

- The start and the needs: `tet.cat.open`: Bánh nguội rồi. Cháu bóc lá ra đi. `tet.cat.ask.2`: Mình cắt bằng lạt, không dùng dao. Cháu đặt lạt chia cho hai bà cháu nhé. `tet.cat.ask.guests`: Có khách kìa! Cháu cắt cho mỗi người một phần nhé. `tet.cat.ask.3`: Lần này ba người ăn. Cháu đặt lạt cho đều nhé. `tet.cat.ask.4`: Bốn cái bát đây rồi. Cháu đặt lạt cho đều nhé. `tet.cat.ask.other`: Vẫn bốn người ăn, mà bà muốn miếng kiểu khác cơ. `tet.cat.ask.eight`: Cháu đặt lạt cắt bánh làm tám phần cho đều nhé. `tet.cat.ask.34`: Ba cái bánh, bốn người ăn. Cháu đặt lạt cho ai cũng bằng nhau nhé. `tet.cat.ask.38`: Vẫn ba cái bánh, mà giờ tám người ăn. Cháu đặt lạt nhé.
- After the cut: `tet.cat.good`: Phần nào cũng bằng nhau. Ai cũng vui! `tet.cat.both`: Miếng vuông hay miếng chéo thì cũng bằng nhau, đều là một phần tư. `tet.cat.eight`: Tám miếng đều tăm tắp! Mỗi miếng là một phần tám. `tet.cat.each`: Ai cũng bằng nhau: mỗi người {p} cái bánh! `tet.cat.bigger`: Miếng này to hơn miếng kia. Mình cắt cái khác nhé. `tet.cat.empty`: Ơ, bát này chưa có bánh. `tet.cat.left`: Còn thừa bánh kìa. Nghé cứ nhìn mãi. `tet.cat.fewer`: Chưa đủ tám phần. Mình cắt cái khác nhé. `tet.cat.more`: Nhiều hơn tám phần mất rồi. Mình cắt cái khác nhé. `tet.cat.same`: Kiểu này mình vừa cắt rồi. Cháu thử kiểu khác nhé.
- The help: `tet.cat.help.2`: Lạt đi qua chính giữa thì hai bên mới bằng nhau. Chỗ này này. `tet.cat.help.3`: Hai sợi, ba phần rộng bằng nhau. Chỗ này này. `tet.cat.help.4`: Sợi nào cũng đi qua chính giữa bánh. Chỗ này này. `tet.cat.help.8`: Bốn sợi, sợi nào cũng qua chính giữa. Chỗ này này. `tet.cat.help.give`: Mỗi miếng là một phần tám. Cháu đếm cho đủ {p} nhé. `tet.cat.help.lay`: Cháu xếp từng miếng cho kín miếng của bà nhé.
- Pieces for a person, and pieces on the piece of bà (grades 3 and 4): `tet.cat.give.grandma`: Cho bà {p} thôi. Đủ rồi thì cháu chạm vào cái bát nhé. `tet.cat.give.fisher`: Chú đói quá, cho chú {p} nhé. `tet.cat.short`: Cho thêm một chút nữa nhé. `tet.cat.over`: Nhiều quá, ăn không hết đâu. Cháu lấy lại nhé. `tet.cat.part`: {p}, đúng rồi cháu! `tet.cat.lay`: Miếng của bà là {p} cái bánh. Cháu xếp lên cho vừa khít nhé. `tet.cat.lay.short`: Còn hở một chỗ kìa. `tet.cat.lay.over`: Thò ra ngoài rồi. Cháu xếp lại nhé. `tet.cat.lay.good`: Khít rồi! {p} bằng đúng {q}. The fractions in words: một phần tư, một nửa, ba phần tư, một phần tám, hai phần tám … sáu phần tám.
- The thanks of the persons, one line of Tết each: `tet.cat.thanks.grandma`: Bánh ngon quá! Cháu hay ăn chóng lớn nhé. `tet.cat.thanks.fisher`: Chú cảm ơn cháu. Năm mới thuyền đầy cá nhé! `tet.cat.thanks.healer`: Cảm ơn cháu. Chúc cả nhà cháu mạnh khoẻ. `tet.cat.thanks.smith`: Cảm ơn cháu. Năm mới lò luôn đỏ lửa nhé! `tet.cat.thanks.woodcutter`: Cảm ơn cháu. Chúc nhà nhà no ấm. `tet.cat.thanks.teacher`: Cảm ơn con. Năm mới chăm ngoan nhé.
- **For the person who knows the food: the string.** The strings lie on the cake and go through it from the top. At home people lay the strings under the cake and pull them up, or turn the cake over. Is the short way good for the game?
- **For the person who knows the food: three strips.** At grade 2 the cake is cut in three strips for three persons. I have not seen this at a real table, where the cake is cut in eight or in nine. Is it strange?

### Tết in the yard of bà (#223)

- The invitation, and the way on after each part: `dlg.grandma.tet.call.0`: Sắp Tết rồi. Gói bánh với bà nhé. `dlg.grandma.tet.call.1`: Bánh gói xong rồi đấy. Đêm nay canh nồi bánh với bà nhé. `dlg.grandma.tet.call.2`: Bánh chín rồi. Sáng nay cả làng sang chơi đấy. `dlg.grandma.tet.call.3`: Còn một cái bánh cuối cùng. Cháu sang với bà nhé. `dlg.grandma.tet.next.1`: Bánh gói xong rồi! Tối nay cháu canh nồi bánh với bà nhé. `dlg.grandma.tet.next.2`: Bánh chín rồi! Mình mời cả làng sang ăn Tết nhé. `dlg.grandma.tet.yes`: Cháu sang với bà ạ! `dlg.grandma.tet.no`: Để lúc khác bà nhé. `dlg.grandma.tet.go`: Dạ, mình làm luôn đi bà! `dlg.grandma.tet.later`: Để hôm khác bà nhé.
- The evening: `tet.day.evening`: Khách đến rồi. Cháu ra chào đi. `tet.line.fisher.wood`: Chú mang củi đây. Lửa đỏ cả đêm, ấm cả nhà! `tet.line.healer.leaf`: Bà mang lá dong lót đáy nồi. Bánh sẽ xanh và ngon lắm. `tet.day.night`: Đủ củi, đủ lá rồi. Đêm nay bà cháu mình canh nồi bánh.
- The morning, one line of Tết for each guest: `tet.day.morning`: Bánh treo cho ráo nước rồi. Cả làng sang chơi kìa! `tet.line.teacher`: Thầy tặng con bó que. Năm mới, học vui nhé! `tet.line.smith`: Bác rèn cái kiềng mới. Bếp nhà cháu đỏ lửa cả năm! `tet.line.fisher`: Chú có con cá to. Tết này nhà mình no đủ nhé! `tet.line.healer`: Bà mang nắm lá mùi. Tắm nước lá mùi, cả năm khỏe mạnh! `tet.line.woodcutter`: Anh gọt ống tre mới. Năm mới em lớn nhanh như măng! `tet.line.duck-girl`: Vịt con cũng sang chơi Tết này. Nó đeo nơ đấy! `tet.line.loco-child`: Tớ cho cậu hòn cái đẹp nhất. Tết mình chơi lò cò nhé! `tet.line.loco-child-2`: Tớ hái hoa cải vàng này. Tết rồi, vui quá! `tet.day.cut`: Đông đủ cả rồi. Bà cháu mình cắt bánh nào!
- The last cake: `tet.last.ask`: Còn một cái bánh. Cái này để phần ai? `tet.last.help`: Ai cũng được cháu ạ. Cháu thử nhìn người này xem. `tet.last.grandma`: Ôi, phần bà đây! Bà thương cháu lắm. `tet.last.teacher`: Cho thầy đây à! Thầy cảm ơn con. Thầy vui lắm. `tet.last.smith`: Phần bác đây à! Bác cười suốt cả ngày cho xem! `tet.last.fisher`: Cho chú đây à! Chú mang về khoe cả bến sông! `tet.last.healer`: Phần bà đây à! Cảm ơn cháu, bà quý lắm. `tet.last.woodcutter`: Cho anh đây à! Anh cảm ơn em nhiều nhé! `tet.last.duck-girl`: Cho chị đây à! Chị mang về cho cả nhà chị nhé. `tet.last.loco-child`: Cho tớ á! Thích quá! Cảm ơn cậu nhé! `tet.last.loco-child-2`: Phần tớ đây à! Tớ chia cho em tớ nữa nhé!
- The narrator, and the card for the parents: `tet.day.long`: Người miền Nam gói bánh tét, tròn và dài. `parent.tet.did`: {name} đã gói {cakes} cái bánh, canh nồi bánh qua đêm, rồi cắt bánh chia đều cho mọi người. `parent.tet.table`: Tối nay mời con cắt một cái bánh thành các phần bằng nhau cho cả nhà.
- The notebook: `note.tet`: Tết `note.tet.banh-chung`: Bánh chưng `note.tet.night`: Canh nồi bánh `note.tet.banh-tet`: Bánh tét `note.tet.last`: Cái bánh cuối cùng
- **For the person who knows the history: what is not there.** No paper with writing, no lion, and no money envelopes. The red strips at the doors are now green leaves (lá dong), and the lion dance is a dancer who goes around to a drum. The peach blossoms stay: is the peach tree of Tết in the north from this time?
- **For the person who knows the history: what the guests bring.** Rods, an iron stand for the pot (kiềng), a fish, leaves of mùi for the bath of the last day of the year, a cup of bamboo, a duckling, a stone of the lò cò, and flowers of mustard. The bath with lá mùi is a custom of the north; I do not know how old it is. Is an iron kiềng right for this time?
- **For the person who knows the food: the leaves under the cakes.** Bà lang brings leaves for the bottom of the pot ("Bà mang lá dong lót đáy nồi"). In the evening scene the pot is on its stones already. Is this the right moment?
- **The dates.** `data/world/tet.json` has the days from the 23rd day of the last moon to the fourth day of the new year for 2027 to 2036. I calculated them from the new moons at the time of Vietnam. The dates of 2027 are the same as in the issue. Please check the other years against a printed calendar one time.

### The hand at the mat (#227)

- The names that bà says when the child touches a thing: `tet.goi.name.frame`: Khung lá. `tet.goi.name.tray`: Khay lá. `tet.goi.name.rice-tray`: Khay gạo. `tet.goi.name.string`: Sợi lạt. `tet.goi.name.small`: Lá vuông nhỏ. `tet.goi.name.half`: Lá to. `tet.goi.name.corner`: Lá tam giác. `tet.noi.name.0`: Mặt trời còn cao. `tet.noi.name.1`: Mặt trời lặn. `tet.noi.name.2`: Trời đầy sao. `tet.noi.name.3`: Gà gáy.
- The cut: `tet.cat.touch`: Cháu chạm vào bánh, chỗ muốn cắt nhé. `tet.cat.follow`: Cháu làm một cái, bà làm theo cháu hai cái kia.
- **For the person who knows the food: the words of the wrap.** Is "lạt" with "sợi" and the frame "khung lá" what bà would say?

### The last night with no moon (#228)

- `tet.noi.star`: Đêm cuối năm không có trăng. Nhiều sao chưa kìa!
- **For the person who knows the history: the night with no moon.** The last night of a moon year is the night before the new moon, so there is no moon in the sky: "tối như đêm ba mươi". Bà does not say "đêm ba mươi", because in some years (2027 too) the last night is the 29th.
- **For the person who knows the food: the pot.** The pot is of dark bronze with two rings and stands on three stones. Is this right for a big pot of the time of the Hùng Kings?

### The village that stays (#229)

- The words of the gifts, when the child touches one: `tet.gift.teacher`: Bó que: để tập đếm. `tet.gift.smith`: Cái kiềng: để đặt nồi lên bếp. `tet.gift.fisher`: Con cá: để kho ăn Tết. `tet.gift.healer`: Nắm lá mùi: để đun nước tắm chiều Tết. `tet.gift.woodcutter`: Ống tre: để đựng nước. `tet.gift.duck-girl`: Vịt con đeo nơ đấy. Nó thích cháu rồi! `tet.gift.loco-child`: Hòn cái: để chơi lò cò. `tet.gift.loco-child-2`: Hoa cải vàng: để cắm cho đẹp nhà.
- The free play and the end: `tet.day.free`: Cháu cứ chơi đi. Bà ngồi đây với mọi người. `tet.day.play`: Ra chơi lò cò với tớ đi! `tet.last.nghe`: Ôi, Nghé vẫy đuôi kìa! Nó thích lắm. `tet.last.parents`: Tối nay cháu khoe với bố mẹ nhé! `tet.noi.taste`: Cháu nếm thử đi. Ngon không? `dlg.grandma.tet.end`: Tết nhà mình vui quá, {name}! Cháu muốn làm gì nào? `dlg.grandma.tet.again`: Gói nữa bà ơi!
- **For the person who knows Vietnamese: "khoe với bố mẹ".** Bà sends the child to the parents with "khoe". Is this the word that she would use, or "kể cho bố mẹ nghe"?

### The real questions of bà (#230)

- `tet.goi.rows.ask`: Khay lá nào vừa khít cái khung? Cháu đếm hàng, đếm ô nhé. `tet.goi.cover.ask`: Khay nào vừa đủ ô lá để kín đáy khung? `tet.goi.blocks.ask`: Khung dài {n} gang, rộng {n} gang, cao {h} gang. Khay gạo nào vừa đầy khung? `tet.goi.string.ask`: Lạt đi một vòng quanh bánh, thêm hai gang để buộc nút. Sợi nào vừa đủ? `tet.noi.ask.ten`: Luộc từ sáu giờ tối, đủ mười giờ thì bánh chín. Chỗ nào trên đuốc hả cháu? `tet.noi.ask.both`: Cứ {a} thêm củi, cứ {b} thêm nước. Lần đầu cả hai cùng đến là lúc nào? `tet.cat.ask.3`: Lần này ba người ăn. Đặt lạt chỗ nào thì ai cũng bằng nhau? `tet.cat.ask.other`: Vẫn bốn người ăn, mà bà muốn miếng kiểu khác. Cắt thế nào hả cháu? `tet.cat.ask.34`: Ba cái bánh, bốn người ăn. Cắt thế nào cho ai cũng bằng nhau?
- **For the person who knows Vietnamese: "hả cháu".** Bà ends two questions with "hả cháu?". Is this warm, or is it too strong for a child of eight?

### The way to Lang Liêu (#224)

- The word of the king: `lang.drum`: Tùng! Tùng! Tùng! Trống đình gọi. Sứ giả của vua lại về làng! `dlg.lang.king.n1`: Vua Hùng gửi lời cảm ơn cả làng. Giặc tan rồi, vua vui lắm! `dlg.lang.king.n2`: Vua đã già. Vua muốn chọn một người con lên thay. `dlg.lang.king.n3`: Cuối năm, mỗi hoàng tử dâng một món cúng tổ tiên. `dlg.lang.king.n4`: Món nào hợp ý vua, hoàng tử ấy được chọn. Ai cũng đang đi tìm! `dlg.lang.king.again`: Các hoàng tử đi khắp nơi tìm món ngon. Cháu gặp ai thì giúp nhé!
- The guest at the mat: `lang.guest.who`: Khách đường xa kia ơi! Trời tối rồi, vào đây ngồi với bà cháu tôi. `lang.guest.name`: Cháu chào bà. Cháu là Liêu, cháu đi đường xa. Cho cháu xin ngụm nước ạ. `lang.guest.water`: Cháu đưa ống nước cho khách nhé. `lang.guest.thanks`: Mát quá! Ta cảm ơn em. `lang.guest.rice`: Cơm vừa chín. Cháu chia cho mỗi người một bát. `lang.guest.rice.good`: Đủ cả rồi. Ăn thôi! `lang.guest.king`: Ta là con của vua Hùng, người con thứ mười tám. `lang.guest.brothers`: Các anh của ta lên rừng, xuống biển, có đông người giúp. `lang.guest.only`: Ta chỉ có lúa với khoai. Ta chưa biết dâng món gì. `lang.guest.wise`: Có lúa là quý rồi. Cả làng này lớn lên nhờ hạt gạo đấy. `lang.guest.taro`: Nghé con đói bụng kìa. Ta còn củ khoai, cho nghé nhé. `lang.guest.ask`: Em nhanh tay, lại tốt bụng. Em giúp ta được không? `lang.guest.yes`: Cảm ơn em! Sáng mai thuyền đợi ở bến. Ta đợi em ở đó. `lang.guest.sleep`: Khuya rồi. Cháu ngủ đi, mai còn đi xa.
- The boat: `dlg.lang.boat.n1`: Em đến rồi! Nhà ta ở Dữu Lâu, chỗ ba con sông gặp nhau. `dlg.lang.boat.n2`: Lên thuyền đi cháu. Muốn về lúc nào, ông chở về với bà. `dlg.lang.boat.go`: Lên thuyền! `dlg.lang.boat.later`: Để lúc khác ạ `dlg.lang.boatman.wait`: Thuyền của chàng Liêu đấy. Cháu nói với chàng ấy nhé. `dlg.lang.boatman.there`: Cháu muốn lên Dữu Lâu thì xuống thuyền. Thuyền sẵn đây! `dlg.lang.boatman.home`: Cháu muốn về với bà thì ông chở về ngay. `dlg.lang.boatman.home.go`: Về với bà! `dlg.lang.boatman.home.stay`: Cháu ở lại chơi `lang.way.start`: Thuyền đi ngược dòng nhé. Cháu ngồi cho vững! `lang.way.brother`: Thuyền của anh ta kìa! Ngà voi với vỏ ốc đẹp quá. `lang.way.wave`: Mọi người trên thuyền lớn vẫy tay chào em bé. `lang.way.rivers`: Ngã ba sông đây rồi! Sông Thao, sông Lô, sông Đà gặp nhau. `lang.way.again`: Gió xuôi rồi. Chẳng mấy chốc là tới! `lang.way.home`: Xuôi dòng thì nhanh lắm. Bà đang đợi cháu đấy!
- The house and the hill: `dlg.lang.house.n1`: Tới nhà ta rồi. Nhà nhỏ, chỉ có một mình ta thôi. `dlg.lang.house.n2`: Lúa này ta trồng đấy. Em bé nào ăn cũng chóng lớn. `dlg.lang.house.n3`: Muốn nấu món ngon thì gạo phải tốt. Em chọn gạo với ta nhé! `dlg.lang.rice.thanks`: Có gạo tốt rồi! Ta phải nghĩ xem nấu món gì. Em về thăm bà, rồi lại lên nhé. `dlg.lang.guard`: Nhà của vua Hùng đấy cháu. Cuối năm, các hoàng tử mới dâng lễ vật ở đây.
- The choice of the rice: `lang.rice.start`: Bao nào cũng là gạo cả. Mình tìm bao có nhiều hạt tốt nhất nhé. `lang.rice.mine`: Bao của ta được {n} hạt tốt. `lang.rice.sort.two`: Hạt tròn để hàng xanh. Hạt gãy để hàng xám. `lang.rice.sort.one`: Mười hạt đây. Em xếp hạt tròn vào hàng, hạt gãy cứ để lại. `lang.rice.sort.help`: Em chạm hạt này, rồi chạm hàng của nó. `lang.rice.sort.broken`: Hạt này gãy rồi em ạ. `lang.rice.sort.whole`: Hạt này còn tròn mà em. `lang.rice.sort.good`: Em tinh mắt quá! Xếp xong rồi. `lang.rice.count.ask`: Hàng hạt tròn có mấy hạt? Em chạm vào hàng, đếm với ta. `lang.rice.count.broken`: Giờ em đếm hàng hạt gãy nhé. `lang.rice.count.is`: Có {n} hạt! `lang.rice.key`: Gạo nhiều quá, xếp không hết. Một hạt trên khăn là {n} hạt trong bao nhé. `lang.rice.lay.ask`: Bao này có {n} hạt tốt. Em xếp vào hàng nhé. `lang.rice.lay.short`: Chưa đủ {n} đâu em. Xếp thêm nhé. `lang.rice.lay.over`: Nhiều hơn {n} rồi. Em bớt ra nhé. `lang.rice.lay.help`: Mỗi hạt là {k}. Em đếm tới {n} với ta nhé. `lang.rice.lay.good`: Đúng rồi, vừa đủ! `lang.rice.enough`: Đủ rồi thì em chạm vào ta nhé. `lang.rice.more.ask`: Hàng dài nhất hơn hàng ngắn nhất mấy hạt? Em nhặt phần hơn ra bát. `lang.rice.more.short`: Hàng này vẫn dài hơn mà em. `lang.rice.more.over`: Giờ hàng này lại ngắn hơn rồi. `lang.rice.more.help`: Em nhặt cho hai hàng bằng nhau. Hạt nào thừa thì vào bát. `lang.rice.more.good`: Hơn nhau {n} hạt! `lang.rice.more.scaled`: Hơn {n} hạt trên khăn. Vậy là hơn {m} hạt trong bao! `lang.rice.choose.ask`: Ta nặn thử một chiếc bánh. Em chọn bao nào? `lang.rice.choose.touch`: Em chạm vào bao mà em chọn nhé. `lang.rice.choose.help`: Em nhìn hàng dài nhất xem. Bao ấy nhiều hạt tốt. `lang.rice.choose.bad`: Ôi, bánh rã mất rồi. Nhiều hạt gãy nên không dính. `lang.rice.choose.again`: Mình chọn bao khác nhé. `lang.rice.choose.good`: Bánh dẻo và chắc quá! Đúng là gạo tốt. `lang.rice.end`: Có gạo này, ta hết lo rồi. Cảm ơn em! `lang.rice.name.sack`: Một bao gạo. `lang.rice.name.good`: Hạt tròn. `lang.rice.name.broken`: Hạt gãy. `lang.rice.name.half`: Nửa hạt. `lang.rice.name.bowl`: Cái bát.
- The names, the steps, the link, and the notebook: `place.dulau`: Dữu Lâu `place.nghialinh`: Núi Nghĩa Lĩnh `map.field.lieu`: Ruộng lúa của chàng Lang Liêu. Lúa trổ bông trắng muốt. `map.river.three`: Ngã ba sông: sông Thao, sông Lô với sông Đà gặp nhau ở đây. Nước sâu lắm. `map.kinghall`: Nhà lớn của vua Hùng, mái cong như con thuyền. `npc.lang-lieu.name`: Chàng Liêu `npc.lang-lieu-boat.name`: Chàng Liêu `npc.boatman-lieu.name`: Ông lái đò `npc.boatman.name`: Ông lái đò `npc.king-guard.name`: Chú lính canh `quest.lang.title`: Chàng Lang Liêu `quest.lang.king`: Trống đình gọi. Ra gặp sứ giả của vua `quest.lang.boat`: Ra bến sông, đi thuyền với chàng Liêu `quest.lang.house`: Đến nhà chàng Liêu ở Dữu Lâu `quest.lang.rice`: Chọn gạo với chàng Liêu `quest.lang.home`: Ra bến, lên thuyền về với bà `practiceLink.chon-gao.title`: Chọn gạo `practiceLink.chon-gao.line`: Chọn gạo với chàng Lang Liêu `note.lang.rice`: Chọn gạo `note.lang`: Chàng Lang Liêu `dlg.lang-lieu.practice.end.n1`: Cảm ơn em, {name}! Em ở lại chơi tiếp, hay về thì chọn nhé. `dlg.lang-lieu.practice.stay`: Em ở lại chơi. `dlg.lang-lieu.practice.back`: Em về chỗ cũ ạ.
- **From the old text:** the king is old after the war with the Ân and wants to choose the son who follows him; each son looks for an offering for the ancestors; the brothers go to the mountains and to the sea; Lang Liêu is the eighteenth son, his mother is dead, and few people help him (Lĩnh Nam chích quái, "Truyện bánh chưng").
- **Ours:** the guest at the mat of bà, the taro for Nghé, the boat trip with the child, the big boat of the brother, the three sacks, and the small cake that falls apart.
- **For the person who knows the history: the place.** Dữu Lâu is a ward of Việt Trì. People there show the field where Lang Liêu grew his rice (Trịnh Thế Truyền). I put his house at the river between the Lô and the Hồng, and the hall of the king on Nghĩa Lĩnh. May the game show both as "people tell it so"?
- **For the person who knows the history: the three rivers.** The boatman says "Sông Thao, sông Lô, sông Đà gặp nhau". Today the Đà comes in some kilometers above the Lô. Is one name for the whole place ("Ngã ba Hạc", "Bạch Hạc") better for a child?
- **For the person who knows the history: the boat with ivory.** The gifts of the brothers are ivory and shells here. The old text says only that they looked for rare things of the mountains and the sea. Is ivory a good picture for children of today, or shall it be fruit of the forest and fish?
- **For the person who knows Vietnamese: "ta" and "em".** Lang Liêu says "ta" for himself and "em" to the child; to bà he says "cháu". Is this right for a young prince who is shy?
- **For the person who knows the food: rice that holds.** A cake from many broken grains falls apart in the game. Is this true enough for gạo nếp?

### The dream and the day of the offering (#225)

- The night and the dream: `dlg.lang.night.n1`: Có gạo tốt rồi! Tối nay em ngủ lại nhà ta nhé! `dlg.lang.night.go`: Ngủ lại ạ `dlg.lang.night.later`: Để lúc khác ạ `lang.dream.tired`: Có gạo ngon rồi. Mà nấu món gì đây? `lang.dream.sleep`: Thôi, ngủ đã. Mai mình nghĩ tiếp. `lang.dream.come`: Đừng sợ. Ta đến giúp hai anh em. `lang.dream.riddle.ask`: Thứ gì nuôi cả mọi người, ăn mãi không chán? `lang.dream.riddle.help`: Ngày nào nhà em cũng ăn. Nó đây này. `lang.dream.name.fish`: Cá. `lang.dream.name.meat`: Thịt. `lang.dream.name.gold`: Vàng. `lang.dream.name.rice`: Cơm. `lang.dream.tired.fish`: Hôm nay cá, mai lại cá. Ăn mãi thì chán! `lang.dream.tired.meat`: Hôm nay thịt, mai lại thịt. Ăn mãi thì chán! `lang.dream.tired.gold`: Vàng đẹp thật, mà có ăn được đâu. `lang.dream.rice`: Đúng rồi. Không gì quý bằng hạt gạo. `lang.dream.rice.why`: Gạo nuôi người, mà ăn mãi không chán. `lang.dream.shapes.ask`: Bánh tròn giống trời, bánh vuông giống đất. Em đặt giúp ta nhé. `lang.dream.shapes.miss`: Em nhìn cái viền của bánh nhé. `lang.dream.shapes.help`: Tròn với tròn, vuông với vuông. `lang.dream.name.round`: Bánh tròn. `lang.dream.name.square`: Bánh vuông. `lang.dream.inside`: Để nhân ở giữa, lá ôm bên ngoài. `lang.dream.parents`: Như cha mẹ ôm con vậy. `lang.dream.morning.s1`: Đêm qua ta mơ lạ lắm... `lang.dream.morning.s2`: Bánh tròn, bánh vuông... Em cũng mơ thấy à? `lang.dream.morning.s3`: Thế thì mình làm thử đi em! `lang.dream.narrator`: Người xưa nghĩ trời tròn, đất vuông. Ngày nay ta biết Trái Đất tròn.
- The first cake: `dlg.lang.first.n1`: Bánh vuông trước nhé. Ta gói thử một cái rồi đây! `lang.first.drop`: Em thả bánh vào nồi giúp ta nhé. `lang.first.boil`: Sôi rồi kìa... `lang.first.burst`: Ôi, bánh bung ra mất rồi! `lang.first.take`: Mình vớt lên xem nào. `lang.first.why.ask`: Tại đâu nhỉ? Em xem từng thứ với ta nhé. `lang.first.why.help`: Em chạm thử cái này xem. `lang.first.rice`: Gạo vẫn dẻo, vẫn ngon. Không phải tại gạo. `lang.first.leaf`: A, góc này hở! Nước chui vào đây. `lang.first.string`: Dây ngắn quá, hai đầu không gặp nhau. `lang.first.more`: Còn gì nữa không nhỉ? `lang.first.found`: Hiểu rồi! Lá phải kín, dây phải chặt. `lang.first.end`: Hỏng một cái mà học được hai điều, em nhỉ!
- The wrap with Lang Liêu (the same work as with bà, in his words): `lang.goi.start`: Giờ mình gói cho thật kín nhé. `lang.goi.order.help`: Đến lượt cái này. Em nhìn bánh mẫu nhé. `lang.goi.wait`: Chưa đến lượt nó đâu. Em nhìn bánh mẫu nhé. `lang.goi.crooked`: Hơi lệch một tí, mà chắc lắm rồi! `lang.goi.next`: Anh em mình gói một cái nữa nhé. `lang.goi.square.miss`: Ơ, gạo chảy ra chỗ hở kìa. Ta hốt lại nhé. `lang.goi.parts.ask.0`: Em xếp lá cho kín đáy khung nhé. `lang.goi.parts.ask.1`: Lần này em xếp kiểu khác nhé. `lang.goi.rows.ask`: Khay lá nào vừa khít cái khung? Em đếm hàng, đếm ô nhé. `dlg.lang.wrap.n1`: Lá kín, dây chặt. Mình gói lại nhé!
- The night at the pot with Lang Liêu: `lang.noi.start`: Bánh vào nồi nào. Lần này không bung đâu! `lang.noi.fire`: Nhóm lửa thôi em. `lang.noi.ask.evening`: Mặt trời lặn thì thêm nước. Em chỉ cho ta lúc đó nhé. `lang.noi.ask.night`: Trời đầy sao thì thêm nước nữa. Em chỉ lúc đó nhé. `lang.noi.ask.morning`: Gà gáy thì vớt bánh. Em chỉ lúc đó nhé. `lang.noi.ask.water`: {n} nữa thì thêm nước. Em đánh dấu lên đuốc nhé. `lang.noi.ask.done`: {n} nữa thì bánh chín. Em đánh dấu lên đuốc nhé. `lang.noi.ask.each`: Cứ {n} thêm nước một lần. Em đánh dấu hết cây đuốc nhé. `lang.noi.ask.hour`: {h} thì thêm nước. Em đánh dấu lên đuốc nhé. `lang.noi.ask.ten`: Luộc từ sáu giờ tối, đủ mười giờ thì bánh chín. Chỗ nào trên đuốc hả em? `lang.noi.ask.half`: Cứ {n} thêm nước một lần. Em đánh dấu lúc ta thêm đủ {k} lần nhé. `lang.noi.good.all`: Lần nào cũng đúng lúc. Có em canh, ta yên tâm! `lang.noi.early.water`: Nước còn đầy mà, chưa cần thêm đâu em. `lang.noi.early.both`: Chưa đủ cả hai đâu em. Mình chờ thêm nhé. `lang.noi.late.water`: Ơ, nước cạn rồi! Ta thêm ngay đây. Bánh không sao đâu. `lang.noi.late.done`: Quá giờ một tí rồi, bánh vẫn ngon em ạ. `lang.noi.past`: Lúc đó qua rồi em ạ. `lang.noi.help.card`: Lúc này này. Em nhìn bầu trời trong tranh nhé. `lang.noi.small.owl`: Cú kêu đấy. Nó cũng thức như anh em mình. `lang.noi.small.mother.s1`: Hồi ta còn bé, mẹ con ta nghèo lắm. `lang.noi.small.mother.s2`: Có bát cơm, mẹ nhường ta ăn trước. `lang.noi.small.mother.s3`: Ta muốn mẹ cũng được nếm chiếc bánh này. `lang.noi.small.nghe`: Nghé gối đầu bên chân em rồi kìa. `lang.noi.sleep`: Buồn ngủ thì em nằm xuống chiếu này. Ta canh cho. `lang.noi.sleeps`: Ngủ đi em, ta canh cho. `lang.noi.open`: Em bóc lá ra đi. `lang.noi.taste`: Em nếm thử đi. Ngon không? `dlg.lang.pot.n1`: Bánh gói xong rồi. Tối nay mình canh nồi nhé.
- The round cake: `dlg.lang.pound.n1`: Bánh vuông xong rồi. Giờ đến bánh tròn! `lang.pound.start`: Xôi còn nóng. Em giã một chày, ta giã một chày! `lang.pound.song.0`: Hò dô ta nào! `lang.pound.song.1`: Dẻo rồi, dẻo rồi! `lang.pound.song.2`: Hò dô, mạnh tay nào! `lang.pound.smooth`: Mịn như mây rồi! `lang.pound.shape`: Em nặn cho tròn, rồi đặt lên lá nhé. `lang.pound.end`: Tròn vo! Bánh trời đây rồi.
- The monkeys: `dlg.lang.monkey.n1`: Suỵt! Có gì sột soạt ngoài kia... `dlg.lang.monkey.n2`: Khỉ xuống ăn thóc! Em đuổi giúp ta nhé! `dlg.lang.monkey.won.n1`: Chạy hết rồi! Ta cho mỗi đứa một củ khoai đấy. `dlg.lang.monkey.won.n2`: Chúng nó cũng đói mà. Giờ ngủ thôi, mai lên đồi nhé! `raid.monkeys.intro`: Khỉ sắp vào sân! Em ném quả chín cho nó giật mình nhé! `raid.monkeys.take`: Ơ, nó lấy mất một nắm thóc rồi! `raid.monkeys.pause`: Khỉ còn ở ngoài sân. Đuổi xong đã nhé! `raid.monkeys.note`: Trong truyện cổ không có lũ khỉ này. Mình thêm vào cho vui. `raid.monkeys.flag`: Khỉ tới gần thì em phất cờ rơm. Nó sợ, nó đứng lại đấy! `raid.who.monkey`: lũ khỉ `raid.ball.fruit`: quả chín `raid.wall.yard`: ở mép sân `raid.monkeys.won`: Hết khỉ rồi! Thóc còn nguyên. `raid.monkeys.hit`: Trúng rồi! Nó giật mình, nó chạy đi. `raid.monkeys.last`: Còn một con nữa. `raid.monkeys.rule`: Đếm cột từ chỗ em đứng: cột này là một. `raid.monkeys.posts`: Em đếm cột từ chỗ em đứng: một, hai, ba, bốn. `raid.monkeys.sling`: Khỉ ở cột thứ mấy, em bấm nút lớn mấy lần. `raid.monkeys.drag`: Em cũng có thể kéo cái ná về phía sau. `raid.monkeys.look`: Em xem ta này. `raid.monkeys.back`: Em bấm nhanh như thế nhé. `raid.monkeys.short`: Em đếm tới {n}: {ball} rơi ở cột {n}, trước {who}. Cột của {who} là cột {m}. `raid.monkeys.long`: Em đếm tới {n}: {ball} bay tới cột {n}, qua {who}. Cột của {who} là cột {m}. `raid.monkeys.away`: Em ơi, quay lại đây! `raid.monkeys.stopped`: Nó sợ cờ rơm rồi!
- The way up the hill and the feast: `dlg.lang.go.n1`: Hôm nay vua mở hội trên đồi. Bánh vào quang rồi! `dlg.lang.go.n2`: Em một đầu, ta một đầu. Mình gánh lên đồi nhé! `lang.carry.0`: Khoan... khoan... đều chân em nhé. `lang.carry.1`: Nhẹ hều! Có hai người có khác. `lang.carry.2`: Nghe trống kìa! Sắp đến rồi. `dlg.lang.guard.go`: Mời hai anh em vào. Vua đang chờ! `dlg.lang.court.brother-sea`: Ta dâng con cá to nhất biển. Em xem mâm của ta này! `dlg.lang.court.brother-hill`: Con công này xếp bằng xôi năm màu đấy. Đẹp chưa! `dlg.lang.court.brother-east`: Chào em út! Lâu lắm rồi mới gặp. `dlg.lang.court.people.0`: Đông vui quá! Ai cũng đến xem. `dlg.lang.court.people.1`: Tôi đi bộ từ sáng sớm đấy. `dlg.lang.court.people.2`: Lá xanh gói khéo thế! Chắc là món lạ. `dlg.lang.court.people.3`: Trông ngon quá! Bụng tớ réo rồi này. `dlg.lang.court.king`: Hai cháu lại đây với ta. `dlg.lang.court.kid`: Bạn gánh lên tận đây à, giỏi thế! `dlg.lang.court.lieu`: Vua đang chờ kìa. Mình vào nhé!
- The king: `lang.king.all`: Các con dâng nhiều món quý quá. `lang.king.what`: Còn mâm nhỏ gói lá xanh này là gì? `lang.king.give`: Em dâng lên vua giúp ta nhé. `lang.king.taste`: Để ta nếm thử nào. `lang.king.tell.rice`: Thưa cha, bánh làm từ hạt gạo. Ai cũng có, ai cũng cần. `lang.king.tell.mother`: Mẹ con dạy con quý từng hạt cơm. `lang.king.tell.dream`: Rồi con nằm mơ: bánh tròn là trời, bánh vuông là đất. `lang.king.child`: Còn cháu, cháu đã giúp nó. Làm cho ta xem nhé! `lang.king.rice.ask`: Gạo nào mà dẻo thế? `lang.king.wrap.ask`: Nhân nằm ở đâu trong bánh? `lang.king.pot.ask`: Nấu bao lâu thì bánh chín? `lang.king.cut.ask`: Đông người thế này, chia sao cho đều? `lang.king.good.0`: À, phải chọn từng hạt gạo. `lang.king.good.1`: Lá ôm lấy nhân. Ta hiểu rồi. `lang.king.good.2`: Thức cả đêm vì một nồi bánh!
- The cake for everybody: `lang.cat.open`: Em bóc lá ra cho mọi người xem nhé. `lang.cat.ask.2`: Mình cắt bằng lạt, không dùng dao. Em đặt lạt chia cho hai anh em nhé. `lang.cat.ask.guests`: Mời vua với anh ta trước nhé. Em cắt cho mỗi người một phần. `lang.cat.ask.4`: Bốn cái bát đây rồi. Em đặt lạt cho đều nhé. `lang.cat.ask.other`: Vẫn bốn người ăn, mà giờ cắt kiểu khác. Cắt thế nào hả em? `lang.cat.ask.eight`: Em đặt lạt cắt bánh làm tám phần cho đều nhé. `lang.cat.ask.38`: Vẫn ba cái bánh, mà giờ tám người ăn. Em đặt lạt nhé. `lang.cat.help.give`: Mỗi miếng là một phần tám. Em đếm cho đủ {p} nhé. `lang.cat.help.lay`: Em xếp từng miếng cho kín miếng của ta nhé. `lang.cat.touch`: Em chạm vào bánh, chỗ muốn cắt nhé. `lang.cat.follow`: Em làm một cái, ta làm theo em hai cái kia. `lang.cat.same`: Kiểu này mình vừa cắt rồi. Em thử kiểu khác nhé. `lang.cat.give.king`: Cho ta {p} thôi. Đủ rồi thì cháu chạm vào cái bát nhé. `lang.cat.give.brother`: Cho anh {p} nhé, em bé khéo tay! `lang.cat.over`: Nhiều quá, ăn không hết đâu. Em lấy lại nhé. `lang.cat.part`: {p}, đúng rồi em! `lang.cat.lay`: Miếng của ta là {p} cái bánh. Em xếp lên cho vừa khít nhé. `lang.cat.lay.over`: Thò ra ngoài rồi. Em xếp lại nhé. `lang.cat.thanks.lieu`: Bánh mình làm, ăn ấm cả bụng! Cảm ơn em nhé. `lang.cat.thanks.king`: Ngon mà ấm bụng! Ta cảm ơn cháu. `lang.cat.thanks.brother-sea`: Ngon hơn cả tôm hùm! Cảm ơn em. `lang.cat.thanks.brother-hill`: Bánh này mang đi rừng thì no lâu lắm! `lang.cat.thanks.brother-east`: Em trai ta giỏi thật! Cảm ơn hai em. `lang.cat.thanks.people`: Lần đầu tôi được ăn cỗ với vua đấy!
- The choice and the gift: `lang.choice.silent`: Cả sân im lặng. Vua đứng lên. `lang.choice.s1`: Món quý thì nhiều, mà món này nuôi được cả dân. `lang.choice.s2`: Lang Liêu, con sẽ thay cha. `lang.choice.lieu`: Con... con cảm ơn cha. `lang.choice.brothers`: Còn các con, hãy đi xa, dựng làng mới khắp nơi. `lang.choice.sea`: Con về phía biển! Mời em út tới ăn cá. `lang.choice.hill`: Con lên núi! Ở đó con sẽ trồng lúa nương. `lang.choice.east`: Con đi phía mặt trời mọc! Giữ sức khoẻ nhé em. `lang.choice.gift.ask`: Thóc giống của ta đây. Em mang về cho bà nhé. `lang.choice.end`: Không có em, ta chẳng làm được đâu.
- After the choice, and the way home: `dlg.lang.hill.home`: Sắp Tết rồi. Ta cho thuyền đưa em về nhé! `dlg.lang.hill.go`: Về với bà ạ! `dlg.lang.hill.later`: Cháu chơi thêm ạ `dlg.lang.king.after`: Bánh của hai cháu ngon lắm. Năm nào ta cũng sẽ gói. `dlg.lang.hill.after`: Em lên chơi đấy à! Tết này nhà nào cũng gói bánh. `dlg.lang.tet.n1`: Lá có, gạo có. Tối nay bà cháu mình gói bánh nhé! `dlg.lang.back.n1`: Cháu về rồi! Bà mong mãi. `dlg.lang.back.n2`: Thóc giống quý quá! Cháu gieo xuống ruộng nhà mình nhé. `lang.way.back`: Về nhà ăn Tết thôi! Ông chở đầy lá xanh đây.
- Home for Tết: `lang.seed.sow`: Cháu đưa tay dọc theo luống, thóc rơi xuống đấy. `lang.seed.done`: Mai này lúa lên, mình lại gói bánh. `tet.story.teach`: Lần này đến lượt cháu dạy bà nhé. `tet.story.learn`: Cháu học được món gì thế? Dạy bà với! (the morning of Tết is in its own part below, #235)
- The names, the steps, and the notebook: `quest.lang.night`: Ngủ lại nhà chàng Liêu `quest.lang.first`: Làm bánh vuông với chàng Liêu `quest.lang.wrap`: Gói lại bánh với chàng Liêu `quest.lang.pot`: Canh nồi bánh với chàng Liêu `quest.lang.pound`: Giã bánh tròn với chàng Liêu `quest.lang.monkeys`: Xem cái gì sột soạt `quest.lang.go`: Gánh bánh lên đồi với chàng Liêu `quest.lang.court`: Đến gặp vua Hùng `quest.lang.back`: Theo thuyền về nhà ăn Tết `quest.lang.seed`: Mang thóc giống về cho bà `quest.lang.sow`: Gieo thóc xuống ruộng `quest.lang.tet`: Tối nay gói bánh với bà `npc.hung-king.name`: Vua Hùng `npc.brother-sea.name`: Hoàng tử miền biển `npc.brother-hill.name`: Hoàng tử miền núi `npc.brother-east.name`: Hoàng tử miền đông `npc.court.name`: Người dự hội `note.lang.dream`: Giấc mơ của chàng Liêu `note.lang.offer`: Mâm lễ dâng vua Hùng
- **From the old text** (Lĩnh Nam chích quái, "Truyện bánh chưng"): a person of light comes in a dream; nothing between the sky and the earth is as precious as rice, it feeds people, and they never get tired of it; a round cake for the sky and a square cake for the earth; good things inside, and leaves outside, "as parents hold their children"; the round one is white rice that is pounded; the brothers bring dishes of the mountains and of the sea; the king asks, Lang Liêu tells the dream, the king tastes, and he chooses Lang Liêu; the brothers get far places and make villages there.
- **Ours:** the child at each step; the first cake that opens; the monkeys, the straw flag, and the potatoes; the pole for two; the words of the brothers and of the people; the king who is silent; the question of the king to the child and the four small works before him; the cake that the king and the child share with everybody; the seed rice for the paddy of bà. The note of the raid says in the game that the old story has no monkeys.
- **What the narrator says of true and told:** "Người xưa nghĩ trời tròn, đất vuông. Ngày nay ta biết Trái Đất tròn." comes after the dream, and "Truyện này kể từ đời xưa. Không ai biết chiếc bánh chưng đầu tiên có từ bao giờ." comes at the end. The second one is there because some researchers think that the cake is much younger than the kings Hùng, or that the long cake is older.
- **For the person who knows the history: who follows the king.** The old text makes Lang Liêu the next king. The game says "Lang Liêu, con sẽ thay cha." and puts the hat of the king on him. The old king stays and eats with the others. Is this right?
- **For the person who knows the history: the brothers.** Each brother goes to a side: the sea, the mountains, and the east ("phía mặt trời mọc"). The old text says that they guard the borders and make villages. Is "dựng làng mới khắp nơi" good for a child, with no word of guards?
- **For the person who knows the history: the drum and the clothes.** A bronze drum with a sun stands in the yard of the king, and the king and his sons have feathers on their heads as on the drums of Đông Sơn. Is this right for the time that the story tells?
- **For the person who knows the food: the first cake.** The cake opens because one corner of the leaf is open and one string is too short. The rice is still good. Is this what really happens in a pot?
- **For the person who knows the food: the round cake.** Two people pound hot rice in turn, and then form it on a leaf. Is a song with "Hò dô ta" right at this work, or does it belong to boats only?
- **For the person who knows Vietnamese: "ta" to a father.** Before the king, Lang Liêu says "con" and "cha". To the child, his brothers say "ta" and "em", and the king says "ta" and "cháu". Is one of these too modern?
- **For the person who knows Vietnamese: "Con... con cảm ơn cha."** He finds no words. Is this good to hear, or does it sound like a fault of the voice?

### The morning of Tết, the end of the second story (#235)

- The evening and the night: `dlg.lang.tet.morning`: Mùng Một Tết rồi! Cả làng sang nhà mình đấy. `lang.wait.watch`: Bánh gói xong rồi. Đêm nay mình canh nồi bánh đấy. `lang.wait.morning`: Tết đến rồi! Bà đợi cháu ngoài sân đấy. `tet.hour.three`: ba giờ sáng
- The morning: `tet.story.year`: Năm mới đến rồi! Chúc cả nhà mình luôn vui khỏe! `lang.guest.see`: Có tiếng chèo dưới bến! Khách quý đấy! `lang.guest.come`: Ta nhớ bánh của bà quá! `lang.guest.wish`: Chúc em hay ăn chóng lớn! `tet.story.both`: Cháu nhận bằng cả hai tay nhé. `tet.story.eat`: Bánh của cháu đấy. Mời cả nhà! `lang.guest.tet`: Ngon quá! Ăn là nhớ cái bếp nhà ta. `tet.story.day`: Một ngày mới rồi. Cháu đi chơi đi!
- The short end, for a child who had the morning with bà in this year: `dlg.lang.tet.short`: Tết đến rồi! Ra sân ăn Tết với bà nào. `tet.story.again`: Năm mới rồi! Hôm nay nhà mình còn có khách quý đấy.
- The rice of the child: `lang.seed.cut`: Lúa chín vàng rồi! Cháu gặt dọc theo luống nhé. `lang.seed.new`: Có nếp mới rồi! Mai mốt bà cháu mình lại gói bánh. `lang.wait.cut`: Lúa của cháu chín vàng rồi! Mình ra gặt nhé.
- The steps: `quest.lang.watch`: Canh nồi bánh với bà `quest.lang.morning`: Tết đến rồi! Ra sân nào `quest.lang.gold.title`: Ruộng nếp của cháu `quest.lang.cut`: Gặt lúa vàng với bà
- The pages of the end: `story.end.year`: Chúc mừng năm mới! `story.end.lang-lieu`: Hết truyện thứ hai: Bánh chưng, bánh giầy `story.end.lang-lieu.line`: Truyện này kể từ đời xưa. Không ai biết chiếc bánh chưng đầu tiên có từ bao giờ. `story.end.bamboo`: Cháu nhìn kìa, tre nhà mình lên một đốt nữa! `story.end.giong.top`: Đất nước yên bình rồi! `story.end.giong`: Hết truyện thứ nhất: Thánh Gióng `story.end.giong.line`: Truyện này kể từ đời xưa. Ở Sóc Sơn, người ta vẫn mở hội Gióng mỗi năm. `note.end`: Những truyện đã hết `story.end.save`: Lưu thành ảnh
- **Ours:** Lang Liêu as a guest of bà, the red paper from his hands, and the rice that is gold on the fifth morning. Real nếp needs three to five months; the game counts five mornings, and no person says that real rice is so fast.
- **For the person who knows the history: the red paper.** Lang Liêu gives lì xì in red paper. People of his time had no paper of this kind, and the morning of Tết here is the one of the children of today. Is this good, or shall he give a small cake in a leaf?
- **For the person who knows Vietnamese: the wish.** "Chúc em hay ăn chóng lớn!" is what one says to a small child. Is it right for a child of ten too?
- **For the person who knows Vietnamese: "Hết truyện thứ hai".** Is this natural on a page, or is "Hết truyện Bánh chưng, bánh giầy" better?
- **For the person who knows the history: the feast of Gióng.** "Ở Sóc Sơn, người ta vẫn mở hội Gióng mỗi năm." The feast at the temple of Sóc is on the sixth day of the first month, and the one at Phù Đổng is in the fourth month. Is one name enough for a child?

## The page for the parent: the stories and the groups of math (#226)

A parent reads these lines, so they can be a little longer than the lines for a child. The places in {brackets} become a name, a step, or a skill. Two questions for the language: is "vững" the right word for a skill that is strong, and is "canh nồi" clear?

| Key | Vietnamese | English |
| --- | --- | --- |
| `subject.math.number` | Toán: số và phép tính | Math: numbers and operations |
| `subject.math.shape` | Toán: hình và đo lường | Math: shapes and measures |
| `subject.math.time` | Toán: thời gian | Math: time |
| `subject.math.fraction` | Toán: phân số và số thập phân | Math: fractions and decimals |
| `parent.story.title` | Các câu chuyện | The stories |
| `parent.story.giong` | Thánh Gióng. | Thánh Gióng. |
| `parent.story.tet` | Tết ở sân nhà bà. | Tết in the yard of bà. |
| `parent.story.lang-lieu` | Chàng Lang Liêu. | Lang Liêu. |
| `parent.story.now` | {name} đang ở bước này: {goal}. | {name} is at this step: {goal}. |
| `parent.story.giong.done` | {name} đã giúp năm người trong làng, rèn ngựa sắt, và tiễn Thánh Gióng về trời. | {name} helped five people of the village, forged the iron horse, and said goodbye to Thánh Gióng. |
| `parent.story.tet.done` | {name} đã gói bánh, canh nồi qua đêm, và chia bánh cho cả làng. | {name} wrapped cakes, watched the pot through the night, and shared the cakes with the village. |
| `parent.story.lang-lieu.done` | {name} đã chọn gạo, gói bánh, gánh bánh lên dâng vua Hùng, rồi về dạy bà. | {name} chose the rice, wrapped the cakes, carried them up to King Hùng, and taught bà at home. |
| `parent.story.strong` | Vững: {list}. | Strong: {list}. |
| `parent.story.next` | Tiếp theo: {skill} (trong "{work}"). | Next: {skill} (in "{work}"). |

## A child who comes back after a week or more (#226)

The narrator says the first line in a story, and the second line in the days after a story. The place {goal} is the text of the goal bar, for example "Đến gặp vua Hùng".

| Key | Vietnamese | English |
| --- | --- | --- |
| `back.story` | Mừng {name} trở lại! Lần trước em đang làm việc này: {goal} | Welcome back, {name}! This is what you were doing: {goal} |
| `back.days` | Mừng {name} trở lại! Cả làng nhớ em đấy. | Welcome back, {name}! The whole village missed you. |

The notebook has a print for the monkeys: `print.from.raid-monkeys`, "Quả chín ném khỉ" ("Ripe fruit for the monkeys").

## The hand, the portion, and the new torch (#231)

The person asks for a portion, and asks again with both hands when the leaf is full. In the night by the pot, a mark that is too early says what is there and what is missing, and each new try has a new torch. The places in {brackets} become a fraction.

| Key | Vietnamese | English |
| --- | --- | --- |
| `tet.cat.lay.grandma` | Phần của bà là {p} cái bánh. Cháu xếp cho kín lá nhé. | My share is {p} of a cake. Fill the leaf for me. |
| `tet.cat.lay.fisher` | Phần của chú là {p} cái bánh. Cháu xếp cho kín lá nhé. | My share is {p} of a cake. Fill the leaf, please. |
| `tet.cat.help.lay` | Cháu xếp từng miếng cho kín lá nhé. | Lay one piece after another until the leaf is full. |
| `tet.cat.fits.grandma` | Khít quá! Cho bà xin nào. | It fits so well! Give it to me, please. |
| `tet.cat.fits.fisher` | Khít quá! Cho chú xin nhé. | It fits so well! For me, please. |
| `tet.cat.even` | Nhìn thì khác, mà xếp lại thì bằng nhau! | They look different, and together they are the same! |
| `tet.cat.lay.good` | {p} bằng đúng {q}! | {p} is as much as {q}! |
| `lang.cat.lay.king` | Phần của ta là {p} cái bánh. Cháu xếp cho kín lá nhé. | My share is {p} of a cake. Fill the leaf for me. |
| `lang.cat.lay.brother` | Phần của anh là {p} cái bánh. Em xếp cho kín lá nhé. | My share is {p} of a cake. Fill the leaf, please. |
| `lang.cat.help.lay` | Em xếp từng miếng cho kín lá nhé. | Lay one piece after another until the leaf is full. |
| `lang.cat.fits.king` | Khít quá! Cho ta xin nào. | It fits so well! Give it to me, please. |
| `lang.cat.fits.brother` | Khít quá! Cho anh xin nhé. | It fits so well! For me, please. |
| `tet.noi.early.wood` | Mới có củi thôi, chưa có nước. | Only the wood came. The water did not. |
| `tet.noi.early.pour` | Mới có nước thôi, chưa có củi. | Only the water came. The wood did not. |
| `tet.noi.early.both` | Chưa có củi, cũng chưa có nước. | No wood yet, and no water. |
| `tet.noi.torch.new` | Mình thắp đuốc mới, đếm lại từ đầu nhé. | We light a new torch and count again from its start. |
| `tet.noi.torch.new.six` | Mình thắp đuốc mới, đếm lại từ sáu giờ tối nhé. | We light a new torch and count again from six in the evening. |

## Nothing chooses for the child (#232)

A press with no choice asks a short question. A cake that leans says to which side to pull. A string that is too long has its own line.

| Key | Vietnamese | English |
| --- | --- | --- |
| `tet.goi.layer.ask.0` | Giờ mình xếp gì nào? | What comes next? |
| `tet.goi.layer.ask.1` | Lớp tiếp theo là gì nhỉ? | And what is the next layer? |
| `tet.goi.string.again` | Sợi nào vừa đủ? | Which string is just right? |
| `tet.goi.string.over` | Dài quá, thừa cả một khúc! | Too long! A whole piece is left over! |
| `tet.goi.leans` | Bánh nghiêng sang bên này rồi. Cháu kéo lại bên kia nhé! | It leans to this side now. Pull it back to the other side! |
| `lang.goi.leans` | Bánh nghiêng sang bên này rồi. Em kéo lại bên kia nhé! | It leans to this side now. Pull it back to the other side! |

## The boat and the story that waits (#233)

Bà says one of the lines `lang.wait…` in the morning while a step of the story waits. When she is far away, the narrator says it. So each line must be right for both voices.

| Key | Vietnamese | English |
| --- | --- | --- |
| `fisher.even` | Chú xê cọc một chút, cho các khe đều nhau nhé. | I move the posts a little, so that the gaps are equal. |
| `dlg.lang.boatman.home` | Chàng Liêu đang chờ cháu đấy. Cháu về thăm bà một lát thôi nhé. | Liêu waits for you. Go home to grandma for a short time only. |
| `dlg.lang.boatman.home.stay` | Cháu ở lại với chàng Liêu | I stay with Liêu |
| `dlg.lang.boatman.home.go` | Cháu về thăm bà một lát | I visit grandma for a short time |
| `dlg.lang.visit` | Cháu về thăm bà, bà vui quá. Chàng Liêu vẫn đợi cháu ở bến sông đấy. | You come to see me, and I am so glad. Liêu still waits for you at the river. |
| `lang.wait.king` | Trống đình gọi cháu đấy. Cháu ra đình xem nào. | The drum of the hall calls you. Go and see. |
| `lang.wait.boat` | Chàng Liêu đang đợi cháu ở bến sông đấy. | Liêu waits for you at the landing of the river. |
| `lang.wait.seed` | Bà đang đợi xem thóc giống của cháu đấy. | Grandma waits to see your seed rice. |
| `lang.wait.sow` | Thóc giống đang đợi cháu gieo ngoài ruộng đấy. | The seed rice waits for you in the paddy. |
| `lang.wait.tet` | Tối nay nhà mình gói bánh chưng đấy. | Tonight we wrap the cakes at home. |

## The dream and the yard of the king (#234)

Lang Liêu speaks to the child as an older brother ("ta", "em"). The king says "ta" and "cháu". The people answer the drum with one short word.

| Key | Vietnamese | English |
| --- | --- | --- |
| `dlg.lang.house.father` | Cha ta là vua Hùng đấy. Ta muốn dâng cha một món thật ngon. | King Hùng is my father. I want to give him a very good dish. |
| `lang.carry.king` | Cha ta đang đợi trên kia. | My father waits for us up there. |
| `lang.cat.ask.2` | Mình cắt bằng lạt nhé. Một phần mời vua, một phần của hai anh em mình. | Let us cut it with strings. One part for the king, and one part for the two of us. |
| `lang.cat.first` | Em mời vua ăn trước nhé. | Give the king his piece first, please. |
| `lang.king.drum` | Ai nói xong, cháu gõ một tiếng trống nhé! | When someone has spoken, beat the drum one time! |
| `lang.king.shout.0` | Đúng rồi! | That is right! |
| `lang.king.shout.1` | Hay quá! | Very good! |
| `lang.king.shout.2` | Hoan hô! | Hurrah! |

For a check of history: the dishes of the brothers (a large fish with shells, a peacock, and a boar) are not from one source. The old book says only "sơn hào hải vị". The small drum on the mat has the form of a Đông Sơn drum; the real ones were mostly larger, and people beat them with a pole from above. "Hoan hô" is a newer word, as the other words of our stories.

## Small things after the second story (#236)

A touch on a face in a talk says who it is. Each person has a name or a work, and one thing that this person does.

| Key | Vietnamese | English |
| --- | --- | --- |
| `raid.river.note` | Ngày xưa, người ta kể nhiều truyện về thuồng luồng ở dưới sông. | People told many old stories of the thuồng luồng in the rivers. |
| `face.elder` | Cụ già làng. Cụ biết nhiều chuyện xưa. | The village elder. He knows many old stories. |
| `face.grandma` | Bà của cháu. Bà nấu cơm, bà kể chuyện. | Your grandma. She cooks rice and tells stories. |
| `face.mother` | Mẹ của Gióng. Mẹ thổi cơm cho Gióng ăn. | The mother of Gióng. She cooks rice for Gióng. |
| `face.giong-boy` | Gióng. Bạn nằm trong nôi, chưa biết nói. | Gióng. He lies in the cradle and does not speak yet. |
| `face.giong-hero` | Gióng. Bạn cưỡi ngựa sắt. | Gióng. He rides the iron horse. |
| `face.messenger` | Sứ giả. Sứ giả mang lời của vua đi khắp nơi. | The messenger. He carries the words of the king to all places. |
| `face.socson-elder` | Ông lão núi Sóc. Ông ở dưới chân núi. | The old man of Sóc Sơn. He lives at the foot of the mountain. |
| `face.planter` | Cô đi cấy. Cô cấy mạ xuống ruộng. | The planter. She puts the rice seedlings into the field. |
| `face.duck-girl` | Chị chăn vịt. Chị cho vịt ăn ở bờ ao. | The duck girl. She feeds the ducks at the pond. |
| `face.fisher-uncle` | Chú đặt lờ. Chú bắt cá ở con suối. | The fisher uncle. He catches fish in the stream. |
| `face.hamlet-head` | Bà trưởng xóm. Ai cần gì thì hỏi bà. | The head of the hamlet. People ask her when they need help. |
| `face.loco-child` | Tí. Tí hay chơi lò cò. | Tí. Tí likes to play hopscotch. |
| `face.rope-child` | Cò. Cò hay chơi nhảy dây. | Cò. Cò likes to jump rope. |
| `face.dam-elder` | Ông giữ đập. Ông trông nước cho ruộng. | The elder of the dam. He keeps the water for the fields. |
| `face.drummer` | Ông đánh trống. Trống đồng của ông ở sân đình. | The drummer. His bronze drum is in the yard of the village hall. |
| `face.farmer` | Cô nông dân. Cô nuôi một đàn vịt. | The farmer. She keeps a flock of ducks. |
| `face.carter` | Bác đánh xe. Xe của bác chở gạch. | The carter. His cart carries bricks. |
| `face.traveler` | Chú qua sông. Chú chờ đò ở bến. | The traveler. He waits for the ferry at the river. |
| `face.lang-lieu` | Liêu. Anh ở xa, trong một ngôi nhà nhỏ. | Liêu. He lives far away, in a small house. |
| `face.boatman` | Bác lái đò. Bác chở cháu qua sông. | The boatman. He takes you over the river. |
| `face.hung-king` | Vua Hùng. Vua trông coi cả nước. | The Hùng King. He takes care of the whole land. |
| `face.brother-sea` | Hoàng tử miền biển. Nhà chàng ở gần biển. | The prince of the sea. His home is near the sea. |
| `face.brother-hill` | Hoàng tử miền núi. Nhà chàng ở trên núi. | The prince of the mountains. His home is in the mountains. |
| `face.brother-east` | Hoàng tử miền đông. Nhà chàng ở phía mặt trời mọc. | The prince of the east. His home is where the sun comes up. |
| `face.court` | Khách của vua. Hôm nay vua mời cỗ. | A guest of the king. Today the king gives a feast. |
| `face.king-guard` | Chú lính canh. Chú đứng ở cổng nhà vua. | The guard. He stands at the gate of the king. |
| `lang.carry.call` | Dô ta! | Heave, ho! |
| `raid.monkeys.rule.two` | Đếm cột từ chỗ em đứng: cột này là hai. | Count the posts from where you stand: this one is two. |
| `raid.monkeys.rule.five` | Đếm cột từ chỗ em đứng: cột này là năm. | Count the posts from where you stand: this one is five. |
| `raid.monkeys.posts.two` | Em đếm cột từ chỗ em đứng: hai, bốn, sáu, tám. | Count the posts from where you stand: two, four, six, eight. |
| `raid.monkeys.posts.five` | Em đếm cột từ chỗ em đứng: năm, mười, mười lăm, hai mươi. | Count the posts from where you stand: five, ten, fifteen, twenty. |
| `raid.monkeys.at` | Con khỉ ở cột {post}. | The monkey stands at post {post}. |
| `tet.cat.touch` | Cháu chạm vào mép bánh, chỗ muốn đặt lạt nhé. | Touch the edge of the cake where you want the string, dear. |
| `tet.day.late` | Khuya rồi, đi ngủ thôi cháu. | It is late. Time for bed, my dear. |
| `note.today` | Tranh mới hôm nay | New pictures today |
| `event.cart.start` (the end) | … Cháu mang đá chèn vào hố, đủ đá là bác đẩy xe ngay. | … Bring stones to the hole. With enough stones I push at once. |

For a check of history: "Dô ta!" is the call of people who pull or carry together. I use it for two people with one pole. "Hoàng tử miền đông" stands for the brothers of the lowland; the old book names no lands of the brothers.

## The repairs after the second story (#237)

The words of the hand that shows how (first press), the healer who points at the empty part, and the end of the morning of Tết. The red paper with a wish is a custom of a later time than the Hùng Kings; it is there as in the yard of bà (#223), because Lang Liêu comes as a guest to a Tết of our time.

| Key | Vietnamese | English |
| --- | --- | --- |
| `healer.empty` | Giỏ chưa có bó {herb} nào cháu ạ. | There is no {herb} in the basket yet. |
| `lang.rice.sort.how` | Em nhìn từng hạt nhé. Hạt tròn thì đầy, hạt gãy thì cụt. | Look at each grain. A whole grain is full, a broken one is short. |
| `lang.rice.lay.how` | Mỗi ô một hạt, em xếp từ bao sang, vừa xếp vừa đếm. | One grain for each square. Start at the sack, and count as you go. |
| `lang.rice.lay.how.many` | Mỗi ô một hạt, mỗi hạt là {k}. Em vừa xếp vừa đếm nhé. | One grain for each square, and each grain is {k}. Count as you go. |
| `lang.rice.more.how` | Em nhìn chỗ cuối hai hàng này. Hàng dài thò ra một khúc. | Look at the ends of these two rows. The long row goes farther. |
| `lang.rice.choose.how` | Mỗi hàng là mười hạt lấy từ một bao. Hạt trắng là hạt lành. | Each row is ten grains from one sack. The white grains are the good ones. |
| `lang.rice.choose.how.many` | Mỗi hàng là của một bao. Một hạt trắng ở đây là {n} hạt lành. | Each row is for one sack. One white grain here is {n} good grains. |
| `lang.goi.square.how` | Em nhìn bốn cạnh nhé. Khung vuông có bốn cạnh dài bằng nhau. | Look at the four sides. A square has four sides of the same length. |
| `lang.goi.parts.how` | Em nhìn chỗ còn trống trong khung. Lá nào che vừa chỗ ấy? | Look at the empty place in the frame. Which leaf covers it? |
| `lang.goi.rows.how` | Khung có {n} hàng. Em đếm hàng ở từng khay xem. | The frame has {n} rows. Count the rows of each tray. |
| `lang.goi.cover.how` | Khung có {n} hàng. Giờ em đếm một hàng có mấy ô nhé. | The frame has {n} rows. Now count the squares of one row. |
| `lang.goi.blocks.how` | Một lớp có {n} hàng. Em nhìn vạch xem khung cao mấy lớp. | One layer has {n} rows. Look at the marks: how many layers high is the frame? |
| `lang.noi.how.card` | Em nhìn bầu trời trong từng tranh nhé. | Look at the sky in each picture. |
| `lang.noi.marked` | Em đánh dấu ở nấc {n}. | You marked notch {n}. |
| `lang.sleep.morning` | Sáng rồi, em ơi! Trời đẹp quá! | Good morning! What a fine day! |
| `dlg.lang.hill.later` | Em chơi thêm ạ | I play a little more |
| `raid.monkeys.sling.by` | Mỗi cột bấm nút lớn một lần. Em đếm theo ta nhé. | Press the big button one time for each post. Count with me. |
| `lang.guest.open` | Em mở ra xem đi! | Open it and look! |
| `story.red.top` | Năm mới may mắn! | Good luck in the new year! |
| `story.red` | Bao lì xì của Lang Liêu | The red paper of Lang Liêu |
| `story.red.line` | Chúc em khỏe mạnh, vui cả năm. Nhớ ghé nhà ta chơi nhé! | I wish you good health and a happy year. Come and see me again! |
| `tet.goi.square.how` | Cháu nhìn bốn cạnh nhé. Khung vuông có bốn cạnh dài bằng nhau. | Look at the four sides. A square has four sides of the same length. |
| `tet.goi.parts.how` | Cháu nhìn chỗ còn trống trong khung. Lá nào che vừa chỗ ấy? | Look at the empty place in the frame. Which leaf covers it? |
| `tet.goi.rows.how` | Khung có {n} hàng. Cháu đếm hàng ở từng khay xem. | The frame has {n} rows. Count the rows of each tray. |
| `tet.goi.cover.how` | Khung có {n} hàng. Giờ cháu đếm một hàng có mấy ô nhé. | The frame has {n} rows. Now count the squares of one row. |
| `tet.goi.blocks.how` | Một lớp có {n} hàng. Cháu nhìn vạch xem khung cao mấy lớp. | One layer has {n} rows. Look at the marks: how many layers high is the frame? |
| `tet.goi.string.how` | Bánh có bốn cạnh, cạnh nào cũng dài {n} gang. Nhớ thêm cái nút nhé. | The cake has four sides, and each side is {n} spans long. Remember the knot. |
| `tet.noi.marked` | Cháu đánh dấu ở nấc {n}. | You marked notch {n}. |
| `tet.noi.how.card` | Cháu nhìn bầu trời trong từng tranh nhé. | Look at the sky in each picture. |
| `tet.noi.how.notch` | Cứ thế mà đếm, mỗi nấc cháy hết một giờ. | Go on like this. Each notch burns for one hour. |
| `tet.cat.ask.24` | Hai cái bánh, bốn người ăn. Cắt thế nào cho ai cũng bằng nhau? | Two cakes and four people. How do we cut them, so that all get the same? |
| `tet.cat.ask.26` | Hai cái bánh, sáu người ăn. Cắt thế nào cho ai cũng bằng nhau? | Two cakes and six people. How do we cut them, so that all get the same? |
| `tet.cat.ask.28` | Hai cái bánh, tám người ăn. Cắt thế nào cho ai cũng bằng nhau? | Two cakes and eight people. How do we cut them, so that all get the same? |
| `tet.cat.ask.23` | Hai cái bánh, ba người ăn. Cắt thế nào cho ai cũng bằng nhau? | Two cakes and three people. How do we cut them, so that all get the same? |
| `tet.cat.how.eat` | Có {n} cái bát. Bát nào cũng phải được bằng nhau. | There are {n} bowls. Each bowl must get the same. |
| `tet.cat.how.eight` | Lạt đi từ mép này sang mép kia, qua chính giữa bánh. | A string goes from one side to the other, over the middle of the cake. |
| `tet.cat.follow.two` | Cháu làm một cái, bà làm theo cháu cái kia. | You cut one, and I cut the other one like yours. |
| `tet.day.more` | Còn cái nữa đây, cho mọi người! | Here is one more cake, for everybody! |
| `tet.frac.1.2` | nửa | one half |
| `tet.frac.1.3` | một phần ba | one third |
| `tet.frac.2.3` | hai phần ba | two thirds |

## The first page and the page for the parents (#238)

The greetings of the friends on the first page, the page for the parents, and the card of a link.

| Key | Vietnamese | English |
| --- | --- | --- |
| `title.who.hero` | Bạn nhỏ | The child |
| `title.who.grandma` | Bà | Bà |
| `title.who.nghe` | Nghé | Nghé |
| `title.who.chicken` | Gà | The chicken |
| `title.who.giong` | Gióng | Gióng |
| `title.who.lang-lieu` | Chàng Liêu | Liêu |
| `title.who.song` | Sóng | Sóng |
| `title.who.peach` | Hoa đào | Peach blossom |
| `title.who.duckling` | Vịt con | The duckling |
| `title.hi.duckling` | Cạp cạp! Cạp cạp! | Quack, quack! |
| `title.hi.hero` | Mình đi chơi nào! | Come on, let's go and play! |
| `title.hi.grandma` | Cháu đấy à? Vào đây với bà. | Is that you, dear? Come and sit with me. |
| `title.hi.nghe` | Nghé ọ! Nghé ọ! | Moo! Moo! |
| `title.hi.chicken` | Cục ta cục tác! | Cluck, cluck, cluck! |
| `title.hi.giong` | Chào bạn! Làng mình vẫn khỏe chứ? | Hello, friend! Is our village well? |
| `title.hi.lang-lieu` | Em đấy à? Bếp nhà ta còn ấm lắm. | Is that you? My kitchen is still warm. |
| `title.hi.song` | Bì bõm! Xuống sông chơi với Sóng đi! | Splash! Come and play in the river with me! |
| `title.hi.peach` | Hoa đào nở rồi, Tết đến rồi! | The peach trees are in flower. Tết is here! |
| `about.what` | Tre là trò chơi kể lại truyện xưa của nước ta. Con sống trong làng, giúp mọi người, và đi cùng các anh hùng. Con học toán bằng đôi tay: đếm, bó, chia, đo và cắt. | Tre is a game that tells the old stories of Vietnam again. Your child lives in a village, helps its people, and walks with its heroes. Your child learns math with both hands: to count, to bundle, to share, to measure, and to cut. |
| `about.who.title` | Dành cho ai | Who it is for |
| `about.who` | Trẻ từ mẫu giáo đến lớp 5. Cả trò chơi có tiếng Việt và tiếng Anh. | Children from kindergarten to grade 5. The whole game is in Vietnamese and in English. |
| `about.time.title` | Chơi bao lâu | How long one play takes |
| `about.time` | Một ngày trong làng dài khoảng 8 phút. Con nghỉ lúc nào cũng được, lần sau chơi tiếp từ đó. | One day in the village takes about 8 minutes. Your child can stop at any moment and goes on from there the next time. |
| `about.learn.title` | Mỗi truyện, con học gì | What a child learns in each story |
| `about.story.giong` | Thánh Gióng | Thánh Gióng |
| `about.story.lang-lieu` | Lang Liêu | Lang Liêu |
| `about.learn.giong` | gom thành chục, chia đều, đo và ước lượng khi cả làng giúp Gióng. | to make tens, to share equally, to measure, and to estimate, while the whole village helps Gióng. |
| `about.true.title` | Chuyện nào thật, chuyện nào kể | What is true and what is a legend |
| `about.true.legend` | Dấu này là truyện kể, như ngựa sắt bay lên trời. | This seal is for a story that people tell, such as the iron horse that flies to the sky. |
| `about.true.history` | Dấu này là chuyện có thật, có sách vở hoặc đồ vật làm chứng. | This seal is for what is true, with books or old things that show it. |
| `about.home.title` | Thêm Tre vào màn hình chính | Put Tre on the home screen |
| `about.home` | Lần sau con mở nhanh hơn, và chơi được cả khi không có mạng. | Then it opens faster, and your child can play with no network. |
| `about.made.title` | Ai làm ra Tre | Who made Tre |
| `about.made` | Sơn Trần-Nguyễn làm Tre cho trẻ em Việt Nam ở khắp nơi. | Sơn Trần-Nguyễn makes Tre for Vietnamese children everywhere. |
| `about.write` | Viết cho tôi trên trang của dự án | Write to me on the page of the project |
| `about.open` | Mở phần có khóa | Open the locked part |
| `about.picture.dream` | Giấc mơ của Lang Liêu | The dream of Lang Liêu |
| `about.picture.crown` | Vua Hùng trao mũ cho Lang Liêu | King Hùng gives the crown to Lang Liêu |

## The voice (#239)

The page that asks the parents about the voice, and the help for each device. The names of the menus come from the pages of the makers (docs/VOICE.md).

| Key | Vietnamese | English |
| --- | --- | --- |
| `title.voice` | Máy này chưa đọc được tiếng Việt | This device cannot speak English yet |
| `voice.ask` | Chào con! Con có nghe bà nói không? | Hello, my dear! Can you hear Grandma? |
| `voice.yes` | Nghe rõ tiếng Việt | Yes, in clear English |
| `voice.no` | Không nghe, hoặc nghe lạ | No, or it sounds odd |
| `voice.try` | Nghe thử giọng đọc | Test the voice |
| `voice.none` | Máy này chưa có giọng đọc tiếng Việt. Bố mẹ thêm giọng đọc như sau: | This device has no English voice yet. Here is how to add one: |
| `voice.odd` | Bố mẹ thử thêm giọng đọc tiếng Việt cho máy này: | Try to add an English voice to this device: |
| `voice.small` | Bé chưa biết đọc thì cần giọng đọc, hoặc bố mẹ đọc cùng. | A child who cannot read yet needs the voice, or a parent who reads along. |
| `voice.again` | Xong rồi, nghe lại | Done, listen again |
| `voice.without` | Chơi không có giọng đọc | Play without a voice |
| `voice.help.android` | Máy Android | Android |
| `voice.help.android.1` | Mở “Cài đặt” của máy. | Open the “Settings” of the device. |
| `voice.help.android.2` | Chọn “Hỗ trợ tiếp cận”. | Choose “Accessibility”. |
| `voice.help.android.3` | Chọn “Đầu ra cho tính năng chuyển văn bản sang lời nói”. | Choose “Text-to-speech output”. |
| `voice.help.android.4` | Chọn “Cài đặt dữ liệu thoại”, rồi tải Tiếng Việt. | Choose “Install voice data”, and get English. |
| `voice.help.ipad` | iPad, iPhone | iPad, iPhone |
| `voice.help.ipad.1` | Mở “Cài đặt” của máy. | Open the “Settings” of the device. |
| `voice.help.ipad.2` | Chọn “Trợ năng”. | Choose “Accessibility”. |
| `voice.help.ipad.3` | Chọn “Đọc & Nói”, rồi “Giọng nói”. | Choose “Read & Speak”, then “Voices”. |
| `voice.help.ipad.4` | Chọn Tiếng Việt, rồi tải một giọng về. | Choose English, and download a voice. |
| `voice.help.mac` | Máy Mac | Mac |
| `voice.help.mac.1` | Mở “Cài đặt hệ thống”. | Open “System Settings”. |
| `voice.help.mac.2` | Chọn “Trợ năng”, rồi “Đọc & Nói”. | Choose “Accessibility”, then “Read & Speak”. |
| `voice.help.mac.3` | Bấm nút chữ “i” cạnh “Giọng nói hệ thống”. | Press the “i” button next to “System voice”. |
| `voice.help.mac.4` | Chọn Tiếng Việt, rồi tải một giọng về. | Choose English, and download a voice. |
| `voice.help.windows` | Máy Windows | Windows |
| `voice.help.windows.1` | Mở “Cài đặt”, chọn “Thời gian & Ngôn ngữ”. | Open “Settings”, choose “Time & language”. |
| `voice.help.windows.2` | Chọn “Ngôn ngữ”, bấm “Thêm ngôn ngữ”, chọn Tiếng Việt. | Choose “Language”, press “Add a language”, choose English. |
| `voice.help.windows.3` | Đánh dấu “Chuyển văn bản thành giọng nói”. | Tick “Text-to-speech”. |
| `voice.help.windows.4` | Bấm “Cài đặt”, chờ xong, rồi mở lại trình duyệt. | Press “Install”, wait, and open the browser again. |
| `voice.help.chromebook` | Máy Chromebook | Chromebook |
| `voice.help.chromebook.1` | Mở “Cài đặt” của máy. | Open the “Settings” of the device. |
| `voice.help.chromebook.2` | Chọn “Hỗ trợ tiếp cận”. | Choose “Accessibility”. |
| `voice.help.chromebook.3` | Chọn “Chuyển văn bản sang lời nói”, rồi phần cài đặt giọng nói. | Choose “Text-to-Speech”, then the voice settings. |
| `voice.help.chromebook.4` | Chọn Tiếng Việt, rồi bấm nghe thử. | Choose English, and press the button to listen. |
| `voice.help.other` | Máy khác | Another device |
| `voice.help.other.1` | Mở phần cài đặt của máy. | Open the settings of the device. |
| `voice.help.other.2` | Tìm “giọng đọc” hoặc “chuyển văn bản sang lời nói”. | Look for “voice” or “text-to-speech”. |
| `voice.help.other.3` | Tải giọng Tiếng Việt. Nếu không có, hãy thử máy khác. | Get an English voice. If there is none, try another device. |

## The file to keep and the home screen (#240)

These lines are for the parents. Please read if they are kind, and if a parent who does not know computers understands each step.

| Key | Vietnamese | English |
| --- | --- | --- |
| `parent.code.choose` | Cuộc phiêu lưu của {name} đọc được rồi. Chọn chỗ cho nó: | The adventure of {name} is readable. Choose a place for it: |
| `keep.title` | Một tệp để giữ | A file to keep |
| `keep.note` | Lưu cả cuộc phiêu lưu thành một tệp. Trên máy khác, mở trang Tre rồi mở tệp này. | Save the whole adventure as one file. On another device, open the page of Tre and open this file. |
| `keep.save` | Lưu cuộc phiêu lưu thành tệp | Save the adventure as a file |
| `keep.open` | Mở cuộc phiêu lưu từ tệp | Open an adventure from a file |
| `keep.end` | Lưu cuộc phiêu lưu thành tệp | Save the adventure as a file |
| `keep.done` | Đã lưu tệp {file}. | Saved the file {file}. |
| `about.keep.title` | Giữ cuộc phiêu lưu | Keep the adventure |
| `about.keep` | Bố mẹ lưu cuộc phiêu lưu thành một tệp, trong phần có khóa. Có tệp rồi thì mở ở đây. | Parents can save the adventure as a file, in the locked part. When you have a file, open it here. |
| `title.gone` | Máy này không còn giữ cuộc phiêu lưu của {name}. Nếu bố mẹ có tệp đã lưu, hãy mở tệp ở đây. | This device no longer has the adventure of {name}. If you have the saved file, open it here. |
| `home.install` | Thêm Tre vào máy này | Add Tre to this device |
| `home.card` | Để không mất cuộc phiêu lưu của {name}, bố mẹ thêm Tre vào màn hình chính nhé. | To keep the adventure of {name} safe, please put Tre on the home screen. |
| `home.card.file` | Hoặc lưu cuộc phiêu lưu thành một tệp để giữ. | Or save the adventure as a file to keep. |
| `home.step.apple.1` | Lưu cuộc phiêu lưu thành tệp trước đã. | First save the adventure as a file. |
| `home.step.apple.2` | Trong Safari, chạm nút Chia sẻ. | In Safari, touch the Share button. |
| `home.step.android.1` | Trong Chrome, chạm nút ba chấm. | In Chrome, touch the button with three dots. |
| `home.step.android.2` | Chọn “Cài đặt và tạo lối tắt”, rồi “Cài đặt”. | Choose “Install and create shortcut”, then “Install”. |
| `home.step.computer.1` | Trong Chrome, bấm nút ba chấm, rồi “Truyền, lưu và chia sẻ”. | In Chrome, press the button with three dots, then “Cast, save, and share”. |
| `home.step.computer.2` | Chọn “Cài đặt trang dưới dạng ứng dụng”. | Choose “Install page as app”. |
| `home.step.apple.3` | Chọn “Thêm vào Màn hình chính”. Nếu chưa thấy, chạm “Xem thêm”. | Choose “Add to Home Screen”. If it is not there, touch “More”. |
| `home.step.apple.4` | Mở Tre từ màn hình chính, rồi mở tệp vừa lưu. | Open Tre from the home screen, and then open that file. |
| `title.home` | Con đã chơi Tre trong Safari? Mở tệp của cuộc phiêu lưu ở đây. | Did your child play Tre in Safari? Open the file of the adventure here. |
| `parent.code.export.note` | Sao chép mã này. Trên thiết bị khác, dán mã vào ô Nhập mã lưu. | Copy this code. On another device, paste it into the box “Import save code”. |
| `parent.code.import.note` | Dán mã vào ô này. | Paste the code into this box. |
| `parent.code.error.prefix` | Đây không phải mã hay tệp của Tre. | This is not a code or a file of Tre. |
| `parent.code.error.json` | Đây không phải tệp của Tre, hoặc tệp bị hỏng. | This is not a file of Tre, or the file is damaged. |
| `parent.code.error.format` | Đây không phải mã hay tệp của Tre. | This is not a code or a file of Tre. |
| `research.share.file` | Lưu thành tệp | Save as a file |
| `about.learn.lang-lieu` | hàng và cột, hình học, thời gian và phân số quanh nồi bánh chưng. | rows and columns, shapes, time, and fractions around the pot of bánh chưng. |
| `about.free.title` | Miễn phí | It costs nothing |
| `about.free` | Không có quảng cáo, không bán gì, không cần tài khoản. Không có dữ liệu nào rời khỏi máy này. | There are no ads, nothing to buy, and no account. No data leaves this device. |

## The first story with the hands of the second one (#241)

The first box of each work is shorter now, and the child does the first act after it. Please say each line aloud, as the person who speaks it.

| Key | Vietnamese | English |
| --- | --- | --- |
| `prob.share.box.each` | Mỗi bạn | Each |
| `prob.share.box.rest` | Còn lại | Left over |
| `prob.share.answer` | mỗi bạn {n}, còn lại {r} | {n} each, and {r} left over |
| `prob.share.both` | Chia đều {n} quả cho {k} bạn. Mỗi bạn được mấy quả, và còn lại mấy quả? | Share {n} fruits equally among {k} friends. How many does each get, and how many are left over? |
| `dlg.grandma.intro.nghe` | {name} ơi, cháu dậy rồi! Nghé con đang chờ cháu kìa. Cháu chạm vào nó đi. | {name}, you are awake! The little calf waits for you. Touch her. |
| `dlg.grandma.intro.go` | Cụ già làng đang đợi cháu. Cháu chạm vào hình tròn có mặt cụ nhé. | The village elder waits for you. Touch the round picture with the elder's face. |
| `dlg.elder.intro.n1` | Chào cháu {name}. Năm người tài giỏi đang cần cháu giúp. Cháu đến với ai trước cũng được. | Hello, {name}. Five people who are good at their work need your help. You can go to any of them first. |
| `dlg.elder.trials.wait.n1` | Cháu đã giúp được vài người rồi. Đó là Năm Thử Thách của làng ta. | You helped some of them already. These are the Five Trials of our village. |
| `dlg.elder.trials.wait.grow` | Không ai sinh ra đã là anh hùng. Như mầm tre, cháu lớn lên từng ngày. | Nobody is born a hero. Like a bamboo shoot, you grow a little each day. |
| `dlg.teacher.trial.n1` | Các bạn trong lớp cần que tính. Con đặt {bundle} que lên chiếu nhé. | The children in my class need counting rods. Please put {bundle} rods on the mat. |
| `dlg.teacher.trial.n1.groups` | Bó đầu tiên: {g} que. Con lấy một sợi dây ở rổ kia, rồi đặt que lên chiếu. | The first bundle: {g} rods. Take one band from that basket, then put the rods on the mat. |
| `dlg.smith.trial.n1` | Thanh sắt đang nung trong lửa. Sắt đỏ rực thì cháu thả vào máng nước nhé. | The iron bar is in the fire. When it glows red, drop it into the water trough. |
| `dlg.smith.trial.n1.color` | Bác cần {pieces} thanh sắt. Sắt đỏ như quả gấc thì cháu thả vào máng nước nhé. | I need {pieces} iron bars. When the iron is red like a gấc fruit, drop it into the water trough. |
| `dlg.smith.trial.n4.fair` | Bấm nút lớn thì một thanh vào máng nước. Chạm vào cái giá thì thanh kia lên giá. | Press the big button, and one bar goes into the water trough. Tap the rack, and the other bar lies on it. |
| `dlg.smith.trial.n1.pieces` | Bác cần {pieces} thanh sắt. Sắt đỏ rực thì cháu thả vào máng nước nhé. | I need {pieces} iron bars. When the iron glows red, drop it into the water trough. |
| `dlg.smith.trial.n1.fair` | Hôm nay mình thử nhé. Hai thanh nóng như nhau: một thanh vào nước, một thanh lên giá. | Today we try something. Two bars are just as hot: one goes into the water, and one lies on the rack. |
| `dlg.fisher.trial.n1` | Giúp chú bắt cá nhé. Cháu cắm tiếp cọc tới cái phao đỏ kia. | Please help me catch fish. Put stakes up to that red float. |
| `dlg.fisher.trial.n1.half` | Giúp chú cắm cọc nhé. Từ bờ tới phao dài {x}. Mỗi khe dài một gậy rưỡi. | Please help me put the stakes. From the bank to the float is {x}. Each gap is one pole and a half long. |
| `dlg.fisher.trial.n1.trees` | Giúp chú cắm cọc nhé. Từ bờ tới phao dài {k} gậy. Mỗi khe dài một gậy. | Please help me put the stakes. From the bank to the float is {k} poles. Each gap is one pole long. |
| `dlg.fisher.trial.n1.measure` | Chú cắm một cọc rồi. Từ cọc này tới phao dài {k} gậy. Mỗi khe dài một gậy. | I put one stake already. From this stake to the float is {k} poles. Each gap is one pole long. |
| `dlg.woodcutter.trial.n1` | Anh cần {parts} khúc tre dài bằng nhau. Em vạch phấn ở chỗ cần chặt nhé. | I need {parts} pieces of bamboo of the same length. Mark with chalk where I must cut. |
| `dlg.woodcutter.trial.n1.unit` | Anh cần {part} cây tre để làm cầu. Em vạch phấn ở chỗ cần chặt nhé. | I need {part} of this bamboo for a bridge. Mark with chalk where I must cut. |
| `dlg.woodcutter.trial.n1.equiv` | Anh cần {part} cây tre làm cầu, phần còn lại làm cọc. Em vạch phấn chỗ cần chặt nhé. | I need {part} of this bamboo for a bridge, and the rest for stakes. Mark with chalk where I must cut. |
| `dlg.woodcutter.trial.n1.unlike` | {f:1/3} cây tre cho cái cầu, {f:1/4} cho hàng rào, phần còn lại cho bếp. Em vạch phấn nhé. | {f:1/3} of the bamboo for the bridge, {f:1/4} for the fence, and the rest for the kitchen. Mark it with chalk. |
| `dlg.giong.north.n1` | [[an]] đã rút đi rồi, {name} ạ. Mình lên phía bắc, đến núi Sóc Sơn. Bạn đi cùng mình nhé. | The soldiers of [[an]] are gone, {name}. I ride north, to the hills of Sóc Sơn. Come with me. |
| `share.mat.hero` | Chiếu của cháu | Your mat |
| `share.of.hero` | chiếu của cháu | your mat |
| `share.mat.nghe` | Chiếu của Nghé | Nghé's mat |
| `share.of.nghe` | chiếu của Nghé | Nghé's mat |
| `share.mat.giong` | Chiếu của Gióng | Gióng's mat |
| `share.of.giong` | chiếu của Gióng | Gióng's mat |
| `share.put` | {mat}: {n} bao. | {mat}: {n} sacks. |
| `share.put.one` | {mat}: một bao. | {mat}: one sack. |
| `share.more` | {mat} nhiều hơn. | {mat} has more. |
| `share.more.back` | {mat} nhiều hơn. Cháu lấy một bao ở {from}, để lại trên đống nhé. | {mat} has more. Take one sack from {from} back to the pile. |
| `share.more.move` | {mat} nhiều hơn. Cháu lấy một bao ở {from}, đặt sang {to} nhé. | {mat} has more. Take one sack from {from} to {to}. |
| `day.meal.giong` | Cháu nhớ Gióng à? Bà cũng nhớ. Cháu ăn cơm đi, rồi bà kể chuyện Gióng nhé. | Do you miss Gióng? I miss him too. Eat your rice, and then I tell you about him. |
| `raid.rule.five` | Đếm cột từ chỗ cháu đứng: cột này là năm. | Count the posts from where you stand: this one is five. |
| `raid.posts.five` | Cháu đếm cột từ chỗ cháu đứng: năm, mười, mười lăm, hai mươi. | Count the posts from where you stand: five, ten, fifteen, twenty. |
| `raid.sling.by` | Mỗi cột bấm nút lớn một lần. Cháu đếm thành tiếng nhé. | Press the big button one time for each post. Count aloud. |
| `raid.trap.by` | Bẫy đặt ở cột {post}. Mỗi cột cháu bấm nút lớn một lần. | The trap goes at post {post}. Press the big button one time for each post. |
| `exam.messenger.rule.table` | Có {n} câu thôi. Cháu kéo các thứ trên bàn để đếm nhé. | There are only {n} tasks. Pull the things on the table, and count with them. |
| `scholar.tens` | {n} bó, {n} chục que. | {n} bundles: {n} tens of rods. |
| `dlg.teacher.trial.n1.share` | Thầy có {n} que, chia đều cho {k} bàn học trò. Que thừa thì con bỏ vào hộp. | I have {n} rods. Share them equally among {k} desks of the pupils. Put the rods that are left over in the box. |
| `dlg.teacher.trial.later.share` | Con đặt bó hay que lên từng bàn. Một bó đặt lên chiếu của thầy thì mở ra thành mười que. Xong thì đến chỗ thầy và bấm nút lớn. | Put bundles or rods on each desk. A bundle on my mat opens into ten rods. Then come to me and press the big button. |
| `dlg.teacher.trial.n1.decimal` | Một bó lớn là mười bó, và thầy gọi nó là một. Một bó là một phần mười, một que là một phần trăm. Thầy cần {x} bó lớn. | A big bundle is ten bundles, and I call it one. A bundle is one tenth, and a rod is one hundredth. I need {x} big bundles. |
| `dlg.teacher.trial.later.decimal` | Con buộc mười bó thành một bó lớn trên chiếu, rồi đặt bó lớn, bó và que lên bàn của thầy. Xong thì đến chỗ thầy và bấm nút lớn. | Tie ten bundles into a big bundle on the mat, then put big bundles, bundles, and rods on my table. Then come to me and press the big button. |
| `mentor.nghe.ride` | Đường còn xa. Bạn chạm vào mình để cưỡi nhé! | It is still a long way. Touch me, and ride on my back! |

## The sheets for three people (#242)

The sheets are `docs/play/PARENTS.vi.md`, `docs/play/TEACHER.vi.md`, and `docs/play/HISTORY.vi.md`. The page for the parents in the game says the words of the first sheet. Please read the two other sheets one time before you give them away: each question is a sentence of mine in Vietnamese. The third story has a second sheet for the two reviewers: `docs/play/TEACHER3.vi.md` and `docs/play/HISTORY3.vi.md`.

| Key | Vietnamese | English |
| --- | --- | --- |
| `help.open` | Giúp chúng tôi làm trò chơi tốt hơn | Help us make the game better |
| `help.why` | Máy đã thử trò chơi này rất nhiều lần. Nhưng máy không biết cười, và không biết chán. Chúng tôi cần một em bé chơi thật. | Machines played this game many times. But a machine does not laugh, and it is never bored. We need a real child. |
| `help.before.title` | Trước khi chơi | Before the play |
| `help.before.1` | Dùng điện thoại hoặc máy tính bảng, và bật tiếng lên. | Use a phone or a tablet, and turn the sound on. |
| `help.before.2` | Ở trang đầu, chạm vào ổ khóa, rồi “Mở phần có khóa”. Chọn “Nhật ký chơi” và bật “Ghi nhật ký chơi”. | On the first page, touch the lock, then “Open the locked part”. Choose “Play diary” and turn on “Keep a play diary”. |
| `help.while.title` | Trong lúc con chơi | While the child plays |
| `help.while.1` | Ngồi cạnh con, và đừng giúp. Con hỏi thì nói: “Con thử xem.” | Sit beside the child, and do not help. When the child asks, say: “Try it.” |
| `help.while.2` | Chỉ ghi ba điều: con cười ở đâu, con hỏi ở đâu, và con dừng lúc nào. | Write down only three things: where the child laughed, where the child asked you, and when the child stopped. |
| `help.after.title` | Chơi xong, hỏi con bốn câu | After the play, ask the child four questions |
| `help.after.1` | Con thích nhất đoạn nào? | Which part did you like most? |
| `help.after.2` | Đoạn nào khó chịu? | Which part was annoying? |
| `help.after.3` | Con kể lại cho bố mẹ nghe truyện gì? | Can you tell me the story? |
| `help.after.4` | Mai con có muốn chơi nữa không? | Do you want to play again tomorrow? |
| `help.send.title` | Gửi nhật ký cho chúng tôi | Send us the diary |
| `help.send.1` | Mở lại “Nhật ký chơi”, chạm “Lưu nhật ký”. Gửi tệp ấy và lời ghi cho người đã mời bố mẹ. | Open “Play diary” again and touch “Save the diary”. Send the file and your notes to the person who invited you. |
| `help.send.2` | Trong tệp chỉ có các lần chạm và thời gian. Không có tên, không có tiếng, không có hình. | The file holds only the touches and the times. No name, no voice, no picture. |
| `help.send.3` | Con hoặc bố mẹ không muốn thì không gửi. Như thế cũng tốt. | If the child or you do not want to send it, do not send it. That is fine too. |

## The third story: Mai An Tiêm

The story is in `docs/MAIANTIEM.md`. What the old book says and what we change is there too. These points are for the person who knows the old stories:

- **The island.** Our land `nga-son` lies at the coast of Nga Sơn in Thanh Hóa, where people show the place of the story today: a temple at the foot of núi Mai An Tiêm ([VinWonders](https://vinwonders.com/vi/wonderpedia/news/den-tho-mai-an-tiem-thanh-hoa/)), oyster shells in the ground from the time when this was the sea, and a cave of stone ([Sài Gòn Giải Phóng](https://www.sggp.org.vn/dau-tich-hoang-dao-587726.html)). No page gives the coordinates of the island, and no page names a spring. The place on the map, the beach, the cave with its door of bamboo, and the small stream are our picture.
- **The feast.** The pages do not agree: the 12th to the 14th day of the third month of the moon (VinWonders), or the 12th to the 15th ([Wikipedia](https://vi.wikipedia.org/wiki/Mai_An_Ti%C3%AAm)). The game names no day.
- **The tube.** In the old book, nobody finds a tube of bamboo with scratches. We made it, so that the child finds the family, and it is the wife of An Tiêm who made the scratches.
- **The words of An Tiêm.** "Chú nói: tay mình làm ra thì mình mới quý." In the old book he says that what one is given is a debt, and what one makes is one's own. We kept the thought, and he is not angry with the king.
- **He came from the south.** The old book says that he came as a child on a ship from a land in the sea. Our line: "Quê chú ở xa lắm, tận biển phía nam. Hồi nhỏ chú theo thuyền tới đây." No line of the game says that a person was bought or sold.
- **The wife has no name.** Some pages call her Ba. The game calls her "Cô". The boy has the name Sò in our game only.
- **The birds and the fruit.** In the old book, birds from the west drop the seeds. Our birds are white and eat a red fruit on the sand. The color of the birds and the open fruit are ours.
- **The seeds.** The child soaks nothing. It makes two beds that differ in one thing (water, light), and the picture follows the science: a wet bed in the shade comes up too, with long and pale plants. The story of the old book has no such test.
- **The days go faster.** A real fruit needs 35 to 45 days after the flower, and the narrator says that the days of a story run.
- **Ripe or not.** The sound, the yellow belly, and the dry curl at the stem are what growers say today. No old text says how An Tiêm knew it.
- **The sign on the fruit.** In many tellings An Tiêm scratches his name on fruits and lets the sea take them. In our game the child makes the sign, and a storm takes the fruits. Nobody writes letters there, because the child of our story does not know which writing the people had.
- **The storm.** It is ours. Nobody is hurt, and the same number of fruits goes away in each play.
- **The ships.** The old book says that ships came with food, clothes, and hens. Our house on posts, clay pot, boat, and second field are ours. No coin is in the game, and the prices (two tubes of rice, three fruits for a hen) are made for the math.
- **The sail.** The sail of the sailors is made of woven strips, as in old boats of the coast. Please look at the form of the boats.
- **The king.** The old book names no king. Our king is Lang Liêu from the second story, and the narrator says: "Sách xưa không nói đó là vua nào." In the old book the king sends a person to look. Here he comes himself and says "Ta sai rồi." Is this right for a king of this time? It is there because a child must see a good person say sorry.
- **The man of the court.** He tells only what he heard, he says nothing bad with intent, and he eats with all the others at the end.
- **The true part.** "Cây dưa hấu quê ở châu Phi, đi vòng qua nhiều nước mới tới nước ta." So the fruit came long after the Hùng kings. This line has the seal "Lịch sử" on the page of the end.

### The new lines

| Key | Vietnamese | English |
| --- | --- | --- |
| `region.nga-son` | Nga Sơn | Nga Sơn |
| `map.cave` | Hang đá nhà Sò. Trong hang mát rượi! | The cave where Sò lives. It is cool inside! |
| `face.boatman-mai` | Ông lái đò. Ông chở cháu ra đảo, rồi chở cháu về. | The boatman. He takes you to the island and home again. |
| `face.an-tiem` | Chú An Tiêm. Chú trồng dưa trên đảo. | An Tiêm. He grows melons on the island. |
| `face.mai-co` | Cô là vợ chú An Tiêm, mẹ của Sò. | She is the wife of An Tiêm and the mother of Sò. |
| `face.so` | Sò. Sò sống trên đảo với cha mẹ. | Sò. He lives on the island with his father and mother. |
| `face.chu-lai` | Chú lái thuyền. Chú chở gạo đi đổi. | The boatman of the coast. He carries rice to trade. |
| `face.ong-lai` | Ông bạn thuyền. Ông đi biển cả đời rồi. | The old sailor. He has been at sea all his life. |
| `parent.story.mai-an-tiem` | Mai An Tiêm. | Mai An Tiêm. |
| `parent.story.mai-an-tiem.done` | {name} đã chia gạo, trồng dưa trên đảo, đổi dưa, và kể lại chuyện thật cho vua nghe. | {name} shared the rice, grew melons on the island, traded them, and told the king what really happened. |
| `parent.story.mai-an-tiem.home` | Ở nhà: cắt một quả dưa. Mấy miếng thì đủ cho cả nhà? | At home: cut a melon. How many pieces are enough for the family? |
| `parent.story.mai-an-tiem.note` | Sách xưa kể An Tiêm là đứa trẻ bị bán cho nhà vua. Trò chơi chỉ nói chú theo thuyền tới. Khi con đủ lớn, bố mẹ kể thêm nhé. | The old book says that An Tiêm was a child who was sold to the king. The game says only that he came on a ship. When your child is old enough, you can tell the rest. |
| `place.ngason` | Đảo Nga Sơn | The island of Nga Sơn |
| `story.end.mai.top` | Hết truyện thứ ba | The end of the third story |
| `story.end.mai-an-tiem` | Quả dưa đỏ | The red melon |
| `story.end.mai-an-tiem.line` | Dấu của cháu ở trên cánh buồm. | Your sign is on the sail. |
| `story.end.mai-an-tiem.true` | Cây dưa hấu quê ở châu Phi, đi vòng qua nhiều nước mới tới nước ta. Ở Nga Sơn, người ta vẫn nhớ ơn An Tiêm. | The watermelon comes from Africa, and it went through many lands before it came here. In Nga Sơn, people still thank An Tiêm. |
| `title.hi.an-tiem` | Dưa chín rồi, cháu ơi! | The melons are ripe, my friend! |
| `title.hi.so` | Ra đảo chơi với Sò đi! | Come and play on the island! |
| `about.story.mai-an-tiem` | Mai An Tiêm | Mai An Tiêm |
| `about.learn.mai-an-tiem` | chia đều, hàng và cột, chu vi và diện tích, đổi dưa lấy gạo, và cây cần gì để lớn. | equal shares, rows and columns, fences and fields, trade, and what a plant needs to grow. |
| `npc.boatman-mai.name` | Ông lái đò | The boatman |
| `npc.an-tiem.name` | Chú An Tiêm | An Tiêm |
| `npc.mai-co.name` | Cô | His wife |
| `npc.chu-lai.name` | Chú lái thuyền | The boatman of the coast |
| `npc.ong-lai.name` | Ông bạn thuyền | The old sailor |
| `npc.so.name` | Sò | Sò |
| `quest.mai.vine` | Đo dây dưa với chú An Tiêm | Measure the vine with An Tiêm |
| `quest.mai.knock` | Chọn quả dưa chín đầu tiên | Choose the first ripe melon |
| `quest.mai.sign` | Khắc dấu của cháu lên quả dưa | Scratch your sign on a melon |
| `quest.mai.storm` | Giữ dưa và thuyền trước cơn bão | Keep the melons and the boat safe from the storm |
| `quest.mai.morning` | Ra ruộng dưa với Sò | Go to the melon field with Sò |
| `quest.mai.sail` | Ra bãi cát với Sò | Go to the sand with Sò |
| `quest.mai.king` | Ra bãi cát xem thuyền nào đến | Go to the sand and see which boat comes |
| `quest.mai.gift` | Nghe mẹ Sò dặn một câu | Listen to Sò's mother |
| `quest.mai.home` | Lên thuyền về với bà | Take the boat home to Grandma |
| `quest.mai.sow` | Đưa hạt dưa cho bà | Give the melon seeds to Grandma |
| `quest.mai.trade` | Đổi dưa lấy gạo với chú lái thuyền | Trade melons for rice with the boatman |
| `quest.mai.trade2` | Đổi dưa với thuyền thứ hai | Trade melons with the second boat |
| `quest.mai.trade3` | Đổi dưa với thuyền thứ ba | Trade melons with the third boat |
| `quest.mai.bees` | Ra ruộng xem hoa dưa với Sò | Go to the field with Sò and see the flowers |
| `quest.mai.field` | Làm ruộng với chú An Tiêm | Make the field with An Tiêm |
| `quest.mai.title` | Chú Mai An Tiêm | Mai An Tiêm |
| `quest.mai.tube` | Ra bờ sông xem chú đánh cá thấy gì | Go to the river: see what the fisher found |
| `quest.mai.boat` | Ra bến, lên thuyền ra biển | Go to the landing, and take the boat to the sea |
| `quest.mai.sea` | Lái thuyền ra đảo | Steer the boat to the island |
| `quest.mai.meal` | Gặp nhà chú An Tiêm trên bãi cát | Meet the family of An Tiêm on the sand |
| `mai.wait.tube` | Chú đánh cá gọi cháu ở bờ sông đấy. | The fisher calls you at the river. |
| `mai.wait.boat` | Ông lái đò sẵn thuyền ra biển rồi đấy. | The boat to the sea is ready. |
| `mai.call` | Cháu ơi! Có cái gì mắc vào cọc kìa! | Come, look! Something is caught on the stakes! |
| `dlg.mai.vine` | Dây dưa bò khắp ruộng rồi. Mình đo xem nó dài tới đâu nhé! | The vine creeps over the field. Let us see how long it is! |
| `dlg.mai.knock` | Dưa to rồi! Mình ra gõ thử xem quả nào chín nhé! | The melons are big now! Let us knock and hear which one is ripe! |
| `dlg.mai.sign` | Còn một quả thật to. Chú để dành cho cháu đấy. | There is one more, a really big one. I kept it for you. |
| `dlg.mai.storm` | Mây đen kéo tới rồi. Tối nay có bão. Cháu giúp chú nhé! | Dark clouds are coming. There is a storm tonight. Please help me! |
| `dlg.mai.morning` | Bạn ơi… ra xem ruộng dưa của mình này… | My friend… come and see our melon field… |
| `dlg.mai.sail` | Ra bãi cát chơi đi! Hôm nay sóng nhỏ lắm. | Let us play on the sand! The waves are small today. |
| `dlg.mai.day.lai` | Dưa ngọt quá! Chú kể cho cả làng chú nghe rồi. | Such a sweet melon! I told my whole village about it. |
| `dlg.mai.day.ong-lai` | Ông đi biển cả đời, chưa thấy quả nào như thế. | I was at sea all my life, and I never saw a fruit like this. |
| `dlg.mai.king` | Có thuyền lạ! Trên thuyền có một chú đội mũ lông chim! | A new boat! There is a man with a crown of feathers on it! |
| `dlg.mai.gift.n1` | Nhà cô ở lại đảo này, cháu ạ. Nhà cô ở đây mà. | We stay on this island. It is our home now. |
| `dlg.mai.gift.n2` | Cháu mang gói hạt này về biếu bà nhé. | Take these seeds home, for your grandma. |
| `dlg.mai.home.n1` | Cháu về rồi! Hạt ở đâu mà đen nhánh thế này! | You are home! Such shiny black seeds! |
| `dlg.mai.home.n2` | À, hạt dưa đỏ! Bà cháu mình gieo ngay cạnh nhà nhé! | Ah, seeds of the red melon! Let us sow them beside the house! |
| `dlg.mai.ripe.n1` | Bộp bộp! Cháu nghe này. Chín rồi! | Bop bop! Listen. It is ripe! |
| `dlg.mai.ripe.n2` | Để bà bổ. Cháu gọi cả xóm sang ăn nhé! | I cut it. Call all the neighbors, and we eat! |
| `dlg.mai.boatman.both` | Cháu muốn đi thăm ai thì nói với ông nhé. | Tell me whom you want to visit. |
| `dlg.mai.boat.island` | Nhà chú An Tiêm | An Tiêm and his family |
| `dlg.mai.boat.lieu` | Nhà anh Liêu | Lang Liêu |
| `dlg.mai.trade1` | Thuyền chú đầy gạo đây! Mình đổi dưa lấy gạo nhé! | My boat is full of rice! Let us trade melons for rice! |
| `dlg.mai.trade2` | Lại thêm một thuyền nữa đến! Ai cũng muốn ăn dưa. | One more boat came! Everybody wants to eat melon. |
| `dlg.mai.trade3` | Hôm nay có ba thuyền! Dưa của đảo này ai cũng biết rồi. | Three boats today! Everybody knows the melons of this island now. |
| `dlg.mai.bees` | Hoa nở vàng cả ruộng! Có cả ong nữa. Ra với Sò đi! | Yellow flowers all over the field! And a bee! Come with Sò! |
| `dlg.mai.field` | Cây non chật chỗ rồi. Mình làm ruộng nhé! | The young plants need more room. Let us make a field! |
| `dlg.mai.fisher` | Một ống tre to lắm! Nước biển đẩy nó vào đây. | A very big tube of bamboo! The sea pushed it here. |
| `dlg.mai.boatman.n1` | Ngoài cửa sông là biển. Giữa biển có một hòn đảo nhỏ. | Behind the mouth of the river is the sea. There is a small island in it. |
| `dlg.mai.boatman.n2` | Ông chở cháu ra đó. Muốn về lúc nào thì mình về. | I take you there. We come home when you want to. |
| `dlg.mai.boatman.again` | Cháu ra đảo thăm chú An Tiêm nhé. Thuyền sẵn đây! | Come and visit An Tiêm on the island. The boat is ready! |
| `dlg.mai.boatman.home` | Cháu nhớ bà thì ông chở về. Mai mình lại ra. | If you miss grandma, I take you home. We can come back tomorrow. |
| `dlg.mai.boat.there` | Lên thuyền! | Into the boat! |
| `dlg.mai.boat.home` | Cháu về với bà ạ | I go home to grandma |
| `dlg.mai.later` | Để lúc khác ạ | Later, please |
| `dlg.mai.stay` | Cháu ở lại chơi ạ | I stay here |
| `dlg.mai.meet.n1` | Bố ơi, mẹ ơi! Có người thật này! | Father, mother! It is a real person! |
| `dlg.mai.meet.n2` | Cháu ra tận đây cơ đấy! Ngồi xuống ăn với nhà chú nào. | You came all the way to us! Sit down and eat with my family. |
| `dlg.mai.day.tiem` | Ở đây cái gì cũng tự tay mình làm. Vui lắm cháu ạ. | Here we make everything with our own hands. I like it. |
| `dlg.mai.day.co` | Cháu cứ chơi với Sò nhé. Cô ở ngay đây thôi. | Play with Sò. I am always near. |
| `dlg.mai.day.so` | Sò biết chỗ nhiều ốc lắm. Đi với Sò nhé! | Sò knows a place with many snails. Come with Sò! |
| `mai.way.start` | Thuyền đi xuôi dòng. Sông này chảy ra biển. | The boat goes down the river. This river flows to the sea. |
| `mai.way.river` | Sông rộng dần ra rồi. Sắp tới biển đấy. | The river gets wide now. The sea is near. |
| `mai.way.mouth` | Cửa sông đây rồi! Cháu chuẩn bị cầm lái nhé. | Here is the mouth of the river! Get ready to steer. |
| `mai.way.again` | Ra đảo nào. Sò đang ngóng cháu đấy. | To the island! Sò looks out for you. |
| `mai.way.home` | Mình về với bà nhé. Sò đang vẫy tay kìa! | Home to grandma. Look, Sò waves his hand! |
| `mai.sea.start` | Biển đây rồi! Cháu lái đi, đi đâu cũng được. | Here is the sea! You steer. Go where you like. |
| `mai.sea.flying` | Cá chuồn kìa! Nó bay qua cả thuyền. | Flying fish! They jump over the boat. |
| `mai.sea.dolphins` | Cá heo đấy! Nó thích bơi cạnh thuyền. | Dolphins! They like to swim beside a boat. |
| `mai.sea.sun` | Mặt trời sắp lặn rồi. Biển đổi màu kìa! | The sun goes down. Look, the sea changes its color! |
| `mai.sea.light` | Có ánh lửa trên bãi cát! Mình ghé vào xem. | A light on the sand! Let us go and see. |
| `mai.meet.run` | Có người! Có người! | A person! A person! |
| `mai.meal.give` | Mỗi người một bát. Cháu chia giúp chú nhé. | One bowl for each of us. Please give them out. |
| `mai.meal.eat` | Lâu lắm rồi nhà cô mới có khách. | We had no guest for a very long time. |
| `mai.meal.tell.0` | Quê chú ở xa lắm, tận biển phía nam. Hồi nhỏ chú theo thuyền tới đây. | My home is far away, in the southern sea. I came here on a ship when I was small. |
| `mai.meal.tell.1` | Chú nói: tay mình làm ra thì mình mới quý. | I said: we love the things that our own hands make. |
| `mai.meal.tell.2` | Có người nghe, rồi kể với vua là chú chê quà của vua. | A man heard it. He told the king that I do not like the gifts of the king. |
| `mai.meal.tell.3` | Vua tin, rồi đưa nhà chú ra đảo. Chú không giận vua đâu. | The king believed him, and sent us to the island. I am not angry with the king. |
| `mai.meal.so` | Ở đây sóng hát cả đêm đấy! | Here the waves sing all night! |
| `mai.meal.co` | Cô khắc ống tre, rồi thả ra biển. Thế mà có người thấy! | I scratched the tube and gave it to the sea. And somebody found it! |
| `mai.meal.bed` | Khuya rồi. Cháu nằm xuống đây, nghe sóng mà ngủ. | It is late. Lie down here, and listen to the waves. |
| `mai.meal.wake` | Sáng rồi! Dậy chơi với Sò đi! | Good morning! Get up and play with Sò! |
| `quest.mai.rice` | Giúp cô xem gạo còn mấy ngày | Help the mother of Sò see how long the rice lasts |
| `quest.mai.shell` | Ra bãi cát với Sò | Go to the beach with Sò |
| `quest.mai.stream` | Đi tìm suối với Sò | Find the stream with Sò |
| `quest.mai.birds` | Ra xem đàn chim trắng | Look at the white birds |
| `quest.mai.seeds` | Gieo thử hạt đen | Try the black seeds |
| `quest.mai.salt` | Xem vỏ sò ngoài bãi cát | Look at the shell on the beach |
| `dlg.mai.rice` | Gạo đựng trong ống tre đây cháu. Lại giúp cô một tay nhé. | The rice is in these tubes of bamboo. Come and give me a hand. |
| `dlg.mai.shell` | Sò có cái vỏ to lắm! Mình đổ nước biển vào nhé. | I have a very big shell! Let us pour sea water into it. |
| `dlg.mai.stream` | Khát nước quá! Sò biết chỗ có nước ngọt. Đi với Sò! | I am thirsty! I know a place with sweet water. Come with me! |
| `dlg.mai.birds` | Chim! Nhiều chim trắng lắm! Ra xem với Sò đi! | Birds! Many white birds! Come and see them with Sò! |
| `dlg.mai.seeds` | Hạt đây rồi. Mình gieo thử nhé! | Here are the seeds. Let us try to sow them! |
| `dlg.mai.salt` | Ơ! Cái vỏ sò của mình lạ lắm. Ra xem đi! | Oh! Our shell looks strange. Come and see! |
| `mai.rice.need` | Nhà cô {n} người. Mỗi ngày, mỗi người ăn một ống. | We are {n} people. Each day, each one eats one tube. |
| `mai.rice.need.part` | Nhà cô {n} người. Mỗi bữa, mỗi người ăn {f:1/4} ống. | We are {n} people. At each meal, each one eats {f:1/4} of a tube. |
| `mai.rice.ask.each` | Tối nay mỗi người một ống gạo. Có đủ không nhỉ? | One tube of rice for each one tonight. Is it enough? |
| `mai.rice.enough` | Ai cũng có một ống. Tối nay đủ rồi! | Each one has a tube. It is enough for tonight! |
| `mai.rice.ask.days` | Gạo còn chừng này, ăn được mấy ngày nữa? Cháu cắm cờ vào ngày cháu đoán. | This is all our rice. How many days does it last? Put the flag at the day that you guess. |
| `mai.rice.ask.four` | Bốn người thì ăn được mấy ngày? Cháu cắm cờ xanh nhé. | How many days for four people? Put the blue flag. |
| `mai.rice.ask.meals` | Gạo còn chừng này, ăn được mấy bữa? Cháu cắm cờ vào bữa cháu đoán. | This is all our rice. How many meals is it? Put the flag at the meal that you guess. |
| `mai.rice.guess.how` | Mỗi dải chiếu là một ngày. Cháu kéo cờ tới một dải nhé. | Each strip of the mat is one day. Pull the flag to a strip. |
| `mai.rice.guess.so` | Để Sò đoán thử! Sò chọn ngày thứ ba. | Let Sò guess! Sò takes the third day. |
| `mai.rice.lay` | Mình xếp thử xem nhé. Cháu kéo gạo lên từng ngày. | Let us lay it and see. Pull the rice onto the days. |
| `mai.rice.lay.part` | Cháu kéo ống gạo lại đây, cô chia ra bốn phần. | Pull a tube here, and I open it into four parts. |
| `mai.rice.lay.how` | Ngày nào cũng cần {n} ống, mỗi người một ống. | Each day needs {n} tubes, one for each person. |
| `mai.rice.opens` | Một ống ra bốn phần. Cháu đặt lên từng bữa nhé. | One tube gives four parts. Put them on the meals. |
| `mai.rice.day.full` | Ngày này đủ {n} ống rồi. | This day has its {n} tubes. |
| `mai.rice.day.short` | Ngày này còn thiếu. Có người chưa có gạo. | This day is not full. Somebody has no rice yet. |
| `mai.rice.day.next` | Mình xếp ngày này trước đã. | Let us lay this day first. |
| `mai.rice.right` | Cháu đoán {g}, xếp ra cũng đúng {n}. Giỏi quá! | You guessed {g}, and it is {n}. Well done! |
| `mai.rice.other` | Cháu đoán {g} ngày. Mình xếp được {n} ngày đấy! | You guessed {g} days. We laid {n} days! |
| `mai.rice.other.part` | Cháu đoán {g} bữa. Mình xếp được {n} bữa đấy! | You guessed {g} meals. We laid {n} meals! |
| `mai.rice.stay` | Cháu ở lại với nhà cô nhé! Thế là bốn người. | Please stay with us! Then we are four people. |
| `mai.rice.sooner` | Cháu ở lại thì vui, mà gạo hết sớm hơn {n} ngày! | It is fun that you stay, but the rice ends {n} days earlier! |
| `mai.rice.ask.rest` | Còn {n} ống, chưa đủ một ngày. Để làm gì bây giờ? | {n} tubes are left, and that is no whole day. What are they for? |
| `mai.rice.rest.how` | Cháu đưa cho Sò, hay cất vào chum để dành cho khách? | Do you give it to Sò, or keep it in the jar for guests? |
| `mai.rice.rest.so` | Của Sò à? Sò thích lắm! | For me? I like it! |
| `mai.rice.rest.jar` | Để dành cho khách. Khách tới là có cơm ngay. | We keep it for guests. A guest gets rice at once. |
| `mai.rice.knows` | Biết còn mấy ngày là biết phải làm gì rồi. | When we know how many days we have, we know what to do. |
| `mai.water.scoop` | Múc nước biển đi! Kéo cái bát ra biển ấy. | Get some sea water! Pull the bowl to the sea. |
| `mai.water.pour` | Đổ vào vỏ sò nào! | Pour it into the shell! |
| `mai.water.taste` | Nước biển trong veo này. Nếm một tí xem! | The sea water is so clear. Taste a little! |
| `mai.water.salty` | Mặn quá! | So salty! |
| `mai.water.sun` | Hi hi! Để vỏ sò phơi nắng, chiều mình ra xem. | Hee hee! Leave the shell in the sun. We look at it in the evening. |
| `mai.water.hush` | Suýt! Chỗ này chỉ Sò biết thôi. | Shh! Only I know this place. |
| `mai.water.jump` | Nhảy lên đá theo Sò nào! | Jump onto the stones after me! |
| `mai.water.fill` | Kéo ống tre vào chỗ nước chảy ấy! | Pull the tube to the falling water! |
| `mai.water.drink` | Đầy rồi! Uống đi! | It is full! Drink! |
| `mai.water.sweet` | Nước suối ngọt, nước biển thì mặn! | The water of the stream is sweet, and the sea is salty! |
| `mai.water.gone` | Nước đâu hết rồi? Chạm vào xem! | Where did the water go? Touch it! |
| `mai.water.white` | Trắng xoá! Nếm vào mặn lắm! | All white! And it tastes very salty! |
| `mai.water.salt` | Nắng làm nước bay đi, muối ở lại. Nhà mình có muối rồi! | The sun takes the water away, and the salt stays. Now we have salt! |
| `mai.birds.soft` | Suỵt! Đi khẽ thôi, kẻo chim bay mất. | Shh! Walk softly, or the birds fly away. |
| `mai.birds.quick` | Ối, bay hết rồi! Mình đứng yên, chim lại xuống. | Oh, they flew up! Stand still, and they come down again. |
| `mai.birds.want` | Quả gì đỏ thế! Sò muốn ăn! | Such a red fruit! Sò wants to eat it! |
| `mai.birds.stop` | Khoan! Quả lạ thì chưa được ăn. | Wait! We do not eat a fruit that we do not know. |
| `mai.birds.small` | Để chú thử một miếng thật nhỏ thôi. | Let me try a very small piece first. |
| `mai.birds.rule` | Gặp quả lạ, cháu phải hỏi người lớn trước nhé. | When you find an unknown fruit, ask a grown-up first. |
| `mai.birds.seeds` | Hạt đen nhánh! Nhặt vào bát với Sò nào. | Shiny black seeds! Put them in the bowl with Sò. |
| `mai.birds.wait` | Mình chờ tới tối. Chú vẫn khoẻ thì quả này lành. | We wait until the evening. If I am still well, the fruit is good. |
| `mai.birds.well` | Chú vẫn khoẻ! Quả này ngọt và mát lắm. Mai mình gieo hạt. | I am still well! The fruit is sweet and fresh. Tomorrow we sow the seeds. |
| `mai.seeds.ask` | Hạt này cần gì thì mới mọc? Mình làm thử xem. | What does this seed need to come up? Let us try it. |
| `mai.seeds.water` | Chú có một ống nước. Cháu tưới cho một luống nhé. | I have one tube of water. Give it to one of the beds. |
| `mai.seeds.drops` | Luống kia Sò vẩy một tí nước thôi! | Sò gives the other bed only some drops! |
| `mai.seeds.sow` | Mỗi luống {n} hạt. Bằng nhau thì mình mới so được. | {n} seeds in each bed. They must be the same, so that we can compare. |
| `mai.seeds.sow.few` | Hạt còn ít quá. Luống này {a} hạt, luống kia {b} hạt. | There are few seeds left. {a} seeds in this bed, and {b} in that one. |
| `mai.seeds.sow.again` | Gieo lại như lần trước nhé. | Sow them as before. |
| `mai.seeds.full` | Luống này đủ hạt rồi. | This bed has all its seeds. |
| `mai.seeds.ask.guess` | Cháu đoán luống nào mọc tốt hơn? Cắm cờ vào đó nhé. | Which bed will grow better, do you think? Put the flag there. |
| `mai.seeds.guess.so` | Để Sò đoán thử! Sò chọn luống này. | Let Sò guess! Sò takes this bed. |
| `mai.seeds.days` | Ngày trong truyện trôi nhanh lắm. Hạt thật phải chờ lâu hơn. | The days of a story go fast. Real seeds take longer. |
| `mai.seeds.wet` | Luống có nước mọc rồi! Luống khô thì chưa. | The bed with water has plants! The dry one has none yet. |
| `mai.seeds.more` | Luống nhiều nước mọc nhiều hơn rồi! | More plants came up in the bed with much water! |
| `mai.seeds.pairs` | Cây nào không có bạn ở luống kia, cháu đặt một vỏ sò. | Put a shell at each plant that has no friend in the other bed. |
| `mai.seeds.pairs.has` | Cây này có bạn rồi. | This plant has a friend. |
| `mai.seeds.pairs.n` | Luống này nhiều hơn {n} cây! | This bed has {n} plants more! |
| `mai.seeds.ask.better` | Hạt ở luống nào mọc tốt hơn? Nhìn cả hạt chưa mọc nữa. | In which bed do the seeds grow better? Look at the sleeping seeds too. |
| `mai.seeds.better.how` | Chú chia luống to ra làm hai. Giờ cháu so lại nhé. | I part the large bed in two. Now compare again. |
| `mai.seeds.better.g4` | Tám hạt phải lên sáu cây thì mới bằng bên này. | Eight seeds would need six plants to be as good as this bed. |
| `mai.seeds.better.g5` | Năm hạt lên ba, thì mười hạt lên sáu. Bảy vẫn hơn. | Three of five is six of ten. Seven is still more. |
| `mai.seeds.again` | Làm lại lần nữa đi! | Let us do it one more time! |
| `mai.seeds.again.n` | Lần này mọc {a} cây, lần trước {b} cây! | {a} plants this time, and {b} the last time! |
| `mai.seeds.again.why` | Thử một lần chưa chắc đâu. Thử nhiều lần mới biết. | One try is not sure. Try many times, and then you know. |
| `mai.seeds.mend.dry` | Hạt ở luống khô vẫn chờ đấy. Cháu tưới cho nó đi. | The seeds in the dry bed still wait. Give them water. |
| `mai.seeds.mend.drops` | Hạt ở luống kia vẫn chờ đấy. Cháu tưới thêm đi. | The seeds in the other bed still wait. Give them more water. |
| `mai.seeds.mended` | Có nước là hạt thức dậy ngay! | With water, the seeds wake up! |
| `mai.seeds.field` | Cây non ra ruộng rồi. Giờ luống nào cũng đủ nước. | The small plants go to the field. Now both beds have water. |
| `mai.seeds.shade` | Cháu che mái lá cho một luống nhé. | Put the roof of leaves over one of the beds. |
| `mai.seeds.pale` | Trong bóng râm cũng mọc! Mà cây gầy, trắng bệch. | They come up in the shade too! But they are thin and pale. |
| `mai.seeds.mend.shade` | Cháu kéo mái ra cho cây thấy nắng đi. | Pull the roof away, so that the plants see the sun. |
| `mai.seeds.green` | Cây xanh lại rồi! Lớn lên thì cây cần nắng. | They are green again! To grow, a plant needs the sun. |
| `mai.seeds.free` | Cháu tự bày hai luống nhé. Chỉ đổi một thứ thôi. | You make the two beds. Change only one thing. |
| `mai.seeds.free.water` | Biết về nắng rồi. Giờ mình thử với nước nhé. | We know about the sun. Now let us test the water. |
| `mai.seeds.free.light` | Biết về nước rồi. Giờ mình thử với nắng nhé. | We know about the water. Now let us test the sun. |
| `mai.seeds.free.how` | Hai luống khác nhau một thứ, còn lại phải giống nhau. | The two beds differ in one thing. All the rest is the same. |
| `mai.seeds.free.has` | Luống này có rồi. | This bed has it already. |
| `mai.seeds.ask.both` | Thế là nhờ nước, hay nhờ nắng? | Was it the water, or was it the sun? |
| `mai.seeds.why.both` | Đổi hai thứ một lúc thì chú cũng chịu. Làm lại nhé. | We changed two things, so nobody can say. Let us do it again. |
| `mai.seeds.ask.same` | Ơ, hai luống giống hệt nhau! Thế thì so cái gì? | Oh, both beds are the same! What do we compare? |
| `mai.seeds.why.same` | Phải đổi một thứ thì mới biết được. Làm lại nhé. | Change one thing, and then we know. Let us do it again. |
| `mai.seeds.ask.dry` | Chẳng luống nào mọc cả! Còn thiếu cái gì? | Nothing came up! What is missing? |
| `mai.seeds.why.dry` | Hạt vẫn ngủ trong đất khô. Mình làm lại nhé. | The seeds still sleep in the dry earth. Let us do it again. |
| `mai.seeds.knows` | Hạt cần nước để mọc. Cây cần cả nước cả nắng để lớn. | A seed needs water to come up. A plant needs water and sun to grow. |
| `mai.tube.roll` | Ống to quá! Cháu kéo cho nó lăn đi. | It is so big! Pull it, and make it roll. |
| `mai.tube.more` | Có vết gì kìa. Lăn nữa nào! | There are scratches. Roll it again! |
| `mai.tube.see` | Ai khắc hình lên ống thế này! Cháu chạm vào xem. | Somebody scratched pictures on it! Touch them. |
| `mai.tube.see.help` | Còn hình cháu chưa xem đấy. Cháu chạm vào nhé. | There is a picture that you did not look at. Touch it. |
| `mai.tube.seen.0` | Ừ, chú cũng thấy rồi. | Yes, I see it too. |
| `mai.tube.seen.1` | Chú chưa gặp ống tre nào như thế này. | I never saw a tube like this one. |
| `mai.tube.ask.people` | Nhà này có mấy người? | How many people are in this family? |
| `mai.tube.people.how` | Mỗi người một viên sỏi. Cháu đặt dưới hình nhé. | One pebble for each person. Put it under the picture. |
| `mai.tube.three` | Hai người lớn, một em bé. Nhà này có ba người. | Two big ones and a small one. This family has three people. |
| `mai.tube.ask.guess.0` | Mỗi vạch là một ngày. Xếp mười ngày một hàng thì được mấy hàng? | Each line is one day. With ten days in a row, how many rows are there? |
| `mai.tube.ask.guess.1` | Hai mươi ba ngày là mấy tuần? Cháu đặt vỏ sò vào hàng cháu đoán. | How many weeks are twenty-three days? Put the shell at the row of your guess. |
| `mai.tube.guess.how` | Cháu kéo vỏ sò tới một hàng nhé. | Pull the shell to a row. |
| `mai.tube.lay` | Cháu kéo từng nhóm vạch xuống. Mỗi ngày nằm một ô. | Pull each group of lines down. Each day lies in one box. |
| `mai.tube.rows` | Đủ {n} hàng, mỗi hàng {k} ngày. | {n} full rows, with {k} days in each. |
| `mai.tube.rest` | Còn {m} ngày nằm hàng cuối. | {m} days lie in the last row. |
| `mai.tube.right` | Cháu đoán đúng rồi! | Your guess was right! |
| `mai.tube.other` | Xếp ra thì mình biết chắc rồi. | Now we laid them, and we know it. |
| `mai.tube.week` | Hàng nào đủ một tuần thì cháu đặt một vỏ sò. | Put a shell at each row that is a full week. |
| `mai.tube.week.how` | Đủ bảy ngày là một tuần cháu nhé. | A week has seven days. |
| `mai.tube.week.short` | Hàng này chưa đủ bảy ngày. | This row does not have seven days yet. |
| `mai.tube.weeks` | {n} tuần và {m} ngày. Lâu quá nhỉ! | {n} weeks and {m} days. That is a long time! |
| `mai.tube.home` | Có nhà nào ở ngoài đảo, đang chờ người đấy. | There is a family on an island, and it waits for somebody. |
| `mai.field.ask.longer` | Luống nào dài hơn? Cháu cắm cờ vào luống đó nhé. | Which bed is longer? Put the flag at that bed. |
| `mai.field.guess.how` | Cháu kéo lá cờ vào luống cháu chọn. | Pull the flag to the bed that you choose. |
| `mai.field.guess.so` | Để Sò đoán thử! | Let me make a guess! |
| `mai.field.longer.right` | Đúng rồi, luống trên dài hơn. | Yes, the upper bed is longer. |
| `mai.field.longer.other` | Cháu nhìn đầu luống nhé. Luống trên dài hơn. | Look at the ends. The upper bed is longer. |
| `mai.field.ask.even` | Cháu kéo cọc đỏ cho hai luống dài bằng nhau. | Pull the red post until the two beds are the same length. |
| `mai.field.even.how` | Kéo cọc đỏ tới khi hai đầu luống ngang nhau. | Pull the red post until the two ends are level. |
| `mai.field.even.not` | Chưa bằng nhau. Cháu kéo nữa nhé. | Not the same yet. Pull again. |
| `mai.field.even.yes` | Bằng nhau rồi! Giờ mình trồng cây. | Now they are the same! Let us plant. |
| `mai.field.plant` | Cháu kéo cây non vào luống nhé. | Pull the young plants into the bed. |
| `mai.field.holes.next` | Còn luống dưới nữa. | Now the lower bed. |
| `mai.field.holes.full` | Lỗ nào cũng có cây rồi! | Each hole has a plant now! |
| `mai.field.tiem.pulls` | Để chú kéo cho. | Let me pull it. |
| `mai.field.ask.tens` | Mỗi hàng mười cây. Cháu kéo luống cho đủ chỗ. | Ten plants in each row. Pull the bed until all have a place. |
| `mai.field.tens.how` | Kéo cọc đỏ xuống là có thêm hàng. | Pull the red post down, and there are more rows. |
| `mai.field.no.room` | Hết chỗ rồi mà còn cây. | The bed is full, and some plants are left. |
| `mai.field.ask.more` | Cháu kéo luống rộng thêm nhé. | Pull the bed wider. |
| `mai.field.tens.end` | Hai hàng mười, thêm bốn cây. Được {n} cây! | Two rows of ten, and four more. That makes {n} plants! |
| `mai.field.ask.rows` | Chú cần bốn hàng. Cháu kéo luống nhé. | I need four rows. Pull the bed. |
| `mai.field.rows.how` | Kéo cho đủ bốn hàng, rồi đặt cây vào luống. | Pull until there are four rows. Then put the plant into the bed. |
| `mai.field.rows.wrong` | Chú đếm chưa phải bốn hàng. | I count, and there are not four rows yet. |
| `mai.field.ask.take` | Cháu lấy đủ cây cho bốn hàng nhé. | Take as many plants as the four rows need. |
| `mai.field.take.how` | Kéo sang tấm lá. Đủ rồi thì kéo vào luống. | Pull them to the leaf mat. When it is enough, pull them into the bed. |
| `mai.field.co.takes` | Để cô lấy thử một ít. | Let me take some. |
| `mai.field.rows.short` | Còn hàng trống. Cháu lấy thêm nhé. | Some rows are empty. Take more. |
| `mai.field.rows.end` | Bốn hàng, mỗi hàng năm cây. Được {n} cây! | Four rows, five plants in each row. That makes {n} plants! |
| `mai.field.rows.over` | {n} cây là đủ. Còn thừa thì để dành. | {n} plants are enough. We keep the others. |
| `mai.field.ask.half` | Luống dài bốn ô, rộng hai ô rưỡi. Cháu kéo nhé. | The bed is four cells long and two and a half wide. Pull it. |
| `mai.field.half.how` | Kéo hai cọc đỏ, rồi đặt cây vào luống. | Pull the two red posts. Then put the plant into the bed. |
| `mai.field.half.wrong` | Chưa đúng. Dài bốn ô, rộng hai ô rưỡi cơ. | Not yet. Four cells long, two and a half wide. |
| `mai.field.ask.cover` | Một giỏ lá phủ một ô. Cháu lấy đủ giỏ nhé. | One basket of leaves covers one cell. Take as many as the bed needs. |
| `mai.field.cover.short` | Còn ô trống. Cháu lấy thêm nhé. | Some cells are bare. Take more. |
| `mai.field.cover.end` | Bốn nửa ô là hai ô. Được {n} giỏ! | Four half cells make two cells. That makes {n} baskets! |
| `mai.field.cover.over` | {n} giỏ là đủ. Còn thừa thì để dành. | {n} baskets are enough. We keep the others. |
| `mai.field.ask.long` | Mình có hai mươi đoạn rào. Cháu kéo luống dài hết cỡ nhé. | We have twenty pieces of fence. Pull the bed as long as you can. |
| `mai.field.long.how` | Kéo cọc đỏ ra xa hết cỡ. | Pull the red post as far as it goes. |
| `mai.field.ask.other` | Vẫn hai mươi đoạn rào. Cháu làm luống kiểu khác nhé. | Again twenty pieces of fence. Make a bed of another shape. |
| `mai.field.other.how` | Kéo cọc đỏ, rồi đặt cây vào luống. | Pull the red post. Then put the plants into the bed. |
| `mai.field.other.same` | Giống luống trên rồi. Cháu thử kiểu khác. | That is the same as the upper bed. Try another shape. |
| `mai.field.ask.most` | Luống nào được nhiều cây hơn? Bằng nhau thì cắm cờ vào giữa. | Which bed holds more plants? If they are the same, put the flag between them. |
| `mai.field.same.fence` | Luống trên {a} cây, luống dưới {b} cây. Cùng một hàng rào mà! | {a} plants in the upper bed, {b} in the lower one. But it is the same fence! |
| `mai.field.same.end` | Cùng một hàng rào, luống vuông được nhiều cây nhất. | With the same fence, the square bed holds the most plants. |
| `mai.field.ask.still` | Còn kiểu nào được nhiều cây hơn không? Cháu kéo thử nhé. | Is there a shape that holds more plants? Pull and try. |
| `mai.field.ask.fit` | Mình có bốn mươi tám cây, ba mươi đoạn rào. Cháu kéo luống nhé. | We have forty-eight plants and thirty pieces of fence. Pull the bed. |
| `mai.field.fit.how` | Cây phải vừa hết lỗ, mà rào phải kín. | Each hole has a plant, no plant is left, and the fence is closed. |
| `mai.field.fit.left` | Còn thừa cây. Luống hơi nhỏ. | Some plants are left. The bed is a little small. |
| `mai.field.fit.empty` | Còn lỗ trống. Luống hơi rộng. | Some holes are empty. The bed is a little large. |
| `mai.field.fit.gap` | Vừa cây rồi, mà rào thiếu mất một khúc. | The plants fit, but the fence is too short. |
| `mai.field.ask.again` | Cháu thử kiểu khác nhé. | Try another shape. |
| `mai.field.fit.end` | {h} hàng, mỗi hàng {w} cây. Vừa cây, vừa rào! | {h} rows with {w} plants in each row. The plants fit, and so does the fence! |
| `mai.field.night` | Đêm đến, rào còn hở một chỗ. | Night comes, and the fence is still open at one place. |
| `mai.field.crab` | Cua kẹp lá của mình kìa! Ha ha! | Look, the crab pinches our leaf! Ha ha! |
| `mai.field.ask.gate` | Cháu kéo cổng tre vào chỗ hở nhé. | Pull the bamboo gate into the open place. |
| `mai.field.end` | Xong ruộng rồi. Cảm ơn cháu! | The field is ready. Thank you! |
| `mai.vine.night` | Một đêm trôi qua. Dây dài ra rồi! | A night goes by. The vine is longer! |
| `mai.vine.ask.longer` | Dây nào dài hơn? Cháu cắm cờ vào dây đó nhé. | Which vine is longer? Put the flag at that vine. |
| `mai.vine.ask.soon` | Sáng mai dây nào dài hơn? Cháu đoán thử nhé. | Which vine is longer tomorrow morning? Make a guess. |
| `mai.vine.soon.0` | Dây trên dài hơn này! | The upper vine is longer! |
| `mai.vine.soon.1` | Dây dưới dài hơn rồi. Nó lớn nhanh quá! | The lower vine is longer now. It grows so fast! |
| `mai.vine.longer.right` | Đúng rồi! | Yes! |
| `mai.vine.longer.other` | Cháu nhìn hai đầu dây nhé. | Look at the two ends. |
| `mai.vine.flag.how` | Cháu kéo lá cờ vào chỗ cháu chọn. | Pull the flag to the place that you choose. |
| `mai.vine.so.guess` | Để Sò cắm thử! | Let me put it! |
| `mai.vine.ask.spans` | Cháu xếp gang tay nối nhau theo dây nhé. | Lay the hand spans along the vine, end to end. |
| `mai.vine.ask.more` | Từ hôm qua dây dài thêm mấy gang? Cháu đo nhé. | How many spans did it grow since yesterday? Measure it. |
| `mai.vine.ask.parts` | Có gang, nửa gang, và một phần tư. Cháu đo cho vừa nhé. | Here are spans, halves, and quarters. Measure the vine so that it fits. |
| `mai.vine.lay.how` | Cháu kéo lên cạnh dây, xếp sát nhau. | Pull them up beside the vine, close together. |
| `mai.vine.gap` | Còn hở một khúc. Mình xếp sát nhau nhé. | There is a gap. Let us put them close together. |
| `mai.vine.too.long` | Dài quá rồi. Cháu thử khúc ngắn hơn. | That is too long. Try a shorter piece. |
| `mai.vine.more.end` | Dài thêm {n} gang rồi đấy! | It grew by {n} spans! |
| `mai.vine.ask.triple` | Hôm nào dây dài gấp ba hôm đầu? Cháu cắm cờ nhé. | On which morning was it three times as long as on the first one? Put the flag there. |
| `mai.vine.ask.rods` | Cháu lấy que hôm đầu đo lại nhé. | Measure it again with the stick of the first morning. |
| `mai.vine.triple.right` | Ba que là vừa. Đúng hôm cháu chọn! | Three sticks fit. It is the morning that you chose! |
| `mai.vine.triple.other` | Ba que là vừa hôm nay. Hôm nay mới gấp ba. | Three sticks fit today. Today it is three times as long. |
| `mai.vine.ask.point` | Dây dài tới vạch nào? Cháu kéo hạt đỏ lên vạch đó. | Which line does the vine reach? Pull the red bead up to that line. |
| `mai.vine.point.how` | Cháu đếm vạch trên thước, rồi kéo hạt đỏ. | Count the lines on the stick. Then pull the red bead. |
| `mai.vine.point.not` | Chưa đúng. Cháu xem lại thước nhé. | Not yet. Look at the stick again. |
| `mai.vine.point.right` | Đúng rồi, bằng dây dưa! | Yes, as long as the vine! |
| `mai.vine.tiem.pulls` | Để chú kéo cho. | Let me pull it. |
| `mai.vine.ask.next` | Mai dây dài tới đâu? Cháu kéo tre lên, rồi chạm mặt trời. | How long is it tomorrow? Pull up the bamboo, then touch the sun. |
| `mai.vine.ask.bead` | Mai dây dài tới đâu? Cháu kéo hạt lên, rồi chạm mặt trời. | How long is it tomorrow? Pull up the bead, then touch the sun. |
| `mai.vine.next.how` | Cháu nhìn các hôm trước, mỗi hôm dài thêm đều nhau. | Look at the other mornings. It grows the same each day. |
| `mai.vine.so.pulls` | Để Sò kéo thử! | Let me pull it! |
| `mai.vine.next.right` | Đúng như cháu đoán luôn! | Just as you thought! |
| `mai.vine.next.other` | Dây dài tới đây. Mỗi hôm nó dài thêm đều nhau. | It is as long as this. It grows the same each day. |
| `mai.vine.days` | Ngày trong truyện trôi nhanh. Dưa thật phải chờ gần ba tháng. | The days of the story go fast. A real watermelon needs almost three months. |
| `mai.vine.end` | Dây khỏe lắm! Sắp có hoa rồi. | A strong vine! Soon there are flowers. |
| `mai.knock.nobody` | Chưa ai bổ quả này bao giờ. Mình gõ thử xem! | Nobody ever opened this fruit. Let us knock on it! |
| `mai.knock.deep` | Bộp bộp! | Bup, bup! |
| `mai.knock.light` | Coong coong! | Coong, coong! |
| `mai.knock.ask.0` | Quả xanh kêu coong coong. Quả chín kêu bộp bộp. Quả nào chín? | A green one says coong coong. A ripe one says bup bup. Which one is ripe? |
| `mai.knock.ask.1` | Quả chín kêu bộp bộp, và bụng nó vàng. Quả nào chín? | A ripe one says bup bup, and its belly is yellow. Which one is ripe? |
| `mai.knock.ask.2` | Quả chín kêu bộp bộp, bụng vàng, và râu khô. Quả nào chín? | A ripe one says bup bup, its belly is yellow, and its curl is dry. Which one is ripe? |
| `mai.knock.told` | Chú thấy quả này đủ dấu rồi. Cháu kéo nó vào lá nhé. | This one has all the signs. Pull it to the leaves. |
| `mai.knock.not.yet` | Chưa chín. Mình chờ quả khác nhé. | Not ripe yet. We wait for another one. |
| `mai.knock.this` | Quả này đây! Cả nhà lại xem nào! | This is the one! Come and look, everybody! |
| `mai.knock.cut` | Cháu kéo dao thật chậm nhé. | Pull the knife, very slowly. |
| `mai.knock.red` | Đỏ! | Red! |
| `mai.knock.sun` | Đỏ như mặt trời lúc sáng sớm! | As red as the sun in the early morning! |
| `mai.knock.give` | Cháu đưa cho mỗi người một miếng nhé. | Give each one a piece. |
| `mai.knock.drips` | Nước chảy xuống tay Sò rồi! | The juice runs down my hand! |
| `mai.knock.sweet` | Ngọt quá! Mát quá! | So sweet! So fresh! |
| `mai.knock.end` | Ngoài là vỏ xanh, trong là ruột đỏ. Chưa ai trên đảo thấy quả nào như vậy. | Green outside, and red inside. Nobody on the island ever saw a fruit like this. |
| `mai.sign.carve` | Khắc một dấu đi, để nhớ quả này của cháu. | Scratch a sign on it, so that we know this one is yours. |
| `mai.sign.offer` | Cháu chưa khắc gì. Để chú khắc một ngôi sao nhỏ nhé. | You did not scratch anything yet. I can scratch a small star for you. |
| `mai.sign.star` | Ngôi sao này là dấu của cháu. | This star is your sign. |
| `mai.sign.yours` | Chú nhớ dấu này rồi. Quả này của cháu! | I will know this sign. This one is yours! |
| `mai.sign.other` | Đây, quả khác cho cháu. | Here is another one for you. |
| `mai.sign.end` | Quả dưa nằm lại trên dây, mang dấu của cháu. | The melon lies on its vine again, with your sign on it. |
| `mai.storm.comes` | Gió to dần rồi. Mình che cho dưa trước đã. | The wind gets strong. First we cover the melons. |
| `mai.storm.baskets` | Cháu úp giỏ lên từng quả dưa nhé. | Put a basket over each melon. |
| `mai.storm.covered` | Kín cả rồi. Giỏi lắm! Giờ ra kéo thuyền nào. | All are covered. Well done! Now we pull the boat. |
| `mai.storm.boat` | Cháu kéo dây với cả nhà nhé. Kéo lên! | Pull the rope with all of us. Up, up! |
| `mai.storm.heave` | Dô ta! | Heave ho! |
| `mai.storm.boat.safe` | Thuyền nằm trên cao rồi. Mình vào hang thôi. | The boat is high on the sand. Let us go into the cave. |
| `mai.storm.together` | Cả nhà ở đây rồi. Có chú, có cô, có Sò. | We are all here: An Tiêm, Sò, and me. |
| `mai.storm.door` | Gió đẩy cửa đấy. Cháu đẩy lại với chú nào! | The wind pushes the door. Push it back with me! |
| `mai.storm.hold.1` | Tốt lắm! Mình giữ được rồi. | Very good! We can hold it. |
| `mai.storm.hold.2` | Gió yếu dần rồi đấy. | The wind is getting weaker. |
| `mai.storm.sleeps` | Gió mệt rồi. Cả nhà mình ngủ thôi. | The wind is tired. Let us all sleep. |
| `mai.storm.night` | Mưa nhỏ dần. Cả nhà nằm sát bên nhau, ấm lắm. | The rain gets soft. All lie close together, and it is warm. |
| `mai.after.gone` | Dưa đi đâu hết rồi… Quả có dấu cũng mất rồi… | Where did the melons go… The one with the sign is gone too… |
| `mai.after.nobody` | Không phải tại ai cả, con ạ. Biển mang dưa đi đấy. | It is nobody's fault, my son. The sea took them. |
| `mai.after.roots` | Còn rễ thì còn mọc. Mình tưới cho rễ nhé! | Where there is a root, it grows again. Let us give the roots water! |
| `mai.after.pour` | Mỗi gốc trống một vỏ nước nhé. | One shell of water for each empty root. |
| `mai.after.ask.take` | Mỗi gốc trống một vỏ nước. Cháu lấy bao nhiêu vỏ? | One shell of water for each empty root. How many shells do you take? |
| `mai.after.how` | Cháu đếm chỗ trống, rồi lấy từng ấy vỏ. | Count the empty places, and take as many shells. |
| `mai.after.short` | Còn gốc chưa có nước. Cháu lấy thêm nhé. | Some roots have no water yet. Take some more. |
| `mai.after.over` | {n} gốc đủ nước rồi. Vỏ còn lại để cho Nghé uống! | {n} roots have water. Nghé drinks the shells that are left! |
| `mai.after.enough` | {n} gốc, {n} vỏ nước. Vừa đủ! | {n} roots, {n} shells. Just enough! |
| `mai.after.leaf` | A! Lá mới kìa! | Oh! New leaves! |
| `mai.after.end` | Dưa lại mọc. Còn những quả kia thì theo sóng đi xa. | The melons grow again. And the other ones go far away with the waves. |
| `mai.sail.look` | Có buồm! Có buồm! | A sail! A sail! |
| `mai.sail.sea` | Chào cả nhà! Bọn ta vớt được quả này ngoài biển. | Hello, all of you! We found this one in the sea. |
| `mai.sail.ask.who` | Ai khắc dấu này? | Who scratched this sign? |
| `mai.sail.touch` | Bạn chạm vào dấu đi! | Touch the sign! |
| `mai.sail.yours` | Dấu của bạn! Dấu của bạn kìa! | Your sign! It is your sign! |
| `mai.sail.ours` | Ngôi sao của bạn! Kìa, ngôi sao của bạn! | Your star! Look, it is your star! |
| `mai.sail.sweet` | Bọn ta ăn một quả rồi. Ngọt quá! Cho chú đổi gạo lấy dưa nhé! | We ate one. So sweet! Let us trade rice for melons! |
| `mai.sail.brought` | Cơn bão mang dưa đi. Và dưa mang người đến đảo. | The storm took the melons. And the melons brought people to the island. |
| `mai.wait.sow` | Bà đang chờ nghe cháu kể chuyện đảo đấy. | Grandma waits to hear about the island. |
| `mai.king.boat` | Thuyền to quá! Ai thế nhỉ? | Such a big boat! Who is it? |
| `mai.king.sad` | Người ta kể với ta là An Tiêm chê quà của ta. Ta buồn lắm. | People told me that An Tiêm did not like my gift. I am very sad. |
| `mai.king.page` | Trong sổ của cháu có hai trang. Cháu mở trang kia cho vua xem nhé. | There are two pages in your notebook. Open the other one for the king. |
| `mai.king.other` | Chú ấy vẫn nói: tay mình làm ra thì mình mới quý. | He always says: what my own hands make is dear to me. |
| `mai.king.silent` | Cha không nói gì cả. Cha chờ. | Father says nothing. He waits. |
| `mai.king.ask.seen` | Em ở đây từ đầu. Em kể cho ta nghe với. Chuyện gì đến trước? | You were here from the start. Tell me. What came first? |
| `mai.king.how` | Đặt tranh lên chiếu đi! Cái nào trước thì để bên này. | Put the pictures on the mat! What came first goes on this side. |
| `mai.king.pic.tube` | Em thấy một ống tre đầy vạch khắc trôi vào làng. | I saw a tube of bamboo with many marks. It came to our village. |
| `mai.king.pic.seeds` | Chim thả hạt lạ xuống. Chúng em ươm, và hạt nảy mầm! | Birds let strange seeds fall. We gave them water, and they came up! |
| `mai.king.pic.field` | Cả nhà trồng một ruộng dưa xanh, có cả em nữa. | We all made a green field of melons, and I helped. |
| `mai.king.pic.sign` | Quả dưa có dấu của em trôi ra biển. | The melon with my sign went out on the sea. |
| `mai.king.pic.gift` | Một hộp quà rơi xuống biển. | A box with a gift fell into the sea. |
| `mai.king.never` | Ơ, không có chuyện đó đâu! Cha có ném quà nào đâu! | Oh, that never happened! Father never threw a gift away! |
| `mai.king.mixed` | Ta chưa hiểu. Cái nào trước, cái nào sau nhỉ? | I do not see it yet. What came first, and what came after? |
| `mai.king.sees` | Suỵt! Vua đang xem từng bức tranh, lâu thật lâu. | Hush! The king looks at each picture, for a long, long time. |
| `mai.king.sorry.1` | Ta nghe người ta kể, mà chưa hỏi chàng. | I heard what people told me, and I did not ask you. |
| `mai.king.sorry.2` | Ta sai rồi. | I was wrong. |
| `mai.king.eat` | Mời vua ăn dưa! | Please, my king, have some melon! |
| `mai.king.largest` | Miếng to nhất cho vua này! | The largest piece is for the king! |
| `mai.king.give` | Ai cũng có phần. Cháu mời giúp cô nhé. | There is a piece for everybody. Please help me give them. |
| `mai.king.thanks` | Cả tôi nữa sao? Cảm ơn cháu nhé. | For me too? Thank you. |
| `mai.king.beard` | Ha ha! Vua mọc hai sợi râu đỏ kìa! | Ha ha! The king has a beard of two red hairs! |
| `mai.king.legend` | Sách xưa không nói đó là vua nào. Mình kể là chàng Liêu. | The old book does not say which king it was. We say that it is Liêu. |
| `mai.home.sow` | Mỗi lỗ một hạt, cháu nhé. | One seed in each hole. |
| `mai.home.water` | Giờ bà cho hạt uống nước. | Now I give the seeds some water. |
| `mai.home.sleep` | Mỗi sáng bà cháu mình ra xem nhé. | Let us look at them each morning. |
| `mai.trade.price` | Cháu xem này: một quả dưa, chú đổi {n} ống gạo. | Look: for one melon I give {n} tubes of rice. |
| `mai.trade.price.hen` | Cháu xem này: {n} quả dưa, chú đổi một con gà. | Look: for {n} melons I give one hen. |
| `mai.trade.price.cloth` | Còn một tấm vải thì bằng hai con gà. | And one cloth is worth two hens. |
| `mai.trade.lay` | Cháu đặt gạo bên mỗi quả dưa, như hàng trên cùng nhé. | Put rice beside each melon, as in the first row. |
| `mai.trade.ask.take` | Cả thảy {n} quả dưa. Cháu lấy thêm bao nhiêu ống gạo? | That makes {n} melons. How many more tubes do you take? |
| `mai.trade.ask.table` | {n} quả dưa thì cháu lấy bao nhiêu ống gạo? | For {n} melons, how many tubes of rice do you take? |
| `mai.trade.ask.fruits` | Thuyền chú còn {n} ống gạo. Cháu đưa chú mấy quả dưa? | My boat has {n} tubes of rice left. How many melons do you give me? |
| `mai.trade.ask.hens` | Chú có hai con gà đây. Cháu đưa chú mấy quả dưa? | Here are two hens. How many melons do you give me? |
| `mai.trade.ask.cloth` | Còn tấm vải này thì mấy quả dưa nhỉ? | And this cloth: for how many melons? |
| `mai.trade.ask.both` | Một tấm vải và hai con gà thì mấy quả dưa? | One cloth and two hens: for how many melons? |
| `mai.trade.how` | Cháu nhìn hàng trên cùng, rồi lấy cho từng hàng. | Look at the first row, and then take for each row. |
| `mai.trade.how.fruits` | Cháu nhìn hàng trên cùng, rồi lấy dưa cho từng thứ. | Look at the first row, and then take melons for each thing. |
| `mai.trade.short` | Ít quá, lấy thêm đi cháu! | That is too little. Take some more! |
| `mai.trade.short.fruits` | Chưa đủ đâu. Cháu thêm dưa nữa nhé! | That is not enough yet. Some more melons, please! |
| `mai.trade.over` | Ối, thuyền chú hết gạo mất! Chú cất lại chỗ dư nhé. | Oh, then my boat has no rice left! I take the rest back. |
| `mai.trade.over.fruits` | Nhiều quá! Chú chỉ lấy vừa đủ thôi. | That is too much! I only take what is fair. |
| `mai.trade.enough.n` | {n} ống gạo. Vừa đủ! | {n} tubes of rice. Just right! |
| `mai.trade.enough.fruits` | {n} quả dưa. Vừa đủ! | {n} melons. Just right! |
| `mai.trade.enough` | Đổi xong rồi! Cả hai bên đều vui. | The trade is done! And both sides are happy. |
| `mai.trade.ask.want` | Nhà mình có gạo rồi. Cháu chọn thêm hai thứ, thứ nào trước? | We have rice now. Choose two more things: which ones first? |
| `mai.trade.again` | Mai chú lại đến. Chú sẽ kể cho các thuyền khác nữa! | I come back tomorrow. And I will tell the other boats! |
| `mai.trade.court` | Trong triều, người ta kể An Tiêm chê quà của vua. | At the court, people say that An Tiêm did not like the gift of the king. |
| `mai.trade.silent` | Chú An Tiêm nghe, và không nói gì. | An Tiêm heard it, and said nothing. |
| `mai.want.nha` | Nhà sàn! Sò ngủ trên cao nhé! | A house on posts! I sleep up there! |
| `mai.want.ga` | Gà con sẽ chạy khắp bãi cho vui! | The hens will run all over the sand! |
| `mai.want.noi` | Nồi to thế này, nấu cho cả nhà! | Such a big pot, for all of us! |
| `mai.want.vai` | Mẹ may áo mới cho Sò nhé! | Mother, please make me a new shirt! |
| `mai.want.ruong` | Lại có thêm một ruộng dưa! | One more field of melons! |
| `mai.want.thuyen` | Thuyền của Sò! Sò chỉ ngồi trên cát thôi. | My boat! I only sit in it on the sand. |
| `mai.bees.two` | Dưa có hai loại hoa: hoa có phấn, và hoa có quả nhỏ. | A watermelon has two kinds of flowers. One has dust, one has a small ball. |
| `mai.bees.lead` | Cháu dắt ong từ hoa có phấn sang hoa có quả nhỏ. | Lead the bee from a flower with dust to a flower with a small ball. |
| `mai.bees.dust` | Phấn dính vào chân ong rồi! | The dust is on the legs of the bee! |
| `mai.bees.no.dust` | Ong chưa có phấn. Cháu dắt qua hoa vàng phấn nhé. | The bee has no dust yet. Lead it to a flower with dust. |
| `mai.bees.first` | Nhìn kìa, quả tròn lên rồi! | Look, the ball becomes round! |
| `mai.bees.why` | Phải có ong ghé qua, hoa mới thành quả. | Only when a bee was there, a flower becomes a fruit. |
| `note.mai` | Mai An Tiêm | Mai An Tiêm |
| `note.mai.water` | Hạt cần nước mới mọc | A seed needs water to come up |
| `note.mai.dark` | Trong bóng râm, hạt cũng mọc | A seed comes up in the shade too |
| `note.mai.red` | Quả dưa: vỏ xanh, ruột đỏ, hạt đen | The melon: a green skin, red inside, black seeds |
| `note.mai.sign` | Dấu của cháu trên quả dưa | Your sign on the melon |
| `note.mai.bee` | Hoa dưa và con ong | The flowers and the bee |
| `note.mai.sun` | Cây cần nắng mới xanh | A plant needs sun to be green |
| `note.mai.tiem` | Chú An Tiêm kể | What An Tiêm tells |
| `note.mai.court` | Người trong triều kể | What the people of the king tell |
