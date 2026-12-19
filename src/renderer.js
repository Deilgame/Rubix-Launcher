// RUBIX Launcher 1.4.1
'use strict';
const api = window.rubix;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ───────────── Иконки ─────────────
const ICONS = {
  home: ['fill', 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  shirt: ['fill', 'M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z'],
  search: ['stroke', 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3'],
  gear: ['fill', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'],
  info: ['fill', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 5h2v2h-2zm0 4h2v6h-2z'],
  chevron: ['stroke', 'm6 9 6 6 6-6'],
  terminal: ['stroke', 'm4 17 6-6-6-6M12 19h8'],
  copy: ['stroke', 'M8 8h12v12H8zM4 16V4h12'],
  upload: ['stroke', 'M12 16V4m0 0 4 4m-4-4L8 8M4 20h16'],
  play: ['fill', 'M6 3.5v17a1 1 0 0 0 1.5.86l14-8.5a1 1 0 0 0 0-1.72l-14-8.5A1 1 0 0 0 6 3.5z'],
  stop: ['fill', 'M6 6h12v12H6z'],
  puzzle: ['fill', 'M4 8h4.2a2.8 2.8 0 1 1 5.6 0H18v4.2a2.8 2.8 0 1 1 0 5.6V22H4z'],
  brush: ['fill', 'M20.7 3.3a1 1 0 0 0-1.4 0L10 12.6l1.4 1.4 9.3-9.3a1 1 0 0 0 0-1.4zM8.6 14a3.4 3.4 0 0 0-3.4 3.4c0 1.3-.7 2.2-2.2 2.6 3.6 1.4 8.8.2 8.8-3.6A3.4 3.4 0 0 0 8.6 14z'],
  cube: ['fill', 'M12 2 3 7v10l9 5 9-5V7zM12 4.3l6.4 3.5L12 11.3 5.6 7.8zM5 9.5l6 3.3v6.6l-6-3.3zm14 0v6.6l-6 3.3v-6.6z'],
  map: ['fill', 'M9 3 3 5.2v15.6L9 18.6l6 2.4 6-2.2V3.2L15 5.4zm1 2.6 4 1.6v11.2l-4-1.6z'],
  pack: ['fill', 'M12 2 3 6.5v11L12 22l9-4.5v-11zm0 2.2 5.9 2.9L12 10 6.1 7.1zM5 8.8l6 3v7.8l-6-3zm8 10.8v-7.8l6-3v7.8z'],
  database: ['fill', 'M12 3C7.6 3 4 4.3 4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6c0-1.7-3.6-3-8-3zm0 2c3.6 0 6 .9 6 1s-2.4 1-6 1-6-.9-6-1 2.4-1 6-1z'],
  min: ['stroke', 'M6 12h12'],
  max: ['stroke', 'M6 6h12v12H6z'],
  close: ['stroke', 'M6 6l12 12M18 6 6 18'],
  arrow: ['stroke', 'M5 12h14M13 6l6 6-6 6'],
  download: ['stroke', 'M12 3v12m0 0-5-5m5 5 5-5M4 21h16'],
  check: ['stroke', 'm5 12 5 5 9-10'],
  plus: ['stroke', 'M12 5v14M5 12h14'],
  trash: ['stroke', 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'],
  star: ['fill', 'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z'],
  starO: ['stroke', 'M12 3.4l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17.2l-5.4 3 1.1-6.1L3.2 9.8l6.1-.8z'],
  sort: ['stroke', 'M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3'],
  warn: ['stroke', 'M12 3.5 2.8 19.5h18.4zM12 10v4.5M12 17.6v.1'],
  dots: ['fill', 'M5 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z'],
  folder: ['stroke', 'M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  logout: ['stroke', 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9'],
  user: ['stroke', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'],
  coffee: ['stroke', 'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 4h-2M7 3v2M11 3v2'],
  external: ['stroke', 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
};
function icon(name) {
  const [mode, d] = ICONS[name] || ICONS.info;
  const attrs = mode === 'fill' ? 'fill="currentColor" fill-rule="evenodd"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  return `<svg class="ico" viewBox="0 0 24 24" ${attrs}><path d="${d}"/></svg>`;
}
const paintIcons = (root = document) => $$('i[data-icon]', root).forEach((el) => { el.innerHTML = icon(el.dataset.icon); el.removeAttribute('data-icon'); });

// ───────────── Цветовая тема (акцент) ─────────────

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function rgbHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l * 100];
  const sat = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, sat * 100, l * 100];
}
function hslRgb(h, s, l) {
  s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
}
const rgbHex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const THEME_DEFS = [
  { id: 'ruby', name: 'Рубин', hue: 350 }, { id: 'coral', name: 'Коралл', hue: 8 },
  { id: 'sunset', name: 'Закат', hue: 20 }, { id: 'amber', name: 'Янтарь', hue: 32 },
  { id: 'gold', name: 'Золото', hue: 46 }, { id: 'lime', name: 'Лайм', hue: 88 },
  { id: 'emerald', name: 'Изумруд', hue: 148 }, { id: 'mint', name: 'Мята', hue: 166 },
  { id: 'cyan', name: 'Бирюза', hue: 186 }, { id: 'sky', name: 'Небо', hue: 200 },
  { id: 'ocean', name: 'Океан', hue: 214 }, { id: 'indigo', name: 'Индиго', hue: 238 },
  { id: 'violet', name: 'Аметист', hue: 266 }, { id: 'orchid', name: 'Орхидея', hue: 292 },
  { id: 'fuchsia', name: 'Фуксия', hue: 312 }, { id: 'rose', name: 'Роза', hue: 328 },
];
// старые id из прежней версии настроек
const LEGACY_THEMES = { red: 'ruby', orange: 'sunset', green: 'emerald', teal: 'mint', blue: 'ocean', purple: 'violet', pink: 'rose' };
const DEFAULT_THEME_ID = 'ruby';
const THEMES = THEME_DEFS.map((t) => {
  const bright = t.hue > 45 && t.hue < 195, sat = t.hue > 80 && t.hue < 200 ? 80 : 100;
  return { ...t, c: t.id === 'ruby' ? '#ff2147' : rgbHex(hslRgb(t.hue, sat, 56 - (bright ? 4 : 0))) };
});
const isHexColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const findTheme = (id) => (isHexColor(id) ? { id: 'custom', name: 'Свой', c: id } : THEMES.find((x) => x.id === (LEGACY_THEMES[id] || id)) || THEMES[0]);
// Тёмные оттенки интерфейса — оригинальные, но с оттенком выбранного цвета
const THEME_DARKS = { '--bg': '#0c0709', '--bg-2': '#130b0e', '--bg-3': '#120a0d', '--bg-4': '#0e0709', '--panel-solid': '#1a1014', '--surface': '#1b1115', '--surface-2': '#231419', '--surface-3': '#1d1216', '--surface-4': '#26181d', '--surface-5': '#3a2a30' };
function applyTheme(id) {
  const t = findTheme(id);
  const st = document.documentElement.style;
  try { localStorage.setItem('rubix.theme', isHexColor(id) ? id : t.id); } catch (e) { /* не страшно */ }
  const vars = ['--accent', '--accent-2', '--accent-hi', '--accent-light', '--accent-rgb', '--accent-light-rgb', '--panel', '--panel-2', '--hue-rot', ...Object.keys(THEME_DARKS)];
  if (t.id === DEFAULT_THEME_ID) { vars.forEach((v) => st.removeProperty(v)); return; } // рубин — исходные значения из styles.css
  const rgb = hexRgb(t.c), [h, s, l] = rgbHsl(rgb);
  st.setProperty('--accent', t.c);
  st.setProperty('--accent-2', rgbHex(hslRgb(h, s, l - 11)));
  st.setProperty('--accent-hi', rgbHex(hslRgb(h, s, l + 5)));
  st.setProperty('--accent-light', rgbHex(hslRgb(h, 100, 80)));
  st.setProperty('--accent-rgb', rgb.join(','));
  st.setProperty('--accent-light-rgb', hslRgb(h, 100, 77).join(','));
  st.setProperty('--hue-rot', `${Math.round(h - 348)}deg`); // перекраска картинок (логотип, фон главной)
  for (const [v, hex] of Object.entries(THEME_DARKS)) { const [, ss, ll] = rgbHsl(hexRgb(hex)); st.setProperty(v, rgbHex(hslRgb(h, ss, ll))); }
  const tint = (a, alpha) => { const [, ss, ll] = rgbHsl(a); return `rgba(${hslRgb(h, ss, ll).join(',')},${alpha})`; };
  st.setProperty('--panel', tint([28, 16, 21], 0.72));
  st.setProperty('--panel-2', tint([46, 20, 28], 0.75));
}
try { applyTheme(localStorage.getItem('rubix.theme')); } catch (e) { /* без localStorage применим после загрузки настроек */ }

// ───────────── Внешний вид: шрифт, скругления, режим для слабых ПК ─────────────
const FONTS = [
  { id: 'segoe', name: 'Segoe UI', css: null },
  { id: 'verdana', name: 'Verdana', css: 'Verdana, Geneva, sans-serif' },
  { id: 'trebuchet', name: 'Trebuchet MS', css: '"Trebuchet MS", "Segoe UI", sans-serif' },
  { id: 'consolas', name: 'Consolas', css: 'Consolas, "Cascadia Mono", monospace' },
];
const RADII = [{ id: 'sharp', name: 'Острые', k: 0.35 }, { id: 'normal', name: 'Обычные', k: 1 }, { id: 'round', name: 'Круглые', k: 1.7 }];
// Свой фон лаунчера: картинка лежит в папке данных, в окно приходит как data-URL
function applyBgLook() {
  const s = S.settings || {}, st = document.documentElement.style;
  st.setProperty('--bg-dim', String((s.bgDim == null ? 55 : s.bgDim) / 100));
  st.setProperty('--bg-blur', (s.bgBlur || 0) + 'px');
}
function applyBg(url) {
  const root = document.documentElement;
  let el = document.getElementById('appBg');
  if (!url) { if (el) el.remove(); root.classList.remove('has-bg'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'appBg'; document.body.prepend(el); }
  el.style.backgroundImage = /^(linear|radial)-gradient\(/.test(url) ? url : 'url("' + url + '")';
  root.classList.add('has-bg');
  applyBgLook();
}
// ───────────── Зимний режим (1.4.0): зимний фон и снег ─────────────
const WINTER_FALLBACK = 'linear-gradient(180deg,color-mix(in srgb,var(--accent) 22%,var(--bg-2)) 0%,var(--bg-3) 55%,var(--bg-4) 100%)'; // цвета берутся из выбранной темы
let bgSeq = 0;
// Что стоит на фоне (1.4.1): включённый зимний фон главнее своего, выключили зимний режим - вернулся свой, иначе стандартный
async function syncBg() {
  const s = S.settings || {}, seq = ++bgSeq;
  document.documentElement.classList.toggle('winter', !!s.winter);
  let url = null;
  if (s.winter && s.winterBg !== false) url = (await api.invoke('bg:winter').catch(() => null)) || WINTER_FALLBACK;
  else if (s.bgImage) url = await api.invoke('bg:get').catch(() => null);
  if (seq === bgSeq) applyBg(url);
}
const Snow = (() => {
  let cv = null, cx = null, W = 0, H = 0, F = [], raf = 0, lt = 0, mx = 0.5, dot = null, cr = null, wired = false;
  const reduce = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const mk = (f) => { const c = document.createElement('canvas'); c.width = c.height = 64; f(c.getContext('2d')); return c; };
  const nf = (y) => { const z = Math.pow(Math.random(), 1.7); return { x: Math.random() * W, y, z, r: 1 + z * 3.4, v: 0.4 + z * 1.3, a: 0.35 + z * 0.6, p: Math.random() * 6.28, s: 0.01 + Math.random() * 0.02, w: 0.3 + Math.random() * 0.6, c: z > 0.75 && Math.random() < 0.4, q: Math.random() * 6.28, qs: (Math.random() - 0.5) * 0.03 }; };
  function sprites() {
    if (dot) return;
    dot = mk((x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.4, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    cr = mk((x) => { x.translate(32, 32); x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -27); x.moveTo(0, -14); x.lineTo(7, -22); x.moveTo(0, -14); x.lineTo(-7, -22); x.stroke(); } });
  }
  function draw(t, dt) {
    if (!cx) return;
    cx.clearRect(0, 0, W, H);
    const wind = Math.sin(t / 4000) * 0.5 + (mx - 0.5) * 0.8;
    for (const f of F) {
      if (dt) {
        f.p += f.s * dt; f.y += f.v * dt; f.x += (Math.sin(f.p) * f.w + wind * (0.3 + f.z)) * dt; f.q += f.qs * dt;
        if (f.y > H + 12) { f.y = -12; f.x = Math.random() * W; }
        if (f.x > W + 12) f.x = -12; else if (f.x < -12) f.x = W + 12;
      }
      cx.globalAlpha = f.a;
      if (f.c) { const s = f.r * 5; cx.save(); cx.translate(f.x, f.y); cx.rotate(f.q); cx.drawImage(cr, -s / 2, -s / 2, s, s); cx.restore(); }
      else { const s = f.r * 2.6; cx.drawImage(dot, f.x - s / 2, f.y - s / 2, s, s); }
    }
  }
  function loop(t) { const dt = Math.min(3, (t - lt) / 16.67 || 1); lt = t; draw(t, dt); raf = requestAnimationFrame(loop); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function start() { stop(); if (!cv) return; if (reduce()) { draw(0, 0); return; } lt = performance.now(); raf = requestAnimationFrame(loop); }
  function resize() {
    if (!cv) return;
    const d = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.max(50, Math.min(200, Math.round(W * H / 9000)));
    while (F.length < n) F.push(nf(Math.random() * H));
    F.length = n;
    if (!raf) draw(0, 0);
  }
  function wire() {
    if (wired) return; wired = true;
    addEventListener('resize', resize);
    addEventListener('mousemove', (e) => { mx = e.clientX / (W || 1); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  }
  // Снег идёт, если включены зимний режим и снег, а режим для слабых ПК выключен
  function sync() {
    const s = S.settings || {};
    const want = !!s.winter && s.snow !== false && !s.lowEnd;
    if (want && !cv) {
      sprites(); wire();
      cv = document.createElement('canvas'); cv.id = 'snowCv'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv); cx = cv.getContext('2d'); resize(); start();
    } else if (!want && cv) { stop(); cv.remove(); cv = null; cx = null; F = []; }
  }
  return { sync };
})();
function renderSnowBtn() {
  const box = document.getElementById('snowBtnBox');
  if (!box) return;
  const s = S.settings || {};
  if (!s.winter) { box.innerHTML = ''; return; }
  const on = s.snow !== false;
  box.innerHTML = `<button class="snow-btn ${on ? 'on' : ''}" id="snowBtn" aria-pressed="${on}" title="${on ? 'Выключить снег' : 'Включить снег'}">❄</button>`;
  document.getElementById('snowBtn').onclick = () => toggleSnow();
}
function toggleSnow() {
  const on = S.settings.snow === false;
  save({ snow: on });
  Snow.sync(); renderSnowBtn();
  toast(on ? (S.settings.lowEnd ? 'Снег включён, но режим для слабых ПК его не показывает' : 'Снег включён') : 'Снег выключен', 'ok', 2200);
  const pg = document.getElementById('page-settings');
  if (pg && pg.classList.contains('active')) renderSettings();
}
function applyLook({ font, radius, lowEnd } = {}) {
  const st = document.documentElement.style;
  const f = FONTS.find((x) => x.id === font) || FONTS[0], r = RADII.find((x) => x.id === radius) || RADII[1];
  if (f.css) st.setProperty('--font', f.css); else st.removeProperty('--font');
  if (r.k === 1) st.removeProperty('--rk'); else st.setProperty('--rk', String(r.k));
  document.documentElement.classList.toggle('lowend', !!lowEnd);
  try { localStorage.setItem('rubix.look', JSON.stringify({ font, radius, lowEnd })); } catch (e) { /* не страшно */ }
}
try { applyLook(JSON.parse(localStorage.getItem('rubix.look') || '{}')); } catch (e) { /* применим после загрузки настроек */ }
// Окно первого запуска: шрифт, скругления, цвет и режим для слабых ПК
async function showSetup() {
  const sys = S.sys || (await api.invoke('sys:info').catch(() => null)) || {};
  const gb = sys.totalMemMB ? Math.round(sys.totalMemMB / 1024) : 0;
  const weak = !!gb && gb <= 4;
  const cur = { font: S.settings.font || 'segoe', radius: S.settings.radius || 'normal', theme: findTheme(S.settings.theme).id, lowEnd: S.settings.lowEnd || weak };
  const preview = () => { applyLook(cur); applyTheme(cur.theme); };
  openOverlay((ov, close) => {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    const chips = (items, key) => items.map((x) => `<button class="chip ${cur[key] === x.id ? 'on' : ''}" data-k="${key}" data-id="${x.id}" ${x.css ? `style="font-family:${x.css.replace(/"/g, "'")}"` : ''}>${x.name}</button>`).join('');
    bg.innerHTML = `<div class="modal setup-modal"><h3>Добро пожаловать в RUBIX</h3>
      <p>Настрой внешний вид. Всё это можно поменять потом в Настройки → Оформление.</p>
      <div class="su-row"><h4>Шрифт</h4><div class="chips">${chips(FONTS, 'font')}</div></div>
      <div class="su-row"><h4>Скругления</h4><div class="chips">${chips(RADII, 'radius')}</div></div>
      <div class="su-row"><h4>Цвет</h4><div class="swatches">${THEMES.map((t) => `<button class="swatch ${cur.theme === t.id ? 'on' : ''}" data-theme="${t.id}" title="${t.name}" aria-label="${t.name}" style="--c:${t.c}"></button>`).join('')}</div></div>
      <div class="su-row su-low"><div><h4>Режим для слабых ПК</h4><p>Отключает анимации, размытие и тени, чтобы лаунчер работал плавнее.${weak ? ` <span class="rec">У тебя ${gb} ГБ памяти, так что рекомендуем включить.</span>` : ''}</p></div><button class="toggle ${cur.lowEnd ? 'on' : ''}" id="suLow" role="switch" aria-checked="${cur.lowEnd}"></button></div>
      <div class="foot"><button class="btn primary" id="suDone">Готово</button></div></div>`;
    ov.appendChild(bg);
    preview();
    bg.addEventListener('click', (e) => {
      const c = e.target.closest('.chip[data-k]'), sw = e.target.closest('.swatch');
      if (c) { cur[c.dataset.k] = c.dataset.id; $$(`.chip[data-k=${c.dataset.k}]`, bg).forEach((x) => x.classList.toggle('on', x === c)); preview(); }
      else if (sw) { cur.theme = sw.dataset.theme; $$('.swatch', bg).forEach((x) => x.classList.toggle('on', x === sw)); preview(); }
    });
    $('#suLow', bg).onclick = (e) => { cur.lowEnd = !cur.lowEnd; e.currentTarget.classList.toggle('on', cur.lowEnd); e.currentTarget.setAttribute('aria-checked', cur.lowEnd); preview(); };
    $('#suDone', bg).onclick = () => { save({ font: cur.font, radius: cur.radius, theme: cur.theme, lowEnd: cur.lowEnd, setupDone: true }); close(); };
  });
}

// ───────────── Состояние ─────────────
const S = {
  settings: null,
  versions: [],
  latest: null,
  instances: [],
  skins: [],
  selection: { kind: 'vanilla', mc: null },
  running: false,
  page: 'home',
  search: { type: 'mod', query: '', mc: null, loader: 'fabric', sort: 'relevance', source: 'modrinth', page: 0, hits: [], total: 0, loading: false, installed: new Set(), onDisk: new Set(), category: null },
  setTab: 'general',
  loaders: null, // { fabric:[mc], quilt:[mc], forge:[mc], neoforge:[mc] }
  sys: { totalMemMB: 16384, gpus: [] },
};
const LOADER_LIST = [['vanilla', 'Vanilla'], ['fabric', 'Fabric'], ['quilt', 'Quilt'], ['forge', 'Forge'], ['neoforge', 'NeoForge'], ['optifine', 'OptiFine']];
const LOADER_NAME = Object.fromEntries(LOADER_LIST);
const isLoader = (k) => k === 'fabric' || k === 'quilt' || k === 'forge' || k === 'neoforge' || k === 'optifine';
const isModLoader = (k) => k === 'fabric' || k === 'quilt' || k === 'forge' || k === 'neoforge'; // под OptiFine-ядро Forge/Fabric-моды не ставятся
const FORGEOF = 'forgeof'; // вкладка выбора версий: Forge + OptiFine в одной сборке
const loaderSupports = (loader, mc) => loader === FORGEOF ? loaderSupports('forge', mc) && loaderSupports('optifine', mc) : loader === 'vanilla' || !S.loaders || !S.loaders[loader] || !S.loaders[loader].length || S.loaders[loader].includes(mc);
const TYPES = [
  { id: 'mod', label: 'Моды', icon: 'puzzle' },
  { id: 'resourcepack', label: 'Ресурс-паки', icon: 'brush' },
  { id: 'shader', label: 'Шейдеры', icon: 'cube' },
  { id: 'map', label: 'Карты', icon: 'map' },
  { id: 'datapack', label: 'Датапаки', icon: 'database' },
  { id: 'modpack', label: 'Сборки', icon: 'pack' },
  { id: 'optifine', label: 'OptiFine', icon: 'gear' },
];
// Источники проектов: какие доступны для каждого типа
const SOURCE_LABEL = { modrinth: 'Modrinth', curseforge: 'CurseForge', inside: 'Minecraft Inside', optifine: 'OptiFine' };
function sourcesFor(type, hasCF) {
  if (type === 'optifine') return ['optifine'];
  const out = [];
  if (type !== 'map') out.push('modrinth');
  if (hasCF) out.push('curseforge');
  if (type !== 'datapack') out.push('inside');
  return out;
}

// ───────────── Утилиты UI ─────────────
function toast(msg, kind = 'ok', ms = 4500) {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), ms);
}
const fmtNum = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' млн' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + ' тыс.' : String(n));
const fmtDate = (s) => new Date(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const fmtB = (n) => (n >= 1073741824 ? (n / 1073741824).toFixed(2) + ' ГБ' : n >= 1048576 ? (n / 1048576).toFixed(1) + ' МБ' : n >= 1024 ? Math.round(n / 1024) + ' КБ' : Math.max(0, Math.round(n)) + ' Б');
const fmtEta = (s) => (s == null ? '' : s >= 3600 ? `${Math.floor(s / 3600)} ч ${Math.floor((s % 3600) / 60)} мин` : s >= 60 ? `${Math.floor(s / 60)} мин ${s % 60} с` : `${s} с`);
const save = (patch) => { Object.assign(S.settings, patch); return api.invoke('settings:set', patch); };

// Ошибка от main: если не хватило места на диске, показываем окно с выходом на очистку, иначе обычный тост
function failToast(r, ms = 9000) {
  if (!r || !r.noSpace) return toast(r.error, 'error', ms);
  modal({ title: 'Не хватает места на диске', text: `${r.error} Освободите место и повторите. Давно не запускавшиеся версии можно удалить прямо из списка.`, ok: 'Что можно удалить', cancel: 'Закрыть' })
    .then((v) => { if (v === '__ok') goCleanup(); });
}
async function goCleanup() {
  homeTab = 'installed';
  S.sizesAt = 0;
  if (S.page !== 'home') go('home'); else { await refreshInstalled(); }
  for (let i = 0; i < 50 && !(S.sizes && !S.sizesBusy && $('.ver-head') && S.sizesAt); i++) await new Promise((r) => setTimeout(r, 100));
  if (!cleanupCandidates().length) return toast('Давно не запускавшихся версий нет. Освободите место на диске или удалите что-то из списка вручную.', 'warn', 7000);
  cleanupMenu($('.ver-head'));
}

function openOverlay(build) {
  const ov = $('#overlay');
  ov.innerHTML = '';
  ov.classList.add('on');
  const close = () => { ov.classList.remove('on'); ov.innerHTML = ''; };
  build(ov, close);
  return close;
}
function menuAt(anchor, html, { align = 'left', up = false, cls = '', width = 0 } = {}) {
  return new Promise((resolve) => {
    openOverlay((ov, close) => {
      const r = anchor.getBoundingClientRect();
      const m = document.createElement('div');
      m.className = 'menu ' + cls;
      m.innerHTML = html;
      if (width) m.style.minWidth = width + 'px';
      ov.appendChild(m);
      paintIcons(m);
      const mw = m.offsetWidth, mh = m.offsetHeight;
      let left = align === 'right' ? r.right - mw : r.left;
      left = Math.max(8, Math.min(left, innerWidth - mw - 8));
      let top = up ? r.top - mh - 8 : r.bottom + 8;
      top = Math.max(8, Math.min(top, innerHeight - mh - 8));
      Object.assign(m.style, { left: left + 'px', top: top + 'px' });
      ov.onmousedown = (e) => { if (e.target === ov) { close(); resolve(null); } };
      m.addEventListener('click', (e) => {
        const it = e.target.closest('[data-v]');
        if (it) { close(); resolve(it.dataset.v); }
      });
      m._close = () => { close(); resolve(null); };
    });
  });
}
function modal({ title, text = '', items = null, ok = null, cancel = 'Отмена', extra = null }) {
  return new Promise((resolve) => {
    openOverlay((ov, close) => {
      const bg = document.createElement('div');
      bg.className = 'modal-bg';
      bg.innerHTML = `<div class="modal"><h3>${esc(title)}</h3><p>${esc(text)}</p>
        ${items ? `<div class="list">${items.map((i) => `<button class="btn" data-v="${esc(i)}">${icon('folder')}${esc(i)}</button>`).join('')}</div>` : ''}
        <div class="foot"><button class="btn" data-v="">${esc(cancel)}</button>${extra ? `<button class="btn danger" data-v="${esc(extra.value)}">${esc(extra.label)}</button>` : ''}${ok ? `<button class="btn primary" data-v="__ok">${esc(ok)}</button>` : ''}</div></div>`;
      ov.appendChild(bg);
      bg.addEventListener('click', (e) => {
        const b = e.target.closest('[data-v]');
        if (b) { close(); resolve(b.dataset.v || null); }
        else if (e.target === bg) { close(); resolve(null); }
      });
    });
  });
}

// ───────────── Скин → canvas (вид спереди) ─────────────
function drawSkin(canvas, img, slim = false, scale = 8) {
  canvas.width = 16 * scale;
  canvas.height = 32 * scale;
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.scale(scale, scale);
  const legacy = img.height === 32;
  const aw = slim ? 3 : 4;
  const blit = (sx, sy, sw, sh, dx, dy, mirror = false) => {
    c.save();
    if (mirror) { c.translate(dx + sw, dy); c.scale(-1, 1); c.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh); }
    else c.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh);
    c.restore();
  };
  // базовый слой
  blit(8, 8, 8, 8, 4, 0);
  blit(20, 20, 8, 12, 4, 8);
  blit(44, 20, aw, 12, slim ? 1 : 0, 8);
  blit(4, 20, 4, 12, 4, 20);
  if (legacy) { blit(44, 20, aw, 12, 12, 8, true); blit(4, 20, 4, 12, 8, 20, true); }
  else { blit(36, 52, aw, 12, 12, 8); blit(20, 52, 4, 12, 8, 20); }
  // внешний слой
  blit(40, 8, 8, 8, 4, 0);
  if (!legacy) {
    blit(20, 36, 8, 12, 4, 8);
    blit(44, 36, aw, 12, slim ? 1 : 0, 8);
    blit(52, 52, aw, 12, 12, 8);
    blit(4, 36, 4, 12, 4, 20);
    blit(4, 52, 4, 12, 8, 20);
  }
}
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// ───────────── Выбор версии ─────────────
function selLabel() {
  const s = S.selection;
  if (s.kind === 'instance') {
    const inst = S.instances.find((i) => i.id === s.id);
    return inst ? inst.name : 'Сборка';
  }
  return s.mc ? `${s.mc}${isLoader(s.kind) ? ' · ' + LOADER_NAME[s.kind] : ''}` : '—';
}
function selMc() {
  const s = S.selection;
  if (s.kind === 'instance') return (S.instances.find((i) => i.id === s.id) || {}).mc || null;
  return s.mc;
}
// «1.21.1 · Fabric», «1.21.1 · Vanilla», «Сборка · Fabric · 1.21.1»
function selFull() {
  const k = S.selection.kind;
  if (k === 'instance') {
    const inst = S.instances.find((i) => i.id === S.selection.id) || {};
    return [selLabel(), LOADER_NAME[inst.loader] || (inst.loader ? inst.loader[0].toUpperCase() + inst.loader.slice(1) : 'Vanilla'), inst.mc].filter(Boolean).join(' · ');
  }
  return selMc() ? `${selMc()} · ${isLoader(k) ? LOADER_NAME[k] : 'Vanilla'}` : '—';
}
function updateVerCard() {
  const k = S.selection.kind;
  $('#verLabel').textContent = k === 'instance' ? selLabel() : selMc() || '—';
  $('#verKind').textContent = 'Версия' + (isLoader(k) ? ' · ' + LOADER_NAME[k] : k === 'instance' ? ' · сборка' : '');
  const hv = $('#homeVerLabel');
  if (hv) hv.textContent = selFull();
}
async function setSelection(sel) {
  S.selection = sel;
  await save({ selection: sel });
  updateVerCard();
  if (S.page === 'home') { if ($('#verPane')) syncHomeSel(); else renderHome(); }
  if (S.page === 'content') renderContent();
}
// ───────────── Плавные переключатели (.seg) ─────────────
// Подсветка выбранной кнопки — отдельный элемент, который скользит к новой кнопке.
function placePill(seg, animate) {
  const pill = seg.querySelector(':scope > .seg-pill');
  const on = seg.querySelector(':scope > button.on');
  if (!pill) return;
  if (!on || !on.offsetWidth) { pill.style.opacity = '0'; return; }
  pill.style.opacity = '1';
  pill.classList.toggle('no-anim', !animate);
  pill.style.width = on.offsetWidth + 'px';
  pill.style.transform = `translateX(${on.offsetLeft}px)`;
  if (!animate) { void pill.offsetWidth; pill.classList.remove('no-anim'); }
}
function initSeg(seg) {
  if (seg.querySelector(':scope > .seg-pill')) return;
  const pill = document.createElement('i');
  pill.className = 'seg-pill no-anim';
  seg.prepend(pill);
  seg.classList.add('has-pill');
  placePill(seg, false);
  requestAnimationFrame(() => placePill(seg, false));
}

// ───────────── Свой выпадающий список вместо системного <select> ─────────────
// Системный список рисуется Windows (синяя подсветка), перекрасить его нельзя.
function upgradeSelect(sel) {
  if (sel.dataset.dd) return;
  sel.dataset.dd = '1';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = sel.className + ' dd';
  const sync = () => {
    const o = sel.options[sel.selectedIndex];
    btn.innerHTML = `<span>${esc(o ? o.textContent : '')}</span><i data-icon="chevron"></i>`;
    paintIcons(btn);
  };
  sync();
  sel.style.display = 'none';
  sel.after(btn);
  btn.onclick = async () => {
    btn.classList.add('open');
    const items = [...sel.options].map((o) => `<button class="it ${o.value === sel.value ? 'on' : ''}" data-v="${esc(o.value)}"><span>${esc(o.textContent)}</span></button>`).join('');
    const p = menuAt(btn, items, { cls: 'dd-menu', width: btn.offsetWidth });
    setTimeout(() => {
      const m = $('#overlay .dd-menu'), on = m && m.querySelector('.on');
      if (on) m.scrollTop = on.offsetTop - m.clientHeight / 2 + on.offsetHeight / 2;
    }, 0);
    const v = await p;
    btn.classList.remove('open');
    if (v != null && v !== sel.value) { sel.value = v; sync(); sel.dispatchEvent(new Event('change')); }
  };
}
new MutationObserver((muts) => {
  for (const m of muts) {
    if (m.type === 'attributes') {
      const t = m.target, seg = t.parentElement;
      if (t.tagName === 'BUTTON' && seg && seg.classList.contains('seg')) placePill(seg, true);
    } else {
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.matches('.seg')) initSeg(n);
        if (n.matches('select.field')) upgradeSelect(n);
        n.querySelectorAll('.seg').forEach(initSeg);
        n.querySelectorAll('select.field').forEach(upgradeSelect);
      }
    }
  }
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });

async function openVersionPicker(anchor, up = true) {
  let snaps = false, loader = isLoader(S.selection.kind) ? S.selection.kind : 'vanilla', q = '';
  const listHtml = () => {
    const list = S.versions.filter((v) => (snaps ? v.type === 'snapshot' : v.type === 'release') && v.id.toLowerCase().includes(q) && loaderSupports(loader, v.id)).slice(0, 80);
    return `
      ${!q && S.instances.length ? `<div class="hd">Сборки</div>${S.instances.map((i) => `<button class="it ${S.selection.kind === 'instance' && S.selection.id === i.id ? 'on' : ''}" data-v="i:${esc(i.id)}">${icon('pack')}<span>${esc(i.name)}<br><small style="color:var(--muted)">${esc(i.mc)} · ${esc(i.loader)}</small></span><i class="grow"></i><span class="it-info" data-info="${esc(i.id)}" title="Описание сборки" role="button">${icon('info')}</span></button>`).join('')}<div class="sep"></div><div class="hd">Версии</div>` : ''}
      ${list.map((v) => `<button class="it ${S.selection.kind !== 'instance' && S.selection.mc === v.id ? 'on' : ''}" data-v="v:${esc(v.id)}"><span>${esc(v.id)}</span></button>`).join('') || '<div class="hd">Ничего не найдено</div>'}`;
  };
  const build = () => `
      <div class="vp">
        <input class="field" id="vpq" placeholder="Найти версию…" value="${esc(q)}" />
        <div class="tools">
          <div class="seg" id="vpType"><button data-t="r" class="${!snaps ? 'on' : ''}">Релизы</button><button data-t="s" class="${snaps ? 'on' : ''}">Снапшоты</button></div>
          <div class="vp-loaders" id="vpLoader">${[[...LOADER_LIST.slice(0, 4)], [LOADER_LIST[4], LOADER_LIST[5], [FORGEOF, 'Forge+OptiFine']]].map((row) => `<div class="seg">${row.map(([id, l]) => `<button data-l="${id}" class="${loader === id ? 'on' : ''}">${l}</button>`).join('')}</div>`).join('')}</div>
        </div>
        <div class="list">${listHtml()}</div>
      </div>`;
  const wire = (m) => {
    const draw = () => { $('.list', m).innerHTML = listHtml(); paintIcons(m); };
    const mark = (seg, b) => $$('button', seg).forEach((x) => x.classList.toggle('on', x === b));
    $('#vpq', m).oninput = (e) => { q = e.target.value.toLowerCase(); draw(); };
    // ⓘ у сборки: открываем описание, не выбирая сборку
    $('.list', m).addEventListener('click', async (e) => {
      const b = e.target.closest('[data-info]');
      if (!b) return;
      e.stopPropagation(); e.preventDefault();
      const id = b.dataset.info;
      if (await showInstInfo(id, { pick: true }) === '__pick') await setSelection({ kind: 'instance', id });
    });
    $('#vpType', m).onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { snaps = b.dataset.t === 's'; mark(e.currentTarget, b); draw(); } e.stopPropagation(); };
    $('#vpLoader', m).onclick = (e) => { const b = e.target.closest('[data-l]'); if (b) {
      loader = b.dataset.l; mark(e.currentTarget, b); draw();
      // сразу применяем загрузчик к уже выбранной версии, если он её поддерживает
      const cur = S.selection;
      if (loader !== FORGEOF && cur.kind !== 'instance' && cur.mc && cur.kind !== loader && loaderSupports(loader, cur.mc)) setSelection({ kind: loader, mc: cur.mc });
    } e.stopPropagation(); };
  };
  const p = menuAt(anchor, build(), { up, align: 'left', cls: 'vp-menu' });
  setTimeout(() => { const m = $('#overlay .menu'); if (m) { wire(m); $('#vpq', m).focus(); } }, 0);
  const v = await p;
  if (!v) return;
  if (v.startsWith('i:')) await setSelection({ kind: 'instance', id: v.slice(2) });
  else if (loader === FORGEOF) await createForgeOptifine(v.slice(2));
  else await setSelection({ kind: loader, mc: v.slice(2) });
}
// Окно «О сборке»: описание, версия, загрузчик, число модов
async function showInstInfo(id, { pick = false } = {}) {
  const r = await api.invoke('instances:info', id);
  if (!r || !r.ok) { toast('Не удалось открыть сборку: ' + ((r && r.error) || ''), 'error', 5000); return null; }
  const i = r.info;
  const stat = (n, a, b, c) => (n ? `<span><b>${n}</b> ${plural(n, a, b, c)}</span>` : '');
  const stats = [stat(i.mods, 'мод', 'мода', 'модов'), stat(i.resourcepacks, 'ресурс-пак', 'ресурс-пака', 'ресурс-паков'), stat(i.shaders, 'шейдер', 'шейдера', 'шейдеров'), stat(i.worlds, 'мир', 'мира', 'миров'), fmtPlay(i.playMs) ? `<span>${esc(fmtPlay(i.playMs))}</span>` : ''].filter(Boolean).join('');
  const ldr = (LOADER_NAME[i.loader] || 'Vanilla') + (i.loaderVersion ? ' ' + i.loaderVersion : '');
  return new Promise((resolve) => {
    openOverlay((ov, close) => {
      const bg = document.createElement('div');
      bg.className = 'modal-bg';
      bg.innerHTML = `<div class="modal info-modal">
        <div class="im-head">
          <span class="im-ico">${i.icon && /^https:/.test(i.icon) ? `<img src="${esc(i.icon)}" alt="" />` : icon('pack')}</span>
          <div class="im-t"><h3>${esc(i.name)}</h3><div class="im-tags"><i class="tag">${esc(ldr)}</i><i class="tag mute">Minecraft ${esc(i.mc)}</i>${i.author ? `<i class="tag mute">${esc(i.author)}</i>` : ''}</div></div>
        </div>
        <div class="im-desc">${i.description ? esc(i.description) : '<span class="muted">У этой сборки нет описания.</span>'}</div>
        ${stats ? `<div class="im-stats">${stats}</div>` : ''}
        ${i.missing ? `<div class="im-warn">Не скачано файлов: ${i.missing}. Лаунчер докачает их перед запуском.</div>` : ''}
        <div class="foot">${i.url ? `<button class="btn" data-url="${esc(i.url)}">Страница проекта</button>` : ''}<i class="grow"></i><button class="btn" data-v="">Закрыть</button>${pick ? '<button class="btn primary" data-v="__pick">Выбрать</button>' : ''}</div></div>`;
      ov.appendChild(bg);
      paintIcons(bg);
      bg.addEventListener('click', (e) => {
        const u = e.target.closest('[data-url]');
        if (u) return api.invoke('shell:openUrl', u.dataset.url);
        const b = e.target.closest('[data-v]');
        if (b) { close(); resolve(b.dataset.v || null); }
        else if (e.target === bg) { close(); resolve(null); }
      });
    });
  });
}
// Создаёт (или выбирает уже созданную) сборку «Forge + OptiFine» для версии игры
async function createForgeOptifine(mc) {
  toast(`Готовлю Forge + OptiFine ${mc}…`, 'ok', 3000);
  S.installing = true;
  const r = await api.invoke('instances:forgeOptifine', { mc });
  S.installing = false; drawProgress(null);
  if (!r.ok) return r.cancelled ? toast('Установка отменена', 'ok', 3000) : failToast(r, 9000);
  S.instances = await api.invoke('instances:list');
  await setSelection({ kind: 'instance', id: r.instance.id });
  toast(r.existed ? 'Сборка уже создана, выбрана' : 'Forge + OptiFine готов. Forge доустановится при первом запуске', 'ok', 6000);
}

document.querySelectorAll('.seg').forEach(initSeg);

// ───────────── Навигация ─────────────
function go(page) {
  S.page = page;
  $$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.page === page));
  $$('.page').forEach((p) => p.classList.toggle('active', p.id === 'page-' + page));
  ({ home: renderHome, content: renderContent, console: renderConsole, skins: renderSkins, search: renderSearch, settings: renderSettings, about: renderAbout })[page]();
}

// ───────────── Аккаунт ─────────────
const ACC_KIND = { microsoft: 'Microsoft', elyby: 'Ely.by', offline: 'Офлайн-аккаунт' };
function renderAccount() {
  const a = S.settings.account;
  const box = $('#account');
  if (!a) {
    box.innerHTML = `<button class="login-btn" id="loginBtn">Войти</button>`;
    $('#loginBtn').onclick = openAccounts;
    return;
  }
  const ely = a.type === 'elyby';
  // у Ely.by голову рисуем из скина: у их аккаунтов другие UUID, чем у Mojang
  const avatar = a.type === 'offline'
    ? `<img id="accImg" src="../assets/avatar.png" alt="" />`
    : ely
    ? `<span class="acc-head" style="--s:40px;--skin:url('https://skinsystem.ely.by/skins/${encodeURIComponent(a.name)}.png')"><i></i></span>`
    : `<img id="accImg" src="https://mc-heads.net/avatar/${esc(a.uuid)}/64" alt="" />`;
  box.innerHTML = `<button class="account-btn" id="accBtn">${avatar}<b>${esc(a.name)}</b><i data-icon="chevron"></i></button>`;
  paintIcons(box);
  if ($('#accImg')) $('#accImg').addEventListener('error', (e) => { e.target.src = '../assets/avatar.png'; }, { once: true });
  $('#accBtn').onclick = async (e) => {
    const v = await menuAt(e.currentTarget, `<div class="it-note">${ACC_KIND[a.type] || 'Microsoft'}</div><button class="it" data-v="switch"><i data-icon="user"></i>Сменить аккаунт</button><button class="it" data-v="out"><i data-icon="logout"></i>Выйти</button>`, { align: 'right' });
    if (v === 'switch') openAccounts();
    if (v === 'out') { await api.invoke('auth:logout'); S.settings.account = null; renderAccount(); toast('Вы вышли из аккаунта', 'ok'); }
  };
}
// Выбор способа входа: лицензия Microsoft, Ely.by или просто ник (офлайн)
function chooseProvider() {
  return new Promise((resolve) => {
    openOverlay((ov, close) => {
      const bg = document.createElement('div');
      bg.className = 'modal-bg';
      bg.innerHTML = `<div class="modal"><h3>Вход в аккаунт</h3><p>Выбери, как войти.</p>
        <div class="prov-list">
          <button class="prov" data-v="microsoft"><b>Microsoft</b><span>Лицензионный аккаунт Minecraft</span></button>
          <button class="prov" data-v="elyby"><b>Ely.by</b><span>Аккаунт Ely.by со своей системой скинов</span></button>
          <button class="prov" data-v="offline"><b>Офлайн-аккаунт</b><span>Просто ник, без регистрации и интернета. Для одиночной игры и серверов без проверки лицензии</span></button>
        </div>
        <div class="foot"><button class="btn" data-v="">Отмена</button></div></div>`;
      ov.appendChild(bg);
      bg.addEventListener('click', (e) => {
        const b = e.target.closest('[data-v]');
        if (b) { close(); resolve(b.dataset.v || null); }
        else if (e.target === bg) { close(); resolve(null); }
      });
    });
  });
}
async function loginOffline() {
  return new Promise((resolve) => {
    openOverlay((ov, close) => {
      const bg = document.createElement('div');
      bg.className = 'modal-bg';
      const prev = S.settings.account && S.settings.account.type === 'offline' ? S.settings.account.name : '';
      bg.innerHTML = `<div class="modal"><h3>Офлайн-аккаунт</h3><p>Придумай ник: от 3 до 16 символов, латинские буквы, цифры и «_». Регистрироваться не нужно.</p>
        <div class="form">
          <input class="field" id="offName" placeholder="Ник" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(prev)}" />
          <div class="form-err" id="offErr"></div>
        </div>
        <p class="muted" style="font-size:12px;margin-bottom:14px">Офлайн-ник не подтверждается серверами Mojang: на серверах с проверкой лицензии (online-mode) зайти не получится, а скин и плащ будут стандартными.</p>
        <div class="foot"><span class="grow"></span><button class="btn" data-x>Отмена</button><button class="btn primary" id="offGo">Играть</button></div></div>`;
      ov.appendChild(bg);
      const name = $('#offName', bg), err = $('#offErr', bg), go = $('#offGo', bg);
      name.focus(); name.select();
      const done = (v) => { close(); resolve(v); };
      bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-x]')) done(false); });
      const submit = async () => {
        err.textContent = '';
        const v = name.value.trim();
        if (!/^[A-Za-z0-9_]{3,16}$/.test(v)) { err.textContent = 'Ник: от 3 до 16 символов, только латинские буквы, цифры и _.'; return; }
        const r = await api.invoke('auth:offline', { name: v });
        if (!r.ok) { err.textContent = r.error || 'Не удалось сохранить ник'; return; }
        S.settings.account = r.account; renderAccount(); toast('Привет, ' + r.account.name + '!', 'ok');
        done(true);
      };
      go.onclick = submit;
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
    });
  });
}
async function loginEly() {
  return new Promise((resolve) => {
    openOverlay((ov, close) => {
      const bg = document.createElement('div');
      bg.className = 'modal-bg';
      bg.innerHTML = `<div class="modal"><h3>Вход через Ely.by</h3><p>Ник или e-mail и пароль от аккаунта Ely.by.</p>
        <div class="form">
          <input class="field" id="elyUser" placeholder="Ник или e-mail" autocomplete="username" spellcheck="false" />
          <input class="field" id="elyPass" type="password" placeholder="Пароль" autocomplete="current-password" />
          <input class="field" id="elyTotp" placeholder="Код двухфакторной защиты" inputmode="numeric" autocomplete="one-time-code" style="display:none" />
          <div class="form-err" id="elyErr"></div>
        </div>
        <div class="foot"><button class="btn link" id="elyReg">Регистрация на ely.by</button><span class="grow"></span><button class="btn" data-x>Отмена</button><button class="btn primary" id="elyGo">Войти</button></div></div>`;
      ov.appendChild(bg);
      const user = $('#elyUser', bg), pass = $('#elyPass', bg), totp = $('#elyTotp', bg), err = $('#elyErr', bg), go = $('#elyGo', bg);
      user.focus();
      const done = (v) => { close(); resolve(v); };
      bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-x]')) done(false); });
      $('#elyReg', bg).onclick = () => api.invoke('shell:openUrl', 'https://account.ely.by/register');
      const submit = async () => {
        err.textContent = '';
        go.disabled = true; go.textContent = 'Вхожу…';
        const r = await api.invoke('auth:ely', { username: user.value, password: pass.value, totp: totp.style.display === 'none' ? '' : totp.value });
        go.disabled = false; go.textContent = 'Войти';
        if (r.ok) { S.settings.account = r.account; renderAccount(); toast('Привет, ' + r.account.name + '!', 'ok'); syncSkin({ force: true }); return done(true); }
        if (r.needTotp) { totp.style.display = ''; totp.focus(); }
        err.textContent = r.error || 'Не удалось войти';
      };
      go.onclick = submit;
      [user, pass, totp].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); }));
    });
  });
}
// Аватар для строки в списке аккаунтов (как в шапке: у Ely.by голова из скина, у офлайна стандартная)
function accAvatar(a) {
  if (a.type === 'offline') return `<img class="acc-ava" src="../assets/avatar.png" alt="" />`;
  if (a.type === 'elyby') return `<span class="acc-head" style="--s:36px;--skin:url('https://skinsystem.ely.by/skins/${encodeURIComponent(a.name)}.png')"><i></i></span>`;
  return `<img class="acc-ava" src="https://mc-heads.net/avatar/${esc(a.uuid)}/64" alt="" />`;
}
// «Сменить аккаунт»: сохранённые аккаунты и кнопка «Добавить». Переключение не требует нового входа.
async function openAccounts() {
  const first = await api.invoke('accounts:list');
  if (!first.list.length) return login();
  return new Promise((resolve) => {
    openOverlay((ov, close) => {
      const bg = document.createElement('div');
      bg.className = 'modal-bg';
      bg.innerHTML = `<div class="modal acc-modal"><h3>Аккаунты</h3><p>Выбери аккаунт, на который переключиться. Входить заново не придётся.</p>
        <div class="acc-list" id="accList"></div>
        <div class="foot"><button class="btn primary" id="accAdd">${icon('plus')}Добавить аккаунт</button><i class="grow"></i><button class="btn" data-x>Закрыть</button></div></div>`;
      ov.appendChild(bg);
      const list = $('#accList', bg);
      let cur = first, done = false;
      const finish = (v) => { if (done) return; done = true; close(); resolve(v); };
      const draw = () => {
        list.innerHTML = cur.list.map((a) => `<div class="acc-row ${a.id === cur.active ? 'on' : ''}" data-id="${esc(a.id)}" tabindex="0" role="button">
          ${accAvatar(a)}
          <div class="acc-t"><b>${esc(a.name)}</b><span>${ACC_KIND[a.type] || 'Microsoft'}</span></div>
          ${a.id === cur.active ? '<i class="tag">Сейчас</i>' : ''}
          <button class="acc-del" data-del title="Удалить из списка" aria-label="Удалить из списка">${icon('close')}</button>
        </div>`).join('');
        $$('.acc-ava', list).forEach((img) => img.addEventListener('error', () => { img.src = '../assets/avatar.png'; }, { once: true }));
      };
      draw();
      const pick = async (id) => {
        if (id === cur.active) return finish(true);
        const r = await api.invoke('accounts:switch', { id });
        if (!r.ok) return toast(r.error || 'Не удалось переключиться', 'error', 5000);
        S.settings.account = r.account; renderAccount();
        if ($('#setLogin, #setLogout')) renderSettings();
        toast('Аккаунт: ' + r.account.name, 'ok');
        syncSkin({ force: true });
        finish(true);
      };
      list.addEventListener('click', async (e) => {
        const row = e.target.closest('.acc-row');
        if (!row) return;
        e.stopPropagation();
        if (e.target.closest('[data-del]')) {
          const b = e.target.closest('[data-del]');
          // Microsoft и Ely.by потом придётся вводить заново, поэтому просим подтвердить вторым нажатием
          if (!b.dataset.sure) {
            b.dataset.sure = '1'; b.classList.add('sure'); b.textContent = 'Точно удалить?';
            setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.classList.remove('sure'); b.innerHTML = icon('close'); paintIcons(b); } }, 3000);
            return;
          }
          const r = await api.invoke('accounts:remove', { id: row.dataset.id });
          if (!r.ok) return toast(r.error || 'Не удалось удалить', 'error', 5000);
          S.settings.account = r.account; renderAccount();
          if ($('#setLogin, #setLogout')) renderSettings();
          cur = await api.invoke('accounts:list');
          toast('Аккаунт удалён из списка', 'ok', 2500);
          if (!cur.list.length) return finish(false);
          return draw(), paintIcons(bg);
        }
        pick(row.dataset.id);
      });
      list.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('acc-row')) pick(e.target.dataset.id); });
      $('#accAdd', bg).onclick = async () => { finish(false); await login(); if ($('#setLogin, #setLogout')) renderSettings(); };
      bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-x]')) finish(false); });
      paintIcons(bg);
    });
  });
}
async function login() {
  const kind = await chooseProvider();
  if (!kind) return false;
  if (kind === 'elyby') return loginEly();
  if (kind === 'offline') return loginOffline();
  toast('Открываю окно входа Microsoft…', 'ok', 2500);
  const r = await api.invoke('auth:login');
  if (r.ok) { S.settings.account = r.account; renderAccount(); toast('Привет, ' + r.account.name + '!', 'ok'); syncSkin({ force: true }); }
  else toast('Не удалось войти: ' + r.error, 'error', 7000);
  return r.ok;
}

// ───────────── Главная ─────────────

// ───────────── Установленные версии (вкладка на главной) ─────────────
let homeTab = null;          // 'installed' | 'latest' — null: выберется само при первом показе
let homeShowAll = false;
let homeFilter = 'all';      // all | vanilla | fabric | quilt | forge | neoforge | optifine | instance
const HOME_INSTALLED_LIMIT = 6;
const SORTS = {
  recent: 'Недавно играл',
  time: 'Больше времени в игре',
  size: 'Самые тяжёлые',
  name: 'По названию',
};
const DISK_WARN = 5 * 1073741824;   // меньше 5 ГБ свободно — предупреждаем
const DISK_CRIT = 2 * 1073741824;   // меньше 2 ГБ — предупреждаем строго
const STALE_MS = 30 * 86400000;     // «давно не запускалась»: 30 дней
let diskHidden = false;             // плашку можно скрыть до перезапуска
const plural = (n, a, b, c) => { const m = n % 100, d = n % 10; return m > 10 && m < 15 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
function fmtPlayed(ts) {
  if (!ts) return 'Ещё не запускалась';
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d <= 0) return 'Играл сегодня';
  if (d === 1) return 'Играл вчера';
  if (d < 7) return `Играл ${d} дн. назад`;
  return 'Играл ' + new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}
function fmtPlay(ms) {
  if (ms < 60000) return '';
  const h = ms / 3600000;
  return h >= 1 ? (h < 10 ? h.toFixed(1).replace(/\.0$/, '').replace('.', ',') : Math.round(h)) + ' ч в игре' : Math.round(ms / 60000) + ' мин в игре';
}
const itemKey = (it) => (it.kind === 'instance' ? 'i:' + it.id : `${it.kind}-${it.mc}`);
const catOf = (it) => (it.kind === 'instance' ? 'instance' : it.kind);
function buildInstalled(data) {
  const pins = S.settings.pins || [];
  const NEW_MS = 3 * 86400000;
  const out = (data.versions || []).map((v) => ({ kind: v.kind, mc: v.mc, title: v.mc, loader: v.kind, played: v.lastPlayed, at: v.installedAt, mods: v.mods, playMs: v.playMs }));
  for (const i of S.instances) { const d = (data.instances || {})[i.id] || {}; out.push({ kind: 'instance', id: i.id, mc: i.mc, title: i.name, loader: i.loader || 'vanilla', played: d.lastPlayed || 0, at: d.installedAt || 0, mods: d.mods || 0, playMs: d.playMs || 0 }); }
  for (const it of out) {
    it.key = itemKey(it);
    it.pinned = pins.includes(it.key);
    const t = (S.versions.find((v) => v.id === it.mc) || {}).type;
    it.badge = t === 'snapshot' ? 'Снапшот' : t === 'old_beta' || t === 'old_alpha' ? 'Ретро' : null;
    it.isNew = it.at && Date.now() - it.at < NEW_MS;
  }
  const num = (s) => String(s).split('.').map((x) => +x || 0);
  const cmp = (a, b) => { const x = num(a), y = num(b); for (let k = 0; k < 3; k++) if ((y[k] || 0) !== (x[k] || 0)) return (y[k] || 0) - (x[k] || 0); return 0; };
  return out.sort((a, b) => (b.pinned - a.pinned) || (b.played - a.played) || cmp(a.mc, b.mc));
}
const isSelItem = (it) => (it.kind === 'instance' ? S.selection.kind === 'instance' && S.selection.id === it.id : S.selection.kind === it.kind && S.selection.mc === it.mc);
const selOf = (it) => (it.kind === 'instance' ? { kind: 'instance', id: it.id } : { kind: it.kind, mc: it.mc });
const sizeText = (key) => (S.sizes && S.sizes[key] != null ? fmtB(S.sizes[key]) : '…');
function instFilterHtml(all) {
  const cats = {};
  all.forEach((it) => { cats[catOf(it)] = (cats[catOf(it)] || 0) + 1; });
  const order = ['vanilla', 'fabric', 'quilt', 'forge', 'neoforge', 'optifine', 'instance'].filter((c) => cats[c]);
  const filters = order.length < 2 ? '' : `<div class="inst-filter">${[['all', 'Все', all.length], ...order.map((c) => [c, c === 'instance' ? 'Сборки' : LOADER_NAME[c], cats[c]])].map(([id, l, n]) => `<button data-f="${id}" class="${homeFilter === id ? 'on' : ''}">${l}<em>${n}</em></button>`).join('')}</div>`;
  const sort = all.length > 1 ? `<button class="inst-sort" id="instSort" title="Сортировка">${icon('sort')}<span>${SORTS[S.settings.instSort] || SORTS.recent}</span></button>` : '';
  return `<div class="inst-bar">${filters || '<span></span>'}${sort}</div>`;
}
function instBodyHtml(all, list) {
  if (!all.length) return `<div class="inst-empty">${icon('cube')}<b>Пока ничего не установлено</b><span>Выберите версию во вкладке «Последние» и нажмите «Играть» — она появится здесь.</span></div>`;
  const shown = homeShowAll ? list : list.slice(0, HOME_INSTALLED_LIMIT);
  const cards = shown.map((it, n) => {
    const sel = isSelItem(it);
    const time = fmtPlay(it.playMs);
    const meta = [it.mods ? `${it.mods} ${plural(it.mods, 'мод', 'мода', 'модов')}` : '', `<span data-size="${esc(it.key)}">${sizeText(it.key)}</span>`].filter(Boolean).join(' · ');
    return `<div class="inst-card ${sel ? 'sel' : ''}" data-inst="${n}" role="button" tabindex="0">
      <span class="inst-ico">${icon(it.kind === 'instance' ? 'pack' : 'cube')}${sel ? `<i class="chk">${icon('check')}</i>` : ''}</span>
      <span class="inst-t"><b>${esc(it.title)}</b><small>${esc(fmtPlayed(it.played))}${time ? ' · ' + time : ''}</small></span>
      <span class="inst-act">
        ${it.kind === 'instance' ? `<button class="ia" data-act="info" title="О сборке">${icon('info')}</button>` : ''}
        <button class="ia star ${it.pinned ? 'on' : ''}" data-act="pin" title="${it.pinned ? 'Открепить' : 'Закрепить сверху'}">${icon(it.pinned ? 'star' : 'starO')}</button>
        <button class="ia play" data-act="play" title="Играть">${icon('play')}</button>
        <button class="ia" data-act="more" title="Ещё">${icon('dots')}</button>
      </span>
      <span class="inst-tags">${it.kind === 'instance' ? '<i class="tag pack">Сборка</i>' : ''}<i class="tag">${esc(LOADER_NAME[it.loader] || 'Vanilla')}</i>${it.kind === 'instance' ? `<i class="tag mute">${esc(it.mc)}</i>` : ''}${it.badge ? `<i class="tag warn">${it.badge}</i>` : ''}${it.isNew ? '<i class="tag new">Новая</i>' : ''}</span>
      <span class="inst-meta">${meta}</span>
    </div>`;
  }).join('');
  const foot = `<div class="inst-foot"><span class="inst-sum">${all.length} ${plural(all.length, 'версия', 'версии', 'версий')} · на диске <b id="instTotal">…</b><span id="instFreeWrap" hidden> · свободно <b id="instFree"></b></span></span>${list.length > HOME_INSTALLED_LIMIT ? `<button class="inst-more" id="instMore">${homeShowAll ? 'Свернуть' : `Показать все · ${list.length}`}</button>` : ''}</div>`;
  return `<div class="inst-grid">${cards}</div>${foot}`;
}
function latestHtml() {
  const mc = selMc();
  const rel = S.versions.filter((v) => v.type === 'release').slice(0, 3);
  return `<div class="ver-list">${rel.map((v, i) => {
    const sel = S.selection.kind !== 'instance' && mc === v.id;
    return `<div class="ver-row ${sel ? 'sel' : ''}">
      <img src="../assets/grass.png" alt="" />
      <div class="t"><b>${esc(v.id)}</b><span>${i === 0 ? 'Последняя версия' : fmtDate(v.releaseTime)}</span></div>
      <button class="btn" data-pick="${esc(v.id)}">${sel ? 'Выбрана' : 'Выбрать'} <i data-icon="chevron"></i></button>
    </div>`;
  }).join('')}</div>`;
}

// ── Вкладка версий обновляется точечно: без перерисовки всей главной, поэтому ничего не мигает ──
let homeInstalled = [];
const verNum = (s) => String(s).split('.').map((x) => +x || 0);
const verCmp = (a, b) => { const x = verNum(a), y = verNum(b); for (let k = 0; k < 3; k++) if ((y[k] || 0) !== (x[k] || 0)) return (y[k] || 0) - (x[k] || 0); return 0; };
function sortItems(list) {
  const mode = SORTS[S.settings.instSort] ? S.settings.instSort : 'recent';
  const sz = (it) => (S.sizes && S.sizes[it.key]) || 0;
  const by = {
    recent: (a, b) => (b.played - a.played) || (b.at - a.at),
    time: (a, b) => (b.playMs - a.playMs) || (b.played - a.played),
    size: (a, b) => sz(b) - sz(a) || (b.played - a.played),
    name: (a, b) => a.title.localeCompare(b.title, 'ru', { numeric: true, sensitivity: 'base' }),
  }[mode];
  // закреплённые всегда сверху, внутри групп — выбранный порядок
  return [...list].sort((a, b) => (b.pinned - a.pinned) || by(a, b) || verCmp(a.mc, b.mc));
}
function homeFiltered() {
  if (homeFilter !== 'all' && !homeInstalled.some((i) => catOf(i) === homeFilter)) homeFilter = 'all';
  return sortItems(homeFilter === 'all' ? homeInstalled : homeInstalled.filter((i) => catOf(i) === homeFilter));
}
function swapAnim(el, name, dx = 0) {
  if (!el) return;
  el.style.setProperty('--dx', dx + 'px');
  el.classList.remove('swap-x', 'swap-y');
  void el.offsetWidth;
  el.classList.add(name);
}
function paintPane(anim, dx = 0) {
  const pane = $('#verPane');
  if (!pane) return;
  if (homeTab === 'installed') pane.innerHTML = (homeInstalled.length ? instFilterHtml(homeInstalled) : '') + '<div id="diskWarn"></div><div id="instBody"></div>';
  else pane.innerHTML = latestHtml();
  paintIcons(pane);
  if (homeTab === 'installed') updateDiskWarn();
  $$('[data-f]', pane).forEach((b) => (b.onclick = () => {
    if (homeFilter === b.dataset.f) return;
    homeFilter = b.dataset.f; homeShowAll = false;
    $$('[data-f]', pane).forEach((x) => x.classList.toggle('on', x === b));
    paintBody(true);
  }));
  const sortBtn = $('#instSort', pane);
  if (sortBtn) sortBtn.onclick = async () => {
    const cur = SORTS[S.settings.instSort] ? S.settings.instSort : 'recent';
    const v = await menuAt(sortBtn, `<div class="hd">Сортировать</div>` + Object.entries(SORTS).map(([id, l]) => `<button class="it ${cur === id ? 'on' : ''}" data-v="${id}">${l}${cur === id ? `<i class="grow"></i>${icon('check')}` : ''}</button>`).join('') + `<div class="hd sortnote">Закреплённые всегда сверху</div>`, { align: 'right', width: 230 });
    if (!v || v === cur) return;
    await save({ instSort: v });
    $('span', sortBtn).textContent = SORTS[v];
    homeShowAll = false;
    paintBody(true);
    if (v === 'size') loadSizes();
  };
  $$('[data-pick]', pane).forEach((b) => (b.onclick = () => {
    const id = b.dataset.pick;
    const want = isLoader(S.selection.kind) ? S.selection.kind : 'vanilla';
    const loader = loaderSupports(want, id) ? want : 'vanilla';
    if (loader !== want) toast(`${LOADER_NAME[want]} для ${id} недоступен — выбрана Vanilla`, 'warn', 4000);
    setSelection({ kind: loader, mc: id });
  }));
  if (homeTab === 'installed') paintBody(false);
  if (anim) swapAnim(pane, 'swap-x', dx);
}
function paintBody(anim) {
  const body = $('#instBody');
  if (!body) return;
  const list = homeFiltered();
  body.innerHTML = instBodyHtml(homeInstalled, list);
  paintIcons(body);
  const pick = (c) => { const it = list[+c.dataset.inst]; if (it) setSelection(selOf(it)); };
  $$('[data-inst]', body).forEach((c) => {
    c.onclick = () => pick(c);
    c.onkeydown = (e) => { if (e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(c); } };
  });
  $$('[data-act]', body).forEach((b) => (b.onclick = async (e) => {
    e.stopPropagation();
    const it = list[+b.closest('[data-inst]').dataset.inst];
    if (!it) return;
    if (b.dataset.act === 'pin') pinItem(it);
    else if (b.dataset.act === 'play') playItem(it);
    else if (b.dataset.act === 'info') { if (await showInstInfo(it.id, { pick: true }) === '__pick') setSelection(selOf(it)); }
    else instMenu(it, b);
  }));
  // правый клик по карточке: то же меню, что у «⋯», только у курсора
  $$('[data-inst]', body).forEach((c) => (c.oncontextmenu = (e) => {
    e.preventDefault();
    const it = list[+c.dataset.inst];
    if (!it) return;
    const y = e.clientY - 8;
    instMenu(it, { getBoundingClientRect: () => ({ left: e.clientX, right: e.clientX, top: y, bottom: y }) }, 'left');
  }));
  const more = $('#instMore', body);
  if (more) more.onclick = () => { homeShowAll = !homeShowAll; paintBody(false); };
  if (anim) swapAnim(body, 'swap-y');
  loadSizes();
}
function switchTab(tab) {
  if (homeTab === tab) return;
  homeTab = tab;
  const tabs = $('#homeTabs');
  $$('button', tabs).forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  placePill(tabs, true); // подсветка плавно скользит к новой вкладке
  paintPane(true, tab === 'latest' ? 16 : -16);
}
async function refreshInstalled() {
  try { homeInstalled = buildInstalled(await api.invoke('versions:installed')); } catch (e) { console.warn('installed', e); return; }
  const tabs = $('#homeTabs');
  if (S.page !== 'home' || !tabs) return;
  const b = $('[data-tab=installed]', tabs);
  b.innerHTML = 'Установленные' + (homeInstalled.length ? ` <em>${homeInstalled.length}</em>` : '');
  placePill(tabs, false);
  if (homeTab === 'installed') paintPane(false);
}
// Смена выбранной версии: меняем только подсветку и подписи, страница не перерисовывается
function syncHomeSel() {
  const list = homeFiltered();
  $$('#verPane .inst-card').forEach((c) => {
    const it = list[+c.dataset.inst];
    if (!it) return;
    const sel = isSelItem(it);
    c.classList.toggle('sel', sel);
    const ico = $('.inst-ico', c), chk = $('.chk', ico);
    if (sel && !chk) ico.insertAdjacentHTML('beforeend', `<i class="chk">${icon('check')}</i>`);
    else if (!sel && chk) chk.remove();
  });
  const mc = selMc();
  $$('#verPane .ver-row').forEach((row) => {
    const b = $('[data-pick]', row);
    const sel = S.selection.kind !== 'instance' && mc === b.dataset.pick;
    row.classList.toggle('sel', sel);
    b.innerHTML = `${sel ? 'Выбрана' : 'Выбрать'} <i data-icon="chevron"></i>`;
    paintIcons(b);
  });
}
const orderSig = () => homeFiltered().map((i) => i.key).join('|');
async function loadSizes() {
  if (S.sizes && Date.now() - (S.sizesAt || 0) < 60000) return paintSizes();
  if (S.sizesBusy) return;
  S.sizesBusy = true;
  const before = orderSig();
  const [sizes, disk] = await Promise.all([
    api.invoke('versions:sizes').catch((e) => { console.warn('sizes', e); return null; }),
    api.invoke('disk:info').catch(() => null),
  ]);
  if (sizes) { S.sizes = sizes; S.sizesAt = Date.now(); }
  S.disk = disk;
  S.sizesBusy = false;
  paintSizes();
  // порядок «по размеру» зависит от размеров: перерисовываем список, только если он реально изменился
  if (S.settings.instSort === 'size' && S.page === 'home' && homeTab === 'installed' && orderSig() !== before) paintBody(false);
}
function diskLevel() {
  if (!S.disk) return null;
  return S.disk.free < DISK_CRIT ? 'crit' : S.disk.free < DISK_WARN ? 'warn' : null;
}
// Версии, которые можно удалить без потерь: давно не запускались, не закреплены и не выбраны
function cleanupCandidates() {
  const sz = (k) => (S.sizes && S.sizes[k]) || 0;
  const now = Date.now();
  return homeInstalled
    .filter((it) => !it.pinned && !isSelItem(it) && sz(it.key) > 0
      && now - Math.max(it.played || 0, it.at || 0) > STALE_MS
      && !(it.kind === 'vanilla' && homeInstalled.some((x) => x.kind !== 'vanilla' && x.mc === it.mc)))
    .sort((a, b) => sz(b.key) - sz(a.key));
}
function updateDiskWarn() {
  const box = $('#diskWarn');
  if (!box) return;
  const lvl = diskLevel();
  if (!lvl || diskHidden || !S.sizes) { if (box.innerHTML) box.innerHTML = ''; box.dataset.sig = ''; return; }
  const total = Object.values(S.sizes).reduce((a, b) => a + b, 0);
  const cands = cleanupCandidates();
  const freeable = cands.reduce((a, it) => a + (S.sizes[it.key] || 0), 0);
  const html = `<div class="disk-warn ${lvl}">${icon('warn')}
    <div class="dw-t"><b>${lvl === 'crit' ? 'Почти не осталось места на диске' : 'Мало места на диске'}</b>
      <span>Свободно ${fmtB(S.disk.free)}. Версии и сборки лаунчера занимают ${fmtB(total)}.${cands.length ? ` Давно не запускались: ${cands.length} ${plural(cands.length, 'версия', 'версии', 'версий')}, можно освободить около ${fmtB(freeable)}.` : ''}</span></div>
    ${cands.length ? '<button class="btn" id="dwClean">Освободить место</button>' : ''}
    <button class="dw-x" id="dwHide" title="Скрыть до перезапуска" aria-label="Скрыть">×</button></div>`;
  if (box.dataset.sig === html) return;
  box.dataset.sig = html;
  box.innerHTML = html;
  paintIcons(box);
  swapAnim(box.firstElementChild, 'swap-y');
  const clean = $('#dwClean', box);
  if (clean) clean.onclick = () => cleanupMenu(clean);
  $('#dwHide', box).onclick = () => { diskHidden = true; updateDiskWarn(); paintSizes(); };
}
async function cleanupMenu(anchor) {
  const cands = cleanupCandidates().slice(0, 6);
  if (!cands.length) return;
  const rows = cands.map((it, i) => `<button class="it cl-row" data-v="${i}"><span class="cl-t"><b>${esc(it.title)}</b><small>${esc((it.kind === 'instance' ? 'Сборка' : LOADER_NAME[it.loader] || 'Vanilla') + ' · ' + fmtPlayed(it.played))}</small></span><em>${fmtB(S.sizes[it.key] || 0)}</em></button>`).join('');
  const v = await menuAt(anchor, `<div class="hd">Давно не запускались. Нажмите, чтобы удалить</div>${rows}`, { align: 'right', width: 320 });
  if (v == null) return;
  const it = cands[+v];
  if (it) await deleteInstalled(it);
}
function paintSizes() {
  $$('[data-size]').forEach((e) => { e.textContent = sizeText(e.dataset.size); });
  const t = $('#instTotal');
  if (t && S.sizes) t.textContent = fmtB(Object.values(S.sizes).reduce((a, b) => a + b, 0));
  const fw = $('#instFreeWrap');
  if (fw && S.disk) { fw.hidden = false; $('#instFree').textContent = fmtB(S.disk.free); }
  updateDiskWarn();
  // при нехватке места подсвечиваем самые тяжёлые (от 1 ГБ, не больше трёх)
  const heavy = new Set();
  if (diskLevel() && !diskHidden && S.sizes) {
    Object.entries(S.sizes).filter(([, n]) => n >= 1073741824).sort((a, b) => b[1] - a[1]).slice(0, 3).forEach(([k]) => heavy.add(k));
  }
  const list = homeFiltered();
  $$('#verPane .inst-card').forEach((c) => { const it = list[+c.dataset.inst]; c.classList.toggle('heavy', !!it && heavy.has(it.key)); });
}
async function pinItem(it) {
  const pins = new Set(S.settings.pins || []);
  pins.has(it.key) ? pins.delete(it.key) : pins.add(it.key);
  await save({ pins: [...pins] });
  refreshInstalled();
}
async function playItem(it) {
  if (S.busy || S.running) return toast('Игра уже запущена или идёт загрузка', 'warn', 3000);
  await setSelection(selOf(it));
  play();
}
async function backupWorlds(it) {
  toast('Сохраняю миры в архив…', 'ok', 2500);
  const r = await api.invoke('versions:backupWorlds', selOf(it));
  if (!r.ok) return failToast(r, 7000);
  S.sizesAt = 0;
  const v = await modal({ title: 'Миры сохранены', text: `${r.worlds} ${plural(r.worlds, 'мир', 'мира', 'миров')} · ${fmtB(r.size)}. Архив ${r.name} лежит в папке backups лаунчера.`, ok: 'Показать в папке', cancel: 'Закрыть' });
  if (v === '__ok') api.invoke('file:reveal', r.file);
  if (S.page === 'home') loadSizes();
}
async function instMenu(it, anchor, align = 'right') {
  const items = [
    `<button class="it" data-v="play">${icon('play')}Играть</button>`,
    `<button class="it" data-v="pin">${icon(it.pinned ? 'star' : 'starO')}${it.pinned ? 'Открепить' : 'Закрепить сверху'}</button>`,
    `<div class="sep"></div>`,
    `<button class="it" data-v="open">${icon('folder')}Открыть папку</button>`,
    `<button class="it" data-v="backup">${icon('download')}Сохранить миры в архив</button>`,
  ];
  if (it.kind === 'instance') items.unshift(`<button class="it" data-v="info">${icon('info')}О сборке</button>`);
  if (it.kind === 'instance') items.push(`<button class="it" data-v="dup">${icon('copy')}Дублировать</button>`);
  items.push(`<div class="sep"></div><button class="it danger" data-v="del">${icon('trash')}Удалить…</button>`);
  const v = await menuAt(anchor, items.join(''), { align, width: 230 });
  if (v === 'play') playItem(it);
  else if (v === 'info') { if (await showInstInfo(it.id, { pick: true }) === '__pick') setSelection(selOf(it)); }
  else if (v === 'pin') pinItem(it);
  else if (v === 'backup') backupWorlds(it);
  else if (v === 'open') { const err = await api.invoke('versions:openFolder', selOf(it)); if (err) toast(err, 'error', 5000); }
  else if (v === 'dup') {
    toast('Копирую сборку…', 'ok', 2500);
    const r = await api.invoke('instances:duplicate', it.id);
    if (!r.ok) return failToast({ ...r, error: 'Не удалось скопировать: ' + r.error }, 6000);
    S.instances = await api.invoke('instances:list'); S.sizesAt = 0;
    toast('Копия создана', 'ok', 3000); refreshInstalled();
  } else if (v === 'del') await deleteInstalled(it);
}
async function deleteInstalled(it) {
  let r;
  if (it.kind === 'instance') {
    if (await modal({ title: 'Удалить сборку?', text: `«${it.title}» будет удалена вместе с её модами, мирами и настройками. Вернуть их не получится.`, ok: 'Удалить' }) !== '__ok') return;
    r = await api.invoke('instances:delete', it.id);
    if (r.ok) S.instances = await api.invoke('instances:list');
  } else {
    const ch = await modal({ title: 'Удалить версию?', text: `Файлы ${it.title} · ${LOADER_NAME[it.loader] || 'Vanilla'} будут удалены с диска. Миры, моды и настройки можно оставить: они снова подхватятся при следующей установке.`, ok: 'Удалить, оставить миры', extra: { label: 'Удалить всё', value: '__all' } });
    if (ch !== '__ok' && ch !== '__all') return;
    r = await api.invoke('versions:delete', { kind: it.kind, mc: it.mc, withData: ch === '__all' });
  }
  if (!r.ok) return toast('Не удалось удалить: ' + r.error, 'error', 7000);
  const pins = (S.settings.pins || []).filter((k) => k !== it.key);
  if (pins.length !== (S.settings.pins || []).length) await save({ pins });
  S.sizesAt = 0;
  toast('Удалено', 'ok', 2500);
  refreshInstalled();
}

let activeSkinImg = null;
async function renderHome() {
  const el = $('#page-home');
  try { homeInstalled = buildInstalled(await api.invoke('versions:installed')); } catch (e) { console.warn('installed', e); }
  if (S.page !== 'home') return;
  if (homeTab === null) homeTab = homeInstalled.length ? 'installed' : 'latest';
  const activeSkin = S.skins.find((s) => s.id === S.settings.activeSkin);
  el.innerHTML = `
    <div class="hero-art"></div>
    <div class="home-col">
      <img class="mc-title" src="../assets/minecraft-title.png" alt="Minecraft" />
      <div class="home-ver" id="homeVer"><span class="dot"></span><small>Выбрана версия</small><b id="homeVerLabel"></b></div>
      <div class="play-row">
        <div class="skin-card">
          <div class="skin-thumb" id="skinThumb"></div>
          <button class="skin-pick" id="skinPick"><span><small>Выбранный скин</small><b>${esc(activeSkin ? activeSkin.name : 'Default')}</b></span><i data-icon="chevron"></i></button>
        </div>
        <button class="play-btn" id="playBtn"></button>
      </div>
      <div class="play-sub" id="playSub"></div>
      <div class="dl" id="dlPanel" hidden></div>

      <div class="sec-row"><h2 class="sec">Популярные проекты</h2><a class="more-link" id="findMore">Найти больше <i data-icon="arrow"></i></a></div>
      <div class="proj-grid">
        ${[['mod', 'Моды', 'puzzle'], ['resourcepack', 'Ресурс-паки', 'brush'], ['shader', 'Шейдеры', 'cube']].map(([t, l, i]) => `<button class="proj-card" data-type="${t}">${icon(i)}<span>${l}</span></button>`).join('')}
      </div>

      <div class="ver-head">
        <h2 class="sec">Версии</h2>
        <div class="seg" id="homeTabs"><button data-tab="installed" class="${homeTab === 'installed' ? 'on' : ''}">Установленные${homeInstalled.length ? ` <em>${homeInstalled.length}</em>` : ''}</button><button data-tab="latest" class="${homeTab === 'latest' ? 'on' : ''}">Последние</button></div>
      </div>
      <div class="ver-pane" id="verPane"></div>
    </div>`;
  paintIcons(el);
  updateVerCard();
  drawHomeSkin(activeSkin);
  setPlayUI();
  drawProgress(S.lastProgress);

  $('#findMore').onclick = () => go('search');
  const tabs = $('#homeTabs');
  initSeg(tabs);
  $$('button', tabs).forEach((b) => (b.onclick = () => switchTab(b.dataset.tab)));
  paintPane(false);
  $$('.proj-card', el).forEach((b) => (b.onclick = () => { S.search.type = b.dataset.type; S.search.page = 0; go('search'); }));
  $('#playBtn').onclick = play;
  $('#skinPick').onclick = async (e) => {
    const items = [`<button class="it ${!activeSkin ? 'on' : ''}" data-v="__default">Default</button>`, ...S.skins.map((s) => `<button class="it ${activeSkin && activeSkin.id === s.id ? 'on' : ''}" data-v="${esc(s.id)}">${esc(s.name)}</button>`), `<div class="sep"></div><button class="it" data-v="__manage">${icon('shirt')}Управление скинами</button>`];
    const v = await menuAt(e.currentTarget.closest('.skin-card'), items.join(''));
    if (!v) return;
    if (v === '__manage') return go('skins');
    await applySkin(v === '__default' ? null : v);
  };
}
async function drawHomeSkin(skin) {
  const box = $('#skinThumb');
  if (!box) return;
  if (!skin) { box.innerHTML = '<img src="../assets/skin-preview.png" alt="" />'; return; }
  const c = document.createElement('canvas');
  box.innerHTML = '';
  box.appendChild(c);
  drawSkin(c, await loadImg(skin.dataUrl), skin.model === 'slim', 6);
}
function setPlayUI(label, pct, sub) {
  const b = $('#playBtn');
  if (!b) return;
  $('#page-home').classList.toggle('is-busy', !!(S.running || S.busy)); // прячет ▶ на карточках, пока идёт запуск
  b.className = 'play-btn' + (S.running ? ' running' : S.busy ? ' busy' : '');
  if (S.running) b.innerHTML = `${icon('stop')}<span>Остановить</span>`;
  else if (S.busy) b.innerHTML = `<div class="fill" style="width:${pct || 0}%"></div><span>${esc(label || 'Подготовка…')}${pct ? ' ' + pct + '%' : ''}</span>`;
  else b.innerHTML = `${icon('play')}<span>${S.settings.account ? 'Играть' : 'Войти и играть'}</span>`;
  if (sub !== undefined) { const s = $('#playSub'); if (s) s.textContent = sub; }
}
const SVG = {
  pause: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
// Панель строится один раз и дальше только обновляется: иначе кнопки пересоздавались бы каждые 120 мс и клики терялись
function buildPanel(el) {
  el.innerHTML = `<div class="dl-top"><b class="dl-stage"></b><span class="dl-pct"></span><span class="dl-ctl"><button class="dl-btn" data-a="pause" hidden></button><button class="dl-btn" data-a="cancel" title="Отменить" hidden>${SVG.stop}</button></span></div>
    <div class="dl-bar"><i></i></div><div class="dl-file"></div><div class="dl-meta"></div>`;
  el.dataset.built = '1';
  $('[data-a=pause]', el).onclick = () => api.invoke('dl:pause', !(S.lastProgress && S.lastProgress.paused));
  $('[data-a=cancel]', el).onclick = () => api.invoke('dl:cancel');
}
function drawProgress(p) {
  S.lastProgress = p || null;
  const show = !!p && (S.busy || S.installing);
  const panel = $('#dlPanel'), sb = $('#sbDl');
  [panel, sb].forEach((x) => { if (x) x.hidden = !show; });
  if (!show) return;
  const ind = !!(p.indeterminate && !p.totalBytes && !p.filesTotal);
  const stage = (p.stage || 'Подготовка…') + (p.paused ? ' · пауза' : '');
  if (sb) sb.innerHTML = `<div class="dl-top"><b>${esc(stage)}</b>${ind ? '' : `<span>${p.pct || 0}%</span>`}</div><div class="dl-bar ${ind ? 'ind' : ''} ${p.paused ? 'paused' : ''}"><i style="width:${p.pct || 0}%"></i></div><div class="dl-file">${p.speed ? fmtB(p.speed) + '/с' : esc(p.file || '')}</div>`;
  if (panel) {
    if (!panel.dataset.built) buildPanel(panel);
    const q = (c) => panel.querySelector(c);
    q('.dl-stage').textContent = stage;
    q('.dl-pct').textContent = ind ? '' : `${p.pct || 0}%`;
    const bar = q('.dl-bar');
    bar.classList.toggle('ind', ind && !p.paused);
    bar.classList.toggle('paused', !!p.paused);
    q('.dl-bar i').style.width = (p.pct || 0) + '%';
    q('.dl-file').textContent = p.file || '\u00a0';
    const meta = [];
    if (p.totalBytes) meta.push(`${fmtB(p.bytes)} из ${fmtB(p.totalBytes)}`);
    else if (p.bytes) meta.push(fmtB(p.bytes));
    if (p.speed) meta.push(`${fmtB(p.speed)}/с`);
    if (p.eta != null) meta.push('осталось ' + fmtEta(p.eta));
    if (p.filesTotal) meta.push(`файлов: ${p.filesDone}/${p.filesTotal}`);
    q('.dl-meta').innerHTML = meta.map((m) => `<span>${esc(m)}</span>`).join('');
    const pb = q('[data-a=pause]'), cb = q('[data-a=cancel]');
    pb.hidden = p.controllable !== true;
    cb.hidden = !p.controllable;
    if (pb.dataset.s !== String(!!p.paused)) { pb.dataset.s = String(!!p.paused); pb.innerHTML = p.paused ? SVG.play : SVG.pause; pb.title = p.paused ? 'Продолжить' : 'Пауза'; }
  }
}
async function play() {
  if (S.running) { await api.invoke('game:stop'); return; }
  if (S.busy) return;
  if (!selMc() && S.selection.kind !== 'instance') return toast('Сначала выбери версию', 'warn');
  if (!S.settings.account && !(await login())) return;
  S.busy = true;
  S.lastProgress = null;
  setPlayUI('Подготовка…', 0, '');
  drawProgress({ stage: 'Подготовка…', indeterminate: true, pct: 0 });
  S.log = [];
  if (S.page === 'console') renderConsole();
  const r = await api.invoke('game:play', S.selection);
  S.busy = false;
  drawProgress(null);
  if (r.cancelled) toast('Загрузка отменена', 'ok', 3000);
  else if (!r.ok) failToast(r, 12000);
  else { const a = await api.invoke('settings:get'); S.settings.account = a.account; renderAccount(); syncSkin(); }
  setPlayUI(null, 0, S.running ? 'Игра запущена' : '');
  if (r.ok && S.page === 'home') refreshInstalled(); // свежеустановленная версия сразу появляется в списке
}
api.on('game:progress', (p) => {
  if (!S.busy) return;
  drawProgress(p);
  const ind = p.indeterminate && !p.totalBytes && !p.filesTotal;
  setPlayUI(p.paused ? 'Пауза' : ind ? p.stage : 'Загрузка', ind ? 0 : p.pct, '');
});
api.on('game:state', ({ running }) => {
  S.running = running; S.busy = false;
  if (typeof drawUpdate === 'function') drawUpdate();
  drawProgress(null);
  setPlayUI(null, 0, running ? 'Игра запущена' : '');
});
S.log = [];
api.on('game:log', (line) => {
  if (!line) return;
  S.log.push(line);
  if (S.log.length > 4000) S.log.splice(0, S.log.length - 3000);
  if (S.busy) { const s = $('#playSub'); if (s) s.textContent = line.slice(0, 120); }
  if (S.page === 'console') appendConsoleLine(line);
});
api.on('game:crash', (c) => showCrash(c));

// ───────────── Консоль и разбор вылетов ─────────────
const lineClass = (l) => (/\b(ERROR|FATAL)\b|Exception|Caused by|\tat /.test(l) ? (/^\s+at /.test(l) ? 'l-dim' : 'l-err') : /\bWARN\b/.test(l) ? 'l-warn' : '');
function appendConsoleLine(line) {
  const v = $('#coView');
  if (!v) return;
  const stick = v.scrollHeight - v.scrollTop - v.clientHeight < 40;
  const d = document.createElement('div');
  d.className = 'ln ' + lineClass(line);
  d.textContent = line;
  v.appendChild(d);
  while (v.childElementCount > 1500) v.removeChild(v.firstChild);
  if (stick) v.scrollTop = v.scrollHeight;
}
async function renderConsole() {
  const el = $('#page-console');
  el.innerHTML = `
    <div class="skin-head"><div class="page-head"><h1>Консоль</h1><p>Вывод игры при последнем запуске. Если игра вылетит, лаунчер сам подскажет причину.</p></div>
    <div class="head-btns"><button class="btn" id="coCopy">${icon('copy')}Копировать</button><button class="btn" id="coUp">${icon('upload')}Отправить лог</button><button class="btn" id="coClear">${icon('trash')}Очистить</button></div></div>
    <div class="console" id="coView"></div>`;
  paintIcons(el);
  S.log = await api.invoke('game:getLog');
  const v = $('#coView');
  if (!S.log.length) v.innerHTML = '<div class="co-empty">Пока пусто. Запусти игру, и здесь появится её вывод.</div>';
  else { S.log.slice(-1500).forEach(appendConsoleLine); v.scrollTop = v.scrollHeight; }
  $('#coCopy').onclick = async () => { if (!S.log.length) return toast('Лог пуст', 'warn', 2500); await api.invoke('clipboard:write', S.log.join('\n')); toast('Лог скопирован', 'ok', 2500); };
  $('#coClear').onclick = () => { S.log = []; v.innerHTML = '<div class="co-empty">Очищено.</div>'; };
  $('#coUp').onclick = uploadLog;
}
async function uploadLog() {
  if (!S.log.length) return toast('Лог пуст', 'warn', 2500);
  const ok = await modal({ title: 'Отправить лог?', text: 'Лог будет загружен на сервис mclo.gs, и ты получишь публичную ссылку, которую можно показать другим. В логе может быть твой ник и пути к папкам.', ok: 'Отправить' });
  if (ok !== '__ok') return;
  toast('Отправляю…', 'ok', 2000);
  const r = await api.invoke('log:upload');
  if (!r.ok) return toast('Не удалось отправить: ' + r.error, 'error', 6000);
  await api.invoke('clipboard:write', r.url);
  toast('Ссылка скопирована: ' + r.url, 'ok', 9000);
}
function showCrash(c) {
  openOverlay((ov, close) => {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    const hints = c.hints.length
      ? c.hints.map((h) => `<li><b>${esc(h.text)}</b>${h.details.length ? `<small>${h.details.map(esc).join('<br>')}</small>` : ''}</li>`).join('')
      : '<li><b>Точную причину определить не удалось.</b><small>Открой консоль или краш-репорт: последние строки обычно показывают, что пошло не так. Ещё помогает отключить недавно добавленные моды.</small></li>';
    bg.innerHTML = `<div class="modal crash-modal"><h3>Игра завершилась с ошибкой</h3>
      <p>${esc(c.label || '')} · код выхода ${esc(String(c.code))}${c.description ? ' · ' + esc(c.description) : ''}</p>
      <ul class="crash-hints">${hints}</ul>
      ${c.suspects.length ? `<div class="crash-susp"><span>Подозреваемые моды:</span> ${c.suspects.map(esc).join(', ')}</div>` : ''}
      <div class="foot">${c.report ? '<button class="btn" id="crRep">Краш-репорт</button>' : ''}<button class="btn" id="crCon">Консоль</button><button class="btn" id="crLog">Отправить лог</button><button class="btn primary" data-x>Закрыть</button></div></div>`;
    ov.appendChild(bg);
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-x]')) close(); });
    if (c.report) $('#crRep', bg).onclick = () => api.invoke('file:reveal', c.report.path);
    $('#crCon', bg).onclick = () => { close(); go('console'); };
    $('#crLog', bg).onclick = () => { close(); uploadLog(); };
  });
}
api.on('install:progress', (p) => {
  if (!p) return;
  S.installProgress = p;
  const b = $('.res .btn.busy');
  if (b) b.textContent = p.indeterminate && !p.totalBytes && !p.filesTotal ? (p.stage || 'Устанавливаю').slice(0, 22) : p.paused ? 'Пауза' : `${p.pct}%${p.speed ? ' · ' + fmtB(p.speed) + '/с' : ''}`;
  if (S.installing) drawProgress(p);
});

// ───────────── Скины ─────────────
async function applySkin(id) {
  const r = await api.invoke('skins:apply', id);
  if (r.ok) { S.settings.activeSkin = id; toast(id ? 'Скин применён' : 'Скин сброшен на стандартный', 'ok'); }
  else toast('Не удалось применить скин: ' + r.error, 'error', 7000);
  if (S.page === 'home') renderHome();
  if (S.page === 'skins') renderSkins();
}
async function refreshSkins() { S.skins = await api.invoke('skins:list'); }
// Подтянуть текущий скин с аккаунта Microsoft (тихо, без окна входа)
async function syncSkin({ force = false, quiet = true } = {}) {
  if (!S.settings.account) return null;
  const r = await api.invoke('skins:sync', { force });
  if (r && r.ok && !r.skipped) {
    S.settings.activeSkin = r.activeSkin || S.settings.activeSkin;
    await refreshSkins();
    if (r.imported) toast('Скин подтянут с аккаунта Microsoft', 'ok', 3500);
    else if (!quiet) toast('Скин актуален', 'ok', 2500);
    if (S.page === 'home') renderHome();
    if (S.page === 'skins') renderSkins(true);
  } else if (r && !r.ok && !quiet) toast('Не удалось синхронизировать скин: ' + r.error, 'error', 6000);
  return r;
}
window.addEventListener('focus', () => syncSkin());
// ───────────── 3D-превью скина и плаща (чистый CSS 3D, без библиотек) ─────────────
const SV = 7; // CSS-пикселей на один пиксель текстуры
function svFace(img, k, r, flip) {
  const sx = Math.round(r[0] * k), sy = Math.round(r[1] * k);
  const sw = Math.max(1, Math.round(r[2] * k)), sh = Math.max(1, Math.round(r[3] * k));
  const c = document.createElement('canvas');
  c.width = sw; c.height = sh;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  if (flip) { x.translate(sw, 0); x.scale(-1, 1); }
  x.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  return c;
}
// Параллелепипед из граней-canvas. pos — центр в «пикселях текстуры» от центра фигуры, faces — { грань: [[sx,sy,sw,sh], зеркалить] }
function svBox(img, k, { w, h, d, inf = 0, pos, faces }) {
  const W = (w + 2 * inf) * SV, H = (h + 2 * inf) * SV, D = (d + 2 * inf) * SV;
  const box = document.createElement('div');
  box.className = 'sv-box';
  box.style.cssText = `width:${W}px;height:${H}px;margin:${-H / 2}px 0 0 ${-W / 2}px;transform:translate3d(${pos[0] * SV}px,${pos[1] * SV}px,${pos[2] * SV}px)`;
  const defs = {
    front: [W, H, 0, 0, `translateZ(${D / 2}px)`],
    back: [W, H, 0, 0, `rotateY(180deg) translateZ(${D / 2}px)`],
    px: [D, H, (W - D) / 2, 0, `rotateY(90deg) translateZ(${W / 2}px)`],
    nx: [D, H, (W - D) / 2, 0, `rotateY(-90deg) translateZ(${W / 2}px)`],
    top: [W, D, 0, (H - D) / 2, `rotateX(90deg) translateZ(${H / 2}px)`],
  }; // низ не рисуем: смотрим всегда чуть сверху
  for (const [name, [fw, fh, fl, ft, tr]] of Object.entries(defs)) {
    const f = faces[name];
    if (!f) continue;
    const el = document.createElement('div');
    el.className = 'sv-face';
    el.style.cssText = `width:${fw}px;height:${fh}px;left:${fl}px;top:${ft}px;transform:${tr}`;
    el.appendChild(svFace(img, k, f[0], f[1]));
    box.appendChild(el);
  }
  return box;
}
// Развёртка коробки в скине: [право][перед][лево][зад], сверху — верх. mirror — зеркальная копия (левые конечности в старых скинах 64×32)
function svUV(u, v, w, h, d, mirror) {
  const rs = [u, v + d, d, h], ls = [u + d + w, v + d, d, h];
  return {
    top: [[u + d, v, w, d], mirror],
    front: [[u + d, v + d, w, h], mirror],
    back: [[u + 2 * d + w, v + d, w, h], mirror],
    nx: mirror ? [ls, true] : [rs, false],
    px: mirror ? [rs, true] : [ls, false],
  };
}
function svBuild(rig, skin, slim, cape) {
  rig.innerHTML = '';
  const k = skin.width / 64, legacy = skin.height * 2 === skin.width;
  const aw = slim ? 3 : 4, ax = 4 + aw / 2;
  const parts = [
    { head: true, w: 8, h: 8, d: 8, pos: [0, -12, 0], uv: [0, 0], ov: [32, 0] },
    { w: 8, h: 12, d: 4, pos: [0, -2, 0], uv: [16, 16], ov: [16, 32] },
    { w: aw, h: 12, d: 4, pos: [-ax, -2, 0], uv: [40, 16], ov: [40, 32] },
    { w: aw, h: 12, d: 4, pos: [ax, -2, 0], uv: legacy ? [40, 16] : [32, 48], ov: [48, 48], mirror: legacy },
    { w: 4, h: 12, d: 4, pos: [-2, 10, 0], uv: [0, 16], ov: [0, 32] },
    { w: 4, h: 12, d: 4, pos: [2, 10, 0], uv: legacy ? [0, 16] : [16, 48], ov: [0, 48], mirror: legacy },
  ];
  for (const p of parts) {
    rig.appendChild(svBox(skin, k, { w: p.w, h: p.h, d: p.d, pos: p.pos, faces: svUV(p.uv[0], p.uv[1], p.w, p.h, p.d, !!p.mirror) }));
    if (!legacy || p.head) rig.appendChild(svBox(skin, k, { w: p.w, h: p.h, d: p.d, inf: p.head ? 0.5 : 0.25, pos: p.pos, faces: svUV(p.ov[0], p.ov[1], p.w, p.h, p.d, false) }));
  }
  if (cape) {
    const ck = capeScale(cape);
    // внешняя сторона плаща (1,1) смотрит назад, внутренняя (12,1) — на спину
    rig.appendChild(svBox(cape, ck, { w: 10, h: 16, d: 1, pos: [0, 0, -2.8], faces: {
      back: [[1, 1, 10, 16], false], front: [[12, 1, 10, 16], false], nx: [[0, 1, 1, 16], false], px: [[11, 1, 1, 16], false], top: [[1, 0, 10, 1], false] } }));
  }
}
const capeScale = (img) => (img.width < 64 ? img.width / 22 : img.width / 64); // старые плащи 22×17
function capeThumb(canvas, img) {
  const k = capeScale(img);
  canvas.width = Math.round(10 * k); canvas.height = Math.round(16 * k);
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(img, k, k, 10 * k, 16 * k, 0, 0, canvas.width, canvas.height);
}
function skinViewer(host) {
  host.innerHTML = '<div class="sv-shadow"></div><div class="sv-rig"></div>';
  const rig = $('.sv-rig', host);
  let ry = -32, rx = -10, auto = true, drag = null;
  const paint = () => { rig.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };
  paint();
  host.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, ry, rx }; auto = false; host.setPointerCapture(e.pointerId); host.classList.add('grab'); };
  host.onpointermove = (e) => {
    if (!drag) return;
    ry = drag.ry + (e.clientX - drag.x) * 0.7;
    rx = Math.max(-60, Math.min(5, drag.rx + (e.clientY - drag.y) * 0.4));
    paint();
  };
  host.onpointerup = host.onpointercancel = () => { drag = null; host.classList.remove('grab'); };
  const tick = () => { if (!host.isConnected) return; if (auto && !document.documentElement.classList.contains('lowend')) { ry += 0.35; paint(); } requestAnimationFrame(tick); };
  tick();
  return { set: (skin, slim, cape) => svBuild(rig, skin, slim, cape) };
}

// ───────────── Окно «Настройка скина»: руки и плащ ─────────────
async function openSkinEditor(skin) {
  const skinImg = await loadImg(skin.dataUrl);
  let slim = skin.model === 'slim';
  let capes = [], capeMsg = '', capeId = null, activeId = null, capesReady = false;
  const capeImgs = {};
  let viewer = null, close = null;
  const curCape = () => (capeId && capeImgs[capeId]) || null;
  const redraw = () => viewer && viewer.set(skinImg, slim, curCape());
  const drawCapes = () => {
    const box = $('#smCapes');
    if (!box) return;
    if (capeMsg) { box.innerHTML = `<div class="sm-note">${esc(capeMsg)}</div>`; return; }
    box.innerHTML = `<button class="cape-tile none ${capeId === null ? 'on' : ''}" data-id="">${icon('close')}<span>Нет</span></button>` +
      capes.map((c) => `<button class="cape-tile ${capeId === c.id ? 'on' : ''}" data-id="${esc(c.id)}" title="${esc(c.alias)}"><canvas></canvas><span>${esc(c.alias)}</span></button>`).join('');
    $$('.cape-tile[data-id]', box).forEach((b) => {
      const c = capes.find((x) => x.id === b.dataset.id);
      if (c) capeThumb($('canvas', b), capeImgs[c.id]);
      b.onclick = () => { capeId = b.dataset.id || null; drawCapes(); redraw(); };
    });
  };
  openOverlay((ov, cl) => {
    close = cl;
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal skin-modal">
      <div class="sm-head"><h3>Настройка скина</h3><button class="btn sq" data-x aria-label="Закрыть">${icon('close')}</button></div>
      <div class="sm-body">
        <div class="sm-left"><div class="sv-stage" id="svHost"></div><div class="sm-hint">Перетащи, чтобы повернуть</div></div>
        <div class="sm-right">
          <h4>Руки</h4>
          <div class="seg" id="smArms"><button data-m="classic" class="${slim ? '' : 'on'}">Широкие</button><button data-m="slim" class="${slim ? 'on' : ''}">Тонкие</button></div>
          <h4>Плащ</h4>
          <div class="cape-grid" id="smCapes"><div class="sm-note">Загружаю плащи…</div></div>
        </div>
      </div>
      <div class="foot"><button class="btn" data-x>Отмена</button><button class="btn primary" id="smSave">Сохранить скин</button></div></div>`;
    ov.appendChild(bg);
    paintIcons(bg);
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-x]')) close(); });
    viewer = skinViewer($('#svHost', bg));
    redraw();
    $$('#smArms [data-m]', bg).forEach((b) => (b.onclick = () => {
      slim = b.dataset.m === 'slim';
      $$('#smArms [data-m]', bg).forEach((x) => x.classList.toggle('on', x === b));
      redraw();
    }));
    $('#smSave', bg).onclick = async () => {
      const btn = $('#smSave', bg);
      btn.disabled = true;
      const modelChanged = slim !== (skin.model === 'slim');
      if (modelChanged) { skin.model = slim ? 'slim' : 'classic'; await api.invoke('skins:update', { id: skin.id, model: skin.model }); }
      if (capesReady && capeId !== activeId) {
        const r = await api.invoke('capes:set', capeId);
        if (r.ok) toast(capeId ? 'Плащ надет' : 'Плащ снят', 'ok', 3000);
        else toast('Не удалось сменить плащ: ' + r.error, 'error', 7000);
      }
      close();
      if (modelChanged && S.settings.activeSkin === skin.id) await applySkin(skin.id); // перезаливаем скин с новым типом рук
      else if (S.page === 'skins') renderSkins(true);
    };
  });
  // плащи аккаунта
  const r = await api.invoke('capes:list');
  if (!$('#smCapes')) return; // окно уже закрыли
  if (!r.ok) capeMsg = r.ely || r.offline ? r.error : r.noAuth || !S.settings.account ? 'Войди в аккаунт Microsoft, чтобы выбрать плащ.' : 'Не удалось получить плащи: ' + r.error;
  else {
    capes = r.capes;
    await Promise.all(capes.map(async (c) => { capeImgs[c.id] = await loadImg(c.dataUrl); }));
    const act = capes.find((c) => c.active);
    activeId = act ? act.id : null; capeId = activeId; capesReady = true;
    if (!capes.length) capeMsg = 'На аккаунте нет плащей.';
  }
  drawCapes();
  redraw();
}

async function renderSkins(noSync) {
  await refreshSkins();
  if (!noSync) syncSkin();
  const el = $('#page-skins');
  el.innerHTML = `
    <div class="skin-head"><div class="page-head"><h1>Скины</h1><p>Текущий скин подтягивается с аккаунта (Microsoft или Ely.by) автоматически. У офлайн-аккаунта в игре стандартный скин. Свои PNG 64×64 можно добавить и применить одним кликом.</p></div>
    ${S.settings.account && S.settings.account.type !== 'offline' ? `<button class="btn" id="skinSync">${icon('download')}Обновить из ${S.settings.account.type === 'elyby' ? 'Ely.by' : 'Microsoft'}</button>` : ''}</div>
    <div class="skin-grid">
      ${S.skins.map((s) => `
        <div class="skin-item ${S.settings.activeSkin === s.id ? 'active' : ''}" data-id="${esc(s.id)}">
          <canvas></canvas>
          <div class="nm" title="${esc(s.name)}">${esc(s.name)}</div>
          <div class="seg"><button data-m="classic" class="${s.model !== 'slim' ? 'on' : ''}">Обычные</button><button data-m="slim" class="${s.model === 'slim' ? 'on' : ''}">Тонкие</button></div>
          <div class="row"><button class="btn primary" data-act="apply">${S.settings.activeSkin === s.id ? 'Применён' : 'Применить'}</button><button class="btn sq" data-act="edit" aria-label="Скин и плащ" title="Руки и плащ">${icon('gear')}</button><button class="btn sq danger" data-act="del" aria-label="Удалить">${icon('trash')}</button></div>
        </div>`).join('')}
      <button class="skin-item skin-add" id="skinAdd">${icon('plus')}<span>Добавить скин</span></button>
    </div>`;
  const cards = $$('.skin-item[data-id]', el);
  for (const card of cards) {
    const s = S.skins.find((x) => x.id === card.dataset.id);
    const redraw = async () => drawSkin($('canvas', card), await loadImg(s.dataUrl), s.model === 'slim', 8);
    redraw();
    $$('[data-m]', card).forEach((b) => (b.onclick = async () => {
      s.model = b.dataset.m;
      await api.invoke('skins:update', { id: s.id, model: s.model });
      $$('[data-m]', card).forEach((x) => x.classList.toggle('on', x === b));
      redraw();
    }));
    $('[data-act=apply]', card).onclick = () => applySkin(s.id);
    const edit = () => openSkinEditor(s);
    $('[data-act=edit]', card).onclick = edit;
    $('canvas', card).onclick = edit;
    $('[data-act=del]', card).onclick = async () => {
      if (await modal({ title: 'Удалить скин?', text: s.name, ok: 'Удалить' }) === '__ok') { await api.invoke('skins:delete', s.id); renderSkins(); }
    };
  }
  if ($('#skinSync')) $('#skinSync').onclick = async (e) => { e.currentTarget.disabled = true; await syncSkin({ force: true, quiet: false }); const b = $('#skinSync'); if (b) b.disabled = false; };
  $('#skinAdd').onclick = async () => {
    const r = await api.invoke('skins:add');
    if (r.ok) renderSkins(); else if (!r.canceled) toast(r.error, 'error');
  };
}

// ───────────── Поиск проектов ─────────────
let searchTimer = null;
function renderSearch() {
  const st = S.search;
  if (!st.mcTouched) st.mc = selMc();
  if (!st.loaderTouched && isModLoader(S.selection.kind)) st.loader = S.selection.kind;
  if (S.selection.kind === 'instance') { const inst = S.instances.find((i) => i.id === S.selection.id); if (inst && isLoader(inst.loader) && !st.loaderTouched) st.loader = inst.loader; }
  const el = $('#page-search');
  const releases = S.versions.filter((v) => v.type === 'release');
  const hasCF = !!S.settings.curseforgeKey;
  const srcs = sourcesFor(st.type, hasCF);
  if (!srcs.includes(st.source)) st.source = srcs[0];
  const isOF = st.type === 'optifine';
  const sortable = st.source === 'modrinth' || st.source === 'curseforge';
  el.innerHTML = `
    <div class="skin-head"><div class="page-head"><h1>Поиск проектов</h1><p>${isOF ? 'Все сборки OptiFine для каждой версии игры. Ставятся как мод в Forge-версию. Без Forge: выбери ядро OptiFine в списке версий.' : `Каталоги Modrinth${hasCF ? ', CurseForge' : ''} и Minecraft Inside. У каждой версии и загрузчика свои проекты: установка идёт в папку выбранной версии или сборки.`}</p></div>
    <button class="btn" id="openFolder">${icon('folder')}${FOLDER_LABEL[st.type] || 'Папка игры'}</button></div>
    <div class="type-tabs">${TYPES.map((t) => `<button class="type-tab ${st.type === t.id ? 'on' : ''}" data-t="${t.id}">${icon(t.icon)}${t.label}</button>`).join('')}</div>
    <div class="cat-row" id="catRow"></div>
    <div class="filters">
      <div class="search-box">${icon('search')}<input class="field" id="sq" placeholder="${isOF ? 'Например: I5 или 1.19' : 'Поиск…'}" value="${esc(st.query)}" /></div>
      <select class="field" id="sv"><option value="">Любая версия</option>${releases.map((v) => `<option ${st.mc === v.id ? 'selected' : ''}>${esc(v.id)}</option>`).join('')}</select>
      ${st.type === 'mod' && st.source !== 'optifine' ? `<select class="field" id="sl">${['fabric', 'quilt', 'forge', 'neoforge'].map((l) => `<option value="${l}" ${st.loader === l ? 'selected' : ''}>${LOADER_NAME[l]}</option>`).join('')}</select>` : ''}
      ${sortable ? `<select class="field" id="ss">${[['relevance', 'По релевантности'], ['downloads', 'По загрузкам'], ['updated', 'По обновлению'], ['newest', 'Новые']].map(([v, l]) => `<option value="${v}" ${st.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
      ${srcs.length > 1 ? `<div class="seg" id="src">${srcs.map((x) => `<button data-s="${x}" class="${st.source === x ? 'on' : ''}">${SOURCE_LABEL[x]}</button>`).join('')}</div>` : ''}
    </div>
    <div class="results" id="res"></div>
    <div class="more" id="more"></div>`;
  paintIcons(el);
  $('#openFolder').onclick = async () => {
    const err = await api.invoke('shell:openGameFolder', { dest: destFor(st.type, st.mc, st.loader), type: st.type });
    if (err) toast('Не удалось открыть папку: ' + err, 'error', 5000);
  };
  $$('.type-tab', el).forEach((b) => (b.onclick = () => {
    if (st.type === b.dataset.t) return;
    st.type = b.dataset.t; st.category = null;
    // сбрасываем старую выдачу — иначе рисовались результаты прошлого типа
    st.hits = []; st.total = 0; st.error = null; st.page = 0; st.dirty = true;
    renderSearch();
  }));
  $('#sq').oninput = (e) => { st.query = e.target.value; clearTimeout(searchTimer); searchTimer = setTimeout(() => runSearch(true), 350); };
  $('#sv').onchange = (e) => { st.mc = e.target.value || null; st.mcTouched = true; runSearch(true); };
  if ($('#sl')) $('#sl').onchange = (e) => { st.loader = e.target.value; st.loaderTouched = true; runSearch(true); };
  if ($('#ss')) $('#ss').onchange = (e) => { st.sort = e.target.value; runSearch(true); };
  if ($('#src')) $('#src').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b && st.source !== b.dataset.s) { st.source = b.dataset.s; st.category = null; st.hits = []; st.total = 0; st.dirty = true; renderSearch(); } };
  drawCats();
  if (st.hits.length && !st.dirty) drawResults(); else runSearch(true);
}
// ───────────── Тематики: «Все · Оружие · Мобы …» ─────────────
S.cats = {};
async function drawCats() {
  const st = S.search, row = $('#catRow');
  if (!row) return;
  const key = `${st.source}:${st.type}`;
  const paint = () => {
    const cats = S.cats[key] || [];
    if (!cats.length) { row.innerHTML = ''; row.style.display = 'none'; return; }
    row.style.display = '';
    row.innerHTML = `<span class="lbl">Тематика:</span><button class="chip ${st.category ? '' : 'on'}" data-c="">Все</button>` +
      cats.map((c) => `<button class="chip ${st.category === c.id ? 'on' : ''}" data-c="${esc(c.id)}">${esc(c.label)}</button>`).join('');
    $$('.chip', row).forEach((b) => (b.onclick = () => {
      const v = b.dataset.c || null;
      if (v === st.category) return;
      st.category = v;
      $$('.chip', row).forEach((x) => x.classList.toggle('on', x === b));
      runSearch(true);
    }));
  };
  if (S.cats[key]) return paint();
  row.innerHTML = ''; row.style.display = 'none';
  const r = await api.invoke('projects:categories', { source: st.source, type: st.type });
  if (r.ok) S.cats[key] = r.cats;
  if (`${S.search.source}:${S.search.type}` === key) paint(); // пока грузили, могли переключить вкладку
}
const FOLDER_LABEL = { optifine: 'Папка модов', mod: 'Папка модов', resourcepack: 'Папка ресурс-паков', shader: 'Папка шейдеров', datapack: 'Папка миров', map: 'Папка миров', modpack: 'Папка сборок' };
let searchSeq = 0;
const PAGE_SIZE = 20; // как в main.js (limit)
function pagerHtml(cur, total) {
  const nums = new Set([0, total - 1, cur - 2, cur - 1, cur, cur + 1, cur + 2]);
  const list = [...nums].filter((n) => n >= 0 && n < total).sort((a, b) => a - b);
  let out = `<button class="btn pg" data-pg="${cur - 1}" ${cur === 0 ? 'disabled' : ''}>${icon('chevron')}</button>`;
  let prev = -1;
  for (const n of list) {
    if (n - prev > 1) out += '<span class="pg-gap">…</span>';
    out += `<button class="btn pg ${n === cur ? 'on' : ''}" data-pg="${n}">${n + 1}</button>`;
    prev = n;
  }
  out += `<button class="btn pg" data-pg="${cur + 1}" ${cur >= total - 1 ? 'disabled' : ''}>${icon('chevron')}</button>`;
  return out;
}
function gotoPage(n) {
  const st = S.search;
  if (n < 0 || n === st.page || st.loading) return;
  st.page = n; st.hits = [];
  const pg = $('#page-search'); if (pg) pg.scrollTop = 0;
  runSearch(false);
}
async function runSearch(reset) {
  const st = S.search;
  if (reset) { st.page = 0; st.hits = []; st.total = 0; }
  st.loading = true; st.dirty = false; st.error = null;
  const my = ++searchSeq; // ответы устаревших запросов выбрасываем
  drawResults();
  const [r, onDisk] = await Promise.all([api.invoke('projects:search', { type: st.type, query: st.query, mc: st.mc, loader: st.loader, sort: st.sort, source: st.source, page: st.page, category: st.category }), loadInstalled()]);
  if (my !== searchSeq) return;
  st.onDisk = onDisk;
  st.loading = false;
  if (!r.ok) { st.error = r.error; st.keyError = !!r.keyError; st.total = 0; }
  else { st.error = null; st.total = r.total; st.hits = r.hits; }
  drawResults();
}
function drawResults() {
  const st = S.search;
  const res = $('#res'), more = $('#more');
  if (!res) return;
  if (st.loading && !st.hits.length) { res.innerHTML = '<div class="empty">Ищу…</div>'; more.innerHTML = ''; return; }
  if (st.error) { res.innerHTML = `<div class="empty">${esc(st.error)}${st.keyError ? '<br><br><button class="btn primary" id="toSet">Открыть настройки</button>' : ''}</div>`; more.innerHTML = ''; const b = $('#toSet'); if (b) b.onclick = () => { S.setTab = 'catalog'; go('settings'); }; return; }
  if (!st.hits.length) { res.innerHTML = '<div class="empty">Ничего не нашлось. Попробуй другой запрос или версию.</div>'; more.innerHTML = ''; return; }
  res.innerHTML = st.hits.map((h, i) => {
    const key = h.source + ':' + h.id;
    const done = isInstalled(h);
    const hasInfo = true;
    return `<div class="res" data-i="${i}">
      <div class="pic" ${h.icon ? `style="background-image:url('${esc(h.icon)}')"` : ''}>${h.icon ? '' : icon('cube')}</div>
      <div class="info"><b>${esc(h.title)}</b><span class="by">${esc(h.author)}</span><p>${esc(h.description)}</p>
        <div class="meta">${h.downloads != null ? `<span>${icon('download').replace('class="ico"', 'class="ico" style="width:12px;height:12px;vertical-align:-1px"')} ${fmtNum(h.downloads)}</span>` : ''}<span class="src">${SOURCE_LABEL[h.source] || h.source}</span></div></div>
      <div class="res-act">${hasInfo ? `<button class="btn res-info" data-act="info" title="Информация" aria-label="Информация">${icon('info')}</button>` : ''}<button class="btn ${done ? 'done' : ''}" data-act="inst">${done ? icon('check') + 'Установлено' : h.source === 'inside' && st.type === 'modpack' ? icon('external') + 'Открыть' : icon('download') + (st.type === 'modpack' ? 'Добавить' : 'Установить')}</button></div>
    </div>`;
  }).join('');
  const pages = Math.min(Math.ceil(st.total / PAGE_SIZE), 500);
  more.innerHTML = pages > 1 ? pagerHtml(st.page, pages) : '';
  $$('[data-pg]', more).forEach((b) => (b.onclick = () => gotoPage(+b.dataset.pg)));
  $$('.res .btn[data-act=info]', res).forEach((b) => (b.onclick = () => showHitInfo(S.search.hits[+b.closest('.res').dataset.i])));
  $$('.res .btn[data-act=inst]', res).forEach((b) => (b.onclick = () => (b.classList.contains('done') ? toast('Уже установлено в эту версию', 'ok', 2500) : installHit(S.search.hits[+b.closest('.res').dataset.i], b))));
}
// Окно «Инфо» у проекта в поиске: сразу показываем то, что уже есть, остальное подгружаем из каталога
async function showHitInfo(h) {
  if (!h) return;
  const st = S.search;
  const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };
  const row = (k, v) => (v ? `<span>${k}</span><b>${esc(v)}</b>` : '');
  const paint = (box, x) => {
    const cats = (x.categories || []).slice(0, 8);
    const kv = [
      row('Загрузки', h.downloads != null ? fmtNum(h.downloads) : ''),
      row('Подписчики', x.followers ? fmtNum(x.followers) : ''),
      row('Версии игры', x.versions),
      row('Загрузчики', (x.loaders || []).join(', ')),
      row('Где работает', x.side),
      row('Обновлено', x.updated ? fmtDate(x.updated) : ''),
      row('Создано', x.published ? fmtDate(x.published) : ''),
      row('Лицензия', x.license),
    ].join('');
    box.innerHTML = (kv ? `<div class="ii-kv">${kv}</div>` : '') + (cats.length ? `<div class="im-tags ii-cats">${cats.map((c) => `<i class="tag mute">${esc(c)}</i>`).join('')}</div>` : '');
  };
  openOverlay((ov, close) => {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal info-modal">
      <div class="im-head">
        <span class="im-ico">${h.icon && /^https:/.test(h.icon) ? `<img src="${esc(h.icon)}" alt="" />` : icon((TYPES.find((t) => t.id === st.type) || {}).icon || 'puzzle')}</span>
        <div class="im-t"><h3>${esc(h.title)}</h3><div class="im-tags"><i class="tag">${esc(SOURCE_LABEL[h.source] || h.source)}</i>${h.author ? `<i class="tag mute">${esc(h.author)}</i>` : ''}</div></div>
      </div>
      <div class="im-desc">${h.description ? esc(h.description) : '<span class="muted">У проекта нет описания.</span>'}</div>
      <div id="iiBody" class="ii-body"><span class="muted">Загружаю подробности…</span></div>
      <div class="foot">${h.url ? `<button class="btn" data-url="${esc(h.url)}">Страница проекта</button>` : ''}<i class="grow"></i><button class="btn" data-v="">Закрыть</button></div></div>`;
    ov.appendChild(bg);
    paintIcons(bg);
    const box = bg.querySelector('#iiBody');
    if (h.source === 'modrinth' || h.source === 'curseforge') {
      api.invoke('projects:info', { source: h.source, id: h.id }).then((r) => {
        if (!box.isConnected) return;
        if (r && r.ok) paint(box, r.info); else box.innerHTML = `<span class="muted">Не удалось загрузить подробности.</span>`;
      }).catch(() => { if (box.isConnected) box.innerHTML = '<span class="muted">Не удалось загрузить подробности.</span>'; });
    } else paint(box, {});
    bg.addEventListener('click', (e) => {
      const u = e.target.closest('[data-url]');
      if (u) return api.invoke('shell:openUrl', u.dataset.url);
      if (e.target.closest('[data-v]') || e.target === bg) close();
    });
  });
}
// Папка, в которую ставится (и в которой ищется «установлено») текущий тип проектов: та же логика, что и при установке
function searchDest() {
  const st = S.search;
  let mc = st.mc, loader = st.loader;
  if (S.selection.kind === 'instance') {
    const inst = S.instances.find((i) => i.id === S.selection.id);
    if (inst) { mc = inst.mc; if (st.type === 'mod') loader = inst.loader; }
  }
  return destFor(st.type, mc, st.type === 'optifine' ? 'forge' : loader);
}
const scopeOf = (type, d) => (type === 'modpack' ? 'modpack' : `${type}|${d.kind === 'instance' ? 'i:' + d.id : d.kind + '-' + d.mc}`);
async function loadInstalled() {
  const st = S.search;
  try {
    const r = await api.invoke('projects:installed', { dest: searchDest(), type: st.type });
    return new Set(r && r.keys ? r.keys : []);
  } catch (e) { return new Set(); }
}
const destMc = (d) => (d.kind === 'instance' ? ((S.instances.find((i) => i.id === d.id) || {}).mc || null) : d.mc);
const isInstalled = (h) => { if (h.source === 'optifine' && h.mc !== destMc(searchDest())) return false; const k = h.source + ':' + h.id; return S.search.onDisk.has(k) || S.search.installed.has(scopeOf(S.search.type, searchDest()) + '|' + k); };
// Куда ставить проект: у каждой версии и загрузчика своя папка игры
function destFor(type, mc, loader) {
  const sel = S.selection;
  if (sel.kind === 'instance') return sel;
  if (type === 'optifine') return { kind: 'forge', mc: mc || sel.mc }; // OptiFine ставится как мод в Forge
  if (type === 'mod') return { kind: isLoader(loader) ? loader : sel.kind, mc: mc || sel.mc };
  if (type === 'resourcepack' || type === 'shader') return { kind: sel.kind, mc: mc || sel.mc };
  return sel; // датапаки и карты — в миры выбранной версии
}
const profName = (d) => (d.kind === 'instance' ? 'сборку' : `профиль ${isLoader(d.kind) ? LOADER_NAME[d.kind] : 'Vanilla'} ${d.mc}`);
async function installHit(h, btn) {
  const st = S.search;
  const isOF = h.source === 'optifine';
  if (h.source === 'inside' && st.type === 'modpack') { api.invoke('shell:openUrl', h.url); return; }
  let world = null;
  if (st.type === 'datapack') {
    const worlds = await api.invoke('saves:list', S.selection);
    if (!worlds.length) return toast('Нет миров. Создай мир в игре, затем установи датапак.', 'warn', 6000);
    world = await modal({ title: 'В какой мир установить?', text: 'Датапаки ставятся внутрь конкретного мира.', items: worlds });
    if (!world) return;
  }
  // для сборки и выбранной версии берём её собственные версию и загрузчик
  let mc = isOF ? h.mc : st.mc, loader = isOF ? 'forge' : st.loader;
  if (S.selection.kind === 'instance') {
    const inst = S.instances.find((i) => i.id === S.selection.id);
    if (inst) {
      if (isOF && inst.mc !== h.mc) return toast(`Выбранная сборка на Minecraft ${inst.mc}, а эта сборка OptiFine для ${h.mc}. Выбери подходящую версию в списке.`, 'warn', 7000);
      mc = inst.mc; if (st.type === 'mod') loader = inst.loader;
    }
  } else if ((st.type === 'mod' || isOF) && S.selection.kind !== 'vanilla' && S.selection.kind !== loader) {
    // мод под другой загрузчик не будет работать в выбранной версии
    const go = await modal({ title: 'Загрузчик не совпадает', text: `Выбрана версия на ${LOADER_NAME[S.selection.kind]}, а мод ищется для ${LOADER_NAME[loader] || loader}. Переключить запуск на ${LOADER_NAME[loader] || loader}?`, ok: 'Переключить и установить', cancel: 'Отмена' });
    if (go !== '__ok') return;
  }
  const dest = destFor(st.type, mc, loader);
  S.installing = true;
  btn.classList.add('busy'); btn.disabled = true; btn.textContent = 'Устанавливаю…';
  const r = await api.invoke('projects:install', { source: h.source, id: h.id, type: st.type, mc, loader, world, selection: S.selection, dest, meta: { description: h.description, icon: h.icon, url: h.url, author: h.author, source: h.source } });
  S.installing = false; drawProgress(null);
  btn.classList.remove('busy'); btn.disabled = false;
  if (r.cancelled) { btn.innerHTML = icon('download') + 'Установить'; return toast('Установка отменена', 'ok', 3000); }
  if (!r.ok) { btn.innerHTML = icon('download') + 'Установить'; return failToast(r, 9000); }
  st.onDisk.add(h.source + ':' + h.id);
  st.installed.add(scopeOf(st.type, dest) + '|' + h.source + ':' + h.id); // для датапаков и сборок, которых нет в папках модов/паков
  btn.className = 'btn done'; btn.innerHTML = icon('check') + 'Установлено';
  const warns = (r.files || []).filter((f) => f.warn).map((f) => f.name);
  const okFiles = (r.files || []).filter((f) => !f.warn).length;
  toast(`«${h.title}» установлено` + (okFiles > 1 ? ` (+${okFiles - 1} зависимостей)` : ''), 'ok');
  warns.forEach((w) => toast(w, 'warn', 8000));
  if (r.instance && warns.length) toast('Часть файлов сборки не скачалась: лаунчер попробует докачать их перед запуском', 'warn', 9000);
  if (r.instance) {
    S.instances = await api.invoke('instances:list');
    await setSelection({ kind: 'instance', id: r.instance.id });
    toast('Сборка выбрана в списке версий — можно играть', 'ok', 6000);
  } else if (dest.kind !== 'instance' && (S.selection.kind !== dest.kind || S.selection.mc !== dest.mc)) {
    if (st.type === 'mod' || isOF) {
      await setSelection(dest);
      toast(`${isOF ? 'OptiFine' : 'Мод'} установлен в ${profName(dest)}. Запуск переключён на него.`, 'ok', 6000);
    } else toast(`Установлено в ${profName(dest)}`, 'ok', 5000);
  }
}

// ───────────── Контент выбранной версии ─────────────
// Как на Modrinth: у каждой версии/загрузчика/сборки свой список модов, шейдеров и ресурс-паков.
const CT_TABS = [['all', 'Всё', 'pack'], ['mod', 'Моды', 'puzzle'], ['shader', 'Шейдеры', 'cube'], ['resourcepack', 'Ресурс-паки', 'brush']];
const CT_ICON = { mod: 'puzzle', shader: 'cube', resourcepack: 'brush' };
S.content = { tab: 'all', q: '', sort: 'name', items: [], loading: false, error: null };
let contentSeq = 0;
const fmtSize = (b) => (!b ? '' : b >= 1048576 ? (b / 1048576).toFixed(1).replace('.0', '') + ' МБ' : Math.max(1, Math.round(b / 1024)) + ' КБ');
function renderContent() {
  const ct = S.content;
  const el = $('#page-content');
  el.innerHTML = `
    <div class="skin-head"><div class="page-head"><h1>Контент</h1><p>Проекты версии <b class="ct-ver-name">${esc(selFull())}</b>. У каждой версии и загрузчика свой набор. Сменить версию можно слева внизу.</p></div>
    <button class="btn" id="ctFolder">${icon('folder')}Открыть папку</button></div>
    <div class="type-tabs" id="ctTabs"></div>
    <div class="filters">
      <div class="search-box">${icon('search')}<input class="field" id="ctQ" placeholder="Поиск среди установленных…" value="${esc(ct.q)}" /></div>
      <select class="field" id="ctSort">${[['name', 'Название (А–Я)'], ['name_desc', 'Название (Я–А)'], ['newest', 'Сначала новые']].map(([v, l]) => `<option value="${v}" ${ct.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn" id="ctAdd">${icon('plus')}Добавить файлы</button>
      <button class="btn primary" id="ctFind">${icon('search')}Найти проекты</button>
    </div>
    <div class="ct-list" id="ctList"></div>`;
  paintIcons(el);
  $('#ctFolder').onclick = async () => {
    const type = ct.tab === 'all' ? 'mod' : ct.tab;
    const err = await api.invoke('shell:openGameFolder', { dest: S.selection, type });
    if (err) toast('Не удалось открыть папку: ' + err, 'error', 5000);
  };
  $('#ctQ').oninput = (e) => { ct.q = e.target.value; drawContent(); };
  $('#ctSort').onchange = (e) => { ct.sort = e.target.value; drawContent(); };
  $('#ctFind').onclick = () => {
    const st = S.search;
    st.type = ct.tab === 'all' ? 'mod' : ct.tab;
    st.page = 0; st.hits = []; st.total = 0; st.error = null; st.dirty = true;
    go('search');
  };
  $('#ctAdd').onclick = async (e) => {
    let type = ct.tab;
    if (type === 'all') {
      type = await menuAt(e.currentTarget, `<button class="it" data-v="mod">${icon('puzzle')}Моды (.jar)</button><button class="it" data-v="shader">${icon('cube')}Шейдеры (.zip)</button><button class="it" data-v="resourcepack">${icon('brush')}Ресурс-паки (.zip)</button>`);
      if (!type) return;
    }
    const r = await api.invoke('content:add', { sel: S.selection, type });
    if (!r.ok) return toast('Не удалось добавить: ' + r.error, 'error', 5000);
    if (r.added) { toast(`Добавлено файлов: ${r.added}`, 'ok', 3000); loadContent(); }
  };
  loadContent();
}
async function loadContent() {
  const ct = S.content;
  if (!selMc() && S.selection.kind !== 'instance') { ct.items = []; return drawContent(); }
  const my = ++contentSeq;
  ct.loading = true; ct.error = null;
  drawContent();
  const r = await api.invoke('content:list', S.selection);
  if (my !== contentSeq) return;
  ct.loading = false;
  if (r.ok) ct.items = r.items; else { ct.items = []; ct.error = r.error; }
  drawContent();
}
// Окно «Инфо» у файла в «Контенте»: данные из самого файла, а если проект опознан — ещё и с Modrinth / CurseForge
const CT_KIND = { mod: 'Мод', resourcepack: 'Ресурс-пак', shader: 'Шейдер-пак' };
async function showContentInfo(it) {
  const fmtDate = (d) => { try { return new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };
  const row = (k, v) => (v ? `<span>${k}</span><b>${esc(v)}</b>` : '');
  const kvHtml = (arr) => { const h = arr.join(''); return h ? `<div class="ii-kv">${h}</div>` : ''; };
  const sel = (id) => document.querySelector(id);
  openOverlay((ov, close) => {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal info-modal">
      <div class="im-head">
        <span class="im-ico">${it.icon ? `<img src="${esc(it.icon)}" alt="" style="image-rendering:pixelated" />` : icon(CT_ICON[it.type] || 'puzzle')}</span>
        <div class="im-t"><h3>${esc(it.title)}</h3><div class="im-tags"><i class="tag">${CT_KIND[it.type] || 'Файл'}</i>${it.enabled ? '' : '<i class="tag warn">Выключен</i>'}${it.version ? `<i class="tag mute">${esc(it.version)}</i>` : ''}</div></div>
      </div>
      <div id="ciBody"><span class="muted" style="font-size:13px">Читаю файл…</span></div>
      <div id="ciRemote"></div>
      <div class="foot"><button class="btn" id="ciReveal" style="display:none">Показать в папке</button><button class="btn" id="ciPage" style="display:none">Страница проекта</button><i class="grow"></i><button class="btn" data-v="">Закрыть</button></div></div>`;
    ov.appendChild(bg);
    paintIcons(bg);
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-v]')) close(); });
    const body = bg.querySelector('#ciBody'), rem = bg.querySelector('#ciRemote');
    api.invoke('content:info', { sel: S.selection, type: it.type, file: it.file }).then((r) => {
      if (!body.isConnected) return;
      if (!r || !r.ok) { body.innerHTML = `<span class="muted">Не удалось прочитать файл: ${esc((r && r.error) || '')}</span>`; return; }
      const x = r.info, d = x.details || {};
      body.innerHTML = (d.description ? `<div class="im-desc">${esc(d.description)}</div>` : '') + kvHtml([
        row('Название', d.name && d.name !== it.title ? d.name : ''),
        row('Версия', d.version || it.version),
        row('ID мода', d.id),
        row('Загрузчик', d.loader),
        row('Для игры', d.mcRange),
        row('Формат пака', d.packFormat),
        row('Авторы', (d.authors || []).slice(0, 6).join(', ') || it.author),
        row('Лицензия', d.license),
        row('Файл', x.file),
        row(x.isDir ? 'Размер (папка)' : 'Размер', x.size ? fmtSize(x.size) : ''),
        row('Изменён', fmtDate(x.modified)),
        row('Статус', x.enabled ? 'Включён' : 'Выключен'),
      ]);
      const rv = bg.querySelector('#ciReveal');
      rv.style.display = ''; rv.onclick = () => api.invoke('file:reveal', x.path);
      const page = d.homepage && /^https?:\/\//i.test(d.homepage) ? d.homepage : '';
      const url = (x.remote && x.remote.url) || page;
      if (url) { const pb = bg.querySelector('#ciPage'); pb.style.display = ''; pb.onclick = () => api.invoke('shell:openUrl', url); }
      if (x.remote) {
        const label = x.remote.source === 'modrinth' ? 'Modrinth' : 'CurseForge';
        rem.innerHTML = `<div class="ci-sec">На ${label}</div><div id="ciRemBody"><span class="muted" style="font-size:13px">Загружаю…</span></div>`;
        api.invoke('projects:info', { source: x.remote.source, id: x.remote.id }).then((pr) => {
          const box = rem.querySelector('#ciRemBody');
          if (!box) return;
          if (!pr || !pr.ok) { box.innerHTML = '<span class="muted" style="font-size:13px">Не удалось загрузить данные проекта.</span>'; return; }
          const p = pr.info, cats = (p.categories || []).slice(0, 8);
          box.innerHTML = kvHtml([
            row('Загрузки', p.downloads != null ? fmtNum(p.downloads) : ''),
            row('Подписчики', p.followers ? fmtNum(p.followers) : ''),
            row('Версии игры', p.versions),
            row('Загрузчики', (p.loaders || []).join(', ')),
            row('Обновлено', p.updated ? fmtDate(p.updated) : ''),
            row('Лицензия', p.license),
          ]) + (cats.length ? `<div class="im-tags ii-cats">${cats.map((c) => `<i class="tag mute">${esc(c)}</i>`).join('')}</div>` : '');
        }).catch(() => {});
      }
    }).catch(() => { if (body.isConnected) body.innerHTML = '<span class="muted">Не удалось прочитать файл.</span>'; });
  });
}
function drawContent() {
  const ct = S.content;
  const list = $('#ctList'), tabs = $('#ctTabs');
  if (!list) return;
  const count = (t) => ct.items.filter((i) => t === 'all' || i.type === t).length;
  tabs.innerHTML = CT_TABS.map(([id, l, ic]) => `<button class="type-tab ${ct.tab === id ? 'on' : ''}" data-t="${id}">${icon(ic)}${l}<em class="ct-n">${count(id)}</em></button>`).join('');
  $$('.type-tab', tabs).forEach((b) => (b.onclick = () => { ct.tab = b.dataset.t; drawContent(); }));
  if (ct.loading) { list.innerHTML = '<div class="empty">Загружаю…</div>'; return; }
  if (ct.error) { list.innerHTML = `<div class="empty">${esc(ct.error)}</div>`; return; }
  const q = ct.q.trim().toLowerCase();
  const rows = ct.items
    .filter((i) => (ct.tab === 'all' || i.type === ct.tab) && (!q || (i.title + ' ' + i.file + ' ' + i.author).toLowerCase().includes(q)))
    .sort((a, b) => (ct.sort === 'newest' ? b.added - a.added : ct.sort === 'name_desc' ? b.title.localeCompare(a.title) : a.title.localeCompare(b.title)));
  if (!rows.length) {
    list.innerHTML = `<div class="empty">${ct.items.length && (q || ct.tab !== 'all') ? 'Ничего не найдено.' : 'Здесь пока пусто. Нажми «Найти проекты» или «Добавить файлы».'}</div>`;
    return;
  }
  list.innerHTML = rows.map((it, n) => `<div class="ct-row ${it.enabled ? '' : 'off'}" data-n="${n}">
      <div class="pic" ${it.icon ? `style="background-image:url('${esc(it.icon)}')"` : ''}>${it.icon ? '' : icon(CT_ICON[it.type])}</div>
      <div class="ct-name"><b>${esc(it.title)}</b><span>${esc(it.author)}</span></div>
      <div class="ct-ver"><b>${esc(it.version || '—')}</b><span title="${esc(it.file)}">${esc(it.file)}${it.size ? ' · ' + fmtSize(it.size) : ''}</span></div>
      <div class="ct-act">
        <button class="btn ct-info" data-a="info" title="Информация" aria-label="Информация">${icon('info')}</button>
        <button class="toggle ${it.enabled ? 'on' : ''}" data-a="tg" role="switch" aria-checked="${it.enabled}" title="${it.enabled ? 'Выключить' : 'Включить'}"></button>
        <button class="btn ct-del" data-a="del" title="Удалить">${icon('trash')}</button>
      </div>
    </div>`).join('');
  $$('.ct-row', list).forEach((row) => {
    const it = rows[+row.dataset.n];
    $('[data-a=info]', row).onclick = () => showContentInfo(it);
    $('[data-a=tg]', row).onclick = async () => {
      const r = await api.invoke('content:toggle', { sel: S.selection, type: it.type, file: it.file });
      if (!r.ok) return toast(r.error, 'error', 4000);
      it.file = r.file; it.enabled = !it.enabled;
      drawContent();
    };
    $('[data-a=del]', row).onclick = async () => {
      const ok = await modal({ title: 'Удалить проект?', text: `«${it.title}» будет удалён из этой версии (${it.file}).`, ok: 'Удалить' });
      if (ok !== '__ok') return;
      const r = await api.invoke('content:delete', { sel: S.selection, type: it.type, file: it.file });
      if (!r.ok) return toast('Не удалось удалить: ' + r.error, 'error', 5000);
      ct.items = ct.items.filter((x) => x !== it);
      drawContent();
    };
  });
}

// ───────────── Настройки ─────────────
const SET_TABS = [['general', 'Основные', 'gear'], ['appearance', 'Оформление', 'shirt'], ['game', 'Игра', 'play'], ['catalog', 'Каталог', 'search'], ['data', 'Данные', 'folder']];
function row(label, desc, ctl) { return `<div class="set-row"><div class="lbl"><b>${label}</b><span>${desc}</span></div><div class="ctl">${ctl}</div></div>`; }
function renderSettings() {
  const s = S.settings;
  const tab = S.setTab;
  let body = '';
  if (tab === 'appearance') {
    const curT = findTheme(s.theme);
    body = `<div class="set-group"><h3>Зимний режим</h3>
      ${row('Зимний режим', 'Снег и зимний фон как на сайте RUBIX. Цветовая схема остаётся любой.', `<button class="toggle ${s.winter ? 'on' : ''}" id="winterTg" role="switch" aria-checked="${!!(s.winter)}"></button>`)}
      ${s.winter ? row('Зимний фон', 'Ночные горы и ёлки вместо стандартного и вашего фона. Выключите зимний режим или этот переключатель, и вернётся ваш фон.', `<button class="toggle ${s.winterBg !== false ? 'on' : ''}" id="winterBgTg" role="switch" aria-checked="${!!(s.winterBg !== false)}"></button>`) + row('Снег', 'Снежинки поверх лаунчера. Включить и выключить снег можно и кнопкой ❄ в шапке. В режиме для слабых ПК снег не идёт.', `<button class="toggle ${s.snow !== false ? 'on' : ''}" id="snowTg" role="switch" aria-checked="${!!(s.snow !== false)}"></button>`) : ''}
    </div>
    <div class="set-group"><h3>Цветовая схема</h3>
      <div class="theme-grid">${THEMES.map((t) => `<button class="theme-tile ${curT.id === t.id ? 'on' : ''}" data-theme="${t.id}"><div class="theme-pic" style="background-image:url('../assets/themes/${t.id}.jpg')"></div><span>${t.name}</span></button>`).join('')}</div>
    </div>
    <div class="set-group"><h3>Интерфейс</h3>
      ${row('Свой цвет', 'Любой оттенок: интерфейс и картинки подстроятся под него.', `<div class="theme-custom"><input type="color" id="themeColor" value="${curT.c}" /><button class="btn" id="themeReset">Сбросить</button></div>`)}
      ${row('Шрифт', 'Шрифт интерфейса лаунчера.', `<select class="field" id="setFont">${FONTS.map((f) => `<option value="${f.id}" ${(s.font || 'segoe') === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}</select>`)}
      ${row('Скругления', 'Насколько закруглены кнопки и панели.', `<div class="seg" id="setRadius">${RADII.map((r) => `<button data-rad="${r.id}" class="${(s.radius || 'normal') === r.id ? 'on' : ''}">${r.name}</button>`).join('')}</div>`)}
      ${row('Режим для слабых ПК', 'Без анимаций, размытия и теней: лаунчер работает плавнее на слабом железе.', `<button class="toggle ${s.lowEnd ? 'on' : ''}" id="lowEndTg" role="switch" aria-checked="${!!s.lowEnd}"></button>`)}
    </div>
    <div class="set-group"><h3>Фон лаунчера</h3>
      ${row('Свой фон', 'Любая картинка (PNG, JPG, WebP). Пока включён зимний фон, он показывается поверх неё. Выключите зимний режим, и вернётся ваша картинка. «Убрать» удаляет её.', `<div class="theme-custom"><button class="btn" id="bgPick">${s.bgImage ? 'Заменить' : 'Выбрать картинку'}</button>${s.bgImage ? '<button class="btn" id="bgClear">Убрать</button>' : ''}</div>`)}
      ${(s.bgImage || (s.winter && s.winterBg !== false)) ? row('Затемнение', 'Чтобы текст и кнопки хорошо читались.', `<input type="range" class="range" id="bgDim" min="0" max="90" step="5" value="${s.bgDim == null ? 55 : s.bgDim}" />`) + row('Размытие', 'Мягкий фон не отвлекает от интерфейса.', `<input type="range" class="range" id="bgBlur" min="0" max="20" step="1" value="${s.bgBlur || 0}" />`) : ''}
    </div>`;
  } else if (tab === 'general') {
    body = `<div class="set-group"><h3>Запуск</h3>
      ${s.discordReady ? row('Статус в Discord', 'Показывать в профиле Discord, что ты играешь через RUBIX.', `<button class="toggle ${s.discordRpc ? 'on' : ''}" data-tg="discordRpc" role="switch" aria-checked="${!!s.discordRpc}"></button>`) : ''}
      ${row('Сворачивать при запуске игры', 'Лаунчер вернётся, когда игра закроется.', `<button class="toggle ${s.minimizeOnLaunch ? 'on' : ''}" data-tg="minimizeOnLaunch" role="switch" aria-checked="${!!s.minimizeOnLaunch}"></button>`)}
    </div>
    <div class="set-group"><h3>Аккаунт</h3>
      ${row(s.account ? esc(s.account.name) : 'Не выполнен вход', s.account ? (s.account.type === 'elyby' ? 'Аккаунт Ely.by.' : s.account.type === 'offline' ? 'Офлайн-аккаунт: только ник, без проверки лицензии.' : 'Microsoft-аккаунт с лицензией Minecraft.') : 'Войди через Microsoft, Ely.by или просто по нику, чтобы играть.', s.account ? `<button class="btn danger" id="setLogout">Выйти</button>` : `<button class="btn primary" id="setLogin">Войти</button>`)}
    </div>`;
  } else if (tab === 'game') {
    const maxRam = Math.max(4096, Math.floor((S.sys.totalMemMB - 1536) / 512) * 512);
    const gpus = S.sys.gpus || [];
    body = `<div class="set-group"><h3>Память</h3>
      ${row('Выделенная память', `Для ванили хватит 3–4 ГБ, для больших сборок 6–10 ГБ. Доступно в системе: ${(S.sys.totalMemMB / 1024).toFixed(0)} ГБ.`, `<input type="range" id="ram" min="1024" max="${maxRam}" step="512" value="${Math.min(s.ram, maxRam)}" /><span class="ram-val" id="ramVal">${(Math.min(s.ram, maxRam) / 1024).toFixed(1).replace('.0', '')} ГБ</span>`)}
      ${row('Оптимизированная сборка мусора', 'Флаги G1GC для тяжёлых сборок: меньше фризов при большом числе модов.', `<button class="toggle ${s.optimizedGC ? 'on' : ''}" data-tg="optimizedGC" role="switch" aria-checked="${!!s.optimizedGC}"></button>`)}
      ${row('Авто-настройка под сборку', 'Лаунчер сам подбирает память и JVM-аргументы под версию игры, загрузчик и число модов.', `<button class="toggle ${s.autoJvm !== false ? 'on' : ''}" data-tg="autoJvm" role="switch" aria-checked="${s.autoJvm !== false}"></button>`)}
      ${row('Свои аргументы JVM', 'Необязательно. Например: -XX:+UseZGC', `<input class="field" type="text" id="jvmArgs" placeholder="Нет" value="${esc(s.jvmArgs)}" />`)}
    </div>
    <div class="set-group"><h3>Видеокарта</h3>
      ${row('Видеокарта для игры', `Как «Параметры Windows → Графика»: лаунчер ставит предпочтение для javaw.exe.${gpus.length ? `<div class="gpu-list">Найдено: ${gpus.map(esc).join(' · ')}</div>` : ''}`, `<select class="field" id="gpuMode"><option value="auto" ${s.gpu === 'auto' ? 'selected' : ''}>Системная (авто)</option><option value="integrated" ${s.gpu === 'integrated' ? 'selected' : ''}>Встроенная</option><option value="discrete" ${s.gpu === 'discrete' ? 'selected' : ''}>Дискретная</option></select>`)}
    </div>
    <div class="set-group"><h3>Java</h3>
      ${row('Путь к javaw.exe', 'Оставь пустым — лаунчер сам скачает нужную версию Java, как официальный.', `<input class="field" type="text" id="javaPath" placeholder="Автоматически" value="${esc(s.javaPath)}" />`)}
    </div>`;
  } else if (tab === 'catalog') {
    body = `<div class="set-group"><h3>CurseForge</h3>
      ${row('API-ключ', 'Нужен для поиска проектов в CurseForge. Бесплатный ключ выдаёт console.curseforge.com.', `<input class="field" type="password" id="cfKey" placeholder="Не задан" value="${esc(s.curseforgeKey)}" /><button class="btn" id="cfCheck">Проверить</button>`)}
      ${row('Получить ключ', 'Откроется в браузере.', `<button class="btn" id="cfOpen">Открыть ${icon('external')}</button>`)}
    </div>
    <div class="set-group"><h3>Modrinth</h3>${row('Доступ', 'Работает без ключа.', '<span style="color:var(--ok)">Подключено</span>')}</div>`;
  } else {
    body = `<div class="set-group"><h3>Папки</h3>
      ${row('Папка игры', esc(S.root || ''), `<button class="btn" data-open="root">${icon('folder')}Открыть</button>`)}
      ${row('Профили версий', 'У каждой версии и загрузчика свои моды, ресурс-паки, шейдеры и миры.', `<button class="btn" data-open="profiles">${icon('folder')}Открыть</button>`)}
      ${row('Сборки', 'Каждая сборка со своими модами и мирами.', `<button class="btn" data-open="instances">${icon('folder')}Открыть</button>`)}
    </div>`;
  }
  const el = $('#page-settings');
  el.innerHTML = `<div class="page-head"><h1>Настройки</h1></div>
    <div class="settings-wrap">
      <div class="set-tabs">${SET_TABS.map(([id, l, ic]) => `<button class="${tab === id ? 'on' : ''}" data-tab="${id}">${icon(ic)}${l}</button>`).join('')}</div>
      <div class="set-body">${body}</div>
    </div>`;
  $$('.set-tabs button', el).forEach((b) => (b.onclick = () => { S.setTab = b.dataset.tab; renderSettings(); }));
  if ($('#setFont')) $('#setFont').onchange = (e) => { save({ font: e.target.value }); applyLook(S.settings); };
  $$('[data-rad]', el).forEach((b) => (b.onclick = () => { save({ radius: b.dataset.rad }); applyLook(S.settings); $$('[data-rad]', el).forEach((x) => x.classList.toggle('on', x === b)); }));
  if ($('#lowEndTg')) $('#lowEndTg').onclick = (e) => { save({ lowEnd: !S.settings.lowEnd }); applyLook(S.settings); Snow.sync(); e.currentTarget.classList.toggle('on', !!S.settings.lowEnd); e.currentTarget.setAttribute('aria-checked', !!S.settings.lowEnd); };
  $$('.theme-tile', el).forEach((b) => (b.onclick = () => { applyTheme(b.dataset.theme); save({ theme: b.dataset.theme }); renderSettings(); }));
  if ($('#themeColor')) {
    const pick = $('#themeColor');
    pick.oninput = () => applyTheme(pick.value);
    pick.onchange = () => { applyTheme(pick.value); save({ theme: pick.value }); renderSettings(); };
  }
  if ($('#bgPick')) $('#bgPick').onclick = async () => {
    const res = await api.invoke('bg:pick');
    if (res.ok) { S.settings.bgImage = true; applyBg(res.url); renderSettings(); toast('Фон установлен', 'ok', 2500); }
    else if (!res.cancelled) toast('Не удалось поставить фон: ' + res.error, 'error', 6000);
  };
  if ($('#bgClear')) $('#bgClear').onclick = async () => { await api.invoke('bg:clear'); S.settings.bgImage = false; syncBg(); renderSettings(); };
  ['bgDim', 'bgBlur'].forEach((k) => { const el2 = $('#' + k); if (!el2) return; el2.oninput = () => { S.settings[k] = +el2.value; applyBgLook(); }; el2.onchange = () => save({ [k]: +el2.value }); });
  if ($('#winterTg')) $('#winterTg').onclick = () => { save({ winter: !S.settings.winter }); syncBg(); Snow.sync(); renderSnowBtn(); renderSettings(); };
  if ($('#winterBgTg')) $('#winterBgTg').onclick = () => { save({ winterBg: S.settings.winterBg === false }); syncBg(); renderSettings(); };
  if ($('#snowTg')) $('#snowTg').onclick = () => toggleSnow();
  if ($('#themeReset')) $('#themeReset').onclick = () => { applyTheme(DEFAULT_THEME_ID); save({ theme: DEFAULT_THEME_ID }); renderSettings(); };
  $$('[data-tg]', el).forEach((b) => (b.onclick = () => { const k = b.dataset.tg; save({ [k]: !S.settings[k] }); b.classList.toggle('on', S.settings[k]); b.setAttribute('aria-checked', !!S.settings[k]); }));
  $$('[data-open]', el).forEach((b) => (b.onclick = () => api.invoke('shell:openFolder', b.dataset.open)));
  if ($('#ram')) $('#ram').oninput = (e) => { const v = +e.target.value; $('#ramVal').textContent = (v / 1024).toFixed(1).replace('.0', '') + ' ГБ'; save({ ram: v }); };
  if ($('#jvmArgs')) $('#jvmArgs').onchange = (e) => save({ jvmArgs: e.target.value.trim() });
  if ($('#gpuMode')) $('#gpuMode').onchange = (e) => { save({ gpu: e.target.value }); toast(e.target.value === 'auto' ? 'Видеокарта: выбирает система' : 'Видеокарта применится при следующем запуске игры', 'ok', 3000); };
  if ($('#javaPath')) $('#javaPath').onchange = (e) => save({ javaPath: e.target.value.trim() });
  if ($('#cfCheck')) $('#cfCheck').onclick = async () => {
    const k = $('#cfKey').value.trim().replace(/^x-api-key:\s*/i, '').replace(/^["']+|["']+$/g, '').trim();
    await save({ curseforgeKey: k });
    const r = await api.invoke('cf:check');
    toast(r.text, r.ok ? 'ok' : 'error', 9000);
  };
  if ($('#cfKey')) $('#cfKey').onchange = (e) => { const k = e.target.value.trim().replace(/^x-api-key:\s*/i, '').replace(/^["']+|["']+$/g, '').trim(); e.target.value = k; save({ curseforgeKey: k }); toast('Ключ сохранён', 'ok', 2000); };
  if ($('#cfOpen')) $('#cfOpen').onclick = () => api.invoke('shell:openUrl', 'https://console.curseforge.com/');
  if ($('#setLogin')) $('#setLogin').onclick = async () => { await openAccounts(); renderSettings(); };
  if ($('#setLogout')) $('#setLogout').onclick = async () => { await api.invoke('auth:logout'); S.settings.account = null; renderAccount(); renderSettings(); };
}

// ───────────── О лаунчере ─────────────
async function renderAbout() {
  const i = await api.invoke('app:info');
  $('#page-about').innerHTML = `<div class="about">
    <img src="../assets/logo.png" alt="" /><h1>${esc(i.name)}</h1>
    <p>Лаунчер для Minecraft: Java Edition. Версии, моды, шейдеры, ресурс-паки и сборки в одном окне.</p>
    <div class="kv"><span>Версия</span><b>${esc(i.version)}</b><span>Папка данных</span><b>${esc(i.root)}</b></div>
    <div class="upd-row"><span id="updText"></span><button class="btn" id="updCheck">Проверить обновления</button></div>
    <p style="font-size:12px;margin-top:28px">RUBIX не является официальным продуктом Mojang Studios и не связан с Microsoft. Minecraft — торговая марка Mojang Studios.</p>
  </div>`;
  drawUpdate();
  $('#updCheck').onclick = () => { S.update = { ...S.update, status: 'checking' }; drawUpdate(); api.invoke('update:check').then((u) => { if (u) { S.update = u; drawUpdate(); } }).catch(() => {}); };
}

// ───────────── Обновление лаунчера ─────────────
S.update = { status: 'idle' };
const updLabel = (u) => ({
  dev: 'Проверка обновлений работает в установленной версии лаунчера.',
  idle: 'Ещё не проверялось.',
  checking: 'Проверяю…',
  latest: `✓ Установлена актуальная версия${u.version ? ' (' + u.version + ')' : ''}.`,
  available: `⚠ Требуется обновление: доступна версия ${u.version}.`,
  downloading: `⚠ Требуется обновление${u.version ? ' до ' + u.version : ''}. Скачиваю… ${u.percent || 0}%`,
  ready: S.running ? 'Обновление скачано, установится после выхода из игры.' : 'Обновление скачано, сейчас установится.',
  installing: 'Устанавливаю обновление, лаунчер перезапустится…',
  error: 'Не удалось проверить: ' + (u.error || 'неизвестная ошибка'),
}[u.status] || '');
// Кнопка «Обновить» в шапке: видна только пока есть доступное обновление (проверка раз в час не заставляет её мигать)
function drawUpdBtn() {
  const u = S.update;
  if (u.status === 'available' || u.status === 'downloading' || u.status === 'ready') S.updAvail = { version: u.version, manual: !!u.manual };
  else if (u.status === 'latest' || u.status === 'installing') S.updAvail = null;
  const box = $('#updBtnBox'); if (!box) return;
  const av = S.updAvail;
  if (!av) { box.innerHTML = ''; return; }
  const busy = u.status === 'downloading' || u.status === 'ready';
  if (!box.firstElementChild) {
    box.innerHTML = `<button class="upd-btn" id="updBtn" title="">${icon('download')}<span></span></button>`;
    paintIcons(box);
    $('#updBtn').onclick = () => {
      const cur = S.update;
      if (S.updAvail && S.updAvail.manual) { api.invoke('shell:openUrl', 'https://github.com/Deilgame/Rubix-Launcher/releases/latest'); return; }
      S.updHidden = null; // плашку закрывали кнопкой «Позже»: открываем снова
      if (cur.status === 'available' || cur.status === 'downloading' || cur.status === 'ready') drawUpdate();
      else api.invoke('update:check');
    };
  }
  $('#updBtn span', box).textContent = u.status === 'downloading' ? `Скачиваю ${u.percent || 0}%` : u.status === 'ready' ? 'Установить' : 'Обновить';
  $('#updBtn', box).title = av.version ? `Доступна версия ${av.version}` : 'Доступно обновление';
  $('#updBtn', box).classList.toggle('busy', busy);
}
const fmtSpeed = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' МБ/с' : n > 0 ? Math.max(1, Math.round(n / 1024)) + ' КБ/с' : '—');
function drawUpdate() {
  drawUpdBtn();
  const u = S.update;
  const old = $('#updBar'); if (old) old.remove();
  let box = $('#updModal');
  const live = !u.manual && ['available', 'downloading', 'ready', 'installing'].includes(u.status);
  const show = live && !(u.status === 'available' && S.updHidden === u.version);
  if (!show) { if (box) { box.classList.add('out'); setTimeout(() => { if (box.classList.contains('out')) box.remove(); }, 200); } }
  else {
    const fresh = !box || box.classList.contains('out');
    if (fresh) {
      if (box) box.remove();
      box = document.createElement('div'); box.id = 'updModal'; box.className = 'upd-back';
      // каркас создаётся один раз: дальше меняется только содержимое, поэтому плашка не перерисовывается и не мигает
      box.innerHTML = `<div class="upd-card"><div class="upd-glow"></div>
        <img class="upd-logo" src="../assets/logo.png" alt="" />
        <div class="upd-tag">RUBIX Launcher</div>
        <h2 id="updHead"></h2>
        <div id="updVer"></div>
        <div id="updBody"></div></div>`;
      document.body.appendChild(box);
      box.onclick = (ev) => { if (ev.target === box && S.update.status === 'available') { S.updHidden = S.update.version; drawUpdate(); } };
    }
    const pct = u.percent || 0;
    const stat = u.total ? `${fmtB(u.transferred || 0)} из ${fmtB(u.total)} · ${fmtSpeed(u.speed || 0)}` : 'Подключаюсь…';
    if (box.dataset.state === 'downloading' && u.status === 'downloading') {
      // идёт загрузка: обновляем только полоску и цифры
      $('.upd-progress i', box).style.width = pct + '%';
      $('.upd-pct', box).textContent = pct + '%';
      $('#updStat', box).textContent = stat;
    } else {
      const key = [u.status, u.version, S.running ? 1 : 0].join('|');
      const head = u.status === 'available' ? 'Доступно обновление' : u.status === 'downloading' ? 'Скачиваю обновление' : u.status === 'installing' ? 'Устанавливаю обновление' : 'Обновление готово';
      let body;
      if (u.status === 'available') {
        body = `${u.notes ? `<div class="upd-notes">${esc(u.notes)}</div>` : '<p class="upd-sub">Новая версия лаунчера уже ждёт вас. Обновление займёт меньше минуты, лаунчер перезапустится сам.</p>'}
          <div class="upd-actions"><button class="btn primary lg" id="updGo">Обновить сейчас</button><button class="btn lg" id="updLater">Позже</button></div>`;
      } else if (u.status === 'downloading') {
        body = `<div class="upd-progress"><i style="width:${pct}%"></i></div><div class="upd-stat" id="updStat">${esc(stat)}</div><div class="upd-pct">${pct}%</div><p class="upd-sub">Не закрывайте лаунчер. После загрузки он перезапустится сам.</p>`;
      } else if (u.status === 'installing') {
        body = '<div class="upd-progress ind"><i></i></div><p class="upd-sub">Лаунчер сейчас перезапустится…</p>';
      } else if (S.running) {
        body = '<p class="upd-sub">Обновление скачано. Оно установится после выхода из игры.</p><div class="upd-actions"><button class="btn lg" id="updLater">Хорошо</button></div>';
      } else {
        body = '<p class="upd-sub">Обновление скачано, лаунчер сейчас перезапустится.</p><div class="upd-actions"><button class="btn primary lg" id="updGo">Установить сейчас</button></div>';
      }
      if (box.dataset.key !== key) {
        box.dataset.key = key;
        $('#updHead', box).textContent = head;
        $('#updVer', box).innerHTML = u.version ? `<div class="upd-ver"><span>${esc(u.current || '')}</span><b>→</b><span class="new">${esc(u.version)}</span></div>` : '';
        $('#updBody', box).innerHTML = body;
        const go = $('#updGo', box), later = $('#updLater', box);
        if (go) go.onclick = () => {
          if (S.update.status === 'available') api.invoke('update:download');
          else if (S.running) toast('Сначала закрой игру, потом устанавливай обновление', 'warn', 4000);
          else api.invoke('update:install');
        };
        if (later) later.onclick = () => { S.updHidden = S.update.version; drawUpdate(); };
      }
      box.dataset.state = u.status;
    }
  }
  const row = $('#updText');
  if (row) row.textContent = updLabel(u);
}
api.on('update:state', (u) => { S.update = u; drawUpdate(); });
api.invoke('update:state').then((u) => { S.update = u; drawUpdate(); }).catch(() => {});

// ───────────── Старт ─────────────
const boot = (pct, text) => api.invoke('boot:step', pct, text).catch(() => {});
(async function init() {
  try {
  paintIcons();
  $$('.nav-item').forEach((b) => (b.onclick = () => go(b.dataset.page)));
  $$('[data-win]').forEach((b) => (b.onclick = () => api.invoke('win:' + b.dataset.win)));
  $('#verCard').onclick = (e) => openVersionPicker(e.currentTarget, true);

  S.settings = await api.invoke('settings:get');
  boot(60, 'Применяю оформление…');
  applyTheme(S.settings.theme);
  applyLook(S.settings);
  applyBgLook();
  syncBg(); Snow.sync(); renderSnowBtn();
  S.selection = S.settings.selection || { kind: 'vanilla', mc: null };
  S.root = (await api.invoke('app:info')).root;
  api.invoke('sys:info').then((i) => { S.sys = i; }).catch(() => {});
  api.invoke('loaders:games').then((r) => { if (r.ok) S.loaders = r.games; }).catch(() => {});
  renderAccount();
  boot(70, 'Получаю список версий…');
  try {
    const [v, inst, skins] = await Promise.all([api.invoke('versions:list'), api.invoke('instances:list'), api.invoke('skins:list')]);
    S.versions = v.versions; S.latest = v.latest; S.instances = inst; S.skins = skins;
    if (S.selection.kind !== 'instance' && !S.selection.mc) S.selection = { kind: 'vanilla', mc: v.latest.release };
    if (S.selection.kind === 'instance' && !inst.find((i) => i.id === S.selection.id)) S.selection = { kind: 'vanilla', mc: v.latest.release };
  } catch (e) {
    toast('Нет связи с серверами Mojang: ' + e.message, 'error', 9000);
  }
  boot(90, 'Собираю главный экран…');
  updateVerCard();
  go('home');
  syncSkin({ force: true });
  } catch (e) { console.error('init', e); } finally { await api.invoke('boot:ready').catch(() => {}); } // окно лаунчера показывается только здесь
  if (S.settings && !S.settings.setupDone) showSetup();
})();
