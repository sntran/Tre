// The lines for a human voice (#239), the most important first: node tools/record-lines.mjs writes docs/reference/record-lines.js,
// which the recording page reads (docs/reference/record.html). A line here has no name of a player and no number that changes.
// Each group: [who speaks, the moment, the keys]. How I chose: docs/VOICE.md.
import { readFileSync, writeFileSync } from 'node:fs';

const n = (from, to, name) => Array.from({ length: to - from + 1 }, (_, i) => `${name}.${i + from}`);
const all = (base, names) => names.split(' ').map((x) => `${base}.${x}`);
export const GROUPS = [
  ['Bà', 'Lời đầu tiên, bà đón cháu', ['title.hi.grandma', 'dlg.grandma.intro.go', 'dlg.grandma.morning.n1', 'dlg.grandma.day.n1', 'dlg.grandma.home.n1']],
  ['Bà', 'Đếm cùng cháu, rõ và chậm', n(1, 20, 'num')],
  ['Bà', 'Khen cháu, vui và ấm', [...n(1, 5, 'praise'), 'tet.goi.parts.good', 'tet.goi.square.good', 'tet.goi.neat', 'tet.cat.good', 'tet.noi.good.water', 'tet.noi.good.done']],
  ['Người kể chuyện', 'Ném trúng, reo lên', ['raid.hit']],
  ['Bác thợ rèn', 'Thanh sắt vừa khít', ['smith.good']],
  ['Bà', 'Chưa đúng, bà vẫn vui', ['quiz.try.again', 'puzzle.ferry.again']],
  ['Người kể chuyện', 'Gióng cất tiếng nói', ['dlg.giong.silent.n1', 'dlg.giong.speaks.n1', 'dlg.giong.rice.n1']],
  ['Người kể chuyện', 'Gióng vươn vai', ['dlg.giong.grown.n1']],
  ['Gióng', 'Đi cùng bạn, giọng khỏe', ['dlg.giong.grown.n2.c1', 'giong.raid.ahead', 'giong.seen.horse']],
  ['Người kể chuyện', 'Gióng bay về trời, chậm và lặng', all('dlg.giong.farewell', 'turn up cloud')],
  ['Chàng Liêu', 'Đêm trước giấc mơ, hơi buồn', ['lang.dream.tired', 'lang.dream.sleep']],
  ['Ông tiên', 'Trong giấc mơ, nhẹ và ấm', all('lang.dream', 'come riddle.ask riddle.help tired.fish tired.meat tired.gold rice rice.why shapes.ask shapes.miss shapes.help inside parents')],
  ['Chàng Liêu', 'Sáng hôm sau, ngạc nhiên', all('lang.dream.morning', 's1 s2 s3')],
  ['Chàng Liêu', 'Chiếc bánh đầu tiên bị bung', ['dlg.lang.first.n1', ...all('lang.first', 'drop boil burst take why.ask rice leaf string found end')]],
  ['Vua Hùng', 'Trên đồi, vua hỏi về mâm bánh', all('lang.king', 'all what child rice.ask wrap.ask pot.ask cut.ask')],
  ['Chàng Liêu', 'Thưa với vua cha', all('lang.king', 'give tell.rice tell.mother tell.dream')],
  ['Vua Hùng', 'Vua nếm bánh và hiểu ra', all('lang.king', 'taste good.0 good.1 good.2')],
  ['Người kể chuyện', 'Cả sân chờ vua nói', ['lang.choice.silent']],
  ['Vua Hùng', 'Vua chọn người nối ngôi', all('lang.choice', 's1 s2 brothers')],
  ['Chàng Liêu', 'Nghẹn ngào', all('lang.choice', 'lieu end gift.ask')],
  ['Bà', 'Cháu về nhà, bà mong', ['dlg.lang.back.n1', 'dlg.lang.back.n2', 'dlg.lang.tet.n1']],
  ['Bà', 'Gói bánh với cháu', all('tet.goi', 'start pull ties word.rice word.bean word.meat')],
  ['Bà', 'Đêm canh nồi bánh', ['tet.day.night', ...all('tet.noi', 'start fire star sleep morning open taste')]],
  ['Bà', 'Sáng Tết, cả làng sang chơi', ['tet.day.morning', 'tet.day.evening', 'tet.day.cut', 'tet.day.more', 'tet.cat.open', 'tet.cat.ask.24', 'tet.story.year', 'tet.story.learn', 'tet.story.both']],
  ['Chàng Liêu', 'Làm bánh cùng em', ['lang.goi.start', 'lang.noi.start', 'lang.noi.fire', 'lang.noi.sleep', 'lang.sleep.morning', 'dlg.lang.pound.n1', 'lang.pound.start', 'lang.pound.smooth', 'lang.pound.end', 'lang.carry.0', 'lang.carry.1', 'lang.carry.2']],
  ['Bà', 'Trang cuối của truyện', ['story.end.giong.top', 'story.end.giong.line', 'story.end.year', 'story.end.lang-lieu.line', 'story.end.bamboo']],
  ['Cụ già làng', 'Năm người tài chờ cháu', ['dlg.elder.trials.wait.n1', 'dlg.elder.trials.wait.grow', 'dlg.elder.trials.done.n1']],
  ['Thầy giáo', 'Ở chỗ chiếu, hiền', ['dlg.teacher.trial.come', 'scholar.ten', 'dlg.teacher.trial.done.n1']],
];
export function recordLines() {
  const vi = JSON.parse(readFileSync(new URL('../i18n/vi.json', import.meta.url), 'utf8'));
  return GROUPS.flatMap(([who, moment, keys]) => keys.map((key) => ({ key, who, moment, text: vi[`${key}.say`] ?? vi[key] ?? null })));
}
export const FILE = new URL('../docs/reference/record-lines.js', import.meta.url);
export const fileText = () => `// Made by tools/record-lines.mjs from i18n/vi.json.\nwindow.RECORD_LINES = ${JSON.stringify(recordLines(), null, 1)};\n`;
if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(FILE, fileText());
  const l = recordLines();
  console.log(l.length, 'lines; no text:', l.filter((x) => !x.text).map((x) => x.key), 'two times:', l.filter((x, i) => l.findIndex((y) => y.key === x.key) !== i).map((x) => x.key), 'bad:', l.filter((x) => x.text && /[{\d]|\[\[/.test(x.text)).map((x) => x.key));
}
