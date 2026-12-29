// How the numbers look on the screen (#217): "1,5" and "6 : 2" (comma), or "1.5" and "6 ÷ 2" (point), as in the school
// of the child. The parent chooses (profile.settings.numbers); the first value follows the region of the device, and
// not the language of the game. The voice always reads the numbers in the language of the line.
export const NUMBER_STYLES = Object.freeze(['comma', 'point']);

// locale: the locale of the device ("vi-US"). points: the regions with a decimal point (data/config/game.json).
export function styleOfRegion(locale, points) {
  let region = null;
  try {
    const l = new Intl.Locale(locale || 'vi');
    region = l.region ?? l.maximize().region ?? null;
  } catch {
    region = null; // a locale that is no locale
  }
  return points.includes(region) ? 'point' : 'comma';
}
export const numberStyle = (setting, locale, points) => (NUMBER_STYLES.includes(setting) ? setting : styleOfRegion(locale, points));
