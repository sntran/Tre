// The sign of the child (#247): what the finger scratched on the green skin of a fruit. It is a picture of lines only, free,
// and nobody judges it. The save keeps it as rows of hex figures, and each picture of it in the game comes from here.
// Pure, no DOM.
export const SIGN = Object.freeze({ w: 48, h: 21 });
const ROW = SIGN.w / 4; // hex figures in one row
export const SIGN_LENGTH = ROW * SIGN.h;
export const emptySign = () => '0'.repeat(SIGN_LENGTH);
export const isSign = (s) => typeof s === 'string' && s.length === SIGN_LENGTH && /^[0-9a-f]*$/.test(s);
export const signOf = (profile) => (isSign(profile?.mai?.sign) ? profile.mai.sign : '');
export const isBlank = (s) => !/[1-9a-f]/.test(s ?? '');
export const rowOf = (s, y) => s.slice(y * ROW, (y + 1) * ROW);

const PEN = 2; // points: a fingernail is as wide
function point(s, x, y) {
  if (x < 0 || y < 0 || x >= SIGN.w || y >= SIGN.h) return s;
  const i = y * ROW + (x >> 2);
  const v = (parseInt(s[i], 16) | (8 >> (x & 3))).toString(16);
  return v === s[i] ? s : s.slice(0, i) + v + s.slice(i + 1);
}
// The sign with one mark more: x from the left, y from the top.
export function scratch(s, x, y) {
  let out = s;
  for (let i = 0; i < PEN * PEN; i++) out = point(out, x + (i % PEN), y + Math.floor(i / PEN));
  return out;
}
// The line of a finger from one point to the next one. The points can have a fraction.
export function scratchLine(s, [x0, y0], [x1, y1]) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  let out = s;
  for (let i = 0; i <= n; i++) out = scratch(out, Math.floor(x0 + ((x1 - x0) * i) / n), Math.floor(y0 + ((y1 - y0) * i) / n));
  return out;
}
// The marks as bars: [row, from, to] with to after the last point. One row or the whole sign.
export function runsOf(hex) {
  const out = [];
  for (let y = 0; y * ROW < hex.length; y++) {
    const bits = [...rowOf(hex, y)].map((c) => parseInt(c, 16).toString(2).padStart(4, '0')).join('');
    for (const m of bits.matchAll(/1+/g)) out.push([y, m.index, m.index + m[0].length]);
  }
  return out;
}
// The small star of An Tiêm, for a child who wants no sign of its own.
export function starSign() {
  const [cx, cy] = [SIGN.w / 2, SIGN.h / 2];
  let s = emptySign();
  for (const a of [0, 1, 2, 3]) { const [dx, dy] = [Math.cos((a * Math.PI) / 4) * 7, Math.sin((a * Math.PI) / 4) * 7]; s = scratchLine(s, [cx - dx, cy - dy], [cx + dx, cy + dy]); }
  return s;
}
