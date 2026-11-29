// RUBIX Launcher 1.3.1
'use strict';
// Цвет темы для основного процесса (окно загрузки). Таблица оттенков совпадает с THEME_DEFS в src/renderer.js.
const HUES = {
  ruby: 350, coral: 8, sunset: 20, amber: 32, gold: 46, lime: 88, emerald: 148, mint: 166,
  cyan: 186, sky: 200, ocean: 214, indigo: 238, violet: 266, orchid: 292, fuchsia: 312, rose: 328,
};
const LEGACY = { red: 'ruby', orange: 'sunset', green: 'emerald', teal: 'mint', blue: 'ocean', purple: 'violet', pink: 'rose' };

function hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}
function rgbToHue([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return 0;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}
const toHex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

// theme — id схемы («ruby», «ocean» …), старый id («red») или свой цвет «#aabbcc»
function accentFor(theme) {
  if (typeof theme === 'string' && /^#[0-9a-f]{6}$/i.test(theme)) {
    const rgb = [1, 3, 5].map((i) => parseInt(theme.slice(i, i + 2), 16));
    return { hex: theme.toLowerCase(), hue: rgbToHue(rgb) };
  }
  const id = LEGACY[theme] || theme;
  const hue = HUES[id] !== undefined ? HUES[id] : HUES.ruby;
  if (id === 'ruby' || HUES[id] === undefined) return { hex: '#ff2147', hue: 349 };
  const bright = hue > 45 && hue < 195, sat = hue > 80 && hue < 200 ? 80 : 100;
  return { hex: toHex(hslToRgb(hue, sat, 56 - (bright ? 4 : 0))), hue };
}

module.exports = { accentFor, HUES };
